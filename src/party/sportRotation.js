// The bench of the field sports: how tired a bird is, who is warm, and the swap of two birds that keeps the game's own controllers, place and side.
// Every worker imports this instead of writing its own: playerLabel, energyOf, load, recover, ceiling, legs, touch, prepare, rotate, choices, autoPick, clipName.
// No screen, no three, no saved state. The bench lives in s.reserves and s.people, both of which already travel on a LAN as plain objects.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { rivalLook, rivalName } from '../game/rivals.js';
import { buildTuning } from '../sim/tuning.js';
import { partyStats } from './stats.js';
import { SPORTS } from './sportKinds.js';
import { POST_IDS } from './parkBall.js';

/** The places of a sport, in one fixed order. A bench bird only ever covers its own. */
const PLACES = { floot: Object.keys(SPORTS.floot.pos), park: POST_IDS, pitch: Object.keys(SPORTS.pitch.pos) };
/** What a baseball bench bird of each league place can field: a reserve has to name one exact post. */
const PARK_POST = { P: ['P'], C: ['C'], IF: ['2B', 'SS', '1B', '3B'], OF: ['CF', 'LF', 'RF'] };
/** A quick reserve is a stock bird with a little taken off the top: never as good as the starter it replaces. */
const RESERVE_MODS = { vMax: { mul: 0.95 }, accelMul: { mul: 0.95 }, tankMax: { mul: 0.92 } };
const words = (t) => String(t ?? '').replace(/\s+/g, ' ').trim();

/** A name shortened to fit, with an ellipsis, and never squeezed: the letters keep their shape. */
export function clipName(text, limit = Infinity) {
  const t = words(text); if (!Number.isFinite(limit) || t.length <= limit) return t; if (limit <= 1) return '…';
  return `${t.slice(0, Math.floor(limit) - 1).trimEnd()}…`;
}
/** A name with no word said twice in a row: files and rosters sometimes carry both parts of a name. */
export const tidyName = (t) => words(t).split(' ').filter((w, i, L) => i === 0 || w.toLowerCase() !== L[i - 1].toLowerCase()).join(' ');

/** "Name, POS", with the position only once, and only the name shortened to fit `limit` letters. */
export function playerLabel(b, pos = b?.position, limit = Infinity) {
  const name = tidyName(b?.name) || 'Flamingo', tag = words(pos); if (!tag) return clipName(name, limit);
  const end = name.split(' ').at(-1); if (end && end.toLowerCase() === tag.toLowerCase()) return clipName(name, limit);
  const tail = `, ${tag}`, room = limit - tail.length; return room < 5 ? clipName(name, limit) : `${clipName(name, room)}${tail}`;
}

/** How much a bird has left in its legs: 0 to 1. A bird that has not been counted yet is fresh. */
export function energyOf(b) { const v = b?.energy; return Number.isFinite(v) ? clamp(v, 0, 1) : 1; }
/** A tired bird cannot quite reach what it once could: the top of a jump, the last step, the first touch. */
export const ceiling = (b) => 0.68 + 0.32 * energyOf(b);
export const legs = (b) => 0.90 + 0.10 * energyOf(b);
export const touch = (b) => 0.92 + 0.08 * energyOf(b);
const tankOf = (b) => (Number.isFinite(b?.S?.tank) ? Math.max(0.5, b.S.tank) : 1);
/** Work done: a bigger boost tank carries the same effort further. Never below a tenth, so nobody is stranded.
 *  Breath is capped at what the legs allow (ceiling), the same line PartySim.pace and the basketball bench keep. */
export function load(b, amount) {
  if (!b) return 1; const n = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  b.energy = clamp(energyOf(b) - n / Math.sqrt(tankOf(b)), 0.10, 1); if (Number.isFinite(b.wind)) b.wind = Math.min(b.wind, ceiling(b)); return b.energy;
}
/** A rest: back up to one at most. */
export function recover(b, amount) {
  if (!b) return 1; const n = Number.isFinite(amount) ? Math.max(0, amount) : 0;
  b.energy = clamp(energyOf(b) + n, 0, 1); return b.energy;
}


/** A copy of a bird's stats to hand on, so that what one bird did never lands on the next one twice. */
export const cloneS = (S) => { const q = { ...(S ?? {}) }; if (S?.race) Object.defineProperty(q, 'race', { value: S.race, enumerable: false }); return q; };
const zeroLike = (stat) => (stat && typeof stat === 'object' ? Object.fromEntries(Object.keys(stat).map((k) => [k, 0])) : null);
const kindOf = (kind) => (kind === 'baseball' ? 'park' : PLACES[kind] ? kind : null);

/** One team's birds, by side. Every sport here already knows a bird's side. */
const sideOf = (b) => (Number.isInteger(b?.team) ? b.team : Number.isInteger(b?.corner) ? b.corner : 0);

/** The place a bird plays, from what the worker set, else what its own game already worked out. */
function placeOf(s, K, b, i) {
  if (PLACES[K].includes(b?.position)) return b.position;
  if (K === 'floot') { const q = Number.isInteger(b?.slot) && SPORTS.floot.slots[b.slot] || Number.isInteger(b?.seat) && SPORTS.floot.slots[b.seat]; return q || 'OL'; }
  if (K === 'pitch') { const q = Number.isInteger(b?.slot) && SPORTS.pitch.slots[b.slot] || (PLACES.pitch.includes(b?.job) ? b.job : null); return q || 'MF'; }
  if (typeof b?.at === 'string' && PLACES.park.includes(b.at)) return b.at;
  const post = s?.post?.[sideOf(b)]; if (post) for (const k of POST_IDS) if (post[k] === b?.id) return k;
  if (Number.isInteger(b?.slot) && PLACES.park[b.slot]) return PLACES.park[b.slot];
  return POST_IDS[i % POST_IDS.length];
}
/** The exact post a baseball bird of a league place covers; n tells two of a place apart. */
export const parkPostOf = (place, n = 0) => { const L = PARK_POST[place]; return L ? L[n % L.length] : POST_IDS[Math.min(n, POST_IDS.length - 1)]; };
/** The exact place of a bench row, so that a swap never puts a bird where it does not belong. */
function benchPlace(K, p, n) {
  if (PLACES[K].includes(p?.position)) return p.position;
  if (K === 'park') return parkPostOf(p?.pos, n);
  if (K === 'floot') return (Number.isInteger(p?.slot) && SPORTS.floot.slots[p.slot]) || (PLACES.floot.includes(p?.pos) ? p.pos : 'OL');
  return (Number.isInteger(p?.slot) && SPORTS.pitch.slots[p.slot]) || (PLACES.pitch.includes(p?.pos) ? p.pos : 'MF');
}

/** Warm bodies for a game with no league behind it: the same places as the birds on the field, no extra entrants, the same names and looks every time. */
function quickRows(s, K, t) {
  const mine = s.birds.filter((b) => sideOf(b) === t), seen = new Set(s.birds.map((b) => tidyName(b.name))), rng = makeRng(`${s.seed ?? 'PARTY'}/${s.id ?? K}/bench/${K}/${t}`), rows = [];
  const here = new Set(mine.map((b) => b.position)), want = PLACES[K].filter((q) => here.has(q) && !(K === 'park' && q === 'P'));
  for (const place of want) {
    let name = rivalName(rng); for (let i = 0; i < 8 && seen.has(name); i++) name = rivalName(rng);
    if (seen.has(name)) continue; seen.add(name);
    rows.push({ name, position: place, mods: RESERVE_MODS, skill: clamp(0.28 + rng.range(0, 0.28) + (s.skill ?? 0.5) * 0.2, 0.12, 0.72), look: { ...rivalLook(rng, 1), gear: {} }, bird: `reserve-${K}-${t}-${rows.length}` });
  }
  return rows;
}

/** One way of saying "two rows of bench birds", whatever name the caller used: fieldOf gives both `bench` and `reserves`. */
const rowsOf = (r) => (Array.isArray(r) && (r.length === 0 || Array.isArray(r[0])) ? r : null);
/** A look for a bench bird that arrived without one, so a model is never built from nothing. Same bird, same look, every time. */
const lookFor = (s, K, who) => ({ ...rivalLook(makeRng(`${s.seed ?? 'PARTY'}/${s.id ?? K}/look/${who}`), 1), gear: {} });

/** The bench of both sides. rows: what sportLeague.fieldOf(...).bench gave (or its `reserves` alias, or the league the game itself carries),
 *  or nothing for a game with no league behind it. Call it after the sport's own setup, with b.position and b.energy already set.
 *  A league never gets invented birds; a game with no league only gets a bench when both sides are playing their full number, so a party or board round keeps exactly its own cast. */
export function prepare(s, kind, rows) {
  const K = kindOf(kind); if (!s || !K || !Array.isArray(s.birds)) return s;
  if (s.reserves?.length === 2 && s.reservesKind === K) return s;
  const lg = s.league ?? s.game?.o?.league ?? null, table = rowsOf(rows) ?? rowsOf(lg?.bench) ?? rowsOf(lg?.reserves), given = !!(rowsOf(rows) || rowsOf(lg?.bench) || rowsOf(lg?.reserves) || lg?.clubs), full = SPORTS[K].slots.length;
  s.birds.forEach((b, i) => { b.who ??= b.id; b.starter = true; b.position = placeOf(s, K, b, i); b.energy = clamp(Number.isFinite(b.energy) ? b.energy : 1, 0.10, 1); if (!Number.isFinite(b.wind)) b.wind = 1; });
  s.people ??= s.birds.map((b) => ({ S: b.S, look: b.look }));
  s.reserves = [[], []]; s.reservesKind = K;
  for (const t of [0, 1]) {
    const mine = s.birds.filter((b) => sideOf(b) === t), L = Array.isArray(table?.[t]) ? table[t] : given || mine.length < full ? [] : quickRows(s, K, t);
    L.forEach((row, n) => {
      if (!row || typeof row !== 'object') return;
      const name = tidyName(row.name) || 'Reserve', id = row.bird ?? `reserve-${K}-${t}-${n}`, who = s.people.length, S = partyStats(buildTuning(row.mods ?? RESERVE_MODS)), look = row.look ?? lookFor(s, K, who);
      s.people.push({ S, look, ...(row.mods ? { mods: row.mods } : {}), name });
      s.reserves[t].push({ name, bird: id, position: benchPlace(K, row, n), who, energy: 1, wind: 1, skill: clamp(Number.isFinite(row.skill) ? row.skill : 0.4, 0.05, 0.99), starter: false, stat: null, look, mods: row.mods ?? RESERVE_MODS, S: undefined, fresh: true });
    });
  }
  return s;
}

/** Everybody on the bench who can cover this bird's exact place, warmest first. */
export function choices(s, t, b) {
  const L = s?.reserves?.[t]; if (!L || !b) return [];
  const place = b.position;
  return L.filter((r) => r && !r.out && !r.ejected && (!place || r.position === place))
    .sort((a, c) => energyOf(c) - energyOf(a) || (a.starter === c.starter ? 0 : a.starter ? -1 : 1));
}

/** Tired, or late and wanting a rested starter back: one row to bring on, or null. Never churns: a bird just off is not sent straight back on. */
export function autoPick(s, t, b, late = false) {
  const fresh = choices(s, t, b).filter((r) => energyOf(r) > energyOf(b) + 0.01); if (!fresh.length) return null;
  const tired = energyOf(b) < 0.55;
  if (tired && energyOf(fresh[0]) > energyOf(b) + 0.16) return fresh[0];
  if (late && tired) { const back = fresh.find((r) => r.starter && energyOf(r) >= 0.55); if (back) return back; }
  return null;
}

/** What a bird's sport worked out about its size and gait, so it comes back the same shape it went off with (basketball: build). */
const bagOf = (b) => { const q = {}; for (const k of ['ath', 'gait', 'build']) if (b?.[k] !== undefined) q[k] = b[k]; return q; };

/** Two birds change places. The controllers, side, seat and slot stay where they are; only who is who travels.
 *  Returns false for a bird that plays alone or is locked, is out or has been sent off, and for a place the reserve cannot cover.
 *  `reserve.fresh` is true exactly when the S handed over is still raw (its sport must shape it); it is set before the swap for a caller that read it first,
 *  and it is still the right answer for a caller that reads it afterwards. */
export function rotate(s, t, out, reserve) {
  const L = s?.reserves?.[t], i = L ? L.indexOf(reserve) : -1; if (i < 0 || !out) return false;
  if (out.solo || out.locked || out.out || out.ejected) return false;
  if (!out.position || reserve.position !== out.position) return false;
  if (out.owner >= 0) return false;      // somebody's own flamingo stays where they put it
  const p = s.people?.[reserve.who]; if (!p) return false;
  const stat = reserve.stat ?? zeroLike(out.stat), raw = reserve.S === undefined;
  L[i] = { name: out.name, bird: out.bird, position: out.position, who: out.who, energy: energyOf(out), wind: Number.isFinite(out.wind) ? out.wind : 1, skill: out.skill, starter: !!out.starter, stat: out.stat ?? null, look: s.people?.[out.who]?.look ?? out.look ?? null, mods: s.people?.[out.who]?.mods ?? null, S: out.S, fresh: false, ...bagOf(out) };
  Object.assign(out, { name: reserve.name, bird: reserve.bird, who: reserve.who, position: reserve.position, skill: reserve.skill, energy: energyOf(reserve), wind: Number.isFinite(reserve.wind) ? reserve.wind : 1, starter: !!reserve.starter, stat }, bagOf(reserve));
  out.S = reserve.S ?? cloneS(p.S); reserve.fresh = raw;
  if (!out.look && p.look) out.look = p.look;
  out.sprint = false; out.blown = false; out.latch = false; out.zip = 0;
  return true;
}
