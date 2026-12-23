import assert from 'node:assert/strict';
import { generateTrack, TRACK_DEFAULTS } from '../src/track/TrackGenerator.js';
import { RaceSim, STEP } from '../src/sim/RaceSim.js';
import { createFlamingo, stepFlamingo, placeOnTrack, NO_INPUT } from '../src/sim/FlamingoPhysics.js';
import { BIOMES, AI_DATA } from '../src/core/data.js';
import { trackFromCode, parseCode } from '../src/track/library.js';
import { makeField, toEntrant } from '../src/game/Campaign.js';
import { BASE } from '../src/sim/tuning.js';


export const SEEDS = Array.from({ length: 200 }, (_, i) => `TEST-${i}`);

/** Endless flat plane: isolates handling from track shape. */
export const plane = (surface = 'asphalt', extra = {}) => ({
  L: 1e6, shoulder: 1e6, sample: () => ({ x: 0, y: 0, z: 0, psi: 0, kappa: 0, half: 1e6, bank: 0 }),
  project(x, z, o) { o.s = z; o.d = -x; }, heightAt: () => 0, surfaceAt: () => surface, ...extra,
});
export const drive = (f, track, secs, inp) => {
  const log = [];
  for (let t = 0; t < secs; t += STEP) { stepFlamingo(f, { ...NO_INPUT, ...(typeof inp === 'function' ? inp(t, f) : inp) }, STEP, track); log.push(...f.events.splice(0)); }
  return log;
};
export const at = (v, track = plane(), mods) => { const f = createFlamingo(0, { mods }); placeOnTrack(f, track, 0, 0); f.vz = v; f.speed = f.fwd = v; f.gear = v > 38 ? 4 : v > 27 ? 3 : 2; return f; };

export const field = (code, li, n = 8) => makeField(code, n, li).map((a) => toEntrant(a, li, code));
export const runRace = (code, li, opts = {}, n = 8) => {
  const track = trackFromCode(code), sim = new RaceSim(track, field(code, li, n), opts);
  while (sim.phase !== 'done' && sim.time < 600) { sim.step([]); for (const r of sim.racers) { r.events.length = 0; } }
  for (const r of sim.racers) assert.ok(Number.isFinite(r.x + r.y + r.z), 'finite');
  assert.equal(sim.phase, 'done', `${code} league ${li} did not finish`);
  return sim;
};


export { assert, generateTrack, TRACK_DEFAULTS, RaceSim, STEP, createFlamingo, stepFlamingo, placeOnTrack, NO_INPUT, BASE, BIOMES, AI_DATA, trackFromCode, parseCode, makeField, toEntrant };
