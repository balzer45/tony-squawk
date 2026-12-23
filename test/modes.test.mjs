import test from 'node:test';
import { assert, generateTrack, TRACK_DEFAULTS, RaceSim, STEP, createFlamingo, stepFlamingo, placeOnTrack, NO_INPUT, BASE, BIOMES, AI_DATA, trackFromCode, parseCode, SEEDS, plane, drive, at, field, runRace } from './helpers.mjs';

test('a race replays identically', () => { const a = runRace('SALT/REP', 2).ranked.map((r) => [r.key, r.finishTime]); assert.deepEqual(runRace('SALT/REP', 2).ranked.map((r) => [r.key, r.finishTime]), a); });

test('elimination drops one bird per lap until one is left; rally runs point to point', () => {
  const e = runRace('CONCRETE/ELIM', 1, { mode: 'elimination' }, 6);
  assert.equal(e.racers.filter((r) => r.out).length, 5); assert.deepEqual(e.ranked.map((r) => r.rank), [1, 2, 3, 4, 5, 6]);
  const r = runRace('VOLCANO/RUN/RALLY', 2, { mode: 'rally' });
  assert.equal(r.ranked[0].lapTimes.length, 1); assert.ok(r.ranked[0].dist >= r.track.goal);
});

test('reversing over the line does not award a lap', () => {
  const track = generateTrack('CHEAT'), sim = new RaceSim(track, [{}]);
  sim.phase = 'racing'; sim.time = 0; const f = sim.racers[0];
  for (let i = 0; i < 120 * 20; i++) sim.step([{ ...NO_INPUT, ...(Math.floor(i / 360) % 2 ? { brake: 1 } : { throttle: 0.5 }) }]);
  assert.equal(f.lapTimes.length, 0);
});
