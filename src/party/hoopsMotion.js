// Motion offence: what a side run by the computer does once it is set and no play is on. Every second or two two or three birds do something together:
// a screen away from the ball, a screen for the ball, a cut behind a defender who leans too far, a give and go. The others keep their distance and fill the gaps,
// and whoever has the ball looks for the friend who came free. No rendering. Everything it remembers sits in coach.flow, as plain numbers.
import { clamp } from '../core/math.js';
import { FLOOR } from './hoops.js';
import { go, lane } from './hoopsPlays.js';
import { likes } from './hoopsSliders.js';
import { at, empty, places, seatOf } from './hoopsSpace.js';

const { HX, CX, CZ, ARC } = FLOOR, hyp = Math.hypot, flat = (b, h) => hyp(h.x - b.x, h.z - b.z), hoopOf = (t) => ({ x: t ? -HX : HX, z: 0, dx: t ? -1 : 1 });
const team = (s, t) => s.birds.filter((b) => b.team === t), foesOf = (s, t) => s.birds.filter((b) => b.team !== t && b.stun <= 0), dist = (p, q) => hyp(p.x - q.x, p.z - q.z), gap = (b, F) => F.reduce((n, f) => Math.min(n, dist(b, f)), 9);
/** How badly this defender suits this bird: feet: too slow for it, size: too small for it. 0 is an even match, 1 a gift. */
export const gift = (b, f) => (f ? { feet: clamp((b.S.speed * b.S.turn) / (f.S.speed * f.S.turn) - 1.12, 0, 1), size: clamp((b.S.dash * b.S.steady * b.S.jump) / (f.S.dash * f.S.steady * f.S.reach) - 1.2, 0, 1) } : { feet: 0, size: 0 });
/** How often each way of playing starts something, next to the usual. */
const BUSY = [1, 1.1, 0.95, 1.35, 0.8];
const big = (b) => b.S.dash + b.S.steady * 0.5 + b.S.jump, shooter = (b) => b.S.steady + b.S.speed * 0.4 + (b.gift?.deep ?? 1);
/** Who guards this bird: the one who was told to, or whoever is closest. */
const guardOf = (s, b, F) => F.find((f) => s.match?.[f.id] === b.id) ?? [...F].sort((p, q) => dist(p, b) - dist(q, b))[0] ?? null;

/** Everybody without a job takes a place that is free, the one with the ball counted in. */
function spread(s, F, holder, L, h) { F.at = places(holder, L, h, { inside: L.length > 3 && s.coach[holder.team].off !== 1 }); F.seat = seatOf(holder, h); }
/** Start something. Gives back what it was, or ''. */
function begin(s, C, F, holder, L, h) {
  const R = s.rng, foes = foesOf(s, holder.team), free = L.filter((b) => !F.jobs[b.id] && b.stun <= 0 && !(b.key > 1)); if (!free.length) return ''; const job = (b, k, o = {}) => { F.jobs[b.id] = { k, t: 0, ...o }; };
  // somebody leans into the way of the pass: go behind them
  const over = free.find((b) => { const f = guardOf(s, b, foes); return f && flat(b, h) > 8 && dist(f, b) < 3.6 && lane(holder, b, [f]) < 1.5 && flat(f, h) > flat(b, h) - 2.2; }); if (over && R.chance(0.55)) { job(over, 'back', { long: 2.1 }); return 'back'; }
  const list = [['away', 5], ['ball', (C.off === 4 ? 3.4 : 2.6) * likes(s, holder, 'pick')], ['cut', C.off === 3 ? 2.4 : 1.5], ['trade', 1]].filter(([k]) => k !== F.last || k === 'away'); let n = R.next() * list.reduce((a, q) => a + q[1], 0), what = list[0][0]; for (const [k, w] of list) if ((n -= w) <= 0) { what = k; break; }
  if (what === 'away' && free.length > 1) {
    const S = [...free].sort((p, q) => big(q) - big(p) || p.id - q.id), pairs = []; for (const p of S.slice(0, 3)) for (const q of free) if (p !== q && dist(p, q) < 17) pairs.push([shooter(q) * 3 + big(p) - dist(p, q) * 0.14 + R.next() * 1.6, p, q]); pairs.sort((a, b) => b[0] - a[0]);
    if (pairs.length) { const [, p, q] = pairs[0]; job(p, 'screen', { on: q.id, long: 3.4 }); job(q, 'use', { off: p.id, st: 'wait', long: 4.4 }); return 'away'; }
  }
  if (what === 'ball') { const bait = (b) => 1.6 * holder.skill * gift(holder, guardOf(s, b, foes)).feet, p = [...free].sort((a, b) => big(b) + bait(b) - dist(b, holder) * 0.12 - big(a) - bait(a) + dist(a, holder) * 0.12 || a.id - b.id)[0];   /* bring the slowest defender into it */ if (dist(p, holder) < 13 && flat(holder, h) > 9) { C.play = { kind: 'pick', by: p.id, hand: holder.id, t: 0, st: 'go', roll: shooter(p) > big(p) * 0.95 && R.chance(0.5) ? 'fade' : 'roll', side: holder.z > 1 ? 1 : holder.z < -1 ? -1 : R.chance(0.5) ? 1 : -1 }; return 'ball'; } }
  if (what === 'trade' && free.length > 1) { const [p, q] = [...free].sort((a, b) => flat(b, h) - flat(a, h) || a.id - b.id); if (F.at[p.id] && F.at[q.id]) { [F.at[p.id], F.at[q.id]] = [F.at[q.id], F.at[p.id]]; return 'trade'; } }
  const b = [...free].sort((p, q) => dist(q, holder) - dist(p, holder) + ((q.tend?.cut ?? 50) - (p.tend?.cut ?? 50)) * 0.12 || p.id - q.id)[0]; if (flat(b, h) < 6) return ''; job(b, 'cut', { long: 2.4 }); return 'cut';
}
/** Every tick, for a side with the ball. Starts by itself when the side is in front, and stops for a play, a player with the ball, a shot or a turnover. */
export function flowStep(s, C, t, dt) {
  const o = s.ball, H = o.by >= 0 ? s.birds[o.by] : null, L = team(s, t).filter((b) => b.human < 0 && b !== H && !b.out); if (s.side !== t || !s.front || s.inb || s.free || s.tip || C.play?.set || ['shot', 'net', 'dead', 'loose'].includes(o.mode) || L.length < 2 || (H && (H.team !== t || H.human >= 0))) { if (C.flow) C.flow = null; return; }
  if (!H) return; const h = hoopOf(t), F = (C.flow ??= { t: 0, next: 0.35, by: H.id, held: 0, last: '', at: {}, jobs: {}, n: 0 }); F.t += dt; F.held += dt; F.next -= dt; let tidy = !Object.keys(F.at).length;
  if (F.by !== H.id) { const P = s.birds[F.by]; F.by = H.id; F.held = 0; F.duel = false; delete F.jobs[H.id]; tidy = true; F.next = Math.min(F.next, 0.5); if (P && P.team === t && P.human < 0 && !F.jobs[P.id] && flat(P, h) > 7 && s.rng.chance(0.42)) { F.jobs[P.id] = { k: 'give', t: 0, long: 2.2 }; F.n++; } }   // give and go
  for (const id in F.jobs) { const J = F.jobs[id], b = s.birds[id]; J.t += dt; if (J.t > J.long || b.human >= 0 || b.team !== t || b.stun > 0) { delete F.jobs[id]; b.screen = b.human < 0 ? null : b.screen; tidy = true; } }
  if (!tidy && F.held > 0.35) { const q = seatOf(H, h); if (q !== F.seat && (F.drift = (F.drift ?? 0) + dt) > 0.35) tidy = true; else if (q === F.seat) F.drift = 0; } if (tidy) F.drift = 0;   // the ball has moved to somebody's place: shift along
  if (tidy) spread(s, F, H, L, h); if (F.next <= 0) { if (C.play || Object.keys(F.jobs).length > 2) { F.next = 0.3; return; } const k = begin(s, C, F, H, L, h); if (k) { F.last = k; F.n++; } F.next = s.rng.range(0.6, 1.2) / BUSY[C.off]; }
}
/** Where a bird without the ball goes. H: who has it, h: the hoop they attack. */
export function inFlow(s, b, H, h) {
  const F = s.coach[b.team].flow; if (!F) return null; const J = F.jobs[b.id], foes = foesOf(s, b.team), still = { wx: 0, wz: 0 }, ask = (up) => { const room = gap(b, foes); if (room > 1.9 && lane(H, b, foes) > 1.3) { b.wants = 0.3; if (up && flat(b, h) < 6.5) b.askUp = 0.3; } };
  if (J?.k === 'screen') {
    const q = s.birds[J.on], f = q && guardOf(s, q, foes); if (!f) { J.t = 99; return still; } if (J.roll) { ask(true); return go(b, h.x - h.dx * 1.8, h.z + J.roll * 1.2, 1); }
    if (b.screen) { const u = F.jobs[J.on]; if (!u || (u.st === 'go' && dist(q, b) > 3.4) || b.screen.t > 1.5) { J.roll = Math.sign(b.z) || 1; J.long = J.t + 1.6; return still; } return { ...still, screen: true }; }   // the job is done: turn to the hoop
    // stand beside the defender, on the side the friend will run past
    const to = J.to ?? at(h, [12, H.z * 0.4]), dx = to.x - f.x, dz = to.z - f.z, d = hyp(dx, dz) || 1, x = f.x + (dx / d) * 1.5, z = f.z + (dz / d) * 1.5, far = hyp(x - b.x, z - b.z); return (far < 1 || (far < 1.7 && J.t > 1.7)) && b.speed < 5.5 ? { ...still, screen: true } : go(b, x, z, 1.2);
  }
  if (J?.k === 'use') {
    const p = s.birds[J.off], f = guardOf(s, b, foes), P = F.jobs[J.off]; if (!P || P.k !== 'screen') { if (J.st === 'wait') { J.t = 99; return still; } }
    if (J.st === 'wait') { if (p.screen && p.screen.t > 0.08) { J.st = 'go'; J.t = 0; J.long = 2.6; } else { const d = flat(b, h) || 1; return dist(p, b) < 7 ? go(b, b.x + ((h.x - b.x) / d) * 1.2, b.z + ((h.z - b.z) / d) * 1.2, 2.4, 0.5) : still; } }   // a step the wrong way first
    if (!J.way) { const chase = f && dist(f, b) < 2.4 && dist(f, p) > 1.1, z = Math.sign(p.z || b.z) || 1; J.way = chase && s.rng.chance(0.55) ? 'curl' : 'pop'; J.x = J.way === 'curl' ? h.x - h.dx * 2.2 : h.x - h.dx * (flat(p, h) > 9 ? 12.6 : 9.6); J.z = J.way === 'curl' ? z * 1.4 : clamp(p.z + Math.sign(H.z - p.z) * 5, -11, 11); }
    if (dist(b, p) > 2 && J.t < 0.7 && (b.x - p.x) * (J.x - p.x) + (b.z - p.z) * (J.z - p.z) < 0) return go(b, p.x + Math.sign(J.x - p.x) * 0.4, p.z + (Math.sign(b.z - p.z) || 1) * 1.5, 0); const d = hyp(J.x - b.x, J.z - b.z); if (J.t > 0.45 || d < 3) ask(J.way === 'curl'); if (d < 1.2 && J.t > 1.4) J.t = 99; return go(b, J.x, J.z, 1);
  }
  if (J) {   // to the hoop: behind the defender, straight after a pass, or from the far side. Then out to the empty corner
    if (J.out || flat(b, h) < 2.6) { J.out = true; if (J.k !== 'back' || J.t > 1.6) { if (!J.to) { const c = empty(b, team(s, b.team), h); J.to = c; F.at[b.id] = [c.x, c.z]; } if (hyp(J.to.x - b.x, J.to.z - b.z) < 3) J.t = 99; return go(b, J.to.x, J.to.z, 1.5); } } ask(true); if (J.k === 'back' && J.t < 0.28) { const d = dist(H, b) || 1; return go(b, b.x + ((H.x - b.x) / d) * 1.5, b.z + ((H.z - b.z) / d) * 1.5, 0); } return go(b, h.x - h.dx * 1.5, h.z + (Math.sign(b.z) || 1) * 0.9, 0.4);
  }
  // nothing special: hold the place, but step to where the pass can get through, and wider when a friend drives
  const A = F.at[b.id]; if (!A) return null; const f = guardOf(s, b, foes), drive = flat(H, h) < 9.5, near = f && dist(f, b) < 3.4, way = near && lane(H, b, [f]) < 1.6 ? (Math.sin(s.time * 0.8 + b.id * 2.1) > 0 ? 1 : -1) * 2.4 : Math.sin(s.time * 1.1 + b.id * 1.7) * 1.1, x = A[0] - h.dx * (drive ? 0.8 : 0) + (Math.abs(A[1]) > 12 ? h.dx * -Math.abs(way) : 0), z = A[1] + (Math.abs(A[1]) > 12 ? 0 : way); return go(b, clamp(x, -CX + 1.4, CX - 1.4), clamp(z, -CZ + 1.4, CZ - 1.4), 1.8);
}
/** What the bird with the ball does meanwhile: finds whoever is free, takes its own chance, or keeps the ball safe. Null: play on alone. */
export function flowLead(s, b, h, open) {
  const F = s.coach[b.team].flow; if (!F) return null; const R = s.rng, k = b.skill, foes = foesOf(s, b.team), d = flat(b, h), still = { wx: 0, wz: 0 }, good = (m) => { const r = flat(m, h), room = gap(m, foes); return (r < 5 ? 3.4 : r < ARC - 1 ? 0.8 : r < ARC + 3 ? 2.4 : -1.4) + Math.min(5, room) * 0.95 + (m.wants > 0 ? 1.1 : 0) + (F.jobs[m.id] && F.jobs[m.id].k !== 'screen' ? 0.4 : 0) + (r < 9 ? 1.3 * k * gift(m, guardOf(s, m, foes)).size : 0) + ((m.tend?.shot ?? 50) - 50) * 0.016 + (r > ARC ? ((m.tend?.three ?? 50) - 50) * 0.012 : 0); }, soft = gift(b, guardOf(s, b, foes));
  const mine = (d < ARC + 1.6 ? (d < 5 ? 3.4 : d > ARC ? 1.9 : 0.9) : -1.5) + Math.min(5, open) * 0.95, L = team(s, b.team).filter((m) => m !== b && m.stun <= 0 && !m.screen).map((m) => ({ m, v: good(m), way: lane(b, m, foes), r: flat(m, h), len: dist(b, m) })).filter((q) => q.way > 1.55 && q.len < 24 && q.len > 3).sort((p, q) => q.v - p.v || p.m.id - q.m.id), best = L[0], wait = clamp(F.held / 3.2, 0, 1), early = s.shot > 8 ? clamp(1 - F.t / 5, 0, 1) : 0;   // early: no need to settle yet
 
  if (d < ARC + 1.5 && open > 3.3 + early * 1.7 - wait * 0.3 && R.chance(((d > ARC ? 0.32 : 0.08) + 0.24 * k) * likes(s, b, d > ARC ? 'three' : d < 5 ? 'drive' : 'mid') * likes(s, b, 'shot') ** 0.5)) return { ...go(b, h.x, h.z), shoot: true };
  if (best && F.held > 0.22) { const up = best.m.askUp > 0 && best.r < 6.5 && gap(best.m, foes) > 1.8; if (best.v > 5.9 + early * 0.6 - wait * 1.6 && best.v > mine + 0.3 && R.chance((0.45 + 0.4 * k) * likes(s, b, 'pass') ** 0.5)) return { ...go(b, best.m.x, best.m.z), ...(up && R.chance(0.4) ? { lob: true } : { pass: true, how: best.way < 1.9 ? 'bounce' : best.len > 17 ? 'skip' : 'chest' }) }; }
  // the way to the hoop is open: take it
  const blocked = foes.some((f) => { const u = ((f.x - b.x) * (h.x - b.x) + (f.z - b.z) * (h.z - b.z)) / (d * d || 1); return u > 0 && u < 0.75 && hyp(b.x + (h.x - b.x) * u - f.x, b.z + (h.z - b.z) * u - f.z) < 2.3; }); if (!blocked && d < 17 && (early < 0.45 || d < 8)) return null; if (soft.feet > 0.12 && !F.duel && F.held > 0.5 && d < 18 && s.shot > 5 && R.chance(0.5 * k * likes(s, b, 'iso'))) { F.duel = true; s.duels = (s.duels ?? 0) + 1; } if (F.duel && F.held < 3) return null;   /* a defender who cannot keep up: go at them */ if (F.held > 4.2 + R.next() * 1.5 || s.shot < 6.5) return null;
  if (best && F.held > 1 && best.r > 7 && best.v > 2.8 && best.way > 1.8 && R.chance(0.22)) return { ...go(b, best.m.x, best.m.z), pass: true, how: 'chest' };   // keep it moving
  const c = at(h, d > 11 ? [14, clamp(b.z, -9, 9)] : [13, (Math.sign(b.z) || 1) * 7]), off = hyp(c.x - b.x, c.z - b.z), side = foes.length && R.chance(0.5) ? 1 : -1; return { ...(off > 2.4 ? go(b, c.x, c.z, 2, 0.6) : { wx: 0, wz: Math.sin(s.time * 1.7 + b.id) * 0.35 }), guard: open < 2.2, ...(open < 3.4 && b.deke <= 0 && !b.blown && R.chance(0.1 + 0.1 * k) ? { move: R.pick(['legs', 'cross', 'behind', 'hesi']), side } : {}) };
}
/** Whom a defender should be watching right now, for the arrow at a player's feet: the bird they were given, after any switch, or in a zone whoever is in their part of the floor (zoneStep keeps s.match right for both). Null when their side has the ball. */
export function dutyOf(s, b) {
  if (s.side < 0 || s.side === b.team || s.free || s.tip || s.pause > 0 || s.over || b.out) return null; const C = s.coach[b.team], o = s.ball, foes = s.birds.filter((q) => q.team !== b.team && !q.out); if (!foes.length || o.mode === 'loose' || o.mode === 'net') return null;
  return foes.find((q) => q.id === s.match?.[b.id]) ?? foes[0];
}
