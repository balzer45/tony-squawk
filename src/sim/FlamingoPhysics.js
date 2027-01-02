// The car-as-flamingo model. No rendering, no DOM: runs in Node for tests.
// Heading psi: forward = (sin psi, cos psi) in xz. Positive yaw turns LEFT, so steer (+right) is negated.
import { clamp, lerp, damp, dampAngle, wrapAngle, smoothstep, DEG } from '../core/math.js';
import { FLY, overGap, sticky } from '../track/moments.js';
import { gained, groundOn, takeWay } from '../track/shortcut.js';
import { SURFACES, BURSTS, SLINGSHOT, PAD, LAUNCH, BASE, buildTuning } from './tuning.js';

export const NO_INPUT = Object.freeze({
  throttle: 0, brake: 0, steer: 0, pitch: 0, drift: false, boost: false, lookBack: false,
});

export function createFlamingo(id, opts = {}) {
  return {
    id, name: opts.name ?? `P${id + 1}`, T: buildTuning(opts.mods),
    x: 0, y: 0, z: 0, vx: 0, vz: 0, vy: 0, psi: 0, yawRate: 0,
    speed: 0, fwd: 0, slip: 0, steer: 0, throttle: 0, brake: 0,
    grounded: true, airTime: 0, pitch: 0, slope: 0,
    gear: 0, rpm: 0, shiftT: 0, stride: 0, cadence: 0,
    drift: { mode: 'none', dir: 0, charge: 0, tier: 0, held: false },
    boost: { t: 0, mul: 1, tier: 0 }, tank: 0.35, nitro: false,
    draft: { t: 0, active: false, target: -1 },
    fly: 0, rise: 0, riseV: 0, near: 0, settleT: 0, revT: 0, stuckT: 0, wrongT: 0,
    padT: 0, s: 0, d: 0, dist: 0, via: 0, surface: 'asphalt',
    stats: { topSpeed: 0, driftDist: 0, driftScore: 0, airTime: 0, wallHits: 0, resets: 0 },
    events: [],
  };
}

export function placeOnTrack(f, track, s, d) {
  const p = track.sample(s);
  f.x = p.x - Math.cos(p.psi) * d; f.z = p.z + Math.sin(p.psi) * d;
  f.s = ((s % track.L) + track.L) % track.L; f.d = d; f.y = track.heightAt(f.s, d); f.psi = p.psi;
  f.vx = f.vz = f.vy = f.yawRate = f.pitch = 0;
  f.grounded = true; f.airTime = 0; f.stuckT = 0; f.wrongT = 0; f.surface = track.surfaceAt(f.s, d);
  Object.assign(f.drift, { mode: 'none', dir: 0, charge: 0, tier: 0, over: false });
  Object.assign(f.boost, { t: 0, mul: 1, tier: 0 });
}

export function resetToTrack(f, track) {
  const h = overGap(track, f.s); if (h) { f.dist -= f.s - (h.a - 40); f.s = h.a - 40; } f.fly = 0; placeOnTrack(f, track, f.s, 0);   // never into a gap: back to the run-up
  f.stats.resets++;
  f.events.push({ type: 'reset' });
}

function startBoost(f, b, tier) {
  // A weaker burst never cuts a stronger one short.
  const mul = 1 + (b.mul - 1) * f.T.boostMul;
  f.boost.mul = f.boost.t > 0 ? Math.max(f.boost.mul, mul) : mul;
  f.boost.t = Math.max(f.boost.t, b.time);
  f.boost.tier = tier;
  f.tank = Math.min(f.T.tankMax, f.tank + b.tank);
  f.events.push({ type: 'boost', tier, name: b.name });
}

/** How fast the road falls away under a bird moving as it is now: 0 on the flat and uphill, below 0 on the way down. */
function groundRate(track, f) { const c = track.sample(f.s), g = (track.heightAt(f.s + 1.5, f.d) - track.heightAt(f.s - 1.5, f.d)) / 3; return clamp(g * (f.vx * Math.sin(c.psi) + f.vz * Math.cos(c.psi)), -FALL, 0); }
const FALL = 30;

/** Gravity in a jump. The stick flies the bird like an airplane: forward sends it down, back holds it up a little longer, both more so with better wings. */
const stickGravity = (T, nose, stick) => Math.max(0.3 * T.glideGravity, T.glideGravity * (1 - 0.4 * nose) + stick * T.airTurn * (stick > 0 ? 16 : 4));
/** Up and down on a big flight: rise is how far above its usual path a bird is. The room for it closes again before the far side, so nobody falls short of it. Past that the stick can only bring it down sooner. */
function climb(f, stick, track, ground, dt) {
  const T = f.T, fast = 3 * T.airReach, h = overGap(track, f.s), was = f.rise, v0 = f.riseV; let v = damp(v0, h ? -stick * fast : -Math.max(0, stick) * fast, 4 * T.airTurn, dt);
  if (h && !stick) v = damp(v0, clamp(-f.rise * 0.8, -fast, fast), 4 * T.airTurn, dt); let to = was + v * dt;
  if (h) { const room = Math.min(2.5 * T.airReach, 0.7 * fast * Math.max(0, (h.b - 5 - f.s) / Math.max(20, f.speed))); to = clamp(to, -Math.min(room, Math.max(0, f.y - was - ground - 4)), room); }
  f.rise = to; f.riseV = (to - was) / dt; f.vy += f.riseV - v0;
}

const torque = (rpm) => 0.7 + 0.3 * Math.sin(Math.PI * clamp(rpm, 0, 1));

export function stepFlamingo(f, inp, dt, track) {
  const T = f.T, D = f.drift;
  const surf = SURFACES[f.surface];
  const steer = clamp(inp.steer, -1, 1);
  f.steer = steer; f.throttle = inp.throttle; f.brake = inp.brake;
  const driftPressed = inp.drift && !D.held;
  D.held = !!inp.drift;

  let fx = Math.sin(f.psi), fz = Math.cos(f.psi);
  let v = Math.hypot(f.vx, f.vz);
  let u = f.vx * fx + f.vz * fz;

  // ---- virtual gearbox: cadence is the engine note, stride length is the gear ratio
  const ratio = Math.abs(u) / T.vMax;
  if (f.shiftT > 0) f.shiftT -= dt;
  else if (f.gear < 4 && ratio > T.gearTop[f.gear] * 0.96) {
    f.gear++; f.shiftT = T.shiftTime; f.events.push({ type: 'shift', gear: f.gear, up: true });
  } else if (f.gear > 0 && ratio < T.gearTop[f.gear - 1] * 0.82) {
    f.gear--; f.events.push({ type: 'shift', gear: f.gear, up: false });
  }
  f.rpm = clamp(ratio / T.gearTop[f.gear], 0, 1.3);
  f.cadence = v < 0.4 ? 0 : 2.4 + 4.2 * f.rpm;     // steps per second
  if (f.grounded && D.mode !== 'drift') {
    const before = Math.floor(f.stride);
    f.stride += f.cadence * dt;
    if (Math.floor(f.stride) !== before) f.events.push({ type: 'step', gear: f.gear, rpm: f.rpm });
  }

  // ---- drift state machine: NONE -> HOP -> DRIFT -> (burst) -> NONE
  if (D.mode === 'none' && driftPressed && f.grounded && u > 2) {
    D.mode = 'hop'; D.dir = Math.abs(steer) > 0.2 ? Math.sign(steer) : 0; D.charge = 0; D.tier = 0;
    f.grounded = false; f.airTime = 0; f.vy = (f.vy > 0 ? f.vy : groundRate(track, f)) + T.hopVel;   // the same little hop on every slope: on a downhill it follows the road down
    f.events.push({ type: 'hop' });
  } else if (D.mode === 'hop') {
    if (!D.dir && Math.abs(steer) > 0.2) D.dir = Math.sign(steer);
    if (f.grounded) {
      if (inp.drift && D.dir && v > T.driftMinSpeed) { D.mode = 'drift'; f.events.push({ type: 'driftStart' }); }
      else D.mode = 'none';
    }
  } else if (D.mode === 'drift') {
    const slow = v < T.driftMinSpeed * 0.8, off = f.airTime > 0.35;
    if (inp.drift && off && !slow) { D.mode = 'none'; D.over = true; }   // off the ground with the button down: the drift goes on where it was as soon as there is road again
    else if (!inp.drift || slow) {
      if (D.tier > 0) startBoost(f, BURSTS[D.tier], D.tier);
      f.events.push({ type: 'driftEnd', tier: D.tier }); f.settleT = 0.2;
      D.mode = 'none'; D.charge = 0; D.tier = 0;
    }
  }
  if (D.over) {
    if (!inp.drift || f.fly) { if (D.tier > 0 && !f.fly) startBoost(f, BURSTS[D.tier], D.tier); f.events.push({ type: 'driftEnd', tier: f.fly ? 0 : D.tier }); D.over = false; D.charge = 0; D.tier = 0; }
    else if (f.grounded) { D.over = false; if (v > T.driftMinSpeed) D.mode = 'drift'; else { D.charge = 0; D.tier = 0; f.events.push({ type: 'driftEnd', tier: 0 }); } }
  }
  const drifting = D.mode === 'drift';

  // ---- nitro tank (Cross) and timed bursts
  const wasNitro = f.nitro;
  f.nitro = !!inp.boost && f.tank > (wasNitro ? 0 : 0.08) && u > 0;
  if (f.nitro) {
    f.tank = Math.max(0, f.tank - T.nitroBurn * dt);
    if (!wasNitro) f.events.push({ type: 'nitro' });
  }
  if (f.boost.t > 0) { f.boost.t -= dt; if (f.boost.t <= 0) { f.boost.t = 0; f.boost.mul = 1; } }
  const boostMul = Math.max(f.boost.t > 0 ? f.boost.mul : 1, f.nitro ? 1 + (T.nitroMul - 1) * T.boostMul : 1);
  f.boosting = boostMul > 1;

  // ---- longitudinal acceleration
  const offroad = surf.offroad ? 1 / T.offroad : 1;
  let a = 0;
  if (f.grounded) {
    const cut = f.shiftT > 0 ? 0.45 : 1;
    a += inp.throttle * T.gearAccel[f.gear] * T.accelMul * torque(f.rpm) * cut;
    if (inp.throttle < 0.05 && u > 0) a -= Math.min(T.coast, u / dt);
  }
  if (f.boosting) a += clamp((T.vMax * boostMul - u) * 3, 0, 20);
  const surfDrag = !f.grounded || (surf.boostImmune && f.boosting) ? 0 : surf.drag * offroad;
  const bumpLoss = f.grounded ? surf.rough * T.roughness * 0.02 : 0;
  a -= T.dragK * u * Math.abs(u) * (f.draft.active ? T.draftDrag : 1) + (T.roll + surfDrag + bumpLoss) * u;
  if (inp.brake > 0.02) {
    if (u > 0.4) {
      const dig = f.grounded ? T.brake * (0.5 + 0.5 * surf.grip) : 0;
      a -= Math.min(u / dt, inp.brake * (dig + T.wingDrag * u * u));  // heels + flared wings
      f.revT = 0;
    } else if (f.grounded && (f.revT += dt) > 0.15) {
      a = u > -T.reverseMax * inp.brake ? -14 : 0;                     // backwards shuffle
    }
  } else f.revT = 0;
  if (f.grounded) a -= T.gravity * 0.35 * Math.sin(f.slope);           // hills matter, gently

  // ---- lateral
  const down = 1 + T.downforce * ratio * ratio;
  if (drifting && f.grounded) {
    // Velocity direction follows a commanded arc; the body is held at a slip angle inside it.
    const t = (steer * D.dir + 1) / 2;                                 // 0 = countersteer, 1 = full lock
    let th = Math.atan2(f.vx, f.vz);
    const ac = T.driftGrip * surf.drift * down * lerp(T.driftWide, 1, t);
    const w = Math.min(ac / Math.max(v, 1), T.driftYawMax);
    th -= D.dir * w * dt;
    v = Math.max(0, v + (a - lerp(T.driftScrub[0], T.driftScrub[1], t)) * dt);
    f.vx = Math.sin(th) * v; f.vz = Math.cos(th) * v;
    const before = f.psi;
    f.psi = dampAngle(f.psi, th - D.dir * lerp(0.35, 0.62, t), 9, dt);
    f.yawRate = wrapAngle(f.psi - before) / dt;
    f.slip = wrapAngle(th - f.psi);
    // Charge: steeper slip charges faster, so tight lines are rewarded.
    D.charge += dt * T.driftChargeRate * (0.6 + 0.8 * clamp(Math.abs(f.slip) / 0.62, 0, 1));
    const tier = T.driftTiers.reduce((n, x) => n + (D.charge >= x ? 1 : 0), 0);
    if (tier > D.tier) { D.tier = tier; f.events.push({ type: 'driftTier', tier }); }
    f.stats.driftDist += v * dt;
    f.stats.driftScore += v * Math.abs(f.slip) * (1 + tier) * dt;
  } else if (f.grounded) {
    const uAbs = Math.abs(u), mu = T.grip * surf.grip * down;
    // Assist: ease off lock that would deepen a slide, but never weaken countersteer.
    const slipNow = steer * f.slip > 0 ? Math.abs(f.slip) : 0;
    if (f.settleT > 0) { f.settleT -= dt; f.psi = dampAngle(f.psi, Math.atan2(f.vx, f.vz), 5, dt); }   // the nose swings back to the line of travel after a drift
    const cap = Math.min(uAbs / T.minRadius, (0.97 * mu) / Math.max(uAbs, 1)) * (1 - 0.8 * smoothstep(14 * DEG, 32 * DEG, slipNow));
    f.yawRate = damp(f.yawRate, -steer * cap * (u < -0.2 ? -1 : 1), T.yawRate, dt);
    f.psi += f.yawRate * dt;
    fx = Math.sin(f.psi); fz = Math.cos(f.psi);
    const rx = -fz, rz = fx;
    u = f.vx * fx + f.vz * fz;
    const w = f.vx * rx + f.vz * rz;
    f.slip = Math.abs(u) + Math.abs(w) < 1 ? 0 : Math.atan2(w, Math.abs(u)) * -1;
    const lat = mu * Math.sin(T.magicC * Math.atan(T.magicB * Math.abs(f.slip)));
    const w1 = Math.sign(w) * Math.max(0, Math.abs(w) - (lat + 1) * dt);
    u = Math.sign(u || 1) * Math.sqrt(u * u + (w * w - w1 * w1) * T.slideRetain) + a * dt;
    f.vx = fx * u + rx * w1; f.vz = fz * u + rz * w1;
  } else {
    // Airborne: wings give a little authority over heading and path.
    let turn = -steer * (D.mode === 'hop' ? 1.1 : T.airTurn) * dt;
    if (!f.fly && D.mode !== 'hop' && turn * wrapAngle(track.sample(f.s).psi - Math.atan2(f.vx, f.vz)) > 0) turn *= 1 + 0.6 * clamp(T.airTurn / BASE.airTurn - 1, 0, 1);   // steering back in line with the road: what good wings help with most
    if (f.fly) { const c = track.sample(f.s + 12), room = Math.max(Math.abs(f.d), c.half + track.shoulder - 2.8), to = clamp(f.d * (steer * f.d > 0 ? lerp(0.9, 1, Math.abs(steer)) : 0.9) + steer * T.airReach, -room, room); turn = wrapAngle(Math.atan2(c.x - Math.cos(c.psi) * to - f.x, c.z + Math.sin(c.psi) * to - f.z) - Math.atan2(f.vx, f.vz)) * Math.min(1, 4 * T.airTurn * dt); f.psi = dampAngle(f.psi, Math.atan2(f.vx, f.vz), 3, dt); }   // a long flight follows the road below by itself, on whichever side of it the stick asks for, and never into its edge
    f.psi += turn;
    const th = Math.atan2(f.vx, f.vz) + turn;
    v = f.fly ? damp(v, clamp(v, FLY.v * FLY.lo, FLY.v * FLY.hi), 5, dt) : Math.max(0, v + (a + (f.airTime > 0.15 ? -4 * f.pitch : 0)) * dt); if (f.fly) v = Math.max(v, FLY.v * FLY.lo);
    f.vx = Math.sin(th) * v; f.vz = Math.cos(th) * v;
  }

  // ---- integrate and find ourselves on the spline
  f.x += f.vx * dt; f.z += f.vz * dt;
  const sPrev = f.s;
  track.project(f.x, f.z, f);
  let ds = f.s - sPrev;
  if (ds > track.L / 2) ds -= track.L; else if (ds < -track.L / 2) ds += track.L;
  if (track.cuts || track.main) { const was = track; track = takeWay(f, was); f.dist += gained(was, sPrev, track, f.s); } else f.dist += ds;   // on a road with a shortcut: which of the two is it on now?

  // ---- barriers
  const c = track.sample(f.s);
  const rx = -Math.cos(c.psi), rz = Math.sin(c.psi);
  const limit = c.half + track.shoulder - 0.7;
  if (Math.abs(f.d) > limit) {
    const side = Math.sign(f.d), push = limit - Math.abs(f.d);
    f.x += rx * side * push; f.z += rz * side * push; f.d = side * limit;
    const out = (f.vx * rx + f.vz * rz) * side;
    if (out > 0) {
      f.vx -= rx * side * out * 1.3; f.vz -= rz * side * out * 1.3;
      const keep = 1 - Math.min(0.35, out * 0.014);
      f.vx *= keep; f.vz *= keep;
      if (out > 3) {
        f.stats.wallHits++; f.events.push({ type: 'wall', force: clamp(out / 25, 0.15, 1), side });
        if (D.mode === 'drift') { D.mode = 'none'; D.over = false; D.charge = 0; D.tier = 0; f.events.push({ type: 'driftEnd', tier: 0 }); }
      } else f.events.push({ type: 'scrape', side });
      const along = Math.cos(f.psi - c.psi) >= 0 ? c.psi : c.psi + Math.PI;
      f.psi = dampAngle(f.psi, along, 6, dt);
    }
  }

  // ---- split-route island: slide off whichever side is nearer; a nose-on hit costs speed
  const isle = track.islandAt?.(f.s);
  if (isle && f.y - c.y < 2.6) {
    const off = f.d - isle.d, gap = isle.w + 0.75 - Math.abs(off);
    if (gap > 0 && isle.w > 0.05) {
      const side = off >= 0 ? 1 : -1, into = -(f.vx * rx + f.vz * rz) * side;
      f.x += rx * side * gap; f.z += rz * side * gap; f.d += side * gap;
      if (into > 0) { f.vx += rx * side * into * 1.25; f.vz += rz * side * into * 1.25; }
      const hit = Math.max(into, gap > 0.5 ? 14 : 0);
      if (hit > 3) { const keep = 1 - Math.min(0.3, hit * 0.014); f.vx *= keep; f.vz *= keep; f.stats.wallHits++; f.events.push({ type: 'wall', force: clamp(hit / 25, 0.15, 1), side: -side }); }
    }
  }
  if (f.padT > 0) f.padT -= dt;
  else if (f.grounded && track.pads) for (const q of track.pads) if (Math.abs(f.s - q.s) < 3 && Math.abs(f.d - q.d) < 2.1) { startBoost(f, PAD, 2); f.padT = 1; break; }

  // ---- suspension, jumps, wing-glide
  const hG = track.heightAt(f.s, f.d);
  const along = Math.cos(f.psi - c.psi);
  const stuck = track.moments ? sticky(track, f.s) : false, slope = Math.atan((track.heightAt(f.s + 1.5, f.d) - track.heightAt(f.s - 1.5, f.d)) / 3) * along;
  if (f.grounded) {
    const yb = f.y + f.vy * dt - 0.5 * T.gravity * dt * dt;
    if (yb > hG + 0.02 && !stuck) {
      f.grounded = false; f.airTime = 0; f.pitch = f.slope; f.y = yb; f.vy -= T.gravity * dt;
      f.events.push({ type: 'launch' });
    } else {
      f.vy = clamp((hG - f.y) / dt, -FALL, 12); f.y = hG;
      f.slope = Math.abs(slope) < (stuck ? 1.2 : 0.4) ? damp(f.slope, slope, 14, dt) : f.slope;
      f.pitch = f.slope;
    }
  } else {
    f.airTime += dt;
    const gliding = f.airTime > 0.15 && D.mode !== 'hop';
    if (f.fly) { climb(f, clamp(inp.pitch, -1, 1), track, c.y, dt); f.pitch = damp(f.pitch, clamp(f.vy * 0.022, -0.75, 0.7), 5, dt); f.stats.airTime += dt; } else if (gliding) {
      // The nose floats up on its own; ease forward to match the ground and stick the landing. A dive levels out close above the ground: no stumble, but only easing off makes it a clean landing.
      f.pitch = Math.abs(inp.pitch) > 0.15
        ? clamp(f.pitch - inp.pitch * 2.2 * Math.sqrt(T.airTurn / BASE.airTurn) * dt, -0.7, 0.7)
        : f.pitch + clamp(0.35 - f.pitch, -0.6 * dt, 0.6 * dt);
      f.stats.airTime += dt;
    }
    if (gliding && !f.fly && inp.pitch > 0.15) { const near = (f.y - hG) / Math.max(1, -f.vy), low = lerp(slope - 0.3, -0.7, smoothstep(0.1, 0.4, near)); if (f.pitch < low) f.pitch = Math.min(low, f.pitch + 5 * dt); }
    f.vy -= (f.fly ? FLY.g : gliding ? stickGravity(T, f.pitch, clamp(inp.pitch, -1, 1)) : T.gravity) * dt;
    f.y += f.vy * dt;
    if (f.y <= hG) {
      const fall = groundRate(track, f), impact = Math.max(0, fall - f.vy);   // on a downhill the ground is falling too: land on it, do not bounce off it
      f.y = hG; f.vy = fall; f.grounded = true;
      if (f.fly) { f.fly = 0; f.pitch = slope; f.tank = Math.min(T.tankMax, f.tank + 0.1); startBoost(f, LAUNCH, 2); f.events.push({ type: 'land', grade: 'clean', force: 1, big: true }); }
      else if (f.airTime > 0.35 && D.mode !== 'hop' && !D.over) {
        const err = Math.abs(f.pitch - slope);
        const grade = err < 12 * DEG ? 'clean' : err > 34 * DEG ? 'stumble' : 'ok';
        const heavy = clamp((impact - 9) * 0.012, 0, 0.12) * T.landingLoss;
        const k = grade === 'clean' ? 1.05 : grade === 'stumble' ? 1 - 0.18 * T.landingLoss : 1 - heavy;
        f.vx *= k; f.vz *= k;
        if (grade === 'clean') f.tank = Math.min(T.tankMax, f.tank + 0.06);
        f.events.push({ type: 'land', grade, force: clamp(impact / 14, 0.2, 1) });
      }
      f.slope = slope; f.airTime = 0;
    }
  }
  f.surface = track.cuts || track.main ? groundOn(track, f) : track.surfaceAt(f.s, f.d);

  // ---- bookkeeping
  f.speed = Math.hypot(f.vx, f.vz);
  f.fwd = f.vx * Math.sin(f.psi) + f.vz * Math.cos(f.psi);
  f.stats.topSpeed = Math.max(f.stats.topSpeed, f.speed);
  const vAlong = f.vx * Math.sin(c.psi) + f.vz * Math.cos(c.psi);
  f.wrongT = vAlong < -4 ? f.wrongT + dt : 0;
}

export function erupt(f, type = 'geyser') {
  f.grounded = false; f.airTime = 0.16; f.vy = 9.5; f.vx *= 0.88; f.vz *= 0.88; f.pitch = f.slope;
  Object.assign(f.drift, { mode: 'none', charge: 0, tier: 0, over: false });
  f.events.push({ type });
}
/** Thrown forward and up by a launcher: no speed lost, wings open at once. */
export function fling(f, v) { f.grounded = false; f.airTime = 0.16; f.vy = v; f.pitch = f.slope + 0.2; Object.assign(f.drift, { mode: 'none', charge: 0, tier: 0, over: false }); startBoost(f, LAUNCH, 2); }
/** Off the lip of a giant moment: always hard enough to reach the far side, whatever speed the bird came at. */
export function soar(f, v0, track) { const c = track.sample(f.s), v = Math.max(FLY.v * FLY.lo, Math.min(FLY.v * FLY.hi, f.speed)); f.grounded = false; f.airTime = 0.16; f.fly = 1; f.rise = f.riseV = 0; f.vy = v0; f.y = Math.max(f.y, c.y); f.vx = Math.sin(c.psi) * v; f.vz = Math.cos(c.psi) * v; f.speed = v; f.psi = c.psi; f.boost.t = 0; f.boost.mul = 1; Object.assign(f.drift, { mode: 'none', charge: 0, tier: 0, over: false }); f.events.push({ type: 'soar' }); }
export const geyserState = (g, time) => { const t = (((time + g.phase) % g.period) + g.period) % g.period; return t < 1.1 ? 'erupt' : t > g.period - 0.9 ? 'warn' : 'idle'; };

/** Slipstream: sit in the wake for draftTime, then pull out for a slingshot. */
export function stepDraft(f, others, dt) {
  const T = f.T, fx = Math.sin(f.psi), fz = Math.cos(f.psi);
  let target = -1;
  if (f.fwd > 18) for (const o of others) {
    if (o === f || o.fwd < 14) continue;
    const dx = o.x - f.x, dz = o.z - f.z;
    const ahead = dx * fx + dz * fz, side = Math.abs(dz * fx - dx * fz);
    const aligned = Math.cos(o.psi - f.psi) > 0.88;
    if (ahead > T.draftMin && ahead < T.draftMax && side < T.draftWidth && aligned) { target = o.id; break; }
  }
  const d = f.draft;
  if (target >= 0) {
    d.t = Math.min(d.t + dt, T.draftTime + 1.5); d.target = target;
    if (!d.active && d.t >= T.draftTime) { d.active = true; f.events.push({ type: 'draft' }); }
    if (d.active) f.tank = Math.min(T.tankMax, f.tank + 0.05 * dt);
  } else {
    if (d.active) startBoost(f, SLINGSHOT, 0);
    d.active = false; d.target = -1; d.t = Math.max(0, d.t - 3 * dt);
  }
}

export function collide(a, b) {
  const dx = b.x - a.x, dz = b.z - a.z, dist = Math.hypot(dx, dz), R = 1.7;
  if (dist >= R || Math.abs(a.y - b.y) > 2) return;
  const nx = dist > 1e-4 ? dx / dist : 1, nz = dist > 1e-4 ? dz / dist : 0, push = (R - dist) / 2;
  a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
  const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
  if (rel <= 0) return;
  const j = rel * 0.7;
  a.vx -= nx * j; a.vz -= nz * j; b.vx += nx * j; b.vz += nz * j;
  if (rel > 1.5) {
    const force = clamp(rel / 15, 0.15, 1);
    a.events.push({ type: 'bump', force }); b.events.push({ type: 'bump', force });
  }
}
