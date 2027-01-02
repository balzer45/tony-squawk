// Party overlays: scores, clock, name tags, crosshair and the dance arrows. Draws with the race HUD's canvas and lettering.
import { pitchHUD } from './pitchHUD.js';
import { cutting } from './cut.js';
import { filming, showHUD } from './film.js';
import { parkHUD } from './parkHUD.js';
import { Vector3 } from 'three';
import { clamp } from '../core/math.js';
import { ord } from '../ui/HUD.js';
import { WEAPONS } from './brawl.js';
import { opsHUD } from './opsHUD.js';
import { islandMap } from './royaleHUD.js';
import { TEAMS, TEAM_NAMES } from './teams.js';
import { DUNK, squeeze, sweet } from './hoops.js';
const FULL = { pro: true };
import { hoopsHUD } from './hoopsHUD.js';
import { tennisHUD } from './tennisHUD.js';
import { golfCard, golfPane } from './golfHUD.js';
import { decaCard, decaPane } from './decaHUD.js';
import { flightHUD } from './longshotHUD.js';

import { flootHUD } from './flootHUD.js';
import { clipName, playerLabel } from './sportRotation.js';
import { motorHUD } from '../motor/motorHUD.js';
import { quizHUD } from './quizHUD.js';
import { kingdomHUD } from './kingdomHUD.js';
import { fakeHUD } from './fakeHUD.js';
import { gabHUD } from './gabHUD.js';

const CREAM = '#fff3d1', INK = '#2a0d3f', PLUM = '#5b2a7d', v3 = new Vector3(), LANES = ['#ff3f97', '#35c4ff', '#4fe07f', '#ffd21f'];
const clock = (t) => { const n = Math.max(0, Math.ceil(t)); return n >= 60 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, '0')}` : `${n}`; };
/** A name that fits the room it is given: shortened with an ellipsis, never squeezed sideways. */
const fitText = (g, text, max) => { const t = String(text ?? ''); if (!(max > 0) || g.measureText(t).width <= max) return t; let cut = t; while (cut.length > 1 && g.measureText(`${cut.trimEnd()}…`).width > max) cut = cut.slice(0, -1); return `${cut.trimEnd()}…`; };
/** What to print beside a name. */
export function tally(s, b) { const G = s.game; return G.card ? G.card(s, b) : G.timed ? (b.finished ? `${b.finishTime.toFixed(1)} s` : `${Math.round((b.prog / s.course.length) * 100)}%`) : G.survival ? (b.out ? 'Out' : 'In') : `${b.score}`; }

export function drawParty(H, ses, ps, dt, quiet = false) {
  const s = ses.sim, g = H.g, { w, h } = H, u = clamp(Math.min(w / 1200, h / 760), 0.55, 1.4) * (H.size ?? 1); const T = (t, x, y, z, o) => H.text(t, x, y, z, o);
  if (quiet) return ses.shared ? undefined : borders();
  if (ses.director?.mode) return ses.director.hud(H, w, h, u);
  if (s.id === 'hoops') { if (!(s.pause > 0) && s.phase !== 'countdown') { tags(H, ses, ps[0], 0, 0, w, h, u); if (s.phase === 'play') for (const b of ses.humans) { breath(H, b, ses.view[b.id], ps[0].camera, w, h, u); shotMeter(H, b, ses.view[b.id], ps[0].camera, 0, 0, w, h, u, ses.settings?.meter); } } hoopsHUD(H, ses, w, h, u, ps[0].camera); if (!(s.pause > 0)) called(H, s, w, h, u); message(H, ses, 0, 0, w, h, u, null, dt); return; }
  if (s.game.motor) { motorHUD(H, ses, ps, dt); borders(); return; }
  if (filming(s) || cutting(s)) return showHUD(H, s, w, h, u);
  if (s.game.view) { if (s.phase === 'countdown') tags(H, ses, ps[0], 0, 0, w, h, u); (s.game.web ? gabHUD : s.id === 'quiz' ? quizHUD : s.id === 'who' ? fakeHUD : kingdomHUD)(H, ses, w, h, u, ps[0].camera); if (s.phase !== 'play') message(H, ses, 0, 0, w, h, u, null, dt); return; }
  if (s.game.park) { parkHUD(H, ses, w, h, u, ps[0].camera); message(H, ses, 0, 0, w, h, u, null, dt); return; }
  if (s.id === 'soccer') { pitchHUD(H, ses, w, h, u, ps[0].camera); message(H, ses, 0, 0, w, h, u, null, dt); return; }
  if (s.id === 'flootball') { flootHUD(H, ses, w, h, u, ps[0].camera); message(H, ses, 0, 0, w, h, u, null, dt); return; }
  if (ses.shared) { tags(H, ses, ps[0], 0, 0, w, h, u); if (s.game.sprint && s.phase === 'play') for (const b of ses.humans) breath(H, b, ses.view[b.id], ps[0].camera, w, h, u); if (s.id !== 'tennis') chips(H, s, w, h, u); if (s.id === 'danceOff') dance(H, ses, w, h, u); if (s.id === 'fishing') s.birds.forEach((b) => reel(H, s, b, ps[0].camera, 0, 0, w, h, b.human >= 0 ? u : u * 0.7)); if (s.id === 'tennis') { tennisHUD(H, ses, w, h, u, ps[0].camera); message(H, ses, 0, 0, w, h, u, null, dt); return; } if (s.id === 'baseball') { ballpark(H, s, w, h, u); message(H, ses, 0, 0, w, h, u, null, dt); return; } const left = s.limit - Math.max(0, s.time); const plate = s.phase === 'play' && s.game.sign?.(s); if (s.game.mini) extras(H, ses, ps[0], w, h, u); if (plate) sign(H, plate, w, h, u, s.game.plate ?? 0.5); else if (!s.game.hidden && (s.id !== 'danceOff' || s.phase === 'countdown')) T(clock(left), w / 2, 50 * u, 42 * u, { align: 'center', color: left < 10 ? '#ff7a7a' : CREAM }); if (s.game.teams) { T(s.goals[1], w / 2 - 92 * u, 54 * u, 52 * u, { align: 'center', color: '#7fdcff' }); T(s.goals[0], w / 2 + 92 * u, 54 * u, 52 * u, { align: 'center', color: '#ff7ab8' }); } message(H, ses, 0, 0, w, h, u, null, dt); return; }
  ps.forEach((p) => {
    const X = p.x * w, Y = (1 - p.y - p.h) * h, W = p.w * w, HH = p.h * h, k = clamp(Math.min(W / 760, HH / 400), 0.55, 1.4) * (H.size ?? 1), m = 18 * k, b = p.seat; g.save(); g.beginPath(); g.rect(X, Y, W, HH); g.clip(); if (s.id === 'ops' || s.isle) { opsHUD(H, ses, b, p, X, Y, W, HH, k, m); message(H, ses, X, Y, W, HH, k, b, dt); g.restore(); return; } if (s.stage !== 'card') tags(H, ses, p, X, Y, W, HH, k, b);
    if (s.id === 'decathlon') { decaPane(H, ses, b, p, X, Y, W, HH, k); if (s.stage !== 'card') message(H, ses, X, Y, W, HH, k, b, dt); g.restore(); return; }
    if (s.id === 'golf') { golfPane(H, ses, b, p, X, Y, W, HH, k); message(H, ses, X, Y, W, HH, k, b, dt); g.restore(); return; }
    const [, n, suf] = ord(b.rank).match(/(\d+)(\w+)/); T(n, X + m, Y + m + 44 * k, 56 * k, { color: b.rank === 1 ? '#ffd21f' : CREAM }); const nw = g.measureText(n).width; T(suf, X + m + nw + 3 * k, Y + m + 22 * k, 20 * k); const left = s.limit - Math.max(0, s.time); if (s.id !== 'longShot') T(clock(left), X + W / 2, Y + m + 26 * k, 32 * k, { align: 'center', color: left < 10 ? '#ff7a7a' : CREAM });
    const edge = X + W - m - (H.glass ? 52 : 0); /* beside the pause button of a touch screen */ T(s.game.timed ? tally(s, b) : `${b.score} ${b.score === 1 ? s.game.unit.replace(/s$/, '') : s.game.unit}`, edge, Y + m + 30 * k, 32 * k, { align: 'right' });
    if (s.id === 'brawl') brawler(H, s, b, X, Y, W, HH, k, m);
    else if (s.id === 'rollOut') { const L = s.game.L, few = L?.need && b.shrimp < L.need; T(`${b.shrimp}${L?.need ? ` of ${L.need}` : ''} shrimp${b.shrimp === 1 && !L?.need ? '' : 's'}`, edge, Y + m + 58 * k, 21 * k, { align: 'right', color: few ? '#ffb07a' : '#ffd21f' }); if (L && s.phase !== 'countdown') T(L.falls < 99 ? `Level ${L.n + 1}. Falls: ${b.falls} of ${L.falls}` : `Level ${L.n + 1}`, X + W / 2, Y + m + 50 * k, 17 * k, { align: 'center', color: b.falls > L.falls ? '#ff7a7a' : CREAM }); bar(g, X + W / 2 - 70 * k, Y + HH - m - 12 * k, 140 * k, 11 * k, clamp(b.charge / s.charges(b), 0, 1), '#5ff0df'); T('Dash', X + W / 2, Y + HH - m - 20 * k, 14 * k, { align: 'center' }); }
    if (s.id === 'longShot') flightHUD(H, ses, b, p, X, Y, W, HH, k, m);
    message(H, ses, X, Y, W, HH, k, b, dt); g.restore();
  });
  if (s.stage !== 'card') borders(); if (s.id === 'golf') golfCard(H, ses, w, h, u); else if (s.id === 'decathlon') decaCard(H, ses, w, h, u);
  /** The spare quarter shows the island, following whoever is still alive. */
  function quarter() { g.fillStyle = INK; g.fillRect(w / 2, h / 2, w / 2, h / 2); islandMap(H, s, ses.humans.find((b) => !b.out) ?? ses.humans[0], w / 2 + 8, h / 2 + 8, w / 2 - 16, h / 2 - 16, u); }
  function borders() { const n = ps.length; if (n < 2) return; g.fillStyle = INK; if (n > 2 || ses.settings.split === 'horizontal') g.fillRect(0, h / 2 - 2, w, 4); if (n > 2 || ses.settings.split !== 'horizontal') g.fillRect(w / 2 - 2, 0, 4, h); if (n === 3 && s.isle) quarter(); else if (n === 3) board(H, s, w / 2, h / 2, w / 2, h / 2); }
}
export function bar(g, x, y, w, h, v, col, back = PLUM) { g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3, y - 3, w + 6, h + 6, h); g.fill(); g.fillStyle = back; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (v > 0.01) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, Math.max(w * v, h * 0.7), h, h / 2); g.fill(); } }
/** Everyone's score along the bottom, in player order. The small ballpark lists the birds on the field only: eighteen chips cannot be read, and its own panel says the rest.
 *  A job word is printed only when it leaves the name its room; otherwise the name keeps the chip. Nothing is ever squeezed, or laid over its neighbour. */
function chips(H, s, w, h, u) {
  const fielding = s.id === 'baseball' && s.game.teams && s.birds.some((b) => b.role && b.role !== 'bench'), list = fielding ? s.birds.filter((b) => b.role !== 'bench') : s.birds, n = list.length; if (!n) return;
  const g = H.g, cw = Math.min(190 * u, (w - 20) / n - 8 * u), x0 = (w - (cw + 8 * u) * n + 8 * u) / 2, y = h - 58 * u, scoreSize = (s.id === 'baseball' ? 14 : 20) * u;
  list.forEach((b, i) => { const x = x0 + i * (cw + 8 * u); g.globalAlpha = b.out && s.game.survival ? 0.5 : 0.94; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, cw, 44 * u, 15 * u); g.fill(); if (b.human >= 0) { g.strokeStyle = '#ffd21f'; g.lineWidth = 2.5 * u; g.stroke(); } g.fillStyle = b.color; g.beginPath(); g.arc(x + 18 * u, y + 22 * u, 9 * u, 0, 7); g.fill(); g.textAlign = 'left'; g.fillStyle = CREAM;
    let t = s.id === 'baseball' ? job(s, b) : s.game.teams ? '' : tally(s, b); g.font = `${scoreSize}px "Arial Rounded MT Bold",system-ui`; let tw = t ? g.measureText(t).width : 0;
    if (tw && (cw - 44 * u - tw < 42 * u || cw - 44 * u - tw < labelWidth(g, playerLabel(b, b.position, 9), 15 * u))) { t = ''; tw = 0; }   /* the name and its place outrank the job word */
    g.font = `${15 * u}px "Arial Rounded MT Bold",system-ui`; g.fillText(labelPx(g, b, 15 * u, Math.max(30 * u, cw - 44 * u - tw)), x + 33 * u, y + 27 * u);
    if (t) { g.font = `${scoreSize}px "Arial Rounded MT Bold",system-ui`; g.textAlign = 'right'; g.fillStyle = b.rank === 1 && !b.out ? '#ffd21f' : CREAM; g.fillText(t, x + cw - 11 * u, y + 29 * u); } g.globalAlpha = 1; });
}
/** What a ballplayer is doing right now. */
function job(s, b) { const r = s.runs.find((q) => q.b === b); return s.phase !== 'play' ? '' : s.hold === b ? 'Has the ball' : b === s.batter && s.play !== 'live' ? 'Batting' : b === s.pitcher && s.play !== 'live' ? 'Pitching' : r ? (r.goal > r.p ? 'Running' : `On ${['', '1st', '2nd', '3rd'][r.p] ?? ''}`) : b.team === s.bat ? 'Waiting' : 'Fielding'; }
function ballpark(H, s, w, h, u) {
  const g = H.g, W = 292 * u, x = w - W - 16 * u, y = 14 * u, T = (t, a, b, z, o) => H.text(t, a, b, z, o), dots = (n, of, X, Y, col) => { for (let i = 0; i < of; i++) { g.beginPath(); g.arc(X + i * 17 * u, Y, 6 * u, 0, 7); g.fillStyle = i < n ? col : PLUM; g.fill(); } };
  g.globalAlpha = 0.93; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, W, 126 * u, 18 * u); g.fill(); g.globalAlpha = 1;
  for (let t = 0; t < 2; t++) { const Y = y + (32 + t * 34) * u; g.fillStyle = TEAMS[t]; g.beginPath(); g.roundRect(x + 13 * u, Y - 20 * u, 9 * u, 25 * u, 4 * u); g.fill(); T(TEAM_NAMES[t], x + 30 * u, Y, 21 * u, { color: s.bat === t ? '#ffd21f' : CREAM }); T(s.goals[t], x + 138 * u, Y, 27 * u, { align: 'right' }); }
  T(`${s.bat ? '▼' : '▲'} ${s.inning > 2 ? 'Extra' : `Inning ${s.inning}`}`, x + 14 * u, y + 108 * u, 18 * u, { color: '#ffc9e3' });
  const cx = x + W - 66 * u, cy = y + 40 * u, k = 21 * u; [[k, 0, 1], [0, -k, 2], [-k, 0, 3]].forEach(([a, b, n]) => { g.save(); g.translate(cx + a, cy + b); g.rotate(Math.PI / 4); g.fillStyle = s.runs.some((r) => Math.round(r.p) === n) ? '#ffd21f' : PLUM; g.fillRect(-10 * u, -10 * u, 20 * u, 20 * u); g.restore(); });
  [['Balls', s.balls, 2, '#7fdcff'], ['Strikes', s.strikes, 2, '#ffd21f'], ['Outs', s.outs, 2, '#ff7a7a']].forEach(([n, v, of, c], i) => { const Y = y + (78 + i * 19) * u; T(n, x + W - 58 * u, Y + 5 * u, 14 * u, { align: 'right' }); dots(v, of, x + W - 42 * u, Y, c); });
  called(H, s, w, h, u);
}
/** A word over the field that always fits its room: the letters shrink first, and only what still cannot fit is cut with an ellipsis.
 *  A comment from the referee or the umpire is a sentence, so it may get long; it is never squeezed sideways. */
function banner(H, text, x, y, size, max, color) {
  const g = H.g; let z = size, t = `${text}`;
  while (z > 20 && labelWidth(g, t, z) > max) z = Math.max(20, z * 0.94);
  if (labelWidth(g, t, z) > max) { const was = g.font; g.font = LABEL_FONT(z); while (t.length > 2 && g.measureText(`${t.trimEnd()}…`).width + z * 0.6 > max) t = t.slice(0, -1); t = `${t.trimEnd()}…`; g.font = was; }
  H.text(t, x, y, z, { align: 'center', color });
}
function called(H, s, w, h, u) { const c = s.call; if (c && s.time < c.until && s.phase === 'play') banner(H, c.text, w / 2, h * 0.24, 46 * u, w - 24 * u, c.color); }
/** Breath left for sprinting, at a bird's feet. Gone when it is full. */
function breath(H, b, v, cam, w, h, k) { if (b.wind > 0.985) return; v3.set(v.x, v.y - 0.3, v.z).project(cam); if (v3.z > 1) return; bar(H.g, ((v3.x + 1) / 2) * w - 30 * k, ((1 - v3.y) / 2) * h + 8 * k, 60 * k, 7 * k, b.wind, b.blown ? '#ff7a7a' : '#5ff0df'); }
/** A shot being lined up: let go while the bar is in the green. Afterwards, one word on how it went. Hangouts use it too. */
export function shotMeter(H, b, v, cam, X, Y, W, HH, k, style = 'bar') {
  const D = b.slam && b.slam.win > 0 && b.slam.win < 1 ? b.slam : null; if (!b.aim && !b.grade && !D) return; const g = H.g; v3.set(v.x, v.y + 3, v.z).project(cam); if (v3.z > 1) return; const x = clamp(X + ((v3.x + 1) / 2) * W, X + 80 * k, X + W - 80 * k), y = clamp(Y + ((1 - v3.y) / 2) * HH, Y + 90 * k, Y + HH - 70 * k);
  if (b.grade && !b.aim && !D) { H.text(b.grade.text, x, y - 62 * k, 25 * k, { align: 'center', color: b.grade.color }); return; }
  if (style === 'off') return; const best = D ? DUNK : b.aim.best, all = D ? 1.02 : best * 1.4, z = D ? D.win : sweet(b) * squeeze(FULL, b.aim.c ?? 0, b.aim.hard, b.aim.near);
  if (style === 'ring') { /* the same numbers, round the bird: it fills from the bottom, and the green piece is where to let go */ const R = 62 * k, a = (t) => Math.PI * (0.5 + 2 * clamp(t / all, 0, 1)), arc = (p, q, w, c) => { g.beginPath(); g.arc(x, y, R, p, q); g.lineWidth = w * k; g.strokeStyle = c; g.stroke(); }, n = a(D ? D.t / D.T : b.aim.t); arc(0, 6.2832, 15, INK); arc(0, 6.2832, 9, PLUM); arc(a(0), n, 9, '#ffc61a'); arc(a(best - z), a(best + z), 13, '#4fe07f'); arc(n - 0.05, n + 0.05, 19, CREAM); return; }
  const L = x + 46 * k, w = 15 * k, h = 96 * k, top = y - h / 2, at = (t) => top + h * (1 - clamp(t / all, 0, 1)); g.fillStyle = INK; g.beginPath(); g.roundRect(L - 4 * k, top - 4 * k, w + 8 * k, h + 8 * k, 11 * k); g.fill(); g.fillStyle = PLUM; g.fillRect(L, top, w, h); g.fillStyle = '#ffc61a'; const n = at(D ? D.t / D.T : b.aim.t); g.fillRect(L, n, w, top + h - n); g.fillStyle = '#4fe07f'; const a = at(best + z), e = at(best - z); g.fillRect(L - 3 * k, a, w + 6 * k, e - a); g.fillStyle = CREAM; g.fillRect(L - 6 * k, n - 2 * k, w + 12 * k, 4 * k);
}
function board(H, s, X, Y, W, HH) { const g = H.g, list = s.game.card ? [...s.birds].sort((a, b) => a.team - b.team || b.kills - a.kills) : s.ranked, n = list.length, st = Math.min(40, (HH - 30) / n); g.fillStyle = INK; g.fillRect(X, Y, W, HH); list.forEach((b, i) => { const y = Y + (HH - st * n) / 2 + st * (i + 0.72), z = st * 0.58; g.fillStyle = b.color; g.beginPath(); g.arc(X + W * 0.16, y - z * 0.34, z * 0.38, 0, 7); g.fill(); H.text(clipName(b.name, 20), X + W * 0.21, y, z, { color: b.human >= 0 ? '#ffd21f' : CREAM }); H.text(tally(s, b), X + W * 0.86, y, z, { align: 'right' }); }); }
/** Line strain over a bird that has a fish on. Green is safe; the bar turns red and the word changes when it is time to let go. Hangouts use it too. */
export function reel(H, s, b, cam, X, Y, W, HH, k) {
  const r = b.rod, g = H.g; if (!r || (r.st !== 'fight' && !(r.bite > 0)) || s.phase === 'done') return; v3.set(r.x, 1.3, r.z).project(cam); if (v3.z > 1) return; const x = clamp(X + ((v3.x + 1) / 2) * W, X + 70 * k, X + W - 70 * k), y = clamp(Y + ((1 - v3.y) / 2) * HH, Y + 40 * k, Y + HH - 30 * k);
  if (r.bite > 0) { H.text('Bite!', x, y, 30 * k, { align: 'center', color: '#ffd21f' }); return; } const hot = r.ten > 0.7 || r.pull; bar(g, x - 60 * k, y, 120 * k, 12 * k, r.ten, r.ten > 0.7 ? '#ff6a5a' : r.ten > 0.45 ? '#ffd21f' : '#7ff5c0'); H.text(hot ? 'Let go' : 'Reel', x, y - 9 * k, 18 * k, { align: 'center', color: hot ? '#ff9a8a' : '#7ff5c0' });
}
/** A name has to be readable on any floor: dark colours are mixed with white. */
const seenAs = new Map(), bright = (c) => { if (seenAs.has(c)) return seenAs.get(c); let out = c; const m = /^#([0-9a-f]{6})$/i.exec(c ?? ''); if (m) { const q = [0, 2, 4].map((i) => parseInt(m[1].slice(i, i + 2), 16)), l = q[0] * 0.3 + q[1] * 0.59 + q[2] * 0.11; if (l < 165) { const f = (165 - l) / (255 - l); out = `rgb(${q.map((v) => Math.round(v + (255 - v) * f)).join(',')})`; } } seenAs.set(c, out); return out; };
const LABEL_FONT = (z) => `${Math.max(z, 10)}px "Arial Rounded MT Bold","Cooper Black","Hiragino Maru Gothic ProN",ui-rounded,system-ui,sans-serif`;
/** How wide a name is in the HUD's own lettering, with its dark outline, so a label can be placed without running into its neighbour. */
const labelWidth = (g, text, z) => { const was = g.font; g.font = LABEL_FONT(z); const w = g.measureText(text).width + z * 0.6; g.font = was; return w; };
/** "Name, POS" cut to the pixels it really has: the name gives way, the place is never the part that goes. */
function labelPx(g, b, z, px) {
  const floor = playerLabel(b, b.position, 9), was = g.font;   // nine letters is the shortest label that still says the place
  if (labelWidth(g, floor, z) > px) { g.font = LABEL_FONT(z); const q = fitText(g, clipName(b.name, 40), px - z * 0.6); g.font = was; return q; }
  let out = floor, lo = 10, hi = 24;
  while (lo <= hi) { const m = (lo + hi) >> 1, q = playerLabel(b, b.position, m); if (labelWidth(g, q, z) <= px) { out = q; lo = m + 1; } else hi = m - 1; }
  return out;
}
function tags(H, ses, p, X, Y, W, HH, k, me = null) {
  const g = H.g, s = ses.sim; if (s.game.blind?.(s)) return;
  // The team sports keep a tank (sportRotation.js), so a picture can hold a dozen names, some of them 48 letters long. Their labels are
  // measured and set out row by row: the birds with a person behind them, and whoever has the ball, keep their name; a rival's is dropped
  // only when there is no room left. Everything else on the screen is drawn exactly as it was.
  const sports = s.birds.some((b) => Number.isFinite(b.energy)), list = [];
  for (const v of ses.view) {
    const b = s.birds[v.id]; if (b === me || b.out || b.aim || b.slam || (s.phase === 'done' && ses.idle > 2.6)) continue; const d = v3.set(v.x, v.y + (s.id === 'rollOut' ? 4.5 : s.id === 'decathlon' ? 2.7 : 4), v.z).distanceTo(p.camera.position); if (me && (d > 70 || (s.id === 'decathlon' && d < 4.5) || (s.id === 'brawl' && b.id !== ses.foe && !(d < 34 && seen(s, me, b))))) continue;
    v3.project(p.camera); if (v3.z > 1 || Math.abs(v3.x) > 1.02 || Math.abs(v3.y) > 1.02) continue; const x = X + ((v3.x + 1) / 2) * W, y = Y + ((1 - v3.y) / 2) * HH, z = (b.human >= 0 ? 17 : 13) * k;
    if (sports) { const text = labelPx(g, b, z, W - 10 * k), w = labelWidth(g, text, z), half = w / 2;   /* Name, POS: the place is never the part that goes */
      const cx = 2 * half >= W ? X + W / 2 : clamp(x, X + half + 2 * k, X + W - half - 2 * k);
      list.push({ b, x: cx, y, z, text, w, human: b.human >= 0, hold: !!((s.ball && s.ball.by === b.id) || s.hold === b || s.batter === b || s.pitcher === b), d }); continue; }
    g.globalAlpha = b.human >= 0 ? 1 : 0.85; H.text(clipName(b.name, 18), x, y, z, { align: 'center', color: bright(b.color) }); if (s.id === 'brawl' && b.hp < 100) bar(g, x - 22 * k, y + 5 * k, 44 * k, 4 * k, b.hp / 100, '#7ff5c0'); g.globalAlpha = 1;
  }
  if (!sports || !list.length) return;
  const band = s.id === 'hoops' ? [] : [[0, HH - 62 * k, W, HH]];   // the score chips along the bottom, the ballpark's box and the banner across the middle: nothing is laid over them
  if (s.id === 'baseball') band.push([W - 310 * k, 0, W, 152 * k]);
  if (s.call && s.time < s.call.until && s.phase === 'play') band.push([0, HH * 0.24 - 36 * k, W, HH * 0.24 + 36 * k]);
  if (s.phase === 'countdown') band.push([W * 0.22, HH * 0.36 - 100 * k, W * 0.78, HH * 0.36 + 70 * k]);   // the three, two, one and the name of the game
  const rects = band.map(([a, b2, c, e]) => [X + a, Y + b2, X + c, Y + e]), rows = [0, -1.15, 1.15, -2.3, 2.3, -3.45, 3.45];
  list.sort((a, c) => (c.human - a.human) || (c.hold - a.hold) || (a.d - c.d));
  for (const q of list) {
    const top = Y + q.z * 1.1, base = Y + HH - q.z * 0.5, box = (y) => [q.x - q.w / 2, y - q.z * 0.85, q.x + q.w / 2, y + q.z * 0.2];
    let at = null;
    for (const off of rows) { const y = clamp(q.y + off * q.z, top, base), r = box(y); if (!rects.some((t) => r[0] < t[2] && r[2] > t[0] && r[1] < t[3] && r[3] > t[1])) { at = { y, r }; break; } }
    if (!at) { if (!q.human) continue; const y = clamp(q.y, top, base); at = { y, r: box(y) }; }   // a person's own name is never taken off the screen
    rects.push(at.r); g.globalAlpha = q.human ? 1 : 0.85; H.text(q.text, q.x, at.y, q.z, { align: 'center', color: bright(q.b.color) }); g.globalAlpha = 1;
  }
}
/** The plate at the top of a party special: what to do right now. */
function sign(H, [big, small, color], w, h, u, at) {
  const g = H.g; let z = 40 * u; g.font = `${z}px "Arial Rounded MT Bold",system-ui`; const room = w * (at === 0.5 ? 0.8 : 0.3), X = w * at, wide = g.measureText(big).width; if (wide > room) z *= room / wide; const W = Math.min(room, wide) + 56 * u, B = (small ? 84 : 62) * u; g.globalAlpha = 0.93; g.fillStyle = INK; g.beginPath(); g.roundRect(X - W / 2, 12 * u, W, B, 22 * u); g.fill(); g.globalAlpha = 1;
  H.text(big, X, 53 * u, z, { align: 'center', color }); if (small) H.text(small, X, 82 * u, 19 * u, { align: 'center' });
}
/** Words over the birds and things of a party special. */
function extras(H, ses, p, w, h, u) {
  const s = ses.sim, G = s.game, at = (x, y, z) => { v3.set(x, y, z).project(p.camera); return [((v3.x + 1) / 2) * w, ((1 - v3.y) / 2) * h]; }; if (s.phase !== 'play') return;
  if (G.badge && !G.blind?.(s)) for (const v of ses.view) { const b = s.birds[v.id], t = G.badge(s, b); if (!t || b.out) continue; const [x, y] = at(v.x, v.y + 4, v.z); H.text(t, x, y - 24 * u, 27 * u, { align: 'center', color: '#ffd21f' }); }
  if (G.meter) for (const v of ses.view) { /* the same meter as on the court: a bar that fills up, and a green piece to let go in */
    const b = s.birds[v.id], m = b.human >= 0 && b.human < 4 ? G.meter(s, b) : null; if (!m) continue; const [x, y] = at(v.x, v.y + 2, v.z), L = 118 * u, W = 15 * u, X = x + 44 * u, Y = y - L / 2, g = H.g; g.fillStyle = INK; g.beginPath(); g.roundRect(X - 4 * u, Y - 4 * u, W + 8 * u, L + 8 * u, 9 * u); g.fill(); g.fillStyle = '#5b2a7d'; g.fillRect(X, Y, W, L); g.fillStyle = m.k >= m.from && m.k <= m.to ? '#7ff5c0' : '#fff3d1'; g.fillRect(X, Y + L * (1 - m.k), W, L * m.k); g.globalAlpha = 0.9; g.fillStyle = '#35e08f'; g.fillRect(X - 3 * u, Y + L * (1 - m.to), W + 6 * u, L * (m.to - m.from)); g.globalAlpha = 1; g.fillStyle = '#ffffff'; g.fillRect(X - 5 * u, Y + L * (1 - m.k) - 2 * u, W + 10 * u, 4 * u);
  }
  for (const n of G.notes?.(s) ?? []) { const [x, y] = at(n.x, n.y, n.z); H.text(n.text, x, y, 21 * u, { align: 'center', color: n.color }); if (n.more) H.text(n.more, x, y - 26 * u, 30 * u, { align: 'center', color: '#ffd21f' }); }
  if (s.stage === 'role' && s.id === 'who') secrets(H, s, w, h, u);
}
/** Flamin-Who?: four arrows for everybody. Only you know which of yours is the real one. */
function secrets(H, s, w, h, u) {
  const g = H.g, n = s.birds.length, L = [0, 3, 2, 1], two = n > 3, rows = two ? Math.ceil(n / 2) : n, W = 500 * u, B = 128 * u, x0 = w / 2 - (two ? W + 8 * u : W / 2), y0 = h * 0.52 - (rows * (B + 12 * u)) / 2, turn = [Math.PI, Math.PI / 2, -Math.PI / 2, 0];
  s.birds.forEach((b, i) => {
    const x = x0 + (two ? i % 2 : 0) * (W + 16 * u), y = y0 + (two ? Math.floor(i / 2) : i) * (B + 12 * u); g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, W, B, 20 * u); g.fill(); g.strokeStyle = b.color; g.lineWidth = 4 * u; g.stroke(); g.font = `${22 * u}px "Arial Rounded MT Bold",system-ui`; g.textAlign = 'left'; g.fillStyle = b.color; g.fillText(fitText(g, b.name, W - 36 * u), x + 18 * u, y + 32 * u);
    L.forEach((k, j) => { const cx = x + (68 + j * 121) * u, cy = y + 66 * u, fox = b.row[k]; g.save(); g.translate(cx, cy); g.rotate(turn[k]); g.fillStyle = CREAM; const q = 19 * u; g.beginPath(); g.moveTo(q, 0); g.lineTo(0, -q); g.lineTo(0, -q * 0.42); g.lineTo(-q, -q * 0.42); g.lineTo(-q, q * 0.42); g.lineTo(0, q * 0.42); g.lineTo(0, q); g.fill(); g.restore(); H.text(fox ? 'FOX' : 'Flock', cx, y + 114 * u, 21 * u, { align: 'center', color: fox ? '#ff8a2e' : '#7ff5c0' }); });
  });
}
/** A name tag must not give away a bird hiding behind a crate. */
const seen = (s, a, b) => { const d = Math.hypot(b.x - a.x, b.z - a.z), n = Math.ceil(d); for (let i = 1; i < n; i++) { const x = a.x + ((b.x - a.x) * i) / n, z = a.z + ((b.z - a.z) * i) / n; if (s.boxes.some((q) => q.h > 2 && Math.abs(x - q.x) < q.hx && Math.abs(z - q.z) < q.hz)) return false; } return true; };
function brawler(H, s, b, X, Y, W, HH, k, m) {
  const g = H.g, cx = X + W / 2, cy = Y + HH / 2, by = H.glass ? Y + m + 104 * k : Y + HH - m - 14 * k, /* a touch screen has thumbs on the lower corners */ bw = Math.min(230 * k, W * 0.32), weapon = WEAPONS[b.arm]; bar(g, X + m, by - 17 * k, bw, 14 * k, b.hp / 100, b.hp < 35 ? '#ff7a7a' : '#7ff5c0'); bar(g, X + m, by + 5 * k, bw * 0.8, 7 * k, b.guard / 100, b.broke > 0 ? '#ff7a7a' : '#8fe8ff'); H.text('Health and guard', X + m, by - 26 * k, 14 * k);
  H.text(weapon.name, X + W - m, by + 10 * k, 22 * k, { align: 'right' }); if (weapon.uses) H.text(`${b.uses} hit${b.uses === 1 ? '' : 's'} left`, X + W - m, by - 14 * k, 14 * k, { align: 'right', color: b.uses < 3 ? '#ff7a7a' : '#ffc9e3' });
  if (b.out && s.phase === 'play') { g.fillStyle = 'rgba(42,13,63,.55)'; g.fillRect(X, Y, W, HH); H.text(`Back in ${Math.max(1, Math.ceil(b.back))}`, cx, cy + 40 * k, 26 * k, { align: 'center' }); }
}
function arrow(g, x, y, r, lane, fill, edge = INK) { g.save(); g.translate(x, y); g.rotate([Math.PI, Math.PI / 2, -Math.PI / 2, 0][lane]); g.beginPath(); g.moveTo(r, 0); g.lineTo(0, -r); g.lineTo(0, -r * 0.42); g.lineTo(-r * 0.9, -r * 0.42); g.lineTo(-r * 0.9, r * 0.42); g.lineTo(0, r * 0.42); g.lineTo(0, r); g.closePath(); g.lineWidth = r * 0.24; g.strokeStyle = edge; g.lineJoin = 'round'; g.stroke(); if (fill) { g.fillStyle = fill; g.fill(); } g.restore(); }
/** One falling-arrow chart per player. The line sits near the bottom of each panel. */
function dance(H, ses, w, h, u) {
  const g = H.g, s = ses.sim, hs = ses.humans, n = hs.length || 1, pw = Math.min(330 * u, (w - 30) / n - 14 * u), ph = h * 0.5, y0 = 12 * u, line = y0 + ph - 52 * u, x0 = (w - n * (pw + 14 * u) + 14 * u) / 2, lead = 1.7;
  hs.forEach((b, i) => { const x = x0 + i * (pw + 14 * u), lw = pw / 4, r = Math.min(lw * 0.36, 25 * u); g.save(); g.beginPath(); g.roundRect(x, y0, pw, ph, 20 * u); g.fillStyle = 'rgba(42,13,63,.94)'; g.fill(); g.lineWidth = 4 * u; g.strokeStyle = b.color; g.stroke(); g.clip();
    for (let l = 0; l < 4; l++) arrow(g, x + lw * (l + 0.5), line, r, l, 'rgba(255,243,209,.16)', 'rgba(255,243,209,.55)');
    s.notes.forEach((q, j) => { const t = q.t - s.time; if (b.hits[j] > 0 || t > lead || t < -0.35) return; g.globalAlpha = b.hits[j] < 0 ? 0.25 : 1; arrow(g, x + lw * (q.lane + 0.5), line - (t / lead) * (ph - 60 * u), r, q.lane, LANES[q.lane]); g.globalAlpha = 1; });
    H.text(clipName(b.name, 20), x + 12 * u, y0 + 24 * u, 16 * u, { color: b.color }); H.text(b.score, x + pw - 12 * u, y0 + 26 * u, 21 * u, { align: 'right' }); if (b.combo > 2) H.text(`${b.combo} streak`, x + pw - 12 * u, y0 + 46 * u, 14 * u, { align: 'right', color: '#ffd21f' }); if (b.grade) H.text(b.grade.text, x + pw / 2, y0 + ph - 9 * u, 20 * u, { align: 'center', color: b.grade.color }); g.restore(); });
}
function message(H, ses, X, Y, W, HH, k, b, dt) {
  const s = ses.sim, cx = X + W / 2, mid = Y + HH * 0.36, T = (t, y, z, color) => H.text(t, cx, y, z, { align: 'center', color });
  if (s.phase === 'countdown') { if (s.time > -3) T(Math.ceil(-s.time), mid + 44 * k, 110 * k, '#ffd21f'); T(s.game.title ?? s.game.name, mid - 66 * k, 34 * k, CREAM); if (s.rule) { T(`${s.game.place ?? 'The Estate'}. ${s.rule.word}`, mid + 78 * k, 17 * k, '#ffc9e3'); if (s.bend.word) T(`${s.bend.name}: ${s.bend.word}`, mid + 102 * k, 17 * k, '#ffd21f'); } return; }
  if (s.phase === 'done') { if (!s.ranked?.some((x) => x.rank === 1)) s.rank(); const top = s.ranked.filter((x) => x.rank === 1); T(s.game.final ? s.game.final(s) : s.flock > 1 ? `${top.map((x) => x.name).join(', ')} win!` : s.game.teams ? (top.length === s.birds.length ? 'A draw!' : s.clubs ? `The ${s.clubs[top[0].team].nick} win!` : s.birds.length > 6 ? `${TEAM_NAMES[top[0].team]} team wins!` : `${top.map((x) => x.name).join(', ')} win!`) : s.birds.length === 1 ? 'Finished!' : top.length > 1 ? 'A tie!' : `${top[0].name} wins!`, s.film ? Y + HH * 0.13 : mid, ((s.game.teams && s.birds.length < 7) || s.flock > 2 ? 26 : s.flock > 1 ? 36 : 50) * k, '#ffd21f'); return; }
  if (s.id === 'fishing') { for (const x of ses.humans) { const M = H.msg[x.human]; if (!M) continue; v3.set(x.x, 5.5, x.z).project(ses.cams[0]); H.text(M.text, clamp(X + ((v3.x + 1) / 2) * W, X + 210 * k, X + W - 210 * k), clamp(Y + ((1 - v3.y) / 2) * HH, Y + 78 * k, Y + HH - 90 * k), 21 * k, { align: 'center', color: M.color }); M.time -= dt; if (M.time <= 0) H.msg[x.human] = null; } if (s.time < 0.9) T('Go!', mid + 44 * k, 90 * k, '#7ff5c0'); return; }   // everyone reads their own, over their own bird
  const list = b ? [b] : ses.humans; list.forEach((x, i) => { const M = H.msg[x.human]; if (!M) return; const off = b ? 0 : (i - (list.length - 1) / 2) * 34 * k; T(!b && list.length > 1 ? `${clipName(x.name, 16)}: ${M.text}` : M.text, (s.id === 'danceOff' ? Y + HH * 0.6 : s.id === 'golf' ? Y + HH * 0.24 : b ? Y + HH * 0.3 : mid) + off - (1 - M.time / M.max) * 12 * k, (b ? 30 : 28) * k, M.color); M.time -= dt; if (M.time <= 0) H.msg[x.human] = null; });
  if (b?.finished) T('Home! Waiting for the others', mid + 30 * k, 26 * k, '#7ff5c0'); if (s.time < 0.9 && s.id !== 'golf' && s.id !== 'decathlon') T('Go!', mid + 44 * k, 90 * k, '#7ff5c0');
}
