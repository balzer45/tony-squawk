// Beaksball at the ballpark: nine a side, true distances, the whole rulebook that matters: force outs, tag-ups, steals, pickoffs, fouls, walks, ground-rule doubles, extra innings with a runner on second, and two challenges of the strike zone for each side.
// Pitcher against batter is a duel of hands and eyes (parkBall.js has the numbers); once the ball is hit, everybody runs. Players steer whoever matters: the pitcher, then the bird that can reach the ball, then the one who gets the throw.
import { cue } from './reel.js';
import { tape } from './tape.js';
import { clamp, lerp } from '../core/math.js';
import { hue, sideName } from './teams.js';
import { stepOf } from './pace.js';
import { partyStats } from './stats.js';
import { buildTuning } from '../sim/tuning.js';
import { ICONS, readPad, sense } from './flootPads.js';
import { athlete, bodyGait } from './sportBuild.js';
import { autoPick, ceiling, choices, energyOf, legs as legsOf, load, playerLabel, prepare, recover, rotate, touch as touchOf } from './sportRotation.js';
import { BASES, FT, GOOD, HOME, LAG, LEG, MOUND, MPH, PERFECT, PITCHES, POSTS, POST_IDS, SHAPES, SWINGS, WALL, ZH, ZW, ZY, along, armoury, bearing, fall, fenceAt, hemmed, inFair, launch, predict, range, spot, strike } from './parkBall.js';

/** How tall and long each job is, in inches, and how heavily it is built. The outfielders are the rangy ones, the catcher the stockiest, the middle the quickest off the mark. */
export const BUILDS = { P: [75, 79, 1.06], CA: [71, 76, 1.14], IF: [72, 78, 0.98], OF: [74, 81, 0.94] };
const POST_ROLE = { P: 'P', C: 'CA', '1B': 'IF', '2B': 'IF', SS: 'IF', '3B': 'IF', LF: 'OF', CF: 'OF', RF: 'OF' };
/** The bird's physique for its job: a league slot (C is the catcher here), or the post it fields. A player's own listed size wins. */
export function parkBuild(b) {
  const slot = b?.slot === 'C' ? 'CA' : b?.slot, role = BUILDS[slot] ? slot : (POST_ROLE[b?.at] ?? 'IF'), B = BUILDS[role], own = b?.size ?? {}, mine = b?.height ?? own.height;
  return athlete(b, role, mine ?? B[0], b?.span ?? own.span ?? B[1], b?.frame ?? own.frame ?? B[2], mine != null);
}

/** A short, automatic burst: a fielder after a loose live ball, a runner sent for an extra base. It adds at most `more` to the top, and how soon a bird gets there is its own acceleration; breath is the boost tank. No button, so nothing clashes with diving (R2) or holding a base. */
export const HUSTLE = { secs: 3.2, more: 0.22, regain: 4.5 };
export function hustle(b, on, dt) {
  const S = b.S, go = !!on && b.stun <= 0 && !b.blown;
  if (go) { b.wind = Math.max(0, b.wind - dt / (HUSTLE.secs * Math.sqrt(S.tank))); if (b.wind <= 0) b.blown = true; }
  else { b.wind = Math.min(1, ceiling(b), b.wind + (dt / HUSTLE.regain) * S.recharge); if (b.wind > 0.3) b.blown = false; }   /* a tired bird has less breath to give */
  const live = go && !b.blown; b.zip = clamp(b.zip + (live ? dt * 4 : -dt * 3), 0, 1); b.sprint = live && b.zip > 0.05;
  return 1 + HUSTLE.more * b.zip;
}
/** How high a bird can get a wing up for a catch, in the field's own units, from its standing height. */
export const catchCeil = (b) => 3.3 * ((b?.ath?.height ?? 72) / 72);

const hyp = Math.hypot, far = (a, b) => hyp(a.x - b.x, a.z - b.z), bell = (r) => r.next() + r.next() + r.next() - 1.5, BASE = ['home', 'first', 'second', 'third', 'home'], WIND = 0.6, PATHS = new WeakMap();
export const DUGOUT = (t, i) => ({ x: (t ? 1 : -1) * (24 + i * 2.3), z: HOME - 5 - i * 0.4, psi: (t ? 1 : -1) * -0.9 });
const on = (p) => { const i = clamp(Math.floor(p), 0, 3), f = p - i, a = BASES[i], b = BASES[i + 1]; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, psi: Math.atan2(b.x - a.x, b.z - a.z) }; };
export const armOf = (s, t) => s.birds[s.arm[t]], fielders = (s) => s.side[1 - s.bat], paceOf = (s) => lerp(0.6, 0.97, clamp(s.skill ?? 0.6, 0, 1)), call = (s, text, color = '#ffd21f', t = 1.6) => { s.call = { text, color, until: s.time + t }; };
/** What just happened, for whoever tells the story. */
const note = tape;
const seats = (s, t) => s.crew[t], userOf = (s, t) => { const L = seats(s, t); return L.length ? L[(s.inning + s.up[1 - t]) % L.length] : -1; };
/** Puts a player in charge of another bird of the same side. */
function give(s, seat, to) { if (seat < 0 || !to || to.human === seat) return; const from = s.birds.find((b) => b.human === seat); if (!from || from.solo || from.team !== to.team) return; const old = to.human; to.human = to.pilot = seat; from.human = from.pilot = old; const w = from.was, i = from.inp; from.was = to.was; from.inp = to.inp; to.was = w; to.inp = i; from.tap = {}; from.flick = ''; }
const forced = (s, r) => !s.caught && (r.bat || s.runs.some((q) => q !== r && q.from === r.from - 1 && forced(s, q)));
const loose = (s) => !s.hold && !s.toss, moving = (r) => Math.abs(r.goal - r.p) > 1e-4, throwT = (d, b) => d / (118 * FT * (b?.S.dash ?? 1) ** 0.35) + 0.04;
/** Work in the tank, and the pitcher's gas is the same number said another way: the arm tires as the innings go on. */
const spend = (b, amount) => { load(b, amount); b.gas = energyOf(b); return b.gas; };
/** How good an eye, how strong a swing, how sure an arm: from the bird's own upgrades and how clever it is. A spent bird sees it a little later. */
const eyeOf = (b) => b.S.steady ** 0.8 * (b.human >= 0 ? 1.08 : 0.82 + 0.36 * b.skill) * touchOf(b);
/** How fast a bird gets about the field: a tired one is a tenth slower at most, never a third. */
export const quick = (b) => 11.4 * b.S.speed ** 0.8 * legsOf(b);
export const parOf = (s, type) => { const t = 1 - s.bat, P = armOf(s, t), how = { classic: 1.3, pulse: 1.08, meter: 1, analog: 0.92, pin: 0.8 }[P.human >= 0 ? s.how.pitch : 'meter'], often = 1 - Math.min(0.12, (P.thrown?.[type] ?? 0) * 0.012); return 0.34 * PITCHES[type].hard * how * often * (1 + 0.8 * clamp(0.5 - P.gas, 0, 0.5) * 2) * (1.22 - 0.36 * P.nerve) / P.S.steady ** 0.5 * (s.del?.bear ? 0.6 : 1); };

export const park = {
  name: 'Beaksball', tag: 'Nine a side', versus: true, teams: true, full: true, least: 1, squad: 18, unit: 'runs', time: 14400, ghosts: true, biome: 'salt', style: 'poster', camera: { y: 27, z: 34, fov: 46 }, park: true, pace: stepOf,
  blurb: 'Real baseball at a real ballpark. Read the pitch, put the marker on the ball and time the swing. In the field, throw to the base on your button.',
  keys: ['#At bat', 'pkMark', 'pkSwing', 'pkBunt', 'pkSit', 'pkTake', '#On the bases', 'pkRun', 'pkAll', 'pkLead', '#Pitching', 'pkPick', 'pkAim', 'pkGo', 'pkBear', 'pkOff', 'pkOut', 'pkNew', '#In the field', 'pkMove', 'pkThrow', 'pkCut', 'pkDive', 'pkSwap', '#The umpire', 'pkCheck'], helps: ['dash', 'steady', 'speed', 'reach', 'tank'],
  blind: () => true, card: (s, b) => `${b.stat.h} for ${b.stat.ab}${b.stat.hr ? `, ${b.stat.hr} home run${b.stat.hr > 1 ? 's' : ''}` : ''}${b.stat.k ? `, ${b.stat.k} strikeouts` : ''}`, worth: (s, b) => s.goals[b.team], over: (s) => !!s.finished, floor: () => 0, own() {}, bot: () => ({}), input: readPad,
  walls(s, b) { const a = bearing(b), d = range(b), m = fenceAt(a) - 1.2; if (d > m && b.z > HOME) { b.x *= m / d; b.z = HOME + ((b.z - HOME) * m) / d; } b.x = clamp(b.x, -112, 112); b.z = Math.max(b.z, HOME - 20); if (b.role === 'field' && s.wide) hemmed(b, 1); },
  final(s) { const w = s.goals[0] === s.goals[1] ? -1 : s.goals[0] > s.goals[1] ? 0 : 1; return w < 0 ? 'A draw!' : `${sideName(s, w)} win ${s.goals[w]} to ${s.goals[1 - w]}!`; },
  /** Behind the plate while the ball is pitched, behind the pitcher if only that side has players, high above the diamond once it is hit. */
  eye(s) {
    const o = s.ball, live = s.play === 'live' || (s.play === 'dead' && s.wide), d = clamp(range(o), 0, 175), cut = s.play === 'walk' && s.t < 0.05; if (live && (s.hold || s.toss) && d > 45) return { p: [o.x * 0.42, 34 + d * 0.2, HOME - 30 + d * 0.2], l: [o.x * 0.6, 0, HOME + 8 + d * 0.6], fov: 50, rate: 3 }; if (live) return { p: [o.x * 0.55, 21 + d * 0.17, HOME - 25 + d * 0.5], l: [o.x * 0.88, 0, HOME + 5 + d * 0.94], fov: 46, rate: 3.4 };
    return s.back ? { p: [2.4, 6.6, MOUND.z + 13], l: [0, 2.1, HOME], fov: 25, rate: 7, cut } : { p: [0, 4.9, HOME - 11.5], l: [0, 1.75, HOME + 14], fov: 26, rate: 7, cut };
  },
  init(s) {
    const o = s.game.o, lg = o.league, folk = s.birds.filter((b) => b.human >= 0), rest = s.birds.filter((b) => b.human < 0), r = s.rng; s.side = [[], []]; if (lg) { s.clubs = lg.clubs; for (const b of s.birds) s.side[b.corner].push(b); } else folk.forEach((b, i) => s.side[b.corner ?? (o.sides === 'together' ? 0 : i % 2)].push(b)); if (!lg) for (const b of rest) s.side[s.side[0].length <= s.side[1].length ? 0 : 1].push(b);
    s.how = { hit: o.hit, pitch: o.pitch, arm: o.arm, see: SEEING[o.see] ? o.see : 'full' }; s.innings = o.innings; s.crew = [0, 1].map((t) => s.side[t].filter((b) => b.human >= 0 && !b.solo).map((b) => b.human)); s.solo = folk.length > 0 && folk.every((b) => b.solo); s.desk = {}; for (const b of folk) s.desk[b.human] = { held: {}, mu: 0, mv: 0 };
    Object.assign(s, { goals: [0, 0], arm: [0, 0], up: [0, 0], inning: 1, bat: 0, outs: 0, strikes: 0, balls: 0, runs: [], lines: [[], []], hits: [0, 0], errors: [0, 0], checks: [2, 2], bears: [1, 1], post: [{}, {}], call: null, play: 'walk', t: 0, ball: { x: 0, y: 2, z: MOUND.z, vx: 0, vy: 0, vz: 0, spin: 0 } });
    for (const t of [0, 1]) { const L = s.side[t]; L.forEach((b, i) => { b.team = t; b.seat = i; b.owner = b.human; b.pilot = b.human; b.color = hue(s, t); b.number = 1 + ((i * 17 + t * 7) % 98); Object.assign(b, { was: {}, tap: {}, flick: '', hold: '', push: '', gas: 1, nerve: 0.5, thrown: {}, kit: armoury(r), reach: 0, dive: 0, jumpT: 0, swung: null, threw: -9, stat: { ab: 0, h: 0, d: 0, tr: 0, hr: 0, rbi: 0, r: 0, bb: 0, so: 0, sb: 0, k: 0, outs: 0, np: 0, er: 0, a: 0 } }); }); if (lg) { for (const b of L) s.post[t][POST_IDS[b.slot]] = b.id; s.arm[t] = s.post[t].P; continue; }
      const order = [...L].sort((a, b) => b.S.dash * b.S.steady * (b.human >= 0 ? 0.7 : 1) - a.S.dash * a.S.steady * (a.human >= 0 ? 0.7 : 1)); POST_IDS.forEach((k, i) => { s.post[t][k] = order[i].id; }); s.arm[t] = order[0].id; }
    s.birds.forEach((b) => { b.who = b.id; }); s.people = s.birds.map((b) => ({ S: b.S, look: b.look })); s.left = []; s.pens = [[], []]; if (lg) lg.pens?.forEach((L, t) => { for (const p of L) { const S = partyStats(buildTuning(p.mods ?? {})), ath = parkBuild({ bird: p.bird, name: p.name }), gait = bodyGait(ath); S.speed *= gait.top; S.accel *= gait.first; S.reach *= ath.reach; s.pens[t].push({ name: p.name, bird: p.bird, skill: p.skill, who: s.people.length, ath, gait, energy: 1 }); s.people.push({ S, look: p.look }); } }); for (const b of s.birds) { const post = b.at ?? POST_IDS.find((k) => s.post[b.team]?.[k] === b.id); b.ath = parkBuild({ ...b, at: post }); b.gait = bodyGait(b.ath); b.S.speed *= b.gait.top; b.S.accel *= b.gait.first; b.S.reach *= b.ath.reach; }
    prepare(s, 'park', lg?.bench ?? lg?.reserves); half(s, true);
  },
  /** Playing only your own bird, whatever does not concern you goes by four times as fast. */
  step(s, dt) { const n = s.solo && !near(s) ? 4 : 1; for (let i = 0; i < n; i++) { park.beat(s, dt); if (s.play === 'live' || s.finished) return; } },
  beat(s, dt) {
    s.t += dt; for (const b of s.birds) { b.tap = {}; b.flick = b.hold = b.push = ''; if (b.human >= 0) sense(s, b, dt); if (b.dive > 0) b.dive -= dt; if (b.jumpT > 0) b.jumpT -= dt; if (b.catchT > 0) b.catchT -= dt; if (b.tagT > 0) b.tagT -= dt; if (b.kT > 0) b.kT -= dt; if (b.joyT > 0) b.joyT -= dt; b.gas = energyOf(b); if (b.role === 'bench') recover(b, dt / 1500); if (b.human >= 0 && b.tap.l2 && canSub(s)) freshLegs(s, b); }   /* the dugout gives a bird its legs back */
    for (const L of s.reserves ?? []) for (const row of L) recover(row, dt / 1500); for (const L of s.pens ?? []) for (const p of L) recover(p, dt / 1500);
    const L = s.play; if (L === 'walk') { settle(s, dt); const P = armOf(s, 1 - s.bat), B = s.batter; if (s.t > 0.7 && ((far(P, P.spot) < 1 && far(B, B.spot) < 1) || s.t > 4)) { s.play = 'sign'; s.t = 0; } } else if (L === 'sign') { settle(s, dt); sign(s, dt); } else if (L === 'pitch') { settle(s, dt); flight(s, dt); } else if (L === 'live') live(s, dt); else dead(s, dt);
    for (const b of s.birds) b.score = s.goals[b.team];
  },
  box: (s) => [0, 1].map((t) => ({ name: sideName(s, t), runs: s.goals[t], hits: s.hits[t], errors: s.errors[t], lines: s.lines[t] })),
};
/** Is a player at bat, on the mound or on base right now? */
const near = (s) => s.play === 'live' || s.batter?.human >= 0 || armOf(s, 1 - s.bat).human >= 0 || s.runs.some((r) => r.b.human >= 0);
const sees = (s) => { const F = seats(s, 1 - s.bat).length, A = seats(s, s.bat).length; return !!F && !A; };

// ---------- between the pitches
function half(s, first) {
  s.outs = 0; s.runs = []; s.fresh = false; for (const t of [0, 1]) s.half0 = [...s.goals]; if (s.inning > s.innings) { const T = s.side[s.bat], b = T[(s.up[s.bat] + 8) % 9]; s.runs = [{ b, p: 2, goal: 2, from: 2, v: 0, lead: 8, color: b.color }]; note(s, 'ghost', { b: b.id }); }
  if (!first) { roster(s); const P = armOf(s, 1 - s.bat); for (const b of s.birds) if (b !== P && (b.role === 'field' || b.role === 'bat' || b.role === 'run')) spend(b, 0.1); }   /* an inning in the sun costs a little; the arm pays for its own pitches */
  next(s); for (const b of s.birds) { const q = b.spot; Object.assign(b, { x: q.x, z: q.z, y: 0, vx: 0, vz: 0, speed: 0, psi: q.psi }); } if (!first) call(s, `${s.bat ? 'Bottom' : 'Top'} of inning ${s.inning}. ${sideName(s, s.bat)} bat`, hue(s, s.bat), 2.4); note(s, 'half', { inning: s.inning, bat: s.bat });
}
function next(s) {
  s.strikes = s.balls = 0; s.play = 'walk'; s.t = 0; const T = s.side[s.bat], F = 1 - s.bat; s.batter = T[s.up[s.bat] % 9]; give(s, userOf(s, s.bat), s.batter); give(s, userOf(s, F), armOf(s, F)); s.sit = 0; reset(s); const B = s.batter; B.swung = null; note(s, 'up', { b: B.id });
}
/** Everybody back to where they belong, for the next pitch. */
function reset(s) {
  const F = 1 - s.bat; Object.assign(s, { wide: false, hold: null, toss: null, pitch: null, del: null, land: null, foul: false, landed: false, caught: false, homer: false, verdict: null, back: sees(s), sit: s.sit ?? 0, steal: false }); for (const t of [0, 1]) s.side[t].forEach((b, i) => { b.role = 'bench'; b.spot = DUGOUT(t, i); b.eta = 99; b.job = null; b.load = null; b.aim = null; b.mind.off = [0, 0]; b.mind.late = 0; b.dive = b.jumpT = 0; });
  for (const k of POST_IDS) { const b = s.birds[s.post[F][k]], deep = s.outs < 2 && s.runs.some((r) => r.from === 3) && k !== 'P' && k !== 'C' && POSTS[k][0] < 200 ? -14 : 0, q = spot(POSTS[k][0] + deep, POSTS[k][1]); b.role = 'field'; b.at = k; b.spot = { ...q, psi: Math.atan2(-q.x, HOME - q.z) }; if (k === 'C') b.spot.psi = 0; }
  const B = s.batter; B.role = 'bat'; B.spot = { x: 1.6, z: HOME, psi: -0.55 }; for (const r of s.runs) { r.from = Math.round(r.p); r.p = r.goal = r.from; r.v = 0; r.own = r.bat = r.back = r.steal = false; r.lead = 8 + 5 * clamp(r.b.S.speed - 0.8, 0, 1); r.b.role = 'run'; } for (const b of s.birds) if (b.human >= 0) b.view = b.team !== s.bat && s.back ? Math.PI : 0;
  const P = armOf(s, F); Object.assign(s.ball, { x: P.spot.x, y: 1.9, z: P.spot.z, vx: 0, vy: 0, vz: 0, lift: 0, gone: false, kept: false });
}
function walk(s, b, dt, q = b.spot, hurry = 1.25) { const dx = q.x - b.x, dz = q.z - b.z, d = hyp(dx, dz); if (d > 0.3) s.move(b, (dx / d) * Math.min(1, d / 1.4), (dz / d) * Math.min(1, d / 1.4), {}, dt, { max: hurry / (b.gait?.top ?? 1), push: 1 / (b.gait?.first ?? 1), jump: false, dash: false }); else { s.move(b, 0, 0, {}, dt, { jump: false, dash: false }); b.x += dx * Math.min(1, 8 * dt); b.z += dz * Math.min(1, 8 * dt); if (q.psi !== undefined) b.psi += Math.atan2(Math.sin(q.psi - b.psi), Math.cos(q.psi - b.psi)) * Math.min(1, 9 * dt); } return d; }
function settle(s, dt) { for (const b of s.birds) if (b.role !== 'run') walk(s, b, dt); for (const r of s.runs) { const go = s.play === 'pitch' && s.pitch.t > 0; if (go && r.steal) trot(s, r, dt); else onBase(r, dt, (go ? r.lead + 5 : r.lead) / 90); } }
function onBase(r, dt, lead = 0) { const w = on(Math.min(3.98, r.p + lead)), b = r.b, dx = w.x - b.x, dz = w.z - b.z, d = hyp(dx, dz), v = Math.min(d / Math.max(dt, 1e-3), d > 6 ? 30 : 5); if (d > 1e-3) { b.x += (dx / d) * v * dt; b.z += (dz / d) * v * dt; } b.speed = v > 0.4 ? v : 0; b.stride += (b.speed * dt) / stepOf(b.speed); b.vx = b.vz = b.y = 0; b.grounded = true; b.psi = Math.atan2(-w.x, HOME + 25 - w.z); }

/** The pitcher picks, aims and delivers; the runners take their leads. */
function sign(s, dt) {
  const F = 1 - s.bat, P = armOf(s, F), B = s.batter, r = s.rng, D = (s.del ??= { type: '', u: 0, v: 0, st: 'pick', t: 0, bear: false }), H = P.human >= 0, k = P.tap; Object.assign(s.ball, { x: P.x - Math.cos(P.psi) * 0.4, y: 1.8, z: P.z - 0.5 });
  if (B.human >= 0) { marker(s, B, dt); if (B.flick === 'l' || B.flick === 'r') { s.sit = s.sit === (B.flick === 'l' ? -1 : 1) ? 0 : B.flick === 'l' ? -1 : 1; s.say(B, s.sit ? `Sitting ${s.sit < 0 ? 'inside' : 'outside'}` : 'Ready for anything', '#7fdcff'); } }
  leads(s); if (s.play !== 'sign') return;
  if (!H) { const M = P.mind, W = (M.park ??= pickPitch(s, P)); if (s.t < W.at) return; M.park = null; Object.assign(D, W.d); return release(s, clamp(Math.abs(bell(r)) * (2.1 - 0.8 * P.skill), 0, 2)); }
  const p = P.inp ?? {}, side = s.back ? -1 : 1; if (D.st === 'pick' || D.st === 'aim') {
    if (p.l1 && k.jump) { Object.assign(D, { type: 'four', u: 2.4, v: 0.6 }); return release(s, 0); } if (p.l1 && k.circle) return award(s, 'Walked on purpose'); if (k.r3) return relief(s, true); if (p.l2 && (k.circle || k.tri || k.sq)) return pickoff(s, k.circle ? 1 : k.tri ? 2 : 3);
    const n = ICONS.indexOf(ICONS.find((q) => k[q])); D.u = clamp(D.u + (p.mx ?? 0) * side * 2.1 * dt, -1.9, 1.9); D.v = clamp(D.v + (p.my ?? 0) * 2.1 * dt, -1.8, 1.7); D.t += dt; D.bear = !!p.r2 && s.bears[F] > 0; const how = s.how.pitch;
    if (n >= 0 && !p.l1 && !p.l2 && (D.st === 'pick' || (n !== 0 && P.kit[n] !== D.type))) { D.type = P.kit[n]; D.st = 'aim'; D.t = 0; s.tell(P, 'tick'); return; } if (D.st !== 'aim') { if (s.t > 25) { D.type = P.kit[0]; release(s, 0.9); } return; }
    const pull = (p.ay ?? 0) < -0.6; if (how === 'analog' ? pull : how === 'pin' ? hyp(p.ax ?? 0, p.ay ?? 0) > 0.7 : k.jump) { D.st = 'go'; D.t = 0; D.n = 0; D.miss = 0; D.pw = 0; s.tell(P, 'tick'); if (how === 'classic') return release(s, clamp(Math.abs(bell(r)) * 0.9, 0, 1.3)); } else if (s.t > 30) return release(s, 1); return;
  }
  D.t += dt; const how = s.how.pitch, t = D.t; if (how === 'pulse') { if (k.jump && t > 0.12) return release(s, pulse(t)); if (t > 6) return release(s, 1); }
  else if (how === 'meter') { const x = meterAt(D); if (!D.pw) { if (k.jump && t > 0.1) { D.pw = clamp(x, 0.2, 1); D.top = t; s.tell(P, 'tick'); } else if (t > 1.7) return release(s, 1.2, 0.6); } else if (k.jump) return release(s, clamp(Math.abs(x - 0.12) * 6.5, 0, 1.5), D.pw); else if (x <= 0) return release(s, 1.1, D.pw); }
  else if (how === 'analog') { const p = P.inp ?? {}; if ((p.ay ?? 0) > 0.6) return release(s, clamp(Math.abs(t / 0.75 - 1) * 2 + Math.abs(p.ax ?? 0) * 0.7, 0, 1.5)); if (t > 2.4 || (hyp(p.ax ?? 0, p.ay ?? 0) < 0.3 && t > 0.25)) { D.off = (D.off ?? 0) + dt; if (D.off > 0.14) return release(s, 1.2); } else D.off = 0; }
  else { const p = P.inp ?? {}, S = SHAPES[D.type], m = hyp(p.ax ?? 0, p.ay ?? 0); if (m > 0.6) { const a = (Math.atan2(p.ay, p.ax) * 180) / Math.PI, d = Math.abs(((a - S[D.n] + 540) % 360) - 180); if (d < 32) { D.n++; s.tell(P, 'tick'); if (D.n >= S.length) return release(s, clamp(Math.abs(t - 0.28 * S.length) * 0.9 + D.miss * 0.5, 0, 1.4)); } else if (d > 120 && D.n > 0) D.miss += dt; } if (t > 3) return release(s, 1.3); }
}
export const pulse = (t) => 0.5 + 0.5 * Math.cos(t * 5.4), meterAt = (D) => (D.pw ? Math.max(0, D.pw - (D.t - D.top) / 0.72) : D.t < 0.85 ? D.t / 0.85 : Math.max(0, 1.7 - D.t / 0.85 + 0.3) > 1 ? 1 : Math.max(0, 2 - D.t / 0.85));
/** What a thinking pitcher throws now. */
function pickPitch(s, P) {
  const r = s.rng, ahead = s.strikes - s.balls, k = P.skill, waste = s.strikes === 2 && s.balls < 3 && r.chance(0.35 + 0.35 * k), must = s.balls === 3, type = must && r.chance(0.65) ? 'four' : r.chance(ahead > 0 ? 0.36 : 0.52) ? 'four' : r.pick(P.kit.slice(1)), edge = must ? 1 : 1.5 - 0.12 * k, brk = PITCHES[type]; let u = (r.chance(0.5) ? 1 : -1) * r.range(0.25, edge), v = brk.drop > 0.3 ? -r.range(0.2, 1.25) : r.range(-1.05, 1.05); if (waste) { if (r.chance(0.5)) v = brk.drop > 0.3 ? -1.45 : 1.4; else u = Math.sign(u) * 1.45; }
  return { at: r.range(1.2, 2.2), d: { type, u, v, bear: s.bears[1 - s.bat] > 0 && s.strikes === 2 && r.chance(0.4) } };
}
/** The ball leaves the hand. e: how badly it was delivered, 0 to about 1.5; pw: how much of the speed. */
function release(s, e, pw = 1) {
  const F = 1 - s.bat, P = armOf(s, F), D = s.del, T = PITCHES[D.type || 'four'], r = s.rng, a = r.next() * Math.PI * 2, par = parOf(s, D.type || 'four'), tired = clamp(0.5 - P.gas, 0, 0.5) * 2, hang = T.drop > 0.3 || Math.abs(T.side) > 0.7 ? clamp((e - 0.8) * 0.9 + tired * 0.35 * r.next(), 0, 0.7) : 0; let u = D.u + Math.cos(a) * par * e * 1.5, v = D.v + Math.sin(a) * par * e * 1.5; if (hang) { u *= 1 - hang * 0.6; v = lerp(v, 0.15, hang); }
  const mph = T.mph * P.S.dash ** 0.12 * (0.86 + 0.14 * pw) * (1 - 0.05 * tired) + (D.bear ? 2 : 0) + bell(r) * 1.1, time = 55 / (mph * 1.467 * 0.93) / paceOf(s); if (D.bear) s.bears[F]--; s.pitch = { type: D.type || 'four', u, v, au: D.u, av: D.v, mph, T: time, t: -WIND, side: T.side * (1 - hang), drop: T.drop * (1 - hang), good: e < 0.35, hang: hang > 0.25 }; s.play = 'pitch'; s.t = 0; s.batter.swung = null; P.wound = s.time; spend(P, 0.0095); /* a pitch costs the arm, and the tank is spent the same way all game */ P.stat.np++; P.thrown[s.pitch.type] = (P.thrown[s.pitch.type] ?? 0) + 1; s.tell(P, 'swing', { heavy: e < 0.35 });
  for (const q of s.runs) if (q.b.human < 0 && !q.steal && q.from < 3 && !s.runs.some((z) => z.from === q.from + 1) && s.outs < 2 + (s.strikes < 2) && r.chance(clamp((q.b.S.speed - 0.85) * 0.12 + 0.012, 0, 0.09))) q.steal = true; for (const q of s.runs) if (q.steal) { q.goal = q.from + 1; q.p += q.lead / 90; q.early = false; } s.batter.mind.park = null;
}
/** Leads, steals and calling runners back, by the first player of the side at bat. */
function leads(s) { const c = s.batter.human >= 0 ? s.batter : null; if (!c || !s.runs.length) return; const p = c.inp ?? {}, k = c.tap; if (k.l2) { for (const r of [...s.runs].sort((a, b) => b.from - a.from)) if (r.from < 3 && !s.runs.some((q) => q.from === r.from + 1 && !q.steal)) r.steal = !r.steal; s.say(c, s.runs.some((r) => r.steal) ? 'Steal!' : 'Stay', '#ffd21f'); } void p; if (k.l1) { for (const r of s.runs) r.lead = Math.min(18, r.lead + 2); s.tell(c, 'tick'); } if (k.r1) for (const r of s.runs) { r.lead = Math.max(3, r.lead - 3); r.steal = false; } }
function pickoff(s, k) { const r = s.runs.find((q) => q.from === k), P = armOf(s, 1 - s.bat); if (!r) return; P.threw = s.time; s.t = 0; s.tell(P, 'swing', {}); if (s.rng.chance(clamp((r.lead - 9) * 0.05 + (r.steal ? 0.25 : 0), 0.01, 0.6))) { out(s, r, `Picked off ${BASE[k]}!`, P); s.play = 'dead'; s.t = 0; s.fresh = false; } else { r.lead = Math.max(4, r.lead - 4); r.steal = false; call(s, 'Back in time', '#7fdcff', 1.1); } }
/** Between innings the tired make way for the rested, and a rested starter comes back for a close one. A player's own bird and anybody sent off stay. */
function roster(s) {
  if (!s.reserves) return; const late = s.inning >= s.innings && Math.abs(s.goals[0] - s.goals[1]) <= 1;
  for (const t of [0, 1]) for (const b of [...s.side[t]].filter((q) => !q.out && q.human < 0 && q.owner < 0 && !q.solo).sort((a, c) => energyOf(a) - energyOf(c))) { const row = autoPick(s, t, b, late); if (row && swapIn(s, t, b, row)) break; }   /* a player keeps their own bird */
}
/** One bird off, one on: a stand-in is measured the first time it plays, and only then. */
function swapIn(s, t, b, row) {
  if (!b || b.human >= 0 || b.owner >= 0 || b.solo || b.out) return false;   /* a player's own bird stays */
  const fresh = row.fresh === true;
  if (!rotate(s, t, b, row)) return false;
  if (fresh) { b.ath = parkBuild({ ...b, at: b.position }); b.gait = bodyGait(b.ath); b.S.speed *= b.gait.top; b.S.accel *= b.gait.first; b.S.reach *= b.ath.reach; }
  b.gas = energyOf(b); b.kit = armoury(s.rng); b.pitched = false; b.mind.park = null;
  return true;
}
/** Where a fielder may be changed: a walk to the plate or a dead ball, never while it is in play and never over a call to measure. */
export const canSub = (s) => !!s?.reserves && (s.play === 'walk' || (s.play === 'dead' && !(s.verdict && s.time < s.verdict.until)));
/** L2 at a stoppage: fresh legs for the tiredest fielder of their side, never for the bird in their hands. */
function freshLegs(s, b) {
  if (!canSub(s) || !b || b.out) return false;
  const L = s.side[b.team].filter((q) => q !== b && !q.out && !q.solo && q.human < 0 && q.owner < 0).sort((p, q) => energyOf(p) - energyOf(q)), pick = (q) => { const r = choices(s, q.team, q)[0]; return r && energyOf(r) > energyOf(q) + 0.06 ? r : null; }, worst = L.find(pick);
  if (!worst) { call(s, 'Nobody fresher for that post', '#ff7a7a', 1.4); return false; }
  const row = pick(worst), was = playerLabel(worst, worst.position, 20), energy = Math.round(energyOf(row) * 100);
  if (!swapIn(s, worst.team, worst, row)) return false;
  call(s, `${playerLabel(worst, worst.position, 18)} in, ${energy}%`, '#7ff5c0', 2.4); note(s, 'sub', { b: worst.id, for: row.bird, forName: was });
  return true;
}
/** Somebody rested takes the mound; the two change places. */
function relief(s, asked) { const F = 1 - s.bat, P = armOf(s, F); if (s.clubs) return fromPen(s, F, P, asked); const b = s.side[F].filter((q) => q !== P && !q.pitched).sort((a, c) => c.S.dash * c.S.steady * c.gas - a.S.dash * a.S.steady * a.gas)[0]; if (!b) { if (asked) s.say(P, 'Nobody is rested', '#ff7a7a'); return; } const k = b.at; P.pitched = true; s.post[F].P = b.id; s.post[F][k] = P.id; s.arm[F] = b.id; give(s, userOf(s, F), b); s.del = null; call(s, `${playerLabel(b, 'P', 18)} in to pitch`, hue(s, F), 2.4); note(s, 'relief', { b: b.id }); reset(s); s.play = 'walk'; s.t = 0; }
/** In a league a rested pitcher comes in from the bullpen and takes the place of the tired one, in the batting order too. A player's own bird is never taken out. */
function fromPen(s, F, P, asked) {
  if (P.solo && P.human >= 0) { if (asked) s.say(P, 'The coach leaves you in', '#7fdcff'); return; }
  const L = s.pens[F].filter((p) => energyOf(p) > energyOf(P) + 0.05).sort((a, b) => energyOf(b) - energyOf(a)), p = L[0];
  if (!p) { if (asked) s.say(P, 'Nobody is left in the bullpen', '#ff7a7a'); return; }
  const energy = Math.round(energyOf(p) * 100);
  s.pens[F] = s.pens[F].filter((q) => q !== p); s.left.push({ team: F, bird: P.bird, stat: { ...P.stat } });
  Object.assign(P, { name: p.name, bird: p.bird, skill: p.skill, who: p.who, S: s.people[p.who].S, ath: p.ath, gait: p.gait, energy: energyOf(p), gas: energyOf(p), nerve: 0.5, thrown: {}, kit: armoury(s.rng), stat: Object.fromEntries(Object.keys(P.stat).map((k) => [k, 0])) });
  P.mind.park = null; s.del = null;
  call(s, `${playerLabel(P, P.position, 18)} in, ${energy}%`, hue(s, F), 2.6);
  note(s, 'relief', { b: P.id }); reset(s); s.play = 'walk'; s.t = 0;
}
/** The hitting marker: with the stick held, left where it was, in nine boxes, or not at all. */
function marker(s, B, dt) { const D = s.desk[B.human], p = B.inp ?? {}, x = p.mx ?? 0, y = p.my ?? 0, how = s.how.hit; if (how === 'zone') { const k = Math.min(1, 13 * dt); D.mu += (x * 1.35 - D.mu) * k; D.mv += (y * 1.35 - D.mv) * k; } else if (how === 'fixed') { D.mu = clamp(D.mu + x * 3.1 * dt, -1.4, 1.4); D.mv = clamp(D.mv + y * 3.1 * dt, -1.4, 1.4); } else if (how === 'big') { D.mu = Math.abs(x) > 0.4 ? Math.sign(x) * 0.67 : 0; D.mv = Math.abs(y) > 0.4 ? Math.sign(y) * 0.67 : 0; } else D.mu = D.mv = 0; }

// ---------- the pitch
function flight(s, dt) {
  const q = s.pitch, B = s.batter, o = s.ball, r = s.rng; q.t += dt; const P = armOf(s, 1 - s.bat); if (q.t < 0) { Object.assign(o, { x: P.x - 0.4, y: 2.2, z: P.z - 0.4 }); if (B.human >= 0) marker(s, B, dt); return; } const p = q.t / q.T; along(q, Math.min(p, 1.12), o); o.spin += dt * 26;
  if (B.human >= 0) { marker(s, B, dt); const k = B.tap, D = s.desk[B.human], kind = k.jump || B.flick === 'u' ? 'normal' : k.sq || B.flick === 'r' ? 'power' : k.circle || B.flick === 'l' ? 'contact' : ''; B.bunt = !!B.inp?.tri; if (kind && !B.swung && !B.bunt) swing(s, kind, D.mu, D.mv, LAG - (q.T - q.t) - (B.inp.ago ?? 0)); } else brain(s, B, q, r);
  if (p < 1) return; const w = B.swung; if (!q.met) {
    q.met = true; const half = Math.sign(q.u), hot = s.sit ? (half === s.sit ? 1 : -1) : 0; let h = null;
    if (B.bunt) { const D = B.human >= 0 ? s.desk[B.human] : { mu: q.u, mv: q.v }, d = hyp(q.u - D.mu, q.v - D.mv); q.swung = true; if (d < 1.15 && Math.abs(q.u) < 1.6) h = { ev: 18 + r.next() * 16 + d * 12, loft: -14 + bell(r) * 12 + (d > 0.8 ? 40 * r.next() : 0), way: (B.inp?.mx ?? 0) * 34 + bell(r) * 14 + (r.chance(0.3 + 0.2 * d) ? 60 * Math.sign(bell(r)) : 0), q: 0.2, bunt: true }; }
    else if (w) { q.swung = true; const how = B.human >= 0 ? s.how.hit : 'zone'; let du = q.u - w.u, dv = q.v - w.v; if (how === 'aim' || how === 'timing') { const m = B.inp ?? {}; du = bell(r) * 0.46 + Math.max(0, Math.abs(q.u) - 1) * Math.sign(q.u); dv = bell(r) * 0.46 + Math.max(0, Math.abs(q.v) - 1) * Math.sign(q.v); if (how === 'aim') { dv += (m.my ?? 0) * 0.14; w.push = (m.mx ?? 0) * 13; } } if (how === 'big') { du *= 0.62; dv *= 0.62; } h = strike(r, { kind: w.kind, du, dv, err: w.err, eye: eyeOf(B), muscle: B.S.dash, hot, mph: q.mph }); if (h && w.push) h.way += w.push; if (h?.perfect && how === 'big') { h.perfect = false; h.ev = Math.min(h.ev, 103); } w.du = du; w.dv = dv; w.hit = !!h; s.say(B, h?.perfect ? 'Perfect!' : Math.abs(w.err) < PERFECT ? 'Perfect timing' : Math.abs(w.err) < GOOD ? 'Good timing' : w.err < 0 ? 'Early' : 'Late', h?.perfect ? '#ffd21f' : Math.abs(w.err) < GOOD ? '#7ff5c0' : '#ffc9e3'); }
    if (h) return hit(s, h);
  }
  if (p < 1.1) return; decide(s, q);
}
function swing(s, kind, u, v, err) { const B = s.batter; B.swung = { t: s.time, kind, u, v, err }; s.tell(B, 'swing', { heavy: kind === 'power' }); }
/** A computer at bat: is it a strike, where will it be, and when. Better eyes chase less, and a slow pitch after a fast one fools everybody. */
function brain(s, B, q, r) {
  const k = B.skill, M = B.mind; if (!M.park) { const zone = Math.abs(q.u) < 1.1 && Math.abs(q.v) < 1.1, off = Math.max(Math.abs(q.u), Math.abs(q.v)) - 1, two = s.strikes === 2, want = zone ? (two ? 0.9 : 0.56 + 0.06 * (q.hang ? 3 : 0)) : clamp((two ? 0.52 : 0.36) - 0.22 * k - off * 0.75, 0.02, 1), last = M.last ?? 92, fool = clamp((last - q.mph) * -0.0022, -0.035, 0.035); M.park = { go: r.chance(want) && !(s.balls === 3 && !two && r.chance(0.6)), kind: two ? 'contact' : r.chance(0.16 + 0.12 * (B.S.dash > 1.1)) ? 'power' : 'normal', u: q.u + bell(r) * 0.8 * (1.16 - 0.2 * k) * (1 + Math.max(0, off)), v: q.v + bell(r) * 0.8 * (1.16 - 0.2 * k) * (1 + Math.max(0, off)) + q.drop * 0.1, err: bell(r) * 0.146 * (1.08 - 0.14 * k) + fool }; M.last = q.mph; const bunt = s.outs === 0 && s.runs.length === 1 && s.runs[0].from < 3 && B.S.dash < 0.95 && !two && r.chance(0.05); B.bunt = bunt; }
  const W = M.park; if (W.go && !B.swung && !B.bunt && q.T - q.t <= LAG - W.err) swing(s, W.kind, W.u, W.v, LAG - (q.T - q.t));
}
/** The umpire, who misses a close one now and then. Either side may ask to have it measured. */
function decide(s, q) {
  const o = s.ball, B = s.batter, really = Math.abs(q.u) <= 1.09 && Math.abs(q.v) <= 1.08, edge = Math.min(Math.abs(Math.abs(q.u) - 1.09), Math.abs(Math.abs(q.v) - 1.08)), wrong = !q.swung && edge < 0.17 && s.rng.chance(0.3 * (1 - edge / 0.17)); Object.assign(o, { vx: 0, vy: 0, vz: 0, y: 1.3, z: HOME - 2 });
  if (!q.swung && Math.abs(q.u + 2.55) < 0.42 && Math.abs(q.v) < 2) { B.kT = 0.8; s.tell(B, 'hurt'); return award(s, 'Hit by the pitch'); } const is = q.swung || really !== wrong; s.verdict = q.swung ? null : { is, really, by: is ? s.bat : 1 - s.bat, was: [s.strikes, s.balls], until: s.time + 2.2 }; const thief = s.runs.filter((r) => r.steal); tally(s, is, q);
  if (thief.length && s.outs < 3 && s.play === 'dead' && !s.fresh) { const C = s.birds[s.post[1 - s.bat].C]; Object.assign(s, { play: 'live', t: 0, hold: C, steal: true, landed: true, wide: true, quiet: 0, scored: 0, grab: 0, error: false, verdict: null }); PATHS.set(s, []); s.land = null; for (const b of fielders(s)) b.mind.late = s.time + 0.12 + 0.2 * (1 - b.skill); cover(s); give(s, userOf(s, 1 - s.bat), C); }
}
function tally(s, is, q) {
  const F = 1 - s.bat, P = armOf(s, F), B = s.batter; s.play = 'dead'; s.t = 0; if (is) { s.strikes++; s.tell(P, 'tick'); P.nerve = Math.min(1, P.nerve + 0.03); if (s.strikes >= 3) { B.stat.ab++; B.stat.so++; P.stat.k++; B.kT = 1.2; P.joyT = 1.0; s.bears[F] = Math.min(3, s.bears[F] + 1); out(s, null, q.swung ? 'Strikeout!' : 'Strike three, called!', P); note(s, 'k', { b: B.id, by: P.id, looking: !q.swung }); s.up[s.bat]++; s.fresh = true; } else { call(s, `${q.swung ? 'Swing and a miss. ' : ''}Strike ${s.strikes}`, '#ff7a7a', 1.1); note(s, 'strike', { by: P.id, type: q.type, mph: Math.round(q.mph), looking: !q.swung }); } }
  else { s.balls++; P.nerve = Math.max(0, P.nerve - 0.03); if (s.balls >= 4) award(s, 'Walk'); else { call(s, `Ball ${s.balls}`, '#7fdcff', 1.1); note(s, 'ball', { by: P.id }); } }
}
function award(s, why) { const B = s.batter; s.play = 'dead'; s.t = 0; s.wide = false; B.stat.bb++; armOf(s, 1 - s.bat).nerve = Math.max(0, armOf(s, 1 - s.bat).nerve - 0.08); call(s, why, '#7ff5c0'); note(s, 'walk', { b: B.id }); s.up[s.bat]++; s.fresh = true; const L = [1, 2, 3].map((k) => s.runs.find((r) => r.from === k)); for (let k = 3; k >= 1; k--) if (L[k - 1] && L.slice(0, k - 1).every(Boolean)) { L[k - 1].goal = k + 1; L[k - 1].free = true; } s.runs.push({ b: B, p: 0, goal: 1, from: 0, v: 0, lead: 8, color: B.color, free: true }); B.role = 'run'; s.batter = B; }
/** The zone is measured, and the pitch is counted again if the umpire was wrong. */
function check(s, t) {
  const V = s.verdict; s.verdict = null; if (V.is === V.really) { s.checks[t]--; call(s, 'Measured: the call stands', '#ffc9e3', 1.8); note(s, 'check', { team: t, right: false }); return; } call(s, `Overturned! It was a ${V.really ? 'strike' : 'ball'}`, '#ffd21f', 2); note(s, 'check', { team: t, right: true }); const [k, b] = V.was, F = 1 - s.bat, P = armOf(s, F), B = s.birds[V.b ?? s.batter.id];
  if (V.is && k === 2) { s.outs--; B.stat.ab--; B.stat.so--; P.stat.k--; P.stat.outs--; s.up[s.bat]--; s.fresh = false; } if (!V.is && b === 3) { s.runs = s.runs.filter((r) => r.b !== B); for (const r of s.runs) { r.goal = r.p = r.from; r.free = false; } B.stat.bb--; B.role = 'bat'; s.up[s.bat]--; s.fresh = false; } s.strikes = k; s.balls = b; tally(s, V.really, { ...s.pitch, swung: false }); s.t = -0.6; call(s, `Overturned! ${V.really ? 'Strike' : 'Ball'}`, '#ffd21f', 2);
}

// ---------- the ball in play
function hit(s, h) {
  const B = s.batter, o = s.ball, P = armOf(s, 1 - s.bat), r = s.rng; Object.assign(o, { x: -s.pitch.u * ZW * 0.6, y: clamp(ZY + s.pitch.v * ZH, 0.6, 3), z: HOME + 0.4 }); if (B.swung) { B.swung.hit = true; B.swung.cx = o.x; B.swung.cy = o.y; B.swung.cz = o.z; } launch(o, h); s.tell(B, 'crack', { q: h.q }); s.mark('crack', o.x, o.y, o.z, { q: h.q }); s.mark('pow', o.x, o.y, o.z, { color: B.color }); if (h.perfect) s.tell(B, 'boost', { tier: 1 });
  if (Math.abs(h.way) > 72) { foul(s, h.bunt); return; } Object.assign(s, { play: 'live', t: 0, wide: true, hold: null, toss: null, landed: false, caught: false, homer: false, foul: false, fair: false, steal: false, error: false, quiet: 0, scored: 0, grab: 0, shot: { ev: h.ev, loft: h.loft, by: B.id, bunt: h.bunt, perfect: h.perfect }, verdict: null }); B.stat.ab++;
  for (const q of s.runs) if (!q.steal) q.p = Math.min(q.from + 0.98, q.p + (q.lead + 4) / 90); s.runs.push({ b: B, p: 0, goal: 1, from: 0, v: 0, wait: 0.45, color: B.color, bat: true }); B.role = 'run'; const path = predict(o); PATHS.set(s, path); const i = path.findIndex((p) => p.y < 0.3 && p.t > 0.05), d = path[Math.max(0, i)]; s.land = { x: d.x, z: d.z, t: d.t, up: Math.max(...path.slice(0, Math.max(1, i)).map((p) => p.y)) };
  s.pop = d.t > 1.9 && range(d) < 175 * FT && inFair(d) && s.outs < 2 && [1, 2].every((k) => s.runs.some((q) => q.from === k)); if (s.pop) call(s, 'Infield fly: the batter is out', '#ffd21f', 2);
  for (const b of fielders(s)) { b.mind.late = s.time + (POSTS[b.at][0] < 200 ? 0.38 : 0.7) + 0.16 * (1 - b.skill) + 0.1 * (1 - energyOf(b)) + r.next() * 0.06; b.mind.off = [bell(r), bell(r)].map((e) => e * 2.4 * (1.1 - b.skill)); b.mind.go = null; b.fumble = 0; } P.mind.late += 0.25; cover(s); note(s, 'hit', { b: B.id, ev: Math.round(h.ev), loft: Math.round(h.loft), way: Math.round(h.way), perfect: !!h.perfect });
}
function foul(s, bunt) { s.mark('foulTip', s.ball.x, s.ball.y ?? 1, s.ball.z); s.play = 'dead'; s.t = 0; s.wide = s.wide && !!s.landed; const B = s.batter; const bat = s.runs.find((r) => r.bat); if (bat) { s.runs.splice(s.runs.indexOf(bat), 1); B.stat.ab--; } B.role = 'bat'; for (const r of s.runs) { r.goal = r.p = r.from; r.steal = false; } if (bunt && s.strikes === 2) { B.stat.ab++; B.stat.so++; out(s, null, 'Bunted foul on two strikes: out', null); s.up[s.bat]++; s.fresh = true; return; } if (s.strikes < 2) s.strikes++; call(s, 'Foul ball', '#ffc9e3', 1.2); note(s, 'foul', { b: B.id }); }
/** Who goes for the ball, and who stands on which base. */
function cover(s) {
  const F = 1 - s.bat, path = PATHS.get(s) ?? [], o = s.ball, L = fielders(s), at = (k) => s.birds[s.post[F][k]]; let best = null; if (loose(s)) { for (const b of L) { b.eta = 99; const v = quick(b) * 0.88; for (const p of path) { if (p.t < s.t || p.y > catchCeil(b)) continue; const lag = Math.max(0, b.mind.late - s.time); if ((far(p, b) - 1) / v + lag <= p.t - s.t) { b.eta = p.t; b.aim = { x: p.x, z: p.z }; break; } } if (b.eta === 99) { const e = path.at(-1) ?? o; b.aim = { x: e.x, z: e.z }; b.eta = 10 + far(b, e) / v; } if (b.at === 'C' && range(o) > 14) b.eta += 0.4; if (!best || b.eta < best.eta - (b === s.chase ? -0.08 : 0)) best = b; } if (s.chase && best !== s.chase && s.chase.eta < best.eta + 0.12) best = s.chase; s.chase = best; } else s.chase = null;
  const busy = s.chase ?? s.hold, ask = { 1: ['1B', 'P', '2B'], 2: o.x < 0 ? ['SS', '2B', 'CF'] : ['2B', 'SS', 'CF'], 3: ['3B', 'SS', 'P'], 4: ['C', 'P', '1B'] }, used = new Set(busy ? [busy.id] : []); s.guard ??= {}; for (const k of [4, 1, 2, 3]) { const b = ask[k].map(at).find((q) => !used.has(q.id)); s.guard[k] = b.id; used.add(b.id); } const out = range(o) > 170 * FT; s.relay = out ? L.filter((b) => !used.has(b.id) && POSTS[b.at][0] < 200).sort((a, b) => far(a, o) - far(b, o))[0]?.id ?? -1 : -1;
}
function live(s, dt) {
  const o = s.ball, F = fielders(s), r = s.rng, user = userOf(s, 1 - s.bat); o.spin += dt * 14; if (s.play !== 'live') return;
  if ((s.tick = ((s.tick ?? 0) + 1) % 6) === 0 || s.t < 0.02) cover(s); const mine = s.hold ?? (s.toss ? s.birds[s.guard[s.toss.k]] : s.chase); if (user >= 0 && mine && s.time > (s.free ?? 0)) give(s, user, mine);
  for (const b of F) { if (b.stun > 0) { s.move(b, 0, 0, {}, dt, { jump: false, dash: false }); continue; } if (b.human >= 0 && b.tap.l2 && !s.hold) { const q = F.filter((e) => e.human < 0).sort((a, c) => far(a, o) - far(c, o))[0]; if (q) { give(s, b.human, q); s.free = s.time + 1.5; } } const p = b.inp ?? {}, own = b.human >= 0 && hyp(p.mx ?? 0, p.my ?? 0) > 0.25; let w = own ? { x: p.wx, z: p.wz } : think(s, b); if (b.human >= 0 && !s.hold) { if (b.tap.r2 && b.dive <= 0) lunge(s, b, own ? w : null); if (b.tap.r1 && b.grounded) { b.vy = 8.6; b.grounded = false; b.jumpT = 0.7; } } s.move(b, w.x, w.z, {}, dt, { max: (quick(b) / (9 * b.S.speed)) * (s.hold === b ? 0.85 : 1) * hustle(b, loose(s) && !s.hold && (b === s.chase || b.id === s.relay), dt), jump: false, dash: false, push: 0.5 }); }
  for (const b of s.side[s.bat]) if (b.role !== 'run') walk(s, b, dt);
  runners(s, dt); if (s.play !== 'live') return;
  if (s.toss) thrown(s, dt); else if (s.hold) held(s, s.hold, dt); else {
    const was = s.landed, touch = fall(o, dt); if (touch && !s.landed) { s.landed = true; if (!inFair(o)) return foul(s, s.shot?.bunt); if (range(o) > LEG) s.fair = true; if (s.pop) { const q = s.runs.find((e) => e.bat); if (q) out(s, q, 'Infield fly', null); } } void was;
    if (s.landed && !s.fair && !s.steal) { if (range(o) > LEG) s.fair = true; if (!s.fair && !inFair(o)) return foul(s, s.shot?.bunt); }
    if (o.gone && !s.homer) { if (!s.landed && !o.kept && Math.abs(bearing(o)) <= Math.PI / 4) { s.homer = true; const B = s.birds[s.shot.by]; for (const q of s.runs) { q.goal = 4; q.own = true; } call(s, s.runs.length === 4 ? 'GRAND SLAM!' : 'HOME RUN!', '#ffd21f', 3.4); s.mark('boom', o.x, o.y, o.z, { color: B.color }); s.tell(B, 'boost', { tier: 2 }); note(s, 'homer', { b: B.id, feet: Math.round(range(PATHS.get(s).find((p) => p.y < 0.3 && p.t > 1) ?? o) / FT), on: s.runs.length }); cue(s, B, s.runs.length === 4 ? 'GRAND SLAM!' : 'HOME RUN!', { sub: B.name, pre: Math.min(4.6, s.t + 0.5), post: 0.7, wait: 1.1, rate: 0.85 }); } else if (!s.landed) return foul(s); else { call(s, 'Over the wall on a bounce: two bases', '#ffd21f', 2); for (const q of s.runs) { q.p = q.goal = Math.min(4, q.from + 2); if (q.goal === 4) run(s, q); } s.double = true; return end(s); } }
    if (!inFair(o) && !s.fair && (Math.abs(o.x) > 105 || o.z < HOME - 24) && !s.steal) return foul(s);
    if (!s.homer) for (const b of F) { if (b.fumble > s.time || b.stun > 0 || s.t < 0.12) continue; const d = far(b, o), diving = b.dive > 0, up = catchCeil(b) + b.y + (b.jumpT > 0 ? 0.6 : 0); if (d > (diving ? 2.8 : 1.15) * b.S.reach ** 0.5 || o.y > up) { if (b.human < 0 && b === s.chase && b.dive <= 0 && d < 3.6 && d > 1.7 && o.y < 2.4 && s.time > b.mind.late && b.eta > s.t + 0.25 && r.chance(0.12 * b.skill)) lunge(s, b, { x: (o.x - b.x) / d, z: (o.z - b.z) / d }); continue; }
      const v = hyp(o.vx, o.vz), hard = clamp((v - 26) / 40, 0, 1), miss = (s.landed ? 0.012 + 0.1 * hard : 0.004 + 0.03 * hard) * (1.7 - b.skill) * (diving ? 5 : 1) / b.S.reach ** 0.5; if (r.chance(miss)) { b.fumble = s.time + 0.8; o.vx *= 0.25; o.vz *= 0.25; o.vy = 2; o.lift = 0; o.kept = true; if (!diving && !s.landed) s.error = true; if (!diving && s.landed && hard < 0.5) s.error = true; if (s.error) { s.errors[b.team]++; call(s, 'Bobbled!', '#ffc9e3', 1); note(s, 'error', { b: b.id }); } s.landed = true; PATHS.set(s, predict(o).map((p) => ({ ...p, t: p.t + s.t }))); continue; } catches(s, b); break; }
  }
  if (s.play === 'live') quiet(s, dt);
}
function lunge(s, b, w) { const k = w ? hyp(w.x, w.z) || 1 : 1, x = w ? w.x / k : Math.sin(b.psi), z = w ? w.z / k : Math.cos(b.psi); b.dive = 0.42; b.vx = x * 15; b.vz = z * 15; b.psi = Math.atan2(x, z); s.tell(b, 'dash'); }
function catches(s, b) {
  const o = s.ball, fly = !s.landed; s.hold = b; s.grab = 0; s.chase = null; b.catchT = 0.36; b.catchK = fly ? 'fly' : 'ground'; b.mind.go = null; b.mind.late = s.time + (b.dive > 0 ? 0.75 : 0.32) - 0.12 * b.skill; if (b.dive > 0) { b.stun = b.human >= 0 ? 0.35 : 0.5; s.say(b, 'What a dive!', '#ffd21f'); } o.lift = 0; o.vx = o.vy = o.vz = 0; s.tell(b, 'tick'); s.mark('spat', o.x, o.y, o.z, { color: '#ffffff' }); give(s, userOf(s, 1 - s.bat), b); if (!fly) { if (inFair(o)) s.fair = true; else if (!s.fair) return foul(s); }
  if (fly) { const q = s.runs.find((e) => e.bat); s.landed = true; s.caught = true; for (const e of s.runs) if (!e.bat) { e.back = e.p > e.from + 0.02; e.goal = e.from; e.own = false; } if (q) out(s, q, `${b.name} catches it!`, b); note(s, 'caught', { b: b.id, dive: b.dive > 0 }); }
  cover(s);
}
/** Whoever has the ball: touches the base or the runner, or throws. */
function held(s, b, dt) {
  const o = s.ball; Object.assign(o, { x: b.x - Math.cos(b.psi) * 0.5, y: b.y + 1.9, z: b.z + Math.sin(b.psi) * 0.5 }); s.grab += dt; tagging(s, b); if (s.play !== 'live' || s.hold !== b || s.homer) return; const k = b.tap, how = s.how.arm; if (b.human >= 0) {
    const pick = how === 'stick' ? { r: 1, u: 2, l: 3, d: 4 }[b.flick] ?? 0 : k.circle ? 1 : k.tri ? 2 : k.sq ? 3 : k.jump ? 4 : 0; if (k.l1 && s.relay >= 0) return toss(s, b, 5, 0.1); if (how === 'aim') { if (pick && !b.load) b.load = { k: pick, t: 0 }; if (b.load) { const key = { 1: 'circle', 2: 'tri', 3: 'sq', 4: 'jump' }[b.load.k]; b.load.t += dt; if (!b.inp?.[key] || b.load.t > 0.9) { const x = b.load.t / 0.6, e = x > 0.5 && x < 0.85 ? 0 : x <= 0.5 ? (0.5 - x) * 0.9 : (x - 0.85) * 2.6; if (!e) s.say(b, 'On the money', '#7ff5c0'); const to = b.load.k; b.load = null; return toss(s, b, to, e, x < 0.3 ? 0.82 : 1); } } } else if (pick) return toss(s, b, pick, Math.abs(bell(s.rng)) * 0.35); return; }
  if (s.time < b.mind.late || b.stun > 0) return; const to = choose(s, b), g = to === 5 ? s.birds[s.relay] : s.birds[s.guard[to]]; if (to > 0 && to < 5 && far(g, BASES[to]) / quick(g) > throwT(far(BASES[to], b), b) + 0.05 && s.grab < 2.5) return; if (to > 0) toss(s, b, to, clamp(Math.abs(bell(s.rng)) * (0.95 - 0.7 * b.skill) - 0.14, 0, 1));
}
/** Which base a clever fielder throws to: the furthest runner it can still get, otherwise back to the infield. 0: keep it, or run there. */
function choose(s, b) {
  let best = 0, top = -1; for (const r of s.runs) { const back = r.back && r.p > r.from, k = back ? r.from : Math.ceil(r.p + 1e-6) || 1; if (!moving(r) && !back) continue; if (k < 1 || k > 4 || (r.goal < k && !back)) continue; const left = (Math.abs((back ? r.from : k) - r.p) * LEG) / Math.max(7, quick(r.b)), T = throwT(far(BASES[k % 4 || 4], b), b) + (forced(s, r) || back ? 0.08 : 0.32); if (far(BASES[k % 4 || 4], b) < 3.2 && s.guard[k] !== undefined) { b.mind.go = k; return 0; } if (T < left + 0.03) { const w = k + (forced(s, r) ? 0.5 : 0) + (s.outs === 2 && forced(s, r) ? (left - T) * 4 : 0); if (w > top) { top = w; best = k; } } } b.mind.go = null; if (best) return best;
  if (range(b) > 165 * FT) return s.relay >= 0 && far(b, s.birds[s.relay]) > 8 ? 5 : 2; const lead = s.runs.filter(moving).sort((p, q) => q.p - p.p)[0]; if (lead && s.grab > 0.9) return clamp(Math.ceil(lead.p + 1e-6), 1, 4); return 0;
}
function toss(s, b, k, e, zip = 1) { const o = s.ball, to = k === 5 ? s.birds[s.relay] : BASES[k], d = far(to, b), r = s.rng, a = r.next() * Math.PI * 2, off = e * (0.8 + d * 0.055) / b.S.steady ** 0.4; if (!d) return; s.hold = null; s.chase = null; s.toss = { k, by: b.id, to: k === 5 ? s.relay : s.guard[k], x: o.x, z: o.z, y: 2, tx: to.x + Math.cos(a) * off, tz: to.z + Math.sin(a) * off, t: 0, T: throwT(d, b) / zip }; b.threw = s.time; b.stat.a++; b.psi = Math.atan2(to.x - b.x, to.z - b.z); s.tell(b, 'swing', {}); }
function thrown(s, dt) { const q = s.toss, o = s.ball; q.t += dt; const p = Math.min(1, q.t / q.T); o.x = q.x + (q.tx - q.x) * p; o.z = q.z + (q.tz - q.z) * p; o.y = q.y + (1.6 - q.y) * p + 4 * p * (1 - p) * Math.min(6, q.T * q.T * 2.1); if (p < 1) return; const g = fielders(s).filter((b) => b.id !== q.by && b.stun <= 0).sort((a, b) => far(a, o) - far(b, o))[0]; s.toss = null; if (far(g, o) < 2.3 * g.S.reach ** 0.4) { s.hold = g; s.grab = 0; g.catchT = 0.28; g.catchK = 'throw'; g.mind.late = s.time + 0.3 - 0.14 * g.skill; g.mind.go = null; s.tell(g, 'tick'); give(s, userOf(s, 1 - s.bat), g); cover(s); } else { const T = q.T || 0.5; Object.assign(o, { vx: ((q.tx - q.x) / T) * 0.45, vz: ((q.tz - q.z) / T) * 0.45, vy: 0, lift: 0, kept: true, gone: false }); s.fair = true; PATHS.set(s, predict(o).map((e) => ({ ...e, t: e.t + s.t }))); s.error = true; s.errors[1 - s.bat]++; call(s, 'It gets away!', '#ffc9e3', 1.2); note(s, 'wild', { b: q.by }); cover(s); } }
/** Force at the base, a runner who left too early, or a tag. */
function tagging(s, b) {
  for (const r of [...s.runs]) { if (s.homer || r.free) continue; const w = r.b, next = r.from + 1; if (forced(s, r) && r.p < next - 1e-4 && far(b, BASES[next]) < 1.35) { out(s, r, `Out at ${BASE[next]}!`, b, true); if (s.outs >= 3) return; continue; } if (r.back && r.p > r.from + 1e-3 && far(b, BASES[r.from]) < 1.35) { out(s, r, 'Doubled off!', b); if (s.outs >= 3) return; continue; } if (Math.abs(r.p - Math.round(r.p)) > 0.015 && far(b, w) < 1.5 * b.S.reach ** 0.4 && b.stun <= 0) { b.tagT = 0.34; out(s, r, r.steal ? 'Caught stealing!' : 'Tagged out!', b, r.bat && r.p < 1); if (s.outs >= 3) return; } }
}
const goes = (x, z, b, near = 0.15) => { const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz); return d < near ? { x: 0, z: 0 } : { x: (dx / d) * Math.min(1, d / 0.9), z: (dz / d) * Math.min(1, d / 0.9) }; };
/** Where a fielder goes on its own. */
function think(s, b) {
  const o = s.ball; if (s.homer) return { x: 0, z: 0 }; if (s.hold === b) { const k = b.mind.go; if (k) return goes(BASES[k].x, BASES[k].z, b, 0.2); const r = s.runs.find((e) => moving(e) && far(e.b, b) < 7); return r && s.grab > 0.5 ? goes(r.b.x, r.b.z, b) : { x: 0, z: 0 }; }
  if (s.toss && s.toss.to === b.id) return goes(s.toss.tx, s.toss.tz, b); if (s.time < b.mind.late) return { x: 0, z: 0 }; if (b === s.chase) { const wild = b.human >= 0 ? 0 : clamp((b.eta - s.t) * 0.7, 0, 1) * (s.landed ? 0 : 1); if (far(b, o) < 5 && s.landed) return goes(o.x + o.vx * 0.12, o.z + o.vz * 0.12, b, 0.1); const A = b.aim ?? o; return goes(A.x + b.mind.off[0] * wild, A.z + b.mind.off[1] * wild, b, 0.1); }
  for (const k of [1, 2, 3, 4]) if (s.guard?.[k] === b.id) return goes(BASES[k].x, BASES[k].z, b); if (s.relay === b.id) return goes(o.x * 0.5, HOME + (o.z - HOME) * 0.55, b, 1); const a = s.chase?.aim ?? o; return POSTS[b.at][0] > 200 ? goes(lerp(b.spot.x, a.x, 0.45), lerp(b.spot.z, a.z, 0.3), b, 2) : goes(b.spot.x, b.spot.z, b, 1);
}
/** One runner a step further. Going back counts too. */
function trot(s, r, dt) {
  if (r.wait > 0) { r.wait -= dt; r.b.speed = 0; return; } const b = r.b, dir = Math.sign(r.goal - r.p), extra = moving(r) && (r.goal > r.from + 1 || r.steal || r.own), top = quick(b) * (s.homer || r.free ? 0.72 : 1) * hustle(b, extra, dt), left = Math.abs(r.goal - r.p); r.v = left > 1e-6 ? Math.min(top, Math.max(3, r.v) + 22 * (b.S.accel ?? 1) * dt) : 0; if (left > 1e-6) { const step = (r.v * dt) / LEG; if (left <= step) { r.p = r.goal; r.v = 0; } else r.p += dir * step; } if (r.back && r.p <= r.from + 1e-4) r.back = false;
  const w = on(Math.min(r.p, 3.999)), dx = w.x - b.x, dz = w.z - b.z, k = hyp(dx, dz) > 2.5 ? Math.min(1, 10 * dt) : 1; b.x += dx * k; b.z += dz * k; b.y = 0; b.vx = b.vz = 0; b.grounded = true; b.speed = r.v; b.stride += (r.v * dt) / stepOf(r.v); b.psi = r.v ? w.psi + (dir < 0 ? Math.PI : 0) : w.psi;
}
function run(s, r) { const B = r.b; s.runs.splice(s.runs.indexOf(r), 1); s.goals[s.bat]++; s.scored = (s.scored ?? 0) + 1; B.stat.r++; armOf(s, 1 - s.bat).stat.er++; armOf(s, 1 - s.bat).nerve = Math.max(0, armOf(s, 1 - s.bat).nerve - 0.05); if (s.shot && !s.steal) s.birds[s.shot.by].stat.rbi++; B.role = 'bench'; s.tell(B, 'lap', {}); s.mark('yum', 0, 1.5, HOME, { color: r.color }); if (!s.homer) call(s, `${sideName(s, s.bat)} score!`, hue(s, s.bat), 1.6); note(s, 'run', { b: B.id, goals: [...s.goals] }); }
/** Runners who are not told anything do what a sensible one would. */
function runners(s, dt) {
  const boss = s.batter.human >= 0 ? s.batter : s.side[s.bat].find((b) => b.human >= 0), p = boss?.inp ?? {}, k = boss?.tap ?? {}, L = [...s.runs].sort((a, b) => b.p - a.p); if (boss && !s.homer) {
    if (k.l1) for (const r of L) { r.own = true; r.goal = Math.min(4, Math.floor(r.p + 1e-6) + 1); } if (k.r1) for (const r of L) { if (forced(s, r) && r.p < r.from + 1) continue; r.own = true; r.goal = Math.floor(r.p + 1e-6); } if (k.r2) for (const r of L) { r.own = true; r.goal = r.p; }
    const to = k.circle ? 1 : k.tri ? 2 : k.sq ? 3 : k.jump ? 4 : 0; if (to) { const way = hyp(p.mx ?? 0, p.my ?? 0) > 0.5 ? (Math.abs(p.mx) > Math.abs(p.my) ? (p.mx > 0 ? 1 : 3) : p.my > 0 ? 2 : 0) : -1, r = L.filter((q) => q.goal < 4 || q.p < 4).sort((a, b) => (way >= 0 ? Math.abs(Math.round(a.p) - way) - Math.abs(Math.round(b.p) - way) : Math.abs(a.p - to + 0.6) - Math.abs(b.p - to + 0.6)))[0]; if (r) { r.own = true; r.goal = to; } } }
  for (const r of L) {
    if (!r.own && !r.free && !s.homer) { const must = forced(s, r), air = !s.landed && !s.hold; if (r.bat) { if (r.goal < 1) r.goal = 1; } else if (air && s.land && s.shot && s.shot.loft > 9 && s.land.t > 1.1) { const sure = (s.chase?.eta ?? 99) < s.land.t + 0.3; r.goal = r.from === 3 && s.outs < 2 && range(s.land) > 200 * FT ? 3 : s.outs === 2 ? r.from + 1 : r.from + (sure ? (range(s.land) > 200 * FT ? 0.3 : 0.12) : 0.55); } else if (must && r.goal < r.from + 1) r.goal = r.from + 1; else if (!r.back && Math.abs(r.goal - Math.round(r.goal)) > 1e-4) r.goal = s.caught ? r.from : r.from + (dare(s, r, r.from + 1) ? 1 : 0);
      const ahead = L.some((q) => q !== r && s.runs.includes(q) && q.p >= r.p && q.goal <= r.goal + 1 && q.goal < 4 && Math.abs(q.goal - r.goal - 1) < 0.5); if (!air && !r.back && Number.isInteger(r.goal) && r.goal < 4 && r.p > r.goal - 0.32 && !ahead && !(s.steal && r.p >= r.goal) && dare(s, r, r.goal + 1)) r.goal++; }
    else if (s.homer) r.goal = 4; const was = r.p; trot(s, r, dt); if (was < 1 && r.p >= 1 && r.bat) s.tell(r.b, 'tick'); if (r.p >= 4) run(s, r);
  }
  for (const r of s.runs) { const q = s.runs.find((e) => e !== r && e.p < r.p && e.goal === r.goal && !moving(e) && !moving(r)); if (q && Math.abs(q.p - r.p) < 0.01) q.goal = Math.max(0, r.goal - 1); }
}
/** Is there time for one more base? */
function dare(s, r, k) { if (k > 4) return false; const z = BASES[k], o = s.ball, F = fielders(s), left = ((k - r.p) * LEG) / quick(r.b); let T; if (s.toss) T = s.toss.T - s.toss.t + 0.35 + throwT(hyp(z.x - s.toss.tx, z.z - s.toss.tz)); else if (s.hold) T = Math.max(0, s.hold.mind.late - s.time) + 0.18 + throwT(far(z, s.hold), s.hold); else { const e = s.chase?.eta ?? 3; const q = s.chase?.aim ?? o; T = Math.max(0, e - s.t) + 0.55 + throwT(hyp(z.x - q.x, z.z - q.z), F[0]); if (range(o) > 170 * FT) T += 0.35; } return left < T * (0.88 + 0.14 * r.b.skill) - (k === 4 ? 0 : 0.12); }
function out(s, r, text, by, force = false) { s.outs++; armOf(s, 1 - s.bat).stat.outs++; if (r) { s.runs.splice(s.runs.indexOf(r), 1); r.b.role = 'bench'; s.tell(r.b, 'hurt'); s.mark('poof', r.b.x, 1.6, r.b.z, { color: r.b.color }); if (r.bat) s.gone = true; if (s.outs >= 3 && s.play === 'live' && (force || (r.bat && r.p < 1)) && s.scored) { s.goals[s.bat] -= s.scored; s.scored = 0; } } const two = s.play === 'live' && (s.downs = (s.downs ?? 0) + 1) === 2; call(s, two ? 'Double play!' : text, two ? '#ffd21f' : '#ff7a7a', 1.8); note(s, two ? 'double' : 'out', { by: by?.id, b: r?.b.id, outs: s.outs, text }); }
function quiet(s, dt) { const still = (s.homer ? !s.runs.length : (s.hold && !s.runs.some(moving)) || !s.runs.length); s.quiet = still ? s.quiet + dt : 0; if (s.outs >= 3 || s.quiet > (s.hold && range(s.hold) < 170 * FT ? 0.55 : 1.1) || s.t > 28) end(s); }
function end(s) {
  const B = s.steal ? null : s.birds[s.shot.by], me = B && s.runs.find((r) => r.b === B), n = s.homer ? 4 : me ? Math.round(me.p) : 0; if (B && (s.homer || (me && n > 0)) && !s.downs) { if (!s.error) { B.stat.h++; s.hits[s.bat]++; if (n === 2) B.stat.d++; if (n === 3) B.stat.tr++; if (n === 4) B.stat.hr++; if (n > 1 && n < 4) call(s, n === 2 ? 'Double!' : 'Triple!', '#ffd21f', 1.6); note(s, 'base', { b: B.id, n }); } } if (s.steal) for (const r of s.runs) if (r.steal && r.p > r.from) { r.b.stat.sb++; note(s, 'steal', { b: r.b.id }); }
  s.downs = 0; s.gone = false; s.play = 'dead'; s.t = 0; if (!s.steal) { s.up[s.bat]++; s.fresh = true; } for (const r of s.runs) { r.p = r.goal = clamp(Math.round(r.p), 1, 3); r.steal = r.bat = r.free = false; }   // two on one base: the one behind goes back
  const used = new Set(); for (const r of [...s.runs].sort((a, b) => b.p - a.p)) { while (used.has(r.p) && r.p > 1) r.p--; used.add(r.p); r.goal = r.p; }
}
function dead(s, dt) {
  const V = s.verdict; if (V && s.time < V.until && s.outs < 4) { for (const b of s.birds) if (b.human >= 0 && b.team === V.by && (b.tap.pad || b.tap.r3) && s.checks[V.by] > 0) { V.b = s.batter.id; check(s, V.by); break; } if (s.verdict && !seats(s, V.by).length && s.checks[V.by] > 0 && !V.seen && s.t > 0.5) { V.seen = true; if (V.is !== V.really && s.rng.chance(0.35 + 0.5 * (s.skill ?? 0.5))) { V.b = s.batter.id; check(s, V.by); } } }
  if (s.homer || s.wide) { if (loose(s)) fall(s.ball, dt); } for (const b of s.birds) if (b.role !== 'run') { if (s.wide) s.move(b, 0, 0, {}, dt, { jump: false, dash: false }); else walk(s, b, dt); } for (const r of [...s.runs]) { trot(s, r, dt); if (r.p >= 4) run(s, r); }
  const wait = s.wide ? 1.5 : s.verdict && seats(s, s.verdict.by).length && s.checks[s.verdict.by] > 0 ? 1.7 : 0.95; if (s.t < wait || s.runs.some((r) => r.free && moving(r) && s.t < 6)) return; for (const r of s.runs) if (r.free) { r.free = false; r.from = Math.round(r.p); } after(s);
}
function after(s) {
  s.scored = 0; const N = s.innings, walkOff = s.bat === 1 && s.inning >= N && s.goals[1] > s.goals[0]; if (walkOff) { s.lines[1].push(s.goals[1] - s.half0[1]); s.finished = true; call(s, 'Walk-off win!', hue(s, 1), 3); note(s, 'over', { goals: [...s.goals] }); return; }
  if (s.outs >= 3) { s.lines[s.bat].push(s.goals[s.bat] - s.half0[s.bat]); const F = armOf(s, 1 - s.bat); F.nerve = lerp(F.nerve, 0.6, 0.5); if (s.bat === 0) { if (s.inning >= N && s.goals[1] > s.goals[0]) { s.finished = true; note(s, 'over', { goals: [...s.goals] }); return; } s.bat = 1; } else { if (s.inning >= N && s.goals[0] !== s.goals[1]) { s.finished = true; note(s, 'over', { goals: [...s.goals] }); return; } s.bat = 0; s.inning++; if (s.inning > N) s.checks = s.checks.map((c) => Math.max(1, c)); if (s.inning > N + 12) { s.finished = true; return; } } return half(s); }
  const P = armOf(s, 1 - s.bat); if (P.human < 0 && !seats(s, 1 - s.bat).length && P.gas < 0.22 && s.fresh) relief(s); if (s.fresh) { s.fresh = false; next(s); } else { reset(s); s.play = 'sign'; s.t = 0; s.batter.swung = null; }
}
export const SEEING = { full: ['Place and timing', 'Shows where the pitch will cross, ball or strike, and when to swing'], break: ['Follow the break', 'The mark starts where the pitch seems to go and moves as it breaks'], off: ['Nothing', 'Only the ball, as in the real thing'] };
/** What the batter is shown of the pitch in the air. u, v: where it will cross (null before it leaves the hand). left: 1 when the ring starts to close, 0 when it is time to swing. wait: seconds until then. now: swing. */
export function cueOf(s) {
  const q = s.pitch, how = s.how.see; if (!q || s.play !== 'pitch' || how === 'off') return null; const early = 0.4, best = q.T - LAG, wait = best - q.t; if (q.t < -early || q.t > q.T) return null; const p = clamp(q.t / q.T, 0, 1), k = how === 'break' ? (1 - p) ** 2 : 0, out = q.t >= 0, u = q.u - q.side * k, v = q.v + q.drop * k;
  return { u: out ? u : null, v: out ? v : null, strike: Math.abs(u) <= 1.09 && Math.abs(v) <= 1.08, sure: how === 'full', left: clamp(wait / (best + early), 0, 1), wait, now: Math.abs(wait) < GOOD, late: wait < -GOOD };
}
export const HITTING = { zone: ['Zone', 'The stick is the marker. Let go and it springs back'], fixed: ['Fixed zone', 'The marker stays where you leave it'], big: ['Big zone', 'Nine boxes. Easier, but no perfect hits'], aim: ['Directional', 'Time the swing. The stick only leans the ball a way'], timing: ['Timing', 'Only when, never where'] };
export const PITCHING = { meter: ['Meter', 'Three presses: start, power, then the line'], pulse: ['Pulse', 'Press when the ring is smallest'], pin: ['Pinpoint', 'Trace the shape with the right stick. The surest arm of all'], analog: ['Pure analog', 'Right stick down, wait for the line, then up'], classic: ['Classic', 'Pick, aim, throw. The least sure'] };
export const THROWING = { aim: ['Button and meter', 'Hold the base, let go in the green'], plain: ['Button', 'Press the base'], stick: ['Right stick', 'Flick towards the base'] };
void MPH; void SWINGS; void WALL;
