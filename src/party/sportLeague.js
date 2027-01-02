// A league of clubs for any sport in sportKinds.js: calendar, games worked out, playoffs, trades, contracts, new birds, and the next year, for as long as you like. No screen; the screens are in sportMenu.js.
// The same league holds a season (you run a club) and a career (S.career, see sportCareer.js: you are one flamingo and the coach runs the club).
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { rivalLook, rivalName } from '../game/rivals.js';
import { SPORTS, pickBy } from './sportKinds.js';
import { parkPostOf } from './sportRotation.js';
import { bright } from './teams.js';
import { fileName } from '../game/courtFiles.js';

const round = Math.round, bell = (r) => (r.next() + r.next() + r.next()) / 1.5 - 1, sum = (L, f) => L.reduce((n, x) => n + f(x), 0);
export const CAP = 60, kind = (S) => SPORTS[S.sport], ids = (S) => Object.keys(kind(S).clubs), clubInfo = (S, c) => kind(S).clubs[c];
export const size = (K) => sum(Object.values(K.count), (n) => n), zero = (K) => Object.fromEntries(K.cols.map((k) => [k, 0]));

// ---------- birds
export const rate = (K, r, pos) => { const W = K.weigh[pos], all = sum(Object.values(W), (v) => v); return clamp(sum(Object.entries(W), ([k, w]) => (r[k] ?? 0) * w) / all, 25, 99); };
export const overall = (S, p, pos = p.pos) => round(rate(kind(S), p.r, pos));
/** What a bird is worth on the field: its skills, and the specialties a career has earned. */
export const real = (p) => { if (!p.plus) return p.r; const r = { ...p.r }; for (const [k, n] of Object.entries(p.plus)) r[k] = Math.min(99, (r[k] ?? 0) + n); return r; };
export const seen = (p) => ({ id: p.id, pos: p.pos, r: real(p) });
export const askOf = (S, p) => { const o = overall(S, p) + Math.max(0, p.pot - overall(S, p)) * 0.15; return Math.max(0.5, round(Math.exp((o - 60) * 0.075) * 9) / 10 * 1.05); };
export const worth = (S, p) => { const o = overall(S, p), v = o + Math.max(0, p.pot - o) * (p.age < 23 ? 0.55 : p.age < 26 ? 0.35 : 0.1) - Math.max(0, p.age - 30) * 1.3; return Math.max(0.5, Math.exp((v - 60) * 0.09) * 10 - Math.max(0, p.pay - askOf(S, p)) * 2); };
function hatch(S, rng, { pos, level, age }) {
  const K = kind(S), id = `p${S.next++}`, called = (S.called ??= new Set(Object.values(S.birds).map((q) => q.name))); let name; for (let i = 0; i < 60; i++) { name = rivalName(rng); if (!called.has(name)) break; } called.add(name);
  const bend = Object.keys(K.weigh[pos]), star = rng.pick(bend), r = {}; for (const k of Object.keys(K.skills)) r[k] = level + (K.lean[pos][k] ?? 0) + bell(rng) * 7 + (k === star ? 5 : 0); const off = level - rate(K, r, pos); for (const k in r) r[k] = round(clamp(r[k] + off, 20, 99));
  const p = { id, name, pos, age, r, pot: 0, hurt: 0, years: 1, pay: 0, exp: Math.max(0, age - 20), t: zero(K), car: [], face: `${S.seed}/${id}` }, o = overall(S, p); p.pot = round(clamp(o + (age < 28 ? (28 - age) * 1.6 * rng.range(0.1, 1.35) : 0), o, 99)); return (S.birds[id] = p);
}
export const lookOf = (p) => (p.wear ? { ...p.wear, gear: {} } : { ...rivalLook(makeRng(`look/${p.face}`), 3), gear: {} });

// ---------- line-ups
const fit = (S, id) => !S.birds[id].away && !(S.birds[id].hurt > 0);
/** The best eleven, or nine: every slot gets the best healthy bird of its place, and when there is none, whoever manages best. */
export function tidy(S, c) {
  const K = kind(S), T = S.clubs[c], left = T.roster.filter((id) => fit(S, id)), line = K.slots.map(() => null), own = left.filter((id) => S.birds[id].me !== undefined); if (left.length < K.slots.length) for (const id of T.roster) if (!left.includes(id) && !S.birds[id].away) left.push(id);
  const put = (i, id) => { line[i] = id; left.splice(left.indexOf(id), 1); }; for (const id of own) { const p = S.birds[id], i = K.slots.findIndex((q, n) => q === p.pos && !line[n]); if (i >= 0) put(i, id); }
  K.slots.forEach((q, i) => { if (line[i]) return; const best = left.filter((id) => S.birds[id].pos === q).sort((a, b) => overall(S, S.birds[b]) - overall(S, S.birds[a]) || (a < b ? -1 : 1))[0]; if (best) put(i, best); });
  K.slots.forEach((q, i) => { if (line[i] || !left.length) return; put(i, [...left].sort((a, b) => overall(S, S.birds[b], q) - overall(S, S.birds[a], q) || (a < b ? -1 : 1))[0]); }); T.line = line.filter(Boolean); if (T.line.length < K.slots.length) fill(S, c);
}
/** The line-up you chose yourself, with the holes mended. */
function mend(S, c) { const K = kind(S), T = S.clubs[c], ok = T.line.map((id) => (T.roster.includes(id) && fit(S, id) ? id : null)); if (ok.length !== K.slots.length) return tidy(S, c); ok.forEach((id, i) => { if (id) return; const left = T.roster.filter((q) => fit(S, q) && !ok.includes(q)).sort((a, b) => overall(S, S.birds[b], K.slots[i]) - overall(S, S.birds[a], K.slots[i]))[0]; ok[i] = left ?? null; }); if (ok.includes(null)) return tidy(S, c); T.line = ok; }
export const settle = (S, c = S.club) => (c === S.club && !S.clubs[c].auto && !S.career ? mend : tidy)(S, c);
export function swapLine(S, a, b) { const T = S.clubs[S.club], i = T.line.indexOf(a), j = T.line.indexOf(b); if (i < 0 && j < 0) return false; if (i >= 0) T.line[i] = b; if (j >= 0) T.line[j] = a; if (new Set(T.line).size !== T.line.length) return false; T.auto = false; return true; }
/** The arm for that game of the season: four starters take turns, the fifth finishes. */
const starter = (S, c, n) => { const K = kind(S); if (!K.count.P) return null; const arms = S.clubs[c].roster.filter((id) => S.birds[id].pos === 'P' && fit(S, id)).sort((a, b) => overall(S, S.birds[b]) - overall(S, S.birds[a]) || (a < b ? -1 : 1)); return { start: arms[n % Math.min(4, Math.max(1, arms.length))] ?? null, pen: arms.length > 1 ? arms.at(-1) : null }; };
/** The line-up as it stands. In summer, when somebody in it has left, the best of who is still here. */
const standing = (S, c) => { const T = S.clubs[c]; if (T.line.every((id) => T.roster.includes(id))) return T.line; const left = [...T.roster]; return kind(S).slots.map((q) => { const best = left.sort((a, b) => overall(S, S.birds[b], q) - overall(S, S.birds[a], q) || (a < b ? -1 : 1)).shift(); return best; }).filter(Boolean); };
/** Who plays the next game, by slot, and who warms up. */
export function lineNow(S, c) { const T = S.clubs[c], line = [...standing(S, c)], a = starter(S, c, T.w + T.l + (T.d ?? 0) + (S.out?.round ?? 0)); if (a?.start && (c !== S.club || T.auto || S.career)) { const i = line.indexOf(a.start); if (i > 0) line[i] = line[0]; line[0] = a.start; const hero = S.career && c === S.club ? S.birds.h0 : null; if (hero?.pos === 'P') line[0] = hero.id; } return { line: line.map((id) => S.birds[id]), pen: a?.pen && !line.includes(a.pen) ? S.birds[a.pen] : null, bench: T.roster.filter((id) => !line.includes(id) && fit(S, id)).map((id) => S.birds[id]) }; }
export const strength = (S, c) => { const L = standing(S, c).map((id) => S.birds[id]), w = (p) => (p.pos === 'QB' || p.pos === 'P' ? 2 : 1); return round(sum(L, (p) => overall(S, p) * w(p)) / Math.max(1, sum(L, w))); };
export const payroll = (S, c) => round(sum(S.clubs[c].roster, (id) => S.birds[id].pay) * 10) / 10, clubOf = (S, id) => ids(S).find((c) => S.clubs[c].roster.includes(id));
const count = (S, L) => { const n = {}; for (const id of L) { const p = S.birds[id]; if (p.me === undefined) n[p.pos] = (n[p.pos] ?? 0) + 1; } return n; };
/** Nobody plays with holes in the roster: the best free bird of a missing place comes for little money, or somebody new. */
function fill(S, c) { const K = kind(S), T = S.clubs[c], rng = makeRng(`${S.seed}/${S.year}/${S.day}/fill/${c}`), n = count(S, T.roster); let got = false; for (const [q, want] of Object.entries(K.count)) for (let i = n[q] ?? 0; i < want; i++) { const id = S.free.filter((f) => S.birds[f].pos === q).sort((a, b) => overall(S, S.birds[b]) - overall(S, S.birds[a]))[0], p = id ? S.birds[id] : hatch(S, rng, { pos: q, level: rng.range(54, 62), age: rng.int(19, 24) }); S.free = S.free.filter((f) => f !== p.id); p.pay = 0.5; p.years = 1; T.roster.push(p.id); got = true; } if (got) tidy(S, c); return got; }

// ---------- a new league
/** o: { sport, seed, club, games, clock, injuries } */
export function newLeague(o) {
  const K = SPORTS[o.sport], S = { v: 1, sport: o.sport, seed: `${o.seed}`, year: 1, phase: 'regular', day: 0, games: K.long[o.games] ? +o.games : K.start, clock: o.clock ?? K.clock0, level: o.level ?? 1, injuries: o.injuries !== false, club: K.clubs[o.club] ? o.club : Object.keys(K.clubs)[0], clubs: {}, birds: {}, free: [], news: [], log: [], next: 1, past: [], out: null }, rng = makeRng(`${o.seed}/${o.sport}`);
  const mood = shuffle(Object.keys(K.clubs).map((_, i, L) => 5.5 - (11 * i) / (L.length - 1)), rng);
  Object.keys(K.clubs).forEach((c, i) => { S.clubs[c] = { roster: [], line: [], w: 0, l: 0, d: 0, pf: 0, pa: 0, run: 0, auto: true, focus: 'all' }; for (const [pos, n] of Object.entries(K.count)) for (let j = 0; j < n; j++) { const first = j < K.slots.filter((q) => q === pos).length || (pos === 'P' && j < 4), p = hatch(S, rng, { pos, level: clamp((first ? 75 : 66) + mood[i] * 0.75 + bell(rng) * 9, 48, 95), age: rng.int(19, 34) }); p.pay = askOf(S, p); p.years = rng.int(1, 4); S.clubs[c].roster.push(p.id); } });
  for (let i = 0; i < size(K) * 2; i++) { const p = hatch(S, rng, { pos: rng.pick(Object.keys(K.count)), level: rng.range(56, 70), age: rng.int(21, 33) }); p.years = 0; S.free.push(p.id); } for (const c of ids(S)) { squeeze(S, c); tidy(S, c); } delete S.called; return S;
}
const shuffle = (L, rng) => { for (let i = L.length - 1; i > 0; i--) { const j = rng.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } return L; };
/** A club over the cap at the start pays everybody a little less. */
function squeeze(S, c) { const n = payroll(S, c); if (n > CAP - 2) for (const id of S.clubs[c].roster) { const p = S.birds[id]; p.pay = Math.max(0.5, round((p.pay * (CAP - 2) / n) * 10) / 10); } }
export const say = (S, text) => { S.news.unshift({ y: S.year, d: S.day, text }); S.news.length = Math.min(S.news.length, 50); };

// ---------- the calendar: worked out from the seed, never stored
const books = new WeakMap(), circle = (L) => { const n = L.length; return Array.from({ length: n - 1 }, (_, d) => Array.from({ length: n / 2 }, (_, i) => { const a = i === 0 ? L[n - 1] : L[(d + i) % (n - 1)], b = L[(d + n - 1 - i) % (n - 1)]; return (d + i) % 2 ? [a, b] : [b, a]; })); };
export function calendar(S) {
  const key = `${S.seed}/${S.year}/${S.games}`, had = books.get(S); if (had?.key === key) return had.days; const K = kind(S), rng = makeRng(`${key}/days`), all = shuffle(ids(S), rng); let days = [];
  if (K.id === 'floot') { const G = Object.keys(K.groups).map((g) => all.filter((c) => K.clubs[c].group === g)), rounds = G.map(circle); for (let d = 0; d < 7; d++) days.push(rounds.flatMap((r) => r[d])); const away = []; for (let d = 0; d < S.games - 7; d++) { const pairs = [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]][d % 3], day = []; for (const [a, b] of pairs) for (let i = 0; i < 8; i++) { const x = G[a][i], y = G[b][(i + d * 3 + 1) % 8]; day.push(i % 2 ? [x, y] : [y, x]); } away.push(day); } days = [...away.slice(0, 3), ...days, ...away.slice(3)]; }
  else for (let n = 0; days.length < S.games; n++) { const R = circle(n ? shuffle([...all], rng) : all); for (const r of R) if (days.length < S.games) days.push(n % 2 ? r.map(([a, b]) => [b, a]) : r); } books.set(S, { key, days }); return days;
}
/** Three for a win and one for a draw, where draws are part of the game. */
export const points = (T) => T.w * 3 + (T.d ?? 0);
export const order = (S, L) => [...L].sort((a, b) => { const A = S.clubs[a], B = S.clubs[b], w = (T) => (kind(S).draws ? points(T) / 3 : T.w + (T.d ?? 0) / 2) / Math.max(1, T.w + T.l + (T.d ?? 0)); return w(B) - w(A) || (B.pf - B.pa) - (A.pf - A.pa) || (a < b ? -1 : 1); });
export const table = (S, group = null) => order(S, ids(S).filter((c) => !group || clubInfo(S, c).group === group)), place = (S, c = S.club) => table(S, clubInfo(S, c).group).indexOf(c) + 1;
export const record = (S, c) => { const T = S.clubs[c]; return kind(S).draws ? `${T.w}-${T.d ?? 0}-${T.l}` : `${T.w}-${T.l}${T.d ? `-${T.d}` : ''}`; };
export const ord = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
/** The next game of S.club: { home, away, foe, at: 0 home, 1 away, neutral }, or null. */
export function nextGame(S, c = S.club) { const L = S.phase === 'regular' ? calendar(S)[S.day] ?? [] : S.phase === 'playoffs' ? S.out.live.filter((q) => !q.won).map((q) => venue(S, q)) : [], g = L.find((q) => q.includes(c)); return g ? { home: g[0], away: g[1], foe: g[0] === c ? g[1] : g[0], at: g[0] === c ? 0 : 1, neutral: S.phase === 'playoffs' && kind(S).best === 1 && S.out.round === 2 } : null; }

// ---------- playing
export const simulate = (S, home, away, key) => { const K = kind(S), rng = makeRng(`${S.seed}/${S.year}/${key}/${home}/${away}`), N = [lineNow(S, home), lineNow(S, away)]; return K.sim(N.map((q) => q.line.map(seen)), rng, { pens: N.map((q) => (q.pen ? seen(q.pen) : null)), neutral: S.phase === 'playoffs' && K.best === 1 && S.out?.round === 2, ...(K.draws ? { knock: S.phase === 'playoffs' } : {}) }); };
/** Who won: 0 home, 1 away, -1 nobody. Penalties count when the score is level. */
export const wonBy = (r) => { const d = r.score[0] - r.score[1] || (r.pens ? r.pens[0] - r.pens[1] : 0); return d > 0 ? 0 : d < 0 ? 1 : -1; };
/** The same for a line of the log: 1 won, -1 lost, 0 a draw. */
export const came = (g) => Math.sign(g.us - g.them || (g.pk ? g.pk[0] - g.pk[1] : 0)), scoreOf = (g) => `${g.us}-${g.them}${g.pk ? `, ${g.pk[0]}-${g.pk[1]} on penalties` : ''}`;
/** Books one result: { score: [home, away], box }. */
function enter(S, home, away, r, post) {
  const w = wonBy(r); [home, away].forEach((c, t) => { const T = S.clubs[c]; if (!post) { T.pf += r.score[t]; T.pa += r.score[1 - t]; if (w < 0) T.d++; else if (w === t) T.w++; else T.l++; } T.run = w < 0 ? 0 : w === t ? Math.max(1, T.run + 1) : Math.min(-1, T.run - 1); });
  for (const [id, q] of Object.entries(r.box)) { const p = S.birds[id]; if (!p) continue; const t = post ? (p.po ??= zero(kind(S))) : p.t; for (const k in q) if (k in t) t[k] += q[k]; }
  if ([home, away].includes(S.club)) { const t = home === S.club ? 0 : 1, pk = r.pens ? { pk: [r.pens[t], r.pens[1 - t]] } : {}; S.log.unshift({ y: S.year, d: S.day, foe: t ? home : away, us: r.score[t], them: r.score[1 - t], home: !t, ...pk, ...(post ? { post: S.out.round } : {}), ...(r.real ? { real: 1 } : {}) }); S.log.length = Math.min(S.log.length, 170); S.last = { box: r.box, us: r.score[t], them: r.score[1 - t], foe: t ? home : away, real: !!r.real, k: r.k ?? 1, post: !!post, ...pk }; }
}
/** One day for everybody. real: what came of S.club's game when it was played on the field. */
export function playDay(S, real = null) {
  if (S.phase !== 'regular' && S.phase !== 'playoffs') return false; for (const c of ids(S)) settle(S, c); const post = S.phase === 'playoffs', L = post ? S.out.live.filter((q) => !q.won).map((q) => [...venue(S, q), q]) : calendar(S)[S.day], done = [];
  for (const [h, a, q] of L) { const r = real && [h, a].includes(S.club) ? { ...real, real: 1 } : simulate(S, h, a, post ? `po${S.out.round}/${q.wa + q.wb}` : S.day); done.push([h, a, r, q]); } for (const [h, a, r, q] of done) { enter(S, h, a, r, post); if (q) { const w = wonBy(r) === 1 ? a : h; if (w === q.a) q.wa++; else q.wb++; } }
  night(S, done); if (post) { const need = Math.ceil(S.out.best / 2); for (const q of S.out.live) if (!q.won && (q.wa >= need || q.wb >= need)) q.won = q.wa >= need ? q.a : q.b; if (S.out.live.every((q) => q.won)) onward(S); S.day++; } else if (++S.day >= calendar(S).length) knockout(S); for (const c of ids(S)) settle(S, c); S.after?.(S); return true;
}
/** Bruises heal, others arrive, everybody learns, and other clubs do business. */
function night(S, done) {
  const rng = makeRng(`${S.seed}/${S.year}/${S.phase}/${S.day}/night`), K = kind(S), heavy = K.heavy ?? (K.id === 'floot' ? 0.012 : 0.0016); for (const p of Object.values(S.birds)) if (p.hurt > 0) p.hurt--;
  if (S.injuries) for (const [h, a] of done) for (const c of [h, a]) for (const id of S.clubs[c].line) { const p = S.birds[id]; if (p.me === undefined && rng.chance(heavy)) { p.hurt = K.id === 'park' ? rng.int(3, 20) : rng.int(1, 4); if (c === S.club) say(S, `${p.name} is hurt and misses ${p.hurt} game${p.hurt > 1 ? 's' : ''}.`); } }
  const step = Math.max(1, round(S.games / 8)); if (S.phase === 'regular' && S.day % step === step - 1) for (const c of ids(S)) { const G = K.groupsOf[S.clubs[c].focus]?.[1]; for (const id of S.clubs[c].roster) { const p = S.birds[id]; if (p.me !== undefined) continue; const o = overall(S, p); if (o < p.pot && rng.chance(clamp((30 - p.age) * 0.07, 0.05, 0.7))) { const keys = Object.keys(K.weigh[p.pos]), k = G && rng.chance(0.7) ? rng.pick(G) : rng.pick(keys); p.r[k] = Math.min(99, p.r[k] + rng.int(1, 2)); } } }
  if (canTrade(S) && rng.chance((ids(S).length * 0.35) / S.games)) barter(S, rng);
}
function barter(S, rng) { const L = ids(S).filter((c) => c !== S.club), a = rng.pick(L), b = rng.pick(L.filter((c) => c !== a)), pick = (c) => S.clubs[c].roster.map((id) => S.birds[id]).filter((p) => p.me === undefined && !p.hurt), x = rng.pick(pick(a)), y = pick(b).filter((p) => p.pos === x.pos && Math.abs(worth(S, p) - worth(S, x)) < 6 && Math.abs(p.pay - x.pay) < 2)[0]; if (!y || Math.abs(x.age - y.age) < 2) return; move(S, a, b, [x.id], [y.id]); if (overall(S, x) > 76 || overall(S, y) > 76) say(S, `Trade: ${x.name} (${overall(S, x)}) to the ${clubInfo(S, b).nick}, ${y.name} (${overall(S, y)}) to the ${clubInfo(S, a).nick}.`); }
export const move = (S, a, b, give, get) => { const A = S.clubs[a], B = S.clubs[b]; A.roster = [...A.roster.filter((id) => !give.includes(id)), ...get]; B.roster = [...B.roster.filter((id) => !get.includes(id)), ...give]; tidy(S, a); tidy(S, b); };

// ---------- the playoffs: eight clubs, three rounds
export const ROUNDS = ['Quarterfinals', 'Semifinals', 'Final'];
/** Who would be in it today. Best first: the winners of the groups, then the best of the rest. Baseball fills each half of the bracket from one league. */
export function seeds(S) { const K = kind(S), G = Object.keys(K.groups), wins = G.map((g) => table(S, g)[0]); if (!K.halves) { const rest = table(S).filter((c) => !wins.includes(c)).slice(0, 8 - wins.length); return [...order(S, wins), ...rest]; } const half = (h) => { const W = order(S, wins.filter((c) => clubInfo(S, c).group[0] === h)); return [...W, table(S).find((c) => clubInfo(S, c).group[0] === h && !W.includes(c))]; }, [A, B] = Object.keys(K.halves).map(half); return [A[0], B[0], B[1], A[1], A[2], B[2], B[3], A[3]]; }
const tie = (a, b) => ({ a, b, wa: 0, wb: 0, won: null }), venue = (S, q) => { const n = q.wa + q.wb, L = S.out.best === 7 ? [1, 1, 0, 0, 0, 1, 1] : S.out.best === 5 ? [1, 1, 0, 0, 1] : [1, 0, 1]; return S.out.best === 1 || L[n] ? [q.a, q.b] : [q.b, q.a]; };
function knockout(S) { const K = kind(S); S.prize = awards(S); const T = seeds(S); S.phase = 'playoffs'; S.out = { round: 0, best: typeof K.best === 'number' ? K.best : K.best[S.games], seeds: T, live: [tie(T[0], T[7]), tie(T[3], T[4]), tie(T[1], T[6]), tie(T[2], T[5])], all: [] }; say(S, T.includes(S.club) ? `The regular season is over. Your ${K.one} is in the playoffs, seeded ${ord(T.indexOf(S.club) + 1)}.` : `The regular season is over. Your ${K.one} misses the playoffs.`); }
function onward(S) { const O = S.out; O.all.push(O.live); if (O.live.length === 1) return crown(S, O.live[0].won); const W = O.live.map((q) => q.won), up = (a, b) => (O.seeds.indexOf(a) < O.seeds.indexOf(b) ? tie(a, b) : tie(b, a)); O.live = W.length === 4 ? [up(W[0], W[1]), up(W[2], W[3])] : [up(W[0], W[1])]; O.round++; }
function crown(S, c) { S.phase = 'over'; S.out.champ = c; S.out.live = []; const best = S.clubs[c].roster.map((id) => S.birds[id]).filter((p) => p.po?.g).sort((a, b) => kind(S).worth(b.po) - kind(S).worth(a.po))[0]; if (best) S.prize.finals = best.id; say(S, `The ${clubInfo(S, c).name} are the champions!`); S.past.unshift({ y: S.year, champ: c, club: S.club, rec: record(S, S.club), best: { ...Object.fromEntries(Object.entries(S.prize).map(([k, id]) => [k, S.birds[id]?.name ?? ''])) } }); S.past.length = Math.min(S.past.length, 40); }
/** How far a club got: 0 not in it, 1 quarterfinals, 2 semifinals, 3 final, 4 champions. */
export const reached = (S, c = S.club) => { const O = S.out; if (!O?.seeds?.includes(c)) return 0; if (O.champ === c) return 4; return [...O.all, O.live].filter((R) => R.some((q) => [q.a, q.b].includes(c))).length; };
function awards(S) { const K = kind(S), all = Object.values(S.birds).filter((p) => p.t.g), top = (L, f) => [...L].sort((a, b) => f(b) - f(a) || (a.id < b.id ? -1 : 1))[0]?.id, value = (p) => K.worth(p.t) / K.par[p.pos] ** (p.pos === 'OL' ? 1.5 : 0.72); return { mvp: top(all, value), guard: top(all, (p) => K.guard(p.t)), young: top(all.filter((p) => !p.exp), value) }; }
/** The best in something: [{ p, c, v, text }]. */
export function leaders(S, k, n = 8) { const [, f, least, show] = kind(S).boards[k], g = Math.max(1, S.phase === 'regular' ? S.day : S.games), home = new Map(ids(S).flatMap((c) => S.clubs[c].roster.map((id) => [id, c]))); return Object.values(S.birds).filter((p) => home.has(p.id) && p.t.g && (!least || least(p.t, g))).map((p) => ({ p, c: home.get(p.id), v: f(p.t) })).filter((q) => q.v || least).sort((a, b) => b.v - a.v).slice(0, n).map((q) => ({ ...q, text: show ? show(q.v) : `${q.v}` })); }

// ---------- trades and free agents
export const deadline = (S) => Math.floor(S.games * 0.66), canTrade = (S) => (S.phase === 'regular' && S.day <= deadline(S)) || S.phase === 'market';
/** Would the other side say yes? Returns { ok, why }. */
export function weigh(S, foe, give, get) {
  const K = kind(S), N = (id) => S.birds[id]; if (!give.length || !get.length) return { ok: false, why: 'Somebody has to go each way.' }; if (!canTrade(S)) return { ok: false, why: 'The trade deadline has passed.' }; if ([...give, ...get].some((id) => N(id).me !== undefined)) return { ok: false, why: 'Players stay where they are.' };
  const after = (c, out, inn) => { const L = [...S.clubs[c].roster.filter((id) => !out.includes(id)), ...inn], n = count(S, L); return { pay: sum(L, (id) => N(id).pay), short: Object.entries(K.count).find(([q, w]) => (n[q] ?? 0) < Math.max(1, w - 1)), many: L.filter((id) => N(id).me === undefined).length > size(K) + 2 }; }, A = after(S.club, give, get), B = after(foe, get, give), nick = clubInfo(S, foe).nick;
  if (A.pay > CAP && A.pay > payroll(S, S.club)) return { ok: false, why: `That takes you over the limit of ${CAP} million.` }; if (A.short) return { ok: false, why: `You would be short of a ${K.pos[A.short[0]].toLowerCase()}.` }; if (A.many) return { ok: false, why: 'Your roster would be too big.' }; if (B.pay > CAP + 2 && B.pay > payroll(S, foe)) return { ok: false, why: `The ${nick} cannot pay for that.` }; if (B.short || B.many) return { ok: false, why: `The ${nick} cannot fill their places after that.` };
  const v = (L) => sum(L.map((id) => worth(S, N(id))).sort((a, b) => b - a), (x) => x), g = v(give) * (give.length > get.length ? 0.9 : 1), t = v(get) * 1.05; return g >= t ? { ok: true, why: g > t * 1.35 ? `The ${nick} cannot believe their luck.` : `The ${nick} would do that.` } : { ok: false, why: g > t * 0.8 ? `Close. The ${nick} want a little more.` : `The ${nick} laugh and hang up.` };
}
export function trade(S, foe, give, get) { const q = weigh(S, foe, give, get); if (!q.ok) return q; move(S, S.club, foe, give, get); settle(S); say(S, `Trade with the ${clubInfo(S, foe).nick}: ${get.map((id) => S.birds[id].name).join(', ')} for ${give.map((id) => S.birds[id].name).join(', ')}.`); return q; }
/** Deals others accept today, for one of yours. */
export function offersFor(S, id, most = 10) { const mine = S.birds[id], out = []; for (const c of ids(S)) if (c !== S.club) for (const q of S.clubs[c].roster) { const p = S.birds[q]; if (p.me === undefined && p.pos === mine.pos && weigh(S, c, [id], [q]).ok) out.push({ c, p, v: overall(S, p) + Math.max(0, p.pot - overall(S, p)) * 0.3 }); } return out.sort((a, b) => b.v - a.v).slice(0, most); }
export function signWhy(S, id) { const p = S.birds[id], T = S.clubs[S.club]; return ['playoffs', 'over', 'draft'].includes(S.phase) ? 'Not now' : T.roster.filter((q) => S.birds[q].me === undefined).length >= size(kind(S)) + 2 ? 'Your roster is full. Let somebody go first' : payroll(S, S.club) + askOf(S, p) > CAP ? 'No room under the limit' : ''; }
export function signFree(S, id) { if (!S.free.includes(id) || signWhy(S, id)) return false; const p = S.birds[id]; p.pay = askOf(S, p); p.years = 1; S.free = S.free.filter((q) => q !== id); S.clubs[S.club].roster.push(id); settle(S); return true; }
export function cut(S, id) { const T = S.clubs[S.club], p = S.birds[id], n = count(S, T.roster); if (!T.roster.includes(id) || p.me !== undefined || n[p.pos] <= Math.max(1, kind(S).slots.filter((q) => q === p.pos).length) || (p.pos === 'P' && n.P <= 4)) return false; T.roster = T.roster.filter((q) => q !== id); S.free.push(id); p.years = 0; settle(S); return true; }

// ---------- between two seasons
/** Everybody a year older; the ones who stop, stop. Then the new birds come up, the weakest club choosing first. */
export function toDraft(S) {
  if (S.phase !== 'over') return false; const K = kind(S), rng = makeRng(`${S.seed}/${S.year}/summer`); S.gone = [];
  for (const p of Object.values(S.birds)) { if (p.t.g) { p.car.push([S.year, clubOf(S, p.id) ?? '', Object.fromEntries(Object.entries(p.t).filter((q) => q[1]))]); if (p.car.length > 12) p.car.shift(); } p.t = zero(K); delete p.po; p.hurt = 0; p.age++; p.exp++; if (p.me !== undefined) continue; const o = overall(S, p), keys = Object.keys(K.weigh[p.pos]); if (o < p.pot) { const n = clamp((28 - p.age) * 0.4, 0, 2.8) * rng.range(0.3, 1.5); for (const k of keys) p.r[k] = round(clamp(p.r[k] + n + bell(rng), 20, 99)); } if (p.age > 31) for (const k of keys) p.r[k] = round(clamp(p.r[k] - (p.age - 31) * rng.range(0.1, 0.7) * (['speed', 'power', 'stuff', 'moves', 'stay'].includes(k) ? 1.4 : 0.7), 20, 99)); p.pot = Math.max(overall(S, p), p.pot - (p.age > 27 ? 1 : 0)); }
  for (const p of Object.values(S.birds)) { if (p.me !== undefined) continue; const c = clubOf(S, p.id), o = overall(S, p); if (p.age > 38 || (p.age > 33 && rng.chance((p.age - 33) * 0.13)) || (!c && (o < 58 || rng.chance(0.4)))) { if (c === S.club) S.gone.push(p.name); if (c) S.clubs[c].roster = S.clubs[c].roster.filter((q) => q !== p.id); S.free = S.free.filter((q) => q !== p.id); if (p.id !== S.career?.rival) delete S.birds[p.id]; } }
  const weak = [...table(S)].reverse(), n = K.id === 'floot' ? 3 : 2; S.draft = { order: Array.from({ length: n }, () => weak).flat(), at: 0, took: [], pool: Array.from({ length: weak.length * n + 24 }, (_, i) => hatch(S, rng, { pos: pickBy(rng, Object.keys(K.count), (q) => K.count[q]), level: clamp(73 - Math.sqrt(i) * 1.6 + bell(rng) * 4, 46, 82), age: rng.int(18, 22) }).id) }; for (const id of S.draft.pool) S.birds[id].exp = 0; S.draft.pool.sort((a, b) => hope(S, b) - hope(S, a)); delete S.called; S.phase = 'draft'; autoPicks(S); return true;
}
const hope = (S, id) => { const p = S.birds[id], o = overall(S, p); return o + (p.pot - o) * 0.55; };
export const onClock = (S) => (S.phase === 'draft' ? S.draft.order[S.draft.at] : null);
const wish = (S, c) => { const K = kind(S), n = count(S, S.clubs[c].roster); return [...S.draft.pool].slice(0, 9).map((id) => [id, hope(S, id) - ((n[S.birds[id].pos] ?? 0) / K.count[S.birds[id].pos]) * 5]).sort((a, b) => b[1] - a[1])[0][0]; };
function take(S, id) { const D = S.draft, c = D.order[D.at], p = S.birds[id]; D.pool = D.pool.filter((q) => q !== id); D.took.push([D.at + 1, c, id]); p.pay = Math.min(askOf(S, p), 3); p.years = 3; S.clubs[c].roster.push(id); D.at++; if (D.at >= D.order.length) toMarket(S); }
function autoPicks(S, all = false) { while (S.phase === 'draft' && (all || S.career || onClock(S) !== S.club)) take(S, wish(S, onClock(S))); }
export function draftPick(S, id) { if (onClock(S) !== S.club || !S.draft.pool.includes(id)) return false; take(S, id); autoPicks(S); return true; }
export const scoutPicks = (S) => { autoPicks(S, true); };
/** Contracts run out. The other clubs keep who is worth it; yours wait for your word. */
function toMarket(S) { const rng = makeRng(`${S.seed}/${S.year}/deals`); S.free.push(...S.draft.pool); S.phase = 'market'; S.ending = []; for (const c of ids(S)) for (const id of [...S.clubs[c].roster]) { const p = S.birds[id]; if (p.me !== undefined || --p.years > 0) continue; if (c === S.club && !S.career) { S.ending.push(id); continue; } const o = overall(S, p); if (o > 66 || rng.chance(0.4)) { p.years = rng.int(1, 4); p.pay = askOf(S, p); } else letGo(S, c, id); } for (const c of ids(S)) if (c !== S.club || S.career) trim(S, c); }
const letGo = (S, c, id) => { S.clubs[c].roster = S.clubs[c].roster.filter((q) => q !== id); S.free.push(id); S.birds[id].years = 0; };
export function keepBird(S, id, years = 3) { if (!S.ending?.includes(id)) return false; const p = S.birds[id], pay = askOf(S, p); if (payroll(S, S.club) - p.pay + pay > CAP && pay > p.pay) return false; p.pay = pay; p.years = years; S.ending = S.ending.filter((q) => q !== id); return true; }
export function dropBird(S, id) { if (!S.ending?.includes(id)) return false; S.ending = S.ending.filter((q) => q !== id); letGo(S, S.club, id); return true; }
/** Too many, or too dear: the least useful go, but never the last one of a place. */
function trim(S, c) { const K = kind(S), T = S.clubs[c]; for (let i = 0; i < 40; i++) { const n = count(S, T.roster), L = T.roster.map((id) => S.birds[id]).filter((p) => p.me === undefined), big = L.length > size(K), dear = payroll(S, c) > CAP; if (!big && !dear) break; const pool = L.filter((p) => n[p.pos] > K.count[p.pos]); if (!pool.length && !dear) break; const go = (pool.length ? pool : L).sort((a, b) => (dear && !big ? b.pay / worth(S, b) - a.pay / worth(S, a) : worth(S, a) - worth(S, b)))[0]; letGo(S, c, go.id); } }
export function newYear(S) {
  if (S.phase !== 'market') return false; for (const id of [...(S.ending ?? [])]) dropBird(S, id); const rng = makeRng(`${S.seed}/${S.year}/market`); for (const c of shuffle(ids(S), rng)) { if (c === S.club && !S.career) { trim(S, c); fill(S, c); continue; } trim(S, c); const n = count(S, S.clubs[c].roster); for (const [q, want] of Object.entries(kind(S).count)) while ((n[q] ?? 0) < want) { const room = CAP - payroll(S, c), id = S.free.filter((f) => S.birds[f].pos === q && askOf(S, S.birds[f]) <= Math.max(0.6, room - 1)).sort((a, b) => overall(S, S.birds[b]) - overall(S, S.birds[a]))[0]; if (!id) break; const p = S.birds[id]; p.pay = askOf(S, p); p.years = rng.int(1, 3); S.free = S.free.filter((f) => f !== id); S.clubs[c].roster.push(id); n[q] = (n[q] ?? 0) + 1; } fill(S, c); }
  S.free.sort((a, b) => overall(S, S.birds[b]) - overall(S, S.birds[a])); for (const id of S.free.splice(size(kind(S)) * 3)) if (id !== S.career?.rival) delete S.birds[id]; Object.assign(S, { year: S.year + 1, day: 0, phase: 'regular', out: null, prize: null, draft: null, ending: null, log: [], last: null }); delete S.called; for (const c of ids(S)) { Object.assign(S.clubs[c], { w: 0, l: 0, d: 0, pf: 0, pa: 0, run: 0 }); settle(S, c); } say(S, `Year ${S.year} begins.`); return true;
}
/** Work games out. to: 'one', 'week', 'season' (up to the playoffs), 'end' (until there is a champion). */
export function skip(S, to = 'one') { const start = S.day, p0 = S.phase, stop = { one: () => true, week: () => S.day - start >= (kind(S).week ?? (kind(S).id === 'floot' ? 3 : 7)), season: () => S.phase !== 'regular', end: () => S.phase === 'over' }[to]; if (!stop) return; for (let i = 0; i < 400 && ['regular', 'playoffs'].includes(S.phase); i++) { playDay(S); if (stop() || (S.phase !== p0 && to !== 'end')) break; } }

// ---------- people, and the way onto the field
/** How strong a flamingo is in a season, from the number of upgrades in its garage. */
export const levelFor = (n) => clamp(72 + n * 0.33, 72, 92);
/** Every flamingo at this computer is on the roster of S.club, known by its name. ps: [{ name, level }]. */
export function seatHumans(S, ps) {
  const K = kind(S); if (S.career) { const p = S.birds.h0; if (p) { p.me = 0; p.away = false; } for (const c of ids(S)) if (S.clubs[c].roster.includes('h0')) tidy(S, c); return; } const T = S.clubs[S.club], H = Object.values(S.birds).filter((p) => p.me !== undefined); for (const p of H) { p.away = true; p.me = 99; }
  ps.slice(0, 8).forEach((h, i) => { let p = H.find((q) => q.name === h.name && q.me === 99); if (!p) { let n = 0; while (S.birds[`h${n}`]) n++; const used = H.map((q) => q.pos), pos = K.hero.find((q) => !used.includes(q)) ?? K.hero[i % K.hero.length]; p = S.birds[`h${n}`] = { id: `h${n}`, name: h.name, pos, age: 21, r: {}, pot: 99, hurt: 0, years: 99, pay: 0, exp: 0, t: zero(K), car: [] }; H.push(p); } const level = clamp(h.level ?? 76, 60, 95), r = {}; for (const k of Object.keys(K.skills)) r[k] = level + (K.lean[p.pos][k] ?? 0) * 0.6; const off = level - rate(K, r, p.pos); for (const k in r) r[k] = round(clamp(r[k] + off, 25, 99)); Object.assign(p, { me: i, away: false, r }); if (!T.roster.includes(p.id)) { for (const c of ids(S)) S.clubs[c].roster = S.clubs[c].roster.filter((q) => q !== p.id); T.roster.push(p.id); } }); T.auto = true; tidy(S, S.club);
}
export function myPlace(S, id, pos) { const p = S.birds[id]; if (p?.me === undefined || S.career || !kind(S).hero.includes(pos)) return false; p.pos = pos; return true; }
/** The sides screen of the next game (sides.js). */
export function sidesOf(S, humans, kept = () => null) { const g = nextGame(S), C = [g.home, g.away], mine = g.at, stand = (i) => C.map((c, t) => { const L = lineNow(S, c).line; return (t === mine ? L.find((p) => p.me === i) : null)?.name ?? L[0].name; }); return { clubs: C.map((c) => ({ name: clubInfo(S, c).name, color: clubInfo(S, c).color, sub: `${record(S, c)}, strength ${strength(S, c)}` })), folk: humans.map((h, i) => ({ name: h.name, key: h.key, seat: i, owner: h.owner, side: S.career && !i ? mine : [0, 1].includes(kept(i)?.side) ? kept(i).side : mine, lock: S.career && !i ? S.career.own : !!kept(i)?.lock, ready: false, ...(S.career && !i ? { fixed: true, stay: true } : {}), birds: stand(i) })), max: 8, idle: humans.length > 1, both: false }; }
/** Colours two clubs can be told apart by: the visitors change when they look too much alike. */
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), gap = (a, b) => { const p = rgb(a), q = rgb(b); return Math.hypot((p[0] - q[0]) * 0.55, (p[1] - q[1]) * 0.8, (p[2] - q[2]) * 0.45); };
export const shirts = (a, b) => [a, gap(a, b) > 70 ? b : ['#f2c230', '#2f6fe0', '#e8e4da'].sort((x, y) => gap(a, y) - gap(a, x))[0]];
/** Both line-ups as birds for PartySim, and what the game has to know. humans: entrants, picks: [{ side }] for each of them, level: how clever the computers are. */
export function fieldOf(S, humans, level = 0.6, picks = null) {
  const K = kind(S), g = nextGame(S), C = [g.home, g.away], N = C.map((c) => lineNow(S, c)), wear = (c) => (K.id === 'pitch' ? offGrass : (h) => h)(bright(clubInfo(S, c).color)), colors = shirts(wear(C[0]), wear(C[1])), names = new Set(humans.map((h) => h.name)), call = (p) => { if (p.me !== undefined && humans[p.me]) return humans[p.me].name; const [a, b = ''] = p.name.split(' '), n = names.has(a) ? b || `${a} 2` : a; names.add(n); return n; }, birds = [];
  N.forEach((L, t) => {
    const side = humans.map((_, i) => i).filter((i) => (picks?.[i]?.side ?? g.at) === t), hand = new Map(); for (const p of L.line) if (p.me !== undefined && side.includes(p.me)) hand.set(p, p.me); const lead = K.id === 'floot' ? L.line : K.order(L.line.map(seen)).map((i) => L.line[i]); for (const i of side) if (![...hand.values()].includes(i)) { const p = lead.find((q) => !hand.has(q)); if (p) hand.set(p, i); }
    const row = (p, slot) => { const i = hand.get(p), h = i === undefined ? null : humans[i], own = h && p.me === i, r = real(p); return { ...(h ?? { human: -1, extra: true }), key: h ? h.key : p.id, name: own ? h.name : call(p), look: own ? h.look : p.me !== undefined && humans[p.me] ? humans[p.me].look : lookOf(p), mods: K.mods(r, p.pos === 'P', p.pos), skill: clamp(level + (overall(S, p) - 76) * 0.014, 0.08, 0.97), corner: t, slot, bird: p.id, ...(h && picks?.[i]?.lock ? { solo: true } : {}) }; };
    const I = K.id === 'park' ? K.order(L.line.map(seen)) : L.line.map((_, i) => i); for (const i of I) birds.push(row(L.line[i], i)); L.rows = K.count.P ? L.bench.filter((p) => p.pos === 'P').sort((a, b) => overall(S, b) - overall(S, a)).slice(0, 4).map((p) => ({ name: call(p), look: lookOf(p), mods: K.mods(real(p), true), skill: clamp(level + (overall(S, p) - 76) * 0.014, 0.08, 0.97), bird: p.id })) : [];
    // The bench a match may bring on (sportRotation.prepare): every warmed bird of its own exact place. Pitchers stay in pens, which are the ballpark's own.
    L.warm = L.bench.filter((p) => !(K.id === 'park' && p.pos === 'P')).map((p, n) => ({ name: call(p), bird: p.id, position: K.id === 'park' ? parkPostOf(p.pos, n) : p.pos, mods: K.mods(real(p), p.pos === 'P', p.pos), skill: clamp(level + (overall(S, p) - 76) * 0.014, 0.08, 0.97), look: lookOf(p) }));
  });
  const out = { birds, clubs: C.map((c, t) => ({ name: clubInfo(S, c).name, nick: clubInfo(S, c).nick, short: clubInfo(S, c).short, color: colors[t] })), bench: N.map((L) => L.warm), pens: N.map((L) => L.rows) };
  Object.defineProperty(out, 'reserves', { value: out.bench, enumerable: false });   // one name for the bench, for callers that ask for "reserves"
  return out;
}
/** A game that was played, booked like any other. Numbers count as if it had been full length; the score stays as it was. sim: the finished PartySim. */
export function booked(S, sim) {
  const K = kind(S), flat = K.id === 'pitch' ? ['gl', 'as', 'sh', 'on', 'sv', 'yc', 'rc'] : ['won'], warm = (sim.reserves ?? []).flat().filter((q) => q?.stat && Object.values(q.stat).some((v) => v)), rows = [...sim.birds.map((b) => [b.bird, b.stat]), ...(sim.left ?? []).map((q) => [q.bird, q.stat]), ...warm.map((q) => [q.bird, q.stat])], k = K.id === 'park' ? 9 / sim.innings : K.id === 'pitch' ? clamp(850 / Math.max(60, sum(rows, ([, st]) => st?.pa ?? 0)), 1, 8) : clamp(135 / Math.max(20, sum(rows, ([, st]) => (st?.att ?? 0) + (st?.car ?? 0))), 1, 5), box = {}; const put = (id, st) => { if (!S.birds[id]) return; const q = (box[id] ??= { g: 1 }); for (const c of K.cols) if (c !== 'g' && st[c]) q[c] = (q[c] ?? 0) + (flat.includes(c) ? st[c] : round((c === 'ps' ? Math.min(st.ps, st.pa ?? 0) : st[c]) * k * (K.id !== 'pitch' ? 1 : c === 'ic' ? 0.2 : c === 'tk' ? 1 / (1 + st.tk / 7) : 1))); };   // on the small clock far more loose passes are cut out than in a real match, and eager people tackle all day
  // Everybody who got on the field once: the birds out there now, whoever came off the bench, and the ballpark's own bullpen history (s.left). Never twice.
  const seen = new Set(); for (const [id, st] of rows) { if (!id || !st || seen.has(id)) continue; seen.add(id); put(id, st); } if (K.id === 'park' && sim.goals[0] !== sim.goals[1]) { const w = sim.goals[0] > sim.goals[1] ? 0 : 1, arm = [...sim.side[w], ...(sim.left ?? []).filter((q) => q.team === w)].filter((q) => S.birds[q.bird]).sort((a, b) => b.stat.outs - a.stat.outs)[0]; if (arm) (box[arm.bird] ??= { g: 1 }).won = 1; } if (K.id === 'pitch') for (const b of sim.birds) if (box[b.bird] && ['GK', 'DF'].includes(S.birds[b.bird].pos) && !sim.goals[1 - b.team]) box[b.bird].cs = 1; return { score: [...sim.goals], box, k, ...(K.id === 'pitch' && sim.pens ? { pens: [...sim.pens.n] } : {}) };
}
/** Makes sense of a league read back from a file, or null. */
export function revive(raw) {
  let S = raw; try { if (typeof raw === 'string') S = JSON.parse(raw); } catch { return null; } const K = SPORTS[S?.sport]; if (!K || S.v !== 1 || !S.clubs || !S.birds || !K.clubs[S.club] || !['regular', 'playoffs', 'over', 'draft', 'market', 'letters', 'done'].includes(S.phase)) return null; const good = (id) => { const p = S.birds[id]; return p && K.pos[p.pos] && p.r && Object.keys(K.skills).every((k) => Number.isFinite(p.r[k])); };
  for (const c of Object.keys(K.clubs)) { const T = S.clubs[c]; if (!T || !Array.isArray(T.roster)) return null; T.roster = T.roster.filter(good); T.line = Array.isArray(T.line) ? T.line.filter((id) => T.roster.includes(id)) : []; } S.free = (S.free ?? []).filter(good); for (const k of ['news', 'log', 'past']) if (!Array.isArray(S[k])) S[k] = []; for (const p of Object.values(S.birds)) { p.t = { ...zero(K), ...p.t }; p.car ??= []; } if (!Number.isFinite(S.day) || !Number.isFinite(S.year) || !Number.isFinite(S.next) || (S.phase === 'playoffs' && !S.out?.live)) return null; if (S.career && !S.birds.h0) return null; for (const c of Object.keys(K.clubs)) if (S.clubs[c].line.length !== K.slots.length) tidy(S, c); return S;
}
/** What a league is called in the list of files and in the folder. */
export const tellOf = (S) => { const T = clubInfo(S, S.club), P = S.birds.h0, c = S.career; return c ? { id: fileName(`${S.sport}-career`, P.name, S.seed), title: c.stage === 'letters' ? P.name : `${P.name}, ${T.nick}`, sub: c.stage === 'letters' ? 'Three letters on the table' : c.stage === 'done' ? `Retired after ${S.year} year${S.year > 1 ? 's' : ''}` : `Year ${S.year}, ${overall(S, P)} overall, ${kind(S).pos[P.pos].toLowerCase()}` } : { id: fileName(`${S.sport}-season`, T.nick, S.seed), title: T.name, sub: `Year ${S.year}, ${{ regular: `${record(S, S.club)}, game ${Math.min(S.day + 1, S.games)} of ${S.games}`, playoffs: 'in the playoffs', over: S.out?.champ === S.club ? 'champions' : 'season over', draft: 'choosing new birds', market: 'between two seasons' }[S.phase]}` }; };
/** Green shirts cannot be seen from the stand of a green field: those clubs play in mint white there. */
export const offGrass = (h) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); return g > r * 1.12 && g > b * 1.12 ? '#e9fff2' : h; };
/** The formations of a football match by club: yours as you set it, every other club keeps its own. */
export const shapesOf = (S, N, mine = '433') => { const own = (c) => (c === S.club ? mine : makeRng(`${S.seed}/shape/${c}`).pick(['433', '433', '442', '352', '541'])); return N.at ? [own(N.foe), own(S.club)] : [own(S.club), own(N.foe)]; };
