// What Beak Brawl looks like: a sunken disco with lava-lamp pillars, the weapons, and how a flamingo throws a punch.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { merged, gearMaterial } from '../render/gear.js';
import { C, INK, calmLand, deck, floaters, many, mesh, paint, put, rim, slab } from './setkit.js';

const PI = Math.PI, ease = (t) => 1 - (1 - t) ** 3, rod = (c, z0, z1, r0, r1 = r0, y = 0) => [c, new THREE.CylinderGeometry(r1, r0, Math.abs(z1 - z0), 14).rotateX(-PI / 2).translate(0, y, (z0 + z1) / 2)], ball = (c, z, r, y = 0) => [c, new THREE.SphereGeometry(r, 14, 10).translate(0, y, z)];
/** Each weapon points along -z from the grip, the way a wing does. */
export const SHAPES = {
  bat: () => [rod('#c98a45', -0.02, -0.5, 0.045, 0.06), rod('#d9a05a', -0.5, -1.3, 0.06, 0.12), ball('#d9a05a', -1.3, 0.12), rod('#c0314a', 0.12, -0.24, 0.05), ball('#8a4a1f', 0.13, 0.075), rod('#c0314a', -0.92, -0.99, 0.106, 0.112)],
  katana: () => { const s = new THREE.Shape(); s.moveTo(0, -0.045); s.quadraticCurveTo(0.9, -0.02, 1.72, 0.17); s.lineTo(1.62, 0.2); s.quadraticCurveTo(0.85, 0.05, 0, 0.045); const blade = new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.006, bevelSegments: 1, curveSegments: 12 }).translate(0, 0, -0.011).rotateY(PI / 2).translate(0, 0, -0.16); return [['#dfe8f4', blade], [ '#ffc61a', new THREE.CylinderGeometry(0.12, 0.12, 0.03, 20).rotateX(PI / 2).translate(0, 0, -0.14)], rod('#3b1f5c', 0.32, -0.12, 0.045), ...[0, 1, 2, 3].map((i) => rod('#ff4fb0', 0.27 - i * 0.1, 0.24 - i * 0.1, 0.05)), ball('#ffc61a', 0.33, 0.05)]; },
  hammer: () => [rod('#a06d31', 0.25, -1.25, 0.048), rod('#1b1c22', 0.26, -0.1, 0.056), ['#5a6070', new THREE.BoxGeometry(0.34, 0.74, 0.34).translate(0, 0, -1.3)], ['#c9d2e0', new THREE.BoxGeometry(0.37, 0.09, 0.37).translate(0, 0.38, -1.3)], ['#c9d2e0', new THREE.BoxGeometry(0.37, 0.09, 0.37).translate(0, -0.38, -1.3)], ['#ff7a14', new THREE.BoxGeometry(0.35, 0.1, 0.35).translate(0, 0, -1.3)]],
};

export function brawlSet(s, scene, ses) {
  calmLand(ses, '#5e4a8c', '#665296'); const H = s.game.half * 2; slab(scene, H, H, deck('#8f4f9c', '#9b5aa8', '#e6b13c', 'daisy'), paint(INK)); rim(scene, H, H, paint('#3c1f63'), 1.6); rim(scene, H + 1.2, H + 1.2, paint('#e0813a'), 1.3); floaters(scene, [[-36, 0, 28, 1.5], [36, 0, 26, 1.7], [-34, 0, -30, 1.4], [35, 0, -28, 1.6], [0, 0, 42, 1.9]]);
  // Pillars are lava lamps; the wax rises and sinks slowly.
  const lamps = s.boxes.filter((k) => k.kind === 'pillar'), glass = new THREE.MeshStandardMaterial({ color: '#ff9a3d', transparent: true, opacity: 0.38, roughness: 0.15, depthWrite: false }), chrome = paint('#cfc4dd', { roughness: 0.25, metalness: 0.5 }); for (const k of lamps) { mesh(scene, new THREE.CylinderGeometry(0.95, 1.3, 1.1, 24), chrome, k.x, 0.55, k.z); mesh(scene, new THREE.CylinderGeometry(0.62, 0.95, 4, 24), glass, k.x, 3.1, k.z, false); mesh(scene, new THREE.CylinderGeometry(0.34, 0.66, 0.8, 24), chrome, k.x, 5.5, k.z); }
  const wax = many(scene, new THREE.SphereGeometry(1, 18, 14), paint('#ff3f6f', { emissive: '#ff3f6f', emissiveIntensity: 0.45 }), lamps.length * 4, false);
  for (const k of s.boxes.filter((q) => q.kind === 'bench')) { mesh(scene, new THREE.BoxGeometry(k.hx * 2, 0.45, k.hz * 2), paint('#e6b13c'), k.x, k.h - 0.225, k.z); mesh(scene, new THREE.BoxGeometry(k.hx * 2 - 0.3, k.h - 0.45, k.hz * 2 - 0.3), paint('#c9486f'), k.x, (k.h - 0.45) / 2, k.z); }
  const geo = Object.fromEntries(Object.entries(SHAPES).map(([k, f]) => [k, merged(f())])), mat = gearMaterial(), solid = (k) => { const m = new THREE.Mesh(geo[k], mat); m.castShadow = true; return m; }, pads = { heart: '#ff4f7a', bat: '#d9a05a', katana: '#7fdcff', hammer: '#ff7a14' };
  const gifts = s.gifts.map((g) => { mesh(scene, new THREE.CylinderGeometry(1.15, 1.25, 0.16, 28), paint(pads[g.kind]), g.x, 0.08, g.z); const o = new THREE.Group(); if (g.kind === 'heart') o.add(new THREE.Mesh(new THREE.IcosahedronGeometry(0.6, 2), paint('#ff4f7a', { emissive: '#ff4f7a', emissiveIntensity: 0.35 }))); else { const w = solid(g.kind); w.rotation.x = -PI / 2; w.position.y = -0.55; o.add(w); } o.position.set(g.x, 1.4, g.z); scene.add(o); return o; });
  const models = ses.models, held = models.map((m) => { const g = new THREE.Group(), w = m.wings.find((q) => q.side < 0).g, set = {}; g.position.set(0, -0.12, -0.78); w.add(g); for (const k in geo) { set[k] = solid(k); set[k].visible = false; g.add(set[k]); } return set; });
  const shields = s.birds.map(() => mesh(scene, new THREE.SphereGeometry(1.5, 22, 14, 0, PI, 0.5, 1.9), new THREE.MeshBasicMaterial({ color: '#8fe8ff', transparent: true, opacity: 0.32, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, false)), trails = s.birds.map((b) => mesh(scene, new THREE.RingGeometry(1.3, 3.1, 26, 1, 0, 2.1).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: b.color, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }), 0, 0, 0, false));
  return { update(dt, t, view) {
    lamps.forEach((k, i) => { for (let j = 0; j < 4; j++) { const q = 0.5 + 0.5 * Math.sin(t * (0.3 + j * 0.07) + j * 1.9 + i * 2.3), r = (0.42 - j * 0.05) * (1 - 0.3 * q); put(wax, i * 4 + j, k.x + Math.sin(t * 0.4 + j) * 0.12, 1.5 + q * 3, k.z + Math.cos(t * 0.33 + j * 2) * 0.12, r, r * 1.25, r); } }); wax.instanceMatrix.needsUpdate = true;
    s.gifts.forEach((g, i) => { gifts[i].visible = g.wait <= 0; gifts[i].rotation.y = t * 1.4; gifts[i].position.y = 1.45 + 0.14 * Math.sin(t * 2.3 + i); });
    view.forEach((v, i) => {
      const m = models[i], b = s.birds[i], A = b.act, R = m.wings.find((w) => w.side < 0).g, L = m.wings.find((w) => w.side > 0).g, armed = b.arm !== 'wings', trail = trails[i]; for (const k in held[i]) held[i][k].visible = b.arm === k && !b.out; trail.material.opacity = Math.max(0, trail.material.opacity - dt * 3.2); shields[i].visible = !b.out && (b.block || b.safe > 0.6); if (shields[i].visible) { shields[i].position.set(v.x + Math.sin(b.face) * 0.45, v.y + 1.9, v.z + Math.cos(b.face) * 0.45); shields[i].rotation.y = b.face; shields[i].scale.setScalar(0.8 + 0.2 * (b.guard / 100)); }
      if (b.out || s.phase === 'done') return; const wide = armed ? 1.25 : 1.55, pose = (w, lift, turn, k = wide) => { w.rotation.set(lift, turn, 0); w.scale.set(1, 1.1, k); };
      if (armed) pose(R, -0.75, PI * 0.86);
      if (b.block) { pose(R, -0.35, PI * 1.12); pose(L, -0.35, -PI * 1.12); m.lean.rotation.x -= 0.12; }
      if (A) {
        const { wind, live, rest } = A.T, w = clamp(A.t / wind, 0, 1), h = ease(clamp((A.t - wind + 0.03) / (Math.min(live, 0.14) + 0.03), 0, 1)), back = clamp((A.t - wind - live) / rest, 0, 1), id = A.id, hold = 1 - back * back;
        if (id === 'heavy' || id === 'dive') { const a = lerp(lerp(-0.75, -2.5, ease(w)), 0.35, h); pose(R, a * hold, PI, 1.6); pose(L, a * hold, -PI, 1.6); m.lean.rotation.x += (lerp(-0.35 * w, 0.55, h)) * hold; }
        else if (id === 'spin') { m.root.rotation.y += h < 1 ? h * PI * 2 : 0; pose(R, -0.1, PI * 0.52, 1.75); pose(L, -0.1, -PI * 0.52, 1.75); }
        else { const left = id === 'hook' && !armed, W = left ? L : R, k = left ? -1 : 1, from = armed && id === 'hook' ? 1.45 : 0.42, to = armed && id === 'hook' ? 0.5 : 1.38; pose(W, -0.12, k * PI * lerp(lerp(0.86, from, w), lerp(to, 0.86, back), h), lerp(wide, 1.9, h * hold)); m.lean.rotation.y = k * lerp(-0.35 * w, 0.4, h) * hold * (armed && id === 'hook' ? -1 : 1); m.lean.rotation.x += 0.22 * h * hold; }
        if (h > 0 && h < 1) { const full = A.m.arc > 3; trail.material.opacity = 0.38; trail.scale.setScalar((A.m.reach + (armed ? 0.9 : 0)) / 3.1); trail.position.set(v.x, v.y + (id === 'heavy' || id === 'dive' ? 0.5 : 1.95), v.z); trail.rotation.y = b.face - PI / 2 - 1.05 + (full ? h * PI * 2 : 0); trail.material.color.copy(C.set(armed ? '#fff3d1' : b.color)); }
      }
      if (b.flinch > 0) { m.lean.rotation.x -= 0.55 * Math.min(1, b.flinch * 3.2); m.lean.rotation.z += 0.12 * Math.sin(t * 9 + i) * (b.broke > 0 || b.stun > 0.4 ? 1 : 0); }
    });
  } };
}
