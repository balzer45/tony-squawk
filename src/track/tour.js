// The Grand Tour: five to seven worlds in one race, joined end to end by portals. Every leg is a stage of its own with its own ground, so a bird is on one leg at a time (f.leg) and
// everything that asks about the road asks roadOf() which road that is. A bird's s and position belong to its leg; its dist runs on through the whole tour.
import { wrapAngle } from '../core/math.js';
import { Math } from '../core/steady.js';

/** What a portal needs to know: how wide it stands and how high its middle is above the road. */
export const PORTAL = { r: 23, up: 13.5 };
export const roadOf = (track, f) => (track.legs ? track.legs[f.leg ?? 0] : track);
/** Can these two birds meet at all? */
export const together = (a, b) => a.leg === b.leg;

/** legs: finished rally stages. The road past a portal is cut off, so nothing sticks out behind it. */
export function joinLegs(code, seed, legs) {
  const starts = [0]; for (const t of legs) starts.push(starts.at(-1) + t.goal);
  const own = legs.map((t, k) => Object.assign(t, { tour: { k, n: legs.length }, tail: k < legs.length - 1 ? 8 : 150 }));
  return { tour: true, code, seed, legs: own, starts, goal: starts.at(-1), L: starts.at(-1) + 1000, biome: own[0].biome, layout: own[0].layout };
}

/** Carry a bird that has run into the portal at the end of its leg out of the one in the next world: same place across the road, same height, same speed. Returns true if it went. */
export function takePortal(f, track) {
  const { legs, starts } = track; if (!legs || (f.leg ?? 0) >= legs.length - 1 || f.dist < starts[f.leg + 1]) return false;
  const a = legs[f.leg], b = legs[f.leg + 1], from = a.sample(f.s), s = f.dist - starts[f.leg + 1], to = b.sample(s), high = f.y - a.heightAt(f.s, f.d), turn = wrapAngle(to.psi - from.psi);
  const cos = Math.cos(turn), sin = Math.sin(turn), { vx, vz } = f;
  f.leg++; f.s = s; f.d = (f.d / (from.half + a.shoulder)) * (to.half + b.shoulder);
  f.x = to.x - Math.cos(to.psi) * f.d; f.z = to.z + Math.sin(to.psi) * f.d; f.y = b.heightAt(s, f.d) + high;
  f.psi += turn; f.vx = vx * cos + vz * sin; f.vz = vz * cos - vx * sin; f.surface = b.surfaceAt(s, f.d); f.wonderT = 0; f.ringAt = undefined; f.warT = 0;
  return true;
}
