import test from 'node:test';
import { assert, generateTrack, TRACK_DEFAULTS, RaceSim, STEP, createFlamingo, stepFlamingo, placeOnTrack, NO_INPUT, BASE, BIOMES, AI_DATA, trackFromCode, parseCode, SEEDS, plane, drive, at, field, runRace } from './helpers.mjs';
import { newSave, normalise } from '../src/game/Save.js';
import { startEvent, currentRace } from '../src/game/Campaign.js';
import { genFor } from '../src/track/library.js';

test('share codes round-trip and always resolve to a track', () => {
  assert.deepEqual(parseCode('frozen/abc'), { biome: 'frozen', seed: 'ABC', rally: false, layout: 'glass' });
  assert.equal(trackFromCode('VOLCANO/HOT-1/RALLY').goal > 1000, true);
  assert.ok(trackFromCode('  weird <seed>!! ').L > 0); assert.ok(trackFromCode('').L > 0);
});

test('same seed gives the same track, different seed differs', () => {
  const a = generateTrack('PINK-1'), b = generateTrack('PINK-1'), c = generateTrack('PINK-2');
  assert.deepEqual(a, b); assert.notDeepEqual(a.x, c.x);
});


test('adding World on Fire took about one bare seed in six and World War Two one in seven; the rest keep their biome', async () => {
  const { hashString } = await import('../src/core/rng.js'), old = ['salt', 'boardwalk', 'volcano', 'concrete', 'frozen']; let fire = 0, war = 0;
  for (let i = 0; i < 1200; i++) { const s = `SEED-${i}`, b = parseCode(s).biome; if (hashString(s + '/war') % 7 === 0) { assert.equal(b, 'war'); war++; } else if (b === 'fire') fire++; else assert.equal(b, old[hashString(s + '/biome') % 5]); }
  assert.ok(fire > 115 && fire < 235 && war > 115 && war < 235, `${fire} ${war}`); assert.equal(parseCode('war/abc').biome, 'war'); assert.equal(parseCode('fire/abc').biome, 'fire');
});

test('the art style is part of the share code, and changes the road', () => {
  const own = trackFromCode('BOARDWALK/SHAPE-1'), same = trackFromCode('boardwalk/shape-1/liquid'), art = trackFromCode('boardwalk/shape-1/opart'), old = trackFromCode('BOARDWALK/SHAPE-1/CLASSIC');
  assert.equal(own.code, 'BOARDWALK/SHAPE-1'); assert.equal(same.code, own.code); assert.equal(art.code, 'BOARDWALK/SHAPE-1/OPART'); assert.equal(trackFromCode('boardwalk/shape-1/opart/rally').code, 'BOARDWALK/SHAPE-1/RALLY/OPART'); assert.equal(trackFromCode('BOARDWALK/SHAPE-1/RALLY/OPART').layout, 'opart');
  assert.equal(new Set([own, art, old].map((t) => t.L.toFixed(3))).size, 3); assert.deepEqual(generateTrack('SHAPE-1', genFor('boardwalk', 'classic')).x, old.x, 'classic roads have no style of their own');
});
test('styles really drive differently', () => {
  const feel = (style) => { let bend = 0, tight = 0, flips = 0, L = 0; for (const s of ['A', 'B', 'C', 'D', 'E', 'F']) { const t = trackFromCode(`VOLCANO/FEEL-${s}/${style}`); let was = 0; for (const k of t.kappa) { bend += Math.abs(k) > 1 / 250 ? 1 : 0; tight += Math.abs(k) > 1 / 45 ? 1 : 0; const g = Math.abs(k) > 1 / 250 ? Math.sign(k) : 0; if (g && g !== was) { flips += was ? 1 : 0; was = g; } } L += t.N; } return { bend: bend / L, tight: tight / L, flips: flips / 6 }; };
  const f = Object.fromEntries(['liquid', 'blacklight', 'poster', 'opart', 'glass', 'space', 'inferno', 'comic'].map((s) => [s, feel(s)])); console.log(Object.entries(f).map(([k, v]) => `  ${k}: bending ${(v.bend * 100).toFixed(0)}%, tight ${(v.tight * 100).toFixed(0)}%, ${v.flips.toFixed(1)} direction changes`).join('\n'));
  assert.ok(f.space.bend > f.glass.bend * 1.4 && f.liquid.tight < f.blacklight.tight && f.liquid.tight < f.opart.tight && f.poster.flips > f.liquid.flips);
});
test('times and favorites from before the styles shaped roads move to the original roads, once', () => {
  const old = { ...newSave(), records: { 'SALT/A': 30, 'FIRE/B/RALLY': 80 }, favorites: ['SALT/A'] }; delete old.layouts;
  const s = normalise(JSON.parse(JSON.stringify(old))); assert.deepEqual(s.records, { 'SALT/A/CLASSIC|short': 30, 'FIRE/B/RALLY/CLASSIC|short': 80 }); assert.deepEqual(s.favorites, ['SALT/A/CLASSIC']); assert.equal(trackFromCode(s.favorites[0]).code, s.favorites[0]);
  s.records['SALT/A'] = 28; assert.deepEqual(normalise(JSON.parse(JSON.stringify(s))).records, s.records);
});
test('an event can name its own art style, and its road follows', () => {
  for (const [id, style] of [['pond-drift', 'poster'], ['lagoon-drift', 'space'], ['world-drift', 'blacklight']]) { const s = newSave(); startEvent(s, id); const r = currentRace(s); assert.equal(r.style, style); assert.equal(trackFromCode(r.code).layout, style); }
  const s = newSave(); startEvent(s, 'marsh-drift'); assert.equal(trackFromCode(currentRace(s).code).layout, 'poster');
});
