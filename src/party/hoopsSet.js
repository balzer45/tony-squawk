// What Flamingsketball looks like: hoops, a ball with a temper, and the city court of the party game. The hangouts borrow the hoop and the ball.
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { ARC, BALL, CX, CZ, HOLE, HX, RIM, carries, hot } from './hoops.js';
import { INK, calmLand, canvas, crowd, floaters, mesh, paint, slab } from './setkit.js';

const box = (x, y, z) => new THREE.BoxGeometry(x, y, z), tube = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
/** One hoop on its post. Returns { swish(), update(dt) }. */
export function hoopKit(scene, h, { color = '#ff3f97', post = '#5b2a7d', reach = 2.6 } = {}) {
  const g = new THREE.Group(); g.position.set(h.x, 0, h.z); g.rotation.y = Math.atan2(h.dx, h.dz); scene.add(g);
  mesh(g, tube(0.2, 0.26, RIM + 1), paint(post), 0, (RIM + 1) / 2, reach); const arm = mesh(g, box(0.26, 0.26, reach - 0.9), paint(post), 0, RIM + 0.9, (reach + 0.9) / 2); void arm;
  const face = canvas(384, 256, (q, w, H) => { q.fillStyle = '#fff3d1'; q.fillRect(0, 0, w, H); q.lineWidth = 18; q.strokeStyle = color; q.strokeRect(9, 9, w - 18, H - 18); q.lineWidth = 12; q.strokeRect(w / 2 - 66, H - 128, 132, 92); ['#ffc61a', '#ff7a14', color].forEach((c, i) => { q.fillStyle = c; for (const x of [44, w - 44]) { q.beginPath(); q.arc(x, 52, 24 - i * 8, 0, 7); q.fill(); } }); });
  mesh(g, box(3.5, 2.3, 0.14), [0, 1, 2, 3, 4, 5].map((i) => (i > 3 ? new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }) : paint(INK))), 0, RIM + 1.05, 0.98);
  mesh(g, new THREE.TorusGeometry(HOLE + 0.08, 0.07, 10, 32).rotateX(Math.PI / 2), paint('#ff7a14', { emissive: '#ff7a14', emissiveIntensity: 0.45 }), 0, RIM, 0); mesh(g, box(0.3, 0.1, 0.32), paint('#ff7a14'), 0, RIM, 0.82);
  const cord = canvas(256, 128, (q, w, H) => { q.clearRect(0, 0, w, H); q.strokeStyle = '#ffffff'; q.lineWidth = 7; for (let i = -4; i < 14; i++) for (const k of [-1, 1]) { q.beginPath(); q.moveTo((i * w) / 8, 0); q.lineTo(((i + k * 2.2) * w) / 8, H); q.stroke(); } }); cord.wrapS = THREE.RepeatWrapping;
  const net = mesh(g, new THREE.CylinderGeometry(HOLE + 0.06, HOLE * 0.62, 1.15, 20, 1, true).translate(0, -0.575, 0), new THREE.MeshBasicMaterial({ map: cord, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }), 0, RIM, 0, false); let puff = 0;
  return { swish() { puff = 1; }, update(dt, t) { puff *= Math.exp(-3.4 * dt); net.scale.set(1 + 0.3 * puff * Math.sin(t * 19), 1 + 0.32 * puff * Math.cos(t * 16), 1 + 0.3 * puff * Math.sin(t * 19)); } };
}
/** The ball, its shadow ring and its flames. view: smoothed birds, so a carried ball never lags behind the wing. */
export function ballKit(s, scene, ses) {
  const ball = mesh(scene, new THREE.SphereGeometry(BALL, 26, 18), paint('#ffffff', { roughness: 0.6, emissive: '#ff5a14', emissiveIntensity: 0.12, map: canvas(256, 128, (q, w, h) => { q.fillStyle = '#ff7a1f'; q.fillRect(0, 0, w, h); q.fillStyle = '#ff9a3d'; for (let i = 0; i < 4; i++) { q.beginPath(); q.ellipse(32 + i * 64, h / 2, 20, 46, 0, 0, 7); q.fill(); } q.strokeStyle = INK; q.lineWidth = 5; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(i * 64, 0); q.lineTo(i * 64, h); q.stroke(); } q.beginPath(); q.moveTo(0, h / 2); q.lineTo(w, h / 2); q.stroke(); }) }));
  const under = mesh(scene, new THREE.RingGeometry(0, 0.46, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.45, depthWrite: false }), 0, 0, 0, false), glow = mesh(scene, new THREE.RingGeometry(1.15, 1.42, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.95, depthWrite: false }), 0, -9, 0, false); under.renderOrder = glow.renderOrder = 3; let burn = 0;
  return { ball, update(dt, t, view) {
    const o = s.ball, b = o.by >= 0 ? s.birds[o.by] : null, v = b && view[b.id]; ball.position.set(o.x + (v ? v.x - b.x : 0), o.y + (v ? v.y - b.y : 0), o.z + (v ? v.z - b.z : 0)); ball.rotation.set(o.roll * 1.6 + (b ? t * 5 : 0), o.roll * 0.4, 0);
    const y = Math.max(0, s.game.floor(s, o.x, o.z, b ?? { y: o.y })); under.position.set(ball.position.x, y + 0.07, ball.position.z); under.scale.setScalar(clamp(1.25 - o.y * 0.09, 0.5, 1.2)); glow.visible = !!b; if (v) glow.position.set(v.x, y + 0.08, v.z);
    const lit = o.last >= 0 && hot(s.birds[o.last]) ? 1 : 0, quick = o.mode === 'shot'; ball.material.emissiveIntensity = lit ? 0.75 : 0.12; for (burn += dt * (lit ? 80 : quick ? 40 : 5); burn > 1; burn--) { const r = () => Math.random() - 0.5; ses.fx.emit(ball.position.x + r() * 0.4, ball.position.y + 0.2, ball.position.z + r() * 0.4, r() * 1.4, 1.6 + Math.random() * 2, r() * 1.4, Math.random() > 0.4 ? 0xff7a14 : 0xffd21f, lit ? 0.55 : 0.32, -3); }
    if (ses.models) view.forEach((q, i) => { const c = s.birds[i], m = ses.models[i]; if (!m || s.phase === 'done') return; const up = c.aim || c.slam, tail = c.reachAt && s.time - c.reachAt < 0.28; if (up) for (const w of m.wings) { w.g.rotation.set(2.05, w.side * 0.3, 0); w.g.scale.set(1, 1.2, 1.7); } else if (tail || carries(s, c)) { const w = m.wings.find((x) => x.side < 0).g; w.rotation.set(tail ? -1.7 : -1.15 + 0.4 * Math.cos(o.t * 6.9), Math.PI, 0); w.scale.set(1, 1.1, tail ? 1.9 : 1.4); } });
  } };
}
/** Painted hardwood, seen from either long side. full: two halves; otherwise one half with its hoop at +z. */
export const boards = (w, d, A, B, full = true) => canvas(Math.round(w * 50), Math.round(d * 50), (g, W, H) => {
  const k = 50, X = (x) => W / 2 + x * k, Y = (z) => H / 2 + z * k; g.fillStyle = A; g.fillRect(0, 0, W, H); g.fillStyle = B; if (full) g.fillRect(W / 2, 0, W / 2, H); g.globalAlpha = 0.12; g.fillStyle = '#ffffff'; for (let i = 0; i < H / 50; i += 2) g.fillRect(0, i * 50, W, 50); g.globalAlpha = 1; g.lineWidth = 9; g.strokeStyle = '#fff3d1';
  const half = (cx, cz, a) => { g.save(); g.translate(X(cx), Y(cz)); g.rotate(a); ['#ff3f97', '#ff7a14', '#ffc61a'].forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, (4.6 - i * 1.25) * k, 0, 7); g.fill(); }); g.beginPath(); g.arc(0, 0, ARC * k, 0, 7); g.stroke(); g.strokeRect(-2.4 * k, -5.6 * k, 4.8 * k, 9 * k); g.restore(); };
  g.save(); g.beginPath(); if (full) { const e = (w - CX * 2) / 2, f = (d - CZ * 2) / 2; g.rect(e * k, f * k, W - 2 * e * k, H - 2 * f * k); } else g.rect(0.4 * k, 0.4 * k, W - 0.8 * k, H - 0.8 * k); g.clip(); if (full) { half(HX, 0, Math.PI / 2); half(-HX, 0, -Math.PI / 2); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.fillStyle = '#5b2a7d'; g.beginPath(); g.arc(W / 2, H / 2, 2.2 * k, 0, 7); g.fill(); g.stroke(); for (let i = 0; i < 8; i++) { g.save(); g.translate(W / 2, H / 2); g.rotate((i * Math.PI) / 4); g.fillStyle = i % 2 ? '#ffc61a' : '#ff8fb8'; g.beginPath(); g.ellipse(0, -1.15 * k, 0.36 * k, 0.72 * k, 0, 0, 7); g.fill(); g.restore(); } } else half(0, d / 2 - 3.4, 0); g.restore(); g.strokeStyle = '#fff3d1'; if (full) g.strokeRect(((w - CX * 2) / 2) * k, ((d - CZ * 2) / 2) * k, CX * 2 * k, CZ * 2 * k); else g.strokeRect(0.4 * k, 0.4 * k, W - 0.8 * k, H - 0.8 * k);
});

export function hoopsSet(s, scene, ses) {
  calmLand(ses, '#4a3a86', '#54439a'); const W = 37, D = 21.6; slab(scene, W, D, paint('#ffffff', { map: boards(W, D, '#2a8f9e', '#7a4bc8'), roughness: 0.55 }), paint(INK));
  const kits = [{ x: HX, z: 0, dx: 1, dz: 0 }, { x: -HX, z: 0, dx: -1, dz: 0 }].map((h, i) => hoopKit(scene, h, { color: i ? '#35c4ff' : '#ff3f97', reach: 3.2 })), ball = ballKit(s, scene, ses), seats = [];
  for (let j = 0; j < 4; j++) { mesh(scene, box(33, 1.2 + j * 1.3, 2.3), paint(j % 2 ? '#7a4be0' : '#5b2a7d'), 0, (1.2 + j * 1.3) / 2 - 0.4, 13.2 + j * 2.3); for (let i = 0; i < 17; i++) seats.push([-15.4 + i * 1.92 + (j % 2) * 0.5, 0.8 + j * 1.3, 13.2 + j * 2.3, 0, (i * 7 + j * 13) % 11]); }
  const fans = crowd(scene, seats), posts = paint('#ffc61a'); for (const x of [-17, 17]) { mesh(scene, tube(0.22, 0.3, 13), posts, x, 6, 22); mesh(scene, box(4.6, 2, 0.6), new THREE.MeshBasicMaterial({ color: '#fff3d1' }), x, 13, 21.8, false); } floaters(scene, [[-34, 0, 26, 1.7], [34, 0, 26, 1.7], [-24, 2, 46, 1.6], [24, 2, 46, 1.6]]); let joy = 0;
  return { mark(m) { if (m.sound === 'swish' || m.sound === 'slam') { kits[m.x > 0 ? 0 : 1].swish(); joy = m.sound === 'slam' ? 1.3 : 1; } }, update(dt, t, view) { joy = s.phase === 'done' ? 1 : Math.max(0.12, joy - dt * 0.45); fans(t, joy); kits.forEach((k) => k.update(dt, t)); ball.update(dt, t, view); } };
}
