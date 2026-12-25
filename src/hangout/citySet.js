// How the city looks. The ground is one big sheet that works out its own streets, so the lines stay sharp at any distance; the buildings share one box that draws its own windows.
import { yule } from '../core/season.js';
import * as THREE from 'three';
import { mesh, paint, put } from '../party/setkit.js';
import { Bricks } from './bricks.js';
import { crowdSet } from './crowdSet.js';
import { troubleSet } from './troubleSet.js';
import { BOUNDS, BOWL, COLS, DECK, DECKS, HALF, KICKS, PITCH, RAMP, ROWS, RUNWAY, WIDE, X0, Z0, block, sideStreet, theCity, upStreet } from './city.js';

const GROUND = { t: '#8d86a6', m: '#a79cb4', o: '#c9b08c', v: '#7dbd68', b: '#f0dca0', h: '#8f8f9c', i: '#a08a84', q: '#e2cdb6', c: '#5fb05c', a: '#94b07c', s: '#8a7fa8', f: '#a8b85a', P: '#ecdcb0', k: '#8fc06a', g: '#7f7a90' }, CODES = Object.keys(GROUND);
const PAVED = new Set(['t', 'm', 'q', 'h', 'i', 'g', 's']);
const BRICK = new Set(['tower', 'shop', 'house', 'ware', 'hangar', 'control', 'cab', 'barn']);

/** Streets, pavements, crossings, the runway and the race track of the Bowl, worked out from where you look. */
function groundPaint() {
  const N = 32, data = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - 16, z = j - 16, k = (j * N + i) * 4, b = block(x, z); data[k] = upStreet(x, z) ? 255 : 0; data[k + 1] = sideStreet(x, z) ? 255 : 0; data[k + 2] = b ? CODES.indexOf(b) + 1 : 0; data[k + 3] = PAVED.has(b) ? 255 : 0; }
  const map = new THREE.DataTexture(data, N, N); map.needsUpdate = true; const inks = [new THREE.Color('#f0dca0'), ...CODES.map((c) => new THREE.Color(GROUND[c]))], m = paint('#ffffff', { roughness: 0.95 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCells: { value: map }, uInks: { value: inks } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = (modelMatrix * vec4(position, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vG; uniform sampler2D uCells; uniform vec3 uInks[${inks.length}];
      vec4 cellAt(vec2 c) { return texture2D(uCells, (c + 16.5) / 32.0); }
      float upTo(float d, float edge) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(edge - w, edge + w, d); }
      float band(float d, float a, float b) { float w = max(fwidth(d), 1e-4), k = min(1.0, (b - a) / w); return smoothstep(a - w, a + w, d) * (1.0 - smoothstep(b - w, b + w, d)) * k; }
      float every(float u, float step_, float on) { float w = fwidth(u), p = abs(mod(u, step_) - step_ * 0.5), fade = clamp(1.0 - w / step_ * 2.0, 0.0, 1.0); return mix(on / step_, 1.0 - smoothstep(on * 0.5 - w, on * 0.5 + w, p), fade); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 g = vG / ${PITCH}.0, line = floor(g + 0.5), cell = floor(g); vec2 d = abs(vG - line * ${PITCH}.0);
        vec4 here = cellAt(cell); float up = cellAt(vec2(line.x, cell.y)).r, side = cellAt(vec2(cell.x, line.y)).g; int code = int(here.b * 255.0 + 0.5); vec3 ink = uInks[clamp(code, 0, ${inks.length - 1})];
        vec2 tile = floor(vG / 6.0); ink *= 0.965 + 0.05 * mod(tile.x + tile.y, 2.0) * clamp(1.0 - fwidth(vG.x) * 0.4, 0.0, 1.0);
        float dx = up > 0.5 ? d.x : 99.0, dz = side > 0.5 ? d.y : 99.0, walk = max(upTo(dx, 11.6), upTo(dz, 11.6)); float slab = max(every(vG.x, 2.4, 0.1), every(vG.y, 2.4, 0.1)); ink = mix(ink, vec3(0.86, 0.80, 0.84) * (1.0 - 0.10 * slab), code == 0 ? 0.0 : walk);
        float a = upTo(dx, ${HALF}.0), b = upTo(dz, ${HALF}.0), road = max(a, b); vec3 tar = vec3(0.205, 0.175, 0.275); float curb = max(band(dx, ${HALF}.0, 7.45), band(dz, ${HALF}.0, 7.45)); ink = mix(ink, vec3(0.98, 0.94, 0.86), curb * (1.0 - road));
        float ox = a * step(8.0, dz), oz = b * step(8.0, dx); float lines = ox * band(dx, 6.35, 6.6) + oz * band(dz, 6.35, 6.6); float dash = ox * step(12.5, dz) * upTo(dx, 0.16) * every(vG.y, 6.0, 3.0) + oz * step(12.5, dx) * upTo(dz, 0.16) * every(vG.x, 6.0, 3.0);
        float zebra = ox * band(dz, 8.4, 11.6) * every(vG.x, 1.5, 0.75) * step(dz, 20.0) + oz * band(dx, 8.4, 11.6) * every(vG.y, 1.5, 0.75) * step(dx, 20.0);
        ink = mix(ink, tar, road); ink = mix(ink, vec3(1.0, 0.95, 0.86), clamp(lines + zebra, 0.0, 1.0) * 0.92); ink = mix(ink, vec3(1.0, 0.76, 0.12), clamp(dash, 0.0, 1.0));
        vec2 rw = vec2(abs(vG.x - ${((RUNWAY.x0 + RUNWAY.x1) / 2).toFixed(1)}), abs(vG.y - ${RUNWAY.z.toFixed(1)})); float strip = upTo(rw.x, ${((RUNWAY.x1 - RUNWAY.x0) / 2).toFixed(1)}) * upTo(rw.y, ${RUNWAY.w}.0); ink = mix(ink, vec3(0.24, 0.22, 0.31), strip); ink = mix(ink, vec3(1.0), strip * max(band(rw.y, 10.0, 10.4), max(upTo(rw.y, 0.35) * every(vG.x, 16.0, 9.0), band(rw.x, 158.0, 170.0) * every(vG.y, 2.6, 1.3))));
        vec2 bv = vG - vec2(${BOWL.x}.0, ${BOWL.z.toFixed(1)}); float r = length(bv), ways = r > 40.0 && r < 76.0 ? upTo(min(abs(bv.x), abs(bv.y)), 6.0) : 0.0, oval = band(r, ${BOWL.a}.0, ${BOWL.b}.0); ink = mix(ink, vec3(0.72, 0.36, 0.24), max(oval, ways * step(${BOWL.b}.0, r))); ink = mix(ink, vec3(1.0), max(band(r, 32.2, 32.7), band(r, 45.3, 45.8)) * 0.9 + oval * band(abs(r - 39.0), 0.0, 0.2) * every(atan(bv.x, bv.y) * 39.0, 5.0, 2.4) * 0.8);
        diffuseColor.rgb = ink; }`);
  };
  m.customProgramCacheKey = () => 'city-ground'; return m;
}
/** Walls with windows: some lit, some dark, a door band at street level. The windows melt into one even tone far away instead of flickering. */
function wallPaint() {
  const m = paint('#ffffff', { roughness: 0.7 }); m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSize; attribute vec2 aKind; varying vec3 vB; varying vec3 vNo; varying vec3 vS; varying vec2 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position * aSize; vNo = normal; vS = aSize; vK = aKind;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; varying vec3 vNo; varying vec3 vS; varying vec2 vK; float hsh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float lit = 0.0; vec3 lamp = vec3(0.0);')
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (abs(vNo.y) < 0.5) { bool x = abs(vNo.x) > 0.5; float u = x ? vB.z : vB.x, wide = x ? vS.z : vS.x, y = vB.y + vS.y * 0.5; vec2 gap = vK.x > 1.5 ? vec2(4.2, 4.4) : vK.x > 0.5 ? vec2(3.0, 3.4) : vec2(3.2, 3.6); gap.x = wide / max(1.0, floor(wide / gap.x)); vec2 q = vec2(u + wide * 0.5, y - 0.4) / gap, id = floor(q), f = fract(q), w = fwidth(q);
        vec2 hole = vK.x > 0.5 ? vec2(0.27, 0.26) : vec2(0.14, 0.2); vec2 e = smoothstep(hole - w, hole + w, f) * (1.0 - smoothstep(1.0 - hole - w, 1.0 - hole + w, f)); float pane = e.x * e.y, near_ = clamp(1.4 - max(w.x, w.y) * 2.2, 0.0, 1.0); float area = (1.0 - 2.0 * hole.x) * (1.0 - 2.0 * hole.y); pane = mix(area * 0.8, pane, near_) * step(y, vS.y - 0.5) * step(0.0, y - 0.4);
        float h = hsh(id + vK.y * 7.0 + (x ? 31.0 : 0.0) + sign(vNo.x + vNo.z) * 13.0), on = mix(0.42, step(0.58, h), near_); vec3 glass = mix(vec3(0.13, 0.12, 0.30), diffuseColor.rgb * 0.45, 0.35); lamp = mix(vec3(1.0, 0.80, 0.42), vec3(0.55, 0.92, 1.0), step(0.88, h) * near_); lit = pane * on; diffuseColor.rgb = mix(diffuseColor.rgb * (0.94 + 0.06 * step(0.5, f.y)), glass, pane); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lamp * lit * 0.62;');
  };
  m.customProgramCacheKey = () => 'city-walls'; return m;
}
function buildings(scene, list) {
  const mat = wallPaint(), S = 240, bins = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color(); for (const o of list) { const k = `${Math.floor(o.x / S)}/${Math.floor(o.z / S)}`; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(o); }
  for (const L of bins.values()) {
    const g = new THREE.BoxGeometry(1, 1, 1), size = new Float32Array(L.length * 3), kind = new Float32Array(L.length * 2), m = new THREE.InstancedMesh(g, mat, L.length); L.forEach((o, i) => { const h = o.h - o.from, w = o.hx * 2, d = o.hz * 2; m.setMatrixAt(i, M.compose(P.set(o.x, o.from + h / 2, o.z), Q, V.set(w, h, d))); m.setColorAt(i, C.set(o.c)); size.set([w, h, d], i * 3); kind.set([o.kind === 'house' ? 1 : ['ware', 'hangar', 'barn'].includes(o.kind) ? 2 : 0, (o.seed ?? 0) % 97], i * 2); });
    g.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 3)); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(kind, 2)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m);
  }
}
/** A slope: low at the back, high at the front, one metre each way. */
const slope = () => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5 && p.getZ(i) < 0) p.setY(i, 0.01); g.computeVertexNormals(); return g; };

export function buildCity(S) {
  const scene = S.scene, C = theCity(), B = new Bricks(scene, { size: 180 }), cx = (BOUNDS.x0 + BOUNDS.x1) / 2, cz = (BOUNDS.z0 + BOUNDS.z1) / 2, w = BOUNDS.x1 - BOUNDS.x0, d = BOUNDS.z1 - BOUNDS.z0;
  S.land.position.set(cx, -0.9, cz); S.land.scale.setScalar(2.6); S.land.material.dispose(); S.land.material = paint('#2f9fc4', { roughness: 0.35 });
  const g = mesh(scene, new THREE.PlaneGeometry(w + 8, d + 8).rotateX(-Math.PI / 2), groundPaint(), cx, 0, cz); g.castShadow = false; for (const [x, z, a, b] of [[cx, BOUNDS.z0 - 4, w + 8, 1], [cx, BOUNDS.z1 + 4, w + 8, 1], [BOUNDS.x1 + 4, cz, 1, d + 8]]) B.put('box', '#e8d8f0', x, -0.2, z, a, 1.6, b); B.put('box', '#ffffff', BOUNDS.x0 - 8, -0.35, cz, 14, 0.8, d + 8, {});
  buildings(scene, C.solids.filter((o) => BRICK.has(o.kind)));
  for (const o of C.solids) { if (o.hide || BRICK.has(o.kind)) continue; const h = o.h - o.from; if (o.hz) B.put('box', o.c ?? '#c98a4a', o.x, o.from + h / 2, o.z, o.hx * 2, h, o.hz * 2); else B.put('tube', o.c ?? '#c8c0d0', o.x, o.from + h / 2, o.z, o.hx, h, o.hx); if (o.kind === 'box' && h > 2.5) for (const k of [-1, 0, 1]) B.put('box', '#2a0d3f', o.x, o.from + h / 2, o.z + k * o.hz * 0.66, o.hx * 2 + 0.06, h * 0.86, 0.12); if (o.kind === 'crateb') for (const y of [0.13, h - 0.13]) B.put('box', '#7a4a2e', o.x, o.from + y, o.z, o.hx * 2 + 0.1, 0.24, o.hz * 2 + 0.1); if (o.kind === 'step') B.put('box', '#ffc61a', o.x, o.h - 0.05, o.z, o.hx * 2 + 0.1, 0.12, o.hz * 2 + 0.1); }
  for (const [shape, c, ...a] of C.deco) B.put(shape, c, ...a);
  for (const [x, z, s, k] of C.trees) { if (k === 3) { B.put('tube', '#a87a4a', x, 3.2 * s, z, 0.28, 6.4 * s, 0.28, { rz: 0.07 }); for (let j = 0; j < 6; j++) B.put('ball', j % 2 ? '#2fae5a' : '#1f8a4a', x + Math.sin(j * 1.05) * 1.6, 6.5 * s, z + Math.cos(j * 1.05) * 1.6, 0.5, 0.16, 1.8, { ry: j * 1.05, rx: 0.35 }); } else { const L = [['#3f9a4a', '#5cb85a'], ['#ff8fb8', '#ffb0cc'], ['#2f8a7a', '#4fb0a0']][k]; B.put('tube', '#7a4a2e', x, 1.5 * s, z, 0.3, 3 * s, 0.3); B.put('ball', L[0], x, 4 * s, z, 2 * s, 1.8 * s, 2 * s).put('ball', L[1], x + 0.9 * s, 4.9 * s, z + 0.4, 1.3 * s, 1.2 * s, 1.3 * s); } }
  if (yule()) {   /* snow on the roofs, colored lights in every tree and along the fronts of the houses */
    const HUE = ['#ff3a4a', '#ffd34d', '#3fd07a', '#3fb8ff']; for (const [x, z, s, k] of C.trees) { const y = (k === 3 ? 6.6 : 5) * s, r = (k === 3 ? 1.5 : 1.8) * s; if (k !== 3) B.put('dome', '#f6faff', x, y - 0.1, z, r * 0.95, r * 0.62, r * 0.95); for (let j = 0; j < 9; j++) B.put('gem', HUE[j % 4], x + Math.sin(j * 2.4) * r * 1.12, y - 0.5 - (j / 9) * 2.2 * s, z + Math.cos(j * 2.4) * r * 1.12, 0.17, 0.24, 0.17, { glow: 1.25 }); }
    C.solids.forEach((o, n) => { if (!BRICK.has(o.kind) || o.hide || !o.hz || o.hx < 2) return; const m = 0.35; B.put('box', '#eef5ff', o.x, o.h + 0.06, o.z, (o.hx - m) * 2, 0.12, (o.hz - m) * 2); if (o.from > 1 || o.h < 5) return; const y = 4.4; for (const s of [-1, 1]) { const k = Math.min(14, Math.floor(o.hx)); for (let j = 0; j < k; j++) B.put('gem', HUE[(j + n) % 4], o.x + ((j + 0.5) / k - 0.5) * o.hx * 2, y - 0.25 * (j % 2), o.z + s * (o.hz + 0.12), 0.15, 0.22, 0.15, { glow: 1.25 }); } });
  }
  // the raised highways
  for (const D of DECKS) {
    const box = (c, u, y, v, lu, h, lv, o = {}) => (D.x ? B.put('box', c, u, y, D.at + v, lu, h, lv, o.r ? { rz: o.r, glow: o.glow } : o) : B.put('box', c, D.at + v, y, u, lv, h, lu, o.r ? { rx: -o.r, glow: o.glow } : o)), a = D.a + RAMP, b = D.b - RAMP, W = WIDE * 2 + 0.6, tilt = Math.atan(DECK / RAMP), L = hyp(RAMP, DECK);
    const N = Math.ceil((b - a) / 40); for (let i = 0; i < N; i++) { const l = (b - a) / N, u = a + (i + 0.5) * l; box('#4a4062', u, DECK - 0.42, 0, l + 0.02, 0.8, W); for (const v of [-1, 1]) { const mid = DECKS.find((o) => o !== D), hit = Math.abs(u - mid.at) < l / 2 + WIDE, parts = hit ? [[u - l / 2, mid.at - WIDE], [mid.at + WIDE, u + l / 2]] : [[u - l / 2, u + l / 2]]; for (const [p, q] of parts) if (q - p > 0.5) { box('#ff8fb8', (p + q) / 2, DECK + 0.35, v * (WIDE + 0.3), q - p, 0.9, 0.35); box('#ffe9a0', (p + q) / 2, DECK + 0.86, v * (WIDE + 0.3), q - p, 0.12, 0.45, { glow: 1.1 }); } } for (let j = 0; j < l / 8; j++) box('#ffc61a', u - l / 2 + j * 8 + 3, DECK + 0.02, 0, 4, 0.05, 0.32); }
    for (const [end, sgn] of [[D.a, 1], [D.b, -1]]) { const u = end + (sgn * RAMP) / 2, r = tilt * sgn; box('#4a4062', u, DECK / 2 - 0.4, 0, L, 0.8, W, { r }); for (const v of [-1, 1]) box('#ff8fb8', u, DECK / 2 + 0.3, v * (WIDE + 0.3), L, 0.9, 0.35, { r }); for (let j = 1; j < 6; j++) box('#ffc61a', end + sgn * j * 9, j * 9 * (DECK / RAMP) + 0.03, 0, 4, 0.05, 0.32, { r }); }
  }
  B.done();
  const kick = new THREE.InstancedMesh(slope(), paint('#ff7a14', { roughness: 0.5 }), KICKS.length), arrow = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), new THREE.MeshBasicMaterial({ color: '#ffe14d' }), KICKS.length * 6); KICKS.forEach((K, i) => { const a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][K.d], t = Math.atan(K.h / K.l); put(kick, i, K.x, 0, K.z, K.w * 2, K.h, K.l, 0, a, 0); for (let j = 0; j < 6; j++) { const u = -K.l / 2 + (Math.floor(j / 2) + 0.75) * (K.l / 3.4), s = (j % 2 ? 1 : -1) * K.w * 0.36; const E = new THREE.Euler(-t, a, 0, 'YXZ'), o = new THREE.Vector3(s, ((u + K.l / 2) / K.l) * K.h + 0.05, u).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); const q = new THREE.Quaternion().setFromEuler(E).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), j % 2 ? -0.7 : 0.7)); arrow.setMatrixAt(j + i * 6, new THREE.Matrix4().compose(o.add(new THREE.Vector3(K.x, 0, K.z)), q, new THREE.Vector3(0.42, 1, K.w * 0.95))); } }); kick.castShadow = kick.receiveShadow = true; kick.frustumCulled = arrow.frustumCulled = false; scene.add(kick, arrow);
  // the windmill in Hay Corner, and gulls over the docks
  const sails = new THREE.Group(); sails.position.set(420, 17, -909); for (let i = 0; i < 4; i++) { const s = mesh(sails, new THREE.BoxGeometry(1.6, 9, 0.2).translate(0, 5, 0), paint('#fff3d1')); s.rotation.z = i * 1.5708; } scene.add(sails);
  const crowd = crowdSet(S); S.crowd = crowd; let bad = null; S.trouble = (m) => bad?.mark(m); return { update(t, dt) { bad ??= troubleSet(S); sails.rotation.z = t * 0.5; crowd.update(t, dt, S.view); bad.update(t, dt); } };
}
const hyp = Math.hypot; void DECK; void COLS; void ROWS; void X0; void Z0;
