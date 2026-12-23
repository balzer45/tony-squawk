// Helpers for looking at a hangout in the browser during development: a contact sheet, a full save, and ways to stand somewhere.
import { install } from './browser-harness.js';
export async function look(pads = 1) {
  const G = window.__game, H = install(pads), W = window; W.H = H; G.settings.sound = false;
  W.sheet = (n, crop) => { let c = document.getElementById('sheet'); if (!c) { c = document.createElement('canvas'); c.id = 'sheet'; c.width = 1280; c.height = 800; c.style.cssText = 'position:fixed;inset:0;z-index:99;width:1280px;height:800px'; document.body.append(c); } const g = c.getContext('2d'), x = (n % 2) * 640, y = (n >> 1) * 400; for (const id of ['#gl', '#hud']) { const s = document.querySelector(id), k = s.width / innerWidth, [a, b, w, h] = crop ?? [0, 0, 1280, 800]; g.drawImage(s, a * k, b * k, w * k, h * k, x, y, 640, 400); } };
  const { newSave } = await import('/src/game/Save.js'), sv = newSave(); for (const L of G.C.LEAGUES) for (const e of L.events) sv.events[e.id] = { runs: 1, best: 1, won: 1 }; G.save = sv; G.S.catchUp(sv); W.sv = sv;
  W.go = (secs, f) => { for (let i = 0; i < secs * 60; i++) { f?.(i); H.g.tick(1 / 60, performance.now() / 1000); } };
  W.at = (li, x, z, yaw) => { G.hang.open(li); W.go(4.6); return W.put(x, z, yaw); }; W.put = (x, z, yaw = 0, i = 0) => { const b = G.sim.birds[i]; G.sim.spawnAt(b, x, z, yaw); b.view = yaw; b.tilt = 0.2; W.go(0.1); G.ses.eyes[i].on = false; W.go(0.4); return b; };
  W.meet = (key) => { const n = G.sim.folk.find((f) => f.key === key); W.put(n.x - 1.8, n.z - 0.8); H.press(0, 2); W.go(2.4); }; W.last = () => { const b = G.sim.birds[0]; while (b.talk && b.talk.i < b.talk.lines.length - 1) { H.press(0, 2); W.go(2.4); } };
}
