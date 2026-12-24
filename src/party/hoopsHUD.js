// The broadcast side of Flamingsketball: score bug, line-ups before the tip, the box score in the breaks, and a small card for every player at this screen.
import { Vector3 } from 'three';
import { COURT, periodName } from './hoopsGame.js';
import { boardOf, nextFor, rowsOf, waiting } from './hoopsBoard.js';
import { padWords } from '../input/pads.js';
import { PLAYS, TAKES, TIERS, icons, tierOf, zoneOf } from './hoopsCoach.js';

const v3 = new Vector3(), SIGNS = { sony: ['✕', '○', '□', '△'], xbox: ['A', 'B', 'X', 'Y'], nintendo: ['B', 'A', 'Y', 'X'], steam: ['A', 'B', 'X', 'Y'], plain: ['↓', '→', '←', '↑'] }, SIGN_INK = ['#7fb8ff', '#ff8a9a', '#ff9ae0', '#7ff5c0'], TIER_INK = ['#8fd8ff', '#8fd8ff', '#ffc9e3', '#ffd21f', '#ff9a3d', '#ff7a14'];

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
  [1, 0].forEach((t, i) => { for (let k = 0; k < s.coach[t].left; k++) { g.fillStyle = GOLD; g.beginPath(); g.arc(x + (i ? W - 26 * u - k * 9 * u : 26 * u + k * 9 * u), y + h + 7 * u, 2.6 * u, 0, 7); g.fill(); } });
  const X = x + side; g.fillStyle = PLUM; g.fillRect(X, y, mid, h); put(g, periodName(s), X + mid / 2, y + 17 * u, 13 * u, '#ffc9e3', 'center'); put(g, time(s.clock), X + mid / 2 - 16 * u, y + 41 * u, 25 * u, s.clock < 10 ? '#ff9a8a' : CREAM, 'center'); const live = s.side >= 0 && s.shot > 0 && !s.free; put(g, live ? `${Math.ceil(s.shot)}` : '–', X + mid - 12 * u, y + 41 * u, 20 * u, s.shot < 5 && live ? '#ff7a7a' : GOLD, 'right');
}
/** Points, rebounds, assists, breath and the way to a takeover. */
function cards(H, ses, w, h, u) {
  const g = H.g, s = ses.sim, L = ses.humans, n = L.length, W = Math.min(262 * u, (w - 16) / n - 10 * u), x0 = (w - (W + 10 * u) * n + 10 * u) / 2, y = h - 66 * u;
  L.forEach((b, i) => { const x = x0 + i * (W + 10 * u); box(g, x, y, W, 54 * u, 14 * u); g.strokeStyle = b.color; g.lineWidth = 3 * u; g.stroke(); put(g, L.length > 1 ? `P${b.human + 1}  ${b.name}` : b.name, x + 14 * u, y + 21 * u, 17 * u, b.fire > 0 ? '#ff9a3d' : CREAM, 'left', W - 74 * u); put(g, `${b.ovr}`, x + W - 13 * u, y + 21 * u, 17 * u, GOLD, 'right'); const T = tierOf(b), z = s.ball.by === b.id && b.spots[zoneOf(b, COURT.hoops[b.team])]; put(g, `${b.pts} pts  ${b.reb} reb  ${b.ast} ast`, x + 14 * u, y + 38 * u, 13 * u, '#ffc9e3', 'left', W * 0.55); put(g, z > 0 ? 'Hot spot' : z < 0 ? 'Cold spot' : T === 5 ? TAKES[b.take][0] : b.fouls > 3 ? `${b.fouls} fouls` : TIERS[T], x + W - 13 * u, y + 38 * u, 13 * u, z > 0 ? '#ff9a3d' : z < 0 ? '#8fd8ff' : TIER_INK[T], 'right', W * 0.36);
    const X = x + 14 * u, bw = W - 28 * u; g.fillStyle = PLUM; g.fillRect(X, y + 43 * u, bw, 8 * u); g.fillStyle = b.energy < 0.4 ? '#ff7a7a' : '#7ff5c0'; g.fillRect(X, y + 49 * u, bw * b.energy, 2.5 * u); g.fillStyle = b.fire > 0 ? '#ff7a14' : GOLD; g.fillRect(X, y + 43 * u, bw * (b.fire > 0 ? b.fire / 14 : Math.max(0, b.heat)), 4 * u); });
}
/** The coach's board of every player at this screen, right above their own card. */
function boards(H, ses, w, h, u) {
  const g = H.g, s = ses.sim, L = ses.humans, n = L.length, still = s.pause > 0; L.forEach((b, i) => {
    const Q = boardOf(s, b); if (!Q) return; const W0 = Math.min(262 * u, (w - 16) / n - 10 * u), x0 = (w - (W0 + 10 * u) * n + 10 * u) / 2 + i * (W0 + 10 * u), W = n < 3 ? Math.min(430 * u, (w - 40 * u) / n - 10 * u) : W0, x = n < 3 ? (w - n * (W + 10 * u) + 10 * u) / 2 + i * (W + 10 * u) : x0, R = rowsOf(s, b.team), row = (still ? 31 : 26) * u, HH = 38 * u + row * (R.length + 1) + (still ? 26 * u : 0), y = h - 76 * u - HH, C = s.coach[b.team], z = (n < 3 ? 17 : 14) * u, half = W * 0.52, pad = ses.input?.families?.(b.human)[0] ?? 'sony';
    box(g, x, y, W, HH, 14 * u, INK, 0.95); g.fillStyle = s.clubs[b.team].color; g.beginPath(); g.roundRect(x, y, W, 28 * u, [14 * u, 14 * u, 0, 0]); g.fill(); put(g, n > 1 ? `P${b.human + 1} coach` : 'Coach', x + 14 * u, y + 20 * u, 17 * u, INK); put(g, still ? 'Swaps when play goes on' : 'Swaps at the next whistle', x + W - 14 * u, y + 20 * u, 13 * u, INK, 'right', W * 0.62);
    const line = (k, name, energy, word, col, on) => { const Y = y + 32 * u + row * k; if (on) box(g, x + 6 * u, Y, W - 12 * u, row - 2 * u, 8 * u, PLUM, 1); const T = Y + row * 0.66; put(g, name, x + 14 * u, T, z, CREAM, 'left', half - 52 * u); if (energy !== null) { g.fillStyle = '#4a2368'; g.fillRect(x + half - 34 * u, T - z * 0.55, 30 * u, 6 * u); g.fillStyle = energy < 0.4 ? '#ff7a7a' : '#7ff5c0'; g.fillRect(x + half - 34 * u, T - z * 0.55, 30 * u * energy, 6 * u); } put(g, on ? `‹  ${word}  ›` : word, x + half + (W - half) / 2, T, z, col, 'center', W - half - 12 * u); };
    line(0, 'Timeout', null, still ? `${C.left} left` : s.wantRest === b.team ? 'Called' : C.left ? `Call it, ${C.left} left` : 'None left', C.left ? GOLD : '#ffc9e3', Q.row === 0); R.forEach((q, k) => { const p = nextFor(s, q); line(k + 1, q.name, q.energy, p ? `${p.name}, ${Math.round(p.energy * 100)}%` : s.squad[b.team].length ? 'Stays on' : 'No bench', p ? '#7ff5c0' : '#ffc9e3', Q.row === k + 1); });
    if (still) put(g, Q.ready ? 'Ready. Waiting for the others' : b.inp?.keys ? 'Jump key: ready to play on' : `${padWords('Cross', pad)}: ready to play on`, x + W / 2, y + HH - 10 * u, 15 * u, Q.ready ? '#7ff5c0' : GOLD, 'center', W - 20 * u); });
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
/** The buttons over friends while the icon button is down, the plays to pick from, and what the coach just heard. */
function talk(H, ses, cam, w, h, u) {
  const g = H.g, s = ses.sim, knob = (x, y, k, r, sg) => { g.fillStyle = INK; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.strokeStyle = SIGN_INK[k]; g.lineWidth = r * 0.16; g.stroke(); put(g, sg[k], x, y + r * 0.36, r * 1.05, SIGN_INK[k], 'center'); };
  // control moves from bird to bird, so a marker always says which one is yours
  ses.humans.forEach((b) => { const v = ses.view[b.id]; v3.set(v.x, v.y + 4.7, v.z).project(cam); if (v3.z > 1 || b.aim || b.slam) return; const x = Math.min(w - 16 * u, Math.max(16 * u, ((v3.x + 1) / 2) * w)), y = Math.max(96 * u, ((1 - v3.y) / 2) * h), r = 9 * u; g.fillStyle = GOLD; g.strokeStyle = INK; g.lineWidth = 3 * u; g.beginPath(); g.moveTo(x - r, y - r); g.lineTo(x + r, y - r); g.lineTo(x, y + r * 0.7); g.closePath(); g.stroke(); g.fill(); if (ses.humans.length > 1) put(g, `P${b.human + 1}`, x, y - r * 1.5, 14 * u, GOLD, 'center'); });
  ses.humans.forEach((b, n) => { const sg = SIGNS[ses.input?.families?.(b.human)[0]] ?? SIGNS.sony, C = s.coach[b.team], ours = s.side === b.team, open = C.menu > s.time;
    if (b.icons || (open && !ours)) icons(s, b).slice(0, 4).forEach((m, k) => { const v = ses.view[m.id]; v3.set(v.x, v.y + 5, v.z).project(cam); if (v3.z < 1) knob(Math.min(w - 20 * u, Math.max(20 * u, ((v3.x + 1) / 2) * w)), Math.max(90 * u, ((1 - v3.y) / 2) * h), k, 17 * u, sg); });
    if (open && ours) { const L = ['pass', 'bounce', 'shoot', 'lob'], W = 232 * u, x = 16 * u + n * (W + 8 * u), y = h * 0.5 - 70 * u; box(g, x, y, W, 140 * u, 14 * u); L.forEach((q, k) => { knob(x + 24 * u, y + (24 + k * 31) * u, k, 12 * u, sg); put(g, PLAYS[q][1], x + 46 * u, y + (30 + k * 31) * u, 17 * u, CREAM, 'left', W - 58 * u); }); }
    const Q = C.play; if (Q && ours) { const m = ses.view[Q.by]; v3.set(m.x, m.y + 4.9, m.z).project(cam); const word = { pick: Q.st === 'set' ? 'Screen' : Q.st === 'go' ? 'Coming' : Q.roll === 'fade' ? 'Pops out' : 'Rolls', post: 'Post up', three: 'For three', cut: 'Up top', iso: '' }[Q.kind]; if (v3.z < 1 && !b.icons && word) put(g, Q.st === 'form' ? 'Setting up' : word, ((v3.x + 1) / 2) * w, ((1 - v3.y) / 2) * h, 15 * u, GOLD, 'center'); } });
  const N = s.news; if (N && s.time < N.until) { const W = Math.min(420 * u, w - 30); box(g, (w - W) / 2, 74 * u, W, 28 * u, 12 * u); put(g, N.text, w / 2, 93 * u, 15 * u, s.clubs[N.team].color, 'center', W - 20 * u); }
}
export function hoopsHUD(H, ses, w, h, u, cam) {
  const s = ses.sim, g = H.g; bug(H, s, w, u); if (cam && s.phase === 'play' && !(s.pause > 0) && !s.free) talk(H, ses, cam, w, h, u); if (s.phase === 'countdown') return intro(H, s, w, h, u); if (s.phase === 'play') { cards(H, ses, w, h, u); boards(H, ses, w, h, u); }
  if (s.pause > 0 && s.phase === 'play') { const film = ses.set.showing?.(); if (film) { box(g, 20 * u, 84 * u, 250 * u, 58 * u, 14 * u); put(g, '● Replay', 36 * u, 108 * u, 20 * u, '#ff7a7a'); put(g, film.text, 36 * u, 131 * u, 15 * u, CREAM, 'left', 220 * u); return; } if (waiting(s) && ses.humans.length) { const t = `${s.next === 'rest' ? 'Timeout' : 'Break'}: ${Math.ceil(s.pause)}`; box(g, w / 2 - 110 * u, 74 * u, 220 * u, 36 * u, 12 * u); put(g, t, w / 2, 99 * u, 22 * u, GOLD, 'center'); return; } const W = Math.min(720 * u, w - 30), k = Math.min(u, (h - 170 * u) / (2 * (45 + 23 * (s.deal.size + 2 + Math.max(...s.squad.map((L) => L.length)))))), Y = sheetOf(H, s.game.sheet(s), (w - W) / 2, 78 * u, W, k); const b = s.game.star(s); H.text(`Best so far: ${b.name}, ${s.game.card(s, b)}${ses.humans.length ? '.  D-pad down: make changes' : ''}`, w / 2, Math.min(h - 78 * u, Y + 16 * u), 18 * u, { align: 'center', color: GOLD }); }
  const F = s.free && s.birds[s.free.by]; if (F && s.phase === 'play') { const t = `${F.name} at the line: ${Math.max(1, s.free.left)} to go`; box(g, w / 2 - 170 * u, 70 * u, 340 * u, 30 * u, 12 * u); put(g, t, w / 2, 91 * u, 17 * u, GOLD, 'center', 320 * u); }
}
