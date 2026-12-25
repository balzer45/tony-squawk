import test from 'node:test';
import { STYLES } from '../src/core/data.js';
import { assert, BIOMES, runRace } from './helpers.mjs';
import { trackBiome } from './track-biome.mjs';
// The first seven maps in every style, and three of the ten later ones in turn: each of those meets several styles, and every style several of them.
const ALL = Object.keys(BIOMES), LATER = ALL.slice(7), mapsFor = (style) => { const k = Object.keys(STYLES).indexOf(style); return [...ALL.slice(0, 7), ...[0, 3, 7].map((n) => LATER[(k + n) % LATER.length])]; };
/** One art style's roads on every map, then a full rival field racing on each. */
export function trackStyle(style) {
  for (const id of mapsFor(style)) trackBiome(id, style, 12);
  test(`rivals race cleanly on ${style} roads everywhere`, () => { for (const id of mapsFor(style)) { const sim = runRace(`${id}/RACE-1/${style}`, 2), resets = sim.racers.reduce((n, r) => n + r.stats.resets, 0); assert.ok(resets < 6, `${id}: ${resets} resets`); } });
}
