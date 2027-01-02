// Flootball: eleven a side, college rules (flootRules.js), a playbook (flootPlays.js) and football physics: blocks that are held and lost, tackles that depend on speed, weight and angle, balls that tip and bounce.
// The field runs along z, 1.5 metres to a yard. Goal lines at 75, end lines at 90, sidelines at 40. s.dir is the way the attack goes. Everyone shares one camera behind the ball.
import { cue } from './reel.js';
import { tape } from './tape.js';
import { clamp } from '../core/math.js';
import { hue, sideName } from './teams.js';
import { FOULS, HASH, chooseTry, deadFoul, downWord, late, newGame, other, previewFoul, quarterWord, settle, spotWord, tick, timeOut, timeUp, toGo, winner } from './flootRules.js';
import { ICONS, atLine, cardsOf, inHand, keyed, lineWork, newAdj, newDesk, readPad, routeOf, sense, tabsOf } from './flootPads.js';
import { stepOf } from './pace.js';
import { CATCHERS, COVERS, FLIPPED, FORMS, FRONT, GUARDS, LINE, PACE, PLAYS, ROLES, ROUTES, SITS, callAttack, callDefence, callsFor } from './flootPlays.js';
import { TEAMS, makeRatings, ratK, schoolOf } from './flootTeams.js';
import { athlete, bodyGait } from './sportBuild.js';
import { autoPick, ceiling, choices, energyOf, legs, load, playerLabel, prepare, recover, rotate, touch } from './sportRotation.js';

export const YD = 1.5, GOAL = 75, END = 90, SIDE = 40, BAR = 5, POST = 4.62, BG = 18;
const hyp = Math.hypot, bell = (r) => r.next() + r.next() + r.next() - 1.5, far = (a, b) => hyp(a.x - b.x, a.z - b.z);
/** The tank is a whole game long. Its effects only begin when a bird is tired, so the opening of a match is played on fresh legs. */
const WORN = 0.55, worn = (b) => energyOf(b) < WORN;
export const dirOf = (R, t) => (t === 0 ? 1 : -1) * (R.side ? -1 : 1), atOf = (s, z) => (z * s.dir) / YD + 50, zOf = (s, at) => (at - 50) * YD * s.dir;
export const roleOf = (s, b) => (b.team === s.g.off ? ROLES : GUARDS)[b.seat], who = (s, t, role) => s.side[t].find((b) => (t === s.g.off ? ROLES : GUARDS)[b.seat] === role);
const team = (s, t) => s.side[t], foes = (s, b) => s.side[1 - b.team], up = (b) => !b.down && b.stun <= 0, holder = (s) => (s.ball.by >= 0 ? s.birds[s.ball.by] : null);
/** The player who picks the plays of a side. b.solo: somebody plays only their own bird, all game. When all of a side do, the coach picks. */
export const captain = (s, t) => s.side[t].filter((b) => b.owner >= 0 && !b.solo).sort((a, b) => a.owner - b.owner)[0] ?? null, crewed = (s, t) => s.side[t].some((b) => b.owner >= 0);
const pace = (s, b) => (s.play === 'live' && s.P?.free ? Math.max(0.8, PACE[roleOf(s, b)]) : PACE[roleOf(s, b)]) * (b.owner >= 0 ? 1.02 : 0.94 + 0.08 * b.skill) * (energyOf(b) < WORN ? legs(b) : 1) * (s.game.o?.league ? 1 : ratK(b.R?.spd, 0.08));
/** The speed a moving bird is taken to keep a moment ahead. One model, used by a passer's lead and a defender's pursuit alike. */
const leadSpeed = (s, b) => 9 * b.S.speed * pace(s, b);
const crunchTime = (R) => late(R) && R.goals[R.off] <= R.goals[1 - R.off];

// ---------- builds
/** The physical job each seat is built for. A Flootball side plays both ways, so a seat keeps one body; a defensive place is an alias of the offensive job it is a role swap of. */
const SEAT_POS = ['QB', 'OL', 'WR', 'WR', 'HB', 'OL', 'OL', 'OL', 'OL', 'TE', 'WR'];
const POS_ALIAS = { QB: 'QB', HB: 'HB', WR: 'WR', TE: 'TE', OL: 'OL', C: 'OL', LG: 'OL', RG: 'OL', LT: 'OL', RT: 'OL', X: 'WR', Z: 'WR', H: 'WR', Y: 'TE', MLB: 'OL', NT: 'OL', DT: 'OL', DE1: 'OL', DE2: 'OL', OLB: 'OL', CB1: 'WR', CB2: 'WR', NB: 'WR', FS: 'WR', SS: 'WR' };
/** The physical position a bird plays, from a listed place or from its seat. */
export function flootPos(b) { const raw = (typeof b?.position === 'string' && b.position) || (typeof b?.pos === 'string' && b.pos) || (typeof b?.role === 'string' && b.role) || SEAT_POS[b?.seat] || SEAT_POS[b?.slot]; return POS_ALIAS[raw] ?? 'QB'; }
/** One bird's measurements: inches for height and span, a frame factor, and reach (span over 78). A listed size on the bird wins; otherwise the job's usual college size is used, and sportBuild.js adds only a small, seeded variation so both ends of a LAN agree. */
export const BUILDS = { QB: [75, 78], HB: [71, 73], WR: [74, 79], TE: [77, 82], OL: [77, 80] };
/** Not every lineman or receiver is the same size: the center is the shortest of the line, the tackles are the tallest, and the one in the slot is small and quick. */
const OWN_SIZE = { C: [76, 79], LT: [78, 82], RT: [78, 82], H: [72, 76] };
export const sizeOf = (b) => OWN_SIZE[ROLES[b?.seat]] ?? BUILDS[flootPos(b)] ?? BUILDS.QB;
export function flootBuild(b) { const role = flootPos(b), B = sizeOf(b); return athlete(b, role, b?.height ?? B[0], b?.span ?? B[1], b?.frame); }

/** One bird's empty line of numbers in the box score. */
export const FL_STAT = { cmp: 0, att: 0, pass: 0, pint: 0, car: 0, rush: 0, rec: 0, yds: 0, tds: 0, ptd: 0, tkl: 0, sacks: 0, ints: 0, fg: 0, fga: 0 };
const zeroStat = () => ({ ...FL_STAT });

const FLOOT_KEYS = ['#Choosing a play', 'ffCards', 'ffTabs', 'ffFlip', '#At the line, with the ball', 'ffSnap', 'ffHot', 'ffAudible', 'ffProt', 'ffFake', 'ffOther', 'ffMotion', 'ffRight', 'ffUntarget', '#At the line, on defense', 'ffCov', 'ffAudible', 'ffJob', 'ffKeys', 'ffLine', 'ffBackers', 'ffOther', '#Either side, before the snap', 'ffArt', 'ffMen', 'ffSub', 'ffZoom', 'ffLock', 'ffMenu', 'ffTime', '#Passing', 'ffThrow', 'ffTouch', 'ffPump', 'ffHigh', 'ffPlace', 'ffMaker', 'ffScramble', 'ffPocket', 'ffAway', '#With the ball', 'ffSprint', 'ffStiff', 'ffSpin', 'ffHurdle', 'ffDive', 'ffSlide', 'ffPitch', 'ffTuck', 'ffJuke', 'ffTruck', 'ffStop', 'ffReach', 'ffShow', 'ffJoy', '#Ball in the air', 'ffHighCatch', 'ffRunCatch', 'ffSafeCatch', 'ffSpec', 'ffStrafe', 'ffSwap', '#Defense: chasing', 'ffSafe', 'ffDiveHit', 'ffHit', 'ffCut', 'ffBull', 'ffStrip', 'ffAssist', 'ffCross', 'ffSwap', '#Defense: covering', 'ffStrafe', 'ffAssist', 'ffChuck', 'ffFlickTo', '#Defense: held by a blocker', 'ffOff', 'ffRip', 'ffBullRush', 'ffSwim', 'ffSwat', 'ffEffort', '#Blocking', 'ffBlock', 'ffImpact', 'ffCutBlock', '#Locked to a receiver', 'ffCall', 'ffRelease', 'ffFire', 'ffCuts', 'ffQuick', '#Kicking', 'ffKick', 'ffAim', 'ffFair'];
export const flootball = {
  name: 'Flootball', tag: 'Eleven a side', versus: true, teams: true, full: true, least: 1, squad: 22, unit: 'points', time: 7200, ghosts: true, biome: 'boardwalk', style: 'poster', camera: { y: 17, z: 24, fov: 46 },
  blurb: 'College football with the whole rulebook. Pick a play, snap it, then run, throw or hand it off. Four downs to make ten yards.',
  pace: stepOf, tread: true, keys: FLOOT_KEYS, sprint: { secs: 9.6, more: 0.38, coast: 1.4 }, helps: ['speed', 'accel', 'dash', 'steady', 'reach', 'tank'],
  variant: (x) => { const o = { size: 11, mins: 2, sides: 'mixed', only: '', throws: 'place', ...x?.floot }; return { ...flootball, o, squad: o.size * 2, ...(o.only === 'ot' ? { tag: 'Overtime', blurb: 'Overtime, college style: each side gets the ball 25 yards out. Score more than they do.' } : {}) }; },
  blind: () => true, card: (s, b) => lineOf(b), worth: (s, b) => s.goals[b.team], over: (s) => !!s.finished, floor: () => 0, own() {}, bot: () => ({}),
  walls(s, b) { b.x = clamp(b.x, -SIDE - 4, SIDE + 4); b.z = clamp(b.z, -END - 5, END + 5); },
  final(s) { const w = winner(s.g); return w < 0 ? 'A draw!' : `${sideName(s, w)} win ${s.g.goals[w]} to ${s.g.goals[1 - w]}!`; },
  /** Buttons keep their own names here: what they do depends on the moment. */
  input: readPad,
  eye(s) {
    const o = s.ball, f = s.face, live = s.play === 'live' || s.play === 'dead', kick = s.P?.kind === 'goal', L = s.P?.land, c = live ? (o.mode === 'boot' && s.P?.swung && L ? o.z * 0.35 + L.z * 0.65 : o.mode === 'air' && !kick ? s.los * 0.45 + o.z * 0.55 : o.z) : s.los, away = live ? clamp((s.los - o.z) * f, 0, 30) : 0, near = [1, 1.28, 0.8][s.zoom ?? 0] * (s.play === 'set' && !s.meter ? 1.24 : 1), back = ((kick ? 30 : 23) + away * 0.25) * near, high = ((kick ? 12 : 16) + away * 0.12) * near;
    if (s.swing > 0) { const a = (f > 0 ? 0 : Math.PI) + s.swing, x = clamp(o.x * 0.7, -26, 26); return { p: [x - Math.sin(a) * back, high, c - Math.cos(a) * back], l: [x + Math.sin(a) * 13, 0, c + Math.cos(a) * 13], fov: 48, rate: 10 }; }
    return { p: [clamp(o.x * 0.6, -24, 24), high, c - f * back], l: [clamp(o.x * 0.75, -30, 30), kick ? 3 : 0, c + f * 13], fov: 48, rate: live ? 4.5 : 6, cut: s.play === 'call' && s.t < 0.05 };
  },
  init(s) {
    const o = s.game.o ?? { size: 11, mins: 2, sides: 'mixed', only: '' }; const lg = o.league; if (lg) s.clubs = lg.clubs; else if (Array.isArray(o.teams) && o.teams.length === 2 && o.teams.every((t) => t?.place)) s.clubs = o.teams.map((t, i) => schoolOf(`s${i}`, t)).map((t, i) => t ?? Object.values(TEAMS)[i]); else if (o.home && o.away && TEAMS[o.home] && TEAMS[o.away]) s.clubs = [TEAMS[o.home], TEAMS[o.away]]; s.goals = [0, 0]; s.throws = o.throws ?? 'place'; s.side = [[], []]; const folk = s.birds.filter((b) => b.human >= 0), rest = s.birds.filter((b) => b.human < 0);
    folk.forEach((b, i) => { b.team = b.corner ?? (o.sides === 'together' ? 0 : i % 2); }); for (const b of rest) b.team = 2; for (const b of folk) s.side[b.team].push(b); for (const b of rest) { const t = s.side[0].length <= s.side[1].length ? 0 : 1; b.team = t; s.side[t].push(b); }
    if (lg) for (const t of [0, 1]) s.side[t].sort((a, b) => a.slot - b.slot); for (const t of [0, 1]) s.side[t].forEach((b, i) => { b.seat = i; b.color = hue(s, t); b.R = makeRatings(`${s.seed}/${t}/${i}`, ROLES[i] ?? 'HB', s.clubs?.[t]?.ovr ?? 82, b.skill); });
    for (const b of s.birds) Object.assign(b, { owner: b.human, pilot: b.human, who: b.id, down: false, eng: -1, engT: 0, free: 0, move: '', moveT: 0, tryT: 0, hands: false, foot: 0, stat: zeroStat(), was: {}, number: 1 + ((b.seat * 17 + b.team * 7) % 98), catchT: 0, catchK: '', brokeT: 0, brokeDir: 1, missT: 0, bumpT: 0, bumpSide: 1, bumpF: 0, throwT: 0, throwK: '', kickT: 0, kickK: '', shedT: 0, shedK: '', fallK: '', fallAge: 0, fallDir: 1, jukeDir: 1, burstT: 0, grabT: 0, wasSprint: false });
    s.desk = {}; for (const b of folk) { s.desk[b.human] = newDesk(); s.desk[b.human].lock = !!b.solo; } s.adj = newAdj(); s.icons = []; s.zoom = 0; s.walks = -1; s.pen = null; s.hurry = false; s.people = s.birds.map((b) => ({ S: b.S, look: b.look })); s.g = newGame({ secs: o.mins * 60, first: s.rng.int(0, 1), only: o.only }); s.ball = { mode: 'held', by: -1, x: 0, y: 0.5, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, to: -1 };
    // Position and size shape how the bird runs and reaches: reach from the wingspan, first step and top speed from the frame (sportBuild.js bodyGait). A league match has already put its speed and accel skill into b.S (sportKinds.mods), so this adds only the size, never the same rating twice. Long wings reach further; nobody is cut below a plain bird's stretch.
    for (const b of s.birds) { b.position = flootPos(b); b.energy = 1; b.starter = true; b.ath = flootBuild(b); b.gait = bodyGait(b.ath); b.S.speed *= b.gait.top; b.S.accel *= b.gait.first; b.S.reach = clamp(b.S.reach * clamp(b.ath.reach, 1, 1.16), 0.8, 1.5); }
    // The bench, after the teams and s.people exist: the league's own (bench or the reserves alias) if it brought any, otherwise five reserves a side, one for every place that side puts on the field. Energy is a game-long tank, kept apart from the sprint's wind.
    prepare(s, 'floot', lg?.bench ?? lg?.reserves);
    s.spotx = 0; s.feed = []; s.pc = 40; s.slow = [0, 0]; s.call = null; s.P = null; begin(s, true);
  },
  step(s, dt) {
    const R = s.g; s.t += dt; for (const b of s.birds) { b.tap = {}; b.flick = b.hold = b.push = ''; if (b.human >= 0) sense(s, b, dt); if (b.hitT > 0) b.hitT -= dt; if (b.swatT > 0) b.swatT -= dt; if (b.burstT > 0) b.burstT -= dt; if (b.moveT > 0 && (b.moveT -= dt) <= 0) b.move = ''; if (b.free > 0) b.free -= dt; if (b.tryT > 0) b.tryT -= dt; if (b.catchT > 0 && (b.catchT -= dt) <= 0) b.catchK = ''; if (b.brokeT > 0) b.brokeT -= dt; if (b.missT > 0) b.missT -= dt; if (b.bumpT > 0) b.bumpT -= dt; if (b.throwT > 0 && (b.throwT -= dt) <= 0) b.throwK = ''; if (b.kickT > 0 && (b.kickT -= dt) <= 0) b.kickK = ''; if (b.shedT > 0 && (b.shedT -= dt) <= 0) b.shedK = ''; if (b.down) b.fallAge = (b.fallAge ?? 0) + dt; else b.fallAge = 0; }
    if (s.swing > 0) { s.swing = Math.max(0, s.swing - dt * TURN * (0.25 + Math.sin(s.swing))); for (const b of s.birds) b.view = (s.face > 0 ? 0 : Math.PI) + s.swing; }
    tire(s, dt);
    const wasLive = s.play === 'live';
    if (s.play === 'call') calling(s, dt); else if (s.play === 'set') ready(s, dt); else if (s.play === 'live') live(s, dt); else if (s.play === 'dead') dead(s, dt);
    if (wasLive && s.play !== 'live') wear(s);
    s.goals = [...R.goals]; for (const b of s.birds) b.score = s.goals[b.team];
  },
  /** The box score. A reserve who played is listed once, under the side it played for. */
  sheet(s) {
    const seen = new Set(), all = [];
    for (const b of s.birds) { if (seen.has(b.who)) continue; seen.add(b.who); all.push(b); }
    for (let t = 0; t < 2; t++) for (const row of s.reserves?.[t] ?? []) { if (!row || seen.has(row.who) || !row.stat) continue; if (!Object.values(row.stat).some((v) => v > 0)) continue; seen.add(row.who); all.push({ ...row, team: t, owner: -1 }); }
    const mine = (b) => b.owner >= 0, col = (b) => hue(s, b.team), T = (title, heads, L, cells) => (L.length ? [{ title, heads: ['Flamingo', ...heads], rows: L.map((b) => ({ me: mine(b), colors: [col(b)], cells: [playerLabel(b, b.position, 28), ...cells(b.stat)] })) }] : []), by = (k) => all.filter((b) => b.stat[k] > 0).sort((a, b) => b.stat[k] - a.stat[k]);
    const Q = s.g.quarters; return [{ title: 'By quarter', heads: ['', ...Q.map((_, i) => (i < 4 ? `${i + 1}` : 'OT')), 'Total'], rows: [0, 1].map((t) => ({ colors: [hue(s, t)], cells: [sideName(s, t), ...Q.map((q) => q[t]), s.g.goals[t]] })) }, ...T('Passing', ['Caught / thrown', 'Yards', 'Intercepted'], by('att'), (q) => [`${q.cmp} / ${q.att}`, Math.round(q.pass), q.pint]), ...T('Running', ['Runs', 'Yards'], by('car').slice(0, 6), (q) => [q.car, Math.round(q.rush)]), ...T('Catching', ['Catches', 'Yards'], by('rec').slice(0, 8), (q) => [q.rec, Math.round(q.yds)]), ...T('Defense', ['Tackles', 'Sacks', 'Interceptions'], by('tkl').slice(0, 8), (q) => [q.tkl, q.sacks, q.ints])];
  },
};
function lineOf(b) { const q = b.stat; return [q.att ? `${q.cmp} of ${q.att}, ${Math.round(q.pass)} yards` : '', q.car ? `${Math.round(q.rush)} running` : '', q.rec ? `${q.rec} caught, ${Math.round(q.yds)} yards` : '', q.tds ? `${q.tds} touchdown${q.tds > 1 ? 's' : ''}` : '', q.tkl ? `${q.tkl} tackle${q.tkl > 1 ? 's' : ''}` : ''].filter(Boolean).slice(0, 2).join(', ') || 'Played'; }
const shout = (s, text, color = '#ffd21f', t = 1.8) => { s.call = { text, color, until: s.time + t }; }, tell = (s, b, text, color = '#fff3d1') => s.say(b, text, color);

// ---------- control
/** A player's hands move to another bird of the same team. */
export function pilot(s, from, to) { if (from.solo || !to || from === to || from.human < 0 || to.human >= 0 || from.team !== to.team) return false; to.human = to.pilot = from.human; from.human = from.pilot = -1; to.inp = from.inp; to.was = { ...from.was }; to.tap = {}; from.tap = {}; to.latch = from.latch; from.latch = false; to.hands = false; from.mind.ft = 0; return true; }
/** The nearest player of a team that is not busy with the ball. */
const spare = (s, t, to) => s.side[t].filter((b) => b.human >= 0 && b.id !== s.ball.by && !s.desk[b.human].lock).sort((a, b) => far(a, to) - far(b, to))[0];
const home = (s) => { for (const b of s.birds) { b.human = b.pilot = b.owner; b.hands = false; } };

// ---------- the bench
/** How much of a game this bird has in it. Work is counted while the ball is live and settled up at the whistle, so no play is shaped by fatigue it has not yet earned. A quick snap costs a little too; the bench gets it back. */
function tire(s, dt) {
  const R = s.g, span = Math.max(60, 4 * (R.secs || 120));
  if (s.play === 'live') for (const b of s.birds) {
    if (b.out || b.ejected || b.down) continue;
    const work = (0.34 + 0.66 * Math.min(1, (b.speed ?? 0) / 9)) * (b.id === s.ball.by ? 1.22 : 1) * (b.eng >= 0 ? 1.10 : 1) * (b.sprint ? 1.12 : 1);
    b.fatigue = (b.fatigue ?? 0) + (dt / span) * 0.92 * work;
  }
  for (const t of [0, 1]) for (const row of s.reserves?.[t] ?? []) recover(row, (dt / span) * 2.6);
}
/** The whistle: what was spent during the play comes off the tank. A fresh bird's breath is not capped until it is tired. */
function wear(s) {
  for (const b of s.birds) {
    const amount = b.fatigue ?? 0; if (!(amount > 0)) continue;
    const wind = b.wind; load(b, amount); b.fatigue = 0;
    if (!worn(b) && (b.wind ?? 1) < wind) b.wind = wind;
  }
}
/** The bench birds who can cover this one's place, warmest first. */
export const benchOf = (s, t, b) => choices(s, t, b);
/**
 * A reserve takes this bird's place. The incoming bird is measured for the place it now plays, and a reserve who has never played has its raw S shaped by its own frame exactly once; a starter coming back was measured when it first came on.
 * Everything the sport keeps on the bird is reset, because it belongs to the seat, not to who is standing in it.
 */
export function bring(s, t, b, row) {
  if (!s || !b || !row) return false;
  const fresh = row.fresh === true, seat = b.seat;
  if (!rotate(s, t, b, row)) return false;
  b.ath = flootBuild({ position: b.position, bird: b.bird, who: b.who, name: b.name, seat });
  b.gait = bodyGait(b.ath);
  if (fresh) { b.S.speed *= b.gait.top; b.S.accel *= b.gait.first; b.S.reach = clamp(b.S.reach * clamp(b.ath.reach, 1, 1.16), 0.8, 1.5); }
  b.R = makeRatings(`${s.seed}/${t}/${seat}`, ROLES[seat] ?? 'HB', s.clubs?.[t]?.ovr ?? 82, b.skill);
  Object.assign(b, { eng: -1, down: false, stun: 0, free: 0, at: null, move: '', moveT: 0, tryT: 0, hands: false, grab: '', grabT: 0, catchT: 0, brokeT: 0, missT: 0, bumpT: 0, shedT: 0, fallT: 0, slide: false, spec: false, tuck: false, wasSprint: false, zip: 0, blown: false, latch: false });
  b.mind = { t: 0, ft: 0, x: b.x, z: b.z, run: false };
  b.view = s.face > 0 ? 0 : Math.PI;
  b.subAt = s.g?.plays ?? 0;
  if (b.human >= 0 && s.desk?.[b.human]) s.desk[b.human].lock = !!b.solo;
  return true;
}
/** Between plays and at drive breaks: tired computers come off for the warmest reserve, and in the closing minutes a rested starter may come back. A person's birds are theirs to change by hand, and nobody is pulled twice in a row. */
function substitutes(s, R) {
  if (R.mode === 'kick' || R.mode === 'free' || R.down !== 1) return; // special teams keep their birds, and a drive break is where the bench is used
  const close = R.ot || Math.abs(R.goals[0] - R.goals[1]) <= 8, lateNow = late(R) && close;
  for (const t of [0, 1]) for (const b of [...(s.side[t] ?? [])]) {
    if (!b || b.human >= 0 || b.solo || b.out || b.out3 || b.ejected) continue;
    if (R.plays - (b.subAt ?? -99) < 4) continue;
    const row = autoPick(s, t, b, lateNow);
    if (row) bring(s, t, b, row);
  }
}

// ---------- between plays
function begin(s, first = false, hurry = false) {
  const R = s.g; if (R.over) { home(s); s.finished = true; return; } const prevPick = hurry && s.pick ? s.pick.map((p) => p.list[p.i]) : null; home(s); s.dir = dirOf(R, R.off); tape(s, 'down', { d: R.down, to: Math.ceil(R.line - R.at - 0.4), at: Math.round(R.at), goal: R.line >= 100, mode: R.mode, first }); s.play = hurry ? 'set' : 'call'; s.t = 0; s.P = null; s.meter = null; s.pen = null; s.hurry = hurry; const kick = R.mode === 'kick' || R.mode === 'free'; s.face = kick && (crewed(s, 1 - R.off) || !crewed(s, R.off)) ? -s.dir : s.dir; s.swing = 0; s.los = zOf(s, R.at); s.x0 = ['play', 'fair'].includes(R.mode) && !(R.ot && R.down === 1 && R.at === 75) ? clamp(s.spotx, -HASH * YD, HASH * YD) : 0; if (!first) s.pc = s.admin ? 25 : 40; s.admin = false; s.pre = null; s.ask = 0;
  s.adj = newAdj(); s.walks = -1; for (const D of Object.values(s.desk)) Object.assign(D, newDesk());
  for (const b of s.birds) { b.at = null; b.grab = ''; b.grabT = 0; b.spec = b.tuck = false; b.hitT = b.swatT = 0; b.burstT = 0; b.wasSprint = false; b.view = s.face > 0 ? 0 : Math.PI; b.down = false; b.eng = -1; b.free = 0; b.stun = 0; b.move = ''; b.moveT = 0; b.fatigue = 0; b.wind = worn(b) ? Math.min(ceiling(b), hurry ? b.wind + 0.42 : 1) : (hurry ? Math.min(1, b.wind + 0.42) : 1); b.blown = false; b.fallT = 0; b.slide = false; b.fair = false; b.aim = -1; b.aimed = -1; b.catchT = 0; b.catchK = ''; b.brokeT = 0; b.missT = 0; b.bumpT = 0; b.bumpF = 0; b.throwT = 0; b.throwK = ''; b.kickT = 0; b.kickK = ''; b.shedT = 0; b.shedK = ''; b.fallK = ''; b.fallAge = 0; b.mind = { t: 0, ft: 0, x: b.x, z: b.z, run: false }; }
  substitutes(s, R);
  const a = callAttack(R, s.rng), d = callDefence(R, s.rng); s.pick = [0, 1].map((t) => { const mine = t === R.off, c = captain(s, t); const list = callsFor(R, t, mine ? a : d); const keep = prevPick?.[t] && list.includes(prevPick[t]) ? list.indexOf(prevPick[t]) : 0; return { i: hurry ? keep : 0, ok: hurry || !c, list, by: c?.owner ?? -1, tab: 0, page: 0, flip: false, tabs: tabsOf(list, mine, c ? [0, 1, 2].map(() => (mine ? callAttack : callDefence)(R, s.rng)) : []) }; }); arrange(s); Object.assign(s.ball, { mode: 'held', by: -1, x: s.x0, y: 0.35, z: s.los, vx: 0, vy: 0, vz: 0, to: -1, spin: 0 });
  if (hurry) { if (R.run) tick(R, clamp(R.clock - 1, 0, 4)); s.wait = 1.15 + s.rng.next() * 0.45; shout(s, 'HURRY-UP! No huddle', '#ffd21f', 1.6); plan(s); }
}
const chosen = (s, t) => s.pick[t].list[s.pick[t].i], play = (s) => PLAYS[chosen(s, s.g.off)], cover = (s) => COVERS[chosen(s, 1 - s.g.off)] ?? COVERS.man;
/** Everybody to their place for the play that is picked, at once: the camera cuts in between. */
export function arrange(s, only = -1) {
  const R = s.g, A = team(s, R.off), D = team(s, 1 - R.off), f = s.dir, P = play(s), C = cover(s), put = (b, r, d) => { const x = clamp(s.x0 - f * r * YD, -SIDE + 1.5, SIDE - 1.5), z = clamp(s.los + f * d * YD, -END + 1, END - 1); if (only >= 0) { if (b.team === only) b.at = { x, z }; return; } b.at = null; s.spawnAt(b, x, z, b.team === R.off ? (f > 0 ? 0 : Math.PI) : f > 0 ? Math.PI : 0); }, n = A.length; if (P.type === 'kick') s.icons = [];
  if (P.type === 'kick') { A.forEach((b, i) => (i ? put(b, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * (44 / Math.max(6, n)), P.id === 'onside' && i % 2 ? -1 : -1.6) : put(b, 0, -9))); D.forEach((b, i) => { const g = GUARDS[b.seat]; if (g === 'FS' || (i === 0 && !D.some((q) => GUARDS[q.seat] === 'FS'))) put(b, 0, P.id === 'deep' ? 63 : P.id === 'squib' ? 48 : 40); else if (g === 'CB1' && P.id !== 'onside') put(b, -9, P.id === 'deep' ? 56 : 40); else if (P.id === 'onside') put(b, (i - n / 2) * 4, 11 + (i % 3) * 2.4); else put(b, ((i % 5) - 2) * 8.4, i % 2 ? 13 : 27); }); return; }
  const F = FORMS[P.form], turn = s.adj.mirror ? -1 : 1; for (const b of A) { const [r, d] = F.at[ROLES[b.seat]]; put(b, LINE.includes(ROLES[b.seat]) ? r : r * turn, d); } s.icons = P.type === 'pass' ? A.filter((b) => CATCHERS.includes(ROLES[b.seat])).sort((a, b) => ((b.at ?? b).x - (a.at ?? a).x) * f).map((b) => b.id) : []; if (P.type === 'goal') { const h = who(s, R.off, 'HB'); if (!h) A.at(-1) && put(A.at(-1), 0, -7); }
  const at = Object.fromEntries(CATCHERS.map((r) => [r, who(s, R.off, r)]).filter((q) => q[1]).map(([r, b]) => [r, [(s.x0 - (b.at ?? b).x) * f / YD, b]])), tight = C.press ? 1.4 : C.kind === 'zone' ? 7 : 5, small = D.length < 9;
  const spot = { NT: [small ? 0 : -1, 0.9], DT: [1.6, 0.9], DE1: [-4.6, 0.9], DE2: [4.6, 0.9], MLB: [small ? 2 : -0.8, C.stack ? 3 : 4.8], OLB: [3.6, C.stack ? 2.4 : 4.6], SS: [C.stack ? 6.5 : 7, C.stack ? 3 : 9.5], FS: [C.deep === 2 ? -8 : 0, C.stack ? 8 : C.deep >= 4 ? 16 : 13], CB1: [at.X?.[0] ?? -14, tight], CB2: [at.Z?.[0] ?? 14, tight], NB: [at.H?.[0] ?? -8, C.press ? 1.6 : 4.6] };
  if (C.deep === 2) spot.SS = [8, 12.5]; if (C.deep === 5) { spot.FS[1] = 24; spot.SS = [9, 20]; } if (R.mode === 'fair') { D.forEach((b, i) => put(b, (i - (D.length - 1) / 2) * 4, i % 2 ? 11 : 14)); return; } if (C.kind === 'block' || P.type === 'goal') { D.forEach((b, i) => put(b, (i - (D.length - 1) / 2) * 1.75, GUARDS[b.seat] === 'FS' ? 12 : 0.9)); return; }
  for (const b of D) { const g = GUARDS[b.seat], q = [...spot[g]]; if (P.type === 'punt' && (g === 'FS' || g === 'CB1')) { q[0] = g === 'FS' ? 0 : -9; q[1] = Math.min(44, 98 - R.at); } if (C.kind === 'man' && g === 'SS' && at.Y && !C.stack) q[0] = at.Y[0]; if (atOf(s, s.los) + q[1] > 108) q[1] = 108 - R.at; put(b, q[0], q[1]); }
}
function calling(s, dt) {
  const R = s.g; tick(R, dt); s.pc -= dt; if (R.clock <= 0 && timeUp(R).length) { s.admin = true; shout(s, quarterWord(R), '#ffd21f', 2.2); return begin(s); }
  for (const t of [0, 1]) {
    const P = s.pick[t], c = captain(s, t); if (P.ok) continue; if (t === R.off) awake(s, c); if (!c || (P.list.length === 1 && s.t > 0.8)) { P.ok = true; continue; } if (t === R.off && asleep(s) && s.t > 3) { P.ok = true; shout(s, `Coach calls: ${play(s).name}`, '#7fdcff', 1.8); continue; } const mine = t === R.off, T = P.tabs[P.tab], pages = Math.ceil(T.L.length / 3), step = c.push === 'u' || c.tap.du ? -1 : c.push === 'd' || c.tap.dd ? 1 : 0, side = c.tap.l1 || c.tap.dl ? -1 : c.tap.r1 || c.tap.dr ? 1 : 0;
    if (c.tap.pad && s.t > 0.35 && callTime(s, t)) return; if (step && pages > 1) { P.page = (P.page + step + pages) % pages; s.tell(c, 'tick'); } if (side) { P.tab = (P.tab + side + P.tabs.length) % P.tabs.length; P.page = 0; s.tell(c, 'tick'); } if (mine && (c.flick === 'l' || c.flick === 'r' || c.tap.r2)) { P.flip = !P.flip; s.tell(c, 'tick'); }
    if (s.t > 0.35) { const id = cardsOf(P)[['sq', 'jump', 'circle'].findIndex((k) => c.tap[k])]; if (id === 'timeout') { if (callTime(s, t)) return; } else if (id) { P.i = P.list.indexOf(id); P.ok = true; s.tell(c, 'tick'); } }
  }
  const [A, D] = [s.pick[R.off], s.pick[1 - R.off]]; if (A.ok && !D.ok) { s.ask += dt; if (s.ask > 6) { D.i = 0; D.ok = true; } }
  // A computer coach that is behind stops the clock when it can.
  if (s.t > 0.4 && R.run && late(R) && !s.stopped) { const t = R.goals[0] < R.goals[1] ? 0 : R.goals[1] < R.goals[0] ? 1 : -1; if (t >= 0 && !captain(s, t) && R.outs[t] > 0 && R.clock < 60 && s.rng.chance(0.7)) { timeOut(R, t); shout(s, `Time-out, ${sideName(s, t)}`, hue(s, t)); s.pc = 25; } s.stopped = true; }
  if (A.ok && D.ok && s.t > (s.birds.some((b) => b.owner >= 0) ? 0.5 : 0.2)) { s.stopped = false; const P = play(s); if (R.run && !late(R) && P.type !== 'kick') { tick(R, clamp(R.clock - 1, 0, 11)); } if (R.mode === 'try') chooseTry(R, P.id !== 'point'); if (P.id === 'fairkick') { R.mode = 'fair'; D.list = ['back']; D.i = 0; } s.play = 'set'; s.t = 0; s.adj = newAdj(A.flip && !!P.form && ['run', 'pass'].includes(P.type)); arrange(s); const k = P.type, c = captain(s, R.off), defHuman = !!captain(s, 1 - R.off), crunch = crunchTime(R); s.meter = ['kick', 'punt', 'goal'].includes(k) ? { st: c ? 0 : 3, t: 0, p: 0, a: 0, aim: 0, need: k === 'goal' ? clamp((117 - R.at) / 62, 0.2, 1) : k === 'punt' ? clamp((92 - R.at) / 52, 0.45, 1) : P.id === 'deep' ? 0.92 : 0.5 } : null; s.wait = !c && defHuman && !['kick', 'punt', 'goal'].includes(k) ? (crunch ? 1.1 + s.rng.next() * 0.5 : 3.6 + s.rng.next() * 0.9) : R.run && late(R) ? 0.7 : (!c && crewed(s, R.off) ? 2.6 : 1) + s.rng.next() * 0.9; if (!c && crewed(s, R.off)) shout(s, `Coach calls: ${P.name}`, '#7fdcff', 1.8); if (k === 'kick' || (k === 'punt' && cover(s).kind !== 'block')) goDeep(s); plan(s); return; }
  if (s.pc <= 0) late40(s);
}
/** On a kick the one who stands deep is yours, so the ball comes to you. */
function goDeep(s) { const h = captain(s, 1 - s.g.off); if (h && !s.desk[h.human]?.lock) pilot(s, h, team(s, 1 - s.g.off).find((b) => GUARDS[b.seat] === 'FS')); }
/** A time-out, from the cards or from the line. */
export function callTime(s, t) { const R = s.g; if (R.mode === 'kick' || R.mode === 'free' || !timeOut(R, t)) return false; begin(s); shout(s, `Time-out, ${sideName(s, t)}`, hue(s, t)); s.pc = 25; return true; }
/** Nobody at the controls: after two delays in a row the coach calls the play and has it snapped, until the player presses something again. Otherwise an overtime, which has no clock, would never end. */
const asleep = (s) => s.slow[s.g.off] >= 2, awake = (s, c) => { if (c && (c.push || c.flick || Object.values(c.tap ?? {}).some(Boolean))) s.slow[s.g.off] = 0; };
function late40(s) { const R = s.g; s.slow[R.off]++; for (const e of deadFoul(R, 'delay', R.off)) flagged(s, e); shout(s, 'Delay of game', '#ffd21f', 2); s.admin = true; begin(s); }
function flagged(s, e) { if (!e.flag) return; s.flag = s.time + 3; s.mark('ring', s.ball.x, 2.5, s.ball.z, { color: '#ffd21f' }); s.feed.push(e.text); if (s.feed.length > 4) s.feed.shift(); }
/** Fouls that will happen before the snap or away from the ball are decided here, about as often as in a real game. */
function plan(s) { const r = s.rng, R = s.g; s.pre = null; if (R.mode === 'kick' || R.mode === 'free') return; const bot = (t) => s.side[t].filter((b) => b.owner < 0); if (r.chance(0.013) && bot(R.off).length) s.pre = { type: 'falseStart', by: R.off, at: 0.6 }; else if (r.chance(0.009) && bot(1 - R.off).length) s.pre = { type: 'encroach', by: 1 - R.off, at: 0.7 }; }
function ready(s, dt) {
  const R = s.g, c = inHand(s, R.off), M = s.meter, P = play(s); s.pc -= dt; if (P.type !== 'kick') tick(R, dt); if (R.clock <= 0 && !R.extra && timeUp(R).length) { s.admin = true; shout(s, quarterWord(R), '#ffd21f', 2.2); return begin(s); }
  if (s.pre && s.t > s.pre.at) { const e = deadFoul(R, s.pre.type, s.pre.by); shout(s, e[0].text, '#ffd21f', 2.2); e.forEach((q) => flagged(s, q)); s.admin = true; return begin(s); }
  // Whoever was sent somewhere else walks there.
  for (const b of s.birds) if (b.at) { const w = to(b, b.at.x, b.at.z, 0.12, true); s.move(b, w.x, w.z, { run: false }, dt, { max: 0.9, dash: false, jump: false }); if (hyp(b.x - b.at.x, b.z - b.at.z) < 0.2) { b.at = null; b.vx = b.vz = 0; b.psi = b.view + (b.team === R.off ? 0 : Math.PI); } } else if (b.id !== s.walks && b.human < 0) { b.vx = b.vz = b.speed = 0; }
  // Defenders on a stick may creep about; going over the ball before the snap is offside.
  let snap = false; for (const b of [...s.birds]) { if (b.human < 0) continue; if (P.type === 'kick') continue; const used = M && b.team === R.off ? (b.tap.pad && callTime(s, b.team) ? 'gone' : false) : atLine(s, b, dt); if (used === 'gone') return; if (used) continue; if (b.team === R.off) { if (b === c && b.tap.jump) snap = true; continue; }
    const p = b.inp ?? {}; if (hyp(p.wx ?? 0, p.wz ?? 0) > 0.3) { b.hands = true; b.at = null; } if (!b.at) s.move(b, p.wx ?? 0, p.wz ?? 0, { run: false }, dt, { max: pace(s, b) * 0.8, dash: false, jump: false }); if ((b.z - s.los) * s.dir < -2.4) { deadFoul(R, 'encroach', b.team).forEach((q) => flagged(s, q)); shout(s, 'Offside', '#ffd21f', 2.2); s.admin = true; return begin(s); } }
  awake(s, c); const nap = !!c && asleep(s) && s.t > 4; if (nap && M?.st === 0) M.st = 3;
  if (M) {
    if (M.st === 3) { if (s.t > s.wait) { const k = who(s, R.off, 'QB').skill, r = s.rng; M.p = clamp(M.need + 0.06 + bell(r) * 0.1 * (1.2 - k), 0.2, 1); M.a = bell(r) * (0.62 - 0.4 * k); go(s); } return; }
    // Aim with the left stick. The arrow swings by itself: the first press stops it, and the power fills until you let go, or press again after a tap.
    if (M.st === 0) { const p = c?.inp ?? {}; M.aim = clamp(M.aim + (Math.abs(p.mx ?? 0) > 0.2 ? p.mx : 0) * s.face * s.dir * dt * 0.9, -1, 1); M.t += dt; M.a = Math.sin(M.t * 3.1); if (c?.tap.jump && s.t > 0.3) { M.st = 1; M.a *= 0.9; M.t = 0; M.tap = false; s.tell(c, 'tick'); } }
    else { M.t += dt; M.p = M.t < 1.15 ? M.t / 1.15 : Math.max(0, 2 - M.t / 1.15); const let_go = !c?.inp?.jump; if (!M.tap && let_go && M.t < 0.22) M.tap = true; if (M.tap ? c?.tap.jump : let_go) { M.st = 4; return go(s); } if (M.t > 2.25) { M.p = 0.2; M.st = 4; return go(s); } }
  } else if (c && !nap) { if (snap && s.t > 0.3) { if (s.birds.some((b) => b.team === R.off && b.at)) tell(s, c, 'Wait until everybody is set', '#ffd21f'); else return go(s); } } else if (s.t > s.wait) { const busyDef = !crunchTime(R) && !s.hurry && Object.values(s.desk).some((D) => D.menu && D.menu !== 'guard') && s.t < 7.5 && s.pc > 5; if (!busyDef) return go(s); }
  if (s.pc <= 0) late40(s);
}
/** Changing the play at the line. */
export function again(s) { if (s.g.mode === 'fair' && !s.g.extra) s.g.mode = 'play'; s.pick[s.g.off].ok = false; s.play = 'call'; s.t = 0.06; s.meter = null; }

const catchers = (s) => CATCHERS.map((n) => who(s, s.g.off, n)).filter(Boolean);
/** Eleven jobs for the defense, from the call and from what was changed at the line. */
export function duties(s) {
  const R = s.g, P = play(s), C = cover(s), D = team(s, 1 - R.off), elig = catchers(s).filter((b) => P.type !== 'pass' || routeOf(s, b)), get = (n) => D.find((b) => GUARDS[b.seat] === n); for (const b of D) b.job = { k: R.mode !== 'fair' && FRONT.includes(GUARDS[b.seat]) ? 'rush' : 'zone', x: b.x, z: b.z }; if (['kick', 'punt'].includes(P.type)) { D.forEach((b) => { b.job = ['FS', 'CB1'].includes(GUARDS[b.seat]) ? { k: 'return' } : C.kind === 'block' || FRONT.includes(GUARDS[b.seat]) ? { k: 'rush' } : { k: 'wall' }; }); return; } if (R.mode === 'fair') return; if (P.type === 'goal' || C.kind === 'block') { for (const b of D) b.job = { k: GUARDS[b.seat] === 'FS' ? 'zone' : 'rush', x: b.x, z: b.z }; return; }
  const extra = ['MLB', 'NB', 'OLB'].map(get).filter(Boolean).slice(0, Math.max(0, C.rush)); if (C.kind === 'man') { const free = ['CB1', 'CB2', 'NB', 'SS', 'OLB', 'MLB'].map(get).filter((b) => b && !extra.includes(b)), left = [...elig].sort((a, b) => ['X', 'Z', 'H', 'Y', 'HB'].indexOf(ROLES[a.seat]) - ['X', 'Z', 'H', 'Y', 'HB'].indexOf(ROLES[b.seat])); for (const e of left) { const g = free.sort((a, b) => far(a, e) - far(b, e))[0]; if (!g) break; g.job = { k: 'man', e: e.id, in: Math.sign(s.x0 - e.x) || 1 }; free.splice(free.indexOf(g), 1); } for (const g of free) g.job = { k: 'spy' }; const f = get('FS'); if (f) f.job = { k: 'deep', x: s.x0, w: 40 }; for (const b of extra) b.job = { k: 'rush' }; }
  else { const deep = (C.deep === 2 ? ['FS', 'SS'] : C.deep === 3 ? ['FS', 'CB1', 'CB2'] : C.deep === 4 ? ['FS', 'SS', 'CB1', 'CB2'] : ['FS', 'SS', 'CB1', 'CB2', 'NB']).map(get).filter(Boolean).sort((a, b) => a.x - b.x), under = D.filter((b) => b.job.k === 'zone' && !deep.includes(b)).sort((a, b) => a.x - b.x); deep.forEach((b, i) => { b.job = { k: 'deep', x: -SIDE + ((i + 0.5) / deep.length) * SIDE * 2, w: SIDE / deep.length + 4, match: !!C.match }; }); if (C.split && deep.length === 3) { const k = Math.sign(deep[1].x - X0(s)) || 1, half = k > 0 ? deep[0] : deep[2]; half.job.x = -k * 20; half.job.w = 24; deep.filter((b) => b !== half).sort((a, b) => a.x - b.x).forEach((b, i) => { b.job.x = k > 0 ? 10 + i * 20 : -30 + i * 20; b.job.w = 13; }); } under.forEach((b, i) => { b.job = { k: 'zone', x: -30 + ((i + 0.5) / under.length) * 60, z: s.los + s.dir * (i % 2 ? 11 : 14), w: 34 / under.length + 3, match: !!C.match }; }); if (C.rush < 0 && get('DT')) get('DT').job = { k: 'zone', x: s.x0, z: s.los + s.dir * 9, w: 9 }; }
  const A = s.adj, X = s.x0; for (const b of D) { const J = b.job, N = A.jobs[b.id]; if (J.k === 'deep' && A.deep) J.more = A.deep; if (N) { const z = (q) => s.los + s.dir * q * YD; b.job = N.k === 'hook' ? { k: 'zone', x: b.x, z: z(9), w: 9 } : N.k === 'flat' ? { k: 'zone', x: clamp(X - s.dir * N.side * 19 * YD, -SIDE + 5, SIDE - 5), z: z(5), w: 9 } : N.k === 'deep' ? { k: 'deep', x: b.x, w: 16 } : N.k === 'man' ? { k: 'man', e: N.e, in: Math.sign(X - s.birds[N.e].x) || 1 } : { k: N.k }; } else if (J.k === 'man' || J.k === 'deep') { J.over = A.shade === 'over' ? 1 : A.shade === 'under' ? -1 : 0; if (A.shade === 'outside' && J.in) J.in *= -1; if (A.shade === 'inside' && J.in) J.in *= 1.8; } }
}
// ---------- the snap
function go(s) {
  const R = s.g, P = play(s), r = s.rng, A = team(s, R.off), q = who(s, R.off, 'QB'), o = s.ball, C = cover(s); s.play = 'live'; s.t = 0; s.call = null; for (const D of Object.values(s.desk)) { D.menu = ''; D.see = ''; } { const h = inHand(s, R.off); if (h && h !== q && q.human < 0 && !s.desk[h.human].lock) pilot(s, h, q); }
  for (const b of s.birds) if (!b.out && !b.ejected) b.fatigue = (b.fatigue ?? 0) + 0.0042 * (b.team === R.off ? 1 : 0.92);
  tape(s, 'snap', { kind: P.type, d: R.down, at: Math.round(R.at), mode: R.mode });
  s.P = { id: P.id, flip: s.adj.flip, icons: [], kind: P.type, t: 0, by: R.off, last: R.off, at: R.at, x0: s.x0, fouls: [], gave: false, thrown: false, crossed: false, free: ['kick', 'punt'].includes(P.type), push: null, hold: 0, hit: -9, key: P.fake ? 0.35 : P.draw ? 0.9 : P.type === 'run' ? 0.12 : 9, targets: [], gone: false, aired: 0 };
  for (const b of s.birds) { b.job = null; b.leg = 0; b.go = { x: b.x, z: b.z }; b.tried = false; b.mind.ft = r.range(0, 0.12); b.mind.out = null; b.mind.err = [bell(r), bell(r)]; b.at = null; b.grab = ''; b.side0 = ((s.x0 - b.x) * s.dir) / YD; b.mind.read = (0.3 + 0.24 * (1 - b.skill) + r.next() * 0.14) / (worn(b) ? Math.max(0.85, legs(b)) : 1) * (b.team === R.off ? 1 : keyed(s.adj, P.type, P.hole === undefined ? undefined : P.hole * (s.adj.flip ? -1 : 1))); }
  if (P.type === 'kick') { duties(s); o.mode = 'tee'; o.by = -1; s.tell(q, 'swing', { heavy: true }); return; }
  const to = P.type === 'goal' ? who(s, R.off, 'HB') ?? A.at(-1) : q; Object.assign(o, { mode: 'snap', by: -1, to: to.id, t: 0, x: s.x0, y: 0.6, z: s.los - s.dir * 0.8 }); s.tell(who(s, R.off, 'C') ?? q, 'tick'); s.mark('spat', o.x, 0.6, o.z);
  // Eleven jobs a side.
  if (P.type === 'pass') { for (const b of catchers(s)) { const q2 = routeOf(s, b); if (q2) b.job = { k: 'route', side: q2.side, sits: SITS.has(q2.name), pts: q2.pts, ...(q2.name === 'option' ? { read: true, sits: true } : {}) }; } s.P.icons = s.icons.map((id) => (s.birds[id].job ? id : -1)); s.P.targets = s.P.icons.filter((id) => id >= 0); }
  duties(s); if (P.free) return; const D = team(s, 1 - R.off); s.P.marked = D.filter((b) => b.job?.k === 'rush').sort((a, b) => b.S.steady * (0.7 + b.skill) - a.S.steady * (0.7 + a.skill))[0]?.id ?? -1; if (['kick', 'punt', 'goal'].includes(P.type) || R.mode === 'fair' || C.kind === 'block') return;
  // About as many flags as on a Saturday afternoon.
  const foul = (type, by, p) => { if (r.chance(p)) { const L = s.side[by].filter((b) => b.human < 0 && b.owner < 0); if (L.length) s.P.fouls.push({ type, by, at: R.at, bird: L[r.int(0, L.length - 1)].id }); } }; foul('offside', 1 - R.off, 0.012); foul('motion', R.off, 0.004); if (P.type === 'pass') { foul('defHold', 1 - R.off, 0.008); foul('opi', R.off, 0.005); }
  for (const b of D) if (b.human >= 0 && (b.z - s.los) * s.dir < -0.6) s.P.fouls.push({ type: 'offside', by: b.team, at: R.at, bird: b.id });
}

// ---------- the play
function live(s, dt) {
  const R = s.g, P = s.P, o = s.ball, r = s.rng; P.t += dt; if (!['kick'].includes(P.kind) || P.crossed) { const on = R.run; R.run = true; tick(R, dt); R.run = R.mode === 'play' ? true : on; }
  if (P.kind === 'kick' && P.touched && (P.out0 || P.crossed || atOf(s, o.z) < 100)) R.clock = R.ot ? R.clock : Math.max(0, R.clock - dt);
  motion(s, dt); if (s.play !== 'live') return; fly(s, dt); if (s.play !== 'live') return; const c = holder(s);
  if (o.mode === 'held' && c) {
    const f = c.team === R.off ? s.dir : -s.dir, at = atOf(s, c.z); Object.assign(o, { x: c.x + Math.cos(c.psi) * -0.42, y: c.y + (c.down ? 0.7 : 1.7), z: c.z + Math.sin(c.psi) * 0.42 + f * (c.moveT > 0 && c.move === 'reach' ? 1.45 : 0.25) }); if (at > 0 && at < 100 && !(P.near && P.t - P.near < 1.1)) P.push = c.team;
    if (c.fallT > 0) { c.fallT -= dt; if (c.fallT <= 0) return ground(s, c); } else {
      if (Math.abs(c.x) + 0.3 > SIDE || Math.abs(c.z) > END) return finish(s, { out: true, by: c.team, at: ahead(s, c) }); const goal = c.team === R.off ? atOf(s, o.z) >= 100 : atOf(s, o.z) <= 0; if (goal && !(P.kind === 'punt' && c.team === R.off)) return finish(s, { by: c.team, at: c.team === R.off ? 101 : -1 });
      if (standing(s, c, dt)) return; carry(s, c, dt); if (s.play !== 'live') return; tackles(s, c, dt);
    }
  }
  if (P.t > 30) finish(s, { by: c ? c.team : P.last, at: atOf(s, o.z) });
}
/** Caught in your own end zone, never out of it, and still for two seconds: down on one knee, a touchback. */
export const KNEEL = 2;
function standing(s, c, dt) {
  const P = s.P, p = c.inp ?? {}; if (c.team === s.g.off || !P.turned || !P.free) return false; if (atOf(s, c.z) < 100) P.out0 = true; if (P.out0 || P.push === c.team) return false;
  P.still = c.grounded && c.speed < 1.2 && (c.human < 0 || hyp(p.wx ?? 0, p.wz ?? 0) < 0.2) ? (P.still ?? 0) + dt : 0; if (P.still < KNEEL) return false; knee(s, c); return true;
}
function knee(s, c) { const P = s.P; c.move = 'knee'; c.moveT = 2.6; c.vx = c.vz = 0; s.tell(c, 'tick'); tell(s, c, 'Takes a knee', '#7fdcff'); finish(s, { by: c.team, at: atOf(s, s.ball.z), back: P.push !== c.team, kneelIn: true }); }
/** Where the ball is dead for a carrier: the furthest it was carried before it was driven back. */
function ahead(s, c) { const at = atOf(s, s.ball.z), P = s.P; return c.team === s.g.off ? Math.max(at, P.t - P.hit < 0.9 ? P.best ?? at : at) : Math.min(at, P.t - P.hit < 0.9 ? P.best ?? at : at); }
/** College: any part but a hand or a foot on the grass, and the play is over. Nobody has to touch you. */
function ground(s, c) { finish(s, { by: c.team, at: c.slide ? c.slideAt : ahead(s, c), down: c.id }); }
const drop = (s, b, t = 0.26, kind = '', dir = 1) => { b.down = true; b.fallT = t; b.fallK = kind || (b.slide ? 'slide' : 'wrap'); b.fallAge = 0; b.fallDir = dir || 1; b.stun = Math.max(b.stun, 1.1); b.eng = -1; };
export const button = (s, id) => s.P?.icons.indexOf(id) ?? -1;

/** What the one with the ball does with its buttons, and the computer with its wits. */
function carry(s, c, dt) {
  const P = s.P, R = s.g, r = s.rng, p = c.inp ?? {}, qb = c === who(s, R.off, 'QB') && !P.gave, pl = (P.flip ? FLIPPED : PLAYS)[P.id], f = c.team === R.off ? s.dir : -s.dir, at = atOf(s, c.z), past = at > R.at + 0.3; void dt;
  if (P.kind === 'kneel') { if (P.t > 0.7) { P.kneel = true; c.move = 'knee'; c.moveT = 1.6; drop(s, c, 0.2, 'knee'); } return; } if (P.kind === 'spike') { if (P.t > 0.45) { c.throwT = 0.36; c.throwK = 'spike'; s.mark('pow', c.x, 0.5, c.z, { color: '#ffffff' }); return finish(s, { inc: true, spike: true }); } return; }
  if (P.kind === 'goal') { if (P.t > 1.2) boot(s); return; } if (P.kind === 'punt' && !P.gone && c.team === R.off) { if (P.t > 1.35) boot(s); return; }
  if (qb && !P.crossed && c.team === R.off) {
    if (P.kind === 'run' && !pl.sneak && !pl.option) { const h = who(s, R.off, 'HB') ?? who(s, R.off, 'X') ?? s.side[R.off][1]; if (h && P.t > pl.mesh && (far(h, c) < 2.4 || P.t > pl.mesh + 0.7)) { if (pl.toss) return pitch(s, c, h); hand(s, c, h); } else if (!h && P.t > 0.3) P.gave = true; return; }
    if (past && !P.crossed) P.crossed = true;
    if (P.kind === 'pass' || pl.option) {
      if (c.human >= 0) {
        if (passer(s, c, pl, dt)) return;
      } else quarterback(s, c);
      if (!past && (c.human < 0 || P.targets.length)) return;
    }
  }
  if (c.human >= 0) return runner(s, c, f, at, past, dt);
  if (P.free && c.team !== R.off && at >= 100 && P.push !== c.team && (P.t - (P.caughtAt ?? 0) > 0.15) && at > 101.5) return finish(s, { by: c.team, at, back: true });
  // A computer uses its moves when somebody is about to arrive.
  const near = foes(s, c).filter((d) => up(d) && d.eng < 0).sort((a, b) => far(a, c) - far(b, c))[0]; if (!near || c.moveT > 0 || c.tryT > 0) return; const d = far(near, c), front = (near.z - c.z) * f > 0; if (d < 3.6 && r.chance(0.11 + 0.11 * c.skill)) { c.tryT = 0.9; const m = front ? r.pick(['juke', 'spin', 'stiff', 'stiff', 'hurdle']) : 'stiff'; act(s, c, m, 0.4); if (m === 'juke') { const jd = Math.sign(c.x - near.x || 1); c.jukeDir = jd; c.vx += jd * 8.2; c.burstT = 0.3; fakeOut(s, c, 'juke', jd); } else if (m === 'spin') fakeOut(s, c, 'spin', 0); if (m === 'hurdle') { c.vy = 6; c.grounded = false; } } if (c === who(s, R.off, 'QB') && past && d < 3.2 && r.chance(0.12)) { c.slide = true; c.slideAt = atOf(s, s.ball.z); drop(s, c, 0.34, 'slide'); }
}
/** A player's quarterback. A tap is a lob, a longer press a bullet, two taps a pump fake. Returns true once the ball is gone. */
function passer(s, c, pl, dt) {
  const P = s.P, p = c.inp ?? {}, K = s.desk[c.human].held, let_fly = (i, hard, w) => { const n = w.far || p.l2 ? 8 : { classic: 0, aim: 4.6 }[s.throws] ?? 2.6, x = p.wx ?? 0, z = p.wz ?? 0; pass(s, c, s.birds[P.icons[i]], hard, { x: x * n, z: z * n }, w.high || !!p.l1); return true; };
  if (pl.option && c.tap.l1) { const h = who(s, s.g.off, 'HB'); if (h) { pitch(s, c, h); return true; } }
  if (K.soft) { const w = K.soft; w.t += dt; if (c.tap[ICONS[w.i]]) { K.soft = null; c.aim = -1; pump(s, c, s.birds[P.icons[w.i]]); return false; } if (w.t > 0.17) { K.soft = null; return let_fly(w.i, w.hard ?? false, w); } }
  else for (let i = 0; i < P.icons.length; i++) { if (P.icons[i] < 0) continue; const k = ICONS[i]; if (c.tap[k]) { c.aim = i; c.aimT = 0; K.press = { high: !!p.l1, far: !!p.l2 }; } if (c.aim !== i) continue; c.aimT += dt; const bar = s.throws === 'meter', full = bar ? FILL * 1.12 : 0.24; if (c.aimT > full) { c.aim = -1; return let_fly(i, bar ? 1.12 : true, K.press); } if (!p[k]) { c.aim = -1; if (bar && c.aimT > 0.17) return let_fly(i, c.aimT / FILL, K.press); K.soft = { ...K.press, i, t: 0, hard: !bar && c.aimT > 0.13 ? 0.5 : false }; } }
  if (P.targets.length && K.r3 > 0.22) { away(s, c); return true; } if (p.l2 && c.flick && P.targets.length) { direct(s, c, c.flick); return false; }
  if (p.r2 && c.flick && c.moveT <= 0 && P.targets.length) { const f = s.dir; c.jukeDir = c.flick === 'r' ? 1 : -1; act(s, c, 'juke', 0.34); if (c.flick === 'u') c.vz += f * 6; else if (c.flick === 'd') c.vz -= f * 7; else c.vx += (c.flick === 'r' ? -f : f) * 7.5; } return false;
}
/** The wing goes forward and the ball stays: some of those who watch it are fooled. */
function pump(s, c, e) { act(s, c, 'pump', 0.3); s.tell(c, 'swing', {}); for (const d of foes(s, c)) if (d.human < 0 && ['man', 'deep', 'zone'].includes(d.job?.k) && far(d, e) < 14 && s.rng.chance(0.55 * (1.25 - d.skill))) { d.stun = Math.max(d.stun, 0.4); d.mind.err = [bell(s.rng), bell(s.rng)]; } }
/** Playmaker: a receiver on that side leaves its route and goes where you point. */
function direct(s, c, w) { const P = s.P, f = s.dir, x = w === 'r' ? -f : w === 'l' ? f : 0, z = w === 'u' ? f : w === 'd' ? -f : 0, L = P.targets.map((i) => s.birds[i]).filter((e) => !e.down && (e.human < 0 || !e.hands)), e = L.sort((a, b) => (x ? (b.x - a.x) * x : far(a, c) - far(b, c)))[0]; if (!e || !e.job) return; const gx = clamp(e.x + x * 30, -SIDE + 1.6, SIDE - 1.6), gz = clamp(e.z + z * 36 + (x ? f * 1.5 : 0), -END + 2, END - 2); e.job = { ...e.job, sits: w === 'd', pts: [{ x: gx, z: w === 'd' ? e.z - f * 5 : gz }] }; e.leg = 0; e.go = { x: e.x, z: e.z }; tell(s, c, { u: 'Go deep!', d: 'Come back!', l: 'Break left!', r: 'Break right!' }[w], '#7ff5c0'); }
/** Momentum-driven ankle-breaker: defenders charging with speed overrun a well-timed juke, dead-leg, or spin. */
function fakeOut(s, c, kind, dir) {
  const r = s.rng, latX = -Math.cos(c.view) * dir, latZ = Math.sin(c.view) * dir; let broke = 0;
  for (const d of foes(s, c)) {
    if (!up(d) || d.eng >= 0 || d.tryT > 0.2) continue; const gap = far(d, c); if (gap < 0.9 || gap > 5.8) continue;
    const dx = (c.x - d.x) / gap, dz = (c.z - d.z) / gap, spd = hyp(d.vx, d.vz), closing = d.vx * dx + d.vz * dz;
    if (closing < 1.6 && spd < 3.4) continue;
    // A juke away from the defender's pursuit angle or a dead-leg against a sprinting defender hits hardest.
    const away = kind === 'juke' ? -(d.vx * latX + d.vz * latZ) / (spd || 1) : 0;
    const mom = clamp((closing + spd * 0.45) / 13, 0.1, 0.55), tired = c.wind < 0.22 ? 0.72 : 1;
    const base = kind === 'juke' ? 0.34 + Math.max(0, away) * 0.24 : kind === 'stop' ? 0.38 : 0.3;
    const p = clamp((base + mom * 0.52 + (c.S.turn - 1) * 0.25 - (d.skill - 0.5) * 0.24) * tired, 0.1, 0.88);
    if (!r.chance(p)) continue;
    broke++; d.missT = 0.58; d.stun = 0.32 + 0.2 * clamp(spd / 9, 0, 1); d.tryT = 0.58; d.brokeDir = dir || Math.sign(d.x - c.x) || 1;
    // Carry the defender's existing momentum past the cut point.
    const carry = clamp(spd * 0.78, 3.2, 10.5), ux = spd > 0.5 ? d.vx / spd : dx, uz = spd > 0.5 ? d.vz / spd : dz;
    d.vx = ux * carry - latX * 1.6; d.vz = uz * carry - latZ * 1.6;
    s.mark('spat', d.x, 1.1, d.z, { color: c.color });
  }
  if (broke && c.human >= 0) tell(s, c, kind === 'stop' ? 'Dead leg!' : kind === 'spin' ? 'Spun out!' : broke > 1 ? 'Ankle breaker!' : 'Juked!', '#7ff5c0');
  return broke;
}
/** A player with the ball in the open. The sticks count from where the runner is going. */
function runner(s, c, f, at, past, dt) {
  const P = s.P, R = s.g, p = c.inp ?? {}, m = c.tap, K = s.desk[c.human].held, on = s.face === f, turn = (w) => (on ? w : { u: 'd', d: 'u' }[w] ?? w), w = turn(c.flick), hold = turn(c.hold); c.tuck = !!p.r1;
  if (P.free && at >= 100 && (m.sq || m.tri) && c.team !== R.off) return knee(s, c);
  if (p.l2 && p.r2 && p.jump) { c.move = 'joy'; c.moveT = 0.15; return; } if (c.roll) { c.moveT = 0; act(s, c, 'spin', 0.45); if (c.move === 'spin') fakeOut(s, c, 'spin', 0); return; }
  if (m.sq) K.sq = 1e-3; if (K.sq) { K.sq += dt; if (!p.sq) { K.sq = 0; c.slide = true; c.slideAt = atOf(s, s.ball.z); s.tell(c, 'dash'); return drop(s, c, 0.34, 'slide'); } if (K.sq > 0.2) { K.sq = 0; c.slide = false; c.vz = f * 13; s.tell(c, 'dash'); return drop(s, c, 0.32, 'dive'); } }
  if (hold === 'u' && c.move !== 'reach' && !K.far) { K.far = true; c.moveT = 0; return act(s, c, 'reach', 0.55); } if (!c.hold) K.far = false;
  // Allow chaining a dead-leg hesitation (RS down) straight into a sharp right-stick juke.
  const chain = c.move === 'stop' && c.moveT < 0.24 && (w === 'l' || w === 'r');
  if (c.moveT > 0 && !chain) return; void past;
  if (m.circle) { act(s, c, 'spin', 0.45); if (c.move === 'spin') { c.burstT = 0.28; fakeOut(s, c, 'spin', 0); } }
  else if (m.tri) { act(s, c, 'hurdle', 0.55); c.vy = 6.4; c.grounded = false; }
  else if (m.jump) act(s, c, 'stiff', 0.5);
  else if (w === 'u') act(s, c, 'truck', 0.5);
  else if (w === 'd') { act(s, c, 'stop', 0.38); if (c.move === 'stop') { c.vx *= 0.16; c.vz *= 0.16; fakeOut(s, c, 'stop', 0); } }
  else if (w) { const k = w === 'r' ? 1 : -1; c.jukeDir = k; act(s, c, 'juke', 0.36); if (c.move === 'juke') { const fresh = c.wind < 0.22 ? 0.72 : 1, lat = (9.6 + (c.sprint ? 1.4 : 0)) * fresh * ratK(c.R?.elu, 0.12); c.vx = c.vx * 0.68 + -Math.cos(c.view) * k * lat; c.vz = c.vz * 0.68 + Math.sin(c.view) * k * lat; c.burstT = 0.4; fakeOut(s, c, 'juke', k); } }
  else if (m.l1) { const h = s.side[c.team].filter((b) => b !== c && up(b) && (b.z - c.z) * f < 0.6 && far(b, c) < 12).sort((a, b) => far(a, c) - far(b, c))[0]; if (h) return pitch(s, c, h); }
}
const hits = (d) => d.tap.sq || d.flick === 'u' || d.flick === 'd';
function act(s, b, k, t) { if (b.wind < 0.1) return; b.move = k; b.moveT = t; b.wind = Math.max(0, b.wind - 0.14); s.tell(b, 'dash'); }
function take(s, b) { const P = s.P, o = s.ball; Object.assign(o, { mode: 'held', by: b.id, to: -1 }); P.last = b.team; P.hit = -9; const h = b.human < 0 && spare(s, b.team, b); if (h) { pilot(s, h, b); tell(s, b, 'You have it', '#ffd21f'); } b.hands = false; }
function hand(s, q, h) { s.P.gave = true; s.P.key = Math.min(s.P.key, s.P.t); s.P.runner = h.id; q.throwT = 0.3; q.throwK = 'hand'; h.catchT = 0.28; h.catchK = 'safe'; s.tell(h, 'tick'); take(s, h); }
/** Backwards or sideways: free to do at any time, but on the ground it is anybody's ball. */
function pitch(s, a, b) { const o = s.ball, T = Math.max(0.28, far(a, b) / 17), P = s.P, tx = b.x + b.vx * T, tz = b.z + b.vz * T; P.gave = true; P.key = Math.min(P.key, P.t); P.runner = b.id; a.tried = true; a.throwT = 0.36; a.throwK = 'pitch'; Object.assign(o, { mode: 'air', by: -1, to: b.id, lateral: true, from: a.id, T, t: 0, tx, tz, vx: (tx - o.x) / T, vz: (tz - o.z) / T, vy: (1.5 - o.y) / T + (BG * T) / 2 }); b.tried = false; s.tell(a, 'swing', {}); }

/** Seconds until the power meter is full, and how good a throw let go at u is: gold right in the middle, blue around it, red beyond. */
export const FILL = 0.78, GOLD = [0.6, 0.7], BLUE = [0.34, 0.86];
export const gradeOf = (u) => (u >= GOLD[0] && u <= GOLD[1] ? 'gold' : u >= BLUE[0] && u <= BLUE[1] ? 'blue' : u > BLUE[1] ? 'red' : 'short');
/** The passer is out of the pocket, or has been waiting for a long time. */
const roaming = (s, c) => !!c && !s.P.gave && !s.P.crossed && c === who(s, s.g.off, 'QB') && (Math.abs(c.x - s.x0) > 9 || s.P.t > 4.2);
const X0 = (s) => s.x0;
/** The passer throws to where the bird will be. hard: a bullet, a half a touch pass between the two; false a lob that drops over the defense. With the power meter it is how full it was. */
export function pass(s, q, e, hard, nudge = null, high = false) {
  const P = s.P, o = s.ball, r = s.rng, R = s.g; if (!e || o.by !== q.id) return;
  const meter = q.human >= 0 && s.throws === 'meter' && typeof hard === 'number', mark = meter ? gradeOf(hard) : '';
  const power = meter ? clamp((hard - 0.16) / 0.68, 0, 1) : Number(hard);
  // Clear separation between lob (high arc over LBs), touch (layered into windows), and bullet (laser).
  const fast = (22.5 + 20 * power) * ratK(q.R?.thp, 0.06);
  if (mark) tell(s, q, { gold: 'Perfect!', blue: 'Good throw', red: 'Too much', short: 'Soft' }[mark], { gold: '#ffd21f', blue: '#7fdcff', red: '#ff7a7a' }[mark] ?? '#fff3d1');
  const at = atOf(s, q.z); let T = 0.5, t;
  for (let i = 0; i < 4; i++) { t = foresee(s, e, T); T = clamp(hyp(t.x - o.x, t.z - o.z) / fast, 0.28, 3.6); }
  if (nudge) { t.x += nudge.x; t.z += nudge.z; }
  const sure = (mark ? { gold: 0.22, blue: 0.78, red: 1.9, short: 1.12 }[mark] : 1) * (q.human >= 0 && s.throws === 'aim' && nudge ? 0.7 + 0.13 * hyp(nudge.x, nudge.z) : 1);
  if (mark === 'red') { const l = hyp(t.x - o.x, t.z - o.z) || 1, k = (hard - BLUE[1]) * 14; t.x += ((t.x - o.x) / l) * k; t.z += ((t.z - o.z) / l) * k; }
  const k = q.human >= 0 ? 0.87 : q.skill, d = hyp(t.x - o.x, t.z - o.z);
  const rush = foes(s, q).some((b) => up(b) && b.eng < 0 && far(b, q) < 3.6);
  const qSpd = hyp(q.vx, q.vz), txu = (t.x - o.x) / (d || 1), tzu = (t.z - o.z) / (d || 1);
  const crossBody = qSpd > 4.2 && (q.vx * txu + q.vz * tzu) / qSpd < -0.25;
  const feet = qSpd < 2.2 ? 0.84 : crossBody ? 1.55 : qSpd > 5.5 ? 1.28 : 1;
  const sd = d * (0.012 + 0.032 * (1 - k)) * (rush ? 1.58 : 1) * feet * (power > 0.75 ? 1 : 0.9) * sure / ((worn(q) ? touch(q) : 1) * q.S.steady ** 0.4 * ratK(q.R?.tha, 0.14));
  t.x += bell(r) * 1.35 * sd; t.z += bell(r) * 1.35 * sd;
  if (q.human >= 0 && !mark) { if (rush) tell(s, q, 'Under pressure!', '#ffd21f'); else if (crossBody) tell(s, q, 'Off balance!', '#ffc9e3'); }
  const lim = 46 * YD * q.S.dash ** 0.25 * 1.35; if (d > lim) { const c = lim / d; t.x = o.x + (t.x - o.x) * c; t.z = o.z + (t.z - o.z) * c; }
  if (at > R.at + 0.2) P.fouls.push({ type: 'forward', by: R.off, at, bird: q.id }); for (const b of s.side[R.off]) if (LINE.includes(ROLES[b.seat]) && atOf(s, b.z) > R.at + 3.2 && !P.fouls.some((z) => z.type === 'downfield')) P.fouls.push({ type: 'downfield', by: R.off, at: R.at, bird: b.id });
  P.thrown = true; P.threwAt = P.t; P.passer = q.id; P.air = at; q.stat.att++; P.high = high; P.touch = power > 0.2 && power < 0.75; q.throwT = 0.42; q.throwK = fast > 35 ? 'bullet' : 'lob';
  throwIt(s, t.x, high ? 3.25 : power < 0.25 ? 2.3 : 2.05, t.z, T, e.id); s.tell(q, 'swing', { heavy: fast > 35 }); const h = e.human < 0 && spare(s, e.team, e); if (h) pilot(s, h, e); e.grab = ''; e.grabT = 0;
}
function throwIt(s, x, y, z, T, to) { const o = s.ball; for (const b of s.birds) { b.tried = false; b.grabT = 0; } Object.assign(o, { mode: 'air', by: -1, to, lateral: false, tipped: false, T, t: 0, sx: o.x, sz: o.z, tx: x, tz: z, vx: (x - o.x) / T, vz: (z - o.z) / T, vy: (y - o.y) / T + (BG * T) / 2 }); s.P.aired = s.P.t; for (const b of s.birds) b.mind.late = s.P.t + 0.1 + 0.28 * (1 - b.skill); }
/** Out of the pocket and past the line it is allowed; from inside with nobody near, it is grounding. */
function away(s, q) { const P = s.P, R = s.g, side = Math.sign(q.x) || 1, out = Math.abs(q.x - s.x0) > 5.5, x = side * (SIDE + 6), z = q.z + s.dir * 16, near = P.targets.some((i) => hyp(s.birds[i].x - side * SIDE, s.birds[i].z - z) < 12); if (!(out && (z - s.los) * s.dir > 0) && !near) P.fouls.push({ type: 'grounding', by: R.off, at: atOf(s, q.z), bird: q.id }); P.thrown = P.away = true; P.passer = q.id; P.threwAt = P.t; q.stat.att++; q.throwT = 0.4; q.throwK = 'lob'; throwIt(s, x, 1, z, clamp(hyp(x - q.x, z - q.z) / 30, 0.5, 1.6), -1); }
/** Where a receiver will be T seconds from now if it keeps to its route (accounting for sharp route breaks and sitting zones). */
function foresee(s, e, T) {
  const J = e.job, v = leadSpeed(s, e) * 1.08; if (J?.k !== 'route' || (e.human >= 0 && e.hands)) return { x: clamp(e.x + e.vx * T, -SIDE + 1.2, SIDE - 1.2), z: clamp(e.z + e.vz * T, -END + 1.5, END - 1.5) };
  let x = e.x, z = e.z, left = v * T, i = e.leg, dx = 0, dz = s.dir;
  while (left > 0 && i < J.pts.length) {
    const q = J.pts[i], d = hyp(q.x - x, q.z - z);
    if (d > 1e-3) { dx = (q.x - x) / d; dz = (q.z - z) / d; }
    if (d <= left) { x = q.x; z = q.z; left = Math.max(0, left - d - (i + 1 < J.pts.length ? 1.1 : 0)); i++; }
    else { x += dx * left; z += dz * left; left = 0; }
  }
  if (left > 0 && !J.sits) { x += dx * left; z += dz * left; }
  return { x: clamp(x, -SIDE + 1.1, SIDE - 1.1), z: clamp(z, -END + 1.6, END - 1.6) };
}
/** Reading the field: progressions, underneath lane defenders (touch over bullets), and scramble sense. */
function quarterback(s, q) {
  const P = s.P, R = s.g, pl = (P.flip ? FLIPPED : PLAYS)[P.id], M = q.mind, r = s.rng; if (P.called !== undefined && P.t > 0.55 && !s.birds[P.called].down) { const e = s.birds[P.called]; return pass(s, q, e, far(e, q) < 28 ? 0.5 : false); } if (P.t < (M.look ?? (pl.screen ? 1.2 : pl.hail ? 2.5 : P.id === 'slants' ? 0.72 : pl.fake ? 1.65 : 1.3))) return; M.look = P.t + 0.11 + 0.13 * (1 - q.skill);
  if (pl.option) { const d = foes(s, q).filter((b) => up(b) && b.eng < 0).sort((a, b) => far(a, q) - far(b, q))[0], h = who(s, R.off, 'HB'); M.look = P.t; if (d && h && far(d, q) < 3.6 && P.t > 0.5 && r.chance(0.7)) pitch(s, q, h); return; }
  const D = foes(s, q), rush = D.filter((b) => up(b) && b.eng < 0 && b.job?.k === 'rush' && far(b, q) < 4.2).length > 0, need = toGo(R); let best = null, top = -99;
  for (const id of P.targets) {
    const e = s.birds[id]; if (e.down) continue; const long = hyp(e.x - q.x, e.z - q.z); if (long > 80) continue;
    const quick = long < 24, T = clamp(long / (quick ? 40 : long < 42 ? 32 : 23), 0.3, 3.2), t = foresee(s, e, T), gain = atOf(s, t.z) - R.at;
    let open = 9, laneBlock = false;
    for (const d of D) {
      const reach = Math.max(0, T - 0.32) * 6.5;
      open = Math.min(open, hyp(d.x + d.vx * 0.32 - t.x, d.z + d.vz * 0.32 - t.z) - reach * 0.26);
      const u = clamp(((d.x - q.x) * (t.x - q.x) + (d.z - q.z) * (t.z - q.z)) / Math.max(1, long * long), 0, 1);
      if (u > 0.16 && u < 0.88) {
        const off = hyp(q.x + (t.x - q.x) * u - d.x, q.z + (t.z - q.z) * u - d.z);
        if (off < 2.2) laneBlock = true;
        if (quick || T < 0.9) open = Math.min(open, off + 0.55);
      }
    }
    const style = quick && !laneBlock && gain < 15 ? true : (laneBlock || (long >= 20 && long < 44)) ? 0.5 : false;
    const w = Math.min(open, 5.2) * 1.08 + clamp(gain, -4, 24) * 0.055 + (gain >= need ? 0.95 : 0) + (pl.screen && ROLES[e.seat] === 'HB' ? 2.3 : 0) + (pl.hail ? gain * 0.05 : 0) + bell(r) * (1 - q.skill) * 1.85;
    if (w > top) { top = w; best = { e, open, hard: style }; }
  }
  if (best && (pl.hail || best.open > 3.15 - Math.max(0, P.t - 1.65) * 0.58 - (rush ? 0.95 : 0))) return pass(s, q, best.e, best.hard);
  if ((rush && P.t > 1.6 && r.chance(0.35)) || P.t > 4.8) { if (r.chance(0.5) && Math.abs(q.x - s.x0) > 5.5) away(s, q); else M.scram = true; }
}

// ---------- the ball in the air and on the ground
function boot(s) {
  const P = s.P, o = s.ball, M = s.meter, R = s.g, q = who(s, R.off, 'QB'), f = s.dir, th = { goal: 0.8, punt: 0.98, kick: P.id === 'deep' ? 0.82 : P.id === 'squib' ? 0.3 : 0.42 }[P.kind], reach = { goal: 57 * M.p + 4, punt: 53 * M.p, kick: P.id === 'deep' ? 67 * M.p : P.id === 'squib' ? 40 : 12.5 }[P.kind] * YD * q.S.dash ** 0.2, v = Math.sqrt((BG * reach) / Math.sin(2 * th)), a = M.a * (P.kind === 'goal' ? 0.13 : P.id === 'onside' ? 0.4 : 0.24) + (P.id === 'onside' ? 0.7 : 0) + (M.aim ?? 0) * 0.28; P.gone = true; P.kicked = P.t; q.kickT = 0.52; q.kickK = P.kind; s.tell(q, 'crack', { q: M.p }); s.mark('pow', o.x, 0.6, o.z, { color: '#ffffff' });
  const block = foes(s, q).filter((b) => up(b) && b.eng < 0 && hyp(b.x - o.x, b.z - o.z) < 3.2)[0]; if (block && P.kind !== 'kick' && s.rng.chance(0.55)) { P.blocked = true; shout(s, 'Blocked!', hue(s, block.team)); if (P.kind === 'punt') { P.kind = 'run'; P.free = false; } Object.assign(o, { mode: 'loose', by: -1, y: 1.4, vx: bell(s.rng) * 6, vy: 6, vz: -f * (3 + s.rng.next() * 4) }); s.mark('pow', o.x, 1.5, o.z, { color: block.color }); return; }
  // Straight at the middle of the posts when the meter was stopped dead centre.
  const aim = P.kind === 'goal' ? Math.atan2(-o.x * 1, (END * f - o.z) * f) : 0, w = aim - f * a, y = Math.max(o.y, 0.5); Object.assign(o, { mode: P.kind === 'goal' ? 'goal' : 'boot', by: -1, y, vx: Math.sin(w) * Math.cos(th) * v, vz: Math.cos(w) * Math.cos(th) * v * f, vy: Math.sin(th) * v, bounced: false }); if (P.kind === 'goal') { q.stat.fga += R.mode === 'try' ? 0 : 1; const hurt = foes(s, q).filter((b) => b.human < 0 && b.owner < 0); if (s.rng.chance(0.006) && hurt.length) P.fouls.push({ type: s.rng.chance(0.4) ? 'roughKick' : 'runInto', by: 1 - R.off, at: R.at, bird: hurt[0].id }); }
  const land = landing(o); P.land = { x: land.x, z: land.z }; for (const b of s.birds) b.tried = false; P.crossed = true; P.free = P.kind !== 'goal'; if (P.kind === 'punt') turnRound(s);
}
/** The camera and the sticks change ends: from now on everybody looks the way the other team runs. Once a play. */
function turnRound(s) { if (s.P.swung) return; s.P.swung = true; s.face = -s.face; s.swing = Math.PI; }
const TURN = 4.6;
const landing = (o) => { const T = (o.vy + Math.sqrt(o.vy * o.vy + 2 * BG * Math.max(0, o.y - 1.6))) / BG; return { x: o.x + o.vx * T, z: o.z + o.vz * T, T }; };
function fall(o, dt) { o.vy -= BG * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.spin += dt * 14; }
function fly(s, dt) {
  const o = s.ball, P = s.P, R = s.g, r = s.rng;
  // The passer is out of bounds for everybody once the ball has been gone for a moment.
  if (P.thrown && !P.roughed && !P.turned && P.t - P.threwAt > 0.4 && P.t - P.threwAt < 2.5) { const q = s.birds[P.passer], d = up(q) && foes(s, q).find((b) => b.human >= 0 && hits(b) && far(b, q) < 2.1); if (d) { P.roughed = true; drop(s, q, 0.3); s.mark('pow', q.x, 1.4, q.z, { color: d.color }); P.fouls.push({ type: 'rough', by: d.team, at: R.at, bird: d.id }); } } else if (P.thrown && P.roughed === undefined) { P.roughed = false; const L = s.side[1 - R.off].filter((b) => b.owner < 0 && b.job?.k === 'rush' && far(b, s.birds[P.passer]) < 3); if (L.length && r.chance(0.02)) { P.roughed = true; drop(s, s.birds[P.passer], 0.3); P.fouls.push({ type: 'rough', by: 1 - R.off, at: R.at, bird: L[0].id }); } }
  if (o.mode === 'snap') { const b = s.birds[o.to], T = 0.24 + far(o, b) * 0.004; o.t += dt; const k = Math.min(1, dt / Math.max(dt, T - o.t + dt)); o.x += (b.x - o.x) * k; o.z += (b.z - o.z) * k; o.y += (1.6 - o.y) * k; if (o.t >= T) { Object.assign(o, { mode: 'held', by: b.id, to: -1 }); P.last = b.team; if (P.kind === 'goal') { b.stun = 0; } } return; }
  if (o.mode === 'tee') { if (P.t > 0.95) boot(s); return; }
  if (o.mode === 'goal') { const z0 = o.z; fall(o, dt); if ((o.z - END * s.dir) * s.dir >= 0 && (z0 - END * s.dir) * s.dir < 0) { P.good = Math.abs(o.x) < POST && o.y > BAR; if (P.good) { const q = who(s, R.off, 'QB'); if (R.mode !== 'try') q.stat.fg++; s.mark('boom', o.x, o.y, o.z, { color: q.color }); } } if (o.y < 0.2 || Math.abs(o.z) > END + 12) return finish(s, P.good ? { good: true } : { missed: true }); return; }
  if (o.mode === 'boot') return kicked(s, dt);
  if (o.mode === 'air') return airborne(s, dt);
  if (o.mode === 'loose') {
    fall(o, dt); o.vx *= Math.exp(-0.5 * dt); o.vz *= Math.exp(-0.5 * dt); if (o.y < 0.3) { o.y = 0.3; o.vy = o.vy < -1.5 ? -o.vy * 0.45 : 0; o.vx = o.vx * 0.8 + bell(r) * Math.abs(o.vy) * 0.35; o.vz = o.vz * 0.8 + bell(r) * Math.abs(o.vy) * 0.35; if (!o.vy) { o.vx *= Math.exp(-2.5 * dt); o.vz *= Math.exp(-2.5 * dt); } }
    if (Math.abs(o.x) > SIDE || Math.abs(o.z) > END) return finish(s, { by: null, at: atOf(s, o.z), out: true }); if (P.t - (P.loose ?? 0) < 0.22) return;
    for (const b of [...s.birds].sort((a, c) => far(a, o) - far(c, o))) { if (!up(b) || b.eng >= 0) continue; const d = far(b, o); if (d > 1.25) break; if (o.y > 2.6 || b.tryT > 0) continue; if (r.chance(0.4 + 0.25 * b.skill)) return gather(s, b); b.tryT = 0.35; o.vx += bell(r) * 4; o.vz += bell(r) * 4; o.vy = 2; }
  }
}
function gather(s, b) {
  const P = s.P, R = s.g; if (P.fumbled) P.fumbled.got = b.id; b.catchT = 0.45; b.catchK = 'scoop'; s.mark('catch', b.x, 1.2, b.z, { color: b.color }); s.tell(b, 'tick'); if (P.free && P.crossed && P.touched && b.team === R.off) { take(s, b); return finish(s, { by: b.team, at: atOf(s, b.z) }); } if (b.team !== R.off) P.turned = true; take(s, b); P.fell = true; if (Math.abs(atOf(s, b.z) - 50) > 50 && P.push === null) P.push = other(b.team);
}
/** Kick-offs and punts: caught, waved for, let go, or won back. */
function kicked(s, dt) {
  const o = s.ball, P = s.P, R = s.g, r = s.rng, was = o.y; fall(o, dt); const at = atOf(s, o.z), A = R.off, D = 1 - A, punt = P.kind === 'punt'; if (o.y < 0.3 && was >= 0.3 - 1e-6) { if (at >= 100) return finish(s, { by: null, at, back: true }); o.y = 0.3; o.bounced = true; o.vy = Math.abs(o.vy) > 2 ? Math.abs(o.vy) * 0.42 : 0; o.vx = o.vx * 0.62 + bell(r) * 3; o.vz = o.vz * (0.5 + r.next() * 0.25); if (P.id === 'onside' && !P.hop) { P.hop = true; o.vy = 8; } }
  if (Math.abs(o.x) > SIDE) return finish(s, { by: null, at, outKick: true }); if (at >= 110) return finish(s, { by: null, at, back: true }); if (at >= 100 && o.y < 0.4) return finish(s, { by: null, at, back: true });
  for (const b of s.birds) { if (!up(b) || o.y > 3.3 || far(b, o) > 1.5 * b.S.reach ** 0.5 || b.tried || (b.team === A && P.t - P.kicked < 0.7)) continue; const run = at - R.at;
    if (b.team === D) { const early = !o.bounced; if (early && b.human >= 0 && b.tap?.none) continue; b.tried = true; P.touched = true; if (b.fair) { b.catchT = 0.48; b.catchK = 'safe'; return finish(s, { by: D, at, fair: true, down: b.id }); } if (r.chance((early ? 0.022 : 0.12) * (1.4 - b.skill))) { b.catchT = 0.45; b.catchK = 'muff'; shout(s, 'Muffed!', '#ff7a7a'); P.loose = P.t; Object.assign(o, { mode: 'loose', vx: bell(r) * 5, vy: 4, vz: bell(r) * 5 }); return; } b.catchT = 0.48; b.catchK = 'high'; P.turned = true; P.caughtAt = P.t; P.stays = at >= 101 && r.chance(clamp(0.45 + (at - 101) * 0.18, 0, 0.95)); P.push = at >= 95 ? A : D; if (at >= 95 && at < 100) P.near = P.t; take(s, b); s.mark('catch', b.x, 1.5, b.z, { color: b.color }); s.tell(b, 'tick'); return; }
    if (!o.bounced && at < 99 && foes(s, b).some((d) => d.job?.k === 'return' && far(d, P.land ?? o) < 3 && far(b, d) < 1.6)) { P.fouls.push({ type: 'catchHit', by: A, at, bird: b.id }); continue; }
    if (punt || run < 10) { if (!punt && run < 10) { shout(s, 'Touched before ten yards', '#ffd21f'); return finish(s, { by: D, at }); } return finish(s, { by: D, at: Math.min(at, 99) }); } if (P.t - P.kicked > 0.4) { take(s, b); return finish(s, { by: A, at }); } }
  if (hyp(o.vx, o.vz) < 0.8 && o.y < 0.5 && !o.vy) finish(s, { by: D, at });
}
/** Smart catch-type fallback for AI receivers (or players who haven't picked a catch button). */
function autoGrab(s, b, near) {
  const P = s.P, R = s.g, edge = Math.abs(b.x) > SIDE - 3.6 || Math.abs(b.z) > END - 3.6;
  if (edge || (near < 2.2 && (R.down >= 3 || atOf(s, b.z) >= R.line))) return 'safe';
  if (P.high || (near < 2.4 && s.ball.y > 2.35)) return 'high';
  return near > 2.6 ? 'run' : '';
}
function airborne(s, dt) {
  const o = s.ball, P = s.P, R = s.g, r = s.rng, A = R.off; o.t += dt; fall(o, dt);
  const tgt = o.to >= 0 ? s.birds[o.to] : null, sx = o.sx ?? o.x, sz = o.sz ?? o.z;
  const fdx = o.tx - sx, fdz = o.tz - sz, fLen = hyp(fdx, fdz) || 1, fux = fdx / fLen, fuz = fdz / fLen;
  // Gather every bird in reach and sort by catch-point leverage (so offense & defense fairly contest instead of array index order).
  const cand = [];
  for (const b of s.birds) {
    if (b.tried || !up(b) || (b.id === o.from && o.lateral) || (b.id === P.passer && !o.tipped)) continue;
    if (b.team === A && !o.lateral && !o.tipped && LINE.includes(ROLES[b.seat])) continue;
    const d = far(b, o), me = b.human >= 0, mate = b.team === (o.lateral ? s.birds[o.from].team : A);
    const g = me ? b.grab : '', spec = me && b.spec, swat = b.swatT > 0;
    const reach = 1.9 * b.S.reach ** 0.4 + (spec ? 0.65 : 0) + (mate && g === 'high' ? 0.32 : 0) + (!mate && (g === 'run' || swat) ? 0.42 : 0);
    const leap = 3.35 + (b.S.jump - 1) * 0.65 + (b.y > 0.2 ? 0.95 : 0) + (g === 'high' ? 0.65 : 0) + (spec ? 0.55 : 0) + (!mate && g === 'run' ? 0.55 : 0) + (swat ? 1.05 : 0);
    if (d > reach || o.y > leap + 0.9 || o.y < 0.15) continue;
    const nx = o.x + o.vx * dt, nz = o.z + o.vz * dt, closer = hyp(b.x - nx, b.z - nz) < d - 1e-4;
    if (closer && d > 0.55) continue;
    if (o.t < 0.12 && !o.lateral && !swat) continue;
    // Undercutting / in-front leverage along the flight line beats a trailing bird.
    const along = (b.x - sx) * fux + (b.z - sz) * fuz, tgtAlong = tgt ? (tgt.x - sx) * fux + (tgt.z - sz) * fuz : along;
    const inFront = !mate && tgt ? tgtAlong - along : 0;
    const timed = me && b.grabT > 0 && b.grabT < 0.55;
    const prio = d - (inFront > 0.3 ? 0.45 : 0) - (timed ? 0.3 : 0) - (!mate && (g === 'run' || swat) ? 0.2 : 0) - (mate && g === 'high' ? 0.2 : 0);
    cand.push({ b, d, me, mate, g, spec, swat, leap, inFront, timed, prio });
  }
  cand.sort((a, c) => a.prio - c.prio);
  for (const { b, d, me, mate, g: rawG, spec, swat, leap, inFront, timed } of cand) {
    b.tried = true;
    const k = me ? 0.76 + (rawG ? 0.1 : 0) : b.skill;
    const nearList = foes(s, b).filter(up).sort((a, c) => far(a, b) - far(c, b)), foe = nearList[0], near = foe ? far(foe, b) : 9;
    if (mate) {
      const g = rawG || (!me && !o.lateral ? autoGrab(s, b, near) : '');
      const foePlay = foe && foe.human >= 0 ? foe.grab : '';
      const cthBonus = (ratK(near < 2.4 ? b.R?.cit : b.R?.cth, 0.12) - 1) * 0.55;
      let p = 0.94 - Math.max(0, d - 0.7) * 0.28 - (near < 1.5 ? 0.36 : near < 2.6 ? 0.19 : 0) - clamp(Math.abs(atOf(s, b.z) - R.at) - 14, 0, 26) * 0.0085 + (k - 0.5) * 0.14 + cthBonus - (o.tipped ? 0.38 : 0) - (o.y > leap ? 0.18 : 0);
      if (g === 'safe') p += 0.14;
      if (g === 'high') p += near < 2.8 ? 0.22 + (b.S.jump - 1) * 0.12 + (ratK(b.R?.spc, 0.1) - 1) * 0.4 : -0.02;
      if (g === 'run') p += near < 1.8 ? -0.14 : 0.02;
      if (spec) p += (ratK(b.R?.spc, 0.12) - 1) * 0.5 - 0.04;
      if (P.high) p += g === 'high' || spec ? 0.05 : -0.08;
      if (foe && near < 2.1 && foePlay === 'safe') p -= g === 'safe' ? 0.04 : 0.12; // defender playing receiver jars the catch point
      if (o.lateral) p = 0.97;
      b.grab = g;
      if (r.chance(clamp(p, 0.05, 0.985))) return caught(s, b);
      if (o.lateral) continue;
      tip(s, b, near < 2.4 ? 'Broken up' : 'Dropped', false); return;
    }
    // Defense pass breakup / interception / play receiver mechanics .
    const line = o.t < o.T * 0.58, atLine = o.t < 0.28 && o.y < 3.4;
    if (atLine && swat && r.chance(0.45 + 0.25 * k)) { tip(s, b, 'Batted down!', true); return; }
    // Play Receiver (Cross): stays on the receiver's body for a knockout hit instead of lunging for an INT.
    if (me && rawG === 'safe' && tgt && far(b, tgt) < 2.8 && !o.tipped) { b.hitK = 'knock'; b.hitT = 0.55; continue; }
    // Swat (Square) or jump-swat: reliable PBU with clean deflection away from the WR.
    if (rawG === 'run' || swat) {
      const swatP = (line && !swat ? 0.42 : 0.88) * (inFront > -0.6 ? 1 : 0.78) * (timed ? 1.12 : 1);
      if (r.chance(clamp(swatP, 0.15, 0.96))) { if (me) tell(s, b, timed ? 'Perfect swat!' : 'Swatted!', '#7ff5c0'); tip(s, b, 'Swatted!', true); return; }
      continue;
    }
    // Play Ball (Triangle) or AI defender: undercut/in-front gives high INT chance, trailing risks getting beat.
    const posMul = inFront > 0.4 ? 1.45 : inFront < -0.9 ? 0.45 : 1;
    const wrHigh = tgt && tgt.grab === 'high' && far(b, tgt) < 2.2 ? 0.62 : 1;
    const lurk = me && rawG === 'high' ? (timed ? 3.1 : 2.3) : rawG === 'safe' ? 0.45 : 1;
    const pickP = (line ? 0.008 : 0.028 + 0.032 * k) * (d < 1.1 ? 1.05 : 0.72) * (P.away ? 0.2 : 1) * lurk * posMul * wrHigh * (P.high ? 0.55 : 1);
    if (r.chance(clamp(pickP, 0, 0.85))) { P.pick = true; if (me && timed) tell(s, b, 'User pick!', '#ffd21f'); return caught(s, b); }
    const pbuP = (line ? 0.06 : 0.44 + 0.24 * k) * (inFront > 0.2 ? 1.2 : inFront < -0.9 ? 0.68 : 1) * (rawG === 'high' ? 0.85 : 1);
    if (r.chance(clamp(pbuP, 0.05, 0.92))) { tip(s, b, 'Broken up', true); return; }
    // Risk/reward on Play Ball: lunging for an INT while trailing causes a brief stumble.
    if (me && rawG === 'high' && inFront < -0.4) { b.missT = 0.44; b.stun = 0.32; }
  }
  if ((Math.abs(o.x) > SIDE && o.y < 6) || Math.abs(o.z) > END + 1) { if (o.lateral) return finish(s, { by: null, at: atOf(s, o.z), out: true }); return finish(s, { inc: true }); }
  if (o.y < 0.25) { if (o.lateral) { o.mode = 'loose'; o.vy = 3; P.loose = P.t; P.fumbled = { team: P.last, bird: o.from, at: atOf(s, o.z), got: -1 }; shout(s, 'Loose ball!', '#ff7a7a'); return; } finish(s, { inc: true }); }
}
function tip(s, b, word, def = false) {
  const o = s.ball, r = s.rng; o.tipped = true;
  // Defensive swats knock the ball away from the target instead of floating straight up into their hands.
  const tgt = def && o.to >= 0 ? s.birds[o.to] : null;
  const ax = tgt ? Math.sign(o.x - tgt.x || bell(r)) * 3.8 : bell(r) * 2.4, az = tgt ? Math.sign(o.z - tgt.z || -s.dir) * 3.2 : bell(r) * 2.4;
  o.vx = o.vx * 0.15 + ax + bell(r) * 1.4; o.vz = o.vz * 0.15 + az + bell(r) * 1.4; o.vy = def && word === 'Swatted!' ? 1.8 + r.next() * 1.4 : 2.5 + r.next() * 2;
  b.catchT = 0.42; b.catchK = word === 'Dropped' ? 'muff' : 'tip'; s.P.tip = word; s.mark('spat', o.x, o.y, o.z); s.tell(b, 'tick');
}
/** Knockout PBU: jarring a freshly caught pass loose right at the catch point . */
function knockout(s, c, d, big, knock) {
  const P = s.P, o = s.ball, r = s.rng;
  if (!P.complete || P.turned || P.t - (P.caughtAt ?? -9) > 0.42) return false;
  const k = P.catchStyle || '';
  const base = k === 'safe' ? 0.08 : k === 'high' ? 0.24 : k === 'run' ? 0.56 : 0.36;
  const mult = (big ? 1.35 : knock ? 1.28 : 0.72) * clamp((d.S.steady / c.S.steady) ** 0.45, 0.75, 1.35) * (ratK(d.R?.pow, 0.14) / ratK(c.R?.cit, 0.14));
  if (!r.chance(clamp(base * mult, 0.04, 0.85))) return false;
  P.complete = false; P.catcher = undefined; P.tip = 'Jarred loose!'; P.gave = false; P.free = false;
  c.catchT = 0.45; c.catchK = 'muff'; c.bumpT = 0.42; c.bumpF = 1; c.bumpSide = Math.sign(c.x - d.x) || 1;
  s.mark('pow', c.x, 1.6, c.z, { color: d.color }); s.tell(d, 'bump', { force: 0.75 }); s.tell(c, 'hurt');
  Object.assign(o, { mode: 'air', by: -1, to: -1, tipped: true, vx: (c.x - d.x) * 2.5 + bell(r) * 3, vy: 2.2, vz: (c.z - d.z) * 2.5 + bell(r) * 3 });
  shout(s, 'Jarred loose!', d.color, 1.4);
  return finish(s, { inc: true, quiet: true }), true;
}
/** One foot in bounds makes it a catch. The inner foot counts, and a bird reaching for the line drags its toes. */
function caught(s, b) {
  const o = s.ball, P = s.P, R = s.g, lat = o.lateral, grabK = b.grab;
  const drag = grabK === 'safe' ? 1.18 : grabK === 'high' ? 0.7 : b.human >= 0 ? 0.52 : 0.38 + 0.6 * b.skill;
  const inner = Math.abs(b.x) - drag, deep = Math.abs(b.z) - drag;
  if (!lat && (inner > SIDE || deep > END)) { b.catchT = 0.48; b.catchK = 'toe'; shout(s, 'Caught, but no foot in bounds', '#ffc9e3'); return finish(s, { inc: true, quiet: true }); }
  const toeDrag = !lat && (Math.abs(b.x) + 1.15 > SIDE || Math.abs(b.z) + 1.15 > END);
  b.catchT = 0.55; b.catchK = P.pick ? 'pick' : b.spec ? 'spec' : toeDrag ? 'toe' : grabK === 'high' || o.y > b.y + 2.35 ? 'high' : grabK === 'safe' ? 'safe' : 'run';
  s.mark('catch', o.x, o.y, o.z, { color: b.color }); s.tell(b, 'tick'); P.caughtAt = P.t; P.catchStyle = grabK; P.gave = true; P.free = true; const at = atOf(s, b.z);
  if (P.pick && lat) { P.pick = false; P.turned = b.team !== R.off; P.fumbled = { team: 1 - b.team, bird: o.from, at, got: b.id }; if (at < 0 || at > 100) P.push = 1 - b.team; shout(s, 'Stolen!', b.color); }
  else if (P.pick) { P.turned = true; b.stat.ints++; s.birds[P.passer].stat.pint++; shout(s, 'Intercepted!', b.color); turnRound(s); P.push = at <= 100 && at > 95 || at > 100 ? R.off : b.team; if (at > 95 && at <= 100) P.near = P.t; }
  else if (!lat) { P.catcher = b.id; P.complete = true; }
  const nearFoe = foes(s, b).filter(up).sort((a, c) => far(a, b) - far(c, b))[0];
  if (!P.pick && !lat && grabK === 'safe') {
    b.vx *= 0.22; b.vz *= 0.22;
    // Possession catch secures the ball to the turf when a defender is closing or right on the sideline.
    if ((nearFoe && far(nearFoe, b) < 2.6) || toeDrag) { b.slide = true; b.slideAt = at; drop(s, b, 0.22, 'slide'); if (b.human >= 0) tell(s, b, 'Possession catch!', '#7fdcff'); }
  } else if (!P.pick && !lat && grabK === 'run') {
    b.vx *= 1.18; b.vz *= 1.18; b.burstT = 0.32;
  }
  for (const d of foes(s, b)) if (d.human >= 0 && (d.grab === 'safe' || d.hitK === 'knock') && far(d, b) < 3.2) { d.hitK = 'knock'; d.hitT = 0.52; }
  for (const q of s.birds) { q.grab = ''; q.grabT = 0; }
  take(s, b); if (Math.abs(b.x) + 0.35 > SIDE) { b.x = Math.sign(b.x) * (SIDE - 0.3); o.z = b.z; if (P.complete) shout(s, 'One foot in. That is a catch!', '#7ff5c0'); return finish(s, { by: b.team, at: atOf(s, o.z), out: true }); }
}

// ---------- contact
/** Speed, weight and angle decide. Two arms and legs that are tired make it worse for the runner; its moves and its strength make it better. */
function tackles(s, c, dt) {
  const P = s.P, r = s.rng, R = s.g, f = c.team === R.off ? s.dir : -s.dir, qb = c === who(s, R.off, 'QB') && !P.crossed; if (P.kind === 'goal') return; if (P.haul) return hauled(s, c, f, dt);
  for (const d of foes(s, c)) {
    if (!up(d) || d.eng >= 0 || d.tryT > 0 || c.down) continue; const man = d.human >= 0, gap = far(d, c), how = man ? (d.tap.sq ? 'dive' : d.flick === 'u' ? 'big' : d.flick === 'd' ? 'cut' : d.hitT > 0 ? d.hitK : '') : r.chance(0.012) ? 'big' : '', dive = how === 'dive', big = how === 'big', cut = how === 'cut', wrap = how === 'wrap' || how === 'knock', knock = how === 'knock', strip = how === 'strip', all = dive || cut || (man && big), reach = (dive ? 2.9 : big || cut ? 2.1 : wrap ? 1.8 : 1.55) * d.S.reach ** 0.3; if (all) { d.vx += Math.sin(d.psi) * 6; d.vz += Math.cos(d.psi) * 6; s.tell(d, 'dash'); } if (gap > reach) { if (all) { d.tryT = 0.9; d.missT = 0.55; drop(s, d, 0, dive ? 'dive' : cut ? 'cut' : 'big'); d.stun = 0.8; } continue; }    d.tryT = 0.75; const nx = (c.x - d.x) / (gap || 1), nz = (c.z - d.z) / (gap || 1), meet = Math.max(0, (d.vx - c.vx) * nx + (d.vz - c.vz) * nz), mass = (b) => ({ C: 1.3, LG: 1.3, RG: 1.3, LT: 1.3, RT: 1.3, NT: 1.35, DT: 1.3, DE1: 1.2, DE2: 1.2, MLB: 1.1, OLB: 1.08, HB: 1.06, Y: 1.12 })[roleOf(s, b)] ?? 1, behind = (d.z - c.z) * f < -0.4, help = foes(s, c).filter((q) => q !== d && up(q) && q.eng < 0 && far(q, c) < 2.4).length;
    // Hit right at the catch point can jar the pass loose for a knockout.
    if (knockout(s, c, d, big, knock)) return;
    let p = 0.72 + (d.skill - 0.5) * 0.16 + (man ? 0.06 : 0) + ((d.S.steady * mass(d) * ratK(d.R?.tak, 0.1)) / (c.S.steady * mass(c) * ratK(c.R?.btk, 0.1)) - 1) * 0.3 + meet * 0.012 + help * 0.14 - (c.human >= 0 ? 0.03 : (c.skill - 0.5) * 0.14) - (big ? 0.12 : 0) - (dive ? 0.08 : 0) + (wrap ? 0.1 : 0) - (strip ? 0.14 : 0) + (cut ? 0.03 : 0) + (c.tuck ? 0.03 : 0); const m = c.moveT > 0 ? c.move : ''; if (m === 'truck') p -= behind ? 0.05 : (cut ? -0.12 : big ? 0.12 : 0.34) * clamp((c.S.steady * mass(c) * ratK(c.R?.trk, 0.12)) / (d.S.steady * mass(d)), 0.5, 1.4); if (m === 'stop') p -= meet > 3 || behind ? 0.38 : 0.08; if (m === 'juke') p -= (behind ? 0.12 : 0.48) * ratK(c.R?.elu, 0.1); if (m === 'spin') p -= 0.38 * ratK(c.R?.elu, 0.1); if (m === 'stiff') p -= behind ? 0.08 : 0.32; if (m === 'hurdle') p -= dive || cut ? 0.75 : 0.2; if (qb) p += 0.1;
    if (r.chance(clamp(p, 0.08, 0.985))) {
      const at = atOf(s, s.ball.z); P.best = P.hit > 0 && P.t - P.hit < 0.9 ? (c.team === R.off ? Math.max(P.best ?? at, at) : Math.min(P.best ?? at, at)) : at; P.hit = P.t; d.stat.tkl++; P.tackler = d.id; if (qb && at < R.at) { d.stat.sacks++; P.sack = true; } const force = clamp(0.35 + meet * 0.05 + (big ? 0.35 : 0), 0.3, 1); s.tell(d, 'bump', { force }); s.tell(c, 'hurt'); s.mark('pow', c.x, 1.6, c.z, { color: d.color }); if (big && meet > 5) { shout(s, 'What a hit!', d.color, 1.2); s.mark('boom', c.x, 1.6, c.z, { color: d.color }); }
      // The rules on how you may bring somebody down.
      const fresh = P.caughtAt !== undefined && P.t - P.caughtAt < 0.4 && !P.turned, foul = (type) => P.fouls.push({ type, by: d.team, at, bird: d.id, late: !!P.turned }); if (big && (fresh || c.slide) && r.chance(man ? 0.45 : 0.2)) foul('targeting'); else if (behind && !man && r.chance(0.005)) foul('horse'); else if (!man && r.chance(0.0045)) foul('mask');
      const loose = (0.007 + (big ? 0.085 : 0) + (strip ? 0.11 : 0) + (m === 'spin' ? 0.03 : 0) + (m === 'reach' || m === 'joy' ? 0.09 : 0) + (qb ? 0.03 : 0) + help * 0.004) * (c.tuck ? 0.25 : 1) * (wrap ? 0.3 : 1) / c.S.steady; if (r.chance(loose)) return fumble(s, c, d); const push = mass(d) * (big ? 1.3 : 0.8), keep = clamp(mass(c) * hyp(c.vx, c.vz) * 0.07, 0, 0.6); c.vx = c.vx * keep + d.vx * 0.22 * push; c.vz = c.vz * keep + d.vz * 0.22 * push; const strong = (c.S.steady * mass(c)) / (d.S.steady * mass(d)); if (!qb && !big && !dive && !cut && (!help || (help < 2 && toGo(R) <= 2 && P.kind === 'run')) && c.moveT <= 0 && (c.vz * f > 1.2 || keep > 0.25) && r.chance(clamp((strong - 0.72) * 0.5 + (P.kind === 'run' && toGo(R) <= 2 && at < R.at + 3 ? 0.2 : 0) + keep * 0.25 + (behind ? 0.08 : 0), 0, 0.45))) { P.haul = { c: c.id, d: d.id, t: 0.35 + 0.35 * clamp(strong - 0.6, 0, 1), v: 2.2 + 3 * keep * strong, side: Math.sign(d.x - c.x) || 1 }; d.stun = 0.1; if (c.human >= 0) tell(s, c, 'Keeps the legs going', '#7ff5c0'); return; } const hitDir = Math.sign(nx * Math.sin(c.psi) + nz * Math.cos(c.psi)) || 1, fKind = P.sack ? 'sack' : big ? 'big' : cut ? 'cut' : dive ? 'dive' : 'wrap'; drop(s, c, 0.24, fKind, hitDir); drop(s, d, 0, dive ? 'dive' : cut ? 'cut' : big ? 'big' : 'wrap', 1); d.stun = 1.1; d.vx *= 0.5; d.vz *= 0.5; return;
    }
    // Broken: the tackler is on the grass and the runner has lost some speed. Now and then a knee touches, and in college that is enough.
    const sideSign = Math.sign((c.x - d.x) * Math.cos(c.psi) - (c.z - d.z) * Math.sin(c.psi)) || 1;
    c.brokeT = 0.48; c.brokeDir = sideSign; d.missT = 0.55;
    s.tell(c, 'bump', { force: 0.35 }); s.mark('spat', c.x, 1.4, c.z, { color: c.color }); drop(s, d, 0, dive ? 'dive' : cut ? 'cut' : 'wrap', 1); d.stun = 0.9 + r.next() * 0.4; const slow = m ? 0.92 : 0.62; c.vx *= slow; c.vz *= slow; if (r.chance(m === 'juke' ? 0.01 : 0.05)) { P.hit = P.t; P.best = atOf(s, s.ball.z); P.knee = true; shout(s, 'The knee was down', '#ffc9e3', 1.5); drop(s, c, 0.12, 'knee'); return; } if (c.human >= 0) tell(s, c, 'Broken tackle!', '#7ff5c0');
  }
}
/** Wrapped up but still going: the runner takes the tackler along for a yard or two, until the legs give out or a second one arrives. Friends right behind push. */
function hauled(s, c, f, dt) {
  const P = s.P, H = P.haul, d = s.birds[H.d], end = () => { P.haul = null; drop(s, c, 0.18); if (d.eng < 0) { drop(s, d, 0); d.stun = 0.9; } }; if (H.c !== c.id || c.down) { P.haul = null; return; } H.t -= dt; const more = foes(s, c).filter((q) => q !== d && up(q) && q.eng < 0 && far(q, c) < 1.6).length, push = s.side[c.team].filter((q) => q !== c && up(q) && far(q, c) < 2.4 && (q.z - c.z) * f < 0.3).length;
  if (more) { H.t = 0; s.tell(c, 'bump', { force: 0.6 }); } const v = (H.v + Math.min(2, push) * 0.6) * (c.inp?.r2 && c.human >= 0 ? 1.15 : 1); c.vz += (f * v - c.vz) * Math.min(1, 12 * dt); c.vx *= Math.exp(-6 * dt); d.x = c.x + H.side * 0.75; d.z = c.z - f * 0.55; d.vx = c.vx; d.vz = c.vz; d.psi = Math.atan2(c.x - d.x, c.z - d.z); d.tryT = 0.5; const at = atOf(s, s.ball.z); P.hit = P.t; P.best = c.team === s.g.off ? Math.max(P.best ?? at, at) : Math.min(P.best ?? at, at); if (H.t <= 0) end();
}
function fumble(s, c, d) { const P = s.P, o = s.ball, r = s.rng, at = atOf(s, o.z); P.fumbled = { team: c.team, bird: c.id, at, got: -1 }; P.loose = P.t; P.last = c.team; P.free = true; P.gave = true; if (at > 0 && at < 100) P.push = c.team; shout(s, 'Fumble!', '#ff7a7a', 1.6); drop(s, c, 0, 'fumble'); drop(s, d, 0, 'big'); c.stun = 0.9; d.stun = 0.7; Object.assign(o, { mode: 'loose', by: -1, vx: c.vx * 0.4 + bell(r) * 5, vy: 5, vz: c.vz * 0.4 + bell(r) * 5 }); }
const massOf = (s, b) => ({ C: 1.32, LG: 1.32, RG: 1.32, LT: 1.3, RT: 1.3, NT: 1.35, DT: 1.3, DE1: 1.2, DE2: 1.2, MLB: 1.12, OLB: 1.08, HB: 1.06, Y: 1.16 })[roleOf(s, b)] ?? 1;
/** A blocker and a defender lock together: double-teams, turbo-shed behind the line, pancakes, and pocket anchor windows. */
function blocks(s, dt) {
  const P = s.P, r = s.rng, R = s.g, c = holder(s), turned = P.turned, A = turned ? 1 - R.off : R.off;
  const turboShed = P.kind === 'run' && !P.crossed && !turned && c && c.human >= 0 && c.sprint;
  for (const b of s.birds) if (b.eng >= 0) { const q = s.birds[b.eng]; if (!q || q.eng !== b.id || !up(b) || !up(q) || far(b, q) > 3.4) b.eng = -1; }
  for (const b of s.side[A]) {
    if (b.eng < 0) {
      if (!up(b) || b.free > 0 || b.id === s.ball.by || (b.human >= 0 && !b.hands) || (b.job?.k === 'route' && !P.caughtAt && P.kind === 'pass')) continue;
      if (b.id === s.ball.to && s.ball.mode === 'air') continue;
      // Prefer the defender this blocker was assigned to, otherwise nearest unengaged foe in range.
      const d = foes(s, b).filter((q) => q.eng < 0 && up(q) && q.free <= 0 && far(q, b) < 1.85).sort((a, q) => (a.id === b.aimed ? -2 : 0) - (q.id === b.aimed ? -2 : 0) + far(a, b) - far(q, b))[0];
      if (!d || (s.ball.mode === 'air' && !s.ball.lateral && !LINE.includes(ROLES[b.seat]))) continue;
      if (c && (d.x - b.x) * (c.x - d.x) + (d.z - b.z) * (c.z - d.z) > 0 && far(d, c) < far(b, c) && P.free) { if (!turned && !P.crossed) continue; if (b.human < 0 && r.chance(0.0002)) P.fouls.push({ type: 'clip', by: b.team, at: clamp(atOf(s, b.z), 1, 99), bird: b.id, late: turned }); continue; }
      // Impact / pancake block when a heavy lead blocker hits a lighter defender at speed.
      const mRatio = massOf(s, b) / massOf(s, d), closing = hyp(b.vx - d.vx, b.vz - d.vz);
      if ((P.kind === 'run' || P.free) && mRatio >= 1.15 && closing > 3.4 && r.chance(clamp((mRatio - 1) * 0.8 + closing * 0.03, 0.14, 0.36))) {
        drop(s, d, 0, 'big'); d.stun = 1.15; d.vx = b.vx * 0.8; d.vz = b.vz * 0.8; s.mark('pow', d.x, 1.3, d.z, { color: b.color }); s.tell(b, 'bump', { force: 0.7 });
        if (c?.human >= 0) tell(s, b, 'Pancake!', '#7ff5c0');
        continue;
      }
      b.eng = d.id; d.eng = b.id; b.engT = d.engT = 0; s.tell(d, 'bump', { force: 0.3 }); continue;
    }
    const d = s.birds[b.eng]; b.engT += dt; d.engT = b.engT;
    const big = (q) => (LINE.includes(ROLES[q.seat]) && q.team === R.off ? 1.24 : 1);
    const away = P.kind === 'run' || P.free;
    const ratio = (d.S.steady * d.S.dash ** 0.5 * (0.72 + 0.56 * d.skill) * ratK(away ? d.R?.bsh : d.R?.pmv, 0.12)) / (b.S.steady * big(b) * (0.72 + 0.56 * (b.human >= 0 ? 0.74 : b.skill)) * ratK(away ? b.R?.rbk : b.R?.pbk, 0.12));
    const dbl = s.side[A].some((q) => q !== b && up(q) && q.id !== s.ball.by && q.eng < 0 && far(q, d) < 2.15) || (P.marked === d.id && s.adj.target && P.kind === 'pass');
    const hands = d.human >= 0 ? shed(s, d, b, dt) : 0;
    const anchor = !away && b.engT < 0.45 ? 0.35 : 1; // clean initial pass-pro punch before pressure escalates
    const told = lineWork(s, d) * (d.human >= 0 && d.inp?.r2 ? 1.3 : 1) * (dbl ? 0.45 : 1) * (turboShed ? 1.75 : 1) * anchor;
    const passive = ((away ? 0.055 : 0.14) + (away ? 0.28 : 0.76) * Math.max(0, b.engT - (away ? 0 : 0.25))) * ratio * told * dt * (FRONT.includes(GUARDS[d.seat]) ? 1 : 1.18);
    if (r.chance(passive + hands * ratio)) {
      b.eng = d.eng = -1; b.free = 0.9; d.free = 0.85; b.stun = 0.38;
      // Burst past the blocker on a shed win.
      const q = c ?? s.ball, gx = q.x - d.x, gz = q.z - d.z, gd = hyp(gx, gz) || 1;
      d.vx += (gx / gd) * (hands > 0 ? 4.8 : 2.6); d.vz += (gz / gd) * (hands > 0 ? 4.8 : 2.6);
      if (!P.free && b.human < 0 && r.chance(0.004 * (1.5 - b.skill))) P.fouls.push({ type: 'holding', by: b.team, at: atOf(s, b.z), bird: b.id });
      if (d.human >= 0) tell(s, d, 'Free!', '#7ff5c0');
    }
  }
}
/** Hands against a blocker: strength for the bull rush, speed for the swim, a bit of both for the rip. The same one twice in a row is expected. */
function shed(s, d, b, dt) { const K = s.desk[d.human].held; K.shed = Math.max(0, (K.shed ?? 0) - dt); if (d.tap.tri) d.swatT = 0.7; const w = d.flick === 'u' ? 'rip' : d.flick === 'd' ? 'bull' : d.flick ? 'swim' : d.tap.jump ? 'off' : ''; if (!w || K.shed > 0) return 0; K.shed = 0.3; d.shedK = w; d.shedT = 0.34; const same = K.lastShed === w ? 0.55 : 1; K.lastShed = w; s.tell(d, 'dash'); return same * { off: 0.14, rip: 0.2 * (d.S.steady * d.S.dash) ** 0.25, bull: 0.19 * (d.S.steady / b.S.steady) ** 0.7, swim: 0.2 * (d.S.dash * d.S.accel) ** 0.3 }[w]; }
/** A bird with a player but without the ball. Returns where it wants to go, or null to let it find its own way. */
function offBall(s, b, dt) {
  const P = s.P, R = s.g, o = s.ball, p = b.inp ?? {}, D = s.desk[b.human], K = D.held, m = b.tap, att = b.team === (P.turned ? 1 - R.off : R.off), kick = (P.kind === 'kick' || P.kind === 'punt') && !P.caughtAt, air = o.mode === 'air' && !o.lateral, c = holder(s); let own = b.hands, w = { x: p.wx ?? 0, z: p.wz ?? 0, run: !!p.run }, more = {};
  if (b.twice && !b.solo) { D.lock = !D.lock; tell(s, b, D.lock ? 'Locked to this bird' : 'No longer locked', '#7fdcff'); } if (m.circle && !D.lock) { swap(s, b); return { w: { x: 0, z: 0 }, more }; }
  if (kick) { if (m.tri && b.team !== R.off && !P.touched) { b.fair = !b.fair; tell(s, b, b.fair ? 'Fair catch' : 'Running it back', '#7fdcff'); } return { w: own ? w : null, more }; }
  if (air) {
    const nextGrab = p.tri ? 'high' : p.sq ? 'run' : p.jump ? 'safe' : '';
    if (nextGrab && nextGrab !== b.grab) b.grabT = 1e-4; else if (nextGrab) b.grabT += dt; else b.grabT = 0;
    b.grab = nextGrab; b.spec = att && !!p.l1; const left = o.T - o.t;
    if (b.grab) {
      const e = s.birds[o.to], tx = o.tipped ? o.x : o.tx, tz = o.tipped ? o.z : o.tz;
      w = !att && b.grab === 'safe' && e ? to(b, e.x, e.z, 0.85, true) : to(b, tx, tz, 0.2, true); own = true;
      if (b.grounded && left < 0.36 && left > 0.02 && hyp(b.x - tx, b.z - tz) < 2.8 && (b.grab === 'high' || (!att && b.grab === 'run'))) { b.vy = 6.7; b.grounded = false; }
    }
  } else { b.grab = ''; b.grabT = 0; b.spec = false; }
  if (p.l2) { const q = c ?? o; if (!att || air) more = { face: Math.atan2(q.x - b.x, q.z - b.z) }; }
  if (!att) {
    if (p.l1 && !b.grab) own = false; if ((m.l2 && p.r2) || (m.r2 && p.l2)) { if (b.wind > 0.15 && hyp(w.x, w.z) > 0.3) { b.wind -= 0.14; b.vx = w.x * 9; b.vz = w.z * 9; s.tell(b, 'dash'); } }
    const calm = !P.gave && !P.crossed && !P.free && (air ? hyp(b.x - o.tx, b.z - o.tz) > 5 : c && far(b, c) > 4.5); if (b.flick && calm) { if (!D.lock) toward(s, b, b.flick); b.flick = ''; } if (m.r1) { b.hitK = 'strip'; b.hitT = 0.35; } if (m.jump && !air) { b.hitK = 'wrap'; b.hitT = 0.45; }
    if (m.tri && !air && b.grounded) { b.vy = 7.2; b.grounded = false; b.swatT = 0.7; }
    // Hands on a receiver near the line, while that is still allowed.
    if (p.jump && calm && !air && P.kind === 'pass' && (K.chuck ?? 0) < P.t) { const e = P.targets.map((i) => s.birds[i]).find((q) => far(q, b) < 1.9 && up(q) && (q.z - s.los) * s.dir < 5 * YD); if (e) { K.chuck = P.t + 0.9; b.shedK = 'bull'; b.shedT = 0.28; if (s.rng.chance(0.62)) { e.vx *= 0.1; e.vz *= 0.1; e.stun = 0.45; e.bumpT = 0.4; e.bumpF = 0.85; e.bumpSide = Math.sign(e.x - b.x) || 1; s.mark('spat', e.x, 1.4, e.z, { color: b.color }); s.tell(b, 'bump', { force: 0.4 }); } else { b.stun = 0.35; b.bumpT = 0.32; b.bumpF = 0.6; } } }
    if (b.flick === 'l' || b.flick === 'r') { b.shedK = 'swim'; b.shedT = 0.3; const q = foes(s, b).find((e) => far(e, b) < 2.4 && up(e) && e.id !== o.by); if (q && s.rng.chance(0.5)) { q.stun = 0.5; q.bumpT = 0.42; q.bumpF = 0.85; q.bumpSide = Math.sign(q.x - b.x) || 1; q.vx += (q.x - b.x) * 3; q.vz += (q.z - b.z) * 3; b.free = 0.6; } }
    return { w: own ? w : null, more };
  }
  const route = b.job?.k === 'route' && !P.gave && !P.crossed && P.kind === 'pass';
  if (route) { // locked to a receiver: the line of scrimmage, the cuts, and calling for the ball
    const d = foes(s, b).filter(up).sort((q, e) => far(q, b) - far(e, b))[0], close = d && far(d, b) < 3.4; if (b.hold && P.t < 1.6 && !P.thrown) { K.fire = Math.min(0.3, (K.fire ?? 0) + dt * 0.5); w = { x: w.x * 0.2, z: w.z * 0.2 }; own = true; }
    if ((b.flick || (m.jump && P.t < 0.5)) && (K.rel ?? 0) < P.t && !P.thrown) { K.rel = P.t + 0.7; const calm = m.jump || b.flick === 'u', side = b.flick === 'r' ? -s.dir : b.flick === 'l' ? s.dir : 0, sure = (calm ? 0.4 : 0.5) + (K.fire ?? 0) + (b.S.turn - 1) * 0.2; K.fire = 0; s.tell(b, 'dash'); b.vx += side * 5; if (close && s.rng.chance(sure)) { d.stun = calm ? 0.28 : 0.45; tell(s, b, 'Past him!', '#7ff5c0'); } else if (close && !calm) { b.vx *= 0.4; b.vz *= 0.4; } }
    else if (m.jump && P.t >= 0.5 && !P.thrown) { P.called = b.id; tell(s, b, 'Here!', '#7ff5c0'); } if (p.l2 && !air) { more = { push: p.r2 && b.wind > 0.05 ? 1.6 : 1.05, halt: 1.2 }; D.see = 'mine'; } else D.see = '';
  } else if (b.flick === 'u' || b.flick === 'd') { // blocking: a big hit, or at the knees
    const d = foes(s, b).filter((q) => up(q) && far(q, b) < 2.6).sort((q, e) => far(q, b) - far(e, b))[0]; b.shedK = b.flick === 'u' ? 'bull' : 'rip'; b.shedT = 0.34; s.tell(b, 'dash'); if (d && s.rng.chance(b.flick === 'u' ? 0.6 * (b.S.steady / d.S.steady) ** 0.5 : 0.55)) { if (d.eng >= 0) { s.birds[d.eng].eng = -1; d.eng = -1; } s.mark('pow', d.x, 1.3, d.z, { color: b.color }); s.tell(b, 'bump', { force: 0.6 }); if (b.flick === 'u') { d.stun = 0.95; d.bumpT = 0.48; d.bumpF = 1; d.bumpSide = Math.sign(d.x - b.x) || 1; d.vx += (d.x - b.x) * 4; d.vz += (d.z - b.z) * 4; } else { drop(s, d, 0, 'cut'); d.stun = 1; if (Math.abs(atOf(s, b.z) - R.at) > 5) P.fouls.push({ type: 'clip', by: b.team, at: clamp(atOf(s, b.z), 1, 99), bird: b.id, late: !!P.turned }); } } else b.stun = 0.5; if (b.flick === 'd') { drop(s, b, 0, 'dive'); b.stun = 0.8; } }
  return { w: own ? w : null, more };
}
/** Over to the defender in that direction. */
function toward(s, b, w) { const x = (w === 'r' ? -1 : w === 'l' ? 1 : 0) * s.face, z = (w === 'u' ? 1 : w === 'd' ? -1 : 0) * s.face, q = s.side[b.team].filter((e) => e !== b && e.human < 0 && up(e)).map((e) => [e, (e.x - b.x) * x + (e.z - b.z) * z, far(e, b)]).filter(([, on, d]) => on > d * 0.55).sort((a, c) => a[2] - c[2])[0]; if (q) { pilot(s, b, q[0]); tell(s, q[0], 'You', '#ffd21f'); } }
function motion(s, dt) {
  const P = s.P, R = s.g, o = s.ball; blocks(s, dt);
  for (const b of s.birds) {
    if (b.down) { b.vx *= Math.exp(-4 * dt); b.vz *= Math.exp(-4 * dt); b.x += b.vx * dt; b.z += b.vz * dt; b.speed = hyp(b.vx, b.vz); b.y = 0; b.vy = 0; b.grounded = true; if (b.stun <= 0 && b.id !== o.by) b.down = false; continue; }
    if (b.eng >= 0 && b.team === (P.turned ? 1 - R.off : R.off)) { // the pair moves as one: double-teams & leverage decide the push
      const d = s.birds[b.eng], run = P.kind === 'run' && !P.free, f = s.dir, pl = (P.flip ? FLIPPED : PLAYS)[P.id];
      const dbl = s.side[b.team].some((q) => q !== b && up(q) && q.id !== o.by && q.eng < 0 && far(q, d) < 2.15) ? 1.35 : 1;
      const k = (b.S.steady * dbl * (0.7 + 0.6 * b.skill)) / (d.S.steady * (0.7 + 0.6 * d.skill)), c = holder(s);
      const hx = c ? c.x - d.x : 0, hz = c ? c.z - d.z : -f, h = hyp(hx, hz) || 1;
      // On runs, seal defenders away from the designed hole so an actual running lane opens.
      const holeX = run && pl.hole !== undefined ? s.x0 - f * pl.hole * YD : null, seal = holeX !== null ? Math.sign(d.x - holeX || 1) * 1.35 : 0;
      const v = run ? 2.8 * clamp(k, 0.55, 1.65) : -0.85 / clamp(k, 0.55, 1.7);
      let mx = run ? seal * clamp(k, 0.6, 1.4) : (-hx / h) * v, mz = run ? f * v : (-hz / h) * v;
      const p = b.human >= 0 && b.hands ? b.inp : null; if (p && hyp(p.wx ?? 0, p.wz ?? 0) > 0.3) { const w = (p.r2 && b.wind > 0.05 ? 3.8 : 2.5) * clamp(k, 0.6, 1.4); mx = p.wx * w; mz = p.wz * w; if (p.r2) b.wind = Math.max(0, b.wind - dt * 0.12); }
      for (const q of [b, d]) { q.vx += (mx - q.vx) * Math.min(1, 9 * dt); q.vz += (mz - q.vz) * Math.min(1, 9 * dt); q.x += q.vx * dt; q.z += q.vz * dt; q.speed = hyp(q.vx, q.vz); q.stride += q.speed * dt / stepOf(q.speed); }
      const gx = d.x - b.x, gz = d.z - b.z, g = hyp(gx, gz) || 1, e = (1.5 - g) / 2; b.x -= (gx / g) * e; b.z -= (gz / g) * e; d.x += (gx / g) * e; d.z += (gz / g) * e; b.psi = Math.atan2(gx, gz); d.psi = b.psi + Math.PI; continue; }
    if (b.eng >= 0) continue; let w, own = false; let more = {}; if (b.human >= 0) { const p = b.inp ?? {}; if (hyp(p.wx ?? 0, p.wz ?? 0) > 0.25) b.hands = true; own = b.hands || (b.id === o.by && P.turned && P.free && !P.out0 && b.team !== s.g.off && atOf(s, b.z) >= 100); if (b.id === o.by) { const qb = P.targets.length && !P.gave && !P.crossed && p.l2; w = qb ? { x: 0, z: 0 } : { x: p.wx ?? 0, z: p.wz ?? 0, run: !!p.run && b.move !== 'joy' }; } else { const q = offBall(s, b, dt); if (b.human < 0) continue; own = !!q.w; w = q.w; more = q.more; } } if (!own) w = think(s, b, dt);
    // Momentum & sprint feel: stronger sprint burst, 2x stamina, smooth coasting carryover when stamina runs out, and crisp off-sprint cuts.
    const sprinting = !!w.run && b.wind > 0.04 && !b.blown;
    if (sprinting && !b.wasSprint && b.wind > 0.18) b.burstT = Math.max(b.burstT, 0.42);
    b.wasSprint = sprinting;
    const coasting = b.blown && (b.zip ?? 0) > 0.2;
    const fatigued = b.id === o.by && b.wind < 0.2 && !coasting ? 0.94 + 0.3 * b.wind : 1;
    const burst = b.burstT > 0 && sprinting ? 1.1 : 1;
    const jukeCarry = b.move === 'juke' && b.moveT > 0.16;
    const push = jukeCarry ? 0.28 : (b.zip ?? 0) > 0.35 ? 0.58 : 0.86;
    const halt = (b.zip ?? 0) > 0.35 ? 0.54 : 0.86;
    s.move(b, w.x, w.z, { run: w.run }, dt, { max: pace(s, b) * fatigued * burst * (b.id === o.by && b.tuck ? 0.94 : 1) * (more.face !== undefined && b.team !== R.off ? 0.9 : 1) * (b.moveT > 0 && b.move === 'spin' ? 0.84 : 1) * (b.id === o.by ? 0.97 : 1), push, halt, dash: false, jump: false, ...more, ...(b.moveT > 0 && b.move === 'spin' ? { face: b.psi + dt * 14 } : {}), more: (s.game.sprint?.more ?? 0.38) * (b.gait?.sprint ?? 1) });
  }
  const L = s.birds; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.down || b.down || a.y > 1 || b.y > 1) continue; const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz); if (d > 1.35 || d < 1e-5) continue; if (a.id === o.by || b.id === o.by) { if (a.team !== b.team) continue; } const nx = dx / d, nz = dz / d, e = (1.35 - d) / 2; a.x -= nx * e; a.z -= nz * e; b.x += nx * e; b.z += nz * e; const closing = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz; if (closing > 1.6 || (d < 1.1 && a.bumpT <= 0.05 && b.bumpT <= 0.05)) { const bf = clamp(closing / 7.5, 0.35, 1); if (a.bumpT < 0.18) { a.bumpT = 0.28; a.bumpF = bf; a.bumpSide = Math.sign(-nx * Math.cos(a.psi) + nz * Math.sin(a.psi)) || 1; } if (b.bumpT < 0.18) { b.bumpT = 0.28; b.bumpF = bf; b.bumpSide = Math.sign(nx * Math.cos(b.psi) - nz * Math.sin(b.psi)) || 1; } } }
  if (o.mode === 'air' && !o.lateral && !P.pick) contact(s);
}
/** Hitting a receiver before the ball is there is interference, by either side. */
function contact(s) { const P = s.P, o = s.ball, e = s.birds[o.to]; if (!e || o.tipped || P.fouls.some((f) => f.type === 'dpi') || o.T - o.t < 0.1) return; for (const d of foes(s, e)) if (up(d) && far(d, e) < 1.7 && ((d.human >= 0 && (hits(d) || (d.tap.jump && far(d, e) < 1.5 && s.rng.chance(0.25)))) || (d.human < 0 && s.rng.chance(0.0009 * (1.4 - d.skill))))) { P.fouls.push({ type: 'dpi', by: d.team, at: clamp(atOf(s, e.z), 0, 101), bird: d.id }); s.flag = s.time + 2; if (d.human >= 0) { drop(s, e, 0); e.stun = 0.5; } return; } }
/** Over to whoever is nearest to the ball. Before the snap: to the next one along the line. */
export function swap(s, b, line = false) { const o = s.ball, t = o.mode === 'air' ? { x: o.tx, z: o.tz } : o; let q; if (line) { const L = s.side[b.team].filter((e) => e === b || (e.human < 0 && !(b.team === s.g.off && LINE.includes(ROLES[e.seat])))).sort((p, e) => ((e.at ?? e).x - (p.at ?? p).x) * s.dir); q = L[(L.indexOf(b) + 1) % L.length]; if (q === b) q = null; } else q = s.side[b.team].filter((e) => e !== b && e.human < 0 && up(e) && e.eng < 0).sort((p, e) => far(p, t) - far(e, t))[0]; if (q) { pilot(s, b, q); tell(s, q, 'You', '#ffd21f'); } }

// ---------- wits
/** Where a bird without a player wants to go. Better ones think more often and see further ahead. */
function think(s, b, dt) {
  const M = b.mind; if ((M.ft -= dt) <= 0 || !M.out) { M.ft = b.id === s.ball.by ? 0.07 : 0.2 - 0.13 * b.skill; M.out = decide(s, b); } return M.out;
}
const to = (b, x, z, near = 0.5, run = false) => { const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz), k = d < near ? 0 : Math.min(1, d / 1.4) / (d || 1); return { x: dx * k, z: dz * k, run: run && d > 3 }; };
function decide(s, b) {
  const P = s.P, R = s.g, o = s.ball, f = s.dir, c = holder(s), mine = b.team === (P.turned ? 1 - R.off : R.off), att = b.team === R.off, role = roleOf(s, b), pl = (P.flip ? FLIPPED : PLAYS)[P.id];
  if (o.mode === 'loose') return to(b, o.x + o.vx * 0.2, o.z + o.vz * 0.2, 0.2, true); if (c === b) return lane(s, b);
  if (o.mode === 'boot' || (o.mode === 'tee')) { if (o.mode === 'tee') return role === 'QB' && att ? (P.t > 0.05 ? to(b, o.x, o.z - f * 0.6, 0.6) : { x: 0, z: 0 }) : att ? { x: 0, z: P.t > 0.82 ? f : f * 0.0 } : { x: 0, z: 0 }; const L = P.land ?? o; if (!att && b.job?.k === 'return') { const near = s.side[b.team].filter((q) => q.job?.k === 'return').sort((p, q) => far(p, L) - far(q, L))[0] === b; if (!near) return to(b, L.x + 6, L.z - f * 5, 1); const deep = atOf(s, L.z) > (P.kind === 'punt' ? 93 : 108), T = landing(o).T, rushers = foes(s, b).filter((q) => up(q) && far(q, L) < 9).length; if (P.kind === 'punt' && T < 0.7 && T > 0.1 && rushers && b.human < 0) b.fair = true; return deep && !o.bounced && b.human < 0 ? to(b, L.x + 5, L.z, 1) : to(b, o.bounced ? o.x : L.x, o.bounced ? o.z : L.z, 0.15, true); } if (att) return P.id === 'onside' ? to(b, L.x + (b.seat % 3) - 1, L.z, 0.5, true) : to(b, L.x * 0.5 + b.go.x * 0.5, L.z - f * 2, 1, true); if (P.id === 'onside') return to(b, L.x, L.z, 0.4, true); const g = foes(s, b).filter(up).sort((p, q) => far(p, b) - far(q, b))[0]; return g ? to(b, g.x * 0.7 + L.x * 0.3, g.z * 0.7 + L.z * 0.3, 0.4) : { x: 0, z: 0 }; }
  if (o.mode === 'air' && !o.lateral && P.t > (b.mind.late ?? 0)) { const left = o.T - o.t; if (b.id === o.to || (!att && hyp(b.x - o.tx, b.z - o.tz) < 9 * left + 9) || (o.tipped && far(b, o) < 7)) { if (!att && left < 0.3 && left > 0.05 && far(b, { x: o.tx, z: o.tz }) < 2.2 && b.grounded && s.rng.chance(0.4)) { b.vy = 6; b.grounded = false; } const x = o.tipped ? o.x : o.tx + (att ? 0 : b.mind.err[0] * (1 - b.skill) * 1.6), z = o.tipped ? o.z : o.tz + (att ? 0 : b.mind.err[1] * (1 - b.skill) * 1.6); return to(b, x, z, 0.2, true); } }
  if (o.mode === 'air' && b.id === o.to) return to(b, o.tx, o.tz, 0.2, true);
  if (mine || (att && !P.turned)) return helper(s, b, c, role, pl, f);
  // Defending.
  const J = b.job ?? { k: 'spy' }, known = P.free || P.crossed || (P.key < 9 && P.t > P.key + b.mind.read) || P.gave; if (c && known && !(P.kind === 'pass' && pl.fake && !P.gave && !P.crossed && P.t > 1.1)) return chase(s, b, c); if (pl.fake && P.t > P.key + b.mind.read && P.t < 1.1 && !['man', 'deep'].includes(J.k)) return { x: 0, z: -f * 0.8 };
  if (J.k === 'rush') { const q = c ?? o; return to(b, q.x, q.z, 0.2, P.t > 0.3); }
  if (J.k === 'man') { const e = s.birds[J.e], lag = 0.2 - 0.18 * b.skill, x = e.x - e.vx * lag, z = e.z - e.vz * lag, deep = (b.z - e.z) * f, off = (deep > 2.2 ? 1.2 : 0.35) + (J.over ?? 0) * 1.1, sit = P.t < 0.55 - 0.3 * b.skill && (s.adj.press ? s.adj.press === 'press' : COVERS[chosen(s, b.team)]?.press); if (sit) return to(b, e.x, e.z + f * 0.8, 0.2); 
    // Leverage: a cut away from the side you stand on leaves you a step behind for a moment, in the receiver's hip pocket instead of on top.
    if (e.job?.k === 'route' && J.leg !== e.leg) { const q = e.job.pts?.[e.leg], cut = q ? Math.sign(q.x - e.x) : 0, side = Math.sign(b.x - e.x); if (J.leg !== undefined && cut && side && cut !== side && Math.abs(q.x - e.x) > 2.5) J.late = P.t + 0.2 + 0.4 * (1 - b.skill); J.leg = e.leg; } if (J.late > P.t) return to(b, e.x - e.vx * 0.22, e.z - e.vz * 0.22, 0.25, true); return to(b, x + J.in * 0.6, z + f * off + e.vz * 0.16, 0.25, deep < 1.5); }
  // The passer is on the loose and the play has broken down: zones let go of the grass and take the nearest bird. In a match call they do so as soon as somebody runs deep through them.
  if ((J.k === 'zone' || J.k === 'deep') && !P.thrown && P.kind === 'pass' && P.targets.length) { const wild = roaming(s, c), own = J.mate !== undefined ? s.birds[J.mate] : null; if (own && (own.down || far(own, b) > 26)) J.mate = undefined; if (J.mate === undefined && (wild || J.match) && P.t > 0.7) { const taken = s.side[b.team].map((q) => q.job?.mate), e = P.targets.map((i) => s.birds[i]).filter((q) => !q.down && !taken.includes(q.id) && far(q, b) < (wild ? 13 : (J.w ?? 9) + 3) && (wild || atOf(s, q.z) - R.at > (J.k === 'deep' ? 8 : 5))).sort((p, q) => far(p, b) - far(q, b))[0]; if (e) J.mate = e.id; } if (J.mate !== undefined) { const e = s.birds[J.mate], over = J.k === 'deep' ? 2.6 : 0.5; return to(b, e.x + (Math.sign(s.x0 - e.x) || 1) * 0.6, clamp(e.z + e.vz * 0.16 + f * over, -END + 1, END - 1), 0.25, (b.z - e.z) * f < over + 1.4); } }
  if (J.k === 'deep') { const E = P.targets.map((i) => s.birds[i]).filter((e) => Math.abs(e.x - J.x) < (J.w ?? 14) + 4), top = E.sort((p, q) => (q.z - p.z) * f)[0], z = Math.max(atOf(s, s.los) + 13 + (J.more ?? 0), top ? atOf(s, top.z) + 3.5 + (J.over ?? 0) * 2.5 : 0), x = top ? J.x * 0.35 + top.x * 0.65 : J.x; return to(b, x, clamp((z - 50) * YD * f, -END + 1, END - 1), 0.6, top && (b.z - top.z) * f < 3); }
  if (J.k === 'zone') { const e = P.targets.map((i) => s.birds[i]).filter((q) => hyp(q.x - J.x, q.z - J.z) < (J.w ?? 8) + 3.5).sort((p, q) => far(p, b) - far(q, b))[0]; return e ? to(b, e.x * 0.75 + J.x * 0.25, e.z + f * 0.9, 0.4) : to(b, J.x, clamp(J.z, -END + 1, END - 1), 0.8); } if (J.k === 'wall') { const g = foes(s, b).filter(up).sort((p, q) => far(p, b) - far(q, b))[0]; return g ? to(b, g.x, g.z, 0.4) : { x: 0, z: 0 }; }
  const q = c ?? o; return to(b, q.x, s.los + f * 5, 0.8);
}
/** Straight at where the runner is going to be. */
function chase(s, b, c) { const v = leadSpeed(s, b), d = far(b, c), T = clamp((d / v) * (0.45 + 0.5 * b.skill), 0, 1.6), x = clamp(c.x + c.vx * T, -SIDE, SIDE), z = clamp(c.z + c.vz * T, -END, END), e = b.mind.err ?? [0, 0], w = Math.min(1, d / 8) * (1 - b.skill) * 2.4; return to(b, x + e[0] * w, z + e[1] * w, 0.1, true); }
/** The birds of the side that has the ball. */
function helper(s, b, c, role, pl, f) {
  const P = s.P, R = s.g, J = b.job, ran = c && (P.gave || P.crossed || P.turned), fwd = P.turned ? -f : f;
  if (J?.k === 'route' && !ran) { if (J.read && b.leg > 0) { J.read = false; const d = foes(s, b).filter(up).sort((p, k) => far(p, b) - far(k, b))[0], k = d && far(d, b) < 6 ? Math.sign(b.x - d.x) || 1 : 0, high = d && (d.z - b.z) * f < -0.6; J.pts = [...J.pts.slice(0, 1), ...(high ? [{ x: b.x, z: b.z + f * 50 }] : k ? [{ x: clamp(b.x + k * 26, -SIDE + 1.6, SIDE - 1.6), z: b.z + f * 1.5 }] : [])]; J.sits = !high && !k; }   /* past it: keep going. Beside it: away from it. Nobody near: sit down */ const q = J.pts[b.leg]; if (!q && P.kind === 'pass' && !P.thrown && roaming(s, c)) return to(b, clamp(c.x + (b.x - c.x) * 0.5 + c.vx * 0.8, -SIDE + 2, SIDE - 2), Math.abs(b.z - s.los) > 24 ? b.z - f * 4 : b.z, 0.5, true); if (!q) { if (J.sits) { const d = foes(s, b).filter(up).sort((p, k) => far(p, b) - far(k, b))[0]; return d && far(d, b) < 3 ? { x: Math.sign(b.x - d.x || 1) * 0.5, z: -f * 0.35 } : { x: 0, z: 0 }; } const a = J.pts.at(-1), z = J.pts.length > 1 ? J.pts.at(-2) : b.go, dx = a.x - z.x, dz = a.z - z.z, d = hyp(dx, dz) || 1; if (Math.abs(b.x) > SIDE - 2 || Math.abs(b.z) > END - 2.5) return { x: -Math.sign(b.x) * 0.6, z: 0 }; return { x: dx / d, z: dz / d, run: true }; } if (hyp(q.x - b.x, q.z - b.z) < 0.9 || (b.z - q.z) * f > 0.4 && Math.abs(b.x - q.x) < 1.2 && b.leg === 0) b.leg++; return to(b, q.x, q.z, 0.05, true); }
  if (role === 'QB' && !P.gave) return { x: 0, z: 0 };
  if (role === 'HB' && P.kind === 'run' && !P.gave && !P.turned) { const q = who(s, R.off, 'QB'); if (pl.option) return to(b, q.x - s.dir * 5 * YD * Math.sign(pl.hole) * 0.8, q.z - f * 1.8, 0.3, true); if (pl.toss) return { x: -f * 0.95, z: 0.2 * f }; if (pl.fake && P.t < 0.3) return { x: f * 0.7, z: 0 }; return P.t < pl.mesh - 0.55 ? { x: 0, z: 0 } : to(b, q.x, q.z, 0.2, true); }
  if (role === 'HB' && P.kind === 'goal') return { x: 0, z: 0 };
  // Scheme-aware blocking: curved pass-pro pocket & slide assignments, screen release, and run-lane sealing / second-level climb.
  const isLine = LINE.includes(role), lead = c ?? { x: s.x0, z: s.los - f * 4, vx: 0, vz: 0 }, run = P.kind === 'run' && !P.turned, passPro = P.kind === 'pass' && !P.free && !P.turned;
  // Screen pass: OL sells pass-pro briefly, then releases out in front of the screen target.
  if (passPro && pl.screen && isLine && P.t > 0.65) {
    const hb = who(s, R.off, 'HB');
    if (hb) {
      const sc = foes(s, b).filter((d) => up(d) && d.eng < 0 && far(d, hb) < 12).sort((a, q) => far(a, hb) - far(q, hb))[0];
      if (sc) { b.aimed = sc.id; return to(b, sc.x, sc.z - f * 0.8, 0.2, true); }
      return to(b, hb.x + (b.go.x - s.x0) * 0.5, hb.z + f * 3.5, 0.5, true);
    }
  }
  const hole = run && pl.hole !== undefined && !P.crossed ? { x: s.x0 - f * pl.hole * YD, z: s.los + f * 3.2 } : null;
  const slide = passPro ? (s.adj.prot === 'left' ? f * 2.2 : s.adj.prot === 'right' ? -f * 2.2 : 0) : 0;
  const anchorX = b.go.x + slide, edgeT = role === 'LT' || role === 'RT';
  const scan = isLine && !P.free ? (run ? 11.5 : 8.5) : 16;
  const L = foes(s, b).filter((d) => up(d) && d.eng < 0 && d.free <= 0 && far(d, b) < scan);
  let best = null, top = 1e9;
  for (const d of L) {
    const taken = s.side[b.team].some((q) => q !== b && q.aimed === d.id && far(q, d) < far(b, d));
    const allowDbl = passPro && d.id === P.marked && s.adj.target;
    const lanePen = passPro && isLine ? Math.abs(d.x - anchorX) * 0.55 : 0;
    const blitzBon = passPro && !isLine && d.job?.k === 'rush' ? -4.5 : 0;
    const secondLvl = run && isLine && !FRONT.includes(GUARDS[d.seat]) ? 1.8 : 0;
    const leadBon = run && (pl.lead || pl.toss) && role === 'H' && hole ? far(d, hole) * 0.35 - 3 : 0;
    const w = far(d, b) + far(d, hole ?? lead) * 0.45 + (taken && !allowDbl ? 6.5 : 0) + lanePen + blitzBon + secondLvl + leadBon - ((d.z - b.z) * fwd > 0 ? 2 : 0) + (passPro && d.job?.k !== 'rush' ? 9 : 0);
    if (w < top) { top = w; best = d; }
  }
  b.aimed = best ? best.id : -1;
  if (best) {
    if (passPro && isLine) {
      // Keep body squarely between the rusher and the QB on a curved pocket arc.
      const q = who(s, R.off, 'QB') ?? lead, dx = q.x - best.x, dz = q.z - best.z, dd = hyp(dx, dz) || 1;
      const setZ = s.los - f * (edgeT ? 2.1 : 1.15) * YD;
      const x = best.x + (dx / dd) * Math.min(1.65, dd * 0.45);
      const z = best.z + (dz / dd) * Math.min(1.65, dd * 0.45);
      return to(b, x, (z - s.los) * f > 0.3 ? setZ : z, 0.15, false);
    }
    const t = hole ?? lead, dx = t.x - best.x, dz = t.z - best.z, dd = hyp(dx, dz) || 1;
    const k = passPro ? Math.min(1.9, dd * 0.48) : 0.75;
    return to(b, best.x + (dx / dd) * k, best.z + (dz / dd) * k, 0.1, P.free || (run && (role === 'H' || !isLine)));
  }
  if (passPro) return to(b, anchorX, s.los - f * (edgeT ? 2.2 : 1.3) * YD, 0.45);
  return c ? to(b, c.x + (b.go.x > c.x ? 3 : -3), c.z + fwd * 6, 1, true) : { x: 0, z: fwd * 0.4 };
}
/** Running with the ball: look down nine lanes and take the one with the most room, forwards for choice. */
function lane(s, b) {
  const P = s.P, R = s.g, pl = (P.flip ? FLIPPED : PLAYS)[P.id], f = b.team === R.off ? s.dir : -s.dir, at = atOf(s, b.z), qb = roleOf(s, b) === 'QB' && !P.gave && b.team === R.off;
  if (['kneel', 'spike', 'goal'].includes(P.kind) || (P.kind === 'punt' && b.team === R.off) || (P.stays && !P.out0 && P.turned)) return { x: 0, z: 0 };
  if (qb && !P.crossed) { if (P.kind === 'run' && !pl.option && !pl.sneak) return { x: 0, z: P.t < 0.25 ? -f * 0.5 : 0 }; if (P.kind === 'pass' && !b.mind.scram) { const back = pl.fake ? 6 : 7.4, rush = foes(s, b).filter((d) => up(d) && d.eng < 0 && far(d, b) < 5).sort((p, q) => far(p, b) - far(q, b))[0]; if (rush) { const dx = b.x - rush.x, dz = b.z - rush.z, d = hyp(dx, dz) || 1; return { x: (dx / d) * 0.9, z: (dz / d) * 0.45 + f * 0.25, run: far(rush, b) < 3 }; } return at > R.at - back + 0.4 && P.t < 2 ? { x: 0, z: -f * 0.85 } : { x: 0, z: 0 }; } }
  const hole = P.kind === 'run' && !P.crossed && b.team === R.off && at < R.at + 0.5 && pl.hole !== undefined ? s.x0 - s.dir * pl.hole * YD : null; if (at > R.at + 0.5 && b.team === R.off) P.crossed = true; const D = foes(s, b).filter((d) => up(d)), see = 8 + 6 * b.skill; let best = null, top = -1e9;
  for (let i = -5; i <= 5; i++) { const a = (i / 5) * 1.45, x = Math.sin(a), z = Math.cos(a) * f; let w = Math.cos(a) * 3.1; if (hole !== null) { const dx = hole - b.x, dz = s.los + f * 2 - b.z, d = hyp(dx, dz) || 1; w += ((dx * x + dz * z) / d) * 3; } for (const d of D) { const ex = d.x + d.vx * 0.25 - b.x, ez = d.z + d.vz * 0.25 - b.z, l = hyp(ex, ez); if (l > see) continue; const on = (ex * x + ez * z) / (l || 1); if (on > 0.25) w -= ((on - 0.25) * (d.eng >= 0 ? 2.2 : 6.5) * (1 - l / see)) * (1 + (l < 3 ? 1 : 0)); } const edge = b.x + x * 5; if (Math.abs(edge) > SIDE - 1.5) w -= late(R) && R.goals[b.team] < R.goals[1 - b.team] ? 0.3 : 2.5; if (b.mind.lane === i) w += 0.35; if (w > top) { top = w; best = [x, z, i]; } }
  b.mind.lane = best[2]; return { x: best[0], z: best[1], run: P.crossed || P.free || Math.abs(pl.hole ?? 0) > 6 };
}

// ---------- the whistle
function finish(s, end) {
  const P = s.P, R = s.g, o = s.ball, c = holder(s); if (s.play !== 'live') return; s.play = 'dead'; s.t = 0; Object.assign(P, end); if (P.by === undefined || end.inc) P.by = end.by ?? null; P.at = end.at ?? atOf(s, o.z); if (!('by' in end)) P.by = null; P.settled = false;
  if (P.near && P.by !== R.off && P.at >= 100) P.at = 96; // the momentum rule: caught inside the five and carried back by its own speed
  s.spotx = end.inc || P.kind === 'goal' || end.back ? s.x0 : clamp(o.x, -SIDE, SIDE);
}
/** A moment after the whistle: late hits still count, then the referee speaks. */
function dead(s, dt) {
  const P = s.P, R = s.g, o = s.ball; for (const b of s.birds) { if (b.down) { b.vx *= Math.exp(-5 * dt); b.vz *= Math.exp(-5 * dt); b.x += b.vx * dt; b.z += b.vz * dt; b.speed = hyp(b.vx, b.vz); if (s.t > 0.9 && b.stun <= 0) b.down = false; } else { b.eng = -1; s.move(b, 0, 0, {}, dt, { dash: false, jump: false, max: 0.5, halt: 0.4 }); } }
  { const q = holder(s); if (q && q.human >= 0 && q.flick) { q.move = 'joy'; q.moveT = 1.2; } }
  if (!P.settled && s.t < 0.55) for (const d of s.birds) if (d.human >= 0 && s.t > 0.2 && d.id !== o.by && hits(d)) { const e = foes(s, d).find((q) => far(q, d) < 1.8); if (e) { P.fouls.push({ type: 'late', by: d.team, at: P.at, bird: d.id, late: !!P.turned }); s.mark('pow', e.x, 1.5, e.z, { color: d.color }); drop(s, e, 0); e.stun = 0.8; break; } }
  if (o.mode === 'goal' || o.mode === 'air' || o.mode === 'boot') { fall(o, dt); if (o.y < 0.3) { o.y = 0.3; o.vy = Math.abs(o.vy) * 0.4; o.vx *= 0.7; o.vz *= 0.7; } }
  if (s.pen) {
    s.pen.t += dt; const cap = captain(s, s.pen.hurt);
    let take;
    if (cap?.tap.jump) take = true;
    else if (cap?.tap.circle) take = false;
    else if (s.pen.t >= 12) take = s.pen.autoTake;
    if (take !== undefined) { s.pen = null; settleDead(s, take); }
    return;
  }
  if (!P.settled && s.t >= 0.55) {
    const pen = previewFoul(R, P);
    if (pen && captain(s, pen.hurt)) {
      const F = FOULS[pen.foul.type];
      s.pen = { ...pen, by: pen.foul.by, name: F.name, yards: F.yards, acceptText: `${downWord(pen.yes)} · On ${spotWord(pen.yes.at)}`, declineText: `${downWord(pen.no)} · On ${spotWord(pen.no.at)}`, t: 0 };
      shout(s, `Flag: ${F.name}`, '#ffd21f', 3);
      return;
    }
    settleDead(s);
  }
  if (P.settled) {
    // Hurry-up / No-huddle offense : hold/tap Triangle on offense after a play, or CPU crunch-time hurry-up.
    const canHurry = !R.over && R.mode === 'play' && R.off === P.wasOff && !P.stop && !P.score && !P.flag;
    if (canHurry) {
      const offCap = captain(s, R.off);
      if (offCap && (offCap.tap.tri || (offCap.inp?.tri && s.t > 0.75))) return begin(s, false, true);
      if (!offCap && crunchTime(R) && R.run && R.down < 4 && s.t > s.stay * 0.6) return begin(s, false, true);
    }
    if (s.t > s.stay) begin(s);
  }
}
function settleDead(s, take) {
  const P = s.P, R = s.g;
  P.settled = true; P.wasOff = R.off; credit(s);
  const was0 = { off: R.off, d: R.down, at: R.at, mode: R.mode }, say = settle(R, { ...P, fouls: P.fouls.map((f) => ({ ...f })) }, take === undefined ? {} : { take }), big = say.find((e) => e.score !== undefined), flag = say.find((e) => e.flag), main = big ?? say.find((e) => e.turn) ?? say.find((e) => e.first) ?? say.find((e) => !e.flag) ?? say[0], yes = (e) => e?.score !== undefined;
  P.stop = say.some((e) => e.stop); P.score = !!big; P.flag = !!flag;
  say.forEach((e) => flagged(s, e)); report(s, say, was0, big, flag); if (main && main !== flag) { const text = P.tip && main.text === 'Incomplete' ? P.tip : P.sack && !main.turn && !yes(main) ? `Sacked! ${main.text}` : main.gain !== undefined && main.first ? `First down! ${Math.round(main.gain)} yards` : main.text; if (!end3(P)) shout(s, text, yes(main) ? hue(s, main.score) : main.turn ? hue(s, R.off) : '#fff3d1', yes(main) ? 3 : 2); } else if (flag) shout(s, flag.text, '#ffd21f', 2.4);
  if (flag) s.note = { text: flag.by === undefined ? flag.text : `Flag on ${sideName(s, flag.by)}: ${flag.text}`, until: s.time + 4 }; const f = flag && flag.taken && P.fouls.find((q) => q.type === flag.foul); if (f?.type === 'targeting') eject(s, s.birds[f.bird]);
  if (big && big.n === 6) { const b = holder(s); if (b) { b.stat.tds++; if (P.thrown && !P.turned && b.team === s.birds[P.passer].team && b.id !== P.passer) s.birds[P.passer].stat.ptd++; s.tell(b, 'boost', { tier: 2 }); s.mark('boom', b.x, 2.5, b.z, { color: b.color }); s.mark('ring', b.x, 2, b.z, { color: b.color }); cue(s, b, 'TOUCHDOWN!', { sub: playerLabel(b, roleOf(s, b), 28), pre: 2.8, post: 0.3, wait: 0.9, rate: 0.62 }); } } else if (main?.turn && P.pick) { const b = holder(s); if (b) cue(s, b, 'INTERCEPTED!', { sub: playerLabel(b, roleOf(s, b), 28), pre: 2.6, post: 0.2, wait: 0.7, rate: 0.62 }); } if (say.some((e) => e.stop || e.score !== undefined || e.turn || e.flag)) s.admin = true; s.half = say.find((e) => e.stop) ? { text: say.find((e) => e.stop).text, until: s.time + 3.5 } : null; s.stay = big ? 3.4 : flag || say.some((e) => e.stop) ? 2.9 : main?.turn ? 2.5 : 1.75; s.t = Math.min(s.t, 0.56);
}
const end3 = (P) => P.quiet;
/** The play in a few facts, for the commentators. */
function report(s, say, was, big, flag) {
  const P = s.P, R = s.g, t = (q) => say.some((e) => q.test(e.text ?? '')), run = P.kind !== 'pass' || !P.thrown, by = P.complete ? P.catcher : run ? P.runner ?? who(s, was.off, 'QB')?.id : -1, turned = P.by === 1 - was.off;
  tape(s, 'play', { kind: P.kind, d: was.d, mode: was.mode, off: was.off, gain: R.gain, b: big && turned ? holder(s)?.id ?? -1 : by ?? -1, complete: !!P.complete, sack: !!P.sack, inc: !!P.inc, pick: !!P.pick, turn: turned, fumble: t(/^Turnover! /), downs: t(/on downs/), nogood: t(/^No good/) && was.mode === 'play', back: t(/Touchback|Fair catch/), first: say.some((e) => e.first), score: big?.n, two: t(/^Two points/), flag: !!flag, taken: !!flag?.taken, stop: say.some((e) => e.stop && /quarter|Half/.test(e.text)), half: say.some((e) => e.half) });
}
function credit(s) {
  const P = s.P, R = s.g; if (R.mode !== 'play') return; const got = clamp(P.at, 0, 100) - R.at; if (P.fouls.some((f) => f.type !== 'late')) return; if (P.complete && P.catcher !== undefined && !P.turned) { const b = s.birds[P.catcher], q = s.birds[P.passer]; b.stat.rec++; b.stat.yds += got; q.stat.cmp++; q.stat.pass += got; } else if (P.complete) { s.birds[P.passer].stat.cmp++; s.birds[P.catcher].stat.rec++; } else if (['run', 'pass', 'kneel'].includes(P.kind) && !P.thrown && !P.blocked && !P.turned) { const b = s.birds[P.runner ?? who(s, R.off, 'QB').id]; b.stat.car++; b.stat.rush += got; }
}
/** Targeting: off you go. A reserve takes the place, and the player keeps the controls. */
function eject(s, b) {
  const t = b.team, row = b.solo ? null : benchOf(s, t, b)[0], who = b.who, name = b.name;
  if (row && bring(s, t, b, row)) {
    const gone = (s.reserves?.[t] ?? []).find((q) => q.who === who && q.name === name); if (gone) gone.ejected = true;
    s.note = { text: `Targeting: ${playerLabel(gone ?? { name }, b.position, 30)} is out; ${playerLabel(b, b.position, 30)} comes on`, until: s.time + 4.5 };
    return;
  }
  // Nobody to bring on (or a player with only their own bird): the place plays on with a stand-in name, as before.
  if (!b.solo) { b.name = `${b.name.split(' ')[0].slice(0, 9)}'s sub`; b.skill = clamp(b.skill - 0.15, 0.05, 1); }
  b.out3 = true; s.note = { text: 'Targeting: sent off for the rest of the game', until: s.time + 4.5 };
}
export { downWord, quarterWord };
