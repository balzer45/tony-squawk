// What the screen shows in the city: a map that turns the streets around you, where you are, and the race dials while you run on a street.
import { clamp } from '../core/math.js';
import { TIERS } from '../ui/HUD.js';
import { whereAt } from './city.js';
import { SEA, paintCity } from './cityPic.js';

const INK = '#2a0d3f', CREAM = '#fff3d1';
export function cityMap(H, S, b, view, x, y, k, guide, time) {
  const g = H.g, r = 74 * k, cx = x + r, cy = y - r, z = (r / 190) * (b.race ? 0.8 : 1.15); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = SEA; g.fill(); g.lineWidth = 5 * k; g.strokeStyle = INK; g.stroke(); g.clip(); g.translate(cx, cy); g.rotate(view.view); g.scale(z, z); g.translate(view.x, view.z); paintCity(g, S, b, view, k / z, { near: [view.x, view.z, r / z + 12], guide, time }); g.restore();   // what is ahead is up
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
