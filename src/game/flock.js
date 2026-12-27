// Every flamingo on this computer, up to 30. Each is a save of its own: looks, money, upgrades, clothes, cars, loadouts and career. All save slots share them, and whoever joins picks one.
// The four seats of a save hold working copies, which is what the rest of the game plays with. Here is the list they are copied to whenever something is saved, and taken from when somebody sits down.
import { NAMES } from '../core/form.js';
import { STARTERS, cleanPlayer, newPlayer } from './Save.js';

export const MOST = 30;
const KEY = 'flamingo-gp/flock', GOOD = /^[a-z0-9]{8,20}$/, newId = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8).padEnd(6, '0')}`.slice(0, 20);
const words = (p) => { const { joined, court, ...q } = p; return JSON.stringify(q, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v)); }, clone = (p) => JSON.parse(words(p));   // court comes from the career files and joined belongs to the seat
/** Is there anything to this one yet? An untouched Player 3 is only an empty seat. */
export const made = (p) => !!(p.earned || p.bucks || p.xp || p.look.form || !/^Player \d$/.test(p.name) || p.owned.length > 1 || Object.keys(p.tally ?? {}).length || Object.values(p.upgrades).some(Boolean) || ['eyewear', 'shoes', 'decal'].some((k) => p.look[k] !== 'none') || p.look.hat);

/** copy(n, kind, value): also keeps the list somewhere else, such as on disk. */
export function createFlock(storage, copy = () => {}) {
  let birds = [], lost = true, held = false, when = 0;
  const read = (raw) => (Array.isArray(raw?.birds) ? raw.birds : []).filter((b) => GOOD.test(b?.player?.id ?? '')).slice(0, MOST).map((b) => ({ at: +b.at || 0, player: cleanPlayer(b.player) }));
  try { const raw = storage.getItem(KEY); if (raw && raw !== 'null') { const o = JSON.parse(raw); birds = read(o); when = +o.updated || 0; lost = false; } } catch { /* starts from the saves again */ }
  const find = (id) => birds.find((b) => b.player.id === id), pack = () => ({ version: 1, updated: Date.now(), birds });
  const write = () => { const all = pack(); try { storage.setItem(KEY, JSON.stringify(all)); } catch { /* the seats of the saves still have theirs */ } if (!held) copy(0, 'flock', all); };
  const add = (p) => { if (birds.length >= MOST) return false; birds.push({ at: Date.now(), player: clone(p) }); return true; };
  const api = {
    get size() { return birds.length; }, get full() { return birds.length >= MOST; }, list: () => birds.map((b) => b.player), get: (id) => find(id)?.player ?? null,
    /** A save has been opened. The same flamingo may have been somewhere else since, so the newest of the two counts. again: it came out of a backup, so what differs becomes a flamingo of its own and nobody loses anything. */
    take(save, again = false) {
      const used = new Set(); let changed = false;
      for (const p of save.players) {
        if (!made(p)) { delete p.id; continue; } if (!GOOD.test(p.id ?? '') || used.has(p.id)) p.id = newId(); let b = find(p.id);
        if (b && words(b.player) !== words(p)) { if (again) { p.id = newId(); b = null; } else if (b.at > save.updated) { const { joined } = p; for (const k of Object.keys(p)) delete p[k]; Object.assign(p, clone(b.player), { joined }); } else { b.player = clone(p); b.at = save.updated; changed = true; } }
        used.add(p.id); if (!b && add(p)) changed = true;
      }
      if (changed || lost) { lost = false; write(); }
    },
    /** A save is about to be written: whatever changed about the birds in its seats goes into the list too. */
    keep(save) { let changed = false; for (const p of save.players) { if (!made(p)) continue; p.id ??= newId(); const b = find(p.id); if (!b) changed = add(p) || changed; else if (words(b.player) !== words(p)) { b.player = clone(p); b.at = Date.now(); changed = true; } } if (changed) write(); },
    /** One that sits nowhere was changed. */
    touch(id) { const b = find(id); if (b) { b.at = Date.now(); write(); } },
    seatOf: (save, id) => save.players.findIndex((p) => p.id === id),
    /** May whoever sits there get up without being lost? Only when all 30 places were taken and this one never got one is the answer no. */
    free: (save, i) => !made(save.players[i]) || !!find(save.players[i].id),
    /** Sit down as one of them. If it is in another seat of the save, the two change places. */
    seat(save, i, id) { const b = find(id), at = api.seatOf(save, id); if (!b) return false; api.keep(save); if (at >= 0) { const p = save.players[i]; save.players[i] = save.players[at]; save.players[at] = p; const q = p.joined; p.joined = save.players[i].joined; save.players[i].joined = q; } else { if (!api.free(save, i)) return false; save.players[i] = clone(b.player); } save.players[i].joined = true; return true; },
    /** A new one, with a name nobody has. seat: null leaves it on the list only. */
    fresh(save, i, pick = Math.random) {
      if (birds.length >= MOST) return null; if (i !== null) { api.keep(save); if (!api.free(save, i)) return null; } const taken = new Set([...birds.map((b) => b.player.name), ...save.players.map((p) => p.name)]), names = NAMES.filter((n) => !taken.has(n)); let k = 1; while (taken.has(`Flamingo ${k}`)) k++;
      const wears = new Set(save.players.map((p, n) => (n === i || !made(p) ? '' : p.look.palette))), n = Math.max(0, STARTERS.findIndex((c) => !wears.has(c))), p = Object.assign(newPlayer(n), { id: newId(), name: names.length ? names[Math.floor(pick() * names.length)] : `Flamingo ${k}`, joined: true });
      add(p); write(); if (i !== null) save.players[i] = p; return p;
    },
    remove(id) { const i = birds.findIndex((b) => b.player.id === id); if (i < 0) return false; birds.splice(i, 1); write(); return true; },
    /** While the copy on disk has not been looked at yet, a list the browser has lost must not write over it. */
    hold() { held = lost; return held; },
    /** What the disk had. Used when the browser had none of its own, or an older list than another browser left there. */
    back(raw) { const was = held || raw?.updated > when; held = false; let n = 0; if (was) for (const b of read(raw)) { const m = find(b.player.id); if (!m) { if (birds.length < MOST) { birds.push(b); n++; } } else if (b.at > m.at) Object.assign(m, b); } if (birds.length) write(); return n; },
  };
  return api;
}
