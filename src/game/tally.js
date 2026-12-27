// A flamingo's whole career in numbers: everything it ever did in races, minigames and hangouts. One flat list of numbers per player, kept in the save. No screen here; statsPage.js shows it.
//   p.tally: { key: number }. Keys that start with 'hi.' are records and only go up; 'g.<game>.<what>' belong to one minigame; all others are sums.
import { overPar } from '../party/golf.js';
import { holeAt } from '../party/golfCourse.js';

const LIMIT = 700, KEY = /^[a-zA-Z][\w.]{0,40}$/;
export const newTally = () => ({});
/** Accepts anything, keeps what is a number under a proper name. */
export function cleanTally(raw) { const t = newTally(); if (raw && typeof raw === 'object' && !Array.isArray(raw)) for (const [k, v] of Object.entries(raw).slice(0, LIMIT)) if (KEY.test(k) && Number.isFinite(v)) t[k] = v; return t; }
export const add = (t, k, v = 1) => { if (Number.isFinite(v) && v) t[k] = (t[k] ?? 0) + v; };
export const top = (t, k, v) => { if (Number.isFinite(v) && v > (t[`hi.${k}`] ?? 0)) t[`hi.${k}`] = v; };
/** Puts what a recorder has gathered into a player's tally. Records are compared, everything else is added up. Fractions are kept short, so a save never grows. */
export function merge(t, more) { for (const [k, v] of Object.entries(more)) { if (!Number.isFinite(v)) continue; const n = k.startsWith('hi.') ? Math.max(t[k] ?? 0, v) : (t[k] ?? 0) + v; if (n) t[k] = Math.round(n * 100) / 100; } return t; }

const ONCE = { hop: 'hops', driftStart: 'drifts', nitro: 'nitros', wall: 'walls', bump: 'bumps', reset: 'resets', geyser: 'geysers', ring: 'rings', snowed: 'snowballed', dodged: 'dodged', soar: 'giants', step: 'steps', draft: 'drafts', portal: 'portals', lap: 'laps', shift: 'shifts', bombed: 'bombed', eliminated: 'knockedOut' };
const BOOST = { 'Boost pad': 'pads', Slingshot: 'slings', Launch: 'launches' }, FAST = 100 / 2.237;
/** Watches the players of one race at this screen. of: Map from seat to what has been gathered and not yet put away. */
export class RaceBook {
  constructor(sim) { this.sim = sim; this.of = new Map(); this.run = new Map(); }
  page(h) { if (!this.of.has(h)) this.of.set(h, {}); return this.of.get(h); }
  /** After the steps of one frame. evs: what happened, by racer. dt: seconds of race that went by. */
  frame(evs, dt) { if (this.broken) return; try { this.count(evs, dt); } catch (e) { this.broken = true; console.error(e); } }   // counting may trip, but never stops a race
  count(evs, dt) {
    const s = this.sim; if (s.phase === 'countdown') return; for (const r of s.racers) {
      if (!(r.human >= 0 && r.human < 4)) continue; const L = evs[r.id] ?? evs[s.racers.indexOf(r)] ?? [], R = this.run.get(r.id) ?? { passes: r.overtakes, drift: r.stats.driftDist, air: 0, long: 0, last: false, done: false, walls: 0 }; this.run.set(r.id, R); if (R.done) continue; const t = this.page(r.human), n = s.racers.length;
      for (const e of L) { if (ONCE[e.type]) add(t, ONCE[e.type]); if (e.type === 'wall') R.walls++; if (e.type === 'boost') { add(t, 'boosts'); add(t, BOOST[e.name] ?? (e.tier ? 'bursts' : null) ?? 'otherBoosts'); if (e.tier === 3) add(t, 'bigBursts'); } if (e.type === 'land' && !e.big) { add(t, 'jumps'); if (e.grade === 'clean') add(t, 'clean'); if (e.grade === 'stumble') add(t, 'stumbles'); } else if (e.type === 'land') add(t, 'jumps'); }
      if (!r.out && !(r.warp > 0)) {
        const v = r.speed ?? 0, drifting = r.drift?.mode === 'drift'; add(t, 'raceT', dt); add(t, 'raceD', v * dt); top(t, 'speed', v); if (n > 1) { if (r.rank === 1) add(t, 'leadT', dt); if (r.rank === n) { add(t, 'lastT', dt); if (s.time > 8) R.last = true; } }
        if (v > FAST) add(t, 'fastT', dt); if (r.boosting) add(t, 'boostT', dt); if (r.draft?.active) add(t, 'draftT', dt); if (!r.grounded && r.airTime > 0.15) { add(t, 'airT', dt); R.air += dt; } else { top(t, 'air', R.air); R.air = 0; }
        const d = Math.max(0, r.stats.driftDist - R.drift); R.drift = r.stats.driftDist; add(t, 'driftD', d); if (drifting) { add(t, 'driftT', dt); R.long += d; } else { top(t, 'drift', R.long); R.long = 0; }
      }
      if (r.overtakes > R.passes) add(t, 'passes', r.overtakes - R.passes); R.passes = r.overtakes;
      if (r.finished || r.out || s.phase === 'done') { R.done = true; this.home(r, R, t); }
    }
    if (s.phase === 'done') this.close();
  }
  home(r, R, t) { top(t, 'air', R.air); top(t, 'drift', R.long); if (r.out) this.late = true; if (r.finished && R.walls === 0 && this.sim.mode !== 'drift') add(t, 'spotless'); }
  squawk(r) { if (r.human >= 0 && r.human < 4) add(this.page(r.human), 'squawks'); }
  /** The race is over and everybody's place is known. */
  close() {
    if (this.closed) return; this.closed = true; const s = this.sim, n = s.racers.length, order = s.ranked, two = order[1];
    for (const r of s.racers) { if (!(r.human >= 0 && r.human < 4) || r.left) continue; const t = this.page(r.human), won = s.mode === 'drift' ? !!s.won : r.rank === 1; add(t, 'races'); add(t, `m.${s.mode}`); if (n > 1 || s.mode === 'drift') { if (won) { add(t, 'wins'); add(t, `w.${s.mode}`); if (this.run.get(r.id)?.last && n > 2) add(t, 'comebacks'); if (two && s.mode !== 'drift' && s.mode !== 'elimination') { const gap = (two.finishTime || 0) - (r.finishTime || 0); if (gap > 0) { top(t, 'margin', gap); if (gap < 0.25) add(t, 'photos'); } } } else if (n > 2 && r.rank === n) add(t, 'lasts'); if (n > 3 && r.rank <= 3) add(t, 'podiums'); if (s.mode !== 'drift') add(t, 'places', r.rank); } }
  }
  /** What has been gathered since the last time, as [seat, numbers]. */
  take() { const out = [...this.of]; this.of = new Map(); return out; }
}

const sum = (L, f) => L.reduce((n, b) => n + (f(b) || 0), 0), pick = (keys) => (B) => Object.fromEntries(keys.map(([k, f]) => [k, sum(B, typeof f === 'string' ? (b) => b[f] : f)]));
/** What each game counts besides games, wins, time and best score: given the birds of your side, or only yourself. solo: only yourself. */
const COUNTS = {
  hoops: { of: pick(['pts', 'reb', 'ast', 'stl', 'blocks', 'tov', 'fouls', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta'].map((k) => [k, k])), hi: ['pts'] },
  flootball: { of: pick(['cmp', 'att', 'pass', 'pint', 'car', 'rush', 'rec', 'tds', 'tkl', 'sacks', 'ints', 'fg', 'fga'].map((k) => [k, (b) => b.stat?.[k]])), hi: ['pass', 'rush', 'tds'] },
  baseball: { of: pick([['h', (b) => b.stat?.h ?? b.hits], ['hr', (b) => b.stat?.hr ?? b.homers], ['r', (b) => b.stat?.r ?? b.runs], ...['ab', 'rbi', 'bb', 'so', 'sb', 'k'].map((k) => [k, (b) => b.stat?.[k]])]), hi: ['hr'] },
  soccer: { of: pick(['gl', 'as', 'sh', 'ps', 'tk', 'ic', 'sv'].map((k) => [k, (b) => b.stat?.[k]])), hi: ['gl'] },
  tennis: { solo: true, of: pick(['ace', 'win', 'hot', 'save'].map((k) => [k, (b) => b.stat?.[k]])), hi: ['win'] },
  golf: { solo: true, of: ([b], s) => { const o = { holes: b.card.length, strokes: sum(b.card, (v) => v), aces: 0, eagles: 0, birdies: 0, pars: 0 }; b.card.forEach((v, i) => { const d = v - holeAt(s.round.from + i).par; if (v === 1) o.aces++; else if (d <= -2) o.eagles++; else if (d === -1) o.birdies++; else if (!d) o.pars++; }); return o; } },
  ops: { solo: true, of: pick([['kills', 'kills'], ['deaths', 'deaths']]), hi: ['kills'] }, royale: { solo: true, of: pick([['kills', 'kills'], ['deaths', (b) => (b.out ? 1 : 0)]]), hi: ['kills'] },
  quiz: { solo: true, of: pick([['right', 'gotQ'], ['wrong', 'missQ']]) }, kingdom: { solo: true, of: pick([['right', 'gotQ'], ['wrong', 'missQ'], ['pins', (b) => sum(Object.values(b.pins ?? {}), (v) => (v ? 1 : 0))]]) }, fowl: { solo: true, of: pick([['right', 'knew'], ['ghost', 'deaths'], ['solved', (b) => (b.solved ? 1 : 0)]]) },
  flockcar: { solo: true, of: pick([['laps', (b) => Math.max(0, b.lap ?? 0)], ['stops', 'stops'], ['pens', 'pen']]) }, formula: { solo: true, of: pick([['laps', (b) => Math.max(0, b.lap ?? 0)], ['stops', 'stops'], ['pens', 'pen']]) },
};
export const COUNTED = Object.keys(COUNTS);
/** One finished minigame, for the bird at one seat. */
export function gameLine(sim, b) {
  const t = {}, id = sim.id ?? sim.game.id, g = `g.${id}.`, C = COUNTS[id], alone = sim.birds.length < 2, team = b.team >= 0 && sim.game.teams, all = [...sim.birds, ...(sim.squad ?? []).flat()]; add(t, 'games'); add(t, `${g}n`); add(t, `${g}t`, sim.time); if (!alone && b.rank === 1 && sim.birds.some((o) => o.rank > 1)) { add(t, 'gameWins'); add(t, `${g}w`); } if (b.score > 0 && !team) top(t, `${g}score`, b.score);
  if (C) { const L = C.solo ? [b] : all.filter((o) => o.team === b.team), o = C.of(L, sim); for (const [k, v] of Object.entries(o)) { add(t, g + k, v); if (C.hi?.includes(k)) top(t, g + k, v); } } if (id === 'golf' && b.card?.length === 18) { const v = 72 - overPar(sim, b); if (v > 0) top(t, `${g}round`, v); } return t;
}
/** Watches a minigame or a hangout: how long, how far, how fast; and at the end what your side did. */
export class GameBook {
  constructor(ses) { this.ses = ses; this.of = new Map(); this.was = new Map(); this.hang = ses.id === 'hang'; this.shut = false; }
  page(h) { if (!this.of.has(h)) this.of.set(h, {}); return this.of.get(h); }
  frame(dt) { if (this.broken) return; try { this.count(dt); } catch (e) { this.broken = true; console.error(e); } }
  count(dt) {
    const s = this.ses.sim; if (s.phase !== 'play' && s.phase !== 'done') return; for (const b of this.ses.humans) {
      if (!(b.human >= 0 && b.human < 4)) continue; const t = this.page(b.human); if (s.phase === 'play') { add(t, this.hang ? 'hangT' : 'gameT', dt); const p = this.was.get(b.id), d = p ? Math.hypot(b.x - p[0], b.z - p[1]) : 0; if (d < 12 && !this.ses.motor) { add(t, this.hang && b.race ? 'streetD' : 'footD', d); if (this.hang && b.race) { add(t, 'streetT', dt); top(t, 'street', b.speed); } } else if (d < 12) { add(t, 'carD', d); add(t, 'carT', dt); top(t, 'car', b.speed); } this.was.set(b.id, [b.x, b.z]); }
    }
    if (s.phase === 'done' && !this.shut && !this.hang) { this.shut = true; for (const b of this.ses.humans) if (b.human >= 0 && b.human < 4) merge(this.page(b.human), gameLine(s, b)); }
  }
  /** Things that happen in the hangouts. */
  note(m) {
    const b = this.ses.sim.birds[m.id]; if (!b || !(b.human >= 0 && b.human < 4)) return; const t = this.page(b.human);
    if (m.type === 'landed') { add(t, 'fish'); add(t, 'fishKg', m.kg); top(t, 'fish', m.kg); } else if (m.type === 'shrimp') add(t, 'shrimp'); else if (m.type === 'feather') add(t, 'feathers'); else if (m.type === 'job') add(t, 'jobs'); else if (m.type === 'fun') add(t, 'rides'); else if (m.type === 'talked') add(t, 'talks'); else if (m.type === 'basket') top(t, 'hoop', m.n); else if (m.type === 'fine') add(t, m.why === 'nab' ? 'busted' : 'plucked');
  }
  take() { const out = [...this.of]; this.of = new Map(); return out; }
}
