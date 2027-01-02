// Everything a bird can do on the court in a full match: dribble moves, gathers, shots off the right stick, post play, eleven ways to pass, and defending.
// It sits on top of hoops.js, which knows what a ball does. The hangout courts stay with the simple buttons.
//   More of K, used here: pilot(s,b,m) (control goes along with the ball), wide(s,b,kind) (how kind this spot is to this shooter), team(s,b,hit,T) (plays, screens, coaching), hack(s,b,v), icons(s,b)
import { clamp, wrapAngle } from '../core/math.js';
import { FLOOR, G as GB, RIM, aimAs, carries, leap, lose, note, slamRange, swipe, SHOTS } from './hoops.js';
import { boxing, sealed, swim } from './hoopsBody.js';
import { handOf, launch, pick, wise } from './hoopsPass.js';
import { FORMS } from './hoopsCards.js';
import { spend } from './hoopsFeel.js';

const { HX } = FLOOR, hyp = Math.hypot, HOLD = 0.2, STEP = 1 / 60;
const flat = (b, h) => hyp(h.x - b.x, h.z - b.z), near = (s, K, b) => { let best = null, d = 99; for (const f of K.foes(s, b)) { const q = hyp(f.x - b.x, f.z - b.z); if (q < d && f.stun <= 0) { d = q; best = f; } } return { f: best, d }; };
/** What the buttons mean in a match, laid out like the big basketball games. Offence and defence share buttons; possession decides.
 *  A keyboard has no second stick: holding its dribble key turns the walking keys into one. */
export function proButtons(p, s) {
  const k = !!p.keys, st = k && !!p.dash, tip = !!s?.tip; return { ...p, dash: false, sx: st ? p.mx ?? 0 : p.ax ?? 0, sy: st ? p.my ?? 0 : p.ay ?? 0, stick: st, mx: st ? 0 : p.mx, my: st ? 0 : p.my,
    shoot: k ? !!p.jump : !!p.sq, pass: k ? !!p.fire : !!p.jump, bounce: k ? !!p.sq : !!p.circle, lob: k ? !!p.l1 : !!p.tri, guard: k ? !!p.r1 : !!p.l2,
    steal: k ? !!p.fire : !!p.sq, jump: k ? !!p.jump : !!p.tri || (tip && !!p.jump), up: k ? !!p.jump : !!p.tri, swap: k ? !!p.sq : !!p.jump, plant: k ? !!p.l1 : !!p.circle,
    call: k ? !!p.next : !!p.l1 && !p.du, icon: k ? false : !!p.r1, plan: k ? !!p.tri : !!p.dl, tight: !!p.dr, take: !!p.r3, bench: !!p.dd, du: !!p.du, rest: !!p.pad };
}
const KEYS = ['shoot', 'pass', 'bounce', 'lob', 'steal', 'swap', 'plant', 'call', 'plan', 'tight', 'bench', 'du', 'rest', 'up', 'icon', 'l3'];
/** Where the presses of one player are remembered. It belongs to the seat, so it follows when control moves to another bird. */
export const hands = (s, b) => (b.human >= 0 ? ((s.held ??= {})[b.human] ??= { t: {}, used: {} }) : (b.held.pro ??= { t: {}, used: {} }));
/** Every button as an event: hit (just went down), tap (let go quickly), hold (just became a long press), up, on, and how long. */
function presses(P, inp) {
  const E = {}; for (const k of KEYS) { const on = !!inp[k], was = P.t[k]; if (on && was === undefined) { P.t[k] = 0; P.used[k] = false; E[k] = { on, hit: true, t: 0 }; } else if (on) { P.t[k] = was + STEP; E[k] = { on, t: P.t[k], hold: was < HOLD && P.t[k] >= HOLD && !P.used[k] }; } else if (was !== undefined) { delete P.t[k]; E[k] = { up: true, t: was, tap: was < HOLD && !P.used[k] }; } else E[k] = {}; } return E;
}
/** The buttons over friends: one press puts them up, another takes them away. They go with the pass, or when the ball changes sides. On a keyboard it is a tap of the guard key while your side has the ball. */
export function iconMenu(s, b, inp, ours) {
  if (b.human < 0) return false; const P = hands(s, b), k = !!inp.keys, on = k ? !!inp.guard : !!inp.icon; if (P.menuSide !== s.side) { P.menuSide = s.side; P.menu = false; } const was = P.menuOn ?? 0; P.menuOn = on ? was + STEP : 0;
  if (!inp.call && (k ? ours && was > 0 && !on && was < HOLD : on && !was)) P.menu = !P.menu; return !!P.menu && !inp.call;
}
/** How well a bird reads a pass, 0 to 1: its passing, its passing badges, steady wings. */
/** A pass thrown by somebody in a tight spot, or out of the own half, listens to badges of its own. */
const hardPass = (s, K, b) => { if (!K.edge) return 1; const h = K.hoops[s.ball.hoop]; return (!b.grounded || b.aim || near(s, K, b).d < 1.8 ? K.edge(s, b, 'bail') : 1) * (b.x * h.dx < 0 ? K.edge(s, b, 'outlet') : 1); };
export const passIq = (s, K, b) => clamp(0.5 + ((K.edge?.(s, b, 'pass') ?? 1) * hardPass(s, K, b) ** 0.5 * b.S.steady ** 0.4 - 1) * 1.1, 0.08, 1);
/** Nothing that is down now counts as a new press later. */
export const settle = (s, b, inp) => { const P = hands(s, b); for (const k of KEYS) if (inp[k]) { P.t[k] ??= 1; P.used[k] = true; } else delete P.t[k]; P.s = P.s && { ...P.s, done: true }; };

/** The right stick, read against the hoop: f towards it, r to the right of somebody facing it. Returns { type: tap | hold | spin | half, f, r } once per gesture. */
function stick(P, b, inp, h) {
  const ax = inp.sx ?? 0, ay = inp.sy ?? 0, S = Math.sin(b.view), C = Math.cos(b.view), x = S * ay - C * ax, z = C * ay + S * ax, m = hyp(x, z), d = flat(b, h) || 1, far = d > 14, fx = far ? h.dx : (h.x - b.x) / d, fz = far ? h.dz : (h.z - b.z) / d, f = x * fx + z * fz, r = z * fx - x * fz, a = Math.atan2(r, f), Q = P.s;
  P.f = f; P.r = r; P.m = m; if (m > 0.65) {
    if (!Q || Q.off) { P.s = { t: 0, f: f / m, r: r / m, a, sum: 0, done: false }; return null; } Q.t += STEP; Q.sum += wrapAngle(a - Q.a); Q.a = a; if (Q.done) return null; if (Q.t < 0.05 && Math.abs(Q.sum) < 0.5) { Q.f = f / m; Q.r = r / m; }
    if (Math.abs(Q.sum) > 2.5) { Q.done = true; return { type: 'spin', f: f / m, r: Math.sign(Q.sum), on: true }; } if (Q.t >= 0.13 && Math.abs(Q.sum) < 0.7) { Q.done = true; return { type: 'hold', f: Q.f, r: Q.r }; } return null;
  }
  if (Q && !Q.off && m < 0.4) { Q.off = true; if (!Q.done) { Q.done = true; return { type: Math.abs(Q.sum) > 1.3 ? 'half' : 'tap', f: Q.f, r: Math.abs(Q.sum) > 1.3 ? Math.sign(Q.sum) : Q.r }; } } return null;
}

// ---------- dribbling
/** side, fwd: how fast the step goes, away from the ball hand and towards the hoop. shake: how likely a defender going the wrong way ends up on the floor. burst: how long the next steps are quicker. keep: how well the ball is protected. */
export const DRIBBLES = {
  cross: { name: 'Crossover', side: 10.5, fwd: 3, shake: 1, burst: 0.5, keep: 0.8, swap: true }, legs: { name: 'Between the legs', side: 8.5, fwd: 1.5, shake: 0.85, burst: 0.45, keep: 1.2, swap: true }, behind: { name: 'Behind the back', side: 9.5, fwd: 2, shake: 0.9, burst: 0.55, keep: 1.5, swap: true },
  hesi: { name: 'Hesitation', side: -2, fwd: 0, shake: 0.65, burst: 0.95, keep: 1, stop: true }, inout: { name: 'In and out', side: -4.5, fwd: 7, shake: 0.75, burst: 0.75, keep: 0.9 }, spin: { name: 'Spin', side: 8, fwd: 6.5, shake: 0.8, burst: 0.6, keep: 0.7, swap: true, turn: 1 }, half: { name: 'Half spin', side: -5, fwd: 5, shake: 0.65, burst: 0.6, keep: 0.8, turn: 0.5 },
  back: { name: 'Step back', side: 0, fwd: -11, shake: 0.7, burst: 0, keep: 1, free: 0.7 }, snatch: { name: 'Snatch back', side: -4.5, fwd: -8.5, shake: 0.8, burst: 0, keep: 1, free: 0.45 }, rush: { name: 'Breakdown', side: 0, fwd: 8.5, shake: 0.55, burst: 1.1, keep: 0.8 },
};
/** Who was leaning the wrong way? (x, z): where the handler went. */
function shake(s, K, b, x, z, k) {
  for (const f of K.foes(s, b)) {
    // What takes the feet away is weight: how fast the defender is going, how far that is from where the ball just went, and how many moves it has had to answer already. Low and patient hardly ever falls.
    const d = hyp(f.x - b.x, f.z - b.z); if (d > 3.4 || f.stun > 0 || !f.grounded) continue; const lean = -(f.vx * x + f.vz * z), v = hyp(f.vx, f.vz), wrong = f.swipe > 0.35 || lean > 1.5, chain = 1 + 0.22 * (Math.min(5, b.size ?? 1) - 1), p = clamp((wrong ? 0.03 + clamp(lean, 0, 9) * 0.013 + clamp(v - 5, 0, 6) * 0.008 : 0.006) * k * chain * (K.edge?.(s, b, 'break') ?? 1) * b.S.turn / f.S.steady * (f.guarding ? 0.75 : 1.15) * (f.hands > 0 ? 1.5 : 1) * (f.wind < 0.3 ? 1.3 : 1), 0.004, 0.6);
    if (s.rng.chance(p)) { const down = wrong && s.rng.chance(clamp(0.2 + lean * 0.05 + (f.deke > 0 || f.swipe > 0.35 ? 0.25 : 0), 0, 0.85)); f.stun = down ? 1.7 : 0.8; f.fall = down ? 1.7 : 0; f.vx = -x * (down ? 4.5 : 3) + f.vx * 0.3; f.vz = -z * (down ? 4.5 : 3) + f.vz * 0.3; f.guarding = false; b.free = 1.4; b.beat = 1.2; note(f, down ? 'Down!' : 'Stumbles', '#ff9a8a'); note(b, down ? 'Ankle breaker!' : 'Shook them!', '#7ff5c0'); if (down) s.mark('thud', f.x, f.y + 0.6, f.z, { sound: 'body', q: 0.8 }); s.tell(f, 'squeak'); K.broke?.(s, b, f, down); return true; } if (s.rng.chance(clamp(p * (wrong ? 5 : 6), 0, 0.85))) { bite(f, 0.4, -x, -z); f.snag = Math.max(f.snag ?? 0, f.human < 0 ? 0.45 : 0.25); b.free = Math.max(b.free ?? 0, 0.5); if (wrong) { b.beat = 0.7; s.dusted = (s.dusted ?? 0) + 1; } }
  } return false;
}
/** A rival fooled for a moment goes the wrong way. People have to be fooled by themselves. */
const bite = (f, t, x, z) => { if (f.human < 0) { f.bite = t; f.bx = x; f.bz = z; } };
export function dribble(s, K, b, kind, r = 0, escape = false) {
  const M = DRIBBLES[kind]; if (!M || b.deke > 0 || b.blown || !b.grounded || b.picked || b.aim || b.slam) return false; const h = K.hoops[s.ball.hoop], d = flat(b, h) || 1, fx = (h.x - b.x) / d, fz = (h.z - b.z) / d, way = r ? Math.sign(r) : -b.hand, side = M.side < 0 ? -way * Math.abs(M.side) : way * M.side, pace = clamp(b.speed / 6.5, 0, 1), pop = escape || kind === 'rush' ? spend(s, b) : 1, g = b.S.turn ** 0.4 * (escape && pop === 1 ? 1.25 : 1) * (0.6 + 0.4 * pace) * (pop < 1 ? 0.85 : 1);   // from a standstill there is nothing to change direction with
  let vx = (fx * M.fwd - fz * side) * g, vz = (fz * M.fwd + fx * side) * g; if (M.stop) { vx = b.vx * 0.25 - fz * side; vz = b.vz * 0.25 + fx * side; } else { vx += b.vx * 0.3; vz += b.vz * 0.3; }
  b.trip = false; b.vx = vx; b.vz = vz; b.deke = 0.34; b.move = kind; s.moves = (s.moves ?? 0) + 1; b.burst = M.burst * (escape ? 1.3 : 1) * 1.25 * pop * (K.edge?.(s, b, 'burst') ?? 1); b.keep = M.keep; b.free = Math.max(b.free ?? 0, M.free ?? 0); if (M.turn) { b.spin = 0.4 * M.turn; b.spinBy = way * M.turn; } if (M.swap) b.hand = way; b.wind = Math.max(0, b.wind - 0.09 * (escape ? 1.4 : 1) * (K.edge?.(s, b, 'tire') ?? 1)); s.tell(b, 'squeak');
  b.size = s.time - (b.sizeAt ?? -9) < 0.75 ? Math.min(5, (b.size ?? 0) + 1) : 1; b.sizeAt = s.time; if (escape && b.size > 1) b.burst *= 1 + 0.07 * (b.size - 1); /* rocked to sleep first, then gone */ const v = hyp(vx, vz) || 1; if (!shake(s, K, b, vx / v, vz / v, M.shake * (0.85 + 0.15 * b.size))) note(b, `${M.name}${b.size > 2 ? ` ×${b.size}` : ''}${b.beat > 0 ? ', past!' : ''}`, b.beat > 0 ? '#7ff5c0' : '#ffc9e3'); return true;
}
/** Standing with the ball before the first bounce: a sharp step that asks the defender a question. */
function jab(s, K, b, f, r, h) {
  if (b.deke > 0) return false; const d = flat(b, h) || 1, x = ((h.x - b.x) * f - (h.z - b.z) * r) / d, z = ((h.z - b.z) * f + (h.x - b.x) * r) / d, q = near(s, K, b); b.deke = 0.32; b.vx = x * 4; b.vz = z * 4; b.burst = 0.5; note(b, 'Jab step', '#ffc9e3'); s.tell(b, 'squeak'); if (q.f && q.d < 3.4 && s.rng.chance(clamp(0.5 * b.S.turn / q.f.S.steady, 0.1, 0.8))) { bite(q.f, 0.4, x, z); b.free = 0.5; } return true;
}

// ---------- shooting
/** The shots that somebody's own way of shooting (hoopsCards.js FORMS) changes. */
const OWN = new Set(['jumper', 'fade', 'goto']);
/** Start a shot, with everything that makes this one easier or harder. */
export function shootAs(s, K, b, kind, more = {}) { b.spin = 0; aimAs(b, kind, { wide: K.wide?.(s, b, kind) ?? 1, ...more }); if (kind === 'jumper' && K.edge) b.aim.best /= K.edge(s, b, 'quick'); const F = FORMS[b.card?.style?.form]?.[2]; if (F && OWN.has(kind)) { b.aim.best *= F.best ?? 1; b.aim.wide *= F.wide ?? 1; b.aim.cover = F.cover ?? 1; } b.trip = b.guarding = false; if (more.stick && b.inp) b.inp.shoot = true; return true; }
/** Which shot the shoot button means here and now. */
function natural(s, K, b, h, by = {}) {
  const d = flat(b, h), to = ((h.x - b.x) * b.vx + (h.z - b.z) * b.vz) / (d || 1); if (!b.grounded) { if (d < 2.9) return leap(s, K, b, h); b.aim = { t: 0, best: Math.max(0.1, b.vy / 26), kind: 'jumper', wide: 1, ...by }; return true; }
  if (b.fake > 0 && b.picked && d < 5.6) return through(s, K, b, h, by); const meek = b.human < 0 && s.rng.chance(near(s, K, b).d < 2.6 ? 0.72 : 0.3);   // the computer often lays it in instead
  if (!meek && d < slamRange(b) && (to > 3 || b.S.jump > 1.2 || d < 2)) return leap(s, K, b, h);
  if (d < 4.3) return shootAs(s, K, b, Math.abs(b.x) > HX - 1.6 && Math.abs(b.z) > 1.9 ? 'reverse' : near(s, K, b).d < 1.9 ? 'scoop' : 'layup', by); return shootAs(s, K, b, to > 5 && d < 6.9 ? 'floater' : to < -3 ? 'fade' : 'jumper', by);
}
/** After a fake, past the defender who bought it. */
function through(s, K, b, h, by, r = 0) { const d = flat(b, h) || 1, way = r ? Math.sign(r) : -b.hand; b.vx = ((h.x - b.x) / d) * 8 - ((h.z - b.z) / d) * way * 5; b.vz = ((h.z - b.z) / d) * 8 + ((h.x - b.x) / d) * way * 5; b.free = 0.8; note(b, 'Step through', '#ffc9e3'); return shootAs(s, K, b, d < 5.6 ? 'through' : 'floater', { t: -0.2, ...by }); }
/** The last two steps before the shot. */
const GATHERS = { euro: { name: 'Euro step', side: 9, fwd: 6 }, hop: { name: 'Hop step', side: 8, fwd: 6 }, spin: { name: 'Spin gather', side: 7, fwd: 8, turn: 1 } };
function gather(s, K, b, h, kind, r, by) {
  const G = GATHERS[kind], d = flat(b, h) || 1, way = r ? Math.sign(r) : -b.hand, fx = (h.x - b.x) / d, fz = (h.z - b.z) / d; b.vx = fx * G.fwd - fz * way * G.side; b.vz = fz * G.fwd + fx * way * G.side; b.free = 0.75; b.hand = way; b.picked = true; if (G.turn) { b.spin = 0.4; b.spinBy = way; } s.tell(b, 'squeak'); note(b, G.name, '#ffc9e3'); if (!by) return true;
  if (b.wind > 0 && by.run && d < slamRange(b) + 0.8) return leap(s, K, b, h); return shootAs(s, K, b, kind === 'euro' ? 'euro' : d < 5.4 ? 'layup' : 'floater', { t: -0.2, ...by });
}
/** The stick is the shoot button for as long as it stays out. Pulling it back and pushing it up in one beat is a rhythm shot: harder, and wider open for it.
 *  Returns whether the shot is still being held. */
export function stickShot(P, A) {
  if (!A.stick) return true; const { f = 0, m = 0 } = P; if (A.stick === 'down') { if (f < -0.5) return true; A.left ??= A.t; if (f > 0.55) { const beat = A.t - A.left; A.rhythm = beat > 0.03 && beat < 0.13; if (A.rhythm) A.wide = (A.wide ?? 1) * 1.35; else A.tempo = beat <= 0.03 ? 'fast' : 'slow'; if (A.rhythm) A.tempo = 'good'; return false; } if (A.t - A.left < 0.15 && A.t > 0) return true; if (A.t > 0) A.t = A.left; return false; } return m > 0.5;
}

// ---------- the post
const inPost = (s, K, b, h) => { const q = near(s, K, b); return flat(b, h) < 9.5 && q.f && q.d < 3.1 && hyp(q.f.x - h.x, q.f.z - h.z) < flat(b, h) + 0.6; };
function footwork(s, K, b, h, inp) {
  const d = flat(b, h) || 1, fx = (h.x - b.x) / d, fz = (h.z - b.z) / d, f = (inp.wx ?? 0) * fx + (inp.wz ?? 0) * fz, r = (inp.wz ?? 0) * fx - (inp.wx ?? 0) * fz, way = Math.sign(r) || -b.hand, q = near(s, K, b); if (hyp(inp.wx ?? 0, inp.wz ?? 0) < 0.35) return pump(s, K, b);
  const go = (vf, vr, free, text) => { b.vx = fx * vf - fz * vr; b.vz = fz * vf + fx * vr; b.free = free; b.picked = true; b.post = false; b.hand = way; note(b, text, '#ffc9e3'); s.tell(b, 'squeak'); return true; };
  if (f < -0.6) return go(-12, 0, 0.8, 'Post step back'); if (f > 0.3) { if (q.f && s.rng.chance(clamp(0.5 * b.S.dash / q.f.S.steady * (K.edge?.(s, b, 'push') ?? 1) / (K.edge?.(s, q.f, 'brace') ?? 1), 0.15, 0.85))) { q.f.vx += -fz * -way * 6; q.f.vz += fx * -way * 6; q.f.snag = 0.4; } return go(9, way * 5, 0.8, 'Drop step'); } return go(2, way * 10, 0.6, 'Post hop');
}
function pump(s, K, b) { b.fake = 0.5; note(b, 'Pump fake', '#ffe9a8'); K.faked?.(s, b); return true; }
/** The stick with the back to the hoop. */
function postMove(s, K, b, G, h, inp) {
  const d = flat(b, h), slow = !!inp.run, by = { stick: 'any' }; if (G.type === 'spin' || G.type === 'half') { b.post = false; const q = near(s, K, b); if (q.f && s.rng.chance(clamp(0.45 * b.S.turn / q.f.S.steady, 0.1, 0.75))) { q.f.snag = 0.5; note(b, 'Quick spin', '#7ff5c0'); } return dribble(s, K, b, 'spin', G.r) || true; }
  if (G.type === 'hold') {
    if (slow) { K.faked?.(s, b); b.free = 0.6; } if (G.f > 0.85) { if (hyp(inp.wx ?? 0, inp.wz ?? 0) > 0.4 && d < 5.5) return shootAs(s, K, b, 'layup', by); return shootAs(s, K, b, 'goto', by); } if (G.f > 0.15 && d < 6.8) { note(b, slow ? 'Shimmy hook' : 'Post hook', '#ffc9e3'); return shootAs(s, K, b, 'hook', by); }
    note(b, slow ? 'Shimmy fade' : 'Post fade', '#ffc9e3'); const w = d || 1; b.vx = (-(h.x - b.x) / w) * 6; b.vz = (-(h.z - b.z) / w) * 6; return shootAs(s, K, b, 'postfade', by);
  }
  if (G.f > 0.7) { b.post = false; b.faced = 0.6; b.psi = Math.atan2(h.x - b.x, h.z - b.z); note(b, 'Faces up', '#ffc9e3'); return true; } if (G.f < -0.7) return pump(s, K, b); if (b.deke > 0) return false; b.deke = 0.35; const q = near(s, K, b); note(b, 'Shoulder fake', '#ffc9e3'); if (q.f && s.rng.chance(0.45)) { bite(q.f, 0.4, -((h.z - b.z) / d) * G.r, ((h.x - b.x) / d) * G.r); b.free = 0.6; } return true;
}

// ---------- passing
/** Somebody to throw to: where the stick points, or the best placed one ahead. */
export function target(s, K, b, wx = 0, wz = 0, far = false) {
  const L = K.mates(s, b).filter((m) => m.stun <= 0 && !m.out); if (!L.length) return null; const w = hyp(wx, wz), ux = w > 0.3 ? wx / w : Math.sin(b.psi), uz = w > 0.3 ? wz / w : Math.cos(b.psi); return L.map((q) => { const dx = q.x - b.x, dz = q.z - b.z, d = hyp(dx, dz) || 1; return { q, k: (dx * ux + dz * uz) / d + d * (far ? 0.03 : -0.012) + (q.wants > 0 ? 0.5 : 0) }; }).sort((p, q) => q.k - p.k)[0].q;
}
const OOP = 9;
const cutter = (s, K, b, wx, wz) => { const h = K.hoops[s.ball.hoop], L = K.mates(s, b).filter((m) => m.stun <= 0 && !m.out && flat(m, h) < OOP), t = hyp(wx, wz) > 0.3 ? target(s, K, b, wx, wz) : null; return (t && L.includes(t) ? t : L.sort((p, q) => flat(p, h) - flat(q, h))[0]) ?? null; };
/** Throw it. kind: chest, bounce, wrap, skip, lob, oop, jump, flashy, hand, or auto: whatever gets there. again: change a ball already on its way (the second tap of a double tap). */
export function send(s, K, b, m, kind = 'chest', { again = false, keep = false, lead = 1 } = {}) {
  if (!m || (!again && !carries(s, b))) return false; const o = s.ball, h = K.hoops[o.hoop]; let dx = m.x - b.x, dz = m.z - b.z, d = hyp(dx, dz) || 1; const q = near(s, K, b), tight = q.d < 1.8 ? 1 : 0; let calm = 1, ox = 0, oz = 0; const sure = (K.edge?.(s, b, 'pass') ?? 1) * hardPass(s, K, b) * b.S.steady, plain = kind;
  if (kind === 'auto') { kind = wise(b, m, K.foes(s, b), lead).kind; if (kind !== 'chest' && b.human >= 0) note(b, kind === 'lob' ? 'Over the top' : 'Off the floor', '#ffc9e3'); }
  if (kind === 'smart') { const iq = passIq(s, K, b), w = pick(b, m, K.foes(s, b), iq, s.rng, h); kind = w.kind; lead = w.lead; ox = w.ox; oz = w.oz; calm = 1.25 - 0.5 * iq; const word = { bounce: 'Off the floor', skip: 'Skip pass', wrap: 'Around the body' }[kind]; if (word) note(b, word, '#ffc9e3'); }
  if (!again) { if (kind === 'chest' && d < 2.3) kind = 'hand'; Object.assign(o, { by: -1, last: b.id, x: b.x + (dx / d) * 0.6, z: b.z + (dz / d) * 0.6, y: b.y + handOf(kind) }); }
  // a throw against the way the body faces, or at a full run, is a harder one
  const turned = plain === 'flashy' || kind === 'hand' ? 0 : Math.max(0, -Math.cos(Math.atan2(dx, dz) - b.psi)) * 0.35 + Math.max(0, b.speed - 7) * 0.05, slip = turned + (kind === 'flashy' ? 0.5 : kind === 'skip' ? 0.35 : 0) + tight * (kind === 'chest' || kind === 'skip' ? 0.35 : 0) + Math.max(0, d - 14) * 0.04, a = s.rng.range(0, 6.283), e = (slip * calm * s.rng.range(0, 1.6)) / sure;
  const low = kind === 'bounce' || kind === 'wrap', T = launch(o, b, m, kind, { sure: lead, ex: ox + Math.sin(a) * e, ez: oz + Math.cos(a) * e, hoop: h, again });
  Object.assign(o, { mode: 'pass', to: m.id, t: again ? 0.15 : 0, pts: 0, lob: kind === 'oop', low, kind, hardly: [...(tight || !b.grounded ? ['bail'] : []), ...(b.x * h.dx < 0 ? ['outlet'] : [])] });
  b.aim = null; b.trip = b.picked = b.post = false; b.grab = 0.45; if (kind !== 'flashy' && kind !== 'hand') b.psi = Math.atan2(dx, dz); for (const w of K.mates(s, b)) w.oop = 0; if (kind === 'oop') m.oop = T; m.wants = 0; if (!again) s.tell(b, 'swing', {});
  if (kind === 'flashy') { note(b, 'No look!', '#ffc9e3'); K.style?.(s, b); } if (!keep) K.pilot?.(s, b, m); return true;
}
/** Off the glass, to nobody but yourself. */
function toMyself(s, K, b, h) { const o = s.ball; if (flat(b, h) > 8 || !K.mates) return false; const T = 0.85; Object.assign(o, { by: -1, last: b.id, mode: 'pass', to: b.id, t: 0, pts: 0, lob: true, low: false, bounce: 0, kind: 'self', x: b.x + h.dx * 0.6, z: b.z, y: b.y + 3.4 }); o.vx = (h.x + h.dx * 0.3 - o.x) / T; o.vz = (h.z - o.z) / T; o.vy = (RIM + 1 - o.y + 0.5 * GB * T * T) / T; b.aim = null; b.picked = b.trip = b.post = false; b.grab = 0; b.oop = T; note(b, 'Off the glass!', '#ffd21f'); s.tell(b, 'swing', {}); return true; }
/** Winding up to pass and keeping it. */
function fakePass(s, K, b) { if (b.deke > 0) return false; b.deke = 0.35; b.free = 0.5; note(b, 'Fake pass', '#ffe9a8'); const q = near(s, K, b); if (q.f && q.d < 4 && s.rng.chance(0.5)) bite(q.f, 0.4, -b.vz || 1, b.vx || 0.5); return true; }

// ---------- the match, one bird and step at a time
/** The hook hoops.js calls instead of its own simple buttons. inp comes from proButtons, or from a rival's head. */
export function pro(s, K, b, inp) {
  const P = hands(s, b), E = presses(P, inp), o = s.ball, h = K.hoops[K.hoop(s, b)], mine = carries(s, b), H = o.by >= 0 ? s.birds[o.by] : null, G = stick(P, b, inp, h), ours = mine || (H ? H.team === b.team : s.side === b.team), man = b.human >= 0;
  b.icons = man && iconMenu(s, b, inp, ours) && b.stun <= 0 && (mine || !K.locked?.(b)); b.guarding = !!inp.guard && b.stun <= 0; b.hands = 0; if (b.stun > 0) { b.planted = 0; b.screen = null; return false; } if (man && K.team?.(s, b, E, P)) return true;
  if (P.owe && (mine || !ours || P.owe.by !== b.id || s.time - P.owe.t > 0.5)) P.owe = null;
  if (!mine) { b.trip = b.picked = b.post = false; if (sealed(s, b) && (inp.swim || (G && Math.abs(G.r) > 0.35))) swim(s, b, inp.swim || Math.sign(G.r)); if (boxing(s, K, b, inp)) { b.guarding = false; b.screen = null; b.planted = 0; return true; } return ours ? away(s, K, b, inp, E, H, P) : defend(s, K, b, inp, E, G, H, P); }
  b.planted = 0; b.screen = null; o.hoop = K.hoop(s, b); if (b.slam) { if (man && (P.m ?? 0) > 0.5) inp.shoot = true; return false; } const w = hyp(inp.wx ?? 0, inp.wz ?? 0);
  if (P.touch && P.touch > s.time) { P.touch = 0; const m = target(s, K, b, inp.wx, inp.wz); if (m) { note(b, 'Touch pass', '#ffc9e3'); return send(s, K, b, m, 'auto'); } } P.touch = 0;
  if (!man) return rival(s, K, b, inp, E, h);
  // icons: press the button over a friend. Everything else works as always, so the stick still dribbles and shoots
  if (b.icons) { const L = K.icons(s, b), B4 = ['pass', 'bounce', 'shoot', 'lob'], i = B4.findIndex((k) => E[k].hit); for (const k of B4) if (inp[k]) P.used[k] = true; if (i >= 0 && L[i]) { P.menu = false; return send(s, K, b, L[i], b.aim ? 'jump' : 'smart'); }   /* one pass, and the icons are gone */ if (b.aim && !b.aim.stick) { inp.shoot = true; return false; } if (G && inp.icon) { const d = flat(b, h) || 1, fx = (h.x - b.x) / d, fz = (h.z - b.z) / d; P.menu = false; return send(s, K, b, target(s, K, b, fx * G.f - fz * G.r, fz * G.f + fx * G.r), 'flashy'); }   /* R1 still down and a flick: no-look */ for (const k of B4) { inp[k] = false; E[k] = {}; } }
  const quick = P.low > s.time - 0.5 && o.from >= 0 && s.time - o.fromAt < 0.5 && !b.aim && b.grounded && flat(b, h) > 5.5;   // hands were ready before the ball came
  const early = P.ready > s.time - 1 && inp.shoot && !b.aim && b.grounded && o.from >= 0 && s.time - o.fromAt < 0.5; P.ready = 0; if (early) { P.used.shoot = true; if (quick) { shootAs(s, K, b, 'jumper', { t: -0.035 }); b.aim.best *= 0.8; b.aim.wide *= 0.93; note(b, 'Quick catch', '#ffc9e3'); return true; } return natural(s, K, b, h); }   /* asked for while the pass was in the air: it goes up on the catch */
  if (quick && (E.shoot.hit || (G?.type === 'hold' && G.f < -0.8))) { P.low = 0; shootAs(s, K, b, 'jumper', { t: -0.035, ...(E.shoot.hit ? {} : { stick: 'down' }) }); b.aim.best *= 0.8; b.aim.wide *= 0.93; note(b, 'Quick catch', '#ffc9e3'); if (b.aim.stick) inp.shoot = true; return true; }
  if (b.aim) {
    const A = b.aim; if (A.kind === 'euro' && inp.guard && !A.slow && A.t < 0.12) { A.slow = true; A.wide = (A.wide ?? 1) * 1.22; b.vx *= 0.55; b.vz *= 0.55; b.free = Math.max(b.free ?? 0, 1.1); note(b, 'Slow step', '#ffc9e3'); }   /* a change of pace on the last step: the defender flies past */ if (E.lob.hit && A.t < 0.1 && (inp.wx * h.dx > 0.2 || flat(b, h) < 5) && toMyself(s, K, b, h)) { P.used.lob = true; return true; } if (A.t > 0 || E.pass.hit) for (const [k, q] of [['pass', 'jump'], ['bounce', 'bounce'], ['lob', 'lob']]) if (E[k].hit) { P.used[k] = true; note(b, 'Jump pass', '#ffc9e3'); return send(s, K, b, target(s, K, b, inp.wx, inp.wz), q); }
    if (A.stick) inp.shoot = stickShot(P, A); return false;
  }
  // both at once
  if ((E.lob.hit && inp.bounce && P.t.bounce < 0.15) || (E.bounce.hit && inp.lob && P.t.lob < 0.15)) { P.used.lob = P.used.bounce = true; return fakePass(s, K, b); }
  if (b.trip && w > 0.5) { b.go = (b.go ?? 0) + STEP; if (b.go > 0.1) { b.trip = false; b.go = 0; } } else b.go = 0;
  protect(s, K, b, inp, P); const wasPost = b.post; b.post = !!inp.guard && !b.picked && !(b.faced > 0) && (wasPost || b.speed < 6) && (wasPost ? flat(b, h) < 10 && near(s, K, b).d < 4 : inPost(s, K, b, h)); if (b.post) b.trip = false;
  if (throws(s, K, b, inp, E, P)) return true; nudge(s, K, b, inp, P, w);
  if (b.post) { if (E.shoot.tap) return footwork(s, K, b, h, inp); if (E.shoot.hold) return shootAs(s, K, b, flat(b, h) < 5.5 ? 'hook' : 'postfade'); if (G) return postMove(s, K, b, G, h, inp); return false; }
  if (E.shoot.hit) { if (P.hop && s.time - P.hop < 0.3) { P.hop = 0; return gather(s, K, b, h, 'spin', 0, { run: !!inp.run }); } return natural(s, K, b, h); }
  if (G && b.deke > 0 && b.deke < 0.27 && G.type !== 'hold' && !b.picked) { P.queue = { G: { ...G }, run: !!inp.run, t: s.time }; return false; }   /* asked for in the middle of the move before: it comes right after */
  if (!G && P.queue && b.deke <= 0) { const Q = P.queue; P.queue = null; if (s.time - Q.t < 0.3) return stickMove(s, K, b, Q.G, h, { ...inp, run: Q.run || inp.run }); } if (G) P.queue = null;
  return G ? stickMove(s, K, b, G, h, inp) : false;
}
/** A quick tap of guard with the ball: the body goes between the ball and whoever is chasing, and they are stuck on the hip for a moment. */
function protect(s, K, b, inp, P) {
  const was = P.gd ?? 0; P.gd = inp.guard ? was + STEP : 0; if (inp.guard || !was || was > HOLD || b.deke > 0 || b.picked || (P.hip ?? 0) > s.time) return; const { f, d } = near(s, K, b); if (!f || d > 2.9) return; const h = K.hoops[s.ball.hoop]; P.hip = s.time + 1.6; b.keep = 1.7; b.wind = Math.max(0, b.wind - 0.05);
  if (flat(f, h) < flat(b, h) - 1.1) { note(b, 'Protects it', '#ffc9e3'); return; } f.snag = Math.max(f.snag ?? 0, 0.55 * clamp(b.S.dash ** 0.4 * (K.edge?.(s, b, 'push') ?? 1) / f.S.steady ** 0.5, 0.6, 1.5)); b.burst = Math.max(b.burst, 0.35); s.tell(f, 'bump', { force: 0.3 }); note(b, 'On the hip', '#7ff5c0');
}
/** Somebody running into a set defender again and again hears about the right stick, three times a match at most. */
function nudge(s, K, b, inp, P, w) {
  if (b.deke > 0 || b.post || (P.told ?? 0) > 2) { P.stuck = 0; return; } const q = near(s, K, b), h = K.hoops[s.ball.hoop]; if (w < 0.5 || q.d > 2.4 || !q.f.guarding || (q.f.x - b.x) * (h.x - b.x) + (q.f.z - b.z) * (h.z - b.z) < 0) { P.stuck = Math.max(0, (P.stuck ?? 0) - STEP); return; }
  if ((P.stuck = (P.stuck ?? 0) + STEP) > 0.8) { P.stuck = -4; P.told = (P.told ?? 0) + 1; note(b, inp.keys ? 'A dribble move gets you past' : 'Flick the right stick to get past', '#ffd21f'); b.grade.t = 1.8; }
}
/** The shoot button was let go before the feet left the floor. On the run that is a hop step, standing still a pump fake; either way the dribble is spent. */
export function faked(s, K, b, A) {
  const P = hands(s, b), h = K.hoops[s.ball.hoop], d = flat(b, h), to = ((h.x - b.x) * b.vx + (h.z - b.z) * b.vz) / (d || 1); if (A && !A.stick && to > 3 && d < 8 && !b.picked && b.human >= 0) { b.fake = 0; P.hop = s.time; gather(s, K, b, h, 'hop', 0, null); return; } if (!b.trip) { if (!b.picked) P.pull = s.time + 0.42; b.picked = true; }
}
/** Everything on the pass buttons. */
function throws(s, K, b, inp, E, P) {
  const to = (far) => target(s, K, b, inp.wx, inp.wz, far), did = (kind, m) => { P.last = { kind, t: s.time, by: b.id, m: m?.id }; return send(s, K, b, m, kind); };
  if (E.pass.hit && K.pilot) { const m = to(); if (!m) return false; P.last = { kind: 'auto', t: s.time, by: b.id, m: m.id }; P.owe = { to: m.id, by: b.id, t: s.time }; return send(s, K, b, m, 'auto', { keep: true }); }   /* it leaves with the press. What the thumb does next says whether control goes along or this is a give and go */
  if (E.pass.tap) return did('auto', to()); if (E.pass.hold) { const m = to(); if (!m) return false; P.used.pass = true; P.give = { to: m.id, by: b.id, t: s.time }; note(b, 'Give and go', '#ffc9e3'); return send(s, K, b, m, 'auto', { keep: true }); }
  if (E.bounce.tap) return did('bounce', to()); if (E.bounce.hold) { const m = to(); if (m) { P.open = m.id; m.cut = 1.6; note(m, 'Cuts!', '#ffe9a8'); } return false; } if (E.bounce.up && P.open >= 0) { const m = s.birds[P.open]; P.open = -1; return send(s, K, b, m, 'bounce', { lead: 1 }); }
  if (E.lob.tap) return did('lob', to()); if (E.lob.hold) { P.used.lob = true; return did('skip', to(true)); } return false;
}
/** The second tap of a double tap finds the ball already in the air, and changes what it is. */
function second(s, K, b, E, P) {
  const L = P.last, o = s.ball; if (!L || o.mode !== 'pass' || o.last !== L.by || s.time - L.t > 0.3) return false; const from = s.birds[L.by];
  if (L.kind === 'bounce' && E.bounce.hit) { P.last = null; P.used.bounce = true; note(from, 'Wrap pass', '#ffc9e3'); return send(s, K, from, s.birds[o.to], 'wrap', { again: true, keep: true }); }
  if (L.kind === 'lob' && E.lob.hit) { P.last = null; P.used.lob = true; const m = cutter(s, K, from, b.x - from.x, b.z - from.z); if (!m) return false; send(s, K, from, m, 'oop', { again: true, keep: true }); if (m !== b && b.human >= 0 && b !== from) K.pilot?.(s, b, m); return true; } return false;
}
function stickMove(s, K, b, G, h, inp) {
  const P = hands(s, b);
  const d = flat(b, h) || 1, to = ((h.x - b.x) * b.vx + (h.z - b.z) * b.vz) / d, run = !!inp.run, side = Math.abs(G.r) > 0.35, own = G.r * b.hand > 0, down = { stick: 'down' }, any = { stick: 'any', run }, drive = to > 3 && d < 7.6;
  if (b.picked && P.pull > s.time && G.type === 'tap' && Math.abs(G.r) > 0.35) { P.pull = 0; b.picked = false; b.fake = 0; b.free = Math.max(b.free ?? 0, 0.6); const went = dribble(s, K, b, G.r * b.hand > 0 ? 'hesi' : 'cross', G.r, run); if (!(b.beat > 0)) note(b, 'Pulls it back', '#ffc9e3'); return went; }   // the shot was never meant: the dribble goes on
  if (b.picked) { if (G.type === 'tap') return G.f < -0.7 ? pump(s, K, b) : false; return G.f < -0.8 && !(b.fake > 0) ? shootAs(s, K, b, 'jumper', down) : d < 6.5 ? through(s, K, b, h, { stick: 'any' }, G.r) : shootAs(s, K, b, 'jumper', down); }
  if (b.trip) {
    if (G.type === 'spin' || G.type === 'half') { note(b, 'Spin out', '#ffc9e3'); return dribble(s, K, b, 'spin', G.r); } if (G.type === 'hold' && G.f < -0.6) return shootAs(s, K, b, 'jumper', down); if (G.type === 'hold' && G.f > 0.8) return shootAs(s, K, b, 'goto', any);
    if (G.f < -0.7) return run ? dribble(s, K, b, 'back') : pump(s, K, b); return run ? dribble(s, K, b, 'hesi', G.r, true) : jab(s, K, b, G.f, G.r, h);
  }
  if (drive && G.type === 'spin') return gather(s, K, b, h, 'spin', G.r, any);
  if (drive && G.type === 'hold') {
    if (G.f < -0.35 && side) return gather(s, K, b, h, run ? 'hop' : 'euro', G.r, any); if (G.f < -0.6) return shootAs(s, K, b, 'floater', { stick: 'down' }); if (run && d < slamRange(b) + 0.9) { if (side) b.hand = Math.sign(G.r); return leap(s, K, b, h); }
    if (d < 6) return shootAs(s, K, b, G.f > 0.8 ? 'layup' : Math.abs(b.x) > HX - 2.2 && Math.abs(b.z) > 1.6 && G.r * Math.sign(b.z) * h.dx > 0 ? 'reverse' : 'scoop', any);
  }
  if (G.type === 'hold') { if (G.f < -0.8) return shootAs(s, K, b, to < -3 ? 'fade' : 'jumper', down); if (G.f > 0.85 && !run && to < 3) return shootAs(s, K, b, 'goto', any); }
  if (G.type === 'spin') return dribble(s, K, b, 'spin', G.r); if (G.type === 'half') return dribble(s, K, b, 'half', G.r); if (G.f > 0.85) return dribble(s, K, b, run ? 'rush' : 'inout', b.hand);
  if (G.f < -0.85) return dribble(s, K, b, 'back'); if (own) return dribble(s, K, b, G.f < -0.4 ? 'snatch' : 'hesi', G.r, run); return dribble(s, K, b, G.f > 0.4 ? 'cross' : G.f < -0.4 ? 'behind' : 'legs', G.r, run)
}
/** R1 and the button over a friend: from now on you are that one, whoever has the ball. */
function choose(s, K, b, inp, E, P) { const L = K.icons(s, b), i = ['pass', 'bounce', 'shoot', 'lob'].findIndex((k) => E[k].hit), m = L[i]; for (const k of KEYS) if (inp[k]) P.used[k] = true; if (!m) return false; if (m.human >= 0) { note(m, 'Taken', '#ffe9a8'); return false; } if (K.pilot(s, b, m)) { note(m, 'You', '#ffd21f'); P.menu = false; } return true; }
/** A friend has the ball: ask for it, ask for a lob, or stand in somebody's way. */
function away(s, K, b, inp, E, H, P) {
  b.planted = 0; if (s.ball.mode === 'pass' && s.ball.to === b.id && !s.ball.lob) { if (inp.guard) P.low = s.time; if (E.shoot.hit) P.ready = s.time; else if (!inp.shoot) P.ready = 0; } if (b.icons) { choose(s, K, b, inp, E, P); return true; } if (second(s, K, b, E, P)) return true; const o = s.ball; if (o.mode === 'pass' && o.to === b.id && (E.pass.hit || E.bounce.hit)) { P.used.pass = P.used.bounce = true; P.touch = s.time + 0.8; return true; }
  if (P.owe) { const O = P.owe, m = s.birds[O.to]; if (inp.shoot) P.ready = s.time; if (!inp.pass) { P.owe = null; if (m.human < 0) K.pilot?.(s, b, m); } else if (s.time - O.t >= HOLD) { P.owe = null; P.used.pass = true; P.give = { to: O.to, by: b.id, t: O.t }; note(b, 'Give and go', '#ffc9e3'); } return false; }
  if (P.give && H && P.give.to === H.id && P.give.by === b.id) { if (E.pass.up || s.time - P.give.t > 2.6) { P.give = null; return H.human < 0 && !H.aim && !H.slam ? send(s, K, H, b, flat(b, K.hoops[o.hoop]) < 4 ? 'oop' : 'auto') : false; } return false; } if (P.give && s.time - P.give.t > 3) P.give = null;
  if (E.pass.hit && H) { b.wants = 1.2; note(b, 'Here!', '#ffe9a8'); return true; } if (E.lob.hit && H) { b.wants = b.askUp = 1.2; note(b, 'Up top!', '#ffe9a8'); return true; } b.screen = (inp.bounce || inp.screen) && b.grounded ? b.screen ?? { x: b.x, z: b.z, t: 0 } : null; if (b.screen) { const Q = b.screen, w = hyp(inp.wx ?? 0, inp.wz ?? 0), tap = w > 0.6 && Q.free; Q.t += STEP; Q.free = w < 0.35 || (Q.free && w <= 0.6); if (tap) { Q.to = Math.atan2(inp.wx, inp.wz); note(b, 'Turns the screen', '#ffe9a8'); } if (Q.to !== undefined) Q.psi = (Q.psi ?? b.psi) + wrapAngle(Q.to - (Q.psi ?? b.psi)) * 0.3; } return !!b.screen;
}
/** The right stick held up or down is wings up: a better contest on slower feet. To the side it is for cutting off. */
const raised = (inp) => { const x = Math.abs(inp.sx ?? 0), y = Math.abs(inp.sy ?? 0); return y > 0.65 && y > x; };
/** Low in front of somebody, wings up, a quick step across, a body in the way, a hand on the ball. */
function defend(s, K, b, inp, E, G, H, P) {
  b.screen = null; const v = H && K.foes(s, b).includes(H) ? H : null; if (b.icons) return choose(s, K, b, inp, E, P);
  if (inp.plant && b.grounded) { b.planted = (b.planted ?? 0) + STEP; return true; } b.planted = 0; if (b.human >= 0 && E.swap.hit && K.nextBird) { const m = K.nextBird(s, b); if (m) { P.used.swap = true; K.pilot(s, b, m, true); return true; } }
  if (G && inp.guard && G.f > 0.7 && v && pullAway(s, K, b, v)) return true;
  if (G && !(raised(inp) && G.type === 'hold') && (inp.guard || inp.run) && b.deke <= 0 && !b.blown && b.grounded) { const h = K.hoops[K.hoop(s, b)], d = flat(b, h) || 1, far = d > 14, fx = far ? h.dx : (h.x - b.x) / d, fz = far ? h.dz : (h.z - b.z) / d, x = fx * G.f - fz * G.r, z = fz * G.f + fx * G.r; cutoff(s, K, b, x, z, !!inp.run && !inp.guard); return true; }
  if (raised(inp) || inp.hands > 0) b.hands = 1; if (E.steal.hold && v && b.human >= 0 && hyp(v.x - b.x, v.z - b.z) < 2.6 && K.hack) { P.used.steal = true; K.hack(s, b, v); return true; } if (E.steal.hit) { swipe(s, K, b); return true; } return false;
}
/** Stepping away from a bird who leans on you with its back. One who is pushing falls into the gap and may lose the ball; one who is not has you out of the way. True if it was tried. */
export function pullAway(s, K, b, v) {
  const h = K.hoops[v.team], dx = h.x - b.x, dz = h.z - b.z, d = hyp(dx, dz) || 1; if (!v.post || v.aim || v.stun > 0 || b.stun > 0 || b.deke > 0 || b.blown || !b.grounded || hyp(v.x - b.x, v.z - b.z) > 3.1 || (b.pullT ?? 0) > s.time) return false;
  b.pullT = s.time + 2.5; b.deke = 0.5; b.hug = Math.max(b.hug ?? 0, 0.5); const way = (dx * (v.z - b.z) - dz * (v.x - b.x)) > 0 ? 1 : -1; b.vx = (dx / d) * 5 - (dz / d) * 5 * way; b.vz = (dz / d) * 5 + (dx / d) * 5 * way; s.tell(b, 'squeak');
  const leans = s.time - (v.shoveAt ?? -9) < 0.15 ? clamp((v.shove ?? 0) / 0.5, 0, 1) : 0; if (!s.rng.chance(clamp(leans * 0.6 * (K.edge?.(s, b, 'brace') ?? 1) * b.S.turn / v.S.steady, 0, 0.85))) { b.stun = 0.4; v.free = 0.9; note(b, leans ? 'No luck' : 'Out of the way', '#ff9a8a'); return true; }
  v.post = false; v.stun = 0.75; v.vx = (dx / d) * 5; v.vz = (dz / d) * 5; note(b, 'Pulled away!', '#7ff5c0'); note(v, 'Off balance', '#ff9a8a'); s.tell(v, 'bump', { force: 0.4 }); if (s.rng.chance(clamp(0.45 / (K.edge?.(s, v, 'hold') ?? 1), 0.1, 0.6))) { v.tov++; v.streak = 0; lose(s, v, (dx / d) * 5, 4, (dz / d) * 5); } return true;
}
/** Cutting somebody off. The long one is a lunge: it can knock the ball loose, and it can miss by a mile. */
export function cutoff(s, K, b, x, z, lunge = false) {
  b.hug = Math.max(b.hug ?? 0, 0.6); const m = hyp(x, z) || 1, v = (lunge ? 16 : 10.5) * (0.6 + 0.4 * b.S.accel ** 0.5) * (K.edge?.(s, b, 'cut') ?? 1); if (lunge && spend(s, b) < 1) lunge = false; x /= m; z /= m; b.deke = lunge ? 0.8 : 0.42; b.wind = Math.max(0, b.wind - (lunge ? 0.16 : 0.07)); s.tell(b, 'squeak'); if (lunge) { b.dashT = 0.2; b.dashX = x; b.dashZ = z; } else { b.vx = x * v; b.vz = z * v; }
  const H = s.ball.by >= 0 ? s.birds[s.ball.by] : null; if (H && K.foes(s, b).includes(H) && hyp(H.x - b.x, H.z - b.z) < 3.4 && H.vx * x + H.vz * z > 1.5) { note(b, 'Cut off!', '#7ff5c0'); H.snag = 0.35; H.wind = Math.max(0, H.wind - 0.16); if (H.blown || H.wind <= 0) H.keep = 0.4; }
}
/** Rivals name what they want instead of wiggling a stick: move, shot, throw. */
function rival(s, K, b, inp, E, h) {
  if (b.aim) return false; if (b.trip && hyp(inp.wx ?? 0, inp.wz ?? 0) > 0.4) b.trip = false; b.post = !!inp.guard && !b.picked && inPost(s, K, b, h);
  if (E.shoot.hit) { const k = inp.shot; if (k === 'pump') return pump(s, K, b); if (b.grounded && GATHERS[k]) return gather(s, K, b, h, k, inp.side ?? 0, {}); if (b.grounded && SHOTS[k] && flat(b, h) > slamRange(b)) return shootAs(s, K, b, k); if (b.post) return shootAs(s, K, b, flat(b, h) < 5 ? 'hook' : 'postfade'); return natural(s, K, b, h); }
  if (E.pass.hit) { const m = target(s, K, b, inp.wx, inp.wz); if (!m) return false; const W = wise(b, m, K.foes(s, b)); if (W.risk > 0.36 && !b.picked && !b.aim && !(m.human >= 0) && s.shot > 1.5 && s.rng.chance(0.55 + 0.4 * b.skill)) { b.held.pro.used.pass = true; s.kept = (s.kept ?? 0) + 1; return false; } return send(s, K, b, m, inp.how === 'skip' && W.risk < 0.3 ? 'skip' : W.kind); } if (E.lob.hit) { const m = cutter(s, K, b, inp.wx, inp.wz); return m ? send(s, K, b, m, 'oop') : false; } if (inp.move && b.deke <= 0) return dribble(s, K, b, inp.move, inp.side ?? 0); return false;
}
