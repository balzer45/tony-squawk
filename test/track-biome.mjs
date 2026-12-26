import test from 'node:test';
import { assert, generateTrack, TRACK_DEFAULTS, RaceSim, STEP, createFlamingo, stepFlamingo, placeOnTrack, NO_INPUT, BASE, BIOMES, AI_DATA, trackFromCode, parseCode, SEEDS, plane, drive, at, field, runRace } from './helpers.mjs';
import { genFor } from '../src/track/library.js';

export const trackBiome = (id, layout = BIOMES[id].style, count = 60) => test(`${id} drawn by ${layout}, ${count} seeds: closed, non-crossing, within its own limits`, () => {
  { const gen = genFor(id, layout);
    let attempts = 0, worst = 0; const n = { splits: 0, ramps: 0, geysers: 0, pads: 0, patches: 0 }, len = [];
    for (const seed of SEEDS.slice(0, count)) {
      const o = { ...TRACK_DEFAULTS, ...gen }, t = generateTrack(seed, gen); attempts += t.attempt + 1; worst = Math.max(worst, t.attempt + 1); len.push(t.L);
      for (const k of Object.keys(n)) n[k] += t[k].length;
      for (let i = 0; i < t.N; i++) {
        const j = (i + 1) % t.N, gap = Math.hypot(t.x[j] - t.x[i], t.z[j] - t.z[i]);
        assert.ok(gap < t.ds * 1.1, `${id} ${seed}: gap`);
        assert.ok(Math.abs(t.kappa[i]) * o.minRadius <= 1.13, `${id} ${seed}: hairpin`);
        assert.ok(Math.abs(t.y[j] - t.y[i]) / t.ds <= o.maxSlope + 1e-6, `${id} ${seed}: cliff`);
        assert.ok(t.half[i] >= o.halfMin - 1e-6);
      }
      // Brute-force crossing test, independent of the generator's own check.
      const side = (ax, az, bx, bz, cx, cz) => (bx - ax) * (cz - az) - (bz - az) * (cx - ax);
      for (let i = 0; i < t.N; i++) for (let j = i + 2; j < t.N; j++) {
        if (i === 0 && j === t.N - 1) continue;
        if (Math.abs(t.x[i] - t.x[j]) > 5 || Math.abs(t.z[i] - t.z[j]) > 5) continue;
        const b2 = (i + 1) % t.N, d = (j + 1) % t.N, X = t.x, Z = t.z;
        const cross = side(X[i], Z[i], X[b2], Z[b2], X[j], Z[j]) * side(X[i], Z[i], X[b2], Z[b2], X[d], Z[d]) < -1e-9 && side(X[j], Z[j], X[d], Z[d], X[i], Z[i]) * side(X[j], Z[j], X[d], Z[d], X[b2], Z[b2]) < -1e-9; /* on a dead straight piece both are nought, give or take the last digit */
        assert.ok(!cross, `${id} ${seed}: crosses itself`);
      }
    }
    console.log(`  ${id}/${layout}: ${(attempts / count).toFixed(1)} attempts (worst ${worst}), ${Math.round(Math.min(...len))}-${Math.round(Math.max(...len))} m, per track ${Object.entries(n).map(([k, v]) => `${k} ${(v / count).toFixed(1)}`).join(', ')}`);
  }
});

