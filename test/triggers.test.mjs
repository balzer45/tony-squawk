import test from 'node:test';
import assert from 'node:assert/strict';
import { FX, Triggers, crc32, readSticks, report, sameHands } from '../src/input/dualsense.js';
import { feelFor, gunFeel, raceFeel, swingFeel } from '../src/input/triggers.js';
import { GUNS } from '../src/party/opsGuns.js';

const hex = (a) => Array.from(a, (v) => v.toString(16).padStart(2, '0')).join(' ');
test('trigger effects are packed the way the controller expects', () => {
  assert.equal(hex(FX.off()), '05 00 00 00 00 00 00 00 00 00 00');
  assert.equal(hex(FX.push(0, 8)), '21 ff 03 ff ff ff 3f 00 00 00 00', 'full force everywhere');
  assert.equal(hex(FX.push(9, 1)), '21 00 02 00 00 00 00 00 00 00 00'); assert.equal(hex(FX.push(9, 8)), '21 00 02 00 00 00 38 00 00 00 00');
  assert.equal(hex(FX.snap(2, 5, 8)), '25 24 00 07 00 00 00 00 00 00 00'); assert.equal(hex(FX.buzz(9, 1, 30)), '26 00 02 00 00 00 00 00 00 1e 00');
  for (const e of [FX.push(3, 0), FX.buzz(3, 0, 20), FX.snap(3, 6, 0)]) assert.equal(e, FX.off()); for (let a = -2; a < 12; a++) for (let b = -2; b < 12; b++) for (const e of [FX.push(a, b, 20), FX.buzz(a, b, 999), FX.snap(a, b, 99)]) { assert.equal(e.length, 11); assert.ok(e.every((v) => Number.isInteger(v) && v >= 0 && v < 256), `${a} ${b}`); }
});
test('reports carry both triggers and touch nothing else', () => {
  const L = FX.push(1, 2), R = FX.snap(3, 5, 6), usb = report(L, R); assert.equal(usb.id, 2); assert.equal(usb.data.length, 47); assert.equal(usb.data[0], 0x0c); assert.deepEqual([...usb.data.slice(10, 21)], R); assert.deepEqual([...usb.data.slice(21, 32)], L); assert.ok([...usb.data.slice(1, 10), ...usb.data.slice(32)].every((v) => v === 0)); assert.equal(report(L, R, { size: 63 }).data.length, 63);
  const air = report(L, R, { blue: true, seq: 19 }); assert.equal(air.id, 0x31); assert.equal(air.data.length, 77); assert.equal(air.data[0], 0x30); assert.equal(air.data[1], 0x10); assert.deepEqual([...air.data.slice(2, 49)], [...usb.data]); assert.equal(crc32([...'123456789'].map((c) => c.charCodeAt(0))), 0xcbf43926, 'the usual check value');
  const sum = crc32([0xa2, 0x31, ...air.data.slice(0, 73)]); assert.deepEqual([...air.data.slice(73)], [sum & 255, (sum >>> 8) & 255, (sum >>> 16) & 255, sum >>> 24]);
});
test('two of the same controller are told apart by who moves the stick', () => {
  const v = (...b) => new DataView(Uint8Array.from([...b, ...Array(12).fill(0)]).buffer), q = readSticks(0x31, v(0, 255, 128, 128, 128, 0, 255)); assert.ok(Math.abs(q[0] - 1) < 0.01 && Math.abs(q[1]) < 0.01 && q[5] === 1); assert.equal(readSticks(9, v(0)), null);
  assert.equal(sameHands([0, 0, 0, 0, 0, 0], [[0, [0, 0, 0, 0, 0, 0]]]), null, 'nobody is moving'); assert.equal(sameHands(q, [[0, [0, 0, 0, 0, 0, 0]], [1, [1, 0, 0, 0, 0, 1]]]), 1); assert.equal(sameHands(q, [[0, [1, 0, 0, 0, 0, 1]], [1, [1, 0, 0, 0, 0, 1]]]), null, 'both at once');
});
/** A pretend controller that remembers what it was sent. */
const fake = (blue = false) => { const sent = []; return { sent, vendorId: 0x054c, productId: 0x0ce6, opened: false, collections: [{ outputReports: [{ reportId: 2, items: [{ reportSize: 8, reportCount: 47 }] }, ...(blue ? [{ reportId: 0x31, items: [] }] : [])] }], async open() { this.opened = true; }, async sendReport(id, data) { sent.push([id, data]); }, addEventListener(n, f) { this.hear = f; }, removeEventListener() { this.hear = null; } }; };
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms)), seat = (n) => ({ slots: [0, 1, 2, 3].map((i) => ({ index: i < n ? i : -1, model: i < n ? 'DualSense' : '' })) });
test('connecting, sending only changes, switching off and letting go', async () => {
  const dev = fake(), T = new Triggers(seat(1), { getDevices: async () => [], requestDevice: async () => [dev], addEventListener() {} }); assert.ok(T.able); assert.equal(await T.ask(), true); assert.equal(dev.sent.length, 1, 'a short hello'); T.list[0].hello = 0;
  const want = [[FX.off(), FX.snap(3, 5, 6)]]; await wait(15); T.frame(want); await wait(15); T.frame(want); T.frame(want); assert.equal(dev.sent.length, 2, 'the same feel is sent once'); assert.equal(dev.sent[1][1][10], 0x25);
  await wait(15); T.level = 0; T.frame(want); assert.equal(dev.sent.at(-1)[1][10], 0x05, 'off'); T.rest(); assert.equal(dev.sent.at(-1)[1][10], 0x05);
});
test('without permission, or without WebHID, nothing breaks', async () => {
  const none = new Triggers(seat(1), null); assert.equal(none.able, false); assert.equal(await none.ask(), false); none.frame([[FX.off(), FX.off()]]); const no = new Triggers(seat(1), { getDevices: async () => { throw new Error('no'); }, requestDevice: async () => { throw Object.assign(new Error('x'), { name: 'SecurityError' }); }, addEventListener() {} }); assert.equal(await no.ask(), false); assert.match(no.note, /mouse click/);
  const shut = fake(); shut.open = async () => { throw new Error('NotAllowed'); }; const T = new Triggers(seat(1), { getDevices: async () => [], requestDevice: async () => [shut], addEventListener() {} }); assert.equal(await T.ask(), false); assert.match(T.note, /steam-devices/);
});
test('two controllers find their own seats', async () => {
  const a = fake(), b = fake(true), T = new Triggers(seat(2), { getDevices: async () => [a, b], addEventListener() {} }); await wait(5); assert.equal(T.on, 2); for (const d of T.list) d.hello = 0; const pad = (x) => ({ axes: [x, 0, 0, 0], buttons: [] }), pads = [pad(-1), pad(1)], wants = [[FX.push(1, 2), FX.off()], [FX.push(1, 6), FX.off()]];
  await wait(15); T.frame(wants, pads); assert.ok(T.list.every((d) => d.seat < 0)); const say = (d, x) => d.hear({ reportId: 1, data: new DataView(Uint8Array.from([x, 128, 128, 128, 0, 0, ...Array(57).fill(0)]).buffer) }); say(a, 255); say(b, 0); T.frame(wants, pads); assert.deepEqual(T.list.map((d) => d.seat), [1, 0]); assert.equal(b.sent.at(-1)[0], 0x31);
});
test('every game asks for something sensible', () => {
  const ok = (e) => { assert.equal(e.length, 2); for (const q of e) assert.equal(q.length, 11); }; for (const G of Object.values(GUNS)) for (const firing of [true, false]) ok(gunFeel({ gun: 'x', ammo: { x: 3 }, load: 0 }, G, firing)); assert.notDeepEqual(gunFeel({ gun: 'x', ammo: { x: 3 }, load: 0 }, GUNS.m24)[1], gunFeel({ gun: 'x', ammo: { x: 3 }, load: 0 }, GUNS.m1911)[1]); assert.equal(gunFeel({ gun: 'x', ammo: { x: 0 }, load: 0 }, GUNS.ak, true)[1], FX.off(), 'an empty gun goes slack');
  const run = { speed: 50, grounded: true, airTime: 0, drift: { mode: 'none' }, shiftT: 0 }; assert.notDeepEqual(raceFeel(run, { brake: 0 })[0], raceFeel({ ...run, speed: 2 }, { brake: 0 })[0], 'the brake stiffens with speed'); assert.notDeepEqual(raceFeel(run, {})[1], raceFeel({ ...run, shiftT: 0.1 }, {})[1], 'a gear change kicks'); assert.equal(raceFeel({ ...run, grounded: false, airTime: 1 }, {})[1], FX.off());
  assert.notDeepEqual(swingFeel({ mode: 'swing', meter: { at: 0.1, power: null } })[1], swingFeel({ mode: 'swing', meter: { at: 0.9, power: null } })[1]); assert.equal(feelFor(null, [], { live: true }), null); assert.equal(feelFor({ sim: {}, ctx: 'attract' }, [], { live: true }), null);
});
