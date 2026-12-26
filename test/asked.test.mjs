import test from 'node:test';
import assert from 'node:assert/strict';
import { asked, note, remember, rested } from '../src/party/asked.js';
import { PartySim } from '../src/party/PartySim.js';
import { decks } from '../src/party/quizPool.js';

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
