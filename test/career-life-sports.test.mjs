// The life around a career in the other sports: the same helpers, nest, summers and books as in basketball, five steps for every specialty, and old files that go on.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as Life from '../src/party/careerLife.js';
import * as K from '../src/party/sportCareer.js';
import { SPORTS } from '../src/party/sportKinds.js';
import * as L from '../src/party/sportLeague.js';
import { SPORT_TALKS } from '../src/party/sportTalks.js';
import * as T from '../src/party/tour.js';
import * as TK from '../src/party/tourCareer.js';
import { TOURS } from '../src/party/tourKinds.js';
import { TOUR_TALKS } from '../src/party/tourTalks.js';

const league = (sport, o = {}) => { const S = K.newCareer({ sport, seed: 'life', name: 'Tony', games: +Object.keys(SPORTS[sport].long)[0], clock: SPORTS[sport].clock0, injuries: false, ...o }); K.answerLetter(S, 1); Object.defineProperty(S, 'after', { value: K.careerNight, enumerable: false }); return S; };
const year = (S) => { for (let i = 0; i < 400 && S.phase !== 'over'; i++) { L.skip(S, 'one'); if (S.career.talk) K.reply(S, 0); } return K.summer(S); };
const tour = (kind, o = {}) => TK.newCareer({ tour: kind, seed: 'life', name: 'Tony', level: 1, len: TOURS[kind].len0, build: 0, ...o }), yearOn = (S) => { for (let i = 0; i < 900 && S.phase !== 'over'; i++) { if (S.ev) { T.play(S); TK.careerNight(S); } else if (S.career.body < 34 || T.entry(S, 'h0').length > 1) TK.rest(S); else { T.enter(S, ['h0']); T.settleIn(S); } if (S.career.talk) TK.reply(S, 0); } return TK.summer(S); };

for (const sport of Object.keys(SPORTS)) test(`${SPORTS[sport].name}: a year leaves a page, posts and points, and the summer brings something`, () => {
  const S = league(sport), C = S.career; C.feathers = 9000; for (const id of ['trainer', 'press', 'mind', 'manager']) assert.ok(Life.hire(C, id)); for (const id of ['hall', 'pond']) assert.ok(Life.build(C, id)); const caps = { ...C.caps }; year(S); assert.equal(C.life.hist.length, 1); const h = C.life.hist[0]; assert.ok(h.line.every((q) => q.length === 2 && q[1] && !/undefined|NaN/.test(q[1])), JSON.stringify(h)); assert.ok(C.life.feed.length > 1 && C.life.feed.every((f) => !/undefined|NaN|[{}]/.test(f.text)));
  assert.ok(Life.goSummer(S, K.host, 'legend')); assert.ok(Object.keys(caps).some((k) => C.caps[k] > caps[k])); assert.equal(Life.goSummer(S, K.host, 'camp'), ''); assert.ok(Number.isFinite(K.legacy(S))); const G = Life.greats(S, K.host); assert.equal(G.length, 13); assert.ok(G.at(-1).me);
  const R = L.revive(JSON.parse(JSON.stringify(S))); assert.ok(K.sound(R)); assert.deepEqual(R.career.life, C.life);
});
for (const kind of Object.keys(TOURS)) test(`${TOURS[kind].name}: a year on tour leaves a page, and nobody offers a table for a team that is not there`, () => {
  const S = tour(kind), C = S.career; yearOn(S); assert.equal(C.life.hist.length, 1); assert.ok(C.life.hist[0].line.every((q) => !/undefined|NaN/.test(q[1]))); assert.ok(C.life.feed.length > 2); const calm = C.calm; assert.ok(Life.goSummer(S, TK.host, 'holiday')); assert.ok(C.calm > calm && C.chem === undefined && C.trust === undefined); assert.ok(Number.isFinite(TK.legacy(S))); assert.equal(Life.greats(S, TK.host).length, 13); const R = JSON.parse(JSON.stringify(S)); assert.ok(TK.sound(R)); assert.deepEqual(R.career.life, C.life); S.career.life.sum = 0; assert.ok(!/NaN/.test(Life.goSummer(S, TK.host, 'give'))); assert.ok(C.trust === undefined);
});
test('five steps for every specialty, each harder than the last, and never more than twelve points on a skill', () => {
  for (const X of [...Object.values(SPORTS), ...Object.values(TOURS)]) for (const [id, P] of Object.entries(X.perks)) { const M = Life.marksOf(P); assert.equal(M.length, 5); M.forEach((n, i) => assert.ok(!i || n > M[i - 1], `${id} ${M}`)); assert.ok(X.skills[P[1]], `${id} helps ${P[1]}`); for (let at = 0; at <= 5; at++) assert.ok(!/undefined|NaN/.test(Life.stepWord(P, 3, at, 'speed'))); } const all = Life.plusOf(SPORTS.park.perks, () => 5); assert.ok(Object.values(all).every((n) => n <= 12 && n > 0));
});
test('stories fit every sport, and the captain is heard once a year', () => {
  const S = league('pitch'), x = { ...K.around(S), last: { n: 8, s: {} } }, Q = tour('ace'), y = TK.around(Q); for (const [TALKS, z] of [[SPORT_TALKS, x], [TOUR_TALKS, y]]) for (const [id, W] of Object.entries(TALKS)) { void W.when(z); for (const t of [W.who(z), W.text(z), ...W.say.flatMap((q) => [q[0], q[1](z)])]) assert.ok(typeof t === 'string' && t && !/undefined|NaN|basket|hoop/i.test(t), `${id}: ${t}`); }
  assert.equal(K.captainSays(S), ''); S.career.flags.captain = S.club; assert.match(K.captainSays(S), /\d+ of them/); assert.equal(K.captainSays(S), ''); S.career.talk = 'captain'; assert.match(K.reply(S, 1).did.join(), /\+1/); Q.career.talk = 'film1'; assert.ok(TK.reply(Q, 0)); assert.equal(Q.career.flags.film, 1);
});
test('careers from before any of this open and go on, in a league and on tour', () => {
  const S = league('floot'); delete S.career.life; delete S.career.mentor; const R = L.revive(JSON.parse(JSON.stringify(S))); assert.ok(K.sound(R)); R.after = null; L.skip(R, 'one'); K.careerNight(R); year(Object.defineProperty(R, 'after', { value: K.careerNight, enumerable: false })); assert.equal(R.career.life.hist.length, 1); const Q = JSON.parse(JSON.stringify(tour('tee'))); delete Q.career.life; delete Q.career.flags; assert.ok(TK.sound(Q)); yearOn(Q); assert.equal(Q.career.life.hist.length, 1);
  const M = { id: 'a', name: 'Old Gus', n: 90 }; assert.ok(league('park', { mentor: M }).career.feathers > 600); assert.ok(tour('ten', { mentor: M }).career.feathers > 600);
});
test('whoever plays alone always has three answers', () => { for (const [id, W] of Object.entries(TOUR_TALKS)) assert.equal(W.say.length >= 3, true, id); });
test('the goals of a game fit the place, differ, and change from game to game', () => {
  for (const sport of Object.keys(SPORTS)) for (const pos of SPORTS[sport].hero) { const S = league(sport), seen = new Set(); K.hero(S).pos = pos;
    for (S.day = 0; S.day < 40; S.day++) { const W = K.tonight(S); assert.equal(W, K.tonight(S), 'asked twice, the same goals'); assert.equal(W.length, 3); assert.equal(new Set(W.map((q) => q.k)).size, 3); assert.ok(W.filter((q) => q.max).length < 2); for (const q of W) { assert.ok(SPORTS[sport].cols.includes(q.k), `${sport} ${pos} ${q.k}`); assert.ok(!/%|undefined|NaN/.test(q.text)); seen.add(q.k); } } assert.ok(seen.size > 3, `${sport} ${pos}: ${seen.size}`); }
  assert.ok(K.wishMet({ k: 'so', n: 0, max: 1 }, { so: 0 })); assert.ok(!K.wishMet({ k: 'so', n: 0, max: 1 }, { so: 1 })); assert.ok(K.wishMet({ k: 'h', n: 1 }, { h: 2 })); assert.ok(!K.wishMet({ k: 'h', n: 1 }, {})); assert.ok(K.wishMet({ k: 'so', n: 1, max: 1 }, { so: 3 }, 3), 'one strikeout in three innings is one'); assert.ok(!K.wishMet({ k: 'so', n: 1, max: 1 }, { so: 6 }, 3));
});
test('a coach leans towards a bird who is better than the others in that place', () => {
  for (const sport of Object.keys(SPORTS)) { const S = league(sport), p = K.hero(S), low = K.due(S); for (const k of Object.keys(p.r)) p.r[k] = 99; assert.ok(K.due(S) > low, sport); assert.ok(low >= 40 && K.due(S) <= 70); }
});
test('on tour: every goal can be met by a round that was played, and by nothing else', () => {
  const B = TOURS, bird = (o) => ({ team: 0, ...o });
  { const a = bird({ stat: { ace: 1, win: 5, hot: 1, save: 1 } }), b = { team: 1, stat: { ace: 0, win: 4, hot: 0, save: 0 } }, s = { goals: [2, 1], birds: [a, b] }, t = B.ace.book(s, a), u = B.ace.book(s, b); assert.deepEqual([t.w, t.clear, t.more, t.both, t.show], [1, 1, 1, 1, 1]); assert.deepEqual([u.w, u.clear, u.more, u.both, u.show], [0, 0, 0, 0, 0]); }
  { const a = { card: [3, 4, 5] }, b = { card: [6, 4, 5] }, s = { round: { from: 0 }, birds: [a, b] }, t = B.tee.book(s, a, () => 4), u = B.tee.book(s, b, () => 4); assert.deepEqual([t.even, t.start, t.last, t.twice, t.best], [1, 1, 0, 1, 1]); assert.deepEqual([u.even, u.start, u.last, u.twice, u.best], [0, 0, 0, 0, 0]); }
  { const a = { pts: [900, 800, 860] }, b = { pts: [600, 700, 700] }, c = { pts: [700, 900, 800] }, d = { pts: [800, 790, 800] }, s = { birds: [a, b, c, d] }, t = B.ten.book(s, a), u = B.ten.book(s, b); assert.deepEqual([t.steady, t.open, t.close, t.mean, t.three, t.most], [1, 1, 1, 1, 1, 1]); assert.deepEqual([u.steady, u.open, u.close, u.mean, u.three, u.most], [0, 0, 0, 0, 0, 0]); }
  const wrote = { ace: B.ace.book({ goals: [0, 0], birds: [] }, bird({ stat: { ace: 0, win: 0, hot: 0, save: 0 } })), tee: B.tee.book({ round: { from: 0 }, birds: [] }, { card: [4] }, () => 4), ten: B.ten.book({ birds: [] }, { pts: [1] }) };
  for (const [id, X] of Object.entries(B)) { assert.ok(X.wishes.length > 8, id); for (const [k, n, text, many] of X.wishes) { assert.ok(Number.isFinite(wrote[id][k]), `${id} ${k}`); assert.equal(many !== undefined, text.includes('%'), text); if (!many) assert.equal(n, 1); } }
});
