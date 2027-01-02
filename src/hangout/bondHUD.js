// What a talk with somebody you know looks like: how they feel about you, how they are, what you can say, and the entrance of a nemesis.
import { clamp } from '../core/math.js';

import { tieFill } from '../game/bonds.js';
const INK = '#1d0b2e', CREAM = '#fff4d6', RED = '#ff5a5a', GREEN = '#7ff5c0', GOLD = '#ffd21f';
export const tieInk = (n, foe) => (tieFill(n, foe) === -1 ? RED : tieFill(n, foe) === 1 ? GREEN : CREAM);
/** Text that always fits: smaller if it has to be. */
function fit(H, t, x, y, z, room, o = {}) { H.text('', 0, 0, z); const w = H.g.measureText(t).width; H.text(t, x, y, w > room ? Math.max(z * 0.62, (z * room) / w) : z, { w: 0.01, ...o, max: room }); }
const box = (g, x, y, w, h, r, c, a = 0.95) => { g.globalAlpha = a; g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.globalAlpha = 1; };
/** "Nemesis, the Overtaken", but "Nemesis of the Long Memory". */
export const ranked = (word, title) => (title ? `${word}${title.startsWith('of ') ? '' : ','} ${title}` : word);
/** The bar over the words: foe on the left, friend on the right, and how good they feel. Returns how high it is. */
export function bondCard(H, C, name, x, y, w, k, t = 9) {
  const g = H.g, h = 74 * k, top = y - h - 8 * k, pad = 16 * k, mid = x + w / 2, half = w * 0.26, by = top + 42 * k; box(g, x, top, w, h, 16 * k, INK); fit(H, ranked(C.word, C.title), x + pad, top + 22 * k, 17 * k, w * 0.5 - pad, { color: tieInk(C.tie, C.foe) }); fit(H, [C.mood, C.temper].filter(Boolean).join('  ·  '), x + w - pad, top + 22 * k, 15 * k, w * 0.5 - pad, { align: 'right', color: '#e2c4ff' });
  box(g, mid - half, by, half * 2, 9 * k, 5 * k, '#4a3560', 1); const u = tieFill(C.tie, C.foe) * half; g.fillStyle = tieInk(C.tie, C.foe); g.beginPath(); g.roundRect(u < 0 ? mid + u : mid, by, Math.max(2 * k, Math.abs(u)), 9 * k, 4 * k); g.fill(); g.fillStyle = CREAM; g.fillRect(mid - k, by - 3 * k, 2 * k, 15 * k); fit(H, 'Nemesis', mid - half - 8 * k, by + 10 * k, 14 * k, w * 0.24 - pad, { align: 'right', color: RED }); fit(H, 'Friend', mid + half + 8 * k, by + 10 * k, 14 * k, w * 0.24 - pad, { color: GREEN });
  if (C.how !== undefined && t < 3.4) { g.globalAlpha = clamp((3.4 - t) * 2, 0, 1); fit(H, C.how > 0 ? 'Went down well' : C.how < 0 ? 'Went down badly' : 'Neither here nor there', mid, by + 28 * k, 13 * k, half * 2, { align: 'center', color: C.how > 0 ? GREEN : C.how < 0 ? RED : CREAM }); g.globalAlpha = 1; }
  if (C.d && t < 2.6) { g.globalAlpha = clamp((2.6 - t) * 2, 0, 1); H.text(`${C.d > 0 ? '+' : ''}${C.d}`, clamp(mid + u, mid - half + 14 * k, mid + half - 14 * k), top - (6 + Math.min(1, t * 3) * 8) * k, 24 * k, { align: 'center', color: C.d > 0 ? GREEN : RED }); g.globalAlpha = 1; } return h + 8 * k;
}
/** What you can say, in as many columns as fit. at: the answer that is lit, -1 for none. rows: gets the place of every answer, for a cursor. */
export function choiceList(H, T, x, y, w, k, words, room = 1e4, at = T.pick, rows = []) {
  const g = H.g, L = T.ask, two = (38 + L.length * 27) * k > room, per = two ? Math.ceil(L.length / 2) : L.length, h = (30 + per * 27) * k, top = y - h - 8 * k, wide = (H.text('', 0, 0, 18 * k), Math.max(...L.map(([, t]) => H.g.measureText(t).width))) + 52 * k, all = two ? w : Math.min(w, Math.max(wide, 250 * k)), bw = two ? all / 2 : all, left = x + w - all; box(g, left, top, all, h, 16 * k, INK); L.forEach(([, t], i) => { const on = i === at, yy = top + (12 + (i % per) * 27) * k, xx = left + Math.floor(i / per) * bw; rows.push({ left: xx + 8 * k, right: xx + bw - 8 * k, top: yy, bottom: yy + 25 * k }); if (on) box(g, xx + 8 * k, yy, bw - 16 * k, 25 * k, 12 * k, '#ff3f97', 1); fit(H, t, xx + 22 * k, yy + 18 * k, 18 * k, bw - 44 * k, { color: on ? CREAM : '#e2c4ff' }); }); fit(H, words, left + all - 14 * k, top + h - 6 * k, 12 * k, all - 28 * k, { align: 'right', color: '#b79ad0' }); return h + 8 * k;
}
/** Somebody steps in your way: bars, name and title. t: seconds since. */
export function entrance(H, C, name, X, Y, W, HH, k, t) {
  const g = H.g, bar = HH * 0.1 * Math.min(1, t * 3); g.fillStyle = '#12061c'; g.fillRect(X, Y, W, bar); g.fillRect(X, Y + HH - bar, W, bar); const u = clamp((t - 0.35) * 4, 0, 1); if (!u) return; const wide = W > HH * 1.05, z = Math.min(56 * k, W * (wide ? 0.062 : 0.085)), x = wide ? X + W * 0.965 : X + W / 2, align = wide ? 'right' : 'center', room = W * (wide ? 0.55 : 0.88), y = Y + HH * (wide ? 0.34 : 0.13), slide = (1 - u) * 60 * k; g.globalAlpha = u; fit(H, C.word, x - slide, y, 22 * k, room, { align, color: C.kind ? GREEN : RED, w: undefined }); fit(H, name, x, y + 8 * k + z, z, room, { align, color: GOLD, w: undefined }); if (C.title) fit(H, C.title, x + slide * (wide ? 0 : 1), y + 38 * k + z, 25 * k, room, { align, color: CREAM, w: undefined }); g.globalAlpha = 1;
}
