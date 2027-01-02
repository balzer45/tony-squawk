// Flamingolf on screen: the hole and the score, the wind, the meter, a little map, and the scorecard between holes.
import { Vector3 } from 'three';
import { CLUBS } from './golfBall.js';
import { clean, hole, overPar, toPar } from './golf.js';
import { FLAG, LIES } from './golfCourse.js';
import { sheetOf } from './hoopsHUD.js';

const CREAM = '#fff3d1', INK = '#2a0d3f', PLUM = '#5b2a7d', GOLD = '#ffd21f', MINT = '#7ff5c0', ROSE = '#ff9a8a', PINK = '#ffc9e3', FONT = '"Arial Rounded MT Bold",system-ui', v3 = new Vector3();
const box = (g, x, y, w, h, r, a = 0.9) => { g.globalAlpha = a; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.globalAlpha = 1; };
const put = (g, t, x, y, z, c = CREAM, align = 'left', most) => { g.font = `${z}px ${FONT}`; g.textAlign = align; g.fillStyle = c; g.fillText(t, x, y, most); };
const tone = (n) => (n < 0 ? MINT : n > 0 ? ROSE : CREAM), metres = (d) => (d < 10 ? d.toFixed(1) : Math.round(d));

/** The hole from above, tee at the bottom, with everybody's ball on it. */
function map(g, s, x, y, w, h, k) {
  const H = hole(s), b = H.bounds, sc = Math.min(w / (b.x1 - b.x0), h / (b.z1 - b.z0)) * 0.94, cx = x + w / 2, cy = y + h / 2, X = (a) => cx - (a - (b.x0 + b.x1) / 2) * sc, Y = (a) => cy - (a - (b.z0 + b.z1) / 2) * sc, oval = (q, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(X(q[0]), Y(q[1]), Math.max(1.5, q[2] * sc), Math.max(1.5, q[3] * sc), q[4] ?? 0, 0, 7); g.fill(); }, line = (L, r, c) => { g.strokeStyle = c; g.lineWidth = r * 2 * sc; g.lineCap = 'round'; for (const q of L) { g.beginPath(); g.moveTo(X(q[0]), Y(q[1])); g.lineTo(X(q[2]), Y(q[3])); g.stroke(); } };
  box(g, x, y, w, h, 14 * k, 0.8); line(H.solid, H.w + H.rough, '#3d8f78'); for (const q of H.lands) oval(q, '#3d8f78'); line(H.fair, H.w, H.ice ? '#cfeeff' : '#7fd09a'); for (const q of H.lawn) oval(q, '#7fd09a'); for (const q of H.water) oval(q, '#35a4e0'); for (const q of H.sand) oval(q, '#ffe2a0'); oval(H.oval, '#d8f28a');
  g.lineCap = 'butt'; g.strokeStyle = CREAM; g.lineWidth = 1.6 * k; g.beginPath(); g.moveTo(X(H.pin.x), Y(H.pin.z)); g.lineTo(X(H.pin.x), Y(H.pin.z) - 11 * k); g.stroke(); g.fillStyle = '#ff3f97'; g.fillRect(X(H.pin.x), Y(H.pin.z) - 11 * k, 7 * k, 5 * k); for (const q of [...s.birds].sort((p, r) => p.human - r.human)) { if (q.mode === 'in') continue; g.fillStyle = q.color; g.strokeStyle = INK; g.lineWidth = 1.5 * k; g.beginPath(); g.arc(X(q.ball.x), Y(q.ball.z), (q.human >= 0 ? 4 : 2.8) * k, 0, 7); g.fill(); g.stroke(); }
}
/** Zero on the left, a full swing on the right, and the line for the third press just before the start. */
function meter(H, b, X, Y, W, HH, k) {
  const g = H.g, put = (_, t, x, y, z, c = CREAM, align = 'left') => H.text(t, x, y, z, { align, color: c }), tall = HH > W, free = H.glass && !tall, w = free ? Math.min(430 * k, W - 440) : Math.min(430 * k, W * 0.6), x = X + (W - w) / 2 + (free ? -50 : 14 * k), h = 24 * k, y = Y + HH - (H.glass && tall ? 350 : 62 * k), /* on a touch screen it stands between the thumbs, or above them */ m = b.meter, C = CLUBS[b.club], x0 = x + w * 0.13, full = w * 0.87, at = (v) => x0 + full * v; box(g, x - 9 * k, y - 9 * k, w + 18 * k, h + 18 * k, 14 * k, 0.94); g.fillStyle = PLUM; g.fillRect(x, y, w, h);
  g.fillStyle = '#3f1d5c'; for (let i = 1; i < 4; i++) g.fillRect(at(i / 4) - 1, y, 2, h); const shown = m ? m.power ?? m.at : 0; g.fillStyle = b.power ? '#ff7a14' : '#ff3f97'; if (shown > 0) g.fillRect(x0, y, full * shown, h);
  if (!C.putt) { const z = clean(b); g.fillStyle = 'rgba(127,245,192,.35)'; g.fillRect(at(-z * 2.6), y, full * z * 5.2, h); g.fillStyle = MINT; g.fillRect(at(-z), y, full * z * 2, h); } else { g.fillStyle = CREAM; g.fillRect(x0 - 1.5 * k, y, 3 * k, h); }
  if (b.mark <= 1) { const F = at(b.mark); g.fillStyle = GOLD; g.fillRect(F - 1.5 * k, y - 9 * k, 3 * k, h + 9 * k); g.beginPath(); g.moveTo(F, y - 24 * k); g.lineTo(F + 15 * k, y - 18 * k); g.lineTo(F, y - 11 * k); g.fill(); g.fillRect(F - 1.5 * k, y - 24 * k, 3 * k, 18 * k); } else put(g, 'Pin out of reach', x + w, y - 15 * k, 13 * k, PINK, 'right');
  if (m) { const p = at(m.at); g.fillStyle = CREAM; g.fillRect(p - 2.5 * k, y - 5 * k, 5 * k, h + 10 * k); } for (const q of [0.5, 1]) put(g, `${Math.round(b.reach * q)}`, at(q) - (q === 1 ? 4 * k : 0), y + h - 7 * k, 12 * k, 'rgba(255,243,209,.75)', q === 1 ? 'right' : 'center');
  const say = !m ? (b.modeT < 12 && b.card.length < 2 ? 'Press to start the swing' : '') : m.power === null ? 'Press for power' : m.go ? '' : 'Now, on the green line!'; if (say) put(g, say, x + w / 2, y - 36 * k, 17 * k, m && m.power !== null ? MINT : GOLD, 'center');
  put(g, `${C.name}${b.power ? ', power shot' : ''}`, x - 2 * k, y + h + 27 * k, 18 * k, b.power ? '#ff9a3d' : CREAM); if (!C.putt) { const n = b.supers; put(g, `${n} power shot${n === 1 ? '' : 's'}`, x + w, y + h + 26 * k, 14 * k, n ? PINK : 'rgba(255,201,227,.45)', 'right'); }
  if (m && Math.abs(b.spin) > 0.25) put(g, b.spin > 0 ? '↑ Topspin' : '↓ Backspin', x + w + 18 * k, y + 17 * k, 16 * k, MINT);
}
function wind(g, s, view, x, y, k) {
  const W = s.wind; put(g, W.v ? `${W.v} m/s` : 'No wind', x, y + 34 * k, 14 * k, CREAM, 'center'); if (!W.v) return; const a = Math.atan2(W.x, W.z) - view, r = (9 + W.v) * k; g.save(); g.translate(x, y); g.rotate(-a); g.fillStyle = W.v > 5 ? '#ff9a3d' : MINT; g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.2); g.lineTo(r * 0.27, r * 0.1); g.lineTo(r * 0.27, r); g.lineTo(-r * 0.27, r); g.lineTo(-r * 0.27, r * 0.1); g.lineTo(-r * 0.72, r * 0.2); g.closePath(); g.fill(); g.restore();
}
/** One pane. */
export function golfPane(H, ses, b, p, X, Y, W, HH, k) {
  const g = H.g, s = ses.sim, C = hole(s), m = 14 * k, v = ses.view[b.id]; if (s.phase !== 'play' || s.stage === 'card') return;
  if (s.stage === 'show') { const w = Math.min(520 * k, W - 20), x = X + (W - w) / 2, y = Y + HH * 0.6; box(g, x, y, w, 104 * k, 20 * k, 0.9); put(g, `Hole ${s.no + 1}: ${C.name}`, x + w / 2, y + 36 * k, 28 * k, GOLD, 'center', w - 24 * k); put(g, `Par ${C.par}, ${C.len} m`, x + w / 2, y + 62 * k, 18 * k, CREAM, 'center'); put(g, C.word, x + w / 2, y + 88 * k, 16 * k, PINK, 'center', w - 24 * k); return; }
  const o = overPar(s, b); box(g, X + m, Y + m, 178 * k, 82 * k, 16 * k); put(g, `Hole ${s.no + 1}`, X + m + 14 * k, Y + m + 27 * k, 21 * k, GOLD); put(g, `Par ${C.par}`, X + m + 164 * k, Y + m + 27 * k, 17 * k, PINK, 'right'); put(g, b.mode === 'in' ? 'In the cup' : `Stroke ${b.strokes + (b.mode === 'fly' || b.mode === 'run' ? 0 : 1)}`, X + m + 14 * k, Y + m + 53 * k, 18 * k); put(g, 'Round', X + m + 14 * k, Y + m + 72 * k, 13 * k, PINK); put(g, toPar(o), X + m + 164 * k, Y + m + 71 * k, 22 * k, tone(o), 'right');
  const L = [...s.birds].sort((a, c) => overPar(s, a) - overPar(s, c) || a.id - c.id), rows = Math.min(L.length, HH < 420 * k ? 3 : 6), lw = 150 * k; if (W > 520 * k) { box(g, X + m, Y + m + 90 * k, lw, (rows * 19 + 12) * k, 12 * k, 0.72); const list = L.slice(0, rows); if (!list.includes(b)) list[rows - 1] = b; list.forEach((q, i) => { const y = Y + m + (109 + i * 19) * k, n = overPar(s, q); g.fillStyle = q.color; g.beginPath(); g.arc(X + m + 13 * k, y - 4.5 * k, 4.5 * k, 0, 7); g.fill(); put(g, q.name, X + m + 23 * k, y, 13.5 * k, q === b ? GOLD : CREAM, 'left', lw - 66 * k); put(g, q.mode === 'in' ? '●' : '', X + m + lw - 36 * k, y, 9 * k, MINT, 'right'); put(g, toPar(n), X + m + lw - 10 * k, y, 14 * k, tone(n), 'right'); }); }
  const mw = 96 * k, mh = Math.min(172 * k, HH * 0.44); const mx = X + W - m - mw - (H.glass ? 54 : 0), beside = H.glass && W > HH, wx = beside ? mx - mw - 6 * k : mx, wy = beside ? Y + m : Y + m + mh + 6 * k; map(g, s, mx, Y + m, mw, mh, k); box(g, wx, wy, mw, 66 * k, 14 * k, 0.8); wind(g, s, v.view, wx + mw / 2, wy + 23 * k, k);
  if (b.mode === 'in') { const left = s.birds.filter((q) => q.human >= 0 && q.mode !== 'in'); if (left.length) put(g, `Waiting for ${left.map((q) => q.name).join(', ')}`, X + W / 2, Y + HH - 26 * k, 19 * k, CREAM, 'center', W - 40 * k); return; }
  if (b.mode === 'aim' || b.mode === 'swing') { meter(H, b, X, Y, W, HH, k); const lie = LIES[b.lie]; if (b.lie !== 'green' && b.lie !== 'tee') put(g, `${lie.name}${lie.hit < 1 ? ', shorter and wilder' : ''}`, X + W / 2, Y + 26 * k, 17 * k, b.lie === 'fair' ? MINT : '#ffe2a0', 'center'); }
  // the way to the pin, over the flag
  v3.set(C.pin.x, C.pin.y + FLAG + 0.7, C.pin.z).project(p.camera); if (v3.z < 1 && Math.abs(v3.x) < 0.96 && Math.abs(v3.y) < 0.96) { const x = X + ((v3.x + 1) / 2) * W, y = Y + ((1 - v3.y) / 2) * HH, d = Math.hypot(C.pin.x - b.ball.x, C.pin.z - b.ball.z); H.text(`${metres(d)} m`, x, y, 18 * k, { align: 'center', color: GOLD }); }
}
/** Across the whole screen: the card after each hole. */
export function golfCard(H, ses, w, h, u) {
  const s = ses.sim, g = H.g; if (s.phase !== 'play' || s.stage !== 'card') return; const T = s.game.sheet(s), at = Math.floor(s.k / 9), show = [T[Math.min(at, T.length - 1)]], W = Math.min(820 * u, w - 24), rows = show[0].rows.length + 1, k = Math.min(u * 1.15, (h - 130 * u) / (34 + 23 * rows)), y = Math.max(74 * u, (h - (34 + 23 * rows) * k) / 2); g.fillStyle = 'rgba(42,13,63,.35)'; g.fillRect(0, 0, w, h); H.text(`Hole ${s.no + 1} is done`, w / 2, y - 18 * u, 26 * u, { align: 'center', color: GOLD }); const Y = sheetOf(H, show, (w - W) / 2, y, W, k, 0.2); H.text(s.k + 1 < s.round.holes ? 'Press to go to the next tee' : 'That was the last one', w / 2, Math.min(h - 16 * u, Y + 18 * u), 18 * u, { align: 'center' });
}
