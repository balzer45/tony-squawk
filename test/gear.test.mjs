import test from 'node:test';
import assert from 'node:assert/strict';
import { UPGRADES, COSMETICS } from '../src/core/data.js';
import { partsOf, jointsFor, STATS, TIERS, VIEWS } from '../src/render/gear.js';
import { FlamingoModel } from '../src/render/FlamingoModel.js';
import { DANCES } from '../src/render/dances.js';
import { shoeParts, eyewearMesh } from '../src/render/wardrobe.js';
import * as THREE from 'three';
const still = { x: 0, y: 0, z: 0, psi: 0, speed: 0, fwd: 0, stride: 0, slope: 0, pitch: 0, steer: 0, throttle: 0, brake: 0, yawRate: 0, airTime: 0, grounded: true, boosting: false, drift: { mode: 'none', dir: 0, tier: 0 }, draft: { active: false }, boost: { tier: 0 } };
const print = (parts) => parts.map(([c, g, lit]) => { g.computeBoundingBox(); const b = g.boundingBox; return `${c}${lit ? '*' : ''}${[...b.min, ...b.max].map((x) => x.toFixed(3))}`; }).join('|');

test('all 250 upgrades change the bird, each in its own way', () => {
  const seen = new Set();
  for (const k of STATS) { assert.ok(VIEWS[k], `${k} has a garage view`); assert.ok(jointsFor(k).length, k); assert.ok(UPGRADES.upgrades[UPGRADES.pieces[k].group]);
    for (let t = 1; t <= TIERS; t++) { const p = jointsFor(k).flatMap((j) => partsOf(j, k, t)); assert.ok(p.length, `${k} ${t} shows nothing`); for (const [, g] of p) assert.ok(g.attributes.position.array.every(Number.isFinite)); const id = print(p); assert.ok(!seen.has(id), `${k} ${t} repeats a look`); seen.add(id); } }
  assert.equal(seen.size, 250);
});
test('every pair of shoes and glasses is its own shape; every trail and decal its own pattern', () => {
  const made = COSMETICS.items.shoes.filter((s) => s.kind); for (const s of made) assert.ok(shoeParts(s).length, s.id); assert.equal(new Set(made.map((s) => print(shoeParts(s)))).size, made.length);
  const eyes = COSMETICS.items.eyewear.filter((e) => e.color).map((e) => { const g = eyewearMesh(e).geometry; g.computeBoundingBox(); return `${g.attributes.position.count}/${[...g.boundingBox.min, ...g.boundingBox.max].map((x) => x.toFixed(3))}`; }); assert.equal(new Set(eyes).size, eyes.length);
  for (const k of ['trail', 'decal']) { const l = COSMETICS.items[k].map((x) => x.mode ?? 0); assert.deepEqual([...l].sort((a, b) => a - b), l.map((_, i) => i), k); }
});
test('dances never put the head through the floor or step off the podium', () => {
  const v = new THREE.Vector3();
  for (const { id } of COSMETICS.items.dance) { assert.ok(DANCES[id], id); const m = new FlamingoModel({ dance: id }); for (let i = 0; i < 400; i++) { m.pose(still, 1 / 30, i / 30, 'cheer'); m.root.updateMatrixWorld(true); m.head.getWorldPosition(v); assert.ok(v.y > 0.3 && v.y < 6, `${id} head at ${v.y}`); assert.ok(Math.hypot(v.x, v.z) < 2.4, `${id} reaches ${Math.hypot(v.x, v.z)}`); } }
});
