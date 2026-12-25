// Santa hats, for every flamingo that is not a player's.
import * as THREE from 'three';
import { merged } from './gear.js';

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
