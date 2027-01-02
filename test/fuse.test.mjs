// The birds of a town are drawn in few pieces: everything of one material is one skinned mesh, and looks exactly as its parts did.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { fuse } from '../src/render/fuse.js';
import { thinBird } from '../src/hangout/bricks.js';
import { disposeScene } from '../src/render/World.js';

const bird = () => {
  const root = new THREE.Group(), neck = new THREE.Group(), red = new THREE.MeshStandardMaterial(), blue = new THREE.MeshStandardMaterial(), S = new THREE.SphereGeometry(1, 8, 6), C = new THREE.CylinderGeometry(1, 1, 1, 8); root.position.set(300, 1, -80); root.rotation.y = 0.7; neck.position.y = 2; neck.scale.set(1, 1.3, 0.8); root.add(neck);
  const add = (g, m, p, s, y) => { const x = new THREE.Mesh(g, m); x.scale.set(...s); x.position.y = y; x.rotation.z = y; p.add(x); return x; };
  return { root, neck, bits: [add(S, red, neck, [0.05, 0.05, 0.05], 1), add(C, red, root, [0.4, 1.2, 0.3], 1), add(S, red, root, [0.6, 0.4, 0.9], 0.5)], odd: add(S, blue, root, [1, 1, 1], 0) };
};
const A = new THREE.Vector3(), B = new THREE.Vector3(), N = new THREE.Matrix3();
function alike({ root, neck }, lots) {
  root.updateMatrixWorld(true); for (const { m, list } of lots) { m.skeleton.update(); const P = m.geometry.attributes.position, Q = m.geometry.attributes.normal; let v = 0; list.forEach((o) => { const p = o.geometry.attributes.position, n = o.geometry.attributes.normal; N.getNormalMatrix(o.matrixWorld); const J = new THREE.Matrix4().fromArray(m.skeleton.boneMatrices, list.indexOf(o) * 16).premultiply(root.matrixWorld);
    for (let i = 0; i < p.count; i++, v++) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(P, v); assert.ok(A.equals(B), 'the feather patterns read the raw positions'); A.applyMatrix4(o.matrixWorld); B.applyMatrix4(J); assert.ok(A.distanceTo(B) < 1e-3); A.fromBufferAttribute(n, i).applyMatrix3(N).normalize(); B.fromBufferAttribute(Q, v).transformDirection(J); assert.ok(A.dot(B) > 0.999, 'lit the same'); } }); }
}
test('pieces of one material become one mesh that follows the pose', () => {
  const b = bird(), lots = fuse(b.root, true); assert.equal(lots.length, 1, 'a piece alone stays as it is'); assert.equal(lots[0].list.length, 3); assert.equal(b.odd.layers.mask, 1); for (const o of b.bits) assert.equal(o.layers.mask, 0, 'never drawn twice');
  alike(b, lots); b.neck.rotation.x = 1.1; b.root.position.x = 420; b.bits[1].position.set(0.3, 2, 0.1); alike(b, lots);
  b.neck.visible = false; b.root.updateMatrixWorld(true); lots[0].m.skeleton.update(); const i = lots[0].list.indexOf(b.bits[0]); assert.ok(lots[0].m.skeleton.boneMatrices.slice(i * 16, i * 16 + 16).every((v) => v === 0), 'what the bird hides stays hidden');
});
test('far away the smallest pieces are left off the end', () => {
  const b = bird(), lots = (b.lots = fuse(b.root, true)), cam = new THREE.PerspectiveCamera(56, 1.78, 0.1, 2000), n = () => lots[0].m.geometry.drawRange.count, all = lots[0].m.geometry.index.count;
  thinBird(b, 2, cam); assert.equal(n(), all); thinBird(b, 50, cam); assert.ok(n() < all && n() > 0 && lots[0].m.visible); thinBird(b, 5000, cam); assert.equal(lots[0].m.visible, false); thinBird(b, 2, cam); assert.ok(lots[0].m.visible); assert.equal(n(), all);
});
test('without node materials a bird is left as it is', () => { const b = bird(); assert.deepEqual(fuse(b.root), []); for (const o of b.bits) assert.equal(o.layers.mask, 1); });
test('a place that is left gives back the joints too', () => {
  const b = bird(), scene = new THREE.Scene(), lots = fuse(b.root, true); let gone = 0; scene.add(b.root); lots[0].m.skeleton.computeBoneTexture(); lots[0].m.skeleton.boneTexture.addEventListener('dispose', () => { gone++; }); disposeScene(scene); assert.equal(gone, 1);
});
