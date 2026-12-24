// Building out of simple shapes in great numbers: every box, tube and ball of a big place goes into a few instanced meshes, one set for each stretch of ground, so what is out of sight costs nothing.
import * as THREE from 'three';
import { paint } from '../party/setkit.js';

const GEO = {
  box: () => new THREE.BoxGeometry(1, 1, 1), tube: () => new THREE.CylinderGeometry(1, 1, 1, 16), cone: () => new THREE.ConeGeometry(1, 1, 14), pyr: () => new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), ball: () => new THREE.SphereGeometry(1, 14, 10), dome: () => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), rock: () => new THREE.IcosahedronGeometry(1, 0), gem: () => new THREE.OctahedronGeometry(1, 0), ring: () => new THREE.TorusGeometry(1, 0.08, 6, 28), taper: () => new THREE.CylinderGeometry(0.62, 1, 1, 14), wedge: () => new THREE.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4),
};
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
export class Bricks {
  constructor(scene, { size = 90, shade = true } = {}) { Object.assign(this, { scene, size, shade, bins: new Map(), meshes: [] }); }
  /** One shape, centered at x, y, z. glow: bright whatever the light does. */
  put(shape, color, x, y, z, sx = 1, sy = sx, sz = sx, { rx = 0, ry = 0, rz = 0, glow = 0 } = {}) {
    const key = `${shape}/${glow ? 1 : 0}/${Math.floor(x / this.size)}/${Math.floor(z / this.size)}`; let B = this.bins.get(key); if (!B) this.bins.set(key, (B = { shape, glow: !!glow, m: [], c: [] }));
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)); B.m.push(...M.elements); C.set(color); if (glow) C.multiplyScalar(glow); B.c.push(C.r, C.g, C.b); return this;
  }
  done() {
    const geo = {}, mat = [paint('#ffffff'), new THREE.MeshBasicMaterial({ color: '#ffffff' })], flat = paint('#ffffff', { flatShading: true });
    for (const B of this.bins.values()) { const n = B.c.length / 3, g = (geo[B.shape] ??= GEO[B.shape]()), m = new THREE.InstancedMesh(g, B.glow ? mat[1] : ['rock', 'gem', 'pyr'].includes(B.shape) ? flat : mat[0], n); m.instanceMatrix.array.set(B.m); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(B.c), 3); m.castShadow = this.shade && !B.glow; m.receiveShadow = !B.glow; m.computeBoundingSphere(); this.scene.add(m); this.meshes.push(m); }
    this.bins.clear(); return this;
  }
}
