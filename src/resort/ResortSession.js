// The resort on screen: one pane per player, everybody free to walk and ride. Built on the party session, with a camera, signs and a map of its own.
import * as THREE from 'three';
import { clamp, damp, lerp, wrapAngle } from '../core/math.js';
import { PANE } from '../render/psychedelia.js';
import { lookOf } from '../render/styles.js';
import { PartySession, calm } from '../party/PartySession.js';
import { familyOf, padWords } from '../input/pads.js';
import { Bricks } from '../hangout/bricks.js';
import { BOX, CELL, K, makeMap } from './map.js';
import { LANDS } from './lands.js';
import { RESORT } from './resort.js';
import { RIDE, RIDES, seatAt } from './rides.js';
import { groundOf } from './ground.js';
import { buildHouses } from './houses.js';
import { BARE, buildIcons, gates } from './icons.js';
import { buildMouths, buildRails, buildRolling } from './railSet.js';
import { buildWalkers } from './walkers.js';
import { LAND_TUNES, RideMusic } from './music.js';
const v3 = new THREE.Vector3(), INK = '#2a0d3f', CREAM = '#fff3d1', S0 = {}, SIT = 1.12, LEG = ['thigh', 'shin', 'knee', 'bump', 'spur', 'foot', 'shoe', 'calf', 'thighGear', 'shinGear', 'kneeGear', 'footGear'];

let kept = null;
/** The map is worked out once and kept. */
export async function loadMap(url = '/data/resort.json') { if (kept) return kept; const D = await fetch(url).then((r) => { if (!r.ok) throw new Error('The map of the resort did not load'); return r.json(); }); kept = makeMap(D, BARE); gates(kept); return kept; }
const COLOR = ['#cfc3b2', '#8fd484', '#5aa86a', '#58b8d8', '#a8a2b2', '#8c869a', '#f8e4d0', '#86c878', '#f4dc9a', '#c09070', '#58b8d8', '#c0906a'];
/** The whole resort from above, a pixel for a metre and a half. */
export function drawMap(M) { if (M.picture) return M.picture; const q = 2, w = Math.floor(M.nx / q), h = Math.floor(M.nz / q), c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), I = g.createImageData(w, h), C = COLOR.map((s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16))); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const n = j * q * M.nx + i * q, p = M.tall[n] ? [150, 104, 140] : C[M.under[n]], o = (j * w + i) * 4; I.data[o] = p[0]; I.data[o + 1] = p[1]; I.data[o + 2] = p[2]; I.data[o + 3] = 255; } g.putImageData(I, 0, 0); return (M.picture = c); }
export const onMap = (x, z) => [(x - BOX.x0) / CELL / 2, (z - BOX.z0) / CELL / 2];

export class ResortSession extends PartySession {
  /** entrants: the players. world: { map, from, clock }. */
  constructor(entrants, world, kit) {
    super('resort', entrants, { game: RESORT, seed: 'FLOCKLAND', extra: { map: world.map, from: world.from ?? 0, clock: world.clock }, look: lookOf('boardwalk', 'liquid'), set: (s, scene, ses) => ses.furnish(s, scene) }, kit);
    this.land.visible = false; Object.assign(this.sun.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, far: 190 }); this.sun.shadow.camera.updateProjectionMatrix(); this.sun.shadow.normalBias = 0.05; this.where = this.sim.birds.map(() => ({ id: null, t: 0, since: 0 })); this.music = new RideMusic(this.audio); this.hello = 5; this.eyes.forEach((E, k) => { E.yaw = this.humans[k]?.view ?? 0; });
  }
  furnish(s, scene) {
    const M = s.map, B = new Bricks(scene, { size: 260 }), T = s.tracks; { /* no tree grows on a track */ const on = new Set(), key = (x, z) => `${Math.round(x / 3)}/${Math.round(z / 3)}`; for (const id in T) { const t = T[id]; for (let k = 0; k < t.N; k++) if (t.Y[k] < 16) for (const a of [-3, 0, 3]) for (const b of [-3, 0, 3]) on.add(key(t.X[k] + a, t.Z[k] + b)); } for (const R of RIDES) for (const [x, z] of R.gates) on.add(key(x * K, z * K)); M.nearTrack = (x, z) => on.has(key(x, z)); }
    const wave = groundOf(scene, M), town = buildHouses(scene, M), icons = buildIcons(scene, M, B), rails = buildRails(scene, M, T, B), roll = buildRolling(scene, T, B), folk = buildWalkers(scene, M);
    // every ride has an arch you walk up to
    for (const R of RIDES) for (const [x, z] of R.gates) { const X = x * K, Z = z * K; B.put('tube', '#ffd23f', X, 0.06, Z, 1.9, 0.12, 1.9).put('tube', '#ff5a9e', X, 0.1, Z, 1.5, 0.14, 1.5).put('star', '#fff6d8', X, 0.2, Z, 1.1, 1.1, 0.08, { rx: -1.5708 }); }
    this.mouths = buildMouths(scene, M, T, B, [...town.near, ...icons.near].map(([m]) => m).filter((m) => !m.isInstancedMesh)); B.done(); this.list = [...town.near, ...icons.near, ...rails.map(([m, d]) => [m, d, true]), ...B.meshes.map((m) => [m, 2200])].map(([m, far, own]) => { const g = m.boundingSphere ?? m.geometry.boundingSphere, c = g.center.clone(); m.matrixAutoUpdate = false; return [m, c.x, c.z, far + g.radius, own]; });
    return { update: (dt, t) => { const at = this.clock(), eyes = this.view.filter((v) => this.sim.birds[v.id].human >= 0), inDark = this.humans.some((b) => b.ride?.id === 'space'); wave(t); icons.tick(t, inDark); roll(at, (x, z, far) => eyes.some((e) => (e.x - x) ** 2 + (e.z - z) ** 2 < far * far)); folk(at, eyes); }, before: (cam) => { const { x, z } = cam.position, dark = this.humans.some((b) => b.ride?.id === 'space' && Math.hypot(b.x - x, b.z - z) < 40); for (const [m, a, b, d, own] of this.list) m.visible = (a - x) ** 2 + (b - z) ** 2 < d * d && (!dark || own); } };
  }
  /** The moment that is on screen now, between two steps of the rules. */
  clock() { return this.sim.time - (1 / 60) + this.acc; }
  racing() { const L = []; for (const b of this.humans) if (b.ride && b.fast > 8) L[b.human] = { ...calm, speed: b.fast * 1.5, slip: 0 }; return L; }
  /** Nobody hears a call for a match here, and nobody stands on a ring while riding. */
  tick(dt, time, players, live) {
    super.tick(dt, time, players, live); if (live) this.hello = Math.max(0, this.hello - dt); const at = this.clock();
    this.sim.birds.forEach((b, i) => { const m = this.models[i], on = !!b.ride; if (m.sat !== on) { m.sat = on; for (const g of m.legs) { for (const k of LEG) if (g[k]) g[k].visible = !on; g.bands?.forEach((q) => { q.visible = !on; }); } if (!on) m.root.rotation.set(0, b.psi, 0); }
      if (on) { const R = RIDE[b.ride.id]; seatAt(R, this.sim.tracks, at, b.ride.n, S0); const v = this.view[i], sit = R.id === 'horses' || R.id === 'critters' ? 0.35 : R.id === 'cars' ? 0.6 : SIT; Object.assign(v, { x: S0.x, y: S0.y, z: S0.z, psi: S0.psi }); m.root.rotation.order = 'YXZ'; m.root.position.set(S0.x + Math.sin(S0.bank) * sit * Math.cos(S0.psi), S0.y - sit * Math.cos(S0.bank), S0.z - Math.sin(S0.bank) * sit * Math.sin(S0.psi)); m.root.rotation.set(-S0.pitch, S0.psi, S0.bank); this.discs[i].visible = false; }
      const W = this.where[i]; if ((W.since -= dt) <= 0) { W.since = 0.4; const id = this.sim.map.land(b.x, b.z); if (id && id !== W.id) { W.id = id; W.t = 3.6; } } W.t = Math.max(0, W.t - dt); });
    this.sing(live);
  }
  /** One tune at a time: the ride somebody sits on, else the nearest one, else the land. */
  sing(live) {
    const on = live && this.settings.music !== 'off' && this.settings.sound !== false, L = this.humans, rider = L.find((b) => b.ride), b = rider ?? L[0]; if (!b) return; let key = LAND_TUNES[this.where[b.id].id] ?? null, vol = 0.55; if (rider) { key = RIDE[rider.ride.id].tune; vol = 1; } else { let d = 26; for (const R of RIDES) for (const [x, z] of [...R.gates, ...(R.at ? [R.at] : [])]) { const q = Math.hypot(b.x - x * K, b.z - z * K); if (q < d) { d = q; key = R.tune; vol = clamp(1.25 - q / 26, 0.35, 1); } } } this.music.play(key, vol, on);
  }
  react(b, evs) { super.react(b, evs); for (const e of evs) if (b.human >= 0 && b.human < 4) { if (e.type === 'board') { b.pov = !!RIDE[b.ride?.id]?.roof; this.audio.fx?.('door', { i: b.human }); this.audio.ui?.(true); } else if (e.type === 'alight') this.audio.fx?.('door', { i: b.human }); } }
  panes(split, dt, w, h) { const ps = super.panes(split, dt, w, h); return ps.map((p) => { const was = p.before; return { ...p, before: () => { was(); const v = this.view[p.seat?.id]; if (!v) return; const X = Math.round(v.x / 6) * 6, Z = Math.round(v.z / 6) * 6; this.sun.target.position.set(X, v.y * 0.5, Z); this.sun.position.set(X - 34, 92 + v.y * 0.5, Z - 34); this.sun.target.updateMatrixWorld(); this.sun.updateMatrixWorld(); const b = this.sim.birds[p.seat.id]; this.models[b.id].root.visible = !(b.ride && b.pov); }, after: () => { p.after?.(); if (p.seat) this.models[p.seat.id].root.visible = true; } }; }); }
  aim(cam, k, seat, aspect, dt) {
    const E = this.eyes[k], v = this.view[seat.id], b = this.sim.birds[seat.id], tall = Math.max(1, 1.25 / aspect), R = b.ride && RIDE[b.ride.id]; cam.up.set(0, 1, 0); cam.aspect = aspect; cam.near = 0.15; cam.far = 3400; let fov = aspect > 2.4 ? 46 : 60;
    if (R && b.pov) { seatAt(R, this.sim.tracks, this.clock(), b.ride.n, S0); const y = wrapAngle(v.view - v.psi), up = R.roof ? 3.3 : 2.1; cam.position.set(S0.x + Math.sin(S0.bank) * up * Math.cos(S0.psi), S0.y + up * Math.cos(S0.bank), S0.z - Math.sin(S0.bank) * up * Math.sin(S0.psi)); E.look = damp(E.look ?? 0, y, 12, dt); E.nod = damp(E.nod ?? 0, 0.2 - v.tilt, 12, dt); cam.rotation.order = 'YXZ'; cam.rotation.set(S0.pitch + E.nod, S0.psi + Math.PI + E.look, -S0.bank); fov = 74 + Math.min(12, b.fast * 0.35); E.on = false; }
    else {
      cam.rotation.order = 'XYZ'; const back = (R ? (R.id === 'wheel' ? 24 : R.run === 'spin' ? 17 : R.coaster ? 9.5 : R.roof ? 17 : 12) : 8.6 + (b.zip ?? 0) * 0.9) * tall, ty = v.y + (R ? 1.9 : 2.9), tilt = v.tilt + (R ? (R.roof ? 0.3 : 0.14) : 0); if (!E.on || Math.hypot(E.p.x - v.x, E.p.z - v.z) > 25) { E.on = true; E.p.set(v.x, ty, v.z); E.yaw = v.view; E.tilt = tilt; E.back = back; }
      E.yaw += wrapAngle(v.view - E.yaw) * (1 - Math.exp(-(R ? 9 : 16) * dt)); E.tilt = damp(E.tilt, tilt, 14, dt); E.p.x = v.x; E.p.z = v.z; E.p.y = R ? ty : damp(E.p.y, ty, 9, dt); const s = Math.sin(E.yaw), c = Math.cos(E.yaw), ct = Math.cos(E.tilt), st = Math.sin(E.tilt); let far = back; if (!R) { for (far = 1.4; far < back; far += 0.35) { const x = E.p.x - s * ct * far, y = E.p.y + st * far, z = E.p.z - c * ct * far; if (y < 0.4 || this.sim.map.high(x, z) > y - 0.2) break; } far = Math.min(far, back); } E.back = damp(E.back, far, far < E.back ? 26 : 4, dt); if (R) { let room = back; if (R.run === 'track' && !R.roof && !R.coaster && v.y < 3) { for (room = 3; room < back; room += 0.5) { const x = E.p.x - s * ct * room, z = E.p.z - c * ct * room; if (this.sim.map.high(x, z) > E.p.y + st * room - 0.2) break; } room = Math.min(room, back); } E.back = damp(E.back, room, room < E.back ? 20 : 4, dt); fov += Math.min(16, b.fast * 0.45); } cam.position.set(E.p.x - s * ct * E.back, Math.max(0.4, E.p.y + st * E.back), E.p.z - c * ct * E.back); cam.lookAt(E.p.x, E.p.y, E.p.z);
    }
    E.fov = damp(E.fov ?? fov, fov, 4, dt); cam.fov = E.fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); PANE.value = 1;
  }
  key(b, pad, keys) { const s = this.input.slots[b.human]; return s?.index >= 0 ? padWords(pad, familyOf(s.id)) : keys[this.input.layouts()[b.human]] ?? keys[0]; }
  draw(ps, dt, quiet) {
    const H = this.hud, g = H.g, { w, h } = H, S = this.sim, borders = () => { const n = ps.length; if (n < 2) return; g.fillStyle = INK; const flat = n === 2 && ps[0].h < 1; if (n > 2 || flat) g.fillRect(0, h / 2 - 2, w, 4); if (n > 2 || !flat) g.fillRect(w / 2 - 2, 0, 4, h); if (n === 3) g.fillRect(w / 2, h / 2, w / 2, h / 2); }; if (quiet) return borders();
    for (const p of ps) {
      const X = p.x * w, Y = (1 - p.y - p.h) * h, W = p.w * w, HH = p.h * h, k = clamp(Math.min(W / 760, HH / 420), 0.6, 1.35) * (H.size ?? 1), b = p.seat, m = 16 * k, F = this.where[b.id], mid = X + W / 2; if (!b) continue; g.save(); g.beginPath(); g.rect(X, Y, W, HH); g.clip();
      const at = (x, y, z) => { v3.set(x, y, z).project(p.camera); return v3.z > 1 || Math.abs(v3.x) > 1.05 || Math.abs(v3.y) > 1.05 ? null : [X + ((v3.x + 1) / 2) * W, Y + ((1 - v3.y) / 2) * HH]; };
      if (!b.ride) { const put = this.hello > 0 || F.t > 0 ? [[mid, Y + HH * 0.2 + 6 * k, W * 0.36], [mid, Y + HH * 0.2 + 32 * k, W * 0.36], [mid, Y + HH * 0.2 - 28 * k, W * 0.36]] : []; RIDES.flatMap((R) => R.gates.map(([x, z, stop]) => ({ R, stop, x: x * K, z: z * K, d: Math.hypot(b.x - x * K, b.z - z * K) }))).filter((o) => o.d > 6 && o.d < 90).sort((a, c) => a.d - c.d).slice(0, 7).forEach((o) => { const q = at(o.x, 6.2, o.z); if (!q) return; const z = clamp(22 - o.d * 0.1, 13, 21) * k; H.text('', 0, 0, z); const half = g.measureText(o.R.name).width / 2 + 5 * k, x = clamp(q[0], X + half, X + W - half), y = Math.max(q[1], Y + 60 * k); if (put.some((u) => Math.abs(u[0] - x) < u[2] + half && Math.abs(u[1] - y) < z * 1.7)) return; put.push([x, y, half]); H.text(o.R.name, x, y, z, { align: 'center', color: '#ffd21f' }); H.text('▼', x, y + z * 0.85, z * 0.65, { align: 'center', color: '#ff8fd0' }); }); }
      this.view.forEach((v) => { if (v.id === b.id) return; const d = Math.hypot(v.x - b.x, v.z - b.z), q = d < 260 ? at(v.x, v.y + 4.6, v.z) : null; if (q) H.text(S.birds[v.id].name, q[0], q[1], clamp(19 - d * 0.03, 12, 18) * k, { align: 'center', color: S.birds[v.id].color }); });
      if (this.hello > 0 || (F.t > 0 && !b.ride)) { const L = LANDS[this.hello > 1 ? 'esplanade' : F.id], t = this.hello > 1 ? this.hello - 1 : F.t; g.globalAlpha = clamp(t, 0, 1); H.text(this.hello > 1 ? 'Flockland Resort' : L[0], mid, Y + HH * 0.2, 42 * k, { align: 'center', color: '#ffd21f' }); H.text(this.hello > 1 ? 'Walk anywhere, ride anything, stay as long as you like' : L[1], mid, Y + HH * 0.2 + 28 * k, 19 * k, { align: 'center' }); g.globalAlpha = 1; }
      this.chart(b, X + m, Y + HH - m, k); const sq = this.key(b, 'Square', ['E', '.']), ci = this.key(b, 'Circle', ['Left Shift', 'Enter']), tri = this.key(b, 'Triangle', ['C', 'M']);
      if (b.ride) { const R = RIDE[b.ride.id]; H.text(R.name, mid, Y + m + 20 * k, 22 * k, { align: 'center', color: '#ffd21f' }); if (S.time - b.ride.t < 7) H.text(R.what, mid, Y + m + 42 * k, 16 * k, { align: 'center' }); H.text(`${ci}: ${b.ride.off ? 'getting off when it stops' : R.coaster ? 'you get off at the end' : 'get off'}     ${tri}: ${b.pov ? 'see yourself' : 'through your own eyes'}`, mid, Y + HH - 14 * k, 15 * k, { align: 'center' }); }
      else if (b.wait) { const s = Math.ceil(RESORT.waitOf(S, b.wait.id, b.wait.g)); pill('', `${RIDE[b.wait.id].name}: ${s > 0 ? `next one in ${s} s` : 'here it is'}`, `${ci}: never mind`); } else if (b.near) { const R = RIDE[b.near.id]; pill(sq, b.near.hop ? `Hop on: ${R.name}` : `Ride ${R.name}`, b.near.hop ? '' : R.what); }
      const T = H.msg[b.human]; if (T) { H.text(T.text, mid, Y + HH * 0.3, 25 * k, { align: 'center', color: T.color }); T.time -= dt; if (T.time <= 0) H.msg[b.human] = null; } g.restore();
      function pill(key, text, small) { const z = 21 * k; H.text(key || ' ', 0, -99, z); const kw = key ? g.measureText(key).width + 20 * k : 0, tw = g.measureText(text).width, all = kw + tw + 34 * k, x = mid - all / 2, y = Y + HH - (small ? 74 : 56) * k; g.fillStyle = INK; g.globalAlpha = 0.92; g.beginPath(); g.roundRect(x - 8 * k, y, all + 10 * k, 40 * k, 20 * k); g.fill(); g.globalAlpha = 1; if (key) { g.fillStyle = '#ff3f97'; g.beginPath(); g.roundRect(x, y + 5 * k, kw, 30 * k, 15 * k); g.fill(); H.text(key, x + kw / 2, y + 27 * k, z, { align: 'center', w: 0.01 }); } H.text(text, x + kw + 12 * k, y + 27 * k, z, { w: 0.01 }); if (small) H.text(small, mid, Y + HH - 14 * k, 15 * k, { align: 'center' }); }
    }
    borders(); if (ps.length === 3) { const u = clamp(w / 1200, 0.6, 1.2); H.text('Flockland Resort', w * 0.75, h * 0.75, 30 * u, { align: 'center', color: '#ffd21f' }); }
  }
  /** The map in the corner: north is up, the rides are pink, and you are the arrow. */
  chart(b, x, y, k) {
    const g = this.hud.g, r = 60 * k, cx = x + r, cy = y - r, v = this.view[b.id], span = 150, [mx, mz] = onMap(v.x, v.z), P = drawMap(this.sim.map), s = r / (span / CELL / 2), q = r / span; g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = INK; g.fill(); g.clip(); g.drawImage(P, mx - r / s, mz - r / s, (r * 2) / s, (r * 2) / s, cx - r, cy - r, r * 2, r * 2); const dot = (px, pz, c, n) => { const dx = (px - v.x) * q, dz = (pz - v.z) * q; if (Math.hypot(dx, dz) > r) return; g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = 1.2 * k; g.beginPath(); g.arc(cx + dx, cy + dz, n * k, 0, 7); g.fill(); g.stroke(); };
    for (const R of RIDES) for (const [a, c] of R.gates) dot(a * K, c * K, '#ff3f97', 3.4); for (const o of this.view) if (o.id !== b.id) dot(o.x, o.z, this.sim.birds[o.id].color, 4); g.restore(); g.strokeStyle = '#ffc61a'; g.lineWidth = 2.5 * k; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.save(); g.translate(cx, cy); g.rotate(Math.PI - v.view); g.fillStyle = b.color; g.strokeStyle = CREAM; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(0, -7.5 * k); g.lineTo(5 * k, 6 * k); g.lineTo(-5 * k, 6 * k); g.closePath(); g.fill(); g.stroke(); g.restore();
  }
  dispose() { this.music.stop(); super.dispose(); }
}
void lerp;
