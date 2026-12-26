// Tracks and timetables. Where every train, boat and bobsled is depends on the clock alone, so all screens agree without a word.
import { clamp, wrapAngle } from '../core/math.js';
import { K } from './map.js';
import { makeRng } from '../core/rng.js';
const hyp = Math.hypot, STEP = 1.2, TICK = 0.05;

/** A line of points this far apart, closed or there and back, with heights made gentle. o: { up: metres for a level, base, soft: how far a slope is spread, steep, hills, y: heights of your own } */
function lay(T, o) {
  let P = T.P, h = T.lay.map((l, i) => (o.bridge && T.bridge?.[i] ? o.bridge : Math.max(0, l) * (o.up ?? 0) * K + (o.base ?? 0.3))); if (o.y) h = P.map((p, i) => o.y(i / P.length, p));
  if (!T.loop) { P = [...P, ...P.slice(1, -1).reverse()]; h = [...h, ...h.slice(1, -1).reverse()]; }
  const n = P.length, len = P.map((p, i) => hyp(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1])), total = len.reduce((a, b) => a + b, 0), N = Math.round(total / STEP), X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N);
  let i = 0, at = 0; for (let k = 0; k < N; k++) { const s = (k / N) * total; while (s > at + len[i] && i < n - 1) at += len[i++]; const t = len[i] ? (s - at) / len[i] : 0, q = (i + 1) % n; X[k] = P[i][0] + (P[q][0] - P[i][0]) * t; Z[k] = P[i][1] + (P[q][1] - P[i][1]) * t; Y[k] = t < 0.5 ? h[i] : h[q]; }
  const smooth = (A, w, times) => { for (let r = 0; r < times; r++) { let sum = 0; const B = A.slice(); for (let j = -w; j <= w; j++) sum += B[(j + N * 4) % N]; for (let k = 0; k < N; k++) { A[k] = sum / (w * 2 + 1); sum += B[(k + w + 1) % N] - B[(k - w + N * 4) % N]; } } };
  smooth(X, o.round ?? 2, 2); smooth(Z, o.round ?? 2, 2); smooth(Y, Math.max(1, Math.round((o.soft ?? 12) / STEP)), 3);
  if (o.hills) for (let k = 0; k < N; k++) Y[k] += o.hills * (0.5 - 0.5 * Math.cos((k * STEP) / 9.5)) * (0.6 + 0.4 * Math.sin(k * 0.013));
  if (o.peak) { const lo = Math.min(...Y), k = (o.peak - lo) / (Math.max(...Y) - lo); for (let i = 0; i < N; i++) Y[i] = lo + (Y[i] - lo) * k; }
  { /* no steeper than this, however the levels fall */ const g = (o.steep ?? 0.85) * STEP; for (let r = 0; r < 40; r++) { let bad = false; for (let k = 0; k < N; k++) { const q = (k + 1) % N, d = Y[q] - Y[k]; if (Math.abs(d) > g) { const e = ((Math.abs(d) - g) / 2) * Math.sign(d) * 1.02; Y[q] -= e; Y[k] += e; bad = true; } } if (!bad) break; } }
  let along = 0; const S = new Float64Array(N + 1); for (let k = 0; k < N; k++) { const q = (k + 1) % N; along += hyp(X[q] - X[k], Y[q] - Y[k], Z[q] - Z[k]); S[k + 1] = along; }
  return { X, Y, Z, S, N, len: along };
}
/** The nearest point of a track to a place: how far along it is. */
export function nearestOn(T, x, z) { let b = Infinity, s = 0; for (let k = 0; k < T.N; k++) { const d = hyp(T.X[k] - x, T.Z[k] - z); if (d < b) { b = d; s = T.S[k]; } } return { s, d: b }; }
const find = (A, v, n) => { let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= v) a = m; else b = m; } return a; };
/** The place at s metres along, in out: x, y, z, which way it faces and how steep it is. */
export function placeAt(T, s, out = {}) {
  s = ((s % T.len) + T.len) % T.len; const k = Math.min(T.N - 1, find(T.S, s, T.N)), q = (k + 1) % T.N, r = (q + 1) % T.N, t = (s - T.S[k]) / (T.S[k + 1] - T.S[k] || 1), l = (A, a, b) => A[a] + (A[b] - A[a]) * t;
  const dx = l(T.X, q, r) - l(T.X, k, q), dz = l(T.Z, q, r) - l(T.Z, k, q), dy = l(T.Y, q, r) - l(T.Y, k, q), flat = hyp(dx, dz) || 1e-6; out.x = l(T.X, k, q); out.y = l(T.Y, k, q); out.z = l(T.Z, k, q); out.psi = Math.atan2(dx, dz); out.pitch = Math.atan2(dy, flat); out.bank = T.B ? l(T.B, k, q) : 0; return out;
}
/** Builds a running track. o: as for lay, and { speed, lift, stops: [{ x, z, wait }], drop: true for a coaster that lives off its height, drag, least, most } */
export function makeTrack(raw, o) {
  const T = lay(raw, o), N = T.N, V = new Float64Array(N), G = 9.8 * K;
  for (const s of (T.stops = (o.stops ?? []).map((q) => ({ ...q, ...nearestOn(T, q.x * K, q.z * K), wait: q.wait ?? 8 })).sort((a, b) => a.s - b.s))) s.k = find(T.S, s.s, N);
  if (o.drop) { let e = (o.lift ?? 7) ** 2, k0 = T.stops[0]?.k ?? 0; for (let i = 0; i < N * 2; i++) { const k = (k0 + i) % N, q = (k + 1) % N, dy = T.Y[q] - T.Y[k], ds = T.S[k + 1] - T.S[k]; e = e - 2 * G * dy - e * (o.drag ?? 0.0035) * ds; const low = dy > 0.05 * ds ? o.lift ?? 7 : o.least ?? 9; e = clamp(e, low * low, (o.most ?? 34) ** 2); V[q] = Math.sqrt(e); } } else V.fill(o.speed ?? 10);
  if (o.rush) for (let k = 0; k < N; k++) V[k] = clamp((o.speed ?? 10) - ((T.Y[(k + 3) % N] - T.Y[(k + N - 3) % N]) / (6 * STEP)) * o.rush, 4, 19);   /* water: slow up the hill, fast down it */
  if (o.dash) { const g = T.stops.find((q) => q.g === 9); for (let k = 0; k < N; k++) if (T.S[k] > g.s) V[k] = o.dash; }   /* the race begins at the lights */
  for (const s of T.stops) V[s.k] = 0.35; const acc = o.acc ?? (o.drop ? 9 : 3.2), slow = o.slow ?? (o.drop ? 11 : 3.2);
  for (let r = 0; r < 2; r++) { for (let i = 0; i < N * 2; i++) { const k = i % N, q = (k + 1) % N; V[q] = Math.min(V[q], Math.sqrt(V[k] ** 2 + 2 * acc * STEP)); } for (let i = N * 2; i > 0; i--) { const k = i % N, q = (k + N - 1) % N; V[q] = Math.min(V[q], Math.sqrt(V[k] ** 2 + 2 * slow * STEP)); } }
  if (o.drop || o.lean) { const B = (T.B = new Float64Array(N)); for (let k = 0; k < N; k++) { const a = (k + N - 3) % N, q = (k + 3) % N, turn = wrapAngle(Math.atan2(T.X[q] - T.X[k], T.Z[q] - T.Z[k]) - Math.atan2(T.X[k] - T.X[a], T.Z[k] - T.Z[a])); B[k] = clamp((turn / (3 * STEP)) * V[k] ** 2 * -0.045, -0.85, 0.85); } const C = B.slice(); for (let k = 0; k < N; k++) { let s = 0; for (let j = -5; j <= 5; j++) s += C[(k + j + N) % N]; B[k] = (s / 11) * (o.lean > 0 && o.lean !== true ? o.lean : 1); } }
  // the timetable: how far along at every twentieth of a second, waiting at the stops
  const at = new Float64Array(N + 1); let t = 0; for (let k = 0; k < N; k++) { at[k] = t; const s = T.stops.find((q) => q.k === k); if (s) { s.from = t; t += s.wait; s.to = t; } t += (T.S[k + 1] - T.S[k]) / Math.max(0.3, (V[k] + V[(k + 1) % N]) / 2); } at[N] = t; T.lap = t; T.V = V;
  const n = Math.ceil(t / TICK), L = (T.when = new Float64Array(n + 1)); let k = 0; for (let i = 0; i <= n; i++) { const u = Math.min(t - 1e-6, i * TICK); while (k < N - 1 && at[k + 1] <= u) k++; const s = T.stops.find((q) => q.k === k), from = at[k] + (s ? s.wait : 0); L[i] = u < from ? T.S[k] : T.S[k] + ((u - from) / (at[k + 1] - from || 1)) * (T.S[k + 1] - T.S[k]); } L[n] = T.len; return T;
}
/** How far along a vehicle is at a moment. */
export function distAt(T, time) { const t = ((time % T.lap) + T.lap) % T.lap, i = Math.min(T.when.length - 2, Math.floor(t / TICK)), f = t / TICK - i; return T.when[i] + (T.when[i + 1] - T.when[i]) * Math.min(1, f); }
/** The stop it stands at, or null; and how long until it reaches a stop. */
export const standing = (T, time) => { const t = ((time % T.lap) + T.lap) % T.lap; return T.stops.find((s) => t >= s.from && t < s.to - 0.6) ?? null; };
export const untilStop = (T, time, stop) => { const t = ((time % T.lap) + T.lap) % T.lap; return (stop.from - t + T.lap) % T.lap; };
/** A coaster in the dark, made up here: nobody outside has ever seen the track. Loops round a point, staying inside r. */
export function darkTrack(x, z, r, high, seed = 'DARK') {
  const rng = makeRng(seed), P = [], n = 220, a = rng.range(0, 6); for (let i = 0; i < n; i++) { const u = (i / n) * Math.PI * 2, d = r * (0.62 + 0.2 * Math.sin(u * 7 + a) + 0.16 * Math.cos(u * 3)), w = u * 4 + 0.35 * Math.sin(u * 5); const q = i / n, thin = 1 - 0.42 * Math.max(0, Math.min(1, q < 0.3 ? (q - 0.06) / 0.24 : 1 - (q - 0.3) / 0.64)); P.push([x + Math.sin(w) * d * thin, z + Math.cos(w) * d * thin]); }
  const y = (f) => (f < 0.06 ? 1 : f < 0.3 ? 1 + ((f - 0.06) / 0.24) * (high - 1) : Math.max(1, high * Math.max(0, 1 - (f - 0.3) / 0.64) ** 1.15 + 3.2 * Math.sin(f * 62) * Math.min(1, (f - 0.3) * 12) * (f > 0.9 ? 0 : 1))); return { raw: { loop: true, P, lay: P.map(() => 0) }, y };
}
