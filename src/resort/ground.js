// The ground of the resort: paving, lawns, flower beds and water, exactly as they lie on the map. Flat sheets on top of each other, in the order of LAYERS.
import * as THREE from 'three';
import { KIND, stuff, wind } from './real.js';
import { BOX, COURT, K, LAYERS } from './map.js';

/** Paving of each land: its colour and what it is made of. */
const { asphalt: ASPHALT, pavers: PAVERS, slabs: SLABS, dirt: DIRT, planks: PLANKS, grass: GRASS, rock: ROCK, water: WATER, brick: BRICK } = KIND;
const PAVE = { street: ['#a5564a', PAVERS], esplanade: ['#b78a76', PAVERS], jungle: ['#9a8468', DIRT], orleans: ['#8d8f92', SLABS], bayou: ['#94826c', DIRT], frontier: ['#a0745a', DIRT], island: ['#94714f', DIRT], galaxy: ['#a3957e', DIRT], fantasy: ['#a59b98', SLABS], toon: ['#b0a596', ASPHALT], tomorrow: ['#8b93a0', SLABS], vista: ['#a7998b', SLABS], holly: ['#8f8b88', SLABS], hero: ['#83868b', ASPHALT], cars: ['#9a7a66', ASPHALT], pier: ['#a58a6c', PLANKS], gardens: ['#ab9a86', PAVERS], square: ['#a08a7a', PAVERS], corridor: ['#908a86', ASPHALT], grizzly: ['#93816a', DIRT], downtown: ['#ab9688', PAVERS], park1: ['#97928c', ASPHALT], park2: ['#a0968b', ASPHALT] };
const LAID = { grass: ['#6f8f45', GRASS], wood: ['#566f38', GRASS], garden: ['#5b4636', DIRT], path: ['#b3aca2', SLABS], road: ['#5a5b5e', ASPHALT], park: ['#66676a', ASPHALT], sand: ['#cdb88c', DIRT], rock: ['#9a8066', ROCK], deck: ['#96785a', PLANKS], water: ['#24423f', WATER], basin: ['#2b5a60', WATER] };

/** Triangles for the outlines and ribbons of one kind, all flat at height y. */
function sheet(shapes, ways, dye) {
  let K = 0;
  const pos = [], kind = [], col = [], idx = [], c = new THREE.Color(), use = (L) => { const [q, k] = dye(L); c.set(q); K = k; }, V = (x, z) => { pos.push(x, 0, z); kind.push(K); col.push(c.r, c.g, c.b); return pos.length / 3 - 1; };
  for (const S of shapes ?? []) { use(S[0]); const L = S.map((q) => q.map(([x, z]) => new THREE.Vector2(x, z))), all = S.flat(), o = pos.length / 3; for (const [x, z] of all) V(x, z); let T; try { T = THREE.ShapeUtils.triangulateShape(L[0], L.slice(1)); } catch { continue; } for (const [a, b, d] of T) { const A = all[a], B = all[b], D = all[d], up = (B[0] - A[0]) * (D[1] - A[1]) - (B[1] - A[1]) * (D[0] - A[0]) < 0; idx.push(o + a, o + (up ? b : d), o + (up ? d : b)); } }
  for (const { w, L } of ways ?? []) { use(L); const h = w / 2; for (let i = 0; i < L.length; i++) { const [x, z] = L[i]; if (i) { const [a, b] = L[i - 1], d = Math.hypot(x - a, z - b) || 1, nx = ((z - b) / d) * h, nz = (-(x - a) / d) * h, p = V(a + nx, b + nz), q = V(x + nx, z + nz), r = V(x - nx, z - nz), s = V(a - nx, b - nz); idx.push(p, r, q, p, s, r); } if (w > 2) { const m = V(x, z), n = 8, f = V(x + h, z); let last = f; for (let k = 1; k <= n; k++) { const a = (k / n) * Math.PI * 2, e = k === n ? f : V(x + Math.cos(a) * h, z + Math.sin(a) * h); idx.push(m, e, last); last = e; } } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aKind', new THREE.Float32BufferAttribute(kind, 1)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); const n = new Float32Array(pos.length); for (let i = 1; i < n.length; i += 3) n[i] = 1; g.setAttribute('normal', new THREE.BufferAttribute(n, 3)); g.setIndex(idx); return g;
}
/** Everything flat. Returns (t) => void for the water and the clouds. */
export function groundOf(scene, M) {
  const tint = (L) => { const p = L[Math.floor(L.length / 2)]; return p[1] === COURT[2] * K ? PAVE.street : PAVE[M.land(p[0], p[1])] ?? LAID.path; }, w = BOX.x1 - BOX.x0, d = BOX.z1 - BOX.z0;
  const lay = (geo, n, color, kind, frost) => { const m = new THREE.Mesh(geo, stuff({ color, vertexColors: kind === null, polygonOffset: true, polygonOffsetFactor: -n * 0.5, polygonOffsetUnits: -n * 6 }, { kind, frost })); m.material.depthWrite = n === 0; m.renderOrder = -60 + n; m.receiveShadow = true; m.castShadow = false; m.frustumCulled = false; scene.add(m); return m; };
  lay(new THREE.PlaneGeometry(w + 1600, d + 1600).rotateX(-Math.PI / 2).translate((BOX.x0 + BOX.x1) / 2, 0, (BOX.z0 + BOX.z1) / 2), 0, '#a39a8c', SLABS, 0);
  { const tone = new Map(M.lands.map((l) => [l.L, PAVE[l.id] ?? LAID.path])); lay(sheet([...M.lands].reverse().map((l) => [l.L]), [], (L) => tone.get(L)), 0.5, '#ffffff', null, 0); }   /* between the paths a land is paved like its paths */
  LAYERS.forEach((k, i) => { if (!M.ground[k] && !M.ways[k]) return; const soft = k === 'grass' || k === 'wood' || k === 'garden' || k === 'rock'; lay(sheet(M.ground[k], M.ways[k], k === 'path' ? tint : () => LAID[k]), i + 1, '#ffffff', null, soft ? 0.5 : 0); });
  /* the roadway of the Strut, darker than its brick pavements */ const x = 3.4 * K, n = LAYERS.length + 1, road = [[x, 28 * K], [x, 174 * K]];
  lay(sheet([], [{ w: 11.4, L: road }], () => ['#c4bcae', KIND.stone]), n, '#ffffff', null, 0); lay(sheet([], [{ w: 10.4, L: road }], () => LAID.road), n + 1, '#ffffff', null, 0);
  // Follow the two actual gate runs with contrasting paving. No raised plane or new path mask.
  const border = M.arrival?.gates.map(({point,ry}) => {
    const side = Math.cos(ry)>0 ? -1 : 1;
    return {w:.68, L:[point(.02,side*1.05),point(.98,side*1.05)]};
  });
  if (border?.length) lay(sheet([],border,()=>['#ba8061',BRICK]),n+2,'#ffffff',null,0);
  return wind;
}
