// The Formula Flamingo championship: a calendar of grands prix, points for the drivers and points for the constructors, year after year. No screen here; the screens are in champMenu.js.
// A driver is a seat, not a bird: 't/k', the constructor and its first or second car. Players take over a seat and keep it, also in a race they miss.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { fileName } from '../game/courtFiles.js';
import { TEAMS, seatOf } from './crews.js';
import { GRAND_CARS, GRAND_MEN, grandForm } from './form.js';
import { GRAND_POINTS } from './points.js';
import * as Q from './factory.js';
import { GRAND, GRAND_ORDER } from './venues.js';

/** [how many races, note] */
export const YEARS = { 5: ['Five races', 'A short year, picked from the calendar'], 10: ['Ten races', 'Every sort of track'], 24: ['The whole calendar', 'All 24 of them'] };
/** [cars, note] */
export const GRIDS = { 11: ['All eleven constructors', '22 cars. Needs a fast computer'], 8: ['Eight constructors', '16 cars'], 6: ['Six constructors', '12 cars. The easiest on the computer'] };
export const FARS = { laps5: ['A few laps', 'A sprint'], s10: ['10 percent', 'With pit stops'], s25: ['25 percent', 'Strategy and tire wear'], s50: ['50 percent', 'A long afternoon'], s100: ['The full distance', 'Exactly as far as the real race'] };
export const SKIES = { any: ['As it comes', 'Mostly dry, now and then rain'], dry: ['Always dry', ''] };
export const STARTS = { quali: ['You drive for your place', 'One flying lap before each race'], middle: ['The middle of the field', ''], back: ['The back of the field', ''] };
const ids = (S) => S.grid.flatMap((t) => [`${t}/0`, `${t}/1`]), split = (id) => id.split('/').map((x) => parseInt(x, 10)), zero = () => ({ pts: 0, at: [], out: 0 });
export const nameOf = (S, id) => S.hq?.gone?.[id] ?? S.names[id] ?? seatOf(split(id)).name, teamOf = (t) => ({ name: TEAMS[t][0], color: TEAMS[t][1] }), isMe = (S, id) => S.seats.includes(id);

/** The races of a year: the first and the last are always there, the rest are spread over the calendar. */
function calendar(seed, year, n) { if (n >= GRAND_ORDER.length) return [...GRAND_ORDER]; const r = makeRng(`${seed}/${year}/calendar`), L = [...GRAND_ORDER]; while (L.length > n) L.splice(r.int(1, L.length - 2), 1); return L; }
/** How good everybody is this year. The first year is the real one: cars and drivers as they are. After that every constructor builds a new car each winter, half of it what the last one was and half a surprise, and a good one is good for both its drivers. */
function form(S) { const r = makeRng(`${S.seed}/${S.year}/form`), bell = () => (r.next() + r.next() + r.next()) / 1.5 - 1, first = S.year === 1; S.car = Object.fromEntries(TEAMS.map((_, t) => [t, first ? carWorth(t) + bell() * 0.02 : (S.car[t] ?? 0) * 0.5 + bell() * 0.1])); S.wit = Object.fromEntries(TEAMS.flatMap((_, t) => [0, 1].map((k) => { const id = `${t}/${k}`; return [id, S.hq?.mate?.[id] !== undefined && Number.isFinite(S.wit?.[id]) ? S.wit[id] : manWorth(t, k) + bell() * 0.02]; }))); }
/** In points of skill, with the ordinary one at 0. */
const mid = (L) => L.reduce((a, b) => a + b, 0) / L.length, part = (t, k) => { const F = grandForm(t, k); return [F.car.pace * 0.1, F.man.pace * 0.055]; }, CAR0 = mid(GRAND_CARS.map((_, t) => part(t, 0)[0])), MAN0 = mid(GRAND_MEN.flatMap((_, t) => [0, 1].map((k) => part(t, k)[1]))), carWorth = (t) => part(t, 0)[0] - CAR0, manWorth = (t, k) => part(t, k)[1] - MAN0;
/** Nobody knows last year's table in the first year: the better cars were in front. */
const firstOrder = (S) => [...S.grid].sort((a, b) => S.car[b] - S.car[a] || a - b), places0 = (S) => builders(S).map((b) => b.team);
function yearOn(S) { S.rounds = calendar(S.seed, S.year, S.games); S.at = 0; S.log = []; S.drivers = Object.fromEntries(ids(S).map((id) => [id, zero()])); form(S); }

/** o: { seed, games, grid, far, sky, start, level, teams: the constructor of each player or null }, names: the players. */
export function newChamp(o, names) {
  const S = { v: 1, sport: 'grand', seed: o.seed, year: 1, games: o.games, size: o.grid, far: o.far, sky: o.sky, start: o.start, level: o.level, fast: o.fast ?? 'party', seats: [], names: {}, past: [] };
  const want = names.map((_, i) => o.teams?.[i] ?? null), r = makeRng(`${o.seed}/grid`), deck = TEAMS.map((_, i) => i); for (let i = deck.length - 1; i > 0; i--) { const j = r.int(0, i); [deck[i], deck[j]] = [deck[j], deck[i]]; }
  S.grid = [...new Set([...want.filter((t) => t !== null), ...deck])].slice(0, Math.max(o.grid, new Set(want.filter((t) => t !== null)).size)).sort((a, b) => a - b); yearOn(S); seat(S, names, want); Q.openAll(S, firstOrder(S)); return S;
}
/** Players find their seats. Somebody new gets the constructor they want if it has a car left, then one without players, then any. */
export function seat(S, names, want = []) {
  names.forEach((name, i) => {
    if (!S.seats[i]) { const open = (t) => [1, 0].map((k) => `${t}/${k}`).find((id) => !S.seats.includes(id)), alone = S.grid.filter((t) => ![0, 1].some((k) => S.seats.includes(`${t}/${k}`))), t = want[i]; const id = (S.grid.includes(t) && open(t)) || (alone.length && open(alone[makeRng(`${S.seed}/seat/${i}`).int(0, alone.length - 1)])) || S.grid.map(open).find(Boolean); if (!id) return; S.seats[i] = id; }
    S.names[S.seats[i]] = String(name).slice(0, 48);
  });
}
/** A better result somewhere beats many small ones when the points are the same: first the wins are counted, then the second places, and so on. */
const back = (a, b) => { const A = Math.max(a.length, b.length); for (let i = 0; i < A; i++) { const d = (b[i] ?? 0) - (a[i] ?? 0); if (d) return d; } return 0; }, tally = (at) => { const c = []; for (const p of at) if (p) c[p - 1] = (c[p - 1] ?? 0) + 1; return Array.from(c, (x) => x ?? 0); };
export function drivers(S) { return [...ids(S), ...Object.keys(S.hq?.gone ?? {})].map((id) => { const d = S.drivers[id], c = tally(d.at); return { id, name: nameOf(S, id), team: split(id)[0], pts: d.pts, wins: c[0] ?? 0, pods: (c[0] ?? 0) + (c[1] ?? 0) + (c[2] ?? 0), out: d.out, c, me: isMe(S, id) }; }).sort((a, b) => b.pts - a.pts || back(a.c, b.c) || (a.id < b.id ? -1 : 1)); }
/** The constructors: both cars together. */
export function builders(S) { return S.grid.map((t) => { const D = [`${t}/0`, `${t}/1`], past = Object.keys(S.hq?.gone ?? {}).filter((id) => split(id)[0] === t), all = [...D, ...past], cut = S.hq?.cut?.[t] ?? 0, at = all.flatMap((id) => S.drivers[id].at), c = tally(at); return { team: t, cut, pts: Math.max(0, all.reduce((n, id) => n + S.drivers[id].pts, 0) - cut), wins: c[0] ?? 0, pods: (c[0] ?? 0) + (c[1] ?? 0) + (c[2] ?? 0), who: D.map((id) => nameOf(S, id)), c, me: D.some((id) => isMe(S, id)) }; }).sort((a, b) => b.pts - a.pts || back(a.c, b.c) || a.team - b.team); }
export const over = (S) => S.at >= S.rounds.length, venue = (S, i = S.at) => GRAND[S.rounds[i]], left = (S) => S.rounds.length - S.at;
export const skyOf = (S) => { if (S.sky === 'dry') return 'dry'; const v = makeRng(`${S.seed}/${S.year}/${S.at}/sky`).next(); return v < 0.76 ? 'dry' : v < 0.9 ? 'damp' : 'rain'; };
/** Can this one no longer be caught? Only the leader is worth asking about. */
export const safe = (table, S, both = false) => table.length > 1 && table[0].pts - table[1].pts > left(S) * (both ? 43 : 25);

/** The cars of the next race. here: which players are there (indexes into S.seats). Gives the seat of every car, players first, in their order. */
export const lineOf = (S, here) => { const mine = here.map((i) => S.seats[i]); return [...mine, ...ids(S).filter((id) => !mine.includes(id))]; };
export const skillOf = (S, id, base) => clamp(base + S.car[split(id)[0]] + S.wit[id], 0.04, 1);
/** What race.js needs to know about the cars: upgrades, parts that will break, grid places lost. */
export const readied = (S, L) => ({ dev: L.map((id) => Q.devOf(S, id)), halt: L.map((id) => Q.haltOf(S, id)), drop: L.map((id) => S.hq.drop[id] ?? 0) });
/** For race.js: who sits in which car, under which name. */
export const crewed = (S, L) => L.map((id) => [...split(id), ...(S.names[id] ? [S.names[id]] : []), ...(S.hq.mate[id] !== undefined && S.names[id] ? [Q.FREE[S.hq.mate[id]][1]] : [])]);

/** Writes a race down. places: [[seat, out?]] from first to last. */
export function book(S, places, hurt = null) {
  if (over(S)) return null; const was = [drivers(S)[0], builders(S)[0]], R = { v: S.rounds[S.at], top: places.slice(0, 3).map(([id]) => id), mine: {} };
  places.forEach(([id, out], i) => { const d = S.drivers[id]; if (!d) return; const p = out ? 0 : GRAND_POINTS[i] ?? 0; d.pts += p; d.at.push(out ? 0 : i + 1); if (out) d.out++; if (isMe(S, id)) R.mine[id] = [out ? 0 : i + 1, p]; });
  const T = new Map(); places.forEach(([id, out], i) => { const t = split(id)[0]; T.set(t, (T.get(t) ?? 0) + (out ? 0 : GRAND_POINTS[i] ?? 0)); }); R.team = [...T].sort((a, b) => b[1] - a[1])[0]; S.log.push(R); S.at++; Q.turn(S, places0(S), hurt, (id) => nameOf(S, id)); R.lead = [drivers(S)[0].id, builders(S)[0].team]; R.fresh = [S.at > 1 && was[0].id !== R.lead[0], S.at > 1 && was[1].team !== R.lead[1]];
  if (over(S)) S.past.push({ year: S.year, champ: R.lead[0], name: nameOf(S, R.lead[0]), by: split(R.lead[0])[0], team: R.lead[1], pts: [drivers(S)[0].pts, builders(S)[0].pts], me: S.seats.map((id) => [nameOf(S, id), 1 + drivers(S).findIndex((d) => d.id === id)]) }); return R;
}
/** From a race that was driven. L: the seats in the order of the cars. */
export const booked = (S, sim, L) => book(S, sim.order.map((i) => [L[i], !!(sim.birds[i].dnf && !sim.birds[i].fin)]), Object.fromEntries(sim.birds.map((b, i) => [L[i], Math.round(((b.dent ?? []).reduce((n, v) => n + v, 0) * 2.5 + (b.noses ?? 0) * 0.8) * 10) / 10])));
/** Somebody the players know takes a seat for the year: never next to a player, and only one. q: { id, name }. */
export function invite(S, q) { if (S.guest || !q) return false; const free = ids(S).filter((id) => !isMe(S, id) && !S.seats.some((m) => split(m)[0] === split(id)[0])); if (!free.length) return false; const seat = free[makeRng(`${S.seed}/${S.year}/guest`).int(0, free.length - 1)]; S.guest = { seat, bond: q.id }; S.names[seat] = q.name; return true; }
/** A race nobody at this computer drives: the better car and driver usually win, and now and then somebody stops. */
export function workOut(S, base = 0.6) { const r = makeRng(`${S.seed}/${S.year}/${S.at}/paper`), L = ids(S).map((id) => ({ id, out: r.chance(0.06 * (1 - 0.45 * grandForm(split(id)[0], 0).car.sure)) || !!Q.haltOf(S, id), n: skillOf(S, id, isMe(S, id) ? base + 0.04 : base) + Q.worth(S, split(id)[0]) - (S.hq.drop[id] ?? 0) * 0.004 + (r.next() + r.next() - 1) * 0.16 })); return book(S, L.sort((a, b) => a.out - b.out || b.n - a.n).map((q) => [q.id, q.out])); }
/** The winter. moves: { seat index: constructor } for players who sign somewhere else. */
export function newYear(S, moves = {}) {
  const table = places0(S); for (const [i, t] of Object.entries(moves)) { const old = S.seats[i]; if (!old || split(old)[0] === t || !S.grid.includes(t)) continue; const id = [`${t}/1`, `${t}/0`].find((q) => !S.seats.includes(q)); if (!id) continue; S.names[id] = S.names[old]; delete S.names[old]; delete S.hq.mate[id]; S.seats[i] = id; }
  if (S.guest && isMe(S, S.guest.seat)) S.guest = null; S.year++; yearOn(S); Q.newBooks(S, table);
}
export const tellOf = (S) => { const D = drivers(S), i = Math.max(0, D.findIndex((d) => d.id === S.seats[0])), t = TEAMS[split(S.seats[0])[0]][0]; return { id: fileName('grand', t, S.seed), title: `${nameOf(S, S.seats[0])}, ${t}`, sub: `Year ${S.year}, ${over(S) ? 'finished' : `race ${S.at + 1} of ${S.rounds.length}`}, ${i + 1}${['st', 'nd', 'rd'][i] ?? 'th'} with ${D[i].pts} points` }; };
/** Makes sense of what was read back from a file, or null. */
export function revive(raw) {
  if (!raw || raw.sport !== 'grand' || raw.v !== 1 || !Array.isArray(raw.rounds) || !raw.rounds.length || !raw.rounds.every((v) => Object.hasOwn(GRAND, v)) || !Array.isArray(raw.grid) || !raw.grid.length || !raw.grid.every((t) => Number.isInteger(t) && TEAMS[t]) || !Array.isArray(raw.seats) || !raw.seats.length || !raw.drivers || !raw.car || !raw.wit) return null;
  const S = { names: {}, log: [], past: [], ...raw }; if (!Number.isInteger(S.at) || S.at < 0 || S.at > S.rounds.length || !ids(S).every((id) => Number.isFinite(S.drivers[id]?.pts) && Array.isArray(S.drivers[id].at) && Number.isFinite(S.wit[id])) || !S.grid.every((t) => Number.isFinite(S.car[t])) || !S.seats.every((id) => ids(S).includes(id))) return null;
  if (S.guest && (!ids(S).includes(S.guest.seat) || isMe(S, S.guest.seat))) S.guest = null; if (S.fast !== 'party' && !Number.isInteger(S.fast)) S.fast = 'party'; if (!FARS[S.far]) S.far = 'laps5'; if (!SKIES[S.sky]) S.sky = 'any'; if (!STARTS[S.start]) S.start = 'middle'; if (!YEARS[S.games]) S.games = 10; if (!Q.sane(S)) { S.hq = null; for (const id of Object.keys(S.drivers)) if (id.includes('#')) delete S.drivers[id]; Q.openAll(S, firstOrder(S)); } return S;
}
