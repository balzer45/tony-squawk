// Flamingsketball, the party game: two clubs, three or five a side, played in quarters. Tip-off, throw-ins, shot clock, fouls and free throws, lobs, takeovers and a box score.
// The ball itself is in hoops.js. s.deal is how the match was set up: { size, secs, periods, sides, clubs }.
import { clamp } from '../core/math.js';
import { ARC, BALL, FREE, G as GB, ballStep, buttons, carries, gait, handle, holdAll, lose, newBall, note, pass, readyBird, rest, slamRange } from './hoops.js';
import { CLUBS, rating } from './hoopsTeams.js';

const hyp = Math.hypot;
export const HX = 14, CX = 16.4, CZ = 9, SHOT = 14, LINE = 4.8, BONUS = 4;
export const DEAL = { size: 3, secs: 50, periods: 2, sides: 'mixed', clubs: ['stilts', 'skaters'] };
const other = (s, b) => s.birds.filter((q) => q.team !== b.team), own = (s, b) => s.birds.filter((q) => q.team === b.team && q !== b), flat = (b, h) => hyp(h.x - b.x, h.z - b.z);
const shout = (s, text, color, secs = 1.5) => { s.call = { text, color, until: s.time + secs }; }, bell = (rng) => rng.next() + rng.next() + rng.next() - 1.5;
const heat = (s, b, n) => { if (b.fire > 0) return; b.heat = Math.min(1, b.heat + n); if (b.heat >= 1) { b.heat = 0; b.fire = 14; note(b, 'Takeover!', '#ff9a3d'); shout(s, `${b.name} takes over!`, '#ff9a3d'); s.tell(b, 'ready'); } };
/** What the four parts of a match are called. */
export const periodName = (s) => (s.extra ? 'Overtime' : s.deal.periods === 2 ? ['1st half', '2nd half'][s.period - 1] : `Quarter ${s.period}`);

/** Where a side lines up around its own end: the first bird in the middle, the others spread behind it. */
const HOME = [[1.25, 0], [5, 4], [5, -4], [9, 5.5], [9, -5.5]];
function lineUp(s, near = 0) { [0, 1].forEach((t) => { const k = t ? 1 : -1; s.birds.filter((b) => b.team === t).forEach((b, i) => { const [x, z] = HOME[i % 5]; s.spawnAt(b, k * Math.max(x, i ? 0 : near), z, t ? -Math.PI / 2 : Math.PI / 2); b.aim = b.slam = null; b.grab = 0; b.lift = b.outside = false; b.mind.tip = 0.72 + bell(s.rng) * (0.34 - 0.24 * b.skill); }); }); }
/** The start of play, and of overtime: one bird from each side at center court, the ball straight up between them. Jump as it comes down. */
function tipOff(s, wait = 0) {
  lineUp(s); const by = [0, 1].map((t) => s.birds.filter((b) => b.team === t)); s.inb = null; s.side = -1; s.shot = s.long; s.tip = by[0].length && by[1].length ? { t: -wait, up: false, ids: by.map((L) => L[0].id) } : null; Object.assign(s.ball, { x: 0, y: 3, z: 0, vx: 0, vy: 0, vz: 0, by: -1, last: -1, to: -1, mode: s.tip ? 'tip' : 'loose', t: 0, pts: 0, lob: false, missed: false });
}
function tipStep(s, dt) {
  const T = s.tip, o = s.ball; T.t += dt; if (T.t < 0) return; if (!T.up) { T.up = true; o.vy = 13.5; shout(s, 'Tip-off! Jump for it', '#ffd21f', 1.2); s.mark('call', 0, 3, 0, { sound: 'whistle' }); } o.vy -= GB * dt; o.y += o.vy * dt; o.roll += dt * 3; if (o.vy > 0) return;
  const up = T.ids.map((i) => s.birds[i]).map((b) => ({ b, h: b.y + 4.3 * b.S.reach ** 0.3 })).filter((q) => !q.b.grounded && q.h >= o.y).sort((p, q) => q.h - p.h);
  if (up.length) { const b = up[0].b, m = own(s, b).sort((p, q) => hyp(p.x, p.z) - hyp(q.x, q.z))[0]; s.tip = null; s.arrow = 1 - b.team; Object.assign(o, { mode: 'loose', t: 0, last: b.id, vx: (m ? m.x : b.team ? 4 : -4) * 1.5, vz: (m ? m.z : 0) * 1.5, vy: 3 }); for (const i of T.ids) s.birds[i].grab = 0.7; if (!m) b.grab = 0.2; note(b, 'Won the tip!', '#7ff5c0'); s.mark('pow', 0, o.y, 0, { color: b.color, sound: 'swat' }); }
  else if (o.y < 2.4) { s.tip = null; o.mode = 'loose'; o.t = 0; }
}
/** Throwing the ball in from behind a line. (nx, nz) points onto the court. The nearest bird of that side fetches the ball, steps out and passes. */
function inbound(s, team, x, z, nx, nz) {
  const b = s.birds.filter((q) => q.team === team).sort((p, q) => hyp(p.x - x, p.z - z) - hyp(q.x - x, q.z - z))[0]; if (!b) { s.ball.mode = 'loose'; return; } for (const q of s.birds) { q.aim = q.slam = null; q.oop = 0; }
  b.stun = 0; Object.assign(s.ball, { by: -1, mode: 'dead', to: -1, pts: 0, t: 0, lob: false, missed: false }); s.side = team; s.shot = s.long; s.inb = { by: b.id, team, x, z, nx, nz, px: b.x, pz: b.z, vx: 0, vz: 0, t: 0, got: false, set: false };
}
function inboundStep(s, dt) {
  const I = s.inb, b = s.birds[I.by], o = s.ball, w = b.inp ?? {}, tap = !!(w.pass || w.shoot), [gx, gz] = I.got ? [I.x, I.z] : [o.x, o.z], dx = gx - b.x, dz = gz - b.z, d = hyp(dx, dz), v = Math.min(12, d / dt); I.t += dt; b.safe = Math.max(b.safe, 0.3); b.dashT = 0;
  if (o.mode === 'dead') { o.vy -= GB * dt; o.y += o.vy * dt; if (o.y < BALL) { o.y = BALL; o.vy = o.vy < -2 ? -o.vy * 0.6 : 0; } }
  if (!I.set) {
    I.vx = d > 0.05 ? (dx / d) * v : 0; I.vz = d > 0.05 ? (dz / d) * v : 0; I.px = b.x + I.vx * dt; I.pz = b.z + I.vz * dt;
    if (!I.got && (d < 1.4 || I.t > 1.6)) { I.got = true; Object.assign(o, { by: b.id, last: b.id, mode: 'held', t: 0 }); s.tell(b, 'grab'); }
    else if (I.got && (d < 0.2 || I.t > 3)) { I.set = true; I.t = 0; I.px = I.x; I.pz = I.z; I.vx = I.vz = 0; I.down = true; b.psi = Math.atan2(I.nx, I.nz); if (own(s, b).length) note(b, 'Pass it in', '#ffd21f'); }
  }
  if (I.got) { o.x = b.x + Math.sin(b.psi) * 0.6; o.z = b.z + Math.cos(b.psi) * 0.6; o.y = b.y + 2.6; } if (!I.set) return;
  b.outside = true; if (!own(s, b).length) { s.inb = null; b.safe = 1.4; o.t = 0; holdAll(b, w); return; }   // nobody to pass to: walk it in
  const hit = tap && !I.down; I.down = tap; if (!hit && I.t < 4) return; s.inb = null; b.lift = true; holdAll(b, w); if (hyp(w.wx ?? 0, w.wz ?? 0) < 0.3) b.psi = Math.atan2(I.nx, I.nz); pass(s, COURT, b, { wx: w.wx ?? 0, wz: w.wz ?? 0 });
}
/** Free throws. Everybody lines up along the key and the clock stands still; the last one is live as soon as it leaves the wing. */
function freeThrows(s, b, n, team = b.team) {
  const h = COURT.hoops[b.team], spots = {}; let k = 0; for (const q of s.birds) { q.aim = q.slam = null; q.stun = 0; q.oop = 0; if (q === b) spots[q.id] = [h.x - h.dx * LINE, 0]; }
  const foes = other(s, b), mates = own(s, b), lane = []; for (let i = 0; i < 4; i++) { if (foes[i]) lane.push(foes[i]); if (mates[i]) lane.push(mates[i]); } for (const q of lane) { const i = k++; spots[q.id] = i < 6 ? [h.x - h.dx * (0.6 + Math.floor(i / 2) * 1.9), i % 2 ? -3.2 : 3.2] : [h.x - h.dx * (ARC + 1.4), (i % 2 ? -1 : 1) * 4]; }
  s.free = { by: b.id, left: n, of: n, t: 0, st: 'walk', spots }; s.inb = s.tip = null; Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, to: -1, pts: 0, lob: false, missed: false }); s.side = team; s.shot = s.long; s.late = 0;
}
function freeStep(s, dt) {
  const F = s.free, b = s.birds[F.by], o = s.ball; F.t += dt; if (F.st === 'walk') { for (const id in F.spots) { const q = s.birds[id], [x, z] = F.spots[id], k = Math.min(1, dt * 7); q.x += (x - q.x) * k; q.z += (z - q.z) * k; } o.x = b.x; o.z = b.z; o.y = b.y + 2.6; rest(s, dt); if (F.t > 0.9) { F.st = 'set'; F.t = 0; F.down = true; b.mind.rel = bell(s.rng) * (0.34 - 0.22 * b.skill); note(b, F.left > 1 ? `${F.left} free throws` : 'One free throw', '#ffd21f'); } return; }
  if (F.st === 'set') { const w = b.inp ?? {}, on = !!w.shoot; if (!b.aim) { rest(s, dt); o.x = b.x; o.z = b.z; o.y = b.y + 2.6; if ((on && !F.down) || F.t > 6) { b.aim = { t: 0, best: FREE, kind: 'free' }; F.auto = !on; } F.down = on; return; } if (F.auto) b.inp = { ...w, shoot: b.aim.t < 0.5 }; ballStep(s, COURT, dt); if (!b.aim) { F.st = 'fly'; F.t = 0; F.left--; b.fta++; if (!F.left) s.free = null; } return; }
  for (const q of s.birds) q.grab = Math.max(q.grab, 0.2); ballStep(s, COURT, dt); if ((o.mode === 'net' && o.t > 0.5) || (o.mode === 'loose' && F.t > 1.5) || F.t > 3) { Object.assign(o, { by: b.id, last: b.id, mode: 'held', t: 0, pts: 0, missed: false }); s.side = b.team; F.st = 'set'; F.t = 0; F.down = true; b.mind.rel = bell(s.rng) * (0.34 - 0.22 * b.skill); }
}
/** Birds stay on the court, except while throwing in. Nobody crowds a tip-off or a throw-in. */
function fence(s, b) {
  const I = s.inb, T = s.tip, F = s.free; if (F) { b.vx = b.vz = 0; if (F.st !== 'walk' && F.spots[b.id]) [b.x, b.z] = F.spots[b.id]; return; } if (I?.by === b.id) { b.x = I.px; b.z = I.pz; b.vx = I.vx; b.vz = I.vz; return; }
  if (T) { const k = T.ids.indexOf(b.id), d = hyp(b.x, b.z); if (k >= 0) { b.x = k ? 1.25 : -1.25; b.z = b.vx = b.vz = 0; return; } if (d < 3.4) { b.x *= 3.4 / (d || 1); b.z *= 3.4 / (d || 1); } }
  if (I && b.team !== I.team) { const dx = b.x - I.x, dz = b.z - I.z, d = hyp(dx, dz) || 1; if (d < 4) { b.x = I.x + (dx / d) * 4; b.z = I.z + (dz / d) * 4; } }
  const ox = Math.abs(b.x) - (CX - 0.6), oz = Math.abs(b.z) - (CZ - 0.6), most = b.outside ? 0.11 : 9; if (ox <= 0 && oz <= 0) { b.outside = false; return; }   // back over the line after a throw-in, without a jolt
  if (ox > 0) { b.x -= Math.sign(b.x) * Math.min(ox, most); if (!b.outside) b.vx *= -0.3; } if (oz > 0) { b.z -= Math.sign(b.z) * Math.min(oz, most); if (!b.outside) b.vz *= -0.3; }
}
/** The ball crossed a line: the other side throws it in from there. */
function outOfPlay(s) {
  const o = s.ball, ax = Math.abs(o.x) - CX, az = Math.abs(o.z) - CZ, by = s.birds[o.last], team = by ? 1 - by.team : s.arrow; shout(s, 'Out of bounds', '#ffe9a8', 1.1); s.mark('call', o.x, 1, o.z, { sound: 'whistle' }); if (by && s.side === by.team && !o.missed) by.tov++;
  if (ax > az) inbound(s, team, Math.sign(o.x) * (CX + 0.95), (o.z >= 0 ? 1 : -1) * Math.max(3.4, Math.min(CZ - 1, Math.abs(o.z))), -Math.sign(o.x), 0); else inbound(s, team, clamp(o.x, -CX + 2, CX - 2), Math.sign(o.z) * (CZ + 0.9), 0, -Math.sign(o.z));
}
export const COURT = {
  hoops: [{ x: HX, z: 0, dx: 1, dz: 0 }, { x: -HX, z: 0, dx: -1, dz: 0 }], arc: ARC, hoop: (s, b) => b.team, foes: other, mates: own, flick: true, calls: true,
  /** Off a shot the ball stays in play a little longer, so a rebound is worth chasing to the line. */
  keep(o, s) { const m = o.missed ? 0.9 : 0.35; if (o.mode === 'loose' && (Math.abs(o.x) > CX + m || Math.abs(o.z) > CZ + m)) s.out = true; for (const [p, v, e] of [['x', 'vx', CX + 1.6], ['z', 'vz', CZ + 1.6]]) if (Math.abs(o[p]) > e) { o[p] = Math.sign(o[p]) * e; if (o[p] * o[v] > 0) o[v] *= -0.4; } },
  shot(s, b, pts) { if (pts === 1) return; b.fga++; if (pts === 3) b.tpa++; }, broke(s, b) { shout(s, 'Ankle breaker!', b.color); heat(s, b, 0.22); },
  got(s, b, was) {
    const o = s.ball, from = s.birds[was.last]; if (o.missed) { b.reb++; heat(s, b, 0.1); if (from && from.team === b.team && from !== b) s.shot = Math.max(s.shot, s.long * 0.6); } else if (was.mode === 'pass' && from && from.team !== b.team) { b.stl++; from.tov++; heat(s, b, 0.16); note(b, 'Picked off!', '#7ff5c0'); s.picks = (s.picks ?? 0) + 1; }
    o.from = was.mode === 'pass' && from && from.team === b.team ? from.id : was.last === b.id && s.time - o.fromAt < 4 ? o.from : -1; if (o.from >= 0 && was.mode === 'pass') o.fromAt = s.time; o.missed = false; if (s.side !== b.team) { s.side = b.team; s.shot = s.long; }
  },
  miss(s) { s.ball.missed = true; s.shot = s.long; }, stole(s, b, v) { b.stl++; v.tov++; heat(s, b, 0.2); }, block(s, f, b) { s.ball.missed = true; shout(s, `Blocked by ${f.name}!`, f.color); f.blocks++; heat(s, f, 0.24); void b; },
  /** kind: reach (went for the ball), shot (hit the shooter), late (hit the shooter with the ball already gone). */
  foul(s, f, b, kind) {
    const o = s.ball; f.fouls++; s.fouls[f.team]++; shout(s, `Foul by ${f.name}`, '#ffe9a8', 1.6); s.mark('call', b.x, 2, b.z, { sound: 'whistle' }); f.grab = f.swipe = 0.6; const three = flat(b, COURT.hoops[b.team]) > ARC && !b.slam;
    if (kind === 'late') { b.fouled = { pts: o.pts, t: s.time }; return; } if (kind === 'shot') { if (b.slam) b.fga--; b.aim = b.slam = null; return freeThrows(s, b, three ? 3 : 2); }
    if (s.fouls[f.team] >= BONUS) return freeThrows(s, b, 2); const k = b.z >= 0 ? 1 : -1; lose(s, b, 0, 3, 0); inbound(s, b.team, clamp(b.x, -CX + 3, CX - 3), k * (CZ + 0.9), 0, -k);
  },
  score(s, b, pts, how) {
    const free = how === 'free', o = s.ball, m = s.birds[o.from]; s.goals[b.team] += pts; s.lines[b.team][s.period - 1] = (s.lines[b.team][s.period - 1] ?? 0) + pts; if (free) b.ftm++; else { b.fgm++; if (pts === 3) b.tpm++; heat(s, b, how === 'slam' || how === 'oop' ? 0.34 : pts === 3 ? 0.3 : 0.2); }
    let helped = false; if (!free && m && m !== b && m.team === b.team && s.time - o.fromAt < 2) { m.ast++; helped = true; heat(s, m, 0.14); note(m, 'Assist', '#7ff5c0'); } o.from = -1;
    s.side = -1; s.shot = s.long; s.madeAt = s.time; for (const q of s.birds) { q.score = s.goals[q.team]; if (q.team === b.team && !free) s.tell(q, 'lap', {}); q.plus += q.team === b.team ? pts : -pts; } if (free) return; s.mark('roar', b.x, 0, b.z, { sound: 'roar', big: how === 'slam' || how === 'oop' || pts === 3 });
    const last = s.clock <= 0; shout(s, last ? 'At the buzzer!' : how === 'oop' ? 'Alley-oop!' : how === 'slam' ? (b.over ? 'Posterized!' : ['Slam dunk!', 'Throws it down!', 'With authority!'][b.fgm % 3]) : pts === 3 ? (b.streak >= 3 ? `${b.name} cannot miss!` : ['From downtown!', 'Splash! Three!', 'Three!'][b.tpm % 3]) : how === 'layup' ? (helped ? 'Lovely pass, easy two' : 'Lays it in') : b.streak >= 3 ? `${b.name} is on fire!` : 'Good!', b.streak >= 3 ? '#ff9a3d' : b.color, 1.6); s.reel = { t: s.time, by: b.id, rate: (how === 'oop' ? 5 : how === 'slam' ? 4 : pts === 3 ? 3 : 1) + (last ? 5 : 0) + b.streak * 0.2 };
  },
};
/** How close anybody of the other side stands to the way of a pass. */
const lane = (b, m, foes) => { const dx = m.x - b.x, dz = m.z - b.z, L = dx * dx + dz * dz || 1; let near = 9; for (const f of foes) { const u = clamp(((f.x - b.x) * dx + (f.z - b.z) * dz) / L, 0, 1); if (u > 0.05) near = Math.min(near, hyp(b.x + dx * u - f.x, b.z + dz * u - f.z)); } return near; };
const go = (b, x, z, slow = 0) => { const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz) || 1, k = slow ? Math.min(1, d / slow) : 1; return { wx: (dx / d) * k, wz: (dz / d) * k }; };

/** The end of a period: a short break, then on, or a last look at the board. */
function buzzer(s) {
  const level = s.goals[0] === s.goals[1]; s.mark('call', 0, 5, 0, { sound: 'buzzer' }); if (s.extra ? !level : s.period >= s.deal.periods && !level) { s.over = s.time; return; } if (s.birds.length < 2 && s.period >= s.deal.periods) { s.over = s.time; return; }
  s.pause = 6.6; s.free = s.inb = s.tip = null; for (const b of s.birds) { b.aim = b.slam = null; b.fouled = null; } Object.assign(s.ball, { by: -1, mode: 'dead', pts: 0, vx: 0, vz: 0, lob: false }); const was = periodName(s); if (s.period >= s.deal.periods) { s.next = 'extra'; shout(s, 'All square! Overtime', '#ffd21f', 3); } else { s.next = 'on'; shout(s, `End of the ${was.replace(/^Quarter (\d)/, (_, n) => ['', '1st', '2nd', '3rd'][n] + ' quarter')}`, '#ffd21f', 3); }
}
function resume(s) {
  s.fouls = [0, 0]; s.shot = s.long; if (s.next === 'extra') { s.period++; s.extra = true; s.clock = Math.min(60, s.deal.secs); tipOff(s, 0.6); shout(s, 'Next basket wins!', '#ffd21f', 1.8); return; }
  s.period++; s.clock = s.deal.secs; lineUp(s, 3); const team = s.period === 4 ? 1 - s.arrow : s.arrow; Object.assign(s.ball, { x: 0, y: 1, z: CZ, vx: 0, vy: 0, vz: 0 }); inbound(s, team, 0, CZ + 0.9, 0, -1);
}

export const hoops = {
  name: 'Flamingsketball', versus: true, teams: true, blurb: 'Full-court basketball with a ball that tends to catch fire. Win the tip, let go of a shot at the top of your jump, run at the hoop to dunk, and lob one up for a friend.', keys: ['move', 'sprint', 'shoot', 'passBall', 'jumpBall', 'dribble', 'lob', 'guard', 'charge'], sprint: { secs: 3.2, more: 0.38 }, helps: ['speed', 'jump', 'reach', 'steady', 'turn', 'dash', 'tank', 'recharge'], unit: 'pts',
  camera: { y: 20, z: 20, fov: 42 }, free: true, biome: 'concrete', style: 'liquid', time: 600, deal: DEAL,
  /** A match as it was set up. */
  variant(x) { const deal = { ...DEAL, ...x?.deal }; return { ...hoops, deal, time: 240 + deal.secs * deal.periods * 3.2, ...(deal.size > 3 ? { squad: deal.size * 2 } : {}) }; },
  input: buttons,
  /** The camera leans after the ball and moves in when a side sets up at one end. */
  eye: (s) => { const x = clamp(s.ball.x, -13.5, 13.5), n = Math.abs(x) / 13.5; return { p: [x * 0.52, 14.4 - n * 1.4, -20.6 + n * 1.6], l: [x * 0.66, 2.3, 0.3], fov: 44, rate: 2.6 }; },
  init(s) {
    const D = (s.deal = { ...DEAL, ...s.game.deal }); Object.assign(s, { goals: [0, 0], lines: [[], []], fouls: [0, 0], side: -1, long: D.secs >= 100 ? 24 : SHOT, call: null, madeAt: -9, extra: false, late: 0, period: 1, clock: D.secs, pause: 0, next: '', over: 0, free: null, out: false, arrow: 0, reel: null, ball: newBall(0, 0) }); s.shot = s.long; s.clubs = D.clubs.map((id) => CLUBS[id] ?? CLUBS.stilts);
    const most = Math.ceil(s.birds.length / 2), n = [0, 0], put = (b, t) => { b.team = n[t] < most ? t : 1 - t; n[b.team]++; }; s.birds.forEach((b, i) => { b.team = i % 2; }); if (D.sides === 'together' && s.birds.some((b) => b.human < 0)) { for (const b of s.birds) if (b.human >= 0) put(b, 0); for (const b of s.birds) if (b.human < 0) put(b, n[0] < most ? 0 : 1); }
    s.birds.forEach((b) => { b.color = s.clubs[b.team].color; Object.assign(b, { blocks: 0, reb: 0, ast: 0, stl: 0, tov: 0, fouls: 0, fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, plus: 0, heat: 0, fouled: null, over: false }); readyBird(b); const R = rating(b); b.ovr = R.n; b.type = R.type; }); tipOff(s);
  },
  floor: () => 0, walls: fence,
  feel(s, b) {
    if (s.pause > 0) return { max: 0.35, jump: false, dash: false, run: false }; if (s.free) { const h = COURT.hoops[s.birds[s.free.by].team]; return { max: 0, jump: false, dash: false, run: false, face: Math.atan2(h.x - b.x, h.z - b.z) }; }
    if (s.inb?.by === b.id) return { jump: false, dash: false, run: false }; if (s.tip?.ids.includes(b.id)) return { dash: false, run: false, face: b.team ? -Math.PI / 2 : Math.PI / 2 };
    const w = b.inp ?? {}, H = s.ball.by >= 0 ? s.birds[s.ball.by] : null, g = gait(s, COURT, b); return b.human >= 0 && H && H !== b && H.team === b.team && !w.up && !w.keys ? { ...g, jump: false } : b.fire > 0 ? { ...g, max: (g.max ?? 1) * 1.06 } : g;   // Cross asks for the ball while a friend has it
  },
  /** A dash knocks the ball loose, but not off somebody who is shooting: that is a foul. */
  touch(s, a, b, da, db) { if (s.pause > 0 || s.free || s.inb || s.tip) return; for (const [p, q, hit] of [[a, b, da], [b, a, db]]) if (hit && p.team !== q.team && carries(s, q) && q.stun > 0) { if (q.aim || q.slam) return COURT.foul(s, p, q, 'shot'); if (s.rng.chance(0.3)) return COURT.foul(s, p, q, 'reach'); q.tov++; lose(s, q, p.dashX * 6, 6, p.dashZ * 6); q.streak = 0; } },
  foresee(s, b, p, dt) { const inp = (b.inp = s.steer(b, s.read(p))); if (!b.slam && !s.free) s.move(b, inp.wx, inp.wz, inp, dt); },
  step(s, dt) {
    const o = s.ball; if (s.over) { ballStep(s, COURT, dt); return; } if (s.pause > 0) { rest(s, dt); if ((s.pause -= dt) <= 0) resume(s); return; } if (s.free) return freeStep(s, dt);
    if (s.tip || s.inb) { rest(s, dt); return s.tip ? tipStep(s, dt) : inboundStep(s, dt); }
    for (const b of s.birds) if (!b.out) { handle(s, COURT, b, b.inp ?? {}); if (s.free || s.inb) return; } ballStep(s, COURT, dt); if (s.free || s.inb) return;
    const F = o.last >= 0 ? s.birds[o.last] : null; if (F?.fouled && o.mode !== 'shot') { const q = F.fouled; F.fouled = null; if (o.mode === 'net') { shout(s, 'And one!', F.color, 1.6); return freeThrows(s, F, 1); } F.fga--; if (q.pts === 3) F.tpa--; return freeThrows(s, F, q.pts); }
    if (s.out) { s.out = false; if (o.mode === 'loose') return outOfPlay(s); }
    if (o.mode === 'net') { if (s.extra) { if (s.goals[0] !== s.goals[1]) s.over = s.time; return; } if (s.clock <= 0) { if (o.t > 0.7) buzzer(s); return; } if (o.t > 0.7) { const h = COURT.hoops[o.hoop]; return inbound(s, 1 - o.hoop, h.dx * (CX + 0.95), o.last % 2 ? 3.4 : -3.4, -h.dx, 0); } return; }   // the clock waits for a dead ball
    if (s.clock > 0) { s.clock = Math.max(0, s.clock - dt); if (s.clock <= 0) s.late = 0; }
    if (s.clock <= 0) { const live = o.mode === 'shot' || o.lob || (o.by >= 0 && (s.birds[o.by].aim || s.birds[o.by].slam)); if (live && (s.late += dt) < 4) return; if (s.extra && s.goals[0] === s.goals[1]) { s.clock = 30; return; } return buzzer(s); }
    if (o.by >= 0 && !s.birds[o.by].aim && !s.birds[o.by].slam && (s.shot -= dt) <= 0) { const b = s.birds[o.by], k = b.z >= 0 ? 1 : -1; b.tov++; lose(s, b, 0, 3, 0); shout(s, 'Shot clock!', '#ff9a8a'); s.mark('call', b.x, 2, b.z, { sound: 'whistle' }); return inbound(s, 1 - b.team, clamp(b.x, -CX + 3, CX - 3), k * (CZ + 0.9), 0, -k); }
  },
  over: (s) => s.over > 0 && s.time - s.over > 0.8, worth: (s, b) => s.goals[b.team],
  /** The box score, for the results and the breaks. */
  card: (s, b) => `${b.pts} pts, ${b.reb} reb, ${b.ast} ast`,
  sheet(s) {
    const of = (m, a) => `${m}/${a}`, line = (b) => [b.name, b.pts, b.reb, b.ast, b.stl, b.blocks, of(b.fgm, b.fga), of(b.tpm, b.tpa), of(b.ftm, b.fta), b.tov]; return [0, 1].map((t) => { const L = s.birds.filter((b) => b.team === t).sort((p, q) => q.pts - p.pts || q.reb - p.reb), sum = (k) => L.reduce((n, b) => n + b[k], 0);
      return { title: `${s.clubs[t].name}: ${s.goals[t]}`, color: s.clubs[t].color, heads: ['', 'Pts', 'Reb', 'Ast', 'Stl', 'Blk', 'Shots', '3s', 'Free', 'Lost'], rows: [...L.map((b) => ({ me: b.human >= 0, cells: line(b) })), { sum: true, cells: ['Team', s.goals[t], sum('reb'), sum('ast'), sum('stl'), sum('blocks'), of(sum('fgm'), sum('fga')), of(sum('tpm'), sum('tpa')), of(sum('ftm'), sum('fta')), sum('tov')] }] }; });
  },
  /** Best of the match so far, by the usual rough sum. */
  star: (s) => [...s.birds].sort((a, b) => b.pts + b.reb * 1.2 + b.ast * 1.5 + b.stl * 2 + b.blocks * 2 - b.tov - (a.pts + a.reb * 1.2 + a.ast * 1.5 + a.stl * 2 + a.blocks * 2 - a.tov) || a.id - b.id)[0],
  /** Runs every tick for rivals: letting go of a shot needs better timing than thinking a few times a second allows. */
  live(s, b) {
    const rel = b.mind.rel ?? 0; if (s.tip) return { jump: s.tip.ids.includes(b.id) && s.tip.t > b.mind.tip }; if (s.free) return { shoot: s.free.by === b.id && s.free.st === 'set' && s.free.t > 0.7 + (b.id % 4) * 0.12 && (!b.aim || b.aim.t < FREE + rel) };
    if (b.aim) return { shoot: b.aim.t < b.aim.best + rel, wx: b.aim.kind === 'layup' ? b.mind.inp.wx : 0, wz: b.aim.kind === 'layup' ? b.mind.inp.wz : 0 }; if (b.slam) return { shoot: true };
    if (b.oop > 0 && s.ball.lob && s.ball.to === b.id) { const h = COURT.hoops[b.team]; return go(b, h.x - h.dx * 1.6, h.z, 1); } return null;
  },
  bot(s, b) {
    const o = s.ball, M = b.mind, h = COURT.hoops[b.team], home = COURT.hoops[1 - b.team], side = h.dx, mates = own(s, b), foes = other(s, b), k = b.skill, R = s.rng, still = { wx: 0, wz: 0 };
    if (s.free) return hoops.live(s, b); if (s.pause > 0 || s.over) return still; if (s.tip) return s.tip.ids.includes(b.id) ? still : { ...still };
    if (s.inb?.team === b.team) {
      const I = s.inb; if (I.by === b.id) { if (!I.set || I.t < 0.5) return still; const m = mates.map((q) => { const f = s.nearest(q, foes); return { q, v: Math.min(5, f ? f.d : 5) - hyp(q.x - b.x, q.z - b.z) * 0.12 - (lane(b, q, foes) < 1.3 ? 3 : 0) + (q.wants > 0 ? 2 : 0) }; }).sort((p, q) => q.v - p.v)[0]; return m && (m.v > 1.2 || I.t > 2) ? { ...go(b, m.q.x, m.q.z), pass: true } : still; }
      const i = [b, ...mates].filter((q) => q.id !== I.by).sort((p, q) => p.id - q.id).indexOf(b), sway = Math.sin(s.time * 1.6 + i * 2) * 1.6; return I.nx ? go(b, I.x + I.nx * (6 + i * 3), (i % 2 ? -1 : 1) * I.z * 0.9 + sway, 1) : go(b, clamp(I.x + (i % 2 ? -5 - i : 5 + i) + sway, -CX + 2, CX - 2), I.z + I.nz * (5 + (i % 3)), 1);
    }
    if (o.by === b.id) {
      if (b.aim || b.slam) return { ...hoops.live(s, b) }; const d = flat(b, h), f = s.nearest(b, foes), open = f ? f.d : 9, hurry = s.shot < 2.2 || (s.clock > 0 && s.clock < 1.2), up = { ...go(b, h.x, h.z), shoot: true }; M.rel = bell(R) * (0.3 - 0.2 * k); const ask = mates.find((m) => m.wants > 0 && m.human >= 0); if (ask && R.chance(0.75)) return { ...go(b, ask.x, ask.z), pass: true };
      if (d < slamRange(b) - 0.2) return up; if (d < 3.6 && (open > 1.4 || R.chance(0.35))) return up;
      if (d < ARC + 1.8 && (hurry || (open > 2.2 && R.chance(d > ARC ? 0.34 + 0.2 * k : d > 6 ? 0.1 : 0.2)))) { if (!hurry && open < 3 && b.fake <= 0 && R.chance(0.12)) M.rel = -9; return up; } if (hurry && d < 20) return up;   // now and then only a fake
      const cutter = mates.find((m) => flat(m, h) < 5.5 && (m.vx * h.dx > 1.5 || M.lob) && (s.nearest(m, foes)?.d ?? 9) > 1.6); if (cutter && d > 5 && R.chance(0.1 + 0.25 * k)) return { ...go(b, cutter.x, cutter.z), lob: true };
      const best = mates.map((m) => { const q = s.nearest(m, foes); return { m, v: Math.min(5, q ? q.d : 5) - flat(m, h) * 0.22 - (lane(b, m, foes) < 1.3 ? 2 + 2 * k : 0) }; }).sort((p, q) => q.v - p.v)[0], mine = Math.min(5, open) - d * 0.22; if (best && ((open < 2.4 && R.chance(0.16 + 0.3 * k)) || best.v > mine + 2.6) && best.v > mine - 0.6 && R.chance(0.5)) return { ...go(b, best.m.x, best.m.z), pass: true };
      const w = go(b, h.x - side * 0.8, h.z); if (f && open < 4.5 && (f.o.x - b.x) * w.wx + (f.o.z - b.z) * w.wz > 0) { const turn = (f.o.x - b.x) * w.wz - (f.o.z - b.z) * w.wx > 0 ? -1 : 1, g = 0.95 * (1 - open / 6); return { wx: w.wx + w.wz * turn * g, wz: w.wz - w.wx * turn * g, turn: open < 2.8 && R.chance(0.12 + 0.3 * k) }; } return w;
    }
    const holder = s.inb ? s.birds[s.inb.by] : o.by >= 0 ? s.birds[o.by] : null;
    if (!holder) {
      if (o.mode === 'pass' && o.to === b.id) return go(b, o.x + o.vx * 0.3, o.z + o.vz * 0.3); const T = o.y > 2.5 ? clamp((o.vy + Math.sqrt(Math.max(0, o.vy * o.vy + 2 * GB * (o.y - 2)))) / GB, 0, 1.2) : 0.12, lx = clamp(o.x + o.vx * T, -CX + 0.8, CX - 0.8), lz = clamp(o.z + o.vz * T, -CZ + 0.8, CZ - 0.8), close = [b, ...mates].sort((p, q) => hyp(p.x - lx, p.z - lz) - hyp(q.x - lx, q.z - lz)), near = close[0] === b || (s.deal.size > 3 && o.mode !== 'pass' && close[1] === b);
      if (o.mode === 'shot' && o.t < 0.35 && o.last >= 0 && s.birds[o.last].team !== b.team) return { ...go(b, o.x, o.z), jump: hyp(o.x - b.x, o.z - b.z) < 2.6 && R.chance(0.2 + 0.5 * k) };
      if (near) return { ...go(b, lx, lz), jump: o.y > 3.6 && o.vy < 0 && hyp(o.x - b.x, o.z - b.z) < 1.8 && R.chance(k) }; return spot(o.mode === 'shot' && o.last >= 0 && s.birds[o.last].team !== b.team);
    }
    return holder.team === b.team ? spot() : guard();
    /** Room to receive a pass: wide on either side and in the corners, with a cut to the hoop now and then. */
    function spot(back = false) {
      const i = mates.concat(b).sort((p, q) => p.id - q.id).filter((m) => m !== holder).indexOf(b), z = [5.6, -5.6, 7.7, -7.7, 0][i], out = [6.6, 7.6, 1.2, 1.2, 8.6][i]; if (back) return go(b, home.x - home.dx * 5, z * 0.4, 1.5); if (M.cut > s.time) return go(b, h.x - side * 1.5, h.z, 0.5); if (R.chance(0.03 + 0.04 * k)) M.cut = s.time + 1.1; const f = s.nearest(b, foes), dodge = f && f.d < 2.5 ? Math.sin(s.time * 0.9 + b.id) * 2.5 : 0; return go(b, h.x - side * out + dodge, clamp(z + dodge * 0.5, -CZ + 1.2, CZ - 1.2), 1.2);
    }
    function guard() {
      if (s.inb) foes.splice(foes.indexOf(holder), 1); if (!foes.length) return go(b, home.x - home.dx * 5, 0, 1); const mark = foes.sort((p, q) => p.id - q.id)[[b, ...mates].sort((p, q) => p.id - q.id).indexOf(b) % foes.length], near = !s.inb && [b, ...mates].sort((p, q) => hyp(p.x - holder.x, p.z - holder.z) - hyp(q.x - holder.x, q.z - holder.z))[0] === b, m = near ? holder : mark === holder ? foes.find((q) => q !== holder) ?? holder : mark, dh = flat(m, home) || 1, gap = m === holder ? 1.5 + (1 - k) * 0.8 : Math.min(3.4, dh * 0.35), ux = (home.x - m.x) / dh, uz = (home.z - m.z) / dh, lead = 0.12 + 0.12 * k, d = hyp(m.x - b.x, m.z - b.z), w = go(b, m.x + m.vx * lead + ux * gap, m.z + m.vz * lead + uz * gap, 0.8);
      if (m === holder) { if ((m.aim || m.slam || (m.fake > 0.2 && R.chance(0.7 - 0.5 * k))) && d < 3.2) return { ...go(b, m.x, m.z), jump: R.chance(0.15 + 0.55 * k) }; return { ...w, guard: d < 3 && dh < 11 && k > 0.4, steal: d < 2.3 && !b.press.steal && R.chance(0.03 + 0.06 * k), dash: d < 2.8 && d > 1.4 && m.safe <= 0 && !m.aim && R.chance(0.01 + 0.04 * k) }; } return w;
    }
  },
};
