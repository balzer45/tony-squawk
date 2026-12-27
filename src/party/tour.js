// A tour for any sport in tourKinds.js: a year of tournaments, draws and leaderboards, a world ranking, and birds that come, get better and stop. No screen; the screens are in tourMenu.js.
// The same tour holds a season (every flamingo at this computer enters) and a career (S.career, see tourCareer.js).
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { rivalLook, rivalName } from '../game/rivals.js';
import { fileName } from '../game/courtFiles.js';
import { RANKS, TOURS } from './tourKinds.js';
import { PARS } from './golfCourse.js';

const round = Math.round, bell = (r) => (r.next() + r.next() + r.next()) / 1.5 - 1, sum = (L, f) => L.reduce((n, x) => n + f(x), 0);
/** How good rivals of 76 are at each of the three levels, as everywhere in party mode. */
export const LEVEL = [0.1, 0.5, 0.85];
export const kind = (S) => TOURS[S.tour], zero = (K) => Object.fromEntries(K.cols.map((k) => [k, 0])), events = (S) => kind(S).calendar.map(([name, rank, o], i) => ({ i, name, rank, ...o })), eventNow = (S) => events(S)[S.week] ?? null, isMe = (p) => p.me !== undefined, mine = (S) => S.me.map((id) => S.pros[id]).filter((p) => p && !p.away);

// ---------- birds
export const real = (p) => { if (!p.plus) return p.r; const r = { ...p.r }; for (const [k, n] of Object.entries(p.plus)) r[k] = Math.min(99, (r[k] ?? 0) + n); return r; };
export const rate = (K, r) => clamp(sum(Object.entries(K.weigh), ([k, w]) => r[k] * w) / sum(Object.values(K.weigh), (w) => w), 25, 99), overall = (S, p) => round(rate(kind(S), p.r));
/** Tired birds are worse birds, and birds that believe in themselves are better ones. Only a career knows about that. */
export const tired = (S, p) => (S.career && p.id === 'h0' ? Math.max(0, 55 - S.career.body) * 0.09 - (S.career.calm - 50) * 0.03 : 0);
/** How strong a bird is this week: skills, the ground it likes, and the day it is having. */
export const power = (S, p, e = eventNow(S)) => rate(kind(S), real(p)) - tired(S, p) + (e?.court && p.likes ? (p.likes === e.court ? 3 : p.hates === e.court ? -3 : 0) : 0) + (S.ev?.form?.[p.id] ?? 0);
const edge = (S, o) => clamp(LEVEL[S.level] + (o - 76) * 0.014, 0.06, 0.97);
export const lookOf = (p) => (p.wear ? { ...p.wear, gear: {} } : { ...rivalLook(makeRng(`look/${p.face}`), 3), gear: {} });
function hatch(S, rng, level, age) {
  const K = kind(S), id = `p${S.next++}`, names = new Set(Object.values(S.pros).map((q) => q.name)); let name; for (let i = 0; i < 80; i++) { name = rivalName(rng); if (!names.has(name)) break; }
  const r = {}, star = rng.pick(Object.keys(K.skills)); for (const k of Object.keys(K.skills)) r[k] = level + bell(rng) * 8 + (k === star ? 6 : 0); const off = level - rate(K, r); for (const k in r) r[k] = round(clamp(r[k] + off, 25, 99)); const p = { id, name, age, r, pot: 0, face: `${S.seed}/${id}`, pts: {}, now: 0, t: zero(K), car: [], titles: 0, best: 999 }; p.pot = round(clamp(level + (age < 27 ? (27 - age) * rng.range(0, 1.8) : 0), level, 98)); if (K.id === 'ace') { const C = ['hard', 'lawn', 'clay', 'ice', 'rubber']; p.likes = rng.pick(C); p.hates = rng.pick(C.filter((c) => c !== p.likes)); } return (S.pros[id] = p);
}

// ---------- a new tour
/** o: { tour, seed, level, len }. The year before has been played, so there is a ranking from the first day. */
export function newTour(o) {
  const K = TOURS[o.tour], S = { v: 1, tour: o.tour, seed: `${o.seed}`, level: clamp(o.level ?? 1, 0, 2), len: o.len ?? K.len0, year: 1, week: 0, phase: 'free', next: 1, pros: {}, me: [], ev: null, last: null, log: [], news: [], past: [] }, rng = makeRng(`tour/${S.seed}`);
  for (let i = 0; i < K.pros; i++) hatch(S, rng, round(93 - 27 * (i / (K.pros - 1)) ** 0.75 + bell(rng) * 2), clamp(round(26 + bell(rng) * 9), 18, 37)); while (quiet(S)); for (const p of Object.values(S.pros)) Object.assign(p, { now: 0, t: zero(K), titles: 0 }); Object.assign(S, { week: 0, phase: 'free', prize: null, log: [], news: [], past: [], last: null }); return S;
}
/** The flamingos of the players at this computer. list: [{ name, level }]. Whoever is not here stays at home. */
export function seat(S, list) {
  if (S.career) return; const K = kind(S); list.forEach((h, i) => { const id = `h${i}`, o = round(clamp(h.level ?? 72, 60, 95)); S.pros[id] ??= { id, age: 22, pts: {}, now: 0, t: zero(K), car: [], titles: 0, best: 999, pot: 99, face: id }; Object.assign(S.pros[id], { name: h.name, me: i, away: false, r: Object.fromEntries(Object.keys(K.skills).map((k) => [k, o])) }); if (!S.me.includes(id)) S.me.push(id); }); for (const id of S.me) if (+id.slice(1) >= list.length) S.pros[id].away = true;
}

// ---------- the ranking: what you won at every tournament the last time it was played
export const points = (p) => sum(Object.values(p.pts), (v) => v);
const board = (S, f) => Object.values(S.pros).filter((p) => !p.away).sort((a, b) => f(b) - f(a) || rate(kind(S), b.r) - rate(kind(S), a.r) || (a.id < b.id ? -1 : 1));
export const ranking = (S) => board(S, points), race = (S) => board(S, (p) => p.now), rankOf = (S, id) => ranking(S).findIndex((p) => p.id === id) + 1;
export const say = (S, text) => { S.news.unshift({ y: S.year, w: S.week, text }); S.news.length = Math.min(30, S.news.length); };

// ---------- entering a tournament
/** Whether a flamingo is allowed in: '' yes, 'q' after one match to qualify, or why not. */
export function entry(S, id, e = eventNow(S)) { if (!e) return 'The year is over.'; const n = kind(S).size[e.rank]; if (e.rank === 'finals') return race(S).slice(0, n).some((p) => p.id === id) && S.pros[id].now > 0 ? '' : `Only the best eight of the year play here. You are ${ord(race(S).findIndex((p) => p.id === id) + 1)}.`; return kind(S).format === 'draw' && e.rank !== 'small' && rankOf(S, id) > n ? 'q' : ''; }
export const ord = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const SEEDS = (n) => { let L = [1]; while (L.length < n) L = L.flatMap((s) => [s, L.length * 2 + 1 - s]); return L; };
/** Opens the tournament of the week. who: the ids of the flamingos that play. */
export function enter(S, who) {
  const K = kind(S), e = eventNow(S); if (!e || S.ev) return false; const rng = makeRng(`${S.seed}/${S.year}/${S.week}/field`), size = K.size[e.rank], in1 = who.filter((id) => S.pros[id] && entry(S, id) === ''), q = who.filter((id) => S.pros[id] && entry(S, id) === 'q').slice(0, 4), base = e.rank === 'finals' ? race(S) : ranking(S), all = base.filter((p) => !isMe(p)), some = all.filter((p, i) => e.rank !== 'small' || i >= 10 || rng.chance(0.35));
  const field = [...in1, ...some.slice(0, size - in1.length).map((p) => p.id)], form = {}; for (const id of [...field, ...q]) form[id] = round(bell(rng) * 30) / 10; const E = { i: e.i, r: 0, form, q: [], over: false, best: {} }; S.ev = E; S.phase = 'event';
  if (K.format === 'draw') {
    const seeds = base.filter((p) => field.includes(p.id)).map((p) => p.id), top = seeds.splice(0, size / 4), rest = seeds; for (let i = rest.length - 1; i > 0; i--) { const j = rng.int(0, i); [rest[i], rest[j]] = [rest[j], rest[i]]; } E.seeds = top; E.slots = SEEDS(size).map((s) => (s <= top.length ? top[s - 1] : rest[s - top.length - 1] ?? null)); E.rounds = []; E.live = [];
    if (q.length) { const low = E.slots.filter((id) => !top.includes(id) && !isMe(S.pros[id])).slice(0, q.length); E.r = -1; E.live = q.map((id, i) => ({ a: id, b: low[i], w: '', s: null })); } else pair(E, E.slots);
  } else { E.rows = field.map((id) => ({ id, n: 0, by: [], out: false })); E.group = drawGroup(S); }
  return true;
}
const pair = (E, L) => { E.live = []; for (let i = 0; i < L.length; i += 2) E.live.push({ a: L[i], b: L[i + 1], w: '', s: null }); };
/** Who goes round with you: anybody at first, your neighbours on the leaderboard later. */
function drawGroup(S) { const K = kind(S), E = S.ev, L = standing(S).filter((q) => !q.out), us = L.filter((q) => isMe(S.pros[q.id])).map((q) => q.id); if (!us.length) return []; const others = L.filter((q) => !us.includes(q.id)), at = Math.max(0, L.findIndex((q) => q.id === us[0])), rng = makeRng(`${S.seed}/${S.year}/${S.week}/${E.r}/group`), pool = E.r === 0 || K.fresh ? others.map((q) => [rng.next(), q]).sort((a, b) => a[0] - b[0]).map((q) => q[1]) : [...others].sort((a, b) => Math.abs(L.indexOf(a) - at) - Math.abs(L.indexOf(b) - at)); return [...us, ...pool.slice(0, Math.max(0, K.group - us.length)).map((q) => q.id)]; }
export const standing = (S, E = S.ev) => { const low = kind(S).low; return [...E.rows].sort((a, b) => (a.out - b.out) || (a.out ? (b.till ?? 0) - (a.till ?? 0) : 0) || (low ? a.n - b.n : b.n - a.n) || (b.won ?? 0) - (a.won ?? 0) || (a.id < b.id ? -1 : 1)); };
/** The place of every row, with ties: 1, 2, 2, 4. */
export const places = (S, E = S.ev) => { const L = standing(S, E), out = []; L.forEach((q, i) => out.push(i && L[i - 1].n === q.n && L[i - 1].out === q.out && (L[i - 1].won ?? 0) === (q.won ?? 0) ? out[i - 1] : i + 1)); return L.map((q, i) => [q, out[i]]); };

// ---------- playing it
/** What your side has to do next: { match } in a draw, { group } on a course or in a stadium, or null. */
export function due(S) { const E = S.ev; if (!E || E.over) return null; if (E.live) { const m = E.live.find((q) => !q.w && [q.a, q.b].some((id) => isMe(S.pros[id]))); return m ? { match: m } : null; } if (E.playoff) return E.playoff.some((id) => isMe(S.pros[id])) ? { group: E.playoff, playoff: true } : null; return E.group.length ? { group: E.group } : null; }
export const roundName = (S, E = S.ev) => { if (!E) return ''; if (E.live) { if (E.r < 0) return 'Qualifying'; const n = E.live.length * 2; return { 2: 'Final', 4: 'Semifinal', 8: 'Quarterfinal' }[n] ?? `Last ${n}`; } if (E.playoff) return 'Playoff hole'; const n = kind(S).rounds[events(S)[E.i].rank]; return kind(S).fresh ? (n > 1 ? (E.r ? 'The final' : 'Heats') : 'One meeting decides') : `Round ${E.r + 1} of ${n}`; };
/** Plays or works out what is due. real: what booked() made of a match on the screen, or nothing. */
export function play(S, real = null) {
  const E = S.ev, K = kind(S), e = events(S)[E.i], D = due(S), rng = makeRng(`${S.seed}/${S.year}/${S.week}/${E.r}/${E.n = (E.n ?? 0) + 1}`); if (!D) return false;
  if (D.match) { const m = D.match; settle(S, m, real, rng, e); } else if (D.playoff) shoot(S, real, rng, e); else field(S, real, rng, e); onward(S); return true;
}
function count(S, id, stat, real) { const p = S.pros[id], K = kind(S); for (const k of K.cols) if (stat[k]) p.t[k] = K.best?.includes(k) ? Math.max(p.t[k], stat[k]) : p.t[k] + stat[k]; if (isMe(p)) { S.ev.tell = { ...(S.ev.tell ?? {}), [id]: { stat, real: !!real } }; S.ev.sum = { ...(S.ev.sum ?? {}), [id]: Object.fromEntries(K.cols.map((k) => [k, K.best?.includes(k) ? Math.max(S.ev.sum?.[id]?.[k] ?? 0, stat[k] ?? 0) : (S.ev.sum?.[id]?.[k] ?? 0) + (stat[k] ?? 0)])) }; } }
function settle(S, m, real, rng, e) {
  const K = kind(S), A = S.pros[m.a], B = S.pros[m.b]; let r = real?.match; if (!r) { const q = K.sim(rng, power(S, A, e), power(S, B, e), S.len); r = { a: q.stat[0], b: q.stat[1], w: q.w, score: q.score }; } m.w = r.w ? m.b : m.a; m.s = r.score; count(S, m.a, r.a, real); count(S, m.b, r.b, real);
  for (const [p, o] of [[A, B], [B, A]]) if (isMe(p)) S.ev.met = { ...(S.ev.met ?? {}), [p.id]: { foe: o.id, won: m.w === p.id, score: m.a === p.id ? m.s : [...m.s].reverse(), r: S.ev.r } };
}
function field(S, real, rng, e) {
  const K = kind(S), E = S.ev; if (K.fresh) for (const q of E.rows) if (!q.out) q.n = 0; for (const q of E.rows) { if (q.out) continue; const p = S.pros[q.id]; let v = real?.rows?.[q.id]; if (!v) { const o = K.sim(rng, edge(S, power(S, p, e)), e, S.len, E.r); v = o.stat; } count(S, q.id, v, real?.rows?.[q.id]); const n = K.count(v); q.n += n; q.by.push(n); } E.r++; E.fresh = true; E.group = [];
}
/** Level after the last round: one more hole, for the ones in front only. */
function shoot(S, real, rng, e) { const E = S.ev, L = E.playoff.map((id) => [id, real?.shoot?.[id] ?? round(3.4 - (power(S, S.pros[id], e) - 76) * 0.03 + bell(rng) * 1.6)]), best = Math.min(...L.map((q) => q[1])), left = L.filter((q) => q[1] === best).map((q) => q[0]); E.shots = (E.shots ?? 0) + 1; E.playoff = left; if (left.length === 1) { E.rows.find((q) => q.id === left[0]).won = 1; E.playoff = null; E.done = true; } }
/** Everything that does not need you, until something does or the tournament is over. */
function onward(S) {
  const K = kind(S), E = S.ev, e = events(S)[E.i];
  for (let guard = 0; guard < 40 && !E.over; guard++) {
    if (due(S)) return; const rng = makeRng(`${S.seed}/${S.year}/${S.week}/${E.r}/rest${E.shots ?? 0}`);
    if (E.live) { for (const m of E.live) if (!m.w) settle(S, m, null, rng, e); if (E.r < 0) { for (const m of E.live) if (m.w === m.a) E.slots[E.slots.indexOf(m.b)] = m.a; E.qual = E.live; E.r = 0; pair(E, E.slots); continue; } E.rounds.push(E.live); if (E.live.length === 1) { E.live = E.live.slice(); E.over = true; } else { E.r++; pair(E, E.live.map((m) => m.w)); } continue; }
    const n = K.rounds[e.rank]; if (E.playoff) { shoot(S, null, rng, e); continue; } if (E.done) { E.over = true; break; } if (E.r === 0 && !E.fresh) { field(S, null, rng, e); }
    if (E.fresh) { E.fresh = false; if (E.r >= n) { const L = standing(S).filter((q) => !q.out), tie = L.filter((q) => q.n === L[0].n); E.group = []; if (tie.length > 1 && K.low) { E.playoff = tie.slice(0, 4).map((q) => q.id); continue; } E.over = true; break; } cut(S); E.group = drawGroup(S); continue; } field(S, null, rng, e);
  }
  if (E.over) finish(S);
}
/** The better half goes on, or the best eight. */
function cut(S) { const K = kind(S), E = S.ev, L = standing(S).filter((q) => !q.out); if (!K.fresh && E.r !== 1) return; const last = L[(K.fresh ? 8 : L.length > 16 ? Math.ceil(L.length / 2) : L.length) - 1]; L.forEach((q, i) => { if (K.fresh ? i >= 8 : K.low ? q.n > last.n : q.n < last.n) { q.out = true; q.till = E.r; } }); }

// ---------- the end of a tournament
const SHARE = [1, 0.62, 0.42, 0.33, 0.27, 0.23, 0.2, 0.18, 0.15, 0.14, 0.13, 0.12, 0.11, 0.1, 0.095, 0.09];
function finish(S) {
  const K = kind(S), E = S.ev, e = events(S)[E.i], R = RANKS[e.rank], gain = new Map(), place = new Map(); let champ;
  if (E.rounds) { const all = E.rounds.length; champ = E.rounds.at(-1)[0].w; E.rounds.forEach((L, i) => { for (const m of L) { const lost = m.w === m.a ? m.b : m.a, k = [0.6, 0.36, 0.18, 0.09, 0.045][all - 1 - i] ?? 0.02; gain.set(lost, k); place.set(lost, 2 ** (all - 1 - i) + 1); } }); gain.set(champ, 1); place.set(champ, 1); for (const m of E.qual ?? []) if (m.w !== m.a) { gain.set(m.a, 0.01); place.set(m.a, 99); } } else { const P = places(S); champ = P[0][0].id; P.forEach(([q, n], i) => { place.set(q.id, n); gain.set(q.id, i === 0 ? 1 : SHARE[n - 1] ?? Math.max(0.01, 0.085 - n * 0.0015)); }); }
  const lesser = makeRng(`${S.seed}/${S.year}/${S.week}/lesser`);   // whoever is not here plays somewhere smaller
  for (const p of Object.values(S.pros)) { const v = gain.has(p.id) ? round(R.pts * gain.get(p.id)) : isMe(p) ? 0 : round(lesser.range(0, 1.4) * clamp(rate(K, p.r) - 58, 1, 34)); if (e.rank !== 'finals') { if (v) p.pts[e.i] = v; else delete p.pts[e.i]; } else if (v) p.pts[e.i] = v; else delete p.pts[e.i]; p.now += v; } const C = S.pros[champ]; C.titles++; if (e.rank === 'major') C.big = (C.big ?? 0) + 1;
  const second = E.rounds ? (E.rounds.at(-1)[0].a === champ ? E.rounds.at(-1)[0].b : E.rounds.at(-1)[0].a) : places(S)[1]?.[0].id; S.log.unshift({ w: S.week, name: e.name, rank: e.rank, champ: { id: champ, name: C.name }, second: S.pros[second]?.name ?? '', us: S.me.filter((id) => place.has(id)).map((id) => ({ id, name: S.pros[id].name, place: place.get(id), pts: round(R.pts * gain.get(id)) })) });
  S.last = { w: S.week, y: S.year, name: e.name, rank: e.rank, champ, ev: E, us: Object.fromEntries(S.me.filter((id) => place.has(id)).map((id) => [id, { place: place.get(id), pts: round(R.pts * gain.get(id)), purse: R.purse * gain.get(id) }])) }; if (isMe(C) || e.rank === 'major' || e.rank === 'finals') say(S, `${C.name} ${isMe(C) ? 'wins' : 'wins'} ${e.name}.`);
  S.ev = null; S.week++; S.phase = 'free'; for (const p of mine(S)) p.best = Math.min(p.best, rankOf(S, p.id)); if (S.week >= K.calendar.length) close(S);
}
/** A week without you. */
export function quiet(S) { if (S.ev || !eventNow(S)) return false; enter(S, []); onward(S); return true; }
/** Work it out. to: 'one' what is due, 'event' this tournament, 'year' the rest of the year with everybody entered. */
export function skip(S, to = 'one') { if (to === 'one') return play(S); for (let i = 0; i < 400 && S.phase !== 'over'; i++) { if (S.ev) play(S); else { if (to === 'event') return true; enter(S, mine(S).map((p) => p.id)); if (!due(S)) onward(S); } } return true; }
/** After enter(): plays what nobody at this computer is part of. */
export const settleIn = (S) => { if (S.ev && !due(S)) onward(S); };

// ---------- the end of a year
function close(S) { const L = ranking(S); S.phase = 'over'; S.prize = { one: L[0].id, race: race(S)[0].id, wins: board(S, (p) => p.titles)[0].id, young: L.find((p) => p.age < 21)?.id ?? '' }; S.past.unshift({ y: S.year, one: S.pros[S.prize.one].name, us: mine(S).map((p) => ({ name: p.name, rank: rankOf(S, p.id), titles: p.titles })) }); S.past.length = Math.min(30, S.past.length); say(S, `${S.pros[S.prize.one].name} ends the year as number one.`); }
export function newYear(S) {
  if (S.phase !== 'over') return false; const K = kind(S), rng = makeRng(`${S.seed}/${S.year}/winter`); let gone = 0;
  for (const p of Object.values(S.pros)) { p.car.push([S.year, rankOf(S, p.id), { ...p.t }, p.titles]); if (p.car.length > 25) p.car.shift(); }
  for (const p of Object.values(S.pros)) { p.age++; if (!isMe(p)) { const o = overall(S, p), up = p.age < 28 ? clamp((p.pot - o) * rng.range(0.15, 0.5), 0, 6) : p.age > 31 ? -rng.range(0, 1 + (p.age - 31) * 0.5) : rng.range(-1, 1); for (const k in p.r) p.r[k] = round(clamp(p.r[k] + up + bell(rng), 25, 99)); if ((p.age > 33 && rng.chance((p.age - 33) * 0.16)) || p.age > 40) { if (p.id === S.career?.rival) continue; if (rankOf(S, p.id) < 20) say(S, `${p.name} stops playing.`); delete S.pros[p.id]; gone++; } } }
  for (let i = 0; i < gone; i++) { const o = round(rng.range(60, 72)), p = hatch(S, rng, o, rng.int(18, 20)); p.pot = round(clamp(o + rng.next() ** 1.7 * 30, o, 98)); } for (const p of Object.values(S.pros)) Object.assign(p, { now: 0, t: zero(K), titles: 0 }); Object.assign(S, { year: S.year + 1, week: 0, phase: 'free', log: [], last: null, prize: null }); say(S, `Year ${S.year} begins.`); return true;
}

// ---------- the way onto the field and back
/** The birds of what is due. humans: the entrants of this computer or LAN, in the order of S.me. Whoever has nothing to play takes over a rival, with the rival's skills, unless S.watch. */
export function fieldOf(S, humans) {
  const K = kind(S), D = due(S), L = D.match ? [D.match.a, D.match.b].sort((a, b) => isMe(S.pros[b]) - isMe(S.pros[a])) : D.group, names = new Set(humans.map((h) => h.name)), idle = S.watch ? [] : humans.filter((h, i) => !L.some((id) => S.pros[id].me === i)); return { birds: L.map((id, i) => { const p = S.pros[id], h = isMe(p) ? humans[p.me] : null, o = power(S, p), r = real(p), wear = {}; if (h && !S.career) return { ...h, bird: id, slot: i }; const k = tired(S, p); if (h) { for (const q in r) wear[q] = r[q] - k; return { ...h, mods: K.mods(wear), bird: id, slot: i }; } const f = isMe(p) ? null : idle.shift(); if (f) return { ...f, mods: K.mods(r), bird: id, slot: i }; let name = p.name.split(' ')[0]; if (names.has(name)) name = p.name.split(' ')[1] ?? `${name} 2`; names.add(name); return { human: -1, extra: true, key: id, name, look: lookOf(p), mods: {}, skill: edge(S, o), bird: id, slot: i }; }) };
}
export const extraOf = (S) => { const K = kind(S), E = S.ev, e = events(S)[E.i]; return E.playoff ? { round: { from: (K.tee(e, E.r, S.len) + 3 + (E.shots ?? 0)) % 18, holes: 1 } } : K.extra(e, S.len, E.r); };
const par = (i) => PARS[((i % 18) + 18) % 18];
/** What a finished PartySim means for play(). */
export function booked(S, s) {
  const K = kind(S), D = due(S), by = Object.fromEntries(s.birds.map((b) => [b.bird, b])); if (D.match) { const a = by[D.match.a], b = by[D.match.b], level = s.goals[a.team] === s.goals[b.team], up = (s.pts?.[a.team] ?? 0) - (s.pts?.[b.team] ?? 0) || a.stat.win - b.stat.win, win = level ? s.done ?? (up >= 0 ? a.team : b.team) : s.goals[a.team] > s.goals[b.team] ? a.team : b.team, plus = (t) => (level && win === t ? 1 : 0); return { match: { a: { ...K.book(s, a), w: win === a.team ? 1 : 0 }, b: { ...K.book(s, b), w: win === b.team ? 1 : 0 }, w: win === a.team ? 0 : 1, score: [s.goals[a.team] + plus(a.team), s.goals[b.team] + plus(b.team)] } }; }
  if (D.playoff) return { shoot: Object.fromEntries(s.birds.map((b) => [b.bird, b.card[0] ?? 99])) }; return { rows: Object.fromEntries(s.birds.map((b) => [b.bird, K.book(s, b, par)])) };
}

// ---------- files
export const tellOf = (S) => { const c = S.career, p = S.pros.h0; return { id: fileName(`${kind(S).file}-${c ? 'career' : 'season'}`, p?.name ?? 'tour', S.seed), title: c ? p.name : `${kind(S).tour}, year ${S.year}`, sub: c?.stage === 'done' ? `Retired after ${S.year} year${S.year > 1 ? 's' : ''}` : S.phase === 'over' ? `Year ${S.year} is over. ${p ? `Number ${rankOf(S, 'h0')} in the world` : ''}` : `Year ${S.year}, ${eventNow(S)?.name ?? ''}. ${p ? `Number ${rankOf(S, 'h0')} in the world` : ''}` }; };
/** Checks a file before anything touches it, and mends what is missing. Null when it is not a tour. */
export function revive(raw) {
  try {
    const S = typeof raw === 'string' ? JSON.parse(raw) : raw, K = TOURS[S?.tour]; if (!K || S.v !== 1 || !S.pros || typeof S.pros !== 'object' || !Array.isArray(S.me) || !['free', 'event', 'over'].includes(S.phase) || !(S.week >= 0 && S.week <= K.calendar.length)) return null; const ok = (n) => Number.isFinite(n);
    for (const [id, p] of Object.entries(S.pros)) { if (!p || p.id !== id || typeof p.name !== 'string' || !p.r || Object.keys(K.skills).some((k) => !ok(p.r[k])) || !ok(p.age)) return null; p.t = { ...zero(K), ...p.t }; p.car = Array.isArray(p.car) ? p.car : []; p.pts ??= {}; p.now = ok(p.now) ? p.now : 0; p.titles ??= 0; p.best ??= 999; }
    if (S.me.some((id) => !S.pros[id])) return null; for (const k of ['log', 'news', 'past']) if (!Array.isArray(S[k])) S[k] = []; S.level = clamp(S.level | 0, 0, 2); S.watch = !!S.watch; if (!K.lens.some((l) => l[0] === S.len)) S.len = K.len0; S.next = Math.max(S.next | 0, ...Object.keys(S.pros).filter((id) => id[0] === 'p').map((id) => +id.slice(1) + 1)); const E = S.ev, known = (id) => !!S.pros[id];
    if (S.phase === 'event') { const L = E?.live ? [...E.live.flatMap((m) => [m.a, m.b]), ...(E.slots ?? [])] : E?.rows?.map((q) => q.id); if (!L?.length || !L.every(known)) { S.ev = null; S.phase = 'free'; } } else S.ev = null; if (S.phase !== 'over' && S.week >= K.calendar.length) S.week = K.calendar.length - 1; return S;
  } catch { return null; }
}
