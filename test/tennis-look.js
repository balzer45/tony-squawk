// Dev helper for /?debug: a tennis match on a given court. await tennis({ court: 'clay' }, players); until((s) => s.play === 'live', 1); sheet(0)
import { install } from './browser-harness.js';
export async function tennis(opt = {}, players = 1) {
  const G = window.__game, W = window, H = (W.H ??= install(players)); G.settings.sound = false;
  W.sheet = (n) => { let c = document.getElementById('sheet'); if (!c) { c = document.createElement('canvas'); c.id = 'sheet'; c.width = 1920; c.height = 1200; c.style.cssText = 'position:fixed;inset:0;z-index:99;width:100vw;height:100vh'; document.body.append(c); } const g = c.getContext('2d'); for (const id of ['#gl', '#hud']) g.drawImage(document.querySelector(id), (n % 2) * 960, (n >> 1) * 600, 960, 600); };
  const D = (await import('/src/party/games.js')).GAMES.tennis; W.was ??= D.variant; D.variant = () => W.was({ tennis: { len: 'short', wild: true, two: true, ...opt } }); H.party(['tennis'], players);
  const { tennis: T } = await import('/src/party/tennis.js'), step = () => { const s = G.sim; for (const b of s.birds) if (b.human >= 0 && W.auto !== false) { b.skill = 0.85; const o = s.phase === 'play' ? T.bot(s, b) : {}, i = b.human; [['top', 0], ['slice', 1], ['flat', 2], ['lob', 3], ['save', 4], ['hot', 5]].forEach(([k, n]) => H.set(i, n, o[k] ? 1 : 0)); H.pads[i].axes[0] = -(o.wx ?? 0); H.pads[i].axes[1] = -(o.wz ?? 0); } H.g.tick(1 / 60, performance.now() / 1000); };
  W.until = (f, more = 0, most = 12) => { const s = G.sim; let n = 0; while (!f(s) && n++ < most * 60 && s.phase !== 'done') step(); for (let i = 0; i < more * 60; i++) step(); return [s.phase, s.play, s.pts.join(), s.games.join(), s.rally]; }; return G.sim.birds.length;
}
