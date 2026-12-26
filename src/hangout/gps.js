// The way there: the city's streets as a net, the shortest road from here to a flag on the map, and a guide that follows you along it and says what comes next. No drawing, no sound.
//   A route: { pts: [[x, z]...], len, turns: [{ at, x, z, way: 'left' | 'right', street }], to: [x, z] }. at: metres from the start. to: the flag itself, which may stand off the street.
import { COLS, HALF, PITCH, ROWS, X0, Z0, deckUnder, sideStreet, streetName, upStreet } from './city.js';

const hyp = Math.hypot, COLSN = COLS + 1, id = (i, j) => (j - Z0) * COLSN + (i - X0), TURN = 26, BACK = 90;
const WAYS = [[0, 1], [1, 0], [0, -1], [-1, 0]];
/** Is there a street from crossing i, j in direction w? */
const open = (i, j, w) => (w === 0 ? upStreet(i, j) : w === 2 ? upStreet(i, j - 1) : w === 1 ? sideStreet(i, j) : sideStreet(i - 1, j)) && i + WAYS[w][0] >= X0 && i + WAYS[w][0] <= X0 + COLS && j + WAYS[w][1] >= Z0 && j + WAYS[w][1] <= Z0 + ROWS;
/** The nearest spot on any street: { x, z, i, j, w (0 up or 1 across, from crossing i, j), u (metres from it), d }. */
export function snap(x, z) {
  let best = null; for (let j = Z0; j <= Z0 + ROWS; j++) for (let i = X0; i <= X0 + COLS; i++) for (const w of [0, 1]) { if (!open(i, j, w)) continue; const ax = i * PITCH, az = j * PITCH, u = Math.max(0, Math.min(PITCH, w ? x - ax : z - az)), px = w ? ax + u : ax, pz = w ? az : az + u, d = hyp(x - px, z - pz); if (!best || d < best.d) best = { x: px, z: pz, i, j, w, u, d }; } return best;
}
/** Right-hand turn from heading a to heading b is positive. On this map right of north is west (minus x). */
const side = ([ax, az], [bx, bz]) => -az * bx + ax * bz;
/** from: { x, z, y, a: which way you are going, or undefined }. to: [x, z]. Turns cost a little, so it keeps to simple roads. */
export function route(from, to) {
  let start = from, first = []; const D = deckUnder(from.x, from.z, from.y ?? 0); if (D) { const on = D.x ? Math.sin(from.a ?? 0) : Math.cos(from.a ?? 0), u = on >= 0 ? D.b : D.a; first = [[from.x, from.z]]; start = D.x ? { x: u, z: D.at, a: from.a } : { x: D.at, z: u, a: from.a }; }   // up on the highway there is no way off before its end
  const S = snap(start.x, start.z), T = snap(...to), dir = start.a === undefined ? null : [Math.sin(start.a), Math.cos(start.a)]; if (!S || !T) return null;
  const cost = new Map(), came = new Map(), Q = [], push = (i, j, w, c, was) => { const k = id(i, j) * 4 + w; if (c < (cost.get(k) ?? 1e9)) { cost.set(k, c); came.set(k, was); Q.push([c, i, j, w]); } }, uturn = (w) => (dir && dir[0] * WAYS[w][0] + dir[1] * WAYS[w][1] < -0.4 ? BACK : 0);
  let best = null; const end = (c, k, straight) => { if (!best || c < best.c) best = { c, k, straight }; };
  if (S.i === T.i && S.j === T.j && S.w === T.w) end(Math.abs(S.u - T.u) + uturn(T.u >= S.u ? S.w : S.w + 2), null, true);
  push(S.i + WAYS[S.w][0], S.j + WAYS[S.w][1], S.w, PITCH - S.u + uturn(S.w), null); push(S.i, S.j, S.w + 2, S.u + uturn(S.w + 2), null);
  while (Q.length) {
    let q = 0; for (let k = 1; k < Q.length; k++) if (Q[k][0] < Q[q][0]) q = k; const [c, i, j, w] = Q.splice(q, 1)[0], k = id(i, j) * 4 + w; if (c > cost.get(k)) continue; if (best && c > best.c) break;
    if (i === T.i && j === T.j) end(c + T.u + (w === T.w ? 0 : w === T.w + 2 ? 400 : TURN), k); if (i === T.i + WAYS[T.w][0] && j === T.j + WAYS[T.w][1]) end(c + PITCH - T.u + (w === T.w + 2 ? 0 : w === T.w ? 400 : TURN), k);
    for (let n = 0; n < 4; n++) if (n !== (w + 2) % 4 && open(i, j, n)) push(i + WAYS[n][0], j + WAYS[n][1], n, c + PITCH + (n === w ? 0 : TURN), k);
  }
  if (!best) return null; const cross = []; for (let k = best.k; k !== null && k !== undefined; k = came.get(k)) { const n = Math.floor(k / 4); cross.unshift([((n % COLSN) + X0) * PITCH, (Math.floor(n / COLSN) + Z0) * PITCH]); }
  const all = [...first, [S.x, S.z], ...cross, [T.x, T.z]], pts = []; for (const p of all) { const q = pts.at(-1); if (q && hyp(p[0] - q[0], p[1] - q[1]) < 0.5) continue; const o = pts.at(-2); if (o && Math.abs((q[0] - o[0]) * (p[1] - q[1]) - (q[1] - o[1]) * (p[0] - q[0])) < 1e-6 && (q[0] - o[0]) * (p[0] - q[0]) + (q[1] - o[1]) * (p[1] - q[1]) > 0) pts[pts.length - 1] = p; else pts.push(p); }
  const turns = []; let len = 0; for (let k = 1; k < pts.length; k++) { const [a, b, c] = [pts[k - 1], pts[k], pts[k + 1]], l = hyp(b[0] - a[0], b[1] - a[1]); len += l; if (!c) continue; const h = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], m = hyp(c[0] - b[0], c[1] - b[1]), n = [(c[0] - b[0]) / m, (c[1] - b[1]) / m], s = side(h, n); if (Math.abs(s) > 0.5) turns.push({ at: len, x: b[0], z: b[1], way: s > 0 ? 'right' : 'left', street: streetName(b[0] + n[0] * 20, b[1] + n[1] * 20) }); }
  return { pts, len, turns, to: [...to] };
}
/** Where on a route x, z is: { at, d }, looking only from a little behind `from` on, so a road that crosses itself does not confuse it. */
export function along(R, x, z, from = 0) {
  let at = 0, best = { at: from, d: 1e9 }; for (let k = 1; k < R.pts.length; k++) { const [ax, az] = R.pts[k - 1], [bx, bz] = R.pts[k], l = hyp(bx - ax, bz - az), u = Math.max(0, Math.min(l, ((x - ax) * (bx - ax) + (z - az) * (bz - az)) / l)), d = hyp(x - ax - ((bx - ax) * u) / l, z - az - ((bz - az) * u) / l), s = at + u; at += l; if (s < from - 30) continue; if (d < best.d - 0.01) best = { at: s, d }; } return best;
}
/** What is left of it, for drawing: from where you are to the end. */
export const rest = (R, at) => { let s = 0; const out = []; for (let k = 1; k < R.pts.length; k++) { const [ax, az] = R.pts[k - 1], [bx, bz] = R.pts[k], l = hyp(bx - ax, bz - az); if (s + l > at) { if (!out.length) { const u = Math.max(0, at - s) / l; out.push([ax + (bx - ax) * u, az + (bz - az) * u]); } out.push([bx, bz]); } s += l; } return out; };

const NEAR = 13, OFF = HALF + 11, WAIT = 1.1;
/** Follows one bird to one flag. step() returns what is worth saying: [what, extra] or null. */
export class Guide {
  constructor(to, name = null) { this.to = to; this.name = name; this.R = null; this.at = 0; this.off = 0; this.said = new Set(); this.t = 0; this.redo = -99; this.foot = false; }
  plan(b) { this.R = route({ x: b.x, z: b.z, y: b.y, a: b.speed > 3 ? Math.atan2(b.vx, b.vz) : undefined }, this.to); this.at = 0; this.off = 0; this.said.clear(); this.foot = false; }
  /** The next turn, and how far off it is. */
  get next() { const T = this.R?.turns.find((q) => q.at > this.at + 2); return T ? { ...T, far: T.at - this.at } : null; }
  get left() { return this.R ? this.R.len - this.at : 0; }
  step(b, dt) {
    this.t += dt; const far = hyp(b.x - this.to[0], b.z - this.to[1]); if (far < NEAR) { this.done = true; return ['there']; }
    if (!this.R) { this.plan(b); if (!this.R) return null; const [p, q] = this.R.pts, back = b.speed > 6 && q && (q[0] - p[0]) * b.vx + (q[1] - p[1]) * b.vz < 0; return [back ? 'back' : 'start']; }
    const L = along(this.R, b.x, b.z, this.at); if (L.d < OFF) { this.at = L.at; this.off = 0; } else if ((this.off += dt) > WAIT && !this.foot) { const talk = this.t - this.redo > 9; this.redo = this.t; this.plan(b); return talk ? ['again'] : null; }
    if (this.left < 16 && !this.foot) { this.foot = true; if (far > 24) { const [p, q] = this.R.pts.slice(-2), h = [q[0] - p[0], q[1] - p[1]], l = hyp(...h) || 1, s = side([h[0] / l, h[1] / l], [this.to[0] - q[0], this.to[1] - q[1]]); return ['foot', s > 0 ? 'right' : 'left']; } }
    const T = this.next; if (!T) return null; const early = Math.max(34, Math.min(170, b.speed * 4.2)), k = T.at.toFixed(0);
    if (T.far < early && !this.said.has(k)) { this.said.add(k); this.when = this.t; return T.far < Math.max(16, b.speed * 1.1) ? ['now', T.way] : ['turn', T.way, T.street]; }
    if (T.far < Math.max(12, b.speed * 0.9) && this.said.has(k) && !this.said.has(`${k}!`)) { this.said.add(`${k}!`); if (this.t - this.when > 3.5) return ['now', T.way]; }
    return null;
  }
}
