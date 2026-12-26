// Mitzi's lounge: a round stage in front of a wall that belongs to the game being played, lava lamps, beanbags with an audience on them, and a giant phone at either side that lights up while everybody is busy with their own.
import * as THREE from 'three';
import { point } from './hoopsFlair.js';
import { canvas, crowd, deck, disc, many, mesh, paint, put, INK, C } from './setkit.js';

const PI = Math.PI, sin = Math.sin;
/** Floor, floor shade, wall, wall shade, glow, floor pattern, wall pattern, and what floats over the stage. */
const LOOK = {
  quip: ['#c8443c', '#d8564a', '#5a1d3f', '#7a2a50', '#ffd21f', 'rings', 'rays', 'speech'], lies: ['#2f6f6a', '#3b827b', '#143a45', '#1d5260', '#ff8a2e', 'daisy', 'eyes', 'mask'], doodle: ['#e0a23a', '#ecb452', '#2f5fa8', '#3f74c4', '#ff5fae', 'waves', 'scribble', 'pencil'],
  chain: ['#7a4fc0', '#8b62d0', '#d8568a', '#e8709e', '#7ff5c0', 'rings', 'pages', 'envelope'], tees: ['#23203a', '#2f2b4c', '#101024', '#26224a', '#ff3f97', 'waves', 'stripes', 'shirt'], flock: ['#d0647a', '#dc7a8c', '#8a3a5a', '#a04e6e', '#fff3d1', 'daisy', 'petals', 'feather'],
  nest: ['#3f8a4a', '#4f9c58', '#1f5a5a', '#2c7070', '#ffd21f', 'rings', 'bulbs', 'egg'], acro: ['#e8e0cc', '#d8ceb4', '#2a2440', '#3c345a', '#ff4f6d', 'waves', 'letters', 'cube'], peck: ['#ff8a5a', '#ff9d70', '#7a2f9a', '#9244b4', '#8fe8ff', 'daisy', 'dots', 'bolt'],
};
const WALL = {
  rays: (g, w, h, b) => { g.fillStyle = b; for (let i = 0; i < 24; i += 2) { g.beginPath(); g.moveTo(w / 2, h); g.arc(w / 2, h, w, PI + (i * PI) / 24, PI + ((i + 1) * PI) / 24); g.fill(); } },
  eyes: (g, w, h, b) => { for (let i = 0; i < 40; i++) { const x = ((i % 10) + 0.5 + (Math.floor(i / 10) % 2) * 0.5) * (w / 10), y = (Math.floor(i / 10) + 0.5) * (h / 4); g.fillStyle = b; g.beginPath(); g.ellipse(x, y, 40, 22, 0, 0, 7); g.fill(); g.fillStyle = '#ffe9a8'; g.beginPath(); g.arc(x + 9 * sin(i), y, 11, 0, 7); g.fill(); } },
  scribble: (g, w, h, b) => { g.strokeStyle = b; g.lineWidth = 16; g.lineJoin = 'round'; for (let k = 0; k < 6; k++) { g.beginPath(); for (let x = -40; x < w + 40; x += 14) g.lineTo(x + 30 * sin(x * 0.05 + k), h * (0.1 + k * 0.16) + 34 * sin(x * 0.021 * (1 + k * 0.2) + k * 2)); g.stroke(); } },
  pages: (g, w, h, b) => { g.fillStyle = b; for (let i = 0; i < 28; i++) { g.save(); g.translate(((i * 173) % w), ((i * 97) % h)); g.rotate(sin(i * 2.4) * 0.5); g.fillRect(-42, -54, 84, 108); g.restore(); } },
  stripes: (g, w, h, b) => { g.fillStyle = b; for (let x = -h; x < w; x += 110) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 52, h); g.lineTo(x + 52 + h, 0); g.lineTo(x + h, 0); g.fill(); } },
  petals: (g, w, h, b) => { g.fillStyle = b; for (let i = 0; i < 15; i++) for (let k = 0; k < 6; k++) { g.save(); g.translate(((i % 5) + 0.5) * (w / 5), (Math.floor(i / 5) + 0.5) * (h / 3)); g.rotate((k * PI) / 3); g.beginPath(); g.ellipse(0, -42, 20, 38, 0, 0, 7); g.fill(); g.restore(); } },
  bulbs: (g, w, h, b) => { for (let i = 0; i < 21; i++) { const x = ((i % 7) + 0.5) * (w / 7), y = (Math.floor(i / 7) + 0.45) * (h / 3); g.fillStyle = b; g.beginPath(); g.arc(x, y, 38, 0, 7); g.fill(); g.fillRect(x - 17, y + 32, 34, 28); } },
  letters: (g, w, h, b) => { g.fillStyle = b; g.textAlign = 'center'; g.font = '120px "Arial Rounded MT Bold",system-ui'; for (let i = 0; i < 28; i++) g.fillText('FLAMINGOSQUAWKBEAKSHRIMPNEST'[i], ((i % 7) + 0.5) * (w / 7), (Math.floor(i / 7) + 0.8) * (h / 4)); },
  dots: (g, w, h, b) => { g.fillStyle = b; for (let i = 0; i < 60; i++) { g.beginPath(); g.arc(((i % 12) + 0.5 + (Math.floor(i / 12) % 2) * 0.5) * (w / 12), (Math.floor(i / 12) + 0.5) * (h / 5), 16 + 14 * ((i * 7) % 3), 0, 7); g.fill(); } },
};
/** Something large and friendly to hang over the stage. */
function charm(kind, glow) {
  const G = new THREE.Group(), add = (geo, color, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, paint(color, { roughness: 0.4 })); m.position.set(x, y, z); G.add(m); return m; }, box = (a, b, c) => new THREE.BoxGeometry(a, b, c), ball = (r) => new THREE.SphereGeometry(r, 24, 16), rod = (a, b, h, n = 18) => new THREE.CylinderGeometry(a, b, h, n);
  if (kind === 'speech') { for (const k of [-1, 1]) { add(ball(1.5).scale(1.35, 1, 0.5), k < 0 ? '#ff5fae' : '#38b6ff', k * 2.3, k * 0.3); add(new THREE.ConeGeometry(0.5, 1.2, 12).rotateZ(PI + k * 0.4), k < 0 ? '#ff5fae' : '#38b6ff', k * 2.9, -1.5 + k * 0.3); for (let i = -1; i < 2; i++) add(ball(0.2), '#ffffff', k * 2.3 + i * 0.7, k * 0.3, -0.75); } }
  else if (kind === 'mask') for (const k of [-1, 1]) { const c = k < 0 ? '#fff3d1' : glow; add(ball(1.5).scale(1, 1.15, 0.5), c, k * 1.9); for (const e of [-1, 1]) add(ball(0.24).scale(1, 0.7, 1), INK, k * 1.9 + e * 0.55, 0.4, -0.65); const t = add(new THREE.TorusGeometry(0.62, 0.13, 8, 24, PI), INK, k * 1.9, k < 0 ? -0.3 : -0.95, -0.66); t.rotation.z = k < 0 ? PI : 0; }
  else if (kind === 'pencil') { const P = new THREE.Group(); P.add(new THREE.Mesh(rod(0.5, 0.5, 5, 6), paint('#ffd21f'))); const tip = new THREE.Mesh(new THREE.ConeGeometry(0.5, 1.1, 6).rotateX(PI), paint('#f2d3a0')); tip.position.y = -3.05; const lead = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.4, 6).rotateX(PI), paint(INK)); lead.position.y = -3.45; const rub = new THREE.Mesh(rod(0.52, 0.52, 0.8), paint('#ff7fb8')); rub.position.y = 2.9; P.add(tip, lead, rub); P.rotation.z = 0.9; G.add(P); }
  else if (kind === 'envelope') { add(box(4.2, 2.7, 0.4), '#fff3d1'); const f = add(new THREE.ConeGeometry(2.1, 1.5, 3).rotateX(PI).scale(1.15, 1, 0.12), '#ff8ad0', 0, 0.6, -0.25); f.rotation.y = 0; add(ball(0.36), '#e8285a', 0, 0.05, -0.4); }
  else if (kind === 'shirt') { const S = new THREE.Shape(); [[-0.7, 1.6], [0.7, 1.6], [2.3, 0.8], [1.9, -0.2], [1.2, 0.1], [1.2, -2.2], [-1.2, -2.2], [-1.2, 0.1], [-1.9, -0.2], [-2.3, 0.8]].forEach(([x, y], i) => (i ? S.lineTo(x, y) : S.moveTo(x, y))); add(new THREE.ExtrudeGeometry(S, { depth: 0.4, bevelSize: 0.06, bevelThickness: 0.06 }), glow); add(new THREE.TorusGeometry(0.5, 0.2, 10, 20).scale(1, 1, 0.5), '#ffd21f', 0, -0.6, -0.1); }
  else if (kind === 'feather') for (const k of [-1, 0, 1]) { const f = add(ball(1).scale(0.42, 2, 0.14), ['#ff8ad0', '#fff3d1', '#ff5fae'][k + 1], k * 1.1, -Math.abs(k) * 0.3); f.rotation.z = -k * 0.45; }
  else if (kind === 'egg') { add(ball(1.35).scale(1, 1.3, 1), '#ffd21f', 0, 0.6); add(new THREE.TorusGeometry(1.5, 0.45, 10, 28).rotateX(PI / 2), '#8a5a2a', 0, -0.7); add(new THREE.TorusGeometry(1.3, 0.4, 10, 28).rotateX(PI / 2), '#a87338', 0, -1.05); }
  else if (kind === 'cube') for (const [i, t] of ['A', 'B', 'C'].entries()) { const m = add(box(1.6, 1.6, 1.6), ['#ff4f6d', '#38b6ff', '#ffd21f'][i], (i - 1) * 2); m.rotation.z = (i - 1) * 0.15; const q = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 1.3).rotateY(PI), new THREE.MeshBasicMaterial({ transparent: true, map: canvas(128, 128, (g) => { g.font = '110px "Arial Rounded MT Bold",system-ui'; g.textAlign = 'center'; g.fillStyle = '#ffffff'; g.fillText(t, 64, 104); }) })); q.position.z = -0.82; m.add(q); }
  else { const S = new THREE.Shape(); [[0.4, 2.2], [-1.3, -0.3], [-0.2, -0.2], [-0.6, -2.3], [1.3, 0.5], [0.2, 0.4]].forEach(([x, y], i) => (i ? S.lineTo(x, y) : S.moveTo(x, y))); add(new THREE.ExtrudeGeometry(S, { depth: 0.5, bevelSize: 0.08, bevelThickness: 0.08 }), '#ffd21f'); }
  G.traverse((m) => { m.castShadow = false; }); return G;
}
export function gabSet(s, scene) {
  const [a, b, wall, shade, glow, floor, pattern, thing] = LOOK[s.id], gold = paint('#ffd21f', { metalness: 0.5, roughness: 0.35 }); disc(scene, 20, deck(a, b, glow, floor), paint(INK)); mesh(scene, new THREE.TorusGeometry(20, 0.35, 10, 120).rotateX(PI / 2), paint(glow, { emissive: glow, emissiveIntensity: 0.6 }), 0, 0.05, 0, false);
  mesh(scene, new THREE.CylinderGeometry(23, 23, 17, 60, 1, true, -0.8, 1.6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide, map: canvas(2048, 1024, (g, w, h) => { g.fillStyle = wall; g.fillRect(0, 0, w, h); g.translate(w, 0); g.scale(-1, 1); g.scale(2, 2); WALL[pattern](g, w / 2, h / 2, shade); }) }), 0, 7.6, -10, false);
  for (const y of [-0.4, 16]) mesh(scene, new THREE.TorusGeometry(22.8, 0.3, 10, 60, 1.6).rotateX(-PI / 2).rotateY(-PI / 2 + 0.8), gold, 0, y, -10, false);
  const hang = charm(thing, glow); hang.position.set(0, 13, 8); scene.add(hang); mesh(scene, new THREE.CylinderGeometry(5.4, 5.8, 0.24, 48), paint(shade), 0, 0.12, 1, false);
  // lava lamps
  const lamps = [-1, 1].flatMap((k) => [0, 1].map((i) => { const x = k * (13.6 + i * 2.6), z = 7.6 - i * 3.4; mesh(scene, new THREE.CylinderGeometry(0.55, 1, 1.3, 20), gold, x, 0.65, z); mesh(scene, new THREE.CylinderGeometry(0.45, 0.85, 4.2, 24), paint(glow, { transparent: true, opacity: 0.35, emissive: glow, emissiveIntensity: 0.35, depthWrite: false }), x, 3.4, z, false); mesh(scene, new THREE.CylinderGeometry(0.2, 0.5, 0.8, 20), gold, x, 5.9, z); return [x, z, i + k]; })), blobs = many(scene, new THREE.SphereGeometry(0.42, 16, 12), paint('#ff5fae', { emissive: '#ff5fae', emissiveIntensity: 0.6 }), lamps.length * 3, false);
  // two giant phones
  const screens = [-1, 1].map((k) => { const P = new THREE.Group(); P.position.set(k * 15.5, 4.4, 1.2); P.rotation.y = k * 0.55; P.rotation.z = k * 0.06; const m = new THREE.MeshBasicMaterial({ color: shade }); P.add(new THREE.Mesh(new THREE.BoxGeometry(3.8, 7.2, 0.5), paint(INK))); const f = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 6.2).rotateY(PI), m); f.position.z = -0.27; P.add(f); const ring = new THREE.Mesh(new THREE.TorusGeometry(0.75, 0.16, 10, 30), paint('#fff3d1')); ring.position.z = -0.35; P.add(ring); scene.add(P); return { P, m, ring }; });
  const seats = []; for (const k of [-1, 1]) for (let r = 0; r < 2; r++) for (let i = 0; i < 5; i++) { const q = k * (1.12 + i * 0.13), d = 24.5 + r * 2.4, x = sin(q) * d, z = Math.cos(q) * d - 4; seats.push([x, 0.5 + r * 1.3, z, q + PI, i * 3 + r]); mesh(scene, new THREE.SphereGeometry(1.5, 18, 12).scale(1, 0.55, 1), paint([glow, '#ff8ad0', '#6fb7ff', '#ffb35a', '#7ff5a8'][(i + r) % 5]), x, 0.35 + r * 1.3, z, false); } const cheer = crowd(scene, seats); let joy = 0, on = 0;
  return {
    flair(i, v, dt, t) {
      const q = s.birds[i], T = t + i * 1.7; if (q.speed > 0.5 || s.phase !== 'play') return null; if (s.star === i) return { pitch: 0.1 * sin(T * 2), wing: (k) => point(k, 0.7, 0.35 + 0.35 * sin(T * 4 + k), 0.6), head: [-0.1, 0.35 * sin(T * 1.7), 0], neck: (k) => [0, 0.15 * k, 0], reach: 1.8 };
      if (q.tasks.length && !q.ready) return { pitch: 0.16, neck: (k) => [0, -0.28 * k, 0.16 * k], head: [0.5, 0.1 * sin(T * 1.6), 0], wing: (k) => point(k, 0.12, 0.25 + (k > 0 ? 0.05 * sin(T * 11) : 0), 0.95), reach: 1.25 };
      if (s.stage === 'show' && q.glad > 0) return { up: -0.05 + 0.12 * Math.abs(sin(T * 6)), wing: (k) => point(k, 0.5, 0.9, 0.1 + 0.08 * sin(T * 11 + k)), head: [-0.25, 0, 0.1 * sin(T * 5)], reach: 2 }; if (s.stage === 'show' && q.glad < 0) return { pitch: 0.2, up: -0.12, neck: (k) => [0, -0.4 * k, 0.2 * k], head: [0.6, 0.2 * sin(T), 0], reach: 1.2 };
      return s.star >= 0 || s.stage === 'page' ? { head: [0, 0.25 * sin(T * 0.8), 0.06 * sin(T * 2)] } : null;
    },
    update(dt, t) {
      const glad = ['show', 'prizes', 'hello'].includes(s.stage) || s.phase === 'done'; joy += ((glad ? 0.9 : 0.06) - joy) * Math.min(1, dt * 4); cheer(t, joy); hang.rotation.y = 0.35 * sin(t * 0.6); hang.position.y = 13 + 0.3 * sin(t * 0.9);
      lamps.forEach(([x, z, k], i) => { for (let j = 0; j < 3; j++) { const p = t * (0.22 + 0.05 * j) + j * 2.1 + k * 1.3; put(blobs, i * 3 + j, x + 0.1 * sin(p * 2), 3.3 + 1.45 * sin(p), z, 0.8 + 0.25 * sin(p * 1.7 + j)); } }); blobs.instanceMatrix.needsUpdate = true;
      const busy = s.birds.some((q) => q.tasks.length && !q.ready); on += ((busy ? 1 : 0) - on) * Math.min(1, dt * 4); screens.forEach(({ P, m, ring }, i) => { m.color.set(shade).lerp(C.set(glow), 0.15 + 0.6 * on); ring.scale.setScalar(1 + (0.12 + 0.35 * on) * (0.5 + 0.5 * sin(t * 3 + i * PI))); P.position.y = 4.4 + 0.15 * sin(t * 1.1 + i * 2); });
    },
  };
}
