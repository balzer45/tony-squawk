// Flamin-Ace: arcade tennis, one against one or in pairs. The scoring is real tennis; the shots are not.
//   Hold a shot button early and the shot charges up. A bird fills its gauge by playing well, and spends it on a hot shot or a Grand Squawk.
// The court lies along z, the net at z = 0. Team 0 plays at the near end (z < 0). Screen right is -x.
import { cue } from './reel.js';
import { clamp } from '../core/math.js';
import { TEAMS } from './teams.js';
import { stepOf } from './pace.js';

const hyp = Math.hypot, { abs, sign, min, max, sqrt, PI } = Math;
export const L = 13, SL = 7, W1 = 5.4, W2 = 7.2, NET = 1.1, BALL = 0.24, REACH = 2.25, HIGH = 3.9;
/** v: speed without and with a full charge, g: how hard the ball drops, e and k: how high and how fast it comes off the ground, bend: curves sideways. */
export const SHOTS = {
  top: { name: 'Topspin', color: '#ff7a14', v: [18, 27], g: 24, e: 0.8, k: 0.86 }, slice: { name: 'Slice', color: '#35c4ff', v: [16, 23], g: 12, e: 0.42, k: 0.78, bend: 5 }, flat: { name: 'Flat', color: '#c86bff', v: [21, 32], g: 17, e: 0.62, k: 0.9 },
  lob: { name: 'Lob', color: '#ffd21f', T: 1.9, g: 15, e: 0.8, k: 0.6 }, drop: { name: 'Drop shot', color: '#ffffff', T: 1.15, g: 17, e: 0.4, k: 0.35 },
  hot: { name: 'Hot shot', color: '#ff3f97', v: [37, 37], g: 20, e: 0.7, k: 0.9 }, grand: { name: 'Grand Squawk', color: '#ffe27a', v: [45, 45], g: 30, e: 0.7, k: 0.9 }, smash: { name: 'Smash', color: '#ff4f5f', v: [29, 37], g: 14, e: 0.75, k: 0.9 },
};
/** What the ground does to the ball and to your feet. */
export const COURTS = { hard: { name: 'Hard court', note: 'An honest bounce', e: 1, k: 1 }, lawn: { name: 'Lawn', note: 'Low and quick', e: 0.8, k: 1.1 }, clay: { name: 'Clay', note: 'High and slow. Long rallies', e: 1.15, k: 0.85 }, ice: { name: 'Frozen pond', note: 'Your feet slide', e: 0.85, k: 1.08, ice: 0.3 }, rubber: { name: 'Bouncy castle', note: 'Everything comes up twice as high', e: 1.4, k: 0.8 } };
export const LENGTHS = { quick: { name: 'Tiebreak to five', tie: 5, time: 210 }, tie: { name: 'Tiebreak to seven', tie: 7, time: 300 }, short: { name: 'First to two games', games: 2, time: 720 }, four: { name: 'First to four games', games: 4, time: 1500 }, set: { name: 'A whole set', games: 6, time: 2700 } };
const POINT = ['Love', '15', '30', '40'], end = (t) => (t ? 1 : -1);

/** The way of a ball from here on: where it lands, and where it is best met. */
export function foresee(s, from = s.ball) {
  const o = { ...from }, C = COURTS[s.court]; let t = 0, land = null, top = null; for (let i = 0; i < 200; i++) { const dt = 1 / 40; t += dt; const up = o.vy; fly(o, dt); if (o.y <= BALL && o.vy < 0) { if (land) return { land, strike: top ?? land }; land = { x: o.x, z: o.z, t }; hop(o, C); } else if (land) { if (up > 0 && o.vy <= 0) top = { x: o.x, y: o.y, z: o.z, t }; if ((o.vy < 0 && o.y < 1.3) || abs(o.z) > L + 4.5) return { land, strike: { x: o.x, y: o.y, z: o.z, t } }; } }
  return { land: land ?? { x: o.x, z: o.z, t }, strike: { x: o.x, y: o.y, z: o.z, t } };
}
function fly(o, dt) { o.vx += (o.bend ?? 0) * dt; o.vy -= o.g * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; }
function hop(o, C) { o.y = BALL; o.vy = -o.vy * clamp(o.e * C.e, 0.2, 0.96); const k = o.k * C.k; o.vx *= k; o.vz *= k; o.bend = 0; }

const base = {
  name: 'Flamin-Ace', tag: 'Two teams', versus: true, teams: true, tread: true, pace: stepOf, ghosts: true, unit: 'points', keys: ['tnMove', 'tnTop', 'tnSlice', 'tnFlat', 'tnLob', 'tnSave', 'tnHot', 'tnServe'], helps: ['speed', 'reach', 'dash', 'steady', 'recharge'],
  blurb: 'Arcade tennis. Press a shot early and hold it to charge, steer the ball with the stick, and save up for the Grand Squawk.', camera: { y: 15, z: 27, fov: 42 }, biome: 'garden', style: 'poster', time: 210, court: null, len: 'quick', wild: true, two: true,
  eye(s) { const o = s.ball, x = clamp(o.x, -6, 6), k = clamp(max(0, ...s.on[0].map((i) => -s.birds[i].z), s.turn === 0 && s.fate ? 0.6 - s.fate.strike.z : 0) - L + 0.6, 0, 6); return { p: [x * 0.22, 15.6 + k * 0.2, -L - 16 - k * 0.75], l: [x * 0.3, 0, -2.2 - k * 0.7], fov: 42, rate: 3 }; },
  card: (s, b) => (b.stat.win ? `${b.stat.win} winner${b.stat.win === 1 ? '' : 's'}` : b.stat.ace ? `${b.stat.ace} ace${b.stat.ace === 1 ? '' : 's'}` : ''),
  init(s) {
    const G = s.game; s.court = G.court ?? s.rng.pick(Object.keys(COURTS)); s.len = G.len; const R = LENGTHS[s.len]; Object.assign(s, { limit: R.time * (G.whole ? 3 : 1), pts: [0, 0], games: [0, 0], goals: [0, 0], tie: !!R.tie, play: 'walk', t: 0, turn: -1, last: -1, n: 0, served: 0, rally: 0, best: 0, fate: null, star: null, call: null, on: [[], []], servers: [0, 0] });
    let k = 0; s.birds.forEach((b) => { b.team = G.together ? (b.human >= 0 ? 0 : 1) : k++ % 2; }); if (G.together) { const near = s.birds.filter((b) => b.team === 0), far = s.birds.filter((b) => b.team === 1); while (near.length > far.length + 1 && near.length > 1) { const b = near.pop(); b.team = 1; far.push(b); } while (far.length > near.length + 1) { const b = far.pop(); b.team = 0; near.push(b); } }
    s.birds.forEach((b) => { b.color = TEAMS[b.team]; Object.assign(b, { heat: 0, prep: null, lunge: null, swing: null, role: 'bench', spot: { x: 0, z: 0 }, stat: { ace: 0, win: 0, hot: 0, save: 0 }, was: {} }); }); s.side = [0, 1].map((t) => s.birds.filter((b) => b.team === t)); s.many = G.two && (s.side[0].length > 1 || s.side[1].length > 1) ? 2 : 1; s.W = s.many > 1 ? W2 : W1;
    s.first = s.rng.int(0, 1); s.serving = s.first; s.ball = { x: 0, y: 1, z: 0, vx: 0, vy: 0, vz: 0, g: 20, e: 0.7, k: 0.8, bend: 0, kind: 'top', roll: 0, fierce: 0, hops: 0, live: false }; base.line(s); for (const b of s.birds) { s.spawnAt(b, b.spot.x, b.spot.z, b.team ? PI : 0); b.psi = b.team ? PI : 0; }
  },
  floor: () => 0,
  walls(s, b) { const e = end(b.team), M = b.role === 'bench' ? 40 : 1; b.x = clamp(b.x, -s.W - 4.5, s.W + 4.5); if (M === 1) b.z = e * clamp(b.z * e, 0.9, L + 6); },
  feel: (s, b) => ({ dash: false, jump: false, ice: COURTS[s.court].ice ?? 1, max: base.pacing(s, b), ...(b.prep || s.play !== 'live' ? { face: b.team ? PI : 0 } : {}) }),
  pacing: (s, b) => (b.prep ? 0.5 : 1.12) * (b.human < 0 ? 0.8 + 0.3 * b.skill : 1.04) * (s.many > 1 && s.on[b.team].length < 2 ? 1.14 : 1),
  input: (p) => ({ ...p, top: !!p.jump, slice: !!p.circle, flat: !!p.sq, lob: !!p.tri, save: !!p.l1 || !!p.r2 || !!p.l2, hot: !!p.r1, dash: false, jump: false, fire: false }),
  say(s, text, color = '#ffd21f', t = 1.7) { s.call = { text, color, until: s.time + t }; },

  /** Who plays: people always do while there is room, and only what is left over takes turns. */
  pair(s, R, m, turn) { const us = R.filter((b) => b.human >= 0), them = R.filter((b) => b.human < 0), pick = (A, n) => (A.length <= n ? A.map((b) => b.id) : Array.from({ length: n }, (_, i) => A[(turn + i) % A.length].id)); return us.length >= m ? pick(us, m) : [...us.map((b) => b.id), ...(them.length ? pick(them, min(m - us.length, them.length)) : [])]; },
  /** Everybody to their places for the next point. */
  line(s) {
    const n = s.pts[0] + s.pts[1]; for (const t of [0, 1]) { const R = s.side[t], m = min(s.many, R.length); s.on[t] = base.pair(s, R, m, s.servers[t]); }
    if (s.tie) s.serving = (s.first + Math.floor((n + 1) / 2)) % 2; const S = s.on[s.serving], turn = s.tie ? Math.floor((n + 1) / 4) : Math.floor((s.games[0] + s.games[1]) / 2); s.server = S[turn % S.length]; const e = end(s.serving), right = n % 2 === 0 ? 1 : -1;
    s.right = right; for (const b of s.birds) { b.role = 'bench'; b.prep = b.lunge = null; b.held.shot = null; const i = s.side[b.team].indexOf(b); b.spot = { x: (b.team ? 1 : -1) * (s.W + 3.4), z: end(b.team) * (5.5 + i * 1.7) }; }
    const A = s.birds[s.server], other = s.on[1 - s.serving], take = s.birds[other[((n >> 1) + 0) % other.length]]; for (const t of [0, 1]) for (const id of s.on[t]) s.birds[id].role = 'on'; s.taker = take.id;
    A.spot = { x: e * right * 1.6, z: e * (L + 0.5) }; take.spot = { x: -e * right * (s.W * 0.55), z: -e * (L + 0.8) }; for (const id of S) if (id !== s.server) s.birds[id].spot = { x: -e * right * s.W * 0.45, z: e * 3.8 }; for (const id of other) if (id !== take.id) s.birds[id].spot = { x: e * right * s.W * 0.45, z: -e * 5.4 };
    Object.assign(s, { play: 'walk', t: 0, turn: -1, last: -1, rally: 0, star: null, fate: null }); Object.assign(s.ball, { live: false, fierce: 0, hops: 0, vx: 0, vy: 0, vz: 0 });
  },
  go(s, b, inp, dt) { const dx = b.spot.x - b.x, dz = b.spot.z - b.z, d = hyp(dx, dz); if (d > 0.25) s.move(b, (dx / d) * min(1, d), (dz / d) * min(1, d), inp, dt, { dash: false, jump: false, max: 1.25 }); else s.move(b, 0, 0, inp, dt, { dash: false, jump: false, face: b.team ? PI : 0 }); return d; },
  own(s, b, inp, dt) {
    if (b.role === 'bench' || s.play === 'walk' || s.play === 'dead') { base.go(s, b, REST, dt); return; } const at = b.id === s.server && (s.play === 'serve' || s.play === 'toss');
    if (at) { const e = end(b.team), x = clamp(b.x - 0 + (inp.wx ?? 0) * 3.4 * dt, ...(e * s.right > 0 ? [0.4, s.W - 0.5] : [-s.W + 0.5, -0.4])); b.x = x; s.move(b, 0, 0, REST, dt, { dash: false, jump: false, face: b.team ? PI : 0 }); return; }
    if (b.lunge) { const q = b.lunge; q.t += dt; const u = min(1, q.t / q.T), k = 1 - (1 - u) * (1 - u); b.x = q.x0 + (q.x1 - q.x0) * k; b.z = q.z0 + (q.z1 - q.z0) * k; b.speed = u < 1 ? 14 : 0; b.vx = b.vz = 0; base.walls(s, b); if (q.t > q.T + 0.55) { b.lunge = null; b.stun = 0.3; } return; }
    s.move(b, inp.wx, inp.wz, REST_JUMP, dt);
  },
  /** The first moment a button goes down. */
  tap(b, inp, k) { const was = b.was[k]; b.was[k] = !!inp[k]; return !!inp[k] && !was; },

  step(s, dt) {
    s.t += dt; const o = s.ball, live = s.play === 'live'; if (s.play === 'dead') { if (o.live) base.drift(s, dt); if (s.t > 2.1) { if (base.won(s) !== null) return; base.line(s); } }
    for (const b of s.birds) {
      const inp = b.inp ?? REST, hit = {}; for (const k of BUTTONS) hit[k] = base.tap(b, inp, k); if (b.role !== 'on') continue; const kind = ['top', 'slice', 'flat', 'lob'].find((k) => hit[k]) ?? null;
      if (b.id === s.server && s.play === 'serve') { if ((kind || hit.hot || s.t > 8) && s.t > 0.35) { s.play = 'toss'; s.t = 0; s.tossed = kind ?? 'top'; s.tell(b, 'tick'); } continue; }
      if (b.id === s.server && s.play === 'toss') { if (kind && s.t > 0.12) base.serve(s, b, kind, inp, clamp(1.15 - abs(s.t - 0.62) / 0.3, 0, 1)); else if (s.t > 1.15) base.serve(s, b, s.tossed, inp, 0); continue; }
      if (!live || s.turn !== b.team || b.stun > 0) { if (!live || s.turn !== b.team) b.prep = null; continue; }
      if (b.prep) { b.prep.age += dt; if (b.prep.hold && inp[b.prep.key]) b.prep.charge = min(1, b.prep.charge + (dt / 0.85) * b.S.recharge ** 0.4); else b.prep.hold = false; if (kind && kind !== b.prep.key) b.prep = { ...b.prep, kind, key: kind, hold: true, age: 0 }; else if (kind) b.prep.age = 0; } else if (kind) b.prep = { kind, key: kind, charge: 0, hold: true, age: 0 };
      if (hit.hot && s.game.wild && b.heat >= 0.34) { b.prep = { kind: b.heat >= 0.995 ? 'grand' : 'hot', key: 'hot', charge: 1, hold: false, age: 0 }; s.tell(b, 'driftTier', { tier: 3 }); }
      if (hit.save && !b.lunge && s.fate) base.save(s, b);
    }
    if (s.play === 'walk') { const L0 = s.birds.filter((b) => b.role === 'on'); Object.assign(o, { x: s.birds[s.server].x - 0.5, y: 1.2, z: s.birds[s.server].z }); if (s.t > 0.7 && (L0.every((b) => hyp(b.x - b.spot.x, b.z - b.spot.z) < 0.6) || s.t > 3)) { s.play = 'serve'; s.t = 0; } }
    else if (s.play === 'serve' || s.play === 'toss') { const A = s.birds[s.server], e = end(A.team); Object.assign(o, { x: A.x - e * -0.45, y: s.play === 'toss' ? 1.6 + 9.4 * s.t - 7.6 * s.t * s.t : 1.5 + 0.06 * Math.sin(s.time * 5), z: A.z - e * 0.45 }); }
    else if (live) base.fly(s, dt);
    for (const b of s.birds) b.score = s.goals[b.team];
  },
  /** Get to a ball that is out of reach: a dive to where it will be. Just in time pays, far too early costs. */
  save(s, b) {
    const q = s.fate.strike, left = q.t - s.flown, d = hyp(q.x - b.x, q.z - b.z); if (left < 0.05 || d < 1.2) return; const far = 7.5 * b.S.dash ** 0.5, k = min(1, far / d); b.lunge = { t: 0, T: clamp((d * k) / 24, 0.14, 0.34), x0: b.x, z0: b.z, x1: b.x + (q.x - b.x) * k, z1: b.z + (q.z - b.z) * k, late: left < 0.55 }; b.prep = { kind: 'slice', key: 'save', charge: 0, hold: false, age: 0, save: true }; s.tell(b, 'dash');
    if (left > 0.95) { b.heat = max(0, b.heat - 0.12); s.say(b, 'Too early', '#ffb07a'); }
  },
  /** Sends the ball to (tx, tz). It always clears the net unless it is meant not to. */
  send(s, b, kind, tx, tz, { p = 0, weak = false } = {}) {
    const K = SHOTS[kind], o = s.ball, d = hyp(tx - o.x, tz - o.z), v = K.v ? (K.v[0] + (K.v[1] - K.v[0]) * p) * min(1.6, 1 + 0.02 * max(0, s.rally - 7)) : 0;   /* the longer a rally, the faster it gets */ let T = K.T ? K.T - 0.25 * p : d / (weak ? 13 : v), hard = K.v && !weak ? 1 + 1.1 * p : 1, g = weak ? 15 : K.g * hard;   /* spin pulls a hard shot down again: without it the net would slow every ball to the same speed */ const bend = K.bend && !weak ? K.bend * (tx > o.x ? -1 : 1) : 0, z0 = o.z, y0 = max(o.y, 0.4);
    for (let i = 0; i < 90; i++) { const u = z0 / (z0 - tz), t = u * T, vy = (BALL - y0 + 0.5 * g * T * T) / T; if (u <= 0 || u >= 1 || y0 + vy * t - 0.5 * g * t * t > NET + 0.42) break; T *= 1.035; }
    Object.assign(o, { y: y0, vx: (tx - o.x - 0.5 * bend * T * T) / T, vz: (tz - o.z) / T, vy: (BALL - y0 + 0.5 * g * T * T) / T, g, bend, e: K.e / sqrt(hard), k: K.k, kind, hops: 0, live: true, fierce: kind === 'grand' ? 2 : kind === 'hot' ? 1 : 0, weak }); s.last = b.team; s.by = b.id; s.turn = 1 - b.team; s.flown = 0; s.rally++; s.fate = foresee(s); s.star = null;
    if (weak || (kind === 'lob' && abs(s.fate.land.z) < L * 0.62)) s.star = { x: s.fate.strike.x, z: s.fate.strike.z, team: s.turn }; for (const q of s.birds) q.held.pick = null;
  },
  serve(s, b, kind, inp, q) {
    const e = end(b.team), K = kind === 'lob' ? 'top' : kind, far = s.many > 1 ? W1 : W1, aim = clamp((inp.wx ?? 0) * -e * s.right * -1, -1, 1), x = -e * s.right * clamp(far * 0.5 + aim * -(far * 0.5 - 0.5), 0.5, far - 0.5); s.ball.y = 2.9; s.play = 'live'; s.t = 0; s.serveHit = true; b.swing = { t: s.time, k: 'over', side: 1, hit: true, cx: s.ball.x, cy: s.ball.y, cz: s.ball.z }; base.send(s, b, K, x, -e * (SL - 0.7), { p: 0.15 + 0.7 * q }); s.rally = 1; s.tell(b, 'thwack', { force: 0.5 + 0.5 * q }); if (q > 0.85) { s.say(b, 'Perfect serve', '#7ff5c0'); b.heat = min(1, b.heat + 0.05); } s.mark('spark', s.ball.x, s.ball.y, s.ball.z);
  },
  /** A swing that misses the ball: aims visibly short or under the ball so the racket whiffs in empty air. */
  whiff(s, b, o, reach = REACH) {
    const e = end(b.team), dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || 1, over = o.y > HIGH;
    const dist = min(reach * 0.78, max(0.85, d - 0.75)), cx = b.x + (dx / d) * dist, cz = b.z + (dz / d) * dist;
    const cy = over ? min(o.y - 1.15, 2.75) : clamp(o.y + (o.y > 1.5 ? -0.45 : 0.45), 0.45, 2.7);
    b.swing = { t: s.time, k: o.y > 2.3 ? 'over' : 'side', side: dx * e > 0 ? -1 : 1, hit: false, cx, cy, cz };
    b.prep = null; b.held.gap = null; s.tell(b, 'swing', { heavy: false });
  },
  /** One step of the ball, and whoever meets it. */
  fly(s, dt) {
    const o = s.ball; s.flown += dt; const z0 = o.z; fly(o, dt); o.roll += hyp(o.vx, o.vz) * dt * 2;
    if (sign(z0) !== sign(o.z) && abs(o.z) > 0 && o.y < NET && abs(o.x) < s.W + 0.9) { o.z = z0; o.vz *= -0.1; o.vx *= 0.2; o.live = true; return base.point(s, 1 - s.last, 'Into the net'); }
    if (o.y <= BALL && o.vy < 0) {
      o.hops++; const e = end(1 - s.last), wide = s.serveHit ? W1 : s.W, deep = s.serveHit ? SL : L, inn = abs(o.x) <= wide + 0.12 && o.z * e > 0 && o.z * e <= deep + 0.12; if (o.hops === 1 && !inn) { hop(o, COURTS[s.court]); s.mark('plop', o.x, 0.1, o.z, { color: '#ffffff' }); return base.point(s, 1 - s.last, 'Out!'); }
      if (o.hops > 1) { hop(o, COURTS[s.court]); const B = s.birds[s.by], ace = s.rally === 1; if (ace) { B.stat.ace++; } else B.stat.win++; return base.point(s, s.last, ace ? 'Ace!' : o.fierce > 1 ? 'Grand Squawk!' : ['Winner!', 'What a shot!', 'Out of reach!'][s.n % 3]); } hop(o, COURTS[s.court]); s.mark('plop', o.x, 0.1, o.z, { color: SHOTS[o.kind].color });
    }
    if (s.serveHit && !o.hops) return; let who = null, bd = 9; const missed = [];
    for (const id of s.on[s.turn]) {
      const b = s.birds[id]; if (!b.prep || b.stun > 0) continue;
      const reach = REACH * b.S.reach ** 0.35 * (b.prep.save ? 1.15 : 1), d = hyp(o.x - b.x, o.z - b.z), was = b.held.gap ?? 99; b.held.gap = d;
      if (o.y > HIGH || d > reach) { if (b.prep.age > 0.08 && ((d > was && d < reach + 4.8) || (!b.prep.hold && b.prep.age > 0.45 && d > reach + 1.2))) missed.push([b, reach]); continue; }
      if ((d > was || d < 0.75) && d < bd) { bd = d; who = b; }
    }
    if (who) base.meet(s, who); else for (const [b, reach] of missed) base.whiff(s, b, o, reach);
  },
  meet(s, b) {
    const o = s.ball, q = b.prep, e = end(b.team), inp = b.inp ?? REST, C = s.star && s.star.team === b.team && hyp(b.x - s.star.x, b.z - s.star.z) < 1.7, volley = o.hops === 0; s.serveHit = false; b.held.gap = null; b.swing = { t: s.time, k: o.y > 2.3 ? 'over' : 'side', side: (o.x - b.x) * e > 0 ? -1 : 1, hit: true, cx: o.x, cy: o.y, cz: o.z }; b.prep = null; const ax = clamp(inp.wx ?? 0, -1, 1), az = clamp((inp.wz ?? 0) * -e, -1, 1);
    /* a fierce ball has to be met at the right instant */
    if (o.fierce) { const win = (o.fierce > 1 ? 0.17 : 0.27) * b.S.steady ** 0.4; if (q.age > win && q.kind !== 'grand' && q.kind !== 'hot') { b.stun = o.fierce > 1 ? 1.5 : 0.8; s.tell(b, 'hurt'); s.mark('boom', b.x, 1.6, b.z, { color: SHOTS[o.kind].color }); if (o.fierce > 1) { b.swing.hit = false; s.say(b, 'Knocked off your feet', '#ff7a7a'); s.birds[s.by].stat.win++; o.vz *= -0.12; o.vx *= 0.3; o.vy = 7; return base.point(s, s.last, 'Grand Squawk!'); } s.say(b, 'Press it later', '#ffb07a'); base.send(s, b, 'top', b.x * 0.4, -e * 6, { weak: true }); return; } s.say(b, 'Blocked!', '#7ff5c0'); b.heat = min(1, b.heat + 0.22); s.mark('spark', o.x, o.y, o.z); }
    let kind = q.kind, p = q.charge, weak = false; const spin = (o.kind === 'top' && kind === 'slice') || (o.kind === 'slice' && kind === 'top'), quick = hyp(o.vx, o.vz) > 25; if (kind === 'lob' && az < -0.4) kind = 'drop'; if (spin) p = min(1, p + 0.2); if (volley) p *= 0.8; if (q.save) { weak = !q.save || !b.lunge?.late; b.stat.save++; b.heat = min(1, b.heat + (b.lunge?.late ? 0.16 : 0.02)); s.say(b, b.lunge?.late ? 'What a save!' : 'Got it!', '#7ff5c0'); b.lunge = null; b.stun = 0.22; } else if (quick && p < 0.12 && !o.fierce && kind !== 'lob') weak = s.rng.chance(0.55);
    if (kind === 'hot' || kind === 'grand') { b.heat = kind === 'grand' ? 0 : max(0, b.heat - 0.34); b.stat.hot++; base.say(s, SHOTS[kind].name + '!', SHOTS[kind].color, 1); s.mark('boom', o.x, o.y, o.z, { color: SHOTS[kind].color }); s.tell(b, 'boost', { tier: 3 }); } else if (C && kind !== 'lob' && kind !== 'drop' && p > 0.25) { kind = 'smash'; b.swing.k = 'over'; s.mark('pow', o.x, o.y, o.z, { color: SHOTS.smash.color }); }
    let tx = ax * (s.W - 0.45), tz = -e * L * (kind === 'drop' ? 0.24 : kind === 'lob' ? 0.86 : clamp(0.76 + 0.17 * az, 0.5, 0.93)); if (kind === 'lob') tx *= 0.85; if (b.human < 0) { const wob = (1.06 - b.skill + 0.012 * max(0, s.rally - 10)) * (0.9 + 0.8 * hyp(b.vx, b.vz) / 9) * (quick ? 1.5 : 1), r = () => s.rng.next() + s.rng.next() - 1; tx += r() * wob * 1.9; tz += r() * wob * 2.2; } if (b.held.pick?.slip) tz *= 1.2;
    base.send(s, b, kind, tx, tz, { p, weak }); b.heat = min(1, b.heat + (0.02 + 0.055 * q.charge + (spin ? 0.03 : 0)) * b.S.recharge ** 0.3); s.tell(b, 'thwack', { force: weak ? 0.25 : 0.4 + 0.6 * p }); s.mark(kind === 'smash' || p > 0.8 ? 'spark' : 'yum', o.x, o.y, o.z, { color: SHOTS[kind].color }); s.best = max(s.best, s.rally);
  },
  drift(s, dt) { const o = s.ball; fly(o, dt); if (o.y < BALL && o.vy < 0) { hop(o, COURTS[s.court]); if (abs(o.vy) < 1) o.vy = 0; o.vx *= 0.8; o.vz *= 0.8; } if (abs(o.z) > L + 8) o.vz *= -0.3; if (abs(o.x) > s.W + 5.4) o.vx *= -0.3; },
  /** Somebody won the point. */
  point(s, t, why) {
    if (s.play !== 'live') return; if (s.turn >= 0) for (const id of s.on[s.turn]) { const b = s.birds[id]; if (b.prep && hyp(s.ball.x - b.x, s.ball.z - b.z) < 6) base.whiff(s, b, s.ball, REACH); } s.play = 'dead'; s.pointWinner = t; s.t = 0; s.n++; s.turn = -1; s.star = null; s.serveHit = false; for (const b of s.birds) { b.prep = b.lunge = null; b.held.gap = null; } s.pts[t]++; const [a, c] = s.pts, u = s.pts[1 - t], v = s.pts[t]; s.mark(v > u && s.rally > 8 ? 'roar' : 'cheer', 0, 2, 0); for (const id of s.on[t]) s.tell(s.birds[id], 'ring', {});
    const names = (k) => (s.on[k].length > 1 ? s.on[k].map((i) => s.birds[i].name).join(' and ') : s.birds[s.on[k][0]].name), R = LENGTHS[s.len]; let now;
    if (s.tie) { now = `${a} : ${c}`; if (v >= (R.tie ?? 7) && v - u >= 2) { if (R.tie) s.goals = [...s.pts]; else { s.games[t]++; s.goals = [...s.games]; } s.done = t; now = `${names(t)} win${s.on[t].length > 1 ? '' : 's'}!`; } else if (R.tie) { s.goals = [...s.pts]; if ((a + c) % 4 === 0) s.servers = s.servers.map((r) => r + 1); } }
    else if (v >= 4 && v - u >= 2) { s.games[t]++; s.goals = [...s.games]; s.pts = [0, 0]; s.serving = 1 - s.serving; s.servers = s.servers.map((r) => r + 1); now = `Game, ${names(t)}`; const [g, h] = [s.games[t], s.games[1 - t]]; if (g >= R.games && g - h >= 2) s.done = t; else if (g === R.games && h === R.games) { s.tie = true; s.first = s.serving; now = 'Tiebreak to seven'; } }
    else now = a >= 3 && c >= 3 ? (a === c ? 'Deuce' : `Advantage ${names(a > c ? 0 : 1)}`) : a === c ? `${POINT[a]} all` : `${POINT[a]} : ${POINT[c]}`; base.say(s, why, t ? TEAMS[1] : TEAMS[0], 1.9); s.now = now;
    const hit = s.birds[s.last === t ? s.by : s.on[t][0]], hot = /Squawk/.test(why); if (hit && (s.done !== undefined || hot || s.rally > 11 || /^Game/.test(now))) cue(s, hit, s.done !== undefined ? 'MATCH POINT!' : hot ? 'GRAND SQUAWK!' : s.rally > 11 ? 'WHAT A RALLY!' : 'GAME!', { sub: `${why} ${now}`, pre: 1.5, post: 0.5, wait: 0.9, color: TEAMS[t] });
  },
  won: (s) => s.done ?? null, over: (s) => s.done !== undefined && s.play === 'dead' && s.t > 1.9, end(s) { for (const b of s.birds) b.score = s.goals[b.team]; },

  // ---------- computer players: they see where the ball will come up, go there, and choose a shot
  bot: (s, b) => mind(s, b), live: (s, b) => mind(s, b),
};
const BUTTONS = ['top', 'slice', 'flat', 'lob', 'save', 'hot'], REST = { mx: 0, my: 0, wx: 0, wz: 0, jump: false, dash: false }, REST_JUMP = { jump: false, dash: false };
function mind(s, b) {
  const O = { wx: 0, wz: 0, top: false, slice: false, flat: false, lob: false, save: false, hot: false }, e = end(b.team), k = b.skill; if (b.role !== 'on') return O; const walk = (x, z, near = 0.25) => { const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz); if (d > near) { const v = min(1, d / 0.9); O.wx = (dx / d) * v; O.wz = (dz / d) * v; } return d; };
  if (b.id === s.server && (s.play === 'serve' || s.play === 'toss')) { const P = (b.held.plan ??= { a: s.rng.range(0.7, 1.5), b: 0.62 + s.rng.range(-0.3, 0.3) * (1 - k), aim: s.rng.range(-1, 1), kind: s.rng.pick(['top', 'flat', 'slice']) }); if (s.play === 'serve') { O[P.kind] = s.t > P.a; b.held.up = false; } else { O.wx = P.aim; O[P.kind] = s.t > P.b; } return O; } b.held.plan = null;
  if (s.play !== 'live') return O; const mine = s.turn === b.team, F = s.fate; if (mine && F && s.flown > 0.1 + 0.28 * (1 - k)) {
    const q = F.strike, left = q.t - s.flown, near = s.on[b.team].map((i) => s.birds[i]).sort((x, y) => hyp(x.x - q.x, x.z - q.z) + x.id * 0.01 - hyp(y.x - q.x, y.z - q.z) - y.id * 0.01)[0];
    if (near === b) {
      const P = (b.held.pick ??= pickShot(s, b)), d = walk(q.x, q.z + e * 0.35, 0.3), hot = s.ball.fierce, v = 9.5 * b.S.speed, late = d - 1.7 > left * v; if (hot) { if (!b.prep && left < P.block) O[P.kind] = true; } else if (late && !b.lunge && left < 0.6 && left > 0.1 && P.dive) O.save = true; else if (d < 2.4 && (s.ball.hops || left < 1.1)) { if (P.kind === 'hot') O.hot = !b.prep; else O[P.kind] = !(b.prep && !b.prep.hold && b.prep.key === P.kind); }
      if (b.prep || b.lunge) { const near2 = hyp(s.ball.x - b.x, s.ball.z - b.z) < 4.2; if (near2) { O.wx = P.x; O.wz = P.z * -e; } } return O;
    }
  }
  const o = s.ball, solo = s.on[b.team].length < 2; if (solo) walk(clamp(o.x * 0.22, -2, 2), e * (L + 0.4), 0.4); else { const m = s.birds[s.on[b.team].find((i) => i !== b.id)], front = abs(b.z) < abs(m.z) || (abs(b.z) === abs(m.z) && b.id < m.id), left = b.x < m.x ? -1 : 1; walk(left * s.W * 0.46 + o.x * 0.1, e * (front ? 4.6 : L - 0.6), 0.4); } return O;
}
/** Away from whoever is over there, mixed up a little so that nobody can read it. */
function pickShot(s, b) {
  const R = s.rng, k = b.skill, foes = s.on[1 - b.team].map((i) => s.birds[i]), f = foes.reduce((a, q) => (abs(q.z) < abs(a.z) ? q : a)), mid = foes.reduce((n, q) => n + q.x, 0) / foes.length, close = foes.length === 1 && abs(f.z) < 6, deep = foes.every((q) => abs(q.z) > L - 0.5), r = R.next(); let kind = s.ball.kind === 'top' ? 'slice' : 'top';
  if (R.next() > 0.4 + 0.4 * k) kind = R.pick(['top', 'slice', 'flat']); if (close && r < 0.45) kind = 'lob'; else if (deep && r < 0.05 + 0.08 * k) kind = 'lob'; if (s.star?.team === b.team) kind = 'flat'; if (s.game.wild && ((b.heat >= 0.995 && r < 0.7) || (b.heat >= 0.5 && r < 0.12 * k))) kind = 'hot';
  const away = foes.length > 1 ? R.range(-1, 1) : -sign(mid || R.range(-1, 1)) * R.range(0.35, 1), x = R.next() < 0.45 + 0.45 * k ? away : R.range(-1, 1) * 0.6, z = kind === 'lob' ? (deep && R.next() < 0.5 ? -1 : 0.4) : R.range(-0.3, 0.9), block = (s.ball.fierce > 1 ? 0.14 : 0.22) + R.range(-1, 1) * 0.35 * (1 - k) + 0.02; return { kind, x: clamp(x, -1, 1), z, block, dive: R.next() < 0.25 + 0.6 * k };
}
export const tennis = { ...base, variant: (x) => (x?.tennis ? { ...base, variant: undefined, ...x.tennis, time: LENGTHS[x.tennis.len].time } : tennis) };
