// Models for World War Two: planes, tank, soldiers and the three ruins big enough to be landmarks. All face +z. Pink army against blue army.
import * as THREE from 'three';
import { TAU, lerp } from '../../core/math.js';
import { K, Sculpt, flameShape, setAt } from './kit.js';
import { flameMaterial } from '../psychedelia.js';

const PI = Math.PI, ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
export const ARMY = [{ paint: 0xff7fae, trim: 0xe2402b, hat: 0x6d8a3a, bird: 0xff8fbc }, { paint: 0x5fa3d0, trim: 0xf6e7c4, hat: 0x3f5f80, bird: 0xf7efe0 }];
const INK = 0x1a141c, CREAM = 0xfff0cf, BEAK = 0xffc04a;

/** A thin, tapering wing on both sides. root, tip: [chord, z of the middle]; up: how far the tips rise. */
const wings = (S, span, root, tip, y, thick, up, o) => { for (const s of [-1, 1]) S.sheet(4, 6, (u, v) => { const a = v * TAU, c = lerp(root[0], tip[0], u ** 1.5), z = lerp(root[1], tip[1], u); return [s * u * span / 2, y + up * u + Math.sin(a) * thick * (1 - 0.7 * u), z + Math.cos(a) * c / 2]; }, K.plain, o); };
/** The mark on a wing: a pink heart of a dot, or a blue one. */
const badge = (S, r, at, trim, flip = false) => { for (const [k, c, h] of [[1, CREAM, 0], [0.68, trim, 0.03], [0.3, CREAM, 0.06]]) S.put(new THREE.CircleGeometry(r * k, 14).rotateX(flip ? PI / 2 : -PI / 2), K.plain, { at: [at[0], at[1] + (flip ? -h : h), at[2]], color: c, glow: 0.25 }); };

/** A single-seater about 9 m long, with a beak where the nose should be. */
export function fighter(S, { paint, trim }) {
  const body = { color: paint, glow: 0.2 }; S.sheet(9, 9, (u, v) => { const a = v * TAU, r = 0.82 * Math.sin((0.08 + 0.86 * u) * PI) ** 0.55 * (1 - 0.55 * u); return [Math.cos(a) * r, Math.sin(a) * r * 1.12, lerp(3.6, -5, u)]; }, K.plain, body);
  S.tube([[0, 0, 3.4], [0, -0.05, 4.5], [0, -0.45, 5.4], [0, -1.15, 5.8]], (t) => 0.62 * (1 - t) ** 0.6 + 0.05, K.plain, { color: CREAM, seg: 8, glow: 0.2 }).tube([[0, -0.42, 5.35], [0, -0.9, 5.72], [0, -1.3, 5.8]], (t) => 0.36 * (1 - t) + 0.05, K.plain, { color: INK, seg: 7 });
  for (const s of [-1, 1]) S.ball(0.24, [s * 0.68, 0.35, 3.1], K.plain, { color: 0xffffff, seg: 8, rows: 6, glow: 0.3 }).ball(0.13, [s * 0.86, 0.36, 3.2], K.plain, { color: INK, seg: 6, rows: 5 });
  wings(S, 11.5, [2.5, 0.9], [1.2, 0.3], -0.25, 0.2, 0.7, body); wings(S, 4.2, [1.3, -4.3], [0.7, -4.5], 0.25, 0.1, 0.1, body);
  S.sheet(3, 5, (u, v) => { const a = v * TAU; return [Math.sin(a) * 0.09, 0.3 + u * 1.7, -4.2 - u * 0.5 + Math.cos(a) * lerp(0.8, 0.4, u)]; }, K.plain, { color: trim, glow: 0.2 });
  S.ball(0.6, [0, 0.72, 0.3], K.glass, { scale: [0.8, 0.8, 1.6], at: [0, 0.75, 0.2], glow: 0.5, seg: 10, rows: 7 }); for (const s of [-1, 1]) { badge(S, 0.78, [s * 3.7, 0.42, 0.55], trim); badge(S, 0.78, [s * 3.7, -0.02, 0.55], trim, true); S.cone(0.09, 0.07, 1.3, [s * 2.2, -0.12, 1.6], K.plain, { color: INK, rot: [PI / 2, 0, 0], seg: 5 }); }
  S.ring(1.75, 0.05, [0, 0, 3.75], K.plain, { color: CREAM, rows: 20, seg: 4 }); for (const a of [0.4, 0.4 + PI]) S.box(0.22, 3.4, 0.07, [Math.cos(a) * 0.01, Math.sin(a) * 0.01, 3.75], K.plain, { color: INK, rot: [0, 0, a] }); return S;
}

/** Four engines and a bad temper. About 24 m long. */
export function bomber(S, { paint, trim }) {
  const body = { color: paint, glow: 0.2 }; S.sheet(14, 12, (u, v) => { const a = v * TAU, r = 1.9 * Math.sin((0.1 + 0.85 * u) * PI) ** 0.45 * (1 - 0.6 * u * u); return [Math.cos(a) * r, Math.sin(a) * r * 1.1 + u * u * 0.9, lerp(10, -14, u)]; }, K.plain, body);
  wings(S, 34, [5.4, 2.4], [2.2, 0.6], 0.3, 0.42, 1.6, body); wings(S, 12, [3, -11.8], [1.6, -12.4], 1.4, 0.2, 0.2, body);
  S.sheet(4, 6, (u, v) => { const a = v * TAU; return [Math.sin(a) * 0.2, 1 + u * 5, -11.5 - u * 1.8 + Math.cos(a) * lerp(2.6, 1.2, u)]; }, K.plain, { color: trim, glow: 0.2 }).ball(1.6, [0, 0.4, 8.6], K.glass, { glow: 0.5, seg: 12, rows: 8 }).ball(0.9, [0, 1.9, 5], K.glass, { glow: 0.5, seg: 10, rows: 6 });
  for (const x of [-10.5, -5.6, 5.6, 10.5]) { const y = 0.3 + Math.abs(x) / 17 * 1.6; S.cone(0.9, 0.55, 4, [x, y, 1.6], K.plain, { color: paint, rot: [PI / 2, 0, 0], seg: 9 }).ring(2.1, 0.08, [x, y, 5.7], K.plain, { color: CREAM, rows: 18, seg: 4 }).box(0.3, 4, 0.1, [x, y, 5.7], K.plain, { color: INK, rot: [0, 0, x] }); }
  for (const s of [-1, 1]) { badge(S, 2, [s * 13.6, 2, 1.2], trim); badge(S, 2, [s * 13.6, 1.1, 1.2], trim, true); } return S;
}

/** Stands on y = 0, about 3 m tall, rifle at the shoulder. */
export function soldier(S, { bird, hat }) {
  const o = { color: bird, glow: 0.22 }; for (const s of [-1, 1]) S.cone(0.06, 0.07, 1.2, [s * 0.2, 0, -0.05], K.plain, { color: BEAK, seg: 4 }); S.ball(0.52, [0, 1.45, -0.08], K.plain, { ...o, scale: [0.9, 0.85, 1.25], at: [0, 1.5, -0.1], seg: 9, rows: 6 }).box(0.72, 0.5, 0.36, [0, 1.62, -0.72], K.plain, { color: 0x8a7148 });
  S.tube([[0, 1.65, 0.38], [0, 2.05, 0.62], [0, 2.45, 0.46], [0, 2.72, 0.42]], (t) => 0.21 - 0.07 * t, K.plain, { ...o, seg: 6 }).ball(0.27, [0, 2.78, 0.5], K.plain, { ...o, seg: 8, rows: 6 }).tube([[0, 2.75, 0.72], [0, 2.7, 0.98], [0, 2.5, 1.12]], (t) => 0.13 * (1 - t) + 0.02, K.plain, { color: INK, seg: 5 });
  S.put(new THREE.SphereGeometry(0.4, 10, 5, 0, TAU, 0, PI / 2), K.plain, { at: [0, 2.82, 0.44], scale: [1, 0.85, 1.08], color: hat, glow: 0.1 }).put(new THREE.CylinderGeometry(0.52, 0.55, 0.06, 10), K.plain, { at: [0, 2.83, 0.44], color: hat, glow: 0.1 });
  for (const s of [-1, 1]) S.ball(0.06, [s * 0.22, 2.76, 0.68], K.plain, { color: INK, seg: 5, rows: 4 }); S.box(0.1, 0.16, 1.1, [0.3, 2.28, 0.75], K.plain, { color: 0x6b4526 }).cone(0.045, 0.045, 1.2, [0.3, 2.34, 1.1], K.plain, { color: INK, rot: [PI / 2, 0, 0], seg: 5 }); return S;
}

/** Crosses the road sideways, which is why it faces +x. */
export function tank(S) {
  for (const s of [-1, 1]) { S.sheet(20, 1, (u, v) => { const a = u * TAU, e = 0.75; return [Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** e * 2.9, 0.75 + Math.sin(a) * 0.75, s * 1.55 + (v - 0.5) * 0.8]; }, K.checker, { su: 22, sv: 1, color: 0x6a6470, glow: 0.15 }); for (let i = -2; i <= 2; i++) S.cone(0.5, 0.5, 0.95, [i * 1.05, 0.72, s * 1.55 - 0.47], K.plain, { color: 0x8a9a4c, rot: [PI / 2, 0, 0], seg: 10 }); }
  S.box(5.2, 0.9, 2.5, [0, 1.35, 0], K.plain, { color: 0x7d9440, glow: 0.15 }).cone(1.35, 1.05, 1.1, [-0.3, 1.8, 0], K.plain, { color: 0x8aa348, seg: 12, glow: 0.15 }).cone(0.2, 0.16, 3.6, [0.6, 2.35, 0], K.plain, { color: 0xff7fae, rot: [0, 0, -PI / 2], seg: 8, glow: 0.3 });
  S.tube([[4.1, 2.35, 0], [4.7, 2.3, 0], [5.1, 1.85, 0]], (t) => 0.34 * (1 - t) + 0.05, K.plain, { color: INK, seg: 7 }).ball(0.36, [-0.6, 3.2, 0.3], K.plain, { color: 0xff8fbc, seg: 8, rows: 6, glow: 0.3 }).put(new THREE.SphereGeometry(0.46, 10, 5, 0, TAU, 0, PI / 2), K.plain, { at: [-0.6, 3.26, 0.3], color: 0x5f7a34 });
}

/** A fat little bomb shaped like an egg, nose down. */
export const bombShape = (S) => { S.sheet(9, 9, (u, v) => { const a = v * TAU, r = 0.72 * Math.sin(u * PI) ** 0.7 * (1.1 - 0.4 * u); return [Math.cos(a) * r, lerp(-1.3, 1.5, u), Math.sin(a) * r]; }, K.plain, { color: 0x3b3642, glow: 0.15 }); S.ring(0.62, 0.07, [0, -0.35, 0], K.plain, { color: 0xe2402b, rot: [PI / 2, 0, 0], rows: 14, seg: 4, glow: 0.4 }); for (const a of [0, PI / 2]) S.box(1.3, 0.7, 0.07, [0, 1.6, 0], K.plain, { color: 0xffb52e, rot: [0, a, 0], glow: 0.3 }); return S; };

const flames = (g, list, r, h) => { const m = new THREE.InstancedMesh(flameShape(r, h), flameMaterial(h), list.length); list.forEach(([p, s], i) => setAt(m, i, p, i, s)); m.computeBoundingSphere(); g.add(m); };
/** A wall with a bitten-off top and holes where the windows were. */
export function ruinWall(S, rng, w, h, at, turn, { color = 0xd9b98a, floors = 3, thick = 0.9 } = {}) {
  const cols = Math.max(2, Math.round(w / 3.4)), cw = w / cols, fh = h / floors, c = Math.cos(turn), s = Math.sin(turn), put = (x, y, ww, hh, col = color, d = thick) => S.box(ww, hh, d, [at[0] + x * c, at[1] + y, at[2] - x * s], K.bone, { color: col, rot: [0, turn, 0], su: ww * 0.35, sv: hh * 0.35 }); let bite = rng.range(0.4, 1);
  for (let i = 0; i < cols; i++) { bite = Math.min(1, Math.max(0.3, bite + rng.range(-0.34, 0.34))); const x = -w / 2 + (i + 0.5) * cw, n = Math.max(1, Math.round(floors * bite)); for (let f = 0; f < n; f++) { const y = f * fh; put(x, y + fh * 0.16, cw, fh * 0.32); put(x - cw * 0.39, y + fh * 0.6, cw * 0.22, fh * 0.56); put(x + cw * 0.39, y + fh * 0.6, cw * 0.22, fh * 0.56); put(x, y + fh * 0.94, cw, fh * 0.12); if (rng.chance(0.4)) put(x, y + fh * 0.34, cw * 0.7, fh * 0.06, 0xe2402b, thick * 1.5); } S.put(new THREE.DodecahedronGeometry(cw * 0.36, 0), K.bone, { at: [at[0] + x * c, at[1] + n * fh, at[2] - x * s], color, su: 2, sv: 2 }); }
}

export const RUINS = {
  /** A railway gun with a very long neck. It rears back every so often, and you hear about it. */
  biggun({ g, mat, rng, room }) {
    const k = Math.min(1.5, room / 58), b = new THREE.Group(); b.scale.setScalar(k); g.add(b); const S = new Sculpt(), up = rng.range(0.62, 0.8), len = 84;
    for (const s of [-1, 1]) { S.box(5, 26, 30, [s * 11, 17, -4], K.plain, { color: 0x6b8f3c }).cone(7, 7, 5, [s * 13.5 - 2.5, 28, 0], K.plain, { color: 0xffb52e, rot: [0, 0, -PI / 2], seg: 20, glow: 0.2 }); for (let i = 0; i < 6; i++) S.put(new THREE.CylinderGeometry(4, 4, 3, 16).rotateZ(PI / 2), K.plain, { at: [s * 12, 4, -30 + i * 11], color: i % 2 ? 0x3b3642 : 0x4d4756 }); S.box(1.4, 1.2, 100, [s * 12, 0, 0], K.plain, { color: 0x4d4756 }); }
    for (let i = 0; i < 14; i++) S.box(34, 1, 3, [0, -0.4, -46 + i * 7], K.bone, { color: 0x7a5232 }); S.box(24, 5, 66, [0, 9, -4], K.plain, { color: 0x7d9440 }); b.add(S.mesh(mat));
    const tilt = new THREE.Group(), neck = new Sculpt(); tilt.position.set(0, 28, 0); tilt.rotation.x = -up; b.add(tilt); const slide = new THREE.Group(); tilt.add(slide);
    neck.tube(Array.from({ length: 16 }, (_, i) => [0, 0, -16 + i * (len + 16) / 15]), (t) => 6 - 2.9 * t, K.bands, { seg: 16, per: 12, glow: 0.2 }).ball(7.4, [0, 0, len + 2], K.plain, { color: 0xff7fae, glow: 0.2, seg: 18, rows: 12 }).tube([[0, 0, len + 7], [0, -0.6, len + 15], [0, -3.6, len + 21], [0, -8, len + 23]], (t) => 4.8 * (1 - t) ** 0.6 + 0.3, K.plain, { color: CREAM, seg: 12, glow: 0.15 }).tube([[0, -3.2, len + 20.4], [0, -6.4, len + 22.6], [0, -9.4, len + 23]], (t) => 2.9 * (1 - t) + 0.2, K.plain, { color: INK, seg: 10 });
    for (const s of [-1, 1]) neck.ball(2, [s * 6.4, 2.4, len + 4.5], K.plain, { color: 0xffffff, glow: 0.35, seg: 12, rows: 8 }).ball(1, [s * 7.9, 2.6, len + 5.4], K.plain, { color: INK, seg: 8, rows: 6 }); slide.add(neck.mesh(mat));
    const every = rng.range(9, 13); return (t) => { const u = ((t % every) + every) % every, kick = u < 0.18 ? u / 0.18 : Math.max(0, 1 - (u - 0.18) / 2.6); slide.position.z = -11 * kick * kick * (3 - 2 * kick); tilt.rotation.x = -up - 0.03 * Math.sin(t * 0.4); };
  },
  /** Somebody landed badly. Nobody was hurt; they are playing cards under the wing. */
  wreck({ g, mat, rng, room }) {
    const S = new Sculpt(); bomber(S, ARMY[0]); const m = S.mesh(mat), k = Math.min(3.2, room / 20); m.scale.setScalar(k); m.rotation.order = 'YXZ'; m.rotation.set(rng.range(0.42, 0.62), rng.range(-0.9, 0.9), rng.range(-0.25, 0.25)); m.position.y = 7 * k; g.add(m);
    const D = new Sculpt(); ring(26, (a) => D.put(new THREE.DodecahedronGeometry(rng.range(2, 6), 0), K.bone, { at: [Math.cos(a) * rng.range(17, 27), rng.range(-1, 2), Math.sin(a) * rng.range(17, 27)], color: 0x7a5232, su: 2, sv: 2 })); D.cone(27, 17, 5, [0, -1, 0], K.bone, { color: 0x6a4528, seg: 26, su: 10, sv: 2 }); g.add(D.mesh(mat)); flames(g, ring(5, (a, i) => [[Math.cos(a) * 9 * k * 0.6, 1, Math.sin(a) * 4 * k], 0.7 + 0.15 * i]), 3.2, 13);
    return null;
  },
  /** The tower still stands and the bell still swings. */
  belfry({ g, mat, rng, room }) {
    const S = new Sculpt(), H = rng.range(62, 76), w = 9, stone = 0xe0c08c; for (const [x, z, t] of [[0, w, 0], [0, -w, 0], [w, 0, PI / 2], [-w, 0, PI / 2]]) S.box(w * 2, H - 20, 2.4, [x, (H - 20) / 2, z], K.bone, { color: stone, rot: [0, t, 0], su: 5, sv: 16 }); for (const x of [-1, 1]) for (const z of [-1, 1]) { const top = x > 0 && z > 0 ? 8 : 20; S.box(4, top, 4, [x * (w - 1), H - 20 + top / 2, z * (w - 1)], K.bone, { color: stone, su: 1, sv: 5 }); }
    S.box(21, 2.4, 21, [0, H - 20, 0], K.bone, { color: 0xc99d63, su: 5, sv: 5 }).put(new THREE.ConeGeometry(15, 22, 4, 1, true).rotateY(PI / 4), K.bands, { at: [-1.5, H + 10, -1.5], rot: [0.16, 0, 0.14], su: 6, sv: 5, glow: 0.2 });
    S.put(new THREE.CylinderGeometry(6, 6, 0.8, 28).rotateX(PI / 2), K.plain, { at: [0, H - 32, w + 1.4], color: CREAM, glow: 0.35 }).ring(6, 0.6, [0, H - 32, w + 1.9], K.plain, { color: INK, rows: 28 }).box(0.8, 4.6, 0.4, [0, H - 30, w + 2.1], K.plain, { color: INK }).box(3.6, 0.8, 0.4, [1.5, H - 32, w + 2.1], K.plain, { color: 0xe2402b });
    const R = Math.min(room - 8, 48); for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + rng.range(-0.15, 0.15), r = R * rng.range(0.55, 0.95), t = rng.range(0, 3); ruinWall(S, rng, rng.range(12, 18), rng.range(9, 17), [Math.sin(a) * r, -0.5, Math.cos(a) * r], t, { color: [0xd9b98a, 0xe8a878, 0xc9b49a][i % 3] }); ruinWall(S, rng, rng.range(8, 12), rng.range(7, 12), [Math.sin(a) * r + 6 * Math.cos(t), -0.5, Math.cos(a) * r - 6 * Math.sin(t) + 5], t + PI / 2, { color: 0xc99d63, floors: 2 }); } g.add(S.mesh(mat));
    const bell = new THREE.Group(), B = new Sculpt(); B.lathe([[0.2, 0], [2, -0.6], [2.6, -4], [4.6, -7.4], [4.2, -7.8], [0.4, -7]], [0, 0, 0], K.gold, { su: 6, glow: 0.35, seg: 20 }).ball(1.1, [0, -8.4, 0], K.plain, { color: INK }); bell.add(B.mesh(mat)); bell.position.y = H - 2; g.add(bell); return (t) => { bell.rotation.z = 0.5 * Math.sin(t * 1.5); };
  },
};
