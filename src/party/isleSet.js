// The battle royale island on screen: hills, roads, sea, trees, towns, what lies about, the golden goose and the haze.
// A town is only painted in full when somebody is near it; from far off it is a set of plain blocks. isle.js knows where everything is.
import { yule } from '../core/season.js';
import * as TSL from '../render/tsl/index.js';
import * as THREE from 'three';
import { clamp } from '../core/math.js';
import { HIDE, INK, C, calmLand, canvas, many, mesh, paint, put } from './setkit.js';
import { gearMaterial, merged } from '../render/gear.js';
import { patch } from '../render/psychedelia.js';
import { makeRng } from '../core/rng.js';
import { HALF, ROAD, SIDE, STEP, ways } from './isle.js';
import { armoury } from './guns.js';
import { bulk, hut, pads, scenery } from './opsScenery.js';
import { RARE, label, rareOf } from './royale.js';

const PI = Math.PI, cyl = (r, h, n = 10, q = r) => new THREE.CylinderGeometry(q, r, h, n), ball = (r, d = 1) => new THREE.IcosahedronGeometry(r, d), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cone = (r, h, n = 9) => new THREE.ConeGeometry(r, h, n);
/** Ground colours: low and high in each region, meadow last. */
export const SOIL = { snow: ['#cfe4f5', '#ffffff'], lava: ['#5a3550', '#8a4350'], desert: ['#f2a65a', '#f7c983'], swamp: ['#3f7f5f', '#7fae58'], moon: ['#9a8fc0', '#c6bbe2'], meadow: ['#46b072', '#a4cf58'], beach: ['#ffe0a0', '#ffd08a'], bed: ['#2f8fa8', '#58b8b8'] };
const ORDER = ['snow', 'lava', 'desert', 'swamp', 'moon'];
/** The colour of the ground at one spot, for the hills and for the map alike. */
export function soil(I, x, z, h, out = new THREE.Color(), tmp = new THREE.Color()) {
  if (h < 0) return out.set(SOIL.bed[1]).lerp(tmp.set(SOIL.bed[0]), clamp(-h / 5, 0, 1)); const S = I.share(x, z), k = clamp((h - 4) / 42, 0, 1); let r = 0, g = 0, b = 0; const add = (name, w) => { if (w <= 0) return; out.set(SOIL[name][0]).lerp(tmp.set(SOIL[name][1]), k); r += out.r * w; g += out.g * w; b += out.b * w; };
  S.w.forEach((w, i) => add(ORDER[i], w / S.all)); add('meadow', S.rest); out.setRGB(r, g, b); if (h > 74 && S.w[1] < 0.3) out.lerp(tmp.set('#ffffff'), clamp((h - 74) / 18, 0, 1)); return h < 3.4 && S.w[3] < 0.5 ? out.lerp(tmp.set(SOIL.beach[0]), clamp((3.4 - h) / 1.4, 0, 1)) : out;
}
let chart = null;
/** The island from above, for the overlay: one canvas, drawn once. North (+z) is up and east is to the left, the way the birds see it. */
export function mapOf(I) {
  if (chart) return chart; const n = 440, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), img = g.createImageData(n, n), col = new THREE.Color(), t = new THREE.Color(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = HALF - ((i + 0.5) / n) * HALF * 2, z = HALF - ((j + 0.5) / n) * HALF * 2, h = I.height(x, z); if (h < 0) col.set(h > -2.5 ? '#6fd0d8' : '#3aa0c0'); else { soil(I, x, z, h, col, t); const s = clamp((I.height(x + 7, z + 7) - h) * 0.045, -0.22, 0.22); col.multiplyScalar(1 - s * 1.7); } if (Math.hypot(x - I.lava.x, z - I.lava.z) < I.lava.r) col.set('#ff7a14'); const k = (j * n + i) * 4; col.convertLinearToSRGB(); img.data[k] = col.r * 255; img.data[k + 1] = col.g * 255; img.data[k + 2] = col.b * 255; img.data[k + 3] = 255;
  } g.putImageData(img, 0, 0);
  // Painted small, then blown up, with sharp roads and buildings on top.
  const N = 1540, big = document.createElement('canvas'); big.width = big.height = N; const B = big.getContext('2d'), v = N / (HALF * 2); B.imageSmoothingQuality = 'high'; B.drawImage(c, 0, 0, N, N); B.lineJoin = B.lineCap = 'round'; for (const [w, col] of [[ROAD * 2 + 5, '#ffd27a'], [ROAD * 2 + 1, '#4a2f6a']]) { B.strokeStyle = col; B.lineWidth = w * v; for (const line of I.roads) { B.beginPath(); line.forEach((q, i) => B[i ? 'lineTo' : 'moveTo']((HALF - q.x) * v, (HALF - q.z) * v)); B.stroke(); } } B.fillStyle = 'rgba(42,13,63,.82)'; for (const b of I.boxes) if (b.at >= 0 && b.h - I.places[b.at].g > 1.6) B.fillRect((HALF - b.x - b.hx) * v, (HALF - b.z - b.hz) * v, Math.max(1, b.hx * 2 * v), Math.max(1, b.hz * 2 * v)); return (chart = big);
}

/** Things that grow. Each is one merged shape, standing on y = 0. */
const PLANTS = {
  lolly: () => [['#8a4f8f', cyl(0.42, 5, 8, 0.28).translate(0, 2.3, 0)], ...['#ff7ab8', '#ffd21f', '#ff5a8a', '#ff9a4d', '#ff7ab8'].map((c, i) => [c, cyl([1.5, 2.5, 2.9, 2.5, 1.5][i], 0.95, 12, [2.5, 2.9, 2.9, 1.5, 0.3][i]).translate(0, 5 + i * 0.93, 0)])],
  shroom: () => [['#fff3d1', cyl(0.6, 4.4, 10, 0.42).translate(0, 2.1, 0)], ['#c9458f', new THREE.SphereGeometry(2.7, 14, 6, 0, PI * 2, 0, PI / 2).scale(1, 0.78, 1).translate(0, 4.1, 0)], ['#ffd9ec', cyl(2.6, 0.2, 14).translate(0, 4.05, 0)], ...Array.from({ length: 7 }, (_, i) => ['#ffe27a', ball(0.36, 0).translate(Math.cos(i * 2.4) * (0.6 + (i % 3) * 0.75), 6.1 - (i % 3) * 0.62, Math.sin(i * 2.4) * (0.6 + (i % 3) * 0.75))])],
  pine: () => [['#7a4a6a', cyl(0.4, 2, 7).translate(0, 0.8, 0)], ...[0, 1, 2].flatMap((i) => [['#2f8f8a', cone(2.6 - i * 0.65, 2.7, 9).translate(0, 2.7 + i * 1.7, 0)], ['#f4fbff', cone(1.72 - i * 0.44, 1.3, 9).translate(0, 3.45 + i * 1.7, 0)]])],
  palm: () => [...Array.from({ length: 5 }, (_, i) => [i % 2 ? '#c98a5a' : '#a86c44', cyl(0.44 - i * 0.04, 1.5, 8, 0.36 - i * 0.04).translate((i / 5) ** 2 * 1.6, 0.6 + i * 1.32, 0)]), ...Array.from({ length: 7 }, (_, i) => [i % 2 ? '#2fae7a' : '#7fd05a', new THREE.SphereGeometry(1, 6, 4).scale(2.3, 0.12, 0.5).translate(2.1, 0, 0).rotateZ(-0.42).rotateY((i / 7) * PI * 2).translate(1.6, 7, 0)])],
  cactus: () => [['#3f9f7a', new THREE.CapsuleGeometry(0.6, 3.4, 4, 9).translate(0, 2, 0)], ['#58b88a', new THREE.CapsuleGeometry(0.32, 1.1, 3, 8).translate(1.15, 2.7, 0)], ['#58b88a', cyl(0.3, 0.9, 8).rotateZ(PI / 2).translate(0.7, 2.1, 0)], ['#58b88a', new THREE.CapsuleGeometry(0.3, 0.8, 3, 8).translate(-1.05, 3.1, 0)], ['#58b88a', cyl(0.28, 0.8, 8).rotateZ(PI / 2).translate(-0.6, 2.7, 0)], ['#ff4fa0', ball(0.34, 0).translate(0, 4.4, 0)]],
  stump: () => [['#3a2438', cyl(0.6, 5.4, 7, 0.26).translate(0, 2.6, 0)], ['#3a2438', cyl(0.18, 2.4, 6, 0.08).rotateZ(-0.8).translate(0.9, 4, 0)], ['#3a2438', cyl(0.16, 2, 6, 0.06).rotateZ(0.9).rotateY(0.7).translate(-0.7, 3.4, 0.4)], ['#ff7a2e', ball(0.22, 0).translate(1.75, 4.85, 0), true], ['#ff7a2e', ball(0.18, 0).translate(-1.35, 4, 0.9), true]],
  crystal: () => [[0, 0, 4.8, 0.8, 0], [0.9, 0.3, 3, 0.5, 0.35], [-0.8, 0.5, 2.6, 0.45, -0.4], [0.1, -0.9, 2.2, 0.42, 0.2]].flatMap(([x, z, h, r, a], i) => [[['#8f7bff', '#ff8fd0', '#7fe0ff', '#c8a0ff'][i], cyl(r, h * 0.8, 6, r * 0.8).translate(0, h * 0.4, 0).rotateZ(-a).translate(x, 0, z), i === 0], [['#c9bcff', '#ffc4e6', '#c4f4ff', '#e4ccff'][i], cone(r * 0.8, h * 0.25, 6).translate(0, h * 0.92, 0).rotateZ(-a).translate(x, 0, z), true]]),
  spike: () => [['#4a2c44', cone(1.3, 4.4, 6).translate(0, 2, 0)], ['#6a3a50', cone(0.8, 2.6, 5).rotateZ(-0.3).translate(1, 1, 0.4)], ['#ff8a2e', cone(0.24, 0.8, 5).translate(0, 4, 0), true]],
  reed: () => Array.from({ length: 7 }, (_, i) => [i % 2 ? '#4f8f4a' : '#8fbf4f', cyl(0.09, 2.2 + (i % 3) * 0.5, 5).translate(Math.cos(i * 2.4) * 0.5, 1.1, Math.sin(i * 2.4) * 0.5)]).concat([0, 2, 4].map((i) => ['#8a4f2f', new THREE.CapsuleGeometry(0.16, 0.5, 3, 6).translate(Math.cos(i * 2.4) * 0.5, 2.5 + (i % 3) * 0.3, Math.sin(i * 2.4) * 0.5)])),
  rock: () => [['#a894c4', new THREE.DodecahedronGeometry(1.9, 0).scale(1, 0.95, 1).translate(0, 0.5, 0)], ['#8f7cae', new THREE.DodecahedronGeometry(1.1, 0).translate(1.3, 0.2, 0.9)], ['#7fcf7a', cyl(1.05, 0.22, 7, 0.7).translate(0.05, 2.2, 0)]],
  mesa: () => ['#d1662f', '#f0a050', '#c9563a', '#f7c983'].map((c, i) => [c, cyl(2.6 - i * 0.16, 0.95, 8, 2.52 - i * 0.16).translate(0, 0.1 + i * 0.93, 0)]),
};

/** At Christmas every plant wears a star, a cap of snow and a few lights. As big and as easy to see through as before. */
const dressed = (list) => { if (!yule()) return list; const b = new THREE.Box3(), one = new THREE.Box3(); for (const [, g] of list) { g.computeBoundingBox(); b.union(one.copy(g.boundingBox)); } const h = b.max.y, HUE = ['#ff3a4a', '#ffd34d', '#4fe08a', '#4fc0ff'], r = Math.min(b.max.x, -b.min.x) * 0.62; return h < 3 ? list : [...list, ['#f4f9ff', ball(0.5, 1).scale(1.5, 0.42, 1.5).translate(0, h - 0.12, 0)], ['#ffd84a', ball(0.42, 0).translate(0, h + 0.36, 0), true], ...Array.from({ length: 8 }, (_, i) => [HUE[i % 4], ball(0.2, 0).translate(Math.cos(i * 2.4) * r, h * (0.42 + 0.055 * i), Math.sin(i * 2.4) * r), true])]; };
function hills(s, scene) {
  const I = s.isle, n = SIDE + 1, chunk = 20, col = new THREE.Color(), tmp = new THREE.Color(), H = (i, j) => I.H[clamp(i, 0, SIDE) * n + clamp(j, 0, SIDE)];
  const road = new THREE.DataTexture(Uint8Array.from(I.near, (v) => (v / 30) * 255), Math.sqrt(I.near.length), Math.sqrt(I.near.length), THREE.RedFormat); road.minFilter = road.magFilter = THREE.LinearFilter; road.needsUpdate = true;
  const m = TSL.usable() ? TSL.isleGround(road, { half: HALF, cells: Math.sqrt(I.near.length), edge: ROAD }) : patch(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 3 }), 'isle', {
    uniforms: { uRoad: { value: road } }, vertHead: 'attribute float aBloom; varying vec3 vW; varying float vB;', vert: 'vW=(modelMatrix*vec4(position,1.)).xyz; vB=aBloom;', fragHead: 'varying vec3 vW; varying float vB; uniform sampler2D uRoad;',
    // Contour bands, daisies in the meadows, and roads striped like a 1974 tour bus. The road texture holds the distance to the nearest road, so its edges stay sharp.
    frag: /* glsl */`
      float dist=length(vW-cameraPosition), near=1.-smoothstep(30.,110.,dist), glow=.10; vec3 c=diffuseColor.rgb;
      float x=curls(vW.xz*.016)*1.4+vW.y*.16; c*=mix(.86,1.1,bar(x*.5)); c=mix(c,c*.55,wire(x,.05)*.55*(1.-smoothstep(150.,420.,dist)));
      c*=mix(1.,.90+.20*noise(vW.xz*.8),near); vec2 q=vW.xz*.42; float id=hash(floor(q)), f=flower(q+.28*vec2(id-.5,.5-id),6.,id*6.); float on=step(.70,id)*max(vB,0.)*near; c=mix(c, id>.9?vec3(1.,.42,.62):id>.8?vec3(1.,.96,.86):vec3(1.,.66,.16), smoothstep(-.12,-.15,f)*on); c=mix(c, vec3(1.,.74,.05), smoothstep(-.24,-.27,f)*on);
      if(vB<0.){ float n=noise(vW.xz*.09)+.5*noise(vW.xz*.21), e=abs(fract(n*2.2)-.5); float crack=(1.-smoothstep(.02,.05+.05*(1.+sin(uTime*.9+n*9.))*.5,e))*smoothstep(.25,.8,-vB); c=mix(c,mix(vec3(1.,.25,.04),vec3(1.,.82,.22),1.-smoothstep(0.,.03,e)),crack); glow=mix(glow,.95,crack); }
      if(uSnow>0.){ float q=fbm(vW.xz*.028+7.), e=smoothstep(.55,.565,q)*step(0.,vB+.5); c=mix(c,vec3(.80,.87,.96),e*.9); }
      float r=texture2D(uRoad,((vW.zx+${HALF.toFixed(1)})/4.+.5)/${(Math.sqrt(I.near.length)).toFixed(1)}).r*30., a=fwidth(r)+.03; vec3 lane=vec3(.085,.055,.15)*(1.+.25*noise(vW.xz*1.7));
      lane=mix(lane,vec3(1.,.80,.36),(1.-smoothstep(.16,.16+a,r))*step(.4,fract((vW.x+vW.z)*.11))); lane=mix(lane,vec3(.95,.20,.42),smoothstep(3.05-a,3.05,r)); lane=mix(lane,vec3(1.,.44,.10),smoothstep(3.6-a,3.6,r)); lane=mix(lane,vec3(1.,.80,.30),smoothstep(4.15-a,4.15,r)); c=mix(lane,c,smoothstep(${ROAD.toFixed(2)}-a,${ROAD.toFixed(2)},r));
      diffuseColor.rgb=c;`,
  });
  for (let ci = 0; ci < SIDE; ci += chunk) for (let cj = 0; cj < SIDE; cj += chunk) {
    const pos = [], nor = [], color = [], bloom = [], idx = [], w = chunk + 1; let land = false; for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) { const a = ci + i, b = cj + j, x = a * STEP - HALF, z = b * STEP - HALF, h = H(a, b), nx = H(a - 1, b) - H(a + 1, b), nz = H(a, b - 1) - H(a, b + 1), l = Math.hypot(nx, STEP * 2, nz); if (h > -8.5) land = true; pos.push(x, h, z); nor.push(nx / l, (STEP * 2) / l, nz / l); soil(I, x, z, h, col, tmp); const k = 0.94 + 0.12 * (((a * 7919 + b * 6101) % 97) / 97); color.push(col.r * k, col.g * k, col.b * k); { const S = I.share(x, z); bloom.push(S.w[1] > 0.05 ? -S.w[1] : h > 4 && h < 60 ? S.rest : 0); } } if (!land) continue;
    for (let i = 0; i < chunk; i++) for (let j = 0; j < chunk; j++) { const x = (ci + i) * STEP - HALF, z = (cj + j) * STEP - HALF; if (I.places.some((p) => p.town && x >= p.x - p.hx && x + STEP <= p.x + p.hx && z >= p.z - p.hz && z + STEP <= p.z + p.hz)) continue; const p = i * w + j, q = p + w; idx.push(p, q + 1, q, p, p + 1, q + 1); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(color, 3)); g.setAttribute('aBloom', new THREE.Float32BufferAttribute(bloom, 1)); g.setIndex(idx); const o = mesh(scene, g, m); o.castShadow = false;
  }
}
/** A little light of their own, so the shady side of a tree is still in colour. */
const lively = (g) => { const a = g.attributes.aGlow.array; for (let i = 0; i < a.length; i++) a[i] = Math.max(a[i], 0.42); return g; };
function woods(s, scene) {
  const size = 200, cells = new Map(), geo = {}, mat = gearMaterial(), out = []; mat.roughness = 0.85; mat.metalness = 0; mat.side = THREE.FrontSide; for (const w of s.isle.wild) { const k = `${Math.floor(w.x / size)},${Math.floor(w.z / size)},${w.kind}`; if (!cells.has(k)) cells.set(k, []); cells.get(k).push(w); }
  for (const list of cells.values()) { const kind = list[0].kind, m = new THREE.InstancedMesh((geo[kind] ??= lively(merged(dressed(PLANTS[kind]())))), mat, list.length); let x = 0, z = 0; list.forEach((w, i) => { put(m, i, w.x, w.y - 0.15, w.z, w.s, w.s, w.s, 0, w.a, 0); m.setColorAt(i, C.setHSL(0, 0, 0.82 + 0.18 * ((i * 37) % 11) / 11)); x += w.x / list.length; z += w.z / list.length; }); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m); out.push({ m, x, z }); }
  return out;
}

/** Everything on the ground that can be picked up, near enough to a player to matter. */
function goods(s, scene, ses) {
  const N = 90, glow = (o) => new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false, ...o }), disc = many(scene, new THREE.RingGeometry(0.55, 0.82, 26).rotateX(-PI / 2), glow({ opacity: 0.9 }), N, false), ray = many(scene, new THREE.CylinderGeometry(0.16, 0.34, 3.4, 10, 1, true).translate(0, 1.7, 0), glow({ opacity: 0.22, side: THREE.DoubleSide }), N, false);
  const kit = (parts, n) => many(scene, merged(parts), gearMaterial(), n), shell = kit([['#8fe8ff', new THREE.SphereGeometry(0.42, 14, 8, 0, PI * 2, 0, PI * 0.56).scale(1, 1.25, 1)], ['#ffffff', new THREE.TorusGeometry(0.4, 0.06, 6, 18).rotateX(PI / 2)], ['#ff7ab8', ball(0.12, 0).translate(0, 0.52, 0)]], 40), snack = kit([['#cfeffa', cyl(0.16, 0.5, 12, 0.36).translate(0, 0.1, 0)], ['#cfeffa', cyl(0.05, 0.3, 8).translate(0, -0.28, 0)], ['#cfeffa', cyl(0.22, 0.05, 14).translate(0, -0.42, 0)], ...[0, 1, 2].map((i) => ['#ff8a6a', new THREE.TorusGeometry(0.17, 0.075, 7, 12, 4.2).rotateY(i * 2.1).translate(Math.cos(i * 2.1) * 0.25, 0.42, Math.sin(i * 2.1) * 0.25)])], 40), lob = many(scene, new THREE.SphereGeometry(0.28, 14, 10), paint('#ffffff', { roughness: 0.35 }), 40);
  const crate = kit([['#d1662f', box(1.5, 0.75, 1).translate(0, 0.38, 0)], ['#ffb52e', new THREE.CylinderGeometry(0.5, 0.5, 1.5, 14, 1, false, 0, PI).rotateX(PI / 2).rotateY(PI / 2).rotateX(-PI / 2).translate(0, 0.75, 0)], ['#ffd21f', box(1.56, 0.14, 1.06).translate(0, 0.75, 0)], ...[-0.5, 0.5].map((x) => ['#ffd21f', box(0.16, 0.8, 1.06).translate(x, 0.4, 0)]), ['#fff7c0', ball(0.17, 1).translate(0, 0.62, 0.53), true]], 40);
  const make = armoury(), racks = new Map(), all = { shell, snack, lob, box: crate }; let since = 9, list = [];
  return (dt, t) => {
    if ((since += dt) > 0.2) { since = 0; const eyes = ses.humans.map((b) => ses.view[ses.watching[b.id] ?? b.id]); list = []; s.loot.forEach((q, i) => { if (q.gone) return; let d = 1e9; for (const e of eyes) d = Math.min(d, Math.hypot(q.x - e.x, q.z - e.z)); if (d < 75) list.push([d, i]); }); list.sort((a, b) => a[0] - b[0]); list.length = Math.min(N, list.length); }
    const n = { shell: 0, snack: 0, lob: 0, box: 0 }, seen = new Set(); let guns = 0; list.forEach(([, i], k) => {
      const q = s.loot[i]; if (q.gone) { disc.setMatrixAt(k, HIDE); ray.setMatrixAt(k, HIDE); return; } const col = C.set(label(q)[1]), chest = q.k === 'box', bob = 0.75 + Math.sin(t * 2 + i) * 0.1; put(disc, k, q.x, q.y + 0.06, q.z, chest ? 1.7 : 1); disc.setColorAt(k, col); put(ray, k, q.x, q.y, q.z, chest ? 2 : 1, chest ? 1.5 : 0.7 + 0.16 * (q.k === 'gun' ? rareOf(q.parts) : 0), chest ? 2 : 1); ray.setColorAt(k, col);
      if (q.k === 'gun') { if (guns++ > 26) return; const key = `${i}/${q.id}${q.parts}`; seen.add(key); let g = racks.get(key); if (!g) { g = make(q.id, false, q.parts); g.scale.setScalar(2); scene.add(g); racks.set(key, g); } g.position.set(q.x, q.y + bob, q.z); g.rotation.set(0.25, t * 0.9 + i, 0); return; }
      const j = n[q.k]++; if (j >= 40) return; if (chest) put(crate, j, q.x, q.y, q.z, 1.05, 1.05 + 0.03 * Math.sin(t * 5 + i), 1.05, 0, i * 1.7, 0); else { put(all[q.k], j, q.x, q.y + bob, q.z, 1.1, 1.1, 1.1, 0, t + i, 0); if (q.k === 'lob') lob.setColorAt(j, col); }
    });
    for (const [key, g] of racks) if (!seen.has(key)) { scene.remove(g); racks.delete(key); } for (let k = list.length; k < N; k++) { disc.setMatrixAt(k, HIDE); ray.setMatrixAt(k, HIDE); } for (const k in all) { for (let j = n[k]; j < 40; j++) all[k].setMatrixAt(j, HIDE); all[k].instanceMatrix.needsUpdate = true; } for (const m of [disc, ray]) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; } if (lob.instanceColor) lob.instanceColor.needsUpdate = true;
  };
}

/** The Golden Goose, forty flamingos on its back. */
function goose(scene) {
  const g = new THREE.Group(), m = gearMaterial(), G = '#ffc23d', L = '#ffe08a', O = '#ff7a2e'; m.metalness = 0.35; m.roughness = 0.35; mesh(g, merged([[G, ball(1, 3).scale(6, 3.9, 13)], [L, ball(1, 3).scale(4.6, 2.6, 10).translate(0, -1.6, 0.5)], [G, cyl(2.1, 9, 16, 1.5).rotateX(0.75).translate(0, 3.6, 14)], [G, ball(2.5, 2).scale(1, 0.95, 1.2).translate(0, 7.6, 17.6)], [O, cone(1.35, 4.4, 14).rotateX(PI / 2).translate(0, 7.2, 21.6)], ...[-1, 1].flatMap((k) => [['#fff3d1', ball(0.72, 1).translate(k * 1.75, 8.4, 18.7)], [INK, ball(0.42, 1).translate(k * 2.1, 8.4, 19.2)], [O, box(1.8, 0.4, 3.4).translate(k * 2.2, -3.2, -9.5)]]), ['#ff3f97', new THREE.TorusGeometry(2.35, 0.6, 10, 22).rotateX(0.75).translate(0, 4.6, 14.8)], [L, cone(3.4, 7, 12).rotateX(-PI / 2).scale(1.3, 0.5, 1).translate(0, 1.4, -14)], ...Array.from({ length: 12 }, (_, i) => [['#ff3f97', '#35c4ff', '#7ee081', '#b98cff'][i % 4], ball(0.42, 1).translate(Math.cos((i / 12) * PI * 2) * 6.1, 0.7, Math.sin((i / 12) * PI * 2) * 12.6), true])]), m);
  const wings = [-1, 1].map((k) => { const w = new THREE.Group(); w.position.set(k * 4.8, 1.2, 1.5); mesh(w, merged([[G, ball(1, 2).scale(7.5, 0.55, 4.4).translate(k * 6.5, 0, 0)], [L, ball(1, 2).scale(6, 0.45, 3.2).translate(k * 14.5, 0, -0.9)], ['#ff9ac0', ball(1, 2).scale(3.6, 0.36, 2).translate(k * 20.5, 0, -2)]]), m); g.add(w); return [k, w]; }); scene.add(g);
  return (q, t) => { g.visible = q.left > -14; if (!g.visible) return; g.position.set(q.x, q.y + Math.sin(t * 2.2) * 0.35, q.z); g.rotation.y = q.psi; for (const [k, w] of wings) w.rotation.z = k * (0.08 + 0.3 * Math.sin(t * 2.2)); };
}
/** A wall of purple weather. */
function weather(scene) {
  // The node twin of the wall of purple weather (render/tsl/fx.js's weatherWall()); its two numbers follow the GLSL's own uniforms.
  const uT = { value: 0 }, uR = { value: 1000 }, m = TSL.usable() ? Object.assign(TSL.weatherWall(TSL.clock(uT), TSL.clock(uR)), { gpu: { uT, uR } }) : new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT, uR }, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: 'varying vec3 vP; uniform float uT,uR; void main(){ float a=atan(vP.z,vP.x), h=vP.y*360., s=max(6.,floor(uR*.07)); float w=sin(a*s+sin(h*.035+uT*.7)*1.7+uT*.35)+.6*sin(a*s*2.+h*.06-uT*.8); vec3 c=mix(vec3(.36,.05,.62),vec3(.98,.24,.72),smoothstep(-.8,1.4,w)); c=mix(c,vec3(1.,.72,.95),smoothstep(1.15,1.45,w)); float up=smoothstep(1.,.35,vP.y); gl_FragColor=vec4(c,(.44+.2*smoothstep(-.5,1.2,w))*up); }' });
  const o = mesh(scene, new THREE.CylinderGeometry(1, 1, 1, 160, 1, true).translate(0, 0.5, 0), m, 0, -12, 0, false); o.renderOrder = 5; o.frustumCulled = false; return (h, t) => { o.visible = h.i >= 0; if (m.uniforms) { m.uniforms.uT.value = t; m.uniforms.uR.value = h.r; } else { m.gpu.uT.value = t; m.gpu.uR.value = h.r; TSL.syncClock(m.gpu.uT); TSL.syncClock(m.gpu.uR); } o.position.set(h.x, -12, h.z); o.scale.set(Math.max(0.5, h.r), 360, Math.max(0.5, h.r)); };
}

export function isleSet(s, scene, ses) {
  const I = s.isle, made = {}, live = { ticks: [], hot: [] }; calmLand(ses, '#2f9fc4', '#3aaccd'); ses.land.position.y = 0; ses.land.scale.setScalar(6); ses.land.material.map.repeat.set(90, 90); ses.land.material.roughness = 0.35; scene.fog = new THREE.Fog('#f08a58', 380, 2100);
  hills(s, scene); const trees = woods(s, scene), wares = goods(s, scene, ses), fly = goose(scene), haze = weather(scene); pads({ pads: s.pads.filter((p) => p.sky) }, scene, live);
  const L = I.lava, lava = mesh(scene, new THREE.CircleGeometry(L.r + 3, 40).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ fog: false, map: canvas(256, 256, (g) => { g.fillStyle = '#ff7a14'; g.fillRect(0, 0, 256, 256); for (let i = 0; i < 60; i++) { g.fillStyle = i % 3 ? '#ffd23f' : '#d9320f'; g.beginPath(); g.ellipse((i * 79) % 256, (i * 131) % 256, 8 + (i % 6) * 4, 5 + (i % 4) * 3, i, 0, 7); g.fill(); } }) }), L.x, L.y - 0.4, L.z, false), smoke = many(scene, ball(1), new THREE.MeshLambertMaterial({ color: '#8a5a8f', transparent: true, opacity: 0.5, depthWrite: false }), 18, false);
  // Every place twice: plain blocks for far away, and the real thing, painted when somebody comes near.
  const spots = I.places.map((p, i) => { const far = new THREE.Group(), tone = { house: '#c98a6a', wall: '#a97fa8', container: '#4f9f9a', deck: '#d9a35a', step: '#d9a35a' }, by = {}; for (const b of [...p.local.boxes, ...p.around]) if (b.h > 1.7) (by[tone[b.kind] ?? '#b89ac0'] ??= []).push(b); for (const c in by) { const m = bulk(far, by[c], (made[c] ??= paint(c)), [1, 1]); m.castShadow = false; } if (p.town) { const m = mesh(far, new THREE.PlaneGeometry(p.hx * 2, p.hz * 2).rotateX(-PI / 2), (made.floor ??= paint('#9a86a8')), 0, 0.04, 0); m.castShadow = false; } far.position.set(p.x, p.g, p.z); scene.add(far); return { p, i, far, near: null }; });
  const build = (q) => {
    const g = new THREE.Group(), p = q.p, W = p.local; g.position.set(p.x, p.g, p.z); scene.add(g); if (!p.town) { hut(g, W.boxes, p.id, made); q.near = { g, update() {} }; return; }
    g.position.y += 0.03; const T = { x: 999, dir: 1, warn: false }, mini = { map: p.map, hx: p.hx, hz: p.hz, boxes: W.boxes, zones: W.zones, pads: W.pads, rule: {}, nests: false, bare: true, marks: p.marks, train: T, birds: [], time: 0, rng: makeRng(p.name) }, set = scenery(mini, g, { land: { material: { dispose() {} } }, fx: ses.fx, humans: [], view: [] }); q.near = { g, update: (dt, t) => set.update(dt, t) };
  };
  let wait = 0, plan = 0; const eyesOf = () => ses.humans.map((b) => ses.view?.[ses.watching[b.id] ?? b.id] ?? b), span = () => (ses.humans.length > 2 ? [330, 480, 850] : [430, 760, 1300]);
  return {
    build: () => spots.forEach((q) => { if (!q.near) build(q); }),
    update(dt, t) {
      for (const f of live.ticks) f(t, dt); wares(dt, t); fly(ses.goose ?? s.goose, t); haze(s.haze, t); lava.material.map.offset.set(Math.sin(t * 0.1) * 0.1, t * 0.01); for (let i = 0; i < 18; i++) { const k = (t * 0.05 + i / 18) % 1; put(smoke, i, L.x + Math.sin(i * 2.4) * 14 + k * 60, L.y + 4 + k * 150, L.z + Math.cos(i * 2.4) * 14, (8 + k * 26) * Math.sin(Math.min(1, k * 1.2) * PI)); } smoke.instanceMatrix.needsUpdate = true;
      const eyes = eyesOf(), far = (p) => Math.min(...eyes.map((e) => Math.hypot(e.x - p.x, e.z - p.z))); for (const q of spots) q.d = eyes.length ? far(q.p) : 0;
      // One place at a time, nearest first, while the rules are being read and on the way in; after that only when it is needed.
      if (--wait <= 0) { const next = spots.filter((q) => !q.near).sort((a, b) => a.d - b.d)[0], calm = s.time < 0; if (next && (calm || next.d < 620)) { build(next); wait = calm ? 2 : next.d < 330 ? 1 : 14; } else if (plan < I.places.length && !ses.wire?.guest) { ways(I.places[plan++]); wait = 2; } }
      for (const q of spots) if (q.near && q.d < 260) q.near.update(dt, t);
    },
    /** Each pane has its own neighbourhood: what to draw in full, and where the shadows fall. */
    before(cam, seat) {
      const [a, b, c] = span(), up = clamp((cam.position.y - s.land(cam.position.x, cam.position.z) - 30) / 90, 0, 1), P = cam.position, d = (x, z) => Math.hypot(x - P.x, z - P.z); for (const q of spots) { const n = d(q.p.x, q.p.z), full = !!q.near && n < a; if (q.near) q.near.g.visible = full; q.far.visible = !full && n < c + up * (ses.humans.length > 2 ? 350 : 900); } for (const o of trees) o.m.visible = d(o.x, o.z) < b + up * (ses.humans.length > 2 ? 160 : 420);
      const K = ses.kcam?.now(seat.id), v = K ? ses.kcam.eye(K, K.inside ? K.by : K.on) : ses.view[seat.out ? ses.watching?.[seat.id] ?? seat.id : seat.id], S = ses.sun; S.target.position.set(v.x + Math.sin(v.view) * 22, v.y, v.z + Math.cos(v.view) * 22); S.position.set(S.target.position.x - 40, v.y + 120, S.target.position.z - 52); S.updateMatrixWorld(); S.target.updateMatrixWorld();
    },
  };
}
