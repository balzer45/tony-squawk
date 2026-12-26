// Draws the giant moments of a road (src/track/moments.js says what they are and what they do), and shows birds and cameras curled where the road is.
// Same rules as everywhere: colours drift, nothing flashes, and nothing regular crosses overhead more often than every 20 metres.
import * as THREE from 'three';
import { TAU, clamp, lerp, mod, smoothstep } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { FLY, curl, curlAt, overGap } from '../track/moments.js';
import { clearOf, shownRoad } from '../track/space.js';
import { GIANTS } from './giants.js';
import { MORE } from './giants2.js';
import { FRESH } from './giants3.js';
import { K, Sculpt, setAt, statue, veil, wonderMaterial } from './wonders/kit.js';

// ---------- birds and cameras on a curled road
const A = new THREE.Vector3(), B = new THREE.Vector3(), U = new THREE.Vector3(), M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(), X = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), probe = { s: 0, d: 0 };
const basis = (m, f, u) => { X.crossVectors(u, f).normalize(); f.crossVectors(X, u).normalize(); return m.makeBasis(X, u, f); };
/** A bird as it is shown: on a loop or a wall it is moved, and gets up (which way is up there) and turn (how it is rotated from the flat). */
export function shown(track, v) {
  if (!track.moments || !curlAt(track, v.s)) return v; const o = { ...v }, c = track.sample(v.s), up = new THREE.Vector3(); curl(track, v.s, o, up);
  const sn = Math.sin(c.psi), cs = Math.cos(c.psi), e = 1.5; A.set(v.x + sn * e, v.y, v.z + cs * e); B.set(v.x - sn * e, v.y, v.z - cs * e); curl(track, v.s, A); curl(track, v.s, B); A.sub(B);
  basis(M1, A, U.copy(up)); basis(M0, B.set(sn, 0, cs), X.clone().copy(UP)); o.up = up; o.turn = new THREE.Quaternion().setFromRotationMatrix(M1.multiply(M0.transpose())); return o;
}
/** Curl a camera that was set up for the flat road. at: what it looks at. */
export function curlCamera(track, cam, s, at) {
  if (!track.moments || !(curlAt(track, s) || curlAt(track, mod(s - 9, track.L)) || curlAt(track, mod(s + 9, track.L)))) { if (cam.up.y !== 1) { cam.up.copy(UP); cam.lookAt(at); } return; }
  const go = (p, up) => { probe.s = s; track.project(p.x, p.z, probe); return curl(track, probe.s, p, up); }, eye = A.copy(cam.position), to = B.copy(at); U.copy(UP); if (!go(eye, U)) U.copy(UP); go(to); cam.position.copy(eye); cam.up.copy(U).normalize(); cam.lookAt(to);
}

/** What each world is made of: cliffs, and what pours and pools there. */
const MOOD = {
  salt: { rock: [K.rock, 0xffc9b0], flow: K.water, mist: 0xfff0ff }, boardwalk: { rock: [K.rock, 0xd9985f], flow: K.water, mist: 0xffffff }, volcano: { rock: [K.crust, 0x5a2f35], flow: K.lava, mist: 0xff9a3a },
  concrete: { rock: [K.windows, 0x9a93b8], flow: K.water, mist: 0xffffff }, frozen: { rock: [K.ice, 0xffffff], flow: K.water, mist: 0xffffff }, fire: { rock: [K.crust, 0x6a1c22], flow: K.lava, mist: 0xffb14d }, war: { rock: [K.rock, 0x9c8a62], flow: K.water, mist: 0xe8e0cc },
  temple: { rock: [K.rock, 0xa9a06e], flow: K.water, mist: 0xeaffdc }, casino: { rock: [K.windows, 0x8a4fb0], flow: K.neon, mist: 0xffd9a0 }, clouds: { rock: [K.plain, 0xf6f4ff], flow: K.water, mist: 0xffffff }, swamp: { rock: [K.bone, 0x5a5068], flow: K.water, mist: 0xc8ffc0 }, toys: { rock: [K.checker, 0xffc91a], flow: K.dye, mist: 0xffffff },
  blossom: { rock: [K.rock, 0xa9a494], flow: K.water, mist: 0xffe4ee }, sunken: { rock: [K.rock, 0x8fb8a8], flow: K.water, mist: 0xd8fffa }, moon: { rock: [K.rock, 0xa4a8b8], flow: K.ice, mist: 0xe8eeff }, works: { rock: [K.bone, 0xa8623c], flow: K.lava, mist: 0xffe0b0 }, candy: { rock: [K.bands, 0xffffff], flow: K.dye, mist: 0xffe0f0 },
  dawn: { rock: [K.rock, 0xc9824c], flow: K.water, mist: 0xffe2b8 }, garden: { rock: [K.rock, 0x8a6a4c], flow: K.water, mist: 0xf4fff0 }, cavern: { rock: [K.ice, 0x5a3fb0], flow: K.water, mist: 0xd8c8ff }, bazaar: { rock: [K.rock, 0xe0a868], flow: K.water, mist: 0xffe6b8 }, metro: { rock: [K.windows, 0x1f3a3e], flow: K.gold, mist: 0xffe2a0 },
};
const PI = Math.PI;

export class Moments {
  constructor(track, particles) {
    this.track = track; this.group = new THREE.Group(); this.ticks = []; this.particles = particles; this.mood = MOOD[track.biome] ?? MOOD.boardwalk; this.mat = wonderMaterial(0.6); this.near = wonderMaterial(1);
    this.S = new Sculpt(); this.rng = makeRng(`${track.seed}/moments/look`); this.cliffs(); for (const q of track.moments) (DRAW[q.kind] ?? GIANTS[q.kind] ?? MORE[q.kind] ?? FRESH[q.kind])(this, q); for (const q of track.moments) if (q.hops) this.hoops(q);
    if (this.S.parts.length) { const m = this.S.mesh(this.mat); m.frustumCulled = false; this.group.add(m); } this.S = null;   // some roads have a moment that brings nothing of its own that stands still
  }
  /** Road frame: s along, d right, h up. */
  P(s, d, h) { const c = this.track.sample(s); return [c.x - Math.cos(c.psi) * d, c.y + h, c.z + Math.sin(c.psi) * d]; }
  /** The same, but h is measured from the ground of the world. */
  G(s, d, h) { const p = this.P(s, d, 0); p[1] = h; return p; }
  /** On the curled road. */
  C(s, d, h) { const p = this.P(s, d, h), o = { x: p[0], y: p[1], z: p[2] }; curl(this.track, s, o); return [o.x, o.y, o.z]; }
  wide(s) { return this.track.sample(s).half + this.track.shoulder; }
  veil(geo, mode, o) { const m = new THREE.Mesh(geo, veil(mode, o)); m.frustumCulled = false; this.group.add(m); return m; }
  /** A lake (or whatever pools here) lying on the ground. */
  pool(s, d, r, o = {}) { const p = this.G(s, d, o.h ?? 0.7), a = this.rng.range(0, 6), b = this.rng.range(0, 6); this.S.sheet(48, 8, (u, v) => { const t = u * TAU, k = v * r * (1 + 0.13 * Math.sin(t * 2 + a) + 0.08 * Math.sin(t * 3 + b) + 0.04 * Math.sin(t * 7)); return [p[0] + Math.cos(t) * k, p[1] - 0.5 * v ** 8, p[2] + Math.sin(t) * k, v > 0.95 ? 0.95 : 0.1]; }, this.mood.flow, { su: r / 7, sv: r / 9, glow: 0.35 }); }
  /** Metres to the nearest other stretch of road from a spot d beside s. */
  free(s, d) { const [x, , z] = this.G(s, d, 0), { track: t } = this; let m = 1e9; for (let j = 0; j < t.N; j += 2) { const sep = Math.abs(mod(j * t.ds - s + t.L / 2, t.L) - t.L / 2); if (sep > 260 || sep * 0 !== 0) m = Math.min(m, Math.hypot(t.x[j] - x, t.z[j] - z)); } return m; }

  /** Is there no road below a spot, within r metres of it to the side? */
  under(p, r = 1) { return !shownRoad(this.track).some((o) => o.y < p[1] - 5 && (o.x - p[0]) ** 2 + (o.z - p[2]) ** 2 < (o.w + r) ** 2); }
  /** Does a road that is not part of moment q pass within r metres of a spot, not far above or below it? */
  elsewhere(q, p, r) { return shownRoad(this.track).some((o) => (o.s < q.s0 - 20 || o.s > q.s1 + 20) && Math.abs(o.y - p[1]) < r + 8 && (o.x - p[0]) ** 2 + (o.z - p[2]) ** 2 < (o.w + r) ** 2); }
  /** Keep something that floats about r metres and more from where the racers of moment q are: the same spot, or one just beside their way. */
  aside(q, p, r, again = true) { let best = null, top = 1; for (const o of shownRoad(this.track)) { if (o.s < q.s0 - 30 || o.s > q.s1 + 30) continue; const pad = (o.fly ? 5 : o.w) + r, dx = p[0] - o.x, dz = p[2] - o.z, dy = p[1] - o.y - 2, l = Math.hypot(dx, dz) / pad; if (Math.abs(dy) < r + 5 && l < top) { top = l; best = [o, dx, dz, pad]; } } if (!best) return p; const [o, dx, dz, pad] = best, c = this.track.sample(o.s), k = Math.sign(-dx * Math.cos(c.psi) + dz * Math.sin(c.psi)) || 1, f = dx * Math.sin(c.psi) + dz * Math.cos(c.psi); const to = [o.x - Math.cos(c.psi) * k * pad * 1.05 + Math.sin(c.psi) * f, p[1], o.z + Math.sin(c.psi) * k * pad * 1.05 + Math.cos(c.psi) * f]; return again ? this.aside(q, to, r, false) : to; }

  /** Where the road stands high, it stands on cliffs that swell towards the ground. */
  cliffs() {
    const { track: t, S, rng } = this, [kind, color] = this.mood.rock, H = 17, tall = (i) => { const s = mod(i, t.N) * t.ds + 0.5; return t.y[mod(i, t.N)] > H && !overGap(t, s); }, a = rng.range(0, 6), b = rng.range(0, 6);
    const spread = (i) => { let m = 1e9; for (let j = 0; j < t.N; j += 3) { const sep = Math.min(Math.abs(i - j), t.N - Math.abs(i - j)) * t.ds; if (sep > 90) m = Math.min(m, Math.hypot(t.x[i] - t.x[j], t.z[i] - t.z[j])); } return clamp(m - 40, 2.5, 15); };
    let i = 0; while (i < t.N) { if (!tall(i)) { i++; continue; } let e = i; while (e < t.N && tall(e) && e - i < 60) e++; const n = Math.max(1, Math.ceil((e - i) / 3)), room = Array.from({ length: n + 1 }, (_, k) => spread(mod(Math.round(lerp(i, e, k / n)), t.N)));
      for (const side of [-1, 1]) S.sheet(n, 9, (u, v) => { const s = lerp(i, e, u) * t.ds - (u === 1 ? 0.02 : 0), c = t.sample(s), k = Math.round(u * n), y = t.y[mod(Math.min(Math.round(s / t.ds), e - 1), t.N)] - 2.2, bump = 1.6 * Math.sin(s * 0.13 + v * 4 + a) + 1.1 * Math.sin(s * 0.31 - v * 7 + b), d = side * (c.half + t.shoulder + 0.5 + room[k] * v ** 1.4 + Math.max(0, bump * Math.sin(v * PI) * room[k] * 0.2)); return this.G(s, d, lerp(y, -5, v)); }, kind, { color, su: (e - i) * t.ds * 0.09, sv: 6, glow: 0.14 });
      i = e; }
    // the faces where a cliff simply stops
    for (const q of t.moments) for (const h of q.hops ?? []) for (const [s, back] of [[h.a, 1], [h.b, -1]]) { const at = s - back * 0.4, y = t.sample(at - back).y; if (y < H) continue; const w = this.wide(at) + 0.5, r = 3 + rng.range(0, 3); S.sheet(14, 10, (u, v) => { const f = u * 2 - 1, p = this.G(at + back * (1.4 * Math.sin(f * 7 + v * 5 + r) * Math.sin(v * PI) + 4 * v * v * (1 - f * f)), f * (w + 9 * v ** 1.4), 0); p[1] = lerp(y - 0.1, -5, v); return p; }, kind, { color, su: 3.2, sv: 6, glow: 0.14 }); }
  }
  /** Rings to fly through along each long flight. */
  hoops(q) {
    const im = [], { S } = this; for (const h of q.hops) { const t1 = (h.b - h.a) / (0.9 * FLY.v), n = q.kind === 'isles' ? 1 : Math.max(2, Math.floor((h.b - h.a) / 52)), y0 = this.track.sample(h.a - 1).y; for (let i = 1; i <= n; i++) { const t = (t1 * (i - (n === 1 ? 0.45 : 0.25))) / n, s = h.a + FLY.v * t, c = this.track.sample(s), y = y0 + h.v0 * t - 0.5 * FLY.g * t * t + 1.4, tilt = -Math.atan2(h.v0 - FLY.g * t, FLY.v); if (q.kind === 'cannon' && i === 1) continue; if (y < 6 || s > h.b - 7) continue;   /* a ring over the landing would cut through the road */ const o = { x: c.x, y, z: c.z }; curl(this.track, s, o); if (shownRoad(this.track).some((p) => Math.abs(p.s - s) > 30 && Math.hypot(p.x - o.x, p.y + 2 - o.y, p.z - o.z) < 19)) continue; const e = [-3, 3].map((k) => { const n = this.track.sample(s + k), w = { x: n.x, y, z: n.z }; curl(this.track, s + k, w); return w; }); im.push([[o.x, o.y, o.z], Math.atan2(e[1].x - e[0].x, e[1].z - e[0].z), tilt]); } }
    if (!im.length) return; const R = new Sculpt(); R.ring(12.5, 0.55, [0, 0, 0], K.neon, { su: 0.5, glow: 1, rows: 48 }).ring(14.2, 0.18, [0, 0, 0], K.neon, { su: 0.5, u0: 0.4, glow: 1, rows: 48, seg: 6 }); const m = R.instanced(this.near, im.length); im.forEach(([p, a, b], i) => setAt(m, i, p, a, 1, b)); this.group.add(m);
  }
  update(dt, time, eyes) { for (const f of this.ticks) f(time, dt, eyes); }
  /** How far the nearest player at this screen is from s, along the road; negative when they are past it. */
  gap(eyes, s) { let m = 1e9; for (const e of eyes) { const g = mod(s - e.s + this.track.L / 2, this.track.L) - this.track.L / 2; if (Math.abs(g) < Math.abs(m)) m = g; } return m; }
  spray(p, n, colors, up, wide) { const r = () => Math.random() - 0.5; for (let i = 0; i < n; i++) this.particles.emit(p[0] + r() * wide, p[1], p[2] + r() * wide, r() * up * 0.5, Math.random() * up, r() * up * 0.5, colors, 1.4, 14); }
}

/** Glowing rails along both edges of a stretch, wherever it curls. */
export function rails(m, q, r = 0.42) { const { S } = m, n = Math.ceil((q.s1 - q.s0) / 3); for (const k of [-1, 1]) S.tube(Array.from({ length: n + 1 }, (_, i) => { const s = lerp(q.s0, q.s1 - 0.01, i / n); return m.C(s, k * (m.wide(s) + 1), 1.3); }), r, K.neon, { seg: 6, per: 90, u0: k > 0 ? 0 : 0.35, glow: 1 }); }
/** Water or lava running down the road, h above it. */
export function river(m, s0, s1, h = 0.09) { const n = Math.ceil((s1 - s0) / 3); m.S.sheet(n, 8, (u, v) => { const s = lerp(s0, s1, u), w = m.wide(s) - 0.3, f = v * 2 - 1; return [...m.P(s, f * w, h + f * w * Math.tan(m.track.sample(s).bank) + 0.25 * Math.abs(f) ** 6), 0.15 + 0.7 * Math.abs(f) ** 3]; }, m.mood.flow, { su: (s1 - s0) * (m.mood.flow === K.dye ? 0.012 : 0.1), sv: 3, glow: 0.35 }); }   // dye runs in long streaks: short ones flicker
/** A curtain falling from a lip: from (s, d) at height y, thrown out metres forward (along) or sideways (across). */
export function curtain(m, at, y, w, o = {}) { const T = Math.sqrt(y / 5), n = 16; m.S.sheet(n, 10, (u, v) => { const f = v * 2 - 1, t = u * T, out = 1 + (o.out ?? 5) * t, h = Math.max(0.4, y - 5 * t * t); return [...at(f * w * (1 + 0.12 * u), out + 0.8 * Math.sin(f * 9 + u * 4), h), clamp(0.12 + 0.8 * u + 0.4 * Math.abs(f) ** 4, 0, 1)]; }, m.mood.flow, { su: y * 0.12, sv: 3.4, glow: 0.4 }); }
const S2 = (m) => m.S;
/** Everything a drop has: the river, the falls beside and beneath you, the pool, the spray and a rainbow. */
function falls(m, q) {
  const t = m.track, h = q.hops[0], y = t.sample(h.a - 1).y, w = m.wide(h.a - 1), low = t.sample(h.b).y, rng = m.rng; river(m, h.a - 62, h.a - 0.2);
  curtain(m, (f, out, hh) => m.G(h.a + out, f, hh), y - 0.2, w); for (const k of [-1, 1]) for (let i = 0; i < 3; i++) { const s = h.a - 16 - i * 26, ww = rng.range(4, 9), top = y * rng.range(0.55, 0.95); if (t.y[mod(Math.round(s / t.ds), t.N)] > 17) curtain(m, (f, out, hh) => m.G(s + f, k * (w + 2 + out * 1.6), hh), top, ww, { out: 5 }); }
  // a horseshoe: the cliffs reach round you on both sides, and more water comes over them the whole way
  for (const k of [-1, 1]) { let reach = 0; while (reach < 125 && m.free(h.a + reach + 12, k * 48) > 34) reach += 12; if (reach < 24) continue; const n = Math.ceil(reach / 5), line = (u) => { const f = u * reach, e = smoothstep(0, 40, f); return [h.a - 2 + f, k * (w + 2.5 + 24 * e + 7 * e * Math.sin(f * 0.05 + k)), y * (1 - 0.5 * smoothstep(0.45, 1, u)) + 3 * Math.sin(f * 0.17)]; }, [kind, color] = m.mood.rock;
    S2(m).sheet(n, 9, (u, v) => { const [s, d, top] = line(u); return m.G(s, d + k * (-2.4 * v + 1.3 * Math.sin(s * 0.3 + v * 9) * Math.sin(v * PI)), lerp(top, -4, v)); }, kind, { color, su: reach * 0.09, sv: 6, glow: 0.16 }).sheet(n, 3, (u, v) => { const [s, d, top] = line(u); return m.G(s, d + k * v * 26, top - 26 * v * v * v); }, kind, { color, su: reach * 0.09, sv: 2, glow: 0.16 }).sheet(4, 6, (u, v) => { const [s, d, top] = line(1); return m.G(s + 1.5 * Math.sin(u * PI), d + k * u * 26, lerp(top - 26 * u * u * u, -4, v)); }, kind, { color, su: 2, sv: 5, glow: 0.16 });
    for (let i = 0; i < reach / 21 - 0.5; i++) { const u0 = (8 + i * 21) / reach, [s, d, top] = line(Math.min(0.98, u0)); curtain(m, (f, out, hh) => m.G(s + f, d - k * (out + 1), hh), top + 0.3, rng.range(6, 9.5), { out: 3.2 }); } }
  m.pool(h.a + 70, 0, 92); m.pool(h.a + 150, 34 * q.side, 44, { h: 0.6 }); river(m, h.b + 0.5, h.b + 34, 0.07);
  const base = m.G(h.a + 14, 0, 0); for (let i = 0; i < 5; i++) { const g = new THREE.CylinderGeometry(9 + i * 3, 16 + i * 3, 20 + i * 5, 20, 1, true).translate(0, 9 + i * 2, 0), v = m.veil(g, 4, { power: 0.5, hue: i * 0.2 }), p = m.G(h.a + 10 + i * 7, (i % 2 ? 1 : -1) * i * 4, 0); v.position.set(...p); }
  const c = t.sample(h.a + 70), R = Math.max(52, y + h.v0 * 1.49 + 1); const bow = (a, r) => [c.x - Math.cos(c.psi) * Math.cos(a) * r, Math.sin(a) * r - 3, c.z + Math.sin(c.psi) * Math.cos(a) * r], ends = [0, 32].map((from) => { let j = from; const d = from ? -1 : 1; for (let k = 0; k < 14; k++) { const p = bow(((from + d * k) / 32) * PI, R + 4); if (!clearOf(t, p[0], p[1] - 6, p[2], 6, 14)) j = from + d * (k + 1); } return j; });   /* it ends in the air where another road runs under its foot */
  for (let i = 0; i < 6; i++) m.S.tube(Array.from({ length: 33 }, (_, j) => bow((lerp(ends[0], ends[1], j / 32) / 32) * PI, R + i * 1.7)), 0.95, K.dye, { seg: 7, per: 1e6, u0: i / 6, glow: 0.8 });
  m.ticks.push((time, dt, eyes) => { if (Math.abs(m.gap(eyes, h.a + 40)) > 190) return; for (let k = 0; k < 90 * dt + Math.random() - 0.5; k++) m.spray([base[0] + (Math.random() - 0.5) * 34, 1.5, base[2] + (Math.random() - 0.5) * 34], 1, k % 2 ? m.mood.mist : 0xffffff, 17, 6); });
}

const DRAW = {
  /** A cannon you run into. */
  cannon(m, q) {
    const { S, track: t } = m, h = q.hops[0], c = t.sample(h.a), tilt = Math.atan2(h.v0, FLY.v) * 0.92, R = m.wide(h.a) + 3.4, len = 44, ox = Math.cos(tilt), oy = Math.sin(tilt), at = (l, a, r) => { const f = l * ox - Math.sin(a) * r * oy, y = l * oy + Math.sin(a) * r * ox; return m.G(h.a - 1.5 + f, Math.cos(a) * r, c.y + R * 0.5 + y); };
    const skin = (r, l0, l1, kind, o, a0 = 0, a1 = TAU) => S.sheet(8, 40, (u, v) => at(lerp(l0, l1, u), lerp(a0, a1, v), typeof r === 'function' ? r(u) : r), kind, o);
    skin((u) => R * (1.1 - 0.06 * u), -4, len, K.gold, { su: 3, sv: 14, glow: 0.25 }, -0.36 * PI, 1.36 * PI); skin(R * 1.0, 0, len, K.velvet, { color: 0x3a1d6a, su: 4, sv: 10, glow: 0.2 }, -0.3 * PI, 1.3 * PI);
    for (const l of [0, 22, len]) S.tube(Array.from({ length: 41 }, (_, i) => at(l, lerp(-0.34 * PI, 1.34 * PI, i / 40), R * (l === len ? 1.12 : 1.06))), l === len ? 2.6 : 1.5, l === len ? K.gold : K.neon, { seg: 9, per: 30, glow: l === len ? 0.3 : 1 });
    for (const k of [-1, 1]) { const w = m.G(h.a + 14, k * (R + 7), 15), spin = c.psi + PI / 2; S.ring(14, 1.8, w, K.gold, { rot: [0, spin, 0], rows: 36, su: 16, glow: 0.25 }); for (let i = 0; i < 8; i++) { const a = (i / 8) * PI; S.tube([[w[0] + Math.sin(c.psi) * Math.cos(a) * 14, w[1] + Math.sin(a) * 14, w[2] + Math.cos(c.psi) * Math.cos(a) * 14], [w[0] - Math.sin(c.psi) * Math.cos(a) * 14, w[1] - Math.sin(a) * 14, w[2] - Math.cos(c.psi) * Math.cos(a) * 14]], 0.7, K.bands, { seg: 6, per: 5, glow: 0.3 }); } S.ball(3, w, K.dye, { glow: 0.5 }); }
    m.pool(h.a + 92, 0, 46); let last = 0; m.ticks.push((time, dt, eyes) => { const near = Math.abs(m.gap(eyes, h.a + 14)) < 14; if (near && time - last > 1.2) { last = time; const p = at(len + 3, 0, 0); for (let i = 0; i < 70; i++) m.spray(p, 1, [0xffd21f, 0xff4fd8, 0xffffff, 0x66e0ff][i % 4], 26, 22); } });
  },
  /** A whirlwind that takes you up on its outside. */
  twister(m, q) {
    const h = q.hops[0], top = m.track.sample(h.b).y + 70, mid = (h.a + h.b) / 2, p = m.G(mid, 0, 0), fun = m.veil(new THREE.CylinderGeometry(58, 9, top, 40, 26, true).translate(0, top / 2, 0), 3, { power: 0.9 }), inner = m.veil(new THREE.CylinderGeometry(38, 5, top, 32, 22, true).translate(0, top / 2, 0), 4, { power: 0.9, hue: 0.3 }); fun.position.set(...p); inner.position.set(...p); m.pool(mid, 0, 34);
    const D = new Sculpt(); D.box(3.4, 0.5, 5, [0, 0, 0], K.bone, { color: 0xc98d5a, su: 2, sv: 2 }).box(0.5, 2.6, 0.5, [1.2, 1.2, 1.5], K.bone, { color: 0xc98d5a }).ball(1.2, [-1, 0.6, -1], K.dye, { glow: 0.3 }); const n = 34, im = D.instanced(m.near, n), list = Array.from({ length: n }, () => ({ y: m.rng.range(4, top - 30), a: m.rng.range(0, TAU), k: m.rng.range(0.7, 1.9) })); m.group.add(im);
    m.ticks.push((time) => { list.forEach((e, i) => { const r = lerp(16, 60, e.y / top) + 5 * Math.sin(e.a * 3), a = e.a + (time * 26) / r; setAt(im, i, m.aside(q, [p[0] + Math.cos(a) * r, e.y + 3 * Math.sin(time + e.a), p[2] + Math.sin(a) * r], 5), a, e.k, time * 0.9 + e.a, e.a); }); im.instanceMatrix.needsUpdate = true; });
  },
  /** Straight up the side of the world. */
  climb(m, q) { rails(m, q, 0.5); arches(m, q, 36); },
  falls,
  /** Off the high board, past a floating ring the size of a stadium. */
  dive(m, q) {
    const { S, track: t } = m, h = q.hops[0], y = t.sample(h.a - 1).y, w = m.wide(h.a - 1), c = t.sample(h.a); S.sheet(8, 4, (u, v) => m.G(h.a - 26 + u * 40, (v * 2 - 1) * w * 0.62, y - 1.2 + 0.6 * u * u), K.checker, { su: 10, sv: 6, color: 0xff5fae, glow: 0.4 }); for (const k of [-1, 1]) S.tube([m.G(h.a - 24, k * w * 0.7, y - 10), m.G(h.a + 2, k * w * 0.66, y - 1.4)], 1.1, K.gold, { seg: 8, per: 4 });
    m.pool(h.a + 70, 0, 70); river(m, h.b + 0.5, h.b + 34, 0.07);
    const F = new Sculpt(), b = q.side; F.ring(22, 7, [0, 5, 0], K.bands, { rot: [PI / 2, 0, 0], su: 10, sv: 1, seg: 16, glow: 0.4 }).tube([[0, 8, 24], [0, 24, 33], [0, 40, 31], [0, 45, 22], [0, 39, 15]], (u) => 6.2 - 3 * u, K.dye, { seg: 14, per: 20, glow: 0.35 }).ball(6, [0, 40, 16], K.dye, { glow: 0.35 }).cone(3.6, 0.3, 10, [0, 38, 11], K.plain, { rot: [-2.2, 0, 0], color: 0x18141f }); for (const k of [-1, 1]) F.ball(1.5, [k * 5, 42, 14], K.lamp, { color: 0xffffff, glow: 0.7 }); const f = F.mesh(m.mat), p = m.G(h.a + 78, b * 54, 0); f.position.set(...p); m.group.add(f); m.ticks.push((time) => { f.position.y = 0.8 * Math.sin(time * 0.8); f.rotation.set(0.05 * Math.sin(time * 0.6), c.psi + b * 2 + 0.25 * Math.sin(time * 0.11), 0.05 * Math.cos(time * 0.7)); });
  },
  /** A flume down the mountain. */
  slide(m, q) { const { S } = m, n = Math.ceil((q.s1 - q.s0) / 4); river(m, q.s0, q.s1 + 26, 0.08); for (const k of [-1, 1]) S.sheet(n, 7, (u, v) => { const s = lerp(q.s0, q.s1, u), a = v * 1.5; return m.P(s, k * (m.wide(s) + 0.5 + 9 * Math.sin(a) * 0.55), 9 * (1 - Math.cos(a)) * (0.35 + 0.65 * Math.sin(u * PI))); }, K.bands, { su: (q.s1 - q.s0) / 90, sv: 1, glow: 0.45 }); rails(m, q); arches(m, q, 44); },
  /** Over the top of something enormous. */
  leap(m, q) {
    const { S, track: t } = m, h = q.hops[0], mid = (h.a + h.b) / 2 - 8, high = t.sample(h.a - 1).y, c = t.sample(mid), what = m.rng.int(0, 2), top = high + (h.v0 * h.v0) / (2 * FLY.g); m.pool(mid, 0, 66);
    for (const k of [-1, 1]) S.tube([m.G(h.a - 40, k * (m.wide(h.a) + 2), 0), m.G(h.a - 6, k * (m.wide(h.a) + 2), high + 9), m.G(h.a + 6, k * (m.wide(h.a) + 2), high + 20)], (u) => 2.2 - u, K.bands, { seg: 9, per: 12, glow: 0.5 });
    if (what === 0) { const F = new Sculpt(); statue(F, { glow: 0.3 }); const f = F.mesh(m.mat), s = Math.max(0.3, (top - 12) / 104); f.scale.setScalar(s); f.position.set(c.x, 0, c.z); m.group.add(f); m.ticks.push((time) => { f.rotation.set(0.04 * Math.sin(time * 0.7), c.psi + PI + 0.2 * Math.sin(time * 0.3), 0); }); }
    else if (what === 1) { const W = whale(), f = W.mesh(m.mat), k = clamp(top / 52, 0.8, 2); f.scale.setScalar(k); m.group.add(f); f.rotation.order = 'YXZ'; m.ticks.push((time) => { const u = (time % 9) / 6, e = Math.min(1, u), a = c.psi + PI / 2 * q.side; f.visible = u < 1; f.position.set(c.x + Math.sin(a) * lerp(-46, 46, e), -26 + (top - 4) * 0.95 * Math.sin(e * PI), c.z + Math.cos(a) * lerp(-46, 46, e)); f.rotation.set(-1.1 * Math.cos(e * PI), a, 0.3 * Math.sin(e * PI)); }); }
    else { const y = Math.max(16, top - 30); S.sheet(30, 14, (u, v) => { const a = u * TAU, r = lerp(58, 15, v ** 0.8) * (1 + 0.05 * Math.sin(a * 7 + v * 5)); return [c.x + Math.cos(a) * r, y * v * v - 3 + (v > 0.95 ? -2 : 0), c.z + Math.sin(a) * r]; }, K.crust, { color: 0x5a2f35, su: 12, sv: 6, glow: 0.4 }).put(new THREE.CircleGeometry(16, 30).rotateX(-PI / 2), K.lava, { at: [c.x, y - 6, c.z], su: 4, sv: 4, glow: 1 }); const jet = m.veil(new THREE.CylinderGeometry(15, 11, 34, 24, 8, true).translate(0, 17, 0), 3, { power: 1.1 }); jet.position.set(c.x, y - 8, c.z); m.ticks.push((time, dt, eyes) => { if (Math.abs(m.gap(eyes, mid)) > 200) return; for (let k = 0; k < 50 * dt + Math.random() - 0.5; k++) m.spray([c.x, y - 3, c.z], 1, k % 2 ? 0xff7a14 : 0xffe14d, 24, 12); }); }
  },
  /** From one hanging island to the next. */
  isles(m, q) {
    const { S, track: t, rng } = m, [kind, color] = m.mood.rock; for (let i = 0; i < q.hops.length; i++) { const a = q.hops[i].b, b = q.hops[i + 1]?.a; m.pool((q.hops[i].a + a) / 2, 0, 44); if (!b) continue; const mid = (a + b) / 2, L = (b - a) / 2 + 5, c = t.sample(mid), y = c.y, w = m.wide(mid) + 3, deep = Math.max(14, Math.min(y - 1, 44)); if (y > 17) for (let j = 0; j < 2; j++) curtain(m, (f, out, hh) => m.G(mid + (j ? 1 : -1) * L * 0.4 + f, (j ? 1 : -1) * (w + out), hh), y - 1.5, 4.5, { out: 2 }); if (y < 18) S.sheet(28, 9, (u, v) => { const an = u * TAU, r = 1 + 0.55 * v; return m.G(mid + Math.cos(an) * L * r, Math.sin(an) * w * r, lerp(y - 0.3, -3, v)); }, kind, { color, su: 10, sv: 2, glow: 0.15 }); for (let j = 0; j < 4; j++) S.tube([m.G(mid + rng.range(-L, L) * 0.7, (j % 2 ? 1 : -1) * (w + 1), y), m.G(mid, (j % 2 ? 1 : -1) * (w + 4), y + 9)], (u) => 0.9 * (1 - u) + 0.2, K.dye, { seg: 6, per: 6, glow: 0.4 }).ball(rng.range(3, 5), m.G(mid, (j % 2 ? 1 : -1) * (w + 4), y + 10), K.dye, { glow: 0.45, su: 2 }); }
  },
  /** All the way round. */
  loop(m, q) { rails(m, q, 0.55); const { S } = m, n = 5; for (let i = 0; i < n; i++) { const s = lerp(q.s0, q.s1, 0.4 + 0.05 * i), a = m.C(s, -(m.wide(s) + 0.6), -0.6), b = m.C(s, m.wide(s) + 0.6, -0.6); for (const p of [a, b]) if (p[1] > 8) { const k = p === a ? -1 : 1, o = m.P((q.s0 + q.s1) / 2, 0, 0), c = m.track.sample((q.s0 + q.s1) / 2), f = (p[0] - o[0]) * Math.sin(c.psi) + (p[2] - o[2]) * Math.cos(c.psi), foot = (h) => [o[0] + Math.sin(c.psi) * f - Math.cos(c.psi) * k * 36, h, o[2] + Math.cos(c.psi) * f + Math.sin(c.psi) * k * 36]; S.tube([p, foot(p[1] - 2), foot(p[1] - 8), foot(-4)], 0.8, K.gold, { seg: 7, per: 5 }); } } },   // the feet stand outside both ways, in and out
  /** Upside down and on. */
  corkscrew(m, q) { rails(m, q, 0.55); const { S, track: t } = m; for (let s = q.s0 + 24; s < q.s1 - 10; s += 32) { const c = t.sample(s), R = 40; S.tube(Array.from({ length: 41 }, (_, i) => { const a = lerp(-0.35, PI + 0.35, i / 40); return m.G(s, Math.cos(a) * R, c.y + 19 + Math.sin(a) * R); }), 1.3, K.neon, { seg: 8, per: 1e6, u0: s * 0.004, glow: 0.9 }); } },
  /** Round the bend at right angles to the ground. */
  wall(m, q) { rails(m, q, 0.5); },
  /** The sea stands up on both sides to let you through. */
  parting(m, q) {
    const { S, track: t, rng } = m, H = 40, n = Math.ceil((q.s1 - q.s0) / 5), f = rng.range(0, 6); for (const k of [-1, 1]) S.sheet(n, 14, (u, v) => { const s = lerp(q.s0, q.s1, u), e = smoothstep(0, 0.16, u) * smoothstep(1, 0.84, u), h = H * e * (1 + 0.08 * Math.sin(s * 0.09 + f)), a = v * 1.9; return [...m.P(s, k * (m.wide(s) + 2.5 + 5 * Math.sin(a * 0.8) * v - 9 * v * v * v * e + 1.2 * Math.sin(s * 0.2 + v * 5)), h * Math.sin(Math.min(1.75, a)) - 5 * (1 - v)), clamp((v - 0.72) * 3.4, 0, 1)]; }, m.mood.flow, { su: (q.s1 - q.s0) * 0.09, sv: 5, glow: 0.35 });
    for (const k of [-1, 1]) S.sheet(n, 4, (u, v) => { const s = lerp(q.s0, q.s1, u), e = smoothstep(0, 0.16, u) * smoothstep(1, 0.84, u); return [...m.P(s, k * (m.wide(s) + lerp(3, 34, v)), H * e * (0.97 - 0.12 * v) - 2 - 40 * v * v), 0.5]; }, m.mood.flow, { su: 8, sv: 3, glow: 0.3 });
    const F = whale(), N = 5, im = F.instanced(m.mat, N), L = Array.from({ length: N }, (_, i) => ({ s: lerp(q.s0, q.s1, 0.24 + 0.13 * i), k: i % 2 ? 1 : -1, p: i * 2.6, z: rng.range(0.3, 0.52) })); m.group.add(im);
    m.ticks.push((time) => { L.forEach((e, i) => { const u = clamp(((time + e.p) % 9) / 5, 0, 1), c = t.sample(e.s), a = c.psi + (PI / 2) * e.k, x = lerp(-40, 40, u), y = c.y + 18 + 24 * Math.sin(u * PI); setAt(im, i, [c.x + Math.sin(a) * x, u <= 0 || u >= 1 ? -90 : y, c.z + Math.cos(a) * x], a, e.z, -0.9 * Math.cos(u * PI), 0); }); im.instanceMatrix.needsUpdate = true; });
  },
  /** Giants out for a walk, right over you. */
  striders(m, q) {
    const t = m.track, n = 2, mid = (q.s0 + q.s1) / 2, BD = new Sculpt(); strut(BD); const LG = new Sculpt(); LG.tube([[0, 0, 0], [0, -1, 0]], 2.1, K.dye, { seg: 9, per: 0.3, u0: 0.35, glow: 0.3 }); const KN = new Sculpt(); KN.ball(3, [0, 0, 0], K.dye, { u0: 0.4, su: 0, glow: 0.4 }); m.knee ??= KN.geometry();   /* on its own, so that it is not stretched with the leg */ const FT = new Sculpt(); FT.put(new THREE.ConeGeometry(6, 3, 3).rotateY(PI), K.dye, { at: [0, 1.5, 3], u0: 0.35, glow: 0.3 });
    for (let j = 0; j < n; j++) {
      const s = mid + (j ? 34 : -34), c = t.sample(s), dir = j ? 1 : -1, a = c.psi + (PI / 2) * dir, body = BD.parts.length ? (m.strut ??= BD.geometry(), new THREE.Mesh(m.strut, m.mat)) : new THREE.Mesh(m.strut, m.mat), leg = (m.leg ??= LG.geometry()), foot = (m.foot ??= FT.geometry()), legs = [0, 1].map(() => [new THREE.Mesh(leg, m.mat), new THREE.Mesh(leg, m.mat), new THREE.Mesh(foot, m.mat), new THREE.Mesh(m.knee, m.mat), new THREE.Mesh(m.knee, m.mat)]); m.group.add(body, ...legs.flat()); const step = 58, span = step * 8, was = [0, 0], y0 = c.y;
      const spots = new Map(), foot2 = (x, i) => { const key = `${i},${x}`; if (!spots.has(key)) { let best = 0; for (const e of [0, 14, -14, 26, -26, 38, -38]) { const z = (i ? 6 : -6) + e; if (clearOf(t, c.x + Math.sin(a) * x + Math.cos(a) * z, 0, c.z + Math.cos(a) * x - Math.sin(a) * z, 8, 60)) { best = e; break; } } spots.set(key, best); } return spots.get(key); };   /* no foot comes down on a road */
      const put = (o, p, e) => { A.set(...p); B.set(...e).sub(A); const l = B.length(); o.position.copy(A); o.quaternion.setFromUnitVectors(X.set(0, -1, 0), B.normalize()); o.scale.set(1, l, 1); };
      m.ticks.push((time, dt, eyes) => {   // feet come down 29 metres either side of the middle of the road, never on it
        const w = mod(time * 11 + j * 170, span), at = (x, y, side) => [c.x + Math.sin(a) * x + Math.cos(a) * side, y, c.z + Math.cos(a) * x - Math.sin(a) * side], x = w - span / 2, y = 62 + 1.8 * Math.sin((w / step) * TAU); body.position.set(...at(x, y, 0)); body.rotation.y = a; body.visible = true;
        legs.forEach((g, i) => { const ph = w / (step * 2) + i * 0.5, k = Math.floor(ph), u = ph - k, go = smoothstep(0.5, 1, u), fx = (k + go) * step * 2 - i * step - span / 2 + step / 2 , lift = u > 0.5 ? (y0 + 15) * Math.sin((u - 0.5) * TAU) ** 0.5 : 0, side = (i ? 6 : -6) + lerp(foot2(k * step * 2 - i * step - span / 2 + step / 2, i), foot2((k + 1) * step * 2 - i * step - span / 2 + step / 2, i), go), hip = at(x, y - 3, i ? 6 : -6), ft = at(fx, lift + 1, side), knee = [(hip[0] + ft[0]) / 2 - Math.sin(a) * 7, (hip[1] + ft[1]) / 2 + 3, (hip[2] + ft[2]) / 2 - Math.cos(a) * 7]; put(g[0], hip, knee); put(g[1], knee, ft); g[3].position.set(...hip); g[4].position.set(...knee); g[2].position.set(ft[0], ft[1] - 1, ft[2]); g[2].rotation.y = a; if (was[i] !== k && Math.abs(m.gap(eyes, s)) < 120) { m.spray([ft[0], 1, ft[2]], 26, 0xe8d8c0, 12, 12); m.shook = 0.35; } was[i] = k; });
      });
    }
  },
  /** A tower comes down across the road, and you go under it. */
  topple(m, q) {
    const { S, track: t } = m, s = (q.s0 + q.s1) / 2 + 20, c = t.sample(s), k = q.side, kind = m.track.biome === 'concrete' ? K.windows : m.mood.rock[0] === K.ice ? K.ice : K.bone, color = 0xd8b48a, stump = c.y + 27, T = new Sculpt(), R = 9;
    for (const [d, h] of [[k * 40, stump], [-k * 42, stump + 4]]) S.sheet(24, 8, (u, v) => { const a = u * TAU, r = R * (1.25 - 0.2 * v) * (1 + 0.04 * Math.sin(a * 6 + v * 9)), p = m.G(s + Math.cos(a) * r, d + Math.sin(a) * r, 0); p[1] = lerp(-4, h - 2 * Math.abs(Math.sin(a * 3)) * (v > 0.99 ? 1 : 0), v); return p; }, kind, { color, su: 8, sv: 6, glow: 0.18 }).put(new THREE.CircleGeometry(R, 24).rotateX(-PI / 2), K.rock, { at: m.G(s, d, h - 1.4), color, su: 3, sv: 3 });
    T.sheet(28, 24, (u, v) => { const a = u * TAU, r = R * (1 - 0.06 * v); return [Math.cos(a) * r, v * 92, Math.sin(a) * r]; }, kind, { color, su: 8, sv: 18, glow: 0.2 }).ring(R * 1.2, 1.4, [0, 90, 0], K.gold, { rot: [PI / 2, 0, 0], rows: 30, su: 8 }).cone(R * 1.05, 0.4, 16, [0, 91, 0], K.dye, { glow: 0.4, seg: 20 }); for (let i = 1; i < 4; i++) T.ring(R * 1.04, 0.9, [0, i * 23, 0], K.neon, { rot: [PI / 2, 0, 0], rows: 30, su: 0, u0: i * 0.2, glow: 0.8 });
    const tower = T.mesh(m.mat), hold = new THREE.Group(); tower.position.set(0, 0, 0); hold.add(tower); hold.position.set(...m.G(s, k * 40, stump)); hold.rotation.order = 'YXZ'; m.group.add(hold); let a = 0, v = 0, on = false; const rest = PI / 2 - 0.05, face = c.psi + (k > 0 ? PI / 2 : -PI / 2);   // it falls towards the road
    m.ticks.push((time, dt, eyes) => { const g = m.gap(eyes, s); if (!on && g < 165 && g > -20) on = true; if (on && (g > 260 || g < -260)) { on = false; a = v = 0; } if (on && a < rest) { v += dt * (0.35 + 1.5 * Math.sin(a)); a += v * dt; if (a >= rest) { a = rest; m.shook = 0.8; const p = m.G(s, -k * 40, stump + 2); m.spray(p, 90, 0xe8d8c0, 20, 26); m.spray(m.G(s, -k * 24, stump), 40, 0xffffff, 12, 14); } } hold.rotation.set(a, face, 0); });
  },
  /** The sky falls, beside the road. */
  meteors(m, q) {
    const { track: t, rng, S } = m, n = 16, T = 6.4, fall = 2.6, R = new Sculpt(); for (const [r, p] of [[5, [0, 0, 0]], [3.4, [2.6, 1.4, 1]], [3, [-2.4, -1.8, 1.6]], [2.8, [0.4, 2, -3]]]) R.put(new THREE.IcosahedronGeometry(r, 0).rotateX(r).rotateZ(r * 2), K.crust, { at: p, color: 0x5a2f35, su: 2, sv: 1.5, glow: 0.45 }); const im = R.instanced(m.mat, n);
    const L = Array.from({ length: n }, (_, i) => { const s = lerp(q.s0 + 10, q.s1 + 30, (i + 0.5) / n), k = rng.range(1.5, 3); let side = i % 2 ? 1 : -1, d = m.wide(s) + 10 + 7 * k; if (m.free(s, side * d) < 34 && m.free(s, -side * d) > 34) side = -side; const p = m.G(s, side * d, 0), c = t.sample(s), ahead = rng.range(0.5, 0.9), out = side * rng.range(0.1, 0.5);
      S.ring(5 * k, 1.8 * k, [p[0], 0.4, p[2]], m.mood.rock[0], { rot: [PI / 2, 0, 0], color: m.mood.rock[1], rows: 22, su: 6 }).put(new THREE.CircleGeometry(4.6 * k, 20).rotateX(-PI / 2), K.lava, { at: [p[0], 0.8, p[2]], su: 2, sv: 2, glow: 0.9 }); return { p, s, k, t: ((i * 5) % n) * (T / n), v: [Math.sin(c.psi) * ahead - Math.cos(c.psi) * out, 1, Math.cos(c.psi) * ahead + Math.sin(c.psi) * out] }; }); m.group.add(im);   // they come in over the finish of the shower, towards you
    const veil = (r0, r1, l, pw) => { const v = m.veil(new THREE.CylinderGeometry(r1, r0, l, 14, 6, true).translate(0, l / 2, 0), 3, { power: pw }); v.frustumCulled = false; return v; }, tails = L.map((e) => [veil(5.5 * e.k, 2 * e.k, 130, 0.9), veil(3 * e.k, 0.4, 70, 0.6)]);
    m.ticks.push((time, dt, eyes) => { L.forEach((e, i) => { const u = mod(time - e.t, T) / fall, h = 330 * (1 - u), on = u < 1, x = e.p[0] + e.v[0] * h, z = e.p[2] + e.v[2] * h; setAt(im, i, on ? [x, h, z] : [e.p[0], 1.5, e.p[2]], time * (on ? 2 : 0) + i, on ? e.k : e.k * 0.8, on ? time : i); for (const v of tails[i]) { v.visible = on; if (on) { v.position.set(x, h, z); v.quaternion.setFromUnitVectors(UP, B.set(...e.v).normalize()); } } if (e.was && !on) { const g = Math.abs(m.gap(eyes, e.s)); if (g < 230) m.spray([e.p[0], 2, e.p[2]], 60, i % 2 ? 0xff7a14 : 0xffe14d, 30, 14); if (g < 90) m.shook = 0.25; } e.was = on; }); im.instanceMatrix.needsUpdate = true; });
  },
};
export function arches(m, q, gap) { const { S } = m; for (let s = q.s0 + gap * 0.5; s < q.s1; s += gap) { const w = m.wide(s) + 3; S.tube(Array.from({ length: 25 }, (_, i) => { const a = (i / 24) * PI; return m.P(s, Math.cos(a) * w, Math.sin(a) * 17 - 2); }), 0.8, K.neon, { seg: 8, per: 1e6, u0: s * 0.006, glow: 1 }); } }
/** A whale, nose along +z, about 50 long. */
export function whale() { const S = new Sculpt(); S.sheet(24, 16, (u, v) => { const a = v * TAU, r = 9 * Math.sin(Math.min(1, u * 1.04) * PI) ** 0.55 * (1 - 0.55 * u); return [Math.cos(a) * r, Math.sin(a) * r * 0.86 + 5 * Math.max(0, u - 0.6) ** 1.3, lerp(24, -24, u)]; }, K.dye, { su: 0.35, u0: 0.5, glow: 0.35 }); for (const s of [-1, 1]) S.sheet(6, 3, (u, v) => [s * (7 + u * 12), -3 - u * 3, 8 - v * 6 * (1 - u) - u * 6], K.dye, { u0: 0.7, su: 0.2, glow: 0.35 }).sheet(6, 3, (u, v) => [s * u * 11, 2.4 + u * 1.4, -23 - u * 6 - v * 6 * (1 - u)], K.dye, { u0: 0.7, su: 0.2, glow: 0.35 }).ball(0.9, [s * 7.6, 0.6, 15], K.plain, { color: 0x0a0810 }); return S; }
/** A giant's body without its legs, hips at y = 0, facing +z. */
function strut(S) { S.sheet(24, 18, (u, v) => { const a = u * PI, b = v * TAU, w = Math.sin(a) ** 0.8, z = Math.cos(a); return [13 * w * Math.cos(b), 6 + 12 * w * Math.sin(b) - z * z * 3 - (z < 0 ? z * 7 : 0), z * 25]; }, K.dye, { su: 5, sv: 3, glow: 0.3 }).tube(Array.from({ length: 24 }, (_, i) => { const u = i / 23; return [0, 10 + 36 * u + 5 * Math.sin(u * PI), 20 + 14 * Math.sin(u * PI) - 12 * Math.sin(u * TAU) * 0.5 * u - 4 * u]; }), (u) => 6.5 - 3.4 * u ** 0.6, K.dye, { seg: 14, per: 9, sv: 2, glow: 0.3 }).ball(5.6, [0, 47, 17], K.dye, { su: 2, glow: 0.3 }).tube([[0, 47, 21], [0, 46.6, 26], [0, 44, 30], [0, 40, 31]], (u) => 3.4 * (1 - u) ** 0.55 + 0.2, K.plain, { seg: 10, color: 0xfff0d0, glow: 0.3 }); for (const k of [-1, 1]) S.ball(1.3, [k * 4.6, 49, 20], K.lamp, { color: 0xffe14d, glow: 0.8 }); for (let i = -3; i <= 3; i++) S.tube([[i * 1.5, 11, -21], [i * 3.4, 17 - Math.abs(i), -32], [i * 5, 19 - Math.abs(i) * 2.5, -41]], (u) => 3 * Math.sin((u * 0.9 + 0.1) * PI) + 0.3, K.dye, { seg: 7, per: 9, glow: 0.3 }); }
