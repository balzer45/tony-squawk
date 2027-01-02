// Box arenas, shared by the gunfight and the brawl: sight lines, bullets, walls, floors and finding a way round.
// A box is { x, z, hx, hz, h, y }: centre, half sizes, top and underside (0 for anything that stands on the ground). s.hx and s.hz are the arena's own half sizes.
// A very big arena may bring s.grid (the boxes sorted into squares, so only the ones close by are looked at) and s.land(x, z), the height of its hills. Its y values are heights above the sea.
// Birds step up 0.7 m without jumping, so stairs are a row of boxes. s.tiers marks arenas with upper floors or deadly ground; there, ways round are worked out by walking them.
import { clamp } from '../core/math.js';

const hyp = Math.hypot, BODY = 0.75, STEP_UP = 0.7;
/** How much room a bird needs over its feet. */
export const HEADROOM = 3.3;
export const toBoxes = (list) => list.map(([x, z, hx, hz, h, kind, y = 0]) => ({ x, z, hx, hz, h, kind, y }));

// ---------- big arenas: which boxes are near
const CELL = 8, PAD = 1.3, NONE = [];
/** Sort boxes into squares. Each square lists every box that comes within PAD of it. */
export function sortOut(boxes, half) {
  const n = Math.ceil((half * 2) / CELL), cells = new Array(n * n), c = (v) => clamp(Math.floor((v + half) / CELL), 0, n - 1);
  boxes.forEach((k, i) => { k.n = i; for (let a = c(k.x - k.hx - PAD); a <= c(k.x + k.hx + PAD); a++) for (let b = c(k.z - k.hz - PAD); b <= c(k.z + k.hz + PAD); b++) (cells[a * n + b] ??= []).push(k); });
  return { n, half, cells };
}
/** The boxes that can matter to something standing at (x, z). */
export const around = (s, x, z) => { const G = s.grid; if (!G) return s.boxes; const a = Math.floor((x + G.half) / CELL), b = Math.floor((z + G.half) / CELL); return a < 0 || b < 0 || a >= G.n || b >= G.n ? NONE : G.cells[a * G.n + b] ?? NONE; };
/** Walk along a line square by square, nearest first. visit(boxes, how far the square reaches) returns true to stop. */
function march(G, x, z, dx, dz, max, visit) {
  let a = Math.floor((x + G.half) / CELL), b = Math.floor((z + G.half) / CELL); const sa = Math.sign(dx), sb = Math.sign(dz), ta = dx ? CELL / Math.abs(dx) : Infinity, tb = dz ? CELL / Math.abs(dz) : Infinity; let na = dx ? ((a + (sa > 0 ? 1 : 0)) * CELL - G.half - x) / dx : Infinity, nb = dz ? ((b + (sb > 0 ? 1 : 0)) * CELL - G.half - z) / dz : Infinity;
  for (let i = 0; i < 400; i++) { const end = Math.min(na, nb), list = a < 0 || b < 0 || a >= G.n || b >= G.n ? null : G.cells[a * G.n + b]; if (list && visit(list, end)) return; if (end >= max) return; if (na < nb) { a += sa; na += ta; } else { b += sb; nb += tb; } }
}
export const boxAt = (s, x, y, z, pad = 0) => around(s, x, z).some((k) => Math.abs(x - k.x) < k.hx + pad && Math.abs(z - k.z) < k.hz + pad && y < k.h && y + HEADROOM > (k.y || 0));

/** Where a line enters a box, as a share of its length, or Infinity. Two axes only: heights are the caller's business. */
function enter(k, ax, az, dx, dz, pad) {
  let t0 = 0, t1 = 1;
  for (const [o, d, c, h] of [[ax, dx, k.x, k.hx + pad], [az, dz, k.z, k.hz + pad]]) {
    if (Math.abs(d) < 1e-9) { if (Math.abs(o - c) >= h) return Infinity; continue; }
    let a = (c - h - o) / d, b = (c + h - o) / d; if (a > b) [a, b] = [b, a]; t0 = Math.max(t0, a); t1 = Math.min(t1, b); if (t0 >= t1) return Infinity;
  }
  return t0;
}
/** Can you see from a to b at height y? */
export function clear(s, ax, az, bx, bz, y = 2) {
  const dx = bx - ax, dz = bz - az, hit = (k) => k.h > y && (k.y || 0) < y && enter(k, ax, az, dx, dz, 0) < 1; if (!s.grid) return !s.boxes.some(hit);
  let shut = false; march(s.grid, ax, az, dx, dz, 1, (list) => (shut = list.some(hit))); return !shut;
}
/** Can a bird walk it in a straight line? */
export const walkable = (s, ax, az, bx, bz) => !s.boxes.some((k) => enter(k, ax, az, bx - ax, bz - az, BODY - 0.05) < 1);

/** Follow a ray to the first wall, box top or floor: { t, nx, ny, nz }. d must be a unit vector. */
export function cast(s, p, d, max = 90) {
  let t = max, n = [0, 0, 0]; const hit = (v, ...m) => { if (v > 1e-4 && v < t) { t = v; n = m; } };
  if (s.land) ground(s, p, d, max, hit); else if (d.y < 0) hit(-p.y / d.y, 0, 1, 0);
  if (d.x) hit((Math.sign(d.x) * s.hx - p.x) / d.x, -Math.sign(d.x), 0, 0); if (d.z) hit((Math.sign(d.z) * s.hz - p.z) / d.z, 0, 0, -Math.sign(d.z));
  const one = (k) => {
    for (const [o, v, c, h, ax] of [[p.x, d.x, k.x, k.hx, 0], [p.z, d.z, k.z, k.hz, 2]]) if (v) { const q = (c - Math.sign(v) * h - o) / v; if (q <= 0 || q >= t) continue; const y = p.y + d.y * q, w = ax ? p.x + d.x * q - k.x : p.z + d.z * q - k.z; if (y < k.h && y > (k.y || -9) && Math.abs(w) < (ax ? k.hx : k.hz)) hit(q, ax ? 0 : -Math.sign(v), 0, ax ? -Math.sign(v) : 0); }
    if (d.y < 0 && p.y > k.h) { const q = (k.h - p.y) / d.y; if (Math.abs(p.x + d.x * q - k.x) < k.hx && Math.abs(p.z + d.z * q - k.z) < k.hz) hit(q, 0, 1, 0); }
    if (d.y > 0 && k.y > 0 && p.y < k.y) { const q = (k.y - p.y) / d.y; if (Math.abs(p.x + d.x * q - k.x) < k.hx && Math.abs(p.z + d.z * q - k.z) < k.hz) hit(q, 0, -1, 0); }
  };
  if (s.grid) march(s.grid, p.x, p.z, d.x, d.z, t, (list, end) => { for (const k of list) one(k); return t <= end; }); else for (const k of s.boxes) one(k);
  return { t, nx: n[0], ny: n[1], nz: n[2] };
}
/** Where a ray meets the hills: stride along it, then close in. */
function ground(s, p, d, max, hit) {
  const over = (t) => p.y + d.y * t - s.land(p.x + d.x * t, p.z + d.z * t); let a = 0; const step = Math.min(3, Math.max(0.05, max)); if (over(0) < 0) return;
  for (let t = step; a < max; t += step) { if (t > max) t = max; if (over(t) < 0) { let b = t; for (let i = 0; i < 9; i++) { const m = (a + b) / 2; if (over(m) < 0) b = m; else a = m; } const x = p.x + d.x * a, z = p.z + d.z * a, nx = s.land(x - 0.5, z) - s.land(x + 0.5, z), nz = s.land(x, z - 0.5) - s.land(x, z + 0.5), l = hyp(nx, 1, nz); hit(Math.max(a, 2e-4), nx / l, 1 / l, nz / l); return; } a = t; }
}

export function floor(s, x, z, b) { let y = s.land ? s.land(x, z) : 0; for (const k of around(s, x, z)) if (Math.abs(x - k.x) < k.hx && Math.abs(z - k.z) < k.hz && b.y > k.h - STEP_UP) y = Math.max(y, k.h); return y; }
/** The patch of special ground under a bird's feet, if any: { x, z, hx, hz, kind }. */
export const zoneAt = (s, x, z, y = 0) => s.zones?.find((q) => y < 0.5 + (q.g ?? 0) && Math.abs(x - q.x) < q.hx && Math.abs(z - q.z) < q.hz);
/** Walk from a to b in a straight line, stairs, drops and low ceilings included. Does it get there? */
export function stroll(s, a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, n = Math.max(1, Math.ceil(hyp(dx, dz) / 0.4)), pad = BODY - 0.05; let y = a.y || 0;
  for (let i = 1; i <= n; i++) {
    const x = a.x + (dx * i) / n, z = a.z + (dz * i) / n; let top = 0;
    for (const k of s.boxes) if (y > k.h - STEP_UP && k.h > top && Math.abs(x - k.x) < k.hx && Math.abs(z - k.z) < k.hz) top = k.h;
    const feet = Math.max(y, top); for (const k of s.boxes) { if (feet > k.h - STEP_UP || feet + HEADROOM <= (k.y || 0)) continue; const ex = Math.abs(x - k.x) - k.hx, ez = Math.abs(z - k.z) - k.hz; if (ex < pad && ez < pad && hyp(Math.max(ex, 0), Math.max(ez, 0)) < pad) return false; }
    y = top; if (zoneAt(s, x, z, y)?.kind === 'lava') return false;
  }
  return b.y === undefined || Math.abs(y - b.y) < 1;
}
const go = (s, a, b) => (s.tiers ? stroll(s, a, b) : walkable(s, a.x, a.z, b.x, b.z));
export function walls(s, b) {
  b.x = clamp(b.x, 0.8 - s.hx, s.hx - 0.8); b.z = clamp(b.z, 0.8 - s.hz, s.hz - 0.8);
  for (const k of around(s, b.x, b.z)) {
    if (b.y > k.h - STEP_UP) continue; const up = k.y > 0 ? b.y + HEADROOM - k.y : 9; if (up <= 0) continue; const cx = clamp(b.x, k.x - k.hx, k.x + k.hx), cz = clamp(b.z, k.z - k.hz, k.z + k.hz), dx = b.x - cx, dz = b.z - cz, d = hyp(dx, dz); if (d >= BODY) continue;
    // A jump under a roof bumps the head on it. Only what comes from the side is pushed aside.
    if (b.y + 1 < k.y && (d <= 1e-5 || up < 0.4) && k.y - HEADROOM > floor(s, b.x, b.z, b) - 0.01) { b.y = k.y - HEADROOM; if (b.vy > 0) b.vy = 0; continue; }
    if (d > 1e-5) { b.x = cx + (dx / d) * BODY; b.z = cz + (dz / d) * BODY; continue; }
    const ox = k.hx - Math.abs(b.x - k.x), oz = k.hz - Math.abs(b.z - k.z); if (ox < oz) b.x = k.x + Math.sign(b.x - k.x || 1) * (k.hx + BODY); else b.z = k.z + Math.sign(b.z - k.z || 1) * (k.hz + BODY);
  }
  // A jump up a steep slope rises slower than the hill, and a wall can push a bird into one: back on top of it, or it falls through the island.
  if (s.land) { const y = s.land(b.x, b.z); if (b.y < y && (!b.grounded || b.y < y - 0.7)) b.y = y; }
}

/** Waypoints and the best next step between every pair of them. Worked out once per match. s.posts: extra ones, at the foot and head of stairs. */
export function mapOut(s, gap = 5) {
  const N = [], nx = Math.floor((s.hx - 1.5) / gap), nz = Math.floor((s.hz - 1.5) / gap), add = (x, z, y = 0, room = 1.6) => { if (!N.some((n) => Math.abs(n.y - y) < 1 && hyp(n.x - x, n.z - z) < room)) N.push({ x, z, y }); }, hot = (x, z) => zoneAt(s, x, z)?.kind === 'lava';
  for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) if (!boxAt(s, i * gap, 0.1, j * gap, 0.9) && !hot(i * gap, j * gap)) N.push({ x: i * gap, z: j * gap, y: 0 });
  for (const [x, z, y] of s.posts ?? []) if (!boxAt(s, x, y + 0.1, z, 0.6)) add(x, z, y, 0.8);
  if (s.tiers) for (const k of s.boxes) if (k.kind === 'deck') { const a = Math.max(1, Math.round(k.hx / 2.6)), c = Math.max(1, Math.round(k.hz / 2.6)); for (let i = 0; i < a; i++) for (let j = 0; j < c; j++) { const x = k.x + ((i + 0.5) / a - 0.5) * 2 * k.hx, z = k.z + ((j + 0.5) / c - 0.5) * 2 * k.hz; if (!boxAt(s, x, k.h + 0.1, z, 0.8)) add(x, z, k.h); } }
  for (const k of s.boxes) if (!(k.y > 0) && k.kind !== 'step') for (const a of [-1, 1]) for (const c of [-1, 1]) { const x = k.x + a * (k.hx + 1.3), z = k.z + c * (k.hz + 1.3); if (Math.abs(x) < s.hx - 1 && Math.abs(z) < s.hz - 1 && !boxAt(s, x, 0.1, z, 0.8) && !hot(x, z)) add(x, z); }
  const n = N.length, D = new Float32Array(n * n).fill(1e6); for (let i = 0; i < n; i++) { D[i * n + i] = 0; for (let j = i + 1; j < n; j++) { const d = hyp(N[i].x - N[j].x, N[i].z - N[j].z); if (d >= gap * 2.3) continue; if (go(s, N[i], N[j])) D[i * n + j] = d; if (s.tiers ? go(s, N[j], N[i]) : D[i * n + j] < 1e5) D[j * n + i] = d; } }
  for (let k = 0; k < n; k++) for (let i = 0; i < n; i++) { const a = D[i * n + k]; if (a > 1e5) continue; for (let j = 0; j < n; j++) { const d = a + D[k * n + j]; if (d < D[i * n + j]) D[i * n + j] = d; } }
  // Keep only the waypoints that reach the most others and can be reached back: a pocket nobody can walk into is no use as a place to go.
  const reach = N.map((_, i) => { let c = 0; for (let j = 0; j < n; j++) if (D[i * n + j] < 1e5 && D[j * n + i] < 1e5) c++; return c; }), most = Math.max(...reach), keep = N.map((_, i) => i).filter((i) => reach[i] === most), m = keep.length;
  s.nodes = keep.map((i) => N[i]); s.dist = new Float32Array(m * m); keep.forEach((i, a) => keep.forEach((j, b) => { s.dist[a * m + b] = D[i * n + j]; })); s.lost = n - m;
}
/** Closest waypoint, where one that cannot be walked to straight away counts as 30 m further. Nearest first, so hardly any walks have to be tried. */
const nearestNode = (s, p) => { const list = s.nodes.map((n, i) => [hyp(n.x - p.x, n.z - p.z) + 6 * Math.abs(n.y - (p.y || 0)), i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); let best = 0, bd = Infinity; for (const [d, i] of list) { if (d >= bd) break; const c = go(s, p, s.nodes[i]) ? d : d + 30; if (c < bd) { bd = c; best = i; } } return best; };
/** The next point to head for on the way from b to `to`. A bird sticks with a waypoint until it gets there, so it cannot dither between two. */
export function route(s, b, to) {
  const M = b.mind; if (go(s, b, to)) { M.way = null; return to; }
  const n = s.nodes.length, near = (p) => hyp(p.x - b.x, p.z - b.z), g = M.wayTo === to ? M.wayEnd : nearestNode(s, to);
  if (M.way && M.wayTo === to && near(M.way) > 0.6 && --M.wayFor > 0) return M.way;
  const pick = (test) => { let best = null, bd = Infinity; s.nodes.forEach((p, i) => { const d = near(p), c = d + s.dist[i * n + g]; if (c >= bd || d > 16 || d < 0.6 || !test(p)) return; bd = c; best = p; }); return best; };
  M.way = pick((p) => go(s, b, p)) ?? pick((p) => Math.abs(p.y - b.y) < 1) ?? to; M.wayTo = to; M.wayEnd = g; M.wayFor = 40; return M.way;
}
/** Unit vector for a yaw and a tilt. */
export const look = (yaw, tilt) => { const c = Math.cos(tilt); return { x: Math.sin(yaw) * c, y: Math.sin(tilt), z: Math.cos(yaw) * c }; };
