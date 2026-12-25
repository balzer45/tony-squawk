import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { createHash } from 'node:crypto';
import { FILES, createSpeech } from '../speech.mjs';
import { ROLES } from '../src/voice/cast.js';
import { CAST as RECORDED } from '../tools/cast.mjs';
import { CAST } from '../src/story/cast.js';
import { unpack } from '../src/voice/profile.js';
import { pieces } from '../src/voice/tone.js';
import { sane, tidy } from '../src/voice/worker.js';
import { createSpeaker } from '../src/audio/speaker.js';
import { bare, columnsOf, read } from '../tools/questions.mjs';
import { add, next } from '../tools/trivia.mjs';
import { landOf } from '../src/party/quizPool.js';
import { BANK } from '../src/party/quizBank.js';
import { DEEP } from '../src/party/quizDeep.js';
import { NEW } from '../src/party/quizNew.js';
import { BEAKS, babble, squawks } from '../src/audio/babble.js';
import { createTalk } from '../src/party/quizTalk.js';
import { PartySim } from '../src/party/PartySim.js';
import { ASIDE, NEWS, broadcast, cleanRadio, gapWords, newRadio, noteRace, radioLines } from '../src/story/pirate.js';
import { newSave, normalise } from '../src/game/Save.js';
import { madeLines, voiceLines } from './voice-lines.js';

test('no recorded character and no main character ever has a computer voice', () => {
  for (const k of Object.keys(ROLES)) { assert.ok(!(k in RECORDED), k); assert.ok(!(k in CAST), k); } for (const k of ['p1', 'p2', 'p3', 'p4', 'tony', 'radio', 'x-rex', 'x-pip2']) assert.ok(!(k in ROLES), k);
  const files = fs.readdirSync('data/speakers'); for (const f of files) { const k = f.replace('.voice', ''); assert.ok(k in ROLES, f); const V = unpack(new Uint8Array(fs.readFileSync(`data/speakers/${f}`)).buffer); assert.deepEqual(Object.keys(V.moods).sort(), ['angry', 'excited', 'plain', 'sad', 'whisper'], f); }
  for (const l of madeLines()) assert.ok(files.includes(`${l.voice}.voice`), l.voice); assert.ok(madeLines().length > 300);
});
test('every line of theirs that never changes comes with the game', () => { const have = new Set(JSON.parse(fs.readFileSync('data/voice/list.json', 'utf8'))); assert.deepEqual(madeLines().filter((l) => !have.has(l.id)).map((l) => l.text), []); });

test('tone: tags, punctuation and numbers', () => {
  const m = (t, o) => pieces(t, o).map((p) => p.mood); assert.deepEqual(m('[whisper] Who is there? [angry] Get out!'), ['whisper', 'angry']); assert.deepEqual(m('What a race! What a finish!!'), ['excited']); assert.deepEqual(m('What a race! What a finish!!', { mood: 'plain' }), ['plain']); assert.deepEqual(m('I miss him.'), ['sad']);
  assert.match(pieces('It opened in 1955 and cost $17 million.')[0].text, /nineteen fifty-five.*seventeen million dollars/); assert.match(pieces('[sigh] We lost.')[0].text, /^\[sigh\]/);
  assert.ok(sane('Hello there, how are you today?', new Float32Array(24000 * 2).fill(0.1), false)); assert.ok(!sane('Hello there, how are you today?', new Float32Array(24000 * 20).fill(0.1), false)); assert.ok(!sane('Hello there, how are you today?', new Float32Array(48000), false));
  const s = new Float32Array(48000); for (let i = 12000; i < 36000; i++) s[i] = Math.sin(i / 9) * 0.02; const t = tidy(s); assert.ok(t.length < 28000 && t.length > 23000); assert.ok(Math.max(...t) > 0.05);
});

const ask = (port, url, { method = 'GET', headers = {}, body } = {}) => new Promise((ok, no) => { const r = http.request({ port, host: '127.0.0.1', path: url, method, headers }, (a) => { const c = []; a.on('data', (d) => c.push(d)).on('end', () => ok({ status: a.statusCode, body: Buffer.concat(c) })); }); r.on('error', no); r.end(body); });
test('the store: downloads are checked, clips are kept, and only this computer may ask', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'speech-')), data = Buffer.from('a model, more or less'), sum = createHash('sha256').update(data).digest('hex'); let bad = false; const files = { runtime: [['r.mjs', data.length, sum, 'http://x/r']], big: [['m.json', data.length, sum, 'http://x/m']], small: [] };
  const S = createSpeech({ dir, files, most: 100, load: async () => new Response(bad ? 'something else altogether!' : data) }), srv = http.createServer(S.serve); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const port = srv.address().port, mine = { 'x-tony-squawk': 'speech' };
  try {
    assert.equal((await ask(port, '/speech')).status, 403); assert.equal((await ask(port, '/speech', { headers: { ...mine, host: 'evil.test' } })).status, 403); assert.equal((await ask(port, '/speech/files/big/m.json')).status, 404);
    bad = true; await S.get('big'); assert.ok(S.state().error); assert.equal(S.state().have.big, false); bad = false; await S.get('big'); assert.equal(S.state().error, ''); assert.equal(S.state().have.big, true); assert.equal(S.state().size.big, data.length, 'one file that is used twice counts once'); assert.deepEqual((await ask(port, '/speech/files/big/m.json')).body, data); assert.equal((await ask(port, '/speech/files/big/nope.json')).status, 404);
    const wav = Buffer.concat([Buffer.from('RIFF'), Buffer.alloc(40)]); assert.equal((await ask(port, '/speech/clip/aaaaaaaaaa', { method: 'PUT', body: wav })).status, 403); assert.equal((await ask(port, '/speech/clip/aaaaaaaaaa', { method: 'PUT', headers: mine, body: 'no sound' })).status, 400);
    for (const k of ['aaaaaaaaaa', 'bbbbbbbbbb', 'cccccccccc']) { assert.equal((await ask(port, `/speech/clip/${k}`, { method: 'PUT', headers: mine, body: wav })).status, 200); await new Promise((ok) => setTimeout(ok, 15)); }
    assert.deepEqual(JSON.parse((await ask(port, '/speech', { method: 'POST', headers: mine, body: JSON.stringify({ clips: ['aaaaaaaaaa', 'cccccccccc', '../../x'] }) })).body).clips, ['cccccccccc'], 'the oldest made room');
  } finally { srv.closeAllConnections(); srv.close(); fs.rmSync(dir, { recursive: true, force: true }); }
});
test('every file of the model has a size, a fingerprint and a fixed version', () => { for (const L of Object.values(FILES)) for (const [n, size, sum, from] of L) { assert.ok(size > 0, n); assert.match(sum, /^[0-9a-f]{64}$/); assert.match(from, /^https:\/\/(huggingface\.co\/.+\/resolve\/[0-9a-f]{40}\/|cdn\.jsdelivr\.net\/npm\/onnxruntime-web@\d+\.\d+\.\d+\/)/); } });

/** A speaker with a pretend voice behind it. */
function pretend({ pace = 2, fails = false } = {}) {
  const made = [], audio = { known: new Set(), made: new Map() }, settings = { speech: 'small', speechPace: { small: pace }, voices: true }, clips = new Set(); let hold = false, was = globalThis.fetch, nav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', { value: { gpu: {} }, configurable: true }); globalThis.fetch = async (u) => { clips.add(u.split('/').at(-1)); return { ok: true }; };
  const V = { state: 'off', why: '', start: async () => { V.state = fails ? 'failed' : 'ready'; V.why = fails ? 'no luck' : ''; return !fails; }, make: async (who, text) => { made.push(text); return { sound: new Float32Array(10), rate: 24000 }; }, stop() {}, test: async () => pace };
  const S = createSpeaker({ audio, settings, savePrefs() {}, hold: () => hold, voices: () => V, say: async (o) => ({ ok: true, json: async () => { const b = o.body ? JSON.parse(o.body) : {}; return b.clips ? { clips: b.clips.filter((k) => clips.has(k)) } : { have: { small: true, big: false }, more: {}, getting: null }; } }) });
  return { S, audio, made, settings, set hold(v) { hold = v; }, done() { globalThis.fetch = was; if (nav) Object.defineProperty(globalThis, 'navigator', nav); else delete globalThis.navigator; } };
}
const L = (...t) => t.map((text) => ({ who: 'x-goldie', text }));
test('lines are made once, in order, with the urgent ones first, and never in a race', async () => {
  const p = pretend(); try { await p.S.look(); assert.ok(p.S.on); assert.ok(!p.S.slow); p.hold = true; const steps = [], a = p.S.make(L('one', 'two', 'three'), { step: (k) => steps.push(k) }); await new Promise((ok) => setTimeout(ok, 60)); assert.equal(p.made.length, 0); assert.ok(p.S.hurry(L('three'))); p.hold = false; assert.equal(await a, 3); assert.deepEqual(p.made, ['three', 'one', 'two']); assert.deepEqual(steps, [0, 1, 2, 3]); assert.ok(p.S.has(L('one')[0]));
    p.audio.made.clear(); assert.equal((await p.S.missing(L('one', 'four'))).length, 1, 'it is still on disk'); await p.S.make(L('one', 'four')); assert.equal(p.made.length, 4); } finally { p.done(); }
});
test('a slow computer is told so, and voices that will not start leave nobody waiting', async () => { const p = pretend({ pace: 0.4 }); try { await p.S.look(); assert.ok(p.S.slow); assert.ok(p.S.secs(L('a'.repeat(145))) > 20); const { paceWords } = await import('../src/ui/voicesPage.js'); assert.match(paceWords(0.4), /too slow/); assert.match(paceWords(2), /fast enough/); } finally { p.done(); } const q = pretend({ fails: true }); try { await q.S.look(); assert.equal(await q.S.make(L('x')), 0); assert.equal(q.S.broken, 'no luck'); assert.ok(!q.S.on); } finally { q.done(); } });

const SET = Array.from({ length: 40 }, (_, i) => `Cat ${i % 6} | Question number ${i}? | Answer ${i}${i % 4 ? '' : ' | w1 | w2 | w3'}`).join('\n');
test('new questions: lines, spreadsheets and mistakes', () => {
  const r = read(`# mine\nCategory,Question,Answer\nDogs,"Big, brown and ""loud""?",Rex\nno answer here\nDogs,Age?,7`); assert.deepEqual(r.rows.map((x) => [x.cat, x.q, x.a]), [['Dogs', 'Big, brown and "loud"?', 'Rex'], ['Dogs', 'Age?', '7']]); assert.deepEqual(r.bad.map((b) => b[0]), [4]);
  const t = read('What is it?\tA duck\nWho?\tMe'); assert.equal(t.rows.length, 2); assert.equal(t.rows[0].a, 'A duck'); const v = read('A | [whisper] Who <b>ate</b> it? [gasp] [boo] | Me | me | You').rows[0]; assert.equal(bare(v.q), 'Who b ate /b it?'); assert.deepEqual(v.wrong, ['You']);
  const C = columnsOf(read(SET).rows); assert.equal(C.length, 8); for (const [, , five] of C) { assert.equal(five.length, 5); for (const [q, a, w] of five) { assert.ok(q); assert.equal(new Set([a, ...w]).size, 4); } }
});
test('a file of questions becomes subjects of five, never twice, and only with a place in both games', () => {
  const have = [...BANK, ...DEEP], file = `${SET}\nPixar Shorts | ${BANK[0][2][0][0]} | x\n${[1, 2, 3, 4, 5].map((i) => `Pixar Shorts | Short number ${i}? | S${i}`).join('\n')}`, r = add(file, have); assert.equal(r.twice, 1); assert.equal(r.list.length, 9); assert.equal(r.list.find((c) => c[0] === 'Pixar Shorts')[1], 'pixar'); assert.equal(add(file, [...have, ...r.list]).list.length, 0, 'the same file again adds nothing');
  for (const c of r.list) { assert.ok(landOf('all', c) >= 0, c[0]); assert.equal(c[2].length, 5); } assert.equal(new Set([...have, ...r.list].map((c) => c[0])).size, have.length + 9); assert.deepEqual(next('0.78.0'), '0.78.1');
});
test('the newest clues are in order too', () => { const old = new Set([...BANK, ...DEEP].flatMap((c) => c[2].map((x) => x[0]))); for (const c of NEW) { assert.ok(landOf('all', c) >= 0); assert.equal(c[2].length, 5); for (const [q, a, w] of c[2]) { assert.ok(!old.has(q), q); old.add(q); assert.equal(new Set([a, ...w]).size, 4); } } });
test('babble: whoever has no recording squawks, the same way every time, and a question goes up at the end', () => {
  const x = babble('How many ducks are there?', BEAKS.host, 8000), y = babble('How many ducks are there?', BEAKS.host, 8000); assert.deepEqual(x, y); assert.ok(x.length > 8000 && x.length < 32000); assert.ok(x.every(Number.isFinite) && Math.max(...x) > 0.3 && Math.max(...x) <= 0.71);
  const hz = (t) => squawks(t, [200, 17, 0]).filter((s) => s.hz).map((s) => s.hz); assert.ok(hz('you like ducks?').at(-1) > hz('you like ducks.').at(-1) * 1.2); assert.ok(squawks('1955', BEAKS.host).filter((s) => s.c).length > 12); assert.equal(babble('', BEAKS.side).some((v) => v), false);
  const talkIn = (voice, known) => { const s = new PartySim('quiz', [0, 1].map((i) => ({ key: `c${i}`, name: `B${i}`, human: -1, look: {}, mods: {}, skill: 0.6 })), { seed: 'B', extra: { show: { len: 'short', how: 'buzz', topic: 'all', level: 'easy', voice } } }), said = [], here = new Set(), T = createTalk({ has: (k) => known.has(k) || here.has(k), mumble(k) { here.add(`~${k}`); return `~${k}`; }, fetchLine() {}, hush() {}, quiet() {}, talking: () => false, say(k) { said.push(k); return true; } }, s); for (let i = 0; i < 60 * 1500 && s.phase !== 'done'; i++) { s.step([]); T.tick(true); } return said; }, all = new Set(voiceLines().map((l) => l.id));
  assert.ok(talkIn('people', { has: (k) => k[0] !== '~' }).every((k) => k[0] !== '~')); const b = talkIn('babble', all); assert.ok(b.length > 20 && b.every((k) => k[0] === '~')); const few = new Set([...all].filter((_, i) => i % 2)), mix = talkIn('people', few); assert.ok(mix.some((k) => k[0] === '~') && mix.some((k) => k[0] !== '~'));
});

const order = (L) => L.map(([name, human, time], i) => ({ name, human, rank: i + 1, time, best: time / 3 }));
test('the pirate radio talks about what really happened, and remembers a rival', () => {
  const save = { hang: { fish: {} } }, race = (won, gap = 0.4) => noteRace(save, { type: 'cup', event: 'Lily Cup', won, order: order(won ? [['Jeans', 0, 90], ['Baron', -1, 90 + gap], ['Zip', -1, 99]] : [['Baron', -1, 90], ['Jeans', 0, 90 + gap], ['Zip', -1, 99]]), stats: { walls: 5, resets: 0, passes: 2 }, raceNo: 1, raceOf: 3 });
  for (let i = 0; i < 5; i++) race(i !== 1); const R = save.radio; assert.equal(R.run, 3); assert.deepEqual(R.vs.Baron, [4, 1]); assert.equal(R.last.feud, 'Baron'); assert.equal(R.last.behind, 'Baron'); assert.ok(R.fresh);
  const all = Array.from({ length: 60 }, (_, n) => broadcast({ ...R, n }, { names: true })).flat(); assert.ok(all.some((l) => /Jeans/.test(l.text) && l.own)); assert.ok(all.some((l) => /four tenths of a second/i.test(l.text))); for (const l of all) assert.doesNotMatch(l.text, /[{}]|undefined|null|NaN/, l.text);
  const plain = new Set(radioLines().map(String)); for (let n = 0; n < 200; n++) for (const l of broadcast({ ...R, n })) { assert.ok(!l.own); assert.ok(plain.has(String([l.who, l.text])), l.text); } assert.deepEqual(broadcast(newRadio()), []);
  assert.equal(gapWords(0.1), 'one tenth of a second'); assert.equal(gapWords(3.2), 'three seconds'); assert.equal(gapWords(400), 'more than a minute'); for (const [, , l] of [...NEWS, ...ASIDE]) assert.ok(l.length);
});
test('every kind of result has something to say, whatever the names look like', () => {
  for (const type of ['cup', 'boss', 'drift', 'elimination', 'rally']) for (const at of [0, 1, 3, 5]) for (const mates of [1, 2]) { const L = Array.from({ length: type === 'boss' ? 1 + mates : 6 }, (_, i) => [i % 2 ? 'Baron [angry] {me}' : 'Zip', -1, type === 'drift' ? 0 : 60 + i]), k = Math.min(at, L.length - 1); L[k][1] = 0; L[k][0] = 'Jeans'; if (mates > 1 && L[k + 1]) { L[k + 1][1] = 1; L[k + 1][0] = 'Pal'; } const s = {}; noteRace(s, { type, boss: type === 'boss', event: 'A Cup', won: k === 0, order: order(L), stats: {} }); for (let n = 0; n < 12; n++) for (const l of broadcast({ ...s.radio, n }, { names: true })) assert.doesNotMatch(l.text.replace(/\[(whisper|excited|sad|sigh|chuckle|dramatic|gasp)\]/g, ''), /[{}[\]]|undefined|null|NaN/, l.text); }
});
test('the station is kept in the save, and an odd save does no harm', () => { const s = newSave(); noteRace(s, { type: 'cup', event: 'X', won: true, order: order([['Jeans', 0, 50], ['Zip', -1, 51]]), stats: {} }); const t = normalise(JSON.parse(JSON.stringify(s))); assert.deepEqual(t.radio, JSON.parse(JSON.stringify(s.radio))); assert.deepEqual(cleanRadio({ n: 'x', vs: 3, last: { me: 4 } }), newRadio()); assert.deepEqual(normalise({ ...s, radio: undefined }).radio, newRadio()); });
