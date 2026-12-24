// Spreading the floor: which places a side takes round the ball, and how far friends keep from each other. No rendering.
import { FLOOR } from './hoops.js';

const hyp = Math.hypot, dist = (p, q) => hyp(p.x - q.x, p.z - q.z);
/** Places to be, metres out from the hoop and across: top, wings, corners, and one for a big bird beside the lane. */
export const WIDE = [[14.2, 0], [10.2, 10], [10.2, -10], [2.4, 13.8], [2.4, -13.8]], LOW = [[4.4, 6.2], [4.4, -6.2]];
export const at = (h, [out, z]) => ({ x: h.x - h.dx * out, z });
const big = (b) => b.S.dash + b.S.steady * 0.5 + b.S.jump, flat = (b, h) => hyp(h.x - b.x, h.z - b.z);
/** The place the bird with the ball fills by standing there, or -1 when it is on its way to the hoop or not up yet. */
export const seatOf = (H, h) => { const d = flat(H, h); if (d < 8 || d > 21) return -1; let n = 0, best = 99; WIDE.forEach((q, i) => { const e = dist(H, at(h, q)); if (e < best) { best = e; n = i; } }); return n; };
/** Hands out places: everybody as near as possible, nobody close to the ball or to a friend, and never all on one side. L: friends without the ball. out: metres further out. inside: a big bird stays beside the lane. Returns { id: [x, z] }. */
export function places(H, L, h, { inside = L.length > 3, out = 0 } = {}) {
  const to = {}, seat = seatOf(H, h), rest = [...L].sort((p, q) => p.id - q.id), fixed = [H], P = WIDE.map(([o, z]) => at(h, [o > 5 ? o + out : o, z]));
  if (inside && rest.length > 1) { const b = [...rest].sort((p, q) => big(q) - big(p) || p.id - q.id)[0], z = at(h, LOW[H.z > 0 ? 1 : 0]); rest.splice(rest.indexOf(b), 1); to[b.id] = [z.x, z.z]; fixed.push(z); }
  const free = P.map((p, i) => i).filter((i) => i !== seat), used = []; let best = null, low = Infinity;
  const crowd = (p, q) => Math.max(0, 10.5 - dist(p, q)) * 1.6, end = (cost) => { const Z = [...fixed, ...used.map((i) => P[i])].map((p) => (Math.abs(p.z) > 3 ? Math.sign(p.z) : 0)); const c = cost + (Z.length > 2 && (Z.every((v) => v >= 0) || Z.every((v) => v <= 0)) ? 14 : 0); if (c < low) { low = c; best = [...used]; } };
  const deal = (k, cost) => { if (cost >= low) return; if (k >= rest.length || k >= free.length) return end(cost); for (const i of free) { if (used.includes(i)) continue; const p = P[i], c = dist(rest[k], p) * 0.5 + [...fixed, ...used.map((j) => P[j])].reduce((n, q) => n + crowd(p, q), 0); used.push(i); deal(k + 1, cost + c); used.pop(); } }; deal(0, 0);
  best?.forEach((i, k) => { to[rest[k].id] = [P[i].x, P[i].z]; }); return to;
}
/** The emptiest place out wide, for a bird that comes back out after a cut. */
export function empty(b, L, h) { let to = null, most = -1; for (const q of WIDE) { const p = at(h, q), room = Math.min(...L.filter((m) => m !== b).map((m) => dist(m, p)), 14) - dist(b, p) * 0.15; if (room > most) { most = room; to = p; } } return to; }
/** Where everybody goes for a throw-in. I: { x, z, nx, nz } from the line. L: the birds of the computer on the court. player: somebody is there to fetch the ball already. In front of the hoop they stand as they would in a play, with one bird closer to the ball; further back one or two come for it and the others run ahead. */
export function throwPlaces(I, L, player, h) {
  const to = {}, bx = I.x + I.nx * 1.5, bz = I.z + I.nz * 1.5, rest = [...L].sort((p, q) => p.id - q.id), near = (x, z) => { if (!rest.length) return; const b = [...rest].sort((p, q) => hyp(p.x - x, p.z - z) - hyp(q.x - x, q.z - z) || p.id - q.id)[0]; rest.splice(rest.indexOf(b), 1); to[b.id] = [Math.max(2 - FLOOR.CX, Math.min(FLOOR.CX - 2, x)), z]; };
  if (I.x * h.dx > 3) {
    Object.assign(to, places({ id: -1, x: bx, z: bz }, rest, h)); if (player || !rest.length) return to; const b = [...rest].sort((p, q) => hyp(to[p.id][0] - bx, to[p.id][1] - bz) - hyp(to[q.id][0] - bx, to[q.id][1] - bz) || p.id - q.id)[0], [x, z] = to[b.id], d = hyp(x - bx, z - bz) || 1; if (d > 8) to[b.id] = [bx + ((x - bx) / d) * 8, bz + ((z - bz) / d) * 8]; return to;
  }
  const w = -Math.sign(I.z) || 1, ahead = Math.min(18, h.x * h.dx - I.x * h.dx - 12); if (!player) near(bx + h.dx * (I.nx ? 5.5 : 2), I.nx ? w * 4 : bz + I.nz * 6.5);
  near(bx + h.dx * (I.nx ? 11 : -6), I.nx ? -w * 9 : I.nz * 3); near(h.x - h.dx * 12, w * 11); near(bx + h.dx * ahead, -w * 13); for (const b of [...rest]) near(h.x - h.dx * 3, w * 12); return to;
}
const ROOM = 7.4;
/** Bends the way of a bird without the ball so that it keeps its distance from friends. w: where it wants to go, k: how much it cares. */
export function roomy(b, L, w, k = 1) {
  let x = 0, z = 0; const bx = b.x + b.vx * 0.2, bz = b.z + b.vz * 0.2; for (const q of L) { if (q === b || q.out) continue; const dx = bx - q.x - q.vx * 0.2, dz = bz - q.z - q.vz * 0.2, d = hyp(dx, dz) || 0.1; if (d > ROOM) continue; const f = (1 - d / ROOM) * 1.7; x += (dx / d) * f; z += (dz / d) * f; }
  if (!x && !z) return w; if (Math.abs(b.z) > FLOOR.CZ - 2.2 && z * b.z > 0) z = 0; const wx = w.wx + x * k, wz = w.wz + z * k, m = Math.max(1, hyp(wx, wz)); return { ...w, wx: wx / m, wz: wz / m };
}

// ---------- three in the key
/** The quickest way out of the lane for a bird whose side has the ball: to the nearer edge, round anybody who stands there. */
export function leave(s, b, h) {
  const side = Math.sign(b.z) || 1, wall = s.birds.find((q) => q !== b && !q.out && dist(q, b) < 2.6 && (q.z - b.z) * side > 0.3), dx = wall ? (b.x >= wall.x ? 1 : -1) : 0, deep = (h.x - b.x) * h.dx < 1.6 && dx === h.dx ? -h.dx : dx, z = side * 0.8, x = wall ? deep * 0.9 : 0, m = hyp(x, z); return { wx: x / m, wz: z / m };
}
// for the side without the ball
/** Is this defender in the lane with nobody within reach to guard? */
export const idle = (s, b, home) => Math.abs(b.z) < FLOOR.KEYW && (b.x - home.x) * -home.dx < FLOOR.KEYD && (b.x - home.x) * -home.dx > -2 && !s.birds.some((q) => q.team !== b.team && !q.out && dist(q, b) < 3);
/** Where such a defender goes before three seconds are up: to a bird close by, or a step outside the lane. */
export function stepOut(s, b, holder, home) { const near = s.birds.filter((q) => q.team !== b.team && !q.out).sort((p, q) => dist(p, b) - dist(q, b))[0]; if (near && dist(near, b) < 4) return { x: near.x + (home.x - near.x) * 0.2, z: near.z + (home.z - near.z) * 0.2 }; const m = s.birds[s.match?.[b.id]] ?? holder, side = Math.sign(m.z || b.z || holder.z) || 1, to = Math.abs(b.z) > 1.6 ? Math.sign(b.z) : side; return { x: b.x, z: to * (FLOOR.KEYW + 1.3) }; }
