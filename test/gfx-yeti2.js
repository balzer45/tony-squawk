// The abominable flamingo by himself, close up, in any art style: const B = await import('/test/gfx-yeti2.js'); await B.look('FROZEN/YETI-0/60S', ['comic', 'glass'])
import * as THREE from 'three';
import { trackFromCode } from '/src/track/library.js';
import { World } from '/src/render/World.js';
import { seatOf } from '/src/track/yeti.js';
export async function look(code, styles, { t = [0.3, 1.0], d = [230, 130], up = 1 } = {}) {
  const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setSize(600, 380); R.toneMapping = window.__game.renderer.toneMapping; R.toneMappingExposure = window.__game.renderer.toneMappingExposure; const sheet = Object.assign(document.createElement('canvas'), { width: 1200, height: 380 * Math.ceil((styles.length * t.length) / 2), id: 'snowSheet' }), x = sheet.getContext('2d'); let n = 0;
  for (const style of styles) { const track = trackFromCode(code), W = new World(track, style), q = track.moments.find((o) => o.kind === 'yeti'), e = seatOf(track, q); for (const [k, at] of t.entries()) { const cam = new THREE.PerspectiveCamera(60, 600 / 380, 0.1, 1400), c = track.sample(q.s1), l = Math.hypot(c.x - e.x, c.z - e.z), g = d[k]; cam.position.set(e.x + ((c.x - e.x) / l) * g, e.y + 22, e.z + ((c.z - e.z) / l) * g); cam.lookAt(e.x, e.y + 85 * up, e.z); const eye = [{ s: q.s0 + 40, x: cam.position.x, z: cam.position.z, id: 0 }]; for (let i = 0; i < 30; i++) W.update(1 / 30, 20 + at + (i - 30) / 30, eye); W.sky.position.copy(cam.position); R.render(W.scene, cam); x.drawImage(R.domElement, (n % 2) * 600, Math.floor(n / 2) * 380); x.fillStyle = '#000'; x.fillText(`${style} ${at}`, (n % 2) * 600 + 6, Math.floor(n / 2) * 380 + 14); n++; await new Promise((r) => setTimeout(r, 0)); } }
  document.getElementById('snowSheet')?.remove(); sheet.style.cssText = 'position:fixed;left:0;top:0;width:1200px;z-index:2147483647'; document.body.append(sheet); R.dispose(); return n;
}
