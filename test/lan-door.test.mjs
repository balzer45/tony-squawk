// The door to a LAN game: shut until somebody hosts, open only for the game's own files and pages, and shut again afterwards. Loopback only.
import test from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
// ports nobody else on this computer is using
const free = () => new Promise((ok) => { const d = net.createServer().listen(0, '127.0.0.1', () => { const { port } = d.address(); d.close(() => ok(port)); }); });
const PORT = await free(), DOOR = await free(), root = fileURLToPath(new URL('..', import.meta.url)), wait = (ms) => new Promise((r) => setTimeout(r, ms));
const until = async (f, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(60)) { try { const v = await f(); if (v) return v; } catch { /* not yet */ } } throw new Error('waited too long'); };
const post = (path, headers) => fetch(`http://127.0.0.1:${PORT}${path}`, { method: 'POST', headers }), talk = (url, origin) => new Promise((ok) => { const w = new WebSocket(url, origin ? { headers: { origin } } : undefined), got = []; w.got = got; w.onmessage = (e) => got.push(e.data); w.onopen = () => ok(w); w.onerror = () => ok(null); });
test('hosting opens the door, strangers stay out, and it shuts behind the host', async () => {
  const p = spawn(process.execPath, ['server.mjs'], { cwd: root, env: { ...process.env, PORT: String(PORT), LAN_PORT: String(DOOR), LAN_BIND: '127.0.0.1' }, stdio: 'ignore' }), door = `127.0.0.1:${DOOR}`;
  try {
    await until(() => fetch(`http://127.0.0.1:${PORT}/`).then((r) => r.ok)); await assert.rejects(fetch(`http://${door}/`), 'closed before anybody hosts');
    assert.equal((await post('/lan/open')).status, 403, 'another web page cannot open it'); const d = await (await post('/lan/open', { 'x-tony-squawk': 'lan' })).json(); assert.equal(d.port, DOOR); assert.equal(await talk(`ws://${door}/join`, `http://${door}`), null, 'nobody gets in before the host is there');
    const host = await talk(`ws://127.0.0.1:${PORT}/lan/host?${d.token}`, `http://127.0.0.1:${PORT}`); assert.ok(host); assert.ok((await fetch(`http://${door}/`)).ok);
    for (const path of ['/server.mjs', '/speech', '/speech/files/small/tokenizer.json', '/package.json', '/docs/5-roadmap.md', '/test/lan.test.mjs', '/%2e%2e/server.mjs', '/src/%2e%2e/server.mjs', '/lan/open']) assert.notEqual((await fetch(`http://${door}${path}`)).status, 200, path);
    assert.equal(await talk(`ws://${door}/join`, 'https://somewhere-else.example'), null); assert.equal(await talk(`ws://127.0.0.1:${PORT}/lan/host?wrong`, `http://127.0.0.1:${PORT}`), null);
    const guest = await talk(`ws://${door}/join`, `http://${door}`); assert.ok(guest); const came = JSON.parse(await until(() => host.got[0])).came; guest.send('{"t":"hi"}'); assert.equal(await until(() => host.got[1]), `${came}|{"t":"hi"}`);
    host.send(`${came}|to you`); host.send('*|to all'); await until(() => guest.got.length === 2); assert.deepEqual(guest.got, ['to you', 'to all']); const seats = []; for (let i = 0; i < 7; i++) seats.push(await talk(`ws://${door}/join`, `http://${door}`)); assert.equal(seats.filter(Boolean).length, 6, 'seven guests at most');
    host.close(); await until(() => fetch(`http://${door}/`).then(() => false, () => true)); await until(() => guest.readyState >= 2);
  } finally { p.kill(); }
});
