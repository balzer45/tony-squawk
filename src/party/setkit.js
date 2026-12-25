// Building blocks for minigame arenas: paint, meshes, instanced crowds and calm painted floors.
import { shine } from '../render/finish.js';
import * as THREE from 'three';
import { propMaterial } from '../render/psychedelia.js';
import { merged } from '../render/gear.js';
import { yule } from '../core/season.js';
import { manyHats } from '../render/santa.js';

export const INK = '#2a0d3f', M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color(), C2 = new THREE.Color(), E = new THREE.Euler(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0);
export const paint = (color, o = {}) => { const m = new THREE.MeshStandardMaterial({ color, roughness: 0.75, ...o }); return o.envMap ? m : shine(m, 0.5); };
export const mesh = (scene, geo, mat, x = 0, y = 0, z = 0, shade = true) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = m.receiveShadow = shade; scene.add(m); return m; };
export const many = (scene, geo, mat, n, shade = true) => { const m = new THREE.InstancedMesh(geo, mat, n); m.castShadow = m.receiveShadow = shade; m.frustumCulled = false; for (let i = 0; i < n; i++) m.setMatrixAt(i, HIDE); scene.add(m); return m; };
export const put = (m, i, x, y, z, sx = 1, sy = sx, sz = sx, rx = 0, ry = 0, rz = 0) => m.setMatrixAt(i, M.compose(P.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz)), S.set(sx, sy, sz)));
export const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
/** Calm floors: two close tones and a few big shapes, so birds and hazards always stand out. */
export const deckArt = (a, b, line, kind) => canvas(1024, 1024, (g, w) => {
  g.fillStyle = a; g.fillRect(0, 0, w, w); g.translate(w / 2, w / 2);
  if (kind === 'daisy') for (let i = 0; i < 12; i++) { g.save(); g.rotate((i / 12) * Math.PI * 2); g.fillStyle = b; g.beginPath(); g.ellipse(0, -w * 0.29, w * 0.062, w * 0.17, 0, 0, 7); g.fill(); g.restore(); }
  else if (kind === 'rings') for (let i = 6; i > 0; i--) { g.fillStyle = i % 2 ? b : a; g.beginPath(); g.arc(0, 0, (i / 6) * w * 0.48, 0, 7); g.fill(); }
  else if (kind === 'waves') { g.strokeStyle = b; g.lineWidth = w * 0.045; for (let k = -6; k <= 6; k++) { g.beginPath(); for (let x = -w / 2; x <= w / 2; x += 16) g.lineTo(x, k * w * 0.1 + Math.sin(x * 0.012 + k) * w * 0.03); g.stroke(); } }
  g.strokeStyle = line; g.lineWidth = w * 0.012; if (kind !== 'waves') { g.beginPath(); g.arc(0, 0, w * 0.485, 0, 7); g.stroke(); g.beginPath(); g.arc(0, 0, w * 0.1, 0, 7); g.stroke(); } else g.strokeRect(-w * 0.49, -w * 0.49, w * 0.98, w * 0.98);
});
export const deck = (a, b, line, kind) => paint('#ffffff', { map: deckArt(a, b, line, kind), roughness: 0.9 });
/** A round platform whose top is y = 0. */
export const disc = (scene, r, top, side) => { const g = new THREE.Group(), t = new THREE.Mesh(new THREE.CircleGeometry(r, 64).rotateX(-Math.PI / 2), top), b = new THREE.Mesh(new THREE.CylinderGeometry(r, r * 0.72, 3, 64, 1, true), side); t.receiveShadow = true; b.position.y = -1.5; g.add(t, b); scene.add(g); return g; };
export const slab = (scene, w, d, top, side) => { const t = mesh(scene, new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), top); t.castShadow = false; mesh(scene, new THREE.BoxGeometry(w, 2, d), side, 0, -1.02, 0, false); return t; };
export const rim = (scene, w, d, mat, h = 0.7) => { for (const [x, z, a, b] of [[0, d / 2 + 0.3, w + 1.2, 0.6], [0, -d / 2 - 0.3, w + 1.2, 0.6], [w / 2 + 0.3, 0, 0.6, d], [-w / 2 - 0.3, 0, 0.6, d]]) mesh(scene, new THREE.BoxGeometry(a, h, b), mat, x, h / 2, z); };
export const shrimpGeo = () => new THREE.TorusGeometry(0.42, 0.2, 8, 14, 4.2);
export const floaters = (scene, spots) => spots.forEach(([x, y, z, s], i) => { const m = mesh(scene, new THREE.CylinderGeometry(1.1, 2, 11, 18), propMaterial(0.13 * i, 0.18, 0.7), x, y, z, false); m.scale.setScalar(s); });
/** Swap the loud ground for two close shades, where the view turns or travels fast enough to make bold patterns flicker. */
export const calmLand = (ses, a, b) => { const t = deckArt(a, b, a, 'waves'); t.wrapS = t.wrapT = THREE.MirroredRepeatWrapping; t.repeat.set(16, 16); ses.land.material.dispose(); ses.land.material = paint('#ffffff', { map: t, roughness: 1 }); };
/** Bleachers full of birds. seats: [x, y, z, facing, number]. Returns (t, joy) => void, to be called each frame. */
export function crowd(scene, seats) {
  const n = seats.length, PI = Math.PI, body = many(scene, new THREE.SphereGeometry(0.72, 12, 9), paint('#ffffff'), n, false), neck = many(scene, merged([['#ffffff', new THREE.CapsuleGeometry(0.17, 1, 3, 8)], ['#ffffff', new THREE.SphereGeometry(0.31, 10, 8).translate(0, 0.66, -0.12)]]), paint('#ffffff'), n, false), beak = many(scene, new THREE.ConeGeometry(0.17, 0.6, 8).rotateX(-PI / 2 - 0.5), paint(INK), n, false), dyes = ['#ff7ab8', '#ff9a6a', '#ffb0d0', '#f05a9a', '#ffd0a0'].map((c) => new THREE.Color(c));
  seats.forEach((q, i) => { const c = dyes[(q[4] * 3 + i) % 5]; body.setColorAt(i, c); neck.setColorAt(i, c); }); const hats = yule() ? manyHats(n, 0.3, 0, 0.84, 0.1) : null; if (hats) scene.add(hats);
  return (t, joy) => { seats.forEach(([x, y, z, a, k], i) => { const up = Math.max(0, Math.sin(t * (2 + (k % 3) * 0.35) + k)) * joy * 0.8; put(body, i, x, y + 0.6 + up, z, 1, 0.9, 1.15, 0, a + PI, 0); put(neck, i, x - Math.sin(a) * 0.5, y + 1.6 + up, z - Math.cos(a) * 0.5, 1); if (hats) put(hats, i, x - Math.sin(a) * 0.5, y + 1.6 + up, z - Math.cos(a) * 0.5, 1, 1, 1, 0, a + PI, 0); put(beak, i, x - Math.sin(a), y + 2.18 + up, z - Math.cos(a), 1, 1, 1, 0, a + PI, 0); }); for (const m of hats ? [body, neck, beak, hats] : [body, neck, beak]) m.instanceMatrix.needsUpdate = true; };
}
