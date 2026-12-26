import test from 'node:test';
import { assert, generateTrack, TRACK_DEFAULTS, RaceSim, STEP, createFlamingo, stepFlamingo, placeOnTrack, NO_INPUT, BASE, BIOMES, AI_DATA, trackFromCode, parseCode, SEEDS, plane, drive, at, field, runRace } from './helpers.mjs';

export const aiField = (biome) => test(`AI fields finish on ${biome} in every league, faster each tier`, () => {
  {
    const row = AI_DATA.leagues.map((_, li) => { let best = 0, spread = 0, hits = 0, resets = 0, drift = 0;
      for (const s of ['A', 'B', 'C']) { const sim = runRace(`${biome}/T-${s}`, li); const t = sim.ranked.map((r) => r.finishTime); best += t[0] / 3; spread += (t.at(-1) - t[0]) / 3; hits += sim.racers.reduce((n, r) => n + r.stats.wallHits, 0) / 24; resets += sim.racers.reduce((n, r) => n + r.stats.resets, 0); drift += Math.max(...sim.racers.map((r) => r.stats.driftScore / r.finishTime)) / 3; }
      return { best, spread, hits, resets, drift }; });
    console.log(`  ${biome.padEnd(9)} win ${row.map((r) => r.best.toFixed(0)).join('/')} s | spread ${row.map((r) => r.spread.toFixed(0)).join('/')} | hits per bird ${row.map((r) => r.hits.toFixed(1)).join('/')} | resets ${row.map((r) => r.resets).join('/')} | top drift/s ${row.map((r) => r.drift.toFixed(1)).join('/')}`);
    /* The top leagues are only a percent apart and one bad corner decides three races, so a pair that looks wrong is run on six more roads before it counts. */
    const mean = (li) => ['D', 'E', 'F', 'G', 'H', 'I'].reduce((n, s) => n + runRace(`${biome}/T-${s}`, li).ranked[0].finishTime / 6, 0) * (2 / 3) + row[li].best / 3;
    for (let i = 1; i < row.length; i++) assert.ok(row[i].best < row[i - 1].best || (row[i].best < row[i - 1].best * 1.01 && mean(i) < mean(i - 1)), `${biome}: league ${i} is not faster`);
    assert.ok(row.reduce((n, r) => n + r.resets, 0) < 12, `${biome}: too many resets`);
  }
});

