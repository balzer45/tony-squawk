// The minigames only Flamingo Party has: each one ends, repeats exactly, works with two to six birds and rewards the better player.
import test from 'node:test';
import assert from 'node:assert/strict';
import { BIOMES, STYLES } from '../src/core/data.js';
import { GAMES, GAME_IDS, MINI_IDS } from '../src/party/games.js';
import { STAT_NAMES } from '../src/party/stats.js';
import { PartySim } from '../src/party/PartySim.js';
import { birds, full, play } from './party-fair.mjs';

test('twenty-one of them, none in the ordinary lobby', () => { assert.equal(MINI_IDS.length, 21); assert.ok(MINI_IDS.every((id) => !GAME_IDS.includes(id))); assert.equal(new Set(MINI_IDS.map((id) => GAMES[id].name)).size, 21); for (const id of MINI_IDS) { const G = GAMES[id]; assert.ok(BIOMES[G.biome] && STYLES[G.style] && G.blurb && G.keys.length, id); assert.ok(G.helps.every((k) => STAT_NAMES[k]), id); } });
for (const id of MINI_IDS) test(`${GAMES[id].name}: ends, repeats exactly, any number of birds, and the better one wins more often`, () => {
  const G = GAMES[id], skills = [0.2, 0.4, 0.6, 0.8, 1, 0.5], N = 24;
  for (const n of [2, 3, 4, 5, 6]) if (n >= (G.least ?? 2)) { const g = play(id, birds((i) => skills[i]).slice(0, n), `n${n}`); assert.ok(g.birds.some((b) => b.rank === 1)); assert.ok(g.time > 5, `${id} is over in ${g.time.toFixed(1)} s`); }
  const a = play(id, birds((i) => skills[i]), 'same'), b = play(id, birds((i) => skills[i]), 'same'); assert.deepEqual(a.birds.map((q) => [q.x, q.z, q.score, q.rank]), b.birds.map((q) => [q.x, q.z, q.score, q.rank]));
  if (id === 'who') return; let able = 0, geared = 0; for (let s = 0; s < N; s++) { const w = s % 6; able += play(id, birds((i) => (i === w ? 0.95 : 0.35)), `K${s}`).birds[w].rank / N; if (!G.mindful) geared += play(id, birds(() => 0.6, (i) => (i === w ? full : {})), `U${s}`).birds[w].rank / N; }
  assert.ok(able < 3.3, `skill finishes ${able.toFixed(1)} on average`); if (!G.mindful) assert.ok(geared < 3.5, `a full garage finishes ${geared.toFixed(1)} on average`);
});
test('a person at the pad can play every one of them', () => {
  for (const id of MINI_IDS) {
    const G = GAMES[id], g = new PartySim(id, Array.from({ length: 5 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i ? -1 : 0, mods: {}, skill: 0.5 })), { seed: 'hands' }), b = g.birds[0]; let n = 0, moved = 0, best = 0; const x = b.x, z = b.z;
    while (g.phase !== 'done' && n++ < (g.limit + 9) * 60) { const on = n % 24 < 5; g.step([{ mx: Math.sin(n / 70), my: Math.cos(n / 90), ax: 0, ay: 0, jump: on, fire: on, dash: n % 170 < 3, taps: n % 24 === 0 ? [(n / 24) % 4] : [] }]); moved = Math.max(moved, Math.hypot(b.x - x, b.z - z)); best = Math.max(best, b.score, ...b.events.map(() => 1), 0); for (const q of g.birds) q.events.length = 0; g.marks.length = 0; }
    assert.equal(g.phase, 'done', id); assert.ok(G.own ? best > 0 : moved > 0.5, `${id}: the player's presses do nothing`);
  }
});
test('Flamin-Who? gives nothing away on the shared screen, and either side can win', () => {
  let fox = 0, N = 30; for (let s = 0; s < N; s++) {
    const g = new PartySim('who', Array.from({ length: 5 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, skill: 0.6 })), { seed: `f${s}` }); let looked = false;
    while (g.phase !== 'done') { g.step([]); if (g.stage === 'role' && !looked) { looked = true; for (const b of g.birds) { assert.equal(b.row.filter(Boolean).length, 2, 'everybody has two foxes and two flocks'); assert.equal(!!b.row[b.pick], b.id === g.fox); } } if (g.stage === 'dark') for (const b of g.birds) if (g.out1 === b.id) assert.equal(GAMES.who.card(g, b), 'In'); for (const b of g.birds) b.events.length = 0; g.marks.length = 0; }
    assert.ok(looked && g.won); if (g.won === 'fox') { fox++; assert.deepEqual(g.birds.filter((b) => b.rank === 1).map((b) => b.id), [g.fox]); } else assert.notEqual(g.birds[g.fox].rank, 1);
  } assert.ok(fox > N * 0.2 && fox < N * 0.85, `the fox won ${fox} of ${N}`);
});
