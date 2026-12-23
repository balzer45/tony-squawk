import test from 'node:test';
import assert from 'node:assert/strict';
import { trackFromCode, formatCode } from '../src/track/library.js';
import { BIOMES } from '../src/core/data.js';
import { WONDERS } from '../src/track/wonders.js';

const make = (b, seed, layout) => trackFromCode(formatCode({ biome: b, seed, layout })), kinds = (t) => [...t.passages.map((p) => p.kind), ...t.landmarks.map((l) => l.kind), ...t.launchers.map(() => 'launch'), ...t.movers.map((m) => m.kind)];
const plain = (t) => JSON.stringify([t.passages, t.landmarks, t.launchers, t.movers, t.rings]);

test('every level type has its own sights, and no two share a landmark', () => {
  const names = Object.keys(BIOMES); assert.deepEqual(Object.keys(WONDERS).sort(), [...names].sort());
  const seen = new Map(); for (const b of names) { const t = new Set(), found = []; for (let i = 0; i < 6; i++) found.push(...make(b, `SIGHT-${i}`).landmarks.map((l) => l.kind)); for (const k of found) t.add(k); assert.ok(t.size >= 1, `${b} has landmarks`); for (const k of t) { assert.ok(!seen.has(k), `${k} belongs to ${seen.get(k)} and ${b}`); seen.set(k, b); } }
});
test('sights come from the seed: the same code repeats them, another code does not', () => {
  for (const b of Object.keys(BIOMES)) { assert.equal(plain(make(b, 'TWIN')), plain(make(b, 'TWIN'))); assert.notEqual(plain(make(b, 'TWIN')), plain(make(b, 'OTHER'))); }
});
test('original roads keep their feel: scenery only, nothing that throws or blocks a racer', () => {
  for (const b of Object.keys(BIOMES)) { const t = make(b, 'OLD-DAYS', 'classic'); assert.equal(t.launchers.length + t.movers.length + t.rings.length, 0, b); }
});
test('landmarks stand clear of every part of the road', () => {
  for (const b of Object.keys(BIOMES)) for (let i = 0; i < 3; i++) { const t = make(b, `CLEAR-${i}`); for (const l of t.landmarks) { if (l.over) continue; let d = Infinity; for (let s = 0; s < t.L; s += 6) { const p = t.sample(s); d = Math.min(d, Math.hypot(p.x - l.x, p.z - l.z)); } assert.ok(d > 12, `${b} ${l.kind} is ${d.toFixed(0)} m from the road`); } }
});
