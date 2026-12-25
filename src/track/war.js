// World War Two: bombs on the road, fighters strafing it, and trenches down both sides.
// Everything here is worked out from the clock and the track's seed, so every computer on a LAN sees the same bomb without being told, and rivals can look ahead.
// It draws nothing. src/render/war.js does.
import { clamp, lerp, mod } from '../core/math.js';
import { hashString } from '../core/rng.js';
import { Math, sq } from '../core/steady.js';

/** warn: seconds a target shows on the road before the bomb lands. r: blast. crater: rough patch it leaves, for scar seconds. */
export const BOMB = { warn: 2.6, r: 5.4, crater: 3.2, scar: 6 };
/** v: how fast the bullets run along the road. lead: metres of lane marked in front of them. w: half-width that hits. */
export const STRAFE = { warn: 1.6, v: 70, len: 290, lead: 84, w: 1.5 };
const QUIET = 7;                                               // nothing lands on the grid: seconds after "Go!"

/** Four whole numbers in, 0..1 out. */
const roll = (a, b, c, d) => { let h = (a ^ 0x9e3779b9) | 0; for (const v of [b, c, d]) { h = Math.imul(h ^ (v + 0x7f4a7c15), 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16; } return (h >>> 0) / 4294967296; };
const gapTo = (track, a, b) => mod(a - b + track.L / 2, track.L) - track.L / 2;   // metres a is ahead of b

/** Decide which stretches get bombed, how many fighters work the road, and where there is room to dig. Original roads get the scenery only. */
export function planWar(track, { play = true } = {}) {
  const key = hashString(`${track.seed}/war`), end = track.goal ? track.goal - 40 : track.L - 50, n = Math.round((end - 120) / 74), step = (end - 120) / n;
  const calm = (a, b) => !(track.moments ?? []).some((q) => q.s0 - 12 < b && q.s1 + 12 > a);   // the giants have the road to themselves
  const zones = play ? Array.from({ length: n }, (_, i) => ({ i, s0: 120 + i * step, s1: 120 + (i + 0.82) * step, period: 9 + 4 * roll(key, i, 0, 1), phase: 13 * roll(key, i, 0, 2) })).filter((z) => calm(z.s0 - 6, z.s1 + 30)) : [];
  const fighters = play ? Array.from({ length: Math.max(3, Math.round(track.L / 520)) }, (_, i) => ({ i, period: 13 + 6 * roll(key, i, 1, 1), phase: 19 * roll(key, i, 1, 2) })) : [];
  track.war = { key, zones, fighters, end, trenches: dig(track) }; return track;
}

/** Bombs in the air or just landed. u: seconds since it hit, so negative while it falls. A cycle drops one bomb, or a stick of three walking along the road. */
export function bombs(track, time) {
  const W = track.war; if (!W) return []; if (W.bombT === time) return W.bombs; const out = [];
  for (const z of W.zones) {
    const t = time + z.phase, k = Math.floor(t / z.period), u0 = t - k * z.period - BOMB.warn; if (time - u0 < QUIET) continue;
    const stick = roll(W.key, z.i, k, 3) < 0.3 ? 3 : 1, s0 = lerp(z.s0, z.s1, roll(W.key, z.i, k, 4)), side = roll(W.key, z.i, k, 5) * 2 - 1;
    for (let j = 0; j < stick; j++) { const u = u0 - j * 0.32; if (u < -BOMB.warn || u > BOMB.scar) continue; const s = Math.min(s0 + j * 12, W.end), room = track.sample(s).half - 1.5; out.push({ id: z.i * 4096 + (k % 1024) * 4 + j, s, d: clamp(side * room + j * 2.4 * (side > 0 ? -1 : 1), -room, room), u }); }
  }
  W.bombT = time; return (W.bombs = out);
}

/** Strafing runs. s and d: where the bullets are landing now. u: seconds since they started, negative while the lane is only marked. dir: 1 with the race, -1 against it. */
export function strafes(track, time) {
  const W = track.war; if (!W) return []; if (W.strafeT === time) return W.strafes; const out = [], last = STRAFE.len / STRAFE.v;
  for (const f of W.fighters) {
    const t = time + f.phase, k = Math.floor(t / f.period), u = t - k * f.period - STRAFE.warn; if (u > last + 3 || time - u < QUIET) continue;
    const dir = roll(W.key, f.i, k, 6) < 0.6 ? 1 : -1, a = 110 + (W.end - 110 - STRAFE.len) * roll(W.key, f.i, k, 7); if ((track.moments ?? []).some((q) => q.s0 - 12 < a + STRAFE.len && q.s1 + 12 > a)) continue; const s = (dir > 0 ? a : a + STRAFE.len) + dir * STRAFE.v * u, half = track.sample(s).half - 2, sway = roll(W.key, f.i, k, 8) * 2 - 1;
    out.push({ i: f.i, k, dir, s, u, d: lane(sway, u / last, half), firing: u >= 0 && u <= last, sway, half });
  }
  W.strafeT = time; return (W.strafes = out);
}
/** The lane slides slowly across the road during a run. f: 0..1 through it. */
const lane = (sway, f, half) => clamp(sway + (sway > 0 ? -0.5 : 0.5) * f, -1, 1) * half;
export const laneAt = (q, ahead) => lane(q.sway, (q.u + ahead / STRAFE.v) / (STRAFE.len / STRAFE.v), q.half);

/** One step of the war for one bird. erupt comes from the physics: it throws a bird in the air. */
export function touchWar(r, track, time, dt, erupt) {
  if (!track.war) return; if (r.warT > 0) r.warT -= dt; if (r.mudT > 0) r.mudT -= dt;
  const high = r.y - track.heightAt(r.s, r.d);
  for (const b of bombs(track, time)) {
    if (b.u < 0) continue; const g = gapTo(track, r.s, b.s); if (Math.abs(g) > BOMB.r) continue; const far = Math.hypot(g, r.d - b.d);
    if (b.u < dt * 1.01 && far < BOMB.r && high < 5 && !(r.warT > 0)) {
      const c = track.sample(r.s), side = Math.sign(r.d - b.d) || 1, k = 1 - 0.55 * (far / BOMB.r);
      erupt(r, 'bombed'); r.vy = 6 + 4.5 * k; r.vx = r.vx * (1 - 0.3 * k) - Math.cos(c.psi) * side * 5 * k; r.vz = r.vz * (1 - 0.3 * k) + Math.sin(c.psi) * side * 5 * k; r.warT = 2.2;
    } else if (r.grounded && far < BOMB.crater) { const k = Math.exp(-0.9 * dt); if (r.speed > 14) { r.vx *= k; r.vz *= k; } if (!(r.mudT > 0)) { r.mudT = 1; r.events.push({ type: 'crater' }); } }
  }
  if (!(r.warT > 0) && high < 3) for (const q of strafes(track, time)) if (q.firing && Math.abs(gapTo(track, r.s, q.s)) < 2.4 && Math.abs(r.d - q.d) < STRAFE.w + 0.5) { r.vx *= 0.74; r.vz *= 0.74; r.warT = 1.4; r.events.push({ type: 'strafed' }); break; }
}

/** Where a rival should be to miss what is coming: null when the way is clear. d: where it wants to be, room: how far out it may go. Weighs every lane at once, because bombs come in sticks. */
export function takeCover(track, s, d, v, time, room) {
  if (!track.war) return null; const bad = [];
  for (const b of bombs(track, time)) { const g = gapTo(track, b.s, s); if (g < -3 || g > 90) continue; const then = b.u + g / Math.max(v, 8); if (then < -0.5 || then > BOMB.scar - 0.5) continue; const hot = then < 0.4; bad.push([b.d, (hot ? BOMB.r : BOMB.crater) + 1.5, hot ? 30 : 9]); }
  for (const q of strafes(track, time)) { if (q.u > STRAFE.len / STRAFE.v) continue; const g = gapTo(track, s, q.s) * q.dir, close = STRAFE.v - q.dir * v; if (g < -3 || g > close * 1.6) continue; bad.push([laneAt(q, Math.max(0, g)), STRAFE.w + 1.7, 20]); }
  const cost = (x) => bad.reduce((n, [c, w, k]) => { const e = Math.abs(x - c) / w; return e < 1 ? n + k * (1.3 - e) : n; }, Math.abs(x - d)); if (!bad.length || cost(d) < 0.01) return null;
  let best = clamp(d, -room, room), low = cost(best); for (let x = -room; x <= room; x += 0.7) { const c = cost(x); if (c < low - 0.01) { low = c; best = x; } } return best;
}

/** Trenches need open ground beside the road: clear of every other stretch, of the giants, of tight bends and of the sections you race through. */
export const TRENCH = { out: 15, zig: 2.1, wave: 19 };
function dig(track) {
  const out = [], step = 6, shut = [...(track.passages ?? []), ...(track.moments ?? [])].map((p) => [p.s0 - 12, p.s1 + 12]);
  const free = (s, side) => {
    const c = track.sample(s), d = side * (c.half + track.shoulder + TRENCH.out); if (1 + c.kappa * d < 0.45 || !track.open(s) || shut.some(([a, b]) => s > a && s < b)) return false; const x = c.x - Math.cos(c.psi) * d, z = c.z + Math.sin(c.psi) * d;
    for (let i = 0; i < track.N; i += 4) if (sq(x - track.x[i]) + sq(z - track.z[i]) < sq(Math.abs(d) - 4)) return false;
    return !(track.landmarks ?? []).some((q) => Math.hypot(q.x - x, q.z - z) < q.room + 8);
  };
  for (const side of [-1, 1]) { let from = null; for (let s = 10; s <= track.L - 10; s += step) { const ok = free(s, side); if (ok && from === null) from = s; if (from !== null && (!ok || s - from >= 108 || s + step > track.L - 10)) { if (s - step - from >= 30) out.push({ side, s0: from, s1: s - step }); from = null; if (ok) s += 6; } } }
  return out;
}
/** Metres from the middle of the road to the middle of a trench, zigzag included. */
export const trenchAt = (track, q, s) => q.side * (track.sample(s).half + track.shoulder + TRENCH.out + TRENCH.zig * clamp(2.4 * Math.sin((s / TRENCH.wave) * Math.PI * 2), -1, 1));
