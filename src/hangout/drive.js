// On a street of the city a flamingo runs exactly as it does in a race: the same legs, gears, drifts, boost and upgrades. Off the street it walks and sprints as in any hangout.
import { clamp, wrapAngle } from '../core/math.js';
import { SURFACES } from '../sim/tuning.js';
import { stepFlamingo } from '../sim/FlamingoPhysics.js';
import { cityFloor, cityWalls, onRoad } from './city.js';

const KEEP = ['gear', 'rpm', 'shiftT', 'cadence', 'drift', 'boost', 'tank', 'nitro', 'boosting', 'settleT', 'revT', 'pitch', 'slope', 'slip', 'steer', 'throttle', 'brake', 'surface'], BODY = ['x', 'y', 'z', 'vx', 'vy', 'vz', 'psi', 'yawRate', 'stride', 'speed', 'grounded', 'airTime'];
const FAR = 5e5, WAY = { x: 0, y: 0, z: 0, psi: 0, half: 1e6 }, SLOW = 15, GRACE = 1.3;
/** The whole city as one endless track, straight north: s is z, d is minus x. */
let feet = 0; const TRACK = { L: 1e6, shoulder: 0, sample: () => WAY, project(x, z, f) { f.s = z + FAR; f.d = -x; }, heightAt: (s, d) => cityFloor(-d, s - FAR, feet), surfaceAt: (s, d) => (onRoad(-d, s - FAR, feet) ? 'asphalt' : 'mud') };
const fresh = () => ({ gear: 0, rpm: 0, shiftT: 0, cadence: 0, drift: { mode: 'none', dir: 0, charge: 0, tier: 0, held: false }, boost: { t: 0, mul: 1, tier: 0 }, tank: 0.35, nitro: false, boosting: false, settleT: 0, revT: 0, pitch: 0, slope: 0, slip: 0, steer: 0, throttle: 0, brake: 0, surface: 'asphalt', off: 0, back: false, fwd: 0 });

/** What the race model gets to hear. The triggers are gas and brake as always; the stick alone is enough to stroll across. */
function pedals(b, p) {
  const v = Math.hypot(b.vx, b.vz), my = p.my ?? 0, stick = !p.throttle && !p.brake && !p.keys, thr = stick && my > 0.3 && v < 13 ? 0.65 * my : p.throttle || 0, brk = stick && my < -0.6 && Math.abs(p.mx ?? 0) < 0.6 ? 0.8 : p.brake || 0;
  return { throttle: b.stun > 0 ? 0 : thr, brake: brk, steer: p.steer ?? 0, pitch: p.pitch ?? 0, drift: !!p.drift, boost: !!p.boost, lookBack: !!p.lookBack };
}
/** Runs bird b for one step if it is on a street. Returns false when it is on foot. */
export function drive(s, b, p, dt) {
  let R = b.race; if (!R) { if (!b.grounded || !onRoad(b.x, b.z, b.y)) return false; R = b.race = { ...fresh(), tank: b.spare ?? 0.35 }; b.dashT = 0; b.latch = false; b.zip = 0; }
  const road = onRoad(b.x, b.z, b.y); R.off = road ? 0 : b.grounded ? R.off + dt : R.off; if (R.off > 0 && (b.speed < SLOW || R.off > GRACE)) { b.spare = R.tank; b.race = null; b.finished = false; return false; }
  if (b.walk) p = { ...p, throttle: 0, brake: b.speed > 7 ? 1 : 0, my: 0, boost: false, drift: false };   // walking mode: it runs out and comes to its feet
  const inp = pedals(b, p), f = { ...R, drift: { ...R.drift }, boost: { ...R.boost }, T: b.S.race, draft: { t: 0, active: false, target: -1 }, padT: 0, stuckT: 0, wrongT: 0, s: b.z + FAR, d: -b.x, dist: 0, fwd: R.fwd, stats: { topSpeed: 0, driftDist: 0, driftScore: 0, airTime: 0, wallHits: 0, resets: 0 }, events: [] }; for (const k of BODY) f[k] = b[k];
  if (f.grounded && b.speed < 4 && Math.abs(inp.steer) > 0.3 && inp.throttle < 0.7) f.psi -= inp.steer * 2.6 * dt;   // turning on the spot, which a race never needs
  for (let i = 0; i < 2; i++) { feet = f.y; stepFlamingo(f, inp, dt / 2, TRACK); hold(f); }
  if (f.y < -3) { f.y = 0; f.vy = 0; } for (const k of BODY) b[k] = f[k]; b.race = Object.assign({}, R, Object.fromEntries(KEEP.map((k) => [k, f[k]])), { fwd: f.fwd, back: inp.lookBack && !p.keys ? true : inp.lookBack });
  for (const e of f.events) s.tell(b, e.type, e); b.gliding = !b.grounded && b.airTime > 0.15; b.finished = false; b.sprint = false; b.held.jump = !!p.jump; b.held.dash = !!p.dash; b.held.tri = !!p.tri; if (p.honk) s.mark('honk', b.x, b.y, b.z, { id: b.id, who: b.human });
  const look = Math.abs(p.ax ?? 0) > 0.15, go = b.speed > 3 && f.fwd > 0 ? Math.atan2(b.vx, b.vz) : b.psi; b.view += look ? -(p.ax ?? 0) * 2.7 * dt : wrapAngle(go - b.view) * Math.min(1, 6 * dt); b.tilt += (0.2 - b.tilt) * Math.min(1, 4 * dt); return true;
}
/** Walls: a scrape costs a little, a head-on hit a lot. */
function hold(f) {
  const n = cityWalls(f, 0.75, 0.75); if (!n) return; const into = -(f.vx * n[0] + f.vz * n[1]); if (into <= 0) return; const k = 1 - Math.min(0.35, into * 0.014); f.vx = (f.vx + n[0] * into * 1.25) * k; f.vz = (f.vz + n[1] * into * 1.25) * k;
  if (into > 3) { f.events.push({ type: 'wall', force: clamp(into / 25, 0.15, 1), side: 1 }); if (f.drift.mode === 'drift') Object.assign(f.drift, { mode: 'none', charge: 0, tier: 0 }); }
}
export const roughOf = (b) => (b.race ? SURFACES[b.race.surface].rough : 0);
