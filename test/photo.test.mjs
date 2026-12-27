import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { photoKit, realistic, REAL } from '../src/motor/photo.js';
import { cleanCars } from '../src/motor/garage.js';
import { FEELS, stick } from '../src/motor/hands.js';
import { PRESETS, Q, cleanQuality, setQuality } from '../src/render/quality.js';
import { tasteOf } from '../src/render/finish.js';

const kit = (kind = 'stock', sky = 'day', scene = new THREE.Scene()) => photoKit({ T: { kind }, scene, sky, n: 2 }), hold = (K, b, secs, i = 0) => { let r; for (let t = 0; t < secs; t += 1 / 60) r = K.ride(i, b, 50, 1 / 60); return [...r]; };
test('both looks are there: realistic is the usual one, classic for a computer that needs things easy, and a choice stays', () => {
  assert.equal(cleanQuality({}).cars, 'real'); assert.equal(cleanQuality({ ...PRESETS.low }).cars, 'classic'); assert.equal(cleanQuality({ ...PRESETS.low, cars: 'real' }).cars, 'real'); assert.equal(cleanQuality({ cars: 'x' }).cars, 'real');
  setQuality({ cars: 'classic' }); assert.equal(realistic(), false); setQuality({ cars: 'real' }); assert.equal(realistic(), true); assert.equal(Q.cars, 'real');
  const set = readFileSync(new URL('../src/motor/motorSet.js', import.meta.url), 'utf8'); assert.match(set, /realistic\(\) \? photoKit/); assert.match(set, /index: kit \? REAL : 99/); assert.notDeepEqual(tasteOf(REAL), tasteOf(99));
});
test('a body moves on its springs: nose down on the brakes, up under power, out of the bend, and level again', () => {
  for (const kind of ['stock', 'grand']) { const K = kit(kind), stop = hold(K, { lon: -1.4 }, 1.5), go = hold(K, { lon: 0.9 }, 1.5), left = hold(K, { lat: 1.2 }, 1.5), right = hold(K, { lat: -1.2 }, 1.5), rest = hold(K, {}, 3); assert.ok(stop[1] > 0.005, `${kind} ${stop}`); assert.ok(go[1] < -0.004); assert.ok(left[0] > 0.004 && right[0] < -0.004); assert.ok(Math.abs(rest[0]) < 1e-3 && Math.abs(rest[1]) < 1e-3); }
  const K = kit(); for (const dt of [1 / 240, 1 / 20, 0.5]) for (let i = 0; i < 200; i++) assert.ok(K.ride(1, { lon: i % 7 - 3, lat: i % 5 - 2, rough: 0.2 }, 80, dt).every((v) => Math.abs(v) < 0.2), 'never off its springs, however slow the computer');
});
test('brakes glow after hard braking from speed, not from a touch, and cool down', () => {
  const K = kit('grand'), m = new THREE.Matrix4(), run = (b, sp, secs) => { let h; for (let t = 0; t < secs; t += 1 / 60) h = K.wheel(0, m, b, sp, 1 / 60, 0, 0, 0); return h; }; assert.equal(run({ brk: 0.1 }, 40, 2), 0); assert.ok(run({ brk: 1 }, 70, 1.2) > 0.4); assert.equal(run({ brk: 0 }, 50, 6), 0);
});
test('smoke starts with the angle of a slide', () => { const K = kit(), v = { speed: 30, psi: 0 }, at = (a) => K.slide({ vx: Math.sin(a) * 30, vz: Math.cos(a) * 30 }, v); assert.equal(at(0.05), 0); assert.ok(at(0.3) > 0.5); assert.ok(at(-0.3) > 0.5); assert.equal(K.slide({ vx: 2, vz: 0 }, { speed: 2, psi: 0 }), 0); });
test('every kind of weather has its sky, its light and something to mirror', () => { for (const sky of ['day', 'damp', 'rain', 'night']) { const S = new THREE.Scene(), K = kit('stock', sky, S); assert.ok(K.dome.userData.sky && S.userData.photo.exposure > 0.5 && S.userData.around.children.length > 3); assert.equal(K.light.length, 7); } });
test('the calm stick is the usual one for the cars: old games are moved over once, and a choice made since stays', () => {
  assert.equal(cleanCars().feel, 'calm'); assert.equal(cleanCars({ feel: 'normal' }).feel, 'calm'); assert.equal(cleanCars({ feel: 'quick' }).feel, 'quick'); const c = cleanCars({}); c.feel = 'normal'; assert.equal(cleanCars(JSON.parse(JSON.stringify(c))).feel, 'normal'); assert.ok(FEELS.calm && stick(0.5) < stick(0.5, 'normal'));
});
