// Dev helper for /?debug: a LAN campaign in two windows. K = await (await import('/test/camp-check.js')).camp(['Jeans', 'Flo']); then K.host() or K.join(address).
import { side } from '/test/lan-check.js';
export async function camp(names, { won = 0, bucks = 0, up = 0 } = {}) {
  const G = window.__game, L = await side({ crew: names.length }), { newSave } = await import('/src/game/Save.js'), sv = newSave(); window.errs = []; addEventListener('error', (e) => errs.push(`${e.message} ${e.filename?.split('/').pop()}:${e.lineno}`)); addEventListener('unhandledrejection', (e) => errs.push(String(e.reason)));
  sv.crew = names.length; names.forEach((n, i) => { sv.players[i].name = n; sv.players[i].bucks = bucks; sv.players[i].joined = true; for (const k in sv.players[i].upgrades) sv.players[i].upgrades[k] = up; });
  for (const l of G.C.LEAGUES.slice(0, won)) for (const e of l.events) sv.events[e.id] = { runs: 1, best: 1, won: 1 }; if (won) G.S.catchUp(sv); G.save = sv;
  const panel = () => document.querySelector('#panel').innerText.replace(/\s+/g, ' ').slice(0, 260), click = (act, arg) => { const b = document.querySelector(`[data-do="${act}"]${arg === undefined ? '' : `[data-arg="${arg}"]`}`); b?.click(); return !!b; };
  /** Press Next, or the second answer, until no scene is up. */
  const talk = async (secs = 60) => { const said = [], end = performance.now() + secs * 1000; let last = ''; while (performance.now() < end && (G.state === 'scene' || G.state === 'waiting')) { const t = document.querySelector('.say .line')?.getAttribute('aria-label'); if (t && t !== last) said.push((last = t).slice(0, 40)); if (!click('pick', 'b')) click('next'); await L.wait(120); } return said; };
  const at = () => ({ state: G.state, place: G.lan.camp.place, ctx: G.ses?.ctx, parked: !!G.parked, call: document.querySelector('#call').hidden ? null : document.querySelector('#call').textContent, errs, panel: panel(), birds: (G.parked ?? G.ses)?.sim.birds?.map((b) => `${b.name}:${b.human}:${b.x.toFixed(1)},${b.z.toFixed(1)}`), bucks: G.save.players.slice(0, 2).map((p) => p.bucks) });
  /** Put a bird somewhere. Only the host can. */
  const put = (i, x, z) => { const s = (G.parked ?? G.ses).sim; s.spawnAt(s.birds[i], x, z, 0); };
  /** Hold one button on pad p for a moment, in real time. */
  const frames = async (n) => { for (; n > 0; n--) await new Promise(requestAnimationFrame); };   // a window that just came to the front draws nothing for a moment
  const tap = async (p, b) => { await frames(3); L.H.set(p, b, 1); await frames(8); L.H.set(p, b, 0); await frames(8); };
  const walk = async (p, x, y, ms) => { L.H.pads[p].axes[0] = x; L.H.pads[p].axes[1] = y; await L.wait(ms); L.H.pads[p].axes[0] = L.H.pads[p].axes[1] = 0; };
  return { G, L, panel, click, talk, at, put, tap, walk, wait: L.wait, start: async () => { G.lan.prefs.play = 'campaign'; G.lan.lobby(); click('start'); await L.wait(700); }, host: L.host, join: L.join };
}
