// The five upgrades. Each has 50 levels, and every level lifts everything its upgrade is about a little.
// Nothing is bolted to the bird for it: it runs better, and its body shows the work, see buff().
import { UPGRADES } from './data.js';

export const KINDS = Object.keys(UPGRADES.upgrades), LEVELS = UPGRADES.costs.length;
/** What each upgrade is about: the names under `pieces` in upgrades.json, five to an upgrade, each with the attributes it lifts. */
export const PIECES = Object.fromEntries(KINDS.map((g) => [g, Object.keys(UPGRADES.pieces).filter((k) => UPGRADES.pieces[k].group === g)]));
export const cap = (n) => Math.min(LEVELS, Math.max(0, Math.floor(Number.isFinite(+n) ? +n : 0)));
export const none = () => Object.fromEntries(KINDS.map((k) => [k, 0]));
/** How trained a body looks at these levels, from 0 to 1. The first levels show the most. */
export function buff(levels) { let n = 0; for (const k of KINDS) n += cap(levels?.[k]); return (n / (LEVELS * KINDS.length)) ** 0.7; }
/** Until 0.101.0 the 25 pieces were 25 upgrades of their own. What somebody paid for them then, or 0. */
export function oldWorth(up) {
  if (!up || typeof up !== 'object') return 0; let sum = 0;
  for (const [k, P] of Object.entries(UPGRADES.pieces)) { const L = P.core ? UPGRADES.refund.core : UPGRADES.refund.part, n = Math.min(L.length, Math.max(0, Math.floor(Number.isFinite(up[k]) ? up[k] : 0))); for (let i = 0; i < n; i++) sum += L[i]; }
  return sum;
}
