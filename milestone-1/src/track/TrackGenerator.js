// Seed string -> closed circuit. Pipeline: control points -> Catmull-Rom -> arc-length resample ->
// curvature relaxation -> clearance check (retry on failure) -> elevation, width, banking, features.
import { TAU, clamp, lerp, mod, wrapAngle, smoothstep } from '../core/math.js';
import { makeRng } from '../core/rng.js';

export const TRACK_DEFAULTS = Object.freeze({
  lengthMin: 1500, lengthMax: 2300,
  minRadius: 28,         // tightest centreline bend, metres
  shoulder: 6,           // muddy run-off between road edge and barrier
  halfMin: 6, halfMax: 12,
  clearance: 44,         // minimum centre-to-centre gap between unrelated stretches
  maxSlope: 0.11, maxBank: 0.24,
  ds: 2, attempts: 80,
  zoneTypes: ['sand', 'lagoon', 'boardwalk'],
});

// ---------- step 1: control points on a wobbly ellipse
function controlPoints(rng) {
  const n = rng.int(9, 14), stretch = rng.range(1, 1.5), dir = rng.chance(0.5) ? 1 : -1, pts = [];
  for (let i = 0; i < n; i++) {
    const a = dir * ((i + rng.range(-0.3, 0.3)) / n) * TAU, r = rng.range(0.42, 1.2);
    pts.push({ x: Math.cos(a) * r * stretch, z: Math.sin(a) * r });
  }
  return pts;
}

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
function relax(p, ds, kMax) {
  const K = 6;
  for (let it = 0; it < 500; it++) {
    const n = p.length, k = curvatures(headings(p), ds), hot = new Uint8Array(n);
    let any = false;
    for (let i = 0; i < n; i++) if (Math.abs(k[i]) > kMax) { any = true; for (let j = -14; j <= 14; j++) hot[mod(i + j, n)] = 1; }
    if (!any) return p;
    p = p.map((q, i) => {
      if (!hot[i]) return q;
      const a = p[mod(i - K, n)], b = p[(i + K) % n];
      return { x: q.x + 0.35 * ((a.x + b.x) / 2 - q.x), z: q.z + 0.35 * ((a.z + b.z) / 2 - q.z) };
    });
    if (it % 10 === 9) p = resample(p, n);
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
  for (let attempt = 0; attempt < o.attempts; attempt++) {
    const rng = makeRng(`${seed}#${attempt}`), shape = rng.fork('shape');
    const cp = controlPoints(shape), n = cp.length, dense = [];
    for (let i = 0; i < n; i++) for (let k = 0; k < 40; k++)
      dense.push(catmullRom(cp[mod(i - 1, n)], cp[i], cp[(i + 1) % n], cp[(i + 2) % n], k / 40));
    const target = shape.range(o.lengthMin, o.lengthMax), scale = target / loopLength(dense);
    const count = Math.round(target / o.ds);
    let p = resample(dense.map((q) => ({ x: q.x * scale, z: q.z * scale })), count);
    p = relax(p, o.ds, 1 / o.minRadius);
    if (!p) continue;
    // Relaxing shortens the loop; re-space it, then re-check with the true spacing.
    const L = loopLength(p), N = Math.round(L / o.ds), ds = L / N;
    p = resample(p, N);
    if (L < o.lengthMin * 0.75 || !clearanceOk(p, ds, o.clearance)) continue;
    if (Math.max(...curvatures(headings(p), ds).map(Math.abs)) > 1.12 / o.minRadius) continue;
    return finishTrack(seed, attempt, p, L, N, ds, rng, o);
  }
  throw new Error(`No valid track for seed "${seed}" after ${o.attempts} attempts`);
}

// ---------- step 6: everything that hangs off the centreline
function finishTrack(seed, attempt, p, L, N, ds, rng, o) {
  const at = (m) => Math.round(m / ds);
  let kappa = curvatures(headings(p), ds);
  const worst = (i, back, fwd) => { let m = 0; for (let j = -at(back); j <= at(fwd); j++) m = Math.max(m, Math.abs(kappa[mod(i + j, N)])); return m; };

  // Start line: the straightest stretch, so the grid is lined up. Rotate it to index 0.
  let best = 0, bestK = Infinity;
  for (let i = 0; i < N; i += 4) { const k = worst(i, 70, 50); if (k < bestK) { bestK = k; best = i; } }
  p = p.map((_, i) => p[(i + best) % N]);
  const psi = headings(p); kappa = curvatures(psi, ds);

  // Elevation, scaled down until the steepest slope is legal.
  const hills = rng.fork('hills'), amp = hills.range(5, 16);
  let y = periodicNoise(hills, N, 1, 5).map((v) => v * amp);
  const steep = Math.max(...y.map((v, i) => Math.abs(y[(i + 1) % N] - v) / ds));
  if (steep > o.maxSlope) y = y.map((v) => (v * o.maxSlope) / steep);
  const y0 = Math.min(...y); y = y.map((v) => v - y0 + 3);

  // Width: noise, then bottlenecks on straights. The start area stays wide.
  const wr = rng.fork('width');
  let half = periodicNoise(wr, N, 3, 9).map((v) => 9 + v * 2);
  for (let b = wr.int(1, 2); b > 0; b--) {
    const c = wr.int(at(200), N - at(200));
    if (worst(c, 40, 40) > 1 / 90) continue;
    half = half.map((h, i) => h - 3.5 * (1 - smoothstep(15, 45, Math.abs(i - c) * ds)));
  }
  half = blur(half.map((h, i) => { const m = Math.min(i, N - i) * ds; return clamp(lerp(9.5, h, smoothstep(50, 100, m)), o.halfMin, o.halfMax); }), 3);

  const bank = blur(kappa.map((k) => clamp(k * 7, -o.maxBank, o.maxBank)), 12);

  // Ramps need a straight approach and a straight landing zone.
  const rr = rng.fork('ramps'), ramps = [];
  for (let tries = 0; tries < 200 && ramps.length < 3; tries++) {
    const i = rr.int(at(160), N - at(260));
    if (worst(i, 25, 100) > (tries < 120 ? 1 / 140 : 1 / 85)) continue;
    if (ramps.some((r) => Math.abs(r.i0 - i) * ds < 260)) continue;
    ramps.push({ i0: i, i1: i + at(16), s0: i * ds, s1: (i + at(16)) * ds, h: rr.range(1.3, 2) });
  }

  const zr = rng.fork('zones'), zones = [], want = zr.int(3, 5);
  for (let tries = 0; tries < 80 && zones.length < want; tries++) {
    const i0 = zr.int(at(120), N - at(200)), i1 = i0 + at(zr.range(50, 150));
    if (i1 > N - at(80) || zones.some((z) => i0 < z.i1 + at(30) && i1 > z.i0 - at(30))) continue;
    if (ramps.some((r) => i0 < r.i1 + 2 && i1 > r.i0 - 2)) continue;
    zones.push({ i0, i1, s0: i0 * ds, s1: i1 * ds, type: zr.pick(o.zoneTypes) });
  }
  return new Track({ seed, attempt, L, N, ds, x: p.map((q) => q.x), z: p.map((q) => q.z), y, psi, kappa, half, bank, ramps, zones, shoulder: o.shoulder });
}

export class Track {
  constructor(d) {
    Object.assign(this, d);
    for (const k of ['x', 'y', 'z', 'psi', 'kappa', 'half', 'bank']) this[k] = Float64Array.from(d[k]);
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

  /** World xz -> (s, d). d is metres right of centre. Searches near out.s only, so shortcuts across the infield cannot register. */
  project(x, z, out) {
    const hint = Math.round(out.s / this.ds);
    let bi = 0, bd = Infinity;
    for (let k = -10; k <= 10; k++) {
      const i = mod(hint + k, this.N), dd = (x - this.x[i]) ** 2 + (z - this.z[i]) ** 2;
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

  heightAt(s, d) { const c = this.sample(s); return c.y + d * Math.tan(c.bank) + this.rampLift(s); }

  zoneAt(s) { s = mod(s, this.L); for (const z of this.zones) if (s >= z.s0 && s < z.s1) return z.type; return 'asphalt'; }

  surfaceAt(s, d) { return Math.abs(d) > this.sample(s).half ? 'mud' : this.zoneAt(s); }
}
