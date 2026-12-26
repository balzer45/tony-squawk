import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOMES, STYLES } from '../src/core/data.js';
import { readFileSync } from 'node:fs';
import { parseCode, planTour } from '../src/track/library.js';
import { lookOf, styleFor, STYLE_KEYS } from '../src/render/styles.js';

test('every biome has a home style: the first seven share none, nor do the ten that came later, nor the five newest', () => {
  const homes = Object.values(BIOMES).map((b) => b.style); assert.equal(homes.length, 22);   // more maps than styles
  assert.ok(homes.every((s) => STYLES[s])); for (const set of [homes.slice(0, 7), homes.slice(7, 17), homes.slice(17)]) assert.equal(new Set(set).size, set.length);
});
test('a race, a tour and the campaign draw every world in its own style, and the pixels are gone', () => {
  assert.ok(!STYLES.arcade); assert.ok(!Object.values(BIOMES).slice(0, 17).some((b) => Object.values(BIOMES).slice(17).some((q) => q.style === b.style)), 'the newest look like nothing before them'); assert.ok(!/"style"/.test(readFileSync(new URL('../data/campaign.json', import.meta.url), 'utf8')));
  for (const b of Object.keys(BIOMES)) assert.equal(parseCode(`${b}/A/OPART/60S`).layout, BIOMES[b].style); for (const s of 'ABCDEFGH') for (const q of planTour(s, 3)) assert.equal(q.layout, BIOMES[q.biome].style);
});
test('the party can still put any style on any biome; unknown choices fall back to the biome', () => {
  for (const b of Object.keys(BIOMES)) {
    for (const s of STYLE_KEYS) { const l = lookOf(b, s); assert.equal(l.key, s); assert.equal(STYLE_KEYS[l.index], s); assert.equal(l.ink.length, 5); assert.ok(l.skyDim > 0 && l.skyDim <= 1 && l.light > 0.3); }
    for (const s of ['map', undefined, null, 'nope', 'toString']) assert.equal(styleFor(b, s), BIOMES[b].style);
  }
});
