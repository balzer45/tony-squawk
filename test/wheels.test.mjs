// Racing wheels: Moza and PXN by name, the buttons of a Moza ES, pedals that rest at either end, the walk through a wheel, and the view for a sim rig.
import test from 'node:test'; import assert from 'node:assert/strict';
import { awake, readWheel, wheelOf } from '../src/input/wheels.js'; import { PadSetup, WHEEL_ASKS, cleanMaps, normal } from '../src/input/pads.js'; import { FIELDS, VIEWS, cleanCars } from '../src/motor/garage.js';
const MOZA = 'MOZA R5 Base (Vendor: 346e Product: 0004)', pad = (id, axes, down = [], n = 32) => ({ index: 0, id, connected: true, mapping: '', axes, buttons: Array.from({ length: n }, (_, i) => ({ pressed: down.includes(i), value: down.includes(i) ? 1 : 0 })) });
test('Moza and PXN wheels are known by name and by number', () => {
  for (const [id, name] of [[MOZA, 'Moza wheel'], ['Gudsen MOZA R9 Base', 'Moza wheel'], ['346e-0014-Base', 'Moza wheel'], ['Racing (Vendor: 11ff Product: 3245)', 'PXN V10 wheel'], ['PXN-V12 Lite (Vendor: 11ff Product: 1112)', 'PXN V12 Lite wheel'], ['11ff-1211-x', 'PXN V12 Lite wheel'], ['x (Vendor: 11ff Product: 1212)', 'PXN V12 wheel'], ['x (Vendor: 36e6 Product: 400f)', 'PXN VD6 wheel'], ['PXN-V9 Racing Wheel', 'PXN V9 wheel'], ['PXN something', 'PXN wheel']]) assert.equal(wheelOf(id)?.name, name, id);
  assert.equal(wheelOf('Xbox 360 Controller (XInput STANDARD GAMEPAD)'), null); assert.equal(wheelOf('Logitech G29 Driving Force Racing Wheel (Vendor: 046d Product: c24f)').unsure, false);
});
test('every button of a Moza ES does what its number says', () => {
  const at = (k) => normal(awake(pad(MOZA, [0, 0, 1, 0, 0, 1], [k - 1], 40), new Set()), null).buttons.flatMap((b, i) => (b.pressed ? [i] : []));
  for (const [no, std] of [[1, 0], [2, 1], [3, 3], [4, 2], [5, 12], [6, 15], [7, 13], [8, 14], [13, 4], [14, 5], [21, 10], [22, 11], [23, 2], [24, 17], [25, 9], [36, 9]]) assert.deepEqual(at(no), [std], `button ${no}`);
  const p = pad(MOZA, [0.25, 0, 1, 0, 0, 1], [13]), r = readWheel(p, normal(p, null), null); assert.equal(r.turn, 0.25); assert.ok(r.up && !r.down);
});
test('pedals may rest at either end, and say nothing before they are touched', () => {
  for (const up of [1, -1]) { const seen = new Set(), rest = new Map(), read = (gas, brk) => { const p = normal(awake(pad(MOZA, [0, 0, gas, 0, 0, brk]), seen, null, rest), null); return [p.buttons[7].value + 0, p.buttons[6].value + 0]; }; assert.deepEqual(read(0, 0), [0, 0]); assert.deepEqual(read(up, up), [0, 0]); assert.deepEqual(read(-up, up), [1, 0]); assert.deepEqual(read(up, -up), [0, 1]); const [half] = read(0.0001, up); assert.ok(Math.abs(half - 0.5) < 0.01); }
});
test('the walk through a wheel finds the wheel, both pedals and the paddles, even when pedals start silent', () => {
  for (const up of [1, -1]) {
    const axes = [0.05, 0, 0, 0], rest = [...axes], S = new PadSetup(pad('PXN-V10', axes)), tick = (n = 12, down = []) => { for (let i = 0; i < n; i++) S.step(pad('PXN-V10', [...rest], down), 1 / 60); }; assert.ok(S.wheel); tick();
    assert.equal(S.asking, 'Left stick right'); rest[0] = 0.4; tick(60); rest[0] = 0; assert.equal(S.asking, 'R2'); tick(); rest[3] = up; tick(); assert.equal(S.asking, 'R2', 'its first word is where it rests'); rest[3] = -up; tick(30); assert.equal(S.asking, 'L2'); rest[3] = up; tick(); rest[1] = up; tick(); rest[1] = -up; tick(30); rest[1] = up; assert.equal(S.asking, 'R1'); tick(); tick(12, [4]); tick(); tick(12, [5]); tick(); assert.equal(S.asking, 'Cross');
    const map = cleanMaps({ x: S.map }).x, seen = new Set(), read = (a) => normal(awake(pad('PXN-V10', a), seen, map), map); assert.deepEqual(read([0, 0, 0, 0]).buttons.slice(6, 8).map((b) => b.value + 0), [0, 0]); assert.equal(read([0.5, up, 0, -up]).buttons[7].value, 1); assert.equal(read([0.5, up, 0, -up]).buttons[6].value + 0, 0); assert.equal(readWheel(pad('PXN-V10', [0.4, up, 0, up]), read([0.4, up, 0, up]), map).turn, 1, 'what was held as full lock is full lock'); assert.equal(readWheel(pad('PXN-V10', [0.2, up, 0, up]), read([0.2, up, 0, up]), map).turn, 0.5);
  } assert.ok(Object.keys(WHEEL_ASKS).length > 12);
});
test('the view a race starts with is kept, and nonsense is not', () => {
  const c = cleanCars({ view: 'sim', field: 46, rig: true }); assert.deepEqual([c.view, c.field, c.rig], ['sim', 46, true]); assert.deepEqual(cleanCars({ view: 'moon', field: 900, rig: 'yes' }).view, 'chase'); assert.equal(cleanCars({ field: 900 }).field, 38); assert.equal(cleanCars({ rig: 'yes' }).rig, false); assert.equal(new Set(Object.values(VIEWS).map((v) => v[2])).size, 5); assert.ok(FIELDS[38]);
});
test('a pedal axis that will not sit still does not stop a paddle being set up', () => {
  const axes = [0, 0, 0, 0], S = new PadSetup(pad('PXN-V10', axes)); let t = 0;
  const frame = (down = []) => { axes[2] = Math.sin(t += 0.9); axes[3] = Math.cos(t * 1.7); return S.step(pad('PXN-V10', axes, down), 1 / 60); };
  for (let i = 0; i < 30; i++) frame(); assert.equal(S.asking, 'Left stick right', 'rest is learned even while pedals float');
  axes[0] = 1; for (let i = 0; i < 90; i++) frame(); axes[0] = 0; for (let i = 0; i < 5; i++) frame();
  assert.notEqual(S.asking, 'Left stick right', 'full lock still counts');
  for (let i = 0; i < 30 && S.asking !== 'R1'; i++) { if (['R2', 'L2', 'L1'].includes(S.asking)) S.skip(); frame(); }
  assert.equal(S.asking, 'R1'); frame([13]); assert.equal(S.map.R1?.b, 13, 'the paddle is a button even while an axis moves');
});
