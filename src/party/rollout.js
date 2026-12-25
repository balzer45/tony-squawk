// Flock 'n' Roll: roll a giant hamster ball down a floating road. The road is a chain of straight plates with a round pad at each bend. Fifty levels (rollLevels.js), or a road nobody has seen before.
import { clamp, lerp, wrapAngle } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { WORLDS, jobWord, levelOf } from './rollLevels.js';

const hyp = Math.hypot, TAU = Math.PI * 2;
export const BALL = 1.9, ROW = 3, SHRIMP = 40, HOLD = 0.9, BACK = 3.2;   // ROW: metres of a falling tile. SHRIMP: points for one. HOLD and BACK: a tile falls this long after it was touched, and is back this long after that.
/** width, length, slope, and how it is fenced. */
const KIND = {
  wide: { w: 9 }, posts: { w: 11 }, beam: { w: 4.4, L: 15 }, slope: { w: 7, m: [0.14, 0.24] }, gap: { w: 7, jump: 4.2, down: 1.3 }, drop: { w: 8, jump: 6, down: 3.6, pad: 8 }, pipe: { w: 9.5, m: [0.06, 0.12], fence: true }, waves: { w: 9, L: 26 }, boost: { w: 7, L: 24 }, ice: { w: 9, L: 22 },
  hammer: { w: 8, L: 24 }, spin: { w: 13, L: 22 }, sway: { w: 7.5, L: 18 }, crumble: { w: 7, L: 18 }, wind: { w: 8, L: 22 },
};
/** Seeded road. Headings stay within 75 degrees of straight ahead, so it can never cross itself. L: a level, or nothing for a road by chance. */
export function buildCourse(rng, L = null) {
  const segs = [], pads = [], posts = [], shrimp = [], N = L?.many ?? 11, wide = L?.wide ?? 1, bend = L?.bend ?? 1; let x = 0, z = 0, y = 0, h = 0, s0 = 0; pads.push({ x: 0, z: 0, y: 0, r: 8 });
  for (let i = 0; i < N; i++) {
    const ends = i === 0 || i === N - 1, kind = ends ? 'wide' : L ? (i === 2 || rng.chance(L.fresh) ? L.kinds[0] : rng.pick(L.kinds)) : rng.pick(['wide', 'posts', 'beam', 'slope', 'gap', 'slope', 'pipe', 'waves', 'boost']), K = KIND[kind];
    const len = K.L ? K.L * rng.range(0.94, 1.06) : rng.range(17, 24), w = K.w * (kind === 'spin' ? 1 : wide), m = K.m ? -rng.range(...K.m) : -0.05;
    if (i) h = clamp(h + rng.range(0.25, 0.85) * bend * (rng.chance(0.5) ? 1 : -1), -1.3, 1.3);
    const fence = !!K.fence || (L ? (ends || !['beam', 'sway', 'crumble', 'gap', 'drop'].includes(kind)) && (ends || rng.chance(L.rails)) : kind === 'wide' || kind === 'slope');
    const g = { i, kind, x, z, y, h, L: len, w, m, s0, sx: Math.sin(h), cz: Math.cos(h), rail: fence, jump: K.jump ?? 0, ph: rng.range(0, TAU), way: rng.chance(0.5) ? 1 : -1, hard: L?.hard ?? 0.4 }; segs.push(g);
    const at = (u, v, more) => ({ x: x + g.sx * u + g.cz * v, z: z + g.cz * u - g.sx * v, y: y + m * u, seg: i, u, v, ...more });
    if (kind === 'posts') for (let k = 0; k < 3; k++) posts.push(at(len * (0.3 + 0.22 * k), [-2.6, 2.4, -0.6][k] * (i % 2 ? 1 : -1), { r: 0.9 }));
    if (kind === 'hammer') for (let k = 0; k < 2; k++) posts.push(at(len * (0.36 + 0.32 * k), 0, { r: 1.25, swing: w * 0.5 + 1.4, w: lerp(1.15, 1.7, g.hard), ph: g.ph + k * 2.4 }));
    if (!ends || L) lay(rng, g, shrimp, L); else if (i) lay(rng, g, shrimp, L);
    x += g.sx * len; z += g.cz * len; y += m * len; s0 += len; if (K.jump) { x += g.sx * K.jump; z += g.cz * K.jump; y -= K.down; s0 += K.jump; }
    pads.push({ x, z, y, r: i === N - 1 ? 9 : K.pad ?? (K.jump ? 5.5 : 5.2) });
  }
  const crumbs = segs.filter((g) => g.kind === 'crumble').map((g) => ({ seg: g.i, n: Math.max(1, Math.round(g.L / ROW)) }));
  return { segs, pads, posts, shrimp, crumbs, length: s0, low: Math.min(...pads.map((p) => p.y)) };
}
/** Shrimps on one plate: a row, a zigzag, or a golden one where it is risky. */
function lay(rng, g, out, L) {
  const add = (u, v, gold = false) => out.push({ seg: g.i, u, v, gold }), half = g.w / 2; if (g.kind === 'spin') { for (const a of [-1, 1]) add(g.L / 2 + a * 2.4, a * g.way * 4.8); add(g.L * 0.9, 0); return; }
  const k = rng.int(0, 3); if (g.kind === 'beam' || k === 0) for (let j = 0; j < 3; j++) add(g.L * (0.28 + 0.2 * j), 0); else if (k === 1) for (let j = 0; j < 4; j++) add(g.L * (0.24 + 0.17 * j), (j % 2 ? 1 : -1) * half * 0.42 * g.way); else if (k === 2) for (let j = 0; j < 3; j++) add(g.L * (0.35 + 0.1 * j), g.way * half * 0.5);
  else { add(g.L * 0.4, 0); add(g.L * 0.62, g.way * (half - 1.25), true); } if (L && g.kind !== 'gap' && g.kind !== 'drop' && rng.chance(0.25)) add(g.L * 0.8, -g.way * (half - 1.4), true);
}
/** Where a point is along plate g: u forward, v to the side. */
const local = (g, x, z) => { const dx = x - g.x, dz = z - g.z; return { u: dx * g.sx + dz * g.cz, v: dx * g.cz - dz * g.sx }; };
/** 0 at both ends of a plate, 1 in the middle, so everything meets the pads level. */
const swell = (g, u) => clamp(Math.min(u, g.L - u) / 4, 0, 1);
/** How far a swaying plate is to the side right now, and how fast it goes there. */
export const swayOf = (g, t) => (g.kind === 'sway' ? Math.sin(t * lerp(0.8, 1.25, g.hard) + g.ph) * 2.3 : 0);
const swayGo = (g, t) => { const w = lerp(0.8, 1.25, g.hard); return Math.cos(t * w + g.ph) * w * 2.3; };
/** Height of the road, u along and v across. */
export const heightOf = (g, u, v) => { const y = g.y + g.m * u; if (g.kind === 'pipe') return y + 0.05 * v * v * swell(g, u); if (g.kind === 'waves') return y + 1.15 * Math.sin((u / g.L) * Math.PI * 3) ** 2 * swell(g, u); return y; };
export const postAt = (p, C, t) => { if (!p.swing) return p; const g = C.segs[p.seg], v = Math.sin(t * p.w + p.ph) * p.swing; return { ...p, v, x: g.x + g.sx * p.u + g.cz * v, z: g.z + g.cz * p.u - g.sx * v }; };
/** The turning bar of a merry-go-round: angle, half length, and how fast it turns. */
export const barOf = (g, t) => ({ x: g.x + (g.sx * g.L) / 2, z: g.z + (g.cz * g.L) / 2, a: g.ph + t * g.way * lerp(0.75, 1.2, g.hard), w: g.way * lerp(0.75, 1.2, g.hard), half: 4.1 });
/** Which falling tile this is, two abreast, or -1. cracks holds the moment each was touched, one row of numbers for the whole road. */
const tileOf = (C, g, u, v) => { let k = 0; for (const c of C.crumbs) { if (c.seg === g.i) return k + clamp(Math.floor((u / g.L) * c.n), 0, c.n - 1) * 2 + (v > 0 ? 1 : 0); k += c.n * 2; } return -1; };
/** How far a tile has fallen: 0 there, up to 1 gone. */
export const fallen = (s, k) => { const t = s.time - (s.cracks[k] ?? -99); return t < HOLD ? 0 : t < HOLD + BACK ? Math.min(1, (t - HOLD) / 0.35) : 0; };
export const spotOf = (s, f) => { const g = s.course.segs[f.seg], v = f.v + swayOf(g, s.time); return { x: g.x + g.sx * f.u + g.cz * v, y: heightOf(g, f.u, f.v) + 1.2, z: g.z + g.cz * f.u - g.sx * v }; };

export const rollOut = {
  name: "Flock 'n' Roll", blurb: 'Roll your ball down a floating road, pick up shrimps on the way, and do not go over the edge.', keys: ['roll', 'dash'], helps: ['speed', 'grip', 'turn', 'stop', 'dash'], unit: '', timed: true,
  camera: 'chase', biome: 'salt', style: 'space', time: 100, radius: BALL,
  /** One of the fifty levels, or the same game on a road by chance. */
  variant(o = {}) {
    if (!o.roll) return rollOut; const L = levelOf(clamp(Math.floor(o.roll.n) || 0, 0, 49)), W = WORLDS[L.world], C = buildCourse(makeRng(L.seed), L), k = L.job === 'clock' ? 1 : 1.45, time = Math.round((12 + C.length / 7.2) * k);
    return Object.assign(Object.create(rollOut), { L, title: `Level ${L.n + 1}, ${L.name}`, biome: W.biome, style: W.style, time, par: Math.round(6 + C.length / 9), blurb: `${W.name}. ${jobWord(L)}.`, final: (s) => (s.birds.some((b) => b.human >= 0 && rollOut.passed(s, b)) || s.birds.every((b) => b.human < 0) ? `Level ${L.n + 1} done!` : s.humans().some((b) => b.finished) ? (L.job === 'feast' ? 'Home, but not enough shrimps' : 'Home, but too many falls') : 'Out of time') });
  },
  init(s) { s.course = s.roll ? buildCourse(makeRng(s.game.L.seed), s.game.L) : buildCourse(s.rng.fork('course')); s.cracks = Array(s.course.crumbs.reduce((n, c) => n + c.n * 2, 0)).fill(-99); s.eaten = s.course.shrimp.map(() => -99); s.birds.forEach((b, i) => { s.spawnAt(b, ((i % 3) - 1) * 4, 1 - Math.floor(i / 3) * 4.2, 0); Object.assign(b, { seg: 0, prog: 0, wait: 0, view: 0, falls: 0, ate: [], shrimp: 0, crowd: 0 }); }); },
  floor(s, x, z, b) {
    const C = s.course; let y = -999; const lo = Math.max(0, (b?.seg ?? 0) - 1), hi = Math.min(C.segs.length - 1, (b?.seg ?? 0) + 2);
    for (let i = lo; i <= hi; i++) { const g = C.segs[i], q = local(g, x, z); q.v -= swayOf(g, s.time); if (q.u >= 0 && q.u <= g.L && Math.abs(q.v) <= g.w / 2) { if (g.kind === 'crumble' && fallen(s, tileOf(C, g, q.u, q.v)) > 0) continue; y = Math.max(y, heightOf(g, q.u, q.v)); } }
    for (let i = lo; i <= hi + 1; i++) { const p = C.pads[i]; if (p && hyp(x - p.x, z - p.z) < p.r) y = Math.max(y, p.y); } return y;
  },
  own(s, b, inp, dt) {
    const S = b.S, C = s.course; if (b.wait > 0) { b.wait -= dt; return; }
    let { wx = 0, wz = 0 } = inp; if (b.finished) wx = wz = 0; const g = C.segs[b.seg], q = local(g, b.x, b.z), next = C.segs[b.seg + 1], near = next ? clamp(1 - (g.L - q.u) / 9, 0, 1) : 0, off = swayOf(g, s.time), on = q.u > 0 && q.u < g.L && Math.abs(q.v - off) < g.w / 2 + 0.2;
    b.view += wrapAngle(g.h + (next ? wrapAngle(next.h - g.h) * near * 0.6 : 0) - b.view) * Math.min(1, 3 * dt);
    const v = hyp(b.vx, b.vz), top = 16 * S.speed, ice = b.grounded && on && g.kind === 'ice', a = 15 * (0.5 + 0.5 * S.accel) * (ice ? 0.62 : 1);
    if (b.grounded) {
      const back = v > 1 && b.vx * wx + b.vz * wz < 0 ? 1.7 * S.stop : 1; b.vx += wx * a * back * dt; b.vz += wz * a * back * dt;
      const want = hyp(wx, wz), d = Math.exp(-(a / top) * dt * (b.finished ? 3 : 1)); b.vx *= d; b.vz *= d;
      if (want > 0.15) { const nx = wx / want, nz = wz / want, side = b.vx * nz - b.vz * nx, k = 1 - Math.exp(-1.5 * S.turn * S.grip * (ice ? 0.3 : 1) * dt); b.vx -= nz * side * k; b.vz += nx * side * k; }
      if (on) {
        const w = q.v - off, gu = heightOf(g, Math.min(g.L, q.u + 0.3), w) - heightOf(g, Math.max(0, q.u - 0.3), w), gv = heightOf(g, q.u, w + 0.3) - heightOf(g, q.u, w - 0.3), pu = (-17 * gu) / 0.6, pv = (-17 * gv) / 0.6; let fu = pu, fv = pv;   // downhill
        if (g.kind === 'boost' && Math.abs(w) < 1.7 && q.u > g.L * 0.25 && q.u < g.L * 0.7 && b.vx * g.sx + b.vz * g.cz < 21) { fu += 26; if (!(b.zipAt > s.time - 1.5)) { b.zipAt = s.time; s.tell(b, 'dash'); } }
        if (g.kind === 'wind') fv += g.way * (2.4 + 2.2 * Math.sin(s.time * 0.9 + g.ph)) * lerp(0.8, 1.2, g.hard) * swell(g, q.u);
        b.vx += (g.sx * fu + g.cz * fv) * dt; b.vz += (g.cz * fu - g.sx * fv) * dt; if (g.kind === 'sway') { const c = swayGo(g, s.time) * swell(g, q.u) * dt; b.x += g.cz * c; b.z -= g.sx * c; }
        if (g.kind === 'crumble') { const k = tileOf(C, g, q.u, w); if (s.time - s.cracks[k] > HOLD + BACK) { s.cracks[k] = s.time; s.tell(b, 'click'); } }
      }
    }
    if (inp.dash && !b.held.dash && b.charge >= 1 && !b.finished) { b.charge -= 1; const want = hyp(wx, wz), nx = want > 0.2 ? wx / want : Math.sin(b.view), nz = want > 0.2 ? wz / want : Math.cos(b.view); b.vx += nx * 7.5 * S.dash; b.vz += nz * 7.5 * S.dash; b.dashT = 0.3; b.dashX = nx; b.dashZ = nz; s.tell(b, 'dash'); }
    b.held.dash = !!inp.dash; if (b.dashT > 0) b.dashT -= dt;
    b.x += b.vx * dt; b.z += b.vz * dt;
    if (g.rail && b.y > g.y + g.m * q.u - 0.5) { const r = local(g, b.x, b.z), lim = g.w / 2 - 0.5; if (r.u > 3 && r.u < g.L - 3 && Math.abs(r.v) > lim && Math.abs(r.v) < lim + 1.5) { const k = Math.sign(r.v), over = Math.abs(r.v) - lim; b.x -= g.cz * k * over; b.z += g.sx * k * over; const out = (b.vx * g.cz - b.vz * g.sx) * k; if (out > 0) { b.vx -= g.cz * k * out * 1.5; b.vz += g.sx * k * out * 1.5; if (out > 3) s.tell(b, 'bump', { force: 0.3 }); } } }
    for (const o of C.posts) if (Math.abs(o.seg - b.seg) < 2) { const p = postAt(o, C, s.time), dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz), m = p.r + (p.swing ? 1.5 : 1.2); if (d < m && d > 0 && Math.abs(b.y - p.y) < 3) { const nx = dx / d, nz = dz / d, G = C.segs[p.seg], go = p.swing ? Math.cos(s.time * p.w + p.ph) * p.w * p.swing : 0, into = (b.vx - G.cz * go) * nx + (b.vz + G.sx * go) * nz; b.x = p.x + nx * m; b.z = p.z + nz * m; if (into < 0) { const k = p.swing ? 1.45 : 1.9; b.vx -= nx * into * k; b.vz -= nz * into * k; s.tell(b, 'bump', { force: p.swing ? 0.8 : 0.5 }); } } }
    if (g.kind === 'spin') { const B = barOf(g, s.time), ax = Math.sin(B.a), az = Math.cos(B.a), along = clamp((b.x - B.x) * ax + (b.z - B.z) * az, -B.half, B.half), dx = b.x - B.x - ax * along, dz = b.z - B.z - az * along, d = hyp(dx, dz), m = BALL + 0.35; if (d < m && d > 0 && Math.abs(b.y - (g.y + g.m * g.L * 0.5)) < 3) { const nx = dx / d, nz = dz / d, wx2 = az * along * B.w, wz2 = -ax * along * B.w, into = (b.vx - wx2) * nx + (b.vz - wz2) * nz; b.x += nx * (m - d); b.z += nz * (m - d); if (into < 0) { b.vx -= nx * into * 1.35; b.vz -= nz * into * 1.35; if (into < -3) s.tell(b, 'bump', { force: 0.5 }); } } }
    s.fall(b, 26, dt);
    b.speed = hyp(b.vx, b.vz); if (b.speed > 1) { const was = b.psi; b.psi += wrapAngle(Math.atan2(b.vx, b.vz) - b.psi) * Math.min(1, 8 * dt); b.yawRate = wrapAngle(b.psi - was) / dt; } b.stride += ((b.grounded ? b.speed : 0) * dt) / 2.6;
    if (b.grounded) { // which plate are we on?
      for (let i = Math.min(C.segs.length - 1, b.seg + 2); i > b.seg; i--) { const n = C.segs[i], r = local(n, b.x, b.z); if (r.u > 0.5 && Math.abs(r.v - swayOf(n, s.time)) < n.w / 2 + 1 && Math.abs(b.y - heightOf(n, r.u, r.v)) < 1.7) { b.seg = i; break; } }
      const n = C.segs[b.seg]; b.prog = Math.max(b.prog, n.s0 + clamp(local(n, b.x, b.z).u, 0, n.L));
    }
    // A shrimp comes back for the others, but nobody gets the same one twice.
    if (!b.finished) C.shrimp.forEach((f, i) => { if (Math.abs(f.seg - b.seg) > 1 || s.time - s.eaten[i] < 1.2 || b.ate.includes(i)) return; const p = spotOf(s, f); if (hyp(b.x - p.x, b.z - p.z) > 2.2 || Math.abs(b.y + 1.2 - p.y) > 2.4) return; b.ate.push(i); s.eaten[i] = s.time; b.shrimp += f.gold ? 3 : 1; s.tell(b, 'pick'); if (f.gold) s.say(b, 'Golden shrimp!', '#ffd21f'); s.mark('ring', p.x, p.y, p.z, { color: f.gold ? '#ffd21f' : '#ff8f7a' }); });
    if (!b.finished && b.prog >= C.length - 0.5) { b.finished = true; b.finishTime = s.time; const L = s.game.L, short = L && !rollOut.passed(s, b); s.say(b, short ? (L.job === 'feast' ? `Home, with ${b.shrimp} of ${L.need} shrimps` : 'Home, but too many falls') : 'Home!', short ? '#ffb07a' : '#7ff5c0'); s.tell(b, 'lap', {}); s.mark('ring', b.x, b.y + 1, b.z, { color: '#ffd21f' }); }
  },
  fell(s, b) { const g = s.course.segs[b.seg]; b.falls++; s.spawnAt(b, g.x + g.sx * 1.5, g.z + g.cz * 1.5, g.h, g.y); b.view = g.h; b.wait = 0.7; b.safe = 2; s.tell(b, 'reset'); s.say(b, 'Overboard!', '#ff7a7a'); },
  abyss: (s, b) => s.course.segs[b.seg].y + Math.min(0, s.course.segs[b.seg].m * s.course.segs[b.seg].L) - 9, step() {},
  over(s) { const h = s.humans(), first = s.birds.filter((b) => b.finished); return first.length === s.birds.length || (h.length > 0 && h.every((b) => b.finished)); },
  /** Getting home, the time left and the shrimps, each worth points. Whoever does not get home has the distance instead. */
  parts: (s, b) => ({ home: b.finished ? 500 : Math.round(300 * clamp(b.prog / s.course.length, 0, 1)), clock: b.finished ? Math.max(0, Math.round((s.limit - b.finishTime) * 10)) : 0, shrimp: b.shrimp * SHRIMP }),
  worth(s, b) { const p = rollOut.parts(s, b); return p.home + p.clock + p.shrimp + (b.finished ? 0 : b.prog / 1e4); },
  card: (s, b) => (s.phase === 'done' ? `${Math.floor(rollOut.worth(s, b))} points` : b.finished ? `${b.finishTime.toFixed(1)} s` : `${Math.round((b.prog / s.course.length) * 100)}%`),
  passed: (s, b) => { const L = s.game.L; return !!b.finished && (!L || (b.shrimp >= L.need && b.falls <= L.falls)); },
  /** One star for doing what the level asks, one for doing it fast, one for bringing home most of the shrimps. */
  stars(s, b) { if (!rollOut.passed(s, b)) return 0; const all = s.course.shrimp.reduce((n, f) => n + (f.gold ? 3 : 1), 0); return 1 + (b.finishTime <= s.game.par ? 1 : 0) + (b.shrimp >= all * 0.7 ? 1 : 0); },
  sheet(s) { return [{ title: 'Where the points come from', heads: ['', 'Road', 'Time left', 'Shrimps', 'Falls', 'Total'], rows: s.ranked.map((b) => { const p = rollOut.parts(s, b); return { me: b.human >= 0, colors: [b.color], cells: [b.name, p.home, p.clock, `${b.shrimp} × ${SHRIMP} = ${p.shrimp}`, b.falls, p.home + p.clock + p.shrimp] }; }) }]; },
  bot(s, b) {
    const C = s.course, g = C.segs[b.seg], q = local(g, b.x, b.z), v = hyp(b.vx, b.vz); let ahead = 4 + v * 0.42, i = b.seg, u = q.u + ahead; while (u > C.segs[i].L && i < C.segs.length - 1) { u -= C.segs[i].L + C.segs[i].jump; i++; }
    const n = C.segs[i], uu = Math.max(0, u); let want = swayOf(n, s.time + 0.35) * swell(n, uu);
    if (n.kind === 'spin' && uu > 2 && uu < n.L - 3) want = -n.way * 5; else if (b.skill > 0.45 && n.kind !== 'beam') { let best = null; for (let k = 0; k < C.shrimp.length; k++) { const f = C.shrimp[k]; if (f.seg !== i || f.u < uu - 2 || f.u > uu + 5 || b.ate.includes(k) || (f.gold && b.skill < 0.75)) continue; if (!best || f.u < best.u) best = f; } if (best) want += clamp(best.v, -n.w / 2 + 1.5, n.w / 2 - 1.5) * 0.85; }
    let tx = n.x + n.sx * uu + n.cz * want, tz = n.z + n.cz * uu - n.sx * want;
    for (const o of C.posts) if (Math.abs(o.seg - b.seg) < 2) { const p = postAt(o, C, s.time + 0.4), dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz), side = (dx * b.vz - dz * b.vx) / (v || 1); if (d < 9 && d > 0.1 && dx * b.vx + dz * b.vz > 0 && Math.abs(side) < 2.4) { const k = (side > 0 ? 1 : -1) * (2.6 - Math.abs(side)) * b.skill; tx -= (b.vz / (v || 1)) * k; tz += (b.vx / (v || 1)) * k; } }
    let lim = 16 * b.S.speed * (0.62 + 0.42 * b.skill); const nx = C.segs[b.seg + 1]; if (nx) { const turn = Math.abs(wrapAngle(nx.h - g.h)), tight = { beam: 8.5, sway: 9, crumble: 12, ice: 10.5, spin: 10 }[nx.kind] ?? 15, slow = (tight - turn * 6) * (g.kind === 'ice' ? 0.75 : 1); lim = Math.min(lim, Math.sqrt(Math.max(9, slow * slow) + 2 * (g.kind === 'ice' ? 4.5 : 9) * Math.max(0, g.L - q.u - 3)) * (0.75 + 0.35 * b.skill)); }
    if (g.kind === 'beam') lim = Math.min(lim, 10); if (g.kind === 'spin') lim = Math.min(lim, 9); if (g.kind === 'ice') lim = Math.min(lim, 12); if (g.kind === 'sway') lim = Math.min(lim, 9.5); if (g.jump) lim = Math.max(g.kind === 'drop' ? Math.min(lim, 11.5) : lim, g.kind === 'drop' ? 9.5 : 13);
    // Wait for a hammer rather than run under it.
    for (const o of C.posts) if (o.swing && o.seg === b.seg && o.u - q.u > 2 && o.u - q.u < 9) { const t = (o.u - q.u) / Math.max(4, v), p = postAt(o, C, s.time + t); if (Math.abs(p.v - q.v) < 3.2) lim = Math.min(lim, 4 + (1 - b.skill) * 6); }
    const dx = tx - b.x, dz = tz - b.z, d = hyp(dx, dz) || 1, wob = (s.rng.next() - 0.5) * (1.05 - b.skill) * 5, ex = (dx / d) * lim - b.vx + (dz / d) * wob, ez = (dz / d) * lim - b.vz - (dx / d) * wob, e = Math.max(3, hyp(ex, ez));
    return { wx: ex / e, wz: ez / e, dash: !['beam', 'sway', 'spin', 'hammer', 'ice'].includes(g.kind) && !['beam', 'sway', 'spin', 'ice'].includes(nx?.kind) && v < lim * 0.6 && q.u < g.L * 0.4 && s.rng.chance(b.skill * 0.5) };
  },
};
