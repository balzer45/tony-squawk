// What a bird does with its body on a basketball court, turned up far too high: flips and windmills on the way to the rim, crossovers that swing the whole bird,
// chest beating after a basket and sulking after the other side's. Looks only. It reads what the match already says, so everybody on a LAN sees the same show.
import { DANCES } from '../render/dances.js';
import { roleOf } from './hoopsDrama.js';
const { sin, cos, abs, PI, max, min, atan2, asin, hypot, round, exp } = Math, TAU = PI * 2;
const c01 = (t) => max(0, min(1, t)), ease = (t) => t * t * (3 - 2 * t), hump = (c, a, z) => (c <= a || c >= z ? 0 : sin(((c - a) / (z - a)) * PI)), mix = (a, b, k) => a + (b - a) * k;
/** Turns a wing so that its tip points outward, up and forward by these shares. */
export function point(side, out, up, fwd) { const l = hypot(out, up, fwd) || 1; let a = atan2(up, -fwd); if (a < -1.7) a += TAU; return [a, -asin(max(-1, min(1, (side * out) / l))), 0]; }
const both = (out, up, fwd) => (s) => point(s, out, up, fwd), pick = (list, n) => list[((n % list.length) + list.length) % list.length];
/** One wing does something, the other balances. */
const lead = (h, a, b = [1, 0.25, -0.2]) => (s) => point(s, ...(s === h ? a : b));

/** Everything about a bird that its flair depends on, small enough to keep for a replay. */
export function act(s, b) {
  const o = s.ball, C = s.cheer, A = b.aim, q = b.slam, have = o?.by === b.id, H = o?.by >= 0 ? s.birds[o.by] : null, age = C ? s.time - C.t : 99;
  const out = { have, hand: b.hand ?? 1, aim: A ? A.kind : '', at: A ? A.t : 0, best: A ? A.best : 0, slam: q ? min(1, q.t / q.T) : -1, T: q ? q.T : 0, oop: !!q?.oop, n: b.id * 7 + (b.fgm ?? b.pts ?? 0) * 5 + (b.fga ?? 0) * 3, big: (b.S?.jump ?? 1) > 1.15,
    deke: b.deke > 0 ? 1 - b.deke / 0.34 : -1, move: b.move ?? '', post: !!b.post, picked: !!b.picked, guard: !!b.guarding && !have, hands: b.hands ?? 0, planted: b.planted > 0, screen: !!b.screen, bump: b.bodied > 0.35 ? min(1, (b.bodied - 0.35) * 4) : 0, box: !!b.box?.said, held: !!b.seal && b.seal.t >= s.time, fall: b.fall ?? 0, stun: b.stun ?? 0, knock: b.knock ?? 0, reach: b.reachAt ? s.time - b.reachAt : 9,
    shot: o?.mode === 'shot' && o.last === b.id ? o.t : -1, air: !b.grounded, low: b.y < 0.4, wants: b.wants > 0 || b.oop > 0, mine: H ? H.team === b.team : false, tip: s.tip?.ids.includes(b.id) ? (s.tip.up ? 2 : 1) : 0, thrower: s.inb?.by === b.id, free: s.free ? (s.free.by === b.id ? 2 : 1) : 0, rest: s.pause > 0, cheer: '', age, up: 0 };
  if (o && ((have && !A && !q && !b.picked && !b.trip) || out.reach < 0.32)) { const dx = o.x - b.x, dz = o.z - b.z, S = sin(b.psi), Z = cos(b.psi); out.ball = [dx * S + dz * Z, dz * S - dx * Z, o.y - b.y]; out.on = o.ph === 'hand'; }
  if (s.show) out.drama = roleOf(s, b); if (s.pause > 0 && s.goals) out.up = Math.sign(s.goals[b.team] - s.goals[1 - b.team]);
  if (C && age < 3.2 && !A && !q) { const by = s.birds[C.by]; out.cheer = C.by === b.id ? C.how : by?.team === b.team ? (C.how === 'steal' ? '' : 'mate') : C.on === b.id ? 'victim' : C.pts ? 'loser' : ''; out.n = C.n * 5 + b.id * 3; }
  return out;
}

/** Ways to get to the rim. u runs from takeoff (0) to the ball going down (1). hold: where the ball is, in the bird's own space. */
const DUNKS = {
  tomahawk(u, h) { const back = hump(u, 0, 0.95), d = ease(c01((u - 0.7) / 0.3)); return { pitch: -0.95 * back + 0.7 * d, hip: (s) => -0.7 * back + 0.25 * s, knee: () => 2.1 * back, wing: both(0.25, 1, mix(-1.1 * back, 0.9, d)), neck: (t) => [0, 0.2 * t, -0.35 * t * back], hold: [0, 3.6 - 0.4 * back, mix(-1.1 * back, 0.7, d)] }; },
  windmill(u, h) { const a = ease(c01((u - 0.05) / 0.85)) * TAU, y = cos(a), z = -sin(a); return { roll: -0.35 * h * hump(u, 0, 1), twist: 0.5 * h * sin(a), hip: (s) => (s === h ? -0.6 : 1.3) * hump(u, 0, 1.1), knee: (s) => (s === h ? 1.5 : 1.1) * hump(u, 0, 1.1), wing: lead(h, [0.45, y, z]), hold: [0.5 * -h, 2.15 + 1.55 * y, 1.6 * z + 0.2] }; },
  three60(u, h) { const k = ease(c01(u / 0.92)); return { yaw: -h * TAU * k, roll: 0.2 * h * hump(u, 0, 1), hip: (s) => 0.95 * s * hump(u, 0, 1.1), knee: () => 0.35, wing: lead(-h, [0.3, 1, 0.25], [1, 0.1, 0]), neck: (t) => [0, 0.15 * t, 0.1 * t], hold: [0.35 * h, 3.6, 0.45] }; },
  seven20(u, h) { const k = ease(c01(u / 0.94)); return { yaw: h * 2 * TAU * k, hip: (s) => 0.35 * s, knee: () => 1.2 * hump(u, 0, 1), wing: both(0.35, 1, 0.1), neck: (t) => [0, 0.3 * t, 0], hold: [0, 3.7, 0.35] }; },
  frontflip(u) { const k = ease(c01((u - 0.04) / 0.84)), t1 = hump(u, 0, 0.95); return { flip: TAU * k, hip: () => 1.9 * t1, knee: () => 2.2 * t1, wing: both(0.35, mix(1, 0.1, t1), 1), neck: (t) => [0, -0.4 * t * t1, 0.1 * t], hold: [0, mix(3.6, 2.1, t1), 0.95] }; },
  backflip(u) { const k = ease(c01((u - 0.04) / 0.84)), t1 = hump(u, 0, 0.95); return { flip: -TAU * k, hip: () => 1.2 * t1, knee: () => 1.4 * t1, wing: both(0.5, 1, 0.2), neck: (t) => [0, 0, -0.3 * t * t1], hold: [0, 3.55, 0.45] }; },
  cartwheel(u, h) { const k = ease(c01((u - 0.04) / 0.86)); return { wheel: h * TAU * k, hip: (s) => 0.9 * s * hump(u, 0, 1), knee: () => 0.15, wing: both(0.7, 1, 0.1), hold: [0, 3.55, 0.45] }; },
  underleg(u, h) { const a = c01(u / 0.62), k = ease(a), up = ease(c01((u - 0.62) / 0.3)), x = mix(-0.75 * h, 0.75 * h, k); return { pitch: 0.45 * hump(u, 0, 0.75), roll: 0.25 * h * hump(u, 0, 0.8), hip: (s) => (s === h ? 1.95 : -0.35) * hump(u, -0.1, 0.95), knee: (s) => (s === h ? 0.5 : 1.3) * hump(u, 0, 1), wing: (s) => (s === h ? point(s, 0.5 - 0.2 * up, mix(-0.8, 1, up), 0.5) : point(s, 0.6, mix(-0.9, 0.3, k), 0.5)), hold: [mix(x, 0.3 * h, up), mix(1.3 - 0.25 * sin(a * PI), 3.6, up), mix(0.55, 0.5, up)] }; },
  superman(u, h) { const f = hump(u, -0.15, 1.05); return { pitch: 1.05 * f, hip: (s) => -1.15 * f + 0.1 * s, knee: () => 0.12, wing: lead(-h, [0.05, 1.5, 0.9], [0.3, 0.1, -1]), neck: (t) => [0, 0.2 * t, 0.3 * t], head: [-0.75 * f, 0, 0], hold: [0.25 * h, 2.9 + 0.6 * u, 1.7 * f + 0.2] }; },
  cradle(u, h) { const a = sin(u * PI * 2) * hump(u, -0.1, 0.95), up = ease(c01((u - 0.7) / 0.3)); return { roll: 0.75 * h * a, twist: -0.7 * h * a, hip: (s) => 0.5 + 0.8 * s * a, knee: () => 1.5 * hump(u, 0, 1), wing: (s) => point(s, 0.5 - h * a * 0.6 * s, mix(0.15, 1, up), 0.9), hold: [-h * a * 1.1, mix(2.3, 3.6, up), 0.95] }; },
};
const EASY = ['tomahawk', 'windmill', 'cradle', 'three60', 'underleg'], WILD = ['frontflip', 'seven20', 'windmill', 'cartwheel', 'superman', 'backflip', 'tomahawk', 'underleg', 'three60', 'cradle'], LOBS = ['three60', 'superman', 'tomahawk', 'backflip', 'cartwheel', 'windmill'];
export const dunkOf = (a) => a.style ?? (a.oop ? pick(LOBS, a.n) : a.T < 0.4 && !a.big ? pick(EASY, a.n) : pick(WILD, a.n));

/** Shots. w: bending down before the jump, r: how far along to the top, both 0 to 1. */
function shooting(a, t) {
  const h = a.hand, w = a.at < 0 ? 1 : c01(1 - a.at / 0.12), r = c01(a.at / max(0.12, a.best)), k = ease(r), side = -h, dip = -0.55 * w; switch (a.aim) {
    case 'layup': return a.big && a.n % 3 === 0 ? { yaw: h * TAU * ease(c01(a.at / 0.5)), hip: (s) => (s === h ? 1.7 : -0.3) * k, knee: (s) => (s === h ? 1.8 : 0.2) * k, wing: lead(side, [0.15, 1, 0.45]) } : { roll: -0.4 * h * k, pitch: -0.2 * k, hip: (s) => (s === h ? 1.8 : -0.5) * k, knee: (s) => (s === h ? 1.9 : 0.15) * k, wing: lead(side, [0.15, 1, 0.45], [1, -0.1, -0.3]), neck: (q) => [0, 0.45 * q * k, 0.15 * q] };
    case 'scoop': return { up: dip, pitch: 0.45 * (1 - k) - 0.3 * k, roll: 0.45 * h * k, hip: (s) => (s === h ? 1.4 : -0.7), knee: (s) => (s === h ? 1.5 : 0.3), wing: lead(side, [0.35, mix(-0.9, 1, k), 0.9]), neck: (q) => [0, 0.3 * q * k, 0.3 * q] };
    case 'reverse': return { yaw: h * PI * hump(k, 0, 1.0001), roll: 0.5 * h * k, pitch: -0.55 * k, hip: (s) => 0.9 * s, knee: () => 1.1 * k, wing: lead(side, [0.5, 1, -0.5]), neck: (q) => [0, 0.1 * q, -0.5 * q * k], head: [-0.4 * k, 0, 0] };
    case 'euro': return { dx: 0.7 * h * sin(k * TAU), roll: -0.75 * h * sin(k * TAU), twist: 0.6 * h * sin(k * TAU), hip: (s) => 0.4 + 1.2 * s * h * sin(k * TAU), knee: () => 0.9, wing: lead(side, [0.5, 1, 0.4], [1, 0.6, 0]) };
    case 'floater': return { roll: 0.2 * h, pitch: -0.3 * k, hip: (s) => (s === h ? 1.5 : 0.1) * k, knee: (s) => (s === h ? 2.1 : 0.6) * k, wing: lead(side, [0.1, 1, 0.2], [1, 0.4, 0.2]), neck: (q) => [0, 0.5 * q * k, 0] };
    case 'hook': return { twist: 1.0 * h, roll: 0.5 * h * k, hip: (s) => (s === h ? 1.4 : -0.1) * k, knee: (s) => (s === h ? 1.7 : 0.1) * k, wing: lead(side, [mix(1, 0.2, k), mix(0.1, 1, k), 0], [0.8, 0.2, 0.7]), neck: (q) => [-0.25 * h * q, 0.25 * q, 0] };
    case 'fade': case 'postfade': return { up: dip, pitch: -0.8 * k, dz: -0.25 * k, hip: (s) => (s === h ? 1.75 : 0.2) * k + 0.6 * w, knee: (s) => (s === h ? 0.25 : 0.7) * k + 1.1 * w, wing: both(0.25, 1, 0.55), neck: (q) => [0, 0.25 * q * k, -0.4 * q * k], head: [0.35 * k, 0, 0] };
    case 'through': return { flip: 0, pitch: 0.75 * hump(k, -0.2, 1.1), roll: 0.35 * h * sin(k * TAU), hip: (s) => 1.3 * hump(k, -0.1, 1.2) + 0.3 * s, knee: () => 1.7 * hump(k, -0.1, 1.2), wing: both(0.2, mix(0.1, 1, k), 1) };
    case 'goto': return { yaw: -h * TAU * ease(c01(a.at / 0.42)), roll: 0.25 * h * k, hip: (s) => (s === h ? 1.3 : 0), knee: () => 0.9 * k, wing: both(0.25, 1, 0.3) };
    case 'free': { const wob = a.at < 0.3 ? sin(t * 5) : 0; return { up: -0.35 * (1 - k), roll: 0.08 * wob, hip: (s) => 0.55 * (1 - k) + 0.1 * s, knee: () => 1.0 * (1 - k), wing: both(0.25, 1, 0.5), neck: (q) => [0, 0.4 * q * k, 0] }; }
    default: return { up: dip, pitch: 0.3 * w - 0.22 * k, hip: (s) => 0.8 * w + 1.25 * s * h * k, knee: () => 1.5 * w + 0.55 * k, wing: both(0.25, 1, 0.45), neck: (q) => [0, (0.5 * k - 0.3 * w) * q, -0.1 * q * k] };
  }
}
/** The ball is on its way: the shooter stays up on the toes, wing hanging in the air, long after there is any need to. */
function follow(a, t) { const o = c01(a.shot / 0.5), h = a.hand, land = a.low && a.shot > 0.35; return { up: land ? 0.02 + 0.05 * abs(sin(t * 4)) : 0, pitch: -0.25, twist: 0.35 * h * o, hip: (s) => (s === h ? 0.95 : -0.1) * (land ? 0.7 : 1), knee: (s) => (s === h ? 1.7 : 0.05), wing: lead(-h, [0.1, 1, 0.75], [0.7, 0.9 - 1.2 * o, 0.1]), neck: (q) => [0, 0.55 * q, 0.1 * q], head: [-0.2, 0, 0], loose: a.low }; }

/** Moves with the ball. One takes a third of a second, so the swing is big and there is one of it. */
function dribble(a, t) {
  const u = c01(a.deke), h = a.hand, q = hump(u, -0.05, 1.05), w = sin(u * TAU) * 0.6 + q * 0.7; switch (a.move) {
    case 'cross': return { up: -0.45 * q, dx: 1.05 * h * w, roll: -1.0 * h * w, twist: 0.9 * h * w, hip: (s) => 0.7 + 0.65 * s * h * w, knee: () => 1.25, neck: (k) => [-0.75 * h * w * k, -0.25 * k, 0.2 * k], legs: 0.9 };
    case 'legs': return { up: -0.4 * q, roll: 0.35 * h * w, twist: -0.65 * h * w, hip: (s) => 1.5 * s * h * q, knee: () => 0.95, neck: (k) => [0.4 * h * w * k, -0.2 * k, 0.3 * k], legs: 1 };
    case 'behind': return { up: -0.35 * q, dx: -0.8 * h * w, pitch: 0.55 * q, roll: 0.75 * h * w, twist: 1.0 * h * w, hip: (s) => 0.5 + 0.5 * s * h, knee: () => 1.0, neck: (k) => [0.6 * h * w * k, 0, 0.35 * k], head: [0, 0.7 * h * w, 0], legs: 0.8 };
    case 'hesi': return { up: 0.6 * q, pitch: -0.75 * q, hip: (s) => (s === h ? 1.35 : 0) * q, knee: (s) => (s === h ? 1.7 : 0.1) * q, neck: (k) => [0, 0.6 * q * k, -0.25 * q * k], head: [-0.3 * q, 0, 0], legs: 1 };
    case 'inout': return { up: -0.35 * q, dx: 0.85 * h * sin(u * TAU), roll: -0.9 * h * sin(u * TAU), twist: 0.5 * h * sin(u * TAU), knee: () => 1.1, neck: (k) => [-0.8 * h * sin(u * TAU) * k, -0.1 * k, 0.2 * k], head: [0, -0.8 * h * sin(u * TAU), 0], legs: 0.6 };
    case 'spin': case 'half': return { up: -0.25 * q, roll: 0.55 * h * q, pitch: 0.3 * q, hip: (s) => (s === h ? 1.3 : 0.2) * q, knee: (s) => (s === h ? 1.6 : 0.5) * q, neck: (k) => [-0.5 * h * q * k, 0, 0.35 * k * q], legs: 0.9 };
    case 'back': case 'snatch': return { up: -0.3 * q, dz: -0.7 * q, pitch: -0.95 * q, hip: (s) => (s === h ? 1.55 : 0.4) * q, knee: (s) => (s === h ? 0.15 : 1.1) * q, neck: (k) => [0, 0.1 * k, -0.45 * q * k], legs: 1 };
    case 'rush': return { up: -0.25 * q, dz: 0.45 * q, pitch: 0.7 * q, neck: (k) => [0, -0.35 * q * k, 0.6 * q * k], legs: 0 };
    default: return { up: -0.3 * q, roll: 0.4 * h * w, twist: -0.4 * h * w, knee: () => 0.9, legs: 0.5 };
  }
}
/** After a basket, a block, a steal or a broken ankle. */
const SHOW = {
  flex: (t, a) => { const k = ease(c01(a * 3)), p = max(0, sin(t * 5)); return { up: -0.3 * k, pitch: -0.3, hip: (s) => 0.75 * s, knee: () => 0.75, wing: (s) => point(s, 1, 0.7 + 0.35 * p, 0.25), neck: (q) => [0, 0.2 * q, 0.25 * q * p], head: [-0.35 - 0.2 * p, 0, 0] }; },
  chest: (t) => { const p = sin(t * 9); return { up: -0.15 + 0.08 * abs(p), pitch: -0.45, hip: (s) => 0.35 + 0.3 * s, knee: () => 0.6, wing: (s) => (p * s > 0 ? point(s, 0.12, 0.05, 1) : point(s, 1, 0.45, 0.35)), neck: (q) => [0, 0.4 * q, -0.15 * q], head: [-0.7, 0, 0] }; },
  roar: (t, a) => { const k = ease(c01(a * 2.5)), sh = sin(t * 11) * 0.06; return { up: -0.35 * k, pitch: -0.55 * k, roll: sh, hip: (s) => 0.6 * s + 0.2, knee: () => 0.9, wing: both(0.9, 0.1, -1), neck: (q) => [sh * 3 * q, 0.55 * k * q, 0.35 * q], head: [-0.9 * k, 0, 0] }; },
  archer: (t, a) => { const c = (a % 1.5) / 1.5, d = ease(c01(c / 0.6)), go = c > 0.66 ? 1 : 0; return { up: -0.2, twist: 0.9, hip: (s) => 0.8 * s, knee: () => 0.45, wing: (s) => (s > 0 ? point(s, 1, 0.55, 0.2) : go ? point(s, 1, 0.5, -0.4) : point(s, mix(-0.9, 0.35, d), 0.5, 0.6)), neck: (q) => [0.3 * q, 0.1 * q, 0], head: [-0.2, 0.7, 0] }; },
  temple: (t) => ({ up: 0.04 * abs(sin(t * 4)), pitch: -0.2, roll: 0.12 * sin(t * 2.5), wing: (s) => (s > 0 ? point(s, 0.35 + 0.1 * sin(t * 9), 1, 0.35) : point(s, 0.9, -0.4, -0.3)), head: [0, 0.35 * sin(t * 2.5), 0.3], neck: (q) => [0.15 * q, 0.15 * q, 0] }),
  sleep: (t, a) => { const k = ease(c01(a * 2.2)); return { up: -0.1 * k, roll: 0.3 * k, wing: both(0.05, 0.6, 1), neck: (q) => [0.55 * q * k, -0.3 * q * k, 0.15 * q], head: [0.35 * k, 0, 1.0 * k], hip: (s) => 0.1 * s, knee: (s) => (s > 0 ? 0.6 : 0.05) }; },
  shimmy: (t) => DANCES.shimmy(t * 7, t), shrug: (t, a) => { const p = c01(1.5 * sin(a * 4)); return { up: -0.1, pitch: -0.15, wing: (s) => point(s, 1, 0.05 + 0.5 * p, 0.55), head: [-0.1, 0, 0.35 * sin(a * 2)], neck: (q) => [0, -0.35 * p * q, 0] }; },
  kiss: (t, a) => { const c = (a % 1.2) / 1.2, k = ease(c01(c * 2.2)); return { twist: 0.3 * sin(t * 2), wing: (s) => (s > 0 ? point(s, mix(0.05, 0.9, k), 0.75, 0.8) : point(s, 1, -0.2, -0.2)), neck: (q) => [0, 0, 0.4 * k * q], hip: (s) => (s > 0 ? 0 : -0.6), knee: (s) => (s > 0 ? 0 : 1.4) }; },
  wag: (t) => ({ up: 0.03, pitch: -0.2, roll: 0.1 * sin(t * 3), wing: (s) => (s > 0 ? point(s, 0.3 + 0.65 * sin(t * 6.5), 1, 0.6) : point(s, 1, -0.5, 0)), head: [0, 0.65 * sin(t * 6.5), 0], neck: (q) => [0, 0.35 * q, 0.1 * q], hip: (s) => 0.35 * s, knee: () => 0.1 }),
  glide: (t) => ({ pitch: 0.4, wing: both(1, 0.15 + 0.1 * sin(t * 4), 0), roll: 0.4 * sin(t * 2.6), neck: (q) => [0, 0, 0.35 * q], head: [-0.3, 0, 0] }),
};
const JOYS = { slam: ['chest', 'flex', 'roar', '*lasso', '*headbang', '*guitar', '*'], three: ['archer', 'temple', 'shimmy', 'sleep', 'kiss', '*floss', '*letters', '*'], near: ['shrug', '*strut', '*bow', 'glide', '*sprinkler', '*disco', 'kiss', '*'], block: ['wag', 'chest', 'flex'], steal: ['glide', 'wag'], broke: ['shrug', 'sleep', 'temple'], mate: ['*pogo', '*boxer', 'flex', '*chicken', '*lasso', '*hop', '*swim'] };
const danceOf = (name, own, t, a) => (name[0] === '*' ? (DANCES[name.slice(1) || own] ?? DANCES.hop)(t * 7, a) : SHOW[name](t, a));
const SAD = [
  (t) => ({ up: -0.35, pitch: 0.45, wing: both(0.35, -1, 0.35), neck: (q) => [0.1 * sin(t * 3) * q, -1.15 * q * q, 0.45 * q], head: [0.9, 0.35 * sin(t * 3), 0], hip: () => 0.45, knee: () => 0.95 }),
  (t) => ({ pitch: -0.3, wing: (s) => point(s, 0.35, 1, -0.05), neck: (q) => [0, -0.3 * q, -0.1 * q], head: [-0.55, 0.45 * sin(t * 4.5), 0], hip: (s) => 0.25 * s, knee: () => 0.35, up: -0.12 }),
  (t) => { const p = max(0, sin(t * 7)); return { up: 0.12 * p, pitch: 0.25, wing: (s) => point(s, 1, 0.5 - 1.3 * p, 0.3), hip: (s) => (s > 0 ? 1.1 * p : 0), knee: (s) => (s > 0 ? 1.6 * p : 0.05), neck: (q) => [0, -0.4 * p * q, 0.3 * q], head: [0.35, 0, 0] }; },
  (t) => ({ up: -0.75, pitch: 0.35, hip: () => 1.3, knee: () => 2.1, wing: both(0.4, -0.3, 1), neck: (q) => [0, -0.7 * q, 0.35 * q], head: [0.6, 0.3 * sin(t * 2.5), 0] }),
];

/** stand: the feet stay on the floor where they are, and only the knees follow the pose. */
/** Dribbling: the wing rides the ball up, pushes it down, and waits for it where it will come back. The knees give with every push. */
function handle(a, T, speed) {
  const [f, r, y] = a.ball, h = a.hand, k = 1 - c01((speed - 1.5) / 5), up = a.on ? y + 0.38 : max(1.66, min(y + 0.4, 2.1)), dip = a.on ? 1 : c01((1.4 - y) * 0.5), out = r * h - 0.34, fwd = f - 0.02, rise = up - 1.72 - fwd * 0.22;   /* the wing on the side of the ball is the other one in the model's own space */
  return { stand: k > 0.5, up: -0.2 * k - 0.08 * dip, pitch: 0.12 + 0.1 * dip * k + 0.28 * (a.bump || 0), roll: 0.07 * h * dip + 0.18 * h * (a.bump || 0), twist: -0.16 * h * dip + 0.45 * h * (a.bump || 0), hip: (s) => 0.45 - 0.4 * s * h, knee: () => 0.85 + 0.2 * dip, neck: (q) => [0, 0.05 * q, 0.16 * q * (0.35 + 0.65 * k)], head: [0, -0.12 * h * dip, 0], wing: (s) => (s === -h ? point(s, max(0.1, out), rise, fwd) : point(s, 0.9, -0.1 + 0.1 * sin(T * 3), 0.5)), arms: 1, reach: max(1, min(2.1, hypot(out, rise, fwd) / 0.84)), legs: k };
}
/** The pose for one moment, or null for ordinary running. own: the dance this bird wears. speed: how fast it is really going. */
export function flairOf(a, t, own = 'hop', speed = 0) {
  if (!a) return null; if (a.drama) return scene(a.drama, own, speed); const mv = c01((speed - 2) / 3), T = t;
  if (a.slam >= 0) { const J = DUNKS[dunkOf(a)](a.slam, a.hand); J.grip = c01((a.slam - (a.oop ? 0.62 : 0)) * 7) * (1 - ease(c01((a.slam - 0.84) / 0.16))); J.reach = 1.85; return J; }
  if (a.fall > 0) return { hip: (s) => 0.9 + 0.75 * sin(T * 11 + s * 1.4), knee: (s) => 1 + 0.7 * sin(T * 11 + s * 1.4 + 1), neck: (q) => [0.35 * sin(T * 8) * q, 0, 0.2 * q], head: [0, 0.5 * sin(T * 8), 0] };
  if (a.stun > 0.05) { const k = c01(a.stun * 2.5); return { roll: 0.42 * k * sin(T * 8), twist: 0.6 * k * sin(T * 6), up: -0.25 * k, dx: 0.25 * k * sin(T * 8), hip: (s) => 0.7 * s * sin(T * 8), knee: () => 0.8, wing: (s) => [T * 9 * s, s * -0.9, 0], neck: (q) => [0.6 * sin(T * 8 + 1) * q * k, -0.2 * q, 0], spin: true }; }
  if (a.aim) return { ...shooting(a, T), reach: 1.7 };
  if (a.deke >= 0 && a.have) return dribble(a, T);
  if (a.reach < 0.32) { const k = hump(a.reach, -0.03, 0.34), h = a.hand; return { up: -0.35 * k, dz: 0.4 * k, pitch: 0.75 * k, twist: -0.9 * h * (a.reach / 0.32 - 0.4) * 1.4, hip: (s) => 0.35 + 0.9 * s * k, knee: () => 0.9, neck: (q) => [0, -0.25 * k * q, 0.45 * k * q], legs: 0.8 * (1 - mv * 0.5), ...(a.ball && a.ball[0] > -0.3 && hypot(a.ball[0], a.ball[1]) < 3 ? { wing: (s) => (s === (a.ball[1] < 0 ? 1 : -1) ? point(s, abs(a.ball[1]) - 0.3, a.ball[2] - 1.7, a.ball[0]) : point(s, 1, 0.2, -0.3)), arms: min(1, k * 1.8), reach: 1.5 + 0.55 * k } : {}) }; }
  if (a.shot >= 0 && a.shot < 1.6) { const J = follow(a, T); if (J.loose) J.legs = 1 - mv; J.reach = 1.6; return J; }
  if (a.air && !a.have && (a.hands > 0 || a.tip)) return { pitch: -0.2, roll: 0.22 * ((a.n & 1) * 2 - 1), hip: (s) => 1.05 * s, knee: () => 0.9, wing: (s) => point(s, 0.45 + 0.35 * sin(T * 8 + s), 1, 0.3), neck: (q) => [0, 0.4 * q, 0], head: [-0.4, 0, 0], reach: 1.9 };
  if (a.tip) return { stand: true, up: -0.6, pitch: 0.2, hip: () => 1, knee: () => 1.8, wing: (s) => point(s, 0.7, -0.4 + 0.25 * sin(T * 6 + s * 2), -0.8), neck: (q) => [0, 0.35 * q, 0.1 * q], head: [-0.75, 0, 0] };
  if (a.rest) { const J = a.up < 0 ? SAD[a.n % 4](T) : danceOf(pick(['*', 'shimmy', '*disco', '*hustle', '*chicken', '*boxer', '*wave'], a.n), own, T, T); return calm(J, mv); }
  if (a.box && !a.air) { const p = sin(T * 6); return { stand: true, up: -0.55 + 0.05 * p, pitch: -0.12, dz: -0.2 - 0.08 * max(0, p), roll: 0.08 * p, hip: (s) => 0.55 + 0.95 * s * 0.6, knee: () => 1.45, wing: (s) => point(s, 1, 0.05, -0.55), neck: (q) => [0.12 * p * q, 0.25 * q, 0], head: [-0.55, 0, 0], reach: 1.5, legs: 1 - 0.6 * mv }; }   /* backside out, wings feeling for the rival behind */
  if (a.held && !a.air) { const p = sin(T * 8 + a.n); return { stand: true, up: -0.25 + 0.06 * p, pitch: 0.42, dz: 0.12 * p, twist: 0.35 * p, hip: (s) => 0.5 + 0.7 * s, knee: () => 0.95, wing: (s) => point(s, 0.55, s * p > 0 ? 1 : 0.35, 0.7), neck: (q) => [0.3 * p * q, 0.45 * q, 0], head: [-0.6, 0, 0], reach: 1.5, legs: 1 - 0.6 * mv }; }   /* pushing against that back, reaching over it */
  if (a.cheer && !a.have && !a.thrower && !a.free) {
    const sad = a.cheer === 'loser' || a.cheer === 'victim', far = sad ? 2 : a.cheer === 'mate' ? 1.8 : 3.1; if (a.age < far) { if (a.air && !a.low) return a.cheer === 'slam' ? { hip: (s) => 1.4 + 0.5 * sin(T * 9 + s), knee: () => 0.5, wing: both(0.35, 1, 0.3), pitch: -0.3, neck: (q) => [0, 0.2 * q, 0] } : null;
      const J = sad ? (a.cheer === 'victim' ? SAD[3] : SAD[a.n % 3])(T) : danceOf(pick(JOYS[a.cheer] ?? JOYS.near, a.n), own, T, a.age); return calm(J, mv); }
  }
  if (a.screen || a.planted) return { stand: true, up: -0.35, hip: (s) => 0.8 * s, knee: () => 0.7, wing: (s) => point(s, 0.9, 0.35, 0.6), pitch: -0.25, neck: (q) => [0, -0.3 * q, 0.1 * q], head: [0.25, 0.25 * sin(T * 3), 0], legs: a.planted ? 1 : 1 - mv };
  if (a.post) { const p = sin(T * 5); return { stand: true, up: -0.4 + 0.08 * p, pitch: 0.45, dz: -0.18 * max(0, p), roll: 0.14 * p, twist: 0.25 * p, hip: (s) => 0.6 + 0.45 * s, knee: () => 1.2, neck: (q) => [0.35 * a.hand * q, -0.15 * q, 0], head: [0, 1.1 * a.hand, 0], legs: 0.7 }; }
  if (a.guard) { const side = sin(T * (3.2 + min(speed, 8) * 0.35) + a.n); return { stand: true, up: -0.38 + 0.08 * abs(side), roll: 0.14 * side, hip: (s) => 0.55 + 0.75 * s * (0.6 + 0.4 * side), knee: () => 1.1, wing: a.hands > 0 ? (s) => point(s, 0.35 + 0.25 * sin(T * 6 + s), 1, 0.4) : (s) => point(s, 1, 0.25 + 0.5 * sin(T * 4.2 + s * 1.3), 0.45), neck: (q) => [0.22 * side * q, -0.35 * q, 0.35 * q], head: [-0.1, 0, 0], legs: 0.85 * (1 - c01((speed - 0.8) / 2)), reach: 1.6 }; }
  if (a.thrower) return a.have ? { up: -0.1, pitch: -0.25, hip: (s) => 0.4 * s, knee: () => 0.4, wing: both(0.3, 1, 0.1 + 0.4 * sin(T * 3)), neck: (q) => [0.35 * sin(T * 2.4) * q, 0.2 * q, 0], head: [0, 0.8 * sin(T * 2.4), 0], legs: 1 - mv } : null;
  if (a.free) return a.free === 2 ? { up: -0.15 - 0.12 * sin(T * 4), roll: 0.12 * sin(T * 2), hip: (s) => 0.25 + 0.1 * s, knee: () => 0.55, neck: (q) => [0, 0.15 * sin(T * 4) * q, 0], legs: 1 - mv } : { up: -0.4, pitch: 0.35, hip: () => 0.8, knee: () => 1.2, wing: both(0.5, -0.7, 0.4), neck: (q) => [0.15 * sin(T * 2 + a.n) * q, 0, 0.15 * q], legs: 1 - mv };
  if (a.have && a.ball && !a.post) return handle(a, T, speed);
  if (a.have) { if (a.picked) return { stand: true, up: -0.3, twist: 0.6 * sin(T * 4.5), hip: (s) => 0.8 * s, knee: () => 0.75, wing: both(0.3, 0.15, 1), neck: (q) => [0.45 * sin(T * 4.5) * q, 0.1 * q, 0], head: [0, 0.9 * sin(T * 4.5), 0] }; const r = sin(T * 3.4), h = a.hand, k = 1 - c01((speed - 1) / 5); return { stand: true, up: -0.28 * k, roll: 0.26 * r * k, dx: 0.2 * r * k, twist: 0.4 * r * k + 0.15 * h, pitch: 0.12, hip: (s) => 0.5 + 0.55 * s, knee: () => 0.95, neck: (q) => [-0.4 * r * k * q, 0.1 * sin(T * 6.8) * k * q, 0.12 * q], head: [0.1 * sin(T * 6.8) * k, 0, 0.2 * r * k], wing: (s) => point(s, 1, 0.3 + 0.35 * r, 0.35), arms: k, legs: k }; }
  if (a.wants) return { up: 0.12 * abs(sin(T * 7)) * (1 - mv), pitch: -0.1, wing: (s) => (s === a.hand ? point(s, 0.35 + 0.4 * sin(T * 8), 1, 0.2) : point(s, 1, 0.2, 0.4)), neck: (q) => [0, 0.4 * q, 0], reach: 1.7, legs: 0 };
  if (speed < 2.2) { const p = sin(T * 3 + a.n), k = 1 - c01((speed - 1.2)); return { stand: true, up: (-0.16 + 0.07 * abs(p)) * k, roll: 0.08 * p * k, hip: (s) => 0.25 + 0.35 * s, knee: () => 0.6, wing: (s) => point(s, a.mine ? 0.8 : 1, a.mine ? -0.1 : 0.15, 0.75 + 0.2 * p * s), neck: (q) => [0.2 * p * q * k, 0, 0.08 * q], legs: k, arms: k }; }
  return null;
}
/** The scenes a match stops for: stars, friends, sore losers and fighters. */
function scene(d, own, speed) {
  const T = d.t, u = d.u ?? 0, side = sin(T * 6 + d.n);
  if (d.part === 'star') { const r = c01((T - 0.3) * 4); return { up: -0.3 + 0.45 * r, pitch: 0.4 - 0.75 * r, hip: (s) => 0.5 * s, knee: () => 0.55, wing: (s) => (d.n % 2 ? point(s, 1, 0.9 * r, 0.25 + 0.5 * abs(sin(T * 9))) : point(s, 0.5 + 0.5 * r, mix(-0.6, 0.75, r), 0.6 - 0.5 * r)), neck: (q) => [0.18 * sin(T * 24) * q * r, 0.35 * r * q, mix(0.6, -0.2, r) * q], head: [-0.7 * r + 0.3 * abs(sin(T * 15)) * r, 0.25 * sin(T * 20) * r, 0], reach: 1.8 }; }
  if (d.part === 'party') return danceOf(pick(JOYS[d.how] ?? JOYS.three, d.n), own, T, T); if (d.part === 'mate') return speed > 4 ? { wing: (s) => point(s, 0.7, 1, 0.1), reach: 1.7, legs: 0 } : danceOf(pick(['*pogo', 'flex', '*lasso', '*hop', 'chest'], d.n), own, T, T);
  if (d.part === 'loser') return SAD[d.n % 4](T); if (d.part === 'crowd') return danceOf(pick(['*boxer', '*pogo', 'chest', '*headbang', '*lasso'], d.n), own, T, T); if (d.part === 'champ') return danceOf('flex', own, T, T); if (d.part === 'down') return { hip: (s) => 0.6 + 0.3 * sin(T * 6 + s), knee: () => 0.8, neck: (q) => [0.4 * sin(T * 3) * q, 0, 0.2 * q] };
  if (d.part === 'beef') { const k = c01(T * 1.6), p = max(0, sin(T * 5 + d.n * 2)); return { up: 0.1, pitch: 0.12 + 0.12 * p, hip: (s) => 0.25 * s, knee: () => 0.25, wing: (s) => point(s, 0.9, -0.2 + 0.5 * p, -0.5), neck: (q) => [0.05 * sin(T * 19) * q, 0.12 * q, (0.4 + 0.22 * p) * k * q], head: [0.15 + 0.2 * p, 0, 0.12 * sin(T * 7)] }; }
  if (d.part === 'leave') return { pitch: -0.15, twist: 0.7 * sin(T * 2.4), wing: (s) => (s > 0 ? point(s, 0.3, 0.5 + 0.4 * sin(T * 11), 1) : point(s, 1, 0.3, 0)), neck: (q) => [0.15 * sin(T * 14) * q, 0.1 * q, 0.1 * q], head: [0, 1.1 * sin(T * 2.4), 0], reach: 1.7, legs: 0 };
  const base = { up: -0.25 + 0.08 * abs(side), roll: 0.08 * side, pitch: 0.16, dx: 0.08 * side, hip: (s) => 0.3 + 0.38 * s, knee: () => 0.65, wing: (s) => point(s, 0.45, 0.55 + 0.12 * sin(T * 8 + s), 0.9), neck: (q) => [0.08 * side * q, 0, 0.02 * q], head: [0.1, 0, 0], reach: 1.5, legs: d.walk ? 0.5 : 1 };
  if (d.act === 'jab') { const k = hump(u, -0.12, 1); return { ...base, pitch: 0.16 + 0.35 * k, twist: -0.8 * k, dz: 0.35 * k, wing: (s) => (s > 0 ? point(s, 0.12, 0.45, 1) : point(s, 0.6, 0.3, 0.3)), neck: (q) => [0, -0.15 * k * q, 0.7 * k * q], reach: 1.5 + 0.7 * k }; }
  if (d.act === 'slam') { const w = c01(u / 0.42), k = ease(c01((u - 0.4) / 0.14)) * (1 - c01((u - 0.7) / 0.3)), b = w * (1 - ease(c01((u - 0.4) / 0.14))); return { ...base, up: 0.25 * b - 0.3 * k, pitch: -0.55 * b + 0.75 * k, twist: 1.3 * b - 1.3 * k, dz: 0.6 * k, hip: (s) => (s > 0 ? 1.2 * k : -0.3), knee: (s) => (s > 0 ? 0.2 : 0.6), wing: (s) => (s > 0 ? point(s, mix(0.7, 0.1, k), mix(1, 0.1, k), mix(-0.6, 1, k)) : point(s, 1, 0.2, -0.3)), neck: (q) => [0, 0.25 * b * q, (-0.45 * b + 0.85 * k) * q], head: [-0.3 * b + 0.3 * k, 0, 0], reach: 1.6 + 0.8 * k }; }
  if (d.act === 'block') return { ...base, up: -0.42, pitch: 0.35, wing: (s) => point(s, -0.12, 0.8, 0.8), neck: (q) => [0, -0.35 * q, 0.35 * q], head: [0.3, 0, 0], reach: 1.7 }; if (d.act === 'dodge') { const k = hump(u, -0.05, 1); return { ...base, pitch: -0.75 * k, roll: 0.35 * k, up: -0.35 * k, neck: (q) => [0.4 * k * q, 0, -0.75 * k * q] }; }
  if (d.act === 'stun' || d.act === 'hurt') { const k = 1 - u; return { ...base, pitch: -0.5 * k, roll: 0.3 * k * sin(T * 13), twist: 0.6 * k, wing: (s) => point(s, 1, 0.5 * k, -0.3), neck: (q) => [0.8 * k * sin(T * 12) * q, 0.15 * k * q, -0.55 * k * q], head: [-0.4 * k, 0.7 * k * sin(T * 12), 0] }; } return base;
}
/** While running, the legs run and only the rest of the bird puts on a show. */
function calm(J, mv) { const k = 1 - mv; return { ...J, up: (J.up ?? 0) * k, dx: (J.dx ?? 0) * k, dz: (J.dz ?? 0) * k, yaw: mv > 0.5 ? 0 : J.yaw, flip: mv > 0.5 ? 0 : J.flip, wheel: mv > 0.5 ? 0 : J.wheel, legs: k }; }

const LINE = ['up', 'dx', 'dz', 'roll', 'pitch', 'twist'], TURN = ['yaw', 'flip', 'wheel'], near0 = (x) => x - TAU * round(x / TAU);
/** Eases from one pose into the next, so that a dribble move can run into a layup without a jerk. One for each bird. */
export class Flair {
  constructor() { this.line = [0, 0, 0, 0, 0, 0]; this.turn = [0, 0, 0]; this.head = [0, 0, 0]; this.bend = new Float32Array(30); this.leg = { 1: [0, 0], '-1': [0, 0] }; this.arm = { 1: [0, 0, 0], '-1': [0, 0, 0] }; this.legs = this.arms = 0; this.reach = 1.5; this.stand = 0; this.hold = null; this.grip = 0; this.live = false;
    const L = this.line, T = this.turn; this.J = { neck: (t) => { const i = round(t * 9) * 3; return [this.bend[i], this.bend[i + 1], this.bend[i + 2]]; }, head: this.head, hip: (s) => this.leg[s][0], knee: (s) => this.leg[s][1], wing: (s) => this.arm[s] }; LINE.forEach((k, i) => Object.defineProperty(this.J, k, { get: () => L[i] })); TURN.forEach((k, i) => Object.defineProperty(this.J, k, { get: () => T[i] })); for (const k of ['legs', 'arms', 'reach', 'stand']) Object.defineProperty(this.J, k, { get: () => this[k] }); }
  /** want: what flairOf said. Returns the eased pose, or null once the bird is back to normal. */
  step(want, dt) {
    if (!want && !this.live) return null; const k = 1 - exp(-19 * dt), W = want ?? {}, L = this.line; LINE.forEach((n, i) => { L[i] += ((W[n] ?? 0) - L[i]) * k; }); TURN.forEach((n, i) => { if (W[n]) this.turn[i] = W[n]; else { const v = near0(this.turn[i]); this.turn[i] = abs(v) < 0.01 ? 0 : v * (1 - k); } });
    for (let i = 0; i < 3; i++) this.head[i] += ((W.head?.[i] ?? 0) - this.head[i]) * k; for (let i = 0; i < 10; i++) { const n = W.neck?.(i / 9); for (let j = 0; j < 3; j++) this.bend[i * 3 + j] += ((n?.[j] ?? 0) - this.bend[i * 3 + j]) * k; }
    this.stand += ((!want || W.stand ? 1 : 0) - this.stand) * k; const legs = W.hip || W.knee ? W.legs ?? 1 : 0, arms = W.wing ? W.arms ?? 1 : 0, first = this.legs < 0.02, fresh = this.arms < 0.02; this.legs += (legs - this.legs) * k; this.arms += (arms - this.arms) * k; if (W.reach || W.wing) this.reach += ((W.reach ?? 1.5) - this.reach) * k;
    for (const s of [1, -1]) { if (W.hip || W.knee) { const q = this.leg[s], a = W.hip?.(s) ?? 0.1, b = W.knee?.(s) ?? 0.2, m = first ? 1 : k; q[0] += (a - q[0]) * m; q[1] += (b - q[1]) * m; } if (W.wing) { const q = this.arm[s], a = W.wing(s), m = fresh ? 1 : k; if (abs(q[0]) > 5) { q[0] = near0(q[0]); if (q[0] < -1.7) q[0] += TAU; } for (let i = 0; i < 3; i++) q[i] += (i || !W.spin ? a[i] - q[i] : near0(a[i] - q[i])) * m; } }
    if (W.hold) { this.hold = W.hold; this.grip = W.grip ?? 1; } else this.grip = 0; this.live = !!want || this.legs > 0.01 || this.arms > 0.01 || L.some((v) => abs(v) > 0.005) || this.turn.some((v) => v !== 0); return this.live ? this.J : null;
  }
}
