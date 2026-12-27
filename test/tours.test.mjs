// Tours in Flamin-Ace, Flamingolf and the Beakathlon: years, careers, and real rounds on the court, the course and in the stadium.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { TOURS, tourOf } from '../src/party/tourKinds.js';
import { TOUR_TALKS } from '../src/party/tourTalks.js';
import * as T from '../src/party/tour.js';
import * as C from '../src/party/tourCareer.js';
import { rollDone } from '../src/party/rollLevels.js';
import { overPar } from '../src/party/golf.js';
import { adsOpen, takeAd } from '../src/party/sportCareer.js';

const IDS = Object.keys(TOURS), us = [{ name: 'Tony', level: 78 }, { name: 'Pal', level: 88 }], copy = (S) => JSON.parse(JSON.stringify(S));
const GOOD = /^([a-z]{4,8}-)?(season|career)$/;   // what the server takes, see saves.mjs
test('every tour belongs to a game, has its big weeks, and its files are taken by the server', () => {
  for (const k of IDS) { const X = TOURS[k]; assert.equal(tourOf(X.game), k); assert.equal(X.calendar.filter((c) => c[1] === 'major').length, 4, k); assert.equal(X.calendar.at(-1)[1], 'finals'); assert.ok(X.lens.some((l) => l[0] === X.len0)); for (const m of ['season', 'career']) assert.match(`${X.file}-${m}`, GOOD); for (const P of Object.values(X.perks)) assert.ok(X.skills[P[1]]); for (const [, ks] of Object.values(X.groupsOf)) for (const s of ks) assert.ok(X.skills[s]); assert.deepEqual(Object.keys(X.weigh).sort(), Object.keys(X.skills).sort()); }
});
test('six years run by themselves, with whole fields, points that last a year, and files that come back as they were', () => {
  for (const tour of IDS) {
    let S = T.newTour({ tour, seed: 'years' }); T.seat(S, us); const X = TOURS[tour], n = X.calendar.length, ones = new Set();
    for (let y = 1; y <= 6; y++) { assert.equal(S.year, y); T.skip(S, 'year'); assert.equal(S.phase, 'over'); assert.equal(S.log.length, n); assert.equal(Object.values(S.pros).reduce((a, p) => a + p.titles, 0), n); ones.add(S.prize.one); for (const p of Object.values(S.pros)) { assert.ok(Object.keys(p.pts).every((i) => i >= 0 && i < n)); assert.ok(T.points(p) >= 0); } S = T.revive(copy(S)); assert.ok(S); assert.ok(T.newYear(S)); assert.equal(Object.keys(S.pros).length, X.pros + 2); }
    assert.ok(ones.size > 1, `${tour}: the same number one for six years`);
  }
});
test('a tournament can be saved in the middle and goes on the same way', () => {
  for (const tour of IDS) { const S = T.newTour({ tour, seed: 'mid' }); T.seat(S, us.slice(0, 1)); S.pros.h0.r = Object.fromEntries(Object.keys(S.pros.h0.r).map((k) => [k, 97])); T.enter(S, ['h0']); T.settleIn(S); T.play(S); const R = T.revive(copy(S)); for (const q of [S, R]) { let i = 0; while (q.ev && i++ < 20) T.play(q); assert.equal(q.ev, null); } assert.equal(S.last.champ, R.last.champ); assert.deepEqual(T.ranking(S).map((p) => p.id), T.ranking(R).map((p) => p.id)); }
});
test('draws hold everybody once, the seeds are kept apart, two players of one computer can both enter', () => {
  const S = T.newTour({ tour: 'ace', seed: 'draw' }); T.seat(S, us); S.week = 1; for (const id of S.me) S.pros[id].pts = { 0: 5000 }; T.enter(S, S.me); assert.equal(S.ev.slots.length, 32); assert.equal(new Set(S.ev.slots).size, 32); const at = (i) => S.ev.slots.indexOf(S.ev.seeds[i]) >> 4; assert.notEqual(at(0), at(1)); let i = 0; while (S.ev && i++ < 40) T.play(S); assert.equal(Object.keys(S.last.us).length, 2);
});
test('who is far down has to qualify, and who loses there is out', () => {
  let lost = 0, won = 0; for (let k = 0; k < 14; k++) { const S = T.newTour({ tour: 'ace', seed: `q${k}` }); T.seat(S, [{ name: 'Tony', level: 62 }]); S.week = 1; assert.equal(T.entry(S, 'h0'), 'q'); T.enter(S, ['h0']); assert.equal(S.ev.r, -1); T.play(S); if (S.ev) { won++; assert.ok(S.ev.slots.includes('h0')); } else { lost++; assert.equal(S.last.us.h0.place, 99); } assert.equal(S.last?.ev?.slots?.length ?? S.ev.slots.length, 32); } assert.ok(lost > 0 && won > 0, `${won} ${lost}`);
});
test('a cut, a playoff and the best eight', () => {
  const S = T.newTour({ tour: 'tee', seed: 'cut' }); T.seat(S, us); let off = 0; for (let y = 0; y < 8; y++) { while (S.phase !== 'over') { const last = S.week === TOURS.tee.calendar.length - 1; T.enter(S, S.me.filter((id) => T.entry(S, id) === '')); if (last) assert.equal(S.ev.rows.length, 8); T.settleIn(S); for (let i = 0; S.ev && i < 30; i++) T.play(S); assert.equal(S.ev, null); if (S.last.ev.shots) off++; const E = S.last.ev; assert.equal(T.places(S, E)[0][0].id, S.last.champ); if (!last) assert.ok(E.rows.some((q) => q.out)); } T.newYear(S); } assert.ok(off > 3, `${off} playoffs`);
});
test('a career goes from the bottom to the top and ends, with every talk answered', () => {
  for (const tour of IDS) {
    let S = C.newCareer({ tour, seed: 'life', name: 'Jeans', build: 0 }), talks = 0, guard = 0; const start = T.rankOf(S, 'h0'); assert.ok(T.overall(S, S.pros.h0) < 66);
    while (S.career.stage === 'pro' && guard++ < 3000) {
      const c = S.career; if (C.talkNow(S)) assert.ok(C.reply(S, talks++ % 3).text); if (S.phase === 'over') { const Y = C.summer(S); assert.equal(Y.goals.length, 4); assert.equal(C.summer(S), null); if (C.mustStop(S)) { assert.ok(!C.nextYear(S)); assert.ok(C.retire(S)); break; } assert.ok(C.nextYear(S)); S = T.revive(copy(S)); assert.ok(C.sound(S)); continue; }
      if (C.canNight(S)) assert.ok(C.evening(S, c.body < 50 ? 'sleep' : Object.keys(C.NIGHTS(S))[S.week % 2])); for (const k of Object.keys(c.caps)) while (C.raise(S, k)); for (const [i] of adsOpen(c)) takeAd(S, i); if (S.year === 3 && !c.staff.length) for (const id of Object.keys(C.STAFF)) C.hire(S, id);
      if (S.ev) { const W = C.tonight(S); for (const w of W) assert.ok(w.text && !w.text.includes('%')); T.play(S); C.careerNight(S); } else if (c.body < 34 || T.entry(S, 'h0').length > 1) assert.ok(C.rest(S)); else { T.enter(S, ['h0']); T.settleIn(S); } for (const v of [c.body, c.calm]) assert.ok(v >= 0 && v <= 100); assert.ok(c.feathers >= 0 && Number.isFinite(c.feathers));
    }
    assert.equal(S.career.stage, 'done', tour); assert.ok(S.pros.h0.best < start && S.pros.h0.best <= 5, `${tour}: best ${S.pros.h0.best}`); assert.ok(S.career.titles > 3); assert.ok(C.legacy(S) >= 25); assert.ok(talks > 12); assert.ok(JSON.stringify(S).length < 160e3);
  }
  const x = { me: 'A', coach: 'B', agent: 'C', rival: 'D', rivalRank: 3, rank: 4, age: 20, year: 1, C: {}, S: {} }; for (const [id, Q] of Object.entries(TOUR_TALKS)) { assert.equal(Q.say.length, 3, id); assert.ok(Q.text(x) && Q.who(x)); for (const q of Q.say) assert.ok(q[1](x)); }
});
test('whoever has nothing to play takes over a rival, or watches', () => {
  for (const tour of IDS) { const S = T.newTour({ tour, seed: 'idle' }), hs = [0, 1, 2].map((i) => ({ name: `P${i}`, key: `P${i}`, human: i, look: {}, mods: {} })); T.seat(S, hs.map((h) => ({ name: h.name, level: 75 }))); T.enter(S, ['h1']); T.settleIn(S); const n = tour === 'ace' ? 2 : 3, M = T.fieldOf(S, hs).birds, mine = M.find((b) => b.bird === 'h1'); assert.equal(mine.human, 1); assert.equal(M.filter((b) => b.human >= 0).length, n); assert.equal(new Set(M.map((b) => b.bird)).size, M.length); S.watch = true; assert.equal(T.fieldOf(S, hs).birds.filter((b) => b.human >= 0).length, 1); }
});
test('a match the clock cuts short still has a winner', () => { const S = T.newTour({ tour: 'ace', seed: 'even' }); T.seat(S, us.slice(0, 1)); T.enter(S, ['h0']); const { a, b } = T.due(S).match, stat = { ace: 0, win: 3, hot: 0, save: 0 }, B = T.booked(S, { goals: [1, 1], pts: [2, 3], birds: [{ bird: a, team: 0, stat }, { bird: b, team: 1, stat }] }); assert.deepEqual(B.match.score, [1, 2]); assert.equal(B.match.w, 1); assert.equal(B.match.b.w, 1); });
test('broken files are turned away or mended', () => { for (const raw of [null, '{', {}, { v: 1, tour: 'ace' }, { v: 1, tour: 'nope', pros: {}, me: [], phase: 'free', week: 0 }]) assert.equal(T.revive(raw), null); const S = T.newTour({ tour: 'tee', seed: 'b' }); T.seat(S, us); T.enter(S, S.me); S.ev.rows[3].id = 'p999'; const R = T.revive(copy(S)); assert.equal(R.phase, 'free'); assert.equal(R.ev, null); });
/** A round as it is played on the screen, with computers in every seat. */
const stage = (S, humans) => { const D = T.due(S), M = T.fieldOf(S, humans), game = TOURS[S.tour].game, s = new PartySim(game, M.birds.map((b) => ({ ...b, human: -1, skill: b.skill ?? 0.6 })), { seed: 'real', skill: 0.5, extra: T.extraOf(S) }); let i = 0; while (s.phase !== 'done' && i++ < 200000) s.step([]); assert.ok(s.phase === 'done', `${game} never ended`); return [D, T.booked(S, s), s]; };
for (const tour of IDS) test(`${tour}: a real round counts exactly as it was played`, () => {
  const S = C.newCareer({ tour, seed: 'real', name: 'Jeans', build: 0 }), X = TOURS[tour]; if (tour !== 'ten') S.len = X.lens[0][0]; T.enter(S, ['h0']); T.settleIn(S); C.tonight(S); const [D, B, s] = stage(S, [{ name: 'Jeans', key: 'P1', human: 0, look: {}, mods: {} }]); assert.equal(new Set(s.birds.map((b) => b.name)).size, s.birds.length); assert.equal(s.birds[0].bird, 'h0');
  if (D.match) { assert.equal(s.birds.length, 2); assert.equal(Math.max(...B.match.score) >= 7, true); } else { assert.equal(s.birds.length, X.group); for (const b of s.birds) assert.equal(X.count(B.rows[b.bird]), tour === 'tee' ? overPar(s, b) : b.pts.reduce((a, v) => a + v, 0)); if (tour === 'tee') assert.ok(Object.values(B.rows).every((r) => r.holes === 3)); }
  assert.equal(rollDone({}, s), null); T.play(S, B); const g = C.careerNight(S, true); assert.ok(g.paid > 0); assert.equal(g.aims.length, 3); assert.equal(S.pros.h0.t.m, 1); if (D.match) assert.deepEqual(D.match.s, B.match.score); else { const E = S.ev ?? S.last.ev; assert.equal(E.rows.find((q) => q.id === 'h0').by[0], X.count(B.rows.h0)); }
});
test('a playoff hole on the course decides between the ones in front', () => {
  const S = T.newTour({ tour: 'tee', seed: 'po' }); T.seat(S, us.slice(0, 1)); T.enter(S, ['h0']); T.settleIn(S); T.play(S); const E = S.ev; E.playoff = ['h0', E.rows.find((q) => q.id !== 'h0').id]; for (const q of E.rows) if (E.playoff.includes(q.id)) Object.assign(q, { n: -40, out: false }); E.r = 2; const [, B, s] = stage(S, [{ name: 'Tony', key: 'P1', human: 0, look: {}, mods: {} }]); assert.equal(s.birds.length, 2); assert.equal(Object.keys(B.shoot).length, 2); T.play(S, B); let i = 0; while (S.ev && i++ < 30) T.play(S); assert.ok(E.playoff === null); assert.equal(S.last.champ, E.rows.find((q) => q.won).id);
});
