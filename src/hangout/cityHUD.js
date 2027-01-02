// What the screen shows in the city: a map that turns the streets around you, where you are, and the race dials while you run on a street.
import { clamp } from '../core/math.js';
import { TIERS } from '../ui/HUD.js';
import { whereAt } from './city.js';
import { around, paintCity } from './cityPic.js';
import { badge, matesOf, onRim, peopleOf } from './mapPeople.js';

const INK = '#2a0d3f', CREAM = '#fff3d1';
/** Badges on a little map: people you know and the other players. In sight they are where they are; the nearest ones and all players also show on the rim, smaller. put(x, z): where a spot of the world is, from the middle of the map. */
export function crewOnMap(g, S, b, known, cx, cy, r, k, time, here, put) {
  const L = [...peopleOf(S, known), ...matesOf(S, b)], rim = new Set(onRim(L.filter((o) => Math.hypot(...put(o.x, o.z)) > r - 9 * k), ...here)), beat = (time * 0.7) % 1; for (const o of L) { let [px, py] = put(o.x, o.z); const d = Math.hypot(px, py), most = r - 9 * k, out = d > most; if (out && !rim.has(o)) continue; if (out) { px *= most / d; py *= most / d; } badge(g, o, cx + px, cy + py, (out ? 7 : 9) * k, beat); }
}
export function cityMap(H, S, b, view, x, y, k, guide, time, known = []) {
  const g = H.g, r = 74 * k, cx = x + r, cy = y - r, z = (r / 190) * (b.race ? 0.8 : 1.15); g.save(); g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fillStyle = around(); g.fill(); g.lineWidth = 5 * k; g.strokeStyle = INK; g.stroke(); g.clip(); g.translate(cx, cy); g.rotate(view.view); g.scale(z, z); g.translate(view.x, view.z); paintCity(g, S, b, view, k / z, { near: [view.x, view.z, r / z + 12], guide, time }); g.restore();   // what is ahead is up
  // home, always on the rim when it is out of sight
  const a = Math.atan2(-view.x, -view.z) - view.view, far = Math.hypot(view.x, view.z), d = Math.min(far * z, r - 8 * k), hx = cx - Math.sin(a) * d, hy = cy - Math.cos(a) * d; g.fillStyle = '#ff3f97'; g.strokeStyle = CREAM; g.lineWidth = 2 * k; g.beginPath(); g.arc(hx, hy, 5.5 * k, 0, 7); g.fill(); g.stroke();
  { const c = Math.cos(view.view), s = Math.sin(view.view); crewOnMap(g, S, b, known, cx, cy, r, k, time, [view.x, view.z], (px, pz) => { const u = -(px - view.x) * z, v = -(pz - view.z) * z; return [u * c - v * s, u * s + v * c]; }); } g.strokeStyle = CREAM; g.lineWidth = 2 * k;
  g.fillStyle = b.color; g.beginPath(); g.moveTo(cx, cy - 8 * k); g.lineTo(cx + 5.5 * k, cy + 6 * k); g.lineTo(cx, cy + 3 * k); g.lineTo(cx - 5.5 * k, cy + 6 * k); g.closePath(); g.fill(); g.stroke();
  const w = whereAt(view.x, view.z); H.text(w.area, x + 4 * k, cy - r - (w.street ? 26 : 9) * k, 19 * k, { color: '#ffd21f' }); if (w.street) H.text(w.street, x + 4 * k, cy - r - 8 * k, 15 * k);
}
/** Speed, gear, boost and drift, as in a race. */
export function dials(H, b, X, Y, W, HH, k, metric, hint) {
  const g = H.g, R = b.race, m = 16 * k; if (!H.glass) { const cx = X + W - m - 62 * k, cy = Y + HH - m - 50 * k, r = 58 * k, a0 = Math.PI * 0.8, a1 = Math.PI * 2.2, arc = (to, c, lw) => { g.beginPath(); g.arc(cx, cy, r, a0, to); g.strokeStyle = c; g.lineWidth = lw; g.lineCap = 'round'; g.stroke(); };
  arc(a1, INK, 17 * k); arc(a1, '#5b2a7d', 10 * k); arc(a0 + (a1 - a0) * clamp(R.rpm, 0.01, 1), R.rpm > 0.93 ? '#ff4f4f' : '#ffb21f', 10 * k); H.text(Math.round(b.speed * (metric ? 3.6 : 2.237)), cx, cy + 12 * k, 40 * k, { align: 'center' }); H.text(metric ? 'KPH' : 'MPH', cx, cy + 29 * k, 13 * k, { align: 'center' }); H.text(R.fwd < -0.5 ? 'R' : R.gear + 1, cx, cy + 56 * k, 25 * k, { align: 'center', color: '#5ff0df' }); }
  const T = b.S.race, bw = Math.min(210 * k, W * 0.3), bx = X + W / 2 - bw / 2, by = Y + HH - m - 12 * k, bar = (x, y, w, h, v, c) => { g.fillStyle = INK; g.beginPath(); g.roundRect(x - 3 * k, y - 3 * k, w + 6 * k, h + 6 * k, h); g.fill(); g.fillStyle = '#5b2a7d'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (v > 0.01) { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, Math.max(w * v, h * 0.6), h, h / 2); g.fill(); } };
  bar(bx, by, bw, 12 * k, clamp(R.tank / T.tankMax, 0, 1), R.nitro ? '#ffffff' : '#5ff0df'); for (let t = 0; t < 3; t++) { const lo = t ? T.driftTiers[t - 1] : 0, w = (bw - 12 * k) / 3; bar(bx + t * (w + 6 * k), by - 19 * k, w, 8 * k, clamp((R.drift.charge - lo) / (T.driftTiers[t] - lo), 0, 1), TIERS[t + 1]); }
  if (H.glass) H.text(`${Math.round(b.speed * (metric ? 3.6 : 2.237))} ${metric ? 'KPH' : 'MPH'}`, X + W / 2, by - 30 * k, 22 * k, { align: 'center' });   /* thumbs cover the corner */
  if (hint) H.text(hint, X + W / 2, by - (H.glass ? 58 : 34) * k, 17 * k, { align: 'center', color: '#7ff5c0' });
}
