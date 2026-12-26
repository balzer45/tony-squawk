// A look at the jump between two worlds of a Grand Tour, in the browser console with ?debug in the address:
//   const A = await import('/test/gfx-warp.js'); await A.film('GRAND TOUR code or seed', [2.6, 2.4, 0.1, -0.1]); then show() of gfx-yeti.js draws the sheet
// marks: seconds to the end of the jump, falling. More than 2.3 is before it begins, below 0 is after it.
import { WARP } from '/src/track/tour.js';
import { AIDriver } from '/src/sim/AIDriver.js';
import { AI_DATA } from '/src/core/data.js';
import { prepare } from './gfx-flicker.js';
export let shots = []; export const state = { doing: 'nothing' };
export async function film(code, marks, { players = 1, leg = 0, d = 3, mode = 0, wide = 800 } = {}) {
  prepare(); shots = []; state.doing = 'running'; try {
    const G = window.__game; Object.assign(G.quick, { bots: false, league: 1, laps: 1, players, mode: 'tour' }); G.startQuick({ code }); let clock = performance.now() / 1000; const T = (dt) => { clock += dt; G.tick(dt, clock); }; for (let i = 0; i < 400 && !G.sim?.humans().length; i++) { await new Promise((r) => setTimeout(r, 25)); T(1 / 60); }
    const sim = G.sim, S = G.ses, r = sim.humans()[0], L = sim.track.legs; while (sim.phase === 'countdown') T(1 / 30); S.camOf(r).mode = mode; const c = L[leg].sample(L[leg].goal - 70);
    Object.assign(r, { leg, s: L[leg].goal - 70, d, dist: sim.track.starts[leg + 1] - 70, x: c.x - Math.cos(c.psi) * d, z: c.z + Math.sin(c.psi) * d, y: L[leg].heightAt(L[leg].goal - 70, d), psi: c.psi, vx: Math.sin(c.psi) * 42, vz: Math.cos(c.psi) * 42 }); S.camOf(r).snap();
    const ai = new AIDriver(AI_DATA.archetypes.technical, AI_DATA.leagues[1], r.key), was = sim.step; sim.step = (inp, dt = 1 / 120) => { const k = r.warp > 0 ? {} : ai.control(r, sim, dt); return was.call(sim, Object.assign([...inp], { [r.human]: { ...inp[r.human], ...k } }), dt); };
    let next = 0, t = WARP + 1.9, gone = null; for (let n = 0; next < marks.length && n < 600; n++) { T(1 / 60); if (r.warp > 0) t = r.warp; else if (r.leg > leg) { gone ??= sim.time; t = gone - sim.time; } else t = WARP + (L[leg].goal - r.s) / Math.max(10, r.speed); if (t <= marks[next]) { const c = Object.assign(document.createElement('canvas'), { width: wide, height: wide * 0.633 }); c.getContext('2d').drawImage(G.renderer.domElement, 0, 0, c.width, c.height); shots.push([c, `${t.toFixed(3)} s, leg ${r.leg}`]); next++; } }
    state.doing = 'done'; } catch (e) { state.doing = e.stack; }
}
