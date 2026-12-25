// The ground under each wheel, and what happens at the edges of it: curbs, grass, gravel, the apron, puddles and the wall.
import { clamp } from '../core/math.js';
import { along, camber } from './track.js';

/** Surfaces: [grip, drag, name]. */
export const GROUND = { road: [1, 0], curb: [0.95, 0.004], apron: [0.94, 0.002], grass: [0.46, 0.07], gravel: [0.5, 0.34], tar: [0.97, 0.01], pit: [0.96, 0] };
/** What lies beside the road at this venue. Streets have tarmac up to the wall; old circuits have gravel where cars leave the road. */
export const besideRoad = (T) => (T.V.run !== undefined && T.V.run < 6 ? 'tar' : T.oval ? 'grass' : ['desert', 'harbor', 'coast', 'neon'].includes(T.V.land) ? 'tar' : 'gravel');
export function groundAt(T, i, d, pit) {
  const w = T.hw[i], a = Math.abs(d); if (a <= w) return 'road'; if (pit) return 'pit'; if (T.oval) return d < 0 ? (a < w + T.apron ? 'apron' : 'grass') : 'road'; const bend = Math.abs(T.K[i]) > 1 / 500; if (bend && a < w + 1.3) return 'curb';
  const kind = T.side ?? (T.side = besideRoad(T)); return kind === 'gravel' ? (a > w + 3 && bend ? 'gravel' : 'grass') : kind;
}
// ---------- a road that changes while it is raced on. The groove takes on rubber and grips better, crumbs of rubber gather beside it, and in the wet the cars push the water off their line.
const CELL = 12, LANE = 1.2, LANES = 27, MID = 13, ROADS = new WeakMap();
/** The surface of this race. It belongs to the computer that works the race out and never travels. */
export function roadOf(s) {
  let r = ROADS.get(s); if (r) return r; const T = s.track, n = Math.ceil(T.len / CELL), size = n * LANES; r = { n, rub: new Float32Array(size), crumb: new Float32Array(size), dry: new Float32Array(size) };
  for (let k = 0; k < n; k++) { const c = along(T, T.line, (k + 0.5) * CELL) / LANE + MID; for (let q = 0; q < LANES; q++) r.rub[k * LANES + q] = 0.55 * Math.exp(-(((q - c) / 1.5) ** 2)); }   // the support races have been over it already
  ROADS.set(s, r); return r;
}
const cellOf = (r, T, s, d) => { const k = Math.floor((((s % T.len) + T.len) % T.len) / CELL) % r.n, q = clamp(Math.round(d / LANE) + MID, 0, LANES - 1); return k * LANES + q; };
/** A car has gone over it: lay rubber, clear crumbs, push water aside. slide: 0 rolling to 1 sliding. share: more for a shortened race, so that a short one changes too. */
export function wearIn(r, T, s, d, dt, v, slide, share = 1) {
  if (v < 8) return; const w = Math.min(1, (v * dt) / CELL) * share; for (const e of [-0.8, 0.8]) { const i = cellOf(r, T, s, d + e); r.rub[i] += (1 - r.rub[i]) * w * (0.006 + 0.03 * slide); r.crumb[i] *= 1 - Math.min(0.9, w * 0.5); r.dry[i] += (1 - r.dry[i]) * w * 0.05; }
  if (slide > 0.05 || T.oval) for (const e of [-3.6, 3.6]) { const i = cellOf(r, T, s, d + e); r.crumb[i] += (1 - r.crumb[i]) * w * (0.003 + 0.02 * slide); }
}
/** Rain fills the dry line again. Called now and then with the seconds since the last time. */
export function rainOn(r, wet, secs) { const k = Math.exp(-secs * 0.03 * wet); for (let i = 0; i < r.dry.length; i++) r.dry[i] *= k; }
/** Grip of the surface at a spot. A rubbered groove is best when dry and like ice when wet: that is why the fast line in the rain runs beside it. */
export function gripAt(r, T, s, d, wet) { const i = cellOf(r, T, s, d), w = wet * (1 - 0.6 * r.dry[i]); return 1 + (w < 0.12 ? 0.03 * (r.rub[i] - 0.5) : -0.05 * r.rub[i] * Math.min(1, w * 2)) - 0.07 * r.crumb[i]; }
export const waterAt = (r, T, s, d, wet) => (wet ? wet * (1 - 0.6 * r.dry[cellOf(r, T, s, d)]) : 0);
/** What the road does under one wheel: long waves, short ripples, seams between slabs of concrete, and the teeth of a curb. */
const wave = (s, d, how) => Math.sin(s * 0.9 + d * 0.7) * 0.012 * how + Math.sin(s * 0.31 + d * 0.23 + 1) * 0.011 * how + Math.sin(s * 2.7 - d * 1.9) * 0.008 * how;

/** Everything the physics wants to know about where a car is. p: { i, s, d }, b: { psi }. */
export function envFor(T, spec, b, p, o, wet = 0, pit = false, road = null) {
  const i = p.i, rel = b.psi - T.H[i], cr = Math.cos(rel), sr = Math.sin(rel), bank = camber(T, p.s, p.d), g = T.G[i], n = T.n, w = 6; o.grip ??= [1, 1, 1, 1]; o.drag ??= [0, 0, 0, 0]; o.bumps ??= [0, 0, 0, 0]; const how = (T.V.concrete ? 1.5 : 1) * (['harbor', 'neon', 'city'].includes(T.V.land) ? 1.7 : 1);
  o.bank = bank * cr - Math.atan(g) * sr; o.climb = Math.atan(g) * cr + bank * sr; o.crest = (T.G[(i + w) % n] - T.G[(i - w + n) % n]) / (2 * w * T.ds) * cr * cr; o.wet = road ? waterAt(road, T, p.s, p.d, wet) : wet; let rough = 0;
  for (let q = 0; q < 4; q++) { const px = q < 2 ? spec.a : -spec.b, py = q % 2 ? -spec.track / 2 : spec.track / 2, d = p.d + px * -sr - py * cr, kind = groundAt(T, i, d, pit), G = GROUND[kind]; let k = G[0]; if (kind === 'road' && T.grit) k *= T.grit(p.s, d); if (kind === 'road' && road) k *= gripAt(road, T, p.s + px, d, wet); if (kind === 'grass') k *= 1 - 0.45 * wet; const at = p.s + px * cr; o.bumps[q] = kind === 'curb' ? 0.16 * Math.sin(at * 3.3) + 0.05 : kind === 'grass' || kind === 'gravel' ? 0.2 * Math.sin(at * 1.7 + q) + 0.1 * Math.sin(at * 4.1) : wave(at, d, how) + (T.V.concrete && at % 9 < 0.5 ? 0.05 : 0); o.grip[q] = k; o.drag[q] = G[1]; if (kind === 'curb') rough += 0.05; else if (kind === 'grass' || kind === 'gravel') rough += 0.09; o[`on${q}`] = kind; }
  const v = Math.hypot(b.cvx ?? 0, 0); void v; o.rough = rough; o.bump = 0; return o;
}
/** How far the outer edge of the car may go before it touches the wall on either side. */
export const wallsAt = (T, s) => [-along(T, T.wl, s), along(T, T.wr, s)];
void clamp;
