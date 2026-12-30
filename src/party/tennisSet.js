// The tennis court on screen: five floors, a net, stands full of birds, rackets, and rings that show where the ball comes up and how far a shot is charged.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { gearMaterial, merged } from '../render/gear.js';
import { L, NET, SHOTS, SL, W1, W2 } from './tennis.js';
import { TEAMS } from './teams.js';
import { Flair, point } from './hoopsFlair.js';
import { INK, calmLand, canvas, crowd, floaters, mesh, paint } from './setkit.js';
import { sweepArc, wingOf, wingTipReach } from './wingReach.js';

const PI = Math.PI, { sin, abs } = Math, OUTX = W2 + 5.6, OUTZ = L + 7.4, c01 = (v) => clamp(v, 0, 1), ease = (t) => 1 - (1 - t) ** 3, both = (o, u, f) => (k) => point(k, o, u, f), RACKET_IK = { tipZ: 1.72, tipY: -0.1, minScale: 0.9, maxScale: 1.45 };

/** Full-body animations for Tennis: diving lunges, serve trophy coil, overhead smash jump, fierce-shot stun, point celebration/slump, and ready crouch. */
export function tennisPose(s, b, v, t) {
  if (!b || s.phase === 'done' || b.role !== 'on') return null;
  if (b.stun > 0) {
    const k = c01(b.stun * 1.6), wob = sin(t * 14 + b.id);
    return { up: -0.22 * k, pitch: -0.28 * k, roll: 0.36 * wob * k, twist: 0.32 * wob * k, wing: both(0.95, 0.4, -0.35), arms: 0.85 * k, legs: 0.45 * k, neck: (q) => [0.25 * wob * k * q, -0.15 * k * q, 0] };
  }
  if (b.lunge) {
    const u = c01(b.lunge.t / (b.lunge.T || 0.35)), k = ease(c01(u / 0.35)) * (1 - 0.35 * c01((u - 0.7) / 0.3));
    return { flip: 1.05 * k, up: -0.42 * k, hip: (q) => -0.5 * k + 0.1 * q, knee: () => 0.2, wing: (q) => (q < 0 ? point(q, 0.2, 0.25, 1) : point(q, 0.85, 0.15, -0.7)), reach: 1.7, arms: k, neck: (q) => [0, 0.1 * q, -0.35 * q * k], head: [-0.4 * k, 0, 0] };
  }
  const q = b.swing, a = q ? s.time - q.t : 9;
  if (a >= 0 && a < 0.38 && q.k === 'over') {
    const p = c01(a / 0.32), jump = sin(p * PI);
    return { up: 0.42 * jump, pitch: lerp(-0.32, 0.42, ease(p)), hip: (k) => (k > 0 ? 0.45 : -0.35) * jump, knee: () => 0.55 * jump, arms: 0, legs: 0.75 * jump };
  }
  if (b.id === s.server && s.play === 'toss') {
    const coil = sin(c01(s.t / 0.62) * PI);
    return { up: -0.24 * coil, pitch: -0.32 * coil, hip: (k) => 0.35 + 0.15 * k, knee: () => 0.95 * coil, arms: 0, legs: 0.85 * coil };
  }
  if (s.play === 'dead' && s.pointWinner !== undefined) {
    if (b.team === s.pointWinner) {
      return { up: 0.34 * abs(sin(t * 7 + b.id)), pitch: -0.14, wing: both(0.55, 1, 0.2 + 0.25 * sin(t * 11 + b.id)), arms: 0.9, legs: 0.4, neck: (k) => [0, 0.2 * k, 0] };
    }
    return { up: -0.14, pitch: 0.3, wing: both(0.45, -0.85, 0.15), arms: 0.8, legs: 0.35, neck: (k) => [0, -0.45 * k, 0.2 * k], head: [0.5, 0.2 * sin(t * 4), 0] };
  }
  if (s.play === 'live' && !b.prep && (v?.speed ?? b.speed ?? 0) < 2.2) {
    return { up: -0.18, pitch: 0.16, hip: (k) => 0.35 + 0.1 * k, knee: () => 0.55, arms: 0, legs: 0.75 };
  }
  return null;
}
/** Inside, outside, a second shade of each for the stripes, and the lines. */
const FLOOR = { hard: ['#3d6fc4', '#2f8f7a', '#4577cc', '#339681'], lawn: ['#4fae5a', '#3c8f4c', '#59b964', '#439853'], clay: ['#d0713e', '#b85c30', '#d67a47', '#be6337'], ice: ['#a9dcf2', '#7fbfe0', '#b6e4f6', '#8ac8e6'], rubber: ['#ff8fc4', '#8a5cff', '#ff9ccb', '#9468ff'] };
const flat = (scene, c, a, b, o = 0.9) => { const m = mesh(scene, new THREE.RingGeometry(a, b, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }), 0, 0.07, 0, false); m.renderOrder = 3; m.visible = false; return m; };

export function tennisSet(s, scene, ses) {
  const [IN, OUT, IN2, OUT2] = FLOOR[s.court]; calmLand(ses, '#4a7a6a', '#52846f'); const px = 34, art = canvas(OUTX * 2 * px, OUTZ * 2 * px, (g, w, h) => {
    const X = (x) => w / 2 + x * px, Y = (z) => h / 2 + z * px, box = (x, z, a, b, c) => { g.fillStyle = c; g.fillRect(X(x - a), Y(z - b), a * 2 * px, b * 2 * px); }; box(0, 0, OUTX, OUTZ, OUT); for (let i = 0; i < 12; i += 2) box(-OUTX + (i + 0.5) * (OUTX / 6), 0, OUTX / 12, OUTZ, OUT2); box(0, 0, W2, L, IN); if (s.court !== 'hard') for (let i = 0; i < 10; i += 2) box(0, -L + (i + 0.5) * (L / 5), W2, L / 10, IN2);
    if (s.court === 'ice') { g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 3; for (let i = 0; i < 30; i++) { g.beginPath(); g.arc(X(((i * 37) % 24) - 12), Y(((i * 53) % 38) - 19), 40 + (i % 5) * 22, i, i + 1.1); g.stroke(); } }
    g.strokeStyle = '#fffdf4'; g.lineWidth = 0.13 * px; const line = (a, b, c, d) => { g.beginPath(); g.moveTo(X(a), Y(b)); g.lineTo(X(c), Y(d)); g.stroke(); }; g.strokeRect(X(-W2), Y(-L), W2 * 2 * px, L * 2 * px); for (const k of [-1, 1]) { line(k * W1, -L, k * W1, L); line(-W1, k * SL, W1, k * SL); line(0, k * L, 0, k * (L - 0.45)); } line(0, -SL, 0, SL);
  }); const deck = mesh(scene, new THREE.PlaneGeometry(OUTX * 2, OUTZ * 2).rotateX(PI / 2).rotateX(PI), paint('#ffffff', { map: art, roughness: s.court === 'ice' ? 0.35 : 0.95 }), 0, 0, 0); deck.castShadow = false; mesh(scene, new THREE.BoxGeometry(OUTX * 2, 2, OUTZ * 2), paint(INK), 0, -1.03, 0, false);
  // the net sags a little in the middle, like a real one
  const web = canvas(1024, 80, (g, w, h) => { g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(30,18,52,.85)'; g.lineWidth = 2; for (let x = 0; x <= w; x += 11) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); } for (let y = 0; y <= h; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 11); g.fillRect(w / 2 - 6, 0, 12, h); }), half = s.W + 0.9, ng = new THREE.PlaneGeometry(half * 2, NET, 24, 1), P = ng.attributes.position; for (let i = 0; i < P.count; i++) if (P.getY(i) > 0) P.setY(i, P.getY(i) - 0.12 * (1 - (P.getX(i) / half) ** 2)); mesh(scene, ng, new THREE.MeshBasicMaterial({ map: web, transparent: true, side: THREE.DoubleSide, alphaTest: 0.2 }), 0, NET / 2, 0, false);
  for (const k of [-1, 1]) { mesh(scene, new THREE.CylinderGeometry(0.1, 0.12, NET + 0.15, 12), paint('#ffd21f'), k * half, (NET + 0.15) / 2, 0); mesh(scene, new THREE.SphereGeometry(0.17, 14, 10), paint('#ff3f97'), k * half, NET + 0.24, 0); }
  // low walls with flowers, stands on three sides, and an umpire up a ladder
  const ad = canvas(2048, 96, (g, w, h) => { g.fillStyle = '#2f1a55'; g.fillRect(0, 0, w, h); const c = ['#ff4fb0', '#ffc61a', '#12b5a6', '#ff7a14']; for (let i = 0; i < 16; i++) { const x = (i + 0.5) * (w / 16); g.fillStyle = c[i % 4]; for (let k = 0; k < 6; k++) { g.beginPath(); g.ellipse(x + Math.cos(k * 1.047) * 20, h / 2 + Math.sin(k * 1.047) * 20, 15, 9, k * 1.047, 0, 7); g.fill(); } g.fillStyle = '#fff3d1'; g.beginPath(); g.arc(x, h / 2, 10, 0, 7); g.fill(); } }), wall = paint('#ffffff', { map: ad });
  mesh(scene, new THREE.BoxGeometry(OUTX * 2, 1.3, 0.4), wall, 0, 0.65, OUTZ); for (const k of [-1, 1]) { const m = mesh(scene, new THREE.BoxGeometry(OUTZ * 2, 1.1, 0.4), wall, k * OUTX, 0.55, 0); m.rotation.y = PI / 2; }
  const seats = []; for (let j = 0; j < 4; j++) { const z = OUTZ + 2 + j * 2.1, y = 1.2 + j * 1.35; mesh(scene, new THREE.BoxGeometry(OUTX * 2 + 6, y, 2.1), paint(j % 2 ? '#7a4be0' : '#5b2a7d'), 0, y / 2, z, false); for (let i = 0; i < 17; i++) seats.push([-OUTX - 1.6 + i * 1.8 + (j % 2) * 0.7, y, z, 0, (i * 7 + j * 5) % 11]); for (const k of [-1, 1]) { const x = OUTX + 2 + j * 2.1; mesh(scene, new THREE.BoxGeometry(2.1, y * 0.8, OUTZ * 2 - 6), paint(j % 2 ? '#ff7ab8' : '#e0508f'), k * x, y * 0.4, 3, false); for (let i = 0; i < 15; i++) seats.push([k * x, y * 0.8, -OUTZ + 7.5 + i * 2.1 + (j % 2) * 0.8, k * (PI / 2), (i * 5 + j * 3) % 11]); } }
  const fans = crowd(scene, seats); floaters(scene, [[-34, 2, 30, 1.8], [34, 2, 30, 1.8], [-16, 3, 44, 1.6], [18, 3, 46, 1.7]]);
  { const x = half + 1.5, post = paint('#fff3d1'); for (const [a, b] of [[-0.6, -0.5], [0.6, -0.5], [-0.6, 0.5], [0.6, 0.5]]) mesh(scene, new THREE.CylinderGeometry(0.06, 0.06, 2.7, 8), post, x + a, 1.35, b); mesh(scene, new THREE.BoxGeometry(1.5, 0.14, 1.3), paint('#ff3f97'), x, 2.7, 0); mesh(scene, new THREE.SphereGeometry(0.55, 18, 14).scale(1, 0.9, 1.15), paint('#5b2a7d'), x, 3.3, 0); mesh(scene, new THREE.CapsuleGeometry(0.13, 0.9, 4, 10), paint('#5b2a7d'), x - 0.35, 4.1, 0); const head = mesh(scene, new THREE.SphereGeometry(0.27, 16, 12), paint('#5b2a7d'), x - 0.4, 4.8, 0); mesh(head, new THREE.ConeGeometry(0.13, 0.5, 10).rotateZ(PI / 2), paint('#ffb020'), -0.36, -0.04, 0); mesh(head, new THREE.CylinderGeometry(0.5, 0.5, 0.07, 20), paint('#ffffff'), 0, 0.22, 0); mesh(head, new THREE.CylinderGeometry(0.29, 0.29, 0.26, 20), paint('#ffffff'), 0, 0.34, 0); var judge = head; }
  const ball = mesh(scene, new THREE.SphereGeometry(0.27, 22, 16), paint('#e8ff4a', { emissive: '#d4f020', emissiveIntensity: 0.4, map: canvas(128, 64, (g) => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 64); g.strokeStyle = '#9ab020'; g.lineWidth = 4; g.beginPath(); for (let x = 0; x <= 128; x += 4) g.lineTo(x, 32 + Math.sin((x / 128) * PI * 4) * 16); g.stroke(); }) })), shade = flat(scene, INK, 0, 0.34, 0.5), drop = flat(scene, '#ffffff', 0.42, 0.56), star = new THREE.Mesh(new THREE.ShapeGeometry(new THREE.Shape(Array.from({ length: 10 }, (_, i) => new THREE.Vector2(Math.sin(i * PI / 5) * (i % 2 ? 0.62 : 1.4), Math.cos(i * PI / 5) * (i % 2 ? 0.62 : 1.4))))).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd21f', transparent: true, opacity: 0.85, depthWrite: false })); star.position.y = 0.075; star.renderOrder = 3; star.visible = false; scene.add(star);
  // a ribbon behind the ball, in the color of the shot. It is made of twenty puffs that shrink
  const N = 20, tail = new THREE.InstancedMesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false }), N), M = new THREE.Matrix4(), way = []; tail.frustumCulled = false; scene.add(tail);
  const rack = (c) => merged([[c, new THREE.TorusGeometry(0.42, 0.055, 10, 30).scale(1, 1.18, 1).translate(0, 1.05, 0)], ['#fff8ea', new THREE.CylinderGeometry(0.4, 0.4, 0.012, 24).rotateX(PI / 2).scale(1, 1.18, 1).translate(0, 1.05, 0)], ['#fff3d1', new THREE.CylinderGeometry(0.045, 0.045, 0.3, 10).translate(0, 0.42, 0)], [INK, new THREE.CylinderGeometry(0.065, 0.075, 0.42, 10).translate(0, 0.1, 0)]].map(([k, g]) => [k, g.rotateX(-PI / 2)])), gear = gearMaterial(), rackets = [rack(TEAMS[0]), rack(TEAMS[1])];
  const held = new Map(), hold = (i) => { const m = ses.models[i], had = held.get(i); if (had?.m === m) return had.o; const o = new THREE.Mesh(rackets[s.birds[i].team], gear), w = m.wings.find((q) => q.side < 0).g; o.castShadow = true; o.position.set(0, -0.1, -0.7); w.add(o); held.set(i, { m, o }); return o; };
  const flairs = [], charge = s.birds.map(() => flat(scene, '#ffd21f', 1.18, 1.42)), aimPt = [0, 0, 0]; let joy = 0;
  return {
    flair: (i, v, dt, t) => (s.phase === 'done' ? null : (flairs[i] ??= new Flair()).step(tennisPose(s, s.birds[i], v, t), dt)),
    update(dt, t, view) {
      const o = s.ball, live = s.play === 'live', K = SHOTS[o.kind]; ball.position.set(o.x, o.y, o.z); ball.rotation.set(o.roll, o.roll * 0.4, 0); const big = o.fierce ? 1.5 : 1.15; ball.scale.setScalar(big); shade.visible = o.y > 0; shade.position.set(o.x, 0.08, o.z); shade.scale.setScalar(1 + clamp(o.y / 6, 0, 0.8)); if (way[0] && Math.hypot(o.x - way[0][0], o.z - way[0][2]) > 4) way.length = 0; if (dt) { way.unshift([o.x, o.y, o.z]); way.length = Math.min(way.length, N); } if (!live) way.length = Math.min(way.length, 1);
      for (let i = 0; i < N; i++) { const p = way[i]; if (!p || i < 1) M.makeScale(0, 0, 0); else M.makeScale(1, 1, 1).multiplyScalar(big * (1 - i / N)).setPosition(...p); tail.setMatrixAt(i, M); } tail.instanceMatrix.needsUpdate = true; tail.material.color.set(o.weak ? '#ffffff' : K.color);
      const F = live && s.fate && s.turn >= 0 ? s.fate : null; drop.visible = !!F; if (F) { const left = Math.max(0, F.strike.t - s.flown); drop.position.set(F.strike.x, 0.07, F.strike.z); drop.scale.setScalar(1 + left * 1.3); drop.material.color.set(K.color); } star.visible = !!(s.star && live); if (star.visible) { star.position.x = s.star.x; star.position.z = s.star.z; star.rotation.y = t * 1.2; star.scale.setScalar(1 + 0.07 * Math.sin(t * 5)); }
      joy = lerp(joy, s.phase === 'done' ? 1 : s.play === 'dead' ? 0.75 : s.rally > 9 ? 0.3 : 0.05, 1 - Math.exp(-4 * dt)); fans(t, joy); judge.rotation.y = clamp(o.z / L, -1, 1) * 0.9;
      view.forEach((v, i) => {
        const b = s.birds[i], m = ses.models[i], R = hold(i), rw = wingOf(m, -1), lw = wingOf(m, 1), w = rw.g, ring = charge[i]; R.visible = b.role === 'on' && s.phase !== 'done'; ring.visible = !!b.prep && b.prep.key !== 'save'; if (ring.visible) { const full = b.prep.charge; ring.position.set(v.x, 0.09, v.z); ring.scale.setScalar(1.7 - 0.7 * full); ring.material.color.set(SHOTS[b.prep.kind]?.color ?? '#ffd21f'); ring.material.opacity = 0.45 + 0.5 * full; } if (!R.visible) return;
        const q = b.swing, a = q ? s.time - q.t : 9, serving = b.id === s.server && s.play === 'toss', holdingServe = b.id === s.server && (s.play === 'serve' || s.play === 'walk');
        // Off-wing tip acts as the hand holding and tossing the ball on serves
        if (holdingServe) wingTipReach(lw, o.x, o.y, o.z, 0.95, { maxScale: 1.65 });
        else if (serving && s.t < 0.4) wingTipReach(lw, o.x, Math.min(o.y, v.y + 3.1), o.z, clamp(1 - s.t / 0.4, 0, 1) * 0.9, { maxScale: 1.75 });
        if (a < 0.38) {
          const p = clamp(a / 0.28, 0, 1), h = ease(p), fx = Math.sin(v.psi), fz = Math.cos(v.psi), rx = Math.cos(v.psi), rz = -Math.sin(v.psi);
          if (q.k === 'over') m.lean.rotation.x += 0.45 * Math.sin(Math.min(1, a / 0.32) * PI);
          else { m.root.rotation.y += q.side * lerp(-0.55, 0.95, h); m.lean.rotation.x += 0.14; if (q.hit === false) m.lean.rotation.z += q.side * 0.28 * Math.sin(p * PI); }
          if (q.cx !== undefined) {
            const hitPt = [q.cx, q.cy, q.cz];
            // On a hit, the racket passes right through the ball contact point at impact (a ~ 0..0.06) and sweeps into follow-through; on a miss, it whiffs through the off-target point
            const from = q.k === 'over'
              ? [v.x - fx * 0.55 - rx * 0.25, v.y + 3.15, v.z - fz * 0.55 - rz * 0.25]
              : [v.x - fx * 0.5 - rx * q.side * 1.15, clamp(q.cy + 0.1, 0.6, 2.7), v.z - fz * 0.5 - rz * q.side * 1.15];
            const through = q.k === 'over'
              ? [v.x + fx * 1.15 + rx * 0.65, v.y + 0.85, v.z + fz * 1.15 + rz * 0.65]
              : [v.x + fx * 1.05 + rx * q.side * 1.15, clamp(q.cy + 0.65, 1.1, 3.2), v.z + fz * 1.05 + rz * q.side * 1.15];
            const u = q.hit === false ? p : lerp(0.36, 1, p);
            sweepArc(from, hitPt, through, u, 0.45, aimPt);
            wingTipReach(rw, aimPt[0], aimPt[1], aimPt[2], 1, RACKET_IK);
          } else {
            w.scale.set(1, 1.1, 1.35);
            if (q.k === 'over') w.rotation.set(lerp(-2.9, 0.2, h), PI, 0);
            else w.rotation.set(-0.35, PI, 0);
          }
        }
        else if (serving) { w.rotation.set(-2.7, PI, 0); w.scale.set(1, 1.1, 1.35); m.lean.rotation.x -= 0.15; }
        else if (b.lunge) {
          wingTipReach(rw, o.x, clamp(o.y, 0.5, 2.6), o.z, 0.9, { ...RACKET_IK, maxScale: 1.65 });
        }
        else if (b.prep) {
          const o2 = s.ball, high = o2.y > 2.3, c = b.prep.charge, side = (o2.x - v.x) * (b.team ? 1 : -1) > 0 ? -1 : 1;
          w.scale.set(1, 1.1, 1.3);
          if (high) w.rotation.set(-2.6, PI, 0);
          else { m.root.rotation.y += side * (0.45 + 0.5 * c); w.rotation.set(-0.5 - 0.2 * c, PI, 0); }
        }
        else { w.rotation.set(-0.9 + 0.06 * Math.sin(t * 4 + i), PI * 0.92, 0); w.scale.set(1, 1.05, 1.2); }
      });
    },
  };
}
