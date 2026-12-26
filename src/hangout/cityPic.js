// The city from above, painted once. The little map in the corner and the big one both use it, so they can never disagree. North (plus z) is up, which puts plus x on the left.
import { BOWL, COLS, DECKS, HALF, PITCH, ROWS, RUNWAY, SAFE, X0, Z0, block, sideStreet, theCity, upStreet } from './city.js';
import { rest } from './gps.js';
import { doneAt, placesOf } from './mapPlaces.js';

const INK = '#2a0d3f', CREAM = '#fff3d1', TINT = { t: '#5b4b8c', m: '#6d5c90', o: '#8a7450', v: '#4f8a4a', b: '#d8c07a', h: '#555a74', i: '#70585c', q: '#9a8468', c: '#3f8a44', a: '#6a8058', s: '#7a5a8a', f: '#8c9444', P: '#c09a5a', k: '#5a9a50', g: '#5a5570' }, ROOF = { t: '#3f3270', m: '#4c3d74', o: '#6a5638', v: '#c98a6a', h: '#3f4460', i: '#54403f' };
const X1 = (X0 + COLS) * PITCH, Z1 = (Z0 + ROWS) * PITCH, EDGE = 60, MPX = 2, x1 = X1 + EDGE, z1 = Z1 + EDGE, wide = X1 - X0 * PITCH + EDGE * 2, tall = Z1 - Z0 * PITCH + EDGE * 2; let pic = null;
/** The colors of the sea around it. */
export const SEA = '#2b7a99';
function picture() {
  if (pic) return pic; pic = document.createElement('canvas'); pic.width = Math.ceil(wide * MPX); pic.height = Math.ceil(tall * MPX); const g = pic.getContext('2d'), box = (a, b, c, d, ink) => { g.fillStyle = ink; g.fillRect((x1 - c) * MPX, (z1 - d) * MPX, (c - a) * MPX, (d - b) * MPX); }, ring = (x, z, r, ink, w) => { g.strokeStyle = ink; g.lineWidth = w * MPX; g.beginPath(); g.arc((x1 - x) * MPX, (z1 - z) * MPX, r * MPX, 0, 7); g.stroke(); }, disc = (x, z, r, ink) => { g.fillStyle = ink; g.beginPath(); g.arc((x1 - x) * MPX, (z1 - z) * MPX, r * MPX, 0, 7); g.fill(); };
  g.fillStyle = SEA; g.fillRect(0, 0, pic.width, pic.height); box(X0 * PITCH - 26, Z0 * PITCH - 26, X1 + 26, Z1 + 26, '#e0cc92');
  for (let i = X0; i < X0 + COLS; i++) for (let j = Z0; j < Z0 + ROWS; j++) box(i * PITCH - 0.5, j * PITCH - 0.5, (i + 1) * PITCH + 0.5, (j + 1) * PITCH + 0.5, TINT[block(i, j)] ?? '#4a4658');
  for (const T of theCity().trees ?? []) { disc(T[0], T[1], 2.1, 'rgba(38,96,52,0.75)'); }
  for (const o of theCity().solids) { if (o.from > 3 || o.h < 1.6) continue; const ink = ROOF[block(Math.floor(o.x / PITCH), Math.floor(o.z / PITCH))] ?? '#4a3a50'; if (o.hz) { box(o.x - o.hx, o.z - o.hz, o.x + o.hx, o.z + o.hz, ink); if (o.h > 9) box(o.x - o.hx + 1.2, o.z - o.hz + 1.2, o.x + o.hx - 1.2, o.z + o.hz - 1.2, 'rgba(255,255,255,0.09)'); } else if (o.hx > 1) disc(o.x, o.z, o.hx, ink); }
  for (const [w, ink] of [[HALF + 1.6, '#2f2548'], [HALF - 0.6, '#d6cbe6']]) for (let i = X0; i <= X0 + COLS; i++) for (let j = Z0; j <= Z0 + ROWS; j++) { if (upStreet(i, j)) box(i * PITCH - w, j * PITCH - w, i * PITCH + w, (j + 1) * PITCH + w, ink); if (sideStreet(i, j)) box(i * PITCH - w, j * PITCH - w, (i + 1) * PITCH + w, j * PITCH + w, ink); }
  box(RUNWAY.x0, RUNWAY.z - 11, RUNWAY.x1, RUNWAY.z + 11, '#c8c0d4'); ring(BOWL.x, BOWL.z, 39, '#c87a5a', 13);
  for (const D of DECKS) for (const [w, ink] of [[7.4, '#7a2f58'], [5.6, '#ff8fb8']]) D.x ? box(D.a, D.at - w, D.b, D.at + w, ink) : box(D.at - w, D.a, D.at + w, D.b, ink); return pic;
}
/** Paints the city into g, which must already be set so that a spot x, z of the world is at -x, -z. s: how many units one pixel is. o: { round: [x, z, r] to paint only what is near, names } */
export function paintCity(g, S, b, view, s, { near = null, guide = null, time = 0, big = false } = {}) {
  const P = picture(); if (near) { const [x, z, r] = near, sx = Math.max(0, (x1 - x - r) * MPX), sy = Math.max(0, (z1 - z - r) * MPX), ex = Math.min(P.width, (x1 - x + r) * MPX), ey = Math.min(P.height, (z1 - z + r) * MPX); if (ex > sx && ey > sy) g.drawImage(P, sx, sy, ex - sx, ey - sy, -x1 + sx / MPX, -z1 + sy / MPX, (ex - sx) / MPX, (ey - sy) / MPX); } else g.drawImage(P, -x1, -z1, wide, tall);
  g.fillStyle = 'rgba(127,245,192,0.24)'; g.strokeStyle = '#7ff5c0'; g.lineWidth = 2.4 * s; g.setLineDash([8 * s, 5 * s]); g.beginPath(); g.roundRect(-SAFE, -SAFE, SAFE * 2, SAFE * 2, 10); g.fill(); g.stroke(); g.setLineDash([]);
  const line = (pts, ink, w) => { g.lineJoin = g.lineCap = 'round'; for (const [c, e] of [[INK, w + 3 * s], [ink, w]]) { g.strokeStyle = c; g.lineWidth = e; g.beginPath(); pts.forEach(([x, z], i) => (i ? g.lineTo(-x, -z) : g.moveTo(-x, -z))); g.stroke(); } };
  if (guide?.R) { const pts = rest(guide.R, guide.at); if (pts.length > 1) line(pts, '#b45cff', Math.max(5 * s, big ? 0 : 7)); if (pts.length) { g.setLineDash([3 * s, 5 * s]); line([pts.at(-1), guide.to], '#d9b0ff', 2.4 * s); g.setLineDash([]); } }
  const dot = (x, z, r, ink) => { g.fillStyle = ink; g.strokeStyle = INK; g.lineWidth = 1.4 * s; g.beginPath(); g.arc(-x, -z, r * s, 0, 7); g.fill(); g.stroke(); };
  const J = b.job && S.place.things[b.job.i], next = J?.path?.[b.job.n]; if (J?.path) line([[view.x, view.z], ...J.path.slice(b.job.n, b.job.n + 4).map((p) => [p[0], p[2]])], '#ffd21f', 4 * s);
  if (!big) for (const o of placesOf(S)) if (Math.hypot(o.x - view.x, o.z - view.z) < near[2]) dot(o.x, o.z, 3.6, doneAt(S, o) ? '#8a80a0' : o.ink); if (next) dot(next[0], next[2], 5, '#ffd21f');
  for (const c of S.cops ?? []) if (c.st === 'chase') dot(c.x, c.z, big ? 5 : 4, Math.sin(time * 11 + c.id) > 0 ? '#ff4f5f' : '#4f8fff'); for (const o of S.birds) if (o !== b && !o.act) dot(o.x, o.z, big ? 6 : 4.4, o.color);
}
