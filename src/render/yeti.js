// The abominable flamingo of the frozen world, drawn: a shaggy white giant with ice horns behind the walls of a castle of ice. src/track/yeti.js holds the rules: when he wakes, whom he aims at, where every ball comes down.
// His arms, the balls and the rings on the road are all worked out from the same list of throws, so what you see is what hits you. Colours drift, nothing flashes, nothing covers the camera.
import * as THREE from 'three';
import { TAU, clamp, lerp, mod, smoothstep } from '../core/math.js';
import { yule } from '../core/season.js';
import { YETI, ballAt, seatOf } from '../track/yeti.js';
import { GLSL, TRIP } from './psychedelia.js';
import { K, Sculpt, setAt } from './wonders/kit.js';
import * as TSL from './tsl/index.js';

const PI = Math.PI, HIDE = [0, -300, 0], SIZE = 1.7;                             // he is modelled 100 tall
const FUR = [0xf6faff, 0xe2edff, 0xc6dbfa, 0xabc8f2], PINK = 0xff7fb8, HOT = 0xf0459a, DARK = 0x1a1626;

/** Clouds of powder: soft round puffs that thin out before they reach the camera. */
function powder(n) {
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.instanceCount = n;
  const at = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4).setUsage(THREE.DynamicDrawUsage), how = new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2).setUsage(THREE.DynamicDrawUsage); g.setAttribute('aAt', at); g.setAttribute('aHow', how);
  const mat = TSL.usable() ? TSL.powder() : new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { ...TRIP },
    vertexShader: 'attribute vec4 aAt; attribute vec2 aHow; varying vec2 vP; varying float vA,vR; void main(){ vP=position.xy; vR=aHow.y; vec4 q=modelViewMatrix*vec4(aAt.xyz,1.); vA=aHow.x*smoothstep(9.,24.,-q.z-aAt.w*.4); q.xy+=position.xy*aAt.w; gl_Position=projectionMatrix*q; }',
    fragmentShader: `${GLSL} varying vec2 vP; varying float vA,vR; void main(){ float r=length(vP); if(r>1.||vA<.01) discard; float n=fbm(vP*1.6+vR*17.+vec2(0.,uTime*.12)), a=smoothstep(1.,.25,r+.75*(n-.5))*vA; float top=smoothstep(-.8,.7,vP.y+.6*(n-.5)); vec3 c=mix(vec3(.55,.70,.98),vec3(1.),top); c=mix(c,ink(.55+vR*.1),.08); if(uStyle==1) c=mix(vec3(.05,.10,.22),vec3(.55,.85,1.),top*n*1.5); if(uStyle==3) c=vec3(mix(.55,1.,top)); gl_FragColor=vec4(c,a); }`,
  }); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.renderOrder = 3; return { m, at, how, n };
}


const Y = new THREE.Vector3(0, 1, 0), Q = new THREE.Quaternion(), V = (p) => new THREE.Vector3(...p);
/** One lock of fur at p, pointing along n. */
function lock(S, p, n, long, wide, color) { const g = new THREE.ConeGeometry(wide, long, 5, 1, true).translate(0, long * 0.42, 0).scale(1, 1, 0.55); g.applyQuaternion(Q.setFromUnitVectors(Y, V(n).normalize())); S.put(g, K.lamp, { at: p, color, glow: 0.3 }); }
/** Fur all over a rounded shape. at(u, v) gives a point of it, u around and v from top to bottom; c is its middle. */
function shag(S, rng, rows, round, at, c, long, wide, hang = 1.3) { for (let j = 0; j < rows; j++) for (let i = 0; i < round; i++) { const p = at((i + (j % 2) * 0.5 + rng.range(-0.2, 0.2)) / round, (j + 0.6 + rng.range(-0.15, 0.15)) / rows); if (!p) continue; const o = [p[0] - c[0], (p[1] - c[1]) * 0.6, p[2] - c[2]], l = Math.hypot(...o) || 1; lock(S, p, [o[0] / l, o[1] / l - hang, o[2] / l], long * rng.range(0.8, 1.25), wide * rng.range(0.85, 1.2), FUR[Math.min(3, Math.floor(rng.next() * 2.2 + (j / rows) * 1.7))]); } }
const egg = (c, r, u, v) => { const a = u * TAU, b = v * PI; return [c[0] + r[0] * Math.sin(b) * Math.sin(a), c[1] + r[1] * Math.cos(b), c[2] + r[2] * Math.sin(b) * Math.cos(a)]; };

/** The giant himself, in parts that hang from each other. Faces +z. */
function giant(m) {
  const { rng } = m, root = new THREE.Group(), part = (S, at, to = root) => { const g = new THREE.Group(); g.position.set(...at); g.rotation.order = 'YXZ'; const o = S.mesh(m.mat); o.frustumCulled = false; g.add(o); to.add(g); return g; };
  // the trunk: a barrel of fur, a pink belly, shaggy thighs on pink legs
  const B = new Sculpt(), body = [[0, 42, 0], [20, 24, 16]];
  B.sheet(28, 18, (u, v) => egg(...body, u, v), K.lamp, { color: 0xb9d0f2, glow: 0.25 }); shag(B, rng, 13, 26, (u, v) => (v > 0.94 || (Math.abs(mod(u + 0.5, 1) - 0.5) < 0.115 && v > 0.36 && v < 0.8) ? null : egg(...body, u, v)), body[0], 8, 2.5);
  B.sheet(14, 14, (u, v) => { const [x, y, z] = egg(body[0], [20.4, 24.4, 17], lerp(-0.12, 0.12, u), lerp(0.36, 0.82, v)); return [x, y, z + 0.6 * Math.sin(u * PI) * Math.sin(v * PI)]; }, K.lamp, { color: 0xffb3d6, glow: 0.35 });
  for (const x of [-1, 1]) { B.tube([[x * 10, 26, 1], [x * 12, 14, 3], [x * 12, 1, 1]], (t) => 6.6 - 3 * t, K.lamp, { color: PINK, seg: 10, glow: 0.3 }); shag(B, rng, 4, 10, (u, v) => [x * 11 + 8 * Math.sin(u * TAU) * (1 - v * 0.3), 25 - v * 13, 2 + 8 * Math.cos(u * TAU) * (1 - v * 0.3)], [x * 11, 22, 2], 7, 2.4); }
  shag(B, rng, 3, 22, (u, v) => { const a = u * TAU, r = 11 + v * 9; return [r * 1.05 * Math.sin(a), 66 - v * 8, 1 + r * 0.8 * Math.cos(a)]; }, [0, 60, 0], 10, 3, 0.7); const trunk = part(B, [0, 0, 0]);

  // the neck: one thick S, with a mane down its back
  const N = new Sculpt(), way = Array.from({ length: 22 }, (_, i) => { const t = i / 21; return [0, 30 * t, 11 * Math.sin(t * PI * 1.15) - 3 * t]; }), thick = (t) => 8.2 - 3 * t; N.tube(way, thick, K.lamp, { color: 0xc4d8f6, seg: 14, glow: 0.25 });
  shag(N, rng, 9, 13, (u, v) => { const t = 1 - v, c = way[Math.min(21, Math.round(t * 21))], a = u * TAU, r = thick(t); return Math.cos(a) > 0.72 ? null : [c[0] + r * Math.sin(a), c[1], c[2] + r * Math.cos(a)]; }, [0, 15, 4], 7, 2.1); N.sheet(6, 16, (u, v) => { const c = way[Math.round(v * 21)], a = lerp(-0.7, 0.7, u), r = thick(v) + 0.5; return [c[0] + r * Math.sin(a), c[1], c[2] + r * Math.cos(a)]; }, K.lamp, { color: 0xff9cc9, glow: 0.35 }); const neck = part(N, [0, 60, 3], trunk);

  // the head: angry brow, burning eyes, horns of ice and a beak that opens
  const H = new Sculpt(); H.ball(9, [0, 3, 1], K.lamp, { color: PINK, glow: 0.35, scale: [1, 0.95, 1.12], at: [0, 3, 1] }); shag(H, rng, 4, 16, (u, v) => { const p = egg([0, 3, 0], [9.4, 9, 9.8], u, 0.05 + v * 0.62); return p[2] > 3.4 && p[1] < 9 ? null : p; }, [0, 1, 1], 6.4, 2);
  for (const x of [-1, 1]) {
    H.ball(3, [x * 5, 5, 8], K.lamp, { color: 0xffe23d, glow: 0.95, scale: [1, 0.9, 0.7], at: [x * 5, 5, 8] }).ball(1.25, [x * 4.6, 4.8, 10], K.lamp, { color: 0xc4102e, glow: 0.5 }).put(new THREE.BoxGeometry(7.4, 2.6, 3.4), K.lamp, { at: [x * 4.9, 8, 9.4], rot: [0.25, x * -0.15, x * 0.42], color: 0x8fb2e8, glow: 0.15 });
    for (let i = 0; i < 3; i++) lock(H, [x * (3.4 + i * 2.2), 8.6 + i * 0.9, 10], [x * 0.7, 0.8, 0.5], 4.6, 1.1, FUR[2]); H.tube([[x * 6, 9, -1], [x * 12, 12, -2], [x * 16, 18, 0], [x * 15.5, 25, 4]], (t) => 2.7 * (1 - t) ** 0.8 + 0.12, K.ice, { seg: 9, per: 6, glow: 0.5 });
  }
  H.sheet(18, 14, (u, v) => { const a = u * TAU, t = v, r = 5.4 * (1 - t) ** 0.6 + 0.15; return [r * 1.05 * Math.cos(a), 1.6 - 9.5 * t ** 2.6 + Math.max(-0.6, Math.sin(a)) * r * 0.75 + 1.4 * Math.sin(t * PI), 8 + 17 * t - 3.5 * t ** 4]; }, K.lamp, { color: 0xffd2e6, glow: 0.3 }).sheet(18, 7, (u, v) => { const a = u * TAU, t = lerp(0.66, 1, v), r = 5.4 * (1 - t) ** 0.6 + 0.3; return [r * 1.05 * Math.cos(a), 1.6 - 9.5 * t ** 2.6 + Math.max(-0.6, Math.sin(a)) * r * 0.75 + 1.4 * Math.sin(t * PI), 8.1 + 17 * t - 3.5 * t ** 4]; }, K.lamp, { color: DARK });
  for (const x of [-1, 1]) for (let i = 0; i < 4; i++) H.put(new THREE.ConeGeometry(0.75, 2.6, 5).rotateX(PI), K.bone, { at: [x * (4.4 - i * 0.55), -1.8 - i * 0.4, 11.5 + i * 2.6], color: 0xffffff, glow: 0.3 });   // teeth like icicles
  if (yule()) { const c = [[0, 10, -1], [0, 17, -2], [-3, 23, -4], [-9, 25, -7], [-14, 21, -9]]; H.tube(c, (t) => 7.6 * (1 - t) ** 0.8 + 0.7, K.lamp, { color: 0xd8182c, seg: 16, glow: 0.3 }).ring(7.8, 2, [0, 10.6, -1], K.lamp, { color: 0xffffff, glow: 0.45, rot: [PI / 2, 0, 0], rows: 28 }).ball(3.1, c.at(-1), K.lamp, { color: 0xffffff, glow: 0.45 }); }
  const head = part(H, [0, 32, 1.5], neck), J = new Sculpt(); J.sheet(16, 10, (u, v) => { const a = u * TAU, r = 4.2 * (1 - v) ** 0.55 + 0.1; return [r * Math.cos(a), -1.2 + Math.min(0.3, Math.sin(a)) * r * 0.8 - 2.6 * v * v, 14 * v]; }, K.lamp, { color: 0xffa9d0, glow: 0.3 }).sheet(6, 8, (u, v) => { const x = (u - 0.5) * 5.4 * (1 - v) ** 0.5; return [x, -0.8 - 2.4 * v * v, 12.5 * v]; }, K.lamp, { color: HOT, glow: 0.5 }); const jaw = part(J, [0, -2.4, 7.6], head);

  // two wings that he uses as arms: feathers along the back of them, three fat feathers for fingers
  const arms = [-1, 1].map((x) => {
    const A = new Sculpt(); A.tube([[0, 2, 0], [x * 2, -10, 0], [0, -22, 0]], (t) => 6.6 - 2 * t, K.lamp, { color: 0xc4d8f6, seg: 10, glow: 0.25 }); shag(A, rng, 6, 10, (u, v) => [x * 1.4 * Math.sin(v * PI) + (7 - 2 * v) * Math.sin(u * TAU), 4 - v * 24, (7 - 2 * v) * Math.cos(u * TAU)], [0, -8, 0], 7.4, 2.3); const upper = part(A, [x * 19, 59, 1], trunk);
    const F = new Sculpt(); F.tube([[0, 1, 0], [0, -10, 0], [0, -20, 0]], (t) => 4.8 - 1.2 * t, K.lamp, { color: PINK, seg: 10, glow: 0.3 }); shag(F, rng, 5, 9, (u, v) => [(5.2 - v) * Math.sin(u * TAU), 1 - v * 16, (5.2 - v) * Math.cos(u * TAU)], [0, -6, 0], 7, 2); for (let i = 0; i < 7; i++) lock(F, [0, -1 - i * 2.7, -4], [x * 0.35, -0.8, -1.1], 15 - i * 0.8, 2.1, [PINK, 0xff9cc9, HOT][i % 3]);
    F.ball(5, [0, -22, 0], K.lamp, { color: PINK, glow: 0.3 }); for (let i = -1; i <= 1; i++) F.tube([[i * 3.2, -24, 1], [i * 5.4, -29, 3.4], [i * 5, -33, 7.6]], (t) => 2.3 - 1.1 * t, K.lamp, { color: i ? HOT : PINK, seg: 8, glow: 0.3 }); F.tube([[x * -4, -21, 2], [x * -8, -24, 5], [x * -8, -28, 8]], (t) => 2.2 - t, K.lamp, { color: HOT, seg: 8, glow: 0.3 });
    const fore = part(F, [0, -21, 0], upper), palm = new THREE.Object3D(); palm.position.set(0, -31, 8); fore.add(palm); return { x, upper, fore, palm };
  });
  return { root, trunk, neck, head, jaw, arms };
}

/** What stands around him: a castle of ice, its front broken low so that he can look out. */
function castle(S, low) {
  const R = 31, wall = (a) => 13 + 4 * Math.abs(Math.sin(a * 2.5)), top = (u) => { const k = Math.floor(u * 40); return wall(u * PI) + (k % 2 ? 3.4 : 0); }; const at = (u, r) => { const a = lerp(-0.62, 0.62, u) * PI; return [Math.sin(a) * r, 0, Math.cos(a) * r]; };
  for (const r of [R, R - 3.4]) S.sheet(80, 6, (u, v) => { const p = at(u, r + (1 - v) * 2.5); p[1] = lerp(low, top(Math.min(0.999, u)), v); return p; }, K.ice, { su: 26, sv: 9, color: 0xd8ecff, glow: 0.35 }); S.sheet(80, 1, (u, v) => { const p = at(u, R - 3.4 * v); p[1] = top(Math.min(0.999, u)); return p; }, K.plain, { color: 0xffffff, glow: 0.4 });
  for (const u of [0.02, 0.29, 0.71, 0.98]) { const p = at(u, R), h = u > 0.2 && u < 0.8 ? 26 : 40; S.cone(7, 5.2, h - low, [p[0], low, p[2]], K.ice, { seg: 12, su: 9, sv: 14, color: 0xc4e0ff, glow: 0.35 }).cone(6.6, 6.6, 4, [p[0], h, p[2]], K.plain, { seg: 12, color: 0xffffff, glow: 0.35 }).cone(6.8, 0.1, 17, [p[0], h + 4, p[2]], K.plain, { seg: 12, color: HOT, glow: 0.35 }); for (let i = 0; i < 3; i++) { const q = at(u, R + 5.2); S.put(new THREE.CapsuleGeometry(1, 2.6, 4, 8), K.lamp, { at: [q[0], h - 7 - i * 11, q[2]], color: 0xffc95e, glow: 0.9 }); } }
  const g = at(0.5, R + 2.6); S.sheet(14, 8, (u, v) => { const a = u * PI; return [Math.cos(a) * 7 * v, Math.max(low, Math.sin(a) * 9 * v + 4 * v * Math.sin(a)), g[2] + 0.5]; }, K.plain, { color: DARK }); for (let i = -2; i <= 2; i++) S.cone(0.4, 0.4, 12 - Math.abs(i) * 2, [i * 2.4, 0, g[2] + 1], K.ice, { seg: 6, glow: 0.4 });
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, r = 33 + (i * 7) % 5, h = 9 + (i * 5) % 9; S.cone(3.4, 0.1, h - low * 0.5, [Math.sin(a) * r, low * 0.5, Math.cos(a) * r], K.ice, { seg: 5, su: 2, sv: 3, glow: 0.45, rot: [Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25], at: [Math.sin(a) * r, low * 0.5, Math.cos(a) * r] }); }
  S.sheet(44, 7, (u, v) => { const a = u * TAU, r = lerp(26, 37, v) + 1.5 * Math.sin(a * 5) * v; return [Math.sin(a) * r, lerp(7, low, v ** 1.5), Math.cos(a) * r]; }, K.plain, { color: 0xe8f2ff, glow: 0.35 });
}

const ease = (t) => t * t * (3 - 2 * t);
/** How an arm hangs, t seconds from letting go: [shoulder, elbow]. Negative turns lift it forwards and up. */
function swing(t) { if (t < -YETI.wind - 0.1 || t > 0.5) return null; if (t < -0.16) { const u = ease(clamp((t + YETI.wind + 0.1) / (YETI.wind - 0.06), 0, 1)); return [lerp(-0.5, -3.7, u), lerp(-0.9, -1.25, u)]; } if (t < 0.12) { const u = (t + 0.16) / 0.28; return [lerp(-3.7, -1.5, u), lerp(-1.25, -0.15, u)]; } const u = ease(clamp((t - 0.12) / 0.38, 0, 1)); return [lerp(-1.5, -0.5, u), lerp(-0.15, -0.9, u)]; }

export function yeti(m, q) {
  const e0 = seatOf(m.track, q), len = q.s1 - q.s0, index = m.track.moments.indexOf(q), base = Math.max(0, e0.y - 9), mid = m.track.sample((q.s0 + q.s1) / 2), C = new Sculpt(), G = giant(m), root = G.root, near = (e) => Math.abs(m.gap(e, q.s0 + len / 2)) < len / 2 + 150;
  root.position.set(e0.x, base, e0.z); root.rotation.y = Math.atan2(mid.x - e0.x, mid.z - e0.z); root.scale.setScalar(SIZE); castle(C, -(base + 6) / SIZE); const walls = C.mesh(m.mat); walls.frustumCulled = false; root.add(walls); m.group.add(root);
  const pose = (arm, [a, b], out = 0.12) => { arm.upper.rotation.set(a, 0, arm.x * out); arm.fore.rotation.x = b; }, palm = new THREE.Vector3();
  const from = G.arms.map((a) => { pose(a, swing(0)); root.updateMatrixWorld(true); return a.palm.getWorldPosition(new THREE.Vector3()); });   // where a ball leaves his hand

  const n = 14, B = new Sculpt(); B.put(new THREE.IcosahedronGeometry(1, 3), K.plain, { color: 0xf4f9ff, glow: 0.42 }); for (let i = 0; i < 26; i++) { const y = 1 - (2 * (i + 0.5)) / 26, a = i * 2.4, r = Math.sqrt(1 - y * y); B.ball(0.3, [Math.cos(a) * r * 0.86, y * 0.86, Math.sin(a) * r * 0.86], K.plain, { seg: 7, rows: 5, color: i % 3 ? 0xd6e6ff : 0xb5d0fa, glow: 0.35 }); }
  const add = (o, order) => { o.frustumCulled = false; if (order) o.renderOrder = order; m.group.add(o); return o; }, balls = add(B.instanced(m.near, n)); balls.castShadow = true;
  // on the road: a ring as wide as the blow, one that closes in on it, and arrows ahead of a ball that rolls
  const ring = (r0, r1, color) => { const S = new Sculpt(); S.put(new THREE.RingGeometry(r0, r1, 56, 1).rotateX(-PI / 2), K.lamp, { color, glow: 0.95 }); return add(S.instanced(m.near, n)); }, rim = ring(0.87, 1, 0xff1f4d), shut = ring(0.93, 1, 0xffffff);
  const spot = add(new THREE.InstancedMesh(new THREE.CircleGeometry(1, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x7a1030, transparent: true, opacity: 0.42, depthWrite: false }), n), 1);
  const V3 = new Sculpt(); for (const x of [-1, 1]) V3.put(new THREE.PlaneGeometry(4.4, 1.3).rotateX(-PI / 2), K.lamp, { at: [x * 1.75, 0, 0], rot: [0, x * 0.62, 0], color: 0xff1f4d, glow: 0.95 }); const arrows = add(V3.instanced(m.near, n * 3));
  const heaps = add(new Sculpt().put(new THREE.SphereGeometry(1, 20, 8, 0, TAU, 0, PI / 2).scale(1, 0.3, 1), K.plain, { color: 0xeaf3ff, glow: 0.4 }).instanced(m.near, n)), bits = add(new Sculpt().put(new THREE.DodecahedronGeometry(1, 0), K.plain, { color: 0xe4efff, glow: 0.35 }).instanced(m.near, n * 6)), puff = powder(n * 5); add(puff.m, 3);
  for (const o of [balls, rim, shut, spot, arrows, heaps, bits, puff.m]) o.visible = false; const T0 = 3.4, was = new Map(); let awake = 0, throwing = 0;
  /** A picture without a race: he throws by himself. */
  const alone = (time) => { const k = Math.floor(time / YETI.every), out = []; for (let i = k - 7; i <= k; i++) if (i >= 0) out.push({ n: i, t: i * YETI.every + YETI.wind + YETI.fly, s: q.s0 + 40 + mod(i * 0.382, 1) * (len - 70), d: 7 * Math.sin(i * 2.4), roll: false }); return { t: -99, balls: out.filter((b) => time - b.t < YETI.melt) }; };
  m.ticks.push((time, dt, eyes) => {
    const e = m.yetis ? m.yetis.find((o) => o.i === index) : alone(time); if (!e) return; const list = e.balls, seen = eyes.some((o) => near([o])), roar = smoothstep(0, 0.35, time - e.t) * smoothstep(T0 - 1.6, T0 - 2.4, time - e.t), busy = list.some((b) => time < b.t - YETI.fly + 0.4); awake = lerp(awake, busy || roar > 0 ? 1 : 0, Math.min(1, dt * 3)); throwing = lerp(throwing, busy ? 1 : 0, Math.min(1, dt * 4));
    // his body: breathing, a roar when he wakes, and a beat on his chest whenever nobody is in reach
    const calm = 1 - throwing, beat = calm * smoothstep(0.2, 0.9, Math.sin(time * 0.55)) * (1 - roar), breath = Math.sin(time * 1.3); let lean = 0, twist = 0;
    G.arms.forEach((a, h) => {
      let P = null; for (const b of list) if (b.n % 2 === h) P = swing(time - (b.t - YETI.fly)) ?? P; if (P) { const k = -(P[0] + 1.5) / 2.2; lean += -0.16 * k; twist += a.x * 0.22 * k; pose(a, P); return; }
      const thump = Math.max(0, Math.sin(time * 7 + h * PI)) * beat; pose(a, [lerp(-0.5 - 0.05 * breath, -1.05, beat) - 2.1 * roar, lerp(-0.9, -2.05 + 0.75 * thump, beat) + 0.6 * roar], lerp(0.2, 0.05, beat) + 0.75 * roar); a.fore.rotation.y = 0;
    });
    G.trunk.rotation.set(lean + 0.03 * breath - 0.14 * roar, twist + 0.06 * Math.sin(time * 0.5) * calm, 0.02 * Math.sin(time * 0.9)); G.neck.rotation.set(0.1 - lean * 0.8 - 0.3 * roar + 0.05 * breath, -twist * 0.7, 0); G.head.rotation.set(0.32 - lean * 0.5 - 0.35 * roar, -twist * 0.3 + 0.18 * Math.sin(time * 0.37) * calm, 0.08 * Math.sin(time * 0.6)); G.jaw.rotation.x = 0.12 + 0.55 * roar + 0.28 * throwing + 0.2 * beat * Math.abs(Math.sin(time * 3.5));
    if (roar > 0.5 && seen) m.shook = Math.max(m.shook ?? 0, 0.12); if (!seen && !list.length) { if (was.size) { was.clear(); for (const o of [balls, rim, shut, spot, arrows, heaps, bits]) o.visible = false; puff.m.visible = false; } return; }
    for (const o of [balls, rim, shut, spot, arrows, heaps, bits]) o.visible = true; puff.m.visible = true; root.updateMatrixWorld(true);
    for (let i = 0; i < n; i++) {
      const b = list[i], none = (im) => setAt(im, i, HIDE, 0, 0.001); if (!b) { [balls, rim, shut, spot, heaps].forEach(none); for (let k = 0; k < 6; k++) setAt(bits, i * 6 + k, HIDE, 0, 0.001); for (let k = 0; k < 3; k++) setAt(arrows, i * 3 + k, HIDE, 0, 0.001); for (let k = 0; k < 5; k++) puff.how.setXY(i * 5 + k, 0, 0); continue; }
      const u = time - b.t, off = b.t - YETI.fly, s = ballAt(b, time), psi = m.track.sample(b.s).psi, road = m.P(b.s, b.d, 0), h = b.n % 2, before = was.get(b.n); was.set(b.n, u);
      // the ball: grows in his hand, flies in a high arc, then bursts or rolls
      if (time < off) { G.arms[h].palm.getWorldPosition(palm); setAt(balls, i, [palm.x, palm.y, palm.z], b.n, 8.5 * smoothstep(-YETI.wind - 0.1, -0.2, time - off), time); }
      else if (u < 0) { const f = clamp(1 + u / YETI.fly, 0, 1), a = from[h], size = lerp(8.5, YETI.r, smoothstep(0, 0.8, f)); setAt(balls, i, [lerp(a.x, road[0], f), lerp(a.y, road[1] + YETI.r * 0.7, f) + 150 * f * (1 - f), lerp(a.z, road[2], f)], psi, size, -f * 14, b.n); }
      else if (b.roll) { const p = m.P(s, b.d, YETI.r * 0.86); setAt(balls, i, p, psi, YETI.r * smoothstep(q.s0 + 6, q.s0 + 26, s), -(b.s - s) / YETI.r); if (seen && Math.random() < dt * 22) m.spray([p[0], p[1] - 3, p[2]], 2, 0xffffff, 7, 5); } else none(balls);
      // the ring on the road
      const mark = u < 0 ? smoothstep(-YETI.fly - YETI.wind, -YETI.fly - YETI.wind + 0.3, u) : 0, up = [road[0], road[1] + 0.1, road[2]]; if (mark) { setAt(rim, i, up, psi, YETI.blast * mark); setAt(spot, i, [up[0], up[1] - 0.03, up[2]], psi, YETI.blast * 0.88 * mark); setAt(shut, i, [up[0], up[1] + 0.02, up[2]], psi, YETI.blast * (0.15 + 0.85 * clamp(-u / (YETI.fly + YETI.wind), 0, 1))); } else [rim, spot, shut].forEach(none);
      for (let k = 0; k < 3; k++) { const x = s - 14 - k * 9 - mod(time * 20, 9), on = b.roll && u > -YETI.fly && x > q.s0 + 2 ? smoothstep(-YETI.fly, -YETI.fly + 0.4, u) * smoothstep(41, 32, s - x) : 0; setAt(arrows, i * 3 + k, on > 0.02 ? m.P(x, b.d, 0.12) : HIDE, m.track.sample(Math.max(1, x)).psi, Math.max(0.001, on)); }
      // what is left: a heap, lumps that fly, powder
      const boom = u >= 0 && !b.roll; if (boom) setAt(heaps, i, road, psi, YETI.heap * smoothstep(0, 0.12, u) * (1 - smoothstep(YETI.melt - 1, YETI.melt, u))); else none(heaps);
      for (let k = 0; k < 6; k++) { const a = k * 1.05 + b.n, v = 8 + 3 * ((k * 7 + b.n) % 4), y = 1 + (9 + (k % 3) * 3) * u - 14 * u * u; setAt(bits, i * 6 + k, boom && y > 0 ? [road[0] + Math.sin(a) * v * u, road[1] + y, road[2] + Math.cos(a) * v * u] : HIDE, a + u * 5, 0.45 + 0.18 * (k % 4), u * 6); }
      for (let k = 0; k < 5; k++) { const a = k * 1.257 + b.n, w = 1.5 + 5 * smoothstep(0, 0.9, u); puff.at.setXYZW(i * 5 + k, road[0] + Math.sin(a) * w, road[1] + 1 + 2.2 * smoothstep(0, 1, u), road[2] + Math.cos(a) * w, 2 + 3 * smoothstep(0, 0.8, u)); puff.how.setXY(i * 5 + k, u >= 0 && u < 1.3 ? 0.62 * smoothstep(1.3, 0.3, u) : 0, k * 0.2 + b.n * 0.13); }
      if (before !== undefined && before < 0 && u >= 0 && u < 0.4) { const d = Math.min(...eyes.map((o) => Math.abs(o.s - b.s))); if (d < 200) m.spray([road[0], road[1] + 1, road[2]], 34, 0xffffff, 17, 7); if (d < 60) m.shook = Math.max(m.shook ?? 0, 0.3 * (1 - d / 60)); m.cue?.('boom', road[0], road[2]); }
      if (before !== undefined && time >= off && time - dt < off) m.cue?.('flyby', road[0], road[2]);
    }
    for (const o of [balls, rim, shut, spot, arrows, heaps, bits]) o.instanceMatrix.needsUpdate = true; puff.at.needsUpdate = puff.how.needsUpdate = true; if (was.size > 40) for (const k of was.keys()) if (!list.some((b) => b.n === k)) was.delete(k);
  });
}
