// Pure-pursuit driver. Used by the tests and as the solo sparring partner; seed of the full AI.
import { clamp, wrapAngle } from '../core/math.js';
import { SURFACES } from './tuning.js';

export function paceBot(f, track, skill = 0.92) {
  const v = Math.max(f.speed, 4), la = 7 + v * 0.5;
  const p = track.sample(f.s + la);
  const apex = -clamp(p.kappa * 60, -1, 1) * (p.half - 2.5);   // inside of the coming bend
  const tx = p.x - Math.cos(p.psi) * apex, tz = p.z + Math.sin(p.psi) * apex;
  const alpha = wrapAngle(Math.atan2(tx - f.x, tz - f.z) - f.psi);
  const wanted = (2 * v * Math.sin(alpha)) / Math.hypot(tx - f.x, tz - f.z);
  const mu = f.T.grip * SURFACES[f.surface].grip;
  const cap = Math.min(v / f.T.minRadius, (0.97 * mu) / v);

  // Braking zones: v^2 <= vCorner^2 + 2 * a * distance, for every point ahead.
  let vOk = Infinity;
  for (let s = 0; s < 90; s += 6) {
    const q = track.sample(f.s + s), g = SURFACES[track.surfaceAt(f.s + s, 0)].grip * f.T.grip;
    const vc2 = (g * skill) / Math.max(Math.abs(q.kappa), 1e-4);
    vOk = Math.min(vOk, Math.sqrt(vc2 + 2 * 14 * s));
  }
  return {
    throttle: v < vOk ? 1 : 0, brake: v > vOk + 1.5 ? clamp((v - vOk) / 6, 0.2, 1) : 0,
    steer: clamp(-wanted / cap, -1, 1), pitch: f.pitch > f.slope + 0.05 ? 1 : 0,
    drift: false, boost: Math.abs(track.sample(f.s + 50).kappa) < 0.004 && f.tank > 0.3,
  };
}
