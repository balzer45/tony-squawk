// On foot in the city: taking cover, and the button you hold to change between race mode and walking mode. No drawing.
//   b.walk: true in walking mode. Otherwise the bird runs as in a race wherever it goes, on the road or off it. b.cover: null, or what you are behind: { x, z, hx, hz (0: round), h, ax (which way its face looks: 0 x, 1 z), s (+1 or -1), u (metres along the face), a (round: the angle), low, out (0 hidden, 1 leaning out), k (which end you lean round) }.
import { clamp, wrapAngle } from '../core/math.js';
import { cityFloor, theCity } from './city.js';

const hyp = Math.hypot, GAP = 0.78, REACH = 1.7, LOW = 2.55, LEAN = 1.55, CREEP = 4.4;
export const HOLD = 0.45;
/** Triangle held changes the mode; a tap does what it always did, when it is let go. Returns the buttons as the rest should see them. */
export function modeHold(s, b, inp, dt) {
  const down = !!inp.tri; let tap = false; if (down) { b.triT = (b.triT ?? 0) + dt; if (b.triT >= HOLD && !b.triDone) { b.triDone = true; b.walk = !b.walk; b.latch = false; s.tell(b, 'shift', { up: !b.walk }); s.say(b, b.walk ? 'Walking mode' : 'Race mode: run like in a race, anywhere', b.walk ? '#7ff5c0' : '#ffd21f'); } } else { tap = b.triT > 0 && !b.triDone; b.triT = 0; b.triDone = false; }
  return { ...inp, tri: tap, honk: inp.keys ? inp.honk : tap };
}

/** Things a bird can hide behind: tall enough, standing on the ground, and wider than a lamp post. */
function* walls(s, b, m) {
  for (const L of [theCity().near(b.x, b.z), s.solids]) for (const o of L) { if (o.h < b.y + 0.95 || o.from > b.y + 0.5 || (!o.hz && (o.hx < 0.6 || o.hx > 3.2)) || (o.hz && Math.max(o.hx, o.hz) < 0.7)) continue; if (Math.abs(o.x - b.x) < o.hx + m && Math.abs(o.z - b.z) < (o.hz || o.hx) + m) yield o; }
}
export const normalOf = (C) => (C.hz ? (C.ax ? [0, C.s] : [C.s, 0]) : [Math.sin(C.a), Math.cos(C.a)]);
/** Along the face, the way u grows. */
export const alongOf = (C) => (C.hz ? (C.ax ? [1, 0] : [0, 1]) : [Math.cos(C.a), -Math.sin(C.a)]);
const half = (C) => (C.ax ? C.hx : C.hz), spotOf = (C, lean = 0) => { const [nx, nz] = normalOf(C), [tx, tz] = alongOf(C), d = C.hz ? (C.ax ? C.hz : C.hx) + GAP : C.hx + GAP, u = (C.hz ? C.u : 0) + lean; return [C.x + nx * d + tx * u, C.z + nz * d + tz * u]; };
/** Which end you could look round from here: 1, -1, or 0 for neither. Something round always has both, so it is the end nearer the middle of the screen. */
const endOf = (C, view) => { if (!C.hz) { const [tx, tz] = alongOf(C); return tx * Math.sin(view) + tz * Math.cos(view) >= 0 ? 1 : -1; } const L = half(C); return L - Math.abs(C.u) < 0.95 ? (L < 0.95 ? (alongOf(C)[0] * Math.sin(view) + alongOf(C)[1] * Math.cos(view) >= 0 ? 1 : -1) : Math.sign(C.u) || 1) : 0; };
/** The best thing to hide behind from where b stands, or null. wx, wz: where it is heading. */
export function findCover(s, b, wx = 0, wz = 0) {
  let best = null, bs = 1e9; const w = hyp(wx, wz), fx = w > 0.3 ? wx / w : Math.sin(b.view), fz = w > 0.3 ? wz / w : Math.cos(b.view), take = (C, d) => { const [nx, nz] = normalOf(C), q = d + (fx * nx + fz * nz) * 0.9; if (d < REACH && q < bs) { bs = q; best = C; } };
  for (const o of walls(s, b, REACH + 0.7)) { const dx = b.x - o.x, dz = b.z - o.z, C = { x: o.x, z: o.z, hx: o.hx, hz: o.hz, h: o.h, ax: 0, s: 1, u: 0, a: 0, low: o.h - b.y < LOW, out: 0, k: 0, t: 0, off: 0 };
    if (!o.hz) take({ ...C, a: Math.atan2(dx, dz) }, hyp(dx, dz) - o.hx - 0.6); else { if (Math.abs(dz) < o.hz + 0.3 && Math.abs(dx) > o.hx - 0.1) take({ ...C, ax: 0, s: Math.sign(dx) || 1, u: clamp(dz, -o.hz + 0.2, o.hz - 0.2) }, Math.abs(dx) - o.hx - 0.6); if (Math.abs(dx) < o.hx + 0.3 && Math.abs(dz) > o.hz - 0.1) take({ ...C, ax: 1, s: Math.sign(dz) || 1, u: clamp(dx, -o.hx + 0.2, o.hx - 0.2) }, Math.abs(dz) - o.hz - 0.6); } }
  if (best && !stands(s, b, ...spotOf(best))) return null; return best;
}
/** Could it stand there: no other wall in the way, and the same ground under its feet. */
const stands = (s, b, x, z) => { const q = { x, y: b.y, z, vx: 0, vz: 0, act: b.act }; s.game.walls(s, q); return hyp(q.x - x, q.z - z) < 0.12 && Math.abs(cityFloor(x, z, b.y) - Math.max(0, b.y)) < 0.75; };
export const leave = (b) => { b.cover = null; b.low = 0; b.held.r1 = true; };
/** Is it out of the line of fire of whoever stands at x, z? Only if the cover is between them. */
export function hiddenFrom(b, x, z) { const C = b.cover; if (!C || C.out > 0.4) return false; const [nx, nz] = normalOf(C), [px, pz] = spotOf(C); return (x - px) * nx + (z - pz) * nz < -0.4; }
/** Does it have to look over or round the cover to see where it is aiming? */
export const facingIn = (b) => { const [nx, nz] = normalOf(b.cover); return Math.sin(b.view) * nx + Math.cos(b.view) * nz < 0.15; };
/** Can it shoot from where it is? Behind a high wall only from the end of it. */
export const clearShot = (b) => { const C = b.cover; return !C || !facingIn(b) || C.low || C.out > 0.7 || C.k !== 0; };

/** One step behind cover, or getting into it. Returns true while the cover has the bird. aim: gun up. */
export function coverStep(s, b, inp, dt) {
  const press = !!inp.r1 && !b.held.r1; b.held.r1 = !!inp.r1; let C = b.cover;
  if (!C) { b.low = 0; if (!press || !b.grounded || b.race || b.stun > 0) return false; C = findCover(s, b, inp.wx, inp.wz); if (!C) return false; b.cover = C; b.vx = b.vz = 0; b.dashT = 0; b.latch = false; b.finished = false; b.held.dash = true; s.tell(b, 'land', { grade: 'ok', force: 0.25 }); return true; }
  C = b.cover = { ...C }; C.t += dt; const [nx, nz] = normalOf(C), [tx, tz] = alongOf(C), aim = b.arm.out && !!inp.l2 && b.arm.load <= 0, go = inp.wx * tx + inp.wz * tz, away = inp.wx * nx + inp.wz * nz;
  C.off = away > 0.55 && away > Math.abs(go) && !aim ? C.off + dt : 0; const off = (press && C.t > 0.2) || (inp.jump && !b.held.jump) || (inp.circle && !b.held.dash) || C.off > 0.22 || b.stun > 0; if (off) { leave(b); b.held.dash = true; return false; }
  b.held.jump = !!inp.jump; b.held.dash = !!inp.dash || !!inp.circle; C.k = C.low ? 0 : endOf(C, b.view); const inward = facingIn(b), lean = aim && inward;
  let step = lean ? (!C.low && !C.k ? (Math.sign(C.u) || 1) * 7.5 : 0) : aim ? 0 : go * CREEP * (Math.abs(go) > 0.2 ? 1 : 0);
  if (step) { const was = { u: C.u, a: C.a }; if (C.hz) C.u = clamp(C.u + step * dt, -half(C) + 0.2, half(C) - 0.2); else C.a = wrapAngle(C.a + (step * dt) / (C.hx + GAP)); if (!stands(s, b, ...spotOf(C))) { Object.assign(C, was); step = 0; } else if (C.hz && C.u === was.u) step = 0; }
  const want = lean && (C.low || C.k) ? 1 : 0; C.out = want ? Math.min(1, C.out + dt * 6.5) : Math.max(0, C.out - dt * 6.5); let shift = C.low || !C.k ? 0 : C.k * LEAN * C.out; if (shift && !stands(s, b, ...spotOf(C, shift))) shift = 0;
  const [px, pz] = spotOf(C, shift), dx = px - b.x, dz = pz - b.z, d = hyp(dx, dz), m = Math.min(1, (11 * dt) / Math.max(d, 1e-6)); b.x += dx * m; b.z += dz * m; b.vx = b.vz = 0; if (d > 3.2) { leave(b); return false; }
  b.y = Math.max(cityFloor(b.x, b.z, b.y), 0); b.vy = 0; b.grounded = true; b.sprint = false; const was = b.psi; if (aim || b.arm.cool > 0) b.psi += wrapAngle(b.view - b.psi) * Math.min(1, 18 * dt); else { const way = step ? Math.sign(step) : C.way ?? 1; C.way = way; b.psi += wrapAngle(Math.atan2(tx * way, tz * way) - b.psi) * Math.min(1, 12 * dt); }
  b.speed = Math.abs(step); b.yawRate = wrapAngle(b.psi - was) / dt; b.stride += (b.speed * dt) / 2.1; b.low = (C.low ? 0.62 : 0.2) * (1 - C.out); return true;
}
/** Which shoulder to look over: the side with room, and round a corner the open side. 1 right, -1 left. */
export function shoulder(s, b, solidAt, wide, up) {
  const cs = Math.cos(b.view), sn = Math.sin(b.view), C = b.cover; if (C && !C.low && C.k && facingIn(b)) { const [tx, tz] = alongOf(C); return (-cs * tx + sn * tz) * C.k >= 0 ? 1 : -1; }
  const free = (k) => { for (let d = 0.6; d <= wide + 0.5; d += 0.4) if (solidAt(s, b.x - cs * d * k, b.y + up, b.z + sn * d * k)) return false; return true; }, now = b.arm.side >= 0 ? 1 : -1; if (free(1)) return now > 0 || b.arm.keep <= 0 ? 1 : now; return free(-1) ? -1 : now;
}
