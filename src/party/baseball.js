// Beaksball: two teams, two innings, three outs a side. Pitching and batting are a duel; everyone else fields for real.
// Screen right is -x. `u` is a place across the plate in screen terms: -1 and 1 are the edges of the strike zone.
import { cue } from './reel.js';
import { stepOf } from './pace.js';
import { clamp } from '../core/math.js';
import { TEAMS, TEAM_NAMES } from './teams.js';
import { park, parkBuild } from './park.js';
import { bodyGait } from './sportBuild.js';
import { autoPick, energyOf, legs as legsOf, load, prepare, recover, rotate } from './sportRotation.js';

const hyp = Math.hypot, HOME = -16, SIDE = 9.6, G = 20, LAG = 0.1, PLATE = 0.62;
export const BASES = [{ x: 0, z: HOME }, { x: -SIDE, z: HOME + SIDE }, { x: 0, z: HOME + SIDE * 2 }, { x: SIDE, z: HOME + SIDE }, { x: 0, z: HOME }], MOUND = { x: 0, z: HOME + 9.2 }, FENCE = 33, WALL = 2.6, SIDES = 26.8, BEHIND = 6;
const LEG = SIDE * Math.SQRT2, OUTS = 3, INNINGS = 2, MERCY = 6;
export const PITCHES = { fast: { name: 'Fastball', T: 0.62, lift: 0.35, bend: 0 }, curve: { name: 'Curve', T: 0.82, lift: 0.7, bend: 1.5 }, slow: { name: 'Changeup', T: 1.12, lift: 1.7, bend: 0 } };
const BASE_NAME = ['home', 'first', 'second', 'third'], FIELD_PLACES = ['CF', 'C', '1B', '2B', '3B', 'SS', 'LF', 'RF'], bell = (r) => r.next() + r.next() + r.next() - 1.5;
/** An innings break: a tired computer makes way for a warm stand-in of its own place. A side of two or three has no bench, and a player's own bird never comes off. */
function roster(s) {
  if (!s.reserves) return;
  for (const t of [0, 1]) { const L = s.side[t] ?? []; if (L.length < 5) continue;
    for (const b of [...L].filter((q) => !q.out && q.human < 0 && !q.solo).sort((p, q) => energyOf(p) - energyOf(q))) {
      if (b.human >= 0 || b.owner >= 0 || b.solo || b.out) continue;
      const row = autoPick(s, t, b, false); if (!row || row.position !== b.position) continue; const fresh = row.fresh === true;
      if (!rotate(s, t, b, row)) continue;
      if (fresh) { b.ath = parkBuild({ ...b, at: b.position }); b.gait = bodyGait(b.ath); b.S.speed *= b.gait.top; b.S.accel *= b.gait.first; b.S.reach *= b.ath.reach; }
      Object.assign(b, { hits: 0, runs: 0, homers: 0, a: 0 });   /* the numbers start again for the bird coming on */
      return;
    } }
}
const at = (p) => { const i = Math.min(3, Math.floor(p)), f = p - i, a = BASES[i], b = BASES[i + 1]; return { x: a.x + (b.x - a.x) * f, z: a.z + (b.z - a.z) * f, psi: Math.atan2(b.x - a.x, b.z - a.z) }; };
const arc = (o) => hyp(o.x, o.z - HOME), throwT = (d, by) => d / (24 * (by?.S.dash ?? 1) ** 0.5) + 0.05;

export const baseball = {
  name: 'Beaksball', tag: 'Two teams', versus: true, teams: true, blurb: 'Two innings, three outs a side. Pitch it past them, time your swing, then run the bases. In the field, throw with the button that matches the base.',
  tread: true, pace: stepOf, keys: ['fieldMove', 'sprint', 'swing', 'pitch', 'throws', 'runOn'], sprint: { secs: 3.2, more: 0.3 }, helps: ['dash', 'steady', 'speed', 'reach', 'tank', 'recharge'], unit: 'runs', camera: { y: 27, z: 34, fov: 46 }, biome: 'salt', style: 'poster', time: 420, ghosts: true,
  variant: (x) => (x?.base ? { ...park, o: { innings: 3, hit: 'zone', see: 'full', pitch: 'meter', arm: 'aim', sides: 'mixed', ...x.base } } : x?.innings === 1 ? { ...baseball, innings: 1, time: 240, blurb: 'One inning, three outs a side. Pitch it past them, time your swing, then run the bases. In the field, throw with the button that matches the base.' } : baseball),
  card: (s, b) => `${b.hits} hit${b.hits === 1 ? '' : 's'}, ${b.runs} run${b.runs === 1 ? '' : 's'}`,
  /** Close behind the batter for the pitch, high above the diamond once the ball is in play. */
  eye(s) { const o = s.ball, live = s.play === 'live' || (s.play === 'dead' && s.wide), fx = clamp(o.x, -16, 16), out = clamp((o.z + 6) / 26, 0, 1); return live ? { p: [fx * 0.4, 21 + out * 6, HOME - 17 + out * 7], l: [fx * 0.55, 0, -4 + out * 13], fov: 47, rate: 3.6 } : { p: [0, 7.4, HOME - 11.5], l: [0, 1.7, HOME + 9], fov: 40, rate: 5 }; },
  init(s) {
    s.goals = [0, 0]; s.birds.forEach((b, i) => { b.team = i % 2; b.color = TEAMS[b.team]; Object.assign(b, { hits: 0, runs: 0, homers: 0, role: 'bench', a: 0 }); });
    const team = (t) => s.birds.filter((b) => b.team === t); Object.assign(s, { side: [team(0), team(1)], up: [0, 0], arm: [0, 0], inning: 1, bat: 0, outs: 0, strikes: 0, balls: 0, runs: [], halfRuns: 0, call: null, lines: [[], []], ball: { x: 0, y: 1.6, z: MOUND.z, vx: 0, vy: 0, vz: 0, spin: 0 } }); for (const b of s.birds) { b.ath = parkBuild(b); b.gait = bodyGait(b.ath); b.S.speed *= b.gait.top; b.S.accel *= b.gait.first; b.S.reach *= b.ath.reach; }
    baseball.half(s, true);
    for (const L of s.side) L.forEach((b, i) => { b.position = i === 0 ? 'P' : FIELD_PLACES[(i - 1) % FIELD_PLACES.length]; });
    prepare(s, 'baseball');   /* no dugout in the yard, but the arm still tires and the bench still warms up */
  },
  half(s, first) { s.outs = s.halfRuns = 0; s.runs = []; s.wait = first ? 1.2 : 2.6; if (!first) { roster(s); for (const b of s.side[1 - s.bat] ?? []) load(b, 0.08); for (const b of s.side[s.bat] ?? []) recover(b, 0.01); } baseball.next(s); if (first) for (const b of s.birds) { s.spawnAt(b, b.spot.x, b.spot.z, b.spot.psi); b.psi = b.spot.psi; } },
  /** Bring up the next batter and set the field. A teammate still on base leaves a chick to run for them. */
  next(s) {
    s.strikes = s.balls = 0; s.play = 'walk'; s.t = 0; s.wide = false; s.hold = s.toss = s.pitch = null; const T = s.side[s.bat], F = s.side[1 - s.bat]; s.batter = T[s.up[s.bat] % T.length]; s.pitcher = F[s.arm[1 - s.bat] % F.length]; for (const r of s.runs) if (r.b === s.batter) r.b = null;
    T.forEach((b, i) => { b.role = 'bench'; const k = s.bat ? 1 : -1; b.spot = { x: k * (9.5 + i * 2.3), z: HOME - 2.2, psi: k * -1.1 }; }); s.batter.role = 'bat'; s.batter.a = 0; s.batter.spot = { x: 1.55, z: HOME - 0.1, psi: -0.55 }; s.batter.swung = null;
    const out = F.filter((b) => b !== s.pitcher); s.pitcher.role = 'pitch'; s.pitcher.spot = { ...MOUND, psi: Math.PI }; out.forEach((b, i) => { b.role = 'field'; const x = out.length === 1 ? 0 : i ? 11 : -11; b.spot = { x, z: out.length === 1 ? 9 : 6.5, psi: Math.atan2(-x, HOME - 7) }; }); for (const b of s.birds) { b.mind.plan = null; b.mind.go = null; b.gone = false; } Object.assign(s.ball, { x: MOUND.x - 0.5, y: 1.9, z: MOUND.z, vx: 0, vy: 0, vz: 0 });
  },
  input: (p) => ({ ...p, light: !!p.sq, heavy: !!p.tri, dash: !!p.circle, near: !!p.keys && !!p.jump }),
  tapped(b, inp, k) { const was = b.was?.[k]; (b.was ??= {})[k] = !!inp[k]; return !!inp[k] && !was; },
  floor: () => 0, walls(s, b) { const d = arc(b), m = FENCE - 1; if (d > m && b.z > HOME) { b.x *= m / d; b.z = HOME + ((b.z - HOME) * m) / d; } b.x = clamp(b.x, -26, 26); b.z = Math.max(b.z, HOME - 5); },
  own() {}, call(s, text, color = '#ffd21f', t = 1.5) { s.call = { text, color, until: s.time + t }; },
  walk(s, b, dt) { const dx = b.spot.x - b.x, dz = b.spot.z - b.z, d = hyp(dx, dz); if (d > 0.35) s.move(b, (dx / d) * Math.min(1, d / 1.5), (dz / d) * Math.min(1, d / 1.5), { jump: false, dash: false }, dt, { max: 1.35 * legsOf(b), dash: false }); else { s.move(b, 0, 0, { jump: false, dash: false }, dt, { dash: false }); b.x += dx * Math.min(1, 8 * dt); b.z += dz * Math.min(1, 8 * dt); b.psi += Math.atan2(Math.sin(b.spot.psi - b.psi), Math.cos(b.spot.psi - b.psi)) * Math.min(1, 9 * dt); } return d; },

  step(s, dt) {
    s.t += dt; if (s.wait > 0) s.wait -= dt; const inp = (b) => b.inp ?? {}, tap = Object.fromEntries(s.birds.map((b) => { const p = inp(b), o = {}; for (const k of ['jump', 'dash', 'light', 'heavy', 'near', 'fire']) o[k] = baseball.tapped(b, p, k); return [b.id, o]; }));
    for (const b of s.birds) if (b.mark > 0) b.mark -= dt;
    const B = s.batter, P = s.pitcher, live = s.play === 'live';
    for (const b of s.birds) { if (b.catchT > 0) b.catchT -= dt; if (b.tagT > 0) b.tagT -= dt; if (b.kT > 0) b.kT -= dt; if (b.joyT > 0) b.joyT -= dt; const runs = s.runs.some((r) => r.b === b); if (runs || (live && b.team !== s.bat)) continue; if (b === B && s.play !== 'walk') { b.a = clamp(b.a + (inp(b).mx ?? 0) * 3.1 * b.S.speed ** 0.5 * dt * (s.play === 'dead' ? 0 : 1), -1.45, 1.45); b.spot.x = 1.55 - b.a * PLATE; } if (!b.gone) baseball.walk(s, b, dt); }
    baseball.runners(s, dt, (b) => !!inp(b).jump);
    if (s.play === 'walk') { if (s.wait <= 0 && s.t > 0.9 && (hyp(B.x - B.spot.x, B.z - B.spot.z) < 0.8 && hyp(P.x - P.spot.x, P.z - P.spot.z) < 0.8 || s.t > 4)) { s.play = 'ready'; s.t = 0; } }
    else if (s.play === 'ready') {
      const k = tap[P.id]; Object.assign(s.ball, { x: P.x - 0.45, y: 2 + 0.08 * Math.sin(s.time * 5), z: P.z - 0.3 }); const type = k.jump || k.fire ? 'fast' : k.light || k.dash ? 'curve' : k.heavy ? 'slow' : s.t > 6 ? 'fast' : null;
      if (type && s.t > 0.35) { const q = PITCHES[type], u = clamp((inp(P).mx ?? 0) * 1.32, -1.45, 1.45); load(P, 0.02); s.pitch = { type, u, T: q.T / P.S.dash ** 0.2, bend: q.bend * (u > 0 ? -1 : 1), t: 0, lift: q.lift, seen: s.pitches = (s.pitches ?? 0) + 1 }; s.play = 'pitch'; s.t = 0; B.swung = null; P.threw = s.time; s.tell(P, 'swing', { heavy: type === 'fast' }); }
    } else if (s.play === 'pitch') baseball.flight(s, dt, tap);
    else if (live) baseball.field(s, dt, tap);
    else if (s.play === 'dead') { if (s.ball.vy || s.ball.y > 0.3) baseball.fly(s, dt, true); if (s.t > (s.wide ? 1.7 : 1.05) && !s.runs.some((r) => r.goal > r.p)) baseball.after(s); }
    for (const b of s.birds) b.score = s.goals[b.team];
  },
  /** The ball on its way to the plate, and the swing that meets it. */
  flight(s, dt, tap) {
    const q = s.pitch, B = s.batter, o = s.ball; q.t += dt; const p = q.t / q.T; o.x = -q.u * PLATE * p + q.bend * PLATE * 4 * p * (1 - p) * 0.5 - 0.45 * (1 - p); o.y = 2.1 + (1.75 - 2.1) * p + 4 * p * (1 - p) * q.lift; o.z = MOUND.z + (HOME - MOUND.z) * p; o.spin += dt * 20; const k = tap[B.id];
    if (!B.swung && (k.jump || k.fire || k.dash || k.light || k.heavy)) { const err = LAG - (q.T - q.t) - (B.inp.ago ?? 0), win = 0.12 * B.S.steady ** 0.5, off = q.u - B.a; B.swung = { t: s.time, err, win, off, my: B.inp.my ?? 0, hit: Math.abs(err) < win && Math.abs(off) < 0.66 * B.S.reach ** 0.4 }; s.tell(B, 'swing', { heavy: true }); }
    if (p < 1) return; if (B.swung?.hit) return baseball.contact(s, B.swung);
    if (p < 1.18) return; const zone = Math.abs(q.u) <= 1.02; q.over = true; if (B.swung || zone) { s.strikes++; const kind = B.swung ? (Math.abs(B.swung.off) >= 0.66 * B.S.reach ** 0.4 ? 'Missed it' : B.swung.err < 0 ? 'Too early' : 'Too late') : 'Strike'; s.tell(s.pitcher, 'tick'); if (s.strikes >= 3) { B.kT = 1.1; s.pitcher.joyT = 0.9; baseball.out(s, null, 'Strikeout!'); s.up[s.bat]++; s.fresh = true; } else baseball.call(s, B.swung ? `${kind}. Strike ${s.strikes}` : `Strike ${s.strikes}`, '#ff7a7a', 1.1); }
    else { s.balls++; if (s.balls >= 3) { baseball.call(s, 'Walk', '#7ff5c0'); s.up[s.bat]++; s.fresh = true; s.runs.push({ b: B, p: 0, goal: 1, color: B.color }); baseball.force(s); } else baseball.call(s, `Ball ${s.balls}`, '#7fdcff', 1.1); }
    Object.assign(o, { vx: 0, vy: 0, vz: 0, y: 0.9, z: HOME - 1.6 }); s.play = 'dead'; s.t = 0;
  },
  contact(s, w) {
    const B = s.batter, r = s.rng, o = s.ball, q = clamp(1 - Math.abs(w.err / w.win) ** 1.6 * 0.6 - (w.off / 0.66) ** 2 * 0.45, 0.08, 1), way = (w.err / w.win) * 0.92 + w.off * 0.26 + bell(r) * 0.12, loft = clamp(0.3 + w.my * 0.24 + bell(r) * (0.16 + (1 - q) * 0.4), -0.12, 1.25), v = (15 + 15.5 * q ** 1.2) * B.S.dash ** 0.4;
    Object.assign(o, { x: -B.a * PLATE, y: 1.7, z: HOME + 0.4, vx: -Math.sin(way) * Math.cos(loft) * v, vy: Math.sin(loft) * v, vz: Math.cos(way) * Math.cos(loft) * v }); w.cx = o.x; w.cy = o.y; w.cz = o.z; s.tell(B, 'crack', { q }); s.mark('crack', o.x, o.y, o.z, { q }); s.mark('pow', o.x, o.y, o.z, { color: B.color }); B.mark = 0.3;
    if (Math.abs(way) > Math.PI / 4 || Math.cos(way) < 0) { if (s.strikes < 2) s.strikes++; baseball.call(s, 'Foul ball', '#ffc9e3', 1.2); s.play = 'dead'; s.t = 0; return; }
    Object.assign(s, { play: 'live', t: 0, wide: true, hold: null, toss: null, landed: false, fresh: true, ended: false, grab: 0 }); s.up[s.bat]++; s.shot = { by: B, loft, q }; s.runs.push({ b: B, p: 0, goal: 1, color: B.color, bat: true }); s.path = baseball.predict(o); for (const b of s.birds) { b.mind.go = null; b.mind.off = [bell(r), bell(r)].map((e) => e * 5.5 * (1.15 - b.skill)); b.mind.late = s.time + 0.3 - 0.2 * b.skill; } if (loft < 0.25) baseball.force(s);
  },
  /** Anyone with a runner coming up behind them has to go. */
  force(s) { for (let k = 1; k < 4; k++) { const here = s.runs.find((r) => r.p === k && r.goal === k); if (here && s.runs.some((r) => r !== here && r.goal === k)) here.goal = k + 1; } },
  predict(o) { const q = { ...o }, path = []; for (let i = 0; i < 90; i++) { path.push({ t: i / 15, x: q.x, y: q.y, z: q.z }); for (let j = 0; j < 4; j++) baseball.fall(q, 1 / 60); } return path; },
  fall(o, dt) { o.vy -= G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; let hit = false; if (o.y < 0.16) { o.y = 0.16; hit = true; o.vy = o.vy < -2 ? -o.vy * 0.42 : 0; const f = o.vy ? 0.8 : Math.exp(-0.75 * dt); o.vx *= f; o.vz *= f; } const d = arc(o); if (d > FENCE && o.y < WALL && o.z > HOME) { const nx = o.x / d, nz = (o.z - HOME) / d, k = o.vx * nx + o.vz * nz; if (k > 0) { o.vx -= nx * k * 1.45; o.vz -= nz * k * 1.45; } o.x = nx * FENCE; o.z = HOME + nz * FENCE; } if (o.y < WALL) { if (Math.abs(o.x) > SIDES && Math.abs(o.x) < SIDES + 2) { o.x = Math.sign(o.x) * SIDES; o.vx *= -0.45; } if (o.z < HOME - BEHIND && o.z > HOME - BEHIND - 2) { o.z = HOME - BEHIND; o.vz *= -0.45; } } return hit; },
  fly(s, dt) { const hit = baseball.fall(s.ball, dt); s.ball.spin += dt * 12; if (hit && !s.landed && s.play === 'live') { s.landed = true; baseball.force(s); } return hit; },
  field(s, dt, tap) {
    const o = s.ball, F = s.side[1 - s.bat];
    for (const b of F) { const p = b.inp ?? {}, have = s.hold === b; s.move(b, p.wx ?? 0, p.wz ?? 0, { jump: !have && !!p.jump && !p.keys, dash: !have && !!p.dash, run: !!p.run, l3: !!p.l3 }, dt, { max: (have ? 0.85 : 0.92) + 0.14 * (3 - F.length), dash: have ? false : undefined, more: (s.game.sprint?.more ?? 0.3) * (b.gait?.sprint ?? 1) }); }
    if (s.homer) { baseball.fall(o, dt); if (!s.runs.length) baseball.end(s); return; }
    if (s.toss) { const q = s.toss; q.t += dt; const p = Math.min(1, q.t / q.T), z = BASES[q.k]; o.x = q.x + (z.x - q.x) * p; o.z = q.z + (z.z - q.z) * p; o.y = 2.2 + (1.4 - 2.2) * p + 4 * p * (1 - p) * q.T * 1.4; o.spin += dt * 14; if (p >= 1) { s.toss = null; s.tell(q.by, 'tick'); const r = baseball.coming(s, q.k); if (r) { baseball.out(s, r, `Out at ${BASE_NAME[q.k]}!`); q.by.mark = 0.3; } s.settled = true; } }
    else if (s.hold) {
      const b = s.hold, k = tap[b.id]; Object.assign(o, { x: b.x - Math.cos(b.psi) * 0.6, y: b.y + 2.1, z: b.z + Math.sin(b.psi) * 0.6 }); s.grab += dt; let to = -1; if (s.grab > 0.08) to = k.near ? baseball.lead(s, b) : k.jump ? 0 : k.dash ? 1 : k.heavy ? 2 : k.light ? 3 : -1;
      if (to >= 0) { s.toss = { k: to, by: b, x: o.x, z: o.z, t: 0, T: throwT(hyp(BASES[to].x - o.x, BASES[to].z - o.z), b) }; s.hold = null; b.threw = s.time; s.tell(b, 'swing', {}); return; }
      for (const r of s.runs) { if (r.goal <= r.p) continue; const w = at(r.p), z = BASES[r.goal % 4]; if (hyp(w.x - b.x, w.z - b.z) < 1.5 * b.S.reach || hyp(z.x - b.x, z.z - b.z) < 1.1) { b.tagT = 0.34; baseball.out(s, r, hyp(w.x - b.x, w.z - b.z) < 1.5 * b.S.reach ? 'Tagged out!' : `Out at ${BASE_NAME[r.goal % 4]}!`); b.mark = 0.3; break; } }
      if (s.grab > 5) s.settled = true;
    } else {
      baseball.fly(s, dt); if (arc(o) > FENCE && o.y > WALL && !s.landed) { s.homer = true; const B = s.shot.by; B.homers++; B.hits++; for (const r of s.runs) r.goal = 4; baseball.call(s, 'HOME RUN!', '#ffd21f', 3); s.mark('boom', o.x, o.y, o.z, { color: B.color }); s.tell(B, 'boost', { tier: 2 }); cue(s, B, 'HOME RUN!', { sub: B.name, pre: Math.min(4, s.t + 0.5), post: 0.6, wait: 1, rate: 0.85 }); return; }
      for (const b of F) { if (b.fumble > s.time || s.t < 0.25 || hyp(b.x - o.x, b.z - o.z) > (b.dashT > 0 ? 2 : s.landed ? 1.45 : 1.15) * b.S.reach || o.y > b.y + 3.9) continue; if (b.human < 0 && s.rng.chance((1 - b.skill) * (s.landed ? 0.1 : 0.22))) { b.fumble = s.time + 0.7; s.mark('spat', o.x, o.y, o.z, { color: '#ffffff' }); continue; } s.hold = b; s.grab = 0; b.catchT = 0.34; Object.assign(o, { vx: 0, vy: 0, vz: 0 }); s.tell(b, 'tick'); s.mark('spat', o.x, o.y, o.z, { color: '#ffffff' }); b.mind.go = null; b.mind.late = s.time + 0.42 - 0.28 * b.skill; if (!s.landed) { const r = s.runs.find((q) => q.bat); s.caught = true; baseball.out(s, r, `${b.name} catches it!`); b.mark = 0.3; s.settled = true; } break; }
    }
    if (s.outs >= OUTS || ((s.settled || s.t > 14) && !s.toss && !s.runs.some((r) => r.goal > r.p))) baseball.end(s);
  },
  coming: (s, k) => s.runs.filter((r) => r.goal > r.p && r.goal % 4 === k).sort((a, b) => b.p - a.p)[0],
  /** The furthest runner this bird can still beat, or the base in front of the leader. */
  lead(s, b) { const go = s.runs.filter((r) => r.goal > r.p).sort((x, y) => y.p - x.p); for (const r of go) { const z = BASES[r.goal % 4]; if (throwT(hyp(z.x - b.x, z.z - b.z), b) + 0.1 < (r.goal - r.p) * LEG / r.v) return r.goal % 4; } return go[0] ? go[0].goal % 4 : 2; },
  /** Runners keep to the base paths. Reach a base and hold the run button to try for the next one. */
  runners(s, dt, wants) {
    for (const r of [...s.runs].sort((a, b) => b.p - a.p)) {
      const S = r.b?.S.speed ?? 1; const w = r.b?.inp ?? {}; const target = 8 * S * (r.b ? legsOf(r.b) : 1) * (s.homer ? 1.5 : 1) * (r.b ? s.pace(r.b, { l3: w.l3, run: w.run || (r.b.human < 0 && s.keen(r.b)) }, r.goal > r.p ? 1 : 0, dt, { more: (s.game.sprint?.more ?? 0.3) * (r.b.gait?.sprint ?? 1) }) : 1), A0 = r.b?.S.accel ?? 1; r.v = Math.min(target, (r.v || 0) + 26 * A0 * dt); if (r.goal > r.p) { const step = (r.v * dt) / LEG; r.p = r.goal - r.p <= step ? r.goal : r.p + step; if (r.p === r.goal && r.goal < 4) { if (r.b && r.bat && !r.credited) { r.credited = true; if (s.play === 'live') r.b.hits++; } if (r.b) s.tell(r.b, 'tick'); } }
      if (r.p >= 4) { s.runs.splice(s.runs.indexOf(r), 1); s.goals[s.bat]++; s.halfRuns++; if (r.b) { r.b.runs++; s.tell(r.b, 'lap', {}); r.b.x = 0; r.b.z = HOME - 1; } s.mark('yum', 0, 1.5, HOME, { color: r.color }); if (!s.homer) baseball.call(s, `${TEAM_NAMES[s.bat]} score!`, TEAMS[s.bat], 1.6); continue; }
      if (s.play === 'live' && !s.settled && !s.caught && r.p === r.goal && r.goal < 4 && (s.landed || r.bat) && !s.runs.some((q) => q !== r && q.p > r.p - 0.001 && q.goal <= r.goal + 1 && q.goal < 4 && q !== r)) { const go = r.b && r.b.human >= 0 && !r.b.auto ? wants(r.b) : baseball.dare(s, r); if (go) r.goal++; }
      if (r.b) { const w = at(Math.min(r.p, 3.999)), b = r.b, going = r.goal > r.p; b.x = w.x; b.z = w.z; b.y = 0; b.vx = b.vz = 0; b.speed = going ? r.v : 0; b.stride += (b.speed * dt) / 2.1; b.psi = going ? w.psi : w.psi; b.grounded = true; b.airTime = 0; }
    }
  },
  /** Would a sensible runner go? Compare the run with how long the ball would take to beat it there. */
  dare(s, r) { const z = BASES[(r.goal + 1) % 4], o = s.ball, F = s.side[1 - s.bat], run = LEG / r.v; let ball; if (s.toss) ball = s.toss.T - s.toss.t + 0.1; else { const near = Math.min(...F.map((b) => hyp(b.x - o.x, b.z - o.z) / (9 * b.S.speed))); ball = (s.hold ? 0.2 : near + 0.45) + throwT(hyp(z.x - o.x, z.z - o.z)); } return run < ball * (0.8 + 0.25 * (r.b?.skill ?? 0.6)); },
  out(s, r, text) { s.outs++; baseball.call(s, text, '#ff7a7a', 1.7); if (r) { s.runs.splice(s.runs.indexOf(r), 1); if (r.b) { s.tell(r.b, 'hurt'); s.mark('poof', r.b.x, 1.6, r.b.z, { color: r.b.color }); } } },
  end(s) { s.play = 'dead'; s.t = 0; s.settled = s.caught = s.homer = false; s.hold = null; s.toss = null; for (const r of s.runs) { r.p = r.goal = Math.min(3, Math.round(r.p)); delete r.bat; } },
  after(s) {
    const N = s.game.innings ?? INNINGS, more = N === INNINGS ? 2 : 0;   // a short game may end in a draw
    for (const r of s.runs) delete r.bat; const last = s.bat === 1 && s.inning >= N; if (last && s.goals[1] > s.goals[0]) { s.finished = true; return; }
    if (s.outs >= OUTS || s.halfRuns >= MERCY) {
      s.lines[s.bat].push(s.halfRuns); s.arm[1 - s.bat]++; if (s.bat === 1) { s.inning++; if (s.inning > N && (s.goals[0] !== s.goals[1] || s.inning > N + more)) { s.inning--; s.finished = true; return; } } else if (s.inning >= N && s.goals[1] > s.goals[0]) { s.finished = true; return; }
      s.bat = 1 - s.bat; baseball.half(s); baseball.call(s, `${s.inning > N ? 'Extra inning! ' : ''}${TEAM_NAMES[s.bat]} team bats`, TEAMS[s.bat], 2.4); return;
    }
    if (s.fresh) { s.fresh = false; baseball.next(s); } else { s.play = 'ready'; s.t = 0; s.wide = false; s.batter.swung = null; s.batter.mind.plan = null; s.pitcher.mind.plan = null; }
  },
  over: (s) => !!s.finished, worth: (s, b) => s.goals[b.team],

  bot: () => ({}),
  live(s, b, dt) {
    const M = b.mind, r = s.rng, k = b.skill, out = { mx: 0, my: 0, wx: 0, wz: 0, jump: false, dash: false, light: false, heavy: false };
    if (b === s.pitcher && s.play === 'ready') { M.plan ??= { at: r.range(0.7, 1.7), mx: clamp((r.chance(0.72) ? r.range(0.25, 0.8) : r.range(0, 1)) * (r.chance(0.5) ? 1 : -1), -1, 1), type: r.pick(['jump', 'jump', 'light', 'heavy']) }; out.mx = M.plan.mx; if (s.t > M.plan.at) out[M.plan.type] = true; return out; }
    if (b === s.batter && s.play === 'pitch') {
      const q = s.pitch; if (M.plan?.seen !== q.seen) M.plan = { seen: q.seen, err: bell(r) * 0.21 * (1.22 - k), u: q.u + bell(r) * 0.62 * (1.15 - k), go: Math.abs(q.u) < 1.05 ? r.chance(0.93) : r.chance(0.5 - 0.35 * k), my: r.pick([0.2, 0.6, 0, -0.5]) }; const p = M.plan; if (q.t > 0.16) out.mx = clamp((p.u - b.a) * 5, -1, 1); out.my = p.my; if (p.go && !b.swung && q.T - q.t <= LAG - p.err) out.jump = true; return out;
    }
    if (s.runs.some((q) => q.b === b)) { const q = s.runs.find((x) => x.b === b); if (s.play === 'live' && baseball.dare(s, q)) out.jump = true; return out; }
    if (s.play !== 'live' || b.team === s.bat || s.homer) return out;
    const o = s.ball, head = (x, z) => { const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz); if (d > 0.25) { out.wx = dx / Math.max(d, 1); out.wz = dz / Math.max(d, 1); if (d > 1) { out.wx = dx / d; out.wz = dz / d; } } return d; };
    if (s.hold === b) { if (s.time < M.late || s.grab < 0.12) return out; if (M.go === null || M.go === undefined) M.go = r.chance(0.12 * (1 - k)) ? r.int(0, 3) : baseball.lead(s, b); const z = BASES[M.go]; if (s.runs.some((q) => q.goal > q.p) || s.grab > 0.6) { if (hyp(z.x - b.x, z.z - b.z) < 2.6) head(z.x, z.z); else out[['jump', 'dash', 'heavy', 'light'][M.go]] = true; } return out; }
    if (s.hold || s.toss || s.time < M.late) return out; const speed = 8.2 * b.S.speed; let best = null; for (const p of s.path) { if (p.t < s.t || p.y > 3.2) continue; if (hyp(p.x - b.x, p.z - b.z) - 1 < speed * (p.t - s.t)) { best = p; break; } } best ??= { x: o.x, z: o.z, t: 99 }; b.eta = best.t; const mates = s.side[1 - s.bat], mine = mates.every((q) => q === b || q.eta === undefined || q.eta >= best.t - 0.05 || q.human >= 0);
    if (mine) { const e = s.landed ? 0 : clamp((best.t - s.t) * 1.2, 0.35, 1); const d = head(best.x + (M.off?.[0] ?? 0) * e, best.z + (M.off?.[1] ?? 0) * e);   // judging a fly ball takes skill
      out.dash = d > 1.6 && d < 3.6 && best.t - s.t < 0.35; } else head(b.spot.x * 0.6, Math.min(b.spot.z, 2)); return out;
  },
};
