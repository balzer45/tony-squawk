// The shapes gear is made of. Each part is [colour, geometry, glows?].
import * as THREE from 'three';

const INK = { black: '#17151f', carbon: '#262433', chrome: '#dfe6f2', gold: '#ffc61a', red: '#ff2f3f', orange: '#ff7a14', teal: '#12d6c0', blue: '#2f8dff', lime: '#a6ff2e', pink: '#ff4fb0', cream: '#fff3d1', violet: '#8b3dff', web: '#ff9d76', brass: '#d99a2b', copper: '#e0703a', mint: '#7ff5c0', sky: '#8fd8ff', brown: '#8a4b22', plum: '#5b2a7d', green: '#3fae3a', white: '#ffffff' };
/** Smoothness of curves while parts are being built: 1 up close, less for rivals and busy split screens. */
let fine = 1; export const setFine = (k) => { fine = k; }; const seg = (n, least = 5) => Math.max(least, Math.round(n * fine)), tubeSides = () => (fine < 1 ? 4 : 6);
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), ball = (r, n = 12) => new THREE.SphereGeometry(r, seg(n), Math.ceil(seg(n) * 0.7)), rod = (r0, r1, h, n = 10) => new THREE.CylinderGeometry(r1, r0, h, seg(n)), hoop = (r, t, n = 18) => new THREE.TorusGeometry(r, t, tubeSides(), seg(n, 9)).rotateX(Math.PI / 2);
const at = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z), size = (g, x, y, z) => g.scale(x, y, z);
/** A coil round the y axis from y0 to y1. */
function coil(r, wire, turns, y0, y1) {
  class Helix extends THREE.Curve { getPoint(t, v = new THREE.Vector3()) { const a = t * turns * Math.PI * 2; return v.set(Math.cos(a) * r, y0 + (y1 - y0) * t, Math.sin(a) * r); } }
  return new THREE.TubeGeometry(new Helix(), turns * seg(12, 7), wire, fine < 1 ? 3 : 5);
}
/** Flat outline in x (width) and z (length, + is forward), h thick. */
function plate(points, h) { const s = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, z))); return new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }).rotateX(Math.PI / 2); }
const web = (w, l, toes = 3) => { const p = [[-0.05, -0.1]]; for (let i = 0; i < toes; i++) { const a = (i / (toes - 1)) * 2 - 1; p.push([a * w, l * (1 - 0.22 * Math.abs(a))]); if (i < toes - 1) { const b = a + 1 / (toes - 1); p.push([b * w * 0.85, l * 0.74]); } } p.push([0.05, -0.1]); return p; };
const both = (f) => [-1, 1].flatMap(f), range = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0.5)).flat(1);
const ring = (r, t, n = 20) => new THREE.TorusGeometry(r, t, tubeSides(), seg(n, 10)), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, seg(n, 4));     // ring faces +z
const face = (points, h) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: h, bevelEnabled: false });   // outline in xy, h thick along z
const side = (points, h) => face(points, h).translate(0, 0, -h / 2).rotateY(-Math.PI / 2);                                       // outline in z (first number) and y, h thick along x
const pipe = (pts, r, n = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), seg(n, 3), r, fine < 1 ? 4 : 7);
const heart = (k, h) => face(Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return [k * Math.sin(a) ** 3, k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; }), h);
const cog = (r, teeth, h) => face(Array.from({ length: teeth * 4 }, (_, i) => { const a = (i / (teeth * 4)) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.78; return [Math.cos(a) * q, Math.sin(a) * q]; }), h).rotateY(Math.PI / 2);   // faces +x
const gem = (r, h) => new THREE.OctahedronGeometry(1, 0).scale(r, h, r), polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
const RAINBOW = ['red', 'orange', 'gold', 'lime', 'teal', 'blue', 'violet', 'pink'];

const straps = (c = 'black') => [-0.24, 0.06].map((z) => [c, at(size(new THREE.TorusGeometry(0.45, 0.025, 5, 28), 1, 1.02, 1), 0, 0.01, z)]);
/** Propeller blades fan out in the xy plane and face backwards. */
const blade = (r, w, a, twist = 0.5) => at(size(ball(0.5, 8), w, r, 0.02), 0, r * 0.55).rotateY(0).applyMatrix4(new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeRotationY(twist)));
const blades = (n, r, w, cols, glow = 0, twist) => range(n, (i) => [[cols[i % cols.length], blade(r, w, (i / n) * Math.PI * 2, twist), glow]]);
const quill = (c, l, w, up, spread, glow = 0, eye) => { const m = new THREE.Matrix4().makeRotationZ(spread).multiply(new THREE.Matrix4().makeRotationX(up)), put = (g) => g.applyMatrix4(m).translate(0, 0.1, -0.72); return [[c, put(at(size(ball(0.5, 7), w, 0.03, l), 0, 0, -l / 2)), glow], ...(eye ? [[eye, put(at(ball(w * 0.55, 8), 0, 0, -l)), 1]] : [])]; };
const fan = (n, arc, f) => range(n, (i, t) => f(i, (t - 0.5) * arc));
const ridge = (n, f) => range(n, (i, t) => f(i, -0.18 + t * 0.52, 1 - 0.35 * Math.abs(t - 0.4)));
const round = (n, r, f) => range(n, (i) => { const a = (i / n) * Math.PI * 2 + 0.2, [x, y] = polar(r, a); return f(i, (g) => g.rotateZ(a).translate(x, y, 0.2)); }), sash = (c, r, w, z = 0.2, glow = 0) => [c, at(size(ring(r, w, 32), 1, 1.02, 1.6), 0, 0, z), glow];
export { INK, seg, box, ball, rod, hoop, at, size, coil, plate, web, both, range, ring, cone, face, side, pipe, heart, cog, gem, polar, RAINBOW, straps, blade, blades, quill, fan, ridge, round, sash };
