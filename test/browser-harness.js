// Dev helper for /?debug: emulates up to four Sony pads and drives every human bird with a stand-in AI.
import { AIDriver } from '/src/sim/AIDriver.js';
import { AI_DATA } from '/src/core/data.js';
export function install(n = 2) {
  const G0 = window.__game; let hold = false; const g = new Proxy(G0, { get: (o, k) => (k === 'tick' && hold ? () => {} : typeof o[k] === 'function' ? o[k].bind(o) : o[k]) }), mk = (index, id) => { const p = { index, id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })), rumbles: 0 };
    p.vibrationActuator = { playEffect: () => (p.rumbles++, Promise.resolve()), reset: () => Promise.resolve() }; return p; };
  const pads = [0, 1, 2, 3].slice(0, n).map((i) => mk(i, i % 2 ? 'Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 09cc)' : 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'));
  navigator.getGamepads = () => pads; const brains = new Map();
  const set = (p, b, v) => { pads[p].buttons[b] = { pressed: v > 0.1, value: +v }; }, inv = (v) => (v ? Math.sign(v) * (0.12 + 0.85 * Math.abs(v) ** (1 / 1.5)) : 0);
  const press = (p, b) => { set(p, b, 1); g.tick(1 / 60, performance.now() / 1000); set(p, b, 0); g.tick(1 / 60, performance.now() / 1000); };
  const clear = () => pads.forEach((p, i) => { p.axes[0] = p.axes[1] = 0; for (let b = 0; b < 18; b++) set(i, b, 0); });
  const drive = (dt, arch, corner) => { for (const r of g.sim.locals()) { if (brains.get(r.human)?.r !== r) brains.set(r.human, { r, ai: new AIDriver(AI_DATA.archetypes[arch], { corner, pace: 1, reaction: 0.1, wobble: 0.3 }, r.key) }); const o = brains.get(r.human).ai.control(r, g.sim, dt), i = r.human; pads[i].axes[0] = inv(o.steer); pads[i].axes[1] = -o.pitch; set(i, 7, o.throttle); set(i, 6, o.brake); set(i, 5, o.drift ? 1 : 0); set(i, 0, o.boost ? 1 : 0); } };
  const run = (secs, { arch = 'drifter', corner = 0.9, until, dt = 1 / 30 } = {}) => { let t = 0; for (; t < secs && g.state === 'race'; t += dt) { drive(dt, arch, corner); g.tick(dt, performance.now() / 1000); if (until?.()) break; } if (g.state !== 'race') clear(); return +t.toFixed(1); };
  // Party: the rivals' own brain, sent through the emulated pads as real stick and button input.
  const minds = new Map(), playParty = (secs, { dt = 1 / 60, until } = {}) => { let t = 0; for (; t < secs && g.state === 'race'; t += dt) { const s = g.sim; for (const b of s.locals()) { const i = b.human, p = pads[i]; if (s.phase !== 'play') { p.axes.fill(0); set(i, 0, 0); set(i, 1, 0); set(i, 7, 0); continue; }
      let o = minds.get(b); if (!o || (o.t -= dt) <= 0) { o = { ...s.game.bot(s, b), t: 0.1 }; minds.set(b, o); } b.mind.inp = o; b.skill = 0.8; const L = s.game.live ? { ...o, ...s.game.live(s, b, dt) } : o, S = Math.sin(b.view), C = Math.cos(b.view), wx = L.wx ?? 0, wz = L.wz ?? 0, k = Math.max(1, Math.hypot(wx, wz)); const mx = L.mx ?? (-C * wx + S * wz) / k, my = L.my ?? (S * wx + C * wz) / k;
      p.axes[0] = inv(mx); p.axes[1] = -inv(my); set(i, 0, L.jump ? 1 : 0); set(i, 1, L.dash ? 1 : 0); set(i, 7, L.fire || (s.game.sprint && b.wind > 0.3) ? 1 : 0); set(i, 6, L.sights || L.block ? 1 : 0); set(i, 2, L.reload || L.light ? 1 : 0); set(i, 3, L.side || L.heavy ? 1 : 0); set(i, 5, L.lobs ? 1 : 0); set(i, 11, L.peck ? 1 : 0); if (s.notes) for (const [l, btn] of [14, 13, 12, 15].entries()) set(i, btn, s.notes.some((n) => n.lane === l && Math.abs(n.t - s.time) < 0.02) ? 1 : 0); }
    g.tick(dt, performance.now() / 1000); if (until?.()) break; } if (g.state !== 'race') clear(); return +t.toFixed(1); };
  /** LAN: hold the pads in real time while the page runs itself. Birds are read from the screen, so a guest steers by what it sees. */
  let hands = 0; const auto = (on = true, arch = 'drifter', corner = 0.9) => { clearInterval(hands); if (!on) return clear(); hands = setInterval(() => { if (g.state !== 'race') return clear(); if (!g.ses.party) drive(1 / 60, arch, corner); else { const t = g.tick; hold = true; playParty(1 / 61); hold = false; } }, 16); };
  const party = (ids, n) => { g.party.rules.players = n; g.party.open(); g.party.begin(ids); document.querySelector('[data-do=play]').click(); };
  const fps = async (n = 90) => { const ts = []; await new Promise((ok) => { const f = (t) => (ts.push(t), ts.length > n ? ok() : requestAnimationFrame(f)); requestAnimationFrame(f); }); return +(1000 * (ts.length - 1) / (ts.at(-1) - ts[0])).toFixed(1); };
  pads.forEach((_, i) => press(i, 3)); (g.input ?? g.ses?.input)?.slots.forEach((s, i) => { s.index = i < n ? i : -1; });   // a real pad may have sat down first
  return { pads, set, press, clear, run, fps, g, party, playParty, auto };
}
