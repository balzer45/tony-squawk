// How the districts of a hangout look, and what goes on in them. The layout comes from grow.js, the rules from things.js, every shape from the kit of the place.
import * as THREE from 'three';
import { many, mesh, paint, put } from '../party/setkit.js';
import { blob, lit, stuff } from './kit.js';
import { drawFresh } from './fresh.js';
import { drawFun } from './funSet.js';
import { seatAt, zipY } from './things.js';

/** The great wheel of each place: [rim, spokes, how many]. */
const WHEEL = { pond: ['donut', 'leaf', 8], marsh: ['gear', 'box', 4], lagoon: ['star', 'box', 5], world: ['ring', 'gem', 6], apex: ['hoop', 'spike', 8], motel: ['burst', 'box', 7], front: ['ring', 'box', 3], city: ['hoop', 'box', 2], light: ['donut', 'pill', 8], edge: ['ring', 'pyr', 12] };
const NOTES = ['#ff3f97', '#ffc61a', '#35c4ff', '#4fe07f', '#b06bff', '#ff7a14'];

/** Builds the districts. Returns what to do each frame. */
export function buildOutskirts(S, K, stand, floor) {
  const P = S.place, sim = S.sim, G = K.skins, bar = K.trim; if (!P.districts.length) return null;
  // paths, floors and the names over the ways in
  P.paths.forEach(([a, b, c, d], i) => G.path(stand((a + c) / 2, (i % 5) * 0.003, (b + d) / 2, Math.atan2(c - a, d - b)), Math.hypot(c - a, d - b)));
  const ground = many(S.scene, new THREE.CircleGeometry(14.5, 48).rotateX(-Math.PI / 2), paint('#ffffff', { map: floor, roughness: 0.95 }), P.districts.length, false); ground.receiveShadow = true;
  P.districts.forEach((D, i) => { put(ground, i, D.x, 0.006 + (i % 7) * 0.0008, D.z, 1, 1, 1, 0, i * 1.3, 0); const [dx, dz] = [[0, -1], [-1, 0], [0, 1], [1, 0]][D.q]; G.plaque(stand(D.x + dx * 14 + dz * 4.6, 0, D.z + dz * 14 - dx * 4.6, Math.atan2(dx, dz)), D.name); });
  for (const [x, z, hx, hz] of P.floors) stand(x, 0, z)('box', K.patch.a, 0, 0.04, 0, hx * 2, 0.06, hz * 2)('box', bar, 0, 0.05, 0, 0.2, 0.06, hz * 2)('box', bar, -hx, 0.05, 0, 0.2, 0.06, hz * 2)('box', bar, hx, 0.05, 0, 0.2, 0.06, hz * 2); for (const [x, z, r] of P.waters) stand(x, 0, z)('tube', P.water[1], 0, 0.03, 0, r, 0.05, r)('ring', K.patch.b, 0, 0.05, 0, r, r, r * 0.6, { rx: Math.PI / 2 });
  for (const T of P.things) {
    for (const [i, [gx, gz]] of (T.goals ?? []).entries()) { const p = stand(gx, 0, gz, Math.abs(gx - T.x) < 1 ? 0 : Math.PI / 2); for (const k of [-1, 1]) G.post(p.at(k * 2.4, 0, 0), { h: 2.6, hx: 0.16, w: 0.16, d: 0.16, o: {} }); p('box', i ? K.net.rim : bar, 0, 2.6, 0, 5, 0.3, 0.32); }
    if (T.k === 'bell') { if (T.chest) G.chest(stand(T.x, 0, T.z, Math.PI)); else G.bellpost(stand(T.x, 0, T.z), T.y); }
    if (T.k === 'zip') { const p = stand(0, 0, 0), dx = T.to[0] - T.x, dz = T.to[1] - T.z, l = Math.hypot(dx, dz) / 24; for (let i = 0; i < 24; i++) { const u = (i + 0.5) / 24, y = zipY(T, u) + 3.6; p('box', bar, T.x + dx * u, y, T.z + dz * u, 0.07, 0.07, l * 1.04, { ry: Math.atan2(dx, dz), rx: -Math.atan2(zipY(T, u + 0.02) + 3.6 - y, l * 24 * 0.02), glow: 0.95 }); } }
    if (T.k === 'dig') for (const [x, z] of T.spots) stand(x + 1, 0, z + 1)('tube', K.ink, 0, 0.6, 0, 0.05, 1.2, 0.05)('box', K.net.rim, 0.25, 1.1, 0, 0.5, 0.3, 0.05);
    if (T.street) { const p = stand(T.x, 0, T.z); p('tube', K.ink, 0, 1.9, 0, 0.12, 3.8, 0.12)('ring', bar, 0, 0.1, 0, 1.7, 1.7, 1.7, { rx: Math.PI / 2, glow: 1.2 }); for (let i = 0; i < 12; i++) p('box', (i + (i >> 2)) % 2 ? '#ffffff' : K.ink, 0.4 + (i % 4) * 0.5, 2.6 + (i >> 2) * 0.45, 0, 0.5, 0.45, 0.08); }
  }
  // everything that moves
  const X = P.things, Y = K.toys, kinds = (k) => X.map((T, i) => [T, i]).filter(([T]) => T.k === k), c = new THREE.Color(), solid = stuff(K), light = lit(), set = (parts, n, bright = false, shade = !bright) => many(S.scene, blob(parts), bright ? light : solid, n || 1, shade);
  const prawn = set(Y.shrimp, P.shrimps.length, false, false), pops = kinds('pop'), balloon = set(Y.pop, pops.length * 8), balls = kinds('ball'), beach = set(Y.ball, balls.length), songs = kinds('song'), pads = set(Y.pad, songs.length * 6, true), herds = kinds('herd'), body = set(Y.beast, herds.length * 6), digs = kinds('dig'), mound = set(Y.mound, digs.length * 9), hams = kinds('hammer'), puck = set(Y.puck, hams.length), fires = P.solids.filter((o) => o[0] === 'fire'), flame = set(Y.flame, fires.length * 5, true), gate = set(Y.gate, 24, true);
  const [rim, spoke, spokes] = WHEEL[P.id], wheels = X.filter((T) => T.wheel).map((T) => { const g = new THREE.Group(), r = T.hub[3], parts = []; g.position.set(T.hub[0], T.hub[2], T.hub[1]); S.scene.add(g); for (const z of [-0.55, 0.55]) parts.push(rim === 'gear' || rim === 'burst' || rim === 'star' ? ['ring', K.net.rim, 0, 0, z, r, r, 1.6] : [rim, K.net.rim, 0, 0, z, r, r, rim === 'donut' ? 0.8 : 2]); if (['gear', 'burst', 'star'].includes(rim)) parts.push([rim, bar, 0, 0, 0, r * 0.55, r * 0.55, 0.5]); for (let i = 0; i < spokes; i++) { const a = (i / spokes) * Math.PI * 2, thin = spoke === 'box' || spoke === 'pill'; parts.push([spoke, i % 2 ? bar : K.net.rim, Math.sin(a) * r * 0.5, Math.cos(a) * r * 0.5, 0, thin ? 0.2 : 0.5, thin && spoke === 'pill' ? r * 0.5 : spoke === 'leaf' || spoke === 'gem' ? r * 0.5 : r, 0.2, { rz: -a }]); } mesh(g, blob(parts), solid); return [T, g, set(Y.cab, 10)]; });
  const bells = kinds('bell').filter(([T]) => !T.chest).map(([T, i]) => [mesh(S.scene, blob(Y.bell), solid, T.x, T.y + 2.3, T.z), i]); for (let i = 0; i < pops.length * 8; i++) balloon.setColorAt(i, c.set(NOTES[i % 6])); const ringing = {};
  const fun = drawFun(S, solid, light), fresh = drawFresh({ X, sim, Y, K, set, put, c, NOTES }); const mark = (m) => { if (m.type === 'ding') ringing[m.i] = 2.5; };
  const update = (t, dt, view) => {
    fresh(t); fun(t, view);
    P.shrimps.forEach(([x, y, z], i) => put(prawn, i, x, y + Math.sin(t * 2 + i) * 0.12, z, sim.got.includes(i) ? 0 : 1, undefined, undefined, 0, t * 1.6 + i, 0.4)); prawn.instanceMatrix.needsUpdate = true;
    pops.forEach(([T, i], a) => { const G = sim.toys[i]; T.spots.forEach(([x, y, z], k) => put(balloon, a * 8 + k, x, y + Math.sin(t * 1.4 + k) * 0.18, z, G.on && !G.left.includes(k) ? 0 : 1)); }); balloon.instanceMatrix.needsUpdate = true;
    balls.forEach(([, i], a) => { const G = sim.toys[i]; put(beach, a, G.x, G.y, G.z, 1, 1, 1, G.z / 0.95, 0, -G.x / 0.95); }); beach.instanceMatrix.needsUpdate = true;
    songs.forEach(([T, i], a) => { const G = sim.toys[i]; T.spots.forEach(([x, z], k) => { const on = G.lit === k; put(pads, a * 6 + k, x, on ? 0.16 : 0.12, z, on ? 1.08 : 1); pads.setColorAt(a * 6 + k, c.set(NOTES[k]).multiplyScalar(on ? 1.7 : 0.55)); }); }); pads.instanceMatrix.needsUpdate = true; if (pads.instanceColor) pads.instanceColor.needsUpdate = true;
    herds.forEach(([T, i], a) => { const G = sim.toys[i]; for (let k = 0; k < 6; k++) { const C = G.on ? G.c[k] : null, w = t * 0.5 + k * 1.05, x = C ? C[0] : T.home[0] + Math.sin(w) * (2 + (k % 3)), z = C ? C[1] : T.home[1] + Math.cos(w) * (2 + (k % 3)), h = C ? C[3] : w + 1.57, s = C && !C[2] ? 0 : 1, y = 0.42 + Math.abs(Math.sin(t * 9 + k)) * 0.22, n2 = a * 6 + k; put(body, n2, x, y, z, s, s, s, 0, h, 0); } }); body.instanceMatrix.needsUpdate = true;
    digs.forEach(([T, i], a) => T.spots.forEach(([x, z], k) => put(mound, a * 9 + k, x, 0, z, 1, sim.toys[i].dug.includes(k) ? 0.15 : 1, 1))); mound.instanceMatrix.needsUpdate = true; hams.forEach(([T, i], a) => put(puck, a, T.top[0], 0.8 + sim.toys[i].u * 6.6, T.top[1], 1)); puck.instanceMatrix.needsUpdate = true;
    fires.forEach((o, a) => { for (let k = 0; k < 5; k++) { put(flame, a * 5 + k, o[1] + Math.sin(k * 1.26) * 0.35, 0.25, o[2] + Math.cos(k * 1.26) * 0.35, 0.8 + 0.2 * Math.sin(t * 9 + k * 2), 0.8 + 0.35 * Math.sin(t * 11 + k * 3), 0.8); flame.setColorAt(a * 5 + k, c.set(k % 2 ? '#ffc61a' : '#ff6b1f')); } }); flame.instanceMatrix.needsUpdate = true; if (flame.instanceColor) flame.instanceColor.needsUpdate = true;
    for (const [T, g, cab] of wheels) { const a0 = sim.time * 0.35; g.rotation.z = a0; for (let i = 0; i < 10; i++) { const [x, y, z] = seatAt(T, sim.time + (i * 0.6283) / 0.35); put(cab, i, x, y - 0.1, z - 0.9, 1); } cab.instanceMatrix.needsUpdate = true; }
    let k = 0; for (const b of sim.birds) if (b.job && X[b.job.i].k === 'dash') { const T = X[b.job.i]; for (let j = 0; j < 3 && k < 24; j++) { const p = T.path[b.job.n + j], q = T.path[b.job.n + j - 1] ?? [T.x, 0, T.z]; if (!p) continue; const s = T.street ? 3.7 : T.dry || T.thin ? 0.75 : T.air ? 1.5 : 1.9; put(gate, k, p[0], p[1] + (T.dry || T.thin || T.air ? 1.5 : 3), p[2], s, s, s, 0, Math.atan2(p[0] - q[0], p[2] - q[2]), 0); gate.setColorAt(k++, c.set(j ? '#8a5cff' : '#ffd21f').multiplyScalar(j ? 0.8 : 1.2)); } } for (let j = k; j < 24; j++) put(gate, j, 0, -50, 0, 0); gate.instanceMatrix.needsUpdate = true; if (gate.instanceColor) gate.instanceColor.needsUpdate = true;
    for (const [m, i] of bells) { ringing[i] = Math.max(0, (ringing[i] ?? 0) - dt); m.rotation.z = Math.sin(t * 9) * 0.5 * Math.min(1, ringing[i]); }
  };
  return { update, mark };
}
