// The all-star weekend of a basketball career: halfway through the season the best of the league meet for the three-point contest (racks.js) and the dunk contest (jams.js). Each once a year, if they want you there.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { SKILLS } from './hoopsBuilds.js';
import * as K from './career.js';
import * as Life from './careerLife.js';
import * as L from './season.js';
import { shirt } from './hoopsLeague.js';

const SK = Object.keys(SKILLS), at = (p, k) => p.r[SK.indexOf(k)], round = Math.round, FIELD = 6;
/** The two contests. num: the number of a bird that counts, call: what it has to be, flag and best: where a career remembers them, badges: what they teach, mean: how many points a computer makes when it is worked out, from skill 0 to 1. */
export const SHOWS = {
  three: { name: 'The three-point contest', won: 'Three-point champion!', prize: 'The trophy is a golden ball on a stick, and it is yours', who: 'shooters', what: 'for threes', col: 'Rate', num: (p) => at(p, 'three'), call: 62, flag: 'contest', best: 'contest', badges: ['limitless', 'deadeye'], game: 'racks', mean: [11, 21, 7, 4, 40], text: 'Won the three-point contest', words: 'Five racks around the arc, five balls on each, and a golden one that counts double. Hold the button to jump, and let go in the green. Your number for threes makes the green wider.', go: 'Walk out there' },
  jam: { name: 'The dunk contest', won: 'Dunk champion!', prize: 'The trophy is a rim with a bite taken out of it, and it is yours', who: 'dunkers', what: 'for dunks', col: 'Rate', num: (p) => round(at(p, 'rim') * 0.5 + at(p, 'speed') * 0.25 + at(p, 'power') * 0.25), call: 60, flag: 'jam', best: 'jam', badges: ['poster', 'aerial'], game: 'jams', mean: [176, 50, 26, 90, 250], text: 'Won the dunk contest', words: 'Five dunks. Pick one with the stick, press at the line to take off, and let go in the green. The judges want to see something new every time. Your numbers close to the hoop, for speed and for strength make the green wider.', go: 'Lace them up' },
};
/** What a good shooter has to be for the league to call, and what the first three places are worth in feathers. */
export const PRIZE = [1500, 700, 350], PLACES = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
const half = (S) => round(S.games / 2), last = (S) => half(S) + Math.max(3, round(S.games * 0.12));
/** The weekend lasts a few days around the middle of the season. */
export const open = (S, k = 'three') => S.career?.stage === 'pro' && S.phase === 'regular' && S.day >= half(S) && S.day <= last(S) && S.career.flags[SHOWS[k].flag] !== S.year;
/** Why they want you, or what is missing. */
export function invited(S, k = 'three') { const W = SHOWS[k], n = W.num(K.hero(S)); return S.stars?.includes(K.ME) ? { ok: true, why: 'You are an all-star. Of course you are coming' } : n >= W.call ? { ok: true, why: k === 'three' ? 'Word gets around about a shot like yours' : 'Word gets around about legs like yours' } : { ok: false, why: `They call ${W.who} with ${W.call} ${W.what}, and all-stars. You are at ${n}` }; }
/** The five you have to beat: who shoots best, with a little luck in who feels like coming. */
export function rivals(S, k = 'three') { const num = SHOWS[k].num, rng = makeRng(`${S.seed}/${S.year}/${k === 'three' ? 'contest' : k}`); return L.ids(S).flatMap((c) => S.clubs[c].roster.map((id) => [S.birds[id], c])).filter(([p]) => p.me === undefined && !(p.hurt > 0)).map(([p, c]) => [p, c, num(p) + rng.range(0, 7)]).sort((a, b) => b[2] - a[2]).slice(0, FIELD - 1).map(([p, c]) => ({ p, c, n: num(p) })); }
/** How good a computer shoots with a number like that, and how wide your own perfect moment is. Badges for shooting from far away help a little. */
export const skillOf = (n) => clamp((n - 33) / 82, 0.15, 0.82), wideOf = (S, k = 'three') => clamp(0.72 + (SHOWS[k].num(K.hero(S)) - 50) * 0.0125 + 0.03 * SHOWS[k].badges.reduce((n, id) => n + K.badgeAt(S.career, id), 0), 0.6, 1.55);
/** Everybody on the floor: the people at this computer first, then the best of the league. */
export function field(S, humans, k = 'three') {
  const R = rivals(S, k), names = new Set(), call = (t) => { const [a, b] = t.split(' '), n = names.has(a) ? b || `${a}2` : a; names.add(n); return n; }; names.add(K.hero(S).name); const birds = [{ ...humans[0], name: K.hero(S).name, mods: {} }, ...humans.slice(1, FIELD).map((h) => ({ ...h, mods: {} })), ...R.slice(0, FIELD - humans.length).map(({ p, n }) => ({ key: p.id, human: -1, name: call(p.pro ? shirt(p.name) : p.name), look: L.lookOf(p), mods: {}, skill: skillOf(n) }))];
  return { birds, extra: { wide: birds.map((b, i) => (i ? 1 : wideOf(S, k))) } };
}
/** Without the controller: everybody's evening worked out from the numbers. Returns [[name, points]], best first. */
export function worked(S, k = 'three') { const W = SHOWS[k], [low, more, luck, least, most] = W.mean, rng = makeRng(`${S.seed}/${S.year}/${k === 'three' ? 'contest' : k}/night`), pts = (n) => round(clamp(low + more * skillOf(n) + (rng.next() + rng.next() + rng.next() - 1.5) * luck, least, most)); return [[K.hero(S).name, pts(W.num(K.hero(S)) - 4), true], ...rivals(S, k).map(({ p, n }) => [p.name, pts(n)])].sort((a, b) => b[1] - a[1] || (a[2] ? -1 : 1)); }
/** It is over. place: 1 is best. Returns lines for the screen. */
export function done(S, place, points, k = 'three') {
  const C = S.career, W = SHOWS[k]; if (C.flags[W.flag] === S.year) return []; C.flags[W.flag] = S.year; const pay = round((PRIZE[place - 1] ?? 100) * (1 + Life.boost(C, 'honour'))), fans = round((C.fans * 0.02 + 400) * (place === 1 ? 3 : place < 4 ? 1.5 : 0.6)); C.feathers += pay; C.fans += fans; const before = W.badges.map((id) => K.badgeAt(C, id)); for (const id of W.badges) C.xp[id] = (C.xp[id] ?? 0) + (place === 1 ? 60 : 25);
  C.best[W.best] = Math.max(C.best[W.best] ?? 0, points); if (place === 1) { C.honours.push({ y: S.year, c: S.club, k, text: W.text }); L.say(S, `${K.hero(S).name} wins ${W.name.toLowerCase()} with ${points} points.`); } else L.say(S, `${K.hero(S).name} comes ${PLACES[place - 1]?.toLowerCase() ?? 'last'} in ${W.name.toLowerCase()}.`);
  return [`${place === 1 ? W.prize : `${PLACES[place - 1]} place, with ${points} point${points === 1 ? '' : 's'}`}.`, `${pay.toLocaleString('en')} feathers and ${fans.toLocaleString('en')} new fans.`, ...W.badges.flatMap((id, i) => (K.badgeAt(C, id) > before[i] ? [`${K.TIER[K.badgeAt(C, id) - 1]} badge: ${K.BADGE_NAMES[id]}!`] : []))];
}
/** Staying at home is allowed too, and good for the legs. */
export function stay(S) { for (const k in SHOWS) S.career.flags[SHOWS[k].flag] = S.year; return 'You spent the weekend on a couch. It was a very good couch.'; }
