// What the ground feels like, tire by tire: for the two motors of a controller, left and right, and for the force in a racing wheel.
import { GROUND } from './road.js';
import { clamp } from '../core/math.js';

const KINDS = Object.keys(GROUND), { PI, max, min, sin } = Math, LOOSE = { grass: 1, gravel: 1 };
/** The ground under all four tires as one number, so it travels to other computers cheaply. Tires: front left, front right, rear left, rear right. */
export const packGround = (env) => { let n = 0; for (let q = 0; q < 4; q++) n |= max(0, KINDS.indexOf(env[`on${q}`])) << (3 * q); return n; };
export const groundUnder = (b, q) => KINDS[((b.under ?? 0) >> (3 * q)) & 7] ?? 'road';

/** For a controller: how strong, how much of that comes and goes. For a wheel: how far it tugs to that side, how much it shakes. */
const FEEL = { road: [0, 0, 0, 0], tar: [0.02, 0.5, 0, 0], pit: [0.02, 0.5, 0, 0], apron: [0.12, 0.3, 0.02, 0.03], curb: [0.42, 0.5, 0.06, 0.18], grass: [0.3, 0.35, 0.04, 0.1], gravel: [0.7, 0.35, 0.15, 0.17] };
const SEAM = 9;   // meters between the joints of a concrete track, as in road.js
/** Bumps are counted in meters, so they come faster the faster the car goes. Longer steps at speed keep them slow enough to be felt one by one. */
const bumps = (b, q, kind, step) => { const at = (b.at ?? 0) + (q % 2 ? 0.9 : 0) - (q > 1 ? 2.8 : 0); return kind === 'curb' ? sin((at * 2 * PI) / step) : sin((at * 2 * PI) / (step * 1.9) + q) * 0.6 + sin((at * 2 * PI) / (step * 0.83)) * 0.4; };
const seam = (T, b, q, reach) => !!T?.V?.concrete && (((b.at ?? 0) - (q > 1 ? 2.8 : 0)) % SEAM + SEAM) % SEAM < reach;

/** [left, right], 0 to 1: what the tires of each side roll over. */
export function sidesOf(b, T) {
  const v = b.speed ?? 0, go = clamp((v - 1) / 12, 0, 1), step = v < 25 ? 3 : v < 50 ? 6 : 9, out = [0, 0]; if (!go) return out;
  for (let q = 0; q < 4; q++) {
    const kind = groundUnder(b, q), [much, part] = FEEL[kind]; let k = much * (1 - part + part * bumps(b, q, kind, step)) * (0.75 + 0.25 * min(1, v / 50));
    if (!LOOSE[kind] && seam(T, b, q, v * 0.05)) k = max(k, 0.1); if (b.flat?.[q]) k = max(k, 0.35 + 0.25 * sin(((b.at ?? 0) * 2 * PI) / (step * 0.8)));
    out[q % 2] = max(out[q % 2], k * go * (q > 1 ? 0.8 : 1));
  }
  if (b.rub) out[b.rub > 0 ? 0 : 1] = max(out[b.rub > 0 ? 0 : 1], (0.5 + 0.2 * bumps(b, 0, 'wall', step)) * go); return out;
}
/** { f, loose }. f: what the ground does to a racing wheel, below 0 pulls left. A tire that drags pulls the wheel to its own side. Only the front tires are joined to it. loose: how much of the front stands on grass or gravel, where the steering goes light. */
export function wheelOf(b, T) {
  const v = b.speed ?? 0, go = clamp((v - 1) / 12, 0, 1), step = v < 40 ? 1.9 : 3.8; let f = 0, loose = 0; if (!go) return { f, loose };
  for (let q = 0; q < 2; q++) { const side = q ? 1 : -1, kind = groundUnder(b, q), [, , tug, shake] = FEEL[kind]; f += side * (tug + shake * bumps(b, q, kind, step)); if (LOOSE[kind]) loose += 0.5; else if (seam(T, b, q, v * 0.02)) f += side * (q ? 0.02 : 0.05); if (b.flat?.[q]) f += side * (0.08 + 0.1 * sin(((b.at ?? 0) * 2 * PI) / step)); }
  if (b.rub) f += (b.rub > 0 ? -1 : 1) * 0.12 * bumps(b, 0, 'wall', step); return { f: clamp(f * go, -0.6, 0.6), loose };
}
/** The knock when a tire first drops onto something rougher: [left, right], 0 to 1, and front: the same for the front tires only, below 0 to the left. */
export function knockOf(was, b) {
  const v = b.speed ?? 0, out = [0, 0]; let front = 0; if (was === undefined || was === b.under || v < 8) return { sides: out, front };
  for (let q = 0; q < 4; q++) { const now = FEEL[groundUnder(b, q)][0], old = FEEL[groundUnder({ under: was }, q)][0]; if (now - old < 0.15) continue; const k = min(1, 0.25 + (now - old) * 0.7) * (0.5 + 0.5 * min(1, v / 50)); out[q % 2] = max(out[q % 2], k * (q > 1 ? 0.8 : 1)); if (q < 2) front += (q ? 1 : -1) * k * 0.4; }
  return { sides: out, front };
}
/** A hit: how much of it each hand gets. side: 1 the left of the car, -1 the right, 0 straight on. */
export const splitHit = (side = 0) => [side < 0 ? 1 - 0.75 * min(1, -side) : 1, side > 0 ? 1 - 0.75 * min(1, side) : 1];
