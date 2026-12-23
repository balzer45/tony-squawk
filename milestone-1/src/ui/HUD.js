// Per-player HUD drawn on one 2D canvas above the WebGL view.
import { clamp } from '../core/math.js';
const FONT = '"Arial Rounded MT Bold","Cooper Black","Hiragino Maru Gothic ProN",ui-rounded,system-ui,sans-serif';
const CREAM = '#fff3d1', INK = '#2a0d3f', TIERS = ['#ffe9a8', '#38c6ff', '#ff9a1f', '#ff4fd8'];
export const fmt = (t) => (t == null ? '--:--.--' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`);
const ord = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th');

export class HUD {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.msg = [null, null]; }
  resize(w, h, dpr) { this.c.width = w * dpr; this.c.height = h * dpr; this.w = w; this.h = h; this.dpr = dpr; }
  say(i, text, color = CREAM, time = 1.4) { this.msg[i] = { text, color, time, max: time }; }
  text(s, x, y, size, { align = 'left', color = CREAM, w = size * 0.22 } = {}) {
    const g = this.g; g.font = `${size}px ${FONT}`; g.textAlign = align; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    g.lineWidth = w; g.strokeStyle = INK; g.strokeText(s, x, y); g.fillStyle = color; g.fillText(s, x, y);
  }
  clear() { this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.g.clearRect(0, 0, this.w, this.h); }
  buildMap(track) {
    const b = track.bounds, S = 100 / Math.max(b.x1 - b.x0, b.z1 - b.z0), ox = (100 - (b.x1 - b.x0) * S) / 2, oz = (100 - (b.z1 - b.z0) * S) / 2;
    // World x is mirrored so that the map turns the same way the camera does.
    this.map = (x, z) => [100 - (ox + (x - b.x0) * S), 100 - (oz + (z - b.z0) * S)];
    this.path = new Path2D(); for (let i = 0; i < track.N; i += 2) this.path[i ? 'lineTo' : 'moveTo'](...this.map(track.x[i], track.z[i])); this.path.closePath();
    const c = track.sample(0), dx = Math.cos(c.psi) * 30, dz = -Math.sin(c.psi) * 30;
    this.line = [this.map(c.x + dx, c.z + dz), this.map(c.x - dx, c.z - dz)];
  }
  draw(i, f, sim, p, dt, metric, colors) {
    const g = this.g, X = p.x * this.w, Y = (1 - p.y - p.h) * this.h, W = p.w * this.w, H = p.h * this.h, k = clamp(Math.min(W / 760, H / 400), 0.55, 1.5), m = 20 * k;
    g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
    // position and laps
    const [, n, suf] = ord(f.rank).match(/(\d+)(\w+)/);
    this.text(n, X + m, Y + m + 52 * k, 66 * k, { color: f.rank === 1 ? '#ffd21f' : CREAM }); const nw = g.measureText(n).width;
    this.text(suf, X + m + nw + 4 * k, Y + m + 26 * k, 24 * k); this.text(`/ ${sim.racers.length}`, X + m + nw + 6 * k, Y + m + 52 * k, 20 * k);
    const R = X + W - m; this.text(`Lap ${Math.min(f.lap, sim.laps)}/${sim.laps}`, R, Y + m + 22 * k, 28 * k, { align: 'right' });
    const cur = f.finished ? f.finishTime : Math.max(0, sim.time - f.lapStart), best = f.lapTimes.length ? Math.min(...f.lapTimes) : null;
    this.text(fmt(cur), R, Y + m + 50 * k, 21 * k, { align: 'right' }); this.text(`Best ${fmt(best)}`, R, Y + m + 72 * k, 15 * k, { align: 'right', color: '#ffc9e3' });
    // speed dial
    const cx = R - 62 * k, cy = Y + H - m - 50 * k, r = 58 * k, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
    const arc = (rad, from, to, col, lw) => { g.beginPath(); g.arc(cx, cy, rad, from, to); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
    arc(r, a0, a1, INK, 17 * k); arc(r, a0, a1, '#5b2a7d', 10 * k); arc(r, a0, a0 + (a1 - a0) * clamp(f.rpm, 0.01, 1), f.rpm > 0.93 ? '#ff4f4f' : '#ffb21f', 10 * k);
    this.text(Math.round(f.speed * (metric ? 3.6 : 2.237)), cx, cy + 12 * k, 40 * k, { align: 'center' }); this.text(metric ? 'KPH' : 'MPH', cx, cy + 29 * k, 13 * k, { align: 'center' });
    this.text(f.fwd < -0.5 ? 'R' : f.gear + 1, cx, cy + 56 * k, 25 * k, { align: 'center', color: '#5ff0df' });
    // boost tank and three drift pips
    const bw = Math.min(210 * k, W * 0.36), bx = X + W / 2 - bw / 2, by = Y + H - m - 12 * k, D = f.drift, tiers = f.T.driftTiers;
    const bar = (x, y, w, h, v, col) => { g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3 * k, y - 3 * k, w + 6 * k, h + 6 * k, h); g.fill(); g.fillStyle = '#5b2a7d'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (v > 0.01) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, Math.max(w * v, h * 0.6), h, h / 2); g.fill(); } };
    bar(bx, by, bw, 12 * k, clamp(f.tank / f.T.tankMax, 0, 1), f.nitro ? '#ffffff' : '#5ff0df');
    for (let t = 0; t < 3; t++) { const lo = t ? tiers[t - 1] : 0, w = (bw - 12 * k) / 3; bar(bx + t * (w + 6 * k), by - 19 * k, w, 8 * k, clamp((D.charge - lo) / (tiers[t] - lo), 0, 1), TIERS[t + 1]); }
    if (f.draft.t > 0.2 && !f.finished) this.text(f.draft.active ? 'Slipstream! Pull out to slingshot' : 'Drafting…', X + W / 2, by - 32 * k, 16 * k, { align: 'center', color: '#5ff0df' });
    // minimap
    const ms = 1.12 * k; g.save(); g.translate(X + m, Y + H - m - 100 * ms); g.scale(ms, ms); g.lineJoin = 'round';
    g.strokeStyle = INK; g.lineWidth = 9; g.stroke(this.path); g.strokeStyle = CREAM; g.lineWidth = 4.5; g.stroke(this.path);
    g.strokeStyle = '#ff1f6b'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(...this.line[0]); g.lineTo(...this.line[1]); g.stroke();
    for (const o of [...sim.racers].sort((a) => (a === f ? 1 : -1))) { const [x, y] = this.map(o.x, o.z); g.beginPath(); g.arc(x, y, o === f ? 6 : 4.5, 0, 7); g.fillStyle = colors[o.id]; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
    g.restore();
    // centre messages
    const M = this.msg[i], mid = Y + H * 0.34;
    if (sim.phase === 'countdown' && sim.time > -3) this.text(Math.ceil(-sim.time), X + W / 2, mid + 30 * k, 110 * k, { align: 'center', color: '#ffd21f' });
    else if (f.finished) this.text(`Finished ${ord(f.rank)}!`, X + W / 2, mid, 54 * k, { align: 'center', color: '#ffd21f' });
    else if (f.wrongT > 0.7) this.text('Wrong way!', X + W / 2, mid, 48 * k, { align: 'center', color: '#ff5a5a' });
    else if (M) { this.text(M.text, X + W / 2, mid - (1 - M.time / M.max) * 14 * k, 34 * k, { align: 'center', color: M.color }); M.time -= dt; if (M.time <= 0) this.msg[i] = null; }
    g.restore();
  }
}
export { TIERS, ord };
