// Where a pass should go and how to get it there. Every throw is aimed at the place the receiver is running to, and every way of throwing it is tried in the head first:
// who could get a wing on it, and where? A straight pass through a defender becomes a lob over the top or a bounce underneath. No rendering.
import { clamp } from '../core/math.js';
import { BALL, FLOOR, G as GB, RIM } from './hoops.js';

const hyp = Math.hypot, { CX, CZ } = FLOOR, LAG = 0.85;
/** How long each kind is in the air over a distance. */
export const TIMES = {
  oop: (d) => clamp(0.6 + d / 28, 0.75, 1.25), lob: (d) => clamp(0.6 + d / 22, 0.75, 1.7), skip: (d) => clamp(d / 27, 0.25, 1.25), bounce: (d) => clamp(d / 17, 0.3, 1.3), wrap: (d) => clamp(d / 21, 0.2, 0.9), hand: () => 0.16, chest: (d) => clamp(d / 22, 0.2, 1.35),
};
const timeOf = (kind, d) => (TIMES[kind] ?? TIMES.chest)(d);
/** What a bird is trying to do: a player's stick, or a rival's mind. */
const wish = (m) => (m.human >= 0 ? m.inp : m.mind?.inp) ?? {};
/** Where a bird will be in t seconds: the speed it has now runs over into the direction it is pushing. */
export function ahead(m, t, sure = 1) {
  const w = wish(m), top = 8.4 * m.S.speed * (1 + 0.36 * (m.zip ?? 0)), stop = m.screen || m.planted > 0, wx = stop ? 0 : (w.wx ?? 0) * top, wz = stop ? 0 : (w.wz ?? 0) * top, k = LAG * (1 - Math.exp(-t / LAG));
  return { x: clamp(m.x + (wx * t + (m.vx - wx) * k) * sure, -CX + 0.9, CX - 0.9), z: clamp(m.z + (wz * t + (m.vz - wz) * k) * sure, -CZ + 0.9, CZ - 0.9) };
}
/** The meeting point: far enough ahead that ball and bird get there together. */
export function meet(b, m, kind, sure = 1) { let p = m, T = timeOf(kind, hyp(m.x - b.x, m.z - b.z)); for (let i = 0; i < 3; i++) { p = ahead(m, T, sure); T = timeOf(kind, hyp(p.x - b.x, p.z - b.z)); } return { x: p.x, z: p.z, T }; }
const HAND = { bounce: 1.8, wrap: 1.8, skip: 3.6, lob: 3.8 }, CATCH = { lob: 3 };
export const handOf = (kind) => HAND[kind] ?? 2.4, catchOf = (kind) => CATCH[kind] ?? 2.3;
/** Height of a throw at time t. */
function heightAt(kind, from, to, T, t) {
  if (kind === 'bounce') { const t1 = T * 0.6, t2 = T - t1; if (t < t1) { const v = (BALL - from + 0.5 * GB * t1 * t1) / t1; return from + v * t - 0.5 * GB * t * t; } const v = (1.9 - BALL + 0.5 * GB * t2 * t2) / t2, q = t - t1; return BALL + v * q - 0.5 * GB * q * q; }
  const v = (to - from + 0.5 * GB * T * T) / T; return from + v * t - 0.5 * GB * t * t;
}
/** 0: nobody gets near it. 1: somebody is standing in the way. foes: the other side. */
export function risk(b, m, kind, foes, sure = 1, ox = 0, oz = 0) {
  const at = meet(b, m, kind, sure), T = at.T, x = at.x + ox, z = at.z + oz, from = b.y + handOf(kind), to = m.y + catchOf(kind); let worst = 0;
  for (const f of foes) { if (f.stun > 0 || f.out) continue; for (let i = 1; i <= 9; i++) {
    const u = i / 10, t = T * u, bx = b.x + (x - b.x) * u, bz = b.z + (z - b.z) * u, y = heightAt(kind, from, to, T, t), late = Math.max(0, t - 0.24), fx = f.x + f.vx * Math.min(t, 0.4), fz = f.z + f.vz * Math.min(t, 0.4), hop = late > 0.1 ? 0.9 : 0; if (y > f.y + 4 + hop) continue;
    const low = kind === 'bounce' || kind === 'wrap', reach = (low ? 0.55 : 0.8) * f.S.reach ** 0.5 + Math.min(2.4, late * 4.6), d = hyp(bx - fx, bz - fz); worst = Math.max(worst, clamp(1 - (d - reach) / 0.9, 0, 1) * (i > 8 ? 0.8 : 1));
  } } return worst;
}
const COST = { chest: 0, bounce: 0.1, lob: 0.2 };
/** The best way to reach one friend: { kind, risk }. A straight pass if the way is free, over the top or off the floor if it is not. */
export function wise(b, m, foes, sure = 1) {
  const d = hyp(m.x - b.x, m.z - b.z); let best = null; if (d < 2.3) return { kind: 'chest', risk: 0, cost: 0 }; for (const kind of ['chest', 'bounce', 'lob']) { if (kind === 'bounce' && d > 17) continue; if (kind === 'lob' && d < 4) continue; const r = risk(b, m, kind, foes, sure), cost = r + COST[kind]; if (!best || cost < best.cost - 1e-6) best = { kind, risk: r, cost }; if (kind === 'chest' && r < 0.12) break; } return best;
}
const STYLE = { chest: 0, bounce: 0.09, skip: 0.06, wrap: 0.1 };
/** The pass for one certain friend, never a lob: from the ways a flat, bounced, skipped or wrapped ball would go. iq 0 to 1, from passing and its badges: how well the bird reads who could get a wing on it, and where the friend is running. A good one also throws to the open side of the friend, away from whoever leans into the way: ox, oz in metres. */
export function pick(b, m, foes, iq, rng, hoop = null) {
  const d = hyp(m.x - b.x, m.z - b.z), lead = 0.55 + 0.45 * iq; if (d < 2.3) return { kind: 'chest', risk: 0, lead, ox: 0, oz: 0 }; const side = 1.9 * clamp((iq - 0.25) / 0.6, 0, 1), nx = -(m.z - b.z) / d, nz = (m.x - b.x) / d, tight = foes.some((f) => f.stun <= 0 && hyp(f.x - b.x, f.z - b.z) < 2 && (f.x - b.x) * (m.x - b.x) + (f.z - b.z) * (m.z - b.z) > 0), cut = hoop && hyp(m.vx, m.vz) > 3.5 && hyp(m.x - hoop.x, m.z - hoop.z) < 9; let best = null;
  for (const kind of ['chest', 'bounce', 'skip', 'wrap']) {
    if ((kind === 'bounce' && d > 15) || (kind === 'skip' && d < 12) || (kind === 'wrap' && (d > 9 || !tight))) continue; for (const k of side > 0.3 ? [0, 1, -1] : [0]) { const ox = nx * k * side, oz = nz * k * side, r = risk(b, m, kind, foes, lead, ox, oz), like = STYLE[kind] + (kind === 'skip' && d < 16 ? 0.1 : 0) + (kind === 'chest' && d > 18 ? 0.12 : 0) - (kind === 'bounce' && cut ? 0.14 * iq : 0), cost = r + like + (k ? 0.05 : 0) + rng.range(-1, 1) * (1 - iq); if (!best || cost < best.cost) best = { kind, risk: r, cost, lead, ox, oz }; }
  } return best;
}
/** Everybody a bird could throw to, the safest and best placed first. h: the hoop they attack. */
export function options(s, b, mates, foes, h) {
  return mates.filter((m) => m.stun <= 0 && !m.out).map((m) => { const w = wise(b, m, foes), f = foes.reduce((n, q) => (q.stun > 0 ? n : Math.min(n, hyp(q.x - m.x, q.z - m.z))), 9); return { m, ...w, room: f, v: Math.min(5, f) - hyp(m.x - h.x, m.z - h.z) * 0.12 - w.cost * 5 + (m.wants > 0 ? 1.5 : 0) + ((m.tend?.shot ?? 50) - 50) * 0.016 - Math.max(0, hyp(m.x - b.x, m.z - b.z) - 20) * (f > 4.9 ? 0.16 : 0.45) }; }).sort((p, q) => q.v - p.v || p.m.id - q.m.id);
}
/** Puts the ball in the air. e: how far off the mark, in metres each way. Returns how long it flies. */
export function launch(o, b, m, kind, { sure = 1, ex = 0, ez = 0, hoop = null, again = false } = {}) {
  const at = kind === 'oop' ? { x: hoop.x - hoop.dx * 1.2, z: hoop.z - hoop.dz * 1.2, T: TIMES.oop(hyp(m.x - b.x, m.z - b.z)) } : meet(again ? o : b, m, kind, sure), T = at.T, gx = at.x + ex, gz = at.z + ez, gy = kind === 'oop' ? RIM + 0.6 : m.y + catchOf(kind);
  Object.assign(o, { tx: gx, tz: gz, tt: T, bounce: 0 }); o.vx = (gx - o.x) / T; o.vz = (gz - o.z) / T; o.vy = (gy - o.y + 0.5 * GB * T * T) / T;
  if (kind === 'bounce') { const t1 = T * 0.6, t2 = T * 0.4; o.vy = (BALL - o.y + 0.5 * GB * t1 * t1) / t1; o.bounce = (1.9 - BALL + 0.5 * GB * t2 * t2) / t2; } return T;
}
/** Whoever the ball is meant for takes the last steps towards it by itself, unless it is pushing the other way. */
export function reachFor(s, dt) {
  const o = s.ball, m = o.mode === 'pass' && !o.lob && o.to >= 0 ? s.birds[o.to] : null, left = m ? o.tt - o.t : 0; if (!m || o.tt === undefined || left < 0.03 || left > 1.3 || m.stun > 0 || !m.grounded || m.grab > 0) return;
  const w = m.inp ?? {}, n = hyp(w.wx ?? 0, w.wz ?? 0), nx = (o.tx - m.x) / Math.max(left, 0.12), nz = (o.tz - m.z) / Math.max(left, 0.12), v = hyp(nx, nz); if (v < 0.6 || v > 13 || (n > 0.3 && (w.wx * nx + w.wz * nz) / (n * v) < 0.2)) return; const k = Math.min(1, 9 * dt); m.vx += (nx - m.vx) * k; m.vz += (nz - m.vz) * k;
}
