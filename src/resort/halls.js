// The rides indoors as numbers: a hall of rooms for each, the track that winds through them, what can be shot at, and the fronts you walk up to. No drawing, so the rules and the tests can use it too.
// A hall is a row of rooms side by side with a passage along the front. You start in the passage, go up the first room, down the second, up the third, and come home out of the last.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
const { sin, cos, PI, min, max, floor, abs } = Math;
export const PASSAGE = 16, TURN = 8;
/** How far the track swings to the side, v metres into a room. */
export const laneOf = (H, i, v) => H.wild * sin((v / H.long) * PI * 3 + i * 1.7) * clamp((min(v, H.long - v) - TURN) / 12, 0, 1);
/** A place in room i: u metres to the side of the track (positive is towards the next room in even rooms), v metres in the way you travel. */
export const spot = (H, i, u, v) => { const d = i % 2 ? -1 : 1, q = laneOf(H, i, v) + u; return [H.at[0] + i * H.wide + d * q, H.at[1] + (d > 0 ? v : H.long - v), d]; };
export const roomOf = (H, x, z) => (z < H.at[1] ? -1 : clamp(Math.round((x - H.at[0]) / H.wide), 0, H.rooms - 1));
/** The track of a hall, in game metres, with its heights and its platform. */
export function hallTrack(R) {
  const H = R.hall, n = H.rooms, P = [], mid = H.at[0] + ((n - 1) / 2) * H.wide, z0 = H.at[1], back = z0 - PASSAGE / 2, base = R.boat ? -0.3 : 0.3, info = [];
  const line = (x0, a, x1, b, i, v0, v1) => { const k = Math.max(1, Math.round(Math.hypot(x1 - x0, b - a) / 1.5)); for (let q = 0; q < k; q++) { P.push([x0 + ((x1 - x0) * q) / k, a + ((b - a) * q) / k]); info.push([i, v0 + ((v1 - v0) * q) / k]); } };
  line(mid, back, H.at[0], back, -1, 0, 0); line(H.at[0], back, H.at[0], z0 + TURN, 0, -8, TURN);
  for (let i = 0; i < n; i++) { for (let v = TURN; v < H.long - TURN; v += 1.5) { const [x, z] = spot(H, i, 0, v); P.push([x, z]); info.push([i, v]); } if (i < n - 1) { const [x, z] = spot(H, i, 0, H.long - TURN); line(x, z, x + H.wide, z, i, H.long - TURN, H.long); } }
  const [x, z] = spot(H, n - 1, 0, H.long - TURN); line(x, z, x, back, n, 0, 0); line(x, back, mid, back, n, 0, 0);
  const ease = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, L = H.long, all = n * L, y = (f) => { const [i, v] = info[min(info.length - 1, floor(f * info.length))]; if (i < 0 || i >= n) return base; const far = i * L + v;
    if (H.fly) return base + H.high * 0.4 * ease(2, 30, far) * (1 - ease(all - 32, all - 4, far)) * (0.8 + 0.28 * sin(far / 17));
    if (H.drop && !i) return base + 5.4 * ease(L * 0.36, L * 0.74, v) * (1 - ease(L * 0.8, L * 0.98, v));   /* up one waterfall and down the next */
    if (H.plunge) return i < 4 ? base : i === 4 ? base + 23 * clamp((v - 8) / (L - 14), 0, 1) : base + 23 * (1 - ease(3, 31, v)); return base; };
  return { raw: { loop: true, P, lay: P.map(() => 0) }, y, stop: [mid, back] };
}
/** What can be shot at in a ride with blasters: places in game metres, how big, what it is worth, and which room it is in. */
export function targetsOf(R) {
  if (R.targets) return R.targets; const H = R.hall, rng = makeRng(`TARGETS ${R.id}`), L = [], big = H.wide / 28; for (let i = 0; i < H.rooms; i++) { const n = 16; for (let k = 0; k < n; k++) { const s = k % 2 ? 1 : -1, v = 11 + ((k + 0.5) / n) * (H.long - 22), small = k % 5 === 3, u = s * rng.range(5.2, 8.6) * big, y = H.fly ? H.high * 0.4 + rng.range(-7, 9) : rng.range(1.6, 7.2), [x, z, d] = spot(H, i, u, v); L.push({ i, x, y, z, r: (small ? 0.6 : 1.05) * big, worth: small ? 500 : 100, ry: (d > 0 ? 0 : PI) - (s * PI) / 2, kind: (k * 3 + i) % 4 }); } } return (R.targets = L);
}
/** Which target a shot from x, y, z hits, looking along yaw and pitch: its number, or -1. */
export function aimAt(R, x, y, z, yaw, pitch, ok) {
  const H = R.hall, i = roomOf(H, x, z), far = max(34, H.long * 0.6), dx = sin(yaw) * cos(pitch), dy = sin(pitch), dz = cos(yaw) * cos(pitch); let best = -1, bd = 1; targetsOf(R).forEach((t, n) => { if (t.i !== i || !ok(n)) return; const a = t.x - x, b = t.y - y, c = t.z - z, along = a * dx + b * dy + c * dz; if (along < 2 || along > far) return; const off = Math.sqrt(max(0, a * a + b * b + c * c - along * along)) / (t.r * 1.5 + along * 0.035); if (off < bd) { bd = off; best = n; } }); return best;
}
/** The fronts of the rides indoors are solid: fifteen metres wide and two deep, with you in front of them. */
export function fronts(M, rides, K) { if (M.fronted) return; M.fronted = true; for (const R of rides) if (R.front) { const [X, Z, a] = R.front, s = sin(a), c = cos(a), at = (u, v) => [X * K + u * c + v * s, Z * K - u * s + v * c]; M.solid([at(-7.6, -1.6), at(7.6, -1.6), at(7.6, 0.7), at(-7.6, 0.7)], 9); } }
void abs;
