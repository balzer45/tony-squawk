// Road shapes of the second eight art styles, and the hills that go with them. Like the first eight in TrackGenerator.js, each outline returns a closed loop;
// one that fails the checks later is simply redrawn. Nothing here touches a road made in another style, so old share codes keep their roads.
import { TAU, clamp, lerp, mod, smoothstep } from '../core/math.js';
import { Math } from '../core/steady.js';

/** tools: { rounded, scaled, placed, around, resample } from TrackGenerator. */
export const moreOutlines = ({ rounded, scaled, placed, around }) => ({
  /** A folded star: long dead-straight edges, needle points, and a kink back out between them. */
  star(rng, o, target) {
    const k = target > 1900 ? rng.int(4, 6) : 4, deep = rng.range(0.36, 0.46), spin = rng.range(0, TAU), wide = rng.range(1, 1.25), pts = [];
    for (let i = 0; i < k * 2; i++) { const a = spin + ((i + rng.range(-0.12, 0.12)) / (k * 2)) * TAU, r = i % 2 ? deep * rng.range(0.9, 1.25) : rng.range(0.85, 1.2); pts.push({ x: Math.cos(a) * r * wide, z: Math.sin(a) * r }); }
    return rounded(scaled(placed(rng, pts), target * 1.12), o.minRadius * 1.25);
  },
  /** Up one staircase and down the next: short straights and quick square corners, left right left right. */
  stairs(rng, o, target) {
    const R = o.minRadius * 1.12, step = Math.max(R * 2.15, o.clearance * 1.25), per = target / step, n = clamp(Math.round(per / 5.4), 2, 8), up = rng.int(Math.max(2, n - 2), n), pts = [], run = () => rng.range(1.2, 1.7); let x = 0, z = 0; const go = (dx, dz) => { x += dx * step; z += dz * step; pts.push({ x, z }); };
    const w = Array.from({ length: up }, run), h = Array.from({ length: up }, run); for (let i = 0; i < up; i++) { go(w[i], 0); go(0, h[i]); }   // up the stairs
    const flat = rng.range(1.5, 2.6); go(-flat, 0); const X = x / step, Z = z / step; let steps = Math.max(1, Math.min(up - 1, rng.int(2, 4))), left = X + rng.range(0, 1.4), down = Z + rng.range(0.4, 1.2);
    for (let i = 0; i < steps; i++) { go(0, -down / (steps + 1)); go(-left / steps, 0); } go(0, -(z / step) - 0); return placed(rng, rounded(pts, R));
  },
  /** Swell after swell along the shore, then one enormous curl, and home behind the beach. */
  wave(rng, o, target) {
    const r = o.minRadius * rng.range(1.15, 1.35), C = o.minRadius * rng.range(2.2, 2.9), top = rng.range(1.3, 1.55), over = rng.range(3.9, 4.4), draw = (k) => {
      const out = []; let x = 0, z = 0, h = 0; const arc = (R, turn) => { const n = Math.ceil(Math.abs(turn) * 14); for (let i = 0; i < n; i++) { h += turn / n / 2; x += Math.cos(h) * R * Math.abs(turn) / n; z += Math.sin(h) * R * Math.abs(turn) / n; h += turn / n / 2; out.push({ x, z }); } }, to = (X) => { const x0 = x, n = Math.ceil(Math.abs(X - x) / 8); for (let i = 1; i <= n; i++) out.push({ x: x = lerp(x0, X, i / n), z }); };
      for (let i = 0; i < k; i++) { const R = r * lerp(1, 1.3, i / Math.max(1, k - 1)); arc(R, -top); arc(R, 2 * top); arc(R, -top); } arc(C, over); arc(C * 1.2, Math.PI - over); to(Math.min(-o.minRadius, x - 20)); arc(z / 2, Math.PI); return out;
    }; let k = 2, p = draw(2); while (k < 9 && loop(p) * 1.12 < target) p = draw(++k); return loop(p) > target * 1.1 ? null : scaled(placed(rng, p), target);
  },
  /** Round and round into the middle, a tight turn, and round and round back out beside yourself. */
  spiral(rng, o, target) {
    const gap = Math.max(o.clearance * 1.12, o.minRadius * 2.25), r0 = o.minRadius * rng.range(1.15, 1.45) + gap / 2, grow = (gap * 2.06) / TAU, len = (target - Math.PI * gap) / 2, mid = []; let a = 0, s = 0;
    while (s < len) { const r = r0 + grow * a, d = 4 / Math.hypot(r, grow); mid.push({ x: Math.cos(a) * r, z: Math.sin(a) * r, h: -a + Math.atan2(grow, r) }); a += d; s += 4; } mid.reverse(); for (const q of mid) q.h += Math.PI; return placed(rng, smooth(around(mid, gap), 2));
  },
  /** A roller rink: two colossal banked ends, one often bigger than the other, and flat out in between. */
  rink(rng, o, target) {
    const big = 1, small = rng.range(0.62, 1), D = rng.range(1.7, 3), c = (big - small) / D, lean = Math.atan2(Math.sqrt(1 - c * c), c), n = 90, out = [], arc = (z, r, a0, a1) => { for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); out.push({ x: Math.sin(a) * r, z: z + Math.cos(a) * r }); } }, line = (p, q) => { for (let i = 1; i < 40; i++) out.push({ x: lerp(p.x, q.x, i / 40), z: lerp(p.z, q.z, i / 40) }); };
    arc(D, small, -lean, lean); const p = out.at(-1), q = { x: Math.sin(lean) * big, z: Math.cos(lean) * big }; line(p, q); arc(0, big, lean, TAU - lean); line(out.at(-1), out[0]); return scaled(placed(rng, out), target);
  },
  /** A string of bubbles rising: the two sides swell apart and pinch together, so one bend always flows into the next. */
  kelp(rng, o, target) {
    const R = o.minRadius * 1.22, a = R * rng.range(1.15, 1.6), wave = TAU * Math.sqrt(a * R) * 1.12, neck = Math.max(R, o.clearance * 0.64), lazy = rng.range(-0.7, 0.7), tilt = rng.next(), draw = (k) => {
      const len = k * wave, n = Math.round(len / 3), left = [], right = []; let x = 0, z = 0; for (let i = 0; i <= n; i++) { const s = (i / n) * len, h = lazy * Math.sin((s / len) * TAU + tilt), w = neck + a - a * Math.cos((s / wave) * TAU); left.push({ x: x + Math.cos(h) * w, z: z - Math.sin(h) * w }); right.push({ x: x - Math.cos(h) * w, z: z + Math.sin(h) * w }); x += (Math.sin(h) * len) / n; z += (Math.cos(h) * len) / n; }
      const cap = (p, q) => { const c = { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2 }, u = { x: p.x - c.x, z: p.z - c.z }, out = []; for (let i = 1; i < 16; i++) { const g = (i / 16) * Math.PI, C = Math.cos(g), S = Math.sin(g); out.push({ x: c.x + u.x * C - u.z * S, z: c.z + u.z * C + u.x * S }); } return out; };
      return [...left, ...cap(left.at(-1), right.at(-1)), ...right.reverse(), ...cap(right.at(-1), left[0])]; };
    let k = 1, p = draw(1); while (k < 12 && loop(draw(k + 1)) < target * 1.03) p = draw(++k); return scaled(placed(rng, p), target);
  },
  /** A cogwheel: in, along, out, along, tooth after square tooth. */
  gear(rng, o, target) {
    const c = Math.max(o.clearance, o.minRadius * 2.1), k = clamp(Math.floor(target / (c * 7.4)), 3, 7), spin = rng.range(0, TAU), pts = [], R = (k * 2 * c * 1.3) / TAU + c * 0.25;
    for (let i = 0; i < k; i++) { const a = spin + (i / k) * TAU, half = (TAU / k) * 0.25, H = R + c * rng.range(1.0, 1.55), at = (b, r) => pts.push({ x: Math.cos(b) * r, z: Math.sin(b) * r }); at(a - half * 1.02, R); at(a - half * 0.82, H); at(a + half * 0.82, H); at(a + half * 1.02, R); }
    return rounded(scaled(pts, target * 1.1), o.minRadius * 1.15);
  },
  /** Knitting: fat round loops on narrow necks, one after another round the edge of the scarf. */
  loops(rng, o, target) {
    const A = rng.range(3.55, 4.05), l = rng.range(0.25, 0.7), most = clamp(Math.floor(target / (o.minRadius * 1.2 * 6.6)), 3, 8), k = rng.int(3, most), B = A - TAU / k, pair = k % 2 ? [1, 1] : [1, rng.range(0.72, 1)], out = []; let x = 0, z = 0, h = 0;
    const arc = (r, turn) => { const n = Math.ceil(Math.abs(turn) * 14); for (let i = 0; i < n; i++) { h += turn / n / 2; x += Math.sin(h) * r * Math.abs(turn) / n; z += Math.cos(h) * r * Math.abs(turn) / n; h += turn / n / 2; out.push({ x, z }); } }, on = (m) => { for (let i = 0; i < 6; i++) { x += Math.sin(h) * m / 6; z += Math.cos(h) * m / 6; out.push({ x, z }); } };
    for (let i = 0; i < k; i++) { arc(pair[i % 2], A); on(l); arc(0.82, -B); on(l); } return scaled(placed(rng, out), target);   // equal turns round a circle always meet again
  },
});
const loop = (p) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + Math.hypot(b.x - a.x, b.z - a.z); }, 0);
/** Rounds off a list of points by cutting its corners a few times. */
function smooth(p, times = 3) { for (let t = 0; t < times; t++) p = p.flatMap((a, i) => { const b = p[(i + 1) % p.length]; return [{ x: a.x * 0.75 + b.x * 0.25, z: a.z * 0.75 + b.z * 0.25 }, { x: a.x * 0.25 + b.x * 0.75, z: a.z * 0.25 + b.z * 0.75 }]; }); return p; }

/** Heights around the lap, about -1..1, before the usual scaling. f: 0..1 round the lap, always the same at both ends. */
export const HILLS = {
  /** Folded card: straight up, crease, straight down. */
  folds: (rng, L) => { const k = Math.max(2, Math.round(L / 420)), p = rng.next(); return (f) => 1 - 4 * Math.abs(mod(f * k + p, 1) - 0.5); },
  /** Flat platforms with short climbs between them, like levels in an arcade game. */
  terraces: (rng, L) => { const k = Math.max(4, Math.round(L / 260)), h = Array.from({ length: k }, (_, i) => ((i % 2 ? 0.35 : -0.6) + rng.range(-0.4, 0.4))), p = rng.next(); return (f) => { const q = mod(f + p, 1) * k, i = Math.floor(q); return lerp(h[i], h[(i + 1) % k], smoothstep(0.62, 1, q - i)); }; },
  /** Rolling swells all the way, growing towards one great one. */
  swells: (rng, L) => { const k = Math.max(5, Math.round(L / 170)), p = rng.next(); return (f) => Math.sin((f * k + p) * TAU) * (0.45 + 0.55 * (0.5 - 0.5 * Math.cos((f + p) * TAU))); },
  /** Down into the middle of the whirl and up again. */
  bowl: (rng, L) => (f) => Math.cos(f * TAU) + 0.12 * Math.sin(f * TAU * 5),
  /** One long dive to the sea bed, and the climb back to the light. */
  dive: (rng, L) => { const at = rng.range(0.42, 0.58); return (f) => { const d = Math.abs(mod(f - at + 0.5, 1) - 0.5) * 2; return smoothstep(0.08, 0.85, d) * 2 - 1 + 0.1 * Math.sin(f * TAU * 6); }; },
};
