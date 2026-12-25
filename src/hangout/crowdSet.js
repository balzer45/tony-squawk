// Draws the birds of the city: the nearest of them, in a handful of instanced meshes, each walking, talking, jumping aside or flat on its back.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from '../party/setkit.js';
import { yule } from '../core/season.js';
import { manyHats } from '../render/santa.js';
import { ALL, lifeOf, refresh, theFolk } from './townsfolk.js';

const MOST = 150, FAR = 135, INKS = ['#ff6fae', '#ff9d5c', '#ffd34d', '#8fd86a', '#5cc8e8', '#b08aff', '#f4e4d8', '#ff5a6a', '#6f8cff'];
const tint = (g, c) => { const C = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
/** A whole flamingo above the legs, in one piece: white takes the bird's own color, the rest stays as painted. */
function shape() {
  const neck = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 1.75, 0.5], [0, 2.2, 0.95], [0, 2.75, 0.62], [0, 3.25, 0.72]].map((p) => new THREE.Vector3(...p))), 10, 0.15, 7), body = new THREE.SphereGeometry(0.62, 12, 9).scale(0.85, 0.82, 1.18).translate(0, 1.6, 0), tail = new THREE.ConeGeometry(0.34, 0.8, 7).rotateX(-1.9).translate(0, 1.78, -0.85), head = new THREE.SphereGeometry(0.27, 10, 8).scale(0.9, 0.9, 1.1).translate(0, 3.35, 0.8);
  return mergeGeometries([tint(neck, '#ffffff'), tint(body, '#ffffff'), tint(tail, '#d8d0d8'), tint(head, '#ffffff'), tint(new THREE.ConeGeometry(0.13, 0.42, 7).rotateX(2.0).translate(0, 3.24, 1.18), '#3a2a3a'), ...[-1, 1].map((s) => tint(new THREE.SphereGeometry(0.075, 6, 5).translate(s * 0.2, 3.45, 0.93), '#1a0d2a')), ...[-1, 1].map((s) => tint(new THREE.SphereGeometry(0.42, 8, 6).scale(0.28, 0.6, 1.1).rotateX(0.2).translate(s * 0.55, 1.65, -0.1), '#e8dce8'))]);
}
const COP = { ink: 8, hat: 4, size: 1.12, cop: true };
const HATS = [null, () => mergeGeometries([new THREE.CylinderGeometry(0.42, 0.42, 0.06, 12).translate(0, 3.58, 0.78), new THREE.CylinderGeometry(0.26, 0.28, 0.42, 12).translate(0, 3.78, 0.78)]), () => mergeGeometries([new THREE.SphereGeometry(0.3, 10, 6, 0, 6.3, 0, 1.5).translate(0, 3.46, 0.78), new THREE.CylinderGeometry(0.3, 0.3, 0.05, 10).translate(0, 3.5, 1.02)]), () => new THREE.TorusGeometry(0.2, 0.09, 6, 12).rotateX(1.57).translate(0, 2.3, 0.88), () => mergeGeometries([new THREE.CylinderGeometry(0.36, 0.28, 0.2, 12).translate(0, 3.68, 0.76), new THREE.CylinderGeometry(0.28, 0.28, 0.12, 12).translate(0, 3.55, 0.76), new THREE.BoxGeometry(0.4, 0.04, 0.26).translate(0, 3.51, 1.05)])];

export function crowdSet(S) {
  const sim = S.sim, inst = (g, m, n = MOST, shade = true) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = shade; q.count = 0; S.scene.add(q); return q; };
  const body = inst(shape(), paint('#ffffff', { vertexColors: true, roughness: 0.8 })), leg = inst(new THREE.BoxGeometry(0.1, 1.2, 0.1).translate(0, -0.6, 0), paint('#ff8a6a'), MOST * 2), foot = inst(new THREE.BoxGeometry(0.2, 0.07, 0.36).translate(0, 0, 0.1), paint('#e06a5a'), MOST * 2, false), hats = HATS.map((h) => h && inst(h(), paint('#ffffff'))), bag = inst(new THREE.BoxGeometry(0.16, 0.42, 0.6), paint('#8a4a2a'), MOST, false), pack = inst(new THREE.BoxGeometry(0.8, 0.6, 0.6), paint('#c98a4a'), MOST, false);
  const santa = yule() ? manyHats(MOST, 0.27, 0, 3.52, 0.76) : null; if (santa) { santa.count = 0; santa.castShadow = true; S.scene.add(santa); }
  const C = new THREE.Color(), M = new THREE.Matrix4(), R = new THREE.Matrix4(), E = new THREE.Euler(), one = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), seen = new Map(), L = {}; let near = [], due = 0;
  const update = (t, dt, views) => {
    const V = refresh(sim, S.wire?.guest ? 110 : 0), eyes = S.humans.map((b) => views?.[b.id] ?? b); if ((due -= dt) <= 0) { due = 0.2; near = []; for (let i = 0; i < ALL; i++) { let d = 1e9; for (const e of eyes) d = Math.min(d, Math.hypot(V.x[i] - e.x, V.z[i] - e.z)); if (d < FAR) near.push([d, i]); } near.sort((a, b) => a[0] - b[0]); near.length = Math.min(near.length, MOST); }
    let n = 0, bags = 0, packs = 0; const hat = [0, 0, 0, 0, 0], cops = (sim.cops ?? []).map((c) => [0, c]); S.folkSeen = near;
    for (const [, who] of [...cops, ...near]) {
      if (n >= MOST) break; const cop = typeof who === 'object', i = cop ? `c${who.id}` : who, F = cop ? COP : theFolk()[i], o = cop ? { x: who.x, z: who.z, y: who.y, psi: who.a, st: who.groove > 0 ? 'dance' : who.st } : lifeOf(sim, i, L); let D = seen.get(i); if (!D || Math.hypot(D.x - o.x, D.z - o.z) > 6) seen.set(i, (D = { x: o.x, z: o.z, a: o.psi, w: 0, n: cop ? who.id : i, fall: 0, y: 0 })); const k = Math.min(1, dt * 12); const px = D.x, pz = D.z; D.x += (o.x - D.x) * k; D.z += (o.z - D.z) * k; let da = (o.psi - D.a) % 6.28318; if (da > Math.PI) da -= 6.28318; if (da < -Math.PI) da += 6.28318; D.a += da * Math.min(1, dt * 9); D.y += ((o.y ?? 0) - D.y) * Math.min(1, dt * 20);
      const v = Math.min(14, Math.hypot(D.x - px, D.z - pz) / Math.max(dt, 1e-3)), s = F.size, dead = o.st === 'gone', down = o.st === 'down' || dead ? 1 : 0, run = Math.min(1, v / 9); D.fall += (down - D.fall) * Math.min(1, dt * (down ? 12 : 4)); D.w += Math.min(v * dt / (0.62 + run * 0.6), 0.6) * 1.55;
      const q0 = D.n; const glad = o.st === 'cheer' || o.st === 'dance' || (!v && o.leg?.does.includes('danc')), hop = glad ? Math.abs(Math.sin(t * 6 + q0)) * 0.35 : 0, bob = v > 0.3 ? Math.abs(Math.sin(D.w)) * (0.05 + 0.1 * run) : Math.sin(t * 1.7 + q0) * 0.02, lean = 0.05 + run * 0.3 - (o.st === 'up' ? Math.sin(t * 14) * 0.08 : 0), roll = glad ? Math.sin(t * 6 + q0) * 0.16 : v > 0.3 ? Math.sin(D.w) * 0.05 : 0, look = !v && !glad ? Math.sin(t * 0.7 + q0 * 1.7) * 0.35 : 0;
      E.set(lean * (1 - D.fall) - D.fall * 1.45, D.a + look, roll, 'YXZ'); M.compose(P.set(D.x, D.y + hop + bob + D.fall * 0.35, D.z), Q.setFromEuler(E), one.setScalar(s)); body.setMatrixAt(n, M); santa?.setMatrixAt(n, M); body.setColorAt(n, C.set(INKS[F.ink]));
      for (const q of [0, 1]) { const sw = dead ? 0.25 : D.fall > 0.3 ? Math.sin(t * 13 + q * 3 + q0) * 0.7 : D.y > 0.3 ? (q ? 0.7 : -0.7) : v > 0.3 ? Math.sin(D.w + q * Math.PI) * (0.42 + run * 0.6) : 0; R.makeRotationFromEuler(E.set(sw - lean, 0, 0)).setPosition((q ? 1 : -1) * 0.2, 1.24, 0.02); R.premultiply(M); leg.setMatrixAt(n * 2 + q, R); R.multiply(new THREE.Matrix4().makeTranslation(0, -1.2, 0)); foot.setMatrixAt(n * 2 + q, R); }
      const h = santa && F.hat !== 3 ? null : hats[F.hat]; if (h) { h.setMatrixAt(hat[F.hat], M); h.setColorAt(hat[F.hat]++, C.set(F.cop ? '#22306e' : INKS[(F.ink + 3) % 8])); } if (o.leg?.work && !F.fast) { R.makeTranslation(0.7, 1.1, 0.1).premultiply(M); bag.setMatrixAt(bags++, R); } if (F.fast && F.hat !== 5) { R.makeTranslation(0, 2.25, -0.35).premultiply(M); pack.setMatrixAt(packs++, R); } n++;
    }
    body.count = n; if (santa) { santa.count = n; santa.instanceMatrix.needsUpdate = true; } leg.count = foot.count = n * 2; bag.count = bags; pack.count = packs; hats.forEach((h, i) => { if (h) { h.count = hat[i]; h.instanceMatrix.needsUpdate = true; if (h.instanceColor) h.instanceColor.needsUpdate = true; } }); for (const m of [body, leg, foot, bag, pack]) m.instanceMatrix.needsUpdate = true; if (body.instanceColor) body.instanceColor.needsUpdate = true; if (seen.size > 500) seen.clear();
  };
  return { update, where: (i) => seen.get(i) };
}
