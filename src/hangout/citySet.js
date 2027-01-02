// How the streets of the ten open worlds look, and the city at the Edge with everything only it has. The ground is one big sheet that works out its own streets, so the lines stay sharp at any distance; the buildings share one box that draws its own windows.
import { spook, yule } from '../core/season.js';
import * as THREE from 'three';
import { mesh, paint, put } from '../party/setkit.js';
import { Bricks } from './bricks.js';
import { crowdSet } from './crowdSet.js';
import { troubleSet } from './troubleSet.js';
import { VENUES } from './venues.js';
import * as TSL from '../render/tsl/index.js';
import { BOUNDS, BOWL, COLS, DECK, DECKS, HALF, KICKS, PITCH, RAMP, ROWS, RUNWAY, WIDE, WORLD, X0, Z0, HILL, block, hillAt, sideBridge, sideStreet, theCity, upBridge, upStreet, PAVED } from './city.js';
import { EDGE } from './cityGrid.js';
import { WORLDS } from './worlds.js';

const GROUND = { t: '#8d86a6', m: '#a79cb4', o: '#c9b08c', v: '#7dbd68', b: '#f0dca0', h: '#8f8f9c', i: '#a08a84', q: '#e2cdb6', c: '#5fb05c', a: '#94b07c', s: '#8a7fa8', f: '#a8b85a', P: '#ecdcb0', k: '#8fc06a', g: '#7f7a90', e: '#f0d8d4', x: '#f8e8c0', y: '#f6e6bc', w: '#6f7a3c', n: '#a89a58', r: '#d0a884', l: '#c4b4a4', p: '#6f8a4a', M: '#7fa05a', A: '#cfc0d8', B: '#d8c4d0', C: '#c8c4dc', D: '#d4c8c8', G: '#d6c8dc', '~': '#2f9fc4', z: '#b0c890', u: '#8fc878', J: '#a09cae', H: '#ffffff' }, CODES = Object.keys(GROUND);
const LAND = CODES.indexOf('w') + 1, BAY = CODES.indexOf('~') + 1, BARE = CODES.indexOf('x') + 1, CLOCK = { value: 0 }, v3 = (c) => `vec3(${c.r.toFixed(3)}, ${c.g.toFixed(3)}, ${c.b.toFixed(3)})`;
/** What the ground is painted with: the colors of every kind of block, drawn towards the ground of the world they are in, and its pavement and tar. */
function inksOf() { const I = WORLDS[WORLD]?.ink, to = new THREE.Color(I?.ground ?? '#f0dca0'), mix = (c, k) => (I ? c.lerp(to, k) : c); return { inks: [to, ...CODES.map((c) => mix(new THREE.Color(GROUND[c]), I?.mix * (c === '~' || PAVED.has(c) ? 0.6 : 1)))], walk: mix(new THREE.Color(0.86, 0.80, 0.84), I?.mix * 0.5), tar: mix(new THREE.Color(0.205, 0.175, 0.275), I?.mix * 0.16) }; }
const BRICK = new Set(['hotel', 'tower', 'shop', 'house', 'ware', 'hangar', 'control', 'cab', 'barn']);

/** Streets, pavements, crossings, the runway and the race track of the Bowl, worked out from where you look. */
function groundPaint() {
  const world = WORLD, N = 64, data = new Uint8Array(N * N * 4); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = i - 32, z = j - 32, k = (j * N + i) * 4, b = block(x, z); data[k] = upStreet(x, z) ? (upBridge(x, z) ? 160 : 255) : 0; data[k + 1] = sideStreet(x, z) ? (sideBridge(x, z) ? 160 : 255) : 0; data[k + 2] = b ? CODES.indexOf(b) + 1 : 0; data[k + 3] = PAVED.has(b) ? 255 : 0; }
  const map = new THREE.DataTexture(data, N, N); map.needsUpdate = true; const { inks, walk, tar } = inksOf(), edge = WORLD === EDGE, m = paint('#ffffff', { roughness: 0.95 });
  if (TSL.usable()) { TSL.cityMaps(map, inks, walk, tar, edge); return TSL.cityGround(); }   // the node twin reads the same picture and the same inks
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uCells: { value: map }, uInks: { value: inks }, uClock: CLOCK }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vG;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvG = (modelMatrix * vec4(position, 1.0)).xz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec2 vG; uniform float uClock; float wet = 0.0; uniform sampler2D uCells; uniform vec3 uInks[${inks.length}];
      vec4 cellAt(vec2 c) { return texture2D(uCells, (c + 32.5) / 64.0); }
      float upTo(float d, float edge) { float w = max(fwidth(d), 1e-4); return 1.0 - smoothstep(edge - w, edge + w, d); }
      float band(float d, float a, float b) { float w = max(fwidth(d), 1e-4), k = min(1.0, (b - a) / w); return smoothstep(a - w, a + w, d) * (1.0 - smoothstep(b - w, b + w, d)) * k; }
      float every(float u, float step_, float on) { float w = fwidth(u), p = abs(mod(u, step_) - step_ * 0.5), fade = clamp(1.0 - w / step_ * 2.0, 0.0, 1.0); return mix(on / step_, 1.0 - smoothstep(on * 0.5 - w, on * 0.5 + w, p), fade); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 g = vG / ${PITCH}.0, line = floor(g + 0.5), cell = floor(g); vec2 d = abs(vG - line * ${PITCH}.0);
        vec4 here = cellAt(cell); float up = cellAt(vec2(line.x, cell.y)).r, side = cellAt(vec2(cell.x, line.y)).g; int code = int(here.b * 255.0 + 0.5); vec3 ink = uInks[clamp(code, 0, ${inks.length - 1})];
        ${edge ? `if (code == 0 && (vG.y < -930.0 || vG.x > 500.0)) code = ${BAY};` : ''}
        if (code == ${BAY} || code == ${LAND}) { float far = 99.0; if (code == ${BAY}) { for (int i = -1; i < 2; i++) for (int j = -1; j < 2; j++) { vec2 q = cell + vec2(float(i), float(j)); int c = int(cellAt(q).b * 255.0 + 0.5); if (c == 0 || c == ${BAY} || c == ${LAND}) continue; vec2 a = q * ${PITCH}.0, e = max(max(a - vG, vG - a - ${PITCH}.0), 0.0); far = min(far, length(e)); } far -= 17.0 + 4.0 * sin(vG.x * 0.07 + vG.y * 0.031) + 3.5 * sin(vG.y * 0.083 - vG.x * 0.02); } else far = (sin(vG.x * 0.09 + 2.0 * sin(vG.y * 0.05)) + sin(vG.y * 0.11 + 1.5 * sin(vG.x * 0.04)) + 0.35) * 5.0;
          float w = max(fwidth(far), 0.03); wet = smoothstep(-w, w, far); float near_ = clamp(1.3 - length(fwidth(vG)) * 0.5, 0.0, 1.0), lap = far + 0.7 * sin(uClock * 0.9 + vG.x * 0.05) , r1 = sin(vG.x * 0.35 + vG.y * 0.12 + uClock * 0.8 + 1.6 * sin(vG.y * 0.21 - uClock * 0.5)), r2 = sin(vG.y * 0.41 - vG.x * 0.17 - uClock * 0.7 + 1.4 * sin(vG.x * 0.19 + uClock * 0.4)), glint = smoothstep(1.35, 1.75, r1 + r2) * near_;
          vec3 sea = code == ${BAY} ? mix(vec3(0.22, 0.74, 0.74), vec3(0.05, 0.36, 0.62), smoothstep(0.0, 24.0, far)) : vec3(0.05, 0.10, 0.07), sand = code == ${BAY} ? vec3(0.94, 0.86, 0.66) : mix(ink, vec3(0.34, 0.30, 0.15), smoothstep(-2.5, 0.0, far)); sea += glint * (code == ${BAY} ? vec3(0.34, 0.36, 0.34) : vec3(0.10, 0.13, 0.07));
          if (code == ${BAY}) { sand *= 1.0 - 0.16 * smoothstep(-2.4, -0.4, far); sea = mix(sea, vec3(0.94, 1.0, 1.0), (1.0 - smoothstep(0.25, 1.1, abs(lap - 0.6))) * 0.85 * near_); } ink = mix(sand, sea, wet); if (code == ${LAND}) wet *= 0.3; }
        vec2 tile = floor(vG / 6.0); ink *= 0.965 + 0.05 * mod(tile.x + tile.y, 2.0) * clamp(1.0 - fwidth(vG.x) * 0.4, 0.0, 1.0);
        float dx = up > 0.5 ? d.x : 99.0, dz = side > 0.5 ? d.y : 99.0, walk = max(upTo(dx, up < 0.8 ? 8.2 : 11.6), upTo(dz, side < 0.8 ? 8.2 : 11.6)); wet *= 1.0 - walk; float slab = max(every(vG.x, 2.4, 0.1), every(vG.y, 2.4, 0.1)); ink = mix(ink, ${v3(walk)} * (1.0 - 0.10 * slab), code == 0 ? 0.0 : walk);
        float a = upTo(dx, ${HALF}.0), b = upTo(dz, ${HALF}.0), road = max(a, b); vec3 tar = ${v3(tar)}; float curb = max(band(dx, ${HALF}.0, 7.45), band(dz, ${HALF}.0, 7.45)); ink = mix(ink, vec3(0.98, 0.94, 0.86), curb * (1.0 - road));
        float ox = a * step(8.0, dz), oz = b * step(8.0, dx); float lines = ox * band(dx, 6.35, 6.6) + oz * band(dz, 6.35, 6.6); float dash = ox * step(12.5, dz) * upTo(dx, 0.16) * every(vG.y, 6.0, 3.0) + oz * step(12.5, dx) * upTo(dz, 0.16) * every(vG.x, 6.0, 3.0);
        float zebra = ox * band(dz, 8.4, 11.6) * every(vG.x, 1.5, 0.75) * step(dz, 20.0) + oz * band(dx, 8.4, 11.6) * every(vG.y, 1.5, 0.75) * step(dx, 20.0);
        ink = mix(ink, tar, road); ink = mix(ink, vec3(1.0, 0.95, 0.86), clamp(lines + zebra, 0.0, 1.0) * 0.92); ink = mix(ink, vec3(1.0, 0.76, 0.12), clamp(dash, 0.0, 1.0));
        vec2 rw = vec2(abs(vG.x - ${((RUNWAY.x0 + RUNWAY.x1) / 2).toFixed(1)}), abs(vG.y - ${RUNWAY.z.toFixed(1)})); float strip = upTo(rw.x, ${((RUNWAY.x1 - RUNWAY.x0) / 2).toFixed(1)}) * upTo(rw.y, ${RUNWAY.w}.0); ink = mix(ink, vec3(0.24, 0.22, 0.31), strip); ink = mix(ink, vec3(1.0), strip * max(band(rw.y, 10.0, 10.4), max(upTo(rw.y, 0.35) * every(vG.x, 16.0, 9.0), band(rw.x, 158.0, 170.0) * every(vG.y, 2.6, 1.3))));
        vec2 bv = vG - vec2(${BOWL.x}.0, ${BOWL.z.toFixed(1)}); float r = length(bv), ways = r > 40.0 && r < 76.0 ? upTo(min(abs(bv.x), abs(bv.y)), 6.0) : 0.0, oval = band(r, ${BOWL.a}.0, ${BOWL.b}.0); ink = mix(ink, vec3(0.72, 0.36, 0.24), max(oval, ways * step(${BOWL.b}.0, r))); ink = mix(ink, vec3(1.0), max(band(r, 32.2, 32.7), band(r, 45.3, 45.8)) * 0.9 + oval * band(abs(r - 39.0), 0.0, 0.2) * every(atan(bv.x, bv.y) * 39.0, 5.0, 2.4) * 0.8);
        diffuseColor.rgb = ink; }`).replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.28, wet);');
  };
  m.addEventListener('dispose', () => map.dispose()); m.customProgramCacheKey = () => `city-ground-4/${world}`; return m;
}
/** Walls with windows: some lit, some dark, a door band at street level. The windows melt into one even tone far away instead of flickering. */
function wallPaint() {
  if (TSL.usable()) return TSL.cityWall();
  const m = paint('#ffffff', { roughness: 0.7 }); m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aSize; attribute vec2 aKind; varying vec3 vB; varying vec3 vNo; varying vec3 vS; varying vec2 vK;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvB = position * aSize; vNo = normal; vS = aSize; vK = aKind;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vB; varying vec3 vNo; varying vec3 vS; varying vec2 vK; float hsh(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); } float lit = 0.0; vec3 lamp = vec3(0.0);')
      .replace('#include <color_fragment>', `#include <color_fragment>
      { bool x = abs(vNo.x) > 0.5; float u = x ? vB.z : vB.x, wide = x ? vS.z : vS.x, y = vB.y + vS.y * 0.5; vec2 gap = vK.x > 1.5 ? vec2(4.2, 4.4) : vK.x > 0.5 ? vec2(3.0, 3.4) : vec2(3.2, 3.6); gap.x = wide / max(1.0, floor(wide / gap.x + 0.01)); vec2 q = vec2(u + wide * 0.5, y - 0.4) / gap, id = floor(q), f = fract(q), w = fwidth(q);
        if (abs(vNo.y) < 0.5) { vec2 hole = vK.x > 0.5 ? vec2(0.27, 0.26) : vec2(0.14, 0.2); vec2 e = smoothstep(hole - w, hole + w, f) * (1.0 - smoothstep(1.0 - hole - w, 1.0 - hole + w, f)); float pane = e.x * e.y, near_ = clamp(1.4 - max(w.x, w.y) * 2.2, 0.0, 1.0); float area = (1.0 - 2.0 * hole.x) * (1.0 - 2.0 * hole.y); pane = mix(area * 0.8, pane, near_) * step(y, vS.y - 0.5) * step(0.0, y - 0.4);
          float h = hsh(id + floor(vK.y + 0.5) * 7.0 + (x ? 31.0 : 0.0) + sign(vNo.x + vNo.z) * 13.0), on = mix(0.42, step(0.58, h), near_); vec3 glass = mix(vec3(0.13, 0.12, 0.30), diffuseColor.rgb * 0.45, 0.35); lamp = mix(vec3(1.0, 0.80, 0.42), vec3(0.55, 0.92, 1.0), step(0.88, h) * near_); lit = pane * on; diffuseColor.rgb = mix(diffuseColor.rgb * (0.94 + 0.06 * step(0.5, f.y)), glass, pane); } }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += lamp * lit * 0.62;');
  };
  m.customProgramCacheKey = () => 'city-walls'; return m;
}
function buildings(scene, list) {
  const mat = wallPaint(), S = 240, bins = new Map(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color(); for (const o of list) { const k = `${Math.floor(o.x / S)}/${Math.floor(o.z / S)}`; if (!bins.has(k)) bins.set(k, []); bins.get(k).push(o); }
  for (const L of bins.values()) {
    const g = new THREE.BoxGeometry(1, 1, 1), size = new Float32Array(L.length * 3), kind = new Float32Array(L.length * 2), m = new THREE.InstancedMesh(g, mat, L.length); L.forEach((o, i) => { const h = o.h - o.from, w = o.hx * 2, d = o.hz * 2; m.setMatrixAt(i, M.compose(P.set(o.x, o.from + h / 2, o.z), Q, V.set(w, h, d))); m.setColorAt(i, C.set(o.c)); size.set([w, h, d], i * 3); kind.set([o.kind === 'house' ? 1 : ['ware', 'hangar', 'barn'].includes(o.kind) ? 2 : 0, Math.floor((o.seed ?? 0) % 97)], i * 2); });
    g.setAttribute('aSize', new THREE.InstancedBufferAttribute(size, 3)); g.setAttribute('aKind', new THREE.InstancedBufferAttribute(kind, 2)); m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); scene.add(m);
  }
}
/** A slope: low at the back, high at the front, one metre each way. */
const slope = () => { const g = new THREE.BoxGeometry(1, 1, 1).translate(0, 0.5, 0), p = g.attributes.position; for (let i = 0; i < p.count; i++) if (p.getY(i) > 0.5 && p.getZ(i) < 0) p.setY(i, 0.01); g.computeVertexNormals(); return g; };

/** Mount Flockmore: grass at the foot, rock above, snow on top, with a trail winding up and a stream coming down. */
function mountain(scene) {
  const W = HILL.x1 - HILL.x0, n = 112, g = new THREE.PlaneGeometry(W, W, n, n).rotateX(-Math.PI / 2), P = g.attributes.position, X = (HILL.x0 + HILL.x1) / 2, m = paint('#ffffff', { roughness: 0.95 }); for (let i = 0; i < P.count; i++) P.setY(i, hillAt(P.getX(i) + X, P.getZ(i)) - 0.02); g.computeVertexNormals();
  if (TSL.usable()) { const o = mesh(scene, g, TSL.cityMountain(), X, 0, 0); o.receiveShadow = true; o.castShadow = false; return; }
  m.onBeforeCompile = (s) => { s.uniforms.uClock = CLOCK; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvW = (modelMatrix * vec4(position, 1.0)).xyz; vUp = normal.y;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vW; varying float vUp; uniform float uClock;').replace('#include <color_fragment>', `#include <color_fragment>
      { if (vW.y < 0.0) discard; float n = sin(vW.x * 0.23 + 2.0 * sin(vW.z * 0.13)) * sin(vW.z * 0.19 + 1.7 * sin(vW.x * 0.11)), y = vW.y + n * 3.0; vec3 c = mix(vec3(0.42, 0.56, 0.28), vec3(0.34, 0.47, 0.25), smoothstep(-0.2, 0.3, n)); vec3 rock = mix(vec3(0.60, 0.50, 0.46), vec3(0.70, 0.60, 0.55), 0.5 + 0.5 * sin(vW.y * 1.1 + n * 2.0)); c = mix(c, rock, max(smoothstep(0.90, 0.80, vUp), smoothstep(30.0, 36.0, y))); c = mix(c, vec3(0.95, 0.96, 1.0), smoothstep(47.0, 50.0, y) * smoothstep(0.68, 0.8, vUp));
        vec2 q = vW.xz - vec2(1030.0, 24.0); float r = length(q), a = atan(q.x, q.y), w = 0.05 * r * 1.0, turn = abs(fract((a / 6.2832) + r / 23.0) - 0.5) * 23.0, path = (1.0 - smoothstep(1.5, 2.0, turn)) * step(vW.y, 58.0) * step(0.4, vW.y); c = mix(c, vec3(0.80, 0.66, 0.44), path * 0.9);
        float sx = abs(vW.x - 1046.0 - 9.0 * sin(vW.z * 0.07) + 0.12 * vW.z), water = (1.0 - smoothstep(1.9, 2.5, sx)) * step(vW.z, 4.0); float foam = smoothstep(0.55, 0.95, sin(vW.y * 2.2 + uClock * 5.0 + vW.x)) * smoothstep(0.96, 0.85, vUp); c = mix(c, mix(vec3(0.20, 0.60, 0.78), vec3(0.95), foam), water); diffuseColor.rgb = c; void(w); }`.replace(' void(w);', '')); }; m.customProgramCacheKey = () => 'flockmore'; const o = mesh(scene, g, m, X, 0, 0); o.receiveShadow = true; o.castShadow = false;
}
/** The name of every place to play on its arch, to be read from both sides. All of them share one picture. */
function signs(scene, compact) {
  const n = VENUES.length, c = document.createElement('canvas'), R = 128, scale = compact ? 0.5 : 1, height = Math.ceil(n / 2) * R; c.width = 2048 * scale; c.height = height * scale; const g = c.getContext('2d'); if (compact) g.scale(scale, scale); g.textAlign = 'center'; g.textBaseline = 'middle'; const pos = [], uv = [], idx = [];
  VENUES.forEach((V, i) => { const u = i % 2, v = i >> 1, t = V.name; g.font = '800 80px "Arial Rounded MT Bold", ui-rounded, sans-serif'; const w = g.measureText(t).width; if (w > 960) g.font = `800 ${Math.floor((80 * 960) / w)}px "Arial Rounded MT Bold", ui-rounded, sans-serif`; g.fillStyle = V.ink; g.fillText(t, u * 1024 + 512, v * R + R / 2 + 4); const [x, z] = V.door, y = 6.5, a = u / 2, b = a + 0.5, p = 1 - v * R / height, q = 1 - (v + 1) * R / height; for (const s of [-1, 1]) { const k = pos.length / 3, f = z + 2.4 + s * 0.28; pos.push(x - s * 6.6, y - 0.85, f, x + s * 6.6, y - 0.85, f, x + s * 6.6, y + 0.85, f, x - s * 6.6, y + 0.85, f); uv.push(a, q, b, q, b, p, a, p); idx.push(k, k + 1, k + 2, k, k + 2, k + 3); } });
  const G = new THREE.BufferGeometry(), map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 16; G.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); G.setIndex(idx); const m = new THREE.Mesh(G, new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false })); m.frustumCulled = false; scene.add(m); return m;
}
/** What both draw alike: the solids of theCity(), its small things and its trees. leaf: the two colors of every kind of tree with a round crown. */
function furnish(B, C, leaf) {
  for (const o of C.solids) { if (o.hide || BRICK.has(o.kind)) continue; const h = o.h - o.from; if (o.hz) B.put('box', o.c ?? '#c98a4a', o.x, o.from + h / 2, o.z, o.hx * 2, h, o.hz * 2); else B.put('tube', o.c ?? '#c8c0d0', o.x, o.from + h / 2, o.z, o.hx, h, o.hx, { wall: o.hx > 0.6 }); if (o.kind === 'box' && h > 2.5) for (const k of [-1, 0, 1]) B.put('box', '#2a0d3f', o.x, o.from + h / 2, o.z + k * o.hz * 0.66, o.hx * 2 + 0.06, h * 0.86, 0.12); if (o.kind === 'crateb') for (const y of [0.13, h - 0.13]) B.put('box', '#7a4a2e', o.x, o.from + y, o.z, o.hx * 2 + 0.1, 0.24, o.hz * 2 + 0.1); if (o.kind === 'step') B.put('box', '#ffc61a', o.x, o.h - 0.05, o.z, o.hx * 2 + 0.1, 0.12, o.hz * 2 + 0.1); }
  for (const [shape, c, ...a] of C.deco) B.put(shape, c, ...a);
  for (const [x, z, s, k, y0 = 0] of C.trees) { if (k === 4) { B.put('tube', '#6a4a34', x, y0 + 0.9 * s, z, 0.3 * s, 2.4 * s, 0.3 * s); for (let j = 0; j < 3; j++) B.put('cone', ['#2f5a3a', '#3a6e44', '#4a8250'][j], x, y0 + (2.8 + j * 1.9) * s, z, (2.1 - j * 0.52) * s, 2.9 * s, (2.1 - j * 0.52) * s, { ry: j }); }
    else if (k === 5) { B.put('cone', '#6a5a48', x, 0.9 * s, z, 1.25 * s, 3 * s, 1.25 * s).put('tube', '#7a6a56', x, 4 * s, z, 0.34 * s, 7 * s, 0.34 * s); for (let j = 0; j < 3; j++) { const a = j * 2.1 + x; B.put('dome', j % 2 ? '#5a7a3e' : '#6a8a48', x + Math.sin(a) * 1.3 * s, (6.4 + j * 0.8) * s, z + Math.cos(a) * 1.3 * s, 2.3 * s, 1.2 * s, 2.3 * s); for (let m = 0; m < 3; m++) B.put('cone', '#a8b088', x + Math.sin(a + m * 0.7) * 2.6 * s, (5.5 + j * 0.8) * s, z + Math.cos(a + m * 0.7) * 2.6 * s, 0.13, 2.2 * s, 0.13, { rx: Math.PI }); } }
    else if (k === 3) { B.put('tube', '#a87a4a', x, 3.2 * s, z, 0.28, 6.4 * s, 0.28, { rz: 0.07 }); for (let j = 0; j < 6; j++) B.put('ball', j % 2 ? '#2fae5a' : '#1f8a4a', x + Math.sin(j * 1.05) * 1.6, 6.5 * s, z + Math.cos(j * 1.05) * 1.6, 0.5, 0.16, 1.8, { ry: j * 1.05, rx: 0.35 }); } else { const L = leaf[k]; B.put('tube', '#7a4a2e', x, 1.5 * s, z, 0.3, 3 * s, 0.3); B.put('ball', L[0], x, 4 * s, z, 2 * s, 1.8 * s, 2 * s).put('ball', L[1], x + 0.9 * s, 4.9 * s, z + 0.4, 1.3 * s, 1.2 * s, 1.3 * s); } }
}
/** What stands on roofs and in trees at Halloween and at Christmas. */
function season(B, C) {
  if (spook()) {   /* lanterns in every tree, and a pumpkin on either side of the doors */
    const HUE = ['#ff7a14', '#b06bff', '#ffd34d', '#7dff4a']; for (const [x, z, s, k, y0 = 0] of C.trees) { if (k > 3 || y0 > 0) continue; const y = (k === 3 ? 6.6 : 5) * s, r = (k === 3 ? 1.5 : 1.8) * s; for (let j = 0; j < 6; j++) B.put('ball', HUE[j % 4], x + Math.sin(j * 2.4) * r * 1.12, y - 0.6 - (j / 6) * 2 * s, z + Math.cos(j * 2.4) * r * 1.12, 0.2, 0.26, 0.2, { glow: 1.2 }); }
    C.solids.forEach((o, n) => { if (!BRICK.has(o.kind) || o.hide || !o.hz || o.hx < 2 || o.from > 1 || o.h < 5) return; for (const s of [-1, 1]) { const k = Math.min(12, Math.floor(o.hx)); for (let j = 0; j < k; j++) B.put('ball', HUE[(j + n) % 4], o.x + ((j + 0.5) / k - 0.5) * o.hx * 2, 4.3 - 0.25 * (j % 2), o.z + s * (o.hz + 0.12), 0.13, 0.17, 0.13, { glow: 1.2 }); for (const e of [-1, 1]) { const x = o.x + e * (o.hx - 0.5), z = o.z + s * (o.hz + 0.45); B.put('ball', '#ff7a14', x, 0.36, z, 0.46, 0.38, 0.42).put('tube', '#4a7a34', x, 0.78, z, 0.06, 0.2, 0.06); for (const q of [-1, 1]) B.put('gem', '#ffd84a', x + q * 0.16, 0.44, z + s * 0.4, 0.08, 0.08, 0.05, { glow: 1.3 }); B.put('box', '#ffd84a', x, 0.27, z + s * 0.41, 0.34, 0.08, 0.05, { glow: 1.3 }); } } });
  }
  if (yule()) {   /* snow on the roofs, colored lights in every tree and along the fronts of the houses */
    const HUE = ['#ff3a4a', '#ffd34d', '#3fd07a', '#3fb8ff']; for (const [x, z, s, k, y0 = 0] of C.trees) { if (k === 5 || y0 > 0) { if (k === 4) for (let j = 0; j < 3; j++) B.put('cone', '#f6faff', x, y0 + (3.35 + j * 1.9) * s, z, (1.6 - j * 0.42) * s, 1.9 * s, (1.6 - j * 0.42) * s); continue; } const y = (k === 3 ? 6.6 : 5) * s, r = (k === 3 ? 1.5 : 1.8) * s; if (k !== 3) B.put('dome', '#f6faff', x, y - 0.1, z, r * 0.95, r * 0.62, r * 0.95); for (let j = 0; j < 9; j++) B.put('gem', HUE[j % 4], x + Math.sin(j * 2.4) * r * 1.12, y - 0.5 - (j / 9) * 2.2 * s, z + Math.cos(j * 2.4) * r * 1.12, 0.17, 0.24, 0.17, { glow: 1.25 }); }
    const stacked = new Set(C.solids.filter((o) => o.from > 1).map((o) => `${Math.round(o.x)}/${Math.round(o.z)}`));
    C.solids.forEach((o, n) => { if (!BRICK.has(o.kind) || o.hide || !o.hz || o.hx < 2) return; const flat = !['house', 'hangar', 'barn'].includes(o.kind) && !(o.from < 1 && stacked.has(`${Math.round(o.x)}/${Math.round(o.z)}`)); if (flat) { const m = o.hx > 2.5 && o.hz > 2.5 ? 0.65 : 0.35; B.put('box', '#eef5ff', o.x, o.h + 0.10, o.z, (o.hx - m) * 2, 0.12, (o.hz - m) * 2); } if (o.from > 1 || o.h < 5) return; const y = 4.4; for (const s of [-1, 1]) { const k = Math.min(14, Math.floor(o.hx)); for (let j = 0; j < k; j++) B.put('gem', HUE[(j + n) % 4], o.x + ((j + 0.5) / k - 0.5) * o.hx * 2, y - 0.25 * (j % 2), o.z + s * (o.hz + 0.12), 0.15, 0.22, 0.15, { glow: 1.25 }); } });
  }
}
/** The slopes in the streets. Returns what keeps the signs over the venues as sharp as the computer allows. */
function street(S, scene) {
  let small = S.compact?.(), labels = signs(scene, small);
  const refreshSigns = () => {
    const next = S.compact?.(); if (small === next) return;
    scene.remove(labels); labels.geometry.dispose(); labels.material.map.dispose(); labels.material.dispose();
    small = next; labels = signs(scene, small);
  };
  const kick = new THREE.InstancedMesh(slope(), paint('#ff7a14', { roughness: 0.5 }), KICKS.length), arrow = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.05, 1), new THREE.MeshBasicMaterial({ color: '#ffe14d' }), KICKS.length * 6); KICKS.forEach((K, i) => { const a = [0, Math.PI / 2, Math.PI, -Math.PI / 2][K.d], t = Math.atan(K.h / K.l); put(kick, i, K.x, 0, K.z, K.w * 2, K.h, K.l, 0, a, 0); for (let j = 0; j < 6; j++) { const u = -K.l / 2 + (Math.floor(j / 2) + 0.75) * (K.l / 3.4), s = (j % 2 ? 1 : -1) * K.w * 0.36; const E = new THREE.Euler(-t, a, 0, 'YXZ'), o = new THREE.Vector3(s, ((u + K.l / 2) / K.l) * K.h + 0.05, u).applyAxisAngle(new THREE.Vector3(0, 1, 0), a); const q = new THREE.Quaternion().setFromEuler(E).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), j % 2 ? -0.7 : 0.7)); arrow.setMatrixAt(j + i * 6, new THREE.Matrix4().compose(o.add(new THREE.Vector3(K.x, 0, K.z)), q, new THREE.Vector3(0.42, 1, K.w * 0.95))); } }); kick.castShadow = kick.receiveShadow = true; kick.frustumCulled = arrow.frustumCulled = false; scene.add(kick, arrow);
  return refreshSigns;
}
/** One flat piece of ground out of many: [x0, z0, x1, z1] each. uv: how a spot is found on its picture. */
function sheet(rects, uv = (x, z) => [x, z]) {
  const pos = [], nor = [], map = [], idx = []; for (const [a, b, c, d] of rects) { const k = pos.length / 3; for (const [x, z] of [[a, b], [c, b], [c, d], [a, d]]) { pos.push(x, 0, z); nor.push(0, 1, 0); map.push(...uv(x, z)); } idx.push(k, k + 2, k + 1, k, k + 3, k + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(map, 2)); g.setIndex(idx); return g;
}
/** The streets around one of the nine hangouts before the Edge. The hangout keeps its own ground, everything else is paved by the city. draw(own): has the place's kit draw what it builds itself. */
export function buildTown(S, draw) {
  const scene = S.scene, C = theCity(), I = WORLDS[WORLD].ink, B = new Bricks(scene, { size: 180, thin: S.thin, see: true }), heart = [], around = [], V = 11.6, e = 4;
  for (let j = Z0 - 1; j <= Z0 + ROWS; j++) for (let i = X0 - 1; i <= X0 + COLS; i++) {
    const a = Math.max(i * PITCH, BOUNDS.x0 - e), c = Math.min((i + 1) * PITCH, BOUNDS.x1 + e), b = Math.max(j * PITCH, BOUNDS.z0 - e), d = Math.min((j + 1) * PITCH, BOUNDS.z1 + e); if (block(i, j) !== 'H') { around.push([a, b, c, d]); continue; }
    const l = upStreet(i, j) ? V : 0, r = upStreet(i + 1, j) ? V : 0, n = sideStreet(i, j) ? V : 0, f = sideStreet(i, j + 1) ? V : 0; if (n) around.push([a, b, c, b + n]); if (f) around.push([a, d - f, c, d]); if (l) around.push([a, b + n, a + l, d - f]); if (r) around.push([c - r, b + n, c, d - f]); heart.push([a + l, b + n, c - r, d - f]);
  }
  S.land.geometry.dispose(); S.land.geometry = sheet(heart, (x, z) => [(x / 700 + 1) / 2, (1 - z / 700) / 2]); S.land.rotation.set(0, 0, 0); S.land.position.set(0, 0, 0); mesh(scene, sheet(around), groundPaint()).castShadow = false;
  const out = mesh(S.far, new THREE.CircleGeometry(3200, 64).rotateX(-Math.PI / 2), paint(I.ground, { roughness: 1 }), 0, -0.9, 0); out.castShadow = false; out.renderOrder = 801;
  buildings(scene, C.solids.filter((o) => BRICK.has(o.kind))); furnish(B, C, I.leaf); draw(C.own); if (I.snow && !yule()) snow(B, C); season(B, C); B.done();
  const refreshSigns = street(S, scene), crowd = crowdSet(S); S.crowd = crowd; let bad = null; S.trouble = (m) => bad?.mark(m); return { update(t, dt) { refreshSigns(); bad ??= troubleSet(S); CLOCK.value = t % 6283.2; if (TSL.usable()) TSL.cityTick(t % 6283.2); crowd.update(t, dt, S.view); bad.update(t, dt); } };
}
/** Snow that always lies: on flat roofs and in the crowns of the trees. */
function snow(B, C) {
  const stacked = new Set(C.solids.filter((o) => o.from > 1).map((o) => `${Math.round(o.x)}/${Math.round(o.z)}`)); for (const [x, z, s, k] of C.trees) if (k < 3) B.put('dome', '#f6faff', x, 5 * s, z, 1.7 * s, 1.1 * s, 1.7 * s);
  for (const o of C.solids) if (BRICK.has(o.kind) && !o.hide && o.hz && o.hx > 2 && o.kind !== 'house' && !(o.from < 1 && stacked.has(`${Math.round(o.x)}/${Math.round(o.z)}`))) B.put('box', '#eef5ff', o.x, o.h + 0.1, o.z, (o.hx - 0.35) * 2, 0.24, (o.hz - 0.35) * 2);
}
export function buildCity(S) {
  const scene = S.scene, C = theCity(), B = new Bricks(scene, { size: 180, thin: S.thin, see: true }), cx = (BOUNDS.x0 + BOUNDS.x1) / 2, cz = (BOUNDS.z0 + BOUNDS.z1) / 2, w = BOUNDS.x1 - BOUNDS.x0, d = BOUNDS.z1 - BOUNDS.z0;
  S.land.position.set(cx, -0.9, cz); S.land.scale.setScalar(4.4); S.land.material.dispose(); S.land.material = paint('#2f9fc4', { roughness: 0.35 });
  const g = mesh(scene, new THREE.PlaneGeometry(w + 8, d + 8).rotateX(-Math.PI / 2), groundPaint(), cx, 0, cz); g.castShadow = false; for (const [x, z, a, b] of [[cx, BOUNDS.z1 + 4, w + 8, 1], [BOUNDS.x1 + 4, (BOUNDS.z1 - 800) / 2, 1, BOUNDS.z1 + 800]]) B.put('box', '#e8d8f0', x, -0.2, z, a, 1.6, b); B.put('box', '#ffffff', BOUNDS.x0 - 8, -0.35, (BOUNDS.z1 - 955) / 2, 14, 0.8, BOUNDS.z1 + 955, {}); for (let i = 0; i < 150; i++) { const u = i * 14, x = u < w ? BOUNDS.x0 + u : BOUNDS.x1, z = u < w ? BOUNDS.z0 : BOUNDS.z0 + u - w; if (z > -900) break; B.put('ball', i % 2 ? '#ff7a14' : '#fff8ea', x, 0.1, z, 0.8); B.put('box', '#fff8ea', x + (u < w ? 7 : 0), 0.05, z + (u < w ? 0 : 7), u < w ? 14 : 0.12, 0.1, u < w ? 0.12 : 14); }
  buildings(scene, C.solids.filter((o) => BRICK.has(o.kind)));
  mountain(scene);
  furnish(B, C, [['#3f9a4a', '#5cb85a'], ['#ff8fb8', '#ffb0cc'], ['#2f8a7a', '#4fb0a0']]); season(B, C);
  // the raised highways
  for (const D of DECKS) {
    const box = (c, u, y, v, lu, h, lv, o = {}) => (D.x ? B.put('box', c, u, y, D.at + v, lu, h, lv, o.r ? { rz: o.r, glow: o.glow } : o) : B.put('box', c, D.at + v, y, u, lv, h, lu, o.r ? { rx: -o.r, glow: o.glow } : o)), a = D.a + RAMP, b = D.b - RAMP, W = WIDE * 2 + 0.6, tilt = Math.atan(DECK / RAMP), L = hyp(RAMP, DECK);
    const N = Math.ceil((b - a) / 40); for (let i = 0; i < N; i++) { const l = (b - a) / N, u = a + (i + 0.5) * l; box('#4a4062', u, DECK - 0.42, 0, l + 0.02, 0.8, W); for (const v of [-1, 1]) { const mid = DECKS.find((o) => o !== D), hit = Math.abs(u - mid.at) < l / 2 + WIDE, parts = hit ? [[u - l / 2, mid.at - WIDE], [mid.at + WIDE, u + l / 2]] : [[u - l / 2, u + l / 2]]; for (const [p, q] of parts) if (q - p > 0.5) { box('#ff8fb8', (p + q) / 2, DECK + 0.35, v * (WIDE + 0.3), q - p, 0.9, 0.35); box('#ffe9a0', (p + q) / 2, DECK + 0.86, v * (WIDE + 0.3), q - p, 0.12, 0.45, { glow: 1.1 }); } } for (let j = 0; j < l / 8; j++) box('#ffc61a', u - l / 2 + j * 8 + 3, DECK + 0.02, 0, 4, 0.05, 0.32); }
    for (const [end, sgn] of [[D.a, 1], [D.b, -1]]) { const u = end + (sgn * RAMP) / 2, r = tilt * sgn; box('#4a4062', u, DECK / 2 - 0.4, 0, L, 0.8, W, { r }); for (const v of [-1, 1]) box('#ff8fb8', u, DECK / 2 + 0.3, v * (WIDE + 0.3), L, 0.9, 0.35, { r }); for (let j = 1; j < 6; j++) box('#ffc61a', end + sgn * j * 9, j * 9 * (DECK / RAMP) + 0.03, 0, 4, 0.05, 0.32, { r }); }
  }
  B.done(); const refreshSigns = street(S, scene);
  // the windmill in Hay Corner, and gulls over the docks
  const sails = new THREE.Group(); sails.position.set(420, 17, -909); for (let i = 0; i < 4; i++) { const s = mesh(sails, new THREE.BoxGeometry(1.6, 9, 0.2).translate(0, 5, 0), paint('#fff3d1')); s.rotation.z = i * 1.5708; } scene.add(sails);
  /* the wheel at the end of Pelican Pier, and the beam of the last lighthouse */
  const wheel = new THREE.Group(); wheel.position.set(580, 17, -540); { const W2 = new Bricks(wheel, { size: 400 }), HUE = ['#ff3f97', '#ffd21f', '#5ff0df', '#ff7a14', '#8a5cff']; for (const e of [-1, 1]) { W2.put('hoop', '#fff8ea', 0, 0, e * 1.6, 13, 13, 9); for (let i = 0; i < 12; i++) W2.put('box', '#fff8ea', 0, 0, e * 1.6, 0.16, 26, 0.16, { rz: (i * Math.PI) / 12 }); for (let i = 0; i < 40; i++) W2.put('ball', HUE[i % 5], Math.sin(i * 0.15708) * 13, Math.cos(i * 0.15708) * 13, e * 1.9, 0.3, 0.3, 0.3, { glow: 1.2 }); } W2.done(); } const cars = []; for (let i = 0; i < 10; i++) { const c = new THREE.Group(); mesh(c, new THREE.BoxGeometry(2.2, 1.3, 2.4), paint(['#ff7ab0', '#ffd21f', '#5fd0c8', '#ff9a5a', '#a88aff'][i % 5]), 0, -1.6, 0); mesh(c, new THREE.ConeGeometry(1.9, 0.9, 8), paint('#fff8ea'), 0, 0.3, 0); wheel.add(c); cars.push(c); } scene.add(wheel);
  const beam = new THREE.Group(); beam.position.set(544, 33, -1214.6); for (const s of [0, Math.PI]) { const b = new THREE.Mesh(new THREE.ConeGeometry(7, 90, 20, 1, true).rotateX(-Math.PI / 2).translate(0, 0, 45), new THREE.MeshBasicMaterial({ color: '#ffe9a0', transparent: true, opacity: 0.09, depthWrite: false, side: THREE.DoubleSide, fog: false })); b.rotation.y = s; beam.add(b); } scene.add(beam);
  const crowd = crowdSet(S); S.crowd = crowd; let bad = null; S.trouble = (m) => bad?.mark(m); return { update(t, dt) { refreshSigns(); bad ??= troubleSet(S); sails.rotation.z = t * 0.5; CLOCK.value = t % 6283.2; if (TSL.usable()) TSL.cityTick(t % 6283.2); beam.rotation.y = t * 0.35; wheel.rotation.z = t * 0.12; cars.forEach((c, i) => { const q = i * 0.62832; c.position.set(Math.sin(q) * 13, Math.cos(q) * 13, 0); c.rotation.z = -wheel.rotation.z; }); crowd.update(t, dt, S.view); bad.update(t, dt); } };
}
const hyp = Math.hypot; void DECK; void COLS; void ROWS; void X0; void Z0;
