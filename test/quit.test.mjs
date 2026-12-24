// Quit game: the server behind the page stops when the game's own page asks, and for nobody else.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// ports nobody else on this computer is using
const free = () => new Promise((ok) => { const d = net.createServer().listen(0, '127.0.0.1', () => { const { port } = d.address(); d.close(() => ok(port)); }); });
const PORT = await free(), DOOR = await free(), root = fileURLToPath(new URL('..', import.meta.url)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const ask = (method, headers = {}) => new Promise((ok, no) => { const q = http.request({ host: '127.0.0.1', port: PORT, path: '/quit', method, headers }, (r) => { r.resume(); r.on('end', () => ok(r.statusCode)); }); q.on('error', no); q.end(); });
test('quit stops the server, only for the game itself, and not while a LAN game is on', async () => {
  const p = spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PORT: String(PORT), LAN_PORT: String(DOOR), LAN_BIND: '127.0.0.1' }, stdio: 'ignore' }), gone = new Promise((ok) => p.on('exit', ok)); try {
    for (let i = 0; i < 100; i++) { try { if ((await fetch(`http://127.0.0.1:${PORT}/`)).ok) break; } catch { /* not yet */ } await wait(60); }
    const bye = { 'x-tony-squawk': 'bye' }; assert.equal(await ask('POST'), 403); assert.equal(await ask('GET', bye), 403); assert.equal(await ask('POST', { ...bye, host: 'somewhere.example' }), 403);
    const d = await (await fetch(`http://127.0.0.1:${PORT}/lan/open`, { method: 'POST', headers: { 'x-tony-squawk': 'lan' } })).json(), ws = new WebSocket(`ws://127.0.0.1:${PORT}/lan/host?${d.token}`, { headers: { origin: `http://127.0.0.1:${PORT}` } }); await new Promise((ok) => { ws.onopen = ok; });
    const post = () => fetch(`http://127.0.0.1:${PORT}/quit`, { method: 'POST', headers: bye }).then((r) => r.json()); assert.deepEqual(await post(), { bye: false }, 'others are playing'); ws.close(); let o = {}; for (let i = 0; i < 60 && !o.bye; i++) { o = await post(); if (!o.bye) await wait(50); } assert.ok(o.bye); assert.equal(await Promise.race([gone, wait(4000).then(() => 'still there')]), 0);
  } finally { p.kill(); }
});
