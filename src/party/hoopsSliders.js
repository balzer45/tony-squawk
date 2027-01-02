// How hard the basketball is: six levels, and behind them a slider for everything. A slider runs from 0 to 100 and 50 is the plain game. Plain rules, no screen.
// Most sliders exist twice, for the people (you) and for the computers (cpu). A side belongs to people as soon as one of them plays for it. Rules of the match count for everybody (all).
import { clamp } from '../core/math.js';
import { often } from './hoopsTend.js';

/** group: [name, whom it is for, { id: [name, what more of it means] }]. */
export const DIALS = {
  offence: ['Offence', 'sides', { inside: ['Shots at the hoop', 'Lay-ups and floaters go in more easily'], mid: ['Middle range', 'A wider perfect moment'], three: ['Threes', 'A wider perfect moment'], free: ['Free throws', 'A wider perfect moment'], dunk: ['Dunks', 'More of them survive a defender'], pass: ['Passing', 'Passes arrive where they should'], handle: ['Dribble moves', 'They leave more defenders behind'], hold: ['Ball security', 'The ball is harder to steal'] }],
  defence: ['Defence', 'sides', { contest: ['Contesting shots', 'A wing in the face counts for more'], steal: ['Steals', 'Reaching works more often'], block: ['Blocks', 'More shots get swatted'], pick: ['Picking off passes', 'Longer wings in the passing lanes'] }],
  body: ['Attributes', 'sides', { speed: ['Speed', 'Everybody runs faster'], power: ['Strength', 'Stronger in the post and on screens'], board: ['Rebounding', 'Longer wings for loose balls'], stamina: ['Stamina', 'Tired later'] }],
  tend: ['Tendencies', 'cpu', { iq: ['Basketball sense', 'Quicker and smarter decisions, and better timing'], tThree: ['Threes', 'They shoot from far out more often'], tMid: ['Middle range', 'They shoot from inside the arc more often'], tDrive: ['Drives', 'They go to the hoop more often'], tPost: ['Posting up', 'They play through the big birds'], tPass: ['Passing', 'The ball moves more'], tIso: ['One on one', 'They take you on alone'], tRun: ['Fast breaks', 'They run whenever they can'], tHustle: ['Getting back', 'They sprint home on defence'], tCrash: ['Second chances', 'They go after their own misses'], tSteal: ['Steals', 'They reach more, and foul more'], tBlock: ['Blocks', 'They jump at more shots'] }],
  fouls: ['Fouls', 'all', { fReach: ['Reaching', 'Called more often'], fShot: ['On the shooter', 'Called more often'], fBody: ['Collisions', 'Called more often'] }],
  time: ['Shot timing', 'all', { strict: ['Only good timing counts', 'In the middle, a badly timed shot can still drop. All the way up, a player\'s jump shot is in the green or it is a miss'] }],
  move: ['Movement', 'all', { pace: ['Pace', 'The whole match runs faster'], quick: ['Quick feet', 'Birds start, stop and turn faster'], sprint: ['Sprinting', 'A bigger difference between running and sprinting'], breath: ['Breath', 'Sprints last longer'] }],
};
const OF = Object.fromEntries(Object.values(DIALS).flatMap(([, who, L]) => Object.keys(L).map((k) => [k, who])));
export const DIAL_IDS = Object.keys(OF), whoHas = (k) => (OF[k] === 'sides' ? ['you', 'cpu'] : [OF[k]]);
/** id: [name, what it is like, how good computers are (basketball sense), what moves away from the middle for people, and for computers]. */
export const GRADES = {
  rookie: ['Rookie', 'For a first game. Shots drop, and the computers take their time', 12, { inside: 66, mid: 68, three: 68, free: 65, dunk: 62, pass: 62, handle: 62, hold: 68, contest: 60, steal: 58 }, { inside: 38, mid: 38, three: 36, contest: 32, steal: 30, block: 34, pick: 34, speed: 44, tSteal: 32, tHustle: 38, tRun: 40 }],
  semi: ['Semi-Pro', 'Room to breathe, but they do defend', 32, { inside: 58, mid: 59, three: 59, free: 57, hold: 59, pass: 56 }, { inside: 45, mid: 45, three: 44, contest: 42, steal: 41, block: 43, speed: 47, tHustle: 45 }],
  pro: ['Pro', 'An even match, with every slider in the middle', 52, {}, {}],
  star: ['All-Star', 'They get back, rotate, and punish bad shots', 70, { contest: 48 }, { contest: 56, steal: 53, board: 53, tHustle: 58, tRun: 55 }],
  super: ['Superstar', 'Every open shot against you goes up. Yours had better be good ones', 86, { inside: 47, mid: 46, three: 46, contest: 46 }, { inside: 53, mid: 54, three: 54, contest: 62, steal: 57, block: 55, board: 56, speed: 52, tHustle: 68, tRun: 60 }],
  hof: ['Hall of Fame', 'The best there ever was, every night. No mercy at all', 98, { inside: 44, mid: 42, three: 41, free: 46, hold: 45, contest: 43, steal: 46 }, { inside: 58, mid: 60, three: 60, dunk: 57, hold: 58, contest: 69, steal: 62, block: 61, pick: 58, board: 60, speed: 55, stamina: 60, tHustle: 80, tRun: 66 }],
};
/** From which level on luck runs out. */
const STRICT = { rookie: 50, semi: 50, pro: 50, star: 75, super: 90, hof: 100 };
export const GRADE_IDS = Object.keys(GRADES);
/** All sliders of a level: { you: {}, cpu: {}, all: {} }. */
export function gradeOf(id) { const G = GRADES[id] ?? GRADES.pro, out = { you: {}, cpu: {}, all: {} }; for (const k of DIAL_IDS) for (const w of whoHas(k)) out[w][k] = (k === 'strict' ? STRICT[id] : w === 'you' ? G[3][k] : w === 'cpu' ? (k === 'iq' ? G[2] : G[4][k]) : 50) ?? 50; return out; }
/** Whatever was stored or came over the network, made whole: { level, dials }. level is 'own' once somebody has moved a slider. */
export function cleanDials(o) { const base = GRADES[o?.level] ? o.level : GRADES[o?.base] ? o.base : 'pro', D = gradeOf(base); let own = false; if (o?.level === 'own') for (const w of Object.keys(D)) for (const k of Object.keys(D[w])) { const v = o.dials?.[w]?.[k]; if (Number.isFinite(v)) { const n = Math.round(clamp(v, 0, 100)); if (n !== D[w][k]) own = true; D[w][k] = n; } } return { level: own ? 'own' : base, base, dials: D }; }
/** Which level a set of sliders is: the sliders of a match travel without their name. */
export function levelOf(dials) { const same = GRADE_IDS.find((g) => { const D = gradeOf(g); return Object.keys(D).every((w) => Object.keys(D[w]).every((k) => D[w][k] === (dials?.[w]?.[k] ?? 50))); }); if (same) return cleanDials({ level: same }); const iq = dials?.cpu?.iq ?? 52, base = [...GRADE_IDS].sort((a, b) => Math.abs(GRADES[a][2] - iq) - Math.abs(GRADES[b][2] - iq))[0]; return cleanDials({ level: 'own', base, dials }); }
/** Another difficulty in the middle of a match: the sliders count from the next moment on, and every computer bird, on the court or on the bench, gets as much cleverer or slower as the level says. */
export function regrade(s, o) {
  const N = cleanDials(o), was = s.dials ? brains(s.dials) : (s.skill ?? 0.52), by = brains(N.dials) - was; for (const b of [...s.birds, ...s.squad.flat()]) if (Number.isFinite(b.skill)) b.skill = clamp(b.skill + by, 0.03, 0.98); s.skill = brains(N.dials); s.dials = N.dials; s.dialAt = -1; if (s.deal) s.deal = { ...s.deal, dials: N.dials }; return N;
}
export const gradeName = (o) => (o.level === 'own' ? `Your own, from ${GRADES[o.base][0]}` : GRADES[o.level][0]);
/** What a difficulty is worth among the three levels all the other minigames have. */
export const worth = (o) => ({ rookie: 0, semi: 0, pro: 1, star: 1, super: 2, hof: 2 })[o.base] ?? 1;
/** How clever the computers are, 0 to 1, for a set of sliders. */
export const brains = (D) => clamp((D?.cpu?.iq ?? 52) / 100, 0.03, 0.98);

// ---------- on the court. s.dials: the sliders of this match, or nothing at all, and then everything is 1
/** What each thing on the court (see edge in hoopsCoach.js) listens to, and how much it changes from one end of the slider to the middle. */
const EDGE = { rim: ['inside', 0.5], soft: ['inside', 0.4], mid: ['mid', 0.55], deep: ['three', 0.55], free: ['free', 0.5], dunk: ['dunk', 0.6], dime: ['pass', 0.1], pass: ['pass', 0.7], break: ['handle', 0.7], hold: ['hold', 0.7], steal: ['steal', 0.75], block: ['block', 0.7], pick: ['pick', 0.45], board: ['board', 0.3], push: ['power', 0.5], screen: ['power', 0.4], tire: ['stamina', -0.6] };
/** Whose sliders a side plays with. Looked up once a tick. */
const sideOf = (s, t) => { if (s.dialAt !== s.time) { s.dialAt = s.time; s.dialOf = [0, 1].map((k) => (s.birds.some((b) => b.team === k && b.human >= 0) ? 'you' : 'cpu')); } return s.dialOf[t]; };
const off = (s, w, k) => ((s.dials[w]?.[k] ?? 50) - 50) / 50;
export function dial(s, b, what) { const E = s.dials && EDGE[what]; return s.dials && what === 'cover' ? 1 + 0.5 * off(s, sideOf(s, 1 - b.team), 'contest') : E ? Math.max(0.1, 1 + E[1] * off(s, sideOf(s, b.team), E[0])) : 1; }
export const speedOf = (s, b) => (s.dials ? (1 + 0.16 * off(s, sideOf(s, b.team), 'speed')) * (1 + 0.2 * off(s, 'all', 'pace')) : 1);
export const quickOf = (s) => (s.dials ? 1 + 0.4 * off(s, 'all', 'quick') : 1), sprintOf = (s) => (s.dials ? 1 + 0.6 * off(s, 'all', 'sprint') : 1), breathOf = (s) => (s.dials ? 2 ** off(s, 'all', 'breath') : 1), tireOf = (s, b) => (s.dials ? 2 ** -off(s, sideOf(s, b.team), 'stamina') : 1);
/** How often a certain kind of foul is called, next to the usual. 0 is never. */
export const calls = (s, k) => (s.dials ? often(s.dials.all?.[k] ?? 50) * ((s.dials.all?.[k] ?? 50) > 0 ? 1 : 0) : 1);
const SHARED = { three: 'tThree', mid: 'tMid', drive: 'tDrive', post: 'tPost', pass: 'tPass', iso: 'tIso', run: 'tRun', hustle: 'tHustle', crash: 'tCrash', steal: 'tSteal', block: 'tBlock' };
/** How much more often than usual this bird does something: its own tendency, and the slider for computers. */
export const likes = (s, b, k) => { const w = SHARED[k]; return often(b.tend?.[k] ?? 50) * (s.dials && w && b.human < 0 ? often(s.dials.cpu?.[w] ?? 50) : 1); };
