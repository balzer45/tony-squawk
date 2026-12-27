import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { BANK } from '../src/party/quizBank.js';
import { DEEP } from '../src/party/quizDeep.js';
import { four as fourBoxes } from '../src/party/quizHUD.js';
import { MORE } from '../src/party/quizMore.js';
import { HARDER } from '../src/party/quizHarder.js';
import { TOUGH } from '../src/party/quizTough.js';
import { JOKES, REST as PAUSE, fresh, picker } from '../src/party/jokes.js';
import { NEW } from '../src/party/quizNew.js';
import { akin, columns, landOf, decks } from '../src/party/quizPool.js';
import { HOW, SHOWS, TOPICS } from '../src/party/quiz.js';
import { PartySim } from '../src/party/PartySim.js';
import { SETUPS, setupOf } from '../src/party/setups.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, jump: false, dash: false, fire: false, taps: [] };
const game = (show, humans, n = 6, seed = 'Q') => new PartySim('quiz', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < humans ? i : -1, mods: {}, look: {}, skill: 0.5 })), { seed, extra: { show } });
const until = (g, f, press = () => []) => { let n = 0; while (!f(g) && g.phase !== 'done' && n++ < 400000) g.step(press(g)); return g; };

test('the hard clues about the parks are as sound as the easy ones, and no clue is in both lists', () => {
  const all = [...BANK, ...DEEP], rows = DEEP.flatMap((c) => c[2]); assert.ok(rows.length >= 400, `${rows.length}`); assert.equal(new Set(all.map((c) => c[0])).size, all.length); assert.equal(new Set(all.flatMap((c) => c[2].map((r) => r[0]))).size, all.length * 5);
  for (const [name, group, list, of] of DEEP) { assert.equal(list.length, 5, name); assert.ok(['park', 'anaheim'].includes(group), name); assert.ok(!of || [...BANK, ...MORE, ...NEW].some((c) => c[0] === of), `${name}: no such category as ${of}`); assert.ok(landOf('park', [name, group]) >= 0, name); for (const [q, a, wrong, page] of list) { assert.equal(wrong.length, 3, q); assert.equal(new Set([a, ...wrong].map((t) => t.toLowerCase())).size, 4, q); assert.ok(page.length > 1 && !page.includes('_'), page); assert.ok(q.length < 110, q); } }
});
test('more points, harder clue: a column of the middle level starts easy and ends with the hard ones', () => {
  const easy = new Set([...BANK, ...MORE, ...NEW].flatMap((c) => c[2].map((r) => r[0]))), M = columns('hard', 'park'); let both = 0; for (const c of M) { const from = c[2].map((r) => +!easy.has(r[0])); assert.deepEqual(from, [...from].sort(), c[0]); if (from[0] !== from[4]) both++; } assert.ok(both >= 20, `${both}`);
  assert.ok(columns('expert', 'film').every((c) => !easy.has(c[2][0][0]))); assert.ok(columns('easy').every((c) => easy.has(c[2][0][0]))); for (const l of ['easy', 'hard', 'tough', 'expert']) for (const t of ['all', 'park', 'film']) { const L = columns(l, t); assert.ok(L.length >= 18); assert.equal(new Set(L.flatMap((c) => c[2].map((r) => r[0]))).size, L.length * 5, `${l} ${t}: a clue twice`); }
});
test('everybody answers: no buzzer, nobody loses points, and each bird chooses in turn', () => {
  const g = game({ len: 'short', how: 'each' }, 2, 3), turns = new Set(); let clues = 0, was = ''; until(g, () => false, (s) => { if (s.stage !== was) { was = s.stage; if (was === 'each') { clues++; turns.add(s.turn); } assert.ok(!['read', 'open', 'answer'].includes(was), was); } if (!s.last) assert.ok(s.birds.every((b) => b.score >= 0)); const on = s.span - s.left > 1 && Math.floor(s.time * 5) % 2 === 0; return s.stage === 'each' && on ? [{ ...REST, taps: [s.q.ok] }, { ...REST, taps: [(s.q.ok + 1) % 4] }] : []; });
  assert.equal(clues, 12); assert.equal(turns.size, 3); assert.ok(g.birds[0].count >= 10 && g.birds[1].count === 0);
});
test('the buzzer ticks three times before the light, then once, long', () => {
  const g = game({ len: 'short' }, 2, 2), at = []; let t = 0; while (g.stage !== 'open' && t++ < 9000) { g.step([]); for (const e of g.birds[0].events) if (['soon', 'light'].includes(e.type)) at.push([e.type, g.time]); g.birds.forEach((b) => { b.events.length = 0; }); g.marks.length = 0; }
  assert.deepEqual(at.map((e) => e[0]), ['soon', 'soon', 'soon', 'light']); for (let i = 1; i < 4; i++) assert.ok(Math.abs(at[i][1] - at[i - 1][1] - 0.5) < 0.05);
});
test('hundreds of clues, each with one right and three wrong answers and a page behind it', () => {
  const rows = BANK.flatMap((c) => c[2]); assert.ok(rows.length >= 350, `${rows.length}`); assert.equal(new Set(BANK.map((c) => c[0])).size, BANK.length); assert.equal(new Set(rows.map((r) => r[0])).size, rows.length);
  for (const [name, group, list] of [...BANK, ...MORE]) { assert.equal(list.length, 5, name); assert.ok(['film', 'pixar', 'live', 'music', 'people', 'park', 'anaheim', 'world'].includes(group)); for (const [q, a, wrong, page] of list) { assert.equal(new Set([a, ...wrong].map((t) => t.toLowerCase())).size, 4, q); assert.ok(page.length > 1, q); assert.ok(q.length < 110, q); const said = ` ${q.toLowerCase().replace(/[^\w ]/g, ' ')} `; assert.ok(!said.includes(` ${a.toLowerCase().replace(/^(an?|the) /, '').replace(/[^\w ]/g, ' ')} `), `the clue gives it away: ${q}`); } }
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
test('its card offers only choices that make sense', () => { const S = SETUPS.quiz, o = setupOf({}, 'quiz'); assert.equal(S.rows(o, 1).length, 6); assert.equal(S.rows({ ...o, level: 'expert' }, 3).length, 6); assert.equal(S.rows({ ...o, topic: 'own' }, 1).length, 7); assert.ok(!S.list(o, 'how', 1).some(([v]) => v === 'pass')); for (const [k] of S.rows(o, 3)) for (const [v] of S.list(o, k, 3)) { const q = { ...o }; S.put(q, k, v); assert.ok(S.ok(q)); } });
test('the host has something to say at every turn, reads each clue, and never gives the answer away', async () => {
  const { createTalk, quizLines, answerLine, SAID } = await import('../src/party/quizTalk.js'), { clip } = await import('../src/story/spoken.js'), all = new Map(quizLines().map(([v, t]) => [clip(v, t), t])), kinds = new Set();
  const KINDS = ['hello', 'board', 'board2', 'right', 'wrong', 'stakes', 'end', 'twice'];   // lines are drawn by chance, and Pip's jokes can take every 'wrong' of a game: more games, up to five, until all have been heard
  for (const [n, len] of ['short', 'long', 'long', 'long', 'long', 'long'].entries()) { if (n > 1 && KINDS.every((k) => kinds.has(k))) break;
    const g = new PartySim('quiz', Array.from({ length: 6 }, (_, i) => ({ key: `T${i}`, name: `T${i}`, human: -1, mods: {}, look: {}, skill: i / 5 })), { seed: `talk/${len}`, extra: { show: { len, how: 'buzz', topic: 'all' } } }); let said = [], busy = 0, clues = 0, heard = 0; const talk = createTalk({ has: (id) => all.has(id), mumble(id, v, t) { all.set(`~${id}`, t); return `~${id}`; }, fetchLine() {}, hush() { busy = 0; }, talking: () => busy > 0, say(id) { said.push(all.get(id)); busy = 60; }, quiet() {} }, g);
    for (let i = 0; i < 60 * 1500 && g.phase !== 'done'; i++) { g.step([]); for (const b of g.birds) b.events.length = 0; g.marks.length = 0; said = []; busy--; talk.tick(true); for (const t of said) { heard++; for (const [k, L] of Object.entries(SAID)) if (L.some((x) => x[1] === t)) kinds.add(k); if (t.startsWith(g.q?.q ?? '\0')) clues++; if (g.q && !['tell', 'end', 'board', 'pick'].includes(g.stage)) assert.notEqual(t, answerLine(g.q.four[g.q.ok])[1]); } }
    talk.tick(false); assert.equal(g.phase, 'done'); assert.ok(clues >= (len === 'short' ? 12 : 60), `${clues} clues read`); assert.ok(heard > clues * 1.5);
  }
  for (const k of KINDS) assert.ok(kinds.has(k), k);
});

test('the host is never cut off: a line in the air is finished, then comes the newest news', async () => {
  const { createTalk, SAID, quizLines } = await import('../src/party/quizTalk.js'), { clip } = await import('../src/story/spoken.js'), all = new Map(quizLines().map(([v, t]) => [clip(v, t), t])), of = (k, t) => SAID[k].some((x) => x[1] === t);
  let busy = false; const said = [], q = { q: BANK[0][2][0][0], ok: 0, four: [BANK[0][2][0][1], 'x', 'y', 'z'] }, s = { phase: 'countdown', stage: 'board', round: 1, no: 1, birds: [{ tried: true, pick: 1, when: 1 }], q }, talk = createTalk({ has: (id) => all.has(id), fetchLine() {}, hush() { assert.fail('cut off'); }, talking: () => busy, say(id) { assert.ok(!busy, 'one at a time'); said.push(all.get(id)); busy = true; }, quiet() {} }, s), next = () => { busy = false; talk.tick(true); };
  talk.tick(true); assert.ok(of('hello', said[0])); s.phase = 'play'; talk.tick(true); assert.equal(said.length, 1); s.no++; s.stage = 'read'; talk.tick(true); assert.equal(said.length, 1, 'the welcome is finished first'); next(); assert.ok(said[1].startsWith(q.q)); s.no++; s.stage = 'no'; talk.tick(true); assert.equal(said.length, 2, 'the clue is read to the end'); next(); assert.equal(said.length, 3); s.no++; s.stage = 'open'; talk.tick(true); next(); assert.ok(of('again', said[3]));
  s.birds = [{ tried: true, pick: 1, when: 1 }]; s.no++; s.stage = 'tell'; talk.tick(true); next(); assert.equal(said.length, 5); s.no++; s.stage = 'pick'; talk.tick(true); next(); assert.equal(said.length, 6, 'the answer still follows "the answer was"'); assert.ok(said[5].startsWith(q.four[0])); talk.end();
});
test('no show moves on before its host has finished, and no host is ever interrupted', async () => {
  const { createTalk } = await import('../src/party/quizTalk.js'), { fakeTalk } = await import('../src/party/fakeTalk.js'), { gabTalk } = await import('../src/party/gabTalk.js');
  for (const [id, make, extra] of [['kingdom', createTalk, { trip: { len: 'short' } }], ['quiz', createTalk, { show: { len: 'short', how: 'buzz', topic: 'all' } }], ['who', fakeTalk, { parlor: { how: 'bird', cases: 3, chat: 45 } }], ['quip', gabTalk, {}]]) {
    const s = new PartySim(id, Array.from({ length: 4 }, (_, i) => ({ key: `T${i}`, name: `T${i}`, human: -1, mods: {}, look: {}, skill: 0.6 })), { seed: `calm/${id}`, extra }); let left = 0, n = 0, was = -1, late = 0; const text = new Map();
    const T = make({ has: (k) => !k.startsWith('~x'), mumble: (k, v, t) => { text.set(`~${k}`, t); return `~${k}`; }, fetchLine() {}, quiet() {}, hush() { assert.fail(`${id}: cut off`); }, talking: () => left > 0, say() { assert.ok(left <= 0, id); left = 3.4; n++; } }, s);
    for (let i = 0; i < 60 * 1200 && s.phase !== 'done'; i++) { s.step([]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; const mid = s.no !== was && left > 0.1; if (mid && ['roll', 'tell', 'no', 'read'].includes(s.stageWas)) late++; was = s.no; s.stageWas = s.stage; left -= 1 / 60; T.tick(true); s.hosting = T.busy; } assert.equal(s.phase, 'done', id); assert.ok(n > 10, `${id} ${n}`); assert.ok(late === 0 || id === 'who', `${id}: ${late} moments ran out under the host`);
  }
});
test('the hard clues about films, songs and people are in order, and every subject of the board game has plenty of hard ones', () => {
  const all = [...BANK, ...MORE, ...DEEP, ...TOUGH, ...HARDER]; assert.equal(new Set(all.map((c) => c[0])).size, all.length); assert.equal(new Set(all.flatMap((c) => c[2].map((r) => r[0]))).size, all.flatMap((c) => c[2]).length); assert.ok(TOUGH.length >= 50);
  for (const [name, group, list, of] of HARDER) { assert.equal(list.length, 5, name); assert.ok(landOf('all', [name, group]) >= 0 && (!['park', 'anaheim', 'world'].includes(group) || landOf('park', [name, group]) >= 0), name); assert.ok(!of || [...BANK, ...MORE, ...NEW].some((c) => c[0] === of), `${name}: ${of}`); for (const [q, a, w, page] of list) { assert.ok(q.length < 110 && a.length < 40 && page, q); assert.equal(new Set([a, ...w].map((t) => t.toLowerCase())).size, 4, q); } }
  for (const [name, group, list, of] of TOUGH) { assert.equal(list.length, 5, name); assert.ok(['film', 'pixar', 'live', 'music', 'people', 'world'].includes(group), name); assert.ok(!of || [...BANK, ...MORE, ...NEW].some((c) => c[0] === of), `${name}: ${of}`); for (const [q, a, w, page] of list) { assert.ok(q.length < 110 && a.length < 40 && page, q); assert.equal(new Set([a, ...w].map((t) => t.toLowerCase())).size, 4, q); } }
  for (const l of ['hard', 'tough']) for (const d of decks('all', l)) assert.ok(d.filter((q) => q.hard >= 3).length >= 40, l); assert.ok(columns('tough', 'film').length >= 35 && columns('tough').every((c) => c[3] === 2));
});
test('no joke comes back before all the others have been told, and there is a rest after each', () => {
  let n = 0.37; const rand = () => (n = (n * 7.13 + 0.211) % 1); for (const [k, L] of Object.entries(JOKES)) { assert.ok(L.length >= 2, k); assert.equal(new Set(L.map((l) => l[1])).size, L.length); const heard = L.map(() => fresh(`t/${k}`, L, rand)[1]); assert.equal(new Set(heard).size, L.length, k); assert.notEqual(fresh(`t/${k}`, L, rand)[1], heard.at(-1)); }
  const host = { right: [['x-rex', 'Yes.'], ['x-rex', 'Correct.']], wrong: [['x-rex', 'No.'], ['x-rex', 'Sorry.']] }, pick = picker(host, { rand }); let gap = PAUSE, jokes = 0; for (let i = 0; i < 400; i++) { const [v] = pick(i % 3 ? 'right' : 'wrong'); if (v === 'x-rex') gap++; else { jokes++; assert.ok(gap >= PAUSE, `${gap}`); gap = 0; } }
  assert.ok(jokes > 40 && jokes < 100, `${jokes}`); const mute = picker(host, { can: () => false, rand }); for (let i = 0; i < 50; i++) assert.equal(mute('right')[0], 'x-rex');
});

test('phones list the answers in the order they are read on the big screen', () => {
  const at = [], g = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'fillText' ? (t, x, y) => at.push([t, x, y]) : () => {}), set: () => true }); fourBoxes(g, 0, 0, 1000, 240, 1, ['0', '1', '2', '3'].map((t) => [t, '']));
  const read = at.sort((a, b) => (Math.abs(a[2] - b[2]) > 20 ? a[2] - b[2] : a[1] - b[1])).map((a) => +a[0]); assert.equal(read.length, 4); assert.deepEqual(JSON.parse(readFileSync(new URL('../phone.html', import.meta.url), 'utf8').match(/const READ = (\[[^\]]*\])/)[1]), read);
});

test('a whole show never asks the same thing twice, not even in other words, and computers know hard answers too', () => {
  for (const [level, topic] of [['easy', 'park'], ['hard', 'all'], ['tough', 'film'], ['expert', 'all']]) for (let n = 0; n < 3; n++) { const g = new PartySim('quiz', Array.from({ length: 3 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, look: {}, skill: 0.7 })), { seed: `TW${n}`, extra: { show: { len: 'long', level, topic } } }), rows = []; let last = null, right = 0;
    for (let i = 0; i < 1e6 && g.phase !== 'done'; i++) { g.step([]); g.birds.forEach((b) => { b.events.length = 0; }); g.marks.length = 0; if (g.q && g.q !== last) { last = g.q; rows.push([g.q.q, g.q.four[g.q.ok], g.q.cat]); } } right = g.birds.reduce((k, b) => k + (b.count ?? 0), 0); assert.ok(right > 8, `${level}: ${right}`);
    rows.forEach((a, i) => rows.slice(i + 1).forEach((b) => { assert.notEqual(a[0], b[0]); if (a[2] !== b[2]) assert.ok(!akin(a, b, true), `${a} / ${b}`); })); }
});
test('a line that is told to wait starts when the one before it has ended', async () => {
  const { AudioEngine } = await import('../src/audio/Audio.js').then((m) => ({ AudioEngine: Object.values(m).find((c) => c?.prototype?.say) })), A = Object.create(AudioEngine.prototype), on = [], node = () => ({ gain: {}, connect: (x) => x }); let stops = 0;
  Object.assign(A, { ctx: { createBufferSource: () => { const s = { connect: (x) => x, start() { on.push(s); }, stop() { stops++; } }; return s; }, createGain: node }, lanes: { speech: {} }, has: () => true, fetchLine: (id) => Promise.resolve({ level: 1, duration: 1, id }) }); const tick = () => new Promise((r) => setTimeout(r));
  A.say('a', { who: 'host' }); await tick(); A.say('b', { who: 'host', after: true }); await tick(); assert.equal(on.length, 1); assert.equal(stops, 0); on[0].onended(); await tick(); assert.equal(on.length, 2); assert.equal(on[1].buffer.id, 'b'); assert.ok(A.talking('host')); on[1].onended(); assert.ok(!A.talking('host'));
});
