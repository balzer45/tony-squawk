// How a controller drives a car: what the stick and triggers mean, and what the hands feel. A racing wheel is taken exactly as it is and never comes through here.
import { clamp } from '../core/math.js';
import { sidesOf } from './feel.js';

/** Stick feel: [name, word, how round the curve is, share of the lock at the end of the stick]. */
export const FEELS = { calm: ['Calm', 'Soft and steady: small corrections stay small. The usual', 1.95, 0.86], normal: ['Normal', 'Gentle in the middle, quick at the edge', 1.55, 1], quick: ['Quick', 'Answers at once. For steady thumbs', 1.18, 1] };
export const SHIFTS = { face: ['✕ and ▢', 'Pit call on R1, look back on L1'], shoulder: ['R1 and L1', 'Pit call on ✕, look back on ▢'] };
export const SHAKES = { full: ['Everything', 'What each tire rolls over, turbulence and hits', 1], soft: ['Softer', 'The same, at half strength', 0.5], off: ['Off', 'No vibration in the cars', 0] };
const REST = 0.035;

/** A bare stick position, -1 to 1, turned into steering. A small rest zone, then a curve with a straight part in it, so the first millimetre already does something. */
export function stick(x, feel = 'calm') { const [, , p, end] = FEELS[feel] ?? FEELS.calm, m = clamp((Math.abs(x) - REST) / (0.98 - REST), 0, 1); return Math.sign(x) * (0.18 * m + 0.82 * m ** p) * end; }
/** Pedals on short triggers: the first half is finer than the second. */
export const gas = (v) => clamp(v, 0, 1) ** 1.25, brake = (v) => clamp(v, 0, 1) ** 1.4;

/** Changes one player's input in place, before it goes to the race. raw: the stick as the controller reports it. racing: the car is being driven, so the gear buttons are gear buttons. */
export function padInto(p, cars, racing) {
  if (p.raw === undefined || p.wheel || p.mouse) return p; if (Math.abs(p.raw) > REST) { p.steer = stick(p.raw, cars?.feel); p.analog = true; } else if (!p.keys) p.steer = 0;
  if (p.analog || !p.keys) { p.throttle = gas(p.throttle ?? 0); p.brake = brake(p.brake ?? 0); }
  if (cars?.shift === 'shoulder' && racing && !p.keys) { const up = p.r1, down = p.l1 && !p.du, pit = p.jump, back = p.sq; p.jump = up; p.sq = down; p.r1 = pit; p.l1 = back; }
  return p;
}

/**
 * The most a thumb may turn the wheels at this speed. A real driver feels in the wheel when the front tires are full and turns no further; a stick has nothing to feel, so the car does it.
 * want: the angle asked for. c: the car. over: how far past the best angle of the front tires a full stick goes, 1 being the best angle itself.
 */
export function inGrip(spec, c, want, over) {
  if (c.vx < 9) return want; const going = Math.atan2(c.vy + spec.a * c.r, c.vx), room = spec.slipA * over, k = clamp((c.vx - 9) / 9, 0, 1), held = clamp(want, going - room, going + room); return want + (held - want) * k;
}

/** Vibration, [left motor, right motor]. The ground is felt on the side of the tires that are on it. Of the rest, the heavy left motor has the rear of the car, the light right one the front tires. The light one gets a little more, or that hand would feel less. t: a clock. T: the track. */
export function buzzOf(b, t, how = 'full', T = null) {
  const k = (SHAKES[how] ?? SHAKES.full)[2], v = Math.min(1, (b.speed ?? 0) / 70), [left, right] = sidesOf(b, T), teeth = 0.6 + 0.4 * Math.sin(t * 40), air = (b.buff ?? 0) * v * (0.5 + 0.5 * Math.sin(t * 9) * Math.sin(t * 5.3));
  return [clamp(left + (b.loose ?? 0) * 0.5 + air * 0.28, 0, 1) * k, clamp(v * 0.04 + (b.scrub ?? 0) * 0.45 + (b.lock ? 0.5 * teeth : 0) + right * 1.2 + air * 0.16, 0, 1) * k];
}
