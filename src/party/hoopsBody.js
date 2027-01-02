// Bodies on the basketball court: what happens when two birds meet, lean on each other, box out, run into a screen or stop a drive. No rendering.
// Everything comes down to weight, speed and stance. A big bird moves a small one, a low stance holds better than a high one, and nobody falls over for nothing.
//   b.box: { on: whom it holds off, t }   b.seal: { by, t }: held off by somebody right now   b.bodied, b.swam: how long until the next one counts
import { clamp, wrapAngle } from '../core/math.js';
import { athlete } from './sportBuild.js';
import { FLOOR, G as GB, RIM, carries, lose, note } from './hoops.js';
import { edge, shine } from './hoopsCoach.js';
import { calls } from './hoopsSliders.js';

const hyp = Math.hypot, { CX, CZ } = FLOOR, flat = (b, h) => hyp(h.x - b.x, h.z - b.z);
/** Where a kind of bird plays when it has no place of its own: the broad types of typeOf, and the builds of hoopsBuilds by the first place they can play. */
const PLACE_OF = {
  Speedster: 'PG', 'Ball wizard': 'PG', 'Floor general': 'PG', Sharpshooter: 'SG', 'Shot creator': 'SG', 'Deep threat': 'SG', 'Two-way guard': 'PG', Lockdown: 'SF', 'Shutdown specialist': 'SG', 'High flyer': 'PF', 'Three and defence': 'SF', 'Point forward': 'SF', 'Scoring forward': 'PF', Slasher: 'SF', Bruiser: 'PF', 'Stretch four': 'PF', 'Rim runner': 'C', 'Rim protector': 'C', 'Post scorer': 'C', 'Glass cleaner': 'PF', 'Stretch five': 'C', 'Point center': 'C', 'Three-point specialist': 'SG', 'Do-it-all': 'SF', 'All-rounder': 'SF',
}, SPOTS = ['PG', 'SG', 'SF', 'PF', 'C'];
/** How heavy a bird is for the width it carries: pounds against the plain bird's two and three-quarter per inch. */
const frameOf = (inches, pounds) => clamp(pounds / (inches * 2.75), 0.85, 1.25);
/** A stable bird to work a build out from: b.key is a clock on the court, so never use it for the seed. */
const seedOf = (b) => b?.card?.id ?? b?.bird ?? b?.who ?? b?.id;
/** How big a bird really is, in inches: height, wingspan, frame, and reach = wingspan over 78. A listed size wins over the place it plays; a human in quick play brings its court card. */
export function hoopsBuild(b = {}) {
  const card = b?.card && typeof b.card === 'object' ? b.card : {}, court = b?.court && typeof b.court === 'object' ? b.court : {}, own = card.pos !== undefined || card.big !== undefined ? card : court;
  const pos = Number.isInteger(b?.pos) ? b.pos : Number.isInteger(own.pos) ? own.pos : -1;
  const role = pos >= 0 && pos < 5 ? SPOTS[pos] : PLACE_OF[b?.type] ?? PLACE_OF[own.type] ?? PLACE_OF[card.type] ?? 'SF';
  const big = (Array.isArray(b?.big) && b.big.length === 2 ? b.big : Array.isArray(own.big) && own.big.length === 2 ? own.big : null);
  const inches = big && Number.isFinite(+big[0]) && +big[0] >= 60 && +big[0] <= 96 ? +big[0] : null;
  const pounds = big && Number.isFinite(+big[1]) && +big[1] >= 90 && +big[1] <= 420 ? +big[1] : null;
  return { ...athlete({ bird: seedOf(b) }, role, inches, null, inches && pounds ? frameOf(inches, pounds) : null, !!big), exact: true };
}
/** The place on the floor a bird plays, in the two letters the sport uses: PG, SG, SF, PF or C. A bird carries it as b.position, and it walks with the bird to the bench. */
export const placeOf = (b = {}) => hoopsBuild(b).role;
/** Size belongs to the player, not the controller. Keep the original reach across bench returns. */
export function shapeBird(b) {
  const A = b.build = hoopsBuild(b); b.position = A.role; if (!b.S) return A;
  // Uncarded pickup archetypes are inferred from their stats, including reach. Don't count that reach twice.
  const base = b.S.baseReach ?? b.S.reach ?? 1, inferred = !b.card && !b.court && !b.big && b.pos == null && b.who != null;
  A.inferred = inferred;
  const next = { ...b.S, reach: inferred ? base : clamp(base * clamp(A.reach, 0.9, 1.16), 0.8, 1.5) };
  Object.defineProperty(next, 'baseReach', { value: base, enumerable: false }); b.S = next; return A;
}
/** How much there is of a bird: 1 is plain, a strong centre comes close to 2. Strength counts most, balance second, a heavy frame a little, and tired legs give way. */
export const mass = (s, b) => b.S.dash ** 1.6 * b.S.steady ** 0.7 * edge(s, b, 'push') ** 0.5 * (b.build?.inferred ? 1 : 0.8 + 0.2 * clamp(b.build?.frame ?? 1, 0.85, 1.25)) * (0.88 + 0.12 * clamp((b.energy ?? 1) / 0.5, 0, 1));
/** How firmly it stands. A wall set for a screen hardly moves at all, somebody in the air is easy to move. */
const stance = (b) => (b.screen || b.planted > 0.1 ? 5 : !b.grounded ? 0.6 : b.box ? 1.5 : b.post ? 1.3 : b.deke > 0 ? 0.8 : b.guarding ? 1.25 : 1);
export const weight = (s, b) => mass(s, b) * stance(b) * (b.guarding || b.planted > 0 ? edge(s, b, 'brace') ** 0.7 : 1);

/** Two bodies in the same place. PartySim asks here instead of pushing both of them equally far: the heavier one keeps its ground, both go on at the speed they share, and whoever slides along the other loses a little. n: from a to b. */
export function press(s, a, b, nx, nz, over) {
  const ma = weight(s, a), mb = weight(s, b), k = mb / (ma + mb); a.x -= nx * over * k; a.z -= nz * over * k; b.x += nx * over * (1 - k); b.z += nz * over * (1 - k);
  const va = a.vx * nx + a.vz * nz, vb = b.vx * nx + b.vz * nz; if (va > vb) { const v = va * (1 - k) + vb * k; a.vx += nx * (v - va); a.vz += nz * (v - va); b.vx += nx * (v - vb); b.vz += nz * (v - vb); }
  if (a.team === b.team) return; const tx = -nz, tz = nx, d = (a.vx - b.vx) * tx + (a.vz - b.vz) * tz, rub = 0.035 * d; a.vx -= tx * rub * k * 2; a.vz -= tz * rub * k * 2; b.vx += tx * rub * (1 - k) * 2; b.vz += tz * rub * (1 - k) * 2;
}
/** Two birds running into each other. meet: how fast they closed in. The lighter one gives way, a hard one from the blind side makes it stumble, and only a real wreck puts somebody on the floor. */
export function crash(s, K, a, b, meet) {
  const o = s.ball, live = o.by === a.id || o.by === b.id || o.mode === 'loose', mates = a.team === b.team; if (meet < (mates ? 9 : live ? 4 : 6.5) || (a.knock > 0 && b.knock > 0)) return; s.hits = (s.hits ?? 0) + 1; const ma = weight(s, a), mb = weight(s, b), dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz) || 1;
  if (meet > 5) s.mark('thud', (a.x + b.x) / 2, 1.8, (a.z + b.z) / 2, { sound: 'body', q: clamp(meet / 15, 0.25, 1) });
  for (const [p, q, mp, mq, k] of [[a, b, ma, mb, 1], [b, a, mb, ma, -1]]) {
    if (p.knock > 0) continue; p.knock = 0.5; const f = (meet * 2 * mq) / (mp + mq) * (mates ? 0.5 : 1), blind = Math.cos(wrapAngle(Math.atan2(dx * k, dz * k) - p.psi)) < 0.15; if (meet > 5) s.tell(p, 'bump', { force: clamp(f / 17, 0.15, 0.9) });
    if (f > 5) { p.snag = Math.max(p.snag ?? 0, clamp((f - 4) * 0.025, 0.06, 0.3)); if (f > 8) p.burst = 0; } if (p.aim && p.aim.kind !== 'free' && !p.grounded && !mates) p.aim.wide = (p.aim.wide ?? 1) * (1 - 0.3 * clamp(f / 9, 0.3, 1.2));
    if (mates || p.screen || p.planted > 0) continue; const hard = f * (blind ? 1.2 : 1) * (p.grounded ? 1 : 1.15) / p.S.steady ** 0.5;
    if (hard > 20 && s.rng.chance((hard - 19) * 0.07)) { p.stun = Math.max(p.stun, 1); p.fall = 1; s.floors = (s.floors ?? 0) + 1; note(p, 'Knocked down', '#ff9a8a'); s.mark('pow', p.x, p.y + 1.4, p.z, { color: q.color }); if (carries(s, p) && s.rng.chance(0.6 * calls(s, 'fBody'))) return K.foul(s, q, p, 'reach'); }
    else if (hard > 15 && s.rng.chance((hard - 14) * 0.08)) { p.stun = Math.max(p.stun, 0.3); note(p, 'Stumbles', '#ff9a8a'); }
  }
}
/** A drive runs into somebody. Squarely in the way stops it, wears the driver down, and now and then costs the dribble or the ball: strength, handling and the defender's hands decide. A shoulder past the chest carries on with the defender on the hip. */
export function bodyUp(s, K, d, h, meet) {
  if (h.bodied > 0 || h.aim || h.slam || h.post || d.stun > 0 || !h.grounded || meet < 2.6) return false; const w = h.inp ?? {}, m = hyp(w.wx ?? 0, w.wz ?? 0); if (m < 0.3) return false;
  const dx = d.x - h.x, dz = d.z - h.z, q = hyp(dx, dz) || 1, sq = (dx * w.wx + dz * w.wz) / (q * m); if (sq < 0.25) return false; h.bodied = 0.7; const mh = weight(s, h) * (h.burst > 0 ? 1.2 : 1), md = weight(s, d) * (d.deke > 0 ? 1.5 : 1), k = md / (md + mh), into = clamp(meet / 8, 0.3, 1.5);
  if (sq > 0.72) {
    s.bodies = (s.bodies ?? 0) + 1; s.mark('thud', (d.x + h.x) / 2, 1.8, (d.z + h.z) / 2, { sound: 'body', q: clamp(meet / 15, 0.2, 1) }); h.snag = Math.max(h.snag ?? 0, 0.12 + 0.34 * k * into); h.burst = 0; h.wind = Math.max(0, h.wind - 0.14 * k * into); s.tell(h, 'bump', { force: 0.45 }); s.tell(d, 'bump', { force: 0.35 }); note(d, 'Body up', '#7ff5c0'); shine(s, d, ['brace', 'cut']); if (h.safe > 0) return true;
    const slip = into * (k * 2) ** 1.5 * (h.wind < 0.2 ? 1.6 : 1) / edge(s, h, 'hold');
    if (s.rng.chance(0.03 * slip * edge(s, d, 'steal') ** 0.5)) { note(h, 'Fumbled!', '#ff9a8a'); h.tov++; h.grab = 0.35; lose(s, h, dx * 1.2 + s.rng.range(-3, 3), 3.5, dz * 1.2 + s.rng.range(-3, 3)); h.grab = 0.45; return true; }
    if (!h.trip && !h.picked && s.rng.chance(0.045 * slip)) { h.picked = true; note(h, 'Picked it up', '#ff9a8a'); }
  } else if (k < 0.56) { d.snag = Math.max(d.snag ?? 0, 0.3 * (1 - k)); h.burst = Math.max(h.burst, 0.2); s.rides = (s.rides ?? 0) + 1; if (k < 0.44) { note(h, 'Through the shoulder', '#7ff5c0'); shine(s, h, ['push']); } }
  return true;
}

// ---------- screens
/** Somebody ran into a screen. How long it holds depends on how flat they hit it, how big the wall is and how fast they came. Low shoulders in the middle of a quick step slip most of it. Whoever never saw it coming feels it in the ribs. */
export function wall(s, p, q, meet) {
  if ((q.past?.[0] === p.id && s.time < q.past[1]) || q.speed + meet < 2) return; const nx = p.x - q.x, nz = p.z - q.z, d = hyp(nx, nz) || 1, v = hyp(q.vx, q.vz) || 1, dead = clamp((q.vx * nx + q.vz * nz) / (v * d), 0, 1), flush = p.screen.psi === undefined ? 1 : 0.6 + 0.65 * Math.abs(nx * Math.sin(p.psi) + nz * Math.cos(p.psi)) / d;
  const big = clamp((mass(s, p) / mass(s, q)) ** 0.7 * edge(s, p, 'screen'), 0.6, 2), into = clamp(Math.max(meet, v * dead) / 8, 0.25, 1.6), low = q.deke > 0 || q.hug > 0, sev = flush * big * (0.45 + 0.55 * into) * (low ? 0.4 : 1) / (q.S.steady ** 0.5 * edge(s, q, 'slip')); if (sev > 0.8) shine(s, p, ['screen']); else if (sev * edge(s, q, 'slip') > 0.8) shine(s, q, ['slip']); q.past = [p.id, s.time + 1.5];
  q.snag = Math.max(q.snag ?? 0, clamp(0.62 * sev, 0.1, 1)); q.vx *= 0.35; q.vz *= 0.35; s.picked = (s.picked ?? 0) + 1; s.tell(p, 'bump', { force: clamp(0.25 * into * 2, 0.2, 0.7) }); s.tell(q, 'bump', { force: clamp(0.35 * sev, 0.2, 1) }); s.mark('thud', q.x, 1.8, q.z, { sound: 'body', q: clamp(0.3 + 0.35 * sev, 0.3, 1) });
  if (low) note(q, 'Slips by', '#ffe9a8'); else if (sev > 1.35 && meet > 6 && s.rng.chance(0.5)) { q.stun = Math.max(q.stun, 0.45); note(q, 'Flattened!', '#ff9a8a'); note(p, 'What a screen!', '#7ff5c0'); s.mark('pow', q.x, 1.6, q.z, { color: p.color }); } else note(q, 'Screened', '#ff9a8a');
}
/** Bends the way of a bird round a screen in front of it. over: the side of the ball, otherwise the shorter way. */
export function round(s, b, w, H, over = true) {
  const m = hyp(w.wx, w.wz); if (m < 0.2) return w; for (const p of s.birds) {
    if (!p.screen || p.team === b.team) continue; const dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz) || 1; if (d > 3.4) continue; const on = (dx * w.wx + dz * w.wz) / (d * m); if (on < 0.35) continue; const across = (dx * w.wz - dz * w.wx) / (d * m), ball = H ? dx * (H.z - b.z) - dz * (H.x - b.x) : 0, side = H && Math.abs(ball) > 0.6 ? (over ? Math.sign(ball) : -Math.sign(ball)) : Math.sign(across) || 1;
    const k = clamp((3.4 - d) / 1.4, 0, 1) * 1.1, x = w.wx / m - (dz / d) * side * k, z = w.wz / m + (dx / d) * side * k, n = hyp(x, z) || 1; return { ...w, wx: (x / n) * m, wz: (z / n) * m };
  } return w;
}

// ---------- the boards
/** Where a loose ball comes down to where wings can reach it, and in how many seconds. */
export function landing(o, reach = 3.4) { const T = o.y > reach ? clamp((o.vy + Math.sqrt(Math.max(0, o.vy * o.vy + 2 * GB * (o.y - reach)))) / GB, 0, 1.6) : 0; return { T, x: clamp(o.x + o.vx * T, -CX + 0.8, CX - 0.8), z: clamp(o.z + o.vz * T, -CZ + 0.8, CZ - 0.8) }; }
export const boards = (s) => s.ball.mode === 'shot' ? s.ball.how !== 'free' : s.ball.mode === 'loose' && !!s.ball.missed;
/** Where to expect the rebound. While the shot is up nobody knows, so it is the hoop, a step towards the far side of where it came from: that is where most of them go. */
export function expect(s) { const o = s.ball, h = hoopFor(o); if (o.mode === 'loose') return landing(o); const b = s.birds[o.last], d = b ? flat(b, h) : 6; return { T: 1, x: h.x - h.dx * (1.6 + d * 0.22), z: h.z - (b ? Math.sign(b.z - h.z) * Math.min(3, Math.abs(b.z - h.z) * 0.25) : 0) }; }
const hoopFor = (o) => (o.hoop ? { x: -FLOOR.HX, z: 0, dx: -1 } : { x: FLOOR.HX, z: 0, dx: 1 });
/** Boxing out, once per bird and step. Holding guard with the ball in the air puts your back into the nearest rival, between them and the hoop. Returns true while it lasts. */
export function boxing(s, K, b, inp) {
  if (!boards(s) || !inp.guard || !b.grounded || b.stun > 0 || b.snag > 0.25) { b.box = null; return false; } const P = expect(s); if (hyp(P.x - b.x, P.z - b.z) < 1.2 && s.ball.mode === 'loose' && s.ball.y < 4.6 && s.ball.vy < 0) { b.box = null; return false; }
  let f = b.box ? s.birds[b.box.on] : null; if (!f || f.out || f.stun > 0 || hyp(f.x - b.x, f.z - b.z) > 3.6) f = K.foes(s, b).filter((q) => !q.out && q.stun <= 0 && hyp(q.x - b.x, q.z - b.z) < 3.4).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0]; if (!f) { b.box = null; return false; }
  if (b.box?.on !== f.id) b.box = { on: f.id, t: 0 }; b.box.t += 1 / 60; const dx = P.x - f.x, dz = P.z - f.z, d = hyp(dx, dz) || 1, touching = hyp(f.x - b.x, f.z - b.z) < 2.15, front = ((b.x - f.x) * dx + (b.z - f.z) * dz) / (d * (hyp(b.x - f.x, b.z - f.z) || 1));
  if (touching && front > 0.35 && !(f.unboxed > s.time)) { if (!f.seal || f.seal.t < s.time) { f.seal = { by: b.id, t: 0 }; if (b.box.t > 0.02 && !b.box.said) { b.box.said = true; s.boxes = (s.boxes ?? 0) + 1; shine(s, b, ['seal']); note(b, 'Boxes out', '#7ff5c0'); s.tell(b, 'bump', { force: 0.3 }); s.tell(f, 'bump', { force: 0.3 }); } } f.seal.by = b.id; f.seal.t = s.time + 0.12; }
  return true;
}
/** Keeps whoever boxes out between their rival and the ball: a gentle pull to the right place, which the stick can always overrule. */
export function holdOff(s, dt) {
  if (!boards(s)) { for (const b of s.birds) b.box = null; return; } const P = expect(s); for (const b of s.birds) { if (!b.box) continue; const f = s.birds[b.box.on], dx = P.x - f.x, dz = P.z - f.z, d = hyp(dx, dz) || 1, x = f.x + (dx / d) * 1.75, z = f.z + (dz / d) * 1.75, w = b.inp ?? {}, tx = clamp((x - b.x) * 5, -7, 7), tz = clamp((z - b.z) * 5, -7, 7), away = (w.wx ?? 0) * tx + (w.wz ?? 0) * tz < -2; if (!away) { const k = 5 * dt; b.vx += (tx - b.vx) * k; b.vz += (tz - b.vz) * k; } }
}
export const sealed = (s, b) => !!b.seal && b.seal.t >= s.time;
/** Getting round somebody who boxes you out: a quick swim to one side. Quick feet against a strong back, and trying again and again only tires. */
export function swim(s, b, side) {
  if (!sealed(s, b) || b.swam > 0 || !b.grounded) return false; const p = s.birds[b.seal.by], dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz) || 1, k = clamp(0.32 * (b.S.turn * b.S.accel ** 0.5) / (mass(s, p) ** 0.5 * edge(s, p, 'board') ** 0.5 * edge(s, p, 'seal')), 0.12, 0.75); b.swam = 0.7; b.wind = Math.max(0, b.wind - 0.08); s.tell(b, 'squeak');
  if (!s.rng.chance(k)) { note(b, 'Held off', '#ff9a8a'); shine(s, p, ['seal']); return true; } b.seal = null; b.unboxed = s.time + 0.9; b.vx = (dx / d) * 4 - (dz / d) * side * 7; b.vz = (dz / d) * 4 + (dx / d) * side * 7; p.snag = Math.max(p.snag ?? 0, 0.3); s.swims = (s.swims ?? 0) + 1; note(b, 'Around the box!', '#7ff5c0'); return true;
}
/** Who comes down with it. L: [bird, how far from the ball, jumped in time] of everybody who can reach it. Place counts first, then height, timing and strength. Being held off costs most of it. Too close to call, and wings only tip it back up. */
export function battle(s, K, L) {
  const o = s.ball, worth = ([b, d, well]) => 1.5 - d * 0.75 + (well ? 0.5 : 0) + (b.grounded ? 0 : 0.12) + (b.S.reach - 1) * 0.9 + (b.S.jump - 1) * 0.6 + (edge(s, b, 'board') - 1) * 1.3 + (mass(s, b) - 1.2) * 0.25 - (sealed(s, b) ? 1 : 0) + s.rng.next() * 0.4, R = L.map((q) => [worth(q), q[0]]).sort((p, q) => q[0] - p[0] || p[1].id - q[1].id), top = R[0], next = R.find((q) => q[1].team !== top[1].team);
  if (next) s.fights = (s.fights ?? 0) + 1; if (next && top[0] - next[0] < 0.16 && (o.taps ?? 0) < 2 && o.y > 2.6) { const b = top[1], a = s.rng.range(0, 6.283); o.taps = (o.taps ?? 0) + 1; o.last = b.id; o.off = true; o.vx = o.vx * 0.3 + Math.sin(a) * 3; o.vz = o.vz * 0.3 + Math.cos(a) * 3; o.vy = s.rng.range(4.5, 7.5); o.t = 0; for (const q of [b, next[1]]) q.grab = 0.28 / edge(s, q, 'again'); note(b, 'Tips it', '#ffe9a8'); s.mark('thud', o.x, o.y, o.z, { sound: 'thud', q: 0.5 }); return null; }
  return top[1];
}
/** Climbing over a back to get it. */
export function overBack(s, K, b) { if (!sealed(s, b) || b.grounded || !s.rng.chance(0.3 * calls(s, 'fBody'))) return false; const p = s.birds[b.seal.by]; if (hyp(p.x - b.x, p.z - b.z) > 2.1) return false; K.foul(s, b, p, 'back'); return true; }

// ---------- a ball off the rim
/** A miss bounces off the ring the way it came in: a flat shot jumps far, a high one stays near, and one from deep keeps going to the far side. x, z: where it met the ring, from its middle. */
export function carom(s, o, x, z, h, from) {
  const d = hyp(x, z), a = d > 0.05 ? Math.atan2(x, z) : s.rng.range(0, 6.283), v = hyp(o.vx, o.vz), fall = Math.min(14, Math.abs(o.vy)), out = (0.22 * fall + s.rng.range(0.4, 1.9)) * clamp(0.75 + from * 0.016, 0.8, 1), on = s.rng.range(0.06, 0.26);
  let vx = Math.sin(a) * out + o.vx * on, vz = Math.cos(a) * out + o.vz * on; const in1 = vx * h.dx + vz * h.dz; if (in1 > 0) { vx -= h.dx * in1 * 1.5; vz -= h.dz * in1 * 1.5; } vx -= h.dx * 0.9; vz -= h.dz * 0.9;   // the glass sends it back
  if (o.brick && hyp(vx, vz) < 3) { const k = 3 / (hyp(vx, vz) || 1); vx *= k; vz *= k; } o.y = RIM; o.vx = vx; o.vz = vz; o.vy = s.rng.range(0.32, 0.6) * fall + clamp(v * 0.08, 0, 1.2); o.vy = clamp(o.vy, 2.6, 7.4);
}
