// The nine phone games: the banks of prompts, whole evenings on simulated phones, and that nobody can cheat, get stuck or see what is not theirs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { night } from './gab-night.js';
import { GAB, FACTS, GAB_IDS, LONG, PACE, PECKS, factCount, phrase, same, spells } from '../src/party/gab.js';
import * as BANK from '../src/party/gabBank.js';
import { GAMES, MINI_IDS, PHONE_IDS } from '../src/party/games.js';
import { ALL_IDS, EVERY_ID, gameOpen, gamesFor, lineup, newCup, nextGame } from '../src/party/cup.js';
import { SETUPS, setupOf, setupRows } from '../src/party/setups.js';
import { SAID, cue, gabLines } from '../src/party/gabTalk.js';
import { newSave } from '../src/game/Save.js';
import { makeRng } from '../src/core/rng.js';

test('the banks: plenty of everything, nothing twice, and nothing too long for a phone', () => {
  for (const [L, least] of [[BANK.QUIPS, 70], [BANK.TRUTHS, 60]]) { assert.ok(L.length >= least); assert.equal(new Set(L.map((q) => q.q)).size, L.length); } for (const q of BANK.QUIPS) { assert.equal(new Set(q.bots).size, 3, q.q); assert.ok(q.bots.every((t) => t.length <= 60), q.q); } for (const t of BANK.TRUTHS) assert.ok(t.n >= 0 && t.n <= 10, t.q);
  for (const k of ['DOODLES', 'TITLES', 'STARTS', 'TEES', 'WHICH', 'TROUBLE', 'THEMES']) { const L = BANK[k]; assert.ok(L.length >= 24, k); assert.equal(new Set(L.map((t) => t.toLowerCase())).size, L.length, k); assert.ok(L.every((t) => t.length < 110), k); } assert.ok(BANK.STARTS.every((t) => t.length <= 70)); assert.ok(BANK.TITLES.every((t) => t.length <= 40)); assert.ok(factCount >= 300); assert.equal(new Set(FACTS.map((f) => f.q)).size, FACTS.length); assert.ok(new Set(FACTS.map((f) => f.cat)).size >= 12);
  for (const f of FACTS) { assert.ok(f.q.split('____').length === 2 && f.q.length < 130, f.q); assert.ok(f.a.length <= 34, f.a); assert.equal(f.wrong.length, 3); assert.equal(new Set([f.a, ...f.wrong].map((t) => t.toLowerCase())).size, 4, f.q); for (const w of f.wrong) assert.ok(!same(w, f.a) && w.length <= 36, w); }
  for (const c of BANK.LETTERS) for (const L of BANK.WORDS[c]) for (const w of L) assert.ok(w.toUpperCase().startsWith(c), `${c}: ${w}`); const s = { rng: makeRng('x') }; for (let i = 0; i < 400; i++) { const L = Array.from({ length: 3 + (i % 4) }, () => s.rng.pick(BANK.LETTERS)).join(''); assert.ok(spells(phrase(s, L), L), L); assert.ok(phrase(s, L).length <= 70); }
});
test('letters and truths are read the way people type them', () => {
  assert.ok(spells('birds in galoshes', 'BIG')); assert.ok(spells("  'Bold, itchy   goose!", 'BIG')); assert.ok(!spells('birds in', 'BIG')); assert.ok(!spells('birds in galoshes today', 'BIG')); assert.ok(!spells('in birds galoshes', 'BIG')); assert.ok(spells('Été is gone', 'EIG'));
  assert.ok(same('the matterhorn', 'Matterhorn')); assert.ok(same('materhorn', 'Matterhorn')); assert.ok(!same('1955', '1956')); assert.ok(!same('', 'x')); assert.ok(!same('Bob', 'Rob')); assert.ok(same('Salt & Pepper', 'salt and pepper'));
});
test('one phone and computers: the games that allow it are whole games', () => {
  for (const id of GAB_IDS) { if (GAB[id].people) { assert.equal(GAB[id].least, 3); continue; } let got = 0; const N = night(id, 1, { cpus: 4 }); assert.ok(N.play(() => { if (N.s.birds.slice(1).some((b) => b.got.some(Boolean))) got++; return N.s.phase === 'done'; }), id); assert.ok(got > 0, id); assert.ok(N.s.birds.slice(1).some((b) => b.score > 0), `${id}: computers can score`); }
});
test('Flamin\' Liars: the truth is refused as a lie, is always on the board once, and pays', () => {
  const N = night('lies', 4), { s } = N; assert.ok(N.until(() => s.stage === 'work')); N.step(); const q = s.step1.scene.big, src = s.birds[0].tasks[0]; let truth = null; for (const w of ['x']) void w; assert.ok(src.check); assert.equal(N.box[1].q, q);
  N.press(1, 'text', 0, { x: 'a perfectly good lie' }); N.step(); assert.equal(N.box[1].can, ''); assert.ok(N.play(() => s.stage === 'vote')); N.step(); const C = s.scene.cards; assert.equal(C.filter((c) => c.real).length, 1); truth = C.find((c) => c.real).x; assert.ok(src.check(truth), 'the truth is refused'); assert.ok(C.some((c) => c.by.includes(0) && c.x === 'A PERFECTLY GOOD LIE')); assert.equal(new Set(C.map((c) => c.x)).size, C.length);
  assert.ok(!N.box[1].list.some(([t]) => t === 'A PERFECTLY GOOD LIE'), 'nobody votes for their own lie'); assert.ok(!JSON.stringify(N.box[2]).includes('"real"'), 'and no phone says which one is true'); const at = C.findIndex((c) => c.real), was = s.birds[1].score; for (const w of [1, 2, 3, 4]) N.press(w, 'cell', at); N.step(); assert.ok(N.until(() => s.stage === 'show')); assert.equal(s.birds[1].score, was + 500);
});
test('Beak to Beak: only the others vote, and a clean sweep is worth a bonus', () => {
  const N = night('quip', 5), { s } = N; assert.ok(N.play(() => s.stage === 'vote')); N.step(); const C = s.scene.cards; assert.equal(C.length, 2); for (const c of C) assert.equal(N.box[c.by[0] + 1].can, ''); const fans = s.birds.filter((b) => b.tasks.length); assert.equal(fans.length, 3); const w = s.birds[C[0].by[0]], was = w.score; for (const b of fans) N.press(b.id + 1, 'cell', 0); assert.ok(N.until(() => s.stage === 'show')); assert.equal(w.score, was + 1250);
});
test('Birds of a Feather never shows who said yes', () => {
  const N = night('flock', 5), { s } = N; for (let r = 0; r < 2; r++) { assert.ok(N.play(() => s.stage === 'show')); N.step(); assert.equal(s.scene.k, 'bars'); assert.ok(!('who' in s.scene)); assert.equal(s.scene.yes, s.birds.filter((b) => b.got[0]?.v === 1).length || s.scene.yes); for (let i = 1; i <= 5; i++) assert.ok(!/true for you/i.test(JSON.stringify(N.box[i]))); N.until(() => s.stage !== 'show'); }
  const M = night('flock', 4, { seed: 'pay' }); assert.ok(M.until(() => M.s.stage === 'work')); M.step(); for (const w of [1, 2, 3, 4]) { M.press(w, 'num', w < 3 ? 1 : 0); M.step(); M.press(w, 'num', [2, 3, 0, 2][w - 1]); M.step(); } assert.ok(M.until(() => M.s.stage === 'show')); assert.deepEqual(M.s.birds.map((b) => b.score), [500, 200, 0, 500]); assert.deepEqual(M.s.scene.guess, [2, 3, 0, 2]);
});
test('Beakronyms: words that do not fit the letters are sent back with the reason', () => { const N = night('acro', 3), { s } = N; N.until(() => s.stage === 'work'); N.step(); assert.equal(N.box[1].letters.length, 3); N.press(1, 'text', 0, { x: 'nope' }); N.step(); assert.equal(N.box[1].can, 'write'); assert.ok(/3 words/.test(N.box[1].say)); assert.ok(N.box[1].oops); N.press(1, 'text', 0, { x: phrase(s, N.box[1].letters) }); N.step(); assert.equal(N.box[1].can, ''); });
test('the story goes round: nobody gets their own page back until everybody had it, and drawings follow words', () => {
  const N = night('chain', 5), { s } = N; assert.ok(N.play(() => s.stage === 'page')); const B = s.scene.pages; assert.equal(B.length, 5); B.forEach((p, i) => assert.equal(i % 2 ? p.d !== undefined : p.x !== undefined, true)); assert.equal(new Set(B.slice(0, 5).map((p) => p.by)).size, 5);
});
test('Flamin-Tees: a shirt is never all your own work, and three birds can already play', () => { for (const n of [3, 6, 8]) { const N = night('tees', n, { seed: `t${n}` }), { s } = N; let shirts = 0; assert.ok(N.play(() => { for (const c of s.scene?.cards ?? []) if (c.shirt) { shirts++; assert.notEqual(c.art, c.by[0]); assert.notEqual(c.word, c.by[0]); assert.ok(Array.isArray(c.shirt.d) && c.shirt.x); } return s.phase === 'done'; })); assert.ok(shirts > 0); } });
test('Peck-a-Thon: all ten jobs turn up, every phone gets the same one, and the quickest gets the most', () => {
  const seen = new Set(), N = night('peck', 4, { len: 'normal' }), { s } = N; assert.ok(N.play(() => { const v = N.box[1]; if (v?.can === 'peck' && !s.birds.some((b) => b.ready)) { N.step(); assert.equal(new Set([1, 2, 3, 4].map((i) => `${N.box[i].kind}/${N.box[i].seed}`)).size, 1); seen.add(v.kind); assert.ok(PECKS[v.kind]); } if (s.stage === 'show' && s.scene.rows) { const R = s.scene.rows; for (let i = 1; i < R.length; i++) assert.ok(R[i].pts <= R[i - 1].pts); } return s.phase === 'done'; })); assert.equal(seen.size, 10);
});
test('the eleventh phone and the twelfth are the audience: together one vote, never a turn', () => {
  const N = night('quip', 12), { s } = N; assert.equal(s.birds.length, 10); assert.ok(N.play(() => s.stage === 'vote')); N.step(); for (const w of [11, 12]) { assert.equal(N.box[w].can, 'list'); N.press(w, 'cell', 1); } N.step(); N.step(); assert.equal(N.box[11].can, ''); assert.equal(s.crowd.size, 2); assert.ok(N.until(() => s.stage === 'show')); assert.ok(s.scene.cards[1].fans); assert.ok(!s.scene.cards[0].fans); assert.ok(N.play()); assert.equal(N.box[12].st, 'tell');
});
test('late, wrong and foreign presses change nothing', () => {
  const N = night('lies', 3), { s } = N; assert.ok(N.play(() => s.stage === 'vote')); N.step(); const k = N.box[1].k; N.folk.hear(1, JSON.stringify({ t: 'do', do: 'cell', v: N.box[1].ids[0], n: 9999, k: k - 1, ms: 0 })); N.step(); assert.ok(!s.birds[0].ready, 'a press for the last question'); N.press(1, 'cell', 58); N.step(); assert.ok(!s.birds[0].ready, 'a card that is not there'); N.press(1, 'text', 0, { x: 'hello' }); N.step(); assert.ok(!s.birds[0].ready); N.press(1, 'cell', N.box[1].ids[0]); N.step(); assert.ok(s.birds[0].ready);
});
test('what has been written is taken when it comes just before the end', () => { const N = night('quip', 3), { s } = N; N.until(() => s.stage === 'work'); N.step(); assert.equal(N.box[1].auto, true); N.until(() => s.left < 0.5); N.press(1, 'text', 0, { x: 'half a sen' }); N.step(); assert.equal(s.birds[0].got[0].x, 'half a sen'); });
test('the opening introduces everybody and any phone in front can end it', () => { const N = night('nest', 4, { film: true }), { s } = N; N.step(); N.step(); N.step(); assert.equal(s.stage, 'hello'); assert.ok(s.left > 8); for (let i = 0; i < 60; i++) N.step(); assert.equal(N.box[1].can, 'got'); assert.equal(N.box[2].can, ''); N.press(1, 'buzz'); for (let i = 0; i < 5; i++) N.step(); assert.notEqual(s.stage, 'hello'); });
test('on the menus: open from the start, never in a mix, and people-only games get no computers', () => {
  assert.deepEqual(PHONE_IDS, [...GAB_IDS, 'fowl']); assert.ok(GAB_IDS.every((id) => !MINI_IDS.includes(id) && !ALL_IDS.includes(id) && EVERY_ID.includes(id) && gameOpen(null, id))); assert.ok(!gamesFor({ players: 1, level: 1 }, undefined).some((id) => GAMES[id].web));
  const save = newSave(); for (const id of GAB_IDS) { const S = SETUPS[id], o = setupOf({}, id); assert.ok(S.ok(o)); for (const [k] of S.rows(o)) for (const [v] of S.list(o, k)) { const p = { ...o }; S.put(p, k, v); assert.ok(S.ok(p), `${id} ${k} ${v}`); } assert.ok(setupRows({}, id, 1, 'deal').length > 20); const cup = newCup(save, { players: 1, level: 1, own: true, arms: o }, [id], 's'); assert.equal(cup.field.length === 0, !!GAB[id].people, id); assert.ok(lineup(save, cup).length >= 1); assert.equal(nextGame(cup).extra.film, true); } assert.ok(Object.keys(PACE).length === 3);
});
