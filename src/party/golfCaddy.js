// The caddy: tries shots out in its head and says which one it would play. Rivals follow it as well as their skill allows; players get its club, its line and a mark on the meter.
import { clamp, wrapAngle } from '../core/math.js';
import { CLUBS, PUTT, ballStep, newBall, reachOf, strike } from './golfBall.js';

const hyp = Math.hypot, FALL = 1 / 30;
/** Plays one shot to its end without touching the real ball. */
export function tryOut(H, b, shot, { wind = null, nocup = false, t = 0 } = {}) {
  const o = newBall(b.ball.x, b.ball.y, b.ball.z), env = { t, wind, nocup, ghost: true }; strike(o, H, b.S, shot); let n = 0; for (; n < 700 && (o.mode === 'fly' || o.mode === 'roll'); n++) ballStep(o, H, env, o.mode === 'roll' && hyp(o.vx, o.vz) < 6 && CLUBS[shot.club].putt ? 1 / 60 : FALL); return o;
}
/** Roughly how many more strokes a ball lying there needs. */
export function worthOf(H, o) {
  if (o.mode === 'cup') return 0; const wet = o.mode === 'wet', x = wet ? o.sx : o.x, z = wet ? o.sz : o.z, lie = wet ? 'rough' : H.lie(x, z), d = H.left(x, z) * (H.grav < 1 ? 0.55 : 1), putt = hyp(H.pin.x - x, H.pin.z - z);
  return (wet ? 1.15 : 0) + (lie === 'green' ? 1 + clamp((putt - 1) / 13, 0, 1.1) : 1.95 + d / 78 + (lie === 'sand' ? 0.55 : lie === 'rough' ? 0.25 : 0));
}
const heading = (b, x, z) => Math.atan2(x - b.ball.x, z - b.ball.z);
/** Which putter reaches: the shortest one with a little to spare. */
export const putterFor = (d) => (d < 4 ? PUTT + 2 : d < 10 ? PUTT + 1 : PUTT);
/** Line and strength of a putt: try it, see where it goes, correct. fixed: keep the line and only find the strength. */
export function readPutt(H, b, club, fixed = null, rounds = 5) {
  const pin = H.pin, d = Math.max(0.05, hyp(pin.x - b.ball.x, pin.z - b.ball.z)), base = heading(b, pin.x, pin.z), max = CLUBS[club].putt; let view = fixed ?? base, power = clamp((d + 0.45) / max, 0.03, 1);
  for (let i = 0; i < rounds; i++) { const o = tryOut(H, b, { view, club, power, lie: 'green' }, { nocup: true }), dx = o.x - b.ball.x, dz = o.z - b.ball.z, went = dx * Math.sin(base) + dz * Math.cos(base), off = dx * Math.cos(base) - dz * Math.sin(base), k = clamp((d + 0.45) / Math.max(0.3, went), 0.5, 1.9); power = clamp(power * (0.25 + 0.75 * k), 0.02, 1); if (fixed === null) view = base + wrapAngle(view - base) - clamp(off / Math.max(d, went), -0.35, 0.35) * 0.9; }
  return { view, club, power };
}
/** Where on the meter the pin is for this club along this line: a fraction of a full swing, over 1 if it is out of reach. */
export function markOf(H, b, club, lie, boost) {
  const d = hyp(H.pin.x - b.ball.x, H.pin.z - b.ball.z), view = heading(b, H.pin.x, H.pin.z); if (CLUBS[club].putt) return d + 0.45 > CLUBS[club].putt * 1.02 ? 1.2 : readPutt(H, b, club, view, 4).power;
  const reach = reachOf(b.S, club, lie, H, boost); let p = clamp(d / reach, 0.05, 1); for (let i = 0; i < 3; i++) { const o = tryOut(H, b, { view, club, power: p, lie, boost }, { nocup: true }); if (o.mode === 'wet') return d > reach ? 1.2 : clamp(d / reach, 0.05, 1); const went = (o.x - b.ball.x) * Math.sin(view) + (o.z - b.ball.z) * Math.cos(view), next = p * clamp(d / Math.max(1, went), 0.6, 1.6); if (next > 1.04) return 1.2; p = clamp(next, 0.04, 1); } return p;
}
/** Starts thinking about the shot a bird has in front of it. Call think() with it until it says done. */
export function consider(H, b, lie, { wind = null, boost = 1 } = {}) {
  const pin = H.pin, d = hyp(pin.x - b.ball.x, pin.z - b.ball.z), list = [], edge = hyp((b.ball.x - H.oval[0]) / H.oval[2], (b.ball.z - H.oval[1]) / H.oval[3]);
  if (lie === 'green' || (edge < 1.25 && lie !== 'sand' && d < 20)) return { H, b, lie, putt: putterFor(d), best: null, done: false }; const reach = CLUBS.map((C, i) => (C.putt ? 0 : reachOf(b.S, i, lie, H, boost)));
  const legal = [0, 1, 2, 3, 4, 5, 6].filter((i) => (i ? true : lie === 'tee')), first = (n) => { const ok = legal.filter((i) => reach[i] >= n * 0.92); return ok.length ? ok.at(-1) : legal[0]; };
  // at the pin, with the shortest club that gets there and the one above it; and at spots along the fairway for the long clubs
  if (d < reach[legal[0]] * 1.35) { const c = first(d), up = legal[legal.indexOf(c) - 1]; for (const club of [c, up]) if (club !== undefined) for (const k of [1, 0.88]) { const p = clamp((d * k) / reach[club], 0.05, 1); list.push({ view: heading(b, pin.x, pin.z), club, power: p }); if (club === c) for (const a of [-0.07, 0.07]) list.push({ view: heading(b, pin.x, pin.z) + a, club, power: p }); } }
  const total = H.left(b.ball.x, b.ball.z); if (total > reach[first(1e9)] * 0.8) for (const club of legal.slice(0, 4)) for (const k of [1, 0.84]) { const far = reach[club] * k * 1.14; if (far > total) continue; const [x, z] = H.ahead(b.ball.x, b.ball.z, far); list.push({ view: heading(b, x, z), club, power: k }); if (k === 1) for (const a of [-0.1, 0.1]) list.push({ view: heading(b, x, z) + a, club, power: 1 }); }
  if (!list.length) list.push({ view: heading(b, pin.x, pin.z), club: first(d), power: 1 }); return { H, b, lie, wind, boost, list, i: 0, best: null, value: 99, done: false };
}
/** Thinks for a moment: n shots, or one putt. Returns true when the mind is made up. best: { view, club, power }. */
export function think(I, n = 3) {
  if (I.done) return true; if (I.putt !== undefined) { I.best = readPutt(I.H, I.b, I.putt); I.done = true; return true; }
  for (; n > 0 && I.i < I.list.length; n--) { const q = I.list[I.i++], shot = { ...q, lie: I.lie, boost: I.boost }, o = tryOut(I.H, I.b, shot, { wind: I.wind, nocup: true }); let v = worthOf(I.H, o); if (v < I.value) { I.value = v; I.best = q; } const d = hyp(I.H.pin.x - I.b.ball.x, I.H.pin.z - I.b.ball.z), went = hyp(o.x - I.b.ball.x, o.z - I.b.ball.z); if (o.mode !== 'wet' && o.mode !== 'cup' && !q.again && Math.abs(went - d) > 3 && d < went * 1.4 + 5) { const p = clamp((q.power * d) / Math.max(1, went), 0.05, 1); if (Math.abs(p - q.power) > 0.02 && I.list.length < 30) I.list.push({ ...q, power: p, again: true }); } }
  I.done = I.i >= I.list.length; return I.done;
}
