// What Beaksball looks like: a painted ballpark, a crowd in the bleachers, bats, mitts, caps, and chicks who run for missing teammates.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { merged, gearMaterial } from '../render/gear.js';
import { SHAPES } from './brawlSet.js';
import { BASES, BEHIND, FENCE, MOUND, SIDES, WALL } from './baseball.js';
import { Flair, point } from './hoopsFlair.js';
import { INK, calmLand, canvas, crowd, floaters, mesh, paint } from './setkit.js';
import { sweepArc, wingOf, wingTipReach } from './wingReach.js';

const PI = Math.PI, { sin, abs } = Math, HZ = BASES[0].z, c01 = (v) => clamp(v, 0, 1), ease = (t) => 1 - (1 - t) ** 3, both = (o, u, f) => (k) => point(k, o, u, f), BAT_IK = { tipZ: 1.76, tipY: -0.12, minScale: 0.95, maxScale: 1.45 }, MITT_IK = { tipZ: 1.18, tipY: -0.12, minScale: 0.95, maxScale: 2.0 };

/** Full-body animations for Arcade Baseball: pitcher windup/delivery, diving dash grabs, bobbles, tags, HR trots, and strikeouts. */
export function baseballPose(s, b, v, t) {
  if (!b || s.phase === 'done') return null;
  const live = s.play === 'live', field = b.team !== s.bat;
  if (field && b === s.pitcher && b.threw && s.time - b.threw < 0.62) {
    const u = c01((s.time - b.threw) / 0.62), wind = u < 0.25 ? u / 0.25 : 0, thr = c01((u - 0.18) / 0.38), out = 1 - c01((u - 0.65) / 0.35);
    return { up: (0.18 * wind - 0.22 * thr) * out, pitch: (-0.28 * wind + 0.52 * thr) * out, twist: lerp(0.55, -0.75, ease(thr)) * out, hip: (q) => (q > 0 ? lerp(1.15, 0.8, thr) : lerp(-0.2, -0.55, thr)) * out, knee: (q) => (q > 0 ? lerp(1.45, 0.25, thr) : 0.45) * out, wing: (q) => (q < 0 ? point(q, 0.4, lerp(1, -0.25, ease(thr)), lerp(-0.5, 1, ease(thr))) : point(q, 0.85, 0.25, -0.3)), reach: 1.6, arms: out, legs: 0.85 * out };
  }
  if (field && live && b.dashT > 0) {
    const k = c01(b.dashT / 0.22);
    return { flip: 0.95 * k, up: -0.34 * k, hip: (q) => -0.45 * k + 0.1 * q, knee: () => 0.2, wing: (q) => (q > 0 ? point(q, 0.25, 0.25, 1) : point(q, 0.85, 0.1, -0.65)), reach: 1.65, arms: k, neck: (q) => [0, 0.1 * q, -0.35 * q * k] };
  }
  if (field && b.fumble > s.time) {
    const u = c01(1 - (b.fumble - s.time) / 0.7), k = sin(u * PI), wob = sin(t * 16 + b.id);
    return { up: -0.18 * k, pitch: -0.24 * k, roll: 0.3 * wob * k, twist: 0.35 * wob * k, wing: both(0.95, 0.35, 0.4), arms: 0.85 * k, legs: 0 };
  }
  if (field && b.tagT > 0) {
    const u = c01(1 - b.tagT / 0.34), k = sin(u * PI);
    return { up: -0.32 * k, pitch: 0.46 * k, twist: lerp(-0.6, 0.8, ease(u)) * k, wing: (q) => (q > 0 ? point(q, 0.2, -0.35, 1) : point(q, 0.9, 0.2, -0.5)), reach: 1.65, arms: k, legs: 0.55 * k };
  }
  if (field && b.catchT > 0) {
    const u = c01(1 - b.catchT / 0.34), k = sin(u * PI);
    return { up: -0.18 * k, pitch: -0.16 * k, wing: (q) => (q > 0 ? point(q, 0.25, 0.5, 0.8) : point(q, 0.7, 0.15, 0.5)), arms: 0.85 * k, legs: 0 };
  }
  if (b.kT > 0) {
    const k = c01(b.kT / 0.75);
    return { up: -0.16 * k, pitch: 0.34 * k, wing: both(0.45, -0.85, 0.15), arms: 0.85 * k, legs: 0.4 * k, neck: (q) => [0, -0.5 * k * q, 0.25 * k * q], head: [0.55 * k, 0.2 * sin(t * 4), 0] };
  }
  if (b.joyT > 0) {
    const k = c01(b.joyT / 0.65);
    return { up: 0.28 * abs(sin(t * 8 + b.id)) * k, pitch: -0.14 * k, wing: (q) => (q < 0 ? point(q, 0.4, 1, 0.35) : point(q, 0.85, 0.4, 0.1)), arms: k, legs: 0 };
  }
  if (s.homer && b.team === s.bat) {
    return { up: b.role === 'bench' ? 0.36 * abs(sin(t * 7 + b.id)) : 0, pitch: -0.14, wing: both(0.55, 1, 0.2 + 0.25 * sin(t * 11 + b.id)), arms: 0.95, legs: 0, neck: (q) => [0, 0.2 * q, 0] };
  }
  if (field && (s.play === 'ready' || s.play === 'pitch') && b !== s.pitcher) {
    return { up: -0.18, pitch: 0.2, hip: (q) => 0.35 + 0.1 * q, knee: () => 0.55, wing: both(0.8, -0.2, 0.5), arms: 0.7, legs: 0.75 };
  }
  return null;
}

export function baseballSet(s, scene, ses) {
  calmLand(ses, '#5c4a96', '#64529e');
  // The park is one picture, 80 metres across, drawn with first base on the right of the screen.
  const R = 40, px = 2048 / (R * 2), art = canvas(2048, 2048, (g, w) => {
    const X = (x) => (x + R) * px, Y = (z) => (z - HZ + 14) * px, at = (b) => [X(b.x), Y(b.z)]; g.fillStyle = '#3f9d74'; g.fillRect(0, 0, w, w); for (let i = 0; i < 14; i++) { g.fillStyle = i % 2 ? '#3f9d74' : '#48a87e'; g.beginPath(); g.moveTo(...at(BASES[0])); g.arc(...at(BASES[0]), 90 * px, PI / 2 - PI / 4 + (i / 14) * (PI / 2), PI / 2 - PI / 4 + ((i + 1) / 14) * (PI / 2)); g.fill(); }
    g.fillStyle = '#c8794a'; g.beginPath(); g.moveTo(...at(BASES[0])); g.arc(...at({ x: 0, z: MOUND.z }), 14.2 * px, PI * 0.14, PI * 0.86); g.fill(); g.beginPath(); g.arc(...at(BASES[0]), 4 * px, 0, 7); g.fill(); const n = 6.2; g.fillStyle = '#48a87e'; g.beginPath(); g.moveTo(X(0), Y(HZ + 9.6 - n)); g.lineTo(X(n), Y(HZ + 9.6)); g.lineTo(X(0), Y(HZ + 9.6 + n)); g.lineTo(X(-n), Y(HZ + 9.6)); g.fill(); g.fillStyle = '#d98a58'; g.beginPath(); g.arc(X(0), Y(MOUND.z), 2 * px, 0, 7); g.fill();
    g.strokeStyle = '#c8794a'; g.lineWidth = 3 * px; g.beginPath(); g.arc(...at(BASES[0]), (FENCE - 1.2) * px, PI / 4, (PI * 3) / 4); g.stroke(); g.strokeStyle = '#fff3d1'; g.lineWidth = 0.24 * px; for (const k of [-1, 1]) { g.beginPath(); g.moveTo(X(0), Y(HZ)); g.lineTo(X(k * FENCE * Math.SQRT1_2), Y(HZ + FENCE * Math.SQRT1_2)); g.stroke(); g.strokeRect(X(k * 1.55 - 0.85), Y(HZ - 1.3), 1.7 * px, 2.6 * px); }
  }); art.wrapS = art.wrapT = THREE.ClampToEdgeWrapping; const lawn = mesh(scene, new THREE.PlaneGeometry(R * 2, R * 2).rotateX(-PI / 2), paint('#ffffff', { map: art, roughness: 0.95 }), 0, 0, HZ - 14 + R); lawn.castShadow = false;
  const white = paint('#fff8e6'); for (let i = 1; i < 4; i++) { const b = mesh(scene, new THREE.BoxGeometry(1.1, 0.16, 1.1), white, BASES[i].x, 0.08, BASES[i].z); b.rotation.y = PI / 4; } const plate = new THREE.Shape([[-0.62, -0.3], [0.62, -0.3], [0.62, 0.25], [0, 0.75], [-0.62, 0.25]].map((p) => new THREE.Vector2(...p))); mesh(scene, new THREE.ShapeGeometry(plate).rotateX(-PI / 2), white, 0, 0.05, HZ, false);
  // A flowery outfield wall, foul poles, and bleachers full of birds behind it.
  const ad = canvas(2048, 128, (g, w, h) => { g.fillStyle = '#3c1f63'; g.fillRect(0, 0, w, h); const cols = ['#ff4fb0', '#ffc61a', '#12b5a6', '#ff7a14']; for (let i = 0; i < 12; i++) { const x = (i + 0.5) * (w / 12); g.fillStyle = cols[i % 4]; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 0.898) * 28, h / 2 + Math.sin(k * 0.898) * 28, 21, 13, k * 0.898, 0, 7); g.fill(); } g.fillStyle = '#fff3d1'; g.beginPath(); g.arc(x, h / 2, 15, 0, 7); g.fill(); } g.fillStyle = '#ffd21f'; g.fillRect(0, 0, w, 9); });
  const padded = paint('#ffffff', { map: ad, side: THREE.DoubleSide }), turnIn = Math.asin((SIDES + 0.4) / (FENCE + 0.4)), low = HZ + Math.cos(turnIn) * (FENCE + 0.4), round = HZ - BEHIND - 0.4;   /* all the way round: past the poles, down both sides, and behind home */
  mesh(scene, new THREE.CylinderGeometry(FENCE + 0.4, FENCE + 0.4, WALL, 88, 1, true, -turnIn, turnIn * 2), padded, 0, WALL / 2, HZ); const straight = (len, x, z, turn) => { const g = new THREE.PlaneGeometry(len, WALL), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (len / (turnIn * 2 * FENCE))); mesh(scene, g, padded, x, WALL / 2, z).rotation.y = turn; }; for (const k of [-1, 1]) straight(low - round, k * (SIDES + 0.4), (low + round) / 2, -k * PI / 2); straight((SIDES + 0.4) * 2, 0, round, 0);
  for (const k of [-1, 1]) { mesh(scene, new THREE.CylinderGeometry(0.16, 0.16, 11, 10), paint('#ffd21f'), k * FENCE * Math.SQRT1_2, 5.5, HZ + FENCE * Math.SQRT1_2); }
  const rows = 4, per = 34, seats = [];
  for (let j = 0; j < rows; j++) { const r = FENCE + 3.2 + j * 2.4; mesh(scene, new THREE.CylinderGeometry(r + 1.2, r + 1.2, 2.2 + j * 1.5, 60, 1, true, -PI / 4, PI / 2), paint(j % 2 ? '#7a4be0' : '#5b2a7d', { side: THREE.DoubleSide }), 0, 1.1 + j * 0.75, HZ, false); for (let i = 0; i < per; i++) { const a = -PI / 4 + ((i + 0.5 + (j % 2) * 0.4) / per) * (PI / 2); seats.push([Math.sin(a) * r, 2.3 + j * 1.5, HZ + Math.cos(a) * r, a, (i * 7 + j * 13) % 11]); } }
  const fans = crowd(scene, seats); floaters(scene, [[-46, 2, 26, 1.8], [46, 2, 26, 1.8], [-24, 4, 52, 1.7], [24, 4, 52, 1.6]]);
  const ball = mesh(scene, new THREE.SphereGeometry(0.3, 20, 14), paint('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.25, map: canvas(128, 64, (g) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#e0314a'; g.lineWidth = 4; for (const y of [18, 46]) { g.beginPath(); for (let x = 0; x <= 128; x += 4) g.lineTo(x, y + Math.sin((x / 128) * PI * 4) * 9); g.stroke(); } }) })), flat = (c, a, b, o) => { const m = mesh(scene, new THREE.RingGeometry(a, b, 36), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, false); m.renderOrder = 3; return m; };
  const under = flat(INK, 0, 0.42, 0.5), drop = flat('#ffd21f', 0.9, 1.2, 0.85), aim = flat('#ffd21f', 0.4, 0.5, 0.95), spot = flat('#ffffff', 0.3, 0.36, 0.9), zone = mesh(scene, new THREE.PlaneGeometry(1.36, 1.5), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }), 0, 1.75, HZ, false); under.rotation.x = drop.rotation.x = -PI / 2;
  const chick = merged([['#ffd84a', new THREE.SphereGeometry(0.62, 18, 14).translate(0, 0.85, 0)], ['#ffe27a', new THREE.SphereGeometry(0.42, 16, 12).translate(0, 1.55, 0.16)], ['#ff7a14', new THREE.ConeGeometry(0.13, 0.32, 10).rotateX(PI / 2).translate(0, 1.52, 0.7)], ...[-1, 1].flatMap((k) => [['#1b1022', new THREE.SphereGeometry(0.07, 10, 8).translate(k * 0.18, 1.66, 0.52)], ['#ff7a14', new THREE.CylinderGeometry(0.05, 0.05, 0.5, 8).translate(k * 0.22, 0.25, 0)], ['#ff7a14', new THREE.BoxGeometry(0.22, 0.07, 0.36).translate(k * 0.22, 0.035, 0.08)]])]), chicks = [0, 1, 2, 3].map(() => mesh(scene, chick, gearMaterial(), 0, -9, 0));
  const models = ses.models, bat = merged(SHAPES.bat()), mitt = merged([['#9a5a2c', new THREE.SphereGeometry(0.36, 16, 12).scale(1, 0.55, 1.1).translate(0, 0, -0.2)], ...[-0.26, -0.09, 0.09, 0.26].map((x) => ['#b26a36', new THREE.CapsuleGeometry(0.085, 0.3, 3, 8).rotateX(PI / 2).translate(x, 0, -0.6)])]), hold = models.map((m) => ['R', 'L'].map((k) => { const w = m.wings.find((q) => (k === 'R' ? q.side < 0 : q.side > 0)).g, o = new THREE.Mesh(k === 'R' ? bat : mitt, gearMaterial()); o.castShadow = true; o.position.set(0, -0.12, -0.78); o.visible = false; w.add(o); return o; }));
  const flairs = [], aimPt = [0, 0, 0]; let joy = 0;
  return { flair: (i, v, dt, t) => (s.phase === 'done' ? null : (flairs[i] ??= new Flair()).step(baseballPose(s, s.birds[i], v, t), dt)), update(dt, t, view) {
    const o = s.ball, live = s.play === 'live', q = s.pitch; ball.position.set(o.x, o.y, o.z); ball.rotation.set(o.spin, o.spin * 0.6, 0); ball.scale.setScalar(live ? 1.7 : 1); under.visible = live || s.play === 'dead'; under.position.set(o.x, 0.09, o.z); joy = lerp(joy, s.homer || s.phase === 'done' ? 1 : live ? 0.35 : 0.1, 1 - Math.exp(-3 * dt));
    let land = null; if (live && !s.landed && !s.hold && !s.toss && !s.homer) land = s.path.find((p) => p.t > s.t && p.y < 0.4); drop.visible = !!land && Math.hypot(land.x, land.z - HZ) < FENCE; if (drop.visible) { drop.position.set(land.x, 0.1, land.z); drop.scale.setScalar(1 + 0.9 * clamp(land.t - s.t, 0, 2)); }
    // The ring closes on the spot where the pitch will cross. Swing as it meets the dot.
    zone.visible = s.play === 'ready' || s.play === 'pitch'; aim.visible = spot.visible = s.play === 'pitch' && q.t < q.T; if (aim.visible) { const left = Math.max(0, (q.T - 0.1 - q.t) / (q.T - 0.1)); for (const m of [aim, spot]) { m.position.set(-q.u * 0.62, 1.75, HZ + 0.02); m.material.opacity = clamp((q.t - 0.08) * 6, 0, 0.95); } aim.scale.setScalar(0.72 + left * 2.6); const wait = q.T - 0.1 - q.t, now = Math.abs(wait) < 0.075, over = Math.abs(q.u) <= 1.02; aim.material.color.set(now ? '#4dff9a' : over ? '#ffd21f' : '#7fdcff'); spot.material.color.set(over ? '#ffd21f' : '#7fdcff'); aim.material.depthTest = spot.material.depthTest = false; aim.visible = wait > -0.075; zone.material.color.set(now ? '#4dff9a' : '#ffffff'); } else zone.material.color.set('#ffffff');   /* gold: a strike, blue: a ball, green: swing */
    fans(t, joy);
    let c = 0; for (const r of s.runs) { if (r.b || c > 3) continue; const i = Math.min(3, Math.floor(r.p)), f = r.p - i, a = BASES[i], b = BASES[i + 1], m = chicks[c++], go = r.goal > r.p; m.position.set(a.x + (b.x - a.x) * f, 0.16 + (go ? Math.abs(Math.sin(t * 13)) * 0.35 : 0), a.z + (b.z - a.z) * f); m.rotation.set(0, Math.atan2(b.x - a.x, b.z - a.z), go ? Math.sin(t * 13) * 0.16 : 0); } for (; c < 4; c++) chicks[c].position.y = -9;
    view.forEach((v, i) => {
      const m = models[i], b = s.birds[i], [B, G] = hold[i], up = b === s.batter && s.play !== 'live' && s.play !== 'walk', field = b.team !== s.bat; B.visible = up; G.visible = field && s.phase !== 'done'; if (s.phase === 'done') return; const rw = wingOf(m, -1), lw = wingOf(m, 1);
      if (up) {
        const w = rw.g, sw = b.swung, p = sw ? clamp((s.time - sw.t) / 0.24, 0, 1) : 0, h = ease(p);
        if (sw && s.time - sw.t < 0.7) {
          m.root.rotation.y = lerp(-PI * 0.92, 0.5, h); m.lean.rotation.x += 0.15;
          const hitPt = sw.hit && sw.cx !== undefined ? [sw.cx, sw.cy, sw.cz] : [v.x - 1.35 + (sw.off ?? 0) * 0.45, 1.7 + (sw.hit ? 0 : (sw.err < 0 ? 0.55 : -0.45)), HZ + 0.35 + (sw.hit ? 0 : clamp(sw.err * 3, -0.75, 0.75))];
          sweepArc([v.x + 0.7, 2.35, HZ - 0.85], hitPt, [v.x - 0.9, 2.15, HZ - 0.55], p, 0.45, aimPt);
          wingTipReach(rw, aimPt[0], aimPt[1], aimPt[2], 1, BAT_IK);
          wingTipReach(lw, lerp(v.x, aimPt[0], 0.45), lerp(v.y + 1.65, aimPt[1], 0.45), lerp(v.z, aimPt[2], 0.45), 0.85, { maxScale: 1.55 });
        } else { m.root.rotation.y = -0.9; w.rotation.set(-2.05 + 0.05 * Math.sin(t * 3), PI * 0.9, 0); w.scale.set(1, 1.1, 1.3); }
      }
      else if (field && b.threw && s.time - b.threw < 0.34) { const p = (s.time - b.threw) / 0.34, w = rw.g; w.rotation.set(lerp(-2.7, 0.3, ease(p)), PI, 0); w.scale.set(1, 1.1, 1.6); m.lean.rotation.x += 0.4 * Math.sin(p * PI); }
      else if (s.hold === b || (s.play === 'ready' && b === s.pitcher)) wingTipReach(rw, o.x, o.y, o.z, 0.95, { maxScale: 1.6 });
      if (field) {
        const d = Math.hypot(o.x - v.x, o.z - v.z), reach = live && !s.hold && !s.toss && d < 5.5;
        if (reach) wingTipReach(lw, o.x, clamp(o.y, 0.25, v.y + 3.4), o.z, clamp(1 - d / 6, 0.35, 0.95), MITT_IK);
      }
    });
  } };
}
