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
/** Everything the physics wants to know about where a car is. p: { i, s, d }, b: { psi }. */
export function envFor(T, spec, b, p, o, wet = 0, pit = false) {
  const i = p.i, rel = b.psi - T.H[i], cr = Math.cos(rel), sr = Math.sin(rel), bank = camber(T, p.s, p.d), g = T.G[i], n = T.n, w = 6; o.grip ??= [1, 1, 1, 1]; o.drag ??= [0, 0, 0, 0];
  o.bank = bank * cr - Math.atan(g) * sr; o.climb = Math.atan(g) * cr + bank * sr; o.crest = (T.G[(i + w) % n] - T.G[(i - w + n) % n]) / (2 * w * T.ds) * cr * cr; o.wet = wet; let rough = 0;
  for (let q = 0; q < 4; q++) { const px = q < 2 ? spec.a : -spec.b, py = q % 2 ? -spec.track / 2 : spec.track / 2, d = p.d + px * -sr - py * cr, kind = groundAt(T, i, d, pit), G = GROUND[kind]; let k = G[0]; if (kind === 'road' && T.grit) k *= T.grit(p.s, d); if (kind === 'grass') k *= 1 - 0.45 * wet; o.grip[q] = k; o.drag[q] = G[1]; if (kind === 'curb') rough += 0.05; else if (kind === 'grass' || kind === 'gravel') rough += 0.09; o[`on${q}`] = kind; }
  const v = Math.hypot(b.cvx ?? 0, 0); void v; o.rough = rough; o.bump = rough ? Math.sin(p.s * 2.1) * rough + Math.sin(p.s * 5.3) * rough * 0.6 : Math.sin(p.s * 0.9) * 0.012 + Math.sin(p.s * 0.31 + 1) * 0.01; return o;
}
/** How far the outer edge of the car may go before it touches the wall on either side. */
export const wallsAt = (T, s) => [-along(T, T.wl, s), along(T, T.wr, s)];
void clamp;
