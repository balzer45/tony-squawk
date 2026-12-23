// What each garage upgrade looks like. One entry per part, one look per tier, bolted onto the bird's joints.
// Everything on a joint is merged into one vertex-coloured mesh, so a bird with all 25 parts still draws in a few calls.
import * as THREE from 'three';
import { UPGRADES } from '../core/data.js';

const INK = { black: '#17151f', carbon: '#262433', chrome: '#dfe6f2', gold: '#ffc61a', red: '#ff2f3f', orange: '#ff7a14', teal: '#12d6c0', blue: '#2f8dff', lime: '#a6ff2e', pink: '#ff4fb0', cream: '#fff3d1', violet: '#8b3dff', web: '#ff9d76', brass: '#d99a2b', copper: '#e0703a', mint: '#7ff5c0', sky: '#8fd8ff', brown: '#8a4b22', plum: '#5b2a7d', green: '#3fae3a', white: '#ffffff' };
/** Smoothness of curves while parts are being built: 1 up close, less for rivals and busy split screens. */
let fine = 1; const seg = (n, least = 5) => Math.max(least, Math.round(n * fine)), tubeSides = () => (fine < 1 ? 4 : 6);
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

// Shin space: knee at the origin, +y runs 0.7 down to the ankle. Knee space is the same. Foot space: ankle at the origin, +z forward, +y up.
// Back and tail are in body space. Wing space: shoulder at the origin, feathers trail along -z.
// Each part is [colour, geometry, glows?].
const SHIN = [null,
  () => [['cream', at(rod(0.085, 0.085, 0.13), 0, 0.32)], ['red', at(rod(0.088, 0.088, 0.035), 0, 0.32)]],
  () => [['gold', at(rod(0.02, 0.02, 0.6), 0, 0.33, -0.09)], ['gold', at(rod(0.016, 0.016, 0.6), 0.055, 0.33, -0.06)], ['gold', at(rod(0.016, 0.016, 0.6), -0.055, 0.33, -0.06)], ['cream', at(rod(0.08, 0.08, 0.07), 0, 0.6)]],
  () => [['carbon', at(size(rod(0.075, 0.115, 0.52, 8), 1, 1, 0.9), 0, 0.33, 0.03)], ['lime', at(box(0.03, 0.42, 0.02), 0, 0.33, 0.135), 1], ['carbon', at(rod(0.09, 0.09, 0.06), 0, 0.63)]],
  () => [['carbon', at(rod(0.085, 0.10, 0.18), 0, 0.12)], ...[-1, 1].flatMap((s) => [['red', at(rod(0.05, 0.05, 0.3), s * 0.12, 0.2)], ['chrome', at(rod(0.026, 0.026, 0.34), s * 0.12, 0.48)]]), ['carbon', at(box(0.3, 0.06, 0.12), 0, 0.64)]],
  () => [['gold', at(size(rod(0.08, 0.14, 0.56, 8), 1, 1, 0.95), 0, 0.32, 0.02)], ...[-1, 1].map((s) => ['blue', at(plate([[0, 0.24], [0.13, 0.02], [0.04, 0.02], [0.1, -0.24], [-0.09, 0.05], [0, 0.05]], 0.03).rotateZ(Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1.15, 1), s * 0.13 + 0.015, 0.3), 1]), ['chrome', at(hoop(0.115, 0.025), 0, 0.6)], ['red', at(size(ball(0.12), 0.75, 1.5, 0.9), 0, 0.17, -0.1)]],
];
const KNEE = [null,
  () => [['cream', at(rod(0.1, 0.1, 0.08), 0, 0)], ['teal', at(hoop(0.1, 0.018), 0, 0.03)], ['cream', at(rod(0.07, 0.07, 0.1), 0, 0.64)]],
  () => [['orange', ball(0.15, 14)], ['cream', hoop(0.15, 0.022)], ['orange', at(ball(0.1), 0, 0.66)]],
  () => [['teal', coil(0.15, 0.024, 4, -0.17, 0.17)], ['black', at(rod(0.13, 0.13, 0.04), 0, -0.18)], ['black', at(rod(0.13, 0.13, 0.04), 0, 0.18)], ['gold', ball(0.095)]],
  () => [['gold', ball(0.13)], ['teal', coil(0.17, 0.026, 4, -0.19, 0.19)], ...[-1, 1].flatMap((s) => [['blue', at(rod(0.042, 0.042, 0.24), s * 0.14, 0.5, -0.03)], ['chrome', at(rod(0.022, 0.022, 0.22), s * 0.14, 0.66, -0.03)]]), ['black', at(hoop(0.15, 0.03), 0, 0.62)]],
  () => [['blue', size(ball(0.235, 18), 1, 0.92, 1), 1], ['teal', hoop(0.225, 0.03)], ['pink', size(hoop(0.2, 0.024), 1, 1, 1).rotateX(1.1)], ['blue', at(size(ball(0.17, 14), 1, 0.8, 1), 0, 0.62), 1], ['pink', at(hoop(0.165, 0.026), 0, 0.62)]],
];
const FOOT = [null,
  () => [['teal', at(plate([[-0.16, -0.16], [-0.2, 0.3], [0, 0.44], [0.2, 0.3], [0.16, -0.16]], 0.05), 0, -0.03)], ['gold', at(box(0.24, 0.03, 0.05).rotateY(0.6), 0.08, 0.1, 0.16)], ['gold', at(box(0.24, 0.03, 0.05).rotateY(-0.6), -0.08, 0.1, 0.16)]],
  () => [['red', at(plate([[-0.15, -0.18], [-0.2, 0.3], [0, 0.46], [0.2, 0.3], [0.15, -0.18]], 0.05), 0, 0.02)], ['cream', at(box(0.36, 0.06, 0.06), 0, 0.09, 0.14)], ...[[-0.13, -0.1], [0.13, -0.1], [-0.15, 0.12], [0.15, 0.12], [-0.12, 0.3], [0.12, 0.3], [0, 0.38]].map(([x, z]) => ['chrome', at(new THREE.ConeGeometry(0.035, 0.09, 6).rotateX(Math.PI), x, -0.065, z)])],
  () => [...[-1, 1].flatMap((s) => [['black', at(rod(0.17, 0.17, 0.13, 18).rotateZ(Math.PI / 2), s * 0.19, 0.08, 0.1)], ['gold', at(rod(0.09, 0.09, 0.15, 12).rotateZ(Math.PI / 2), s * 0.19, 0.08, 0.1)], ['red', at(new THREE.TorusGeometry(0.135, 0.012, 5, 20).rotateY(Math.PI / 2), s * 0.26, 0.08, 0.1)]]), ['black', at(box(0.3, 0.06, 0.5), 0, -0.03, 0.12)]],
  () => [['web', at(plate(web(0.42, 0.62, 4), 0.05), 0, 0.02, -0.02)], ...[-1, -0.33, 0.33, 1].flatMap((a) => [['orange', at(rod(0.035, 0.03, 0.6).rotateX(Math.PI / 2).rotateY(a * 0.6), a * 0.2, 0.03, 0.25)], ['black', at(new THREE.ConeGeometry(0.05, 0.16, 6).rotateX(Math.PI / 2).rotateY(a * 0.6), a * 0.4, 0.02, 0.62 - 0.14 * Math.abs(a))]]), ['black', at(box(0.26, 0.07, 0.3), 0, -0.03, 0)]],
  () => [['violet', at(size(rod(0.24, 0.22, 0.13, 18), 1, 1, 1.45), 0, -0.02, 0.13)], ['lime', at(size(rod(0.255, 0.255, 0.045, 18), 1, 1, 1.45), 0, -0.02, 0.13), 1], ...[-1, -0.5, 0, 0.5, 1].flatMap((a) => [['lime', at(size(ball(0.085), 1, 0.55, 1), a * 0.27, 0.05, 0.56 - 0.17 * a * a), 1], ['violet', at(rod(0.04, 0.04, 0.24).rotateX(Math.PI / 2).rotateY(a * 0.5), a * 0.2, 0.05, 0.42 - 0.1 * a * a)]])],
];
/** Quills trailing behind the wing: count, length, sweep and colours grow with the tier. */
const quills = (n, len, colors, glow) => Array.from({ length: n }, (_, i) => { const t = n > 1 ? i / (n - 1) : 0; return [colors[i % colors.length], at(size(ball(0.5, 8), 0.05, 0.17 - t * 0.04, len).rotateX(-0.42 + t * 0.5), 0.02, -0.02 - t * 0.2, -0.5 - len * 0.36), glow && i % 2 === 0 ? 1 : 0]; });
const WING = [null,
  () => quills(3, 0.55, ['cream', 'pink']),
  () => quills(4, 0.8, ['cream', 'orange', 'red']),
  () => [['violet', at(plate([[0, 0.3], [0.02, -0.95], [-0.42, -0.95], [-0.3, -0.35]], 0.04).rotateZ(Math.PI / 2), 0.03, 0.12)], ['gold', at(plate([[0, 0.3], [0.02, -0.98], [-0.08, -0.98], [-0.07, 0.1]], 0.055).rotateZ(Math.PI / 2), 0.037, 0.13)], ...quills(3, 0.6, ['pink', 'violet'])],
  () => [['chrome', at(plate([[0, 0.34], [0.02, -1.1], [-0.48, -1.1], [-0.34, -0.3]], 0.05).rotateZ(Math.PI / 2), 0.03, 0.14)], ['blue', at(plate([[-0.16, 0.05], [-0.14, -1.1], [-0.24, -1.1], [-0.24, -0.1]], 0.066).rotateZ(Math.PI / 2), 0.038, 0.14)], ['red', at(box(0.26, 0.5, 0.2), 0.02, -0.1, -1.02)], ['chrome', at(box(0.28, 0.06, 0.24), 0.02, 0.15, -1.02)]],
  () => [['gold', at(plate([[0, 0.38], [0.02, -1.15], [-0.42, -1.15], [-0.34, -0.3]], 0.05).rotateZ(Math.PI / 2), 0.03, 0.16)], ...['red', 'orange', 'gold', 'teal', 'blue', 'violet', 'pink'].map((c, i) => [c, at(size(ball(0.5, 8), 0.05, 0.075, 1.15 - 0.06 * i).rotateX(-0.2 + i * 0.05), 0.02, 0.14 - i * 0.085, -1.35 + i * 0.03), 1])],
];
/** Downforce needs a spoiler, so the top wing tiers put one over the tail. */
const TAIL = [null, null, null,
  () => [['violet', at(box(0.8, 0.04, 0.22), 0, 0.5, -0.72)], ...[-1, 1].map((s) => ['black', at(box(0.035, 0.34, 0.09), s * 0.2, 0.33, -0.68)])],
  () => [['chrome', at(box(1.05, 0.045, 0.26).rotateX(0.18), 0, 0.6, -0.76)], ...[-1, 1].flatMap((s) => [['black', at(box(0.035, 0.44, 0.1), s * 0.22, 0.38, -0.7)], ['red', at(box(0.035, 0.24, 0.34), s * 0.53, 0.58, -0.76)]])],
  () => [['gold', at(box(1.25, 0.045, 0.24).rotateX(0.2), 0, 0.7, -0.8)], ['pink', at(box(1.1, 0.035, 0.18).rotateX(0.2), 0, 0.53, -0.76), 1], ...[-1, 1].flatMap((s) => [['black', at(box(0.04, 0.52, 0.1), s * 0.24, 0.42, -0.74)], ['violet', at(box(0.04, 0.36, 0.42), s * 0.63, 0.62, -0.8)]])],
];
const tank = (color, x, r, l, cap = 'chrome', glow = 0) => [[color, at(rod(r, r, l, 14).rotateX(Math.PI / 2), x, 0.46, -0.12), glow], [color, at(ball(r, 14), x, 0.46, -0.12 + l / 2), glow], [cap, at(rod(r * 0.4, r * 0.5, 0.1).rotateX(Math.PI / 2), x, 0.46, 0.05 - 0.12 + l / 2 + r)]];
const straps = (c = 'black') => [-0.24, 0.06].map((z) => [c, at(size(new THREE.TorusGeometry(0.45, 0.025, 5, 28), 1, 1.02, 1), 0, 0.01, z)]);
const nozzles = (x, r) => [-1, 1].map((s) => ['carbon', at(rod(r * 1.35, r * 0.7, 0.2, 14).rotateX(Math.PI / 2), s * x, 0.46, -0.58)]);
const BACK = [null,
  () => [...tank('teal', 0, 0.12, 0.3), ...straps('cream')],
  () => [...tank('red', -0.15, 0.13, 0.36, 'lime'), ...tank('red', 0.15, 0.13, 0.36, 'lime'), ...straps()],
  () => [...tank('blue', 0, 0.2, 0.42, 'gold', 1), ...[[0.08, 0.6, -0.2], [-0.07, 0.63, -0.05], [0.02, 0.665, -0.13], [-0.11, 0.58, -0.28], [0.12, 0.57, 0.02]].map(([x, y, z], i) => ['cream', at(ball(0.035 + (i % 3) * 0.012, 8), x, y, z), 1]), ['gold', at(new THREE.TorusGeometry(0.205, 0.024, 6, 22), 0, 0.46, -0.3)], ['gold', at(new THREE.TorusGeometry(0.205, 0.024, 6, 22), 0, 0.46, 0.06)], ...straps()],
  () => [...tank('orange', -0.19, 0.16, 0.6, 'red'), ...tank('orange', 0.19, 0.16, 0.6, 'red'), ...nozzles(0.19, 0.16), ['chrome', at(box(0.2, 0.08, 0.4), 0, 0.46, -0.12)], ...straps()],
  () => [...tank('violet', -0.22, 0.18, 0.66, 'gold'), ...tank('violet', 0.22, 0.18, 0.66, 'gold'), ...nozzles(0.22, 0.18), ['pink', at(ball(0.19, 16), 0, 0.62, -0.1), 1], ['gold', at(size(new THREE.TorusGeometry(0.29, 0.022, 6, 28), 1, 1, 1).rotateX(1.25), 0, 0.62, -0.1)], ...[0, 1, 2, 3, 4, 5].map((i) => [i % 2 ? 'teal' : 'gold', at(ball(0.05, 8), Math.cos(i * 1.047) * 0.29, 0.62 + Math.sin(i * 1.047) * 0.09, -0.1 + Math.sin(i * 1.047) * 0.27), 1]), ...straps('gold')],
];

// ---- the twenty tuning parts
const both = (f) => [-1, 1].flatMap(f), range = (n, f) => Array.from({ length: n }, (_, i) => f(i, n > 1 ? i / (n - 1) : 0.5)).flat(1);
const ring = (r, t, n = 20) => new THREE.TorusGeometry(r, t, tubeSides(), seg(n, 10)), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, seg(n, 4));     // ring faces +z
const face = (points, h) => new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth: h, bevelEnabled: false });   // outline in xy, h thick along z
const side = (points, h) => face(points, h).translate(0, 0, -h / 2).rotateY(-Math.PI / 2);                                       // outline in z (first number) and y, h thick along x
const pipe = (pts, r, n = 10) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((q) => new THREE.Vector3(...q))), seg(n, 3), r, fine < 1 ? 4 : 7);
const heart = (k, h) => face(Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * Math.PI * 2; return [k * Math.sin(a) ** 3, k * (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 16]; }), h);
const cog = (r, teeth, h) => face(Array.from({ length: teeth * 4 }, (_, i) => { const a = (i / (teeth * 4)) * Math.PI * 2, q = i % 4 < 2 ? r : r * 0.78; return [Math.cos(a) * q, Math.sin(a) * q]; }), h).rotateY(Math.PI / 2);   // faces +x
const gem = (r, h) => new THREE.OctahedronGeometry(1, 0).scale(r, h, r), polar = (r, a) => [Math.cos(a) * r, Math.sin(a) * r];
const RAINBOW = ['red', 'orange', 'gold', 'lime', 'teal', 'blue', 'violet', 'pink'];

// Thigh space: hip at the origin, +y runs 0.68 down to the knee. The mesh is widened with the muscle.
const THIGH = [null,
  () => [['red', at(rod(0.1, 0.1, 0.09), 0, 0.42)], ['cream', at(rod(0.103, 0.103, 0.03), 0, 0.42)]],
  () => range(6, (i, t) => [[['pink', 'gold', 'teal'][i % 3], at(hoop(0.098, 0.024), 0, 0.28 + t * 0.26)]]),
  () => [['carbon', at(box(0.13, 0.3, 0.05), 0, 0.38, 0.085)], ['lime', at(box(0.03, 0.26, 0.02), 0, 0.38, 0.12), 1], ['black', at(hoop(0.098, 0.014), 0, 0.27)], ['black', at(hoop(0.098, 0.014), 0, 0.5)]],
  () => [...both((s) => [['red', at(rod(0.032, 0.032, 0.2), s * 0.11, 0.3)], ['chrome', at(rod(0.017, 0.017, 0.24), s * 0.11, 0.46)], ['gold', at(ball(0.036, 8), s * 0.11, 0.57)]]), ['carbon', at(rod(0.1, 0.1, 0.06), 0, 0.3)], ['carbon', at(rod(0.1, 0.1, 0.05), 0, 0.56)]],
  () => [['gold', at(rod(0.105, 0.098, 0.34, 12), 0, 0.4)], ['chrome', at(hoop(0.108, 0.014), 0, 0.24)], ['chrome', at(hoop(0.104, 0.014), 0, 0.57)], ...both((s) => [['blue', at(side([[0.02, 0.14], [0.07, 0.02], [0.02, 0.02], [0.05, -0.14], [-0.06, 0.03], [0, 0.03]], 0.02), s * 0.115, 0.4), 1]])],
];
const GEARS = [null,
  () => both((s) => [['brass', at(cog(0.12, 8, 0.04), s * 0.37 - 0.02, -0.26, -0.24)], ['black', at(ball(0.04, 8), s * 0.39, -0.26, -0.24)]]),
  () => both((s) => [['brass', at(cog(0.14, 9, 0.04), s * 0.38 - 0.02, -0.24, -0.3)], ['copper', at(cog(0.09, 7, 0.05), s * 0.38 - 0.025, -0.33, -0.12)], ['black', at(ball(0.045, 8), s * 0.4, -0.24, -0.3)]]),
  () => both((s) => [['carbon', at(rod(0.2, 0.2, 0.05, 18).rotateZ(Math.PI / 2), s * 0.37, -0.25, -0.26)], ...[[0.1, -0.2, -0.34, 'chrome'], [0.08, -0.33, -0.27, 'red'], [0.07, -0.22, -0.17, 'chrome']].map(([q, y, z, c]) => [c, at(cog(q, 8, 0.05), s * 0.41 - 0.025, y, z)])]),
  () => both((s) => [['gold', at(ring(0.21, 0.03, 24).rotateY(Math.PI / 2), s * 0.4, -0.25, -0.26)], ['blue', at(cog(0.08, 8, 0.06), s * 0.42 - 0.03, -0.25, -0.26)], ...range(4, (i) => { const [y, z] = polar(0.135, i * 1.571 + 0.4); return [['chrome', at(cog(0.062, 7, 0.05), s * 0.42 - 0.025, -0.25 + y, -0.26 + z)]]; })]),
  () => both((s) => [['gold', at(cog(0.27, 14, 0.05), s * 0.4 - 0.025, -0.24, -0.27)], ['cream', at(rod(0.17, 0.17, 0.07, 20).rotateZ(Math.PI / 2), s * 0.41, -0.24, -0.27), 1], ['violet', at(box(0.02, 0.14, 0.025), s * 0.455, -0.18, -0.27)], ['violet', at(box(0.02, 0.025, 0.1), s * 0.455, -0.24, -0.23)], ['red', at(ball(0.03, 8), s * 0.46, -0.24, -0.27), 1], ['copper', at(cog(0.1, 8, 0.05), s * 0.42 - 0.025, -0.36, -0.03)]]),
];
const HEART = [null,
  () => [['red', at(heart(0.11, 0.04), 0, 0.03, 0.69)]],
  () => [['red', at(heart(0.14, 0.05), 0, 0.03, 0.69)], ...both((s) => range(3, (i) => [['cream', at(size(ball(0.5, 8), 0.2 - i * 0.03, 0.05, 0.03).rotateZ(s * (0.5 - i * 0.35)), s * 0.2, 0.1 - i * 0.055, 0.7)]]))],
  () => [['carbon', at(rod(0.23, 0.23, 0.04, 24).rotateX(Math.PI / 2), 0, 0.02, 0.69)], ['gold', at(ring(0.23, 0.025, 24), 0, 0.02, 0.71)], ['red', at(heart(0.14, 0.05), 0, 0.03, 0.71), 1], ...range(5, (i) => { const [x, y] = polar(0.19, 0.4 + i * 0.585); return [['cream', at(box(0.02, 0.02, 0.02), x, 0.02 + y, 0.72)]]; })],
  () => [['chrome', at(heart(0.2, 0.08), 0, 0.02, 0.68)], ['red', at(heart(0.12, 0.05), 0, 0.02, 0.75), 1], ...both((s) => [0.1, -0.02].map((y) => ['chrome', pipe([[s * 0.12, y, 0.72], [s * 0.26, y + 0.05, 0.7], [s * 0.33, y - 0.02, 0.5]], 0.03)]))],
  () => [['red', at(heart(0.19, 0.1), 0, 0.02, 0.68), 1], ['cream', at(heart(0.09, 0.03), 0, 0.02, 0.78), 1], ...[0, 1.047, 2.094].flatMap((a, i) => [[['gold', 'teal', 'pink'][i], at(size(ring(0.3, 0.014, 30), 1, 0.36, 1).rotateZ(a), 0, 0.02, 0.76)], ['sky', at(ball(0.035, 8), Math.cos(a) * 0.3, 0.02 + Math.sin(a) * 0.3, 0.76), 1]])],
];
/** Propeller blades fan out in the xy plane and face backwards. */
const blade = (r, w, a, twist = 0.5) => at(size(ball(0.5, 8), w, r, 0.02), 0, r * 0.55).rotateY(0).applyMatrix4(new THREE.Matrix4().makeRotationZ(a).multiply(new THREE.Matrix4().makeRotationY(twist)));
const blades = (n, r, w, cols, glow = 0, twist) => range(n, (i) => [[cols[i % cols.length], blade(r, w, (i / n) * Math.PI * 2, twist), glow]]);
const ROTOR = [null,
  () => [...blades(4, 0.2, 0.13, ['red', 'gold', 'teal', 'blue']), ['cream', ball(0.035, 8)]],
  () => [...blades(6, 0.27, 0.13, ['cream', 'pink']), ['gold', ball(0.045, 8)]],
  () => [...blades(3, 0.3, 0.24, ['brass'], 0, 0.7), ['brass', size(ball(0.08, 10), 1, 1, 1.6)]],
  () => [...blades(10, 0.29, 0.08, ['carbon', 'chrome'], 0, 0.8), ['chrome', size(ring(0.32, 0.04, 28), 1, 1, 2)], ['red', at(cone(0.08, 0.16, 12).rotateX(-Math.PI / 2), 0, 0, -0.08)]],
  () => [...blades(8, 0.34, 0.12, ['violet', 'pink'], 1, 0.6), ['gold', ring(0.38, 0.03, 32)], ['teal', at(ring(0.31, 0.016, 30), 0, 0, -0.08), 1], ['cream', ball(0.085, 12), 1]],
];
const talons = (cols, l, r, n = 3, glow = 0, y = 0.02) => range(n, (i, t) => { const a = t * 2 - 1; return [[cols[i % cols.length], at(cone(r, l, 7).rotateX(Math.PI / 2 + 0.22).rotateY(a * 0.45), a * 0.2, y + 0.015, 0.5 - 0.1 * a * a + l * 0.42), glow]]; });
const CLAWS = [null,
  () => talons(['cream'], 0.12, 0.035),
  () => talons(['brass'], 0.19, 0.045),
  () => [...talons(['chrome'], 0.27, 0.045), ...both((s) => [['black', at(ball(0.05, 8), s * 0.2, 0.03, 0.41)]]), ['black', at(ball(0.05, 8), 0, 0.03, 0.5)]],
  () => [...talons(['black'], 0.33, 0.06), ...talons(['red'], 0.16, 0.03, 3, 0, 0.09)],
  () => [...talons(['teal', 'pink', 'teal'], 0.4, 0.058, 3, 1), ...talons(['gold'], 0.1, 0.075)],
];
const fin = (l, h) => [[0.02, 0], [-l * 0.35, h * 0.75], [-l, h], [-l * 0.8, h * 0.3], [-l * 0.95, 0]];
const HEELS = [null,
  () => [['teal', at(side(fin(0.18, 0.12), 0.05), 0, 0, -0.12)]],
  () => [['orange', at(side(fin(0.27, 0.22), 0.04), 0, 0, -0.12)], ['gold', at(side(fin(0.18, 0.13), 0.06), 0, 0, -0.12)]],
  () => [['chrome', at(side(fin(0.33, 0.3), 0.035), 0, -0.01, -0.12)], ['red', at(side([[-0.2, 0.2], [-0.33, 0.3], [-0.29, 0.14]], 0.05), 0, -0.01, -0.12)]],
  () => both((s) => [['violet', at(side(fin(0.36, 0.33), 0.035).rotateZ(-s * 0.3), s * 0.09, 0, -0.1)], ['gold', at(side(fin(0.2, 0.14), 0.05).rotateZ(-s * 0.3), s * 0.09, 0, -0.1)]]),
  () => [...both((s) => [['blue', at(side(fin(0.44, 0.4), 0.035).rotateZ(-s * 0.35), s * 0.1, 0, -0.1), 1]]), ['gold', at(size(ball(0.5, 10), 0.09, 0.09, 0.75), 0, 0.1, -0.42), 1], ['pink', at(ball(0.07, 10), 0, 0.1, -0.14), 1]],
];
// Mud flaps hang behind the ankle, in shin space.
const MUD = [null,
  () => [['black', at(box(0.17, 0.2, 0.025), 0, 0.55, -0.15)]],
  () => range(12, (i) => [[(i + Math.floor(i / 3)) % 2 ? 'cream' : 'black', at(box(0.075, 0.066, 0.025), (i % 3 - 1) * 0.075, 0.43 + Math.floor(i / 3) * 0.066, -0.16)]]),
  () => [['brown', at(box(0.26, 0.06, 0.03), 0, 0.4, -0.15)], ...range(7, (i, t) => [[['orange', 'gold', 'brown'][i % 3], at(box(0.03, 0.26 - 0.05 * Math.abs(t * 2 - 1), 0.02), (t * 2 - 1) * 0.11, 0.55, -0.16)]])],
  () => [['gold', at(size(new THREE.CylinderGeometry(0.2, 0.15, 0.28, 14, 1, true, Math.PI * 0.6, Math.PI * 0.8), 1, 1, 1), 0, 0.53, -0.03)], ['red', at(new THREE.TorusGeometry(0.17, 0.02, 6, 14, Math.PI * 0.8).rotateX(Math.PI / 2).rotateY(Math.PI * 0.1 + Math.PI), 0, 0.39, -0.03)]],
  () => [['teal', at(new THREE.CylinderGeometry(0.24, 0.13, 0.13, 20, 1, true), 0, 0.6), 1], ['chrome', at(hoop(0.24, 0.025, 24), 0, 0.66)], ['pink', at(hoop(0.18, 0.02, 24), 0, 0.57), 1]],
];
const SKIDS = [null,
  () => both((s) => [['brown', at(box(0.04, 0.05, 0.42), s * 0.27, 0, 0.12)]]),
  () => both((s) => [['brass', pipe([[s * 0.27, 0, -0.14], [s * 0.27, -0.01, 0.2], [s * 0.27, 0.02, 0.4], [s * 0.27, 0.13, 0.46]], 0.028)]]),
  () => both((s) => [['chrome', at(side([[-0.28, 0], [0.4, 0], [0.55, 0.16], [0.36, 0.07], [-0.2, 0.07]], 0.025), s * 0.29, -0.03, 0.06)], ['red', at(box(0.06, 0.05, 0.18), s * 0.27, 0.05, 0.1)]]),
  () => both((s) => [['chrome', at(size(ball(0.5, 10), 0.09, 0.09, 0.72), s * 0.38, 0.01, 0.12)], ...[-0.02, 0.24].map((z) => ['gold', pipe([[s * 0.12, 0.08, z], [s * 0.27, 0.13, z], [s * 0.38, 0.03, z]], 0.02, 6)])]),
  () => both((s) => [['pink', at(side([[-0.36, 0], [0.42, 0], [0.62, 0.05], [0.42, 0.045], [-0.36, 0.045]], 0.1), s * 0.4, -0.02, 0.06), 1], ['violet', at(side([[-0.1, 0], [0.12, 0], [0.06, 0.22], [-0.14, 0.22]], 0.03).rotateZ(s * 0.6), s * 0.38, 0, 0.1)], ['lime', at(box(0.13, 0.02, 0.5), s * 0.4, 0.03, 0.08), 1]]),
];
// Head space: centre of the skull, +z towards the beak.
const plume = (c, l, w, rx, rz = 0, glow = 0, z = -0.04) => [c, at(size(ball(0.5, 8), w, l, 0.045), 0, l * 0.48).applyMatrix4(new THREE.Matrix4().makeRotationZ(rz).multiply(new THREE.Matrix4().makeRotationX(rx))).translate(0, 0.14, z), glow];
const CREST = [null,
  () => [plume('red', 0.3, 0.08, -0.55)],
  () => range(7, (i, t) => { const a = 0.75 - t * 2; return [[RAINBOW[i], at(cone(0.045, 0.2 - 0.05 * Math.abs(t - 0.4), 6).rotateX(a), 0, Math.cos(a) * 0.24, Math.sin(a) * 0.24)]]; }),
  () => [['chrome', at(side([[0.12, 0], [-0.1, 0.26], [-0.42, 0.34], [-0.26, 0.12], [-0.2, 0]], 0.035), 0, 0.13)], ['red', at(side([[-0.18, 0.28], [-0.42, 0.34], [-0.33, 0.21]], 0.05), 0, 0.13)]],
  () => [['red', at(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, 0, Math.PI * 0.5).scale(0.2, 0.21, 0.25), 0, 0.03, -0.02)], ['cream', at(side([[0.2, 0], [0, 0.23], [-0.25, 0]], 0.05), 0, 0.025, -0.02)], ...both((s) => [['gold', at(side([[0.06, 0], [-0.16, 0.24], [-0.34, 0.26], [-0.2, 0]], 0.025).rotateZ(-s * 0.35), s * 0.13, 0.12, -0.03)]])],
  () => [['gold', at(hoop(0.17, 0.035, 22), 0, 0.12)], ...range(7, (i) => { const [x, z] = polar(0.17, i * 0.898 + 1.571); return [[i % 2 ? 'teal' : 'pink', at(gem(0.035, 0.12), x, 0.24, z), 1]]; }), ...range(5, (i, t) => [plume(['violet', 'blue', 'cream', 'blue', 'violet'][i], 0.75 - 0.2 * Math.abs(t - 0.5), 0.09, -1.5, (t - 0.5) * 1.3, 1, -0.1)])],
];
// Neck base: +y runs about 0.35 up the neck, +z is the chest side.
const NECK = [null,
  () => [...both((s) => [['red', at(size(cone(0.11, 0.2, 10).rotateZ(s * Math.PI / 2), 1, 1, 0.45), s * 0.12, 0.24, 0.19)]]), ['gold', at(ball(0.045, 8), 0, 0.24, 0.2)]],
  () => [['orange', at(size(hoop(0.18, 0.055), 1, 1.1, 1), 0, 0.2)], ['gold', at(size(hoop(0.17, 0.04), 1, 1, 1), 0, 0.27)], ...both((s) => [['orange', at(size(ball(0.5, 8), 0.12, 0.04, 0.6).rotateX(0.35).rotateY(s * 0.25), s * 0.08, 0.1, -0.38)]])],
  () => range(5, (i, t) => [[['gold', 'teal', 'gold', 'pink', 'gold'][i], at(hoop(0.2 - t * 0.035, 0.03, 20), 0, 0.08 + t * 0.28)]]),
  () => [['chrome', at(new THREE.CylinderGeometry(0.15, 0.27, 0.3, 20, 1, true), 0, 0.18)], ['blue', at(hoop(0.15, 0.025), 0, 0.33)], ['carbon', at(hoop(0.27, 0.025, 24), 0, 0.03)]],
  () => [['gold', at(hoop(0.18, 0.04), 0, 0.12)], ...range(9, (i) => { const a = (i / 9) * Math.PI * 2; return [[RAINBOW[i % 8], at(size(ball(0.5, 8), 0.14, 0.42, 0.035).rotateX(0.75), 0, 0.28, 0.27).rotateY(a), 1]]; })],
];
// Wing space: air brakes sit on the outside of the wing.
const BRAKES = [null,
  () => [['cream', at(box(0.025, 0.2, 0.26), 0.12, -0.06, -0.24)], ['brown', at(box(0.035, 0.03, 0.28), 0.12, 0.05, -0.24)]],
  () => range(4, (i, t) => [[i % 2 ? 'gold' : 'orange', at(box(0.03, 0.055, 0.32).rotateZ(-0.6), 0.125, 0.08 - t * 0.27, -0.25)]]),
  () => [['chrome', at(box(0.025, 0.3, 0.36), 0.12, -0.07, -0.26)], ...range(9, (i) => [['black', at(rod(0.03, 0.03, 0.035, 10).rotateZ(Math.PI / 2), 0.12, 0.02 - Math.floor(i / 3) * 0.09, -0.16 - (i % 3) * 0.1)]])],
  () => [['red', at(box(0.03, 0.34, 0.4).rotateY(-0.45), 0.2, -0.07, -0.3)], ['cream', at(box(0.035, 0.06, 0.41).rotateY(-0.45), 0.2, -0.07, -0.3)], ...[0.03, -0.17].map((y) => ['chrome', at(rod(0.018, 0.018, 0.2).rotateZ(Math.PI / 2), 0.14, y, -0.4)])],
  () => [...range(12, (i) => { const u = i % 4, w = Math.floor(i / 4); return [[(u + w) % 2 ? 'black' : 'white', at(box(0.035, 0.125, 0.12), 0.17, 0.08 - w * 0.13, -0.1 - u * 0.125)]]; }), ['orange', at(box(0.03, 0.03, 0.54), 0.175, 0.165, -0.28), 1], ['orange', at(box(0.03, 0.03, 0.54), 0.175, -0.27, -0.28), 1]],
];
const GLIDER = [null,
  () => range(9, (i, t) => [['brown', at(box(0.02, 0.2, 0.035), 0.05, -0.36, 0.02 - t * 0.7)]]),
  () => range(8, (i, t) => [[i % 2 ? 'red' : 'cream', at(box(0.016, 0.26, 0.025), 0.05, -0.38, 0.03 - t * 0.75)], [i % 2 ? 'teal' : 'gold', at(ball(0.034, 7), 0.05, -0.52, 0.03 - t * 0.75)]]),
  () => [['plum', at(side([[0.1, 0.1], [0.08, -0.16], [-0.08, -0.06], [-0.22, -0.24], [-0.4, -0.08], [-0.58, -0.28], [-0.72, -0.06], [-0.95, -0.2], [-0.85, 0.1]], 0.02), 0.05, -0.28)], ...[0.08, -0.22, -0.58, -0.95].map((z, i) => ['black', pipe([[0.05, -0.2, -0.1 + z * 0.3], [0.05, -0.28 + [-0.16, -0.24, -0.28, -0.2][i], z]], 0.016, 3)])],
  () => range(4, (i) => [[['red', 'gold', 'teal', 'blue'][i], at(side([[0.12, 0.1], [-0.12, 0.1], [-0.16, -0.32 + i * 0.03], [0.06, -0.24]], 0.02), 0.05, -0.28, -0.02 - i * 0.25)]]),
  () => range(8, (i, t) => [[['teal', 'mint', 'sky', 'blue', 'violet', 'pink', 'violet', 'blue'][i], at(size(ball(0.5, 8), 0.03, 0.62 + 0.12 * Math.sin(i * 1.3), 0.13), 0.05, -0.48, 0.05 - t * 0.95), 1]]),
];
const exhaust = (c, tip, y, r, x = 0, up = 0.05, glow = 0) => both((s) => { const a = [s * (0.3 + x), y, -0.3], b = [s * (0.44 + x), y + up * 0.3, -0.68], e = [s * (0.5 + x), y + up, -1.0]; return [[c, pipe([a, b, e], r)], [tip, at(rod(r * 1.45, r * 1.1, 0.1, 12).rotateX(Math.PI / 2 - Math.atan2(up, 0.4)), ...e), glow]]; });
const NITRO = [null,
  () => exhaust('chrome', 'copper', -0.2, 0.035),
  () => [...exhaust('chrome', 'black', -0.24, 0.04), ...exhaust('chrome', 'black', -0.12, 0.04)],
  () => [-0.3, -0.18, -0.06].flatMap((y, i) => exhaust('white', 'red', y, 0.045, i * 0.015, 0.02)),
  () => [-0.26, -0.12].flatMap((y, i) => exhaust('black', 'orange', y, 0.055, i * 0.02, 0.42 + i * 0.12, 1)),
  () => [-0.32, -0.21, -0.1, 0.01].flatMap((y, i) => exhaust('gold', 'pink', y, 0.045, 0.03 + i * 0.03, 0.12 + i * 0.14, 1)),
];
// Throat: +y runs up the neck under the head, +z is the front.
const GULLET = [null,
  () => [['brown', at(size(ball(0.09), 1, 1.2, 0.8), 0, 0, 0.12)], ['gold', at(box(0.05, 0.03, 0.03), 0, 0.03, 0.2)]],
  () => [['teal', at(size(ball(0.11), 1, 1.1, 1), 0, -0.02, 0.15), 1], ['teal', at(rod(0.04, 0.04, 0.1), 0, 0.11, 0.15)], ['brown', at(rod(0.045, 0.045, 0.05), 0, 0.17, 0.15)]],
  () => [...both((s) => [['green', at(rod(0.075, 0.075, 0.24, 12), s * 0.09, 0, 0.13)], ['chrome', at(rod(0.035, 0.035, 0.06), s * 0.09, 0.15, 0.13)]]), ['black', at(size(hoop(0.15, 0.018), 1.15, 1, 1.15), 0, 0, 0.03)]],
  () => [['copper', at(size(ball(0.16, 16), 1, 1.15, 1), 0, -0.02, 0.17)], ['chrome', at(hoop(0.163, 0.018, 24), 0, -0.02, 0.17)], ['cream', at(rod(0.06, 0.06, 0.03, 16).rotateX(Math.PI / 2), 0, 0.02, 0.335)], ['red', at(box(0.012, 0.05, 0.01), 0.01, 0.035, 0.352)]],
  () => [['violet', at(rod(0.13, 0.085, 0.36, 16), 0, 0, 0.18), 1], ['gold', at(rod(0.09, 0.14, 0.09, 16), 0, -0.22, 0.18)], ['gold', at(rod(0.095, 0.05, 0.09, 16), 0, 0.22, 0.18)], ...[[0.06, -0.08, 0.29], [-0.05, 0.02, 0.29], [0.03, 0.1, 0.275]].map(([x, y, z], i) => ['orange', at(ball(0.05 - i * 0.008, 10), x, y, z), 1])],
];
const quill = (c, l, w, up, spread, glow = 0, eye) => { const m = new THREE.Matrix4().makeRotationZ(spread).multiply(new THREE.Matrix4().makeRotationX(up)), put = (g) => g.applyMatrix4(m).translate(0, 0.1, -0.72); return [[c, put(at(size(ball(0.5, 7), w, 0.03, l), 0, 0, -l / 2)), glow], ...(eye ? [[eye, put(at(ball(w * 0.55, 8), 0, 0, -l)), 1]] : [])]; };
const fan = (n, arc, f) => range(n, (i, t) => f(i, (t - 0.5) * arc));
const SPARKS = [null,
  () => fan(3, 1.6, (i, a) => quill('chrome', 0.6, 0.05, 0.85, a, 0, 'gold')),
  () => fan(5, 2, (i, a) => quill('copper', 0.6, 0.08, 0.55, a, 0, 'orange')),
  () => fan(5, 2.2, (i, a) => [...quill(i % 2 ? 'chrome' : 'blue', 0.72, 0.09, 0.62, a, 0, 'sky'), ...quill('sky', 0.5, 0.03, 0.72, a, 1)]),
  () => fan(7, 2.6, (i, a) => quill(i % 2 ? 'sky' : 'violet', 0.85, 0.09, 0.7, a, 1, 'cream')),
  () => fan(9, 3, (i, a) => [...quill(i % 2 ? 'teal' : 'green', 1.05, 0.13, 0.8, a, 1, 'gold'), ...quill('blue', 0.93, 0.1, 0.84, a, 1)]),
];
const intake = (c, r0, r1, l, lip, y = 0.33, x = 0.29) => both((s) => [[c, at(rod(r0, r1, l, 14).rotateX(Math.PI / 2), s * x, y, 0.3)], [lip, at(ring(r1, r1 * 0.16), s * x, y, 0.3 + l / 2)], ['black', at(rod(r1 * 0.85, r1 * 0.85, 0.02, 14).rotateX(Math.PI / 2), s * x, y, 0.3 + l / 2)]]);
const SCOOP = [null,
  () => intake('chrome', 0.03, 0.08, 0.16, 'cream'),
  () => intake('brass', 0.035, 0.125, 0.26, 'gold'),
  () => both((s) => [['red', at(side([[-0.24, 0], [0.16, 0], [0.2, 0.2], [0.02, 0.2]], 0.18), s * 0.29, 0.27, 0.28)], ['black', at(box(0.14, 0.13, 0.02), s * 0.29, 0.37, 0.47)]]),
  () => [...intake('chrome', 0.07, 0.11, 0.2, 'blue', 0.36, 0.31), ...both((s) => [['chrome', at(ring(0.11, 0.065, 18).rotateY(Math.PI / 2), s * 0.34, 0.36, 0.17)], ['copper', pipe([[s * 0.34, 0.47, 0.17], [s * 0.3, 0.5, 0], [s * 0.24, 0.4, -0.1]], 0.035)]])],
  () => both((s) => [['black', at(ball(0.13, 14), s * 0.34, 0.42, 0.32)], ['orange', at(ring(0.2, 0.03, 28).rotateX(1.15), s * 0.34, 0.42, 0.32), 1], ['violet', at(ring(0.26, 0.02, 28).rotateX(1.15), s * 0.34, 0.42, 0.32), 1], ['gold', at(rod(0.05, 0.03, 0.16), s * 0.31, 0.3, 0.26)]]),
];
const ANKLES = [null,
  () => [0.5, 0.56].map((y) => ['pink', at(hoop(0.075, 0.025), 0, y)]),
  () => [['chrome', coil(0.115, 0.018, 4, 0.42, 0.62)]],
  () => both((s) => [['orange', at(coil(0.05, 0.014, 5, 0.38, 0.62), s * 0.13, 0)], ['black', at(rod(0.022, 0.022, 0.28), s * 0.13, 0.5)]]),
  () => [...range(3, (i) => { const [x, z] = polar(0.14, i * 2.094 + 0.5); return [['black', at(rod(0.034, 0.034, 0.14), x, 0.46, z)], ['chrome', at(rod(0.016, 0.016, 0.16), x, 0.58, z)]]; }), ['red', at(hoop(0.14, 0.02), 0, 0.4)], ['red', at(hoop(0.14, 0.02), 0, 0.65)]],
  () => [['chrome', at(hoop(0.15, 0.035, 22), 0, 0.42)], ['lime', at(hoop(0.17, 0.018, 22), 0, 0.49), 1], ['lime', at(hoop(0.2, 0.016, 22), 0, 0.55), 1], ['lime', at(hoop(0.23, 0.014, 22), 0, 0.61), 1]],
];
// Nape: +y runs up the middle of the neck, -z is its back.
const ridge = (n, f) => range(n, (i, t) => f(i, -0.18 + t * 0.52, 1 - 0.35 * Math.abs(t - 0.4)));
const SPINE = [null,
  () => ridge(4, (i, y, k) => [['pink', at(cone(0.05, 0.13 * k, 8).rotateX(-Math.PI / 2), 0, y, -0.15)]]),
  () => ridge(4, (i, y, k) => [['brown', at(rod(0.09 * k, 0.09 * k, 0.035, 14).rotateZ(Math.PI / 2), 0, y, -0.14)], ['gold', at(rod(0.04, 0.04, 0.045, 10).rotateZ(Math.PI / 2), 0, y, -0.16)]]),
  () => ridge(5, (i, y, k) => [['green', at(side([[0, -0.07], [-0.16 * k, -0.05], [-0.27 * k, 0.03], [-0.15 * k, 0.08], [0, 0.06]], 0.03), 0, y, -0.09)], ['orange', at(side([[-0.17 * k, -0.03], [-0.27 * k, 0.03], [-0.17 * k, 0.05]], 0.04), 0, y, -0.09)]]),
  () => ridge(6, (i, y, k) => [['carbon', at(box(0.15, 0.06, 0.13 * k), 0, y, -0.15)], ['red', at(box(0.03, 0.065, 0.1 * k), 0, y, -0.2 - 0.03 * k), 1]]),
  () => ridge(6, (i, y, k) => [[['sky', 'violet', 'pink'][i % 3], at(gem(0.055, 0.2 * k).rotateX(-1.15), 0, y, -0.2), 1]]),
];
// The gyro hangs under the belly and turns on its own axis.
const GYRO = [null,
  () => [['red', cone(0.1, 0.16, 14).rotateX(Math.PI)], ['cream', at(rod(0.1, 0.1, 0.03, 14), 0, 0.09)], ['gold', at(rod(0.015, 0.015, 0.14), 0, 0.15)]],
  () => [['brass', ring(0.14, 0.018)], ['brass', ball(0.065)], ['brass', rod(0.012, 0.012, 0.3)]],
  () => [['chrome', ring(0.17, 0.018, 26)], ['red', hoop(0.14, 0.022, 24)], ['gold', ball(0.075)], ['chrome', rod(0.012, 0.012, 0.36)]],
  () => [['blue', ring(0.2, 0.025, 28)], ['chrome', ring(0.17, 0.02, 26).rotateY(Math.PI / 2)], ['gold', at(rod(0.135, 0.135, 0.05, 22))], ['chrome', rod(0.015, 0.015, 0.42)]],
  () => [['violet', ball(0.11, 16), 1], ['gold', ring(0.24, 0.018, 30)], ['teal', ring(0.2, 0.016, 28).rotateY(1.05), 1], ['pink', ring(0.16, 0.016, 26).rotateX(1.2), 1], ...range(3, (i) => { const [x, y] = polar(0.24, i * 2.094); return [['cream', at(ball(0.03, 7), x, y, 0), 1]]; })],
];
const round = (n, r, f) => range(n, (i) => { const a = (i / n) * Math.PI * 2 + 0.2, [x, y] = polar(r, a); return f(i, (g) => g.rotateZ(a).translate(x, y, 0.2)); }), sash = (c, r, w, z = 0.2, glow = 0) => [c, at(size(ring(r, w, 32), 1, 1.02, 1.6), 0, 0, z), glow];
const BELT = [null,
  () => [sash('cream', 0.46, 0.022), ...round(12, 0.485, (i, put) => [[i % 2 ? 'brown' : 'cream', put(ball(0.03, 6))]])],
  () => [sash('plum', 0.465, 0.03), ...round(16, 0.5, (i, put) => [[['chrome', 'pink', 'sky', 'gold'][i % 4], put(box(0.03, 0.12, 0.1)), i % 2]])],
  () => [sash('black', 0.465, 0.03), ...round(8, 0.52, (i, put) => [['carbon', put(box(0.11, 0.17, 0.12))], ['gold', put(at(box(0.02, 0.05, 0.05), 0.06))]])],
  () => [sash('brown', 0.465, 0.035), ...round(9, 0.53, (i, put) => [['brass', put(rod(0.06, 0.06, 0.2, 12).rotateX(Math.PI / 2))], ['red', put(rod(0.063, 0.063, 0.04, 12).rotateX(Math.PI / 2))]])],
  () => [sash('gold', 0.47, 0.03), sash('teal', 0.56, 0.018, 0.2, 1), ...round(8, 0.57, (i, put) => [[i % 2 ? 'violet' : 'pink', put(gem(0.06, 0.09)), 1]])],
];

/** joint -> { part: looks by tier }. Parts on one joint become one mesh. */
const TABLE = {
  thigh: { thighs: THIGH }, shin: { legs: SHIN, mud: MUD, ankles: ANKLES }, knee: { knees: KNEE }, foot: { feet: FOOT, claws: CLAWS, heels: HEELS, skids: SKIDS },
  body: { wings: TAIL, diet: BACK, gears: GEARS, heart: HEART.map((f) => f && (() => f().map(([c, g, lit]) => [c, g.translate(0, -0.13, 0.01), lit]))), nitro: NITRO, sparks: SPARKS, scoop: SCOOP, belt: BELT }, rotor: { rotor: ROTOR }, gyro: { gyro: GYRO },
  wing: { wings: WING, brakes: BRAKES, glider: GLIDER }, head: { crest: CREST }, neck: { neck: NECK }, throat: { gullet: GULLET }, nape: { spine: SPINE },
};
/** Merge [colour, geometry, glows?] parts into one geometry. The glow flag rides along per vertex, so one material draws it all. */
export function merged(parts) {
  const list = parts.map(([c, g, lit]) => [new THREE.Color(INK[c] ?? c), g.index ? g.toNonIndexed() : g, lit ? 1 : 0]), n = list.reduce((a, [, g]) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), glo = new Float32Array(n); let o = 0;
  for (const [c, g, lit] of list) { const k = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); for (let i = o; i < o + k; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; glo[i] = lit; } o += k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(glo, 1)); return g;
}
export const gearMaterial = () => {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.12, side: THREE.DoubleSide });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=aGlow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * .75 * vGlow;');
  };
  m.customProgramCacheKey = () => 'gear'; return m;
};
/** Copies share triangles: parts are built once per tier and kept, then joined per bird. */
const cache = new Map();
export function partsOf(joint, stat, tier, light = false) { const key = `${joint}/${stat}/${tier}/${light}`; fine = light ? 0.5 : 1; if (!cache.has(key)) cache.set(key, (TABLE[joint][stat]?.[tier]?.() ?? []).map(([c, g, lit]) => [c, g.index ? g.toNonIndexed() : g, lit])); return cache.get(key); }
export const TIERS = UPGRADES.costs.length, STATS = Object.keys(UPGRADES.stats), JOINTS = Object.keys(TABLE);
export const jointsFor = (stat) => JOINTS.filter((j) => TABLE[j][stat]);
export const gearLevels = (g = {}) => Object.fromEntries(STATS.map((k) => [k, Math.min(TIERS, Math.max(0, Math.round(g?.[k] ?? 0)))]));

/** One bird's gear. mesh(joint) returns everything bolted to that joint, or null; call it twice for a left and right pair. light: same shapes, about a third of the triangles. */
export function gearKit(levels, shadow, light = false) {
  const mat = gearMaterial(), built = new Map();
  return (joint) => {
    if (!built.has(joint)) { const parts = Object.keys(TABLE[joint]).flatMap((k) => partsOf(joint, k, levels[k] ?? 0, light)); built.set(joint, parts.length ? merged(parts) : null); }
    const g = built.get(joint); if (!g) return null; const m = new THREE.Mesh(g, mat); m.castShadow = shadow; return m;
  };
}
/** Where the garage camera looks to show a part off: [turn of the bird, height of the part, zoom, how far forward of the hips it sits]. */
export const VIEWS = {
  legs: [0.7, 1.1, 1.7], thighs: [0.6, 1.6, 1.9], gears: [1.35, 1.9, 2], heart: [0.25, 2.1, 2, 0.6], rotor: [2.75, 2, 1.9, -0.7], feet: [0.7, 0.7, 2], claws: [0.5, 0.7, 2.2, 0.3], heels: [2.2, 0.8, 2.1], mud: [2.6, 1, 2.1], skids: [0.5, 0.7, 2.1],
  wings: [2.2, 2.2, 1.35, -0.4], crest: [0.8, 3.45, 2.2, 0.6], neck: [0.5, 2.7, 2, 0.45], brakes: [1.4, 2.1, 1.9], glider: [1.6, 1.9, 1.6], diet: [2.5, 2.5, 1.7], nitro: [2.4, 2, 1.7, -0.6], gullet: [0.6, 3.05, 2.3, 0.6], sparks: [2.6, 2.4, 1.5, -0.8], scoop: [0.5, 2.5, 2, 0.3],
  knees: [0.7, 1.4, 1.8], ankles: [0.7, 1, 2.1], spine: [2.1, 3, 2.1, 0.5], gyro: [1, 1.7, 2.1], belt: [0.9, 2.1, 1.8],
};
/** Rocket flames for the two top boost tiers. */
export function flames(tier) {
  if (tier < 4) return null; const g = new THREE.Group(), x = tier === 5 ? 0.22 : 0.19;
  for (const s of [-1, 1]) for (const [r, l, c] of [[0.15, 0.95, tier === 5 ? 0xb03dff : 0xff5a14], [0.085, 0.6, tier === 5 ? 0x8ffcff : 0xffe14d]]) { const m = new THREE.Mesh(new THREE.ConeGeometry(r, l, 12).rotateX(-Math.PI / 2).translate(0, 0, -l / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false })); m.position.set(s * x, 0.46, -0.66); g.add(m); }
  g.visible = false; return g;
}
