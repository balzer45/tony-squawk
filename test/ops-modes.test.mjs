// Beak Ops: every mode plays through to a winner, every twist holds up, and streaks and attachments do what they say.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { GUNS, gunOf, ops } from '../src/party/ops.js';
import { MODES, MODE_IDS, TWIST_IDS, twistsFor } from '../src/party/opsModes.js';
import { MAP_IDS } from '../src/party/opsMaps.js';
import { KITS, MAINS, PACKS, PARTS, SLOTS, STREAKS, cleanKits, fits, tuned } from '../src/party/opsGuns.js';
import { shapeOf } from '../src/party/guns.js';
import { armsFor, finishGame, gameOf, lineup, newCup, nextGame } from '../src/party/cup.js';
import { newSave, normalise } from '../src/game/Save.js';

const birds = (n, humans = 0) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < humans ? i : -1, mods: {}, skill: 0.45 + 0.1 * (i % 5) }));
const begin = (extra, n = 12, humans = 0, seed = 'M') => new PartySim('ops', birds(n, humans), { seed, extra });
const step = (s, inputs = []) => { s.step(inputs); s.birds.forEach((b) => { b.events.length = 0; }); s.marks.length = 0; };
const sane = (s, what) => { for (const b of s.birds) for (const k of ['x', 'y', 'z', 'view', 'hp']) assert.ok(Number.isFinite(b[k]), `${what}: ${b.name}.${k} is ${b[k]}`); for (const g of s.goals) assert.ok(Number.isFinite(g)); };
const play = (s) => { while (s.phase === 'countdown') step(s); s.birds.forEach((b) => { b.safe = 0; }); return s; };

for (const [i, mode] of MODE_IDS.entries()) test(`${MODES[mode].name} plays through to the end`, () => {
  const map = MAP_IDS[(i * 5 + 1) % MAP_IDS.length], G = ops.variant({ mode, map }), s = begin({ mode, map, twist: 'none' }, G.squad); let n = 0; while (s.phase !== 'done' && n++ < 60 * 600) { step(s); if (n % 600 === 0) sane(s, `${mode} on ${map}`); }
  assert.equal(s.phase, 'done'); assert.ok(s.birds.reduce((a, b) => a + b.kills, 0) > 5, 'somebody got shot'); assert.equal(Math.min(...s.birds.map((b) => b.rank)), 1); assert.equal(s.game.title, MODES[mode].name); assert.ok(typeof s.game.card(s, s.birds[0]) === 'string');
  if (MODES[mode].teams) { const [a, b] = s.goals, top = a === b ? null : +(b > a); if (top !== null) for (const x of s.birds) assert.equal(x.rank === 1, x.team === top, 'the winning side shares first place'); }
});
test('every twist works, and modes with their own guns refuse the ones about guns', () => {
  for (const twist of TWIST_IDS) { const s = begin({ mode: 'tdm', map: 'shoebox', twist }, 10); for (let i = 0; i < 60 * 22; i++) step(s); sane(s, twist); assert.ok(s.birds.some((b) => b.kills), `${twist}: nobody got shot`); }
  assert.ok(!twistsFor('gun').includes('snipe')); assert.ok(twistsFor('tdm').includes('snipe')); const s = begin({ mode: 'tdm', map: 'estate', twist: 'snipe' }); for (const b of s.birds) assert.ok(['m24', 'svd'].includes(b.main));
});
test('attachments change the gun, cost something, and show on the model', () => {
  for (const id of MAINS) for (const slot of SLOTS) { assert.ok(fits(id, slot).length >= 2, `${id} takes nothing on its ${slot}`); for (const part of fits(id, slot).slice(1)) { const list = SLOTS.map((k) => (k === slot ? part : fits(id, k)[0])).join(','), G = tuned(id, list); assert.notDeepEqual({ ...G, base: 0, parts: 0 }, { ...GUNS[id], base: 0, parts: 0 }, `${part} does nothing on ${id}`); assert.ok(shapeOf(id, list).muzzle > 0); assert.ok(PARTS[slot].parts[part].note, `${part} does not say what it does`); } }
  assert.ok(tuned('ak', 'iron,none,none,ext').mag > GUNS.ak.mag); assert.ok(tuned('ak', 'iron,quiet,none,std').quiet); assert.ok(tuned('mp5', 'iron,none,none,fast').reload < GUNS.mp5.reload); assert.equal(tuned('ak', 'x4,none,none,std').scope, true); assert.ok(shapeOf('ak', 'iron,quiet,none,std').muzzle > shapeOf('ak', null).muzzle);
});
test('a loadout is chosen before the match, while dead, and never swapped in the middle of a life', () => {
  const s = begin({ mode: 'tdm', map: 'estate' }, 2, 2), a = s.birds[0]; assert.equal(a.main, KITS[0].main); s.step([{ next: true }]); s.step([{}]); assert.equal(a.main, KITS[1].main); play(s); for (let i = 0; i < 40; i++) s.step([{ fire: true }]); const gun = a.main; s.step([{ next: true }]); s.step([{}]); assert.equal(a.main, gun); assert.equal(a.pick, 2);
  ops.hurt(s, a, 500, s.birds[1], 'AK-47'); assert.ok(a.out); s.step([{ prev: true }]); s.step([{}]); assert.equal(a.pick, 1); while (a.out) step(s); assert.equal(a.main, KITS[1].main); assert.equal(gunOf(a).parts?.grip, KITS[1].grip);
});
test('killstreaks wait for the button, and dying does not lose one that is ready', () => {
  for (const id of Object.keys(STREAKS)) {
    const s = play(begin({ mode: 'tdm', map: 'docks' }, 12, 1)), a = s.birds[0]; a.pack = Object.keys(PACKS).find((p) => PACKS[p].list.includes(id)); a.perks = [id]; a.perkAt = s.time; for (let i = 0; i < 60 * 3; i++) { a.hp = 100; step(s, [{}]); if (a.out) break; } assert.ok(a.perks.includes(id), `${id} went off by itself`); while (a.out) step(s, [{}]); assert.ok(a.perks.includes(id), `${id} was lost`);
    s.step([{ l1: true }]); assert.ok(!a.perks.includes(id), `${id} ignored the button`); for (let i = 0; i < 60 * 8; i++) step(s, [{}]); sane(s, id);
  }
  const s = play(begin({ mode: 'tdm', map: 'estate' }, 12, 1)), [a] = s.birds, foes = s.birds.filter((b) => b.team !== a.team); let told = false; for (const f of foes.slice(0, 3)) { f.safe = 0; f.bornAt = -10; ops.hurt(s, f, 500, a, 'AK-47'); } told = a.events.some((e) => e.type === 'ready'); assert.deepEqual(a.perks, ['radar']); assert.ok(told, 'you are told it is ready');
});
test('a match fills its sides, pays only the party, and survives odd settings', () => {
  for (const [mode, map] of [['tdm', 'estate'], ['ffa', 'moon'], ['one', 'gallery'], ['dom', 'shoebox'], ['any', 'any'], ['nonsense', 'nowhere']]) {
    const save = newSave(), cup = newCup(save, { players: 2, level: 1, own: true, arms: { mode, map, twist: 'any' } }, ['ops'], 'CUP'), field = lineup(save, cup), g = nextGame(cup), G = gameOf(cup); assert.equal(field.length, G.squad); assert.ok(MODES[g.extra.mode]); assert.ok(MAP_IDS.includes(g.extra.map)); const s = new PartySim(g.id, field, { seed: g.seed, skill: g.skill, extra: g.extra }); for (let i = 0; i < 60 * 12; i++) step(s); s.time = s.limit; step(s); assert.equal(s.phase, 'done');
    const r = finishGame(save, cup, s, field), mine = r.rows.filter((x) => x.human >= 0); assert.equal(mine.length, 2); for (const x of mine) assert.ok(x.paid > 0); for (const x of r.rows) assert.equal(x.paid > 0, x.human >= 0); assert.ok(Object.keys(cup.points).length <= 6);
  }
  const off = newSave(), cup = newCup(off, { players: 3, level: 3, own: true, arms: { mode: 'ffa', map: 'disco', twist: 'none' } }, ['ops'], 'H'); assert.equal(lineup(off, cup).length, 3, 'humans only means humans only'); const seen = new Set(Array.from({ length: 60 }, (_, i) => armsFor('ops', `s${i}`).mode)); assert.ok(seen.size > 8, 'a party shuffles the modes');
});
test('loadouts are kept in the save, and junk is put right', () => {
  const save = newSave(); save.players[0].kits[0].main = 'p90'; save.players[0].kits[0].sight = 'holo'; const back = normalise(JSON.parse(JSON.stringify(save))); assert.equal(back.players[0].kits[0].main, 'p90'); assert.equal(back.players[0].kits[0].sight, 'holo');
  const old = JSON.parse(JSON.stringify(save)); delete old.players[0].kits; assert.deepEqual(normalise(old).players[0].kits, cleanKits(null)); const junk = cleanKits([{ main: 'nuke', sight: 5, barrel: {}, lob: '__proto__' }, null, 7]); assert.equal(junk.length, KITS.length); assert.equal(junk[0].main, KITS[0].main); for (const k of junk) for (const s of SLOTS) assert.ok(fits(k.main, s).includes(k[s]));
});
