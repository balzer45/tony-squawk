// Nothing on the battle royale's island, or in a Beak Ops map, can be walked into. Birds are pushed against every wall, and everything that is painted is compared with what is solid.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { PartySim } from '../src/party/PartySim.js';
import { HEADROOM, around, boxAt, floor } from '../src/party/arena.js';
import { MAPS, raise } from '../src/party/opsMaps.js';
import { landmarks } from '../src/party/landmarks.js';
import { isle } from '../src/party/isle.js';
import { makeRng } from '../src/core/rng.js';

// A canvas that swallows every stroke: the shapes are what matters here, not the paint.
const ink = new Proxy(() => ink, { get: (_, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'width' ? 10 : ink), set: () => true }); globalThis.document = { createElement: () => ({ width: 1, height: 1, style: {}, getContext: () => ink }) };
const { scenery, hut } = await import('../src/party/opsScenery.js');

const I = isle(), who = (n) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i ? -1 : 0, mods: {}, look: {} }));
const match = (id, extra) => { const s = new PartySim(id, who(2), { seed: 'WALLS', skill: 0.6, extra }); for (let i = 0; i < 1200 && !(s.time > 1); i++) s.step([]); return s; };
/** Boxes this bird is standing in, if any. */
const stuck = (s, b) => around(s, b.x, b.z).filter((k) => k.kind !== 'train' && Math.abs(b.x - k.x) < k.hx - 0.05 && Math.abs(b.z - k.z) < k.hz - 0.05 && b.y < k.h - 0.75 && b.y + 2.4 > (k.y || -99));
const stand = (b, x, y, z) => Object.assign(b, { fly: null, out: false, x, z, y, vx: 0, vy: 0, vz: 0, grounded: true, dashT: 0, stun: 0, charge: 9, blown: false, wind: 1, held: { ...b.held, jump: false, dash: false } });
/** Run, dash and hop at every box from all sides, and jump under every roof. ground(k): height of the floor beside a box, or null to skip it. */
function shove(s, boxes, ground) {
  const b = s.birds[0], bad = []; let tries = 0, went = 0; for (const k of boxes) { const base = ground(k); if (base === null) continue; const hangs = (k.y || 0) > base + 1;
    if (hangs) { for (let i = 0; i < 9; i++) { const x = k.x + ((i % 3) - 1) * k.hx * 0.6, z = k.z + (Math.floor(i / 3) - 1) * k.hz * 0.6, y = floor(s, x, z, { y: base + 0.3 }); if (y > k.y - HEADROOM || boxAt(s, x, y + 0.72, z, 0.1)) continue; stand(b, x, y, z); tries++; for (let j = 0; j < 40; j++) { const ox = b.x, oz = b.z; s.move(b, 0, 0, { jump: j > 1 && j < 20 }, 1 / 60); if (Math.hypot(b.x - ox, b.z - oz) > 0.8) { bad.push(`thrown from under a ${k.kind} at ${k.x} ${k.z}`); break; } } } continue; }
    for (let a = 0; a < 12; a++) for (const how of ['run', 'dash', 'hop']) { const t = (a * Math.PI) / 6 + 0.13, x = k.x + Math.sin(t) * (k.hx + 1.6), z = k.z + Math.cos(t) * (k.hz + 1.6), y = floor(s, x, z, { y: base + 0.3 }); if (Math.abs(x) > s.hx - 0.8 || Math.abs(z) > s.hz - 0.8 || boxAt(s, x, y + 0.72, z, 0.8)) continue; stand(b, x, y, z); tries++; const d = Math.hypot(k.x - x, k.z - z), dx = (k.x - x) / d, dz = (k.z - z) / d;
      for (let i = 0; i < 40; i++) { const ox = b.x, oz = b.z; b.charge = 9; s.move(b, dx, dz, { run: true, dash: how === 'dash' && i % 14 === 2, jump: how === 'hop' && i % 30 > 1 && i % 30 < 8 }, 1 / 60); const m = Math.hypot(b.x - ox, b.z - oz); went += m; if (m > 1.2) { bad.push(`${how} at a ${k.kind} at ${k.x} ${k.z}: thrown ${m.toFixed(1)} m`); break; } if (stuck(s, b).length) { bad.push(`${how}: inside a ${k.kind} at ${k.x} ${k.z}`); break; } } } }
  assert.ok(tries > 50 && went / tries > 0.5, 'the birds really were pushed'); return bad;
}
/** Everything painted at body height that a bird's middle could reach. */
function loose(root, s, height, gap = 0.4) {
  root.updateMatrixWorld(true); const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), M = new THREE.Matrix4(), N = new THREE.Matrix4(), SIZE = new THREE.Box3(), at = new Map(), solid = (x, y, z) => around(s, x, z).some((k) => Math.abs(x - k.x) < k.hx + 0.7 && Math.abs(z - k.z) < k.hz + 0.7 && y < k.h + 0.5 && y > (k.y || -99) - 0.5) || s.zones?.some((q) => q.kind === 'wire' && Math.abs(x - q.x) < q.hx + 0.6 && Math.abs(z - q.z) < q.hz + 0.6);
  root.traverseVisible((o) => { const m = o.material, P = o.geometry?.attributes.position; if (!o.isMesh || !P || (m.transparent && m.opacity < 0.75) || m.blending === THREE.AdditiveBlending) return; o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox(); const ix = o.geometry.index, n = (ix ? ix.count : P.count) / 3;
    for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) { M.copy(o.matrixWorld); if (o.isInstancedMesh) { o.getMatrixAt(c, N); M.multiply(N); } if (o.geometry.boundingSphere.radius * M.getMaxScaleOnAxis() < 0.3) continue;   // flakes, sparks and fireflies
      SIZE.copy(o.geometry.boundingBox).applyMatrix4(M).getSize(A); if (A.x < 0.15 && A.z < 0.15) continue;   // the cord of a balloon
      for (let t = 0; t < n; t++) { [A, B, C].forEach((v, k) => v.fromBufferAttribute(P, ix ? ix.getX(t * 3 + k) : t * 3 + k).applyMatrix4(M)); if (Math.min(A.y, B.y, C.y) > height(A.x, A.z) + 8 || Math.max(A.y, B.y, C.y) < height(A.x, A.z) - 8) continue; const k = Math.min(200, Math.max(1, Math.ceil(Math.max(A.distanceTo(B), B.distanceTo(C), C.distanceTo(A)) / gap)));
        for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const u = i / k, w = j / k, q = 1 - u - w, x = A.x * q + B.x * u + C.x * w, y = A.y * q + B.y * u + C.y * w, z = A.z * q + B.z * u + C.z * w, h = y - height(x, z); if (h < 0.8 || h > 2.3 || solid(x, y, z)) continue; const key = `${Math.round(x / 4) * 4} ${Math.round(z / 4) * 4}`; at.set(key, (at.get(key) ?? 0) + 1); } } } });
  return [...at].filter(([, n]) => n > 3).map(([k, n]) => `${k} (${n})`);
}
const paintTown = (s, g) => { const kit = scenery(s, g, { land: { material: { dispose() {} } }, fx: { burst() {}, emit() {} }, humans: [], view: [] }); kit.update(0.016, 3.3); return g; };

test('royale: nobody gets into or through anything solid, and no roof throws anybody aside', () => { const s = match('royale', { flock: 1 }); let n = 0; assert.deepEqual(shove(s, I.boxes.filter((k) => k.kind !== 'wild' || n++ % 9 === 0), (k) => (k.at >= 0 ? I.places[k.at].g : I.land(k.x, k.z))).slice(0, 5), []); });
test('Beak Ops: the same on every map', () => { for (const map of Object.keys(MAPS)) { const s = match('ops', { map }); assert.equal(s.map, map); assert.deepEqual(shove(s, s.boxes.filter((k) => k.kind !== 'train'), () => 0).slice(0, 3), [], map); } });
for (const p of I.places) test(`royale: what you see in ${p.name}${p.map ? ` (${p.map})` : ''} is solid`, () => {
  const g = new THREE.Group(), W = p.local; g.position.set(p.x, p.g, p.z); if (p.town) paintTown({ map: p.map, hx: p.hx, hz: p.hz, boxes: W.boxes, zones: W.zones, pads: W.pads, rule: {}, nests: false, bare: true, marks: p.marks, train: { x: 999, dir: 1, warn: false }, birds: [], time: 0, rng: makeRng(p.name) }, g); else hut(g, W.boxes, p.id, {});
  assert.deepEqual(loose(g, { boxes: I.boxes, grid: I.grid, zones: I.zones }, I.land).slice(0, 12), []);
});
test('Beak Ops: what you see inside the walls is solid', () => { for (const map in MAPS) { const s = { map, rule: {}, train: { x: 999, dir: 1, warn: false }, birds: [], time: 0, rng: makeRng(map) }; raise(s, MAPS[map], makeRng(map), true); s.boxes = s.boxes.filter((b) => b.kind !== 'train'); const L = loose(paintTown(s, new THREE.Group()), s, (x, z) => (Math.abs(x) < s.hx - 0.8 && Math.abs(z) < s.hz - 0.8 ? 0 : 1e6)); assert.deepEqual(L.slice(0, 8), [], map); } });
test('the island has landmarks left round its towns, and the cathedral has walls you can touch', () => { const T = I.places.filter((p) => p.town), n = T.reduce((a, p) => a + p.marks.filter(Boolean).length, 0), all = T.reduce((a, p) => a + landmarks(p.map, p.hx, p.hz).length, 0); assert.ok(n > all * 0.7, `${n} of ${all}`); assert.ok(I.places.find((p) => p.map === 'cathedral').marks.filter(Boolean).length > 12); });
