// What Flootball looks like: a striped field with crisp painted lines, forked goal posts, two stands full of birds, helmets, the egg-shaped ball, and the two lines television draws.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { merged, gearMaterial } from '../render/gear.js';
import { BAR, END, GOAL, POST, SIDE, YD, zOf } from './flootball.js';
import { HASH } from './flootRules.js';
import { deep, hue } from './teams.js';
import { INK, calmLand, canvas, crowd, floaters, mesh, paint } from './setkit.js';
import { wingHandsHold, wingOf, wingTipReach } from './wingReach.js';

const PI = Math.PI;
export function flootSet(s, scene, ses) {
  calmLand(ses, '#3b2a78', '#46338a');
  const flat = (w, d, x, z, y = 0) => new THREE.PlaneGeometry(w, d).rotateX(-PI / 2).translate(x, y, z), lay = (geo, color, y, o = {}) => { const m = mesh(scene, geo, paint(color, { roughness: 0.95, ...o }), 0, y, 0); m.castShadow = false; return m; };
  // Grass in bands of ten yards, end zones in the colours of the teams. Lines are real strips, so they stay sharp from any distance.
  lay(flat(SIDE * 2 + 26, END * 2 + 22, 0, 0), '#2f7d5c', -0.04); const bands = [], other = []; for (let i = 0; i < 10; i++) (i % 2 ? bands : other).push(['#ffffff', flat(SIDE * 2, 15, 0, -GOAL + 7.5 + i * 15)]); lay(merged(bands), '#3f9d74', 0); lay(merged(other), '#48ab80', 0);
  const white = []; const add = (w, d, x, z) => white.push(['#ffffff', flat(w, d, x, z)]); for (const k of [-1, 1]) { add(0.9, END * 2 + 1.8, k * (SIDE + 0.45), 0); add(SIDE * 2, 0.9, 0, k * (END + 0.45)); add(SIDE * 2, 0.34, 0, k * GOAL); add(1.6, 0.22, 0, k * (GOAL - 3 * YD)); }
  for (let y = 5; y < 100; y += 5) add(SIDE * 2, 0.2, 0, (y - 50) * YD); for (let y = 1; y < 100; y++) if (y % 5) for (const x of [-SIDE + 0.6, -HASH * YD, HASH * YD, SIDE - 0.6]) add(0.9, 0.16, x, (y - 50) * YD); lay(merged(white), '#fff8e6', 0.018);
  // Numbers every ten yards, readable from both sides, and the names in the end zones.
  const word = (text, w, h, x, z, turn, color = '#fff8e6') => { const t = canvas(512, Math.round((512 * h) / w), (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = color; g.font = `${H * 0.92}px "Arial Rounded MT Bold",system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H * 0.54, W * 0.97); }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false })); m.rotation.set(-PI / 2, 0, turn); m.position.set(x, 0.03, z); m.receiveShadow = true; m.renderOrder = 1; scene.add(m); };
  for (let y = 10; y < 100; y += 10) for (const k of [-1, 1]) word(`${y > 50 ? 100 - y : y}`, 6.4, 4, k * 27, (y - 50) * YD, k > 0 ? PI / 2 : -PI / 2);
  for (const t of [0, 1]) { const k = t ? 1 : -1; lay(flat(SIDE * 2, 15, 0, k * (GOAL + 7.5)), s.clubs ? deep(s.clubs[0].color) : t ? '#2a86c4' : '#cf3f86', 0.005); word(s.clubs ? s.clubs[0].nick.toUpperCase() : t ? 'FLOCK' : 'SQUAWK', 60, 11, 0, k * (GOAL + 7.5), t ? PI : 0); }
  const posts = [[], []], gold = paint('#ffd21f', { emissive: '#7a5600', emissiveIntensity: 0.5 }), tube = (a, b, r) => { const d = new THREE.Vector3().subVectors(b, a), m = mesh(scene, new THREE.CylinderGeometry(r, r, d.length(), 12), gold); posts[a.z > 0 ? 1 : 0].push(m); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const k of [-1, 1]) { const z = k * END; tube(V(0, 0, z + k * 3), V(0, BAR - 1, z + k * 3), 0.3); tube(V(0, BAR - 1, z + k * 3), V(0, BAR, z), 0.26); tube(V(-POST, BAR, z), V(POST, BAR, z), 0.2); for (const q of [-1, 1]) { tube(V(q * POST, BAR, z), V(q * POST, BAR + 13, z), 0.17); const pylon = mesh(scene, new THREE.BoxGeometry(0.5, 1.4, 0.5), paint('#ff7a14'), q * SIDE, 0.7, k * GOAL); pylon.castShadow = false; } }
  // The stands: two long sides, and a horseshoe behind one end.
  const seats = [], rows = 5, step = ['#5b2a7d', '#7a4be0'], bench = [[], []]; for (let j = 0; j < rows; j++) { const x = SIDE + 13 + j * 3, h = 1.6 + j * 1.7; for (const k of [-1, 1]) { bench[j % 2].push(['#ffffff', new THREE.BoxGeometry(3, h, END * 2 - 6).translate(k * x, h / 2, 0)]); for (let i = 0; i < 44; i++) seats.push([k * x, h, -END + 6 + ((i + 0.5 + (j % 2) * 0.4) / 44) * (END * 2 - 12), k * PI / 2, (i * 7 + j * 13) % 11]); } const z = END + 14 + j * 3; bench[j % 2].push(['#ffffff', new THREE.BoxGeometry(SIDE * 2 + 6, h, 3).translate(0, h / 2, z)], ['#ffffff', new THREE.BoxGeometry(SIDE * 2 + 6, h, 3).translate(0, h / 2, -z)]); for (let i = 0; i < 20; i++) for (const k of [-1, 1]) seats.push([-SIDE + ((i + 0.5) / 20) * SIDE * 2, h, k * z, k > 0 ? 0 : PI, (i * 5 + j * 3) % 11]); }
  bench.forEach((L, i) => mesh(scene, merged(L), paint(step[i]), 0, 0, 0)); const fans = crowd(scene, seats); floaters(scene, [[-76, 2, 50, 2.2], [76, 2, 50, 2.2], [-76, 2, -50, 2.2], [76, 2, -50, 2.2], [-60, 4, 122, 2.4], [60, 4, 122, 2.4], [-60, 4, -122, 2.4], [60, 4, -122, 2.4]]);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { tube(V(x * 66, 0, z * 66), V(x * 66, 34, z * 66), 0.7); const lamp = mesh(scene, new THREE.BoxGeometry(12, 6, 1.4), paint('#fff6d8', { emissive: '#ffe9a8', emissiveIntensity: 0.9 }), x * 66, 36, z * 66); lamp.lookAt(0, 6, 0); }
  // The ball, its shadow, where it will come down, the line of scrimmage in blue and the line to gain in yellow.
  const shape = new THREE.SphereGeometry(0.3, 22, 16); shape.scale(1, 1, 1.75); const ball = mesh(scene, shape, paint('#ffffff', { map: canvas(256, 128, (g) => { g.fillStyle = '#8a4a22'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff3d1'; g.fillRect(0, 22, 256, 9); g.fillRect(0, 97, 256, 9); for (let i = 0; i < 6; i++) g.fillRect(60, 46 + i * 7, 14, 3); g.fillRect(65, 44, 4, 42); }) }));
  const ring = (a, b, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.renderOrder = 3; scene.add(m); return m; }, under = ring(0, 0.42, INK, 0.5), drop = ring(1.1, 1.45, '#ffd21f', 0.9), strip = (c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(SIDE * 2, 0.36).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false })); m.renderOrder = 2; m.position.y = 0.05; scene.add(m); return m; }, scrim = strip('#2f6bff'), gain = strip('#ffd21f');
  const arrow = mesh(scene, merged([['#ffffff', new THREE.BoxGeometry(0.7, 0.08, 9).translate(0, 0, 4.5)], ['#ffffff', new THREE.ConeGeometry(1.4, 2.6, 3).rotateX(PI / 2).scale(1, 0.06, 1).translate(0, 0, 10)]]), new THREE.MeshBasicMaterial({ color: '#ffd21f' }), 0, 0.3, 0, false);
  // Everybody wears a helmet in the colour of the team, with a stripe and a cage.
  const cap = (t) => merged([[hue(s, t), new THREE.SphereGeometry(0.47, 20, 14, 0, PI * 2, 0, PI * 0.62).translate(0, 0.05, 0.04)], ['#ffffff', new THREE.TorusGeometry(0.475, 0.055, 6, 20, PI).rotateY(PI / 2).translate(0, 0.05, 0.04)], ...[0, 1].map((i) => ['#e8e2ff', new THREE.TorusGeometry(0.42, 0.035, 6, 14, PI).rotateX(PI / 2).rotateY(PI).translate(0, -0.12 - i * 0.16, -0.12)])]), caps = [cap(0), cap(1)], worn = []; const wear = (i) => { const m = ses.models[i], h = m.head ?? m.root, o = new THREE.Mesh(caps[s.birds[i].team], gearMaterial()); o.castShadow = true; h.add(o); worn[i] = o; };
  ses.models.forEach((m, i) => { if (m.head) wear(i); }); let joy = 0.2, turn = 0; const spot = new THREE.Vector3();
  return { focus: () => spot, dress: (i) => { if (ses.models[i].head) wear(i); }, update(dt, t, view) {
    /* The posts behind the attack would stand right in front of the camera. */
    for (const i of [0, 1]) { const z = ses.cams?.[0].position.z ?? 0, on = i ? z < END - 9 : z > 9 - END; if (posts[i][0].visible !== on) for (const m of posts[i]) m.visible = on; }
    const o = s.ball, P = s.play === 'live' || s.play === 'dead' ? s.P : null, c = o.by >= 0 ? view[o.by] : null, carrier = o.by >= 0 ? s.birds[o.by] : null, air = ['air', 'boot', 'goal'].includes(o.mode);
    const stiffing = carrier && carrier.moveT > 0 && carrier.move === 'stiff', handSign = stiffing ? 1 : -1;
    const side = c ? { x: c.x + handSign * Math.cos(c.psi) * 0.52, y: c.y + (carrier.down ? 0.6 : 1.75), z: c.z - handSign * Math.sin(c.psi) * 0.52 } : o;
    ball.position.set(side.x, side.y, side.z); turn += dt * (air ? 13 : 0); if (air) { ball.lookAt(o.x + o.vx, o.y + o.vy, o.z + o.vz); if (o.mode === 'air') ball.rotateZ(turn); else ball.rotateX(turn * 0.7); } else if (c) ball.rotation.set(0.3, c.psi, 0); else ball.rotation.set(o.mode === 'loose' ? o.spin : s.play === 'call' || s.play === 'set' ? 0 : 0.2, 0.2, 0); ball.scale.setScalar(air ? 1.6 : 1.25);
    under.visible = air || o.mode === 'loose'; under.position.set(o.x, 0.06, o.z); const L = o.mode === 'air' ? { x: o.tx, z: o.tz } : o.mode === 'boot' && P?.land ? P.land : null; drop.visible = !!L; if (L) { drop.position.set(L.x, 0.07, L.z); drop.scale.setScalar(1 + 0.12 * Math.sin(t * 5)); }
    const R = s.g, on = ['play', 'try', 'two'].includes(R.mode) && s.play !== 'dead'; scrim.visible = on; scrim.position.z = s.los; gain.visible = on && R.mode === 'play' && R.line < 100; gain.position.z = zOf(s, R.line);
    const M = s.meter; arrow.visible = !!M && s.play === 'set' && M.st < 2; if (arrow.visible) { const goal = ['goal', 'point', 'fairkick'].includes(s.pick[R.off].list[s.pick[R.off].i]), aim = goal ? Math.atan2(-s.x0, END * s.dir - s.los) : s.dir > 0 ? 0 : PI; arrow.position.set(s.x0, 0.4, s.los + s.dir * 2); arrow.rotation.y = aim - M.a * 0.12 - M.aim * 0.28; }
    const b = air ? o : c ?? o, fx = s.play === 'call' ? s.los : b.z; spot.set(lerp(spot.x, b.x * 0.5, Math.min(1, 4 * dt)), 0, Math.abs(spot.z - fx) > 60 ? fx : lerp(spot.z, fx, Math.min(1, 4 * dt)));
    joy = lerp(joy, s.phase === 'done' || (s.call && s.time < s.call.until && /TOUCHDOWN|good|Intercepted|Fumble|hit!/.test(s.call.text)) ? 1 : s.play === 'live' ? 0.4 : 0.12, 1 - Math.exp(-3 * dt)); fans(t, joy);
    view.forEach((v, i) => {
      const q = s.birds[i], m = ses.models[i]; if (s.phase === 'done') return;
      const bp = ball.position, dist = Math.hypot(bp.x - v.x, bp.z - v.z);
      if (q.down) { m.lean.rotation.x = -1.25; m.root.position.y = Math.max(0, v.y) - 0.15; }
      else if (q.moveT > 0 && q.move === 'knee') { m.lean.rotation.x += 0.3; m.root.position.y = v.y - 0.62; }
      else if (q.moveT > 0 && q.move === 'stiff') {
        const rw = wingOf(m, -1), lw = wingOf(m, 1);
        rw.g.rotation.set(-1.5, PI, 0); rw.g.scale.set(1, 1.1, 1.5);
        if (o.by === i) wingTipReach(lw, bp.x, bp.y, bp.z, 0.95, { maxScale: 1.7 });
      }
      else if (q.moveT > 0 && ['truck', 'reach', 'joy', 'pump'].includes(q.move)) {
        const k = q.move, a = wingOf(m, -1).g;
        if (k === 'truck') m.lean.rotation.x += 0.7;
        else if (k === 'reach') { m.lean.rotation.x += 0.55; a.rotation.set(-1.5, PI, 0); a.scale.set(1, 1.1, 1.6); }
        else if (k === 'pump') { a.rotation.set(-2.6, PI, 0); a.scale.set(1, 1.1, 1.4); }
        else { m.lean.rotation.z = Math.sin(t * 14) * 0.25; for (const e of m.wings) { e.g.rotation.set(-2.7 + Math.sin(t * 14) * 0.3, e.side < 0 ? PI : -PI, 0); e.g.scale.set(1, 1.1, 1.4); } }
      }
      else if (o.by === i) {
        // Ball carrier tucks/holds the football with wing tip(s)
        if (q.tuck) wingHandsHold(m, bp.x, bp.y, bp.z, v.psi, 0.26, 0.95, { maxScale: 1.75 });
        else wingTipReach(wingOf(m, -1), bp.x, bp.y, bp.z, 0.95, { maxScale: 1.7 });
      }
      else if (s.play === 'live' && o.by < 0 && ['air', 'boot', 'loose'].includes(o.mode) && dist < 4.8 && bp.y < v.y + 4.5) {
        // Receivers, returners, and defenders reach wing tips directly to catch, scoop, or swat the football
        const k = clamp(1 - dist / 5.2, 0.35, 0.95);
        if (q.swatT > 0) {
          const rightProj = (bp.x - v.x) * Math.cos(v.psi) - (bp.z - v.z) * Math.sin(v.psi);
          wingTipReach(wingOf(m, rightProj < 0 ? 1 : -1), bp.x, bp.y, bp.z, 0.95, { maxScale: 2.15 });
        } else {
          wingHandsHold(m, bp.x, Math.max(bp.y, v.y + 0.45), bp.z, v.psi, 0.26, k, { maxScale: 2.05 });
        }
      }
      else if (s.play === 'live' && o.by >= 0 && q.hitT > 0 && (q.hitK === 'strip' || q.hitK === 'wrap') && dist < 3.0) {
        // Defender reaching with wing tips to strip the ball or wrap up the carrier
        if (q.hitK === 'strip') {
          const rightProj = (bp.x - v.x) * Math.cos(v.psi) - (bp.z - v.z) * Math.sin(v.psi);
          wingTipReach(wingOf(m, rightProj < 0 ? 1 : -1), bp.x, bp.y, bp.z, 0.9, { maxScale: 2.1 });
        } else wingHandsHold(m, bp.x, bp.y, bp.z, v.psi, 0.45, 0.8, { maxScale: 1.9 });
      }
      else if (q.eng >= 0) { m.lean.rotation.x += 0.3; for (const w of m.wings) { w.g.rotation.set(-1.35, w.side < 0 ? PI : -PI, 0); w.g.scale.set(1, 1.05, 1.25); } }
      else if (s.play === 'set' && s.meter === null && q.seat && Math.abs(v.z - s.los) < 3) m.lean.rotation.x += 0.45;
    });
  } };
}
