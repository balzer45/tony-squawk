// What kinds of birds there are for each place on the floor, the systems coaches play, and how well the two go together. Plain data, no screen.
import { clamp } from '../core/math.js';
export const SKILLS = { rim: 'Close to the hoop', mid: 'Middle range', three: 'Threes', free: 'Free throws', handle: 'Dribbling', pass: 'Passing', board: 'Rebounds', guard: 'Guarding the ball', protect: 'Guarding the hoop', speed: 'Speed', power: 'Strength', motor: 'Stamina' }, SK = Object.keys(SKILLS);
export const SPOTS = ['PG', 'SG', 'SF', 'PF', 'C'], SPOT_NAMES = ['Point guard', 'Shooting guard', 'Small forward', 'Power forward', 'Center'];
/** How a place on the floor leans, in points above or below a bird's level. */
//                     rim mid three free handle pass board guard protect speed power motor
export const LEAN = [[-3, 2, 5, 5, 10, 11, -12, 5, -14, 8, -10, 1], [-1, 5, 8, 6, 4, 1, -9, 4, -11, 6, -6, 1], [3, 3, 4, 2, 0, 0, 0, 3, -3, 3, 0, 1], [6, 0, -4, -3, -7, -5, 9, 0, 7, -3, 8, 1], [10, -5, -15, -9, -14, -8, 14, -5, 14, -8, 12, 0]];
/** Kinds of birds: name, places they play, and what they do better or worse than others there. */
export const BUILDS = {
  general: ['Floor general', [0, 1], { pass: 9, handle: 4, three: -3, rim: -4 }], creator: ['Shot creator', [0, 1], { mid: 7, handle: 6, three: 2, guard: -7, board: -2 }], slasher: ['Slasher', [0, 1, 2, 3], { rim: 9, speed: 5, three: -8, mid: -2 }],
  deep: ['Deep threat', [0, 1, 2], { three: 9, free: 5, rim: -7, guard: -3 }], stopper: ['Two-way guard', [0, 1], { guard: 9, motor: 3, handle: -4, mid: -5 }], wing: ['Three and defence', [1, 2, 3], { three: 5, guard: 7, handle: -7, pass: -5 }],
  forward: ['Point forward', [2, 3], { pass: 9, handle: 7, three: -4, protect: -4 }], scorer: ['Scoring forward', [2, 3], { mid: 7, rim: 4, guard: -6, pass: -3 }], stretch: ['Stretch four', [3], { three: 12, mid: 6, free: 4, power: -7, board: -5, rim: -4 }],
  bruiser: ['Bruiser', [3, 4], { power: 8, board: 6, rim: 3, three: -8, speed: -5 }], runner: ['Rim runner', [3, 4], { rim: 7, speed: 7, motor: 3, mid: -7, pass: -4 }], anchor: ['Rim protector', [3, 4], { protect: 9, board: 3, mid: -7, free: -5 }],
  poster: ['Post scorer', [4], { rim: 6, mid: 7, pass: 3, speed: -5, protect: -5 }], glass: ['Glass cleaner', [3, 4], { board: 10, power: 5, mid: -6, pass: -3 }],
  // no limit anywhere: only for a flamingo of your own in career mode
  allround: ['Do-it-all', [0, 1, 2, 3, 4], {}, 2],
  // the few that break the mould
  xstretch: ['Stretch five', [4], { three: 25, mid: 13, free: 11, power: -9, board: -7, rim: -4 }, 1], xpoint: ['Point center', [4], { pass: 22, handle: 16, mid: 6, protect: -8, power: -4 }, 1], xsniper: ['Three-point specialist', [0, 1, 2, 3], { three: 17, free: 10, guard: -9, rim: -9, pass: -4 }, 1], xglove: ['Shutdown specialist', [0, 1, 2], { guard: 17, motor: 6, three: -9, mid: -7, handle: -5 }, 1], xhops: ['High flyer', [0, 1], { rim: 14, board: 8, three: -9, pass: -5 }, 1],
};
/** Coaching systems: name, what it is, what it asks of birds, whom it hires, how its rivals play on the court (see OFFENCE and DEFENCE), and what it does to a game that is worked out: threes, shots at the hoop, trips. */
export const SYSTEMS = {
  balance: ['Balanced', 'A little of everything, whoever is open shoots', { mid: 1, pass: 1, guard: 1, rim: 1 }, ['general', 'scorer', 'wing', 'anchor'], [0, 0], [0, 0, 0]],
  space: ['Pace and space', 'Everybody stands far apart and threes rain', { three: 1, pass: 0.4, speed: 0.3 }, ['deep', 'wing', 'stretch', 'creator'], [1, 4], [0.09, 0, 2]],
  post: ['Feed the post', 'The ball goes in to the big birds first', { rim: 1, power: 0.7, board: 0.6 }, ['bruiser', 'poster', 'glass', 'general'], [2, 3], [-0.08, 0.1, -2]],
  run: ['Run and gun', 'Rebound, run, and shoot before anybody is home', { speed: 1, motor: 0.6, handle: 0.5, rim: 0.3 }, ['slasher', 'runner', 'creator', 'stopper'], [3, 0], [0.02, 0.05, 6]],
  grind: ['Grit and grind', 'Defence first, and no hurry at all', { guard: 1, protect: 0.8, board: 0.5, power: 0.3 }, ['stopper', 'wing', 'anchor', 'glass'], [4, 3], [-0.04, 0.02, -6]],
  motion: ['Pass and move', 'Nobody stands still and the ball least of all', { pass: 1, mid: 0.6, three: 0.4, handle: 0.4 }, ['general', 'forward', 'scorer', 'poster'], [0, 0], [0.02, 0, 0]],
};
/** How well a bird suits a system, -1 to 1: is it better at what the system asks for than at everything else? */
export function fitOf(p, sys) { const W = SYSTEMS[sys]?.[2]; if (!W) return 0; let base = 0, v = 0, n = 0; SK.forEach((k, i) => { base += (p.r[i] - LEAN[p.pos][i]) / SK.length; }); SK.forEach((k, i) => { if (W[k]) { v += W[k] * (p.r[i] - LEAN[p.pos][i] - base); n += W[k]; } }); return clamp(v / n / 7, -1, 1); }
export const fitWord = (f) => (f > 0.45 ? 'Made for this system' : f > 0.12 ? 'Suits this system' : f > -0.3 ? 'Gets by in this system' : 'Wrong for this system');
/** A build for a new bird: mostly what the club's coach is after, now and then something nobody expected. */
export function pickBuild(rng, pos, sys, odd = 0.05) { const special = rng.chance(odd), L = Object.keys(BUILDS).filter((k) => BUILDS[k][1].includes(pos) && (BUILDS[k][3] ?? 0) === +special), like = SYSTEMS[sys]?.[3] ?? [], w = (k) => (like.includes(k) ? 5 : 1); let n = rng.next() * L.reduce((a, k) => a + w(k), 0); for (const k of L) if ((n -= w(k)) <= 0) return k; return L.at(-1); }
/** Skills and badges that belong together. */
export const GROUPS = { shoot: ['Shooting', ['mid', 'three', 'free'], ['deadeye', 'limitless', 'clutch']], finish: ['Finishing', ['rim'], ['poster', 'touch', 'bully']], make: ['Playmaking', ['handle', 'pass'], ['ankles', 'handles', 'dimer', 'unpluck']], guard: ['Defence', ['guard', 'protect'], ['glove', 'reader', 'anchor', 'menace']], body: ['Athletics', ['board', 'speed', 'power', 'motor'], ['chaser', 'wall']] };
