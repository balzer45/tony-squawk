// Dev check for /?debug: race through every portal of a tour and measure flicker. Used from the browser console; not part of the game.
import { tourist } from '/test/tour-look.js';
import { install } from '/test/browser-harness.js';
import { flashCheck } from '/test/flash-check.js';
let H; export const X = tourist();
export const cross = (k, { from = -150, secs = 4.5, bare = false } = {}) => { const g = window.__game, T = g.track, t = T.legs[k]; H ??= install(1); document.querySelector('[data-do=resume]')?.click(); g.ses.worlds[k].portals.forEach((p) => { p.group.visible = !bare; });
  X.put(k, t.goal + from); const b = g.sim.locals()[0]; b.vx = Math.sin(b.psi) * 38; b.vz = Math.cos(b.psi) * 38; X.go(0.15); let at = 0; const was = g.sim.time, r = flashCheck(g, { ...H, run: (...a) => { H.run(...a); if (!at && b.leg > k) at = g.sim.time - was; } }, { seconds: secs }); return r.worstBlock < 0.2 ? r.worstBlock : [r.worstBlock, r.where.join(), `worst at ${r.when} s, crossed at ${at.toFixed(2)} s`]; };
/** Every portal of a tour: [leg, 'from > to', flicker]. A pass is under 0.25. */
export const tour = async (seed, o) => { await X.start(seed); X.go(3.5); const L = window.__game.track.legs; return L.slice(0, -1).map((t, k) => [`${t.biome}:${t.layout} > ${L[k + 1].biome}:${L[k + 1].layout}`, cross(k, o)]); };
