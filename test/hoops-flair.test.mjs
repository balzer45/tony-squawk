// The show around the ball: wild poses that never break a bird, and a game clock that waits for the catch.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { act, dunkOf, Flair, flairOf } from '../src/party/hoopsFlair.js';
import { FLOOR } from '../src/party/hoops.js';

const field = (n) => Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: -1, mods: {}, look: {}, skill: 0.6 }));
const match = (seed, calls = 'full') => new PartySim('hoops', field(10), { seed, extra: { deal: { size: 5, secs: 120, periods: 4, calls } } });

test('the clock stands still until somebody on the court touches the ball: after the tip, a throw-in, a basket and free throws', () => {
  let waits = 0, seen = { tip: 0, inb: 0, free: 0 }; for (const seed of ['A', 'B', 'C']) {
    const s = match(seed); let from = null, was = s.clock; for (let i = 0; i < 60 * 300 && s.phase !== 'done'; i++) {
      if (s.tip || s.inb || s.free) from = { clock: s.clock, period: s.period, why: s.tip ? 'tip' : s.inb ? 'inb' : 'free' }; s.step([]); if (s.pause > 0 || s.tip || s.inb || s.free || s.period !== from?.period) { was = s.clock; continue; }
      if (from) { const o = s.ball, b = o.by >= 0 ? s.birds[o.by] : null, inside = b && !b.outside && Math.abs(b.x) < FLOOR.CX && Math.abs(b.z) < FLOOR.CZ; if (s.clock < from.clock - 1e-9) { assert.ok(inside || from.why === 'tip' || !s.asleep, 'it ran before the catch'); seen[from.why]++; from = null; } else if (!b) waits++; }
      if (s.asleep) assert.equal(s.clock, was, 'asleep means not a tick'); was = s.clock;
    }
  }
  assert.ok(waits > 60, `the ball was in the air with the clock standing still for ${waits} ticks`); assert.ok(seen.tip >= 3 && seen.inb > 20, JSON.stringify(seen));
});

test('every pose stays a pose: no broken numbers in a whole match, whatever a bird is up to', () => {
  const kinds = new Set(); for (const seed of ['F', 'F2', 'F3']) { const s = match(seed), all = s.birds.map(() => new Flair()); for (let i = 0; i < 60 * 400 && s.phase !== 'done'; i++) {
    s.step([]); if (i % 2) continue; s.birds.forEach((b, k) => { const a = act(s, b), J = all[k].step(flairOf(a, s.time, 'spin', b.speed), 1 / 30); for (const n of ['slam', 'deke']) if (a[n] >= 0) kinds.add(n); if (a.aim) kinds.add('aim'); if (a.cheer) kinds.add(a.cheer); if (!J) return;
      const N = [J.up, J.dx, J.dz, J.roll, J.pitch, J.twist, J.yaw, J.flip, J.wheel, ...J.head, ...J.neck(0), ...J.neck(1), J.hip(1), J.knee(-1), ...J.wing(1), ...J.wing(-1), J.legs, J.arms, J.reach]; assert.ok(N.every(Number.isFinite), JSON.stringify(a)); assert.ok(Math.abs(J.up) < 3 && Math.abs(J.dx) < 1.3, 'the bird is drawn where it stands'); });
  } }
  for (const k of ['slam', 'deke', 'aim', 'mate', 'loser']) assert.ok(kinds.has(k), k);
});

test('ten kinds of dunk, and each starts and ends upright', () => {
  const names = new Set(), F = (n, u, big = true) => ({ ...act(match('G'), match('G').birds[0]), slam: u, T: 0.6, n, big, oop: false, hand: 1 }); for (let n = 0; n < 10; n++) { names.add(dunkOf(F(n, 0))); for (const u of [0, 1]) { const J = flairOf(F(n, u), 1), up = (x = 0) => Math.abs(Math.sin(x / 2)) < 0.02; assert.ok(up(J.flip) && up(J.wheel) && up(J.yaw), `${dunkOf(F(n, u))} at ${u}`); } } assert.equal(names.size, 10);
});
