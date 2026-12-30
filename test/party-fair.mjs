// Shared by the party tests: whole games played by six rivals, and the check that every game is fair. Each game's check runs in one of three files so they can run side by side.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOMES, STYLES, UPGRADES } from '../src/core/data.js';
import { STEP, PartySim } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import { modsFor } from '../src/game/Campaign.js';
import { statKeys } from '../src/game/Save.js';

export const full = modsFor(Object.fromEntries(statKeys.map((k) => [k, UPGRADES.costs.length])));
export const birds = (skill, mods = () => ({})) => Array.from({ length: 6 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: mods(i), skill: skill(i) }));
export const play = (id, field, seed) => { const g = new PartySim(id, field, { seed }); let n = 0; while (g.phase !== 'done') { g.step([]); for (const b of g.birds) { b.events.length = 0; assert.ok(Number.isFinite(b.x + b.y + b.z + b.score), `${id} ${seed}`); } g.marks.length = 0; assert.ok(++n < (id === 'tennis' ? 1200 : g.limit + 6) / STEP, `${id} never ends`); } return g; };

export const SHOOTERS = ['ops', 'royale'];
/** n: matches of each kind. gear: a full garage has to finish better than this on average, where 3.5 is pure chance. more: extra matches for that alone, where luck plays a large part. */
export const fair = (id, { n: N = 12, gear = 3.4, more = 0 } = {}) => test(`${GAMES[id].name}: ends, repeats exactly, and rewards both skill and upgrades`, () => {
  const G = GAMES[id]; assert.ok(BIOMES[G.biome] && STYLES[G.style] && G.blurb && G.keys.length); let geared = 0, skilled = 0;
  for (let s = 0; s < N; s++) {
    const g = play(id, birds((i) => [0.2, 0.4, 0.6, 0.8, 1, 0.5][i]), `S${s}`); assert.ok(g.birds.some((b) => b.rank === 1)); for (const b of g.birds) assert.ok(b.rank >= 1 && b.rank <= 6);
    if (s === 0) { const h = play(id, birds((i) => [0.2, 0.4, 0.6, 0.8, 1, 0.5][i]), 'S0'); assert.deepEqual(h.birds.map((b) => [b.x, b.z, b.score, b.rank]), g.birds.map((b) => [b.x, b.z, b.score, b.rank])); }
    const w = s % 6; geared += play(id, birds(() => 0.6, (i) => (i === w ? full : {})), `U${s}`).birds[w].rank / (N + more); skilled += play(id, birds((i) => (i === w ? 0.95 : 0.35)), `K${s}`).birds[w].rank / N;
  }
  for (let s = N; s < N + more; s++) { const w = s % 6; geared += play(id, birds(() => 0.6, (i) => (i === w ? full : {})), `U${s}`).birds[w].rank / (N + more); }
  if (!GAMES[id].mindful) assert.ok(geared < gear, `full garage finishes ${geared.toFixed(1)} on average`); assert.ok(skilled < 3.4, `skill finishes ${skilled.toFixed(1)} on average`);
});
