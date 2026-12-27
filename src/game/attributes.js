// What a flamingo's upgrades do for it, in words and percentages a player can compare. All of it is worked out from the same numbers the races run on, never typed in.
import { KINDS, LEVELS } from '../core/parts.js';
import { BASE, buildTuning } from '../sim/tuning.js';
import { modsFor } from './Campaign.js';

const up = (k) => (T) => T[k] / BASE[k] - 1, less = (k) => (T) => 1 - T[k] / BASE[k];
/** [name, how much better than a bird without upgrades]. 0.1 reads as +10%. */
export const ATTRIBUTES = [
  ['Top speed', up('vMax')], ['Acceleration', up('accelMul')], ['Quicker shifts', less('shiftTime')],
  ['Cornering grip', up('grip')], ['Drift grip', up('driftGrip')], ['Steering', up('yawRate')], ['Tighter turns', less('minRadius')], ['Speed in slides', up('slideRetain')], ['Earlier drifts', less('driftMinSpeed')], ['Snow and mud', up('offroad')],
  ['Downforce', (T) => T.downforce], ['Braking', up('brake')], ['Air brake', up('wingDrag')], ['Floatier jumps', less('glideGravity')], ['Air control', up('airTurn')], ['Reach on big flights', up('airReach')], ['Slipstream sooner', less('draftTime')], ['Slipstream pull', less('draftDrag')],
  ['Nitro tank', up('tankMax')], ['Nitro power', up('nitroMul')], ['Nitro lasts longer', less('nitroBurn')], ['Drifts charge faster', up('driftChargeRate')], ['Drift and pad boosts', up('boostMul')],
  ['Smoother over bumps', less('roughness')], ['Softer landings', less('landingLoss')], ['Turning in drifts', up('driftYawMax')], ['Lighter uphill', less('gravity')],
];
const read = (levels) => { const T = buildTuning(modsFor(levels)); return ATTRIBUTES.map(([, f]) => f(T)); };
const FULL = read(Object.fromEntries(KINDS.map((k) => [k, LEVELS])));
/** What one more level of an upgrade changes for this flamingo, everything else it has included: [{ name, now, next, full }]. At the last level: what the upgrade stands for, with next the same as now. */
export function gains(levels, kind) {
  const at = levels[kind] ?? 0, top = at >= LEVELS, now = read(levels), next = read({ ...levels, [kind]: top ? at - 1 : at + 1 });
  return ATTRIBUTES.map(([name], i) => ({ name, now: now[i], next: top ? now[i] : next[i], full: FULL[i], moved: Math.abs(next[i] - now[i]) > 1e-6 })).filter((a) => a.moved).map(({ moved, ...a }) => a);
}
export const percent = (x) => (Math.abs(x) < 5e-4 ? '0%' : `+${(Math.round(x * 1000) / 10).toFixed(1)}%`);
