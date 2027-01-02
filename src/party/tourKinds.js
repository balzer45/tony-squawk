// What a tour is made of, for every sport where each bird plays for itself: the calendar, the skills, the numbers people talk about, and how a round goes when nobody plays it. tour.js runs the year, tourCareer.js a life on it.
import { clamp } from '../core/math.js';

const round = Math.round, k01 = (v) => clamp((v - 55) / 44, 0, 1), m = (v) => round(v * 1000) / 1000, per = (n, d) => (n / Math.max(1, d)).toFixed(1);
/** Reads a value off a row of measured ones. */
const at = (xs, ys, x) => { if (x <= xs[0]) return ys[0]; for (let i = 1; i < xs.length; i++) if (x <= xs[i]) return ys[i - 1] + ((ys[i] - ys[i - 1]) * (x - xs[i - 1])) / (xs[i] - xs[i - 1]); return ys.at(-1); };
const bell = (rng) => (rng.next() + rng.next() + rng.next() + rng.next() - 2) * 1.732;   // spread 1
const SKILL = [0.15, 0.3, 0.45, 0.6, 0.7, 0.8, 0.9, 0.97];
/** What a tournament is worth. pts: for the winner; purse: feathers for the winner in a career. */
export const RANKS = { small: { name: 'A small one', pts: 250, purse: 120 }, big: { name: 'A big one', pts: 1000, purse: 240 }, major: { name: 'One of the four that count', pts: 2000, purse: 420 }, finals: { name: 'Only for the best eight', pts: 1500, purse: 420 } };

const ace = {
  id: 'ace', file: 'tennis', game: 'tennis', name: 'Flamin-Ace', tour: 'The Racket Tour', format: 'draw', pros: 64, one: 'match', many: 'matches', biome: 'garden',
  calendar: [
    ['New Year Puddle Cup', 'small', { court: 'hard' }], ['The Lagoon Open', 'major', { court: 'hard' }], ['Frozen Pond Classic', 'small', { court: 'ice' }], ['Boardwalk Masters', 'big', { court: 'hard' }], ['Clay Pigeon Cup', 'small', { court: 'clay' }], ['Red Mud Masters', 'big', { court: 'clay' }], ['The Terracotta', 'major', { court: 'clay' }],
    ['Garden Party Trophy', 'small', { court: 'lawn' }], ['The Lawn', 'major', { court: 'lawn' }], ['Bouncy Castle Cup', 'small', { court: 'rubber' }], ['Sunset Masters', 'big', { court: 'hard' }], ['Neon Nights Open', 'major', { court: 'hard' }], ['Harvest Masters', 'big', { court: 'clay' }], ['The Last Eight', 'finals', { court: 'hard' }],
  ], size: { small: 16, big: 32, major: 32, finals: 8 },
  lens: [['tie', 'Tiebreak to seven', 'About three minutes'], ['short', 'First to two games', 'About five minutes'], ['four', 'First to four games', 'A quarter of an hour'], ['set', 'A whole set', 'Six games. Sit down for this one']], len0: 'short', lenName: 'Matches you play',
  skills: { speed: 'Footwork', reach: 'Reach', power: 'Power', touch: 'Touch', fire: 'Nerve' }, weigh: { speed: 26, reach: 20, power: 22, touch: 20, fire: 12 },
  groupsOf: { legs: ['Legs', ['speed', 'reach']], arm: ['Racket', ['power', 'touch']], head: ['Head', ['fire', 'touch']] },
  cols: ['m', 'w', 'ace', 'win', 'hot', 'save'], line: (t) => `${t.w} won, ${t.m - t.w} lost, ${t.ace} aces, ${t.win} winners`,
  perks: { serve: ['Thunder serve', 'power', 'Serve aces', (t) => t.ace, [12, 60, 180]], paint: ['Line painter', 'touch', 'Hit winners', (t) => t.win, [80, 400, 1200]], dive: ['Acrobat', 'reach', 'Save balls with a dive', (t) => t.save, [15, 80, 240]], legs: ['Long legs', 'speed', 'Win matches', (t) => t.w, [10, 60, 180]], cold: ['Cold blood', 'fire', 'Play hot shots', (t) => t.hot, [25, 130, 400]], wall: ['Brick wall', 'reach', 'Play matches', (t) => t.m, [15, 90, 260]], steady: ['Steady wing', 'touch', 'Win more matches', (t) => t.w, [15, 75, 220]] },
  wishes: [['ace', 2, 'Serve % ace', 'Serve % aces'], ['win', 9, 'Hit % winner', 'Hit % winners'], ['save', 1, 'Save % ball with a dive', 'Save % balls with a dive'], ['hot', 2, 'Play % hot shot', 'Play % hot shots'], ['w', 1, 'Win the match']],
  mods: (r) => ({ vMax: m(1 + 0.22 * k01(r.speed)), draftTime: m(1 - 0.35 * k01(r.reach)), draftDrag: m(1 - 0.3 * k01(r.reach)), boostMul: m(1 + 0.45 * k01(r.power)), slideRetain: m(1 + 0.45 * k01(r.touch)), driftChargeRate: m(1 + 0.6 * k01(r.fire)) }),
  extra: (e, len) => ({ tennis: { len, wild: true, two: false, together: false, whole: true, court: e.court } }),
  /** A match nobody watches. a and b: how strong they are that day. */
  sim(rng, a, b, len) { const w = rng.chance(1 / (1 + Math.exp(-(a - b) / 5.5))) ? 0 : 1, N = { tie: 7, short: 2, four: 4, set: 6 }[len] ?? 2, low = clamp(round(N * (0.72 - Math.abs(a - b) * 0.02) + bell(rng) * N * 0.24), 0, N - 1), s = w ? [low, N] : [N, low], stat = (o, won) => ({ m: 1, w: won ? 1 : 0, ace: Math.max(0, round(N * 0.3 + (o - 74) * 0.05 + bell(rng))), win: Math.max(0, round(N * 2.6 + (o - 74) * 0.1 + bell(rng) * 2)), hot: rng.int(0, 3), save: rng.int(0, 2) }); return { w, score: s, stat: [stat(a, !w), stat(b, !!w)] }; },
  book: (s, b) => ({ m: 1, w: s.goals[b.team] > s.goals[1 - b.team] ? 1 : 0, ace: b.stat.ace, win: b.stat.win, hot: b.stat.hot, save: b.stat.save }),
};
const HARD = [-0.31, -0.12, -0.12, -0.37, 0.25, 0.19, -0.68, 0.16, 0.07, 0.72, -0.06, 0.1, 0.41, -0.09, -0.06, 0.03, 0.03, 0.25];   // how the eighteen holes differ from the average one, measured with rivals of every kind
const tee = {
  id: 'tee', file: 'golf', game: 'golf', name: 'Flamingolf', tour: 'The Seven Seas Tour', format: 'field', low: true, pros: 60, one: 'round', many: 'rounds', group: 4, biome: 'boardwalk',
  calendar: [
    ['Driftwood Classic', 'small', { from: 0 }], ['Pelican Pro-Am', 'small', { from: 3 }], ['The Island Invitational', 'big', { from: 6 }], ['The Jacket', 'major', { from: 9 }], ['Coconut Championship', 'small', { from: 12 }], ['The Players of the Pond', 'big', { from: 15 }], ['The Long One', 'major', { from: 0 }],
    ['Windmill Trophy', 'small', { from: 9 }], ['National Open', 'major', { from: 3 }], ['Seashell Classic', 'big', { from: 12 }], ['The Old Links', 'major', { from: 6 }], ['Harbor Championship', 'big', { from: 15 }], ['The Last Eight', 'finals', { from: 0 }],
  ], size: { small: 32, big: 48, major: 48, finals: 8 }, rounds: { small: 2, big: 2, major: 3, finals: 2 },
  lens: [[3, '3 holes a round', 'About four minutes'], [6, '6 holes a round', ''], [9, '9 holes a round', ''], [18, '18 holes a round', 'Exactly as long as the real thing']], len0: 3, lenName: 'Rounds you play',
  skills: { power: 'Driving', touch: 'Clean contact', spin: 'Spin', rough: 'Bad lies', putt: 'Putting' }, weigh: { power: 26, touch: 24, spin: 12, rough: 14, putt: 24 },
  groupsOf: { range: ['Driving range', ['power', 'touch']], green: ['Putting green', ['putt', 'spin']], sand: ['Bunker', ['rough', 'spin']] },
  cols: ['m', 'holes', 'over', 'bird', 'eagle', 'one', 'pars'], line: (t) => `${t.bird} birdies, ${t.eagle} eagles, ${t.one ? `${t.one} in one, ` : ''}${t.holes ? `${t.over > 0 ? '+' : ''}${((t.over / t.holes) * 18).toFixed(1)} on eighteen holes` : 'no rounds'}`,
  perks: { bomb: ['Long wing', 'power', 'Make eagles', (t) => t.eagle, [4, 20, 60]], clean: ['Silent swing', 'touch', 'Make par', (t) => t.pars, [30, 160, 480]], hoover: ['Ball magnet', 'putt', 'Make birdies', (t) => t.bird, [25, 140, 420]], sand: ['Sand bather', 'rough', 'Finish holes', (t) => t.holes, [60, 330, 1000]], back: ['Yo-yo', 'spin', 'Play rounds', (t) => t.m, [12, 70, 200]], wind: ['Wind reader', 'spin', 'Make more eagles', (t) => t.eagle, [6, 30, 90]], magic: ['Magic wand', 'putt', 'Make more birdies', (t) => t.bird, [40, 200, 600]] },
  wishes: [['bird', 1, 'Make % birdie', 'Make % birdies'], ['pars', 1, 'Make par on % hole', 'Make par on % holes'], ['under', 1, 'Finish the round under par'], ['clean', 1, 'No hole worse than one over par']],
  mods: (r) => ({ boostMul: m(1 + 0.35 * k01(r.power)), slideRetain: m(1 + 0.5 * k01(r.touch)), grip: m(1 + 0.35 * k01(r.spin)), offroad: m(1 + 0.7 * k01(r.rough)), draftTime: m(1 - 0.35 * k01(r.putt)), draftDrag: m(1 - 0.3 * k01(r.putt)), tankMax: m(1 + 0.3 * k01(r.power)) }),
  /** Where a round begins. Every day has other holes. */
  tee: (e, r, len) => (len >= 18 ? 0 : (e.from + r * len) % 18), extra: (e, len, r) => ({ round: { from: tee.tee(e, r, len), holes: len } }),
  sim(rng, k, e, len, r) { const mean = at(SKILL, [1.58, 0.7, 0.2, -0.3, -0.52, -0.78, -0.95, -1.01], k) + 0, sd = at(SKILL, [1.7, 1.5, 1.2, 0.83, 0.73, 0.65, 0.55, 0.48], k), from = tee.tee(e, r, len), t = tee.none(); for (let i = 0; i < len; i++) tee.note(t, clamp(round(mean + HARD[(from + i) % 18] + bell(rng) * sd), -2, 5), false); t.m = 1; return { n: t.over, stat: t }; },
  none: () => ({ m: 0, holes: 0, over: 0, bird: 0, eagle: 0, one: 0, pars: 0, worst: -9 }), note(t, v, one) { t.holes++; t.over += v; if (v === -1) t.bird++; if (v < -1) t.eagle++; if (v === 0) t.pars++; if (one) t.one++; t.worst = Math.max(t.worst, v); },
  book(s, b, par) { const t = tee.none(); b.card.forEach((n, i) => tee.note(t, n - par((s.round?.from ?? s.game.round.from) + i), n === 1)); t.m = 1; t.under = t.over < 0 ? 1 : 0; t.clean = t.worst <= 1 ? 1 : 0; return t; }, count: (t) => t.over, show: (n) => (n === 0 ? 'E' : n > 0 ? `+${n}` : `−${-n}`),
};
const POINTS = { dash: [572, 670, 730, 805, 854, 917, 944, 977], long: [510, 603, 674, 782, 820, 880, 906, 927], shot: [795, 815, 835, 845, 858, 869, 875, 879], high: [681, 735, 765, 825, 845, 884, 898, 905], quarter: [848, 860, 870, 879, 888, 893, 900, 908], hurdles: [701, 790, 846, 893, 934, 956, 992, 1037], discus: [680, 716, 755, 782, 813, 832, 838, 842], vault: [645, 709, 768, 816, 853, 884, 914, 930], spear: [624, 660, 699, 737, 757, 779, 798, 810], mile: [827, 850, 872, 886, 888, 890, 892, 894] };   // measured, by skill
const ten = {
  id: 'ten', file: 'deca', game: 'decathlon', name: 'Beakathlon', tour: 'The Golden Knee Series', format: 'field', low: false, pros: 40, one: 'meeting', many: 'meetings', group: 8, biome: 'boardwalk',
  calendar: [
    ['Frost Meeting', 'small', { three: ['dash', 'high', 'shot'] }], ['Spring Relays', 'small', { three: ['quarter', 'long', 'discus'] }], ['Harbor Games', 'big', { three: ['hurdles', 'vault', 'spear'] }], ['The Continental', 'major', { three: ['dash', 'long', 'spear'] }], ['Night of the Long Legs', 'small', { three: ['mile', 'high', 'discus'] }], ['Golden Knee Gala', 'big', { three: ['hurdles', 'long', 'shot'] }],
    ['The Championships', 'major', { three: ['quarter', 'vault', 'spear'] }], ['Mountain Meeting', 'small', { three: ['dash', 'vault', 'discus'] }], ['City Games', 'big', { three: ['hurdles', 'high', 'spear'] }], ['The World Games', 'major', { three: ['dash', 'long', 'discus'] }], ['Autumn Classic', 'small', { three: ['mile', 'long', 'shot'] }], ['The Laurels', 'major', { three: ['hurdles', 'vault', 'shot'] }], ['The Last Eight', 'finals', { three: ['dash', 'high', 'spear'] }],
  ], size: { small: 16, big: 24, major: 24, finals: 8 }, rounds: { small: 1, big: 1, major: 2, finals: 1 }, fresh: true,
  lens: [[3, 'Three events', 'A race, a jump and a throw'], [5, 'Five events', 'One of the two days'], [10, 'All ten events', 'The real thing, two days in one']], len0: 3, lenName: 'Meetings you play',
  skills: { speed: 'Speed', start: 'Quick start', jump: 'Jumping', throw: 'Throwing', wind: 'Stamina', form: 'Form' }, weigh: { speed: 24, start: 10, jump: 22, throw: 18, wind: 12, form: 14 },
  groupsOf: { track: ['Track', ['speed', 'start']], pit: ['Sand pit', ['jump', 'form']], cage: ['Throwing circle', ['throw', 'form']], hills: ['Hill runs', ['wind', 'speed']] },
  cols: ['m', 'evs', 'pts', 'nine', 'first', 'top'], line: (t) => `${per(t.pts, t.evs)} points an event, ${t.first} events won, best meeting ${t.top}`, best: ['top'],
  perks: { jet: ['Jet knees', 'speed', 'Win events', (t) => t.first, [5, 30, 90]], spring: ['Bed springs', 'jump', 'Score 900 in an event', (t) => t.nine, [6, 40, 130]], sling: ['Sling', 'throw', 'Finish events', (t) => t.evs, [25, 140, 420]], lung: ['Third lung', 'wind', 'Finish meetings', (t) => t.m, [8, 45, 130]], pose: ['Perfect pose', 'form', 'Collect points', (t) => t.pts, [15000, 90000, 280000]], blocks: ['Springy start', 'start', 'Win more events', (t) => t.first, [8, 40, 120]], arc: ['High arc', 'throw', 'Score 900 more often', (t) => t.nine, [8, 50, 160]] },
  wishes: [['nine', 1, 'Score 900 in an event'], ['first', 1, 'Win an event of your group'], ['eight', 2, 'Score 800 in % event', 'Score 800 in % events'], ['valid', 1, 'No event without a result']],
  mods: (r) => ({ vMax: m(1 + 0.14 * k01(r.speed)), accelMul: m(1 + 0.4 * k01(r.start)), gravity: m(1 - 0.12 * k01(r.jump)), glideGravity: m(1 - 0.12 * k01(r.jump)), boostMul: m(1 + 0.4 * k01(r.throw)), grip: m(1 + 0.2 * k01(r.throw)), tankMax: m(1 + 0.4 * k01(r.wind)), driftChargeRate: m(1 + 0.4 * k01(r.wind)), slideRetain: m(1 + 0.4 * k01(r.form)) }),
  list: (e, len) => (len >= 10 ? Object.keys(POINTS) : len >= 5 ? (e.three.includes('dash') || e.three.includes('quarter') ? ['dash', 'long', 'shot', 'high', 'quarter'] : ['hurdles', 'discus', 'vault', 'spear', 'mile']) : e.three), extra: (e, len) => ({ list: ten.list(e, len) }),
  sim(rng, k, e, len) { const L = ten.list(e, len), pts = L.map((id) => Math.max(0, round(at(SKILL, POINTS[id], k) + bell(rng) * 40))); return { n: pts.reduce((a, b) => a + b, 0), stat: ten.tell(pts, rng.chance(0.05 + k * 0.4) ? 1 : 0) }; },
  tell: (pts, first) => { const n = pts.reduce((a, b) => a + b, 0); return { m: 1, evs: pts.length, pts: n, nine: pts.filter((v) => v >= 900).length, eight: pts.filter((v) => v >= 800).length, valid: pts.every((v) => v > 0) ? 1 : 0, first, top: n }; },
  book: (s, b) => ten.tell(b.pts, b.pts.filter((v, i) => v > 0 && s.birds.every((q) => (q.pts[i] ?? 0) <= v)).length), count: (t) => t.pts, show: (n) => `${n}`,
};
export const TOURS = { ace, tee, ten };
/** The tour that belongs to a minigame, or undefined. */
export const tourOf = (game) => Object.keys(TOURS).find((k) => TOURS[k].game === game);
