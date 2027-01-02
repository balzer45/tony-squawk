// Seed string -> closed circuit. Pipeline: control points -> Catmull-Rom -> arc-length resample ->
// curvature relaxation -> clearance check (retry on failure) -> elevation, width, banking, features.
import { TAU, clamp, lerp, mod, wrapAngle, smoothstep } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { Math, sq } from '../core/steady.js';
import { HILLS, moreOutlines } from './outlines.js';
import { linkCuts } from './shortcut.js';
import { MOMENTS, howMany, lapTime, overGap, planMoments, shapeRoad, stretch } from './moments.js';

export const TRACK_DEFAULTS = Object.freeze({
  lengthMin: 1500, lengthMax: 2300,
  minRadius: 28,         // tightest centreline bend, metres
  shoulder: 6,           // muddy run-off between road edge and barrier
  halfMin: 6, halfMax: 12,
  clearance: 44,         // minimum centre-to-centre gap between unrelated stretches
  maxSlope: 0.11, maxBank: 0.24,
  ds: 2, attempts: 300,
  zoneTypes: ['sand', 'lagoon', 'boardwalk'], zones: [3, 5],
  shape: 'blob', points: [9, 14], radii: [0.42, 1.2], halfBase: 9, ampMin: 5, ampMax: 16,
  ramps: 3, splits: 1, patches: 0, patchType: 'sand', geysers: 0, pads: 2,
  shoulderType: 'mud', rally: false,
});

// ---------- step 1: control points on a wobbly ellipse
function controlPoints(rng, points, [rLo, rHi]) {
  const n = rng.int(...points), stretch = rng.range(1, 1.5), dir = rng.chance(0.5) ? 1 : -1, pts = [];
  for (let i = 0; i < n; i++) {
    const a = dir * ((i + rng.range(-0.3, 0.3)) / n) * TAU, r = rng.range(rLo, rHi);
    pts.push({ x: Math.cos(a) * r * stretch, z: Math.sin(a) * r });
  }
  return pts;
}

/** City blocks: the outline of a random polyomino is a non-crossing loop of right angles. Corners become arcs. */
function gridLoop(rng, radius, blocks) {
  const W = blocks ? Math.max(2, Math.ceil(Math.sqrt(blocks * 1.9))) : 4, H = blocks ? Math.max(1, W - 1) : 3, cells = new Set(), key = (x, z) => `${x},${z}`, N4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  cells.add(blocks ? key(Math.floor(W / 2), Math.floor(H / 2)) : key(rng.int(1, 2), 1));
  const want = blocks || rng.int(4, 7);
  for (let guard = 0; cells.size < want && guard < 200; guard++) {
    const [x, z] = rng.pick([...cells]).split(',').map(Number), [dx, dz] = rng.pick(N4);
    if (x + dx >= 0 && x + dx < W && z + dz >= 0 && z + dz < H) cells.add(key(x + dx, z + dz));
  }
  // Directed boundary edges, then walk them. A cell touching only at a corner would branch, so reject that.
  const next = new Map(), has = (x, z) => cells.has(key(x, z));
  const edge = (a, b) => { if (next.has(key(...a))) return false; next.set(key(...a), b); return true; };
  for (const c of cells) {
    const [x, z] = c.split(',').map(Number);
    if (!has(x, z - 1) && !edge([x, z], [x + 1, z])) return null;
    if (!has(x + 1, z) && !edge([x + 1, z], [x + 1, z + 1])) return null;
    if (!has(x, z + 1) && !edge([x + 1, z + 1], [x, z + 1])) return null;
    if (!has(x - 1, z) && !edge([x, z + 1], [x, z])) return null;
  }
  const start = [...next.keys()][0].split(',').map(Number), loop = [start];
  for (let q = next.get(key(...start)); key(...q) !== key(...start); q = next.get(key(...q))) loop.push(q);
  if (loop.length !== next.size) return null;                       // enclosed courtyard
  const sx = rng.range(112, 150), sz = rng.range(112, 150), out = [];
  const pts = loop.map(([x, z]) => ({ x: x * sx, z: z * sz })), n = pts.length;
  if (rng.chance(0.5)) pts.reverse();
  for (let i = 0; i < n; i++) {
    const a = pts[mod(i - 1, n)], b = pts[i], c = pts[(i + 1) % n];
    const u = { x: Math.sign(b.x - a.x), z: Math.sign(b.z - a.z) }, v = { x: Math.sign(c.x - b.x), z: Math.sign(c.z - b.z) };
    if (u.x === v.x && u.z === v.z) { out.push(b); continue; }
    const r = radius * rng.range(1.12, 1.35), p0 = { x: b.x - u.x * r, z: b.z - u.z * r };
    for (let k = 0; k <= 24; k++) { const th = (k / 24) * Math.PI / 2; out.push({ x: p0.x + u.x * r * Math.sin(th) + v.x * r * (1 - Math.cos(th)), z: p0.z + u.z * r * Math.sin(th) + v.z * r * (1 - Math.cos(th)) }); }
  }
  return out;
}

// ---------- outlines drawn by the art styles. Each returns a closed loop; anything that fails the checks later is simply redrawn.
/** Replace each corner of a polygon with an arc of radius r, or the largest that fits. */
function rounded(pts, r) {
  const n = pts.length, out = [];
  for (let i = 0; i < n; i++) {
    const a = pts[mod(i - 1, n)], b = pts[i], c = pts[(i + 1) % n], la = Math.hypot(b.x - a.x, b.z - a.z), lc = Math.hypot(c.x - b.x, c.z - b.z), u = { x: (b.x - a.x) / la, z: (b.z - a.z) / la }, v = { x: (c.x - b.x) / lc, z: (c.z - b.z) / lc };
    const turn = Math.atan2(u.x * v.z - u.z * v.x, u.x * v.x + u.z * v.z), half = Math.tan(Math.abs(turn) / 2); if (half < 0.02) { out.push(b); continue; }
    const t = Math.min(r * half, la * 0.49, lc * 0.49), R = t / half, k = Math.sign(turn), m = Math.max(3, Math.ceil(Math.abs(turn) * 10));
    for (let j = 0; j <= m; j++) { const th = (j / m) * Math.abs(turn), f = R * Math.sin(th), s = R * (1 - Math.cos(th)) * k; out.push({ x: b.x - u.x * t + u.x * f - u.z * s, z: b.z - u.z * t + u.z * f + u.x * s }); }
  }
  return out;
}
const scaled = (pts, target) => { const k = target / loopLength(pts); return pts.map((q) => ({ x: q.x * k, z: q.z * k })); };
/** Turn the whole drawing to a random angle and sometimes mirror it. */
const placed = (rng, pts) => { const a = rng.range(0, TAU), c = Math.cos(a), s = Math.sin(a), m = rng.chance(0.5) ? 1 : -1; return pts.map(({ x, z }) => ({ x: (x * c - z * s) * m, z: x * s + z * c })); };
/** Down one side of a line, round its end and back up the other, gap metres apart. mid: [{ x, z, h }], h being the heading. */
function around(mid, gap) {
  const side = (q, d) => ({ x: q.x + Math.cos(q.h) * d, z: q.z - Math.sin(q.h) * d }), cap = (q, k) => Array.from({ length: 15 }, (_, j) => { const th = ((j + 1) / 16) * Math.PI, e = side(q, Math.cos(th) * (gap / 2) * k), f = Math.sin(th) * (gap / 2) * k; return { x: e.x + Math.sin(q.h) * f, z: e.z + Math.cos(q.h) * f }; });
  return [...mid.map((q) => side(q, gap / 2)), ...cap(mid.at(-1), 1), ...mid.toReversed().map((q) => side(q, -gap / 2)), ...cap(mid[0], -1)];
}
const OUTLINES = {
  /** Long straights side by side, joined by hairpins. */
  hairpins(rng, o, target) {
    const w = () => Math.max(o.clearance * 1.25, o.minRadius * 2.2) * rng.range(1, 1.5), teeth = target > 1900 && rng.chance(0.6) ? 3 : 2, tall = Array.from({ length: teeth }, () => rng.range(0.62, 1)), base = o.minRadius * rng.range(2.4, 3.4), cuts = [0]; for (let i = 0; i < teeth * 2 - 1; i++) cuts.push(cuts.at(-1) + w());
    const W = cuts.at(-1), H = (target - 2 * W + 2 * (teeth - 1) * base) / 2 / tall.reduce((a, b) => a + b, 0); if (Math.min(...tall) * H < base + 60) return null;
    const pts = [{ x: 0, z: 0 }]; tall.forEach((h, i) => { pts.push({ x: cuts[i * 2], z: h * H }, { x: cuts[i * 2 + 1], z: h * H }); if (i < teeth - 1) pts.push({ x: cuts[i * 2 + 1], z: base }, { x: cuts[i * 2 + 2], z: base }); }); pts.push({ x: W, z: 0 });
    const amp = rng.range(8, 26), wave = rng.range(420, 760), at = rng.range(0, TAU), line = resample(rounded(pts, w() / 2), Math.round(target / 4)); return placed(rng, line.map((q) => ({ x: q.x + amp * Math.sin((q.z / wave) * TAU + at), z: q.z })));   // a lazy bend, so no straight is dead straight
  },
  /** Even scallops around a centre, like the rays of a poster sun. */
  petals(rng, o, target) {
    const k = rng.int(3, 5), deep = rng.range(0.2, 0.34), each = Array.from({ length: k }, () => rng.range(0.75, 1.2)), wide = rng.range(1, 1.3), n = 360;
    return scaled(placed(rng, Array.from({ length: n }, (_, i) => { const a = (i / n) * TAU, q = (a / TAU) * k, j = Math.floor(q), f = q - j, h = lerp(each[j % k], each[(j + 1) % k], smoothstep(0, 1, f)), r = 1 + deep * h * Math.cos(q * TAU); return { x: Math.cos(a) * r * wide, z: Math.sin(a) * r }; })), target);
  },
  /** Straight edges and crisp kinks, like the lead between panes. */
  facets(rng, o, target) { return rounded(scaled(placed(rng, controlPoints(rng, [10, 13], [0.5, 1.2])), target), o.minRadius * 1.2); },
  /** Vast steady curves out, a tight turn, and back alongside. Half of them orbit once; the others swing around one world and then another. */
  orbit(rng, o, target) {
    const gap = Math.max(o.clearance * 1.5, o.minRadius * 2.3) * rng.range(1, 1.35), len = (target - Math.PI * gap) / 2, two = rng.chance(0.5), flip = two ? rng.range(0.4, 0.6) : 2, sweep = two ? rng.range(4.6, 6.6) : rng.range(3.4, 4.7), drift = rng.range(-0.25, 0.25), n = 200, mid = []; let x = 0, z = 0, h = 0;
    for (let i = 0; i <= n; i++) { const f = i / n; mid.push({ x, z, h }); h += (sweep / n) * (1 + drift * (f - 0.5) * 2) * clamp((flip - f) * 25, -1, 1); x += Math.sin(h) * len / n; z += Math.cos(h) * len / n; }
    return placed(rng, around(mid, gap));
  },
  /** Out along one side of a front line that zigzags, a tight turn, and back along the other. */
  zigzag(rng, o, target) {
    const gap = Math.max(o.clearance * 1.3, o.minRadius * 2.3) * rng.range(1, 1.2), len = (target - Math.PI * gap) / 2, R = gap / 2 + o.minRadius * 1.2, want = rng.int(2, 4), arcs = []; let sign = rng.chance(0.5) ? 1 : -1, used = 0;
    for (let i = 0; i < want; i++) { const a = rng.range(0.75, 1.35) * (i ? 1 : 0.6), l = a * R * (i ? 1.5 : 1); if (used + l > len * 0.72) break; arcs.push([l, sign * a * (i ? 1.5 : 1)]); used += l; sign = -sign; } if (!arcs.length) return null;
    const w = Array.from({ length: arcs.length + 1 }, () => rng.range(0.7, 1.3)), all = w.reduce((a, b) => a + b, 0), legs = [[w[0], 0]]; arcs.forEach((a, i) => legs.push(a, [w[i + 1], 0])); const mid = []; let x = 0, z = 0, h = 0;
    for (const [l, turn] of legs) { const m = turn ? l : (l / all) * (len - used), n = Math.max(2, Math.round(m / 4)); for (let i = 0; i < n; i++) { mid.push({ x, z, h }); h += turn / n; x += Math.sin(h) * m / n; z += Math.cos(h) * m / n; } }
    return placed(rng, around(mid, gap));
  },
  /** A campfire: a flat base, and tongues of uneven height that lean and curl above it. */
  flames(rng, o, target) {
    const k = target > 1900 ? rng.int(3, 4) : rng.int(2, 3), lean = rng.range(-0.55, 0.55), H = rng.range(0.8, 1.15), q = [{ x: -0.12, z: 0.14 }, { x: 0.12, z: -0.05 }]; for (let i = 1; i < k; i++) q.push({ x: i, z: rng.range(-0.1, 0.08) }); q.push({ x: k - 0.12, z: -0.05 }, { x: k + 0.12, z: 0.14 });
    for (let i = k - 1; i >= 0; i--) { const h = H * rng.range(1.05, 1.9), l = lean * rng.range(0.5, 1.2); q.push({ x: i + 0.86 + l * 0.25, z: h * 0.55 }, { x: i + 0.5 + l, z: h }, { x: i + 0.2 + l * 0.35, z: h * 0.6 }); if (i) q.push({ x: i + rng.range(-0.05, 0.05), z: H * rng.range(0.42, 0.62) }); }
    const n = q.length, out = []; for (let i = 0; i < n; i++) for (let j = 0; j < 24; j++) out.push(catmullRom(q[mod(i - 1, n)], q[i], q[(i + 1) % n], q[(i + 2) % n], j / 24)); return scaled(placed(rng, out), target);
  },
};

Object.assign(OUTLINES, moreOutlines({ rounded, scaled, placed, around }));

// ---------- step 2: centripetal Catmull-Rom (alpha = 0.5: no cusps, no loops inside a segment)
export function catmullRom(p0, p1, p2, p3, u) {
  const knot = (a, b) => Math.max(1e-6, Math.sqrt(Math.hypot(b.x - a.x, b.z - a.z)));
  const t1 = knot(p0, p1), t2 = t1 + knot(p1, p2), t3 = t2 + knot(p2, p3), t = lerp(t1, t2, u);
  const mix = (a, b, ta, tb) => { const k = (t - ta) / (tb - ta); return { x: lerp(a.x, b.x, k), z: lerp(a.z, b.z, k) }; };
  const a1 = mix(p0, p1, 0, t1), a2 = mix(p1, p2, t1, t2), a3 = mix(p2, p3, t2, t3);
  return mix(mix(a1, a2, 0, t2), mix(a2, a3, t1, t3), t1, t2);
}

const loopLength = (p) => p.reduce((sum, a, i) => { const b = p[(i + 1) % p.length]; return sum + Math.hypot(b.x - a.x, b.z - a.z); }, 0);

// ---------- step 3: uniform arc-length spacing
function resample(p, count) {
  const step = loopLength(p) / count, out = [];
  let i = 0, acc = 0, seg = 0;
  const segLen = (k) => { const a = p[k % p.length], b = p[(k + 1) % p.length]; return Math.hypot(b.x - a.x, b.z - a.z); };
  seg = segLen(0);
  for (let k = 0; k < count; k++) {
    const target = k * step;
    while (acc + seg < target && i < p.length - 1) { acc += seg; i++; seg = segLen(i); }
    const a = p[i], b = p[(i + 1) % p.length], t = seg > 0 ? clamp((target - acc) / seg, 0, 1) : 0;
    out.push({ x: lerp(a.x, b.x, t), z: lerp(a.z, b.z, t) });
  }
  return out;
}

function headings(p) {
  const n = p.length;
  return p.map((_, i) => { const a = p[mod(i - 1, n)], b = p[(i + 1) % n]; return Math.atan2(b.x - a.x, b.z - a.z); });
}
const curvatures = (psi, ds) => psi.map((_, i) => wrapAngle(psi[(i + 1) % psi.length] - psi[mod(i - 1, psi.length)]) / (2 * ds));

// ---------- step 4: diffuse only the bends that are too tight
function relax(p, ds, kMax, most = 500) {
  const K = 6, n = p.length, psi = new Float64Array(n), k = new Float64Array(n), hot = new Uint8Array(n); let all = true;   // only what moved is worked out again
  for (let it = 0; it < most; it++) {
    for (let i = 0; i < n; i++) { const u = i ? i - 1 : n - 1, v = i + 1 < n ? i + 1 : 0; if (all || hot[u] || hot[v]) { const a = p[u], b = p[v]; psi[i] = Math.atan2(b.x - a.x, b.z - a.z); } }
    let any = false; const was = all ? null : hot.slice(); hot.fill(0);
    for (let i = 0; i < n; i++) {
      const u = i ? i - 1 : n - 1, v = i + 1 < n ? i + 1 : 0; if (!was || was[i] || was[u ? u - 1 : n - 1] || was[v + 1 < n ? v + 1 : 0]) k[i] = wrapAngle(psi[v] - psi[u]) / (2 * ds);
      if (Math.abs(k[i]) > kMax) { any = true; for (let j = -14; j <= 14; j++) { const q = i + j; hot[q < 0 ? q + n : q < n ? q : q - n] = 1; } }
    }
    if (!any) return p; all = false;
    p = p.map((q, i) => {
      if (!hot[i]) return q;
      const a = p[i < K ? i - K + n : i - K], b = p[(i + K) % n];
      return { x: q.x + 0.35 * ((a.x + b.x) / 2 - q.x), z: q.z + 0.35 * ((a.z + b.z) / 2 - q.z) };
    });
    if (it % 10 === 9) { p = resample(p, n); all = true; }
  }
  return null;
}

// ---------- step 5: spatial-hash clearance. Stricter than a crossing test, so it implies no self-intersection.
export function clearanceOk(p, ds, gap) {
  const cells = new Map(), key = (a, b) => a * 73856093 + b, n = p.length, skip = Math.ceil(66 / ds);
  p.forEach((q, i) => { const k = key(Math.floor(q.x / gap), Math.floor(q.z / gap)); (cells.get(k) ?? cells.set(k, []).get(k)).push(i); });
  for (let i = 0; i < n; i++) {
    const cx = Math.floor(p[i].x / gap), cz = Math.floor(p[i].z / gap);
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (const j of cells.get(key(cx + a, cz + b)) ?? []) {
      const sep = Math.abs(i - j);
      if (Math.min(sep, n - sep) > skip && Math.hypot(p[i].x - p[j].x, p[i].z - p[j].z) < gap) return false;
    }
  }
  return true;
}

/** Sum of random harmonics; periodic, so the loop always closes. Range roughly -1..1. */
function periodicNoise(rng, n, lo, hi) {
  const h = [];
  for (let k = lo; k <= hi; k++) h.push({ k, a: rng.range(0.4, 1) / Math.sqrt(k), p: rng.range(0, TAU) });
  const norm = h.reduce((s, x) => s + x.a, 0) * 0.6;
  return Array.from({ length: n }, (_, i) => h.reduce((s, x) => s + x.a * Math.sin((TAU * x.k * i) / n + x.p), 0) / norm);
}

function blur(arr, r) {
  const n = arr.length;
  return arr.map((_, i) => { let s = 0; for (let j = -r; j <= r; j++) s += arr[mod(i + j, n)]; return s / (2 * r + 1); });
}

export function generateTrack(seed, opts = {}) {
  const o = { ...TRACK_DEFAULTS, ...opts };
  if (o.seconds) return generateLap(seed, o);
  for (let attempt = 0; attempt < o.attempts; attempt++) {
    const rng = makeRng(`${seed}#${attempt}`), shape = rng.fork('shape');
    let dense = [], target;
    if (o.shape === 'grid') {
      dense = gridLoop(shape, o.minRadius, shape.int(6, 12));
      if (!dense) continue;
      target = loopLength(dense);
      if (target < o.lengthMin || target > o.lengthMax) continue;
    } else if (OUTLINES[o.shape]) {
      target = shape.range(o.lengthMin, o.lengthMax) * (o.rally ? 1.35 : 1); dense = OUTLINES[o.shape](shape, o, target); if (!dense) continue;
    } else {
      const cp = controlPoints(shape, o.points, o.radii), n = cp.length;
      for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++)
        dense.push(catmullRom(cp[mod(i - 1, n)], cp[i], cp[(i + 1) % n], cp[(i + 2) % n], k / 40));
      target = shape.range(o.lengthMin, o.lengthMax) * (o.rally ? 1.35 : 1);
    }
    const scale = target / loopLength(dense), count = Math.round(target / o.ds);
    let p = resample(dense.map((q) => ({ x: q.x * scale, z: q.z * scale })), count);
    p = relax(p, o.ds, 1 / o.minRadius);
    if (!p) continue;
    // Relaxing shortens the loop; re-space it, then re-check with the true spacing.
    const L = loopLength(p), N = Math.round(L / o.ds), ds = L / N;
    p = resample(p, N);
    // Linear resampling leaves a sawtooth in the second derivative; a light binomial filter removes it.
    for (let k = 0; k < 8; k++) p = p.map((q, i) => { const a = p[mod(i - 1, N)], b = p[(i + 1) % N]; return { x: (a.x + 2 * q.x + b.x) / 4, z: (a.z + 2 * q.z + b.z) / 4 }; });
    if (L < o.lengthMin * 0.75 || !clearanceOk(p, ds, o.clearance)) continue;
    if (Math.max(...curvatures(headings(p), ds).map(Math.abs)) > 1.12 / o.minRadius) continue;
    return finishTrack(seed, attempt, p, L, N, ds, rng, o);
  }
  throw new Error(`No valid track for seed "${seed}" after ${o.attempts} attempts`);
}

/** A road with a lap of about o.seconds, with straights let in for the giant moments. Shapes that cannot be drawn that long or that short give way to a plain wandering loop. */
function generateLap(seed, o) {
  let metres = 42 * o.seconds, tight = 0;
  for (let attempt = 0; attempt < 420; attempt++) {
    const rng = makeRng(`${seed}#${o.seconds}#${o.shape}#${attempt}`), shape = rng.fork('shape'), goal = o.rally ? 1.19 : 1, easy = attempt > 60, q = { ...o, minRadius: Math.max(22, Math.min(o.minRadius, 12 + o.seconds * 0.62) * Math.max(0.7, 1 - attempt * 0.006)) };
    const calm = o.seconds < 24 ? 215 : o.seconds < 36 ? 250 : 285, pulls = o.shape === 'hairpins' && !easy ? 0 : o.seconds < 95 ? 1 : 2, D = calm * shape.range(1, 1.12), body = metres * goal - pulls * 2 * D * 0.94; let dense, target = Math.max(o.seconds < 24 ? 330 : 420, body);
    const big = clamp(target / 1700, 0.5, 2.6);
    if (o.shape === 'grid' && !easy) { dense = gridLoop(shape, q.minRadius, clamp(Math.round(target / 270), 1, 14)); if (!dense) continue; }
    else if (OUTLINES[o.shape] && !easy) { dense = OUTLINES[o.shape](shape, q, target); if (!dense) continue; }
    else { const n0 = Math.max(5, Math.round((o.points?.[0] ?? 9) * Math.sqrt(big))), cp = controlPoints(shape, [n0, n0 + 3], attempt > 130 ? [0.7, 1.1] : o.radii ?? [0.42, 1.2]), n = cp.length; dense = []; for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++) dense.push(catmullRom(cp[mod(i - 1, n)], cp[i], cp[(i + 1) % n], cp[(i + 2) % n], k / 40)); }
    const scale = target / loopLength(dense); let p = resample(dense.map((e) => ({ x: e.x * scale, z: e.z * scale })), Math.round(target / o.ds)); p = relax(p, o.ds, 1 / q.minRadius, 110); if (!p) continue;
    for (let k = 0; k < pulls && p; k++) { p = stretch(p, D * (k ? shape.range(0.75, 1) : 1), shape, headings); if (p) p = resample(p, Math.round(loopLength(p) / o.ds)); } if (!p) continue;
    p = relax(p, o.ds, 1 / q.minRadius, 110); if (!p) continue;
    const L = loopLength(p), N = Math.round(L / o.ds), ds = L / N; p = resample(p, N); for (let k = 0; k < 8; k++) p = p.map((e, i) => { const a = p[mod(i - 1, N)], b = p[(i + 1) % N]; return { x: (a.x + 2 * e.x + b.x) / 4, z: (a.z + 2 * e.z + b.z) / 4 }; });
    if (!clearanceOk(p, ds, o.clearance)) continue; const kappa = curvatures(headings(p), ds); if (Math.max(...kappa.map(Math.abs)) > 1.12 / q.minRadius) continue;
    const lap = lapTime(blur(kappa, 2), ds) * (o.rally ? 0.84 : 1), off = lap / o.seconds; if (Math.abs(off - 1) > (tight++ > 12 ? 0.14 : 0.08)) { metres = clamp(metres * lerp(1, 1 / off, 0.7), 18 * o.seconds, 56 * o.seconds); continue; }
    const plan = planMoments(rng.fork('moments'), p, blur(kappa, 2), ds, o.seconds, o.rally, o.biome); if (!plan || plan.list.length < Math.max(1, howMany(o.seconds) - (attempt > 60 ? 1 : 0))) continue;
    return finishTrack(seed, attempt, p, L, N, ds, rng, { ...q, plan, lap });
  }
  throw new Error(`No ${o.seconds} second road for seed "${seed}"`);
}

// ---------- step 6: everything that hangs off the centreline
function finishTrack(seed, attempt, p, L, N, ds, rng, o) {
  const at = (m) => Math.round(m / ds);
  let kappa = curvatures(headings(p), ds);
  const worst = (i, back, fwd) => { let m = 0; for (let j = -at(back); j <= at(fwd); j++) m = Math.max(m, Math.abs(kappa[mod(i + j, N)])); return m; };

  // Start line: the straightest stretch, so the grid is lined up. Rotate it to index 0.
  let best = 0, bestK = Infinity;
  if (o.plan) best = mod(o.plan.turn, N); else for (let i = 0; i < N; i += 4) { const k = worst(i, 70, 50); if (k < bestK) { bestK = k; best = i; } }
  const moments = o.plan?.list ?? [], still = (a, b) => moments.some((q) => a < q.s1 + 30 && b > q.s0 - 30);
  p = p.map((_, i) => p[(i + best) % N]);
  const psi = headings(p); kappa = blur(curvatures(psi, ds), 2);

  // Elevation, scaled down until the steepest slope is legal.
  const hills = rng.fork('hills'), amp = hills.range(o.ampMin, o.ampMax);
  const form = HILLS[o.hillForm]?.(hills, L);   // some styles have hills of their own
  let y = (form ? blur(Array.from({ length: N }, (_, i) => form(i / N)), 7) : periodicNoise(hills, N, 1, 5)).map((v) => v * amp);
  const steep = Math.max(...y.map((v, i) => Math.abs(y[(i + 1) % N] - v) / ds));
  if (steep > o.maxSlope) y = y.map((v) => (v * o.maxSlope) / steep);
  const y0 = Math.min(...y); y = y.map((v) => v - y0 + (o.plan ? 6 : 3)); if (moments.length) y = shapeRoad(y, moments, ds, o.rally);

  // Width: noise, then bottlenecks on straights. The start area stays wide.
  const wr = rng.fork('width');
  let half = periodicNoise(wr, N, 3, 9).map((v) => o.halfBase + v * 2);
  for (let b = wr.int(1, 2); b > 0; b--) {
    const c = wr.int(at(200), N - at(200));
    if (worst(c, 40, 40) > 1 / 90) continue;
    half = half.map((h, i) => h - 3.5 * (1 - smoothstep(15, 45, Math.abs(i - c) * ds)));
  }
  for (const q of moments) { const w = MOMENTS[q.kind].wide ?? 10.5; half = half.map((h, i) => lerp(h, w, smoothstep(q.s0 - 50, q.s0 - 6, i * ds) * (1 - smoothstep(q.s1 + 6, q.s1 + 50, i * ds)))); }
  half = blur(half.map((h, i) => { const m = Math.min(i, N - i) * ds; return clamp(lerp(Math.max(9.5, o.halfBase), h, smoothstep(50, 100, m)), o.halfMin, o.halfMax); }), 3);

  // Rally stages reuse a loop with its last stretch cut away, which leaves an open point-to-point road.
  const goal = o.rally ? Math.floor((L * 0.84) / ds) * ds : 0, end = o.rally ? goal - 60 : L - 80;

  // Split routes: the road widens through a long bend around an island. The inside alley is narrow, shorter, and has boost pads.
  const sr = rng.fork('splits'), splits = [], near = (i, gap) => { for (let j = 0; j < N; j++) { const sep = Math.min(Math.abs(i - j), N - Math.abs(i - j)); if (sep * ds > 90 && Math.hypot(p[i].x - p[j].x, p[i].z - p[j].z) < gap) return true; } return false; };
  for (let tries = 0; tries < 150 && splits.length < o.splits; tries++) {
    const len = at(sr.range(90, 130)), i0 = sr.int(at(130), Math.max(at(131), at(end) - len - at(60)));
    if (still(i0 * ds - 45, (i0 + len) * ds + 45)) continue; let turn = 0; for (let j = 0; j < len; j++) turn += kappa[mod(i0 + j, N)] * ds;
    if (Math.abs(turn) < (tries < 90 ? 0.7 : 0.3) || splits.some((q) => Math.abs(q.i0 - i0) * ds < 320)) continue;
    if ([0, 0.5, 1].some((q) => near(mod(i0 + Math.round(len * q), N), 62))) continue;
    // On a left bend (positive curvature) the inside is to the left, which is negative d.
    splits.push({ i0, i1: i0 + len, s0: i0 * ds, s1: (i0 + len) * ds, side: -Math.sign(turn), alley: 4.6, w: 1.6 });
  }
  for (const q of splits) half = half.map((h, i) => { const k = smoothstep(q.i0 - at(45), q.i0, i) * (1 - smoothstep(q.i1, q.i1 + at(45), i)); return lerp(h, 13.5, k); });
  for (const q of splits) q.d = q.side * (13.5 - q.alley - q.w);

  const bank = blur(kappa.map((k, i) => (moments.some((q) => i * ds > q.s0 - 30 && i * ds < q.s1 + 30) ? 0 : clamp(k * (o.lean ?? 7), -o.maxBank, o.maxBank))), 12);

  // Ramps need a straight approach and a straight landing zone.
  const rr = rng.fork('ramps'), ramps = [];
  for (let tries = 0; tries < 320 && ramps.length < o.ramps; tries++) {
    const i = rr.int(at(160), at(end) - at(180));
    if (worst(i, 18, tries < 120 ? 95 : 70) > (tries < 120 ? 1 / 140 : 1 / 70)) continue;
    if (still(i * ds - 20, i * ds + 130) || ramps.some((r) => Math.abs(r.i0 - i) * ds < 260)) continue;
    if (splits.some((q) => i > q.i0 - at(110) && i < q.i1 + at(40))) continue;
    ramps.push({ i0: i, i1: i + at(16), s0: i * ds, s1: (i + at(16)) * ds, h: rr.range(1.3, 2) });
  }

  const zr = rng.fork('zones'), zones = [], want = zr.int(...o.zones);
  for (let tries = 0; tries < 80 && zones.length < want; tries++) {
    const i0 = zr.int(at(120), at(end) - at(120)), i1 = i0 + at(zr.range(50, 150));
    if (still(i0 * ds, i1 * ds) || i1 > at(end) || zones.some((z) => i0 < z.i1 + at(30) && i1 > z.i0 - at(30))) continue;
    if (ramps.some((r) => i0 < r.i1 + 2 && i1 > r.i0 - 2)) continue;
    zones.push({ i0, i1, s0: i0 * ds, s1: i1 * ds, type: zr.pick(o.zoneTypes) });
  }
  // Spot features live in (s, d) space so collision and drawing share one definition.
  const fr = rng.fork('spots'), busy = (s, pad) => still(s - pad, s + pad) || ramps.some((q) => s > q.s0 - pad && s < q.s1 + pad) || splits.some((q) => s > q.s0 - pad && s < q.s1 + pad);
  const spot = (margin, pad) => { for (let k = 0; k < 40; k++) { const s = fr.range(130, end); if (busy(s, pad)) continue; return { s, d: fr.range(-1, 1) * (half[mod(at(s), N)] - margin) }; } return null; };
  const patches = [], geysers = [], pads = [];
  for (let k = 0; k < o.patches; k++) { const q = spot(2.5, 25); if (q && !patches.some((x) => Math.abs(x.s - q.s) < 40)) patches.push({ ...q, a: fr.range(9, 18), b: fr.range(2.6, 4.6), type: o.patchType }); }
  for (let k = 0; k < o.geysers; k++) { const q = spot(3, 20); if (q && !geysers.some((x) => Math.abs(x.s - q.s) < 45)) geysers.push({ ...q, period: fr.range(4, 6.5), phase: fr.range(0, 6) }); }
  for (const q of splits) for (const f of [0.3, 0.7]) pads.push({ s: lerp(q.s0, q.s1, f), d: q.side * (13.5 - q.alley / 2) });
  for (let k = 0; k < o.pads; k++) { const q = spot(3, 30); if (q && Math.abs(kappa[mod(at(q.s), N)]) < 1 / 80 && !pads.some((x) => Math.abs(x.s - q.s) < 90)) pads.push(q); }
  return new Track({ ...(o.plan ? { moments, lap: Math.round(o.lap), seconds: o.seconds } : {}), goal, splits, patches, geysers, pads, shoulderType: o.shoulderType, rally: o.rally, seed, attempt, L, N, ds, x: p.map((q) => q.x), z: p.map((q) => q.z), y, psi, kappa, half, bank, ramps, zones, shoulder: o.shoulder });
}

export class Track {
  constructor(d) {
    Object.assign(this, d);
    for (const k of ['x', 'y', 'z', 'psi', 'kappa', 'half', 'bank']) this[k] = Float64Array.from(d[k]);
    if (d.cuts) { this.cuts = d.cuts.map((c) => ({ ...c, road: new Track(c.road) })); linkCuts(this); }   // a road lent by another computer
    this.bounds = { x0: Math.min(...this.x), x1: Math.max(...this.x), z0: Math.min(...this.z), z1: Math.max(...this.z) };
  }

  /** Interpolated centreline frame at arc length s (wraps). */
  sample(s) {
    const g = mod(s, this.L) / this.ds, i = Math.floor(g) % this.N, j = (i + 1) % this.N, t = g - Math.floor(g);
    return {
      x: lerp(this.x[i], this.x[j], t), y: lerp(this.y[i], this.y[j], t), z: lerp(this.z[i], this.z[j], t),
      psi: this.psi[i] + wrapAngle(this.psi[j] - this.psi[i]) * t,
      kappa: lerp(this.kappa[i], this.kappa[j], t), half: lerp(this.half[i], this.half[j], t), bank: lerp(this.bank[i], this.bank[j], t),
    };
  }

  /** World xz -> (s, d). d is metres right of centre. Searches near out.s only, so cutting across the infield cannot register. A true shortcut is a road of its own (shortcut.js). */
  project(x, z, out) {
    const hint = Math.round(out.s / this.ds);
    let bi = 0, bd = Infinity;
    for (let k = -10; k <= 10; k++) {
      const i = mod(hint + k, this.N), dd = sq(x - this.x[i]) + sq(z - this.z[i]);
      if (dd < bd) { bd = dd; bi = i; }
    }
    let s = bi * this.ds, c;
    for (let it = 0; it < 3; it++) {
      c = this.sample(s);
      const along = (x - c.x) * Math.sin(c.psi) + (z - c.z) * Math.cos(c.psi);
      s += clamp(along, -this.ds, this.ds);
    }
    c = this.sample(s);
    out.s = mod(s, this.L);
    out.d = (x - c.x) * -Math.cos(c.psi) + (z - c.z) * Math.sin(c.psi);
    return out;
  }

  rampLift(s) {
    s = mod(s, this.L);
    for (const r of this.ramps) if (s >= r.s0 && s < r.s1) { const t = (s - r.s0) / (r.s1 - r.s0); return r.h * t * t * (1.6 - 0.6 * t); }
    return 0;
  }

  heightAt(s, d) { const c = this.sample(s); if (this.moments && overGap(this, mod(s, this.L))) return -40; return c.y + d * Math.tan(c.bank) + this.rampLift(s); }

  /** Island half-width at s, tapered to a point at both noses. Returns null away from split routes. */
  islandAt(s) {
    s = mod(s, this.L);
    for (const q of this.splits) if (s > q.s0 && s < q.s1) { const e = Math.min(s - q.s0, q.s1 - s); return { split: q, d: q.d, w: q.w * smoothstep(0, 14, e) }; }
    return null;
  }

  zoneAt(s) { s = mod(s, this.L); for (const z of this.zones) if (s >= z.s0 && s < z.s1) return z.type; return 'asphalt'; }

  surfaceAt(s, d) {
    if (Math.abs(d) > this.sample(s).half) return this.shoulderType;
    for (const q of this.patches) { let x = mod(s - q.s + this.L / 2, this.L) - this.L / 2; if (Math.abs(x) < q.a && sq(x / q.a) + sq((d - q.d) / q.b) < 1) return q.type; }
    return this.zoneAt(s);
  }

  /** Is this stretch part of the drivable stage? Always true on circuits. */
  open(s) { s = mod(s, this.L); return !this.goal || s < this.goal + (this.tail ?? 150) || s > this.L - 110; }
}
