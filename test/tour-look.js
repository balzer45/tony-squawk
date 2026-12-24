// Dev helper for /?debug: stand anywhere on a Grand Tour and look. Used from the browser console; not part of the game.
export function tourist() {
  const g = window.__game, S = () => g.ses;
  /** Put every bird of this screen on leg k at s metres, facing the road. */
  const put = (k, s, only) => { const T = g.track, t = T.legs[k]; for (const r of only ? [S().sim.locals()[only - 1]] : S().sim.locals()) { const c = t.sample(s); Object.assign(r, { leg: k, s: ((s % t.L) + t.L) % t.L, d: 0, x: c.x, z: c.z, y: t.heightAt(s, 0), psi: c.psi, dist: T.starts[k] + s, vx: 0, vz: 0, vy: 0, speed: 0 }); } };
  const go = (secs, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) g.tick(dt, performance.now() / 1000); };
  /** shots: [[leg, metres before (minus) or after its portal], …], side by side. How it looks at speed, HUD and all. */
  const sheet = (shots, cols = 3) => {
    document.querySelector('#tour-sheet')?.remove(); const [gl, hud] = [document.querySelector('canvas'), document.querySelector('#hud')], w = 640, h = 400, c = document.createElement('canvas'); c.id = 'tour-sheet'; c.width = w * cols; c.height = h * Math.ceil(shots.length / cols); c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;object-fit:contain;background:#000;z-index:99'; const x = c.getContext('2d');
    shots.forEach(([k, s], i) => { const T = g.track, t = T.legs[k]; put(k, s < 0 ? t.goal + s : s); S().sim.locals().forEach((r) => { r.vx = Math.sin(r.psi) * 40; r.vz = Math.cos(r.psi) * 40; }); document.querySelector('[data-do=resume]')?.click(); go(s > 0 ? 0.5 : 0.12); x.drawImage(gl, (i % cols) * w, Math.floor(i / cols) * h, w, h); x.drawImage(hud, (i % cols) * w, Math.floor(i / cols) * h, w, h); });
    document.body.append(c); };
  return { sheet, put, go, start: async (seed, players = 1) => { const t = performance.now(); g.startQuick({ seed, mode: 'tour', players }); while (g.state !== 'race') await new Promise((r) => setTimeout(r, 20)); return Math.round(performance.now() - t); } };
}
