// Up to 30 flamingos, shared by every save slot, and nobody ever loses one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createSaves } from '../saves.mjs';
import { MOST, createFlock, made } from '../src/game/flock.js';
import { SaveStore, exportSave, importSave, newSave } from '../src/game/Save.js';
import { diskSaves } from '../src/game/diskSaves.js';

const box = () => { const m = new Map(); return { m, getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const jeans = (s = newSave()) => { Object.assign(s.players[0], { name: 'Jeans', bucks: 500, earned: 2000, xp: 900 }); return s; };
const later = () => { const now = Date.now; let t = now() + 1e6; Date.now = () => (t += 1000); return () => { Date.now = now; }; };

test('birds of old saves move in by themselves, empty seats do not', () => {
  const st = box(), store = new SaveStore(st), a = jeans(), b = newSave(); a.players[1].name = 'Bo'; b.players[0].name = 'Kiki'; store.write(0, a); store.write(2, b);
  const F = createFlock(st); store.gather(F); assert.deepEqual(F.list().map((p) => p.name).sort(), ['Bo', 'Jeans', 'Kiki']); assert.ok(!made(newSave().players[2]));
  const G = createFlock(st); store.gather(G); G.take(store.load(0)); assert.equal(G.size, 3, 'once only'); assert.equal(store.load(2).players[0].id, F.list().find((p) => p.name === 'Kiki').id);
});
test('sitting down, changing places and starting afresh keep everybody', () => {
  const back = later(), st = box(), F = createFlock(st), s = jeans(); F.take(s); const id = s.players[0].id, bo = F.fresh(s, 1); bo.bucks = 70; F.keep(s); const kiki = F.fresh(s, 1); assert.notEqual(kiki.id, bo.id); assert.equal(F.size, 3); assert.equal(F.get(bo.id).bucks, 70, 'who got up is kept as they were');
  assert.ok(F.seat(s, 1, id)); assert.equal(s.players[1].name, 'Jeans'); assert.equal(s.players[0].id, kiki.id, 'the two change places'); assert.equal(new Set(s.players.map((p) => p.id).filter(Boolean)).size, 2);
  assert.ok(F.seat(s, 0, bo.id)); s.players[0].bucks = 90; F.keep(s); assert.equal(createFlock(st).get(bo.id).bucks, 90); assert.ok(!F.seat(s, 0, 'nobody000000')); back();
});
test('30 is the most, and with all places taken nobody is pushed out', () => {
  const st = box(), F = createFlock(st), s = newSave(); for (let i = 0; i < MOST; i++) assert.ok(F.fresh(s, null)); assert.equal(MOST, 30); assert.ok(F.full); assert.equal(F.fresh(s, null), null); assert.equal(new Set(F.list().map((p) => p.name)).size, 30); assert.equal(new Set(F.list().map((p) => p.id)).size, 30);
  jeans(s); F.keep(s); assert.ok(!F.seat(s, 0, F.list()[4].id), 'Jeans has no place on the list, so stays seated'); assert.equal(s.players[0].name, 'Jeans'); F.remove(F.list()[0].id); F.keep(s); assert.ok(F.seat(s, 0, F.list()[4].id)); assert.ok(F.list().some((p) => p.name === 'Jeans')); assert.equal(createFlock(st).size, 30);
});
test('one flamingo in two slots is one flamingo', () => {
  const back = later(), st = box(), store = new SaveStore(st), F = createFlock(st), a = jeans(); F.take(a); F.keep(a); store.write(0, a); const b = newSave(); F.seat(b, 0, a.players[0].id); b.players[0].earned = 9000; b.players[0].upgrades.engine = 2; F.keep(b); store.write(1, b);
  const again = store.load(0), G = createFlock(st); G.take(again); assert.equal(again.players[0].earned, 9000); assert.equal(again.players[0].upgrades.engine, 2); assert.equal(G.size, 1); back();
});
test('restoring an old backup never takes progress away', () => {
  const back = later(), st = box(), F = createFlock(st), a = jeans(); F.take(a); F.keep(a); const code = exportSave(a); a.players[0].earned = 7777; F.keep(a); const old = importSave(code); F.take(old, true); assert.equal(old.players[0].earned, 2000, 'the backup is as it was'); assert.equal(F.size, 2); assert.equal(F.get(a.players[0].id).earned, 7777);
  const same = importSave(exportSave(a)); F.take(same, true); assert.equal(F.size, 2, 'an unchanged one is not doubled'); back();
});
test('a broken or odd list is survived', () => { for (const raw of ['{', 'null', '[]', '{"birds":[null,{"player":{"id":"x"}},{"player":{"id":"abcdefgh12","name":7,"bucks":-4}}]}']) { const st = box(); st.setItem('flamingo-gp/flock', raw); const F = createFlock(st), s = jeans(); F.take(s); assert.ok(F.list().some((p) => p.name === 'Jeans')); assert.ok(F.list().every((p) => p.bucks >= 0)); } });
test('the disk has them all, and brings them back when the browser has lost them', async () => {
  const saves = createSaves(path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'ts-')), 'saves')), ask = async (o) => { if (o.method === 'POST') { const { n, kind, value } = JSON.parse(o.body); assert.ok(saves.put(n, kind, value)); return { ok: true }; } return { ok: true, json: async () => JSON.parse(JSON.stringify(saves.all())) }; };
  const open = async (st) => { const disk = diskSaves(ask, 5), store = new SaveStore(st, disk.copy), F = createFlock(st, disk.copy); F.hold(); const s = store.load(0); if (s) F.take(s); const back = await disk.sync(store, F); return { disk, store, F, back }; };
  const a = await open(box()), s = jeans(); a.F.take(s); for (let i = 0; i < 5; i++) a.F.fresh(s, null); a.store.write(0, s); await a.disk.flush(); assert.equal(saves.all()[3].flock.birds.length, 6);
  const st = box(), b = await open(st); assert.deepEqual(b.back, [0]); assert.equal(b.F.size, 6); b.F.take(b.store.load(0)); assert.equal(b.F.size, 6, 'Jeans is not there twice');
  b.F.remove(b.F.list().find((p) => p.name !== 'Jeans').id); await b.disk.flush(); assert.equal(saves.all()[3].flock.birds.length, 5); assert.ok(fs.readdirSync(path.join(saves.dir, 'older')).some((f) => f.startsWith('flamingos')), 'a deleted one is still in older'); const c = await open(st); assert.equal(c.F.size, 5, 'and does not come back by itself');
  assert.ok(!saves.put(0, 'flock', { birds: Array(31).fill({}) })); assert.ok(!saves.put(0, 'flock', null));
});
