// A look at the avalanche of the frozen world, in the browser console with ?debug in the address:
//   const A = await import('/test/gfx-snow.js'); await A.film('FROZEN/AVA-9/60S', [-60, -5, 45, 110, 165, 205]); A.show()
// Drives a race with a stand-in at the pads and takes a picture at each distance into the slope. ride: does it go for the snow?
import { AIDriver } from '/src/sim/AIDriver.js';
import { AI_DATA } from '/src/core/data.js';
import { prepare } from './gfx-flicker.js';
export let shots = []; export const state = { doing: 'nothing' };
export async function film(code, marks, { ride = true, players = 1, style = 'map', bots = true } = {}) {
  prepare(); shots = []; state.doing = 'running'; try {
    const G = window.__game; Object.assign(G.quick, { bots, league: 1, laps: 1, players, mode: 'circuit', style }); G.startQuick({ code, biome: 'frozen' }); let clock = performance.now() / 1000; const T = (dt) => { clock += dt; G.tick(dt, clock); }; for (let i = 0; i < 80 && !G.sim; i++) { T(1 / 60); await new Promise((r) => setTimeout(r, 20)); }
    const sim = G.sim, r = sim.humans()[0], ai = new AIDriver(AI_DATA.archetypes.technical, AI_DATA.leagues[1], r.key), was = sim.step, set = ai.choice.set.bind(ai.choice); ai.choice.set = (k, v) => set(k, String(k).startsWith('snow') ? ride : v);
    sim.step = (inp, dt = 1 / 120) => { const k = ai.control(r, sim, dt); return was.call(sim, Object.assign([...inp], { [r.human]: { ...inp[r.human], ...k } }), dt); };
    const q = sim.track.moments.find((m) => m.kind === 'avalanche'); let next = 0, n = 0; while (next < marks.length && sim.time < 90) { T(1 / 30); n++; const x = r.s - q.s0; if (x >= marks[next] && x < 420) { const c = Object.assign(document.createElement('canvas'), { width: 800, height: 507 }); c.getContext('2d').drawImage(G.renderer.domElement, 0, 0, 800, 507); shots.push([c, `${marks[next]} m, d ${r.d.toFixed(1)}, ${r.speed.toFixed(0)} m/s, age ${(sim.time - sim.slides[0].t - 1.7 - x / 59).toFixed(1)}`]); next++; } if (n % 30 === 0) await new Promise((ok) => setTimeout(ok, 0)); }
    state.doing = 'done'; } catch (e) { state.doing = e.stack; }
}
export function show(cols = 2) { document.getElementById('snowSheet')?.remove(); const rows = Math.ceil(shots.length / cols), w = Math.floor(1200 / cols), h = Math.floor(760 / rows), d = Object.assign(document.createElement('canvas'), { width: 1200, height: 760, id: 'snowSheet' }), x = d.getContext('2d'); d.style.cssText = 'position:fixed;inset:0;z-index:2147483647'; shots.forEach(([c, t], i) => { const X = (i % cols) * w, Y = Math.floor(i / cols) * h, k = Math.max(w / c.width, h / c.height), sw = w / k, sh = h / k; x.drawImage(c, (c.width - sw) / 2, (c.height - sh) / 2, sw, sh, X, Y, w - 3, h - 3); x.fillStyle = '#000'; x.fillRect(X, Y, 230, 15); x.fillStyle = '#fff'; x.font = '12px sans-serif'; x.fillText(t, X + 3, Y + 12); }); document.body.append(d); }
