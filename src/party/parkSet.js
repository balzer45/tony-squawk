// The ballpark: a mown field at true size, dirt cut to the real shape, a wall that runs from 330 feet in the corners to 400 in the middle, stands full of birds, a scoreboard that keeps the line score, and eighteen birds with caps, bats and mitts.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { merged, gearMaterial } from '../render/gear.js';
import { SHAPES } from './brawlSet.js';
import { hue, sideName } from './teams.js';
import { BACK, BASES, FOUL_WALL, FT, GATE, HOME, LEG, MOUND, SIDE_WALL, WALL, fenceAt, range } from './parkBall.js';
import { armOf } from './park.js';
import { Flair, point } from './hoopsFlair.js';
import { INK, calmLand, canvas, crowd, floaters, mesh, paint } from './setkit.js';
import { sweepArc, wingOf, wingTipReach } from './wingReach.js';

const PI = Math.PI, { sin, abs } = Math, c01 = (v) => clamp(v, 0, 1), ease = (t) => 1 - (1 - t) ** 3, both = (o, u, f) => (k) => point(k, o, u, f), BAT_IK = { tipZ: 1.76, tipY: -0.12, minScale: 0.95, maxScale: 1.45 }, MITT_IK = { tipZ: 1.18, tipY: -0.12, minScale: 0.95, maxScale: 2.0 };

/** Full-body animations for Beaksball (9v9): diving catches, glove snaps, bobbles, tags, base slides, HR trots, and strikeouts. */
export function parkPose(s, b, v, t) {
  if (!b || s.phase === 'done') return null;
  const live = s.play === 'live', duel = !live && !s.wide, field = b.team !== s.bat && b.role === 'field', P = armOf(s, 1 - s.bat);
  if (field && b.dive > 0) {
    const u = c01(1 - b.dive / 0.42), k = ease(c01(u / 0.35));
    return { flip: 1.28 * k, up: -0.45 * k, hip: (q) => -0.55 * k + 0.1 * q, knee: () => 0.18, wing: (q) => (q > 0 ? point(q, 0.25, 0.25, 1) : point(q, 0.85, 0.1, -0.7)), reach: 1.7, arms: k, neck: (q) => [0, 0.1 * q, -0.4 * q * k], head: [-0.45 * k, 0, 0] };
  }
  if (field && b.stun > 0 && live) {
    const k = c01(b.stun / 0.45);
    return { flip: 0.72 * k, up: -0.42 * k, hip: () => 0.7 * k, knee: () => 1.35 * k, wing: both(0.85, -0.3, 0.4), arms: k };
  }
  if (field && b.fumble > s.time) {
    const u = c01(1 - (b.fumble - s.time) / 0.8), k = sin(u * PI), wob = sin(t * 16 + b.id);
    return { up: -0.18 * k, pitch: -0.25 * k, roll: 0.3 * wob * k, twist: 0.35 * wob * k, wing: both(0.95, 0.35, 0.4), arms: 0.85 * k, legs: 0, neck: (q) => [0.2 * wob * k * q, -0.15 * k * q, 0] };
  }
  if (field && b.tagT > 0) {
    const u = c01(1 - b.tagT / 0.34), k = sin(u * PI);
    return { up: -0.32 * k, pitch: 0.48 * k, twist: lerp(-0.65, 0.85, ease(u)) * k, wing: (q) => (q > 0 ? point(q, 0.2, -0.35, 1) : point(q, 0.9, 0.2, -0.5)), reach: 1.65, arms: k, legs: 0.55 * k };
  }
  if (field && b.catchT > 0) {
    const u = c01(1 - b.catchT / 0.36), k = sin(u * PI), fly = b.catchK === 'fly';
    return { up: (fly ? 0.12 : -0.22) * k, pitch: (fly ? -0.18 : 0.28) * k, wing: (q) => (q > 0 ? point(q, 0.25, fly ? 0.85 : 0.15, 0.75) : point(q, 0.65, 0.15, 0.55)), arms: 0.9 * k, legs: 0 };
  }
  if (b.kT > 0) {
    const k = c01(b.kT / 0.8);
    return { up: -0.16 * k, pitch: 0.34 * k, wing: both(0.45, -0.85, 0.15), arms: 0.85 * k, legs: 0.4 * k, neck: (q) => [0, -0.5 * k * q, 0.25 * k * q], head: [0.55 * k, 0.2 * sin(t * 4), 0] };
  }
  if (b.joyT > 0) {
    const k = c01(b.joyT / 0.7);
    return { up: 0.28 * abs(sin(t * 8 + b.id)) * k, pitch: -0.15 * k, wing: (q) => (q < 0 ? point(q, 0.4, 1, 0.35) : point(q, 0.85, 0.4, 0.1)), arms: k, legs: 0 };
  }
  if (s.homer && b.team === s.bat) {
    return { up: b.role === 'bench' ? 0.38 * abs(sin(t * 7 + b.id)) : 0, pitch: -0.14, wing: both(0.55, 1, 0.2 + 0.25 * sin(t * 11 + b.id)), arms: 0.95, legs: 0, neck: (q) => [0, 0.2 * q, 0] };
  }
  if (live && b.team === s.bat && !s.homer) {
    const r = s.runs?.find((e) => e.b === b);
    if (r && !r.free && r.goal >= 2 && r.goal > r.p && r.goal - r.p < 0.16 && r.goal - r.p > 0.01) {
      return { flip: -0.92, up: -0.56, hip: (q) => (q > 0 ? 1.15 : 0.35), knee: (q) => (q > 0 ? 0.05 : 1.55), wing: both(0.85, 0.2, -0.5), arms: 0.9, neck: (q) => [0, 0.1 * q, 0.35 * q] };
    }
  }
  if (field && duel && b !== P) {
    return b.at === 'C'
      ? { up: -0.68, pitch: 0.32, hip: () => 1.15, knee: () => 1.85, wing: (q) => (q > 0 ? point(q, 0.25, 0.15, 0.95) : point(q, 0.65, -0.45, 0.3)), arms: 0.85, legs: 0.9 }
      : { up: -0.18, pitch: 0.2, hip: (q) => 0.35 + 0.1 * q, knee: () => 0.55, wing: both(0.8, -0.2, 0.5), arms: 0.7, legs: 0.75 };
  }
  return null;
}
export function parkSet(s, scene, ses) {
  calmLand(ses, '#5c4a96', '#64529e'); let order = 0; const lay = (geo, color, o = {}) => { order++; const m = new THREE.Mesh(geo, paint(color, { roughness: 0.95, polygonOffset: true, polygonOffsetFactor: -order, polygonOffsetUnits: -order * 4, ...o })); m.position.y = 0.004 * order; m.receiveShadow = true; m.renderOrder = order; scene.add(m); return m; }, ring = (r, x, z, a = 0, b = PI * 2, from = 0) => new THREE.RingGeometry(from, r, 72, 1, a, b).rotateX(-PI / 2).translate(x, 0, z), fan = (f, a0, a1, n = 72) => { const S = new THREE.Shape(); S.moveTo(0, 0); for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), r = f(a); S.lineTo(-Math.sin(a) * r, -Math.cos(a) * r); } return new THREE.ShapeGeometry(S).rotateX(-PI / 2).translate(0, 0, HOME); };
  // Grass in broad bands, the warning track, the skin of the infield, the grass diamond, the circles, then chalk.
  const wide = PI / 4 + 0.32; lay(new THREE.PlaneGeometry(330, 300).rotateX(-PI / 2).translate(0, 0, HOME + 70), '#3f9d74'); lay(fan((a) => fenceAt(clamp(a, -PI / 4, PI / 4)) + 1, -wide, wide), '#c8794a'); const mown = canvas(1024, 64, (g) => { for (let i = 0; i < 16; i++) { g.fillStyle = i % 2 ? '#3f9d74' : '#49aa80'; g.fillRect(i * 64, 0, 64, 64); } }); mown.wrapS = mown.wrapT = THREE.RepeatWrapping; const turf = fan((a) => fenceAt(clamp(a, -PI / 4, PI / 4)) - 15 * FT, -wide, wide), uv = turf.attributes.uv, ps = turf.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, (ps.getX(i) + ps.getZ(i)) / 120, 0.5); lay(turf, '#ffffff', { map: mown });
  const skin = ring(95 * FT, MOUND.x, MOUND.z), D = LEG / Math.SQRT2; { const S = new THREE.Shape(), n = 60, R = 95 * FT, Cz = 60.5 * FT; S.moveTo(0, 3); for (let i = 0; i <= n; i++) { const a = lerp(-PI / 4 - 0.06, PI / 4 + 0.06, i / n), c = Math.cos(a), r = Cz * c + Math.sqrt(R * R - Cz * Cz * (1 - c * c)); S.lineTo(-Math.sin(a) * r, -Math.cos(a) * r); } skin.dispose(); lay(new THREE.ShapeGeometry(S).rotateX(-PI / 2).translate(0, 0, HOME), '#c8794a'); }
  { const k = D - 3 * FT * 1.42; lay(new THREE.PlaneGeometry(k * Math.SQRT2, k * Math.SQRT2).rotateX(-PI / 2).rotateY(PI / 4).translate(0, 0, HOME + D), '#49aa80'); } lay(ring(13 * FT, 0, HOME), '#c8794a'); lay(ring(9 * FT, MOUND.x, MOUND.z), '#d98a58');
  const chalk = [], line = (x0, z0, x1, z1, w = 0.22) => { const d = Math.hypot(x1 - x0, z1 - z0); chalk.push(['#fff8e6', new THREE.PlaneGeometry(w, d).rotateX(-PI / 2).rotateY(Math.atan2(x1 - x0, z1 - z0)).translate((x0 + x1) / 2, 0, (z0 + z1) / 2)]); }; for (const k of [-1, 1]) { const r = fenceAt(PI / 4) * Math.SQRT1_2; line(k * 0.9, HOME + 0.9, k * r, HOME + r, 0.26); const a = k * 0.95, b = k * 2.3, t = 1.7; line(a, HOME - t, a, HOME + t, 0.13); line(b, HOME - t, b, HOME + t, 0.13); line(a, HOME - t, b, HOME - t, 0.13); line(a, HOME + t, b, HOME + t, 0.13); } lay(merged(chalk), '#fff8e6');
  const white = paint('#fff8e6'); for (let i = 1; i < 4; i++) { const b = mesh(scene, new THREE.BoxGeometry(1, 0.2, 1), white, BASES[i].x, 0.12, BASES[i].z); b.rotation.y = PI / 4; } const plate = new THREE.Shape([[-0.6, 0.1], [0.6, 0.1], [0.6, -0.45], [0, -0.95], [-0.6, -0.45]].map((p) => new THREE.Vector2(...p))); lay(new THREE.ShapeGeometry(plate).rotateX(-PI / 2).translate(0, 0.01, HOME), '#ffffff'); mesh(scene, new THREE.BoxGeometry(1.1, 0.12, 0.3), white, 0, 0.16, MOUND.z, false);
  // The wall, in one strip that follows its line, with flowers painted on it and a yellow edge on top.
  const ad = canvas(2048, 128, (g, w, h) => { g.fillStyle = '#3c1f63'; g.fillRect(0, 0, w, h); const cols = ['#ff4fb0', '#ffc61a', '#12b5a6', '#ff7a14']; for (let i = 0; i < 16; i++) { const x = (i + 0.5) * (w / 16); g.fillStyle = cols[i % 4]; for (let k = 0; k < 7; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 0.898) * 26, h / 2 + 4 + Math.sin(k * 0.898) * 26, 19, 12, k * 0.898, 0, 7); g.fill(); } g.fillStyle = '#fff3d1'; g.beginPath(); g.arc(x, h / 2 + 4, 13, 0, 7); g.fill(); } g.fillStyle = '#ffd21f'; g.fillRect(0, 0, w, 11); });
  const strip = (out, y0, y1, a0 = -PI / 4, a1 = PI / 4, n = 80) => { const p = [], t = [], ix = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n), r = fenceAt(a) + out; for (const y of [y0, y1]) { p.push(-Math.sin(a) * r, y, HOME + Math.cos(a) * r); t.push((i / n) * 2, y === y1 ? 1 : 0); } if (i) { const k = i * 2; ix.push(k - 2, k, k - 1, k - 1, k, k + 1); } } const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(t, 2)); G.setIndex(ix); G.computeVertexNormals(); return G; }; ad.wrapS = THREE.RepeatWrapping; const past = PI / 4 + Math.asin(SIDE_WALL / fenceAt(1)), padded = paint('#ffffff', { map: ad, side: THREE.DoubleSide }); mesh(scene, strip(0.4, 0, WALL, -past, past, 92), padded, 0, 0, 0);
  // Round foul ground: along the stands from the pole to the dugout, a low rail in front of the dugout, and the backstop.
  const far = fenceAt(1) * Math.cos(past - PI / 4), pole = [(far + SIDE_WALL) * Math.SQRT1_2, (far - SIDE_WALL) * Math.SQRT1_2], run = (a, b, h) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), G = new THREE.PlaneGeometry(l, h), uv = G.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * (l * WALL) / (h * 128)); for (const k of [-1, 1]) { const m = mesh(scene, G, padded, (k * (a[0] + b[0])) / 2, h / 2, HOME + (a[1] + b[1]) / 2); m.rotation.y = -Math.atan2(b[1] - a[1], k * (b[0] - a[0])); } }; run(pole, GATE, FOUL_WALL); run(GATE, BACK, FOUL_WALL); { const m = mesh(scene, new THREE.PlaneGeometry(BACK[0] * 2, FOUL_WALL), padded, 0, FOUL_WALL / 2, HOME + BACK[1]); m.geometry.attributes.uv.array.forEach((v, i, L) => { if (i % 2 === 0) L[i] = v * 0.34; }); }
  const step = ['#5b2a7d', '#7a4be0'], seats = [], both = { side: THREE.DoubleSide }; for (let j = 0; j < 5; j++) { const y = WALL + 0.6 + j * 2.1, out = 5 + j * 3.4; mesh(scene, strip(out - 1.6, 0, y, -past, past, 92), paint(step[j % 2], both), 0, 0, 0, false); for (let i = 0; i < 44; i++) { const a = lerp(-PI / 4, PI / 4, (i + 0.5 + (j % 2) * 0.4) / 44.4); if (Math.abs(a) < 0.13) continue; const r = fenceAt(a) + out; seats.push([-Math.sin(a) * r, y, HOME + Math.cos(a) * r, -a, (i * 7 + j * 13) % 11]); } }
  for (const k of [-1, 1]) for (let j = 0; j < 4; j++) { const L = 128, off = 17 + j * 3.4, y = 2 + j * 1.9, cx = k * (D * 1.25 + 12 + 16 * Math.SQRT1_2), cz = HOME + 38 + 16 * Math.SQRT1_2, nx = k * Math.SQRT1_2, nz = -Math.SQRT1_2, b = mesh(scene, new THREE.BoxGeometry(3.4, y, L), paint(step[j % 2]), cx + nx * off, y / 2, cz + nz * off, false); b.rotation.y = (k * PI) / 4; for (let i = 0; i < 32; i++) { const t = ((i + 0.5) / 32 - 0.5) * (L - 4); seats.push([cx + nx * off + k * t * Math.SQRT1_2, y, cz + nz * off + t * Math.SQRT1_2, k * -PI / 4 + PI / 2 * k + (k > 0 ? PI / 2 : -PI / 2) * 0, (i * 5 + j * 11) % 11]); } }
  for (let j = 0; j < 4; j++) { const z = HOME - 27 - j * 3.4, y = 2 + j * 1.9; mesh(scene, new THREE.BoxGeometry(74, y, 3.4), paint(step[j % 2]), 0, y / 2, z, false); for (let i = 0; i < 22; i++) seats.push([-35 + i * 3.3, y, z, PI, (i * 3 + j * 7) % 11]); }
  const fans = crowd(scene, seats), gold = paint('#ffd21f', { emissive: '#7a5600', emissiveIntensity: 0.4 }); for (const k of [-1, 1]) { const r = fenceAt(PI / 4) * Math.SQRT1_2; mesh(scene, new THREE.CylinderGeometry(0.28, 0.28, 24, 12), gold, k * r, 12, HOME + r); mesh(scene, new THREE.BoxGeometry(15, 1, 3.4), paint('#3c1f63'), k * 33, 4.3, HOME - 9); mesh(scene, new THREE.BoxGeometry(15, 0.7, 0.9), white, k * 33, 0.5, HOME - 9.6); }
  for (const [x, z] of [[-104, HOME + 20], [104, HOME + 20], [-116, HOME + 150], [116, HOME + 150]]) { mesh(scene, new THREE.CylinderGeometry(0.8, 1.2, 52, 12), paint('#7a4be0'), x, 26, z); const lamp = mesh(scene, new THREE.BoxGeometry(17, 9, 1.6), paint('#fff6d8', { emissive: '#ffe9a8', emissiveIntensity: 0.9 }), x, 55, z); lamp.lookAt(0, 8, HOME + 60); } floaters(scene, [[-150, 2, 60, 3], [150, 2, 60, 3], [-70, 5, 178, 3.2], [70, 5, 178, 3.2], [-132, 3, -20, 2.6], [132, 3, -20, 2.6]]);
  // The scoreboard in the middle, drawn again only when something on it changes.
  const bc = document.createElement('canvas'); bc.width = 1024; bc.height = 384; const bt = new THREE.CanvasTexture(bc); bt.colorSpace = THREE.SRGBColorSpace; bt.anisotropy = 4; let shown = ''; const zb = HOME + fenceAt(0) + 14, board = mesh(scene, new THREE.PlaneGeometry(46, 17.25).rotateY(PI), new THREE.MeshBasicMaterial({ map: bt }), 0, 17, zb, false); mesh(scene, new THREE.BoxGeometry(49, 20, 2), paint('#3c1f63'), 0, 17, zb + 1.3); for (const k of [-1, 1]) mesh(scene, new THREE.CylinderGeometry(0.9, 0.9, 10, 12), paint('#ff7a14'), k * 18, 4, zb + 1.3); void board;
  const paintBoard = () => { const key = JSON.stringify([s.lines, s.goals, s.hits, s.errors, s.inning, s.bat]); if (key === shown) return; shown = key; const g = bc.getContext('2d'), F = '"Arial Rounded MT Bold",system-ui'; g.fillStyle = INK; g.fillRect(0, 0, 1024, 384); const from = Math.max(1, s.inning - 8), T = (t, x, y, z, c, al = 'center') => { g.font = `${z}px ${F}`; g.fillStyle = c; g.textAlign = al; g.fillText(t, x, y); }; for (let i = 0; i < 9; i++) T(`${from + i}`, 262 + i * 58, 76, 38, i + from === s.inning ? '#ffd21f' : '#b79ad6'); ['R', 'H', 'E'].forEach((t, i) => T(t, 812 + i * 78, 76, 42, '#ff9ae0')); for (const t of [0, 1]) { const y = 186 + t * 120; T(sideName(s, t), 24, y, 54, hue(s, t), 'left'); for (let i = 0; i < 9; i++) { const v = s.lines[t][from + i - 1]; if (v !== undefined) T(`${v}`, 262 + i * 58, y, 48, '#fff3d1'); } [s.goals[t], s.hits[t], s.errors[t]].forEach((v, i) => T(`${v}`, 812 + i * 78, y, 58, i ? '#fff3d1' : '#ffd21f')); } bt.needsUpdate = true; };
  const ball = mesh(scene, new THREE.SphereGeometry(0.17, 20, 14), paint('#ffffff', { emissive: '#ffffff', emissiveIntensity: 0.35, map: canvas(128, 64, (g) => { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#e0314a'; g.lineWidth = 4; for (const y of [18, 46]) { g.beginPath(); for (let x = 0; x <= 128; x += 4) g.lineTo(x, y + Math.sin((x / 128) * PI * 4) * 9); g.stroke(); } }) })), flat = (c, a, b, o) => { const m = mesh(scene, new THREE.RingGeometry(a, b, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }), 0, 0, 0, false); m.renderOrder = 40; return m; }, under = flat(INK, 0, 0.5, 0.5), drop = flat('#ffd21f', 1.5, 1.95, 0.9);
  const cap = (t) => merged([[hue(s, t), new THREE.SphereGeometry(0.4, 20, 12, 0, PI * 2, 0, PI * 0.5).translate(0, 0.1, 0)], [hue(s, t), new THREE.CylinderGeometry(0.3, 0.3, 0.05, 18, 1, false, -PI / 2, PI).rotateY(0).scale(1, 1, 1.5).translate(0, 0.12, 0.28)], ['#ffffff', new THREE.SphereGeometry(0.06, 8, 6).translate(0, 0.51, 0)]]), caps = [cap(0), cap(1)], worn = []; const wear = (i) => { const m = ses.models[i], h = m.head ?? m.root, o = new THREE.Mesh(caps[s.birds[i].team], gearMaterial()); o.castShadow = true; h.add(o); worn[i] = o; };
  const bat = merged(SHAPES.bat()), mitt = merged([['#9a5a2c', new THREE.SphereGeometry(0.36, 16, 12).scale(1, 0.55, 1.1).translate(0, 0, -0.2)], ...[-0.26, -0.09, 0.09, 0.26].map((x) => ['#b26a36', new THREE.CapsuleGeometry(0.085, 0.3, 3, 8).rotateX(PI / 2).translate(x, 0, -0.6)])]), hold = []; const arm = (i) => { hold[i] = ['R', 'L'].map((k) => { const w = ses.models[i].wings.find((q) => (k === 'R' ? q.side < 0 : q.side > 0)).g, o = new THREE.Mesh(k === 'R' ? bat : mitt, gearMaterial()); o.castShadow = true; o.position.set(0, -0.12, -0.78); o.visible = false; w.add(o); return o; }); }; ses.models.forEach((m, i) => { wear(i); arm(i); });
  const flairs = [], aimPt = [0, 0, 0]; let joy = 0; const at = new THREE.Vector3(0, 0, HOME + 10);
  return { focus: () => at, dress: (i) => { wear(i); arm(i); }, flair: (i, v, dt, t) => (s.phase === 'done' ? null : (flairs[i] ??= new Flair()).step(parkPose(s, s.birds[i], v, t), dt)), update(dt, t, view) {
    const o = s.ball, live = s.play === 'live', duel = !live && !s.wide, P = armOf(s, 1 - s.bat); paintBoard(); ball.visible = s.play !== 'walk' || !s.wide; ball.position.set(o.x, o.y, o.z); ball.rotation.set(o.spin, o.spin * 0.6, 0); ball.scale.setScalar(live ? clamp(1.4 + range(o) / 60, 1.4, 3.4) : 1); under.visible = live || (s.wide && s.play === 'dead'); under.position.set(o.x, 0.14, o.z); under.scale.setScalar(1 + range(o) / 120);
    drop.visible = live && !!s.land && !s.landed && !s.hold && !s.toss && !s.homer && s.land.t > 0.7; if (drop.visible) { drop.position.set(s.land.x, 0.14, s.land.z); drop.scale.setScalar(1 + 0.8 * clamp(s.land.t - s.t, 0, 3)); } const fz = live || s.wide ? clamp(o.z, HOME, HOME + 130) : HOME + 12; at.set(lerp(at.x, live || s.wide ? clamp(o.x, -70, 70) : 0, Math.min(1, 4 * dt)), 0, lerp(at.z, fz, Math.min(1, 4 * dt)));
    joy = lerp(joy, s.homer || s.phase === 'done' ? 1 : live ? 0.4 : s.strikes === 2 ? 0.25 : 0.1, 1 - Math.exp(-3 * dt)); fans(t, joy);
    view.forEach((v, i) => {
      const m = ses.models[i], b = s.birds[i], [B, G] = hold[i], up = b.id === s.batter?.id && !live && b.role === 'bat', field = b.team !== s.bat && b.role === 'field'; B.visible = up; G.visible = field && s.phase !== 'done'; if (s.phase === 'done') return; const rw = wingOf(m, -1), lw = wingOf(m, 1); if (duel && b.at === 'C' && field && !s.back) { m.root.visible = false; return; }
      if (up) {
        const w = rw.g, sw = b.swung, p = sw ? clamp((s.time - sw.t) / 0.22, 0, 1) : 0, h = ease(p);
        if (b.bunt) { m.root.rotation.y = -0.1; w.rotation.set(-1.2, PI * 0.62, 0); w.scale.set(1, 1.1, 1.3); m.root.position.y -= 0.2; }
        else if (sw && s.time - sw.t < 0.7) {
          m.root.rotation.y = lerp(-PI * 0.92, 0.5, h); m.lean.rotation.x += 0.15;
          const hitPt = sw.hit && sw.cx !== undefined ? [sw.cx, sw.cy, sw.cz] : [v.x - 1.35 + (sw.du ?? 0) * 0.4, clamp(1.75 + (sw.v ?? 0) * 0.35 + (sw.hit ? 0 : (sw.dv ?? 0) > 0 ? -0.45 : 0.45), 0.7, 2.8), HOME + 0.35 + (sw.hit ? 0 : clamp((sw.err ?? 0) * 3, -0.75, 0.75))];
          sweepArc([v.x + 0.7, 2.35, HOME - 0.85], hitPt, [v.x - 0.9, 2.15, HOME - 0.55], p, 0.45, aimPt);
          wingTipReach(rw, aimPt[0], aimPt[1], aimPt[2], 1, BAT_IK);
          wingTipReach(lw, lerp(v.x, aimPt[0], 0.45), lerp(v.y + 1.65, aimPt[1], 0.45), lerp(v.z, aimPt[2], 0.45), 0.85, { maxScale: 1.55 });
        } else { const load = s.play === 'pitch' ? clamp((s.pitch.t + 0.5) * 2, 0, 1) : 0; m.root.rotation.y = -0.9 - load * 0.25; m.root.position.y -= 0.12; w.rotation.set(-2.05 - load * 0.2 + 0.05 * Math.sin(t * 3), PI * 0.9, 0); w.scale.set(1, 1.1, 1.3); }
      }
      else if (field && b === P && b.wound !== undefined && s.time - b.wound < 0.95) { const p = (s.time - b.wound) / 0.6, w = rw.g, k = clamp(p, 0, 1), thr = clamp((p - 0.78) / 0.3, 0, 1); w.scale.set(1, 1.1, 1.6); w.rotation.set(lerp(lerp(-0.2, -3, ease(k)), 0.4, ease(thr)), PI, 0); m.lean.rotation.x += thr > 0 ? 0.55 * Math.sin(thr * PI * 0.6) : -0.22 * Math.sin(k * PI); m.root.position.y += 0.22 * Math.sin(clamp(p / 0.8, 0, 1) * PI) * (1 - thr); m.root.position.z -= 1.1 * ease(clamp((p - 0.4) / 0.6, 0, 1)) * (1 - clamp((p - 1.2) / 0.38, 0, 1)); }
      else if (field && s.time - b.threw < 0.34) { const p = (s.time - b.threw) / 0.34, w = rw.g; w.rotation.set(lerp(-2.7, 0.3, ease(p)), PI, 0); w.scale.set(1, 1.1, 1.6); m.lean.rotation.x += 0.4 * Math.sin(p * PI); }
      else if (field && s.hold?.id === b.id) wingTipReach(rw, o.x, o.y, o.z, 0.95, { maxScale: 1.6 });
      if (field) {
        const d = Math.hypot(o.x - v.x, o.z - v.z);
        if (live && !s.hold && !s.toss && d < 7) wingTipReach(lw, o.x, clamp(o.y, 0.25, v.y + 3.4), o.z, clamp(1 - d / 7.5, 0.35, 0.95), MITT_IK);
        else if (duel && b.at === 'C') wingTipReach(lw, o.x, clamp(o.y, 0.6, 2.6), o.z, 0.8, MITT_IK);
      }
    });
  } };
}
