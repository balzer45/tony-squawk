// Things the road runs through. Each is drawn straight from the road's own frame, so any bend, hill or width fits.
// Rule for all of them: nothing regular crosses overhead more often than every 20 m. At full speed that is about two a second, slow enough not to flicker.
import * as THREE from 'three';
import { TAU, clamp, lerp, smoothstep } from '../../core/math.js';
import { makeRng } from '../../core/rng.js';
import { flameMaterial } from '../psychedelia.js';
import { K, Sculpt, flameShape, setAt } from './kit.js';
import { ruinWall } from './warbirds.js';
import { STYLE_PASSAGES } from './styled.js';
import { LAND_PASSAGES } from './lands.js';
import { FRESH_PASSAGES } from './fresh.js';

const GAP = 22, PI = Math.PI;
/** d across and h up at angle a over an arch: 0 is the right foot, PI the left. Under p = 1 the sides stand up straighter. */
const arch = (a, R, H, p = 0.7) => { const c = Math.cos(a), s = Math.max(0, Math.sin(a)); return [Math.sign(c) * Math.abs(c) ** p * R, s ** 0.8 * H]; };

function build(track, q) {
  const S = new Sculpt(), rng = makeRng(q.seed), len = q.s1 - q.s0, group = new THREE.Group();
  const P = (s, d, h) => { const c = track.sample(s); return [c.x - Math.cos(c.psi) * d, c.y + h, c.z + Math.sin(c.psi) * d]; }, W = (s) => track.sample(s).half + track.shoulder;
  const count = Math.max(3, Math.round(len / GAP)), posts = Array.from({ length: count + 1 }, (_, i) => q.s0 + (len * i) / count), steps = Math.ceil(len / 4);
  /** A skin over the road between two angles; prof(a, s) gives [d, h]. */
  const vault = (s0, s1, a0, a1, prof, kind, o) => S.sheet(Math.max(2, Math.ceil((s1 - s0) / 4)), o.nv ?? 18, (u, v) => { const s = lerp(s0, s1, u); return P(s, ...prof(lerp(a0, a1, v), s)); }, kind, { su: (s1 - s0) * 0.12, ...o });
  const rib = (s, prof, r, kind, o = {}, a0 = 0, a1 = PI) => S.tube([P(s, prof(a0, s)[0], -7), ...Array.from({ length: 25 }, (_, i) => P(s, ...prof(lerp(a0, a1, i / 24), s))), ...(a1 === PI ? [P(s, prof(a1, s)[0], -7)] : [])], r, kind, o);
  return { track, S, rng, len, group, P, W, posts, steps, vault, rib };
}

const flames = (group, list, r, h) => { const m = new THREE.InstancedMesh(flameShape(r, h), flameMaterial(h), list.length); list.forEach(([p, s], i) => setAt(m, i, p, i, s)); m.computeBoundingSphere(); group.add(m); };

/** Rock or ice all round, with long openings to the sky. */
function cavern(b, q, kind, o, { spike, H = 14 }) {
  const { S, rng, W, P, vault } = b, a = rng.range(0, 6), c = rng.range(0, 6), prof = (th, s) => { const n = 1 + 0.10 * Math.sin(s * 0.11 + th * 3 + a) + 0.07 * Math.sin(s * 0.23 - th * 5 + c); const [d, h] = arch(th, (W(s) + 2.6) * Math.max(1, n), H * (0.92 + n * 0.12)); return [d, h - (th < 0.06 || th > PI - 0.06 ? 7 : 0)]; };
  for (let s = q.s0; s < q.s1 - 4; s += 56) { const m = Math.min(q.s1, s + 34), e = Math.min(q.s1, s + 56); vault(s, m, 0, PI, prof, kind, o); if (e > m) { vault(m, e, 0, 0.3 * PI, prof, kind, { ...o, nv: 7 }); vault(m, e, 0.7 * PI, PI, prof, kind, { ...o, nv: 7 }); } }
  for (let s = q.s0 + 3; s < q.s1; s += 5) for (const k of [-1, 1]) { const th = PI / 2 + k * rng.range(0.55, 1.2), [d, h] = prof(th, s), l = rng.range(1.5, 4.2); if (h - l > 6.5) S.cone(rng.range(0.4, 0.9), 0.02, l, P(s, d * 0.98, h), spike, { ...o, rot: [PI, 0, 0], seg: 6, su: 2, sv: 2 }); }
  for (const s of [q.s0, q.s1]) for (let i = 0; i <= 10; i++) { const [d, h] = prof((i / 10) * PI, s); S.put(new THREE.IcosahedronGeometry(rng.range(2, 3.4), 0), kind, { ...o, at: P(s, d * 1.12, Math.max(-1, h * 1.1)), rot: [i, i * 2, 0], su: 2, sv: 2 }); }   // a rough mouth, so it reads as a hole in something
}

const PASSAGES = {
  /** Neon hoops threaded on glowing strings that spiral around you. */
  hoops(b, q) {
    const { S, rng, W, P, posts, rib, len, steps } = b, tw = rng.range(0.012, 0.024) * q.side, prof = (a, s) => { const u = (s - q.s0) / len; return arch(a, W(s) + 2.6, 14 + 5 * Math.sin(u * PI)); };
    posts.forEach((s, i) => { rib(s, prof, 0.55, K.neon, { seg: 8, per: 1e6, u0: i * 0.11, glow: 1 }); for (const k of [-1, 1]) S.ball(1.5, P(s, k * (W(s) + 2.6), 1.6), K.neon, { u0: i * 0.11 + 0.4, su: 0, glow: 1 }); });
    for (let j = 0; j < 11; j++) S.tube(Array.from({ length: steps + 1 }, (_, i) => { const s = lerp(q.s0, q.s1, i / steps), a = 0.10 * PI + 0.80 * PI * (0.5 - 0.5 * Math.cos((j / 11) * TAU + (s - q.s0) * tw)); const [d, h] = prof(a, s); return P(s, d * 0.985, h * 0.985); }), 0.17, K.neon, { seg: 5, per: 260, u0: j * 0.09, glow: 0.9 });
  },
  /** A canyon of crystal leaning in from both sides. */
  prisms(b, q) {
    const { S, rng, W, P } = b;
    for (let s = q.s0; s < q.s1; s += 6.5) for (const k of [-1, 1]) for (let n = 0; n < 2; n++) {
      const h = n ? rng.range(6, 13) : rng.range(17, 34), at = s + rng.range(-2, 2), r = h * rng.range(0.07, 0.11), base = k * (W(at) + 2.6 + r + n * rng.range(0, 3)), tip = n ? base + k * rng.range(0, 3) : k * rng.range(1, W(at) * 0.75) * (h > 22 ? 1 : 1.3), t0 = Math.min(0.66, 13 / (h + 6)), sides = rng.int(5, 7), lean = rng.range(-5, 5), spin = rng.range(0, 6);
      S.sheet(4, sides, (u, v) => { const j = Math.round(u * 4), t = [0, t0, Math.max(t0 + 0.05, 0.72), 0.99, 1][j], w = r * [1.15, 1.02, 0.9, 0.05, 0][j], a = v * TAU + spin, e = Math.max(0, (t - t0) / (1 - t0)) ** 1.3;   /* they stand up straight past the racers, and lean in above them */ return P(at + lean * t + Math.sin(a) * w, lerp(base, tip, e) + Math.cos(a) * w, -6 + (h + 6) * t); }, K.ice, { flat: true, su: 4, sv: sides * 0.5, glow: 0.42 });
    }
  },
  /** One enormous wave, curling right over the road, that breaks for ever. */
  wave(b, q) {
    const { S, W, P, len } = b, side = q.side, nu = Math.ceil(len / 3), power = (u) => Math.sin(u * PI) ** 0.62;
    S.sheet(nu, 40, (u, v) => {
      const s = lerp(q.s0, q.s1, u), g = power(u), H = 4 + 12.5 * g, R = W(s) + 2.4, end = (0.08 + 0.72 * smoothstep(0.42, 0.95, g)) * PI, front = v < 0.6, t = front ? v / 0.6 : (1 - v) / 0.4, a = t * end;   // up the face, over the lip, back down the outside
      let [d, h] = arch(a, R, H); const thick = front ? 0 : lerp(9, 0.2, t ** 0.7); d += thick * Math.cos(a * 0.9); h += front ? 0 : Math.min(thick, 2.6) * Math.sin(a); if (a < 0.03) h = -7;
      const lip = smoothstep(0.80, 1, t) * smoothstep(0.3, 0.8, g), chop = 0.35 * Math.sin(s * 0.45 + a * 6) * (1 - lip); return [...P(s, side * (d + chop), h + chop * 0.5 - lip * 1.1), clamp(lip * 1.1 + (front ? 0 : 0.18) + 0.25 * smoothstep(0.25, 0, t), 0, 1)];
    }, K.water, { su: len * 0.16, sv: 7, color: 0x000000, glow: 0.30 });
  },
  /** Arms of something very large, reaching over from below the pier. */
  tentacles(b, q) {
    const { S, rng, W, P, posts } = b;
    posts.forEach((s, i) => { const k = (i % 2 ? 1 : -1) * q.side, w = W(s), top = rng.range(15, 20), lean = rng.range(-9, 9), pts = [];
      for (let j = 0; j <= 30; j++) { const t = j / 30, a = t * PI * 0.80, [d, h] = arch(a, w + 5, top, 0.85), c = Math.max(0, t - 0.72) / 0.28, r = 4.2 * c; pts.push(P(s + lean * Math.sin(t * PI) * 0.7 + r * Math.sin(c * 7) * 0.4, k * (d + r * Math.sin(c * 6)), t < 0.02 ? -8 : Math.max(9.5, h) * (t < 0.2 ? h / Math.max(9.5, h) : 1) + r * (1 - Math.cos(c * 6)) * 0.7)); }
      S.tube(pts, (t) => 2.7 * (1 - t) ** 0.75 + 0.22, K.flesh, { seg: 14, per: 3.2, glow: 0.2 }); S.put(new THREE.CircleGeometry(5, 24).rotateX(-PI / 2), K.water, { at: P(s, k * (w + 5.5), 0.4), color: 0x550000, su: 3, sv: 3, glow: 0.3 }); });
  },
  /** In through the jaws, out through the ribs of something that died here. */
  ribs(b, q) {
    const { S, rng, W, P, posts, rib, len } = b, bone = 0xf3e3c0, prof = (a, s) => arch(a, W(s) + 2.8, 16 + 2.5 * Math.sin(((s - q.s0) / len) * PI));
    posts.slice(1).forEach((s) => rib(s, prof, (t) => 0.55 + 0.75 * Math.sin(t * PI), K.bone, { color: bone, seg: 9, per: 4 }));
    for (let s = q.s0 + 14; s < q.s1 + 26; s += 7.3) { const past = Math.max(0, s - q.s1), h = prof(PI / 2, Math.min(s, q.s1))[1] + 1.4 - past * 0.05, z = 1.9 * (1 - past / 40); S.put(new THREE.DodecahedronGeometry(z), K.bone, { at: P(s, 0, h), color: bone, su: 2, sv: 2 }).cone(z * 0.55, 0.05, z * 2.1, P(s, 0, h + z * 0.6), K.bone, { color: bone, seg: 6 }); }
    const w = W(q.s0), s = q.s0; S.sheet(20, 26, (u, v) => { const a = u * PI, f = v * TAU, r = Math.sin(a) ** 0.7, along = Math.cos(a) * 19; const pinch = along < 0 ? 1 : 1 - 0.35 * (along / 19); return P(s - 3 - along, (w + 6) * r * Math.cos(f) * pinch, 21.5 + 9 * r * Math.sin(f) * pinch + (along > 0 ? -along * 0.16 : 0)); }, K.bone, { color: bone, su: 6, sv: 5 });
    for (let i = -5; i <= 5; i++) { const edge = Math.abs(i) === 5; S.cone(edge ? 1.6 : 1, 0.03, edge ? 7 : 3.4 - Math.abs(i) * 0.1, P(s - 14 - (5 - Math.abs(i)) * 0.8, i * (w + 3) * 0.2, 15.6), K.bone, { color: 0xfffaf0, rot: [PI, 0, 0], seg: 8 }); }
    for (const k of [-1, 1]) { S.ball(3.7, P(s - 9, k * (w + 1.5), 24.5), K.plain, { color: 0x0d0610 }); S.ball(1.7, P(s - 12, k * (w + 2.2), 24.6), K.lamp, { color: 0xff7a14, glow: 1.1 }); S.tube(Array.from({ length: 12 }, (_, i) => P(s + 6 + i * 1.1, k * (w * 0.6 + i * 0.9), 28 + 9 * Math.sin(i * 0.17))), (t) => 2 * (1 - t) + 0.1, K.bone, { color: 0xc9a77a, seg: 8, per: 3 }); S.tube([P(s + 8, k * (w + 3.4), 9), P(s - 2, k * (w + 3.6), 2.4), P(s - 16, k * (w + 3), 1.4), P(s - 21, k * (w + 2.6), 3.6)], (t) => 1.7 - t * 0.8, K.bone, { color: bone, seg: 8, per: 4 }); }
  },
  tube: (b, q) => cavern(b, q, K.crust, { color: 0x4a2432, sv: 5, su: 5, glow: 0.14 }, { spike: K.crust }),
  cave: (b, q) => cavern(b, q, K.ice, { sv: 5, su: 5, glow: 0.42 }, { spike: K.ice, H: 15 }),
  /** Both sides of the street bend over until their roofs kiss. */
  bend(b, q) {
    const { rng, W, P, posts, S } = b;
    posts.slice(0, -1).forEach((s0, i) => { const s = s0 + 11, w = W(s), up = rng.range(12, 20), wide = rng.range(6, 7.6), wall = [0xffb45a, 0xff6f91, 0x5a7dff, 0x37c7a8, 0xffd76a][rng.int(0, 4)];
      for (const k of [-1, 1]) { const R = w + 8.5, deep = 5, line = (t) => (t < 0.45 ? [w + 10, lerp(-7, up, t / 0.45), 0] : (() => { const a = ((t - 0.45) / 0.55) * PI * 0.5; return [w + 10 - R * (1 - Math.cos(a)), up + R * Math.sin(a), a]; })()), L = up + 7 + R * 1.57;
        const corner = (t, x, y) => { const [d, h, a] = line(t); return P(s + x * wide, k * (d + y * deep * Math.cos(a)), h + y * deep * Math.sin(a)); };       // y -1 is the side facing the road
        for (const [x0, y0, x1, y1, n] of [[-1, -1, 1, -1, 7], [1, -1, 1, 1, 5], [1, 1, -1, 1, 7], [-1, 1, -1, -1, 5]]) S.sheet(18, 1, (u, v) => corner(u, lerp(x0, x1, v), lerp(y0, y1, v)), K.windows, { su: Math.round(L / 3.2), sv: n, color: wall, glow: 0.12 });
        S.sheet(1, 1, (u, v) => corner(1, lerp(-1, 1, u), lerp(-1, 1, v)), K.bands, { su: 3, sv: 3, glow: 0.3 }); } });
  },
  /** A square tunnel that slowly turns around you while the floor stays put. */
  vertigo(b, q) {
    const { S, W, P, len } = b, tw = 0.017 * q.side, n = 48, wall = (th, s) => { const f = th - (s - q.s0) * tw, r = (W(s) + 3) / (Math.abs(Math.cos(f)) ** 7 + Math.abs(Math.sin(f)) ** 7) ** (1 / 7); return [Math.cos(th) * r, 6 + Math.sin(th) * r]; };
    for (let j = 0; j < 8; j++) S.sheet(Math.ceil(len / 4), n / 8, (u, v) => { const s = lerp(q.s0, q.s1, u); return P(s, ...wall(((j + v) / 8) * TAU + (s - q.s0) * tw, s)); }, j % 2 ? K.checker : K.bands, { su: j % 2 ? len / 24 : len / 34, sv: 2, u0: j * 0.5 + 0.2, glow: 0.42, color: 0xfff3d1 });
    for (const s of [q.s0, q.s1]) S.tube(Array.from({ length: 60 }, (_, i) => P(s, ...wall((i / 60) * TAU, s))), 1.1, K.neon, { closed: true, per: 200, glow: 0.9 });
  },
  /** Stained-glass vaults on ribs of ice, with spires at both doors. */
  nave(b, q) {
    const { S, W, P, posts, rib, vault, rng } = b, high = rng.range(21, 26), prof = (a, s) => { const R = W(s) + 2.6, x = Math.cos(a); return [R * Math.sign(x) * Math.min(1, Math.abs(x) * 1.22), Math.abs(x) > 0.82 ? 8 * (1 - (Math.abs(x) - 0.82) / 0.18) : 8 + (high - 8) * (1 - (Math.abs(x) / 0.82) ** 1.75) ** 0.8]; };
    vault(q.s0, q.s1, 0, PI, prof, K.glass, { nv: 26, su: b.len * 0.17, sv: 12, glow: 0.62 });
    posts.forEach((s, i) => { rib(s, (a, z) => { const [d, h] = prof(a, z); return [d * 0.99, h * 0.985]; }, 0.62, K.ice, { seg: 7, per: 3, glow: 0.5 }); for (const k of [-1, 1]) { const w = W(s); S.tube([P(s, k * (w + 12), -7), P(s, k * (w + 11), 7), P(s, k * (w + 7), 13), P(s, k * (w + 2.4), 15)], 0.8, K.ice, { seg: 6, per: 3, glow: 0.3 }).cone(1.6, 0.05, 9, P(s, k * (w + 11), 7), K.ice, { seg: 6, su: 2, sv: 3, glow: 0.35 }); } });
    for (const s of [q.s0, q.s1]) for (const k of [-1, 1]) { const w = W(s) + 7; S.cone(3.4, 3, 34, P(s, k * w, -7), K.glass, { seg: 8, su: 8, sv: 9, glow: 0.45 }).cone(4, 0.05, 21, P(s, k * w, 27), K.ice, { seg: 8, su: 4, sv: 4, glow: 0.45 }); for (let i = 0; i < 4; i++) S.cone(0.9, 0.03, 7, P(s + Math.sin(i * PI / 2) * 3, k * w + Math.cos(i * PI / 2) * 3, 26), K.ice, { seg: 5, glow: 0.5 }); }
  },
  /** A steel bridge bolted together overnight: girders in a zigzag down both sides, a portal every 22 m. */
  bridge(b, q) {
    const { S, W, P, posts, steps, len } = b, steel = { color: 0x7d9440, glow: 0.15, seg: 4 }, out = (s) => W(s) + 3;
    for (const k of [-1, 1]) { for (const h of [1.6, 11.5]) S.tube(Array.from({ length: steps + 1 }, (_, i) => { const s = lerp(q.s0, q.s1, i / steps); return P(s, k * out(s), h); }), 0.55, K.plain, steel); const n = Math.round(len / 5.5), at = (i) => { const s = lerp(q.s0, q.s1, i / n); return P(s, k * out(s), i % 2 ? 11.5 : 1.6); }; for (let i = 0; i < n; i++) S.tube([at(i), at(i + 1)], 0.34, K.plain, { ...steel, color: i % 2 ? 0x6b8f3c : 0x8aa348 }); }
    posts.forEach((s, i) => { const w = out(s); for (const k of [-1, 1]) S.tube([P(s, k * w, -7), P(s, k * w, 15)], 0.75, K.plain, { ...steel, color: 0x5f7a34 }).tube([P(s, k * w, 11), P(s, k * (w - 5), 15)], 0.4, K.plain, steel); S.tube([P(s, -w, 15), P(s, w, 15)], 0.75, K.plain, { ...steel, color: 0x5f7a34 }); if (i % 2 === 0) for (const k of [-1, 0, 1]) S.ball(0.9, P(s, k * w * 0.6, 14), K.lamp, { color: 0xffb52e, glow: 0.7, seg: 8, rows: 6 }); });
  },
  /** One street of a small town, with its fronts still standing and its backs gone. Bunting regardless. */
  village(b, q) {
    const { S, rng, W, P, posts, track } = b, paint = [0xe8a878, 0xd9b98a, 0xc9d0a0, 0xe6c3b0, 0xa9c4d4], turn = (s) => track_(P, s, 1);
    for (const k of [-1, 1]) for (let s = q.s0 + 6; s < q.s1 - 4;) { const w = rng.range(9, 15), m = s + w / 2, h = rng.range(9, 17), d = k * (Math.max(W(m), W(s), W(s + w)) + 5.4 + (w * w / 8) * Math.abs(track.sample(m).kappa) * 1.3); ruinWall(S, rng, w, h + 5, P(m, d, -5), turn(m), { color: rng.pick(paint), floors: Math.round((h + 5) / 4.4) }); if (rng.chance(0.6)) ruinWall(S, rng, 7, h * 0.7 + 5, P(m + w * 0.45, d + k * 4.6, -5), turn(m) + PI / 2, { color: rng.pick(paint), floors: 3 }); s += w + rng.range(0.5, 5); }
    posts.forEach((s, i) => { const w = W(s) + 5, sag = (u) => 13.5 - 3.4 * Math.sin(u * PI); S.tube(Array.from({ length: 13 }, (_, j) => P(s, lerp(-w, w, j / 12), sag(j / 12))), 0.09, K.plain, { color: 0x1a141c, seg: 4 }); for (let j = 1; j < 14; j++) { const u = j / 14, d = lerp(-w, w, u), p = P(s, d, sag(u)); S.put(new THREE.ConeGeometry(0.55, 1.4, 3), K.plain, { at: [p[0], p[1] - 0.7, p[2]], rot: [PI, turn(s) + PI / 2, 0], scale: [1, 1, 0.2], color: [0xe2402b, 0xfff0cf, 0xff7fae, 0x4f8fc4][(i + j) % 4], glow: 0.35 }); } });
  },
  /** You are on stage. Three tiers of flamingos have paid to watch. */
  opera(b, q) {
    const { S, W, P, posts, len, group, rng } = b, red = 0xb00d22, nu = Math.ceil(len / 4), crowd = [];
    for (const k of [-1, 1]) for (let t = 0; t < 3; t++) { const h = 5 + t * 6.2, back = 2.6 + t * 1.6;
      S.sheet(nu, 6, (u, v) => { const s = lerp(q.s0, q.s1, u), a = v * PI, bulge = 0.8 * Math.abs(Math.sin(((s - q.s0) / GAP) * PI)); return P(s, k * (W(s) + back + 1 - 1.3 * Math.sin(a) * (1 + bulge * 0.4)), h + 1.1 - 2.6 * v); }, K.gold, { su: len * 0.35, sv: 2, glow: 0.3 });
      S.sheet(nu, 1, (u, v) => { const s = lerp(q.s0, q.s1, u); return P(s, k * (W(s) + back + 1 + v * 5), h); }, K.velvet, { su: len * 0.2, sv: 1, color: red }); S.sheet(nu, 3, (u, v) => { const s = lerp(q.s0, q.s1, u); return P(s, k * (W(s) + back + 6), h - 5 + v * 7.6); }, K.velvet, { su: len * 0.16, sv: 2, color: red, glow: 0.26 });
      for (let s = q.s0 + 3; s < q.s1 - 2; s += 4.2) crowd.push([P(s + rng.range(-0.8, 0.8), k * (W(s) + back + 2.6), h), track_(P, s, k)]); }
    for (const s of [q.s0, q.s1]) { const w = W(s) + 3, top = 23;
      for (const k of [-1, 1]) { S.tube([P(s, k * (w + 1), -7), P(s, k * (w + 1), top)], 1.6, K.gold, { seg: 10, per: 2, sv: 4, glow: 0.3 }); S.sheet(8, 12, (u, v) => { const pull = smoothstep(0, 0.72, v), d = lerp(w, lerp(w * 0.10, w - 2.4, pull), u); return P(s + 1.6 + 0.8 * Math.sin(u * 22), k * d, lerp(top - 1, v < 0.55 ? 0 : -1, v) + (d < w - 5 ? Math.max(0, 11 - lerp(top, 0, v)) : 0)); }, K.velvet, { su: 7, sv: 3, color: red, glow: 0.3 }); }
      S.tube(Array.from({ length: 21 }, (_, i) => P(s, lerp(-w - 2, w + 2, i / 20), top + 3.5 * Math.sin((i / 20) * PI))), 1.7, K.gold, { seg: 10, per: 2, sv: 4, glow: 0.35 }); S.ball(3, P(s, 0, top + 5.4), K.gold, { su: 6, sv: 4, glow: 0.45 }); for (let j = 0; j < 5; j++) S.sheet(8, 3, (u, v) => { const x = lerp(-w, w, (j + u) / 5); return P(s - 0.8, x, top + 1.5 - v * (1.4 + 3.4 * Math.sin(u * PI))); }, K.velvet, { su: 5, sv: 1, color: red, glow: 0.34 }); }
    posts.slice(1, -1).filter((_, i) => i % 2 === 0).forEach((s) => { for (const [r, h, n] of [[5.4, 19.5, 16], [3.2, 21.2, 10]]) { S.ring(r, 0.22, P(s, 0, h), K.gold, { rot: [PI / 2, 0, 0], su: 12, glow: 0.4 }); for (let i = 0; i < n; i++) { const a = (i / n) * TAU, p = P(s, 0, h); S.ball(0.42, [p[0] + Math.cos(a) * r, p[1] + 0.6, p[2] + Math.sin(a) * r], K.lamp, { color: 0xffd98a, glow: 1.1, seg: 7, rows: 5 }); } } S.tube([P(s, 0, 21), P(s, 0, 40)], 0.16, K.gold, { seg: 5 }); });
    const F = new Sculpt(); F.ball(0.62, [0, 1.25, 0], K.bob, { scale: [0.9, 0.85, 1.25], at: [0, 1.25, 0], su: 0, u0: 0.18, seg: 9, rows: 7, glow: 0.25 }).tube([[0, 1.5, 0.5], [0, 2.2, 0.95], [0, 2.8, 0.5], [0, 3.25, 0.62]], 0.16, K.bob, { seg: 6, per: 1e6, u0: 0.18, glow: 0.25 }).ball(0.3, [0, 3.3, 0.68], K.bob, { su: 0, u0: 0.18, seg: 8, rows: 6, glow: 0.25 }).cone(0.16, 0.02, 0.5, [0, 3.25, 0.9], K.plain, { rot: [2.1, 0, 0], color: 0x1c1a22, seg: 6 });
    const im = F.instanced(b.mat, crowd.length); crowd.forEach(([p, turn], i) => setAt(im, i, p, turn + rng.range(-0.3, 0.3), rng.range(0.85, 1.15))); im.frustumCulled = true; im.computeBoundingSphere(); group.add(im);
  },
  /** Pairs of columns carrying arches of flame. */
  gauntlet(b, q) {
    const { S, W, P, posts, group, rng } = b, big = [], small = [];
    posts.forEach((s, i) => { const w = W(s) + 3.4, top = 12 + (i % 2) * 3; for (const k of [-1, 1]) { S.lathe([[2.4, 0], [2.4, 1], [1.5, 2], [1.3, 10], [1.3, top + 5], [2.2, top + 6], [2.6, top + 7.4]], P(s, k * w, -7), K.bone, { color: 0x9a7f78, seg: 14, su: 8, sv: 6 }); big.push([P(s, k * w, top), rng.range(0.9, 1.2)]); }
      const pts = Array.from({ length: 19 }, (_, j) => { const a = (j / 18) * PI; return P(s, Math.cos(a) * w, top + 1 + Math.sin(a) * 7); }); S.tube(pts, 0.55, K.crust, { color: 0x3a1a1c, seg: 8, per: 3, sv: 2 }); for (let j = 2; j < 17; j += 2) small.push([pts[j], rng.range(0.8, 1.25)]); });
    for (const k of [-1, 1]) S.tube(Array.from({ length: b.steps + 1 }, (_, i) => { const s = lerp(q.s0, q.s1, i / b.steps); return P(s, k * (W(s) + 3.4), 0.4); }), 0.9, K.lava, { seg: 6, per: 4, glow: 0.8 });
    flames(group, big, 2.5, 8); flames(group, small, 1.15, 4.6);
  },
};
const track_ = (P, s, k) => { const a = P(s, k * 10, 0), c = P(s, 0, 0); return Math.atan2(c[0] - a[0], c[2] - a[2]); };

export function buildPassage(track, q, mat) { const b = build(track, q); b.mat = mat; (PASSAGES[q.kind] ?? STYLE_PASSAGES[q.kind] ?? LAND_PASSAGES[q.kind] ?? FRESH_PASSAGES[q.kind])(b, q); b.group.add(b.S.mesh(mat)); return b.group; }
