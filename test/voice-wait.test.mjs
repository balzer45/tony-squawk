// Words wait for the voice that says them (src/ui/dots.js), and nobody waits forever.
import { test } from 'node:test'; import assert from 'node:assert/strict';
import { Line, PATIENT, dotAt } from '../src/ui/dots.js'; import { createBirdVoices } from '../src/audio/birdVoice.js'; import { SagaFilm } from '../src/party/sagaFilm.js';
test('no letter before the voice, then the words at its pace', () => {
  const L = new Line('x'.repeat(60)); for (let i = 0; i < 120; i++) L.tick(1 / 60); assert.equal(L.n, 0); assert.ok(!L.ready); L.start(3); assert.equal(L.n, 0); L.tick(1.5); assert.ok(L.n > 25 && L.n < 45, `${L.n}`); L.tick(1.4); assert.ok(L.done);
  const M = new Line('hello'); for (let t = 0; t < PATIENT + 1; t += 0.1) M.tick(0.1); assert.ok(M.done);
});
test('the dots come and go, one after the other', () => { for (const i of [0, 1, 2]) { const A = Array.from({ length: 200 }, (_, k) => dotAt(i, k / 60)); assert.ok(Math.min(...A) < 0.03 && Math.max(...A) > 0.97); } assert.ok(dotAt(0, 0.2) > dotAt(1, 0.2) && dotAt(1, 0.2) >= dotAt(2, 0.2)); });
test('a made voice tells when it is heard, and for how long; without one the other voice takes over', async () => {
  const done = [], audio = { ctx: { decodeAudioData: async () => ({ duration: 2.5 }) }, sayMade: () => { done.push('heard'); return true; } }, V = createBirdVoices(audio, { ask: async () => ({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }) }); V.say({ id: 'c5' }, 'Hank', 'Hello.', { who: 1, started: (s) => done.push(s) }); await new Promise((r) => setTimeout(r, 20)); assert.deepEqual(done, ['heard', 2.5]);
  const none = createBirdVoices(audio, { ask: async () => ({ ok: false }) }); let other = 0; none.say({ id: 'c5' }, 'Hank', 'Hi.', { who: 1, started: () => assert.fail(), otherwise: () => other++ }); await new Promise((r) => setTimeout(r, 20)); assert.equal(other, 1);
});
test('a scene stands still until the voice is there and until it has finished, and a skip still ends it', () => {
  let loud = false; const c = { left: 10, span: 14 }, ses = { sim: { cine: c, phase: 'play' }, idle: 0, audio: { talking: () => loud } }, F = Object.create(SagaFilm.prototype); Object.assign(F, { ses, key: 'b0', extra: 0, over10: 0, stop: null, line: new Line('Take your time.'), N: { at: 0, beat: { secs: 3 } } });
  const step = (n) => { for (let i = 0; i < n; i++) { if (c.left > 0) c.left -= 1 / 60; F.hold(true, 1 / 60); } }; step(60); assert.ok(c.left > 9.9, `${c.left}`); F.line.start(1); loud = true; step(60); assert.ok(c.left < 9.1); F.N.at = 2.9; const was = c.left; step(120); assert.ok(was - c.left < 0.05); loud = false; step(60); assert.ok(was - c.left > 0.9); loud = true; F.line = new Line('More.'); step(5); c.left = 0; F.hold(true, 1 / 60); assert.equal(c.left, 0);
});

test('the same bird keeps its voice but a repeated line uses its current mood', async () => {
  const requests = [], V = createBirdVoices({ ctx: { decodeAudioData: async () => ({ duration: 1 }) }, sayMade() {} }, { ask: async (o) => { requests.push(JSON.parse(o.body)); return { ok: true, arrayBuffer: async () => new ArrayBuffer(8) }; } });
  const say = (tie) => new Promise((started) => V.say({ id: 'c5', tie }, 'Hank', 'Hi.', { started }));
  V.ahead({ id: 'c5', tie: -50 }, 'Hank', 'Hi.'); await say(-50); await say(70);
  assert.deepEqual(requests.map((r) => r.emotion), ['angry', 'joyful']); assert.deepEqual(requests[0].voice, requests[1].voice);
});

test('a held button cannot reveal or cut off a generated city line', async () => {
  const { HangSession } = await import('../src/hangout/HangSession.js');
  const line = new Line('Ready?'), W = { line, voicing: true }, player = { jump: true };
  let speaking = true;
  const run = (p) => HangSession.prototype.patient.call({ humans: [{ id: 0, human: 0, talk: {} }], said: [W], audio: { talking: () => speaking } }, [p])[0];
  line.tick(18, Infinity); assert.equal(run(player).jump, false); assert.equal(line.ready, false);
  line.start(1); assert.equal(run(player).jump, false); speaking = false;
  assert.equal(run(player).jump, false); run({}); assert.equal(run(player).jump, true);
});
test('a studio installed after the initial check becomes available', async () => {
  const { createCrier } = await import('../src/audio/crier.js');
  let state = 'none'; const c = createCrier({}, { ask: async () => ({ ok: true, json: async () => ({ state }) }) });
  c.tick(1); await new Promise((ok) => setImmediate(ok)); assert.equal(c.there, false);
  state = 'on'; c.tick(4); await new Promise((ok) => setImmediate(ok)); assert.equal(c.there, true);
});
