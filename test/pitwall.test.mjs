// The team behind the formula championship: cost cap, wind tunnel, engine parts, grid penalties and drivers as in the 2026 rulebook; the television graphics; and the pit stop done by hand.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/motor/champ.js';
import * as Q from '../src/motor/factory.js';
import { codesOf, newsOf } from '../src/motor/tv.js';
import { TEAMS } from '../src/motor/crews.js';
import { PartySim } from '../src/party/PartySim.js';
import { cleanCars } from '../src/motor/garage.js';

const O = { seed: 'WALL', games: 10, grid: 11, far: 'laps5', sky: 'dry', start: 'middle', level: 1, teams: [4] }, make = (x = {}) => C.newChamp({ ...O, ...x }, ['Ann']);
test('the wind tunnel follows the table of the rulebook, and changes to this year\'s order at half time', () => {
  assert.deepEqual(Array.from({ length: 11 }, (_, i) => Q.shareOf(i + 1)), [70, 75, 80, 85, 90, 95, 100, 105, 110, 115, 115]); const S = make(), first = S.hq.prior[0]; assert.equal(Q.runsFor(S, first), 672); for (let i = 0; i < 5; i++) C.workOut(S); assert.ok(S.hq.mid); assert.deepEqual(S.hq.mid.length, 11); assert.equal(Q.runsFor(S, S.hq.mid[0]), 672); assert.equal(S.hq.T[4].runs, 0);
});
test('nobody gets more money, runs or workshops than there are, and an upgrade arrives when promised', () => {
  const S = make(), F = S.hq.T[4]; assert.ok(Q.order(S, 4, 'floor')); assert.equal(Q.hurdle(S, 4, 'floor'), 'In the works'); assert.ok(Q.order(S, 4, 'weight')); assert.equal(Q.order(S, 4, 'crew'), false); assert.equal(Q.costs(F), Q.RUNNING + 12); C.workOut(S); assert.equal(F.lv.floor, 1); assert.equal(F.lv.weight, 1); assert.ok(F.news.length >= 2);
  F.runs = 1e4; assert.match(Q.hurdle(S, 4, 'floor'), /wind tunnel/); F.up = 90; assert.match(Q.hurdle(S, 4, 'crew'), /cap/);
  for (const games of [5, 10, 24]) for (const seed of ['a', 'b', 'c']) { const T = make({ seed, games, teams: [null] }); T.hq.auto.ups = true; for (let y = 0; y < 2; y++) { while (!C.over(T)) { C.workOut(T); for (const t of T.grid) assert.ok(T.hq.T[t].runs <= Q.runsFor(T, t) || C.over(T)); } for (const t of T.grid) assert.ok(Q.overBy(T.hq.T[t]) <= 0, `${games} ${seed} ${t}`); C.newYear(T); } }
});
test('too much money spent: a small breach costs next year, a big one costs points now', () => {
  for (const [over, cut] of [[2, 0], [10, 1]]) { const S = make({ games: 5 }); for (let i = 0; i < 4; i++) C.workOut(S); const F = S.hq.T[4], had = C.builders(S).find((b) => b.team === 4).pts; F.up = Q.CAP - Q.RUNNING + over; F.bill = 0; C.workOut(S); const B = C.builders(S).find((b) => b.team === 4); assert.equal(B.cut > 0, !!cut); if (cut) assert.ok(B.pts <= Math.max(0, had + 43 - 10)); C.newYear(S); assert.ok(S.hq.T[4].cap < Q.CAP); assert.ok(S.hq.T[4].trim >= 10); assert.ok(C.revive(JSON.parse(JSON.stringify(S))).hq.T[4].trim >= 10); }
});
test('engine parts: one too many costs ten places, the next five, and the extra one of the first year is gone in the second', () => {
  const S = make(), t = 4; assert.equal(Q.allowed(S, 'ice'), 4); assert.equal(Q.allowed(S, 'store'), 3); assert.deepEqual([1, 2, 3, 4].map(() => Q.fitNew(S, t, 0, 'store')), [0, 0, 10, 5]); assert.equal(S.hq.drop['4/0'], 15); assert.deepEqual(C.readied(S, ['4/0', '4/1']).drop, [15, 0]); C.workOut(S); assert.ok(!S.hq.drop['4/0']); while (!C.over(S)) C.workOut(S); C.newYear(S); assert.equal(Q.allowed(S, 'ice'), 3); assert.equal(S.hq.T[t].box[0].store.n, 1);
});
test('the grid with penalties, as the sporting rules build it', () => {
  assert.deepEqual(Q.demote([1, 2, 3, 4, 5, 6, 7, 8, 9, 10], { 1: 5, 2: 10, 3: 20 }), [4, 5, 6, 7, 8, 1, 9, 10, 2, 3]); assert.deepEqual(Q.demote([1, 2, 3, 4, 5, 6], { 1: 3, 2: 2 }), [3, 4, 1, 2, 5, 6]);
  for (let i = 0; i < 400; i++) { const n = 4 + (i % 19), L = Array.from({ length: n }, (_, q) => q), drop = {}; for (const q of L) if ((q * 7 + i) % 5 === 0) drop[q] = [5, 10, 15, 20][(q + i) % 4]; const G = Q.demote(L, drop); assert.equal(new Set(G).size, n); for (const q of L) if (!drop[q]) assert.ok(G.indexOf(q) <= q, 'nobody without a penalty loses a place'); }
});
test('a new second driver: points stay with whoever scored them and count for the constructor; four drivers at most', () => {
  const S = make(); for (let i = 0; i < 3; i++) C.workOut(S); const id = '4/0', pts = S.drivers[id].pts, sum = C.builders(S).find((b) => b.team === 4).pts, was = C.nameOf(S, id), table = C.builders(S).map((b) => b.team), pick = () => Q.market(S, 4, table).find((q) => q.come); assert.ok(Q.sign(S, id, pick(), was)); assert.notEqual(C.nameOf(S, id), was); assert.equal(S.drivers[id].pts, 0); assert.equal(C.builders(S).find((b) => b.team === 4).pts, sum); assert.equal(C.drivers(S).find((d) => d.name === was).pts, pts); assert.equal(C.crewed(S, [id])[0].length, 4);
  assert.ok(Q.sign(S, id, pick(), C.nameOf(S, id))); assert.equal(Q.sign(S, id, pick(), 'x'), false); assert.equal(Q.sign(S, S.seats[0], pick(), 'x'), false); const T = C.revive(JSON.parse(JSON.stringify(S))); assert.equal(C.drivers(T).length, C.drivers(S).length); while (!C.over(T)) C.workOut(T); C.newYear(T); assert.equal(C.drivers(T).length, 22); assert.notEqual(C.nameOf(T, id), was);
});
test('a championship from before there were teams to run still opens, with its points', () => { const S = make(); for (let i = 0; i < 4; i++) C.workOut(S); const old = JSON.parse(JSON.stringify(S)); delete old.hq; const T = C.revive(old); assert.ok(Q.sane(T)); assert.deepEqual(C.drivers(T).map((d) => d.pts), C.drivers(S).map((d) => d.pts)); C.workOut(T); assert.equal(T.at, 5); });

const field = (n, cars) => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, name: `Bird ${i}`, human: i ? -1 : 0, mods: {}, look: {}, skill: 0.5, ...(i ? {} : { cars: cleanCars(cars) }) })), race = (cars, car = {}) => { const s = new PartySim('formula', field(6, cars), { seed: 'pit', extra: { car: { venue: 'spielberg', laps: 5, field: 6, damage: 0, drama: false, ...car } } }); s.film = 0.01; for (let i = 0; i < 90 && s.flag !== 'plan'; i++) s.step([]); return s; };
test('upgrades reach the car, penalties the grid, and a worn out part stops it', () => {
  const line = [[4, 1], [4, 0], [1, 0], [1, 1], [2, 0], [2, 1]], dev = line.map((_, i) => (i ? [0, 0, 0, 0, 0, 0] : [5, 5, 5, 5, 5, 0])), a = race({}, { line, dev: line.map(() => [0, 0, 0, 0, 0, 0]) }), b = race({}, { line, dev, drop: [20, 0, 0, 0, 0, 0], halt: [0, 0.2, 0, 0, 0, 0] }), A = a.birds[0].mind.spec, B = b.birds[0].mind.spec;
  assert.ok(B.cla > A.cla && B.cda < A.cda && B.mass === A.mass - 15 && B.wearLife < A.wearLife); assert.equal(B.mass, 768); assert.equal(b.birds[0].from, 6); assert.equal(b.birds[0].dropped, 20); for (const q of b.birds) if (q.book) q.book.ready = true; b.self = true; for (let i = 0; i < 60 * 200 && !b.birds[1].dnf; i++) { b.birds[0].mind.idle = 0; b.step([]); } assert.ok(b.birds[1].dnf); assert.ok(b.birds[1].run < b.track.len * 1.6);
});
/** A stop with so many taps a second. */
function stop(cars, rate, owed = 0, quick = 0) { const s = race(cars), b = s.birds[0]; b.book.ready = true; b.mind.quick = quick; s.step([]); s.self = true; for (let i = 0; i < 60 * 40; i++) { b.mind.idle = 0; s.step([]); } b.pitReq = true; if (owed) { b.owed = b.pen = owed; } let t = 0, n = 0; for (let i = 0; i < 60 * 150; i++) { b.mind.idle = 0; const on = b.job && rate && (n++ * rate) / 60 % 1 < 0.5; s.step([{ jump: !!on }]); if (b.job) t += 1 / 60; else if (t) return { t, all: t, tire: b.tire, kinds: b.kinds.length, pen: b.pen, done: b.stops }; } return null; }
test('the pit stop by hand: idle is slow, a steady thumb is as good as the crew, a quick one better, and nobody is unreal', () => {
  const T = [0, 3, 6, 9, 15].map((r) => stop({ pit: 'mash' }, r)); for (const q of T) { assert.ok(q); assert.equal(q.kinds, 2); } const t = T.map((q) => q.t); for (let i = 1; i < 5; i++) assert.ok(t[i] <= t[i - 1] + 0.02, t.join()); assert.ok(t[0] > 3.4 && t[0] < 3.8 + 4.5, t.join()); assert.ok(t[2] > 2.1 && t[2] < 2.7, t.join()); assert.ok(t[4] >= 1.84 && t[4] < 2.1, t.join());
  const crew = stop({}, 9); assert.ok(crew.t > 1.9 && crew.t < 7.5); const pen = stop({ pit: 'mash' }, 9, 5); assert.ok(pen.t > 6.8 && pen.t < 7.6, `${pen.t}`); assert.equal(pen.pen, 0);
});
test('the choice is kept, and the crew is what everybody starts with', () => { assert.equal(cleanCars(null).pit, 'crew'); assert.equal(cleanCars({ pit: 'mash' }).pit, 'mash'); assert.equal(cleanCars({ pit: 'x' }).pit, 'crew'); });
test('three letters for everybody, no two the same', () => { const N = TEAMS.flatMap((t) => t[3].map((d) => d[0])), L = codesOf([...N, ...Q.FREE.map((q) => q[0]), 'Player 1', 'Player 2', 'Bo', '🦩', '', 'Jeans', 'Jeans']); assert.equal(new Set(L).size, L.length, L.join()); assert.ok(L.every((c) => c.length >= 2 && c.length <= 3), L.join()); assert.equal(L[0], 'BEA'); });
test('television tells what happened, once', () => {
  const s = race({}), w = {}, b = s.birds[2]; assert.deepEqual(newsOf(s, w), []); b.pen = 5; b.why = 'Track limits'; assert.deepEqual(newsOf(s, w).map((c) => [c.k, c.id, c.a]), [['control', 2, '5 second time penalty']]); assert.deepEqual(newsOf(s, w), []); s.birds[0].job = { t: 1, all: 2.4 }; newsOf(s, w); s.birds[0].job = null; assert.match(newsOf(s, w)[0].b, /2\.4 seconds/); b.dnf = true; assert.equal(newsOf(s, w)[0].k, 'out'); assert.deepEqual(newsOf(s, w), []);
});
test('a lap has three sectors, and somebody is always the quickest', () => { const s = race({}); s.birds[0].book.ready = true; s.step([]); s.self = true; let purple = 0; for (let i = 0; i < 60 * 190; i++) { s.birds[0].mind.idle = 0; s.step([]); for (const b of s.birds) { assert.ok((b.secs?.length ?? 0) <= 3); if (b.secs?.includes(2)) purple++; } } assert.ok(purple > 0); assert.ok(s.secs.every((t) => t > 10 && t < 60), s.secs.join()); });
