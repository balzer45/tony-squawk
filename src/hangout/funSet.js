// Draws the one-of-a-kind attractions: a brush in each one's own coordinates that paints with instances, as many as it takes, anew every frame while somebody is near.
import * as THREE from 'three';
import { canvas } from '../party/setkit.js';
import { GEO } from './bricks.js';
import { FUN, inside, outside, turnOf } from './fun.js';

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), V = new THREE.Vector3(), C = new THREE.Color(), UP = new THREE.Vector3(0, 1, 0), NEAR = 85;
/** One letter or digit, lying down (flat) or standing up, read by somebody coming in. */
const glyph = (ch, flat) => { const g = new THREE.PlaneGeometry(1, 1); if (flat) g.rotateX(-Math.PI / 2); g.rotateY(Math.PI); const map = canvas(128, 128, (q, w) => { q.clearRect(0, 0, w, w); q.fillStyle = '#ffffff'; q.font = '900 104px "Arial Rounded MT Bold",Arial,sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(ch, w / 2, w / 2 + 6); }); return [g, new THREE.MeshBasicMaterial({ map, transparent: true, alphaTest: 0.35, side: THREE.DoubleSide })]; };
export function drawFun(S, solid, light) {
  const X = S.place.things.map((T, i) => [T, i]).filter(([T]) => FUN[T.k]?.draw), pools = new Map(); if (!X.length) return () => {};
  const pool = (key) => {
    let O = pools.get(key); if (O && O.n < O.m.instanceMatrix.count) return O; const [kind, name] = [key[0], key.slice(2)], [geo, mat] = O ? [O.m.geometry, O.m.material] : kind === 'f' || kind === 'u' ? glyph(name, kind === 'f') : [plain(GEO[name]()), kind === 'g' ? light : solid], big = O ? O.m.instanceMatrix.count * 2 : 24;
    const m = new THREE.InstancedMesh(geo, mat, big); m.frustumCulled = false; m.castShadow = m.receiveShadow = kind === 's'; m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(big * 3), 3); if (O) { m.instanceMatrix.array.set(O.m.instanceMatrix.array); m.instanceColor.array.set(O.m.instanceColor.array); S.scene.remove(O.m); O.m.dispose(); } S.scene.add(m); O = { m, n: O?.n ?? 0 }; pools.set(key, O); return O;
  };
  let T0 = null, turn = 0; const add = (key, color, x, y, z, sx, sy, sz, { rx = 0, ry = 0, rz = 0, bright = 1 } = {}) => { if (!(sx && sy && sz)) return; const O = pool(key), [a, c] = outside(T0, x, z); O.m.setMatrixAt(O.n, M.compose(P.set(a, y, c), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')).premultiply(Y.setFromAxisAngle(UP, turn)), V.set(sx, sy, sz))); C.set(color); if (bright !== 1) C.multiplyScalar(bright); O.m.setColorAt(O.n++, C); };
  /** p(shape, color, x, y, z, sx, sy, sz, { rx, ry, rz, glow }) */
  const p = (shape, color, ...a) => { const o = typeof a.at(-1) === 'object' ? a.pop() : {}, [x = 0, y = 0, z = 0, sx = 1, sy = sx, sz = sx] = a; add(`${o.glow ? 'g' : 's'}:${shape}`, color, x, y, z, sx, sy, sz, { ...o, bright: o.glow || 1 }); return p; };
  /** Words: on the ground, or standing when y is given. */
  p.text = (text, color, x, z, size = 1.4, y = null, o = {}) => { const L = [...String(text)]; L.forEach((ch, i) => { if (ch !== ' ') add(`${y === null ? 'f' : 'u'}:${ch}`, color, x - (i - (L.length - 1) / 2) * size * 0.62, y ?? 0.2, z, size, y === null ? 1 : size, y === null ? size : 1, o); }); return p; };
  /** The same again somewhere else: a thing made of several shapes. */
  p.at = (x, y, z, ry = 0, k = 1) => { const c = Math.cos(ry), s = Math.sin(ry), q = (shape, color, ...a) => { const o = typeof a.at(-1) === 'object' ? a.pop() : {}, [u = 0, v = 0, w = 0, sx = 1, sy = sx, sz = sx] = a; p(shape, color, x + (u * c + w * s) * k, y + v * k, z + (w * c - u * s) * k, sx * k, sy * k, sz * k, { ...o, ry: (o.ry ?? 0) + ry }); return q; }; return q; };
  return (t, view) => {
    for (const O of pools.values()) O.n = 0; const eyes = S.humans.map((b) => view?.[b.id] ?? b);
    for (const [T, i] of X) { if (!eyes.some((v) => Math.abs(v.x - T.o[0]) < NEAR && Math.abs(v.z - T.o[1]) < NEAR)) continue; T0 = T; turn = turnOf(T); const b = S.sim.birds.find((q) => q.job?.i === i), v = b && (view?.[b.id] ?? b); p.bird = v ? [...inside(T, v.x, v.z), v.y].map((q, k, a) => a[[0, 2, 1][k]]) : null; FUN[T.k].draw(p, S.sim.toys[i], t, b?.job ?? null, T); }
    for (const O of pools.values()) { O.m.count = O.n; O.m.visible = O.n > 0; O.m.instanceMatrix.needsUpdate = O.m.instanceColor.needsUpdate = true; }
  };
}
/** Shapes that are painted one by one still need the marks the shared paint looks for. */
function plain(g) { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setAttribute('aGlow', new THREE.BufferAttribute(new Float32Array(n), 1)); return g; }
