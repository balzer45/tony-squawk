// Beak Ops: every map is fair to both sides, can be walked from end to end, and looks like nowhere else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { boxAt, route } from '../src/party/arena.js';
import { MAPS, MAP_IDS } from '../src/party/opsMaps.js';
import { BIOMES, STYLES } from '../src/core/data.js';

const birds = (n) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, skill: 0.6 })), make = (map, mode = 'tdm') => new PartySim('ops', birds(MAPS[map].most ?? 12), { seed: 'MAP', extra: { mode, map } });
test('there are plenty of maps, each with a look of its own', () => {
  assert.ok(MAP_IDS.length >= 12); assert.equal(new Set(MAP_IDS.map((m) => MAPS[m].name)).size, MAP_IDS.length); assert.equal(new Set(MAP_IDS.map((m) => MAPS[m].blurb)).size, MAP_IDS.length); assert.ok(new Set(MAP_IDS.map((m) => MAPS[m].style)).size >= 7); for (const m of MAP_IDS) { assert.ok(BIOMES[MAPS[m].biome], m); assert.ok(STYLES[MAPS[m].style], m); }
});
for (const map of MAP_IDS) test(`${MAPS[map].name}: fair, open and safe to start on`, () => {
  const s = make(map); if (map !== 'shoebox') assert.ok(s.hx * 2 >= 56 && s.hz * 2 >= 60, 'a good size');
  // Turn it half way round and every solid thing has a twin.
  for (const b of s.boxes) { if (b.kind === 'train') continue; assert.ok(s.boxes.some((o) => Math.hypot(o.x + b.x, o.z + b.z) < 0.02 && Math.abs(o.h - b.h) < 0.02 && Math.abs(o.hx - b.hx) < 0.02), `${b.kind} at ${b.x.toFixed(1)}, ${b.z.toFixed(1)} has no twin`); }
  for (const b of s.birds) assert.ok(!boxAt(s, b.x, b.y + 1, b.z, 0.4), `${b.name} starts inside something`); const a = s.birds.find((b) => !b.team), o = s.birds.find((b) => b.team); if (map !== 'shoebox') assert.ok(Math.hypot(a.x - o.x, a.z - o.z) > 30);
  let lost = 0; for (const n of s.nodes) { const w = route(s, a, n); if (!w) lost++; } assert.ok(lost <= 4, `${lost} places cannot be reached`);
});
test('birds really take every perch, and fight over the hot nest, on every map', () => {
  for (const map of MAP_IDS) {
    const quiet = (s) => { s.step([]); s.birds.forEach((b) => { b.events.length = 0; }); s.marks.length = 0; }; let s = make(map, 'dom'); const taken = new Set(); for (let i = 0; i < 60 * 150 && taken.size < 3; i++) { quiet(s); s.spots.forEach((q, k) => { if (q.owner >= 0) taken.add(k); }); } assert.equal(taken.size, 3, `${map}: only perches ${[...taken]} were ever taken`);
    s = make(map, 'hill'); let held = 0; for (let i = 0; i < 60 * 45; i++) { quiet(s); if (s.spots[0].owner >= 0) held++; } assert.ok(held > 60 * 4, `${map}: the hot nest was held for ${(held / 60).toFixed(1)} s`); for (const q of s.hills) assert.ok(Math.abs(q.x) < s.hx && Math.abs(q.z) < s.hz);
    s = make(map, 'egg'); for (const q of s.spots) assert.ok(!boxAt(s, q.hx, q.hy + 0.05, q.hz, 0.3), `${map}: an egg is inside something`); s = make(map, 'bomb'); for (let i = 0; i < 260; i++) quiet(s); for (const q of s.spots) assert.ok(!boxAt(s, q.x, (q.y ?? 0) + 0.05, q.z, 0.3), `${map}: a bomb site is inside something`);
  }
});
