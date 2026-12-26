// The abominable flamingo of the frozen world. He stands past the end of a long straight, as tall as a tower block, and hurls snowballs at whoever comes running at him.
// The first bird to come near wakes him. He throws left, right, left, right, always at the bird he has aimed at least so far, and he leads his target: run straight on and it hits. Every fourth ball comes down in front of his feet and rolls down the road.
// Every ball is written down the moment he winds up (sim.yetis), so every computer on a LAN sees the same ones, a ring on the road shows where it lands, and rivals can look ahead. It draws nothing: src/render/yeti.js does.
import { clamp, mod } from '../core/math.js';
import { Math } from '../core/steady.js';

/** ahead: metres before the straight where a bird wakes him. roar: seconds before the first throw. every: seconds between throws, crowd: the same with four or more to aim at. wind, fly: seconds he winds up, and a ball is in the air. r: a ball. blast: how far from the middle it still throws a bird.
 *  heap: the snow it leaves, for melt seconds. roll: how fast the rolling ones come. sleep: seconds without company until he has to be woken again. */
export const YETI = { ahead: 100, roar: 1.1, every: 0.85, crowd: 0.7, wind: 0.6, fly: 2.1, r: 4.2, blast: 5.6, heap: 3.6, melt: 3.2, roll: 27, sleep: 9 };
/** clear: metres around him without any road. x: how far past the end of the straight he may stand. off: how far to the side. */
export const SEAT = { clear: 62, x: [105, 125, 145, 90, 170, 200], off: [0, 18, -18, 36, -36] };

const isYeti = (q) => q.kind === 'yeti';
/** A place for him past the end of a straight, as [metres further on, metres to the right], or null. p: the points of the loop, a and b: two of them on the straight, b its end. */
export function findSeat(p, a, b) {
  const l = Math.hypot(b.x - a.x, b.z - a.z), fx = (b.x - a.x) / l, fz = (b.z - a.z) / l;
  for (const off of SEAT.off) for (const x of SEAT.x) { const X = b.x + fx * x - fz * off, Z = b.z + fz * x + fx * off; if (p.every((e) => (e.x - X) * (e.x - X) + (e.z - Z) * (e.z - Z) > SEAT.clear * SEAT.clear)) return [x, off]; }
  return null;
}
/** Where he stands on a finished road, and which way the straight runs towards him. */
export function seatOf(track, q) { const a = track.sample(q.s1 - 40), b = track.sample(q.s1), l = Math.hypot(b.x - a.x, b.z - a.z), fx = (b.x - a.x) / l, fz = (b.z - a.z) / l; return { x: b.x + fx * q.seat[0] - fz * q.seat[1], z: b.z + fz * q.seat[0] + fx * q.seat[1], y: b.y, from: [b.x, b.z] }; }
/** Metres from a spot to the line between the end of the straight and him: nothing tall may stand there. */
export function offView(track, x, z) {
  let m = 1e9; for (const q of track.moments ?? []) { if (!isYeti(q)) continue; const e = seatOf(track, q), dx = e.x - e.from[0], dz = e.z - e.from[1], u = clamp(((x - e.from[0]) * dx + (z - e.from[1]) * dz) / (dx * dx + dz * dz), 0, 1); m = Math.min(m, Math.hypot(e.from[0] + dx * u - x, e.from[1] + dz * u - z)); }
  return m;
}

/** One entry for every abominable flamingo of a road or a tour. t: when he woke, last: when he last had company, next: his next throw, n: throws so far, aimed: how often at whom, balls: what is on its way or on the road. */
export const yetisOf = (track) => (track.legs ?? [track]).flatMap((t, leg) => (t.moments ?? []).flatMap((q, i) => (isYeti(q) ? [{ leg, i, t: -99, last: -99, next: 0, n: 0, aimed: {}, balls: [] }] : [])));
/** Where a ball is on the road, in metres along it. t of a ball is the moment it comes down. */
export const ballAt = (b, time) => (b.roll ? b.s - YETI.roll * Math.max(0, time - b.t) : b.s);
const over = (q, b, time) => (b.roll ? ballAt(b, time) < q.s0 + 8 : time - b.t > YETI.melt);

/** One step of him: look who is there, and throw. */
export function stepYetis(track, list, racers, time) {
  for (const e of list) {
    const road = track.legs ? track.legs[e.leg] : track, q = road.moments[e.i], len = q.s1 - q.s0; if (e.balls.length && e.balls.some((b) => over(q, b, time))) e.balls = e.balls.filter((b) => !over(q, b, time));
    let near = 0, aim = null, least = Infinity;
    for (const r of racers) {
      if (r.out || r.finished || r.warp > 0 || (r.leg ?? 0) !== e.leg) continue; const x = r.s - q.s0; if (x < -YETI.ahead || x > len) continue; near++;
      const to = x + Math.max(r.fwd, 14) * (YETI.wind + YETI.fly), n = e.aimed[r.id] ?? 0; if (to > 16 && to < len - 12 && n < least) { least = n; aim = [r, to]; }
    }
    if (!near) continue; if (time - e.last > YETI.sleep) { e.t = time; e.next = time + YETI.roar; e.aimed = {}; } e.last = time;
    if (time < e.next || !aim) continue; const [r, to] = aim, roll = e.n % 4 === 3, s = q.s0 + (roll ? len - 14 : to), room = road.sample(s).half - 2;
    e.aimed[r.id] = least + 1; e.balls.push({ n: e.n, t: time + YETI.wind + YETI.fly, s, d: clamp(r.d + (mod(e.n * 0.618, 1) - 0.5) * 3, -room, room), roll }); e.n++; e.next = time + (near > 3 ? YETI.crowd : YETI.every);
  }
}

/** One step of the snowballs for one bird, right after it has moved. erupt comes from the physics: it throws a bird in the air. */
export function touchYeti(r, track, list, time, dt, erupt) {
  if (!list.length) return; if (r.snowT > 0) r.snowT -= dt;
  for (const e of list) {
    if (e.leg !== (r.leg ?? 0)) continue; const q = track.moments[e.i]; if (r.s < q.s0 - 5 || r.s > q.s1 + 12) continue;
    if (r.s < q.s0) r.pelted = 0; else if (r.s > q.s1 && r.pelted === 0) { r.pelted = -1; if (r.fwd > 5) r.events.push({ type: 'dodged' }); }
    const high = r.y - track.heightAt(r.s, r.d);
    for (const b of e.balls) {
      const u = time - b.t; if (u < 0) continue; const g = r.s - ballAt(b, time), w = r.d - b.d, far = Math.hypot(g, w), lands = u < dt * 1.01 && far < YETI.blast && high < 6, rolls = b.roll && far < YETI.r * 0.85 + 0.6 && high < YETI.r * 1.6;
      if ((lands || rolls) && !(r.snowT > 0)) {
        const c = track.sample(r.s), side = Math.sign(w) || 1, k = rolls ? 1 : 1 - 0.5 * (far / YETI.blast); r.pelted = 1;
        erupt(r, 'snowed'); r.vy = 5.5 + 3.5 * k; r.vx = r.vx * (1 - 0.36 * k) - Math.cos(c.psi) * side * 5 * k; r.vz = r.vz * (1 - 0.36 * k) + Math.sin(c.psi) * side * 5 * k; r.snowT = 2;
      } else if (!b.roll && r.grounded && far < YETI.heap && r.speed > 16) { const k = Math.exp(-0.8 * dt); r.vx *= k; r.vz *= k; if (!(r.deep > time)) { r.deep = time + 2; r.events.push({ type: 'deep' }); } }
    }
  }
}

/** Where a rival should be to miss what is coming: null when the way is clear. room: how far out it may go. sees(ball): has it noticed that one? Weighs every lane at once. */
export function snowLane(track, list, leg, s, d, v, time, room, sees) {
  const bad = []; v = Math.max(v, 10);
  for (const e of list) {
    if (e.leg !== leg) continue; const q = track.moments[e.i]; if (s < q.s0 - 110 || s > q.s1) continue;
    for (const b of e.balls) {
      if (!sees(b)) continue; if (b.roll) { const g = ballAt(b, time) - s; if (g > -4 && g < (v + YETI.roll) * 1.7) bad.push([b.d, YETI.r + 1.9, 30]); continue; }
      const g = b.s - s, then = time + g / v - b.t; if (g < -4 || g > 120 || then < -0.45 || then > YETI.melt - 0.3) continue; bad.push(then < 0.4 ? [b.d, YETI.blast + 1.2, 30] : [b.d, YETI.heap + 0.9, 8]);
    }
  }
  const cost = (x) => bad.reduce((n, [c, w, k]) => { const f = Math.abs(x - c) / w; return f < 1 ? n + k * (1.3 - f) : n; }, Math.abs(x - d)); if (!bad.length || cost(d) < 0.01) return null;
  let best = clamp(d, -room, room), low = cost(best); for (let x = -room; x <= room; x += 0.7) { const c = cost(x); if (c < low - 0.01) { low = c; best = x; } } return best;
}
