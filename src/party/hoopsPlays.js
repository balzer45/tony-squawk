// The half-court game: where a side lines up, the plays it runs from there, and how the other side gets set against them. No rendering.
// Every play is a table. Places are metres out from the hoop and across the court; the whole picture is mirrored to either side.
import { zonePlace } from './hoopsZone.js';
import { coverPick } from './hoopsScreen.js';
import { clamp } from '../core/math.js';
import { FLOOR, note } from './hoops.js';
import { likes } from './hoopsSliders.js';
import { legs } from './sportRotation.js';

const { HX, CX, CZ, ARC } = FLOOR, hyp = Math.hypot;
const mates = (s, b) => s.birds.filter((q) => q.team === b.team && q !== b), foes = (s, b) => s.birds.filter((q) => q.team !== b.team), flat = (b, h) => hyp(h.x - b.x, h.z - b.z);
const hoopOf = (team) => ({ x: team ? -HX : HX, z: 0, dx: team ? -1 : 1 });
/** Run to a place and arrive there: a bird on the move is steered from where it is about to be, not from where it is. slow: how far off it starts to ease up. */
export const go = (b, x, z, slow = 0, k = 1) => { const dx = x - b.x - b.vx * (slow ? 0.3 : 0.1), dz = z - b.z - b.vz * (slow ? 0.3 : 0.1), d = hyp(dx, dz) || 1, m = k * (slow ? Math.min(1, d / slow) : 1); return { wx: (dx / d) * m, wz: (dz / d) * m }; };
/** How close anybody of the other side stands to the way of a pass. */
export const lane = (b, m, list) => { const dx = m.x - b.x, dz = m.z - b.z, L = dx * dx + dz * dz || 1; let near = 9; for (const f of list) { const u = clamp(((f.x - b.x) * dx + (f.z - b.z) * dz) / L, 0, 1); if (u > 0.05) near = Math.min(near, hyp(b.x + dx * u - f.x, b.z + dz * u - f.z)); } return near; };

// ---------- the playbook
/** 1 brings the ball up, 2 and 3 shoot, 4 and 5 are big. cast: who matters most, for sides with fewer birds. form: where everybody starts.
 *  run: what each does once the play is on, as [seconds, out, across, job]. A job lasts until the next line: screen (stand in the way of 1's defender if there is no place), hold (stand as a wall), want, up (wants a lob).
 *  ball: what whoever has the ball does, as [from, until, who, what, …]: use (dribble off the screen to a place), to (dribble to a place), pass (to that part, once it is worth it), size (rock the defender), post, attack. */
export const SETS = {
  horns: { name: 'Horns', cast: [4, 5, 2, 3], form: { 1: [14.4, 0], 2: [2.2, 11], 3: [2.2, -11], 4: [8.8, 3.8], 5: [8.8, -3.8] }, long: 4.4, run: { 4: [[0, 0, 0, 'screen'], [1.7, 1.8, -1.4, 'want']], 5: [[0, 8.8, -3.8], [1.2, 11.4, -5.6, 'want']] }, ball: [[0, 0.9, 1, 'wait'], [0.9, 2.4, 1, 'use', 7, 4.4], [1.6, 3.4, 1, 'pass', 4], [2, 4.4, 1, 'pass', 5]] },
  pick: { name: 'High pick and roll', cast: [5, 2, 3, 4], form: { 1: [14.6, 0], 2: [7.6, 10.8], 3: [7.6, -10.8], 4: [1.4, -9.4], 5: [8.4, 2.4] }, long: 4.2, run: { 5: [[0, 0, 0, 'screen'], [1.8, 1.6, -0.8, 'want']], 2: [[1.6, 3.4, 11]], 3: [[1.6, 9.4, -8.4, 'want']] }, ball: [[0, 1, 1, 'wait'], [1, 2.6, 1, 'use', 6.4, 4.2], [1.8, 3.6, 1, 'pass', 5], [2.2, 4.2, 1, 'pass', 3]] },
  stagger: { name: 'Stagger', cast: [2, 4, 5, 3], form: { 1: [13.6, 0], 2: [1.6, -5.4], 3: [8, -11], 4: [4.4, 5.6], 5: [7.4, 7.6] }, long: 4.6, run: { 2: [[0, 2.2, 2.6], [0.9, 5.4, 8.6], [1.7, 9.2, 10.4, 'want']], 4: [[0, 4.4, 5.6, 'hold'], [2.4, 1.6, 6.4]], 5: [[0, 7.4, 7.6, 'hold'], [2.3, 1.8, 0, 'want']] }, ball: [[0, 1.8, 1, 'to', 12.4, 3.4], [1.5, 3.8, 1, 'pass', 2], [3, 4.6, 1, 'pass', 5], [0, 9, 2, 'attack']] },
  give: { name: 'Give and go', cast: [3, 2, 5, 4], form: { 1: [12.8, 3], 2: [2.4, 11], 3: [9.8, -7.4], 4: [1.4, -8.8], 5: [6.8, 7] }, long: 4.4, run: { 1: [[0.5, 6.4, 1], [1.2, 1.4, -0.6, 'want'], [3, 3, 9.6]], 5: [[1.4, 9.4, 6.4]] }, ball: [[0, 1.6, 1, 'pass', 3, 1], [0.7, 3.2, 3, 'pass', 1], [2.6, 4.4, 3, 'attack']] },
  back: { name: 'Back door', cast: [2, 5, 3, 4], form: { 1: [13, -2.4], 2: [8, 10.4], 3: [7.4, -11], 4: [1.4, -9], 5: [8, -5.6] }, long: 4, run: { 2: [[0, 11.6, 8.8, 'want'], [1, 1.5, 0.8, 'up']], 5: [[1.8, 10.8, -6.4, 'want']] }, ball: [[0, 1.1, 1, 'to', 12.4, 0], [1.3, 2.9, 1, 'lob', 2], [2.4, 4, 1, 'pass', 5]] },
  post: { name: 'Post up', cast: [5, 3, 2, 4], form: { 1: [12.6, 3.4], 2: [8, -10.8], 3: [8.8, 9], 4: [1.6, -9.6], 5: [3.4, 4] }, long: 6.5, run: { 5: [[0, 3.2, 3.8, 'want']], 1: [[1.6, 11.8, -2.4]] }, ball: [[0, 1.6, 1, 'pass', 3, 0.6], [0, 5, 3, 'pass', 5, 0.4], [1, 5, 1, 'pass', 5, 0.7], [0, 9, 5, 'post']] },
  iso: { name: 'Isolation', cast: [2, 3, 4, 5], form: { 1: [12, 0], 2: [2, 11], 3: [2, -11], 4: [9.4, 10.6], 5: [9.4, -10.6] }, long: 5, run: {}, ball: [[0, 1.7, 1, 'size'], [1.7, 5, 1, 'attack']] },
  swing: { name: 'Swing', cast: [2, 3, 5, 4], form: { 1: [13, 0], 2: [9.6, 8.4], 3: [9.6, -8.4], 4: [1.4, 9.6], 5: [6.4, -3] }, long: 5.4, run: { 1: [[1, 13, -1]], 3: [[1.6, 8.6, -9.8, 'want']], 5: [[0, 6.4, 4.4], [2.4, 1.8, -2, 'want']], 4: [[2, 2, -10.6]] }, ball: [[0.2, 1.8, 1, 'pass', 2, 1], [0.9, 2.8, 2, 'pass', 1, 1], [1.8, 3.8, 1, 'pass', 3], [2.6, 5.4, 3, 'attack']] },
  motion: { name: 'Motion', cast: [5, 2, 3, 4], form: { 1: [12.6, 0], 2: [8.8, 8], 3: [8.8, -8], 4: [2.4, 10.4], 5: [4, -4.6] }, long: 0.3, run: {}, ball: [[0, 0.4, 1, 'wait']] },
};
/** The tables were drawn for a smaller floor. Places near the hoop stay where they are, everything further out is spread over the whole width. */
const wider = (out, z) => [out < 4 ? out : 4 + (out - 4) * 1.24, Math.abs(z) < 3 ? z : Math.sign(z) * (3 + (Math.abs(z) - 3) * 1.4)], SLOW = 1.18;
for (const S of Object.values(SETS)) {
  for (const k in S.form) S.form[k] = wider(...S.form[k]); S.long *= SLOW;
  for (const L of Object.values(S.run)) for (const q of L) { q[0] *= SLOW; [q[1], q[2]] = wider(q[1], q[2]); }
  for (const q of S.ball) { q[0] *= SLOW; q[1] *= SLOW; if (q[3] === 'use' || q[3] === 'to') [q[4], q[5]] = wider(q[4], q[5]); }
}
/** What each way of playing likes to run. */
const LIKES = [['horns', 'pick', 'pick', 'stagger', 'give', 'back', 'swing', 'iso', 'post'], ['pick', 'iso', 'swing', 'give', 'horns'], ['post', 'post', 'horns', 'back'], ['pick', 'give', 'back', 'iso'], ['stagger', 'swing', 'horns', 'post', 'back']];
/** The plays on a player's call card, and what they are in the book. */
export const CARD = { iso: 'iso', post: 'post', three: 'stagger', cut: 'back' };

/** Gives everybody a part: the ball to hand, shooters and bigs to whom it suits, in the order the play needs them. */
function cast(s, hand, id, star) {
  const parts = {}, L = mates(s, hand), C = SETS[id].cast, take = (b, part) => { parts[b.id] = part; L.splice(L.indexOf(b), 1); }; parts[hand.id] = 1; if (star && star !== hand) take(star, C[0]);
  for (const part of C) { if (!L.length || Object.values(parts).includes(part)) continue; const wish = (q, k) => ((q.tend?.[k] ?? 50) - 50) / 70, f = part > 3 ? (q) => q.S.dash + q.S.steady + q.S.jump + (id === 'post' ? wish(q, 'post') : 0) : (q) => q.S.steady + q.S.speed * 0.5 + wish(q, 'three') * 0.7 + wish(q, 'shot') * 0.5; take([...L].sort((p, q) => f(q) - f(p) || p.id - q.id)[0], part); } return parts;
}
const partBird = (s, Q, n) => { for (const id in Q.parts) if (Q.parts[id] === n) return s.birds[id]; return null; };
/** Line up for a play. fast: called by a player, so it starts from wherever everybody is. */
export function callSet(s, hand, id, { kind = 'set', star = null, fast = false } = {}) {
  const parts = cast(s, hand, id, star), main = SETS[id].cast[0]; let side = Math.abs(hand.z) > 1.5 ? Math.sign(hand.z) : s.rng.chance(0.5) ? 1 : -1; if (id === 'stagger' && Math.abs(hand.z) > 5) side = -side;   /* the shooter comes out where there is room */ const Q = { kind, set: id, parts, hand: hand.id, by: hand.id, side, st: 'form', t: 0, fast, done: 0 }; Q.by = partBird(s, Q, main)?.id ?? hand.id; s.coach[hand.team].play = Q; return Q;
}
/** What a side feels like running now. */
export const pickSet = (s, team, last, hand = null) => { const off = s.coach[team].off, L = LIKES[off] ?? LIKES[0], n = s.birds.filter((b) => b.team === team).length; if (n > 2 && s.rng.chance([0.5, 0.5, 0.35, 0.45, 0.55][off] ?? 0.5)) return 'motion'; const ok = L.filter((id) => id !== last && (n > 2 || !['stagger', 'swing', 'horns', 'motion'].includes(id)) && (n > 1 || id === 'iso')); if (!ok.length) return 'iso'; if (!hand) return s.rng.pick(ok); const big = s.birds.filter((b) => b.team === team && b !== hand).sort((p, q) => (q.tend?.post ?? 50) - (p.tend?.post ?? 50))[0], W = ok.map((id) => (id === 'pick' || id === 'horns' ? likes(s, hand, 'pick') : id === 'iso' ? likes(s, hand, 'iso') : id === 'post' && big ? likes(s, big, 'post') : id === 'give' || id === 'swing' ? likes(s, hand, 'pass') : 1)); let x = s.rng.next() * W.reduce((a, v) => a + v, 0); for (let i = 0; i < ok.length; i++) if ((x -= W[i]) <= 0) return ok[i]; return ok.at(-1); };
const spotOf = (Q, h, [out, z]) => [h.x - h.dx * out, h.z + Q.side * z];
const legOf = (Q, part) => { const L = SETS[Q.set].run[part]; let at = null; for (const q of L ?? []) if (q[0] <= Q.t) at = q; return at; };

/** Moves a running play along. Everybody in place starts it; its last second, a shot or a turnover ends it. */
export function setStep(s, C, dt) {
  const Q = C.play, S = SETS[Q.set], hand = s.birds[Q.hand], h = hoopOf(hand.team), o = s.ball, holder = o.by >= 0 ? s.birds[o.by] : null; Q.t += dt; Q.calm = Math.max(0, (Q.calm ?? 0) - dt);
  const end = () => { C.play = null; C.ran = Q.set; C.freeAt = s.time; for (const b of s.birds) if (b.team === hand.team && b.human < 0) b.screen = null; }; if (s.side !== hand.team || ['shot', 'net', 'dead'].includes(o.mode)) return end();
  if (Q.st === 'form') { const L = Object.keys(Q.parts).map((id) => s.birds[id]), there = L.filter((b) => { const [x, z] = spotOf(Q, h, S.form[Q.parts[b.id]]); return hyp(x - b.x, z - b.z) < 2.6; }).length, up = hand.x * h.dx > 1.5, tardy = 1 + 2 * (1 - L.reduce((n, b) => n + legs(b), 0) / Math.max(1, L.length));   /* tired legs take a moment longer to get set, and the coach waits for them */ if (holder && holder !== hand && Q.parts[holder.id] === undefined) return end(); if (up) Q.done += dt; if ((up && Q.done > (Q.fast ? 0.2 : Q.set === 'motion' ? 0.5 : 1.6) * tardy && (there >= L.length || (there >= L.length - (Q.set === 'motion' ? 2 : 1) && Q.done > (Q.set === 'motion' ? 0.5 : 2) * tardy))) || Q.done > (Q.fast ? 1.8 : 5) * tardy) { Q.st = 'run'; Q.t = 0; if (hand.human < 0) note(hand, `${S.name}!`, '#ffd21f'); s.called = (s.called ?? 0) + 1; } else if (Q.t > 14) end(); return; }
  if (Q.t > S.long || s.shot < 4) end();
}
/** Where a bird without the ball goes while a play is on. */
export function inSet(s, b, H, h) {
  const Q = s.coach[b.team].play, S = SETS[Q.set], part = Q.parts[b.id]; if (!part) return null; const far = b.x * h.dx < -2, leg = Q.st === 'run' ? legOf(Q, part) : null, [fx, fz] = spotOf(Q, h, S.form[part]); if (!leg) return go(b, fx, fz, 2, far ? 1 : 0.9);
  const job = leg[3]; if (job === 'screen') {
    const man = foes(s, b).filter((f) => f.stun <= 0).sort((p, q) => hyp(p.x - H.x, p.z - H.z) - hyp(q.x - H.x, q.z - H.z))[0]; if (!man) return go(b, fx, fz, 1); if (b.screen) return { wx: 0, wz: 0, screen: true }; const x = man.x + h.dx * 0.2, z = man.z + Q.side * 1.8, d = hyp(x - b.x, z - b.z); return d < 0.9 && b.speed < 5 ? { wx: 0, wz: 0, screen: true } : go(b, x, z, 1.4);
  }
  const [x, z] = spotOf(Q, h, [leg[1], leg[2]]), d = hyp(x - b.x, z - b.z); if (job === 'hold' && hyp(x - H.x, z - H.z) < 5) return go(b, h.x - h.dx * 4, -Math.sign(H.z || 1) * 6, 1.5);   /* the ball is in the way of that wall */ if (job === 'hold') return d < 0.9 ? { wx: 0, wz: 0, screen: true } : go(b, x, z, 1); if (job === 'up' && d < 7) b.wants = b.askUp = 0.3; else if (job === 'want' && d < 2.4) b.wants = 0.3; return go(b, x, z, 1.2);
}
const PASS_AT = 2.3;
/** What the bird with the ball does for the play. Returns its inputs, or null: then it reads the game for itself. */
export function lead(s, b, h, foe, open) {
  const C = s.coach[b.team], Q = C.play, S = SETS[Q.set], part = Q.parts[b.id], F = foes(s, b), R = s.rng, k = b.skill, still = { wx: 0, wz: 0 }, cover = open < 2.4, rock = (p, list) => (open < 3.2 && b.deke <= 0 && !b.blown && R.chance(p) ? { move: R.pick(list), side: foe ? -Math.sign((foe.x - b.x) * (h.z - b.z) - (foe.z - b.z) * (h.x - b.x)) || 1 : 1 } : null);
  if (Q.st === 'form') {
    const [x, z] = spotOf(Q, h, S.form[part ?? 1]), d = hyp(x - b.x, z - b.z), w = go(b, x, z, 2.4, b.x * h.dx < -4 ? 0.74 : 0.56), way = foe && open < 3 && (foe.x - b.x) * w.wx + (foe.z - b.z) * w.wz > 0.3; if (d < 1.2) return { ...still, guard: open < 1.7, ...(rock(0.05 + 0.05 * k, ['legs', 'behind', 'cross', 'hesi']) ?? {}) };
    if (way) { const t = (foe.x - b.x) * w.wz - (foe.z - b.z) * w.wx > 0 ? -1 : 1; return { wx: w.wx * 0.6 + w.wz * t * 0.7, wz: w.wz * 0.6 - w.wx * t * 0.7, ...(rock(0.2 + 0.25 * k, ['cross', 'behind', 'legs', 'spin']) ?? {}) }; } return w;
  }
  const now = S.ball.filter((q) => q[2] === part && q[0] <= Q.t && Q.t < q[1]); if (!now.length) return Q.t > 1 && part !== 1 ? null : { ...still, guard: cover };
  for (const [from, , , what, x, z] of now) if (what === 'pass' || what === 'lob') {
    const m = partBird(s, Q, x); if (!m || m === b || m.stun > 0) continue; const f = s.nearest(m, F), room = f ? f.d : 9, way = lane(b, m, F), sure = z !== undefined; if (what === 'lob') { if (flat(m, h) < 7 && room > 2 && R.chance(0.05 + 0.13 * k)) return { ...go(b, m.x, m.z), lob: true }; continue; }
    if (way > 1.5 && (room > (sure ? z + 0.6 : PASS_AT) || (m.wants > 0 && room > 1.6)) && Q.t > from + 0.2) { Q.calm = 0.6; return { ...go(b, m.x, m.z), pass: true, how: way < 2 ? 'bounce' : 'chest' }; }
  }
  for (const [, , , what, x, z] of now) {
    if (what === 'wait') return { ...still, guard: open < 1.8, ...(rock(0.06, ['legs', 'cross']) ?? {}) }; if (what === 'use' || what === 'to') { const [X, Z] = spotOf(Q, h, [x, z]), w = go(b, X, Z, 1, what === 'use' ? 1 : 0.7); return { ...w, ...(what === 'use' ? rock(0.14 + 0.2 * k, ['cross', 'hesi', 'behind', 'inout']) ?? {} : {}) }; }
    if (what === 'size') { const side = Math.sin(s.time * 2.2 + b.id) * 0.4; return { wx: 0, wz: side, ...(rock(0.3 + 0.25 * k, ['legs', 'cross', 'behind', 'hesi', 'inout', 'back']) ?? {}) }; } if (what === 'post') return { ...go(b, h.x, h.z), guard: true, big: true }; if (what === 'attack') return null;
  } return { ...still, guard: cover };
}
/** Should this be a break instead? Only while the other side is still running back. */
export const running = (s, b, h) => { const C = s.coach[b.team], ahead = foes(s, b).filter((f) => (f.x - b.x) * h.dx > -1).length, late = s.time - (s.wonAt ?? -9); return late < 5.5 && (ahead <= (C.off === 3 ? 2 : C.off === 4 ? 0 : 1) + (b.human < 0 && likes(s, b, 'run') > 2 ? 1 : 0)) && b.x * h.dx > -17; };

// ---------- getting set
/** Who guards whom. Picked when the ball changes hands, from where everybody stands, and kept: the nearest pairs first. */
export function matchUp(s, team) {
  const D = s.birds.filter((b) => b.team === team), A = s.birds.filter((b) => b.team !== team), pairs = []; for (const d of D) for (const a of A) pairs.push([hyp(d.x - a.x, d.z - a.z) + Math.abs(d.S.dash + d.S.steady - a.S.dash - a.S.steady) * 2, d.id, a.id]); pairs.sort((p, q) => p[0] - q[0] || p[1] - q[1] || p[2] - q[2]); const M = (s.match ??= {}), done = new Set(), got = new Set(); for (const [, d, a] of pairs) if (!done.has(d) && !got.has(a)) { M[d] = a; done.add(d); got.add(a); } for (const d of D) if (!done.has(d.id)) M[d.id] = A.length ? A[d.id % A.length].id : -1;
}
/** Two defenders trade when a screen has cost one of them their bird and the other stands right there. */
export function trade(s, holder) { const M = s.match; if (!M || s.coach[1 - holder.team].zone) return; const D = s.birds.filter((q) => q.team !== holder.team), mine = D.find((q) => M[q.id] === holder.id); if (!mine || !(mine.snag > 0.15 || mine.stun > 0) || hyp(mine.x - holder.x, mine.z - holder.z) < 2.6) return; const other = D.filter((q) => q !== mine && q.stun <= 0 && hyp(q.x - holder.x, q.z - holder.z) < 3.4).sort((p, q) => hyp(p.x - holder.x, p.z - holder.z) - hyp(q.x - holder.x, q.z - holder.z))[0]; if (other) { [M[mine.id], M[other.id]] = [M[other.id], M[mine.id]]; if (other.human < 0) note(other, 'Switch!', '#ffe9a8'); } }
/** A defender's place. m: who it guards, holder: who has the ball. Returns { x, z, near, on } where near means it plays the ball. */
export function shell(s, b, holder, home) {
  const zone = zonePlace(s, b, holder, home); if (zone) return zone; const cover = coverPick(s, b, holder, home); if (cover) return cover;
  const M = s.match ?? {}, C = s.coach[b.team], D = s.birds.filter((q) => q.team === b.team && q.stun <= 0), mine = s.birds[M[b.id]] ?? holder, own = D.find((q) => M[q.id] === holder.id), dh = flat(holder, home), beaten = !own || own.snag > 0.2 || flat(own, home) > dh + 0.7 || hyp(own.x - holder.x, own.z - holder.z) > (own.human >= 0 ? 5 : 6.5);
  // somebody has to stop the ball once its own defender is beaten: whoever stands closest to its way in
  if (mine !== holder && beaten && dh < ARC + 3) { const px = holder.x + (home.x - holder.x) * Math.min(0.5, 3 / dh), pz = holder.z + (home.z - holder.z) * Math.min(0.5, 3 / dh), first = D.filter((q) => q !== own && q.human < 0).sort((p, q) => hyp(p.x - px, p.z - pz) - ((p.tend?.help ?? 50) - 50) * 0.03 - hyp(q.x - px, q.z - pz) + ((q.tend?.help ?? 50) - 50) * 0.03)[0]; if (first === b) return { m: holder, x: px, z: pz, on: true, help: true }; }
  const m = mine, d = flat(m, home) || 1, ux = (home.x - m.x) / d, uz = (home.z - m.z) / d, press = C.def === 2, tight = [1, 0.72, 1.35][C.tight];
  if (m !== holder && dh < ARC + 9 && b.human < 0 && d > 6) { const big = (q) => q.S.jump * q.S.reach * q.S.dash ** 0.5 + clamp(1 - flat(q, home) / 30, 0, 1) * 0.25, off = D.filter((q) => q.human < 0 && M[q.id] !== holder.id && !(C.pick && C.pick.big === q.id)).sort((p, q) => big(q) - big(p) || p.id - q.id)[0]; if (off === b && !press) { const far = clamp((d - 6) / 8, 0, 1) * (d > ARC - 1 ? 0.5 : 0.42) + 0.16; return { m, x: m.x + (home.x - home.dx * 1.6 - m.x) * far, z: m.z + (home.z - m.z) * far * 1.1 }; } }   /* one big bird stays near the hoop */
  if (m === holder) { const wait = !press && d > ARC + 5.5; if (wait) return { m, x: home.x - home.dx * (ARC + 3.4), z: clamp(m.z, -9, 9) * 0.6, on: true, wait }; const gap = (d > ARC + 1 ? 2.2 : 1.8) * tight * (1.15 - 0.25 * b.skill), lead = 0.16 + 0.12 * b.skill; return { m, x: m.x + m.vx * lead + ux * gap, z: m.z + m.vz * lead + uz * gap, on: true }; }
  const away = hyp(m.x - holder.x, m.z - holder.z), weak = away > 14 || m.z * holder.z < -14, sag = press ? 0.12 : (weak ? 0.42 : 0.24) * tight * (C.def === 3 ? 1.35 : C.def === 4 && d > ARC - 1 ? 0.45 : 1); let x = m.x + (home.x - m.x) * sag, z = m.z + (home.z - m.z) * sag; if (weak && !press) z *= 0.8; else { x += (holder.x - m.x) * 0.1; z += (holder.z - m.z) * 0.1; }
  if (C.def === 6 && away > 3) { x = m.x + ((holder.x - m.x) / away) * 1.9 + (home.x - m.x) * 0.1; z = m.z + ((holder.z - m.z) / away) * 1.9 + (home.z - m.z) * 0.1; }   // in the way of the pass
  if (!press && Math.abs(x - home.x) > ARC + 3) x = home.x - home.dx * (ARC + 3); for (const f of foes(s, b)) { const ex = x - f.x, ez = z - f.z, e = hyp(ex, ez); if (e < 2.1 && !f.screen) { const k = (2.1 - e) / (e || 1); x += (ex || ux) * k; z += (ez || uz) * k; } }   /* beside them, not in them */ for (const q of D) if (q !== b && q.id < b.id) { const ex = x - q.x, ez = z - q.z, e = hyp(ex, ez); if (e < 2.8) { x += (ex || 0.3) * (2.8 - e) / (e || 1) * 0.7; z += (ez || 0.3) * (2.8 - e) / (e || 1) * 0.7; } } return { m, x: clamp(x, -CX + 1, CX - 1), z: clamp(z, -CZ + 1, CZ - 1) };
}
