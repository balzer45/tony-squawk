// The five upgrades. Each has 50 levels, and every level lifts everything its upgrade is about a little.
// What a flamingo wears for it is made of 25 pieces, five to an upgrade: every level fits one of them, or swaps one for the next better one.
import { UPGRADES } from './data.js';

export const KINDS = Object.keys(UPGRADES.upgrades), LEVELS = UPGRADES.costs.length;
export const PIECES = Object.fromEntries(KINDS.map((g) => [g, Object.keys(UPGRADES.pieces).filter((k) => UPGRADES.pieces[k].group === g)]));
/** How far along each piece is, 0 to 10. All five of an upgrade are always equally far, so no level is worth less than another. */
export const TIER_OF = LEVELS / 5;
export const cap = (n) => Math.min(LEVELS, Math.max(0, Math.floor(Number.isFinite(+n) ? +n : 0)));
export const none = () => Object.fromEntries(KINDS.map((k) => [k, 0]));
/** The piece a level fits: { piece, tier, name }, or null for level 0. */
export function pieceAt(kind, level) { const n = cap(level); if (!n) return null; const piece = PIECES[kind][(n - 1) % 5], tier = Math.ceil(n / 5); return { piece, tier, name: UPGRADES.pieces[piece].tiers[tier], of: UPGRADES.pieces[piece].name }; }
/** What is bolted to the bird at these levels: { legs: 3, heart: 2, ... }. */
export function wornAt(levels = {}) { const o = {}; for (const g of KINDS) { const n = cap(levels?.[g]); PIECES[g].forEach((k, i) => { o[k] = Math.floor((n + 4 - i) / 5); }); } return o; }
/** Until 0.101.0 the 25 pieces were 25 upgrades of their own. What somebody paid for them then, or 0. */
export function oldWorth(up) {
  if (!up || typeof up !== 'object') return 0; let sum = 0;
  for (const [k, P] of Object.entries(UPGRADES.pieces)) { const L = P.core ? UPGRADES.refund.core : UPGRADES.refund.part, n = Math.min(L.length, Math.max(0, Math.floor(Number.isFinite(up[k]) ? up[k] : 0))); for (let i = 0; i < n; i++) sum += L[i]; }
  return sum;
}
