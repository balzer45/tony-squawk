// A bird is some forty small meshes that share ten or so materials. For the locals of a town, all pieces of one material become one skinned mesh with every piece as a joint: the same picture in a quarter of the draws.
import * as THREE from 'three';
import { nodesIn } from './gear.js';

const INV = new THREE.Matrix4(), M = new THREE.Matrix4(), L = new THREE.Matrix3(), N = new THREE.Vector3(), BOX = new THREE.Vector3();
/** Joints that are the pieces themselves, wherever the bird's own pose has put them, seen from its root. A hidden piece shrinks to nothing. */
class Joints extends THREE.Skeleton {
  constructor(root, parts) { super(parts, parts.map(() => new THREE.Matrix4())); this.root = root; this.update(); }
  update() {
    if (!this.root) return; INV.copy(this.root.matrixWorld).invert();
    this.bones.forEach((o, i) => { let on = true; for (let q = o; q !== this.root; q = q.parent) if (!q.visible) { on = false; break; } if (on) M.multiplyMatrices(INV, o.matrixWorld).toArray(this.boneMatrices, i * 16); else this.boneMatrices.fill(0, i * 16, i * 16 + 16); });
    if (this.boneTexture) this.boneTexture.needsUpdate = true;
  }
}
/** How big a piece looks, as thinBird() in hangout/bricks.js measures it. */
export const sizeOf = (o) => { const g = o.geometry; g.boundingBox ?? g.computeBoundingBox(); const q = g.boundingBox.getSize(BOX).toArray(), e = o.matrixWorld.elements, s = [0, 1, 2].map((k) => Math.hypot(e[k * 4], e[k * 4 + 1], e[k * 4 + 2]) * q[k]).sort((a, b) => b - a); return Math.sqrt(s[0] * s[1]); };
/** Pieces as one geometry, in the order given. The positions stay as they were, because the feather patterns read them; the normals allow for pieces that are stretched. */
function joined(list) {
  const names = Object.keys(list[0].geometry.attributes), count = list.reduce((n, o) => n + o.geometry.attributes.position.count, 0), g = new THREE.BufferGeometry(), index = [], ends = [], si = new Uint16Array(count * 4), sw = new Float32Array(count * 4);
  for (const k of names) { const s = list[0].geometry.attributes[k].itemSize, a = new Float32Array(count * s); let at = 0; for (const o of list) { const b = o.geometry.attributes[k]; for (let i = 0; i < b.count; i++) for (let c = 0; c < s; c++) a[at++] = b.getComponent(i, c); } g.setAttribute(k, new THREE.BufferAttribute(a, s)); }
  const nor = g.attributes.normal; let v = 0;
  list.forEach((o, j) => {
    const n = o.geometry.attributes.position.count, ix = o.geometry.index; for (let i = 0, k = ix ? ix.count : n; i < k; i++) index.push(v + (ix ? ix.getX(i) : i)); ends.push(index.length);
    L.setFromMatrix4(o.matrixWorld); const fix = Math.abs(L.determinant()) > 1e-12 ? L.clone().invert().multiply(L.clone().invert().transpose()) : null;   // the joint then turns this into the true normal
    for (let i = v; i < v + n; i++) { si[i * 4] = j; sw[i * 4] = 1; if (fix) { N.fromBufferAttribute(nor, i).applyMatrix3(fix); N.multiplyScalar(1 / (N.clone().applyMatrix3(L).length() || 1)); nor.setXYZ(i, N.x, N.y, N.z); } } v += n;
  });
  g.setIndex(index); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); return { g, ends };
}
/** Fuses what one bird has more than one of. Call it once the bird has been posed. Returns the lots, whose drawRange may leave off the smallest pieces at the end; nothing where the node materials are not in use, whose GLSL twins do not know joints. */
export function fuse(root, force = false) {
  if (!force && !nodesIn()) return []; root.updateMatrixWorld(true); const lots = new Map();
  root.traverse((o) => { if (!o.isMesh || o.isInstancedMesh || o.isSkinnedMesh || o.layers.mask !== 1 || Array.isArray(o.material) || !o.geometry.attributes.normal || o.children.length) return; const key = [o.material.uuid, o.castShadow, o.receiveShadow, o.renderOrder, Object.keys(o.geometry.attributes).sort()].join(); (lots.get(key) ?? lots.set(key, []).get(key)).push(o); });
  const out = [], e = root.matrixWorld.elements, scale = Math.hypot(e[0], e[1], e[2]) || 1, reach = new THREE.Box3().setFromObject(root).getBoundingSphere(new THREE.Sphere()); INV.copy(root.matrixWorld).invert(); reach.center.applyMatrix4(INV); reach.radius = reach.center.length() + (reach.radius * 1.2) / scale; reach.center.set(0, 0, 0);   // room for a somersault with the neck out
  for (const list of lots.values()) {
    if (list.length < 2) continue; const sizes = new Map(list.map((o) => [o, sizeOf(o)])); list.sort((a, b) => sizes.get(b) - sizes.get(a)); const o = list[0], { g, ends } = joined(list), m = new THREE.SkinnedMesh(g, o.material);
    m.bindMode = 'detached'; m.bind(new Joints(root, list), new THREE.Matrix4()); m.boundingSphere = reach.clone(); m.castShadow = o.castShadow; m.receiveShadow = o.receiveShadow; m.renderOrder = o.renderOrder; for (const q of list) q.layers.mask = 0; out.push({ m, ends, sizes: list.map((q) => sizes.get(q)), list });
  }
  for (const { m } of out) { root.add(m); m.updateMatrixWorld(); } return out;
}
