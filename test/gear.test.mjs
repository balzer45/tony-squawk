import test from 'node:test';
import assert from 'node:assert/strict';
import { COSMETICS } from '../src/core/data.js';
import { FlamingoModel } from '../src/render/FlamingoModel.js';
import { DANCES } from '../src/render/dances.js';
import { shoeParts, eyewearMesh } from '../src/render/wardrobe.js';
import * as THREE from 'three';
const still = { x: 0, y: 0, z: 0, psi: 0, speed: 0, fwd: 0, stride: 0, slope: 0, pitch: 0, steer: 0, throttle: 0, brake: 0, yawRate: 0, airTime: 0, grounded: true, boosting: false, drift: { mode: 'none', dir: 0, tier: 0 }, draft: { active: false }, boost: { tier: 0 } };
const print = (parts) => parts.map(([c, g, lit]) => { g.computeBoundingBox(); const b = g.boundingBox; return `${c}${lit ? '*' : ''}${[...b.min, ...b.max].map((x) => x.toFixed(3))}`; }).join('|');

test('upgrades bolt nothing on: the same parts at the first level and at the last, only fitter, and nothing for a rival to hide behind', () => {
  const full = (n) => ({ engine: n, grip: n, aero: n, boost: n, balance: n }), look = (n) => { const m = new FlamingoModel({ palette: 'pink', gear: full(n) }); m.pose(still, 1 / 30, 0); m.root.updateMatrixWorld(true); let c = 0; m.root.traverse((o) => { if (o.isMesh) c++; assert.ok(o.matrixWorld.elements.every(Number.isFinite)); }); return { m, c, b: new THREE.Box3().setFromObject(m.root).getSize(new THREE.Vector3()) }; };
  const a = look(5), z = look(50), o = look(0); assert.equal(a.c, z.c); assert.ok(z.c - o.c <= 10); assert.ok(z.m.muscle > a.m.muscle && a.m.muscle > 1); for (const k of ['x', 'y', 'z']) assert.ok(z.b[k] < o.b[k] * 1.12, `${k} ${z.b[k]} ${o.b[k]}`);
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
