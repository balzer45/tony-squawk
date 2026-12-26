// How a bird holds itself in the short films (cut.js): the one it is about celebrates or squirms, the others look on.
import { CUTS, cutting } from './cut.js';
import { point } from './hoopsFlair.js';
const { sin, abs } = Math;
export function cutPose(s, i, t) {
  if (!cutting(s)) return null; const c = s.cut, T = t + i * 1.7, me = c.who === i || c.pal === i;
  if (c.kind === 'blank') return i % 2 ? { pitch: 0.18, up: -0.1, neck: (k) => [0, -0.35 * k, 0.2 * k], head: [0.5, 0.25 * sin(T), 0], reach: 1.2 } : { wing: (k) => point(k, 0.8, 0.3 + 0.08 * sin(T * 3), 0.35), head: [-0.15, 0, 0.25 * sin(T * 1.4)], reach: 1.6 };
  if (!me) return null; if (c.kind === 'accused') return { up: -0.1, neck: (k) => [0.05 * sin(T * 20) * k, -0.12 * k, 0], head: [0.05, 0.55 * sin(T * 2.6), 0], wing: (k) => point(k, 0.7, 0.2 + 0.1 * sin(T * 7), 0.5), reach: 1.4 };
  if (c.kind === 'duel') return { pitch: 0.1, neck: (k) => [0, 0.08 * k, 0.1 * k], head: [0.1, (c.who === i ? 1 : -1) * 0.35, 0.05 * sin(T * 2)] }; if (c.kind === 'meet') return { up: 0.03 * abs(sin(T * 4)), pitch: 0.1 + 0.06 * sin(T * 2), neck: (k) => [0, 0.14 * sin(T * 2.4) * k, 0.1 * k], head: [0.2 * abs(sin(T * 2.4)), 0, 0.2 * sin(T * 1.7)] };
  if (c.kind === 'final') return { up: -0.04, pitch: 0.06, neck: (k) => [0, 0.05 * sin(T * 2) * k, 0], head: [-0.2, 0.1 * sin(T * 1.3), 0] };
  return CUTS[c.kind][4] ? { up: -0.05 + 0.13 * abs(sin(T * 5.5)), wing: (k) => point(k, 0.55, 0.9, 0.12 + 0.08 * sin(T * 11 + k)), head: [-0.25, 0.12 * sin(T * 3), 0.1 * sin(T * 5)], reach: 2 } : null;
}
