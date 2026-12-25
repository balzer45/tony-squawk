// Look at the Christmas dressing on one page. In the browser console, with ?debug&season=xmas in the address:
//   const Y = await import('/test/yule-look.js'); await Y.worlds(['salt', 'fire']); await Y.hubs([0, 1]); await Y.games(['hoops'])
import * as THREE from 'three';
import { open } from './gfx-moments.js';
import { run } from './gfx-look.js';
const g = () => window.__game, nap = (ms = 0) => new Promise((ok) => setTimeout(ok, ms));
let cv, n = 0, cols = 3, rows = 3;
export function page(c = 3, r = 3) { document.querySelector('#sheet')?.remove(); cols = c; rows = r; n = 0; cv = document.createElement('canvas'); cv.width = 1920; cv.height = 1080; cv.id = 'sheet'; cv.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;z-index:9999;background:#000'; document.body.append(cv); }
export function snap(label, both = false) { const c = cv.getContext('2d'), w = cv.width / cols, h = cv.height / rows, x = (n % cols) * w, y = Math.floor(n / cols) * h; for (const s of both ? [g().renderer.domElement, document.querySelector('#hud')] : [g().renderer.domElement]) if (s) c.drawImage(s, x, y, w, h); c.fillStyle = '#000'; c.fillRect(x, y, 190, 20); c.fillStyle = '#fff'; c.font = '15px sans-serif'; c.fillText(label, x + 4, y + 15); n++; }
/** One picture of what is open now, from eye to look. */
export function shot(label, eye3, look, fov = 66) {
  const ses = g().ses, W = ses.world, P = g().post, rest = Array.from({ length: 4 }, () => ({ mx: 0, my: 0, ax: 0, ay: 0, taps: [] })), ps = ses.panes('horizontal', 1 / 30, innerWidth, innerHeight, rest, true), key = Object.keys(ps[0]).find((k) => ps[0][k]?.isCamera), eye = ps[0][key];
  if (eye3) { eye.up.set(0, 1, 0); eye.position.set(...eye3); eye.lookAt(...look); eye.fov = fov; eye.updateProjectionMatrix(); eye.updateMatrixWorld(); (W.sky ?? ses.sky)?.position.copy(eye.position); (W.sky ?? ses.sky)?.updateMatrixWorld(); } P.cut?.(); P.dt = 1 / 60; for (let i = 0; i < 2; i++) P.render(W.scene, [ps[0]]); snap(label);
}
/** Each world from the road. */
export async function worlds(list, seed = 'YULE', per = 2) {
  page(per === 2 ? 4 : 3, per === 2 ? Math.ceil(list.length / 2) : 3); const out = [];
  for (const b of list) { await open(`${b.toUpperCase()}/${seed}/40S`); const { track: t, renderer: R } = g(); for (let i = 0; i < per; i++) { const s = t.L - 14 + (i * t.L) / 2.7, a = t.sample(s), e = t.sample(s + 45); shot(`${b} ${i}`, [a.x, a.y + 5, a.z], [e.x, e.y + 3.5, e.z]); } out.push(`${b} ${R.info.render.calls} calls ${Math.round(R.info.render.triangles / 1000)}k`); }
  return out;
}
/** Hangouts by number: the view on arrival, the tree from nearby, and one from above. */
export async function hubs(list) {
  const { look } = await import('./hang-look.js'); window.requestAnimationFrame = () => 0; Object.defineProperty(document, 'hidden', { get: () => false, configurable: true }); await nap(60); if (!window.at) await look(1); page(3, list.length); const out = [];
  for (const li of list) { g().hang.open(li); window.go(4.6); const { ses } = g(), P = ses.place, T = ses.sim.solids.filter((o) => o.skin === 'yule'), t = T[0], [sx, sz] = P.start, a = Math.atan2(t.x - sx, t.z - sz); shot(P.id, [sx, 4.2, sz - 4], [t.x * 0.5, 3.5, sz + 22]); shot('tree', [t.x - Math.sin(a) * 11, 3.4, t.z - Math.cos(a) * 11], [t.x, 4.8, t.z]); const q = T[1]; shot('small', [q.x - Math.sin(a) * 6, 2.8, q.z - Math.cos(a) * 6], [q.x, 1.3, q.z]); out.push(`${P.id} ${T.length} hats ${ses.folk.filter((f) => f.m.santa).length}/${ses.folk.length} mine ${ses.models.filter((m) => m.santa).length}`); }
  return out;
}
/** Minigames and boards as the menu pictures name them: 'game-bowl', 'map-docks', 'board-…', 'stock-…', 'grand-…'. The view a player has. */
export async function games(list, c = 4, santa = 0) {
  const { make } = await import('./gfx-previews.js'), rest = () => Array.from({ length: 4 }, () => ({ mx: 0, my: 0, ax: 0, ay: 0, taps: [] })); window.requestAnimationFrame = () => 0; page(c, Math.ceil(list.length / c)); const out = [];
  for (const key of list) { try { const t0 = performance.now(), [s, n0] = make(g(), key), ms = Math.round(performance.now() - t0), n = Math.min(n0, 330); s.ctx = 'attract'; let ps; for (let i = 0; i < n; i++) { s.tick(1 / 60, i / 60, rest(), true); if (i % 2 === 0 || i > n - 20) ps = s.panes('horizontal', 1 / 30, innerWidth, innerHeight, rest(), true); }
    const P = g().post; if (santa) { const { SantaFlight } = await import('/src/render/sleigh.js'), F = new SantaFlight({ lips: new Map() }); F.ses = s; F.t = 1.2 + 6 * santa; F.side = n % 2 ? 1 : -1; F.called = true; ps = F.fly(s, ps, 0.001, true); } P.cut(); P.dt = 1 / 60; for (let i = 0; i < 2; i++) P.render(s.world.scene, ps); snap(key); s.dispose?.(); out.push(`${key} ${ms}ms`); } catch (e) { out.push(`${key} FAILED ${e.stack?.split('\n').slice(0, 2).join(' ')}`); } await nap(); }
  return out;
}
export { run, nap, g };
