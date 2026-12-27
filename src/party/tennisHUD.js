// The scoreboard of the tennis game, and under every bird on the court its gauge.
import { Vector3 } from 'three';
import { clamp } from '../core/math.js';
import { SHOTS, LENGTHS } from './tennis.js';
import { TEAMS } from './teams.js';
const v3 = new Vector3(), INK = '#2a0d3f', PLUM = '#5b2a7d', CREAM = '#fff3d1', POINT = ['0', '15', '30', '40'];
export function tennisHUD(H, ses, w, h, u, cam) {
  const s = ses.sim, g = H.g, T = (t, x, y, z, o) => H.text(t, x, y, z, o), R = LENGTHS[s.len], full = !R.tie, W = (full ? 330 : 270) * u, x = 16 * u, y = 14 * u; if (s.phase === 'countdown') return;
  g.globalAlpha = 0.93; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, W, 84 * u, 16 * u); g.fill(); g.globalAlpha = 1;
  for (const t of [0, 1]) { const Y = y + (32 + t * 33) * u, who = s.on[t].map((i) => s.birds[i].name).join(' & '); g.fillStyle = TEAMS[t]; g.beginPath(); g.roundRect(x + 12 * u, Y - 19 * u, 9 * u, 24 * u, 4 * u); g.fill(); g.font = `${18 * u}px "Arial Rounded MT Bold",system-ui`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = s.turn === t || s.serving === t ? '#ffd21f' : CREAM; g.fillText(`${s.serving === t ? '• ' : ''}${who}`, x + 28 * u, Y, W - (full ? 142 : 86) * u);
    if (full) T(s.games[t], x + W - 78 * u, Y, 24 * u, { align: 'right', color: CREAM }); const a = s.pts[t], b = s.pts[1 - t]; T(s.tie ? a : a >= 3 && b >= 3 ? (a > b ? 'Ad' : '40') : POINT[Math.min(3, a)], x + W - 16 * u, Y, 26 * u, { align: 'right', color: '#7ff5c0' }); }
  if (s.play === 'live' && s.rally > 5) T(`${s.rally} shots`, w - 18 * u, 40 * u, 24 * u, { align: 'right', color: s.rally > 14 ? '#ff7a7a' : '#ffd21f' });
  if (s.phase === 'play') for (const b of s.birds) {
    if (b.role !== 'on') continue; const v = ses.view[b.id]; v3.set(v.x, 0, v.z - 1.2).project(cam); const X = ((v3.x + 1) / 2) * w, Y = ((1 - v3.y) / 2) * h + 8 * u, k = b.human >= 0 ? 1 : 0.7, bw = 74 * u * k, bh = 8 * u * k; if (!s.game.wild) continue; g.fillStyle = INK; g.beginPath(); g.roundRect(X - bw / 2 - 2 * u, Y - 2 * u, bw + 4 * u, bh + 4 * u, bh); g.fill(); g.fillStyle = PLUM; g.beginPath(); g.roundRect(X - bw / 2, Y, bw, bh, bh / 2); g.fill();
    if (b.heat > 0.03) { g.fillStyle = b.heat >= 0.995 ? SHOTS.grand.color : b.heat >= 0.34 ? SHOTS.hot.color : '#c9a2ff'; g.beginPath(); g.roundRect(X - bw / 2, Y, Math.max(bh, bw * clamp(b.heat, 0, 1)), bh, bh / 2); g.fill(); } g.fillStyle = INK; g.fillRect(X - bw / 2 + bw * 0.34, Y, 2 * u, bh);
    if (b.human >= 0 && b.heat >= 0.34) T(b.heat >= 0.995 ? 'R1: Grand Squawk' : 'R1: hot shot', X, Y + 24 * u, 13 * u, { align: 'center', color: b.heat >= 0.995 ? SHOTS.grand.color : '#ffc9e3' });
  }
  if (s.play === 'serve' && s.birds[s.server].human >= 0) T('Press a shot to throw the ball up, and again at the top', w / 2, h - 86 * u, 20 * u, { align: 'center', color: CREAM });
  const c = s.call; if (c && s.time < c.until && s.phase === 'play') { T(c.text, w / 2, h * 0.24, 46 * u, { align: 'center', color: c.color }); if (s.play === 'dead' && s.now) T(s.now, w / 2, h * 0.24 + 42 * u, 30 * u, { align: 'center', color: CREAM }); }
}
