// Flock 'n' Roll: fifty levels that open one after the other, shrimps for points, and a flamingo that stays in its ball.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { PartySim } from '../src/party/PartySim.js';
import { LEVELS50, WORLDS, cleanRoll, jobWord, levelOf, newRoll, progress, rollDone } from '../src/party/rollLevels.js';
import { SHRIMP, rollOut } from '../src/party/rollout.js';
import { SETUPS, setupOf } from '../src/party/setups.js';
import { lineup, newCup, nextGame } from '../src/party/cup.js';
import { newSave, normalise } from '../src/game/Save.js';
import { Listener, Teller } from '../src/net/graph.js';
import { FOOT, inside } from '../src/party/rollSet.js';
import { STYLES, BIOMES } from '../src/core/data.js';

const start = (n, skills, seed = 'T') => new PartySim('rollOut', skills.map((k, i) => ({ key: `B${i}`, name: `B${i}`, human: typeof k === 'number' ? -1 : 0, skill: typeof k === 'number' ? k : 0.5 })), { seed, extra: n === null ? {} : { roll: { n } } });
const play = (s) => { while (s.phase !== 'done') { s.step([]); for (const b of s.birds) { b.events.length = 0; assert.ok(Number.isFinite(b.x + b.y + b.z), 'finite'); } s.marks.length = 0; } return s; };

test('fifty different levels in ten worlds that look different, each a little longer and narrower', () => {
  assert.equal(LEVELS50, 50); assert.equal(WORLDS.length, 10); assert.equal(new Set(WORLDS.map((w) => w.style)).size, 10); assert.equal(new Set(WORLDS.map((w) => w.kinds[0])).size, 10); assert.equal(new Set(Array.from({ length: 50 }, (_, n) => levelOf(n).name)).size, 50);
  for (const [i, w] of WORLDS.entries()) { assert.ok(STYLES[w.style] && BIOMES[w.biome], w.name); assert.ok(existsSync(new URL(`../data/previews/roll-${i}.webp`, import.meta.url)), `picture ${i}`); }
  let was = null; for (let n = 0; n < 50; n++) { const L = levelOf(n), s = start(n, [0.5]), kinds = s.course.segs.map((g) => g.kind); assert.ok(jobWord(L).length > 10); assert.ok(kinds.includes(L.kinds[0]), `level ${n + 1} has its own kind of road`); assert.ok(L.need <= s.course.shrimp.reduce((k, f) => k + (f.gold ? 3 : 1), 0) * 0.6, `level ${n + 1} has shrimps to spare`); if (was) assert.ok(L.many >= was.many - 1 && L.wide <= was.wide + 1e-9 && L.hard > was.hard); was = L; }
});
for (let part = 0; part < 5; part++) test(`a good computer can do what levels ${part * 10 + 1} to ${part * 10 + 10} ask`, () => {
  for (let n = part * 10; n < part * 10 + 10; n++) { let ok = false; for (let k = 0; k < 6 && !ok; k++) { const s = play(start(n, [0.7, 0.8, 0.9], `T${k}`)); ok = s.birds.some((b) => rollOut.passed(s, b)); } assert.ok(ok, `level ${n + 1}`); }
});
test('beginners take longer than good rollers', () => { for (const n of [2, 22, 37]) { const t = (k) => { const s = start(n, [k, k, k]); s.limit = 300; play(s); return s.birds.reduce((a, b) => a + (b.finishTime ?? 300), 0); }; assert.ok(t(0.1) > t(0.85) * 1.2, `level ${n + 1}`); } });
test('shrimps count at the end: once each, three for a golden one, and nobody takes them from the others for good', () => {
  const s = start(2, ['me', 'you']); s.birds[1].human = 1; while (s.time < 0.1) s.step([]); const C = s.course, i = C.shrimp.findIndex((f) => !f.gold), f = C.shrimp[i], g = C.segs[f.seg], put = (b) => Object.assign(b, { x: g.x + g.sx * f.u + g.cz * f.v, z: g.z + g.cz * f.u - g.sx * f.v, y: g.y + g.m * f.u, vx: 0, vz: 0, vy: 0, seg: f.seg }), [a, b] = s.birds;
  put(a); b.x = a.x + 60; s.step([]); assert.ok(a.ate.includes(i)); const had = a.shrimp; for (let k = 0; k < 120; k++) { put(a); s.step([]); } assert.equal(a.shrimp, had, 'not twice'); Object.assign(a, { x: a.x + 80 }); put(b); s.step([]); assert.ok(b.ate.includes(i), 'it came back for the other one');
  const w = rollOut.worth(s, a), p = rollOut.parts(s, a); assert.equal(p.shrimp, a.shrimp * SHRIMP); a.shrimp++; assert.ok(Math.abs(rollOut.worth(s, a) - w - SHRIMP) < 1e-6);
});
test('finishing a level opens the next one, for good, and stars only go up', () => {
  const save = newSave(); assert.deepEqual(save.roll, newRoll()); const end = (n, o) => { const s = start(n, ['me']); Object.assign(s.birds[0], { finished: true, finishTime: 5, shrimp: 99, falls: 0, ...o }); s.phase = 'done'; return rollDone(save, s); };
  assert.equal(end(0, { finished: false }).passed, false); assert.equal(save.roll.open, 0); assert.equal(end(0, {}).next, 1); assert.equal(end(0, { shrimp: 0, finishTime: 44 }).best, 3); assert.equal(end(1, {}).next, 2); assert.equal(end(2, { shrimp: 1 }).passed, false, 'too few shrimps'); assert.equal(end(2, {}).next, 3); assert.equal(end(3, { falls: 9 }).passed, false, 'too many falls');
  const back = normalise(JSON.parse(JSON.stringify(save))); assert.deepEqual(back.roll, save.roll); const old = JSON.parse(JSON.stringify(save)); delete old.roll; assert.deepEqual(normalise(old).roll, newRoll()); assert.deepEqual(cleanRoll({ open: 900, stars: [9, 'x', -2] }), { open: 49, stars: [3, 0, 0] });
  assert.equal(rollDone(save, start(null, ['me'])), null, 'a road by chance is not a level'); const last = end(49, {}); assert.equal(last.next, null);
});
test('the card offers only levels that are open, and a level becomes the game you asked for', () => {
  const save = newSave(); save.roll = { open: 4, stars: [3, 2, 1, 1] }; progress.save = () => save; try {
    const P = {}, o = setupOf(P, 'rollOut'), rows = SETUPS.rollOut.list(o, 'level'); assert.equal(rows.length, 50); assert.equal(rows.filter((r) => !r[3].off).length, 5); P.rollOut.level = 4; assert.equal(setupOf(P, 'rollOut').level, 4); P.rollOut.level = 9; assert.equal(setupOf(P, 'rollOut').level, 0, 'not a shut one');
    P.rollOut.level = 3; const cup = newCup(save, { players: 1, level: 0, own: true, arms: { ...setupOf(P, 'rollOut') } }, ['rollOut'], 'S'), g = nextGame(cup), s = new PartySim('rollOut', lineup(save, cup), { seed: g.seed, skill: g.skill, extra: g.extra }); assert.equal(s.game.L.n, 3); assert.equal(s.limit, s.game.time);
    const mixed = newCup(save, { players: 1, level: 0, own: true }, ['rollOut', 'hotEgg'], 'S'); assert.equal(nextGame(mixed).extra?.roll, undefined, 'a party rolls down a road by chance');
  } finally { progress.save = () => null; }
});
test('hammers, bars, swaying roads and falling tiles look the same on both computers', () => {
  for (const n of [32, 36, 41, 49]) { const a = start(n, [0.8, 0.8, 0.8]), b = start(n, [0.8, 0.8, 0.8]), T = new Teller(a), Ls = new Listener(b); for (let i = 0; i < 60 * 25; i++) { a.step([]); a.marks.length = 0; for (const x of a.birds) x.events.length = 0; if (i % 3 === 0) Ls.apply(JSON.parse(JSON.stringify(T.diff()))); } Ls.apply(JSON.parse(JSON.stringify(T.diff()))); assert.deepEqual(b.birds.map((x) => [x.seg, x.shrimp, x.falls]), a.birds.map((x) => [x.seg, x.shrimp, x.falls])); assert.deepEqual(b.course.segs, a.course.segs); assert.equal(b.cracks.length, a.cracks.length); b.cracks.forEach((v, i) => assert.ok(Math.abs(v - a.cracks[i]) < 0.02)); }
});
test('a point of the bird that would stick out of the glass is brought back inside', () => { for (const p of [[0, 4, 0], [0, 5.5, 0.6], [1.9, 1.2, 0], [0.4, 3, -1.6], [0.2, 0, 0.5]]) { const [x, y, z] = p, k = Math.min(1, inside({ x, y, z })); assert.ok(k > 0.3 && Math.hypot(x * k, y * k + FOOT - 1.9, z * k) <= 1.9 + 1e-6, p.join()); } });
