// Dev helper for /?debug: one side of a LAN test. L = await (await import('/test/lan-check.js')).side({ crew: 2 }); then L.host() or L.join('127.0.0.1:5190')
import { install } from '/test/browser-harness.js';
export async function side({ crew = 1 } = {}) {
  const g = window.__game, H = install(crew), wait = (ms) => new Promise((r) => setTimeout(r, ms)); g.audio.enabled = false; g.lan.prefs.crew = crew; g.lan.open();
  /** Watch own birds for a while: how evenly they move on screen, how far they are from the host's truth, and how much input is still in the air. */
  const watch = async (secs = 5) => {
    const jumps = [], lag = [], off = []; let was = null, n = 0; const end = performance.now() + secs * 1000, t0 = performance.now();
    await new Promise((ok) => { const f = () => { const ses = g.ses, w = ses?.wire; if (ses?.view && g.state === 'race') { n++; const s = ses.sim, b = s.locals()[0]; if (b) { const v = ses.view[b.id], now = ses.world.t ?? performance.now(); if (was && !b.stun) { const dt = (performance.now() - was.at) / 1000, d = Math.hypot(v.x - was.x, v.z - was.z), sp = Math.hypot(b.vx, b.vz); if (dt < 0.05 && sp > 3) jumps.push(Math.abs(d - sp * dt)); } was = { x: v.x, z: v.z, at: performance.now() }; if (w?.guest) { lag.push(w.queue.at(-1)?.c - w.play || 0); off.push(w.n - w.ack); } } } performance.now() < end ? requestAnimationFrame(f) : ok(); }; requestAnimationFrame(f); });
    const q = (a, p) => (a.length ? +a.sort((x, y) => x - y)[Math.floor((a.length - 1) * p)].toFixed(3) : null); return { fps: Math.round(n / ((performance.now() - t0) / 1000)), unevenMedian: q(jumps, 0.5), uneven95: q(jumps, 0.95), delayMs: Math.round((q(lag, 0.5) ?? 0) * 1000), inFlight: q(off, 0.5), phase: g.sim?.phase, time: g.sim?.time };
  };
  return { H, wait, watch, host: async () => { await g.lan.host(); await wait(600); return g.lan.role; }, join: async (a) => { g.lan.join(a); await wait(1200); return g.lan.role; }, board: () => (g.sim.racers ?? g.sim.birds).map((r) => `${r.name}:${r.human}:${Math.round(r.dist ?? r.score)}`) };
}
/** For /test/lan-check.js itself: two computers side by side in one page. Returns the two windows with their sides ready. */
export async function pair(crews = [1, 1], port = 5190) {
  document.body.innerHTML = crews.map(() => '<iframe src="/?debug" style="width:640px;height:760px;border:0"></iframe>').join(''); const W = [...document.querySelectorAll('iframe')].map((f) => f.contentWindow), wait = (ms) => new Promise((r) => setTimeout(r, ms)); for (let i = 0; i < 100 && !W.every((w) => w.__game?.lan); i++) await wait(100);
  const L = []; for (const [i, w] of W.entries()) L.push(await w.eval(`import('/test/lan-check.js').then((m) => m.side({ crew: ${crews[i]} }))`)); await L[0].host(); await L[1].join(`127.0.0.1:${port}`); return { W, L, wait, buttons: () => W.map((w) => [...w.document.querySelectorAll('.panel [data-do]')].filter((b) => b.offsetParent).map((b) => b.dataset.do).slice(0, 14)), click: (i, d) => W[i].document.querySelector(`[data-do="${d}"]`)?.click() };
}
