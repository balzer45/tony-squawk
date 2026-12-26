// The resort as numbers: its outlines, what is underfoot, what is in the way, and the tracks. No drawing, so the rules and the tests can use it too.
// The outlines come from OpenStreetMap, © OpenStreetMap contributors, under the Open Database License. tools/resort.mjs makes data/resort.json.
import { clamp } from '../core/math.js';

/** Game metres for one real metre. A flamingo is twice as tall as a person, so a little over life size feels like life size. */
export const K = 1.6;
const U = K / 10, hyp = Math.hypot;
const open = (p) => { const L = []; let x = 0, z = 0; for (let i = 0; i < p.length; i += 2) { x += p[i]; z += p[i + 1]; L.push([x * U, z * U]); } return L; };
export const inside = (L, x, z) => { let c = false; for (let i = 0, j = L.length - 1; i < L.length; j = i++) { const a = L[i], b = L[j]; if (a[1] > z !== b[1] > z && x < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c; };
export const areaOf = (L) => { let s = 0; for (let i = 0; i < L.length; i++) { const a = L[i], b = L[(i + 1) % L.length]; s += a[0] * b[1] - b[0] * a[1]; } return Math.abs(s / 2); };
export const middle = (L) => { const n = L.length; return L.reduce((a, p) => [a[0] + p[0] / n, a[1] + p[1] / n], [0, 0]); };

/** Ways the map data leaves out, in real metres: [width, x, z, x, z]. The two passages under the railroad beside the station, where everybody comes in. */
export const PASSAGES = [[8.4, -25.6, 268, -25.6, 224], [8.4, 34.4, 268, 34.4, 224]];
/** The court between the turnstiles and the railroad, paved like the street behind it. */
export const COURT = [24, -29, 269, 38, 269];
/** Lands where whatever has no ground of its own is paved. Behind the scenes of the two parks it is not. */
const BACKSTAGE = new Set(['park1', 'park2']), CURB = 0.3;
/** The order things lie on each other, lowest first. */
export const LAYERS = ['grass', 'wood', 'water', 'park', 'road', 'path', 'garden', 'sand', 'rock', 'basin', 'deck'];
const CODE = Object.fromEntries(LAYERS.map((k, i) => [k, i + 1])), SEA = CODE.water, POND = CODE.basin;
export const BOX = { x0: -1010 * K, x1: 400 * K, z0: -425 * K, z1: 960 * K }, CELL = 0.8;

/** Everything about the place. icons: houses the game builds by hand, so their plain boxes stay away: [x, z, r, open] in real metres. open: you can walk in, and the game says itself what is solid. Then what kind of rock hides it, and how high. */
export function makeMap(D, bare = []) {
  const M = { ground: {}, ways: {}, houses: [], walls: [], trees: [], lamps: [], benches: [], lands: [], tracks: {} }, name = (k) => (k === 'wood deck' ? 'deck' : k);
  for (const [k, L] of Object.entries(D.ground)) M.ground[name(k)] = L.map((S) => S.map(open));
  for (const [k, L] of Object.entries(D.ways)) M.ways[k] = L.map(([w, p]) => ({ w: w * U, L: open(p) }));
  for (const [w, a, b, c, d] of [COURT, ...PASSAGES]) M.ways.path.push({ w: w * K, L: [[a * K, b * K], [c * K, d * K]] });
  const stones = [];
  for (const [h, f, roof, from, ...S] of D.houses) { const L = S.map(open), c = middle(L[0]), mine = bare.find(([x, z, r]) => hyp(c[0] / K - x, c[1] / K - z) < r); if (mine?.[4]) { stones.push({ L: L[0], c, h: mine[5], look: mine[4] }); continue; } M.houses.push({ L, h: h * U, from: from * U, canopy: !!(f & 1), far: !!(f & 2), roof, c, a: areaOf(L[0]), icon: !!mine, open: !!mine?.[3] }); }
  for (const [k, L] of Object.entries(D.walls)) for (const [h, p] of L) M.walls.push({ kind: k, h: k === 'retaining_wall' ? 0.55 : clamp(h * U, 0.9, k === 'wall' ? 2.4 : 1.6), L: open(p) });
  if (bare.cuts) { /* no fence stands on a road or in a river */ const near = (x, z) => bare.cuts.some(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 < r * r), keep = []; for (const W of M.walls) { let run = []; const put = () => { if (run.length > 1) keep.push({ ...W, L: run }); run = []; }; if (!W.L.some(([x, z], i) => { const [a, b] = W.L[Math.max(0, i - 1)], n = Math.ceil(hyp(x - a, z - b) / 2) || 1; for (let q = 0; q <= n; q++) if (near(a + ((x - a) * q) / n, b + ((z - b) * q) / n)) return true; return false; })) { keep.push(W); continue; } W.L.forEach(([x, z], i) => { const [a, b] = W.L[Math.max(0, i - 1)], n = Math.ceil(hyp(x - a, z - b) / 1.5) || 1; for (let q = i ? 1 : n; q <= n; q++) { const X = a + ((x - a) * q) / n, Z = b + ((z - b) * q) / n; if (near(X, Z)) put(); else if (q === n || !run.length || near(a + ((x - a) * (q + 1)) / n, b + ((z - b) * (q + 1)) / n)) run.push([X, Z]); } }); put(); } M.walls = keep; }
  for (const [x, z, kind, h] of D.trees) M.trees.push([x * U, z * U, kind, h * U]);
  for (const k of ['lamps', 'benches']) for (const [x, z] of D[k] ?? []) M[k].push([x * U, z * U]);
  for (const [id, p] of D.lands) M.lands.push({ id, L: open(p) });
  for (const [id, t] of Object.entries(D.tracks)) M.tracks[id] = { loop: !!t.loop, P: open(t.p), lay: t.h.map((q) => q / 2), bridge: [...t.b].map(Number) };

  // Rocks: how high each one is, by where it lies. The red mountain, the grizzly's peak and the desert range tower; the rest are stones
  M.rocks = (M.ground.rock ?? []).filter((S) => areaOf(S[0]) > 5).map((S) => { const L = S[0], [x, z] = middle(L), X = x / K, Z = z / K, a = Math.sqrt(areaOf(L)), red = X > -170 && X < -55 && Z > -170 && Z < -40, bear = X > -210 && X < -40 && Z > 470 && Z < 600, wild = X > -80 && X < 160 && Z > 760 && Z < 910; return { L, c: [x, z], h: red ? clamp(a * 1.15, 6, 30) : bear ? clamp(a * 0.7, 2.5, 22) : wild ? clamp(a * 1.1, 9, 34) : clamp(a * 0.28, 0.8, 5), look: red ? 'red' : bear ? 'pine' : wild ? 'sand' : 'gray' }; }); M.rocks.push(...stones);
  // ---------- what is underfoot, in cells of half a metre
  const nx = Math.ceil((BOX.x1 - BOX.x0) / CELL), nz = Math.ceil((BOX.z1 - BOX.z0) / CELL), under = new Uint8Array(nx * nz), tall = new Uint8Array(nx * nz), cx = (x) => (x - BOX.x0) / CELL, cz = (z) => (z - BOX.z0) / CELL;
  /** Fills an outline with its holes, row by row. */
  const fill = (S, to, v) => { let a = Infinity, b = -Infinity; for (const [, z] of S[0]) { a = Math.min(a, z); b = Math.max(b, z); } for (let j = Math.max(0, Math.ceil(cz(a) - 0.5)); j <= Math.min(nz - 1, cz(b) - 0.5); j++) { const z = BOX.z0 + (j + 0.5) * CELL, X = []; for (const L of S) for (let i = 0, q = L.length - 1; i < L.length; q = i++) { const A = L[i], B = L[q]; if (A[1] > z !== B[1] > z) X.push(((B[0] - A[0]) * (z - A[1])) / (B[1] - A[1]) + A[0]); } X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) { const p = Math.max(0, Math.ceil(cx(X[i]) - 0.5)), q = Math.min(nx - 1, Math.floor(cx(X[i + 1]) - 0.5)); if (q >= p) to.fill(v, j * nx + p, j * nx + q + 1); } } };
  const quad = (a, b, w) => { const d = hyp(b[0] - a[0], b[1] - a[1]) || 1, x = ((b[1] - a[1]) / d) * w, z = (-(b[0] - a[0]) / d) * w, e = [((b[0] - a[0]) / d) * w * 0.7, ((b[1] - a[1]) / d) * w * 0.7]; return [[a[0] + x - e[0], a[1] + z - e[1]], [b[0] + x + e[0], b[1] + z + e[1]], [b[0] - x + e[0], b[1] - z + e[1]], [a[0] - x - e[0], a[1] - z - e[1]]]; };
  for (const k of LAYERS) { for (const S of M.ground[k] ?? []) fill(S, under, CODE[k]); for (const { w, L } of M.ways[k] ?? []) for (let i = 1; i < L.length; i++) fill([quad(L[i - 1], L[i], w / 2)], under, CODE[k]); }
  { const c = (x, z) => under[Math.floor(cz(z)) * nx + Math.floor(cx(x))], P = M.tracks.railroad?.P ?? []; M.over = []; /* where people walk across the railroad: there it runs high enough to pass under */ for (let i = 1; i <= P.length; i++) { const a = P[i - 1], b = P[i % P.length], n = Math.ceil(hyp(b[0] - a[0], b[1] - a[1])) || 1; for (let q = 0; q < n; q++) { const x = a[0] + ((b[0] - a[0]) * q) / n, z = a[1] + ((b[1] - a[1]) * q) / n, v = c(x, z); if (v === CODE.path || v === CODE.deck) M.over.push([x, z]); } } if (M.tracks.railroad) M.tracks.railroad.over = M.over; }
  { const whose = new Uint8Array(nx * nz); for (let i = M.lands.length - 1; i >= 0; i--) fill([M.lands[i].L], whose, BACKSTAGE.has(M.lands[i].id) ? 1 : 2); for (let i = 0; i < under.length; i++) if (!under[i] && whose[i] === 2) under[i] = CODE.path; }
  for (const H of M.houses) if (!H.canopy && !H.open && H.from < 3) fill(H.L, tall, clamp(Math.round(H.h * 4), 1, 255));
  const cell = (x, z) => { const i = Math.floor(cx(x)), j = Math.floor(cz(z)); return i < 0 || j < 0 || i >= nx || j >= nz ? -1 : j * nx + i; };
  Object.assign(M, { nx, nz, under, tall, code: (x, z) => { const c = cell(x, z); return c < 0 ? 0 : under[c]; }, wet: (x, z) => { const c = cell(x, z), u = c < 0 ? 0 : under[c]; return u === SEA || u === POND; }, high: (x, z) => { const c = cell(x, z); return c < 0 ? 0 : tall[c] / 4; } });

  /** Which land is that? */
  M.land = (x, z) => M.lands.find((l) => inside(l.L, x, z))?.id ?? null;
  { /* No fence runs across open paving, and round a flower bed there is a low curb instead */
    const paved = (x, z) => { const u = M.code(x, z); return u === CODE.path || u === CODE.deck || u === CODE.road; }, keep = [];
    for (const W of M.walls) { let run = [], was = null; const put = () => { if (run.length > 1 && was) keep.push({ ...W, ...was, L: run }); run = []; };
      for (let i = 1; i < W.L.length; i++) { const a = W.L[i - 1], b = W.L[i], len = hyp(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(len / 1.2)), ux = (b[0] - a[0]) / (len || 1), uz = (b[1] - a[1]) / (len || 1);
        for (let q = 0; q < n; q++) { const at = (t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], [x, z] = at((q + 0.5) / n), side = [1.4, -1.4].map((e) => [paved(x + uz * e, z - ux * e), M.code(x + uz * e, z - ux * e)]), land = M.land(x, z), both = land && side[0][0] && side[1][0], bed = land && (side[0][0] || side[1][0]) && side.some((s) => s[1] === CODE.garden), now = both ? null : W.kind === 'retaining_wall' ? { h: CURB } : bed && (W.kind === 'fence' || W.kind === 'handrail') ? { kind: 'retaining_wall', h: CURB } : { h: W.h };
          if (JSON.stringify(now) !== JSON.stringify(was)) { put(); was = now; } if (now) { if (!run.length) run.push(at(q / n)); if (q === n - 1 || run.length < 2) run.push(at((q + 1) / n)); else run[run.length - 1] = at((q + 1) / n); if (q === n - 1) run[run.length - 1] = b; } } }
      put(); }
    M.walls = keep;
    M.trees = M.trees.filter(([x, z]) => !M.land(x, z) || !paved(x, z) || [0, 1, 2, 3, 4, 5, 6, 7].some((i) => !paved(x + Math.sin(i * 0.785) * 2.6, z + Math.cos(i * 0.785) * 2.6)));   /* no tree in the middle of a path */
  }

  // ---------- what is in the way: every wall as a line, sorted into squares
  const SQ = 8, grid = new Map(), segs = [], key = (i, j) => i * 4096 + j;
  M.block = (a, b, h, low = false) => { const n = segs.length, len = hyp(b[0] - a[0], b[1] - a[1]); if (len < 0.05) return; segs.push([a[0], a[1], b[0], b[1], h, low]); const seen = new Set(); for (let d = 0; d <= len + 2; d += 2) { const t = Math.min(1, d / len), x = a[0] + (b[0] - a[0]) * t, z = a[1] + (b[1] - a[1]) * t; for (const ox of [-1.5, 1.5]) for (const oz of [-1.5, 1.5]) { const k = key(Math.floor((x + ox - BOX.x0) / SQ), Math.floor((z + oz - BOX.z0) / SQ)); if (seen.has(k)) continue; seen.add(k); let G = grid.get(k); if (!G) grid.set(k, (G = [])); G.push(n); } } };
  const round = (L, h) => { for (let i = 0; i < L.length; i++) M.block(L[i], L[(i + 1) % L.length], h); };
  M.round = round; M.segs = segs; M.solid = (L, h) => { fill([L], tall, clamp(Math.round(h * 4), 1, 255)); round(L, h); };
  for (const H of M.houses) if (!H.canopy && !H.open && H.from < 3) for (const L of H.L) round(L, H.h);
  for (const R of M.rocks) if (R.h > 0.7) { fill([R.L], tall, clamp(Math.round(R.h * 4), 1, 255)); round(R.L, R.h); }
  for (const W of M.walls) if (W.h > (W.kind === 'hedge' ? 0.35 : 0.6)) for (let i = 1; i < W.L.length; i++) M.block(W.L[i - 1], W.L[i], W.h, true);
  /** A post, a trunk or a pillar, put up once however often the place is drawn. */
  const posts = new Set(); M.post = (x, z, r, h = 9) => { const k = `${Math.round(x * 4)}/${Math.round(z * 4)}`; if (posts.has(k)) return; posts.add(k); round([[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]], h); };
  /** Keeps a round body out of the walls. Returns the top of a low fence it leans on, or 0. */
  M.push = (b, r, step) => { let low = 0; for (let k = 0; k < 2; k++) { const G = grid.get(key(Math.floor((b.x - BOX.x0) / SQ), Math.floor((b.z - BOX.z0) / SQ))); if (!G) break; for (const n of G) { const s = segs[n]; if (b.y + step > s[4]) continue; const dx = s[2] - s[0], dz = s[3] - s[1], t = clamp(((b.x - s[0]) * dx + (b.z - s[1]) * dz) / (dx * dx + dz * dz), 0, 1), px = b.x - s[0] - dx * t, pz = b.z - s[1] - dz * t, d = hyp(px, pz); if (d >= r) continue; const ux = d > 1e-4 ? px / d : -dz / hyp(dx, dz), uz = d > 1e-4 ? pz / d : dx / hyp(dx, dz); b.x = s[0] + dx * t + ux * r; b.z = s[1] + dz * t + uz * r; const into = b.vx * ux + b.vz * uz; if (s[5] && into < -2) low = Math.max(low, s[4]); if (into < 0 && !s[5]) { b.vx -= ux * into; b.vz -= uz * into; } } } return low; };
  return M;
}
