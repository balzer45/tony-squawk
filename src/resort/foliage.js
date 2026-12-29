// Trees, palms, pines and hedges out of leaves: many small cards with real gaps between the leaves, lit as if the whole crown were one round thing.
import * as THREE from 'three';
import { PART, stuff } from './real.js';
import * as TSL from '../render/tsl/index.js';
const { sin, cos, PI, hypot: hyp } = Math, TAU = PI * 2;
let sheet = null;
/** Four pictures of leaves: a broad-leaved twig, a palm frond, a spray of needles, small round hedge leaves. */
function leaves() {
  if (sheet) return sheet; const c = document.createElement('canvas'), W = 512; c.width = c.height = W * 2; const g = c.getContext('2d'); let s = 77; const R = () => (s = (s * 16807) % 2147483647) / 2147483647, gray = (v) => `rgb(${v | 0},${v | 0},${v | 0})`;
  const leaf = (x, y, a, l, w, v) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = gray(v); g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(l * 0.45, -w, l, 0); g.quadraticCurveTo(l * 0.45, w, 0, 0); g.fill(); g.strokeStyle = gray(v * 1.16); g.lineWidth = 1.2; g.beginPath(); g.moveTo(0, 0); g.lineTo(l * 0.9, 0); g.stroke(); g.restore(); };
  for (let i = 0; i < 620; i++) { const u = i / 620, r = Math.sqrt(R()) * 212 * (1 - u * 0.12), a = R() * TAU; leaf(256 + cos(a) * r, 256 + sin(a) * r, a + (R() - 0.5) * 2.2, 26 + R() * 22, 7 + R() * 5, 96 + u * 110 + R() * 40); }
  { g.save(); g.translate(W, 0); g.strokeStyle = gray(150); g.lineWidth = 7; g.beginPath(); g.moveTo(256, 508); g.lineTo(256, 20); g.stroke(); for (let i = 0; i < 74; i++) for (const q of [-1, 1]) { const t = i / 74, y = 470 - t * 452, l = 226 * sin(PI * (0.16 + 0.8 * (1 - t))) ** 0.7; leaf(256, y, q > 0 ? -0.62 - t * 0.5 + (R() - 0.5) * 0.12 : PI + 0.62 + t * 0.5 + (R() - 0.5) * 0.12, l, 6.5, 120 + R() * 90); } g.restore(); }
  { g.save(); g.translate(0, W); g.strokeStyle = gray(96); for (let b = 0; b < 15; b++) { const t = b / 15, y = 496 - t * 440; for (const q of [-1, 1]) { const l = 236 * (1 - t * 0.72), x1 = 256 + q * l, y1 = y - l * 0.24; g.lineWidth = 4; g.beginPath(); g.moveTo(256, y); g.lineTo(x1, y1); g.stroke(); for (let k = 0; k < 34; k++) { const u = k / 34; for (const e of [-1, 1]) leaf(256 + (x1 - 256) * u, y + (y1 - y) * u, (q > 0 ? -0.24 : PI + 0.24) + e * (0.75 + R() * 0.3), 22 + R() * 12, 2.6, 110 + R() * 110); } } } g.lineWidth = 8; g.beginPath(); g.moveTo(256, 510); g.lineTo(256, 40); g.stroke(); g.restore(); }
  { g.save(); g.translate(W, W); for (let i = 0; i < 1500; i++) { const u = i / 1500, r = Math.sqrt(R()) * 238, a = R() * TAU; leaf(256 + cos(a) * r, 256 + sin(a) * r, R() * TAU, 13 + R() * 11, 5 + R() * 3, 84 + u * 120 + R() * 44); } g.restore(); }
  sheet = new THREE.CanvasTexture(c); sheet.colorSpace = THREE.SRGBColorSpace; sheet.anisotropy = 4; return sheet;
}
/** Cards into one geometry. Each card: corner a, sides u and v, which picture, normal, shade. */
function cards(list) {
  const p = [], n = [], t = [], c = [], I = []; for (const { a, u, v, cell, N, dark, bend } of list) { const o = p.length / 3, k = bend ? 4 : 1, X = (cell % 2) * 0.5, Y = cell < 2 ? 0.5 : 0; for (let j = 0; j <= k; j++) for (let i = 0; i <= 1; i++) { const f = j / k, w = bend ? bend(f) : [0, 0, 0]; for (let q = 0; q < 3; q++) { p.push(a[q] + u[q] * i + v[q] * f + w[q]); n.push(N[q]); c.push(dark); } t.push(X + 0.006 + i * 0.488, Y + 0.006 + f * 0.488); } for (let j = 0; j < k; j++) { const b = o + j * 2; I.push(b, b + 1, b + 3, b, b + 3, b + 2); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setIndex(I); return g;
}
const unit = (a) => { const l = hyp(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** A ball of twigs, radius 1. */
function crown(n, size, cell, low = -0.75) { const L = []; for (let i = 0; i < n; i++) { const y = 1 - ((i + 0.5) / n) * (1 - low), r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996, d = [cos(a) * r, y, sin(a) * r], q = 0.8 + 0.16 * sin(i * 7.3), P = d.map((v) => v * q), tilt = unit([d[0] + 0.7 * sin(i * 3.1), d[1] + 0.7 * sin(i * 5.7), d[2] + 0.7 * cos(i * 4.3)]), u0 = unit(cross(tilt, Math.abs(tilt[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0])), v0 = cross(u0, tilt), s = size * (0.82 + 0.36 * ((i * 0.618) % 1)), u = u0.map((v) => v * s), v = v0.map((w) => w * s); L.push({ a: P.map((w, k) => w - u[k] / 2 - v[k] / 2), u, v, cell, N: unit([d[0], d[1] + 0.35, d[2]]), dark: 0.6 + 0.4 * (y * 0.5 + 0.5) }); } return cards(L); }
/** A palm's head, radius 1: fronds that rise and hang. */
function palm() { const L = []; for (let i = 0; i < 20; i++) { const a = i * 2.39996, up = 0.62 - (i / 20) * 1.25, d = [cos(a), 0, sin(a)], s = [-sin(a) * 0.34, 0, cos(a) * 0.34], len = 0.95; L.push({ a: s.map((v) => -v / 2), u: s, v: [d[0] * len, up * 0.6, d[2] * len], cell: 1, N: unit([d[0] * 0.5, 1, d[2] * 0.5]), dark: i > 14 ? 0.62 : 0.95, bend: (f) => [0, -0.52 * f * f, 0] }); } return cards(L); }
/** A conifer, 1 high and 1 wide at the foot. */
function pine() { const L = []; for (let r = 0; r < 10; r++) { const h = r / 10, w = (1 - h) * 0.98 + 0.05, m = 9 - Math.floor(r * 0.5); for (let i = 0; i < m; i++) { const a = (i / m) * TAU + r * 0.8, d = [cos(a), 0, sin(a)], s = [-sin(a) * w * 0.72, 0, cos(a) * w * 0.72]; L.push({ a: [-s[0] / 2, h + 0.09, -s[2] / 2], u: s, v: [d[0] * w, -0.1 * w, d[2] * w], cell: 2, N: unit([d[0], 0.8, d[2]]), dark: 0.62 + 0.38 * h + (i % 2) * 0.08 }); } } return cards(L); }
/** A lump under the leaves, so no light shines through the middle. */
const core = () => { const g = new THREE.SphereGeometry(1, 9, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.1 * sin(x * 5 + y * 3) + 0.09 * sin(z * 6 + x * 2) + 0.06 * sin(y * 9); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
/** Rough round rock with the smooth lit look of the big ones. */
const boulder = () => { const g = new THREE.SphereGeometry(1, 14, 9), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 0.92 + 0.13 * sin(x * 3.1 + y * 2) + 0.1 * sin(z * 4.3 + y * 5) + 0.05 * sin(x * 11 + z * 9); p.setXYZ(i, x * k, y * k, z * k); } g.computeVertexNormals(); return g; };
let kit = null;
/** What the instanced shapes need to be drawn with real surfaces. Made once and kept. */
/** The kit for small things, which thin out right in front of the camera. */
export const nearKit = () => ({ ...realKit(), flat: stuff({}, { part: true }), round: stuff({}, { round: true, part: true }), sharp: stuff({ flatShading: true }, { part: true }) });
export function realKit() {
  if (kit) return kit; const map = leaves();
  // The node twin of the leaf material below (render/tsl/real.js's leafMaterial): the same picture, the same light on it, the same thinning.
  if (TSL.usable()) { const own = TSL.leaf(map, { part: false }), near = TSL.leaf(map, { part: true }); const K = { flat: stuff({}), round: stuff({}, { round: true }), sharp: stuff({ flatShading: true }), geo: { crown: () => crown(50, 0.76, 0, -0.95), shrub: () => crown(20, 1.0, 3, -0.2), palm, needles: pine, lump: core, boulder }, own: { crown: near, shrub: near, palm: near, needles: near } };
    return (kit = K); }
  const m = new THREE.MeshStandardMaterial({ map, alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true, roughness: 0.78 });
  m.customProgramCacheKey = () => 'foliage'; m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <alphatest_fragment>', `#include <alphatest_fragment>\n${PART}`).replace('#include <map_fragment>', 'vec4 tw=texture2D(map,vMapUv); tw.rgb/=max(tw.a,.25); diffuseColor.rgb*=tw.rgb*1.75; diffuseColor.a*=tw.a;').replace('#include <normal_fragment_begin>', 'float faceDirection=1.; vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;'); };
  m.addEventListener('dispose', () => { kit = null; }); return (kit = { flat: stuff({}), round: stuff({}, { round: true }), sharp: stuff({ flatShading: true }), geo: { crown: () => crown(50, 0.76, 0, -0.95), shrub: () => crown(20, 1.0, 3, -0.2), palm, needles: pine, lump: core, boulder }, own: { crown: m, shrub: m, palm: m, needles: m } });
}
