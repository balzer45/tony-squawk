// Every sight of one map on one page. In the browser console, with ?debug in the address:
//   const B = await import('/test/gfx-lands.js'); await B.sights('temple')          // or 'temple', 'SEED', 'oils'
import * as THREE from 'three';
import { open } from './gfx-moments.js';
const g = () => window.__game;
export async function sights(biome, seed = 'LOOK-1', style = '', cols = 3) {
  const T0 = performance.now(); await open(`${biome.toUpperCase()}/${seed}${style ? `/${style.toUpperCase()}` : ''}/40S`); const { track: t, ses, renderer: R } = g(), W = ses.world, cam = new THREE.PerspectiveCamera(66, R.domElement.width / R.domElement.height, 0.3, 2600), list = [];
  const road = (s, back, up, look, d = 0) => { const a = t.sample(((s - back) % t.L + t.L) % t.L), b = t.sample((s + look) % t.L); cam.position.set(a.x - Math.cos(a.psi) * d, a.y + up, a.z + Math.sin(a.psi) * d); cam.lookAt(b.x, b.y + 4, b.z); };
  list.push(['start', () => road(4, 14, 5, 60)]); const seen = new Set(); for (const p of t.passages) if (!seen.has(p.kind)) { seen.add(p.kind); list.push([`${p.name} (${p.kind})`, () => road(p.s0, 26, 4.4, 26)], [`inside ${p.kind}`, () => road((p.s0 + p.s1) / 2, 0, 3.6, 26)]); }
  for (const l of t.landmarks) list.push([`${l.name} (${l.kind}, ${Math.round(l.room)})`, () => { const far = Math.min(l.room, 95) * 1.25 + 62; cam.position.set(l.x + Math.sin(l.face + 0.35) * far, 26, l.z + Math.cos(l.face + 0.35) * far); cam.lookAt(l.x, 46, l.z); }]);
  if (t.launchers[0]) list.push(['launcher', () => road(t.launchers[0].s, 15, 6, 14, t.launchers[0].d)]); if (t.movers[0]) list.push(['mover', () => road(t.movers[0].s, 15, 5, 8)]);
  const src = R.domElement, w = Math.floor(innerWidth / cols), h = Math.floor((w * src.height) / src.width), cv = document.createElement('canvas'); cv.width = w * cols * 2; cv.height = h * Math.ceil(list.length / cols) * 2; cv.id = 'sheet'; cv.style.cssText = `position:fixed;left:0;top:0;width:${w * cols}px;z-index:9999`; document.querySelector('#sheet')?.remove(); const c = cv.getContext('2d'); window.__cam = cam;
  const P = g().post, rest = Array.from({ length: 4 }, () => ({ mx: 0, my: 0, ax: 0, ay: 0, taps: [] })), ps = ses.panes('horizontal', 1 / 30, innerWidth, innerHeight, rest, true), key = Object.keys(ps[0]).find((k) => ps[0][k]?.isCamera);
  list.forEach(([name, aim], i) => { aim(); if (W.moments) W.moments.group.visible = !/, \d+\)$/.test(name); const eye = ps[0][key]; eye.up.set(0, 1, 0); eye.position.copy(cam.position); eye.quaternion.copy(cam.quaternion); eye.fov = 66; eye.updateProjectionMatrix(); eye.updateMatrixWorld(); W.sky?.position.copy(cam.position); W.sky?.updateMatrixWorld(); P.cut?.(); P.dt = 1 / 60; for (let n = 0; n < 2; n++) P.render(W.scene, [ps[0]]); const x = (i % cols) * w * 2, y = Math.floor(i / cols) * h * 2; c.drawImage(src, x, y, w * 2, h * 2); c.font = '22px sans-serif'; c.lineWidth = 4; c.strokeText(name, x + 8, y + 26); c.fillStyle = '#fff'; c.fillText(name, x + 8, y + 26); });
  document.body.append(cv); return { calls: R.info.render.calls, tris: R.info.render.triangles, moments: t.moments?.map((m) => m.kind), ms: Math.round(performance.now() - T0) };
}
