import test from 'node:test';
import assert from 'node:assert/strict';
import { groundUnder, knockOf, packGround, sidesOf, splitHit, wheelOf } from '../src/motor/feel.js';
import { buzzOf } from '../src/motor/hands.js';
import { forceOf } from '../src/input/force.js';
import { InputManager } from '../src/input/InputManager.js';
import { PartySim } from '../src/party/PartySim.js';
import { place } from '../src/motor/track.js';
import { field } from './helpers.mjs';

const on = (fl, fr, rl = fl, rr = fr) => packGround({ on0: fl, on1: fr, on2: rl, on3: rr }), car = (under, o = {}) => ({ speed: 40, under, at: 0, flat: [0, 0, 0, 0], ...o });
/** Average and highest over 200 m of driving. */
const drive = (fn) => { let sum = 0, top = 0, n = 0; for (let at = 0; at < 200; at += 0.4) { const v = fn(at); sum += v; top = Math.max(top, Math.abs(v)); n++; } return [sum / n, top]; };

test('the ground under four tires fits in one number and comes back out', () => { for (const k of ['road', 'curb', 'apron', 'grass', 'gravel', 'tar', 'pit']) { const u = on(k, 'road', 'gravel', 'curb'); assert.deepEqual([0, 1, 2, 3].map((q) => groundUnder({ under: u }, q)), [k, 'road', 'gravel', 'curb']); } assert.equal(groundUnder({}, 2), 'road'); });
test('a curb under the left tires is felt on the left, one on the right on the right, and a smooth road not at all', () => {
  const L = (u, i) => drive((at) => sidesOf(car(u, { at }))[i])[0]; assert.ok(L(on('curb', 'road'), 0) > 0.15); assert.equal(L(on('curb', 'road'), 1), 0); assert.equal(L(on('road', 'curb'), 0), 0); assert.ok(L(on('road', 'curb'), 1) > 0.15); assert.equal(L(on('road', 'road'), 0), 0);
  const [lo, hi] = [0, 1].map((i) => drive((at) => buzzOf(car(on('curb', 'road'), { at }), 1, 'full')[i])[0]); assert.ok(lo > 4 * hi, `${lo} ${hi}`); const half = drive((at) => buzzOf(car(on('curb', 'road'), { at }), 1, 'soft')[0])[0]; assert.ok(Math.abs(half - lo / 2) < 0.01);
  assert.ok(L(on('road', 'road', 'curb', 'road'), 0) > 0.1, 'a rear tire alone too'); assert.deepEqual(sidesOf(car(on('gravel', 'gravel'), { speed: 0 })), [0, 0], 'nothing while standing');
});
test('every ground has its own strength: apron, grass, curb, gravel', () => { const S = ['pit', 'apron', 'grass', 'curb', 'gravel'].map((k) => drive((at) => sidesOf(car(on(k, 'road'), { at }))[0])[1]); for (let i = 1; i < S.length; i++) assert.ok(S[i] > S[i - 1] * 1.05, S.join(' ')); });
test('joints of concrete tick, a flat tire thumps, and a wall rubs on its side', () => { const T = { V: { concrete: true } }; assert.ok(drive((at) => sidesOf(car(0, { at }), T)[0])[1] > 0.05); assert.ok(sidesOf(car(0, { flat: [0, 1, 0, 0] }))[1] > 0); assert.equal(sidesOf(car(0, { flat: [0, 1, 0, 0] }))[0], 0); assert.ok(sidesOf(car(0, { rub: 1 }))[0] > 0.2 && sidesOf(car(0, { rub: 1 }))[1] === 0 && sidesOf(car(0, { rub: -1 }))[1] > 0.2); });
test('a racing wheel is tugged towards the tire that drags, shakes over a curb, and goes light on grass', () => {
  for (const k of ['curb', 'grass', 'gravel']) { assert.ok(drive((at) => wheelOf(car(on(k, 'road'), { at })).f)[0] < -0.02, k); assert.ok(drive((at) => wheelOf(car(on('road', k), { at })).f)[0] > 0.02, k); } assert.deepEqual(wheelOf(car(0)), { f: 0, loose: 0 }); assert.equal(wheelOf(car(on('grass', 'grass'))).loose, 1); assert.equal(wheelOf(car(on('road', 'road', 'curb', 'curb'))).f, 0, 'the rear tires are not joined to it');
  assert.ok(Math.abs(forceOf({ lat: 1 }, 0.2, 0, 'grand', 0, 1)) < Math.abs(forceOf({ lat: 1 }, 0.2, 0, 'grand'))); for (let at = 0; at < 60; at += 0.3) assert.ok(Math.abs(forceOf({ lat: 3 }, 1, 2, 'grand', wheelOf(car(on('gravel', 'road'), { at })).f)) <= 1);
});
test('dropping onto a curb knocks on that side, once, and a hit is felt where it came from', () => { const b = car(on('curb', 'road')), K = knockOf(0, b); assert.ok(K.sides[0] > 0.2 && K.sides[1] === 0 && K.front < 0); assert.deepEqual(knockOf(b.under, b).sides, [0, 0]); assert.deepEqual(knockOf(on('curb', 'road'), car(0)).sides, [0, 0], 'not when it leaves it'); assert.deepEqual(knockOf(undefined, b).sides, [0, 0]); assert.deepEqual(splitHit(1), [1, 0.25]); assert.deepEqual(splitHit(-1), [0.25, 1]); assert.deepEqual(splitHit(0), [1, 1]); });
test('controllers with motors in the triggers feel the sides there too, all others as before', () => {
  const sent = [], pad = (effects) => ({ vibrationActuator: { effects, playEffect: async (k, o) => void sent.push([k, o]) } }); globalThis.addEventListener ??= () => {}; const R = new InputManager().slots.map((q) => q.rumble);
  Object.assign(R[0], { low: 0.5, high: 0.1, trig: [0.6, 0] }); R[0].flush(pad(['dual-rumble', 'trigger-rumble']), 1); Object.assign(R[1], { low: 0.5, high: 0.1, trig: [0.6, 0] }); R[1].flush(pad(['dual-rumble']), 1); assert.equal(sent[0][0], 'trigger-rumble'); assert.equal(sent[0][1].leftTrigger, 0.6); assert.equal(sent[0][1].rightTrigger, 0); assert.equal(sent[1][0], 'dual-rumble'); assert.equal(sent[1][1].strongMagnitude, 0.5);
});
test('on a real track: a car put with its left tires on a curb says so, and so does one on the right', () => {
  const s = new PartySim('formula', field('look', 3, 6).map((e, i) => ({ ...e, human: i ? -1 : 0 })), { seed: 'feel', extra: { car: { venue: 'spielberg', laps: 3, field: 6, drama: false } } }), T = s.track; for (let i = 0; i < 6000 && ['film', 'plan'].includes(s.flag); i++) { for (const b of s.birds) if (b.book) b.book.ready = true; s.step([]); }
  const b = s.birds[0]; let at = -1; for (let i = 0; i < T.n; i++) if (Math.abs(T.K[i]) > 1 / 300 && Math.abs(i * T.ds - T.len / 2) < T.len * 0.35) { at = i * T.ds; break; } assert.ok(at > 0); s.flag = 'green'; const tires = b.mind.spec.track / 2;
  for (const side of [1, -1]) {   // a place left of the middle counts below 0
    const p = place(T, at, -side * (T.hw[Math.round(at / T.ds)] + 0.6 - tires)); Object.assign(b, { x: p.x, z: p.z, y: p.y, psi: p.h }); Object.assign(b.mind.c, { vx: 25, vy: 0, r: 0 }); b.mind.p.i = Math.round(at / T.ds); b.mind.p.s = at; s.step([]); const got = [0, 1, 2, 3].map((q) => groundUnder(b, q)); assert.equal(got[side > 0 ? 0 : 1], 'curb', `${side} ${got}`); assert.equal(got[side > 0 ? 1 : 0], 'road', `${side} ${got}`); }
});
