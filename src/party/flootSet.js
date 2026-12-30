// What Flootball looks like: a striped field with crisp painted lines, forked goal posts, two stands full of birds, helmets, the egg-shaped ball, and the two lines television draws.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { merged, gearMaterial } from '../render/gear.js';
import { BAR, END, GOAL, POST, SIDE, YD, zOf } from './flootball.js';
import { HASH } from './flootRules.js';
import { deep, hue } from './teams.js';
import { INK, canvas, crowd, mesh, paint } from './setkit.js';
import { Flair, point } from './hoopsFlair.js';
import { wingHandsHold, wingOf, wingTipReach } from './wingReach.js';

const PI = Math.PI, { sin, cos, abs, max, min } = Math, c01 = (v) => clamp(v, 0, 1), ease = (t) => t * t * (3 - 2 * t), hump = (u) => sin(c01(u) * PI);
const both = (o, u, f) => (k) => point(k, o, u, f);

/** Full-body procedural pose for Flootball: catches, broken tackles, directional hits/falls, collisions, throws, kicks, blocking, shed moves, and runner moves. */
export function flootPose(s, b, v, t) {
  if (!b || s.phase === 'done') return null;
  const o = s.ball, H = s.P?.haul;
  // 1. Down / falling: smooth eased fall tailored to tackle/slide/dive/fumble kind
  if (b.down) {
    const k = ease(c01((b.fallAge ?? 0.25) / 0.22)), dir = b.fallDir || 1;
    if (b.fallK === 'slide') return { flip: -1.02 * k, up: -0.62 * k, hip: (q) => (q > 0 ? 1.15 : 0.35) * k, knee: (q) => (q > 0 ? 0.1 : 1.55) * k, wing: both(0.95, 0.15, -0.35), neck: (q) => [0, 0.12 * q, 0.25 * q * k] };
    if (b.fallK === 'dive') return { flip: 1.28 * k, up: -0.35 * k, hip: () => -0.6 * k, knee: () => 0.25 * k, wing: both(0.35, 0.2, 1), reach: 1.75, neck: (q) => [0, 0.1 * q, 0.35 * q * k] };
    if (b.fallK === 'knee') return { up: -0.62 * k, pitch: 0.28 * k, hip: (q) => (q > 0 ? 1.35 : -0.35) * k, knee: (q) => (q > 0 ? 1.45 : 1.55) * k, wing: both(0.35, -0.25, 0.75) };
    if (b.fallK === 'cut') return { flip: 1.32 * k, up: -0.28 * k, hip: (q) => (0.9 + 0.3 * q) * k, knee: () => 1.5 * k, wing: both(0.9, 0.2, 0.4) };
    if (b.fallK === 'big' || b.fallK === 'sack' || b.fallK === 'fumble') {
      const flail = sin(t * 14 + b.id) * 0.35 * (1 - c01(((b.fallAge ?? 0) - 0.35) / 0.4));
      return { flip: -1.35 * k * (dir < 0 ? -1 : 1), roll: 0.22 * k * dir, up: -0.2 * k, hip: (q) => (0.65 + 0.45 * q) * k, knee: () => 0.9 * k, wing: (q) => point(q, 1, 0.55 + flail * q, -0.35), neck: (q) => [0, -0.15 * q, -0.35 * q * k] };
    }
    return { flip: -1.2 * k, up: -0.2 * k, hip: (q) => (0.5 + 0.35 * q) * k, knee: () => 0.85 * k, wing: both(0.9, 0.2, -0.3) };
  }
  // 2. Dragging / hauled tackler
  if (H && H.c === b.id) {
    const churn = sin(t * 22);
    return { up: -0.26, pitch: 0.64, roll: 0.12 * churn, hip: (q) => 0.6 + 0.95 * (q > 0 ? churn : -churn), knee: (q) => 0.9 + 0.6 * abs(q > 0 ? churn : -churn), wing: both(0.35, -0.1, 0.7), neck: (q) => [0, -0.1 * q, 0.35 * q], legs: 0.9 };
  }
  if (H && H.d === b.id) {
    return { up: -0.44, pitch: 0.58, roll: -0.18 * (H.side || 1), hip: (q) => 0.7 + 0.3 * q, knee: () => 1.35, wing: both(0.28, 0.1, 1), reach: 1.75 };
  }
  // 3. Broken tackle recoil & shrug-off on runner, plus missed-tackle stumble on defender
  if (b.brokeT > 0) {
    const u = c01(1 - b.brokeT / 0.48), k = hump(u), sgn = b.brokeDir || 1;
    return { up: -0.28 * k, dx: 0.35 * sgn * k, roll: -0.48 * sgn * k, twist: 0.75 * sgn * sin(u * PI * 1.4), pitch: 0.28 * k, hip: (q) => 0.55 + 0.5 * q * sgn * k, knee: () => 1.05 * k, wing: (q) => (q === sgn ? point(q, 0.95, 0.55 * k, -0.45) : point(q, 0.28, -0.05, 0.85)), neck: (q) => [0.28 * sgn * k * q, -0.12 * k * q, 0.2 * k * q], legs: 0.55 * k };
  }
  if (b.missT > 0) {
    const u = c01(1 - b.missT / 0.46), k = hump(u), sgn = b.brokeDir || 1;
    return { up: -0.34 * k, dz: 0.32 * k, pitch: 0.78 * k, roll: 0.44 * sgn * k, twist: -0.58 * sgn * k, hip: (q) => (q > 0 ? 0.95 : -0.45) * k, knee: () => 1.15 * k, wing: (q) => point(q, 1, 0.35 * sin(t * 16 + q), 0.45), neck: (q) => [0.25 * sgn * k * q, -0.18 * k * q, 0.35 * k * q], legs: 0.65 * k };
  }
  // 4. Catch / interception / breakup / scoop / muff reactions
  if (b.catchT > 0) {
    const u = c01(1 - b.catchT / 0.55), k = hump(u), pull = ease(c01(u / 0.45));
    if (b.catchK === 'pick') return { up: 0.24 * k, pitch: -0.26 * k, twist: 0.35 * sin(u * PI * 2), wing: both(0.25, lerp(0.95, 0.15, pull), 0.75), neck: (q) => [0, 0.25 * k * q, 0], legs: 0.4 * k };
    if (b.catchK === 'spec') return { up: -0.22 * k, pitch: 0.72 * k, roll: 0.45 * k * (b.id % 2 ? 1 : -1), hip: (q) => -0.45 * k + 0.2 * q, knee: () => 0.4 * k, wing: both(0.2, 0.55, 1), reach: 1.9, legs: 0.7 * k };
    if (b.catchK === 'toe') { const inward = -(Math.sign(b.x) || 1); return { up: -0.14 * k, roll: 0.42 * inward * k, pitch: 0.22 * k, hip: () => 0.25 * k, knee: () => 0.15 * k, wing: both(0.25, 0.25, 0.95), neck: (q) => [0.2 * inward * k * q, 0, 0.25 * k * q], legs: 0.65 * k }; }
    if (b.catchK === 'high') return { up: 0.18 * k, pitch: -0.22 * k, wing: both(0.22, lerp(1, 0.1, pull), 0.7), neck: (q) => [0, 0.2 * k * q, 0], legs: 0.35 * k };
    if (b.catchK === 'safe') return { up: -0.34 * k, pitch: 0.35 * k, hip: () => 0.85 * k, knee: () => 1.35 * k, wing: both(0.18, -0.1, 0.85), legs: 0.65 * k };
    if (b.catchK === 'scoop') return { up: -0.48 * k, pitch: 0.75 * k, hip: () => 0.9 * k, knee: () => 1.35 * k, wing: both(0.25, -0.6, 0.95), reach: 1.75, legs: 0.75 * k };
    if (b.catchK === 'tip') return { up: 0.2 * k, pitch: -0.2 * k, twist: 0.65 * k, wing: (q) => (q < 0 ? point(q, 0.35, 1, 0.65) : point(q, 0.95, 0.1, -0.35)), reach: 1.9, legs: 0.4 * k };
    if (b.catchK === 'muff') return { pitch: -0.35 * k, roll: 0.22 * sin(u * PI * 3) * k, wing: both(1, 0.65 * k, 0.25), neck: (q) => [0, 0.15 * k * q, -0.25 * k * q], legs: 0.35 * k };
    return { up: -0.12 * k, pitch: 0.24 * k, wing: both(0.25, 0.15, 0.85), legs: 0.25 * k };
  }
  // 5. Throwing / pitching / handoff / spike
  if (b.throwT > 0) {
    const u = c01(1 - b.throwT / 0.42), k = ease(u), snap = hump(u);
    if (b.throwK === 'hand') return { up: -0.18 * snap, pitch: 0.35 * snap, twist: 0.45 * snap, wing: both(0.22, -0.15, 0.95), legs: 0.3 * snap };
    if (b.throwK === 'pitch') return { twist: lerp(-0.65, 0.75, k), roll: 0.25 * snap, wing: (q) => (q < 0 ? point(q, 0.9, -0.15, lerp(-0.5, 0.95, k)) : point(q, 0.7, 0.1, 0.2)), reach: 1.65, legs: 0.35 * snap };
    if (b.throwK === 'spike') return { up: -0.25 * snap, pitch: 0.62 * snap, wing: (q) => (q < 0 ? point(q, 0.15, lerp(0.9, -0.9, k), 0.75) : point(q, 0.8, 0.2, -0.2)), reach: 1.65, legs: 0.5 * snap };
    const hard = b.throwK === 'bullet' ? 1.2 : 0.85;
    return { twist: lerp(-0.85, 0.95, k) * hard, pitch: lerp(-0.22, 0.38, k) * hard, wing: (q) => (q < 0 ? point(q, lerp(0.65, 0.2, k), lerp(0.95, -0.35, k), lerp(-0.65, 1, k)) : point(q, 0.85, 0.2, -0.4)), reach: 1.75, legs: 0.4 * snap };
  }
  // 6. Kicking / punting
  if (b.kickT > 0) {
    const u = c01(1 - b.kickT / 0.52), leg = u < 0.18 ? -0.9 : lerp(-0.7, 1.65, ease(c01((u - 0.15) / 0.32))) * (1 - 0.6 * c01((u - 0.65) / 0.35)), out = 1 - c01((u - 0.72) / 0.28);
    return { pitch: -0.34 * out, twist: -0.4 * sin(u * PI), hipShare: out, kneeShare: out, hip: (q) => (q > 0 ? leg : -0.15), knee: (q) => (q > 0 ? (u < 0.18 ? 1.2 : 0.08) : 0.28), wing: (q) => point(q, 1, 0.35, q > 0 ? -0.65 : 0.65), arms: out };
  }
  // 7. Runner open-field moves
  if (b.moveT > 0 && b.move) {
    if (b.move === 'knee') return { up: -0.62, pitch: 0.28, hip: (q) => (q > 0 ? 1.35 : -0.35), knee: (q) => (q > 0 ? 1.45 : 1.55), wing: both(0.35, -0.25, 0.75) };
    if (b.move === 'stiff') return { roll: 0.28, twist: 0.48, pitch: 0.18, wing: (q) => (q < 0 ? point(q, 0.35, 0.1, 1) : point(q, 0.3, -0.1, 0.75)), reach: 1.85, legs: 0.2 };
    if (b.move === 'truck') return { up: -0.26, pitch: 0.72, hip: (q) => 0.45 + 0.3 * q, knee: () => 0.85, wing: both(0.35, -0.15, 0.75), neck: (q) => [0, -0.18 * q, 0.35 * q], legs: 0.45 };
    if (b.move === 'reach') return { up: -0.22, pitch: 0.68, wing: (q) => (q < 0 ? point(q, 0.15, 0.1, 1) : point(q, 0.85, 0.1, -0.4)), reach: 1.9, legs: 0.3 };
    if (b.move === 'juke') { const u = c01(1 - b.moveT / 0.36), k = hump(u), d = b.jukeDir || 1; return { up: -0.26 * k, dx: 0.42 * d * k, roll: -0.52 * d * k, twist: 0.55 * d * k, knee: () => 1.05 * k, neck: (q) => [-0.25 * d * k * q, -0.1 * k * q, 0.2 * k * q], legs: 0.45 * k }; }
    if (b.move === 'hurdle') { const u = c01(1 - b.moveT / 0.55), k = hump(u); return { pitch: 0.62 * k, hip: (q) => (q > 0 ? 1.65 : 1.15) * k, knee: () => 1.85 * k, wing: both(0.9, 0.35 * k, 0.35), legs: k }; }
    if (b.move === 'stop') { const k = hump(c01(1 - b.moveT / 0.38)); return { up: -0.32 * k, pitch: -0.46 * k, hip: () => 0.95 * k, knee: () => 1.2 * k, wing: both(0.95, 0.2, 0.55), legs: 0.8 * k }; }
    if (b.move === 'spin') return { up: -0.24, roll: 0.25, pitch: 0.22, wing: both(0.35, -0.05, 0.8), legs: 0.25 };
    if (b.move === 'pump') { const k = hump(c01(1 - b.moveT / 0.3)); return { twist: -0.55 * k, pitch: -0.15 * k, wing: (q) => (q < 0 ? point(q, 0.45, 0.95, 0.35 * k) : point(q, 0.8, 0.1, 0.2)), reach: 1.6, legs: 0.25 * k }; }
    if (b.move === 'joy') return { up: 0.28 * abs(sin(t * 14)), roll: 0.25 * sin(t * 14), hip: (q) => 0.9 * max(0, sin(t * 14 + (q > 0 ? 0 : PI))), knee: () => 1.2, wing: both(0.55, 1, 0.2 + 0.3 * sin(t * 14)), neck: (q) => [0, 0.25 * q, 0], legs: 0.55 };
  }
  // 8. Pass-rush shed moves (rip / bull / swim / off)
  if (b.shedT > 0) {
    const u = c01(1 - b.shedT / 0.34), k = hump(u);
    if (b.shedK === 'rip') return { up: -0.25 * k, pitch: 0.42 * k, twist: 0.72 * k, wing: (q) => (q < 0 ? point(q, 0.25, lerp(-0.6, 0.95, u), 0.85) : point(q, 0.85, 0.1, 0.2)), reach: 1.75, legs: 0.4 * k };
    if (b.shedK === 'swim') return { roll: -0.35 * k, twist: -0.85 * k, wing: (q) => (q > 0 ? point(q, 0.35, 1, lerp(-0.4, 0.95, u)) : point(q, 0.85, -0.2, 0.3)), reach: 1.8, legs: 0.35 * k };
    return { up: -0.3 * k, pitch: 0.62 * k, dz: 0.22 * k, wing: both(0.32, 0.1, 1), reach: 1.7, legs: 0.5 * k };
  }
  // 9. General body-to-body collisions & stun stagger
  if (b.bumpT > 0) {
    const k = hump(c01(1 - b.bumpT / 0.32)) * clamp(b.bumpF || 0.6, 0.35, 1), sgn = b.bumpSide || 1;
    return { up: -0.18 * k, dx: 0.28 * sgn * k, roll: -0.4 * sgn * k, twist: 0.52 * sgn * k, pitch: -0.22 * k, wing: (q) => point(q, 0.95, 0.35 * k, q === sgn ? -0.45 : 0.6), neck: (q) => [0.22 * sgn * k * q, -0.1 * k * q, -0.18 * k * q], legs: 0.35 * k };
  }
  if (b.stun > 0.05) {
    const k = c01(b.stun * 2.2);
    return { up: -0.2 * k, roll: 0.32 * k * sin(t * 11 + b.id), twist: 0.42 * k * sin(t * 8 + b.id), pitch: -0.25 * k, wing: (q) => point(q, 1, 0.35 * k, -0.25), legs: 0.35 * k };
  }
  // 10. Trench blocking engagement: rhythmic hand-fighting & drive
  if (b.eng >= 0) {
    const push = sin(t * 9.5 + b.id * 1.7);
    return { up: -0.3 + 0.05 * push, pitch: 0.44 + 0.1 * push, twist: 0.22 * push, hip: (q) => 0.55 + 0.3 * q, knee: () => 1.05, wing: (q) => point(q, 0.35, 0.12 + 0.2 * push * q, 0.95), reach: 1.65, legs: 0.55 };
  }
  // 11. Fair-catch wave
  if (b.fair && o?.mode === 'boot') {
    return { up: -0.1, wing: (q) => (q < 0 ? point(q, 0.3 + 0.55 * sin(t * 14), 1, 0.2) : point(q, 0.8, -0.2, 0.3)), reach: 1.7, legs: 0.2 };
  }
  // 12. Pre-snap 3-point stance for linemen
  if (s.play === 'set' && s.meter === null && b.seat && v && abs(v.z - s.los) < 3) {
    return { up: -0.45, pitch: 0.62, hip: (q) => (q > 0 ? 1.15 : 0.65), knee: () => 1.35, wing: (q) => (q < 0 ? point(q, 0.25, -0.85, 0.65) : point(q, 0.4, -0.35, 0.6)), legs: 0.95 };
  }
  return null;
}

export function flootSet(s, scene, ses) {
  // Clean matte stadium surround instead of wavy psychedelic ground so sidelines & stands stay crisp.
  if (ses.land) ses.land.visible = false;
  const flat = (w, d, x, z, y = 0) => new THREE.PlaneGeometry(w, d).rotateX(-PI / 2).translate(x, y, z), lay = (geo, color, y, o = {}) => { const m = mesh(scene, geo, paint(color, { roughness: 0.96, metalness: 0, ...o }), 0, y, 0); m.castShadow = false; return m; };
  lay(new THREE.CircleGeometry(650, 48).rotateX(-PI / 2), '#21193a', -0.22, { roughness: 1 });
  lay(flat(SIDE * 2 + 52, END * 2 + 48, 0, 0), '#2d2447', -0.14, { polygonOffset: true, polygonOffsetFactor: 4, polygonOffsetUnits: 4 });
  // Clean turf sideline apron, ten-yard grass bands, and end zones with depth-safe spacing & polygonOffset to prevent Z-fighting.
  lay(flat(SIDE * 2 + 24, END * 2 + 22, 0, 0), '#2b6e52', -0.07, { polygonOffset: true, polygonOffsetFactor: 3, polygonOffsetUnits: 3 });
  const bands = [], other = []; for (let i = 0; i < 10; i++) (i % 2 ? bands : other).push(['#ffffff', flat(SIDE * 2, 15, 0, -GOAL + 7.5 + i * 15)]);
  lay(merged(bands), '#3f9d74', 0, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  lay(merged(other), '#48ab80', 0, { polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 2 });
  const white = []; const add = (w, d, x, z) => white.push(['#ffffff', flat(w, d, x, z)]); for (const k of [-1, 1]) { add(0.9, END * 2 + 1.8, k * (SIDE + 0.45), 0); add(SIDE * 2, 0.9, 0, k * (END + 0.45)); add(SIDE * 2, 0.34, 0, k * GOAL); add(1.6, 0.22, 0, k * (GOAL - 3 * YD)); }
  for (let y = 5; y < 100; y += 5) add(SIDE * 2, 0.2, 0, (y - 50) * YD); for (let y = 1; y < 100; y++) if (y % 5) for (const x of [-SIDE + 0.6, -HASH * YD, HASH * YD, SIDE - 0.6]) add(0.9, 0.16, x, (y - 50) * YD);
  lay(merged(white), '#fff8e6', 0.032, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  // Numbers every ten yards, readable from both sides, and the names in the end zones.
  const word = (text, w, h, x, z, turn, color = '#fff8e6') => { const t = canvas(512, Math.round((512 * h) / w), (g, W, H) => { g.clearRect(0, 0, W, H); g.fillStyle = color; g.font = `${H * 0.92}px "Arial Rounded MT Bold",system-ui`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, W / 2, H * 0.54, W * 0.97); }), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.rotation.set(-PI / 2, 0, turn); m.position.set(x, 0.048, z); m.receiveShadow = true; m.renderOrder = 1; scene.add(m); };
  for (let y = 10; y < 100; y += 10) for (const k of [-1, 1]) word(`${y > 50 ? 100 - y : y}`, 6.4, 4, k * 27, (y - 50) * YD, k > 0 ? PI / 2 : -PI / 2);
  for (const t of [0, 1]) { const k = t ? 1 : -1; lay(flat(SIDE * 2, 15, 0, k * (GOAL + 7.5)), s.clubs ? deep(s.clubs[0].color) : t ? '#2a86c4' : '#cf3f86', 0.012, { polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); word(s.clubs ? s.clubs[0].nick.toUpperCase() : t ? 'FLOCK' : 'SQUAWK', 60, 11, 0, k * (GOAL + 7.5), t ? PI : 0); }
  const posts = [[], []], gold = paint('#ffd21f', { emissive: '#7a5600', emissiveIntensity: 0.5 }), tube = (a, b, r) => { const d = new THREE.Vector3().subVectors(b, a), m = mesh(scene, new THREE.CylinderGeometry(r, r, d.length(), 12), gold); posts[a.z > 0 ? 1 : 0].push(m); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); }, V = (x, y, z) => new THREE.Vector3(x, y, z);
  for (const k of [-1, 1]) { const z = k * END; tube(V(0, 0, z + k * 3), V(0, BAR - 1, z + k * 3), 0.3); tube(V(0, BAR - 1, z + k * 3), V(0, BAR, z), 0.26); tube(V(-POST, BAR, z), V(POST, BAR, z), 0.2); for (const q of [-1, 1]) { tube(V(q * POST, BAR, z), V(q * POST, BAR + 13, z), 0.17); const pylon = mesh(scene, new THREE.BoxGeometry(0.5, 1.4, 0.5), paint('#ff7a14'), q * SIDE, 0.7, k * GOAL); pylon.castShadow = false; } }
  // Clean stadium stands: inset tiers (2.92 vs 3.0 spacing) eliminate coplanar Z-fighting; clean matte concrete tones.
  const seats = [], rows = 5, step = ['#3a3154', '#4a4068'], bench = [[], []]; for (let j = 0; j < rows; j++) { const x = SIDE + 13.5 + j * 3, h = 1.6 + j * 1.7; for (const k of [-1, 1]) { bench[j % 2].push(['#ffffff', new THREE.BoxGeometry(2.92, h, END * 2 - 4).translate(k * x, h / 2, 0)]); for (let i = 0; i < 44; i++) seats.push([k * x, h, -END + 6 + ((i + 0.5 + (j % 2) * 0.4) / 44) * (END * 2 - 12), k * PI / 2, (i * 7 + j * 13) % 11]); } const z = END + 14.5 + j * 3; bench[j % 2].push(['#ffffff', new THREE.BoxGeometry(SIDE * 2 + 12, h, 2.92).translate(0, h / 2, z)], ['#ffffff', new THREE.BoxGeometry(SIDE * 2 + 12, h, 2.92).translate(0, h / 2, -z)]); for (let i = 0; i < 20; i++) for (const k of [-1, 1]) seats.push([-SIDE + ((i + 0.5) / 20) * SIDE * 2, h, k * z, k > 0 ? 0 : PI, (i * 5 + j * 3) % 11]); }
  bench.forEach((L, i) => { const m = mesh(scene, merged(L), paint(step[i], { roughness: 0.95, metalness: 0 }), 0, 0, 0); m.castShadow = false; }); const fans = crowd(scene, seats);
  for (const [x, z] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { tube(V(x * 66, 0, z * 66), V(x * 66, 34, z * 66), 0.7); const lamp = mesh(scene, new THREE.BoxGeometry(12, 6, 1.4), paint('#fff6d8', { emissive: '#ffe9a8', emissiveIntensity: 0.9 }), x * 66, 36, z * 66); lamp.lookAt(0, 6, 0); }
  // The ball, its shadow, where it will come down, the line of scrimmage in blue and the line to gain in yellow.
  const shape = new THREE.SphereGeometry(0.3, 22, 16); shape.scale(1, 1, 1.75); const ball = mesh(scene, shape, paint('#ffffff', { map: canvas(256, 128, (g) => { g.fillStyle = '#8a4a22'; g.fillRect(0, 0, 256, 128); g.fillStyle = '#fff3d1'; g.fillRect(0, 22, 256, 9); g.fillRect(0, 97, 256, 9); for (let i = 0; i < 6; i++) g.fillRect(60, 46 + i * 7, 14, 3); g.fillRect(65, 44, 4, 42); }) }));
  const ring = (a, b, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(a, b, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false })); m.renderOrder = 3; scene.add(m); return m; }, under = ring(0, 0.42, INK, 0.5), drop = ring(1.1, 1.45, '#ffd21f', 0.9), strip = (c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(SIDE * 2, 0.36).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.85, depthWrite: false })); m.renderOrder = 2; m.position.y = 0.068; scene.add(m); return m; }, scrim = strip('#2f6bff'), gain = strip('#ffd21f');
  const arrow = mesh(scene, merged([['#ffffff', new THREE.BoxGeometry(0.7, 0.08, 9).translate(0, 0, 4.5)], ['#ffffff', new THREE.ConeGeometry(1.4, 2.6, 3).rotateX(PI / 2).scale(1, 0.06, 1).translate(0, 0, 10)]]), new THREE.MeshBasicMaterial({ color: '#ffd21f' }), 0, 0.3, 0, false);
  // Everybody wears a helmet in the colour of the team, with a stripe and a cage (FrontSide + clear shell clearance eliminates Z-fighting flicker).
  const capMat = gearMaterial().clone(); capMat.side = THREE.FrontSide;
  const cap = (t) => merged([[hue(s, t), new THREE.SphereGeometry(0.515, 20, 14, 0, PI * 2, 0, PI * 0.62).translate(0, 0.06, 0.04)], ['#ffffff', new THREE.TorusGeometry(0.53, 0.032, 6, 20, PI).rotateY(PI / 2).translate(0, 0.06, 0.04)], ...[0, 1].map((i) => ['#e8e2ff', new THREE.TorusGeometry(0.44, 0.032, 6, 14, PI).rotateX(PI / 2).rotateY(PI).translate(0, -0.12 - i * 0.16, -0.12)])]), caps = [cap(0), cap(1)], worn = []; const wear = (i) => { const m = ses.models[i], h = m.head ?? m.root, o = new THREE.Mesh(caps[s.birds[i].team], capMat); o.castShadow = true; h.add(o); worn[i] = o; };
  ses.models.forEach((m, i) => { if (m.head) wear(i); }); const flairs = s.birds.map(() => new Flair()); let joy = 0.2, turn = 0; const spot = new THREE.Vector3();
  return { focus: () => spot, dress: (i) => { if (ses.models[i].head) wear(i); }, flair: (i, v, dt, t) => (flairs[i] ??= new Flair()).step(flootPose(s, s.birds[i], v, t), dt), update(dt, t, view) {
    /* The posts behind the attack would stand right in front of the camera. */
    for (const i of [0, 1]) { const z = ses.cams?.[0].position.z ?? 0, on = i ? z < END - 9 : z > 9 - END; if (posts[i][0].visible !== on) for (const m of posts[i]) m.visible = on; }
    const o = s.ball, P = s.play === 'live' || s.play === 'dead' ? s.P : null, c = o.by >= 0 ? view[o.by] : null, carrier = o.by >= 0 ? s.birds[o.by] : null, air = ['air', 'boot', 'goal'].includes(o.mode);
    const stiffing = carrier && carrier.moveT > 0 && carrier.move === 'stiff', handSign = stiffing ? 1 : -1;
    const side = c ? { x: c.x + handSign * Math.cos(c.psi) * 0.52, y: c.y + (carrier.down ? 0.6 : 1.75), z: c.z - handSign * Math.sin(c.psi) * 0.52 } : o;
    ball.position.set(side.x, side.y, side.z); turn += dt * (air ? 13 : 0); if (air) { ball.lookAt(o.x + o.vx, o.y + o.vy, o.z + o.vz); if (o.mode === 'air') ball.rotateZ(turn); else ball.rotateX(turn * 0.7); } else if (c) ball.rotation.set(0.3, c.psi, 0); else ball.rotation.set(o.mode === 'loose' ? o.spin : s.play === 'call' || s.play === 'set' ? 0 : 0.2, 0.2, 0); ball.scale.setScalar(air ? 1.6 : 1.25);
    under.visible = air || o.mode === 'loose'; under.position.set(o.x, 0.08, o.z); const L = o.mode === 'air' ? { x: o.tx, z: o.tz } : o.mode === 'boot' && P?.land ? P.land : null; drop.visible = !!L; if (L) { drop.position.set(L.x, 0.09, L.z); drop.scale.setScalar(1 + 0.12 * Math.sin(t * 5)); }
    const R = s.g, on = ['play', 'try', 'two'].includes(R.mode) && s.play !== 'dead'; scrim.visible = on; scrim.position.z = s.los; gain.visible = on && R.mode === 'play' && R.line < 100; gain.position.z = zOf(s, R.line);
    const M = s.meter; arrow.visible = !!M && s.play === 'set' && M.st < 2; if (arrow.visible) { const goal = ['goal', 'point', 'fairkick'].includes(s.pick[R.off].list[s.pick[R.off].i]), aim = goal ? Math.atan2(-s.x0, END * s.dir - s.los) : s.dir > 0 ? 0 : PI; arrow.position.set(s.x0, 0.4, s.los + s.dir * 2); arrow.rotation.y = aim - M.a * 0.12 - M.aim * 0.28; }
    const b = air ? o : c ?? o, fx = s.play === 'call' ? s.los : b.z; spot.set(lerp(spot.x, b.x * 0.5, Math.min(1, 4 * dt)), 0, Math.abs(spot.z - fx) > 60 ? fx : lerp(spot.z, fx, Math.min(1, 4 * dt)));
    joy = lerp(joy, s.phase === 'done' || (s.call && s.time < s.call.until && /TOUCHDOWN|good|Intercepted|Fumble|hit!/.test(s.call.text)) ? 1 : s.play === 'live' ? 0.4 : 0.12, 1 - Math.exp(-3 * dt)); fans(t, joy);
    view.forEach((v, i) => {
      const q = s.birds[i], m = ses.models[i]; if (s.phase === 'done') return;
      const bp = ball.position, dist = Math.hypot(bp.x - v.x, bp.z - v.z);
      if (q.down) return;
      if (q.moveT > 0 && q.move === 'stiff') {
        const lw = wingOf(m, 1);
        if (o.by === i && lw) wingTipReach(lw, bp.x, bp.y, bp.z, 0.95, { maxScale: 1.7 });
      }
      else if (o.by === i && q.move !== 'joy' && q.move !== 'pump' && q.throwT <= 0) {
        // Ball carrier tucks/holds the football with wing tip(s)
        if (q.tuck || (q.catchT > 0 && q.catchK !== 'muff')) wingHandsHold(m, bp.x, bp.y, bp.z, v.psi, 0.26, 0.95, { maxScale: 1.75 });
        else wingTipReach(wingOf(m, -1), bp.x, bp.y, bp.z, 0.95, { maxScale: 1.7 });
      }
      else if (s.play === 'live' && o.by < 0 && ['air', 'boot', 'loose'].includes(o.mode) && dist < 4.8 && bp.y < v.y + 4.5 && !q.fair) {
        // Receivers, returners, and defenders reach wing tips directly to catch, scoop, or swat the football
        const k = clamp(1 - dist / 5.2, 0.35, 0.95);
        if (q.swatT > 0) {
          const rightProj = (bp.x - v.x) * Math.cos(v.psi) - (bp.z - v.z) * Math.sin(v.psi);
          wingTipReach(wingOf(m, rightProj < 0 ? 1 : -1), bp.x, bp.y, bp.z, 0.95, { maxScale: 2.15 });
        } else {
          wingHandsHold(m, bp.x, Math.max(bp.y, v.y + 0.45), bp.z, v.psi, 0.26, k, { maxScale: 2.05 });
        }
      }
      else if (s.play === 'live' && o.by >= 0 && ((q.hitT > 0 && (q.hitK === 'strip' || q.hitK === 'wrap')) || P?.haul?.d === i) && dist < 3.0) {
        // Defender reaching with wing tips to strip the ball or wrap up the carrier
        if (q.hitK === 'strip') {
          const rightProj = (bp.x - v.x) * Math.cos(v.psi) - (bp.z - v.z) * Math.sin(v.psi);
          wingTipReach(wingOf(m, rightProj < 0 ? 1 : -1), bp.x, bp.y, bp.z, 0.9, { maxScale: 2.1 });
        } else wingHandsHold(m, bp.x, bp.y, bp.z, v.psi, 0.45, 0.85, { maxScale: 1.9 });
      }
    });
  } };
}
