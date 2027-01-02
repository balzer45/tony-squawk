import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
let pads = []; const heard = {};
globalThis.addEventListener ??= (k, f) => { (heard[k] ??= []).push(f); }; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true });
const { InputManager, BTN } = await import('../src/input/InputManager.js');
const pad = () => ({ index: 0, id: 'Vendor: 054c Product: 0ce6', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) }), set = (p, b, on) => { p.buttons[b] = { pressed: on, value: on ? 1 : 0 }; };
test('the button that closes a menu does nothing in the game until it has been let go', () => {
  const p = pad(); pads = [p]; const io = new InputManager(); let up = true; io.menuUp = () => up; set(p, BTN.TRIANGLE, true); io.poll(); set(p, BTN.TRIANGLE, false); io.poll();
  set(p, BTN.CROSS, true); set(p, BTN.R2, true); assert.ok(io.poll().menu.ok, 'the menu hears it'); up = false; let q = io.poll().players[0]; assert.ok(!q.jump && !q.boost, 'the game does not'); assert.ok(q.throttle > 0.9, 'gas may be held ready');
  set(p, BTN.CROSS, false); io.poll(); set(p, BTN.CROSS, true); q = io.poll().players[0]; assert.ok(q.jump && q.boost, 'a new press counts'); up = true; set(p, BTN.RIGHT, true); assert.equal(io.poll().menu.push, 1, 'holding right still moves a slider');
});
test('the same goes for keys, also for Enter, which clicks before the next frame', () => {
  pads = []; const io = new InputManager(), press = (code) => heard.keydown.at(-1)({ code, target: {}, preventDefault() {} }), lift = (code) => heard.keyup.at(-1)({ code }); let up = true; io.menuUp = () => up; io.poll();
  press('Space'); press('KeyW'); up = false; let q = io.poll().players[0]; assert.ok(!q.jump && !q.drift); assert.equal(q.throttle, 1); assert.ok(!io.poll().players[0].jump); lift('Space'); io.poll(); press('Space'); assert.ok(io.poll().players[0].jump);
});
test('the frame loop gives the game no input while a menu is up', () => { const m = fs.readFileSync('src/main.js', 'utf8'); assert.match(m, /players = covered\(\) \? idle\(\) : polled\.players/); assert.match(m, /input\.menuUp = covered/); });

test('the cursor keeps analog movement between edges, follows the stick pushed furthest and respects seat ownership', async () => {
  const { movePointer } = await import('../src/ui/menuPointer.js');
  const p = pad(); pads = [p]; const io = new InputManager(); io.menuUp = () => true;
  set(p, BTN.CROSS, true); assert.ok(io.poll().menu.hold); set(p, BTN.CROSS, false); p.axes[0] = 0.8;
  const a = io.poll().menu, b = io.poll().menu; assert.ok(!b.hold);
  assert.deepEqual(a.pointer, { x: 0.8, y: 0 }); assert.deepEqual(b.pointer, a.pointer); assert.ok(!b.right);
  const center = { x: 400, y: 300 }, step = (pos, dt) => movePointer(pos, a.pointer, dt, 800, 600);
  assert.ok(step(center, 0.02).x > 400); assert.ok(Math.abs(step(step(center, 0.01), 0.01).x - step(center, 0.02).x) < 1e-6);
  assert.equal(step({ x: 798, y: 300 }, 0.05).x, 799);
  const two = { ...pad(), index: 1 }; pads = [p, two]; set(two, BTN.CROSS, true); io.poll(); set(two, BTN.CROSS, false); two.axes[1] = 0.3; assert.deepEqual(io.poll().menu.pointer, { x: 0.8, y: 0 }, 'a second stick that drifts does not take it away'); pads = [p];
  io.only = 1; assert.equal(io.poll().menu.pointer, undefined); io.only = null; p.axes[0] = 0.1; assert.equal(io.poll().menu.pointer, undefined);
});
test('the D-pad steps, it does not push the cursor', () => {
  const p = pad(); pads = [p]; const io = new InputManager(); io.menuUp = () => true; set(p, BTN.CROSS, true); io.poll(); set(p, BTN.CROSS, false); io.poll();
  set(p, BTN.DOWN, true); const m = io.poll().menu; assert.ok(m.down && m.pad); assert.equal(m.pointer, undefined); assert.ok(!io.poll().menu.down);
});
const ROWS = [0, 1, 2].map((i) => ({ left: 100, right: 400, top: 100 + i * 30, bottom: 125 + i * 30 })), AREA = { left: 0, right: 800, top: 0, bottom: 600 }, still = { x: 0, y: 0 };
test('a cursor in a list: rests on what is picked, goes where the stick goes, settles on the closest answer', async () => {
  const { PanePointer } = await import('../src/ui/menuPointer.js'), C = new PanePointer(), go = (stick, o = {}) => C.step({ stick, dt: 1 / 60, rows: ROWS, area: AREA, pick: 0, key: 'a', ...o });
  assert.equal(go(still), 0); assert.ok(!C.free); assert.ok(C.p.x <= 400 && C.p.x > 380, 'beside the words, not on them');
  for (let i = 0; i < 30 && C.at !== 2; i++) go({ x: 0, y: 1 }); assert.equal(C.at, 2); assert.ok(C.free);
  C.p = { x: 430, y: 170 }; assert.equal(go({ x: 0.03, y: 0 }), -1, 'over nothing'); for (let i = 0; i < 40; i++) go(still); assert.equal(C.at, 2, 'let go: it settles'); assert.ok(C.p.x < 400);
  C.p = { x: 700, y: 500 }; for (let i = 0; i < 40; i++) go(still); assert.equal(C.at, -1); assert.deepEqual(C.p, { x: 700, y: 500 }, 'far from everything it stays put');
  assert.equal(go(still, { key: 'b', pick: 1 }), 1, 'a new question starts on its first answer'); assert.ok(!C.free);
  for (let i = 0; i < 400; i++) go({ x: 1, y: 1 }, { key: 'b', area: { left: 0, right: 400, top: 0, bottom: 300 } }); assert.ok(C.p.x < 400 && C.p.y < 300, 'never into the next view');
});
test('what a cursor is on reaches the rules, also from another computer', async () => {
  const { packInput, readInput, REST } = await import('../src/net/wire.js'), { ROW } = await import('../src/hangout/hang.js');
  for (let i = 0; i < 12; i++) assert.equal(Math.round(readInput(packInput({ ...REST, at: (i + 1) * ROW })).at / ROW) - 1, i); assert.equal(Math.round(REST.at / ROW) - 1, -1);
});
