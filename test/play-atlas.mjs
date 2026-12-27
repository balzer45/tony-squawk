// Plays one sheet of the Grand Tour quest as a good driver with most of the garage, who also goes for the golden stamps. Every run must be winnable, with a few tries where it is hard.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/game/Campaign.js';
import * as Q from '../src/game/atlas.js';
import { AI_DATA } from '../src/core/data.js';
import { clamp, wrapAngle } from '../src/core/math.js';
import { newSave, normalise } from '../src/game/Save.js';
import { newStory } from '../src/story/state.js';
import { AIDriver } from '../src/sim/AIDriver.js';
import { RaceSim } from '../src/sim/RaceSim.js';
import { trackFromCode } from '../src/track/library.js';

/** Steer for the next stamp when it is near enough to go for. */
function hunt(r, sim, inp) {
  const q = sim.stamps.find((x) => x.by < 0 && x.leg === r.leg && x.s > r.s + 1 && x.s < r.s + 55); if (!q || !r.grounded || r.warp > 0) return inp;
  return { ...inp, drift: false, boost: false, steer: clamp(-3 * wrapAngle(Math.atan2(q.x - r.x, q.z - r.z) - r.psi), -1, 1) };
}
export function playTour(save, corner) {
  const race = C.currentRace(save), sim = new RaceSim(trackFromCode(race.code), race.entrants, race.opts), me = sim.humans()[0], mind = new AIDriver(AI_DATA.archetypes.technical, { corner, pace: 1, reaction: 0.12, wobble: 0.5 }, `stand/${race.code}`);
  while (sim.phase !== 'done' && sim.time < 900) { let inp = mind.control(me, sim, 1 / 120); if (sim.stamps && sim.got < sim.need) inp = hunt(me, sim, inp); sim.step([inp]); for (const r of sim.racers) r.events.length = 0; }
  assert.equal(sim.phase, 'done', race.code); return { sim, me, out: C.finishRace(save, sim) };
}
export const playSheet = (k, corner = 0.985, tries = 6) => test(`sheet ${k + 1} of the Grand Tour can be done`, () => {
  let s = newSave(); s.story = newStory(); for (const L of C.LEAGUES) for (const e of L.events) s.events[e.id] = { best: 1, won: true, runs: 1 }; for (const H of Q.SHEETS.slice(0, k)) for (const e of H.events) s.events[e.id] = { best: 1, won: true, runs: 1 };
  s.players[0].upgrades = C.buildFor(700000); const log = [];
  for (const ev of k < Q.SHEETS.length ? Q.SHEETS[k].events : [Q.FINAL]) {
    assert.ok(C.eventOpen(s, ev.id), ev.id); const got = []; for (let n = 0; n < tries && !Q.passed(s, ev); n++) { C.startEvent(s, ev.id); const { sim, me, out } = playTour(s, corner); assert.ok(out.eventDone); got.push(`${me.out ? 'out ' : ''}${me.rank}${sim.stamps ? ` ${sim.got}/${sim.need}` : ''}${sim.doors ? ` ${sim.through.join('-')} of ${sim.doors.join('-')}` : ''} ${Math.round(sim.time)} s`); s = normalise(JSON.parse(JSON.stringify(s))); }
    log.push(`${ev.kind}: ${got.join(', ')}`); if (!process.env.LOOK) assert.ok(Q.passed(s, ev), log.at(-1)); else if (!Q.passed(s, ev)) s.events[ev.id] = { best: 1, won: true, runs: 1 };
  }
  console.log(`  ${log.join('\n  ')}`);
});
