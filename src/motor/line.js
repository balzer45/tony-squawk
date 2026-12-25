// The racing line: where to drive, how fast each part of it can be taken by this very car, and from where it has to brake. No drawing here: see guide.js.
import { clamp } from '../core/math.js';
import { bendOf } from './track.js';
import { paceOf, rubber, TIRES, wetGrip } from './physics.js';

export const GUIDES = { full: ['The whole lap', 'Green to speed up, yellow to hold your speed, red to brake'], brake: ['Only where you brake', 'Appears before a corner that needs the brakes'], off: ['Off', 'You find your own way'] };
/** Older saves only knew on and off. */
export const guideOf = (v, usual = 'full') => (v === true ? 'full' : v === false ? 'off' : GUIDES[v] ? v : usual);

/** How fast this very car can be at every part of the line, out of its own setup, tires with their heat and wear, fuel, dents and the weather. */
export function carPlan(T, spec, b, wet) {
  const c = { tire: b.tire }; for (let i = 0; i < 4; i++) { c[`t${i}`] = c[`c${i}`] = b.heats?.[i] ?? 85; c[`u${i}`] = b.tires?.[i] ?? 0; c[`f${i}`] = b.flat?.[i] ?? 0; } const whole = TIRES[b.tire][1] * wetGrip(b.tire, wet); let g = 0; for (let i = 0; i < 4; i++) g += rubber(spec, c, i, wet) / whole / 4;
  const d = b.dent ?? [0, 0, 0, 0, 0], down = 1 - 0.32 * d[0] - 0.2 * d[1] - 0.12 * (d[2] + d[3]), air = 1 + 0.5 * d[0] + 0.25 * d[1] + 0.25 * (d[2] + d[3]), grip = clamp(Math.round(g * 50) / 50, 0.3, 1.05), fuel = Math.round((b.fuel ?? 0.5) * 10) / 10; T.bend ??= bendOf(T, T.line);
  return { v: paceOf(spec, T, T.bend, { grip, down: Math.round(down * 50) / 50, air: Math.round(air * 20) / 20, fuel, tire: b.tire, wet: Math.round(wet * 10) / 10 }).v };
}
export const carKey = (b, wet) => [b.tire, ...(b.tires ?? []).map((u) => Math.round(u * 20)), ...(b.heats ?? []).map((h) => Math.round(h / 8)), ...(b.flat ?? []).map((f) => Math.round(f * 5)), ...(b.dent ?? []).map((x) => Math.round(x * 20)), Math.round((b.fuel ?? 0) * 10), Math.round(wet * 10)].join();
export const carPush = (spec, b) => { const m = spec.mass + spec.driver + spec.tank * (b.fuel ?? 0.5); return (u) => Math.min((spec.power * 0.92 + (spec.boost ? spec.boost.power * 0.62 : 0)) / Math.max(u, 9) / m, spec.mu * 9.81 * 0.7) - (0.6125 * spec.cda * spec.air * u * u) / m; };

/** Look ahead from where you are, at the speed you are doing, with your foot down: for each marker 1 speed up, 0 hold, -1 brake. at: the metre where the brakes have to go on, or null. limit(s): the plan's speed there. */
export function readAhead({ s0, v, first, step, count, limit, push }) {
  const marks = new Int8Array(count), h = 2.5; let u = v, at = null, i = 0;
  for (let s = s0; i < count; s += h) {
    const most = limit(s + h) * 0.985, go = Math.sqrt(Math.max(4, u * u + 2 * push(u) * h)); let m = 1;
    if (go > most) { m = (u * u - most * most) / (2 * h) > 1.6 ? -1 : 0; if (m < 0 && at === null) at = s; u = most; } else u = go;
    for (; i < count && first + i * step <= s + h; i++) marks[i] = m;
  }
  return { marks, at };
}
