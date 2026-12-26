// Race strategy for the car games: the plan each player makes before the start, what is wrong with it, and what the crew does with it on the way.
// b.book is that plan, as plain data, so that a LAN copies it like everything else: { tire, stops, list: [{ lap, tire, tires, fuel }], load, yellow, row, ready, at }. at: the stop that comes next.
import { clamp } from '../core/math.js';
import { TIRES, fit } from './physics.js';

export const KINDS = ['soft', 'medium', 'hard', 'inter', 'wet'], MOST = { grand: 6, stock: 16 };
/** What the stock car crew does at a stop: [tires, fuel, name]. */
export const JOBS = [[4, 1, 'Four tires and fuel'], [2, 1, 'Two tires and fuel'], [0, 1, 'Fuel only'], [4, 0, 'Four tires only']];
export const LOADS = { light: [0.01, 'Just enough'], normal: [0.06, 'Normal'], extra: [0.12, 'Plenty'] }, YELLOWS = { ask: 'Ask me', pit: 'Always pit', stay: 'Stay out' };
export const loadFor = (s, load) => clamp((s.planned * s.track.len) / 305000 + LOADS[load][0], 0.05, 1);

/** About how many laps a set of tires, and a tank, are good for here. Measured on six tracks with computers at the wheel. */
export function lifeOf(s, tire) {
  const T = s.track, km = T.len / 1000, V = T.V, k = s.scale * (V.abrasive ?? 1); if (T.kind === 'grand') return (0.86 * TIRES[tire][2]) / (0.0041 * k * km);
  return 1 / (k * km * (V.type === 'super' ? 0.0013 : V.type === 'road' ? 0.0057 : 0.0139 * (0.86 / km) ** 0.85));
}
export const tankOf = (s) => (s.track.kind === 'grand' ? 1e6 : 1 / (s.scale * (s.track.len / 1000) * (s.track.V.type === 'super' ? 0.005 : 0.008)));

const spread = (s, B) => { const n = B.stops; B.list.forEach((x, i) => { x.lap = clamp(Math.round((s.laps * (i + 1)) / (n + 1)), 1, Math.max(1, s.laps - 1)); }); for (let i = 1; i < n; i++) B.list[i].lap = Math.min(s.laps - 1, Math.max(B.list[i].lap, B.list[i - 1].lap + 1)); };
/** The plan the crew would make: it is on the screen when that opens, so a player in a hurry only has to agree. */
export function firstPlan(s, b, tire) {
  const grand = s.track.kind === 'grand', wet = s.wet > 0.6 ? 'wet' : s.wet > 0.15 ? 'inter' : null, most = Math.min(MOST[grand ? 'grand' : 'stock'], Math.max(0, s.laps - 1)), B = { tire: grand ? wet ?? tire : b.tire, stops: 0, list: [], load: 'normal', yellow: 'ask', row: 0, ready: false, at: 0 };
  if (grand) { const other = wet ?? (B.tire === 'hard' ? 'medium' : 'hard'); let left = s.laps - lifeOf(s, B.tire); while (left > 0 && B.stops < most) { B.stops++; left -= lifeOf(s, other); } if (s.twoKinds) B.stops = Math.min(most, Math.max(1, B.stops)); B.list = Array.from({ length: MOST.grand }, () => ({ lap: 1, tire: other })); }
  else { B.stops = Math.min(most, Math.max(0, Math.ceil(s.laps / Math.min(tankOf(s) * 0.97, lifeOf(s))) - 1)); B.list = Array.from({ length: MOST.stock }, () => ({ lap: 1, tires: 4, fuel: 1 })); }
  spread(s, B); while (B.stops < most && /will not last/.test(flaw(s, B) ?? '')) { B.stops++; spread(s, B); } return B; /* whole laps do not always divide evenly: one stop more, then */
}
/** The lines of the screen: [key, number of the stop]. */
export const linesOf = (kind, B) => { const L = Array.from({ length: B.stops }, (_, i) => [['lap', i], ['work', i]]).flat(); return kind === 'grand' ? [['tire'], ['stops'], ...L, ['load'], ['yellow']] : [['stops'], ...L, ['yellow']]; };
const step = (list, now, d) => list[(list.indexOf(now) + d + list.length) % list.length];
export function turnPlan(s, B, d) {
  const kind = s.track.kind, [k, i] = linesOf(kind, B)[B.row] ?? [], x = B.list[i];
  if (k === 'tire') B.tire = step(KINDS, B.tire, d); else if (k === 'load') B.load = step(Object.keys(LOADS), B.load, d); else if (k === 'yellow') B.yellow = step(Object.keys(YELLOWS), B.yellow, d);
  else if (k === 'stops') { B.stops = clamp(B.stops + d, 0, Math.min(MOST[kind], Math.max(0, s.laps - 1))); spread(s, B); }
  else if (k === 'lap') x.lap = clamp(x.lap + d, i ? B.list[i - 1].lap + 1 : 1, i < B.stops - 1 ? B.list[i + 1].lap - 1 : s.laps - 1);
  else if (k === 'work') { if (kind === 'grand') x.tire = step(KINDS, x.tire, d); else { const j = JOBS.findIndex((q) => q[0] === x.tires && q[1] === x.fuel); [x.tires, x.fuel] = JOBS[(j + d + JOBS.length) % JOBS.length]; } }
}
/** What is wrong with a plan, in words, or null. */
export function flaw(s, B) {
  const grand = s.track.kind === 'grand', L = B.list.slice(0, B.stops); if (grand && s.twoKinds && L.every((x) => x.tire === B.tire)) return 'You must use two kinds of tire, or 30 seconds are added';
  if (grand && s.wet < 0.1 && [B, ...L].some((x) => x.tire === 'inter' || x.tire === 'wet')) return 'Rain tires are slow on a dry road'; if (grand && s.wet > 0.15 && [B, ...L].some((x) => !['inter', 'wet'].includes(x.tire))) return 'Dry tires slide on a wet road';
  let worn = 0, gas = 0, at = 0, tire = B.tire; for (const x of [...L, { lap: s.laps }]) { const n = x.lap - at; worn += n / lifeOf(s, tire); gas += n / tankOf(s); if (gas > 1.02) return `The fuel will not last to lap ${x.lap}`; if (worn > 1.18) return `The tires will not last to lap ${x.lap}`; if (grand) { tire = x.tire; worn = 0; } else { if (x.tires === 4) worn = 0; else if (x.tires === 2) worn *= 0.6; if (x.fuel) gas = 0; } at = x.lap; }
  return null;
}
/** The plan is made: put it on the car. */
export function startPlan(s, b) {
  const B = b.book, c = b.mind.c, grand = s.track.kind === 'grand'; if (!B) return; B.ready = true; B.at = 0; if (grand) { b.tire = B.tire; b.kinds = [B.tire]; fit(c, B.tire, undefined, 85); c.fuel = loadFor(s, B.load) * b.mind.spec.tank; b.fuel = loadFor(s, B.load); } nextStop(b);
}
/** The crew lays out what the next planned stop needs. */
export function nextStop(b) { const B = b.book, x = B && B.at < B.stops ? B.list[B.at] : null; if (!x) return; if (x.tire) b.plan.tire = x.tire; else { b.plan.tires = x.tires; b.plan.fuel = x.fuel; } }
/** A stop is done, planned or not: it counts as the next one on the list. */
export function stopDone(b) { if (!b.book) return; b.book.at++; nextStop(b); }
/** At the line: is this the lap to come in? A player who says no is asked again a lap later. */
export function callIn(s, b) { const B = b.book, x = B && B.at < B.stops ? B.list[B.at] : null; if (!x || b.pitReq || b.pit || b.fin || b.lap + 1 < x.lap || b.lap + 1 >= s.laps) return false; b.pitReq = true; return true; }
export function putOff(s, b) { const B = b.book, x = B && B.at < B.stops ? B.list[B.at] : null; if (x && x.lap <= b.lap + 1) x.lap = b.lap + 2; }
