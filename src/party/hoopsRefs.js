// The three officials. They follow the play from their own places, and nothing starts again after a whistle until one of them has fetched the ball, taken it to the spot, looked round and handed it over.
// After a basket there is no waiting: the side that was scored on takes the ball out of the net itself.
import { clamp, wrapAngle } from '../core/math.js';
import { BALL, FLOOR } from './hoops.js';

const { HX, CX, CZ } = FLOOR, hyp = Math.hypot, OUT = 1.1;
export const newRefs = () => [[0, -CZ - OUT], [6, CZ + OUT], [-8, CZ + OUT]].map(([x, z], id) => ({ id, x, z, vx: 0, vz: 0, psi: 0, speed: 0, stride: 0, sign: '', until: 0 }));
/** A signal with the wings. what: foul, travel, three, good, out, time, tip. */
export const signal = (s, i, what, secs = 1.6) => { const r = s.refs?.[i]; if (r) { r.sign = what; r.until = s.time + secs; } };
export const nearRef = (s, x, z) => (s.refs ?? []).reduce((n, r) => (n && hyp(n.x - x, n.z - z) <= hyp(r.x - x, r.z - z) ? n : r), null);
/** Walk or run somewhere. most: as fast as it takes. */
function to(r, x, z, dt, most = 8.6) { const dx = x - r.x, dz = z - r.z, d = hyp(dx, dz), v = Math.min(most, d * 2.6), k = Math.min(1, dt * 5), tx = d > 0.05 ? (dx / d) * v : 0, tz = d > 0.05 ? (dz / d) * v : 0; r.vx += (tx - r.vx) * k; r.vz += (tz - r.vz) * k; r.x += r.vx * dt; r.z += r.vz * dt; r.speed = hyp(r.vx, r.vz); r.stride += (r.speed * dt) / 2.1; return d; }
const look = (r, x, z, dt) => { r.psi += wrapAngle(Math.atan2(x - r.x, z - r.z) - r.psi) * Math.min(1, dt * 8); };
/** Where everybody stands: one under the hoop, one behind the play, one across from the ball. */
export function refStep(s, dt) {
  if (!s.refs) return; const o = s.ball, way = s.side < 0 ? Math.sign(o.x) || 1 : s.side ? -1 : 1, deep = clamp(o.x * way, -HX, HX) > 2, near = o.z >= 0 ? 1 : -1, busy = s.inb?.ref ?? s.free?.ref ?? -1;
  const spots = s.tip ? [[0, -2.6], [9, CZ + OUT], [-9, -CZ - OUT]] : deep ? [[way * (CX + OUT), near * 7.5], [way * (HX - 17), near * (CZ + OUT)], [way * (HX - 9), -near * (CZ + OUT)]] : [[o.x + way * 15, -CZ - OUT], [o.x - way * 5, CZ + OUT], [o.x + way * 7, CZ + OUT]];
  s.refs.forEach((r, i) => { if (r.until && s.time > r.until) { r.sign = ''; r.until = 0; } if (i === busy) return; const [x, z] = spots[i]; to(r, clamp(x, -CX - OUT, CX + OUT), z, dt, s.pause > 0 ? 3 : 8.6); if (r.speed > 6) look(r, r.x + r.vx, r.z + r.vz, dt); else look(r, o.x, o.z, dt); });
}
const HELD = 2.2, grip = (s, r) => { const o = s.ball; o.x = r.x + Math.sin(r.psi) * 0.65; o.z = r.z + Math.cos(r.psi) * 0.65; o.y = HELD; o.vx = o.vz = o.vy = 0; };
/** One step of getting the ball back for a throw-in. I: the throw-in. there: is the thrower in place? Returns true the moment the ball changes hands. */
export function fetchStep(s, I, there, dt) {
  const r = s.refs[I.ref], o = s.ball, tx = I.nz, tz = -I.nx, side = (r.x - I.x) * tx + (r.z - I.z) * tz >= 0 ? 1 : -1, X = clamp(I.x + tx * (I.by2 ??= side) * 1.75, -CX - OUT - 0.4, CX + OUT + 0.4), Z = clamp(I.z + tz * I.by2 * 1.75, -CZ - OUT - 0.4, CZ + OUT + 0.4);
  if (I.st === 'chase') { const d = hyp(o.x - r.x, o.z - r.z), left = Math.max(0.15, 2.1 - I.t); to(r, o.x, o.z, dt, Math.max(8, (d / left) * 1.4)); look(r, o.x, o.z, dt); if (d < 1.1 || I.t > 2.4) { I.st = 'carry'; I.t1 = I.t; } return false; }
  if (I.st === 'carry') { const d = hyp(X - r.x, Z - r.z), left = Math.max(0.15, 1.7 - (I.t - I.t1)); to(r, X, Z, dt, Math.max(6.5, (d / left) * 1.4)); look(r, X, Z, dt); grip(s, r); if (d < 0.35 || I.t - I.t1 > 2) { I.st = 'wait'; I.t1 = I.t; } return false; }
  // a look round: is everybody ready?
  to(r, X, Z, dt); look(r, I.x, I.z, dt); grip(s, r); const wait = I.t - I.t1, calm = s.birds.filter((b) => b.id !== I.by && b.human < 0 && b.speed > 7).length < 2; return there && wait > 0.7 && (calm || wait > 1.6);
}
/** Free throws: the official under the hoop bounces the ball to the shooter, every time. u: how far it is on its way. */
export function feed(s, r, b, u) { const o = s.ball, x = r.x + (b.x - r.x) * u, z = r.z + (b.z - r.z) * u; o.x = x; o.z = z; const k = u < 0.6 ? 1 - u / 0.6 : (u - 0.6) / 0.4; o.y = BALL + (u < 0.6 ? 1.8 : 2) * (u < 0.6 ? k * k : Math.sin(k * 1.5)); o.roll += 0.12; }
export const refTo = to, refLook = look, refGrip = grip;
