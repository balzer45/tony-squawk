// Joins the many small pieces of a hat, a shoe or a prop into one mesh, and gives it a surface.
import * as THREE from 'three';
import { shine } from './finish.js';
import * as TSL from './tsl/index.js';

/** Names for colors that turn up everywhere. */
const INK = { black: '#17151f', carbon: '#262433', chrome: '#dfe6f2', gold: '#ffc61a', red: '#ff2f3f', orange: '#ff7a14', teal: '#12d6c0', blue: '#2f8dff', lime: '#a6ff2e', pink: '#ff4fb0', cream: '#fff3d1', violet: '#8b3dff', web: '#ff9d76', brass: '#d99a2b', copper: '#e0703a', mint: '#7ff5c0', sky: '#8fd8ff', brown: '#8a4b22', plum: '#5b2a7d', green: '#3fae3a', white: '#ffffff' };

/** Merge [colour, geometry, glows?] parts into one geometry. The glow flag rides along per vertex, so one material draws it all. */
export function merged(parts) {
  const list = parts.map(([c, g, lit]) => [new THREE.Color(INK[c] ?? c), g.index ? g.toNonIndexed() : g, lit ? 1 : 0]), n = list.reduce((a, [, g]) => a + g.attributes.position.count, 0);
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), glo = new Float32Array(n); let o = 0;
  for (const [c, g, lit] of list) { const k = g.attributes.position.count; pos.set(g.attributes.position.array, o * 3); nor.set(g.attributes.normal.array, o * 3); for (let i = o; i < o + k; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; glo[i] = lit; } o += k; }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(glo, 1)); return g;
}
export const gearMaterial = () => {
  if (TSL.usable()) return TSL.gearMaterial();   // the node twin of the glow below, so a hat and a shoe give off the same light
  const m = shine(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0.12, side: THREE.DoubleSide }), 0.7);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aGlow; varying float vGlow;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow=aGlow;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * .75 * vGlow;');
  };
  m.customProgramCacheKey = () => 'gear'; return m;
};
/** Things the camera looks through: what of them is between it and its bird is left out, in a round hole r wide at the bird and w wider at the camera. What the bird stands on stays whole. SEE: that bird, UP: the sky, from the camera. */
const SEE = { value: new THREE.Vector3(0, 0, -1) }, UP = { value: new THREE.Vector3(0, 1, 0) };
export function seeThrough(o, r = 1.9, w = 1.7) {
  if (TSL.usable()) return shine(TSL.seeThrough({ color: '#ffffff', ...o }, r, w), 0.5);   // the node twin
  const m = shine(new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.75, ...o }), 0.5), was = m.onBeforeCompile;
  m.onBeforeCompile = (s, q) => { was?.call(m, s, q); s.uniforms.uSee = SEE; s.uniforms.uUp = UP; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSee, uUp;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{ vec3 p = -vViewPosition; float t = clamp(dot(p, uSee) / max(dot(uSee, uSee), 0.01), 0.0, 1.0); if (t <= 0.84 && dot(p - uSee, uUp) > -1.7 && length(p - uSee * t) <= ${r.toFixed(2)} + ${w.toFixed(2)} * (1.0 - t)) discard; }`); };
  m.customProgramCacheKey = () => `see-through/${r}`; return m;
}
/** Before one camera looks: where the middle of its bird is, 2 above its feet. */
export function seeTo(cam, x, y, z) { SEE.value.set(x, y, z).applyMatrix4(cam.matrixWorldInverse); UP.value.set(0, 1, 0).transformDirection(cam.matrixWorldInverse); if (TSL.usable()) TSL.seeing(SEE.value, UP.value); }
/** Whether node materials are in use, whose meshes may have joints. */
export const nodesIn = () => TSL.usable();
