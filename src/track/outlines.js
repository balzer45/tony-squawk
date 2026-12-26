// Road shapes of the later art styles, and the hills that go with them. Like the first eight in TrackGenerator.js, each outline returns a closed loop;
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
  /** An old river: one fat oxbow after another, no two the same size, and always home again in the end. */
  meander(rng, o, target) {
    const R = o.minRadius * 1.2, most = clamp(Math.floor((target / (TAU * R) - 1) / 1.75), 2, 7), k = rng.int(Math.max(2, most - 2), most), A = Math.min(rng.range(1.5, 2.05), (target / (TAU * R) - 1) / k), a2 = rng.range(0, 0.45), p1 = rng.range(0, TAU), p2 = rng.range(0, TAU), n = 480, out = []; if (A < 0.7) return null;
    let x = 0, z = 0; for (let i = 0; i < n; i++) { const f = i / n, h = f * TAU + A * Math.sin(k * f * TAU + p1) * (1 - a2 * 0.5 + a2 * 0.5 * Math.sin(f * TAU + p2)); out.push({ x, z }); x += (Math.sin(h) * target) / n; z += (Math.cos(h) * target) / n; }
    return placed(rng, smooth(out.map((q, i) => ({ x: q.x - (x * i) / n, z: q.z - (z * i) / n })), 2));   // what is left open is spread over the whole lap
  },
  /** Round the edge of an oak leaf: lobes out, bays in, up one side of the rib, round the tip and down the other. */
  leaf(rng, o, target) {
    const lobes = target > 2300 ? rng.int(3, 4) : target > 1500 ? rng.int(2, 3) : 2, tall = rng.range(1.5, 1.95), bay = rng.range(0.42, 0.58), lean = rng.range(0.05, 0.16), pts = [{ x: 0, z: tall * 1.1 }], side = (k) => { const out = []; for (let i = 0; i < lobes; i++) { const f = (i + 0.5) / lobes, w = (0.5 + 0.5 * Math.sin(Math.PI * (0.25 + 0.6 * f))) * rng.range(0.88, 1.1), z = tall * (1 - f) * 0.94, half = (tall / lobes) * 0.2; out.push({ x: k * w, z: z + half + lean }, { x: k * w * 0.98, z: z - half + lean }); if (i < lobes - 1) out.push({ x: k * bay * w, z: tall * (1 - (i + 1) / lobes) * 0.94 }); } return out; };
    const left = side(-1), right = side(1); return rounded(scaled(placed(rng, [...pts, ...right, { x: 0.22, z: -0.1 }, { x: -0.22, z: -0.1 }, ...left.reverse()]), target * 1.1), o.minRadius * 1.2);
  },
  /** Honeycomb: the rim of a handful of six-sided cells, so every corner is the same quick kink, one way or the other. */
  honeycomb(rng, o, target) {
    const least = Math.max(o.minRadius * 1.45, o.clearance * 0.72), most = Math.floor(target / least), cells = new Map([['0,0', [0, 0]]]), N6 = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]], has = (a, b) => cells.has(`${a},${b}`), rim = () => { let n = 0; for (const [a, b] of cells.values()) for (const [c, d] of N6) if (!has(a + c, b + d)) n++; return n; };
    const want = rng.int(3, 9); for (let guard = 0; cells.size < want && guard < 80; guard++) { const [a, b] = rng.pick([...cells.values()]), [c, d] = rng.pick(N6), k = `${a + c},${b + d}`; if (cells.has(k)) continue; cells.set(k, [a + c, b + d]); if (rim() > most) { cells.delete(k); break; } }
    const at = (a, b, i) => { const g = ((i - 0.5) * Math.PI) / 3; return { x: Math.sqrt(3) * (a + b / 2) + Math.cos(g), z: 1.5 * b + Math.sin(g) }; }, key = (p) => `${Math.round(p.x * 50)},${Math.round(p.z * 50)}`, next = new Map();
    for (const [a, b] of cells.values()) for (let i = 0; i < 6; i++) { if (has(a + N6[i][0], b + N6[i][1])) continue; next.set(key(at(a, b, i)), at(a, b, i + 1)); }
    const p0 = next.values().next().value, pts = [p0]; for (let q = next.get(key(p0)); q && key(q) !== key(p0) && pts.length < 200; q = next.get(key(q))) pts.push(q); if (pts.length !== next.size) return null;   // a hole in the comb
    const wide = rng.range(1, 1.18); return rounded(scaled(placed(rng, pts.map((q) => ({ x: q.x * wide, z: q.z }))), target * 1.04), o.minRadius * 1.3);
  },
  /** Arches in a ring: long bends that lean inwards, meeting in points where you turn on a sixpence. */
  cusps(rng, o, target) {
    const k = target > 2100 ? rng.int(4, 6) : target > 1300 ? rng.int(3, 5) : 3, S = rng.range(0.55, 1), T = S + TAU / k, r = o.minRadius * 1.2, R = (target / k - T * r) / S; if (R < o.minRadius * 1.3) return null;
    const pair = k % 2 ? [1, 1] : [1, rng.range(0.62, 1)], flat = rng.range(1, 1.3), out = []; let x = 0, z = 0, h = 0; const arc = (q, turn) => { const n = Math.max(6, Math.ceil((Math.abs(turn) * q) / 6)); for (let i = 0; i < n; i++) { h += turn / n / 2; x += (Math.sin(h) * q * Math.abs(turn)) / n; z += (Math.cos(h) * q * Math.abs(turn)) / n; h += turn / n / 2; out.push({ x, z }); } };
    for (let i = 0; i < k; i++) { arc(r, T); arc(R * pair[i % 2], -S); } return scaled(placed(rng, out.map((q) => ({ x: q.x * flat, z: q.z }))), target);
  },
  /** A stack of fans: sweep out along one arc, step square to the next, sweep back along it, and so on to the outermost. */
  fans(rng, o, target) {
    const gap = Math.max(o.clearance * 1.3, o.minRadius * 2.9) * rng.range(1, 1.2), draw = (rows, r0, A) => {   /* laid flat first, (metres along the middle arc, how far out), then bent */
      const mid = r0 + (gap * (rows - 1)) / 2, W = A * mid, tab = gap * 1.05, q = [{ a: 0, r: 0 }]; for (let i = 0; i < rows; i++) { const far = i % 2 === 0, a = far ? W * cut[i] : i === rows - 1 ? 0 : tab; q.push({ a, r: i * gap }); if (i < rows - 1) q.push({ a, r: (i + 1) * gap }); }
      const flat = rounded(q.map((e) => ({ x: e.a, z: e.r })), (o.minRadius * 1.25 * mid) / Math.min(mid, r0 + gap * 0.5)), out = []; flat.forEach((p, i) => { const e = flat[(i + 1) % flat.length], n = Math.max(1, Math.ceil(Math.hypot(e.x - p.x, e.z - p.z) / 6)); for (let j = 0; j < n; j++) { const s = lerp(p.x, e.x, j / n) / mid, r = r0 + lerp(p.z, e.z, j / n); out.push({ x: Math.cos(s) * r, z: Math.sin(s) * r }); } }); return out; };
    const cut = [1, 0, rng.range(0.7, 1), 0, 1], rows = target > 2600 && rng.chance(0.6) ? 4 : 2, r0 = gap * rng.range(0.9, 1.8); let lo = 0.3, hi = rows === 2 ? 5.2 : 4.6; if (loop(draw(rows, r0, lo)) > target) return null; for (let i = 0; i < 12; i++) { const m = (lo + hi) / 2; if (loop(draw(rows, r0, m)) < target) lo = m; else hi = m; } return scaled(placed(rng, draw(rows, r0, lo)), target);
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
  /** Flat tables of rock with short climbs between them. */
  terraces: (rng, L) => { const k = Math.max(4, Math.round(L / 260)), h = Array.from({ length: k }, (_, i) => ((i % 2 ? 0.35 : -0.6) + rng.range(-0.4, 0.4))), p = rng.next(); return (f) => { const q = mod(f + p, 1) * k, i = Math.floor(q); return lerp(h[i], h[(i + 1) % k], smoothstep(0.62, 1, q - i)); }; },
  /** Dunes: a long lazy climb up the windy side and a quick drop down the other. */
  dunes: (rng, L) => { const k = Math.max(3, Math.round(L / 330)), p = rng.next(), lean = rng.range(0.64, 0.74), h = Array.from({ length: k }, () => rng.range(0.6, 1)); return (f) => { const q = mod(f + p, 1) * k, i = Math.floor(q), u = q - i; return (u < lean ? smoothstep(0, lean, u) : 1 - smoothstep(lean, 1, u)) * 2 * h[i] - 1; }; },
  /** Rolling swells all the way, growing towards one great one. */
  swells: (rng, L) => { const k = Math.max(5, Math.round(L / 170)), p = rng.next(); return (f) => Math.sin((f * k + p) * TAU) * (0.45 + 0.55 * (0.5 - 0.5 * Math.cos((f + p) * TAU))); },
  /** Down into the middle of the whirl and up again. */
  bowl: (rng, L) => (f) => Math.cos(f * TAU) + 0.12 * Math.sin(f * TAU * 5),
  /** One long dive to the sea bed, and the climb back to the light. */
  dive: (rng, L) => { const at = rng.range(0.42, 0.58); return (f) => { const d = Math.abs(mod(f - at + 0.5, 1) - 0.5) * 2; return smoothstep(0.08, 0.85, d) * 2 - 1 + 0.1 * Math.sin(f * TAU * 6); }; },
};
