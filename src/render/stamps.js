// The golden stamps of a Grand Tour run: three to a world, big enough to see from the last bend, small enough to see past. They turn, they shine, and whoever picks one up leaves it rising and fading.
import * as THREE from 'three';
import { canvas } from '../party/setkit.js';

const W = 2.05, H = 2.5, TEETH = [7, 9];
/** A stamp with its perforated edge. */
function shape() {
  const s = new THREE.Shape(), [nx, ny] = TEETH, side = (x0, y0, x1, y1, n) => { const dx = (x1 - x0) / n, dy = (y1 - y0) / n, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx), r = l * 0.27; for (let i = 0; i < n; i++) { const cx = x0 + dx * (i + 0.5), cy = y0 + dy * (i + 0.5); s.lineTo(cx - Math.cos(a) * r, cy - Math.sin(a) * r); s.absarc(cx, cy, r, a + Math.PI, a, true); } s.lineTo(x1, y1); };
  s.moveTo(-W / 2, -H / 2); side(-W / 2, -H / 2, W / 2, -H / 2, nx); side(W / 2, -H / 2, W / 2, H / 2, ny); side(W / 2, H / 2, -W / 2, H / 2, nx); side(-W / 2, H / 2, -W / 2, -H / 2, ny); return s;
}
const face = () => canvas(256, 312, (g, w, h) => {
  g.fillStyle = '#ffe9a0'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb31a'; g.fillRect(26, 26, w - 52, h - 52); g.strokeStyle = '#a4460a'; g.lineWidth = 7; g.strokeRect(38, 38, w - 76, h - 76);
  g.save(); g.translate(w / 2, h * 0.45); for (let i = 0; i < 16; i++) { g.rotate(Math.PI / 8); g.fillStyle = i % 2 ? '#fff3c4' : '#ff7a14'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-10, -72); g.lineTo(10, -72); g.fill(); } g.fillStyle = '#c2185b'; g.beginPath(); g.arc(0, 0, 34, 0, 7); g.fill(); g.fillStyle = '#fff3c4'; g.beginPath(); g.arc(0, 0, 22, 0, 7); g.fill(); g.restore();
  g.fillStyle = '#8a2a0a'; g.font = '900 34px "Arial Rounded MT Bold",system-ui,sans-serif'; g.textAlign = 'center'; g.fillText('1971', w / 2, h - 54);
});

export class Stamps {
  /** sim: the race. leg: which world these stand in. */
  constructor(sim, leg, particles) {
    this.sim = sim; this.group = new THREE.Group(); this.particles = particles; const geo = new THREE.ExtrudeGeometry(shape(), { depth: 0.09, bevelEnabled: false }).translate(0, 0, -0.045), uv = geo.attributes.uv, p = geo.attributes.position; for (let i = 0; i < uv.count; i++) uv.setXY(i, p.getX(i) / W + 0.5, p.getY(i) / H + 0.5);
    const map = face(), gold = new THREE.MeshBasicMaterial({ map, fog: false }), light = new THREE.MeshBasicMaterial({ color: '#ffd23a', transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false }), shaft = new THREE.CylinderGeometry(0.2, 0.45, 34, 12, 1, true).translate(0, 17, 0);
    this.list = sim.stamps.flatMap((q, i) => { if (q.leg !== leg) return []; const g = new THREE.Group(), m = new THREE.Mesh(geo, gold), b = new THREE.Mesh(shaft, light); g.position.set(q.x, q.y, q.z); m.castShadow = true; g.add(m, b); this.group.add(g); return [{ i, g, m, b, gone: q.by >= 0 ? 1 : 0 }]; });
  }
  update(dt, time) {
    for (const o of this.list) {
      const q = this.sim.stamps[o.i], had = o.gone; if (q.by >= 0) o.gone = Math.min(1, o.gone + dt / 0.7); if (!had && o.gone) this.particles.burst(q.x, q.y, q.z, 40, [0xffd23a, 0xfff3c4, 0xff7a14], 8, 0.9, 5);
      o.g.visible = o.gone < 1; if (!o.g.visible) continue; const k = o.gone; o.m.rotation.y = time * 1.9 + o.i * 1.3 + k * 14; o.m.position.y = Math.sin(time * 2.4 + o.i) * 0.12 + k * 4; o.m.scale.setScalar(1 - k * k); o.b.visible = !k;
    }
  }
}
