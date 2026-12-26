// When a computer bird runs flat out, and when it saves its breath. A sprint has to be worth it: home when the ball is lost, ahead when it is won, to a ball nobody has, at somebody about to shoot, behind a defender who fell asleep.
// Breath comes back in seconds, legs only on the bench, so somebody who is tired wants a better reason. No rendering.
import { clamp } from '../core/math.js';
import { FLOOR } from './hoops.js';
import { likes } from './hoopsSliders.js';
import { running } from './hoopsPlays.js';

const hyp = Math.hypot, flat = (b, h) => hyp(h.x - b.x, h.z - b.z), { ARC } = FLOOR;
/** How badly this bird is needed somewhere else right now, 0 to 1, and why. K: the court. */
export function urge(s, b, K) {
  const o = s.ball, T = b.team, h = K.hoops[T], home = K.hoops[1 - T], H = o.by >= 0 ? s.birds[o.by] : null, foes = K.foes(s, b), late = s.time - (s.wonAt ?? -9);
  if (s.pause > 0 || s.free || s.tip || s.over || b.aim || b.slam) return [0, ''];
  if (!H && o.mode === 'loose' && !s.inb) { const d = hyp(o.x - b.x, o.z - b.z), first = s.birds.filter((q) => q !== b && !q.out && hyp(q.x - o.x, q.z - o.z) < d).length; if (first < 3 && d < 16) return [0.95, 'loose']; }
  if (o.mode === 'net' && o.last >= 0 && s.birds[o.last].team === T && !s.inb) return [flat(b, home) > 24 ? 0.85 : 0.2, 'home'];   // it went in: turn round and get back
  const theirs = s.side >= 0 && s.side !== T;
  if (theirs && (o.mode === 'shot' || o.missed) && flat(b, home) > 5) return [0.9, 'loose'];
  if (theirs) {
    const mine = flat(b, home), ball = flat(H ?? o, home), man = s.birds[s.match?.[b.id]] ?? H, gap = man ? hyp(man.x - b.x, man.z - b.z) : 9;
    if (s.inb) return [mine > 32 ? 0.9 : mine > 20 ? 0.6 : 0, 'home'];
    // the ball is between this bird and its own hoop: everything it has
    if (mine > ball - 1 && mine > 7 && gap > 3) return [ball < 34 ? 1 : 0.85, 'home'];
    if (man && man !== H && mine > flat(man, home) + 1.5 && mine > 9) return [0.9, 'home'];
    if (!s.front && mine > ARC + 6) { const ahead = foes.some((f) => flat(f, home) < mine - 2), push = H && H.speed > 6; return [ahead ? 0.92 : push ? 0.8 : 0.42, 'home']; }
    if (man && man === H && gap > 4.2 && ball < ARC + 3) return [H.aim ? 0.98 : 0.86, 'close'];
    if (man && man !== H && o.mode === 'pass' && o.to === man.id && gap > 3.6 && flat(man, home) < ARC + 3) return [0.95, 'close'];
    if (man && gap > 7) return [0.55, 'close']; return [0.1, ''];
  }
  if (s.side === T) {
    if (s.inb) return [0.1, '']; const up = (b.x - (H ?? o).x) * h.dx, d = flat(b, h);
    if (H === b) return running(s, b, h) ? [0.95, 'break'] : [!s.front || d > ARC + 6 ? (s.bring > 5.5 ? 0.6 : 0.12) : (s.nearest(b, foes)?.d ?? 9) > 3 && d < ARC + 3 && d > 5 ? 0.62 : 0.3, 'drive'];
    if (o.mode === 'shot') return [0.3, '']; const back = foes.filter((f) => (f.x - b.x) * h.dx > -1).length;
    if (!s.front && late < 5 && d > ARC) return [up > -8 && back <= 2 ? 0.93 : 0.6, 'break'];   // fill a lane while the other side is still turning round
    const J = s.coach[T].flow?.jobs[b.id]; if (b.mind.cut > s.time || J?.k === 'cut' || J?.k === 'back' || J?.k === 'give' || (J?.k === 'use' && J.st === 'go')) return [0.72, 'cut']; if (b.x * h.dx < -4) return [0.34, '']; return [0.12, ''];
  }
  return [0.1, ''];
}
/** Does it run? Asked every tick. */
export function effort(s, b, K) {
  const M = b.mind; if (b.blown || b.wind < 0.06) return (M.run = false); const [need, why] = urge(s, b, K); if (need <= 0) return (M.run = false);
  const wish = why === 'break' || why === 'drive' || why === 'cut' ? 'run' : 'hustle', close = s.period >= s.deal.periods && s.clock < s.deal.secs * 0.4 && Math.abs(s.goals[0] - s.goals[1]) < 8 ? 0.06 : 0, will = need * (0.72 + 0.28 * b.skill) * (why === 'loose' ? 1 : likes(s, b, wish) ** 0.22) + close;
  const price = 0.36 + 0.3 * (1 - b.wind) ** 1.5 + 0.35 * clamp((0.5 - (b.energy ?? 1)) / 0.5, 0, 1) - (M.run ? 0.14 : 0); M.run = will > price; if (M.run) M.why = why; return M.run;
}
