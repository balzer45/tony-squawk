// Dev helper for /?debug: the basketball moves as film strips, one row per move.
import { sheet } from './gallery.js';
import { dunkOf, Flair, flairOf } from '/src/party/hoopsFlair.js';
const base = { have: false, hand: 1, aim: '', at: 0, best: 0.4, slam: -1, T: 0.6, n: 0, big: true, deke: -1, move: '', hands: 0, fall: 0, stun: 0, knock: 0, reach: 9, shot: -1, age: 99, tip: 0, free: 0, cheer: '', low: true };
/** rows: [{ name, secs, at(t) → what changes, speed, dance, view, air }], n frames each. */
export function strip(rows, n = 6, look = {}) {
  const tiles = []; for (const r of rows) for (let i = 0; i < n; i++) { const F = new Flair(), to = (r.secs * (i + 0.5)) / n; let J = null, a = null; for (let t = 0; t <= to; t += 1 / 60) { a = { ...base, ...r.at(t) }; J = F.step(flairOf(a, t + 1, r.dance ?? 'hop', r.speed ?? 0), 1 / 60); } const v = r.view ?? [0.9, 1.9, 0.75]; tiles.push({ look, view: v, label: `${r.name} ${to.toFixed(2)}`, t: to + 1, step: J, ball: F.grip > 0.3 ? F.hold : null, state: { stride: to * 2, speed: r.run ?? 0, grounded: !r.air, airTime: r.air ? 0.3 : 0, y: r.air ? 0.8 : 0.4 } }); }
  return sheet(tiles, n);
}
export const dunks = (names) => names.map((name) => { let n = 0; while (dunkOf({ n, T: 0.6, big: true }) !== name) n++; return { name, secs: 0.6, air: true, at: (t) => ({ have: true, slam: Math.min(1, t / 0.6), T: 0.6, n }) }; });
export const shots = (kinds) => kinds.map((k) => ({ name: k, secs: 0.6, air: true, at: (t) => ({ have: true, aim: k, at: t - 0.14, best: 0.36, n: 1 }) }));
export const moves = (kinds) => kinds.map((k) => ({ name: k, secs: 0.45, at: (t) => ({ have: true, move: k, deke: t < 0.34 ? t / 0.34 : -1 }) }));
export const shows = (how, ns) => ns.map((n) => ({ name: how + n, secs: 2.4, at: (t) => ({ cheer: how, age: t, n }) }));
