// Draws the birds of the city: the nearest of them, in a handful of instanced meshes, each walking, talking, jumping aside or flat on its back.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint } from '../party/setkit.js';
import { yule } from '../core/season.js';
import { manyHats } from '../render/santa.js';
import { ALL, lifeOf, refresh, theFolk } from './townsfolk.js';
import { OUTFITS, PATTERNS, lookOfFolk } from './folkLook.js';
import { extension, swingPhase } from './fight.js';
import { tiesOf } from './ties.js';
import * as TSL from '../render/tsl/index.js';

const MOST = 150, FAR = 135, PART = { body: 0, neck: 1, head: 2, beak: 3, tail: 4, eye: 5, wing: 6 };
const part = (g, c, k) => { const C = new THREE.Color(c), n = g.attributes.position.count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([C.r, C.g, C.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.setAttribute('aPart', new THREE.BufferAttribute(new Float32Array(n).fill(PART[k]), 1)); g.deleteAttribute('uv'); return g.index ? g.toNonIndexed() : g; };
/** A whole flamingo above the legs, in one piece. What is white takes the bird's own colors, and the shader below gives each its own build and clothes, so a whole street of different birds is still drawn in one go. */
function shape() {
  const neck = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0, 1.75, 0.5], [0, 2.2, 0.95], [0, 2.75, 0.62], [0, 3.25, 0.72]].map((p) => new THREE.Vector3(...p))), 12, 0.15, 8), body = new THREE.SphereGeometry(0.62, 16, 12).scale(0.85, 0.82, 1.18).translate(0, 1.6, 0), tail = new THREE.ConeGeometry(0.34, 0.8, 8).rotateX(-1.9).translate(0, 1.78, -0.85), head = new THREE.SphereGeometry(0.27, 12, 9).scale(0.9, 0.9, 1.1).translate(0, 3.35, 0.8);
  const m = mergeGeometries([part(neck, '#ffffff', 'neck'), part(body, '#ffffff', 'body'), part(tail, '#ffffff', 'tail'), part(head, '#ffffff', 'head'), part(new THREE.ConeGeometry(0.13, 0.42, 8).rotateX(2.0).translate(0, 3.24, 1.18), '#ffffff', 'beak'), ...[-1, 1].map((s) => part(new THREE.SphereGeometry(0.075, 7, 6).translate(s * 0.2, 3.45, 0.93), '#1a0d2a', 'eye')), ...[-1, 1].map((s) => part(new THREE.SphereGeometry(0.42, 10, 8).scale(0.28, 0.6, 1.1).rotateX(0.2).translate(s * 0.55, 1.65, -0.1), '#ffffff', 'wing'))]);
  // Interleave per-vertex attributes (position, normal, color, aPart) into 1 buffer so WebGPU stays well under its 8-vertex-buffer limit.
  const n = m.attributes.position.count, p = m.attributes.position.array, nr = m.attributes.normal.array, c = m.attributes.color.array, k = m.attributes.aPart.array, d = new Float32Array(n * 10);
  for (let i = 0; i < n; i++) { const o = i * 10, i3 = i * 3; d[o] = p[i3]; d[o + 1] = p[i3 + 1]; d[o + 2] = p[i3 + 2]; d[o + 3] = nr[i3]; d[o + 4] = nr[i3 + 1]; d[o + 5] = nr[i3 + 2]; d[o + 6] = c[i3]; d[o + 7] = c[i3 + 1]; d[o + 8] = c[i3 + 2]; d[o + 9] = k[i]; }
  const ib = new THREE.InterleavedBuffer(d, 10);
  m.setAttribute('position', new THREE.InterleavedBufferAttribute(ib, 3, 0));
  m.setAttribute('normal', new THREE.InterleavedBufferAttribute(ib, 3, 3));
  m.setAttribute('color', new THREE.InterleavedBufferAttribute(ib, 3, 6));
  m.setAttribute('aPart', new THREE.InterleavedBufferAttribute(ib, 1, 9));
  return m;
}
/** aBuild: neck, girth, head, beak. aMore: tail, stoop, pattern, outfit. The same bend for the picture and for the shadow. */
const BEND = `attribute float aPart; attribute vec4 aBuild; attribute vec4 aMore;
vec3 bend(vec3 p) { float up = p.y - 1.75;
  if (aPart < 0.5 || aPart > 5.5) { p.xz *= aBuild.y; p.y = 1.6 + (p.y - 1.6) * mix(1.0, aBuild.y, 0.6); return p; }
  if (aPart > 3.5 && aPart < 4.5) { vec3 c = vec3(0.0, 1.72, -0.5); p = c + (p - c) * vec3(aMore.x, aMore.x, aMore.x); p.z -= 0.5 * (aBuild.y - 1.0); return p; }
  if (aPart > 2.5 && aPart < 3.5) p.z = 1.0 + (p.z - 1.0) * aBuild.w; if (aPart > 1.5) { vec3 c = vec3(0.0, 3.35, 0.8); p = c + (p - c) * aBuild.z; up = 1.5; p.y += 1.5 * (aBuild.x - 1.0); p.z += aMore.y; return p; }
  float u = clamp(up / 1.5, 0.0, 1.0); p.y += 1.5 * u * (aBuild.x - 1.0); p.z += aMore.y * u * u + 0.4 * (1.0 - u) * (aBuild.y - 1.0); return p; }`;
const bent = (sh) => { sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>\n${BEND}`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed = bend(transformed);'); };
/** Feathers and clothes, painted by where on the bird a spot is. */
function plumage() {
  if (TSL.usable()) return TSL.crowdPlumage();
  const m = paint('#ffffff', { vertexColors: true, roughness: 0.8 }); m.onBeforeCompile = (sh) => {
    bent(sh); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSecond; attribute vec3 aCloth; attribute vec3 aBill; varying vec3 vAt; varying float vPart; varying vec2 vWear; varying vec3 vSecond; varying vec3 vCloth; varying vec3 vBill;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvAt = position; vPart = aPart; vWear = aMore.zw; vSecond = aSecond; vCloth = aCloth; vBill = aBill;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vAt; varying float vPart; varying vec2 vWear; varying vec3 vSecond; varying vec3 vCloth; varying vec3 vBill; float edge(float a, float x) { float w = max(fwidth(x), 0.004); return smoothstep(a - w, a + w, x); } float bars(float x, float n) { float q = x * n, w = fwidth(q); return mix(smoothstep(0.25 - w, 0.25 + w, abs(fract(q) - 0.5)), 0.5, clamp(w * 2.0 - 0.4, 0.0, 1.0)); }')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 own = diffuseColor.rgb, p = vAt; float P = vWear.x, O = vWear.y, a = abs(p.x), up = clamp((p.y - 1.75) / 1.5, 0.0, 1.0); int k = int(vPart + 0.5);
        if (k == 1) { if (P > 0.5 && P < 1.5) own = mix(own, vSecond, edge(0.62, up)); else if (P > 1.5 && P < 2.5) own = mix(own, vSecond, bars(up, 5.0) * edge(0.2, up)); else if (P > 3.5 && P < 4.5) own = mix(own, vSecond, up); }
        else if (k == 2) { if ((P > 0.5 && P < 1.5) || (P > 3.5 && P < 4.5)) own = vSecond; else if (P > 4.5) own = mix(own, vSecond, edge(0.86, p.z) * edge(3.3, p.y)); }
        else if (k == 3) own = mix(vBill, vBill * 0.35, edge(1.24, p.z)); else if (k == 4) own = mix(own, vSecond, edge(0.0, -p.z - 0.8)); else if (k == 6) own = O > 1.5 && O < 2.5 || O > 5.5 && O < 6.5 || O > 7.5 && O < 8.5 ? vCloth * 0.9 : mix(own * 0.92, vSecond, edge(0.2, -p.z)); else if (k == 0) {
          if (P > 2.5 && P < 3.5) { vec2 q = vec2(p.x * 5.0, p.z * 5.0); q.x += 0.5 * floor(mod(q.y, 2.0)); own = mix(own, vSecond, (1.0 - edge(0.28, length(fract(q) - 0.5))) * edge(1.62, p.y)); }
          float mid = edge(-0.42, p.z) * (1.0 - edge(0.5, p.z)), front = edge(0.12, p.z); vec3 light = vec3(0.92, 0.9, 0.84);
          if (O > 0.5 && O < 1.5) own = mix(own, vCloth, mid * edge(0.09, a + step(p.z, 0.0))); else if (O < 2.5 && O > 1.5) own = mix(own, mix(vCloth, light, bars(p.z, 5.0)), mid); else if (O < 3.5 && O > 2.5) own = mix(own, vCloth, max(front * (1.0 - edge(1.78, p.y)), (1.0 - edge(0.05, abs(p.z - 0.05))) * edge(1.5, p.y)));
          else if (O < 4.5 && O > 3.5) own = mix(own, mix(vCloth, light, 1.0 - edge(0.055, min(abs(p.z + 0.22), abs(p.z - 0.24)))), mid); else if (O < 5.5 && O > 4.5) own = mix(own, vCloth, max(1.0 - edge(1.56, p.y), (1.0 - edge(0.055, abs(a - 0.24))) * mid)); else if (O < 6.5 && O > 5.5) { own = mix(own, vCloth, edge(-0.5, p.z)); own = mix(own, light, (1.0 - edge(0.17, a)) * edge(0.42, p.z)); own = mix(own, vec3(0.5, 0.05, 0.08), (1.0 - edge(0.05, a)) * edge(0.42, p.z)); }
          else if (O < 7.5 && O > 6.5) { vec2 q = vec2(p.x * 4.5, p.z * 4.5); own = mix(own, mix(vCloth, light, 1.0 - edge(0.25, length(fract(q) - 0.5))), mid); } else if (O < 8.5 && O > 7.5) { own = mix(own, vCloth, mid); own = mix(own, light, (1.0 - edge(0.04, a)) * front * mid); } else if (O > 8.5) own = mix(own, vCloth, 1.0 - edge(0.11, abs(p.x * 0.7 + p.z * 0.7 - 0.08))); }
        diffuseColor.rgb = own; }`);
  }; m.customProgramCacheKey = () => 'cityfolk'; return m;
}
const shadeOf = () => { if (TSL.usable()) return TSL.crowdShade(); const m = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); m.onBeforeCompile = bent; m.customProgramCacheKey = () => 'cityfolk-shade'; return m; };
const COP = { hat: 4, size: 1.12, cop: true }, BADGE = { neck: 1.05, girth: 1.12, head: 1, beak: 1, tail: 0.8, leg: 1.04, hunch: 0, coat: '#f4e4d8', second: '#d8c8c0', cloth: '#22306e', bill: '#3a2a3a', legs: '#ff8a6a', hair: '#2a1a2a', pattern: 'plain', outfit: 'suit', hat: 'police', hatInk: '#22306e', tuft: 'none', eyes: 'none', cane: false };
const cyl = (a, b, h, y, z = 0.78, n = 14) => new THREE.CylinderGeometry(a, b, h, n).translate(0, y, z), dome = (r, y, z = 0.78, f = 1.5) => new THREE.SphereGeometry(r, 12, 7, 0, 6.3, 0, f).translate(0, y, z), flat = (L) => mergeGeometries(L.map((g) => (g.index ? g.toNonIndexed() : g)));
/** Made where the head of a standard bird is; each bird's own head carries them along. */
const WORN = {
  brim: () => flat([cyl(0.42, 0.42, 0.06, 3.58), cyl(0.26, 0.28, 0.42, 3.78)]), cap: () => flat([dome(0.3, 3.46), cyl(0.3, 0.3, 0.05, 3.5, 1.02, 10)]), scarf: () => new THREE.TorusGeometry(0.2, 0.09, 6, 12).rotateX(1.57).translate(0, 2.3, 0.88), police: () => flat([cyl(0.36, 0.28, 0.2, 3.68, 0.76), cyl(0.28, 0.28, 0.12, 3.55, 0.76), new THREE.BoxGeometry(0.4, 0.04, 0.26).translate(0, 3.51, 1.05)]),
  helmet: () => flat([dome(0.33, 3.47), cyl(0.38, 0.38, 0.04, 3.49, 0.83), new THREE.BoxGeometry(0.07, 0.06, 0.6).translate(0, 3.79, 0.78)]), chef: () => flat([cyl(0.24, 0.24, 0.26, 3.66), new THREE.SphereGeometry(0.31, 10, 7).scale(1, 0.62, 1).translate(0, 3.88, 0.78)]), beret: () => flat([new THREE.SphereGeometry(0.34, 12, 7).scale(1, 0.32, 1).rotateZ(0.25).translate(0.07, 3.63, 0.76), cyl(0.02, 0.02, 0.08, 3.76, 0.76, 5)]),
  straw: () => flat([new THREE.ConeGeometry(0.56, 0.1, 16).translate(0, 3.6, 0.78), cyl(0.22, 0.27, 0.24, 3.72)]), bonnet: () => flat([new THREE.SphereGeometry(0.34, 12, 8, 0, 6.3, 0, 1.7).rotateX(-0.7).translate(0, 3.42, 0.72), new THREE.SphereGeometry(0.08, 7, 5).translate(0.24, 3.62, 0.86)]), bowler: () => flat([dome(0.29, 3.55, 0.78, 1.57), cyl(0.38, 0.38, 0.05, 3.55)]),
}, HAIRS = {
  mohawk: () => flat([0, 1, 2, 3].map((i) => new THREE.ConeGeometry(0.07, 0.34 - Math.abs(i - 1.3) * 0.05, 5).rotateX(-0.5 + i * 0.3).translate(0, 3.7 - Math.abs(i - 1.3) * 0.045, 0.6 + i * 0.12))), curl: () => new THREE.TorusGeometry(0.11, 0.045, 6, 12, 4.8).rotateY(1.57).translate(0, 3.69, 0.86), bun: () => flat([new THREE.SphereGeometry(0.15, 9, 7).translate(0, 3.72, 0.66), dome(0.275, 3.4, 0.76, 1.1)]), plumes: () => flat([-1, 0, 1].map((i) => new THREE.SphereGeometry(0.07, 6, 6).scale(0.7, 3.2, 0.7).rotateZ(-i * 0.5).translate(i * 0.13, 3.76, 0.62))),
};
const glassy = (dark) => flat([-1, 1].flatMap((s) => [dark ? new THREE.CylinderGeometry(0.12, 0.12, 0.03, 12).rotateZ(1.57).translate(s * 0.265, 3.45, 0.94) : new THREE.TorusGeometry(0.115, 0.018, 5, 14).rotateY(1.57).translate(s * 0.27, 3.45, 0.94), new THREE.BoxGeometry(0.02, 0.02, 0.3).translate(s * 0.25, 3.48, 0.7)]).concat(new THREE.BoxGeometry(0.5, 0.022, 0.022).translate(0, 3.5, 1.03)));

export function crowdSet(S) {
  tiesOf(0);   /* who knows whom is worked out while the city loads, not in the middle of the street */
  const sim = S.sim, inst = (g, m, n = MOST, shade = true) => { const q = new THREE.InstancedMesh(g, m, n); q.frustumCulled = false; q.castShadow = shade; q.count = 0; S.scene.add(q); return q; };
  const body = inst(shape(), plumage()), leg = inst(new THREE.CylinderGeometry(0.055, 0.05, 1.2, 6).translate(0, -0.6, 0), paint('#ffffff'), MOST * 2), foot = inst(new THREE.BoxGeometry(0.2, 0.07, 0.36).translate(0, 0, 0.1), paint('#d8d0d0'), MOST * 2, false), worn = Object.fromEntries([...Object.entries(WORN), ...Object.entries(HAIRS)].map(([k, h]) => [k, inst(h(), paint('#ffffff'))])), specs = { glasses: inst(glassy(false), paint('#2a1a2a'), MOST, false), shades: inst(glassy(true), paint('#14101c', { roughness: 0.25 }), MOST, false) }, cane = inst(flat([new THREE.CylinderGeometry(0.03, 0.03, 1.5, 6), new THREE.TorusGeometry(0.11, 0.03, 5, 10, 3.14).translate(-0.11, 0.75, 0)]), paint('#6a4024'), MOST, false), tally = {}, all = { ...worn, ...specs, cane }, bag = inst(new THREE.BoxGeometry(0.16, 0.42, 0.6), paint('#8a4a2a'), MOST, false), pack = inst(new THREE.BoxGeometry(0.8, 0.6, 0.6), paint('#c98a4a'), MOST, false);
  // The tucked wing is the shoulder. Only fighters need the moving outer feathers.
  all.forewing = inst(new THREE.SphereGeometry(1, 9, 6), paint('#ffffff'), MOST * 2);
  all.tip = inst(new THREE.SphereGeometry(1, 8, 6), paint('#342139'), MOST * 2);
  all.sidearm = inst(flat([new THREE.BoxGeometry(0.14, 0.16, 0.55), new THREE.BoxGeometry(0.12, 0.27, 0.14).translate(0, -0.15, -0.16)]), paint('#372d42'));
  const santa = yule() ? manyHats(MOST, 0.27, 0, 3.52, 0.76) : null; if (santa) { santa.count = 0; santa.castShadow = true; S.scene.add(santa); }
  body.customDepthMaterial = shadeOf();
  // Interleave per-instance attributes (aBuild 4, aMore 4, aSecond 3, aCloth 3, aBill 3 = 17 floats) into 1 buffer so WebGPU stays under 8 vertex buffers.
  const instBuf = new THREE.InstancedInterleavedBuffer(new Float32Array(MOST * 17), 17); instBuf.setUsage(THREE.DynamicDrawUsage);
  body.geometry.setAttribute('aBuild', new THREE.InterleavedBufferAttribute(instBuf, 4, 0));
  body.geometry.setAttribute('aMore', new THREE.InterleavedBufferAttribute(instBuf, 4, 4));
  body.geometry.setAttribute('aSecond', new THREE.InterleavedBufferAttribute(instBuf, 3, 8));
  body.geometry.setAttribute('aCloth', new THREE.InterleavedBufferAttribute(instBuf, 3, 11));
  body.geometry.setAttribute('aBill', new THREE.InterleavedBufferAttribute(instBuf, 3, 14));
  const looks = new Map(), rgb = (h) => { const c = new THREE.Color(h); return [c.r, c.g, c.b]; };
  /** A bird's look, ready for the meshes. Worked out the first time it comes into view. */
  const lookOf = (i, F) => { let q = looks.get(F.cop ? 'cop' : i); if (!q) { const o = F.cop ? BADGE : lookOfFolk(F); q = { o, coat: new THREE.Color(o.coat), legs: new THREE.Color(o.legs), hair: new THREE.Color(o.hair), hatInk: new THREE.Color(o.hatInk), build: [o.neck, o.girth, o.head, o.beak], more: [o.tail, o.hunch, PATTERNS.indexOf(o.pattern), OUTFITS.indexOf(o.outfit)], second: rgb(o.second), cloth: rgb(o.cloth), bill: rgb(o.bill) }; looks.set(F.cop ? 'cop' : i, q); } return q; };
  const add = (k, m, ink) => { const q = all[k], n = tally[k] = (tally[k] ?? 0) + 1; q.setMatrixAt(n - 1, m); if (ink) q.setColorAt(n - 1, ink); }, HM = new THREE.Matrix4(), LM = new THREE.Matrix4(), held = [];
  const M = new THREE.Matrix4(), R = new THREE.Matrix4(), E = new THREE.Euler(), one = new THREE.Vector3(), P = new THREE.Vector3(), Q = new THREE.Quaternion(), seen = new Map(), L = {}; let near = [], due = 0;
  const update = (t, dt, views) => {
    const V = refresh(sim, S.wire?.guest ? 110 : 0), eyes = S.humans.map((b) => views?.[b.id] ?? b); if ((due -= dt) <= 0) { due = 0.2; near = []; for (let i = 0; i < ALL; i++) { let d = 1e9; for (const e of eyes) d = Math.min(d, Math.hypot(V.x[i] - e.x, V.z[i] - e.z)); if (d < FAR) near.push([d, i]); } near.sort((a, b) => a[0] - b[0]); near.length = Math.min(near.length, MOST); }
    let n = 0, bags = 0, packs = 0; for (const k in all) tally[k] = 0; const cops = (sim.cops ?? []).map((c) => [0, c]); S.folkSeen = near;
    for (const [, who] of [...cops, ...near]) {
      if (n >= MOST) break; const cop = typeof who === 'object', i = cop ? `c${who.id}` : who, F = cop ? COP : theFolk()[i], o = cop ? { x: who.x, z: who.z, y: who.y, psi: who.a, st: who.groove > 0 ? 'dance' : who.st } : lifeOf(sim, i, L); let D = seen.get(i); if (!D || Math.hypot(D.x - o.x, D.z - o.z) > 6) seen.set(i, (D = { x: o.x, z: o.z, a: o.psi, w: 0, n: cop ? who.id : i, fall: 0, y: 0 })); const k = Math.min(1, dt * 12); const px = D.x, pz = D.z; D.x += (o.x - D.x) * k; D.z += (o.z - D.z) * k; let da = (o.psi - D.a) % 6.28318; if (da > Math.PI) da -= 6.28318; if (da < -Math.PI) da += 6.28318; D.a += da * Math.min(1, dt * 9); D.y += ((o.y ?? 0) - D.y) * Math.min(1, dt * 20);
      const v = Math.min(14, Math.hypot(D.x - px, D.z - pz) / Math.max(dt, 1e-3)), s = F.size, dead = o.st === 'gone', down = o.st === 'down' || dead ? 1 : 0, run = Math.min(1, v / 9); D.fall += (down - D.fall) * Math.min(1, dt * (down ? 12 : 4)); D.w += Math.min(v * dt / (0.62 + run * 0.6), 0.6) * 1.55;
      const q0 = D.n; const glad = o.st === 'cheer' || o.st === 'dance' || (!v && o.leg?.does.includes('danc')), hop = glad ? Math.abs(Math.sin(t * 6 + q0)) * 0.35 : 0, bob = v > 0.3 ? Math.abs(Math.sin(D.w)) * (0.05 + 0.1 * run) : Math.sin(t * 1.7 + q0) * 0.02;
      let lean = 0.05 + run * 0.3 - (o.st === 'up' || o.st === 'row' ? Math.sin(t * 14) * 0.08 : 0), roll = glad ? Math.sin(t * 6 + q0) * 0.16 : v > 0.3 ? Math.sin(D.w) * 0.05 : 0, look = !v && !glad ? Math.sin(t * 0.7 + q0 * 1.7) * 0.35 : 0, fightDrop = 0;
      const wFight = !cop && o.st === 'fight' ? sim.wild[i] : null;
      let fPhase = null;
      if (wFight) {
        const mv = wFight.move ?? 'jab';
        fPhase = !wFight.firing && wFight.jab != null ? swingPhase(sim.time - wFight.jab, mv) : { wind: 0, ext: 0, follow: 0, u: 0 };
        const stanceBob = Math.sin(t * 6.5 + q0);
        fightDrop = 0.12 + stanceBob * 0.03 + (wFight.block > 0 ? 0.06 : 0) + (mv === 'uppercut' ? fPhase.wind * 0.22 - fPhase.ext * 0.12 : 0);
        lean = 0.14 + (wFight.block > 0 ? 0.1 : 0) + (mv === 'haymaker' ? -fPhase.wind * 0.18 + fPhase.ext * 0.28 : mv === 'uppercut' ? fPhase.wind * 0.2 - fPhase.ext * 0.28 : fPhase.ext * 0.12);
        look = (wFight.hand || 1) * (0.14 + fPhase.wind * (mv === 'haymaker' ? 0.5 : 0.25) - fPhase.ext * (mv === 'haymaker' ? 0.65 : mv === 'hook' ? 0.48 : 0.26));
        if (wFight.slip > 0) { const su = Math.sin(Math.PI * Math.min(1, wFight.slip / 0.28)); roll -= (wFight.slipDir || 1) * su * 0.36; fightDrop += su * 0.18; }
        if (wFight.recoil && sim.time < wFight.recoil.until) {
          const ru = Math.sin(Math.PI * Math.min(1, (sim.time - wFight.recoil.at) / Math.max(0.05, wFight.recoil.until - wFight.recoil.at))) * (wFight.recoil.power ?? 0.8);
          lean -= ru * (wFight.recoil.kind === 'uppercut' ? 0.42 : 0.26);
          look -= (wFight.recoil.side || 1) * ru * 0.36;
          roll += (wFight.recoil.side || 1) * ru * 0.18;
        }
      }
      E.set(lean * (1 - D.fall) - D.fall * 1.45, D.a + look, roll, 'YXZ'); const K = lookOf(i, F), O = K.o, tall = (O.leg - 1) * 1.2 * s; M.compose(P.set(D.x, D.y + hop + bob - fightDrop * (1 - D.fall) + tall * (1 - D.fall) + D.fall * 0.35, D.z), Q.setFromEuler(E), one.setScalar(s)); body.setMatrixAt(n, M); body.setColorAt(n, K.coat); if (held[n] !== K) { held[n] = K; const o17 = n * 17, arr = instBuf.array; arr.set(K.build, o17); arr.set(K.more, o17 + 4); arr.set(K.second, o17 + 8); arr.set(K.cloth, o17 + 11); arr.set(K.bill, o17 + 14); instBuf.needsUpdate = true; } HM.makeTranslation(0, 3.35 + 1.5 * (O.neck - 1), 0.8 + O.hunch).multiply(LM.makeScale(O.head, O.head, O.head)).multiply(LM.makeTranslation(0, -3.35, -0.8)).premultiply(M); santa?.setMatrixAt(n, HM);
      if (wFight) {
        const w = wFight, mv = w.move ?? 'jab', { wind, ext } = fPhase, guarding = (w.block ?? 0) > 0;
        for (const side of [-1, 1]) {
          const strike = !w.gun && w.hand === side, u = w.gun && side === 1 ? 0.55 : strike ? ext : 0;
          let x = side * (guarding ? 0.24 : 0.42 - u * 0.32);
          let y = (guarding ? 2.22 : 2.04) - u * 0.14;
          let z = (guarding ? 0.62 : 0.5) + u * 0.82;
          if (strike && !guarding) {
            if (mv === 'hook' || mv === 'haymaker') {
              const wide = mv === 'haymaker' ? 0.52 : 0.34;
              x = side * (0.48 + wind * wide - u * (0.62 + wide * 0.5));
              y = 2.06 + wind * 0.12 - u * 0.08;
              z = 0.42 - wind * 0.22 + u * (mv === 'haymaker' ? 0.98 : 0.82);
            } else if (mv === 'uppercut') {
              x = side * (0.34 - u * 0.26);
              y = 1.98 - wind * 0.52 + u * 0.46;
              z = 0.46 + u * 0.72;
            } else {
              z += u * (mv === 'cross' ? 0.14 : 0) - wind * 0.16;
            }
          }
          const dx = x - side * 0.53, dy = y - 1.64;
          R.makeRotationFromEuler(E.set(-Math.atan2(dy, z), Math.atan2(dx, z), 0, 'YXZ')).scale(one.set(0.16, 0.2, Math.hypot(dx, dy, z) * 0.6)).setPosition(x - dx / 2, y - dy / 2, z / 2);
          add('forewing', R.premultiply(M), K.coat);
          add('tip', R.makeScale(0.15, 0.17, 0.21).setPosition(x, y, z).premultiply(M));
          if (w.gun && side === 1) add('sidearm', R.makeTranslation(x, y + 0.14, z + 0.16).premultiply(M));
        }
      }
      for (const q of [0, 1]) { const sw = dead ? 0.25 : D.fall > 0.3 ? Math.sin(t * 13 + q * 3 + q0) * 0.7 : D.y > 0.3 ? (q ? 0.7 : -0.7) : v > 0.3 ? Math.sin(D.w + q * Math.PI) * (0.42 + run * 0.6) : 0; R.makeRotationFromEuler(E.set(sw - lean, 0, 0)).setPosition((q ? 1 : -1) * 0.2, 1.24, 0.02); R.premultiply(M); LM.copy(R).scale(one.set(1, O.leg, 1)); leg.setMatrixAt(n * 2 + q, LM); leg.setColorAt(n * 2 + q, K.legs); R.multiply(LM.makeTranslation(0, -1.2 * O.leg, 0)); foot.setMatrixAt(n * 2 + q, R); foot.setColorAt(n * 2 + q, K.legs); }
      if (O.hat === 'scarf') add('scarf', LM.makeTranslation(0, 0.55 * (O.neck - 1), O.hunch * 0.13).premultiply(M), K.hatInk); else if (O.hat !== 'none' && !santa) add(O.hat, HM, K.hatInk); if (O.tuft !== 'none' && !santa) add(O.tuft, HM, K.hair); if (O.eyes !== 'none') add(O.eyes, HM); if (O.cane && !D.fall && v < 6) { R.makeRotationFromEuler(E.set(v > 0.3 ? Math.sin(D.w) * 0.25 : -lean, 0, 0)).setPosition(0.72 * O.girth, 0.78 - tall / s, 0.35).premultiply(M); add('cane', R); } if (o.leg?.work && !F.fast) { R.makeTranslation(0.7, 1.1, 0.1).premultiply(M); bag.setMatrixAt(bags++, R); } if (F.fast && F.hat !== 5) { R.makeTranslation(0, 2.25, -0.35).premultiply(M); pack.setMatrixAt(packs++, R); } n++;
    }
    body.count = n; if (santa) { santa.count = n; santa.instanceMatrix.needsUpdate = true; } leg.count = foot.count = n * 2; bag.count = bags; pack.count = packs; for (const k in all) { const h = all[k]; h.count = tally[k]; if (h.count) { h.instanceMatrix.needsUpdate = true; if (h.instanceColor) h.instanceColor.needsUpdate = true; } } for (const h of [leg, foot]) if (h.instanceColor) h.instanceColor.needsUpdate = true; for (const m of [body, leg, foot, bag, pack]) m.instanceMatrix.needsUpdate = true; if (body.instanceColor) body.instanceColor.needsUpdate = true; if (seen.size > 500) seen.clear();
  };
  return { update, looks: lookOf, where: (i) => seen.get(i) };
}
