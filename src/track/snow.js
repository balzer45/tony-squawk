// The avalanche of the frozen world. The first bird to come near sets it off: the slope cracks, a wave of snow bursts out beside the road and runs along it with the race, over the half under the mountain.
// Snow that moves is fast: get on it and it carries you, but blocks of ice ride in it. Snow that has come to rest is slow. The other half of the road stays clear, and a ramp of packed snow waits at the end of the snowy half.
// Everything follows from the moment a slide began (sim.slides), so every computer on a LAN sees the same one, and rivals can look ahead. It draws nothing: src/render/avalanche.js does.
import { clamp, lerp, mod, smoothstep } from '../core/math.js';
import { Math } from '../core/steady.js';

/** ahead: metres before the slope where a bird sets it off. warn: seconds from there until the wave breaks out. v: how fast its front runs. flow: seconds the snow moves at one place. gone: when the last of it has sunk away. again: seconds until the slope can go once more.
 *  edge: metres from the middle of the road where the snow begins, on the mountain's side. carry: the speed it takes you to. */
export const SLIDE = { ahead: 78, warn: 1.7, v: 59, flow: 4.2, gone: 7.6, again: 9.4, edge: 1, carry: 66, push: 20 };
export const BLOCK = { n: 4, v: 35, r: 1.35, after: 0.7, every: 0.62 };
/** back: metres from the ramp's lip to the end of the moment. */
export const KICK = { back: 34, len: 11, h: 1.7, from: 2.4, to: 9.6, v: 7.6 };

/** The crest at the front and the swells that follow it: seconds after the front, how long they are, how high. */
export const SWELLS = [[0.26, 0.17, 1], [1.45, 0.2, 0.5], [2.7, 0.22, 0.38]];
const isSlide = (q) => q.kind === 'avalanche';
/** One entry for every avalanche of a road or a tour; t: when it was last set off. */
export const slidesOf = (track) => (track.legs ?? [track]).flatMap((t, leg) => (t.moments ?? []).flatMap((q, i) => (isSlide(q) ? [{ leg, i, t: -99 }] : [])));
export const slideAt = (slides, leg, i) => slides?.find((e) => e.leg === leg && e.i === i) ?? null;
/** Seconds since the front passed a spot x metres into the slope: negative while it has yet to come. */
export const ageAt = (e, x, time) => time - e.t - SLIDE.warn - x / SLIDE.v;
export const lipOf = (q) => q.s1 - KICK.back;

/** How deep the snow lies x metres into the slope of a moment len long, w metres in from its edge, a seconds after the front. The wave is a crest that stands higher towards the mountain. The picture uses the same sum. */
export function depth(x, w, a, len) {
  if (a <= 0 || a >= SLIDE.gone || w <= 0) return 0;
  const ends = smoothstep(0, 16, x) * smoothstep(len, len - 16, x), body = (0.2 + 0.6 * smoothstep(0, 4, w)) * smoothstep(0, 0.3, a) * (1 - smoothstep(SLIDE.flow, SLIDE.gone, a));
  let crest = 0; for (const [at, wide, high] of SWELLS) { const k = (a - at) / wide; if (k * k < 12) crest += high * Math.exp(-k * k); }
  return ends * (body + smoothstep(0, 0.2, a) * lerp(0.3, 9, smoothstep(2, 17, w)) * crest);
}
/** The packed ramp, always there. */
export const rampAt = (q, s, d) => { const u = (s - lipOf(q) + KICK.len) / KICK.len, w = q.side * d; return u <= 0 || u > 1 ? 0 : KICK.h * u * u * smoothstep(KICK.from - 0.9, KICK.from + 0.5, w) * smoothstep(KICK.to + 0.9, KICK.to - 0.5, w); };
/** How far above the road the ground really is at a spot: snow, wave and ramp. */
export function snowTop(track, slides, leg, s, d, time) {
  if (!slides?.length) return 0;
  for (const e of slides) { if (e.leg !== leg) continue; const q = track.moments[e.i]; if (s < q.s0 || s > q.s1) continue; return depth(s - q.s0, q.side * d - SLIDE.edge, ageAt(e, s - q.s0, time), q.s1 - q.s0) + rampAt(q, s, d); }
  return 0;
}

/** Blocks of ice that ride along, slower than a bird that is carried. */
export function blocksOf(q, e, time) {
  const out = [], len = lipOf(q) - KICK.len - 6 - q.s0;
  for (let j = 0; j < BLOCK.n; j++) { const run = time - e.t - SLIDE.warn - BLOCK.after - j * BLOCK.every, x = 14 + BLOCK.v * run; if (run < 0 || x > len) continue; const turn = Math.floor(e.t * 7) + j * 5 + e.i; out.push({ j, x, s: q.s0 + x, d: q.side * (5.4 + 2.9 * Math.sin(turn * 2.4 + x * 0.018)), k: smoothstep(0, 0.35, run) * smoothstep(len, len - 12, x) }); }
  return out;
}

/** One step of the snow for one bird, right after it has moved. start: may this bird set it off? A computer that only looks ahead for its own bird may not. */
export function touchSnow(r, track, slides, time, dt, fling, start = true) {
  if (!slides.length) return; const leg = r.leg ?? 0; if (r.snowT > 0) r.snowT -= dt;
  for (const e of slides) {
    if (e.leg !== leg) continue; const q = track.moments[e.i], x = r.s - q.s0, len = q.s1 - q.s0; if (x < -SLIDE.ahead || x > len) { continue; }
    if (start && x < 0 && r.fwd > 5 && time - e.t > SLIDE.again) e.t = time;
    if (x < 0) { r.ridden = 0; continue; }
    const a = ageAt(e, x, time), w = q.side * r.d - SLIDE.edge, high = r.y - track.heightAt(r.s, r.d), lip = lipOf(q);
    if (r.grounded && r.fwd > 12 && r.s >= lip - 0.6 && r.s < lip + 5 && w + SLIDE.edge > KICK.from && w + SLIDE.edge < KICK.to && !(r.snowT > 0)) { r.y += rampAt(q, lip, r.d) + depth(lip - q.s0, w, a, len); fling(r, KICK.v); r.snowT = 1.2; r.events.push({ type: 'fling', say: r.ridden > 1 ? 'Off the wave!' : 'Snow jump!' }); continue; }
    if (w < 0.6 || a < 0 || a > SLIDE.gone || high > 2.5) continue;
    const c = track.sample(r.s), fx = Math.sin(c.psi), fz = Math.cos(c.psi), v = r.vx * fx + r.vz * fz;
    if (a < SLIDE.flow) {
      if (r.grounded && Math.abs(r.d) < c.half + 2) { const add = clamp((SLIDE.carry - v) * 2.2, 0, SLIDE.push) * smoothstep(0, 0.35, a) * dt; r.vx += fx * add; r.vz += fz * add; r.ridden = (r.ridden ?? 0) + dt; if (r.ridden > 0.25 && r.ridden - dt <= 0.25) r.events.push({ type: 'surf' }); }
      if (!(r.snowT > 0) && high < 2) for (const b of blocksOf(q, e, time)) { if (b.k < 0.5 || Math.abs(b.s - r.s) > BLOCK.r + 1 || Math.hypot(b.s - r.s, b.d - r.d) > BLOCK.r + 0.75) continue; const side = Math.sign(r.d - b.d) || -q.side; r.vx = r.vx * 0.78 - fz * side * 6; r.vz = r.vz * 0.78 + fx * side * 6; r.snowT = 1.1; if (r.drift.mode === 'drift') { Object.assign(r.drift, { mode: 'none', charge: 0, tier: 0 }); r.events.push({ type: 'driftEnd', tier: 0 }); } r.events.push({ type: 'wall', force: 0.6, side: -side }, { type: 'bonk', say: 'Ice!', kind: 'ice' }); break; }
    } else if (r.grounded && r.speed > 26) { const k = Math.exp(-0.42 * (1 - smoothstep(SLIDE.gone - 1.6, SLIDE.gone, a)) * dt); r.vx *= k; r.vz *= k; if (!(r.deep > time)) { r.deep = time + 6; r.events.push({ type: 'deep' }); } }
  }
}

/** Where a rival should be on its way through: null when there is nothing to decide. bold: does it go for the ride? */
export function snowLane(track, slides, leg, s, d, v, time, bold) {
  for (const e of slides ?? []) {
    if (e.leg !== leg) continue; const q = track.moments[e.i], ahead = mod(q.s0 - s, track.L); if (s > lipOf(q) || (s < q.s0 && ahead > 55)) continue;
    const go = Math.max(v, 12), x = Math.max(0, s - q.s0) + go * 0.45, a = ageAt(e, x, time + Math.max(0, x + q.s0 - s) / go), side = q.side, moving = a > -0.6 && a < SLIDE.flow - 0.5, still = a >= SLIDE.flow - 0.5 && a < SLIDE.gone - 0.8, near = lipOf(q) - s < 75;
    if (!bold || (still && !near)) return still || (!bold && a > -0.6 && a < SLIDE.gone) ? Math.min(side * d, -1.6) * side : null;
    if (!moving && !near) return null;
    let to = clamp(side * d, 3.4, 8.4); for (const b of blocksOf(q, e, time)) { const g = b.s - s; if (g < -3 || g > 34) continue; const at = side * b.d; if (Math.abs(at - to) < BLOCK.r + 2) to = at > 6 ? at - BLOCK.r - 2.1 : at + BLOCK.r + 2.1; } return side * clamp(to, 2.6, 9.2);
  }
  return null;
}
