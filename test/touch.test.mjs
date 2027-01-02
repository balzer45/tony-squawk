import test from 'node:test';
import assert from 'node:assert/strict';
let pads = []; globalThis.addEventListener ??= () => {}; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true });
const { InputManager, GLASS } = await import('../src/input/InputManager.js'), { familyOf, identifyPad, padWords, TOUCH_SCREEN } = await import('../src/input/pads.js'), { Look, Press, createTouchPad, lean, pedals, placesOf, unshape } = await import('../src/input/touchPad.js'), { MOVES, SIGN, gameLayout, layoutOf, ride } = await import('../src/input/touchLayout.js'), { GAMES } = await import('../src/party/games.js'), { ACTS } = await import('../src/hangout/acts.js');
const mk = (index, id) => ({ index, id, mapping: 'standard', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) }), hold = (p, b, on = true) => { p.buttons[b] = { pressed: on, value: on ? 1 : 0 }; };
const sane = (L, what) => { const all = [...L.buttons, ...L.top, ...(L.more ?? [])].map(([b]) => b).filter((b, i, A) => A.indexOf(b) === i); for (const b of all) assert.ok(b in SIGN, `${what}: ${b}`); const round = L.buttons.map(([b]) => b); assert.equal(new Set(round).size, round.length, `${what}: one button twice`); for (const tall of [false, true]) assert.ok(round.length <= placesOf(L.shape, tall).length, `${what}: no place for every button`); };

test('every game has its buttons on the glass, and every move of a small game has one', () => {
  for (const id in GAMES) { const G = GAMES[id], L = gameLayout(id, { id, birds: [], show: {} }, null); if (G.web || id === 'kingdom') { assert.equal(L, null, `${id} has buttons of its own`); continue; } sane(L, id); assert.ok(L.buttons.length || L.stick, id); if (L.shape === 'arc' && !G.motor && !['ops', 'royale', 'baseball', 'quiz'].includes(id)) for (const k of G.keys) assert.ok(k in MOVES, `${id}: nobody thought of ${k}`); }
  assert.deepEqual(gameLayout('danceOff', { birds: [] }).buttons.map(([b]) => b), ['L', 'D', 'U', 'R']); for (const id in ACTS) sane(ride(id), id);
});
test('words of a game go on its buttons, and a button without one leaves the cluster', () => {
  const L = gameLayout('soccer', { birds: [] }, null, { help: [['jump', 'pass'], ['l1', 'Hold: run']] }), at = Object.fromEntries(L.buttons.map(([b, w, c]) => [b, [w, c]])); assert.deepEqual(at.X, ['Pass', '']); assert.deepEqual(at.L1, ['Run', '']); assert.equal(at.R1[1], 'gone'); assert.ok(L.more.some(([b]) => b === 'R1')); assert.equal(at.S[1], '', 'the diamond always stays whole');
  const tiles = [{ b: 'X', x: 0, y: 0, w: 9, h: 9 }]; assert.equal(gameLayout('quiz', { birds: [], stage: 'answer' }, null, { tiles }).tiles, tiles); assert.equal(gameLayout('quiz', { birds: [], stage: 'film', film: true, phase: 'play', id: 'quiz' }, null).buttons[0][1], 'Skip');
});
test('a race has gas of its own unless the player wants to press it', () => {
  const ses = { sim: {}, humans: [{ human: 0 }] }; assert.ok(!layoutOf(ses).buttons.some(([b]) => b === 'R2')); assert.ok(layoutOf(ses, { auto: false }).buttons.some(([b]) => b === 'R2')); assert.equal(layoutOf(null), null);
});
test('a tap shorter than a picture still counts, and two taps are two', () => {
  const p = new Press(); p.set(true); p.set(false); assert.deepEqual([p.step(), p.step(), p.step()], [true, false, false]); p.set(true); p.set(false); p.set(true); p.set(false); assert.deepEqual([1, 2, 3, 4].map(() => p.step()), [true, false, true, false]); p.set(true); p.clear(); assert.equal(p.step(), false);
  for (let i = 0; i < 41; i++) p.set(i % 2 === 0); for (let i = 0; i < 9; i++) p.step(); assert.equal(p.now, true, 'the last word is where the finger is');
});
test('sticks feel the same as on a controller', () => {
  assert.deepEqual(lean(23, 0, 46), { x: 0.5, y: 0, far: false }); const far = lean(0, -90, 46); assert.ok(far.y === -1 && far.far); assert.equal(lean(0, 0, 46).x, 0); assert.equal(unshape(0), 0); assert.ok(unshape(0.01) > 0.12 && unshape(-1) >= -1 && unshape(1) > 0.95);
  const L = new Look(); L.add(300, 0); let sum = 0; for (let i = 0; i < 30; i++) sum += L.take(1 / 60, 430)[0]; assert.ok(sum > 1, 'a fast swipe goes on for a moment'); assert.deepEqual(L.take(1 / 60, 430), [0, 0]); assert.deepEqual(pedals(0, -1), [1, 0]); assert.deepEqual(pedals(0, 1), [0, 1]); assert.deepEqual(pedals(0.1, 0), [0, 0]);
});
test('the glass takes the first seat, works the game, and makes way for a real controller', () => {
  pads = []; const io = new InputManager(), glass = mk(GLASS, TOUCH_SCREEN); io.glass = glass; io.poll(); assert.ok(io.onGlass(0)); assert.equal(io.families()[0], 'touch'); hold(glass, 7); assert.equal(io.poll().players[0].throttle, 1); hold(glass, 7, false); io.poll();
  const x = mk(0, 'Xbox Wireless Controller (STANDARD GAMEPAD Vendor: 045e Product: 02fd)'); pads = [x]; io.poll(); hold(x, 3); io.poll(); hold(x, 3, false); io.poll(); assert.equal(io.slots[0].index, 0, 'the real one plays'); assert.ok(!io.slots.some((s) => s.index === GLASS));
  pads = []; const k = new InputManager(); k.poll(); assert.ok(!k.slots.some((s) => s.index >= 0), 'without a touch screen nothing changes'); k.glass = glass; k.poll(); k.glass = null; k.poll(); assert.equal(k.slots[0].index, -1);
  assert.equal(createTouchPad().frame(() => null, 1 / 60), null, 'no page, no buttons');
});
test('hints name what is on the glass', () => {
  assert.equal(identifyPad(TOUCH_SCREEN), TOUCH_SCREEN); assert.equal(familyOf(TOUCH_SCREEN), 'touch'); assert.equal(padWords('Cross or D-pad up', 'touch'), '✕ or Arrows up'); assert.equal(padWords('Click the left stick', 'touch'), 'L3 under More');
});
