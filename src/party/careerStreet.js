// Street games in a basketball career: on any evening of the season the lot behind the shrimp market is open. Three against three, first to eleven, and the winner stays on. Every crew is better than the last, and the fifth brings your rival.
// The night is over when you lose, go home, or nobody is left. Names grow there too: a rank on the street brings better friends, more feathers, and twice a crown for a badge.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import * as K from './career.js';
import * as L from './season.js';

const round = Math.round;
/** First to TO, and how many crews come in one night. */
export const TO = 11, CREWS = 5;
/** [name, the name you need, feathers once, a crown for a badge, what people say] */
export const RANKS = [
  ['New face', 0, 0, 0, 'Nobody has asked what you are called'], ['Known by name', 60, 150, 0, 'Somebody saves you a spot on the wall'], ['Regular', 180, 300, 0, 'The good ones want to be on your side'],
  ['Crowd favourite', 400, 600, 0, 'People come because you come'], ['Court king', 800, 1000, 1, 'The others measure themselves by you'], ['Legend of the lot', 1500, 2000, 1, 'Somebody painted you on the back wall. The beak is a bit too big'],
];
const YOU = 'night', THEM = ['bins', 'chains', 'kiosk', 'cones'], RIVALS = 'limos', fresh = () => ({ rep: 0, w: 0, l: 0, best: 0, paid: 0, night: null });
export const streetOf = (C) => (C.street ??= fresh()), rankOf = (C) => RANKS.findLastIndex((r) => (C.street?.rep ?? 0) >= r[1]);
/** Games won tonight, while the night goes on. Null when you are not out there. */
export const tonight = (S) => { const N = S.career.street?.night; return N && N.key === K.dayKey(S) ? N.n : null; };
/** A night at the lot is the one thing you do before the next game. */
export const open = (S) => S.career.stage === 'pro' && ['regular', 'playoffs'].includes(S.phase) && (tonight(S) !== null || K.canNight(S));
/** Feathers for beating crew n (0 is the first), and for beating all of them. */
export const payOf = (C, n) => round((30 + 25 * n) * (1 + 0.2 * rankOf(C)) / 5) * 5, SWEEP = 200;
const order = (S) => { const r = makeRng(`${S.seed}/lot/${K.dayKey(S)}`), T = [...THEM]; for (let i = T.length - 1; i > 0; i--) { const j = r.int(0, i); [T[i], T[j]] = [T[j], T[i]]; } return T; };
/** Who waits for you: { club, lead: your rival on the last one, level }. */
export function crew(S, n = tonight(S) ?? 0) { const last = n >= CREWS - 1; return { club: last ? RIVALS : order(S)[n % THEM.length], lead: last ? S.birds[S.career.rival] ?? null : null, level: clamp(Math.max(L.overall(K.hero(S)), 76) - 6 + n * 2.2 + rankOf(S.career) * 0.8, 60, 95) }; }
/** Both sides for the court. Your two friends are the same all season, and better the more people know you. */
export function sides(S) {
  const n = tonight(S) ?? 0, me = K.hero(S), F = crew(S, n), T = (seed, at) => ({ T: { seed, next: at, birds: {} }, r: makeRng(seed) }), A = T(`${S.seed}/lot/${S.year}/friends`, 9000), B = T(`${S.seed}/lot/${K.dayKey(S)}/${n}`, 9100), spots = [0, 2, 4], own = [...spots].sort((a, b) => Math.abs(b - me.pos) - Math.abs(a - me.pos) || b - a).slice(0, 2), lead = F.lead;
  const mates = own.map((pos, i) => L.hatch(A.T, A.r, { pos, level: clamp(Math.max(L.overall(me), 76) - 1 + rankOf(S.career) * 1.2 - i, 60, 95), age: 24 })), foes = (lead ? [...spots].sort((a, b) => Math.abs(b - lead.pos) - Math.abs(a - lead.pos) || b - a).slice(0, 2) : spots).map((pos, i) => L.hatch(B.T, B.r, { pos, level: F.level - i * 0.7, age: 25 }));
  return { clubs: [YOU, F.club], lines: [[me, ...mates], lead ? [lead, ...foes] : foes], deal: { size: 3, secs: 360, periods: 1, calls: 'street', to: TO, lot: true } };
}
/** Walking out there. The evening is spent, however many games it becomes. */
export function begin(S) { const q = streetOf(S.career); if (tonight(S) === null) { q.night = { key: K.dayKey(S), n: 0 }; S.career.did = K.dayKey(S); } return q.night.n; }
export function goHome(S) { const q = streetOf(S.career), n = tonight(S) ?? 0; q.night = null; return n ? `You won ${n} game${n === 1 ? '' : 's'} at the lot and slept like a stone.` : ''; }
/** A game is over. t: your line in the box score, used: how often each badge paid off. Returns { lines, on }: on when the next crew is waiting. */
export function done(S, won, t = null, used = {}) {
  const C = S.career, q = streetOf(C), n = tonight(S); if (n === null) return { lines: [], on: false }; const was = rankOf(C), F = crew(S, n), lines = [];
  if (won) {
    const all = n + 1 >= CREWS, pay = payOf(C, n) + (all ? SWEEP : 0), fans = round(60 + C.fans * 0.003 * (n + 1)); q.w++; q.best = Math.max(q.best, n + 1); q.rep += 10 + 5 * n + (all ? 25 : 0); q.paid += pay; C.feathers += pay; C.fans += fans; q.night.n = n + 1; if (all) { q.night = null; L.say(S, `${K.hero(S).name} beats every crew at the lot in one night.`); }
    lines.push(`${pay} feathers and ${fans.toLocaleString('en')} new fans.`, all ? `That was the last crew. ${F.lead ? `${F.lead.name} drives home without a word.` : 'The lights go out, and the lot is yours.'}` : `${n + 1} in a row. The next ones are already taking off their jackets.`);
  } else { q.l++; q.rep = Math.max(RANKS[was][1], q.rep - 6); q.night = null; lines.push(n ? `${n} in a row, and then somebody was better. The winner stays, so you walk.` : 'The winner stays, so you walk. Come back another evening.'); }
  const at = rankOf(C); for (let r = was + 1; r <= at; r++) { const R = RANKS[r]; C.feathers += R[2]; if (R[3]) C.crowns = (C.crowns | 0) + 1; lines.push(`On the street you are now: ${R[0].toLowerCase()}. ${R[4]}. ${R[2].toLocaleString('en')} feathers${R[3] ? ' and a crown for a badge' : ''}.`); }
  const K1 = K.streetGame(S, t, used); return { lines: [...lines, ...K1.up.map(([id, v]) => `${K.TIER[v - 1]} badge: ${K.BADGE_NAMES[id]}!`), ...K1.miles.map(([m, f]) => `Milestone: ${m}. ${f.toLocaleString('en')} feathers`)], on: tonight(S) !== null };
}
/** How far it is to the next rank, in words. */
export const rankWord = (C) => { const r = rankOf(C), q = RANKS[r + 1]; return q ? `${RANKS[r][0]}. ${q[0]} at ${q[1]}, you have ${streetOf(C).rep}` : `${RANKS[r][0]}. There is nothing above it`; };
