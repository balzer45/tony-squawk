import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOMES, STYLES } from '../src/core/data.js';
import { lookOf, styleFor, STYLE_KEYS } from '../src/render/styles.js';

test('every biome has a home style: the first seven share none, nor do the ten that came later', () => {
  const homes = Object.values(BIOMES).map((b) => b.style); assert.equal(homes.length, 17);   // more maps than styles
  assert.ok(homes.every((s) => STYLES[s])); for (const set of [homes.slice(0, 7), homes.slice(7)]) assert.equal(new Set(set).size, set.length);
});
test('any style can be put on any biome; unknown choices fall back to the biome', () => {
  for (const b of Object.keys(BIOMES)) {
    for (const s of STYLE_KEYS) { const l = lookOf(b, s); assert.equal(l.key, s); assert.equal(STYLE_KEYS[l.index], s); assert.equal(l.ink.length, 5); assert.ok(l.skyDim > 0 && l.skyDim <= 1 && l.light > 0.3); }
    for (const s of ['map', undefined, null, 'nope', 'toString']) assert.equal(styleFor(b, s), BIOMES[b].style);
  }
});
