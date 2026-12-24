// Ways to defend: six kinds of man to man, where everybody has a bird of their own, and five zones, where everybody has a part of the floor. No rendering.
// In a zone the match-ups are written anew all the time: whoever stands in your part is yours, and the one closest to the ball takes the ball.
import { clamp } from '../core/math.js';
import { FLOOR } from './hoops.js';

const { HX, CX, CZ, ARC } = FLOOR, hyp = Math.hypot;
/** The numbers are what coaching systems and saved plans use, so they never move. */
export const DEFENCE = ['Man to man', 'Two-three zone', 'Full-court press', 'Pack the paint', 'Guard the arc', 'Switch everything', 'Deny the pass', 'Three-two zone', 'One-three-one zone', 'Box and one', 'One-two-two zone'];
export const MAN = [0, 5, 6, 3, 4, 2], ZONES = [1, 7, 8, 9, 10];
/** Metres out from the hoop and across, small birds first, for five, four and three on the court. A box and one has one place less: its first bird follows the best scorer. */
const PLACES = {
  1: { 5: [[12.4, 5.4], [12.4, -5.4], [4.8, 9.6], [4.8, -9.6], [3.6, 0]], 4: [[11.4, 5], [11.4, -5], [4, 5], [4, -5]], 3: [[11, 5], [11, -5], [3.6, 0]] },
  7: { 5: [[13.4, 0], [10.6, 9], [10.6, -9], [4, 5.2], [4, -5.2]], 4: [[13, 0], [9, 8], [9, -8], [3.6, 0]], 3: [[12.4, 0], [6.6, 6.6], [6.6, -6.6]] },
  8: { 5: [[14.4, 0], [9.2, 9.6], [9.2, -9.6], [8, 0], [2.8, 0]] }, 9: { 5: [[10.6, 5], [10.6, -5], [3.8, 5], [3.8, -5]] }, 10: { 5: [[14.4, 0], [11, 7.6], [11, -7.6], [4.2, 6], [4.2, -6]] },
};
/** The sets a side of this size can play, in the order the list shows them. */
export const setsFor = (n) => [...MAN, ...ZONES.filter((k) => PLACES[k][Math.min(5, n)])];
export const isZone = (s, t) => { const n = s.deal.size; return !!PLACES[s.coach[t].def]?.[Math.min(5, n)]; };
const homeOf = (t) => ({ x: t ? HX : -HX, z: 0, dx: t ? 1 : -1 }), big = (b) => b.S.dash + b.S.steady * 0.5 + b.S.jump;

/** Who stands where in a zone now, and whom that leaves them. Sets s.match for the side without the ball. Returns false when nobody plays zone. */
export function zoneStep(s, t) {
  const C = s.coach[t], o = s.ball, H = o.by >= 0 ? s.birds[o.by] : null; if (!isZone(s, t) || s.side !== 1 - t || s.inb || s.free || s.tip) return false; const home = homeOf(t); if (!H || H.team === t) return !!C.zone; if (hyp(H.x - home.x, H.z) > 26) { C.zone = null; return false; }
  const D = s.birds.filter((b) => b.team === t && !b.out).sort((p, q) => big(p) - big(q) || p.id - q.id), A = s.birds.filter((b) => b.team !== t && !b.out), Z = PLACES[C.def][Math.min(5, s.deal.size)], M = (s.match ??= {}), at = {}; let L = D;
  if (C.def === 9) { const star = [...A].sort((p, q) => q.pts - p.pts || q.ovr - p.ovr || p.id - q.id)[0], one = [...D].sort((p, q) => q.S.brake + q.S.speed - p.S.brake - p.S.speed || p.id - q.id)[0]; L = D.filter((b) => b !== one); M[one.id] = star.id; C.one = one.id; } else C.one = -1;
  // the whole zone leans towards the ball
  L.forEach((b, i) => { const [out, z] = Z[i % Z.length]; at[b.id] = [home.x - home.dx * out, z + (H.z - z) * 0.2]; });
  const chased = C.one >= 0 && M[C.one] === H.id, dh = hyp(H.x - home.x, H.z), on = chased || dh > ARC + 5 ? null : L.filter((b) => b.stun <= 0).map((b) => ({ b, d: hyp(at[b.id][0] - H.x, at[b.id][1] - H.z) + hyp(b.x - H.x, b.z - H.z) * 0.5 - (C.zone?.on === b.id ? 1.4 : 0) })).sort((p, q) => p.d - q.d || p.b.id - q.b.id), first = on?.[0]?.b.id ?? -1;
  for (const b of L) { const [x, z] = at[b.id], near = A.filter((q) => q !== H && !(C.one >= 0 && M[C.one] === q.id)).sort((p, q) => hyp(p.x - x, p.z - z) - hyp(q.x - x, q.z - z))[0]; M[b.id] = b.id === first || !near ? H.id : near.id; }
  C.zone = { at, on: first, help: dh < 9 ? on?.[1]?.b.id ?? -1 : -1 }; return true;
}
/** A zone defender's place, like shell gives it. Null for whoever has a bird of their own, or when no zone is up. */
export function zonePlace(s, b, holder, home) {
  const C = s.coach[b.team], Z = C.zone, P = Z?.at[b.id]; if (!P || !isZone(s, b.team) || s.inb) return null; const dh = hyp(holder.x - home.x, holder.z) || 1, ux = (home.x - holder.x) / dh, uz = (home.z - holder.z) / dh;
  if (Z.on === b.id) { const g = dh > ARC + 1 ? 2.3 : 1.8; return { m: holder, x: holder.x + holder.vx * 0.2 + ux * g, z: holder.z + holder.vz * 0.2 + uz * g, on: true }; } if (Z.help === b.id) { const g = Math.min(3, dh * 0.5); return { m: holder, x: holder.x + ux * g, z: holder.z + uz * g }; }
  const m = s.birds[s.match[b.id]] ?? holder; let [x, z] = P; if (hyp(m.x - x, m.z - z) < 7) { x += (m.x + (home.x - m.x) * 0.14 - x) * 0.55; z += (m.z + (home.z - m.z) * 0.14 - z) * 0.55; } return { m, x: clamp(x, -CX + 1, CX - 1), z: clamp(z, -CZ + 1, CZ - 1) };
}
/** Switch everything: whenever two attackers cross, the defenders simply keep the nearer one. */
export function swapAll(s, t) {
  const M = s.match; if (!M || s.coach[t].def !== 5 || s.side !== 1 - t || s.inb) return; const D = s.birds.filter((b) => b.team === t && b.stun <= 0), d = (b, id) => hyp(s.birds[id].x - b.x, s.birds[id].z - b.z);
  for (const p of D) for (const q of D) { if (p.id >= q.id) continue; const a = M[p.id], c = M[q.id]; if (!(a >= 0) || !(c >= 0) || a === c) continue; if (d(p, a) + d(q, c) > d(p, c) + d(q, a) + 2.4) { M[p.id] = c; M[q.id] = a; } }
}
/** What a rival coach asks for next: man to man most of the time, a zone about one time in seven. They stay with something for a few trips, and answer what hurts them: threes, or one bird who scores everything. */
export function pickDefence(s, t, own) {
  const A = s.birds.filter((b) => b.team !== t), n = s.deal.size, sum = (k) => A.reduce((a, b) => a + b[k], 0), rain = sum('tpm') > 3 && sum('tpm') > sum('tpa') * 0.4, pts = sum('pts'), star = pts > 14 && Math.max(...A.map((b) => b.pts)) > pts * 0.45, W = { 0: 5, 5: 1.5, 6: 1.4, 3: 1.4, 4: 1.2, 2: 0.4, 1: 0.7, 7: 0.5, 8: 0.25, 9: 0.2, 10: 0.25 };
  if (own) W[own] = (W[own] ?? 1) + 5; if (rain) for (const k of [4, 6, 7, 10]) W[k] *= 2.4; if (star) W[9] *= 5; const L = setsFor(n); let r = s.rng.next() * L.reduce((a, k) => a + W[k], 0); for (const k of L) if ((r -= W[k]) <= 0) return k; return 0;
}
