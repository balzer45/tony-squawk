// The practice court of Flamingsketball: no clock, no rivals in a hurry, and a ball that always comes back. Same birds, same shots, same timing as in a match.
import { clamp } from '../core/math.js';
import { FLOOR, G, give, lose, note } from './hoops.js';
import { matchUp } from './hoopsPlays.js';

const hyp = Math.hypot, { ARC } = FLOOR, FLY = 0.8, DOTS = 60;
/** What there is to practise: name and a line for the menu. */
export const GYM = { shoot: ['Shoot around', 'Nobody in the way. The ball comes back to you'], guard: ['Against a guard', 'One defender each, who plays as hard as the difficulty says'], line: ['Free throws', 'Ten at a time'] };
const people = (s) => s.birds.filter((b) => b.human >= 0);
/** A match from quickMatch, cut down to the people and, if wished, one guard for each of them. */
export function gymOf(M, what) {
  const at = M.birds.map((_, i) => i), us = at.filter((i) => M.birds[i].human >= 0), them = what === 'guard' ? at.filter((i) => M.deal.seats[i] === 1 && M.birds[i].human < 0).slice(0, us.length) : [], L = [...us, ...them], of = (A) => L.map((i) => A[i]);
  return { birds: of(M.birds), deal: { ...M.deal, seats: of(M.deal.seats), cards: of(M.deal.cards), locks: L.map(() => true), bench: [[], []], control: 'bird', calls: 'street', calm: true, periods: 1, gym: what } };
}
/** Everybody takes a place on the arc; the first one has the ball. */
export function gymStart(s, K) {
  const us = people(s), h = K.hoops[0], R = ARC + 1.2; s.gym = { what: GYM[s.deal.gym] ? s.deal.gym : 'shoot', back: null, dots: [], got: Object.fromEntries(us.map((b) => [b.id, { green: 0, run: 0, best: 0 }])), stops: 0, turn: 0, t: 0 }; s.films = false; s.asleep = false; s.front = true; s.tip = s.inb = null; for (const C of s.coach) C.left = 0;
  s.birds.forEach((b) => { const i = b.team ? s.birds.filter((q) => q.team).indexOf(b) : us.indexOf(b), w = (i - (us.length - 1) / 2) * 0.7, r = b.team ? R - 3.4 : R; s.spawnAt(b, h.x - h.dx * Math.cos(w) * r, h.z + Math.sin(w) * r, b.team ? -Math.PI / 2 : Math.PI / 2); });
  const b = us[0] ?? s.birds[0]; if (!b) return; if (s.birds.some((q) => q.team)) matchUp(s, 1); give(s, K, b); s.side = 0;
}
/** Whose turn it is next. */
const nextUp = (s) => { const us = people(s); s.gym.turn = (s.gym.turn + 1) % us.length; return us[s.gym.turn]; };
/** The ball on its way back to somebody: a real pass, so a shot asked for while it is in the air goes up on the catch. */
function bounceBack(s, b, K) {
  const o = s.ball; if (o.by >= 0) lose(s, s.birds[o.by], 0, 3, 0); if (hyp(o.x - b.x, o.z - b.z) < 2.5) { const h = K.hoops[0]; if (hyp(h.x - b.x, h.z - b.z) > 3) { o.x = h.x - h.dx; o.z = h.z; } } Object.assign(o, { mode: 'pass', t: 0, by: -1, last: b.id, to: b.id, pts: 0, lob: false, bounce: 0, missed: false, from: -1, poke: null, y: clamp(o.y, 1.2, 4) }); b.grab = 0; s.out = false; s.gym.back = { to: b.id, t: 0 }; aimAt(s, b, FLY);
}
function aimAt(s, b, T) { const o = s.ball; o.tx = b.x; o.tz = b.z; o.vx = (b.x - o.x) / T; o.vz = (b.z - o.z) / T; o.vy = (b.y + 2.6 - o.y) / T + 0.5 * G * T; }
/** The part of a step that replaces clocks, throw-ins and whistles. line: starts ten free throws for a bird. Returns nothing. */
export function gymStep(s, dt, K, line) {
  const Y = s.gym, o = s.ball, us = people(s); if (!us.length) return; Y.t += dt; s.shot = s.long; s.side = 0; for (const b of s.birds) { b.energy = 1; b.fouled = null; } const B = Y.back;
  if (B) { const b = s.birds[B.to]; B.t += dt; if (o.by >= 0) { Y.back = null; if (o.by !== B.to) bounceBack(s, b, K); } else if (B.t >= FLY + 0.1) { Y.back = null; give(s, K, b); } else { o.mode = 'pass'; o.to = b.id; o.last = b.id; aimAt(s, b, Math.max(0.06, FLY - B.t)); } return; }
  const H = o.by >= 0 ? s.birds[o.by] : null; if (H && !H.team) { Y.lost = 0; if (Y.what === 'line') line(H); return; }
  Y.lost = (Y.lost ?? 0) + dt; if (H) { if (Y.lost > 0.5) { if (!Y.wait) { Y.stops++; note(H, 'Stopped!', '#ff9a8a'); } next(); } return; }   /* the guard has it */
  if (o.mode === 'net' ? o.t > 0.6 : s.out || (o.mode === 'loose' && Y.lost > (Y.what === 'shoot' ? 1.5 : 2.4))) next();
  function next() { if (Y.what === 'guard') { const b = us[(Y.turn + 1) % us.length]; if (hyp(K.hoops[0].x - b.x, b.z) < ARC && (Y.wait = (Y.wait ?? 0) + dt) < 3.5) { if (Y.wait <= dt) note(b, 'Back out past the arc', '#ffd21f'); return; } } Y.wait = 0; Y.lost = 0; const b = nextUp(s); if (Y.what === 'line') { Object.assign(o, { mode: 'loose', pts: 0, missed: false }); line(b); } else bounceBack(s, b, K); }
}
/** What the tally remembers: where a shot was taken, whether it went in, and how many in a row. */
export function gymShot(s, b) { const Y = s.gym; if (b.team) return; Y.dots.push({ id: b.id, x: b.x, z: b.z, hit: false }); if (Y.dots.length > DOTS) Y.dots.shift(); }
export function gymGreen(s, b) { const q = s.gym.got[b.id]; if (q) q.green++; }
export function gymEnd(s, b, hit, free) { const q = s.gym.got[b?.id]; if (!q) return; if (hit && !free) { const d = s.gym.dots.findLast((p) => p.id === b.id); if (d) d.hit = true; } q.run = hit ? q.run + 1 : 0; q.best = Math.max(q.best, q.run); }
/** The lines under a player's name. */
export function gymWords(s, b) { const q = s.gym.got[b.id] ?? { green: 0, run: 0, best: 0 }, of = (m, a) => `${m}/${a}`; return s.gym.what === 'line' ? [`${of(b.ftm, b.fta)} free throws`, `${q.run} in a row`] : [`${of(b.fgm, b.fga)}  3s ${of(b.tpm, b.tpa)}  ${q.green} perfect`, `${q.run} in a row`]; }
/** Where a spot on the floor sits on a picture of half a court: 0 to 1 from the left and from the baseline. */
export const onChart = (x, z) => [clamp(0.5 + z / (2 * FLOOR.CZ), 0, 1), clamp((FLOOR.CX - x) / FLOOR.CX, 0, 1)];
