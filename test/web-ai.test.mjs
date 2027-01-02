// The language model and the voices in a browser (src/ai): the same models as on a computer, fetched only when asked for, checked, and out of the way where they do not run.
import assert from 'node:assert/strict';
import { createHash, randomBytes } from 'node:crypto';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { LARGE, MODEL } from '../talker.mjs';
import { NOTICE, PACKAGES } from '../tools/web-ai.mjs';
import { CHAT, VOICE } from '../src/ai/models.js';
import { createWebTalker, guess, modern } from '../src/ai/chat.js';
import { createWebVoices } from '../src/ai/voice.js';
import { fits, voiceShelf } from '../src/ai/home.js';
import { sha256 } from '../src/ai/sha256.js';
import { CAST, RATE, paced, plan, polish, readable, shifted, style, tokens, trimmed, wav } from '../src/ai/speech.js';
import { CRIER } from '../src/audio/crier.js';
import { storyOf, voiceOf } from '../src/hangout/lives.js';
import { webWords } from '../src/hangout/typing.js';
import { voiceUiState } from '../src/party/packIO.js';

const tick = (ms = 5) => new Promise((ok) => setTimeout(ok, ms)), post = (o) => ({ method: 'POST', body: JSON.stringify(o) });
/** A shelf without a browser: files by name, and a download that waits until it is told how it went. */
function shelf(...have) { const S = { files: new Set(have.map((m) => m.file)), calls: [], file: async (m) => (S.files.has(m.file) ? { m } : null), remove: async (...L) => { for (const m of L) S.files.delete(m.file); }, get(m, got) { let ok, no; const done = new Promise((a, b) => { ok = a; no = b; }); S.calls.push({ m, got, finish() { S.files.add(m.file); ok(); }, fail: (t) => no(new Error(t)) }); return { done, stop: () => no(Object.assign(new Error(''), { stopped: true })) }; } }; return S; }
const notes = (o = {}) => ({ o, get: (k) => o[k] ?? null, set(k, v) { if (v === null) delete o[k]; else o[k] = v; } });
/** A model that answers at a given speed. */
const brain = (ms, log = [], word = 'flamingo') => async (file, o) => { log.push(['start', file.m.name, o.gpu]); return { stop: () => log.push(['stop']), ask: async (q, signal) => { log.push(['ask', q]); if (signal) await tick(1); if (signal?.aborted) throw new Error('stopped'); return { text: /Repeat/.test(q.messages[0].content) ? word : 'I had soup.', timings: { prompt_n: 200, prompt_ms: ms * 0.8, predicted_n: 24, predicted_ms: ms * 0.2 } }; } }; };
const talker = (o) => createWebTalker({ probe: async () => false, note: notes(), phone: false, apple: false, lean: false, page: null, memory: 8, ...o }), ask = async (t, o) => (await t.serve(o && post(o))).json();

test('the models are the ones of the installed game, pinned and free to pass on', () => {
  for (const [a, b] of [[CHAT.mid, MODEL], [CHAT.large, LARGE]]) for (const k of ['file', 'url', 'size', 'sha']) assert.equal(a[k], b[k]);
  for (const m of [...Object.values(CHAT), VOICE]) { assert.match(m.sha, /^[0-9a-f]{64}$/); assert.match(m.url, /^https:\/\/huggingface\.co\/[\w.-]+\/[\w.-]+\/resolve\/[0-9a-f]{40}\//); assert.ok(m.size > 5e7); }
  for (const [name, version, sha] of PACKAGES) { assert.match(version, /^\d+\.\d+\.\d+$/); assert.match(sha, /^sha512-[A-Za-z0-9+/]{86}==$/); assert.ok(NOTICE.includes(version), name); }
  const b = readFileSync(new URL('../tools/build-cloudflare-pwa.mjs', import.meta.url), 'utf8'); assert.match(b, /Cross-Origin-Opener-Policy: same-origin/); assert.match(b, /Cross-Origin-Embedder-Policy: require-corp/);
});
test('the fingerprint is right for every length, in pieces of any size', () => {
  for (const n of [0, 1, 55, 56, 63, 64, 65, 119, 120, 1000, 70001]) { const b = randomBytes(n), h = sha256(); for (let i = 0; i < n; i += 777) h.update(b.subarray(i, i + 777)); assert.equal(h.hex(), createHash('sha256').update(b).digest('hex'), `${n}`); }
});
test('only a device that can take it is offered a model', () => {
  const all = { secure: true, files: true, worker: true, wasm: true, phone: false }; assert.ok(fits({ ...all, memory: 8 })); assert.ok(fits(all)); assert.ok(!fits({ ...all, memory: 2 })); assert.ok(!fits({ ...all, secure: false })); assert.ok(!fits({ ...all, files: false }));
  assert.ok(!fits({ ...all, memory: 3 })); assert.ok(fits({ ...all, memory: 4 }));
});
test('a model is fetched when asked for, starts, answers, and goes again', async () => {
  const S = shelf(), log = [], t = talker({ store: S, start: brain(1000, log) }); let I = await ask(t); assert.equal(I.state, 'none'); assert.equal(I.name, '0.8B'); assert.equal(S.calls.length, 0, 'nothing by itself'); assert.equal((await ask(t, { do: 'ask', messages: [{ role: 'user', content: 'hi' }] })).text, null);
  I = await ask(t, { do: 'get' }); assert.equal(I.state, 'getting'); S.calls[0].got(CHAT.small.size / 2); assert.equal((await ask(t)).got, 0.5); await ask(t, { do: 'cancel' }); await tick(); I = await ask(t); assert.equal(I.state, 'none'); assert.equal(I.why, '');
  await ask(t, { do: 'get' }); S.calls[1].fail('The file that arrived is not the right one.'); await tick(); assert.match((await ask(t)).why, /not the right one/);
  await ask(t, { do: 'get' }); S.calls[2].finish(); await tick(); assert.equal((await ask(t)).state, 'on'); assert.equal((await ask(t, { do: 'ask', slot: 1, grammar: 'x', messages: [{ role: 'user', content: 'hi', extra: 1 }, { role: 'robot', content: 'no' }] })).text, 'I had soup.');
  const q = log.at(-1)[1]; assert.deepEqual(q.messages, [{ role: 'user', content: 'hi' }]); assert.equal(q.id_slot, 1); assert.equal(q.chat_template_kwargs.enable_thinking, false); await ask(t, { do: 'remove' }); assert.equal(S.files.size, 0); assert.equal((await ask(t)).state, 'none'); assert.deepEqual(log.at(-1), ['stop']); t.sleep();
});
test('with a graphics chip it is the 2B model of the installed game, and 4B can follow', async () => {
  const S = shelf(), log = [], t = talker({ store: S, start: brain(1000, log), probe: async () => true }); let I = await ask(t); assert.equal(I.name, '2B'); assert.equal(I.next, '4B'); assert.equal(I.upgrade, LARGE.size); await ask(t, { do: 'get' }); S.calls[0].finish(); await tick(); assert.equal((await ask(t)).state, 'on'); assert.deepEqual(log[0], ['start', '2B', true]);
  await ask(t, { do: 'upgrade' }); S.calls[1].finish(); await tick(); I = await ask(t); assert.equal(I.name, '4B'); assert.equal(I.next, ''); assert.deepEqual([...S.files], [LARGE.file], 'the smaller one makes room'); t.sleep();
});
test('a device that is too slow, or a chip that talks nonsense, goes back to the written answers', async () => {
  assert.equal(guess(null), 0); assert.ok(guess({ prompt_n: 100, prompt_ms: 3000, predicted_n: 2, predicted_ms: 200 }) > 8000);
  let S = shelf(CHAT.mid), t = talker({ store: S, start: brain(20000), probe: async () => true }); assert.equal((await ask(t, { do: 'wake' })).on, false); let I = await ask(t); assert.equal(I.state, 'slow'); assert.match(I.why, /too slow for the 2B/); assert.equal(I.next, '0.8B'); assert.equal((await ask(t, { do: 'ask', messages: [{ role: 'user', content: 'hi' }] })).text, null);
  await ask(t, { do: 'upgrade' }); assert.equal(S.calls[0].m, CHAT.small); await ask(t, { do: 'remove' });
  const N = notes(), log = []; S = shelf(CHAT.mid); t = talker({ store: S, note: N, start: brain(900, log, '#### 11'), probe: async () => true }); assert.equal((await ask(t, { do: 'wake' })).on, false); assert.equal(N.o['chat-chip'], 'no'); I = await ask(talker({ store: shelf(), note: N, probe: async () => true })); assert.equal(I.name, '0.8B', 'next time without the chip');
  S = shelf(CHAT.small); t = talker({ store: S, start: async () => { throw new Error('no memory'); } }); assert.equal((await ask(t, { do: 'wake' })).on, false); assert.match((await ask(t)).why, /could not be started/);
});
test('a game that was closed by a model starts without it the next time', async () => {
  const N = notes({ 'chat-loading': 'small', 'voice-loading': '1' }), t = talker({ store: shelf(CHAT.small), note: N, start: brain(500) }); assert.equal((await ask(t)).state, 'slow'); assert.match((await ask(t)).why, /closed while/); assert.equal(N.o['chat-loading'], undefined, 'only once');
  const v = createWebVoices({ store: shelf(VOICE), note: N, start: async () => assert.fail('not now') }); assert.equal((await (await v.serve('/voice')).json()).state, 'none'); assert.equal(voiceShelf.state, 'slow');
});
test('answers that keep coming too late switch the model off', async () => {
  const t = talker({ store: shelf(CHAT.small), start: brain(500) }); await ask(t, { do: 'wake' }); for (let i = 0; i < 3; i++) { const c = new AbortController(), r = t.serve({ ...post({ do: 'ask', messages: [{ role: 'user', content: 'hi' }] }), signal: c.signal }); await Promise.resolve(); setTimeout(() => c.abort(), 0); await r; } const I = await ask(t); assert.equal(I.state, 'slow'); assert.match(I.why, /too slowly/);
});
test('the voices: fetched on request, tried out, and quiet where they are too slow', async () => {
  let clock = 0, work = 300; const S = shelf(), say = async (q) => { clock += work; return q.speaker === 'nobody' ? null : new ArrayBuffer(44 + 48000); }, V = createWebVoices({ store: S, note: notes(), now: () => clock, pause: async () => {}, start: async () => ({ say, stop() {} }) }), setup = async (o) => (await V.serve('/voice/setup?verify=1', o && post(o))).json();
  assert.equal((await (await V.serve('/voice')).json()).state, 'none'); assert.equal((await V.serve('/voice', post({ speaker: CRIER, text: 'Hear ye!' }))).status, 404); let I = await setup({ do: 'install' }); assert.equal(I.status, 'downloading'); assert.equal(voiceShelf.state, 'getting'); await tick(); S.calls[0].got(VOICE.size / 2); assert.ok(voiceShelf.got > 0.4 && voiceShelf.got < 0.5);
  await setup({ do: 'cancel' }); await tick(); assert.equal((await setup()).status, 'idle'); await setup({ do: 'install' }); await tick(); S.calls[1].finish(); await tick(); I = await setup(); assert.equal(I.status, 'ready'); assert.ok(I.voiceOk); assert.equal(voiceShelf.state, 'on');
  const r = await V.serve('/voice', post({ speaker: CRIER, text: 'Hear ye!', emotion: 'excited' })); assert.equal(r.headers.get('content-type'), 'audio/wav'); assert.equal((await V.serve('/voice', post({ speaker: 'nobody', text: 'hi' }))).status, 404); assert.equal((await V.serve('/voice', post({ speaker: CRIER, text: 'x'.repeat(900) }))).status, 404);
  await setup({ do: 'remove' }); assert.equal(S.files.size, 0); assert.equal(voiceShelf.state, 'none'); work = 5000; await setup({ do: 'install' }); await tick(); S.calls[2].finish(); await tick(20); I = await setup(); assert.equal(I.status, 'error'); assert.match(I.error, /too slow/); assert.equal(voiceShelf.state, 'slow');
});
test('a voice is read with the numbers of the studio, and every bird and the crier have one', () => {
  assert.deepEqual(tokens('həlˈO!'), [0, 50, 83, 54, 156, 31, 5, 0]); assert.equal(tokens('a'.repeat(900)).length, 510); assert.ok(CAST[CRIER]);
  for (let i = 0; i < 60; i++) { const q = { id: `c${i}`, name: `Bird ${i}` }; storyOf(q); const P = plan({ voice: voiceOf(q), emotion: 'joyful' }); assert.equal(P.mix.length, 2); assert.ok(Math.abs(P.mix[0][1] + P.mix[1][1] - 1) < 1e-9); assert.ok(P.speed > 0.68 && P.speed < 1.46 && Math.abs(P.pitch) < 2.1); }
  assert.equal(plan({ speaker: 'constructor' }), null); assert.equal(plan({ voice: { blend: { '../secret': 1 } } }), null); assert.equal(plan({ voice: { blend: { af_heart: 1 } }, emotion: 'toString' }).pitch, 0);
  const a = new Float32Array(510 * 256).fill(1), b = new Float32Array(510 * 256).fill(3); assert.equal(style({ a, b }, [['a', 0.5], ['b', 0.5]], 20)[7], 2); assert.equal(readable('I’m *here* — now'), "I'm here, now."); assert.equal(readable('Hm?'), 'Hm?');
});
test('higher and lower keep the length of a line, silence goes, and nothing clips', () => {
  const n = RATE, tone = (hz, k = 0.5) => Float32Array.from({ length: n }, (_, i) => Math.sin(i * 2 * Math.PI * hz / RATE) * k), turns = (x) => { let c = 0; for (let i = 1; i < x.length; i++) if (x[i - 1] < 0 && x[i] >= 0) c++; return c / (x.length / RATE); };
  const P = plan({ voice: { blend: { af_heart: 1 }, pitch: 2, speed: 1 } }), up = shifted(tone(200), 2); assert.ok(Math.abs(turns(up) - 200 * 2 ** (2 / 12)) < 3); assert.ok(Math.abs(up.length / n * (1 / paced(P)) - 1) < 0.01);
  const gap = new Float32Array(n * 3); gap.set(tone(300), n); const t = trimmed(gap); assert.ok(t.length > n && t.length < n * 1.2); for (const room of ['booth', 'broadcast']) { const x = polish(tone(300, 1.5), { ...P, room }); let top = 0; for (const v of x) { assert.ok(Number.isFinite(v)); top = Math.max(top, Math.abs(v)); } assert.ok(top <= 0.892 && top > 0.1); }
  const w = new DataView(wav(new Float32Array(100))); assert.equal(w.byteLength, 244); assert.equal(w.getUint32(24, true), RATE);
});
test('what the web version says about it fits the web version', () => {
  const esc = (s) => String(s).replace(/</g, '&lt;'), I = { web: true, name: '0.8B', size: CHAT.small.size, next: '', upgrade: 0, why: '', got: 0.4 }; assert.match(webWords({ ...I, state: 'none' }, false, esc), /data-t="get">Get 0\.8B - 0\.5 GB/); assert.match(webWords({ ...I, state: 'getting' }, false, esc), /40%/); assert.match(webWords({ ...I, state: 'slow', why: '<b>' }, false, esc), /&lt;b>/); assert.match(webWords({ ...I, state: 'on', next: '2B', upgrade: 1.28e9 }, true, esc), /is on.*Get 2B/);
  for (const studioState of ['none', 'checking', 'waking', 'on']) { const u = voiceUiState({ studioState, voiceSetup: {}, web: true }); assert.doesNotMatch(u.note + u.meta, /VoxForge|server|node /); }
});
test('phones get the small model, and a page that was closed by force leaves it off', async () => {
  const hand = { phone: true, apple: true, memory: undefined }; let I = await ask(talker({ ...hand, store: shelf() })); assert.equal(I.name, CHAT.tiny.name); assert.equal(I.size, CHAT.tiny.size); assert.ok(I.short);
  assert.equal((await ask(talker({ phone: true, memory: 4, store: shelf() }))).name, '360M'); assert.equal((await ask(talker({ phone: true, memory: 8, store: shelf() }))).name, '0.8B');
  let seen = null; const page = Object.assign(new EventTarget(), { hidden: false }), N = notes(), t = talker({ ...hand, lean: true, page, note: N, store: shelf(CHAT.tiny), start: async (f, o) => { seen = o; return brain(500)(f, o); } }); assert.equal((await ask(t, { do: 'wake' })).on, true); assert.deepEqual(seen, { gpu: false, lean: true, pocket: true });
  I = await ask(t); assert.equal(I.state, 'on'); assert.equal(I.sorts, false); assert.equal(I.next, '', 'an older Safari stays with the small one'); assert.equal(N.o['chat-live'], 'tiny');
  const after = talker({ ...hand, note: notes({ 'chat-live': 'tiny' }), store: shelf(CHAT.tiny), start: brain(500) }); I = await ask(after); assert.equal(I.state, 'slow'); assert.ok(I.again); assert.match(I.why, /closed while/); await ask(after, { do: 'again' }); assert.equal((await ask(after, { do: 'wake' })).on, true);
  page.hidden = true; page.dispatchEvent(new Event('visibilitychange')); assert.equal((await ask(t)).state, 'ready', 'asleep while nobody looks'); assert.equal(N.o['chat-live'] ?? null, null);
});
test('which build a browser can run', () => { assert.ok(modern({ Suspending: 1, validate: () => true })); assert.ok(!modern({ validate: () => true })); assert.ok(!modern({ Suspending: 1, validate: () => false })); });
