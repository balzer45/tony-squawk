import test from 'node:test';
import { assert, RaceSim, trackFromCode, makeField, toEntrant } from './helpers.mjs';

/** Share of time spent drifting, and how the drifts ended, for a whole field. */
function drifting(li) {
  let time = 0, slide = 0, walls = 0, birds = 0; const ends = [0, 0, 0, 0], kinds = {};
  for (const code of ['BOARDWALK/Q1', 'CONCRETE/Q3', 'FROZEN/Q4', 'BOARDWALK/Q7/SPACE']) {
    const F = makeField(code, 8, li), sim = new RaceSim(trackFromCode(code), F.map((a) => toEntrant(a, li, code)), { laps: 2 }), arch = new Map(F.map((a) => [a.key, a.arch]));
    while (sim.phase !== 'done' && sim.time < 400) { sim.step([]); for (const r of sim.racers) { if (!r.finished) { const on = r.drift.mode === 'drift', k = (kinds[arch.get(r.key)] ??= [0, 0]); time++; k[0]++; if (on) { slide++; k[1]++; } } for (const e of r.events) if (e.type === 'driftEnd') ends[e.tier]++; r.events.length = 0; } }
    for (const r of sim.racers) { walls += r.stats.wallHits; birds++; }
  }
  const all = ends.reduce((a, b) => a + b); return { share: slide / time, paid: 1 - ends[0] / all, big: (ends[2] + ends[3]) / all, walls: walls / birds, least: Math.min(...Object.values(kinds).map(([t, d]) => d / t)) };
}
test('rivals drift for boosts in every league, and more in the better ones', () => {
  const rows = [0, 2, 4].map(drifting); for (const [i, r] of rows.entries()) console.log(`  league ${i * 2}: drifting ${(r.share * 100).toFixed(0)}% of the time (least keen archetype ${(r.least * 100).toFixed(0)}%), ${(r.paid * 100).toFixed(0)}% of drifts earn a boost, ${(r.big * 100).toFixed(0)}% tier 2 or 3, ${r.walls.toFixed(1)} wall hits per bird`);
  for (const r of rows) { assert.ok(r.share > 0.2, 'drifts often'); assert.ok(r.least > 0.12, 'every archetype drifts'); assert.ok(r.paid > 0.7, 'drifts pay off'); assert.ok(r.walls < 4, 'without hitting everything'); }
  assert.ok(rows[2].share > rows[0].share && rows[2].big > 0.4);
});
