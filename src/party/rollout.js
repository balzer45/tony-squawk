// Flock 'n' Roll: race a giant hamster ball down a floating road. The road is a chain of straight plates with a round pad at each bend.
import { clamp, wrapAngle } from '../core/math.js';

const hyp = Math.hypot;
export const BALL = 1.9;
/** Seeded road. Headings stay within 75 degrees of straight ahead, so it can never cross itself. */
export function buildCourse(rng) {
  const segs = [], pads = [], posts = []; let x = 0, z = 0, y = 0, h = 0, s0 = 0;
  const N = 11; pads.push({ x: 0, z: 0, y: 0, r: 8 });
  for (let i = 0; i < N; i++) {
    const kind = i === 0 ? 'wide' : i === N - 1 ? 'wide' : rng.pick(['wide', 'posts', 'beam', 'slope', 'gap', 'slope']), L = kind === 'beam' ? 15 : rng.range(17, 24), w = { wide: 9, posts: 11, beam: 4.4, slope: 7, gap: 7 }[kind], m = kind === 'slope' ? -rng.range(0.14, 0.24) : -0.05;
    if (i) h = clamp(h + rng.range(0.25, 0.85) * (rng.chance(0.5) ? 1 : -1), -1.3, 1.3);
    const g = { i, kind, x, z, y, h, L, w, m, s0, sx: Math.sin(h), cz: Math.cos(h), rail: kind === 'wide' || kind === 'slope' }; segs.push(g);
    if (kind === 'posts') for (let k = 0; k < 3; k++) { const u = L * (0.3 + 0.22 * k), v = [-2.6, 2.4, -0.6][k] * (i % 2 ? 1 : -1); posts.push({ x: x + g.sx * u + g.cz * v, z: z + g.cz * u - g.sx * v, y: y + m * u, r: 0.9, seg: i }); }
    x += g.sx * L; z += g.cz * L; y += m * L; s0 += L;
    if (kind === 'gap') { x += g.sx * 4.2; z += g.cz * 4.2; y -= 1.3; s0 += 4.2; pads.push({ x, z, y, r: 5.5 }); } else pads.push({ x, z, y, r: i === N - 1 ? 9 : 5.2 });
  }
  return { segs, pads, posts, length: s0 };
}
/** Where a point is along plate g: u forward, v to the side. */
const local = (g, x, z) => { const dx = x - g.x, dz = z - g.z; return { u: dx * g.sx + dz * g.cz, v: dx * g.cz - dz * g.sx }; };

export const rollOut = {
  name: "Flock 'n' Roll", blurb: 'Race your bubble down a floating road. Lean to roll, dash to surge, and do not go over the edge.', keys: ['roll', 'dash'], helps: ['speed', 'grip', 'turn', 'stop', 'dash'], unit: '', timed: true,
  camera: 'chase', biome: 'salt', style: 'space', time: 100, radius: BALL,
  init(s) { s.course = buildCourse(s.rng.fork('course')); s.birds.forEach((b, i) => { s.spawnAt(b, (i % 3 - 1) * 4, 1 - Math.floor(i / 3) * 4.2, 0); b.seg = 0; b.prog = 0; b.wait = 0; b.view = 0; b.falls = 0; }); },
  floor(s, x, z, b) {
    const C = s.course; let y = -99; const lo = Math.max(0, (b?.seg ?? 0) - 1), hi = Math.min(C.segs.length - 1, (b?.seg ?? 0) + 2);
    for (let i = lo; i <= hi; i++) { const g = C.segs[i], q = local(g, x, z); if (q.u >= 0 && q.u <= g.L && Math.abs(q.v) <= g.w / 2) y = Math.max(y, g.y + g.m * q.u); }
    for (let i = lo; i <= hi + 1; i++) { const p = C.pads[i]; if (p && hyp(x - p.x, z - p.z) < p.r) y = Math.max(y, p.y); } return y;
  },
  own(s, b, inp, dt) {
    const S = b.S, C = s.course; if (b.wait > 0) { b.wait -= dt; return; }
    let { wx = 0, wz = 0 } = inp; if (b.finished) wx = wz = 0; const g = C.segs[b.seg], q = local(g, b.x, b.z), next = C.segs[b.seg + 1], near = next ? clamp(1 - (g.L - q.u) / 9, 0, 1) : 0;
    b.view += wrapAngle(g.h + (next ? wrapAngle(next.h - g.h) * near * 0.6 : 0) - b.view) * Math.min(1, 3 * dt);
    const v = hyp(b.vx, b.vz), top = 16 * S.speed, a = 15 * (0.5 + 0.5 * S.accel);
    if (b.grounded) {
      const back = v > 1 && b.vx * wx + b.vz * wz < 0 ? 1.7 * S.stop : 1; b.vx += wx * a * back * dt; b.vz += wz * a * back * dt;
      const want = hyp(wx, wz), d = Math.exp(-(a / top) * dt * (b.finished ? 3 : 1)); b.vx *= d; b.vz *= d;
      if (want > 0.15) { const nx = wx / want, nz = wz / want, side = b.vx * nz - b.vz * nx, k = 1 - Math.exp(-1.5 * S.turn * S.grip * dt); b.vx -= nz * side * k; b.vz += nx * side * k; }
      if (q.u > 0 && q.u < g.L) { b.vx -= g.sx * g.m * 17 * dt; b.vz -= g.cz * g.m * 17 * dt; }     // downhill
    }
    if (inp.dash && !b.held.dash && b.charge >= 1 && !b.finished) { b.charge -= 1; const want = hyp(wx, wz), nx = want > 0.2 ? wx / want : Math.sin(b.view), nz = want > 0.2 ? wz / want : Math.cos(b.view); b.vx += nx * 7.5 * S.dash; b.vz += nz * 7.5 * S.dash; b.dashT = 0.3; b.dashX = nx; b.dashZ = nz; s.tell(b, 'dash'); }
    b.held.dash = !!inp.dash; if (b.dashT > 0) b.dashT -= dt;
    b.x += b.vx * dt; b.z += b.vz * dt;
    if (g.rail && b.y > g.y + g.m * q.u - 0.5) { const r = local(g, b.x, b.z), lim = g.w / 2 - 0.5; if (r.u > 3 && r.u < g.L - 3 && Math.abs(r.v) > lim && Math.abs(r.v) < lim + 1.5) { const k = Math.sign(r.v), over = Math.abs(r.v) - lim; b.x -= g.cz * k * over; b.z += g.sx * k * over; const out = (b.vx * g.cz - b.vz * g.sx) * k; if (out > 0) { b.vx -= g.cz * k * out * 1.5; b.vz += g.sx * k * out * 1.5; if (out > 3) s.tell(b, 'bump', { force: 0.3 }); } } }
    for (const p of C.posts) if (Math.abs(p.seg - b.seg) < 2) { const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz), m = p.r + 1.2; if (d < m && d > 0) { const nx = dx / d, nz = dz / d, into = b.vx * nx + b.vz * nz; b.x = p.x + nx * m; b.z = p.z + nz * m; if (into < 0) { b.vx -= nx * into * 1.9; b.vz -= nz * into * 1.9; s.tell(b, 'bump', { force: 0.5 }); } } }
    s.fall(b, 26, dt);
    b.speed = hyp(b.vx, b.vz); if (b.speed > 1) { const was = b.psi; b.psi += wrapAngle(Math.atan2(b.vx, b.vz) - b.psi) * Math.min(1, 8 * dt); b.yawRate = wrapAngle(b.psi - was) / dt; } b.stride += (b.grounded ? b.speed : 0) * dt / 2.6;
    if (b.grounded) { // which plate are we on?
      for (let i = Math.min(C.segs.length - 1, b.seg + 2); i > b.seg; i--) { const n = C.segs[i], r = local(n, b.x, b.z); if (r.u > 0.5 && Math.abs(r.v) < n.w / 2 + 1 && Math.abs(b.y - (n.y + n.m * r.u)) < 1.5) { b.seg = i; break; } }
      const n = C.segs[b.seg]; b.prog = Math.max(b.prog, n.s0 + clamp(local(n, b.x, b.z).u, 0, n.L));
    }
    if (!b.finished && b.prog >= C.length - 0.5) { b.finished = true; b.finishTime = s.time; s.say(b, 'Home!', '#7ff5c0'); s.tell(b, 'lap', {}); s.mark('ring', b.x, b.y + 1, b.z, { color: '#ffd21f' }); }
  },
  fell(s, b) { const g = s.course.segs[b.seg]; b.falls++; s.spawnAt(b, g.x + g.sx * 1.5, g.z + g.cz * 1.5, g.h, g.y); b.view = g.h; b.wait = 0.7; b.safe = 2; s.tell(b, 'reset'); s.say(b, 'Overboard!', '#ff7a7a'); },
  abyss: (s, b) => s.course.segs[b.seg].y + Math.min(0, s.course.segs[b.seg].m * s.course.segs[b.seg].L) - 9, step() {},
  over(s) { const h = s.humans(), first = s.birds.filter((b) => b.finished); return first.length === s.birds.length || (h.length > 0 && h.every((b) => b.finished)); },
  worth: (s, b) => (b.finished ? 1e6 - b.finishTime : b.prog),
  bot(s, b) {
    const C = s.course, g = C.segs[b.seg], q = local(g, b.x, b.z), v = hyp(b.vx, b.vz); let ahead = 4 + v * 0.42, i = b.seg, u = q.u + ahead; while (u > C.segs[i].L && i < C.segs.length - 1) { u -= C.segs[i].L + (C.segs[i].kind === 'gap' ? 4.2 : 0); i++; }
    const n = C.segs[i]; let tx = n.x + n.sx * Math.max(0, u), tz = n.z + n.cz * Math.max(0, u);
    for (const p of C.posts) if (Math.abs(p.seg - b.seg) < 2) { const dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz), side = (dx * b.vz - dz * b.vx) / (v || 1); if (d < 9 && d > 0.1 && dx * b.vx + dz * b.vz > 0 && Math.abs(side) < 2.4) { const k = (side > 0 ? 1 : -1) * (2.6 - Math.abs(side)) * b.skill; tx -= (b.vz / (v || 1)) * k; tz += (b.vx / (v || 1)) * k; } }
    let lim = 16 * b.S.speed * (0.62 + 0.42 * b.skill); const nx = C.segs[b.seg + 1]; if (nx) { const turn = Math.abs(wrapAngle(nx.h - g.h)), slow = (nx.kind === 'beam' ? 8.5 : 15) - turn * 6; lim = Math.min(lim, Math.sqrt(Math.max(9, slow * slow) + 2 * 9 * Math.max(0, g.L - q.u - 3)) * (0.75 + 0.35 * b.skill)); } if (g.kind === 'beam') lim = Math.min(lim, 10); if (g.kind === 'gap') lim = Math.max(lim, 13);
    const dx = tx - b.x, dz = tz - b.z, d = hyp(dx, dz) || 1, wob = (s.rng.next() - 0.5) * (1.05 - b.skill) * 5, ex = (dx / d) * lim - b.vx + (dz / d) * wob, ez = (dz / d) * lim - b.vz - (dx / d) * wob, e = Math.max(3, hyp(ex, ez));
    return { wx: ex / e, wz: ez / e, dash: g.kind !== 'beam' && nx?.kind !== 'beam' && v < lim * 0.6 && q.u < g.L * 0.4 && s.rng.chance(b.skill * 0.5) };
  },
};
