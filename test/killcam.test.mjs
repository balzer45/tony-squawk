// Killcams: what is shown, from where, and that it is always over before the bird is back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { advance, planFor } from '../src/party/killcam.js';

const bird = (id, o = {}) => ({ id, x: 0, z: id * 10, y: 0, view: id ? Math.PI : 0, out: false, ...o });
const tape = (secs = 4, more = {}) => Array.from({ length: Math.round(secs * 40) }, (_, i) => ({ t: 10 - secs + i / 40, v: [bird(0), bird(1, more)] }));
const dead = (back, more = {}) => ({ ...bird(0), outAt: 10, back, killer: { id: 1, hp: 41.2 }, ...more });

test('a shot is seen through the eyes behind the gun; a grenade, or a shooter who looks away, from outside', () => {
  const P = planFor(tape(), dead(3.5), 'beak'); assert.ok(P.inside); assert.equal(P.by, 1); assert.equal(P.left, 42);
  assert.equal(planFor(tape(), dead(3.5), 'grenade').inside, false); assert.equal(planFor(tape(4, { view: 0 }), dead(3.5), 'beak').inside, false); assert.equal(planFor(tape(4, { out: true }), dead(3.5), 'beak').inside, false);
});

test('a replay never holds anybody up: it is over before the bird comes back, and is left out when there is no time for it', () => {
  for (const back of [2.6, 3, 3.5, 4, 20]) { const P = planFor(tape(), dead(back), 'beak'); assert.ok(P, `${back}`); let t = 0.6; while (advance(P, 1 / 60)) t += 1 / 60; assert.ok(t <= back, `${t.toFixed(2)} s of ${back}`); assert.ok(P.died - P.from >= 0.6); }
  assert.equal(planFor(tape(), dead(1.8), 'beak'), null); assert.equal(planFor(tape(0.3), dead(3.5), 'beak'), null, 'nothing on tape yet');
});

test('nobody to blame, no replay', () => { assert.equal(planFor(tape(), dead(3.5, { killer: { id: 0, hp: 0 } }), 'lava'), null); assert.equal(planFor(tape(), dead(3.5, { killer: null }), 'the haze'), null); });
