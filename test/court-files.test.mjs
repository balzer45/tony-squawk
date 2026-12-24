import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, rmSync, writeFileSync, mkdirSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSaves } from '../saves.mjs';
import { adopt, courtFiles, fileName } from '../src/game/courtFiles.js';
import { SaveStore } from '../src/game/Save.js';

/** A browser's storage that holds so much and no more. */
const shelf = (most = 1e9) => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, removeItem: (k) => m.delete(k), setItem(k, v) { let n = v.length; for (const [q, x] of m) if (q !== k) n += x.length; if (n > most) throw new Error('full'); m.set(k, v); } }; };
const home = () => mkdtempSync(path.join(os.tmpdir(), 'tony-court-'));
/** The page's way to the server, without the server. */
const door = (saves) => async (q, o = {}) => { const id = new URLSearchParams(q).get('id'), say = (ok, v) => ({ ok, json: async () => JSON.parse(JSON.stringify(v)) }); if (o.method === 'POST') return say(saves.files.put(JSON.parse(o.body)), {}); if (!id) return say(true, { dir: saves.dir, files: saves.files.list() }); const f = saves.files.load(id); return say(!!f, f); };

test('a season is a file on disk: another browser finds it, and the newest copy counts', async () => {
  const dir = home(), saves = createSaves(dir), A = courtFiles(shelf(), door(saves)), B = courtFiles(shelf(), door(saves)); await A.list('season'); assert.ok(A.write('season-stilts-ab', 'season', 'Stilts', 'Year 1', { day: 1 })); assert.ok(await A.flush()); assert.deepEqual(readdirSync(path.join(dir, 'flamingsketball')), ['season-stilts-ab.json']);
  const L = await B.list('season'); assert.equal(L.length, 1); assert.equal(L[0].title, 'Stilts'); assert.deepEqual(await B.load(L[0].id), { day: 1 }); assert.deepEqual(await B.list('career'), []); assert.equal(B.dir, dir); await new Promise((r) => setTimeout(r, 5)); B.write('season-stilts-ab', 'season', 'Stilts', 'Year 2', { day: 9 }); await B.flush(); assert.deepEqual(await A.load('season-stilts-ab'), { day: 9 }); rmSync(dir, { recursive: true });
});
test('without a disk the browser keeps them, and they reach the disk as soon as there is one', async () => {
  const st = shelf(), dir = home(), saves = createSaves(dir), gone = async () => { throw new Error('offline'); }, A = courtFiles(st, gone); assert.deepEqual(await A.list('season'), []); A.write('season-a1', 'season', 'A', '', { x: 1 }); assert.deepEqual(await A.load('season-a1'), { x: 1 }); assert.equal((await A.list('season')).length, 1); assert.equal(A.dir, ''); const B = courtFiles(st, door(saves)); await B.list('season'); await new Promise((r) => setTimeout(r, 20)); assert.deepEqual(saves.files.load('season-a1').value, { x: 1 }); rmSync(dir, { recursive: true });
});
test('a full browser makes room with what is safe on disk, and never loses anything', async () => {
  const dir = home(), A = courtFiles(shelf(9000), door(createSaves(dir))), big = (n) => ({ n, pad: 'x'.repeat(3000) }); await A.list('season'); for (let i = 0; i < 8; i++) { assert.ok(A.write(`season-f${i}`, 'season', `F${i}`, '', big(i))); await A.flush(); } const L = await A.list('season'); assert.equal(L.length, 8); for (let i = 0; i < 8; i++) assert.equal((await A.load(`season-f${i}`)).n, i); rmSync(dir, { recursive: true });
});
test('deleting puts a copy aside, a new day keeps the old one, and nothing gets out of the folder', async () => {
  const dir = home(), saves = createSaves(dir), put = (updated, day) => saves.files.put({ id: 'career-jeans', kind: 'career', title: 'Jeans', sub: '', updated, value: { day } }); put(Date.UTC(2026, 1, 1), 1); put(Date.UTC(2026, 1, 1, 5), 2); put(Date.UTC(2026, 1, 2), 3); assert.deepEqual(readdirSync(path.join(dir, 'older')), ['career-jeans 2026-02-01.json']); const A = courtFiles(shelf(), door(saves)); await A.list('career'); await A.drop('career-jeans'); assert.deepEqual(await A.list('career'), []); assert.equal(readdirSync(path.join(dir, 'older')).filter((f) => f.includes('deleted')).length, 1);
  for (const id of ['../x', 'a/b', '', 'A'.repeat(90), null]) assert.equal(saves.files.put({ id, kind: 'season', value: {} }), false); assert.equal(saves.files.load('../slot-1'), null); mkdirSync(path.join(dir, 'flamingsketball'), { recursive: true }); writeFileSync(path.join(dir, 'flamingsketball', 'broken.json'), '{'); assert.deepEqual(saves.files.list(), []); rmSync(dir, { recursive: true });
});
test('the season inside an old save slot moves into a file of its own, once', async () => {
  const dir = home(), saves = createSaves(dir), st = shelf(), store = new SaveStore(st, (n, k, v) => saves.put(n, k, v)), A = courtFiles(st, door(saves)); store.writeLeague(1, { club: 'x' }); await A.list('season'); const tell = () => ({ id: fileName('season', 'Lagoon City Stilts', 'Wobbly-7'), title: 'Stilts', sub: '' }), go = () => adopt(A, store, (raw) => JSON.parse(raw), tell); await go(); await go(); assert.equal(store.loadLeague(1), null); const L = await A.list('season'); assert.deepEqual(L.map((f) => f.id), ['season-lagoon-city-stilts-wobbly-7']); assert.deepEqual(await A.load(L[0].id), { club: 'x' }); assert.ok(readdirSync(path.join(dir, 'older')).some((f) => f.startsWith('league-2 '))); rmSync(dir, { recursive: true });
});
