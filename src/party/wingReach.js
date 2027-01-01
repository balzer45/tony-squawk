// Wing-tip IK helpers: treats the tip of each flamingo wing (and any held racket, bat, or mitt) as a hand.
import * as THREE from 'three';
import { clamp } from '../core/math.js';

const goal = new THREE.Vector3();
const rest = new THREE.Vector3();
const want = new THREE.Quaternion();
const UP = new THREE.Vector3(0, 1, 0);

/** Returns the flamingo's right (side < 0) or left (side > 0) wing entry. */
export const wingOf = (model, side) => model?.wings?.find((w) => (side < 0 ? w.side < 0 : w.side > 0)) ?? null;

/**
 * Aims a wing so its tip (or held tool sweet spot at local -tipZ) touches world position (x, y, z).
 * k: blend factor [0..1] from current pose toward the target.
 */
export function wingTipReach(w, x, y, z, k = 1, { tipZ = w?.tipZ ?? 0.88, tipY = -0.16, minScale = 0.9, maxScale = 2.0, stretch = true } = {}) {
  if (!w?.g?.parent || k <= 0) return { dist: Infinity, reached: false };
  const g = w.g;
  g.parent.updateWorldMatrix(true, false);
  g.parent.worldToLocal(goal.set(x, y, z)).sub(g.position);
  const d = goal.length();
  if (d < 1e-4) return { dist: 0, reached: true };
  const s = stretch ? clamp(d / tipZ, minScale, maxScale) : 1;
  rest.set(0, tipY * (1 + 0.1 * k), -tipZ * s).normalize();
  goal.divideScalar(d);
  if (rest.dot(goal) < -0.999) want.setFromAxisAngle(UP, Math.PI);
  else want.setFromUnitVectors(rest, goal);
  g.quaternion.slerp(want, k);
  g.scale.set(1, 1 + 0.1 * k, g.scale.z + (s - g.scale.z) * k);
  return { dist: d, reached: d <= tipZ * maxScale + 0.15 };
}

/**
 * Places both wing tips on opposite sides of a ball at (x, y, z) so the flamingo cradles/catches/holds it with its wing hands.
 */
export function wingHandsHold(model, x, y, z, psi, radius = 0.34, k = 1, opts = {}) {
  if (!model?.wings || k <= 0) return;
  const rx = Math.cos(psi) * radius;
  const rz = -Math.sin(psi) * radius;
  const left = wingOf(model, 1);
  const right = wingOf(model, -1);
  if (left) wingTipReach(left, x + rx, y, z + rz, k, opts);
  if (right) wingTipReach(right, x - rx, y, z - rz, k, opts);
}

/**
 * Piecewise smooth swing arc passing from `from` through `hit` at `u = peak` and on to `through` at `u = 1`.
 */
export function sweepArc(from, hit, through, u, peak = 0.45, out = [0, 0, 0]) {
  const t = clamp(u, 0, 1);
  if (t <= peak) {
    const a = peak > 0 ? t / peak : 1;
    const e = a * a * (3 - 2 * a);
    out[0] = from[0] + (hit[0] - from[0]) * e;
    out[1] = from[1] + (hit[1] - from[1]) * e;
    out[2] = from[2] + (hit[2] - from[2]) * e;
  } else {
    const a = (t - peak) / Math.max(1e-4, 1 - peak);
    const e = 1 - (1 - a) * (1 - a);
    out[0] = hit[0] + (through[0] - hit[0]) * e;
    out[1] = hit[1] + (through[1] - hit[1]) * e;
    out[2] = hit[2] + (through[2] - hit[2]) * e;
  }
  return out;
}
