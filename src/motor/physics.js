// How a race car moves. Four tires, each with its own load, slip, heat and wear; an engine, a gearbox and a differential that turn them; wings that push down and drag back; the air other cars leave behind; hills, crests and banking.
// Worked out 240 times a second for every car in the field, the computers' cars included: they have no physics of their own and no help the players do not have.
// The tires let go gradually past their best, more gradually still in the wet, as the big racing games now do it; the first part of the gas pedal is gentle at low speed in the formula car.
// In here y points to the LEFT of the car and turning left is positive. Wheels: front left, front right, rear left, rear right.
import { clamp } from '../core/math.js';

const RAD = Math.PI / 180, GR = 9.81, AIR = 1.2, hyp = Math.hypot;
export const SUB = 4;
/** Tires: [name, grip, how long it lasts, best temperature, color]. */
export const TIRES = {
  slick: ['Slick', 1, 1, 92, '#ffd21f'], wets: ['Rain tire', 0.86, 0.8, 70, '#35c4ff'],
  soft: ['Soft', 1.018, 0.62, 100, '#ff4a4a'], medium: ['Medium', 1, 1, 100, '#ffd21f'], hard: ['Hard', 0.984, 1.55, 102, '#f4f4f4'], inter: ['Intermediate', 0.93, 0.9, 78, '#4fe07f'], wet: ['Full wet', 0.86, 1.1, 68, '#3f8cff'],
};
/** What the road gives this tire when it is this wet: 0 dry, 1 pouring. */
export const wetGrip = (tire, w) => (tire === 'wets' ? 1 - 0.3 * clamp((0.25 - w) * 2, 0, 0.5) - 0.12 * w : tire === 'wet' ? 1 - 0.36 * clamp((0.5 - w) * 1.4, 0, 0.6) - 0.05 * w : tire === 'inter' ? 1 - 0.3 * clamp((0.22 - w) * 2.4, 0, 0.6) - 0.32 * Math.max(0, w - 0.45) : 1 - 0.62 * Math.min(1, w * 1.7));

/** Water the grooves cannot clear any more: from about 100 km/h on, a tire starts to float. */
const CLEARS = { wet: 0.92, wets: 0.86, inter: 0.62 };
export const skim = (tire, w, v) => (w > 0.1 ? 1 - 0.34 * w * (1 - (CLEARS[tire] ?? 0.12)) * clamp((v - 28) / 45, 0, 1) - 0.05 * w * clamp((v - 45) / 40, 0, 1) : 1);

export const newCar = (spec, { tire = 'slick', fuel = 1 } = {}) => ({
  vx: 0, vy: 0, r: 0, steer: 0, rpm: spec.idle, gear: 1, shiftT: 0, thr: 0, brk: 0, ax: 0, ay: 0, sx: 0, sy: 0, dx: 0, dy: 0,
  w0: 0, w1: 0, w2: 0, w3: 0, a0: 0, a1: 0, a2: 0, a3: 0, t0: 70, t1: 70, t2: 70, t3: 70, c0: 72, c1: 72, c2: 72, c3: 72, u0: 0, u1: 0, u2: 0, u3: 0, f0: 0, f1: 0, f2: 0, f3: 0, p0: 0, p1: 0, p2: 0, p3: 0,   // turning speed, slip angle, surface heat, core heat, wear, how flat each tire is, and how much dirt sticks to it
  g0: 0, g1: 0, g2: 0, g3: 0, h0: 0, h1: 0, h2: 0, h3: 0, trail: 0, tire, fuel: fuel * spec.tank, heat: 88, bt: 250, store: spec.boost?.store ?? 0, used: 0, wing: 0,
  cutTc: 0, r2: 0, dent: { front: 0, rear: 0, left: 0, right: 0, engine: 0, bent: 0 }, hot: 0,
});
/** Fresh rubber, warmed or cold. Which: a list of wheels. */
export function fit(c, tire, which = [0, 1, 2, 3], heat = 70) { if (tire) c.tire = tire; for (const i of which) { c[`t${i}`] = c[`c${i}`] = heat; c[`u${i}`] = 0; c[`f${i}`] = 0; c[`p${i}`] = 0; } }

/** How well a tire grips, from its heat and wear. */
export function rubber(spec, c, i, wet = 0) {
  const T = TIRES[c.tire], best = T[3], t = c[`c${i}`] * 0.6 + c[`t${i}`] * 0.4, off = (t - best) / (t < best ? 62 : 48), u = c[`u${i}`]; const cold = 1 - 0.13 * Math.min(1.6, off * off);
  return T[1] * cold * (1 - 0.075 * u - 0.24 * Math.max(0, u - 0.8) ** 1.2 * 2) * wetGrip(c.tire, wet) * (1 - 0.68 * c[`f${i}`]) * (1.012 - 0.085 * (c[`h${i}`] ?? 0));   // h: the thin skin that melts within a tenth of a second when the tire slides, and is back almost as quickly
}
const W = { fx: 0, fy: 0, slide: 0 };
/** The force of one tire. sx, sy: how far it slips along and across, as shares of the slip where it grips best. */
function tireForce(D, B, C, sx, sy) { const p = hyp(sx, sy); if (p < 1e-6) { W.fx = W.fy = 0; return; } const f = Math.sin(C * Math.atan(B * p)) * D; W.fx = (f * sx) / p; W.fy = (-f * sy) / p; }

/** Which gear suits this speed, for the automatic box. */
export function autoGear(spec, c, v, thr) {
  const G = c.gear; if (G < 1 || c.shiftT > 0) return G;
  const ratio = (g) => spec.gears[g - 1] * spec.final, rpm = (g) => ((v / spec.radius) * ratio(g) * 30) / Math.PI;
  if (G < spec.gears.length && rpm(G) > spec.red * (thr > 0.5 ? 0.975 : 0.8)) return G + 1; const down = spec.red * (c.brk > 0.1 ? 0.83 : thr > 0.8 ? 0.74 : 0.55); if (G > 1 && rpm(G - 1) < down) return G - 1; return G;
}

/**
 * One sixtieth of a second. c: the car's state; b: where it is, { x, z, psi }.
 * ctl: { steer -1..1 to the left, thr, brk, up, down, auto, tc, abs, esp, boost, wing, limit: a speed the pit limiter holds }.
 * env: { bank: how far the road falls away to the left of the car, as an angle, climb: angle uphill, crest: vertical curvature, grip: 4 surface factors, drag: 4 surface drags, wet, air: share of clean air for drag, down: share for the wings, front: extra loss in front, side: pull to the left, bump }.
 */
export function drive(spec, c, b, ctl, env, dt = 1 / 60) {
  const h = dt / SUB, D = c.dent, mass = spec.mass + spec.driver + c.fuel, a = spec.a, bb = spec.b, tw = spec.track / 2, R = spec.radius, nG = spec.gears.length, v0 = hyp(c.vx, c.vy);
  // Hands: the wheels follow the driver at a limited rate. The lock closes up with speed as a real driver's hands do.
  const goal = clamp(ctl.steer, -1, 1) * spec.lock, quick = Math.abs(goal) < Math.abs(c.steer) || goal * c.steer < 0 ? 1.35 : 1, rate = (ctl.wheel ? 6 : (2.6 * quick) / (1 + v0 / 110)) * h;   /* a thumb crosses the whole stick in no time; the front wheels do not */ c.thr += clamp(ctl.thr - c.thr, -dt * 14, dt * 9); c.brk += clamp(ctl.brk - c.brk, -dt * 12, dt * 10);
  if (c.gear < 1) { if (c.shiftT <= 0 && ctl.up) { c.gear = 1; c.shiftT = spec.shift; c.shifted = 1; } }
  else if (ctl.auto) { const g = autoGear(spec, c, Math.max(0, c.vx), c.thr); if (g !== c.gear) { c.shiftT = spec.shift * (g > c.gear ? 1 : 1.3); c.gear = g; c.shifted = g; } }
  else if (c.shiftT <= 0) { const fits = (g) => ((Math.max(0, c.vx) / R) * spec.gears[g - 1] * spec.final * 30) / Math.PI < spec.red * 1.07; if (ctl.up && c.gear < nG) { c.gear++; c.shiftT = spec.shift; c.shifted = c.gear; } else if (ctl.down && c.gear > 1 && fits(c.gear - 1)) { c.gear--; c.shiftT = spec.shift * 1.3; c.shifted = c.gear; } }
  const mu = [0, 1, 2, 3].map((i) => spec.mu * rubber(spec, c, i, env.wet) * (env.grip?.[i] ?? 1) * (1 - 0.1 * c[`p${i}`]) * skim(c.tire, env.wet, v0)), C = Math.max(1.2, spec.C - 0.2 * Math.min(1, env.wet)), B = C === spec.C ? spec.B : Math.tan(Math.PI / (2 * C)), kaero = 1 - 0.32 * D.front - 0.2 * D.rear - 0.12 * (D.left + D.right), open = spec.straight && c.wing > 0 ? c.wing : 0;
  if (spec.straight) c.wing = clamp(c.wing + (ctl.wing ? dt : -dt) * 4, 0, 1);
  const cla = spec.cla * spec.air * env.down * kaero * (1 - open * (1 - (spec.straight?.down ?? 1))), cda = spec.cda * spec.air * env.air * (1 + 0.5 * D.front + 0.25 * D.rear + 0.25 * (D.left + D.right)) * (1 - open * (1 - (spec.straight?.drag ?? 1))), front = clamp(spec.aeroFront - 0.07 * D.front + 0.06 * D.rear - (env.front ?? 0), 0.15, 0.7), pf = 1 + (spec.bal ?? 0), pr = 1 - (spec.bal ?? 0);
  const lean = spec.lean ?? 0, st = spec.stagger ?? 0, cross = (spec.cross ?? 0) * mass * GR * 0.25;   // an oval car is built crooked: it leans on its right side, its right rear tire is taller, and its weight is jacked across
  const cb = Math.cos(env.bank), sb = Math.sin(env.bank), sc = Math.sin(env.climb), neutral = c.gear < 1, ratio = neutral ? 0 : spec.gears[c.gear - 1] * spec.final, live = c.fuel > 0 && !c.dead && D.engine < 1; let slide = 0, spinT = 0, sideT = 0; const F = [0, 0, 0, 0];
  for (let q = 0; q < SUB; q++) {
    const v = hyp(c.vx, c.vy), dyn = 0.5 * AIR * v * v; c.steer += clamp(goal - c.steer, -rate, rate); c.shiftT = Math.max(0, c.shiftT - h);
    // The body rolls and dives like a weight on springs, and the tires feel it a moment later.
    const wn = spec.kind === 'grand' ? 27 : 15.5, zeta = spec.kind === 'grand' ? 0.62 : 0.5; c.dx += (wn * wn * (c.ax - c.sx) - 2 * zeta * wn * c.dx) * h; c.sx += c.dx * h; c.dy += (wn * wn * (c.ay - c.sy) - 2 * zeta * wn * c.dy) * h; c.sy += c.dy * h;
    const press = Math.max(0.15, GR * cb * Math.cos(env.climb) + c.vx * c.r * sb + env.crest * c.vx * c.vx) * (1 + (env.bump ?? 0)), N = mass * press, squash = Math.min(1, (dyn * cla) / (mass * GR * 3)), nose = clamp(-c.sx / GR, -1.5, 4) * (spec.pitch ?? 0), lift = dyn * cla * (1 + (spec.floor ?? 0) * (squash - 0.35 - (spec.bounce ?? 0) * 1.6 * Math.max(0, squash - 0.7)) - Math.abs(nose) * 0.4),   // the floor works harder the closer it is to the road, and lets go when it is squashed flat on it
      fa = clamp(front + nose, 0.12, 0.72), lat = (mass * c.sy * spec.cg) / spec.track, lon = (mass * c.sx * spec.cg) / spec.base, Nf = (N * bb) / spec.base + lift * fa - lon, Nr = (N * a) / spec.base + lift * (1 - fa) + lon, rs = spec.rollStiff;
    F[0] = Nf / 2 - lat * rs; F[1] = Nf / 2 + lat * rs; F[2] = Nr / 2 - lat * (1 - rs); F[3] = Nr / 2 + lat * (1 - rs); if (cross) { F[0] -= cross; F[1] += cross; F[2] += cross; F[3] -= cross; } if (env.bumps) for (let i = 0; i < 4; i++) F[i] *= 1 + env.bumps[i];   // turning left pushes the right side down
    const F0 = (mass * GR) / 4, delta = c.steer + (D.bent ?? 0) * 0.02, cd = Math.cos(delta), sd = Math.sin(delta);
    // Engine and gearbox. Below the clutch's bite the engine holds its revs and lets the clutch slip.
    const wr = (c.w2 + c.w3) / 2, rpmW = (wr * ratio * 30) / Math.PI, bite = neutral ? (live ? spec.idle + (spec.red * 0.92 - spec.idle) * c.thr : spec.idle) : c.thr > 0.05 ? spec.red * (spec.kind === 'grand' ? 0.62 : 0.5) * Math.min(1, 0.4 + c.thr) : spec.idle, slipping = neutral || (rpmW < bite && c.gear === 1); let rpm = Math.max(spec.idle, slipping ? bite : rpmW);
    const x = rpm / spec.red, cut = c.shiftT > 0 || x > 1.03 ? 0 : 1; let gas = spec.kind === 'grand' && v < 30 ? c.thr ** (1 + 0.6 * (1 - v / 30)) : c.thr; if (ctl.limit && c.vx > ctl.limit - 0.8) gas = Math.min(gas, clamp((ctl.limit - c.vx) * 0.6 + 0.12, 0, 1)); if (!live) gas = 0; if (ctl.tc) { const over = Math.max(c.g2, c.g3) * (c.r2 > 0 ? 1 : 0) - (ctl.tc > 1 ? 1.35 : 1.02); c.cutTc = clamp(c.cutTc + (over > 0 ? over * 90 : -7) * h, 0, 0.94); gas *= 1 - c.cutTc; }
    const fade = (1 - 0.55 * D.engine) * (c.hot > 0 ? 1 - 0.3 * c.hot : 1) * (0.35 + 0.65 * spec.air), full = spec.peak * spec.torque(x) * fade, engine = gas * full * cut - (1 - gas) * spec.brakeTorque * Math.min(1, x + 0.2) * (rpmW > spec.idle * 1.1 ? 1 : 0); let Td = engine * ratio * 0.95, elec = 0;
    if (spec.boost && live) { const E = spec.boost; if (c.brk > 0.05 || (c.thr < 0.05 && c.vx > 20)) { const P = Math.min(E.regen, Math.max(0, c.vx) * (2200 + 5200 * c.brk)); if (c.used < E.lap && c.store < E.store) { c.store = Math.min(E.store, c.store + P * h * 0.92); c.used += P * h; } } else if (!neutral && gas > 0.6 && ctl.boost > 0 && c.store > 0 && cut) { const over = ctl.boost > 1 ? 9 : 0, k = clamp((E.fade[1] + over - v) / (E.fade[1] - E.fade[0]), 0, 1), P = E.power * Math.min(1, ctl.boost) * gas * k; c.store = Math.max(0, c.store - P * h); elec = P / Math.max(12, wr); Td += elec; } }
    if (gas > 0) c.fuel = Math.max(0, c.fuel - (gas * full * ((rpm * Math.PI) / 30) * h * spec.burn * (env.thirst ?? 1)) / 1000 * (ctl.save ?? 1));
    // Differential: part of the torque goes to whichever rear wheel turns slower.
    const lock = (Td > 0 ? spec.lockOn : spec.lockOff) * Math.abs(Td) + 60, dw = c.w2 - c.w3, bias = clamp((dw + (st ? st * c.w3 : 0)) * 260, -lock, lock); const T2 = Td / 2 - bias / 2, T3 = Td / 2 + bias / 2; let Tb = c.brk * spec.brake * (0.75 + 0.25 * Math.min(1, c.bt / 330));
    let sumX = 0, sumY = 0, sumM = 0; slide = 0;
    for (let i = 0; i < 4; i++) {
      const f = i < 2, left = i % 2 === 0, px = f ? a : -bb, py = left ? tw : -tw, ux = c.vx - c.r * py, uy = c.vy + c.r * px, cs = f ? cd : 1, sn = f ? sd : 0, lx = ux * cs + uy * sn, ly = uy * cs - ux * sn, Fz = Math.max(0, F[i]), al = Math.abs(lx);
      const wk = `w${i}`, ak = `a${i}`; const Rw = i === 3 && st ? R * (1 + st) : R; let w = c[wk]; const want = Math.atan2(ly, Math.max(al, 1.2)), follow = Math.min(1, ((al + 2.5) * h) / spec.relax); c[ak] += (want - c[ak]) * follow; const den = Math.max(al, 3.5), kap = (w * Rw - lx) / den;
      const load = clamp(Fz / F0, 0, 6), top = mu[i] * (f ? pf : pr * spec.traction) * (1 - spec.loadLoss * (load - 1) * (load > 1 ? 1 : 0.5)), Dp = Math.max(0, top) * Fz, peakA = spec.slipA * (0.86 + 0.14 * load), sy = Math.tan(clamp(c[ak], -1.45, 1.45)) / peakA; tireForce(Dp, B, C, kap / spec.slipK, sy); const fx = W.fx, fy = lean ? W.fy * (W.fy > 0 ? 1 + lean : 1 - lean) : W.fy;
      const stiff = (Dp * B * C * R * R) / (spec.slipK * den), driveT = i === 2 ? T2 : i === 3 ? T3 : 0, In = spec.wheel + (f || slipping ? 0 : (spec.crank * ratio * ratio) / 2); w += (h * (driveT - fx * R)) / (In + h * stiff);
      let bt = (Tb * (f ? spec.bias : 1 - spec.bias)) / 2; if (bt > 0) { if (ctl.abs && al > 5) { const over = c[`g${i}`] - (f ? 1.02 : 0.92); if (over > 0) bt *= Math.max(0.1, 1 - over * 2.6); } const dws = (h * bt) / (In + h * stiff); w = Math.abs(w) <= dws ? 0 : w - Math.sign(w) * dws; } c[wk] = w;
      const drag = (env.drag?.[i] ?? 0) * Fz * clamp(lx, -1, 1) + c[`f${i}`] * 0.09 * Fz * clamp(lx, -1, 1), X = fx - drag, gx = X * cs - fy * sn, gy = X * sn + fy * cs; sumX += gx; sumY += gy; sumM += gy * px - gx * py;
      // Sliding rubber heats up. The surface takes it first and hands it to the core.
      const vs = hyp(w * Rw - lx, ly), work = hyp(fx, fy) * vs; slide += Math.max(0, hyp(kap / spec.slipK, sy) - 1.1) * Fz / N; const hk = `h${i}`; c[hk] += (clamp((vs - 1.5) / 14, 0, 1) - c[hk]) * Math.min(1, h * (vs > 4 ? 11 : 7)); const tk = `t${i}`, ck = `c${i}`, cap = spec.kind === 'grand' ? 5200 : 9800; c[tk] += h * ((work * spec.heatIn * spec.warm + Fz * al * 0.0028) / cap - (c[tk] - 28 - 6 * (1 - env.wet)) * (0.0135 + 0.00078 * al * (0.55 + 0.45 * env.air) + 0.05 * env.wet) - (c[tk] - c[ck]) * 0.32); c[ck] += h * ((c[tk] - c[ck]) * 0.062 + Fz * al * 0.0000022 - (c[ck] - 28) * 0.0042 + bt * al * (spec.soak ?? 0));
      c[`u${i}`] = Math.min(1.25, c[`u${i}`] + h * work * WEAR[spec.kind] * spec.wearLife * (env.wear ?? 1) / TIRES[c.tire][2] * (1 + Math.max(0, c[tk] - 118) * 0.02)); c[`g${i}`] = clamp(hyp(kap / spec.slipK, sy), 0, 9); if (f) sideT += fy; else spinT = Math.max(spinT, kap); if (i === 2) c.r2 = kap; else if (i === 3) c.r2 = Math.max(c.r2, kap);
    }
    const drag = dyn * cda, resist = spec.roll * N * Math.min(1, v / 2); sumX -= (v > 0.01 ? (drag * c.vx) / v : 0) + resist * Math.sign(c.vx); if (v > 0.01) { const Y = (-dyn * (spec.flank ?? 1.5) * c.vy) / v; sumY += Y; sumM -= Y * (spec.tail ?? 0.3); } sumY += env.side ?? 0;   // the flat side and the tail fin of a car in a slide catch the wind and turn it back
    // Banking: the road pushes the car towards the low side; hills pull it back.
    const ax = sumX / mass - GR * sc, ay = (sumY / mass) * cb + press * sb; c.ax = sumX / mass; c.ay = sumY / mass; c.vx += (ax + c.vy * c.r) * h; c.vy += (ay - c.vx * c.r) * h; const damp = ctl.esp && v > 8 ? -(c.r - clamp((c.vx * Math.tan(c.steer)) / (spec.base * (1 + v * v * 0.0011)), -(spec.mu * press + dyn * cla / mass) / v, (spec.mu * press + dyn * cla / mass) / v)) * spec.inertia * 2.6 - Math.atan2(c.vy, Math.max(4, c.vx)) * -spec.inertia * 3 : 0; c.r += ((sumM + damp + (env.twist ?? 0)) / spec.inertia) * h;
    // Arcade driving: past a small angle the car is turned back the way it is going, so it slides a little and never comes round.
    if (ctl.esp > 1 && v > 12) c.r = clamp(c.r, -1.8, 1.8); if (ctl.esp > 1 && v > 5 && c.vx > 0) { const sl = Math.atan2(c.vy, c.vx), A0 = ctl.esp > 1.6 ? 0.07 : 0.12, over = Math.sign(sl) * Math.max(0, Math.abs(sl) - A0); if (over) { c.r += over * (ctl.esp > 1.6 ? 60 : 38) * h; c.r *= 1 - 5 * h; const t = Math.sign(sl) * Math.max(0, Math.abs(sl) - A0 - Math.abs(over) * (1 - 5 * h)); c.vx = Math.cos(t + Math.sign(sl) * A0) * hyp(c.vx, c.vy); c.vy = c.vx * Math.tan(t + Math.sign(sl) * A0); } }
    if (v < 1.2 && c.thr < 0.02) { c.vx *= 1 - 4 * h; c.vy *= 1 - 8 * h; c.r *= 1 - 8 * h; } if (Math.abs(c.vx) < 3) { c.vy *= 1 - 5 * h; c.r *= 1 - 3 * h; }
    c.bt += h * (((Tb * Math.abs(wr)) / 52000) * 42 - (c.bt - 60) * (0.05 + 0.0052 * v)); c.rpm += (clamp(slipping ? rpm : Math.max(spec.idle, rpmW), spec.idle, spec.red * 1.08) - c.rpm) * Math.min(1, h * (neutral ? 16 : 60));
    const s = Math.sin(b.psi), k = Math.cos(b.psi); b.x += (s * c.vx + k * c.vy) * h; b.z += (k * c.vx - s * c.vy) * h; b.psi += c.r * h;
  }
  // The engine runs hot behind other cars, with tape on the grille, or with a crumpled nose.
  const run = 78 + 34 * c.thr * (c.rpm / spec.red) + 24 * D.front + (1 - env.air) * 16; c.heat += (run / spec.cool ** 0.5 - c.heat) * dt * 0.02 * (c.vx < 15 && c.thr < 0.3 ? 0.4 : 1); c.hot = clamp((c.heat - 122) / 18, 0, 1); if (c.hot > 0.5) D.engine = Math.min(1, D.engine + dt * 0.004 * c.hot);
  // Grass and gravel stick to warm rubber and have to be driven off again.
  for (let i = 0; i < 4; i++) { const on = env[`on${i}`]; c[`p${i}`] = on === 'grass' || on === 'gravel' ? Math.min(1, c[`p${i}`] + v0 * dt / 12) : Math.max(0, c[`p${i}`] - (v0 * dt) / 420); }
  c.trail = c.steer - Math.atan2(c.vy + a * c.r, Math.max(6, c.vx));   // how far the front wheels point away from where they are going: what a driver feels in the wheel
  c.frontSide = sideT / SUB; c.slip = slide; c.spin = spinT; return c;
}
/** Wear for every joule of sliding: a set lasts about one real stint, which is a tank of fuel for the stock car. */
export const WEAR = { stock: 3.1e-8, grand: 4.4e-8 };

/** What a car leaves behind it in the air. dx: how far behind it the other car is, nose to tail; dy: how far to the side. Returns the share of drag and downforce lost there. */
export function wakeAt(spec, dx, dy) { if (dx < -1 || dx > 130) return 0; const w = 1.25 + Math.max(0, dx) * 0.028, side = Math.exp(-((dy / w) ** 2)), reach = spec.kind === 'grand' ? 34 : 42; return side * Math.exp(-Math.max(0, dx) / reach); }

/** The speed a car can carry through every part of a line, with room to brake: what the computers aim for and what the braking markers show. grip: how much of the tires to use. */
export function paceOf(spec, T, bend, { grip = 1, down = 1, wet = 0, tire = 'slick', fuel = 0.5, air = 1 } = {}) {
  const { n, ds, B, G } = T, m = spec.mass + spec.driver + spec.tank * fuel, v = new Float64Array(n), mu = spec.mu * grip * wetGrip(tire, wet) * TIRES[tire][1] * spec.hold, A = (0.5 * AIR * spec.cla * spec.air * down) / m, dragK = (0.5 * AIR * spec.cda * spec.air * air) / m;
  // More load, less grip for every kilo: worked out for the speed at hand.
  const muAt = (load) => mu * (1 - spec.loadLoss * 0.92 * Math.max(0, load - 1)), low = (i) => Math.sign(bend[i] || 1) * B[i];
  for (let i = 0; i < n; i++) { const k = Math.abs(bend[i]), b = low(i), cb = Math.cos(b), sb = Math.sin(b), j = (i + 1) % n, crest = (G[j] - G[(i - 1 + n) % n]) / (2 * ds); let lo = 4, hi = 125; for (let q = 0; q < 18; q++) { const u = (lo + hi) / 2, need = u * u * k * cb - GR * sb, press = GR * cb + u * u * k * sb + A * u * u + crest * u * u; if (need < muAt(press / GR) * skim(tire, wet, u) * press * 0.97) lo = u; else hi = u; } v[i] = lo; }
  const push = (u) => Math.min((spec.power * 0.92 + (spec.boost ? spec.boost.power * 0.62 : 0)) / Math.max(u, 9) / m, mu * (GR + A * u * u) * 0.6) - dragK * u * u - spec.roll * GR;
  const left = (i, u) => { const b = low(i), press = GR * Math.cos(b) + u * u * Math.abs(bend[i]) * Math.sin(b) + A * u * u, use = clamp((u * u * Math.abs(bend[i]) * Math.cos(b) - GR * Math.sin(b)) / (muAt(press / GR) * press), 0, 1); return Math.sqrt(1 - use * use) * muAt(press / GR) * press; };
  for (let r = 0; r < 2; r++) { for (let i = 0; i < n; i++) { const j = (i + 1) % n, u = v[i], acc = Math.min(push(u), left(i, u) * 0.85) - GR * G[i]; v[j] = Math.min(v[j], Math.sqrt(Math.max(9, u * u + 2 * acc * ds))); } for (let i = n - 1; i >= 0; i--) { const j = (i + 1) % n, u = v[j], dec = Math.min(left(j, u) * 0.82, (spec.brake / spec.radius) / m * 0.95) + dragK * u * u + GR * G[i]; v[i] = Math.min(v[i], Math.sqrt(u * u + 2 * Math.max(1, dec) * ds)); } }
  let t = 0; for (let i = 0; i < n; i++) t += ds / Math.max(3, v[i]); return { v, time: t };
}
void RAD;
