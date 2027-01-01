// Typed talks with the birds: what a line is taken for, what it does to a bird, what is remembered, and the way to the language model.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import test from 'node:test';
import * as B from '../src/game/bonds.js';
import { facts, storyOf, temperFor, voiceOf } from '../src/hangout/lives.js';
import { lookOfFolk } from '../src/hangout/folkLook.js';
import { grave, personal, plain, spokenOf, telling, typed } from '../src/hangout/mind.js';
import { gossip, meetUp, socialStep, tieBetween, tiesOf } from '../src/hangout/ties.js';
import { factsOf, typeFacts } from '../src/game/learned.js';
import { converseWith, createTalk } from '../src/hangout/typing.js';
import { around, folkInit, folkStep, theFolk, upset } from '../src/hangout/townsfolk.js';
import { makeRng } from '../src/core/rng.js';
import { LARGE, MODEL, PROGRAMS, createTalker, serveTalker } from '../talker.mjs';

const bird = (save, id = 3, o = {}) => B.meet(save, `c${id}`, { name: theFolk()[id].name, ...o }), none = { ready: false, ask: async () => null };

test('what is typed is taken for what it is', () => {
  for (const [t, k] of [['you suck', 'insult'], ['shut up', 'insult'], ['i love your hat', 'kind'], ['not bad for a loser', 'insult'], ["you're not so bad", 'kind'], ['i forgive you', 'kind'], ["i'm gonna punch you", 'threat'], ['sorry about your car', 'sorry'], ['where do you live?', 'question'], ['hello', 'chat']]) assert.equal(plain(t), k, t);
  assert.equal(typed('  <b>hi</b>\n\u0000 there  '), 'b hi /b there'); assert.equal(typed('x'.repeat(500)).length, 160); assert.ok(personal('i have two dogs')); assert.ok(!personal('do i have two dogs?')); assert.ok(grave('i want to kill myself')); assert.ok(!grave('this race is killing me'));
});
test('good, bad and neither: every kind of line can go all three ways, and only that bird changes', () => {
  const seen = {}; for (let id = 0; id < 160; id++) for (const [kind, text] of [['question', 'how are you?'], ['chat', 'nice weather'], ['kind', 'you look great'], ['joke', 'knock knock']]) { const save = {}, other = bird(save, 700), q = bird(save, id), was = JSON.stringify(other), R = B.heard(save, q, 'P1', { text, kind }); (seen[kind] ??= new Set()).add(R.how); assert.equal(R.how, Math.sign(B.tieOf(q, 'P1'))); assert.ok(R.line.text); assert.equal(JSON.stringify(other), was); }
  for (const k in seen) assert.deepEqual([...seen[k]].sort(), [-1, 0, 1], k); const picks = new Set(); for (let id = 0; id < 160; id++) { const save = {}, C = B.answer(save, bird(save, id), 'P1', 'nice'); picks.add(C.bond.how); } assert.equal(picks.size, 3);
});
test('insults make a nemesis in the end, an apology helps once a day, and the same compliment twice does nothing', () => {
  const save = {}, q = bird(save, 5, { kind: 'sweet' }); let n = 0, R; do R = B.heard(save, q, 'P1', { text: `you stink ${n}`, kind: 'insult' }); while (!R.turned && n++ < 20); assert.ok(R.turned && n < 9, `${n}`); assert.equal(q.foe, 'P1'); assert.ok(R.end);
  q.due = 'peace'; const out = B.heard(save, q, 'P1', { text: 'i am sorry', kind: 'sorry' }); assert.ok(out.done); assert.equal(q.foe, null); const s2 = {}, p = bird(s2, 8); B.remember(p, 'P1', 'lovely hat', 'Thanks.'); const t = B.tieOf(p, 'P1'); for (let i = 0; i < 6; i++) B.heard(s2, p, 'P1', { text: 'Lovely hat', kind: 'kind' }); assert.ok(B.tieOf(p, 'P1') <= t);
});
test('a bird remembers what you told it, brings it up once, and it survives a save', async () => {
  const save = { players: [] }, q = bird(save, 9, { kind: 'sweet' }); await converseWith(none, save, q, 'P1', 'Jeans', 'i have two dogs called Bob and Lucy'); B.nextDay(save); q.mem = []; const kept = B.cleanBonds(JSON.parse(JSON.stringify(save.bonds))).birds.c9; assert.deepEqual(kept.chat.told.P1, ['i have two dogs called Bob and Lucy']);
  const G = B.greet({ bonds: { ...save.bonds, birds: { c9: kept } } }, kept, 'P1'); assert.ok(G.lines.some((t) => t.includes('Bob and Lucy'))); assert.ok(!B.greet({ bonds: { ...save.bonds, birds: { c9: kept } } }, kept, 'P1').lines.some((t) => t.includes('Bob and Lucy')));
  const S = telling(kept, storyOf(kept), 'Jeans', { text: 'what were my dogs called?', kind: 'question', tie: 10, key: 'P1' }).messages[0].content; assert.ok(S.includes('Bob and Lucy')); assert.ok(S.length < 2200); assert.ok(!telling(kept, storyOf(kept), 'Kim', { text: 'what were my dogs called?', kind: 'question', tie: 0, key: 'P2' }).messages[0].content.includes('Bob'));
});
test('lives, voices and looks belong to the bird, and relatives agree about each other', () => {
  const looks = new Set(), voices = new Set(); for (const F of theFolk().slice(0, 400)) { const q = { id: `c${F.id}`, name: F.name }; assert.deepEqual(storyOf(q), storyOf(q)); looks.add(JSON.stringify(lookOfFolk(F))); voices.add(JSON.stringify(voiceOf(q))); assert.equal(B.meet({}, q.id, { name: F.name }).kind, temperFor(q.id, F.name)); for (const t of tiesOf(F.id)) assert.equal(tieBetween(t.id, F.id)?.good, t.good, `${F.id} ${t.id} ${t.rel}`); assert.ok(facts(storyOf(q), 'tell me about your family').now.length); }
  assert.equal(looks.size, 400); assert.ok(voices.size > 380);
});
test('the more you talk, the more you know: about the bird, and about birds like it', () => {
  const save = {}, tips = []; for (let i = 0; i < 24; i++) { const q = bird(save, 20 + (i % 3), { kind: 'old' }), C = B.answer(save, q, 'P1', 'joke'); if (C.bond.tip) tips.push(C.bond.tip); if (i % 5 === 4) B.nextDay(save); } assert.equal(typeFacts(save.bonds, 'old').length, 5); assert.equal(tips.filter((t) => t[0] === 'Old-timers').length, 5); assert.equal(typeFacts(save.bonds, 'hot').length, 0); const q = bird(save, 20); assert.ok(factsOf(q).length >= 2); assert.ok(!q.learned.includes('secret') || B.tieOf(q, 'P1') >= B.FRIEND);
  const back = B.cleanBonds(JSON.parse(JSON.stringify(save.bonds))); assert.deepEqual(factsOf(back.birds.c20), factsOf(q)); assert.equal(back.types.old, save.bonds.types.old); const C = B.greet(save, q, 'P1'); assert.ok(C.ask.find((a) => a[0] === 'joke')[1].includes('like')); assert.ok(C.ask.find((a) => a[0] === 'tease')[1].includes('hate'));
  const s2 = {}, p = bird(s2, 40, { kind: 'sweet' }); for (let i = 0; i < 9 && !p.learned?.includes('pet'); i++) B.heard(s2, p, 'P1', { text: `do you have a pet? ${i}`, kind: 'question' }); assert.ok(p.learned.includes('pet'));
});
test('birds stop for each other, notice trouble, and can tell you about it', () => {
  const F = theFolk(), i = 3, t = tiesOf(i).find((q) => q.rel === 'friend' || q.rel === 'rival'), o = F[i].legs[2], s = { time: 0, birds: [{ x: o.x, z: o.z, y: 0, vx: 0, vz: 0, speed: 0, grounded: true, human: 0, airTime: 0 }], marks: [], mark() {}, tell() {}, rng: makeRng('t') }; folkInit(s); const st = meetUp(s, i, t.id); assert.ok(['meet', 'row'].includes(st)); for (let k = 0; k < 130; k++) { s.time += 1 / 60; folkStep(s, 1 / 60); socialStep(s, 1 / 60); } assert.ok(s.wild[t.id].say); assert.ok(gossip(s, i).some((x) => x.includes(F[t.id].name)), gossip(s, i).join());
  for (let k = 0; k < 60 * 20; k++) { s.time += 1 / 60; folkStep(s, 1 / 60); socialStep(s, 1 / 60); } assert.ok(Object.keys(s.wild).length <= 48); const j = around(s, o.x, o.z, 60, 9).map(([, n]) => n).find((n) => n !== i && !s.wild[n]); if (j !== undefined) { assert.ok(upset(s, j, 'down', {})); socialStep(s, 1 / 60); }
});
test('an answer that is not fit to be shown is not shown', () => {
  const q = { name: 'Otis Beakman' }; assert.equal(spokenOf('Otis: "Hello there." *waves* (smiles) I like soup. And tea. And more. And more.', q), 'Hello there. I like soup. And tea.'); for (const t of ['As an AI language model I cannot.', '', 'import os\ndef main(): pass', 'What the fuck.']) assert.equal(spokenOf(t, q), null, t);
});
test('without a model, with a broken one and with a good one, a talk always goes on', async () => {
  for (const [talk, live] of [[none, false], [{ ready: true, ask: async () => null }, false], [{ ready: true, ask: async (o) => (o.grammar ? 'chat' : 'I had soup today.') }, true]]) { const save = { players: [] }, q = bird(save, 12), C = await converseWith(talk, save, q, 'P1', 'Jeans', 'blue tuesday lamp'); assert.equal(C.live, live); assert.ok(C.lines[0]); assert.ok(C.ask.length); assert.equal(C.say[0] === null, live); }
  const C = await converseWith(none, { players: [] }, bird({}, 12), 'P1', 'Jeans', 'i want to die'); assert.ok(C.lines[0].includes('988'));
});
test('the download: checked before use, resumable from nothing, stopped, and removed again', async () => {
  for (const [f, n, sha] of Object.values(PROGRAMS)) { assert.ok(f && n > 1e7); assert.match(sha, /^[0-9a-f]{64}$/); } assert.match(MODEL.sha, /^[0-9a-f]{64}$/); assert.match(MODEL.url, /^https:\/\/huggingface\.co\//);
  const dir = mkdtempSync(path.join(tmpdir(), 'chat-')), body = Buffer.from('not the right program'), S = createServer((q, r) => r.end(body)); await new Promise((ok) => S.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${S.address().port}/`, sha = createHash('sha256').update(body).digest('hex'); writeFileSync(path.join(dir, 'mine.txt'), 'keep');
  try {
    const T = createTalker({ dir, from: url, program: ['p.tar.gz', 21, 'f'.repeat(64)], model: { file: 'm.gguf', url: `${url}m`, size: 21, sha } }); assert.equal(T.state().state, 'none'); T.get(); assert.equal(T.state().state, 'getting'); while (T.state().state === 'getting') await new Promise((ok) => setTimeout(ok, 10)); assert.equal(T.state().state, 'none'); assert.match(T.state().why, /not the right one/); assert.ok(!existsSync(path.join(dir, 'p.tar.gz.part'))); assert.equal(await T.ask({ messages: [{ role: 'user', content: 'x' }] }), null); T.remove(); assert.equal(readFileSync(path.join(dir, 'mine.txt'), 'utf8'), 'keep'); assert.equal(createTalker({ dir, program: null }).state().state, 'never');
  } finally { S.close(); rmSync(dir, { recursive: true, force: true }); }
});
test('only the game itself can talk to the model', async () => {
  const T = { state: () => ({ state: 'none' }), ask: async () => 'hm' }, S = createServer((q, r) => serveTalker(q, r, T)); await new Promise((ok) => S.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${S.address().port}/chat`; try { assert.equal((await fetch(url)).status, 403); assert.equal((await (await fetch(url, { headers: { 'x-tony-squawk': 'chat' } })).json()).state, 'none'); assert.equal((await (await fetch(url, { method: 'POST', headers: { 'x-tony-squawk': 'chat' }, body: JSON.stringify({ do: 'ask' }) })).json()).text, 'hm'); assert.equal((await fetch(url, { method: 'POST', headers: { 'x-tony-squawk': 'chat' }, body: '{"do":"boom"}' })).status, 400); } finally { S.close(); }
});

test('a player feeling lost does not force the bird to recite its own worry', () => {
  const q = bird({}, 0), L = storyOf(q), prompt = (text, kind) => telling(q, L, 'Jeans', { text, kind, tie: 0, key: 'P1' }).messages[0].content;
  assert.ok(!prompt('I just moved here and feel a bit lost.', 'chat').includes(L.worry));
  assert.ok(prompt('How are you feeling?', 'question').includes(L.worry));
  const both = prompt('Where do you live and what do you do for work?', 'question');
  assert.ok(both.includes(L.home) && both.includes(L.job));
});
test('the larger model is optional and a saved choice survives a restart', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'models-'));
  try {
    const make = () => createTalker({ dir, program: ['test', 30, ''] });
    assert.equal(make().state().upgrade, LARGE.size + 30);
    assert.equal(make().state().size, MODEL.size + 30);
    writeFileSync(path.join(dir, LARGE.file), 'test');
    writeFileSync(path.join(dir, 'ready.json'), JSON.stringify({ model: LARGE.sha }));
    const t = make(); assert.ok(t.state().large); assert.equal(t.state().upgrade, 0);
    t.remove(); assert.equal(t.state().large, false); assert.ok(!existsSync(path.join(dir, LARGE.file)));
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('a slow answer is cancelled and a retry only gets the remaining time', async () => {
  let signal;
  const talk = createTalk({ call: async (o) => { if (o.body) { signal = o.signal; return new Promise(() => {}); } return { ok: true, json: async () => ({ state: 'ready' }) }; } });
  talk.look(); await new Promise((ok) => setImmediate(ok));
  assert.equal(await talk.ask({}, 10), null); assert.ok(signal.aborted);
  const times = [], save = { players: [] }, q = bird(save, 2);
  const result = await converseWith({ ready: true, ask: async (o, ms) => { times.push(ms); await new Promise((ok) => setTimeout(ok, 5)); return null; } }, save, q, 'P1', 'Jeans', 'blue tuesday lamp');
  assert.ok(!result.live); assert.equal(times.length, 3); assert.ok(times[0] <= 10000 && times[0] > times[1] && times[1] > times[2]);
});

test('an interrupted 4B upgrade keeps a working 2B and its install marker', async (t) => {
  const dir = mkdtempSync(path.join(tmpdir(), 'upgrade-'));
  try {
    mkdirSync(path.join(dir, 'llama'));
    writeFileSync(path.join(dir, 'llama', process.platform === 'win32' ? 'llama-server.exe' : 'llama-server'), '');
    writeFileSync(path.join(dir, MODEL.file), 'small');
    const marker = JSON.stringify({ llama: 'b13368', model: MODEL.sha });
    writeFileSync(path.join(dir, 'ready.json'), marker);
    const local = createTalker({ dir, program: ['test', 30, ''] });
    t.mock.method(globalThis, 'fetch', async (url, { signal }) => {
      assert.equal(url, LARGE.url);
      return new Promise((resolve, reject) => signal.addEventListener('abort', () => reject(signal.reason)));
    });
    assert.equal(local.state().state, 'ready'); local.upgrade(); assert.equal(local.state().state, 'getting');
    local.cancel(); await new Promise((ok) => setImmediate(ok));
    assert.equal(local.state().state, 'ready'); assert.equal(local.state().large, false);
    assert.equal(readFileSync(path.join(dir, 'ready.json'), 'utf8'), marker);
    assert.equal(readFileSync(path.join(dir, MODEL.file), 'utf8'), 'small');
  } finally { rmSync(dir, { recursive: true, force: true }); }
});
test('where there is no page at all, that is still this computer, so the model is found', async () => {
  const { LOCAL_DESKTOP } = await import('../src/ui/phone.js');
  assert.equal(typeof globalThis.location, 'undefined'); assert.equal(LOCAL_DESKTOP, true);
  let hit = 0;
  const talk = createTalk({ call: async (o) => { if (o.body) hit++; return { ok: true, json: async () => ({ state: 'ready', size: 10 }) }; } });
  talk.look(); await new Promise((ok) => setImmediate(ok));
  assert.equal(talk.info.state, 'ready'); assert.equal(talk.ready, true);
  assert.equal(await talk.ask({ text: 'hello' }, 50), null); assert.equal(hit, 1, 'the question reached the model');
});
