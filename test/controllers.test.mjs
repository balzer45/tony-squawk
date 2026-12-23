import test from 'node:test';
import assert from 'node:assert/strict';
let pads = []; globalThis.addEventListener = () => {}; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true });
const { InputManager } = await import('../src/input/InputManager.js'), { CONTROLS, PadSetup, cleanMaps, familyOf, guess, identifyPad, normal, padWords } = await import('../src/input/pads.js');
const mk = (index, id, mapping = 'standard', axes = 4, buttons = 18) => ({ index, id, mapping, connected: true, axes: Array(axes).fill(0), buttons: Array.from({ length: buttons }, () => ({ pressed: false, value: 0 })) });
const hold = (p, b, on = true) => { p.buttons[b] = { pressed: on, value: on ? 1 : 0 }; };

test('pads are recognised however each browser spells them', () => {
  for (const [id, name, fam] of [
    ['Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02fd)', 'Xbox controller', 'xbox'], ['45e-2ea-Microsoft X-Box One pad', 'Xbox controller', 'xbox'], ['Xbox Wireless Controller Extended Gamepad', 'Xbox controller', 'xbox'], ['Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'Xbox 360 controller', 'xbox'],
    ['Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)', 'Switch Pro controller', 'nintendo'], ['57e-2009-Pro Controller', 'Switch Pro controller', 'nintendo'], ['Joy-Con L+R (Vendor: 057e Product: 200e)', 'Joy-Con', 'nintendo'],
    ['8BitDo Ultimate Wireless (Vendor: 2dc8 Product: 3106)', '8BitDo controller', 'xbox'], ['Logitech Dual Action (Vendor: 046d Product: c216)', 'Logitech controller', 'xbox'], ['DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'DualSense', 'sony'], ['54c-9cc-Wireless Controller', 'DualShock 4', 'sony'], ['Wireless Controller Extended Gamepad', 'DualShock 4', 'sony'], ['USB Joystick (Vendor: 0079 Product: 0006)', 'Gamepad', 'plain'],
  ]) { assert.equal(identifyPad(id), name, id); assert.equal(familyOf(id), fam, id); }
  assert.equal(padWords('Circle 1st, Triangle 2nd, L2 or R3', 'xbox'), 'B 1st, Y 2nd, LT or RS click'); assert.equal(padWords('Cross', 'nintendo'), 'B'); assert.equal(padWords('Cross or R1'), 'Cross or R1');
});

test('an unknown pad works at once with a hat for its D-pad', () => {
  const p = mk(0, 'USB Joystick', '', 10, 12); p.axes[9] = 3.28; let n = normal(p); assert.ok(!n.buttons.some((b) => b.pressed));
  p.axes[9] = -1; n = normal(p); assert.ok(n.buttons[12].pressed && !n.buttons[13].pressed && !n.buttons[15].pressed); p.axes[9] = -5 / 7; n = normal(p); assert.ok(n.buttons[12].pressed && n.buttons[15].pressed, 'diagonals press both');
  p.axes[9] = 3.28; p.axes[0] = -1; hold(p, 0); n = normal(p); assert.equal(n.axes[0], -1); assert.ok(n.buttons[0].pressed); assert.equal(guess(mk(0, 'x', '', 4, 8))['D-pad up'].b, 12);
});

test('setting up a scrambled pad makes every control land in the right place', () => {
  // Face buttons backwards, triggers on axes that rest at -1, D-pad on a hat, right stick on axes 3 and 4.
  const p = mk(0, 'Mystery pad', '', 10, 12), idle = () => { p.axes.fill(0); p.axes[2] = p.axes[5] = -1; p.axes[9] = 3.28; p.buttons.forEach((_, i) => hold(p, i, false)); };
  const act = { Cross: () => hold(p, 3), Circle: () => hold(p, 2), Square: () => hold(p, 1), Triangle: () => hold(p, 0), L1: () => hold(p, 6), R1: () => hold(p, 7), L2: () => { p.axes[2] = 1; }, R2: () => { p.axes[5] = 1; }, R3: () => hold(p, 9), Options: () => hold(p, 11), touchpad: () => {}, 'D-pad up': () => { p.axes[9] = -1; }, 'D-pad right': () => { p.axes[9] = -3 / 7; }, 'D-pad down': () => { p.axes[9] = 1 / 7; }, 'D-pad left': () => { p.axes[9] = 5 / 7; },
    'Left stick right': () => { p.axes[0] = 1; }, 'Left stick down': () => { p.axes[1] = 1; }, 'Right stick right': () => { p.axes[3] = 1; }, 'Right stick down': () => { p.axes[4] = 1; } };
  idle(); const S = new PadSetup(p); for (let guard = 0; !S.done && guard < 5000; guard++) { idle(); for (let i = 0; i < 4; i++) S.step(p, 1 / 60); const k = S.asking; act[k]?.(); for (let i = 0; i < (k === 'touchpad' ? 600 : 12) && S.asking === k; i++) S.step(p, 1 / 60); }
  assert.ok(S.done); assert.equal(S.map.touchpad, undefined, 'a missing button skips itself'); const map = cleanMaps(JSON.parse(JSON.stringify({ x: S.map, junk: 5, bad: { Cross: { b: 'no' } } }))); assert.deepEqual(Object.keys(map), ['x']);
  for (const [k, f] of Object.entries(act)) { idle(); f(); const n = normal(p, map.x), i = CONTROLS.indexOf(k); if (k === 'touchpad') continue; if (i >= 0) { assert.ok(n.buttons[i].pressed, k); assert.equal(n.buttons.filter((b) => b.pressed).length, 1, k); } else assert.equal(n.axes[{ 'Left stick right': 0, 'Left stick down': 1, 'Right stick right': 2, 'Right stick down': 3 }[k]], 1, k); }
  idle(); p.axes[5] = 0; assert.equal(normal(p, map.x).buttons[7].value, 0.5, 'triggers stay analog'); idle(); p.axes[0] = -0.5; assert.equal(normal(p, map.x).axes[0], -0.5);
});

test('all kinds of pad play side by side, and a Nintendo A button says yes', () => {
  const x = mk(0, 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02fd)'), n = mk(1, 'Pro Controller (STANDARD GAMEPAD Vendor: 057e Product: 2009)'), s = mk(2, 'Arcade stick', '', 0, 16); pads = [x, n, s]; const io = new InputManager(); io.maps = { 'Arcade stick': Object.fromEntries(CONTROLS.map((k, i) => [k, { b: i }])) };
  for (const p of pads) { hold(p, 3); io.poll(); hold(p, 3, false); io.poll(); } assert.deepEqual(io.slots.map((q) => q.index), [0, 1, 2, -1]); assert.deepEqual(io.families(), ['xbox', 'nintendo', 'plain']);
  hold(x, 7); hold(s, 15); let r = io.poll(); assert.equal(r.players[0].throttle, 1); assert.ok(r.players[2].steer > 0.9, 'a stick with no analog steers with its D-pad'); hold(x, 7, false); hold(s, 15, false); io.poll();
  hold(n, 1); r = io.poll(); assert.ok(r.menu.ok && !r.menu.back); hold(n, 1, false); io.poll(); hold(x, 1); r = io.poll(); assert.ok(r.menu.back && !r.menu.ok); hold(x, 1, false); io.poll();
  io.configure(0); hold(x, 0); r = io.poll(); assert.ok(!r.menu.ok, 'a pad being set up presses nothing'); assert.equal(io.slots[0].index, 0); hold(x, 0, false);
});
