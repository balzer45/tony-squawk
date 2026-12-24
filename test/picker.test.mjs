// Choosing from lists: three or more choices never have to be stepped through, and a tick never throws you out.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { backWords, createPicker, optRow } from '../src/ui/picker.js';
import { SETUPS, setupOf, setupPick, setupRows } from '../src/party/setups.js';

/** A page with one panel, as main.js has it. */
const page = () => { const P = { log: [], cur: null, shows: 0 }; const put = (draw) => { P.cur = draw; [P.html, P.on] = draw(); P.shows++; }; put(() => ['settings', {}]); const home = P.cur; P.home = home; P.pick = createPicker({ redraw: () => put(P.cur), families: () => ['sony'], show: (draw) => { const last = P.cur; put(draw); return { on: () => P.cur === draw, redraw: () => put(P.cur), before: () => put(last) }; } }); return P; };
const ticked = (html) => [...html.matchAll(/aria-checked="(\w+)"/g)].map((m) => m[1] === 'true');

test('three or more choices open a list that stays open: tick, tick again, then back to the screen before', () => {
  const P = page(); let v = 'b'; P.pick({ title: 'Mode', rows: () => [['a', 'One', 'First'], ['b', 'Two'], ['c', 'Three']], now: () => v, set: (q) => { v = q; } });
  assert.notEqual(P.cur, P.home); assert.deepEqual(ticked(P.html), [false, true, false]); assert.match(P.html, /data-arg="1" data-first/); assert.match(P.html, /press Circle or Esc to go back/);
  P.on.take('2'); assert.equal(v, 'c'); assert.notEqual(P.cur, P.home, 'still there'); assert.deepEqual(ticked(P.html), [false, false, true]); P.on.take('0'); assert.equal(v, 'a'); assert.deepEqual(ticked(P.html), [true, false, false]); P.on.back(); assert.equal(P.cur, P.home);
});
test('two choices flip on the spot, unless their notes matter; a value of its own ticks nothing', () => {
  const P = page(); let v = true; const two = { title: 'Sound', rows: () => [[true, 'On'], [false, 'Off']], now: () => v, set: (q) => { v = q; } }; P.pick(two); assert.equal(v, false); assert.equal(P.cur, P.home); P.pick(two); assert.equal(v, true); let been = 0; P.pick({ ...two, back: () => { been++; } }); assert.equal(been, 1);
  P.pick({ ...two, always: true }); assert.equal(v, false); assert.notEqual(P.cur, P.home); const Q = page(); Q.pick({ title: 'Graphics', rows: () => [[1, 'x'], [2, 'y'], [3, 'z']], now: () => 'custom', set() {} }); assert.deepEqual(ticked(Q.html), [false, false, false]); assert.match(Q.html, /data-arg="0" data-first/);
});
test('if choosing put another screen up, the list does not come back over it', () => {
  const P = page(); let other; P.pick({ title: 'x', rows: () => [[1, 'a'], [2, 'b'], [3, 'c']], now: () => 1, set: () => { other = () => ['the match', {}]; P.cur = other; } }); const n = P.shows; P.on.take('1'); assert.equal(P.cur, other); assert.equal(P.shows, n);
});
test('what goes back is named after the controller in your hands', () => { assert.equal(backWords(['sony']), 'Circle'); assert.equal(backWords(['xbox']), 'B'); assert.equal(backWords(['nintendo']), 'B'); assert.equal(backWords(['sony', 'xbox']), 'Circle or B'); });
test('sport rules: every row lists what it can be, the stored choice is one of them, and clubs never clash', () => {
  for (const id in SETUPS) { const P = {}; setupOf(P, id); for (const [k] of SETUPS[id].rows(P[id], 2)) { const S = setupPick(P, id, k, 2); assert.ok(S.title); for (const [v, name, , o] of S.rows()) { assert.ok(name); if (o?.off) continue; S.set(v); assert.equal(S.now(), v); assert.ok(SETUPS[id].ok(P[id]), `${id} ${k} ${v}`); } } }
  const html = setupRows({}, 'hoops', 1); assert.match(html, /opt more" data-do="deal" data-arg="home"/); assert.match(html, /opt" data-do="deal" data-arg="calls"/); assert.match(optRow('A', 'b', 'c', undefined, true), /class="opt"/);
});
test('no menu steps through its choices any more', () => {
  const files = ['src/main.js', 'src/net/lan.js', 'src/net/camp.js', ...['party', 'hangout', 'ui', 'story'].flatMap((d) => readdirSync(`src/${d}`).filter((f) => f.endsWith('.js')).map((f) => `src/${d}/${f}`))].filter((f) => /\bshow\(\(\) =>|data-do=/.test(readFileSync(f, 'utf8')));
  assert.ok(files.length > 6); for (const f of files) assert.doesNotMatch(readFileSync(f, 'utf8'), /indexOf\([^;]{0,60}\) \+ 1\) %|\{ 1: 2, 2: 4, 4: 1 \}|\(P\.crew % 4\)/, f);
});
