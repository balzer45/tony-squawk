// Phones as buzzers for Flamingenius, and as die and answer sheet for Mingo Kingdom. The host's page opens a small door of its own (server.mjs), phones load one light page from it (phone.html),
// send what was pressed and are shown what they need. The phone games (gab.js) are played on them entirely, and there whoever has no bird votes from the audience. The show itself runs here only. Everything a phone sends is checked before use.
import { REST } from '../net/wire.js';
import { distinct, short } from '../net/crew.js';
import { makeField, toEntrant } from '../game/Campaign.js';
import { RACKS, cleanOutfit, looks, putOn, wearing } from './closet.js';

export const PATIENCE = 8;                                   // seconds a game waits at the start for a slow phone
export const AWAY = 20;                                      // seconds without a phone before the computer plays its bird
const DO = ['buzz', 'tap', 'cell', 'num', 'text', 'draw', 'mark'], INKS = 6, DOTS = 900, whole = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
/** A drawing: strokes of [ink, x, y, x, y…], 0 to 255 across and down. Anything else is refused. */
export function readDrawing(d) { if (!Array.isArray(d) || !d.length || d.length > 90) return null; let n = 0; for (const L of d) { if (!Array.isArray(L) || L.length < 3 || !(L.length % 2) || !whole(L[0], INKS - 1) || !L.every((v) => whole(v, 255)) || (n += (L.length - 1) / 2) > DOTS) return null; } return d; }
/** How long a name on a phone may be. phone.html has the same number. */
export const NAME = 48;
/** What a phone sent, or null when it makes no sense. */
export function readPhone(raw) {
  let m; try { m = JSON.parse(raw); } catch { return null; } if (!m || typeof m !== 'object') return null;
  if (m.t === 'hi') return typeof m.key === 'string' && /^[a-z0-9]{8,32}$/.test(m.key) ? { t: 'hi', key: m.key, name: short(m.name, NAME).trim() || 'Guest', outfit: cleanOutfit(m.outfit) } : null; if (m.t === 'closet') return { t: 'closet', slot: RACKS.includes(m.slot) ? m.slot : null }; if (m.t === 'wear') return { t: 'wear', outfit: cleanOutfit(m.outfit), slot: RACKS.includes(m.slot) ? m.slot : 'palette' };
  if (m.t === 'pong') return whole(m.n, 1e9) ? { t: 'pong', n: m.n } : null;
  if (m.t !== 'do' || !DO.includes(m.do) || !whole(m.n, 1e15) || !whole(m.k, 1e6) || !whole(m.v ?? 0, { num: 120, mark: 9999 }[m.do] ?? 59)) return null; const out = { t: 'do', do: m.do, n: m.n, k: m.k, v: m.v ?? 0, ms: Math.max(0, Math.min(60000, +m.ms || 0)) };
  if (m.do === 'text') { out.x = short(m.x, 80).replace(/\s+/g, ' ').trim(); if (!out.x) return null; } if (m.do === 'draw') { out.d = readDrawing(m.d); if (!out.d) return null; } return out;
}
/** The people on phones, without any network: who is here, which bird is whose, what each one sees. send(id, text), drop(id). dress(p, bird, slot): somebody has changed clothes, and wants to see a picture (null: nobody can take one). */
export function createFolk({ send, drop = () => {}, changed = () => {}, joined = () => {}, dress = () => {}, now = () => performance.now() / 1000, later = setTimeout }) {
  let asks = 0, settling = false; const people = [], by = (id) => people.find((p) => p.id === id); let show = null;
  /** What somebody looks like: a bird of their own, made from their phone, with the clothes they chose over it. */
  const lookOf = (p) => putOn((p.born ??= toEntrant(makeField(`phone/${p.key}`, 1, 2)[0], 2, 'phone').look), p.outfit ?? {});
  /** A look belongs to one person at a time: until they change, or have been away for a while and are not in the game that is on. No two people ever stand there dressed alike. */
  const mark = (o) => RACKS.map((s) => o[s]).join('/'), dressed = (p) => { const w = wearing(lookOf(p)); p.mark = w.palette ? mark(w) : null; }, holds = (q) => q.id !== null || now() - q.left < AWAY || (!!show && q.show === show), taken = (m, p) => !!m && people.some((q) => q !== p && q.mark === m && holds(q)), called = (m) => looks().find((L) => mark(L[2]) === m)?.[0];
  /** Tells a phone which looks are gone, and what it wears itself. */
  const racks = (p, no) => { const t = JSON.stringify({ t: 'taken', taken: (p.racks ?? []).filter((L) => taken(L[1], p)).map((L) => L[0]), worn: p.outfit ?? {} }); if (p.id === null || (t === p.told && !no)) return; p.told = t; send(p.id, no ? JSON.stringify({ ...JSON.parse(t), no }) : t); };
  /** Somebody comes in with a look that is already here: they get another one. */
  const unlike = (p) => { p.swap = ''; dressed(p); if (!taken(p.mark, p)) return; const was = called(p.mark), L = looks().filter((o) => !taken(mark(o[2]), p)); if (!L.length) return; const o = L[Math.floor(Math.random() * L.length)]; p.outfit = o[2]; dressed(p); p.swap = `${was ? `${was} is taken` : 'Somebody already looks like that'}, so you are ${o[0]} for now`; racks(p, 'in'); };
  const here = () => people.filter((p) => p.id !== null), birdOf = (p) => (show && p.show === show ? show.birds[p.bird] : null);
  const tell = (p, v, more) => { const t = JSON.stringify(v); if (p.id === null || p.sent === t) return; p.sent = t; send(p.id, JSON.stringify({ ...v, ...more })); };
  return {
    people, here,
    hear(id, raw) {
      const m = readPhone(raw), p = by(id); if (!m) return;
      if (m.t === 'hi') { let q = people.find((o) => o.key === m.key); if (p && p !== q) return; const fresh = !q || (q.id === null && now() - q.left > AWAY);   /* a phone that was only gone for a moment has not joined again */
         if (!q) { if (people.length >= 24) { const i = people.findIndex((o) => o.id === null); if (i < 0) return; people.splice(i, 1); } people.push((q = { key: m.key })); } else if (q.id !== null && q.id !== id) drop(q.id); Object.assign(q, { id, name: m.name, sent: '', press: null, left: 0, asked: 0, outfit: m.outfit, racks: null, told: '' }); unlike(q); const b = birdOf(q); if (b) b.human = q.seat; if (fresh) joined(q); changed(); return; }
      if (m.t === 'pong') { if (p && m.n === p.asked) p.asked = 0; return; }
      if (!p) return; if (m.t === 'closet' || m.t === 'wear') { if (!p.free) return; if (m.t === 'wear') { const was = p.outfit; p.outfit = m.outfit; dressed(p); if (taken(p.mark, p)) { p.outfit = was; dressed(p); return racks(p, 'taken'); } p.swap = ''; racks(p); } else if (!m.slot) { p.racks = looks().map((L) => [L[0], mark(L[2])]); p.told = ''; send(p.id, JSON.stringify({ t: 'closet', looks: looks(), on: wearing(lookOf(p)) })); racks(p); } return dress(p, birdOf(p), m.slot ?? 'palette', lookOf(p)); }
      p.press = m;
    },
    /** Before a game starts, every phone has to answer, and one that has just dropped out gets the chance to come back. slow(names) is told once it takes a while. Nobody waits longer than PATIENCE seconds. */
    settle(then, slow = () => {}) {
      if (settling) return; const from = now(); for (const p of here()) { p.asked = ++asks; send(p.id, JSON.stringify({ t: 'ping', n: p.asked })); } let told = false; settling = true;
      const look = () => { const t = now() - from, late = people.filter((p) => (p.id === null ? now() - p.left < PATIENCE + t : p.asked)); if (late.length && t < PATIENCE) { if (t > 0.8 && !told) { told = true; slow(late.map((p) => p.name)); } return later(look, 60); } settling = false; then(); }; look();
    },
    gone(id) { const p = by(id); if (p) { p.id = null; p.left = now(); p.press = null; changed(); } },
    /** The birds for the next show. names: who already sits at this computer. */
    entrants(room, names = []) {
      const L = here().slice(0, room), told = distinct([...names.map((name) => ({ name })), ...L.map((p) => ({ name: p.name }))]).slice(names.length); people.forEach((p) => { p.seat = null; p.show = null; });
      return L.map((p, i) => { p.seat = 4 + i; return { key: `W${i}`, name: told[i].name, human: p.seat, look: lookOf(p), mods: {}, court: null, phone: true }; });
    },
    begin(sim) { show = sim; people.forEach((p) => { p.press = null; if (p.seat === null || p.seat === undefined) return; const b = sim.birds.find((o) => o.human === p.seat); p.bird = b?.id; p.show = b ? sim : null; }); },
    /** The controllers here, with the phones behind them. */
    inputs(players, sim) { if (sim !== show) return players; const out = [...players]; while (out.length < 4) out.push({ ...REST, taps: [] }); for (const p of people) if (birdOf(p)) out[p.seat] = { ...REST, taps: [], phone: p.press }; else if (p.press && sim.game.cheer) { sim.game.cheer(sim, p.key, p.press); p.press = null; } for (let i = 4; i < out.length; i++) out[i] ??= { ...REST, taps: [] }; return out; },
    /** Every frame: fresh pictures for the phones, and a computer for whoever has been away too long. on: 'play', 'paused', or anything else for the menus. */
    frame(sim, on) {
      if (sim !== show) show = sim && people.some((p) => p.show === sim) ? sim : null;
      const free = on !== 'play' && on !== 'paused', more = free ? { dress: true } : {};   // between two games the wardrobe is open
      for (const p of people) {
        p.free = free; if (free && p.racks && p.id !== null) racks(p);
        const b = birdOf(p); if (b && p.id === null) { if (now() - p.left > AWAY && b.human >= 0) b.human = -1; continue; } if (p.id === null) continue;
        if (b && on === 'paused') tell(p, { st: 'wait', name: b.name, color: b.color, say: 'Paused' }); else if (b && (on === 'play' || sim.phase === 'done')) tell(p, { ...sim.game.view(sim, b), ...more }, { left: sim.left, span: sim.span });
        else if (!b && sim?.game.audience && (on === 'play' || sim.phase === 'done') && sim.birds.some((o) => o.phone)) tell(p, { ...sim.game.audience(sim, p.key), name: p.name, ...more }, { left: sim.left, span: sim.span });
        else tell(p, { st: 'wait', name: b?.name ?? p.name, color: b?.color ?? '#ff8ad0', say: b ? 'You are in! It starts soon' : on === 'play' ? 'This game has started. You are in the next one' : p.swap || 'Connected. Look at the big screen', ...more });
      }
    },
  };
}
const PHONE_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makePhoneRoomCode = () => Array.from(crypto.getRandomValues(new Uint8Array(4)), (b) => PHONE_CODE_CHARS[b % PHONE_CODE_CHARS.length]).join('');
async function phoneCloudWsBase() {
  let url = '';
  try { url = localStorage.getItem('tony-cloud-url') || ''; } catch {}
  if (!url) {
    try { const r = await fetch('data/cloud.json', { cache: 'no-store' }); if (r.ok) url = (await r.json())?.url || ''; } catch {}
  }
  return (url || 'https://tony-squawk-cloud.tony-squawk.workers.dev').trim().replace(/\/+$/, '').replace(/^https:/i, 'wss:').replace(/^http:/i, 'ws:');
}
/** The door and the wire. */
export function createPhones({ toast, changed, joined, dress }) {
  let ws = null, door = null, opening = false; const local = /^(localhost|127\.0\.0\.1|\[::1\]|.*\.localhost)$/.test(globalThis.location?.hostname ?? ''), post = (what) => fetch(`/phones/${what}`, { method: 'POST', headers: { 'x-tony-squawk': 'lan' } });
  const say = (t) => { if (ws?.readyState === 1) ws.send(t); }, folk = createFolk({ send: (id, t) => say(`${id}|${t}`), drop: (id) => say(`x${id}|`), changed, joined, dress: (p, b, slot, look) => dress?.(p, b, slot, look, (pic) => { if (p.id !== null) say(`${p.id}|${JSON.stringify({ t: 'mirror', ...pic })}`); }) });
  const close = () => { if (!ws) return; const S = ws, wasCloud = !!door?.cloud; ws = null; door = null; folk.people.splice(0); S.close(); if (!wasCloud) post('close').catch(() => {}); changed(); };
  return {
    ...folk, close, can: true, get on() { return !!ws; }, get cloud() { return !!door?.cloud; }, get code() { return door?.code ?? ''; },
    /** What to type, best guess first. */
    get at() { return door ? (door.cloud ? [door.url] : door.addresses.map((a) => `http://${a}:${door.port}`)) : []; },
    async open() {
      if (ws || opening) return; opening = true;
      try {
        let S;
        if (local) {
          const r = await post('open'), d = await r.json().catch(() => ({})); if (!r.ok) return toast(d.error ?? 'The game was updated while it was open. Open Tony Squawk again from its icon first.');
          door = d; S = (ws = new WebSocket(`ws://${location.host}/phones/host?${d.token}`));
        } else {
          const code = makePhoneRoomCode(), base = await phoneCloudWsBase(), dir = location.pathname.replace(/[^/]*$/, '');
          door = { cloud: true, code, url: `${location.origin}${dir}phone.html?room=${code}` };
          S = (ws = new WebSocket(`${base}/room/${code}/host?max=24`));
        }
        S.onerror = () => {}; S.onclose = () => { if (ws !== S) return; ws = null; door = null; folk.people.splice(0); toast('The phones have lost the game. Let them join again.'); changed(); };
        // hear may be async: its refusal is caught here, or it escapes the socket handler with nothing to catch it.
        S.onmessage = async (e) => { const t = e.data; if (t[0] === '{') { const m = JSON.parse(t); if (m.left) folk.gone(m.left); return; } const i = t.indexOf('|'); try { await folk.hear(+t.slice(0, i), t.slice(i + 1)); } catch (err) { console.warn('Phone request failed', err); } }; changed();
      } catch { toast('Could not open the room for phones. Check your connection and retry.'); } finally { opening = false; }
    },
  };
}
