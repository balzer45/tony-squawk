// What a career is made of besides the games: helpers, the nest, summers, the book of seasons, the greatest, the captain, a style of your own and a mentor.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as K from '../src/party/career.js';
import * as Life from '../src/party/careerLife.js';
import { TALKS } from '../src/party/careerTalks.js';
import { cleanCourt, courtCard } from '../src/party/hoopsCards.js';
import * as L from '../src/party/season.js';

const fresh = (o = {}) => { const S = K.newCareer({ seed: 'life', name: 'Tony', pos: 1, b: K.buildsFor(1)[1], second: 'make', games: 14, mins: 2, injuries: false, ...o }); K.scouted(S); K.draftNight(S); return S; }, year = (S) => { for (let i = 0; i < 400 && S.phase !== 'over'; i++) L.skip(S, 'one'); return K.summer(S); }, rich = (S, n = 99999) => { S.career.feathers = n; return S; };

test('people you hire cost feathers for every game and help with one thing each', () => {
  const S = rich(fresh()), C = S.career; assert.equal(Life.boost(C, 'drill'), 0); assert.ok(Life.hire(C, 'trainer') && Life.hire(C, 'trainer') && Life.hire(C, 'trainer')); assert.ok(!Life.hire(C, 'trainer'), 'three steps and no more'); assert.ok(Life.boost(C, 'drill') > 1); assert.equal(Life.upkeep(C), Life.PAY[2]); const was = C.xp.deadeye ?? 0; K.night(S, 'shoot'); const more = C.xp.deadeye - was; const S2 = fresh(); const w2 = S2.career.xp.deadeye ?? 0; K.night(S2, 'shoot'); assert.ok(more > (S2.career.xp.deadeye - w2) * 1.8, 'practice brings a good deal more'); assert.ok(Life.letGo(C, 'trainer')); assert.equal(Life.upkeep(C), 0); rich(S, 10); assert.ok(!Life.hire(C, 'press'), 'and nobody works for nothing');
});
test('the nest is built once, and a pond keeps you young for two more years', () => {
  const S = rich(fresh()), C = S.career; for (const id in Life.NEST) { assert.ok(Life.build(C, id), id); assert.ok(!Life.build(C, id), `${id} only once`); } assert.equal(Life.boost(C, 'age'), 2); const a = fresh(), b = fresh(); b.career.life.nest.pond = 1; for (const q of [a, b]) { q.birds.h0.age = 34; year(q); } const sum = (q) => q.career.caps.reduce((n, v) => n + v, 0); assert.ok(sum(b) > sum(a));
});
test('every season gets a page, once, and the flock has an opinion after every game', () => {
  const S = fresh(); year(S); const H = S.career.life.hist; assert.equal(H.length, 1); assert.equal(H[0].y, 1); assert.ok(H[0].line.length > 5 && /\d+-\d+/.test(H[0].rec)); assert.ok(S.career.life.feed.length > 3 && S.career.life.feed.length <= 8); for (const f of S.career.life.feed) assert.ok(!/[{}]|undefined/.test(f.text + f.who), f.text); K.summer(S); assert.equal(H.length, 1);
});
test('one thing every summer: a camp, an old legend, the national flock', () => {
  for (const id of Object.keys(Life.SUMMERS)) { const S = rich(fresh()); year(S); S.birds.h0.r = S.birds.h0.r.map(() => 90); const caps = S.career.caps.reduce((n, v) => n + v, 0), fans = S.career.fans, text = Life.goSummer(S, K.host, id); assert.ok(text.length > 20 && !/undefined|NaN/.test(text), `${id}: ${text}`); assert.equal(Life.goSummer(S, K.host, id), '', 'only one'); if (id === 'legend') assert.ok(S.career.caps.reduce((n, v) => n + v, 0) > caps); if (['nation', 'screen', 'give'].includes(id)) assert.ok(S.career.fans > fans); } const S = fresh(); year(S); S.birds.h0.r = S.birds.h0.r.map(() => 50); assert.equal(Life.goSummer(S, K.host, 'nation'), '', 'they only call the good ones');
});
test('twelve legends to pass, always the same ones, and you climb as you win', () => {
  const S = fresh(), at = () => Life.greats(S, K.host).findIndex((q) => q.me), names = () => Life.greats(S, K.host).filter((q) => !q.me).map((q) => q.name).join(); assert.equal(at(), 12); const n = names(); for (let y = 1; y < 9; y++) S.career.honours.push({ y, k: 'ring', text: 'Champions' }, { y, k: 'mvp', text: 'Best player' }); assert.ok(at() < 5); assert.equal(names(), n); assert.equal(new Set(n.split(',')).size, 12);
});
test('the captain is heard once a season', () => {
  const S = fresh(), C = S.career; assert.equal(K.captainSays(S, 'work'), ''); C.flags.captain = S.club; const sys = Object.keys(L.SYSTEMS).find((s) => s !== S.clubs[S.club].sys); assert.ok(K.canAsk(S)); assert.ok(K.captainSays(S, 'system', sys)); assert.equal(S.clubs[S.club].sys, sys); assert.ok(!K.canAsk(S)); assert.equal(K.captainSays(S, 'work'), ''); C.flags.said = 0; assert.match(K.captainSays(S, 'work'), /\d+ of them/);
});
test('your own style: any shot, and the takeover that your badges have opened', () => {
  const S = fresh(), C = S.career; assert.ok(K.style(S, 'form', 'high')); assert.ok(!K.style(S, 'form', 'nonsense')); C.xp = {}; C.crowned = {}; assert.ok(!K.style(S, 'take', 'shoot')); for (const id of K.GROUPS.shoot[2]) { C.crowned[id] = 2; C.xp[id] = 99999; } for (const id of K.GROUPS.guard[2]) { C.crowned[id] = 2; C.xp[id] = 99999; } assert.ok(K.style(S, 'take', 'shoot')); assert.ok(K.style(S, 'two', 'guard')); assert.ok(!K.style(S, 'two', 'shoot'), 'two different ones'); assert.deepEqual(L.cardOf(S.birds.h0, S).style, { form: 'high', take: 'shoot', two: 'guard' }); const q = courtCard(cleanCourt(JSON.parse(JSON.stringify(K.courtOf(S))))); assert.deepEqual(q.style, { form: 'high', take: 'shoot', two: 'guard' }); assert.deepEqual(cleanCourt({ ...K.courtOf(S), style: { form: '__proto__', take: 7, two: 'guard' } }).style, { form: 'plain', take: '', two: '' });
});
test('a mentor gives a new career a better start, and a famous one a crown as well', () => {
  const a = fresh(), b = fresh({ mentor: { id: 'x', name: 'Old Gus', n: 120 } }); assert.ok(b.career.feathers > a.career.feathers + 500); assert.equal(b.career.crowns, a.career.crowns + 1); assert.equal(b.career.mentor.name, 'Old Gus');
});
test('every story can be told, and every answer answers', () => {
  const S = fresh(), x = { ...K.around(S), last: { s: [1, 30, 30], won: false } }; for (const [id, T] of Object.entries(TALKS)) { const all = [T.who(x), T.text(x), ...T.say.flatMap((q) => [q[0], q[1](x)])]; for (const t of all) assert.ok(typeof t === 'string' && t.length && !/undefined|NaN/.test(t), `${id}: ${t}`); assert.equal(typeof !!T.when(x), 'boolean'); } assert.ok(Object.keys(TALKS).length > 40);
});
test('a career from before any of this opens, plays on and is not poorer', () => {
  const S = fresh(), f = S.career.feathers; for (const k of ['life', 'mentor', 'style']) delete S.career[k]; const R = L.reviveLeague(JSON.parse(JSON.stringify(S))); assert.ok(R); assert.equal(R.career.feathers, f); L.skip(R, 'one'); assert.ok(R.career.life.feed.length); R.career.life = { staff: { trainer: 99, nobody: 2 }, nest: 'x', hist: [null, { y: 1, line: [['a']] }], feed: [3], medals: [-5, 'x'] }; const Q = L.reviveLeague(JSON.parse(JSON.stringify(R))); assert.equal(Q.career.life.staff.trainer, 3); assert.ok(!Q.career.life.staff.nobody); assert.deepEqual(Q.career.life.medals, [0, 0, 0]); year(Q); assert.ok(Q.career.year);
});
test('the playoffs go on after a file has been opened in the middle of them, as often as you like', () => {
  const S0 = fresh(); let S = JSON.parse(JSON.stringify(S0)); for (let i = 0; i < 400 && S.phase !== 'playoffs'; i++) L.skip(S, 'one'); const plain = JSON.parse(JSON.stringify(S)); S = L.reviveLeague(plain); let n = 0; while (S.phase === 'playoffs' && n++ < 60) { L.skip(S, 'one'); S = L.reviveLeague(JSON.parse(JSON.stringify(S))); assert.ok(S); for (const q of S.out.live) assert.ok(S.out.all[S.out.round].includes(q), 'the same series in both places'); } assert.equal(S.phase, 'over'); assert.ok(S.out.all.flat().every((q) => q.won && S.clubs[q.won])); assert.ok(S.out.champ);
});
test('a file that had already lost its bracket finds its way to a champion', () => {
  const S = fresh(); for (let i = 0; i < 400 && !(S.phase === 'playoffs' && S.out.round === 1); i++) L.skip(S, 'one'); const B = JSON.parse(JSON.stringify(S)); for (const q of B.out.all[0]) { q.won = null; q.wa = q.wb = 0; } for (const q of B.out.all[1]) q.a = q.b = null; B.out.live = B.out.all[1].map((q) => ({ ...q })); const R = L.reviveLeague(B); assert.ok(R.out.live.every((q) => R.clubs[q.a] && R.clubs[q.b])); for (let i = 0; i < 60 && R.phase === 'playoffs'; i++) L.skip(R, 'one'); assert.equal(R.phase, 'over');
});
