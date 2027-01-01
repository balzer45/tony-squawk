// The Beakiful Game: football the way the world plays it. Eleven a side (or seven), offside, fouls and cards, corners, throw-ins, penalties. The rules and the ball are here, the computers think in pitchMind.js, the buttons are read in pitchPads.js.
// The field lies along x: goals at -HL and +HL, touchlines at -HW and +HW. One camera from the side; right on the screen is -x, up on the screen is +z. s.half: 1 and 2, and the sides change ends in between.
import { cue } from './reel.js';
import { tape } from './tape.js';
import { clamp } from '../core/math.js';
import { hue, sideName } from './teams.js';
import { stepOf } from './pace.js';
import { readPad } from './flootPads.js';
import { hands, pilot, spare } from './pitchPads.js';
import { clears, containTo, crowdIn, legs, steerTo, think } from './pitchMind.js';
import { athlete, bodyGait } from './sportBuild.js';
import { SPORTS } from './sportKinds.js';
import { autoPick, choices, energyOf, legs as legsOf, load, playerLabel, prepare, recover, rotate, touch as touchOf } from './sportRotation.js';

/** How tall and long each job is, in inches, and how heavily it is built. The keeper is the biggest, the forwards the lightest and quickest off the mark. */
export const BUILDS = { GK: [75, 80, 1.12], DF: [73, 78, 1.08], MF: [72, 77, 0.99], FW: [71, 76, 0.95] };
/** The bird's physique for its job: a league slot, or the seat it plays. A player's own listed size wins. */
export function pitchBuild(b) {
  const role = BUILDS[b?.slot] ? b.slot : BUILDS[b?.job] ? b.job : 'MF', B = BUILDS[role], own = b?.size ?? {}, mine = b?.height ?? own.height;
  return athlete(b, role, mine ?? B[0], b?.span ?? own.span ?? B[1], b?.frame ?? own.frame ?? B[2], mine != null);
}
/** A stand-in is measured the first time it plays, and only then: its own frame shapes its strength, like everybody else's. */
const shape = (b, fresh) => { if (!fresh || !b?.S) return b; b.ath = pitchBuild(b); b.gait = bodyGait(b.ath); b.S.speed *= b.gait.top; b.S.accel *= b.gait.first; b.S.reach *= b.ath.reach; return b; };

const { hypot: hyp, abs, sign, min, max, sqrt, exp, sin, cos, atan2, PI } = Math;
export const BALL = 0.34, GW = 4.3, GH = 3.7, FALL = 15, ROLL = 0.42;
export const FIELDS = { 11: { HL: 54, HW: 34, box: 16.5, wide: 20, small: 5.5, spot: 11, ring: 9.15 }, 7: { HL: 38, HW: 25, box: 12.5, wide: 15.5, small: 4.4, spot: 9, ring: 7 } };
/** Where everybody stands: how far up the field (0 the last line, 1 the front), how wide (-1 to 1), and what they are called. The keeper is always first. */
export const SHAPES = {
  433: { name: '4-3-3', note: 'Wide and hungry', at: [[0, 0, 'GK'], [0, 0.32, 'DF'], [0, -0.32, 'DF'], [0.12, 0.84, 'DF'], [0.12, -0.84, 'DF'], [0.42, 0, 'MF'], [0.56, 0.4, 'MF'], [0.56, -0.4, 'MF'], [0.94, 0.78, 'FW'], [0.94, -0.78, 'FW'], [1, 0, 'FW']] },
  442: { name: '4-4-2', note: 'Two lines that never leave each other', at: [[0, 0, 'GK'], [0, 0.32, 'DF'], [0, -0.32, 'DF'], [0.1, 0.82, 'DF'], [0.1, -0.82, 'DF'], [0.5, 0.26, 'MF'], [0.5, -0.26, 'MF'], [0.62, 0.84, 'MF'], [0.92, 0.24, 'FW'], [0.62, -0.84, 'MF'], [1, -0.2, 'FW']] },
  352: { name: '3-5-2', note: 'Own the middle, leave the back door open', at: [[0, 0, 'GK'], [0, 0, 'DF'], [0.02, 0.5, 'DF'], [0.02, -0.5, 'DF'], [0.42, 0.9, 'DF'], [0.4, 0, 'MF'], [0.56, 0.36, 'MF'], [0.56, -0.36, 'MF'], [0.94, 0.24, 'FW'], [0.46, -0.9, 'MF'], [1, -0.24, 'FW']] },
  541: { name: '5-4-1', note: 'Everybody behind the ball, then run', at: [[0, 0, 'GK'], [0, 0, 'DF'], [0.02, 0.42, 'DF'], [0.02, -0.42, 'DF'], [0.12, 0.86, 'DF'], [0.12, -0.86, 'DF'], [0.5, 0.26, 'MF'], [0.5, -0.26, 'MF'], [0.66, 0.8, 'FW'], [0.66, -0.8, 'FW'], [1, 0, 'FW']] },
  7: { name: '2-3-1', note: '', at: [[0, 0, 'GK'], [0, 0.42, 'DF'], [0, -0.42, 'DF'], [0.5, 0, 'MF'], [0.62, 0.82, 'MF'], [0.62, -0.82, 'MF'], [1, 0, 'FW']] },
};
export const MOODS = [['Park the bus', -0.09], ['Careful', -0.045], ['Balanced', 0], ['Attack', 0.045], ['All forward', 0.09]];
const KEYS = ['#With the ball', 'spPass', 'spThru', 'spLob', 'spShot', 'spFine', 'spChip', 'spLobThru', 'spFirst', 'spTrick', 'spShield', 'spRun', 'spSprint', '#Without the ball', 'spContain', 'spTackle', 'spSlide', 'spSwitch', 'spFlick', 'spHelp', 'spRush', 'spSprint', '#Corners, free kicks, penalties', 'spSet', 'spDive', '#Any time', 'spMood'];

export const dir = (s, t) => (t ? 1 : -1) * (s.half % 2 ? 1 : -1), far = (a, b) => hyp(a.x - b.x, a.z - b.z), foes = (s, b) => s.side[1 - b.team], mates = (s, b) => s.side[b.team];
export const holder = (s) => (s.ball.by >= 0 ? s.birds[s.ball.by] : null), up = (b) => !b.out && b.stun <= 0 && !b.tk && !b.dive;
export const keeper = (s, t) => s.side[t].find((b) => b.seat === 0) ?? s.side[t][0];
/** Whose ball it is: the holder's team, or whoever kicked it last. */
export const having = (s) => (s.ball.by >= 0 ? s.birds[s.ball.by].team : s.ball.last >= 0 ? s.birds[s.ball.last].team : -1);
export const inBox = (s, x, z, t) => { const d = dir(s, t); return -d * x > s.F.HL - s.F.box && -d * x < s.F.HL + 0.5 && abs(z) < s.F.wide; };
const bell = (r) => r.next() + r.next() + r.next() - 1.5, unit = (x, z) => { const d = hyp(x, z); return d > 1e-6 ? [x / d, z / d] : [1, 0]; };
export const shout = (s, text, color = '#ffd21f', t = 1.8, sub = '') => { s.call = { text, color, sub, until: s.time + t }; };
/** Skills as this game reads them, around 1. A spent bird has a slightly looser touch. */
export const touch = (b) => b.S.reach ** 0.6 * (b.human >= 0 ? 1.05 : 0.84 + 0.26 * b.skill) * touchOf(b), finish = (b) => (b.S.grip * b.S.dash) ** 0.4 * (b.human >= 0 ? 1 : 0.78 + 0.34 * b.skill), steel = (b) => b.S.steady ** 0.7 * (b.human >= 0 ? 1.05 : 0.8 + 0.32 * b.skill) * legsOf(b);

export const soccer = {
  name: 'The Beakiful Game', tag: 'Eleven a side', versus: true, teams: true, full: true, least: 1, squad: 22, unit: 'goals', time: 7200, biome: 'garden', style: 'poster', camera: { y: 30, z: 40, fov: 40 },
  blurb: 'Football the way the whole world plays it. Pass, cross, shoot, tackle, and do not stand offside. The knees may point the other way, the rules do not.',
  pace: stepOf, tread: true, radius: 0.62, keys: KEYS, sprint: { secs: 6.5, more: 0.24 }, helps: ['speed', 'accel', 'dash', 'reach', 'steady', 'grip', 'tank'],
  variant: (x) => { const o = { size: 11, mins: 3, sides: 'mixed', shape: '433', level: 'pens', what: 'game', ...x?.pitch }; return { ...soccer, o, squad: o.size * 2, ...(o.size === 7 ? { tag: 'Seven a side' } : {}), ...(o.what === 'pens' ? { tag: 'Penalties', blurb: 'Five kicks each, then one at a time until somebody misses. Aim with the stick, hold to shoot, and dive with the stick when the others kick.' } : {}) }; },
  input: readPad, floor: () => 0, over: (s) => !!s.finished, worth: (s, b) => s.goals[b.team] + (s.pens ? s.pens.n[b.team] / 100 : 0),
  card: (s, b) => lineOf(b.stat), bot: (s, b) => steerTo(s, b), live: (s, b) => steerTo(s, b), effort: (s, b) => !!b.mind.fast && b.wind > 0.1,
  walls(s, b) { b.x = clamp(b.x, -s.F.HL - 5, s.F.HL + 5); b.z = clamp(b.z, -s.F.HW - 4, s.F.HW + 4); if (abs(b.x) > s.F.HL - 0.3 && abs(b.z) < GW + 2.6) { const on = abs(b.z) < GW + 0.5; if (abs(b.x) > s.F.HL + 0.4 && on) b.x = sign(b.x) * (s.F.HL + 0.4); } },
  press(s, a, b, nx, nz, gap) { const w = b.S.steady / (a.S.steady + b.S.steady), g = min(gap, 0.12); a.x -= nx * g * w; a.z -= nz * g * w; b.x += nx * g * (1 - w); b.z += nz * g * (1 - w); },
  final(s) { const w = winner(s), P = s.pens; return w < 0 ? 'A draw!' : P ? `${sideName(s, w)} win ${P.n[w]} to ${P.n[1 - w]} on penalties!` : `${sideName(s, w)} win ${s.goals[w]} to ${s.goals[1 - w]}!`; },
  eye(s) {
    const o = s.ball, F = s.F, Q = s.set, pen = Q?.k === 'pen' && (s.play === 'set' || s.shotAt > s.time - 2), k = F.HL / 54; if (pen) { const d = sign(Q.x) || 1; return { p: [Q.x - d * 15, 6.4, 3.4], l: [d * F.HL, 1.2, 0], fov: 38, rate: 5, cut: s.cut > 0 }; }
    const near = [1, 1.25, 0.8][s.zoom ?? 0], edge = Q?.k === 'corner' && s.play === 'set' ? 5 : 13 * k, x = clamp(o.x + clamp(o.vx * 0.3, -5, 5), -F.HL + edge, F.HL - edge), z = clamp(o.z, -F.HW, F.HW) * (edge === 5 ? 0.8 : 0.62); return { p: [x * 0.96, 27 * near, z - 39 * near], l: [x, 0, z + 2], fov: 42, rate: 3.2, cut: s.cut > 0 };
  },
  init(s) {
    const o = s.game.o ?? soccer.variant().o, lg = o.league; if (lg) s.clubs = lg.clubs; s.F = FIELDS[o.size]; s.goals = [0, 0]; s.half = 1; s.clock = 0; s.len = o.mins * 60; s.more = 0; s.side = [[], []];
    const folk = s.birds.filter((b) => b.human >= 0), rest = s.birds.filter((b) => b.human < 0); folk.forEach((b, i) => { b.team = b.corner ?? (o.sides === 'together' ? 0 : i % 2); s.side[b.team].push(b); }); for (const b of rest) { const t = lg && b.corner !== undefined ? b.corner : s.side[0].length <= s.side[1].length ? 0 : 1; b.team = t; s.side[t].push(b); }
    s.shape = [0, 1].map((t) => { const w = o.size === 7 ? '7' : lg?.shapes?.[t] ?? (folk.some((b) => b.team === t) || !folk.length ? o.shape : s.rng.pick(['433', '442', '352', '541'])); return SHAPES[w] ? w : '433'; });
    for (const t of [0, 1]) {
      const L = s.side[t], A = SHAPES[s.shape[t]].at, n = L.length; if (lg) L.sort((a, b) => a.slot - b.slot); else { const ours = L.filter((b) => b.human >= 0), them = L.filter((b) => b.human < 0), spots = Array.from({ length: n }, () => null), front = [n - 1, ...Array.from({ length: n - 2 }, (_, i) => n - 2 - i)]; ours.forEach((b, i) => { spots[front[i % front.length]] = b; }); for (let i = 0; i < n; i++) spots[i] ??= them.shift(); s.side[t] = spots.filter(Boolean); }
      s.side[t].forEach((b, i) => { b.seat = i; b.color = hue(s, t); b.job = (A[i] ?? A.at(-1))[2]; });
    }
    for (const b of s.birds) Object.assign(b, { owner: b.human, pilot: b.human, who: b.id, number: b.seat ? b.seat + 1 : 1, stat: { gl: 0, as: 0, sh: 0, on: 0, ps: 0, pa: 0, tk: 0, ic: 0, sv: 0, fl: 0, yc: 0, rc: 0 }, was: {}, chg: null, plan: null, tk: null, dive: null, kickT: 0, kickK: '', trick: 0, trickX: 0, trickZ: 0, trickT: 0, shield: false, contain: false, go: { x: 0, z: 0 }, run: null, call: 0, lost: 0, n: -1, dT: -1, dS: 1, dY: 0, lT: -1, lS: false, fallen: 0, joy: 0, spot: null });
    s.team = [0, 1].map(() => ({ sh: 0, on: 0, ps: 0, pa: 0, cor: 0, fl: 0, off: 0, have: 0, yc: 0, rc: 0, sv: 0 })); s.mood = [2, 2]; s.rush = [0, 0]; s.help = [0, 0]; s.offs = []; s.feed = []; s.zoom = 0; s.call = null; s.set = null; s.next = null; s.cut = 1; s.shotAt = -9; s.shooter = -1; s.kicks = 0; s.wall = []; s.pens = null; s.people = s.birds.map((b) => ({ S: b.S, look: b.look })); for (const b of s.birds) { b.ath = pitchBuild(b); b.gait = bodyGait(b.ath); b.S.speed *= b.gait.top; b.S.accel *= b.gait.first; b.S.reach *= b.ath.reach; }
    s.ball = { x: 0, y: BALL, z: 0, vx: 0, vy: 0, vz: 0, bend: 0, by: -1, hand: false, to: -1, tx: 0, tz: 0, last: -1, prev: -1, kt: -9, n: 0, shot: false, roll: 0, throwIn: false }; s.first = s.rng.int(0, 1); if (o.what === 'pens') shootout(s); else ready(s, { k: 'kickoff', team: s.first, x: 0, z: 0 });
    for (const b of s.birds) b.position = lg && s.side[b.team]?.length === 11 && Number.isInteger(b.slot) ? SPORTS.pitch.slots[b.slot] ?? b.job : b.job;   /* a league lists the place; the formation only says where to stand */
    prepare(s, 'pitch', lg?.bench ?? lg?.reserves);   // who is on each bench, after the sides and the places are known
  },
  own(s, b, inp, dt) {
    for (const k of ['kickT', 'trickT', 'lost', 'call', 'joy', 'trapT', 'bumpT']) if (b[k] > 0) b[k] -= dt; if (b.fallen > 0) { b.fallen -= dt; b.vx *= 0.92; b.vz *= 0.92; b.x += b.vx * dt; b.z += b.vz * dt; b.speed = 0; if (b.fallen <= 0) b.stun = max(b.stun, 0.2); return; }
    if (b.dive) return diving(s, b, dt); if (b.tk) return lunge(s, b, dt); const Q = s.play === 'set' ? s.set : null, has = s.ball.by === b.id;
    if (Q && Q.id === b.id) { const face = atan2(Q.ax, Q.az); b.x = Q.x - Q.ax * Q.back; b.z = Q.z - Q.az * Q.back; b.vx = b.vz = 0; s.move(b, 0, 0, STILL, dt, { dash: false, jump: false, face }); b.x = Q.x - Q.ax * Q.back; b.z = Q.z - Q.az * Q.back; return; }
    let { wx = 0, wz = 0 } = inp; if (b.human >= 0 && hyp(wx, wz) < 0.25 && s.play === 'live') [wx, wz] = containTo(s, b); const o = { dash: false, jump: false, max: gait(s, b, has), breath: 1, more: (s.game.sprint?.more ?? 0.24) * (b.gait?.sprint ?? 1) }; if (b.trickT > 0) { wx = b.trickX; wz = b.trickZ; o.max *= 1.12; o.push = 1.8; } if (has && s.ball.hand) o.max *= 0.55; if (s.play === 'dead' && !(b.joy > 0)) o.max *= 0.6; if (b.shield || b.contain) o.run = false; if (b.contain && !has) { const h = s.ball; o.face = atan2(h.x - b.x, h.z - b.z); }
    if (Q && Q.k === 'pen' && b === keeper(s, 1 - Q.team)) { o.face = atan2(Q.x - b.x, Q.z - b.z); b.x = dir(s, Q.team) * (s.F.HL - 0.25); wx = 0; wz = clamp(wz, -1, 1) * 0.35; if (abs(b.z) > 1.6) wz = -sign(b.z) * 0.4; }
    s.move(b, wx, wz, { run: inp.run, l3: inp.l3 }, dt, o); if (Q) apart(s, b, Q); if (has && s.ball.hand) hug(s, b);
  },
  step(s, dt) {
    s.t += dt; if (s.cut > 0) s.cut -= dt; const o = s.ball; for (const b of s.birds) if (b.human >= 0 && !b.out) hands(s, b, dt);
    for (const t of [0, 1]) { if (s.rush[t] > 0) s.rush[t] -= dt; if (s.help[t] > 0) s.help[t] -= dt; }
    for (const b of s.birds) { b.dT = b.dive ? b.dive.t : -1; b.dS = b.dive ? b.dive.side : 1; b.dY = b.dive ? b.dive.y : 0; b.lT = b.tk ? b.tk.t : -1; b.lS = b.tk?.k === 'slide'; } /* plain numbers for the picture, so a replay shows them too */
    think(s, dt); if (s.play === 'live') { roll(s, dt); if (s.pens && s.play === 'live' && s.t > 2.4) penDone(s, false); if (s.play === 'live') { meet(s, dt); robbing(s, dt); ref(s, dt); const h = having(s); if (h >= 0) s.team[h].have += dt; } }
    else if (s.play === 'set') waiting(s, dt); else dead(s, dt);
    if (!s.pens && (s.play === 'live' || (s.play === 'set' && s.set.k !== 'kickoff'))) s.clock += dt;
    const share = dt * 0.75 / Math.max(60, s.len * 2);   // a whole match costs three quarters of a tank, so the last third is where the bench matters
    for (const b of s.birds) if (!b.out) load(b, share * (b.sprint ? 1.9 : b.stun > 0 || b.fallen > 0 ? 0.2 : 0.9));
    for (const L of s.reserves ?? []) for (const row of L) recover(row, share * 1.25);   // the bench gets it back while it watches
    if (o.by >= 0 && !o.hand) o.to = -1; for (const b of s.birds) b.score = s.goals[b.team];
  },
  sheet(s) {
    const T = s.team, all = T[0].have + T[1].have || 1, row = (n, f) => ({ cells: [n, f(T[0], 0), f(T[1], 1)] }), warm = (s.reserves ?? []).flatMap((L, t) => L.map((q) => ({ ...q, team: t, owner: -1, played: !!q.stat }))), P = [...s.birds, ...(s.gone ?? []), ...warm].filter((b) => b.stat && (b.played || b.stat.gl || b.stat.as || b.stat.sh || b.stat.sv || b.stat.tk > 1 || b.stat.ps > 0 || b.owner >= 0)).sort((a, b) => markOf(b) - markOf(a) || (a.owner >= 0 ? -1 : 1)).slice(0, 14);
    return [{ title: 'The match', heads: ['', sideName(s, 0), sideName(s, 1)], rows: [row('Goals', (q, t) => `${s.goals[t]}${s.pens ? ` (${s.pens.n[t]})` : ''}`), row('Shots', (q) => q.sh), row('On target', (q) => q.on), row('Possession', (q) => `${Math.round((q.have / all) * 100)}%`), row('Passes that arrived', (q) => `${q.ps} of ${q.pa}`), row('Corners', (q) => q.cor), row('Fouls', (q) => q.fl), row('Offside', (q) => q.off), row('Cards', (q) => `${q.yc} yellow${q.rc ? `, ${q.rc} red` : ''}`)] },
      { title: 'Flamingos', heads: ['Flamingo', 'Mark', 'Goals', 'Assists', 'Shots', 'Passes', 'Tackles', 'Saves'], rows: P.map((b) => ({ me: b.owner >= 0, colors: [hue(s, b.team)], cells: [playerLabel(b, b.position, 26), markOf(b).toFixed(1), b.stat.gl, b.stat.as, b.stat.sh, `${b.stat.ps} of ${b.stat.pa}`, b.stat.tk + b.stat.ic, b.stat.sv] })) }];
  },
};
const STILL = { jump: false, dash: false };
export const winner = (s) => { const [a, b] = s.goals; if (a !== b) return a > b ? 0 : 1; const P = s.pens; return P && P.n[0] !== P.n[1] ? (P.n[0] > P.n[1] ? 0 : 1) : -1; };
/** A mark out of ten, the way the papers give them. */
export const markOf = (b) => { const q = b.stat; return clamp(6 + q.gl * 1.1 + q.as * 0.7 + q.on * 0.12 + (q.tk + q.ic) * 0.12 + q.sv * 0.3 + q.ps * 0.02 - (q.pa - q.ps) * 0.05 - q.fl * 0.15 - q.yc * 0.4 - q.rc * 1.5, 3, 10); };
const lineOf = (q) => [q.gl ? `${q.gl} goal${q.gl > 1 ? 's' : ''}` : '', q.as ? `${q.as} assist${q.as > 1 ? 's' : ''}` : '', q.sv ? `${q.sv} save${q.sv > 1 ? 's' : ''}` : '', q.sh && !q.gl ? `${q.sh} shot${q.sh > 1 ? 's' : ''}` : '', q.tk + q.ic ? `${q.tk + q.ic} ball${q.tk + q.ic > 1 ? 's' : ''} won` : ''].filter(Boolean).slice(0, 2).join(', ') || `${q.ps} pass${q.ps === 1 ? '' : 'es'}`;
const gait = (s, b, has) => { if (b.seat === 0 && s.ball.shot && s.ball.by < 0) return 0.34; const tired = 1 - 0.07 * clamp((s.clock + (s.half - 1) * s.len) / (s.len * 2), 0, 1) / b.S.tank; return (b.human >= 0 ? 1.0 : legs(b)) * legsOf(b) * tired * (has ? (b.shield ? 0.45 : b.zip > 0.5 ? 0.93 : 0.9) : b.contain ? 0.72 : b.chg && has ? 0.8 : 1); };
/** Nobody but the taker may stand near a ball that is waiting. */
function apart(s, b, Q) { const own = b.team === Q.team, r = Q.k === 'pen' ? s.F.ring : own ? 1.6 : Q.k === 'throw' ? 3 : s.F.ring; if (Q.k === 'pen' && b === keeper(s, 1 - Q.team)) return; const dx = b.x - Q.x, dz = b.z - Q.z, d = hyp(dx, dz); if (d < r) { const [x, z] = d > 0.01 ? [dx / d, dz / d] : [1, 0]; b.x = Q.x + x * r; b.z = Q.z + z * r; } const w = dir(s, b.team); if (Q.k === 'kickoff') { if (b.x * w > -0.5) b.x = -0.5 * w; } if (Q.k === 'goal' && !own && inBox(s, b.x, b.z, Q.team)) b.x = -dir(s, Q.team) * (s.F.HL - s.F.box - 0.3); if (Q.k === 'pen') { const e = dir(s, Q.team); if (b.x * e > s.F.HL - s.F.box - 0.4) b.x = e * (s.F.HL - s.F.box - 0.4); } }

// ---------- the ball
export function fly(o, dt) {
  const v = hyp(o.vx, o.vz), air = o.y > BALL + 0.02 || o.vy > 0.1; if (air) { o.vy -= FALL * dt; if (o.bend && v > 4) { const k = o.bend * dt; o.vx += (-o.vz / v) * k; o.vz += (o.vx / v) * k; } o.bend *= exp(-0.5 * dt); const f = exp(-0.04 * dt); o.vx *= f; o.vz *= f; } else { const f = max(0, 1 - (0.5 * dt) / max(v, 0.5)) * exp(-ROLL * dt); o.vx *= f; o.vz *= f; if (o.bend && v > 6) { const k = o.bend * 0.4 * dt; o.vx += (-o.vz / v) * k; o.vz += (o.vx / v) * k; } }
  o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < BALL) { o.y = BALL; if (o.vy < -1.8) { o.vy *= -0.56; o.vx *= 0.88; o.vz *= 0.88; } else o.vy = 0; }
}
const maps = new WeakMap();
/** Where a free ball will be over the next three seconds: [{ x, y, z, t }], worked out anew after every touch and every tenth of a second. */
export function path(s) { const o = s.ball, had = maps.get(s); if (had && had.n === o.n && s.time - had.at < 0.1) return had.L; const q = { x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz, bend: o.bend }, L = [{ x: q.x, y: q.y, z: q.z, t: 0 }]; for (let i = 1; i <= 60; i++) { fly(q, 0.05); L.push({ x: q.x, y: q.y, z: q.z, t: i * 0.05 }); } maps.set(s, { n: o.n, at: s.time, L }); return L; }
/** Where and when a bird can get to a free ball first. */
export function reachAt(s, b, high = 2.2) { const v = 9.6 * b.S.speed * legs(b) * legsOf(b);   /* a tired bird is a step late to a loose ball */ let best = null; for (const p of path(s)) { if (p.y > high || abs(p.x) > s.F.HL + 0.5 || abs(p.z) > s.F.HW + 0.5) continue; const d = max(0, hyp(p.x - b.x, p.z - b.z) - 0.8); if (d / v + 0.12 <= p.t) return { x: p.x, z: p.z, y: p.y, t: p.t }; best = p; } const e = best ?? path(s).at(-1); return { x: e.x, z: e.z, y: e.y, t: 0.12 + hyp(e.x - b.x, e.z - b.z) / v }; }
export function send(s, b, vx, vy, vz, more = {}) { const o = s.ball; if (o.last >= 0 && s.birds[o.last].team === b.team && o.last !== b.id) o.prev = o.last; else if (o.last !== b.id) o.prev = -1; if (hyp(vx, vz) > 3) s.mark('kick', o.x, o.y, o.z, { force: clamp(hyp(vx, vz) / 28, 0.15, 1) }); Object.assign(o, { vx, vy, vz, bend: 0, by: -1, hand: false, to: -1, last: b.id, kt: s.time, n: o.n + 1, shot: false, throwIn: false, ...more }); s.kicks++; b.chg = null; }
function hug(s, b) { const o = s.ball; o.x = b.x + sin(b.psi) * 0.7; o.z = b.z + cos(b.psi) * 0.7; o.y = 1.7; o.vx = b.vx; o.vz = b.vz; o.vy = 0; }
/** Somebody has the ball at the feet, or a keeper in the wings. */
export function take(s, b, hand = false) {
  const o = s.ball, was = o.last, mate = was >= 0 && s.birds[was].team === b.team; if (s.offs.includes(b.id)) return offside(s, b); if (!hand && (hyp(o.vx, o.vz) > 5 || o.y > 0.65)) b.trapT = 0.28; if (was !== b.id) { if (mate && o.pass) { s.birds[was].stat.ps++; s.team[b.team].ps++; o.prev = was; } else if (!mate) { o.prev = -1; if (was >= 0 && !hand && o.pass) b.stat.ic++; } } s.offs = []; Object.assign(o, { by: b.id, hand, last: b.id, to: -1, shot: false, pass: false, n: o.n + 1, bend: 0, vy: 0, y: BALL }); b.held.hold = 0; b.run = null; s.gainT = s.time;
  const h = b.human < 0 && spare(s, b.team, b); if (h && (b.seat || hand)) pilot(s, h, b); if (b.human >= 0) s.tell(b, 'tick'); b.plan = null;
}
/** The ball leads the feet: near at a walk, further ahead at a sprint, and swings wide in a sharp turn. */
function carry(s, h, dt) {
  const o = s.ball; if (o.hand) { hug(s, h); h.held.hold = (h.held.hold ?? 0) + dt; return; } if (h.stun > 0 || h.fallen > 0 || h.out) { o.by = -1; o.n++; return; } h.held.hold = (h.held.hold ?? 0) + dt; const v = h.speed; let fx = sin(h.psi), fz = cos(h.psi), d = 0.72 + v * 0.05 + (h.sprint ? 0.55 * abs(sin(h.stride * PI)) / touch(h) : 0);
  if (h.shield) { const q = near(s, h, foes(s, h)); if (q && q.d < 4) [fx, fz] = unit(h.x - q.o.x, h.z - q.o.z); d = 0.75; } const k = min(1, (h.sprint ? 9 : 15) * touch(h) * dt), x = o.x + (h.x + fx * d - o.x) * k, z = o.z + (h.z + fz * d - o.z) * k; o.vx = (x - o.x) / dt; o.vz = (z - o.z) / dt; o.x = x; o.z = z; o.y = BALL; if (far(o, h) > 2.7) { o.by = -1; o.n++; o.vx = h.vx * 1.1; o.vz = h.vz * 1.1; }
}
export const near = (s, b, L) => { let o = null, d = 1e9; for (const q of L) { if (q === b || q.out) continue; const e = far(q, b); if (e < d) { d = e; o = q; } } return o && { o, d }; };
function roll(s, dt) {
  const o = s.ball, h = holder(s), F = s.F; if (h) carry(s, h, dt); else { const x0 = o.x; fly(o, dt); posts(s, o, x0); } o.roll += hyp(o.vx, o.vz) * dt / BALL;
  if (o.hand) return; const e = sign(o.x); if (abs(o.x) > F.HL + BALL) { if (abs(o.z) < GW && o.y < GH) return scored(s, e); return outAt(s, e); } if (abs(o.z) > F.HW + BALL) { const t = 1 - lastTeam(s); whistle(s, { k: 'throw', team: t, x: clamp(o.x, -F.HL + 1, F.HL - 1), z: sign(o.z) * F.HW }, 0.7); }
}
const lastTeam = (s) => (s.ball.last >= 0 ? s.birds[s.ball.last].team : 0);
function posts(s, o, x0) {
  const F = s.F, e = sign(o.x); if (abs(o.x) < F.HL - 1.5 || abs(o.x) > F.HL + 0.6) return; for (const z of [-GW, GW]) { const dx = o.x - e * F.HL, dz = o.z - z, d = hyp(dx, dz); if (d < BALL + 0.13 && o.y < GH + 0.2) { const [nx, nz] = unit(dx, dz), v = o.vx * nx + o.vz * nz; if (v < 0) { o.vx -= 1.6 * v * nx; o.vz -= 1.6 * v * nz; o.x = e * F.HL + nx * (BALL + 0.14); o.z = z + nz * (BALL + 0.14); wood(s); } } }
  if (abs(o.z) < GW && abs(o.y - GH) < BALL + 0.12 && abs(o.x - e * F.HL) < BALL + 0.14 && (x0 - e * F.HL) * e < 0) { o.vx *= -0.55; o.vy = o.y > GH ? abs(o.vy) * 0.6 + 2 : -abs(o.vy) * 0.6 - 1; o.x = e * F.HL - e * (BALL + 0.15); wood(s); }
}
function wood(s) { const o = s.ball; o.n++; s.mark('spark', o.x, o.y, o.z); s.mark('oof', o.x, o.y, o.z); if (o.shot) { shout(s, 'Off the post!', '#ff9a3d'); tape(s, 'post', { who: o.last }); } }
/** Over the line beside the goal: a goal kick or a corner. */
function outAt(s, e) { const o = s.ball, F = s.F, att = dir(s, 0) === e ? 0 : 1, t = lastTeam(s), shot = o.shot && t === att; if (shot) { tape(s, 'miss', { who: o.last, high: o.y > GH }); if (!s.pens) shout(s, o.y > GH ? 'Over the top' : 'Wide', '#fff3d1', 1.4); } if (s.pens) return penDone(s, false); if (t === att) whistle(s, { k: 'goal', team: 1 - att, x: e * (F.HL - F.small), z: sign(o.z || 1) * 3 }, shot ? 1.7 : 1); else { s.team[att].cor++; whistle(s, { k: 'corner', team: att, x: e * (F.HL - 0.25), z: sign(o.z || 1) * (F.HW - 0.25) }, 1.4); tape(s, 'corner', { t: att }); } }

// ---------- who gets a free ball
function meet(s, dt) {
  const o = s.ball; if (o.by >= 0) return; const v = hyp(o.vx, o.vy, o.vz); let who = null, bd = 1e9;
  for (const b of s.birds) {
    if (b.out || b.fallen > 0) continue; if (b.id === o.last && s.time - o.kt < (o.shot ? 0.6 : 0.4)) continue; const k = b.seat === 0 && inBox(s, b.x, b.z, b.team); if (k && hold(s, b, v)) return; if (b.dive || b.stun > 0 || b.tk) continue; const d = far(b, o), r = 1.12 * b.S.reach ** 0.3 * (b.id === o.to ? 1.25 : o.last >= 0 && s.birds[o.last].team !== b.team && v > 9 ? 0.88 : 1); if (d > r || o.y > 3.9) continue; if (b.miss === o.n) continue; if (o.y > 2.3 && !leaps(s, b)) continue;
    const mine = o.last >= 0 && s.birds[o.last].team === b.team; if (!mine && v > 11 && b.id !== o.to && o.y < 2.4) { const p = clamp((o.shot ? 0.6 : 0.68) * (b.human >= 0 ? 0.95 : 0.6 + 0.45 * b.skill) - (v - 11) * 0.022, 0.12, 0.9); if (!s.rng.chance(p)) { b.miss = o.n; continue; } } if (mine && o.shot && v > 12) continue;
    const w = d - 0.35 * steel(b) * (o.y > 2.2 ? 1.6 : 1) - (b.id === o.to ? 0.3 : 0) - (b.plan ? 0.2 : 0) + s.rng.next() * 0.3; if (w < bd) { bd = w; who = b; }
  }
  if (!who) return; const b = who; if (o.y > 2.3) return head(s, b); if (s.offs.includes(b.id)) return offside(s, b); if (b.plan && b.plan.until > s.time) { const P = b.plan; b.plan = null; if (strike(s, b, P.k, P.p, P, true)) return; }
  if (o.shot && lastTeam(s) !== b.team && v > 13) { const e = -dir(s, b.team), z = o.z || 1; if (s.F.HL - abs(o.x) < 20 && s.rng.chance(0.55)) { const T = max(0.3, (s.F.HL - abs(o.x)) / 11), to = sign(z) * max(GW + 2.5, abs(z) + 3); send(s, b, (e * (s.F.HL + 1) - o.x) / T, 4, (to - z) / T); } else bounce(s, b, 0.35); s.mark('pow', o.x, o.y, o.z, { color: b.color }); tape(s, 'block', { who: b.id }); return; }
  const limit = 18 * touch(b) + (b.human >= 0 ? 4 : 3); if (v > limit && s.rng.chance(clamp((v - limit) * 0.09, 0, 0.85))) { b.miss = o.n + 1; return bounce(s, b, 0.28); } take(s, b);
}
/** Is this one worth a header? In front of either goal, and when somebody else wants it too. Otherwise the ball may come down first. */
function leaps(s, b) { const g = s.F.HL - abs(b.x), box = g < 18 && abs(b.z) < s.F.wide; if (b.plan?.until > s.time || (box && b.human < 0)) return true; if (b.human >= 0) return false; const f = near(s, b, foes(s, b)); return !!f && f.d < 1.8 && s.ball.vy < 0 && s.kicks !== b.mind.hd && s.rng.chance(0.1); }
function bounce(s, b, k) { const o = s.ball, [nx, nz] = unit(o.x - b.x, o.z - b.z), a = s.rng.range(-0.7, 0.7), v = hyp(o.vx, o.vz) * k; b.bumpT = 0.3; send(s, b, (nx * cos(a) - nz * sin(a)) * v, 1.5 + v * 0.2, (nz * cos(a) + nx * sin(a)) * v); s.tell(b, 'bump', { force: 0.3 }); }
/** In the air: at goal, to somebody, or away. */
function head(s, b) {
  const o = s.ball, F = s.F, d = dir(s, b.team), gx = d * F.HL, g = hyp(gx - b.x, b.z), P = b.plan?.until > s.time ? b.plan : null; if (s.offs.includes(b.id)) return offside(s, b); b.plan = null; b.vy = 6.5; b.grounded = false; b.kickT = 0.4; b.kickK = 'head'; s.tell(b, 'thwack', { force: 0.5 });
  const own = -b.x * d > F.HL - 26, shoot = P ? P.k === 'shot' : b.human < 0 && g < 15; if (shoot && g < 24) { const wob = 1.5 / finish(b), z = clamp((P?.az ? sign(P.az) : -sign(keeper(s, 1 - b.team).z || s.rng.next() - 0.5)) * GW * 0.68, -GW, GW) + bell(s.rng) * wob, h = clamp(0.8 + s.rng.next() * 2.2 + bell(s.rng) * 0.7, 0.3, 5), T = max(0.15, g / 17); shotBy(s, b, 'head'); send(s, b, (gx - o.x) / T, (h - o.y + 0.5 * FALL * T * T) / T, (z - o.z) / T, { shot: true, headed: true }); aimed(s, b); return; }
  if (own && !P) { const a = s.rng.range(-0.8, 0.8); send(s, b, d * cos(a) * 14, 7, sin(a) * 14 + sign(b.z) * 3); return; } if (P || b.human < 0) { const T = passTo(s, b, P?.ax ?? 0, P?.az ?? 0, 0.1); if (T && far(T, b) < 20) { const t = clamp(far(T, o) / 12, 0.3, 1.4); send(s, b, (T.x - o.x) / t, (0.6 - o.y + 0.5 * FALL * t * t) / t, (T.z - o.z) / t, { to: T.id, tx: T.x, tz: T.z, pass: true }); credit(s, b); s.offs = strays(s, b); return; } } send(s, b, b.vx * 0.8 + sin(b.psi) * 2, 0, b.vz * 0.8 + cos(b.psi) * 2); o.kt = s.time - 0.2;
}

// ---------- kicks
const credit = (s, b) => { b.stat.pa++; s.team[b.team].pa++; };
const shotBy = (s, b, how) => { s.shooter = b.id; b.stat.sh++; s.team[b.team].sh++; s.shotAt = s.time; tape(s, 'shot', { who: b.id, how }); };
/** After a shot has left: is it going in, if nobody gets in the way? */
function aimed(s, b) { const e = dir(s, b.team) * s.F.HL, L = path(s), i = L.findIndex((p) => abs(p.x) >= abs(e) && sign(p.x) === sign(e)); if (i < 1) { s.ball.goalward = null; return; } const p = L[i], on = abs(p.z) < GW && p.y < GH; s.ball.goalward = { z: p.z, y: p.y, t: s.time + p.t, on }; if (on) { b.stat.on++; s.team[b.team].on++; } }
/** The mate a pass is meant for: near the way the stick points, and about as far as the button was held. */
export function passTo(s, b, ax, az, p = 0.3, more = {}) {
  let [x, z] = hyp(ax, az) > 0.25 ? unit(ax, az) : [sin(b.psi), cos(b.psi)]; const want = 9 + p * 34, off = more.any ? [] : strays(s, b), blind = hyp(ax, az) <= 0.25; let best = null, bv = -1e9; for (const q of mates(s, b)) { if (q === b || q.out || q.fallen > 0) continue; const dx = q.x + q.vx * 0.3 - b.x, dz = q.z + q.vz * 0.3 - b.z, d = hyp(dx, dz); if (d < 2.5 || d > 62) continue; const c = (dx * x + dz * z) / d; if (c < (blind ? 0.1 : 0.55)) continue; const v = c * (blind ? 2 : 4.2) - abs(d - want) / (p < 0.2 ? 26 : 17) - (off.includes(q.id) ? 1.2 : 0) - blocked(s, b, q) * 0.5 - (q.seat === 0 ? 0.8 : 0) + (q.call > 0 ? 0.4 : 0); if (v > bv) { bv = v; best = q; } } return best;
}
/** How many opponents stand in the way of a flat ball from a to c. */
export function blocked(s, a, c, r = 1.7) { const dx = c.x - a.x, dz = c.z - a.z, L = hyp(dx, dz) || 1; let n = 0; for (const f of s.side[1 - a.team]) { if (f.out) continue; const u = ((f.x - a.x) * dx + (f.z - a.z) * dz) / (L * L); if (u < 0.06 || u > 0.97) continue; const d = hyp(a.x + dx * u - f.x, a.z + dz * u - f.z); if (d < r + u * L * 0.045) n++; } return n; }
/** The offside line for a team that attacks, counted along its way: the second last opponent, the ball, or the halfway line, whichever is furthest. */
export function lineFor(s, t) { const d = dir(s, t), L = s.side[1 - t].filter((q) => !q.out).map((q) => q.x * d).sort((a, b) => b - a); return max(L[1] ?? 0, s.ball.x * d, 0); }
const strays = (s, b) => { if (s.set && s.play === 'set' && ['throw', 'corner', 'goal'].includes(s.set.k)) return []; const d = dir(s, b.team), line = lineFor(s, b.team) + 0.35; return mates(s, b).filter((q) => q !== b && !q.out && q.x * d > line).map((q) => q.id); };
/** Every kick with the feet. k: pass, thru, lob, lobthru, shot, fine, chip, clear. p: how long the button was held, 0 to 1. A: { ax, az, mate, zone } the way it goes. Returns false when there is nothing to kick. */
export function strike(s, b, k, p, A = {}, first = false) {
  s.want = null;   /* once the ball moves, a half made change is forgotten */
  const o = s.ball, d = dir(s, b.team), F = s.F, r = s.rng, foe = near(s, b, foes(s, b)), tight = foe && foe.d < 1.9 ? 1.45 : 1, hurry = (first ? 1.35 : 1) * tight * (b.sprint ? 1.2 : 1), [fx, fz] = hyp(A.ax ?? 0, A.az ?? 0) > 0.25 ? unit(A.ax, A.az) : [sin(b.psi), cos(b.psi)]; const Q = s.play === 'set' ? s.set : null; const wob = (hurry * (Q ? 0.8 : 1)) / touch(b); b.kickT = 0.34; b.kickK = Q?.k === 'throw' ? 'throw' : 'foot'; b.shield = false;
  if (o.hand) { o.x = b.x + fx * 0.9; o.z = b.z + fz * 0.9; o.y = Q?.k === 'throw' ? 3 : k === 'pass' ? 1.6 : 0.6; } else if (o.y < 0.6) o.y = max(o.y, BALL); const from = { x: o.x, z: o.z };
  const go = (x, z, T, end, more) => { send(s, b, (x - o.x) / T, (end - o.y + 0.5 * FALL * T * T) / T, (z - o.z) / T, more); };
  if (k === 'pass' || k === 'thru' || k === 'lobthru') {
    const M = A.mate ?? passTo(s, b, A.ax ?? 0, A.az ?? 0, k === 'pass' ? p : p * 0.8, {}), off = strays(s, b), more = M ? { to: M.id, pass: true } : { pass: true }; let x, z; if (!M) { const L = 10 + p * 30; x = from.x + fx * L; z = from.z + fz * L; } else { const D = far(M, from), T = clamp(D / 17, 0.25, 2); x = M.x + M.vx * T * 0.75; z = M.z + M.vz * T * 0.75; if (k !== 'pass') { const L = 6 + p * 12, [mx, mz] = unit(d * 1.6 + M.vx * 0.12 + fx * 0.6, M.vz * 0.12 + fz * 0.6 - M.z * 0.012); x += mx * L; z += mz * L; M.run = { x, z, until: s.time + 3, on: true }; } }
    x = clamp(x, -F.HL + 1, F.HL - 1); z = clamp(z, -F.HW + 0.8, F.HW - 0.8); const D = hyp(x - from.x, z - from.z), err = (0.35 + D * 0.03) * wob * (b.human >= 0 ? 0.75 : 1); x += bell(r) * err; z += bell(r) * err; Object.assign(more, { tx: x, tz: z });
    if (k === 'lobthru' || (Q?.k === 'throw')) go(x, z, Q?.k === 'throw' ? clamp(D / 13, 0.35, 1.3) : 0.75 + D * 0.028, Q?.k === 'throw' ? 0.8 : BALL, more); else { const ve = (k === 'pass' ? 7.5 : 4.2) + p * 4, v = min(33, ve + ROLL * D + 1.2), [ux, uz] = unit(x - o.x, z - o.z); send(s, b, ux * v, o.hand ? 2.2 : D > 18 ? 0.9 : 0, uz * v, more); }
    credit(s, b); s.offs = off; if (M) handOver(s, b, M); s.tell(b, 'thwack', { force: 0.25 + p * 0.3 }); return true;
  }
  if (k === 'lob' || k === 'clear') {
    const deep = b.x * d > F.HL - 30, wide = abs(o.z) > F.wide * 0.8, cross = k === 'lob' && !o.hand && (Q?.k === 'corner' || (deep && wide)), off = strays(s, b); let M = A.mate ?? null, x, z, T, end = BALL; if (cross) { const zone = mates(s, b).filter((q) => q !== b && !q.out && q.seat && inBox(s, q.x, q.z, 1 - b.team) && !off.includes(q.id)), side = -sign(o.z), aim = side * lerp1(-3.5, 6.5, p); M ??= zone.sort((q, e) => abs(q.z - aim) + abs(F.HL - 8 - abs(q.x)) * 0.35 - abs(e.z - aim) - abs(F.HL - 8 - abs(e.x)) * 0.35)[0] ?? null; const D = hyp(d * (F.HL - 8) - o.x, o.z); T = clamp(0.7 + D * 0.026, 0.8, 1.8); if (M) { x = clamp(M.x + M.vx * T * 0.5 + d * 1.5, -F.HL + 4.5, F.HL - 4.5); z = M.z + M.vz * T * 0.5; } else { x = d * (F.HL - 8); z = aim; } end = 2.7; }
    else { M ??= k === 'lob' ? passTo(s, b, A.ax ?? 0, A.az ?? 0, 0.25 + p * 0.9) : null; if (M) { const D = far(M, from); T = 0.75 + D * 0.027; x = M.x + M.vx * T * 0.6; z = M.z + M.vz * T * 0.6; } else { const L = k === 'clear' ? 34 + r.next() * 12 : 14 + p * 34; x = o.x + fx * L; z = o.z + fz * L; T = 0.8 + L * 0.03; } }
    if (k === 'lob') { x = clamp(x, -F.HL + 1.5, F.HL - 1.5); z = clamp(z, -F.HW + 1.5, F.HW - 1.5); } const err = (0.7 + hyp(x - o.x, z - o.z) * 0.045) * wob * (b.human >= 0 ? 0.8 : 1); x += bell(r) * err; z += bell(r) * err; go(x, z, T, end, { to: M?.id ?? -1, tx: x, tz: z, pass: k === 'lob', cross }); if (k === 'lob') credit(s, b); s.offs = off; if (M) handOver(s, b, M); if (cross) tape(s, 'cross', { who: b.id }); s.tell(b, 'thwack', { force: 0.6 }); return true;
  }
  // At goal. The stick says which corner, the button how hard and how high. Too long, and it goes to the birds in the upper tier.
  const gx = d * F.HL, g = hyp(gx - o.x, o.z), K = keeper(s, 1 - b.team), fine = k === 'fine', chip = k === 'chip', az = A.az ?? 0, open = K ? (K.z > o.z * 0.2 ? -1 : 1) : 1, aim = abs(az) > 0.2 ? clamp(az * 1.15, -1, 1) : open * 0.55, F1 = finish(b), off = atan2(sin(atan2(d, 0) - b.psi), cos(atan2(d, 0) - b.psi)), twist = first ? 1 : 1 + 0.35 * max(0, abs(off) - 0.6);
  const err = (0.34 + g * 0.056) * (b.human >= 0 ? 1.1 : 2.2) * hurry * twist * (fine ? 0.72 : 1) * (Q ? 0.62 : 1) / F1; let z = aim * GW * 0.84 + bell(r) * err, over = max(0, p - 0.84), h = 0.35 + p * 2.3 + (fine ? 0.5 : 0) + over * (12 + g * 0.35) + bell(r) * err * 0.45, v = (20 + 13 * p) * b.S.dash ** 0.45 * (fine ? 0.8 : 1), T = g / v; if (chip) { T = clamp(0.8 + g * 0.032, 0.9, 1.7); h = 1.9 + over * 14 + bell(r) * err * 0.4; } h = max(0.15, h);
  shotBy(s, b, fine ? 'fine' : chip ? 'chip' : ''); const bend = fine ? (z > o.z * (1 - T) ? 1 : -1) * d * 7 : 0; /* a curling ball starts out wide and comes back */ const [ux, uz] = unit(gx - o.x, z - o.z), curl = bend * T * T * 0.42; send(s, b, (gx - o.x) / T + (uz * curl) / T, (h - o.y + 0.5 * FALL * T * T) / T, (z - o.z) / T - (ux * curl) / T, { shot: true, bend, headed: false }); aimed(s, b); s.offs = strays(s, b); s.tell(b, 'thwack', { force: 0.6 + 0.4 * p }); if (p > 0.6) s.mark('spark', o.x, o.y, o.z); return true;
}
const lerp1 = (a, b, t) => a + (b - a) * t;
/** The hands go with the ball, unless the player keeps to one bird. */
function handOver(s, b, M) { if (b.human >= 0 && !b.solo && M.human < 0 && M.seat) pilot(s, b, M); else if (b.human < 0 && M.human < 0) { const h = spare(s, b.team, M); if (h && M.seat) pilot(s, h, M); } }

// ---------- winning it back
/** Opponents at arm's length nibble at the ball all the time. Turning your back, tricks and good feet help. */
function robbing(s, dt) {
  const o = s.ball, h = holder(s); if (!h || o.hand) return; for (const f of foes(s, h)) {
    if (!up(f) || f.lost > 0) continue; const d = far(f, o), k = f.seat === 0 && inBox(s, f.x, f.z, f.team); if (d > (k ? 1.7 : 1.05)) continue; const behind = (f.x - h.x) * sin(h.psi) + (f.z - h.z) * cos(h.psi) < 0; const p = (k ? 4 : 0.8) * (steel(f) / touch(h)) ** 1.6 * (h.shield ? 0.25 : 1) * (h.trickT > 0 ? 0.12 : 1) * (h.sprint ? 1.35 : 1) * (behind ? 0.45 : 1) * (f.contain ? 1.25 : 1); if (!s.rng.chance(p * dt)) continue;
    f.stat.tk++; h.lost = 0.7; h.bumpT = 0.32; s.tell(f, 'thwack', { force: 0.3 }); s.mark('yum', o.x, 0.6, o.z, { color: f.color }); if (k) { take(s, f, true); return; } if (s.rng.chance(0.4)) { const [x, z] = unit(o.x - h.x + s.rng.range(-1, 1), o.z - h.z + s.rng.range(-1, 1)); send(s, f, x * 6, 1, z * 6); o.kt = s.time - 0.3; } else { o.prev = -1; take(s, f); } return;
  }
}
/** A foot in, or a slide. Whoever meets the ball first is clean; whoever meets the bird first is not. */
export function tackle(s, b, slide) { if (!up(b) || s.ball.by === b.id || s.play !== 'live') return false; const o = s.ball, lead = slide ? 0.28 : 0.12, h = holder(s), tx = o.x + (h ? h.vx : o.vx) * lead, tz = o.z + (h ? h.vz : o.vz) * lead; let [x, z] = [sin(b.psi), cos(b.psi)]; const [ux, uz] = unit(tx - b.x, tz - b.z), d = hyp(tx - b.x, tz - b.z); if (d < (slide ? 8 : 4) && x * ux + z * uz > -0.2) { x = ux; z = uz; } b.tk = { k: slide ? 'slide' : 'stand', t: 0, x, z, hit: false }; b.psi = atan2(x, z); if (slide) s.mark('tackle', b.x, 0.3, b.z); s.tell(b, 'dash'); return true; }
function lunge(s, b, dt) {
  const T = b.tk, slide = T.k === 'slide', long = slide ? 0.62 : 0.3, o = s.ball; T.t += dt; const v = T.t < long ? (slide ? 14.5 * (1 - 0.6 * (T.t / long)) : 8.5) : 0; b.vx = T.x * v; b.vz = T.z * v; b.x += b.vx * dt; b.z += b.vz * dt; b.speed = v; soccer.walls(s, b); if (T.t > long) { b.tk = null; b.stun = T.hit ? 0.18 : slide ? 0.75 : 0.42; return; } if (T.hit || s.play !== 'live') return;
  const reach = slide ? 1.5 : 1.0, px = b.x + T.x * reach, pz = b.z + T.z * reach, h = holder(s), dBall = min(hyp(px - o.x, pz - o.z), hyp(b.x + T.x * 0.5 - o.x, b.z + T.z * 0.5 - o.z)); if (o.hand) return; const low = o.y < 1.2;
  if (h && h.team !== b.team) {
    const back = (h.x - b.x) * sin(h.psi) + (h.z - b.z) * cos(h.psi) > 0.35, dBody = hyp(b.x + T.x * 0.7 - h.x, b.z + T.z * 0.7 - h.z); if (dBall < 0.95) { T.hit = true; const p = clamp((slide ? 0.82 : 0.72) * (steel(b) / touch(h)) ** 0.8 * (h.trickT > 0 ? 0.25 : 1) * (h.shield ? 0.6 : 1) * (back ? 0.65 : 1), 0.1, 0.95); if (s.rng.chance(p)) { b.stat.tk++; h.lost = 0.9; h.stun = max(h.stun, slide ? 0.45 : 0.3); tape(s, 'tackle', { who: b.id, slide }); s.mark('pow', o.x, 0.7, o.z, { color: b.color }); s.tell(b, 'bump', { force: 0.6 }); if (slide || s.rng.chance(0.3)) { send(s, b, T.x * 9 + s.rng.range(-3, 3), 1.5, T.z * 9 + s.rng.range(-3, 3)); } else { b.tk = null; take(s, b); } return; } if (s.rng.chance(back ? 0.7 : slide ? 0.5 : 0.2)) foul(s, b, h, slide, back); return; }
    if (dBody < 0.95) { T.hit = true; if (s.rng.chance(clamp((slide ? 0.8 : 0.3) + (back ? 0.25 : 0), 0, 0.95))) foul(s, b, h, slide, back); return; }
  } else if (!h && low && dBall < (o.pass ? 0.6 : 0.95) && b.miss !== o.n) { T.hit = true; const mine = lastTeam(s) === b.team; if (!mine) b.stat.ic++; send(s, b, T.x * (slide ? 10 : 6), 1, T.z * (slide ? 10 : 6)); if (!slide) o.kt = s.time - 0.3; }
}
function foul(s, b, v, slide, back) {
  b.stat.fl++; s.team[b.team].fl++; v.fallen = slide ? 1.1 : 0.7; v.stun = 0.2; s.mark('pow', v.x, 1.2, v.z, { color: '#ffd21f' }); s.tell(v, 'hurt'); const pen = inBox(s, v.x, v.z, b.team), bad = s.rng.next(), last = back && !s.side[b.team].some((q) => q !== b && !q.out && q.seat && q.x * dir(s, b.team) < v.x * dir(s, b.team) - 0.5), red = slide && back && bad < 0.05, yellow = red || last || (slide ? bad < (back ? 0.6 : 0.28) : back && bad < 0.2); tape(s, 'foul', { who: b.id, on: v.id, pen });
  let text = pen ? 'Penalty!' : 'Free kick', color = pen ? '#ff4f5f' : '#ffd21f', sub = `Foul by ${b.name}`; if (yellow) { const out = red || b.stat.yc > 0; if (out && b.solo) { text = pen ? text : 'Last warning'; sub = `${b.name} gets one more chance`; } else if (out) { b.stat.rc++; s.team[b.team].rc++; text = 'Red card!'; color = '#ff4f5f'; sub = `${b.name} has to go`; s.sent = { id: b.id, t: s.time }; tape(s, 'red', { who: b.id }); } else { b.stat.yc++; s.team[b.team].yc++; text = pen ? text : 'Yellow card'; sub = `${b.name} is in the book`; tape(s, 'yellow', { who: b.id }); } s.card = { id: b.id, red: b.stat.rc > 0, until: s.time + 2.4 }; }
  shout(s, text, color, 2.2, sub); const e = dir(s, v.team); whistle(s, pen ? { k: 'pen', team: v.team, x: e * (s.F.HL - s.F.spot), z: 0 } : { k: 'free', team: v.team, x: clamp(v.x, -s.F.HL + 2, s.F.HL - 2), z: clamp(v.z, -s.F.HW + 1, s.F.HW - 1) }, yellow || pen ? 2.6 : 1.5);
}
function gone(s) { const b = s.birds[s.sent.id]; s.sent = null; if (b.human >= 0) { const m = s.side[b.team].filter((q) => q !== b && q.human < 0 && q.seat && !q.out).sort((p, q) => far(p, b) - far(q, b))[0]; if (m) pilot(s, b, m); } if (b.owner >= 0) { const m = s.birds.find((q) => q.human === b.owner); if (m && m !== b) { m.owner = b.owner; b.owner = -1; } } b.out = true; b.outAt = s.time; if (b.seat === 0) { const m = s.side[b.team].filter((q) => !q.out && q !== b && q.human < 0 && !q.solo).sort((p, q) => energyOf(q) - energyOf(p))[0] ?? s.side[b.team].filter((q) => !q.out && q !== b && q.human < 0)[0]; if (m) { m.seat = 0; m.job = 'GK'; m.position = 'GK'; b.seat = 99; } } }
function offside(s, b) { s.offs = []; s.team[b.team].off++; shout(s, 'Offside', '#7fdcff', 1.6, b.name); tape(s, 'offside', { who: b.id }); s.mark('ring', b.x, 1.5, b.z, { color: '#7fdcff' }); whistle(s, { k: 'free', team: 1 - b.team, x: clamp(b.x, -s.F.HL + 4, s.F.HL - 4), z: b.z }, 1.3); }

// ---------- keepers
/** Can the keeper get a wing to it? The ball meets a body, or a stretched-out bird. */
function hold(s, k, v) {
  const o = s.ball; if (k.fallen > 0 || (k.stun > 0 && !k.dive)) return false; const D = k.dive, bx = o.x - k.x, y = D ? D.y : 1.5, r = D ? 0.55 : 0.5; let d; if (D) { const a = clamp((o.z - k.z) * D.side, 0, min(1.45, 0.35 + D.t * 3)); d = hyp(bx, o.z - (k.z + D.side * a), max(0, abs(o.y - lerp1(1.4, y, a / 1.45)) - 0.45)); } else d = hyp(bx, max(0, abs(o.z - k.z) - 0.45), max(0, o.y - 3.3)); const mine = o.last >= 0 && s.birds[o.last].team === k.team; if (d > r || (mine && s.time - o.kt < 0.4 && o.last === k.id)) return false; if (mine && !o.headed && !D) { if (o.y < 1.4 && v < 24) { take(s, k); return true; } return false; }
  const need = clamp((v - 17) * 0.055 + (D ? 0.12 : 0) + (D ? clamp(abs(o.z - k.z) - 0.8, 0, 1.4) * 0.2 : 0), 0, 0.9), was = o.shot, by = o.last; if (D) D.done = true;
  if (was && s.rng.chance(clamp((0.06 + (v - 20) * 0.018 + (D ? 0.1 * clamp(abs(o.z - k.z), 0, 1.6) : 0)) / finish(k), 0, 0.4)) && (D || v > 27)) { o.vx *= 0.75; o.vz *= 0.8; o.vy += 1; o.n++; k.miss = o.n; tape(s, 'through', { who: k.id }); return false; } if (was) { k.stat.sv++; s.team[k.team].sv++; } if (s.rng.chance(need)) { const e = -dir(s, k.team), side = sign(o.z - k.z || s.rng.next() - 0.5), round = s.rng.chance(was ? 0.6 : 0.2), vz = s.rng.range(9, 13); if (round) { const wait = max(0, GW + 0.9 - side * o.z) / vz + 0.05; o.x = e * min(e * o.x, s.F.HL - 0.7); send(s, k, (e * (s.F.HL + 0.5) - o.x) / (wait + 0.18), s.rng.range(1.5, 4), side * vz); } else send(s, k, -e * s.rng.range(1, 7), s.rng.range(2, 6), side * s.rng.range(6, 12)); s.mark('spark', o.x, o.y, o.z); s.tell(k, 'thwack', { force: 0.7 }); if (was) { shout(s, 'Saved!', '#7ff5c0', 1.3, k.name); tape(s, 'save', { who: k.id, by }); if (s.pens) { penDone(s, false); } else if (D) cue(s, k, 'WHAT A SAVE!', { sub: k.name, pre: 1.3, post: 0.4, wait: 0.7, color: k.color }); } return true; }
  if (was) { shout(s, 'Saved!', '#7ff5c0', 1.3, k.name); tape(s, 'save', { who: k.id, by, held: true }); } s.tell(k, 'catch', {}); take(s, k, true); if (s.pens) penDone(s, false); return true;
}
/** Off the feet, towards a corner. */
export function dive(s, k, z, y) { if (k.dive) return; const side = sign(z - k.z) || 1; k.dive = { t: 0, side, y: clamp(y, 0.5, 3.5), z1: z - side * 1.5, v: (3 + 2.2 * (k.human >= 0 ? 0.7 : k.skill)) * k.S.jump ** 0.5 * k.S.reach ** 0.3, done: false }; s.tell(k, 'dash'); }
function diving(s, k, dt) { const D = k.dive; D.t += dt; const to = D.z1 - k.z; if (to * D.side > 0 && D.t < 0.75) k.z += D.side * min(abs(to), D.v * dt); k.vx = k.vz = 0; k.speed = 0; k.y = D.t < 0.7 ? max(0, sin(min(1, D.t / 0.7) * PI) * (D.y > 1.6 ? 0.9 : 0.25)) : 0; k.grounded = true; if (D.t > (s.ball.by === k.id ? 0.8 : 1.15)) { k.dive = null; k.y = 0; k.stun = 0.15; } if (s.ball.by === k.id) hug(s, k); }

// ---------- goals, whistles, set pieces
function scored(s, e) {
  const o = s.ball, t = dir(s, 0) === e ? 0 : 1, hit = o.last >= 0 ? s.birds[o.last] : null, b = hit && hit.team !== t && s.shooter >= 0 && s.birds[s.shooter].team === t && s.time - s.shotAt < 2.5 ? s.birds[s.shooter] : hit, own = b && b.team !== t, by = b;  s.net = { x: o.x, y: o.y, z: o.z, t: s.time, e }; if (s.pens) { o.vx *= 0.2; o.vz *= 0.2; return penDone(s, true); } s.goals[t]++; const min0 = minute(s); if (b && !own) { b.stat.gl++; if (!o.shot) { b.stat.sh++; b.stat.on++; s.team[t].sh++; s.team[t].on++; } if (o.prev >= 0 && s.birds[o.prev].team === t && o.prev !== b.id) s.birds[o.prev].stat.as++; } const help = b && !own && o.prev >= 0 && s.birds[o.prev].team === t ? s.birds[o.prev].name : '';
  s.feed.push({ t, min: min0, who: b?.name ?? '', own: !!own }); for (const q of s.side[t]) q.joy = 3.2; shout(s, own ? 'Own goal!' : 'GOAL!', hue(s, t), 3, `${b?.name ?? ''} ${min0}'${help ? `, from ${help}` : ''}`); tape(s, 'goal', { who: b?.id ?? -1, t, own: !!own, help, min: min0 }); s.mark('boom', o.x, 2, o.z, { color: hue(s, t) }); s.mark('roar', 0, 2, 0); if (b) { s.tell(b, 'ring', {}); cue(s, by, own ? 'OWN GOAL!' : 'GOAL!', { sub: `${b.name}, ${s.goals[0]} : ${s.goals[1]}`, pre: 2, post: 0.6, wait: 0.9, color: hue(s, t) }); }
  whistle(s, { k: 'kickoff', team: 1 - t, x: 0, z: 0 }, 3.4); s.after = { x: s.F.HL * e };
}
export const minute = (s) => min(s.half * 45, Math.floor((s.half - 1) * 45 + (s.clock / s.len) * 45) + 1);
/** Play stops. next: what it goes on with, after secs. */
export function whistle(s, next, secs = 1) { s.play = 'dead'; s.t = 0; s.wait = secs; s.next = next; s.offs = []; const o = s.ball; if (o.by >= 0) { o.by = -1; o.hand = false; } o.n++; o.shot = false; o.pass = false; for (const b of s.birds) { b.chg = b.plan = null; b.shield = b.contain = false; b.run = null; } if (next && ['free', 'pen'].includes(next.k)) s.mark('whistle', o.x, 2, o.z); }
function dead(s, dt) { const o = s.ball; if (o.by < 0) { fly(o, dt); const F = s.F; if (abs(o.x) > F.HL && abs(o.z) < GW + 0.3 && s.net && s.time - s.net.t < 5) { const m = F.HL + 1.9; if (abs(o.x) > m) { o.x = sign(o.x) * m; o.vx *= -0.1; } if (abs(o.z) > GW - BALL) { o.z = sign(o.z) * (GW - BALL); o.vz = 0; } if (o.y > GH - 0.4) { o.y = GH - 0.4; o.vy = -1; } o.vx *= 0.94; o.vz *= 0.94; } else { const X = F.HL + 4.6, Z = F.HW + 4; if (abs(o.x) > X) { o.x = sign(o.x) * X; o.vx *= -0.4; } if (abs(o.z) > Z) { o.z = sign(o.z) * Z; o.vz *= -0.4; } } o.roll += hyp(o.vx, o.vz) * dt / BALL; } if (s.t < s.wait) return; if (s.sent) gone(s); if (s.stop === 'next') { s.stop = ''; return nextPen(s); } if (s.stop === 'half') { s.stop = ''; return turnRound(s); } if (s.stop === 'end') { s.finished = true; home(s); return; } if (s.stop === 'pens') { s.stop = ''; return shootout(s); } if (s.next) ready(s, s.next); }
const home = (s) => { for (const b of s.birds) b.human = b.pilot = b.owner; };
/** The clock runs through stoppages too, so the referee waits for a quiet moment, never in the middle of an attack. */
function ref(s) { if (s.pens || s.clock < s.len + (s.more ||= s.rng.range(1, 5))) return; const o = s.ball, t = having(s), hot = t >= 0 && o.x * dir(s, t) > s.F.HL * 0.45; if (hot && s.clock < s.len + s.more + 12) return; if (o.shot) return; endHalf(s); }
function endHalf(s) { const lvl = s.goals[0] === s.goals[1], o = s.game.o ?? {}, knock = o.league ? o.league.knock : o.level === 'pens'; whistle(s, null, 2.6); s.mark('whistle', s.ball.x, 2, s.ball.z); s.mark('cheer', 0, 2, 0); if (s.half === 1) { s.stop = 'half'; shout(s, 'Half time', '#ffd21f', 2.6, `${s.goals[0]} : ${s.goals[1]}`); tape(s, 'half', {}); } else if (lvl && knock) { s.stop = 'pens'; shout(s, 'Penalties!', '#ff4f5f', 2.6, 'Nobody could settle it'); tape(s, 'pens', {}); } else { s.stop = 'end'; shout(s, 'Full time', '#ffd21f', 2.6, `${s.goals[0]} : ${s.goals[1]}`); tape(s, 'end', {}); } }
function turnRound(s) {
  s.half++; s.clock = 0; s.more = 0; benchTurn(s); s.rotatedAt = 0.5;   // the interval is a stop of its own
  ready(s, { k: 'kickoff', team: 1 - s.first, x: 0, z: 0 });
}
/** The most tired bird of each side makes way for the most rested stand-in of its own place, if anybody is tired. A player keeps their own bird. */
function benchTurn(s, late = s.half === 2 && s.clock > s.len * 0.7 && Math.abs(s.goals[0] - s.goals[1]) <= 1) {
  if (!s.reserves) return false;
  for (const t of [0, 1]) for (const b of [...s.side[t]].filter((q) => q.human < 0 && q.owner < 0 && !q.out && !q.solo).sort((p, q) => energyOf(p) - energyOf(q))) { const row = autoPick(s, t, b, late); if (row && swap(s, t, b, row)) return true; }
  return false;
}
/** How far through the match it is, 0 at the kick-off and 1 at the whistle. */
const shareOf = (s) => clamp(((s.half - 1) * s.len + s.clock) / max(1, 2 * s.len), 0, 1.2);
/** A stoppage is where a bench is used: checked a few times a match, never while the ball is moving, so nobody is pulled out of a move. */
function benchCheck(s, q) {
  if (!s.reserves || q?.k === 'pen') return; const at = shareOf(s); if (at - (s.rotatedAt ?? 0) < 0.11) return;
  s.rotatedAt = at; benchTurn(s);
}
/** One bird off, one on, with its own body and its own numbers. */
function swap(s, t, b, row) {
  if (!b || b.human >= 0 || b.owner >= 0 || b.solo || b.out) return false;   /* a player's own bird stays, wherever their hands are */
  const fresh = row.fresh === true;
  if (!rotate(s, t, b, row)) return false;
  shape(b, fresh); b.position = b.job;
  return true;
}
/** A stoppage is the other place: a player brings a rested stand-in on for their tiredest bird, never for the one in their hands, and only when it is worth it. */
export function bench(s, b) {
  if (s.play === 'live') { s.want = null; return false; }   /* a proposal never survives the ball being in play */
  if (!s.reserves || !b || b.out) return false;
  const W = s.want;
  if (W && W.until > s.time && W.team === b.team) {   // the second press goes through, if it is still the same two birds and it was not a slipped thumb
    const out = s.side[W.team].find((q) => q.id === W.id), row = (s.reserves[W.team] ?? []).find((r) => r.who === W.who);
    if (s.time - W.at >= 0.6 && out && row && out.human < 0 && out.owner < 0 && !out.solo && swap(s, W.team, out, row)) {
      s.want = null; shout(s, `On: ${playerLabel(out, out.position, 15)}`, '#7ff5c0', 2.4, `For ${W.name}`); tape(s, 'sub', { who: out.id, for: row.bird, on: row.name }); return true;
    }
    if (s.time - W.at < 0.6) return false;
  }
  s.want = null;
  const L = s.side[b.team].filter((q) => q !== b && !q.out && !q.solo && q.human < 0 && q.owner < 0).sort((p, q) => energyOf(p) - energyOf(q)), pick = (q) => { const r = choices(s, q.team, q)[0]; return r && energyOf(r) > energyOf(q) + 0.06 ? r : null; }, worst = L.find(pick);
  if (!worst) { shout(s, 'Nobody on the bench is fresher', '#ff7a7a', 1.6); return false; }
  const row = pick(worst), off = playerLabel(worst, worst.position, 15), on = playerLabel(row, row.position, 15), was = Math.round(energyOf(worst) * 100), has = Math.round(energyOf(row) * 100);
  s.want = { id: worst.id, team: worst.team, who: row.who, at: s.time, name: off, until: s.time + 8 };
  shout(s, `On: ${on} ${has}%`, '#ffd21f', 8, `For ${off} ${was}% — press L2 again`);   /* nothing happens until the next press */
  return false;
}
/** Whether the stoppage has a change waiting for a second press. */
export const wantSub = (s) => (s.want && s.want.until > s.time ? s.want : null);
/** Everybody to their places, the ball on the spot, and somebody to take it. */
export function ready(s, q) {
  benchCheck(s, q);   /* a stoppage is where the bench is used */
  const o = s.ball, L = s.side[q.team].filter((b) => !b.out), d = dir(s, q.team), cut = ['kickoff', 'corner', 'free', 'pen'].includes(q.k); s.play = 'set'; s.t = 0; s.next = null; s.net = null; s.offs = []; const field = L.filter((b) => b.seat); let b = q.k === 'goal' ? L.find((x) => x.seat === 0) ?? L[0] : q.k === 'pen' ? (s.pens ? field[s.pens.k[q.team] % field.length] : [...field].sort((x, y) => finish(y) * 1 + (y.human >= 0 ? 1 : 0) - finish(x) - (x.human >= 0 ? 1 : 0))[0]) : q.k === 'kickoff' ? field.at(-1) : q.k === 'corner' || (q.k === 'free' && q.x * d > s.F.HL - 34) ? [...field].sort((x, y) => touch(y) * finish(y) + (y.job === 'MF' ? 0.15 : 0) - touch(x) * finish(x) - (x.job === 'MF' ? 0.15 : 0))[0] : [...field].sort((x, y) => far(x, q) - far(y, q))[0]; b ??= L[0];
  if (s.pens && q.k === 'pen') s.pens.k[q.team]++; const ax = q.k === 'throw' ? 0 : q.k === 'corner' ? 0 : q.k === 'free' || q.k === 'pen' ? dir(s, q.team) * s.F.HL - q.x : d, az = q.k === 'throw' || q.k === 'corner' ? -sign(q.z) : q.k === 'free' || q.k === 'pen' ? -q.z : 0, [ux, uz] = unit(ax, az); s.set = { ...q, id: b.id, ax: q.k === 'corner' ? -d * 0.18 : ux, az: uz, back: q.k === 'throw' ? 0.2 : q.k === 'kickoff' ? 0.9 : q.k === 'goal' ? 2.2 : 1.9, auto: s.rng.range(0.9, 1.7), shy: 0 };
  Object.assign(o, { x: q.x, z: q.z, y: q.k === 'throw' ? 3 : BALL, vx: 0, vy: 0, vz: 0, bend: 0, by: -1, hand: false, to: -1, n: o.n + 1, shot: false, pass: false, prev: -1 }); for (const e of s.birds) { e.dive = e.tk = null; e.y = 0; e.fallen = 0; e.stun = 0; e.chg = e.plan = null; e.joy = 0; e.run = null; e.miss = -1; }
  for (const t of [0, 1]) { const h = s.side[t].find((e) => e.human >= 0 && !e.solo), want = t === q.team ? b : null; if (want && h && want.human < 0) { const near1 = spare(s, t, want) ?? h; pilot(s, near1, want); } } crowdIn(s, s.set, cut); if (cut) s.cut = 0.12; if (q.k === 'pen') { const k = keeper(s, 1 - q.team); if (k) { s.spawnAt(k, d * (s.F.HL - 0.25), 0, atan2(-d, 0)); } } const Q = s.set; s.spawnAt(b, Q.x - Q.ax * Q.back, Q.z - Q.az * Q.back, atan2(Q.ax, Q.az));
}
function waiting(s, dt) { const Q = s.set, b = s.birds[Q.id], o = s.ball; if (!b || b.out) return ready(s, Q); if (Q.k === 'throw') { o.x = b.x + Q.ax * 0.3; o.z = b.z + Q.az * 0.3; o.y = 3.1; } Q.shy += dt; if (b.human < 0 || Q.shy > 14) { if (s.t > Q.auto + (Q.k === 'pen' ? 0.8 : 0)) clears(s, b, Q); } }
/** The kick that starts play again. k and p as in strike. */
export function restart(s, b, k, p, A = {}) {
  const Q = s.set, o = s.ball; if (s.play !== 'set' || Q.id !== b.id) return false; if (Q.k === 'throw') { k = 'pass'; o.hand = true; o.x = b.x; o.z = b.z; } if (Q.k === 'kickoff' && ['shot', 'fine', 'chip', 'lob'].includes(k)) k = 'pass'; if (Q.k === 'pen') k = k === 'chip' || k === 'fine' ? k : 'shot'; const at = { ...A, ax: hyp(A.ax ?? 0, A.az ?? 0) > 0.25 ? A.ax : Q.ax, az: hyp(A.ax ?? 0, A.az ?? 0) > 0.25 ? A.az : k === 'shot' ? 0 : Q.az };
  strike(s, b, k, p, at); s.play = 'live'; s.t = 0; b.x = Q.x - Q.ax * 0.7; b.z = Q.z - Q.az * 0.7; s.cut = 0; if (['throw', 'corner', 'goal'].includes(Q.k)) s.offs = []; if (Q.k === 'pen') { const kp = keeper(s, 1 - Q.team), h = s.side[1 - Q.team].find((e) => e.human >= 0), G = o.goalward ?? { z: 0, y: 1 }, way = h && abs(h.inp?.wz ?? 0) > 0.3 ? sign(h.inp.wz) : h && !(h.owner < 0) && s.pens && kp.human >= 0 ? 0 : s.rng.chance(0.3 + 0.25 * kp.skill) ? (abs(G.z) < 1.2 ? 0 : sign(G.z)) : s.rng.pick([-1, -1, 0, 1, 1]); kp.guess = way; if (way) dive(s, kp, way * 3.4, s.rng.pick([0.7, 1.2, 2.2])); }
  return true;
}

// ---------- the shootout
export function shootout(s) { s.pens = { n: [0, 0], took: [0, 0], k: [0, 0], log: [[], []], first: s.rng.int(0, 1) }; s.half = 1; s.stop = ''; nextPen(s); }
function nextPen(s) { const P = s.pens, a = P.first, t = P.took[a] <= P.took[1 - a] ? a : 1 - a; ready(s, { k: 'pen', team: t, x: dir(s, t) * (s.F.HL - s.F.spot), z: 0 }); }
/** One kick is over. */
function penDone(s, good) {
  const P = s.pens, t = s.set.team; if (s.play === 'dead' || !P) return; P.took[t]++; if (good) { P.n[t]++; s.mark('cheer', 0, 2, 0); s.birds[s.set.id].joy = 2; } P.log[t].push(good); shout(s, good ? 'It is in!' : 'Missed!', good ? hue(s, t) : '#fff3d1', 1.7, `${P.n[0]} : ${P.n[1]}`); tape(s, 'pen', { who: s.set.id, good }); const [a, b] = P.n, la = max(0, 5 - P.took[0]), lb = max(0, 5 - P.took[1]), over = P.took[0] >= 5 && P.took[1] >= 5 ? P.took[0] === P.took[1] && a !== b : a > b + lb || b > a + la; const at = s.set; whistle(s, null, 1.9); s.set = at;
  if (over) { s.stop = 'end'; s.wait = 2.6; const w = a > b ? 0 : 1; shout(s, `${sideName(s, w)} win!`, hue(s, w), 2.6, `${a} : ${b} on penalties`); s.mark('roar', 0, 2, 0); for (const q of s.side[w]) q.joy = 9; } else s.stop = 'next';
}
