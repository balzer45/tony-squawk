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

test('a world has one look and one kind of road: an art style in an old code is read over', () => {
  const own = trackFromCode('BOARDWALK/SHAPE-1'), old = trackFromCode('BOARDWALK/SHAPE-1/CLASSIC'); for (const c of ['boardwalk/shape-1/liquid', 'boardwalk/shape-1/opart', 'boardwalk/shape-1/arcade']) assert.equal(trackFromCode(c), own, c);
  assert.equal(own.code, 'BOARDWALK/SHAPE-1'); assert.equal(trackFromCode('boardwalk/shape-1/opart/rally').code, 'BOARDWALK/SHAPE-1/RALLY'); assert.notEqual(own.L.toFixed(3), old.L.toFixed(3)); assert.deepEqual(generateTrack('SHAPE-1', genFor('boardwalk', 'classic')).x, old.x);
});
test('worlds really drive differently', () => {
  const feel = (b) => { let bend = 0, tight = 0, flips = 0, L = 0; for (const s of ['A', 'B', 'C', 'D', 'E', 'F']) { const t = trackFromCode(`${b}/FEEL-${s}`); let was = 0; for (const k of t.kappa) { bend += Math.abs(k) > 1 / 250 ? 1 : 0; tight += Math.abs(k) > 1 / 45 ? 1 : 0; const g = Math.abs(k) > 1 / 250 ? Math.sign(k) : 0; if (g && g !== was) { flips += was ? 1 : 0; was = g; } } L += t.N; } return { bend: bend / L, tight: tight / L, flips: flips / 6 }; };
  const f = Object.fromEntries(Object.keys(BIOMES).map((b) => [b, feel(b)])); console.log(Object.entries(f).map(([k, v]) => `  ${k}: bending ${(v.bend * 100).toFixed(0)}%, tight ${(v.tight * 100).toFixed(0)}%, ${v.flips.toFixed(1)} direction changes`).join('\n'));
  assert.ok(f.temple.bend > f.frozen.bend * 3 && f.boardwalk.tight < f.concrete.tight && f.sunken.flips > f.boardwalk.flips * 2 && f.dawn.bend > f.bazaar.bend * 2 && f.cavern.tight > f.garden.tight * 3 && f.garden.flips > f.metro.flips * 3);
});
test('times and favorites from before the styles shaped roads move to the original roads, once', () => {
  const old = { ...newSave(), records: { 'SALT/A': 30, 'FIRE/B/RALLY': 80 }, favorites: ['SALT/A'] }; delete old.layouts;
  const s = normalise(JSON.parse(JSON.stringify(old))); assert.deepEqual(s.records, { 'SALT/A/CLASSIC|short': 30, 'FIRE/B/RALLY/CLASSIC|short': 80 }); assert.deepEqual(s.favorites, ['SALT/A/CLASSIC']); assert.equal(trackFromCode(s.favorites[0]).code, s.favorites[0]);
  s.records['SALT/A'] = 28; assert.deepEqual(normalise(JSON.parse(JSON.stringify(s))).records, s.records);
});
test('favorites lose the art style they were saved with, and best times of tours are put aside, once', () => {
  const old = { ...newSave(), layouts: 3, records: { 'SALT/A': 30, 'TOUR/B/WORLDS': 300 }, favorites: ['SALT/A/OPART/60S', 'SALT/A/60S', 'FIRE/B'] }, s = normalise(JSON.parse(JSON.stringify(old))); assert.deepEqual(s.favorites, ['SALT/A/60S', 'FIRE/B']); assert.deepEqual(s.records, { 'SALT/A': 30, 'TOUR/B/WORLDS|old': 300 });
  s.records['TOUR/B/WORLDS'] = 280; assert.deepEqual(normalise(JSON.parse(JSON.stringify(s))).records, s.records);
});
test('every race of the campaign is on a road of the world it names', () => {
  for (const [id, biome] of [['pond-drift', 'garden'], ['lagoon-drift', 'cavern'], ['world-drift', 'swamp'], ['marsh-drift', 'volcano']]) { const s = newSave(); startEvent(s, id); const t = trackFromCode(currentRace(s).code); assert.equal(t.biome, biome); assert.equal(t.layout, BIOMES[biome].style); }
});
