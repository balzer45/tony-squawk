// Flootball: eleven a side, college rules (flootRules.js), a playbook (flootPlays.js) and football physics: blocks that are held and lost, tackles that depend on speed, weight and angle, balls that tip and bounce.
// The field runs along z, 1.5 metres to a yard. Goal lines at 75, end lines at 90, sidelines at 40. s.dir is the way the attack goes. Everyone shares one camera behind the ball.
import { cue } from './reel.js';
import { tape } from './tape.js';
import { clamp } from '../core/math.js';
import { hue, sideName } from './teams.js';
import { HASH, chooseTry, deadFoul, downWord, late, newGame, other, quarterWord, settle, tick, timeOut, timeUp, toGo, winner } from './flootRules.js';
import { ICONS, atLine, cardsOf, inHand, keyed, lineWork, newAdj, newDesk, readPad, routeOf, sense, tabsOf } from './flootPads.js';
import { stepOf } from './pace.js';
import { CATCHERS, COVERS, FLIPPED, FORMS, FRONT, GUARDS, LINE, PACE, PLAYS, ROLES, ROUTES, SITS, callAttack, callDefence, callsFor } from './flootPlays.js';

export const YD = 1.5, GOAL = 75, END = 90, SIDE = 40, BAR = 5, POST = 4.62, BG = 18;
const hyp = Math.hypot, bell = (r) => r.next() + r.next() + r.next() - 1.5, far = (a, b) => hyp(a.x - b.x, a.z - b.z);
export const dirOf = (R, t) => (t === 0 ? 1 : -1) * (R.side ? -1 : 1), atOf = (s, z) => (z * s.dir) / YD + 50, zOf = (s, at) => (at - 50) * YD * s.dir;
export const roleOf = (s, b) => (b.team === s.g.off ? ROLES : GUARDS)[b.seat], who = (s, t, role) => s.side[t].find((b) => (t === s.g.off ? ROLES : GUARDS)[b.seat] === role);
const team = (s, t) => s.side[t], foes = (s, b) => s.side[1 - b.team], up = (b) => !b.down && b.stun <= 0, holder = (s) => (s.ball.by >= 0 ? s.birds[s.ball.by] : null);
/** The player who picks the plays of a side. b.solo: somebody plays only their own bird, all game. When all of a side do, the coach picks. */
export const captain = (s, t) => s.side[t].filter((b) => b.owner >= 0 && !b.solo).sort((a, b) => a.owner - b.owner)[0] ?? null, crewed = (s, t) => s.side[t].some((b) => b.owner >= 0);
const pace = (s, b) => (s.play === 'live' && s.P?.free ? Math.max(0.8, PACE[roleOf(s, b)]) : PACE[roleOf(s, b)]) * (b.owner >= 0 ? 1.02 : 0.94 + 0.08 * b.skill);

const FLOOT_KEYS = ['#Choosing a play', 'ffCards', 'ffTabs', 'ffFlip', '#At the line, with the ball', 'ffSnap', 'ffHot', 'ffAudible', 'ffProt', 'ffFake', 'ffOther', 'ffMotion', 'ffRight', 'ffUntarget', '#At the line, on defense', 'ffCov', 'ffAudible', 'ffJob', 'ffKeys', 'ffLine', 'ffBackers', 'ffOther', '#Either side, before the snap', 'ffArt', 'ffMen', 'ffSub', 'ffZoom', 'ffLock', 'ffMenu', 'ffTime', '#Passing', 'ffThrow', 'ffTouch', 'ffPump', 'ffHigh', 'ffPlace', 'ffMaker', 'ffScramble', 'ffPocket', 'ffAway', '#With the ball', 'ffSprint', 'ffStiff', 'ffSpin', 'ffHurdle', 'ffDive', 'ffSlide', 'ffPitch', 'ffTuck', 'ffJuke', 'ffTruck', 'ffStop', 'ffReach', 'ffShow', 'ffJoy', '#Ball in the air', 'ffHighCatch', 'ffRunCatch', 'ffSafeCatch', 'ffSpec', 'ffStrafe', 'ffSwap', '#Defense: chasing', 'ffSafe', 'ffDiveHit', 'ffHit', 'ffCut', 'ffBull', 'ffStrip', 'ffAssist', 'ffCross', 'ffSwap', '#Defense: covering', 'ffStrafe', 'ffAssist', 'ffChuck', 'ffFlickTo', '#Defense: held by a blocker', 'ffOff', 'ffRip', 'ffBullRush', 'ffSwim', 'ffSwat', 'ffEffort', '#Blocking', 'ffBlock', 'ffImpact', 'ffCutBlock', '#Locked to a receiver', 'ffCall', 'ffRelease', 'ffFire', 'ffCuts', 'ffQuick', '#Kicking', 'ffKick', 'ffAim', 'ffFair'];
export const flootball = {
  name: 'Flootball', tag: 'Eleven a side', versus: true, teams: true, full: true, least: 1, squad: 22, unit: 'points', time: 7200, ghosts: true, biome: 'boardwalk', style: 'poster', camera: { y: 17, z: 24, fov: 46 },
  blurb: 'College football with the whole rulebook. Pick a play, snap it, then run, throw or hand it off. Four downs to make ten yards.',
  pace: stepOf, tread: true, keys: FLOOT_KEYS, sprint: { secs: 4.2, more: 0.2 }, helps: ['speed', 'accel', 'dash', 'steady', 'reach', 'tank'],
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
    const o = s.game.o ?? { size: 11, mins: 2, sides: 'mixed', only: '' }; const lg = o.league; if (lg) s.clubs = lg.clubs; s.goals = [0, 0]; s.throws = o.throws ?? 'place'; s.side = [[], []]; const folk = s.birds.filter((b) => b.human >= 0), rest = s.birds.filter((b) => b.human < 0);
    folk.forEach((b, i) => { b.team = b.corner ?? (o.sides === 'together' ? 0 : i % 2); }); for (const b of rest) b.team = 2; for (const b of folk) s.side[b.team].push(b); for (const b of rest) { const t = s.side[0].length <= s.side[1].length ? 0 : 1; b.team = t; s.side[t].push(b); }
    if (lg) for (const t of [0, 1]) s.side[t].sort((a, b) => a.slot - b.slot); for (const t of [0, 1]) s.side[t].forEach((b, i) => { b.seat = i; b.color = hue(s, t); }); const zero = { cmp: 0, att: 0, pass: 0, pint: 0, car: 0, rush: 0, rec: 0, yds: 0, tds: 0, ptd: 0, tkl: 0, sacks: 0, ints: 0, fg: 0, fga: 0 };
    for (const b of s.birds) Object.assign(b, { owner: b.human, pilot: b.human, who: b.id, down: false, eng: -1, engT: 0, free: 0, move: '', moveT: 0, tryT: 0, hands: false, foot: 0, stat: { ...zero }, was: {}, number: 1 + ((b.seat * 17 + b.team * 7) % 98) });
    s.desk = {}; for (const b of folk) { s.desk[b.human] = newDesk(); s.desk[b.human].lock = !!b.solo; } s.adj = newAdj(); s.icons = []; s.zoom = 0; s.walks = -1; s.people = s.birds.map((b) => ({ S: b.S, look: b.look })); s.g = newGame({ secs: o.mins * 60, first: s.rng.int(0, 1), only: o.only }); s.ball = { mode: 'held', by: -1, x: 0, y: 0.5, z: 0, vx: 0, vy: 0, vz: 0, spin: 0, to: -1 };
    s.spotx = 0; s.feed = []; s.pc = 40; s.call = null; s.P = null; begin(s, true);
  },
  step(s, dt) {
    const R = s.g; s.t += dt; for (const b of s.birds) { b.tap = {}; b.flick = b.hold = b.push = ''; if (b.human >= 0) sense(s, b, dt); if (b.hitT > 0) b.hitT -= dt; if (b.swatT > 0) b.swatT -= dt; if (b.moveT > 0 && (b.moveT -= dt) <= 0) b.move = ''; if (b.free > 0) b.free -= dt; if (b.tryT > 0) b.tryT -= dt; }
    if (s.swing > 0) { s.swing = Math.max(0, s.swing - dt * TURN * (0.25 + Math.sin(s.swing))); for (const b of s.birds) b.view = (s.face > 0 ? 0 : Math.PI) + s.swing; }
    if (s.play === 'call') calling(s, dt); else if (s.play === 'set') ready(s, dt); else if (s.play === 'live') live(s, dt); else if (s.play === 'dead') dead(s, dt);
    s.goals = [...R.goals]; for (const b of s.birds) b.score = s.goals[b.team];
  },
  /** The box score. */
  sheet(s) {
    const mine = (b) => b.owner >= 0, col = (b) => hue(s, b.team), T = (title, heads, L, cells) => (L.length ? [{ title, heads: ['Flamingo', ...heads], rows: L.map((b) => ({ me: mine(b), colors: [col(b)], cells: [b.name, ...cells(b.stat)] })) }] : []), by = (k) => s.birds.filter((b) => b.stat[k] > 0).sort((a, b) => b.stat[k] - a.stat[k]);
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

// ---------- between plays
function begin(s, first = false) {
  const R = s.g; if (R.over) { home(s); s.finished = true; return; } home(s); s.dir = dirOf(R, R.off); tape(s, 'down', { d: R.down, to: Math.ceil(R.line - R.at - 0.4), at: Math.round(R.at), goal: R.line >= 100, mode: R.mode, first }); s.play = 'call'; s.t = 0; s.P = null; s.meter = null; const kick = R.mode === 'kick' || R.mode === 'free'; s.face = kick && (crewed(s, 1 - R.off) || !crewed(s, R.off)) ? -s.dir : s.dir; s.swing = 0; s.los = zOf(s, R.at); s.x0 = ['play', 'fair'].includes(R.mode) && !(R.ot && R.down === 1 && R.at === 75) ? clamp(s.spotx, -HASH * YD, HASH * YD) : 0; if (!first) s.pc = s.admin ? 25 : 40; s.admin = false; s.pre = null; s.ask = 0;
  s.adj = newAdj(); s.walks = -1; for (const D of Object.values(s.desk)) Object.assign(D, newDesk());
  for (const b of s.birds) { b.at = null; b.grab = ''; b.spec = b.tuck = false; b.hitT = b.swatT = 0; b.view = s.face > 0 ? 0 : Math.PI; b.down = false; b.eng = -1; b.free = 0; b.stun = 0; b.move = ''; b.moveT = 0; b.wind = 1; b.blown = false; b.fallT = 0; b.slide = false; b.fair = false; b.aim = -1; b.aimed = -1; b.mind = { t: 0, ft: 0, x: b.x, z: b.z, run: false }; }
  const a = callAttack(R, s.rng), d = callDefence(R, s.rng); s.pick = [0, 1].map((t) => { const mine = t === R.off, c = captain(s, t); const list = callsFor(R, t, mine ? a : d); return { i: 0, ok: !c, list, by: c?.owner ?? -1, tab: 0, page: 0, flip: false, tabs: tabsOf(list, mine, c ? [0, 1, 2].map(() => (mine ? callAttack : callDefence)(R, s.rng)) : []) }; }); arrange(s); Object.assign(s.ball, { mode: 'held', by: -1, x: s.x0, y: 0.35, z: s.los, vx: 0, vy: 0, vz: 0, to: -1, spin: 0 });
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
    const P = s.pick[t], c = captain(s, t); if (P.ok) continue; if (!c || (P.list.length === 1 && s.t > 0.8)) { P.ok = true; continue; } const mine = t === R.off, T = P.tabs[P.tab], pages = Math.ceil(T.L.length / 3), step = c.push === 'u' || c.tap.du ? -1 : c.push === 'd' || c.tap.dd ? 1 : 0, side = c.tap.l1 || c.tap.dl ? -1 : c.tap.r1 || c.tap.dr ? 1 : 0;
    if (c.tap.pad && s.t > 0.35 && callTime(s, t)) return; if (step && pages > 1) { P.page = (P.page + step + pages) % pages; s.tell(c, 'tick'); } if (side) { P.tab = (P.tab + side + P.tabs.length) % P.tabs.length; P.page = 0; s.tell(c, 'tick'); } if (mine && (c.flick === 'l' || c.flick === 'r' || c.tap.r2)) { P.flip = !P.flip; s.tell(c, 'tick'); }
    if (s.t > 0.35) { const id = cardsOf(P)[['sq', 'jump', 'circle'].findIndex((k) => c.tap[k])]; if (id === 'timeout') { if (callTime(s, t)) return; } else if (id) { P.i = P.list.indexOf(id); P.ok = true; s.tell(c, 'tick'); } }
  }
  const [A, D] = [s.pick[R.off], s.pick[1 - R.off]]; if (A.ok && !D.ok) { s.ask += dt; if (s.ask > 6) { D.i = 0; D.ok = true; } }
  // A computer coach that is behind stops the clock when it can.
  if (s.t > 0.4 && R.run && late(R) && !s.stopped) { const t = R.goals[0] < R.goals[1] ? 0 : R.goals[1] < R.goals[0] ? 1 : -1; if (t >= 0 && !captain(s, t) && R.outs[t] > 0 && R.clock < 60 && s.rng.chance(0.7)) { timeOut(R, t); shout(s, `Time-out, ${sideName(s, t)}`, hue(s, t)); s.pc = 25; } s.stopped = true; }
  if (A.ok && D.ok && s.t > (s.birds.some((b) => b.owner >= 0) ? 0.5 : 0.2)) { s.stopped = false; const P = play(s); if (R.run && !late(R) && P.type !== 'kick') { tick(R, clamp(R.clock - 1, 0, 11)); } if (R.mode === 'try') chooseTry(R, P.id !== 'point'); if (P.id === 'fairkick') { R.mode = 'fair'; D.list = ['back']; D.i = 0; } s.play = 'set'; s.t = 0; s.adj = newAdj(A.flip && !!P.form && ['run', 'pass'].includes(P.type)); arrange(s); const k = P.type, c = captain(s, R.off); s.meter = ['kick', 'punt', 'goal'].includes(k) ? { st: c ? 0 : 3, t: 0, p: 0, a: 0, aim: 0, need: k === 'goal' ? clamp((117 - R.at) / 62, 0.2, 1) : k === 'punt' ? clamp((92 - R.at) / 52, 0.45, 1) : P.id === 'deep' ? 0.92 : 0.5 } : null; s.wait = R.run && late(R) ? 0.7 : (!c && crewed(s, R.off) ? 2.6 : 1) + s.rng.next() * 0.9; if (!c && crewed(s, R.off)) shout(s, `Coach calls: ${P.name}`, '#7fdcff', 1.8); if (k === 'kick' || (k === 'punt' && cover(s).kind !== 'block')) goDeep(s); plan(s); return; }
  if (s.pc <= 0) late40(s);
}
/** On a kick the one who stands deep is yours, so the ball comes to you. */
function goDeep(s) { const h = captain(s, 1 - s.g.off); if (h && !s.desk[h.human]?.lock) pilot(s, h, team(s, 1 - s.g.off).find((b) => GUARDS[b.seat] === 'FS')); }
/** A time-out, from the cards or from the line. */
export function callTime(s, t) { const R = s.g; if (R.mode === 'kick' || R.mode === 'free' || !timeOut(R, t)) return false; begin(s); shout(s, `Time-out, ${sideName(s, t)}`, hue(s, t)); s.pc = 25; return true; }
function late40(s) { const R = s.g; for (const e of deadFoul(R, 'delay', R.off)) flagged(s, e); shout(s, 'Delay of game', '#ffd21f', 2); s.admin = true; begin(s); }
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
  if (M) {
    if (M.st === 3) { if (s.t > s.wait) { const k = who(s, R.off, 'QB').skill, r = s.rng; M.p = clamp(M.need + 0.06 + bell(r) * 0.1 * (1.2 - k), 0.2, 1); M.a = bell(r) * (0.62 - 0.4 * k); go(s); } return; }
    // Aim with the left stick. The arrow swings by itself: the first press stops it, and the power fills until you let go, or press again after a tap.
    if (M.st === 0) { const p = c?.inp ?? {}; M.aim = clamp(M.aim + (Math.abs(p.mx ?? 0) > 0.2 ? p.mx : 0) * s.face * s.dir * dt * 0.9, -1, 1); M.t += dt; M.a = Math.sin(M.t * 3.1); if (c?.tap.jump && s.t > 0.3) { M.st = 1; M.a *= 0.9; M.t = 0; M.tap = false; s.tell(c, 'tick'); } }
    else { M.t += dt; M.p = M.t < 1.15 ? M.t / 1.15 : Math.max(0, 2 - M.t / 1.15); const let_go = !c?.inp?.jump; if (!M.tap && let_go && M.t < 0.22) M.tap = true; if (M.tap ? c?.tap.jump : let_go) { M.st = 4; return go(s); } if (M.t > 2.25) { M.p = 0.2; M.st = 4; return go(s); } }
  } else if (c) { if (snap && s.t > 0.3) { if (s.birds.some((b) => b.team === R.off && b.at)) tell(s, c, 'Wait until everybody is set', '#ffd21f'); else return go(s); } } else if (s.t > s.wait) return go(s);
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
  tape(s, 'snap', { kind: P.type, d: R.down, at: Math.round(R.at), mode: R.mode });
  s.P = { id: P.id, flip: s.adj.flip, icons: [], kind: P.type, t: 0, by: R.off, last: R.off, at: R.at, x0: s.x0, fouls: [], gave: false, thrown: false, crossed: false, free: ['kick', 'punt'].includes(P.type), push: null, hold: 0, hit: -9, key: P.fake ? 0.35 : P.draw ? 0.9 : P.type === 'run' ? 0.12 : 9, targets: [], gone: false, aired: 0 };
  for (const b of s.birds) { b.job = null; b.leg = 0; b.go = { x: b.x, z: b.z }; b.tried = false; b.mind.ft = r.range(0, 0.12); b.mind.out = null; b.mind.err = [bell(r), bell(r)]; b.at = null; b.grab = ''; b.side0 = ((s.x0 - b.x) * s.dir) / YD; b.mind.read = (0.3 + 0.24 * (1 - b.skill) + r.next() * 0.14) * (b.team === R.off ? 1 : keyed(s.adj, P.type, P.hole === undefined ? undefined : P.hole * (s.adj.flip ? -1 : 1))); }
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
  if (P.kind === 'kick' && P.touched) R.clock = R.ot ? R.clock : Math.max(0, R.clock - dt);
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
const drop = (s, b, t = 0.26) => { b.down = true; b.fallT = t; b.stun = Math.max(b.stun, 1.1); b.eng = -1; };
export const button = (s, id) => s.P?.icons.indexOf(id) ?? -1;

/** What the one with the ball does with its buttons, and the computer with its wits. */
function carry(s, c, dt) {
  const P = s.P, R = s.g, r = s.rng, p = c.inp ?? {}, qb = c === who(s, R.off, 'QB') && !P.gave, pl = (P.flip ? FLIPPED : PLAYS)[P.id], f = c.team === R.off ? s.dir : -s.dir, at = atOf(s, c.z), past = at > R.at + 0.3; void dt;
  if (P.kind === 'kneel') { if (P.t > 0.7) { P.kneel = true; drop(s, c, 0.2); } return; } if (P.kind === 'spike') { if (P.t > 0.45) { s.mark('pow', c.x, 0.5, c.z, { color: '#ffffff' }); return finish(s, { inc: true, spike: true }); } return; }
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
  const near = foes(s, c).filter((d) => up(d) && d.eng < 0).sort((a, b) => far(a, c) - far(b, c))[0]; if (!near || c.moveT > 0 || c.tryT > 0) return; const d = far(near, c), front = (near.z - c.z) * f > 0; if (d < 3 && r.chance(0.10 + 0.1 * c.skill)) { c.tryT = 0.9; const m = front ? r.pick(['juke', 'spin', 'stiff', 'stiff', 'hurdle']) : 'stiff'; act(s, c, m, 0.42); if (m === 'juke') c.vx += Math.sign(c.x - near.x || 1) * 6; if (m === 'hurdle') { c.vy = 6; c.grounded = false; } } if (c === who(s, R.off, 'QB') && past && d < 3.2 && r.chance(0.12)) { c.slide = true; c.slideAt = atOf(s, s.ball.z); drop(s, c, 0.34); }
}
/** A player's quarterback. A tap is a lob, a longer press a bullet, two taps a pump fake. Returns true once the ball is gone. */
function passer(s, c, pl, dt) {
  const P = s.P, p = c.inp ?? {}, K = s.desk[c.human].held, let_fly = (i, hard, w) => { const n = w.far || p.l2 ? 8 : { classic: 0, aim: 4.6 }[s.throws] ?? 2.6, x = p.wx ?? 0, z = p.wz ?? 0; pass(s, c, s.birds[P.icons[i]], hard, { x: x * n, z: z * n }, w.high || !!p.l1); return true; };
  if (pl.option && c.tap.l1) { const h = who(s, s.g.off, 'HB'); if (h) { pitch(s, c, h); return true; } }
  if (K.soft) { const w = K.soft; w.t += dt; if (c.tap[ICONS[w.i]]) { K.soft = null; c.aim = -1; pump(s, c, s.birds[P.icons[w.i]]); return false; } if (w.t > 0.17) { K.soft = null; return let_fly(w.i, w.hard ?? false, w); } }
  else for (let i = 0; i < P.icons.length; i++) { if (P.icons[i] < 0) continue; const k = ICONS[i]; if (c.tap[k]) { c.aim = i; c.aimT = 0; K.press = { high: !!p.l1, far: !!p.l2 }; } if (c.aim !== i) continue; c.aimT += dt; const bar = s.throws === 'meter', full = bar ? FILL * 1.12 : 0.24; if (c.aimT > full) { c.aim = -1; return let_fly(i, bar ? 1.12 : true, K.press); } if (!p[k]) { c.aim = -1; if (bar && c.aimT > 0.17) return let_fly(i, c.aimT / FILL, K.press); K.soft = { ...K.press, i, t: 0, hard: !bar && c.aimT > 0.13 ? 0.5 : false }; } }
  if (P.targets.length && K.r3 > 0.22) { away(s, c); return true; } if (p.l2 && c.flick && P.targets.length) { direct(s, c, c.flick); return false; }
  if (p.r2 && c.flick && c.moveT <= 0 && P.targets.length) { const f = s.dir; act(s, c, 'juke', 0.34); if (c.flick === 'u') c.vz += f * 6; else if (c.flick === 'd') c.vz -= f * 7; else c.vx += (c.flick === 'r' ? -f : f) * 7.5; } return false;
}
/** The wing goes forward and the ball stays: some of those who watch it are fooled. */
function pump(s, c, e) { act(s, c, 'pump', 0.3); s.tell(c, 'swing', {}); for (const d of foes(s, c)) if (d.human < 0 && ['man', 'deep', 'zone'].includes(d.job?.k) && far(d, e) < 14 && s.rng.chance(0.55 * (1.25 - d.skill))) { d.stun = Math.max(d.stun, 0.4); d.mind.err = [bell(s.rng), bell(s.rng)]; } }
/** Playmaker: a receiver on that side leaves its route and goes where you point. */
function direct(s, c, w) { const P = s.P, f = s.dir, x = w === 'r' ? -f : w === 'l' ? f : 0, z = w === 'u' ? f : w === 'd' ? -f : 0, L = P.targets.map((i) => s.birds[i]).filter((e) => !e.down && (e.human < 0 || !e.hands)), e = L.sort((a, b) => (x ? (b.x - a.x) * x : far(a, c) - far(b, c)))[0]; if (!e || !e.job) return; const gx = clamp(e.x + x * 30, -SIDE + 1.6, SIDE - 1.6), gz = clamp(e.z + z * 36 + (x ? f * 1.5 : 0), -END + 2, END - 2); e.job = { ...e.job, sits: w === 'd', pts: [{ x: gx, z: w === 'd' ? e.z - f * 5 : gz }] }; e.leg = 0; e.go = { x: e.x, z: e.z }; tell(s, c, { u: 'Go deep!', d: 'Come back!', l: 'Break left!', r: 'Break right!' }[w], '#7ff5c0'); }
/** A player with the ball in the open. The sticks count from where the runner is going. */
function runner(s, c, f, at, past, dt) {
  const P = s.P, R = s.g, p = c.inp ?? {}, m = c.tap, K = s.desk[c.human].held, on = s.face === f, turn = (w) => (on ? w : { u: 'd', d: 'u' }[w] ?? w), w = turn(c.flick), hold = turn(c.hold); c.tuck = !!p.r1;
  if (P.free && at >= 100 && (m.sq || m.tri) && c.team !== R.off) return knee(s, c);
  if (p.l2 && p.r2 && p.jump) { c.move = 'joy'; c.moveT = 0.15; return; } if (c.roll) { c.moveT = 0; return act(s, c, 'spin', 0.45); }
  if (m.sq) K.sq = 1e-3; if (K.sq) { K.sq += dt; if (!p.sq) { K.sq = 0; c.slide = true; c.slideAt = atOf(s, s.ball.z); s.tell(c, 'dash'); return drop(s, c, 0.34); } if (K.sq > 0.2) { K.sq = 0; c.slide = false; c.vz = f * 13; s.tell(c, 'dash'); return drop(s, c, 0.32); } }
  if (hold === 'u' && c.move !== 'reach' && !K.far) { K.far = true; c.moveT = 0; return act(s, c, 'reach', 0.55); } if (!c.hold) K.far = false; if (c.moveT > 0) return; void past;
  if (m.circle) act(s, c, 'spin', 0.45); else if (m.tri) { act(s, c, 'hurdle', 0.55); c.vy = 6.4; c.grounded = false; } else if (m.jump) act(s, c, 'stiff', 0.5); else if (w === 'u') act(s, c, 'truck', 0.5); else if (w === 'd') { act(s, c, 'stop', 0.38); if (c.move === 'stop') { c.vx *= 0.15; c.vz *= 0.15; } }
  else if (w) { act(s, c, 'juke', 0.36); const k = w === 'r' ? 1 : -1; c.vx += -Math.cos(c.view) * k * 7.5; c.vz += Math.sin(c.view) * k * 7.5; } else if (m.l1) { const h = s.side[c.team].filter((b) => b !== c && up(b) && (b.z - c.z) * f < 0.6 && far(b, c) < 12).sort((a, b) => far(a, c) - far(b, c))[0]; if (h) return pitch(s, c, h); }
}
const hits = (d) => d.tap.sq || d.flick === 'u' || d.flick === 'd';
function act(s, b, k, t) { if (b.wind < 0.12) return; b.move = k; b.moveT = t; b.wind = Math.max(0, b.wind - 0.16); s.tell(b, 'dash'); }
function take(s, b) { const P = s.P, o = s.ball; Object.assign(o, { mode: 'held', by: b.id, to: -1 }); P.last = b.team; P.hit = -9; const h = b.human < 0 && spare(s, b.team, b); if (h) { pilot(s, h, b); tell(s, b, 'You have it', '#ffd21f'); } b.hands = false; }
function hand(s, q, h) { s.P.gave = true; s.P.key = Math.min(s.P.key, s.P.t); s.P.runner = h.id; s.tell(h, 'tick'); take(s, h); }
/** Backwards or sideways: free to do at any time, but on the ground it is anybody's ball. */
function pitch(s, a, b) { const o = s.ball, T = Math.max(0.28, far(a, b) / 17), P = s.P, tx = b.x + b.vx * T, tz = b.z + b.vz * T; P.gave = true; P.key = Math.min(P.key, P.t); P.runner = b.id; a.tried = true; Object.assign(o, { mode: 'air', by: -1, to: b.id, lateral: true, from: a.id, T, t: 0, tx, tz, vx: (tx - o.x) / T, vz: (tz - o.z) / T, vy: (1.5 - o.y) / T + (BG * T) / 2 }); b.tried = false; s.tell(a, 'swing', {}); }

/** Seconds until the power meter is full, and how good a throw let go at u is: gold right in the middle, blue around it, red beyond. */
export const FILL = 0.78, GOLD = [0.6, 0.7], BLUE = [0.34, 0.86];
export const gradeOf = (u) => (u >= GOLD[0] && u <= GOLD[1] ? 'gold' : u >= BLUE[0] && u <= BLUE[1] ? 'blue' : u > BLUE[1] ? 'red' : 'short');
/** The passer is out of the pocket, or has been waiting for a long time. */
const roaming = (s, c) => !!c && !s.P.gave && !s.P.crossed && c === who(s, s.g.off, 'QB') && (Math.abs(c.x - s.x0) > 9 || s.P.t > 4.2);
const X0 = (s) => s.x0;
/** The passer throws to where the bird will be. hard: a bullet, a half a touch pass between the two; false a lob that drops over the defense. With the power meter it is how full it was. */
export function pass(s, q, e, hard, nudge = null, high = false) {
  const P = s.P, o = s.ball, r = s.rng, R = s.g; if (!e || o.by !== q.id) return; const meter = q.human >= 0 && s.throws === 'meter' && typeof hard === 'number', mark = meter ? gradeOf(hard) : '', fast = 25 + 15 * (meter ? clamp((hard - 0.2) / 0.6, 0, 1) : Number(hard)); if (mark) tell(s, q, { gold: 'Perfect!', blue: 'Good throw', red: 'Too much', short: 'Soft' }[mark], { gold: '#ffd21f', blue: '#7fdcff', red: '#ff7a7a' }[mark] ?? '#fff3d1'); const at = atOf(s, q.z); let T = 0.5, t; for (let i = 0; i < 4; i++) { t = foresee(s, e, T); T = clamp(hyp(t.x - o.x, t.z - o.z) / fast, 0.3, 3.4); } if (nudge) { t.x += nudge.x; t.z += nudge.z; } const sure = (mark ? { gold: 0.25, blue: 0.8, red: 1.9, short: 1.15 }[mark] : 1) * (q.human >= 0 && s.throws === 'aim' && nudge ? 0.7 + 0.13 * hyp(nudge.x, nudge.z) : 1); if (mark === 'red') { const l = hyp(t.x - o.x, t.z - o.z) || 1, k = (hard - BLUE[1]) * 14; t.x += ((t.x - o.x) / l) * k; t.z += ((t.z - o.z) / l) * k; }
  const k = q.human >= 0 ? 0.86 : q.skill, d = hyp(t.x - o.x, t.z - o.z), rush = foes(s, q).some((b) => up(b) && b.eng < 0 && far(b, q) < 3), sd = d * (0.013 + 0.034 * (1 - k)) * (rush ? 1.6 : 1) * (q.speed > 6 ? 1.35 : 1) * (hard ? 1 : 0.9) * sure / q.S.steady ** 0.4; t.x += bell(r) * 1.4 * sd; t.z += bell(r) * 1.4 * sd; const lim = 46 * YD * q.S.dash ** 0.25 * 1.35; if (d > lim) { const c = lim / d; t.x = o.x + (t.x - o.x) * c; t.z = o.z + (t.z - o.z) * c; }
  if (at > R.at + 0.2) P.fouls.push({ type: 'forward', by: R.off, at, bird: q.id }); for (const b of s.side[R.off]) if (LINE.includes(ROLES[b.seat]) && atOf(s, b.z) > R.at + 3.2 && !P.fouls.some((z) => z.type === 'downfield')) P.fouls.push({ type: 'downfield', by: R.off, at: R.at, bird: b.id });
  P.thrown = true; P.threwAt = P.t; P.passer = q.id; P.air = at; q.stat.att++; P.high = high; throwIt(s, t.x, high ? 3.1 : 2.1, t.z, T, e.id); s.tell(q, 'swing', { heavy: fast > 33 }); const h = e.human < 0 && spare(s, e.team, e); if (h) pilot(s, h, e); e.grab = '';
}
function throwIt(s, x, y, z, T, to) { const o = s.ball; for (const b of s.birds) b.tried = false; Object.assign(o, { mode: 'air', by: -1, to, lateral: false, tipped: false, T, t: 0, tx: x, tz: z, vx: (x - o.x) / T, vz: (z - o.z) / T, vy: (y - o.y) / T + (BG * T) / 2 }); s.P.aired = s.P.t; for (const b of s.birds) b.mind.late = s.P.t + 0.12 + 0.3 * (1 - b.skill); }
/** Out of the pocket and past the line it is allowed; from inside with nobody near, it is grounding. */
function away(s, q) { const P = s.P, R = s.g, side = Math.sign(q.x) || 1, out = Math.abs(q.x - s.x0) > 5.5, x = side * (SIDE + 6), z = q.z + s.dir * 16, near = P.targets.some((i) => hyp(s.birds[i].x - side * SIDE, s.birds[i].z - z) < 12); if (!(out && (z - s.los) * s.dir > 0) && !near) P.fouls.push({ type: 'grounding', by: R.off, at: atOf(s, q.z), bird: q.id }); P.thrown = P.away = true; P.passer = q.id; P.threwAt = P.t; q.stat.att++; throwIt(s, x, 1, z, clamp(hyp(x - q.x, z - q.z) / 30, 0.5, 1.6), -1); }
/** Where a receiver will be T seconds from now if it keeps to its route. */
function foresee(s, e, T) {
  const J = e.job, v = 9 * e.S.speed * pace(s, e) * 1.1; if (J?.k !== 'route' || (e.human >= 0 && e.hands)) return { x: clamp(e.x + e.vx * T, -SIDE + 1.2, SIDE - 1.2), z: clamp(e.z + e.vz * T, -END + 1.5, END - 1.5) };
  let x = e.x, z = e.z, left = v * T, i = e.leg, dx = 0, dz = s.dir; while (left > 0 && i < J.pts.length) { const q = J.pts[i], d = hyp(q.x - x, q.z - z); if (d > 1e-3) { dx = (q.x - x) / d; dz = (q.z - z) / d; } if (d <= left) { x = q.x; z = q.z; left -= d; i++; } else { x += dx * left; z += dz * left; left = 0; } } if (left > 0 && !J.sits) { x += dx * left; z += dz * left; } return { x: clamp(x, -SIDE + 1.1, SIDE - 1.1), z: clamp(z, -END + 1.6, END - 1.6) };
}
/** Reading the field: who will be open, how far that gets us, and how long there is left. */
function quarterback(s, q) {
  const P = s.P, R = s.g, pl = (P.flip ? FLIPPED : PLAYS)[P.id], M = q.mind, r = s.rng; if (P.called !== undefined && P.t > 0.55 && !s.birds[P.called].down) { const e = s.birds[P.called]; return pass(s, q, e, far(e, q) < 30); } if (P.t < (M.look ?? (pl.screen ? 1.25 : pl.hail ? 2.6 : P.id === 'slants' ? 0.75 : pl.fake ? 1.7 : 1.35))) return; M.look = P.t + 0.12 + 0.14 * (1 - q.skill);
  if (pl.option) { const d = foes(s, q).filter((b) => up(b) && b.eng < 0).sort((a, b) => far(a, q) - far(b, q))[0], h = who(s, R.off, 'HB'); M.look = P.t; if (d && h && far(d, q) < 3.6 && P.t > 0.5 && r.chance(0.7)) pitch(s, q, h); return; }
  const D = foes(s, q), rush = D.filter((b) => up(b) && b.eng < 0 && b.job?.k === 'rush' && far(b, q) < 4).length > 0, need = toGo(R); let best = null, top = -99; for (const id of P.targets) {
    const e = s.birds[id]; if (e.down) continue; const long = hyp(e.x - q.x, e.z - q.z), hard = long < 28, T = clamp(long / (hard ? 40 : 25), 0.3, 3), t = foresee(s, e, T), gain = atOf(s, t.z) - R.at; if (long > 80) continue; let open = 9; for (const d of D) { const reach = Math.max(0, T - 0.35) * 6.5; open = Math.min(open, hyp(d.x + d.vx * 0.3 - t.x, d.z + d.vz * 0.3 - t.z) - reach * 0.28); if (hard || T < 0.9) { const u = clamp(((d.x - q.x) * (t.x - q.x) + (d.z - q.z) * (t.z - q.z)) / Math.max(1, long * long), 0, 1); if (u > 0.15 && u < 0.95) open = Math.min(open, hyp(q.x + (t.x - q.x) * u - d.x, q.z + (t.z - q.z) * u - d.z) + 0.6); } }
    const w = Math.min(open, 5) * 1.05 + clamp(gain, -4, 22) * 0.05 + (gain >= need ? 0.9 : 0) + (pl.screen && ROLES[e.seat] === 'HB' ? 2.2 : 0) + (pl.hail ? gain * 0.05 : 0) + bell(r) * (1 - q.skill) * 1.9; if (w > top) { top = w; best = { e, open, hard: hard && gain < 16 }; } }
  if (best && (pl.hail || best.open > 3.3 - Math.max(0, P.t - 1.7) * 0.6 - (rush ? 0.9 : 0))) return pass(s, q, best.e, best.hard); if ((rush && P.t > 1.6 && r.chance(0.35)) || P.t > 5) { if (r.chance(0.5) && Math.abs(q.x - s.x0) > 5.5) away(s, q); else M.scram = true; }
}

// ---------- the ball in the air and on the ground
function boot(s) {
  const P = s.P, o = s.ball, M = s.meter, R = s.g, q = who(s, R.off, 'QB'), f = s.dir, th = { goal: 0.8, punt: 0.98, kick: P.id === 'deep' ? 0.82 : P.id === 'squib' ? 0.3 : 0.42 }[P.kind], reach = { goal: 57 * M.p + 4, punt: 53 * M.p, kick: P.id === 'deep' ? 67 * M.p : P.id === 'squib' ? 40 : 12.5 }[P.kind] * YD * q.S.dash ** 0.2, v = Math.sqrt((BG * reach) / Math.sin(2 * th)), a = M.a * (P.kind === 'goal' ? 0.13 : P.id === 'onside' ? 0.4 : 0.24) + (P.id === 'onside' ? 0.7 : 0) + (M.aim ?? 0) * 0.28; P.gone = true; P.kicked = P.t; s.tell(q, 'crack', { q: M.p }); s.mark('pow', o.x, 0.6, o.z, { color: '#ffffff' });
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
  const P = s.P, R = s.g; if (P.fumbled) P.fumbled.got = b.id; s.mark('catch', b.x, 1.2, b.z, { color: b.color }); s.tell(b, 'tick'); if (P.free && P.crossed && P.touched && b.team === R.off) { take(s, b); return finish(s, { by: b.team, at: atOf(s, b.z) }); } if (b.team !== R.off) P.turned = true; take(s, b); P.fell = true; if (Math.abs(atOf(s, b.z) - 50) > 50 && P.push === null) P.push = other(b.team);
}
/** Kick-offs and punts: caught, waved for, let go, or won back. */
function kicked(s, dt) {
  const o = s.ball, P = s.P, R = s.g, r = s.rng, was = o.y; fall(o, dt); const at = atOf(s, o.z), A = R.off, D = 1 - A, punt = P.kind === 'punt'; if (o.y < 0.3 && was >= 0.3 - 1e-6) { if (at >= 100) return finish(s, { by: null, at, back: true }); o.y = 0.3; o.bounced = true; o.vy = Math.abs(o.vy) > 2 ? Math.abs(o.vy) * 0.42 : 0; o.vx = o.vx * 0.62 + bell(r) * 3; o.vz = o.vz * (0.5 + r.next() * 0.25); if (P.id === 'onside' && !P.hop) { P.hop = true; o.vy = 8; } }
  if (Math.abs(o.x) > SIDE) return finish(s, { by: null, at, outKick: true }); if (at >= 110) return finish(s, { by: null, at, back: true }); if (at >= 100 && o.y < 0.4) return finish(s, { by: null, at, back: true });
  for (const b of s.birds) { if (!up(b) || o.y > 3.3 || far(b, o) > 1.5 * b.S.reach ** 0.5 || b.tried || (b.team === A && P.t - P.kicked < 0.7)) continue; const run = at - R.at;
    if (b.team === D) { const early = !o.bounced; if (early && b.human >= 0 && b.tap?.none) continue; b.tried = true; P.touched = true; if (b.fair) return finish(s, { by: D, at, fair: true, down: b.id }); if (r.chance((early ? 0.022 : 0.12) * (1.4 - b.skill))) { shout(s, 'Muffed!', '#ff7a7a'); P.loose = P.t; Object.assign(o, { mode: 'loose', vx: bell(r) * 5, vy: 4, vz: bell(r) * 5 }); return; } P.turned = true; P.caughtAt = P.t; P.stays = at >= 101 && r.chance(clamp(0.45 + (at - 101) * 0.18, 0, 0.95)); P.push = at >= 95 ? A : D; if (at >= 95 && at < 100) P.near = P.t; take(s, b); s.mark('catch', b.x, 1.5, b.z, { color: b.color }); s.tell(b, 'tick'); return; }
    if (!o.bounced && at < 99 && foes(s, b).some((d) => d.job?.k === 'return' && far(d, P.land ?? o) < 3 && far(b, d) < 1.6)) { P.fouls.push({ type: 'catchHit', by: A, at, bird: b.id }); continue; }
    if (punt || run < 10) { if (!punt && run < 10) { shout(s, 'Touched before ten yards', '#ffd21f'); return finish(s, { by: D, at }); } return finish(s, { by: D, at: Math.min(at, 99) }); } if (P.t - P.kicked > 0.4) { take(s, b); return finish(s, { by: A, at }); } }
  if (hyp(o.vx, o.vz) < 0.8 && o.y < 0.5 && !o.vy) finish(s, { by: D, at });
}
function airborne(s, dt) {
  const o = s.ball, P = s.P, R = s.g, r = s.rng, A = R.off; o.t += dt; fall(o, dt);
  for (const b of s.birds) {
    if (b.tried || !up(b) || b.id === o.from && o.lateral || (b.id === P.passer && !o.tipped)) continue; const d = far(b, o), me = b.human >= 0, g = me ? b.grab : '', spec = me && b.spec, swat = b.swatT > 0, leap = 3.35 + (b.S.jump - 1) * 0.6 + (b.y > 0.2 ? 0.9 : 0) + (g === 'high' ? 0.4 : 0) + (spec ? 0.5 : 0) + (swat ? 1 : 0); if (d > 1.9 * b.S.reach ** 0.4 + (spec ? 0.55 : 0) || o.y > leap + 0.9 || o.y < 0.15) continue; const nx = o.x + o.vx * dt, nz = o.z + o.vz * dt, closer = hyp(b.x - nx, b.z - nz) < d - 1e-4; if (closer && d > 0.55) continue; if (o.t < 0.12 && !o.lateral && !swat) continue;
    if (b.team === A && !o.lateral && !o.tipped && LINE.includes(ROLES[b.seat])) continue; b.tried = true; const mate = b.team === (o.lateral ? s.birds[o.from].team : A), k = me ? 0.74 + (g ? 0.1 : 0) : b.skill, near = foes(s, b).filter(up).map((q) => far(q, b)).sort((a, c) => a - c)[0] ?? 9;
    if (mate) { let p = 0.94 - Math.max(0, d - 0.7) * 0.3 - (near < 1.5 ? 0.38 : near < 2.6 ? 0.2 : 0) - clamp(Math.abs(atOf(s, b.z) - R.at) - 14, 0, 26) * 0.009 + (k - 0.5) * 0.12 - (o.tipped ? 0.4 : 0) - (o.y > leap ? 0.18 : 0); if (g === 'safe') p += 0.08; if (g === 'high') p += near < 2.6 ? 0.17 : -0.03; if (g === 'run') p += near < 1.6 ? -0.12 : 0.01; if (spec) p -= 0.05; if (P.high) p += g === 'high' || spec ? 0.02 : -0.06; if (o.lateral) p = 0.97; if (r.chance(clamp(p, 0.04, 0.985))) return caught(s, b); if (o.lateral) continue; tip(s, b, near < 2.4 ? 'Broken up' : 'Dropped'); return; }
    const line = o.t < o.T * 0.6, p = (line ? 0.006 : 0.024 + 0.026 * k) * (d < 1 ? 1 : 0.7) * (P.away ? 0.2 : 1) * (g === 'high' ? 2.4 : g === 'run' || swat ? 0 : g === 'safe' ? 0.5 : 1) * (P.high ? 0.55 : 1); if (r.chance(p)) { P.pick = true; return caught(s, b); } if (r.chance(swat || g === 'run' ? (line && !swat ? 0.35 : 0.85) : line ? 0.05 : g === 'safe' ? 0.35 : 0.42 + 0.2 * k)) { tip(s, b, 'Broken up'); return; }
  }
  if (Math.abs(o.x) > SIDE && o.y < 6 || Math.abs(o.z) > END + 1) { if (o.lateral) return finish(s, { by: null, at: atOf(s, o.z), out: true }); return finish(s, { inc: true }); } if (o.y < 0.25) { if (o.lateral) { o.mode = 'loose'; o.vy = 3; P.loose = P.t; P.fumbled = { team: P.last, bird: o.from, at: atOf(s, o.z), got: -1 }; shout(s, 'Loose ball!', '#ff7a7a'); return; } finish(s, { inc: true }); }
}
function tip(s, b, word) { const o = s.ball, r = s.rng; o.tipped = true; o.vx = o.vx * 0.15 + bell(r) * 2.4; o.vz = o.vz * 0.15 + bell(r) * 2.4; o.vy = 2.5 + r.next() * 2; s.P.tip = word; s.mark('spat', o.x, o.y, o.z); s.tell(b, 'tick'); }
/** One foot in bounds makes it a catch. The inner foot counts, and a bird reaching for the line drags its toes. */
function caught(s, b) {
  const o = s.ball, P = s.P, R = s.g, lat = o.lateral, drag = b.human >= 0 ? ({ safe: 0.98, high: 0.65 }[b.grab] ?? 0.5) : 0.35 + 0.6 * b.skill, inner = Math.abs(b.x) - drag, deep = Math.abs(b.z) - drag; if (!lat && (inner > SIDE || deep > END)) { shout(s, 'Caught, but no foot in bounds', '#ffc9e3'); return finish(s, { inc: true, quiet: true }); }
  s.mark('catch', o.x, o.y, o.z, { color: b.color }); s.tell(b, 'tick'); P.caughtAt = P.t; P.gave = true; P.free = true; const at = atOf(s, b.z); if (P.pick && lat) { P.pick = false; P.turned = b.team !== R.off; P.fumbled = { team: 1 - b.team, bird: o.from, at, got: b.id }; if (at < 0 || at > 100) P.push = 1 - b.team; shout(s, 'Stolen!', b.color); } else if (P.pick) { P.turned = true; b.stat.ints++; s.birds[P.passer].stat.pint++; shout(s, 'Intercepted!', b.color); turnRound(s); P.push = at <= 100 && at > 95 || at > 100 ? R.off : b.team; if (at > 95 && at <= 100) P.near = P.t; } else if (!lat) { P.catcher = b.id; P.complete = true; } if (b.human >= 0 && b.grab === 'safe') { b.vx *= 0.25; b.vz *= 0.25; } if (b.human >= 0 && b.grab === 'run') { b.vx *= 1.12; b.vz *= 1.12; } for (const d of foes(s, b)) if (d.human >= 0 && d.grab === 'safe' && far(d, b) < 3) { d.hitK = 'wrap'; d.hitT = 0.5; } for (const q of s.birds) q.grab = '';
  take(s, b); if (Math.abs(b.x) + 0.35 > SIDE) { b.x = Math.sign(b.x) * (SIDE - 0.3); o.z = b.z; if (P.complete) shout(s, 'One foot in. That is a catch!', '#7ff5c0'); return finish(s, { by: b.team, at: atOf(s, o.z), out: true }); }
}

// ---------- contact
/** Speed, weight and angle decide. Two arms and legs that are tired make it worse for the runner; its moves and its strength make it better. */
function tackles(s, c, dt) {
  const P = s.P, r = s.rng, R = s.g, f = c.team === R.off ? s.dir : -s.dir, qb = c === who(s, R.off, 'QB') && !P.crossed; if (P.kind === 'goal') return; if (P.haul) return hauled(s, c, f, dt);
  for (const d of foes(s, c)) {
    if (!up(d) || d.eng >= 0 || d.tryT > 0 || c.down) continue; const man = d.human >= 0, gap = far(d, c), how = man ? (d.tap.sq ? 'dive' : d.flick === 'u' ? 'big' : d.flick === 'd' ? 'cut' : d.hitT > 0 ? d.hitK : '') : r.chance(0.012) ? 'big' : '', dive = how === 'dive', big = how === 'big', cut = how === 'cut', wrap = how === 'wrap', strip = how === 'strip', all = dive || cut || (man && big), reach = (dive ? 2.9 : big || cut ? 2.1 : wrap ? 1.75 : 1.55) * d.S.reach ** 0.3; if (all) { d.vx += Math.sin(d.psi) * 6; d.vz += Math.cos(d.psi) * 6; s.tell(d, 'dash'); } if (gap > reach) { if (all) { d.tryT = 0.9; drop(s, d, 0); d.stun = 0.8; } continue; }
    d.tryT = 0.75; const nx = (c.x - d.x) / (gap || 1), nz = (c.z - d.z) / (gap || 1), meet = Math.max(0, (d.vx - c.vx) * nx + (d.vz - c.vz) * nz), mass = (b) => ({ C: 1.3, LG: 1.3, RG: 1.3, LT: 1.3, RT: 1.3, NT: 1.35, DT: 1.3, DE1: 1.2, DE2: 1.2, MLB: 1.1, OLB: 1.08, HB: 1.06, Y: 1.12 })[roleOf(s, b)] ?? 1, behind = (d.z - c.z) * f < -0.4, help = foes(s, c).filter((q) => q !== d && up(q) && q.eng < 0 && far(q, c) < 2.4).length;
    let p = 0.72 + (d.skill - 0.5) * 0.16 + (man ? 0.06 : 0) + ((d.S.steady * mass(d)) / (c.S.steady * mass(c)) - 1) * 0.3 + meet * 0.012 + help * 0.14 - (c.human >= 0 ? 0.03 : (c.skill - 0.5) * 0.14) - (big ? 0.12 : 0) - (dive ? 0.08 : 0) + (wrap ? 0.1 : 0) - (strip ? 0.14 : 0) + (cut ? 0.03 : 0) + (c.tuck ? 0.03 : 0); const m = c.moveT > 0 ? c.move : ''; if (m === 'truck') p -= behind ? 0.05 : (cut ? -0.12 : big ? 0.12 : 0.34) * clamp((c.S.steady * mass(c)) / (d.S.steady * mass(d)), 0.5, 1.4); if (m === 'stop') p -= meet > 3 || behind ? 0.36 : 0.06; if (m === 'juke') p -= behind ? 0.1 : 0.42; if (m === 'spin') p -= 0.36; if (m === 'stiff') p -= behind ? 0.08 : 0.32; if (m === 'hurdle') p -= dive || cut ? 0.75 : 0.2; if (qb) p += 0.1;
    if (r.chance(clamp(p, 0.08, 0.985))) {
      const at = atOf(s, s.ball.z); P.best = P.hit > 0 && P.t - P.hit < 0.9 ? (c.team === R.off ? Math.max(P.best ?? at, at) : Math.min(P.best ?? at, at)) : at; P.hit = P.t; d.stat.tkl++; P.tackler = d.id; if (qb && at < R.at) { d.stat.sacks++; P.sack = true; } const force = clamp(0.35 + meet * 0.05 + (big ? 0.35 : 0), 0.3, 1); s.tell(d, 'bump', { force }); s.tell(c, 'hurt'); s.mark('pow', c.x, 1.6, c.z, { color: d.color }); if (big && meet > 5) { shout(s, 'What a hit!', d.color, 1.2); s.mark('boom', c.x, 1.6, c.z, { color: d.color }); }
      // The rules on how you may bring somebody down.
      const fresh = P.caughtAt !== undefined && P.t - P.caughtAt < 0.4 && !P.turned, foul = (type) => P.fouls.push({ type, by: d.team, at, bird: d.id, late: !!P.turned }); if (big && (fresh || c.slide) && r.chance(man ? 0.45 : 0.2)) foul('targeting'); else if (behind && !man && r.chance(0.005)) foul('horse'); else if (!man && r.chance(0.0045)) foul('mask');
      const loose = (0.007 + (big ? 0.085 : 0) + (strip ? 0.11 : 0) + (m === 'spin' ? 0.03 : 0) + (m === 'reach' || m === 'joy' ? 0.09 : 0) + (qb ? 0.03 : 0) + help * 0.004) * (c.tuck ? 0.25 : 1) * (wrap ? 0.3 : 1) / c.S.steady; if (r.chance(loose)) return fumble(s, c, d); const push = mass(d) * (big ? 1.3 : 0.8), keep = clamp(mass(c) * hyp(c.vx, c.vz) * 0.07, 0, 0.6); c.vx = c.vx * keep + d.vx * 0.22 * push; c.vz = c.vz * keep + d.vz * 0.22 * push; const strong = (c.S.steady * mass(c)) / (d.S.steady * mass(d)); if (!qb && !big && !dive && !cut && (!help || (help < 2 && toGo(R) <= 2 && P.kind === 'run')) && c.moveT <= 0 && (c.vz * f > 1.2 || keep > 0.25) && r.chance(clamp((strong - 0.72) * 0.5 + (P.kind === 'run' && toGo(R) <= 2 && at < R.at + 3 ? 0.2 : 0) + keep * 0.25 + (behind ? 0.08 : 0), 0, 0.45))) { P.haul = { c: c.id, d: d.id, t: 0.35 + 0.35 * clamp(strong - 0.6, 0, 1), v: 2.2 + 3 * keep * strong, side: Math.sign(d.x - c.x) || 1 }; d.stun = 0.1; if (c.human >= 0) tell(s, c, 'Keeps the legs going', '#7ff5c0'); return; } drop(s, c, 0.24); drop(s, d, 0); d.stun = 1.1; d.vx *= 0.5; d.vz *= 0.5; return;
    }
    // Broken: the tackler is on the grass and the runner has lost some speed. Now and then a knee touches, and in college that is enough.
    s.tell(c, 'bump', { force: 0.35 }); s.mark('spat', c.x, 1.4, c.z, { color: c.color }); drop(s, d, 0); d.stun = 0.9 + r.next() * 0.4; const slow = m ? 0.92 : 0.62; c.vx *= slow; c.vz *= slow; if (r.chance(m === 'juke' ? 0.01 : 0.05)) { P.hit = P.t; P.best = atOf(s, s.ball.z); P.knee = true; shout(s, 'The knee was down', '#ffc9e3', 1.5); drop(s, c, 0.12); return; } if (c.human >= 0) tell(s, c, 'Broken tackle!', '#7ff5c0');
  }
}
/** Wrapped up but still going: the runner takes the tackler along for a yard or two, until the legs give out or a second one arrives. Friends right behind push. */
function hauled(s, c, f, dt) {
  const P = s.P, H = P.haul, d = s.birds[H.d], end = () => { P.haul = null; drop(s, c, 0.18); if (d.eng < 0) { drop(s, d, 0); d.stun = 0.9; } }; if (H.c !== c.id || c.down) { P.haul = null; return; } H.t -= dt; const more = foes(s, c).filter((q) => q !== d && up(q) && q.eng < 0 && far(q, c) < 1.6).length, push = s.side[c.team].filter((q) => q !== c && up(q) && far(q, c) < 2.4 && (q.z - c.z) * f < 0.3).length;
  if (more) { H.t = 0; s.tell(c, 'bump', { force: 0.6 }); } const v = (H.v + Math.min(2, push) * 0.6) * (c.inp?.r2 && c.human >= 0 ? 1.15 : 1); c.vz += (f * v - c.vz) * Math.min(1, 12 * dt); c.vx *= Math.exp(-6 * dt); d.x = c.x + H.side * 0.75; d.z = c.z - f * 0.55; d.vx = c.vx; d.vz = c.vz; d.psi = Math.atan2(c.x - d.x, c.z - d.z); d.tryT = 0.5; const at = atOf(s, s.ball.z); P.hit = P.t; P.best = c.team === s.g.off ? Math.max(P.best ?? at, at) : Math.min(P.best ?? at, at); if (H.t <= 0) end();
}
function fumble(s, c, d) { const P = s.P, o = s.ball, r = s.rng, at = atOf(s, o.z); P.fumbled = { team: c.team, bird: c.id, at, got: -1 }; P.loose = P.t; P.last = c.team; P.free = true; P.gave = true; if (at > 0 && at < 100) P.push = c.team; shout(s, 'Fumble!', '#ff7a7a', 1.6); drop(s, c, 0); drop(s, d, 0); c.stun = 0.9; d.stun = 0.7; Object.assign(o, { mode: 'loose', by: -1, vx: c.vx * 0.4 + bell(r) * 5, vy: 5, vz: c.vz * 0.4 + bell(r) * 5 }); }
/** A blocker and a defender lock together. Every moment there is a chance that the defender gets off, and it grows. */
function blocks(s, dt) {
  const P = s.P, r = s.rng, R = s.g, c = holder(s), turned = P.turned, A = turned ? 1 - R.off : R.off; for (const b of s.birds) if (b.eng >= 0) { const q = s.birds[b.eng]; if (!q || q.eng !== b.id || !up(b) || !up(q) || far(b, q) > 3.4) b.eng = -1; }
  for (const b of s.side[A]) {
    if (b.eng < 0) { if (!up(b) || b.free > 0 || b.id === s.ball.by || (b.human >= 0 && !b.hands) || (b.job?.k === 'route' && !P.caughtAt && P.kind === 'pass')) continue; if (b.id === s.ball.to && s.ball.mode === 'air') continue; const d = foes(s, b).find((q) => q.eng < 0 && up(q) && q.free <= 0 && far(q, b) < 1.75); if (!d || (s.ball.mode === 'air' && !s.ball.lateral && !LINE.includes(ROLES[b.seat]))) continue; if (c && (d.x - b.x) * (c.x - d.x) + (d.z - b.z) * (c.z - d.z) > 0 && far(d, c) < far(b, c) && P.free) { if (!turned && !P.crossed) continue; if (b.human < 0 && r.chance(0.0002)) P.fouls.push({ type: 'clip', by: b.team, at: clamp(atOf(s, b.z), 1, 99), bird: b.id, late: turned }); continue; } b.eng = d.id; d.eng = b.id; b.engT = d.engT = 0; s.tell(d, 'bump', { force: 0.3 }); continue; }
    const d = s.birds[b.eng]; b.engT += dt; d.engT = b.engT; const big = (q) => (LINE.includes(ROLES[q.seat]) && q.team === R.off ? 1.2 : 1), ratio = (d.S.steady * d.S.dash ** 0.5 * (0.72 + 0.56 * d.skill)) / (b.S.steady * big(b) * (0.72 + 0.56 * (b.human >= 0 ? 0.7 : b.skill))), away = P.kind === 'run' || P.free, hands = d.human >= 0 ? shed(s, d, b, dt) : 0, told = lineWork(s, d) * (d.human >= 0 && d.inp?.r2 ? 1.3 : 1); if (r.chance(((away ? 0.06 : 0.2) + (away ? 0.3 : 0.95) * b.engT) * ratio * told * dt * (FRONT.includes(GUARDS[d.seat]) ? 1 : 1.2) + hands * ratio)) {
      b.eng = d.eng = -1; b.free = 0.9; d.free = 0.8; b.stun = 0.35; if (!P.free && b.human < 0 && r.chance(0.004 * (1.5 - b.skill))) P.fouls.push({ type: 'holding', by: b.team, at: atOf(s, b.z), bird: b.id }); if (d.human >= 0) tell(s, d, 'Free!', '#7ff5c0'); }
  }
}
/** Hands against a blocker: strength for the bull rush, speed for the swim, a bit of both for the rip. The same one twice in a row is expected. */
function shed(s, d, b, dt) { const K = s.desk[d.human].held; K.shed = Math.max(0, (K.shed ?? 0) - dt); if (d.tap.tri) d.swatT = 0.7; const w = d.flick === 'u' ? 'rip' : d.flick === 'd' ? 'bull' : d.flick ? 'swim' : d.tap.jump ? 'off' : ''; if (!w || K.shed > 0) return 0; K.shed = 0.3; const same = K.lastShed === w ? 0.55 : 1; K.lastShed = w; s.tell(d, 'dash'); return same * { off: 0.12, rip: 0.17 * (d.S.steady * d.S.dash) ** 0.25, bull: 0.16 * (d.S.steady / b.S.steady) ** 0.7, swim: 0.17 * (d.S.dash * d.S.accel) ** 0.3 }[w]; }
/** A bird with a player but without the ball. Returns where it wants to go, or null to let it find its own way. */
function offBall(s, b, dt) {
  const P = s.P, R = s.g, o = s.ball, p = b.inp ?? {}, D = s.desk[b.human], K = D.held, m = b.tap, att = b.team === (P.turned ? 1 - R.off : R.off), kick = (P.kind === 'kick' || P.kind === 'punt') && !P.caughtAt, air = o.mode === 'air' && !o.lateral, c = holder(s); let own = b.hands, w = { x: p.wx ?? 0, z: p.wz ?? 0, run: !!p.run }, more = {};
  if (b.twice && !b.solo) { D.lock = !D.lock; tell(s, b, D.lock ? 'Locked to this bird' : 'No longer locked', '#7fdcff'); } if (m.circle && !D.lock) { swap(s, b); return { w: { x: 0, z: 0 }, more }; }
  if (kick) { if (m.tri && b.team !== R.off && !P.touched) { b.fair = !b.fair; tell(s, b, b.fair ? 'Fair catch' : 'Running it back', '#7fdcff'); } return { w: own ? w : null, more }; }
  if (air) { b.grab = p.tri ? 'high' : p.sq ? 'run' : p.jump ? 'safe' : ''; b.spec = att && !!p.l1; const left = o.T - o.t; if (b.grab) { const e = s.birds[o.to], tx = o.tipped ? o.x : o.tx, tz = o.tipped ? o.z : o.tz; w = !att && b.grab === 'safe' && e ? to(b, e.x, e.z, 1, true) : to(b, tx, tz, 0.2, true); own = true; if (b.grounded && left < 0.32 && left > 0.02 && hyp(b.x - tx, b.z - tz) < 2.6 && (b.grab === 'high' || (!att && b.grab === 'run'))) { b.vy = 6.4; b.grounded = false; } } } else { b.grab = ''; b.spec = false; }
  if (p.l2) { const q = c ?? o; if (!att || air) more = { face: Math.atan2(q.x - b.x, q.z - b.z) }; }
  if (!att) {
    if (p.l1 && !b.grab) own = false; if ((m.l2 && p.r2) || (m.r2 && p.l2)) { if (b.wind > 0.15 && hyp(w.x, w.z) > 0.3) { b.wind -= 0.14; b.vx = w.x * 9; b.vz = w.z * 9; s.tell(b, 'dash'); } }
    const calm = !P.gave && !P.crossed && !P.free && (air ? hyp(b.x - o.tx, b.z - o.tz) > 5 : c && far(b, c) > 4.5); if (b.flick && calm) { if (!D.lock) toward(s, b, b.flick); b.flick = ''; } if (m.r1) { b.hitK = 'strip'; b.hitT = 0.35; } if (m.jump && !air) { b.hitK = 'wrap'; b.hitT = 0.45; }
    if (m.tri && !air && b.grounded) { b.vy = 7.2; b.grounded = false; b.swatT = 0.7; }
    // Hands on a receiver near the line, while that is still allowed.
    if (p.jump && calm && !air && P.kind === 'pass' && (K.chuck ?? 0) < P.t) { const e = P.targets.map((i) => s.birds[i]).find((q) => far(q, b) < 1.9 && up(q) && (q.z - s.los) * s.dir < 5 * YD); if (e) { K.chuck = P.t + 0.9; if (s.rng.chance(0.62)) { e.vx *= 0.1; e.vz *= 0.1; e.stun = 0.45; s.mark('spat', e.x, 1.4, e.z, { color: b.color }); s.tell(b, 'bump', { force: 0.4 }); } else b.stun = 0.35; } }
    if (b.flick === 'l' || b.flick === 'r') { const q = foes(s, b).find((e) => far(e, b) < 2.4 && up(e) && e.id !== o.by); if (q && s.rng.chance(0.5)) { q.stun = 0.5; q.vx += (q.x - b.x) * 3; q.vz += (q.z - b.z) * 3; b.free = 0.6; } }
    return { w: own ? w : null, more };
  }
  const route = b.job?.k === 'route' && !P.gave && !P.crossed && P.kind === 'pass';
  if (route) { // locked to a receiver: the line of scrimmage, the cuts, and calling for the ball
    const d = foes(s, b).filter(up).sort((q, e) => far(q, b) - far(e, b))[0], close = d && far(d, b) < 3.4; if (b.hold && P.t < 1.6 && !P.thrown) { K.fire = Math.min(0.3, (K.fire ?? 0) + dt * 0.5); w = { x: w.x * 0.2, z: w.z * 0.2 }; own = true; }
    if ((b.flick || (m.jump && P.t < 0.5)) && (K.rel ?? 0) < P.t && !P.thrown) { K.rel = P.t + 0.7; const calm = m.jump || b.flick === 'u', side = b.flick === 'r' ? -s.dir : b.flick === 'l' ? s.dir : 0, sure = (calm ? 0.4 : 0.5) + (K.fire ?? 0) + (b.S.turn - 1) * 0.2; K.fire = 0; s.tell(b, 'dash'); b.vx += side * 5; if (close && s.rng.chance(sure)) { d.stun = calm ? 0.28 : 0.45; tell(s, b, 'Past him!', '#7ff5c0'); } else if (close && !calm) { b.vx *= 0.4; b.vz *= 0.4; } }
    else if (m.jump && P.t >= 0.5 && !P.thrown) { P.called = b.id; tell(s, b, 'Here!', '#7ff5c0'); } if (p.l2 && !air) { more = { push: p.r2 && b.wind > 0.05 ? 1.6 : 1.05, halt: 1.2 }; D.see = 'mine'; } else D.see = '';
  } else if (b.flick === 'u' || b.flick === 'd') { // blocking: a big hit, or at the knees
    const d = foes(s, b).filter((q) => up(q) && far(q, b) < 2.6).sort((q, e) => far(q, b) - far(e, b))[0]; s.tell(b, 'dash'); if (d && s.rng.chance(b.flick === 'u' ? 0.6 * (b.S.steady / d.S.steady) ** 0.5 : 0.55)) { if (d.eng >= 0) { s.birds[d.eng].eng = -1; d.eng = -1; } s.mark('pow', d.x, 1.3, d.z, { color: b.color }); s.tell(b, 'bump', { force: 0.6 }); if (b.flick === 'u') { d.stun = 0.95; d.vx += (d.x - b.x) * 4; d.vz += (d.z - b.z) * 4; } else { drop(s, d, 0); d.stun = 1; if (Math.abs(atOf(s, b.z) - R.at) > 5) P.fouls.push({ type: 'clip', by: b.team, at: clamp(atOf(s, b.z), 1, 99), bird: b.id, late: !!P.turned }); } } else b.stun = 0.5; if (b.flick === 'd') { drop(s, b, 0); b.stun = 0.8; } }
  return { w: own ? w : null, more };
}
/** Over to the defender in that direction. */
function toward(s, b, w) { const x = (w === 'r' ? -1 : w === 'l' ? 1 : 0) * s.face, z = (w === 'u' ? 1 : w === 'd' ? -1 : 0) * s.face, q = s.side[b.team].filter((e) => e !== b && e.human < 0 && up(e)).map((e) => [e, (e.x - b.x) * x + (e.z - b.z) * z, far(e, b)]).filter(([, on, d]) => on > d * 0.55).sort((a, c) => a[2] - c[2])[0]; if (q) { pilot(s, b, q[0]); tell(s, q[0], 'You', '#ffd21f'); } }
function motion(s, dt) {
  const P = s.P, R = s.g, o = s.ball; blocks(s, dt);
  for (const b of s.birds) {
    if (b.down) { b.vx *= Math.exp(-4 * dt); b.vz *= Math.exp(-4 * dt); b.x += b.vx * dt; b.z += b.vz * dt; b.speed = hyp(b.vx, b.vz); b.y = 0; b.vy = 0; b.grounded = true; if (b.stun <= 0 && b.id !== o.by) b.down = false; continue; }
    if (b.eng >= 0 && b.team === (P.turned ? 1 - R.off : R.off)) { // the pair moves as one: whoever is stronger drives
      const d = s.birds[b.eng], run = P.kind === 'run' && !P.free, f = s.dir, k = (b.S.steady * (0.7 + 0.6 * b.skill)) / (d.S.steady * (0.7 + 0.6 * d.skill)), c = holder(s), hx = c ? c.x - d.x : 0, hz = c ? c.z - d.z : -f, h = hyp(hx, hz) || 1, v = run ? 2.7 * k : -1 / k; let mx = run ? 0 : (-hx / h) * v, mz = run ? f * v : (-hz / h) * v; const p = b.human >= 0 && b.hands ? b.inp : null; if (p && hyp(p.wx ?? 0, p.wz ?? 0) > 0.3) { const w = (p.r2 && b.wind > 0.05 ? 3.6 : 2.4) * clamp(k, 0.6, 1.4); mx = p.wx * w; mz = p.wz * w; if (p.r2) b.wind = Math.max(0, b.wind - dt * 0.12); }   // your own block: the stick says where it goes, R2 puts the legs into it
       for (const q of [b, d]) { q.vx += (mx - q.vx) * Math.min(1, 9 * dt); q.vz += (mz - q.vz) * Math.min(1, 9 * dt); q.x += q.vx * dt; q.z += q.vz * dt; q.speed = hyp(q.vx, q.vz); q.stride += q.speed * dt / stepOf(q.speed); }
      const gx = d.x - b.x, gz = d.z - b.z, g = hyp(gx, gz) || 1, e = (1.5 - g) / 2; b.x -= (gx / g) * e; b.z -= (gz / g) * e; d.x += (gx / g) * e; d.z += (gz / g) * e; b.psi = Math.atan2(gx, gz); d.psi = b.psi + Math.PI; continue; }
    if (b.eng >= 0) continue; let w, own = false; let more = {}; if (b.human >= 0) { const p = b.inp ?? {}; if (hyp(p.wx ?? 0, p.wz ?? 0) > 0.25) b.hands = true; own = b.hands || (b.id === o.by && P.turned && P.free && !P.out0 && b.team !== s.g.off && atOf(s, b.z) >= 100); if (b.id === o.by) { const qb = P.targets.length && !P.gave && !P.crossed && p.l2; w = qb ? { x: 0, z: 0 } : { x: p.wx ?? 0, z: p.wz ?? 0, run: !!p.run && b.move !== 'joy' }; } else { const q = offBall(s, b, dt); if (b.human < 0) continue; own = !!q.w; w = q.w; more = q.more; } } if (!own) w = think(s, b, dt);
    s.move(b, w.x, w.z, { run: w.run }, dt, { max: pace(s, b) * (b.id === o.by && b.tuck ? 0.94 : 1) * (more.face !== undefined && b.team !== R.off ? 0.9 : 1) * (b.moveT > 0 && b.move === 'spin' ? 0.8 : 1) * (b.id === o.by ? 0.965 : 1), push: 0.62, halt: 0.7, dash: false, jump: false, ...more, ...(b.moveT > 0 && b.move === 'spin' ? { face: b.psi + dt * 14 } : {}) });
  }
  const L = s.birds; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.down || b.down || a.y > 1 || b.y > 1) continue; const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz); if (d > 1.35 || d < 1e-5) continue; if (a.id === o.by || b.id === o.by) { if (a.team !== b.team) continue; } const e = (1.35 - d) / 2; a.x -= (dx / d) * e; a.z -= (dz / d) * e; b.x += (dx / d) * e; b.z += (dz / d) * e; }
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
function chase(s, b, c) { const v = 9 * b.S.speed * pace(s, b), d = far(b, c), T = clamp((d / v) * (0.45 + 0.5 * b.skill), 0, 1.6), x = clamp(c.x + c.vx * T, -SIDE, SIDE), z = clamp(c.z + c.vz * T, -END, END), e = b.mind.err ?? [0, 0], w = Math.min(1, d / 8) * (1 - b.skill) * 2.4; return to(b, x + e[0] * w, z + e[1] * w, 0.1, true); }
/** The birds of the side that has the ball. */
function helper(s, b, c, role, pl, f) {
  const P = s.P, R = s.g, J = b.job, ran = c && (P.gave || P.crossed || P.turned), fwd = P.turned ? -f : f;
  if (J?.k === 'route' && !ran) { if (J.read && b.leg > 0) { J.read = false; const d = foes(s, b).filter(up).sort((p, k) => far(p, b) - far(k, b))[0], k = d && far(d, b) < 6 ? Math.sign(b.x - d.x) || 1 : 0, high = d && (d.z - b.z) * f < -0.6; J.pts = [...J.pts.slice(0, 1), ...(high ? [{ x: b.x, z: b.z + f * 50 }] : k ? [{ x: clamp(b.x + k * 26, -SIDE + 1.6, SIDE - 1.6), z: b.z + f * 1.5 }] : [])]; J.sits = !high && !k; }   /* past it: keep going. Beside it: away from it. Nobody near: sit down */ const q = J.pts[b.leg]; if (!q && P.kind === 'pass' && !P.thrown && roaming(s, c)) return to(b, clamp(c.x + (b.x - c.x) * 0.5 + c.vx * 0.8, -SIDE + 2, SIDE - 2), Math.abs(b.z - s.los) > 24 ? b.z - f * 4 : b.z, 0.5, true); if (!q) { if (J.sits) { const d = foes(s, b).filter(up).sort((p, k) => far(p, b) - far(k, b))[0]; return d && far(d, b) < 3 ? { x: Math.sign(b.x - d.x || 1) * 0.5, z: -f * 0.35 } : { x: 0, z: 0 }; } const a = J.pts.at(-1), z = J.pts.length > 1 ? J.pts.at(-2) : b.go, dx = a.x - z.x, dz = a.z - z.z, d = hyp(dx, dz) || 1; if (Math.abs(b.x) > SIDE - 2 || Math.abs(b.z) > END - 2.5) return { x: -Math.sign(b.x) * 0.6, z: 0 }; return { x: dx / d, z: dz / d, run: true }; } if (hyp(q.x - b.x, q.z - b.z) < 0.9 || (b.z - q.z) * f > 0.4 && Math.abs(b.x - q.x) < 1.2 && b.leg === 0) b.leg++; return to(b, q.x, q.z, 0.05, true); }
  if (role === 'QB' && !P.gave) return { x: 0, z: 0 };
  if (role === 'HB' && P.kind === 'run' && !P.gave && !P.turned) { const q = who(s, R.off, 'QB'); if (pl.option) return to(b, q.x - s.dir * 5 * YD * Math.sign(pl.hole) * 0.8, q.z - f * 1.8, 0.3, true); if (pl.toss) return { x: -f * 0.95, z: 0.2 * f }; if (pl.fake && P.t < 0.3) return { x: f * 0.7, z: 0 }; return P.t < pl.mesh - 0.55 ? { x: 0, z: 0 } : to(b, q.x, q.z, 0.2, true); }
  if (role === 'HB' && P.kind === 'goal') return { x: 0, z: 0 };
  // Everybody else blocks: between the ball and whoever is about to get there.
  const lead = c ?? { x: s.x0, z: s.los - f * 4, vx: 0, vz: 0 }, run = P.kind === 'run' && !P.turned, hole = run && pl.hole !== undefined && !P.crossed ? { x: s.x0 - f * pl.hole * YD, z: s.los + f * 3 } : null, L = foes(s, b).filter((d) => up(d) && d.eng < 0 && d.free <= 0 && far(d, b) < (LINE.includes(role) && !P.free ? 7 : 16)); let best = null, top = 1e9; for (const d of L) { const w = far(d, b) + far(d, hole ?? lead) * 0.5 + (s.side[b.team].some((q) => q !== b && q.aimed === d.id && far(q, d) < far(b, d)) ? 6 : 0) - ((d.z - b.z) * fwd > 0 ? 2 : 0) + (P.kind === 'pass' && !P.free && d.job?.k !== 'rush' ? 9 : 0); if (w < top) { top = w; best = d; } }
  b.aimed = best ? best.id : -1; if (best) { const t = hole ?? lead, dx = t.x - best.x, dz = t.z - best.z, d = hyp(dx, dz) || 1, k = P.kind === 'pass' && !P.free ? Math.min(2.2, d * 0.5) : 0.8, x = best.x + (dx / d) * k, z = best.z + (dz / d) * k; if (P.kind === 'pass' && !P.free && LINE.includes(role) && (z - s.los) * f > 0.6) return to(b, x, s.los + f * 0.4, 0.3); return to(b, x, z, 0.1, P.free); }
  if (P.kind === 'pass' && !P.free) return to(b, b.go.x, s.los - f * 1.5, 0.5); return c ? to(b, c.x + (b.go.x > c.x ? 3 : -3), c.z + fwd * 6, 1, true) : { x: 0, z: fwd * 0.4 };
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
  if (!P.settled && s.t >= 0.55) {
    P.settled = true; credit(s); const was0 = { off: R.off, d: R.down, at: R.at, mode: R.mode }, say = settle(R, { ...P, fouls: P.fouls.map((f) => ({ ...f })) }), big = say.find((e) => e.score !== undefined), flag = say.find((e) => e.flag), main = big ?? say.find((e) => e.turn) ?? say.find((e) => e.first) ?? say.find((e) => !e.flag) ?? say[0], yes = (e) => e?.score !== undefined;
    say.forEach((e) => flagged(s, e)); report(s, say, was0, big, flag); if (main && main !== flag) { const text = P.tip && main.text === 'Incomplete' ? P.tip : P.sack && !main.turn && !yes(main) ? `Sacked! ${main.text}` : main.gain !== undefined && main.first ? `First down! ${Math.round(main.gain)} yards` : main.text; if (!end3(P)) shout(s, text, yes(main) ? hue(s, main.score) : main.turn ? hue(s, R.off) : '#fff3d1', yes(main) ? 3 : 2); } else if (flag) shout(s, flag.text, '#ffd21f', 2.4);
    if (flag) s.note = { text: flag.by === undefined ? flag.text : `Flag on ${sideName(s, flag.by)}: ${flag.text}`, until: s.time + 4 }; const f = flag && flag.taken && P.fouls.find((q) => q.type === flag.foul); if (f?.type === 'targeting') eject(s, s.birds[f.bird]);
    if (big && big.n === 6) { const b = holder(s); if (b) { b.stat.tds++; if (P.thrown && !P.turned && b.team === s.birds[P.passer].team && b.id !== P.passer) s.birds[P.passer].stat.ptd++; s.tell(b, 'boost', { tier: 2 }); s.mark('boom', b.x, 2.5, b.z, { color: b.color }); s.mark('ring', b.x, 2, b.z, { color: b.color }); cue(s, b, 'TOUCHDOWN!', { sub: b.name, pre: 2.8, post: 0.3, wait: 0.9, rate: 0.62 }); } } else if (main?.turn && P.pick) { const b = holder(s); if (b) cue(s, b, 'INTERCEPTED!', { sub: b.name, pre: 2.6, post: 0.2, wait: 0.7, rate: 0.62 }); } if (say.some((e) => e.stop || e.score !== undefined || e.turn || e.flag)) s.admin = true; s.half = say.find((e) => e.stop) ? { text: say.find((e) => e.stop).text, until: s.time + 3.5 } : null; s.stay = big ? 3.4 : flag || say.some((e) => e.stop) ? 2.9 : main?.turn ? 2.5 : 1.75;
  }
  if (P.settled && s.t > s.stay) begin(s);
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
/** Targeting: off you go. Somebody from the bench takes the place, and the player keeps the controls. */
function eject(s, b) { b.out3 = true; b.name = `${b.name.split(' ')[0].slice(0, 9)}'s sub`; b.skill = clamp(b.skill - 0.15, 0.05, 1); s.note = { text: 'Targeting: sent off for the rest of the game', until: s.time + 4.5 }; }
export { downWord, quarterWord };
