// Small things every attraction uses. Rules only.
import { wrapAngle } from '../core/math.js';
/** Further out than this, you are on the stage of the attraction and no longer in the hangout. The city reaches a good deal further north than the others. */
export const farOf = (P) => (P.city ? 1000 : 200);
export const rnd = (n) => { const v = Math.sin(n * 91.7 + 3.1) * 43758.5; return v - Math.floor(v); };
export const edge = (A, k, on) => { const hit = !!on && !A.held[k]; A.held[k] = !!on; return hit; }, use = (i) => !!(i.sq || i.fire), off = (i) => !!(i.circle || i.dash);
export const call = (s, b, text, color = '#ffd21f') => { b.act.say = text; b.act.said = s.time; b.act.ink = color; };
export const add = (s, b, n) => { b.act.pts += Math.round(n); };
export const turnTo = (b, a, k) => { b.psi += wrapAngle(a - b.psi) * Math.min(1, k); };
export const taking = (s) => s.birds.filter((b) => b.act);
