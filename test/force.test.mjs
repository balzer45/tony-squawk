// Force feedback, felt by a make-believe wheel that takes the bytes apart by itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { LogiWheel, PidWheel, STRENGTHS, connectForce, feelOut, forceName, forceOf, pushWheel, readPID, restWheel, resumeForce } from '../src/input/force.js';
import { cleanCars } from '../src/motor/garage.js';

const V = (usage, reportSize, logicalMinimum, logicalMaximum, more = {}) => ({ usages: [usage], reportSize, reportCount: 1, logicalMinimum, logicalMaximum, unitExponent: 0, isArray: false, isRange: false, isConstant: false, ...more }), P = (u) => 0x0f0000 | u, PAD = (n) => V(0, n, 0, 0, { isConstant: true, usages: [] });
const INDEX = V(P(0x22), 8, 1, 40), TYPE = V(0, 8, 1, 12, { usages: [0x26, 0x27, 0x30, 0x31, 0x32, 0x33, 0x34, 0x40, 0x41, 0x42, 0x43].map(P), isArray: true });
/** Its description, with everything listed at the top and the inner collections holding only their own part, as real wheels nest it. */
const TELLS = (max = 10000) => [{ usagePage: 1, usage: 4, inputReports: [], featureReports: [{ reportId: 5, items: [TYPE, V(0x01003b, 10, 0, 511), PAD(6)] }, { reportId: 6, items: [INDEX, V(0, 8, 1, 3, { usages: [0x8c, 0x8d, 0x8e].map(P), isArray: true }), V(P(0xac), 16, 0, 65535)] }],
  outputReports: [{ reportId: 1, items: [INDEX, TYPE, V(P(0x50), 16, 0, 32767, { unitExponent: -3 }), V(P(0x54), 16, 0, 32767, { unitExponent: -3 }), V(P(0x51), 16, 0, 32767, { unitExponent: -3 }), V(P(0x52), 8, 0, 255), V(P(0x53), 8, 1, 8), V(0x010030, 1, 0, 1, { usages: [0x010030, 0x010031], reportCount: 2 }), V(P(0x56), 1, 0, 1), PAD(5), V(0x0a0001, 8, 0, 255, { usages: undefined, isRange: true, usageMinimum: 0x0a0001, usageMaximum: 0x0a0002, reportCount: 2 }), V(P(0xa7), 16, 0, 32767, { unitExponent: -3 })] },
    { reportId: 2, items: [INDEX, V(P(0x70), 16, -max, max)] }, { reportId: 3, items: [INDEX, V(P(0x70), 16, 0, max), V(P(0x6f), 16, -max, max), V(P(0x71), 8, 0, 255), V(P(0x72), 16, 0, 32767)] },
    { reportId: 10, items: [INDEX, V(0, 8, 1, 3, { usages: [0x79, 0x7a, 0x7b].map(P), isArray: true }), V(P(0x7c), 8, 0, 255)] }, { reportId: 12, items: [V(0, 8, 1, 6, { usages: [0x97, 0x98, 0x99, 0x9a, 0x9b, 0x9c].map(P), isArray: true })] }, { reportId: 13, items: [V(P(0x7e), 8, 0, 255)] }], children: [{ usagePage: 0x0f, usage: 0x21, outputReports: [{ reportId: 1, items: [INDEX] }], children: [] }] }];
class Wheel {
  constructor(o = {}) { Object.assign(this, { vendorId: 0x346e, productId: 4, productName: 'MOZA R5', opened: false, collections: TELLS(), log: [], live: false, force: 0, made: 0, slow: 2, turn: 0, way: 1, ...o }); }
  async open() { if (this.locked) throw new Error('NotAllowedError'); this.opened = true; }
  async sendReport(id, b) {
    if (this.gone) throw new Error('gone'); this.log.push([id, ...b]); const d = new DataView(b.buffer);
    if (id === 12) { assert.equal(b.length, 1); if (b[0] === 4) this.made = 0; if (b[0] === 1) this.power = true; }
    if (id === 1) { assert.equal(b.length, 15); assert.equal(b[0], 7, 'the place the wheel gave'); assert.equal(b[1], 1, 'a constant force'); this.lasts = d.getUint16(2, true); this.gain = b[8]; this.bits = b[10]; this.dir = b[11]; }
    if (id === 2) { assert.equal(b.length, 3); assert.equal(b[0], 7); this.force = d.getInt16(1, true) / 10000; if (this.live) this.turn += this.force * this.way * 0.2; } if (id === 10) { assert.equal(b.length, 3); this.live = b[1] === 1; this.starts = (this.starts ?? 0) + this.live; }
  }
  async sendFeatureReport(id, b) { assert.equal(id, 5); assert.equal(b.length, 3); assert.equal(b[0], 1); this.made++; }
  async receiveFeatureReport(id) { assert.equal(id, 6); return new DataView(new Uint8Array([6, ...(this.slow-- > 0 ? [0, 0] : [7, this.full ? 2 : 1]), 0, 0]).buffer); }
}
const wait = (n) => new Promise((ok) => setTimeout(ok, n)), browser = (list) => Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { hid: { requestDevice: async () => list, getDevices: async () => list }, getGamepads: () => list.map((w) => ({ id: `MOZA R5 Base (Vendor: ${w.vendorId.toString(16)} Product: 0004)`, axes: [w.turn] })) } });

test('a wheel that speaks the standard language is made ready as it asks: reset, power on, one force that dies by itself', async () => {
  const w = new Wheel(), p = new PidWheel(w); await p.start(); assert.equal(p.block, 7); assert.ok(w.power && w.made === 1); assert.equal(w.lasts, 1000, 'never endless'); assert.equal(w.gain, 255); assert.equal(w.bits, 4, 'one direction for all axes'); assert.equal(w.dir, 64, 'east'); assert.deepEqual(w.log.slice(0, 4).map((l) => l.slice(0, 2)), [[12, 4], [12, 3], [12, 1], [13, 255]]);
  for (const [f, v] of [[1, 1], [-1, -1], [0.5, 0.5], [0, 0]]) { await p.level(f, 1000); assert.ok(Math.abs(w.force - v) < 0.001); } const n = w.starts; await p.level(0.2, 1100); assert.equal(w.starts, n); await p.level(0.2, 1500); assert.equal(w.starts, n + 1, 'kept alive'); await p.stop(); assert.ok(!w.live && w.force === 0);
});
test('a full memory, no answer, or a device without force is said, not guessed', async () => {
  await assert.rejects(new PidWheel(new Wheel({ full: true })).start()); await assert.rejects(new PidWheel(new Wheel({ slow: 1e9 })).start()); assert.equal(readPID([{ usagePage: 1, usage: 4, inputReports: [], outputReports: [], featureReports: [], children: [] }]), null); assert.equal(readPID(undefined), null);
  browser([]); assert.equal(await connectForce(), 'none'); browser([new Wheel({ collections: [] })]); assert.equal(await connectForce(), 'mute'); browser([new Wheel({ locked: true })]); assert.equal(await connectForce(), 'shut'); assert.equal(forceName(), '');
});
test('connected in the game: it finds out which way it pulls, never jerks, keeps to the strength, and lets go', async () => {
  for (const way of [1, -1]) { const w = new Wheel({ way }); browser([new Wheel({ collections: [] }), w]); assert.equal(await connectForce(), 'on'); assert.equal(forceName(), 'MOZA R5'); assert.equal(await feelOut(), way < 0); await wait(30); assert.ok(!w.live); assert.ok(Math.max(...w.log.filter((l) => l[0] === 2).map((l) => Math.abs(new Int16Array(new Uint8Array(l.slice(2)).buffer)[0]))) <= 3000, 'a soft push');
    // Keep simulated frames in step with the real inactivity watchdog under CPU load.
    const got = []; let t = performance.now() + 20; const frame = () => t = Math.max(t + 16, performance.now()); for (let i = 0; i < 12; i++) { pushWheel(1, { id: 'MOZA (Vendor: 346e Product: 0004)', strength: 'medium' }, frame()); await new Promise(setImmediate); got.push(w.force); } for (let i = 1; i < got.length; i++) assert.ok(got[i] - got[i - 1] <= 0.2501); assert.ok(Math.abs(got.at(-1) - 0.6) < 0.001);
    for (let i = 0; i < 12; i++) { pushWheel(1, { strength: 'strong', flip: true }, frame()); await new Promise(setImmediate); } assert.ok(Math.abs(w.force + 1) < 0.001); pushWheel(1, { id: 'Pad (Vendor: 11ff Product: 1212)' }, t += 16); await wait(2); assert.ok(Math.abs(w.force + 1) < 0.001, 'not another player\'s'); restWheel(); await wait(20); assert.ok(!w.live && w.force === 0); }
  const w = new Wheel(); browser([w]); await connectForce(); pushWheel(1, {}); await wait(600); assert.ok(!w.live && w.force === 0, 'a game that stops driving lets go'); w.gone = true; pushWheel(1, {}); await wait(5); assert.equal(forceName(), '', 'unplugged'); const b = new Wheel(); browser([b]); await resumeForce(); assert.equal(forceName(), 'MOZA R5', 'and back by itself'); restWheel(); await wait(20);
});
test('Logitech wheels still get their own messages', async () => { const w = { sendReport: async (id, b) => void w.log.push([id, ...b]), log: [] }, l = new LogiWheel(w, 900); await l.start(); await l.level(1); await l.level(-1); await l.level(0); await l.stop(); assert.deepEqual(w.log.map((b) => b.slice(1, 5)), [[0xf5, 0, 0, 0], [0xf8, 0x81, 0x84, 3], [0x11, 8, 1, 0x80], [0x11, 8, 255, 0x80], [0x11, 8, 128, 0x80], [0x13, 0, 0, 0]]); });
test('the car pulls the wheel to the middle, more in a corner, less when the front slides, and a strong wheel does not swing by itself', () => {
  for (const kind of ['stock', 'grand']) { assert.ok(forceOf({ lat: 1 }, 0.2, 0, kind) < 0 && forceOf({ lat: 1 }, -0.2, 0, kind) > 0); assert.ok(Math.abs(forceOf({ lat: 2 }, 0.2, 0, kind)) > Math.abs(forceOf({ lat: 0 }, 0.2, 0, kind))); assert.ok(Math.abs(forceOf({ lat: 2, skid: 1 }, 0.2, 0, kind)) < Math.abs(forceOf({ lat: 2 }, 0.2, 0, kind))); assert.ok(Math.abs(forceOf({ lat: 9, rough: 1 }, 1, 9, kind, 0.5)) <= 1);
    for (const nm of [2.5, 5.5, 9]) { let x = 0.3, v = 0; const old = [0, 0]; let late = 0; for (let i = 0; i < 480; i++) { old.push(forceOf({ lat: 2.5 }, x, v, kind)); const f = old.shift() * STRENGTHS[nm > 5 ? 'medium' : 'strong'][2] * nm / 0.02 / 7.85; for (let k = 0; k < 8; k++) { v += f / 480; x += v / 480; } if (i > 300) late = Math.max(late, Math.abs(x)); } assert.ok(late < 0.1, `${kind} ${nm} Nm settles, hands off: ${late}`); } }
});
test('strength and direction are kept, and nonsense is not', () => { assert.equal(cleanCars({}).force, 'medium'); assert.equal(cleanCars({ force: 'light', flip: true }).force, 'light'); assert.equal(cleanCars({ flip: true }).flip, true); assert.equal(cleanCars({ force: 'max', flip: 1 }).force, 'medium'); assert.equal(cleanCars({ flip: 1 }).flip, false); assert.equal(STRENGTHS.off[2], 0); const sh = readFileSync(new URL('../Wheel force feedback (Linux).sh', import.meta.url), 'utf8'); for (const v of ['046d', '346e', '11ff', '36e6']) assert.ok(sh.includes(v)); });
test('on Windows the choices in a list are put back in the order USB PID says, and a flag that says 0..0 can still say 1', async () => {
  const old = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { userAgent: 'Windows NT 11' } });
  try {
    const F = await import('../src/input/force.js?windows'), messy = () => { const C = TELLS(); for (const c of C) for (const r of [...(c.outputReports ?? []), ...(c.featureReports ?? [])]) for (const i of r.items) if (i.isArray && i.usages) i.usages = [...i.usages].reverse(); const set = C[0].outputReports[0].items.find((i) => i.usages?.includes(P(0x56))); set.logicalMinimum = 0; set.logicalMaximum = 0; return C; };
    const w = new Wheel({ collections: messy() }), p = new F.PidWheel(w, F.readPID(messy())); await p.start(); await p.level(0.5, 1000); assert.equal(w.force, 0.5, 'a real constant force, not a silent other effect'); assert.equal(w.bits, 4, 'the direction flag is on'); await p.stop();
  } finally { if (old) Object.defineProperty(globalThis, 'navigator', old); else delete globalThis.navigator; }
});
test('a name without a maker number is not refused, and a different maker is', async () => {
  const w = new Wheel(); browser([w]); assert.equal(await connectForce(), 'on'); const t = performance.now() + 5000;
  pushWheel(1, { id: 'MOZA R3 Base', strength: 'strong' }, t); await wait(10); assert.ok(w.force > 0.2, 'Windows gives no vendor number');
  pushWheel(1, { id: 'Wheel (Vendor: 046d Product: c24f)', strength: 'off' }, t + 100); await wait(10); assert.equal(w.force > 0.2, true, 'another maker does not move it'); restWheel(); await wait(20);
});
test('one refused USB interface does not stop the wheel that answers', async () => {
  const bad = new Wheel({ locked: true, collections: [] }), good = new Wheel(); browser([bad, good]); assert.equal(await connectForce(), 'on'); assert.ok(good.opened); assert.ok(good.power); await good.stop?.(); restWheel(); await wait(20);
});
test('direct-drive FFB stays calm at standstill, smooth around center, and obeys damping/road/minForce settings', () => {
  assert.equal(forceOf({ speed: 0, lat: 0 }, 0.25, 0, 'grand'), 0, 'no centering snap at standstill');
  const nearZero = Math.abs(forceOf({ speed: 50, lat: 0 }, 0.002, 0, 'grand'));
  assert.ok(nearZero < 0.005, `no discontinuous step jump at center for DD: ${nearZero}`);
  const withMin = Math.abs(forceOf({ speed: 50, lat: 0 }, 0.05, 0, 'grand', 0, 0, { minForce: 'medium' }));
  const withoutMin = Math.abs(forceOf({ speed: 50, lat: 0 }, 0.05, 0, 'grand', 0, 0, { minForce: 'off' }));
  assert.ok(withMin > withoutMin, 'optional minimum force lifts light forces for gear/belt wheels');
  assert.ok(Math.abs(forceOf({ speed: 40, lat: 0 }, 0, 0.5, 'grand', 0, 0, { damp: 'high' })) > Math.abs(forceOf({ speed: 40, lat: 0 }, 0, 0.5, 'grand', 0, 0, { damp: 'low' })), 'higher damping adds resistance to wheel spin');
  assert.equal(forceOf({ speed: 40, lat: 0 }, 0, 0, 'grand', 0.4, 0, { road: 'off' }), 0, 'road effects off removes curb/road jolts');
  assert.ok(Math.abs(forceOf({ speed: 40, lat: 0 }, 0, 0, 'grand', 0.4, 0, { road: 'high' })) > Math.abs(forceOf({ speed: 40, lat: 0 }, 0, 0, 'grand', 0.4, 0, { road: 'low' })));
  const c = cleanCars({ damp: 'high', road: 'low', minForce: 'low' });
  assert.equal(c.damp, 'high'); assert.equal(c.road, 'low'); assert.equal(c.minForce, 'low');
  const def = cleanCars({ damp: 'bogus', road: 9, minForce: true });
  assert.equal(def.damp, 'medium'); assert.equal(def.road, 'medium'); assert.equal(def.minForce, 'off');
});
test('Moza SDK connection reports forceName so FFB settings appear in the menu', async () => {
  const prevWin = globalThis.window;
  globalThis.window = { mozaWheel: { available: async () => true, force: () => {}, stop: () => {} } };
  try {
    browser([]); assert.equal(await connectForce(), 'on');
    assert.equal(forceName(), 'Moza through its own SDK');
    restWheel(); await wait(20);
  } finally { if (prevWin === undefined) delete globalThis.window; else globalThis.window = prevWin; }
});
