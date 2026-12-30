// What The Beakiful Game looks like: mown stripes, sharp white lines, goals with nets that bulge, corner flags, shirts with numbers, and stands on every side except the one the camera looks in from.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { merged } from '../render/gear.js';
import { point } from './hoopsFlair.js';
import { shirt } from './hoopsSet.js';
import { BALL, GH, GW, dir } from './pitch.js';
import { deep, hue, sideName } from './teams.js';
import { INK, calmLand, canvas, crowd, floaters, mesh, paint } from './setkit.js';
import { wingHandsHold } from './wingReach.js';

const PI = Math.PI, { sin, cos, abs, max, min } = Math, ease = (t) => 1 - (1 - t) ** 3, c01 = (v) => clamp(v, 0, 1);
const both = (o, u, f) => (k) => point(k, o, u, f);
const KEEPERS = [{ color: '#d8ff3a', trim: '#2a0d3f' }, { color: '#ffa61a', trim: '#2a0d3f' }];

/** How a bird holds itself: v is the bird as it is drawn, in a replay too. */
export function poseOf(s, v, t) {
  if (v.fallen > 0) { const k = c01(v.fallen / 0.3); return { flip: 1.35 * k, up: 0.02, hip: (q) => 0.4 * q, knee: () => 0.5, wing: both(1, 0.3, 0.6) }; }
  if (v.dT >= 0) { const k = ease(c01(v.dT / 0.24)), way = -v.dS * dir(s, v.team), high = c01(v.dY / 3.2), end = c01((v.dT - 0.8) / 0.3); return { wheel: -way * 1.35 * k * (1 - end), dx: way * 0.5 * k * (1 - end), up: (0.15 + high * 1.1) * k * (1 - c01((v.dT - 0.5) / 0.3)), hip: (q) => (q === way ? -0.35 : 0.8), knee: (q) => (q === way ? 0.15 : 1.1), wing: (q) => point(q, 0.25, 1, 0.12), reach: 1.75, arms: k * (1 - end) }; }
  if (v.lT >= 0) { const k = ease(c01(v.lT / 0.12)); return v.lS ? { flip: -0.95 * k, up: -0.62 * k, hip: (q) => (q > 0 ? 1.15 : 0.35) * k, knee: (q) => (q > 0 ? 0.02 : 1.5) * k, wing: both(0.9, -0.1, -0.7), arms: k, neck: (q) => [0, 0.05 * q, 0.35 * q * k] } : { pitch: 0.25 * k, up: -0.2 * k, hip: (q) => (q > 0 ? 1.1 : -0.3) * k, knee: (q) => (q > 0 ? 0.05 : 0.7) * k, wing: both(0.8, 0.1, -0.4), arms: k * 0.8 }; }
  if (v.kickT > 0) {
    if (v.kickK === 'head') { const u = c01(1 - v.kickT / 0.4), snap = sin(u * PI); return { pitch: lerp(-0.45, 0.65, ease(u)), hip: (q) => -0.3 + 0.2 * q, knee: () => 0.9 * snap, wing: both(0.9, 0.35, -0.3), neck: (q) => [0, 0.1 * q, lerp(-0.4, 0.6, ease(u)) * q], head: [lerp(-0.4, 0.7, ease(u)), 0, 0] }; }
    const u = c01(1 - v.kickT / 0.34), leg = u < 0.12 ? -0.9 : lerp(-0.6, 1.55, ease(c01((u - 0.1) / 0.35))) * (1 - 0.6 * c01((u - 0.6) / 0.4)), out = 1 - c01((u - 0.7) / 0.3); return { pitch: -0.22 * out, twist: -0.35 * sin(u * PI), hipShare: out, kneeShare: out, hip: (q) => (q > 0 ? leg : -0.15), knee: (q) => (q > 0 ? (u < 0.12 ? 1.3 : 0.08) : 0.3), wing: (q) => point(q, 1, 0.35, q > 0 ? -0.7 : 0.7), arms: out };
  }
  const o = s.ball, Q = s.play === 'set' ? s.set : null; if (o.by === v.id && o.hand) return { wing: (q) => point(q, 0.05, 0.05, 1), arms: 1, legs: 0 };
  if (Q?.k === 'throw' && Q.id === v.id) return { pitch: -0.25, wing: (q) => point(q, 0.12, 1, -0.1), reach: 1.4 };
  if (v.joy > 0) return { up: 0.45 * abs(sin(t * 7 + v.id)), wing: both(0.55, 1, 0.2 + 0.3 * sin(t * 13 + v.id)), neck: (q) => [0, 0.2 * q, 0] };
  if (v.trickT > 0) return { roll: 0.32 * (v.trick === 2 ? sin(v.trickT * 18) : 0.4), wing: both(0.9, 0.2, 0), arms: 0.7 };
  if (v.seat === 0 && s.play !== 'dead' && o.x * -dir(s, v.team) > 12) return { up: -0.2, wing: both(0.85, -0.1, 0.6), legs: 0, arms: 0.85 };
  if (v.shield) return { up: -0.14, legs: 0, wing: both(1, 0, -0.35), arms: 0.9 }; if (v.contain) return { up: -0.18, legs: 0, wing: both(0.9, -0.15, 0.2), arms: 0.7 };
  return null;
}

export function pitchSet(s, scene, ses) {
  calmLand(ses, '#3b2a78', '#46338a'); const F = s.F, { HL, HW } = F, flat = (w, d, x, z, y = 0) => new THREE.PlaneGeometry(w, d).rotateX(-PI / 2).translate(x, y, z), lay = (geo, color, y) => { const m = mesh(scene, geo, paint(color, { roughness: 0.95 }), 0, y, 0); m.castShadow = false; return m; };
  // grass in bands across the field, a darker apron around it
  lay(flat(HL * 2 + 18, HW * 2 + 16, 0, 0), '#2f8a56', -0.04); const n = F.HL > 45 ? 18 : 12, w = (HL * 2) / n, a = [], b = []; for (let i = 0; i < n; i++) (i % 2 ? a : b).push(['#ffffff', flat(w, HW * 2, -HL + w * (i + 0.5), 0)]); lay(merged(a), '#44a463', 0); lay(merged(b), '#50b36f', 0);
  // every line is a strip of its own, so it stays sharp from anywhere
  const L = [], T = 0.2, bar = (x0, z0, x1, z1) => L.push(['#ffffff', flat(abs(x1 - x0) + T, abs(z1 - z0) + T, (x0 + x1) / 2, (z0 + z1) / 2)]), arc = (x, z, r, from, len, k = 48) => L.push(['#ffffff', new THREE.RingGeometry(r - T / 2, r + T / 2, k, 1, from, len).rotateX(-PI / 2).translate(x, 0, z)]), dot = (x, z) => L.push(['#ffffff', new THREE.CircleGeometry(0.28, 18).rotateX(-PI / 2).translate(x, 0, z)]);
  bar(-HL, -HW, HL, -HW); bar(-HL, HW, HL, HW); bar(0, -HW, 0, HW); arc(0, 0, F.ring, 0, PI * 2, 72); dot(0, 0); for (const k of [-1, 1]) { const X = k * HL; bar(X, -HW, X, HW); for (const [d, z] of [[F.box, F.wide], [F.small, GW + F.small]]) { bar(X, -z, X - k * d, -z); bar(X, z, X - k * d, z); bar(X - k * d, -z, X - k * d, z); } dot(k * (HL - F.spot), 0); const e = Math.acos((F.box - F.spot) / F.ring); arc(k * (HL - F.spot), 0, F.ring, k > 0 ? PI - e : -e, e * 2, 24); for (const q of [-1, 1]) arc(X, q * HW, 1, k > 0 ? (q > 0 ? PI / 2 : PI) : q > 0 ? 0 : -PI / 2, PI / 2, 12); }
  lay(merged(L), '#fffdf2', 0.02);
  // goals: white frame, a net on every side of it, and a push in the net where the ball went in
  const web = canvas(256, 256, (g) => { g.clearRect(0, 0, 256, 256); g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 5; for (let i = 0; i <= 256; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); } }); web.wrapS = web.wrapT = THREE.RepeatWrapping; web.repeat.set(1, 1); const cord = new THREE.MeshBasicMaterial({ map: web, transparent: true, opacity: 0.62, side: THREE.DoubleSide, depthWrite: false }), D = 2.2, frame = paint('#ffffff', { roughness: 0.35 }), pole = (x, y, z, len, turn) => mesh(scene, new THREE.CylinderGeometry(0.13, 0.13, len, 14).rotateX(turn), frame, x, y, z);
  const tile = (geo, u, v) => { const q = geo.attributes.uv; for (let i = 0; i < q.count; i++) q.setXY(i, q.getX(i) * u, q.getY(i) * v); return geo; }, nets = [-1, 1].map((k) => { const X = k * HL; for (const z of [-GW, GW]) pole(X, GH / 2, z, GH, 0); pole(X, GH, 0, GW * 2 + 0.26, PI / 2); const back = tile(new THREE.PlaneGeometry(GW * 2, GH, 16, 8), GW * 1.1, GH * 0.55).rotateY(-k * PI / 2), top = tile(new THREE.PlaneGeometry(D, GW * 2), D * 0.55, GW * 1.1).rotateX(-PI / 2), side = tile(new THREE.PlaneGeometry(D, GH), D * 0.55, GH * 0.55), add = (g, x, y, z) => { const m = new THREE.Mesh(g, cord); m.position.set(x, y, z); m.renderOrder = 4; scene.add(m); return m; }; add(top, X + k * D / 2, GH, 0); for (const z of [-GW, GW]) add(side, X + k * D / 2, GH / 2, z); const m = add(back, X + k * D, GH / 2, 0); return { m, k, rest: Float32Array.from(m.geometry.attributes.position.array), push: 0, z: 0, y: 1 }; });
  const flags = []; for (const x of [-HL, HL]) for (const z of [-HW, HW]) { mesh(scene, new THREE.CylinderGeometry(0.05, 0.05, 1.7, 8), frame, x, 0.85, z); const f = mesh(scene, new THREE.PlaneGeometry(0.8, 0.5, 6, 1).translate(0.4, 0, 0), paint('#ff3f97', { side: THREE.DoubleSide }), x, 1.4, z, false); flags.push(f); }
  // boards with flowers, stands behind them on three sides; the side of the camera stays open, with only the two benches
  const boards = canvas(2048, 96, (g, W, H) => { g.fillStyle = '#2f1a55'; g.fillRect(0, 0, W, H); const c = ['#ff4fb0', '#ffc61a', '#12b5a6', '#ff7a14'], words = ['SHRIMP COLA', 'ONE LEG AIRLINES', 'BEAKFAST CLUB', 'POND & SONS']; g.font = '52px "Arial Rounded MT Bold",system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; words.forEach((t, i) => { const x = (i + 0.5) * (W / 4); g.fillStyle = c[i]; g.fillText(t, x, H / 2 + 3); g.beginPath(); g.arc(x + W / 8, H / 2, 16, 0, 7); g.fill(); }); }); boards.wrapS = THREE.RepeatWrapping; const strip = (len, x, z, turn) => { const m = mesh(scene, tile(new THREE.PlaneGeometry(len, 1.15), max(1, Math.round(len / 40)), 1), paint('#ffffff', { map: boards, side: THREE.DoubleSide }), x, 0.58, z); m.rotation.y = turn; m.castShadow = false; }; strip(HL * 2 + 10, 0, HW + 5, PI); for (const k of [-1, 1]) for (const q of [-1, 1]) strip(HW - GW - 1, k * (HL + 5.4), q * (HW + GW + 1) / 2 , -k * PI / 2);
  const step = ['#5b2a7d', '#7a4be0'], bench = [[], []], seats = [], rows = 7; for (let j = 0; j < rows; j++) { const h = 1.4 + j * 1.6, z = HW + 8 + j * 2.8; bench[j % 2].push(['#ffffff', new THREE.BoxGeometry(HL * 2 + 16, h, 2.8).translate(0, h / 2, z)]); const m = Math.round(HL * 0.62); for (let i = 0; i < m; i++) seats.push([-HL - 5 + ((i + 0.5 + (j % 2) * 0.4) / m) * (HL * 2 + 10), h, z, 0, (i * 7 + j * 13) % 11]); if (j < 5) for (const k of [-1, 1]) { const x = k * (HL + 9 + j * 2.8), len = HW * 2 - 8; bench[j % 2].push(['#ffffff', new THREE.BoxGeometry(2.8, h * 0.85, len).translate(x, h * 0.425, 6)]); const c = Math.round(len / 3.2); for (let i = 0; i < c; i++) seats.push([x, h * 0.85, 6 - len / 2 + ((i + 0.5 + (j % 2) * 0.4) / c) * len, k * PI / 2, (i * 5 + j * 3) % 11]); } }
  bench.forEach((q, i) => mesh(scene, merged(q), paint(step[i]), 0, 0, 0)); const fans = crowd(scene, seats); floaters(scene, [[-HL - 26, 2, HW + 18, 2.2], [HL + 26, 2, HW + 18, 2.2], [-HL * 0.5, 4, HW + 34, 2.4], [HL * 0.5, 4, HW + 34, 2.4]]);
  for (const k of [-1, 1]) { mesh(scene, new THREE.CylinderGeometry(0.6, 0.7, 34, 14), paint('#ffd21f'), k * (HL + 17), 17, HW + 14); const lamp = mesh(scene, new THREE.BoxGeometry(13, 6, 1.4), paint('#fff6d8', { emissive: '#ffe9a8', emissiveIntensity: 0.9 }), k * (HL + 17), 35, HW + 14); lamp.lookAt(0, 6, 0); }
  for (const t of [0, 1]) { const x = (t ? -1 : 1) * 15; mesh(scene, new THREE.BoxGeometry(11, 0.5, 1.2), paint(deep(hue(s, t))), x, 0.5, -HW - 5.5); mesh(scene, new THREE.BoxGeometry(11.6, 1.9, 0.2), paint(hue(s, t)), x, 0.95, -HW - 6.3); }
  { const c = canvas(1024, 128, (g, W, H) => { g.fillStyle = INK; g.fillRect(0, 0, W, H); g.font = '74px "Arial Rounded MT Bold",system-ui'; g.textBaseline = 'middle'; [0, 1].forEach((t) => { g.fillStyle = hue(s, t); g.fillRect(t ? W - 26 : 0, 0, 26, H); g.fillStyle = '#fff3d1'; g.textAlign = t ? 'right' : 'left'; g.fillText(sideName(s, t), t ? W - 44 : 44, H / 2 + 4, W * 0.42); }); g.textAlign = 'center'; g.fillStyle = '#ffd21f'; g.fillText('v', W / 2, H / 2); }), m = mesh(scene, new THREE.PlaneGeometry(44, 5.5), new THREE.MeshBasicMaterial({ map: c }), 0, 17.5, HW + 28.5, false); m.rotation.y = PI; mesh(scene, new THREE.BoxGeometry(45, 6.4, 0.6), paint('#ffd21f'), 0, 17.5, HW + 29, false); }
  // the ball, its shadow, where it comes down, a ring for whoever a pass is meant for, an arrow for set pieces
  const skin = canvas(512, 256, (g, W, H) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); const spots = [[0, 0.06], [0.5, 0.06], [0.1, 0.35], [0.3, 0.35], [0.5, 0.35], [0.7, 0.35], [0.9, 0.35], [0, 0.66], [0.2, 0.66], [0.4, 0.66], [0.6, 0.66], [0.8, 0.66], [1, 0.66], [0.5, 0.95], [0, 0.95]]; for (const [u, v] of spots) { g.fillStyle = '#ff3f97'; g.beginPath(); for (let i = 0; i < 5; i++) { const e = (i / 5) * PI * 2, k = 1 / max(0.35, sin(v * PI)); g.lineTo(u * W + cos(e) * 27 * k, v * H + sin(e) * 27); } g.fill(); } });
  const ball = mesh(scene, new THREE.SphereGeometry(BALL, 26, 18), paint('#ffffff', { map: skin, roughness: 0.45 })), ring = (p, q, c, o, k = 40) => { const m = new THREE.Mesh(new THREE.RingGeometry(p, q, k).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.renderOrder = 3; m.visible = false; scene.add(m); return m; }, under = ring(0, 0.4, INK, 0.5), drop = ring(1, 1.3, '#ffd21f', 0.9), want = ring(1.35, 1.6, '#fff3d1', 0.85);
  const arrow = mesh(scene, merged([['#ffffff', new THREE.BoxGeometry(0.4, 0.06, 4).translate(0, 0, 2)], ['#ffffff', new THREE.ConeGeometry(0.9, 1.6, 3).rotateX(PI / 2).scale(1, 0.06, 1).translate(0, 0, 4.7)]]), new THREE.MeshBasicMaterial({ color: '#ffd21f' }), 0, 0.12, 0, false);
  const worn = [], dress = (i) => { const q = s.birds[i], m = ses.models[i]; if (!m.hull) return; if (worn[i]?.m === m) m.hull.remove(worn[i].o); const kit = q.seat === 0 ? KEEPERS[q.team] : { color: hue(s, q.team), trim: s.clubs?.[q.team]?.trim ?? '#fff3d1' }; const o = shirt(m, kit, q.number); o.scale.multiplyScalar(1.07); worn[i] = { m, seat: q.seat, o }; }; s.birds.forEach((_, i) => dress(i));
  let joy = 0.2, last = 0; const spot = new THREE.Vector3(), P = new THREE.Vector3(), axis = new THREE.Vector3(), turn = new THREE.Quaternion();
  return {
    focus: () => spot, dress, flair: (i, v, dt, t) => (s.phase === 'done' ? null : poseOf(s, v, t)),
    update(dt, t, view) {
      const o = s.ball, h = o.by >= 0 ? view[o.by] : null, from = o.by >= 0 ? s.birds[o.by] : null; P.set(o.x + (h ? h.x - from.x : 0), o.y + (h && o.hand ? h.y - from.y : 0), o.z + (h ? h.z - from.z : 0)); if (h && h.dT >= 0) P.set(h.x, 0.5, h.z + h.dS * 1.5);
      const dx = P.x - ball.position.x, dz = P.z - ball.position.z, d = Math.hypot(dx, dz); ball.position.copy(P); if (d > 1e-4 && d < 3 && !o.hand) { axis.set(dz / d, 0, -dx / d); ball.quaternion.premultiply(turn.setFromAxisAngle(axis, d / BALL)); } ball.scale.setScalar(1.25); ball.position.y += BALL * 0.25; under.visible = true; under.position.set(P.x, 0.05, P.z); under.scale.setScalar(1 + clamp(P.y / 7, 0, 1));
      const free = o.by < 0 && s.play === 'live', land = free && (o.y > 1.6 || o.vy > 3); drop.visible = land && !o.shot; if (drop.visible) { const T1 = (o.vy + Math.sqrt(max(0, o.vy * o.vy + 30 * max(0, o.y - BALL)))) / 15; drop.position.set(o.x + o.vx * T1 * 0.98, 0.06, o.z + o.vz * T1 * 0.98); drop.scale.setScalar(1 + 0.1 * sin(t * 6)); }
      const to = free && o.to >= 0 ? view[o.to] : null; want.visible = !!to; if (to) { want.position.set(to.x, 0.06, to.z); want.material.color.set(s.birds[o.to].color); } const Q = s.play === 'set' ? s.set : null, mine = Q && s.birds[Q.id]?.human >= 0; arrow.visible = !!mine && Q.k !== 'pen'; if (arrow.visible) { arrow.position.set(Q.x + Q.ax * 0.8, 0.12, Q.z + Q.az * 0.8); arrow.rotation.y = Math.atan2(Q.ax, Q.az); }
      for (const q of nets) { const N = s.net, on = N && N.e === q.k ? c01((s.time - N.t) / 0.12) * Math.exp(-(s.time - N.t) * 1.1) : 0; if (abs(on - q.push) < 0.002 && on === 0) continue; q.push = on; const A = q.m.geometry.attributes.position; for (let i = 0; i < A.count; i++) { const x = q.rest[i * 3], y = q.rest[i * 3 + 1], z = q.rest[i * 3 + 2], r = N ? Math.hypot(z - clamp(N.z, -GW + 1, GW - 1), y + GH / 2 - clamp(N.y, 0.6, GH - 0.6)) : 9; A.setX(i, x + q.k * 0.9 * on * Math.exp(-r * r * 0.35)); } A.needsUpdate = true; }
      flags.forEach((f, i) => { f.rotation.y = 0.5 + 0.3 * sin(t * 2.4 + i); }); const x = clamp(P.x, -HL, HL), z = clamp(P.z, -HW, HW); if (abs(spot.x - x) > 40) spot.set(x, 0, z); else spot.set(lerp(spot.x, x, min(1, 4 * dt)), 0, lerp(spot.z, z, min(1, 4 * dt)));
      const hot = abs(o.x) > HL - F.box ? 0.6 : 0.25; joy = lerp(joy, s.phase === 'done' || (s.call && s.time < s.call.until && /GOAL|win|It is in/.test(s.call.text)) ? 1.1 : hot, 1 - Math.exp(-3 * dt)); fans(t, joy);
      view.forEach((v, i) => {
        const q = s.birds[i], m = ses.models[i]; if (worn[i] && (worn[i].seat !== q.seat || worn[i].m !== m)) dress(i);
        if (s.phase === 'done') return;
        if (v.dT >= 0) m.root.rotation.y = dir(s, q.team) > 0 ? PI / 2 : -PI / 2;
        const holding = (o.by === i && o.hand) || (Q?.k === 'throw' && Q.id === i);
        if (holding || (v.dT >= 0 && Math.hypot(ball.position.x - v.x, ball.position.z - v.z) < 3.6)) {
          wingHandsHold(m, ball.position.x, ball.position.y, ball.position.z, m.root.rotation.y, BALL * 0.9, 0.92, { maxScale: 2.05 });
        }
      }); if (!ses.shared) return;
      if (s.phase !== 'play') return; last -= dt; if (last < 0) { last = 1.1; ses.audio?.party?.(ses.humans[0]?.human ?? 0, [{ type: 'murmur', q: clamp(joy, 0, 1) }]); }
    },
  };
}
