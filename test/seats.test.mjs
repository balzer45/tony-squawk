import test from 'node:test';
import assert from 'node:assert/strict';
let pads = []; globalThis.addEventListener = () => {}; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true });
const { InputManager } = await import('../src/input/InputManager.js');
const pad = (index, id) => ({ index, id, connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) });
const press = (io, p, b) => { p.buttons[b] = { pressed: true, value: 1 }; const r = io.poll(); p.buttons[b] = { pressed: false, value: 0 }; io.poll(); return r; };

test('pads sit down in the order they press, and seats can be swapped or cleared', () => {
  const [a, b] = pads = [pad(0, 'Vendor: 054c Product: 0ce6'), pad(1, 'Vendor: 054c Product: 09cc')], io = new InputManager(); io.crew = 2; const who = () => io.slots.map((s) => s.index);
  press(io, b, 3); press(io, a, 3); assert.deepEqual(who(), [1, 0, -1, -1]); assert.equal(io.slots[0].model, 'DualShock 4');
  io.swap(0, 1); assert.deepEqual(who(), [0, 1, -1, -1]); assert.equal(io.slots[0].model, 'DualSense');
  a.axes[0] = 1; const r = io.poll(); assert.equal(r.players[0].steer, 1); assert.equal(r.players[1].steer, 0); assert.ok(r.seats[0].right && !r.seats[1].right); a.axes[0] = 0; io.poll();
  io.swap(1, 3); assert.deepEqual(who(), [0, -1, -1, 1], 'into an empty seat'); io.swap(1, 9); assert.deepEqual(who(), [0, -1, -1, 1]);
  a.buttons[0] = { pressed: true, value: 1 }; io.poll(); io.release(); io.poll(); assert.deepEqual(who(), [-1, -1, -1, -1], 'the press that cleared the seats does not claim one'); a.buttons[0] = { pressed: false, value: 0 }; io.poll();
  press(io, b, 0); press(io, a, 0); assert.deepEqual(who(), [1, 0, -1, -1]);
});
test('taking seats: L + R together, player 1 first, keyboards too, and cancel puts everyone back', () => {
  const [a, b, c] = pads = [pad(0, 'Vendor: 054c Product: 0ce6'), pad(1, 'Vendor: 045e Product: 02fd'), pad(2, 'Vendor: 057e Product: 2009')], io = new InputManager(); io.crew = 3; const who = () => io.slots.map((s) => s.index), both = (p, l = 4, r = 5) => { for (const k of [l, r]) p.buttons[k] = { pressed: true, value: 1 }; const out = io.poll(); for (const k of [l, r]) p.buttons[k] = { pressed: false, value: 0 }; io.poll(); return out; };
  press(io, a, 0); press(io, b, 0); assert.deepEqual(who(), [0, 1, -1, -1]); io.startOrder(3); assert.deepEqual(who(), [-1, -1, -1, -1], 'everyone stands up'); io.poll(); press(io, a, 0); assert.deepEqual(who(), [-1, -1, -1, -1], 'one button is not enough'); assert.equal(io.order.hint.id, a.id);
  both(b); both(b); assert.deepEqual(who(), [1, -1, -1, -1], 'one seat each'); io.pressed.add('Space'); io.poll(); assert.equal(io.slots[1].kb, 0); both(a, 6, 7); assert.deepEqual(who(), [1, -1, 0, -1], 'triggers work as well'); both(c); assert.deepEqual(who(), [1, -1, 0, -1], 'only three are playing');
  assert.ok(press(io, b, 0).seats[0].ok); io.endOrder(true); assert.deepEqual(who(), [1, -1, 0, -1]); assert.deepEqual(io.layouts(), [-1, 0, -1, -1]); io.keys.add('KeyD'); assert.equal(io.poll().players[1].steer, 1, 'player 2 has WASD'); assert.equal(io.poll().players[0].steer, 0); io.keys.clear();
  io.startOrder(3); io.poll(); both(c); io.endOrder(false); assert.deepEqual(who(), [1, -1, 0, -1], 'cancelled'); assert.equal(io.slots[1].kb, 0); io.release(); io.poll(); press(io, a, 0); assert.deepEqual(who(), [0, -1, -1, -1]); assert.deepEqual(io.layouts(), [-1, 1, 0, -1], 'back to sharing keyboards the usual way');
});
test('Options pauses, on every seat and every family of pad', () => {
  const list = pads = [pad(0, 'Vendor: 054c Product: 0ce6'), pad(1, 'Vendor: 045e Product: 02fd'), pad(2, 'Vendor: 057e Product: 2009')], io = new InputManager(); io.crew = 3; for (const p of list) press(io, p, 3);
  for (const p of list) { assert.equal(press(io, p, 9).menu.pause, true, p.id); assert.equal(io.poll().menu.pause, false); }
});
