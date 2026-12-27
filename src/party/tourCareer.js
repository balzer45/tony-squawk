// A career on any tour of tour.js: one flamingo, from the last place in the ranking to the last tournament. It lives inside the tour as S.career. You choose where to play, when to rest, who works for you and what to get better at.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { rivalName } from '../game/rivals.js';
import * as T from './tour.js';
import { AGENT, adsOpen, costOf } from './sportCareer.js';
import { ADS } from './sportCareer.js';
import { RANKS, TOURS } from './tourKinds.js';
import { TOUR_TALKS } from './tourTalks.js';

const round = Math.round, pct = (v) => clamp(v, 0, 100), kind = (S) => TOURS[S.tour], COST = { ace: 8, tee: 9, ten: 13 };
export const ME = 'h0', hero = (S) => S.pros[ME], coachOf = (S) => rivalName(makeRng(`trainer/${S.seed}`));
/** What you are made for: two skills that can go all the way to 99. The others stop at 92. */
export const buildsFor = (K) => { const W = Object.entries(K.weigh).sort((a, b) => b[1] - a[1]).map((q) => q[0]), out = []; for (let i = 0; i < W.length; i++) for (let j = i + 1; j < W.length; j++) out.push([W[i], W[j]]); return out.slice(0, 7); };
export const buildWord = (K, b) => b.map((k) => K.skills[k]).join(' and ');
/** o: { tour, seed, level, len, name, build }. */
export function newCareer(o) {
  const S = T.newTour(o), K = kind(S), rng = makeRng(`career/${o.seed}`), b = buildsFor(K)[o.build | 0] ?? buildsFor(K)[0], r = {}, caps = {}; for (const k of Object.keys(K.skills)) { r[k] = 60 + (b.includes(k) ? 7 : 0); caps[k] = b.includes(k) ? 99 : 92; } const off = 62 - T.rate(K, r); for (const k in r) r[k] = round(r[k] + off);
  S.pros[ME] = { id: ME, me: 0, name: o.name, age: 18, r, pot: 99, face: ME, pts: {}, now: 0, t: T.zero(K), car: [], titles: 0, best: 999, plus: {} }; S.me = [ME]; const q = T.ranking(S).filter((p) => p.id !== ME)[rng.int(24, 32)]; Object.assign(q, { age: 18, pot: 96 });
  S.career = { v: 1, stage: 'pro', build: b, caps, feathers: 200, spent: 0, body: 100, calm: 50, fans: 200, starts: 0, titles: 0, majors: 0, finals: 0, dry: 0, played: 0, wins: 0, tot: T.zero(K), perks: {}, honours: [], miles: {}, ads: [], staff: [], reps: {}, did: '', talk: null, told: {}, wait: 0, rival: q.id, rivalled: [0, 0], goals: [], year: null, rows: [] }; S.career.goals = aims(S); return S;
}
export function raise(S, k) { const C = S.career, p = hero(S), v = p.r[k]; if (!(v < (C.caps[k] ?? 0)) || C.feathers < costOf(v)) return false; C.feathers -= costOf(v); C.spent += costOf(v); p.r[k]++; miles(S); return true; }

// ---------- specialties, brands and helpers
export const STEPS = ['Bronze', 'Silver', 'Gold'], perkAt = (S, id) => { const P = kind(S).perks[id]; return P[4].filter((n) => P[3](S.career.tot) >= n).length; };
export const perkWord = (S, id) => { const P = kind(S).perks[id], at = perkAt(S, id), have = Math.floor(P[3](S.career.tot)), n = kind(S).skills[P[1]].toLowerCase(); return at > 2 ? `Gold. +6 ${n}` : `${P[2]}: ${have.toLocaleString('en')} of ${P[4][at].toLocaleString('en')}. ${at ? `Now +${at * 2} ${n}` : `Brings +2 ${n}`}`; };
function perks(S) { const C = S.career, up = [], plus = {}; for (const [id, P] of Object.entries(kind(S).perks)) { const at = perkAt(S, id); if (at > (C.perks[id] ?? 0)) { C.perks[id] = at; up.push(`${STEPS[at - 1]} ${P[0]}`); T.say(S, `New specialty: ${STEPS[at - 1]} ${P[0]}.`); } if (at) plus[P[1]] = (plus[P[1]] ?? 0) + at * 2; } hero(S).plus = plus; return up; }
export const wage = (C) => C.ads.reduce((n, i) => n + (ADS[i]?.[3] ?? 0), 0) * 3;
/** Who can work for you: name, what they do, feathers a week. */
export const STAFF = { physio: ['A physio with warm wings', 'You recover faster', 25], trainer: ['A second trainer', 'Practice pays off every second time instead of every third', 35], aunt: ['An aunt who believes in you', 'Losing hurts your confidence only half as much', 15], press: ['Somebody for the press', 'Half as many fans again', 20] };
export function hire(S, id) { const C = S.career; if (!STAFF[id]) return false; C.staff = C.staff.includes(id) ? C.staff.filter((q) => q !== id) : [...C.staff, id]; return true; }
export const costs = (C) => C.staff.reduce((n, id) => n + (STAFF[id]?.[2] ?? 0), 0);

// ---------- what a career leaves behind
export const MILES = {
  win: ['A first win', 100, (C) => C.wins > 0], title: ['A first title', 500, (C) => C.titles > 0], five: ['Five titles', 1000, (C) => C.titles >= 5], twenty: ['Twenty titles', 3000, (C) => C.titles >= 20], major: ['One of the four that count', 1500, (C) => C.majors > 0], slam: ['Five of the big ones', 4000, (C) => C.majors >= 5], silver: ['A silver specialty', 300, (C) => Object.values(C.perks).some((n) => n > 1)], gold: ['A gold specialty', 900, (C) => Object.values(C.perks).some((n) => n > 2)],
  fifty: ['Among the best forty', 200, (C, S) => T.rankOf(S, ME) <= 40], ten: ['Among the best ten', 800, (C, S) => T.rankOf(S, ME) <= 10], one: ['Number one in the world', 2500, (C, S) => T.rankOf(S, ME) === 1], eighty: ['Reach 80 overall', 400, (C, S) => T.overall(S, hero(S)) >= 80], ninety: ['Reach 90 overall', 1200, (C, S) => T.overall(S, hero(S)) >= 90], fans: ['100,000 fans', 500, (C) => C.fans >= 1e5], rival: ['Finish ahead of your rival ten times', 500, (C) => C.rivalled[0] >= 10],
};
function miles(S) { const C = S.career, out = []; for (const [k, [n, pay, test]] of Object.entries(MILES)) if (!C.miles[k] && test(C, S)) { C.miles[k] = S.year; C.feathers += pay; out.push([n, pay]); T.say(S, `Milestone: ${n.toLowerCase()}.`); } return out; }

// ---------- after every round, and after every tournament
/** Three small wishes for what comes next, for more feathers when you play it yourself. */
export function tonight(S) { const C = S.career, E = S.ev, key = E ? `${S.year}/${S.week}/${E.r}/${E.shots ?? 0}` : ''; if (!E || E.playoff) return []; if (C.tonight?.key === key) return C.tonight.list; const rng = makeRng(`${S.seed}/${key}/tonight`), all = [...kind(S).wishes], out = []; while (out.length < 3 && all.length) { const [k, n, a, b] = all.splice(rng.int(0, all.length - 1), 1)[0], big = S.tour === 'tee' ? Math.max(1, round((n * S.len) / 4)) : S.tour === 'ten' ? Math.max(1, round((n * S.len) / 3.5)) : n * ({ tie: 0.7, short: 1, four: 2, set: 3 }[S.len] ?? 1), v = ['w', 'under', 'clean', 'valid', 'first'].includes(k) ? 1 : Math.max(1, round(big * rng.range(0.8, 1.3))); out.push({ k, n: v, text: (v > 1 && b ? b : a).replace('%', v) }); } C.tonight = { key, list: out }; return out; }
/** Called by the menu after every play() of the tour. Books what you did, and the tournament when it is over for you. */
export function careerNight(S, real = false) {
  const C = S.career, E = S.ev ?? S.last?.ev, K = kind(S), t = E?.tell?.[ME]; if (C?.stage !== 'pro' || !E) return null; const row = { paid: 0, aims: [], up: [], miles: [], s: null };
  if (t && !t.seen) { t.seen = 1; const s = t.stat; row.s = s; for (const k of K.cols) if (s[k]) C.tot[k] = K.best?.includes(k) ? Math.max(C.tot[k], s[k]) : C.tot[k] + s[k]; C.played++; const met = E.met?.[ME]; if (met && !met.seen) { met.seen = 1; row.met = met; if (met.won) C.wins++; if (met.foe === C.rival) C.rivalled[met.won ? 0 : 1]++; C.calm = pct(C.calm + (met.won ? 3 : -5 * (C.staff.includes('aunt') ? 0.5 : 1)) - (C.calm - 50) * 0.04); } else if (!E.live && !E.rounds && s.over < 0) C.calm = pct(C.calm + 1.5); row.aims = (C.tonight?.list ?? []).map((q) => ({ ...q, done: real && (s[q.k] ?? 0) >= q.n })); C.tonight = null; C.body = pct(C.body - COST[S.tour]); const pay = round((14 + (met?.won ? 14 : 0) + (S.tour === 'ten' ? 22 : 0)) * (real ? 1.6 : 1)) + row.aims.filter((q) => q.done).length * 22; C.feathers += pay; row.paid += pay; row.up = perks(S); }
  if (!S.ev && S.last && !S.last.booked) weekEnd(S, row); row.miles = miles(S); if (row.s || row.end) { C.rows.unshift({ y: S.year, ...row, s: undefined }); C.rows.length = Math.min(8, C.rows.length); } return row.s || row.end ? row : null;
}
function weekEnd(S, row) {
  const C = S.career, G = S.last, u = G.us[ME]; G.booked = true; const cost = costs(C); C.body = pct(C.body + 11 + (C.staff.includes('physio') ? 7 : 0)); if (!u) { C.feathers = Math.max(0, C.feathers - cost); return; } C.starts++; const purse = round(u.purse * 1.6), ad = wage(C); C.feathers = Math.max(0, C.feathers + purse + ad - cost); row.end = { name: G.name, place: u.place, pts: u.pts, purse, ad, cost }; row.paid += purse + ad - cost;
  C.fans = round(C.fans + (40 + u.pts * 0.9) * (1 + Math.sqrt(C.fans) / 80) * (C.staff.includes('press') ? 1.5 : 1)); if (u.place === 1) { C.titles++; C.calm = pct(C.calm + 10); C.honours.push({ y: S.year, k: G.rank, text: G.name }); if (G.rank === 'major') C.majors++; if (G.rank === 'finals') C.finals++; } else if (G.ev.rows) C.calm = pct(C.calm + (u.place <= 8 ? 4 : u.place > 30 ? -4 : 0) - (C.calm - 50) * 0.05); C.dry = u.place > (G.ev.rows ? 24 : 9) ? C.dry + 1 : 0; if (G.ev.rows) { const P = T.places(S, G.ev), him = P.find(([q]) => q.id === C.rival)?.[1]; if (him) C.rivalled[u.place < him ? 0 : 1] += u.place === him ? 0 : 1; } if (++C.wait >= 1 && !C.talk) nextTalk(S);
}
/** Stay at home this week: your legs thank you, and points you won here last year are gone. */
export function rest(S) { if (S.career.stage !== 'pro' || S.ev || S.phase !== 'free') return false; if (!T.quiet(S)) return false; const C = S.career; C.body = pct(C.body + 18); careerNight(S); return true; }

// ---------- one thing in every week
const weekKey = (S) => `${S.year}/${S.week}`, every = (C) => (C.staff.includes('trainer') ? 2 : 3);
export const NIGHTS = (S) => ({ ...Object.fromEntries(Object.entries(kind(S).groupsOf).map(([k, [n, ks]]) => [k, [n, `Every ${every(S.career) === 2 ? 'second' : 'third'} time a point of ${ks.map((q) => kind(S).skills[q].toLowerCase()).join(' or ')}. Costs some strength`]])), sleep: ['Sleep', 'You feel a good deal fresher'], film: ['Watch your best moments', 'More confidence'], fans: ['Meet the fans', 'More fans, and more brands who call'] });
export const canNight = (S) => S.career.stage === 'pro' && S.phase !== 'over' && S.career.did !== weekKey(S);
export function evening(S, k) {
  const C = S.career, G = kind(S).groupsOf[k]; if (!canNight(S) || !NIGHTS(S)[k]) return ''; C.did = weekKey(S);
  if (G) { C.body = pct(C.body - 4); C.reps[k] = (C.reps[k] ?? 0) + 1; const left = every(C) - (C.reps[k] % every(C)); if (left < every(C)) return `${left} more and it pays off.`; const p = hero(S), q = G[1].filter((s) => p.r[s] < C.caps[s]).sort((a, b) => p.r[a] - p.r[b])[0]; if (!q) return 'You cannot get any better at this. Everybody watches anyway.'; p.r[q]++; miles(S); return `${kind(S).skills[q]} is now ${p.r[q]}.`; }
  if (k === 'sleep') { C.body = pct(C.body + 14); return 'You slept until the owls came home.'; } if (k === 'film') { C.calm = pct(C.calm + 7); return 'You are quite good, it turns out.'; } const f = round(150 + C.fans * 0.02); C.fans += f; return `${f.toLocaleString('en')} new fans.`;
}

// ---------- talks
export function around(S) { const C = S.career, r = S.pros[C.rival]; return { S, C, me: hero(S).name, age: hero(S).age, coach: coachOf(S), agent: AGENT, rival: r?.name ?? 'Your old rival', rivalRank: r ? T.rankOf(S, r.id) : 99, rank: T.rankOf(S, ME), year: S.year }; }
function nextTalk(S) { const C = S.career, x = around(S); for (const [id, Q] of Object.entries(TOUR_TALKS)) { if (S.guest && /^rival/.test(id)) continue; if (C.told[id] && !(Q.again && S.year > C.told[id])) continue; if (Q.when(x)) { C.talk = id; return; } } }
export function talkNow(S) { const Q = TOUR_TALKS[S.career.talk]; if (!Q) return null; const x = around(S); return { id: S.career.talk, who: Q.who(x), text: Q.text(x), say: Q.say.map((q) => q[0]) }; }
export function reply(S, i) { const C = S.career, Q = TOUR_TALKS[C.talk], q = Q?.say[i]; if (!q) return null; const x = around(S), D = q[2] ?? {}, did = []; C.told[C.talk] = S.year; C.talk = null; C.wait = 0; for (const [k, n] of [['calm', 'Confidence'], ['body', 'Freshness']]) if (D[k]) { C[k] = pct(C[k] + D[k]); did.push(`${n} ${D[k] > 0 ? '+' : ''}${D[k]}`); } if (D.fans) { const f = round(D.fans * Math.max(1, Math.sqrt(C.fans / 4000))); C.fans += f; did.push(`Fans +${f.toLocaleString('en')}`); } if (D.feathers) { C.feathers = Math.max(0, C.feathers + D.feathers); did.push(`Feathers ${D.feathers > 0 ? '+' : ''}${D.feathers}`); } miles(S); return { text: q[1](x), did }; }

// ---------- aims, and the end of a year
function aims(S) { const K = kind(S), rng = makeRng(`${S.seed}/${S.year}/aims`), o = T.overall(S, hero(S)), now = T.rankOf(S, ME), want = [50, 40, 30, 22, 16, 10, 6, 3, 1].find((n) => n < now) ?? 1, k = rng.pick(Object.keys(K.perks)), was = K.perks[k][3](S.career.tot), n = Math.max(1, round((K.perks[k][4][1] / 3) * rng.range(0.6, 1))), t = o < 76 ? ['win', 'Win a tournament'] : o < 84 ? ['bigger', 'Win a big tournament'] : ['major', 'Win one of the four that count']; return [{ k: 'rank', n: want, text: want === 1 ? 'Be number one at the end' : `Be number ${want} or better at the end` }, { k: 'over', n: Math.min(97, o + 4), text: `Reach ${Math.min(97, o + 4)} overall` }, { k: 'perk', id: k, n: was + n, text: `${K.perks[k][2]}: ${n.toLocaleString('en')} this year` }, { k: t[0], text: t[1] }]; }
const won = (S, f) => S.career.honours.some((h) => h.y === S.year && f(h.k)), DEEDS = { rank: (S, q) => T.rankOf(S, ME) <= q.n, over: (S, q) => T.overall(S, hero(S)) >= q.n, perk: (S, q) => kind(S).perks[q.id][3](S.career.tot) >= q.n, win: (S) => won(S, () => true), bigger: (S) => won(S, (k) => k !== 'small'), major: (S) => won(S, (k) => k === 'major') };
export const aimDone = (S, q) => DEEDS[q.k]?.(S, q) ?? false;
/** The year is over: honours, aims and age. */
export function summer(S) {
  const C = S.career, K = kind(S), p = hero(S); if (S.phase !== 'over' || C.stage !== 'pro' || C.year?.y === S.year) return null; const got = [], add = (k, text, pay) => { C.honours.push({ y: S.year, k, text }); C.feathers += pay; got.push([text, pay]); }; if (S.prize.one === ME) add('one', 'Number one of the year', 3000); if (S.prize.wins === ME && p.titles > 1) add('wins', 'Most titles of the year', 1200); if (S.prize.young === ME) add('young', 'Best young bird', 800);
  const goals = C.goals.map((q) => ({ ...q, done: aimDone(S, q) })); for (const q of goals) if (q.done) C.feathers += 400; miles(S); const was = T.overall(S, p); if (p.age > 32) for (const k of Object.keys(K.weigh)) { C.caps[k] = Math.max(40, C.caps[k] - (['speed', 'power', 'jump', 'start', 'wind', 'reach'].includes(k) ? p.age - 31 : 1)); p.r[k] = Math.min(p.r[k], C.caps[k]); } C.year = { y: S.year, got, goals, rank: T.rankOf(S, ME), titles: p.titles, line: K.line(p.t), fell: was - T.overall(S, p) }; return C.year;
}
export function nextYear(S) { const C = S.career; if (C.stage !== 'pro' || S.phase !== 'over' || C.year?.y !== S.year || mustStop(S)) return false; T.newYear(S); C.body = 100; C.calm = round((C.calm + 50) / 2); C.goals = aims(S); C.did = ''; return true; }
export const mustStop = (S) => hero(S).age >= 41, mayStop = (S) => S.career.stage === 'pro' && S.phase === 'over' && S.career.year?.y === S.year;
export function retire(S) { if (!mayStop(S)) return false; S.career.stage = 'done'; S.career.talk = null; return true; }
export const legacy = (S) => { const C = S.career, n = (k) => C.honours.filter((h) => h.k === k).length; return round((C.majors * 7 + C.finals * 5 + (C.titles - C.majors - C.finals) * 1.4 + n('one') * 6 + n('young') * 2 + C.wins * 0.02) * (S.tour === 'ten' ? 0.55 : 1)); }, verdict = (n) => (n >= 120 ? 'The best there has ever been' : n >= 80 ? 'A legend' : n >= 50 ? 'Hall of Fame' : n >= 25 ? 'A star of the tour' : n >= 10 ? 'A good pro' : 'A bird who was there');
export const purseWord = (e) => `${RANKS[e.rank].pts.toLocaleString('en')} points and ${round(RANKS[e.rank].purse * 1.6)} feathers for the winner`;
/** Mends a career out of a file. */
export function sound(S) { const C = S.career; if (!C || !S.pros[ME] || !['pro', 'done'].includes(C.stage) || !C.caps) return false; for (const [k, d] of Object.entries({ feathers: 0, spent: 0, body: 80, calm: 50, fans: 0, starts: 0, titles: 0, majors: 0, finals: 0, dry: 0, played: 0, wins: 0, wait: 0 })) if (!Number.isFinite(C[k])) C[k] = d; for (const [k, d] of Object.entries({ perks: {}, miles: {}, reps: {}, told: {}, honours: [], ads: [], staff: [], goals: [], rows: [], rivalled: [0, 0] })) C[k] ??= d; C.tot = { ...T.zero(kind(S)), ...C.tot }; C.ads = C.ads.filter((i) => ADS[i]); C.staff = C.staff.filter((k) => STAFF[k]); hero(S).plus ??= {}; void adsOpen; return true; }
