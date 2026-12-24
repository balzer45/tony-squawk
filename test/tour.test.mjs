// The Grand Tour: which worlds it goes through, what a portal does to a bird, and whole races from the first world to the last.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOMES, STYLES } from '../src/core/data.js';
import { RaceSim, STEP } from '../src/sim/RaceSim.js';
import { placeOnTrack } from '../src/sim/FlamingoPhysics.js';
import { formatCode, lendRoad, packRoad, parseCode, planTour, roadMark, trackFromCode } from '../src/track/library.js';
import { roadOf, takePortal, together } from '../src/track/tour.js';
import { field, SEEDS } from './helpers.mjs';

test('every seed is a tour of five to seven different worlds, each in its own style, and all of them turn up', () => {
  const sizes = new Set(), biomes = new Set(), styles = new Set();
  for (const seed of SEEDS) {
    const legs = planTour(seed); sizes.add(legs.length); assert.ok(legs.length >= 5 && legs.length <= 7); assert.deepEqual(planTour(seed), legs);
    assert.equal(new Set(legs.map((q) => q.biome)).size, legs.length, 'no map twice'); assert.equal(new Set(legs.map((q) => q.layout)).size, legs.length, 'no style twice'); legs.forEach((q) => { biomes.add(q.biome); styles.add(q.layout); });
  }
  assert.deepEqual([...sizes].sort(), [5, 6, 7]); assert.equal(biomes.size, Object.keys(BIOMES).length); assert.equal(styles.size, Object.keys(STYLES).length);
});
test('a tour has a share code of its own, and other codes mean what they always did', () => {
  assert.equal(formatCode(parseCode('tour/pink-7')), 'TOUR/PINK-7'); assert.ok(parseCode('TOUR/PINK-7').tour); assert.ok(!parseCode('TOUR').tour); assert.ok(!parseCode('SALT/TOUR').tour); assert.equal(trackFromCode('TOUR/PINK-7'), trackFromCode('tour/pink-7'));
  const T = trackFromCode('TOUR/PINK-7'); assert.equal(T.starts.length, T.legs.length + 1); assert.ok(T.goal > 8000 && T.goal < 22000, `${T.goal} m`); T.legs.forEach((t, k) => { assert.ok(t.goal > 900); assert.ok(Math.abs(T.starts[k + 1] - T.starts[k] - t.goal) < 1e-6); });
});
test('a portal keeps a bird\'s speed, its place across the road and its height, and points it down the new road', () => {
  for (const seed of ['PINK-7', 'B', 'GOOSE-12']) {
    const T = trackFromCode(`TOUR/${seed}`);
    for (let k = 0; k < T.legs.length - 1; k++) for (const [side, high] of [[-0.9, 0], [0, 3], [0.6, 0]]) {
      const a = T.legs[k], b = T.legs[k + 1], s = a.goal + 0.3, c = a.sample(s), f = { leg: k, dist: 0, events: [] }; Object.assign(f, new RaceSim(T, field('TOUR/B', 1, 1), { mode: 'tour' }).racers[0]);
      placeOnTrack(f, a, s, side * (c.half + a.shoulder)); f.leg = k; f.dist = T.starts[k] + s; f.y += high; f.vx = Math.sin(c.psi + 0.2) * 40; f.vz = Math.cos(c.psi + 0.2) * 40;
      assert.ok(takePortal(f, T)); assert.equal(f.leg, k + 1); const q = b.sample(f.s), on = { s: f.s }; b.project(f.x, f.z, on);
      assert.ok(Math.abs(on.s - 0.3) < 0.2 && Math.abs(on.d - f.d) < 0.2, 'the road agrees on where it is'); assert.ok(Math.abs(f.d / (q.half + b.shoulder) - side) < 1e-6); assert.ok(Math.abs(f.y - b.heightAt(f.s, f.d) - high) < 1e-6);
      assert.ok(Math.abs(Math.hypot(f.vx, f.vz) - 40) < 1e-6); const off = Math.atan2(f.vx, f.vz) - q.psi - 0.2; assert.ok(Math.abs(Math.atan2(Math.sin(off), Math.cos(off))) < 0.02, 'still leaning the way it was'); assert.ok(!takePortal(f, T), 'once');
    }
  }
});
test('birds in different worlds cannot touch, tow or see each other', () => {
  const T = trackFromCode('TOUR/B'), s = new RaceSim(T, field('TOUR/B', 1, 2), { mode: 'tour' }), [a, b] = s.racers; s.time = 1; s.phase = 'racing'; s.racers.forEach((r) => { r.ai = null; });
  b.leg = 1; assert.ok(!together(a, b)); assert.equal(roadOf(T, b), T.legs[1]); assert.equal(roadOf(T.legs[0], a), T.legs[0]); Object.assign(b, { x: a.x, y: a.y, z: a.z }); const was = [a.x, a.z]; s.step([]); assert.ok(Math.hypot(a.x - was[0], a.z - was[1]) < 0.1, 'no shove');
});
test('rivals race whole tours: everybody gets through every portal in order, nobody gets lost, and it is long', () => {
  for (const seed of ['TEST-1', 'TEST-2', 'TEST-3', 'TEST-4']) {
    const code = `TOUR/${seed}`, T = trackFromCode(code), s = new RaceSim(T, field(code, 2, 8), { mode: 'tour' }); let resets = 0;
    while (s.phase !== 'done' && s.time < 900) { s.step([], STEP); for (const r of s.racers) { for (const e of r.events) { if (e.type === 'reset') resets++; if (e.type === 'portal') assert.equal(e.leg, r.leg); } r.events.length = 0; assert.ok(Number.isFinite(r.x)); } }
    assert.equal(s.phase, 'done'); for (const r of s.racers) { assert.ok(r.finished, `${r.name} finished ${code}`); assert.equal(r.legTimes.length, T.legs.length - 1); assert.deepEqual([...r.legTimes].sort((x, y) => x - y), r.legTimes); }
    assert.ok(s.ranked[0].finishTime > 150, `${s.ranked[0].finishTime} s`); assert.ok(s.ranked.at(-1).finishTime < s.ranked[0].finishTime + 60, 'still a race at the end'); assert.ok(resets < 6, `${resets} resets`);
  }
});
test('a tour can be lent to a computer that drew it differently', () => {
  const own = trackFromCode('TOUR/LENT'), got = lendRoad('TOUR/LENT', packRoad(own)); assert.deepEqual(got, own); assert.equal(roadMark(got), roadMark(own)); assert.equal(trackFromCode('TOUR/LENT'), got); assert.ok(packRoad(own).length < 3.2e6, 'fits in one message');
  const other = lendRoad('TOUR/LENT', packRoad(own)); other.legs[2].x[40] += 0.5; assert.notEqual(roadMark(other), roadMark(own));
});
