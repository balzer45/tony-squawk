// Keeping your feet on a downhill, and always getting to the results.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createFlamingo, placeOnTrack, stepFlamingo, NO_INPUT } from '../src/sim/FlamingoPhysics.js';
import { newRadio, noteRace } from '../src/story/pirate.js';

const road = (g) => ({ L: 1e5, shoulder: 3, pads: [], sample: (s) => ({ x: 0, y: -g * s, z: s, psi: 0, half: 9 }), project(x, z, f) { f.s = z; f.d = -x; }, heightAt: (s) => -g * s, surfaceAt: () => 'asphalt' });
const bird = (g, v) => { const R = road(g), f = createFlamingo(0); placeOnTrack(f, R, 100, 0); f.vz = f.speed = v; f.vy = -g * v; f.gear = 4; return [f, R]; };
/** Five seconds with the drift button down after the first half second. */
const slide = (R, f) => { const o = { drift: 0, lands: 0, bad: 0, wait: -1 }; for (let k = 0; k < 600; k++) { const t = k / 120, on = t > 0.5; f.x = 0; f.d = 0; stepFlamingo(f, { ...NO_INPUT, throttle: 1, drift: on, steer: on ? 0.6 : 0 }, 1 / 120, R); if (f.drift.mode === 'drift') { o.drift += 1 / 120; if (o.wait < 0) o.wait = t - 0.5; } for (const e of f.events.splice(0)) { if (e.type === 'land') o.lands++; if (e.grade === 'stumble') o.bad++; } } return o; };
test('a drift on a downhill starts at once and holds, however steep and fast', () => {
  for (const g of [0, 0.05, 0.1, 0.18, 0.28, 0.4]) for (const v of [26, 38, 52]) { const [f, R] = bird(g, v), o = slide(R, f); assert.ok(o.wait < 0.3, `${g} ${v}: ${o.wait} s until the drift`); assert.ok(o.drift > 4.1, `${g} ${v}: drifted ${o.drift} s`); assert.equal(o.lands, 0); assert.ok(f.speed > 26); }
});
test('a crest in the middle of a drift does not trip anybody up', () => {
  for (const v of [40, 52]) { const [f, R] = bird(0, v); R.heightAt = (s) => (s < 170 ? 0 : -0.25 * (s - 170)); const o = slide(R, f); assert.equal(o.bad, 0); assert.ok(o.drift > 3, `${o.drift}`); assert.equal(f.drift.mode, 'drift'); for (let k = 0; k < 5; k++) stepFlamingo(f, { ...NO_INPUT, throttle: 1 }, 1 / 120, R); assert.equal(f.drift.mode, 'none'); assert.equal(f.drift.over, false); assert.ok(f.events.some((e) => e.type === 'boost'), 'let go: the burst is still there'); }
  const [f, R] = bird(0, 44); R.heightAt = (s) => (s < 170 ? 0 : -0.25 * (s - 170)); for (let k = 0; k < 400 && !f.drift.over; k++) stepFlamingo(f, { ...NO_INPUT, throttle: 1, drift: k > 20, steer: k > 20 ? 0.3 : 0 }, 1 / 120, R); if (f.drift.over) { stepFlamingo(f, NO_INPUT, 1 / 120, R); assert.equal(f.drift.over, false, 'let go in the air: over'); assert.equal(f.drift.charge, 0); }
});
test('hundreds of rivals later the radio still takes note of a race', () => {
  const save = { radio: newRadio() }; for (let n = 0; n < 200; n++) { const order = Array.from({ length: 8 }, (_, i) => ({ name: i === n % 8 ? 'Jeans' : `Rival ${n * 8 + i}`, human: i === n % 8 ? 0 : -1, rank: i + 1, time: 60 + i, best: 20 })); noteRace(save, { type: 'cup', event: 'A Cup', boss: false, won: n % 8 === 0, raceNo: 1, raceOf: 3, order }); assert.equal(save.radio.n, n + 1); assert.ok(Object.keys(save.radio.vs).length <= 72); }
});
