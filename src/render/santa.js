// Santa hats, for every flamingo that is not a player's.
import * as THREE from 'three';
import { gearMaterial, merged } from './gear.js';
import { CITY_HATS } from './hatsCity.js';
import { QUEST_HATS } from './hatsQuest.js';
import { YEAR_HATS } from './hatsYear.js';
import { lively, livelyMaterial } from './lively.js';

/** A hat that sits on y = 0, r wide, and flops over backwards. fine: more sides, for birds seen up close. */
export const hatGeo = (r, fine) => merged(hatParts(r, fine));
export function hatParts(r = 0.2, fine = true) {
  const h = r * 2.5, cone = new THREE.CylinderGeometry(r * 0.12, r * 0.98, h, fine ? 16 : 8, fine ? 8 : 4, true).translate(0, h / 2, 0), p = cone.attributes.position, bend = (y) => { const t = y / h; return [t * t * r * 0.5, -t * t * h * 0.3, -t * t * r * 1.7]; };
  for (let i = 0; i < p.count; i++) { const [x, y, z] = bend(p.getY(i)); p.setXYZ(i, p.getX(i) + x, p.getY(i) + y, p.getZ(i) + z); } cone.computeVertexNormals();
  const [x, y, z] = bend(h); return [['#d81f30', cone], ['#ffffff', new THREE.TorusGeometry(r, r * 0.24, fine ? 8 : 5, fine ? 20 : 9).rotateX(Math.PI / 2)], ['#ffffff', new THREE.SphereGeometry(r * 0.33, fine ? 12 : 6, fine ? 9 : 4).translate(x, h + y, z)]];
}
const felt = () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide, emissive: '#400810', emissiveIntensity: 0.25 });
/** Hair that a hat has to sit on top of, in metres. */
const TALL = { beehive: 0.26, flattop: 0.12, afro: 0.13, quiff: 0.1, mohawk: 0.08, bun: 0.06, buns: 0.04, wave: 0.07, locs: 0.05, bowl: 0.05, pigtails: 0.03, mullet: 0.05 };
/** For the head of a FlamingoModel. */
export function santaHat(tuft, w = 1, h = 1, l = 1) { const m = new THREE.Mesh(hatGeo(0.2), felt()), up = TALL[tuft] ?? 0; m.position.set(0, 0.115 * h + up, -0.035 * l); m.rotation.x = -0.24; m.scale.set(w * (up ? 1.12 : 1), 1.05, l * (up ? 1.12 : 1.04)); m.castShadow = true; return m; }
/** The same for whole crowds at once: n hats, sized and placed in the shape of the bird they belong to. */
export function manyHats(n, r, x, y, z, tilt = -0.2) { const m = new THREE.InstancedMesh(hatGeo(r, false).rotateX(tilt).translate(x, y, z), felt(), n); m.frustumCulled = false; return m; }
const PI = Math.PI, put = (g, x = 0, y = 0, z = 0) => g.translate(x, y, z), ball = (r, n = 12) => new THREE.SphereGeometry(r, n, Math.max(5, n - 4));
/** The five-pointed star on top of things. */
function star(r) { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, q = i % 2 ? r * 0.42 : r; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * q, Math.sin(a) * q); } return new THREE.ExtrudeGeometry(s, { depth: r * 0.3, bevelEnabled: false }).translate(0, 0, -r * 0.15); }
/** Headwear of the Christmas shelf, y = 0 where it sits on the head. */
const WORN = {
  elf: () => { const parts = hatParts(0.2, true).map(([c, g], i) => [i === 0 ? '#2f9a52' : i === 1 ? '#e0243a' : '#ffcf4a', g, i === 2 ? 1 : 0]); for (let i = 0; i < 7; i++) { const a = (i / 7) * PI * 2; parts.push(['#e0243a', put(new THREE.ConeGeometry(0.05, 0.12, 5).rotateX(PI), Math.sin(a) * 0.21, -0.05, Math.cos(a) * 0.21)]); } return parts; },
  antlers: () => { const parts = [['#5a2a1c', new THREE.TorusGeometry(0.185, 0.02, 7, 24).rotateX(PI / 2)]], twig = (a, b, r) => { const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b); return new THREE.TubeGeometry(new THREE.LineCurve3(A, B), 1, r, 7); }; for (const s of [-1, 1]) { for (const [a, b, r] of [[[0.11, 0, 0], [0.24, 0.24, -0.04], 0.024], [[0.24, 0.24, -0.04], [0.23, 0.5, -0.02], 0.02], [[0.17, 0.12, -0.02], [0.32, 0.2, 0.08], 0.016], [[0.24, 0.26, -0.04], [0.38, 0.38, 0.02], 0.016], [[0.235, 0.38, -0.03], [0.33, 0.52, 0.05], 0.014]]) { parts.push(['#a8713f', twig([a[0] * s, a[1], a[2]], [b[0] * s, b[1], b[2]], r)], ['#c98f58', put(ball(r * 1.05, 8), b[0] * s, b[1], b[2])]); } parts.push(['#ffcf4a', put(ball(0.035, 10), 0.25 * s, 0.19, -0.02), 1]); } return parts; },
  pudding: () => { const parts = [['#5b2c16', put(ball(0.25, 18).scale(1, 0.86, 1), 0, 0.15, 0)], ['#fff6e6', put(new THREE.SphereGeometry(0.258, 20, 8, 0, PI * 2, 0, PI * 0.36).scale(1, 0.88, 1), 0, 0.152, 0)]]; for (let i = 0; i < 8; i++) { const a = i * 0.785; parts.push(['#fff6e6', put(ball(0.05, 8).scale(1, 1.2 + (i % 3) * 0.5, 0.6).rotateY(a), Math.sin(a) * 0.233, 0.2 - (i % 3) * 0.025, Math.cos(a) * 0.233)]); } for (let i = 0; i < 12; i++) { const a = i * 2.4; parts.push(['#2a1209', put(ball(0.02, 6), Math.sin(a) * 0.245, 0.09 + (i % 4) * 0.02, Math.cos(a) * 0.245)]); } for (const s of [-1, 1]) parts.push(['#2f9a52', put(ball(0.075, 8).scale(1, 0.2, 0.5).rotateZ(s * 0.35), s * 0.075, 0.385, 0)]); for (let i = 0; i < 3; i++) parts.push(['#e0243a', put(ball(0.034, 9), Math.sin(i * 2.1) * 0.035, 0.405, Math.cos(i * 2.1) * 0.035), 1]); return parts; },
  wreath: () => { const parts = [['#1f6b3a', new THREE.TorusGeometry(0.21, 0.05, 8, 28).rotateX(PI / 2)]]; for (let i = 0; i < 26; i++) { const a = (i / 26) * PI * 2; parts.push([i % 2 ? '#2f9a52' : '#237a43', put(new THREE.ConeGeometry(0.028, 0.11, 5).rotateX(PI / 2 - 0.5 + (i % 3) * 0.5).rotateY(a), Math.sin(a) * 0.235, 0.012 * (i % 3), Math.cos(a) * 0.235)]); if (i % 4 === 0) parts.push(['#e0243a', put(ball(0.026, 8), Math.sin(a) * 0.25, 0.04, Math.cos(a) * 0.25), 1]); } for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2, x = Math.sin(a) * 0.205, z = Math.cos(a) * 0.205; parts.push(['#fff6e6', put(new THREE.CylinderGeometry(0.02, 0.022, 0.17, 9), x, 0.12, z)], ['#ffb52e', put(ball(0.024, 9).scale(0.8, 1.7, 0.8), x, 0.24, z), 1]); } return parts; },
  topper: () => { const parts = [['#6e3514', put(new THREE.CylinderGeometry(0.035, 0.045, 0.08, 9), 0, 0.03, 0)]]; [[0.23, 0.24, 0.17], [0.18, 0.22, 0.31], [0.125, 0.2, 0.44]].forEach(([r, h, y], k) => { parts.push([k % 2 ? '#2a8a4a' : '#1f7440', put(new THREE.ConeGeometry(r, h, 14), 0, y, 0)]); for (let i = 0; i < 6; i++) { const a = i * 1.047 + k * 0.5; parts.push([['#ffcf4a', '#e0243a', '#4fc3ff'][(i + k) % 3], put(ball(0.024, 8), Math.sin(a) * r * 0.93, y - h / 2 + 0.025, Math.cos(a) * r * 0.93), 1]); } }); parts.push(['#ffd21f', put(star(0.1), 0, 0.6, 0), 1]); return parts; },
};
/** What a player has put on, on the head of a FlamingoModel. */
export function festiveHat(id, tuft, w = 1, h = 1, l = 1) { const m = santaHat(tuft, w, h, l); const live = YEAR_HATS[id] ?? QUEST_HATS[id], F = WORN[id] ?? CITY_HATS[id] ?? live; if (F) { m.geometry.dispose(); m.material.dispose(); m.geometry = (live ? lively : merged)(F()); m.material = live ? livelyMaterial() : gearMaterial(); m.rotation.x = id === 'elf' ? -0.24 : -0.08; if (id === 'antlers') m.position.y += 0.01; } return m; }
