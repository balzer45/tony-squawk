// The giants: three for every level type, sculpted afresh from each track's seed. Drawn around the origin, +z towards the road, no wider than `room`.
// Each builder adds to `g` and may return a function of time that keeps it moving. Movement is always slow: these things are enormous.
import * as THREE from 'three';
import { TAU, clamp, lerp } from '../../core/math.js';
import { makeRng } from '../../core/rng.js';
import { flameMaterial } from '../psychedelia.js';
import { K, Sculpt, flameShape, setAt, statue, veil, wing } from './kit.js';
import { RUINS } from './warbirds.js';
import { STYLE_LANDMARKS } from './styled.js';
import { LAND_LANDMARKS } from './giants.js';
import { FRESH_LANDMARKS } from './fresh.js';

const PI = Math.PI, ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
const flames = (g, list, r, h) => { const m = new THREE.InstancedMesh(flameShape(r, h), flameMaterial(h), list.length); list.forEach(([p, s], i) => setAt(m, i, p, i, s)); m.computeBoundingSphere(); g.add(m); return m; };
const beam = (r0, r1, h, o) => new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, h, 24, 1, true).translate(0, h / 2, 0), veil(0, o));
const hang = (g, at = [0, 0, 0]) => { const p = new THREE.Group(); p.position.set(...at); g.add(p); return p; };

const LANDMARKS = {
  ...RUINS, ...STYLE_LANDMARKS, ...LAND_LANDMARKS, ...FRESH_LANDMARKS,
  // ---- salt flats
  bigbird({ g, mat, rng, room }) {
    const k = clamp(room / 62, 0.95, 1.7), b = hang(g); b.scale.setScalar(k); const S = new Sculpt(), lines = rng.int(5, 9), { shoulder: [x, y, z], head } = statue(S, { kind: K.bands, leg: K.neon, oneLeg: rng.chance(0.5), glow: 0.5 });
    for (let i = 0; i < lines; i++) S.ring(24 + i * 5.5, 0.55, [0, 66, -34 - i * 1.5], K.neon, { u0: i * 0.13, su: 0, glow: 1, rows: 72 });
    ring(28, (a, i) => S.ball(1.5, [Math.cos(a) * (25 + lines * 5.5), 66 + Math.sin(a) * (25 + lines * 5.5), -42], K.neon, { u0: i % 2 ? 0.1 : 0.5, su: 0, glow: 1, seg: 8, rows: 6 }));
    S.cone(34, 28, 3, [0, -1, 0], K.checker, { seg: 40, su: 24, sv: 1, glow: 0.3 }); b.add(S.mesh(mat));
    const wings = [-1, 1].map((s) => { const W = new Sculpt(); wing(W, 46, K.neon, { glow: 0.7, u0: 0.2 }); const p = hang(b, [s * x, y, z]); p.scale.x = s; p.add(W.mesh(mat)); return p; }), crown = beam(3, 13, 120, { hue: rng.next(), power: 0.7 }); crown.position.set(0, head[1] + 6, head[2]); b.add(crown);
    return (t) => wings.forEach((w) => { w.rotation.z = (w.scale.x > 0 ? 1 : -1) * (0.35 + 0.28 * Math.sin(t * 0.8)); });
  },
  orrery({ g, mat, rng, room }) {
    const H = 78, S = new Sculpt(), R = Math.min(room - 24, 86); S.lathe([[26, 0], [26, 3], [17, 5], [9, 12], [4, 30], [3, H - 18], [7, H - 14]], [0, 0, 0], K.gold, { su: 14, sv: 3, glow: 0.25 }).ball(15, [0, H, 0], K.lava, { su: 5, sv: 4, glow: 0.8, seg: 32, rows: 20 }); g.add(S.mesh(mat));
    const arms = Array.from({ length: rng.int(5, 7) }, (_, i, n = 6) => {
      const p = hang(g, [0, H, 0]), A = new Sculpt(), r = lerp(27, R, i / n), size = rng.range(3.5, 9) * (i > 2 ? 1.25 : 0.8), hue = rng.next(); p.rotation.set(rng.range(-0.3, 0.3), 0, rng.range(-0.3, 0.3));
      A.ring(r, 0.5, [0, 0, 0], K.gold, { rot: [PI / 2, 0, 0], su: 30, glow: 0.4, rows: 96, seg: 6 }); p.add(A.mesh(mat)); const s = hang(p), B = new Sculpt(); B.ball(size, [r, 0, 0], K.dye, { su: 0.2, sv: 3, u0: hue, glow: 0.35, seg: 24, rows: 16 });
      if (rng.chance(0.55)) for (let j = 0; j < 3; j++) B.ring(size * (1.45 + j * 0.24), size * 0.07, [r, 0, 0], K.neon, { rot: [1.2, 0.3, 0], su: 0, u0: hue + j * 0.15, glow: 0.8, seg: 5, rows: 48 }); B.ball(size * 0.28, [r + size * 1.9, size * 0.7, 0], K.ice, { glow: 0.4, seg: 10, rows: 8 }); s.add(B.mesh(mat));
      return [s, rng.range(0, TAU), 0.5 / (1 + i * 0.6) * (rng.chance(0.2) ? -1 : 1)];
    });
    return (t) => arms.forEach(([p, a, v]) => { p.rotation.y = a + t * v; });
  },
  pyramid({ g, mat, rng, room }) {
    const R = Math.min(room, 78), top = hang(g, [0, 62, 0]), sides = rng.pick([3, 4, 4, 5]), S = new Sculpt(), steps = rng.int(7, 11);
    for (let i = 0; i < steps; i++) { const a = (i + 0.35) / steps, h = 74 / steps; S.cone(R * a * 0.86, R * a, h * 0.82, [0, i * h, 0], i % 2 ? K.bands : K.glass, { seg: sides, su: sides * 3, sv: 2, u0: i * 0.35, glow: 0.45 }); } S.ball(5, [0, -5, 0], K.neon, { su: 0, glow: 1 }); top.add(S.mesh(mat));
    const B = new Sculpt(); B.cone(R * 0.55, 0.1, 34, [0, 0, 0], K.checker, { seg: sides, su: sides * 4, sv: 8, glow: 0.3 }); g.add(B.mesh(mat)); const light = beam(14, 2, 32, { hue: 0.2, power: 1.4 }); light.position.y = 30; g.add(light);
    const C = new Sculpt(); C.cone(0.05, 5, 8, [0, 0, 0], K.ice, { seg: sides, glow: 0.5 }).cone(5, 0.05, 4, [0, 8, 0], K.gold, { seg: sides, glow: 0.4 }); const n = rng.int(7, 12), im = C.instanced(mat, n); g.add(im);
    return (t) => { top.rotation.y = t * 0.12; top.position.y = 62 + 4 * Math.sin(t * 0.5); for (let i = 0; i < n; i++) { const a = (i / n) * TAU - t * 0.16; setAt(im, i, [Math.cos(a) * R * 0.95, 58 + 13 * Math.sin(a * 2 + t * 0.3), Math.sin(a) * R * 0.95], -a, 1.1); } im.instanceMatrix.needsUpdate = true; };
  },

  // ---- boardwalk
  ferris({ g, mat, rng, room }) {
    const R = clamp(room * 0.75, 44, 74), H = R + 13, wheel = hang(g, [0, H, 0]), S = new Sculpt(), petals = rng.int(9, 14), n = petals * 2;
    for (const z of [-5, 5]) { S.ring(R, 0.9, [0, 0, z], K.neon, { su: 1, glow: 0.9, rows: 90 }).ring(R * 0.62, 0.6, [0, 0, z], K.neon, { su: 1, u0: 0.4, glow: 0.9, rows: 72 }); ring(n, (a) => S.tube([[0, 0, z * 0.5], [Math.cos(a) * R, Math.sin(a) * R, z]], 0.35, K.gold, { seg: 5, per: 4 })); }
    ring(petals, (a, i) => S.sheet(10, 6, (u, v) => { const l = lerp(R * 0.16, R * 0.58, u), w = Math.sin(u * PI) ** 0.6 * R * 0.115 * (v * 2 - 1), c = Math.cos(a), s = Math.sin(a); return [c * l - s * w, s * l + c * w, 6.4 + Math.sin(u * PI) * 2.4 - Math.abs(v - 0.5) * 2]; }, K.dye, { su: 0.35, sv: 0, u0: (i % 3) * 0.22, glow: 0.4 }));
    S.ball(R * 0.17, [0, 0, 4], K.dye, { scale: [1, 1, 0.55], su: 0, u0: 0.85, glow: 0.6 }); wheel.add(S.mesh(mat));
    const L = new Sculpt(); for (const z of [-9, 9]) for (const s of [-1, 1]) L.tube([[0, H, z], [s * R * 0.5, 0, z * 1.8]], 1.7, K.bands, { seg: 8, per: 14, glow: 0.3 }); L.box(R * 1.3, 4, 44, [0, 1, 0], K.checker, { su: 12, sv: 2, glow: 0.25 }); g.add(L.mesh(mat));
    const C = new Sculpt(); C.sheet(8, 12, (u, v) => { const a = v * TAU, r = 3.4 * Math.sin((0.15 + u * 0.55) * PI); return [Math.cos(a) * r, -5.5 + u * 3, Math.sin(a) * r]; }, K.dye, { su: 0.4, sv: 0.5, glow: 0.35 }).cone(4.4, 0.2, 2.6, [0, -2, 0], K.bands, { seg: 14, su: 6, glow: 0.4 }).tube([[0, 0.5, 0], [0, -5, 0]], 0.2, K.gold, { seg: 4 }); const im = C.instanced(mat, n); g.add(im);
    return (t) => { const a = t * 0.09; wheel.rotation.z = a; for (let i = 0; i < n; i++) { const b = a + (i / n) * TAU; setAt(im, i, [Math.cos(b) * R, H + Math.sin(b) * R, 0], 0, 1, 0, 0.12 * Math.sin(t * 0.9 + i)); } im.instanceMatrix.needsUpdate = true; };
  },
  kraken({ g, mat, rng, room }) {
    const R = Math.min(room, 84), S = new Sculpt(), n = rng.int(6, 8), head = hang(g);
    S.sheet(30, 28, (u, v) => { const a = v * TAU, p = u * PI, bulge = 1 + 0.10 * Math.sin(a * 5) * Math.sin(p), r = 25 * Math.sin(p) ** 0.75 * (0.75 + 0.45 * u) * bulge; return [Math.cos(a) * r, 8 + 58 * (0.5 + 0.5 * Math.cos(p)), Math.sin(a) * r - 9 * (1 - u)]; }, K.flesh, { su: 5, sv: 4, glow: 0.2 });
    for (const s of [-1, 1]) S.ball(7.2, [s * 15, 26, 17], K.lamp, { color: 0xffe27a, glow: 0.6, scale: [1, 1, 0.7] }).ball(3.1, [s * 15.6, 26, 21.4], K.plain, { color: 0x0b0610, scale: [1.7, 0.7, 0.6] }).sheet(6, 8, (u, v) => { const a = u * PI; return [s * 15 + Math.cos(a) * 8.4, 27.5 + Math.sin(a) * 6.4 - s * Math.cos(a) * 1.4, 14 + v * 7]; }, K.flesh, { su: 2, glow: 0.2 }); head.add(S.mesh(mat));
    const T = new Sculpt(); ring(n, (a0, i) => { const a = a0 + 0.35, up = rng.range(24, 58), out = R * rng.range(0.6, 0.92), curl = rng.chance(0.5) ? 1 : -1, pts = Array.from({ length: 34 }, (_, j) => { const t = j / 33, c = Math.max(0, t - 0.6) / 0.4, r = lerp(14, out, t ** 0.8) - 9 * Math.sin(c * 5) * c, b = a + curl * 0.55 * t * t + c * c * curl * 0.35; return [Math.cos(b) * r, 3 + up * Math.sin(t * PI * 0.72) * t ** 0.5 + 9 * (1 - Math.cos(c * 5)) * c, Math.sin(b) * r]; }); T.tube(pts, (t) => 5.6 * (1 - t) ** 0.8 + 0.4, K.flesh, { seg: 14, per: 6, glow: 0.22, u0: 0 }); void i; }); g.add(T.mesh(mat));
    const B = new Sculpt(), ship = hang(g, [Math.cos(1.1) * R * 0.5, 47, Math.sin(1.1) * R * 0.5]); B.sheet(16, 10, (u, v) => { const z = (u - 0.5) * 30, w = 5 * Math.sin((u * 0.92 + 0.08) * PI) ** 0.6, a = v * PI; return [Math.cos(a) * w, -Math.sin(a) * 5 + (u - 0.5) ** 2 * 9, z]; }, K.bone, { color: 0x9c5b2f, su: 6, sv: 5 }); for (const z of [-7, 4]) B.tube([[0, -3, z], [0, 19, z]], 0.5, K.bone, { color: 0x7a4526, seg: 6 }).sheet(8, 6, (u, v) => [lerp(-6, 6, u), 4 + v * 12, z + 1 + 2.4 * Math.sin(v * PI) * Math.sin(u * PI)], K.bands, { su: 4, glow: 0.4 }); ship.add(B.mesh(mat));
    const W = new Sculpt(); W.put(new THREE.RingGeometry(8, R, 48, 6).rotateX(-PI / 2), K.water, { at: [0, 0.6, 0], color: 0x330000, su: 12, sv: 12, glow: 0.3 }); g.add(W.mesh(mat));
    return (t) => { head.position.y = -3 + 3 * Math.sin(t * 0.5); head.rotation.y = 0.25 * Math.sin(t * 0.21); ship.rotation.set(0.25 * Math.sin(t * 0.6), 0.9, 0.4 + 0.2 * Math.sin(t * 0.45)); };
  },
  coaster({ g, mat, rng, room }) {
    const R = Math.min(room - 8, 88), a = rng.range(0, TAU), lobes = rng.int(2, 3), pts = [];
    const loops = [rng.range(0.15, 0.3), rng.range(0.6, 0.8)], N = 220, base = (t) => { const w = t * TAU, r = R * (0.72 + 0.2 * Math.sin(lobes * w + a)); return [Math.cos(w) * r, 24 + 17 * Math.sin(w * 2 + a) + 9 * Math.sin(w * 3 + a * 2), Math.sin(w) * r]; };
    for (let i = 0; i < N; i++) { const t = i / N; pts.push(base(t)); for (const l of loops) if (Math.abs(t - l) < 0.5 / N) { const [x, y, z] = pts.at(-1), n = base(t + 1 / N), d = Math.hypot(n[0] - x, n[2] - z), fx = (n[0] - x) / d, fz = (n[2] - z) / d; for (let j = 1; j < 26; j++) { const b = (j / 26) * TAU, r = 17; pts.push([x + fx * Math.sin(b) * r - fz * 5 * (j / 26), y + r * (1 - Math.cos(b)), z + fz * Math.sin(b) * r + fx * 5 * (j / 26)]); } } }
    const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), true), M = 420, P = curve.getSpacedPoints(M).slice(0, M), S = new Sculpt(), side = P.map((p, i) => { const d = P[(i + 1) % M].clone().sub(p); return new THREE.Vector3(-d.z, 0, d.x).normalize(); });
    for (const s of [-1.5, 1.5]) S.tube(P.map((p, i) => p.clone().addScaledVector(side[i], s).toArray()), 0.42, K.neon, { seg: 5, closed: true, per: 90, u0: s > 0 ? 0 : 0.4, glow: 0.8 }); S.tube(P.map((p) => [p.x, p.y - 1.3, p.z]), 0.7, K.gold, { seg: 6, closed: true, per: 4 });
    for (let i = 0; i < M; i += 9) { const p = P[i]; if (p.y > 6 && p.y < 58) S.tube([[p.x, p.y - 1.5, p.z], [p.x * 1.02, 0, p.z * 1.02]], 0.45, K.bands, { seg: 5, per: 12, glow: 0.25 }); } g.add(S.mesh(mat));
    const C = new Sculpt(); C.box(3.4, 1.8, 4.4, [0, 1.4, 0], K.dye, { su: 0.2, glow: 0.5 }).ball(0.9, [-0.8, 3.2, 0], K.dye, { u0: 0.3, su: 0, glow: 0.4, seg: 8, rows: 6 }).ball(0.9, [0.8, 3.2, 0], K.dye, { u0: 0.6, su: 0, glow: 0.4, seg: 8, rows: 6 }); const cars = 14, im = C.instanced(mat, cars), len = curve.getLength(), o = new THREE.Object3D(); g.add(im); curve.arcLengthDivisions = 600; curve.updateArcLengths();
    return (t) => { for (let i = 0; i < cars; i++) { const u = (((t * 24 - (i % 7) * 5.4) / len + (i > 6 ? 0.5 : 0)) % 1 + 1) % 1; o.position.copy(curve.getPointAt(u)); o.lookAt(o.position.clone().add(curve.getTangentAt(u))); o.updateMatrix(); im.setMatrixAt(i, o.matrix); } im.instanceMatrix.needsUpdate = true; };
  },

  // ---- volcano
  mountain({ g, mat, rng, room }) {
    const R = room, H = R * rng.range(1.15, 1.45), S = new Sculpt(), ph = rng.range(0, 6), rim = 0.17, shape = (u, a) => { const r = R * lerp(1, rim, u ** 0.62), n = 1 + (0.10 * Math.sin(a * 5 + ph + u * 4) + 0.06 * Math.sin(a * 11 - ph * 2 + u * 9)) * (1 - u * 0.7); return [Math.cos(a) * r * n, H * u - 1, Math.sin(a) * r * n]; };
    S.sheet(22, 56, (u, v) => shape(u, v * TAU), K.rock, { su: 9, sv: 16, color: 0x6d3542, glow: 0.06 }).sheet(4, 40, (u, v) => { const a = v * TAU, r = R * rim * (1 - u * 0.5); return [Math.cos(a) * r, H - 1 - u * 7, Math.sin(a) * r]; }, K.lava, { su: 2, sv: 6, glow: 0.8 }).put(new THREE.CircleGeometry(R * rim, 30).rotateX(-PI / 2), K.lava, { at: [0, H - 6, 0], su: 4, sv: 4, glow: 0.9 });
    for (let i = 0, n = rng.int(5, 8); i < n; i++) { const a0 = (i / n) * TAU + rng.range(-0.3, 0.3), w = rng.range(0.05, 0.11), bend = rng.range(-0.5, 0.5), end = rng.range(0, 0.25); S.sheet(26, 5, (u, v) => { const k = lerp(1.004, end, u), a = a0 + bend * u + 0.09 * Math.sin(u * 13 + i) + (v - 0.5) * 2 * w * (0.5 + u), p = shape(k, a), l = 1.6 * Math.sin(v * PI); return [p[0] + Math.cos(a) * l, p[1] + l + 0.6, p[2] + Math.sin(a) * l]; }, K.lava, { su: 9, sv: 1.6, glow: 0.85 }); } g.add(S.mesh(mat));
    flames(g, ring(9, (a, i) => [[Math.cos(a) * R * 0.09, H - 8, Math.sin(a) * R * 0.09], 0.8 + 0.4 * ((i * 7) % 5) / 5]), 8, 46); const smoke = beam(R * 0.14, R * 0.5, H * 1.1, { hue: 0.1, power: 0.8 }); smoke.position.y = H; g.add(smoke);
    const B = new Sculpt(); B.put(new THREE.IcosahedronGeometry(2.6, 0), K.crust, { color: 0x5a2a2a, glow: 0.7, su: 2, sv: 2 }); const n = 18, im = B.instanced(mat, n), bombs = Array.from({ length: n }, () => [rng.range(0, TAU), rng.range(0.25, 0.7), rng.range(0, 1), rng.range(0.6, 1.4)]); g.add(im);
    return (t) => { bombs.forEach(([a, far, p, s], i) => { const u = (t * 0.085 + p) % 1, r = R * (0.1 + far * u * 1.2); setAt(im, i, [Math.cos(a) * r, H + 170 * u * (1 - u) - H * 0.75 * u * u * u, Math.sin(a) * r], t + i, s * (u > 0.94 ? (1 - u) / 0.06 : 1), t * 0.8); }); im.instanceMatrix.needsUpdate = true; };
  },
  islands({ g, mat, rng, room }) {
    const R = Math.min(room, 92), list = Array.from({ length: rng.int(5, 7) }, (_, i) => {
      const big = i === 0, a = i * 2.4 + rng.range(-0.3, 0.3), far = big ? 0 : R * rng.range(0.5, 0.74), r = big ? rng.range(25, 32) : rng.range(9, 17), y = big ? 66 : rng.range(30, 96), p = hang(g, [Math.cos(a) * far, y, Math.sin(a) * far]), S = new Sculpt(), f = rng.range(0, 6);
      S.sheet(12, 22, (u, v) => { const b = v * TAU, w = r * (1 - u) ** 0.55 * (1 + 0.14 * Math.sin(b * 4 + f + u * 6)); return [Math.cos(b) * w, -r * 1.7 * u, Math.sin(b) * w]; }, K.rock, { su: 6, sv: 8, color: 0x7a4351, glow: 0.12 }).sheet(5, 22, (u, v) => { const b = v * TAU, w = r * (1 - u) * (1 + 0.14 * Math.sin(b * 4 + f)); return [Math.cos(b) * w, Math.sin(u * PI * 0.5) * r * 0.22, Math.sin(b) * w]; }, K.dye, { su: 0.2, u0: 0.55, glow: 0.2 });
      for (let j = 0; j < (big ? 7 : 3); j++) { const b = rng.range(0, TAU), w = r * rng.range(0.25, 0.7), h = rng.range(4, 9); S.tube([[Math.cos(b) * w, 0, Math.sin(b) * w], [Math.cos(b) * w * 1.1, h, Math.sin(b) * w * 1.1]], 0.5, K.bone, { color: 0x6d4a35, seg: 6 }).ball(h * 0.45, [Math.cos(b) * w * 1.1, h + r * 0.1, Math.sin(b) * w * 1.1], K.dye, { u0: 0.2 + j * 0.1, su: 0.2, glow: 0.35, seg: 10, rows: 7, scale: [1.2, 0.7, 1.2] }); }
      const b = big ? PI / 2 : rng.range(0, TAU), w = r * 0.26, c = Math.cos(b), s = Math.sin(b), fall = y - 2; S.sheet(18, 5, (u, v) => { const o = r * 0.9 + 4 * Math.sin(Math.min(1, u * 4) * PI * 0.5), q = (v - 0.5) * 2 * w * (1 - u * 0.25); return [c * o - s * q, (u < 0.06 ? 1.2 : 0) - fall * u ** 1.2, s * o + c * q]; }, K.lava, { su: fall / 7, sv: 2, glow: 0.9 }); p.add(S.mesh(mat)); return [p, y, rng.range(0, 6)];
    });
    const S = new Sculpt(); S.put(new THREE.CircleGeometry(R * 0.86, 40).rotateX(-PI / 2), K.lava, { at: [0, 0.7, 0], su: 16, sv: 16, glow: 0.8 }).ring(R * 0.87, 3, [0, 0, 0], K.crust, { rot: [PI / 2, 0, 0], color: 0x4a2432, su: 30, sv: 2 }); g.add(S.mesh(mat));
    return (t) => list.forEach(([p, y, a]) => { p.position.y = y + 2.2 * Math.sin(t * 0.4 + a) - 2; });
  },
  idols({ g, mat, rng, room }) {
    const n = rng.pick([5, 7]), R = Math.min(room, 86), S = new Sculpt(), fire = [];
    for (let i = 0; i < n; i++) { const f = (i / (n - 1) - 0.5) * 2, mid = 1 - Math.abs(f), k = 0.95 + mid * 0.85, x = f * R * 0.78, z = -mid * 26 + 6, h = 62 * k, w = 9.5 * k, nod = rng.range(-3, 3);
      S.cone(w * 1.35, w * 1.05, 7 * k, [x, 0, z], K.rock, { seg: 8, color: 0x7d5a52, su: 8, sv: 3 }); const neck = Array.from({ length: 18 }, (_, j) => { const t = j / 17; return [x + nod * t * t, 5 * k + (h - 8 * k) * t, z + 5 * k * Math.sin(t * PI * 1.9) * (0.4 + 0.6 * t)]; }); S.tube(neck, (t) => w * (0.95 - 0.42 * Math.sin(t * PI * 0.62)), K.rock, { seg: 9, per: 7, sv: 5, color: 0x9a6c5c, glow: 0.08 });
      const [hx, hy, hz] = neck.at(-1); S.put(new THREE.IcosahedronGeometry(w * 1.12, 1), K.rock, { at: [hx, hy + 2, hz + 1.5 * k], scale: [0.85, 1, 1.15], color: 0x9a6c5c, su: 4, sv: 4 }).tube([[hx, hy + 2, hz + 7 * k], [hx, hy + 1, hz + 13 * k], [hx, hy - 6 * k, hz + 15.5 * k]], (t) => 5.4 * k * (1 - t * 0.8), K.rock, { seg: 7, per: 5, sv: 4, color: 0x6a4640 });
      for (const s of [-1, 1]) S.ball(1.5 * k, [hx + s * 7.4 * k, hy + 4.4 * k, hz + 7.6 * k], K.lamp, { color: 0xff7a1c, glow: 1.2, seg: 10, rows: 8 }); S.ring(w * 0.95, 1.1 * k, [hx, hy + 8 * k, hz], K.gold, { rot: [PI / 2, 0, 0], su: 10, glow: 0.35, rows: 24 }); fire.push([[hx, hy + 8.4 * k, hz], k * 0.9]); }
    S.tube(Array.from({ length: 24 }, (_, i) => { const f = (i / 23 - 0.5) * 2; return [f * R * 0.86, 0.5, 22 - (1 - Math.abs(f)) * 6]; }), 3.4, K.lava, { seg: 7, per: 8, sv: 2, glow: 0.8 }); g.add(S.mesh(mat)); flames(g, fire, 6, 20);
  },

  // ---- concrete city
  twist({ g, mat, rng, room }) {
    const sides = rng.pick([3, 4, 4, 5, 6]), r = Math.min(room * 0.42, 30), parts = rng.int(3, 5), h = 190 / parts, turn = rng.range(1.1, 2.4) * (rng.chance(0.5) ? 1 : -1), floors = [], wall = rng.pick([0xffb45a, 0xff6f91, 0x5a7dff, 0x37c7a8]);
    for (let p = 0; p < parts; p++) { const S = new Sculpt(), t0 = p / parts, size = (t) => r * (1.08 - 0.62 * t); const at = (u, q) => { const t = t0 + u / parts, i = Math.floor(q), f = q - i, a = (i / sides) * TAU + turn * u, b = ((i + 1) / sides) * TAU + turn * u, w = size(t); return [lerp(Math.cos(a), Math.cos(b), f) * w, h * u, lerp(Math.sin(a), Math.sin(b), f) * w]; };
      for (let i = 0; i < sides; i++) S.sheet(16, 3, (u, v) => at(u, i + Math.min(v, 0.9999)), K.windows, { su: Math.round(h / 3.8), sv: 9, color: wall, glow: 0.12 }); for (let i = 0; i < sides; i++) S.tube(Array.from({ length: 17 }, (_, j) => at(j / 16, i)), 0.65, K.neon, { seg: 5, per: 160, u0: i * 0.2 + p * 0.1, glow: 0.9 });
      S.cone(size(t0) * 1.12, size(t0) * 1.12, 2.4, [0, -1.2, 0], K.bands, { seg: 24, su: 6, glow: 0.5 }).put(new THREE.CircleGeometry(size(t0 + 1 / parts) * 1.04, 24).rotateX(-PI / 2), K.checker, { at: [0, h, 0], su: 6, sv: 6 }); const f = hang(g, [0, p * h, 0]); f.add(S.mesh(mat)); floors.push([f, p % 2 ? -1 : 1, p * turn]); }
    const T = new Sculpt(); T.cone(2.4, 0.1, 46, [0, 190, 0], K.neon, { seg: 8, su: 0, sv: 0.5, glow: 1 }); g.add(T.mesh(mat)); return (t) => floors.forEach(([f, d, a]) => { f.rotation.y = a + d * t * 0.10; });
  },
  penrose({ g, mat, rng, room }) {
    const L = clamp(room * 0.95, 58, 92), w = L * 0.17, S = new Sculpt(), p = hang(g, [0, L * 0.92, 0]), tilt = hang(p), k = rng.pick([K.checker, K.bands, K.checker]);
    const bar3 = (a, b, i) => { const c = a.map((x, j) => (x + b[j]) / 2), d = a.map((x, j) => Math.abs(x - b[j]) + w); S.box(...d, c, k, { su: 6, sv: 6, u0: i * 0.33, color: [0xffffff, 0xffb8d8, 0xb8f4ff][i], glow: 0.4 }); };
    const h = L / 2; bar3([-h, -h, -h], [h, -h, -h], 0); bar3([h, -h, -h], [h, h, -h], 1); bar3([h, h, -h], [h, h, h], 2);          // three beams that only meet when seen along their diagonal
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 1, 1).normalize(), new THREE.Vector3(0, 0, 1)); const m = S.mesh(mat); m.quaternion.copy(q); tilt.add(m);
    const B = new Sculpt(); B.cone(L * 0.42, L * 0.36, 5, [0, 0, 0], K.checker, { seg: 48, su: 24, sv: 1, glow: 0.3 }); for (let i = 0; i < 4; i++) B.ring(L * (0.34 - i * 0.07), 0.8, [0, 6 + i * 4, 0], K.neon, { rot: [PI / 2, 0, 0], su: 0, u0: i * 0.2, glow: 1 }); g.add(B.mesh(mat));
    return (t) => { const a = t * 0.16; p.rotation.y = a - 0.92 * Math.sin(a); tilt.rotation.z = t * 0.05; p.position.y = L * 0.98 + 3 * Math.sin(t * 0.4); };             // lingers where the trick works, then turns to show how it is done
  },
  discoball({ g, mat, rng, room }) {
    const R = clamp(room * 0.42, 26, 42), H = R + 46, ball = hang(g, [0, H, 0]), S = new Sculpt(), span = Math.min(room, R * 1.9); S.ball(R, [0, 0, 0], K.mirror, { su: 44, sv: 22, seg: 48, rows: 30, glow: 0.25 }); ball.add(S.mesh(mat));
    const A = new Sculpt(), legs = rng.int(3, 5); ring(legs, (a) => A.tube(Array.from({ length: 22 }, (_, i) => { const u = (i / 21) * PI * 0.5; return [Math.cos(a) * span * Math.cos(u) ** 0.8, (H + R + 14) * Math.sin(u) ** 0.8, Math.sin(a) * span * Math.cos(u) ** 0.8]; }), (t) => 3.4 - 1.6 * t, K.bands, { seg: 10, per: 24, glow: 0.4 })); A.tube([[0, H + R + 13, 0], [0, H + R - 1, 0]], 1.2, K.gold, { seg: 8, per: 2 }).cone(span * 0.8, span * 0.75, 3, [0, 0, 0], K.checker, { seg: 48, su: 30, sv: 1, glow: 0.4 }); g.add(A.mesh(mat));
    const rays = ring(rng.int(7, 10), (a, i) => { const p = hang(ball), b = beam(2, 15, 150, { hue: i * 0.13, power: 0.55 }); p.rotation.set(0, a, 0); b.rotation.z = -PI / 2 + rng.range(-0.55, 0.75); p.add(b); return b; }); void rays; return (t) => { ball.rotation.y = t * 0.13; };
  },

  // ---- frozen
  cathedral({ g, mat, rng, room }) {
    const S = new Sculpt(), W = Math.min(room * 0.36, 30), L = Math.min(room * 0.8, 74), H = rng.range(46, 60), towers = rng.int(1, 2) * 2, roof = H * 0.45, spire = (x, z, r, h, tip) => { S.cone(r, r * 0.86, h, [x, 0, z], K.glass, { seg: 8, su: 8, sv: h / 5, glow: 0.4 }).cone(r * 1.12, r * 1.12, 2, [x, h, z], K.ice, { seg: 8, su: 4, glow: 0.4 }).cone(r, 0.05, tip, [x, h + 2, z], K.ice, { seg: 8, su: 4, sv: 6, glow: 0.45 }); ring(4, (a) => S.cone(r * 0.28, 0.03, tip * 0.42, [x + Math.cos(a) * r, h + 2, z + Math.sin(a) * r], K.ice, { seg: 5, glow: 0.5 })); };
    S.box(W * 2, H, L, [0, H / 2, -L * 0.2], K.glass, { su: 14, sv: 9, glow: 0.5 }); S.sheet(1, 2, (u, v) => [lerp(-W * 1.06, W * 1.06, v), H + roof * (1 - Math.abs(v * 2 - 1)), lerp(-L * 0.7, L * 0.31, u)], K.ice, { su: 12, sv: 6, glow: 0.35 }); S.sheet(1, 2, (u, v) => [lerp(-W, W, v), u ? H + roof * 0.97 * (1 - Math.abs(v * 2 - 1)) : H, L * 0.302], K.ice, { su: 4, sv: 6, glow: 0.4 });
    for (const s of [-1, 1]) { spire(s * (W + 5), L * 0.24, 7.5, H * 1.35, H * 0.95); if (towers > 2) spire(s * (W + 3), -L * 0.62, 5.5, H, H * 0.6); for (let i = 0; i < 5; i++) { const z = lerp(-L * 0.5, L * 0.08, i / 4); S.tube([[s * (W + 20), 0, z], [s * (W + 18), H * 0.45, z], [s * (W + 9), H * 0.75, z], [s * W, H * 0.86, z]], 1.5, K.ice, { seg: 6, per: 5, glow: 0.35 }).cone(2.3, 0.05, 15, [s * (W + 18), H * 0.44, z], K.ice, { seg: 6, glow: 0.45 }); } }
    spire(0, -L * 0.2, 6, H + roof * 0.8, H * 1.1); const rose = hang(g, [0, H * 0.72, L * 0.3 + 0.8]), r = W * 0.6, petals = rng.int(8, 14), Q = new Sculpt(); Q.ring(r, 1.3, [0, 0, 0], K.ice, { su: 10, glow: 0.7 }).ring(r * 0.45, 0.8, [0, 0, 0], K.ice, { su: 6, glow: 0.7 }); ring(petals, (a, i) => Q.sheet(6, 4, (u, v) => { const l = lerp(r * 0.12, r * 0.97, u), b = a + ((v - 0.5) * TAU * 0.86) / petals; return [Math.cos(b) * l, Math.sin(b) * l, 0.3]; }, K.neon, { su: 0.2, u0: i * 0.17, glow: 1 })); rose.add(Q.mesh(mat));
    for (let i = 0; i < 4; i++) S.tube(Array.from({ length: 15 }, (_, j) => { const x = (j / 14) * 2 - 1, w = 10 - i * 1.7; return [x * w, 24 * (1 - Math.abs(x) ** 2.2), L * 0.31 + 3.4 - i]; }), 0.8, K.ice, { seg: 6, u0: i * 0.3, glow: 0.6 }); S.sheet(1, 12, (u, v) => { const x = v * 2 - 1; return [x * 5.2, u * 19 * (1 - Math.abs(x) ** 2.2), L * 0.305]; }, K.lamp, { color: 0xffd58a, glow: 0.9 }); g.add(S.mesh(mat));
    const light = beam(3, 26, 130, { hue: rng.next(), power: 0.9 }); light.position.set(0, H + roof, -L * 0.2); g.add(light); return (t) => { rose.rotation.z = t * 0.08; };
  },
  tree({ g, mat, rng, room }) {
    const S = new Sculpt(), leaves = [], spread = Math.min(room / 72, 1.35), grow = (p, dir, len, r, depth) => {
      const bend = new THREE.Vector3(rng.range(-0.3, 0.3), rng.range(0.02, 0.25), rng.range(-0.3, 0.3)), mid = p.clone().addScaledVector(dir, len * 0.5), d2 = dir.clone().add(bend).normalize(), end = mid.clone().addScaledVector(d2, len * 0.5); S.tube([p.toArray(), mid.toArray(), end.toArray()], (t) => r * (1 - t * 0.38), K.ice, { seg: Math.max(4, 9 - depth), per: 6, sv: 3, glow: 0.4 });
      if (depth === 4) { leaves.push([end.toArray(), rng.range(0.7, 1.7)]); return; } const n = depth ? rng.int(2, 3) : rng.int(5, 6), a0 = rng.range(0, 6); for (let i = 0; i < n; i++) { const a = a0 + (i / n) * TAU, out = depth ? rng.range(0.5, 0.95) : rng.range(0.7, 1.1); grow(end, d2.clone().addScaledVector(new THREE.Vector3(Math.cos(a), 0, Math.sin(a)), out).add(new THREE.Vector3(0, 0.1, 0)).normalize(), len * rng.range(0.62, 0.76) * (depth ? 1 : spread), r * 0.6, depth + 1); }
    };
    grow(new THREE.Vector3(0, -2, 0), new THREE.Vector3(0, 1, 0), 44, 7.5, 0); ring(7, (a) => S.tube([[Math.cos(a) * 3, 13, Math.sin(a) * 3], [Math.cos(a) * 12, 3, Math.sin(a) * 12], [Math.cos(a + 0.3) * 27, -2, Math.sin(a + 0.3) * 27]], (t) => 3.6 * (1 - t) + 0.4, K.ice, { seg: 6, per: 6, glow: 0.35 })); g.add(S.mesh(mat));
    const F = new Sculpt(); F.put(new THREE.OctahedronGeometry(2.6, 0), K.neon, { scale: [0.7, 1.5, 0.7], su: 0.3, sv: 0.2, glow: 0.9 }); for (let i = 0; i < 4; i++) F.put(new THREE.OctahedronGeometry(1.5, 0), K.neon, { at: [Math.cos(i * 1.57) * 3, 1 - i, Math.sin(i * 1.57) * 3], scale: [0.7, 1.5, 0.7], u0: 0.15 * i, su: 0.2, glow: 0.8 }); const im = F.instanced(mat, leaves.length); g.add(im); const halo = beam(24, 6, 110, { hue: 0.5, power: 0.5 }); g.add(halo);
    return (t) => { leaves.forEach(([p, s], i) => setAt(im, i, [p[0], p[1] + 0.8 * Math.sin(t * 0.7 + i), p[2]], t * 0.3 + i, s)); im.instanceMatrix.needsUpdate = true; };
  },
  globe({ g, mat, rng, room }) {
    const R = Math.min(room * 0.8, 58), Y = R * 0.92 + 8, S = new Sculpt(); S.lathe([[R * 0.9, 0], [R * 0.95, 4], [R * 0.8, 8], [R * 0.72, 14], [R * 0.62, 16]], [0, 0, 0], K.gold, { su: 18, sv: 3, glow: 0.25 }); S.sheet(8, 40, (u, v) => { const a = v * TAU, r = R * 0.86 * (1 - u); return [Math.cos(a) * r, Y - R * 0.44 + 5 * (1 - (1 - u) ** 2) + 1.4 * Math.sin(a * 3) * (1 - u) * u * 4, Math.sin(a) * r]; }, K.ice, { su: 4, sv: 12, glow: 0.45 }); const floor = Y - R * 0.44 + 2;
    for (let i = 0, n = rng.int(9, 14); i < n; i++) { const a = i * 2.4, r = R * 0.62 * Math.sqrt((i + 0.6) / n), w = rng.range(3, 5), h = rng.range(4, 8), x = Math.cos(a) * r, z = Math.sin(a) * r; if (rng.chance(0.55)) S.box(w * 1.5, h, w * 1.5, [x, floor + h / 2, z], K.windows, { su: 4, sv: 3, color: rng.pick([0xff9a5a, 0xff6f91, 0x7a9dff, 0xffd76a]), glow: 0.3 }).cone(w * 1.35, 0.05, w * 1.2, [x, floor + h, z], K.ice, { seg: 4, rot: [0, PI / 4, 0], glow: 0.4 }); else for (let j = 0; j < 3; j++) S.cone(w * (1.1 - j * 0.25), 0.05, w * 1.3, [x, floor + 2 + j * w * 0.75, z], K.dye, { seg: 9, u0: 0.55, su: 0.1, glow: 0.3 }); }
    const bird = new Sculpt(); statue(bird, { kind: K.dye, oneLeg: true, glow: 0.4 }); const b = hang(g, [0, floor + 3, 0]); b.scale.setScalar(R / 105); b.add(bird.mesh(mat)); g.add(S.mesh(mat)); const glass = new THREE.Mesh(new THREE.SphereGeometry(R, 40, 28), veil(2, { hue: rng.next() })); glass.position.y = Y; glass.renderOrder = 3; g.add(glass);
    const F = new Sculpt(); F.put(new THREE.OctahedronGeometry(0.55, 0), K.lamp, { glow: 0.8 }); const n = 200, im = F.instanced(mat, n), fl = Array.from({ length: n }, () => [rng.range(0, TAU), Math.sqrt(rng.next()), rng.next(), rng.range(0.6, 1.5)]); g.add(im);
    return (t) => { b.rotation.y = t * 0.2; fl.forEach(([a, r, p, s], i) => { const u = (p + t * 0.03) % 1, y = lerp(0.88, -0.36, u), w = Math.sqrt(1 - y * y) * 0.92 * r * R, c = a + t * 0.12 + u * 2; setAt(im, i, [Math.cos(c) * w, Y + y * R, Math.sin(c) * w], c, s); }); im.instanceMatrix.needsUpdate = true; };
  },

  // ---- world on fire
  organ({ g, mat, rng, room }) {
    const S = new Sculpt(), W = Math.min(room, 84), n = rng.int(9, 13) * 2 + 1, tops = [], waves = rng.int(1, 3);
    for (let row = 0; row < 2; row++) for (let i = 0; i < n; i++) { const f = (i / (n - 1)) * 2 - 1, h = (row ? 44 : 72) * (0.72 + 0.5 * Math.cos(f * PI * waves) * (waves % 2 ? -1 : 1) * 0.6 + 0.42 * (1 - Math.abs(f))) + 24, r = (W / n) * 0.8, x = f * W * 0.86, z = row * 11 - 8 - (1 - Math.abs(f)) * 8; S.cone(r * 0.4, r, 10, [x, 10, z], K.gold, { seg: 14, su: 3, glow: 0.3 }).cone(r, r, h, [x, 20, z], K.gold, { seg: 14, su: 3, sv: 4, glow: 0.3 }).box(r * 1.1, 5, 0.6, [x, 27, z + r * 0.95], K.lamp, { color: 0xff6a14, glow: 1 }).ring(r * 1.04, 0.5, [x, 20 + h, z], K.neon, { rot: [PI / 2, 0, 0], su: 0, glow: 0.8, rows: 18, seg: 5 }); tops.push([[x, 18 + h, z], 0.8 + 0.35 * ((i * 5 + row) % 4) / 4]); }
    S.box(W * 1.95, 14, 34, [0, 6, 2], K.velvet, { color: 0x7d0a1c, su: 26, sv: 2, glow: 0.2 }).box(W * 2, 3, 38, [0, 14, 2], K.gold, { su: 30, glow: 0.3 }); for (let k = 0; k < 3; k++) { S.box(W * 0.9, 2, 7, [0, 13 - k * 4 + 3, 25 + k * 6], K.gold, { su: 16, glow: 0.3 }); for (let i = 0; i < 26; i++) S.box(W * 0.03, 1, 6, [(i / 25 - 0.5) * W * 0.84, 14.6 - k * 4 + 3, 25 + k * 6], K.plain, { color: i % 7 === 2 || i % 7 === 5 ? 0x120c14 : 0xfff3dc, glow: 0.4 }); }
    for (const s of [-1, 1]) S.lathe([[7, 0], [7, 3], [4, 6], [3.6, 60], [6.5, 66], [8, 70]], [s * W * 0.97, 0, 6], K.bone, { color: 0x9a7f78, su: 10, sv: 6 }), tops.push([[s * W * 0.97, 70, 6], 1.8]); g.add(S.mesh(mat)); const f = flames(g, tops, (W / n) * 0.8, 26);
    return (t) => { tops.forEach(([p, s], i) => setAt(f, i, p, i, s * (0.72 + 0.42 * Math.sin(t * 0.9 + p[0] * 0.09)))); f.instanceMatrix.needsUpdate = true; };
  },
  conductor({ g, mat, rng, room }) {
    const k = clamp(room / 62, 1, 1.65), b = hang(g, [0, 12, 0]); b.scale.setScalar(k); const S = new Sculpt(), { shoulder: [x, y, z], head } = statue(S, { kind: K.dye, color: 0xffd8dc, glow: 0.3 });
    S.sheet(14, 16, (u, v) => { const a = lerp(0.35, TAU - 0.35, v) + PI / 2, w = 1.09; return [Math.cos(a) * 15 * w, 52 + Math.sin(a) * 14.5 * w, lerp(17, -26, u)]; }, K.velvet, { su: 1, sv: 6, color: 0x2a0d18, glow: 0.35 }); for (const s of [-1, 1]) S.sheet(10, 3, (u, v) => [s * (3 + v * 9), 48 - u * 34, -26 - u * 9 - Math.sin(u * 3) * 2], K.velvet, { su: 1, sv: 2, color: 0x2a0d18, glow: 0.35 }).cone(3, 0.4, 5, [s * 0.4, 59, 28], K.plain, { rot: [0, 0, s * PI * 0.5], color: 0xffffff, seg: 6, glow: 0.4 });
    S.cone(7.5, 6.6, 1.2, [head[0], head[1] + 6, head[2]], K.velvet, { color: 0x1c0a12, seg: 24 }).cone(5, 5.4, 11, [head[0], head[1] + 6.5, head[2]], K.velvet, { color: 0x1c0a12, seg: 24, su: 4 }).cone(5.2, 5.2, 2, [head[0], head[1] + 7, head[2]], K.neon, { seg: 24, su: 0, u0: 0.1, glow: 0.7 }); b.add(S.mesh(mat));
    const P = new Sculpt(); P.box(60 * k, 12, 44 * k, [0, 6, 0], K.gold, { su: 18, sv: 2, glow: 0.3 }).box(54 * k, 1, 40 * k, [0, 12.4, 0], K.velvet, { color: 0xb00d22, su: 14, glow: 0.3 }); g.add(P.mesh(mat)); flames(g, ring(12, (a) => [[Math.cos(a) * 36 * k, 0, Math.sin(a) * 28 * k], rng.range(0.8, 1.3)]), 5, 24);
    const arms = [-1, 1].map((s) => { const A = new Sculpt(); wing(A, 40, K.dye, { glow: 0.35 }); if (s > 0) A.tube([[37, -6, 0], [52, 12, 9], [66, 30, 18]], (t) => 1.1 - t * 0.8, K.lamp, { seg: 7, color: 0xfff4d8, glow: 0.9 }).ball(2.2, [66, 30, 18], K.lamp, { color: 0xffd05a, glow: 1.4 }); const p = hang(b, [s * x, y, z]); p.scale.x = s; p.add(A.mesh(mat)); return p; });
    return (t) => { const q = t * 1.05; arms[1].rotation.set(0, -0.5 + 0.35 * Math.sin(q), 0.45 + 0.42 * Math.sin(q * 2)); arms[0].rotation.set(0, 0.5 + 0.2 * Math.sin(q * 0.5), -(0.35 + 0.3 * Math.sin(q + 1))); b.rotation.y = 0.12 * Math.sin(t * 0.3); };
  },
  crown({ g, mat, rng, room }) {
    const R = Math.min(room * 0.62, 52), c = hang(g, [0, 66, 0]), S = new Sculpt(), n = rng.int(7, 11), fire = [], tall = rng.range(26, 36);
    S.sheet(6, n * 12, (u, v) => { const a = v * TAU, pt = Math.abs(((v * n) % 1) * 2 - 1), top = 9 + tall * pt ** 1.6, r = R * (1 + 0.13 * u); return [Math.cos(a) * r, lerp(-7, top, u), Math.sin(a) * r]; }, K.gold, { su: 1, sv: n * 5, glow: 0.35 }); for (const y of [-7, 1]) S.ring(R * (y > 0 ? 1.05 : 1.01), 2.1, [0, y, 0], K.gold, { rot: [PI / 2, 0, 0], su: 40, glow: 0.4, rows: 90 });
    ring(n, (a, i) => { const p = [Math.cos(a) * R * 1.13, 9 + tall, Math.sin(a) * R * 1.13]; S.ball(3.4, p, K.neon, { su: 0, u0: i * 0.17, glow: 0.8, seg: 12, rows: 8 }).put(new THREE.OctahedronGeometry(4.2, 0), K.ice, { at: [Math.cos(a + PI / n) * R * 1.05, -3, Math.sin(a + PI / n) * R * 1.05], glow: 0.6 }); fire.push([[p[0], p[1] + 2, p[2]], 1]); }); c.add(S.mesh(mat)); flames(c, fire, 4.5, 24); flames(c, ring(11, (a, i) => [[Math.cos(a) * R * 0.55, -6, Math.sin(a) * R * 0.55], 0.9 + 0.3 * (i % 3)]), 9, 52);
    const B = new Sculpt(); ring(6, (a) => B.lathe([[5, 0], [5, 2], [3, 4], [2.6, 34], [5, 38]], [Math.cos(a) * R * 0.95, 0, Math.sin(a) * R * 0.95], K.bone, { color: 0x9a7f78, seg: 12, su: 8, sv: 4 })); B.cone(R * 1.2, R * 1.1, 3, [0, -1, 0], K.crust, { color: 0x3a1a1c, seg: 40, su: 20, sv: 2 }); g.add(B.mesh(mat)); const whirl = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.72, R * 0.22, 60, 32, 12, true).translate(0, 30, 0), veil(3)); g.add(whirl);
    return (t) => { c.rotation.y = t * 0.1; c.position.y = 66 + 3.5 * Math.sin(t * 0.45); };
  },
};

export const LANDMARK_KINDS = Object.keys(LANDMARKS);
export function buildLandmark(q, mat) { const g = new THREE.Group(); g.position.set(q.x, 0, q.z); g.rotation.y = q.face; const tick = LANDMARKS[q.kind]({ g, mat, rng: makeRng(q.seed), room: q.room }); return { group: g, tick }; }
