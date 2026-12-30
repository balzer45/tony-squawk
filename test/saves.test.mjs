import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createSaves, savesHome, serveSaves } from '../saves.mjs';
import { SaveStore, newSave } from '../src/game/Save.js';
import { diskSaves } from '../src/game/diskSaves.js';

const browser = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
async function world(run) {
  const dir = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ts-')), 'saves'), saves = createSaves(dir), srv = http.createServer((q, r) => serveSaves(q, r, saves)); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const url = `http://127.0.0.1:${srv.address().port}/saves`, ask = (o) => fetch(url, { ...o, headers: { 'x-tony-squawk': 'saves', ...o.headers } });
  try { await run({ dir, saves, url, ask, open: (st) => { const disk = diskSaves(ask, 5); return { disk, store: new SaveStore(st, disk.copy) }; } }); } finally { srv.close(); srv.closeAllConnections(); }
}
test('a browser that lost everything gets every save and season back', () => world(async ({ open }) => {
  const a = open(browser()), s = newSave(); s.players[0].name = 'Jeans'; s.players[0].xp = 900; await a.disk.sync(a.store); a.store.write(1, s); a.store.writeLeague(1, { week: 3 }); await a.disk.flush();
  const b = open(browser()); assert.equal(b.store.load(1), null); assert.deepEqual(await b.disk.sync(b.store), [1]); assert.equal(b.store.load(1).players[0].name, 'Jeans'); assert.deepEqual(JSON.parse(b.store.loadLeague(1)), { week: 3 }); assert.deepEqual(await b.disk.sync(b.store), []);
}));
test('saves from before this existed are copied out, and a slot in use is never replaced', () => world(async ({ open, saves }) => {
  const st = browser(), old = new SaveStore(st), s = newSave(); s.players[0].xp = 50; old.write(0, s); const a = open(st); await a.disk.sync(a.store); await a.disk.flush(); assert.equal(saves.all()[0].save.players[0].xp, 50);
  const c = open(browser()), t = newSave(); t.players[0].name = 'Other'; c.store.write(0, t); assert.deepEqual(await c.disk.sync(c.store), []); assert.equal(c.store.load(0).players[0].name, 'Other');
}));
test('starting over keeps what was there in the older folder, and erasing does too', () => world(async ({ dir, saves }) => {
  const s = newSave(); s.players[0].xp = 700; s.updated = 5; saves.put(0, 'slot', s); saves.put(0, 'slot', { ...newSave(), updated: 9 }); const L = () => fs.readdirSync(path.join(dir, 'older')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, 'older', f), 'utf8')).players[0].xp); assert.ok(L().includes(700)); saves.put(0, 'slot', s); saves.put(0, 'slot', null); assert.equal(saves.all()[0].save, null); assert.ok(L().includes(700)); for (let i = 0; i < 40; i++) saves.put(0, 'slot', { ...s, updated: i * 9e7 + 1 }); assert.ok(L().length <= 10);
}));
test('no other page or computer reaches the saves, and nonsense is refused', () => world(async ({ url, ask, saves }) => {
  assert.equal((await fetch(url)).status, 403); assert.equal((await ask({ method: 'POST', body: '{"n":9,"kind":"slot","value":{"players":[]}}' })).status, 400); assert.equal((await ask({ method: 'POST', body: '{"n":0,"kind":"../x","value":{}}' })).status, 400); assert.equal((await ask({ method: 'POST', body: 'x' })).status, 400); assert.equal(saves.all()[0].save, null);
  assert.equal(savesHome({ XDG_DATA_HOME: '/d' }, 'linux', '/h'), path.normalize('/d/tony-squawk-saves')); assert.equal(savesHome({}, 'linux', '/h'), path.normalize('/h/.local/share/tony-squawk-saves'));
}));
test('a save that cannot be read is set aside, not written over', () => { const st = browser(); st.setItem('flamingo-gp/save/0', '{"version":99,"players":[]}'); const S = new SaveStore(st); assert.equal(S.load(0), null); S.write(0, newSave()); assert.match(st.getItem('flamingo-gp/save/0/unread'), /99/); });

test('played on in another browser: the newest save counts, the older one is set aside, and one that has come less far never wins', () => world(async ({ open }) => {
  const st = browser(), a = open(st), s = newSave(); s.players[0].xp = 100; s.players[0].name = 'Jeans'; a.store.write(0, s); await a.disk.sync(a.store); await a.disk.flush(); const wait = () => new Promise((ok) => setTimeout(ok, 5)); await wait();
  const b = open(browser()); assert.deepEqual(await b.disk.sync(b.store), [0]); const t = b.store.load(0); t.players[0].xp = 700; b.store.write(0, t); await b.disk.flush();
  const c = open(st); assert.deepEqual(await c.disk.sync(c.store, null, () => false), [], 'not while somebody plays'); assert.deepEqual(await c.disk.sync(c.store), [0]); assert.deepEqual(c.disk.newer, [0]); assert.equal(c.store.load(0).players[0].xp, 700); assert.equal(JSON.parse(st.getItem([...st.m.keys()].find((k) => k.endsWith('/older')))).players[0].xp, 100);
  await wait(); const old = c.store.load(0); old.players[0].xp = 20; c.store.write(0, old); await c.disk.flush(); const bb = b.store; assert.deepEqual(await b.disk.sync(bb), []); assert.equal(bb.load(0).players[0].xp, 700);
}));
test('a window that only closes does not make its save the newest', () => { const st = new SaveStore(browser()), s = newSave(); st.write(0, s); const at = s.updated; s.updated = 5; const t = st.load(0), was = Date.now; Date.now = () => at + 9999; try { st.write(0, t); assert.equal(st.load(0).updated, at); t.players[0].xp = 9; st.write(0, t); assert.equal(st.load(0).updated, at + 9999); } finally { Date.now = was; } });
