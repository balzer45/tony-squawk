// Christmas round the minigames and the boards. Everything stands outside the place that is played on, so nothing is in the way and nobody gets a wall to hide behind: snowy islands behind the small arenas, trees round the grounds, lights along stands and roofs.
import * as THREE from 'three';
import { yule } from '../core/season.js';
import { makeRng } from '../core/rng.js';
import { Bricks } from '../hangout/bricks.js';
import { HOME, fenceAt } from './parkBall.js';
import { BITS, DRESS, TREES, garland, standAt } from '../render/yule.js';

const H = Math.PI / 2, SN = '#f6faff', KINDS = Object.keys(TREES), SMALL = Object.keys(BITS), hyp = Math.hypot;
const codeOf = (id) => [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
/** A tree or a small thing on its own patch of snow. */
function stand(B, C, kind, x, y, z, turn, k, patch = true) { const big = !!TREES[kind], p = standAt(B, x, y, z, turn, k); (TREES[kind] ?? BITS[kind])(p, C); if (patch) p('ball', SN, 0, 0, 0, big ? 4.2 : 2.6, 0.3, big ? 4.2 : 2.6); }
/** A floating island of snow. */
function islet(B, x, y, z, r) { B.put('cone', '#8a7fb0', x, y - 0.6 - r * 0.6, z, r * 0.9, r * 1.2, r * 0.9, { rx: Math.PI }); B.put('tube', '#e4eefb', x, y - 0.35, z, r, 0.7, r); B.put('dome', SN, x, y - 0.05, z, r * 0.97, r * 0.12, r * 0.97); }
/** What was built, without the ground, the sky and anything that spans the world. */
export function sizeOf(list) { const all = new THREE.Box3(), one = new THREE.Box3(), v = new THREE.Vector3(); for (const o of list) { o.updateWorldMatrix(true, true); o.traverseVisible((m) => { if (!m.isMesh || m.isPoints || m.userData.sky) return; if (m.isInstancedMesh) m.computeBoundingBox(); one.setFromObject(m); one.getSize(v); if (one.isEmpty() || !Number.isFinite(v.x) || Math.max(v.x, v.z) > 70 || Math.max(Math.abs(one.max.x), Math.abs(one.min.x), one.max.z) > 45) return; all.union(one); }); } return all; }
/** Rays straight down: the height of whatever is there, or null. */
function floorOf(list) { const R = new THREE.Raycaster(), up = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0), solid = []; for (const o of list) { o.updateWorldMatrix(true, true); o.traverseVisible((m) => { if (m.isMesh && !m.material.transparent) solid.push(m); }); } return (x, z, from = 200) => { R.set(up.set(x, from, z), down); const h = R.intersectObjects(solid, false)[0]; return h ? h.point.y : null; }; }

/** Behind and beside a small arena in the air. */
function islands(B, C, id, box, rng) {
  const n0 = codeOf(id), mine = KINDS[n0 % KINDS.length], bits = [0, 3, 5].map((k) => SMALL[(n0 + k) % SMALL.length]), x1 = Math.max(Math.abs(box.min.x), box.max.x), z1 = box.max.z, y = -1.4, tops = [];
  const w = x1 * 2 + 14, n = 5; for (let i = 0; i < n; i++) { const f = i / (n - 1) - 0.5, big = i % 2 === 0, r = big ? 4.6 : 3.4, x = f * w, z = z1 + 6.5 + (big ? 0 : 1.5) + rng.range(0, 1), h = y - (big ? 0 : 1); islet(B, x, h, z, r); stand(B, C, big ? mine : bits[(i >> 1) % 3], x, h + 0.3, z, Math.PI + rng.range(-0.3, 0.3), big ? 0.85 : 1.15, false); tops.push([x, h + (big ? 8 : 5.6), z]); }
  for (let i = 1; i < n; i++) garland(B, tops[i - 1], tops[i], C, { sag: 1, gap: 0.8, s: 0.17 });
  for (const s of [-1, 1]) for (const [k, z] of [[0, z1 * 0.45], [1, -z1 * 0.35]]) { const x = s * (x1 + 6.5 + k), r = 3; islet(B, x, y - 1 - k, z, r); stand(B, C, bits[(k + (s > 0)) % 3], x, y - 0.75 - k, z, -s * 1.2, 1, false); }
}
/** Close round a small arena, where even a camera high above sees it: short striped posts with lights between them, a hand's breadth outside the edge, and small trees and gifts at the corners. */
function fence(B, C, id, built, box, low, s) {
  const floor = floorOf(built), top = (x, z) => { const h = floor(x, z, 60); return h !== null && h > -3 && h < 9 ? h : null; }, n0 = codeOf(id), mine = KINDS[n0 % KINDS.length], W = Math.min(40, Math.max(-box.min.x, box.max.x) + 1), D = Math.min(40, Math.max(-box.min.z, box.max.z) + 1);
  const reach = (a) => { const s = Math.sin(a), c = Math.cos(a); for (let d = Math.min(W / Math.max(1e-3, Math.abs(s)), D / Math.max(1e-3, Math.abs(c))); d > 3; d -= 0.25) if (top(s * d, c * d) !== null) return d; return 0; };
  /* some floors are only laid when the game begins: those tell their size themselves */
  const T = Array.isArray(s.tiles) && s.tiles[0]?.x !== undefined ? s.tiles : null, far = (k) => Math.max(...T.map((t) => Math.abs(t[k]))) + (id === 'sink' ? 2.6 : 1.4), late = id === 'path' ? [10, s.game.edge + 5.9, true] : typeof s.size === 'number' ? [s.size, s.size, false] : T ? [far('x'), far('z'), id !== 'hotTiles'] : null;
  const hx = late?.[0] ?? Math.min(reach(H), reach(-H)), hz = late?.[1] ?? Math.min(reach(0), reach(Math.PI)); if (hx < 4 || hz < 4) return; const square = late ? late[2] : top(hx * 0.92, hz * 0.92) !== null, pts = [], out = 0.8;
  if (square) { const X = hx + out, Z = hz + out, a = Math.max(2, Math.round(X / 4)), b = Math.max(2, Math.round(Z / 4)); for (let i = 0; i < a; i++) pts.push([-X + (2 * X * i) / a, Z]); for (let i = 0; i < b; i++) pts.push([X, Z - (2 * Z * i) / b]); for (let i = 0; i < a; i++) pts.push([X - (2 * X * i) / a, -Z]); for (let i = 0; i < b; i++) pts.push([-X, -Z + (2 * Z * i) / b]); }
  else for (let i = 0; i < 16; i++) { const t = (i / 16) * Math.PI * 2; pts.push([Math.sin(t) * (hx + out), Math.cos(t) * (hz + out)]); }
  pts.forEach(([x, z], i) => { const [a, b] = pts[(i + 1) % pts.length]; if (low && z < 0) return; for (let j = 0; j < 4; j++) B.put('tube', j % 2 ? '#ffffff' : C[0], x, -1.3 + j * 0.5, z, 0.13, 0.5, 0.13); B.put('ball', C[1], x, 0.6, z, 0.24); if (!(low && b < 0)) garland(B, [x, 0.5, z], [a, 0.5, b], C, { sag: 0.35, gap: 0.7, s: 0.15 }); });
  const q = square ? 1 : Math.SQRT1_2, X = hx * q + 2.3, Z = hz * q + 1.6; for (const s of [-1, 1]) { islet(B, s * X, -0.9, Z, 2); stand(B, C, mine, s * X, -0.7, Z, Math.PI, 0.42, false); if (!low) { islet(B, s * X, -1.6, -Z * 0.55, 1.7); stand(B, C, SMALL[(n0 + (s > 0 ? 2 : 5)) % SMALL.length], s * X, -1.4, -Z * 0.55, Math.PI, 0.6, false); } }
}
/** Trees in a ring round a ground, wherever ok(x, z) allows and there is flat ground between y0 and y1. */
function ring(B, C, ok, floor, { x, z, step = 9, y0 = -30, y1 = 3, k = 1, only = null, id = 'ring', most = 60 }) {
  const n0 = codeOf(id), len = 4 * (x + z), n = Math.min(most, Math.round(len / step)); let c = 0;
  for (let i = 0; i < n; i++) { let d = ((i + 0.5) / n) * len, px, pz; if (d < 2 * x) [px, pz] = [d - x, z]; else if ((d -= 2 * x) < 2 * z) [px, pz] = [x, z - d]; else if ((d -= 2 * z) < 2 * x) [px, pz] = [x - d, -z]; else [px, pz] = [-x, d - 2 * x - z]; if (ok && !ok(px, pz)) continue;
    const y = floor ? floor(px, pz) : 0; if (y === null || y < y0 || y > y1) continue; if (floor && [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]].some(([a, b]) => { const h = floor(px + a, pz + b); return h === null || Math.abs(h - y) > 0.9; })) continue;
    const big = c % 3 === 0; stand(B, C, big ? only ?? KINDS[(n0 + (c / 3 | 0)) % KINDS.length] : SMALL[(n0 + c) % SMALL.length], px, y, pz, Math.atan2(-px, -pz), (big ? 1 : 1.2) * k); c++; }
  return c;
}
/** Lights along the top edge of a box: what stands there keeps its shape, only the rim twinkles. */
function rim(B, C, o, y, gap = 1.6, s = 0.12) { for (const [ax, az, bx, bz] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) { const l = hyp((bx - ax) * o.hx, (bz - az) * o.hz), n = Math.max(1, Math.round(l / gap)); for (let i = 0; i < n; i++) { const t = (i + 0.5) / n; B.put('gem', C[i % C.length], o.x + (ax + (bx - ax) * t) * (o.hx + 0.03), y, o.z + (az + (bz - az) * t) * (o.hz + 0.03), s, s * 1.3, s, { glow: 1.2 }); } } }

/** Everywhere the camera of a big field can hang, with the ball in every corner of it: [{ x, z, dx, dz, D }], where from, which way and how far it looks. */
export function lookouts(id, s) {
  const G = s.game, F = s.F, [X, Z] = id === 'soccer' ? [F.HL, F.HW] : id === 'flootball' ? [38, 88] : id === 'baseball' ? (G.park ? [80, 100] : [27, 26]) : [0, 0], out = []; out.field = [X, Z]; if (!G.eye || !X) return out;
  const see = (more, x, z) => { const q = Object.create(s, Object.getOwnPropertyDescriptors({ play: 'live', set: null, shotAt: -99, swing: 0, hold: false, toss: null, wide: false, back: false, cut: 0, ...more, ball: { ...s.ball, x, y: 1, z, vx: 0, vy: 0, vz: 0 } })), e = G.eye(q); for (const far of [1, 1.4]) { const px = e.l[0] + (e.p[0] - e.l[0]) * far, pz = e.l[2] + (e.p[2] - e.l[2]) * far, D = hyp(e.l[0] - px, e.l[2] - pz) || 1; out.push({ x: px, z: pz, dx: (e.l[0] - px) / D, dz: (e.l[2] - pz) / D, D }); } };   /* a narrow window moves the camera back */
  for (const zoom of [0, 1, 2]) for (const x of [-1, -0.5, 0, 0.5, 1]) for (const z of [-1, -0.5, 0, 0.5, 1]) for (const face of id === 'flootball' ? [1, -1] : [1]) see({ zoom, face, los: z * 72, hold: zoom === 1 }, x * X, z * Z);
  if (id === 'baseball') for (const back of [true, false]) see({ play: 'pitch', back }, 0, 0); return out;
}
/** Would something this wide, standing here, hide a part of the field from one of those places? Beside or behind the stands it never does. */
export function inSight(views, x, z, r) {
  const [X, Z] = views.field ?? [0, 0]; for (const v of views) { if (hyp(x - v.x, z - v.z) < r + 3) return true; for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) { const a = (i / 2) * X - v.x, b = (j / 2) * Z - v.z, along = a * v.dx + b * v.dz; if (along <= 0 || Math.abs(a * v.dz - b * v.dx) > along) continue; const k = Math.max(0, Math.min(1, ((x - v.x) * a + (z - v.z) * b) / (a * a + b * b))); if (hyp(x - v.x - a * k, z - v.z - b * k) < r) return true; } } return false;
}

/** A stadium: trees as tall as houses look over the stands, with lights from top to top. */
function ground({ B, C, s, id, built }) {
  const box = new THREE.Box3(), one = new THREE.Box3(), v = new THREE.Vector3(); for (const o of built) { o.updateWorldMatrix(true, true); o.traverseVisible((m) => { if (!m.isMesh || m.userData.sky) return; if (m.isInstancedMesh) m.computeBoundingBox(); one.setFromObject(m); one.getSize(v); if (Number.isFinite(v.x) && Math.max(v.x, v.z) < 420) box.union(one); }); } if (box.isEmpty()) return;
  const cx = (box.min.x + box.max.x) / 2, cz = (box.min.z + box.max.z) / 2, open = id === 'tennis', far = open ? 20 : 7, X = (box.max.x - box.min.x) / 2 + far, Z = (box.max.z - box.min.z) / 2 + far, n0 = codeOf(id), n = 16, tops = [], views = lookouts(id, s); for (let i = 0; i < n; i++) { const t = (i / n) * Math.PI * 2, x = cx + Math.sin(t) * X, z = cz + Math.cos(t) * Z, k = 4.6; if ((open && Math.cos(t) < 0.1) || inSight(views, x, z, 20)) { tops.push(null); continue; }   /* nothing stands where the camera hangs, or between it and the field */ islet(B, x, -1, z, 17); stand(B, C, KINDS[(n0 + i) % KINDS.length], x, -1, z, t + Math.PI, k, false); tops.push([x, 43, z]); }
  tops.forEach((a, i) => { const b = tops[(i + 1) % n]; if (a && b) garland(B, a, b, C, { sag: 7, gap: 2, s: 0.5 }); });
  if (id === 'baseball') { const big = !!s.game.park, wall = Array.from({ length: 25 }, (_, i) => { const a = (i / 24 - 0.5) * H * 0.98, r = (big ? fenceAt(a) : 33) + 0.7, z0 = big ? HOME : s.game.home ?? -16; return [-Math.sin(a) * r, (big ? 4 : 2.6) + 0.55, z0 + Math.cos(a) * r]; }); wall.forEach((p, i) => { if (i) garland(B, wall[i - 1], p, C, { sag: 0.25, gap: 0.8, s: big ? 0.24 : 0.17 }); }); }
}
/** Beside a real track: trees and small things behind the barriers, lights on top of the wall, never on the road or in the pits. */
export function dressRoad(T, scene, heightAt) {
  if (!yule()) return; const G = new THREE.Group(), B = new Bricks(G, { size: 160, shade: false, plain: true }), [C] = DRESS.concrete, step = 46, n = T.wr.length, ds = T.ds; for (let k = 0, m = 0; k * step < n * ds; k++) for (const sg of [-1, 1]) { const i = Math.round((k * step + (sg > 0 ? 23 : 0)) / ds) % n, d = sg * ((sg > 0 ? T.wr : T.wl)[i] + 9 + (m % 3) * 3), x = T.X[i] - Math.cos(T.H[i]) * d, z = T.Z[i] + Math.sin(T.H[i]) * d; let clear = true; for (let j = 0; j < n; j += 6) if (Math.hypot(T.X[j] - x, T.Z[j] - z) < Math.max(T.wr[j], T.wl[j]) + 7) { clear = false; break; } if (!clear) continue; const y = heightAt(x, z), big = m % 2 === 0; stand(B, C, big ? KINDS[(m >> 1) % KINDS.length] : SMALL[m % SMALL.length], x, y, z, T.H[i] + sg * H + Math.PI, big ? 1.1 : 1.5); m++; }
  B.done(); scene.add(G);
}
const OWN = {
  hang() {},
  ops({ B, C, s, floor, id }) { ring(B, C, null, floor, { x: s.hx + 7, z: s.hz + 7, step: 10, y1: 4, k: 1.1, id: id + (s.map ?? '') }); ring(B, C, null, floor, { x: s.hx + 17, z: s.hz + 17, step: 16, y1: 5, k: 1.7, id: `${s.map}far` }); for (const o of s.boxes ?? []) if (o.h > 3 && !(o.from > 0) && o.hx < 25 && o.hz < 25) rim(B, C, o, o.h - 0.12); },
  royale({ B, C, s }) { for (const o of s.boxes) if (o.h - o.y > 4 && Math.max(o.hx, o.hz) > 2 && Math.max(o.hx, o.hz) < 16) rim(B, C, o, o.h - 0.1, 1.9, 0.14); },
  longShot({ B, C, rng }) { for (let i = 0; i < 26; i++) { const s = i % 2 ? 1 : -1, z = 25 + i * 26, x = s * (46 + rng.range(0, 30)), big = i % 4 < 2; B.put('tube', '#cfe6fa', x, -1.4, z, 11, 2.4, 9); B.put('dome', SN, x, -0.3, z, 10.6, 2.2, 8.6); stand(B, C, big ? KINDS[(i >> 1) % KINDS.length] : SMALL[i % SMALL.length], x, 1.6, z, -s * 1.9, big ? 2 : 2.6, false); } },
  hoops({ B, C }) { const X = 36.4, Z = 20.6; for (const s of [-1, 1]) stand(B, C, 'concrete', s * X, -0.05, Z, Math.PI, 0.5); for (let i = 0; i < 12; i++) garland(B, [-X + i * 6.07, 4.6, Z + 2.2], [-X + (i + 1) * 6.07, 4.6, Z + 2.2], C, { sag: 0.8, gap: 0.6, s: 0.13 }); },
  quiz({ B, C }) { for (const s of [-1, 1]) { stand(B, C, 'casino', s * 14.6, 0.05, 6, Math.PI, 0.72); stand(B, C, 'gifts', s * 12.2, 0.05, 3.6, Math.PI + s * 0.4, 0.6); } for (let i = 0; i < 6; i++) garland(B, [-15 + i * 5, 11.6 - Math.abs(i - 3) * 0.8, 10.6], [-10 + i * 5, 11.6 - Math.abs(i - 2) * 0.8, 10.6], C, { sag: 1, gap: 0.6, s: 0.16 }); },
  golf() {},
  flockcar() {}, formula() {}, tennis: ground, baseball: ground, flootball: ground, soccer: ground, decathlon: ground,
};
/** Dress a minigame. built: what its set has put into the scene. */
export function dressGame(id, s, scene, built) {
  if (!yule()) return; const G = new THREE.Group(), B = new Bricks(G, { size: 60, shade: false, plain: true }), look = s.game.biome, [C] = DRESS[look] ?? DRESS.boardwalk, rng = makeRng(`${id}/yule`), own = OWN[id];
  const kit = { B, C, id, s, rng, built, floor: null }; if (own) { kit.floor = floorOf(scene.children.filter((o) => o !== G && !o.isPoints)); own(kit); } else { const box = sizeOf(built); if (!box.isEmpty()) { const cam = s.game.camera, low = typeof cam === 'string' || cam.y < 14; islands(B, C, id, box, rng); if (typeof cam !== 'string') fence(B, C, id, built, box, low, s); } }
  B.done(); scene.add(G); return G;
}
/** One hole of golf: islands of snow in the sea, clear of the land and of where a ball may land. */
export function dressHole(H, group, sea) {
  if (!yule()) return; const B = new Bricks(group, { size: 90, shade: false, plain: true }), [C] = DRESS[H.biome] ?? DRESS.boardwalk, rng = makeRng(`hole/${H.no}/yule`), b = H.bounds, n0 = H.no * 5; let n = 0;
  for (let i = 0; i < 400 && n < 16; i++) { const x = rng.range(b.x0 - 45, b.x1 + 45), z = rng.range(b.z0 - 20, b.z1 + 45), e = H.edge(x, z); if (e < 14 || e > 42) continue; const big = n % 2 === 0; islet(B, x, sea + 1.6, z, big ? 6.4 : 4.6); stand(B, C, big ? KINDS[(n0 + (n >> 1)) % KINDS.length] : SMALL[(n0 + n) % SMALL.length], x, sea + 1.9, z, Math.atan2(-x, -z), big ? 1.3 : 1.7, false); n++; }
  const p = H.pin; for (const t of H.trees) for (let j = 0; j < 5; j++) if (Math.hypot(t.x - p.x, t.z - p.z) > 6) B.put('gem', C[j % 4], t.x + Math.sin(j * 1.257 + t.turn) * t.r * 0.95, t.y + t.h - 0.3 + (j % 2) * 0.7, t.z + Math.cos(j * 1.257 + t.turn) * t.r * 0.95, 0.16, 0.24, 0.16, { glow: 1.2 }); B.done();
}
/** A board of the party: trees and small things on the open land beside the path, and floating islands round it. */
export function dressBoard(B0, scene, land) {
  if (!yule()) return; const G = new THREE.Group(), B = new Bricks(G, { size: 60, shade: false, plain: true }), [C] = DRESS[B0.biome] ?? DRESS.boardwalk, rng = makeRng(`${B0.id}/yule`), floor = floorOf(land), N = B0.nodes, n0 = codeOf(B0.id), put = []; let n = 0;
  const gap = (x, z) => { let d = 1e9; for (const a of N) for (const j of a.next.length ? a.next : [0]) { const b = N[j], l = (b.x - a.x) ** 2 + (b.z - a.z) ** 2 || 1, u = Math.max(0, Math.min(1, ((x - a.x) * (b.x - a.x) + (z - a.z) * (b.z - a.z)) / l)); d = Math.min(d, hyp(x - a.x - (b.x - a.x) * u, z - a.z - (b.z - a.z) * u)); } return d; };
  for (let i = 0; i < 160 && n < 22; i++) { const a = N[rng.int(0, N.length - 1)], t = rng.range(0, 6.283), d = rng.range(6, 14), x = a.x + Math.sin(t) * d, z = a.z + Math.cos(t) * d, big = n % 2 === 0; if (gap(x, z) < (big ? 6.2 : 4.6) || put.some((q) => hyp(q[0] - x, q[1] - z) < 7)) continue; const y = floor(x, z, 300); if (y === null || Math.abs(y - a.y) > 5 || [[1.4, 0], [-1.4, 0], [0, 1.4], [0, -1.4]].some(([p, q]) => { const h = floor(x + p, z + q, 300); return h === null || Math.abs(h - y) > 0.8; })) continue; put.push([x, z]); stand(B, C, big ? KINDS[(n0 + (n >> 1)) % KINDS.length] : SMALL[(n0 + n) % SMALL.length], x, y, z, rng.range(0, 6.28), big ? 0.85 : 1); n++; }
  const xs = N.map((a) => a.x), zs = N.map((a) => a.z), cx = (Math.min(...xs) + Math.max(...xs)) / 2, cz = (Math.min(...zs) + Math.max(...zs)) / 2, X = (Math.max(...xs) - Math.min(...xs)) / 2 + 26, Z = (Math.max(...zs) - Math.min(...zs)) / 2 + 26, low = Math.min(...N.map((a) => a.y)) - 3; for (let i = 0; i < 12; i++) { const t = (i / 12) * 6.283, x = cx + Math.sin(t) * X, z = cz + Math.cos(t) * Z; islet(B, x, low, z, 8); stand(B, C, KINDS[(n0 + i) % KINDS.length], x, low + 0.4, z, t + Math.PI, 1.8, false); }
  B.done(); scene.add(G);
}
