// Who is playing on a LAN: checking what other computers send, telling names apart, and the shared view of a campaign. No screen, no network.
import { cleanReward } from '../game/atlas.js';
import { cleanCars } from '../motor/garage.js';
import { cleanForm } from '../core/form.js';
import { cap } from '../core/parts.js';
import { normalise, statKeys } from '../game/Save.js';
import { cleanCourt } from '../party/hoopsCards.js';
import { cleanKits } from '../party/opsGuns.js';
import { findEvent } from '../game/Campaign.js';
import { letters, short } from './names.js';

export { letters, short };
export const text = (v, n) => String(v ?? '').replace(/[\u0000-\u001f]/g, '').slice(0, n);
const num = (v, max = 1e9) => { const x = +v; return Number.isFinite(x) ? Math.max(0, Math.min(max, x)) : 0; };
/** Whatever arrives from another computer is checked before use. */
export function cleanCrew(list, slots, most = 4) {
  return (Array.isArray(list) ? list : []).slice(0, most).map((p, i) => ({ name: text(p?.name, 14).trim() || `Guest ${i + 1}`, look: { ...Object.fromEntries(slots.map((k) => [k, text(p?.look?.[k], 24)]).filter(([, v]) => v)), form: cleanForm(p?.look?.form) }, up: Object.fromEntries(statKeys.map((k) => [k, cap(p?.up?.[k])])), kits: cleanKits(p?.kits), cars: cleanCars(p?.cars), court: cleanCourt(p?.court), xp: num(p?.xp), earned: num(p?.earned) }));
}

/** No two players share a name: a second Player 2 takes the next free number, a second Jeans becomes Jeans II. */
export function distinct(list) {
  const used = new Set(); return list.map((p) => { let name = p.name; if (used.has(name)) { if (/^Player \d+$/.test(name)) for (let k = 1; used.has(name); k++) name = `Player ${k}`; else for (const k of ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']) { name = `${p.name} ${k}`; if (!used.has(name)) break; } } used.add(name); return { ...p, name }; });
}

/** Team games alternate between the sides, so this seats people who share a computer on the same one wherever the numbers allow. */
export function squads(list, half) {
  const by = new Map(), sides = [[], []]; for (const e of list) if (e.owner) by.set(e.owner[0], [...(by.get(e.owner[0]) ?? []), e]);
  for (const g of [...by.values()].sort((a, b) => b.length - a.length)) for (const e of g) { const to = sides[0].length + g.length <= half && sides[0].length <= sides[1].length ? 0 : sides[1].length + g.length <= half ? 1 : +(sides[0].length > sides[1].length); e.side = g.side ??= to; sides[sides[e.side].length < half ? e.side : 1 - e.side].push(e); }
  for (const e of list) if (!e.owner) sides[+(sides[0].length > sides[1].length)].push(e); if (Math.abs(sides[0].length - sides[1].length) > 1) return list;   // humans only and lopsided: just alternate
  if (sides[1].length > sides[0].length) sides.reverse(); return sides[0].flatMap((e, i) => (sides[1][i] ? [e, sides[1][i]] : [e])).map(({ side, ...e }) => e);
}
/** Seats at other computers count from 4 in the order of the line-up, which is the order their input arrives in. */
export const numbered = (list) => { let n = 0; return list.map((e) => (e.owner?.[0] ? { ...e, human: 4 + n++ } : e)); };

// ---------- the shared campaign
/** Everybody in the house as one crew: the host's own players first, then each computer's. guests: [[id, { crew, birds }]]. Returns { players, owners }, owners being [computer, seat]. */
export function rosterOf(save, guests) {
  const players = save.players.slice(0, save.crew), owners = players.map((_, i) => [0, i]);
  for (const [id, q] of guests) q.crew.forEach((c, seat) => { const g = ((q.birds ??= [])[seat] ??= { bucks: 0, sequins: 0, owned: [], joined: true }); Object.assign(g, { court: c.court ?? null, name: c.name, look: c.look, upgrades: c.up, kits: c.kits, cars: c.cars, xp: c.xp, earned: c.earned }); players.push(g); owners.push([id, seat]); });
  const names = distinct(players.map((p) => ({ name: p.name }))), keys = new Set(players.map((p) => p.key).filter(Boolean));
  players.forEach((p, i) => { if (!owners[i][0]) return; p.name = names[i].name; if (!p.key) { let k = `G:${p.name}`; while (keys.has(k)) k += '+'; keys.add(k); p.key = k; } }); return { players, owners };
}
/** The host's campaign with everybody in it. Progress is read from and written to the host's own save; only the crew is different. */
export const tableOf = (save, roster) => new Proxy(save, { get: (o, k) => (k === 'players' ? roster.players : k === 'crew' ? roster.players.length : o[k]), set: (o, k, v) => { if (k !== 'players' && k !== 'crew') o[k] = v; return true; } });
/** What the other computers need to know about it. */
export const viewOf = (t, keyOf) => ({ version: 1, layouts: 3, team: t.team, champion: t.champion, heat: t.heat, level: t.level, events: t.events, active: t.active, story: t.story, hang: t.hang, bonds: t.bonds, players: t.players.map((p, i) => ({ key: keyOf(t, i), name: p.name, look: p.look, up: p.upgrades, kits: p.kits, cars: p.cars, xp: p.xp, earned: p.earned })) });
/** The same at a guest: a save of its own that is never stored, so a guest's own campaign stays as it was. */
export function cleanTable(raw, slots) {
  const s = normalise({ ...raw, players: [] }), crew = cleanCrew(raw?.players, slots, 8); if (!s || !crew.length) return null;
  s.players = crew.map((c, i) => ({ name: c.name, look: c.look, upgrades: c.up, kits: c.kits, cars: c.cars, xp: c.xp, earned: c.earned, bucks: 0, sequins: 0, owned: [], joined: true, key: text(raw.players[i].key, 24) })); s.crew = crew.length;
  s.events = Object.fromEntries(Object.entries(s.events).filter(([id, e]) => findEvent(id) && e && typeof e === 'object').map(([id, e]) => [id, { runs: num(e.runs), best: e.best ? num(e.best) : null, ...(e.won ? { won: true } : {}) }]));
  if (s.active) { const a = s.active; if (!findEvent(a.id)) s.active = null; else Object.assign(a, { run: num(a.run), race: num(a.race), budget: a.budget === undefined ? undefined : num(a.budget), points: Object.fromEntries(Object.entries(a.points ?? {}).map(([k, v]) => [text(k, 24), num(v)])) }); } return s;
}
const plain = (v, deep = 0) => (typeof v === 'string' ? text(v, 90) : typeof v === 'number' ? (Number.isFinite(v) ? v : 0) : typeof v === 'boolean' ? v : !v || deep > 5 ? null : Array.isArray(v) ? v.slice(0, 40).map((x) => plain(x, deep + 1)) : Object.fromEntries(Object.entries(v).slice(0, 40).map(([k, x]) => [text(k, 24), plain(x, deep + 1)])));
/** A finished campaign race as the host worked it out: who came where, points, and everybody's pay. */
export const packOut = ({ order, out, mode, target, won, li }) => ({ mode, target, won: !!won, li, order: order.map(({ look, human, ...r }) => ({ ...r, time: Number.isFinite(r.time) ? r.time : 0, best: r.best ?? null })), out: { ...out, pay: out.pay.map(({ racer, ...p }) => ({ ...p, id: racer.id, name: racer.name })) } });
/** racers: the same birds in this computer's own race, which know who sits here. */
export function readOut(raw, racers, looks) {
  const m = plain(raw); if (!m?.out || !Array.isArray(m.order) || !Array.isArray(m.out.pay)) return null; const at = (r) => racers[r?.id], o = m.out, N = (r, keys) => keys.forEach((k) => { r[k] = r[k] === null || r[k] === undefined ? null : +r[k] || 0; });
  m.order = m.order.filter(at).map((r) => { N(r, ['rank', 'time', 'best', 'top', 'drift', 'score']); return { ...r, human: at(r).human, look: looks[r.id] }; }); N(m, ['target']); N(o, ['raceNo', 'raceCount', 'place']); for (const k of ['unlocked', 'standings']) o[k] = Array.isArray(o[k]) ? o[k] : k === 'unlocked' ? [] : null; o.unlocked = o.unlocked.map((x) => text(x, 90)); o.reward = cleanReward(o.reward); o.note = o.note ? text(o.note, 60) : ''; o.pass = !!o.pass; o.bonds = (Array.isArray(o.bonds) ? o.bonds : []).filter(Array.isArray).slice(0, 6).map(([n, w, good]) => [text(n, 40), text(w, 90), !!good]); o.standings?.forEach((r) => N(r, ['points']));
  o.pay = o.pay.filter((p) => at(p) && Array.isArray(p.items)).map((p) => { N(p, ['total', 'levelUp']); return { ...p, total: num(p.total, 1e5), items: p.items.map((x) => ({ label: text(x?.label, 30), amount: num(x?.amount, 1e5) })), racer: { name: text(p.name, 24), human: at(p).human } }; }); return m.order.length ? m : null;
}
