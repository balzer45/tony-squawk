// A big town draws only what can be seen: near pieces as they are, far ones with fewer sides, specks not at all.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { Bricks, covers, thinBird, thinOut } from '../src/hangout/bricks.js';
import { seeTo } from '../src/render/gear.js';

const shown = (thin) => thin.flatMap((t) => [t.m, t.far]).filter((m) => m?.visible), cam = (x) => { const c = new THREE.PerspectiveCamera(56, 1.78, 0.1, 2000); c.position.set(x, 3, 0); return c; };
test('a thinned set loses specks far away and nothing close by, and comes back', () => {
  const scene = new THREE.Scene(), thin = [], B = new Bricks(scene, { size: 180, thin }); for (let i = 0; i < 700; i++) B.put('ball', i < 10 ? '#ff0000' : '#00ff00', (i % 26) * 4, 1, Math.floor(i / 26) * 4, i % 7 ? 0.05 : 3); B.done();
  const count = (x, part) => { thinOut(thin, cam(x), part); return shown(thin).reduce((t, m) => t + m.count, 0); }, tris = (x) => { thinOut(thin, cam(x)); return shown(thin).reduce((t, m) => t + (m.count * m.geometry.index.count) / 3, 0); };
  assert.equal(count(50), 700, 'everything near is drawn'); assert.equal(count(600), 100, 'far away only the big ones'); assert.equal(count(50), 700); assert.ok(tris(600) < tris(50) / 5);
  assert.ok(count(200, 0.5) <= count(200, 1), 'a quarter of the screen needs no more than a whole one');
  for (const t of thin) assert.equal([t.m, t.far].filter((m) => m?.visible).length <= 1, true, 'never both');
});
test('sorting by size keeps every piece with its own color and place', () => {
  const scene = new THREE.Scene(), B = new Bricks(scene, { thin: [] }), want = new Map(); for (let i = 0; i < 40; i++) { const c = new THREE.Color().setHSL(i / 40, 1, 0.5); B.put('box', c, i, 0, 0, 1 + ((i * 7) % 11)); want.set(i, [c.r, 1 + ((i * 7) % 11)]); } B.done();
  const M = new THREE.Matrix4(); let n = 0; for (const m of B.meshes) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); const [r, s] = want.get(Math.round(M.elements[12])); assert.ok(Math.abs(m.instanceColor.array[i * 3] - r) < 1e-5); assert.ok(Math.abs(M.elements[0] - s) < 1e-5); n++; } assert.equal(n, 40);
});
test('a bird far off leaves out its smallest parts, and has them all again close by', () => {
  const root = new THREE.Group(), big = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2)), dot = new THREE.Mesh(new THREE.SphereGeometry(0.03)); root.add(big, dot); const bird = { root }, seen = () => [big, dot].map((m) => m.layers.mask !== 0);
  thinBird(bird, 5, cam(0)); assert.deepEqual(seen(), [true, true]); thinBird(bird, 50, cam(0)); assert.deepEqual(seen(), [true, false]); thinBird(bird, 5, cam(0)); assert.deepEqual(seen(), [true, true]);
});
test('what is between a camera and its bird is seen through, walls never', () => {
  const scene = new THREE.Scene(), B = new Bricks(scene, { see: true }); B.put('ball', '#00ff00', -4, 1, 0, 2).put('box', '#ff0000', 0, 1, 0, 2).put('tube', '#ffffff', 4, 1, 0, 3, 2, 3, { wall: true }).put('ball', '#ffff00', 8, 1, 0, 1, 1, 1, { glow: 1 }); B.through = true; B.put('box', '#00aa00', 12, 1, 0, 1); B.through = false; B.put('box', '#00aa00', 16, 1, 0, 1); B.done();
  const open = (m) => ({ 'see-through/1.9': 1, 'see-through/1.3': 2 })[m.material.customProgramCacheKey()] ?? 0, M = new THREE.Matrix4(), at = new Map(); for (const m of B.meshes) for (let i = 0; i < m.count; i++) { m.getMatrixAt(i, M); at.set(Math.round(M.elements[12]), open(m)); }
  assert.deepEqual([-4, 0, 4, 8, 12, 16].map((k) => at.get(k)), [1, 2, 0, 0, 1, 2], 'crowns get a wide hole, crates a narrow one, walls and lights none');
  const m = B.meshes.find(open), s = { uniforms: {}, vertexShader: '#include <common>\n#include <begin_vertex>\n#include <project_vertex>', fragmentShader: '#include <common>\n#include <clipping_planes_fragment>' }; m.material.onBeforeCompile(s, {}); assert.match(s.fragmentShader, /uUp\) > -1\.7 .*discard/);
  for (const x of [10, -30]) { const c = cam(x); c.lookAt(x, 3, -10); c.updateMatrixWorld(); seeTo(c, x, 3, -9); assert.ok(s.uniforms.uSee.value.distanceTo(new THREE.Vector3(0, 0, -9)) < 1e-6, 'each view looks toward its own bird'); }
  assert.ok(!new Bricks(new THREE.Scene()).put('ball', '#fff', 0, 0, 0).done().meshes.some(open), 'only where asked for');
});
test('somebody right between a camera and its bird is known, and nobody else', () => {
  const c = { x: 0, y: 4, z: 0 }, v = { x: 0, y: 0, z: 9 }; assert.ok(covers(c, v, { x: 0.3, y: 0, z: 4 }, 4.6));
  for (const [x, z, why] of [[2, 4, 'beside the line'], [0, 8.5, 'next to the bird'], [0, 12, 'behind the bird'], [0, -3, 'behind the camera']]) assert.ok(!covers(c, v, { x, y: 0, z }, 4.6), why);
  assert.ok(!covers({ ...c, y: 12 }, v, { x: 0, y: 0, z: 2 }, 4.6), 'the camera looks over their head'); assert.ok(!covers(v, v, v, 4.6));
});
