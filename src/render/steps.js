// Feet that stay where they are put. While a foot carries the bird it is pinned to the floor, then it swings to the next place, whichever way the bird goes; standing still, it steps after the body only when it has to.
// Only for the eyes: nothing in a match depends on it.
import { Vector3 } from 'three';
import { clamp } from '../core/math.js';

const hyp = Math.hypot, soft = (p) => p * p * (3 - 2 * p), A = new Vector3(), B = new Vector3(), REACH = 1.38, UP = 0.68, LOW = 0.7;
export class Steps {
  constructor() { this.legs = [-1, 1].map((side) => ({ side, x: 0, z: 0, y: 0, fx: 0, fz: 0, on: false, step: 0, live: false })); }
  /** Where one foot is now, in the world. f: the bird, pin: metres to a step at this speed, K: how long its legs are, wide: how far out a foot stands. */
  place(i, f, psi, dt, K, wide) {
    const m = this.legs[i], other = this.legs[1 - i], vx = f.vx ?? 0, vz = f.vz ?? 0, v = hyp(vx, vz), hx = f.x + Math.cos(psi) * m.side * wide, hz = f.z - Math.sin(psi) * m.side * wide; let d = hyp(m.x - hx, m.z - hz); if (!m.live || d > 2.6) { Object.assign(m, { x: hx, z: hz, y: 0, on: true, step: 0, live: true }); d = 0; }
    if (v > 0.7) {
      const L = f.pin, share = clamp((1.15 * K) / (2 * L), 0.26, 0.62), u = (((f.stride / 2 + (m.side > 0 ? 0.5 : 0)) % 1) + 1) % 1, tx = hx + (vx / v) * L * share, tz = hz + (vz / v) * L * share; m.step = 0;
      if (u < share) { if (!m.on) { m.on = true; m.x = tx; m.z = tz; } m.y = 0; } else { if (m.on) { m.on = false; m.fx = m.x; m.fz = m.z; } const p = (u - share) / (1 - share), e = soft(p); m.x = m.fx + (tx - m.fx) * e; m.z = m.fz + (tz - m.fz) * e; m.y = Math.sin(p * Math.PI) * (0.12 + 0.32 * Math.min(1, v / 9)) * K; }
    } else {
      if (!m.step && (!m.on || (d > 0.27 && !other.step))) { m.step = 0.0001; m.fx = m.x; m.fz = m.z; m.fy = m.y; m.on = true; }
      if (m.step) { m.step = Math.min(1, m.step + dt / 0.2); const e = soft(m.step); m.x = m.fx + (hx - m.fx) * e; m.z = m.fz + (hz - m.fz) * e; m.y = Math.max(m.fy * (1 - e), Math.sin(m.step * Math.PI) * 0.14 * K); if (m.step >= 1) { m.step = 0; m.y = 0; } }
    }
    const far = hyp(m.x - hx, m.z - hz), most = 1.12 * K; if (far > most) { m.x = hx + ((m.x - hx) * most) / far; m.z = hz + ((m.z - hz) * most) / far; } return m;
  }
  /** Bends one leg so that its foot is there. hip, knee and ankle are in the space of the leaning body; knee and ankle are moved towards the answer by w. */
  bend(i, f, psi, lean, hip, knee, ankle, K, floor, w) {
    const m = this.legs[i], dx = m.x - f.x, dz = m.z - f.z, C = Math.cos(psi), S = Math.sin(psi); A.set(dx * C - dz * S, m.y + floor, dx * S + dz * C).sub(lean.position).applyQuaternion(this.back ??= lean.quaternion.clone()); A.sub(hip);
    const most = REACH * K * 0.995, flat = Math.min(hyp(A.x, A.z), most * 0.96), was = hyp(A.x, A.z) || 1; A.x *= flat / was; A.z *= flat / was; A.y = Math.max(A.y, -Math.sqrt(most * most - flat * flat));   // too far to stay down: up on the toes
    let d = A.length(); if (d < 0.3 * K) { A.multiplyScalar((0.3 * K) / (d || 1)); d = 0.3 * K; } const a = UP * K, b = LOW * K, along = clamp((a * a - b * b + d * d) / (2 * d), -a, a), out = Math.sqrt(Math.max(0, a * a - along * along)); A.divideScalar(d); B.set(0, 0, 1).addScaledVector(A, -A.z); if (B.lengthSq() < 0.001) B.set(0, 1, 0); B.normalize();
    B.multiplyScalar(out).addScaledVector(A, along).add(hip); A.multiplyScalar(d).add(hip); knee.lerp(B, w); ankle.lerp(A, w); return m;
  }
  /** Once per picture, before the legs. */
  begin(lean) { (this.back ??= lean.quaternion.clone()).copy(lean.quaternion).invert(); }
}
