import test from 'node:test';
import assert from 'node:assert/strict';
import { UPGRADES, BIOMES, STYLES } from '../src/core/data.js';
import { buildTuning } from '../src/sim/tuning.js';
import { modsFor } from '../src/game/Campaign.js';
import { newSave, normalise, statKeys } from '../src/game/Save.js';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { GAMES, GAME_IDS } from '../src/party/games.js';
import { partyStats, STAT_NAMES } from '../src/party/stats.js';
import { SHOOTERS, birds, fair, full, play } from './party-fair.mjs';
import * as Cup from '../src/party/cup.js';

test('every racing part helps on foot, and none hurts', () => {
  const stock = partyStats(buildTuning({})), used = new Set(); for (const k of Object.keys(stock)) assert.equal(stock[k], 1, k);
  for (const part of statKeys) { let was = stock; for (let n = 1; n <= UPGRADES.costs.length; n++) { const now = partyStats(buildTuning(modsFor({ [part]: n }))); let up = false; for (const k of Object.keys(now)) { assert.ok(now[k] >= was[k] - 1e-9, `${part} ${n} worsens ${k}`); if (now[k] > was[k] + 1e-4) { up = true; used.add(k); } } assert.ok(up, `${part} ${n} does nothing`); was = now; } }
  assert.deepEqual([...used].sort(), Object.keys(STAT_NAMES).sort()); const listed = new Set(GAME_IDS.flatMap((id) => GAMES[id].helps)); for (const k of Object.keys(STAT_NAMES)) assert.ok(listed.has(k), `${k} helps somewhere`);
});
for (const id of GAME_IDS) if (!SHOOTERS.includes(id) && !['flockcar', 'formula'].includes(id)) fair(id);   // the shooters and the cars have files of their own, side by side
test('survival games still finish when everyone is fully upgraded', () => { for (const id of ['skipBeak', 'hotTiles', 'hotEgg']) for (let s = 0; s < 4; s++) { const g = play(id, birds(() => 0.9, () => full), `F${s}`); assert.ok(g.time < g.limit - 5, id); assert.ok(g.birds.filter((b) => b.rank === 1).length <= 2, 'two can fall in the same instant, no more'); } });
test('sticks and buttons move a human bird: right on the stick is right on screen', () => {
  const field = birds(() => 0.5); field[0].human = 0; const g = new PartySim('kingNest', field, { seed: 'H' }), b = g.birds[0]; while (g.phase === 'countdown') g.step([]); const x = b.x; for (let i = 0; i < 30; i++) g.step([{ mx: 1, my: 0 }]); assert.ok(b.x < x - 1, 'the shared camera looks along +z, so its right is -x');
  const s = new PartySim('ops', field, { seed: 'H' }), p = s.birds[0]; while (s.phase === 'countdown') s.step([]); const yaw = p.view, gun = p.gun, ammo = p.ammo[gun]; for (let i = 0; i < 20; i++) s.step([{ ax: 1, fire: true }]); assert.ok(p.view < yaw, 'aims right'); assert.ok(p.ammo[gun] < ammo, 'fires');
});
test('a party: points, pay, ties and newcomers', () => {
  const save = newSave(); save.players[0].earned = 1000; save.players[0].xp = 800; Cup.seatPlayers(save, 3); assert.equal(save.players[1].bucks, 800); const paid = save.players[1].bucks; Cup.seatPlayers(save, 3); assert.equal(save.players[1].bucks, paid, 'only once');
  assert.equal(new Set(Cup.pickGames(GAME_IDS.length, 'x')).size, GAME_IDS.length); const cup = Cup.newCup(save, { players: 3, level: 1, own: true }, Cup.pickGames(3, 'x'), 'x');
  let out; for (let i = 0; i < 3; i++) { const field = Cup.lineup(save, cup); assert.equal(field.filter((e) => !e.extra).length, 6); assert.equal(new Set(field.map((e) => e.name)).size, field.length, 'no shared names'); for (const e of field) e.human = -1; const g = Cup.nextGame(cup), sim = play(g.id, field, g.seed); sim.birds.forEach((b, k) => { if (k < 3) b.human = k; }); sim.birds[0].rank = sim.birds[1].rank = 1; const was = save.players[0].bucks; out = Cup.finishGame(save, cup, sim, field); const [a, b] = ['P1', 'P2'].map((k) => out.rows.find((r) => r.key === k)); assert.equal(a.points, b.points); assert.equal(save.players[0].bucks - was, a.paid); assert.equal(out.done, i === 2); }
  assert.ok(out.rows.find((r) => r.key === 'P1').bonus > 0); assert.ok(normalise(JSON.parse(JSON.stringify(save))));
  const even = Cup.lineup(save, { ...cup, rules: { ...cup.rules, own: false } }); for (const e of even) assert.deepEqual(e.mods, even[0].mods);
});

test('every minigame is in exactly one group, and every group but the cars has something from the start', async () => {
  const { KINDS, KIND_IDS, grouped, kindOf } = await import('../src/party/kinds.js'), all = Object.values(KINDS).flatMap((k) => k[2]); assert.deepEqual([...all].sort(), Object.keys(GAMES).sort()); assert.equal(new Set(all).size, all.length);
  assert.equal(grouped(all).length, KIND_IDS.length); assert.equal(grouped(all).flatMap((g) => g[2]).length, all.length); assert.equal(kindOf('hoops'), 'sports'); const open = Cup.gamesFor({ players: 2, level: 1 }, null); for (const [k, , ids] of grouped(all)) if (k !== 'wheels') assert.ok(ids.some((id) => open.includes(id) || (GAMES[id].web && Cup.gameOpen(null, id))), k);
});
