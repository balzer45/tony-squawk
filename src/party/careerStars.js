// The all-star weekend of a basketball career: halfway through the season the best shooters of the league meet for the three-point contest (racks.js). Once a year, if they want you there.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { SKILLS } from './hoopsBuilds.js';
import * as K from './career.js';
import * as Life from './careerLife.js';
import * as L from './season.js';
import { shirt } from './hoopsLeague.js';

const THREE = Object.keys(SKILLS).indexOf('three'), round = Math.round, FIELD = 6;
/** What a good shooter has to be for the league to call, and what the first three places are worth in feathers. */
export const CALL = 62, PRIZE = [1500, 700, 350], PLACES = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth'];
const half = (S) => round(S.games / 2), last = (S) => half(S) + Math.max(3, round(S.games * 0.12)), shot = (p) => p.r[THREE];
/** The weekend lasts a few days around the middle of the season. */
export const open = (S) => S.career?.stage === 'pro' && S.phase === 'regular' && S.day >= half(S) && S.day <= last(S) && S.career.flags.contest !== S.year;
/** Why they want you, or what is missing. */
export function invited(S) { const p = K.hero(S), n = shot(p); return S.stars?.includes(K.ME) ? { ok: true, why: 'You are an all-star. Of course you are coming' } : n >= CALL ? { ok: true, why: `Word gets around about a shot like yours` } : { ok: false, why: `They call shooters with ${CALL} for threes, and all-stars. You are at ${n}` }; }
/** The five you have to beat: who shoots best, with a little luck in who feels like coming. */
export function rivals(S) { const rng = makeRng(`${S.seed}/${S.year}/contest`); return L.ids(S).flatMap((c) => S.clubs[c].roster.map((id) => [S.birds[id], c])).filter(([p]) => p.me === undefined && !(p.hurt > 0)).map(([p, c]) => [p, c, shot(p) + rng.range(0, 7)]).sort((a, b) => b[2] - a[2]).slice(0, FIELD - 1).map(([p, c]) => ({ p, c, n: shot(p) })); }
/** How good a computer shoots with a number like that, and how wide your own perfect moment is. Badges for shooting from far away help a little. */
export const skillOf = (n) => clamp((n - 33) / 82, 0.15, 0.82), wideOf = (S) => clamp(0.72 + (shot(K.hero(S)) - 50) * 0.0125 + 0.03 * (K.badgeAt(S.career, 'limitless') + K.badgeAt(S.career, 'deadeye')), 0.6, 1.55);
/** Everybody on the floor: the people at this computer first, then shooters of the league. */
export function field(S, humans) {
  const R = rivals(S), names = new Set(), call = (t) => { const [a, b] = t.split(' '), n = names.has(a) ? b || `${a}2` : a; names.add(n); return n; }; names.add(K.hero(S).name); const birds = [{ ...humans[0], name: K.hero(S).name, mods: {} }, ...humans.slice(1, FIELD).map((h) => ({ ...h, mods: {} })), ...R.slice(0, FIELD - humans.length).map(({ p, n }) => ({ key: p.id, human: -1, name: call(p.pro ? shirt(p.name) : p.name), look: L.lookOf(p), mods: {}, skill: skillOf(n) }))];
  return { birds, extra: { wide: birds.map((b, i) => (i ? 1 : wideOf(S))) } };
}
/** Without the controller: everybody's evening worked out from the numbers. Returns [[name, points]], best first. */
export function worked(S) { const rng = makeRng(`${S.seed}/${S.year}/contest/night`), pts = (n) => round(clamp(11 + 21 * skillOf(n) + (rng.next() + rng.next() + rng.next() - 1.5) * 7, 4, 40)); return [[K.hero(S).name, pts(shot(K.hero(S)) - 4), true], ...rivals(S).map(({ p, n }) => [p.name, pts(n)])].sort((a, b) => b[1] - a[1] || (a[2] ? -1 : 1)); }
/** It is over. place: 1 is best. Returns lines for the screen. */
export function done(S, place, points) {
  const C = S.career; if (C.flags.contest === S.year) return []; C.flags.contest = S.year; const pay = round((PRIZE[place - 1] ?? 100) * (1 + Life.boost(C, 'honour'))), fans = round((C.fans * 0.02 + 400) * (place === 1 ? 3 : place < 4 ? 1.5 : 0.6)); C.feathers += pay; C.fans += fans; const before = ['limitless', 'deadeye'].map((id) => K.badgeAt(C, id)); for (const id of ['limitless', 'deadeye']) C.xp[id] = (C.xp[id] ?? 0) + (place === 1 ? 60 : 25);
  C.best.contest = Math.max(C.best.contest ?? 0, points); if (place === 1) { C.honours.push({ y: S.year, c: S.club, k: 'three', text: 'Won the three-point contest' }); L.say(S, `${K.hero(S).name} wins the three-point contest with ${points} points.`); } else L.say(S, `${K.hero(S).name} comes ${PLACES[place - 1]?.toLowerCase() ?? 'last'} in the three-point contest.`);
  return [`${place === 1 ? 'The trophy is a golden ball on a stick, and it is yours' : `${PLACES[place - 1]} place, with ${points} point${points === 1 ? '' : 's'}`}.`, `${pay.toLocaleString('en')} feathers and ${fans.toLocaleString('en')} new fans.`, ...['limitless', 'deadeye'].flatMap((id, i) => (K.badgeAt(C, id) > before[i] ? [`${K.TIER[K.badgeAt(C, id) - 1]} badge: ${K.BADGE_NAMES[id]}!`] : []))];
}
/** Staying at home is allowed too, and good for the legs. */
export function stay(S) { S.career.flags.contest = S.year; return 'You spent the weekend on a couch. It was a very good couch.'; }
