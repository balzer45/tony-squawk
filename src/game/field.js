// Who a flamingo races against: upgrades and what they do, how good rivals of a league are, and the birds of a field. It knows nothing of saves, hangouts or minigames.
import { UPGRADES, AI_DATA } from '../core/data.js';
import { KINDS, PIECES } from '../core/parts.js';
import { makeRng } from '../core/rng.js';
import { clamp, lerp } from '../core/math.js';
import { AIDriver } from '../sim/AIDriver.js';
import { rivalLook, rivalName } from './rivals.js';

/** An upgrade moves all five of its pieces along together, a fifth of a tier per level. Tiers 1 to 5 add up by `perLevel`. From tier 6 on the steps are the smaller ones in `more`, and anything being whittled down shrinks by a share of what is left, so it never reaches nothing. */
export const TIERS = UPGRADES.costs.length, STEEP = 5;
export function modsFor(levels) {
  const mods = {}, at = (stat) => (mods[stat] ??= { mul: 1, add: 0 }), late = {};
  for (const g of KINDS) for (const k of PIECES[g]) {
    const n = (levels[g] ?? 0) / 5, U = UPGRADES.pieces[k]; for (const [stat, m] of Object.entries(U.perLevel)) { const x = at(stat), q = Math.min(n, STEEP); x.mul += (m.mul ?? 0) * q; x.add += (m.add ?? 0) * q; }   // several parts can help the same number
    if (n > STEEP) for (const [stat, m] of Object.entries(U.more)) { const x = at(stat), q = n - STEEP; x.add += (m.add ?? 0) * q; if ((m.mul ?? 0) < 0) late[stat] = (late[stat] ?? 0) + m.mul * q; else x.mul += (m.mul ?? 0) * q; }
  }
  for (const [stat, v] of Object.entries(late)) mods[stat].mul *= Math.exp(v); return mods;
}
export const upgradeCost = (stat, level) => UPGRADES.costs[level] ?? null;
/** What a flamingo's upgrades cost. This is the yardstick rivals are matched to. */
export const garageValue = (levels) => KINDS.reduce((n, k) => n + UPGRADES.costs.slice(0, levels[k] ?? 0).reduce((a, b) => a + b, 0), 0);
export const FULL_GARAGE = garageValue(Object.fromEntries(KINDS.map((k) => [k, TIERS])));
/** Spend a budget the way a racer would: favourite upgrades first, nothing left far behind. taste names single pieces; an upgrade is wanted as much as its pieces are on average. Same shop, same prices as the player. */
export function buildFor(budget, taste = {}, rng = null) {
  const levels = Object.fromEntries(KINDS.map((k) => [k, 0])), mood = Object.fromEntries(KINDS.map((k) => [k, (PIECES[k].reduce((n, q) => n + (taste[q] ?? 1), 0) / 5) * (rng ? rng.range(0.8, 1.2) : 1)])); let left = budget;
  for (;;) {
    let best = null, bs = Infinity;
    for (const k of KINDS) { const c = upgradeCost(k, levels[k]); if (c === null || c > left) continue; const s = c / mood[k]; if (s < bs) { bs = s; best = k; } }
    if (!best) return levels;
    left -= upgradeCost(best, levels[best]); levels[best]++;
  }
}
export const worthOf = (players) => players.reduce((n, p) => n + garageValue(p.upgrades), 0) / players.length;
/** Rival budget: part league standard, part whatever the players have fitted, so upgrading helps but never ends the contest. */
export function rivalBudget(li, players = null) {
  const L = AI_DATA.leagues[li]; if (!players?.length) return L.garage;
  return Math.round(L.garage * (1 - L.follow) + L.follow * worthOf(players));
}

// ---------- how hard rivals try
export const HEAT = 0.4, EASIEST = -0.65, HARDEST = 1.2;   // after enough bad days the rivals go easy on you
/** Driving for a league at this heat. Same physics for everyone: only skill, nerve and attention change. */
export function levelFor(li, heat = HEAT, form = 0) { const L = AI_DATA.leagues[li], t = clamp(heat, -0.9, 1.4); return { corner: lerp(L.corner, L.hot, t) * (1 + form), pace: lerp(L.pace, 1.02, t) + form * 0.3, drift: lerp(L.drift, 1, Math.min(1, t)), reaction: Math.max(0.03, lerp(L.reaction, 0.05, t)), wobble: Math.max(0.05, lerp(L.wobble, 0.15, t)) }; }

// ---------- fields
export { rivalLook, rivalName };
export function makeField(key, count, li, { avoid = [] } = {}) {
  const rng = makeRng(`field/${key}`), D = AI_DATA, archs = Object.keys(D.archetypes), names = new Set(avoid);
  return Array.from({ length: count }, (_, i) => {
    let name; const face = makeRng(`face/${key}/${i}`); do name = rivalName(face); while (names.has(name) || [...names].some((n) => n.split(' ')[0] === name.split(' ')[0])); names.add(name);
    const arch = archs[(i + rng.int(0, 1)) % archs.length], form = rng.range(-0.05, 0.03) - i * 0.006;     // front-runners and backmarkers
    return { key: `A${i}`, name, arch, form, share: 1 + rng.range(-0.18, 0.18), look: rivalLook(face, li) };
  });
}
export function toEntrant(ai, li, raceKey, budget = rivalBudget(li), heat = HEAT) {
  const own = AI_DATA.archetypes[ai.arch], arch = ai.key === 'BOSS' ? { ...own, corner: Math.max(1, own.corner), straight: Math.max(1, own.straight) } : own, levels = buildFor(budget * (ai.share ?? 1), arch.build, makeRng(`build/${ai.name}`));
  return { ...(ai.bond ? { bond: ai.bond, weak: ai.weak, cue: ai.cue } : {}), key: ai.key, name: ai.name, human: -1, mods: modsFor(levels), ai: new AIDriver(arch, levelFor(li, heat, ai.form ?? 0), `${raceKey}/${ai.key}`), look: { ...(ai.look ?? { color: ai.color, shoes: ai.shoes, eyewear: ai.eyewear, decal: ai.decal, trail: ai.trail, dance: ai.dance }), gear: levels }, arch: ai.arch };
}
