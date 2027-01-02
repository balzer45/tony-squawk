// The battle royale: the island itself, what lies about on it, the haze, flocks, second winds and a whole match.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { boxAt, floor } from '../src/party/arena.js';
import { HALF, isle } from '../src/party/isle.js';
import { MAINS, SIDES, SLOTS, fits } from '../src/party/opsGuns.js';
import { birdsLeft, forge, placeOf, rareOf, royale } from '../src/party/royale.js';
import { gunOf } from '../src/party/ops.js';
import { makeRng } from '../src/core/rng.js';
import * as Cup from '../src/party/cup.js';
import { newSave } from '../src/game/Save.js';

const I = isle(), birds = (n, humans = 0) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < humans ? i : -1, mods: {}, look: {} }));
const game = (n, { humans = 0, flock = 1, seed = 'R' } = {}) => new PartySim('royale', birds(n, humans), { seed, skill: 0.6, extra: { flock } });
const run = (s, until, max = 900) => { while (s.phase !== 'done' && s.time < max && !until?.(s)) { s.step([]); s.marks.length = 0; for (const b of s.birds) b.events.length = 0; } return s; };
const start = (s) => run(s, (q) => q.time >= 0);
const put = (s, b, x, z) => { Object.assign(b, { fly: null, x, z, y: s.land(x, z), vx: 0, vy: 0, vz: 0, grounded: true }); };

test('the island: every place stands on dry land, and nothing you can pick up is stuck in a wall', () => {
  assert.ok(I.places.filter((p) => p.town).length === 13 && I.places.length > 30); assert.equal(new Set(I.places.map((p) => p.name)).size, I.places.length); const s = { boxes: I.boxes, zones: I.zones, land: I.land, grid: I.grid, hx: HALF, hz: HALF };
  for (const p of I.places) { assert.ok(p.g > 1, p.name); assert.ok(p.spots.length >= 3, `${p.name} has something in it`); }
  for (const q of I.spots) { assert.equal(boxAt(s, q.x, q.y + 0.72, q.z, 0.3) || null, null, `loot at ${q.x} ${q.z}`); assert.ok(Math.abs(floor(s, q.x, q.z, { y: q.y + 0.3 }) - q.y) < 0.35, `loot floats at ${q.x} ${q.z}`); }
  for (let a = 0; a < 6.28; a += 0.2) assert.ok(I.height(Math.sin(a) * 1090, Math.cos(a) * 1090) < 0, 'sea all the way round');
});

test('guns off the ground: rarer ones carry more, and everything fits', () => {
  const r = makeRng('forge'), extras = (g) => g.parts.split(',').slice(0, 4).filter((k, i) => k !== fits(g.id, SLOTS[i])[0]).length, sum = [0, 0, 0, 0, 0], n = [0, 0, 0, 0, 0];
  for (let i = 0; i < 1500; i++) { const g = forge(r, [0.2, 0.2, 0.2, 0.2, 0.2]), q = rareOf(g.parts); assert.ok([...MAINS, ...SIDES].includes(g.id)); g.parts.split(',').slice(0, 4).forEach((k, j) => assert.ok(fits(g.id, SLOTS[j]).includes(k), `${g.id} ${k}`)); if (MAINS.includes(g.id)) { sum[q] += extras(g); n[q]++; } }
  for (let q = 1; q < 5; q++) assert.ok(sum[q] / n[q] > sum[q - 1] / n[q - 1], `rarity ${q}`); const dmg = (q) => gunOf({ gun: 'ak', main: 'ak', side: 'beak', parts: `iron,none,none,std,q${q}` }).dmg[0]; assert.ok(dmg(4) > dmg(0) * 1.15);
});

test('the way in: nobody is hit on the goose, Cross jumps, wings open by themselves, and you land unhurt', () => {
  const s = start(game(6, { humans: 1 })), b = s.birds[0], jump = [{ jump: true }]; assert.equal(b.fly, 'ride'); for (let i = 0; i < 90; i++) s.step([{}]); assert.equal(b.fly, 'ride'); s.step(jump); assert.equal(b.fly, 'dive'); let wings = false; while (b.fly && s.time < 90) { s.step([{}]); wings ||= b.fly === 'glide'; } assert.ok(wings); assert.equal(b.fly, null); assert.equal(b.hp, 100); assert.ok(Math.abs(b.y - floor(s, b.x, b.z, b)) < 0.5);
  const t = start(game(6, { humans: 1, seed: 'STAY' })); while (t.birds[0].fly === 'ride' && t.time < 60) t.step([{}]); assert.notEqual(t.birds[0].fly, 'ride', 'the goose does not wait for ever');
});

test('picking things up: empty hands fill, armour and cocktails stop at their limits, Square swaps', () => {
  const s = start(game(4, { humans: 1 })), b = s.birds[0]; s.birds.forEach((o, i) => put(s, o, -300 + i * 60, 240)); s.loot.length = 0; const lay = (q) => s.loot.push({ id: '', parts: '', gone: false, t: 0, x: b.x, y: b.y, z: b.z, ...q }), gun = (id, q) => ({ k: 'gun', id, parts: `iron,none,none,std,q${q}` }), go = (p = {}) => { put(s, b, -300, 240); s.step([p]); };
  lay(gun('mp5', 0)); go(); assert.equal(b.main, 'mp5'); assert.equal(b.gun, 'mp5'); lay(gun('ak', 1)); go(); assert.equal(b.side, 'ak'); lay(gun('svd', 4)); go(); assert.ok(b.near >= 0, 'both hands full: it is only offered'); assert.ok(![b.main, b.side].includes('svd')); const held = b.gun; go({ ...{}, square: true, sq: true, reload: true }); 
  for (let i = 0; i < 4; i++) lay({ k: 'shell' }); go(); assert.equal(b.plates, 100); assert.equal(s.loot.filter((q) => q.k === 'shell' && !q.gone).length, 2); for (let i = 0; i < 5; i++) lay({ k: 'snack' }); go(); assert.equal(b.snacks, 3); assert.ok(held);
  b.hp = 30; const was = b.hp; for (let i = 0; i < 180; i++) { put(s, b, -300, 240); s.step([{ l1: i < 5 }]); } assert.ok(b.hp >= was + 59, 'a cocktail heals'); assert.equal(b.snacks, 3, 'and there was another one on the ground');
});

test('the haze: every ring lies inside the one before, on dry land, and it hurts', () => {
  for (const seed of ['A', 'B', 'C', 'D', 'E', 'F']) { const s = game(40, { seed }); s.rings.forEach((R, i) => { assert.ok(s.land(R[0], R[1]) > 0, 'dry'); if (i) { const P = s.rings[i - 1]; assert.ok(Math.hypot(R[0] - P[0], R[1] - P[1]) + R[2] <= P[2] + 1.5, `${seed} ring ${i}`); } }); assert.ok(s.rings.reduce((t, R) => t + R[3] + R[4], 46) < 540); }
  const s = start(game(4, { humans: 4 })); run(s, (q) => q.haze.i >= 0); s.birds.forEach((b, i) => put(s, b, i * 30 - 45, 240)); const b = s.birds[0]; put(s, b, 700, 700); b.safe = 0; b.hp = 100; Object.assign(s.haze, { r: 200 }); for (let i = 0; i < 130; i++) s.step([]); assert.ok(b.hp < 100);
});

test('one second wind each while it is early, and flocks bring their own back', () => {
  const s = start(game(8, { humans: 1 })), b = s.birds[0]; s.birds.forEach((o, i) => put(s, o, i * 40 - 140, 240)); run(s, (q) => q.time > 2); const kill = () => { b.safe = 0; b.plates = 0; royale.hurt(s, b, 999, s.birds[1], 'AK-47'); }; kill(); assert.ok(b.out && !b.gone && b.wind > 0); run(s, () => !b.out, s.time + 12); assert.ok(!b.out && b.fly, 'back in the air'); assert.equal(b.main, 'm1911'); while (b.fly) s.step([]); kill(); assert.ok(b.gone && !b.wind, 'only once'); assert.equal(placeOf(s, b), 8); assert.equal(birdsLeft(s), 7);
});

for (const [n, flock, seed] of [[40, 1, 'WHOLE'], [16, 2, 'PAIRS'], [16, 4, 'FOURS']]) test(`a whole match, ${n} birds in flocks of ${flock}`, () => {
  const s = run(game(n, { flock, seed })); assert.equal(s.phase, 'done'); assert.ok(s.time > 90 && s.time < 560, `${s.time}`); const top = s.ranked.filter((b) => b.rank === 1); assert.equal(new Set(top.map((b) => b.team)).size, 1); assert.equal(top.length, flock); assert.ok(s.birds.reduce((t, b) => t + b.kills, 0) >= n / 2); assert.ok(s.birds.every((b) => Number.isFinite(b.x + b.y + b.z) && Math.abs(b.x) <= HALF && Math.abs(b.z) <= HALF)); assert.ok(s.loot.length < 1200);
});
test('the same seed gives the same match', () => { const f = () => { const s = run(game(8, { seed: 'TWICE' })); return s.birds.map((b) => [b.kills, b.fell, Math.round(b.x * 100)]); }; assert.deepEqual(f(), f()); });

test('party rules: forty names, players land in the same flock, and only the party shares the points', () => {
  const save = newSave(); Cup.seatPlayers(save, 2); const cup = Cup.newCup(save, { players: 2, level: 1, own: true, arms: { flock: 2 } }, ['royale'], 'FLOCK'), field = Cup.lineup(save, cup), next = Cup.nextGame(cup); assert.equal(field.length, 40); assert.equal(new Set(field.map((e) => e.name)).size, 40); assert.deepEqual(next.extra, { flock: 2 }); assert.match(Cup.gameOf(cup).title, /Pairs/);
  const s = new PartySim('royale', field, { seed: next.seed, skill: next.skill, extra: next.extra }); assert.equal(s.birds[0].team, s.birds[1].team); assert.notEqual(s.birds[1].team, s.birds[2].team); s.birds.forEach((b) => { b.fell = 1 + b.id; b.gone = b.out = b.team !== 0; }); run(s); const out = Cup.finishGame(save, cup, s, field); assert.equal(out.rows.length, 40); assert.equal(out.rows.filter((r) => r.points > 0).length, 6); assert.ok(out.rows.filter((r) => r.human >= 0).every((r) => r.rank === 1 && r.paid > 0));
  const two = new PartySim('royale', birds(4, 4), { seed: 'x', skill: 0.6, extra: { flock: 4 } }); assert.ok(new Set(two.birds.map((b) => b.team)).size > 1, 'four friends on their own cannot all be on one side');
});
test('a jump up a steep hill lands on the hill: nobody ends up inside it and falls through the island', () => {
  const s = game(2), b = s.birds[0], I = isle(), r = makeRng('hills'); while (s.phase !== 'play') s.step([]); let tried = 0;
  for (let n = 0; n < 20000 && tried < 40; n++) {
    const x = r.range(-800, 800), z = r.range(-800, 800), h = I.height(x, z); if (h < 2) continue; const gx = I.height(x + 1, z) - h, gz = I.height(x, z + 1) - h, m = Math.hypot(gx, gz); if (m < 0.9) continue; tried++;
    b.fly = null; s.spawnAt(b, x, z, 0, h); b.vx = (gx / m) * 11; b.vz = (gz / m) * 11; for (let i = 0; i < 90; i++) { s.move(b, gx / m, gz / m, { jump: i === 1 }, 1 / 60); assert.ok(b.y > I.land(b.x, b.z) - 0.3, `${x | 0} ${z | 0}: ${(I.land(b.x, b.z) - b.y).toFixed(1)} m inside the hill`); }
  }
  assert.ok(tried >= 20, `only ${tried} steep places`);
});
