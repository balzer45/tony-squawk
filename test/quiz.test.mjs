import test from 'node:test';
import assert from 'node:assert/strict';
import { BANK } from '../src/party/quizBank.js';
import { HOW, SHOWS, TOPICS } from '../src/party/quiz.js';
import { PartySim } from '../src/party/PartySim.js';
import { SETUPS, setupOf } from '../src/party/setups.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, jump: false, dash: false, fire: false, taps: [] };
const game = (show, humans, n = 6, seed = 'Q') => new PartySim('quiz', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < humans ? i : -1, mods: {}, look: {}, skill: 0.5 })), { seed, extra: { show } });
const until = (g, f, press = () => []) => { let n = 0; while (!f(g) && g.phase !== 'done' && n++ < 400000) g.step(press(g)); return g; };

test('hundreds of clues, each with one right and three wrong answers and a page behind it', () => {
  const rows = BANK.flatMap((c) => c[2]); assert.ok(rows.length >= 350, `${rows.length}`); assert.equal(new Set(BANK.map((c) => c[0])).size, BANK.length); assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
  for (const [name, group, list] of BANK) { assert.equal(list.length, 5, name); assert.ok(['film', 'pixar', 'live', 'music', 'people', 'park', 'anaheim', 'world'].includes(group)); for (const [q, a, wrong, page] of list) { assert.equal(new Set([a, ...wrong].map((t) => t.toLowerCase())).size, 4, q); assert.ok(page.length > 1, q); assert.ok(q.length < 110, q); const said = ` ${q.toLowerCase().replace(/[^\w ]/g, ' ')} `; assert.ok(!said.includes(` ${a.toLowerCase().replace(/^(an?|the) /, '').replace(/[^\w ]/g, ' ')} `), `the clue gives it away: ${q}`); } }
  for (const [, , groups] of Object.values(TOPICS)) assert.ok(BANK.filter((c) => !groups || groups.includes(c[1])).length >= 18);
});
test('every kind of show comes to an end, with a winner and no clue twice', () => {
  for (const len of Object.keys(SHOWS)) for (const how of Object.keys(HOW)) for (const topic of Object.keys(TOPICS)) { const g = game({ len, how, topic }, 0), seen = new Set(); let last = null; until(g, () => { if (g.q && g.q !== last) { last = g.q; assert.ok(!seen.has(g.q.q), g.q.q); seen.add(g.q.q); } return false; }); assert.equal(g.phase, 'done'); assert.ok(seen.size >= 6 && g.ranked[0].rank === 1); }
});
test('a buzzer works only after the light, and the first one gets the clue', () => {
  const g = game({ len: 'short' }, 4, 4); until(g, (s) => s.stage === 'read'); const hold = (i) => [0, 1, 2, 3].map((k) => ({ ...REST, dash: k === i }));
  g.step(hold(2)); assert.equal(g.stage, 'read'); assert.ok(g.birds[2].lock > 0); until(g, (s) => s.stage === 'open'); g.step(hold(1)); g.step(hold(3)); until(g, (s) => s.stage !== 'open'); assert.equal(g.stage, 'answer'); assert.equal(g.who, 1);
  until(g, (s) => s.span - s.left > 0.5); const ok = g.q.ok, v = g.q.v; g.step([REST, { ...REST, taps: [(ok + 1) % 4] }, REST, REST]); assert.equal(g.birds[1].score, -v); until(g, (s) => s.stage === 'open'); g.step(hold(1)); assert.equal(g.birds[1].buzz, -1); g.step(hold(0)); until(g, (s) => s.stage === 'answer'); assert.equal(g.who, 0); until(g, (s) => s.span - s.left > 0.5); g.step([{ ...REST, taps: [ok] }, REST, REST, REST]); assert.equal(g.birds[0].score, v); assert.equal(g.turn, 0);
});
test('with one controller the first seat plays for everybody, and all get the same number of clues', () => {
  const g = game({ len: 'normal', how: 'pass' }, 3, 3), had = [0, 0, 0]; let stage = ''; until(g, () => false, (s) => { const now = s.stage, new_ = now !== stage; stage = now; if (new_ && now === 'answer') had[s.who]++; const t = s.span - s.left, on = t > 0.6 && Math.floor(t * 10) % 2 === 0; if (now === 'answer' && on) return [{ ...REST, taps: [s.q.ok] }, REST, REST]; if (now === 'stakes' && on) return [{ ...REST, taps: [3] }, REST, REST]; if (now === 'last' && on) return [{ ...REST, taps: [s.q.ok] }, REST, REST]; return [{ ...REST, jump: on }, REST, REST]; });
  assert.equal(g.phase, 'done'); assert.deepEqual(had, [10, 10, 10]); for (const b of g.birds) assert.ok(b.score > 3000 && b.count === 10, `${b.name} ${b.score}`);
});
test('its card offers only choices that make sense', () => { const S = SETUPS.quiz, o = setupOf({}, 'quiz'); assert.equal(S.rows(o, 1).length, 2); assert.equal(S.rows(o, 3).length, 3); for (const [k] of S.rows(o, 3)) for (const [v] of S.list(o, k)) { const q = { ...o }; S.put(q, k, v); assert.ok(S.ok(q)); } });
test('the host has something to say at every turn, reads each clue, and never gives the answer away', async () => {
  const { createTalk, quizLines, answerLine, SAID } = await import('../src/party/quizTalk.js'), { clip } = await import('../src/story/spoken.js'), all = new Map(quizLines().map(([v, t]) => [clip(v, t), t])), kinds = new Set();
  for (const len of ['short', 'long']) {
    const g = new PartySim('quiz', Array.from({ length: 6 }, (_, i) => ({ key: `T${i}`, name: `T${i}`, human: -1, mods: {}, look: {}, skill: i / 5 })), { seed: `talk/${len}`, extra: { show: { len, how: 'buzz', topic: 'all' } } }); let said = [], busy = 0, clues = 0, heard = 0; const talk = createTalk({ has: (id) => all.has(id), fetchLine() {}, hush() { busy = 0; }, talking: () => busy > 0, say(id) { said.push(all.get(id)); busy = 60; }, quiet() {} }, g);
    for (let i = 0; i < 60 * 1500 && g.phase !== 'done'; i++) { g.step([]); for (const b of g.birds) b.events.length = 0; g.marks.length = 0; said = []; busy--; talk.tick(true); for (const t of said) { heard++; for (const [k, L] of Object.entries(SAID)) if (L.some((x) => x[1] === t)) kinds.add(k); if (t.startsWith(g.q?.q ?? '\0')) clues++; if (g.q && !['tell', 'end', 'board', 'pick'].includes(g.stage)) assert.notEqual(t, answerLine(g.q.four[g.q.ok])[1]); } }
    talk.tick(false); assert.equal(g.phase, 'done'); assert.ok(clues >= (len === 'short' ? 12 : 60), `${clues} clues read`); assert.ok(heard > clues * 1.5);
  }
  for (const k of ['hello', 'board', 'board2', 'right', 'wrong', 'stakes', 'end', 'twice']) assert.ok(kinds.has(k), k);
});

test('the host is not cut off by his own next line, only by what matters', async () => {
  const { createTalk, SAID, quizLines } = await import('../src/party/quizTalk.js'), { clip } = await import('../src/story/spoken.js'), all = new Map(quizLines().map(([v, t]) => [clip(v, t), t])), of = (k, t) => SAID[k].some((x) => x[1] === t);
  let busy = false, cuts = 0; const said = [], s = { phase: 'countdown', stage: 'board', round: 1, no: 1, birds: [{ tried: true, pick: 0, when: 1 }], q: null }, talk = createTalk({ has: (id) => all.has(id), fetchLine() {}, hush() { cuts++; busy = false; }, talking: () => busy, say(id) { said.push(all.get(id)); busy = true; }, quiet() {} }, s);
  talk.tick(true); assert.ok(of('hello', said[0])); const c = cuts; s.phase = 'play'; talk.tick(true); assert.equal(cuts, c, 'the welcome goes on over the first board'); assert.equal(said.length, 1);
  s.no++; s.stage = 'no'; talk.tick(true); assert.ok(of('wrong', said[1])); s.no++; s.stage = 'open'; talk.tick(true); assert.equal(said.length, 2, 'waits its turn'); busy = false; talk.tick(true); assert.ok(of('again', said[2]));
});
