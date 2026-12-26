// Tracks and timetables. Where every train, boat and bobsled is depends on the clock alone, so all screens agree without a word.
import { clamp, wrapAngle } from '../core/math.js';
import { K } from './map.js';
import { makeRng } from '../core/rng.js';
const hyp = Math.hypot, STEP = 1.2, TICK = 0.05, UNDER = 6;

/** A line of points this far apart, closed or there and back, with heights made gentle. o: { up: metres for a level, base, soft: how far a slope is spread, steep, hills, y: heights of your own } */
function lay(T, o) {
  let P = T.P, h = T.lay.map((l, i) => (o.bridge && T.bridge?.[i] ? o.bridge : Math.max(0, l) * (o.up ?? 0) * K + (o.base ?? 0.3))); if (o.y) h = P.map((p, i) => o.y(i / P.length, p));
  if (!T.loop) { P = [...P, ...P.slice(1, -1).reverse()]; h = [...h, ...h.slice(1, -1).reverse()]; }
  if (o.tidy) for (let i = 1; i < P.length - 1; i++) { /* a line that doubles back on itself for a few metres was the drawing of a loop */ const a = P[i - 1], b = P[i]; let j = i + 1; while (j < P.length && hyp(P[j][0] - b[0], P[j][1] - b[1]) < 0.5) j++; const c = P[j]; if (!c) break; const back = ((b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1])) / (hyp(b[0] - a[0], b[1] - a[1]) * hyp(c[0] - b[0], c[1] - b[1]) || 1); if (back > -0.6) continue; const ux = (b[0] - a[0]) / hyp(b[0] - a[0], b[1] - a[1]), uz = (b[1] - a[1]) / hyp(b[0] - a[0], b[1] - a[1]); let q = j; while (q < P.length && (P[q][0] - b[0]) * ux + (P[q][1] - b[1]) * uz < 1) q++; if (q - i > 30) continue; P = [...P.slice(0, i + 1), ...P.slice(q)]; h = [...h.slice(0, i + 1), ...h.slice(q)]; }
  const n = P.length, len = P.map((p, i) => hyp(P[(i + 1) % n][0] - p[0], P[(i + 1) % n][1] - p[1])), total = len.reduce((a, b) => a + b, 0), N = Math.round(total / STEP), X = new Float64Array(N), Y = new Float64Array(N), Z = new Float64Array(N);
  let i = 0, at = 0; for (let k = 0; k < N; k++) { const s = (k / N) * total; while (s > at + len[i] && i < n - 1) at += len[i++]; const t = len[i] ? (s - at) / len[i] : 0, q = (i + 1) % n; X[k] = P[i][0] + (P[q][0] - P[i][0]) * t; Z[k] = P[i][1] + (P[q][1] - P[i][1]) * t; Y[k] = t < 0.5 ? h[i] : h[q]; }
  const smooth = (A, w, times) => { for (let r = 0; r < times; r++) { let sum = 0; const B = A.slice(); for (let j = -w; j <= w; j++) sum += B[(j + N * 4) % N]; for (let k = 0; k < N; k++) { A[k] = sum / (w * 2 + 1); sum += B[(k + w + 1) % N] - B[(k - w + N * 4) % N]; } } };
  smooth(X, o.round ?? 2, 2); smooth(Z, o.round ?? 2, 2); smooth(Y, Math.max(1, Math.round((o.soft ?? 12) / STEP)), 3);
  if (o.hills) for (let k = 0; k < N; k++) Y[k] += o.hills * (0.5 - 0.5 * Math.cos((k * STEP) / 9.5)) * (0.6 + 0.4 * Math.sin(k * 0.013));
  if (o.peak) { const lo = Math.min(...Y), k = (o.peak - lo) / (Math.max(...Y) - lo); for (let i = 0; i < N; i++) Y[i] = lo + (Y[i] - lo) * k; }
  { /* no steeper than this, however the levels fall */ const g = (o.steep ?? 0.85) * STEP; for (let r = 0; r < 40; r++) { let bad = false; for (let k = 0; k < N; k++) { const q = (k + 1) % N, d = Y[q] - Y[k]; if (Math.abs(d) > g) { const e = ((Math.abs(d) - g) / 2) * Math.sign(d) * 1.02; Y[q] -= e; Y[k] += e; bad = true; } } if (!bad) break; } }
  if (T.over?.length) { /* A railroad on a bank is a wall to everybody on foot. Where a path meets it, it either lies level with the ground or runs high enough to walk under, and climbs gently in between */
    const at = [...new Set(T.over.map(([x, z]) => { let b = 0, d = Infinity; for (let k = 0; k < N; k++) { const q = hyp(X[k] - x, Z[k] - z); if (q < d) { d = q; b = k; } } return b; }))], up = new Set();
    for (let more = true; more; ) { more = false; for (const k of at) if (!up.has(k) && Y[k] > 1) { up.add(k); more = true; for (let j = -90; j <= 90; j++) { const q = (k + j + N) % N, y = UNDER - Math.max(0, Math.abs(j) * STEP - 6) * 0.09; if (Y[q] < y) Y[q] = y; } } } }
  const s0 = o.stops?.[0]; let k0 = 0; if (s0 && s0.x !== undefined) { let d = Infinity; for (let k = 0; k < N; k++) { const q = hyp(X[k] - s0.x * K, Z[k] - s0.z * K); if (q < d) { d = q; k0 = k; } } }
  for (const [a, b, y, soft] of o.flat ?? []) for (let k = 0; k < N; k++) { const f = ((k - k0 + N) % N) / N, e = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, w = Math.min(e((f - a) / soft + 1), e((b - f) / soft + 1)); Y[k] += (y - Y[k]) * w; }
  if (o.bump) for (const [a, m, b, up] of o.bump) { for (let k = 0; k < N; k++) { const f = ((k - k0 + N) % N) / N; if (f > a && f < b) { const t = f < m ? (f - a) / (m - a) : (b - f) / (b - m); Y[k] += up * t * t * (3 - 2 * t); } } }   /* hills of our own: from, top, to, how high */
  if (o.loop) return loopIn({ X, Y, Z, N }, o, k0);
  return { X, Y, Z, N, k0, ...measure(X, Y, Z, N) };
}
const measure = (X, Y, Z, N) => { let along = 0; const S = new Float64Array(N + 1); for (let k = 0; k < N; k++) { const q = (k + 1) % N; along += hyp(X[q] - X[k], Y[q] - Y[k], Z[q] - Z[k]); S[k + 1] = along; } return { S, len: along }; };
/** Puts a full circle into a straight piece of track. o.loop: [how far round from the platform, how wide the circle is, how far it steps aside]. T.loop: where it is, and which way it faces. */
function loopIn({ X, Y, Z, N }, o, home) {
  const [f, r, aside] = o.loop, k0 = (Math.round(f * N) + home) % N, a = (k0 + N - 6) % N, b = (k0 + 6) % N, h = Math.atan2(X[b] - X[a], Z[b] - Z[a]), s = Math.sin(h), c = Math.cos(h), n = Math.round((r * 5.6) / STEP), A = [[], [], []], far = 26; let loop;
  let k9 = home; for (let k = 0; k < N; k++) { if (k === home) k9 = A[0].length; let d = k - k0; if (d > N / 2) d -= N; if (d < -N / 2) d += N; const w = Math.abs(d) >= far ? 0 : 0.5 + 0.5 * Math.cos((d / far) * Math.PI), side = (d <= 0 ? -0.5 : 0.5) * aside * w; A[0].push(X[k] + c * side); A[1].push(Y[k]); A[2].push(Z[k] - s * side);
    if (k === k0) { const q0 = A[0].length; for (let j = 1; j < n; j++) { const u = j / n, t = u * Math.PI * 2, R = r * (1 - 0.16 * Math.cos(t)), e = (u - 0.5) * aside, go = Math.sin(t) * R * 0.86, up = r * (1 - Math.cos(t)); A[0].push(X[k] + s * go + c * e); A[1].push(Y[k] + up); A[2].push(Z[k] + c * go - s * e); } loop = [q0 - 1, A[0].length, h]; } }
  const [x, y, z] = A.map((L) => Float64Array.from(L)), T = { X: x, Y: y, Z: z, N: x.length, loop, k0: k9, ...measure(x, y, z, x.length) }; return T;
}
/** The nearest point of a track to a place: how far along it is. */
export function nearestOn(T, x, z) { let b = Infinity, s = 0; for (let k = 0; k < T.N; k++) { const d = hyp(T.X[k] - x, T.Z[k] - z); if (d < b) { b = d; s = T.S[k]; } } return { s, d: b }; }
const find = (A, v, n) => { let a = 0, b = n; while (b - a > 1) { const m = (a + b) >> 1; if (A[m] <= v) a = m; else b = m; } return a; };
/** Which step of the track is s metres along. */
export const indexAt = (T, s) => Math.min(T.N - 1, find(T.S, ((s % T.len) + T.len) % T.len, T.N));
/** The place at s metres along, in out: x, y, z, which way it faces and how steep it is. */
export function placeAt(T, s, out = {}) {
  s = ((s % T.len) + T.len) % T.len; const k = Math.min(T.N - 1, find(T.S, s, T.N)), q = (k + 1) % T.N, r = (q + 1) % T.N, t = (s - T.S[k]) / (T.S[k + 1] - T.S[k] || 1), l = (A, a, b) => A[a] + (A[b] - A[a]) * t;
  const dx = l(T.X, q, r) - l(T.X, k, q), dz = l(T.Z, q, r) - l(T.Z, k, q), dy = l(T.Y, q, r) - l(T.Y, k, q), flat = hyp(dx, dz) || 1e-6; out.x = l(T.X, k, q); out.y = l(T.Y, k, q); out.z = l(T.Z, k, q); out.psi = Math.atan2(dx, dz); out.pitch = Math.atan2(dy, flat); out.bank = T.B ? l(T.B, k, q) : 0; out.way = out.psi;
  if (T.loop && k >= T.loop[0] && k < T.loop[1]) { const h = T.loop[2], f = dx * Math.sin(h) + dz * Math.cos(h); out.way = h; out.psi = f < 0 ? h + Math.PI : h; out.pitch = Math.atan2(dy, Math.abs(f) || 1e-6); out.bank = f < 0 ? Math.PI : 0; }   /* upside down is facing the other way with your feet in the air */
  return out;
}
/** Builds a running track. o: as for lay, and { speed, lift, stops: [{ x, z, wait }], drop: true for a coaster that lives off its height, drag, least, most } */
export function makeTrack(raw, o) {
  const T = lay(raw, o), N = T.N, V = new Float64Array(N), G = 9.8 * K;
  for (const s of (T.stops = (o.stops ?? []).map((q) => ({ ...q, ...(q.f ? { s: T.S[(T.k0 + Math.round(q.f * N)) % N] } : nearestOn(T, q.x * K, q.z * K)), wait: q.wait ?? 8 })).sort((a, b) => a.s - b.s))) s.k = find(T.S, s.s, N);
  const hang = new Uint8Array(N), k00 = T.k0, launched = (k) => { const f = ((k - k00 + N) % N) / N; return f > o.launch[0] && f < o.launch[2]; };
  if (o.drop) { let e = (o.lift ?? 7) ** 2, k0 = T.k0; for (let i = 0; i < N * 2; i++) { const k = (k0 + i) % N, q = (k + 1) % N, dy = T.Y[q] - T.Y[k], ds = T.S[k + 1] - T.S[k]; e = e - 2 * G * dy - e * (o.drag ?? 0.0035) * ds; const up = dy > 0.05 * ds, low = up ? o.lift ?? 7 : o.least ?? 9; e = clamp(e, low * low, (o.most ?? 34) ** 2); hang[q] = up && e <= low * low * 1.02 ? 1 : 0; if (o.launch && launched(q)) { e = Math.max(e, o.launch[1] ** 2); hang[q] = 2; } V[q] = Math.sqrt(e); } } else V.fill(o.speed ?? 10);
  if (o.chain) { /* the long climbs are pulled up by a chain: slow and steady, tooth by tooth */ let run = 0; const Y9 = (i) => T.Y[(i + N * 2) % N]; for (let i = 0; i < N * 2; i++) { const k = i % N; if (hang[k] === 1) run++; else { if (run >= 14 && Y9(i - 1) - Y9(i - run) > (o.climb ?? 4)) for (let j = 1; j <= run; j++) { const q = (i - j + N * 2) % N; hang[q] = 3; V[q] = o.chain; } run = 0; } } } T.hang = hang;   /* 2: thrown forward, 3: on the chain */
  if (o.rush) for (let k = 0; k < N; k++) V[k] = clamp((o.speed ?? 10) - ((T.Y[(k + 3) % N] - T.Y[(k + N - 3) % N]) / (6 * STEP)) * o.rush, 4, 19);   /* water: slow up the hill, fast down it */
  if (o.dash) { const g = T.stops.find((q) => q.g === 9); for (let k = 0; k < N; k++) if (T.S[k] > g.s) V[k] = o.dash; }   /* the race begins at the lights */
  for (const s of T.stops) V[s.k] = 0.35; const acc = o.acc ?? (o.drop ? 9 : 3.2), slow = o.slow ?? (o.drop ? 11 : 3.2);
  for (let r = 0; r < 2; r++) { for (let i = 0; i < N * 2; i++) { const k = i % N, q = (k + 1) % N; V[q] = Math.min(V[q], Math.sqrt(V[k] ** 2 + 2 * (hang[q] === 2 ? o.launch[3] : acc) * STEP)); } for (let i = N * 2; i > 0; i--) { const k = i % N, q = (k + N - 1) % N; V[q] = Math.min(V[q], Math.sqrt(V[k] ** 2 + 2 * slow * STEP)); } }
  if (o.drop || o.lean) { const B = (T.B = new Float64Array(N)); for (let k = 0; k < N; k++) { if (T.loop && k > T.loop[0] - 5 && k < T.loop[1] + 5) continue; const a = (k + N - 3) % N, q = (k + 3) % N, turn = wrapAngle(Math.atan2(T.X[q] - T.X[k], T.Z[q] - T.Z[k]) - Math.atan2(T.X[k] - T.X[a], T.Z[k] - T.Z[a])); B[k] = clamp((turn / (3 * STEP)) * V[k] ** 2 * -0.045, -0.85, 0.85); } const C = B.slice(); for (let k = 0; k < N; k++) { let s = 0; for (let j = -5; j <= 5; j++) s += C[(k + j + N) % N]; B[k] = (s / 11) * (o.lean > 0 && o.lean !== true ? o.lean : 1); } }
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
