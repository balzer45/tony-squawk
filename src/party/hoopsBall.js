// The ball as a thing of its own: a dribble that really falls, bounces and comes back up to the wing, and a ball that jumps off whatever it hits. No rendering.
//   on the ball: ph: 'hand' (the wing is on it, slowing it and pushing it down) or 'air'   ht: how long in this phase   vc: how fast it met the wing   up: it has bounced
//   poke: { by, from, t }: who knocked it away from whom, so that the steal goes to the right bird
import { clamp, wrapAngle } from '../core/math.js';

const hyp = Math.hypot, G = 20, R = 0.44, KEEP = 0.76, MEET = 1.6, TOUCH = 0.15;   // KEEP: how much speed a leather ball has left after the floor
/** Where the wing wants the ball: ahead, out to the side of the hand, and how high it should come up. Somebody close: lower, and on the far side of the body. */
export function carryAt(s, K, H) {
  const v = H.speed, S = Math.sin(H.psi), C = Math.cos(H.psi); let f = 0.82 + clamp((v - 5) * 0.09, 0, 0.5), r = 0.66 * H.hand, h = v > 6.5 ? 1.35 : 1.15, near = null, nd = 3.6; for (const q of K.foes(s, H)) { const d = hyp(q.x - H.x, q.z - H.z); if (d < nd && !q.out) { nd = d; near = q; } }
  if (H.post) { f = -0.1; r = 1.05 * H.hand; h = 0.85; } else if (near) { const k = clamp((3.4 - nd) / 1.2, 0, 1), dx = near.x - H.x, dz = near.z - H.z, ahead = (dx * S + dz * C) / (nd || 1); h -= 0.35 * k; if (ahead > -0.2) { f += (0.22 - f) * k; r += (1.02 * H.hand - r) * k; } }
  return { x: H.x + S * f - C * r, z: H.z + C * f + S * r, h };
}
/** One step of the dribble. Returns true in the instant it hits the floor. */
export function bounceStep(s, K, H, dt) {
  const o = s.ball, P = carryAt(s, K, H), floor = H.y + R; if (!o.ph) { o.ph = 'hand'; o.ht = 0; o.vc = 0; o.vy = 0; o.up = false; }
  if (hyp(P.x - o.x, P.z - o.z) > 2.6) { o.x = P.x; o.z = P.z; o.y = Math.max(o.y, floor); o.ph = 'hand'; o.ht = 0; }   // put somewhere else: the ball comes along
  if (!H.grounded) { o.ph = 'hand'; o.ht = 0; o.vc = 0; const k = Math.min(1, 18 * dt); o.x += (P.x - o.x) * k + H.vx * dt; o.z += (P.z - o.z) * k + H.vz * dt; o.y += (H.y + 1.9 - o.y) * k; o.vy = 0; o.vx = H.vx; o.vz = H.vz; return false; }
  if (o.ph === 'hand') {
    o.ht += dt; const rise = MEET ** 2 + 2 * G * P.h, down = rise / KEEP ** 2, push = Math.sqrt(Math.max(4, down - 2 * G * Math.max(0, o.y - floor))), k = Math.min(1, 20 * dt), n = Math.min(1, dt / Math.max(dt, TOUCH - o.ht + dt)); o.x += (P.x - o.x) * k + H.vx * dt; o.z += (P.z - o.z) * k + H.vz * dt; o.vx = H.vx; o.vz = H.vz;
    o.vy += (-push - o.vy) * n; o.y += o.vy * dt; if (o.ht >= TOUCH || o.y < floor + 0.35) { o.ph = 'air'; o.up = false; o.vy = Math.min(o.vy, -push); } return false;
  }
  const y = Math.max(0, o.y - floor), vd = Math.sqrt(o.vy * o.vy + 2 * G * y), left = o.up ? Math.max(dt, (o.vy - MEET) / G) : Math.max(0, (vd + o.vy) / G) + Math.max(dt, (vd * KEEP - MEET) / G), wx = (P.x - o.x) / left + H.vx, wz = (P.z - o.z) / left + H.vz, gx = wx - o.vx, gz = wz - o.vz, g = hyp(gx, gz), most = 75 * dt, m = g > most ? most / g : 1;
  o.vx += gx * m; o.vz += gz * m; o.vy -= G * dt; o.x += o.vx * dt; o.z += o.vz * dt; o.y += o.vy * dt; o.roll += hyp(o.vx, o.vz) * dt; let thud = false;
  if (o.y < floor) { o.y = floor; o.vy = Math.max(3, -o.vy * KEEP); o.up = true; thud = true; } else if (o.up && o.vy <= MEET) { o.ph = 'hand'; o.ht = 0; o.vc = o.vy; } return thud;
}
/** Throws the ball off something: n points from the thing to the ball, back is how much speed is left, more what the thing adds. */
function off(o, nx, nz, back, vx = 0, vz = 0) { const v = (o.vx - vx) * nx + (o.vz - vz) * nz; if (v < 0) { o.vx -= nx * v * (1 + back); o.vz -= nz * v * (1 + back); } }
const loosen = (s, o, by) => Object.assign(o, { by: -1, mode: 'loose', t: 0, pts: 0, to: -1, lob: false, bounce: 0, ph: '', last: by.id, off: true, missed: false });
/** How high a bird fills the air above it. */
const tall = (b) => b.y + (b.hands > 0 || b.guarding ? 4.1 : 3.3) * b.S.reach ** 0.3;
/** Wings that go for the ball, and legs it bounces into, while somebody dribbles. Returns true when it is gone. */
export function strip(s, K, H, note) {
  const o = s.ball; if (H.safe > 0 || H.slam || H.aim) return false;
  for (const f of K.foes(s, H)) {
    if (f.out || f.stun > 0 || f.grab > 0) continue; const dx = o.x - f.x, dz = o.z - f.z, d = hyp(dx, dz) || 0.01, age = s.time - (f.reachAt ?? -9);
    if (age > 0.03 && age < 0.24 && f.poked !== f.reachAt) {   // the wing is out: does it get there, and is the bird itself in the way?
      const long = (1.62 + (f.guarding ? 0.2 : 0)) * f.S.reach ** 0.5, turn = Math.abs(wrapAngle(Math.atan2(dx, dz) - f.psi)); if (d < long + R * 0.5 && turn < 1.25 && o.y < f.y + 2.9) {
        const u = clamp(((H.x - f.x) * dx + (H.z - f.z) * dz) / (d * d), 0, 1), gap = hyp(f.x + dx * u - H.x, f.z + dz * u - H.z), shut = u < 0.94 && gap < 0.46; if (shut) continue;
        f.poked = f.reachAt; const tight = o.ph === 'air' && !H.picked && !H.trip ? 0 : clamp((H.picked || H.trip ? 0.72 : f.human < 0 ? 0.6 : 0.5) * (K.edge?.(s, H, 'hold') ?? 1) * H.S.steady / ((K.edge?.(s, f, 'steal') ?? 1) * f.S.reach ** 0.5), 0.15, 0.93); if (tight && s.rng.chance(tight)) { s.tell(H, 'bump', { force: 0.2 }); s.gripped = (s.gripped ?? 0) + 1; continue; }
        const side = Math.sign(wrapAngle(Math.atan2(dx, dz) - f.psi)) || 1, nx = dx / d, nz = dz / d, v = s.rng.range(4, 7.5); s.pokes = (s.pokes ?? 0) + 1; H.grab = 0.55; H.aim = null; K.poked?.(s, f, H);
        if (s.rng.chance(clamp(0.34 * (K.edge?.(s, f, 'steal') ?? 1), 0.1, 0.65))) return f;   // got it cleanly
        loosen(s, o, f); o.vx = H.vx * 0.4 + nx * v * 0.5 - nz * side * v * 0.7; o.vz = H.vz * 0.4 + nz * v * 0.5 + nx * side * v * 0.7; o.vy = s.rng.range(1.5, 4); o.poke = { by: f.id, from: H.id, t: s.time }; f.grab = 0.16; note(f, 'Poked loose!', '#7ff5c0'); s.mark('pow', o.x, o.y, o.z, { color: f.color, sound: 'swat' }); s.tell(H, 'bump', { force: 0.4 }); return true;
      }
    }
    if (o.ph === 'air' && d < 0.78 && o.y < tall(f) && f.grounded && (o.vx - f.vx) * dx + (o.vz - f.vz) * dz < -0.5) {   // dribbled off a leg
      loosen(s, o, f); off(o, dx / d, dz / d, 0.55, f.vx, f.vz); o.vy = Math.max(o.vy, 2); H.grab = 0.35; o.poke = { by: f.id, from: H.id, t: s.time }; s.legs = (s.legs ?? 0) + 1; note(f, 'Off the leg', '#ffe9a8'); s.mark('thud', o.x, o.y, o.z, { sound: 'thud', q: 0.7 }); return true;
    }
  } return false;
}
/** A ball in the open that hits somebody who cannot catch it. ok: those who were in the right place to take it. Returns the bird it hit. */
export function glance(s, K, ok, note) {
  const o = s.ball; if (o.mode !== 'pass' && o.mode !== 'loose') return null; for (const b of s.birds) {
    if (b.out || b === ok || b.slam || b.talk || b.rod || (b.id === o.last && o.t < 0.3) || (o.mode === 'pass' && (o.to === b.id || o.t < 0.1))) continue; const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || 0.01; if (d > (o.mode === 'pass' ? 0.36 : 0.46) + R || o.y > tall(b) || o.y < b.y - 0.3) continue; const into = -((o.vx - b.vx) * dx + (o.vz - b.vz) * dz) / d; if (into < 1.6) continue;
    const was = o.mode === 'pass' ? s.birds[o.last] : null; s.glances = (s.glances ?? 0) + 1; off(o, dx / d, dz / d, 0.5, b.vx, b.vz); o.x = b.x + (dx / d) * (0.54 + R); o.z = b.z + (dz / d) * (0.54 + R); if (into > 6) o.vy += s.rng.range(0.5, 3); const missed = o.missed; loosen(s, o, b); o.missed = missed; if (was && was.team !== b.team) o.poke = { by: b.id, from: was.id, t: s.time }; if (o.y > b.y + 1) b.grab = Math.max(b.grab, 0.12); note(b, was && was.team !== b.team ? 'Deflected!' : 'Off you', was && was.team !== b.team ? '#7ff5c0' : '#ff9a8a'); s.mark('thud', o.x, o.y, o.z, { sound: 'thud', q: clamp(into / 14, 0.3, 1) }); s.tell(b, 'bump', { force: 0.2 }); return b;
  } return null;
}
