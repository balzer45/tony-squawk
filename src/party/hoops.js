// Flamingsketball. The first half is the ball itself: carrying, passing, stealing, shooting, dunking and blocking. The hangouts' courts use it too. The second half is the party game.
//   K, a court: { hoops: [{ x, z, dx, dz }] (d points from the court to the board), arc, keep(o), hoop(s,b), foes(s,b), mates(s,b), score(s,b,points,how), got(s,b), miss(s) }
import { clamp, wrapAngle } from '../core/math.js';
import { TEAMS } from './teams.js';

const hyp = Math.hypot, LIFT = 9.6, PULL = 26, GB = 20;   // LIFT and PULL match JUMP and G in PartySim
export const RIM = 5, HOLE = 0.62, BALL = 0.44, ARC = 7.4;
export const newBall = (x, z) => ({ x, y: BALL, z, vx: 0, vy: 0, vz: 0, mode: 'loose', t: 0, by: -1, last: -1, to: -1, pts: 0, how: '', hoop: 0, roll: 0 });
export const readyBird = (b) => Object.assign(b, { aim: null, slam: null, grab: 0, swipe: 0, streak: 0, best: 0, pts: 0, lift: false, tapped: false, grade: null });
export const hot = (b) => b.streak >= 3;
export const carries = (s, b) => s.ball.by === b.id;
const flat = (b, h) => hyp(h.x - b.x, h.z - b.z), face = (b, h) => Math.atan2(h.x - b.x, h.z - b.z);
/** How far out a jump turns into a dunk. A run-up helps. */
export const slamRange = (b) => 2.5 * b.S.jump ** 0.6 + (b.speed > 6 ? 1.1 : 0);
/** The moment of a perfect release, and how far either side of it still counts. */
export const peak = (b) => (LIFT * Math.sqrt(b.S.jump)) / PULL;
export const sweet = (b) => 0.05 * b.S.steady * (hot(b) ? 1.6 : 1);
const note = (b, text, color) => { b.grade = { text, color, t: 0.9 }; };

export function give(s, K, b) { const o = s.ball; Object.assign(o, { by: b.id, last: b.id, mode: 'held', t: 0, to: -1, pts: 0 }); b.aim = b.slam = null; b.lift = !b.grounded; s.tell(b, 'grab'); K.got?.(s, b); }
export function lose(s, b, vx = 0, vy = 5, vz = 0) { const o = s.ball; Object.assign(o, { by: -1, mode: 'loose', t: 0, vx, vy, vz, pts: 0 }); o.y = Math.max(o.y, b.y + 1.2); b.aim = b.slam = null; b.grab = 0.75; }
/** How closely somebody is guarding a shot, 0 to 1. */
function crowdedBy(s, K, b) { let c = 0; for (const f of K.foes(s, b)) { const d = hyp(f.x - b.x, f.z - b.z); if (d < 3.2) c = Math.max(c, (1 - d / 3.2) * (f.grounded ? 0.75 : 1.2)); } return Math.min(1, c); }

function release(s, K, b) {
  const o = s.ball, h = K.hoops[o.hoop], d = flat(b, h), off = b.aim.t - b.aim.best, c = crowdedBy(s, K, b), clean = Math.abs(off) < sweet(b) * (1 - 0.45 * c) && d < K.arc + 6;
  const miss = clean ? 0 : (clamp(Math.abs(off) / 0.13, 0.5, 1.8) * (0.5 + 0.05 * d) + c * 0.3) * s.rng.range(0.45, 1.25), a = s.rng.range(0, 6.283), T = 0.72 + d * 0.045, tx = h.x + Math.sin(a) * miss, tz = h.z + Math.cos(a) * miss, y = b.y + 4.4;
  Object.assign(o, { by: -1, last: b.id, mode: 'shot', t: 0, y, x: b.x + Math.sin(b.psi) * 0.4, z: b.z + Math.cos(b.psi) * 0.4, pts: d > K.arc ? 3 : 2, how: clean ? 'clean' : '' }); o.vx = (tx - o.x) / T; o.vz = (tz - o.z) / T; o.vy = (RIM - y + 0.5 * GB * T * T) / T; b.aim = null; b.grab = 0.35;
  note(b, clean ? 'Perfect!' : c > 0.55 ? 'Guarded' : off < 0 ? 'Early' : 'Late', clean ? '#7ff5c0' : c > 0.55 ? '#ff9a8a' : '#ffe9a8'); s.tell(b, 'toss');
}
function pass(s, K, b, inp) {
  const o = s.ball, L = K.mates(s, b).filter((m) => m.stun <= 0 && !m.out); if (!L.length) return false; const w = hyp(inp.wx, inp.wz), ux = w > 0.3 ? inp.wx / w : Math.sin(b.psi), uz = w > 0.3 ? inp.wz / w : Math.cos(b.psi);
  const m = L.map((q) => { const dx = q.x - b.x, dz = q.z - b.z, d = hyp(dx, dz) || 1; return { q, k: (dx * ux + dz * uz) / d - d * 0.012 }; }).sort((p, q) => q.k - p.k)[0].q, d = hyp(m.x - b.x, m.z - b.z), T = clamp(d / 19, 0.22, 1.1);
  Object.assign(o, { by: -1, last: b.id, mode: 'pass', to: m.id, t: 0, pts: 0, x: b.x + ux * 0.6, z: b.z + uz * 0.6, y: b.y + 2.4 }); o.vx = (m.x + m.vx * T * 0.8 - o.x) / T; o.vz = (m.z + m.vz * T * 0.8 - o.z) / T; o.vy = (m.y + 2.3 - o.y + 0.5 * GB * T * T) / T; b.aim = null; b.grab = 0.45; b.psi = Math.atan2(ux, uz); s.tell(b, 'swing', {}); return true;
}
function swipe(s, K, b) {
  if (b.swipe > 0 || b.stun > 0) return; const o = s.ball, v = o.by >= 0 ? s.birds[o.by] : null; b.swipe = 0.75; b.reachAt = s.time; s.tell(b, 'swing', {}); if (!v || v === b || v.slam || v.safe > 0 || !K.foes(s, b).includes(v) || hyp(v.x - b.x, v.z - b.z) > 2.3 * b.S.reach ** 0.5) return;
  const toward = Math.cos(wrapAngle(Math.atan2(b.x - v.x, b.z - v.z) - v.psi)); if (!s.rng.chance(clamp((0.3 + 0.12 * toward) * b.S.reach / v.S.steady, 0.05, 0.75))) return;
  v.grab = 0.9; v.aim = null; note(b, 'Stolen!', '#7ff5c0'); s.mark('pow', o.x, o.y, o.z, { color: b.color }); s.tell(v, 'bump', { force: 0.4 }); give(s, K, b); b.safe = 0.5;
}
function swat(s, K, f, b) { const a = Math.atan2(b.x - f.x, b.z - f.z) + s.rng.range(-0.6, 0.6), o = s.ball; Object.assign(o, { by: -1, mode: 'loose', t: 0, pts: 0, to: -1, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, vy: 3 }); b.streak = 0; b.aim = b.slam = null; b.grab = 0.6; note(f, 'Blocked!', '#7ff5c0'); s.mark('pow', o.x, o.y, o.z, { color: f.color, sound: 'swat' }); s.tell(f, 'bump', { force: 0.7 }); K.block?.(s, f, b); }

/** The buttons, once per bird and step, before it moves. Returns true if a press was used up. */
export function handle(s, K, b, inp) {
  const tap = !!(inp.sq || inp.fire), hit = tap && !b.tapped; b.tapped = tap; if (!hit) return false; if (carries(s, b)) return !b.slam && pass(s, K, b, inp); swipe(s, K, b); return true;
}
/** Walking with the ball, and lining up a shot. */
export function gait(s, K, b) { if (!carries(s, b)) return {}; if (b.aim) return { max: 0.45, dash: false, run: false, face: face(b, K.hoops[s.ball.hoop]) }; return { max: 0.92 }; }

export function ballStep(s, K, dt) {
  const o = s.ball, H = o.by >= 0 ? s.birds[o.by] : null; o.t += dt; for (const b of s.birds) { b.grab = Math.max(0, b.grab - dt); b.swipe = Math.max(0, b.swipe - dt); if (b.grade && (b.grade.t -= dt) <= 0) b.grade = null; if (b.grounded) b.lift = false; }
  if (H) {
    if (H.stun > 0 || H.out) { lose(s, H, H.vx * 0.5 + s.rng.range(-3, 3), 6, H.vz * 0.5 + s.rng.range(-3, 3)); return; }
    o.hoop = K.hoop(s, H); const h = K.hoops[o.hoop], inp = H.inp ?? {}, up = !H.grounded && !!inp.jump && H.vy > 0;
    if (H.slam) return slam(s, K, H, h, dt);
    if (!H.aim && up && !H.lift) { if (flat(H, h) < slamRange(H)) return leap(s, K, H, h); H.aim = { t: 0, best: peak(H) }; }
    else if (H.lift && !H.grounded && flat(H, h) < 2.9 && inp.jump) return leap(s, K, H, h);   // caught in the air by the hoop: straight in
    const fx = Math.sin(H.psi), fz = Math.cos(H.psi); if (H.aim) { H.aim.t += dt; o.x = H.x + fx * 0.4; o.z = H.z + fz * 0.4; o.y = H.y + 4; if (!inp.jump || H.grounded || H.aim.t > H.aim.best + 0.4) release(s, K, H); return; }
    const p = Math.cos(o.t * 6.9), low = Math.abs(p); if (H.grounded && o.p !== undefined && Math.sign(p) !== Math.sign(o.p)) s.tell(H, 'dribble'); o.p = p; o.x = H.x + fx * 0.95 - fz * 0.55; o.z = H.z + fz * 0.95 + fx * 0.55; o.y = H.y + BALL + (H.grounded ? 1.35 * low : 1.5); return;
  }
  if (o.mode === 'net') { const h = K.hoops[o.hoop]; o.x += (h.x - o.x) * Math.min(1, 14 * dt); o.z += (h.z - o.z) * Math.min(1, 14 * dt); o.vy = Math.max(o.vy - GB * dt, o.y > RIM - 1.3 ? -5 : -20); o.y += o.vy * dt; if (o.y < BALL) { o.y = BALL; o.vy = o.vy < -2 ? -o.vy * 0.6 : 0; } if (o.t > 0.85) { o.mode = 'loose'; o.t = 0; o.vx = -h.dx * 1.5; o.vz = -h.dz * 1.5; } return; }
  const was = o.y; o.vy -= GB * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.roll += hyp(o.vx, o.vz) * dt; if (o.y < BALL) { o.y = BALL; const f = o.vy < -2; o.vy = f ? -o.vy * 0.7 : 0; if (f) s.mark('thud', o.x, o.y, o.z, { sound: 'thud', q: clamp(-was, 0, 1) }); o.vx *= f ? 0.86 : 1 - 0.9 * dt; o.vz *= f ? 0.86 : 1 - 0.9 * dt; o.pts = 0; if (o.mode === 'shot') { o.mode = 'loose'; missed(s, K); } else if (o.mode === 'pass') o.mode = 'loose'; } K.keep(o);
  K.hoops.forEach((h, i) => {
    const x = o.x - h.x, z = o.z - h.z, on = x * h.dx + z * h.dz, off = x * h.dz - z * h.dx, v = o.vx * h.dx + o.vz * h.dz, d = hyp(x, z);
    if (on > 0.9 - BALL && on < 1.4 && Math.abs(off) < 1.7 && o.y > RIM - 0.3 && o.y < RIM + 2.6 && v > 0) { const k = v * 1.45, b = on - (0.9 - BALL); o.vx -= h.dx * k; o.vz -= h.dz * k; o.x -= h.dx * b; o.z -= h.dz * b; s.mark('thud', o.x, o.y, o.z, { sound: 'board' }); }
    if (was >= RIM && o.y < RIM && d < 1.25) {
      if (d < HOLE && o.pts && i === o.hoop) return scored(s, K, o.pts, o.how); if (d < HOLE * 0.8 && !o.pts) return;
      const a = d > 0.05 ? Math.atan2(x, z) : s.rng.range(0, 6.283), k = s.rng.range(1.6, 4.6); o.y = RIM; o.vx = Math.sin(a) * k; o.vz = Math.cos(a) * k; o.vy = s.rng.range(3.5, 6.5); s.mark('spark', o.x, o.y, o.z, { sound: 'clank' }); if (o.mode === 'shot') { o.mode = 'loose'; missed(s, K); }
    }
  });
  if (o.mode === 'net') return;
  if (o.mode === 'shot' && o.t < 0.42 && o.last >= 0) { const b = s.birds[o.last]; for (const f of K.foes(s, b)) if (!f.grounded && f.y > 0.5 && f.stun <= 0 && hyp(f.x - o.x, f.z - o.z) < 1.4 * f.S.reach ** 0.5 && o.y < f.y + 4.7 * f.S.reach ** 0.3) return swat(s, K, f, b); }
  if (o.mode === 'shot' && (o.vy > 0 || o.y > RIM - 0.4)) return;
  let best = null, bd = 9; for (const b of s.birds) { if (b.out || b.stun > 0 || b.grab > 0 || b.slam || b.talk || b.rod) continue; const mine = o.mode === 'pass' && o.to === b.id, d = hyp(o.x - b.x, o.z - b.z); if (o.mode === 'pass' && !mine && o.t < 0.08) continue; if (d < (mine ? 1.9 : o.mode === 'pass' ? 1 : 1.35) * b.S.reach ** 0.5 && o.y < b.y + 4 && o.y > b.y - 0.6 && d < bd) { bd = d; best = b; } }
  if (best) give(s, K, best);
}
function missed(s, K) { const b = s.birds[s.ball.last]; if (b) b.streak = 0; K.miss?.(s, b); }
function scored(s, K, pts, how) {
  const o = s.ball, b = s.birds[o.last], h = K.hoops[o.hoop]; Object.assign(o, { mode: 'net', by: -1, t: 0, vx: 0, vz: 0, vy: -5, pts: 0 }); b.streak++; b.best = Math.max(b.best, b.streak); b.pts += pts; s.mark('ring', h.x, RIM - 0.6, h.z, { color: b.color, sound: how === 'slam' ? 'slam' : 'swish' }); if (b.streak === 3) note(b, 'On fire!', '#ff9a3d'); K.score(s, b, pts, how);
}
function leap(s, K, b, h) { b.aim = null; b.slam = { t: 0, x: b.x, y: b.y, z: b.z, T: clamp(0.34 + flat(b, h) * 0.05, 0.36, 0.7), tried: 0 }; b.dashT = 0; s.tell(b, 'dash'); }
function slam(s, K, b, h, dt) {
  const q = b.slam, o = s.ball; q.t += dt; const u = Math.min(1, q.t / q.T), a = face(b, h), tx = h.x - h.dx * 1.05, tz = h.z - h.dz * 1.05, top = RIM - 3.1; b.x = q.x + (tx - q.x) * u; b.z = q.z + (tz - q.z) * u; b.y = q.y + (top - q.y) * u + Math.sin(u * Math.PI) * 1.1; b.vx = b.vz = b.vy = 0; b.grounded = false; b.psi += wrapAngle((u > 0.8 ? Math.atan2(h.dx, h.dz) : a) - b.psi) * Math.min(1, 18 * dt);
  o.x = b.x + Math.sin(b.psi) * 0.5; o.z = b.z + Math.cos(b.psi) * 0.5; o.y = b.y + 4.5;
  if (u > 0.4 && u < 0.95) for (const f of K.foes(s, b)) if (!f.grounded && f.y > 0.5 && !(q.tried & (1 << f.id)) && hyp(f.x - b.x, f.z - b.z) < 2.1) { q.tried |= 1 << f.id; if (s.rng.chance(clamp(0.4 * f.S.steady * f.S.reach / b.S.steady / b.S.dash, 0.1, 0.8))) return swat(s, K, f, b); }
  if (u >= 1) { o.last = b.id; o.x = h.x; o.z = h.z; o.y = RIM - 0.1; b.slam = null; b.vy = -1; b.grab = 0.4; s.mark('pow', h.x, RIM, h.z, { color: b.color }); s.tell(b, 'thwack', { force: 1 }); scored(s, K, 2, 'slam'); }
}

// ---------- the party game: three a side, full court
export const HX = 14, CX = 16.4, CZ = 9, SHOT = 14;
const other = (s, b) => s.birds.filter((q) => q.team !== b.team), own = (s, b) => s.birds.filter((q) => q.team === b.team && q !== b);
const shout = (s, text, color, secs = 1.5) => { s.call = { text, color, until: s.time + secs }; };
/** The start of play, and of overtime: one bird from each side at center court, the ball straight up between them. Jump as it comes down. */
function tipOff(s, wait = 0) {
  const by = [0, 1].map((t) => s.birds.filter((b) => b.team === t)); by.forEach((L, t) => { const k = t ? 1 : -1; L.forEach((b, i) => { s.spawnAt(b, k * [1.25, 5, 5][i % 3], [0, 4, -4][i % 3], t ? -Math.PI / 2 : Math.PI / 2); b.aim = b.slam = null; b.grab = 0; b.lift = b.outside = false; b.mind.tip = 0.72 + bell(s.rng) * (0.34 - 0.24 * b.skill); }); });
  s.inb = null; s.side = -1; s.shot = SHOT; s.tip = by[0].length && by[1].length ? { t: -wait, up: false, ids: by.map((L) => L[0].id) } : null; Object.assign(s.ball, { x: 0, y: 3, z: 0, vx: 0, vy: 0, vz: 0, by: -1, last: -1, to: -1, mode: s.tip ? 'tip' : 'loose', t: 0, pts: 0 });
}
function tipStep(s, dt) {
  const T = s.tip, o = s.ball; T.t += dt; if (T.t < 0) return; if (!T.up) { T.up = true; o.vy = 13.5; shout(s, 'Tip-off! Jump for it', '#ffd21f', 1.2); } o.vy -= GB * dt; o.y += o.vy * dt; o.roll += dt * 3; if (o.vy > 0) return;
  const up = T.ids.map((i) => s.birds[i]).map((b) => ({ b, h: b.y + 4.3 * b.S.reach ** 0.3 })).filter((q) => !q.b.grounded && q.h >= o.y).sort((p, q) => q.h - p.h);
  if (up.length) { const b = up[0].b, m = own(s, b).sort((p, q) => hyp(p.x, p.z) - hyp(q.x, q.z))[0]; s.tip = null; Object.assign(o, { mode: 'loose', t: 0, last: b.id, vx: (m ? m.x : b.team ? 4 : -4) * 1.5, vz: (m ? m.z : 0) * 1.5, vy: 3 }); for (const i of T.ids) s.birds[i].grab = 0.7; if (!m) b.grab = 0.2; note(b, 'Won the tip!', '#7ff5c0'); s.mark('pow', 0, o.y, 0, { color: b.color, sound: 'swat' }); }
  else if (o.y < 2.4) { s.tip = null; o.mode = 'loose'; o.t = 0; }
}
/** Throwing the ball in from behind a line. (nx, nz) points onto the court. The nearest bird of that side fetches the ball, steps out and passes. */
function inbound(s, team, x, z, nx, nz) {
  const b = s.birds.filter((q) => q.team === team).sort((p, q) => hyp(p.x - x, p.z - z) - hyp(q.x - x, q.z - z))[0]; if (!b) { s.ball.mode = 'loose'; return; }
  b.aim = b.slam = null; b.stun = 0; Object.assign(s.ball, { by: -1, mode: 'dead', to: -1, pts: 0, t: 0 }); s.side = team; s.shot = SHOT; s.inb = { by: b.id, team, x, z, nx, nz, px: b.x, pz: b.z, vx: 0, vz: 0, t: 0, got: false, set: false };
}
function inboundStep(s, dt) {
  const I = s.inb, b = s.birds[I.by], o = s.ball, w = b.inp ?? {}, tap = !!(w.sq || w.fire || w.jump), [gx, gz] = I.got ? [I.x, I.z] : [o.x, o.z], dx = gx - b.x, dz = gz - b.z, d = hyp(dx, dz), v = Math.min(12, d / dt); I.t += dt; b.safe = Math.max(b.safe, 0.3); b.dashT = 0;
  if (o.mode === 'dead') { o.vy -= GB * dt; o.y += o.vy * dt; if (o.y < BALL) { o.y = BALL; o.vy = o.vy < -2 ? -o.vy * 0.6 : 0; } }
  if (!I.set) {
    I.vx = d > 0.05 ? (dx / d) * v : 0; I.vz = d > 0.05 ? (dz / d) * v : 0; I.px = b.x + I.vx * dt; I.pz = b.z + I.vz * dt;
    if (!I.got && (d < 1.4 || I.t > 1.6)) { I.got = true; Object.assign(o, { by: b.id, last: b.id, mode: 'held', t: 0 }); s.tell(b, 'grab'); }
    else if (I.got && (d < 0.2 || I.t > 3)) { I.set = true; I.t = 0; I.px = I.x; I.pz = I.z; I.vx = I.vz = 0; b.tapped = true; b.psi = Math.atan2(I.nx, I.nz); if (own(s, b).length) note(b, 'Pass it in', '#ffd21f'); }
  }
  if (I.got) { o.x = b.x + Math.sin(b.psi) * 0.6; o.z = b.z + Math.cos(b.psi) * 0.6; o.y = b.y + 2.6; } if (!I.set) return;
  b.outside = true; if (!own(s, b).length) { s.inb = null; b.safe = 1.4; o.t = 0; return; }   // nobody to pass to: walk it in
  const hit = tap && !b.tapped; b.tapped = tap; if (!hit && I.t < 4) return; s.inb = null; b.lift = true; if (hyp(w.wx ?? 0, w.wz ?? 0) < 0.3) b.psi = Math.atan2(I.nx, I.nz); pass(s, COURT, b, { wx: w.wx ?? 0, wz: w.wz ?? 0 });
}
/** Birds stay on the court, except while throwing in. Nobody crowds a tip-off or a throw-in. */
function fence(s, b) {
  const I = s.inb, T = s.tip; if (I?.by === b.id) { b.x = I.px; b.z = I.pz; b.vx = I.vx; b.vz = I.vz; return; }
  if (T) { const k = T.ids.indexOf(b.id), d = hyp(b.x, b.z); if (k >= 0) { b.x = k ? 1.25 : -1.25; b.z = b.vx = b.vz = 0; return; } if (d < 3.4) { b.x *= 3.4 / (d || 1); b.z *= 3.4 / (d || 1); } }
  if (I && b.team !== I.team) { const dx = b.x - I.x, dz = b.z - I.z, d = hyp(dx, dz) || 1; if (d < 4) { b.x = I.x + (dx / d) * 4; b.z = I.z + (dz / d) * 4; } }
  const ox = Math.abs(b.x) - (CX - 0.6), oz = Math.abs(b.z) - (CZ - 0.6), most = b.outside ? 0.11 : 9; if (ox <= 0 && oz <= 0) { b.outside = false; return; }   // back over the line after a throw-in, without a jolt
  if (ox > 0) { b.x -= Math.sign(b.x) * Math.min(ox, most); if (!b.outside) b.vx *= -0.3; } if (oz > 0) { b.z -= Math.sign(b.z) * Math.min(oz, most); if (!b.outside) b.vz *= -0.3; }
}
export const COURT = {
  hoops: [{ x: HX, z: 0, dx: 1, dz: 0 }, { x: -HX, z: 0, dx: -1, dz: 0 }], arc: ARC, hoop: (s, b) => b.team, foes: other, mates: own,
  /** The ball bounces back at the lines, except a throw-in on its way onto the court. */
  keep(o) { for (const [p, v, e] of [['x', 'vx', CX - BALL], ['z', 'vz', CZ - BALL]]) if (Math.abs(o[p]) > e) { const out = o[p] * o[v] > 0; if (!out && o.mode === 'pass') continue; o[p] = Math.sign(o[p]) * e; if (out) o[v] *= -0.7; } },
  got(s, b) { if (s.side !== b.team) { s.side = b.team; s.shot = SHOT; } }, miss(s) { s.shot = SHOT; }, block(s, f) { shout(s, `Blocked by ${f.name}!`, TEAMS[f.team]); f.blocks++; },
  score(s, b, pts, how) { s.goals[b.team] += pts; s.side = -1; s.shot = SHOT; s.madeAt = s.time; for (const q of s.birds) { q.score = s.goals[q.team]; if (q.team === b.team) s.tell(q, 'lap', {}); } shout(s, b.streak >= 3 ? `${b.name} is on fire!` : how === 'slam' ? 'Slam dunk!' : pts === 3 ? 'Three!' : 'Good!', b.streak >= 3 ? '#ff9a3d' : TEAMS[b.team]); },
};
const go = (b, x, z, slow = 0) => { const dx = x - b.x, dz = z - b.z, d = hyp(dx, dz) || 1, k = slow ? Math.min(1, d / slow) : 1; return { wx: (dx / d) * k, wz: (dz / d) * k }; }, bell = (rng) => rng.next() + rng.next() + rng.next() - 1.5;

export const hoops = {
  name: 'Flamingsketball', versus: true, teams: true, blurb: 'Two teams, two hoops, one ball that tends to catch fire. Win the tip-off, let go of a shot at the top of your jump, and jump close to the hoop to dunk. First to 21.', keys: ['move', 'sprint', 'shoot', 'passBall', 'charge'], sprint: { secs: 3.2, more: 0.38 }, helps: ['speed', 'jump', 'reach', 'steady', 'dash', 'tank', 'recharge'], unit: 'pts',
  camera: { y: 20, z: 20, fov: 42 }, free: true, biome: 'concrete', style: 'liquid', time: 100,
  /** The camera leans after the ball, so both hoops can stay large. */
  eye: (s) => ({ p: [clamp(s.ball.x, -13, 13) * 0.42, 15.5, -21.5], l: [clamp(s.ball.x, -13, 13) * 0.5, 2.2, 0.4], fov: 44, rate: 2.6 }),
  init(s) { s.goals = [0, 0]; s.side = -1; s.shot = SHOT; s.call = null; s.madeAt = -9; s.extra = false; s.late = 0; s.ball = newBall(0, 0); s.birds.forEach((b, i) => { b.team = i % 2; b.color = TEAMS[b.team]; b.blocks = 0; readyBird(b); }); tipOff(s); },
  floor: () => 0, walls: fence,
  feel: (s, b) => (s.inb?.by === b.id ? { jump: false, dash: false, run: false } : s.tip?.ids.includes(b.id) ? { dash: false, run: false, face: b.team ? -Math.PI / 2 : Math.PI / 2 } : gait(s, COURT, b)),
  /** A dash knocks the ball loose. */
  touch(s, a, b, da, db) { for (const [p, q, hit] of [[a, b, da], [b, a, db]]) if (hit && p.team !== q.team && carries(s, q) && q.stun > 0) { lose(s, q, p.dashX * 6, 6, p.dashZ * 6); q.streak = 0; } },
  foresee(s, b, p, dt) { const inp = (b.inp = s.steer(b, s.read(p))); if (!b.slam) s.move(b, inp.wx, inp.wz, inp, dt); },
  step(s, dt) {
    const o = s.ball; if (s.tip || s.inb || o.mode === 'net') s.limit += dt;   // the clock waits for a dead ball
    if (s.tip || s.inb) { for (const b of s.birds) { b.grab = Math.max(0, b.grab - dt); if (b.grade && (b.grade.t -= dt) <= 0) b.grade = null; } return s.tip ? tipStep(s, dt) : inboundStep(s, dt); }
    for (const b of s.birds) if (!b.out) handle(s, COURT, b, b.inp ?? {}); ballStep(s, COURT, dt);
    if (o.mode === 'net' && o.t > 0.7 && !hoops.over(s, true)) { const h = COURT.hoops[o.hoop]; return inbound(s, 1 - o.hoop, h.dx * (CX + 0.95), o.last % 2 ? 3.4 : -3.4, -h.dx, 0); }
    if (o.by >= 0 && !s.birds[o.by].aim && !s.birds[o.by].slam && (s.shot -= dt) <= 0) { const b = s.birds[o.by], k = b.z >= 0 ? 1 : -1; lose(s, b, 0, 3, 0); shout(s, 'Shot clock!', '#ff9a8a'); return inbound(s, 1 - b.team, clamp(b.x, -CX + 3, CX - 3), k * (CZ + 0.9), 0, -k); }
    if (s.time > s.limit - 2 * dt) { const live = o.mode === 'shot' || (o.pts > 0 && o.y > 1) || (o.by >= 0 && (s.birds[o.by].aim || s.birds[o.by].slam)); if (live && (s.late += dt) < 4) s.limit = s.time + 3 * dt; else if (!s.extra && s.goals[0] === s.goals[1] && s.birds.length > 1) { s.extra = true; s.late = 0; s.limit = s.time + 34; tipOff(s, 1.8); shout(s, 'Overtime! Next basket wins', '#ffd21f', 1.8); } }
  },
  over: (s, soon) => (Math.max(...s.goals) >= 21 || (s.extra && s.goals[0] !== s.goals[1])) && (soon || s.time - s.madeAt > 0.8), worth: (s, b) => s.goals[b.team],
  /** Runs every tick for rivals: letting go of a shot needs better timing than thinking a few times a second allows. */
  live(s, b) { if (s.tip) return { jump: s.tip.ids.includes(b.id) && s.tip.t > b.mind.tip }; return b.aim ? { jump: b.aim.t < b.aim.best + (b.mind.rel ?? 0), wx: 0, wz: 0 } : b.slam ? { jump: true } : null; },
  bot(s, b) {
    const o = s.ball, M = b.mind, h = COURT.hoops[b.team], home = COURT.hoops[1 - b.team], side = h.dx, mates = own(s, b), foes = other(s, b), k = b.skill, R = s.rng;
    if (s.tip) return s.tip.ids.includes(b.id) ? { wx: 0, wz: 0 } : go(b, side * -5, b.id % 4 > 1 ? 4 : -4, 1);
    if (s.inb?.team === b.team) {
      const I = s.inb; if (I.by === b.id) { if (!I.set || I.t < 0.5) return { wx: 0, wz: 0 }; const m = mates.map((q) => { const f = s.nearest(q, foes); return { q, v: Math.min(5, f ? f.d : 5) - hyp(q.x - b.x, q.z - b.z) * 0.12 }; }).sort((p, q) => q.v - p.v)[0]; return m && (m.v > 1.2 || I.t > 2) ? { ...go(b, m.q.x, m.q.z), sq: true } : { wx: 0, wz: 0 }; }
      const i = [b, ...mates].filter((q) => q.id !== I.by).sort((p, q) => p.id - q.id).indexOf(b), sway = Math.sin(s.time * 1.6 + i * 2) * 1.6; return I.nx ? go(b, I.x + I.nx * (6 + i * 3), (i ? -1 : 1) * I.z * 0.9 + sway, 1) : go(b, clamp(I.x + (i ? -5 : 5) + sway, -CX + 2, CX - 2), I.z + I.nz * (5 + i), 1);
    }
    if (o.by === b.id) {
      if (b.aim || b.slam) return hoops.live(s, b); const d = flat(b, h), f = s.nearest(b, foes), open = f ? f.d : 9; M.rel = bell(R) * (0.3 - 0.2 * k);
      if (d < slamRange(b) - 0.2) return { ...go(b, h.x, h.z), jump: true };
      if (d < ARC + 1.8 && (s.shot < 2.2 || (open > 2.2 && R.chance(d > ARC ? 0.16 + 0.12 * k : 0.2)) || s.limit - s.time < 1)) return { ...go(b, h.x, h.z), jump: true };
      const best = mates.map((m) => { const q = s.nearest(m, foes); return { m, v: Math.min(5, q ? q.d : 5) - flat(m, h) * 0.22 }; }).sort((p, q) => q.v - p.v)[0], mine = Math.min(5, open) - d * 0.22; if (best && ((open < 2.4 && R.chance(0.16 + 0.3 * k)) || best.v > mine + 2.4) && R.chance(0.6)) return { ...go(b, best.m.x, best.m.z), sq: true };
      const w = go(b, h.x - side * 0.8, h.z); if (f && open < 4.5 && (f.o.x - b.x) * w.wx + (f.o.z - b.z) * w.wz > 0) { const turn = (f.o.x - b.x) * w.wz - (f.o.z - b.z) * w.wx > 0 ? -1 : 1, g = 0.95 * (1 - open / 6); return { wx: w.wx + w.wz * turn * g, wz: w.wz - w.wx * turn * g, dash: open < 3 && open > 1.9 && R.chance(0.05 + 0.12 * k) }; } return w;
    }
    const holder = s.inb ? s.birds[s.inb.by] : o.by >= 0 ? s.birds[o.by] : null;
    if (!holder) {
      if (o.mode === 'pass' && o.to === b.id) return go(b, o.x + o.vx * 0.3, o.z + o.vz * 0.3); const T = o.y > 2.5 ? clamp((o.vy + Math.sqrt(Math.max(0, o.vy * o.vy + 2 * GB * (o.y - 2)))) / GB, 0, 1.2) : 0.12, lx = clamp(o.x + o.vx * T, -CX + 1, CX - 1), lz = clamp(o.z + o.vz * T, -CZ + 1, CZ - 1), near = [b, ...mates].sort((p, q) => hyp(p.x - lx, p.z - lz) - hyp(q.x - lx, q.z - lz))[0] === b;
      if (o.mode === 'shot' && o.t < 0.35 && o.last >= 0 && s.birds[o.last].team !== b.team) return { ...go(b, o.x, o.z), jump: hyp(o.x - b.x, o.z - b.z) < 2.6 && R.chance(0.2 + 0.5 * k) };
      if (near) return { ...go(b, lx, lz), jump: o.y > 3.6 && o.vy < 0 && hyp(o.x - b.x, o.z - b.z) < 1.8 && R.chance(k) }; return spot(o.mode === 'shot' && o.last >= 0 && s.birds[o.last].team !== b.team);
    }
    return holder.team === b.team ? spot() : guard();
    /** Room to receive a pass: wide on either side, with a cut to the hoop now and then. */
    function spot(back = false) {
      const i = mates.concat(b).sort((p, q) => p.id - q.id).filter((m) => m !== holder).indexOf(b), z = i % 2 ? -5.6 : 5.6; if (back) return go(b, home.x - home.dx * 5, z * 0.4, 1.5); if (M.cut > s.time) return go(b, h.x - side * 1.5, h.z, 0.5); if (R.chance(0.03 + 0.04 * k)) M.cut = s.time + 1.1; const f = s.nearest(b, foes), dodge = f && f.d < 2.5 ? Math.sin(s.time * 0.9 + b.id) * 2.5 : 0; return go(b, h.x - side * (i > 1 ? 9 : 5.5 + i) + dodge, clamp(z + dodge * 0.5, -CZ + 1.2, CZ - 1.2), 1.2);
    }
    function guard() {
      if (s.inb) foes.splice(foes.indexOf(holder), 1); if (!foes.length) return go(b, home.x - home.dx * 5, 0, 1); const mark = foes.sort((p, q) => p.id - q.id)[[b, ...mates].sort((p, q) => p.id - q.id).indexOf(b) % foes.length], near = !s.inb && [b, ...mates].sort((p, q) => hyp(p.x - holder.x, p.z - holder.z) - hyp(q.x - holder.x, q.z - holder.z))[0] === b, m = near ? holder : mark === holder ? foes.find((q) => q !== holder) ?? holder : mark, dh = flat(m, home) || 1, gap = m === holder ? 1.5 + (1 - k) * 0.8 : Math.min(3.4, dh * 0.35), ux = (home.x - m.x) / dh, uz = (home.z - m.z) / dh, lead = 0.12 + 0.12 * k, d = hyp(m.x - b.x, m.z - b.z), w = go(b, m.x + m.vx * lead + ux * gap, m.z + m.vz * lead + uz * gap, 0.8);
      if (m === holder) { if ((m.aim || m.slam) && d < 3.2) return { ...go(b, m.x, m.z), jump: R.chance(0.15 + 0.55 * k) }; return { ...w, sq: d < 2.3 && !b.tapped && R.chance(0.12 + 0.2 * k), dash: d < 2.8 && d > 1.4 && m.safe <= 0 && R.chance(0.02 + 0.07 * k) }; } return w;
    }
  },
};
