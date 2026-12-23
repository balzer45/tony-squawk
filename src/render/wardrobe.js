// Eyewear and footwear shapes. Colours, prices and names live in data/cosmetics.json.
import * as THREE from 'three';
import { merged, gearMaterial } from './gear.js';

const { sin, cos, abs, PI, sqrt, max, min } = Math;
const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), ball = (r, n = 10) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)), rod = (r0, r1, h, n = 12) => new THREE.CylinderGeometry(r1, r0, h, n), cone = (r, h, n = 8) => new THREE.ConeGeometry(r, h, n), ring = (r, t, n = 20) => new THREE.TorusGeometry(r, t, 6, n);
const at = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z), size = (g, x, y, z) => g.scale(x, y, z), both = (f) => [-1, 1].flatMap(f);
const shape = (pts, h) => new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth: h, bevelEnabled: false });
const polar = (f, n = 48) => Array.from({ length: n }, (_, i) => { const a = (i / n) * PI * 2, r = f(a); return [cos(a) * r, sin(a) * r]; }), poly = (n, r, turn = 0) => Array.from({ length: n }, (_, i) => [cos((i / n) * PI * 2 + turn) * r, sin((i / n) * PI * 2 + turn) * r]);
const pixels = (rows, k) => rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === '#' ? [at(box(k * 1.02, k * 1.02, 0.035), (x - (row.length - 1) / 2) * k, ((rows.length - 1) / 2 - y) * k, 0.018)] : [])));

/** Outline of one lens, about 0.13 across from the centre, seen from the front. */
const LENS = {
  goggles: () => polar((a) => 1 / sqrt((cos(a) / 0.13) ** 2 + (sin(a) / 0.1) ** 2)), aviators: () => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * PI * 2; return [cos(a) * 0.13, sin(a) * 0.1 - 0.03 * abs(cos(a / 2))]; }), round: () => polar(() => 0.115),
  hearts: () => Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * PI * 2; return [0.0088 * 16 * sin(a) ** 3, 0.0088 * (13 * cos(a) - 5 * cos(2 * a) - 2 * cos(3 * a) - cos(4 * a))]; }), stars: () => polar((a) => 0.115 + 0.05 * cos(a * 5 - (PI / 2) * 5), 60),
  square: () => [[-0.125, -0.085], [0.125, -0.085], [0.125, 0.085], [-0.125, 0.085]], cat: () => [[-0.12, 0.05], [-0.09, -0.06], [0, -0.09], [0.09, -0.06], [0.13, 0.03], [0.19, 0.14], [0.08, 0.09], [-0.05, 0.08]], hex: () => poly(6, 0.13), triangle: () => poly(3, 0.17, PI / 2), diamond: () => [[0, -0.16], [0.13, 0], [0.08, 0.1], [-0.08, 0.1], [-0.13, 0]],
  drop: () => Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * PI * 2; return [0.115 * sin(a) * sin(a / 2) ** 1.4 * 1.25, 0.15 * cos(a) - 0.02]; }), daisy: () => polar((a) => 0.105 + 0.045 * abs(cos(a * 4)), 72), moon: () => Array.from({ length: 26 }, (_, i) => { const a = PI + (i / 25) * PI; return [cos(a) * 0.14, sin(a) * 0.14 + 0.05]; }),
  movie: () => [[-0.13, -0.09], [0.13, -0.09], [0.13, 0.09], [-0.13, 0.09]], cloud: () => polar((a) => 0.11 + 0.028 * abs(sin(a * 2.5)) + 0.02 * cos(a) ** 2, 60), clover: () => polar((a) => 0.05 + 0.1 * abs(cos(a * 2 + PI / 4 - PI / 4)) ** 0.6, 72), bolt: () => [[0.02, 0.18], [-0.11, 0], [-0.01, 0], [-0.05, -0.18], [0.12, 0.04], [0.01, 0.04], [0.09, 0.18]],
  shutter: () => [[-0.13, -0.1], [0.13, -0.1], [0.15, 0.1], [-0.13, 0.1]], butterfly: () => [[-0.03, 0], [-0.02, 0.08], [0.07, 0.17], [0.2, 0.15], [0.17, 0.03], [0.1, 0], [0.15, -0.07], [0.09, -0.14], [0, -0.09]], peace: () => polar(() => 0.13), sunburst: () => polar((a) => (abs(((a * 12) / (PI * 2)) % 1 - 0.5) * 2) * 0.06 + 0.105, 96),
  cog: () => polar((a) => (cos(a * 9) > 0 ? 0.145 : 0.115), 108), lashes: () => polar((a) => 1 / sqrt((cos(a) / 0.14) ** 2 + (sin(a) / 0.095) ** 2)), swirl: () => polar(() => 0.135), fishbowl: () => polar(() => 0.14), monocle: () => polar(() => 0.13),
};
/** Trim on top of a lens: [colour, geometry, glows?], lens face at z = 0.035. f is the frame colour. */
const TRIM = {
  square: (f) => rim(LENS.square(), f), cat: (f) => rim(LENS.cat(), f), hex: (f) => rim(LENS.hex(), f), triangle: (f) => rim(LENS.triangle(), f), diamond: (f) => [[f, at(box(0.2, 0.012, 0.012), 0, 0.02, 0.04)], ...both((s) => [[f, at(box(0.012, 0.15, 0.012).rotateZ(s * 0.35), s * 0.03, -0.05, 0.04)]])],
  daisy: () => [['#ffc61a', at(ball(0.05), 0, 0, 0.03)]], moon: (f) => [[f, at(box(0.3, 0.025, 0.04), 0, 0.05, 0.02)]], movie: (f) => rim(LENS.movie(), f, 0.03), cloud: (f) => [[f, at(ring(0.06, 0.01, 16), 0, 0, 0.04)]], clover: (f) => [[f, at(ball(0.03), 0, 0, 0.035)], ['#2fae4a', at(box(0.02, 0.09, 0.02).rotateZ(0.3), 0.02, -0.15, 0.018)]],
  bolt: (f) => rim(LENS.bolt(), f, 0.012), shutter: (f) => [], pixel: () => [['#ffffff', at(box(0.03, 0.03, 0.01), -0.05, 0.03, 0.04)], ['#ffffff', at(box(0.03, 0.03, 0.01), -0.02, 0, 0.04)]], butterfly: (f) => rim(LENS.butterfly(), f, 0.014),
  peace: (f) => [[f, at(ring(0.125, 0.016, 26), 0, 0, 0.035)], [f, at(box(0.026, 0.24, 0.02), 0, 0, 0.04)], ...both((s) => [[f, at(box(0.026, 0.12, 0.02), 0, -0.06).rotateZ(s * 0.8).translate(0, 0, 0.04)]])], sunburst: (f) => [[f, at(rod(0.07, 0.07, 0.02, 20).rotateX(PI / 2), 0, 0, 0.04)]],
  cog: (f) => [[f, at(ring(0.1, 0.018, 24), 0, 0, 0.035)], ['#8fd8ff', at(rod(0.085, 0.085, 0.02, 20).rotateX(PI / 2), 0, 0, 0.035), 1]], lashes: (f) => [...rim(LENS.lashes(), f, 0.018), ...Array.from({ length: 6 }, (_, i) => { const a = 0.5 + i * 0.43; return [f, at(cone(0.012, 0.11, 5), 0, 0.05).rotateZ(a - PI / 2).translate(cos(a) * 0.14, sin(a) * 0.1, 0.05)]; })],
  swirl: (f) => [0.115, 0.075, 0.035].map((r) => [f, at(ring(r, 0.011, 24), r * 0.08, 0, 0.037)]), fishbowl: (f) => [[f, at(ring(0.14, 0.014, 26), 0, 0, 0.03)], ['#ff7a14', at(size(ball(0.045), 1.4, 0.8, 0.5), 0.01, -0.01, 0.05), 1], ['#ff7a14', at(cone(0.035, 0.05, 5).rotateZ(-PI / 2), -0.065, -0.01, 0.05), 1], ['#ffffff', at(ball(0.012), 0.05, 0.05, 0.05)]],
  monocle: (f) => [[f, at(ring(0.13, 0.02, 28), 0, 0, 0.02)], ...Array.from({ length: 7 }, (_, i) => [f, at(ball(0.014, 6), 0.12 - i * 0.004, -0.1 - i * 0.05, 0.02 - 0.0025 * i * i)])],
};
function rim(pts, c, w = 0.018) { return pts.map((p, i) => { const q = pts[(i + 1) % pts.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); return [c, at(box(l + w, w, 0.045), 0, 0).rotateZ(Math.atan2(q[1] - p[1], q[0] - p[0])).translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, 0.02)]; }); }

/** One merged mesh for the whole pair, sat on the head. */
export function eyewearMesh(item) {
  if (!item.color) return null; const f = item.frame ?? '#fff3d1', parts = [];
  if (item.style === 'band') { // wraps round the front of the head
    const deep = item.id === 'ski', wrap = (r, h, y, c, lit, arc = PI * 1.15) => parts.push([c, at(size(new THREE.CylinderGeometry(r, r, h, 28, 1, true, -arc / 2, arc), 1, 1, 1.22), 0, y, 0.01), lit]);
    wrap(deep ? 0.215 : 0.205, deep ? 0.17 : 0.085, 0.06, item.color, 1); for (const s of [-1, 1]) wrap(deep ? 0.222 : 0.212, 0.022, 0.06 + s * (deep ? 0.09 : 0.05), f); parts.push([f, at(size(new THREE.TorusGeometry(0.19, 0.02, 6, 24).rotateX(PI / 2), 1, 1.4, 1.1), 0, 0.06)]);
  } else {
    // Flamingo eyes sit on the sides of the head, so the lenses do too, angled slightly forward.
    for (const s of item.style === 'one' ? [-1] : [-1, 1]) {
      const c = s > 0 ? item.color : item.color2 ?? item.color, lens = item.id === 'pixel' ? pixels(['######', '######', '.####.'], 0.045).map((g) => [c, g]) : item.id === 'shutter' ? [0, 1, 2, 3, 4].map((i) => [c, at(box(0.27, 0.026, 0.04), 0, 0.08 - i * 0.042, 0.02)]) : [[c, shape((LENS[item.id] ?? LENS.round)(), 0.035), 1]];
      for (const [col, g, lit] of [...lens, ...(TRIM[item.id]?.(f) ?? [])]) { g.scale(s < 0 && item.id !== 'monocle' ? -1 : 1, 1, 1); if (s < 0) flipFaces(g); parts.push([col, at(g.rotateY(s * 1.05), s * 0.155, 0.05, 0.1), lit]); }
    }
    parts.push([f, at(new THREE.TorusGeometry(0.17, 0.018, 6, 20).rotateX(PI / 2), 0, 0.06)]);
  }
  return new THREE.Mesh(merged(parts), gearMaterial());
}
/** Mirroring turns triangles inside out; this turns their normals back. */
function flipFaces(g) { const n = g.attributes.normal; for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), n.getY(i), n.getZ(i)); }

// Shoe space: y = 0 is the top of the sole, +z the toe. The basic shoe is about 0.3 wide, 0.56 long and 0.19 high.
const wheel = (x, z, c, r = 0.075) => [[c, at(rod(r, r, 0.07, 14).rotateZ(PI / 2), x, -0.17, z)], ['#dfe6f2', at(rod(r * 0.4, r * 0.4, 0.08, 10).rotateZ(PI / 2), x, -0.17, z)]];
const KIND = {
  loafers: () => [['#4a2412', at(size(ball(0.12, 12), 1, 0.35, 0.6), 0, 0.17, 0.14)], ['#d99a2b', at(rod(0.035, 0.035, 0.02, 12), 0, 0.215, 0.16)]],
  ballet: (c) => [[c, at(box(0.09, 0.05, 0.03), 0, 0.19, 0.2)], ...[0.2, 0.25, 0.3, 0.35].map((y, i) => [c, at(ring(0.085, 0.014, 16).rotateX(PI / 2 + (i % 2 ? 0.35 : -0.35)), 0, y, -0.005)])],
  wellies: (c, s) => [[s, at(rod(0.125, 0.125, 0.05, 16), 0, 0.46, -0.04)], [s, at(box(0.05, 0.12, 0.02), 0, 0.36, 0.08)], ['#8fd8ff', at(ball(0.03), 0.1, 0.2, 0.2), 1], ['#8fd8ff', at(ball(0.022), -0.11, 0.15, 0.14), 1]],
  clogs: (c, s) => [[c, at(cone(0.09, 0.2, 10).rotateX(PI / 2 - 0.5), 0, 0.1, 0.4)], ['#ff2f3f', at(ball(0.035), 0, 0.2, 0.2)], ...both((q) => [['#3b5fa8', at(size(ball(0.04), 1, 0.4, 0.6), q * 0.05, 0.2, 0.2)]])],
  gogo: (c, s) => [[s, at(rod(0.118, 0.118, 0.03, 16), 0, 0.55, -0.04)], [s, at(box(0.02, 0.4, 0.02), 0.11, 0.33, -0.04)], [s, at(rod(0.05, 0.07, 0.1, 10), 0, -0.08, -0.16)]],
  flippers: (c, s) => [[c, at(shape([[-0.1, 0], [-0.26, 0.5], [-0.14, 0.44], [0, 0.56], [0.14, 0.44], [0.26, 0.5], [0.1, 0]], 0.04).rotateX(PI / 2), 0, 0.06, 0.2)], ...[-0.1, 0, 0.1].map((x) => [s, at(box(0.025, 0.03, 0.4).rotateY(x), x * 1.2, 0.07, 0.42)])],
  sandals: (c, s) => [[s, at(size(rod(0.17, 0.17, 0.12, 18), 1, 1, 1.75), 0, -0.05, 0.1)], ['#ffe6a8', at(size(rod(0.175, 0.175, 0.03, 18), 1, 1, 1.72), 0, 0.02, 0.1)], ...[-0.04, 0.1, 0.24].map((z, i) => [['#ff4fb0', '#ffc61a', '#12d6c0'][i], at(new THREE.TorusGeometry(0.16, 0.03, 6, 16, PI), 0, 0.03, z)])],
  cowboy: (c, s) => [[s, at(rod(0.05, 0.07, 0.1, 8), 0, -0.07, -0.16)], ['#fff3d1', at(shape(Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * PI * 2 + PI / 2, r = i % 2 ? 0.03 : 0.07; return [cos(a) * r, sin(a) * r]; }), 0.02), 0, 0.42, 0.07)], ['#fff3d1', at(size(rod(0.13, 0.13, 0.04, 16), 1, 1, 1), 0, 0.54, -0.04)], ['#ffc61a', at(ring(0.05, 0.014, 8).rotateY(PI / 2), 0, 0.08, -0.3)], [c, at(cone(0.07, 0.16, 8).rotateX(PI / 2), 0, 0.03, 0.42)]],
  bunny: () => [...both((q) => [['#ffffff', at(size(ball(0.06), 0.8, 2.4, 0.5).rotateX(-0.35), q * 0.07, 0.3, 0.12)], ['#ff8fd0', at(size(ball(0.035), 0.8, 2.6, 0.4).rotateX(-0.35), q * 0.07, 0.3, 0.145)], ['#15121d', at(ball(0.02, 7), q * 0.06, 0.15, 0.31)]]), ['#ff4fb0', at(ball(0.025, 7), 0, 0.11, 0.36)], ['#ffffff', at(ball(0.07), 0, 0.1, -0.24)]],
  jester: (c, s) => [[c, new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 0.05, 0.28], [0, 0.03, 0.5], [0, 0.16, 0.62], [0, 0.29, 0.52], [0, 0.26, 0.42]].map((p) => new THREE.Vector3(...p))), 14, 0.05, 7)], [s, at(ball(0.055), 0, 0.24, 0.4), 1], ...[0, 1, 2, 3, 4, 5].map((i) => { const a = i * 1.047; return [i % 2 ? s : c, at(cone(0.05, 0.13, 6).rotateX(PI), sin(a) * 0.12, 0.22, cos(a) * 0.12 - 0.04)]; })],
  moon: (c, s) => [[c, at(size(ball(0.2, 14), 1, 0.75, 1.5), 0, 0.05, 0.08)], ...[0.18, 0.28, 0.38].map((y) => [y === 0.28 ? '#ff7a14' : s, at(new THREE.TorusGeometry(0.125, 0.045, 7, 18).rotateX(PI / 2), 0, y, -0.04)])],
  roller: (c, s) => [['#3a3648', at(box(0.2, 0.04, 0.5), 0, -0.08, 0.1)], ...both((q) => [...wheel(q * 0.12, -0.08, s), ...wheel(q * 0.12, 0.28, s)]), ['#ffc61a', at(rod(0.05, 0.05, 0.08, 10), 0, -0.1, 0.4)], [s, at(box(0.02, 0.2, 0.02), 0, 0.3, 0.07)]],
  iceskates: () => [['#dfe6f2', at(box(0.025, 0.09, 0.66), 0, -0.19, 0.12)], ['#dfe6f2', at(box(0.03, 0.12, 0.05), 0, -0.1, -0.06)], ['#dfe6f2', at(box(0.03, 0.12, 0.05), 0, -0.1, 0.26)], ['#ffffff', at(new THREE.TorusGeometry(0.115, 0.04, 7, 16).rotateX(PI / 2), 0, 0.4, -0.04)]],
  dino: (c, s) => [...[-0.1, 0, 0.1].map((x) => [s, at(cone(0.045, 0.16, 7).rotateX(PI / 2 + 0.2), x, 0.02, 0.38 - abs(x) * 0.4)]), ...[0.12, 0.22, 0.32].map((y) => [s, at(cone(0.045, 0.11, 4).rotateX(-PI / 2), 0, y, -0.18)]), ...[[0.12, 0.1, 0.1], [-0.12, 0.13, 0.02], [0.1, 0.2, -0.02]].map((p) => ['#1f7a34', at(ball(0.035), ...p)])],
  goldfish: (c) => [[c, at(rod(0.17, 0.2, 0.2, 18), 0, -0.1, 0.1), 1], ['#ff7a14', at(size(ball(0.06), 0.6, 0.9, 1.4), 0.19, -0.09, 0.12), 1], ['#ff7a14', at(cone(0.05, 0.08, 5).rotateX(PI / 2), 0.19, -0.09, 0.02), 1], ['#ff7a14', at(size(ball(0.06), 0.6, 0.9, 1.4), -0.19, -0.09, 0.1), 1], ['#ff7a14', at(cone(0.05, 0.08, 5).rotateX(PI / 2), -0.19, -0.09, 0), 1], ['#ffffff', at(ring(0.19, 0.015, 24).rotateX(PI / 2), 0, 0.01, 0.1)]],
  rocket: (c, s) => [...both((q) => [['#ffc61a', at(box(0.02, 0.2, 0.18).rotateX(0.4), q * 0.15, 0.24, -0.16)]]), ['#ffc61a', at(box(0.02, 0.2, 0.18).rotateX(0.4), 0, 0.24, -0.2)], [s, at(rod(0.1, 0.07, 0.12, 14), 0, -0.04, -0.12)], ['#ffb300', at(cone(0.075, 0.16, 12).rotateX(PI), 0, -0.09, -0.12), 1], [s, at(ring(0.112, 0.018).rotateX(PI / 2), 0, 0.46, -0.04)], [s, at(cone(0.09, 0.18, 12).rotateX(PI / 2), 0, 0.05, 0.4)]],
};
export const shoeParts = (item) => KIND[item.kind]?.(item.color, item.sole) ?? [];
