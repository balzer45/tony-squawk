// The playbook of Flootball: who stands where, who runs which way, and what the coaches would call. No birds and no rules here.
// Places are in yards from the ball: [to the right as the attack sees it, downfield].
import { clamp } from '../core/math.js';
import { late, toGo } from './flootRules.js';

/** In order of importance, so that a smaller team fills them from the front. */
export const ROLES = ['QB', 'C', 'X', 'Z', 'HB', 'LG', 'RG', 'LT', 'RT', 'Y', 'H'], CATCHERS = ['X', 'Z', 'HB', 'Y', 'H'], LINE = ['C', 'LG', 'RG', 'LT', 'RT'];
export const GUARDS = ['MLB', 'CB1', 'CB2', 'NT', 'FS', 'DE1', 'DE2', 'DT', 'OLB', 'SS', 'NB'], FRONT = ['NT', 'DE1', 'DE2', 'DT'];
/** How fast each job is, next to an ordinary party bird. */
export const PACE = { QB: 0.86, C: 0.7, LG: 0.71, RG: 0.71, LT: 0.73, RT: 0.73, X: 0.98, Z: 0.98, H: 0.97, HB: 0.95, Y: 0.88, MLB: 0.88, OLB: 0.89, NT: 0.72, DT: 0.75, DE1: 0.82, DE2: 0.82, CB1: 0.97, CB2: 0.97, NB: 0.96, FS: 0.96, SS: 0.94 };
const line = { C: [0, -0.8], LG: [-1.75, -0.9], RG: [1.75, -0.9], LT: [-3.5, -1], RT: [3.5, -1] };
export const FORMS = {
  spread: { name: 'Shotgun spread', at: { ...line, QB: [0, -5.5], X: [-18, -0.8], Z: [18, -0.8], HB: [2.2, -5.5], Y: [10, -1.6], H: [-10, -1.6] } },
  trips: { name: 'Shotgun trips', at: { ...line, QB: [0, -5.5], X: [-17, -0.8], Z: [19, -1.6], HB: [-2.2, -5.5], Y: [9, -1.6], H: [14, -0.8] } },
  single: { name: 'Singleback', at: { ...line, QB: [0, -1.9], X: [-17, -0.8], Z: [17, -1.6], HB: [0, -7], Y: [5.4, -0.9], H: [-10, -1.6] } },
  iform: { name: 'I formation', at: { ...line, QB: [0, -1.9], X: [-16, -0.8], Z: [15, -1.6], HB: [0, -7.5], Y: [5.4, -0.9], H: [0, -4.8] } },
  goal: { name: 'Goal line', at: { ...line, QB: [0, -1.9], X: [-7.2, -0.9], Z: [8, -1.6], HB: [0, -7], Y: [5.3, -0.9], H: [1.5, -4.5] } },
  kick: { name: 'Field goal', at: { ...line, QB: [1.2, -8.6], X: [-7, -1], Z: [7, -1], HB: [0, -7], Y: [5.2, -0.9], H: [-5.2, -0.9] } },
  punt: { name: 'Punt', at: { ...line, QB: [0, -13.5], X: [-20, -0.8], Z: [20, -0.8], HB: [1.8, -7], Y: [5.2, -0.9], H: [-5.2, -0.9] } },
};
/** Routes, for a bird that starts on side k (1 right, -1 left): corners in yards from where it stood. The last leg goes on, unless the route sits. */
export const ROUTES = {
  go: () => [[0, 45]], option: () => [[0, 8.5]], slant: (k) => [[0, 2.5], [-k * 14, 12]], curl: (k) => [[0, 11.5], [-k * 1.2, 9.5]], hitch: () => [[0, 6.5], [0, 5.4]], out: (k) => [[0, 9.5], [k * 14, 10.5]], dig: (k) => [[0, 12], [-k * 26, 12.5]],
  post: (k) => [[0, 12], [-k * 11, 38]], corner: (k) => [[0, 10.5], [k * 13, 27]], flat: (k) => [[k * 6, 0.8], [k * 18, 3]], drag: (k) => [[-k * 2, 2.5], [-k * 34, 5]], wheel: (k) => [[k * 9, 0.5], [k * 11, 34]], seam: (k) => [[0, 8], [-k * 2, 40]], check: (k) => [[k * 1.5, 1.5], [k * 3, 4.5]], screen: (k) => [[k * 3, -1.5], [k * 9, -1.2]], fade: (k) => [[k * 3, 14], [k * 4, 34]], angle: (k) => [[k * 5, 2.5], [-k * 10, 11]],
};
export const SITS = new Set(['curl', 'hitch', 'check', 'screen']);
const run = (id, name, note, form, o) => ({ id, name, note, form, type: 'run', ...o }), pass = (id, name, note, form, routes, o = {}) => ({ id, name, note, form, type: 'pass', routes, ...o });
/** hole: where the runner aims, in yards from the ball. mesh: when it gets the ball. */
export const PLAYS = Object.fromEntries([
  run('dive', 'Inside zone', 'Straight ahead behind the big ones. A few safe yards', 'single', { hole: 0.9, mesh: 0.55 }), run('power', 'Power', 'Off tackle, with a bird leading the way', 'iform', { hole: 4.6, mesh: 0.65, lead: true }), run('toss', 'Toss sweep', 'Out wide. Big or nothing', 'iform', { hole: 11, mesh: 0.3, toss: true }),
  run('draw', 'Draw', 'Looks like a pass, then hands it off', 'spread', { hole: -0.9, mesh: 1.15, draw: true }), run('counter', 'Counter', 'One step the wrong way, then back', 'single', { hole: -4.4, mesh: 0.85, fake: 1 }), run('option', 'Speed option', 'Run it yourself, or pitch it before they get you', 'spread', { hole: 9, option: true }), run('sneak', 'Quarterback sneak', 'For the last yard', 'goal', { hole: 0.6, sneak: true }),
  pass('slants', 'Slants', 'Quick, and hard to defend up close', 'spread', { X: 'slant', Z: 'slant', H: 'slant', Y: 'slant', HB: 'flat' }), pass('curls', 'Curls', 'Turn round at eleven yards', 'spread', { X: 'curl', Z: 'curl', H: 'hitch', Y: 'hitch', HB: 'check' }), pass('mesh', 'Mesh', 'Two birds cross and shake off their guards', 'spread', { X: 'dig', Z: 'corner', H: 'drag', Y: 'drag', HB: 'flat' }),
  pass('flood', 'Flood', 'Three heights on one side', 'trips', { X: 'post', Z: 'go', H: 'corner', Y: 'flat', HB: 'check' }), pass('smash', 'Smash', 'Short in front, a corner behind it', 'spread', { X: 'hitch', Z: 'hitch', H: 'corner', Y: 'corner', HB: 'check' }), pass('verts', 'Four verticals', 'Everybody deep', 'spread', { X: 'fade', Z: 'fade', H: 'seam', Y: 'seam', HB: 'check' }),
  pass('action', 'Play action', 'Fake the run, then look over the top', 'single', { X: 'post', Z: 'dig', H: 'corner', Y: 'flat', HB: 'check' }, { fake: true }), pass('screen', 'Screen', 'Let them rush, then drop it over their heads', 'spread', { X: 'go', Z: 'go', H: 'seam', Y: 'go', HB: 'screen' }, { screen: true }), pass('texas', 'Texas', 'The runner comes back across the middle', 'trips', { X: 'dig', Z: 'go', H: 'seam', Y: 'out', HB: 'angle' }), pass('outs', 'Sideline outs', 'Catch it and step out to stop the clock', 'trips', { X: 'out', Z: 'out', H: 'curl', Y: 'out', HB: 'check' }),
  pass('fades', 'Goal-line fades', 'High to the corners', 'goal', { X: 'fade', Z: 'fade', Y: 'flat', H: 'flat', HB: 'flat' }), pass('hail', 'Hail Mary', 'Everybody to the end zone, and hope', 'trips', { X: 'go', Z: 'go', H: 'go', Y: 'go', HB: 'check' }, { hail: true }),
  { id: 'punt', name: 'Punt', note: 'Give them the ball, far away', form: 'punt', type: 'punt' }, { id: 'goal', name: 'Field goal', note: 'Three points through the posts', form: 'kick', type: 'goal' }, { id: 'fairkick', name: 'Fair-catch kick', note: 'Three points, and nobody may rush it', form: 'kick', type: 'goal' }, { id: 'point', name: 'Kick the extra point', note: 'One point, nearly certain', form: 'kick', type: 'goal' },
  { id: 'kneel', name: 'Take a knee', note: 'Lose a yard, let the clock run', form: 'goal', type: 'kneel' }, { id: 'spike', name: 'Spike it', note: 'Stops the clock, costs a down', form: 'single', type: 'spike' }, { id: 'deep', name: 'Kick it deep', note: 'As far as it goes', type: 'kick' }, { id: 'squib', name: 'Squib kick', note: 'Low and bouncing, no easy return', type: 'kick' }, { id: 'onside', name: 'Onside kick', note: 'Ten yards, then it is anybody\'s', type: 'kick' }, { id: 'timeout', name: 'Time-out', note: 'Stops the clock', type: 'timeout' },
].map((p) => [p.id, p]));
/** The same plays run to the other side. */
export const FLIPPED = Object.fromEntries(Object.entries(PLAYS).map(([id, p]) => [id, p.hole === undefined ? p : { ...p, hole: -p.hole }]));
/** rush: birds sent besides the front. press: the corners play tight. */
export const COVERS = {
  man: { name: 'Man to man', note: 'Everybody has a bird of their own, one stays deep', kind: 'man', rush: 0 }, press: { name: 'Press man', note: 'Tight at the line. Beats quick passes, loses to deep ones', kind: 'man', rush: 0, press: true }, two: { name: 'Cover 2', note: 'Two deep, five short. Good against the short pass', kind: 'zone', deep: 2, rush: 0 }, three: { name: 'Cover 3', note: 'Three deep, four short. A bit of everything', kind: 'zone', deep: 3, rush: 0 }, four: { name: 'Cover 4', note: 'Four deep. Nothing over the top', kind: 'zone', deep: 4, rush: 0 },
  blitz: { name: 'Blitz', note: 'Two more after the passer. Leaves gaps behind', kind: 'man', rush: 2 }, stack: { name: 'Stop the run', note: 'Everybody close, everybody forward', kind: 'man', rush: 1, stack: true }, prevent: { name: 'Prevent', note: 'Give up yards, never the long one', kind: 'zone', deep: 5, rush: -1 },
  match3: { name: 'Cover 3 match', note: 'Zones that turn into man to man once somebody runs deep', kind: 'zone', deep: 3, rush: 0, match: true }, match4: { name: 'Quarters match', note: 'Four deep who each pick up whoever comes at them', kind: 'zone', deep: 4, rush: 0, match: true }, six: { name: 'Cover 6', note: 'Two share one half of the field, one has the other', kind: 'zone', deep: 3, rush: 0, split: true },
  back: { name: 'Return it', note: 'Block for the returner', kind: 'back' }, block: { name: 'Go for the block', note: 'Everybody at the kicker', kind: 'block' }, timeout: { name: 'Time-out', note: 'Stops the clock', kind: 'timeout' },
};
const RUNS = ['dive', 'power', 'toss', 'draw', 'counter', 'option', 'sneak'], PASSES = ['slants', 'curls', 'mesh', 'flood', 'smash', 'verts', 'action', 'screen', 'texas', 'outs', 'fades', 'hail'], DEFS = ['man', 'press', 'two', 'three', 'four', 'match3', 'match4', 'six', 'blitz', 'stack', 'prevent'];
/** What a coach may choose from, its own idea first. */
export function callsFor(R, t, first) {
  const out = R.outs[t] > 0 && !(R.mode === 'kick' || R.mode === 'free') ? ['timeout'] : []; let L;
  if (t === R.off) L = R.mode === 'kick' ? ['deep', 'squib', 'onside'] : R.mode === 'free' ? ['deep'] : R.mode === 'fair' ? ['fairkick'] : R.mode === 'try' ? ['point', 'sneak', 'dive', 'power', 'option', 'slants', 'fades', 'smash', 'mesh', 'outs', 'action'] : R.mode === 'two' ? ['sneak', 'dive', 'power', 'option', 'toss', 'slants', 'fades', 'smash', 'mesh', 'outs', 'action'] : [...PASSES.filter((p) => p !== 'fades' || R.at > 85), ...RUNS, ...(R.fair && !R.ot && R.at >= 50 ? ['fairkick'] : []), ...(R.at >= 45 ? ['goal'] : []), ...(R.ot ? [] : ['punt']), ...(R.ot ? [] : ['kneel', ...(R.down < 4 ? ['spike'] : [])])];
  else L = R.mode === 'kick' || R.mode === 'free' ? ['back'] : R.mode === 'fair' ? ['back'] : [...DEFS, ...(R.down === 4 || R.mode === 'try' ? ['back', 'block'] : [])];
  return [first, ...L.filter((p) => p !== first), ...out];
}
const pick = (r, W) => { const L = Object.entries(W), sum = L.reduce((a, [, w]) => a + w, 0); let k = r.next() * sum; for (const [id, w] of L) if ((k -= w) <= 0) return id; return L[0][0]; };
/** What the coach of the side with the ball would call. */
export function callAttack(R, r) {
  if (R.mode === 'kick') { const d = R.goals[R.off] - R.goals[1 - R.off]; return R.q === 4 && late(R) && d < 0 ? 'onside' : 'deep'; } if (R.mode === 'free') return 'deep'; if (R.mode === 'fair' || (R.fair && !R.ot && R.at >= 64)) return 'fairkick';
  const lead = R.goals[R.off] - R.goals[1 - R.off], go = toGo(R), left = 100 - R.at, hurry = late(R) && (R.q === 2 || lead < 0) && R.clock > 0, end = R.q === 4 && !R.ot;
  if (R.mode === 'try') return R.ot?.n >= 2 || (end && [-2, -5, 1, 5].includes(lead)) ? pick(r, { dive: 1, power: 1, slants: 2, fades: 2, option: 1, smash: 1 }) : 'point'; if (R.mode === 'two') return pick(r, { dive: 1, power: 1, slants: 2, fades: 2, option: 1, smash: 1 });
  if (end && lead > 0 && late(R) && R.outs[1 - R.off] === 0 && R.clock < (4 - R.down) * 38) return 'kneel';
  if ((hurry || (end && R.clock < 6)) && R.clock < 7 && left <= 38 && lead >= (end ? -3 : -99) && lead <= (end ? 0 : 99)) return 'goal'; if (hurry && R.clock < 7 && left > 38) return 'hail';
  if (R.ot && R.down === 4) { const other = R.goals[1 - R.off], need = R.ot.k ? other - R.goals[R.off] : 0; return R.ot.k && need > 3 ? pick(r, { slants: 1, mesh: 1, smash: 1 }) : 'goal'; }
  if (R.down === 4) { const must = end && lead < 0 && R.clock < R.secs * 0.4; if (left <= 36 && !(must && lead < -3) && !(go <= 1.2 && left < 6 && r.chance(0.5))) return 'goal'; if (must || (go <= 1.3 && R.at > 45 && r.chance(0.6)) || (go <= 4 && left > 36 && left < 45)) return go <= 1.3 ? pick(r, { sneak: 3, dive: 1, power: 1 }) : pick(r, { slants: 2, mesh: 2, outs: 1, curls: go < 11 ? 2 : 0, verts: go > 11 ? 3 : 0 }); return 'punt'; }
  if (hurry && R.run && R.clock < 14 && !R.outs[R.off] && R.down < 3) return 'spike'; if (left <= 6) return pick(r, { dive: 2, power: 2, sneak: go < 1.5 ? 3 : 0, slants: 2, fades: 2, option: 1.5, smash: 1 });
  const air = clamp(0.5 + (go - 7) * 0.045 + (R.down === 3 ? 0.12 : 0) + (hurry ? 0.4 : 0) - (end && lead > 0 ? 0.25 : 0), 0.08, 0.96);
  if (r.next() < air) return pick(r, { slants: go < 9 ? 2.4 : 1, curls: 2, mesh: 2, flood: 1.7, smash: 1.6, verts: go > 8 ? 1.8 : 0.9, action: hurry ? 0.2 : 1.6, screen: 1.1, texas: 1.4, outs: hurry ? 3 : 1.3 }); return pick(r, { dive: 2.4, power: 2, toss: 1.2, draw: go > 7 ? 1.5 : 0.7, counter: 1.3, option: 1.2, sneak: go < 1.3 ? 3 : 0 });
}
export function callDefence(R, r) {
  if (R.mode === 'kick' || R.mode === 'free' || R.mode === 'fair') return 'back'; const go = toGo(R), left = 100 - R.at, lead = R.goals[1 - R.off] - R.goals[R.off];
  if (R.mode === 'try') return 'block'; if (R.down === 4 && (go > 4 || left < 36)) return left < 38 ? (r.chance(0.4) ? 'block' : 'back') : 'back'; if (late(R) && lead > 0 && left > 40) return pick(r, { prevent: 2, four: 2, three: 1 }); if (left < 8 || go < 2) return pick(r, { stack: 3, press: 2, man: 1, blitz: 1 });
  return pick(r, go > 8 ? { two: 1.5, three: 1.3, four: 1, match3: 0.9, match4: 0.9, six: 0.7, man: 1.4, blitz: 1.1, prevent: 0.2 } : { man: 2, press: 1, two: 1.3, three: 1.2, match3: 0.8, six: 0.4, blitz: 1.1, stack: R.down === 1 ? 1 : 0.7, four: 0.6 });
}
