// Track mesh, scenery, lights and the shared particle pool.
import * as THREE from 'three';
import { mod, clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { SURFACES } from '../sim/tuning.js';
import { KIND, trackMaterial, groundMaterial, propMaterial, makeSky } from './psychedelia.js';

const C = (h) => new THREE.Color(h);
const PAL = { kerbA: 0xff1040, kerbB: 0xfff3f7, wall: 0xf4f1ea, wallB: 0x23b5a8, skirt: 0x5a9468 };

const ZERO3 = [[0, 0, 1], [0, 0, 1], [0, 0, 1]];

/** Extrude cross-sections along the spline into one flat-shaded mesh. */
export function buildTrackMesh(track) {
  const pos = [], col = [], normal = [], trk = [];
  let kind = KIND.plain;                                   // picks the shader pattern for the quads that follow
  const P = (s, d, lift, eps) => {
    const c = track.sample(s);
    return [c.x - Math.cos(c.psi) * d, track.heightAt(s + eps, d) + lift, c.z + Math.sin(c.psi) * d];
  };
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  const tri = (p, q, r, c, u = ZERO3) => {
    a.set(q[0] - p[0], q[1] - p[1], q[2] - p[2]); b.set(r[0] - p[0], r[1] - p[1], r[2] - p[2]); a.cross(b).normalize();
    [p, q, r].forEach((v, i) => { pos.push(...v); normal.push(a.x, a.y, a.z); col.push(c.r, c.g, c.b); trk.push(u[i][0], u[i][1], kind, u[i][2]); });
  };
  // d0 < d1 (left to right as you run); wound so the visible face points up or inward.
  const quad = (s0, s1, h0, h1, d0, d1, l0, l1, c) => {
    const A = P(s0, d0(h0), l0, 1e-4), B = P(s0, d1(h0), l1, 1e-4), D = P(s1, d0(h1), l0, -1e-4), E = P(s1, d1(h1), l1, -1e-4);
    const uA = [s0, d0(h0), h0], uB = [s0, d1(h0), h0], uD = [s1, d0(h1), h1], uE = [s1, d1(h1), h1];
    tri(A, B, D, c, [uA, uB, uD]); tri(B, E, D, c, [uB, uE, uD]);
  };
  const W = track.shoulder, rng = makeRng(track.seed + '/tint');
  const kerbA = C(PAL.kerbA), kerbB = C(PAL.kerbB), mud = C(SURFACES.mud.color), wall = C(PAL.wall), wallB = C(PAL.wallB), skirt = C(PAL.skirt);
  const LANES = 8;
  for (let i = 0; i < track.N; i++) {
    const s0 = i * track.ds, s1 = (i + 1) * track.ds, h0 = track.half[i], h1 = track.half[(i + 1) % track.N], mid = s0 + track.ds / 2;
    const type = track.zoneAt(mid), onRamp = track.ramps.find((r) => mid >= r.s0 && mid < r.s1);
    const base = onRamp ? C(Math.floor(i / 2) % 2 ? 0xffb300 : 0x2b2b38) : C(SURFACES[type].color).multiplyScalar(type === 'boardwalk' ? (i % 2 ? 1.12 : 0.86) : 0.96 + (Math.floor(i / 3) % 2) * 0.07);
    kind = i < 2 ? KIND.plain : onRamp ? KIND.ramp : KIND[type];
    for (let k = 0; k < LANES; k++) {
      const f0 = (k / LANES) * 2 - 1, f1 = ((k + 1) / LANES) * 2 - 1;
      let c = base;
      if (i < 2) c = (i + k) % 2 ? C(0xffffff) : C(0x15151c);
      quad(s0, s1, h0, h1, (h) => f0 * h, (h) => f1 * h, 0, 0, c);
    }
    kind = KIND.plain;
    if (type === 'asphalt' && !onRamp && i > 2 && i % 6 < 3) quad(s0, s1, h0, h1, () => -0.13, () => 0.13, 0.02, 0.02, C(0xf2f2f2));
    const kc = Math.floor(i / 2) % 2 ? kerbA : kerbB, mc = mud.clone().multiplyScalar(0.92 + rng.next() * 0.16);
    kind = KIND.kerb;
    quad(s0, s1, h0, h1, (h) => -h, (h) => -h + 0.6, 0.03, 0.03, kc); quad(s0, s1, h0, h1, (h) => h - 0.6, (h) => h, 0.03, 0.03, kc);
    kind = KIND.mud;
    quad(s0, s1, h0, h1, (h) => -h - W, (h) => -h, 0, 0, mc); quad(s0, s1, h0, h1, (h) => h, (h) => h + W, 0, 0, mc);
    kind = KIND.wall;
    // Barrier faces and tops, with chevrons on the outside of real bends.
    const k = track.kappa[i], sharp = Math.abs(k) > 1 / 75, stripe = Math.floor(i / 3) % 2 === 0;
    const wl = sharp && k < 0 && stripe ? kerbA : stripe ? wall : wallB, wr = sharp && k > 0 && stripe ? kerbA : stripe ? wall : wallB;
    quad(s0, s1, h0, h1, (h) => -h - W - 0.02, (h) => -h - W, 1.1, 0, wl); quad(s0, s1, h0, h1, (h) => h + W, (h) => h + W + 0.02, 0, 1.1, wr);
    quad(s0, s1, h0, h1, (h) => -h - W - 0.4, (h) => -h - W, 1.1, 1.1, wall); quad(s0, s1, h0, h1, (h) => h + W, (h) => h + W + 0.4, 1.1, 1.1, wall);
    // Embankment down past ground level.
    kind = KIND.skirt;
    const drop = -(track.sample(mid).y + 6);
    quad(s0, s1, h0, h1, (h) => -h - W - 3.5, (h) => -h - W - 0.4, drop, 1.1, skirt); quad(s0, s1, h0, h1, (h) => h + W + 0.4, (h) => h + W + 3.5, 1.1, drop, skirt);
  }
  kind = KIND.plain;
  for (const r of track.ramps) { // vertical back face of each ramp
    const c = track.sample(r.s1), W2 = c.half + W, top = [], bot = [];
    for (const d of [-W2, W2]) { top.push(P(r.s1, d, 0, -1e-3)); bot.push(P(r.s1, d, 0, 1e-3)); }
    tri(bot[0], top[0], bot[1], C(0x2b2b38)); tri(top[0], top[1], bot[1], C(0x2b2b38)); tri(bot[0], bot[1], top[0], C(0x2b2b38)); tri(top[0], bot[1], top[1], C(0x2b2b38));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('aTrk', new THREE.Float32BufferAttribute(trk, 4));
  const m = new THREE.Mesh(g, trackMaterial());
  m.receiveShadow = true;
  return m;
}

function scenery(track) {
  const group = new THREE.Group(), rng = makeRng(track.seed + '/props'), b = track.bounds, spots = [];
  const near = (x, z) => { let m = 1e9; for (let i = 0; i < track.N; i += 4) m = Math.min(m, Math.hypot(x - track.x[i], z - track.z[i])); return m; };
  for (let t = 0; t < 2400 && spots.length < 420; t++) {
    const x = rng.range(b.x0 - 160, b.x1 + 160), z = rng.range(b.z0 - 160, b.z1 + 160);
    if (near(x, z) > 27) spots.push({ x, z, s: rng.range(0.8, 1.9), r: rng.range(0, 6.3) });
  }
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0);
  const inst = (geo, mat, list, y, sy = 1) => {
    const im = new THREE.InstancedMesh(geo, mat, list.length);
    list.forEach((p, i) => im.setMatrixAt(i, m4.compose(new THREE.Vector3(p.x, y * p.s, p.z), q.setFromAxisAngle(up, p.r), new THREE.Vector3(p.s, p.s * sy, p.s))));
    im.computeBoundingSphere(); group.add(im);
  };
  // Mushrooms, lava lamps and giant daisies, all out past the barriers.
  const pick = (n) => spots.filter((_, i) => i % 5 === n || (n === 0 && i % 5 > 2));
  const shrooms = pick(0), lamps = pick(1), daisies = pick(2);
  const cream = new THREE.MeshStandardMaterial({ color: 0xfff0cf, roughness: 0.9 }), chrome = new THREE.MeshStandardMaterial({ color: 0xffc94d, roughness: 0.35, metalness: 0.4 });
  const cap = [[0, 3.4], [1.6, 3.15], [3, 2.3], [3.9, 1], [4.1, 0.1], [3.4, -0.25], [0.8, 0.1]].reverse().map(([x, y]) => new THREE.Vector2(x, y));
  const stem = [[0.95, 0], [0.7, 1.5], [0.6, 4], [0.8, 6]].map(([x, y]) => new THREE.Vector2(x, y));
  inst(new THREE.LatheGeometry(stem, 12), cream, shrooms, 0); inst(new THREE.LatheGeometry(cap, 20), propMaterial(0.1, 0.22, 0.3), shrooms, 5.7);
  const glass = [[1.3, 0], [1.9, 2], [1.7, 4.5], [1, 8]].map(([x, y]) => new THREE.Vector2(x, y));
  inst(new THREE.CylinderGeometry(1.3, 2, 2.4, 14), chrome, lamps, 1.2); inst(new THREE.LatheGeometry(glass, 16), propMaterial(0.45, 0.16, 0.7), lamps, 2.4); inst(new THREE.CylinderGeometry(0.7, 1, 1.3, 14), chrome, lamps, 11);
  inst(new THREE.CylinderGeometry(0.22, 0.3, 8, 7), new THREE.MeshStandardMaterial({ color: 0x3fae4a }), daisies, 4);
  const shape = new THREE.Shape();
  for (let i = 0; i <= 96; i++) { const an = (i / 96) * Math.PI * 2, r = 2.5 + 0.9 * Math.cos(an * 8); shape[i ? 'lineTo' : 'moveTo'](Math.cos(an) * r, Math.sin(an) * r); }
  inst(new THREE.ExtrudeGeometry(shape, { depth: 0.3, bevelEnabled: false }), propMaterial(0.7, 0.18, 0.35), daisies, 8.4);
  inst(new THREE.SphereGeometry(1.1, 14, 10), chrome, daisies, 8.4);

  // Start gantry
  const c = track.sample(0), w = c.half + track.shoulder + 0.8, gm = new THREE.MeshStandardMaterial({ color: 0xff4f8b }), gate = new THREE.Group();
  for (const s of [-1, 1]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.8, 9, 0.8), gm); p.position.set(s * w, 4.5, 0); gate.add(p); }
  const beam = new THREE.Mesh(new THREE.BoxGeometry(w * 2 + 0.8, 1.6, 0.9), new THREE.MeshStandardMaterial({ color: 0x23233a })); beam.position.y = 8.6; gate.add(beam);
  for (let i = -5; i <= 5; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 1), new THREE.MeshStandardMaterial({ color: i % 2 ? 0xffffff : 0xffb300 })); t.position.set(i * 1.8, 8.6, 0); gate.add(t); }
  gate.position.set(c.x, c.y, c.z); gate.rotation.y = c.psi; group.add(gate);
  return group;
}

function roundPoints() {
  const m = new THREE.PointsMaterial({ size: 0.34, vertexColors: true, sizeAttenuation: true });
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <fog_vertex>', '#include <fog_vertex>\n gl_PointSize = min(gl_PointSize, 26.);');
    sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n if (length(gl_PointCoord - .5) > .5) discard;');
  };
  return m;
}

export class Particles {
  constructor(n = 1600) {
    this.n = n; this.i = 0; this.life = new Float32Array(n); this.vel = new Float32Array(n * 3); this.g = new Float32Array(n);
    const geo = new THREE.BufferGeometry();
    this.pos = new THREE.BufferAttribute(new Float32Array(n * 3).fill(-9999), 3); this.col = new THREE.BufferAttribute(new Float32Array(n * 3), 3);
    geo.setAttribute('position', this.pos); geo.setAttribute('color', this.col);
    this.mesh = new THREE.Points(geo, roundPoints()); this.mesh.frustumCulled = false;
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
    this.scene = new THREE.Scene();
    this.sky = makeSky(); this.scene.fog = new THREE.Fog(0xff8a63, 190, 760);
    this.scene.add(new THREE.HemisphereLight(0xfff0f8, 0xc77dff, 1.9));
    this.sun = new THREE.DirectionalLight(0xfff0d8, 2.4); this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024); Object.assign(this.sun.shadow.camera, { left: -45, right: 45, top: 45, bottom: -45, near: 1, far: 220 }); this.sun.shadow.bias = -0.002;
    this.scene.add(this.sun, this.sun.target);
    const b = track.bounds, size = Math.max(b.x1 - b.x0, b.z1 - b.z0) + 2400;
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), groundMaterial());
    ground.rotation.x = -Math.PI / 2; ground.position.set((b.x0 + b.x1) / 2, 0, (b.z0 + b.z1) / 2);
    this.particles = new Particles();
    this.scene.add(this.sky, ground, buildTrackMesh(track), scenery(track), this.particles.mesh);
  }
  /** Shadow frustum and sky follow whichever player is about to be drawn. */
  focus(p, cam) {
    this.sky.position.copy(cam.position); this.sky.updateMatrixWorld(); this.sun.target.position.set(p.x, p.y, p.z); this.sun.position.set(p.x + 40, p.y + 90, p.z + 30); }
  dispose() { this.scene.traverse((o) => { o.geometry?.dispose(); [].concat(o.material ?? []).forEach((m) => m.dispose()); }); }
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
    if (e.type === 'finish') particles.burst(f.x, f.y + 3, f.z, 220, [0xff4f8b, 0xffd54f, 0x4fc3ff, 0xffffff, 0x7ee081], 22, 2.6, 6);
  }
}
