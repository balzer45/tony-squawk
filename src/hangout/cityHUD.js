// What the screen shows in the city: a map that turns the streets around you, where you are, and the race dials while you run on a street.
import { clamp } from '../core/math.js';
import { TIERS } from '../ui/HUD.js';
import { BOWL, COLS, DECKS, PITCH, ROWS, RUNWAY, X0, Z0, block, sideStreet, upStreet, whereAt } from './city.js';

const INK = '#2a0d3f', CREAM = '#fff3d1', TINT = { t: '#6a5a9a', m: '#7a6a9a', o: '#8a7450', v: '#4f8a4a', b: '#c0a860', h: '#5a5a70', i: '#705a58', q: '#9a8468', c: '#3f8a44', a: '#6a8058', s: '#7a5a8a', f: '#808a44', P: '#a08a5a', k: '#5a9a50', g: '#5a5570' };
export function cityMap(H, S, b, view, x, y, k) {
  const g = H.g, r = 74 * k, cx = x + r, cy = y - r, z = (r / 190) * (b.race ? 0.8 : 1.15), P = S.place; g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = '#2f7f9c'; g.fill(); g.lineWidth = 5 * k; g.strokeStyle = INK; g.stroke(); g.clip(); g.translate(cx, cy); g.rotate(view.view + Math.PI); g.scale(z, z); g.translate(view.x, -view.z);   // north up would be +z up and +x left; then turned so that ahead is up
  const at = (wx, wz) => [-wx, wz], ix = Math.floor(view.x / PITCH), iz = Math.floor(view.z / PITCH), box = (x0, z0, x1, z1, c) => { g.fillStyle = c; const [ax, ay] = at(x1, z0); g.fillRect(ax, ay, x1 - x0, z1 - z0); };
  for (let i = Math.max(X0, ix - 3); i <= Math.min(X0 + COLS - 1, ix + 3); i++) for (let j = Math.max(Z0, iz - 3); j <= Math.min(Z0 + ROWS - 1, iz + 3); j++) box(i * PITCH - 0.5, j * PITCH - 0.5, (i + 1) * PITCH + 0.5, (j + 1) * PITCH + 0.5, TINT[block(i, j)] ?? '#444');
  for (let i = ix - 3; i <= ix + 4; i++) for (let j = iz - 3; j <= iz + 4; j++) { if (upStreet(i, j)) box(i * PITCH - 8, j * PITCH - 8, i * PITCH + 8, (j + 1) * PITCH + 8, '#efe6f6'); if (sideStreet(i, j)) box(i * PITCH - 8, j * PITCH - 8, (i + 1) * PITCH + 8, j * PITCH + 8, '#efe6f6'); }
  box(RUNWAY.x0, RUNWAY.z - 11, RUNWAY.x1, RUNWAY.z + 11, '#c8c0d4'); g.strokeStyle = '#c87a5a'; g.lineWidth = 13; g.beginPath(); g.arc(-BOWL.x, BOWL.z, 39, 0, 7); g.stroke(); for (const D of DECKS) D.x ? box(D.a, D.at - 6, D.b, D.at + 6, '#ff8fb8') : box(D.at - 6, D.a, D.at + 6, D.b, '#ff8fb8');
  const dot = (px, pz, s, c) => { g.fillStyle = c; g.strokeStyle = INK; g.lineWidth = (1.4 * k) / z; g.beginPath(); g.arc(-px, pz, (s * k) / z, 0, 7); g.fill(); g.stroke(); }; const J = b.job && P.things[b.job.i], next = J?.path?.[b.job.n];
  for (const T of P.things) if (T.k !== 'zip' && T.k !== 'snack' && Math.abs(T.x - view.x) < 230 && Math.abs(T.z - view.z) < 230) dot(T.x, T.z, 3.4, S.done.includes(T.i) ? '#8a80a0' : T.street ? '#ffd21f' : '#ff5a9e');
  if (J?.path) { g.strokeStyle = '#ffd21f'; g.lineWidth = 7; g.beginPath(); g.moveTo(-view.x, view.z); for (const p of J.path.slice(b.job.n, b.job.n + 4)) g.lineTo(-p[0], p[2]); g.stroke(); if (next) dot(next[0], next[2], 5, '#ffd21f'); } for (const o of S.birds) if (o !== b && !o.act) dot(o.x, o.z, 4.4, o.color); g.restore();
  // home, always on the rim when it is out of sight
  const a = Math.atan2(-view.x, -view.z) - view.view, far = Math.hypot(view.x, view.z), d = Math.min(far * z, r - 8 * k), hx = cx - Math.sin(a) * d, hy = cy - Math.cos(a) * d; g.fillStyle = '#ff3f97'; g.strokeStyle = CREAM; g.lineWidth = 2 * k; g.beginPath(); g.arc(hx, hy, 5.5 * k, 0, 7); g.fill(); g.stroke();
  g.fillStyle = b.color; g.beginPath(); g.moveTo(cx, cy - 8 * k); g.lineTo(cx + 5.5 * k, cy + 6 * k); g.lineTo(cx, cy + 3 * k); g.lineTo(cx - 5.5 * k, cy + 6 * k); g.closePath(); g.fill(); g.stroke();
  const w = whereAt(view.x, view.z); H.text(w.area, x + 4 * k, cy - r - (w.street ? 26 : 9) * k, 19 * k, { color: '#ffd21f' }); if (w.street) H.text(w.street, x + 4 * k, cy - r - 8 * k, 15 * k);
}
/** Speed, gear, boost and drift, as in a race. */
export function dials(H, b, X, Y, W, HH, k, metric, hint) {
  const g = H.g, R = b.race, m = 16 * k, cx = X + W - m - 62 * k, cy = Y + HH - m - 50 * k, r = 58 * k, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, arc = (to, c, lw) => { g.beginPath(); g.arc(cx, cy, r, a0, to); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
  arc(a1, INK, 17 * k); arc(a1, '#5b2a7d', 10 * k); arc(a0 + (a1 - a0) * clamp(R.rpm, 0.01, 1), R.rpm > 0.93 ? '#ff4f4f' : '#ffb21f', 10 * k); H.text(Math.round(b.speed * (metric ? 3.6 : 2.237)), cx, cy + 12 * k, 40 * k, { align: 'center' }); H.text(metric ? 'KPH' : 'MPH', cx, cy + 29 * k, 13 * k, { align: 'center' }); H.text(R.fwd < -0.5 ? 'R' : R.gear + 1, cx, cy + 56 * k, 25 * k, { align: 'center', color: '#5ff0df' });
  const T = b.S.race, bw = Math.min(210 * k, W * 0.3), bx = X + W / 2 - bw / 2, by = Y + HH - m - 12 * k, bar = (x, y, w, h, v, c) => { g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3 * k, y - 3 * k, w + 6 * k, h + 6 * k, h); g.fill(); g.fillStyle = '#5b2a7d'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (v > 0.01) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, Math.max(w * v, h * 0.6), h, h / 2); g.fill(); } };
  bar(bx, by, bw, 12 * k, clamp(R.tank / T.tankMax, 0, 1), R.nitro ? '#ffffff' : '#5ff0df'); for (let t = 0; t < 3; t++) { const lo = t ? T.driftTiers[t - 1] : 0, w = (bw - 12 * k) / 3; bar(bx + t * (w + 6 * k), by - 19 * k, w, 8 * k, clamp((R.drift.charge - lo) / (T.driftTiers[t] - lo), 0, 1), TIERS[t + 1]); }
  if (hint) H.text(hint, X + W / 2, by - 34 * k, 17 * k, { align: 'center', color: '#7ff5c0' });
}
