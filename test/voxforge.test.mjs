// VoxForge Studio beside the game: found, asked and stopped by the server, and the town crier who speaks with it. None of it is needed to play.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createStudio, findStudio, pathFor, serveStudio } from '../voxforge.mjs';
import { CRIES, createCrier, cryFor, sayable } from '../src/audio/crier.js';
const open = (h) => new Promise((ok) => { const s = http.createServer(h).listen(0, '127.0.0.1', () => ok([s, `http://127.0.0.1:${s.address().port}`])); });
const body = async (q) => { const p = []; for await (const d of q) p.push(d); return JSON.parse(Buffer.concat(p)); };
test('the studio is found beside the game, and left alone when told so', () => {
  const home = mkdtempSync(path.join(tmpdir(), 'vox-')), root = path.join(home, 'a', 'game'), dir = path.join(home, 'a', 'Voice Generator'), bin = process.platform === 'win32' ? ['Scripts', 'voxforge.exe'] : ['bin', 'voxforge']; try {
    mkdirSync(root, { recursive: true }); assert.equal(findStudio(root, {}, home), null); mkdirSync(path.join(dir, 'voxforge'), { recursive: true }); writeFileSync(path.join(dir, 'voxforge', 'game_bridge.py'), ''); assert.equal(findStudio(root, {}, home), null, 'not installed yet');
    mkdirSync(path.join(dir, '.venv', bin[0]), { recursive: true }); writeFileSync(path.join(dir, '.venv', ...bin), ''); assert.equal(findStudio(root, {}, home), dir); assert.equal(findStudio(root, { VOXFORGE_DIR: 'off' }, home), null); assert.equal(findStudio(home, { VOXFORGE_DIR: dir }, home), dir);
  } finally { rmSync(home, { recursive: true, force: true }); }
});
test('the server passes a line on, for its own page only, and does without', async () => {
  const got = [], wav = Buffer.alloc(400, 1), [fake, url] = await open(async (q, r) => { if (q.url === '/api/health') return r.writeHead(200, { 'content-type': 'application/json' }).end('{"status":"ok","voices":37}'); got.push(await body(q)); r.writeHead(200, { 'content-type': 'audio/wav' }).end(wav); });
  const studio = createStudio('/nowhere', { url, env: { VOXFORGE_DIR: 'off' } }), [mine, at] = await open((q, r) => serveStudio(q, r, studio)), H = { 'x-tony-squawk': 'voice' }, post = (o, h = H) => fetch(at, { method: 'POST', headers: h, body: typeof o === 'string' ? o : JSON.stringify(o) }); try {
    assert.equal((await fetch(at)).status, 403); assert.deepEqual(await (await fetch(at, { headers: H })).json(), { state: 'on' }); const r = await post({ speaker: 'arena_shoutcaster', text: 'Jeans wins!', emotion: 'excited' }); assert.equal(r.headers.get('content-type'), 'audio/wav'); assert.equal((await r.arrayBuffer()).byteLength, 400); assert.equal(got[0].text, 'Jeans wins!'); assert.equal(got[0].engine, 'realtime');
    assert.equal((await post({ speaker: 'x', text: 'hi' }, {})).status, 403); for (const bad of [{ speaker: '../x', text: 'hi' }, { speaker: 'x', text: '' }, { speaker: 'x', text: 'a'.repeat(500) }, 'nonsense', 'null']) assert.equal((await post(bad)).status, 404); assert.equal(got.length, 1);
    fake.closeAllConnections(); fake.close(); assert.deepEqual(await (await fetch(at, { headers: H })).json(), { state: 'none' }); assert.equal((await post({ speaker: 'x', text: 'hi' })).status, 404);
  } finally { mine.closeAllConnections(); mine.close(); fake.close(); }
});
test('it is started once, not again after it gave up, and stopped with the game', async () => {
  const home = mkdtempSync(path.join(tmpdir(), 'vox-')), bin = process.platform === 'win32' ? ['Scripts', 'voxforge.exe'] : ['bin', 'voxforge']; mkdirSync(path.join(home, 'voxforge')); writeFileSync(path.join(home, 'voxforge', 'game_bridge.py'), ''); mkdirSync(path.join(home, '.venv', bin[0]), { recursive: true }); writeFileSync(path.join(home, '.venv', ...bin), '');
  try { let n = 0, killed = 0, on = {}; const s = createStudio('/nowhere', { url: 'http://127.0.0.1:9', env: { VOXFORGE_DIR: home }, run: (cmd, args) => { n++; assert.ok(args.includes('127.0.0.1')); return { on: (k, f) => { on[k] = f; }, kill: () => { killed++; } }; } }); assert.equal(await s.state(), 'waking'); assert.equal(await s.state(), 'waking'); assert.equal(n, 1); s.stop(); assert.equal(killed, 1); assert.equal(await s.state(), 'waking'); on.exit(); assert.equal(await s.state(), 'none'); assert.equal(n, 2); } finally { rmSync(home, { recursive: true, force: true }); }
});
test('the crier says the right names', () => {
  const r = (name, human, rank) => ({ name, human, rank }); assert.equal(sayable('🦩 Jeans 🔥'), 'Jeans'); assert.equal(sayable('🦩'), ''); assert.equal(sayable('Zoë-Ann'), 'Zoë-Ann'); assert.ok(sayable('x'.repeat(99)).length <= 48);
  for (let turn = 0; turn < 12; turn++) { const a = cryFor([r('Jeans', 0, 1), r('Bot', -1, 2)], { turn }); assert.match(a, /Jeans/); assert.doesNotMatch(a, /[{}]|Bot/); const b = cryFor([r('Bot', -1, 1), r('Jeans', 0, 4)], { turn }); assert.match(b, /Bot/); assert.match(b, /Jeans/); assert.match(cryFor([r('Jeans', 0, 1), r('Kim', 1, 2)], { turn }), /Jeans.*Kim/s); assert.match(cryFor([r('Jeans', 0, 1), r('Bot', -1, 2)], { turn, party: true }), /Jeans/); }
  assert.equal(cryFor([r('Jeans', 0, 1)]), null); assert.equal(cryFor([r('🦩', 0, 1), r('Bot', -1, 2)]), null); assert.match(cryFor([r('A', 0, 1), r('B', -1, 1)], { party: true }), /draw|square/i); for (const L of Object.values(CRIES)) for (const t of L) assert.ok(t.length + 96 < 220);
});
test('he waits for others, never too long, and is not there without the studio', async () => {
  const rest = () => new Promise((ok) => setTimeout(ok, 5)), order = [{ name: 'Jeans', human: 0, rank: 1 }, { name: 'Bot', human: -1, rank: 2 }], make = (state) => { const said = [], lips = new Map(); return { said, lips, C: createCrier({ ctx: { decodeAudioData: async () => 'buf' }, lips, sayMade: (b, o) => said.push(o.who) }, { ask: async (o) => (o.method ? { ok: true, arrayBuffer: async () => new ArrayBuffer(8) } : { ok: true, json: async () => ({ state }) }) }) }; };
  const none = make('none'); none.C.tick(0.1); await rest(); assert.equal(none.C.there, false); assert.equal(none.C.result(order), false);
  const a = make('on'); a.C.tick(0.1); await rest(); assert.ok(a.C.there); a.lips.set('story', { on: true }); assert.ok(a.C.result(order)); await rest(); a.C.tick(1); assert.equal(a.said.length, 0, 'somebody is talking'); a.lips.get('story').on = false; a.C.tick(1); assert.deepEqual(a.said, ['crier']); a.C.tick(1); assert.equal(a.said.length, 1);
  a.lips.get('story').on = true; a.C.result(order); await rest(); a.C.tick(9); a.lips.get('story').on = false; a.C.tick(1); assert.equal(a.said.length, 1, 'too late is left out');
});
test('the studio finds ffmpeg when the game is opened by its icon, and still speaks where there is none', async () => {
  assert.match(pathFor({ PATH: '/usr/bin:/bin' }, 'darwin').PATH, /^\/usr\/bin:\/bin:\/opt\/homebrew\/bin:/); assert.equal(pathFor({ PATH: 'C:' }, 'win32').PATH, 'C:');
  const asked = []; let pitch = 0; const S = http.createServer((q, r) => { let b = ''; q.on('data', (d) => (b += d)); q.on('end', () => { if (q.url === '/api/voices/custom') { pitch = JSON.parse(b).acoustic.pitch_semitones; return r.writeHead(200, { 'content-type': 'application/json' }).end('{"id":"bird1"}'); } if (q.url === '/api/game/speak') { asked.push(pitch); return pitch || JSON.parse(b).emotion ? r.writeHead(500).end() : r.writeHead(200, { 'content-type': 'audio/wav' }).end(Buffer.alloc(99)); } r.writeHead(200).end(); }); }); await new Promise((ok) => S.listen(0, '127.0.0.1', ok));
  const st = createStudio('/nowhere', { url: `http://127.0.0.1:${S.address().port}`, env: { VOXFORGE_DIR: 'off' } }), v = { blend: { am_adam: 1 }, pitch: -2, speed: 1 }; assert.equal((await st.speak({ voice: v, text: 'Hello.', emotion: 'angry' })).length, 99); assert.equal((await st.speak({ voice: v, text: 'Again.', emotion: 'joyful' })).length, 99); assert.deepEqual(asked, [-2, 0, 0]); S.close(); S.closeAllConnections?.();
});
