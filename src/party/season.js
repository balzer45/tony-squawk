// The Flamingsketball league: thirty-two clubs, whole seasons, playoffs, trades, a draft and the years after that. Plain data and rules, no screen, so all of it runs in the tests.
// Everything that happens comes from a seed kept in the league itself. A game is either played on the court (see entrantsFor and played) or worked out possession by possession.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { rivalLook, rivalName } from '../game/Campaign.js';
import { buildTuning } from '../sim/tuning.js';
import { partyStats } from './stats.js';
import { CLUBS, CLUB_IDS, OWN_ID, WINGS, cleanClub, rating, useClubs, cleanLooks } from './hoopsTeams.js';
import { PLAIN, bodyOf } from './hoopsCards.js';
import { LEAGUE, shirt } from './hoopsLeague.js';
import { cleanTend, often, tendsOf } from './hoopsTend.js';
import { BUILDS, LEAN, SKILLS, SPOTS, SPOT_NAMES, SYSTEMS, fitOf, fitWord, pickBuild } from './hoopsBuilds.js';

import { badgeIds, benchSpot, cardFor, careerNight, soundCareer } from './career.js';
import { giftFrom, levelsFrom, skillsOf } from './hoopsCards.js';
export { SKILLS, SPOTS, SPOT_NAMES, SYSTEMS, BUILDS, fitOf, fitWord };
const SK = Object.keys(SKILLS);
export const LENGTHS = { 16: 3, 31: 5, 62: 7, 82: 7, 15: 3, 30: 5, 60: 7 };   // games for every club, and how long a playoff series is. 15, 30 and 60 are from the days of sixteen clubs
export const ROSTER = { min: 10, max: 15 }, CAP = 60, MIN_PAY = 1, FOCUS = { all: 'A bit of everything', shoot: 'Shooting', guard: 'Defense', make: 'Passing and dribbling', legs: 'Fitness' };
const FOCUS_ON = { all: SK, shoot: ['rim', 'mid', 'three', 'free'], guard: ['guard', 'protect', 'board'], make: ['handle', 'pass'], legs: ['speed', 'power', 'motor'] };
const COLS = ['g', 'min', 'pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta'], ZERO = () => COLS.map(() => 0), AT = Object.fromEntries(COLS.map((k, i) => [k, i]));
const WEIGH = [[9, 8, 12, 4, 15, 16, 3, 12, 1, 12, 3, 5], [11, 11, 17, 5, 10, 7, 4, 13, 2, 11, 4, 5], [13, 10, 13, 4, 7, 6, 8, 12, 6, 10, 6, 5], [15, 7, 8, 3, 4, 4, 14, 9, 14, 7, 10, 5], [18, 4, 3, 3, 2, 4, 18, 6, 21, 5, 12, 4]].map((w) => { const n = w.reduce((a, b) => a + b, 0); return w.map((x) => x / n); });
/** The clubs of this league, which ones people run, and whose turn it is to say "you". */
/** Minutes in a quarter of a game that is worked out. A match on the court is counted up to that length: 2 minute quarters count 6 times when it is 12, and 5 times when it is 10. */
export const SIMS = [8, 10, 12], simOf = (S) => (SIMS.includes(S.sim) ? S.sim : 12), timesOf = (S, mins = S.mins) => simOf(S) / mins, timesWord = (k) => (k === 1 ? 'as they are' : `${+k.toFixed(1)} times`);
export const ids = (S) => Object.keys(S.clubs), runs = (S, c) => S.users.includes(c);
/** In a career the club belongs to its coach: you play there, and the club does its own business. */
const hands = (S, c) => runs(S, c) && !S.career;
/** Does something as another club: S.club is always the one that acts and that the screens belong to. */
export function as(S, club, f) { const was = S.club; if (!runs(S, club)) return undefined; S.club = club; try { return f(); } finally { S.club = was; } }
const bell = (r) => (r.next() + r.next() + r.next()) / 1.5 - 1, round = Math.round, sum = (L, f) => L.reduce((n, x) => n + f(x), 0), at = (p, k) => p.r[SK.indexOf(k)];

/** One number for a bird in its own place on the floor. One from an old file that nobody ever gave a place counts as a small forward. */
export const overall = (p, pos = p.pos ?? 2) => round(clamp(sum(WEIGH[pos], (w) => w * 0) + p.r.reduce((n, v, i) => n + v * WEIGH[pos][i], 0), 25, 99));
/** What a season of it costs, in millions of shrimp bucks. */
export const askOf = (p) => { const o = overall(p) + Math.max(0, p.pot - overall(p)) * 0.15 - Math.max(0, p.age - 33) * 1.5; return Math.max(MIN_PAY, round(0.9 * Math.max(0, (o - 60) / 10) ** 3.05 * 10) / 10 + MIN_PAY); };
/** What a club would give for it. Stars are worth far more than two good birds, the young more than the old. */
export const worth = (p) => { const o = overall(p), eff = o + Math.max(0, p.pot - o) * (p.age < 23 ? 0.55 : p.age < 26 ? 0.35 : 0.1) - Math.max(0, p.age - 30) * 1.3 - (p.hurt > 5 ? 3 : 0), cheap = clamp((askOf(p) - p.pay) / 12, -1, 1) * 1.6; return 1.13 ** (eff + cheap - 60); };

export function hatch(S, rng, { pos, level, age, sys, odd }) {
  const id = `p${S.next++}`, called = (S.called ??= new Set(Object.values(S.birds).map((q) => q.name))), first = (S.firsts ??= new Set([...called].map((n) => n.split(' ')[0]))); let name; for (let i = 0; i < 60; i++) { name = rivalName(rng); if (!called.has(name) && (i > 12 || !first.has(name.split(' ')[0]))) break; } called.add(name); first.add(name.split(' ')[0]);
  const b = pickBuild(rng, pos, sys, odd), bend = BUILDS[b][2], r = LEAN[pos].map((d, i) => round(clamp(level + d + (bend[SK[i]] ?? 0) + bell(rng) * 5, 25, 98))), p = { id, name, pos, b, age, r, pot: 0, hurt: 0, years: 0, pay: 0, exp: Math.max(0, age - 20), t: ZERO(), car: [], face: `${S.seed}/${id}` }, off = level - overall(p); p.r = r.map((v) => round(clamp(v + off, 25, 99))); p.pot = round(clamp(overall(p) + (age < 28 ? (28 - age) * 1.5 * rng.range(0.1, 1.35) : 0), overall(p), 99)); return (S.birds[id] = p);
}
/** Somebody from the league as it stands today: always the same skills, whatever the season's seed. q: a line of hoopsLeague.js. */
export function famous(S, q) {
  const id = `p${S.next++}`, rng = makeRng(`league/${q.name}`), bend = BUILDS[q.b][2], base = q.ovr > 72 ? 72 + (q.ovr - 72) * 0.4 : q.ovr, raw = LEAN[q.pos].map((d, i) => base + d + (bend[SK[i]] ?? 0) + (q.bump[i] ?? 0) * 1.15 + bell(rng) * 2), top = Math.max(...WEIGH[q.pos]), rise = WEIGH[q.pos].map((w, i) => clamp(0.12 + 0.88 * (w / top) ** 0.8 + ((bend[SK[i]] ?? 0) + (q.bump[i] ?? 0)) * 0.03, 0.08, 1.3)), at1 = (d) => raw.map((v, i) => round(clamp(v + d * rise[i], 25, 99)));   /* a great bird is great at what its place asks for, not at everything */ let best = 0, miss = 99; for (let d = -20; d <= 80; d += 0.5) { const m = Math.abs(overall({ r: at1(d), pos: q.pos }) - q.ovr) + Math.abs(d) * 0.001; if (m < miss) { miss = m; best = d; } }
  const p = { id, name: q.name, pos: q.pos, b: q.b, age: q.age, r: at1(best), pot: 0, hurt: 0, years: 0, pay: 0, exp: Math.max(0, q.age - 20), t: ZERO(), car: [], face: `league/${q.name}`, big: [q.tall, q.heavy], pro: 1, ...(q.tend ? { td: { ...q.tend } } : {}) }; if (q.set) for (const i in q.set) p.r[i] = q.set[i]; p.pot = Number.isFinite(q.pot) ? Math.max(q.pot, overall(p)) : round(clamp(overall(p) + (q.age < 27 ? (27 - q.age) * 1.3 * rng.range(0.4, 1.3) : 0), overall(p), 99)); return (S.birds[id] = p);
}
/** The names in use are only a shortcut while birds are being made; they never go into a save. */
const named = (S) => { delete S.called; delete S.firsts; };
/** What a league bird looks like. Worked out from its seed, so the save stays small. */
export const lookOf = (p) => { if (p.wear) return { ...p.wear, gear: {} }; const L = { ...rivalLook(makeRng(`look/${p.face}`), 3), gear: {} }; if (!p.big) return L; const [tall, heavy] = p.big, up = clamp((tall - 78.5) / 9, -1, 1), wide = clamp((heavy - tall * 2.75) / 45, -1, 1); return { ...L, form: { ...L.form, leg: up, neck: up * 0.8, legW: wide * 0.5, chest: wide * 0.7, belly: Math.max(-0.6, wide * 0.5), wings: up * 0.6 } }; };

// ---------- people who play: their flamingo is on the roster like everybody else
/** ps: [{ name, mods, club?, owner? }] for every player here. A flamingo is known by its name, stays with its club, and stays off the floor while its player is not here. Newcomers join S.club, or a club of their own when it is full. */
export function seatHumans(S, ps) {
  if (S.career) { const p = S.birds.h0; p.me = 0; p.away = false; if (ps[0]) p.name = ps[0].name; if (S.career.stage === 'pro') order(S, S.club); return; }
  const H = Object.values(S.birds).filter((p) => p.me !== undefined), used = new Set(), mineNow = ps.map((h) => { const p = H.find((q) => q.name === h.name && !used.has(q)); if (p) used.add(p); return p; });
  ps.forEach((h, i) => { if (mineNow[i]) return; let p = h.owner?.[0] ? null : H.find((q) => q.id === `h${i}` && !used.has(q)); if (!p) { let n = 0; while (S.birds[`h${n}`]) n++; if (n > 15) p = H.find((q) => !used.has(q)); if (!p) p = S.birds[`h${n}`] = { id: `h${n}`, me: i, name: h.name, pos: -1, age: 20, r: [], pot: 99, hurt: 0, years: 9, pay: 0, exp: 0, t: ZERO(), car: [] }; } used.add(p); mineNow[i] = p; });
  for (const p of H) { p.away = true; p.me = 99; }
  mineNow.forEach((p, i) => {
    const h = ps[i], B = partyStats(buildTuning(h.mods)), R = rating({ S: B, human: 0, id: 0 });
    Object.assign(p, { name: h.name, away: false, me: i, r: p.fix ? [...p.fix] : skillsOf(B, R.n) }); const now = clubOf(S, p.id); let home = h.club && runs(S, h.club) ? h.club : now && runs(S, now) ? now : S.club; if (now !== home && people(S, home) >= 5) home = S.users.find((c) => people(S, c) < 5) ?? takeOver(S, table(S).map((t) => t.id).find((c) => !runs(S, c))); join(S, p, home);
  });
  for (const c of S.users) order(S, c);
}
/** How many people play for a club today. here: is anybody of that club in the room? */
export const people = (S, c) => S.clubs[c].roster.filter((id) => S.birds[id].me !== undefined && !S.birds[id].away).length, here = (S, c) => people(S, c) > 0;
export const takeOver = (S, c) => { if (!runs(S, c)) { S.users.push(c); Object.assign(S.clubs[c], { auto: true, focus: 'all', log: [], past: [], ending: [], last: null }); } return c; };
function join(S, p, club) { for (const c of ids(S)) if (c !== club && S.clubs[c].roster.includes(p.id)) { S.clubs[c].roster = S.clubs[c].roster.filter((q) => q !== p.id); S.clubs[c].line = S.clubs[c].line.filter((q) => q !== p.id); } const T = S.clubs[club], taken = T.roster.filter((id) => id !== p.id && S.birds[id].me !== undefined && !S.birds[id].away).map((id) => S.birds[id].pos); if (p.pos < 0 || taken.includes(p.pos)) p.pos = [0, 2, 4, 1, 3].find((x) => !taken.includes(x)) ?? 2; if (!T.roster.includes(p.id)) T.roster.push(p.id); }
/** A player changes clubs, and runs the new one if nobody did. The club left behind goes back to its own coach. */
export function moveTo(S, id, club) {
  const p = S.birds[id], was = clubOf(S, id); if (!p || p.me === undefined || !S.clubs[club] || was === club || !['regular', 'market'].includes(S.phase) || people(S, club) >= 5) return false; takeOver(S, club); join(S, p, club); if (was && !S.clubs[was].roster.some((q) => S.birds[q].me !== undefined)) { S.users = S.users.filter((c) => c !== was); S.clubs[was].auto = true; if (S.club === was) S.club = club; }
  S.offers = (S.offers ?? []).filter((o) => runs(S, o.a) && runs(S, o.b)); for (const c of new Set([was, club])) if (c) order(S, c); say(S, `${p.name} now plays for the ${CLUBS[club].name}.`); return true;
}

// ---------- line-ups
const fit = (S, id) => { const p = S.birds[id]; return !p.away && !(p.hurt > 0); };
/** Best five for the five places, then the bench by strength. */
export function tidy(S, c) { const T = S.clubs[c], sits = S.career && runs(S, c) ? benchSpot(S) : null, left = T.roster.filter((id) => fit(S, id) && (sits === null || S.birds[id].me === undefined)).map((id) => S.birds[id]), five = [], take = new Set(); for (const p of left) if (p.me !== undefined && !take.has(p.pos)) { p.slot = p.pos; take.add(p.pos); five.push(p); } const put = (p, pos) => { five.push(p); p.slot = pos; take.add(pos); }, as1 = (p, pos) => overall(p, pos) - Math.abs(p.pos - pos) * 4, top = (L, pos) => L.filter((p) => !five.includes(p)).sort((a, b) => as1(b, pos) - as1(a, pos))[0];
  for (const own of [true, false]) for (const pos of [4, 0, 3, 1, 2]) if (!take.has(pos)) { const p = top(own ? left.filter((q) => q.pos === pos) : left, pos); if (p) put(p, pos); }
  for (const p of [...five]) { if (p.me !== undefined) continue; const q = top(left, p.slot); if (q && q.me === undefined && as1(q, p.slot) > as1(p, p.slot) + 3) { five[five.indexOf(p)] = q; q.slot = p.slot; delete p.slot; } } five.sort((a, b) => a.slot - b.slot); T.line = [...five, ...left.filter((p) => !five.includes(p)).sort((a, b) => overall(b) - overall(a))].map((p) => { delete p.slot; return p.id; }); if (sits !== null && T.roster.includes('h0')) T.line.splice(sits, 0, 'h0'); }
/** Puts a club's line-up in order again: the coach's way, or the player's own with the holes filled. */
const order = (S, c) => (!runs(S, c) || S.clubs[c].auto ? tidy : mend)(S, c);
/** Keeps the player's own order, only filling the holes. */
function mend(S, c) { const T = S.clubs[c], ok = T.line.filter((id) => T.roster.includes(id) && fit(S, id)), rest = T.roster.filter((id) => fit(S, id) && !ok.includes(id)).sort((a, b) => overall(S.birds[b]) - overall(S.birds[a])); T.line = [...ok, ...rest]; }
export function swapLine(S, a, b) { const L = S.clubs[S.club].line, i = L.indexOf(a), j = L.indexOf(b); if (i < 0 || j < 0) return; [L[i], L[j]] = [L[j], L[i]]; S.clubs[S.club].auto = false; }
const MINS = [36, 35, 34, 32, 31, 23, 18, 14, 10, 7];
/** How good a bird is for the club it plays for: its own number, a little up or down for how it suits the coach. */
export const useful = (S, c, p) => overall(p) + (p.me === undefined ? fitOf(p, S.clubs[c]?.sys) * 1.8 : 0);
/** Who plays for a club. In summer the line-up still names birds who stopped or moved on, and nobody has written a new one yet: then the best of who is left. */
const standing = (S, c) => { const T = S.clubs[c], here = (id) => S.birds[id] && T.roster.includes(id); return T.line.every(here) ? T.line : [...T.roster].filter(here).sort((a, b) => overall(S.birds[b]) - overall(S.birds[a])); };
/** The strength of a club as it stands, 60 to 99. */
export const strength = (S, c) => { const L = standing(S, c).slice(0, 8).map((id) => useful(S, c, S.birds[id])), W = [1, 1, 1, 1, 1, 0.6, 0.4, 0.25].slice(0, L.length); return round(L.reduce((n, o, i) => n + o * W[i], 0) / Math.max(1, sum(W, (x) => x))); };
export const payroll = (S, c) => round(sum(S.clubs[c].roster, (id) => S.birds[id].pay) * 10) / 10;

// ---------- a new league
/** o: { seed, club, games, mins, injuries, users?, ids?, extra?, cast? }. cast: 'league' (the league as it stands today) or 'made' (everybody made up by chance; clubs that players built always are). users: every club that people run, S.club among them. extra: clubs that players built, see useClubs. pack: rosters from a player's own file (rosterFile.js), instead of ours for the clubs that are in it. */
export function newLeague(o) {
  const S = { v: 2, seed: o.seed, club: o.club, users: [...new Set([o.club, ...(o.users ?? [])])], games: LENGTHS[o.games] ? +o.games : 31, mins: o.mins ?? 2, sim: simOf(o), injuries: o.injuries !== false, year: 1, day: 0, phase: 'regular', next: 1, birds: {}, clubs: {}, free: [], days: [], today: {}, offers: [], news: [], out: null, draft: null }, extra = useClubs(o.extra, o.pack?.looks), rng = makeRng(`league/${o.seed}`), all = o.ids ?? [...CLUB_IDS, ...Object.keys(extra)], n = all.length, rank = shuffle([...all], rng), systems = Object.keys(SYSTEMS); if (Object.keys(extra).length) S.extra = extra; if (o.pack && o.cast !== 'made') { S.pack = o.pack.name; if (Object.keys(o.pack.looks).length) S.looks = o.pack.looks; }
  for (const c of all) {
    if (o.cast !== 'made' && LEAGUE[c]) { const T = (S.clubs[c] = blank(CLUBS[c].sys)); for (const q of o.pack?.birds[c] ?? LEAGUE[c]) { const p = famous(S, q); sign(S, c, p, rng.int(1, 4), 0.88); T.roster.push(p.id); } const much = (CAP * 0.97) / payroll(S, c); if (much < 1) for (const id of T.roster) S.birds[id].pay = Math.max(MIN_PAY, Math.floor(S.birds[id].pay * much * 10) / 10); tidy(S, c); continue; }
    // A few clubs are built to win now, a few are starting over, and most are somewhere between.
    const q = 1 - (2 * rank.indexOf(c)) / (n - 1), lift = Math.sign(q) * Math.abs(q) ** 1.4 * 5.5, luck = rng.pick(systems), sys = SYSTEMS[CLUBS[c].sys] ? CLUBS[c].sys : luck, T = (S.clubs[c] = blank(sys)), extra = { post: [3, 4], grind: [4, 1], run: [0, 2], space: [1, 2] }[sys] ?? [2, 3], old = lift > 2 ? [24, 35] : lift < -2 ? [19, 28] : [20, 33];
    [85, 80, 77, 75, 73, 71, 69, 67, 65, 63, 61, 59].forEach((lv, i) => { const p = hatch(S, rng, { pos: i < 5 ? [2, 0, 4, 1, 3][(i + rank.indexOf(c)) % 5] : i < 10 ? i % 5 : extra[i - 10], level: clamp(lv + lift * (i < 6 ? 1 : 0.5) + bell(rng) * 4, 50, 97), age: rng.int(...old), sys }); sign(S, c, p, rng.int(1, 4), 0.88); T.roster.push(p.id); }); tidy(S, c);
  }
  for (let i = 0; i < round(n * 1.6); i++) S.free.push(hatch(S, rng, { pos: i % 5, level: rng.range(54, 70), age: rng.int(21, 36) }).id); named(S); calendar(S); say(S, 'Year 1 begins.'); return S;
}
const blank = (sys) => ({ roster: [], line: [], w: 0, l: 0, pf: 0, pa: 0, run: 0, sys, auto: true, focus: 'all', log: [], past: [], ending: [], last: null });
const shuffle = (L, rng) => { for (let i = L.length - 1; i > 0; i--) { const j = rng.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const sign = (S, c, p, years, cut = 1) => { p.years = years; p.pay = Math.max(MIN_PAY, round(askOf(p) * cut * 10) / 10); void c; void S; };
/** club: whoever "you" is in the text. Everybody else reads the club's name there. */
export const say = (S, text, club) => { S.news.unshift({ y: S.year, d: S.day, text, ...(club ? { c: club } : {}) }); S.news.length = Math.min(S.news.length, 60); };
export const newsText = (S, n) => { if (!n.c || n.c === S.club) return n.text; const nick = CLUBS[n.c].nick; return n.text.replace(/\bYour\b/, `The ${nick}'`).replace(/\byour\b/, `the ${nick}'`).replace(/\bYou\b/, `The ${nick}`).replace(/\byou\b/, `the ${nick}`); };
/** Everybody meets everybody: a list of rounds in which each club plays once. Clubs must be even in number. */
function rounds(L) { const n = L.length; return Array.from({ length: n - 1 }, (_, d) => Array.from({ length: n / 2 }, (_, i) => [L[i === 0 ? n - 1 : (d + i) % (n - 1)], L[(d + n - 1 - i) % (n - 1)]])); }
/** The season: whole rounds against everybody, and what is left over inside the own half of the league. Home games are shared out evenly. */
function calendar(S) {
  const rng = makeRng(`${S.seed}/calendar/${S.year}`), all = shuffle(ids(S).sort(), rng), n = all.length, halves = Object.keys(WINGS).map((w) => all.filter((c) => CLUBS[c].wing === w)), even = halves.every((H) => H.length && H.length % 2 === 0) && halves[0].length === halves[1].length; let D = [];
  while (S.games - D.length >= n - 1) D.push(...rounds(shuffle(all, rng))); while (D.length < S.games) { const more = even ? halves.map((H) => rounds(shuffle(H, rng))).reduce((a, b) => a.map((r, i) => [...r, ...b[i]])) : rounds(shuffle(all, rng)); D.push(...shuffle(more, rng).slice(0, S.games - D.length)); }
  const home = Object.fromEntries(all.map((c) => [c, 0])), was = {}; S.days = shuffle(D, rng).map((R) => R.map(([a, b]) => { const k = a < b ? `${a}/${b}` : `${b}/${a}`, flip = home[a] === home[b] ? (was[k] ? was[k] === a : rng.chance(0.5)) : home[a] > home[b], g = flip ? [b, a] : [a, b]; home[g[0]]++; was[k] = g[0]; return g; }));
}

// ---------- standings
export const table = (S, wing) => ids(S).filter((c) => !wing || CLUBS[c].wing === wing).map((id) => ({ id, ...S.clubs[id] })).sort((a, b) => b.w / Math.max(1, b.w + b.l) - a.w / Math.max(1, a.w + a.l) || b.w - a.w || b.pf - b.pa - (a.pf - a.pa) || (a.id < b.id ? -1 : 1));
export const place = (S, c) => table(S, CLUBS[c].wing).findIndex((t) => t.id === c) + 1;
/** How many of each half go to the playoffs. */
export const through = (S) => (ids(S).length > 20 ? 8 : 4);
export const deadline = (S) => Math.floor(S.games * 0.66), canTrade = (S) => S.phase === 'regular' && S.day <= deadline(S);
/** Today's games that people have a hand in: { home, away, users: [the clubs they run], done }. */
export function userGames(S) { const L = S.phase === 'regular' ? S.days[S.day] ?? [] : S.phase === 'playoffs' ? S.out.live.map((q) => venue(S, q)) : []; return L.filter((g) => g.some((c) => here(S, c))).map(([home, away]) => ({ home, away, users: [home, away].filter((c) => here(S, c)), done: !!S.today[home] })); }
/** A game that was played on the court while others still have theirs to play. The day ends with the last one. Returns true when it did. */
export function hold(S, r) { const g = nextGame(S); if (!g) return false; S.today[g.home] = r; if (userGames(S).some((q) => !q.done)) return false; playDay(S); return true; }
/** The coach plays today's game of this club alone. The others who still have theirs to play keep their day. */
export function workOut(S) { const g = nextGame(S); if (!g || S.today[g.home]) return false; return hold(S, simulate(S, g.home, g.away, gameKey(S, g))); }
const gameKey = (S, g) => { if (S.phase === 'regular') return S.day; const q = S.out.live.find((x) => [x.a, x.b].includes(g.home)); return `po${S.out.round}/${q.wa + q.wb}`; };
/** The player's next game: { home, away, foe, at } or null. */
export function nextGame(S) {
  if (S.phase === 'regular') { const g = S.days[S.day]?.find((q) => q.includes(S.club)); return g ? { home: g[0], away: g[1], foe: g[0] === S.club ? g[1] : g[0], at: g[0] === S.club, label: `Game ${S.day + 1} of ${S.games}` } : null; }
  if (S.phase !== 'playoffs') return null; const q = S.out.live.find((x) => x.a === S.club || x.b === S.club); if (!q) return null; const [home, away] = venue(S, q), mine = q.a === S.club; return { home, away, foe: mine ? q.b : q.a, at: home === S.club, label: `${roundName(S, S.out.round)}, game ${q.wa + q.wb + 1}. ${mine ? q.wa : q.wb} to ${mine ? q.wb : q.wa} in the series` };
}

// ---------- a game worked out without playing it
const pickBy = (rng, L, f) => { let n = rng.next() * sum(L, f); for (const x of L) if ((n -= f(x)) <= 0) return x; return L.at(-1); };
/** Possession by possession: who shoots, from where, who guards, who gets the rebound. */
export function simulate(S, home, away, key) {
  const rng = makeRng(`${S.seed}/${S.year}/${key}/${home}/${away}`), side = [home, away].map((c) => { const L = S.clubs[c].line.slice(0, 10).map((id) => S.birds[id]), sys = S.clubs[c].sys, W = L.map((p, i) => MINS[i] * (0.9 + at(p, 'motor') / 700)), n = 240 / sum(W, (x) => x); return L.map((p, i) => ({ p, f: p.me === undefined ? fitOf(p, sys) : 0.3, o: overall(p), m: Math.min(44, W[i] * n), s: ZERO(), T: tendsOf(p) })); }), way = [home, away].map((c) => SYSTEMS[S.clubs[c].sys]?.[5] ?? [0, 0, 0]), mean = (T, k) => sum(T, (q) => at(q.p, k) * q.m) / sum(T, (q) => q.m), D = side.map((T) => ({ guard: mean(T, 'guard'), protect: mean(T, 'protect'), board: mean(T, 'board'), pass: mean(T, 'pass'), handle: mean(T, 'handle') })), score = [0, 0], form = [bell(rng) * 0.05 + 0.011, bell(rng) * 0.05 - 0.011], add = (q, k, n = 1) => { q.s[AT[k]] += n; };
  const trip = (t) => {
    const line = (q, n) => { for (let i = 0; i < n; i++) { add(q, 'fta'); if (rng.chance(clamp(0.77 + (at(q.p, 'free') - 72) * 0.007, 0.4, 0.96))) { add(q, 'ftm'); add(q, 'pts'); score[t]++; } } }, T = side[t], F = side[1 - t], me = D[t], you = D[1 - t]; for (let tries = 0; tries < 4; tries++) {
      const star = pickBy(rng, T, (q) => q.m * 1.032 ** (q.o + (at(q.p, 'handle') - 60) * 0.12 - 70) * often(q.T.shot) ** 0.12); if (rng.chance(0.128 + (you.guard - me.handle) * 0.0022)) { add(rng.chance(0.55) ? star : pickBy(rng, T, (q) => q.m), 'tov'); if (rng.chance(0.56)) add(pickBy(rng, F, (q) => q.m * at(q.p, 'guard') ** 2 * often(q.T.steal)), 'stl'); return; }
      if (rng.chance(0.045)) { line(star, 2); return; } const P = star.p, W = star.T, far = rng.chance(clamp((0.37 + (at(P, 'three') - 70) * 0.003 + way[t][0]) * often(W.three) ** (W.three < 50 ? 0.8 : 0.3), 0.003, 0.62)), close = !far && rng.chance(clamp(0.6 + (at(P, 'rim') - at(P, 'mid')) * 0.007 + (Math.max(W.drive, W.post) - W.mid) * 0.003 + way[t][1], 0.12, 0.95)), base = far ? 0.336 + (at(P, 'three') - 72) * 0.0042 - (you.guard - 70) * 0.0026 : close ? 0.575 + (at(P, 'rim') - 72) * 0.0046 - (you.protect - 70) * 0.0042 : 0.4 + (at(P, 'mid') - 72) * 0.0045 - (you.guard - 70) * 0.0026, hit = rng.chance(clamp(base + form[t] + star.f * 0.012 + (me.pass - 70) * 0.0015, 0.12, 0.8));
      if (!hit && !far && rng.chance(close ? 0.42 : 0.1)) { line(star, 2); return; } add(star, 'fga'); if (far) add(star, 'tpa');
      if (hit) { const n = far ? 3 : 2; add(star, 'fgm'); if (far) add(star, 'tpm'); add(star, 'pts', n); score[t] += n; if (rng.chance(far ? 0.8 : close ? 0.56 : 0.44)) { const h = T.filter((q) => q !== star); add(pickBy(rng, h, (q) => q.m * 1.06 ** (at(q.p, 'pass') - 60) * often(q.T.pass) ** 0.5), 'ast'); } if (close && rng.chance(0.12)) line(star, 1); return; }
      if (!far && rng.chance(clamp(0.18 + (you.protect - 68) * 0.004, 0.05, 0.34))) add(pickBy(rng, F, (q) => q.m * 1.07 ** (at(q.p, 'protect') - 60) * often(q.T.block) ** 0.5), 'blk'); const own = rng.chance(clamp(0.25 + (me.board - you.board) * 0.005, 0.12, 0.4)); add(pickBy(rng, own ? T : F, (q) => q.m * 1.055 ** (at(q.p, 'board') - 60) * (own ? often(q.T.crash) ** 0.5 : 1)), 'reb'); if (!own) return;
    }
  };
  const n = 97 + round((way[0][2] + way[1][2]) / 2) + rng.int(-4, 5); const len = simOf(S) / 12; for (let i = 0; i < round(n * len) * 2; i++) trip(i % 2); let extra = 0; while (score[0] === score[1]) { extra++; for (let i = 0; i < 20; i++) trip(i % 2); } const box = {}; for (const T of side) for (const q of T) { q.s[0] = 1; q.s[1] = round(q.m * len + (q.m / 240) * 25 * extra); box[q.p.id] = q.s; } return { score, box, extra };
}

// ---------- putting a result into the books
/** r: { score: [home, away], box: { id: line }, raw?, scale? }. raw: the score as it was on the court, when a match was played and counted up to full length; scale: how many times. */
function enter(S, home, away, r, key) {
  const won = r.score[0] > r.score[1] ? 0 : 1, C = [home, away], post = S.phase === 'playoffs'; for (const id in r.box) { const p = S.birds[id]; if (!p) continue; const into = post ? (p.po ??= ZERO()) : p.t; r.box[id].forEach((v, i) => { into[i] += v; }); }
  if (!post) C.forEach((c, i) => { const T = S.clubs[c], k = r.raw ? 1 : r.scale ?? 1; if (i === won) { T.w++; T.run = Math.max(1, T.run + 1); } else { T.l++; T.run = Math.min(-1, T.run - 1); } T.pf += round(r.score[i] * k); T.pa += round(r.score[1 - i] * k); });
  if (S.career?.stage === 'pro') { const i = C.indexOf(S.club); if (i >= 0) S.career.todo.push({ foe: C[1 - i], won: i === won, us: r.score[i], them: r.score[1 - i], post, real: !!r.real, close: Math.abs(r.score[0] - r.score[1]) / (r.raw ? r.scale : 1), goals: r.goals, used: r.used, s: r.box.h0 ?? null }); }
  C.forEach((mine, i) => { if (!runs(S, mine)) return; const T = S.clubs[mine], best = Object.keys(r.box).filter((id) => T.roster.includes(id)).sort((a, b) => r.box[b][2] - r.box[a][2])[0]; T.log.unshift({ y: S.year, d: S.day, foe: C[1 - i], at: i === 0, us: r.score[i], them: r.score[1 - i], post, best: best && [S.birds[best].name.split(' ')[0], r.box[best][2]], real: !!r.real }); T.log.length = Math.min(T.log.length, 82); T.last = { home, away, score: r.score, ...(r.raw ? { raw: r.raw, times: r.scale } : {}), box: Object.fromEntries(Object.entries(r.box).map(([id, s]) => [id, s])), names: Object.fromEntries(Object.keys(r.box).map((id) => [id, [S.birds[id].name, C.findIndex((c) => S.clubs[c].roster.includes(id))]])), real: !!r.real }; });
  if (S.injuries) { const rng = makeRng(`${S.seed}/${S.year}/hurt/${key}/${home}`); for (const id in r.box) { const p = S.birds[id]; if (p.me === undefined && r.box[id][1] > 5 && rng.chance(0.008)) { p.hurt = 1 + Math.floor(rng.next() ** 2 * Math.min(30, S.games * 0.3)); if (S.users.some((c) => S.clubs[c].roster.includes(id))) say(S, `${p.name} is hurt and misses ${p.hurt} game${p.hurt > 1 ? 's' : ''}.`); } } } return C[won];
}
/** After every day of games: injuries heal, young birds learn, clubs trade, and the last day leads to the playoffs. */
function night(S) {
  S.day++; S.today = {}; for (const c of ids(S)) for (const id of S.clubs[c].roster) { const p = S.birds[id]; if (p.hurt > 0 && --p.hurt === 0 && runs(S, c)) say(S, `${p.name} is fit again.`); }
  if (S.phase === 'regular' && S.day % Math.max(2, round(S.games / 10)) === 0) learn(S); if (S.phase === 'regular' && canTrade(S)) barter(S); if (S.career) careerNight(S); for (const c of ids(S)) order(S, c);
  if (S.phase === 'regular' && S.day === round(S.games / 2)) { S.stars = leaders(S, 'rate', 10, 1).map((q) => q.p.id); say(S, `Halfway. All-stars: ${S.stars.slice(0, 5).map((id) => S.birds[id].name).join(', ')}.`); for (const c of S.users) { const ours = S.stars.filter((id) => S.clubs[c].roster.includes(id)); if (ours.length) say(S, `You have ${ours.length} of the ten all-stars.`, c); } }
  if (S.phase === 'regular' && S.day === deadline(S) + 1) say(S, 'The trade deadline has passed.'); if (S.phase === 'regular' && S.day >= S.games) knockout(S);
}
function learn(S) { const rng = makeRng(`${S.seed}/${S.year}/learn/${S.day}`); for (const c of ids(S)) for (const id of S.clubs[c].roster) { const p = S.birds[id]; if (p.me !== undefined || p.age > 29 || overall(p) >= p.pot) continue; const L = FOCUS_ON[S.clubs[c].focus] ?? SK; if (rng.chance(0.5)) { const i = SK.indexOf(rng.pick(L)); p.r[i] = Math.min(99, p.r[i] + 1); } } }
/** Would a club still have two birds for every place? out leaves, inn comes. */
const count = (S, c) => { const n = [0, 0, 0, 0, 0]; for (const id of S.clubs[c].roster) n[S.birds[id].pos]++; return n; }, evenly = (S, c, out, inn) => { const n = count(S, c); n[out.pos]--; n[inn.pos]++; return out.pos === inn.pos || n[out.pos] > 1; };
/** Now and then two other clubs swap birds of about the same worth. */
function barter(S) { const rng = makeRng(`${S.seed}/${S.year}/barter/${S.day}`); if (!rng.chance(0.1 + (0.2 * ids(S).length) / S.games)) return; const L = ids(S), [a, b] = [rng.pick(L), rng.pick(L)]; if (a === b || hands(S, a) || hands(S, b)) return; const P = S.birds[rng.pick(S.clubs[a].roster)]; if (P.me !== undefined) return; const q = S.clubs[b].roster.map((id) => S.birds[id]).filter((x) => x.me === undefined && Math.abs(x.pos - P.pos) < 2 && Math.abs(worth(x) / worth(P) - 1) < 0.2 && Math.abs(x.pay - P.pay) < 6 && evenly(S, a, P, x) && evenly(S, b, x, P)).sort((x, y) => fitOf(y, S.clubs[a].sys) - fitOf(x, S.clubs[a].sys))[0]; if (!q) return; swapBirds(S, a, b, [P.id], [q.id]); say(S, `Trade: ${P.name} (${overall(P)}) to the ${CLUBS[b].nick}, ${q.name} (${overall(q)}) to the ${CLUBS[a].nick}.`); }

/** One day. r: the player's own game as it was played, or nothing to have it worked out too. */
export function playDay(S, r = null) {
  if (S.phase === 'regular') { const D = S.days[S.day]; for (const [h, a] of D) enter(S, h, a, r && (h === S.club || a === S.club) ? r : S.today[h] ?? simulate(S, h, a, S.day), S.day); return night(S); }
  if (S.phase !== 'playoffs') return; const O = S.out; for (const q of O.live) { const [h, a] = venue(S, q), won = enter(S, h, a, r && (h === S.club || a === S.club) ? r : S.today[h] ?? simulate(S, h, a, `po${O.round}/${q.wa + q.wb}`), `po${S.day}`); if (won === q.a) q.wa++; else q.wb++; }
  night(S); const need = Math.ceil(LENGTHS[S.games] / 2); for (const q of O.live) if (q.wa === need || q.wb === need) { q.won = q.wa === need ? q.a : q.b; for (const c of [q.a, q.b]) if (runs(S, c)) say(S, q.won === c ? `You win the series ${Math.max(q.wa, q.wb)} to ${Math.min(q.wa, q.wb)}.` : `Your season ends in the ${roundName(S, O.round).toLowerCase()}.`, c); } O.live = O.live.filter((q) => !q.won); if (O.live.length) return;
  const L = O.all[O.round]; if (L.length === 1) return crown(S, L[0].won); O.round++; const next = pairUp(L); O.all.push(next); O.live = [...next];
}
/** The next round, from the winners of this one. */
const pairUp = (L) => { const next = []; for (let i = 0; i < L.length; i += 2) { const s = [L[i], L[i + 1]].map((q) => ({ c: q.won, seed: q.won === q.a ? q.sa : q.sb })).sort((x, y) => x.seed - y.seed); next.push(series(s[0], s[1])); } return next; };
/** The series still going are the very same objects as in the bracket, and a file cannot say that: put them back together, or the bracket never learns who won.
 *  Files from before this was known can hold a round without any clubs: who got there is then read from your own games, and for the others the better seed goes on. */
function mendBracket(S) {
  const O = S.out; if (S.phase !== 'playoffs' || !Array.isArray(O?.all) || !Array.isArray(O.live)) return; const now = O.all[O.round], known = (q) => S.clubs[q?.a] && S.clubs[q.b]; if (!now) return;
  const won = (q) => { for (const [c, foe] of [[q.a, q.b], [q.b, q.a]]) { const G = S.clubs[c].log.filter((g) => g.post && g.y === S.year && g.foe === foe); if (G.length) { const n = G.filter((g) => g.us > g.them).length; return n * 2 > G.length ? c : foe; } } return q.sa <= q.sb ? q.a : q.b; };
  for (let r = 0; r < O.round; r++) for (const q of O.all[r]) if (known(q) && !q.won) q.won = won(q); if (!now.every(known) && O.round > 0) { O.all[O.round] = pairUp(O.all[O.round - 1]); O.live = [...O.all[O.round]]; return; }
  O.all[O.round] = now.map((q) => O.live.find((x) => x.a === q.a && x.b === q.b) ?? (q.won ? q : { ...q, won: won(q) })); O.live = O.all[O.round].filter((q) => !q.won);
}
const ROUNDS = ['First round', 'Conference semifinals', 'Conference finals', 'League finals'];
export const roundName = (S, i) => (through(S) > 4 ? ROUNDS : [ROUNDS[0], ROUNDS[2], ROUNDS[3]])[i];
const series = (x, y) => ({ a: x.c, b: y.c, sa: x.seed, sb: y.seed, wa: 0, wb: 0, won: null });
/** Home and away inside a series: the better record starts and ends at home. */
function venue(S, q) { const n = q.wa + q.wb, at1 = { 3: [1, 0, 1], 5: [1, 1, 0, 0, 1], 7: [1, 1, 0, 0, 1, 0, 1] }[LENGTHS[S.games]][n]; return at1 ? [q.a, q.b] : [q.b, q.a]; }
function knockout(S) { S.phase = 'playoffs'; S.prize = awards(S); const all = table(S).map((t) => t.id), first = []; for (const w of Object.keys(WINGS)) { const T = table(S, w).slice(0, through(S)).map((t) => ({ c: t.id, seed: all.indexOf(t.id) })); for (const [a, b] of T.length > 4 ? [[0, 7], [3, 4], [1, 6], [2, 5]] : [[0, 3], [1, 2]]) first.push(series(T[a], T[b])); } S.out = { round: 0, all: [first], live: [...first], champ: null }; for (const c of S.users) { const p = place(S, c); say(S, p <= through(S) ? `You finish ${ord(p)} in the ${WINGS[CLUBS[c].wing]} and are in the playoffs.` : `You finish ${ord(p)} in the ${WINGS[CLUBS[c].wing]}. The top ${through(S) === 8 ? 'eight' : 'four'} go through.`, c); } }
export const ord = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
function crown(S, c) { S.out.champ = c; const L = S.clubs[c].roster.map((id) => S.birds[id]).filter((p) => p.po?.[0]).sort((a, b) => rate(b.po) - rate(a.po))[0]; S.prize.finals = L && [L.id, L.name, c, line(L.po)]; for (const m of S.users) S.clubs[m].past.unshift({ y: S.year, champ: c, w: S.clubs[m].w, l: S.clubs[m].l, end: c === m ? 'Champions' : S.out.all.map((R, i) => (R.some((q) => q.a === m || q.b === m) ? roundName(S, i) : '')).filter(Boolean).at(-1) ?? 'Missed the playoffs', mvp: S.prize.mvp?.[1] }); say(S, `The ${CLUBS[c].name} are champions.`); S.phase = 'over'; }

// ---------- numbers people argue about
/** Everything a bird does in a game, boiled down to one figure. */
export const rate = (t) => (t[0] ? (t[2] + t[3] * 1.1 + t[4] * 1.5 + t[5] * 2.2 + t[6] * 2 - t[7] * 1.4 - (t[9] - t[8]) * 0.8 - (t[13] - t[12]) * 0.4) / t[0] : 0);
export const avg = (p, k, t = p.t) => (t[0] ? t[AT[k]] / t[0] : 0), pct = (t, m, a) => (t[AT[a]] ? t[AT[m]] / t[AT[a]] : 0);
export const line = (t) => `${avg(0, 'pts', t).toFixed(1)} points, ${avg(0, 'reb', t).toFixed(1)} rebounds, ${avg(0, 'ast', t).toFixed(1)} assists`;
export const clubOf = (S, id) => ids(S).find((c) => S.clubs[c].roster.includes(id));
/** The best n at one thing. least: the share of games you must have played. */
export function leaders(S, k, n = 5, least = 0.5) { const all = ids(S).flatMap((c) => S.clubs[c].roster.map((id) => ({ c, p: S.birds[id] }))).filter((q) => q.p.t[0] >= Math.max(1, S.clubs[q.c].w + S.clubs[q.c].l) * least * 0.8), f = k === 'rate' ? (q) => rate(q.p.t) : k === 'fg' ? (q) => (q.p.t[AT.fga] / q.p.t[0] > 5 ? pct(q.p.t, 'fgm', 'fga') : 0) : k === 'tp' ? (q) => (q.p.t[AT.tpa] / q.p.t[0] > 2.5 ? pct(q.p.t, 'tpm', 'tpa') : 0) : (q) => avg(q.p, k); return all.map((q) => ({ ...q, v: f(q) })).sort((a, b) => b.v - a.v || a.p.id.localeCompare(b.p.id)).slice(0, n); }
function awards(S) {
  const wins = (c) => S.clubs[c].w / Math.max(1, S.clubs[c].w + S.clubs[c].l), L = leaders(S, 'rate', 600), mk = (q) => q && [q.p.id, q.p.name, q.c, line(q.p.t)], best = (list, f) => mk([...list].sort((a, b) => f(b) - f(a))[0]);
  return { mvp: best(L, (q) => q.v + wins(q.c) * 9), guard: best(L, (q) => avg(q.p, 'stl') * 3 + avg(q.p, 'blk') * 2.6 + (at(q.p, 'guard') + at(q.p, 'protect')) * 0.07), young: best(L.filter((q) => q.p.exp === 0 && (S.career || q.p.me === undefined)), (q) => q.v), sixth: best(L.filter((q) => S.clubs[q.c].line.indexOf(q.p.id) > 4), (q) => q.v), top: best(L, (q) => avg(q.p, 'pts')) };
}

// ---------- moving birds about
export function swapBirds(S, a, b, from, back) { const A = S.clubs[a], B = S.clubs[b]; A.roster = [...A.roster.filter((id) => !from.includes(id)), ...back]; B.roster = [...B.roster.filter((id) => !back.includes(id)), ...from]; for (const c of [a, b]) order(S, c); }
/** Birds on your roster who are paid to be there. The people who play come on top of those, however many they are. */
export const hired = (S) => S.clubs[S.club].roster.filter((id) => S.birds[id].me === undefined).length;
/** What the other side says to a trade. give: your birds, get: theirs. { ok, why } */
export function weigh(S, foe, give, get) {
  if (!canTrade(S)) return { ok: false, why: 'The deadline has passed. Trades open again next season.' }; if (!give.length || !get.length) return { ok: false, why: 'Pick at least one bird from each club.' }; if ([...give, ...get].some((id) => S.birds[id].me !== undefined)) return { ok: false, why: 'Somebody who plays here cannot be traded.' };
  const mine = hired(S) - give.length + get.length, theirs = as1(S, foe, hired) - get.length + give.length; if (mine > ROSTER.max + 1 || theirs > ROSTER.max + 1) return { ok: false, why: `A club can have ${ROSTER.max} birds at most.` }; if (mine < ROSTER.min || theirs < ROSTER.min) return { ok: false, why: `A club needs at least ${ROSTER.min} birds.` };
  const pay = (L) => sum(L, (id) => S.birds[id].pay), over = (c, add, off) => payroll(S, c) - off + add > CAP && add > off * 1.25 + 2; if (over(S.club, pay(get), pay(give))) return { ok: false, why: `That takes you over the ${CAP} million cap. Send about as much pay as you take in.` }; if (over(foe, pay(give), pay(get))) return { ok: false, why: 'That takes them over the cap. Ask for more pay in return.' };
  if (runs(S, foe)) return { ok: true, offer: true, why: 'Somebody here runs that club, so this goes to them as an offer.' };
  const v = (L) => sum([...L].map((id) => worth(S.birds[id])).sort((x, y) => y - x), (x) => x), k = v(give) / v(get), top = Math.max(...get.map((id) => worth(S.birds[id]))), best = Math.max(...give.map((id) => worth(S.birds[id]))), need = 1.04 + 0.22 * clamp(1 - best / top, 0, 1); return k >= need ? { ok: true, why: k > need * 1.35 ? 'They would say yes at once. You are giving a lot.' : 'They accept this.', k } : { ok: false, why: k > need * 0.88 ? 'Close. They want a little more.' : k > need * 0.6 ? 'They want a good deal more for that.' : 'They laugh. That is nowhere near enough.', k };
}
const as1 = (S, c, f) => f({ ...S, club: c });
/** An offer from one player's club to another's: it waits until they say yes or no. */
const offer = (S, foe, give, get) => { S.offers = [{ a: S.club, b: foe, give: [...give], get: [...get] }, ...(S.offers ?? []).filter((o) => o.a !== S.club || o.b !== foe)].slice(0, 12); say(S, `The ${CLUBS[S.club].nick} have an offer for you.`, foe); };
export const offersFor = (S, c = S.club) => (S.offers ?? []).map((o, i) => ({ ...o, i })).filter((o) => o.b === c && o.give.every((id) => S.clubs[o.a].roster.includes(id)) && o.get.every((id) => S.clubs[o.b].roster.includes(id)));
/** Your answer to offer number i. */
export function answer(S, i, yes) { const o = S.offers?.[i]; if (!o || o.b !== S.club) return false; S.offers = S.offers.filter((q) => q !== o); if (!yes) { say(S, `The ${CLUBS[o.b].nick} turn your offer down.`, o.a); return true; } if (!offersFor({ ...S, offers: [o] }).length || !as(S, o.a, () => weigh(S, o.b, o.give, o.get)).ok) return false; const n = (L) => L.map((id) => `${S.birds[id].name} (${overall(S.birds[id])})`).join(' and '); swapBirds(S, o.a, o.b, o.give, o.get); say(S, `Trade: ${n(o.give)} to the ${CLUBS[o.b].nick}, ${n(o.get)} to the ${CLUBS[o.a].nick}.`); return true; }
export function trade(S, foe, give, get) { const q = weigh(S, foe, give, get); if (!q.ok) return q; if (q.offer) { offer(S, foe, give, get); return q; } const n = (L) => L.map((id) => `${S.birds[id].name} (${overall(S.birds[id])})`).join(' and '), text = `You trade ${n(give)} to the ${CLUBS[foe].nick} for ${n(get)}.`; swapBirds(S, S.club, foe, give, get); trim(S, foe); say(S, text, S.club); return q; }
// ---------- the trade finder
/** What you can ask the scouts for: a place, one thing to be good at, and an age. */
export const WANTS = { kind: { any: 'Anybody good', three: 'Threes', rim: 'Close to the hoop', pass: 'Passing', handle: 'Dribbling', board: 'Rebounds', guard: 'Guarding the ball', protect: 'Guarding the hoop' }, age: { any: 'Any age', young: 'Under 25', prime: '25 to 29', old: '30 and up' } };
const OLD = { any: () => true, young: (p) => p.age < 25, prime: (p) => p.age > 24 && p.age < 30, old: (p) => p.age > 29 };
/** Deals the other clubs would agree to right now. offer: your birds that may go (none: anybody you do not keep). keep: never these. pos: -1 for any place. At most two for each club, the best first. */
export function findTrades(S, { offer = [], keep = [], pos = -1, kind = 'any', age = 'any' } = {}, most = 12) {
  if (!canTrade(S)) return []; const T = S.clubs[S.club].roster.filter((id) => S.birds[id].me === undefined), pool = (offer.length ? offer.filter((id) => T.includes(id)) : T.filter((id) => !keep.includes(id))), v = Object.fromEntries(ids(S).flatMap((c) => S.clubs[c].roster).map((id) => [id, worth(S.birds[id])])), cost = (L) => sum(L, (id) => v[id]);
  const packs = []; pool.forEach((a, i) => { packs.push([a]); for (let j = i + 1; j < pool.length; j++) { packs.push([a, pool[j]]); if (offer.length) for (let k = j + 1; k < pool.length; k++) packs.push([a, pool[j], pool[k]]); } }); packs.sort((a, b) => cost(a) - cost(b) || a.length - b.length);
  const merit = (p) => overall(p) * (kind === 'any' ? 1 : 0.45) + (kind === 'any' ? Math.max(0, p.pot - overall(p)) * 0.15 : at(p, kind) * 0.55), out = [];
  for (const foe of ids(S)) {
    if (runs(S, foe)) continue; const their = S.clubs[foe].roster, list = their.filter((id) => (pos < 0 || S.birds[id].pos === pos) && OLD[age](S.birds[id]) && !(S.birds[id].hurt > 8)).sort((a, b) => merit(S.birds[b]) - merit(S.birds[a])); let n = 0;
    for (const id of list.slice(0, 7)) { if (n > 1) break; let give = null, get = [id]; for (const P of packs) if (cost(P) > v[id] * 1.02 && weigh(S, foe, P, [id]).ok) { give = P; break; } if (!give) continue; if (cost(give) > v[id] * 1.45) { const extra = their.filter((q) => q !== id).sort((a, b) => v[b] - v[a]).find((q) => weigh(S, foe, give, [id, q]).ok); if (extra) get = [id, extra]; } n++; out.push({ foe, give, get, merit: merit(S.birds[id]) - Math.max(0, cost(give) / cost(get) - 1.1) * 6 }); }
  }
  return out.sort((a, b) => b.merit - a.merit).slice(0, most).map((q) => ({ ...q, ...afterDeal(S, q) }));
}
/** How strong you would be with a deal done, next to now. */
export function afterDeal(S, { foe, give, get }) { const now = strength(S, S.club), N = { ...S, clubs: { ...S.clubs, [S.club]: { ...S.clubs[S.club], auto: true }, [foe]: { ...S.clubs[foe] } }, birds: structuredClone(S.birds) }; swapBirds(N, S.club, foe, give, get); return { now, then: strength(N, S.club) }; }
/** Why a free bird cannot be signed, or an empty text. */
export function signWhy(S, id) { const p = S.birds[id], T = S.clubs[S.club]; return S.phase === 'playoffs' || S.phase === 'over' ? 'Not during the playoffs' : T.roster.filter((q) => S.birds[q].me === undefined).length >= ROSTER.max ? 'Your roster is full' : askOf(p) > MIN_PAY + 1.5 && payroll(S, S.club) + askOf(p) > CAP ? 'No room under the cap' : ''; }
export function signFree(S, id, years = 1) { if (signWhy(S, id)) return false; const p = S.birds[id]; sign(S, S.club, p, years); S.free = S.free.filter((q) => q !== id); S.clubs[S.club].roster.push(id); order(S, S.club); say(S, `You sign ${p.name} (${overall(p)}) for ${p.pay} million a season.`, S.club); return true; }
export function cut(S, id) { const T = S.clubs[S.club], p = S.birds[id]; if (p.me !== undefined || hired(S) <= ROSTER.min) return false; T.roster = T.roster.filter((q) => q !== id); S.free.push(id); p.years = 0; p.pay = 0; order(S, S.club); say(S, `You let ${p.name} go.`, S.club); return true; }
/** Who can be missed: the least use, but never the last two birds for a place. */
const spare = (S, c, id) => { const p = S.birds[id]; return worth(p) * (1 + 0.15 * fitOf(p, S.clubs[c].sys)) + (count(S, c)[p.pos] < 3 ? 1e3 : 0); };
function trim(S, c) { const T = S.clubs[c]; while (T.roster.filter((q) => S.birds[q].me === undefined).length > ROSTER.max) { const id = [...T.roster].filter((q) => S.birds[q].me === undefined).sort((a, b) => spare(S, c, a) - spare(S, c, b))[0]; T.roster = T.roster.filter((q) => q !== id); S.free.push(id); S.birds[id].years = S.birds[id].pay = 0; } tidy(S, c); }

// ---------- between seasons: over, draft, resign, market, and round again
/** Season done: careers are written down, birds get older, some stop, and the new ones arrive. */
export function toDraft(S) {
  const rng = makeRng(`${S.seed}/${S.year}/summer`), order = table(S).reverse().map((t) => t.id), n = order.length, miss = n - through(S) * 2, bad = order.slice(0, miss), rest = order.slice(miss), draw = []; while (bad.length) { const c = pickBy(rng, bad, (x) => (miss + 1 - bad.indexOf(x)) ** 1.3); draw.push(c); bad.splice(bad.indexOf(c), 1); }
  for (const c of ids(S)) for (const id of [...S.clubs[c].roster]) { const p = S.birds[id]; if (p.t[0]) { p.car.push([S.year, c, p.t[0], ...['pts', 'reb', 'ast'].map((k) => round(avg(p, k) * 10) / 10)]); p.car = p.car.slice(-12); } p.exp++; } for (const id in S.birds) grow(S, S.birds[id], rng);
  for (const c of ids(S)) S.clubs[c].roster = S.clubs[c].roster.filter((id) => !quits(S, id, rng, c)); S.free = S.free.filter((id) => !quits(S, id, rng, null)); const cls = Array.from({ length: n * 2 + 8 }, (_, i) => hatch(S, rng, { pos: rng.int(0, 4), level: clamp(75 - (i * 10) / n + bell(rng) * 5, 48, 82), age: rng.int(19, 22) })).map((p) => { p.exp = 0; p.pot = Math.min(99, Math.max(p.pot, overall(p) + rng.int(2, 16))); return p.id; }).sort((a, b) => scout(S, b) - scout(S, a)); named(S); S.draft = { order: [...draw, ...rest, ...order], at: 0, pool: cls, took: [] }; S.phase = 'draft'; autoPicks(S);
}
const scout = (S, id) => { const p = S.birds[id]; return overall(p) + (p.pot - overall(p)) * 0.55; };
function grow(S, p, rng) { p.hurt = 0; if (p.me !== undefined) { p.age++; return; } p.age++; const o = overall(p), up = o < p.pot ? clamp((28 - p.age) * 0.5, 0, 3.8) * rng.range(0.2, 1.5) : 0, down = p.age > 31 ? (p.age - 31) * rng.range(0.25, 1.1) : 0, L = FOCUS_ON[S.clubs[S.users.find((c) => S.clubs[c].roster.includes(p.id))]?.focus ?? 'all']; p.r = p.r.map((v, i) => { const body = i === 9 || i === 11 ? 1.5 : i === 3 || i === 5 ? 0.3 : 1; return round(clamp(v + up * (L.includes(SK[i]) ? 1.15 : 0.9) * rng.range(0.5, 1.5) - down * body, 25, 99)); }); if (p.age > 29) p.pot = Math.min(p.pot, overall(p) + 1); }
function quits(S, id, rng, c) { const p = S.birds[id]; if (p.me !== undefined) return false; const o = overall(p), end = (p.age >= 35 && rng.chance((p.age - 34) * 0.22)) || (p.age > 31 && o < 58) || (!c && (p.age > 27 || o < 55) && rng.chance(0.4)); if (!end) return false; if (c && runs(S, c)) say(S, `${p.name} retires at ${p.age}.`); else if (o > 80 || p.car.length > 8) say(S, `${p.name} (${CLUBS[c]?.nick ?? 'free agent'}) retires at ${p.age}.`); delete S.birds[id]; return true; }
export const onClock = (S) => S.draft?.order[S.draft.at];
/** Whom a club would draft: talent first, then whom it needs and who suits the coach. */
function wish(S, c) { const n = count(S, c); return S.draft.pool.slice(0, 7).map((id, i) => [id, scout(S, id) - i * 0.4 - n[S.birds[id].pos] * 1.1 + fitOf(S.birds[id], S.clubs[c].sys) * 2]).sort((a, b) => b[1] - a[1])[0][0]; }
function autoPicks(S, all = false) { const D = S.draft; while (D.at < D.order.length && (all || S.career || !here(S, D.order[D.at]))) take(S, wish(S, D.order[D.at])); if (D.at >= D.order.length) finishDraft(S); }
function take(S, id) { const D = S.draft, c = D.order[D.at], p = S.birds[id]; D.pool = D.pool.filter((q) => q !== id); D.took.push([D.at + 1, c, id]); S.clubs[c].roster.push(id); p.years = 3; p.pay = Math.max(MIN_PAY, round((8 - (D.at * 3.5) / (D.order.length / 2)) * 10) / 10); if (S.career && runs(S, c)) say(S, `Pick ${D.at + 1}: the ${CLUBS[c].nick} draft ${p.name}, ${SPOT_NAMES[p.pos].toLowerCase()} (${overall(p)}).`); else if (runs(S, c)) say(S, `Pick ${D.at + 1}: you draft ${p.name}, ${SPOT_NAMES[p.pos].toLowerCase()} (${overall(p)}).`, c); D.at++; }
export function draftPick(S, id) { if (S.phase !== 'draft' || onClock(S) !== S.club || !S.draft.pool.includes(id)) return false; take(S, id); autoPicks(S); return true; }
export const skipDraft = (S) => { if (S.phase === 'draft') autoPicks(S, true); };
/** The scouts of this club pick, for as long as it is its turn. */
export function scoutPicks(S) { if (S.phase !== 'draft' || onClock(S) !== S.club) return false; while (S.phase === 'draft' && onClock(S) === S.club) { take(S, wish(S, S.club)); autoPicks(S); } return true; }
/** For a career: a club makes room, and every line-up is put in order. */
export const dropWorst = (S, c) => trim(S, c), settleAll = (S) => { for (const c of ids(S)) if (S.clubs[c].roster.length) order(S, c); };
/** The line-up of this club after a change of plan. */
export const settle = (S) => order(S, S.club);
function finishDraft(S) { S.free.push(...S.draft.pool); S.phase = 'resign'; const rng = makeRng(`${S.seed}/${S.year}/deals`); for (const c of ids(S)) S.clubs[c].ending = []; for (const c of ids(S)) for (const id of [...S.clubs[c].roster]) { const p = S.birds[id]; if (p.me !== undefined || (p.exp === 0 && p.years === 3)) continue; if (--p.years > 0) continue; if (hands(S, c)) { S.clubs[c].ending.push(id); continue; } const o = overall(p); if (o > 63 && rng.chance(p.age > 33 ? 0.4 : 0.72)) sign(S, c, p, rng.int(1, 4), 0.96); else letGo(S, c, id); } }
function letGo(S, c, id) { const p = S.birds[id]; S.clubs[c].roster = S.clubs[c].roster.filter((q) => q !== id); S.free.push(id); p.years = p.pay = 0; }
/** Keep one of your own whose deal has run out. You may go over the cap for them. */
export function keepBird(S, id, years = 3) { if (S.phase !== 'resign' || !S.clubs[S.club].ending.includes(id)) return false; const p = S.birds[id]; sign(S, S.club, p, years, 0.96); S.clubs[S.club].ending = S.clubs[S.club].ending.filter((q) => q !== id); say(S, `${p.name} stays, for ${p.pay} million a season.`); return true; }
export function toMarket(S) { for (const c of S.users) { for (const id of S.clubs[c].ending) if (here(S, c) || overall(S.birds[id]) < 64) letGo(S, c, id); else sign(S, c, S.birds[id], 2, 0.96); S.clubs[c].ending = []; } S.phase = 'market'; }
/** The other clubs fill up, everybody's numbers go back to nothing, and a new year begins. */
export function newYear(S) {
  const rng = makeRng(`${S.seed}/${S.year}/market`), clubs = shuffle(ids(S), rng), paid = (c) => S.clubs[c].roster.filter((id) => S.birds[id].me === undefined).length, holes = (c) => count(S, c).some((k) => k < 2), num = new Map(S.free.map((id) => [id, overall(S.birds[id])]));
  for (let turn = 0; turn < 14; turn++) for (const c of clubs) {
    const ours = hands(S, c), need = ours ? paid(c) < ROSTER.min : paid(c) < 12 || (holes(c) && paid(c) < ROSTER.max); if (!need) continue; const n = count(S, c), room = CAP - payroll(S, c), top = Math.max(ours ? 0 : room, MIN_PAY + 1.5), sys = S.clubs[c].sys, value = (id) => { const p = S.birds[id]; return num.get(id) - n[p.pos] * 2.5 + (n[p.pos] < 2 ? 12 : 0) + fitOf(p, sys) * 2; }; let id = null, v = -1e9; for (const q of S.free) if (askOf(S.birds[q]) <= top) { const x = value(q); if (x > v) { v = x; id = q; } }
    id ??= hatch(S, rng, { pos: n.indexOf(Math.min(...n)), level: 58, age: 24, sys }).id; S.free = S.free.filter((q) => q !== id); sign(S, c, S.birds[id], rng.int(1, 3)); S.clubs[c].roster.push(id); if (ours) say(S, `${S.birds[id].name} joins the ${CLUBS[c].nick} to fill the bench.`);
  }
  named(S); S.year++; S.day = 0; S.today = {}; for (const c of ids(S)) { Object.assign(S.clubs[c], { w: 0, l: 0, pf: 0, pa: 0, run: 0 }); if (!hands(S, c)) trim(S, c); else while (paid(c) > ROSTER.max) { const id = S.clubs[c].roster.filter((q) => S.birds[q].me === undefined).sort((a, b) => worth(S.birds[a]) - worth(S.birds[b]))[0]; letGo(S, c, id); say(S, `${S.birds[id].name} does not make the roster of ${ROSTER.max}.`); } }
  S.free = S.free.sort((a, b) => scout(S, b) - scout(S, a)); for (const id of S.free.splice(ids(S).length * 2)) delete S.birds[id]; for (const id in S.birds) { S.birds[id].t = ZERO(); delete S.birds[id].po; } S.out = S.draft = S.prize = S.stars = null; S.phase = 'regular'; for (const c of ids(S)) order(S, c); calendar(S); say(S, `Year ${S.year} begins.`);
}
// ---------- expansion: two built clubs join between seasons and pick birds from everybody else
export const MOST = 36, SAFE = 8, EXPO = 12;
/** specs: two built clubs. boss: the bird of a player who leaves to run the first one, or nothing. */
export function expand(S, specs, boss) {
  const L = specs.map(cleanClub), n = Object.keys(S.extra ?? {}).length; if (S.phase !== 'market' || L.length !== 2 || L.some((c) => !c) || ids(S).length + 2 > MOST) return false; L[0].wing = 'tide'; L[1].wing = 'dune'; const at1 = L.map((c, i) => { let k = n + i; while (S.extra?.[`x${k}`]) k++; return [`x${k}`, c]; }); S.extra = useClubs({ ...S.extra, ...Object.fromEntries(at1) }, S.looks);
  for (const [id, c] of at1) S.clubs[id] = blank(SYSTEMS[c.sys] ? c.sys : 'balance'); say(S, `The league grows to ${ids(S).length} clubs: the ${L[0].name} and the ${L[1].name}.`); if (boss) moveTo(S, boss, at1[0][0]); const [a, b] = at1.map((q) => q[0]); S.expo = { at: 0, order: Array.from({ length: EXPO * 2 }, (_, i) => (i % 4 === 0 || i % 4 === 3 ? a : b)), took: [] }; S.phase = 'expo'; autoExpo(S); return true;
}
/** Whom the new clubs may take: every club keeps its best eight safe and loses one bird at most. */
export function expoPool(S) { const E = S.expo, gone = new Set(E.took.map((q) => q[2])); return ids(S).filter((c) => !E.order.includes(c) && !gone.has(c)).flatMap((c) => { const L = S.clubs[c].roster.filter((id) => S.birds[id].me === undefined).sort((a, b) => worth(S.birds[b]) - worth(S.birds[a])); return L.slice(SAFE).map((id) => ({ c, p: S.birds[id] })); }).sort((x, y) => scout(S, y.p.id) - scout(S, x.p.id) || (x.p.id < y.p.id ? -1 : 1)); }
export const expoTurn = (S) => S.expo?.order[S.expo.at];
function claim(S, id) { const E = S.expo, c = E.order[E.at], q = expoPool(S).find((x) => x.p.id === id); if (!q) return false; S.clubs[q.c].roster = S.clubs[q.c].roster.filter((x) => x !== id); S.clubs[c].roster.push(id); if (!q.p.pay) sign(S, c, q.p, 2); E.took.push([c, id, q.c]); E.at++; if (E.at >= E.order.length) { S.expo = null; S.phase = 'market'; for (const k of ids(S)) order(S, k); say(S, 'The expansion draft is done.'); } return true; }
const expoWish = (S, c) => { const n = count(S, c); return expoPool(S).slice(0, 40).map((x) => [x.p.id, scout(S, x.p.id) - n[x.p.pos] * 3 + fitOf(x.p, S.clubs[c].sys) * 2]).sort((a, b) => b[1] - a[1])[0]?.[0]; };
/** The scouts of new clubs pick, until it is the turn of one that somebody here runs. club: for that one too. */
function autoExpo(S, club) { while (S.expo && (expoTurn(S) === club || !here(S, expoTurn(S)))) if (!claim(S, expoWish(S, expoTurn(S)))) { S.expo = null; S.phase = 'market'; } }
export function expoPick(S, id) { if (S.phase !== 'expo' || expoTurn(S) !== S.club || !claim(S, id)) return false; autoExpo(S); return true; }
export function expoScouts(S) { if (S.phase !== 'expo' || !runs(S, S.club)) return false; autoExpo(S, S.club); return true; }
/** Runs days until something needs the player. to: 'one', 'week', 'deadline', 'season', 'playoffs' */
export function skip(S, to) { const stop = { one: () => true, week: (n) => n >= Math.min(7, Math.max(2, round(S.games / 12))), deadline: () => S.day >= deadline(S), season: () => S.phase !== 'regular', playoffs: () => S.phase !== 'playoffs' || !!nextGame(S) }[to] ?? (() => true), was = S.phase; for (let n = 1; n < 900; n++) { playDay(S); if (stop(n) || S.phase !== was) return; } }

// ---------- onto the court and back
/** A league bird's skills as the court understands them: how it moves, and what it is good at. */
export const modsOf = (p) => bodyOf(p.r);
export const giftOf = (p) => giftFrom(p.r);
const TYPE = { rim: 'High flyer', mid: 'Sharpshooter', three: 'Sharpshooter', free: 'Sharpshooter', handle: 'Ball wizard', pass: 'Ball wizard', board: 'Powerhouse', guard: 'Lockdown', protect: 'Lockdown', speed: 'Speedster', power: 'Powerhouse', motor: 'Speedster' };
/** What kind of player a bird is, by whatever it does better than others in its place. */
export const typeOf = (p) => TYPE[SK.map((k, i) => [k, p.r[i] - LEAN[p.pos][i]]).sort((a, b) => b[1] - a[1])[0][0]];
/** In words: what a bird is, for the screens. */
export const kindOf = (p) => (p.b ? BUILDS[p.b][0] : typeOf(p));
/** The badges of a bird in the league, by level: 1 bronze to 4 Hall of Fame. They follow its skills, so they grow with training, until somebody sets them by hand in the roster editor (p.bt). */
export function badgesFor(p) { if (p.bt) return Object.fromEntries(Object.entries(p.bt).filter(([, v]) => v > 0)); return levelsFrom(typeOf(p), p.r, overall(p)); }
const worn = (p) => { const B = badgesFor(p); return { badges: Object.keys(B), tiers: Object.fromEntries(Object.entries(B).map(([id, v]) => [id, v - 1])) }; };
export const cardOf = (p, S = null) => ({ ovr: overall(p), type: typeOf(p), gift: giftOf(p), id: p.id, pos: p.pos, ...(Array.isArray(p.big) ? { big: [...p.big] } : {}), ...(S?.career && p.me !== undefined ? cardFor(S) : worn(p)) });
/** Everybody for the next game. humans: entrants for the players here, in order. level: how clever rivals are, 0 to 1. picks: [{ side: 0 home, 1 away, -1 watching, lock }] for each of them.
 *  Whoever plays for a club that is not their own takes over one of its birds; their own flamingo stays with its club and the coach plays it. */
export function entrantsFor(S, humans, level = 0.6, picks = firstPicks(S, humans)) { const g = nextGame(S), C = [g.home, g.away]; return lineUps(S, C, C.map((c) => S.clubs[c].line.map((id) => S.birds[id])), humans, level, picks); }
/** Any two line-ups, onto the court. C: their shirts, lines: the birds of each side, the first five start. */
export function lineUps(S, C, lines, humans, level, picks, more = {}) {
  const size = more.size ?? 5, names = new Set(), call = (p) => { const [a, b = ''] = p.pro ? [shirt(p.name), p.name.replace(/ (Jr\.|I{2,3})$/, '')] : p.name.split(' '), n = names.has(a) ? b || `${a}2` : a; names.add(n); return p.me === undefined ? n : p.name; }, wit = (p, c) => clamp(level + (useful(S, c, p) - 76) * 0.014, 0.08, 0.97), mate = S.career?.stage === 'pro' ? (S.career.chem - 50) * 0.0016 : 0, self = (p) => (p.me !== undefined ? humans[p.me] : null), own1 = (p) => (S.career || p.fix ? modsOf(p) : self(p)?.mods ?? modsOf(p)), row = (p, c) => ({ name: call(p), look: self(p)?.look ?? lookOf(p), mods: own1(p), skill: wit(p, c) + (c === S.club ? mate : 0), card: { ...cardOf(p, S), tend: tendsOf(p) } }), birds = [], seats = [], cards = [], locks = [], bench = [[], []];
  C.forEach((c, t) => {
    const L = lines[t], side = humans.map((_, i) => i).filter((i) => picks[i]?.side === t), own = L.filter((p) => side.includes(p.me)), five = [...own, ...L.filter((p) => !own.includes(p))].slice(0, size), hand = new Map(own.map((p) => [p, p.me])), left = five.filter((p) => !hand.has(p)).sort((a, b) => useful(S, c, b) - useful(S, c, a)); for (const i of side) if (![...hand.values()].includes(i) && left.length) hand.set(left.shift(), i);
    for (const p of five) { const i = hand.get(p), h = i === undefined ? null : humans[i]; if (h && p.me === i) { names.add(p.name); birds.push({ ...h, mods: own1(p) ?? h.mods }); } else { const r = row(p, c); birds.push(h ? { ...h, name: r.name, look: r.look, mods: r.mods } : { key: p.id, human: -1, name: r.name, look: r.look, mods: r.mods, skill: r.skill }); } seats.push(t); cards.push({ ...cardOf(p, S), tend: tendsOf(p) }); locks.push(!!h && !!picks[i].lock); } bench[t] = L.filter((p) => !five.includes(p)).slice(0, 5).map((p) => row(p, c));
  });
  const first = birds.map((b, i) => i).sort((a, b) => (birds[b].human >= 0) - (birds[a].human >= 0) || (birds[a].human >= 0 ? birds[a].human - birds[b].human : a - b)), by = (L) => first.map((i) => L[i]); return { birds: by(birds), deal: { size, secs: S.mins * 60, periods: 4, calls: 'full', control: 'team', sides: 'together', clubs: C, ...builtOnes(...C), seats: by(seats), cards: by(cards), locks: by(locks), bench, plans: C.map((c) => SYSTEMS[S.clubs[c]?.sys]?.[4] ?? [0, 0]), ...more } };
}
/** One match between two clubs of today's league, without a season around it.
 *  o: { seed, clubs: [home, away], humans: entrants, picks: [{ side, lock }] for each of them, level, stars: play as the club's own birds instead of bringing your flamingo, size, secs, calls, control, dials, pack: rosters of the player's own (rosterFile.js) }. */
export function quickMatch(o) {
  const S = { v: 2, seed: o.seed, club: '', users: [], birds: {}, clubs: {}, free: [], next: 1, year: 1, mins: o.secs / 60 }; useClubs({}, o.pack?.looks); for (const c of new Set(o.clubs)) { const T = (S.clubs[c] = blank(CLUBS[c].sys)); for (const q of o.pack?.birds[c] ?? LEAGUE[c]) T.roster.push(famous(S, q).id); tidy(S, c); }
  const bird = (id) => S.birds[id], lines = o.clubs.map((c, t) => {
    const L = S.clubs[c].line.map(bird); let five = L.slice(0, 5); if (o.size < 5) five = [2, 0, 4, 3, 1].map((i) => five[i]).slice(0, o.size); const free = five.map((p) => p.pos), own = [];
    if (!o.stars) o.humans.forEach((h, i) => { if (o.picks[i]?.side !== t || own.length >= o.size) return; const q = h.court ?? PLAIN, at1 = [0, 2, 1, 3, 4].find((x) => free.includes(x)) ?? 0; free.splice(free.indexOf(at1), 1); const p = { id: `h${i}`, me: i, name: h.name, pos: at1, r: [...q.r], fix: [...q.r], bt: { ...q.bt }, age: 20, pot: 99, hurt: 0, years: 0, pay: 0 }; S.birds[p.id] = p; own.push(p); });
    const stay = five.filter((p) => !own.some((q) => q.pos === p.pos)); return [...own, ...stay, ...L.filter((p) => !stay.includes(p)).sort((a, b) => overall(b) - overall(a))];
  });
  return lineUps(S, o.clubs, lines, o.humans, o.level, o.picks, { size: o.size, secs: o.secs, calls: o.calls, ...(o.control === 'bird' ? { control: 'bird', locks: undefined } : {}), dials: o.dials });
}
/** A match takes the clubs it needs along, so the other computers on a LAN know them too. */
const builtOnes = (...L) => { const own = L.filter((c) => CLUBS[c].own || CLUBS[c].worn); return own.length ? { built: Object.fromEntries(own.map((c) => [c, CLUBS[c]])) } : {}; };
/** The side everybody starts on: with their own club, or watching when it does not play. */
export function firstPicks(S, humans) { const g = nextGame(S); if (S.career) return humans.map((_, i) => ({ side: g.home === S.club ? 0 : 1, lock: !i })); return humans.map((_, i) => ({ side: [g.home, g.away].findIndex((c) => S.clubs[c].roster.some((id) => S.birds[id].me === i && !S.birds[id].away)), lock: false })); }
/** Whom a player would be on each side: their own flamingo, or the best bird of the other club. */
export function standIns(S, i) { const g = nextGame(S); return [g.home, g.away].map((c) => { const L = S.clubs[c].line.map((id) => S.birds[id]), p = L.find((q) => q.me === i) ?? L.slice(0, 5).filter((q) => q.me === undefined).sort((a, b) => useful(S, c, b) - useful(S, c, a))[0]; return p?.name ?? ''; }); }
/** The numbers of one bird on the court as a line of a full game. k: how many times it counts, full: minutes in a full game. tame: numbers nobody would believe are bent back, all of them alike. */
export function lineOf(b, k, played, tame = false, full = 48) { const raw = (b.fgm ?? 0) * 2 + (b.tpm ?? 0) + (b.ftm ?? 0), big = raw * k, m = k * (tame && big > 26 ? (26 + (big - 26) * 0.3) / big : 1), n = (v) => round((v ?? 0) * m), fgm = n(b.fgm), tpm = Math.min(fgm, n(b.tpm)), ftm = n(b.ftm); return [1, round(clamp((b.onFloor ?? 0) / Math.max(1, played ?? 1), 0, 1) * full), fgm * 2 + tpm + ftm, n(b.reb), n(b.ast), n(b.stl), n(b.blocks), n(b.tov), fgm, Math.max(fgm, n(b.fga)), tpm, Math.max(tpm, n(b.tpa)), ftm, Math.max(ftm, n(b.fta))]; }
/** The box score of a match on the court, as a result for playDay. A short match counts as if it had gone on like that for as long as a game that is worked out: every number and the score. */
export function played(S, sim) { const k = timesOf(S), box = {}, up = sim.goals.map((v) => round(v * k)), w = sim.goals[0] > sim.goals[1] ? 0 : 1; if (up[w] <= up[1 - w]) up[w] = up[1 - w] + 1; for (const b of [...sim.birds, ...sim.squad.flat()]) { const id = b.card?.id; if (!id || (!sim.birds.includes(b) && !(b.energy < 1 || b.fga || b.reb || b.fouls))) continue; box[id] = lineOf(b, k, sim.played, false, simOf(S) * 4); } return { score: up, raw: [...sim.goals], box, scale: k, real: true }; }

// ---------- kept on disk
/** A league from before there were thirty-two clubs, coaches and more than one owner: it goes on with the clubs it has. */
function modern(S) {
  if (S.v !== 1 || !S.clubs?.[S.club]) return S; const rng = makeRng(`${S.seed}/coaches`); S.users = [S.club]; S.today = {}; for (const c of Object.keys(S.clubs)) S.clubs[c] = { ...blank(rng.pick(Object.keys(SYSTEMS))), ...S.clubs[c] };
  Object.assign(S.clubs[S.club], { auto: S.auto !== false, focus: FOCUS[S.focus] ? S.focus : 'all', log: S.log ?? [], past: S.past ?? [], ending: S.ending ?? [], last: S.last ?? null }); for (const k of ['auto', 'focus', 'log', 'past', 'ending', 'last']) delete S[k]; S.v = 2; return S;
}
/** A league read back from storage, or null when it makes no sense. Anything damaged is refused rather than half used. */
export function reviveLeague(raw) {
  try {
    const S = modern(typeof raw === 'string' ? JSON.parse(raw) : raw); if (S?.v !== 2 || !S.clubs[S.club] || !LENGTHS[S.games] || !['regular', 'playoffs', 'over', 'draft', 'resign', 'market', 'expo'].includes(S.phase) || !Array.isArray(S.users) || !S.users.includes(S.club) || S.users.some((c) => !S.clubs[c])) return null;
    S.looks = cleanLooks(S.looks); if (!Object.keys(S.looks).length) delete S.looks; if (S.pack !== undefined) S.pack = `${S.pack}`.slice(0, 28); const extra = useClubs(S.extra, S.looks); if (Object.keys(extra).length) S.extra = extra; else delete S.extra; if ((S.phase === 'expo') !== !!S.expo) return null;
    for (const c of ids(S)) { const T = S.clubs[c]; if (!CLUBS[c] || (CLUBS[c].own ? !OWN_ID.test(c) : !CLUB_IDS.includes(c)) || !Array.isArray(T.roster) || (!T.roster.length && S.phase !== 'expo') || T.roster.some((id) => !Array.isArray(S.birds[id]?.r) || S.birds[id].r.length !== SK.length || S.birds[id].r.some((v) => !Number.isFinite(v)))) return null; T.line = T.line.filter((id) => T.roster.includes(id)); if (!SYSTEMS[T.sys]) T.sys = 'balance'; if (!FOCUS[T.focus]) T.focus = 'all'; for (const k of ['log', 'past', 'ending']) if (!Array.isArray(T[k])) T[k] = []; }
    for (const p of Object.values(S.birds)) { if (p.fix && !(Array.isArray(p.fix) && p.fix.length === SK.length && p.fix.every(Number.isFinite))) delete p.fix; if (p.td !== undefined) { p.td = cleanTend(p.td); if (!p.td) delete p.td; } if (p.big !== undefined && !(Array.isArray(p.big) && p.big.length === 2 && p.big.every(Number.isFinite))) delete p.big; } for (const p of Object.values(S.birds)) if (p.bt !== undefined) { const all = badgeIds(); if (!p.bt || typeof p.bt !== 'object' || Array.isArray(p.bt)) delete p.bt; else p.bt = Object.fromEntries(Object.entries(p.bt).filter(([id, v]) => all.includes(id) && Number.isFinite(v)).map(([id, v]) => [id, clamp(round(v), 0, 5)])); } if (S.career && !soundCareer(S)) return null; mendBracket(S); S.today = S.today && typeof S.today === 'object' ? S.today : {}; S.free = S.free.filter((id) => S.birds[id]); S.offers = Array.isArray(S.offers) ? S.offers.filter((o) => S.clubs[o?.a] && S.clubs[o.b] && Array.isArray(o.give) && Array.isArray(o.get)) : []; return S;
  } catch { return null; }
}
