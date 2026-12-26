// Everything planWonders() laid out, drawn: sections, giants, creatures, launchers with their rings, and moving hazards.
import * as THREE from 'three';
import { TAU, lerp } from '../../core/math.js';
import { makeRng } from '../../core/rng.js';
import { moverAt } from '../../track/wonders.js';
import { awayFrom, roadTop } from '../../track/space.js';
import { offView } from '../../track/yeti.js';
import { flameMaterial } from '../psychedelia.js';
import { K, Sculpt, flameShape, setAt, veil, wonderMaterial } from './kit.js';
import { buildPassage } from './passages.js';
import { buildLandmark } from './landmarks.js';
import { ARMY, bomber, tank } from './warbirds.js';
import { LAND_FAUNA, LAND_LAUNCHERS, LAND_MOVERS, LAND_ROLLS } from './lands.js';
import { FRESH_FAUNA, FRESH_LAUNCHERS, FRESH_MOVERS, FRESH_ROLLS } from './fresh.js';

const PI = Math.PI, ring = (n, f) => Array.from({ length: n }, (_, i) => f((i / n) * TAU, i));
const bird = (S, span, kind, o = {}) => { S.sheet(10, 8, (u, v) => { const a = v * TAU, r = Math.sin(u * PI) ** 0.7 * span * 0.09; return [Math.cos(a) * r, Math.sin(a) * r, lerp(-0.42, 0.42, u) * span]; }, kind, o); for (const s of [-1, 1]) S.sheet(9, 4, (u, v) => [s * u * span * 0.5, 0, span * (0.13 - 0.10 * u * u - v * 0.30 * (1 - u) ** 0.7)], kind, o); return S; };

/** What flies, swims or hangs in the sky. Each returns [objects, tick]. */
const FAUNA = {
  ...LAND_FAUNA, ...FRESH_FAUNA,
  saucers(mat, rng, b) { const S = new Sculpt(); S.lathe([[0.1, -1.6], [4, -1.2], [8, 0], [4.4, 1.1], [3, 1.3]], [0, 0, 0], K.bands, { su: 8, glow: 0.45 }).ball(3, [0, 1.2, 0], K.glass, { su: 4, sv: 3, glow: 0.7 }); ring(8, (a, i) => S.ball(0.6, [Math.cos(a) * 6.4, -0.8, Math.sin(a) * 6.4], K.neon, { su: 0, u0: i * 0.12, glow: 1, seg: 6, rows: 5 })); return fly(S, mat, rng, b, 9, { lo: 45, hi: 110, speed: 13, size: [0.8, 2.2], hover: 5 }); },
  balloons(mat, rng, b) { const S = new Sculpt(); S.sheet(16, 18, (u, v) => { const a = v * TAU, r = 9 * Math.sin((0.06 + u * 0.94) * PI) ** 0.8 * (0.62 + 0.42 * u) * (1 + 0.03 * Math.cos(a * 9)); return [Math.cos(a) * r, 5 + 20 * u, Math.sin(a) * r]; }, K.dye, { su: 0.1, sv: 2, glow: 0.35 }).box(3, 2.4, 3, [0, 0, 0], K.bone, { color: 0x9c6b3a }); for (const [x, z] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) S.tube([[x, 1, z], [x * 1.9, 7, z * 1.9]], 0.1, K.gold, { seg: 4 }); return fly(S, mat, rng, b, 14, { lo: 38, hi: 130, speed: 2.5, size: [0.8, 1.7], hover: 4 }); },
  pterosaurs(mat, rng, b) { const S = bird(new Sculpt(), 16, K.wing, { su: 0.4, u0: 0.1, glow: 0.2 }); S.cone(0.9, 0.05, 6, [0, 0.2, 6], K.wing, { rot: [PI / 2, 0, 0], u0: 0.5, su: 0 }).cone(0.6, 0.05, 4, [0, 0.8, 6], K.wing, { rot: [-1.1, 0, 0], u0: 0.8, su: 0 }); return fly(S, mat, rng, b, 11, { lo: 34, hi: 95, speed: 15, size: [0.7, 1.9], bank: 0.35 }); },
  blimps(mat, rng, b) { const S = new Sculpt(); S.sheet(20, 18, (u, v) => { const a = v * TAU, r = 7.5 * Math.sin(u * PI) ** 0.62; return [Math.cos(a) * r, Math.sin(a) * r, lerp(-22, 22, u)]; }, K.bands, { su: 6, glow: 0.4 }).box(3, 2.6, 10, [0, -8.4, 2], K.windows, { su: 5, sv: 1, color: 0xffb45a, glow: 0.5 }); ring(4, (a) => S.box(Math.abs(Math.cos(a)) * 9 + 0.5, Math.abs(Math.sin(a)) * 9 + 0.5, 6, [Math.cos(a) * 5.5, Math.sin(a) * 5.5, -18], K.checker, { su: 2, sv: 2 })); return fly(S, mat, rng, b, 6, { lo: 85, hi: 150, speed: 5, size: [0.8, 1.6], hover: 2 }); },
  mantas(mat, rng, b) { const S = bird(new Sculpt(), 22, K.wing, { su: 0.35, u0: 0.4, glow: 0.45 }); S.tube([[0, 0, -8], [0, 0.6, -16], [0, -0.4, -24]], (t) => 0.5 * (1 - t) + 0.05, K.wing, { seg: 5, per: 1e5, u0: 0.4 }); return fly(S, mat, rng, b, 9, { lo: 38, hi: 90, speed: 8, size: [0.8, 2], bank: 0.25 }); },
  phoenix(mat, rng, b) { const S = bird(new Sculpt(), 34, K.wing, { su: 0.5, glow: 0.8 }); for (let i = -2; i <= 2; i++) S.tube([[i * 0.6, 0, -13], [i * 2.4, 1, -24], [i * 4, -1, -38]], (t) => 1.1 * Math.sin((t * 0.9 + 0.1) * PI) + 0.1, K.lava, { seg: 6, per: 5, glow: 1 }); return fly(S, mat, rng, b, 3, { lo: 48, hi: 85, speed: 15, size: [1, 1.5], bank: 0.4 }); },
  /** Two flights of bombers crossing high up, one from each army, each on its own business. */
  bombers(mat, rng, b) { const out = [], ticks = [], cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, far = Math.hypot(b.x1 - b.x0, b.z1 - b.z0) / 2 + 420; for (const side of [0, 1]) { const S = new Sculpt(); bomber(S, ARMY[side]); const n = 5, im = S.instanced(mat, n), a = rng.range(0, TAU), y = 128 + side * 34, off = rng.range(-120, 120), T = (2 * far) / 21, t0 = rng.range(0, T); out.push(im); ticks.push((t) => { const x = -far + ((((t + t0) % T) + T) % T) * 21; for (let i = 0; i < n; i++) { const w = i - 2, l = x - Math.abs(w) * 26, o = off + w * 34; setAt(im, i, [cx + Math.sin(a) * l + Math.cos(a) * o, y + 1.5 * Math.sin(t * 0.7 + i), cz + Math.cos(a) * l - Math.sin(a) * o], a, 1, 0, 0.03 * Math.sin(t * 0.5 + i)); } im.instanceMatrix.needsUpdate = true; }); } return [out, (t) => ticks.forEach((f) => f(t))]; },
  /** Barrage balloons on cables, shaped like something you know. */
  barrage(mat, rng, b, track, spot) {
    const S = new Sculpt(); S.sheet(16, 14, (u, v) => { const a = v * TAU, r = 6.5 * Math.sin((0.04 + 0.96 * u) * PI) ** 0.6 * (1.1 - 0.35 * u); return [Math.cos(a) * r, Math.sin(a) * r, lerp(13, -14, u)]; }, K.plain, { color: 0xff9cc0, glow: 0.25 }); for (const a of [PI / 2, PI * 7 / 6, PI * 11 / 6]) S.ball(3.4, [Math.cos(a) * 5.4, Math.sin(a) * 5.4, -12], K.plain, { color: 0xe2402b, glow: 0.2, scale: [0.75, 0.75, 1.5], at: [Math.cos(a) * 5, Math.sin(a) * 5, -11], seg: 10, rows: 7 });
    S.tube([[0, 0.4, 11], [0, 0.2, 14.6], [0, -1.6, 16.6]], (t) => 2.6 * (1 - t) ** 0.7 + 0.1, K.plain, { color: 0x1a141c, seg: 9 }); for (const s of [-1, 1]) S.ball(1.1, [s * 4.6, 2.2, 9], K.plain, { color: 0xffffff, glow: 0.3, seg: 8, rows: 6 }).ball(0.55, [s * 5.3, 2.3, 9.7], K.plain, { color: 0x1a141c, seg: 6, rows: 5 }); S.tube([[0, -6, 0], [0, -46, 0], [0, -90, 0]], 0.13, K.plain, { color: 0x1a141c, seg: 4 });
    const n = 9, im = S.instanced(mat, n), list = Array.from({ length: n }, () => ({ ...spot(34, 200), y: rng.range(46, 74), a: rng.range(0, TAU), k: rng.range(0.8, 1.25) })); return [[im], (t) => { list.forEach((q, i) => setAt(im, i, [q.x + 2 * Math.sin(t * 0.3 + q.a), q.y + 1.6 * Math.sin(t * 0.45 + q.a * 2), q.z], 0.6 + 0.25 * Math.sin(t * 0.16 + q.a), q.k, 0.05 * Math.sin(t * 0.4 + q.a))); im.instanceMatrix.needsUpdate = true; }];
  },
  whale(mat, rng, b, track, spot) {
    const S = new Sculpt(); S.sheet(26, 16, (u, v) => { const a = v * TAU, r = 9 * Math.sin(Math.min(1, u * 1.04) * PI) ** 0.55 * (1 - 0.55 * u), z = lerp(24, -24, u); return [Math.cos(a) * r, Math.sin(a) * r * 0.86 + 5 * Math.max(0, u - 0.6) ** 1.3, z]; }, K.dye, { su: 0.35, sv: 1, u0: 0.5, glow: 0.25 }); for (const s of [-1, 1]) S.sheet(6, 3, (u, v) => [s * (7 + u * 12), -3 - u * 3, 8 - v * 6 * (1 - u) - u * 6], K.dye, { u0: 0.7, su: 0.2, glow: 0.25 }).sheet(6, 3, (u, v) => [s * u * 11, 2.4 + u * 1.4, -23 - u * 6 - v * 6 * (1 - u)], K.dye, { u0: 0.7, su: 0.2, glow: 0.25 }).ball(0.9, [s * 7.6, 0.6, 15], K.plain, { color: 0x0a0810 });
    const p = new THREE.Group(), q = spot(60, 260), a = rng.range(0, TAU); p.add(S.mesh(mat)); p.rotation.order = 'YXZ'; const pool = new Sculpt(); pool.put(new THREE.CircleGeometry(46, 40).rotateX(-PI / 2), K.water, { at: [0, 0.5, 0], color: 0x220000, su: 9, sv: 9, glow: 0.3 }); const w = pool.mesh(mat); w.position.set(q.x, 0, q.z);
    return [[p, w], (t) => { const u = ((t + 4) % 11) / 5.5, k = Math.min(1, u), x = lerp(-28, 28, k); p.visible = u < 1; p.position.set(q.x + Math.sin(a) * x, -16 + 74 * Math.sin(k * PI), q.z + Math.cos(a) * x); p.rotation.set(-1.15 * Math.cos(k * PI), a, 0.35 * Math.sin(k * PI)); }];
  },
  aurora(mat, rng, b) { const cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, out = []; for (let i = 0; i < 4; i++) { const R = rng.range(330, 520), a0 = rng.range(0, TAU), sweep = rng.range(1.1, 2), y = rng.range(120, 170), h = rng.range(120, 210), g = new THREE.PlaneGeometry(1, 1, 64, 10), p = g.attributes.position; for (let j = 0; j < p.count; j++) { const u = p.getX(j) + 0.5, v = p.getY(j) + 0.5, a = a0 + sweep * u, r = R + 40 * Math.sin(u * 11 + i); p.setXYZ(j, cx + Math.cos(a) * r, y + v * h, cz + Math.sin(a) * r); } g.computeVertexNormals(); const m = new THREE.Mesh(g, veil(1, { hue: rng.next(), power: 1.2 })); m.frustumCulled = false; out.push(m); } return [out, null]; },
  twisters(mat, rng, b, track, spot) { const list = Array.from({ length: 3 }, () => { const q = spot(74, 230), h = rng.range(90, 150), m = new THREE.Mesh(new THREE.CylinderGeometry(h * 0.26, 3.5, h, 28, 20, true).translate(0, h / 2, 0), veil(3, { power: 1.1 })); m.frustumCulled = false; return [m, q, rng.range(0, 6)]; }); return [list.map((x) => x[0]), (t) => list.forEach(([m, q, a]) => m.position.set(q.x + 14 * Math.sin(t * 0.13 + a), 0, q.z + 14 * Math.cos(t * 0.17 + a)))]; },
};
/** A flock on wide, slow, looping paths over the whole course. */
function fly(S, mat, rng, b, n, { track = Wonders.road, lo, hi, speed, size, hover = 0, bank = 0 }) {
  const span = S.parts.reduce((m, g) => { const p = g.attributes.position; for (let i = 0; i < p.count; i++) m = Math.max(m, Math.hypot(p.getX(i), p.getY(i), p.getZ(i))); return m; }, 0), im = S.instanced(mat, n), cx = (b.x0 + b.x1) / 2, cz = (b.z0 + b.z1) / 2, W = (b.x1 - b.x0) / 2 + 60, D = (b.z1 - b.z0) / 2 + 60, list = Array.from({ length: n }, () => ({ w: W * rng.range(0.3, 1), d: D * rng.range(0.3, 1), a: rng.range(0, TAU), y: rng.range(lo, hi), s: rng.range(...size), dir: rng.chance(0.5) ? 1 : -1, k: rng.range(0.8, 1.2) }));
  // nobody flies through the racers: each keeps well above the highest road on its way
  if (track) for (const q of list) { let top = -1e9; for (let i = 0; i < 180; i++) { const a = (i / 180) * TAU; top = Math.max(top, roadTop(track, cx + Math.cos(a) * q.w, cz + Math.sin(a) * q.d, span * q.s + 12)); } q.y = Math.max(q.y, top + 6 + (hover || 6) + span * q.s); }
  return [[im], (t) => { list.forEach((q, i) => { const a = q.a + (q.dir * q.k * speed * t) / ((q.w + q.d) / 2), dx = -Math.sin(a) * q.w * q.dir, dz = Math.cos(a) * q.d * q.dir; setAt(im, i, [cx + Math.cos(a) * q.w, q.y + (hover || 6) * Math.sin(t * 0.35 + q.a * 3), cz + Math.sin(a) * q.d], Math.atan2(dx, dz), q.s, 0, bank * q.dir); }); im.instanceMatrix.needsUpdate = true; }];
}

/** Moving hazards, drawn standing on y = 0 with radius about r. */
const MOVERS = {
  ...LAND_MOVERS, ...FRESH_MOVERS,
  saucer(S) { S.lathe([[0.1, 0.7], [1.6, 0.8], [2.7, 1.5], [1.6, 2.1], [1, 2.2]], [0, 0, 0], K.bands, { su: 6, glow: 0.6 }).ball(1.1, [0, 2.1, 0], K.glass, { su: 3, sv: 2, glow: 0.8 }); }, beachball(S) { S.ball(2.7, [0, 0, 0], K.bands, { su: 6, sv: 0, seg: 24, glow: 0.4 }); }, boulder(S) { S.put(new THREE.IcosahedronGeometry(2.7, 1), K.crust, { color: 0x5a2f35, su: 5, sv: 4, glow: 0.4 }); },
  wrecker(S) { S.ball(2.3, [0, 2.6, 0], K.checker, { su: 10, sv: 6, seg: 20, glow: 0.4 }).tube([[0, 4.8, 0], [0, 26, 0]], 0.18, K.gold, { seg: 5 }).ring(0.7, 0.2, [0, 5.2, 0], K.gold, { rows: 14 }); }, snowball(S) { S.put(new THREE.IcosahedronGeometry(2.8, 2), K.ice, { su: 4, sv: 3, glow: 0.5 }); },
  tank,
  chandelier(S) { S.ring(2.3, 0.18, [0, 1.8, 0], K.gold, { rot: [PI / 2, 0, 0], su: 8, glow: 0.5, rows: 28 }).ring(1.2, 0.14, [0, 3, 0], K.gold, { rot: [PI / 2, 0, 0], su: 6, glow: 0.5, rows: 20 }).tube([[0, 0.6, 0], [0, 26, 0]], 0.14, K.gold, { seg: 5 }).ball(0.7, [0, 0.8, 0], K.ice, { glow: 0.7, seg: 10, rows: 8 }); ring(8, (a) => S.cone(0.2, 0.2, 0.8, [Math.cos(a) * 2.3, 1.9, Math.sin(a) * 2.3], K.plain, { color: 0xfff1d6, seg: 6 }).ball(0.3, [Math.cos(a) * 2.3, 3, Math.sin(a) * 2.3], K.lamp, { color: 0xffb040, glow: 1.3, seg: 6, rows: 5, scale: [1, 1.7, 1] })); },
};
const ROLLS = new Set(['beachball', 'boulder', 'snowball', ...LAND_ROLLS, ...FRESH_ROLLS]);

/** Launch plates. Drawn on y = 0, bird runs towards +z, half-width w. */
const LAUNCHERS = {
  ...LAND_LAUNCHERS, ...FRESH_LAUNCHERS,
  dish(S, w) { S.lathe([[1, 0.25], [w * 0.7, 0.35], [w, 0.7], [w * 1.06, 0.1]], [0, 0, 0], K.bands, { su: 6, glow: 0.7 }); }, spout(S, w) { S.put(new THREE.CircleGeometry(w, 30).rotateX(-PI / 2), K.water, { at: [0, 0.3, 0], color: 0x880000, su: 5, sv: 5, glow: 0.5 }).ring(w, 0.4, [0, 0.2, 0], K.neon, { rot: [PI / 2, 0, 0], su: 0, glow: 0.9 }); }, geyser(S, w) { S.put(new THREE.CircleGeometry(w * 0.85, 30).rotateX(-PI / 2), K.lava, { at: [0, 0.3, 0], su: 4, sv: 4, glow: 0.9 }).ring(w * 0.9, 0.5, [0, 0.1, 0], K.crust, { rot: [PI / 2, 0, 0], color: 0x4a2432, su: 12, sv: 2, glow: 0.3 }); },
  ammo(S, w) { S.box(w * 2, 0.3, w * 1.7, [0, 0.2, 0], K.checker, { su: 6, sv: 5, color: 0xffb52e, glow: 0.4 }); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) S.box(1.5, 1.1, 1.7, [s * (w + 0.3), 0.6 + (i === 1 ? 0 : 0), (i - 1) * 2.4], K.bone, { color: 0x7d9440, su: 2, sv: 2 }).cone(0.3, 0.05, 1.1, [s * (w + 0.3), 1.2, (i - 1) * 2.4], K.plain, { color: 0xe2402b, seg: 7, glow: 0.3 }); },
  vent(S, w) { S.box(w * 2, 0.3, w * 1.6, [0, 0.2, 0], K.checker, { su: 5, sv: 4, glow: 0.5 }); for (const s of [-1, 1]) S.box(0.5, 0.7, w * 1.6, [s * w, 0.3, 0], K.neon, { su: 0, glow: 0.9 }); }, snowgun(S, w) { S.put(new THREE.CircleGeometry(w, 30).rotateX(-PI / 2), K.ice, { at: [0, 0.3, 0], su: 3, sv: 3, glow: 0.8 }).ring(w, 0.5, [0, 0.2, 0], K.ice, { rot: [PI / 2, 0, 0], su: 10, glow: 0.6 }); }, pipe(S, w) { S.ring(w, 0.7, [0, 0.2, 0], K.gold, { rot: [PI / 2, 0, 0], su: 14, glow: 0.5 }).put(new THREE.CircleGeometry(w, 30).rotateX(-PI / 2), K.lava, { at: [0, 0.3, 0], su: 5, sv: 5, glow: 1 }); },
};

export class Wonders {
  constructor(track) {
    this.group = new THREE.Group(); this.track = track; this.ticks = []; const mat = this.mat = wonderMaterial(0.45), near = wonderMaterial(1), rng = makeRng(`${track.wonderSeed}/look`), add = (...o) => this.group.add(...o);
    for (const q of track.passages) add(buildPassage(track, q, near));
    for (const q of track.landmarks) { const { group, tick } = buildLandmark(q, mat); add(group); if (tick) this.ticks.push(tick); }
    Wonders.road = track; const clear = (x, z) => { let m = 1e12; for (let i = 0; i < track.N; i += 5) m = Math.min(m, (x - track.x[i]) ** 2 + (z - track.z[i]) ** 2); m = Math.sqrt(m); if (track.moments && offView(track, x, z) < 90) return 0; return track.moments && m < 160 ? Math.min(m, awayFrom(track, x, z, 0, 1e9)) : m; }, b = track.bounds;
    const spot = (lo, hi) => { let best = { x: b.x1 + 150, z: b.z1 + 150 }; for (let i = 0; i < 160; i++) { const x = rng.range(b.x0 - 200, b.x1 + 200), z = rng.range(b.z0 - 200, b.z1 + 200), n = clear(x, z); if (n > lo && n < hi && track.landmarks.every((q) => Math.hypot(q.x - x, q.z - z) > q.room + 40)) { best = { x, z }; break; } } return best; };
    for (const k of track.fauna) { const [obj, tick] = FAUNA[k](mat, rng.fork(k), b, track, spot, fly); add(...obj); if (tick) this.ticks.push(tick); }
    this.plates = track.launchers.map((q) => { const S = new Sculpt(), c = track.sample(q.s), m = new THREE.Group(); LAUNCHERS[q.kind](S, q.w); m.add(S.mesh(near)); const v = new THREE.Mesh(new THREE.CylinderGeometry(q.w * 1.05, q.w * 0.95, 11, 24, 1, true).translate(0, 5.5, 0), veil(q.kind === 'geyser' || q.kind === 'pipe' ? 3 : 4, { power: 0.8 })); m.add(v); const x = c.x - Math.cos(c.psi) * q.d, z = c.z + Math.sin(c.psi) * q.d, y = track.heightAt(q.s, q.d), ahead = track.heightAt(q.s + 3, q.d), back = track.heightAt(q.s - 3, q.d); m.position.set(x, y + 0.05, z); m.rotation.order = 'YXZ'; m.rotation.set(-Math.atan2(ahead - back, 6), c.psi, 0); add(m); return { x, y, z }; });
    if (track.rings.length) { const S = new Sculpt(); S.ring(4.4, 0.34, [0, 0, 0], K.ring, { su: 0.4, glow: 1, rows: 40 }); this.rings = S.instanced(near, track.rings.length); this.pop = track.rings.map(() => 0); add(this.rings); }
    if (track.movers.length) { const S = new Sculpt(); MOVERS[track.movers[0].kind](S); this.movers = S.instanced(wonderMaterial(1, 'near'), track.movers.length); this.spin = new THREE.Object3D(); this.spin.rotation.order = 'YXZ'; add(this.movers); }
    this.update(0, 0);
  }
  /** A bird went through ring i: make it jump. */
  hit(i) { if (this.pop) this.pop[i] = 1; }
  update(dt, time) {
    for (const f of this.ticks) f(time); const { track } = this;
    if (this.rings) { track.rings.forEach((q, i) => { this.pop[i] = Math.max(0, this.pop[i] - dt * 1.6); setAt(this.rings, i, [q.x, q.y, q.z], q.psi, 1 + 0.05 * Math.sin(time * 1.6 + i) + 0.45 * this.pop[i]); }); this.rings.instanceMatrix.needsUpdate = true; }
    if (this.movers) { track.movers.forEach((m, i) => { const d = moverAt(m, time), c = track.sample(m.s), o = this.spin, roll = ROLLS.has(m.kind); o.position.set(c.x - Math.cos(c.psi) * d, track.heightAt(m.s, d) + (roll ? m.r : 0), c.z + Math.sin(c.psi) * d); o.rotation.set(0, c.psi, roll ? d / m.r : m.kind === 'saucer' ? 0 : 0.05 * Math.cos(time * 1.2)); o.updateMatrix(); this.movers.setMatrixAt(i, o.matrix); }); this.movers.instanceMatrix.needsUpdate = true; }
  }
}
