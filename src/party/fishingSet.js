// Rods, lines, floats, fish and the pool they swim in. Shared by the minigame and the hangouts.
import * as THREE from 'three';
import { HIDE, INK, M, P, Q, S, canvas, deck, floaters, many, mesh, paint, put } from './setkit.js';
import { propMaterial } from '../render/psychedelia.js';
import { FISH, FISH_IDS } from './fishing.js';

const UP = new THREE.Vector3(0, 1, 0), A = new THREE.Vector3(), B = new THREE.Vector3(), D = new THREE.Vector3();
/** A thin rod of an instanced cylinder from a to b. */
const link = (m, i, a, b, w) => { D.subVectors(b, a); const L = D.length() || 1e-3; m.setMatrixAt(i, M.compose(P.addVectors(a, b).multiplyScalar(0.5), Q.setFromUnitVectors(UP, D.multiplyScalar(1 / L)), S.set(w, L, w))); };
const SHAPES = {};
function fishGeo() {
  if (SHAPES.fish) return SHAPES.fish; const s = new THREE.Shape(); s.moveTo(0, 0.95); s.bezierCurveTo(0.42, 0.7, 0.44, 0.1, 0.1, -0.5); s.lineTo(0.42, -1); s.lineTo(0, -0.8); s.lineTo(-0.42, -1); s.lineTo(-0.1, -0.5); s.bezierCurveTo(-0.44, 0.1, -0.42, 0.7, 0, 0.95);
  return (SHAPES.fish = new THREE.ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.1, bevelSegments: 2, curveSegments: 8 }).translate(0, 0, -0.08).rotateX(Math.PI / 2));
}
const waterArt = (a, b, c) => canvas(1024, 1024, (g, w) => { const G = g.createRadialGradient(w / 2, w / 2, w * 0.05, w / 2, w / 2, w / 2); G.addColorStop(0, b); G.addColorStop(1, a); g.fillStyle = G; g.fillRect(0, 0, w, w); g.strokeStyle = c; g.lineCap = 'round'; for (let i = 0; i < 60; i++) { const x = ((i * 197) % 1000) + 12, y = ((i * 331) % 1000) + 12, r = 26 + (i % 5) * 12; g.globalAlpha = 0.35; g.lineWidth = 7; g.beginPath(); g.arc(x, y, r, 0.2 + i, 1.5 + i); g.stroke(); } g.globalAlpha = 1; });

/** Everything that moves on the water. water: { a, b, c } three calm tones. Call update every frame with the birds as drawn. */
export function fishingKit(s, scene, { a = '#157a94', b = '#2fb0b8', c = '#8fe6dc', y = 0.03 } = {}) {
  const p = s.pool, n = s.birds.length, top = mesh(scene, new THREE.CircleGeometry(p.r, 64).rotateX(-Math.PI / 2), paint('#ffffff', { map: waterArt(a, b, c), roughness: 0.25 }), p.x, y, p.z); top.castShadow = false;
  const shade = many(scene, fishGeo(), new THREE.MeshStandardMaterial({ roughness: 0.55 }), s.fish.length, false), C = new THREE.Color(), tint = new THREE.Color(), rods = many(scene, new THREE.CylinderGeometry(0.35, 1, 1, 6), paint('#7a4a2e'), n), lines = many(scene, new THREE.CylinderGeometry(1, 1, 1, 4), new THREE.MeshBasicMaterial({ color: '#fff3d1' }), n, false);
  const floats = many(scene, new THREE.SphereGeometry(0.24, 14, 10), new THREE.MeshStandardMaterial({ roughness: 0.4 }), n), caps = many(scene, new THREE.SphereGeometry(0.245, 14, 6, 0, 7, 0, 1.5), paint('#ffffff'), n), rings = many(scene, new THREE.RingGeometry(0.5, 0.72, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.9, depthWrite: false }), n, false), held = many(scene, fishGeo(), new THREE.MeshStandardMaterial({ roughness: 0.4 }), n), waves = []; for (const m of [shade, rings]) m.renderOrder = 1;
  const wave = many(scene, new THREE.RingGeometry(0.86, 1, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#dffcf6', transparent: true, opacity: 0.55, depthWrite: false }), 24, false);
  s.birds.forEach((q, i) => { C.set(q.color); floats.setColorAt(i, C); rings.setColorAt(i, C); });
  return {
    top, mark(m) { if (m.type === 'plop' || m.type === 'drip') { waves.push({ x: m.x, z: m.z, t: 0, big: m.type === 'drip' }); if (waves.length > 24) waves.shift(); } },
    update(dt, t, view) {
      s.fish.forEach((f, i) => { const F = FISH[f.kind], k = F.size; put(shade, i, f.x, y + 0.03 + f.up * 0.35, f.z, k * 0.85, 0.35, k * (1 + 0.04 * Math.sin(t * 7 + i)), 0, f.a + 0.14 * Math.sin(t * (3 + f.v * 2) + i), 0); shade.setColorAt(i, tint.set(F.color).lerp(C.set(a), f.up ? 0 : F === FISH.gold ? 0.15 : 0.42)); }); shade.instanceMatrix.needsUpdate = true; if (shade.instanceColor) shade.instanceColor.needsUpdate = true;
      s.birds.forEach((q, i) => {
        const r = q.rod, v = view[i]; if (!r || q.out) { for (const m of [rods, lines, floats, caps, rings, held]) m.setMatrixAt(i, HIDE); return; }
        const sx = Math.sin(v.psi), cz = Math.cos(v.psi), bend = r.st === 'fight' ? 0.25 + 0.5 * r.ten : 0, back = r.st === 'fly' ? Math.max(0, 1 - r.t * 5) : 0; A.set(v.x + sx * 0.75 - cz * 0.42, v.y + 1.75, v.z + cz * 0.75 + sx * 0.42); B.set(v.x + sx * (3.1 - back * 3.4 - bend) - cz * 0.42, v.y + 3.6 + back * 0.6 - bend * 1.4, v.z + cz * (3.1 - back * 3.4 - bend) + sx * 0.42); link(rods, i, A, B, 0.075);
        if (r.st === 'aim') { const o = 1 + 0.08 * Math.sin(t * 5); put(rings, i, r.x, y + 0.05, r.z, o); } else rings.setMatrixAt(i, HIDE);
        const k = r.st === 'fly' ? Math.min(1, r.t / 0.45) : 1, dip = r.bite > 0 ? 0.3 : t0(s, r) < 0.22 ? 0.14 : 0, fx = r.st === 'aim' || r.st === 'show' ? B.x : B.x + (r.x - B.x) * k, fz = r.st === 'aim' || r.st === 'show' ? B.z : B.z + (r.z - B.z) * k, fy = r.st === 'aim' ? B.y - 0.9 : r.st === 'show' ? B.y - 1.1 : r.st === 'fly' ? B.y * (1 - k) + Math.sin(k * Math.PI) * 2.4 : y + 0.12 - dip + 0.03 * Math.sin(t * 3 + i);
        if (r.st === 'fight') { floats.setMatrixAt(i, HIDE); caps.setMatrixAt(i, HIDE); } else { put(floats, i, fx, fy, fz); put(caps, i, fx, fy + 0.02, fz); } D.set(fx, fy, fz); link(lines, i, B, D.clone(), 0.016);
        if (r.st === 'show' && FISH[r.got]) { const F = FISH[r.got], up = Math.min(1, r.t * 4), z = F.size * 0.85 * up; put(held, i, fx, fy - z * 0.7, fz, z, z, z, -Math.PI / 2, 0, t * 2.2); held.setColorAt(i, C.set(F.color)); held.instanceColor.needsUpdate = true; } else held.setMatrixAt(i, HIDE);
      });
      for (const m of [rods, lines, floats, caps, rings, held]) m.instanceMatrix.needsUpdate = true;
      for (let i = 0; i < 24; i++) { const w = waves[i]; if (w && (w.t += dt) < 0.9) put(wave, i, w.x, y + 0.02, w.z, (w.big ? 0.5 : 0.25) + w.t * (w.big ? 2 : 1.3)); else wave.setMatrixAt(i, HIDE); } while (waves[0]?.t >= 0.9) waves.shift(); wave.instanceMatrix.needsUpdate = true;
    },
  };
}
const t0 = (s, r) => s.time - (r.dip ?? -9);

/** The minigame's arena: a round pool with a deck about it. */
export function fishingSet(s, scene) {
  const kit = fishingKit(s, scene), R = s.pool.r, ring = mesh(scene, new THREE.RingGeometry(R - 0.1, R + 3.4, 72).rotateX(-Math.PI / 2), deck('#c98a4a', '#d39a58', '#8a5a2e', 'rings')); ring.castShadow = false; mesh(scene, new THREE.CylinderGeometry(R + 3.4, R + 2.2, 2.6, 64, 1, true), paint(INK), 0, -1.3, 0, false); mesh(scene, new THREE.TorusGeometry(R, 0.22, 10, 72).rotateX(Math.PI / 2), paint('#ffc61a'), 0, 0.05, 0);
  const post = many(scene, new THREE.CylinderGeometry(0.16, 0.16, 1.5, 10), paint('#fff3d1'), 24), knob = many(scene, new THREE.SphereGeometry(0.27, 12, 8), propMaterial(0.3, 1.2, 0.5), 24); for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2 + 0.13; put(post, i, Math.sin(a) * (R + 3), 0.75, Math.cos(a) * (R + 3)); put(knob, i, Math.sin(a) * (R + 3), 1.6, Math.cos(a) * (R + 3)); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, d = R * (0.86 + 0.05 * (i % 3)), l = mesh(scene, new THREE.CircleGeometry(0.62, 20, 0.35, 5.6).rotateX(-Math.PI / 2), paint(i % 3 ? '#3f9a4a' : '#5cb85a'), Math.sin(a) * d, 0.06, Math.cos(a) * d); l.castShadow = false; l.rotation.y = i; }
  floaters(scene, [[-30, -14, -20, 1.6], [31, -15, -16, 1.8], [-34, -16, 12, 1.4], [35, -14, 14, 1.5]]); return kit;
}
