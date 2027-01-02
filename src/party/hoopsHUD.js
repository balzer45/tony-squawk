// The broadcast side of Flamingsketball: score bug, line-ups before the tip, the box score in the breaks, and a small card for every player at this screen.
import { Vector3 } from 'three';
import { COURT, periodName } from './hoopsGame.js';
import { boardOf, nextFor, rowsOf, waiting } from './hoopsBoard.js';
import { padWords } from '../input/pads.js';
import { GRADES, gradeOf } from './career.js';
import { lineOf } from './season.js';
import { dutyOf } from './hoopsMotion.js';
import { DEFENCE, OFFENCE, PLAYS, plansFor, TAKES, TIERS, icons, tierOf, zoneOf } from './hoopsCoach.js';
import { energyOf, playerLabel } from './sportRotation.js';
import { POPS, jumpCue } from './hoopsFeel.js';
import { BOOK } from './hoopsBadges.js';
import { GYM, gymWords, onChart } from './hoopsGym.js';

const v3 = new Vector3(), SIGNS = { sony: ['✕', '○', '□', '△'], xbox: ['A', 'B', 'X', 'Y'], nintendo: ['B', 'A', 'Y', 'X'], steam: ['A', 'B', 'X', 'Y'], plain: ['↓', '→', '←', '↑'] }, SIGN_INK = ['#7fb8ff', '#ff8a9a', '#ff9ae0', '#7ff5c0'], TIER_INK = ['#8fd8ff', '#8fd8ff', '#ffc9e3', '#ffd21f', '#ff9a3d', '#ff7a14'];

const BADGE_INK = ['#c98a5a', '#cfd8e2', '#ffd21f', '#7ff5e6', '#ff8ad8'];
const CREAM = '#fff3d1', INK = '#2a0d3f', PLUM = '#5b2a7d', GOLD = '#ffd21f', FONT = '"Arial Rounded MT Bold",system-ui';
const box = (g, x, y, w, h, r, col = INK, a = 0.93) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); g.globalAlpha = 1; };
const put = (g, t, x, y, z, col = CREAM, align = 'left', most) => { g.font = `${z}px ${FONT}`; g.textAlign = align; g.fillStyle = col; g.fillText(t, x, y, most); };
const time = (t) => (t >= 60 ? `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}` : t.toFixed(1));
/** The width a piece of text really takes at this size, measured rather than guessed: 'W' is not an 'i'. */
const wOf = (g, t, z) => { g.font = `${z}px ${FONT}`; return g.measureText(`${t}`).width; };
/** Text cut to the pixels a column really has, with an ellipsis, so the letters keep their shape instead of being squashed. */
function fitPx(g, t, px, z) {
  const s = `${t}`; if (!(px > 0)) return ''; if (wOf(g, s, z) <= px) return s;
  let lo = 1, hi = s.length - 1, out = '…';
  while (lo <= hi) { const m = (lo + hi) >> 1, q = `${s.slice(0, m).trimEnd()}…`; if (wOf(g, q, z) <= px) { out = q; lo = m + 1; } else hi = m - 1; }
  return out;
}
/** A player's label, in his place and the pixels the column has: playerLabel decides where the place goes, the measurement decides how much of the name fits. */
function labelPx(g, b, px, z, pos = b?.position) {
  const full = playerLabel(b, pos); if (wOf(g, full, z) <= px) return full;
  let lo = 1, hi = full.length, out = playerLabel(b, '', 1);
  while (lo <= hi) { const m = (lo + hi) >> 1, q = playerLabel(b, pos, m); if (wOf(g, q, z) <= px) { out = q; lo = m + 1; } else hi = m - 1; }
  return wOf(g, out, z) <= px ? out : fitPx(g, playerLabel(b, ''), px, z);
}
/** What is left in a bird, as a whole number a player can read: 100 is a fresh bird. */
const left = (b) => Math.round(100 * energyOf(b));

/** On the practice court: what is being practised, and half a court with every shot on it, one for each player. A filled dot went in. */
function tally(H, s, w, u) {
  const g = H.g, Y = s.gym, head = `Practice: ${GYM[Y.what][0].toLowerCase()}`, note1 = Y.stops ? `Stopped ${Y.stops === 1 ? 'once' : `${Y.stops} times`}` : '', W = Math.min(w - 20, Math.max(wOf(g, head, 20 * u), wOf(g, note1, 14 * u)) + 40 * u), hh = (note1 ? 54 : 36) * u; box(g, (w - W) / 2, 12 * u, W, hh, 14 * u); put(g, head, w / 2, 36 * u, 20 * u, GOLD, 'center'); if (note1) put(g, note1, w / 2, 56 * u, 14 * u, '#ffc9e3', 'center');
  const L = s.birds.filter((b) => b.human >= 0); if (Y.what === 'line' || s.phase !== 'play') return; const cw = Math.min(150, 620 / L.length) * u, ch = cw * 0.9, y = 12 * u + (L.length > 1 || w < 900 * u ? hh + 8 * u : 0);
  L.forEach((b, i) => { const x = w - (L.length - i) * (cw + 8 * u) - 4 * u, D = Y.dots.filter((d) => d.id === b.id), to = (X, Z) => { const [a, c] = onChart(X, Z); return [x + 6 * u + a * (cw - 12 * u), y + 6 * u + c * (ch - 12 * u)]; }; box(g, x, y, cw, ch, 10 * u, INK, 0.85); g.strokeStyle = '#8a5aa8'; g.lineWidth = 1.5 * u; const h = COURT.hoops[0];
    g.save(); g.beginPath(); g.rect(x, y, cw, ch); g.clip(); g.beginPath(); for (let k = 0; k <= 24; k++) { const a = -Math.PI / 2 + (k / 24) * Math.PI, [X, Z] = to(h.x - Math.cos(a) * COURT.arc, Math.sin(a) * COURT.arc); if (k) g.lineTo(X, Z); else g.moveTo(X, Z); } g.stroke(); g.restore(); const [hx, hy] = to(h.x, 0); g.beginPath(); g.arc(hx, hy, 3.5 * u, 0, 7); g.strokeStyle = '#ff9a3d'; g.stroke();
    for (const d of D) { const [X, Z] = to(d.x, d.z); g.beginPath(); g.arc(X, Z, 3.6 * u, 0, 7); if (d.hit) { g.fillStyle = '#7ff5c0'; g.fill(); } else { g.strokeStyle = '#ff9a8a'; g.stroke(); } } if (L.length > 1) put(g, `P${b.human + 1}`, x + 8 * u, y + 17 * u, 13 * u, GOLD); });
}
/** The strip at the top: clubs, score, period, clock, shot clock, and who is in the bonus. */
function bug(H, s, w, u) {
  if (s.gym) return tally(H, s, w, u);
  const g = H.g, W = Math.min(560 * u, w - 20), x = (w - W) / 2, y = 12 * u, h = 50 * u, mid = 132 * u, side = (W - mid) / 2, c = s.clubs; box(g, x, y, W, h, 14 * u);
  // the side that shoots left stands on the left
  [1, 0].forEach((t, i) => { const X = x + i * (side + mid); g.save(); g.beginPath(); g.roundRect(x, y, W, h, 14 * u); g.clip(); g.fillStyle = c[t].color; g.fillRect(i ? X + side - 9 * u : X, y, 9 * u, h); g.restore(); const has = s.side === t; if (i) { put(g, c[t].short, X + side - 20 * u, y + 32 * u, 23 * u, has ? GOLD : CREAM, 'right'); put(g, `${s.goals[t]}`, X + 14 * u, y + 37 * u, 35 * u); } else { put(g, c[t].short, X + 20 * u, y + 32 * u, 23 * u, has ? GOLD : CREAM); put(g, `${s.goals[t]}`, X + side - 14 * u, y + 37 * u, 35 * u, CREAM, 'right'); }
    if (s.fouls[1 - t] >= 4) put(g, 'BONUS', i ? X + side - 20 * u : X + 20 * u, y + 45 * u, 10 * u, GOLD, i ? 'right' : 'left'); else for (let k = 0; k < s.fouls[t]; k++) { g.fillStyle = '#ff9a8a'; g.fillRect((i ? X + side - 20 * u - (k + 1) * 9 * u : X + 20 * u + k * 9 * u), y + 40 * u, 6 * u, 3 * u); } });
  [1, 0].forEach((t, i) => { for (let k = 0; k < s.coach[t].left; k++) { g.fillStyle = GOLD; g.beginPath(); g.arc(x + (i ? W - 26 * u - k * 9 * u : 26 * u + k * 9 * u), y + h + 7 * u, 2.6 * u, 0, 7); g.fill(); } });
  const X = x + side; g.fillStyle = PLUM; g.fillRect(X, y, mid, h); put(g, periodName(s), X + mid / 2, y + 17 * u, 13 * u, '#ffc9e3', 'center'); put(g, time(s.clock), X + mid / 2 - 16 * u, y + 41 * u, 25 * u, s.clock < 10 ? '#ff9a8a' : CREAM, 'center'); const live = s.side >= 0 && s.shot > 0 && !s.free; put(g, live ? `${Math.ceil(s.shot)}` : '–', X + mid - 12 * u, y + 41 * u, 20 * u, s.shot < 5 && live ? '#ff7a7a' : GOLD, 'right');
}
/** Points, rebounds, assists, breath and the way to a takeover. */
/** In a career: what the coach would give you if the game ended now. It means little in the first moments, so it waits. */
function mark(g, s, b, x, y, W, u) { const t = s.played ?? 0; if (t < 25) return; const n = gradeOf(lineOf(b, 2880 / t, t), b.ovr, true), K = 58 * u, X = x + W - K; box(g, X, y - 40 * u, K, 48 * u, 12 * u); put(g, GRADES[n], X + K / 2, y - 14 * u, 26 * u, n > 5 ? '#7ff5c0' : n > 2 ? GOLD : '#ff9a8a', 'center'); }
/** One card for every player at this screen: who it is, the night so far, and what is left in the legs, as a bar and a number. */
function cards(H, ses, w, h, u) {
  const g = H.g, s = ses.sim, L = ses.humans, n = L.length, W = Math.min(262 * u, (w - 16) / n - 10 * u), x0 = (w - (W + 10 * u) * n + 10 * u) / 2, y = h - 66 * u;
  L.forEach((b, i) => { const x = x0 + i * (W + 10 * u), e = left(b), low = e < 40, T = tierOf(b), z = s.ball.by === b.id && b.spots[zoneOf(b, COURT.hoops[b.team])]; if (b.card?.grade) mark(g, s, b, x, y, W, u); box(g, x, y, W, 54 * u, 14 * u); g.strokeStyle = b.color; g.lineWidth = 3 * u; g.stroke();
    // the label takes the pixels the card has, measured, so a long name is cut and never squeezed, at one screen or four
    const tag = n > 1 ? `P${b.human + 1}  ` : '';
    put(g, `${tag}${labelPx(g, b, W - 78 * u - wOf(g, tag, 17 * u), 17 * u)}`, x + 14 * u, y + 21 * u, 17 * u, b.fire > 0 ? '#ff9a3d' : CREAM); put(g, `${b.ovr}`, x + W - 13 * u, y + 21 * u, 17 * u, GOLD, 'right');
    const Q = s.gym && gymWords(s, b); if (Q) { const e1 = wOf(g, Q[1], 13 * u); put(g, fitPx(g, Q[0], W - 34 * u - e1, 13 * u), x + 14 * u, y + 38 * u, 13 * u, '#ffc9e3'); put(g, Q[1], x + W - 13 * u, y + 38 * u, 13 * u, GOLD, 'right'); } else put(g, fitPx(g, `${b.pts} pts  ${b.reb} reb  ${b.ast} ast`, W * 0.55, 13 * u), x + 14 * u, y + 38 * u, 13 * u, '#ffc9e3'); if (!Q) put(g, fitPx(g, z > 0 ? 'Hot spot' : z < 0 ? 'Cold spot' : T === 5 ? TAKES[b.take][0] : b.fouls > 3 ? `${b.fouls} fouls` : TIERS[T], W * 0.36, 13 * u), x + W - 13 * u, y + 38 * u, 13 * u, z > 0 ? '#ff9a3d' : z < 0 ? '#8fd8ff' : TIER_INK[T], 'right');
    // the whole of what is left, in a line and in a number, red and worded when it runs low
    const X = x + 14 * u, bw = Math.max(18 * u, W - 92 * u); g.fillStyle = PLUM; g.fillRect(X, y + 44 * u, bw, 6 * u); g.fillStyle = low ? '#ff7a7a' : '#7ff5c0'; g.fillRect(X, y + 44 * u, bw * (e / 100), 6 * u);
    put(g, fitPx(g, `${low ? 'Low ' : ''}${e}%`, 74 * u, 12 * u), x + W - 13 * u, y + 51 * u, 12 * u, low ? '#ff7a7a' : '#7ff5c0', 'right'); g.fillStyle = b.fire > 0 ? '#ff7a14' : GOLD; g.fillRect(X, y + 41.5 * u, bw * (b.fire > 0 ? b.fire / 14 : Math.max(0, b.heat)), 2.5 * u); });
}
/** The coach's board of every player at this screen, right above their own card. */
function boards(H, ses, w, h, u) {
  const g = H.g, s = ses.sim, L = ses.humans, n = L.length, still = s.pause > 0; L.forEach((b, i) => {
    const Q = boardOf(s, b); if (!Q) return; const W0 = Math.min(262 * u, (w - 16) / n - 10 * u), x0 = (w - (W0 + 10 * u) * n + 10 * u) / 2 + i * (W0 + 10 * u), W = n < 3 ? Math.min(430 * u, (w - 40 * u) / n - 10 * u) : W0, x = n < 3 ? (w - n * (W + 10 * u) + 10 * u) / 2 + i * (W + 10 * u) : x0, R = rowsOf(s, b.team), row = (still ? 31 : 26) * u, HH = 38 * u + row * (R.length + 3) + (still ? 26 * u : 0), y = h - 76 * u - HH, C = s.coach[b.team], z = (n < 3 ? 17 : 14) * u, half = W * 0.52, pad = ses.input?.families?.(b.human)[0] ?? 'sony';
    box(g, x, y, W, HH, 14 * u, INK, 0.95); g.fillStyle = s.clubs[b.team].color; g.beginPath(); g.roundRect(x, y, W, 28 * u, [14 * u, 14 * u, 0, 0]); g.fill(); const title = fitPx(g, n > 1 ? `P${b.human + 1} coach` : 'Coach', W * 0.34, 17 * u), note = still ? 'Swaps when play goes on' : 'Swaps at the next whistle', gap = W - 28 * u - wOf(g, title, 17 * u) - wOf(g, note, 13 * u);
    put(g, title, x + 14 * u, y + 20 * u, 17 * u, INK); if (gap > 6 * u) put(g, note, x + W - 14 * u, y + 20 * u, 13 * u, INK, 'right');
    // a row for a bird shows its label with its place on the floor, its breath in a number and a line, and who would come on for it
    const line = (k, who, word, col, on, head = '') => { const Y = y + 32 * u + row * k; if (on) box(g, x + 6 * u, Y, W - 12 * u, row - 2 * u, 8 * u, PLUM, 1); const T = Y + row * 0.66;
      if (who) { const e = left(who), low = e < 40, num = `${e}%`, want = wOf(g, '100%', z * 0.8) + 6 * u;   /* room for three figures, whatever the number is now */ put(g, labelPx(g, who, half - 46 * u - want, z), x + 14 * u, T, z, CREAM); put(g, fitPx(g, num, want, z * 0.8), x + half - 40 * u, T, z * 0.8, low ? '#ff7a7a' : '#7ff5c0', 'right'); g.fillStyle = '#4a2368'; g.fillRect(x + half - 34 * u, T - z * 0.55, 30 * u, 6 * u); g.fillStyle = low ? '#ff7a7a' : '#7ff5c0'; g.fillRect(x + half - 34 * u, T - z * 0.55, 30 * u * (e / 100), 6 * u); }
      else put(g, fitPx(g, head, half - 20 * u, z), x + 14 * u, T, z, CREAM);
      put(g, fitPx(g, on ? `‹  ${word}  ›` : word, W - half - 12 * u, z), x + half + (W - half) / 2, T, z, col, 'center'); };
    const swapWord = (q, on) => { const p = nextFor(s, q); if (!p) return s.squad[b.team].length ? 'Stays on' : 'No bench'; const px = W - half - 12 * u - (on ? wOf(g, '‹    ›', z) : 0), tail = ` ${left(p)}%`, back = wOf(g, tail, z); return `${labelPx(g, p, Math.max(18 * u, px - back), z)}${tail}`; };
    line(0, null, still ? `${C.left} left` : s.wantRest === b.team ? 'Called' : C.left ? `Call it, ${C.left} left` : 'None left', C.left ? GOLD : '#ffc9e3', Q.row === 0, 'Timeout'); R.forEach((q, k) => { const p = nextFor(s, q); line(k + 1, q, swapWord(q, Q.row === k + 1), p ? '#7ff5c0' : '#ffc9e3', Q.row === k + 1); }); line(R.length + 1, null, OFFENCE[C.off], CREAM, Q.row === R.length + 1, 'Attack'); line(R.length + 2, null, DEFENCE[C.def], CREAM, Q.row === R.length + 2, 'Defence');
    if (still) put(g, fitPx(g, Q.ready ? 'Ready. Waiting for the others' : b.inp?.keys ? 'Jump key: ready to play on' : `${padWords('Cross', pad)}: ready to play on`, W - 20 * u, 15 * u), x + W / 2, y + HH - 10 * u, 15 * u, Q.ready ? '#7ff5c0' : GOLD, 'center'); });
}
/** What the hands want to know, drawn where the eyes are: the ring to jump in for a rebound and the bursts left at the feet, and above the card how the last shot went, or that a takeover waits. */
const RING = Array.from({ length: 33 }, (_, i) => [Math.cos((i / 32) * 6.2832), Math.sin((i / 32) * 6.2832)]);
function hoop3(g, v, r, cam, w, h) { g.beginPath(); for (const [c, q] of RING) { v3.set(v.x + c * r, 0.06, v.z + q * r).project(cam); if (v3.z > 1) return false; g.lineTo(((v3.x + 1) / 2) * w, ((1 - v3.y) / 2) * h); } return true; }
function hands(H, ses, cam, w, h, u) {
  const g = H.g, s = ses.sim, L = ses.humans, n = L.length, W = Math.min(262 * u, (w - 16) / n - 10 * u), x0 = (w - (W + 10 * u) * n + 10 * u) / 2; L.forEach((b, i) => { const v = ses.view[b.id], C = jumpCue(s, b), pop = b.pop ?? POPS;
    if (C) { const col = C.now ? '#4fe07f' : CREAM; for (const [r, k, c] of [[1.15, 5, INK], [1.15, 2.5, C.now ? col : PLUM], [1.15 + C.u * 1.9, 7, INK], [1.15 + C.u * 1.9, C.now ? 5 : 3.5, col]]) if (hoop3(g, v, r, cam, w, h)) { g.strokeStyle = c; g.lineWidth = k * u; g.stroke(); } }
    if (pop < POPS - 0.05 && s.side === b.team) { v3.set(v.x, v.y - 0.3, v.z).project(cam); if (v3.z < 1) { const x = ((v3.x + 1) / 2) * w, y = ((1 - v3.y) / 2) * h + 23 * u; for (let k = 0; k < POPS; k++) { const X = x + (k - (POPS - 1) / 2) * 18 * u - 7 * u, full = Math.max(0, Math.min(1, pop - k)); box(g, X - 1.5 * u, y - 1.5 * u, 17 * u, 8 * u, 3 * u, INK, 0.8); g.fillStyle = full < 1 ? '#a5793a' : GOLD; g.fillRect(X, y, 14 * u * full, 5 * u); } } }
    if (b.shone && s.time - b.shone.t < 2.2 && BOOK[b.shone.id] && !boardOf(s, b)) { const up = (b.read && s.time - b.read.t < 2.6) || (b.due && !(b.fire > 0)), n = BOOK[b.shone.id][0], z = 14 * u, sw = Math.min(W - 66 * u, wOf(g, n, z) + 34 * u), x = x0 + i * (W + 10 * u), y = h - (up ? 138 : 92) * u, a = Math.min(1, (s.time - b.shone.t) * 8); box(g, x, y + (1 - a) * 10 * u, sw, 22 * u, 11 * u, INK, 0.93 * a); g.fillStyle = BADGE_INK[b.tiers?.[b.shone.id] ?? 1]; g.beginPath(); g.arc(x + 13 * u, y + (1 - a) * 10 * u + 11 * u, 6 * u, 0, 7); g.fill(); put(g, fitPx(g, n, sw - 32 * u, z), x + 25 * u, y + (1 - a) * 10 * u + 16 * u, z, CREAM); }
    if (boardOf(s, b)) return; const R = b.read && s.time - b.read.t < 2.6 ? b.read : null, due = b.due && !(b.fire > 0); if (!R && !due) return; const x = x0 + i * (W + 10 * u), y = h - 112 * u, K = W - (b.card?.grade && (s.played ?? 0) >= 25 ? 66 * u : 0), sg = ses.input?.families?.(b.human)[0] ?? 'sony';
    box(g, x, y, K, 40 * u, 12 * u); if (due && !R) { put(g, fitPx(g, 'Takeover ready', K - 24 * u, 16 * u), x + 12 * u, y + 17 * u, 16 * u, '#ff9a3d'); put(g, fitPx(g, padWords('Click the right stick', sg), K - 24 * u, 13 * u), x + 12 * u, y + 33 * u, 13 * u, CREAM); return; }
    put(g, fitPx(g, R.word, K - 24 * u, 16 * u), x + 12 * u, y + 17 * u, 16 * u, R.good ? '#7ff5c0' : R.word === 'Perfect' ? GOLD : '#ff9a8a'); put(g, fitPx(g, `${R.cover < 5 ? 'Wide open' : `${R.cover}% covered`}${R.tempo ? `, ${{ good: 'good rhythm', fast: 'rushed rhythm', slow: 'slow rhythm' }[R.tempo] ?? R.tempo}` : ''}`, K - 24 * u, 13 * u), x + 12 * u, y + 33 * u, 13 * u, R.cover > 55 ? '#ff9a8a' : CREAM); });
}
/** Both line-ups while everybody walks on. */
function intro(H, s, w, h, u) {
  const g = H.g, n = Math.max(...[0, 1].map((t) => s.birds.filter((b) => b.team === t).length)), row = 30 * u, W = Math.min(330 * u, w * 0.36), HH = 62 * u + n * row, y = h * 0.5 - HH / 2;
  [1, 0].forEach((t, i) => { const x = i ? w - W - 22 * u : 22 * u, c = s.clubs[t], L = s.birds.filter((b) => b.team === t); if (!L.length) return; box(g, x, y, W, HH, 18 * u); g.fillStyle = c.color; g.beginPath(); g.roundRect(x, y, W, 40 * u, [18 * u, 18 * u, 0, 0]); g.fill(); put(g, c.name, x + W / 2, y + 27 * u, 19 * u, INK, 'center', W - 20 * u);
    L.forEach((b, k) => { const Y = y + 62 * u + k * row; put(g, `${b.ovr}`, x + 16 * u, Y, 20 * u, GOLD); const kind = fitPx(g, b.type, W * 0.5, 14 * u); put(g, labelPx(g, b, W - 72 * u - wOf(g, kind, 14 * u), 18 * u), x + 52 * u, Y, 18 * u, b.human >= 0 ? GOLD : CREAM); put(g, kind, x + W - 14 * u, Y, 14 * u, '#ffc9e3', 'right'); }); });
}
/** Tables from game.sheet, side by side or on top of each other. Golf uses it too. A row with a place (r.place) is an athlete: the name keeps its own cell, and the place is added to it as it is drawn. */
export function sheetOf(H, tables, x, y, W, u, wide = 0.27) {
  const g = H.g, row = 23 * u; let Y = y; for (const T of tables) { const cols = T.heads.length - 1, first = W * wide, cw = (W - first - 14 * u) / cols, HH = 34 * u + row * (T.rows.length + 1); box(g, x, Y, W, HH, 14 * u, INK, 0.95); if (T.title) { g.fillStyle = T.color ?? PLUM; g.beginPath(); g.roundRect(x, Y, W, 28 * u, [14 * u, 14 * u, 0, 0]); g.fill(); put(g, fitPx(g, T.title, W - 28 * u, 17 * u), x + 14 * u, Y + 20 * u, 17 * u, INK); }
    T.heads.forEach((t, i) => { if (i) put(g, fitPx(g, t, cw - 2, 12 * u), x + first + cw * (i - 0.5), Y + 45 * u, 12 * u, '#ffc9e3', 'center'); }); T.rows.forEach((r, k) => { const yy = Y + 45 * u + row * (k + 1); if (r.sum) { g.fillStyle = PLUM; g.fillRect(x + 8 * u, yy - 16 * u, W - 16 * u, 1.5 * u); } r.cells.forEach((c, i) => put(g, i || !r.place ? fitPx(g, c, i ? cw - 2 : first - 14 * u, 15 * u) : labelPx(g, { name: c, position: r.place }, first - 14 * u, 15 * u), i ? x + first + cw * (i - 0.5) : x + 14 * u, yy, 15 * u, r.colors?.[i] ?? (r.me ? GOLD : CREAM), i ? 'center' : 'left')); }); Y += HH + 10 * u; }
  return Y;
}
/** The buttons over friends while the icon button is down, the plays to pick from, and what the coach just heard. */
function talk(H, ses, cam, w, h, u) {
  const g = H.g, s = ses.sim, knob = (x, y, k, r, sg) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = SIGN_INK[k]; g.lineWidth = r * 0.16; g.stroke(); put(g, sg[k], x, y + r * 0.36, r * 1.05, SIGN_INK[k], 'center'); };
  // control moves from bird to bird, so a marker always says which one is yours
  ses.humans.forEach((b) => { const v = ses.view[b.id]; v3.set(v.x, v.y + 4.7, v.z).project(cam); if (v3.z > 1 || b.aim || b.slam) return; const x = Math.min(w - 16 * u, Math.max(16 * u, ((v3.x + 1) / 2) * w)), y = Math.max(96 * u, ((1 - v3.y) / 2) * h), r = 9 * u; g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y - r); g.lineTo(x, y + r * 0.7); g.closePath(); g.stroke(); g.fill(); if (ses.humans.length > 1) put(g, `P${b.human + 1}`, x, y - r * 1.5, 14 * u, GOLD, 'center'); });
  // on defence: a small arrow beside your bird that points at the one to guard
  ses.humans.forEach((b) => { const m = dutyOf(s, b), v = ses.view[b.id], q = m && ses.view[m.id]; if (!q) return; const d = Math.hypot(q.x - v.x, q.z - v.z); if (d < 0.6) return; v3.set(v.x, v.y + 1.4, v.z).project(cam); if (v3.z > 1) return; const x = v3.x, y = v3.y; v3.set(v.x + ((q.x - v.x) / d) * 1.2, v.y + 1.4, v.z + ((q.z - v.z) / d) * 1.2).project(cam); const a = Math.atan2(-(v3.y - y) * h, (v3.x - x) * w), R = 46 * u, X = ((x + 1) / 2) * w + Math.cos(a) * R, Y = ((1 - y) / 2) * h + Math.sin(a) * R, r = 10 * u; g.save(); g.translate(X, Y); g.rotate(a); g.beginPath(); g.moveTo(r * 1.3, 0); g.lineTo(-r * 0.8, r); g.lineTo(-r * 0.3, 0); g.lineTo(-r * 0.8, -r); g.closePath(); g.strokeStyle = INK; g.lineWidth = 4 * u; g.lineJoin = 'round'; g.stroke(); g.fillStyle = '#7ff5c0'; g.fill(); g.restore(); });
  ses.humans.forEach((b, n) => { const sg = SIGNS[ses.input?.families?.(b.human)[0]] ?? SIGNS.sony, C = s.coach[b.team], ours = s.side === b.team, open = C.menu > s.time;
    if (b.icons || (open && !ours)) icons(s, b).slice(0, 4).forEach((m, k) => { if (m.human >= 0 && s.ball.by !== b.id) return; const v = ses.view[m.id]; v3.set(v.x, v.y + 5, v.z).project(cam); if (v3.z < 1) knob(Math.min(w - 20 * u, Math.max(20 * u, ((v3.x + 1) / 2) * w)), Math.max(90 * u, ((1 - v3.y) / 2) * h), k, 17 * u, sg); });
    if (open && ours) { const L = ['pass', 'bounce', 'shoot', 'lob'], W = 232 * u, x = 16 * u + n * (W + 8 * u), y = h * 0.5 - 70 * u; box(g, x, y, W, 140 * u, 14 * u); L.forEach((q, k) => { knob(x + 24 * u, y + (24 + k * 31) * u, k, 12 * u, sg); put(g, PLAYS[q][1], x + 46 * u, y + (30 + k * 31) * u, 17 * u, CREAM, 'left', W - 58 * u); }); }
    if (C.list > s.time && ses.humans.findIndex((q) => q.team === b.team) === n) { const L = plansFor(s, ours), now = ours ? C.off : C.def, rowH = 25 * u, W = 236 * u, x = 16 * u + n * (W + 8 * u), HH = (L.length + 1) * rowH + 14 * u, y = Math.max(70 * u, h * 0.5 - HH / 2); box(g, x, y, W, HH, 14 * u, INK, 0.92); put(g, ours ? 'How to attack' : 'How to defend', x + 14 * u, y + 21 * u, 16 * u, GOLD); L.forEach((q, k) => { const Y = y + 14 * u + rowH * (k + 1), on = q === now; if (on) box(g, x + 6 * u, Y - 3 * u, W - 12 * u, rowH - 2 * u, 8 * u, PLUM, 1); g.strokeStyle = on ? GOLD : '#ffc9e3'; g.lineWidth = 2 * u; g.strokeRect(x + 15 * u, Y + 2 * u, 12 * u, 12 * u); if (on) { g.beginPath(); g.moveTo(x + 17 * u, Y + 8 * u); g.lineTo(x + 20 * u, Y + 12 * u); g.lineTo(x + 27 * u, Y); g.stroke(); } put(g, (ours ? OFFENCE : DEFENCE)[q], x + 38 * u, Y + 13 * u, 15 * u, on ? GOLD : CREAM, 'left', W - 50 * u); }); }
    const Q = C.play; if (Q && ours) { const m = ses.view[Q.by]; v3.set(m.x, m.y + 4.9, m.z).project(cam); const word = { pick: Q.st === 'set' ? 'Screen' : Q.st === 'go' ? 'Coming' : Q.roll === 'fade' ? 'Pops out' : 'Rolls', post: 'Post up', three: 'For three', cut: 'Up top', iso: '' }[Q.kind]; if (v3.z < 1 && !b.icons && word) put(g, Q.st === 'form' ? 'Setting up' : word, ((v3.x + 1) / 2) * w, ((1 - v3.y) / 2) * h, 15 * u, GOLD, 'center'); } });
  const N = s.news; if (N && s.time < N.until) { const W = Math.min(420 * u, w - 30); box(g, (w - W) / 2, 74 * u, W, 28 * u, 12 * u); put(g, N.text, w / 2, 93 * u, 15 * u, s.clubs[N.team].color, 'center', W - 20 * u); }
}
/** The picture while a match stands still: black bars and a headline, or the two health bars of a fight and what its buttons do. */
function theatre(H, ses, w, h, u) {
  const g = H.g, s = ses.sim, S = s.show, bar = 54 * u; g.fillStyle = INK; g.fillRect(0, 0, w, bar); g.fillRect(0, h - bar, w, bar); const mine = ses.humans[0], fam = ses.input?.families?.(mine?.human ?? 0)[0] ?? 'sony', keys = !!mine?.inp?.keys, big = (t, y, z, col) => { g.font = `${z}px ${FONT}`; g.textAlign = 'center'; g.lineJoin = 'round'; g.lineWidth = z * 0.2; g.strokeStyle = INK; g.strokeText(t, w / 2, y, w - 20 * u); g.fillStyle = col; g.fillText(t, w / 2, y, w - 20 * u); };
  if (S.kind === 'hype') { const a = s.birds[S.a], k = Math.min(1, S.t * 5); big(S.text, h - bar - 34 * u, (30 + 26 * (1 - k)) * u, S.t > 3.3 ? CREAM : GOLD); put(g, s.clubs[a.team].name, 18 * u, 35 * u, 20 * u, s.clubs[a.team].color); put(g, keys ? 'Jump key: skip' : `${padWords('Cross', fam)}: skip`, w - 18 * u, h - 20 * u, 16 * u, '#ffc9e3', 'right'); return; }
  const T = S.t - S.at, names = S.sides.map((q) => s.birds[q.id]); if (S.st === 'beef') { big(T < 1.3 ? 'They have had enough of each other!' : `${names[0].name} against ${names[1].name}`, h - bar - 34 * u, 34 * u, GOLD); if (T > 1.3) big('Fight!', h * 0.24, 60 * u * Math.min(1, (T - 1.3) * 5), '#ff7a7a'); return; }
  // the camera looks from the far side, so the first bird stands on the right
  [1, 0].forEach((k, i) => { const F = S.sides[k], b = names[k], W = w * 0.4, x = i ? w - W - 16 * u : 16 * u, y = 16 * u, on = W * (F.hp / 100); g.fillStyle = PLUM; g.beginPath(); g.roundRect(x, y, W, 20 * u, 8 * u); g.fill(); g.fillStyle = F.hp < 30 ? '#ff7a7a' : b.color; if (on > 2) { g.beginPath(); g.roundRect(i ? x : x + W - on, y, on, 20 * u, 8 * u); g.fill(); } put(g, `${b.human >= 0 && ses.humans.length > 1 && b.human < 4 ? `P${b.human + 1}  ` : ''}${labelPx(g, b, W - 12 * u, 15 * u)}`, i ? x + W - 4 * u : x + 4 * u, y + 35 * u, 15 * u, b.human >= 0 ? GOLD : CREAM, i ? 'right' : 'left'); if (F.say && S.t - F.said < 0.8) put(g, fitPx(g, F.say, W - 8 * u, 22 * u), i ? x + W - 4 * u : x + 4 * u, y + 66 * u, 22 * u, GOLD, i ? 'right' : 'left'); });
  if (S.st === 'fight') { put(g, `${Math.max(0, Math.ceil(S.clock))}`, w / 2, 40 * u, 30 * u, S.clock < 6 ? '#ff7a7a' : CREAM, 'center'); const me = ses.humans.find((b) => names.includes(b)), f = me ? ses.input?.families?.(me.human)[0] ?? 'sony' : 'sony', k = !!me?.inp?.keys; put(g, !me ? 'Your birds are only watching this one' : k ? 'Jump: jab    F or /: haymaker    Hold G or ]: block    R or Backspace: dodge' : padWords('Square: jab    Triangle: haymaker    Hold L2: block    Circle: dodge', f), w / 2, h - 21 * u, 18 * u, CREAM, 'center', w - 24 * u); return; }
  if (S.st === 'end') big(S.ko ? `${names[S.won].name} wins by knockout!` : `${names[S.won].name} wins it on points!`, h - bar - 34 * u, 34 * u, GOLD); else big('Both of them are ejected!', h - bar - 34 * u, 34 * u, '#ff7a7a');
}
export function hoopsHUD(H, ses, w, h, u, cam) {
  if (ses.sim.show && ses.sim.phase === 'play') return theatre(H, ses, w, h, u);
  const s = ses.sim, g = H.g; bug(H, s, w, u); if (cam && s.phase === 'play' && !(s.pause > 0) && !s.free) { hands(H, ses, cam, w, h, u); talk(H, ses, cam, w, h, u); } if (s.phase === 'countdown') return s.gym ? undefined : intro(H, s, w, h, u); if (s.phase === 'play') { cards(H, ses, w, h, u); boards(H, ses, w, h, u); }
  if (s.pause > 0 && s.phase === 'play') { const film = ses.set.showing?.(); if (film) { box(g, 20 * u, 84 * u, 250 * u, 58 * u, 14 * u); put(g, '● Replay', 36 * u, 108 * u, 20 * u, '#ff7a7a'); put(g, film.text, 36 * u, 131 * u, 15 * u, CREAM, 'left', 220 * u); return; } if (waiting(s) && ses.humans.length) { const t = `${s.next === 'rest' ? 'Timeout' : 'Break'}: ${Math.ceil(s.pause)}`; box(g, w / 2 - 110 * u, 74 * u, 220 * u, 36 * u, 12 * u); put(g, t, w / 2, 99 * u, 22 * u, GOLD, 'center'); return; } const W = Math.min(720 * u, w - 30), k = Math.min(u, (h - 170 * u) / (2 * (45 + 23 * (s.deal.size + 2 + Math.max(...s.squad.map((L) => L.length)))))), Y = sheetOf(H, s.game.sheet(s), (w - W) / 2, 78 * u, W, k); const b = s.game.star(s), head = 'Best so far: ', tail = `, ${s.game.card(s, b)}${ses.humans.length ? '.  D-pad down: make changes' : ''}`; H.text(`${head}${labelPx(g, b, Math.max(40 * u, w - 40 * u - wOf(g, head + tail, 18 * u)), 18 * u)}${tail}`, w / 2, Math.min(h - 78 * u, Y + 16 * u), 18 * u, { align: 'center', color: GOLD }); }
  const F = s.free && s.birds[s.free.by]; if (F && s.phase === 'play') { const tail = ` at the line: ${Math.max(1, s.free.left)} to go`, t = `${labelPx(g, F, 320 * u - wOf(g, tail, 17 * u), 17 * u)}${tail}`; box(g, w / 2 - 170 * u, 70 * u, 340 * u, 30 * u, 12 * u); put(g, t, w / 2, 91 * u, 17 * u, GOLD, 'center'); }
}
