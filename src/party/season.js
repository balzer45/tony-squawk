// The Flamingsketball league: sixteen clubs, whole seasons, playoffs, trades, a draft and the years after that. Plain data and rules, no screen, so all of it runs in the tests.
// Everything that happens comes from a seed kept in the league itself. A game is either played on the court (see entrantsFor and played) or worked out possession by possession.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { rivalLook, rivalName } from '../game/Campaign.js';
import { buildTuning } from '../sim/tuning.js';
import { partyStats } from './stats.js';
import { CLUBS, CLUB_IDS, WINGS, rating } from './hoopsTeams.js';

export const SKILLS = { rim: 'Close to the hoop', mid: 'Middle range', three: 'Threes', free: 'Free throws', handle: 'Dribbling', pass: 'Passing', board: 'Rebounds', guard: 'Guarding the ball', protect: 'Guarding the hoop', speed: 'Speed', power: 'Strength', motor: 'Stamina' }, SK = Object.keys(SKILLS);
export const SPOTS = ['PG', 'SG', 'SF', 'PF', 'C'], SPOT_NAMES = ['Point guard', 'Shooting guard', 'Small forward', 'Power forward', 'Center'];
export const LENGTHS = { 15: 3, 30: 5, 60: 7 };   // games for every club, and how long a playoff series is
export const ROSTER = { min: 10, max: 14 }, CAP = 60, MIN_PAY = 1, FOCUS = { all: 'A bit of everything', shoot: 'Shooting', guard: 'Defense', make: 'Passing and dribbling', legs: 'Fitness' };
const FOCUS_ON = { all: SK, shoot: ['rim', 'mid', 'three', 'free'], guard: ['guard', 'protect', 'board'], make: ['handle', 'pass'], legs: ['speed', 'power', 'motor'] };
const COLS = ['g', 'min', 'pts', 'reb', 'ast', 'stl', 'blk', 'tov', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta'], ZERO = () => COLS.map(() => 0), AT = Object.fromEntries(COLS.map((k, i) => [k, i]));
//              rim mid three free handle pass board guard protect speed power motor
const LEAN = [[-3, 2, 5, 5, 10, 11, -12, 5, -14, 8, -10, 1], [-1, 5, 8, 6, 4, 1, -9, 4, -11, 6, -6, 1], [3, 3, 4, 2, 0, 0, 0, 3, -3, 3, 0, 1], [6, 0, -4, -3, -7, -5, 9, 0, 7, -3, 8, 1], [10, -5, -15, -9, -14, -8, 14, -5, 14, -8, 12, 0]];
const WEIGH = [[9, 8, 12, 4, 15, 16, 3, 12, 1, 12, 3, 5], [11, 11, 17, 5, 10, 7, 4, 13, 2, 11, 4, 5], [13, 10, 13, 4, 7, 6, 8, 12, 6, 10, 6, 5], [15, 7, 8, 3, 4, 4, 14, 9, 14, 7, 10, 5], [18, 4, 3, 3, 2, 4, 18, 6, 21, 5, 12, 4]].map((w) => { const n = w.reduce((a, b) => a + b, 0); return w.map((x) => x / n); });
const bell = (r) => (r.next() + r.next() + r.next()) / 1.5 - 1, round = Math.round, sum = (L, f) => L.reduce((n, x) => n + f(x), 0), at = (p, k) => p.r[SK.indexOf(k)];

/** One number for a bird in its own place on the floor. */
export const overall = (p, pos = p.pos) => round(clamp(sum(WEIGH[pos], (w) => w * 0) + p.r.reduce((n, v, i) => n + v * WEIGH[pos][i], 0), 25, 99));
/** What a season of it costs, in millions of shrimp bucks. */
export const askOf = (p) => { const o = overall(p) + Math.max(0, p.pot - overall(p)) * 0.15 - Math.max(0, p.age - 33) * 1.5; return Math.max(MIN_PAY, round(0.9 * Math.max(0, (o - 60) / 10) ** 3.05 * 10) / 10 + MIN_PAY); };
/** What a club would give for it. Stars are worth far more than two good birds, the young more than the old. */
export const worth = (p) => { const o = overall(p), eff = o + Math.max(0, p.pot - o) * (p.age < 23 ? 0.55 : p.age < 26 ? 0.35 : 0.1) - Math.max(0, p.age - 30) * 1.3 - (p.hurt > 5 ? 3 : 0), cheap = clamp((askOf(p) - p.pay) / 12, -1, 1) * 1.6; return 1.13 ** (eff + cheap - 60); };

function hatch(S, rng, { pos, level, age }) {
  const id = `p${S.next++}`, called = new Set(Object.values(S.birds).map((q) => q.name)), first = new Set([...called].map((n) => n.split(' ')[0])); let name; for (let i = 0; i < 60; i++) { name = rivalName(rng); if (!called.has(name) && (i > 40 || !first.has(name.split(' ')[0]))) break; }
  const r = LEAN[pos].map((d) => round(clamp(level + d + bell(rng) * 8, 25, 98))), p = { id, name, pos, age, r, pot: 0, hurt: 0, years: 0, pay: 0, exp: Math.max(0, age - 20), t: ZERO(), car: [], face: `${S.seed}/${id}` }, off = level - overall(p); p.r = r.map((v) => round(clamp(v + off, 25, 99))); p.pot = round(clamp(overall(p) + (age < 28 ? (28 - age) * 1.5 * rng.range(0.1, 1.35) : 0), overall(p), 99)); return (S.birds[id] = p);
}
/** What a league bird looks like. Worked out from its seed, so the save stays small. */
export const lookOf = (p) => ({ ...rivalLook(makeRng(`look/${p.face}`), 3), gear: {} });

// ---------- people who play: their flamingo is on the roster like everybody else
/** ps: [{ name, mods }] for every player at this computer. Whoever is not here today stays off the floor. */
export function seatHumans(S, ps) {
  const club = S.clubs[S.club]; ps.forEach((h, i) => { const id = `h${i}`, B = partyStats(buildTuning(h.mods)), R = rating({ S: B, human: 0, id: 0 }), up = (k, span) => clamp((B[k] - 1) / span, 0, 1) * 24 - 9, L = R.n + 9; let p = S.birds[id]; if (!p) { p = S.birds[id] = { id, me: i, name: h.name, pos: i === 0 ? 0 : [2, 4, 1, 3][i - 1] ?? 2, age: 20, r: [], pot: 99, hurt: 0, years: 9, pay: 0, exp: 0, t: ZERO(), car: [] }; }
    p.name = h.name; p.away = false; const by = { rim: up('jump', 0.45), mid: up('steady', 0.6), three: up('steady', 0.6), free: up('steady', 0.6), handle: up('turn', 0.55), pass: up('grip', 0.7), board: up('jump', 0.45), guard: up('stop', 0.7), protect: up('reach', 0.5), speed: up('speed', 0.4), power: up('dash', 0.6), motor: up('tank', 0.7) }; p.r = SK.map((k) => round(clamp(L + by[k] * 0.7, 30, 99))); if (!club.roster.includes(id)) club.roster.push(id); });
  for (const id of club.roster) { const p = S.birds[id]; if (p.me !== undefined) p.away = p.me >= ps.length; } if (S.auto) tidy(S, S.club); else mend(S, S.club);
}

// ---------- line-ups
const fit = (S, id) => { const p = S.birds[id]; return !p.away && !(p.hurt > 0); };
/** Best five for the five places, then the bench by strength. */
export function tidy(S, c) { const T = S.clubs[c], left = T.roster.filter((id) => fit(S, id)).map((id) => S.birds[id]), five = [], take = new Set(); for (const p of left) if (p.me !== undefined && !take.has(p.pos)) { p.slot = p.pos; take.add(p.pos); five.push(p); } for (const pos of [4, 0, 3, 1, 2]) { if (take.has(pos)) continue; let best = null, v = -1; for (const p of left) if (!five.includes(p)) { const q = overall(p, pos) - Math.abs(p.pos - pos) * 1.5; if (q > v) { v = q; best = p; } } if (best) { five.push(best); best.slot = pos; } } five.sort((a, b) => a.slot - b.slot); T.line = [...five, ...left.filter((p) => !five.includes(p)).sort((a, b) => overall(b) - overall(a))].map((p) => { delete p.slot; return p.id; }); }
/** Keeps the player's own order, only filling the holes. */
function mend(S, c) { const T = S.clubs[c], ok = T.line.filter((id) => T.roster.includes(id) && fit(S, id)), rest = T.roster.filter((id) => fit(S, id) && !ok.includes(id)).sort((a, b) => overall(S.birds[b]) - overall(S.birds[a])); T.line = [...ok, ...rest]; }
export function swapLine(S, a, b) { const L = S.clubs[S.club].line, i = L.indexOf(a), j = L.indexOf(b); if (i < 0 || j < 0) return; [L[i], L[j]] = [L[j], L[i]]; S.auto = false; }
const MINS = [36, 35, 34, 32, 31, 23, 18, 14, 10, 7];
/** The strength of a club as it stands, 60 to 99. */
export const strength = (S, c) => { const L = S.clubs[c].line.slice(0, 8).map((id) => overall(S.birds[id])), W = [1, 1, 1, 1, 1, 0.6, 0.4, 0.25].slice(0, L.length); return round(sum(L, (o) => o * W[L.indexOf(o)]) / Math.max(1, sum(L, (o) => W[L.indexOf(o)]))); };
export const payroll = (S, c) => round(sum(S.clubs[c].roster, (id) => S.birds[id].pay) * 10) / 10;

// ---------- a new league
/** o: { seed, club, games, mins, injuries } */
export function newLeague(o) {
  const S = { v: 1, seed: o.seed, club: o.club, games: LENGTHS[o.games] ? +o.games : 15, mins: o.mins ?? 2, injuries: o.injuries !== false, focus: 'all', auto: true, year: 1, day: 0, phase: 'regular', next: 1, birds: {}, clubs: {}, free: [], days: [], log: [], news: [], past: [], out: null, draft: null }, rng = makeRng(`league/${o.seed}`);
  for (const c of CLUB_IDS) { const T = (S.clubs[c] = { roster: [], line: [], w: 0, l: 0, pf: 0, pa: 0, run: 0 }), luck = rng.range(-2.5, 2.5); [86, 80, 77, 75, 73, 71, 69, 67, 65, 63, 61, 59].forEach((lv, i) => { const p = hatch(S, rng, { pos: i < 5 ? [2, 0, 4, 1, 3][i] : i % 5, level: clamp(lv + luck + bell(rng) * 4, 50, 97), age: rng.int(20, 34) }); sign(S, c, p, rng.int(1, 4), 0.88); T.roster.push(p.id); }); tidy(S, c); }
  for (let i = 0; i < 26; i++) S.free.push(hatch(S, rng, { pos: i % 5, level: rng.range(54, 70), age: rng.int(21, 36) }).id); calendar(S); say(S, `Year 1 begins. ${CLUBS[S.club].name} are yours.`); return S;
}
const sign = (S, c, p, years, cut = 1) => { p.years = years; p.pay = Math.max(MIN_PAY, round(askOf(p) * cut * 10) / 10); void c; void S; };
const say = (S, text) => { S.news.unshift({ y: S.year, d: S.day, text }); S.news.length = Math.min(S.news.length, 40); };
/** Everybody meets everybody, once, twice or four times, eight games a day. */
function calendar(S) { const n = CLUB_IDS.length, rng = makeRng(`${S.seed}/calendar/${S.year}`), ring = [...CLUB_IDS].sort((a, b) => a.localeCompare(b)); for (let i = n - 1; i > 0; i--) { const j = rng.int(0, i); [ring[i], ring[j]] = [ring[j], ring[i]]; } const once = Array.from({ length: n - 1 }, (_, d) => Array.from({ length: n / 2 }, (_, i) => { const a = i === 0 ? n - 1 : (d + i) % (n - 1), b = (d + n - 1 - i) % (n - 1); return (d + i) % 2 ? [ring[a], ring[b]] : [ring[b], ring[a]]; })); S.days = []; for (let k = 0; k < S.games / (n - 1); k++) { const L = once.map((D) => D.map(([a, b]) => (k % 2 ? [b, a] : [a, b]))); for (let i = L.length - 1; i > 0; i--) { const j = rng.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } S.days.push(...L); } }

// ---------- standings
export const table = (S, wing) => CLUB_IDS.filter((c) => !wing || CLUBS[c].wing === wing).map((id) => ({ id, ...S.clubs[id] })).sort((a, b) => b.w / Math.max(1, b.w + b.l) - a.w / Math.max(1, a.w + a.l) || b.w - a.w || b.pf - b.pa - (a.pf - a.pa) || CLUB_IDS.indexOf(a.id) - CLUB_IDS.indexOf(b.id));
export const place = (S, c) => table(S, CLUBS[c].wing).findIndex((t) => t.id === c) + 1;
export const deadline = (S) => Math.floor(S.games * 0.66), canTrade = (S) => S.phase === 'regular' && S.day <= deadline(S);
/** The player's next game: { home, away, foe, at } or null. */
export function nextGame(S) {
  if (S.phase === 'regular') { const g = S.days[S.day]?.find((q) => q.includes(S.club)); return g ? { home: g[0], away: g[1], foe: g[0] === S.club ? g[1] : g[0], at: g[0] === S.club, label: `Game ${S.day + 1} of ${S.games}` } : null; }
  if (S.phase !== 'playoffs') return null; const q = S.out.live.find((x) => x.a === S.club || x.b === S.club); if (!q) return null; const [home, away] = venue(S, q), mine = q.a === S.club; return { home, away, foe: mine ? q.b : q.a, at: home === S.club, label: `${ROUNDS[S.out.round]}, game ${q.wa + q.wb + 1}. ${mine ? q.wa : q.wb} to ${mine ? q.wb : q.wa} in the series` };
}

// ---------- a game worked out without playing it
const pickBy = (rng, L, f) => { let n = rng.next() * sum(L, f); for (const x of L) if ((n -= f(x)) <= 0) return x; return L.at(-1); };
/** Possession by possession: who shoots, from where, who guards, who gets the rebound. */
export function simulate(S, home, away, key) {
  const rng = makeRng(`${S.seed}/${S.year}/${key}/${home}/${away}`), side = [home, away].map((c) => { const L = S.clubs[c].line.slice(0, 10).map((id) => S.birds[id]), W = L.map((p, i) => MINS[i] * (0.9 + at(p, 'motor') / 700)), n = 240 / sum(W, (x) => x); return L.map((p, i) => ({ p, m: Math.min(44, W[i] * n), s: ZERO() })); }), mean = (T, k) => sum(T, (q) => at(q.p, k) * q.m) / sum(T, (q) => q.m), D = side.map((T) => ({ guard: mean(T, 'guard'), protect: mean(T, 'protect'), board: mean(T, 'board'), pass: mean(T, 'pass'), handle: mean(T, 'handle') })), score = [0, 0], form = [bell(rng) * 0.05 + 0.011, bell(rng) * 0.05 - 0.011], add = (q, k, n = 1) => { q.s[AT[k]] += n; };
  const trip = (t) => {
    const line = (q, n) => { for (let i = 0; i < n; i++) { add(q, 'fta'); if (rng.chance(clamp(0.77 + (at(q.p, 'free') - 72) * 0.007, 0.4, 0.96))) { add(q, 'ftm'); add(q, 'pts'); score[t]++; } } }, T = side[t], F = side[1 - t], me = D[t], you = D[1 - t]; for (let tries = 0; tries < 4; tries++) {
      const star = pickBy(rng, T, (q) => q.m * 1.042 ** (overall(q.p) + (at(q.p, 'handle') - 60) * 0.12 - 70)); if (rng.chance(0.128 + (you.guard - me.handle) * 0.0022)) { add(rng.chance(0.55) ? star : pickBy(rng, T, (q) => q.m), 'tov'); if (rng.chance(0.56)) add(pickBy(rng, F, (q) => q.m * at(q.p, 'guard') ** 2), 'stl'); return; }
      if (rng.chance(0.045)) { line(star, 2); return; } const P = star.p, far = rng.chance(clamp(0.36 + (at(P, 'three') - 70) * 0.011, 0.02, 0.66)), close = !far && rng.chance(clamp(0.6 + (at(P, 'rim') - at(P, 'mid')) * 0.012, 0.25, 0.92)), base = far ? 0.336 + (at(P, 'three') - 72) * 0.0042 - (you.guard - 70) * 0.0026 : close ? 0.575 + (at(P, 'rim') - 72) * 0.0046 - (you.protect - 70) * 0.0042 : 0.4 + (at(P, 'mid') - 72) * 0.0045 - (you.guard - 70) * 0.0026, hit = rng.chance(clamp(base + form[t] + (me.pass - 70) * 0.0015, 0.12, 0.8));
      if (!hit && !far && rng.chance(close ? 0.42 : 0.1)) { line(star, 2); return; } add(star, 'fga'); if (far) add(star, 'tpa');
      if (hit) { const n = far ? 3 : 2; add(star, 'fgm'); if (far) add(star, 'tpm'); add(star, 'pts', n); score[t] += n; if (rng.chance(far ? 0.8 : close ? 0.56 : 0.44)) { const h = T.filter((q) => q !== star); add(pickBy(rng, h, (q) => q.m * 1.06 ** (at(q.p, 'pass') - 60)), 'ast'); } if (close && rng.chance(0.12)) line(star, 1); return; }
      if (!far && rng.chance(clamp(0.11 + (you.protect - 68) * 0.003, 0.03, 0.25))) add(pickBy(rng, F, (q) => q.m * 1.07 ** (at(q.p, 'protect') - 60)), 'blk'); const own = rng.chance(clamp(0.25 + (me.board - you.board) * 0.005, 0.12, 0.4)); add(pickBy(rng, own ? T : F, (q) => q.m * 1.055 ** (at(q.p, 'board') - 60)), 'reb'); if (!own) return;
    }
  };
  const n = 97 + rng.int(-4, 5); for (let i = 0; i < n * 2; i++) trip(i % 2); let extra = 0; while (score[0] === score[1]) { extra++; for (let i = 0; i < 20; i++) trip(i % 2); } const box = {}; for (const T of side) for (const q of T) { q.s[0] = 1; q.s[1] = round(q.m + (q.m / 240) * 25 * extra); box[q.p.id] = q.s; } return { score, box, extra };
}

// ---------- putting a result into the books
/** r: { score: [home, away], box: { id: line }, count? }. count: what goes into averages, when a short game was played on the court. */
function enter(S, home, away, r, key) {
  const won = r.score[0] > r.score[1] ? 0 : 1, C = [home, away], post = S.phase === 'playoffs'; for (const id in r.box) { const p = S.birds[id]; if (!p) continue; const into = post ? (p.po ??= ZERO()) : p.t; r.box[id].forEach((v, i) => { into[i] += v; }); }
  if (!post) C.forEach((c, i) => { const T = S.clubs[c], k = r.scale ?? 1; if (i === won) { T.w++; T.run = Math.max(1, T.run + 1); } else { T.l++; T.run = Math.min(-1, T.run - 1); } T.pf += round(r.score[i] * k); T.pa += round(r.score[1 - i] * k); });
  if (C.includes(S.club)) { const i = C.indexOf(S.club), best = Object.keys(r.box).filter((id) => S.clubs[S.club].roster.includes(id)).sort((a, b) => r.box[b][2] - r.box[a][2])[0]; S.log.unshift({ y: S.year, d: S.day, foe: C[1 - i], at: i === 0, us: r.score[i], them: r.score[1 - i], post, best: best && [S.birds[best].name.split(' ')[0], r.box[best][2]], real: !!r.real }); S.log.length = Math.min(S.log.length, 60); S.last = { home, away, score: r.score, box: Object.fromEntries(Object.entries(r.box).map(([id, s]) => [id, s])), names: Object.fromEntries(Object.keys(r.box).map((id) => [id, [S.birds[id].name, C.findIndex((c) => S.clubs[c].roster.includes(id))]])), real: !!r.real }; }
  if (S.injuries) { const rng = makeRng(`${S.seed}/${S.year}/hurt/${key}/${home}`); for (const id in r.box) { const p = S.birds[id]; if (p.me === undefined && r.box[id][1] > 5 && rng.chance(0.008)) { p.hurt = 1 + Math.floor(rng.next() ** 2 * S.games * 0.3); if (S.clubs[S.club].roster.includes(id)) say(S, `${p.name} is hurt and misses ${p.hurt} game${p.hurt > 1 ? 's' : ''}.`); } } } return C[won];
}
/** After every day of games: injuries heal, young birds learn, clubs trade, and the last day leads to the playoffs. */
function night(S) {
  S.day++; for (const c of CLUB_IDS) for (const id of S.clubs[c].roster) { const p = S.birds[id]; if (p.hurt > 0 && --p.hurt === 0 && c === S.club) say(S, `${p.name} is fit again.`); }
  if (S.phase === 'regular' && S.day % Math.max(2, round(S.games / 10)) === 0) learn(S); if (S.phase === 'regular' && canTrade(S)) barter(S); for (const c of CLUB_IDS) if (c !== S.club || S.auto) tidy(S, c); else mend(S, c);
  if (S.phase === 'regular' && S.day === round(S.games / 2)) { S.stars = leaders(S, 'rate', 10, 1).map((q) => q.p.id); const ours = S.stars.filter((id) => S.clubs[S.club].roster.includes(id)); say(S, `Halfway. All-stars: ${S.stars.slice(0, 5).map((id) => S.birds[id].name).join(', ')}.${ours.length ? ` ${ours.length} of the ten play for you.` : ''}`); }
  if (S.phase === 'regular' && S.day === deadline(S) + 1) say(S, 'The trade deadline has passed.'); if (S.phase === 'regular' && S.day >= S.games) knockout(S);
}
function learn(S) { const rng = makeRng(`${S.seed}/${S.year}/learn/${S.day}`); for (const c of CLUB_IDS) for (const id of S.clubs[c].roster) { const p = S.birds[id]; if (p.me !== undefined || p.age > 29 || overall(p) >= p.pot) continue; const L = FOCUS_ON[c === S.club ? S.focus : 'all']; if (rng.chance(0.5)) { const i = SK.indexOf(rng.pick(L)); p.r[i] = Math.min(99, p.r[i] + 1); } } }
/** Now and then two other clubs swap birds of about the same worth. */
function barter(S) { const rng = makeRng(`${S.seed}/${S.year}/barter/${S.day}`); if (!rng.chance(0.22 * 15 / S.games + 0.06)) return; const [a, b] = [rng.pick(CLUB_IDS), rng.pick(CLUB_IDS)]; if (a === b || a === S.club || b === S.club) return; const P = S.birds[rng.pick(S.clubs[a].roster)], q = S.clubs[b].roster.map((id) => S.birds[id]).filter((x) => x.pos !== P.pos && Math.abs(worth(x) / worth(P) - 1) < 0.18 && Math.abs(x.pay - P.pay) < 6)[0]; if (!q) return; swapBirds(S, a, b, [P.id], [q.id]); say(S, `Trade: ${P.name} (${overall(P)}) to the ${CLUBS[b].nick}, ${q.name} (${overall(q)}) to the ${CLUBS[a].nick}.`); }

/** One day. r: the player's own game as it was played, or nothing to have it worked out too. */
export function playDay(S, r = null) {
  if (S.phase === 'regular') { const D = S.days[S.day]; for (const [h, a] of D) enter(S, h, a, r && (h === S.club || a === S.club) ? r : simulate(S, h, a, S.day), S.day); return night(S); }
  if (S.phase !== 'playoffs') return; const O = S.out; for (const q of O.live) { const [h, a] = venue(S, q), won = enter(S, h, a, r && (h === S.club || a === S.club) ? r : simulate(S, h, a, `po${O.round}/${q.wa + q.wb}`), `po${S.day}`); if (won === q.a) q.wa++; else q.wb++; }
  night(S); const need = Math.ceil(LENGTHS[S.games] / 2); for (const q of O.live) if (q.wa === need || q.wb === need) { q.won = q.wa === need ? q.a : q.b; if (q.a === S.club || q.b === S.club) say(S, q.won === S.club ? `You win the series ${Math.max(q.wa, q.wb)} to ${Math.min(q.wa, q.wb)}.` : `Your season ends in the ${ROUNDS[O.round].toLowerCase()}.`); } O.live = O.live.filter((q) => !q.won); if (O.live.length) return;
  const L = O.all[O.round]; if (L.length === 1) return crown(S, L[0].won); O.round++; const next = []; for (let i = 0; i < L.length; i += 2) { const s = [L[i], L[i + 1]].map((q) => ({ c: q.won, seed: q.won === q.a ? q.sa : q.sb })).sort((x, y) => x.seed - y.seed); next.push(series(s[0], s[1])); } O.all.push(next); O.live = [...next];
}
export const ROUNDS = ['First round', 'Conference finals', 'League finals'];
const series = (x, y) => ({ a: x.c, b: y.c, sa: x.seed, sb: y.seed, wa: 0, wb: 0, won: null });
/** Home and away inside a series: the better record starts and ends at home. */
function venue(S, q) { const n = q.wa + q.wb, at1 = { 3: [1, 0, 1], 5: [1, 1, 0, 0, 1], 7: [1, 1, 0, 0, 1, 0, 1] }[LENGTHS[S.games]][n]; return at1 ? [q.a, q.b] : [q.b, q.a]; }
function knockout(S) { S.phase = 'playoffs'; S.prize = awards(S); const all = table(S).map((t) => t.id), first = []; for (const w of Object.keys(WINGS)) { const T = table(S, w).slice(0, 4).map((t) => ({ c: t.id, seed: all.indexOf(t.id) })); first.push(series(T[0], T[3]), series(T[1], T[2])); } S.out = { round: 0, all: [first], live: [...first], champ: null }; const p = place(S, S.club); say(S, p <= 4 ? `You finish ${ord(p)} in the ${WINGS[CLUBS[S.club].wing]} and are in the playoffs.` : `You finish ${ord(p)} in the ${WINGS[CLUBS[S.club].wing]}. The top four go through.`); }
export const ord = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
function crown(S, c) { S.out.champ = c; const L = S.clubs[c].roster.map((id) => S.birds[id]).filter((p) => p.po?.[0]).sort((a, b) => rate(b.po) - rate(a.po))[0]; S.prize.finals = L && [L.id, L.name, c, line(L.po)]; S.past.unshift({ y: S.year, champ: c, w: S.clubs[S.club].w, l: S.clubs[S.club].l, end: c === S.club ? 'Champions' : S.out.all.map((R, i) => (R.some((q) => q.a === S.club || q.b === S.club) ? ROUNDS[i] : '')).filter(Boolean).at(-1) ?? 'Missed the playoffs', mvp: S.prize.mvp?.[1] }); say(S, `The ${CLUBS[c].name} are champions.`); S.phase = 'over'; }

// ---------- numbers people argue about
/** Everything a bird does in a game, boiled down to one figure. */
export const rate = (t) => (t[0] ? (t[2] + t[3] * 1.1 + t[4] * 1.5 + t[5] * 2.2 + t[6] * 2 - t[7] * 1.4 - (t[9] - t[8]) * 0.8 - (t[13] - t[12]) * 0.4) / t[0] : 0);
export const avg = (p, k, t = p.t) => (t[0] ? t[AT[k]] / t[0] : 0), pct = (t, m, a) => (t[AT[a]] ? t[AT[m]] / t[AT[a]] : 0);
export const line = (t) => `${avg(0, 'pts', t).toFixed(1)} points, ${avg(0, 'reb', t).toFixed(1)} rebounds, ${avg(0, 'ast', t).toFixed(1)} assists`;
export const clubOf = (S, id) => CLUB_IDS.find((c) => S.clubs[c].roster.includes(id));
/** The best n at one thing. least: the share of games you must have played. */
export function leaders(S, k, n = 5, least = 0.5) { const all = CLUB_IDS.flatMap((c) => S.clubs[c].roster.map((id) => ({ c, p: S.birds[id] }))).filter((q) => q.p.t[0] >= Math.max(1, S.clubs[q.c].w + S.clubs[q.c].l) * least * 0.8), f = k === 'rate' ? (q) => rate(q.p.t) : k === 'fg' ? (q) => (q.p.t[AT.fga] / q.p.t[0] > 5 ? pct(q.p.t, 'fgm', 'fga') : 0) : k === 'tp' ? (q) => (q.p.t[AT.tpa] / q.p.t[0] > 2.5 ? pct(q.p.t, 'tpm', 'tpa') : 0) : (q) => avg(q.p, k); return all.map((q) => ({ ...q, v: f(q) })).sort((a, b) => b.v - a.v || a.p.id.localeCompare(b.p.id)).slice(0, n); }
function awards(S) {
  const wins = (c) => S.clubs[c].w / Math.max(1, S.clubs[c].w + S.clubs[c].l), L = leaders(S, 'rate', 400), mk = (q) => q && [q.p.id, q.p.name, q.c, line(q.p.t)], best = (list, f) => mk([...list].sort((a, b) => f(b) - f(a))[0]);
  return { mvp: best(L, (q) => q.v + wins(q.c) * 9), guard: best(L, (q) => avg(q.p, 'stl') * 3 + avg(q.p, 'blk') * 2.6 + (at(q.p, 'guard') + at(q.p, 'protect')) * 0.07), young: best(L.filter((q) => q.p.exp === 0 && q.p.me === undefined), (q) => q.v), sixth: best(L.filter((q) => S.clubs[q.c].line.indexOf(q.p.id) > 4), (q) => q.v), top: best(L, (q) => avg(q.p, 'pts')) };
}

// ---------- moving birds about
function swapBirds(S, a, b, from, back) { const A = S.clubs[a], B = S.clubs[b]; A.roster = [...A.roster.filter((id) => !from.includes(id)), ...back]; B.roster = [...B.roster.filter((id) => !back.includes(id)), ...from]; for (const c of [a, b]) if (c === S.club && !S.auto) mend(S, c); else tidy(S, c); }
/** Birds on your roster who are paid to be there. The people who play come on top of those, however many they are. */
export const hired = (S) => S.clubs[S.club].roster.filter((id) => S.birds[id].me === undefined).length;
/** What the other side says to a trade. give: your birds, get: theirs. { ok, why } */
export function weigh(S, foe, give, get) {
  if (!canTrade(S)) return { ok: false, why: 'The deadline has passed. Trades open again next season.' }; if (!give.length || !get.length) return { ok: false, why: 'Pick at least one bird from each club.' }; if (give.some((id) => S.birds[id].me !== undefined)) return { ok: false, why: 'You cannot trade yourself away.' };
  const mine = hired(S) - give.length + get.length, theirs = S.clubs[foe].roster.length - get.length + give.length; if (mine > ROSTER.max + 1 || theirs > ROSTER.max + 1) return { ok: false, why: `A club can have ${ROSTER.max} birds at most.` }; if (mine < ROSTER.min || theirs < ROSTER.min) return { ok: false, why: `A club needs at least ${ROSTER.min} birds.` };
  const pay = (L) => sum(L, (id) => S.birds[id].pay), over = (c, add, off) => payroll(S, c) - off + add > CAP && add > off * 1.25 + 2; if (over(S.club, pay(get), pay(give))) return { ok: false, why: `That takes you over the ${CAP} million cap. Send about as much pay as you take in.` }; if (over(foe, pay(give), pay(get))) return { ok: false, why: 'That takes them over the cap. Ask for more pay in return.' };
  const v = (L) => sum([...L].map((id) => worth(S.birds[id])).sort((x, y) => y - x), (x) => x), k = v(give) / v(get), top = Math.max(...get.map((id) => worth(S.birds[id]))), best = Math.max(...give.map((id) => worth(S.birds[id]))), need = 1.04 + 0.22 * clamp(1 - best / top, 0, 1); return k >= need ? { ok: true, why: k > need * 1.35 ? 'They would say yes at once. You are giving a lot.' : 'They accept this.', k } : { ok: false, why: k > need * 0.88 ? 'Close. They want a little more.' : k > need * 0.6 ? 'They want a good deal more for that.' : 'They laugh. That is nowhere near enough.', k };
}
export function trade(S, foe, give, get) { const q = weigh(S, foe, give, get); if (!q.ok) return q; const n = (L) => L.map((id) => `${S.birds[id].name} (${overall(S.birds[id])})`).join(' and '), text = `You trade ${n(give)} to the ${CLUBS[foe].nick} for ${n(get)}.`; swapBirds(S, S.club, foe, give, get); trim(S, foe); say(S, text); return q; }
// ---------- the trade finder
/** What you can ask the scouts for: a place, one thing to be good at, and an age. */
export const WANTS = { kind: { any: 'Anybody good', three: 'Threes', rim: 'Close to the hoop', pass: 'Passing', handle: 'Dribbling', board: 'Rebounds', guard: 'Guarding the ball', protect: 'Guarding the hoop' }, age: { any: 'Any age', young: 'Under 25', prime: '25 to 29', old: '30 and up' } };
const OLD = { any: () => true, young: (p) => p.age < 25, prime: (p) => p.age > 24 && p.age < 30, old: (p) => p.age > 29 };
/** Deals the other clubs would agree to right now. offer: your birds that may go (none: anybody you do not keep). keep: never these. pos: -1 for any place. At most two for each club, the best first. */
export function findTrades(S, { offer = [], keep = [], pos = -1, kind = 'any', age = 'any' } = {}, most = 12) {
  if (!canTrade(S)) return []; const T = S.clubs[S.club].roster.filter((id) => S.birds[id].me === undefined), pool = (offer.length ? offer.filter((id) => T.includes(id)) : T.filter((id) => !keep.includes(id))), v = Object.fromEntries(CLUB_IDS.flatMap((c) => S.clubs[c].roster).map((id) => [id, worth(S.birds[id])])), cost = (L) => sum(L, (id) => v[id]);
  const packs = []; pool.forEach((a, i) => { packs.push([a]); for (let j = i + 1; j < pool.length; j++) { packs.push([a, pool[j]]); if (offer.length) for (let k = j + 1; k < pool.length; k++) packs.push([a, pool[j], pool[k]]); } }); packs.sort((a, b) => cost(a) - cost(b) || a.length - b.length);
  const merit = (p) => overall(p) * (kind === 'any' ? 1 : 0.45) + (kind === 'any' ? Math.max(0, p.pot - overall(p)) * 0.15 : at(p, kind) * 0.55), out = [];
  for (const foe of CLUB_IDS) {
    if (foe === S.club) continue; const their = S.clubs[foe].roster, list = their.filter((id) => (pos < 0 || S.birds[id].pos === pos) && OLD[age](S.birds[id]) && !(S.birds[id].hurt > 8)).sort((a, b) => merit(S.birds[b]) - merit(S.birds[a])); let n = 0;
    for (const id of list.slice(0, 7)) { if (n > 1) break; let give = null, get = [id]; for (const P of packs) if (cost(P) > v[id] * 1.02 && weigh(S, foe, P, [id]).ok) { give = P; break; } if (!give) continue; if (cost(give) > v[id] * 1.45) { const extra = their.filter((q) => q !== id).sort((a, b) => v[b] - v[a]).find((q) => weigh(S, foe, give, [id, q]).ok); if (extra) get = [id, extra]; } n++; out.push({ foe, give, get, merit: merit(S.birds[id]) - Math.max(0, cost(give) / cost(get) - 1.1) * 6 }); }
  }
  return out.sort((a, b) => b.merit - a.merit).slice(0, most).map((q) => ({ ...q, ...afterDeal(S, q) }));
}
/** How strong you would be with a deal done, next to now. */
export function afterDeal(S, { foe, give, get }) { const now = strength(S, S.club), N = structuredClone(S); N.auto = true; swapBirds(N, S.club, foe, give, get); return { now, then: strength(N, S.club) }; }
/** Why a free bird cannot be signed, or an empty text. */
export function signWhy(S, id) { const p = S.birds[id], T = S.clubs[S.club]; return S.phase === 'playoffs' || S.phase === 'over' ? 'Not during the playoffs' : T.roster.filter((q) => S.birds[q].me === undefined).length >= ROSTER.max ? 'Your roster is full' : askOf(p) > MIN_PAY + 1.5 && payroll(S, S.club) + askOf(p) > CAP ? 'No room under the cap' : ''; }
export function signFree(S, id, years = 1) { if (signWhy(S, id)) return false; const p = S.birds[id]; sign(S, S.club, p, years); S.free = S.free.filter((q) => q !== id); S.clubs[S.club].roster.push(id); if (S.auto) tidy(S, S.club); else mend(S, S.club); say(S, `You sign ${p.name} (${overall(p)}) for ${p.pay} million a season.`); return true; }
export function cut(S, id) { const T = S.clubs[S.club], p = S.birds[id]; if (p.me !== undefined || hired(S) <= ROSTER.min) return false; T.roster = T.roster.filter((q) => q !== id); S.free.push(id); p.years = 0; p.pay = 0; if (S.auto) tidy(S, S.club); else mend(S, S.club); say(S, `You let ${p.name} go.`); return true; }
function trim(S, c) { const T = S.clubs[c]; while (T.roster.length > ROSTER.max) { const id = [...T.roster].filter((q) => S.birds[q].me === undefined).sort((a, b) => worth(S.birds[a]) - worth(S.birds[b]))[0]; T.roster = T.roster.filter((q) => q !== id); S.free.push(id); S.birds[id].years = S.birds[id].pay = 0; } tidy(S, c); }

// ---------- between seasons: over, draft, resign, market, and round again
/** Season done: careers are written down, birds get older, some stop, and the new ones arrive. */
export function toDraft(S) {
  const rng = makeRng(`${S.seed}/${S.year}/summer`), order = table(S).reverse().map((t) => t.id), bad = order.slice(0, 8), rest = order.slice(8), draw = []; while (bad.length) { const c = pickBy(rng, bad, (x) => 9 - bad.indexOf(x)); draw.push(c); bad.splice(bad.indexOf(c), 1); }
  for (const c of CLUB_IDS) for (const id of [...S.clubs[c].roster]) { const p = S.birds[id]; if (p.t[0]) { p.car.push([S.year, c, p.t[0], ...['pts', 'reb', 'ast'].map((k) => round(avg(p, k) * 10) / 10)]); p.car = p.car.slice(-12); } p.exp++; } for (const id in S.birds) grow(S, S.birds[id], rng);
  for (const c of CLUB_IDS) S.clubs[c].roster = S.clubs[c].roster.filter((id) => !quits(S, id, rng, c)); S.free = S.free.filter((id) => !quits(S, id, rng, null)); const cls = Array.from({ length: 36 }, (_, i) => hatch(S, rng, { pos: rng.int(0, 4), level: clamp(75 - i * 0.62 + bell(rng) * 5, 48, 82), age: rng.int(19, 22) })).map((p) => { p.exp = 0; p.pot = Math.min(99, Math.max(p.pot, overall(p) + rng.int(2, 16))); return p.id; }).sort((a, b) => scout(S, b) - scout(S, a)); S.draft = { order: [...draw, ...rest, ...order], at: 0, pool: cls, took: [] }; S.phase = 'draft'; autoPicks(S);
}
const scout = (S, id) => { const p = S.birds[id]; return overall(p) + (p.pot - overall(p)) * 0.55; };
function grow(S, p, rng) { p.hurt = 0; if (p.me !== undefined) { p.age++; return; } p.age++; const o = overall(p), up = o < p.pot ? clamp((28 - p.age) * 0.5, 0, 3.8) * rng.range(0.2, 1.5) : 0, down = p.age > 31 ? (p.age - 31) * rng.range(0.25, 1.1) : 0, L = FOCUS_ON[S.clubs[S.club].roster.includes(p.id) ? S.focus : 'all']; p.r = p.r.map((v, i) => { const body = i === 9 || i === 11 ? 1.5 : i === 3 || i === 5 ? 0.3 : 1; return round(clamp(v + up * (L.includes(SK[i]) ? 1.15 : 0.9) * rng.range(0.5, 1.5) - down * body, 25, 99)); }); if (p.age > 29) p.pot = Math.min(p.pot, overall(p) + 1); }
function quits(S, id, rng, c) { const p = S.birds[id]; if (p.me !== undefined) return false; const o = overall(p), end = (p.age >= 35 && rng.chance((p.age - 34) * 0.22)) || (p.age > 31 && o < 58) || (!c && (p.age > 27 || o < 55) && rng.chance(0.4)); if (!end) return false; if (c === S.club) say(S, `${p.name} retires at ${p.age}.`); else if (o > 80 || p.car.length > 8) say(S, `${p.name} (${CLUBS[c]?.nick ?? 'free agent'}) retires at ${p.age}.`); delete S.birds[id]; return true; }
export const onClock = (S) => S.draft?.order[S.draft.at];
function autoPicks(S, all = false) { const D = S.draft; while (D.at < D.order.length && (all || D.order[D.at] !== S.club)) take(S, D.pool[0]); if (D.at >= D.order.length) finishDraft(S); }
function take(S, id) { const D = S.draft, c = D.order[D.at], p = S.birds[id]; D.pool = D.pool.filter((q) => q !== id); D.took.push([D.at + 1, c, id]); S.clubs[c].roster.push(id); p.years = 3; p.pay = Math.max(MIN_PAY, round((8 - D.at * 0.22) * 10) / 10); if (c === S.club) say(S, `Pick ${D.at + 1}: you draft ${p.name}, ${SPOT_NAMES[p.pos].toLowerCase()} (${overall(p)}).`); D.at++; }
export function draftPick(S, id) { if (S.phase !== 'draft' || onClock(S) !== S.club || !S.draft.pool.includes(id)) return false; take(S, id); autoPicks(S); return true; }
export const skipDraft = (S) => autoPicks(S, true);
function finishDraft(S) { S.free.push(...S.draft.pool); S.phase = 'resign'; const rng = makeRng(`${S.seed}/${S.year}/deals`); S.ending = []; for (const c of CLUB_IDS) for (const id of [...S.clubs[c].roster]) { const p = S.birds[id]; if (p.me !== undefined || (p.exp === 0 && p.years === 3)) continue; if (--p.years > 0) continue; if (c === S.club) { S.ending.push(id); continue; } const o = overall(p); if (o > 63 && rng.chance(p.age > 33 ? 0.4 : 0.72)) sign(S, c, p, rng.int(1, 4), 0.96); else letGo(S, c, id); } }
function letGo(S, c, id) { const p = S.birds[id]; S.clubs[c].roster = S.clubs[c].roster.filter((q) => q !== id); S.free.push(id); p.years = p.pay = 0; }
/** Keep one of your own whose deal has run out. You may go over the cap for them. */
export function keepBird(S, id, years = 3) { if (S.phase !== 'resign' || !S.ending.includes(id)) return false; const p = S.birds[id]; sign(S, S.club, p, years, 0.96); S.ending = S.ending.filter((q) => q !== id); say(S, `${p.name} stays, for ${p.pay} million a season.`); return true; }
export function toMarket(S) { for (const id of S.ending) letGo(S, S.club, id); S.ending = []; S.phase = 'market'; }
/** The other clubs fill up, everybody's numbers go back to nothing, and a new year begins. */
export function newYear(S) {
  const rng = makeRng(`${S.seed}/${S.year}/market`), clubs = [...CLUB_IDS].sort(() => rng.next() - 0.5), full = (c) => S.clubs[c].roster.length; for (let round1 = 0; round1 < 14; round1++) for (const c of clubs) { const must = full(c) < 12; if (c === S.club ? S.clubs[c].roster.filter((id) => S.birds[id].me === undefined).length >= ROSTER.min : !must) continue; const count = [0, 1, 2, 3, 4].map((k) => S.clubs[c].roster.filter((id) => S.birds[id].pos === k).length), room = CAP - payroll(S, c), id = [...S.free].filter((q) => askOf(S.birds[q]) <= (c === S.club ? MIN_PAY + 1.5 : Math.max(room, MIN_PAY + 1.5))).sort((a, b) => overall(S.birds[b]) - count[S.birds[b].pos] * 2.5 - (overall(S.birds[a]) - count[S.birds[a].pos] * 2.5))[0] ?? S.free[0] ?? hatch(S, rng, { pos: rng.int(0, 4), level: 58, age: 24 }).id; S.free = S.free.filter((q) => q !== id); sign(S, c, S.birds[id], rng.int(1, 3)); S.clubs[c].roster.push(id); if (c === S.club) say(S, `${S.birds[id].name} joins to fill your bench.`); }
  S.year++; S.day = 0; for (const c of CLUB_IDS) { Object.assign(S.clubs[c], { w: 0, l: 0, pf: 0, pa: 0, run: 0 }); if (c !== S.club) trim(S, c); } while (S.clubs[S.club].roster.filter((id) => S.birds[id].me === undefined).length > ROSTER.max) { const id = S.clubs[S.club].roster.filter((q) => S.birds[q].me === undefined).sort((a, b) => worth(S.birds[a]) - worth(S.birds[b]))[0]; letGo(S, S.club, id); say(S, `${S.birds[id].name} does not make the roster of ${ROSTER.max}.`); }
  S.free = S.free.sort((a, b) => scout(S, b) - scout(S, a)); for (const id of S.free.splice(34)) delete S.birds[id]; for (const id in S.birds) { S.birds[id].t = ZERO(); delete S.birds[id].po; } S.out = S.draft = S.prize = S.stars = null; S.phase = 'regular'; for (const c of CLUB_IDS) if (c !== S.club || S.auto) tidy(S, c); else mend(S, c); calendar(S); say(S, `Year ${S.year} begins.`);
}
/** Runs days until something needs the player. to: 'one', 'week', 'deadline', 'season', 'playoffs' */
export function skip(S, to) { const stop = { one: () => true, week: (n) => n >= Math.max(2, round(S.games / 12)), deadline: () => S.day >= deadline(S), season: () => S.phase !== 'regular', playoffs: () => S.phase !== 'playoffs' || !!nextGame(S) }[to] ?? (() => true), was = S.phase; for (let n = 1; n < 400; n++) { playDay(S); if (stop(n) || S.phase !== was) return; } }

// ---------- onto the court and back
const u = (v) => clamp((v - 58) / 40, 0, 1);
/** A league bird's skills as the court understands them: how it moves, and what it is good at. */
export const modsOf = (p) => { const m = (mul) => ({ mul, add: 0 }), k = (n) => u(at(p, n)); return { vMax: m(1 + 0.3 * k('speed')), accelMul: m(1 + 0.4 * k('speed')), yawRate: m(1 + 0.5 * k('handle')), brake: m(1 + 0.3 * k('guard')), grip: m(1 + 0.3 * k('pass')), gravity: m(1 - 0.18 * (k('rim') + k('board')) / 2), draftTime: m(1 - 0.35 * k('protect')), draftDrag: m(1 - 0.25 * k('protect')), boostMul: m(1 + 0.4 * k('power')), tankMax: m(1 + 0.7 * k('motor')), slideRetain: m(1 + 0.4 * k('mid')) }; };
export const giftOf = (p) => { const g = (n, by) => 1 + clamp((at(p, n) - 72) / 27, -1.2, 1) * by; return { deep: g('three', 0.2), mid: g('mid', 0.16), rim: g('rim', 0.12), soft: g('rim', 0.12), free: g('free', 0.22), dime: g('pass', 0.07), pass: g('pass', 0.3), break: g('handle', 0.4), hold: g('handle', 0.3), steal: g('guard', 0.35), block: g('protect', 0.25) }; };
const TYPE = { rim: 'High flyer', mid: 'Sharpshooter', three: 'Sharpshooter', free: 'Sharpshooter', handle: 'Ball wizard', pass: 'Ball wizard', board: 'Powerhouse', guard: 'Lockdown', protect: 'Lockdown', speed: 'Speedster', power: 'Powerhouse', motor: 'Speedster' };
/** What kind of player a bird is, by whatever it does better than others in its place. */
export const typeOf = (p) => TYPE[SK.map((k, i) => [k, p.r[i] - LEAN[p.pos][i]]).sort((a, b) => b[1] - a[1])[0][0]];
export const cardOf = (p) => ({ ovr: overall(p), type: typeOf(p), gift: p.me === undefined ? giftOf(p) : null, id: p.id });
/** Everybody for the next game. humans: entrants for the players here, in order. level: how clever rivals are, 0 to 1. */
export function entrantsFor(S, humans, level = 0.6) {
  const g = nextGame(S), names = new Set(), call = (p) => { const [a, b = ''] = p.name.split(' '), n = names.has(a) ? b || `${a}2` : a; names.add(n); return p.me === undefined ? n : p.name; }, wit = (p) => clamp(level + (overall(p) - 76) * 0.014, 0.08, 0.97), row = (p) => ({ name: call(p), look: lookOf(p), mods: modsOf(p), skill: wit(p), card: cardOf(p) }), birds = [], seats = [], cards = [], bench = [[], []];
  [g.home, g.away].forEach((c, t) => { const L = S.clubs[c].line.map((id) => S.birds[id]), us = c === S.club ? L.filter((p) => p.me !== undefined && humans[p.me]) : [], five = [...us, ...L.filter((p) => !us.includes(p))].slice(0, 5); for (const p of five) { const h = p.me !== undefined ? humans[p.me] : null, r = h ? null : row(p); if (h) names.add(p.name); birds.push(h ? { ...h, key: h.key } : { key: p.id, human: -1, name: r.name, look: r.look, mods: r.mods, skill: r.skill }); seats.push(t); cards.push(cardOf(p)); } bench[t] = L.filter((p) => !five.includes(p)).slice(0, 5).map(row); });
  const first = birds.map((b, i) => i).sort((a, b) => (birds[b].human >= 0) - (birds[a].human >= 0) || (birds[a].human >= 0 ? birds[a].human - birds[b].human : a - b)), by = (L) => first.map((i) => L[i]); return { birds: by(birds), deal: { size: 5, secs: S.mins * 60, periods: 4, calls: 'full', control: 'team', sides: 'together', clubs: [g.home, g.away], seats: by(seats), cards: by(cards), bench } };
}
/** The box score of a match on the court, as a result for playDay. A short match is counted as a full one of 48 minutes in everybody's averages; the score stays what it was. */
export function played(S, sim) { const g = nextGame(S), k = 48 / (S.mins * 4), box = {}, all = [...sim.birds, ...sim.squad.flat()], C = [g.home, g.away]; for (const b of all) { const id = b.card?.id ?? null; if (!id) continue; const n = (v) => round((v ?? 0) * k), fgm = n(b.fgm), tpm = Math.min(fgm, n(b.tpm)), ftm = n(b.ftm); if (!sim.birds.includes(b) && !(b.energy < 1 || b.fga || b.reb || b.fouls)) continue; box[id] = [1, round(clamp((b.onFloor ?? 0) / Math.max(1, sim.played ?? 1), 0, 1) * 48), fgm * 2 + tpm + ftm, n(b.reb), n(b.ast), n(b.stl), n(b.blocks), n(b.tov), fgm, Math.max(fgm, n(b.fga)), tpm, Math.max(tpm, n(b.tpa)), ftm, Math.max(ftm, n(b.fta))]; } void C; return { score: [...sim.goals], box, scale: k, real: true }; }

// ---------- kept on disk
/** A league read back from storage, or null when it makes no sense. Anything damaged is refused rather than half used. */
export function reviveLeague(raw) { try { const S = typeof raw === 'string' ? JSON.parse(raw) : raw; if (S?.v !== 1 || !CLUBS[S.club] || !LENGTHS[S.games] || !['regular', 'playoffs', 'over', 'draft', 'resign', 'market'].includes(S.phase)) return null; for (const c of CLUB_IDS) { const T = S.clubs[c]; if (!Array.isArray(T.roster) || !T.roster.length || T.roster.some((id) => !Array.isArray(S.birds[id]?.r) || S.birds[id].r.length !== SK.length || S.birds[id].r.some((v) => !Number.isFinite(v)))) return null; T.line = T.line.filter((id) => T.roster.includes(id)); } S.free = S.free.filter((id) => S.birds[id]); return S; } catch { return null; } }

