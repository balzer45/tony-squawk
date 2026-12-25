// What the triggers of a DualSense feel like in each game. Reads the simulation, changes nothing, and returns [left, right] effects from dualsense.js.
import { clamp } from '../core/math.js';
import { FX } from './dualsense.js';

/** Forces come in steps, so a slowly changing number does not send a message every frame. */
const step = (v) => Math.round(v * 2) / 2;

/** Racing: the brake stiffens with speed and chatters when it bites, the throttle has a spring in it and kicks when a gear goes in. */
export function raceFeel(f, inp) {
  const v = clamp(f.speed / 55, 0, 1), air = !f.grounded && f.airTime > 0.12, brake = inp?.brake ?? 0;
  const left = air ? FX.off() : brake > 0.55 && f.speed > 14 ? FX.buzz(3, 2 + step(3 * v), 22) : FX.push(1, 1 + step(2 * v), 3 + step(4 * v));
  const right = f.shiftT > 0 ? FX.push(0, 7) : air ? FX.off() : f.boosting ? FX.buzz(4, 3, 46) : f.drift?.mode === 'drift' ? FX.buzz(5, 1 + (f.drift.tier ?? 0), 24) : FX.push(3, 1, 3);
  return [left, right];
}
/** Guns: a clean break for the ones that fire once, a hammering for the ones that do not, nothing at all when empty. */
export function gunFeel(b, G, firing) {
  const heavy = clamp(G.kick * 130, 1, 8), n = b.ammo?.[b.gun] ?? 1, left = FX.push(3, G.scope ? 4 : 2, G.scope ? 6 : 3); if (b.out) return [FX.off(), FX.off()]; if (G.melee) return [FX.off(), FX.snap(2, 4, 3)]; if (b.load > 0) return [left, FX.push(6, 1)]; if (n <= 0) return [left, FX.off()];
  return [left, G.auto || G.burst ? (firing ? FX.buzz(3, 2 + step(heavy * 0.7), 1 / G.every) : FX.push(3, 3, 4)) : FX.snap(3, G.scope ? 7 : 5, 3 + heavy * 0.6)];
}
/** Sprinting: loose with a full breath, stiffer as it runs out, and a wall when it is gone. */
export const breathFeel = (b) => (b.blown ? FX.push(1, 8) : FX.push(2, 1 + step((1 - b.wind) * 3), 2 + step((1 - b.wind) * 5)));
/** Golf: the pull grows as the swing winds up and snaps at the top. */
export function swingFeel(b) {
  const m = b.meter; if (b.mode !== 'aim' && b.mode !== 'swing') return [FX.off(), FX.off()]; if (!m) return [FX.off(), FX.snap(3, 5, 4)];
  return [FX.off(), m.power === null ? FX.push(2, 1 + step(clamp(m.at, 0, 1) * 7)) : FX.buzz(2, 2 + step(4 * clamp(1 - Math.abs(m.at) * 2, 0, 1)), 30)];
}
/** One party bird. gunOf: the gun in its wings. */
export function partyFeel(ses, b, gunOf, inp) {
  const s = ses.sim, G = s.game; if (s.phase !== 'play') return null;
  if (s.id === 'ops' || s.isle) return b.fly ? null : gunFeel(b, gunOf(b), !!inp?.fire); if (s.id === 'golf') return swingFeel(b); if (s.id === 'decathlon') return [FX.off(), FX.snap(2, 4, 4)];
  if (s.id === 'brawl') return b.out ? null : [b.broke > 0 ? FX.off() : FX.push(2, 2 + step((1 - b.guard / 100) * 5)), FX.snap(2, 4, 4)];
  if (G.motor) return b.gone ? null : [b.lock ? FX.buzz(3, 5, 28) : FX.push(1, 2 + step(3 * clamp(b.speed / 80, 0, 1)), 5), b.loose > 0.25 && b.thr > 0.3 ? FX.buzz(3, 2 + step(4 * b.loose), 30) : FX.push(2, 1, 2 + (b.boosting ? 2 : 0))];
  if (s.id === 'hoops') return [b.guarding ? FX.push(1, 5) : FX.push(3, 2), breathFeel(b)];
  if (G.sprint && Number.isFinite(G.sprint.secs)) return [FX.off(), breathFeel(b)]; return null;
}
/** What every seat should feel this frame. */
export function feelFor(ses, players, { live, gunOf }) {
  if (!live || !ses?.sim) return null; const out = [];
  if (ses.party) { for (const b of ses.humans ?? []) out[b.human] = partyFeel(ses, b, gunOf, players[b.human]); return out; }
  if (ses.ctx === 'attract') return null; for (const f of ses.sim.locals?.() ?? []) out[f.human] = f.finished || f.out || ses.sim.phase !== 'racing' ? null : raceFeel(f, players[f.human]); return out;
}
