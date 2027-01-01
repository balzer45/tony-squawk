// The park of Mingo Kingdom: a round island with a path of colored spaces, a corner of its own for every subject, and a castle in the middle.
import * as THREE from 'three';
import { C, INK, HIDE, canvas, deck, disc, many, mesh, paint, put } from './setkit.js';
import { merged } from '../render/gear.js';
import { landsFor } from './customPack.js';
import { wrapAngle } from '../core/math.js';
import { cutting } from './cut.js';
import { Pins } from './pins.js';
import { CastleShows } from './castleShows.js';
import { STAGE, actor } from './castleShots.js';
import { sideOf } from './pinFlight.js';
import { shotOf } from './film.js';
import { HUB, PLACES, colorOf, givesPin, TREES } from './kingdom.js';

const PI = Math.PI, cyl = (a, b, h, n = 20) => new THREE.CylinderGeometry(a, b, h, n), box = (a, b, c) => new THREE.BoxGeometry(a, b, c), cone = (r, h, n = 20) => new THREE.ConeGeometry(r, h, n), ball = (r) => new THREE.SphereGeometry(r, 24, 16);
/** A corner scene for each side of the park: [[color, shape]], standing on y = 0. */
const SCENES = [
  () => [['#c8553d', box(4.6, 2.4, 2.2).translate(0, 1.2, 0)], ['#fff3d1', box(5, 0.3, 2.6).translate(0, 2.5, 0)], ['#c8553d', box(1.5, 2.2, 1.5).translate(0, 3.6, 0)], ['#fff3d1', cyl(0.55, 0.55, 0.12).rotateX(PI / 2).translate(0, 3.8, -0.8)], ['#2a0d3f', box(0.08, 0.42, 0.06).translate(0, 3.95, -0.9)], ['#2f7f79', cone(1.25, 1.3, 4).rotateY(PI / 4).translate(0, 5.3, 0)], ['#2f7f79', cone(0.9, 1, 4).rotateY(PI / 4).translate(-1.7, 3.1, 0)], ['#2f7f79', cone(0.9, 1, 4).rotateY(PI / 4).translate(1.7, 3.1, 0)], ['#ffe9a8', box(0.7, 1, 0.1).translate(-1.5, 1.2, -1.12)], ['#ffe9a8', box(0.7, 1, 0.1).translate(1.5, 1.2, -1.12)], ['#5b2a7d', box(0.9, 1.5, 0.1).translate(0, 0.75, -1.12)]],
  () => [['#c9713a', cone(2.1, 5.4, 7).translate(0, 2.7, 0)], ['#d98a4e', cone(1.4, 4, 6).translate(-1.9, 2, 0.5)], ['#b85f2e', cone(1.5, 3.4, 7).translate(1.9, 1.7, 0.2)], ['#8a5a34', cyl(0.12, 0.16, 2.2, 8).translate(2.4, 1.1, -1.7)], ['#3f9d58', cone(1, 1.1, 8).translate(2.4, 2.6, -1.7)], ['#3f9d58', cone(0.75, 1, 8).translate(2.4, 3.2, -1.7)], ['#4e8f4a', cyl(0.3, 0.34, 1.9, 10).translate(-2.3, 0.95, -1.6)], ['#4e8f4a', cyl(0.18, 0.18, 0.9, 8).rotateZ(PI / 2).translate(-1.9, 1, -1.6)]],
  () => [['#8d9fc4', cone(2.7, 5.6, 6).translate(0, 2.8, 0)], ['#ffffff', cone(1.35, 2.8, 6).translate(0, 4.25, 0)], ['#a5b5d6', cone(1.6, 3.2, 5).translate(2, 1.6, 0.3)], ['#ffffff', cone(0.75, 1.5, 5).translate(2, 2.5, 0.3)], ['#ff7fd0', cyl(1.2, 1.2, 0.3, 24).translate(-2.1, 0.15, -1.5)], ['#ffd21f', cyl(0.12, 0.12, 1.5, 8).translate(-2.1, 0.9, -1.5)], ['#ff7fd0', cone(1.35, 0.9, 24).translate(-2.1, 2, -1.5)]],
  () => [['#f4f6ff', cyl(0.75, 0.9, 4, 24).translate(0, 2.8, 0)], ['#ff4b5c', cone(0.76, 1.7, 24).translate(0, 5.65, 0)], ['#4fb8ff', cyl(0.79, 0.8, 0.5, 24).translate(0, 3.8, 0)], ...[0, 1, 2].map((k) => ['#ff4b5c', box(0.14, 1.6, 1.2).translate(0, 1.2, 1.1).rotateY((k * 2 * PI) / 3)]), ['#c7cfe8', new THREE.TorusGeometry(2.4, 0.12, 8, 48).rotateX(PI / 2 - 0.4).translate(0, 3, 0)], ['#ffd21f', ball(0.45).translate(2.3, 3.4, 0.7)], ['#6a7fb0', cyl(2.2, 2.4, 0.35, 32).translate(0, 0.17, 0)]],
  () => [['#6f7f86', box(4, 2.6, 2.2).translate(0, 1.3, 0)], ['#39444f', cone(2.9, 1.7, 4).rotateY(PI / 4).scale(1, 1, 0.7).translate(0, 3.4, 0)], ['#e9e4d6', box(4.6, 0.18, 0.7).translate(0, 1.5, -1.4)], ...[-1.9, -0.65, 0.65, 1.9].map((x) => ['#e9e4d6', cyl(0.11, 0.11, 2.6, 8).translate(x, 1.3, -1.6)]), ['#8ff0c0', box(0.5, 0.8, 0.08).translate(-1.2, 2.1, -1.12)], ['#8ff0c0', box(0.5, 0.8, 0.08).translate(1.2, 2.1, -1.12)], ['#39444f', box(0.7, 1.4, 0.7).translate(0, 4.2, 0)], ['#9aa3a8', box(0.6, 0.9, 0.16).translate(2.9, 0.45, -1.4)], ['#9aa3a8', box(0.6, 0.7, 0.16).translate(-2.9, 0.35, -1.6)]],
  () => [['#dfe7f2', new THREE.IcosahedronGeometry(2.1, 2).translate(0, 3, 0)], ...[0, 1, 2].map((k) => ['#8fa0ba', cyl(0.16, 0.2, 2, 8).rotateZ(0.35).translate(1.3, 0.9, 0).rotateY((k * 2 * PI) / 3)]), ['#58d68d', cyl(1, 1.2, 0.3, 24).translate(-2.6, 0.15, -1.2)], ['#58d68d', cone(0.9, 1.9, 10).translate(-2.6, 1.2, -1.2)]],
];
const CASTLE = () => { const L = [['#f6dfe9', cyl(2.5, 2.8, 2.6, 8).translate(0, 1.3, 0)], ['#f6dfe9', cyl(1.5, 1.6, 2.2, 8).translate(0, 3.6, 0)], ['#f6dfe9', cyl(0.75, 0.8, 2.4, 12).translate(0, 5.6, 0)], ['#4f7fd6', cone(1.05, 2.4, 12).translate(0, 8, 0)], ['#ffd21f', ball(0.2).translate(0, 9.3, 0)], ['#5b2a7d', box(1.1, 1.7, 0.2).translate(0, 0.85, -2.62)], ['#ffd21f', box(1.4, 0.16, 0.24).translate(0, 1.8, -2.62)]]; for (let k = 0; k < 6; k++) { const a = (k / 6) * PI * 2 + PI / 6, x = Math.sin(a) * 2.6, z = Math.cos(a) * 2.6; L.push(['#ffeef5', cyl(0.5, 0.55, 3.6 + (k % 2) * 0.7, 12).translate(x, 1.8 + (k % 2) * 0.35, z)], [k % 2 ? '#ff7fb8' : '#4f7fd6', cone(0.72, 1.7, 12).translate(x, 4.45 + (k % 2) * 0.7, z)]); } return L; };
const label = (text, color) => canvas(512, 128, (g, w, h) => { let z = 62; do g.font = `${z}px "Arial Rounded MT Bold",system-ui`; while (g.measureText(text).width > w - 60 && (z -= 2) > 20); g.fillStyle = INK; g.beginPath(); g.roundRect(4, 10, w - 8, h - 20, 50); g.fill(); g.strokeStyle = color; g.lineWidth = 7; g.stroke(); g.fillStyle = color; g.textAlign = 'center'; g.fillText(text, w / 2, h / 2 + z * 0.35); });

export function kingdomSet(s, scene, ses) {
  const badges = ses?.models ? new Pins(ses, scene) : null;
  const L = landsFor(s.trip), n = PLACES.length, solid = (list) => new THREE.Mesh(merged(list), paint('#ffffff', { vertexColors: true })); disc(scene, 23.5, deck('#4fae72', '#5dbb7e', '#ffe9b0', 'daisy'), paint('#7a4a2e'));
  mesh(scene, new THREE.RingGeometry(15.2, 18.8, 96).rotateX(-PI / 2), paint('#f3dcb0'), 0, 0.02, 0).castShadow = false; for (let c = 0; c < 6; c++) { const a = (c / 6) * PI * 2, m = mesh(scene, new THREE.PlaneGeometry(2.7, 13).rotateX(-PI / 2), paint('#f3dcb0'), Math.sin(a) * 9.4, 0.015, -Math.cos(a) * 9.4); m.rotation.y = -a; m.castShadow = false; }
  mesh(scene, new THREE.CircleGeometry(5.4, 48).rotateX(-PI / 2), paint('#f3dcb0'), 0, 0.025, 0).castShadow = false;
  const pads = many(scene, cyl(1, 1.06, 0.16, 32), paint('#ffffff', { roughness: 0.45 }), n - 1), rims = many(scene, new THREE.TorusGeometry(1, 0.07, 8, 40).rotateX(PI / 2), paint('#fff8e6'), n - 1, false), size = (p) => (p.kind === 'pin' ? 1.7 : 1.16);
  for (const p of PLACES) if (p.id !== HUB) { put(pads, p.id, p.x, 0.03, p.z, size(p), 1, size(p)); put(rims, p.id, p.x, 0.12, p.z, size(p), 1, size(p)); pads.setColorAt(p.id, C.set(colorOf(s, p.id))); }
  const stars = many(scene, new THREE.TorusGeometry(0.5, 0.13, 8, 24, 5).rotateX(PI / 2), paint('#ff3f97'), 6, false); PLACES.filter((p) => p.kind === 'again').forEach((p, i) => put(stars, i, p.x, 0.16, p.z, 1));
  // A pin stands on every big corner.
  const pins = PLACES.filter((p) => p.kind === 'pin').map((p) => { const a = Math.atan2(p.x, p.z), g = solid(SCENES[p.land]()); g.position.set(p.x * 1.235, 0, p.z * 1.235); g.scale.setScalar(0.78); g.castShadow = true; scene.add(g); const t = mesh(scene, new THREE.PlaneGeometry(7.6, 1.9), new THREE.MeshBasicMaterial({ map: label(L[p.land][2], L[p.land][1]), alphaTest: 0.5, side: THREE.DoubleSide }), p.x * 1.27 - (p.z > -9 ? 0 : 6.6), p.z > -9 ? 5.8 : 1.4, p.z * (p.z > -9 ? 1.27 : 1.15), false); t.rotation.set(-0.8, PI, 0, 'YXZ'); return { a, g }; });
  const castle = solid(CASTLE()); castle.castShadow = castle.receiveShadow = true; castle.scale.setScalar(0.92); scene.add(castle); const shows = new CastleShows(s, scene, ses, castle);
  const trees = many(scene, merged([['#7a4a2e', cyl(0.14, 0.2, 0.9, 8).translate(0, 0.45, 0)], ['#2f8f55', ball(0.75).translate(0, 1.5, 0)], ['#3aa565', ball(0.5).translate(0.35, 2, 0.1)]]), paint('#ffffff', { vertexColors: true }), 54); let k = 0;
  for (const [x, z, size, i] of TREES) put(trees, k++, x, 0, z, size, undefined, undefined, 0, i, 0); for (; k < 54; k++) trees.setMatrixAt(k, HIDE);
  shows.board = [trees, pads, rims, stars];
  // Where the bird whose turn it is can go.
  const rings = many(scene, new THREE.TorusGeometry(1.45, 0.14, 10, 40).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 14, false), arrow = mesh(scene, cone(0.7, 1.5, 4).rotateX(PI), paint('#ffd21f', { emissive: '#ff9a00', emissiveIntensity: 0.5 }), 0, -50, 0, false), glow = mesh(scene, new THREE.TorusGeometry(1.05, 0.1, 8, 36).rotateX(PI / 2), new THREE.MeshBasicMaterial({ color: '#ffffff' }), 0, -50, 0, false);
  let touchPulse = null, touchTap = null;
  const hitRect = (t, x, y) => x >= t.x && x <= t.x + t.w && y >= t.y && y <= t.y + t.h;
  const onPointer = (e) => {
    if (e.button > 0) return;
    const panel = document.getElementById('panel');
    if ((panel && !panel.hidden) || document.getElementById('install-guide-modal')) return;
    const targets = ses?.touchTargets;
    if (!targets?.length || !ses?.hud) return;
    const cvs = document.getElementById('hud');
    if (!cvs) return;
    const rect = cvs.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const hx = ((e.clientX - rect.left) / rect.width) * ses.hud.w;
    const hy = ((e.clientY - rect.top) / rect.height) * ses.hud.h;
    let hit = targets.find((t) => t.type === 'pause' && hitRect(t, hx, hy));
    if (!hit) hit = targets.find((t) => t.type !== 'pause' && t.type !== 'space' && hitRect(t, hx, hy));
    if (!hit) {
      let best = Infinity;
      for (const t of targets) {
        if (t.type !== 'space') continue;
        const d = Math.hypot(hx - t.x, hy - t.y);
        if (d <= t.r && d < best) { best = d; hit = t; }
      }
    }
    if (!hit) return;
    if (e.pointerType === 'touch') e.preventDefault();
    if (hit.type === 'pause') {
      window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape', bubbles: true }));
      return;
    }
    if (hit.type === 'answer') { touchTap = { i: hit.i, t: 0.08, no: s.no }; return; }
    if (hit.type === 'subject') { touchPulse = { ok: true, ax: (hit.i + 1) / 20, t: 0.08, no: s.no }; return; }
    if (hit.type === 'space') { touchPulse = { ok: s.pick === hit.i, ax: (hit.i + 1) / 20, t: 0.08, no: s.no }; return; }
    if (hit.type === 'ok') { touchPulse = { ok: true, ax: 0, t: 0.08, no: s.no }; }
  };
  const here = typeof window !== 'undefined'; if (here) window.addEventListener('pointerdown', onPointer, { passive: false });   /* the park is also built in Node, where there is no page to touch */
  return {
    dispose() { if (here) window.removeEventListener('pointerdown', onPointer); shows.dispose(); },
    sticks(players, dt) {
      if (touchPulse && (touchPulse.no !== s.no || (touchPulse.t -= dt) <= 0)) touchPulse = null;
      if (touchTap && (touchTap.no !== s.no || (touchTap.t -= dt) <= 0)) touchTap = null;
      if (!touchPulse && !touchTap) return players;
      const b = s.birds[s.turn];
      if (!b || b.human < 0 || b.human >= 4) return players;
      const seat = b.human < players.length ? b.human : 0, p = players[seat];
      if (!p) return players;
      const out = players.slice();
      out[seat] = {
        ...p,
        jump: p.jump || !!touchPulse?.ok,
        ax: touchPulse?.ax || p.ax,
        taps: p.taps?.length ? p.taps : touchTap ? [touchTap.i] : p.taps,
      };
      return out;
    },
    film(dt, view) { if (cutting(s) && s.cut.kind === 'pin' && view[s.cut.who]) { const v = view[s.cut.who]; v.chest = badges?.chest[s.cut.who]; shotOf(s, view); const [a] = sideOf(s, view), k = Math.min(1, (s.span - s.left) * 3); v.psi = v.psi + wrapAngle(a - v.psi) * k; } if (cutting(s) && s.cut.kind === 'castle' && view[s.cut.who]) { const v = view[s.cut.who], k = 1 - s.left / s.span; const a = actor(s.cut.n, k); v.x = STAGE[0] + a.x; v.z = STAGE[1]; v.y = a.y; v.psi = a.psi; } },
    update(dt, t, view) {
      badges?.update(view); shows.update(dt, t);
      const b = s.birds[s.turn], v = view[s.turn], choose = s.stage === 'go'; for (let i = 0; i < 14; i++) { const id = choose ? s.opts[i] : undefined; if (id === undefined) { rings.setMatrixAt(i, HIDE); continue; } const p = PLACES[id], on = i === s.pick, r = id === HUB ? 3.4 : p.kind === 'pin' ? 1.35 : 1; put(rings, i, p.x, 0.28, p.z, r * (on ? 1.08 : 0.95), on ? 1.6 : 1, r * (on ? 1.08 : 0.95)); rings.setColorAt(i, C.set(on ? '#ffffff' : givesPin(s, b, id) ? '#ffd21f' : '#7a4fb0')); } rings.instanceMatrix.needsUpdate = true; if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
      if (choose && s.opts[s.pick] !== undefined) { const p = PLACES[s.opts[s.pick]]; arrow.position.set(p.x, (p.id === HUB ? 10.5 : 3.4) + Math.sin(t * 3) * 0.25, p.z); arrow.rotation.y = t; } else arrow.position.y = -50;
      if (!shows.on && v && s.phase === 'play' && s.stage !== 'won') { glow.position.set(v.x, 0.3, v.z); glow.material.color.set(b.color); } else glow.position.y = -50; pins.forEach((p, i) => { p.g.rotation.y = i === 3 ? t * 0.25 : 0; });
    },
  };
}
