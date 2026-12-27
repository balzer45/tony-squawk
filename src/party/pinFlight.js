// The way a new pin takes to the chest of its winner, and the camera that goes with it. Only numbers, so that the rules can be tested without a picture.
import { clamp, lerp } from '../core/math.js';
/** At which part of the film it starts to move, and when it lands. */
export const GO = 0.16, LAND = 0.62;
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, at = (v) => v.chest ?? [1.6, 0.6];   // how high the chest is and how far in front, as the picture measures it
const where = (s, view) => { const b = s.birds[s.cut.who]; return view?.[b.id] ?? b; };
const paths = new Map(), STOPS = [0, 0.16, 0.24, 0.3, 0.36, 0.41, 0.46, 0.51, 0.57, 0.62, 0.74, 0.8, 0.86, 0.93, 1];
/** The side it comes from, how long the way is, and how much higher everything is where trees or neighbors stand close: as straight in front of the bird as can be with a free view all the way. free(rig): film.js looks for that angle. */
export function sideOf(s, view, free) { const key = `${s.seed ?? ''}/${s.no}`; let e = paths.get(key); if (!e && free) { e = null; for (const [far, lift] of [[1, 0], [0.75, 0], [0.5, 0], [0.75, 1.2], [0.4, 1.2], [0.4, 2.2], [0.12, 2.2], [0.4, 3.2]]) { const a = free((q) => STOPS.map((k) => eyeAt(s, view, k, [q, far, lift]).p)); if (a !== null) { e = [a, far, lift]; break; } } e ??= [Math.PI, 0.1, 4, true]; if (paths.size > 30) paths.clear(); paths.set(key, e); } return e ?? [Math.PI, 1, 0]; }
/** Where the pin is: p, how far it has come to its place on the bird (near), which way it faces, how it spins and how big it is. k: 0 to 1 through the film. */
export function flightAt(s, view, k, side = sideOf(s, view)) {
  const v = where(s, view), [a, far, lift] = side, t = clamp((k - GO) / (LAND - GO), 0, 1), u = t * t * (2.2 - 1.2 * t), [CHEST, OUT] = at(v), r = OUT + lerp(9.5, 0, u) * far, h = CHEST + lerp(5, 0, u) * far + lift * (1 - u) + Math.sin(Math.PI * u) * 0.9 * far, w = Math.sin(u * Math.PI * 2) * 1.5 * (1 - u) * far, x = Math.sin(a), z = Math.cos(a);
  return { p: [v.x + x * r + z * w, v.y + h + (k < GO ? Math.sin((k / GO) * Math.PI) * 0.12 : 0), v.z + z * r - x * w], near: ease((t - 0.72) / 0.28), face: a, spin: k < GO ? (1 - ease(k / (GO * 0.6))) * -Math.PI : ease(t * 1.1) * Math.PI * 4, tip: -0.1 * (1 - t), size: lerp(4.2, 1, ease((t - 0.25) / 0.75)) };
}
/** The camera: first close to the pin, then behind it all the way down, and after the landing it draws back until the whole bird is in the picture. */
export function eyeAt(s, view, k, side = sideOf(s, view)) {
  const v = where(s, view), [a, far, lift] = side, [CHEST, OUT] = at(v), x = Math.sin(a), z = Math.cos(a), F = flightAt(s, view, Math.min(k, LAND), side), out = ease((k - LAND - 0.12) / (1 - LAND - 0.12)), t = clamp((k - GO) / (LAND - GO), 0, 1), back = lerp(lerp(2.7, 1.55, ease(t)) * (0.75 + 0.25 * far), 2.7 + 1.7 * far, out), up = lerp(lerp(0.5, 0.22, t), 0.9 + 1.1 * (1 - far), out) + lift * (0.45 + 0.55 * out), chest = [v.x + x * OUT, v.y + CHEST, v.z + z * OUT], look = 0.16 * Math.sin(Math.PI * t);
  return { p: [F.p[0] + x * back, F.p[1] + up, F.p[2] + z * back], l: F.p.map((q, i) => lerp(q, chest[i], look) + (i === 1 ? 0.45 * out - 0.06 * ease(t) : 0)), fov: lerp(40, 44, out), cut: k < 0.02 };
}
