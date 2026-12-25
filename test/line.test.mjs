// The racing line of the car games: is the braking point right for this very car, and does it move the way it should?
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GUIDES, carPlan, carPush, guideOf, readAhead } from '../src/motor/line.js';
import { cueOf } from '../src/motor/brakeSign.js';
import { along, trackOf } from '../src/motor/track.js';
import { carFor } from '../src/motor/cars.js';

const wall = (v, from = 300, to = 20, brake = 10) => readAhead({ s0: 0, v, first: 8, step: 7, count: 60, push: () => 0, limit: (s) => (s >= from ? to : Math.sqrt(to * to + 2 * brake * (from - s))) });
test('the bar sits where the brakes have to go on, and earlier for a faster car', () => {
  const a = wall(40), b = wall(60), at = (v) => 300 - (v * v - 400) / 20; assert.ok(Math.abs(a.at - at(40)) < 8, `${a.at}`); assert.ok(Math.abs(b.at - at(60)) < 8, `${b.at}`); assert.ok(b.at < a.at - 60); assert.equal(a.marks[0], 1); assert.ok(a.marks.includes(-1));
});
test('no corner, no bar', () => { const r = readAhead({ s0: 0, v: 50, first: 8, step: 7, count: 30, push: () => 3, limit: () => 1e3 }); assert.equal(r.at, null); assert.ok(r.marks.every((m) => m === 1)); });
test('the sign counts down and then says now', () => { assert.equal(cueOf({ at: 200 }, 0, 50), null); assert.equal(cueOf({ at: 50 }, 0, 50), 1); assert.equal(cueOf({ at: 2 }, 0, 50), 0); assert.equal(cueOf({ at: null }, 0, 50), null); });
test('worn tires, a wet road and a broken wing all mean braking earlier', () => {
  const T = trackOf('grand', 'monza'), spec = carFor('grand', T), car = (o) => ({ tire: 'medium', heats: [98, 98, 98, 98], tires: [0, 0, 0, 0], flat: [0, 0, 0, 0], dent: [0, 0, 0, 0, 0], fuel: 0.3, ...o });
  const bar = (b, wet = 0) => { const v = carPlan(T, spec, b, wet).v; let s0 = 0; for (let s = 0; s < T.len; s += 5) if (along(T, v, s) > along(T, v, s0)) s0 = s; const from = s0 - 250; return readAhead({ s0: from, v: 82, first: from + 8, step: 7.5, count: 100, limit: (s) => along(T, v, s), push: carPush(spec, b) }).at; };
  const sum = (b, wet = 0) => carPlan(T, spec, b, wet).v.reduce((a, x) => a + x, 0), good = car({}); assert.ok(Number.isFinite(bar(good))); assert.ok(sum(car({ tires: [0.9, 0.9, 0.9, 0.9] })) < sum(good)); assert.ok(sum(good, 0.8) < sum(good)); assert.ok(sum(car({ dent: [0.8, 0, 0, 0, 0] })) < sum(good));
});
test('older saves become a choice of three', () => { assert.equal(guideOf(true), 'full'); assert.equal(guideOf(false), 'off'); assert.equal(guideOf('brake'), 'brake'); assert.equal(guideOf(undefined), 'full'); assert.deepEqual(Object.keys(GUIDES), ['full', 'brake', 'off']); });
test('the flamingo races have no racing line', () => { for (const f of ['game/Session.js', 'ui/HUD.js', 'main.js']) assert.ok(!/racing line|guide\.js|brakeSign/i.test(fs.readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')), f); });
