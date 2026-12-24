import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { armsFor } from '../src/party/cup.js';
import { locked, pilot, follow, nextBird, icons } from '../src/party/hoopsCoach.js';
import { firstSides, seatBirds, sidesReady, sideWhy, turnSide } from '../src/party/sides.js';

const folk = (n) => Array.from({ length: n }, (_, i) => ({ name: `P${i}`, side: i % 2, lock: false, ready: false, birds: ['a', 'b'] })), screen = (n, o = {}) => ({ clubs: [{}, {}], folk: folk(n), max: 5, idle: n > 1, both: false, ...o });
const match = (humans, picks) => { const birds = Array.from({ length: 10 }, (_, i) => ({ key: i < humans ? `P${i + 1}` : `R${i}`, name: `B${i}`, human: i < humans ? i : -1, look: {}, mods: {}, skill: 0.5 })), extra = armsFor('hoops', 'S', { size: 5, mins: 2, home: 'stilts', away: 'skaters', calls: 'full' }); return new PartySim('hoops', birds, { seed: 'S', extra: { ...extra, deal: { ...extra.deal, ...seatBirds(birds, picks, 5) } } }); };
const idle = () => ({ mx: 0, my: 0, ax: 0, ay: 0, taps: [] }), run = (s, n, f = () => idle()) => { for (let i = 0; i < n; i++) s.step(s.birds.map(() => null).slice(0, 0).concat([0, 1, 2, 3].map(f))); };

test('the sides screen: everybody picks a side, may sit out, and it starts when all are ready', () => {
  const V = screen(3); assert.ok(turnSide(V, 0, { side: -1 })); assert.ok(!turnSide(V, 0, { side: -1 }), 'already there'); assert.ok(!turnSide(V, 9, { side: 0 })); assert.ok(!turnSide(V, 1, { side: 7 })); assert.ok(!turnSide(V, 0, { lock: true }), 'nothing to lock while watching');
  turnSide(V, 1, { ready: true }); assert.ok(!sidesReady(V)); turnSide(V, 2, { ready: true }); assert.ok(sidesReady(V), 'whoever watches is not waited for'); turnSide(V, 2, { side: 1 }); assert.ok(!V.folk[2].ready, 'changing sides takes the tick away');
  for (const p of V.folk) p.side = -1; assert.ok(sideWhy(V)); const F = screen(3, { max: 1 }); F.folk[2].side = -1; assert.ok(!turnSide(F, 2, { side: 0 }), 'full'); const L = screen(2, { both: true }); turnSide(L, 1, { side: 0 }); assert.ok(sideWhy(L)); assert.deepEqual(firstSides(4, false, 5), [0, 1, 0, 1]); assert.deepEqual(firstSides(4, true, 3), [0, 0, 0, 1]);
});
test('any split of players gives two full sides', () => {
  for (const sides of [[0], [1], [0, 0], [0, 1], [1, 1, 1], [0, 0, 0, 1], [1, 1, 1, 1]]) { const s = match(sides.length, Object.fromEntries(sides.map((side, i) => [`P${i + 1}`, { side, lock: i === 1 }]))); assert.deepEqual([0, 1].map((t) => s.birds.filter((b) => b.team === t).length), [5, 5]); sides.forEach((side, i) => { assert.equal(s.birds[i].team, side); assert.equal(locked(s.birds[i]), i === 1); }); }
});
test('locked onto your own flamingo: control never leaves it, whoever has the ball', () => {
  const s = match(2, { P1: { side: 0, lock: true }, P2: { side: 0, lock: false } }), [a, b] = s.birds, mate = s.birds.find((q) => q.team === 0 && q.human < 0);
  assert.ok(!pilot(s, a, mate)); assert.equal(nextBird(s, a), null); follow(s, mate); assert.equal(a.human, 0); assert.equal(mate.human, 1, 'the friend who plays the whole team follows the ball'); assert.equal(b.human, -1); run(s, 60 * 40); assert.equal(a.human, 0);
});
test('while a friend has the ball, R1 and a button puts you in another bird', () => {
  const s = match(2, { P1: { side: 0, lock: false }, P2: { side: 0, lock: false } }); run(s, 60 * 6); s.tip = s.inb = s.free = s.show = s.due = null; s.pause = 0; const [a, b] = [0, 1].map((h) => s.birds.find((q) => q.human === h)); Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, to: -1 }); s.side = 0; for (const q of s.birds) { q.stun = 0; q.aim = q.slam = null; }
  const L = icons(s, a), k = L.findIndex((q) => q.human < 0), key = ['jump', 'circle', 'sq', 'tri'][k], want = L[k]; run(s, 6); run(s, 1, (h) => (h ? idle() : { ...idle(), r1: true })); assert.ok(a.icons); run(s, 2, (h) => (h ? idle() : { ...idle(), r1: true, [key]: true })); assert.equal(want.human, 0, 'you are the one you picked'); assert.equal(a.human, -1); assert.equal(s.birds.find((q) => q.human === 1), b, 'your friend keeps the ball');
});
