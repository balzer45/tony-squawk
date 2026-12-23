// Dev helper for /?debug: pictures of the war while it happens. Used from the browser console; not part of the game.
import * as THREE from 'three';
import { bombs, strafes } from '../src/track/war.js';
export function install(H) {
  const g = window.__game, out = document.createElement('canvas'), cx = out.getContext('2d'); out.width = 1500; out.height = 940; out.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:99999;background:#000';
  let view = null; const hook = () => { const s = g.ses; if (s.hooked) return; s.hooked = true; const panes = s.panes.bind(s), up = s.world.update.bind(s.world); s.panes = (...a) => { const p = panes(...a); if (view) { const c = new THREE.PerspectiveCamera(view.fov ?? 66, innerWidth / innerHeight, 0.3, 1400); c.position.set(...view.p); c.lookAt(...view.at); c.updateMatrixWorld(); p[0].camera = c; p[0].before = () => s.world.focus({ x: view.at[0], y: 0, z: view.at[2] }, c); return p.slice(0, 1); } return p; }; s.world.update = (dt, t, eyes) => up(dt, t, view ? [{ x: view.at[0], y: view.at[1], z: view.at[2] }] : eyes); };
  const P = (s, d, h) => { const t = g.track, c = t.sample(s); return [c.x - Math.cos(c.psi) * d, t.heightAt(s, d) + h, c.z + Math.sin(c.psi) * d]; }, now = () => g.sim.time;
  /** Run until find() returns something, up to secs. */
  const until = (find, secs = 20) => { for (let t = 0; t < secs; t += 0.05) { const r = find(); if (r) return r; H.run(0.05); } return null; };
  const list = []; const snap = (name) => { list.push([name, Object.assign(document.createElement('canvas'), { width: 500, height: 313 })]); list.at(-1)[1].getContext('2d').drawImage(document.querySelector('#gl'), 0, 0, 500, 313); };
  const show = (cols = 3) => { document.body.append(out); cx.fillRect(0, 0, 1500, 940); list.forEach(([n, c], i) => { const x = (i % cols) * 500, y = Math.floor(i / cols) * 313; cx.drawImage(c, x, y); cx.fillStyle = '#000'; cx.fillRect(x, y, 190, 20); cx.fillStyle = '#fff'; cx.font = '14px sans-serif'; cx.fillText(n, x + 5, y + 15); }); list.length = 0; };
  return { P, until, snap, show, off: () => { out.remove(); view = null; },
    bomb() { hook(); view = null; const b = until(() => bombs(g.track, now()).find((q) => q.u > -1.6 && q.u < -1.2 && q.s > 60)); view = { p: P(b.s - 24, b.d * 0.4, 5), at: P(b.s, b.d, 3.5) }; const u = () => bombs(g.track, now()).find((q) => q.id === b.id)?.u ?? 9; for (const [n, t] of [['marked', -0.9], ['falling', -0.25], ['blast', 0.2], ['smoke', 0.8], ['crater', 2.6]]) { until(() => u() >= t, 6); snap(n); } view = null; return b; },
    strafe() { hook(); view = null; const q = until(() => strafes(g.track, now()).find((k) => k.u < -1.2), 25), s0 = q.s + q.dir * 170; view = { p: P(s0 + q.dir * 14, 6, 4.5), at: P(s0 - q.dir * 40, q.d, 7) }; const cur = () => strafes(g.track, now()).find((k) => k.i === q.i && k.k === q.k); for (const [n, d] of [['strafe, coming', 100], ['strafe, near', 45], ['strafe, here', 8]]) { until(() => { const c = cur(); return !c || (s0 - c.s) * q.dir < d; }, 8); snap(n); } view = null; return q; },
    look(name, p, at, fov) { hook(); view = { p, at, fov }; H.run(0.6); snap(name); view = null; } };
}
