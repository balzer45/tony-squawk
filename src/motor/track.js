// Turns a venue into a road that cars can drive on: evenly spaced samples with heading, curvature, height, banking, room to both sides, the racing line and the pit road. No drawing here.
// Forward is (sin h, cos h); right is (-cos h, sin h). d is how far right of the middle something is. Curvature is above zero in a left-hand corner.
import { clamp, wrapAngle } from '../core/math.js';
import { OUTLINES } from './outlines.js';
import { venueOf } from './venues.js';

const RAD = Math.PI / 180, hyp = Math.hypot;
const smooth = (a, metres, ds) => { const n = a.length, s = metres / ds; if (s < 0.4) return a; const r = Math.min(n >> 1, Math.ceil(s * 2.6)), k = []; let sum = 0; for (let j = -r; j <= r; j++) { const w = Math.exp(-(j * j) / (2 * s * s)); k.push(w); sum += w; } return Float64Array.from(a, (_, i) => { let v = 0; for (let j = -r; j <= r; j++) v += k[j + r] * a[(i + j + n * 2) % n]; return v / sum; }); };
/** Points along a closed line, evenly spaced. */
function even(P, n) {
  const at = [0]; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; at.push(at[i] + hyp(b[0] - a[0], b[1] - a[1])); } const L = at.at(-1), out = []; let j = 0;
  for (let i = 0; i < n; i++) { const s = (i / n) * L; while (at[j + 1] < s) j++; const t = (s - at[j]) / (at[j + 1] - at[j] || 1), a = P[j], b = P[(j + 1) % P.length]; out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } return out;
}
/** A measured outline as a smooth curve: centripetal Catmull-Rom through its points. */
function curve(flat) {
  const P = []; for (let i = 0; i < flat.length; i += 2) if (!P.length || hyp(flat[i] - P.at(-1)[0], flat[i + 1] - P.at(-1)[1]) > 1) P.push([flat[i], flat[i + 1]]); const n = P.length, out = [];
  for (let i = 0; i < n; i++) { const p = [-1, 0, 1, 2].map((k) => P[(i + k + n) % n]), t = [0]; for (let k = 0; k < 3; k++) t.push(t[k] + Math.sqrt(hyp(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1])) + 1e-6); const m = Math.max(2, Math.ceil(hyp(p[2][0] - p[1][0], p[2][1] - p[1][1]) / 1.5)), mix = (a, b, ta, tb, u) => [0, 1].map((c) => (a[c] * (tb - u) + b[c] * (u - ta)) / (tb - ta)); for (let q = 0; q < m; q++) { const u = t[1] + ((t[2] - t[1]) * q) / m, a = mix(p[0], p[1], t[0], t[1], u), b = mix(p[1], p[2], t[1], t[2], u), c = mix(p[2], p[3], t[2], t[3], u); out.push(mix(mix(a, b, t[0], t[2], u), mix(b, c, t[1], t[3], u), t[1], t[2], u)); } }
  return out;
}
/** A road made of straights and arcs. The straights are stretched as little as possible to bring the ends together. */
function turtle(shape) {
  let h = 0; const run = () => { let x = 0, z = 0, a = 0; for (const q of shape) { if (q[0] === 'S') { x += Math.sin(a) * q[1]; z += Math.cos(a) * q[1]; } else { const s = q[0] === 'L' ? 1 : -1, t = q[1] * RAD * s, r = q[2] * s; x += r * (Math.cos(a) - Math.cos(a + t)); z += r * (Math.sin(a + t) - Math.sin(a)); a += t; } } return [x, z, a]; };
  shape = shape.map((q) => [...q]); for (let pass = 0; pass < 8; pass++) { const [ex, ez] = run(); let a = 0, xx = 0, xz = 0, zz = 0; const D = []; for (const q of shape) { if (q[0] === 'S') { const s = Math.sin(a), c = Math.cos(a), w = q[1]; D.push([q, s, c, w]); xx += w * s * s; xz += w * s * c; zz += w * c * c; } else a += q[1] * RAD * (q[0] === 'L' ? 1 : -1); } const det = xx * zz - xz * xz; if (Math.abs(det) < 1e-6) break; const lx = (-ex * zz + ez * xz) / det, lz = (ex * xz - ez * xx) / det; for (const [q, s, c, w] of D) q[1] = Math.max(q[1] * 0.3, q[1] + w * (lx * s + lz * c)); }
  const P = [], bank = []; let x = 0, z = 0; for (const q of shape) { const arc = q[0] !== 'S', s = q[0] === 'L' ? 1 : -1, len = arc ? q[1] * RAD * q[2] : q[1], b = (arc ? q[3] : q[2]) ?? 0, n = Math.max(1, Math.ceil(len)); for (let i = 0; i < n; i++) { P.push([x, z]); bank.push(b); const st = len / n, k = arc ? s / q[2] : 0; h += (k * st) / 2; x += Math.sin(h) * st; z += Math.cos(h) * st; h += (k * st) / 2; } }
  const n = P.length; for (let i = 0; i < n; i++) { P[i][0] -= (x * i) / n; P[i][1] -= (z * i) / n; } return { P, bank };
}
/** Heights along the lap from a few known ones, without kinks. */
function heights(rise, n) {
  const m = rise.length; if (m < 2) return new Float64Array(n).fill(rise[0][1]); const f = rise.map((q) => q[0]), y = rise.map((q) => q[1]), w = f.map((q, i) => ((f[(i + 1) % m] - q + 1) % 1) || 1), g = y.map((q, i) => (y[(i + 1) % m] - q) / w[i]), t = g.map((q, i) => { const p = g[(i - 1 + m) % m]; return p * q <= 0 ? 0 : (2 * p * q) / (p + q); });
  return Float64Array.from({ length: n }, (_, i) => { const u = i / n; let j = f.findLastIndex((q) => q <= u); if (j < 0) j = m - 1; const k = (j + 1) % m, h = w[j], v = ((u - f[j] + 1) % 1) / h, a = v * v, b = a * v; return y[j] * (2 * b - 3 * a + 1) + h * t[j] * (b - 2 * a + v) + y[k] * (3 * a - 2 * b) + h * t[k] * (b - a); });
}

const cache = new Map();
/** kind: 'stock' or 'grand'. Tracks are the same for everybody and never change, so each is built once. */
export function trackOf(kind, id) { const key = `${kind}/${id}`; if (!cache.has(key)) { if (cache.size > 5) cache.delete(cache.keys().next().value); cache.set(key, build(kind, id)); } return cache.get(key); }

function build(kind, id) {
  const V = venueOf(kind, id); if (!V) throw new Error(`Unknown track: ${id}`); const oval = !V.outline && V.type !== 'road', L = V.len, n = Math.round(L / (L < 1200 ? 2 : 3)), ds = L / n;
  let raw, tilt = null; if (V.outline) raw = curve(OUTLINES[V.outline]); else { const T = turtle(V.shape); raw = T.P; tilt = T.bank; }
  let P = even(raw, n); const soft = oval ? Math.min(26, L * 0.012) : V.outline ? 5 : 3.5, X0 = smooth(P.map((p) => p[0]), soft, ds), Z0 = smooth(P.map((p) => p[1]), soft, ds); P = even([...X0].map((x, i) => [x, Z0[i]]), n);
  let total = 0; for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; total += hyp(b[0] - a[0], b[1] - a[1]); } const k = L / total, ox = P[0][0], oz = P[0][1], X = Float64Array.from(P, (p) => (p[0] - ox) * k), Z = Float64Array.from(P, (p) => (p[1] - oz) * k);
  const H = new Float64Array(n), K0 = new Float64Array(n); for (let i = 0; i < n; i++) { const a = (i - 1 + n) % n, b = (i + 1) % n; H[i] = Math.atan2(X[b] - X[a], Z[b] - Z[a]); } for (let i = 0; i < n; i++) K0[i] = wrapAngle(H[(i + 1) % n] - H[(i - 1 + n) % n]) / (2 * ds); const K = smooth(K0, oval ? 8 : 4, ds);
  // Banking: ovals say it piece by piece, road courses name the corners that have it. It rises to the outside, which is the right in a left-hander.
  const B = tilt ? smooth(Float64Array.from({ length: n }, (_, i) => tilt[Math.floor((i / n) * tilt.length)] * RAD), oval ? Math.min(30, L * 0.02) : 8, ds) : new Float64Array(n);
  if (!oval) { for (let i = 0; i < n; i++) B[i] = clamp(K[i] * 60, -1, 1) * 1.6 * RAD; for (const [a, b, deg] of V.tilt ?? []) for (let i = Math.floor(a * n); i < b * n; i++) B[i] = Math.sign(K[i] || 1) * deg * RAD; B.set(smooth(B, 14, ds)); }
  const Y = smooth(heights(V.rise ?? [[0, 0]], n), 26, ds), G = new Float64Array(n); for (let i = 0; i < n; i++) G[i] = (Y[(i + 1) % n] - Y[(i - 1 + n) % n]) / (2 * ds);
  const hw = new Float64Array(n).fill(V.wide / 2); for (const [a, b, w] of V.narrow ?? []) for (let i = Math.floor(a * n); i < b * n; i++) hw[i] = w / 2; hw.set(smooth(hw, 16, ds));
  const T = { kind, id, V, oval, n, ds, len: L, X, Z, Y, H, K, B, G, hw, apron: oval ? 5 : 0 };
  // Where two parts of the lap cross, one of them needs a bridge. Where they run side by side, they share the room between them.
  const cell = 40, grid = new Map(), key = (x, z) => `${Math.floor(x / cell)},${Math.floor(z / cell)}`; for (let i = 0; i < n; i++) { const q = key(X[i], Z[i]); (grid.get(q) ?? grid.set(q, []).get(q)).push(i); }
  const others = (i, x, z, test) => { const a = Math.floor(x / cell), b = Math.floor(z / cell); for (let p = -1; p <= 1; p++) for (let q = -1; q <= 1; q++) for (const j of grid.get(`${a + p},${b + q}`) ?? []) if (test(j, Math.min((j - i + n) % n, (i - j + n) % n) * ds)) return true; return false; };
  T.cross = []; if (!oval) for (let i = 0; i < n; i++) others(i, X[i], Z[i], (j, gap) => { if (j > i && gap > 200 && hyp(X[j] - X[i], Z[j] - Z[i]) < ds * 0.75) { if (!T.cross.some((c) => Math.abs(c[0] - i) * ds < 60)) T.cross.push([i, j]); } return false; });
  for (const [i, j] of T.cross) { const up = Y[i] > Y[j] ? i : j, low = up === i ? j : i, need = 7 - (Y[up] - Y[low]); if (need > 0) for (let q = -Math.ceil(260 / ds); q <= Math.ceil(260 / ds); q++) { const e = (1 + Math.cos((q * ds * Math.PI) / 260)) / 2; if (Math.abs(q * ds) > 260) continue; Y[(up + q + n) % n] += need * 0.6 * e; Y[(low + q + n) % n] -= need * 0.4 * e; } T.bridge = [up, low]; } if (T.cross.length) for (let i = 0; i < n; i++) G[i] = (Y[(i + 1) % n] - Y[(i - 1 + n) % n]) / (2 * ds);
  const room = (side) => { const w = new Float64Array(n), want = oval ? (side > 0 ? 0.6 : 46) : V.run ?? 10; for (let i = 0; i < n; i++) { const c = Math.cos(H[i]), s = Math.sin(H[i]); let r = want; const inside = K[i] * side < 0 ? 1 / Math.abs(K[i]) : 1e9; r = Math.min(r, inside * 0.82 - hw[i]); if (!oval) { let g = 0; for (; g < r; g += 2) { const d = side * (hw[i] + g + 3), x = X[i] - c * d, z = Z[i] + s * d; if (others(i, x, z, (j, gap) => gap > 60 && !(T.bridge && Math.abs(Y[j] - Y[i]) > 4.5) && hyp(X[j] - x, Z[j] - z) < hw[j] + g * 0.9 + 1)) break; } r = Math.min(r, g); } w[i] = Math.max(0.5, r); } const m = Float64Array.from(w, (_, i) => { let v = 1e9; for (let q = -4; q <= 4; q++) v = Math.min(v, w[(i + q + n) % n]); return v; }); return smooth(m, 7, ds); };
  T.wr = room(1); T.wl = room(-1); for (let i = 0; i < n; i++) { T.wr[i] += hw[i]; T.wl[i] += hw[i]; }
  pits(T); T.line = racing(T); return T;
}

/** The pit road: a second road beside the main straight. Everything on it is a distance d from the middle of the track, so a car in the pits is found the same way as any other.
 *  from, to: samples where it leaves and joins. a, b: the part with a speed limit. lane, stall, wall: distances. boxes: where the stalls are, the first one nearest the exit. */
function pits(T) {
  const { V, n, ds, oval, K, hw } = T, grand = T.kind === 'grand' || V.type === 'road', side = V.pit === 'R' ? 1 : -1, count = T.kind === 'grand' ? 11 : V.most ?? 40, tight = V.run < 3, gap = T.kind === 'grand' ? 13 : 8.8, long = count * gap;
  // How far the straight reaches on both sides of the line. An oval's pit road may follow the turns.
  const bend = oval ? 1 : V.pitBend ?? 1 / 95; let back = 0, ahead = 0; while (back * ds < 700 && Math.abs(K[(n * 2 - back) % n]) < bend) back++; while (ahead * ds < 700 && Math.abs(K[ahead % n]) < bend) ahead++;
  const most = oval ? T.len * 0.7 : (back + ahead) * ds, merge = oval ? clamp(T.len * 0.07, 34, 170) : clamp((most - 40) * 0.17, 34, 120), step = Math.min(gap, (most - merge * 2 - 34) / count), stalls = step * count; let mid = oval ? 0 : ((ahead - back) * ds) / 2; if (!oval) mid = clamp(0, -back * ds + merge + stalls / 2 + 20, ahead * ds - merge - stalls / 2 - 20);
  const a = mid - stalls / 2 - 12, b = mid + stalls / 2 + 12, w = V.wide / 2, lane = side * (w + (oval ? T.apron + Math.min(7, T.len * 0.004) : tight ? 5.4 : 8)), out = side * (oval ? 4.4 : 4.6);
  const P = (T.pit = { side, a, b, from: a - merge, to: b + merge, merge, lane, stall: lane + out, wall: lane + out + side * 3.2, split: lane - side * 2.6, step, count, mps: V.kph ? V.kph / 3.6 : V.mph * 0.44704, tight: step < gap * 0.7 });
  P.boxes = Array.from({ length: count }, (_, i) => b - 12 - step * (i + 0.5));
  /** Where the pit road runs at a place s metres from the line, which may be before it. */
  P.d = (s) => { const e = s < a ? clamp((s - P.from) / merge, 0, 1) : s > b ? clamp((P.to - s) / merge, 0, 1) : 1; return lane * (e * e * (3 - 2 * e)) + side * (1 - e) * (w - 2); };
  for (let s = P.from - 20; s < P.to + 20; s += ds) { const i = ((Math.round(s / ds) % n) + n) % n, W = side > 0 ? T.wr : T.wl, need = s > a - 14 && s < b + 14 ? Math.abs(P.wall) + 1 : Math.abs(P.d(s)) + 3.4; W[i] = Math.max(W[i], need); }
  const W = side > 0 ? T.wr : T.wl; if (oval) for (let i = 0; i < n; i++) W[i] = Math.max(W[i], 0);
  P.fits = (s) => s; void hw; void grand;
}
/** s relative to the line, from half a lap before it to half a lap after. */
export const near0 = (T, s) => { const m = ((s % T.len) + T.len) % T.len; return m > T.len / 2 ? m - T.len : m; };
/** Is this place along the lap beside the pit road? Returns metres from the line, or null. */
export const beside = (T, s) => { const q = near0(T, s); return q > T.pit.from && q < T.pit.to ? q : null; };

/** The quickest way round: the line that bends least, within the road. Worked out coarsely first, then finer. */
function racing(T) {
  const { n, X, Z, H, hw } = T; let out = null; for (const every of [16, 8, 4, 2, 1]) {
    const m = Math.floor(n / every), at = (i) => Math.floor((i * n) / m) % n, x = new Float64Array(m), z = new Float64Array(m), rx = new Float64Array(m), rz = new Float64Array(m), lim = new Float64Array(m), a = new Float64Array(m); for (let i = 0; i < m; i++) { const j = at(i); x[i] = X[j]; z[i] = Z[j]; rx[i] = -Math.cos(H[j]); rz[i] = Math.sin(H[j]); lim[i] = hw[j] - (T.kind === 'grand' ? 1.25 : 1.5); if (out) { const f = (i / m) * out.length, g = Math.floor(f), t = f - g; a[i] = out[g % out.length] * (1 - t) + out[(g + 1) % out.length] * t; } }
    const px = (i) => x[i] + rx[i] * a[i], pz = (i) => z[i] + rz[i] * a[i], rounds = every > 4 ? 260 : every > 1 ? 120 : 50; for (let q = 0; q < rounds; q++) for (let i = 0; i < m; i++) { const l2 = (i - 2 + m) % m, l1 = (i - 1 + m) % m, r1 = (i + 1) % m, r2 = (i + 2) % m, gx = (4 * (px(l1) + px(r1)) - px(l2) - px(r2)) / 6 - x[i], gz = (4 * (pz(l1) + pz(r1)) - pz(l2) - pz(r2)) / 6 - z[i]; const want = gx * rx[i] + gz * rz[i]; a[i] = clamp(a[i] + (want - a[i]) * 1.25, -lim[i], lim[i]); } out = a;
  }
  return smooth(out, 5, T.ds);
}

/** Curvature of a line d(i) along the lap, heights left out. */
export function bendOf(T, d) { const { n, X, Z, H } = T, px = new Float64Array(n), pz = new Float64Array(n), k = new Float64Array(n); for (let i = 0; i < n; i++) { px[i] = X[i] - Math.cos(H[i]) * d[i]; pz[i] = Z[i] + Math.sin(H[i]) * d[i]; } const w = Math.max(1, Math.round(7 / T.ds)); for (let i = 0; i < n; i++) { const a = (i - w + n) % n, b = (i + w) % n, h1 = Math.atan2(px[i] - px[a], pz[i] - pz[a]), h2 = Math.atan2(px[b] - px[i], pz[b] - pz[i]), l = (hyp(px[i] - px[a], pz[i] - pz[a]) + hyp(px[b] - px[i], pz[b] - pz[i])) / 2; k[i] = wrapAngle(h2 - h1) / l; } return smooth(k, 5, T.ds); }

/** Where a point is on the lap. Looks around the sample it was at before, so crossing roads are never mixed up. Writes i, t, s and d into o. */
export function locate(T, x, z, o) {
  const { n, X, Z, H } = T; let i = o.i ?? -1; if (i < 0) { let bd = 1e18; for (let j = 0; j < n; j++) { const q = (X[j] - x) ** 2 + (Z[j] - z) ** 2; if (q < bd) { bd = q; i = j; } } }
  for (let q = 0; q < 40; q++) { const f = (x - X[i]) * Math.sin(H[i]) + (z - Z[i]) * Math.cos(H[i]); if (f > T.ds * 0.5) i = (i + 1) % n; else if (f < -T.ds * 0.5) i = (i - 1 + n) % n; else break; }
  const f = (x - X[i]) * Math.sin(H[i]) + (z - Z[i]) * Math.cos(H[i]); o.i = i; o.s = ((i * T.ds + f) + T.len) % T.len; o.d = -(x - X[i]) * Math.cos(H[i]) + (z - Z[i]) * Math.sin(H[i]); return o;
}
/** One of the arrays at a place s metres along. */
export const along = (T, A, s) => { const f = ((((s / T.ds) % T.n) + T.n) % T.n), i = Math.floor(f) % T.n, t = f - Math.floor(f); return A[i] * (1 - t) + A[(i + 1) % T.n] * t; };
export function headingAt(T, s) { const f = ((((s / T.ds) % T.n) + T.n) % T.n), i = Math.floor(f) % T.n; return T.H[i] + wrapAngle(T.H[(i + 1) % T.n] - T.H[i]) * (f - Math.floor(f)); }
/** World position of s, d. */
export function place(T, s, d, o = {}) { const h = headingAt(T, s); o.x = along(T, T.X, s) - Math.cos(h) * d; o.z = along(T, T.Z, s) + Math.sin(h) * d; o.y = surface(T, s, d); o.h = h; return o; }
/** Height of the ground at s, d. The banking stops at the edge of the road; an oval's apron and everything inside it lie flatter. */
export function surface(T, s, d) {
  const y = along(T, T.Y, s), b = Math.tan(along(T, T.B, s)), w = along(T, T.hw, s); if (T.oval) { const low = y, e = d + w; return e >= 0 ? low + Math.min(e, w * 2 + 1.5) * b : low + Math.max(e, -T.apron) * b * 0.28 - (e < -T.apron ? Math.min(1.2, (-e - T.apron) * 0.05) : 0); }
  const e = clamp(d, -w, w), out = Math.max(0, Math.abs(d) - w - 1); return y + e * b - Math.min(0.5, out * 0.04);
}
/** The slope to the right at s, d, as an angle. */
export const camber = (T, s, d) => { const w = along(T, T.hw, s), b = along(T, T.B, s); if (d > w + 1.5 || d < -w - T.apron) return 0; if (d < -w) return T.oval ? b * 0.28 : 0; return T.oval || d <= w ? b : 0; };
