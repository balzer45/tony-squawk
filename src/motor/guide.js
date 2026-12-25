// Draws the racing line for one pane: arrows on the road, green, yellow or red, and a bar across it where the brakes have to go on.
import * as THREE from 'three';
import { canvas } from '../party/setkit.js';
import { readAhead } from './line.js';

const COLORS = { 1: new THREE.Color('#3fe07a'), 0: new THREE.Color('#ffc21f'), '-1': new THREE.Color('#ff2a2a') }, M = new THREE.Matrix4(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), F = new THREE.Vector3(), R = new THREE.Vector3(), U = new THREE.Vector3(), P = Array.from({ length: 5 }, () => new THREE.Vector3());
const flat = (o) => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6, ...o });
/** One arrow: a dark rim, so it shows on any road, and a white middle that takes the colour. */
function arrowGeo() {
  const V = [], K = [], one = (g, c, z) => { const p = [[-0.5 - g, -0.5 - g * 0.6], [0, 0.05 - g * 0.6], [0.5 + g, -0.5 - g * 0.6], [0.5 + g, -0.05 + g * 0.5], [0, 0.5 + g * 0.5], [-0.5 - g, -0.05 + g * 0.5]]; for (const i of [0, 1, 4, 0, 4, 5, 1, 2, 3, 1, 3, 4]) { V.push(p[i][0], p[i][1], z); K.push(c, c, c); } };
  one(0.12, 0.03, 0); one(0, 1, 0.012); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(V, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(K, 3)); return g;
}
export class Guide {
  /** wide, long: one arrow in metres. */
  constructor(scene, { count = 34, step = 7.5, wide = 1.25, long = 4, bar = 5 } = {}) {
    Object.assign(this, { count, step, wide, long, bar }); const geo = arrowGeo();
    this.arrows = new THREE.InstancedMesh(geo, flat({ opacity: 0.85, vertexColors: true }), count); this.stop = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), flat({ opacity: 0.85, map: canvas(512, 128, (g, w, h) => { g.fillStyle = '#e0202a'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, 9); g.fillRect(0, h - 9, w, 9); g.font = '900 88px "Arial Black", Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('BRAKE', w / 2, h / 2 + 5); }) }));
    for (const m of [this.arrows, this.stop]) { m.frustumCulled = false; m.renderOrder = 3; m.visible = false; m.matrixAutoUpdate = false; scene.add(m); } for (let i = 0; i < count; i++) { this.arrows.setMatrixAt(i, HIDE); this.arrows.setColorAt(i, COLORS[1]); }
  }
  hide() { this.arrows.visible = this.stop.visible = false; }
  /** Lie flat on the road at s, whatever way it tips. where(s, side, out): a point of the road, side metres right of the line; false if there is no road. */
  lay(where, s, wide, long) {
    if (!where(s, 0, P[0]) || !where(s + long / 2, 0, P[1]) || !where(s - long / 2, 0, P[2]) || !where(s, 1, P[3]) || !where(s, -1, P[4])) return null; F.subVectors(P[1], P[2]); const reach = F.length(); if (reach < 0.1 || reach > long * 3) return null; F.normalize(); R.subVectors(P[3], P[4]).normalize(); U.crossVectors(R, F).normalize(); R.crossVectors(F, U);
    P[0].addScaledVector(U, 0.05); M.makeBasis(R.multiplyScalar(wide), F.multiplyScalar(long), U).setPosition(P[0]); return M;
  }
  draw({ s, v, limit, push, where, brakeOnly = false }) {
    const { count, step } = this, first = Math.ceil((s + 8) / step) * step, A = readAhead({ s0: s, v, first, step, count, limit, push }); let near = false; const show = new Array(count);
    for (let i = count - 1; i >= 0; i--) { near = A.marks[i] < 0 ? 5 : Math.max(0, near - 1); show[i] = !brakeOnly || near > 0 || (A.marks[i] === 0 && A.marks.slice(Math.max(0, i - 8), i).includes(-1)); }
    for (let i = 0; i < count; i++) { const m = show[i] && this.lay(where, first + i * step, this.wide, this.long); this.arrows.setMatrixAt(i, m || HIDE); this.arrows.setColorAt(i, COLORS[A.marks[i]]); }
    this.arrows.instanceMatrix.needsUpdate = this.arrows.instanceColor.needsUpdate = true; this.arrows.visible = true; const b = A.at !== null && A.at > s + 6 && this.lay(where, A.at, this.bar, 4.5); this.stop.visible = !!b; if (b) { this.stop.matrix.copy(b); this.stop.matrixWorldNeedsUpdate = true; } return A;
  }
}
