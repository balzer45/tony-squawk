// What a bird likes to do on the court. Skills say how well something goes, tendencies say how often it is tried: 0 never, 50 like anybody else, 100 all the time. Plain rules, no screen.
// They come from a bird's skills and kind, a few well-known birds have some of their own (hoopsLeague.js), and the roster editor can change every one of them (p.td).
import { clamp } from '../core/math.js';
import { LEAN, SKILLS } from './hoopsBuilds.js';

const SK = Object.keys(SKILLS), round = Math.round;
/** id: [name, what more of it means]. */
export const TENDS = {
  shot: ['Shooting', 'Wants the ball and shoots it'], three: ['Threes', 'Shoots from far out'], mid: ['Middle range', 'Shoots from inside the arc'], pull: ['Off the dribble', 'Step backs and shots off the bounce'],
  drive: ['Driving', 'Goes to the hoop with the ball'], dunk: ['Dunks', 'Throws it down instead of laying it in'], floater: ['Floaters', 'Soft shots over the big birds'], post: ['Posting up', 'Backs its defender down'],
  iso: ['One on one', 'Takes its defender on alone'], pick: ['Pick and roll', 'Asks for a screen'], pass: ['Passing', 'Looks for a friend first'], cut: ['Cutting', 'Runs to the hoop without the ball'], crash: ['Second chances', 'Goes after its own side\'s misses'],
  run: ['Fast breaks', 'Sprints ahead as soon as the ball is won'], hustle: ['Getting back', 'Sprints home when the ball is lost'], steal: ['Steals', 'Reaches for the ball'], block: ['Blocks', 'Jumps at shots'], help: ['Helping out', 'Leaves its own bird to stop the ball'], foul: ['Fouls', 'Plays rough'],
};
export const TEND_IDS = Object.keys(TENDS), TEND_GROUPS = { Shooting: ['shot', 'three', 'mid', 'pull'], 'At the hoop': ['drive', 'dunk', 'floater', 'post'], Playmaking: ['iso', 'pick', 'pass', 'cut'], Effort: ['crash', 'run', 'hustle'], Defence: ['steal', 'block', 'help', 'foul'] };
/** From the twelve skills: how much a bird does something follows from how good it is at it, next to everything else it could do instead. */
export function tendFrom(r, pos = 2, b = '') {
  const v = (k) => r[SK.indexOf(k)], best = (v('rim') + v('mid') + v('three')) / 3, all = r.reduce((n, x) => n + x, 0) / r.length, over = (k) => v(k) - LEAN[pos][SK.indexOf(k)] - all, is = (...L) => (L.includes(b) ? 1 : 0), T = {
    shot: 50 + (Math.max(v('rim'), v('mid'), v('three')) - 80) * 1.5 + (all - 74) * 0.8 + 10 * is('creator', 'scorer', 'poster', 'deep') - 12 * is('stopper', 'anchor', 'glass', 'xglove', 'general'), three: 50 + (v('three') - 74) * 1.7 + (v('three') - best) * 0.6 + 8 * is('deep', 'xsniper', 'stretch', 'xstretch', 'wing'), mid: 46 + (v('mid') - 75) * 1.3 + (v('mid') - v('three')) * 0.7 + 8 * is('scorer', 'creator'), pull: 40 + (v('handle') - 72) * 1.1 + (v('mid') - 74) * 0.8 + 8 * is('creator'),
    drive: 48 + (v('rim') - 76) * 1 + (v('handle') - 68) * 0.6 + (v('speed') - 74) * 0.4 + 14 * is('slasher', 'xhops') - 14 * is('deep', 'xsniper', 'stretch'), dunk: 42 + (v('rim') - 76) * 1.1 + (v('speed') + v('power') - 148) * 0.4 + 14 * is('runner', 'xhops') + (pos > 2 ? 8 : 0) - (pos < 1 ? 14 : 0), floater: 44 + (pos < 2 ? 12 : -8) + (v('handle') - 72) * 0.5 + (76 - v('power')) * 0.4, post: (pos > 2 ? 48 : 22) + (v('power') - 78) * 0.9 + (v('mid') - 70) * 0.3 + 24 * is('poster') + 10 * is('bruiser') - 14 * is('stretch', 'xstretch', 'runner'),
    iso: 36 + (v('handle') - 72) * 1.1 + (all - 74) * 1.2 + 12 * is('creator', 'scorer'), pick: 34 + (v('handle') - 68) * 0.9 + (v('pass') - 68) * 0.7 + (pos < 2 ? 8 : 0), pass: 42 + (v('pass') - 70) * 1.3 + 12 * is('general', 'forward', 'xpoint') - 6 * is('scorer', 'deep'), cut: 48 + over('speed') * 0.8 + over('rim') * 0.8 + 10 * is('runner', 'slasher') - 8 * is('xsniper', 'deep'), crash: 40 + (v('board') - 70) * 1 + (pos > 2 ? 6 : 0) + 14 * is('glass'),
    run: 46 + (v('speed') - 74) * 1 + (v('motor') - 74) * 0.4 + 10 * is('runner', 'slasher'), hustle: 48 + (v('motor') - 74) * 0.9 + (v('guard') - 72) * 0.6 + 8 * is('stopper', 'xglove', 'wing'), steal: 44 + (v('guard') - 72) * 1.2 + (pos < 2 ? 6 : -4) + 8 * is('xglove'), block: 38 + (v('protect') - 66) * 1.1 + 6 * is('anchor'), help: 46 + (v('protect') - 68) * 0.6 + (v('guard') - 72) * 0.5 + 8 * is('anchor'), foul: 50 + (v('power') - 76) * 0.5 - (v('guard') + v('protect') - 144) * 0.25,
  }; return Object.fromEntries(TEND_IDS.map((k) => [k, round(clamp(T[k], 2, 98))]));
}
/** Everything a league bird likes, its own wishes on top. */
export const tendsOf = (p) => ({ ...tendFrom(p.r, p.pos, p.b), ...p.td });
/** Only real tendencies, whole and between 0 and 100. Null when nothing is left. */
export function cleanTend(o) { if (!o || typeof o !== 'object') return null; const L = TEND_IDS.filter((k) => Number.isFinite(o[k])).map((k) => [k, round(clamp(o[k], 0, 100))]); return L.length ? Object.fromEntries(L) : null; }
/** On the court: how much more often than usual, as a number to multiply a chance with. 50 is 1, 100 about 2.6 times, 0 as good as never. */
export const often = (v) => { const x = (v - 50) / 50; return x < 0 ? Math.max(0.06, (1 + x) ** 1.2) : 1 + 1.6 * x; };
/** The three things a bird is known for, in words. */
export const knownFor = (T) => TEND_IDS.filter((k) => k !== 'foul').map((k) => [k, T[k]]).sort((a, b) => b[1] - a[1]).slice(0, 3).filter((q) => q[1] > 60).map(([k]) => TENDS[k][0].toLowerCase());
