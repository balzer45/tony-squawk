import test from 'node:test';
import { assert, BIOMES, runRace } from './helpers.mjs';
import { trackBiome } from './track-biome.mjs';
/** One art style's roads on every map, then a full rival field racing on each. */
export function trackStyle(style) {
  for (const id of Object.keys(BIOMES)) trackBiome(id, style, 12);
  test(`rivals race cleanly on ${style} roads everywhere`, () => { for (const id of Object.keys(BIOMES)) { const sim = runRace(`${id}/RACE-1/${style}`, 2), resets = sim.racers.reduce((n, r) => n + r.stats.resets, 0); assert.ok(resets < 6, `${id}: ${resets} resets`); } });
}
