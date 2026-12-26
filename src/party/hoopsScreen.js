// The pick and roll, from both sides: what the defence does about a screen on the ball (drop, switch, hedge, trap, force wide), who takes the roller, and what the bird with the ball makes of it. No rendering.
//   coach.pick, on the side that defends: { by: the screener, hand: the ball, own: who guards the ball, big: who guards the screener, cov, under, st: 'on' | 'used', t, side }
import { clamp } from '../core/math.js';
import { FLOOR, note, slamRange } from './hoops.js';
import { likes } from './hoopsSliders.js';

const { HX, ARC, CX, CZ, LINE } = FLOOR, hyp = Math.hypot, dist = (p, q) => hyp(p.x - q.x, p.z - q.z), flat = (b, h) => hyp(h.x - b.x, h.z - b.z);
export const COVER = ['', 'drop', 'switch', 'hedge', 'trap', 'wide'], WORDS = { drop: 'Drops back', switch: 'Switch!', hedge: 'Hedge!', trap: 'Trap!', wide: 'Force wide' };
const size = (b) => b.S.dash * b.S.steady * b.S.reach, feet = (b) => b.S.speed * b.S.turn;
/** What suits this pair of defenders against this pair: a list of [way, how good]. */
export function weigh(C, H, p, own, big, home) {
  const deep = (H.gift?.deep ?? 1) * (0.85 + 0.15 * H.S.steady), small = clamp(size(p) / size(own) - 1.15, 0, 1), slow = clamp(feet(H) / feet(big) - 1.1, 0, 1), hot = H.fire > 0 || H.streak >= 3 ? 1 : 0, d = flat(H, home), pop = (p.gift?.deep ?? 1) > 1.08 ? 0.5 : 0;
  return [['drop', 1.5 - (deep - 1) * 3 - hot * 0.6 - pop], ['switch', 0.9 - small * 3 - slow * 2.4 + pop * 0.6 + (d > ARC + 4 ? -0.4 : 0)], ['hedge', 0.7 + (deep - 1) * 1.6 - slow * 0.6 + hot * 0.3], ['trap', 0.25 + hot * 1.1 + (deep - 1)], ['wide', Math.abs(H.z) > 6 ? 0.95 : -1]].map(([k, v]) => [k, Math.max(0.02, v - (C.burn?.[k] ?? 0) * 0.35)]);
}
/** Watches for a screen on the ball and keeps the answer going. t: the side that defends. Called every tick. */
export function readPick(s, t, dt) {
  const C = s.coach[t], o = s.ball, H = o.by >= 0 ? s.birds[o.by] : null, home = { x: t ? HX : -HX, z: 0 }; let P = C.pick;
  if (P) {
    P.t += dt; const p = s.birds[P.by], q = s.birds[P.hand]; if (o.mode === 'net' && o.last >= 0 && (o.last === P.hand || o.last === P.by) && !P.paid) { P.paid = true; C.burn[P.cov] = (C.burn[P.cov] ?? 0) + 1; }
if (P.st === 'on' && P.set && (!p.screen || (q.z - p.z) * P.side > 0.9)) { P.st = 'used'; P.t = 0; } if (p.screen) P.set = true;
    if (s.side === t || s.side < 0 || s.free || s.inb || s.tip || (o.by >= 0 && o.by !== P.hand && o.mode !== 'net') || P.t > (P.st === 'on' ? (p.screen ? 12 : 3.6) : P.cov === 'trap' ? 2.2 : 2.6) || (o.mode !== 'held' && P.st === 'on')) { if (!P.paid && P.st === 'used' && C.burn[P.cov]) C.burn[P.cov] = Math.max(0, C.burn[P.cov] - 0.25); C.pick = null; }
    return;
  }
  if (!H || H.team === t || C.zone || s.free || s.inb || !s.front || H.aim || H.slam || flat(H, home) > ARC + 8) return; const Q = s.coach[1 - t].play, by = s.birds.find((b) => b.team !== t && b !== H && !b.out && dist(b, H) < 6 && (b.screen || (Q?.kind === 'pick' && Q.by === b.id && Q.st === 'go' && dist(b, H) < 5))); if (!by) return;
  const M = s.match ?? {}, D = s.birds.filter((b) => b.team === t && !b.out), own = D.find((b) => M[b.id] === H.id), big = D.find((b) => M[b.id] === by.id); if (!own || !big || own === big || dist(own, by) > 5) return;
  let cov = COVER[C.pnr]; if (!cov) { const L = weigh(C, H, by, own, big, home); let n = s.rng.next() * L.reduce((a, q) => a + q[1] ** 2, 0); for (const [k, v] of L) if ((n -= v ** 2) <= 0) { cov = k; break; } cov ||= 'drop'; }
  const deep = H.gift?.deep ?? 1; C.pick = { by: by.id, hand: H.id, own: own.id, big: big.id, cov, under: cov === 'drop' && flat(H, home) > ARC && deep < 0.96 && H.fire <= 0, st: 'on', set: !!by.screen, t: 0, side: Math.sign(by.z - own.z) || 1 }; s.covers ??= {}; s.covers[cov] = (s.covers[cov] ?? 0) + 1;
  if (big.human < 0) note(big, WORDS[cov], '#ffe9a8'); if (own.human < 0 && s.rng.chance(clamp(0.1 + 0.3 * own.skill * own.S.turn, 0, 0.6))) own.hug = 1.4;
}
/** Trading birds is done the moment the screen is there. */
export function tradePick(s, t) { const C = s.coach[t], P = C.pick; if (!P || P.cov !== 'switch' || P.done) return; const p = s.birds[P.by]; if (!(p.screen || P.st === 'used')) return; const own = s.birds[P.own], big = s.birds[P.big]; if (P.st === 'on' && dist(own, p) > 2.4 && P.t < 1) return; P.done = true; [s.match[P.own], s.match[P.big]] = [P.by, P.hand]; if (own.human < 0) note(own, 'Switch!', '#ffe9a8'); }
/** A defender's place while a screen on the ball is on. Null: nothing special, carry on. */
export function coverPick(s, b, holder, home) {
  const C = s.coach[b.team], P = C.pick; if (!P || P.hand !== holder.id || P.cov === 'switch') return null; const p = s.birds[P.by], d = flat(holder, home) || 1, ux = (home.x - holder.x) / d, uz = (home.z - holder.z) / d;
  if (b.id === P.own) {
    if (P.cov === 'wide' && P.st === 'on') { const z = -Math.sign(holder.z || 1); return { m: holder, x: holder.x + ux * 1.1, z: holder.z + uz * 1.1 + z * 1.6, on: true }; }   // between the ball and the middle
    if (P.under && dist(b, holder) > 2.4) return { m: holder, x: holder.x + ux * 3, z: holder.z + uz * 3, on: true, under: true }; return null;
  }
  if (b.id === P.big) {
    if (P.cov === 'drop' || P.cov === 'wide') {
      const roll = flat(p, home), gap = clamp(d * 0.42, 2, 5.4), deep = d - gap < 2.4; let x = holder.x + ux * gap, z = holder.z + uz * gap; if (P.st === 'on') { x = p.x + (home.x - p.x) * 0.36; z = p.z + (home.z - p.z) * 0.36; } else if (roll < d) { const k = clamp((d - roll) / 6, 0, 0.55); x += (p.x - x) * k; z += (p.z - z) * k; }   /* never let the roller get behind */ if (P.cov === 'wide') z = clamp(z, Math.min(holder.z * 0.4, holder.z), Math.max(holder.z * 0.4, holder.z)); return { m: P.st === 'used' && d < roll + 1 ? holder : p, x, z, on: P.st === 'used' && (d < 8 || deep) };
    }
    if (P.cov === 'hedge' && !(P.st === 'used' && P.t > 0.75) || P.cov === 'trap') { const v = hyp(holder.vx, holder.vz), out = P.st === 'on' && !p.screen ? 0 : 1; if (!out) return { m: p, x: p.x + ux * 1.6, z: p.z + uz * 1.6, on: false }; const lx = v > 2 ? holder.vx / v : ux, lz = v > 2 ? holder.vz / v : uz, side = P.cov === 'trap' ? 1.5 : 1.9; return { m: holder, x: holder.x + lx * side + ux * 0.8, z: holder.z + lz * side + uz * 0.8, on: true }; } return null;
  }
  // somebody else has the roller while two are busy with the ball: whoever stands closest to its way in
  if (P.st === 'used' && P.cov !== 'wide' && flat(p, home) < 9 && b.human < 0) { const big = s.birds[P.big]; if (dist(big, p) < 2.6) return null; const at = { x: p.x + (home.x - p.x) * 0.45, z: p.z + (home.z - p.z) * 0.45 }, tag = s.birds.filter((q) => q.team === b.team && q.id !== P.own && q.id !== P.big && q.human < 0 && !q.out && q.stun <= 0).sort((m, n) => dist(m, at) - dist(n, at) || m.id - n.id)[0]; if (tag === b) return { m: p, x: at.x, z: at.z, on: false, tag: true }; }
  return null;
}

// ---------- with the ball
/** What the other side does against the screen of this play, or ''. */
export const facing = (s, team) => s.coach[1 - team].pick?.cov ?? '';
/** Round the screen, and then the read: the roller if they are free, the pop, a jumper when the big one hangs back, the way to the hoop when nobody is in it. Null: play on. */
export function useScreen(s, b, h, foes, open, tools) {
  const { go, lane, shotOk } = tools, Q = s.coach[b.team].play, m = s.birds[Q.by], R = s.rng, k = b.skill, d = flat(b, h), cov = facing(s, b.team), room = Math.min(9, ...foes.filter((f) => f.stun <= 0).map((f) => dist(f, m))), way = lane(b, m, foes), r = flat(m, h);
  if (Q.st === 'go') { const f = foes.find((q) => s.match?.[q.id] === b.id); return { wx: 0, wz: Q.side * (dist(b, m) > 4 ? 0.1 : 0.32), guard: open < 2.2, ...(f && dist(f, b) < 3 && b.deke <= 0 && R.chance(0.08) ? { move: R.pick(['legs', 'cross']), side: Q.side } : {}) }; }   // set the defender up: lean the other way first
  if (Q.st === 'set') return (m.z - b.z) * Q.side < 1.2 ? go(b, m.x - h.dx * 0.7, m.z - Q.side * 2.1, 0) : go(b, m.x + h.dx * 4, m.z - Q.side * 2.7, 0);
  const two = foes.filter((f) => f.stun <= 0 && dist(f, b) < 3.2).length > 1, free = way > 1.15 && room > (r < 5 ? 1.7 : 2.3);
  if (free && Q.t > 0.18 && R.chance((two ? 0.6 : 0.24) + 0.35 * k)) { const up = r < 5.5 && room > 1.5 && m.S.jump > 1.05 && R.chance(0.35); s.pockets = (s.pockets ?? 0) + 1; return { ...go(b, m.x, m.z), ...(up ? { lob: true } : { pass: true, how: way < 2.2 ? 'bounce' : 'chest' }) }; }
  if (two && cov !== 'drop') return null; if (d > slamRange(b) && d < ARC + 1.8 && open > (cov === 'drop' ? 2.6 : 3.2) && shotOk && R.chance((d > ARC ? 0.26 * likes(s, b, 'three') : 0.13 * likes(s, b, 'mid')) + 0.22 * k)) return { ...go(b, h.x, h.z), shoot: true }; return null;
}
/** Where the screener goes afterwards. */
export function after(s, b, H, h, Q, go) {
  const cov = facing(s, b.team), z = Q.side; if (Q.roll === 'fade') { if (dist(b, H) > 4) b.wants = 0.3; return go(b, h.x - h.dx * 9.4, h.z + z * 8.6, 1); }
  const short = (cov === 'trap' || cov === 'hedge') && flat(H, h) > 7; if (short && Q.t < 1.1) { b.wants = 0.3; return go(b, h.x - h.dx * LINE, h.z + z * 1.4, 1); } if (H.human >= 0) { b.wants = 0.3; if (flat(b, h) < 5) b.askUp = 0.3; } return go(b, h.x - h.dx * 1.7, h.z + z * 0.9, 0.6);
}
