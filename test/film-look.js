// Dev helper: a sheet of pictures from the films of a game. In the ?debug page: (await import('/test/film-look.js')).sheet(['game-tennis'], 'open') | 'big' | 'end'. It covers the page with the pictures.
import { make, nothing } from './gfx-previews.js';
import { HUD } from '../src/ui/HUD.js';
import { PartySession } from '../src/party/PartySession.js';
import * as C from '../src/game/Campaign.js';
import { cinema } from '../src/core/cinema.js';
const REST = () => Array.from({ length: 4 }, () => ({ mx: 0, my: 0, ax: 0, ay: 0, taps: [] }));
/** Four computer birds, for games that wait for the calls of a player. */
const bots = (g, id) => new PartySession(id, C.makeField('film', 4, 3).map((f) => C.toEntrant(f, 3, 'film')), { seed: window.filmSeed ?? 'film', skill: 0.8 }, { hud: { msg: [], w: 1280, h: 800, size: 1, say() {} }, audio: nothing(), input: { slots: [], poll() {} }, settings: { ...g.settings }, post: g.post });
export async function sheet(keys, what = 'open', { cols = 4, w = 400, h = 250, max = 9e4 } = {}) {
  cinema.on = true; const g = window.__game, out = [], cv = document.createElement('canvas'), at = { open: [0.5, 1.7, 2.6, 3.6], big: [0.3, 1.2, 2.2, -0.7], end: [1.3, 2.4, 3.6, 4.6] }[what]; cv.width = w * cols; cv.height = h * Math.ceil((keys.length * at.length) / cols); const c = cv.getContext('2d'); let n = 0;
  for (const key of keys) {
    const [s] = key.startsWith('bots-') ? [bots(g, key.slice(5))] : make(g, key); s.ctx = 'party'; const D = s.director, sim = s.sim; if (sim.racers) { sim.films = true; if (what === 'open') sim.open = 5.2; } let k = 0, i = 0, done = 0; const tick = () => { s.tick(1 / 60, k++ / 60, REST(), true); }, t0 = performance.now(), size = () => s.panes('horizontal', 1 / 60, innerWidth, innerHeight, REST(), true);
    const T = () => (what === 'end' ? s.idle : what === 'big' ? (sim.cine?.k === 'big' && sim.cine.wait <= 0 ? sim.cine.span - sim.cine.left : -1) : sim.cine ? sim.cine.span - sim.cine.left : sim.open !== undefined ? 5.2 - sim.open : -1);
    if (what === 'end') { sim.cines = 0; sim.cine = null; if (sim.open) sim.open = 0; while (sim.phase !== 'done' && k < max && performance.now() - t0 < 25000) { if (sim.phase === 'play' || sim.phase === 'racing') { for (let q = 0; q < 30 && sim.phase !== 'done'; q++) sim.step(REST()); for (const b of sim.birds ?? sim.racers) b.events.length = 0; if (sim.marks) sim.marks.length = 0; } tick(); } }
    if (what === 'big') { let q = 0; while (!(sim.cine?.k === 'big') && sim.phase !== 'done' && performance.now() - t0 < 70000) { if (sim.time < 0) sim.cine = null; for (let i = 0; i < 2 && !(sim.cine?.k === 'big'); i++) sim.step(REST()); for (const b of sim.birds) b.events.length = 0; sim.marks.length = 0; if (++q % 1 === 0) { s.snap?.(); s.build?.(1); s.director.keep(); } } }
    while (i < at.length && k < max + 3000 && performance.now() - t0 < 80000) { tick(); const ps = size(), want = at[i] < 0 ? (sim.cine?.span ?? 0) + at[i] : at[i], now = T(); if (what === 'big' && done && now < 0) break; if (now < want) continue; done = 1; i++; g.post.cut(); g.post.dt = 1 / 60; for (let q = 0; q < 2; q++) g.post.render(s.world.scene, ps); const v = g.renderer.domElement, x = (n % cols) * w, y = Math.floor(n / cols) * h, r = Math.max(w / v.width, h / v.height); n++; c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.drawImage(v, x + (w - v.width * r) / 2, y + (h - v.height * r) / 2, v.width * r, v.height * r); c.restore();
      const o = Object.assign(document.createElement('canvas'), { width: 1280, height: 800 }), H = new HUD(o); H.msg = []; if (sim.birds) s.hud = H; H.title = 'Pink Cup'; if (D.mode) (sim.birds ? D.hud(H, 1280, 800, 1) : D.hud(H)); c.drawImage(o, x, y, w, h); c.fillStyle = '#fff'; c.font = '13px sans-serif'; c.fillText(`${key} ${D.mode || 'none'} ${now.toFixed(1)}`, x + 6, y + 14); }
    if (i < at.length) out.push(`${key}: ${i} of ${at.length}, ${sim.phase} at ${sim.time.toFixed(0)}`); s.dispose?.();
  }
  document.querySelector('#sheet')?.remove(); const im = new Image(); im.id = 'sheet'; im.src = cv.toDataURL('image/jpeg', 0.85); im.style.cssText = 'position:fixed;left:0;top:0;width:100vw;z-index:9999'; document.body.append(im); return out;
}
