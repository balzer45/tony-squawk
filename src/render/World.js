// Track mesh, scenery, lights and the shared particle pool.
import { lastOfKind } from './kiln.js';
import { shine } from './finish.js';
import { Wonders } from './wonders/index.js';
import * as THREE from 'three';
import { awayFrom } from '../track/space.js';
import { openAt } from '../track/shortcut.js';
import { MOMENTS, curl, curlAt, overGap } from '../track/moments.js';
import { Moments } from './moments.js';
import { offView } from '../track/yeti.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mod, clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { SURFACES } from '../sim/tuning.js';
import { geyserState } from '../sim/FlamingoPhysics.js';
import { BIOMES, STYLES } from '../core/data.js';
import { STYLE_PROPS } from './styleProps.js';
import { LAND_PROPS } from './landProps.js';
import { FRESH_PROPS } from './freshProps.js';
import { dressTrack } from './yule.js';
import { flurry } from './flurry.js';
import { KIND, trackMaterial, groundMaterial, propMaterial, flameMaterial, makeSky, setLook, Weather, PANE } from './psychedelia.js';
import { lookOf } from './styles.js';
import { setSceneLook as bindScene } from './tsl/index.js';
import * as TSL from './tsl/index.js';
import { WarScene } from './war.js';
import { trenchAt } from '../track/war.js';

const C = (h) => new THREE.Color(h);
const PAL = { kerbA: 0xff1040, kerbB: 0xfff3f7, wall: 0xf4f1ea, wallB: 0x23b5a8, skirt: 0x5a9468 };

const ZERO3 = [[0, 0, 1], [0, 0, 1], [0, 0, 1]];

/** Extrude cross-sections along the spline into one flat-shaded mesh. only: { i0, n }, just that stretch of a shortcut's lap, for the rest of it is the main road. */
export function buildTrackMesh(track, only = null) {
  const pos = [], col = [], normal = [], trk = [];
  let kind = KIND.plain;                                   // picks the shader pattern for the quads that follow
  let curled = null;                                       // the loop or wall being built
  const P = (s, d, lift, eps) => {
    const c = track.sample(s);
    if (!curled) return [c.x - Math.cos(c.psi) * d, track.heightAt(s + eps, d) + lift, c.z + Math.sin(c.psi) * d];
    const o = { x: c.x - Math.cos(c.psi) * d, y: c.y + lift, z: c.z + Math.sin(c.psi) * d }; curl(track, clamp(s, curled.s0 + 1e-3, curled.s1 - 1e-3), o); return [o.x, o.y, o.z];
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const tri = (p, q, r, c, u = ZERO3) => {
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); a.cross(b).normalize();
    [p, q, r].forEach((v, i) => { pos.push(...v); normal.push(a.x, a.y, a.z); col.push(c.r, c.g, c.b); trk.push(u[i][0], u[i][1], kind, u[i][2]); });
  };
  // d0 < d1 (left to right as you run); wound so the visible face points up or inward.
  const lift = (l, s) => (typeof l === 'function' ? l(s) : l);
  const quad = (s0, s1, h0, h1, d0, d1, l0, l1, c) => {
    const A = P(s0, d0(h0), lift(l0, s0), 1e-4), B = P(s0, d1(h0), lift(l1, s0), 1e-4), D = P(s1, d0(h1), lift(l0, s1), -1e-4), E = P(s1, d1(h1), lift(l1, s1), -1e-4);
    const up = kind === KIND.wall, uA = [s0, up ? l0 : d0(h0), h0], uB = [s0, up ? l1 : d1(h0), h0], uD = [s1, up ? l0 : d0(h1), h1], uE = [s1, up ? l1 : d1(h1), h1];   // barriers want their height above the road, not how far across it they stand
    tri(A, B, D, c, [uA, uB, uD]); tri(B, E, D, c, [uB, uE, uD]);
  };
  const W = track.shoulder, rng = makeRng(track.seed + '/tint');
  const kerbA = C(PAL.kerbA), kerbB = C(PAL.kerbB), mud = C(SURFACES[track.shoulderType].color), wall = C(PAL.wall), wallB = C(PAL.wallB), skirt = C(PAL.skirt);
  const LANES = 8;
  const joined = track.cuts || track.main, under = only ? -0.02 : 0;   // where two roads meet the main one lies on top, then the shortcut, then the verges
  const grid = track.tour?.k ? 0 : 2;                      // no start line where a portal lets you out
  for (let i = only?.i0 ?? 0; i < (only ? only.i0 + only.n : track.N); i++) {
    if (!track.open(i * track.ds)) continue;                   // the removed stretch of a rally stage
    if (track.moments && overGap(track, (i + 0.5) * track.ds)) continue; curled = track.moments ? curlAt(track, (i + 0.5) * track.ds) : null; if (curled?.hops) curled = null; if (curled && MOMENTS[curled.kind].bare) continue;
    const s0 = i * track.ds, s1 = (i + 1) * track.ds, h0 = track.half[i], h1 = track.half[(i + 1) % track.N], mid = s0 + track.ds / 2;
    const type = track.zoneAt(mid), onRamp = track.ramps.find((r) => mid >= r.s0 && mid < r.s1);
    const base = onRamp ? C(Math.floor(i / 2) % 2 ? 0xffb300 : 0x2b2b38) : C(SURFACES[type].color).multiplyScalar(type === 'boardwalk' ? (i % 2 ? 1.12 : 0.86) : 0.96 + (Math.floor(i / 3) % 2) * 0.07);
    kind = i < grid ? KIND.plain : onRamp ? KIND.ramp : KIND[type];
    for (let k = 0; k < LANES; k++) {
      const f0 = (k / LANES) * 2 - 1, f1 = ((k + 1) / LANES) * 2 - 1;
      let c = base;
      if (i < grid) c = (i + k) % 2 ? C(0xffffff) : C(0x15151c);
      quad(s0, s1, h0, h1, (h) => f0 * h, (h) => f1 * h, under, under, c);
    }
    kind = KIND.plain;
    if (type === 'asphalt' && !onRamp && i > 2 && i % 6 < 3) quad(s0, s1, h0, h1, () => -0.13, () => 0.13, 0.02, 0.02, C(0xf2f2f2));
    const kc = Math.floor(i / 2) % 2 ? kerbA : kerbB, mc = mud.clone().multiplyScalar(0.92 + rng.next() * 0.16);
    const edge = [-1, 1].map((e) => !joined || !openAt(track, mid, e, -W)), fence = [-1, 1].map((e) => !joined || !openAt(track, mid, e)), low = [-1, 1].map((e) => (joined ? (s) => (openAt(track, s, e, -W) || openAt(track, s, e) ? -0.07 : under) : 0));   // no kerb and no barrier across a mouth
    kind = KIND.kerb;
    if (edge[0]) quad(s0, s1, h0, h1, (h) => -h, (h) => -h + 0.6, 0.03 + under, 0.03 + under, kc); if (edge[1]) quad(s0, s1, h0, h1, (h) => h - 0.6, (h) => h, 0.03 + under, 0.03 + under, kc);
    kind = KIND[track.shoulderType];
    quad(s0, s1, h0, h1, (h) => -h - W, (h) => -h, low[0], low[0], mc); quad(s0, s1, h0, h1, (h) => h, (h) => h + W, low[1], low[1], mc);
    kind = KIND.wall;
    // Barrier faces and tops, with chevrons on the outside of real bends.
    const k = track.kappa[i], sharp = Math.abs(k) > 1 / 75, stripe = Math.floor(i / 3) % 2 === 0;
    const wl = sharp && k < 0 ? kerbA : stripe ? wall : wallB, wr = sharp && k > 0 ? kerbA : stripe ? wall : wallB;
    if (fence[0]) { quad(s0, s1, h0, h1, (h) => -h - W - 0.02, (h) => -h - W, 1.1, 0, wl); quad(s0, s1, h0, h1, (h) => -h - W - 0.4, (h) => -h - W, 1.1, 1.1, wall); }
    if (fence[1]) { quad(s0, s1, h0, h1, (h) => h + W, (h) => h + W + 0.02, 0, 1.1, wr); quad(s0, s1, h0, h1, (h) => h + W, (h) => h + W + 0.4, 1.1, 1.1, wall); }
    // Embankment down past ground level.
    kind = KIND.skirt;
    if (curled) {   // no ground under it: close it from below; a wall gets a slope to stand on
      quad(s0, s1, h0, h1, (h) => -h - W - 0.4, (h) => h + W + 0.4, -0.7, -0.7, skirt); for (const e of [-1, 1]) quad(s0, s1, h0, h1, (h) => e * (h + W + 0.4) - (e < 0 ? 0 : 0.02), (h) => e * (h + W + 0.4) + (e < 0 ? 0.02 : 0), e < 0 ? -0.7 : 1.1, e < 0 ? 1.1 : -0.7, skirt);
      if (curled.kind === 'wall') { const e = curled.side, A = P(s0, e * (h0 + W + 0.4), -0.7, 0), D = P(s1, e * (h1 + W + 0.4), -0.7, 0), c0 = track.sample(s0), c1 = track.sample(s1), f = (c, h, p) => [c.x - Math.cos(c.psi) * e * (h + W + 3), -6, c.z + Math.sin(c.psi) * e * (h + W + 3)], a2 = f(c0, h0), d2 = f(c1, h1), t = (s, l) => [s, l, 1]; tri(a2, A, d2, skirt, [t(s0, 0), t(s0, A[1]), t(s1, 0)]); tri(A, D, d2, skirt, [t(s0, A[1]), t(s1, D[1]), t(s1, 0)]); }
      continue;
    }
    const drop = track.moments && track.sample(mid).y > 17 ? -4 : -(track.sample(mid).y + 6);
    const bare = [-1, 1].map((e, k) => fence[k] && (!joined || !openAt(track, mid, e, 3.5)));   // and no slope of one road lying on the other
    for (const k of [0, 1]) { const e = k ? 1 : -1, out = bare[k] ? 3.5 : 0.42; if (!fence[k]) continue; if (e < 0) quad(s0, s1, h0, h1, (h) => -h - W - out, (h) => -h - W - 0.4, drop, 1.1, skirt); else quad(s0, s1, h0, h1, (h) => h + W + 0.4, (h) => h + W + out, 1.1, drop, skirt); }
  }
  curled = null;
  // Overlays snap to the sample grid so they hug the road exactly.
  const strip = (s0, s1, range, k, lift, origin) => {
    kind = k;
    for (let i = Math.floor(s0 / track.ds); i < Math.ceil(s1 / track.ds); i++) {
      const a = i * track.ds, b2 = a + track.ds, r0 = range(a), r1 = range(b2); if (!r0 || !r1) continue;
      const A = P(a, r0[0], lift, 1e-4), B = P(a, r0[1], lift, 1e-4), D = P(b2, r1[0], lift, -1e-4), E = P(b2, r1[1], lift, -1e-4);
      const u = (s, d) => (origin ? [s - origin.s, d - origin.d, 1] : [s, d, 1]), w = C(0xffffff);
      tri(A, B, D, w, [u(a, r0[0]), u(a, r0[1]), u(b2, r1[0])]); tri(B, E, D, w, [u(a, r0[1]), u(b2, r1[1]), u(b2, r1[0])]);
    }
  };
  if (!only) for (const q of track.patches) strip(q.s - q.a, q.s + q.a, (s) => { const e = 1 - ((s - q.s) / q.a) ** 2, w = q.b * Math.sqrt(Math.max(0, e)); return [q.d - w, q.d + w]; }, KIND[q.type], 0.045);
  if (!only) for (const q of track.pads) strip(q.s - 2.6, q.s + 2.6, () => [q.d - 1.9, q.d + 1.9], KIND.pad, 0.06, q);
  if (!only) for (const q of track.geysers) strip(q.s - 3.2, q.s + 3.2, () => [q.d - 3.2, q.d + 3.2], KIND.geyser, 0.055, q);
  if (!only) for (const q of track.splits) for (let i = q.i0; i < q.i1; i++) { // island: striped sides, glowing cap
    const a = i * track.ds, b2 = a + track.ds, w0 = track.islandAt(a + 1e-3)?.w ?? 0, w1 = track.islandAt(b2 - 1e-3)?.w ?? 0, H = 1.3;
    const row = (d0, d1, l0, l1, k, c) => { kind = k; const A = P(a, q.d + d0 * w0, l0, 1e-4), B = P(a, q.d + d1 * w0, l1, 1e-4), D = P(b2, q.d + d0 * w1, l0, -1e-4), E = P(b2, q.d + d1 * w1, l1, -1e-4), up = k === KIND.wall, p0 = up ? l0 : d0, p1 = up ? l1 : d1, u = (s, d) => [s, d, 1]; tri(A, B, D, c, [u(a, p0), u(a, p1), u(b2, p0)]); tri(B, E, D, c, [u(a, p1), u(b2, p1), u(b2, p0)]); };
    row(-1, -0.75, 0, H, KIND.wall, wall); row(-0.75, 0.75, H, H, KIND.kerb, wall); row(0.75, 1, H, 0, KIND.wall, wall);
  }
  kind = KIND.plain;
  if (!only) for (const r of track.ramps) { // vertical back face of each ramp
    const c = track.sample(r.s1), W2 = c.half + W, top = [], bot = [];
    for (const d of [-W2, W2]) { top.push(P(r.s1, d, 0, -1e-3)); bot.push(P(r.s1, d, 0, 1e-3)); }
    tri(bot[0], top[0], bot[1], C(0x2b2b38)); tri(top[0], top[1], bot[1], C(0x2b2b38)); tri(bot[0], bot[1], top[0], C(0x2b2b38)); tri(top[0], bot[1], top[1], C(0x2b2b38));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aTrk', new THREE.Float32BufferAttribute(trk, 4));
  const m = new THREE.Mesh(g, trackMaterial()); m.renderOrder = 700;
  m.receiveShadow = true;
  return m;
}

const lathe = (pts, n = 14) => new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(x, y)), n);
/** Each prop: parts as [geometry, material, yOffset], a clearance from the road, and how common it is. */
const PROPS = {
  mushroom: () => ({ gap: 27, parts: [[lathe([[0.95, 0], [0.7, 1.5], [0.6, 4], [0.8, 6]], 12), std(0xfff0cf), 0], [lathe([[0.8, 0.1], [3.4, -0.25], [4.1, 0.1], [3.9, 1], [3, 2.3], [1.6, 3.15], [0, 3.4]], 20), propMaterial(0.1, 0.22, 0.3), 5.7]] }),
  lamp: () => ({ gap: 27, parts: [[new THREE.CylinderGeometry(1.3, 2, 2.4, 14), chrome(), 1.2], [lathe([[1.3, 0], [1.9, 2], [1.7, 4.5], [1, 8]], 16), propMaterial(0.45, 0.16, 0.7), 2.4], [new THREE.CylinderGeometry(0.7, 1, 1.3, 14), chrome(), 11]] }),
  daisy: () => {
    const shape = new THREE.Shape(); for (let i = 0; i <= 96; i++) { const a = (i / 96) * Math.PI * 2, r = 2.5 + 0.9 * Math.cos(a * 8); shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    return { gap: 27, parts: [[new THREE.CylinderGeometry(0.22, 0.3, 8, 7), std(0x3fae4a), 4], [new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }), propMaterial(0.7, 0.18, 0.35), 8.4], [new THREE.SphereGeometry(1.1, 14, 10), chrome(), 8.4]] };
  },
  palm: () => ({ gap: 28, parts: [[new THREE.CylinderGeometry(0.3, 0.6, 11, 7), propMaterial(0.2, 0.5, 0.1), 5.5], ...[0, 1, 2].map((k) => [new THREE.ConeGeometry(5.2 - k * 1.2, 1.5, 7, 1, true), propMaterial(0.6 + k * 0.1, 0.12, 0.25), 10.6 + k * 0.9])] }),
  arch: () => ({ gap: 34, parts: [0, 1, 2].map((k) => [new THREE.TorusGeometry(11 - k * 1.7, 0.7, 8, 40, Math.PI), propMaterial(0.2 * k, 0.05, 1.1), 0]) }),
  crystal: () => ({ gap: 28, parts: [[new THREE.OctahedronGeometry(3).scale(0.6, 2, 0.6), propMaterial(0.3, 0.2, 0.55), 4], [new THREE.OctahedronGeometry(2).scale(0.6, 1.8, 0.6).rotateZ(0.5).translate(2, 0, 0), propMaterial(0.5, 0.25, 0.55), 2.4], [new THREE.OctahedronGeometry(1.8).scale(0.6, 1.7, 0.6).rotateZ(-0.6).translate(-1.8, 0, 0.6), propMaterial(0.8, 0.25, 0.55), 2]] }),
  volcano: () => ({ gap: 62, rare: 0.3, parts: [[lathe([[24, 0], [15, 9], [8, 19], [5.5, 25], [4, 24]], 18), propMaterial(0.0, 0.045, 0.12), 0], [new THREE.SphereGeometry(4.2, 14, 8), propMaterial(0.2, 0.3, 1.2), 23]] }),
  tower: () => ({ gap: 42, tall: true, parts: [[new THREE.BoxGeometry(15, 40, 15), towerMaterial(), 20], [new THREE.CylinderGeometry(4, 5, 4, 12), propMaterial(0.5, 0.2, 0.5), 42]] }),
  billboard: () => ({ gap: 29, parts: [[new THREE.CylinderGeometry(0.4, 0.4, 7, 8), chrome(), 3.5], [new THREE.CylinderGeometry(4.4, 4.4, 0.7, 28).rotateX(Math.PI / 2), propMaterial(0.35, 0.3, 0.8), 10.5]] }),
  // World War Two: tank traps, splintered trees, one wall of somebody's house, and supplies nobody has collected.
  hedgehog: () => ({ gap: 30, parts: [[mergeGeometries([[0.7, 0], [-0.7, 0], [0, 1]].map(([z, x]) => new THREE.BoxGeometry(0.7, 6.4, 0.7).rotateZ(z || 0.2).rotateX(x ? 1.1 : 0.35).rotateY(z))), std(0x5a4a52), 1.9]] }),
  stump: () => ({ gap: 29, parts: [[mergeGeometries([limb(0.34, 0.8, 7, 0, 0, 0), limb(0.02, 0.34, 2.6, 0.12, 0.1, 6.9), limb(0.06, 0.3, 3.6, 0.95, 0.1, 4.6), limb(0.05, 0.26, 2.8, -1, -0.3, 5.4)]), std(0x4a3228), 0]] }),
  ruin: () => ({ gap: 34, rare: 0.5, parts: [[mergeGeometries([slab(3, 11, 1, -6, 5.5), slab(3, 7.5, 1, 6, 3.7), slab(9, 3, 1, 0, 1.5), slab(9, 1.6, 1, 0, 7.6), slab(1.4, 5, 1, 0, 5), slab(1, 5, 8, -7, 2.5, -4), new THREE.DodecahedronGeometry(1.6, 0).translate(3, 0.6, 3), new THREE.DodecahedronGeometry(1.2, 0).translate(-2, 0.4, 4)].map((g) => (g.index ? g.toNonIndexed() : g))), std(0xd9b98a), 0]] }),
  crates: () => ({ gap: 29, rare: 0.6, parts: [[mergeGeometries([slab(3, 2, 2, 0, 1), slab(2.4, 1.8, 2, 3, 0.9, 0.6), slab(2.4, 1.6, 1.8, 1.2, 2.8, 0.1)]), std(0x8a9a4c), 0], [mergeGeometries([slab(3.1, 0.3, 2.1, 0, 1.5), slab(2.5, 0.3, 2.1, 3, 1.4, 0.6)]), std(0xffb52e), 0]] }),
  // World on Fire: braziers, broken columns, charred trees and the opera house itself.
  pyre: () => ({ gap: 27, parts: [[lathe([[1.4, 0], [0.7, 0.6], [0.7, 2.2], [2.9, 3.4], [3.1, 4], [2.6, 4]], 16), propMaterial(0.1, 0.2, 0.3), 0], [flame(2.5, 9), flameMaterial(9), 3.6]] }),
  column: () => ({ gap: 28, parts: [[mergeGeometries([slab(4.4, 0.9, 4.4, 0, 0.45), new THREE.CylinderGeometry(1.35, 1.6, 9.5, 14).translate(0, 5.6, 0), slab(4, 0.8, 4, 0, 10.6), new THREE.CylinderGeometry(1.4, 1.5, 6, 14).rotateZ(Math.PI / 2 - 0.12).translate(5.4, 1.4, 1)]), marble(), 0], [flame(1.5, 5), flameMaterial(5), 10.8]] }),
  cinder: () => ({ gap: 27, parts: [[mergeGeometries([limb(0.28, 0.75, 8, 0, 0, 0), limb(0.12, 0.3, 5, 0.75, 0, 5), limb(0.12, 0.3, 4.6, -0.8, 0, 6), limb(0.1, 0.24, 4, 0.1, 0.9, 6.6), limb(0.1, 0.22, 3.4, -0.3, -0.8, 4.4)]), std(0x1c1216), 0], [mergeGeometries([flame(1.3, 5).translate(3.2, 7.6, 0), flame(1.3, 5).translate(-3, 8.2, 0), flame(1.6, 5).translate(0, 7.4, 0.8)].map((g) => g.translate(0, -7, 0))), flameMaterial(6.5), 7]] }),
  opera: () => ({ gap: 62, rare: 0.35, parts: [
    [mergeGeometries([slab(44, 2, 26, 0, 1), slab(34, 17, 18, 0, 10.5), slab(8, 22, 20, -19, 13), slab(8, 22, 20, 19, 13), slab(38, 1.6, 22, 0, 19.8)]), propMaterial(0.55, 0.03, 0.12), 0],
    [mergeGeometries([...[-12, -7.2, -2.4, 2.4, 7.2, 12].flatMap((x) => [new THREE.CylinderGeometry(0.95, 1.1, 14, 12).translate(x, 9, 10.6), new THREE.CylinderGeometry(0.95, 1.1, 14, 12).translate(x, 9, -10.6)]), gable(17, 7, 21).translate(0, 20.5, -10.5)].map((g) => (g.index ? g.toNonIndexed() : g))), marble(), 0],
    [mergeGeometries([[-9.6, 0], [-4.8, 0], [0, 0], [4.8, 0], [9.6, 0]].flatMap(([x]) => [9.1, -9.1].map((z) => slab(3, 9, 0.4, x, 8, z)))), new THREE.MeshBasicMaterial({ color: 0xffa21f }), 0],
    [mergeGeometries([flame(7, 22).translate(0, 0, 0), flame(4.5, 22).scale(1, 0.75, 1).translate(-19, 0, 0), flame(4.5, 22).scale(1, 0.75, 1).translate(19, 0, 0)]), flameMaterial(22), 22]] }),
  pine: () => ({ gap: 27, parts: [[new THREE.CylinderGeometry(0.5, 0.7, 2.4, 8), std(0x7b5cc4), 1.2], ...[0, 1, 2].map((k) => [new THREE.ConeGeometry(4 - k, 4.4, 12), propMaterial(0.15 * k, 0.3, 0.2), 4 + k * 2.6])] }),
};
/** A closed teardrop of fire, r wide and h tall, standing on y = 0. */
const flame = (r, h) => lathe([[0.5, 0], [0.9, 0.08], [1, 0.2], [0.86, 0.4], [0.6, 0.62], [0.3, 0.84], [0.02, 1]].map(([x, y]) => [x * r, y * h]), 18);
const slab = (w, h, d, x, y, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
const limb = (r0, r1, h, tilt, lean, y) => new THREE.CylinderGeometry(r0, r1, h, 6).translate(0, h / 2, 0).rotateZ(-tilt).rotateX(lean).translate(0, y, 0);
const gable = (w, h, d) => new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-w, 0), new THREE.Vector2(w, 0), new THREE.Vector2(0, h)]), { depth: d, bevelEnabled: false });
const marble = () => new THREE.MeshStandardMaterial({ color: 0xb59a8e, roughness: 0.7, emissive: 0x3a1206 });
const std = (color) => new THREE.MeshStandardMaterial({ color, roughness: 0.9 }), chrome = () => shine(new THREE.MeshStandardMaterial({ color: 0xffc94d, roughness: 0.35, metalness: 0.4 }), 0.9);
const towerMaterial = () => propMaterial(0.0, 0.055, 0.35);

function gantry(track, s, label) {
  const c = track.sample(s), w = c.half + track.shoulder + 0.8, gate = new THREE.Group(), gm = propMaterial(0.15, 0.3, 0.5);
  for (const k of [-1, 1]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.8, 11, 12), gm); p.position.set(k * w, 5.5, 0); gate.add(p); }
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 96; const g = cv.getContext('2d');
  g.fillStyle = '#2a0d3f'; g.fillRect(0, 0, 1024, 96); g.font = '76px "Arial Rounded MT Bold",ui-rounded,system-ui,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#ffd21f'; g.fillText(label, 512, 74);
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const beam = new THREE.Mesh(new THREE.BoxGeometry(w * 2, 2.6, 0.7), new THREE.MeshBasicMaterial({ color: 0x2a0d3f })); beam.position.y = 11; gate.add(beam);
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.9, w * 0.178), new THREE.MeshBasicMaterial({ map: tex })); sign.position.set(0, 11, -0.4); sign.rotation.y = Math.PI; gate.add(sign);
  gate.position.set(c.x, c.y, c.z); gate.rotation.y = c.psi; return gate;
}

function scenery(track, biome) {
  const group = new THREE.Group(), rng = makeRng(track.seed + '/props'), b = track.bounds;
  const near = (x, z) => { let m = 1e9; for (let i = 0; i < track.N; i += 3) m = Math.min(m, Math.hypot(x - track.x[i], z - track.z[i])); for (const c of track.cuts ?? []) for (let i = c.i0; i < c.i0 + c.n; i += 3) m = Math.min(m, Math.hypot(x - c.road.x[i], z - c.road.z[i])); return m; };
  const giant = (x, z) => (track.moments && offView(track, x, z) < 48) || (track.landmarks ?? []).some((q) => Math.hypot(q.x - x, q.z - z) < q.room + 6);
  const dug = (track.war?.trenches ?? []).flatMap((q) => { const out = []; for (let s = q.s0; s <= q.s1; s += 5) { const c = track.sample(s), d = trenchAt(track, q, s); out.push([c.x - Math.cos(c.psi) * d, c.z + Math.sin(c.psi) * d]); } return out; }), trench = (x, z, r) => dug.some(([a, b]) => (a - x) ** 2 + (b - z) ** 2 < r * r);
  const kinds = [...new Set(biome.props)].map((k) => ({ ...(PROPS[k] ?? STYLE_PROPS[k] ?? LAND_PROPS[k] ?? FRESH_PROPS[k])(), list: [] })), big = [], broad = Math.max(0, Math.max(...track.half) + track.shoulder - 15.5);   // the gaps were measured beside an ordinary road
  for (let t = 0, n = 0; t < 2600 && n < 420; t++) {
    const x = rng.range(b.x0 - 170, b.x1 + 170), z = rng.range(b.z0 - 170, b.z1 + 170), k = rng.pick(kinds), scale = rng.range(0.75, 1.7);
    if (rng.next() > (k.rare ?? 1)) continue;
    const room = k.gap * (k.gap > 40 ? 0.55 + scale * 0.45 : 1) + broad + Math.max(0, scale - 1) * 6, wide = k.gap > 40 ? 26 * scale : 0;
    if (near(x, z) < room || (track.moments && awayFrom(track, x, z, 0, 30 * scale) < room) || giant(x, z) || trench(x, z, 6 + 5 * scale) || (wide && big.some((q) => Math.hypot(q.x - x, q.z - z) < wide))) continue;
    if (wide) big.push({ x, z });
    k.list.push({ x, z, s: scale, r: k.tall ? 0 : rng.range(0, 6.3), h: k.tall ? rng.range(0.6, 1.7) : 1 }); n++;
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  for (const k of kinds) for (const [geo, mat, y] of k.list.length ? k.parts : []) {
    const im = new THREE.InstancedMesh(geo, mat, k.list.length);
    k.list.forEach((p, i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, y * p.s * p.h, p.z), q.setFromAxisAngle(up, p.r), new THREE.Vector3(p.s, p.s * p.h, p.s))));
    im.computeBoundingSphere(); group.add(im);
  }
  const T = track.tour; if (!T?.k) group.add(gantry(track, 0, track.goal ? 'START' : 'TONY SQUAWK')); if (track.goal && (!T || T.k === T.n - 1)) group.add(gantry(track, track.goal, 'FINISH'));
  for (const c of track.cuts ?? []) {
    group.add(gantry(c.road, c.a + 14, 'SHORTCUT'));
    for (const [from, way] of [[c.ma, 1], [c.mb, -1]]) for (const k of [-1, 1]) {   // a fat post where the two barriers meet, so that the point between the roads is seen in time
      if (!openAt(track, from - way * 4, k)) continue; let s = from - way * 4; while (openAt(track, s, k)) s += way * 0.25; s += way * 1.6; const q = track.sample(s), d = k * (q.half + track.shoulder + 0.9), post = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1, 2.2, 14), propMaterial(0.1, 0.3, 0.9)); post.position.set(q.x - Math.cos(q.psi) * d, track.heightAt(s, d) + 0.9, q.z + Math.sin(q.psi) * d); group.add(post);
    }
  }
  return group;
}

function roundPoints() {
  if (TSL.usable()) return TSL.weather();   // the node twin: round flecks in the colours each point carries, sized with the pane
  const m = new THREE.PointsMaterial({ size: 0.34, vertexColors: true, sizeAttenuation: true });
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPane = PANE; sh.vertexShader = `uniform float uPane;\n${sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n gl_PointSize = min(gl_PointSize * uPane, 26. * uPane);')}`;
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (length(gl_PointCoord - .5) > .5) discard;');
  };
  return m;
}

/** Free everything a finished scene holds on the GPU, including sign textures and shadow maps. */
export function disposeScene(scene) {
  scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material ?? []).forEach((m) => { m.map?.dispose(); if (!lastOfKind(m)) m.dispose(); }); if (o.isInstancedMesh || o.isLight) o.dispose(); if (o.isSkinnedMesh) o.skeleton.dispose(); });
}

export class Particles {
  constructor(n = 1600) {
    this.n = n; this.i = 0; this.life = new Float32Array(n); this.vel = new Float32Array(n * 3); this.g = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    const Each = TSL.usable() ? THREE.InstancedBufferAttribute : THREE.BufferAttribute;
    this.pos = new Each(new Float32Array(n * 3).fill(-9999), 3); this.col = new Each(new Float32Array(n * 3), 3);
    geo.setAttribute('position', this.pos); geo.setAttribute('color', this.col);
    this.mesh = TSL.usable() ? TSL.flecks(this.pos, { color: this.col }, roundPoints()) : new THREE.Points(geo, roundPoints()); this.mesh.frustumCulled = false;
    this.c = new THREE.Color();
  }
  emit(x, y, z, vx, vy, vz, color, life, g = 12) {
    const i = this.i; this.i = (i + 1) % this.n;
    this.pos.setXYZ(i, x, y, z); this.vel.set([vx, vy, vz], i * 3); this.c.set(color); this.col.setXYZ(i, this.c.r, this.c.g, this.c.b);
    this.life[i] = life; this.g[i] = g;
  }
  burst(x, y, z, n, color, speed, life, g) {
    const r = () => Math.random() - 0.5;
    for (let k = 0; k < n; k++) this.emit(x + r(), y, z + r(), r() * speed, Math.random() * speed * 0.7, r() * speed, Array.isArray(color) ? color[k % color.length] : color, life * (0.6 + Math.random() * 0.6), g);
  }
  update(dt) {
    const p = this.pos.array, v = this.vel;
    for (let i = 0; i < this.n; i++) {
      if (this.life[i] <= 0) continue;
      this.life[i] -= dt; const k = i * 3;
      if (this.life[i] <= 0) { p[k + 1] = -9999; continue; }
      v[k + 1] -= this.g[i] * dt; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt;
    }
    this.pos.needsUpdate = this.col.needsUpdate = true;
  }
}

export class World {
  constructor(track) {
    const biome = BIOMES[track.biome]; this.track = track;
    this.scene = new THREE.Scene(); this.sky = makeSky(); this.scene.fog = new THREE.Fog(biome.fog, 190, 780);
    this.hemi = new THREE.HemisphereLight(biome.hemi[0], biome.hemi[1]); this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(biome.sun); this.sun.castShadow = true; this.setLook();
    this.sun.shadow.mapSize.set(1024, 1024); Object.assign(this.sun.shadow.camera, { left: -40, right: 40, top: 40, bottom: -40, near: 1, far: 220 }); this.sun.shadow.bias = -0.002;
    this.scene.add(this.sun, this.sun.target);
    const b = track.bounds, size = Math.max(b.x1 - b.x0, b.z1 - b.z0) + 2400;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), groundMaterial());
    ground.renderOrder = 800; /* after the road and the scenery, so nothing is spent on ground behind them */ ground.rotation.x = -Math.PI / 2; ground.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2);
    this.particles = new Particles(); this.weather = new Weather(STYLES[this.style]?.weather ?? biome.weather);
    this.scene.add(this.sky, ground, buildTrackMesh(track), ...(track.cuts ?? []).map((c) => buildTrackMesh(c.road, c)), scenery(track, biome), this.particles.mesh, (this.dress = dressTrack(track, track.biome)), flurry()); if (track.landmarks) this.scene.add((this.wonders = new Wonders(track)).group); if (track.moments) this.scene.add((this.moments = new Moments(track, this.particles)).group); if (this.weather.mesh) this.scene.add(this.weather.mesh); if (track.war) this.scene.add((this.war = new WarScene(track, this.particles)).group);
    this.vents = track.geysers.map((g) => { const c = track.sample(g.s); return { g, x: c.x - Math.cos(c.psi) * g.d, y: track.heightAt(g.s, g.d), z: c.z + Math.sin(c.psi) * g.d }; });
  }
  /** A world is always drawn the way that belongs to it. */
  setLook() { const l = lookOf(this.track.biome); this.style = l.key; this.look = l; setLook(l); bindScene(this.scene, l); this.scene.fog.color.copy(l.fog); this.hemi.intensity = 1.9 * l.light; this.sun.intensity = 2.4 * l.light; }
  update(dt, time, eyes) {
    const r = () => Math.random() - 0.5;
    for (const v of this.vents) {
      if (!eyes.some((e) => Math.hypot(e.x - v.x, e.z - v.z) < 170)) continue;
      const st = geyserState(v.g, time), n = st === 'erupt' ? 200 : st === 'warn' ? 40 : 0;
      for (let k = 0; k < n * dt + Math.random() - 0.5; k++) this.particles.emit(v.x + r() * 2.2, v.y + 0.2, v.z + r() * 2.2, r() * 4, st === 'erupt' ? 13 + Math.random() * 10 : 3, r() * 4, k % 3 ? 0xff7a14 : 0xffe14d, 1.1, 15);
    }
    this.portals?.forEach((p) => p.update(dt)); this.stamps?.update(dt, time); this.wonders?.update(dt, time); this.moments?.update(dt, time, eyes); this.war?.update(dt, time, eyes); this.particles.update(dt);
  }
  /** Shadow frustum and sky follow whichever player is about to be drawn. */
  focus(p, cam) {
    this.dress.userData.near?.(cam.position);
    this.sky.position.copy(cam.position); this.sky.updateMatrixWorld(); this.weather.cam?.value.copy(cam.position); this.sun.target.position.set(p.x, p.y, p.z); this.sun.position.set(p.x + 40, p.y + 90, p.z + 30); }
  dispose() { disposeScene(this.scene); }
}

const TIER_COLORS = [0xffe9a8, 0x4fc3ff, 0xffa726, 0xff4fd8];
export const tierColor = (t) => TIER_COLORS[clamp(t, 0, 3)];

export function emitRunner(particles, f, dt, events) {
  const fx = Math.sin(f.psi), fz = Math.cos(f.psi), r = () => Math.random() - 0.5, surf = SURFACES[f.surface];
  const some = (rate) => Math.random() < rate * dt;
  const kick = (c, up, spread, life) => particles.emit(f.x - fx * 0.3 + r(), f.y + 0.15, f.z - fz * 0.3 + r(), f.vx * 0.35 + r() * spread, up * Math.random(), f.vz * 0.35 + r() * spread, c, life);
  if (f.grounded && f.speed > 6) {
    if (f.drift.mode === 'drift') {
      for (let k = 0; k < 3; k++) if (some(70)) kick(tierColor(f.drift.tier), 6, 9, 0.45);
      if (some(45)) kick(surf.dust, 3, 5, 0.7);
      if (some(9)) particles.emit(f.x, f.y + 1.6, f.z, f.vx * 0.3 + r() * 4, 3, f.vz * 0.3 + r() * 4, 0xff8fc0, 1.6, 3);
    } else if (f.surface !== 'asphalt' && some(50)) kick(surf.dust, f.surface === 'lagoon' ? 9 : 4, 6, 0.6);
    if (f.brake > 0.2 && f.fwd > 6 && some(70)) kick(f.surface === 'asphalt' ? 0xffc861 : surf.dust, 5, 6, 0.4);
  }
  if (f.boosting && some(90)) kick(f.nitro ? 0x66e0ff : tierColor(f.boost.tier || 2), 2, 3, 0.4);
  for (const e of events) {
    if (e.type === 'wall') particles.burst(f.x, f.y + 1, f.z, 26, [0xffd54f, 0xff8fc0, 0xffffff], 14 * e.force + 4, 0.7);
    if (e.type === 'bump') particles.burst(f.x, f.y + 1.4, f.z, 10, 0xff8fc0, 6, 1.2, 3);
    if (e.type === 'land') particles.burst(f.x, f.y + 0.1, f.z, 18, surf.dust, 8, 0.6);
    if (e.type === 'boost' || e.type === 'nitro') particles.burst(f.x - fx, f.y + 0.7, f.z - fz, 22, tierColor(e.tier ?? 1), 9, 0.5);
    if (e.type === 'fling') particles.burst(f.x, f.y, f.z, 60, [0xffffff, 0xff8fc0, 0x66e0ff], 14, 1.1);
    if (e.type === 'stamp' && e.mine) particles.burst(f.x, f.y + 1.6, f.z, 30, [0xffd23a, 0xfff3c4, 0xff7a14], 9, 0.9);
    if (e.type === 'ring') particles.burst(f.x, f.y + 1.2, f.z, 24, [0xffe14d, 0xff4fd8, 0x66e0ff], 9, 0.8);
    if (e.type === 'geyser') particles.burst(f.x, f.y, f.z, 40, [0xff7a14, 0xffe14d, 0xffffff], 16, 0.9);
    if (e.type === 'eliminated') particles.burst(f.x, f.y + 1.4, f.z, 90, [0xff8fc0, 0xffffff], 12, 2, 4);
    if (e.type === 'finish') particles.burst(f.x, f.y + 3, f.z, 220, [0xff4f8b, 0xffd54f, 0x4fc3ff, 0xffffff, 0x7ee081], 22, 2.6, 6);
  }
}
