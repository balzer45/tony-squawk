import test from 'node:test';
import assert from 'node:assert/strict';
import { dial } from '../src/render/features.js';
import { COLOURS, KINDS, MOST, SLIDERS, TEMPLATES, cleanForm, keysIn, randomForm, rangeOf, tamed } from '../src/core/form.js';
import { exportSave, importSave, newSave, normalise } from '../src/game/Save.js';
import { makeRng } from '../src/core/rng.js';
import * as C from '../src/game/Campaign.js';
import * as Cup from '../src/party/cup.js';
import { PartySim } from '../src/party/PartySim.js';

const jeans = { neck: 0.8, chest: -0.35, hook: 1, eyes: 'cat', tuft: 'quiff', cBody: '#3b5fa8', cEye: '#ffd21f', voice: -0.5 };
test('a created flamingo survives saving, loading and backup codes', () => {
  const save = newSave(); save.players[0].name = 'Jeans'; save.players[0].look.form = { ...jeans }; save.players[2].look.form = { ...TEMPLATES.chonk[1] };
  for (const back of [normalise(JSON.parse(JSON.stringify(save))), importSave(exportSave(save))]) { assert.deepEqual(back.players[0].look.form, jeans); assert.equal(back.players[0].name, 'Jeans'); assert.deepEqual(back.players[2].look.form, cleanForm(TEMPLATES.chonk[1])); assert.equal(back.players[1].look.form, undefined); }
  const old = newSave(); old.players[0].look.palette = 'pink'; assert.equal(normalise(JSON.parse(JSON.stringify(old))).players[0].look.form, undefined, 'older saves keep the standard shape');
});
test('nonsense in a save cannot make a broken bird', () => {
  assert.deepEqual(cleanForm({ neck: 99, chest: NaN, hook: '1', eyes: 'laser', tuft: 'constructor', cBody: 'red', cEye: '#FFD21F', lid: -1, junk: 1, brow: 5 }), { neck: 1, cEye: '#ffd21f', brow: 1 }); for (const x of [null, 5, 'a', [], undefined]) assert.deepEqual(cleanForm(x), {});
  for (let i = 0; i < 200; i++) { const f = randomForm(); assert.deepEqual(cleanForm(f), f); } for (const [n, f] of Object.values(TEMPLATES)) assert.deepEqual(cleanForm(f), f, n);
  const all = ['body', 'neck', 'head', 'beak', 'eyes', 'legs', 'voice', 'colour'].flatMap(keysIn); assert.equal(new Set(all).size, all.length); assert.equal(all.length, Object.values(SLIDERS).flatMap(Object.keys).length + Object.keys(KINDS).length + Object.keys(COLOURS).length); assert.ok(all.length >= 45);
});
test('the created bird is the one that turns up in the campaign, quick races and every party game', () => {
  const save = newSave(); save.crew = 2; save.players[0].name = 'Jeans'; save.players[0].look.form = { ...jeans }; const id = C.LEAGUES[0].events[0].id; C.startEvent(save, id); const us = C.currentRace(save).entrants.filter((e) => e.human >= 0); assert.equal(us.length, 2); assert.equal(us[0].name, 'Jeans'); assert.deepEqual(us[0].look.form, jeans); assert.deepEqual(C.humanEntrant(save, 0).look.form, jeans);
  Cup.seatPlayers(save, 2); for (const level of [1, 3]) for (const g of Cup.gamesFor({ players: 2, level, own: true })) { const cup = Cup.newCup(save, { players: 2, level, own: true }, [g], 'J'), me = Cup.lineup(save, cup).find((e) => e.human === 0); assert.equal(me.name, 'Jeans', g); assert.deepEqual(me.look.form, jeans, g); }
});
test('every slider goes from one end to the other without a gap, a jump or a part turned inside out', () => {
  const D = (f) => dial(f); for (const [lo, hi, mid] of [[0.72, 1.24, 1], [0.58, 1.4, 1], [-0.3, 0.4, 0], [1.3, 0.5, 1]]) { let last = null; for (let v = -MOST; v <= MOST + 1e-9; v += 0.05) { const x = D({ k: v })('k', lo, hi, mid); if (last !== null) assert.ok(hi > lo ? x > last && x - last < 0.12 : x < last && last - x < 0.12, `${v}`); if (mid) assert.ok(x > 0.1); last = x; } assert.ok(Math.abs(D({ k: MOST })('k', lo, hi, mid) - mid) > Math.abs(hi - mid) * 1.4, 'the end is well past where it used to be'); assert.equal(D({ k: 1 })('k', lo, hi, mid), hi, 'birds made before look the same'); }
});
test('in games with a ball in its wings the trunk stays ordinary, in shooters all of it, and nothing else is touched', () => {
  const f = { chest: 2, neck: -2, head: 2, leg: 0.4, cBody: '#ff0000', tuft: 'afro' }; assert.deepEqual(tamed(f, 'trunk'), { ...f, chest: 1, neck: -1 }); assert.deepEqual(tamed(f, 'all'), { ...f, chest: 1, neck: -1, head: 1 }); assert.equal(tamed(f, null), f); assert.equal(f.chest, 2);
});
test('whatever the creator makes is still a flamingo: long legs, a long neck and a hooked beak, with plenty to tell birds apart', () => {
  const D = (f, k, lo, hi) => dial(f)(k, lo, hi), wild = (d) => cleanForm(Object.fromEntries(Object.values(SLIDERS).flatMap(Object.keys).map((k) => [k, d * MOST]))), rng = makeRng('birds'), many = Array.from({ length: 200 }, () => randomForm(() => rng.next()));
  for (const f of [wild(1), wild(-1), ...many, ...Object.values(TEMPLATES).map((T) => T[1])]) { const neck = D(f, 'neck', 0.58, 1.4), leg = D(f, 'leg', 0.72, 1.24); assert.ok(neck > 0.85 && leg > 0.9); assert.ok(D(f, 'neckW', 0.68, 1.6) / neck < 1.45, 'no stumps'); assert.ok(D(f, 'hook', 0.55, 1.7) > 0.9); assert.ok(D(f, 'belly', 0.8, 1.3) < 1.2 && D(f, 'head', 0.72, 1.5) < 1.26); for (const k of Object.keys(f)) if (typeof f[k] === 'number') { const [lo, hi] = rangeOf(k); assert.ok(f[k] >= lo && f[k] <= hi, k); } }
  assert.equal(new Set(many.map((f) => ['coat', 'wingKind', 'neckKind', 'bill', 'legKind', 'tuft', 'tailKind'].map((k) => f[k] ?? '').join())).size, 200, 'no two alike');
});
test('shape is only for show', () => {
  const run = (form) => { const save = newSave(); if (form) save.players[0].look.form = form; const cup = Cup.newCup(save, { players: 1, level: 1, own: true }, ['brawl'], 'S'), f = Cup.lineup(save, cup).map((e) => ({ ...e, human: -1 })), s = new PartySim('brawl', f, { seed: 'S' }); for (let i = 0; i < 1800; i++) s.step([]); return s.birds.map((b) => [b.x, b.z, b.hp, b.score]); }; assert.deepEqual(run(null), run(TEMPLATES.stilts[1]));
});
