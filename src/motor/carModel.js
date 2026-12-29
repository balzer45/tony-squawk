// What the cars look like: a stock car with a full body and a grand prix car with everything on show.
// Every shape and picture is made once, the first time it is needed, and shared by the whole field. A Fleet draws all cars of a kind together: one mesh for the paint, one for everything black,
// one for the numbers (and one for the glass of a stock car). What differs from car to car - colors, scheme, dents, wings - travels along as a few numbers per car and is worked out on the graphics chip.
import * as THREE from 'three';
import { interleaveAttributes, mergeGeometries, mergeVertices, toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { shine } from '../render/finish.js';
import { CARS } from './cars.js';
import * as TSL from '../render/tsl/index.js';

const PI = Math.PI, { abs, cos, max, min, sin, sign } = Math, V = (p) => new THREE.Vector3(...p), box = (w, h, d) => new THREE.BoxGeometry(w, h, d), at = (g, x, y, z) => g.translate(x, y, z), lerp = (a, b, t) => a + (b - a) * t, INK = '#0b0b0d', COAL = '#17181c', BOTH = [-1, 1], ZERO = new THREE.Matrix4().makeScale(0, 0, 0), made = {}, once = (k, f) => (made[k] ??= f());

// ---------- shapes
/** Numbers along a line of keys [z, ...numbers], without a kink at any key and without swinging past one. */
function along(keys) {
  const n = keys.length, m = keys[0].length, slope = keys.map((k, i) => k.map((v, q) => { if (!q || !i || i === n - 1) return 0; const a = (v - keys[i - 1][q]) / (k[0] - keys[i - 1][0]), b = (keys[i + 1][q] - v) / (keys[i + 1][0] - k[0]); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); })); for (let q = 1; q < m; q++) { slope[0][q] = (keys[1][q] - keys[0][q]) / (keys[1][0] - keys[0][0]); slope[n - 1][q] = (keys[n - 1][q] - keys[n - 2][q]) / (keys[n - 1][0] - keys[n - 2][0]); }
  const up = keys[n - 1][0] > keys[0][0]; return (z) => { let k = 0; while (k < n - 2 && (up ? z > keys[k + 1][0] : z < keys[k + 1][0])) k++; const a = keys[k], b = keys[k + 1], w = b[0] - a[0], t = min(1, max(0, (z - a[0]) / w)), t2 = t * t, t3 = t2 * t; return a.slice(1).map((v, i) => (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * w * slope[k][i + 1] + (-2 * t3 + 3 * t2) * b[i + 1] + (t3 - t2) * w * slope[k + 1][i + 1]); };
}
const shape = (P, I) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P.flat(), 3)); g.setIndex(I); return g; };
/** A skin over rings of points [x, y, z]. keep(x, y, z) of the middle of a patch: false leaves a hole. ends: close the first and last ring. */
function skin(rings, { closed = true, keep = null, ends = [false, false] } = {}) {
  const m = rings[0].length, P = rings.flat(), I = []; for (let q = 0; q < rings.length - 1; q++) for (let i = 0; i < (closed ? m : m - 1); i++) { const j = (i + 1) % m, a = q * m + i, b = q * m + j, c = a + m, d = b + m; if (keep) { const [x, y, z] = [0, 1, 2].map((k) => (P[a][k] + P[b][k] + P[c][k] + P[d][k]) / 4); if (!keep(x, y, z)) continue; } I.push(a, b, c, b, d, c); }
  ends.forEach((on, e) => { if (!on) return; const o = e ? (rings.length - 1) * m : 0, mid = [0, 1, 2].map((k) => rings.at(e ? -1 : 0).reduce((s, p) => s + p[k], 0) / m), c = P.push(mid) - 1; for (let i = 0; i < m; i++) { const a = o + i, b = o + ((i + 1) % m); I.push(...(e ? [a, b, c] : [b, a, c])); } }); return shape(P, I);
}
/** A rounded ring across the car. n: 2 is an ellipse, more is squarer. pinch: how much narrower it is on top. */
const oval = (z, cx, w, y0, y1, n = 2.6, pinch = 0, m = 20) => Array.from({ length: m }, (_, i) => { const a = ((i + 0.5) / m) * PI * 2 - PI / 2, c = cos(a), s = sin(a), x = sign(c) * abs(c) ** (2 / n), y = sign(s) * abs(s) ** (2 / n), t = (y + 1) / 2; return [cx + w * x * (1 - pinch * t * t), lerp(y0, y1, t), z]; });
const rings = (keys, steps, f) => { const K = along(keys), a = keys[0][0], b = keys.at(-1)[0]; return Array.from({ length: steps + 1 }, (_, q) => { const z = lerp(a, b, q / steps); return f(z, ...K(z)); }); };
/** A thin plate with a front, a back and a rim. f(u, v): a point. */
function plate(f, nu, nv, t) {
  const P = [], B = [], I = [], id = (i, j) => i * (nv + 1) + j, n = (nu + 1) * (nv + 1), e = 1e-3; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, p = V(f(u, v)), a = V(f(min(1, u + e), v)).sub(V(f(max(0, u - e), v))), b = V(f(u, min(1, v + e))).sub(V(f(u, max(0, v - e)))), N = a.cross(b).normalize().multiplyScalar(t / 2); P.push([p.x + N.x, p.y + N.y, p.z + N.z]); B.push([p.x - N.x, p.y - N.y, p.z - N.z]); }
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1); I.push(a, b, c, b, d, c, a + n, c + n, b + n, b + n, c + n, d + n); } const rim = (a, b) => I.push(a, a + n, b, b, a + n, b + n); for (let i = 0; i < nu; i++) { rim(id(i, 0), id(i + 1, 0)); rim(id(i + 1, nv), id(i, nv)); } for (let j = 0; j < nv; j++) { rim(id(0, j + 1), id(0, j)); rim(id(nu, j), id(nu, j + 1)); } return shape([...P, ...B], I);
}
/** A wing from side to side. Each station: [x, front edge z, y, depth, tilt, bow, thickness]. */
const wing = (S) => skin(S.map(([x, z, y, d, a = 0, bow = 0.02, t = 0.018]) => [[0, 0], [0.12, 0.55], [0.45, 0.6], [1, 0.05], [0.45, -0.4], [0.12, -0.45]].map(([c, h]) => { const p = c * d, q = bow * c * c + h * t; return [x, y + p * sin(a) + q * cos(a), z - p * cos(a) + q * sin(a)]; })), { ends: [true, true] });
const tube = (P, r, long = 10, round = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P.map(V)), long, r, round), arm = (a, b, r = 0.013, n = 5) => { const A = V(a), B = V(b), d = B.clone().sub(A); return new THREE.CylinderGeometry(r, r, d.length(), n).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())).translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2); };
/** The mouth of a duct: a lip, a sleeve going in and a black wall at its end. dir: which way in. */
function duct(ring, small, deep, dir = -1) { const c = [0, 1, 2].map((k) => ring.reduce((s, p) => s + p[k], 0) / ring.length), inner = ring.map((p) => [lerp(c[0], p[0], small), lerp(c[1], p[1], small), p[2]]), back = inner.map(([x, y, z]) => [x, y, z + dir * deep]); return { lip: skin([ring, inner]), sleeve: skin([inner, back], { ends: [false, true] }) }; }

// ---------- one mesh out of many shapes
const A = 1, B = 2, LIVERY = 3, NOSE = 1, FLAP = 2, TOP = 3, C = new THREE.Color();
/** Makes a shape ready to be joined. tone: A or B (the car's two colors), LIVERY (both, in its scheme) or a fixed color. part: NOSE comes off, FLAP and TOP are the wings that move. Edges sharper than the crease stay sharp. */
function ready(g0, tone, part = 0, weave = true, crease = 0.7) {
  let g = new THREE.BufferGeometry(); g.setAttribute('position', g0.attributes.position); if (g0.index) g.setIndex(g0.index); g = toCreasedNormals(g, crease); const P = g.attributes.position, N = g.attributes.normal, n = P.count, col = new Float32Array(n * 3), mark = new Float32Array(n * 2), uv = new Float32Array(n * 2); C.set(typeof tone === 'string' ? tone : '#ffffff');
  for (let i = 0; i < n; i++) { col.set([C.r, C.g, C.b], i * 3); mark[i * 2] = typeof tone === 'string' ? 0 : tone; mark[i * 2 + 1] = part; if (!weave) continue; const f = i - (i % 3), x = abs(N.getX(f)), y = abs(N.getY(f)), z = abs(N.getZ(f)), [p, q] = y >= x && y >= z ? [P.getX(i), P.getZ(i)] : x >= z ? [P.getZ(i), P.getY(i)] : [P.getX(i), P.getY(i)]; uv[i * 2] = p * 7; uv[i * 2 + 1] = q * 7; }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('mark', new THREE.BufferAttribute(mark, 2)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); return g;
}
const joined = (list) => mergeVertices(mergeGeometries(list), 1e-5);
/** The same shape with room for numbers of its own per car: nothing is copied. */
export function share(g0) { const g = new THREE.BufferGeometry(); for (const [k, a] of Object.entries(g0.attributes)) g.setAttribute(k, a); g.setIndex(g0.index); for (const q of g0.groups) g.addGroup(q.start, q.count, q.materialIndex); g.boundingSphere = g0.boundingSphere; return g; }

// ---------- the number boards: one picture for the whole field
const CELL = 128, COLS = 8;
export function numberSheet(cars) {
  const rows = Math.ceil(cars.length / COLS), c = document.createElement('canvas'); c.width = CELL * COLS; c.height = CELL * 2 * rows; const g = c.getContext('2d'); g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
  cars.forEach((q, i) => { const x = (i % COLS) * CELL, y = Math.floor(i / COLS) * CELL * 2, light = new THREE.Color(q.a).getHSL({}).l > 0.55; g.save(); g.translate(x + CELL / 2, y + CELL / 2); g.font = `italic 900 ${q.no > 9 ? 88 : 104}px "Arial Black",Arial,sans-serif`; g.lineWidth = 12; g.strokeStyle = light ? '#111' : '#fff'; g.fillStyle = light ? '#fff' : q.b === '#ffffff' ? '#111' : q.b; if (light) { g.strokeStyle = '#111'; } g.strokeText(q.no, -2, 4); g.fillText(q.no, -2, 4); g.restore();
    g.save(); g.translate(x + CELL / 2, y + CELL * 1.5); const T = q.by.toUpperCase(); let s = 34; g.font = `900 ${s}px "Arial Black",Arial`; while (g.measureText(T).width > CELL - 10 && s > 9) g.font = `900 ${--s}px "Arial Black",Arial`; g.lineWidth = 6; g.strokeStyle = light ? '#fff' : '#111'; g.fillStyle = light ? '#111' : '#fff'; g.strokeText(T, 0, 0); g.fillText(T, 0, 0); g.restore(); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const uv = (i, word) => { const u = (i % COLS) / COLS, v = Math.floor(i / COLS) * 2 + (word ? 1 : 0), h = rows * 2; return [u + 0.004, 1 - (v + 1) / h + 0.003, u + 1 / COLS - 0.004, 1 - v / h - 0.003]; }; return { t, uv, row: 1 / (rows * 2) };
}

/** Stickers that lie on the body, whatever its shape: every corner of a small net is let down on the paint. Each: [word?, x, y, z, width, height, way out, way up]. */
function stickers(body, list) {
  const m = new THREE.Mesh(body, new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), ray = new THREE.Raycaster(), P = [], N = [], U = [], W = [], K = [], I = [], nu = 6, nv = 4; body.computeBoundingSphere();
  for (const [word, x, y, z, w, h, out, up] of list) { const n = V(out).normalize(), t = V(up), r = new THREE.Vector3().crossVectors(t, n).normalize(); t.crossVectors(n, r); const o = P.length / 3; let last = 0.25; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, p = new THREE.Vector3(x, y, z).addScaledVector(r, (u - 0.5) * w).addScaledVector(t, (v - 0.5) * h).addScaledVector(n, 0.25); ray.set(p, n.clone().negate()); ray.far = 0.6; const hit = ray.intersectObject(m, false)[0], f = hit ? hit.face.normal.clone() : n.clone(); if (f.dot(n) < 0) f.negate(); last = hit ? hit.distance : last; p.addScaledVector(n, -last).addScaledVector(f, 0.004); P.push(p.x, p.y, p.z); N.push(f.x, f.y, f.z); U.push(u, v); W.push(word ? 1 : 0); K.push(0, 0); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = o + j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1; I.push(a, b, c, b, d, c); } }
  const g = new THREE.BufferGeometry(); for (const [k, a, s] of [['position', P, 3], ['normal', N, 3], ['uv', U, 2], ['word', W, 1], ['mark', K, 2]]) g.setAttribute(k, new THREE.Float32BufferAttribute(a, s)); g.setIndex(I); return g;
}

// ---------- the grand prix car
/** Where the moving wings are hinged: [y, z]. */
const HINGE = { [FLAP]: [0.15, 2.36], [TOP]: [0.86, -2.36] };
const hinged = (S, part) => S.map(([x, z, y, ...q]) => [x, HINGE[part][1] + z, HINGE[part][0] + y, ...q]);
function grandShapes() {
  const paint = [], black = [], P = (g, tone = LIVERY, part, crease) => paint.push(ready(g, tone, part, false, crease)), K = (g, tone = COAL, part, weave = true) => black.push(ready(g, tone, part, weave)), hub = [CARS.grand.base * CARS.grand.rear, -CARS.grand.base * (1 - CARS.grand.rear)];
  // nose and tub in one line, open where the driver sits
  P(skin(rings([[2.69, 0.055, 0.195, 0.255, 2.2], [2.6, 0.085, 0.185, 0.29, 2.3], [2.2, 0.13, 0.19, 0.385, 2.6], [1.7, 0.18, 0.19, 0.5, 2.9], [1.2, 0.235, 0.175, 0.595, 3], [0.75, 0.3, 0.15, 0.675, 3.1], [0.42, 0.345, 0.13, 0.705, 3.2], [-0.05, 0.36, 0.12, 0.71, 3.2], [-0.5, 0.34, 0.12, 0.7, 3]], 34, (z, w, y0, y1, n) => oval(z, 0, w, y0, y1, n, 0.12)), { ends: [true, false], keep: (x, y, z) => !(z < 0.4 && z > -0.42 && y > 0.64 && abs(x) < 0.27) }));
  // engine cover: wide at the shoulders, a narrow spine, down to a point between the wheels
  P(skin(rings([[-0.4, 0.3, 0.16, 0.86, 2.7, 0.5], [-0.65, 0.3, 0.17, 0.9, 2.6, 0.56], [-1.0, 0.27, 0.18, 0.83, 2.4, 0.6], [-1.4, 0.2, 0.2, 0.68, 2.3, 0.55], [-1.85, 0.125, 0.22, 0.52, 2.2, 0.45], [-2.3, 0.07, 0.25, 0.4, 2.1, 0.3]], 22, (z, w, y0, y1, n, k) => oval(z, 0, w, y0, y1, n, k)), { ends: [false, true] })); K(skin([oval(-0.41, 0, 0.3, 0.16, 0.85, 2.7, 0.5), oval(-0.4, 0, 0.29, 0.17, 0.84, 2.7, 0.5)], { ends: [true, true] }), INK);
  // airbox over the driver's head, running out into the spine
  const top = rings([[-0.37, 0.105, 0.785, 1.0, 2.3], [-0.5, 0.115, 0.765, 1.005, 2.4], [-0.8, 0.1, 0.7, 0.955, 2.3], [-1.25, 0.055, 0.6, 0.79, 2.1]], 10, (z, w, y0, y1, n) => oval(z, 0, w, y0, y1, n, 0.1, 16)), box0 = duct(top[0], 0.8, 0.13); P(skin(top)); P(box0.lip, A); K(box0.sleeve, INK);
  // shark fin
  const fin = along([[-0.85, 0.945, 0.8], [-1.3, 0.925, 0.62], [-1.8, 0.875, 0.45], [-2.08, 0.8, 0.4]]); P(plate((u, v) => { const z = lerp(-0.85, -2.08, u), [t, b] = fin(z); return [0, lerp(b, t, v), z - v * 0.05]; }, 10, 2, 0.013));
  for (const s of BOTH) {
    // sidepods: a high, wide mouth, cut away below, washing down to the floor behind
    const pod = rings([[0.44, 0.555, 0.215, 0.4, 0.635, 3.4], [0.2, 0.565, 0.245, 0.345, 0.655, 3.2], [-0.2, 0.565, 0.255, 0.275, 0.63, 3], [-0.7, 0.515, 0.245, 0.21, 0.54, 2.8], [-1.15, 0.41, 0.2, 0.17, 0.42, 2.6], [-1.6, 0.28, 0.13, 0.15, 0.31, 2.4], [-1.95, 0.19, 0.07, 0.14, 0.23, 2.2]], 20, (z, cx, w, y0, y1, n) => oval(z, s * cx, w, y0, y1, n, 0.08)), mouth = duct(pod[0], 0.86, 0.24); P(skin(pod, { ends: [false, true] })); P(mouth.lip, A); K(mouth.sleeve, INK); K(at(box(0.33, 0.012, 0.03), s * 0.555, 0.515, 0.36), COAL);
    // mirrors: a drop-shaped shell, glass behind, and two stalks into the tub
    P(skin(rings([[0.6, 0.03, 0.765, 0.8, 2], [0.585, 0.075, 0.75, 0.82, 2.4], [0.55, 0.1, 0.739, 0.832, 3], [0.527, 0.102, 0.738, 0.833, 3.4]], 5, (z, w, y0, y1, n) => oval(z, s * 0.63, w, y0, y1, n, 0, 12)), { ends: [true, false] }), A); K(skin([oval(0.5275, s * 0.63, 0.1, 0.74, 0.831, 3.4, 0, 12), oval(0.53, s * 0.63, 0.1, 0.74, 0.831, 3.4, 0, 12)], { ends: [true, false] }), '#59636e', 0, false); K(arm([s * 0.27, 0.655, 0.47], [s * 0.6, 0.755, 0.555], 0.009)); K(arm([s * 0.5, 0.62, 0.34], [s * 0.66, 0.752, 0.55], 0.008));
    // front wing: endplate curling outward, with a foot along the bottom
    P(plate((u, v) => [s * (0.9 + 0.045 * u * u - 0.018 * sin(v * PI)), lerp(0.05, 0.13 + 0.15 * sin(min(1, u * 1.5) * PI / 2), v), lerp(2.66, 2.19, u) - v * 0.04], 7, 3, 0.012), A, NOSE); K(plate((u, v) => [s * lerp(0.84, 0.945, v), 0.05 + 0.018 * sin(v * PI), lerp(2.66, 2.2, u)], 5, 3, 0.01), COAL, NOSE); K(plate((u, v) => [s * (0.062 + 0.012 * v), lerp(0.09, 0.225, v), lerp(2.6, 2.42, u)], 2, 2, 0.014), COAL, NOSE);
    P(wing([[s * 0.13, 0.0, 0, 0.115, 0, 0.01, 0.012], [s * 0.4, -0.004, 0.004, 0.14, 0, 0.012, 0.014], [s * 0.7, -0.03, 0.01, 0.135, 0, 0.012, 0.014], [s * 0.885, -0.055, 0.012, 0.115, 0, 0.01, 0.012]].map((q) => hinged([q], FLAP)[0])), B, FLAP);
    // rear wing endplates: rounded into the wing, cut in at the foot
    P(plate((u, v) => { const k = (1 - v) ** 3; return [s * (0.5 - 0.07 * k + 0.006 * sin(u * PI)), lerp(0.4, 0.925, v) + 0.02 * sin(u * PI) * v, lerp(-2.06 - 0.12 * k - 0.05 * v ** 6, -2.57 + 0.1 * k, u)]; }, 7, 7, 0.014), B);
    // wishbones, push rods, track rods and brake drums
    const [f, r] = hub, a = (p, q, w) => K(arm([s * p[0], p[1], p[2]], [s * q[0], q[1], q[2]], w)); a([0.63, 0.51, f], [0.13, 0.4, f + 0.2]); a([0.63, 0.51, f], [0.17, 0.47, f - 0.3]); a([0.63, 0.21, f], [0.12, 0.23, f + 0.22]); a([0.63, 0.21, f], [0.17, 0.215, f - 0.34]); a([0.6, 0.235, f - 0.02], [0.15, 0.44, f - 0.06], 0.011); a([0.63, 0.3, f + 0.12], [0.13, 0.3, f + 0.14], 0.01);
    a([0.63, 0.51, r], [0.17, 0.5, r + 0.34]); a([0.63, 0.51, r], [0.08, 0.42, r - 0.3]); a([0.63, 0.2, r], [0.2, 0.22, r + 0.42]); a([0.63, 0.2, r], [0.08, 0.26, r - 0.32]); a([0.6, 0.48, r + 0.05], [0.13, 0.27, r + 0.12], 0.011); a([0.63, 0.355, r], [0.06, 0.35, r], 0.02);
    for (const z of hub) K(new THREE.CylinderGeometry(0.19, 0.16, 0.1, 12).rotateZ(-s * PI / 2).translate(s * 0.6, 0.357, z), INK);
  }
  // front wing: the fixed blade, low in the middle and swept back
  P(wing([[-0.9, 2.56, 0.092, 0.2, 0.03, 0.012, 0.016], [-0.55, 2.63, 0.082, 0.25, 0.03, 0.014, 0.018], [-0.2, 2.69, 0.09, 0.27, 0.02, 0.012, 0.018], [0.2, 2.69, 0.09, 0.27, 0.02, 0.012, 0.018], [0.55, 2.63, 0.082, 0.25, 0.03, 0.014, 0.018], [0.9, 2.56, 0.092, 0.2, 0.03, 0.012, 0.016]]), A, NOSE); K(wing([[-0.89, 2.41, 0.115, 0.1, 0.18, 0.012, 0.01], [-0.45, 2.45, 0.108, 0.13, 0.16, 0.012, 0.012], [0.45, 2.45, 0.108, 0.13, 0.16, 0.012, 0.012], [0.89, 2.41, 0.115, 0.1, 0.18, 0.012, 0.01]]), COAL, NOSE);
  // rear wing: two planes, the lower one spooned, a beam wing and the post
  P(wing([[-0.495, -2.1, 0.795, 0.27, 0.1, 0.035, 0.022], [-0.3, -2.09, 0.772, 0.28, 0.12, 0.04, 0.024], [0, -2.085, 0.762, 0.285, 0.12, 0.042, 0.025], [0.3, -2.09, 0.772, 0.28, 0.12, 0.04, 0.024], [0.495, -2.1, 0.795, 0.27, 0.1, 0.035, 0.022]]), A); P(wing([-0.49, 0, 0.49].map((x) => hinged([[x, 0, 0, 0.17, 0, 0.02, 0.016]], TOP)[0])), B, TOP); K(wing([[-0.44, -2.12, 0.375, 0.17, 0.25, 0.02, 0.016], [0, -2.1, 0.35, 0.19, 0.25, 0.02, 0.016], [0.44, -2.12, 0.375, 0.17, 0.25, 0.02, 0.016]])); K(tube([[0, 0.36, -2.0], [0, 0.6, -2.03], [0, 0.82, -2.12], [0, 0.82, -2.2]], 0.017, 8)); K(at(box(0.13, 0.11, 0.3), 0, 0.31, -2.26), INK); K(at(box(0.1, 0.08, 0.02), 0, 0.3, -2.415), '#ff2020', 0, false);
  // floor: narrow in front, wide beside the pods, drawn in before the rear wheels, and the diffuser rising behind
  const edge = along([[1.05, 0.2], [0.85, 0.42], [0.6, 0.7], [0.3, 0.79], [-0.5, 0.8], [-1.0, 0.77], [-1.2, 0.6], [-1.75, 0.55]]); K(plate((u, v) => { const z = lerp(1.05, -1.75, u), [w] = edge(z), k = abs(v * 2 - 1); return [(v * 2 - 1) * w, 0.062 + 0.03 * max(0, k - 0.86) / 0.14, z]; }, 20, 10, 0.022)); K(at(box(0.3, 0.02, 0.7), 0, 0.12, 1.0));
  K(plate((u, v) => [(v * 2 - 1) * lerp(0.55, 0.5, u), 0.065 + 0.26 * u ** 1.5, lerp(-1.74, -2.42, u)], 7, 6, 0.014)); for (const x of [-0.5, -0.3, -0.12, 0.12, 0.3, 0.5]) K(plate((u, v) => [x * lerp(1.06, 1, u), lerp(0.05 + 0.06 * u, 0.07 + 0.26 * u ** 1.5, v), lerp(-1.76, -2.42, u)], 5, 1, 0.01));
  // halo: a hoop from shoulder to shoulder and one strut in front
  K(tube([[-0.27, 0.62, -0.52], [-0.335, 0.9, -0.42], [-0.345, 1.02, -0.2], [-0.315, 1.045, 0.08], [-0.19, 1.05, 0.31], [0, 1.045, 0.39], [0.19, 1.05, 0.31], [0.315, 1.045, 0.08], [0.345, 1.02, -0.2], [0.335, 0.9, -0.42], [0.27, 0.62, -0.52]], 0.029, 28)); const struts = [ready(tube([[0, 1.04, 0.38], [0, 0.95, 0.48], [0, 0.82, 0.58], [0, 0.64, 0.75]], 0.026, 10), COAL, undefined, true)];   /* on its own: whoever sits behind it may have it left out */
  // the cockpit: padding round the rim, the hole, and the seat
  K(tube([[-0.24, 0.72, -0.4], [-0.275, 0.715, -0.1], [-0.27, 0.705, 0.2], [-0.17, 0.7, 0.4], [0.17, 0.7, 0.4], [0.27, 0.705, 0.2], [0.275, 0.715, -0.1], [0.24, 0.72, -0.4]], 0.026, 18), INK, 0, false); K(at(box(0.52, 0.36, 0.8), 0, 0.42, -0.01), INK, 0, false); K(at(box(0.26, 0.16, 0.07), 0, 0.8, -0.385), INK, 0, false);
  const body = joined(paint); return { paint: body, black: joined(black), post: joined(struts), marks: stickers(body, [[0, 0, 0.56, 1.42, 0.27, 0.32, [0, 1, 0.24], [0, 0.2, -1]], ...[1, -1].flatMap((s) => [[0, s * 0.01, 0.765, -1.6, 0.27, 0.2, [s, 0, 0], [0, 1, 0]], [1, s * 0.8, 0.475, -0.12, 0.8, 0.17, [s, 0.12, 0], [0, 1, 0]], [1, s * 0.5, 0.67, -2.32, 0.4, 0.19, [s, 0, 0], [0, 1, 0]]]), [1, 0, 0.8, -2.22, 0.8, 0.17, [0, 1, -0.1], [0, 0, 1]]]) };
}

// ---------- the stock car
function stockShapes() {
  const paint = [], black = [], clear = [], P = (g, tone = LIVERY, crease = 0.6) => paint.push(ready(g, tone, 0, false, crease)), K = (g, tone = COAL, weave = true) => black.push(ready(g, tone, 0, weave)), hub = wheelSpots('stock').filter(([x]) => x > 0).map(([, z]) => z), R = CARS.stock.radius, ARCH = 0.392;
  // the lower body: z, half width, height of the shoulder, height of the middle. The arches are cut into it
  const line = along([[2.44, 0.74, 0.55, 0.565], [2.36, 0.85, 0.625, 0.645], [2.2, 0.925, 0.69, 0.715], [1.9, 0.965, 0.75, 0.78], [1.411, 0.985, 0.808, 0.842], [0.9, 0.972, 0.86, 0.892], [0.3, 0.965, 0.888, 0.912], [-0.6, 0.966, 0.905, 0.925], [-1.383, 0.985, 0.925, 0.94], [-1.75, 0.98, 0.935, 0.95], [-2.15, 0.955, 0.935, 0.95], [-2.44, 0.89, 0.9, 0.915]]), stops = new Set(); for (let i = 0; i <= 26; i++) stops.add(+lerp(2.44, -2.44, i / 26).toFixed(4));
  const low = (z) => lerp(0.15, z > 0 ? 0.17 : 0.24, max(0, abs(z) - 1.9) / 0.54); for (const c of hub) { for (const z of [...stops]) if (abs(z - c) < ARCH + 0.03) stops.delete(z); for (let i = 0; i <= 10; i++) stops.add(c + ARCH * cos((i / 10) * PI)); stops.add(c + ARCH + 0.004); stops.add(c - ARCH - 0.004); }
  const sill = (z) => { const c = hub.find((q) => abs(z - q) <= ARCH + 1e-6); return c === undefined ? low(z) : max(low(z), R + Math.sqrt(max(0, ARCH * ARCH - (z - c) ** 2))); };
  const across = (z) => { const [w, s, m] = line(z), y0 = sill(z), half = [], edge = w - 0.075; for (let i = 0; i <= 4; i++) { const y = lerp(y0, s - 0.055, i / 4), h = (y - 0.15) / (s - 0.15); half.push([w * (1 - 0.075 * (h - 0.6) ** 2), y]); } half.push([w - 0.022, s - 0.02], [edge, s]); for (const x of [min(0.83, edge * 0.94), 0.6 * edge, 0.3 * edge, 0]) half.push([x, m - (m - s) * (x / edge) ** 2]); return [...half.map(([x, y]) => [x, y, z]), ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y, z])]; };
  P(skin([...stops].sort((a, b) => b - a).map(across), { closed: false, ends: [true, true], keep: (x, y, z) => !(z < 0.56 && z > -1.5 && abs(x) < 0.82 && y > 0.85) }));
  // the greenhouse: four leaning faces and a roof. The middle of each face is glass, its frame is paint
  const edge4 = { front: [[0.84, 0.893, 0.74], [0.575, 1.258, -0.02]], back: [[0.82, 0.93, -1.66], [0.555, 1.246, -0.95]] }, faces = {
    front: (u, v) => { const q = u * 2 - 1, k = 1 - q * q, [a, b] = edge4.front; return [q * lerp(a[0], b[0], v), lerp(a[1], b[1], v) + 0.012 * k * v, lerp(a[2], b[2], v) + k * (0.11 * (1 - v) + 0.05 * v)]; },
    back: (u, v) => { const q = 1 - u * 2, k = 1 - q * q, [a, b] = edge4.back; return [q * lerp(a[0], b[0], v), lerp(a[1], b[1], v) + 0.012 * k * v, lerp(a[2], b[2], v) - k * (0.07 * (1 - v) + 0.03 * v)]; },
    side: (s) => (u, v) => { const f = u, bow = 0.03 * sin(u * PI) * (1 - v * 0.4) + 0.012 * sin(v * PI), [a, b] = edge4.front, [c, d] = edge4.back; return [s * (lerp(lerp(a[0], c[0], f), lerp(b[0], d[0], f), v) + bow), lerp(lerp(a[1], c[1], f), lerp(b[1], d[1], f), v) + 0.014 * sin(u * PI) * v, lerp(lerp(a[2], c[2], f), lerp(b[2], d[2], f), v)]; },
    roof: (u, v) => { const q = u * 2 - 1, k = 1 - q * q, [, a] = edge4.front, [, b] = edge4.back; return [q * lerp(a[0], b[0], v) * (1 + 0.03 * sin(v * PI)), lerp(a[1], b[1], v) + 0.012 * k + 0.02 * sin(v * PI) * (0.7 + 0.3 * k), lerp(a[2] + 0.05 * k, b[2] - 0.03 * k, v)]; } };
  const face = (f, us, vs, see) => { const net = [[], []]; for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) { const w = see(i, j); if (w === 2) continue; net[w].push([i, j]); } net.forEach((cells, w) => { if (!cells.length) return; const pts = us.flatMap((u) => vs.map((v) => f(u, v))), id = (i, j) => i * vs.length + j, I = cells.flatMap(([i, j]) => { const a = id(i, j), b = id(i + 1, j), c = id(i, j + 1), d = id(i + 1, j + 1); return [a, b, c, b, d, c]; }), g = shape(pts, I); if (w) clear.push(ready(g, '#ffffff', 0, false, 1)); else P(g, LIVERY, 1); }); };
  const across1 = [0, 0.055, 0.2, 0.35, 0.5, 0.65, 0.8, 0.945, 1], up = [0, 0.05, 0.35, 0.65, 0.93, 1], mid = (n, m) => (i, j) => (i > 0 && i < n && j > 0 && j < m ? 1 : 0); face(faces.front, across1, up, mid(7, 4)); face(faces.back, across1, up, mid(7, 4)); face(faces.roof, across1, [0, 0.12, 0.3, 0.5, 0.7, 0.88, 1], () => 0);
  // left is the driver's window: open, as the rules have it
  for (const s of BOTH) face(faces.side(s), [0, 0.07, 0.2, 0.33, 0.45, 0.5, 0.62, 0.74, 0.84, 1], up, (i, j) => (j === 0 || j === 4 || i === 0 || i === 4 || i === 8 ? 0 : i < 4 && s > 0 ? 2 : 1));
  // what is black: floor, splitter, wheel wells, grille, skirts, spoiler, diffuser and exhausts
  K(plate((u, v) => { const z = lerp(2.4, -2.36, u); return [(v * 2 - 1) * (hub.some((c) => abs(z - c) < 0.42) ? 0.6 : line(z)[0] * 0.95), 0.14, z]; }, 24, 2, 0.03)); K(plate((u, v) => { const q = v * 2 - 1; return [q * 0.93, 0.085, lerp(2.45 - 0.19 * abs(q) ** 3, 2.1, u)]; }, 1, 12, 0.022)); for (const s of BOTH) K(at(box(0.03, 0.05, 1.85), s * 0.945, 0.135, 0.01));
  for (const s of BOTH) for (const z of hub) { K(new THREE.CylinderGeometry(ARCH + 0.004, ARCH + 0.004, 0.37, 12, 1, true, 0, PI).rotateZ(PI / 2).rotateX(-PI / 2).rotateX(0).translate(s * 0.775, R, z), INK, false); K(new THREE.CircleGeometry(ARCH, 14).rotateY(PI / 2).translate(s * 0.6, R, z), INK, false); K(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 12).rotateZ(PI / 2).translate(s * 0.65, R, z), INK); K(arm([s * 0.66, 0.24, z], [s * 0.3, 0.22, z + 0.16], 0.016)); K(arm([s * 0.66, 0.24, z], [s * 0.3, 0.22, z - 0.16], 0.016)); }
  const front = (y, w, h, z = 2.447, c = INK) => K(plate((u, v) => { const q = v * 2 - 1; return [q * w, lerp(y - h / 2, y + h / 2, u), z]; }, 1, 6, 0.012), c); front(0.29, 0.6, 0.15); front(0.46, 0.4, 0.075); for (const y of [0.255, 0.29, 0.325]) front(y, 0.59, 0.008, 2.456, '#3a3c44'); front(0.375, 0.68, 0.016, 2.452, COAL);
  P(plate((u, v) => { const q = v * 2 - 1; return [q * 0.86, 0.925 + 0.17 * u, -2.405 - 0.06 * u - 0.03 * (1 - q * q)]; }, 1, 8, 0.012), B); for (const x of [-0.5, 0, 0.5]) K(arm([x, 0.93, -2.3], [x, 1.03, -2.455], 0.008)); K(plate((u, v) => [(v * 2 - 1) * 0.72, 0.13 + 0.16 * u, lerp(-2.0, -2.45, u)], 3, 4, 0.014)); for (const x of [-0.5, -0.17, 0.17, 0.5]) K(plate((u, v) => [x, lerp(0.1, 0.13 + 0.16 * u, v), lerp(-2.02, -2.45, u)], 2, 1, 0.01)); K(at(box(1.2, 0.09, 0.015), 0, 0.39, -2.447), INK); for (const s of BOTH) K(new THREE.CylinderGeometry(0.045, 0.045, 0.16, 8, 1, true).rotateZ(PI / 2).translate(s * 0.93, 0.155, -0.6), '#6d7078', false);
  // lamps, dark until something lights them
  for (const s of BOTH) { K(at(box(0.36, 0.1, 0.05).rotateY(s * 0.62), s * 0.77, 0.545, 2.375), INK); K(at(box(0.26, 0.05, 0.05).rotateY(s * 0.62), s * 0.775, 0.55, 2.385), '#fff3d0', false); K(at(box(0.44, 0.12, 0.02), s * 0.6, 0.76, -2.445), INK); K(at(box(0.4, 0.07, 0.02), s * 0.6, 0.76, -2.452), '#c81414', false); }
  // mirrors on short stalks at the foot of the windscreen
  for (const s of BOTH) { P(skin(rings([[0.63, 0.035, 0.935, 0.965, 2], [0.6, 0.075, 0.91, 0.985, 2.6], [0.55, 0.085, 0.905, 0.99, 3]], 4, (z, w, y0, y1, n) => oval(z, s * 0.945, w, y0, y1, n, 0, 12)), { ends: [true, false] }), A); K(skin([oval(0.551, s * 0.945, 0.082, 0.908, 0.987, 3, 0, 12), oval(0.555, s * 0.945, 0.082, 0.908, 0.987, 3, 0, 12)], { ends: [true, false] }), '#59636e', false); K(arm([s * 0.8, 0.88, 0.6], [s * 0.92, 0.935, 0.59], 0.014)); }
  // inside: the cage, the seat and the dash
  K(at(box(1.6, 0.05, 1.9), 0, 0.2, -0.4), '#2b2d35'); K(at(box(1.5, 0.15, 0.08), 0, 0.78, 0.61), INK); K(at(box(1.62, 0.7, 0.03), 0, 0.55, -1.0), INK); K(at(box(1.62, 0.03, 0.62), 0, 0.89, -1.32), INK); K(at(box(0.5, 0.62, 0.1).rotateX(-0.2), 0.36, 0.55, -0.78), '#a3262e', false); K(at(box(0.5, 0.1, 0.5), 0.36, 0.3, -0.5), '#a3262e', false); const steel = '#aeb1ba', bar = (...p) => K(tube(p, 0.022, 8, 6), steel, false); bar([-0.66, 0.25, -0.9], [-0.6, 0.9, -0.9], [-0.5, 1.18, -0.9], [0, 1.215, -0.9], [0.5, 1.18, -0.9], [0.6, 0.9, -0.9], [0.66, 0.25, -0.9]); for (const s of BOTH) bar([s * 0.51, 1.19, -0.88], [s * 0.53, 1.2, -0.45], [s * 0.54, 1.19, -0.03], [s * 0.74, 0.92, 0.55]); K(arm([-0.6, 0.72, -0.9], [0.6, 0.72, -0.9], 0.02), steel, false);
  const body = joined(paint); return { paint: body, black: joined(black), glass: joined(clear), marks: stickers(body, [...[1, -1].flatMap((s) => [[0, s * 0.98, 0.53, -0.25, 0.7, 0.54, [s, 0.04, 0], [0, 1, 0]], [1, s * 0.98, 0.65, -2.05, 0.5, 0.18, [s, 0.05, 0], [0, 1, 0]]]), [0, 0, 1.3, -0.47, 0.8, 0.76, [0, 1, 0], [-1, 0, 0]], [1, 0, 0.87, 1.42, 0.95, 0.6, [0, 1, 0.07], [0, 0.07, -1]], [1, 0, 0.585, -2.445, 0.72, 0.16, [0, 0, -1], [0, 1, 0]]]) };
}
export const shapesOf = (kind) => once(`shapes-${kind}`, kind === 'grand' ? grandShapes : stockShapes);
/** Where the lamps sit: [x, y, z, width, height, turn], for whoever lights them. */
export const LAMPS = { grand: { rear: [[0, 0.3, -2.428, 0.09, 0.07, 0], [-0.504, 0.66, -2.575, 0.018, 0.22, 0], [0.504, 0.66, -2.575, 0.018, 0.22, 0]], front: [] }, stock: { rear: [[-0.6, 0.76, -2.458, 0.38, 0.06, 0], [0.6, 0.76, -2.458, 0.38, 0.06, 0]], front: [[-0.79, 0.55, 2.405, 0.24, 0.045, -0.62], [0.79, 0.55, 2.405, 0.24, 0.045, 0.62]] } };

// ---------- what everything is made of: one of each for every car on the track
/** A small picture of woven fiber: relief and roughness in one. */
const weave = () => once('weave', () => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) { const over = (x + y) % 4 < 2, s = g.createLinearGradient(x * 16, y * 16, over ? x * 16 + 16 : x * 16, over ? y * 16 : y * 16 + 16); s.addColorStop(0, '#707070'); s.addColorStop(0.5, over ? '#f0f0f0' : '#c4c4c4'); s.addColorStop(1, '#707070'); g.fillStyle = s; g.fillRect(x * 16, y * 16, 16, 16); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t; });
/** The face of every wheel: five dark spokes, a lock nut in the middle, shade under the rim. */
const rimPicture = () => once('rim', () => { const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), disc = (r, f) => { g.fillStyle = f; g.beginPath(); g.arc(128, 128, r, 0, PI * 2); g.fill(); }, glow = (r0, r1, list) => { const q = g.createRadialGradient(128, 128, r0, 128, 128, r1); list.forEach(([t, s]) => q.addColorStop(t, s)); return q; }; g.fillStyle = '#5b5e66'; g.fillRect(0, 0, 256, 256); disc(127, glow(104, 127, [[0, '#24262b'], [0.45, '#7d818b'], [0.7, '#a4a8b2'], [1, '#3a3c42']])); disc(108, glow(20, 108, [[0, '#08080a'], [0.7, '#050506'], [1, '#000000']]));
  for (let i = 0; i < 5; i++) { g.save(); g.translate(128, 128); g.rotate((i / 5) * PI * 2); const s = g.createLinearGradient(-20, 0, 20, 0); s.addColorStop(0, '#2c2e34'); s.addColorStop(0.42, '#858993'); s.addColorStop(0.56, '#70747d'); s.addColorStop(1, '#1d1e22'); g.fillStyle = s; g.beginPath(); g.moveTo(-15, -18); g.quadraticCurveTo(-8, -62, -21, -110); g.lineTo(21, -110); g.quadraticCurveTo(8, -62, 15, -18); g.closePath(); g.fill(); g.restore(); }
  disc(127, glow(70, 112, [[0, 'rgba(0,0,0,0)'], [0.75, 'rgba(0,0,0,.18)'], [0.97, 'rgba(0,0,0,.62)'], [1, 'rgba(0,0,0,0)']])); disc(31, '#1a1b1f'); disc(28, '#5d616a'); disc(20, '#141518'); g.fillStyle = '#c3c7d0'; g.beginPath(); for (let i = 0; i < 6; i++) g.lineTo(128 + cos((i / 6) * PI * 2) * 15, 128 + sin((i / 6) * PI * 2) * 15); g.closePath(); g.fill(); disc(6, '#202227'); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; });

const SHAPE = (kind) => `attribute vec2 mark; attribute vec4 dent; attribute vec2 mods; varying float vDirt;
float knock(vec3 p){ return sin(p.x*9.1+p.z*5.3)*sin(p.y*11.7+p.z*7.9)*.6+sin(p.x*19.+p.y*23.+p.z*17.)*.4; }
void tip(inout vec3 p, inout vec3 n, vec2 h, float a){ float c=cos(a), s=sin(a); p.yz-=h; p.yz=vec2(p.y*c-p.z*s,p.y*s+p.z*c)+h; n.yz=vec2(n.y*c-n.z*s,n.y*s+n.z*c); }
void bend(inout vec3 p, inout vec3 n){ vDirt=0.;
${kind === 'grand' ? `if(mark.y>1.5&&mark.y<2.5) tip(p,n,vec2(${HINGE[FLAP]}),-.42+.36*mods.x); if(mark.y>2.5) tip(p,n,vec2(${HINGE[TOP]}),.62*(1.-mods.x)-.05);
if(mark.y>.5&&mark.y<2.5){ if(dent.x>=.5){ p=vec3(0.,.3,1.); return; } float a=dent.x*.12; p.xy=vec2(p.x*cos(a)-p.y*sin(a),p.x*sin(a)+p.y*cos(a)); }` : ''}
if(dent.x+dent.y+dent.z+dent.w>0.){ float L=${kind === 'grand' ? '2.7' : '2.45'}, q=knock(p), f=max(0.,(p.z-.9)/(L-.9)), b=max(0.,(-p.z-1.)/(L-1.)), l=max(0.,p.x), r=max(0.,-p.x), y=p.y;
 p.z-=dent.x*f*f*(.62+.3*q); p.y+=dent.x*f*(.12*q+(y>.5?.1*sin(f*3.1416):0.)); p.z+=dent.y*b*b*(.5+.28*q); p.y+=dent.y*b*.1*q; float e=1.-.35*abs(p.z)/L; p.x+=(dent.w*r*r-dent.z*l*l)*(.24+.2*q)*e; p.y=max(.05,p.y); vDirt=min(.75,(dent.x*f+dent.y*b+dent.z*l*.8+dent.w*r*.8)*(.55+.5*max(0.,q))); } }`;
const BENT = '\n#include <beginnormal_vertex>\nvec3 bentAt=position; bend(bentAt,objectNormal);', CRUSHED = '#include <normal_fragment_begin>\n{ vec3 fn=normalize(cross(dFdx(vViewPosition),dFdy(vViewPosition))); if(dot(fn,normal)<0.) fn=-fn; normal=normalize(mix(normal,fn,clamp(vDirt*1.6,0.,.85))); }';
/** Teaches a material to bend with the car. more: what else to put into it. */
function bends(m, kind, name, more = (s) => s) {
  m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SHAPE(kind)}`).replace('#include <beginnormal_vertex>', BENT).replace('#include <begin_vertex>', 'vec3 transformed=bentAt;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vDirt;').replace('#include <normal_fragment_begin>', CRUSHED); more(s); }; m.customProgramCacheKey = () => `car-${name}-${kind}`; return m;
}
/** The schemes: how much of the second color there is at a place on the body. One clean line each, at any distance. */
const SCHEME = { grand: 'float scheme(vec3 p,float art){ float side=smoothstep(.20,.30,abs(p.x)); float k=edge(p.z-2.02-(p.y-.3)*.5); k=max(k,edge(-1.02-p.z-(p.y-.55)*1.1)); k=max(k,side*edge(.335-p.z*.13-p.y+.05*sin(p.z*2.2))*step(p.z,.44)); return k; }',
  stock: 'float scheme(vec3 p,float art){ float skirt=edge(.36-p.z*.035-p.y); if(art<.5) return skirt; if(art<1.5) return edge(p.z-.95-(p.y-.5)*.7); if(art<2.5) return max(skirt,edge(p.y-.70)*edge(.70-abs(p.x))*max(edge(p.z-.70),edge(-1.70-p.z))); if(art<3.5){ float f=fract((p.z+p.y*.75+6.)/2.7), w=fwidth((p.z+p.y*.75)/2.7); return clamp((.25-abs(f-.5))/max(w,1e-4)+.5,0.,1.); } return edge(-.85+(p.y-.5)*.9-p.z); }' };
const paintMat = (kind, sky = false) => TSL.usable() ? TSL.carPaint(kind, sky) : bends(shine(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: sky ? 0.36 : 0.3, metalness: sky ? 0.28 : 0.2, side: THREE.DoubleSide }), 1.1), kind, `paint-${sky}`, (s) => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 toneA; attribute vec3 toneB; varying vec3 vO, vA, vB; varying float vSlot, vArt;').replace('vec3 transformed=bentAt;', 'vec3 transformed=bentAt; vO=position; vA=toneA; vB=toneB; vSlot=mark.x; vArt=mods.y;');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vO, vA, vB; varying float vSlot, vArt; float vStripe=0.; float edge(float d){ return clamp(d/max(fwidth(d),1e-4)+.5,0.,1.); } ${SCHEME[kind]}`)
    .replace('#include <color_fragment>', `#include <color_fragment>\n{ float k=scheme(vO,vArt); vStripe=vSlot>2.5?k:vSlot>1.5?1.:0.; if(vSlot>2.5) diffuseColor.rgb=mix(vA,vB,k); else if(vSlot>1.5) diffuseColor.rgb=vB; else if(vSlot>.5) diffuseColor.rgb=vA;${sky ? ' float flake=.97+.06*fract(sin(dot(floor(vO*260.),vec3(12.9898,78.233,37.719)))*43758.5453); diffuseColor.rgb*=flake;' : ''} diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.06),vDirt); }`);
  if (!sky) return;
  s.fragmentShader = s.fragmentShader
    .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.33+.09*vStripe,.84,clamp(vDirt*1.3,0.,1.));')
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=mix(.32-.12*vStripe,.06,clamp(vDirt*1.3,0.,1.));')
    .replace('#include <opaque_fragment>', `{ float coat=(1.-clamp(vDirt*1.45,0.,.96))*mix(1.,.78,vStripe), ccR=mix(.048,.38,clamp(vDirt*1.3,0.,1.)), nv=saturate(dot(geometryNormal,geometryViewDir)), fcc=(.04+.96*pow(1.-nv,5.))*coat;
      vec3 ccInd=vec3(0.), ccDir=vec3(0.);
      #ifdef USE_ENVMAP
       ccInd=getIBLRadiance(geometryViewDir,geometryNormal,ccR);
      #endif
      #if NUM_DIR_LIGHTS > 0
       vec3 ld=directionalLights[0].direction, h=normalize(ld+geometryViewDir); float nl=saturate(dot(geometryNormal,ld)), nh=saturate(dot(geometryNormal,h)), vh=saturate(dot(geometryViewDir,h));
       ccDir=directionalLights[0].color*(nl*(.04+.96*pow(1.-vh,5.))*min(D_GGX(ccR*ccR,nh),42.)/max(4.*nv*nl,.22));
      #endif
      outgoingLight=outgoingLight*(1.-fcc*.72)+ccInd*fcc+ccDir*coat; }\n#include <opaque_fragment>`);
});
const carbonMat = (kind, sky = false) => TSL.usable() ? TSL.carCarbon(kind, sky, weave()) : bends(shine(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0.1, bumpMap: weave(), bumpScale: 0.6, roughnessMap: weave(), side: THREE.DoubleSide }), 0.9), kind, `carbon-${sky}`, (s) => {
  if (!sky) return;
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vWeave;').replace('vec3 transformed=bentAt;', 'vec3 transformed=bentAt; vO=position; vWeave=step(1e-4,abs(uv.x)+abs(uv.y));');
  s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vO; varying float vWeave; float vTrim=0.;')
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      { float lum=dot(diffuseColor.rgb,vec3(.3,.6,.1)), colSpan=abs(diffuseColor.r-diffuseColor.b), pat=.9+.2*sin(vO.z*3.9+vO.x*5.3)*cos(vO.y*6.1-vO.z*2.1);
        vTrim=vWeave>.5?1.:colSpan<.05&&lum>.06?2.:lum<.006?0.:3.;
        roughnessFactor=vTrim>.5&&vTrim<1.5?clamp((.22+.36*roughnessFactor)*pat,0.16,0.72):vTrim>1.5&&vTrim<2.5?clamp(.22+.08*pat,.16,.36):vTrim<.5?.90:.66;
        roughnessFactor=mix(roughnessFactor,.86,clamp(vDirt*1.2,0.,1.)); }`)
    .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor=vTrim>1.5&&vTrim<2.5?.84:vTrim>.5&&vTrim<1.5?.16:.03;')
    .replace('#include <opaque_fragment>', `{ if(vTrim>.5&&vTrim<1.5){ float nv=saturate(dot(geometryNormal,geometryViewDir)), fc=(.035+.52*pow(1.-nv,5.))*(1.-clamp(vDirt*1.4,0.,1.));
      #ifdef USE_ENVMAP
       outgoingLight=outgoingLight*(1.-fc*.45)+getIBLRadiance(geometryViewDir,geometryNormal,.16)*fc;
      #endif
      } }\n#include <opaque_fragment>`);
});
const glassMat = (kind, sky = false) => TSL.usable() ? TSL.carGlass(kind) : bends(shine(new THREE.MeshStandardMaterial({ color: '#0e151b', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.6, side: THREE.DoubleSide, depthWrite: false }), 1.25), kind, `glass-${sky}`, (s) => {
  if (!sky) return;
  s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float nv=saturate(dot(geometryNormal,geometryViewDir)), gf=.06+.94*pow(1.-nv,4.2); diffuseColor.a=clamp(mix(.34,.92,gf),0.,1.); }\n#include <opaque_fragment>');
});
const shadeMat = (kind) => { if (TSL.usable()) return TSL.carShadeOf(kind);   // the same bend as the car, for the shadow pass (item 2)
  const m = new THREE.MeshDepthMaterial({ side: THREE.DoubleSide }); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${SHAPE(kind)}`).replace('#include <begin_vertex>', 'vec3 transformed=position; vec3 spare=vec3(0.,1.,0.); bend(transformed,spare);'); }; m.customProgramCacheKey = () => `car-shade-${kind}`; return m; };
const marksMat = (sheet, kind) => TSL.usable() ? TSL.carMarks(sheet, kind) : bends(new THREE.MeshStandardMaterial({ map: sheet.t, transparent: true, alphaTest: 0.05, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false }), kind, `marks-${sheet.row.toFixed(6)}`, (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 cell; attribute float word; const float rowDown=${sheet.row.toFixed(6)};`).replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2(cell.x+uv.x*cell.z,cell.y+uv.y*cell.w-word*rowDown);'); });
/** Light from the whole sky instead of gloss alone, for the realistic look. */
const inSky = (m, k) => { if (m.defines && 'GLOSS_ONLY' in m.defines) { delete m.defines.GLOSS_ONLY; } if (m.userData) m.userData.glossOnly = false; m.envMapIntensity = k; return m; };

// ---------- wheels
const WIDE = { grand: 0.33, stock: 0.3 }, RIM = 0.236;
/** A tire with round shoulders and a set-back rim on both sides, 18 corners round. Two groups: rubber, then the picture of the rim. */
export const wheelGeo = (kind) => once(`wheel-${kind}`, () => {
  const R = CARS[kind].radius, h = WIDE[kind] / 2, side = [[RIM, h - 0.034], [RIM + 0.006, h - 0.006], [RIM + 0.03, h + 0.002], [lerp(RIM, R, 0.62), h + 0.003], [R - 0.022, h - 0.01], [R - 0.006, h - 0.03], [R, h - 0.062]], pts = [...side.map(([r, y]) => [r, -y]), ...[...side].reverse()].map(([r, y]) => new THREE.Vector2(r, y)), tire = new THREE.LatheGeometry(pts, 18).rotateZ(-PI / 2), faces = BOTH.map((s) => new THREE.CircleGeometry(RIM + 0.004, 18).rotateY((s * PI) / 2).translate(s * (h - 0.032), 0, 0)); return mergeGeometries([tire, mergeGeometries(faces)], true);
});
const rubberMat = (spin = false) => once(`rubber-${!!spin}`, () => {
  const m = new THREE.MeshStandardMaterial({ color: '#1c1c1e', roughness: 0.88, metalness: 0, side: THREE.DoubleSide }); if (!spin) return m;
  if (TSL.usable()) return TSL.carRubber();
  inSky(m, 0.75); m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float turning; varying vec3 vTire; varying float vTurn;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTire=position; vTurn=turning;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vTire; varying float vTurn; float vSide=0.;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        { float r=length(vTire.yz), ax=abs(vTire.x), ang=atan(vTire.y,vTire.z); vSide=smoothstep(.105,.142,ax);
          float scuff=(1.-vSide)*(.92+.14*sin(ax*95.)*cos(ang*14.)*(1.-.85*vTurn)), rib=vSide*smoothstep(.005,.0,abs(r-.282))*0.18;
          diffuseColor.rgb*=mix(.84*scuff,1.06+rib,vSide); }`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor=mix(.74-.08*vTurn,.48,vSide);');
  }; m.customProgramCacheKey = () => 'car-rubber-spin'; return m;
});
/** spin: the wheels say how fast they turn and how hot their brakes are. Fast spokes run into one another, and the glow shows between them. */
const rimMat = (kind, spin) => once(`rim-${kind}-${!!spin}`, () => { const m = new THREE.MeshStandardMaterial({ map: rimPicture(), color: kind === 'stock' ? '#ffffff' : '#aeb2bc', roughness: spin ? 0.28 : 0.42, metalness: spin ? 0.76 : 0.55 }); if (!spin) return m;
  if (TSL.usable()) return TSL.carRim(kind, rimPicture());
  inSky(shine(m, 1.15), 1.15); m.onBeforeCompile = (s) => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float turning; attribute vec3 heat; varying float vTurn; varying vec3 vHeat;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvTurn=turning; vHeat=heat;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vTurn; varying vec3 vHeat;').replace('#include <map_fragment>', `vec4 face=texture2D(map,vMapUv); vec2 from=vMapUv-.5; if(vTurn>.015){ vec3 sum=face.rgb*1.4; float wSum=1.4; for(int i=1;i<=4;i++){ float fi=float(i), w=1.36-fi*.22, a=fi*.157*vTurn, c=cos(a), n=sin(a); sum+=(texture2D(map,.5+mat2(c,n,-n,c)*from).rgb+texture2D(map,.5+mat2(c,-n,n,c)*from).rgb)*w; wSum+=2.*w; } face.rgb=sum/wSum; } diffuseColor*=face;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ float r=length(from), open=1.-smoothstep(.04,.24,max(face.r,face.g)*(1.-.38*vTurn)), disc=smoothstep(.13,.175,r)*(1.-smoothstep(.34,.405,r)), slot=.8+.2*sin(r*185.)*(1.-.55*vTurn), pad=1.+.65*smoothstep(.12,.92,normalize(from+1e-5).x); totalEmissiveRadiance+=vHeat*open*disc*slot*pad; }'); }; m.customProgramCacheKey = () => 'car-rim-spin'; return m; });
export const wheelMats = (kind, spin = false) => [rubberMat(spin), rimMat(kind, spin)];
/** The colored ring on the side of a tire. */
export const bandGeo = (kind) => once(`band-${kind}`, () => { const g = kind === 'grand', r = lerp(RIM, CARS[kind].radius, 0.6), w = g ? 0.011 : 0.006; return mergeGeometries(BOTH.map((s) => new THREE.RingGeometry(r - w, r + w, 36).rotateY((s * PI) / 2).translate(s * (WIDE[kind] / 2 + 0.0065), 0, 0))); });
/** Where the wheels are, seen from the middle of the car: [x, z]. Left is plus x. */
export const wheelSpots = (kind) => { const c = CARS[kind], a = c.base * c.rear, b = c.base - a, h = (kind === 'grand' ? c.track : 1.66) / 2; return [[h, a], [-h, a], [h, -b], [-h, -b]]; };

// ---------- the whole field
/** All cars of one kind in a scene. cars: what each looks like, first: their first place on the sheet of numbers, sky: light them with the whole sky. */
export class Fleet {
  constructor(kind, cars, sheet, scene, { first = 0, sky = false } = {}) {
    const n = cars.length, S = shapesOf(kind), list = (size) => new THREE.InstancedBufferAttribute(new Float32Array(n * size), size); this.kind = kind; this.dent = list(4); this.mods = list(2); this.toneA = list(3); this.toneB = list(3); this.cell = list(4); for (const a of [this.dent, this.mods]) a.setUsage(THREE.DynamicDrawUsage);
    cars.forEach((c, i) => { C.set(c.a); this.toneA.setXYZ(i, C.r, C.g, C.b); C.set(c.b); this.toneB.setXYZ(i, C.r, C.g, C.b); this.mods.setXY(i, 0, c.art ?? 0); const [u0, v0, u1, v1] = sheet.uv(first + i, false); this.cell.setXYZW(i, u0, v0, u1 - u0, v1 - v0); });
    const add = (geo, mat, cast, get, extra = {}) => { const g = share(geo);
      // One buffer for the fixed shape leaves room for each car's colours, dents and number on eight-buffer devices.
      if (TSL.usable()) { const keys = Object.keys(g.attributes), packed = interleaveAttributes(keys.map((k) => g.attributes[k])); keys.forEach((k, i) => g.setAttribute(k, packed[i])); }
      g.setAttribute('dent', this.dent); g.setAttribute('mods', this.mods); for (const [k, a] of Object.entries(extra)) g.setAttribute(k, a); const m = new THREE.InstancedMesh(g, mat, n); m.castShadow = cast; m.receiveShadow = get; m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, ZERO); scene.add(m); return m; }, mat = (k, f, gloss) => { const m = once(`${k}-${kind}-${sky}`, () => f(kind, sky)); return sky ? inSky(m, gloss) : m; };
    this.paint = add(S.paint, mat('paint', paintMat, 1.2), true, true, { toneA: this.toneA, toneB: this.toneB }); this.paint.customDepthMaterial = once(`shade-${kind}`, () => shadeMat(kind)); this.black = add(S.black, mat('carbon', carbonMat, 0.95), false, true); this.marks = add(S.marks, marksMat(sheet, kind), false, true, { cell: this.cell }); this.marks.renderOrder = 1; this.glass = S.glass ? add(S.glass, mat('glass', glassMat, 1.3), false, false) : null; if (this.glass) this.glass.renderOrder = 5; this.post = S.post ? add(S.post, mat('carbon', carbonMat, 0.95), false, true) : null; this.all = [this.paint, this.black, this.marks]; this.cars = cars.map((_, i) => new Car(this, i));
  }
}
/** One car of a fleet. root stands on the road, tilt leans; whatever belongs in the car hangs on tilt. Call place() when both are right. */
export class Car {
  constructor(fleet, i) { this.fleet = fleet; this.i = i; this.kind = fleet.kind; this.root = new THREE.Group(); this.tilt = new THREE.Group(); this.root.add(this.tilt); this.dent = [0, 0, 0, 0, 0]; const car = this, own = new THREE.Matrix4(); this.at = own; const part = (mesh) => (mesh ? { on: true, get visible() { return this.on; }, set visible(v) { if (v === this.on) return; this.on = v; mesh.setMatrixAt(car.i, v ? own : ZERO); mesh.instanceMatrix.needsUpdate = true; } } : null); this.glass = part(fleet.glass); this.post = part(fleet.post); }
  place(on = true) { if (on) { this.root.updateMatrix(); this.tilt.updateMatrix(); this.at.multiplyMatrices(this.root.matrix, this.tilt.matrix); } else this.at.copy(ZERO); for (const m of this.fleet.all) { m.setMatrixAt(this.i, this.at); m.instanceMatrix.needsUpdate = true; } for (const k of ['glass', 'post']) if (this[k]) { this.fleet[k].setMatrixAt(this.i, this[k].on ? this.at : ZERO); this.fleet[k].instanceMatrix.needsUpdate = true; } }
  /** Bend the metal. The same knocks always give the same shape, so every screen on a LAN shows the same wreck. */
  crumple(d) { if (d.every((v, i) => v === this.dent[i])) return; this.dent = [...d]; this.fleet.dent.setXYZW(this.i, d[0], d[1], d[2], d[3]); this.fleet.dent.needsUpdate = true; if (this.glass) this.glass.visible = d[0] + d[1] + d[2] + d[3] < 1.9; }
  /** Wings that lie flat on the straights: 0 closed, 1 open. */
  wings(w) { const m = this.fleet.mods; if (abs(m.getX(this.i) - w) < 1e-4) return; m.setX(this.i, w); m.needsUpdate = true; }
}
