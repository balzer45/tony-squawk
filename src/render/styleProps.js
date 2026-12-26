// Roadside scenery that belongs to an art style rather than to a map. World.js mixes it with the map's own.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { propMaterial } from './psychedelia.js';

const TAU = Math.PI * 2, PI = Math.PI, V2 = (x, y) => new THREE.Vector2(x, y);
export const std = (color, glow = 0) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, emissive: color, emissiveIntensity: glow });
export const join = (list) => mergeGeometries(list.map((g) => { const q = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k); return q; }));
export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), cyl = (r0, r1, h, x = 0, y = 0, z = 0, n = 12) => new THREE.CylinderGeometry(r1, r0, h, n).translate(x, y + h / 2, z), ball = (r, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) => new THREE.SphereGeometry(r, 18, 12).scale(sx, sy, sz).translate(x, y, z);
export const lathe = (pts, n = 18) => new THREE.LatheGeometry(pts.map(([x, y]) => V2(x, y)), n), card = (pts, d = 0.25) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => V2(x, y))), { depth: d, bevelEnabled: false }).translate(0, 0, -d / 2);
export const limb = (a, b, r0, r1 = r0, n = 7) => { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), h = d.length(); return new THREE.CylinderGeometry(r1, r0, h, n).translate(0, h / 2, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate(...a); };
export const curve = (pts, r, n = 24, m = 8) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), n, r, m), around = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));

export const STYLE_PROPS = {
  // ---- pop-up book: everything is card, slotted together
  pinwheel: () => ({ gap: 27, parts: [[cyl(0.3, 0.22, 10), std(0xfff3e0), 0], [join(around(8, (a) => card([[0, 0], [4, 0.2], [2.7, 2.4]], 0.18).rotateX(0.35).rotateZ(a))), propMaterial(0.2, 0.28, 0.3), 10.4], [ball(0.8), std(0xffd166, 0.3), 10.4]] }),
  // ---- arcade cabinet: nothing smaller than a block
  // ---- woodblock: gardens
  bonsai: () => ({ gap: 28, parts: [[join([curve([[0, 0, 0], [1.2, 3, 0.4], [-0.6, 6, -0.3], [1.6, 9.4, 0]], 0.6), limb([0.6, 4, 0.2], [4.8, 6.2, 0.8], 0.36, 0.2), limb([-0.5, 6, -0.3], [-4.4, 7.6, -0.8], 0.32, 0.18)]), std(0x4b2f22), 0], [join([[5, 6.8, 0.9, 3], [-4.8, 8.2, -0.8, 2.9], [1.6, 10.6, 0, 3.7], [0.4, 12.4, 0.2, 2.3]].map(([x, y, z, r]) => ball(r, x, y, z, 1, 0.34, 0.85))), propMaterial(0.8, 0.55, 0.12), 0]] }),
  pagoda: () => ({ gap: 40, rare: 0.35, parts: [[join([0, 1, 2, 3, 4].map((k) => box(9 - k * 1.3, 4, 9 - k * 1.3, 0, 2 + k * 6))), std(0xc8452c), 0], [join([0, 1, 2, 3, 4].map((k) => { const w = 9.4 - k * 1.3; return lathe([[w, 0.7], [w * 0.92, 0], [w * 0.6, 1.1], [w * 0.42, 2.4], [0.1, 2.6]], 4).rotateY(PI / 4).translate(0, 3.8 + k * 6, 0); })), propMaterial(0.05, 0.5, 0.12), 0], [lathe([[0.5, 0], [0.9, 1], [0.3, 1.4], [0.8, 2.4], [0.2, 3], [0.1, 7]], 8), std(0xe8b23a, 0.2), 29.8]] }),
  // ---- oils: a summer in the south
  sunflower: () => ({ gap: 27, parts: [[join([curve([[0, 0, 0], [0.3, 4, 0], [0, 8, 0.1], [0, 10, 0.9]], 0.3, 16, 6), ball(1.6, 1.4, 4.6, 0, 1, 0.16, 0.6), ball(1.6, -1.4, 6, 0, 1, 0.16, 0.6)]), std(0x3f7f3a), 0], [join(around(18, (a, i) => ball(1.6, 0, 3, 0, 0.42, 1, 0.12).rotateX(i % 2 ? 0.14 : 0).rotateZ(a)).map((g) => g.rotateX(0.25).translate(0, 10.6, 1.2))), std(0xf6b81f, 0.3), 0], [ball(1.9, 0, 0, 0, 1, 1, 0.4).rotateX(0.25).translate(0, 10.6, 1.4), std(0x4a2413), 0]] }),
  // ---- mirror ball: sound system included
  // ---- reef
  fancoral: () => { const out = [], grow = (x, y, a, l, r, n) => { const X = x + Math.sin(a) * l, Y = y + Math.cos(a) * l; out.push(limb([x, y, 0], [X, Y, 0], r, r * 0.7, 6), ball(r * 0.75, X, Y, 0)); if (n) for (const k of [-0.42, 0.08, 0.5]) grow(X, Y, a + k * (n % 2 ? 1 : -1), l * 0.74, r * 0.66, n - 1); }; grow(0, 0, 0.05, 3.6, 0.75, 3); return { gap: 28, parts: [[join(out), propMaterial(0.0, 0.12, 0.3), 0]] }; },
  anemone: () => ({ gap: 27, parts: [[lathe([[3, 0], [2.4, 1.4], [2.6, 3], [0.1, 3.5]], 18), propMaterial(0.75, 0.4, 0.2), 0], [join([[8, 0.9, 5.4], [13, 2, 4.6]].flatMap(([n, r, h]) => around(n, (a) => { const c = Math.cos(a), s = Math.sin(a); return curve([[c * r, 2.8, s * r], [c * r * 1.6, 2.8 + h * 0.5, s * r * 1.6], [c * r * 1.45 + s * 0.6, 2.8 + h, s * r * 1.45 - c * 0.6]], 0.26, 8, 6); }))), propMaterial(0.3, 0.2, 0.6), 0]] }),
  // ---- blueprint: solids, tools and a crane
  crane: () => { const out = [], pole = (a, b, r = 0.22) => out.push(limb(a, b, r, r, 5)); for (let k = 0; k < 8; k++) for (const [x, z] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const y = k * 4; pole([x * 1.4, y, z * 1.4], [x * 1.4, y + 4, z * 1.4]); pole([x * 1.4, y, z * 1.4], [-z * 1.4, y + 4, x * 1.4], 0.12); } for (let k = -2; k < 7; k++) { const x = k * 3.4; pole([x, 32, 0], [x + 3.4, 32, 0]); pole([x, 34.4, 0], [x + 3.4, 34.4, 0]); pole([x, 32, 0], [x + 3.4, 34.4, 0], 0.12); } out.push(box(3, 3, 3, -5.4, 31), box(0.12, 12, 0.12, 18, 26), box(3, 2, 3, 18, 19)); return { gap: 38, rare: 0.4, parts: [[join(out), propMaterial(0.1, 0.1, 0.5), 0]] }; },
  // ---- woolly
  yarnball: () => ({ gap: 28, parts: [[ball(4, 0, 3.8, 0), propMaterial(0.05, 0.5, 0.12), 0], [join([limb([-3.4, 1, 1], [4.6, 11.5, -2], 0.3), limb([3.6, 1, 1], [-4.4, 12, -1], 0.3), ball(0.75, 4.6, 11.5, -2), ball(0.75, -4.4, 12, -1)]), std(0xe9c79a), 0]] }),
};
