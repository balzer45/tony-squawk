// The bodies of the cars: shared by all, small enough for a full field, and exactly where the old ones were.
import test from 'node:test'; import assert from 'node:assert/strict'; import * as THREE from 'three';
const fake = () => new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 10 }) : k === 'createImageData' || k === 'getImageData' ? (a, b, c, d) => ({ data: new Uint8ClampedArray((c ?? a) * (d ?? b) * 4), width: c ?? a, height: d ?? b }) : /Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : o[k] ?? (() => {})), set: (o, k, v) => { o[k] = v; return true; } });
globalThis.document ??= { createElement: () => { const c = { width: 0, height: 0, style: {}, getContext: () => fake() }; return c; } };
const { Fleet, numberSheet, shapesOf, wheelGeo, wheelMats, wheelSpots } = await import('../src/motor/carModel.js');
const look = (i) => ({ no: i, a: '#e02a32', b: '#ffffff', art: i % 5, by: 'Team Squawk' }), tris = (g) => (g.index ? g.index.count : g.attributes.position.count) / 3;
for (const [kind, n] of [['grand', 22], ['stock', 40]]) test(`${kind}: one set of shapes for every car, drawn a field at a time`, () => {
  const scene = new THREE.Scene(), cars = Array.from({ length: n }, (_, i) => look(i)), F = new Fleet(kind, cars, numberSheet(cars), scene), G = new Fleet(kind, [look(1)], numberSheet([look(1)]), new THREE.Scene()), L = []; scene.traverse((o) => { if (o.isInstancedMesh) L.push(o); });
  assert.ok(L.length >= 3 && L.length <= 4, 'paint, carbon, numbers, and glass for the stock car'); assert.ok(L.every((m) => m.count === n)); assert.equal(F.cars.length, n); assert.equal(shapesOf(kind), shapesOf(kind)); assert.equal(wheelGeo(kind), wheelGeo(kind));
  for (const k in shapesOf(kind)) if (shapesOf(kind)[k]) { const a = shapesOf(kind)[k].attributes.position; assert.ok(L.some((m) => m.geometry.attributes.position === a), `${k} is shared, not copied`); }
  assert.ok(L.filter((m) => m.castShadow).length === 1, 'only the painted body casts'); for (const m of L) for (const q of [m.material].flat()) { assert.notEqual(q.type, 'MeshPhysicalMaterial'); } assert.equal(G.cars.length, 1);
  const all = Object.values(shapesOf(kind)).filter((g) => g?.attributes).reduce((s, g) => s + tris(g), 0) + tris(wheelGeo(kind)) * 4; assert.ok(all < 13000, `${all} triangles`);
});
test('wheels are where the physics has them, round, matte, and share one picture', () => {
  for (const kind of ['grand', 'stock']) { const [r, m] = wheelMats(kind); assert.equal(r, wheelMats(kind)[0]); assert.equal(m, wheelMats(kind)[1]); assert.equal(r.roughness, 0.88); assert.equal(r.metalness, 0); assert.equal(r.color.getHexString(), '1c1c1e'); assert.equal(wheelSpots(kind).length, 4); }
  assert.equal(wheelMats('grand')[0], wheelMats('stock')[0]);
});
test('the middle beam of the halo can be left out of one picture, and is back for the next', () => {
  const car = look(7), scene = new THREE.Scene(), F = new Fleet('grand', [car, car], numberSheet([car, car]), scene), c = F.cars[0], M = new THREE.Matrix4(), size = (i) => { F.post.getMatrixAt(i, M); return Math.abs(M.determinant()); };
  for (const o of F.cars) o.place(); assert.ok(size(0) > 0.9); c.post.visible = false; assert.equal(size(0), 0); assert.ok(size(1) > 0.9, 'only on that car'); c.place(); assert.equal(size(0), 0, 'it stays away while the car moves'); c.post.visible = true; assert.ok(size(0) > 0.9); c.place(false); assert.equal(size(0), 0);
  F.black.getMatrixAt(0, M); assert.equal(new Fleet('stock', [car], numberSheet([car]), new THREE.Scene()).cars[0].post, null);
});
