// The shows of the resort: what is on, when, where to stand, how dark it is, and where every float and firework is. No drawing. Places are in real metres.
import { makeRng } from '../core/rng.js';
import { K } from './map.js';
const { sin, cos, PI, min, max, abs, floor, hypot, sqrt } = Math, clamp = (v, a = 0, b = 1) => min(b, max(a, v)), ease = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
/** One evening after the other: a day of the resort lasts half an hour, and it is dark for a good part of it. */
export const DAY = 1800, DUSK = [790, 830], DAWN = [1690, 1730];
/** The way of the parades: out from behind the bobsled mountain, round the plaza and down the street, on the side the streetcar leaves free. */
const WAY = [[95, -198], [94, -187], [88.5, -176], [86, -166], [83.5, -156], [79, -146], [75.5, -136], [74.5, -126], [70, -116], [66, -106], [64.7, -96], [63, -86], [63, -76], [61.5, -66], [53.5, -56.5], [43.5, -49.5], [36, -41], [35, -31], [38.6, -21.5], [43.2, -11], [46.6, -1], [46, 8.5], [40, 16.6], [30, 23], [21, 34], [15, 45], [10.5, 56], [7.8, 68], [7.2, 82], [7.2, 100], [7.2, 120], [7.2, 140], [7.4, 156], [10, 171]];
const spline = (P) => { const L = []; for (let i = 0; i < P.length - 1; i++) { const a = P[max(0, i - 1)], b = P[i], c = P[i + 1], d = P[min(P.length - 1, i + 2)]; for (let k = 0; k < 24; k++) { const t = k / 24, q = (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t); L.push([q(0) * K, q(1) * K]); } } L.push(P[P.length - 1].map((v) => v * K)); return L; };
/** The way in steps of a game metre: x, z and which way it runs. */
export const ROUTE = (() => { const L = spline(WAY), out = []; let left = 0; for (let i = 1; i < L.length; i++) { const [a, b] = [L[i - 1], L[i]], d = hypot(b[0] - a[0], b[1] - a[1]); while (left <= d) { out.push([a[0] + ((b[0] - a[0]) * left) / d, a[1] + ((b[1] - a[1]) * left) / d]); left += 1; } left -= d; } return out.map(([x, z], i) => { const p = out[max(0, i - 3)], q = out[min(out.length - 1, i + 3)]; return [x, z, Math.atan2(q[0] - p[0], q[1] - p[1])]; }); })();
export const alongRoute = (d, out = {}) => { const u = clamp(d, 0, ROUTE.length - 1.001), i = floor(u), f = u - i, a = ROUTE[i], b = ROUTE[i + 1]; let t = b[2] - a[2]; t = Math.atan2(sin(t), cos(t)); out.x = a[0] + (b[0] - a[0]) * f; out.z = a[1] + (b[1] - a[1]) * f; out.psi = a[2] + t * f; return out; };
/** What walks in the parades: floats and the dancers between them. gap: metres to the middle of the next one. */
export const FLOATS_BY = { parade: ['drum', 'castle', 'galleon', 'jungle', 'reef', 'tea', 'swan', 'finale'], glow: ['drum', 'swan', 'train', 'dragon', 'reef', 'castle', 'tea', 'finale'] };
export const PACE = 3.6, GAP = 30, HEAD = 8;
const strut = (n) => (ROUTE.length + n * GAP + HEAD) / PACE;
/** at: when it starts, on the clock of the day. dark: it needs the night. from: where to stand, which way to look, and how high. hear: how far the music carries, in game metres. */
export const SHOWS = [
  { id: 'parade', name: 'The Strut of Dreams', what: 'Eight floats and a hundred feet, from the mountain down Main Strut', where: 'Main Strut', at: 70, len: strut(8), dark: false, tune: 'parade', from: [0.9, 112, 2.96, 0.07], hear: 90, big: true },
  { id: 'river', name: 'Feathermagic', what: 'Mist, flames and one bad dream on the river', where: 'New Orlegs Square', at: 850, len: 150, dark: true, tune: 'mist', from: [-202, 62, PI, 0.03], at0: [-202, 43], hear: 190 },
  { id: 'lagoon', name: 'World of Plumage', what: 'A thousand fountains learn to dance', where: 'Pink Pier', at: 1040, len: 150, dark: true, tune: 'fountain', from: [-236, 700, 0, 0.02], at0: [-236, 736], hear: 260 },
  { id: 'sky', name: 'Wings over the Castle', what: 'Fireworks. All of them', where: 'Main Strut', at: 1230, len: 156, dark: true, tune: 'skylight', from: [5, 24, PI, -0.16], at0: [4, -120], hear: 520 },
  { id: 'glow', name: 'The Electric Feather Parade', what: 'Half a million little lights, and somebody has to switch them all on', where: 'Main Strut', at: 1420, len: strut(8), dark: true, tune: 'glow', from: [0.9, 112, 2.96, 0.07], hear: 90 },
];
export const SHOW_BY = Object.fromEntries(SHOWS.map((s) => [s.id, s]));
const onDay = (t) => ((t % DAY) + DAY) % DAY;
/** How dark the clock of the day makes it, 0..1. */
export const nightOf = (t) => { const d = onDay(t); return ease(...DUSK, d) * (1 - ease(...DAWN, d)); };
/** What is on: { show, t } with t the seconds since it began, below zero in the half minute before. Someone's wish comes before the timetable. */
export function showOn(s, time = s.time) {
  const c = s.cue; if (c) { const show = SHOW_BY[c.id], t = time - c.at; if (t < show.len) return { show, t }; }
  const d = onDay(time); for (const show of SHOWS) { const t = d - show.at; if (t >= -30 && t < show.len && !(c && time - d + show.at < c.at + SHOW_BY[c.id].len) && !(s.hour === 'day' && show.dark) && !(s.hour === 'night' && !show.dark)) return { show, t }; } return null;
}
/** Where the light wants to go: a show that is on decides, then the player, then the clock. */
export const wantDark = (s) => { const o = showOn(s); return o ? +o.show.dark : s.hour === 'day' ? 0 : s.hour === 'night' ? 1 : nightOf(s.time); };
/** Starts a show for everybody. It waits until it is dark enough. */
export function startShow(s, id) { const show = SHOW_BY[id]; s.cue = { id, at: s.time + (show.dark && (s.dark ?? 0) < 0.6 ? 11 : 4) }; }
/** Once a step: dusk falls, dawn breaks. */
export function dim(s, dt) { const w = wantDark(s); if (s.dark === undefined) { s.dark = w; return; } s.dark += clamp(w - s.dark, -dt / 9, dt / 9); }

/** Float n of a parade that has been going for t seconds, or null when it is not on the street. */
export function floatAt(show, n, t, out = {}) { const d = t * PACE - HEAD - n * GAP; if (d < 0 || d > ROUTE.length - 1) return null; alongRoute(d, out); out.d = d; return out; }
/** Dancers go in rows behind each float: row 0..2, side -1 or 1. */
export function dancerAt(show, n, row, side, t, out = {}) { const d = t * PACE - HEAD - n * GAP - 9 - row * 4.4; if (d < 0 || d > ROUTE.length - 1) return null; alongRoute(d, out); const w = side * (1.5 + 0.35 * sin(t * 1.6 + row)); out.x += cos(out.psi) * w; out.z -= sin(out.psi) * w; return out; }
/** Nobody stands in the way of a float: they are gently moved along. */
const near = new Map(); ROUTE.forEach(([x, z], i) => { for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { const k = `${floor(x / 6) + a}/${floor(z / 6) + b}`; let L = near.get(k); if (!L) near.set(k, (L = [])); L.push(i); } });
/** The step of the way nearest to a place, and how far off it is to which side. null when the way is nowhere near. */
export function offRoute(x, z, out = {}) { const L = near.get(`${floor(x / 6)}/${floor(z / 6)}`); if (!L) return null; let bd = 1e9, n = 0; for (const i of L) { const d = (ROUTE[i][0] - x) ** 2 + (ROUTE[i][1] - z) ** 2; if (d < bd) { bd = d; n = i; } } const [X, Z, a] = ROUTE[n]; out.d = n; out.side = (x - X) * cos(a) - (z - Z) * sin(a); out.far = sqrt(bd); out.psi = a; return out; }
const O = {}, F = {};
export function clearWay(s) { const on = showOn(s); if (!on || !FLOATS_BY[on.show.id] || on.t < 0) return; for (const b of s.birds) { if (b.ride || b.y > 3) continue; const o = offRoute(b.x, b.z, O); if (!o || o.far > 3.1) continue; const e = on.t * PACE - HEAD - o.d, n = Math.round(e / GAP); if (n < 0 || n >= FLOATS_BY[on.show.id].length || abs(e - n * GAP) > 5.6) continue; if (!floatAt(on.show, n, on.t, F)) continue; const k = (3.15 - abs(o.side)) * (o.side < 0 ? -1 : 1); b.x += cos(o.psi) * k; b.z -= sin(o.psi) * k; } }

/** Every shell of the fireworks: when it opens, where (game metres), what kind, two colours and how wide. Quiet, louder, quiet again, and then everything at once. */
export const SHELLS = (() => {
  const R = makeRng('SHELLS'), L = [], X = SHOW_BY.sky.at0[0] * K, Z = SHOW_BY.sky.at0[1] * K, C = ['#ff3a4a', '#ffd070', '#4aa8ff', '#5aff8a', '#ff6ad0', '#b07aff', '#fff2d8', '#ff9a3a', '#4af0f0'], shot = (t, u, h, kind, a, b, r) => L.push({ t, x: X + u, y: h, z: Z + R.range(-30, 10), kind, a, b, r: r * 1.45 }), any = () => R.pick(C);
  for (let i = 0; i < 9; i++) shot(3 + i * 2.6, (i % 2 ? 1 : -1) * (12 + i * 5), 74 + (i % 3) * 13, 'ball', C[i % 9], C[(i + 4) % 9], 22 + (i % 3) * 4);
  for (let i = 0; i < 8; i++) shot(28 + i * 2.4, sin(i * 2.1) * 62, 88 + cos(i * 1.7) * 16, i % 3 ? 'willow' : 'ring', i % 3 ? '#ffce7a' : any(), '#fff2d8', 30);
  for (let w = 0; w < 5; w++) for (let i = -3; i <= 3; i++) shot(49 + w * 3.4 + abs(i) * 0.16, i * 24, 58 + (3 - abs(i)) * 8 + (w % 2) * 14, 'ball', C[w * 2 % 9], C[(w * 2 + 3) % 9], 15);
  shot(68, -34, 104, 'heart', '#ff4a7a', '#ff9ac8', 25); shot(69.6, 34, 104, 'heart', '#ff4a7a', '#ff9ac8', 25); shot(73, 0, 116, 'bird', '#ff7ac0', '#ffd8ec', 36);
  for (let i = 0; i < 14; i++) shot(78 + i * 1.5, R.range(-72, 72), R.range(66, 116), R.pick(['palm', 'crackle', 'ring', 'ball', 'double']), any(), any(), R.range(20, 32));
  for (let i = 0; i < 9; i++) shot(101 + i * 1.7, (i - 4) * 17, 80 + (i % 2) * 24, 'willow', '#ffd68a', '#ffb04a', 32);
  for (let i = 0; i < 34; i++) shot(119 + i * 0.52, R.range(-88, 88), R.range(52, 122), R.pick(['ball', 'crackle', 'palm', 'double', 'ring']), any(), any(), R.range(18, 34));
  for (let i = 0; i < 26; i++) shot(137.5 + i * 0.2 + (i > 18 ? 0.6 : 0), (((i * 7) % 26) - 12.5) * 8.4, 70 + ((i * 11) % 7) * 9, i % 3 ? 'crackle' : 'willow', i % 3 ? '#fff2d8' : '#ffd68a', '#ffd070', 34);
  shot(144.2, 0, 112, 'bird', '#ff7ac0', '#fff2d8', 46); return L.sort((a, b) => a.t - b.t);
})();
/** The shells that open between two moments. */
export const opened = (a, b) => SHELLS.filter((q) => q.t > a && q.t <= b);
/** How bright the sky flashes at t. */
export const flash = (t) => { let v = 0; for (const q of SHELLS) { const e = t - q.t; if (e >= 0 && e < 1.6) v += Math.exp(-e * 3.2) * q.r * 0.009; } return min(1.6, v); };

/** The fountains of a water show: where the nozzles stand (game metres) and what jet n does at t: [height, lean left or right, colour, fire?]. */
const grid = (id) => { const [X, Z] = SHOW_BY[id].at0, L = []; if (id === 'lagoon') { for (let i = 0; i < 25; i++) L.push([X + (i - 12) * 2.7, Z - 5 + abs(i - 12) * 0.18, i, 0]); for (let i = 0; i < 19; i++) L.push([X + (i - 9) * 3.5, Z + 1, i, 1]); for (let i = 0; i < 11; i++) L.push([X + (i - 5) * 6, Z + 6, i, 2]); } else { for (let i = 0; i < 15; i++) L.push([X + (i - 7) * 2.5, Z + 1, i, 0]); for (let i = 0; i < 9; i++) L.push([X + (i - 4) * 4.2, Z + 4.5, i, 1]); for (const e of [-1, 1]) for (let i = 0; i < 3; i++) L.push([X + e * (19 + i * 2), Z + 2 + i, i + (e > 0 ? 3 : 0), 3]); } return L.map(([x, z, i, row]) => [x * K, z * K, i, row]); };
export const JETS = { lagoon: grid('lagoon'), river: grid('river') };
const HUE = [[0.2, 0.55, 1], [0.1, 0.9, 0.9], [1, 0.25, 0.6], [1, 0.65, 0.15], [0.55, 0.3, 1], [0.25, 1, 0.45], [1, 0.95, 0.85], [1, 0.2, 0.15]];
export const PARTS = 10;
export function jet(id, [, , i, row], t, len, out = []) {
  const u = clamp(t / len), part = min(PARTS - 1, floor(u * PARTS)), f = u * PARTS - part, n = row === 0 ? 24 : row === 1 ? 18 : 10, c = i - (id === 'lagoon' ? n / 2 : row ? 4 : 7), on = ease(0, 0.015, u) * (1 - ease(0.985, 1, u)), beat = t * PI * 1.6; let h = 0, lean = 0, hue = HUE[(part + row) % 8];
  if (row === 3) { const wild = part === 5 || part === 6 || part === 9 ? 1 : 0; h = wild * 13 * max(0, sin(t * 2.4 + i * 1.9)) ** 3; hue = HUE[3]; out[0] = h * on; out[1] = 0; out[2] = hue; out[3] = 1; return out; }
  if (part === 0) h = 3 + 6 * f * (0.5 + 0.5 * cos(c * 0.5 - t * 1.6)) + row * 2;                                    // a slow wave wakes up
  else if (part === 1) { h = 8 + 7 * sin(beat * 0.5 + c * 0.55); lean = 0.32 * sin(beat * 0.25); }                // swaying together
  else if (part === 2) { h = row === 1 ? 17 + 5 * sin(t * 1.1 + c) : 3; lean = row ? 0 : 0.5 * Math.sign(c || 1); }  // the middle row alone
  else if (part === 3) { const k = floor(beat / PI); h = (i + k) % 2 ? 13 : 3.5; hue = HUE[(k + row * 2) % 8]; }    // left, right, on the beat
  else if (part === 4) { h = 6 + 14 * Math.exp(-((c - n * 0.55 * sin(t * 0.9)) ** 2) / 7); hue = HUE[(i + floor(t)) % 8]; }   // one crest runs to and fro
  else if (part === 5) { h = 4 + 5 * abs(sin(t * 5 + i * 2.3)); hue = i % 2 ? HUE[7] : HUE[4]; }                 // the bad dream
  else if (part === 6) { h = row === 2 || (id === 'river' && row === 1) ? 24 : 2 + 5 * abs(sin(t * 3.1 + c)); hue = row ? HUE[7] : HUE[3]; }
  else if (part === 7) { h = 5 + 9 * ease(0, 0.7, f) * (0.6 + 0.4 * cos(c * 0.4)); hue = HUE[6]; lean = -0.03 * c; }  // everybody bows to the middle
  else if (part === 8) { h = 9 + 9 * sin(c * 0.6 + t * 2.4) * sin(t * 0.8); hue = HUE[floor(i * 0.5 + t * 2) % 8]; lean = 0.25 * sin(t * 1.3 + c * 0.3); }
  else { const k = f > 0.82 ? 1 : 0.5 + 0.5 * abs(sin(beat * 0.5)); h = (14 + 5 * row + 10 * (1 - abs(c) / (n / 2 + 1))) * k; hue = HUE[(i + floor(t * 4)) % 8]; }
  out[0] = max(0, h) * on; out[1] = lean; out[2] = hue; out[3] = 0; return out;
}
