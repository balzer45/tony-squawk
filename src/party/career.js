// Career mode of Flamingsketball: one flamingo, from a beach showcase to the last season. It lives inside an ordinary league (season.js) as S.career, so every other club plays its own year around it.
// Everything here belongs to the court alone: feathers, badges, a coach's trust, contracts, fans and talks. No screen; the screens are in careerMenu.js.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { rivalName } from '../game/rivals.js';
import { BUILDS, GROUPS, LEAN, SKILLS } from './hoopsBuilds.js';
import { CLUBS } from './hoopsTeams.js';
import { TALKS } from './careerTalks.js';
import { BOOK, LEVELS } from './hoopsBadges.js';
import { FORMS } from './hoopsCards.js';
import * as Life from './careerLife.js';
import * as L from './season.js';

const SK = Object.keys(SKILLS), round = Math.round, pct = (v) => clamp(v, 0, 100), P = { g: 0, min: 1, pts: 2, reb: 3, ast: 4, stl: 5, blk: 6, tov: 7, fgm: 8, fga: 9, tpm: 10, tpa: 11, ftm: 12, fta: 13 };
export { GROUPS };
export const ME = 'h0', hero = (S) => S.birds[ME], AGENT = 'Marla Quill';
export const TIER = LEVELS, NEED = [60, 220, 600, 1400, 3200];
/** How a badge is earned, in words, and what a game adds to it. t: the line of a 48-minute game. */
export const EARN = Object.fromEntries(Object.entries(BOOK).map(([id, q]) => [id, [q[4], q[5]]]));
export const BADGE_NAMES = Object.fromEntries(Object.entries(BOOK).map(([id, q]) => [id, q[0]])), BADGE_DOES = Object.fromEntries(Object.entries(BOOK).map(([id, q]) => [id, q[3]]));
export const ROLES = [['Deep bench', 0, 9], ['Rotation', 18, 7], ['Sixth bird', 34, 5], ['Starter', 50, null], ['Star', 74, null], ['Face of the club', 90, null]];
export const roleAt = (trust) => ROLES.findLastIndex((r) => trust >= r[1]), roleOf = (S) => ROLES[roleAt(S.career.trust)];
/** Where the coach puts the flamingo: a place on the bench, or null for a start. */
export const benchSpot = (S) => (S.career.stage === 'pro' ? roleOf(S)[2] : null);
export const GRADES = ['D', 'C', 'C+', 'B-', 'B', 'B+', 'A-', 'A', 'A+'], MARKS = [0.42, 0.55, 0.68, 0.8, 0.95, 1.1, 1.25, 1.5];
/** How good a game was for somebody of this strength. t: a line, o: overall, hard: more is asked of a game played by hand. */
export function gradeOf(t, o, hard = false) { const v = t[2] + t[3] * 1.1 + t[4] * 1.5 + t[5] * 2.5 + t[6] * 2.2 - t[7] * 1.4 - (t[9] - t[8]) * 0.6 - (t[13] - t[12]) * 0.3, e = (8 + (o - 60) * 0.85) * clamp(t[1] / 34, 0.25, 1.2) * (hard ? 1.25 : 1); return MARKS.filter((m) => v / e >= m).length; }

/** What careerLife.js needs to know about a basketball career. */
export const host = {
  say: (S, t) => L.say(S, t), name: (S) => hero(S).name, age: (S) => hero(S).age, overall: (S) => L.overall(hero(S)), games: (S) => S.games, legacy: (S) => legacy(S.career), rec: (S) => `${S.clubs[S.club].w}-${S.clubs[S.club].l}`, club: (S) => CLUBS[S.club].name,
  line: (S) => { const t = hero(S).t, g = Math.max(1, t[0]), p1 = (i) => (t[i] / g).toFixed(1), share = (a, b) => (t[b] ? `${round((100 * t[a]) / t[b])}%` : '0%'); return [['Games', t[0]], ['Points', p1(2)], ['Rebounds', p1(3)], ['Assists', p1(4)], ['Steals', p1(5)], ['Blocks', p1(6)], ['Shots', share(8, 9)], ['Threes', share(10, 11)]]; },
  camp: (S) => { const C = S.career, up = Object.keys(GROUPS).flatMap((g) => drill(S, g, g === C.second ? 90 : 45)); miles(S); return `You can no longer lift your wings, and it was worth it. ${up.length ? `${up.map(([id, t]) => `${TIER[t - 1]} ${BADGE_NAMES[id]}`).join(', ')}.` : 'Every badge is a good deal closer.'}`; },
  caps: (S, n) => { const C = S.career, W = SK.map((_, i) => i).filter((i) => C.caps[i] < 99).sort((a, b) => C.caps[b] - C.caps[a] || hero(S).r[b] - hero(S).r[a]).slice(0, 2); for (const i of W) C.caps[i] = Math.min(99, C.caps[i] + n); return W.length ? `An old bird in a deck chair, who said eleven words all summer. ${W.map((i) => `${SKILLS[SK[i]]} can go up to ${C.caps[i]} now`).join('. ')}.` : 'There was nothing left to teach you. You played cards.'; },
};
// ---------- making a player
const fill = (shape, want, pos, lo, hi) => { let r = shape, off = 40; for (; off < 110; off++) { r = shape.map((v) => round(clamp(v + off, lo, hi))); if (L.overall({ r, pos }) >= want) break; } return r; };
const free = (b) => BUILDS[b][3] === 2, shape = (pos, b, second, k) => LEAN[pos].map((d, i) => (free(b) ? 0 : d * k) + (BUILDS[b][2][SK[i]] ?? 0) * k * 1.3 + (GROUPS[second]?.[1].includes(SK[i]) ? 6 : 0));
/** How far every skill can go, and where it starts. b: a build that fits the place, second: a group from GROUPS. */
export const capsOf = (pos, b, second) => (free(b) ? SK.map(() => 99) : fill(shape(pos, b, second, 1.25), 91, pos, 40, 99)), startOf = (pos, b, second) => fill(shape(pos, b, second, 0.8), 64, pos, 30, 82);
/** Do-it-all: every skill can go to 99 and every badge to Hall of Fame. It still has to earn all of it. */
export const buildsFor = (pos) => Object.keys(BUILDS).filter((k) => BUILDS[k][1].includes(pos)).sort((p, q) => free(q) - free(p)), noCaps = free;
/** The best a badge can become for this player: 1 bronze to 4 hall of fame, and 5, legend, only with a crown on it. */
export function badgeTop(C, id) { const g = Object.keys(GROUPS).find((k) => GROUPS[k][2].includes(id)), v = GROUPS[g][1].reduce((n, k) => n + C.caps[SK.indexOf(k)], 0) / GROUPS[g][1].length, top = clamp((v >= 91 ? 4 : v >= 83 ? 3 : v >= 73 ? 2 : 1) + (g === C.second ? 1 : 0) + (C.over?.[id] | 0), 1, 4); return Math.min(5, top + (C.crowned?.[id] | 0)); }
/** Crowns: a handful in a whole career. One on a badge lifts its limit by a level, past Hall of Fame too, and two are the most a badge can wear. The level itself still has to be earned or bought. */
export const WEAR = 2, canCrown = (C, id) => (C.crowns | 0) > 0 && badgeIds().includes(id) && badgeTop(C, id) < 5 && (C.crowned?.[id] | 0) < WEAR;
export function crown(S, id) { const C = S.career; if (!canCrown(C, id)) return false; C.crowns--; C.crowned = { ...C.crowned, [id]: (C.crowned?.[id] | 0) + 1 }; L.say(S, `${hero(S).name} puts a crown on ${BADGE_NAMES[id]}.`); return true; }
/** What the next level of a badge costs in feathers: less the closer playing has brought it, half as much again to go past what this kind of player normally reaches. 0 when there is nothing left to buy: at Hall of Fame without a crown, or at Legend. */
export const TOLL = [200, 500, 1100, 2200, 4200];
export function badgeCost(C, id) { const at = badgeAt(C, id), top = badgeTop(C, id); if (at > 4 || (at > 3 && top < 5)) return 0; if (at >= top) return TOLL[at] * 1.5; const from = at ? NEED[at - 1] : 0, done = clamp(((C.xp[id] ?? 0) - from) / (NEED[at] - from), 0, 1); return round(TOLL[at] * (1 - 0.7 * done) / 10) * 10; }
/** Buy it. Returns false when there are not enough feathers or nothing is left to buy. */
export function upgradeBadge(S, id) { const C = S.career, at = badgeAt(C, id), cost = badgeCost(C, id); if (!badgeIds().includes(id) || !cost || C.feathers < cost) return false; C.feathers -= cost; C.spent += cost; if (at >= badgeTop(C, id)) { C.over ??= {}; C.over[id] = (C.over[id] | 0) + 1; } C.xp[id] = Math.max(C.xp[id] ?? 0, NEED[at]); miles(S); return true; }
/** The level of a badge now, 0 for none. */
export const badgeAt = (C, id) => Math.min(badgeTop(C, id), NEED.filter((n) => (C.xp[id] ?? 0) >= n).length);
export const badgeIds = () => Object.values(GROUPS).flatMap((g) => g[2]);
/** Mastery: all the levels of a group of badges added up. Each rank lifts the limit of the skills that belong to the group, for good. */
export const MASTER = [[8, 'Student', 1], [16, 'Regular', 1], [24, 'Expert', 2], [32, 'Master', 2], [38, 'Grand master', 3]];
export const levelsIn = (C, g) => GROUPS[g][2].reduce((n, id) => n + badgeAt(C, id), 0), rankIn = (C, g) => MASTER.filter((q) => levelsIn(C, g) >= q[0]).length;
/** Gives what a new rank is worth, once. Returns what it was, in words. */
function masters(S) { const C = S.career, out = []; C.ranks ??= {}; for (const g of Object.keys(GROUPS)) for (let was = C.ranks[g] | 0; was < rankIn(C, g); was++) { C.ranks[g] = was + 1; for (const k of GROUPS[g][1]) { const i = SK.indexOf(k); C.caps[i] = Math.min(99, C.caps[i] + MASTER[was][2]); } out.push([`${MASTER[was][1]} of ${GROUPS[g][0].toLowerCase()}`, 0]); L.say(S, `${hero(S).name} is now ${MASTER[was][1].toLowerCase()} of ${GROUPS[g][0].toLowerCase()}: the limits of those skills go up.`); } return out; }
/** What a point costs, from this value to the next. */
export const costOf = (v) => (v < 65 ? 30 : v < 75 ? 70 : v < 85 ? 160 : v < 92 ? 320 : v < 96 ? 520 : 760);
/** One point more. Returns false when it cannot be. */
export function raise(S, i) { const C = S.career, p = hero(S), v = p.r[i]; if (!(v < C.caps[i]) || C.feathers < costOf(v)) return false; C.feathers -= costOf(v); C.spent += costOf(v); p.r[i]++; return true; }

/** o: { seed, games, mins, injuries, name, pos, b, second, extra? }. A whole league, and a flamingo that nobody has heard of. */
export function newCareer(o) {
  const S = L.newLeague({ ...o, club: 'stilts', users: [] }), rng = makeRng(`career/${o.seed}`), pos = clamp(o.pos | 0, 0, 4), b = buildsFor(pos).includes(o.b) ? o.b : buildsFor(pos)[1], second = GROUPS[o.second] ? o.second : 'shoot', r = L.hatch(S, rng, { pos, level: 71, age: 20 }); r.pot = 96;
  S.birds[ME] = { id: ME, me: 0, name: o.name, pos, b, age: 19, r: startOf(pos, b, second), pot: 99, hurt: 0, years: 9, pay: 0, exp: 0, t: Array(14).fill(0), car: [] }; delete S.called; delete S.firsts; S.news = [];
  const gift = Life.inherit(o.mentor?.n ?? 0); S.career = { life: Life.fresh(), mentor: o.mentor ? { name: `${o.mentor.name}`, n: round(o.mentor.n) } : null, v: 1, stage: 'intro', b, second, caps: capsOf(pos, b, second), feathers: 250 + (o.mentor ? gift.feathers : 0), spent: 0, xp: {}, trust: 30, chem: 40, fans: 300, deal: null, did: '', crowns: 1 + (o.mentor ? gift.crown : 0), grades: [], tot: Array(14).fill(0), best: {}, wins: 0, played: 0, todo: [], talk: null, told: {}, wait: 0, flags: {}, rival: r.id, rivalled: [0, 0], honours: [], miles: {}, asked: 0, offers: null, ads: [], goals: [], stock: null, pick: 0 }; return S;
}
/** Two teams of hopefuls: the flamingo with four others, against the rival and four more. Gives line-ups for the court. */
export function showcase(S) { const T = { seed: `${S.seed}/show`, next: 9000, birds: {} }, rng = makeRng(T.seed), me = hero(S), rival = S.birds[S.career.rival], make = (pos, i) => L.hatch(T, rng, { pos, level: 64 - i * 0.6, age: 20 }), side = (star, n) => [star, ...[0, 1, 2, 3, 4].filter((x) => x !== star.pos).map((x, i) => make(x, i + n)), make(0, 9), make(2, 9), make(4, 9)]; return { clubs: ['sand', 'shell'], lines: [side(me, 0), side(rival, 0)] }; }
/** Three against three with your own club. */
export function scrimmage(S) { const A = S.clubs[S.club].line.filter((id) => id !== ME).slice(0, 5).map((id) => S.birds[id]); return { clubs: [S.club, 'sand'], lines: [[hero(S), A[1], A[3]], [A[0], A[2], A[4]]], deal: { size: 3, secs: 60, periods: 2, calls: 'street' } }; }
/** The scouts have seen the showcase (a line), or only the training (null). Draft night follows. */
export function scouted(S, t = null) { const C = S.career, g = t ? gradeOf(t, 66, true) : 3; C.stock = clamp(34 - g * 4 + makeRng(`${S.seed}/stock`).int(-2, 3), 1, 45); if (t) { C.feathers += 60 + g * 25; C.fans += g * 80; earn(S, t, { us: 1, them: 0 }); } C.stage = 'draft'; return g; }
/** Draft night: the weakest clubs choose first, and so does whoever needs that place on the floor most. */
export function draftNight(S) {
  const C = S.career, p = hero(S), weak = [...L.ids(S)].sort((a, b) => L.strength(S, a) - L.strength(S, b)), depth = (c) => Math.max(...S.clubs[c].roster.filter((id) => S.birds[id].pos === p.pos).map((id) => L.overall(S.birds[id])), 40), near = [-2, -1, 0, 1, 2].map((d) => C.stock + d).filter((n) => n > 1), at = (n) => weak[(n - 1) % weak.length]; C.pick = near.sort((a, b) => depth(at(a)) - depth(at(b)) || a - b)[0] ?? 2; const mine = at(C.pick), r = S.birds[C.rival], theirs = weak[0] === mine ? weak[1] : weak[0];
  S.clubs[theirs].roster.push(r.id); r.years = 3; r.pay = 8; C.deal = { club: mine, pay: C.pick < 6 ? 45 : C.pick < 15 ? 34 : C.pick < 31 ? 24 : 15, years: 2 }; C.trust = C.pick < 6 ? 52 : C.pick < 15 ? 42 : C.pick < 31 ? 32 : 20; C.stage = 'pro'; go(S, mine); for (const c of [theirs]) { const W = S.clubs[c]; if (W.roster.length > L.ROSTER.max) L.dropWorst(S, c); } L.settleAll(S); C.goals = aims(S);
  L.say(S, `With the first pick, the ${CLUBS[theirs].name} take ${r.name}.`); L.say(S, `With pick ${C.pick}, the ${CLUBS[mine].name} take ${p.name}.`); return mine;
}
/** The flamingo changes its shirt. The new club becomes the one all screens talk about. */
function go(S, club) { const p = hero(S); for (const c of L.ids(S)) S.clubs[c].roster = S.clubs[c].roster.filter((id) => id !== ME); S.clubs[club].roster.push(ME); S.users = []; L.takeOver(S, club); S.club = club; p.years = 9; if (S.clubs[club].roster.length > L.ROSTER.max + 1) L.dropWorst(S, club); L.settleAll(S); }
export const coachOf = (S, c = S.club) => rivalName(makeRng(`coach/${S.seed}/${c}`));
/** The oldest hand at the club. */
export const elder = (S) => S.clubs[S.club].roster.map((id) => S.birds[id]).filter((p) => p.me === undefined).sort((a, b) => b.age - a.age || (a.id < b.id ? -1 : 1))[0];

// ---------- after every game
const news = (S, text) => L.say(S, text);
/** Badges grow with what was done, but a huge night by hand does not hand them all out at once. */
const bent = (t) => { const f = t[2] > 26 ? (26 + (t[2] - 26) * 0.3) / t[2] : 1; return t.map((v, i) => (i < 2 ? v : v * f)); };
/** used: how often each badge paid off in a match played by hand. Doing the thing itself counts on top of the line in the box score. */
function earn(S, t, g, used = {}) { const C = S.career, up = []; for (const id of badgeIds()) { const was = badgeAt(C, id); C.xp[id] = round(((C.xp[id] ?? 0) + Math.max(0, EARN[id][1](t, g)) + Math.min(24, 3 * (Number(used?.[id]) || 0))) * 10) / 10; if (badgeAt(C, id) > was) up.push([id, badgeAt(C, id)]); } return up; }
/** Brands that call when enough people know you: fans needed, name, what they sell, feathers a game. */
export const ADS = [[3000, "Shrimp-O's", 'the breakfast that looks back at you', 8], [12000, 'Backbend', 'knee pads for knees that go the other way', 14], [40000, 'Fizzbill', 'soda that comes out of your nose', 22], [120000, 'Puddle and Sons', 'wading pools for the serious bird', 32], [350000, 'A shoe of your own', 'three toes, your name on every one', 50]];
export const adsOpen = (C) => ADS.map((a, i) => [i, a]).filter(([i, a]) => C.fans >= a[0] && !C.ads.includes(i));
/** Feathers for turning up, before the game itself counts. */
export const wage = (C) => (C.deal?.pay ?? 0) + round(C.ads.reduce((n, i) => n + (ADS[i]?.[3] ?? 0), 0) * (1 + Life.boost(C, 'ads')));
const twin = (t) => [2, 3, 4, 5, 6].filter((i) => t[i] >= 10).length;
export const MILES = {
  win: ['First win', 100, (C) => C.wins > 0], thirty: ['Score 30 in a game', 200, (C) => (C.best.pts ?? 0) >= 30], fifty: ['Score 50 in a game', 500, (C) => (C.best.pts ?? 0) >= 50], triple: ['A triple-double', 400, (C) => !!C.flags.triple], start: ['Earn a place in the starting five', 300, (C) => C.trust >= 50], face: ['Become the face of the club', 800, (C) => C.trust >= 90], bronze: ['Five badges', 200, (C) => badgeIds().filter((b) => badgeAt(C, b) > 0).length >= 5], gold: ['Three gold badges', 700, (C) => badgeIds().filter((b) => badgeAt(C, b) > 2).length >= 3], hall: ['A Hall of Fame badge', 1000, (C) => badgeIds().some((b) => badgeAt(C, b) > 3)], twenty: ['Twenty badges', 600, (C) => badgeIds().filter((b) => badgeAt(C, b) > 0).length >= 20], forty: ['Every badge there is', 2500, (C) => badgeIds().every((b) => badgeAt(C, b) > 0)], halls: ['Five Hall of Fame badges', 2500, (C) => badgeIds().filter((b) => badgeAt(C, b) > 3).length >= 5], legend: ['A Legend badge', 3000, (C) => badgeIds().some((b) => badgeAt(C, b) > 4)],
  k1: ['1,000 points', 300, (C) => C.tot[2] >= 1000], k5: ['5,000 points', 800, (C) => C.tot[2] >= 5000], k15: ['15,000 points', 2000, (C) => C.tot[2] >= 15000], eighty: ['Reach 80 overall', 400, (C, S) => L.overall(hero(S)) >= 80], ninety: ['Reach 90 overall', 1200, (C, S) => L.overall(hero(S)) >= 90], fans: ['100,000 fans', 500, (C) => C.fans >= 1e5], rival: ['Beat your rival five times', 500, (C) => C.rivalled[0] >= 5], month: ['Bird of the month', 300, (C) => (C.life?.months ?? 0) > 0], medal: ['A medal with the national flock', 400, (C) => !!C.life?.medals.some((n) => n > 0)], captain: ['Become captain', 400, (C) => !!C.flags.captain], nest: ['A nest with everything', 1500, (C) => Object.keys(C.life?.nest ?? {}).length >= Object.keys(Life.NEST).length], ten: ['Ten seasons', 1000, (C) => (C.life?.hist.length ?? 0) >= 10], dimes: ['2,000 assists', 800, (C) => C.tot[4] >= 2000], glass: ['3,000 rebounds', 800, (C) => C.tot[3] >= 3000], thieves: ['500 steals', 700, (C) => C.tot[5] >= 500], sky: ['500 blocks', 700, (C) => C.tot[6] >= 500], rain: ['1,000 threes', 1000, (C) => C.tot[10] >= 1000], dozen: ['Twelve assists in a game', 250, (C) => (C.best.ast ?? 0) >= 12], tens: ['Make ten threes in a game', 600, (C) => (C.best.tpm ?? 0) >= 10], twentyb: ['Twenty rebounds in a game', 400, (C) => (C.best.reb ?? 0) >= 20], hundred: ['100 wins', 600, (C) => C.wins >= 100], lot: ['Every crew at the lot in one night', 400, (C) => (C.street?.best ?? 0) >= 5], king: ['Court king on the street', 800, (C) => (C.street?.rep ?? 0) >= 800],
  star: ['All-star', 500, (C) => C.honours.some((h) => h.k === 'star')], mvp: ['Most valuable', 1500, (C) => C.honours.some((h) => h.k === 'mvp')], ring: ['Champions', 1500, (C) => C.honours.some((h) => h.k === 'ring')], three: ['Champions three times', 4000, (C) => C.honours.filter((h) => h.k === 'ring').length > 2],
};
function miles(S) { const C = S.career, out = []; for (const [k, [n, pay, test]] of Object.entries(MILES)) if (!C.miles[k] && test(C, S)) { C.miles[k] = S.year; C.feathers += pay; out.push([n, pay]); news(S, `Milestone: ${n.toLowerCase()}.`); if (CROWNED.includes(k)) { C.crowns = (C.crowns | 0) + 1; news(S, 'A crown for a badge comes with it.'); } } return [...out, ...masters(S)]; }
/** Milestones that bring a crown. */
export const CROWNED = ['hall', 'triple', 'mvp', 'ring', 'k5', 'ninety', 'legend'];
/** What the last game brought, for the results card. */
export const lastGame = (S) => S.career.grades[0] ?? null;
/** Where the coach's trust settles by itself: higher when you are better than the others in your place, a little lower when you are not. */
export function due(S) { const p = hero(S), o = L.overall(p), T = S.clubs[S.club].roster.map((id) => S.birds[id]).filter((q) => q.me === undefined && Math.abs(q.pos - p.pos) < 2).map((q) => L.overall(q)).sort((a, b) => b - a), them = T.length ? (T[0] + (T[1] ?? T[0])) / 2 : o; return clamp(45 + (o - them) * 2, 38, 72); }
/** Called by the league after every day. Books the game, pays, and lets the coach, the locker room and the fans have an opinion. */
export function careerNight(S) {
  const C = S.career; if (C.stage !== 'pro') { C.todo = []; return; }
  for (const g of C.todo.splice(0)) {
    const t = g.s, p = hero(S), o = L.overall(p), k = clamp(31 / S.games, 0.5, 1.6); if (!t) { C.grades.unshift({ y: S.year, d: S.day, foe: g.foe, won: g.won, us: g.us, them: g.them, out: true }); continue; }
    const n = gradeOf(t, o, g.real), was = roleAt(C.trust), base = round((30 + 14 * n + (g.won ? 25 : 0)) * (g.real ? 1.5 : 1) * (g.post ? 1.3 : 1) * k), goals = (g.goals ?? []).filter((q) => q.done).length * 45, up = earn(S, g.real ? bent(t) : t, g, g.used); C.feathers += base + goals + round(wage(C) * k);
    C.trust = pct(C.trust + ((n - 4) * 0.8 * (n < 4 ? 1 - Life.boost(C, 'calm') : 1) + (g.won ? 0.4 : -0.3) - (C.trust - due(S)) * 0.05) * k); C.chem = pct(C.chem + (t[4] * 0.16 - t[7] * 0.2 + (g.won ? 0.7 : -0.8) - (C.chem - 50) * 0.03) * k); C.fans = round(C.fans + (t[2] * 7 + n * 15) * (g.won ? 1.3 : 1) * (1 + Math.sqrt(C.fans) / 70) * k * (g.post ? 2 : 1) * (1 + Life.boost(C, 'fans')));
    t.forEach((v, i) => { C.tot[i] += v; }); C.played++; if (g.won) C.wins++; for (const s of ['pts', 'reb', 'ast', 'stl', 'blk', 'tpm']) C.best[s] = Math.max(C.best[s] ?? 0, t[P[s]]); if (twin(t) > 2) C.flags.triple = (C.flags.triple ?? 0) + 1; if (L.clubOf(S, C.rival) === g.foe) C.rivalled[g.won ? 0 : 1]++;
    if (g.used) { C.work ??= {}; for (const id of badgeIds()) if (g.used[id] > 0) C.work[id] = (C.work[id] | 0) + g.used[id]; }
    for (const [id, tier] of up) news(S, `New badge: ${TIER[tier - 1]} ${BADGE_NAMES[id]}.`); const now = roleAt(C.trust); if (now !== was) news(S, now > was ? `Coach ${coachOf(S)} makes you ${now === 3 ? 'a starter' : ROLES[now][0].toLowerCase()}.` : `Coach ${coachOf(S)} moves you down to ${ROLES[now][0].toLowerCase()}.`);
    const extra = Life.afterGame(S, host, { n, top: 8, won: g.won, post: g.post, foe: CLUBS[g.foe]?.nick ?? 'others', share: k, line: `${t[2]} points, ${t[3]} rebounds, ${t[4]} assists` }); captaincy(S);
    C.grades.unshift({ y: S.year, d: S.day, foe: g.foe, won: g.won, us: g.us, them: g.them, n, paid: base + goals, wage: round(wage(C) * k), s: t, up, goals: g.goals, used: g.used, role: now === was ? 0 : now > was ? 1 : -1, real: !!g.real, miles: [...extra, ...miles(S)] }); C.wait++;
  }
  C.grades.length = Math.min(C.grades.length, 12); if (!C.talk && C.wait >= 2) next(S);
}

// ---------- the captain
/** Trusted by the coach and liked by the room: then the C goes on your shirt, until you change clubs. */
function captaincy(S) { const C = S.career; if (C.flags.captain === S.club || C.trust < 80 || C.chem < 68) return; C.flags.captain = S.club; L.say(S, `${hero(S).name} is the new captain of the ${CLUBS[S.club].nick}.`); }
export const isCaptain = (S) => S.career.flags.captain === S.club;
/** Once a season a captain may ask for something, and gets it. what: 'system' with the new way to play, or 'work': everybody trains an hour longer. */
export const canAsk = (S) => isCaptain(S) && S.career.flags.said !== S.year;
export function captainSays(S, what, arg) {
  const C = S.career, T = S.clubs[S.club]; if (!canAsk(S)) return ''; if (what === 'system') { if (!L.SYSTEMS[arg] || T.sys === arg) return ''; T.sys = arg; C.flags.said = S.year; L.settleAll(S); L.say(S, `The ${CLUBS[S.club].nick} change their ways: ${L.SYSTEMS[arg][0].toLowerCase()}.`); return `${L.SYSTEMS[arg][0]} it is. Coach ${coachOf(S)} drew it on the board and pretended that it was their own idea.`; }
  if (what === 'work') { const rng = makeRng(`${S.seed}/${S.year}/hour`); let n = 0; for (const id of T.roster) { const p = S.birds[id]; if (id === ME) continue; const i = rng.int(0, SK.length - 1); if (p.r[i] < Math.min(97, (p.pot ?? 80) + 6)) { p.r[i]++; n++; } } C.flags.said = S.year; C.chem = pct(C.chem - 3); L.settleAll(S); return `Nobody cheered. ${n} of them got better at something.`; } return '';
}

// ---------- your own style
export { FORMS };
/** The kinds of takeover that can be chosen, and the group of badges that opens each of them. */
export const TAKEN = { shoot: ['Shooting', 'shoot'], finish: ['Finishing', 'finish'], play: ['Playmaking', 'make'], guard: ['Defence', 'guard'], board: ['Rebounding', 'body'] };
export const mayTake = (C, k) => !!TAKEN[k] && rankIn(C, TAKEN[k][1]) > 0, mayTwo = (C) => Object.keys(TAKEN).some((k) => rankIn(C, TAKEN[k][1]) > 2);
export function style(S, k, v) { const C = S.career; C.style ??= {}; if (k === 'form') { if (!FORMS[v]) return false; C.style.form = v; return true; } if (v !== '' && !mayTake(C, v)) return false; if (k === 'two' && v !== '' && (!mayTwo(C) || v === C.style.take)) return false; if (k !== 'take' && k !== 'two') return false; C.style[k] = v; if (k === 'take' && C.style.two === v) C.style.two = ''; return true; }
export const styleOf = (C) => ({ form: FORMS[C.style?.form] ? C.style.form : 'plain', take: mayTake(C, C.style?.take) ? C.style.take : '', two: C.style?.take && mayTwo(C) && mayTake(C, C.style?.two) ? C.style.two : '' });

// ---------- talks
/** Everybody a talk may mention, and how things stand. */
export function around(S) { const C = S.career, r = S.birds[C.rival], rc = r && L.clubOf(S, r.id), T = S.clubs[S.club], N = L.nextGame(S), last = C.grades[0]; return { S, C, me: hero(S).name, coach: coachOf(S), agent: AGENT, elder: elder(S)?.name ?? 'The equipment bird', rival: r?.name ?? 'Your old rival', rivalHere: !!rc && rc !== S.club, meets: !!N && N.foe === rc, club: CLUBS[S.club], w: T.w, l: T.l, run: T.run, last, role: roleAt(C.trust), day: S.day, games: S.games, year: S.year, phase: S.phase, late: S.day > S.games * 0.6, o: L.overall(hero(S)), levels: badgeIds().map((id) => badgeAt(C, id)) }; }
function next(S) { const C = S.career, x = around(S); for (const [id, T] of Object.entries(TALKS)) { if (S.guest && /^meet/.test(id)) continue; if (C.told[id] && !(T.again && S.year > C.told[id])) continue; if (T.when(x)) { C.talk = id; return; } } }
/** The talk that waits, ready to show: { who, text, say: [answers] } or null. */
export function talkNow(S) { const T = TALKS[S.career.talk]; if (!T) return null; const x = around(S); return { id: S.career.talk, who: T.who(x), text: T.text(x), say: T.say.map((q) => q[0]) }; }
/** Your answer, by number. Returns what they say to that, and what it changed. */
export function reply(S, i) {
  const C = S.career, T = TALKS[C.talk], q = T?.say[i]; if (!q) return null; const x = around(S), D = q[2] ?? {}, did = []; C.told[C.talk] = S.year; C.talk = null; C.wait = 0;
  for (const [k, n] of [['trust', 'Coach'], ['chem', 'Locker room']]) if (D[k]) { C[k] = pct(C[k] + D[k]); did.push(`${n} ${D[k] > 0 ? '+' : ''}${D[k]}`); } if (D.fans) { const f = round(D.fans * Math.max(1, Math.sqrt(C.fans / 5000))); C.fans = Math.max(0, C.fans + f); did.push(`Fans ${f > 0 ? '+' : ''}${f}`); } if (D.feathers) { C.feathers = Math.max(0, C.feathers + D.feathers); did.push(`Feathers ${D.feathers > 0 ? '+' : ''}${D.feathers}`); } if (D.train) { drill(S, D.train, 25); did.push(`${GROUPS[D.train][0]} badges`); } if (D.flag) C.flags[D.flag] = i + 1; miles(S); L.settleAll(S); return { text: q[1](x), did };
}
const drill = (S, g, n) => { const C = S.career, up = []; n *= 1 + Life.boost(C, 'drill'); for (const id of GROUPS[g][2]) { const was = badgeAt(C, id); C.xp[id] = round(((C.xp[id] ?? 0) + n) * 10) / 10; if (badgeAt(C, id) > was) up.push([id, badgeAt(C, id)]); } return up; };

// ---------- evenings: one thing between two games
export const NIGHTS = { shoot: ['Shooting drills', 'Shooting badges grow'], finish: ['Finishing drills', 'Finishing badges grow'], make: ['Ball handling', 'Playmaking badges grow'], guard: ['Defensive slides', 'Defence badges grow'], body: ['Weights', 'Athletics badges grow, and every third visit adds a point of strength, speed or stamina'], film: ['Film with the coach', 'The coach trusts you more'], dinner: ['Dinner with the team', 'The locker room likes you more, and teammates play better with you'], fans: ['Meet the fans', 'More fans, and more brands who call'] };
export const dayKey = (S) => `${S.year}/${S.phase}/${S.day}`; export const canNight = (S) => S.career.stage === 'pro' && ['regular', 'playoffs'].includes(S.phase) && S.career.did !== dayKey(S);
/** Returns what came of it, in words, or an empty text when the day is used up. */
export function night(S, k) {
  const C = S.career; if (!NIGHTS[k] || !canNight(S)) return ''; C.did = dayKey(S); if (GROUPS[k]) { const up = drill(S, k, 14).map(([id, t]) => `${TIER[t - 1]} ${BADGE_NAMES[id]}!`); if (k === 'body') { C.sweat = (C.sweat ?? 0) + 1; if (C.sweat % 3 === 0) { const p = hero(S), i = [9, 10, 11].filter((q) => p.r[q] < C.caps[q]).sort((a, b) => p.r[a] - p.r[b])[0]; if (i !== undefined) { p.r[i]++; up.push(`${SKILLS[SK[i]]} is now ${p.r[i]}.`); } } } miles(S); return up.join(' ') || `${GROUPS[k][0]} badges are a little closer.`; }
  if (k === 'film') { C.trust = pct(C.trust + 2 * (1 + Life.boost(C, 'film'))); L.settleAll(S); return `Coach ${coachOf(S)} likes that you came.`; } if (k === 'dinner') { C.chem = pct(C.chem + 5 * (1 + Life.boost(C, 'dinner'))); return 'The bill was enormous. It was worth it.'; } const f = round((150 + C.fans * 0.012) * (1 + Life.boost(C, 'meet'))); C.fans += f; return `${f} new fans.`;
}
/** Badge work from a practice game. */
/** A game on the street (careerStreet.js): badges grow a little, and no coach is watching. */
export function streetGame(S, t, used) { return { up: t ? earn(S, t.map((v) => v * 0.2), { us: 0, them: 9 }, used) : [], miles: miles(S) }; }
export function practised(S, t, used) { const C = S.career; C.did = dayKey(S); const up = earn(S, t.map((v) => v * 0.5), { us: 0, them: 9 }, used); C.trust = pct(C.trust + 1.5); C.chem = pct(C.chem + 2); miles(S); return up; }

// ---------- aims
const AVG = [['pts', 'points', 9, 0.55], ['ast', 'assists', 2.5, 0.12], ['reb', 'rebounds', 3, 0.13]];
/** Four things to try for this year. */
function aims(S) { const C = S.career, rng = makeRng(`${S.seed}/${S.year}/aims`), o = L.overall(hero(S)), pos = hero(S).pos, main = AVG[0], side = AVG[pos < 2 ? 1 : 2], mk = ([k, n, a, by]) => { const v = Math.max(2, round((a + (o - 60) * by) * rng.range(0.9, 1.15) * (L.simOf(S) / 12))); return { k: 'avg', s: k, n: v, text: `Average ${v} ${n}` }; }, role = Math.min(5, roleAt(C.trust) + 1); return [mk(main), mk(side), { k: 'role', n: role, text: role === 5 ? 'Be the face of the club at the end' : `Be ${role === 3 ? 'a starter' : ROLES[role][0].toLowerCase()} or better at the end` }, rng.chance(0.5) ? { k: 'over', n: Math.min(97, o + 5), text: `Reach ${Math.min(97, o + 5)} overall` } : { k: 'post', text: 'Reach the playoffs' }]; }
export const aimDone = (S, q) => ({ avg: () => L.avg(hero(S), q.s) >= q.n, role: () => roleAt(S.career.trust) >= q.n, over: () => L.overall(hero(S)) >= q.n, post: () => S.phase !== 'regular' && !!S.out?.all[0].some((s) => [s.a, s.b].includes(S.club)) }[q.k])();
/** Three small ones for a game played by hand, counted on the court as it is. */
/** The third aim of an evening asks how you play, not how much: [weight by place on the floor (guards, big birds), text, how many, did it happen]. */
const MANNERS = {
  tov: [[3, 1], 'Lose the ball %', (k) => Math.max(1, round(1.4 * k)), (b, n) => (b.tov ?? 0) <= n, (n) => (n === 1 ? 'once at most' : `${n} times at most`)], half: [[2, 3], 'Make half of your shots, and take at least %', (k) => Math.max(3, round(5 * k)), (b, n) => (b.fga ?? 0) >= n && b.fgm * 2 >= b.fga], plus: [[2, 2], 'Your side wins the minutes you play', () => 1, (b) => (b.plus ?? 0) > 0],
  used: [[2, 2], 'Your badges pay off % times', (k) => Math.max(3, round(6 * k)), (b, n) => Object.values(b.used ?? {}).reduce((a, v) => a + v, 0) >= n], foul: [[1, 2], 'Foul %', (k) => Math.max(1, round(k)), (b, n) => (b.fouls ?? 0) <= n, (n) => (n === 1 ? 'once at most' : `${n} times at most`)], both: [[2, 2], 'Help with % rebounds and assists', (k) => Math.max(2, round(5 * k)), (b, n) => (b.reb ?? 0) + (b.ast ?? 0) >= n], stop: [[1, 2], 'Steal the ball or block a shot, % times', (k) => Math.max(2, round(2 * k)), (b, n) => (b.stl ?? 0) + (b.blocks ?? 0) >= n],
};
/** Three things to try in tonight's game: two of them fit your place on the floor and grow a little with you, and one asks how you play. Nothing that was asked last time, as far as that goes. */
export function gameAims(S) {
  const rng = makeRng(`${S.seed}/${S.year}/${S.day}/${S.phase}/tonight`), p = hero(S), k = S.mins / 2, big = p.pos > 2 ? 1 : 0, up = 1 + clamp((L.overall(p) - 64) / 60, 0, 0.5), pick = (L1) => { let x = rng.next() * L1.reduce((n, q) => n + q[1], 0); for (const q of L1) if ((x -= q[1]) <= 0) return q[0]; return L1.at(-1)[0]; };
  const all = [['pts', 8, 'Score %', 3, 3], ['tpm', 2, 'Make % threes', p.r[SK.indexOf('three')] >= 68 ? 3 : 0.5, p.r[SK.indexOf('three')] >= 68 ? 2 : 0, 'Make a three'], ['ast', 2.4, 'Give % assists', 3, 1, 'Give an assist'], ['reb', 3, 'Grab % rebounds', 1, 3.5, 'Grab a rebound'], ['stl', 1, 'Steal the ball % times', 1.5, 0.7, 'Steal the ball'], ['blocks', 1, 'Block % shots', 0.3, 1.6, 'Block a shot']], out = [];
  while (out.length < 2) { const s = pick(all.map((q) => [q[0], q[3 + big]])); if (out.some((q) => q.s === s)) continue; const [, n, t, , , one] = all.find((q) => q[0] === s), v = Math.max(1, round(n * k * up * rng.range(0.8, 1.3))); out.push({ s, n: v, text: (v === 1 && one ? one : t).replace('%', v) }); }
  const was = (S.day + S.year) % 2, M = Object.entries(MANNERS).filter((_, i) => i % 2 === was), m = pick(M.map(([id, q]) => [id, q[0][big]])), Q = MANNERS[m], v = Q[2](k); return [...out, { m, n: v, text: Q[1].replace('%', Q[4]?.(v) ?? v) }];
}
export const aimsMet = (list, b) => list.map((q) => ({ ...q, done: !!b && (q.m ? !!MANNERS[q.m]?.[3](b, q.n) && (b.onFloor ?? 99) > 20 : (b[q.s] ?? 0) >= q.n) }));

// ---------- between seasons
/** The year is over: honours, goals and age. Then the summer goes by and everybody else does their business. Returns a summary for the screen. */
export function summer(S) {
  const C = S.career, p = hero(S), pz = S.prize ?? {}, got = [], add = (k, text, pay) => { pay = round(pay * (1 + Life.boost(C, 'honour'))); C.honours.push({ y: S.year, c: S.club, k, text }); C.feathers += pay; got.push([text, pay]); }; for (const [k, id, text, pay] of [['mvp', pz.mvp?.[0], 'Most valuable', 2500], ['dpoy', pz.guard?.[0], 'Best defender', 1500], ['young', pz.young?.[0], 'Best newcomer', 1200], ['sixth', pz.sixth?.[0], 'Best off the bench', 1000], ['top', pz.top?.[0], 'Top scorer', 1200], ['fmvp', pz.finals?.[0], 'Best in the finals', 2000]]) if (id === ME) add(k, text, pay); if (S.stars?.includes(ME)) add('star', 'All-star', 800); if (S.out?.champ === S.club) add('ring', 'Champions', 2500);
  const goals = C.goals.map((q) => ({ ...q, done: aimDone(S, q) })); for (const q of goals) if (q.done) C.feathers += 400; miles(S); C.crowns = (C.crowns | 0) + 1; const line = p.t[0] ? L.line(p.t) : 'No games', rec = `${S.clubs[S.club].w}-${S.clubs[S.club].l}`; Life.closeYear(S, host, got); miles(S); C.deal.years--; const was = L.overall(p); L.toDraft(S); L.toMarket(S); const old = 33 + Life.boost(C, 'age'); if (p.age > old) { const n = p.age - old; for (const i of [0, 6, 9, 10, 11]) { C.caps[i] = Math.max(40, C.caps[i] - n); p.r[i] = Math.min(p.r[i], C.caps[i]); } } C.offers = C.deal.years <= 0 ? offers(S) : null; C.year = { got, goals, line, rec, fell: was - L.overall(p) }; return C.year;
}
/** What the clubs would pay, in feathers a game. */
function offers(S) {
  const C = S.career, p = hero(S), o = L.overall(p), rng = makeRng(`${S.seed}/${S.year}/offers`), best = (c) => Math.max(40, ...S.clubs[c].roster.map((id) => S.birds[id]).filter((q) => q.me === undefined && q.pos === p.pos).map((q) => L.overall(q))), mk = (c, k) => { const gap = o - best(c), trust = clamp(round(50 + gap * 2.2), 12, 92); return { c, pay: Math.max(15, round((12 + Math.max(0, o - 58) * 2.6 + Math.min(25, C.fans / 20000)) * k)), years: rng.int(1, 4), trust }; }, others = L.ids(S).filter((c) => c !== S.club).map((c) => [c, rng.next() + (o - best(c)) * 0.03]).sort((a, b) => b[1] - a[1]).slice(0, 4).map((q) => mk(q[0], rng.range(0.85, 1.25)));
  return [...(C.trust > 15 ? [{ ...mk(S.club, 0.95 + C.trust / 500), trust: C.trust, home: true }] : []), ...others];
}
export function signDeal(S, i) { const C = S.career, q = C.offers?.[i]; if (!q) return false; C.deal = { club: q.c, pay: q.pay, years: q.years }; C.offers = null; if (q.c !== S.club) { go(S, q.c); C.trust = q.trust; C.chem = 40; L.settleAll(S); } L.say(S, `${hero(S).name} signs with the ${CLUBS[q.c].name} for ${q.years} year${q.years > 1 ? 's' : ''}.`); return true; }
/** On to the next year, once there is a contract. */
export function nextYear(S) { const C = S.career; if (S.phase !== 'market' || C.offers || C.stage !== 'pro') return false; L.newYear(S); C.trust = clamp(C.trust * 0.92 + 3, 5, 95); C.chem = Life.boost(C, 'summer') ? round(C.chem * 0.9 + 6) : round(C.chem * 0.7 + 15); C.goals = aims(S); C.year = null; C.grades = []; L.settleAll(S); return true; }
/** Asking to be traded, once a season. Returns { ok, why }. */
export function askTrade(S, c) {
  const C = S.career, p = hero(S), o = L.overall(p), T = S.clubs[c]; if (C.asked === S.year) return { ok: false, why: 'You have asked once this season. That is all anybody gets.' }; if (!L.canTrade(S)) return { ok: false, why: 'The trade deadline has passed.' }; if (!T || c === S.club) return { ok: false, why: '' };
  C.asked = S.year; const L0 = T.roster.map((id) => S.birds[id]).filter((q) => q.me === undefined && Math.abs(q.pos - p.pos) < 2), top = Math.max(...L0.map((q) => L.overall(q))), swap = L0.filter((q) => L.overall(q) <= o + 6).sort((a, b) => L.overall(b) - L.overall(a))[0]; if (!swap || o < top - 14) { C.trust = pct(C.trust - 8); return { ok: false, why: `The ${CLUBS[c].nick} say no. They want somebody stronger. Coach ${coachOf(S)} heard about it.` }; }
  const from = S.club; L.swapBirds(S, from, c, [ME], [swap.id]); go(S, c); C.deal.club = c; C.trust = clamp(round(48 + (o - top) * 2), 12, 80); C.chem = 35; C.fans = round(C.fans * 0.95); L.settleAll(S); L.say(S, `Trade: ${p.name} (${o}) to the ${CLUBS[c].nick}, ${swap.name} (${L.overall(swap)}) to the ${CLUBS[from].nick}.`); return { ok: true, why: `You are a ${CLUBS[c].nick.replace(/s$/, '')} now.` };
}
const WORTH = { ring: 12, mvp: 14, fmvp: 9, dpoy: 6, young: 5, sixth: 4, top: 6, star: 4, three: 2, jam: 2 };
/** How the hall of fame sees it. */
export const legacy = (C) => round(C.honours.reduce((n, h) => n + (WORTH[h.k] ?? 0), 0) + C.tot[2] / 900 + C.tot[4] / 450 + C.tot[3] / 550 + Life.lasting(C));
export const verdict = (n) => (n >= 200 ? 'One of the greatest there has ever been' : n >= 100 ? 'In the Hall of Fame at the first vote' : n >= 50 ? 'In the Hall of Fame' : n >= 18 ? 'A name people remember' : 'A good pro');
export const mayStop = (S) => S.career.stage === 'pro' && S.phase === 'market' && S.year >= 1, mustStop = (S) => hero(S).age >= 41;
export function retire(S) { const C = S.career; if (!mayStop(S)) return false; C.stage = 'done'; C.offers = null; C.talk = null; return true; }
/** The badges and level that go onto the court with the flamingo. */
export const cardFor = (S) => { const C = S.career, on = badgeIds().filter((id) => badgeAt(C, id) > 0); return { badges: on, tiers: Object.fromEntries(on.map((id) => [id, badgeAt(C, id) - 1])), grade: true, style: styleOf(C) }; };
/** What the flamingo takes along into quick play. */
export const courtOf = (S) => { const p = hero(S), C = S.career; return { r: [...p.r], ovr: L.overall(p), type: L.typeOf(p), bt: Object.fromEntries(badgeIds().map((id) => [id, badgeAt(C, id)]).filter(([, v]) => v > 0)), style: styleOf(C) }; };
/** Hands every player the card of the newest career under its name, or null. files: courtFiles. */
export async function handOut(players, files) { const list = await files.list('career'), found = new Map(); for (const f of list) { if (players.every((p) => found.has(p.name))) break; let S = null; try { S = L.reviveLeague(await files.load(f.id)); } catch { /* not a career that can be read */ } if (!S?.career) continue; const n = hero(S).name; if (!found.has(n)) found.set(n, courtOf(S)); } for (const p of players) p.court = found.get(p.name) ?? null; }
/** Makes sense of a career read back from a file, or says no. */
export function soundCareer(S) {
  const C = S.career, n = (v) => Number.isFinite(v); if (C?.v !== 1 || !S.birds[ME] || !['intro', 'show', 'draft', 'pro', 'done'].includes(C.stage) || !Array.isArray(C.caps) || C.caps.length !== SK.length || !C.caps.every(n) || S.birds[ME].r?.length !== SK.length || !S.birds[ME].r.every(n) || ![C.feathers, C.trust, C.chem, C.fans].every(n) || !BUILDS[C.b] || !GROUPS[C.second]) return false; if (['pro', 'done'].includes(C.stage) && !S.clubs[S.club].roster.includes(ME)) return false;
  for (const k of ['grades', 'todo', 'honours', 'ads', 'goals']) if (!Array.isArray(C[k])) C[k] = []; C.crowns = Number.isFinite(C.crowns) ? clamp(C.crowns | 0, 0, 99) : clamp(S.year | 0, 1, 5); Life.soundLife(C); C.mentor = C.mentor?.name ? { name: `${C.mentor.name}`, n: Number(C.mentor.n) || 0 } : null; for (const k of ['style', 'xp', 'told', 'flags', 'miles', 'best', 'over', 'crowned', 'ranks', 'work']) C[k] = C[k] && typeof C[k] === 'object' ? C[k] : {}; if (!TALKS[C.talk]) C.talk = null; if (!Array.isArray(C.tot) || C.tot.length !== 14) C.tot = Array(14).fill(0); if (C.offers) { C.offers = C.offers.filter((q) => S.clubs[q?.c]); if (!C.offers.length) C.offers = null; } return true;
}
