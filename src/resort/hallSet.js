// Builds the rides indoors: the fronts you walk up to, and behind each of them a hall of painted rooms. A hall is only built when somebody first gets in line for it.
import * as THREE from 'three';
import { paint } from '../party/setkit.js';
import { Bricks } from '../hangout/bricks.js';
import { makeRng } from '../core/rng.js';
import { K } from './map.js';
import { RIDE, RIDES } from './rides.js';
import { PASSAGE, TURN, roomOf, spot, targetsOf } from './halls.js';
import { Cast, figurePaint } from './figures.js';
import { buildStage, stageLight } from './theatre.js';
import { FRONTS, ROOMS } from './scenes.js';
import { helpers } from './props.js';
import { lodgers } from './caves.js';
import { KIND, stuff } from './real.js';
import { realKit } from './foliage.js';
const { sin, cos, PI, max, min, abs, hypot: hyp } = Math, HALF = { box: 0.5, roof: 0.5, wedge: 0.5, pyr: 0.5, sack: 0.5, pill: 0.5 };
/** What a piece of scenery is made of, told by its shape and colour, and its colour toned down from toy to paint. */
const HSL = {}, INKS = new Map(), tone = new THREE.Color(); export function made(shape, color, glow = 0) {
  const key = `${shape}/${color}`; let M = INKS.get(key); if (M) return M; tone.set(color).getHSL(HSL, THREE.SRGBColorSpace); const { h, s, l } = HSL, a = h * 360, brown = a > 12 && a < 48 && s > 0.12 && l < 0.62, green = a > 70 && a < 165 && s > 0.15, grey = s < 0.17, solid = ['box', 'roof', 'wedge', 'step', 'tube', 'hex', 'oct', 'taper', 'arch', 'pyr'].includes(shape); let k = KIND.plaster;
  if (['rock', 'boulder'].includes(shape)) k = KIND.rock; else if (shape === 'leaf' || (green && ['ball', 'cone', 'dome', 'cap'].includes(shape))) k = KIND.leaf; else if (a > 40 && a < 52 && s > 0.6) k = KIND.metal; else if (brown && solid) k = shape === 'roof' || shape === 'pyr' ? KIND.shingle : KIND.planks; else if (shape === 'roof') k = KIND.shingle; else if (brown) k = KIND.dirt; else if (grey && solid && l < 0.8) k = KIND.stone; else if (grey && l < 0.75) k = KIND.rock; else if (a > 175 && a < 215 && l > 0.7) k = KIND.paint;
  tone.setHSL(h, s * 0.74, l * (l > 0.6 ? 0.94 : 1), THREE.SRGBColorSpace); INKS.set(key, (M = [`#${tone.getHexString(THREE.SRGBColorSpace)}`, k])); void glow; return M;
}
/** Bricks that know what they are made of. */
export class Scenery extends Bricks { constructor(at, o) { super(at, { ...o, real: realKit() }); } put(shape, color, x, y, z, sx, sy, sz, o = {}) { if (o.glow || o.k) return super.put(shape, color, x, y, z, sx, sy, sz, o); const [c, k] = made(shape, color); if (k === KIND.leaf && shape === 'ball' && Math.min(sx, sy ?? sx, sz ?? sx) > 1.1) shape = 'crown'; return super.put(shape, c, x, y, z, sx, sy, sz, { ...o, k }); } }
/** Is a piece in the way of the cars? x, z, half sizes, turn, from y0 to y1. */
export function onTrack(T, x, z, hx, hz, ry, y0, y1, room = 1.9) { const s = sin(ry), c = cos(ry), far = hyp(hx, hz) + room; for (let k = 0; k < T.N; k += 1) { const dx = T.X[k] - x, dz = T.Z[k] - z; if (abs(dx) > far || abs(dz) > far) continue; const y = T.Y[k]; if (y1 < y - 0.45 || y0 > y + 5) continue; const a = max(0, abs(dx * c - dz * s) - hx), b = max(0, abs(dx * s + dz * c) - hz); if (hyp(a, b) < room) return true; } return false; }
/** What a room is built with. B: the bricks, C: the figures. Everything is measured from the track: u metres to the side, v metres on. */
export function roomKit(R, T, i, B, C, log) {
  const H = R.hall, rng = makeRng(`${R.id} ${i}`), room = R.id === 'smuggle' || R.id === 'tourist' ? 5 : R.id === 'subs' ? 3 : 2.1;
  const S = { L: H.long, W: H.wide, top: H.high, i, rng, side: H.wide / 2 - H.wild - 0.6, left: 0,
    put(shape, color, u, y, v, sx = 1, sy = sx, sz = sx, o = {}) { const [x, z, d] = spot(H, i, u, v), h = HALF[shape] ?? 1, ry = (o.ry ?? 0) + (d < 0 ? PI : 0), tall = shape === 'cone' || shape === 'tube' || shape === 'taper' || shape === 'hex' || shape === 'oct' ? 0.5 : h, flat = o.rx || o.rz; if (!o.over && onTrack(T, x, z, flat ? max(sx, sy) * h : sx * h, flat ? max(sz, sy) * h : sz * h, ry, y - sy * tall, y + sy * (shape === 'roof' || shape === 'dome' ? 1 : tall), room)) { S.left++; return S; } log?.(x, y, z); B.put(shape, color, x, y, z, sx, sy, sz, { ...o, ry, order: 'YXZ' }); return S; },
    act(kind, u, y, v, o = {}) { const [x, z, d] = spot(H, i, u, v), s = o.s ?? 1; if (!o.over && onTrack(T, x, z, s * 0.9 + (['fly', 'swim', 'waltz'].includes(o.move) ? (o.r ?? 2) : 0), s * 0.9 + (['march', 'roll', 'fly', 'swim', 'waltz'].includes(o.move) ? (o.r ?? 2) : 0), 0, y, y + 4 * s, room - 0.3)) { S.left++; return S; } const face = o.ry ?? (u > 0 ? -PI / 2 : PI / 2) + (o.turn ?? 0); C.add(kind, x, y, z, { ...o, ry: face + (d < 0 ? PI : 0) }); return S; },
    both(f) { f(1); f(-1); return S; }, times(n, f) { for (let k = 0; k < n; k++) f(k, n > 1 ? k / (n - 1) : 0); return S; } };
  return Object.assign(S, helpers(S));
}
/** The tower: three shafts side by side, and floors that open in front of the lift. */
function buildShaft(scene, R) {
  const group = new THREE.Group(), B = new Scenery(group, { size: 60, shade: true }), C = new Cast(), X = R.at[0] * K, Z = R.at[1] * K, F = FRONTS[R.id], floors = [...ROOMS[R.id]].sort((a, b) => a.y - b.y), top = 60;
  for (const m of [-1, 0, 1]) { const x = X + m * 16, z = Z; B.put('box', '#2a1a34', x, top / 2, z - 2.6, 13, top, 0.8); for (const s of [-1, 1]) { B.put('box', '#33203e', x + s * 6.6, top / 2, z + 6.8, 0.8, top, 19); B.put('box', '#ffb04a', x + s * 5.2, top / 2, z - 2, 0.12, top, 0.12, { glow: 1 }); } B.put('box', '#2a1a34', x, top, z + 5, 14, 0.6, 16).put('box', '#4a3040', x, -0.4, z + 5, 14, 0.8, 16);
    for (let y = 2; y < top; y += 4) B.put('box', y % 8 ? '#5a4668' : '#8a3a4a', x, y, z - 2.1, 9, 0.3, 0.3);
    floors.forEach((r, i) => { const next = floors[i + 1]?.y ?? top, a = r.y + 7.6; B.put('box', r.lo, x, r.y + 3.8, z + 15.4, 12.6, 7.6, 0.4, { glow: 1 }).put('box', r.hi, x, a, z + 9.6, 12.6, 0.4, 11.6).put('box', '#5a4048', x, r.y - 0.25, z + 9.6, 12.6, 0.5, 11.6); if (next > a) B.put('box', '#3a2446', x, (a + next) / 2, z + 3.7, 12.6, next - a - 0.4, 0.5).put('star', F.trim, x, (a + next) / 2, z + 3.4, 1.2, 1.2, 0.1, { glow: 1 }); for (const s of [-1, 1]) B.put('box', F.trim, x + s * 6, r.y + 3.8, z + 3.8, 0.4, 7.6, 0.4); B.put('box', F.trim, x, a, z + 3.8, 12.4, 0.4, 0.5); r.set((shape, c, u, y, v, sx = 1, sy = sx, sz = sx, glow = 0) => B.put(shape, c, x + u, r.y + y, z + 3 + v, sx, sy, sz, { glow }), (kind, u, y, v, o = {}) => C.add(kind, x + u, r.y + y, z + 3 + v, { ry: PI, ...o })); }); }
  B.done(); C.done(group, figurePaint()); scene.add(group); return { group, R: { hall: R.hall }, tick: (t) => C.tick(t) };
}
/** One hall. Returns { group, tick }. */
export function buildHall(scene, R, T) {
  if (R.stage) return buildStage(scene, R, Scenery); if (R.hall.shaft) return buildShaft(scene, R);
  const H = R.hall, group = new THREE.Group(), B = new Scenery(group, { size: 60, shade: true }), C = new Cast(), rooms = ROOMS[R.id], n = H.rooms, [ax, z0] = H.at, w = H.wide, L = H.long, top = H.high, pos = [], col = [], fp = [], fc = [], fk = [], c0 = new THREE.Color(), c1 = new THREE.Color();
  const wall = (x1, z1, x2, z2, y0, y1, lo, hi) => { if (y1 <= y0 || hyp(x2 - x1, z2 - z1) < 0.05) return; const mix = (y) => c0.set(lo).lerp(c1.set(hi).multiplyScalar(0.3), min(1, (y / top) * 1.25) ** 0.7).multiplyScalar(0.8), cut = [y0, ...[0.25, 0.5].map((q) => q * top).filter((y) => y > y0 && y < y1), y1]; for (let q = 1; q < cut.length; q++) { const a = cut[q - 1], b = cut[q], ca = mix(a).toArray(), cb = mix(b).toArray(); for (const [x, y, z, k] of [[x1, a, z1, ca], [x2, a, z2, ca], [x2, b, z2, cb], [x1, a, z1, ca], [x2, b, z2, cb], [x1, b, z1, cb]]) { pos.push(x, y, z); col.push(...k); } } }, flat = (P, Cc, x1, x2, za, zb, y, c, up) => { const k = c0.set(c).toArray(), q = up ? [[x1, zb], [x2, zb], [x2, za], [x1, zb], [x2, za], [x1, za]] : [[x1, za], [x2, za], [x2, zb], [x1, za], [x2, zb], [x1, zb]]; for (const [x, z] of q) { P.push(x, y, z); Cc.push(...k); if (P === fp) fk.push(ground(c)); } }, ground = (c) => { if (R.boat && (c === rooms[0].water || rooms.some((r) => r.water === c))) return KIND.water; const [, k] = made('box', c); return k === KIND.plaster ? KIND.slabs : k; };
  const gap = 6.6, door = H.fly || H.plunge ? top : min(top, H.drop ? 11.5 : 8.6), out = H.fly ? 8.6 : door;
  const inner = (x1, z1, x2, z2, ...q) => wall(x2, z2, x1, z1, ...q);   /* the walls of the rooms face the other way round from those of the passage */
  for (let i = 0; i < n; i++) { const X = ax + i * w, a = X - w / 2 + 0.05, b = X + w / 2 - 0.05, { lo = '#3a2a6a', hi = '#120a2a', floor = '#3a3050', water } = rooms[i], zi = z0 + (i % 2 ? L - TURN : TURN), zo = z0 + (i % 2 ? TURN : L - TURN);
    const side = (x, z1, z2, open, zc) => { /* a long wall, seen from inside; open: there is a way through at zc */ if (!open) return inner(x, z1, x, z2, 0, top, lo, hi); const s = Math.sign(z2 - z1), p = zc - s * gap, q = zc + s * gap; inner(x, z1, x, p, 0, top, lo, hi); inner(x, q, x, z2, 0, top, lo, hi); inner(x, p, x, q, door, top, lo, hi); };
    side(a, z0, z0 + L, i > 0, z0 + (i % 2 ? L - TURN : TURN)); side(b, z0 + L, z0, i < n - 1, zo); inner(a, z0 + L, b, z0 + L, 0, top, lo, hi); void zi;
    if (i === 0 || i === n - 1) { inner(b, z0, X + gap, z0, 0, top, lo, hi); inner(X - gap, z0, a, z0, 0, top, lo, hi); inner(X + gap, z0, X - gap, z0, out, top, lo, hi); } else inner(b, z0, a, z0, 0, top, lo, hi);
    flat(pos, col, a - 0.05, b + 0.05, z0, z0 + L, top, H.fly ? hi : `#${new THREE.Color(hi).multiplyScalar(0.24).getHexString()}`, false); flat(fp, fc, a - 0.05, b + 0.05, z0, z0 + L, 0, water ?? floor, true); }
  { /* the passage with the platform */ const a = ax - w / 2, b = ax + (n - 0.5) * w, F = FRONTS[R.id], lo = F.wall, hi = '#1a1030', zb = z0 - PASSAGE, q = 9; const P = (x1, z1, x2, z2, y0 = 0) => wall(x1, z1, x2, z2, y0, q, lo, hi); P(a, zb, b, zb); P(a, z0, a, zb); P(b, zb, b, z0); P(b, z0, ax + (n - 1) * w + gap, z0); P(ax + (n - 1) * w - gap, z0, ax + gap, z0); P(ax - gap, z0, a, z0); for (const X of [ax, ax + (n - 1) * w]) wall(X + gap, z0, X - gap, z0, min(out, q - 0.4), q, lo, hi); flat(pos, col, a, b, zb, z0, q, hi, false); flat(fp, fc, a, b, zb, z0, 0, rooms[0].water ?? '#6a5a6a', true);
    const m = ax + ((n - 1) / 2) * w; for (const [s, d] of [[-1, 5.2], [1, 5.4]]) { B.put('box', '#e8c8a8', m, 0.35, z0 - PASSAGE / 2 + s * d, 26, 0.7, 5).put('box', '#ffd23f', m, 0.72, z0 - PASSAGE / 2 + s * (d - 2.4), 26, 0.1, 0.24); for (let i = 0; i < 6; i++) B.put('tube', '#5a4a6a', m + (i - 2.5) * 5, 1.4, z0 - PASSAGE / 2 + s * (d + 1.8), 0.12, 2, 0.12).put('ball', F.trim, m + (i - 2.5) * 5, 2.6, z0 - PASSAGE / 2 + s * (d + 1.8), 0.4, 0.4, 0.4, { glow: 1 }); for (let i = 0; i < 4; i++) C.add('bird', m + (i - 1.5) * 5.4 + s, 0.7, z0 - PASSAGE / 2 + s * (d + 0.3), { ry: s > 0 ? PI : 0, move: 'nod', c: ['#ff9ac8', '#ffc0a0', '#ff7ab0', '#ffd0e0'][i] }); }
    for (let x = a + 6; x < b - 4; x += 12) if (abs(x - m) > 15) B.put('ball', F.trim, x, 6, zb + 0.4, 0.5, 0.5, 0.2, { glow: 1 }).put('star', F.roof, x, 6, zb + 0.2, 1.2, 1.2, 0.1); const s = sign(R.name, F, 16, 2.4); s.position.set(m, 5.6, z0 - 0.3); s.rotation.y = PI; group.add(s); const s2 = sign(R.name, F, 16, 2.4); s2.position.set(m, 5.6, zb + 0.3); group.add(s2); }
  const mk = (P, Cc, m) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(Cc, 3)); g.computeVertexNormals(); const q = new THREE.Mesh(g, m); q.receiveShadow = true; group.add(q); return q; };
  mk(pos, col, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); { const m = mk(fp, fc, stuff({ vertexColors: true })), k = new Float32Array(fp.length / 3), c = new THREE.Color(); for (let i = 0; i < k.length; i++) k[i] = fk[i] ?? KIND.slabs; void c; m.geometry.setAttribute('aKind', new THREE.BufferAttribute(k, 1)); }
  // what the cars run on: a road, a trough of water where a boat leaves the ground, or nothing at all in the air
  for (let k = 0; k < T.N; k += 2) { const q = (k + 2) % T.N, dx = T.X[q] - T.X[k], dy = T.Y[q] - T.Y[k], dz = T.Z[q] - T.Z[k], d = hyp(dx, dz), l = hyp(d, dy) + 0.35, x = T.X[k] + dx / 2, y = T.Y[k] + dy / 2, z = T.Z[k] + dz / 2, o = { ry: Math.atan2(dx, dz), rx: -Math.atan2(dy, d), order: 'YXZ' }; if (d < 0.05) continue; if (R.boat) { if (T.Y[k] < 0.1 && T.Y[q] < 0.1) continue; B.put('box', '#5ac8f0', x, y + 0.12, z, 4.2, 0.24, l, o); const e = Math.atan2(dx, dz); for (const s of [-1, 1]) B.put('box', '#7a5a44', x + cos(e) * s * 2.2, y + 0.2, z - sin(e) * s * 2.2, 0.36, 0.9, l, o); if (k % 8 === 0 && y > 1.4) B.put('box', '#5a4434', x, y / 2 - 0.3, z, 3.4, y - 0.4, 1.2, { ry: o.ry }); if (abs(dy) / d > 0.4) B.put('box', '#ffffff', x, y + 0.3, z, 2.6, 0.12, l, { ...o, glow: 1 }); } else if (!H.fly) { B.put('box', '#2a2238', x, max(0.05, y - 0.32), z, 2.6, 0.12, l, o); B.put('box', '#3a3c40', x, max(0.13, y - 0.25), z, 0.14, 0.07, l + 0.1, { ...o, k: KIND.metal }); } }
  rooms.forEach((r, i) => { const S = roomKit(R, T, i, B, C); r.set(S); });
  if (R.shoot) targetsOf(R).forEach((t, k) => { C.add(FRONTS[R.id].targets[t.kind], t.x, t.y - t.r, t.z, { s: t.r * (R.id === 'blaster' ? 0.95 : 0.62), ry: t.ry, move: 'bob', n: k }); });
  B.done(); C.done(group, figurePaint()); scene.add(group); for (const m of group.children) { m.matrixAutoUpdate = false; m.updateMatrix(); }
  return { group, R, tick: (t, struck) => C.tick(t, struck && ((k) => { const a = t - struck[k]; return a < 0 || a > 4.4 ? 1 : a < 0.35 ? 1 - a / 0.35 : a > 4 ? (a - 4) / 0.4 : 0; })) };
}
/** A name on a board. */
function sign(text, F, w, h) { const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round((1024 * h) / w); const g = c.getContext('2d'); g.fillStyle = F.roof; g.beginPath(); g.roundRect(4, 4, c.width - 8, c.height - 8, c.height * 0.36); g.fill(); g.lineWidth = 9; g.strokeStyle = F.trim; g.stroke(); let z = c.height * 0.56; const font = () => { g.font = `900 ${z}px "Cooper Black","Chalkboard SE","Arial Rounded MT Bold",system-ui,sans-serif`; }; font(); const wide = g.measureText(text).width; if (wide > c.width * 0.9) { z *= (c.width * 0.9) / wide; font(); } g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.lineWidth = z * 0.16; g.strokeStyle = '#2a0d3f'; g.strokeText(text, c.width / 2, c.height * 0.53); g.fillStyle = '#fff8e8'; g.fillText(text, c.width / 2, c.height * 0.53); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false })); return m; }
/** The fronts on the paths, and the halls behind them. */
export function buildFronts(scene, T, B) {
  const C = new Cast(), near = [], halls = {}, m4 = new THREE.Matrix4(), P = new THREE.Vector3();
  for (const R of RIDES) if (R.front) { const [X, Z, a] = R.front, F = FRONTS[R.id], x = X * K, z = Z * K, put = (shape, color, x, y, z, sx, sy, sz, o = {}) => { const [c, k] = o.glow ? [color, 0] : made(shape, color); B.put(shape, c, x, y, z, sx, sy, sz, { k, ...o }); return on; }, on = { put }; m4.makeRotationY(a).setPosition(x, 0, z); B.frame = m4.clone();
    put('box', F.wall, 0, 4.4, -0.5, 15.2, 8.8, 2); for (const s of [-1, 1]) { put('box', '#140a22', s * 3.7, 2.7, 0.52, 4.2, 5.4, 0.1); put('arch', F.trim, s * 3.7, 5.2, 0.56, 2.2, 1.9, 1.4); for (const e of [-1, 1]) put('box', F.trim, s * 3.7 + e * 2.25, 2.6, 0.6, 0.36, 5.2, 0.3); put('box', F.trim, s * 7.35, 4.6, 0.1, 0.8, 9.2, 2.8); put('ball', F.trim, s * 7.35, 9.7, 0.1, 0.75, 0.75, 0.75, { glow: 1 }); } put('box', F.trim, 0, 8.9, -0.4, 15.8, 0.5, 2.8);
    if (F.top === 'roof') put('roof', F.roof, 0, 9.1, -0.4, 14.6, 4.4, 2.6); else if (F.top === 'dome') put('dome', F.roof, 0, 9.1, -0.5, 5, 4.4, 1.2).put('ball', F.trim, 0, 13.8, -0.5, 0.5); else if (F.top === 'towers') for (const s of [-1, 1]) put('tube', F.wall, s * 5.4, 11, -0.4, 1.5, 4.4, 1.2).put('cone', F.roof, s * 5.4, 15, -0.4, 1.9, 3.8, 1.5); else if (F.top === 'steps') for (let i = 0; i < 4; i++) put('box', i % 2 ? F.roof : F.wall, 0, 9.7 + i * 1.2, -0.5, 12 - i * 2.7, 1.2, 2.2 - i * 0.2); else if (F.top === 'pipes') for (let i = 0; i < 7; i++) put('tube', i % 2 ? F.roof : F.trim, (i - 3) * 1.7, 10 + sin(i * 2.1) + 0.6, -0.5, 0.5, 2.6 + sin(i * 2.1) * 2, 0.5); else if (F.top === 'rock') for (let i = 0; i < 9; i++) put('rock', i % 2 ? F.roof : F.wall, (i - 4) * 1.75, 9.6 + 2.2 * cos((i - 4) * 0.36), -0.6, 1.9, 1.7 + (i % 3) * 0.4, 1.3); else if (F.top === 'leaves') for (let i = 0; i < 11; i++) put('ball', ['#3a8a4a', '#4aa85a', '#2f7440'][i % 3], (i - 5) * 1.5, 9.8 + (i % 3) * 0.6, -0.5, 1.4, 1.2, 1.1);
    B.frame = null; P.set(0, F.top === 'towers' ? 9.1 : F.up ?? 9.1, 1.1).applyMatrix4(m4); C.add(F.pet, P.x, P.y, P.z, { s: F.s ?? 1.4, ry: a, move: F.move ?? 'sway', c: F.c }); const s = sign(R.name, F, 13.4, 2); s.position.set(0, 7.35, 0.72).applyMatrix4(m4); s.rotation.y = a; s.updateMatrix(); scene.add(s); s.boundingSphere = new THREE.Sphere(s.position.clone(), 8); near.push([s, 420]); }
  for (const [kind, ride, x, z, o] of OUTSIDE) void ride, C.add(kind, x * K, o.y ?? 0, z * K, o); for (const [kind, x, y, z, o] of lodgers(T)) C.add(kind, x, y, z, o); C.done(scene, figurePaint());
  return { near, halls, room(x, z, time = 0) { for (const id in halls) { const H = RIDE[id].hall; if (RIDE[id].stage && abs(x - H.at[0]) < 60 && abs(z - H.at[1]) < 60) return stageLight(RIDE[id], time); if (H.shaft || abs(x - H.at[0]) > 1500 || z < H.at[1] - 30 || z > H.at[1] + H.long + 30) continue; const L = ROOMS[id], q = L[max(0, min(L.length - 1, Math.round((x - H.at[0]) / H.wide)))]; return [q.lo ?? '#3a2a6a', q.hi ?? '#120a2a']; } return null; }, need(id) { const R = RIDE[id]; if (R?.hall && !halls[id]) halls[id] = buildHall(scene, R, T[id]); }, tick(t, eyes, struck) { C.tick(t, null, (f) => eyes.some((e) => (e.x - f.x) ** 2 + (e.z - f.z) ** 2 < 280 * 280)); for (const id in halls) { const h = halls[id], on = eyes.some((e) => abs(e.x - h.R.hall.at[0]) < 1500 && abs(e.z - h.R.hall.at[1]) < 420); h.group.visible = on; if (on) h.tick(t, struck?.[id]); } } };
}
/** Beasts and birds on the banks of the rivers, in real metres, away from the boats. */
export const OUTSIDE = [
  ['hippo', 'jungle', -66.8, 81.6, { ry: -0.5, move: 'dive', s: 0.85, y: -0.7 }],
  ['elephant', 'jungle', -95.8, 92.2, { ry: -2.6, move: 'sway', s: 0.85 }],
  ['croc', 'jungle', -108.2, 118.8, { ry: -2.8, move: 'nod', s: 0.85 }],
  ['hippo', 'jungle', -156.0, 157.1, { ry: 1.5, move: 'dive', s: 0.85, y: -0.7 }],
  ['giraffe', 'jungle', -147.3, 156.9, { ry: -1.8, move: 'nod', s: 0.85 }],
  ['gorilla', 'jungle', -134.9, 151.9, { ry: 0.7, move: 'hop' }],
  ['snake', 'jungle', -116.4, 130.3, { ry: 0.9, move: 'sway' }],
  ['elephant', 'jungle', -79.6, 120.4, { ry: -0.5, move: 'sway', s: 0.85 }],
  ['hippo', 'jungle', -93.6, 149.9, { ry: 0.8, move: 'dive', s: 0.85, y: -0.7 }],
  ['pirate', 'jungle', -109.1, 172.0, { ry: -2.6, move: 'dance' }],
  ['croc', 'jungle', -112.0, 192.8, { ry: 2.5, move: 'nod', s: 0.85 }],
  ['giraffe', 'jungle', -84.6, 205.0, { ry: -0.4, move: 'nod', s: 0.85 }],
  ['gorilla', 'jungle', -81.0, 196.5, { ry: 2.0, move: 'hop' }],
  ['hippo', 'jungle', -69.0, 160.6, { ry: -2.0, move: 'dive', s: 0.85, y: -0.7 }],
  ['snake', 'jungle', -70.3, 130.2, { ry: 0.8, move: 'sway' }],
  ['elephant', 'jungle', -73.0, 114.1, { ry: 1.9, move: 'sway', s: 0.85 }],
  ['moose', 'river', -301.5, -127.1, { ry: -1.5, move: 'nod' }],
  ['bones', 'river', -291.4, -157.7, { ry: -2.8, move: 'sway' }],
  ['frogKing', 'river', -260.9, -157.5, { ry: 2.1, move: 'hop', s: 1.8 }],
  ['moose', 'river', -234.3, -117.5, { ry: -2.0, move: 'nod' }],
  ['pirate', 'river', -226.7, -84.9, { ry: -0.7, move: 'dance' }],
  ['croc', 'river', -190.7, -43.0, { ry: 2.5, move: 'nod', s: 0.85 }],
  ['bird', 'river', -184.3, -8.6, { ry: 1.5, move: 'dance' }],
  ['moose', 'river', -216.8, 17.3, { ry: -0.9, move: 'nod' }],
  ['gatorHorn', 'river', -247.0, 4.9, { ry: 2.0, move: 'dance', s: 1.5 }],
  ['frogKing', 'river', -252.8, -9.4, { ry: 1.9, move: 'hop', s: 1.8 }],
  ['bones', 'river', -277.9, -76.0, { ry: -0.8, move: 'sway' }],
  ['moose', 'river', -301.7, -106.9, { ry: -1.7, move: 'nod' }],
];
void roomOf; void max;
