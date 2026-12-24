// Racing upgrades, translated for running about on foot. Every part in the garage moves at least one of these.
import { clamp } from '../core/math.js';
import { BASE } from '../sim/tuning.js';

/** What each party stat is called on the "your upgrades help here" line. */
export const STAT_NAMES = { speed: 'top speed', accel: 'acceleration', grip: 'grip', turn: 'steering', stop: 'brakes', jump: 'jump', glide: 'gliding', air: 'air control', dash: 'dash and blast power', recharge: 'recharge', tank: 'boost tank', steady: 'balance', rough: 'off-road', reach: 'reach' };

/** T: a tuning table from buildTuning. 1 = a stock bird; bigger is always better. */
export function partyStats(T) {
  const r = (k) => T[k] / BASE[k], up = (k) => r(k) - 1, down = (k) => 1 - r(k);
  const out = {
    speed: 1 + up('vMax'),
    accel: 1 + up('accelMul') * 0.7 + down('shiftTime') * 0.2,
    grip: 1 + up('grip') + up('driftGrip') * 0.4 + T.downforce * 0.4,
    turn: 1 + up('yawRate') * 0.6 + down('minRadius') * 0.6 + up('driftYawMax') * 0.5 + down('driftMinSpeed') * 0.3,
    stop: 1 + up('brake') * 1.5,
    jump: 1 + down('gravity') * 1.2,
    glide: 1 + down('glideGravity') * 1.3,
    air: 1 + up('wingDrag') * 0.35,
    dash: 1 + up('boostMul') * 0.6 + up('nitroMul') * 3,
    recharge: 1 + up('driftChargeRate') * 0.6,
    tank: 1 + up('tankMax') * 0.6 + down('nitroBurn') * 0.6,
    steady: 1 + down('roughness') * 0.3 + down('landingLoss') * 0.2 + up('slideRetain'),
    rough: 1 + up('offroad') * 0.35,
    reach: 1 + down('draftTime') * 0.6 + down('draftDrag') * 0.8,
  };
  return Object.defineProperty(out, 'race', { value: T });   // the racing numbers themselves, for the streets of the city
}

/** How much of a beginner a computer is: 0 for most, up to 1 on the easiest setting. Beginners think slowly, run at less than full speed, aim badly and daydream. */
export const ease = (b) => (b.human >= 0 ? 0 : clamp((0.3 - b.skill) / 0.2, 0, 1));
