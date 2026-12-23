// The broadcast side of Flamingsketball: score bug, line-ups before the tip, the box score in the breaks, and a small card for every player at this screen.
import { periodName } from './hoopsGame.js';

const CREAM = '#fff3d1', INK = '#2a0d3f', PLUM = '#5b2a7d', GOLD = '#ffd21f', FONT = '"Arial Rounded MT Bold",system-ui';
const box = (g, x, y, w, h, r, col = INK, a = 0.93) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.globalAlpha = 1; };
const put = (g, t, x, y, z, col = CREAM, align = 'left', most) => { g.font = `${z}px ${FONT}`; g.textAlign = align; g.fillStyle = col; g.fillText(t, x, y, most); };
const time = (t) => (t >= 60 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : t.toFixed(1));

/** The strip at the top: clubs, score, period, clock, shot clock, and who is in the bonus. */
function bug(H, s, w, u) {
  const g = H.g, W = Math.min(560 * u, w - 20), x = (w - W) / 2, y = 12 * u, h = 50 * u, mid = 132 * u, side = (W - mid) / 2, c = s.clubs; box(g, x, y, W, h, 14 * u);
  // the side that shoots left stands on the left
  [1, 0].forEach((t, i) => { const X = x + i * (side + mid); g.save(); g.beginPath(); g.roundRect(x, y, W, h, 14 * u); g.clip(); g.fillStyle = c[t].color; g.fillRect(i ? X + side - 9 * u : X, y, 9 * u, h); g.restore(); const has = s.side === t; if (i) { put(g, c[t].short, X + side - 20 * u, y + 32 * u, 23 * u, has ? GOLD : CREAM, 'right'); put(g, `${s.goals[t]}`, X + 14 * u, y + 37 * u, 35 * u); } else { put(g, c[t].short, X + 20 * u, y + 32 * u, 23 * u, has ? GOLD : CREAM); put(g, `${s.goals[t]}`, X + side - 14 * u, y + 37 * u, 35 * u, CREAM, 'right'); }
    if (s.fouls[1 - t] >= 4) put(g, 'BONUS', i ? X + side - 20 * u : X + 20 * u, y + 45 * u, 10 * u, GOLD, i ? 'right' : 'left'); else for (let k = 0; k < s.fouls[t]; k++) { g.fillStyle = '#ff9a8a'; g.fillRect((i ? X + side - 20 * u - (k + 1) * 9 * u : X + 20 * u + k * 9 * u), y + 40 * u, 6 * u, 3 * u); } });
  const X = x + side; g.fillStyle = PLUM; g.fillRect(X, y, mid, h); put(g, periodName(s), X + mid / 2, y + 17 * u, 13 * u, '#ffc9e3', 'center'); put(g, time(s.clock), X + mid / 2 - 16 * u, y + 41 * u, 25 * u, s.clock < 10 ? '#ff9a8a' : CREAM, 'center'); const live = s.side >= 0 && s.shot > 0 && !s.free; put(g, live ? `${Math.ceil(s.shot)}` : '–', X + mid - 12 * u, y + 41 * u, 20 * u, s.shot < 5 && live ? '#ff7a7a' : GOLD, 'right');
}
/** Points, rebounds, assists, breath and the way to a takeover. */
function cards(H, ses, w, h, u) {
  const g = H.g, s = ses.sim, L = ses.humans, n = L.length, W = Math.min(236 * u, (w - 16) / n - 10 * u), x0 = (w - (W + 10 * u) * n + 10 * u) / 2, y = h - 66 * u;
  L.forEach((b, i) => { const x = x0 + i * (W + 10 * u); box(g, x, y, W, 54 * u, 14 * u); g.strokeStyle = b.color; g.lineWidth = 3 * u; g.stroke(); put(g, b.name, x + 14 * u, y + 21 * u, 17 * u, b.fire > 0 ? '#ff9a3d' : CREAM, 'left', W - 74 * u); put(g, `${b.ovr}`, x + W - 13 * u, y + 21 * u, 17 * u, GOLD, 'right'); put(g, `${b.pts} pts  ${b.reb} reb  ${b.ast} ast`, x + 14 * u, y + 38 * u, 13 * u, '#ffc9e3', 'left', W - 28 * u);
    const X = x + 14 * u, bw = W - 28 * u; g.fillStyle = PLUM; g.fillRect(X, y + 44 * u, bw, 4 * u); g.fillStyle = b.fire > 0 ? '#ff7a14' : GOLD; g.fillRect(X, y + 44 * u, bw * (b.fire > 0 ? b.fire / 14 : b.heat), 4 * u); });
}
/** Both line-ups while everybody walks on. */
function intro(H, s, w, h, u) {
  const g = H.g, n = Math.max(...[0, 1].map((t) => s.birds.filter((b) => b.team === t).length)), row = 30 * u, W = Math.min(330 * u, w * 0.36), HH = 62 * u + n * row, y = h * 0.5 - HH / 2;
  [1, 0].forEach((t, i) => { const x = i ? w - W - 22 * u : 22 * u, c = s.clubs[t], L = s.birds.filter((b) => b.team === t); if (!L.length) return; box(g, x, y, W, HH, 18 * u); g.fillStyle = c.color; g.beginPath(); g.roundRect(x, y, W, 40 * u, [18 * u, 18 * u, 0, 0]); g.fill(); put(g, c.name, x + W / 2, y + 27 * u, 19 * u, INK, 'center', W - 20 * u);
    L.forEach((b, k) => { const Y = y + 62 * u + k * row; put(g, `${b.ovr}`, x + 16 * u, Y, 20 * u, GOLD); put(g, b.name, x + 52 * u, Y, 18 * u, b.human >= 0 ? GOLD : CREAM, 'left', W * 0.4); put(g, b.type, x + W - 14 * u, Y, 14 * u, '#ffc9e3', 'right', W * 0.4); }); });
}
/** Tables from game.sheet, side by side or on top of each other. Golf uses it too. */
export function sheetOf(H, tables, x, y, W, u, wide = 0.27) {
  const g = H.g, row = 23 * u; let Y = y; for (const T of tables) { const cols = T.heads.length - 1, first = W * wide, cw = (W - first - 14 * u) / cols, HH = 34 * u + row * (T.rows.length + 1); box(g, x, Y, W, HH, 14 * u, INK, 0.95); if (T.title) { g.fillStyle = T.color ?? PLUM; g.beginPath(); g.roundRect(x, Y, W, 28 * u, [14 * u, 14 * u, 0, 0]); g.fill(); put(g, T.title, x + 14 * u, Y + 20 * u, 17 * u, INK); }
    T.heads.forEach((t, i) => { if (i) put(g, t, x + first + cw * (i - 0.5), Y + 45 * u, 12 * u, '#ffc9e3', 'center', cw - 2); }); T.rows.forEach((r, k) => { const yy = Y + 45 * u + row * (k + 1); if (r.sum) { g.fillStyle = PLUM; g.fillRect(x + 8 * u, yy - 16 * u, W - 16 * u, 1.5 * u); } r.cells.forEach((c, i) => put(g, `${c}`, i ? x + first + cw * (i - 0.5) : x + 14 * u, yy, 15 * u, r.colors?.[i] ?? (r.me ? GOLD : CREAM), i ? 'center' : 'left', i ? cw - 2 : first - 14 * u)); }); Y += HH + 10 * u; }
  return Y;
}
export function hoopsHUD(H, ses, w, h, u) {
  const s = ses.sim, g = H.g; bug(H, s, w, u); if (s.phase === 'countdown') return intro(H, s, w, h, u); if (s.phase === 'play') cards(H, ses, w, h, u);
  if (s.pause > 0 && s.phase === 'play') { const film = ses.set.showing?.(); if (film) { box(g, 20 * u, 84 * u, 250 * u, 58 * u, 14 * u); put(g, '● Replay', 36 * u, 108 * u, 20 * u, '#ff7a7a'); put(g, film.text, 36 * u, 131 * u, 15 * u, CREAM, 'left', 220 * u); return; } const W = Math.min(720 * u, w - 30), k = Math.min(u, (h - 170 * u) / (2 * (45 + 23 * (s.deal.size + 2)))), Y = sheetOf(H, s.game.sheet(s), (w - W) / 2, 78 * u, W, k); const b = s.game.star(s); H.text(`Best so far: ${b.name}, ${s.game.card(s, b)}`, w / 2, Math.min(h - 78 * u, Y + 16 * u), 18 * u, { align: 'center', color: GOLD }); }
  const F = s.free && s.birds[s.free.by]; if (F && s.phase === 'play') { const t = `${F.name} at the line: ${Math.max(1, s.free.left)} to go`; box(g, w / 2 - 170 * u, 70 * u, 340 * u, 30 * u, 12 * u); put(g, t, w / 2, 91 * u, 17 * u, GOLD, 'center', 320 * u); }
}
