import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { about } from '../src/party/quizAbout.js';
import { columns } from '../src/party/quizPool.js';
import { answerLine, cue, guest, quizLines, SAID } from '../src/party/quizTalk.js';
import { PartySim } from '../src/party/PartySim.js';
import { clip } from '../src/story/spoken.js';

const ALL = ['easy', 'hard', 'tough'].flatMap((l) => columns(l, 'all')), plain = (t) => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
test('the line under a category says what the question is about, and never the answer', () => {
  let some = 0; for (const c of ALL) for (const r of c[2]) { const t = about(r, c[0]); if (!t) continue; some++; assert.ok(t.length <= 60, t); if (plain(r[1]).length > 3) assert.ok(!` ${plain(t)} `.includes(` ${plain(r[1])} `), `${t}: ${r[1]}`); } assert.ok(some > 1500);
});
test('no board is filled with one subject, and over many shows the parks do not crowd out the rest', () => {
  const kin = new Map(ALL.map((c) => [c[0], c[1]])), n = {}; for (let seed = 1; seed < 40; seed++) { const s = new PartySim('quiz', [0, 1].map((i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, look: {}, skill: 0.5 })), { seed: `even/${seed}`, extra: { show: { len: 'normal', topic: 'all', level: 'hard', how: 'buzz' } } }), G = s.board.map((c) => kin.get(c.name)); assert.equal(new Set(G).size, G.length, G.join()); for (const g of G) n[g] = (n[g] ?? 0) + 1; }
  const L = Object.values(n); assert.equal(L.length, 8); assert.ok(Math.max(...L) < Math.min(...L) * 2.5, JSON.stringify(n));
});
test('the guest host reads her own clues and answers, says hello once, and every word of hers is recorded', () => {
  const mine = ALL.flatMap((c) => c[2]).find((r) => guest(r[0])), other = ALL.flatMap((c) => c[2]).find((r) => !guest(r[0])), said = [], once = (k) => { said.push(k); return SAID[k][0]; }, S = (r, stage) => ({ phase: 'play', stage, birds: [], q: { q: r[0], four: [r[1]], ok: 0 }, show: { how: 'buzz' } });
  assert.deepEqual(cue(S(mine, 'read'), once).map((l) => l[0]), ['x-quill', 'x-quill']); assert.deepEqual(said, ['qHello']); assert.equal(cue(S(other, 'read'), once)[0][0], 'x-rex'); cue(S(mine, 'read'), once); assert.ok(said.filter((k) => k === 'qHello').length === 1); assert.equal(answerLine(mine[1], mine[0])[0], 'x-quill'); assert.deepEqual(cue(S(mine, 'tell'), once).map((l) => l[0]), ['x-quill', 'x-quill']);
  const have = new Set(JSON.parse(fs.readFileSync('data/voice/list.json', 'utf8'))), miss = quizLines().filter(([v, t]) => v === 'x-quill' && !have.has(clip(v, t))); assert.deepEqual(miss.map((l) => l[1]), []);
});
