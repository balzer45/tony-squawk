// What a Grand Tour of the quest adds to a race: golden stamps beside the road, and doors that close. Part of the simulation, so the same everywhere.
import { makeRng } from '../core/rng.js';
import { Math } from '../core/steady.js';

/** How many stamps stand in every world, how high their middle is, and how close is close enough: along the road, across it, up. */
export const PER = 3, HIGH = 2.2; const NEAR = [2.8, 3.4, 4.5];
/** Three to a world, one in each third, always on the road but never in the middle of it. */
export function stampsOf(track) {
  return (track.legs ?? [track]).flatMap((t, leg) => { const rng = makeRng(`${t.code}/stamps`); return Array.from({ length: PER }, (_, j) => {
    let s, d; for (let n = 0; n < 40; n++) { s = t.goal * (0.14 + 0.28 * j + 0.2 * rng.next()); const half = t.sample(s).half; d = (rng.next() < 0.5 ? -1 : 1) * half * rng.range(0.3, 0.72); if (free(t, s, d)) break; }
    const p = t.sample(s); return { leg, s, d, x: p.x - Math.cos(p.psi) * d, y: t.heightAt(s, d) + HIGH, z: p.z + Math.sin(p.psi) * d, by: -1 };
  }); });
}
/** Not in a geyser, on a ramp, where the road splits, or where something throws you into the air. */
const free = (t, s, d) => !(t.geysers ?? []).some((g) => Math.abs(g.s - s) < 12 && Math.abs(g.d - d) < 6) && ![...(t.ramps ?? []), ...(t.splits ?? []), ...(t.passages ?? [])].some((r) => s > r.s0 - 14 && s < r.s1 + 50) && !(t.launchers ?? []).some((l) => s > l.s - 12 && s < l.s + 110) && !(t.moments ?? []).some((m) => s > m.s0 - 20 && s < m.s0 + m.len + 60) && !(t.movers ?? []).some((m) => Math.abs(m.s - s) < 16);
/** Anybody in the crew picks one up for everybody. */
export function touchStamps(sim) {
  for (const r of sim.racers) { if (r.human < 0 || r.out || r.finished || r.warp > 0) continue; sim.stamps.forEach((q, i) => { if (q.by >= 0 || q.leg !== r.leg || Math.abs(r.s - q.s) > NEAR[0] || Math.abs(r.d - q.d) > NEAR[1] || Math.abs(r.y + HIGH - q.y) > NEAR[2]) return; q.by = r.id; sim.got++; for (const o of sim.racers) if (o.human >= 0) o.events.push({ type: 'stamp', i, n: sim.got, need: sim.need, mine: o === r }); }); }
}
/** How many each door lets through: fewer every time, and three at the last. */
export const doorsFor = (runners, doors) => Array.from({ length: doors }, (_, k) => Math.max(Math.min(3, runners), Math.round(runners - (Math.max(0, runners - 3) * (k + 1)) / doors)));
/** Somebody ran into the door at the end of a world. When it has let its number through it closes, and whoever is still on this side of it is out. */
export function throughDoor(sim, leg) {
  if (++sim.through[leg] < sim.doors[leg]) return;
  const late = sim.racers.filter((r) => !r.out && !r.finished && ((r.leg ?? 0) < leg || (r.leg === leg && !(r.warp > 0)))).sort((a, b) => a.dist - b.dist);
  late.forEach((r, i) => { r.out = true; r.outAt = sim.time + i * 1e-4; r.finishTime = sim.time; r.events.push({ type: 'eliminated' }); });
  for (const r of sim.racers) if (!r.out && r.human >= 0) r.events.push({ type: 'door', left: sim.doors[leg] });
}
