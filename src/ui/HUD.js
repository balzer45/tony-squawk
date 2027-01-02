// Per-player HUD drawn on one 2D canvas above the WebGL view.
import { Vector3 } from 'three';
import { clamp } from '../core/math.js';
import { emblem, lookOf } from '../render/styles.js';
import { badge, MARK } from '../hangout/mapPeople.js';
const FONT = '"Arial Rounded MT Bold","Cooper Black","Hiragino Maru Gothic ProN",ui-rounded,system-ui,sans-serif';
const CREAM = '#fff3d1', INK = '#2a0d3f', TIERS = ['#ffe9a8', '#38c6ff', '#ff9a1f', '#ff4fd8'];
export const fmt = (t) => (t == null ? '--:--.--' : `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`);
const ord = (n) => n + (['th', 'st', 'nd', 'rd'][n % 100 > 10 && n % 100 < 14 ? 0 : n % 10] ?? 'th');

export class HUD {
  constructor(canvas) { this.c = canvas; this.g = canvas.getContext('2d'); this.msg = []; this.title = ''; this.size = 1; this.v3 = new Vector3(); }
  /** w, h: the drawing area in its own points, dpr: how many pixels each of those is. See scale.js. */
  resize(w, h, dpr) { this.c.width = Math.round(w * dpr); this.c.height = Math.round(h * dpr); this.w = w; this.h = h; this.dpr = dpr; }
  say(i, text, color = CREAM, time = 1.4) { this.msg[i] = { text, color, time, max: time }; }
  /** Name the song on the grid, before the start. */
  tune(name) { this.song = name; }
  /** max: how wide it may be. Longer text gets smaller, down to six tenths, and only then narrower. */
  text(s, x, y, size, { align = 'left', color = CREAM, w = size * 0.22, max } = {}) {
    size = Math.max(size, 10); const g = this.g; g.font = `${size}px ${FONT}`; if (max) { const wide = g.measureText(s).width; if (wide > max) { size *= Math.max(0.6, max / wide); w = Math.min(w, size * 0.22); g.font = `${size}px ${FONT}`; } } g.textAlign = align; g.textBaseline = 'alphabetic'; g.lineJoin = 'round';
    g.lineWidth = w; g.strokeStyle = INK; g.strokeText(s, x, y, max); g.fillStyle = color; g.fillText(s, x, y, max);
  }
  clear() { this.g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0); this.g.clearRect(0, 0, this.w, this.h); }
  buildMap(track) { this.maps = (track.legs ?? [track]).map((t) => this.mapOf(t)); this.route = track.legs ? { ends: track.starts.map((d) => d / track.goal), colors: track.legs.map((t) => emblem(lookOf(t.biome, t.layout))) } : null; }
  mapOf(track) {
    const b = track.bounds, S = 100 / Math.max(b.x1 - b.x0, b.z1 - b.z0), ox = (100 - (b.x1 - b.x0) * S) / 2, oz = (100 - (b.z1 - b.z0) * S) / 2;
    // World x is mirrored so that the map turns the same way the camera does.
    const at = (x, z) => [100 - (ox + (x - b.x0) * S), 100 - (oz + (z - b.z0) * S)];
    const path = new Path2D(); for (let i = 0, on = false; i < track.N; i += 2) { const s = i * track.ds; if (track.goal && s > track.goal) break; path[on ? 'lineTo' : 'moveTo'](...at(track.x[i], track.z[i])); on = true; } if (!track.goal) path.closePath();
    const cut = new Path2D(); for (const q of track.cuts ?? []) for (let s = q.s0; s <= q.u1; s += 4) { const p = q.road.sample(s); cut[s === q.s0 ? 'moveTo' : 'lineTo'](...at(p.x, p.z)); }
    const c = track.sample(track.goal || 0), dx = Math.cos(c.psi) * 30, dz = -Math.sin(c.psi) * 30;
    return { at, path, cut, line: [at(c.x + dx, c.z + dz), at(c.x - dx, c.z - dz)] };
  }
  /** Grand Tour: the whole way as one line, a piece for every world in that world's colour, and everybody on it. */
  strip(x, y, w, k, f, sim, birds, colors) {
    const g = this.g, { ends, colors: hue } = this.route, goal = sim.track.goal, at = (d) => x + w * clamp(d / goal, 0, 1); g.lineCap = 'butt';
    g.fillStyle = INK; g.beginPath(); g.roundRect(x - 5 * k, y - 7 * k, w + 10 * k, 14 * k, 7 * k); g.fill();
    hue.forEach((c, i) => { g.globalAlpha = i === f.leg ? 1 : 0.6; g.fillStyle = c; g.fillRect(x + w * ends[i], y - 4 * k, w * (ends[i + 1] - ends[i]), 8 * k); }); g.globalAlpha = 1;
    hue.forEach((_, i) => { if (!i) return; g.beginPath(); g.ellipse(x + w * ends[i], y, 4 * k, 9 * k, 0, 0, 7); g.fillStyle = INK; g.fill(); g.lineWidth = 2 * k; g.strokeStyle = CREAM; g.stroke(); });
    for (const o of [...birds.filter((b) => b.id !== f.id && !b.out).sort((a, b) => a.human - b.human), f]) { if (this.familiar(f, o, at(o.dist), y, 6 * k)) continue; const me = o.id === f.id, r = (me ? 7 : o.human >= 0 ? 5.5 : 3.5) * k; g.beginPath(); g.arc(at(o.dist), y, r, 0, 7); g.fillStyle = colors[o.id]; g.fill(); g.lineWidth = (me ? 2.5 : 1.5) * k; g.strokeStyle = o.human >= 0 ? '#ffffff' : INK; g.stroke(); }
  }
  /** Out of a portal: a breath of the new world's colour, then its name. */
  arrival(i, X, Y, W, H, k, dt) {
    const c = this.cards?.[i]; if (!c) return; const g = this.g; c.t += dt; if (c.t > 3.4) { this.cards[i] = null; return; }
    if (c.t < 0.45) { g.globalAlpha = 0.3 * (1 - c.t / 0.45); g.fillStyle = c.veil; g.fillRect(X, Y, W, H); }
    g.globalAlpha = clamp(c.t / 0.25, 0, 1) * clamp((3.4 - c.t) / 0.5, 0, 1); const x = X + W / 2, y = Y + H * 0.24;
    this.text(c.n, x, y - 34 * k, 18 * k, { align: 'center' }); this.text(c.big, x, y, 40 * k, { align: 'center', color: c.color }); this.text(c.small, x, y + 26 * k, 21 * k, { align: 'center' }); if (c.song) this.text(`Now playing: ${c.song}`, x, y + 48 * k, 14 * k, { align: 'center', color: '#ffc9e3' }); g.globalAlpha = 1;
  }
  /** The lines between panes. With three players the spare quarter shows the whole track and the running order. */
  frame(n, split, sim, birds, colors) {
    const g = this.g, { w, h } = this; if (n < 2) return; g.fillStyle = INK;
    if (n === 3) this.board(w / 2, h / 2, w / 2, h / 2, sim, birds, colors);
    g.fillStyle = INK; if (n > 2 || split === 'horizontal') g.fillRect(0, h / 2 - 2, w, 4); if (n > 2 || split !== 'horizontal') g.fillRect(w / 2 - 2, 0, 4, h);
  }
  board(X, Y, W, H, sim, birds, colors) {
    const g = this.g, k = clamp(Math.min(W / 600, H / 420), 0.5, 1.6), rows = sim.ranked, step = Math.min(34 * k, (H - 40 * k) / rows.length), size = step * 0.62, ms = Math.min(W * 0.42, H * 0.72) / 100, first = birds[sim.locals?.().sort((a, b) => a.rank - b.rank)[0]?.id ?? 0], M = this.maps[first.leg ?? 0];
    g.fillRect(X, Y, W, H); g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
    g.save(); g.translate(X + W * 0.29 - 50 * ms, Y + H / 2 - 50 * ms); g.scale(ms, ms); g.lineJoin = 'round'; g.strokeStyle = '#5b2a7d'; g.lineWidth = 9; g.stroke(M.path); g.lineWidth = 6; g.stroke(M.cut); g.strokeStyle = '#ffb52e'; g.lineWidth = 2; g.stroke(M.cut); g.strokeStyle = CREAM; g.lineWidth = 3.5; g.stroke(M.path);
    g.strokeStyle = '#ff1f6b'; g.lineWidth = 3; g.beginPath(); g.moveTo(...M.line[0]); g.lineTo(...M.line[1]); g.stroke();
    for (const o of [...birds].sort((a, b) => a.human - b.human)) { if (o.out || o.leg !== first.leg) continue; const [x, y] = M.at(o.x, o.z); g.beginPath(); g.arc(x, y, o.human >= 0 ? 4.5 : 3, 0, 7); g.fillStyle = colors[o.id]; g.fill(); g.lineWidth = 1.5; g.strokeStyle = o.human >= 0 ? '#ffffff' : INK; g.stroke(); }
    g.restore();
    const x = X + W * 0.57, y0 = Y + (H - step * rows.length) / 2 + step * 0.72;
    rows.forEach((r, i) => { const y = y0 + i * step; g.globalAlpha = r.out ? 0.45 : 1; this.text(i + 1, x + size, y, size, { align: 'right', color: r.human >= 0 ? '#ffd21f' : CREAM }); g.beginPath(); g.arc(x + size * 1.75, y - size * 0.34, size * 0.34, 0, 7); g.fillStyle = colors[r.id]; g.fill(); g.font = `${size}px ${FONT}`; g.textAlign = 'left'; g.fillStyle = r.human >= 0 ? '#ffd21f' : CREAM; g.fillText(r.name, x + size * 2.4, y, W * 0.41 - size * 2.4); });
    g.globalAlpha = 1; g.restore();
  }
  familiar(f, o, x, y, r) {
    const kind = o.bond && o.human < 0 && this.relation?.(o.bond, f.key);
    if (!kind) return false;
    const [icon, ink] = MARK[kind]; badge(this.g, { kind, icon, ink }, x, y, r, 1);
    return true;
  }
  /** birds: interpolated racers. cam: this pane's camera, for name tags. */
  draw(i, f, sim, p, dt, metric, colors, birds, cam) {
    const g = this.g, X = p.x * this.w, Y = (1 - p.y - p.h) * this.h, W = p.w * this.w, H = p.h * this.h, k = clamp(Math.min(W / 760, H / 400), 0.55, 1.5) * this.size, m = 20 * k, glass = !!this.glass, low = glass ? Math.max(0, 52 - m) : 0;   // glass: thumbs lie in the lower corners and the pause button in the upper right one, so nothing is drawn there
    g.save(); g.beginPath(); g.rect(X, Y, W, H); g.clip();
    // rival name tags
    const placed = [], dist = (o) => Math.hypot(o.x - f.x, o.z - f.z);
    for (const o of birds.filter((b) => b.id !== f.id && !b.out && b.leg === f.leg && !(b.warp > 0) && !(f.warp > 0) && dist(b) < 45).sort((a, b) => dist(a) - dist(b))) {
      const d2 = dist(o);
      this.v3.set(o.x, o.y + 3.5, o.z).project(cam); if (this.v3.z > 1 || Math.abs(this.v3.x) > 0.95) continue;
      const tx = X + (this.v3.x + 1) / 2 * W, ty = Y + (1 - this.v3.y) / 2 * H; if (placed.length > 2 || placed.some((q) => Math.abs(q[0] - tx) < 120 * k && Math.abs(q[1] - ty) < 16 * k)) continue; placed.push([tx, ty]);   // never overlap
      g.globalAlpha = clamp((45 - d2) / 15, 0, 1) * 0.9; this.text(o.name, tx, ty, clamp(170 / d2, 9, 15) * k, { align: 'center', color: colors[o.id] }); g.globalAlpha = 1;
    }
    const alive = sim.racers.filter((x) => !x.out).length, trial = sim.mode === 'drift';
    // position and laps
    const R = X + W - m;
    if (trial) {
      const score = Math.round(f.stats.driftScore), hit = score >= sim.target; this.text(score, X + m, Y + m + 46 * k, 54 * k, { color: hit ? '#7ff5c0' : '#ffd21f' }); this.text(`Target ${sim.target}`, X + m, Y + m + 72 * k, 19 * k);
      const left = Math.max(0, sim.timeLimit - Math.max(0, sim.time)); this.text(left.toFixed(1), R, Y + low + m + 34 * k, 40 * k, { align: 'right', color: left < 10 ? '#ff7a7a' : CREAM }); this.text('seconds left', R, Y + low + m + 54 * k, 15 * k, { align: 'right', color: '#ffc9e3' });
    } else {
      if (sim.stamps) { const all = sim.got >= sim.need; this.text(`Stamps ${sim.got}/${sim.need}`, X + m, Y + m + 80 * k, 23 * k, { color: all ? '#7ff5c0' : '#ffd21f' }); this.text(all ? 'Bring them home!' : `${sim.stamps.filter((q) => q.leg === f.leg && q.by < 0).length} left in this world`, X + m, Y + m + 100 * k, 15 * k, { color: '#ffc9e3' }); }
      if (sim.doors && !f.out) { const j = f.leg + (f.warp > 0 ? 1 : 0), more = (sim.doors[j] ?? 0) - (sim.through[j] ?? 0); this.text(j >= sim.doors.length ? 'Every door is behind you' : `This door lets ${more} more through`, X + m, Y + m + 78 * k, 18 * k, { color: j < sim.doors.length && f.rank > sim.doors[j] ? '#ff7a7a' : '#7ff5c0' }); }
      const [, n, suf] = ord(f.rank).match(/(\d+)(\w+)/);
      if (sim.racers.length > 1) { this.text(n, X + m, Y + m + 52 * k, 66 * k, { color: f.rank === 1 ? '#ffd21f' : CREAM }); const nw = g.measureText(n).width;
      this.text(suf, X + m + nw + 4 * k, Y + m + 26 * k, 24 * k); this.text(`/ ${alive}`, X + m + nw + 6 * k, Y + m + 52 * k, 20 * k); }
      if (this.route) { const w = Math.min(W * 0.34, 330 * k); this.strip(X + W / 2 - w / 2, Y + m + 2 * k, w, k, f, sim, birds, colors); }
      this.text(this.route ? `World ${f.leg + 1}/${sim.track.legs.length}` : sim.mode === 'rally' ? `${Math.round(clamp(f.dist / sim.track.goal, 0, 1) * 100)}% done` : `Lap ${Math.min(f.lap, sim.laps)}/${sim.laps}`, R, Y + low + m + 22 * k, 28 * k, { align: 'right' });
      const cur = f.finished ? f.finishTime : Math.max(0, sim.time - f.lapStart), best = f.lapTimes.length ? Math.min(...f.lapTimes) : null;
      this.text(fmt(cur), R, Y + low + m + 50 * k, 21 * k, { align: 'right' }); if (sim.mode !== 'rally' && !this.route) this.text(`Best ${fmt(best)}`, R, Y + low + m + 72 * k, 15 * k, { align: 'right', color: '#ffc9e3' });
      if (sim.mode === 'elimination' && !f.out && !f.finished && sim.time > 0 && f.rank === alive && alive > 1) this.text('Last place: out at the line!', X + W / 2, Y + m + 24 * k, 20 * k, { align: 'center', color: '#ff7a7a' });
    }
    if (this.song && sim.time < 1.5 && i === 0) this.text(`Now playing: ${this.song}`, X + W / 2, Y + m + (this.route ? 40 : 24) * k, 20 * k, { align: 'center', color: '#ffc9e3' });
    if (this.route) this.arrival(i, X, Y, W, H, k, dt);
    // speed dial
    if (!glass) {
    const cx = R - 62 * k, cy = Y + H - m - 50 * k, r = 58 * k, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2;
    const arc = (rad, from, to, col, lw) => { g.beginPath(); g.arc(cx, cy, rad, from, to); g.strokeStyle = col; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
    arc(r, a0, a1, INK, 17 * k); arc(r, a0, a1, '#5b2a7d', 10 * k); arc(r, a0, a0 + (a1 - a0) * clamp(f.rpm, 0.01, 1), f.rpm > 0.93 ? '#ff4f4f' : '#ffb21f', 10 * k);
    this.text(Math.round(f.speed * (metric ? 3.6 : 2.237)), cx, cy + 12 * k, 40 * k, { align: 'center' }); this.text(metric ? 'KPH' : 'MPH', cx, cy + 29 * k, 13 * k, { align: 'center' });
    this.text(f.fwd < -0.5 ? 'R' : f.gear + 1, cx, cy + 56 * k, 25 * k, { align: 'center', color: '#5ff0df' });
    }
    // boost tank and three drift pips
    const bw = Math.min(210 * k, W * 0.36), bx = X + W / 2 - bw / 2, by = Y + H - m - 12 * k, D = f.drift, tiers = f.T.driftTiers;
    const bar = (x, y, w, h, v, col) => { g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3 * k, y - 3 * k, w + 6 * k, h + 6 * k, h); g.fill(); g.fillStyle = '#5b2a7d'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (v > 0.01) { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, Math.max(w * v, h * 0.6), h, h / 2); g.fill(); } };
    bar(bx, by, bw, 12 * k, clamp(f.tank / f.T.tankMax, 0, 1), f.nitro ? '#ffffff' : '#5ff0df');
    for (let t = 0; t < 3; t++) { const lo = t ? tiers[t - 1] : 0, w = (bw - 12 * k) / 3; bar(bx + t * (w + 6 * k), by - 19 * k, w, 8 * k, clamp((D.charge - lo) / (tiers[t] - lo), 0, 1), TIERS[t + 1]); }
    if (glass) { this.text(`${Math.round(f.speed * (metric ? 3.6 : 2.237))} ${metric ? 'KPH' : 'MPH'}`, X + W / 2 - 8 * k, by - 30 * k, 24 * k, { align: 'center', color: f.rpm > 0.93 ? '#ffb21f' : CREAM }); this.text(f.fwd < -0.5 ? 'R' : f.gear + 1, bx + bw, by - 30 * k, 22 * k, { align: 'right', color: '#5ff0df' }); }
    if (f.draft.t > 0.2 && !f.finished) this.text(f.draft.active ? 'Slipstream! Pull out to slingshot' : 'Drafting…', X + W / 2, by - (glass ? 60 : 32) * k, 16 * k, { align: 'center', color: '#5ff0df' });
    // minimap
    const ms = 1.12 * k, M0 = this.maps[f.leg ?? 0]; g.save(); g.translate(X + m, glass ? Y + m + (sim.stamps || sim.doors || trial ? 112 : 74) * k : Y + H - m - 100 * ms); g.scale(ms, ms); g.lineJoin = 'round';
    g.strokeStyle = INK; g.lineWidth = 9; g.stroke(M0.path); g.lineWidth = 6; g.stroke(M0.cut); g.strokeStyle = '#ffb52e'; g.lineWidth = 2.5; g.stroke(M0.cut); g.strokeStyle = CREAM; g.lineWidth = 4.5; g.stroke(M0.path);
    g.strokeStyle = '#ff1f6b'; g.lineWidth = 3.5; g.beginPath(); g.moveTo(...M0.line[0]); g.lineTo(...M0.line[1]); g.stroke();
    for (const q of sim.stamps ?? []) { if (q.by >= 0 || q.leg !== f.leg) continue; const [x, y] = M0.at(q.x, q.z); g.fillStyle = '#ffd21f'; g.strokeStyle = INK; g.lineWidth = 2; g.beginPath(); g.rect(x - 4, y - 5, 8, 10); g.fill(); g.stroke(); }
    for (const o of [...birds.filter((b) => b.id !== f.id && !b.out && b.leg === f.leg), f]) { const [x, y] = M0.at(o.x, o.z); if (this.familiar(f, o, x, y, 6)) continue; g.beginPath(); g.arc(x, y, o.human >= 0 ? 6 : 4, 0, 7); g.fillStyle = colors[o.id]; g.fill(); g.lineWidth = 2; g.strokeStyle = INK; g.stroke(); }
    g.restore();
    // centre messages
    const M = this.msg[i], mid = Y + H * (this.cards?.[i] ? 0.47 : 0.34);
    if (sim.phase === 'countdown' && sim.time > -3) { this.text(Math.ceil(-sim.time), X + W / 2, mid + 40 * k, 110 * k, { align: 'center', color: '#ffd21f' }); this.text(this.title, X + W / 2, mid - 62 * k, 24 * k, { align: 'center' }); }
    else if (f.out) this.text(sim.doors ? `The door closed! You finished ${ord(f.rank)}` : `Out! You finished ${ord(f.rank)}`, X + W / 2, mid, 44 * k, { align: 'center', color: '#ff7a7a', max: W * 0.86 });
    else if (f.finished && trial) this.text(sim.won ? 'Target hit!' : 'Time up', X + W / 2, mid, 54 * k, { align: 'center', color: sim.won ? '#7ff5c0' : '#ff7a7a' });
    else if (f.finished) { this.text(`Finished ${ord(f.rank)}!`, X + W / 2, mid, 54 * k, { align: 'center', color: '#ffd21f' }); const late = sim.phase === 'done' ? [] : sim.racers.filter((o) => o.human >= 0 && !o.finished && !o.out), left = Math.ceil((sim.firstHome || 0) + sim.homeWait - sim.time); if (late.length && sim.firstHome) this.text(`Waiting for ${late.map((o) => o.name).join(' and ')}: ${Math.max(0, left)} s at most`, X + W / 2, mid + 32 * k, 20 * k, { align: 'center' }); }
    else if (f.wrongT > 0.7) this.text('Wrong way!', X + W / 2, mid, 48 * k, { align: 'center', color: '#ff5a5a' });
    else if (M) { this.text(M.text, X + W / 2, mid - (1 - M.time / M.max) * 14 * k, 34 * k, { align: 'center', color: M.color }); M.time -= dt; if (M.time <= 0) this.msg[i] = null; }
    g.restore();
  }
}
export { TIERS, ord };
