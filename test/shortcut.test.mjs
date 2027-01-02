// The road with a true shortcut: two roads, one lap. Whichever way a bird goes, laps and places count the same, nobody falls off either road, and rivals use both.
import test from 'node:test';
import { assert, RaceSim, STEP, createFlamingo, stepFlamingo, placeOnTrack, NO_INPUT, BIOMES, trackFromCode, parseCode, field } from './helpers.mjs';
import { SHORTCUT, formatCode, lendRoad, packRoad, roadMark } from '../src/track/library.js';
import { CUT, openAt, progress, reach, spotOn } from '../src/track/shortcut.js';
import { resetToTrack } from '../src/sim/FlamingoPhysics.js';
import { roadOf } from '../src/track/tour.js';
import { AIDriver } from '../src/sim/AIDriver.js';
import { makeRng } from '../src/core/rng.js';

const T = trackFromCode(SHORTCUT), C = T.cuts[0], R = C.road;
/** A race in which every rival goes one way (true: the shortcut), or chooses for itself (null). */
const run = (li, way, each = () => {}) => { const was = AIDriver.prototype.shortcut; if (way !== null) AIDriver.prototype.shortcut = () => way; try { const s = new RaceSim(T, field(SHORTCUT, li), { laps: 3 }); while (s.phase !== 'done' && s.time < 400) { s.step([]); each(s); for (const r of s.racers) r.events.length = 0; } assert.equal(s.phase, 'done'); return s; } finally { AIDriver.prototype.shortcut = was; } };

test('the code word gives a road a shortcut, and every other code keeps the road it had', () => {
  assert.equal(formatCode(parseCode(SHORTCUT)), SHORTCUT); assert.equal(parseCode(SHORTCUT).cut, true); assert.equal(T.cuts.length, 1);
  const plain = trackFromCode(SHORTCUT.replace('/SHORTCUT', '')); assert.equal(plain.cuts, undefined); assert.deepEqual([...plain.x], [...T.x], 'the main road is the same one'); assert.equal(parseCode('CASINO/A/RALLY/SHORTCUT').cut, undefined, 'a stage has no infield');
});
test('the second road leaves the first, crosses the infield on its own, and comes back to it', () => {
  for (const [a, b] of [[C.s0, C.s0], [C.u1, C.s1]]) { const p = R.sample(a), q = T.sample(b); assert.ok(Math.hypot(p.x - q.x, p.y - q.y, p.z - q.z) < 0.1); assert.ok(Math.abs(p.psi - q.psi) < 0.06); }
  let apart = 0; for (let s = C.a + 30; s < C.b - 30; s += 4) { const p = R.sample(s); let m = 1e9; for (let i = 0; i < T.N; i++) m = Math.min(m, Math.hypot(p.x - T.x[i], p.z - T.z[i]) - T.half[i] - T.shoulder); assert.ok(m > CUT.half + CUT.shoulder, `${s}: the roads touch`); apart += 4; } assert.ok(apart > 250, `${apart} m apart`);
  for (let s = C.s0; s < C.u1; s += 2) { const g = Math.abs(R.heightAt(s + 2, 0) - R.heightAt(s, 0)) / 2; assert.ok(g < 0.2, `${s}: as steep as ${g}`); assert.ok(Math.abs(R.sample(s).kappa) < 1 / CUT.radius); assert.ok(R.sample(s).y >= 3, 'above the ground'); }
  for (let s = C.s0; s < C.a; s += 2) { const p = R.sample(s), o = spotOn(T, p.x, p.z, C.s0 - 4, C.ma + 8); if (Math.abs(o.d) < reach(T, o.s)) assert.ok(Math.abs(T.heightAt(o.s, o.d) - R.heightAt(s, 0)) < 0.12, 'one surface where they overlap'); }
  const gaps = (t, a, b) => { let n = 0; for (let s = a; s < b; s += 2) for (const k of [-1, 1]) if (openAt(t, s, k)) n++; return n; }; assert.ok(gaps(T, C.s0, C.ma + 10) > 5 && gaps(T, C.mb - 10, C.s1) > 5, 'the barrier is open at both mouths'); assert.equal(gaps(T, 0, C.s0) + gaps(T, C.ma + 12, C.mb - 12) + gaps(T, C.s1 + 2, T.L), 0, 'and nowhere else');
});
test('laps and places count the same down both roads', () => {
  for (const way of [true, false]) {
    const was = new Map(), way0 = new Map(); let used = 0; const s = run(3, way, (q) => { for (const r of q.racers) { const d = was.get(r.id) ?? r.dist, go = r.dist - d; was.set(r.id, r.dist); if (r.via) used++; assert.ok(Math.abs(go) < (r.via === (way0.get(r.id) ?? 0) ? 1.6 : 6), `a jump of ${go} m`); way0.set(r.id, r.via); /* in a mouth the same spot is a few metres further on along one road than along the other */ const lap = (r.dist - progress(roadOf(T, r), r.s)) / T.L; assert.ok(Math.abs(lap - Math.round(lap)) < 1e-6, 'distance is where it is, plus whole laps'); } });
    assert.equal(used > 0, way); for (const r of s.racers) { assert.equal(r.lapTimes.length, 3); assert.ok(r.dist >= 3 * T.L); }
  }
  assert.equal(progress(R, C.s0), C.s0); assert.equal(progress(R, C.u1), C.s1); for (let q = C.s0; q < C.u1; q++) assert.ok(progress(R, q + 1) > progress(R, q), 'never backwards');
});
test('rivals take both roads, in every league, and the shortcut is a little faster if you run it well', () => {
  for (const li of [0, 5, 9]) {
    const on = new Set(), off = new Set(), s = run(li, null, (q) => { for (const r of q.racers) if (r.via) on.add(r.id); else if (r.s > C.ma + 20 && r.s < C.mb - 20) off.add(r.id); }); assert.ok(on.size > 1 && off.size > 1, `league ${li}: ${on.size} and ${off.size}`); assert.ok(s.racers.reduce((n, r) => n + r.stats.resets, 0) < 3);
    const mean = (q) => q.racers.reduce((n, r) => n + r.finishTime, 0) / q.racers.length / 3, gain = mean(run(li, false)) - mean(run(li, true)); if (process.env.SHOW) console.log(li, on.size, off.size, gain); assert.ok(gain > 0.3 && gain < 3, `league ${li}: ${gain.toFixed(2)} s a lap`);
  }
});
test('however badly somebody steers, they stay on one of the two roads', () => {
  for (let n = 0; n < 24; n++) {
    const rng = makeRng(`wild/${n}`), f = createFlamingo(0, {}), out = n % 2; placeOnTrack(f, T, out ? C.s1 - 130 : C.s0 - 20, rng.range(-9, 9)); f.dist = f.s; if (n % 4 > 1) f.psi += Math.PI; let steer = 0, flips = 0, via = 0;
    for (let t = 0; t < 14; t += STEP) { if (rng.next() < 0.02) steer = rng.range(-1, 1); stepFlamingo(f, { ...NO_INPUT, throttle: 1, steer }, STEP, roadOf(T, f)); f.events.length = 0; if (f.via !== via) { flips++; via = f.via; } const road = roadOf(T, f); assert.ok(Math.abs(f.d) <= reach(road, f.s) + 0.05, `${n}: off the road`); const p = road.sample(f.s); assert.ok(Math.abs(Math.hypot(f.x - p.x, f.z - p.z) - Math.abs(f.d)) < 0.3, `${n}: lost`); assert.ok(Math.abs(f.y - road.heightAt(f.s, f.d)) < 12); const g = (f.dist - progress(road, f.s)) / T.L; assert.ok(Math.abs(g - Math.round(g)) < 1e-6); } assert.ok(flips < 40, `${n}: ${flips} changes`);
  }
});
test('a reset on the shortcut puts a bird back on the shortcut', () => {
  const f = createFlamingo(0, {}), s = (C.a + C.b) / 2; f.via = 1; placeOnTrack(f, R, s, 4); f.dist = progress(R, s); const { dist } = f; resetToTrack(f, roadOf(T, f)); assert.equal(f.via, 1); assert.equal(f.d, 0); stepFlamingo(f, NO_INPUT, STEP, roadOf(T, f)); assert.equal(f.via, 1); assert.ok(Math.abs(f.dist - dist) < 0.1); assert.equal(f.surface, CUT.surface);
});
test('a computer that drew it differently can borrow it, shortcut and all', () => {
  const own = trackFromCode(SHORTCUT), got = lendRoad(SHORTCUT, packRoad(own)); assert.equal(roadMark(got), roadMark(own)); assert.deepEqual(got, own); assert.equal(got.cuts[0].road.main, got);
});
