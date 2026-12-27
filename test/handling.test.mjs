import test from 'node:test';
import { assert, generateTrack, TRACK_DEFAULTS, RaceSim, STEP, createFlamingo, stepFlamingo, placeOnTrack, NO_INPUT, BASE, BIOMES, AI_DATA, trackFromCode, parseCode, SEEDS, plane, drive, at, field, runRace } from './helpers.mjs';

test('sprint settles at vMax and uses all five gears', () => {
  const f = at(0); f.gear = 0;
  let t90 = 0;
  const log = drive(f, plane(), 30, (t) => { if (!t90 && f.fwd > BASE.vMax * 0.9) t90 = t; return { throttle: 1 }; });
  assert.ok(Math.abs(f.fwd - BASE.vMax) < 0.5, `top ${f.fwd}`);
  assert.deepEqual(log.filter((e) => e.type === 'shift').map((e) => e.gear), [1, 2, 3, 4]);
  console.log(`  0 to 90% in ${t90.toFixed(1)} s`);
  assert.ok(t90 > 3 && t90 < 9);
});

test('grip cornering is stable: slip stays under the tyre peak', () => {
  const f = at(40); drive(f, plane(), 3, { throttle: 0.8, steer: 1 });
  assert.ok(Math.abs(f.slip) < 0.25, `slip ${f.slip}`); assert.ok(f.psi < 0, 'steer right turns right');
});

test('drift turns tighter than grip at the same speed', () => {
  const g = at(42), d = at(42);
  drive(g, plane(), 2, { throttle: 1, steer: 1 }); drive(d, plane(), 2, { throttle: 1, steer: 1, drift: true });
  assert.ok(Math.abs(Math.atan2(d.vx, d.vz)) > Math.abs(Math.atan2(g.vx, g.vz)) * 1.1);
});

test('drift charges three tiers and each burst is faster', () => {
  const tops = [];
  for (const [hold, tier] of [[0.7, 0], [1.4, 1], [2.4, 2], [3.6, 3]]) {
    const f = at(40);
    const log = drive(f, plane(), hold, { throttle: 1, steer: 0.7, drift: true });
    log.push(...drive(f, plane(), STEP * 2, { throttle: 1 }));
    assert.equal(log.find((e) => e.type === 'driftEnd')?.tier, tier, `hold ${hold}`);
    f.stats.topSpeed = 0; drive(f, plane(), 3, { throttle: 1 }); tops.push(f.stats.topSpeed);
  }
  console.log('  peak after tier 0..3:', tops.map((x) => x.toFixed(1)).join(', '));
  assert.ok(tops[1] > tops[0] && tops[2] > tops[1] && tops[3] > tops[2]);
});

test('drift direction locks: countersteer widens but never flips', () => {
  const f = at(42); drive(f, plane(), 0.6, { throttle: 1, steer: 1, drift: true });
  const h0 = Math.atan2(f.vx, f.vz); drive(f, plane(), 0.5, { throttle: 1, steer: -1, drift: true });
  assert.equal(f.drift.dir, 1); assert.ok(Math.atan2(f.vx, f.vz) < h0);
});

test('brake stops, then shuffles backwards at limited speed', () => {
  const f = at(45); let stop = 0;
  drive(f, plane(), 6, (t) => { if (!stop && f.fwd < 0.5) stop = t; return { brake: 1 }; });
  console.log(`  45 m/s to 0 in ${stop.toFixed(2)} s`);
  assert.ok(stop > 0.8 && stop < 2.5); assert.ok(f.fwd < -7 && f.fwd > -BASE.reverseMax - 0.6);
});

test('surfaces rank as designed; boosting cancels lagoon drag', () => {
  const top = (s, inp = {}) => { const f = at(30, plane(s)); drive(f, plane(s), 25, () => { if (inp.boost) f.tank = 1; return { throttle: 1, ...inp }; }); return f.fwd; };
  const r = { asphalt: top('asphalt'), sand: top('sand'), lagoon: top('lagoon'), mud: top('mud') };
  console.log('  top speeds:', Object.entries(r).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(', '));
  assert.ok(r.asphalt > r.sand && r.sand > r.lagoon && r.lagoon > r.mud);
  assert.ok(Math.abs(top('lagoon', { boost: true }) - top('asphalt', { boost: true })) < 0.5);
});

test('ramp launches a glide; landing is graded by pitch', () => {
  const ramp = (s) => (s > 40 && s < 56 ? ((s - 40) / 16) ** 2 * 1.8 : 0);
  const tr = plane('asphalt', { heightAt: ramp }), grade = (pitch) => drive(at(44, tr), tr, 4, (t, f) => ({ throttle: 1, pitch: pitch(f) })).find((e) => e.type === 'land')?.grade;
  assert.equal(grade((f) => (f.pitch > 0.04 ? 1 : 0)), 'clean');
  assert.equal(grade(() => 1), 'ok', 'a dive held to the ground is safe, and earns nothing'); assert.equal(grade(() => -1), 'stumble');
});

test('drafting for 1.5 s then pulling out gives a slingshot', () => {
  const track = generateTrack('DRAFT'), sim = new RaceSim(track, [{}, {}]);
  sim.phase = 'racing'; sim.time = 0;
  const [a, b] = sim.racers, seen = [];
  for (let i = 0; i < 120 * 2.5; i++) {
    const p = plane();
    if (i === 0) { sim.track = p; placeOnTrack(a, p, 0, 0); placeOnTrack(b, p, 0, 0); a.z = a.s = 10; a.vz = b.vz = 40; a.gear = b.gear = 4; a.dist = 10; b.dist = 0; }
    if (i === 120 * 2) { b.x += 5; }
    sim.step([{ ...NO_INPUT, throttle: 0.6 }, { ...NO_INPUT, throttle: 0.6 }]);
    seen.push(...b.events.splice(0).map((e) => e.name ?? e.type)); a.events.length = 0;
  }
  assert.ok(seen.includes('draft')); assert.ok(seen.includes('Slingshot'));
});

