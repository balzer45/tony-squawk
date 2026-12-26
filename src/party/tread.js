// Running on a floor that holds: every change of speed is a foot pushing against the ground. Shared by the ball games. No rendering.
// Straight on, each stride drives a little and carries a little. A hard cut or a stop plants a foot first: the old way dies within a step, then the leg pushes off the new way.
// Sideways nothing glides: a foot on the floor keeps the bird going where it runs.
//   b.dig: how long the planted foot still brakes   b.kick: how long the push that follows lasts
import { clamp } from '../core/math.js';

const hyp = Math.hypot;
/** Is this bird running on the floor, and not in the middle of something that throws it about? */
export const treads = (b, o) => b.grounded && b.stun <= 0 && !(b.deke > 0) && !(b.snag > 0) && !(b.moveT > 0) && !o.glide;
/** One step of time for the feet of b. wx, wz: where to, at most 1 long. top: how fast. push, halt: how strong this bird's legs are at it right now, 1 is plain. */
export function tread(b, wx, wz, top, dt, { push = 1, halt = 1, build = true } = {}) {
  const S = b.S, want = hyp(wx, wz), v = hyp(b.vx, b.vz), beat = v > 2 ? 1 + 0.45 * Math.sin((b.stride % 1) * Math.PI * 2) : 1; b.dig = Math.max(0, (b.dig ?? 0) - dt); b.kick = Math.max(0, (b.kick ?? 0) - dt);
  const slow = (rate) => { const n = Math.max(0, v - rate * dt); if (v > 0) { b.vx *= n / v; b.vz *= n / v; } };
  if (want < 0.1) { if (v > 0) slow((v > 4 ? 40 : 34) * S.stop ** 0.7 * clamp(halt, 0.75, 1.3) * (0.7 + 0.3 * beat)); b.cutting = false; return; }
  const ux = wx / want, uz = wz / want, along = b.vx * ux + b.vz * uz;
  if (v > 3 && along < v * 0.5 && !(b.dig > 0) && !b.cutting) { b.cutting = true; b.dig = clamp(0.05 + v * 0.014, 0.08, 0.2) / S.turn ** 0.5; }   // too sharp to run round: plant
  if (b.cutting) { if (b.dig > 0 && v > 1.4) { slow(50 * S.turn ** 0.5 * (0.6 + 0.4 * clamp(halt, 0.7, 1.4))); if (b.dig > 0) return; } b.cutting = false; b.dig = 0; b.kick = 0.15; }
  const px = b.vx - ux * along, pz = b.vz - uz * along, p = hyp(px, pz), hold = 34 * S.turn * (b.kick > 0 ? 1.3 : 1); if (p > 0) { const n = Math.max(0, p - hold * dt) / p; b.vx = ux * along + px * n; b.vz = uz * along + pz * n; }
  const goal = top * want, left = goal - along; if (Math.abs(left) < 1e-4) return; const fresh = b.kick > 0 ? Math.max(38 * push, 46 * S.accel) : 38 * S.accel * push * (build ? 1 - 0.55 * clamp(along / Math.max(top, 1), 0, 1) : 1), rate = left > 0 ? fresh * beat : 24 * S.stop ** 0.5; const step = clamp(left, -rate * dt, rate * dt); b.vx += ux * step; b.vz += uz * step;
}
/** What the body does about it, for the eyes: how hard it pushes ahead or brakes, and into the curve. m keeps the last picture. */
export function heave(m, v, dt) {
  if (!(dt > 0)) return m.out; const ax = m.vx === undefined ? 0 : (v.vx - m.vx) / dt, az = m.vz === undefined ? 0 : (v.vz - m.vz) / dt; m.vx = v.vx; m.vz = v.vz; const S = Math.sin(v.psi), C = Math.cos(v.psi), k = 1 - Math.exp(-13 * dt), on = v.grounded ? 1 : 0; m.f = (m.f ?? 0) + (clamp(((ax * S + az * C) / 34) * on, -1, 1) - (m.f ?? 0)) * k; m.r = (m.r ?? 0) + (clamp(((ax * C - az * S) / 34) * on, -1, 1) - (m.r ?? 0)) * k; return (m.out = { fwd: m.f, side: m.r });
}
