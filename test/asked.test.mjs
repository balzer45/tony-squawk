import test from 'node:test';
import assert from 'node:assert/strict';
import { asked, note, remember, rested, shareTally, tally, times, twins } from '../src/party/asked.js';
import { PartySim } from '../src/party/PartySim.js';
import { LEVELS, TOPICS, age, echo, columns, decks } from '../src/party/quizPool.js';
import { GONE, TWINS } from '../src/party/quizTwice.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSaves } from '../saves.mjs';

const box = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)) }; };
const folk = Array.from({ length: 4 }, (_, i) => ({ name: `Bird ${i}`, color: '#ff7fd0', human: -1, skill: 0.8 }));
/** Everything one whole game asks, noted the way the screen notes it. */
function play(id, seed, extra) { const s = new PartySim(id, folk, { seed, skill: 0.8, extra }), Q = []; let last = null; for (let i = 0; i < 9e5 && s.phase !== 'done'; i++) { s.step([]); if (s.q && s.q !== last) { last = s.q; if (!Q.includes(s.q.q)) { Q.push(s.q.q); note(s.q.q); } } } return Q; }

test('without a store nothing is remembered; with one, new questions come first and then the ones that rested longest', () => {
  note('One?'); assert.equal(asked('One?'), 0); const st = box(); remember(st); for (const q of ['One?', 'Two?', 'Three?']) note(q);
  assert.ok(asked('One?') < asked('Three?') && asked('One?') > 0); assert.deepEqual(rested(['One?', 'Two?', 'Four?']), ['Four?']); assert.deepEqual(rested(['Three?', 'Two?', 'One?']), ['One?']); note('One?'); assert.deepEqual(rested(['Three?', 'Two?', 'One?']), ['Two?']);
  remember(st); assert.ok(asked('One?') > asked('Two?'), 'still there after the game was closed'); remember(null);
});
test('games one after another ask new questions: the board game and the show', () => {
  for (const [id, extra, games] of [['kingdom', { trip: { len: 'short', set: 'all', level: 'hard' } }, 5], ['quiz', { show: { len: 'short', topic: 'all', level: 'hard' } }, 6]]) {
    remember(box()); const all = []; for (let g = 0; g < games; g++) all.push(...play(id, `night-${g}`, extra)); assert.ok(all.length > games * 8, `${id}: ${all.length} asked`); assert.equal(new Set(all).size, all.length, `${id}: none came twice in ${games} games`); remember(null);
  }
});
test('a subject with more than a thousand questions never mixes them up with those of the next one', () => { assert.ok(decks('all', 'hard')[4].length > 1000); });
test('the bank read against itself: what is there twice is asked once, and hearing one of two twins counts for both', () => {
  const all = new Set([...Object.keys(LEVELS)].flatMap((l) => Object.keys(TOPICS).flatMap((t) => columns(l, t).flatMap((c) => c[2].map((r) => r[0]))))), deck = new Set([...Object.keys(LEVELS), 'every'].flatMap((l) => ['park', 'all'].flatMap((set) => decks(set, l).flat().map((x) => x.row[0]))));
  assert.ok(GONE.size > 100); for (const q of GONE) assert.ok(!all.has(q) && !deck.has(q), `still asked: ${q}`); const plain = (t) => t.toLowerCase().replace(/[^a-z0-9]/g, ''); assert.equal(new Set([...deck].map(plain)).size, deck.size);
  for (const [a, b] of TWINS) { assert.ok(a !== b && (GONE.has(a) || deck.has(a)), a); assert.ok(GONE.has(b) || deck.has(b), b); }
  const [a, b] = TWINS.find(([x, y]) => deck.has(x) && deck.has(y)); remember(box()); assert.equal(asked(b), 0); note(a); assert.ok(asked(b) > 0); assert.equal(times(b), 1); assert.match(tally([a, b, 'Else?']), /2 of 3$/); remember(null);
});
test('nobody heard it: that comes first, and what is newest in the game before what families may have heard long ago', () => {
  for (const [id, extra] of [['kingdom', { trip: { len: 'short', set: 'all', level: 'hard' } }], ['quiz', { show: { len: 'short', topic: 'all', level: 'tough' } }]]) { remember(box()); const Q = play(id, 'first', extra); assert.ok(Q.filter((q) => age(q) < 2).length >= Q.length * 0.8, `${id}: ${Q.map(age)}`); remember(null); }
  remember(box()); for (const q of ['A?', 'A?', 'B?', 'C?', 'C?', 'C?']) note(q); assert.deepEqual(rested(['C?', 'A?', 'B?']), ['B?'], 'then what was heard least often'); remember(null);
});
test('the tally is on disk too: another browser goes on from there, and nothing on disk is lost', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ts-')), saves = createSaves(dir), ask = async (o) => { if (o.method !== 'POST') return { ok: true, json: async () => ({ text: saves.tally.text() }) }; saves.tally.put(JSON.parse(o.body).text); return { ok: true }; }, rest = () => new Promise((ok) => setTimeout(ok, 25));
  remember(box()); assert.equal(await shareTally(ask, 5), true); note('One?'); note('One?'); note('Two?'); await rest(); remember(box()); assert.equal(asked('One?'), 0); await shareTally(ask, 5); assert.equal(times('One?'), 2); assert.ok(asked('Two?') > asked('One?'));
  note('Three?'); await rest(); saves.tally.put('zzz'); assert.equal(saves.tally.text().split(' ').length, 4); assert.equal(saves.tally.put('<x>'), false); remember(box()); assert.equal(await shareTally(async () => { throw new Error('no disk'); }), false); remember(null); fs.rmSync(dir, { recursive: true });
});
test('a repeated fact is a repeat: ten games in a row never ask one twice, in whatever words, and hardly ever want the same answer again', () => {
  for (const [id, extra] of [['kingdom', { trip: { len: 'short', set: 'park', level: 'hard' } }], ['quiz', { show: { len: 'normal', topic: 'park', level: 'hard' } }]]) {
    let same = 0, n = 0; for (let k = 0; k < 4; k++) { remember(box()); const all = []; for (let g = 0; g < 10; g++) for (const q of play(id, `facts-${k ? `${k}-` : ''}${g}`, extra)) { assert.ok(!all.some((o) => twins(o, q)), `${id}: ${q}`); all.push(q); same += echo(q); } n += all.length; remember(null); }   // four rows of ten games: one row alone is a matter of luck
    assert.ok(same < n * 0.01, `${id}: ${same} of ${n}`);
  }
});
test('no category has the same fact in it twice', () => { for (const l of Object.keys(LEVELS)) for (const c of columns(l, 'all')) c[2].forEach((x, i) => c[2].slice(i + 1).forEach((y) => assert.ok(!twins(x[0], y[0]), `${c[0]}: ${x[0]} / ${y[0]}`))); });
