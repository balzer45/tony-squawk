// What a bird is built like in the team sports: height and full wingspan in inches, how solid its frame is, and the multipliers that make its legs, neck and wings show that size on the field. Plain numbers, no rng and no screen, so a LAN and a test get the same bird every time.
import { clamp, lerp } from '../core/math.js';

/** How tall birds of each place usually are, in inches: [short, tall]. Codes are the ones the sports themselves use. */
const SIZE = {
  PG: [72, 77], SG: [74, 79], SF: [77, 82], PF: [79, 84], C: [81, 87],
  QB: [73, 80], HB: [68, 74], WR: [72, 80], TE: [76, 83], OL: [76, 85],
  P: [73, 80], CA: [71, 78], IF: [70, 77], OF: [71, 79],
  '1B': [75, 83], '2B': [70, 76], SS: [70, 76], '3B': [74, 80], LF: [71, 78], CF: [70, 78], RF: [72, 79],
  GK: [74, 80], DF: [72, 79], MF: [69, 76], FW: [70, 77],
  default: [71, 79],
};
/** How much longer the wings are than the bird is tall, before any individual variation. */
const SPAN_BONUS = { C: 4, PF: 3, SF: 2, PG: 1, SG: 2, QB: 2, WR: 4, TE: 3, OL: 1, HB: 0, P: 2, CA: 1, IF: 1, OF: 2, GK: 3, DF: 2, MF: 1, FW: 1, default: 2 };
/** 1 is a balanced bird. Backs and linemen carry more, guards and wingers less. */
const BUILD = { PG: 0.9, SG: 0.93, SF: 1, PF: 1.06, C: 1.12, QB: 1.04, HB: 0.97, WR: 0.97, TE: 1.12, OL: 1.22, P: 1.02, CA: 1.06, IF: 0.98, OF: 0.97, '1B': 1.1, '2B': 0.94, SS: 0.95, '3B': 1.05, LF: 0.98, CF: 0.94, RF: 1, GK: 1.06, DF: 1.06, MF: 0.95, FW: 0.97, default: 1 };
/** One game unit in each sport, per inch of bird. A basketball rim 10 feet up is 5 units, so 24 inches make one. */
export const UNIT = { hoops: 1 / 24, floot: 1 / 24, park: 0.42 / 12, pitch: 1 / 24 };
/** The athletic trim that suits a place: a headband for the quick and the thinkers, leg bands for the strong, wing sleeves for the rangy. */
const HEAD_BAND = new Set(['PG', 'SG', 'HB', 'WR', 'IF', 'MF', 'FW', 'P', 'SS']);
const LEG_BAND = new Set(['C', 'PF', 'OL', 'TE', 'CA', 'DF', 'GK', '1B', '3B']);
const bandOf = (key) => (HEAD_BAND.has(key) ? 0 : LEG_BAND.has(key) ? 1 : 2);

/** A stable number in [0, 1) from a bird and a place, so the same bird is built the same way every time. */
const pick = (s, n) => { let h = (2166136261 ^ n) >>> 0; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; };
const jit = (h, amt) => (h * 2 - 1) * amt, r1 = (v) => Math.round(v * 10) / 10, r2 = (v) => Math.round(v * 100) / 100, r3 = (v) => Math.round(v * 1000) / 1000;

/**
 * A bird's build. role picks the usual size; inches, span and frame from its sport take priority. Variations are worked out from the bird's name (b.bird, b.who or a named b.key; b.key may be a clock in basketball, so a number there is never used) and the role, never from rng, so both ends of a LAN agree. exact (the sixth argument) keeps the dimensions given, without the slight individual height and span jitter.
 * Returns height and span in inches, frame (a multiplier around 1) and reach, the span a wing can get to, where 78 inches is 1.
 */
export function athlete(b, role = 'default', inches, span, frame, exact = false) {
  const key = role in SIZE ? role : 'default', [lo, hi] = SIZE[key], who = b?.bird ?? b?.who ?? (typeof b?.key === 'string' ? b.key : undefined) ?? b?.id ?? '', seed = `${who}|${key}`, h1 = pick(seed, 1), h2 = pick(seed, 2), h3 = pick(seed, 3);   // b.key may be a clock in basketball, so only a named key counts
  const baseH = inches ?? lerp(lo, hi, h1), baseS = span ?? baseH + (SPAN_BONUS[key] ?? 2) + jit(h2, 1.2);
  const height = exact ? baseH : baseH + jit(h2, 0.9), spanIn = Math.max(height, exact ? baseS : baseS + jit(h3, 1.1));
  const frameK = frame ?? clamp((BUILD[key] ?? 1) + jit(h3, 0.05), 0.85, 1.25);
  return { height: r1(height), span: r1(spanIn), frame: r2(clamp(frameK, 0.85, 1.25)), reach: r3(spanIn / 78), role: key, band: bandOf(key), tint: Math.floor(pick(seed, 4) * 7) % 7 };
}

/** The model multipliers for a build: real leg length and neck, a wider or narrower frame, and a wingspan that shows. lift makes the crown stand at the sport's own scale. */
export function buildFor(p, kind = 'hoops') {
  if (!p) return { leg: 1, neck: 1, frame: 1, wing: 1, lift: 1, units: 3 };
  const per = UNIT[kind] ?? 1 / 24, height = clamp(p.height ?? 72, 55, 96), span = p.span ?? height + 3;
  const leg = clamp(1 + (height - 72) * 0.004, 0.86, 1.18), neck = clamp(1 + (height - 72) * 0.0028, 0.9, 1.14);
  const shows = 1 + 0.45 * (leg - 1) + 0.34 * (neck - 1), units = height * per, halfSpan = span * per / 2;
  return { leg, neck, frame: clamp(p.frame ?? 1, 0.85, 1.25), halfSpan, wing: clamp(span / 78, 0.82, 1.4), lift: clamp(units / (2.97 * shows), 0.7, 1.45), units, band: p.band ?? 0, tint: p.tint ?? 0 };   // 2.97: settled head pivot, before the model adds skull height and shoes
}

/** How a build runs: quick off the mark, top speed, and what a sprint adds. A heavy frame is slower in all three. */
export const bodyGait = (a) => { const heavy = clamp(((a?.frame ?? 1) - 1.02) / 0.18, -1, 1); return { first: 1 - 0.2 * heavy, top: 1 - 0.1 * heavy, sprint: 1 - 0.1 * heavy }; };

/** Two straight lines joined in the middle, so a rating's lowest, middle and highest are exactly the numbers given. */
const tier = (k, low, mid, high) => { const t = clamp(k, 0, 1); return t <= 0.5 ? lerp(low, mid, t * 2) : lerp(mid, high, t * 2 - 1); };
/** How fast the legs carry a bird. k is a 0..1 rating: about .84 at the bottom, 1.10 in the middle, 1.37 at the top. */
export const speedTier = (k = 0.5) => tier(k, 0.84, 1.1, 1.37);
/** How quickly a bird reaches that speed. About .74, 1.15 and 1.55. */
export const stepTier = (k = 0.5) => tier(k, 0.74, 1.15, 1.55);
