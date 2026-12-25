// The one-of-a-kind attractions: every hangout has its own, and none of them stands anywhere else. fun/<hangout>.js holds them, this file runs them.
//   An attraction: { told, talk, lay(e), toy(), start(c), work(c) or drive(c), floor?, eye?, draw(p, G, t, J, T) }.
//   Everything is in the attraction's own coordinates: +z leads away from the way in, +x is to the left as you come in. toy() is what is going on, plain numbers only, so a LAN can send it.
//   c: { s, T, G, b, J, dt, press, hold, x, z, y } and win(words), lose(words), say(words, good), mark(type, x, z, y), put(x, z). With drive the bird does not walk: c.mx, c.my, c.jump, c.l1, c.r1 say what the hands do.
import { wrapAngle } from '../core/math.js';
import pond from './fun/pond.js';
import marsh from './fun/marsh.js';
import lagoon from './fun/lagoon.js';
import world from './fun/world.js';
import apex from './fun/apex.js';
import motel from './fun/motel.js';
import front from './fun/front.js';
import city from './fun/city.js';
import light from './fun/light.js';
import edge from './fun/edge.js';

export const BY_PLACE = { pond, marsh, lagoon, world, apex, motel, front, city, light, edge }, FUN = Object.assign({}, ...Object.values(BY_PLACE));
const COS = [1, 0, -1, 0], SIN = [0, 1, 0, -1];
export const inside = (T, x, z) => { const c = COS[T.q], s = SIN[T.q], dx = x - T.o[0], dz = z - T.o[1]; return [dx * c - dz * s, dx * s + dz * c]; };
export const outside = (T, x, z) => { const c = COS[T.q], s = SIN[T.q]; return [T.o[0] + x * c + z * s, T.o[1] - x * s + z * c]; };
export const turnOf = (T) => T.q * (Math.PI / 2);
const fresh = (T) => ({ on: 0, ...FUN[T.k].toy?.() });
export const funToy = fresh;
/** The attraction b is taking part in, if it is one of these. */
export const funOf = (s, b) => (b.job ? FUN[s.place.things[b.job.i]?.k] : null);

function context(s, T, G, b, J, dt, press, end) {
  const [x, z] = inside(T, b.x, b.z);
  return { s, T, G, b, J, dt, press, hold: !!b.was, x, z, y: b.y, rng: s.rng, win: (w) => end(true, w), lose: (w) => end(false, w), say: (w, good = true) => s.say(b, w, good ? '#7ff5c0' : '#ff9a8a'),
    mark(type, u, v, y = 1, more) { const [a, c] = outside(T, u, v); s.mark(type, a, y, c, more); }, tell: (e, o) => s.tell(b, e, o), good() { s.tell(b, 'cup'); }, bad(w) { s.tell(b, 'bump', { force: 0.25 }); if (w) s.say(b, w, '#ff9a8a'); },
    put(u, v, y) { [b.x, b.z] = outside(T, u, v); if (y !== undefined) b.y = y; }, face(a) { b.psi = a + turnOf(T); }, look: wrapAngle(b.psi - turnOf(T)) };
}
/** Begins one. */
export function funStart(s, T, i, b) {
  const G = (s.toys[i] = { ...fresh(T), on: 1 }), J = (b.job = { i, t: 0, n: 0, secs: T.secs, of: 0 }), F = FUN[T.k]; Object.assign(J, F.start?.(context(s, T, G, b, J, 0, false, () => {})) ?? {}); if (F.drive) b.ride = { k: 'own', i, u: 0 }; s.say(b, F.told, '#7ff5c0');
}
export const funWork = (s, T, G, b, J, dt, press, end) => FUN[T.k].work?.(context(s, T, G, b, J, dt, press, end));
export function funDrive(s, T, G, b, J, inp, dt, hit, go, end) {
  const c = context(s, T, G, b, J, dt, hit || go, end), m = Math.hypot(inp.mx ?? 0, inp.my ?? 0), k = m > 1 ? 1 / m : 1; Object.assign(c, { mx: -(inp.mx ?? 0) * k, my: (inp.my ?? 0) * k, ax: -(inp.ax ?? 0), ay: inp.ay ?? 0, hold: !!(inp.sq || inp.fire || inp.jump), jump: !!inp.jump, l1: !!inp.l1, r1: !!inp.r1 }); FUN[T.k].drive(c); b.view = turnOf(T);
}
/** Ground that moves, breaks or comes and goes. */
const FLOORS = new WeakMap();
export function funFloor(s, x, z, y, f) { let L = FLOORS.get(s.place); if (!L) FLOORS.set(s.place, (L = (s.place.things ?? []).flatMap((T, i) => (FUN[T.k]?.floor ? [[T, i]] : [])))); for (const [T, i] of L) { if (Math.abs(x - T.o[0]) > 16 || Math.abs(z - T.o[1]) > 16 || !s.toys) continue; const h = FUN[T.k].floor(s.toys[i], ...inside(T, x, z), T); if (h !== undefined && h > f && h <= y + 0.7) f = h; } return f; }
/** A camera that stands still, for those that are easier to see from above. */
export function funEye(s, b) { const F = funOf(s, b); if (!F || !(F.eye || F.drive)) return null; const T = s.place.things[b.job.i], { p = [0, 15, -17], l = [0, 0.5, 0.5], fov = 50, k = 5 } = (typeof F.eye === 'function' ? F.eye(s.toys[b.job.i], T, b.job) : F.eye) ?? {}, [px, pz] = outside(T, p[0], p[2]), [lx, lz] = outside(T, l[0], l[2]); return { p: [px, p[1], pz], l: [lx, l[1], lz], fov, k }; }
