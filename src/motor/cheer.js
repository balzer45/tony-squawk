// After the flag: the winners' party. Which part is on when, where it stands, and what the winner's car does. The race computer runs the clock, so everybody in the house sees the same.
//   s.cheer: seconds since it began. s.cast: the first three (stock cars: the winner alone), and from then on everybody else has gone home.
import { along, place, surface } from './track.js';
import { wallsAt } from './road.js';

const { PI, sin, cos, min, max } = Math, ease = (q) => q * q * (3 - 2 * q), c01 = (v) => max(0, min(1, v));
/** Each part: [name, from, to]. */
export const PARTS = { grand: [['park', 0, 6.5], ['steps', 6.5, 14.5], ['spray', 14.5, 23]], stock: [['burn', 0, 7.5], ['roof', 7.5, 12.5], ['lane', 12.5, 22]] };
export const partAt = (kind, t) => { const L = PARTS[kind], p = L.find((q) => t < q[2]) ?? L.at(-1); return { k: p[0], t: t - p[1], q: c01((t - p[1]) / (p[2] - p[1])) }; };
export const LONG = (kind) => PARTS[kind].at(-1)[2];
/** The stage stands on the front straight, 46 meters past the line, and looks back at the line. */
export function stageOf(T) { const at = 46, w = min(along(T, T.hw, at), 7), [lo, hi] = wallsAt(T, at); let top = -1e9; for (const a of [-3, 0, 3]) for (const d of [-w, 0, w]) top = max(top, surface(T, at + a, d)); const p = place(T, at, 0); return { at, w: min(w, -lo - 0.5, hi - 0.5), x: p.x, z: p.z, y: top + 0.75, psi: p.h }; }
/** Starts the party. Returns false when there is nobody to cheer for. */
export function startCheer(s) {
  const grand = s.track.kind === 'grand', cast = s.order.slice(0, grand ? 3 : 1).filter((id) => s.birds[id].fin); if (!cast.length) return false;
  s.flag = 'cheer'; s.cheer = 0; s.cast = cast; s.caution = null; s.vsc = 0; s.spots = []; for (const b of s.birds) Object.assign(b, { pit: 0, job: null, pitReq: false, speed: 0, skid: 0, thr: 0, brk: 0, vx: 0, vz: 0, rpm: b.mind.spec.idle, gear: 0, orange: false, blue: false, boosting: 0, rough: 0, under: 0, rub: 0, lock: false }); for (const id of cast) Object.assign(s.birds[id], { gone: false, dead: false }); drive(s); return true;
}
const set = (s, b, at, d, turn, o = {}) => { const T = s.track, p = place(T, at, d); Object.assign(b, { x: p.x, y: p.y, z: p.z, psi: p.h + turn, view: p.h + turn, at: ((at % T.len) + T.len) % T.len, d, ...o }); };
/** Moves the cars of the party. */
export function drive(s) {
  const T = s.track, grand = T.kind === 'grand', P = partAt(T.kind, s.cheer), W = s.birds[s.cast[0]], S = stageOf(T);
  if (grand) { s.cast.forEach((id, i) => { const b = s.birds[id], q = ease(c01((s.cheer + (i ? 9 : 0)) / 3.2)), d = [0, -3.6, 3.6][i] * min(1, S.w / 6), at = S.at - 9 - (i ? 1.2 : 0); set(s, b, at - (1 - q) * 26, d, 0, { speed: i || s.cheer > 3.2 ? 0 : 16 * (1 - q), rpm: i || s.cheer > 3.4 ? 0 : 4000 + 4000 * (1 - q), thr: 0, gear: s.cheer > 3.2 ? 0 : 1 }); }); return; }
  // Stock cars: doughnuts around a spot in the middle of the straight, then the car stands, and in victory lane it is parked beside the stage.
  if (P.k === 'burn') { const run = 6.2, t = min(P.t, run), k = min(1, t / 0.8), stop = c01((P.t - run + 0.9) / 0.9), a = 2.5 * (t - 0.4 * k), r = min(3.2, S.w - 3.4); set(s, W, 16 + sin(a) * r, cos(a) * r - r * 0.2, -a * 1 - PI / 2 + 0.5, { speed: 12 * (1 - stop), skid: 1 - stop, thr: 1 - stop, rpm: 8600 * (1 - stop) + 900 * stop, gear: 1, vx: 0, vz: 0, loose: 1 - stop, steerW: -0.35 }); W.rest = W.psi; return; }
  if (P.k === 'roof') { Object.assign(W, { speed: 0, skid: 0, thr: 0, rpm: 0, gear: 0 }); return; }
  set(s, W, S.at - 6.3, min(3.7, S.w - 2.2), 0.95, { speed: 0, skid: 0, rpm: 0, gear: 0, steerW: 0 });
}
/** Who the picture is about right now: a place among the first three, 0 being the winner. */
export function starOf(s) { const P = partAt(s.track.kind, s.cheer ?? 0); if (P.k !== 'steps') return 0; const n = s.cast.length - 1 - Math.floor(P.t / 2.4); return max(0, min(s.cast.length - 1, n)); }
