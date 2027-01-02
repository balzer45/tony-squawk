// Flamingenius on screen: the board, the clue, the four answers with their buttons, and who has how much.
import { letters } from '../net/names.js';
import { clamp } from '../core/math.js';
import { TICKS, stakes, waits } from './quiz.js';
import { whatIs } from './quizTopics.js';
import { presenting } from './film.js';

const CREAM = '#fff3d1', INK = '#2a0d3f', PLUM = '#5b2a7d', GOLD = '#ffd21f', MINT = '#4fe07f', ROSE = '#ff7a6a', FONT = '"Arial Rounded MT Bold",system-ui', TURN = [Math.PI, Math.PI / 2, -Math.PI / 2, 0], HUE = ['#ff8ad0', '#6fb7ff', '#7ff5c0', '#ff9a7a'];
export const box = (g, x, y, w, h, r, fill, edge, lw = 0) => { g.fillStyle = fill; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = lw; g.stroke(); } };
const font = (g, z) => { g.font = `${z}px ${FONT}`; };
/** Lines of text that fit a box, as large as they may be. */
export function fit(g, text, w, h, z, least = 0.4) {
  for (let s = z; ; s *= 0.93) { font(g, s); const L = ['']; for (const word of text.split(' ')) { const t = L.at(-1) ? `${L.at(-1)} ${word}` : word; if (g.measureText(t).width > w && L.at(-1)) L.push(word); else L[L.length - 1] = t; } if ((L.length * s * 1.2 <= h && L.every((l) => g.measureText(l).width <= w)) || s < z * least) return [L, s]; }
}
/** A long name in two halves: at the space nearest to the middle, or through the longest word when one half would still be far too long. Never through an emoji. */
export function halves(t) { const L = letters(t), m = L.length / 2; let k = -1; L.forEach((c, i) => { if (c === ' ' && Math.abs(i - m) < Math.abs(k - m) && Math.abs(i - m) < L.length * 0.3) k = i; }); return k > 0 ? [L.slice(0, k).join(''), L.slice(k + 1).join('')] : [L.slice(0, Math.ceil(m)).join(''), L.slice(Math.ceil(m)).join('')]; }
/** A name in its place: smaller when it is long, down to six tenths. If that is not enough it takes two small lines, and only then gets narrower. */
export function snug(g, text, x, y, w, z, face = '"Arial Rounded MT Bold",system-ui') {
  const put = (s) => { g.font = `${s}px ${face}`; }; put(z); const wide = g.measureText(text).width; if (wide * 0.6 <= w || letters(text).length < 12) { if (wide > w) put(z * Math.max(0.6, w / wide)); g.fillText(text, x, y, w); return; }
  const L = halves(text), most = Math.max(...L.map((l) => g.measureText(l).width)), s = z * Math.max(0.42, Math.min(0.6, w / most)); put(s); L.forEach((l, i) => g.fillText(l, x, y - z * 0.35 + s * (0.35 + (i - 0.5) * 1.06), w));
}
export function words(g, text, x, y, w, h, z, color) { const [L, s] = fit(g, text, w, h, z); g.fillStyle = color; g.textAlign = 'center'; L.forEach((l, i) => g.fillText(l, x, y - ((L.length - 1) * s * 1.2) / 2 + i * s * 1.2 + s * 0.35, w)); }
function arrow(g, x, y, r, k) { g.save(); g.translate(x, y); g.rotate(TURN[k]); g.fillStyle = INK; g.beginPath(); g.moveTo(r, 0); g.lineTo(0, -r); g.lineTo(0, -r * 0.42); g.lineTo(-r, -r * 0.42); g.lineTo(-r, r * 0.42); g.lineTo(0, r * 0.42); g.lineTo(0, r); g.fill(); g.restore(); }
/** Four choices laid out like the buttons that pick them. list: [[text, state]]; state: '', 'shut', 'right', 'wrong'. */
export function four(g, x, y, w, h, u, list) {
  const W = w * 0.46, H = Math.min(h * 0.29, 92 * u), at = [[x, y + h / 2 - H / 2], [x + w / 2 - W / 2, y + h - H], [x + w / 2 - W / 2, y], [x + w - W, y + h / 2 - H / 2]];
  list.forEach(([t, st], k) => { const [X, Y] = at[k]; g.globalAlpha = st === 'shut' ? 0.32 : 1; box(g, X, Y, W, H, 18 * u, st === 'right' ? MINT : st === 'wrong' ? ROSE : CREAM, INK, 4 * u); const r = Math.min(H * 0.32, 26 * u); g.fillStyle = HUE[k]; g.beginPath(); g.arc(X + r * 1.5, Y + H / 2, r, 0, 7); g.fill(); arrow(g, X + r * 1.5, Y + H / 2, r * 0.6, k); words(g, t, X + (W + r * 2.6) / 2, Y + H / 2, W - r * 3.6, H * 0.88, 30 * u, INK); g.globalAlpha = 1; });
  return at.map(([X, Y]) => [X, Y, W, H]);
}
/** The subject of a question, big in the middle at the top of its card, on its own color: many a question only makes sense with it. */
export function heading(g, text, x, y, w, h, u, color, ink = INK) { const z = Math.min(40 * u, h * 0.72); g.font = `${z}px "Arial Rounded MT Bold",system-ui`; const W = Math.min(w, g.measureText(text).width + 56 * u); box(g, x - W / 2, y, W, h, h / 2, color); g.fillStyle = ink; g.textAlign = 'center'; snug(g, text, x, y + h / 2 + z * 0.35, W - 40 * u, z); }
export function clock(g, x, y, w, u, s) { const v = clamp(s.left / s.span, 0, 1); box(g, x, y, w, 9 * u, 5 * u, PLUM); if (v > 0.01) box(g, x, y, Math.max(9 * u, w * v), 9 * u, 5 * u, v < 0.25 ? ROSE : GOLD); }

/** A subject in its own little film: bars, the great screen in the room, what the subject is about below it (with its name once more where the window is narrow), and a row of dots for how many there are. */
function introHUD(H, s, w, h, u) {
  const g = H.g, c = s.board[s.nth], C = s.board.length, bar = h * 0.07, t = s.time - (s.introAt ?? s.time), k = clamp((t - 0.5) * 3, 0, 1); if (!c) return; g.fillStyle = '#12061c'; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar);
  const W = Math.min(w * 0.92, 1080 * u), slim = w < h * 1.25, hh = Math.min(h * 0.25, (slim ? 176 : 124) * u), y = h - bar - hh - 16 * u; g.globalAlpha = k; box(g, (w - W) / 2, y + (1 - k) * 26 * u, W, hh, 22 * u, INK, GOLD, 4 * u); if (slim) words(g, c.name, w / 2, y + (1 - k) * 26 * u + hh * 0.26, W * 0.92, hh * 0.36, 44 * u, GOLD); words(g, whatIs(c.name), w / 2, y + (1 - k) * 26 * u + hh * (slim ? 0.68 : 0.5), W * 0.92, hh * (slim ? 0.48 : 0.8), 42 * u, CREAM); g.globalAlpha = 1;
  for (let i = 0; i < C; i++) { g.fillStyle = i === s.nth ? GOLD : i < s.nth ? '#ff8ad0' : '#ffffff40'; g.beginPath(); g.arc(w / 2 + (i - (C - 1) / 2) * 26 * u, bar / 2, (i === s.nth ? 8 : 5.5) * u, 0, 7); g.fill(); } g.globalAlpha = 0.75; H.text(s.nth + 1 < C ? 'Any button: next subject' : 'Any button: start', w - 22 * u, h - bar * 0.34, 17 * u, { align: 'right' }); g.globalAlpha = 1;
}
export function quizHUD(H, ses, w, h, u) {
  ses.tiles = null; const g = H.g, s = ses.sim, st = s.stage, tappable = (L) => { if (H.glass) ses.tiles = L.map(([x, y, w, h], k) => ({ b: 'SXTC'[k], x, y, w, h })); }, /* on a touch screen the answers themselves are the buttons */ T = (t, x, y, z, o) => H.text(t, x, y, z, o), n = s.birds.length; if (s.phase === 'countdown') return; g.textBaseline = 'alphabetic'; if (presenting(s)) return introHUD(H, s, w, h, u);
  // everybody's money, under their bird
  const cw = Math.min(200 * u, (w - 24 * u) / n - 8 * u), x0 = w / 2 - ((cw + 8 * u) * n - 8 * u) / 2, cy = h - 70 * u, best = Math.max(...s.birds.map((b) => b.score));
  s.birds.forEach((b, i) => {
    const X = x0 + i * (cw + 8 * u), on = b.id === s.who || ((st === 'pick' || st === 'hand') && b.id === s.turn), hot = s.time - b.when < 2.6; box(g, X, cy, cw, 62 * u, 16 * u, INK, on ? GOLD : b.color, (on ? 5 : 2.5) * u); font(g, 17 * u); g.textAlign = 'center'; g.fillStyle = b.color; snug(g, b.name, X + cw / 2, cy + 23 * u, cw - 16 * u, 17 * u); font(g, 27 * u); g.fillStyle = b.score < 0 ? ROSE : b.score === best && best > 0 ? GOLD : CREAM; g.fillText(b.score.toLocaleString('en-US'), X + cw / 2, cy + 52 * u, cw - 16 * u);
    if (hot && b.last) T(`${b.last > 0 ? '+' : '−'}${Math.abs(b.last).toLocaleString('en-US')}`, X + cw / 2, cy - 12 * u - (s.time - b.when) * 8 * u, 26 * u, { align: 'center', color: b.last > 0 ? MINT : ROSE });
    const tag = st === 'stakes' && (!s.pass || b.id === s.turn) ? (b.stake ? 'Ready' : 'Thinking') : st === 'each' || (st === 'last' && (!s.pass || b.id === s.turn)) ? (b.pick >= 0 ? 'Locked in' : 'Thinking') : st === 'read' && b.lock > 0 ? 'Too early' : ''; if (tag) T(tag, X + cw / 2, cy - 12 * u, 18 * u, { align: 'center', color: tag === 'Thinking' ? CREAM : tag === 'Too early' ? ROSE : MINT });
  });
  if (s.phase === 'done') return;
  const W = Math.min(w * 0.9, 1120 * u), X = (w - W) / 2, Y = 70 * u, B = Math.min(h * 0.5, 400 * u);
  if (s.line?.text) { font(g, 32 * u); const L = Math.min(w - 20 * u, g.measureText(s.line.text).width + 56 * u); box(g, w / 2 - L / 2, 10 * u, L, 50 * u, 25 * u, INK, s.line.color, 3 * u); T(s.line.text, w / 2, 46 * u, 32 * u, { align: 'center', color: s.line.color, max: L - 30 * u }); }
  if (st === 'intro') {
    const c = s.board[s.nth], C = s.board.length, gap = 7 * u, bw = (W - gap * (C + 1)) / C, hh = B * 0.2; if (!c) return; box(g, X, Y, W, B, 20 * u, INK, '#ffc9e3', 5 * u);
    s.board.forEach((x, i) => { const cx = X + gap + i * (bw + gap), on = i === s.nth; box(g, cx, Y + gap, bw, hh, 12 * u, on ? GOLD : PLUM); g.globalAlpha = i > s.nth ? 0.6 : 1; words(g, x.name, cx + bw / 2, Y + gap + hh / 2, bw - 12 * u, hh - 8 * u, 25 * u, on ? INK : CREAM); g.globalAlpha = 1; });
    words(g, c.name, w / 2, Y + B * 0.42, W * 0.9, B * 0.26, 62 * u, GOLD); words(g, whatIs(c.name), w / 2, Y + B * 0.7, W * 0.86, B * 0.24, 38 * u, CREAM); words(g, s.nth + 1 < C ? 'Any button: next subject' : 'Any button: start', w / 2, Y + B * 0.91, W * 0.6, 28 * u, 21 * u, '#e9c8f5'); return;
  }
  if (st === 'board' || st === 'pick') {
    const C = s.board.length, R = s.board[0].list.length, gap = 7 * u, bw = (W - gap * (C + 1)) / C, hh = B * 0.2, foot = 40 * u, rh = (B - hh - foot - gap * (R + 2)) / R, come = st === 'board' ? s.span - s.left : 9; box(g, X, Y, W, B, 20 * u, INK);
    s.board.forEach((c, i) => { const cx = X + gap + i * (bw + gap); box(g, cx, Y + gap, bw, hh, 12 * u, PLUM); words(g, c.name, cx + bw / 2, Y + gap + hh / 2, bw - 12 * u, hh - 8 * u, 25 * u, CREAM); c.list.forEach((q, j) => { const later = waits(c.list, q), qy = Y + hh + gap * (j + 2) + j * rh, on = st === 'pick' && s.at[0] === i && s.at[1] === j, here = come > 0.4 + ((i * 7 + j * 5) % 11) * 0.12; box(g, cx, qy, bw, rh, 12 * u, q.done ? '#3a1755' : on ? GOLD : later ? '#2b2a6b' : '#2747b8', on ? CREAM : null, 4 * u); if (!q.done && here) { font(g, Math.min(rh * 0.56, bw * 0.3)); g.textAlign = 'center'; g.fillStyle = on ? INK : later ? 'rgba(255,210,31,.4)' : GOLD; g.fillText(q.v, cx + bw / 2, qy + rh * 0.68, bw - 8 * u); } }); });
    if (st === 'pick') { const c = s.board[s.at[0]]; words(g, `${c.name}: ${whatIs(c.name)}`, w / 2, Y + B - foot * 0.5 - 3 * u, W - 40 * u, 30 * u, 23 * u, '#ffc9e3'); clock(g, X, Y + B + 8 * u, W, u, s); } return;
  }
  if (st === 'hand') { box(g, X + W * 0.15, Y + B * 0.2, W * 0.7, B * 0.5, 26 * u, INK, s.birds[s.turn].color, 6 * u); words(g, `${s.birds[s.turn].name}, it is your turn`, w / 2, Y + B * 0.38, W * 0.62, B * 0.2, 46 * u, s.birds[s.turn].color); words(g, 'Take the controller and press any button', w / 2, Y + B * 0.57, W * 0.62, B * 0.12, 26 * u, CREAM); return; }
  if (st === 'end') { const L = [...new Set(s.birds.map((b) => b.mine))].slice(0, 1).map((m) => s.finals[m]), many = s.pass && s.birds.length > 1; box(g, X + W * 0.1, Y, W * 0.8, B * 0.8, 24 * u, INK); if (many) { const rh = (B * 0.8 - 20 * u) / n; s.birds.forEach((b, i) => { const q = s.finals[b.mine]; words(g, `${b.name}: ${b.pick === q.ok ? 'right' : 'no'}, it was ${q.four[q.ok]}`, w / 2, Y + 10 * u + rh * (i + 0.5), W * 0.74, rh * 0.9, 25 * u, b.pick === q.ok ? MINT : CREAM); }); } else { words(g, L[0].q, w / 2, Y + B * 0.22, W * 0.72, B * 0.32, 32 * u, CREAM); words(g, L[0].four[L[0].ok], w / 2, Y + B * 0.55, W * 0.7, B * 0.2, 46 * u, MINT); } return; }
  const q = s.q; if (!q) return; const bet = st === 'wager' || st === 'stakes';
  box(g, X, Y, W, B, 24 * u, 'rgba(42,13,63,.96)', s.who >= 0 ? s.birds[s.who].color : st === 'open' ? MINT : PLUM, 6 * u); heading(g, q.cat, w / 2, Y + 12 * u, W - (q.twice ? 440 : 300) * u, 50 * u, u, '#ffc9e3'); if (q.sub) words(g, q.sub, w / 2, Y + 79 * u, W * 0.88, 26 * u, 22 * u, '#e9c8f5'); if (q.v) T(q.twice ? `Wager ${(s.birds[s.turn].stake || 0).toLocaleString('en-US')}` : q.v, X + W - 24 * u, Y + 48 * u, 28 * u, { align: 'right', color: GOLD });
  const shown = bet || st === 'answer' || st === 'last' || st === 'each' || st === 'tell' || st === 'no'; words(g, bet ? (st === 'wager' ? `${s.birds[s.turn].name}, how much do you dare?` : `The subject: ${q.cat}. How much do you dare?`) : q.q, w / 2, shown ? Y + (q.sub ? (94 * u + B * 0.47) / 2 : B * 0.29) : Y + B * 0.55, W - 90 * u, shown ? (q.sub ? B * 0.47 - 96 * u : B * 0.25) : B * 0.54, (shown ? 42 : 56) * u, CREAM);
  if (bet) tappable(four(g, X + W * 0.06, Y + B * 0.48, W * 0.88, B * 0.49, u, (st === 'wager' ? s.menu : stakes({ score: 0 }, 1000)).map(([t, v]) => [st === 'wager' ? `${t}: ${v.toLocaleString('en-US')}` : t, ''])));
  else if (shown) tappable(four(g, X + W * 0.06, Y + B * 0.48, W * 0.88, B * 0.49, u, q.four.map((t, k) => [t, st === 'tell' && k === q.ok ? 'right' : s.shut.includes(k) ? (st === 'no' && k === s.shut.at(-1) ? 'wrong' : 'shut') : st === 'tell' ? 'shut' : ''])));
  if (st === 'read' && s.left < 1.8) for (const [i, k] of TICKS.entries()) { g.fillStyle = s.left <= k ? GOLD : PLUM; g.beginPath(); g.arc(w / 2 + (i - 1) * 46 * u, Y + B * 0.9, 14 * u, 0, 7); g.fill(); }
  if (st === 'open') { const p = 1 + Math.sin(s.time * 9) * 0.04; words(g, s.birds.some((b) => b.human > 3) ? 'Hit your buzzer!' : 'Any button!', w / 2, Y + B * 0.9, W * 0.5, 40 * u, 30 * u * p, MINT); } if (st !== 'tell' && st !== 'no') clock(g, X, Y + B + 8 * u, W, u, s);
}
