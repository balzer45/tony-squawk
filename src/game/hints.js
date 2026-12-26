// Pep's eyes: what goes wrong (or beautifully right) in each player's recent races, and which upgrade really helps with it. No screen and no sound here; ui/pep.js shows her, story/pepTalk.js has her words.
//   p.pep = { runs: [the last races], said: { 'problem/part': race number }, n: races seen, last: race of her last tip, try: what she last advised }
import { UPGRADES } from '../core/data.js';
import { SURFACES } from '../sim/tuning.js';

/* Save.js reads this file and Campaign.js reads Save.js, so the prices are looked up here and not there */
const TIERS = UPGRADES.costs.length, upgradeCost = (part, level) => (UPGRADES.stats[part].core ? UPGRADES.costs : UPGRADES.tuneCosts)[level] ?? null;
const KEEP = 10, LOOK = 5;
/** What she watches. at: how much of it in one race is worth a word. parts: what helps, best first. Measured against the physics, not guessed from the names: a drift at speed is held by grip alone, so a gyro would not keep anybody off a wall.
 *  good: not a fault but a strength to build on. now: worth saying during the race, once it has happened this often. skill: something no upgrade can fix. */
export const WATCH = {
  driftWall: { at: 2, now: 3, parts: ['feet', 'skids'] }, wide: { at: 3, now: 4, parts: ['feet', 'wings'] }, crash: { at: 2, now: 3, parts: ['brakes', 'wings'] }, stumble: { at: 2, now: 3, parts: ['knees', 'ankles'] },
  snow: { at: 5, now: 8, parts: ['mud', 'feet'] }, rough: { at: 14, parts: ['knees', 'spine'] }, hill: { at: 2, parts: ['belt', 'legs'] }, start: { at: 2, parts: ['thighs', 'legs'] }, straight: { at: 3, parts: ['legs', 'heart', 'neck'] },
  short: { at: 4, now: 5, parts: ['sparks', 'diet'] }, dry: { at: 12, parts: ['gullet', 'diet'] }, hoard: { at: 25, now: 25, parts: [], skill: true }, nodrift: { at: 1, parts: [], skill: true },
  pads: { at: 6, parts: ['scoop', 'diet'], good: true }, draft: { at: 4, parts: ['crest'], good: true }, air: { at: 12, parts: ['glider', 'wings'], good: true },
};
const KEYS = Object.keys(WATCH), TIMED = new Set(['snow', 'rough', 'dry', 'hoard', 'air']);
export const newPep = () => ({ runs: [], said: {}, n: 0, last: -9, try: null });
const num = (v, d = 0) => (Number.isFinite(v) ? v : d);
/** Accepts anything a save may hold. */
export function cleanPep(raw) {
  const p = newPep(); if (!raw || typeof raw !== 'object') return p; p.n = Math.max(0, Math.floor(num(raw.n))); p.last = Math.floor(num(raw.last, -9));
  if (Array.isArray(raw.runs)) p.runs = raw.runs.slice(-KEEP).filter((r) => r && typeof r === 'object').map((r) => Object.fromEntries(KEYS.filter((k) => num(r[k]) > 0).map((k) => [k, r[k]])));
  if (raw.said && typeof raw.said === 'object') for (const k of KEYS) for (const part of [...WATCH[k].parts, 'skill']) { const v = raw.said[`${k}/${part}`]; if (Number.isFinite(v)) p.said[`${k}/${part}`] = v; }
  const t = raw.try; if (t && Object.hasOwn(WATCH, t.k) && WATCH[t.k].parts.includes(t.part) && Number.isFinite(t.was) && Number.isFinite(t.n) && Number.isFinite(t.level)) p.try = { k: t.k, part: t.part, was: t.was, n: t.n, level: t.level }; return p;
}

/** Watches the players of one race at this screen, next to the career book. */
export class RaceWatch {
  constructor(sim) { this.sim = sim; this.of = new Map(); this.done = new Set(); }
  frame(evs, dt) { if (this.broken) return; try { this.see(evs, dt); } catch (e) { this.broken = true; console.error(e); } }   // she may trip, the race goes on
  see(evs, dt) {
    const s = this.sim; if (s.phase === 'countdown') return;
    for (const r of s.racers) {
      if (!(r.human >= 0 && r.human < 4)) continue; let W = this.of.get(r.human); if (!W) this.of.set(r.human, (W = { n: {}, t: 0, oops: -9, drift: false, rank: r.rank, drifts: 0 })); if (r.finished || r.out || r.warp > 0) { W.rank = r.rank; continue; }
      const L = evs[s.racers.indexOf(r)] ?? [], add = (k, v = 1) => { W.n[k] = (W.n[k] ?? 0) + v; }, was = W.drift; W.t += dt; let hit = false;
      for (const e of L) {
        if (e.type === 'wall') { hit = true; W.oops = W.t; if (was) add('driftWall'); else if (e.force > 0.5) add('crash'); else add('wide'); } else if (e.type === 'land' && e.grade === 'stumble') { W.oops = W.t; add('stumble'); } else if (['reset', 'bump', 'bombed', 'snowed', 'fling', 'bonk', 'geyser', 'strafed'].includes(e.type)) W.oops = W.t;
        else if (e.type === 'driftStart') W.drifts++; else if (e.type === 'boost' && e.name === 'Boost pad') add('pads'); else if (e.type === 'draft') add('draft');
      }
      for (const e of L) if (e.type === 'driftEnd' && e.tier === 0 && !hit) add('short');
      W.drift = r.drift?.mode === 'drift'; const surf = SURFACES[r.surface], tank = r.tank / (r.T?.tankMax || 1);
      if (r.grounded && surf?.offroad) add('snow', dt); else if (r.grounded && surf?.rough >= 0.3) add('rough', dt); if (!r.grounded && r.airTime > 0.3) add('air', dt); if (tank < 0.08) add('dry', dt); else if (tank > 0.97) add('hoard', dt);
      if (r.rank > W.rank && W.t - W.oops > 3 && !r.boosting) { const k = Math.abs(s.track.sample?.(r.s)?.kappa ?? 1); if (W.t < 7) add('start', r.rank - W.rank); else if (r.slope > 0.06) add('hill', r.rank - W.rank); else if (k < 0.004) add('straight', r.rank - W.rank); } W.rank = r.rank;
    }
  }
  /** What stands out for this player right now, for a word during the race. known: what the last races were like. */
  now(h, known) { const W = this.of.get(h); if (!W) return null; let best = null, top = 0; for (const k of KEYS) { const { now } = WATCH[k]; if (!now) continue; const need = strong(known, k) ? Math.max(1, now - 1) : now, v = (W.n[k] ?? 0) / need; if (v >= 1 && v > top) { top = v; best = k; } } return best; }
  /** The race in short, per minute and a half where it was longer, so that a long tour does not look like a string of mistakes. Once per player. */
  sum(h) {
    const W = this.of.get(h); if (!W || this.done.has(h) || W.t < 15) return null; this.done.add(h); const k = Math.min(1, 90 / W.t), out = {}; for (const q of KEYS) if (W.n[q]) out[q] = Math.round(W.n[q] * k * 10) / 10;
    if (W.drifts < W.t / 30) out.nodrift = 1; if (out.short && W.drifts && W.n.short < W.drifts * 0.5) delete out.short; return out;
  }
}
/** How present something is in the last races: 1 is worth a word, and the newest count most. */
export function trend(runs, k) { let n = 0, w = 0; runs.slice(-LOOK).reverse().forEach((r, i) => { const q = 0.8 ** i; w += q; n += q * Math.min(2, (r[k] ?? 0) / WATCH[k].at); }); return w ? n / w : 0; }
export const often = (runs, k) => runs.slice(-LOOK).filter((r) => (r[k] ?? 0) >= WATCH[k].at).length;
/** A clear pattern: in at least three of the last five races. */
export const strong = (pep, k) => often(pep?.runs ?? [], k) >= 3;
export const record = (pep, run) => { pep.runs = [...pep.runs, run].slice(-KEEP); pep.n++; };
const levelOf = (p, part) => p.upgrades?.[part] ?? 0, open = (p, part) => levelOf(p, part) < TIERS;
/** The part to talk about: the first that helps and can be paid for now, else the first that helps. */
export const partFor = (p, k) => { const L = WATCH[k].parts.filter((q) => open(p, q)); return L.find((q) => p.bucks >= (upgradeCost(q, levelOf(p, q)) ?? Infinity)) ?? L[0] ?? null; };
/** Races between two tips: fewer when there is something clear to say. */
export const GAP = { strong: 2, plain: 4, same: 5 };
const rested = (pep, key) => pep.n - (pep.said[key] ?? -99) >= GAP.same;
/** Turns something noticed into a tip, or null. gear: do bought upgrades count in this kind of race? Everybody gets the same bird in a quick race, so there it is about the running. */
export function tipFor(p, k, gear) { const pep = p.pep, part = gear ? partFor(p, k) : null, W = WATCH[k]; if (!part && W.good) return null; const key = `${k}/${part ?? 'skill'}`; return rested(pep, key) ? { k, part, key, races: often(pep.runs, k), of: Math.min(LOOK, pep.runs.length), cost: part ? upgradeCost(part, levelOf(p, part)) : null, level: part ? levelOf(p, part) : null } : null; }
/** After a race: did her last advice work? Else the clearest thing in the last races, if it is time for a tip again. */
export function choose(p, gear) {
  const pep = p.pep, T = pep.try; if (!pep.runs.length) return null;
  if (T && gear && levelOf(p, T.part) > T.level && pep.n - T.n >= 3) { const L = pep.runs.slice(-3), now = L.reduce((a, r) => a + Math.min(2, (r[T.k] ?? 0) / WATCH[T.k].at), 0) / L.length; pep.try = null; if (!WATCH[T.k].good && now <= T.was * 0.5) return { k: T.k, part: T.part, key: null, worked: true }; } else if (T && pep.n - T.n > 12) pep.try = null;
  const rows = KEYS.map((k) => ({ k, v: trend(pep.runs, k) * (WATCH[k].good ? 0.55 : 1), s: strong(pep, k) })).filter((q) => q.s || q.v >= 0.6).sort((a, b) => b.s - a.s || b.v - a.v);
  for (const q of rows) { if (pep.n - pep.last < (q.s ? GAP.strong : GAP.plain)) continue; const t = tipFor(p, q.k, gear); if (t) return { ...t, strong: q.s }; } return null;
}
/** She has said it. */
export function told(p, tip) { const pep = p.pep; pep.last = pep.n; if (tip.key) pep.said[tip.key] = pep.n; if (tip.part && !tip.worked) pep.try = { k: tip.k, part: tip.part, was: trend(pep.runs, tip.k) || 1, n: pep.n, level: levelOf(p, tip.part) }; }
/** Did the player at seat h lose? Not first, or short of the points in a drift trial. */
export const lost = (sim, h) => { const r = sim.racers.find((q) => q.human === h); return !!r && (sim.mode === 'drift' ? !sim.won : r.rank !== 1); };
