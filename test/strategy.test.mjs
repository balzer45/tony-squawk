// The race strategy: the plan before the start, the crew that follows it, and the controls that change it on the way.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { GRAND_ORDER, STOCK_ORDER } from '../src/motor/venues.js';
import { lapsFor } from '../src/motor/race.js';
import { firstPlan, flaw, linesOf, turnPlan } from '../src/motor/strategy.js';

const make = (id, car, humans = 1, field = 6) => new PartySim(id, Array.from({ length: field }, (_, i) => ({ key: `k${i}`, name: `B${i}`, human: i < humans ? i : -1, mods: {}, look: {}, skill: 0.5 })), { seed: 'plan', extra: { car: { field, damage: 0, ...car } } });
const go = (s, n, inp = {}) => { for (let i = 0; i < n; i++) { s.step(s.birds.map((b) => (b.human >= 0 ? (typeof inp === 'function' ? inp(b) : inp) : null))); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; } };
const press = (s, k) => { go(s, 2, { [k]: true }); go(s, 2); };

test('the crew always has a plan that works, on every track and over every distance', () => {
  for (const [id, kind, order] of [['formula', 'grand', GRAND_ORDER], ['flockcar', 'stock', STOCK_ORDER]]) for (const venue of order) for (const part of [0, 0.1, 0.25, 0.5]) {
    const s = make(id, { venue, laps: lapsFor(kind, venue, part) }, 1, 2), b = s.birds[0], P = firstPlan(s, b, 'medium'), L = P.list.slice(0, P.stops).map((x) => x.lap); assert.equal(flaw(s, P), null, `${venue} ${s.laps}: ${flaw(s, P)} ${JSON.stringify(P)}`); assert.deepEqual(L, [...new Set(L)].sort((x, y) => x - y)); assert.ok(L.every((x) => x >= 1 && x < s.laps), `${venue} ${L}`);
  }
});
test('the plan comes before the lights, waits for the player, and goes on the car', () => {
  const s = make('formula', { venue: 'spielberg', laps: 6 }); s.film = 0.1; for (let i = 0; i < 400 && s.flag !== 'plan'; i++) go(s, 1, { jump: true }); assert.equal(s.flag, 'plan'); go(s, 30, { jump: true }); assert.equal(s.flag, 'plan', 'the press that skipped the film does not start the race'); go(s, 600); assert.equal(s.flag, 'plan'); assert.equal(s.lights, 0);
  const b = s.birds[0]; assert.equal(b.book.tire, 'medium'); press(s, 'dl'); assert.equal(b.book.tire, 'soft'); const n = b.book.stops; press(s, 'dd'); press(s, 'dr'); assert.equal(b.book.stops, n + 1); press(s, 'jump'); assert.equal(s.flag, 'grid'); assert.equal(b.tire, 'soft'); assert.deepEqual(b.kinds, ['soft']); assert.equal(b.mind.c.tire, 'soft');
});
test('two players: nobody starts before both are ready, and a sleeper does not hold it up for ever', () => {
  const s = make('flockcar', { venue: 'bristol', laps: 8 }, 2); s.film = 0.1; go(s, 300); assert.equal(s.flag, 'plan'); const one = (b) => (b.human ? {} : { jump: true }); go(s, 3, one); go(s, 60); assert.equal(s.flag, 'plan'); assert.ok(s.birds[0].book.ready && !s.birds[1].book.ready); go(s, 60 * 92); assert.notEqual(s.flag, 'plan');
});
test('without players there is nothing to wait for', () => { const s = make('formula', { venue: 'monaco', laps: 3 }, 0); s.film = 0.1; go(s, 60); assert.notEqual(s.flag, 'plan'); assert.notEqual(s.flag, 'film'); });
test('every line can be turned both ways without breaking the plan', () => {
  for (const [id, venue] of [['formula', 'monza'], ['flockcar', 'daytona']]) { const s = make(id, { venue, laps: 12 }), P = firstPlan(s, s.birds[0], 'soft'); for (let r = 0; r < 200; r++) { const n = linesOf(s.track.kind, P).length; P.row = (r * 7) % n; turnPlan(s, P, r % 3 ? 1 : -1); const L = P.list.slice(0, P.stops).map((x) => x.lap); assert.ok(L.every((x, i) => x >= 1 && x < 12 && (!i || x > L[i - 1])), JSON.stringify(P)); flaw(s, P); } }
});
test('a hopeless plan is called one', () => { const s = make('formula', { venue: 'spielberg', laps: 8 }), P = firstPlan(s, s.birds[0], 'medium'); P.stops = 0; assert.match(flaw(s, P), /two kinds/); const t = make('flockcar', { venue: 'daytona', laps: 8 }), Q = firstPlan(t, t.birds[0]); Q.stops = 0; assert.match(flaw(t, Q), /fuel/); });
test('the crew calls you in on the planned lap, fits the planned tires, and takes no for an answer', () => {
  const s = make('formula', { venue: 'spielberg', laps: 5 }, 1, 2); s.film = 0.1; go(s, 60); const b = s.birds[0]; b.book.stops = 1; b.book.list[0] = { lap: 2, tire: 'soft' }; press(s, 'jump'); s.self = true;   // self: the car drives itself, the crew is still ours
  for (let i = 0; i < 60 * 200 && b.lap < 1; i++) go(s, 1, { throttle: 0.2 }); assert.ok(b.pitReq, 'called in on lap two'); press(s, 'r1'); assert.ok(!b.pitReq); assert.equal(b.book.list[0].lap, 3); for (let i = 0; i < 60 * 200 && b.lap < 2; i++) go(s, 1, { throttle: 0.2 }); assert.ok(b.pitReq, 'and asked again a lap later');
  let queued = false;
  for (let i = 0; i < 60 * 200 && !b.stops; i++) {
    go(s, 1, { throttle: 0.2 });
    if (b.pit && s.birds[1].job && s.birds[1].stall === b.stall) { queued = true; assert.equal(b.pit, 1); assert.ok(!b.job); }
  }
  assert.ok(queued, 'the teammate took the shared box first'); assert.equal(b.stops, 1);
  for (let i = 0; i < 60 * 30 && b.job; i++) go(s, 1); assert.equal(b.tire, 'soft'); assert.equal(b.book.at, 1); assert.deepEqual(b.kinds, ['medium', 'soft']);
});
test('left and right choose the next tires straight away', () => { const s = make('formula', { venue: 'spielberg', laps: 5 }, 1, 2); s.film = 0.1; go(s, 60); press(s, 'jump'); go(s, 60 * 9); const b = s.birds[0], was = b.plan.tire; b.shown = 0; b.row = 3; press(s, 'dr'); assert.notEqual(b.plan.tire, was); assert.equal(b.row, 1); });
