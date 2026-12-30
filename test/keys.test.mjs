// The keyboard on the screen, for controllers (src/ui/keys.js), and the D-pad in a talk (hang.js).
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { COLS, Repeat, isText, rowsOf, starts, step } from '../src/ui/keys.js';
test('every row is ten wide, and every key can be reached with the D-pad', () => {
  for (const signs of [false, true]) { const R = rowsOf(signs, 'Say it'); for (const r of R) assert.equal(r.reduce((n, q) => n + q.w, 0), COLS); const seen = new Set(), todo = [[1, 0]]; while (todo.length) { const p = todo.pop(); if (seen.has(`${p}`)) continue; seen.add(`${p}`); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) todo.push(step(R, p, x, y)); } assert.equal(seen.size, R.flat().length); }
  const all = rowsOf(false, '').flat().map((q) => q.t).join(''); for (const c of 'abcdefghijklmnopqrstuvwxyz0123456789') assert.ok(all.includes(c)); assert.deepEqual(step(rowsOf(false, ''), [3, 9], 0, 1), [4, 4]);
});
test('one press is one letter, a held direction runs on, and the press that opened it does not type', () => {
  const R = new Repeat(), held = { jump: true }; assert.deepEqual(R.read(held, 0.016), {}); for (let i = 0; i < 90; i++) assert.ok(!R.read(held, 0.016).ok); R.read({}, 0.016); assert.ok(R.read(held, 0.016).ok); assert.ok(!R.read(held, 0.016).ok);
  let n = 0; for (let i = 0; i < 63; i++) n += R.read({ dr: true }, 0.016).right ? 1 : 0; assert.ok(n > 5 && n < 12, `${n}`); assert.ok(R.read({ my: 1 }, 0.016).up); assert.ok(!R.read({ du: true, l1: true }, 0.016).caps);   // D-pad up also counts as L1 in the game
  const N = new Repeat(); N.read({}, 0.016, true); assert.ok(N.read({ circle: true }, 0.016, true).ok);
});
test('sentences start with a capital', () => { assert.ok(starts('')); assert.ok(starts('Hi there. ')); assert.ok(!starts('Hi')); assert.ok(!starts('Hi. t')); });
test('on-screen keyboard accepts text, password, and url inputs but skips checkboxes and disabled fields', () => {
  const mk = (type, extra = {}) => ({ tagName: 'INPUT', getAttribute: (k) => (k === 'type' ? type : null), ...extra });
  for (const t of [null, '', 'text', 'password', 'url']) assert.equal(isText(mk(t)), true, `type=${t}`);
  for (const t of ['checkbox', 'range', 'submit']) assert.equal(isText(mk(t)), false, `type=${t}`);
  assert.equal(isText(mk('password', { disabled: true })), false);
  assert.equal(isText(mk('text', { readOnly: true })), false);
});
