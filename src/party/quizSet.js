// The studio of Flamingenius: a wall of glowing screens, a lectern with a buzzer lamp for every bird, bulbs that chase each other, and an audience.
import * as THREE from 'three';
import { presenting } from './film.js';
import { quizScreen } from './quizScreen.js';
import { canvas, crowd, deck, disc, many, mesh, paint, put, INK, C } from './setkit.js';

const PI = Math.PI, ROSE = new THREE.Color('#ff3f97');
export function quizSet(s, scene) {
  const top = deck('#3b2a86', '#4636a0', '#ffd21f', 'rings'); disc(scene, 21, top, paint(INK)); const gold = paint('#ffd21f', { metalness: 0.5, roughness: 0.35 });
  mesh(scene, new THREE.TorusGeometry(21, 0.35, 10, 120).rotateX(PI / 2), paint('#ff3f97', { emissive: '#ff3f97', emissiveIntensity: 0.7 }), 0, 0.05, 0, false);
  // the wall
  mesh(scene, new THREE.CylinderGeometry(24, 24, 19, 60, 1, true, -0.95, 1.9), paint('#2b1552', { side: THREE.DoubleSide }), 0, 8, -10, false); const N = 11, M = 6, cells = many(scene, new THREE.BoxGeometry(3.5, 2.4, 0.3), new THREE.MeshBasicMaterial({ color: '#ffffff' }), N * M, false);
  for (let i = 0; i < N * M; i++) { const a = ((i % N) - (N - 1) / 2) * 0.165, y = 1.6 + Math.floor(i / N) * 2.75; put(cells, i, Math.sin(a) * 23.4, y, -10 + Math.cos(a) * 23.4, 1, 1, 1, 0, a, 0); }
  // the arch with its running lights, and the name above
  const arch = 64, bulbs = many(scene, new THREE.SphereGeometry(0.3, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff' }), arch, false); for (let i = 0; i < arch; i++) { const a = (i / (arch - 1)) * PI; put(bulbs, i, Math.cos(a) * 18.6, Math.sin(a) * 14.6, 9.4, 1); }
  mesh(scene, new THREE.TorusGeometry(1, 0.045, 10, 80, PI).scale(18.6, 14.6, 14), gold, 0, 0, 9.8, false);
  const name = mesh(scene, new THREE.PlaneGeometry(15, 2.6).rotateY(PI), new THREE.MeshBasicMaterial({ transparent: true, map: canvas(1024, 178, (g, w, h) => { g.font = '130px "Arial Rounded MT Bold",system-ui'; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = 26; g.strokeStyle = INK; g.strokeText('Flamingenius', w / 2, h * 0.74, w * 0.94); g.fillStyle = '#ffd21f'; g.fillText('Flamingenius', w / 2, h * 0.74, w * 0.94); }) }), 0, 12.1, 9.2, false);
  // lecterns, first bird on the left
  const lamps = s.birds.map((b) => { const z = b.z - 1.75; mesh(scene, new THREE.CylinderGeometry(1, 0.7, 2, 6).rotateY(PI / 6), paint(b.color), b.x, 1, z); mesh(scene, new THREE.CylinderGeometry(1.18, 1.05, 0.2, 6).rotateY(PI / 6), gold, b.x, 2.08, z); mesh(scene, new THREE.CylinderGeometry(1.5, 1.65, 1.5, 28), paint(b.color), b.x, 0.74, b.z); return mesh(scene, new THREE.SphereGeometry(0.38, 18, 12, 0, 7, 0, PI / 2), paint('#7a2038', { emissive: '#ff3030', emissiveIntensity: 0 }), b.x, 2.17, z); });
  const spots = [-1, 1].map((k) => { const m = mesh(scene, new THREE.ConeGeometry(3.4, 20, 26, 1, true).translate(0, -10, 0), new THREE.MeshBasicMaterial({ color: k < 0 ? '#ff8ad0' : '#8fe8ff', transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }), k * 13, 18, 6, false); return m; });
  const seats = []; for (const k of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const a = k * (1.05 + i * 0.13), d = 24.5 + r * 2.4; seats.push([Math.sin(a) * d, 0.4 + r * 1.5, Math.cos(a) * d - 4, a + PI, i * 3 + r]); } const cheer = crowd(scene, seats); for (const k of [-1, 1]) for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) { const a = k * (1.05 + i * 0.13), d = 24.5 + r * 2.4; mesh(scene, new THREE.BoxGeometry(3.4, 0.6 + r * 1.5, 2.3), paint(r % 2 ? '#8b2f8f' : '#6a2478'), Math.sin(a) * d, (0.6 + r * 1.5) / 2 - 0.4, Math.cos(a) * d - 4, false).rotation.y = a; }
  let joy = 0; const big = quizScreen(scene);
  return { update(dt, t) {
    const up = big.show(presenting(s) ? s.board[s.nth] : null, s.nth, dt); name.visible = s.phase !== 'countdown' && up < 0.05;
    const happy = s.stage === 'tell' && s.birds.some((b) => b.last > 0 && s.time - b.when < 2.5) || s.stage === 'end' || s.phase === 'done'; joy += ((happy ? 1 : 0.06) - joy) * Math.min(1, dt * 4); cheer(t, joy);
    const lit = s.who >= 0 ? s.birds[s.who].color : null; for (let i = 0; i < N * M; i++) { const w = 0.5 + 0.5 * Math.sin(t * 0.9 + (i % N) * 0.55 + Math.floor(i / N) * 0.8); if (lit) C.set(lit).multiplyScalar(0.45 + 0.35 * w); else C.setHSL(0.63 + 0.12 * w, 0.75, 0.24 + 0.14 * w); cells.setColorAt(i, C); } cells.instanceColor.needsUpdate = true; cells.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < arch; i++) { const v = 0.5 + 0.5 * Math.cos((i / arch) * PI * 12 - t * 2.2); C.set('#ffd21f').lerp(new THREE.Color('#ff3f97'), 1 - v).multiplyScalar(0.55 + 0.45 * v); bulbs.setColorAt(i, C); } bulbs.instanceColor.needsUpdate = true; bulbs.instanceMatrix.needsUpdate = true;
    lamps.forEach((m, i) => { const on = s.who === i || ((s.stage === 'pick' || s.stage === 'hand') && s.turn === i); m.material.emissiveIntensity += ((on ? 2.2 : 0) - m.material.emissiveIntensity) * Math.min(1, dt * 9); });
    spots.forEach((m, k) => { m.visible = up < 0.05; m.rotation.z = Math.sin(t * 0.5 + k * 2) * 0.35 + (k ? -0.45 : 0.45); });
  } };
}
