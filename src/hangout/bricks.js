// Building out of simple shapes in great numbers: every box, tube and ball of a big place goes into a few instanced meshes, one set for each stretch of ground, so what is out of sight costs nothing.
import * as THREE from 'three';
import { paint } from '../party/setkit.js';

/** A flat outline made solid: 1 deep, standing up, facing +z. */
const cut = (pts, deep = 1) => { const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); return new THREE.ExtrudeGeometry(s, { depth: deep, bevelEnabled: false, curveSegments: 6 }).translate(0, 0, -deep / 2); };
const round = (n, f) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2, r = f(i, a); return [Math.sin(a) * r, Math.cos(a) * r]; });
export const GEO = {
  hex: () => new THREE.CylinderGeometry(1, 1, 1, 6), oct: () => new THREE.CylinderGeometry(1, 1, 1, 8), tri: () => new THREE.CylinderGeometry(1, 1, 1, 3), sack: () => new THREE.CapsuleGeometry(0.5, 1, 2, 7), pill: () => new THREE.CapsuleGeometry(0.5, 1, 5, 12), donut: () => new THREE.TorusGeometry(1, 0.34, 10, 24), hoop: () => new THREE.TorusGeometry(1, 0.03, 5, 40), arch: () => new THREE.TorusGeometry(1, 0.12, 8, 22, Math.PI), hub: () => new THREE.CylinderGeometry(1, 0.55, 1, 14), spike: () => new THREE.ConeGeometry(1, 1, 5), hut: () => new THREE.CylinderGeometry(1, 1, 1, 20, 1, false, -Math.PI / 2, Math.PI).rotateX(-Math.PI / 2),
  roof: () => cut([[-0.5, 0], [0.5, 0], [0, 1]]), star: () => cut(round(10, (i) => (i % 2 ? 0.45 : 1))), burst: () => cut(round(24, (i) => (i % 2 ? 0.72 : 1))), gear: () => cut(round(40, (i) => (i % 4 < 2 ? 1 : 0.8))), leaf: () => cut(round(20, (i, a) => 0.36 + 0.64 * Math.abs(Math.cos(a)) ** 1.6)), heart: () => cut(round(28, (i, a) => 0.62 + 0.38 * Math.abs(Math.sin(a)) - 0.3 * Math.max(0, Math.cos(a)) ** 6 + 0.42 * Math.max(0, -Math.cos(a)) ** 7)), moon: () => cut([...Array.from({ length: 13 }, (_, i) => { const a = -0.4 + (i / 12) * 3.94; return [-Math.sin(a), Math.cos(a)]; }), ...Array.from({ length: 13 }, (_, i) => { const a = 3.3 - (i / 12) * 3.46; return [0.35 - Math.sin(a) * 0.8, Math.cos(a) * 0.82]; })]), bloom: () => cut(round(40, (i, a) => 0.72 + 0.28 * Math.cos(a * 5))), sail: () => cut([[0, 0], [1, 0], [0, 1]]), step: () => cut([[-0.5, 0], [0.5, 0], [0.5, 1], [0.17, 1], [0.17, 0.66], [-0.17, 0.66], [-0.17, 0.33], [-0.5, 0.33]]), fan: () => cut([[0, 0], ...Array.from({ length: 13 }, (_, i) => [Math.cos((i / 12) * Math.PI), Math.sin((i / 12) * Math.PI)])]),
  coil: () => new THREE.TubeGeometry(new (class extends THREE.Curve { getPoint(u, v = new THREE.Vector3()) { return v.set(Math.cos(u * 25), u - 0.5, Math.sin(u * 25)); } })(), 60, 0.12, 5), vase: () => new THREE.LatheGeometry([[0, -0.5], [0.55, -0.5], [0.95, -0.15], [0.7, 0.2], [0.42, 0.34], [0.6, 0.5], [0, 0.5]].map(([a, b]) => new THREE.Vector2(a, b)), 16), bell: () => new THREE.LatheGeometry([[0, 0.5], [0.3, 0.48], [0.45, 0.25], [0.55, -0.15], [0.95, -0.45], [1, -0.5], [0, -0.42]].map(([a, b]) => new THREE.Vector2(a, b)).reverse(), 18), cap: () => new THREE.LatheGeometry([[0, 0], [0.7, 0.04], [1, 0.12], [0.94, 0.4], [0.7, 0.72], [0.35, 0.94], [0, 1]].map(([a, b]) => new THREE.Vector2(a, b)), 18),
  box: () => new THREE.BoxGeometry(1, 1, 1), tube: () => new THREE.CylinderGeometry(1, 1, 1, 16), cone: () => new THREE.ConeGeometry(1, 1, 14), pyr: () => new THREE.ConeGeometry(Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4), ball: () => new THREE.SphereGeometry(1, 14, 10), dome: () => new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), rock: () => new THREE.IcosahedronGeometry(1, 0), gem: () => new THREE.OctahedronGeometry(1, 0), ring: () => new THREE.TorusGeometry(1, 0.08, 6, 28), taper: () => new THREE.CylinderGeometry(0.62, 1, 1, 14), wedge: () => new THREE.CylinderGeometry(0.001, Math.SQRT1_2, 1, 4).rotateY(Math.PI / 4),
};
/** The round ones with fewer sides, for a great many small things that you race past. */
const PLAIN = {
  ball: () => new THREE.SphereGeometry(1, 9, 6), tube: () => new THREE.CylinderGeometry(1, 1, 1, 8), cone: () => new THREE.ConeGeometry(1, 1, 9), dome: () => new THREE.SphereGeometry(1, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), pill: () => new THREE.CapsuleGeometry(0.5, 1, 3, 8), taper: () => new THREE.CylinderGeometry(0.62, 1, 1, 9),
  donut: () => new THREE.TorusGeometry(1, 0.34, 6, 13), hoop: () => new THREE.TorusGeometry(1, 0.03, 4, 20), ring: () => new THREE.TorusGeometry(1, 0.08, 4, 16), arch: () => new THREE.TorusGeometry(1, 0.12, 5, 11, Math.PI),
};
const FLAT = ['box', 'roof', 'step', 'wedge', 'sail'];   // straight sides
const SHARP = ['rock', 'gem', 'pyr', 'hex', 'oct', 'tri', 'spike'];
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), E = new THREE.Euler(), C = new THREE.Color();
export class Bricks {
  constructor(scene, { size = 90, shade = true, finish = {}, plain = false, real = null } = {}) { Object.assign(this, { scene, size, shade, finish, plain, real, frame: null, bins: new Map(), meshes: [] }); }
  /** One shape, centered at x, y, z. glow: bright whatever the light does. */
  put(shape, color, x, y, z, sx = 1, sy = sx, sz = sx, { rx = 0, ry = 0, rz = 0, glow = 0, order = 'XYZ', k = 0 } = {}) {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, order)), S.set(sx, sy, sz)); if (this.frame) { M.premultiply(this.frame); x = M.elements[12]; z = M.elements[14]; }
    const key = `${shape}/${glow ? 1 : 0}/${Math.floor(x / this.size)}/${Math.floor(z / this.size)}`; let B = this.bins.get(key); if (!B) this.bins.set(key, (B = { shape, glow: !!glow, m: [], c: [], k: [] }));
    B.m.push(...M.elements); C.set(color); if (glow) C.multiplyScalar(glow); B.c.push(C.r, C.g, C.b); if (this.real) B.k.push(k); return this;
  }
  done() {
    const geo = {}, R = this.real, mat = [R ? R.flat : paint('#ffffff', this.finish), new THREE.MeshBasicMaterial({ color: '#ffffff' })], flat = R ? R.sharp : paint('#ffffff', { ...this.finish, flatShading: true });   // real: { flat, round, sharp, own, geo }, surfaces that ask each copy what it is made of
    for (const B of this.bins.values()) { const n = B.c.length / 3, g = (geo[B.shape] ??= (R?.geo[B.shape] || (this.plain && PLAIN[B.shape]) || GEO[B.shape])()); let G = g; if (R && !B.glow) { G = new THREE.BufferGeometry(); G.index = g.index; for (const a in g.attributes) G.setAttribute(a, g.attributes[a]); G.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(B.k), 1)); } const m = new THREE.InstancedMesh(G, B.glow ? mat[1] : R?.own[B.shape] ?? (SHARP.includes(B.shape) ? flat : R && !FLAT.includes(B.shape) ? R.round : mat[0]), n); m.name = B.shape; m.instanceMatrix.array.set(B.m); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(B.c), 3); m.castShadow = this.shade && !B.glow; m.receiveShadow = !B.glow; m.computeBoundingSphere(); this.scene.add(m); this.meshes.push(m); }
    this.bins.clear(); return this;
  }
}
