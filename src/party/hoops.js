// The basketball itself: carrying, dribbling round somebody, passing, lobbing, stealing, faking, shooting, laying up, dunking and blocking. The party game (hoopsGame.js) and the courts in the hangouts share it.
//   K, a court: { hoops: [{ x, z, dx, dz }] (d points from the court to the board), arc, keep(o), hoop(s,b), foes(s,b), mates(s,b), score(s,b,points,how) }
//     and, if it wants them: pro(s,b,inp) (the full set of moves, hoopsMoves.js), edge(s,b,what), got(s,b,was), miss(s,b), block(s,f,b), stole(s,b,v), foul(s,f,b,kind), broke(s,b,f), flick (the right stick dribbles)
import { clamp, wrapAngle } from '../core/math.js';
import { bounceStep, glance, strip } from './hoopsBall.js';

// LIFT and PULL match JUMP and G in PartySim. GATHER: how long the feet stay down; let go before that and it was only a fake
export const LIFT = 9.6, PULL = 26, GATHER = 0.1;
const hyp = Math.hypot, GB = 20;
/** The full court, in metres: hoop and lines from the middle, the three-point line and the paint from the hoop. The hangouts have a smaller one with ARC. */
export const FLOOR = { HX: 29, CX: 32.8, CZ: 18, ARC: 12.4, LINE: 7.6, KEYW: 4.2, KEYD: 9 };
export const RIM = 5, HOLE = 0.62, BALL = 0.44, ARC = 7.4, FREE = 0.62, G = GB;
export const newBall = (x, z) => ({ x, y: BALL, z, vx: 0, vy: 0, vz: 0, mode: 'loose', t: 0, by: -1, last: -1, to: -1, pts: 0, how: '', hoop: 0, roll: 0, lob: false, from: -1, fromAt: -9 });
export const readyBird = (b) => Object.assign(b, { aim: null, slam: null, grab: 0, swipe: 0, streak: 0, hands: 0, picked: false, trip: false, post: false, burst: 0, spin: 0, best: 0, pts: 0, lift: false, press: {}, grade: null, fire: 0, fake: 0, deke: 0, hand: 1, guarding: false, wants: 0, oop: 0 });
export const hot = (b) => b.streak >= 3 || b.fire > 0;
export const carries = (s, b) => s.ball.by === b.id;
const flat = (b, h) => hyp(h.x - b.x, h.z - b.z), face = (b, h) => Math.atan2(h.x - b.x, h.z - b.z);
/** What the buttons mean on a court. On a pad: Square shoots or steals, Cross passes, Triangle jumps, Circle dribbles round somebody, L1 lobs, L2 guards. A keyboard shoots with its jump key and passes with E or the full stop. */
export function buttons(p) {
  const k = !!p.keys; return { ...p, jump: !!p.jump || !!p.tri, up: !!p.tri, shoot: k ? !!p.jump || !!p.sq : !!p.sq, pass: k ? !!p.fire : !!p.jump, steal: k ? !!p.fire || !!p.sq : !!p.sq, turn: !!p.dash, lob: !!p.l1, guard: k ? !!p.r1 : !!p.l2 };
}
/** How far out a run turns into a dunk. */
export const slamRange = (b) => 2.5 * b.S.jump ** 0.6 + (b.speed > 6 ? 1.1 : 0) + 0.5 * clamp((b.S.reach ?? 1) - 1, -0.2, 0.2);
/** The moment of a perfect release, and how far either side of it still counts. */
export const peak = (b) => (LIFT * Math.sqrt(b.S.jump)) / PULL;
/** Every way to put the ball up. ease: how wide the perfect moment is. best: when it comes, if not at the top of the jump. close: a soft touch near the hoop. cover: how much of a defender's effort still counts. */
export const SHOTS = {
  jumper: { ease: 1 }, fade: { ease: 0.72, cover: 0.65 }, goto: { ease: 0.82, cover: 0.6 }, free: { ease: 1.25 }, layup: { ease: 1.7, best: 0.28, close: true }, euro: { ease: 1.45, best: 0.28, close: true, cover: 0.45 }, scoop: { ease: 1.2, best: 0.26, close: true, cover: 0.8 }, reverse: { ease: 1.35, best: 0.3, close: true, cover: 0.45 },
  through: { ease: 1.4, best: 0.26, close: true, cover: 0.4 }, floater: { ease: 1.05, best: 0.3, soft: true, cover: 0.4 }, hook: { ease: 1.15, best: 0.32, soft: true, cover: 0.5 }, postfade: { ease: 0.85, cover: 0.45 },
};
export const sweet = (b) => 0.05 * b.S.steady * (hot(b) ? 1.6 : 1) * (SHOTS[b.aim?.kind]?.ease ?? 1) * (b.aim?.wide ?? 1);
export const note = (b, text, color) => { b.grade = { text, color, t: 0.9 }; };

export function give(s, K, b) { const o = s.ball, was = { last: o.last, mode: o.mode, lob: o.lob }; Object.assign(o, { by: b.id, last: b.id, ph: '', off: false, mode: 'held', t: 0, to: -1, pts: 0, lob: false, bounce: 0, off: false }); b.aim = b.slam = null; b.picked = b.post = false; b.trip = true; b.lift = !b.grounded; s.tell(b, 'grab'); K.got?.(s, b, was); }
export function lose(s, b, vx = 0, vy = 5, vz = 0) { const o = s.ball; Object.assign(o, { by: -1, mode: 'loose', t: 0, vx, vy, vz, pts: 0, lob: false, bounce: 0 }); b.picked = b.post = false; o.y = Math.max(o.y, b.y + 1.2); b.aim = b.slam = null; b.grab = 0.75; }
/** Where a contest begins, in metres between two birds: about four feet of daylight, on a court whose hoop is five metres up. At TOUCH they stand chest to chest. */
export const GUARD = 3.8, TOUCH = 1.84;
/** The pull of a full-court defence, 0 to 1. What counts is a body between the ball and the basket: it starts as a light contest at GUARD and grows with every step closer. Beside the shooter it is worth little, behind nothing.
 *  Wings up add a bit, somebody in the air more. Several defenders add up. */
export function pressure(s, K, b) {
  const h = K.hoops[K.hoop(s, b)], away = flat(b, h) || 1, ux = (h.x - b.x) / away, uz = (h.z - b.z) / away; let open = 1;
  for (const f of K.foes(s, b)) {
    if (f.stun > 0) continue; const dx = f.x - b.x, dz = f.z - b.z, d = hyp(dx, dz) || 0.1; if (d > GUARD) continue; const w = clamp(((dx * ux + dz * uz) / d - 0.05) / 0.75, 0, 1), way = w * w * (3 - 2 * w), near = clamp((GUARD - d) / (GUARD - TOUCH), 0, 1), air = !f.grounded && f.y > 0.3, high = air ? 0.24 : f.hands > 0 ? 0.13 : 0;
    open *= 1 - Math.min(0.97, Math.max(way * (0.27 + 0.4 * near + high), air ? (1 - way) * 0.34 * near * clamp(f.y / 1.4, 0, 1) : 0) * f.S.reach ** 0.4 * (K.edge?.(s, f, 'contest') ?? 1) ** 0.5 * (away < 6 ? K.edge?.(s, f, 'rimwall') ?? 1 : 1) ** 0.5);   /* chasing down from behind or beside, a wing in the air still bothers a shot a little */
  }
  return 1 - open;
}
/** How much of a contest counts that only arrives after the shot has begun. Being there first is worth more than a late leap past an open shooter. */
export const LATE = 0.72;
/** How closely somebody is guarding a shot, 0 to 1. */
export function crowdedBy(s, K, b) { if (K.pro) { const p = pressure(s, K, b) * (s.deal?.lot ? 0.6 : 1), A = b.aim; if (!A || A.kind === 'free' || flat(b, K.hoops[K.hoop(s, b)]) < 6) return p; A.p0 ??= p; return p > A.p0 ? A.p0 + (p - A.p0) * LATE : p; }   /* nobody at the lot likes to defend */ let c = 0; for (const f of K.foes(s, b)) { const r = f.guarding ? 3.9 : 3.2, d = hyp(f.x - b.x, f.z - b.z); if (d < r && f.stun <= 0) c = Math.max(c, (1 - d / r) * (f.grounded ? 0.75 + (f.hands > 0 ? 0.35 : 0) : 1.2)); } return Math.min(1, c); }

/** Square goes down. Close to the hoop and running it is a dunk, close and slow a lay-up, anywhere else a jump shot. */
export function wind(s, K, b, h) {
  const d = flat(b, h), to = ((h.x - b.x) * b.vx + (h.z - b.z) * b.vz) / (d || 1); if (!b.grounded) { if (d < 2.9) return leap(s, K, b, h); b.aim = { t: 0, best: Math.max(0.1, b.vy / PULL), kind: 'jumper' }; return; }
  if (d < slamRange(b) && (to > 3 || b.S.jump > 1.2 || d < 2)) return leap(s, K, b, h); const kind = d < 4.3 ? 'layup' : to < -3 ? 'fade' : 'jumper'; aimAs(b, kind);
}
/** Start one particular shot. */
export function aimAs(b, kind, more) { b.aim = { t: -GATHER, best: SHOTS[kind].best ?? peak(b), kind, ...more }; b.post = false; }
export const coverWord = (c) => (c < 0.06 ? 'wide open' : c < 0.25 ? 'open' : c < 0.45 ? 'light' : c < 0.7 ? 'heavy' : 'smothered');
/** What is left of the perfect moment with somebody that close. The meter shows it. */
export const squeeze = (K, c, hard = 0, near = false) => (1 - (near ? 0.32 : K.pro ? 0.66 : 0.45) * c) * (1 - 0.8 * hard);
/** Right at the hoop: a lay-up of any sort, or whatever goes up from a step or two away. These are the easiest shots there are, so a defender makes them harder but never hopeless. */
export const atRim = (Q, d) => (!!Q.close && d < 6) || d < 3.6;
/** In a full match: how hopeless a shot is, 0 to 1. This is about bodies and wings alone, so no takeover or fancy release talks it away; a fade or a hook only helps a little. The one exception is Deadeye at its very best, Hall of Fame. At the rim (near) there is always a real chance, however many wings are in the way. */
export function hopeless(s, K, b, Q, near) { if (!K.pro) return 0; const p = crowdedBy(s, K, b) * (0.65 + 0.35 * (Q.cover ?? 1)), u = clamp((p - (near ? 0.5 : 0.42)) / (near ? 0.16 : 0.12), 0, 1); return u * u * (3 - 2 * u) * (near ? CROWD : 1) * (b.tiers?.deadeye >= 3 ? 0.35 : 1); }
export function release(s, K, b) {
  const o = s.ball, h = K.hoops[o.hoop], d = flat(b, h), A = b.aim, off = A.t - A.best, Q = SHOTS[A.kind], free = A.kind === 'free', near = atRim(Q, d), c = free ? 0 : clamp(crowdedBy(s, K, b) * (Q.cover ?? 1) * (A.cover ?? 1) * (b.free > 0 ? 0.6 : 1) * (K.calm?.(s, b, near) ?? 1), 0, 1), hard = free ? 0 : hopeless(s, K, b, Q, near), green = sweet(b) * squeeze(K, c, hard, K.pro && near), strict = free || near ? 0 : K.strict?.(s, b) ?? 0, timed = Math.abs(off) < green * (1 + 0.1 * strict) && d < K.arc + 6, doomed = (hard > 0 && s.rng.chance(0.97 * hard ** 0.6)) || (!timed && strict > 0 && s.rng.chance(strict)), spoiled = timed && K.pro && s.rng.chance(0.4 * c ** 1.5), clean = timed && !spoiled && !doomed;   // even a good release is no sure thing with a wing in the face
  const miss = clean ? 0 : doomed ? s.rng.range(1.15, 1.9) : (clamp(Math.abs(off) / 0.13, near ? 0.4 : 0.5, 1.8) * (near ? 0.5 : Q.soft ? 0.44 + 0.07 * d : 0.5 + 0.05 * d) + c * (near ? (K.pro ? 0.5 : 0.62) : K.pro ? 0.48 : 0.32)) * s.rng.range(spoiled ? 0.8 : 0.45, 1.25), a = s.rng.range(0, 6.283), T = near ? 0.6 : (Q.soft ? 0.84 : 0.72) + d * 0.045, tx = h.x + Math.sin(a) * miss, tz = h.z + Math.cos(a) * miss, y = b.y + 4.4;
  Object.assign(o, { by: -1, last: b.id, mode: 'shot', t: 0, y, x: b.x + Math.sin(b.psi) * 0.4, z: b.z + Math.cos(b.psi) * 0.4, pts: free ? 1 : d > K.arc ? 3 : 2, how: A.kind, hard, brick: doomed, lob: false, felt: 0 }); o.vx = (tx - o.x) / T; o.vz = (tz - o.z) / T; o.vy = (RIM - y + 0.5 * GB * T * T) / T; b.aim = null; b.grab = 0.35; b.press.shoot = true; b.picked = false;
  note(b, clean ? 'Perfect!' : spoiled || (timed && doomed) ? `Good timing, ${coverWord(c)}` : `${off < -0.09 ? 'Very early' : off < 0 ? 'Early' : off > 0.09 ? 'Very late' : 'Late'}${K.pro && !free ? `, ${coverWord(c)}` : ''}`, clean ? '#7ff5c0' : c > 0.5 ? '#ff9a8a' : '#ffe9a8'); if (K.pro && !free) for (const f of K.foes(s, b)) if (hyp(f.x - b.x, f.z - b.z) < 4.4 && f.stun <= 0) note(f, `Contest: ${coverWord(c)}`, c > 0.55 ? '#7ff5c0' : c > 0.2 ? '#ffe9a8' : '#ff9a8a'); s.tell(b, 'toss', { clean }); K.read?.(s, b, A, off, green, c, clean, near); K.shot?.(s, b, o.pts);
}
/** lob: high, to whoever is closest to the hoop. If they can get there in time they finish it themselves. */
export function pass(s, K, b, inp, lob = false) {
  const o = s.ball, h = K.hoops[o.hoop], L = K.mates(s, b).filter((m) => m.stun <= 0 && !m.out); if (!L.length) return false; const w = hyp(inp.wx, inp.wz); let ux = w > 0.3 ? inp.wx / w : Math.sin(b.psi), uz = w > 0.3 ? inp.wz / w : Math.cos(b.psi);
  const cut = lob ? L.filter((m) => flat(m, h) < 7.5).sort((p, q) => flat(p, h) - flat(q, h))[0] : null, m = cut ?? L.map((q) => { const dx = q.x - b.x, dz = q.z - b.z, d = hyp(dx, dz) || 1; return { q, k: (dx * ux + dz * uz) / d - d * 0.012 + (q.wants > 0 ? 0.5 : 0) }; }).sort((p, q) => q.k - p.k)[0].q, d = hyp(m.x - b.x, m.z - b.z);
  const T = cut ? clamp(0.6 + d / 26, 0.75, 1.15) : clamp(d / 19, 0.22, 1.1), gx = cut ? h.x - h.dx * 1.2 : m.x + m.vx * T * 0.8, gz = cut ? h.z - h.dz * 1.2 : m.z + m.vz * T * 0.8, gy = cut ? RIM + 0.6 : m.y + 2.3; if (d > 0.1) { ux = (m.x - b.x) / d; uz = (m.z - b.z) / d; }
  Object.assign(o, { by: -1, last: b.id, mode: 'pass', to: m.id, t: 0, pts: 0, lob: !!cut, x: b.x + ux * 0.6, z: b.z + uz * 0.6, y: b.y + 2.4 }); o.vx = (gx - o.x) / T; o.vz = (gz - o.z) / T; o.vy = (gy - o.y + 0.5 * GB * T * T) / T; b.aim = null; b.grab = 0.45; b.psi = Math.atan2(ux, uz); if (cut) m.oop = T; m.wants = 0; s.tell(b, 'swing', {}); return true;
}
export function swipe(s, K, b) {
  if (b.swipe > 0 || b.stun > 0) return; const o = s.ball, v = o.by >= 0 ? s.birds[o.by] : null; b.swipe = 0.75; b.reachAt = s.time; s.tell(b, 'swing', {}); if (!v || v === b || v.slam || v.safe > 0 || !K.foes(s, b).includes(v) || hyp(v.x - b.x, v.z - b.z) > (b.guarding ? 2.6 : 2.3) * b.S.reach ** 0.5) return;
  if (K.pro) { const o2 = s.ball, dx = o2.x - b.x, dz = o2.z - b.z, L = dx * dx + dz * dz || 1, u = clamp(((v.x - b.x) * dx + (v.z - b.z) * dz) / L, 0, 1), over = u < 0.94 && hyp(b.x + dx * u - v.x, b.z + dz * u - v.z) < 0.6; if (K.foul && s.rng.chance((v.aim ? 0.45 : over ? 0.2 : 0.05) * (K.often?.(s, v.aim ? 'shot' : 'reach') ?? 1))) K.foul(s, b, v, v.aim ? 'shot' : 'reach'); return; }   // the wing goes out: whether it finds the ball is up to where the ball is (hoopsBall.js). Reaching across a body gets the whistle
  const toward = Math.cos(wrapAngle(Math.atan2(b.x - v.x, b.z - v.z) - v.psi)); if (!s.rng.chance(clamp((K.pro ? 0.15 + 0.07 * toward : 0.24 + 0.1 * toward) * (v.deke > 0 && !(v.spin > 0 && v.keep < 0.8) ? 0.35 : 1) * (v.guarding || v.post ? 0.4 : 1) * (K.edge?.(s, b, 'steal') ?? 1) / (K.edge?.(s, v, 'hold') ?? 1) * b.S.reach / v.S.steady, 0.04, 0.75))) { if (K.foul && s.rng.chance((v.aim ? 0.45 : 0.1) * (K.often?.(s, v.aim ? 'shot' : 'reach') ?? 1))) K.foul(s, b, v, v.aim ? 'shot' : 'reach'); return; }
  v.grab = 0.9; v.aim = null; note(b, 'Stolen!', '#7ff5c0'); s.mark('pow', o.x, o.y, o.z, { color: b.color }); s.tell(v, 'bump', { force: 0.4 }); K.stole?.(s, b, v); give(s, K, b); b.safe = 0.5;
}
/** The one who blocks it has touched it last. off: the ball may still bounce off somebody on its way out, and then it is theirs. */
function swat(s, K, f, b) { const a = Math.atan2(b.x - f.x, b.z - f.z) + s.rng.range(-0.6, 0.6), o = s.ball; Object.assign(o, { by: -1, mode: 'loose', t: 0, pts: 0, to: -1, lob: false, last: f.id, off: true, vx: Math.sin(a) * 9, vz: Math.cos(a) * 9, vy: 3 }); b.streak = 0; b.aim = b.slam = null; b.grab = 0.6; note(f, 'Blocked!', '#7ff5c0'); s.mark('pow', o.x, o.y, o.z, { color: f.color, sound: 'swat' }); s.tell(f, 'bump', { force: 0.7 }); K.block?.(s, f, b); }
/** A quick step to one side with the ball. Somebody close who was going the other way may be left on the floor. */
export function deke(s, K, b, inp, ax = 0, ay = 0) {
  if (b.deke > 0 || b.blown || !b.grounded) return false; const S = Math.sin(b.view), C = Math.cos(b.view), h = K.hoops[s.ball.hoop], to = face(b, h); let x = S * ay - C * ax, z = C * ay + S * ax, m = hyp(x, z);
  if (m < 0.3) { const w = hyp(inp.wx ?? 0, inp.wz ?? 0), side = (inp.wx ?? 0) * Math.cos(to) - (inp.wz ?? 0) * Math.sin(to), k = w > 0.3 && Math.abs(side) > 0.3 ? Math.sign(side) : -b.hand; x = Math.cos(to) * k; z = -Math.sin(to) * k; m = 1; if (w > 0.3) { x = x * 0.9 + inp.wx * 0.5; z = z * 0.9 + inp.wz * 0.5; m = hyp(x, z); } }
  x /= m; z /= m; b.hand = -b.hand; b.deke = 0.5; b.wind = Math.max(0, b.wind - 0.13); const v = 12.5 * b.S.turn ** 0.4; b.vx = x * v; b.vz = z * v; s.tell(b, 'squeak');
  for (const f of K.foes(s, b)) { const d = hyp(f.x - b.x, f.z - b.z); if (d > 2.9 || f.stun > 0 || !f.grounded) continue; const wrong = f.swipe > 0.35 || f.vx * x + f.vz * z < -1.5; if (s.rng.chance(clamp((wrong ? 0.42 : 0.1) * b.S.turn / f.S.steady, 0.03, 0.7))) { f.stun = 0.85; f.vx = -x * 3; f.vz = -z * 3; note(f, 'Whoops!', '#ff9a8a'); note(b, 'Ankle breaker!', '#7ff5c0'); s.mark('pow', f.x, f.y + 0.6, f.z, { color: b.color }); K.broke?.(s, b, f); break; } }
  return true;
}

/** How much of a crowd's work still counts against a shot at the rim. */
const CROWD = 0.1;

const BUTTONS = ['shoot', 'pass', 'steal', 'turn', 'lob', 'up'];
/** Remember what is held, so that nothing counts as a fresh press later on. */
export const holdAll = (b, inp) => { for (const k of BUTTONS) b.press[k] = !!inp[k]; };
/** The buttons, once per bird and step. inp comes from buttons(). Returns true if a press was used up. */
export function handle(s, K, b, inp) {
  if (K.pro) return K.pro(s, b, inp);
  const hit = {}; for (const k of BUTTONS) { hit[k] = !!inp[k] && !b.press[k]; b.press[k] = !!inp[k]; } const mine = carries(s, b), ax = inp.ax ?? 0, ay = inp.ay ?? 0, flick = K.flick && hyp(ax, ay) > 0.75; b.guarding = !!inp.guard && b.stun <= 0; const swish = flick && !b.press.stick; b.press.stick = flick; if (b.stun > 0) return false;
  if (mine) {
    if (b.slam) return false; if (b.aim) return hit.pass && b.aim.t > 0 && pass(s, K, b, inp); s.ball.hoop = K.hoop(s, b);
    if (hit.shoot) { wind(s, K, b, K.hoops[s.ball.hoop]); return true; } if (hit.pass) return pass(s, K, b, inp); if (hit.lob) return pass(s, K, b, inp, true); if (hit.turn || swish) return deke(s, K, b, inp, swish ? ax : 0, swish ? ay : 0); return false;
  }
  const H = s.ball.by >= 0 ? s.birds[s.ball.by] : null; if (hit.pass && H && K.calls && K.mates(s, b).includes(H)) { b.wants = 1.2; note(b, 'Here!', '#ffe9a8'); return true; } if (hit.steal) { swipe(s, K, b); return true; } return false;
}
/** Walking with the ball, lining up a shot, or keeping low in front of somebody. */
export function gait(s, K, b) {
  if (carries(s, b)) { if (b.aim) return { max: SHOTS[b.aim.kind].close ? 0.9 : SHOTS[b.aim.kind].soft ? 0.7 : 0.45, jump: false, dash: false, run: false, face: face(b, K.hoops[s.ball.hoop]) }; return b.guarding ? { max: 0.6, jump: false, dash: false, run: false } : { max: 0.92, jump: false, dash: false }; }
  if (b.guarding && s.ball.by >= 0 && K.foes(s, b).some((f) => f.id === s.ball.by)) return { max: 0.86, run: false, face: Math.atan2(s.birds[s.ball.by].x - b.x, s.birds[s.ball.by].z - b.z) }; return {};
}
/** A jump that starts just before the ball comes down gets to it first: from a moment after take-off until just past the top. */
export const timely = (s, K, b) => !!K.pro && s.ball.mode === 'loose' && !!s.ball.missed && !b.grounded && b.airTime > 0.1 && b.airTime < 0.46;
const fade = (b, dt) => { for (const k of ['fall', 'grab', 'swipe', 'fire', 'fake', 'deke', 'wants', 'oop', 'burst', 'free', 'snag', 'bite', 'spin', 'faced', 'cut', 'askUp', 'beat', 'knock', 'bodied', 'swam', 'hug']) b[k] = Math.max(0, (b[k] ?? 0) - dt); if (b.grade && (b.grade.t -= dt) <= 0) b.grade = null; };
export const rest = (s, dt) => { for (const b of s.birds) fade(b, dt); };

/** Where the ball is during a dribble move: ahead of the bird, towards the new hand, and up. u runs from 0 to 1. */
const PATHS = {
  cross: (u, k) => [1.15, k * 0.75 * (2 * u - 1), 0.9 * Math.abs(2 * u - 1) ** 1.5], legs: (u, k) => [0.75 * Math.abs(2 * u - 1), k * 0.6 * (2 * u - 1), 0.8 * Math.abs(2 * u - 1) ** 1.5], behind: (u, k) => [0.8 - 1.75 * Math.sin(Math.PI * u), k * 0.75 * (2 * u - 1), 0.35 + 0.8 * Math.abs(2 * u - 1)],
  hesi: (u, k) => [0.95, k * 0.7, 1.5 + 0.5 * Math.sin(Math.PI * u)], inout: (u, k) => [1.05, k * (0.65 - 1.1 * Math.sin(Math.PI * u)), 0.55 + 0.7 * Math.abs(2 * u - 1)], spin: (u, k) => [0.55, k * 0.5, 0.9], half: (u, k) => [0.55, k * 0.5, 0.9], back: (u, k) => [0.6 + 0.5 * (1 - u), k * 0.5, 1.2 * Math.abs(2 * u - 1)], snatch: (u, k) => [1.1 - 0.7 * u, k * 0.5, 1.1 * Math.abs(2 * u - 1)],
};
export function ballStep(s, K, dt) {
  const o = s.ball, H = o.by >= 0 ? s.birds[o.by] : null; o.t += dt; for (const b of s.birds) { fade(b, dt); if (b.grounded) b.lift = false; }
  if (H) {
    if (H.stun > 0 || H.out) { lose(s, H, H.vx * 0.5 + s.rng.range(-3, 3), 6, H.vz * 0.5 + s.rng.range(-3, 3)); return; }
    o.hoop = K.hoop(s, H); const h = K.hoops[o.hoop], inp = H.inp ?? {}; if (H.slam) return slam(s, K, H, h, dt); if (H.lift && !H.grounded && !H.aim && flat(H, h) < 2.9 && (inp.shoot || inp.jump)) return leap(s, K, H, h);   // caught in the air by the hoop: straight in
    const fx = Math.sin(H.psi), fz = Math.cos(H.psi), A = H.aim;
    if (A) {
      if (K.pro && A.kind !== 'free') A.near = atRim(SHOTS[A.kind], flat(H, h)), A.c = clamp(crowdedBy(s, K, H) * (SHOTS[A.kind].cover ?? 1) * (A.cover ?? 1) * (H.free > 0 ? 0.6 : 1) * (K.calm?.(s, H, A.near) ?? 1), 0, 1), A.hard = hopeless(s, K, H, SHOTS[A.kind], A.near);
      const was = A.t, down = !!inp.shoot; A.t += dt; if (was < 0) { o.x = H.x + fx * 0.55; o.z = H.z + fz * 0.55; o.y = H.y + 2.4 + (1 + was / GATHER) * 1.4; if (!down && A.kind !== 'free') { H.aim = null; H.fake = 0.45; note(H, 'Fake', '#ffe9a8'); K.faked?.(s, H, A); return; } if (A.t >= 0 && A.kind !== 'free') { H.vy = LIFT * Math.sqrt(H.S.jump) * (SHOTS[A.kind].best ? 0.78 : 1); H.grounded = false; s.tell(H, 'jump'); } return; }
      o.x = H.x + fx * 0.4; o.z = H.z + fz * 0.4; o.y = H.y + 4; if (!down || (A.kind !== 'free' && H.grounded && A.t > 0.08) || A.t > A.best + 0.4) release(s, K, H); return;
    }
    if (K.pro) { const got = strip(s, K, H, note); if (got === true) return; if (got) { H.grab = 0.9; note(got, 'Stolen!', '#7ff5c0'); s.mark('pow', o.x, o.y, o.z, { color: got.color }); s.tell(H, 'bump', { force: 0.4 }); K.stole?.(s, got, H); give(s, K, got); got.safe = 0.5; return; } }
    if (K.pro && (H.picked || H.trip)) { const k = Math.min(1, 16 * dt); o.ph = ''; o.vx = H.vx; o.vz = H.vz; o.vy = 0; o.x += (H.x + fx * 0.6 - o.x) * k + H.vx * dt; o.z += (H.z + fz * 0.6 - o.z) * k + H.vz * dt; o.y += (H.y + 2.2 - o.y) * k; return; }
    if (!K.pro && (H.picked || H.trip || H.post)) { const k = H.post ? 0.75 : 0.55; o.p = 1; o.x = H.x + fx * k; o.z = H.z + fz * k; o.y = H.y + (H.post ? 1.5 + 0.7 * Math.abs(Math.cos(o.t * 6)) : 2.2); return; }
    const p = Math.cos(o.t * 6.9), low = Math.abs(p), u = K.pro && H.deke > 0 && PATHS[H.move] ? clamp(1 - H.deke / 0.34, 0, 1) : 1; if (u < 1) { const [f, r, y] = PATHS[H.move](u, H.hand); o.p = 1; o.x = H.x + fx * f - fz * r; o.z = H.z + fz * f + fx * r; o.y = H.y + BALL + y; o.ph = 'hand'; o.ht = 0; o.vc = 0; o.vy = 0; o.vx = H.vx; o.vz = H.vz; return; } if (K.pro) { if (bounceStep(s, K, H, dt)) s.tell(H, 'dribble'); return; } const side = H.hand; if (H.grounded && o.p !== undefined && Math.sign(p) !== Math.sign(o.p)) s.tell(H, 'dribble'); o.p = p; o.x = H.x + fx * 0.95 - fz * 0.55 * side; o.z = H.z + fz * 0.95 + fx * 0.55 * side; o.y = H.y + BALL + (H.grounded ? 1.35 * low : 1.5); return;
  }
  if (o.mode === 'net') { const h = K.hoops[o.hoop]; o.x += (h.x - o.x) * Math.min(1, 14 * dt); o.z += (h.z - o.z) * Math.min(1, 14 * dt); o.vy = Math.max(o.vy - GB * dt, o.y > RIM - 1.3 ? -5 : -20); o.y += o.vy * dt; if (o.y < BALL) { o.y = BALL; o.vy = o.vy < -2 ? -o.vy * 0.6 : 0; } if (o.t > 0.85) { o.mode = 'loose'; o.t = 0; o.vx = -h.dx * 1.5; o.vz = -h.dz * 1.5; } return; }
  if (o.mode === 'pass' && o.lob) { const m = s.birds[o.to], h = K.hoops[o.hoop]; if (m.oop <= 0) o.lob = false; else if (m.oop < 0.42 && m.stun <= 0 && flat(m, h) < 2.6 + 1.9 * m.S.jump ** 0.5 + 1.2 * clamp((m.S.reach ?? 1) - 1, -0.2, 0.2)) { o.fromAt = s.time; const from = { x: o.x, y: o.y, z: o.z }; give(s, K, m); leap(s, K, m, h, m.oop + 0.06); m.slam.from = from; m.slam.oop = true; return; } }
  const was = o.y; o.vy -= GB * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.roll += hyp(o.vx, o.vz) * dt; if (o.y < BALL) { o.y = BALL; if (o.mode === 'pass' && o.bounce > 0) { o.vy = o.bounce; o.bounce = 0; s.mark('thud', o.x, o.y, o.z, { sound: 'thud', q: 0.6 }); return; } const f = o.vy < -2; o.vy = f ? -o.vy * 0.7 : 0; if (f) s.mark('thud', o.x, o.y, o.z, { sound: 'thud', q: clamp(-was, 0, 1) }); o.vx *= f ? 0.86 : 1 - 0.9 * dt; o.vz *= f ? 0.86 : 1 - 0.9 * dt; o.pts = 0; if (o.mode === 'shot') { o.mode = 'loose'; missed(s, K); } else if (o.mode === 'pass') { o.mode = 'loose'; o.lob = false; } } K.keep(o, s);
  K.hoops.forEach((h, i) => {
    const x = o.x - h.x, z = o.z - h.z, on = x * h.dx + z * h.dz, off = x * h.dz - z * h.dx, v = o.vx * h.dx + o.vz * h.dz, d = hyp(x, z);
    if (on > 0.9 - BALL && on < 1.4 && Math.abs(off) < 1.7 && o.y > RIM - 0.3 && o.y < RIM + 2.6 && v > 0) { const k = v * 1.45, b = on - (0.9 - BALL); o.vx -= h.dx * k; o.vz -= h.dz * k; o.x -= h.dx * b; o.z -= h.dz * b; s.mark('thud', o.x, o.y, o.z, { sound: 'board' }); }
    if (was >= RIM && o.y < RIM && d < 1.25) {
      if (d < HOLE && o.pts && i === o.hoop && !(o.brick && o.how !== 'slam' && o.how !== 'oop')) return scored(s, K, o.pts, o.how); if (d < HOLE * 0.8 && !o.pts) return;
      const from = o.last >= 0 && K.pro ? flat(s.birds[o.last], h) : 6, a = d > 0.05 ? Math.atan2(x, z) : s.rng.range(0, 6.283); let k = s.rng.range(1.6, 4.6); if (o.brick) o.pts = 0; if (K.carom) K.carom(s, o, x, z, h, from); else { o.y = RIM; if (o.brick) k = Math.max(k, 3.4); o.vx = Math.sin(a) * k - h.dx * 1.6; o.vz = Math.cos(a) * k - h.dz * 1.6; o.vy = s.rng.range(3.5, 6.5); } s.mark('spark', o.x, o.y, o.z, { sound: 'clank' }); if (o.mode === 'shot') { o.mode = 'loose'; missed(s, K); }
    }
  });
  if (o.mode === 'net') return;
  if (o.mode === 'shot' && o.t < 0.42 && o.last >= 0 && o.how !== 'free') { const b = s.birds[o.last]; for (const f of K.foes(s, b)) if (!f.grounded && f.y > 0.5 && f.stun <= 0 && hyp(f.x - o.x, f.z - o.z) < (K.pro ? 1.12 * behind(s, K, f, b) ** 0.4 : 1.4) * f.S.reach ** 0.5 && o.y < f.y + 4.7 * f.S.reach ** 0.3) { if (K.pro && o.felt & (1 << f.id)) continue; if (K.foul && o.t < 0.2 && hyp(f.x - b.x, f.z - b.z) < 1.9 && s.rng.chance(0.3 * (K.often?.(s, 'shot') ?? 1))) return K.foul(s, f, b, 'late'); if (K.pro) { o.felt |= 1 << f.id; if (!s.rng.chance(clamp((f.human >= 0 ? 0.72 : 0.3) * (K.edge(s, f, 'block') * behind(s, K, f, b)) ** 0.8, 0.1, 0.95))) { s.altered = (s.altered ?? 0) + 1; continue; } }   /* one real chance for every wing in the way, and a jump that a player timed is worth the most */ return swat(s, K, f, b); } }
  if (o.mode === 'shot' && o.vy < 0 && o.y > RIM - 0.2 && o.how !== 'free' && K.tend?.(s, o)) return;
  if (o.mode === 'shot' && (o.vy > 0 || o.y > RIM - 0.4)) return;
  let best = null, bd = 9; const L = []; for (const b of s.birds) { if (b.out || b.stun > 0 || b.grab > 0 || b.slam || b.talk || b.rod) continue; const mine = o.mode === 'pass' && o.to === b.id, leapt = timely(s, K, b), d = (hyp(o.x - b.x, o.z - b.z) / (leapt ? 1.35 : 1)) * (o.missed && K.held ? K.held(s, b) : 1); if (o.mode === 'pass' && !mine && o.t < 0.14) continue; if (d < (mine ? 1.9 : o.mode === 'pass' ? (K.pro ? (b.human >= 0 ? 0.62 : 0.4) : 0.8) * (o.low ? 0.6 : 1) * (K.edge?.(s, b, 'pick') ?? 1) / (o.last >= 0 ? K.edge?.(s, s.birds[o.last], 'thread') ?? 1 : 1) : 1.35 * (K.edge?.(s, b, 'board') ?? 1)) * b.S.reach ** 0.5 && o.y < b.y + (leapt ? 4.5 : 4) && o.y > b.y - 0.6) { L.push([b, d, leapt]); if (d < bd) { bd = d; best = b; } } else if (K.battle && o.mode === 'loose' && o.missed && d < 2.1 * b.S.reach ** 0.5 && o.y > 2 && o.y < b.y + 4.4) L.push([b, d, leapt]); }   /* close enough to fight for it */
  if (best && K.battle && o.mode === 'loose' && o.missed && !(best = K.battle(s, L))) return;
  if (K.pro && glance(s, K, best, note)) return;
  if (!K.pro && !best && o.off && o.mode === 'loose' && o.t > 0.12) for (const b of s.birds) { const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || 0.1; if (b.out || b.id === o.last || d > 0.85 || o.y > b.y + 3.4 || o.vx * dx + o.vz * dz > 0) continue; const v = hyp(o.vx, o.vz) * 0.5; o.last = b.id; o.vx = (dx / d) * v; o.vz = (dz / d) * v; note(b, 'Off you', '#ff9a8a'); s.mark('thud', o.x, o.y, o.z, { sound: 'thud', q: 0.7 }); break; }
  if (best && K.tip && o.mode === 'pass' && o.to !== best.id && K.foes(s, best).some((f) => f.id === o.last) && s.rng.chance(clamp((Math.cos(wrapAngle(Math.atan2(o.x - best.x, o.z - best.z) - best.psi)) > 0.1 ? 0.5 : 0.95) / (K.edge?.(s, best, 'pick') ?? 1), 0.2, 0.97))) { const from = o.last, a = s.rng.range(-0.9, 0.9), c = Math.cos(a), n = Math.sin(a), x = o.vx * 0.45; Object.assign(o, { mode: 'loose', t: 0, last: best.id, off: true, lob: false, bounce: 0, vx: x * c - o.vz * 0.45 * n, vz: x * n + o.vz * 0.45 * c, vy: s.rng.range(2, 5) }); best.grab = 0.3; o.poke = { by: best.id, from, t: s.time }; K.tip(s, best); return; }
  if (best) { const well = timely(s, K, best); give(s, K, best); if (well) { s.boarded = (s.boarded ?? 0) + 1; note(best, 'Great timing!', '#7ff5c0'); } }
}
/** Coming from behind on the run: the block nobody sees until it is there. */
const behind = (s, K, f, b) => { if (!K.pro) return 1; const h = K.hoops[s.ball.hoop]; return flat(f, h) > flat(b, h) - 0.3 ? K.edge(s, f, 'chase') : 1; };
function missed(s, K) { const b = s.birds[s.ball.last]; if (b) b.streak = 0; K.miss?.(s, b); }
export function scored(s, K, pts, how) {
  const o = s.ball, b = s.birds[o.last], h = K.hoops[o.hoop]; Object.assign(o, { mode: 'net', by: -1, t: 0, vx: 0, vz: 0, vy: -5, pts: 0 }); if (how !== 'free') b.streak++; b.best = Math.max(b.best, b.streak); b.pts += pts; s.mark('ring', h.x, RIM - 0.6, h.z, { color: b.color, sound: how === 'slam' || how === 'oop' ? 'slam' : 'swish' }); if (b.streak === 3 && how !== 'free') note(b, 'On fire!', '#ff9a3d'); K.score(s, b, pts, how);
}
export function leap(s, K, b, h, T = clamp(0.34 + flat(b, h) * 0.05, 0.36, 0.7)) { b.aim = null; b.slam = { t: 0, x: b.x, y: b.y, z: b.z, T, tried: 0, from: null, oop: false, held: false, win: K.pro ? dunkWindow(s, K, b) : 0, let: -1 }; b.post = b.picked = false; b.dashT = 0; s.tell(b, 'dash'); K.shot?.(s, b, 2); }
function slam(s, K, b, h, dt) {
  const q = b.slam, o = s.ball; q.t += dt; const u = Math.min(1, q.t / q.T), a = face(b, h), tx = h.x - h.dx * 1.05, tz = h.z - h.dz * 1.05, top = RIM - 3.1; b.x = q.x + (tx - q.x) * u; b.z = q.z + (tz - q.z) * u; b.y = q.y + (top - q.y) * u + Math.sin(u * Math.PI) * 1.1; b.vx = b.vz = b.vy = 0; b.grounded = false; b.psi += wrapAngle((u > 0.8 ? Math.atan2(h.dx, h.dz) : a) - b.psi) * Math.min(1, 18 * dt);
  o.x = b.x + Math.sin(b.psi) * 0.5; o.z = b.z + Math.cos(b.psi) * 0.5; o.y = b.y + 4.5; if (q.from) { const k = Math.max(0, 1 - u * 1.5); for (const c of ['x', 'y', 'z']) o[c] += (q.from[c] - o[c]) * k; }
  if (u > 0.4 && u < 0.95) for (const f of K.foes(s, b)) if (!f.grounded && f.y > 0.5 && !(q.tried & (1 << f.id)) && hyp(f.x - b.x, f.z - b.z) < 2.1) { q.tried |= 1 << f.id; if (s.rng.chance(clamp(0.4 * (K.edge?.(s, f, 'block') ?? 1) * behind(s, K, f, b) / ((K.edge?.(s, b, 'dunk') ?? 1) * (q.oop ? K.edge?.(s, b, 'air') ?? 1 : 1)) * f.S.steady * f.S.reach / b.S.steady / b.S.dash, 0.1, 0.8))) return swat(s, K, f, b); if (K.foul && s.rng.chance(0.22 * (K.often?.(s, 'shot') ?? 1))) return K.foul(s, f, b, 'shot'); }
  if (K.pro && u < 0.62 && !q.sure) { const w = dunkWindow(s, K, b); q.win = w >= 1 && q.win < 1 ? q.win : w; }   // somebody closing in late makes it harder, a lane that opens makes it easier
  if (K.pro && b.inp?.shoot) q.held = true; else if (K.pro && q.held && q.let < 0) q.let = u;
  if (u >= 1 && K.pro && !q.sure && !dunked(s, K, b, q)) { b.slam = null; b.vy = -1; b.grab = 0.5; o.last = b.id; Object.assign(o, { by: -1, mode: 'loose', t: 0, x: h.x - h.dx * 0.5, z: h.z, y: RIM + 0.3, vx: -h.dx * s.rng.range(3, 7), vz: s.rng.range(-4, 4), vy: 5, pts: 0 }); note(b, !q.held ? 'Off the rim' : q.let < 0 ? 'Never let go' : q.let < DUNK ? 'Too early' : 'Too late', '#ff9a8a'); s.mark('spark', o.x, o.y, o.z, { sound: 'clank' }); return missed(s, K); }
  if (u >= 1) { const how = q.oop ? 'oop' : 'slam', over = q.tried !== 0; o.last = b.id; o.x = h.x; o.z = h.z; o.y = RIM - 0.1; b.slam = null; b.vy = -1; b.grab = 0.4; s.mark('pow', h.x, RIM, h.z, { color: b.color }); s.tell(b, 'thwack', { force: 1 }); b.over = over; scored(s, K, 2, how); }
}
/** Dunks have a moment too: let go of the button as the wing reaches the rim. Alone at the hoop it is easy, and holding on all the way will do. */
export const DUNK = 0.8;
export function dunkWindow(s, K, b) { let near = 9; for (const f of K.foes(s, b)) if (f.stun <= 0) near = Math.min(near, hyp(f.x - b.x, f.z - b.z)); return clamp((0.09 + 0.1 * clamp((near - 1.2) / 3, 0, 1)) * b.S.jump ** 0.5 * (K.edge?.(s, b, 'dunk') ?? 1) * (b.slam?.oop || b.lift ? K.edge?.(s, b, 'air') ?? 1 : 1), 0.07, 0.2) + (near > 4.2 ? 1 : 0); }
function dunked(s, K, b, q) { if (q.win >= 1) return q.let < 0 || q.let > DUNK - (q.win - 1) * 1.7; if (q.let >= 0 && Math.abs(q.let - DUNK) < q.win) { note(b, 'Perfect!', '#7ff5c0'); return true; } return s.rng.chance(q.held ? 0.22 : 0.6); }
