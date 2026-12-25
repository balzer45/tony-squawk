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
