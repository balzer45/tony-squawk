// The hands and feet of a computer driver: follows a line, brakes for corners, catches slides. It turns the same wheel and presses the same pedals as a player.
import { clamp, wrapAngle } from '../core/math.js';
import { along, headingAt } from './track.js';
import { bendOf } from './track.js';
import { paceOf } from './physics.js';

/** Speeds for the racing line, shared by all cars that are alike. */
export function planOf(spec, T, o = {}) { const key = `${spec.kind}${Math.round(spec.cla * 50)}${Math.round(spec.power / 5000)}${Math.round(spec.mu * 100)}${o.tire}${Math.round((o.wet ?? 0) * 5)}`; T.plans ??= new Map(); if (!T.plans.has(key)) { if (T.plans.size > 12) T.plans.clear(); T.bend ??= bendOf(T, T.line); const p = paceOf(spec, T, T.bend, o); T.plans.set(key, p); } return T.plans.get(key); }

/** p: where it is { s, d }. want: { d: offset from the middle, or null for the racing line, k: share of the plan's speed, cap: a top speed }. Writes into ctl. */
export function steerTo(spec, T, c, b, p, want, plan, ctl) {
  const v = Math.hypot(c.vx, c.vy), look = clamp(5 + v * (spec.kind === 'grand' ? 0.3 : 0.36), 7, 46), s2 = p.s + look, d2 = want.d ?? along(T, T.line, s2), h = headingAt(T, s2), x = along(T, T.X, s2) - Math.cos(h) * d2, z = along(T, T.Z, s2) + Math.sin(h) * d2, slip = v > 6 ? clamp(Math.atan2(c.vy, Math.max(3, c.vx)), -0.5, 0.5) : 0;
  const dx = x - b.x, dz = z - b.z, dist = Math.hypot(dx, dz), err = wrapAngle(Math.atan2(dx, dz) - (b.psi + slip)), k = (2 * Math.sin(clamp(err, -1.2, 1.2))) / Math.max(4, dist), rate = k * Math.max(v, 3);
  // Enough lock for the bend, plus what the front tires need to slip, minus what the rear already does.
  const need = Math.abs(k) * v * v, grip = clamp((need - Math.abs(9.81 * Math.sin(c.bankNow ?? 0))) / (spec.mu * 13 + 0.03 * v * v * (spec.cla / 4)), 0, 1), lock = Math.atan(spec.base * k) + Math.sign(k) * spec.slipA * 0.5 * grip * 0.6 + (rate - c.r) * (v > 8 ? 0.1 : 0.02) + slip * (v > 8 ? 0.75 : 0);
  const most = spec.slipA * 1.25 + Math.abs(slip) + Math.abs(Math.atan(spec.base * k)) * 0.6; ctl.steer = clamp(clamp(lock, -most, most) / spec.lock, -1, 1);
  const at = p.s + v * 0.1, share = want.k ?? 1; let goal = along(T, plan.v, at) * share; const flat = along(T, plan.v, at + 5) >= along(T, plan.v, at) - 0.05; const miss = Math.abs(p.d - (want.d ?? along(T, T.line, p.s))), wide = Math.sign(k) * (p.d - (want.d ?? along(T, T.line, p.s))); if (wide > 0.7 && need > 4) goal *= 1 - Math.min(0.16, (wide - 0.7) * 0.05); void miss; if (want.cap !== undefined) goal = Math.min(goal, want.cap);
  const e = goal - v + (flat ? 1 : 0); ctl.thr = e > 0 ? clamp(0.12 + e * 0.75, 0, 1) : clamp(0.1 + e * 0.4, 0, 0.3); ctl.brk = e < -0.35 ? clamp((-e - 0.35) * (spec.kind === 'grand' ? 0.5 : 0.42), 0, 1) : 0; if (Math.abs(slip) > 0.16) { ctl.thr *= 0.35; ctl.brk *= 0.6; } if (Math.abs(c.r - rate) > 0.45 && v > 12) ctl.thr *= 0.5;
  ctl.auto = true; ctl.goal = goal; return ctl;
}
