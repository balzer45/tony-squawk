// Spline-following rival. Decides at its reaction rate, then holds that decision between thoughts.
import { clamp, wrapAngle, lerp, mod } from '../core/math.js';
import { SURFACES } from './tuning.js';
import { makeRng } from '../core/rng.js';
import { geyserState } from './FlamingoPhysics.js';
import { dodge } from '../track/wonders.js';
import { takeCover } from '../track/war.js';
import { snowLane } from '../track/yeti.js';
import { roadOf, together } from '../track/tour.js';
import { cutAhead, spotOn } from '../track/shortcut.js';

export class AIDriver {
  constructor(arch, level, key) {
    this.a = arch; this.l = { drift: 1, ...level }; this.rng = makeRng(`ai/${key}`);
    this.lane = this.rng.range(-0.45, 0.45); this.phase = this.rng.range(0, 6);
    this.next = 0; this.out = { throttle: 0, brake: 0, steer: 0, pitch: 0, drift: false, boost: false };
    this.coolT = 0; this.choice = new Map(); this.stuck = 0; this.rattle = 0; this.spotted = null; this.tierGoal = 3; this.launch = this.rng.range(0, 0.35);
  }

  /** Honked at from close range: lose the line for a moment. */
  startle() { this.rattle = 0.9; }

  control(f, sim, dt) {
    this.rattle = Math.max(0, this.rattle - dt); this.coolT = f.drift.mode === 'none' ? Math.max(0, this.coolT - dt) : lerp(0.6, 0.15, this.l.drift);
    this.stuck = f.speed < 3 && sim.time > 2 ? this.stuck + dt : 0;
    const reset = this.stuck > 2.5 || f.wrongT > 2;
    if (reset) this.stuck = 0;
    if ((this.next -= dt) <= 0) { this.next = this.l.reaction * (0.5 + 0.5 * this.rng.next()) * 0.6; this.think(f, sim); }
    // Reflexes run every step: air pitch and steering damping do not wait for a decision.
    this.out.pitch = f.pitch > f.slope + 0.05 ? 1 : 0;
    this.out.throttle = sim.time < this.launch ? 0 : this.gas;
    this.out.reset = reset;
    return this.out;
  }

  /** Does it take the shortcut this lap? The bolder the bird, the likelier. */
  shortcut(f) { const key = `cut/${f.lap}`; if (!this.choice.has(key)) this.choice.set(key, this.rng.chance(0.2 + 0.6 * this.a.risk)); return this.choice.get(key); }

  /** Can the road ahead be taken without drifting, at the speed a boost will bring? */
  easesOff(f, track, side, v, grip) {
    for (let s = v * 0.2; s < v * 1.5; s += 5) if (side * track.sample(f.s + s).kappa * v * v > grip * (0.8 + s * 0.006)) return false;
    return true;
  }

  /** Seconds a drift toward the inside (side = sign of the bend) could last before it runs out of road, looking 130 m ahead. */
  holdTime(f, track, side, lo, hi, surf) {
    const T = f.T, v = Math.max(f.speed, 4), wide = (T.driftGrip * surf.drift * T.driftWide) / (v * v), tight = (T.driftGrip * surf.drift) / (v * v), ds = 5;
    const inner = side > 0 ? -lo : hi, outer = side > 0 ? -hi : lo; let e = -side * f.d, phi = side * wrapAngle(Math.atan2(f.vx, f.vz) - track.sample(f.s).psi), s = 0;
    const swing = (v * v) / (1.5 * T.grip * surf.grip); let y0 = track.sample(f.s - ds).y, y1 = track.sample(f.s).y;      // room to straighten up afterwards
    const jump = (track.ramps ?? []).reduce((n, r) => { const g = mod(r.s1 - f.s, track.L), long = r.s1 - r.s0; return Math.min(n, Math.max(0, g - long)); }, 130);
    for (; s < jump; s += ds) {
      const k = side * track.sample(f.s + s).kappa; if (k < -0.004) { s = Math.max(0, s - v * 0.45); break; }   // done and straight before the road turns back
      phi += (clamp(k - phi * 0.09, wide, tight) - k) * ds; e += phi * ds;
      const y = track.sample(f.s + s + ds).y; if ((y - 2 * y1 + y0) * v * v < -T.gravity * 0.9 * ds * ds) break;   // a crest this sharp throws a bird into the air
      y0 = y1; y1 = y;
      if (e + phi * Math.max(0, phi) * swing > inner || (e < outer - 1 && f.drift.mode === 'none')) break;
    }
    return s / v;
  }

  think(me, sim) {
    let track = roadOf(sim.track, me), f = me; const cut = cutAhead(track, me.s);
    // ---- a shortcut ahead: decide once per lap, then look down that road instead. Up to the mouth the two are one.
    if (cut && this.shortcut(me)) { f = Object.create(me); track = cut.road; if (me.s > cut.s0) Object.assign(f, spotOn(track, me.x, me.z, cut.s0, cut.a + 8)); }
    const A = this.a, Lv = this.l, T = f.T, v = Math.max(f.speed, 4), o = this.out;
    const q = track.splits.find((x) => { const g = mod(x.s0 - f.s, track.L); return g < 90 || (f.s > x.s0 - 5 && f.s < x.s1); });
    const inside = q && f.s > q.s0 - 12 && f.s < q.s1;
    // ---- racing line: swing wide before the bend, clip the inside, unwind.
    const here = Math.abs(track.sample(f.s + v * 0.3).kappa);
    const la = inside ? 5 + v * 0.26 : (7 + v * 0.42) / (1 + here * 14), p = track.sample(f.s + la), room = p.half - 2.2;
    const bend = clamp(p.kappa * 55, -1, 1), after = clamp(track.sample(f.s + la + v * 1.1).kappa * 55, -1, 1);
    let d = -(bend - 0.45 * after * (1 - Math.abs(bend))) * room * A.line + this.lane * room * (1 - Math.abs(bend)) * 0.8;
    d += Math.sin(sim.time * 0.9 + this.phase) * Lv.wobble * 0.7 + (this.rattle > 0 ? Math.sin(sim.time * 14) * 4 : 0);

    // ---- split routes: decide once per lap, then commit
    if (q) {
      const key = `${q.s0}/${f.leg ?? f.lap}`;
      if (!this.choice.has(key)) this.choice.set(key, this.rng.chance(A.risk * 0.8));
      const wide = (Math.abs(q.d) - q.w + 13.5) / 2 - Math.abs(q.d) + q.w;   // half the room on the open side
      d = this.choice.get(key) ? q.side * (13.5 - q.alley / 2) : clamp(d, ...(q.side > 0 ? [-11, q.d - q.w - 1.6] : [q.d + q.w + 1.6, 11]));
      if (!this.choice.get(key) && wide < 1) d = -q.side * 4;
    }

    // ---- traffic: tuck in behind when hunting a tow, otherwise move to the freer side
    let tow = null;
    for (const r of sim.racers) {
      if (r === me || r.out || !together(r, f) || (r.via !== f.via && track.main && r.s > cut?.s0)) continue;
      let gap = r.s - f.s; if (gap > track.L / 2) gap -= track.L; else if (gap < -track.L / 2) gap += track.L;
      if (gap < 0.5 || gap > 34) continue;
      const lastLap = f.lap >= sim.laps && !(f.leg < sim.track.legs?.length - 1);
      if (A.draft > 0.8 && !lastLap && gap > 4 && !q && Math.abs(bend) < 0.5) { tow = r; continue; }
      const closing = f.speed - r.speed;
      if (gap < 5 + Math.max(0, closing) * 1.1 && Math.abs(r.d - d) < 2.3 && !q) {
        const left = r.d + p.half, right = p.half - r.d;
        d = r.d + (right > left ? 1 : -1) * lerp(3.1, 2.0, A.shove);
      }
    }
    if (tow) d = tow.d;
    for (const g of track.geysers) { const gap = mod(g.s - f.s, track.L); if (gap < 40 && Math.abs(g.d - d) < 3.4 && geyserState(g, sim.time + gap / v) !== 'idle') d = g.d + (g.d > 0 ? -4 : 4); }
    for (const g of track.patches) { const gap = mod(g.s - f.s, track.L); if (gap < 45 && !q && Math.abs(g.d - d) < g.b + 0.6) d = g.d + (g.d > 0 ? -1 : 1) * (g.b + 1.2); }
    if (!q) { d = clamp(d, -room, room); d = dodge(track, f.s, d, v, sim.time) ?? d; d = takeCover(track, f.s, d, v, sim.time, room) ?? d; if (sim.yetis?.length) d = snowLane(track, sim.yetis, f.leg ?? 0, f.s, d, v, sim.time, room, (b) => { const key = `snow/${b.n}`; if (!this.choice.has(key)) this.choice.set(key, this.rng.chance(0.95 - 0.35 * (this.l.wobble ?? 0.5))); return this.choice.get(key); }) ?? d; }

    // Aiming at a point on a curve cuts the chord; push the target out by the sagitta so the path, not the aim point, meets the apex.
    d += p.kappa * la * la * 0.125 * (inside ? 1 : 0.8);
    if (!q) d = clamp(d, -room, room);

    // ---- pure pursuit
    const tx = p.x - Math.cos(p.psi) * d, tz = p.z + Math.sin(p.psi) * d;
    const alpha = wrapAngle(Math.atan2(tx - f.x, tz - f.z) - (f.drift.mode === 'drift' ? Math.atan2(f.vx, f.vz) : f.psi));
    const wanted = (2 * v * Math.sin(alpha)) / Math.max(4, Math.hypot(tx - f.x, tz - f.z));
    const surf = SURFACES[f.surface];

    // ---- braking zones. Drifters carry more speed because a drift turns tighter.
    const canDrift = A.drift > 0.2 && surf.drift > 0.65;
    const slow = f.boost.t > 0.25 ? 0.3 : 0.55;      // a burst pushes almost as hard as the feet can brake
    let vOk = Infinity;
    for (let s = 0; s < 96; s += 6) {
      const k = track.sample(f.s + s), g = SURFACES[track.surfaceAt(f.s + s, f.d)], lat = T.grip * g.grip * (1 + T.downforce * 0.6);
      const R = 1 / Math.max(1e-4, Math.abs(k.kappa)), at = mod(f.s + s, track.L), alley = q && at > q.s0 - 10 && at < q.s1 && this.choice.get(`${q.s0}/${f.leg ?? f.lap}`);
      const line = alley ? Math.max(12, R - Math.abs(q.d) - 4) * 0.92 : q ? R : R + k.half * 0.3 * A.line;      // cutting the apex opens the radius
      const vc2 = lat * Lv.corner * A.corner * line * (canDrift ? 1 + 0.12 * A.drift : 1);
      vOk = Math.min(vOk, Math.sqrt(vc2 + 2 * T.brake * slow * s));
    }

    // ---- balance: a few percent of throttle and cornering, never position. Neutral within 25 m of the nearest player.
    const lead = sim.humanLead ? f.dist - sim.humanLead() : 0;
    const ease = clamp((Math.abs(lead) - 25) / 150, 0, 1) * Math.sign(lead);
    vOk *= 1 - 0.03 * ease;
    const vTop = T.vMax * Lv.pace * A.straight * (1 - (ease > 0 ? 0.05 : 0.02) * ease);
    this.gas = v < vOk && (v < vTop || f.boosting) ? 1 : v < vOk ? 0.45 : 0; if (this.rattle > 1 && v > 14) this.gas = 0;   // a nemesis hit in the weak spot
    o.brake = v > vOk + 1.5 ? clamp((v - vOk) / 6, 0.2, 1) : 0;

    // ---- drift: slide whenever the road lets you hold it long enough to earn a boost, let go when the next boost is out of reach
    const D = f.drift, k0 = track.sample(f.s + 8).kappa, near = track.sample(f.s + v * 0.45).kappa, side = D.mode === 'drift' ? -D.dir : Math.sign(near) || 1, dir = -side;
    const [lo, hi] = q ? (this.choice.get(`${q.s0}/${f.leg ?? f.lap}`) ? [0, 0] : q.side > 0 ? [-12, q.d - q.w - 1] : [q.d + q.w + 1, 12]) : [-p.half + 1.4, p.half - 1.4];
    const hold = hi - lo > 6 ? this.holdTime(f, track, side, lo, hi, surf) : 0, rate = 1.15 * T.driftChargeRate, reach = D.charge + hold * rate;
    if (D.mode === 'drift') {
      const need = -D.dir * wanted * v, t = (need / (T.driftGrip * surf.drift) - T.driftWide) / (1 - T.driftWide);
      o.steer = D.dir * clamp(2 * t - 1, -1, 1);
      const goal = T.driftTiers[D.tier] ?? Infinity, more = D.tier < this.tierGoal && reach > goal + 0.12, eased = this.easesOff(f, track, side, v + 7, T.grip * surf.grip), deep = -side * f.d > (side > 0 ? -lo : hi) + 1.5;
      o.drift = !deep && (!eased || (hold > 0.12 && (more || (D.tier === 0 && reach > goal - 0.1))));
      if (v < vOk + 5) o.brake = Math.min(o.brake, 0.3);
    } else {
      const cap = Math.min(v / T.minRadius, (0.97 * T.grip * surf.grip) / v);
      o.steer = clamp(-wanted / cap, -1, 1);
      const bendy = side * (near + track.sample(f.s + v * 0.8).kappa) * 0.5 * v * v, worth = !!canDrift && f.grounded && v > T.driftMinSpeed * 1.35 && v < vOk + 4 && bendy > T.driftGrip * T.driftWide * (0.62 - (A.eager ?? 0)) && (hold - 0.3) * rate > T.driftTiers[0] + 0.1;
      // One decision per bend: the better the league, the fewer chances go begging and the longer they hold on.
      if (!worth) this.spotted = null; else if (this.spotted === null) { this.spotted = this.rng.chance(clamp(Lv.drift + (A.drift - 0.4) * 0.5, 0, 1)); this.tierGoal = this.rng.chance(Lv.drift) ? 3 : this.rng.chance(0.5) ? 2 : 1; }
      if (!o.drift) o.drift = D.mode === 'none' && this.coolT <= 0 && !!this.spotted;
      else if (D.mode === 'none') o.drift = false;
      if (D.mode === 'hop' || o.drift) { const s = (D.mode === 'hop' && D.dir) || dir; o.steer = s * clamp(s * -wanted / 1.1, 0.25, 1); }
    }

    // ---- nitro
    const straight = Math.abs(track.sample(f.s + 25).kappa) < 0.005 && Math.abs(track.sample(f.s + 60).kappa) < 0.007;
    const final = f.lap >= sim.laps && !(f.leg < sim.track.legs?.length - 1);
    const wants = { always: f.tank > 0.35, straight: f.tank > 0.5, exit: f.tank > 0.3 && Math.abs(k0) > 0.003, final: final || f.tank > 0.95 }[A.nitro];
    o.boost = straight && vOk > v + 4 && (o.boost ? f.tank > 0.02 : wants);
  }
}
