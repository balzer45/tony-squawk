// Mingo Kingdom on screen: whose turn it is, the die, where one can go, the question, and everybody's pins.
import { box, clock, four, heading, snug, words } from './quizHUD.js';
import { LANDS } from './quizPool.js';
import { HUB, PLACES, colorOf, givesPin, nameOf } from './kingdom.js';

const CREAM = '#fff3d1', INK = '#2a0d3f', GOLD = "#ffd21f", DOTS = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];
const die = (g, x, y, z, n, a) => { g.save(); g.translate(x, y); g.rotate(a); box(g, -z / 2, -z / 2, z, z, z * 0.2, '#ffffff', INK, z * 0.05); g.fillStyle = '#ff3f97'; for (const k of DOTS[n]) { g.beginPath(); g.arc(((k % 3) - 1) * z * 0.27, (Math.floor(k / 3) - 1) * z * 0.27, z * 0.095, 0, 7); g.fill(); } g.restore(); };
/** A pin: a round badge, hollow until it is won. */
const pin = (g, x, y, r, color, has) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = has ? color : '#3a1755'; g.fill(); g.lineWidth = r * 0.22; g.strokeStyle = has ? '#ffffff' : color; g.globalAlpha = has ? 1 : 0.55; g.stroke(); g.globalAlpha = 1; };

/** A number on every space the bird can go to, the same as on its phone. */
function numbers(H, s, w, h, u, cam) {
  const g = H.g; s.opts.forEach((id, i) => { const p = PLACES[id], on = i === s.pick, r = (on ? 25 : 19) * u; H.v3.set(p.x, id === HUB ? 5 : 0.4, p.z).project(cam); const x = ((H.v3.x + 1) / 2) * w, y = ((1 - H.v3.y) / 2) * h; g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = on ? '#ffffff' : INK; g.fill(); g.lineWidth = 4 * u; g.strokeStyle = on ? INK : colorOf(s, id); g.stroke(); g.font = `${r * 1.3}px "Arial Rounded MT Bold",system-ui`; g.textAlign = 'center'; g.fillStyle = on ? INK : '#ffffff'; g.fillText(`${i + 1}`, x, y + r * 0.46); });
}
export function kingdomHUD(H, ses, w, h, u, cam) {
  const g = H.g, s = ses.sim, st = s.stage, n = s.birds.length, L = LANDS[s.trip.set], T = (t, x, y, z, o) => H.text(t, x, y, z, o), b = s.birds[s.turn]; if (s.phase === 'countdown') return; g.textBaseline = 'alphabetic';
  const cw = Math.min(200 * u, (w - 24 * u) / n - 8 * u), x0 = w / 2 - ((cw + 8 * u) * n - 8 * u) / 2, cy = h - 72 * u;
  s.birds.forEach((o, i) => { const X = x0 + i * (cw + 8 * u), on = o === b && s.phase !== 'done'; box(g, X, cy, cw, 64 * u, 16 * u, INK, on ? GOLD : o.color, (on ? 5 : 2.5) * u); g.font = `${20 * u}px "Arial Rounded MT Bold",system-ui`; g.textAlign = 'center'; g.fillStyle = o.color; snug(g, o.name, X + cw / 2, cy + 25 * u, cw - 16 * u, 20 * u); const r = Math.min(9.5 * u, cw / 16), gap = r * 2.6; o.pins.forEach((has, k) => pin(g, X + cw / 2 + (k - 2.5) * gap, cy + 45 * u, r * (has && o.got === k && s.time - o.when < 1.6 ? 1.35 : 1), L[k][1], has)); });
  if (s.phase === 'done') return;
  if (s.line?.text) { g.font = `${32 * u}px "Arial Rounded MT Bold",system-ui`; const W = Math.min(w - 20 * u, g.measureText(s.line.text).width + 56 * u); box(g, w / 2 - W / 2, 10 * u, W, 50 * u, 25 * u, INK, s.line.color, 3 * u); T(s.line.text, w / 2, 46 * u, 32 * u, { align: 'center', color: s.line.color, max: W - 30 * u }); }
  const W = Math.min(w * 0.9, 1120 * u), X = (w - W) / 2, Y = 70 * u, B = Math.min(h * 0.56, 440 * u), note = (t, color = CREAM) => { g.font = `${26 * u}px "Arial Rounded MT Bold",system-ui`; const q = g.measureText(t).width + 44 * u; box(g, w / 2 - q / 2, cy - 62 * u, q, 46 * u, 23 * u, INK, color, 3 * u); T(t, w / 2, cy - 30 * u, 26 * u, { align: 'center', color }); };
  if (st === 'hand') { box(g, X + W * 0.15, Y + B * 0.2, W * 0.7, B * 0.45, 26 * u, INK, b.color, 6 * u); words(g, `${b.name}, it is your turn`, w / 2, Y + B * 0.36, W * 0.62, B * 0.2, 46 * u, b.color); words(g, 'Take the controller and press any button', w / 2, Y + B * 0.53, W * 0.62, B * 0.12, 26 * u, CREAM); return; }
  if (st === 'roll') { if (b.human >= 0) note(b.human > 3 ? `${b.name}: roll on your phone` : 'Press any button to roll', b.color); return; }
  if (st === 'dice') { const v = Math.min(1, (s.span - s.left) / 0.8); die(g, w / 2, h * 0.44 - Math.abs(Math.sin(v * 9)) * (1 - v) * 90 * u, 130 * u, v < 1 ? 1 + (Math.floor(v * 13) * 5) % 6 : s.die, (1 - v) * 7); return; }
  if (st === 'go' || st === 'walk') { die(g, X + 40 * u, 100 * u, 60 * u, s.die, 0); if (st === 'go' && s.opts[s.pick] !== undefined) { numbers(H, s, w, h, u, cam); const pin = givesPin(s, b, s.opts[s.pick]), bw = 330 * u, by = cy - 112 * u; box(g, 14 * u, by, bw, 92 * u, 22 * u, INK, colorOf(s, s.opts[s.pick]), 4 * u); words(g, `${s.pick + 1}: ${nameOf(s, s.opts[s.pick])}${pin ? ', for a pin' : ''}`, 14 * u + bw / 2, by + 46 * u, bw - 30 * u, 78 * u, 28 * u, pin ? GOLD : CREAM); if (b.human >= 0) clock(g, 14 * u, by - 18 * u, bw, u, s); } return; }
  if (st === 'subject') { const cwid = (W - 40 * u) / 3, ch = B * 0.3; box(g, X, Y, W, ch * 2 + 44 * u, 24 * u, INK); L.forEach(([name, color], i) => { const x = X + 10 * u + (i % 3) * (cwid + 10 * u), y = Y + 14 * u + Math.floor(i / 3) * (ch + 14 * u), on = i === s.pick; box(g, x, y, cwid, ch, 18 * u, color, on ? '#ffffff' : null, 7 * u); words(g, name, x + cwid / 2, y + ch * 0.42, cwid - 30 * u, ch * 0.6, 32 * u, INK); words(g, b.pins[i] ? 'You have this pin' : 'For a pin', x + cwid / 2, y + ch * 0.85, cwid - 30 * u, ch * 0.2, 19 * u, INK); }); return; }
  const q = s.q; if (!q || !['ask', 'tell', 'won'].includes(st) || (st === 'won' && s.winner < 0)) return; const color = L[q.land][1], open = st === 'ask';
  box(g, X, Y, W, B, 24 * u, 'rgba(42,13,63,.96)', q.last ? GOLD : color, 7 * u); heading(g, q.cat, w / 2, Y + 14 * u, W - 420 * u, 54 * u, u, color); T(q.last ? 'The last question' : q.pin ? 'For a pin' : 'To roll again', X + W - 24 * u, Y + 48 * u, 22 * u, { align: 'right', color: q.last || q.pin ? GOLD : CREAM });
  words(g, q.q, w / 2, Y + B * 0.3, W - 80 * u, B * 0.27, 44 * u, CREAM); four(g, X + W * 0.05, Y + B * 0.455, W * 0.9, B * 0.48, u, q.four.map((t, k) => [t, open ? '' : k === q.ok ? 'right' : k === b.pick ? 'wrong' : 'shut']));
  if (!open && q.page) T(`Source: ${/yesterland/.test(q.page) ? q.page : `Wikipedia, ${q.page}`}`, w / 2, Y + B - 8 * u, 15 * u, { align: 'center', color: '#c9a9dc' }); else if (b.human >= 0 && s.span < 1000) clock(g, X, Y + B + 8 * u, W, u, s);
}
