// Building out of simple shapes in great numbers: every box, tube and ball of a big place goes into a few instanced meshes, one set for each stretch of ground, so what is out of sight costs nothing.
import * as THREE from 'three';
import { paint } from '../party/setkit.js';
import { seeThrough } from '../render/gear.js';
import { sizeOf } from '../render/fuse.js';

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
/** Puts the biggest pieces of a bin first, so that the small ones can be left off at the end. How big: the middle way between a piece's two longest sides, as a long thin line is still seen. */
function bySize(B) {
  GEO_SIZE[B.shape] ??= (() => { const g = GEO[B.shape](); g.computeBoundingBox(); return g.boundingBox.getSize(new THREE.Vector3()).toArray(); })(); const q = GEO_SIZE[B.shape], n = B.c.length / 3, big = Array.from({ length: n }, (_, i) => { const e = B.m, o = i * 16, L = [0, 1, 2].map((k) => Math.hypot(e[o + k * 4], e[o + k * 4 + 1], e[o + k * 4 + 2]) * q[k]).sort((a, b) => b - a); return Math.sqrt(L[0] * L[1]); });
  const at = big.map((_, i) => i).sort((a, b) => big[b] - big[a]), pick = (A, w) => at.flatMap((i) => A.slice(i * w, i * w + w)); B.m = pick(B.m, 16); B.c = pick(B.c, 3); if (B.k.length) B.k = pick(B.k, 1); B.big = at.map((i) => big[i]);
}
const SIDES = {}, sides = (k) => (SIDES[k] ??= (() => { const g = GEO[k](); return (g.index ?? g.attributes.position).count / 3; })());
const GEO_SIZE = {}, SPECK = 2 / 1080, SOFT = 44 / 1080, NEAR = 5, SMALL = NEAR * SOFT;   // of the height of a whole screen: smaller than the first is not drawn, smaller than the second gets fewer sides
/** One bin of a big place, drawn with no more than can be seen from where the camera is. */
class Thin {
  constructor(m, B, plain) { this.m = m; this.big = B.big; this.round = m; this.far = null; if (plain) { const kind = m.geometry.attributes.aKind; if (kind) { const g = new THREE.BufferGeometry(); g.index = plain.index; for (const a in plain.attributes) g.setAttribute(a, plain.attributes[a]); g.setAttribute('aKind', kind); plain = g; } const f = (this.far = new THREE.InstancedMesh(plain, m.material, 0)); f.name = m.name; f.instanceMatrix = m.instanceMatrix; f.instanceColor = m.instanceColor; f.castShadow = m.castShadow; f.receiveShadow = m.receiveShadow; f.boundingSphere = m.boundingSphere; f.visible = false; m.parent.add(f); } }
  /** k: how big one metre looks from one metre away, as a part of the height of the screen. */
  see(at, k) {
    const s = this.m.boundingSphere, d = Math.max(0, Math.hypot(s.center.x - at.x, s.center.y - at.y, s.center.z - at.z) - s.radius), least = (d * SPECK) / k, L = this.big; let a = 0, b = L.length; while (a < b) { const c = (a + b) >> 1; if (L[c] >= least) a = c + 1; else b = c; }
    const soft = this.far && L[0] * k < Math.max(d, NEAR) * SOFT, on = soft ? this.far : this.m, off = soft ? this.m : this.far; on.count = a; on.visible = a > 0; if (off) off.visible = false;
  }
}
/** Before one camera looks: what is too small or too far for it is left out. part: how much of the height of the screen its picture has. */
export function thinOut(list, cam, part = 1) { const k = part / (2 * Math.tan((cam.fov * Math.PI) / 360)); for (const t of list) t.see(cam.position, k); }
const CROWN = ['ball', 'cone', 'pyr', 'dome', 'leaf', 'spike', 'wedge', 'tube', 'taper'];   // what treetops and parasols are made of
const CRUMB = 3 / 1080;
/** The same for a bird of many parts, d away: eyelids, toes and buttons smaller than a speck are left out. They go to a layer that no camera looks at, so what hides and shows them for other reasons is not disturbed. */
export function thinBird(bird, d, cam, part = 1) {
  const L = (bird.parts ??= partsOf(bird.root)), least = (d * CRUMB * 2 * Math.tan((cam.fov * Math.PI) / 360)) / part; if (bird.least === least) return; bird.least = least; for (const [m, size] of L) m.layers.mask = size < least ? 0 : 1;
  for (const { m, ends, sizes } of bird.lots ?? []) { let n = sizes.length; while (n && sizes[n - 1] < least) n--; m.visible = n > 0; m.geometry.setDrawRange(0, n ? ends[n - 1] : 0); }
}
/** Whether somebody at q, this tall, stands right between a camera and its bird v and covers it. */
export function covers(c, v, q, tall) { const x = v.x - c.x, z = v.z - c.z, n = x * x + z * z, t = n ? ((q.x - c.x) * x + (q.z - c.z) * z) / n : 0; return t > 0 && t < 0.8 && Math.hypot(q.x - c.x - x * t, q.z - c.z - z * t) < 0.9 && c.y + (v.y + 2.5 - c.y) * t < (q.y ?? 0) + tall; }
const partsOf = (root) => { root.updateMatrixWorld(true); const L = []; root.traverse((o) => { if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && o.layers.mask === 1) L.push([o, sizeOf(o)]); }); return L; };
export class Bricks {
  constructor(scene, { size = 90, shade = true, finish = {}, plain = false, real = null, thin = null, see = false, peep = false } = {}) { Object.assign(this, { scene, size, shade, finish, plain, real, thin, see, peep, through: false, frame: null, bins: new Map(), meshes: [] }); }
  /** One shape, centered at x, y, z. glow: bright whatever the light does. wall: no camera ever looks through it. With see, crowns and parasols are seen through (1), and with through set, whatever is put; anything else with see or peep gets a narrow hole (2). */
  put(shape, color, x, y, z, sx = 1, sy = sx, sz = sx, { rx = 0, ry = 0, rz = 0, glow = 0, order = 'XYZ', k = 0, wall = false } = {}) {
    M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, order)), S.set(sx, sy, sz)); if (this.frame) { M.premultiply(this.frame); x = M.elements[12]; z = M.elements[14]; }
    const see = glow || wall ? 0 : this.through || (this.see && CROWN.includes(shape)) ? 1 : this.see || this.peep ? 2 : 0, key = `${shape}/${glow ? 1 : see * 2}/${Math.floor(x / this.size)}/${Math.floor(z / this.size)}`; let B = this.bins.get(key); if (!B) this.bins.set(key, (B = { shape, glow: !!glow, see, m: [], c: [], k: [] }));
    B.m.push(...M.elements); C.set(color); if (glow) C.multiplyScalar(glow); B.c.push(C.r, C.g, C.b); if (this.real) B.k.push(k); return this;
  }
  /** A shape there are few of gets bigger stretches of ground, so that it is not drawn in a hundred little lots. */
  gather() {
    const all = {}; for (const [key, B] of this.bins) { const [shape, g] = key.split('/'); (all[`${shape}/${g}`] ??= []).push([key, B]); }
    for (const [kind, L] of Object.entries(all)) { const n = L.reduce((t, [, B]) => t + B.c.length / 3, 0), cost = n * sides(kind.split('/')[0]), step = n < 600 && cost < 4e4 ? 1e4 : n < 4000 && cost < 25e4 ? 2 : 1; if (step < 2) continue; for (const [key, B] of L) { const [, , x, z] = key.split('/'), k = `${kind}/${Math.floor((+x + (step > 9 ? 5e3 : 0)) / step)}/${Math.floor((+z + (step > 9 ? 5e3 : 0)) / step)}/far`, T = this.bins.get(k); this.bins.delete(key); if (!T) this.bins.set(k, B); else for (const q of ['m', 'c', 'k']) T[q] = T[q].concat(B[q]); } }
  }
  /** Small round things get a lot of their own, drawn with fewer sides even close by, and do not wait for the big ones beside them. */
  apart(key, B) {
    const i = B.big.findIndex((v) => v < SMALL), n = B.big.length - i; if (i < 1 || n < 60) return; this.bins.set(`${key}/small`, { shape: B.shape, glow: B.glow, see: B.see, m: B.m.splice(i * 16), c: B.c.splice(i * 3), k: B.k.splice(i), big: B.big.splice(i) });
  }
  done() {
    const geo = {}, far = {}, R = this.real, mat = [R ? R.flat : paint('#ffffff', this.finish), new THREE.MeshBasicMaterial({ color: '#ffffff' })], flat = R ? R.sharp : paint('#ffffff', { ...this.finish, flatShading: true });   // real: { flat, round, sharp, own, geo }, surfaces that ask each copy what it is made of
    const clear = [...this.bins.values()].some((B) => B.see) && [[1.9, 1.7], [1.3, 0.5]].map((w) => [seeThrough(this.finish, ...w), seeThrough({ ...this.finish, flatShading: true }, ...w)]);
    if (this.thin) { this.gather(); for (const [key, B] of [...this.bins]) { bySize(B); if (PLAIN[B.shape]) this.apart(key, B); } }
    for (const B of this.bins.values()) { const n = B.c.length / 3, g = (geo[B.shape] ??= (R?.geo[B.shape] || (this.plain && PLAIN[B.shape]) || GEO[B.shape])()); let G = g; if (R && !B.glow) { G = new THREE.BufferGeometry(); G.index = g.index; for (const a in g.attributes) G.setAttribute(a, g.attributes[a]); G.setAttribute('aKind', new THREE.InstancedBufferAttribute(new Float32Array(B.k), 1)); } const m = new THREE.InstancedMesh(G, B.glow ? mat[1] : B.see ? clear[B.see - 1][SHARP.includes(B.shape) ? 1 : 0] : R?.own[B.shape] ?? (SHARP.includes(B.shape) ? flat : R && !FLAT.includes(B.shape) ? R.round : mat[0]), n); m.name = B.shape; m.instanceMatrix.array.set(B.m); m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(B.c), 3); m.castShadow = this.shade && !B.glow; m.receiveShadow = !B.glow; m.computeBoundingSphere(); this.scene.add(m); this.meshes.push(m); if (this.thin) this.thin.push(new Thin(m, B, PLAIN[B.shape] && !(R && !B.glow && R.geo[B.shape]) && (far[B.shape] ??= PLAIN[B.shape]()))); }
    this.bins.clear(); return this;
  }
}
