// What Flamingsketball looks like: hoops, a ball with a temper, and the city court of the party game. The hangouts borrow the hoop and the ball.
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { ARC, BALL, FLOOR, HOLE, RIM, hot } from './hoops.js';
import { playCam } from './hoopsCam.js';
import { INK, calmLand, canvas, crowd, floaters, mesh, paint, slab } from './setkit.js';

const { HX, CX, CZ } = FLOOR, box = (x, y, z) => new THREE.BoxGeometry(x, y, z), tube = (a, b, h, n = 14) => new THREE.CylinderGeometry(a, b, h, n);
/** One hoop on its post. Returns { g, swish(), update(dt) }. */
export function hoopKit(scene, h, { color = '#ff3f97', post = '#5b2a7d', reach = 2.6 } = {}) {
  const g = new THREE.Group(); g.position.set(h.x, 0, h.z); g.rotation.y = Math.atan2(h.dx, h.dz); scene.add(g);
  mesh(g, tube(0.2, 0.26, RIM + 1), paint(post), 0, (RIM + 1) / 2, reach); const arm = mesh(g, box(0.26, 0.26, reach - 0.9), paint(post), 0, RIM + 0.9, (reach + 0.9) / 2); void arm;
  const face = canvas(384, 256, (q, w, H) => { q.fillStyle = '#fff3d1'; q.fillRect(0, 0, w, H); q.lineWidth = 18; q.strokeStyle = color; q.strokeRect(9, 9, w - 18, H - 18); q.lineWidth = 12; q.strokeRect(w / 2 - 66, H - 128, 132, 92); ['#ffc61a', '#ff7a14', color].forEach((c, i) => { q.fillStyle = c; for (const x of [44, w - 44]) { q.beginPath(); q.arc(x, 52, 24 - i * 8, 0, 7); q.fill(); } }); });
  mesh(g, box(3.5, 2.3, 0.14), [0, 1, 2, 3, 4, 5].map((i) => (i > 3 ? new THREE.MeshStandardMaterial({ map: face, roughness: 0.6 }) : paint(INK))), 0, RIM + 1.05, 0.98);
  mesh(g, new THREE.TorusGeometry(HOLE + 0.08, 0.07, 10, 32).rotateX(Math.PI / 2), paint('#ff7a14', { emissive: '#ff7a14', emissiveIntensity: 0.45 }), 0, RIM, 0); mesh(g, box(0.3, 0.1, 0.32), paint('#ff7a14'), 0, RIM, 0.82);
  const cord = canvas(256, 128, (q, w, H) => { q.clearRect(0, 0, w, H); q.strokeStyle = '#ffffff'; q.lineWidth = 7; for (let i = -4; i < 14; i++) for (const k of [-1, 1]) { q.beginPath(); q.moveTo((i * w) / 8, 0); q.lineTo(((i + k * 2.2) * w) / 8, H); q.stroke(); } }); cord.wrapS = THREE.RepeatWrapping;
  const net = mesh(g, new THREE.CylinderGeometry(HOLE + 0.06, HOLE * 0.62, 1.15, 20, 1, true).translate(0, -0.575, 0), new THREE.MeshBasicMaterial({ map: cord, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide }), 0, RIM, 0, false); let puff = 0;
  return { g, swish() { puff = 1; }, update(dt, t) { puff *= Math.exp(-3.4 * dt); net.scale.set(1 + 0.3 * puff * Math.sin(t * 19), 1 + 0.32 * puff * Math.cos(t * 16), 1 + 0.3 * puff * Math.sin(t * 19)); } };
}
/** The ball, its shadow ring and its flames. view: smoothed birds, so a carried ball never lags behind the wing. */
export function ballKit(s, scene, ses) {
  const ball = mesh(scene, new THREE.SphereGeometry(BALL, 26, 18), paint('#ffffff', { roughness: 0.6, emissive: '#ff5a14', emissiveIntensity: 0.12, map: canvas(256, 128, (q, w, h) => { q.fillStyle = '#ff7a1f'; q.fillRect(0, 0, w, h); q.fillStyle = '#ff9a3d'; for (let i = 0; i < 4; i++) { q.beginPath(); q.ellipse(32 + i * 64, h / 2, 20, 46, 0, 0, 7); q.fill(); } q.strokeStyle = INK; q.lineWidth = 5; for (let i = 0; i < 4; i++) { q.beginPath(); q.moveTo(i * 64, 0); q.lineTo(i * 64, h); q.stroke(); } q.beginPath(); q.moveTo(0, h / 2); q.lineTo(w, h / 2); q.stroke(); }) }));
  const under = mesh(scene, new THREE.RingGeometry(0, 0.46, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: INK, transparent: true, opacity: 0.45, depthWrite: false }), 0, 0, 0, false), glow = mesh(scene, new THREE.RingGeometry(1.15, 1.42, 36).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.95, depthWrite: false }), 0, -9, 0, false); under.renderOrder = glow.renderOrder = 3; let burn = 0;
  return { ball, update(dt, t, view, film = null) {
    const o = film ?? s.ball, b = o.by >= 0 ? s.birds[o.by] : null, v = b && view[b.id]; ball.position.set(o.x + (v ? v.x - b.x : 0), o.y + (v ? v.y - b.y : 0), o.z + (v ? v.z - b.z : 0)); ball.rotation.set(o.roll * 1.6 + (b ? t * 5 : 0), o.roll * 0.4, 0);
    const y = Math.max(0, s.game.floor(s, o.x, o.z, b ?? { y: o.y })); under.position.set(ball.position.x, y + 0.07, ball.position.z); under.scale.setScalar(clamp(1.25 - o.y * 0.09, 0.5, 1.2)); glow.visible = !!b; if (v) glow.position.set(v.x, y + 0.08, v.z);
    const lit = o.last >= 0 && hot(s.birds[o.last]) ? 1 : 0, quick = o.mode === 'shot'; ball.material.emissiveIntensity = lit ? 0.75 : 0.12; for (burn += dt * (lit ? 80 : quick ? 40 : 5); burn > 1; burn--) { const r = () => Math.random() - 0.5; ses.fx.emit(ball.position.x + r() * 0.4, ball.position.y + 0.2, ball.position.z + r() * 0.4, r() * 1.4, 1.6 + Math.random() * 2, r() * 1.4, Math.random() > 0.4 ? 0xff7a14 : 0xffd21f, lit ? 0.55 : 0.32, -3); }
    if (ses.models) view.forEach((q, i) => { const c = film ? q : s.birds[i], m = ses.models[i]; if (!m || s.phase === 'done') return; const up = c.aim || c.slam || c.up || c.hands > 0, wideOut = c.planted > 0 || c.screen || c.hands < 0 || (c.guarding && o.by !== c.id), tail = c.reachAt && s.time - c.reachAt < 0.28; if (up) for (const w of m.wings) { w.g.rotation.set(2.05, w.side * 0.3, 0); w.g.scale.set(1, 1.2, 1.7); } else if (wideOut && !tail) { for (const w of m.wings) { w.g.rotation.set(0.35, w.side * 1.1, 0); w.g.scale.set(1, 1.1, 1.5); } } else if (tail || o.by === c.id) { const w = m.wings.find((x) => x.side < 0 === (c.hand ?? 1) > 0).g; w.rotation.set(tail ? -1.7 : -1.15 + 0.4 * Math.cos(o.t * 6.9), Math.PI, 0); w.scale.set(1, 1.1, tail ? 1.9 : 1.4); } });
  } };
}
/** Painted hardwood. The flower in the middle stays quiet: bright petals flicker when the camera runs over them. full: two halves; otherwise one half with its hoop at +z. */
export const boards = (w, d, A, B, full = true) => canvas(Math.round(w * 50), Math.round(d * 50), (g, W, H) => {
  const line = full ? '#c3a6d8' : '#fff3d1';   // white lines flicker when the camera runs over them
  const k = 50, X = (x) => W / 2 + x * k, Y = (z) => H / 2 + z * k; g.fillStyle = A; g.fillRect(0, 0, W, H); g.fillStyle = B; if (full) g.fillRect(W / 2, 0, W / 2, H); g.globalAlpha = 0.12; g.fillStyle = '#ffffff'; for (let i = 0; i < H / 50; i += 2) g.fillRect(0, i * 50, W, 50); g.globalAlpha = 1; g.lineWidth = full ? 8 : 9; g.strokeStyle = line;
  const half = (cx, cz, a) => { g.save(); g.translate(X(cx), Y(cz)); g.rotate(a); (full ? ['#e23d8a', '#e8622a', '#ea8f35'] : ['#ff3f97', '#ff7a14', '#ffc61a']).forEach((c, i) => { g.fillStyle = c; g.beginPath(); g.arc(0, 0, (full ? 6.2 - i * 1.7 : 4.6 - i * 1.25) * k, 0, 7); g.fill(); }); g.beginPath(); g.arc(0, 0, (full ? FLOOR.ARC : ARC) * k, 0, 7); g.stroke(); if (full) { g.strokeRect(-FLOOR.KEYW * k, -FLOOR.KEYD * k, FLOOR.KEYW * 2 * k, (FLOOR.KEYD + CX - HX) * k); g.beginPath(); g.arc(0, -FLOOR.KEYD * k, 2.4 * k, Math.PI, 0); g.stroke(); } else g.strokeRect(-2.4 * k, -5.6 * k, 4.8 * k, 9 * k); g.restore(); };
  g.save(); g.beginPath(); if (full) { const e = (w - CX * 2) / 2, f = (d - CZ * 2) / 2; g.rect(e * k, f * k, W - 2 * e * k, H - 2 * f * k); } else g.rect(0.4 * k, 0.4 * k, W - 0.8 * k, H - 0.8 * k); g.clip(); if (full) { half(HX, 0, Math.PI / 2); half(-HX, 0, -Math.PI / 2); g.beginPath(); g.moveTo(W / 2, 0); g.lineTo(W / 2, H); g.stroke(); g.fillStyle = '#5b2a7d'; g.beginPath(); g.arc(W / 2, H / 2, 3.1 * k, 0, 7); g.fill(); g.stroke(); for (let i = 0; i < 8; i++) { g.save(); g.translate(W / 2, H / 2); g.rotate((i * Math.PI) / 4); g.fillStyle = i % 2 ? '#7d4a9e' : '#8f4a92'; g.beginPath(); g.ellipse(0, -1.6 * k, 0.5 * k, 1 * k, 0, 0, 7); g.fill(); g.restore(); } } else half(0, d / 2 - 3.4, 0); g.restore(); g.strokeStyle = line; if (full) g.strokeRect(((w - CX * 2) / 2) * k, ((d - CZ * 2) / 2) * k, CX * 2 * k, CZ * 2 * k); else g.strokeRect(0.4 * k, 0.4 * k, W - 0.8 * k, H - 0.8 * k);
});

/** A club shirt with a number, worn over whatever the bird has on. */
function shirt(model, club, n) {
  const art = canvas(512, 256, (g, w, h) => { g.fillStyle = club.color; g.fillRect(0, 0, w, h); g.fillStyle = club.trim; g.fillRect(0, h * 0.8, w, 14); g.fillRect(0, h * 0.13, w, 12); g.font = 'bold 118px "Arial Rounded MT Bold",system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 14; g.strokeStyle = club.trim; g.fillStyle = INK; for (const x of [0, 0.25, 0.5, 0.75, 1]) { g.strokeText(n, w * x, h * 0.47); g.fillText(n, w * x, h * 0.47); } });
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 28, 18), paint('#ffffff', { map: art, roughness: 0.7 })); m.scale.set(0.462, 0.478, 0.55); m.position.set(0, 0.012, 0.02); m.castShadow = true; model.hull.add(m);
}
/** Remembers the last few seconds, keeps the best play of each period, and shows it again in the break. */
function filmOf(s, ses) {
  const tape = [], now = { clip: null, rate: 0, due: 0, seen: 0, text: '' }; let head = 0;
  return {
    /** Swaps the birds on screen for how they stood back then. Returns the ball of that moment, or null when nothing is showing. */
    run(dt, view) {
      if (s.phase === 'play' && !(s.pause > 0)) {
        head = 0; tape.push({ t: s.time, birds: view.map((v, i) => ({ x: v.x, y: v.y, z: v.z, psi: v.psi, stride: v.stride, speed: v.speed, grounded: v.grounded, airTime: v.airTime, hand: v.hand, up: !!(s.birds[i].aim || s.birds[i].slam) })), ball: { x: s.ball.x, y: s.ball.y, z: s.ball.z, roll: s.ball.roll, t: s.ball.t, by: s.ball.by, last: s.ball.last, mode: s.ball.mode } }); while (tape.length && s.time - tape[0].t > 3.2) tape.shift();
        const R = s.reel; if (R && R.t !== now.seen && R.rate >= now.rate && s.time - R.t > 0.6) { now.seen = R.t; now.rate = R.rate; now.clip = tape.filter((f) => f.t > R.t - 1.9); now.text = `${s.birds[R.by].name}, ${s.clubs[s.birds[R.by].team].nick}`; now.at = { x: s.ball.x }; } return null;
      }
      const C = now.clip; if (!(s.pause > 0) || !C || C.length < 20 || now.rate < 2.9) { if (!(s.pause > 0)) now.rate = 0; return null; } head += dt * 0.62; const t = C[0].t + head; if (t >= C.at(-1).t) { now.clip = null; now.rate = 0; return null; } let i = C.findIndex((f) => f.t > t); i = Math.max(1, i); const a = C[i - 1], b = C[i], u = clamp((t - a.t) / Math.max(1e-4, b.t - a.t), 0, 1), mix = (p, q) => p + (q - p) * u;
      a.birds.forEach((p, k) => { const q = b.birds[k]; Object.assign(view[k], p, { x: mix(p.x, q.x), y: mix(p.y, q.y), z: mix(p.z, q.z), stride: mix(p.stride, q.stride) }); }); const h = a.ball, e = b.ball; return (now.ball = { ...h, x: mix(h.x, e.x), y: mix(h.y, e.y), z: mix(h.z, e.z) });
    },
    showing: () => (s.pause > 0 && now.ball && now.clip ? now : null), over() { now.ball = null; if (!(s.pause > 0)) now.rate = Math.min(now.rate, now.clip ? now.rate : 0); },
  };
}

export function hoopsSet(s, scene, ses) {
  calmLand(ses, '#4a3a86', '#54439a'); const W = 50.6, D = 29; slab(scene, W, D, paint('#ffffff', { map: boards(W, D, '#2a8f9e', '#7a4bc8'), roughness: 0.55 }), paint(INK));
  const kits = [{ x: HX, z: 0, dx: 1, dz: 0 }, { x: -HX, z: 0, dx: -1, dz: 0 }].map((h, i) => hoopKit(scene, h, { color: i ? '#35c4ff' : '#ff3f97', reach: 3.2 })), ball = ballKit(s, scene, ses), seats = [];
  for (let j = 0; j < 4; j++) { mesh(scene, box(46.4, 1.2 + j * 1.3, 2.3), paint(j % 2 ? '#7a4be0' : '#5b2a7d'), 0, (1.2 + j * 1.3) / 2 - 0.4, 16.9 + j * 2.3); for (let i = 0; i < 24; i++) seats.push([-22.1 + i * 1.92 + (j % 2) * 0.5, 0.8 + j * 1.3, 16.9 + j * 2.3, 0, (i * 7 + j * 13) % 11]); }
  // seats behind both hoops, and along the near side for the camera behind the play
  const stand = (rows, n, x, z, a) => { const g = new THREE.Group(), list = [], s1 = Math.sin(a), c1 = Math.cos(a); scene.add(g); for (let j = 0; j < rows; j++) { const out = j * 2.3, m = mesh(g, box(n * 1.92 + 0.8, 1.2 + j * 1.3, 2.3), paint(j % 2 ? '#7a4be0' : '#5b2a7d'), x + s1 * out, (1.2 + j * 1.3) / 2 - 0.4, z + c1 * out); m.rotation.y = a; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * 1.92; list.push([x + s1 * out + c1 * u, 0.8 + j * 1.3, z + c1 * out - s1 * u, a, (i * 7 + j * 13) % 11]); } } return { g, fans: crowd(g, list) }; };
  const ends = [stand(3, 13, 28.3, 0, Math.PI / 2), stand(3, 13, -28.3, 0, -Math.PI / 2)], near = stand(3, 22, 0, -17.1, Math.PI), cam = playCam(s, () => ses.humans.map((b) => b.id)), low = () => ses.settings.court !== 'side'; near.g.visible = false;
  /** Whatever stands between the camera and the court gives way: the hoop it looks past, the seats it stands in, and birds right under the lens that would only flicker by. */
  const clearWay = (e) => { const [x, , z] = e.p, dx = e.l[0] - x, dz = e.l[2] - z, k = dx / Math.hypot(dx, dz); [1, -1].forEach((d, i) => { const in1 = e.cut && x * d > HX - 5 && k * d < 0; kits[i].g.visible = !in1; ends[i].g.visible = !(e.cut && x * d > HX + 1 && k * d < 0.1); }); near.g.visible = !!e.cut; if (e.cut) ses.view.forEach((v, i) => { if (s.birds[i].human >= 0 && s.birds[i].human < 4 || s.ball.by === i || (v.x - x) * k > 9.5) return; ses.models[i].root.visible = ses.discs[i].visible = false; }); };
  const fans = crowd(scene, seats), film = filmOf(s, ses), posts = paint('#ffc61a'); for (const x of [-24, 24]) { mesh(scene, tube(0.22, 0.3, 13), posts, x, 6, 26); mesh(scene, box(4.6, 2, 0.6), new THREE.MeshBasicMaterial({ color: '#fff3d1' }), x, 13, 25.8, false); } floaters(scene, [[-42, 0, 30, 1.7], [42, 0, 30, 1.7], [-28, 2, 50, 1.6], [28, 2, 50, 1.6]]); let joy = 0, shot = null; const dress = (i) => { const b = s.birds[i]; shirt(ses.models[i], s.clubs[b.team], ((b.who * 17 + b.name.length * 5) % 89) + 1); }; s.birds.forEach((b, i) => dress(i));
  return { dress, film(dt, view) { view.forEach((v) => { if (v.spin > 0) v.psi += v.spinBy * (1 - v.spin / 0.4) * Math.PI * 2; }); shot = film.run(dt, view); if (!shot) film.over(); }, showing: film.showing,
   /** The replay camera waits by the hoop. Running along would drag the bright crowd past behind the play, and flicker. */
   eye(dt, aspect) { const c = low() ? cam.aim(dt, ses.view, aspect) : null, at = shot && Math.sign(film.showing()?.at.x ?? shot.x) * HX, e = shot ? { p: [at * 0.56, 5, -14.6], l: [at * 0.76 + clamp(shot.x - at, -10, 10) * 0.14, 2.9, 0.6], fov: 48, rate: 3 } : c ?? s.game.eye(s); clearWay(e); return e; },
   sticks: (players, dt) => (low() ? cam.sticks(players, ses.humans.map((b) => b.human), dt) : players), stickYaw: (i) => (low() ? cam.of(i) : 0),
   mark(m) { if (m.sound === 'swish' || m.sound === 'slam') { kits[m.x > 0 ? 0 : 1].swish(); joy = m.sound === 'slam' ? 1.3 : 1; } }, update(dt, t, view) { joy = s.phase === 'done' ? 1 : Math.max(0.12, joy - dt * 0.45); for (const f of [fans, ends[0].fans, ends[1].fans]) f(t, joy); if (near.g.visible) near.fans(t, joy); kits.forEach((k) => k.update(dt, t)); ball.update(dt, t, view, shot); } };
}
