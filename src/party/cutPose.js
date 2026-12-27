// How a bird holds itself in the short films (cut.js): the one it is about celebrates or squirms, the others look on.
import { CUTS, cutting } from './cut.js';
import { LAND } from './pinFlight.js';
import { TURN, lift } from './castleShots.js';
import { point } from './hoopsFlair.js';
const { sin, abs } = Math;
export function cutPose(s, i, t) {
  if (!cutting(s)) return null; const c = s.cut, T = t + i * 1.7, me = c.who === i || c.pal === i;
  if (c.kind === 'blank') return i % 2 ? { pitch: 0.18, up: -0.1, neck: (k) => [0, -0.35 * k, 0.2 * k], head: [0.5, 0.25 * sin(T), 0], reach: 1.2 } : { wing: (k) => point(k, 0.8, 0.3 + 0.08 * sin(T * 3), 0.35), head: [-0.15, 0, 0.25 * sin(T * 1.4)], reach: 1.6 };
  if (!me) return null; if (c.kind === 'accused') return { up: -0.1, neck: (k) => [0.05 * sin(T * 20) * k, -0.12 * k, 0], head: [0.05, 0.55 * sin(T * 2.6), 0], wing: (k) => point(k, 0.7, 0.2 + 0.1 * sin(T * 7), 0.5), reach: 1.4 };
  if (c.kind === 'duel') return { pitch: 0.1, neck: (k) => [0, 0.08 * k, 0.1 * k], head: [0.1, (c.who === i ? 1 : -1) * 0.35, 0.05 * sin(T * 2)] }; if (c.kind === 'meet') return { up: 0.03 * abs(sin(T * 4)), pitch: 0.1 + 0.06 * sin(T * 2), neck: (k) => [0, 0.14 * sin(T * 2.4) * k, 0.1 * k], head: [0.2 * abs(sin(T * 2.4)), 0, 0.2 * sin(T * 1.7)] };
  if (c.kind === 'final') return { up: -0.04, pitch: 0.06, neck: (k) => [0, 0.05 * sin(T * 2) * k, 0], head: [-0.2, 0.1 * sin(T * 1.3), 0] };
  if (c.kind === 'castle') { const k = 1 - s.left / s.span, up = lift(c.n, k), on = Math.max(0, Math.min(1, (k - TURN - 0.04) * 10)); if (up > 0.05) return { hip: (q) => 0.25 * q + 0.2 * sin(T * 3 + q), knee: () => 0.5, wing: (q) => point(q, 0.9, 0.5, 0.2 + 0.2 * sin(T * 6)), head: [0.1, 0.4 * sin(T * 1.5), 0], reach: 1.6 }; return { up: on * 0.12 * abs(sin(T * 5.5)), pitch: -0.1 * (1 - on), neck: (q) => [0, 0.05 * q, -0.1 * q * (1 - on)], head: [-0.32 + 0.12 * on, 0.15 * sin(T * 1.6), 0.08 * on * sin(T * 5)], wing: (q) => point(q, 0.6, 0.1 + 0.8 * on, 0.12 + 0.08 * on * sin(T * 11 + q)), reach: 0.8 + 1.2 * on }; }   // it stares, and then it celebrates
  if (c.kind === 'pin') { const k = 1 - s.left / s.span, on = Math.max(0, Math.min(1, (k - LAND - 0.05) * 8)), hold = 1 - on; /* chest out and eyes on it, and then the wings go up. The chest itself stays still, for everybody to see */ return { pitch: -0.16, up: 0, neck: (q) => [0, 0.06 * q, -0.16 * q], head: [k < LAND ? -0.18 + 0.5 * Math.max(0, (k - 0.35) / 0.27) : 0.32 * hold - 0.1, 0.1 * sin(T * 2.2), 0.12 * on * sin(T * 4)], wing: (q) => point(q, 0.9, -0.5 + 1.35 * on, 0.1 + 0.06 * on * sin(T * 9 + q)), reach: 0.5 + 1.5 * on }; }
  return CUTS[c.kind][4] ? { up: -0.05 + 0.13 * abs(sin(T * 5.5)), wing: (k) => point(k, 0.55, 0.9, 0.12 + 0.08 * sin(T * 11 + k)), head: [-0.25, 0.12 * sin(T * 3), 0.1 * sin(T * 5)], reach: 2 } : null;
}
