import test from 'node:test';
import assert from 'node:assert/strict';
import { columns, SHELVES, shelfOf, LEVELS } from '../src/party/quizPool.js';
import { readFileSync } from 'node:fs';
import { presenting, shotOf } from '../src/party/film.js';
import { WHAT, whatIs, intro } from '../src/party/quizTopics.js';
import { BEAT, quiz } from '../src/party/quiz.js';
import { PartySim } from '../src/party/PartySim.js';
import { SETUPS, setupOf, setupPick } from '../src/party/setups.js';

const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), REST = { mx: 0, my: 0, ax: 0, ay: 0, jump: false, dash: false, fire: false, taps: [] };
const game = (show, humans = 1, n = 3, seed = 'T') => new PartySim('quiz', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < humans ? i : -1, mods: {}, look: {}, skill: 0.5 })), { seed, extra: { show } });
const run = (g, f, press = () => []) => { let n = 0; while (!f(g) && g.phase !== 'done' && n++ < 600000) { g.step(press(g)); for (const b of g.birds) b.events.length = 0; g.marks.length = 0; } return g; };

test('every subject is explained in one short sentence that gives no answer away', () => {
  for (const l of Object.keys(LEVELS)) for (const c of columns(l, 'all')) { const w = whatIs(c[0]); assert.ok(w.length > 12 && w.length < 90 && /[.?!]$/.test(w), `${l} ${c[0]}: ${w}`); assert.ok(SHELVES[shelfOf(c)], c[0]); for (const [q, a] of c[2]) { const p = plain(a); if (p.length > 3) assert.ok(!` ${plain(w)} `.includes(` ${p} `), `${c[0]}: "${w}" gives away ${a} (${q})`); } }
  assert.ok(intro(Object.keys(WHAT)[0])[1].includes(Object.values(WHAT)[0]));
});
test('in a column a cheaper clue never names the answer of a dearer one', () => {
  for (const l of Object.keys(LEVELS)) for (const c of columns(l, 'all')) c[2].forEach(([, a], j) => { const p = plain(a); if (p.length > 4) c[2].slice(0, j).forEach(([q]) => assert.ok(!` ${plain(q)} `.includes(` ${p} `), `${c[0]}: "${q}" gives away ${a}`)); });
});
test('each subject of a board is introduced once, any player can go on, and it can be switched off', () => {
  const seen = []; let was = -1; run(game({ len: 'long' }), (s) => { if (s.stage === 'intro' && s.no !== was) { was = s.no; seen.push(s.board[s.nth].name); const v = quiz.view(s, s.birds[0]); assert.equal(v.can, 'got'); assert.equal(v.q, whatIs(v.title)); } return false; }); assert.equal(seen.length, 12); assert.equal(new Set(seen).size, 12);
  const g = run(game({ len: 'normal' }), (s) => s.stage === 'intro'), t0 = g.time; run(g, (s) => s.stage === 'pick', (s) => [{ ...REST, jump: Math.floor(s.time * 1.4) % 2 === 0 }]); assert.ok(g.time - t0 < 14, `${g.time - t0}`);
  const p = run(game({ len: 'short', how: 'pass' }, 2, 3), (s) => s.stage === 'intro'), nth = p.nth; run(p, (s) => s.nth > nth, () => [REST, { ...REST, jump: Math.floor(p.time * 2) % 2 === 0 }]); assert.ok(p.span > 0);
  const q = game({ len: 'short', intro: false }); run(q, (s) => { assert.notEqual(s.stage, 'intro'); return false; }); assert.equal(q.phase, 'done');
});
test('subjects the players pick are the ones that come up, at every level, and the rest is filled in', () => {
  for (const level of Object.keys(LEVELS)) {
    const names = columns(level, 'all').map((c) => c[0]), own = names.filter((_, i) => i % 97 === 5).slice(0, 2), few = game({ len: 'normal', level, topic: 'own', own }); for (const n of own) assert.ok(few.board.some((c) => c.name === n), `${level}: ${n}`); assert.equal(few.board.length, 6); assert.equal(new Set(few.board.map((c) => c.name)).size, 6);
    const many = names.filter((_, i) => i % 9 === 2), g = game({ len: 'normal', level, topic: 'own', own: many }); assert.ok(g.board.every((c) => many.includes(c.name)), level);
  }
  assert.equal(game({ topic: 'own', own: ['No such subject'] }).board.length, 6);
});
test('the list of subjects: tick, clear, count, and a fresh set of settings stays empty', () => {
  const P = {}, o = setupOf(P, 'quiz'); o.topic = 'own'; const K = setupPick(P, 'quiz', 'own', 1), shelves = K.rows(); assert.ok(shelves.length >= 10); let n = 0; for (const [id] of shelves) { const L = K.many.rows(id); assert.ok(L.length > 5 && L.every((r) => r[2])); n += L.length; } assert.equal(n, columns(o.level, 'all').length);
  const [a, b] = K.many.rows(shelves[0][0]); K.set({ names: [a[0], b[0]], on: true }); assert.ok(K.many.has(a[0])); assert.match(K.many.head(), /^2 picked/); assert.deepEqual(SETUPS.quiz.extra(setupOf(P, 'quiz')).show.own.sort(), [a[0], b[0]].sort()); K.set({ names: [a[0]], on: false }); assert.ok(!K.many.has(a[0])); assert.ok(SETUPS.quiz.ok(setupOf(P, 'quiz'))); assert.equal(setupOf({}, 'quiz').own.length, 0);
});
test('the next subject waits until the host has finished, and then for a beat', () => {
  const g = run(game({ len: 'normal' }), (s) => s.stage === 'intro'), n = g.nth, t0 = g.time; g.hosting = true; run(g, (s) => s.time - t0 > 14); assert.equal(g.nth, n, 'still the same subject while there is talking');
  g.hosting = false; const t1 = g.time; run(g, (s) => s.nth !== n); assert.ok(g.time - t1 > BEAT - 0.15 && g.time - t1 < BEAT + 0.3, `${g.time - t1}`);
});
test('every kind of subject has its picture on the great screen, and the camera comes from somewhere else each time', () => {
  const text = readFileSync(new URL('../src/party/quizScreen.js', import.meta.url), 'utf8'); for (const k of Object.keys(SHELVES)) { assert.match(text, new RegExp(`\\n  ${k}\\(g\\)`)); assert.ok(text.includes(`${k}: ['#`), k); }
  const seen = new Set(), g = game({ len: 'normal' }); g.film = true; let was = -1; run(g, (s) => { if (s.stage === 'intro' && s.nth !== was) { was = s.nth; assert.ok(presenting(s)); assert.ok(s.board[s.nth].shelf in SHELVES); seen.add(shotOf(s).p.map((v) => v.toFixed(1)).join()); } return s.stage === 'pick'; }); assert.equal(seen.size, 6);
});
