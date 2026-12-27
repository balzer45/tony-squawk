// The great screen of Flamingenius: it lights up behind the birds when a subject is introduced, with a picture for the kind of subject and its name in big letters. One short film for each subject, every one from somewhere else.
import * as THREE from 'three';
import { clamp, lerp } from '../core/math.js';
import { mesh, paint, INK } from './setkit.js';
import { words } from './quizHUD.js';

const PI = Math.PI, W = 1536, H = 704, LOOK = { film: ['#ff5fa2', '#4b1475', '#ffd21f'], pixar: ['#4fb4ff', '#123a8f', '#ffe24a'], live: ['#ffb04a', '#7a1f3d', '#fff3d1'], music: ['#b06bff', '#2d1077', '#7ff5c0'], people: ['#ff8a5c', '#6a1b6b', '#fff3d1'], park0: ['#ffcf5a', '#8c3b1d', '#fff3d1'], park1: ['#7fd36b', '#1d5a3b', '#ffe24a'], park2: ['#9ed0ff', '#5b3fb0', '#ffd6ee'], park3: ['#5ff0e0', '#152a72', '#ffffff'], park4: ['#8f7bff', '#160b33', '#a9ffcf'], anaheim: ['#ff9a5a', '#1f6a8c', '#fff3d1'], world: ['#5fd6a0', '#14507a', '#ffe24a'] };
const dot = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }, poly = (g, ...p) => { g.beginPath(); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); g.fill(); }, hole = (g, f) => { g.save(); g.globalCompositeOperation = 'destination-out'; f(); g.restore(); };
/** A sign for every kind of subject, about 200 wide, around 0, 0. */
const SIGN = {
  film(g) { dot(g, 0, 0, 100); hole(g, () => { dot(g, 0, 0, 16); for (let i = 0; i < 5; i++) dot(g, Math.cos(i * 1.257 - 1.57) * 56, Math.sin(i * 1.257 - 1.57) * 56, 23); }); g.fillRect(0, 84, 130, 16); },
  pixar(g) { g.globalAlpha = 1; poly(g, [0, -100], [88, -52], [0, -4], [-88, -52]); g.globalAlpha = 0.72; poly(g, [-94, -40], [-6, 8], [-6, 106], [-94, 58]); g.globalAlpha = 0.46; poly(g, [94, -40], [6, 8], [6, 106], [94, 58]); g.globalAlpha = 1; },
  live(g) { g.beginPath(); g.roundRect(-100, -40, 200, 130, 14); g.fill(); g.save(); g.translate(-100, -46); g.rotate(-0.16); g.fillRect(0, -34, 204, 34); hole(g, () => { for (let i = 0; i < 4; i++) poly(g, [16 + i * 50, -34], [38 + i * 50, -34], [26 + i * 50, 0], [4 + i * 50, 0]); }); g.restore(); },
  music(g) { dot(g, -52, 66, 34); dot(g, 62, 44, 34); g.fillRect(-32, -84, 14, 152); g.fillRect(82, -106, 14, 152); poly(g, [-32, -84], [96, -106], [96, -66], [-32, -44]); },
  people(g) { for (const x of [-62, 62]) { dot(g, x, -30, 32); g.beginPath(); g.arc(x, 82, 56, PI, 0); g.fill(); } g.save(); hole(g, () => { dot(g, 0, -46, 52); g.beginPath(); g.arc(0, 92, 82, PI, 0); g.fill(); }); g.restore(); dot(g, 0, -46, 42); g.beginPath(); g.arc(0, 92, 72, PI, 0); g.fill(); },
  park0(g) { g.fillRect(-7, -44, 14, 134); g.fillRect(-34, 84, 68, 14); g.fillRect(-56, -40, 112, 10); for (const x of [-56, 56]) dot(g, x, -62, 24); dot(g, 0, -78, 28); },
  park1(g) { g.save(); g.rotate(0.08); g.fillRect(-8, -40, 18, 140); for (let i = 0; i < 6; i++) { g.save(); g.translate(0, -44); g.rotate(-2.9 + i * 0.52); g.beginPath(); g.ellipse(52, 8, 56, 15, 0.22, 0, 7); g.fill(); g.restore(); } g.restore(); g.beginPath(); g.ellipse(0, 100, 92, 14, 0, 0, 7); g.fill(); },
  park2(g) { for (const [x, y, w] of [[-78, 0, 40], [38, 0, 40], [-24, -46, 48]]) { g.fillRect(x, y, w, 100 - y); poly(g, [x - 8, y], [x + w / 2, y - 62], [x + w + 8, y]); } g.fillRect(-60, 36, 120, 64); hole(g, () => { g.beginPath(); g.arc(0, 78, 18, PI, 0); g.lineTo(18, 101); g.lineTo(-18, 101); g.fill(); }); },
  park3(g) { g.beginPath(); g.moveTo(0, -108); g.bezierCurveTo(52, -60, 44, 20, 28, 56); g.lineTo(-28, 56); g.bezierCurveTo(-44, 20, -52, -60, 0, -108); g.fill(); poly(g, [-34, 10], [-74, 74], [-28, 56]); poly(g, [34, 10], [74, 74], [28, 56]); poly(g, [-16, 64], [0, 108], [16, 64]); hole(g, () => dot(g, 0, -28, 17)); },
  park4(g) { g.beginPath(); g.arc(0, -24, 72, PI, 0); g.lineTo(72, 92); for (let i = 0; i < 6; i++) g.lineTo(72 - (i + 1) * 24, i % 2 ? 92 : 62); g.closePath(); g.fill(); hole(g, () => { dot(g, -26, -26, 13); dot(g, 26, -26, 13); g.beginPath(); g.ellipse(0, 10, 11, 17, 0, 0, 7); g.fill(); }); },
  anaheim(g) { g.lineWidth = 13; g.beginPath(); g.arc(0, -14, 80, 0, 7); g.stroke(); g.lineWidth = 6; for (let i = 0; i < 8; i++) { const a = i * PI / 4, x = Math.cos(a) * 80, y = Math.sin(a) * 80 - 14; g.beginPath(); g.moveTo(0, -14); g.lineTo(x, y); g.stroke(); dot(g, x, y, 15); } poly(g, [-10, -14], [10, -14], [56, 104], [38, 104], [0, 14], [-38, 104], [-56, 104]); },
  world(g) { g.lineWidth = 12; g.beginPath(); g.arc(0, 0, 94, 0, 7); g.stroke(); g.lineWidth = 8; for (const r of [36, 72]) { g.beginPath(); g.ellipse(0, 0, r, 94, 0, 0, 7); g.stroke(); } for (const y of [-44, 0, 44]) { const x = Math.sqrt(94 * 94 - y * y); g.beginPath(); g.moveTo(-x, y); g.lineTo(x, y); g.stroke(); } },
};
function picture(g, card, nth) {
  const [a, b, c] = LOOK[card.shelf] ?? LOOK.film, G = g.createLinearGradient(0, 0, W * 0.4, H); G.addColorStop(0, a); G.addColorStop(1, b); g.fillStyle = G; g.fillRect(0, 0, W, H);
  g.save(); g.globalAlpha = 0.13; g.fillStyle = '#ffffff'; g.translate(W / 2, H * 0.36); for (let i = 0; i < 18; i++) { g.rotate(PI / 9); poly(g, [0, 0], [W, -W * 0.088], [W, W * 0.088]); } g.restore();
  const s = document.createElement('canvas'); s.width = s.height = 300; const q = s.getContext('2d'); q.translate(150, 150); q.fillStyle = q.strokeStyle = c; (SIGN[card.shelf] ?? SIGN.film)(q); g.save(); g.shadowColor = '#12061caa'; g.shadowBlur = 24; g.drawImage(s, W / 2 - 165, 34, 330, 330); g.restore();
  g.save(); g.shadowColor = '#12061c'; g.shadowBlur = 18; g.shadowOffsetY = 6; words(g, card.name, W / 2, H * 0.755, W * 0.9, H * 0.38, 168, '#fffaf0'); g.restore();
}
/** Hangs it up. show(card, nth, dt): the subject that is on, or null. */
export function quizScreen(scene) {
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'), tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const root = new THREE.Group(); root.position.set(0, 8.7, 8.6); root.visible = false; scene.add(root);
  mesh(root, new THREE.BoxGeometry(20.4, 9.7, 0.5), paint('#ffd21f', { metalness: 0.5, roughness: 0.35 }), 0, 0, 0.32, false); mesh(root, new THREE.BoxGeometry(19.9, 9.2, 0.5), paint(INK), 0, 0, 0.24, false); mesh(root, new THREE.PlaneGeometry(19.2, 8.8).rotateY(PI), new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }), 0, 0, -0.05, false);
  let on = '', up = 0;
  return { root, show(card, nth, dt) { if (card && on !== `${nth}/${card.name}`) { on = `${nth}/${card.name}`; picture(g, card, nth); tex.needsUpdate = true; } up = clamp(up + (card ? dt * 2.2 : -dt * 3), 0, 1); const e = 1 - (1 - up) ** 3; root.visible = up > 0; root.position.y = lerp(20, 8.7, e); if (!card && !up) on = ''; return up; } };
}
