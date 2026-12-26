// The big map and the Flockfinder: one of each per player, all inside that player's own part of the screen. Nothing here touches the game itself; while your map is open your bird simply stands still.
import { clamp } from '../core/math.js';
import { BOUNDS, COLS, PITCH, ROWS, SAFE, X0, Z0, whereAt } from './city.js';
import { SEA, paintCity } from './cityPic.js';
import { Guide } from './gps.js';
import { lineOf, wordsFor } from './gpsTalk.js';
import { doneAt, placesOf } from './mapPlaces.js';
import { inSafe, starsOf } from './trouble.js';

const INK = '#2a0d3f', CREAM = '#fff3d1', hyp = Math.hypot;
/** The same buttons with nothing pressed. */
export const hush = (p) => { const o = {}; for (const [k, v] of Object.entries(p)) o[k] = typeof v === 'number' ? 0 : typeof v === 'boolean' ? false : Array.isArray(v) ? [] : v; o.keys = p.keys; delete o.rim; return o; };
const busy = (p) => ['jump', 'circle', 'sq', 'tri', 'l1', 'r1', 'l2', 'r2', 'fire', 'du', 'dd', 'dl', 'dr', 'next', 'map', 'boost', 'drift'].some((k) => p[k]);
export const farOf = (m, metric) => (metric ? (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.round(m / 10) * 10} m`) : m * 3.281 >= 1000 ? `${(m / 1609).toFixed(1)} mi` : `${Math.round((m * 3.281) / 50) * 50} ft`);

export class Finder {
  constructor(ses) { this.ses = ses; this.of = new Map(); this.wait = null; }
  at(b) { let M = this.of.get(b.id); if (!M) this.of.set(b.id, (M = { open: false, x: 0, z: 0, zoom: 0, hover: null, was: {}, shut: false, G: null, words: null, wt: 0, turn: Object.create(null), stars: 0, safe: false, t: 0 })); return M; }
  get open() { return this.ses.humans.some((b) => this.at(b).open); }
  /** Does everybody here have the map open? Then the city waits. */
  get all() { return this.ses.humans.length > 0 && this.ses.humans.every((b) => this.at(b).open); }
  /** Reads each player's buttons, and gives back what the game may see of them. */
  buttons(players, dt, live) {
    let out = players; for (const b of this.ses.humans) {
      const M = this.at(b), p = players[b.human]; if (!p) continue; const hit = (k) => !!p[k] && !M.was[k], was = M.was, now = { map: p.map, jump: p.jump, circle: p.circle, tri: p.tri, sq: p.sq, l: p.dl || p.prev, r: p.dr || p.next }; M.t += dt;
      const can = live && !b.talk && !b.rod && !b.act && !b.slam && !b.ko && !(b.x > 8000); if (!live) { M.was = now; continue; } let mute = M.open || M.shut;
      if (M.open) { if (!can || hit('map') || hit('circle')) { M.open = false; M.shut = true; } else this.steer(b, M, p, dt, { ok: hit('jump'), off: hit('sq'), talk: hit('tri'), l: now.l && !was.l, r: now.r && !was.r }); } else if (hit('map') && can && !M.shut) { M.open = mute = true; const v = this.ses.view[b.id]; Object.assign(M, { x: v.x, z: v.z, hover: null, step: -1, zoom: M.zoom || 1.5 }); M.list = placesOf(this.ses.sim).map((o) => [hyp(o.x - v.x, o.z - v.z), o]).sort((a, c) => a[0] - c[0]).map((o) => o[1]); this.tick('open', b); }
      if (M.shut && !M.open && !busy(p)) M.shut = false; M.was = now; if (mute) { if (out === players) out = [...players]; out[b.human] = hush(p); }
    } return out;
  }
  tick(type, b) { this.ses.audio.party?.(b.human, [{ type: type === 'set' ? 'ding' : 'grab' }]); }
  steer(b, M, p, dt, hit) {
    const v = 520 / Math.max(0.5, M.zoom), sx = clamp((p.mx ?? 0) + (p.ax ?? 0), -1, 1), sz = clamp((p.my ?? 0) + (p.ay ?? 0), -1, 1); M.x = clamp(M.x - sx * v * dt, BOUNDS.x0, BOUNDS.x1); M.z = clamp(M.z + sz * v * dt, BOUNDS.z0, BOUNDS.z1); const inn = p.r2 || (p.keys && p.fire), outw = p.l2; if (inn || outw) M.zoom = clamp(M.zoom * Math.exp((inn ? 1.6 : -1.6) * dt), 0.28, 5);
    if (hit.l || hit.r) { const n = M.list.length; M.step = (M.step + (hit.r ? 1 : -1) + n) % n; const o = M.list[M.step]; M.x = o.x; M.z = o.z; this.tick('step', b); }
    let best = null, bd = 20 / M.zoom; for (const o of M.list) { const d = hyp(o.x - M.x, o.z - M.z); if (d < bd) { bd = d; best = o; } } M.hover = best; if (best && !sx && !sz) { const k = 1 - Math.exp(-9 * dt); M.x += (best.x - M.x) * k; M.z += (best.z - M.z) * k; }
    if (hit.ok) { const to = best ? [best.x, best.z] : [M.x, M.z], G = M.G; if (G && !G.done && hyp(G.to[0] - to[0], G.to[1] - to[1]) < 14) this.clear(b, M); else { M.G = new Guide(to, best?.name ?? (whereAt(...to).street || whereAt(...to).area)); this.tick('set', b); } } if (hit.off && M.G) this.clear(b, M);
    if (hit.talk) { this.ses.settings.gpsVoice = this.ses.settings.gpsVoice === false; this.ses.keepSettings?.(); }
  }
  clear(b, M) { M.G = null; this.speak(b, M, ['gone']); }
  /** Picks words nobody has heard for a while, shows them, and has them said as soon as it is quiet. A line that has begun is never cut off. */
  speak(b, M, what) { const L = wordsFor(what), k = what.slice(0, 2).join(), n = (M.turn[k] = (M.turn[k] ?? (M.turn[k] = Math.floor(Math.random() * L.length))) + 1); M.words = L[n % L.length]; M.wt = 4.2; this.wait = { id: lineOf(M.words), t: what[0] === 'now' ? 1.2 : what[0] === 'turn' ? 2.6 : 5 }; }
  /** Once a frame: follow everybody's route, and talk. */
  follow(dt) {
    const { ses } = this, A = ses.audio; for (const b of ses.humans) { const M = this.at(b); M.wt = Math.max(0, M.wt - dt); if (b.act || b.ko || b.x > 8000 || !M.G) continue; const said = M.G.step(b, dt), n = starsOf(b), safe = inSafe(b); if (said) this.speak(b, M, said); else if (n && !M.stars) this.speak(b, M, ['cops']); else if (safe && !M.safe && n) this.speak(b, M, ['safe']); M.stars = n; M.safe = safe; if (M.G.done) M.G = null; }
    const W = this.wait; if (!W) return; W.t -= dt; const loud = [...(A.lips?.values() ?? [])].some((q) => q.on); if (W.t < 0 || ses.settings.gpsVoice === false) this.wait = null; else if (!loud) { this.wait = null; A.say?.(W.id, { who: 'gps' }); } else A.fetchLine?.(W.id);
  }
  /** Next turn, how far, and what was just said; and a flag over the place itself. */
  banner(b, X, Y, W, HH, k, at, high = 0) {
    const M = this.at(b), H = this.ses.hud, g = H.g, G = M.G, metric = this.ses.settings.metric, v = this.ses.view[b.id]; if (M.open || b.talk) return; let y = Y + (48 + high) * k; const mid = X + W / 2;
    if (G?.R) { const T = G.next, far = T ? T.far : G.left, words = T ? T.street ?? 'the next street' : G.name, w = 292 * k, x = mid - w / 2; g.globalAlpha = 0.92; g.fillStyle = INK; g.beginPath(); g.roundRect(x, y, w, 50 * k, 14 * k); g.fill(); g.globalAlpha = 1; g.fillStyle = '#b45cff'; g.beginPath(); g.roundRect(x + 5 * k, y + 5 * k, 40 * k, 40 * k, 10 * k); g.fill(); arrow(g, x + 25 * k, y + 25 * k, 13 * k, T?.way); H.text(farOf(far, metric), x + 55 * k, y + 21 * k, 19 * k, { color: '#ffd21f', w: 0.01 }); H.text(words, x + 55 * k, y + 41 * k, 16 * k, { max: w - 64 * k, w: 0.01 }); y += 56 * k; const d = hyp(G.to[0] - v.x, G.to[1] - v.z), q = at(G.to[0], (v.y > 2 ? v.y : 0) + 6, G.to[1]); if (q && d > 9) { H.text(farOf(d, metric), q[0], q[1] - 15 * k, 15 * k, { align: 'center', color: '#e2c4ff' }); g.fillStyle = '#b45cff'; g.strokeStyle = CREAM; g.lineWidth = 2 * k; g.beginPath(); g.moveTo(q[0], q[1] + 8 * k); g.lineTo(q[0] - 8 * k, q[1] - 6 * k); g.lineTo(q[0] + 8 * k, q[1] - 6 * k); g.closePath(); g.fill(); g.stroke(); } }
    if (M.words && M.wt > 0) { g.globalAlpha = Math.min(1, M.wt * 2); H.text(M.words, mid, y + 15 * k, 16 * k, { align: 'center', color: '#e2c4ff', max: W * 0.86 }); g.globalAlpha = 1; }
  }
  /** The big map itself. names: what the buttons are called for this player. */
  draw(b, X, Y, W, HH, k, names) {
    const M = this.at(b), { ses } = this, S = ses.sim, H = ses.hud, g = H.g, v = ses.view[b.id], z = M.zoom * k, cx = X + W / 2, cy = Y + HH / 2, at = (x, y) => [cx - (x - M.x) * z, cy - (y - M.z) * z];
    g.save(); g.beginPath(); g.rect(X, Y, W, HH); g.clip(); g.fillStyle = SEA; g.fillRect(X, Y, W, HH); g.save(); g.translate(cx, cy); g.scale(z, z); g.translate(M.x, M.z); paintCity(g, S, b, v, k / z, { near: [M.x, M.z, hyp(W, HH) / 2 / z + 20], guide: M.G, time: M.t, big: true }); g.restore();
    const put = [], label = (t, x, y, s, o, keep) => { H.text('', 0, 0, s); const w = g.measureText(t).width / 2 + 4 * k; if (!keep && put.some(([a, c, e, f]) => Math.abs(a - x) < e + w && Math.abs(c - y) < f + s * 0.6)) return; put.push([x, y, w, s * 0.6]); H.text(t, x, y, s, { align: 'center', ...o }); };
    for (const o of placesOf(S)) { const [x, y] = at(o.x, o.z); if (x < X - 20 || x > X + W + 20 || y < Y || y > Y + HH) continue; const done = doneAt(S, o), hot = o === M.hover, r = (hot ? 15 : M.zoom < 0.8 ? 8 : 11) * k; g.globalAlpha = done && !hot ? 0.6 : 1; g.fillStyle = done ? '#8a80a0' : o.ink; g.strokeStyle = hot ? CREAM : INK; g.lineWidth = 2.4 * k; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); g.stroke(); if (M.zoom >= 0.8 || hot) { g.font = `${r * 1.15}px sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = INK; g.fillText(o.icon, x, y + r * 0.08); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; } g.globalAlpha = 1; put.push([x, y, r, r]); }
    if (M.hover) label(M.hover.name, ...lift(at(M.hover.x, M.hover.z), (M.G && hyp(M.G.to[0] - M.hover.x, M.G.to[1] - M.hover.z) < 14 ? -44 : -24) * k), 20 * k, { color: '#ffd21f' }, true); { const [x, y] = at(0, SAFE); label('Safe zone', x, y - 7 * k, 14 * k, { color: '#7ff5c0' }); }
    if (M.zoom > 1.7) for (const o of placesOf(S)) if (o !== M.hover) { const [x, y] = at(o.x, o.z); if (x > X && x < X + W && y > Y && y < Y + HH) label(o.name, x, y + 24 * k, 13 * k, {}); }
    if (M.zoom < 1.9) { const sum = {}; for (let i = X0; i < X0 + COLS; i++) for (let j = Z0; j < Z0 + ROWS; j++) { const q = whereAt((i + 0.5) * PITCH, (j + 0.5) * PITCH).area, s = (sum[q] ??= [0, 0, 0]); s[0] += (i + 0.5) * PITCH; s[1] += (j + 0.5) * PITCH; s[2]++; } for (const [q, s] of Object.entries(sum)) { const [x, y] = q === 'Blue Heron Bay' ? at(620, -500) : at(s[0] / s[2], s[1] / s[2]); label(q, x, y, 19 * k, { color: CREAM }); } }
    { const [x, y] = at(v.x, v.z); g.save(); g.translate(x, y); g.rotate(-v.view); g.fillStyle = b.color; g.strokeStyle = CREAM; g.lineWidth = 2.5 * k; g.beginPath(); g.moveTo(0, -14 * k); g.lineTo(9 * k, 10 * k); g.lineTo(0, 5 * k); g.lineTo(-9 * k, 10 * k); g.closePath(); g.fill(); g.stroke(); g.restore(); } if (M.G) { const [x, y] = at(...M.G.to); g.fillStyle = '#b45cff'; g.strokeStyle = CREAM; g.lineWidth = 2.5 * k; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x - 13 * k, y - 16 * k, x - 9 * k, y - 25 * k); g.arc(x, y - 25 * k, 9 * k, Math.PI, 0); g.quadraticCurveTo(x + 13 * k, y - 16 * k, x, y); g.fill(); g.stroke(); }
    g.lineWidth = 2.5 * k; for (const [c, e] of [[INK, 5], [CREAM, 2.2]]) { g.strokeStyle = c; g.lineWidth = e * k; g.beginPath(); for (const [a, d] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { g.moveTo(cx + a * 7 * k, cy + d * 7 * k); g.lineTo(cx + a * 17 * k, cy + d * 17 * k); } g.stroke(); }
    const w = whereAt(M.x, M.z), D = M.hover ? [M.hover.x, M.hover.z] : [M.x, M.z], bar = (y, h) => { g.globalAlpha = 0.86; g.fillStyle = INK; g.fillRect(X, y, W, h); g.globalAlpha = 1; }; bar(Y, 50 * k); H.text(M.hover?.name ?? w.street ?? w.area, X + 16 * k, Y + 24 * k, 22 * k, { color: '#ffd21f', max: W * 0.6 }); H.text(`${M.hover ? `${w.street ?? w.area}, ` : w.street ? `${w.area}, ` : ''}${farOf(hyp(D[0] - v.x, D[1] - v.z), this.ses.settings.metric)} away`, X + 16 * k, Y + 42 * k, 14 * k, { max: W * 0.6 }); if (M.G?.R) { H.text(`Route: ${farOf(M.G.left, this.ses.settings.metric)}`, X + W - 16 * k, Y + 24 * k, 18 * k, { align: 'right', color: '#e2c4ff' }); H.text(M.G.name, X + W - 16 * k, Y + 42 * k, 14 * k, { align: 'right', max: W * 0.35 }); }
    const on = M.G && hyp(M.G.to[0] - D[0], M.G.to[1] - D[1]) < 14, keys = [`${names.ok}: ${on ? 'clear the route' : 'show me the way'}`, `${names.zoom}: zoom`, `${names.step}: next place`, `${names.talk}: GPS voice ${this.ses.settings.gpsVoice === false ? 'off' : 'on'}`, `${names.shut}: close`], rows = W < 700 * k ? [keys.slice(0, 2), keys.slice(2)] : [keys], h = rows.length * 19 * k + 12 * k; bar(Y + HH - h, h); rows.forEach((r, i) => H.text(r.join('     '), cx, Y + HH - h + (20 + i * 19) * k, 15 * k, { align: 'center', color: '#7ff5c0', max: W - 20 * k })); g.restore();
  }
}
const lift = ([x, y], d) => [x, y + d];
/** Straight on, or a bend to the left or right. */
function arrow(g, x, y, r, way) { const s = way === 'left' ? -1 : way === 'right' ? 1 : 0; g.strokeStyle = g.fillStyle = CREAM; g.lineWidth = r * 0.42; g.lineCap = g.lineJoin = 'round'; g.beginPath(); if (s) { g.moveTo(x - s * r * 0.55, y + r); g.lineTo(x - s * r * 0.55, y - r * 0.15); g.lineTo(x + s * r * 0.3, y - r * 0.15); g.stroke(); g.beginPath(); g.moveTo(x + s * r * 1.05, y - r * 0.15); g.lineTo(x + s * r * 0.25, y - r * 0.8); g.lineTo(x + s * r * 0.25, y + r * 0.5); } else { g.moveTo(x, y + r); g.lineTo(x, y - r * 0.2); g.stroke(); g.beginPath(); g.moveTo(x, y - r * 1.05); g.lineTo(x - r * 0.65, y - r * 0.2); g.lineTo(x + r * 0.65, y - r * 0.2); } g.closePath(); g.fill(); }
