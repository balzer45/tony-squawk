// The team side of a match: who controls which bird, badges and hot spots, tired legs, the bench, timeouts, plays, screens and what the coach asks for. No rendering.
import { makeRng } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { buildTuning } from '../sim/tuning.js';
import { partyStats } from './stats.js';
import { FLOOR, note } from './hoops.js';
import { placeOf, shapeBird } from './hoopsBody.js';
import { rating } from './hoopsTeams.js';
import { ceiling, energyOf, legs as energyLegs, playerLabel, touch } from './sportRotation.js';
import { after, facing } from './hoopsScreen.js';
import { BOOK, TIERED } from './hoopsBadges.js';
import { badgesOf, courtCard, giftFrom, levelsFrom, skillsOf } from './hoopsCards.js';
import { rivalLook, rivalName } from '../game/rivals.js';
import { settle } from './hoopsMoves.js';
import { dial, tireOf } from './hoopsSliders.js';
import { cleanTend, tendFrom } from './hoopsTend.js';
import { liveBoard } from './hoopsBoard.js';
import { flowStep } from './hoopsMotion.js';
import { DEFENCE, pickDefence, setsFor, swapAll, zoneStep } from './hoopsZone.js';
import { CARD, callSet, go, inSet, matchUp, setStep } from './hoopsPlays.js';

const { ARC } = FLOOR, hyp = Math.hypot, mates = (s, b) => s.birds.filter((q) => q.team === b.team && q !== b), foes = (s, b) => s.birds.filter((q) => q.team !== b.team);
export const OUTS = 6, REST = 3;

// ---------- badges, spots and legs
/** What each badge does, out of the book in hoopsBadges.js: { id: [name, edges] }. The numbers multiply the matching edge below. */
export const BADGES = Object.fromEntries(Object.entries(BOOK).map(([id, q]) => [id, [q[0], q[2]]]));
export { badgesOf };
/** Takeovers come in five kinds, and each has a meter of its own that good plays fill and bad ones drain. */
export const TAKES = { shoot: ['Shooting', { cover: 0.65, deep: 1.2 }], finish: ['Finishing', { dunk: 1.4, soft: 1.25 }], play: ['Playmaking', { break: 1.5, hold: 1.6, tire: 0.4, dime: 1.15 }], guard: ['Defence', { steal: 1.4, block: 1.45, contest: 1.2, cut: 1.15 }], board: ['Rebounding', { board: 1.35, push: 1.3 }] };
export const TIERS = ['Frozen', 'Cold', 'Neutral', 'Warm', 'Hot', 'Takeover'], tierOf = (b) => (b.fire > 0 ? 5 : b.heat < -0.55 ? 0 : b.heat < -0.15 ? 1 : b.heat < 0.3 ? 2 : b.heat < 0.65 ? 3 : 4);
/** How much one badge of this bird changes one thing. */
const part = (b, id, what) => { const v = BADGES[id][1][what]; return v ? 1 + (v - 1) * (b.tiers ? TIERED[b.tiers[id]] ?? 1 : 1) : 1; };
/** How much better than plain a bird is at one thing, from badges, takeover, and how well the ball is looked after. */
export function edge(s, b, what) { let k = 1; for (const id of b.badges ?? []) k *= part(b, id, what); k = clamp(k, 0.4, 2.2); if (b.gift) k *= b.gift[what] ?? 1; if (b.fire > 0) { const one = TAKES[b.take]?.[1][what] ?? 1, two = TAKES[b.card?.style?.two]?.[1][what]; k *= two !== undefined || (b.card?.style?.two && one !== 1) ? 1 + 0.75 * (one - 1) + 0.75 * ((two ?? 1) - 1) : one; } if (what === 'hold') k *= b.keep ?? 1; return s.dials ? k * dial(s, b, what) : k; }
/** What keeps a shooter calm with somebody close: the shooter's own badges, more of them at the hoop, and against a bigger bird. */
export function calm(s, b, near) { let k = edge(s, b, 'cover') * (near ? edge(s, b, 'contact') : 1); if (!near && BIGGER.some((id) => b.badges?.includes(id))) { const f = s.nearest(b, foes(s, b).filter((q) => q.stun <= 0)); if (f && f.d < 4.4 && f.o.S.reach > b.S.reach * 1.03) k *= edge(s, b, 'tall'); } return k; }
const BIGGER = Object.keys(BADGES).filter((id) => BADGES[id][1].tall);
/** A badge has just paid off: whoever watches is told, a career counts it, and a small sign shows it on the screen. what: the edges that were at work. Only the strongest badge gets the sign. */
export function shine(s, b, what) { if (!b?.badges?.length || (b.human < 0 && !b.card?.grade)) return; let best = null, top = 0; for (const id of b.badges) { const k = Math.max(...what.map((w) => Math.abs(part(b, id, w) - 1))); if (!(k > 0)) continue; (b.used ??= {})[id] = (b.used[id] ?? 0) + 1; if (k > top) { top = k; best = id; } } if (best) b.shone = { id: best, t: s.time }; }
/** Seven places to shoot from: at the rim, left, middle and right inside the arc, and the same beyond it. */
export function zoneOf(b, h) { const f = (h.x - b.x) * h.dx, r = (b.z - h.z) * h.dx, d = hyp(f, r); return d < 4 ? 0 : (d > ARC ? 4 : 1) + (Math.abs(r) < d * 0.5 ? 1 : r > 0 ? 2 : 0); }
export const ZONES = ['at the rim', 'left, inside', 'middle, inside', 'right, inside', 'left, deep', 'middle, deep', 'right, deep'];
/** Every bird likes some places and hates others. 1 hot, -1 cold. */
export function spotsOf(rng, type) { const Z = Array(7).fill(0); for (let i = 0; i < 3; i++) Z[rng.int(type === 'Sharpshooter' ? 2 : 0, 6)] = 1; for (let i = 0; i < 2; i++) { const k = rng.int(0, 6); if (!Z[k]) Z[k] = -1; } return Z; }
/** Set feet shoot better than running ones, and a ball that has just arrived better than one that was bounced for a while. Shots made for the move do not mind. */
const ONRUN = ['floater', 'layup', 'scoop', 'reverse', 'euro', 'through', 'hook', 'fade', 'postfade'];
const caught = (s) => s.ball.from >= 0 && s.time - s.ball.fromAt < 0.9, KINDS = { float: ['floater'], post: ['hook', 'fade', 'postfade'], fancy: ['scoop', 'reverse', 'euro', 'through'] };
/** Everything about a shot that a badge may care about, as a list of edges. Badges for one place or one moment only count there. */
export function asks(s, b, kind, h, z = zoneOf(b, h)) { const L = [z > 3 ? 'deep' : z ? 'mid' : 'rim']; if (kind === 'jumper') { if (!caught(s)) L.push('dribble'); else if (b.speed < 3) L.push('catch'); } if (z > 3 && Math.abs(h.x - b.x) < 5) L.push('corner'); for (const k in KINDS) if (KINDS[k].includes(kind)) L.push(k); if (['floater', 'hook', 'scoop', 'reverse', 'euro', 'through'].includes(kind)) L.push('soft'); if (s.period >= s.deal.periods && s.clock < 40) L.push('clutch'); return L; }
/** Somebody on this side who makes the others better. */
const lifted = (s, b) => { let k = 1; for (const m of s.birds) if (m.team === b.team) k = Math.max(k, edge(s, m, 'lift')); return k; };
const feet = (s, b, kind) => (ONRUN.includes(kind) ? 1 : (1.04 - 0.3 * clamp((b.speed - 2.5) / 8, 0, 1)) * (s.ball.from >= 0 && s.time - s.ball.fromAt < 0.9 ? 1.08 : 1));
/** Without the meter on the screen (PartySession.js sets s.bare, at one computer only) there is nothing to read but the bird, and a little more room. */
export const BARE = 1.15;
/** How wide the perfect moment is, on top of the kind of shot: the spot, tired legs, a good pass, a close finish. */
export function wide(s, b, kind, h) {
  const z = zoneOf(b, h), pass = s.ball.from >= 0 && s.time - s.ball.fromAt < 1.4 ? s.birds[s.ball.from] : null, of = (L) => L.reduce((n, k) => n * edge(s, b, k), 1), A = asks(s, b, kind, h, z), more = A.slice(1);
  return (s.bare && b.human >= 0 ? BARE : 1) * clamp(feet(s, b, kind) * (1 + 0.18 * (b.spots?.[z] ?? 0)) * touchOf(b) * (pass ? edge(s, pass, 'dime') : 1) * (z > 3 ? (b.human < 0 ? 1.52 : 1.32) : z ? 0.74 : 0.88) * edge(s, b, A[0]) * of(more) * lifted(s, b) * (b.heat < -0.55 ? 0.9 : 1), 0.5, 1.7);
}
/** Legs. A whole match of running takes a starter down to about half; the bench and the breaks bring it back. On the bench the breath comes back too.
 *  PartySim fills the tank from the breath a bird had when its feet moved, so the step that then costs it breath leaves the tank a hair above the new ceiling: it is capped here, in the same step. A running bird spends its own and is never touched. */
export function tire(s, dt) { const all = s.deal.secs * s.deal.periods * (s.deal.to ? 2.2 : 1); /* first to a number: nobody can come off, so legs last longer */ s.played = (s.played ?? 0) + dt; for (const b of s.birds) b.onFloor = (b.onFloor ?? 0) + dt; for (const b of s.birds) { b.energy = clamp(b.energy - (dt / all) * (0.5 + 0.12 * Math.min(9, b.speed) + 0.6 * b.zip) * tireOf(s, b) * edge(s, b, 'legs') / b.S.tank ** 0.4, 0, 1); if (!b.sprint) b.wind = Math.min(b.wind ?? 1, ceiling(b)); } for (const T of s.squad) for (const p of T) { p.energy = Math.min(1, p.energy + dt / (all * 0.35)); p.wind = Math.min(ceiling(p), (p.wind ?? 1) + dt / 5); } }
/** The ceiling a bird's sprint can be filled to is what is left in its legs. The sprint itself is PartySim's (the same rule for all four team sports); here only the two places that fill a tank by hand use it. */
/** Legs: how fast a tired bird still runs, from the shared rotation curve (0.90 to 1.00), so a bird is never slowed twice for the same breath. */
export const legs = energyLegs;
/** How much of a shot a tired bird still has: the same curve (0.92 to 1.00). */
export const touchOf = touch;

// ---------- who plays whom
/** Somebody who chose to play one bird and nobody else. The lock belongs to the seat: a bird that somebody else takes over is not locked. */
export const locked = (b) => b.pilot >= 0 && b.lock === b.pilot;
/** Control moves to another bird. The seat keeps its own bird only in name: b.owner says whose it is. */
export function pilot(s, from, to) {
  if (locked(from) || !to || from === to || from.human < 0 || to.human >= 0 || to.out || from.team !== to.team) return false; takeOver(s, from, to); return true;
}
/** The hand-over itself, also to the other side. */
export function takeOver(s, from, to) {
  const seat = from.human, inp = from.inp ?? {}; to.human = to.pilot = seat; from.human = from.pilot = -1; for (const b of [from, to]) { b.latch = b.icons = false; b.planted = 0; } from.mind.t = 0; from.mind.inp = { wx: 0, wz: 0 }; from.mind.rel = 0; from.guarding = false; from.hands = 0; to.inp = inp; settle(s, to, inp); to.held.jump = true;
}
/** The rebound or the loose ball went to a friend nobody is playing: the player with least to do there takes over. */
export function follow(s, b) { if (b.human >= 0) return; const L = mates(s, b).filter((m) => m.human >= 0 && !locked(m)); if (L.length) pilot(s, L.sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0], b); }
export const icons = (s, b) => mates(s, b).sort((p, q) => p.id - q.id);
/** Whom the swap button gives you: whoever is closest to the ball, or the next one if that is you. */
export function nextBird(s, b) { if (locked(b)) return null; const o = s.ball, d = (q) => hyp(q.x - o.x, q.z - o.z); return mates(s, b).filter((m) => m.human < 0 && !m.out && m.stun <= 0).sort((p, q) => d(p) - d(q))[0] ?? null; }

// ---------- the bench
/** Everything that belongs to a player rather than to a place on the court. */
const MOVES = ['who', 'name', 'type', 'ovr', 'energy', 'heat', 'take', 'fire', 'blocks', 'reb', 'ast', 'stl', 'tov', 'fouls', 'fgm', 'fga', 'tpm', 'tpa', 'ftm', 'fta', 'plus', 'pts', 'best', 'streak', 'badges', 'tiers', 'spots', 'meters', 'owner', 'skill', 'card', 'gift', 'tend', 'onFloor', 'position', 'pos', 'big', 'start', 'asked', 'wind', 'used', 'due'];
export const LINE = { blocks: 0, reb: 0, ast: 0, stl: 0, tov: 0, fouls: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, plus: 0, pts: 0, best: 0, streak: 0, fire: 0, heat: 0, take: 'shoot', energy: 1 };
/** Everything a bird carries onto the court: numbers that belong to it, its place on the floor, and how much breath it has left. asked: when it was last swapped, so nobody is pulled about every whistle. */
const fresh = () => ({ ...LINE, card: null, gift: null, tend: null, tiers: null, onFloor: 0, wind: 1, asked: -99, start: false, position: 'SF', used: {}, due: null, meters: { shoot: 0, finish: 0, play: 0, guard: 0, board: 0 } });
/** A bird from the season brings its own card: how good it is, what kind, and what it does well. */
const dealt = (c) => (c ? { card: c, gift: c.gift, ovr: c.ovr, type: c.type, badges: c.badges ? c.badges.filter((id) => BADGES[id]) : badgesOf(c.type, c.ovr), tiers: c.tiers ?? null, tend: cleanTend(c.tend) } : {});
/** Where somebody of that kind would play, for birds that have no place of their own. */
const PLACE = { Sharpshooter: 1, Speedster: 0, 'Ball wizard': 0, 'High flyer': 3, Lockdown: 2, Powerhouse: 4 };
/** Without a card, as in quick play, a bird's upgrades say what it can do: the same twelve skills, and badges with levels, as in a season. */
const made = (S, R) => { const r = skillsOf(S, R.n), B = levelsFrom(R.type, r, R.n); return { gift: giftFrom(r), tend: tendFrom(r, PLACE[R.type] ?? 2), badges: Object.keys(B), tiers: Object.fromEntries(Object.entries(B).map(([id, v]) => [id, v - 1])) }; };
/** s.people: everybody who can play, by number; what they look like and what they are made of never travels, both ends of a LAN build it from the same recipe. s.squad: the bench of each side. */
export function signUp(s) {
  s.people = s.birds.map((b) => ({ S: b.S })); s.birds.forEach((b) => { Object.assign(b, fresh(), { who: b.id, pilot: b.human, owner: b.human, start: true, ...(s.deal.cards?.[b.id] ? dealt(s.deal.cards[b.id]) : b.human >= 0 ? dealt(courtCard(b.court)) : made(b.S, rating(b))) }); b.position = placeOf(b); }); s.squad = [[], []]; const D = s.deal.bench;
  D?.forEach((T, t) => T.forEach((p) => { if (!s.birds.some((b) => b.team === t)) return; const id = s.people.length, S = partyStats(buildTuning(p.mods ?? {})), row = { ...fresh(), id, S, human: -1, skill: p.skill }, R = rating(row), rng = makeRng(`${s.seed}/bench/${id}`); s.people.push({ S, look: p.look, mods: p.mods, name: p.name }); delete row.S; delete row.id; delete row.human; const q = { ...row, who: id, owner: -1, name: p.name, ovr: R.n, type: R.type, badges: badgesOf(R.type, R.n), spots: spotsOf(rng, R.type), ...(p.card ? dealt(p.card) : made(S, R)) }; q.position = placeOf(q); s.squad[t].push(q); }));
  // a fan for each side, in case somebody is thrown out and nobody is left on the bench
  for (const t of [0, 1]) { const id = s.people.length, rng = makeRng(`${s.seed}/fan/${t}`), S = partyStats(buildTuning({})), name = rivalName(rng).split(' ')[0], row = { ...fresh(), S, human: -1, skill: 0.4 }, R = rating(row); delete row.S; delete row.human; s.people.push({ S, look: { ...rivalLook(rng, 1), gear: {} }, mods: {}, name }); const q = { ...row, who: id, owner: -1, name, ovr: R.n, type: R.type, badges: badgesOf(R.type, R.n), spots: spotsOf(rng, R.type) }; q.position = placeOf(q); s.fans[t] = q; }
}
/** One bird walks off, another walks on, and keeps its own numbers, its place on the floor and what is left of its breath. */
export function sub(s, b, p, why) { const was = b.name; for (const k of MOVES) [b[k], p[k]] = [p[k], b[k]]; b.S = s.people[b.who].S; shapeBird(b); b.aim = b.slam = b.grade = null; s.swaps = (s.swaps ?? 0) + 1; s.news = { text: `${playerLabel(b)} in for ${was}${why ? `, ${why}` : ''}`, team: b.team, until: s.time + 3.4 }; }
/** Somebody has to come on (a foul-out): the natural place on the floor first, whatever is left of his legs. */
export function coverFor(s, B, b, skip = new Set(), must = false) {
  const L = B.filter((p) => p.fouls < OUTS && !skip.has(p.who)); if (!L.length) return null;
  const by = (A) => [...A].sort((p, q) => energyOf(q) * q.ovr - energyOf(p) * p.ovr || p.who - q.who)[0], near = by(L.filter((p) => p.position === b.position)), far = by(L);
  if (must) return near ?? far;
  if (near && energyOf(near) >= energyOf(b) + 0.12) return near;   // the same place, and fresher: no reason to look at anybody else
  return far && !near && energyOf(far) >= energyOf(b) + 0.24 ? far : null;   // nobody plays out of place for a rest, unless he is clearly fresher
}
/** Late in the last period and within a handful of points: the time when the best five belong on the floor. */
export const close = (s) => (s.deal.to && Math.max(...s.goals) >= s.deal.to - 3 && Math.abs(s.goals[0] - s.goals[1]) <= 4) || s.period >= s.deal.periods && (s.extra || s.clock <= Math.max(30, s.deal.secs * 0.35)) && Math.abs(s.goals[0] - s.goals[1]) <= 7;
/** At a whistle: whoever fouled out, whoever was called for, the tired, and the rested starters back for a close finish. */
export function changes(s) {
  const held = new Set([s.free?.by, s.inb?.by, ...(s.tip?.ids ?? [])]), late = close(s);
  for (const t of [0, 1]) {
    const B = s.squad[t], C = s.coach[t], L = s.birds.filter((b) => b.team === t), taken = () => new Set(Object.values(C.subs));
    if (s.deal.calls !== 'street') for (const b of L) if (b.fouls >= OUTS && C.subs[b.who] === undefined) { const p = coverFor(s, B, b, taken(), true); if (p) { sub(s, b, p, 'fouled out'); b.asked = s.time; } }
    for (const out of Object.keys(C.subs)) { const b = L.find((q) => q.who === +out), p = B.find((q) => q.who === C.subs[out]); if (b && held.has(b.id)) continue; delete C.subs[out]; if (b && p && p.fouls < OUTS) { sub(s, b, p); b.asked = s.time; } }
    // the last few minutes of a close one: a rested starter comes back for the finish, in his own place on the floor
    if (late) for (const b of L) {
      if (held.has(b.id) || b.human >= 0 || b.owner >= 0 || locked(b) || b.fouls >= OUTS || s.time - b.asked < 40 || energyOf(b) > 0.72) continue;
      const back = B.filter((q) => q.start && q.fouls < OUTS && !taken().has(q.who) && q.position === b.position && energyOf(q) >= 0.5).sort((p, q) => energyOf(q) * q.ovr - energyOf(p) * p.ovr || p.who - q.who)[0];
      if (back && energyOf(back) > energyOf(b) + 0.2) { sub(s, b, back, 'for the finish'); b.asked = s.time; }
    }
    const tired = L.filter((b) => energyOf(b) < 0.34 && b.human < 0 && b.owner < 0 && !locked(b) && !held.has(b.id) && s.time - b.asked >= 40).sort((p, q) => energyOf(p) - energyOf(q) || p.id - q.id)[0];
    if (tired) { const p = coverFor(s, B, tired, taken()); if (p && energyOf(p) > energyOf(tired) + 0.3) { sub(s, tired, p, 'to rest'); tired.asked = s.time; } }
  }
}
/** Starters are put back before anybody reads the final table, so a party knows whose points they are. */
export function lastBow(s) { for (let i = 0; i < 40; i++) { const b = s.birds.find((q) => q.who !== q.id); if (!b) break; const p = s.squad.flat().find((q) => q.who === b.id); if (p) { for (const k of MOVES) [b[k], p[k]] = [p[k], b[k]]; } else break; b.S = s.people[b.who].S; shapeBird(b); } for (const b of s.birds) { b.human = b.pilot = b.owner; } }

// ---------- the coach
export const OFFENCE = ['Freelance', 'Spread the floor', 'Feed the post', 'Run!', 'Slow it down'], BOARDS = ['Crash the boards', 'Get back'], TIGHT = ['Normal cushion', 'Tight', 'Loose'], PICKS = ['Coach decides', 'Drop back', 'Switch', 'Hedge', 'Trap the ball', 'Force them wide'];
export const newCoach = () => ({ off: 0, def: 0, boards: 0, tight: 0, pnr: 0, pick: null, burn: {}, left: REST, subs: {}, play: null, flow: null, ran: '', freeAt: -9, stir: 0, zone: null, one: -1, list: 0, trap: -1, dbl: 0, dblBy: -1, menu: 0 });
/** The five plays on the call button, in the order of the buttons that pick them. */
export const PLAYS = { pass: ['iso', 'Isolation'], bounce: ['post', 'Post up'], shoot: ['three', 'Three off a screen'], lob: ['cut', 'Backdoor lob'], call: ['pick', 'Pick and roll'] };
export { DEFENCE };
const cycle = (C, k, L) => { C[k] = (C[k] + 1) % L.length; return L[C[k]]; }, tell = (s, b, text) => { s.news = { text, team: b.team, until: s.time + 1.8 }; };
/** Best bird on a side for a job. */
const best = (L, f) => [...L].sort((p, q) => f(q) - f(p) || p.id - q.id)[0];
export function runPlay(s, b, kind, m = null) {
  const L = mates(s, b).filter((q) => q.stun <= 0); if (!L.length) return false; const S = (k) => (q) => q.S[k], who = m ?? (kind === 'post' ? best(L, (q) => q.S.dash + q.S.steady) : kind === 'three' ? best(L, S('steady')) : kind === 'cut' ? best(L, S('jump')) : kind === 'iso' ? null : [...L].sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0]);
  if (CARD[kind]) { callSet(s, b, CARD[kind], { kind, star: who, fast: true }); return true; } const side = kind === 'pick' ? -Math.sign(who.z - b.z) || 1 : Math.sign(b.z) || 1; s.coach[b.team].play = { kind, by: who.id, hand: b.id, t: 0, st: 'go', roll: 'roll', side }; return true;
}
/** The next or the last way to attack or defend. */
export function setPlan(s, b, ours, dir) { const C = s.coach[b.team], k = ours ? 'off' : 'def', L = plansFor(s, ours), i = L.indexOf(C[k]); C[k] = L[(i + dir + L.length) % L.length]; }
export const plansFor = (s, ours) => (ours ? OFFENCE.map((_, i) => i) : setsFor(s.deal.size));
/** D-pad, call button and touchpad. Works with and without the ball. Returns true when a press was used up here. */
export function team(s, b, E, P) {
  const C = s.coach[b.team], ours = s.side === b.team, H = s.ball.by >= 0 ? s.birds[s.ball.by] : null, mine = H === b;
  if (liveBoard(s, b, E, P)) { /* the D-pad belongs to the board */ } else if (E.plan.tap) { if (C.list > s.time) setPlan(s, b, ours, 1); C.list = s.time + 3; } else if (E.tight.hit && C.list > s.time) { setPlan(s, b, ours, -1); C.list = s.time + 3; } else if (E.tight.hit) tell(s, b, ours ? cycle(C, 'boards', BOARDS) : cycle(C, 'tight', TIGHT)); if (E.rest.hit || (E.plan.hold && b.inp?.keys)) { P.used.plan = true; if (mine || (ours && !H)) timeout(s, b.team); }
  if (!ours) { if (E.call.hold) { C.dbl = 4; C.dblBy = -1; tell(s, b, 'Double the ball'); } if (E.call.tap) C.menu = s.time + 2; if (C.menu > s.time) { const k = ['pass', 'bounce', 'shoot', 'lob'].findIndex((q) => E[q].hit), m = icons(s, b)[k]; if (m) { C.menu = 0; for (const q of ['pass', 'bounce', 'shoot', 'lob', 'steal', 'swap', 'plant', 'up']) P.used[q] = true; C.dbl = 4; C.dblBy = m.id; tell(s, b, `${m.name} doubles the ball`); return true; } } return false; }
  const Q = C.play; if (E.call.hold && mine) { runPlay(s, b, 'pick'); if (C.play) C.play.l1 = true; note(b, 'Screen!', '#ffd21f'); C.menu = 0; return false; }
  if (Q?.kind === 'pick' && Q.hand === b.id && P.t.call !== undefined) { if (E.icon.hit) { Q.roll = Q.roll === 'roll' ? 'fade' : 'roll'; note(b, Q.roll === 'roll' ? 'Rolls to the hoop' : 'Pops out', '#ffd21f'); } if (E.l3.hit) { Q.side = -Q.side; if (Q.st === 'set') Q.st = 'go'; Q.t = 0; note(b, 'Other side', '#ffd21f'); } }
  if (Q?.kind === 'pick' && E.call.up && E.call.t >= 0.2) { if (Q.st === 'go') Q.st = 'slip'; else if (Q.st === 'set') Q.st = 'roll'; Q.t = 0; }
  if (E.call.tap && !mine && H?.human < 0) { runPlay(s, H, 'pick'); note(b, 'Set a screen!', '#ffd21f'); return false; }
  if (E.call.tap) C.menu = C.menu > s.time ? 0 : s.time + 2.2; else if (C.menu > s.time && mine) for (const k of ['pass', 'bounce', 'shoot', 'lob']) if (E[k].hit) { P.used[k] = true; C.menu = 0; delete E[k].hit; runPlay(s, b, PLAYS[k][0]); tell(s, b, `${PLAYS[k][1]}: ${s.birds[C.play.by].name}`); return true; }
  return false;
}
export function timeout(s, t) { const C = s.coach[t]; if (s.pause > 0 || C.left <= 0 || s.free || s.ball.mode === 'shot' || s.tip || s.birds.some((b) => b.aim || b.slam)) return false; C.left--; s.wantRest = t; return true; }

/** Rival benches think too, and mostly play their own system (deal.plans): a rest when the other side runs away with it, a press when time is short, more room for good shooters. */
export function coachThink(s, t) {
  const C = s.coach[t]; if (s.birds.some((b) => b.team === t && b.human >= 0)) return; const down = s.goals[1 - t] - s.goals[t], late = s.period >= s.deal.periods && s.clock < s.deal.secs * 0.4, r = s.rng.next(); const own = s.deal.plans?.[t]; const was = C.def; if (late && down > 3) C.def = 2; else if (r < 0.3 || C.def === 2 || C.fresh !== false) { C.def = pickDefence(s, t, own?.[1]); C.fresh = false; } if (C.def !== was && s.birds.some((b) => b.human >= 0)) s.news = { text: `${s.clubs[t].name}: ${DEFENCE[C.def].toLowerCase()}`, team: t, until: s.time + 2.4 }; const q = s.rng.next(); C.off = late && down > 0 ? 3 : late && down < -4 ? 4 : own && q < 0.65 ? own[0] : own ? 0 : q < 0.5 ? 0 : q < 0.7 ? 1 : q < 0.85 ? 2 : 3; C.boards = q < 0.7 ? 0 : 1; C.tight = late && down > 0 ? 1 : 0;
}

// ---------- plays, step by step
/** Somebody on fire gets two defenders: the second one comes from whoever is hurt least by leaving their own bird. Whatever a player asked for goes first. */
function hot(s) {
  const o = s.ball, H = o.by >= 0 ? s.birds[o.by] : null; for (const t of [0, 1]) {
    const C = s.coach[t], home = t ? FLOOR.HX : -FLOOR.HX, on = H && H.team !== t && H.fire > 0 && s.front && !s.inb && !s.free && !H.slam && hyp(H.x - home, H.z) < ARC + 5; if (!on) { C.trap = -1; continue; } if (C.dbl > 0.3 && C.trap < 0) continue;
    const D = s.birds.filter((b) => b.team === t && b.stun <= 0 && !b.out), first = [...D].sort((p, q) => (s.match?.[q.id] === H.id) - (s.match?.[p.id] === H.id) || hyp(p.x - H.x, p.z - H.z) - hyp(q.x - H.x, q.z - H.z))[0], L = D.filter((b) => b !== first && b.human < 0); if (!L.length) continue;
    const cost = (b) => { const m = s.birds[s.match?.[b.id]], d = m ? hyp(m.x - home, m.z) : 20; return hyp(b.x - H.x, b.z - H.z) + (m && m !== H ? (d < 5 ? 5 : 0) + (m.fire > 0 ? 5 : 0) + (d < ARC + 3 && d > ARC ? 1.5 * m.S.steady : 0) : 0) - (C.trap === b.id ? 3 : 0); }, by = L.sort((p, q) => cost(p) - cost(q) || p.id - q.id)[0]; if (C.trap < 0) note(by, 'Double team!', '#ffd21f'); C.trap = by.id; C.dbl = 0.3; C.dblBy = by.id;
  }
}
/** Keeps the running play honest: it ends with a shot, a turnover, or after a while. */
export function playStep(s, dt) {
  hot(s); for (const C of s.coach) { C.dbl = Math.max(0, C.dbl - dt); const Q = C.play; if (!Q) continue; if (Q.set) { setStep(s, C, dt); continue; } Q.t += dt; const h = s.birds[Q.hand], m = s.birds[Q.by], live = s.side === h.team && s.ball.mode !== 'shot' && s.ball.mode !== 'net' && s.ball.mode !== 'dead'; if (!live || Q.t > 6 || (Q.kind === 'pick' && s.ball.by >= 0 && s.ball.by !== h.id) || m.stun > 0) { C.play = null; if (m.human < 0) m.screen = null; } }
  s.coach.forEach((C, t) => flowStep(s, C, t, dt)); for (const t of [0, 1]) { const was = !!s.coach[t].zone; if (!zoneStep(s, t)) { s.coach[t].zone = null; if (was) matchUp(s, t); swapAll(s, t); } }
}
/** Where a friend goes while a play runs. Returns inputs, or null for "carry on". h: the hoop they attack. */
export function inPlay(s, b, H, h) {
  const Q = s.coach[b.team].play; if (!Q) return null; if (Q.set) return inSet(s, b, H, h); const by = s.birds[Q.by], dir = h.dx;
  if (Q.kind === 'pick') {
    if (by !== b) return null; const f = foes(s, b).sort((p, q) => hyp(p.x - H.x, p.z - H.z) - hyp(q.x - H.x, q.z - H.z))[0];
    const held = Q.l1 && H.human >= 0 && !!H.inp?.call; if (Q.l1 && !held && (Q.st === 'go' || Q.st === 'set')) { Q.st = 'roll'; Q.t = 0; Q.l1 = false; if (b.human < 0) note(b, Q.roll === 'fade' ? 'Pops out' : 'Rolls', '#ffe9a8'); }   /* the screen stands as long as the button is down */
    if (held && Q.st === 'set' && Q.t > 0.8 && hyp(f.x - b.x, f.z - b.z) > 5 && hyp(f.x - H.x, f.z - H.z) < 6) { Q.st = 'go'; Q.t = 0; Q.side = f.z > b.z ? 1 : -1; }   /* the defender has gone past it: up again, and set another */
    if (Q.st === 'go' && b.human < 0 && Q.t > 0.4 && hyp(f.x - b.x, f.z - b.z) < 3.4 && !held && !Q.asked) { Q.asked = true; if (['trap', 'hedge'].includes(facing(s, b.team)) && s.rng.chance(0.2 + 0.3 * b.skill)) { Q.st = 'slip'; Q.t = 0; note(b, 'Slips it', '#ffe9a8'); } }
    if (Q.st === 'go') { const x = f.x + (h.x - H.x > 0 ? 0.3 : -0.3), z = f.z - Q.side * 1.75, d = hyp(x - b.x, z - b.z); if ((d < 0.7 && b.speed < 6) || (d < 1.3 && Q.t > 1.6)) { Q.st = 'set'; Q.t = 0; } return go(b, x, z, 1); }
    if (held && Q.st === 'set') return { wx: 0, wz: 0, screen: true };
    if (Q.st === 'set') { if ((Q.t > 0.15 && (b.z - H.z) * Q.side > 1.3) || Q.t > (H.human >= 0 ? 4 : 1.5) || hyp(H.x - b.x, H.z - b.z) > 6) { Q.st = 'roll'; Q.t = 0; } return { wx: 0, wz: 0, screen: true }; }
    if (Q.t > 2.2) { s.coach[b.team].play = null; return null; } return after(s, b, H, h, Q, go);
  }
  return null;
}
