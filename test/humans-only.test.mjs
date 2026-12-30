import test from 'node:test';
import { assert, RaceSim, trackFromCode, AI_DATA } from './helpers.mjs';
import { AIDriver } from '../src/sim/AIDriver.js';
import { newSave } from '../src/game/Save.js';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { GAMES, GAME_IDS } from '../src/party/games.js';
import * as Cup from '../src/party/cup.js';

const OFF = Cup.LEVELS.findIndex((l) => l.off), rules = (players) => ({ players, level: OFF, own: true });
/** idle: nobody touches the controls. Otherwise the rivals' brains stand in for the players. */
const play = (id, field, seed, idle) => { const cars = id === 'flockcar' || id === 'formula', g = new PartySim(id, field.map((e) => ({ ...e, human: idle ? e.human : -1 })), { seed, ...(cars ? { extra: { car: { venue: id === 'formula' ? 'spielberg' : 'bristol', laps: 2, same: true } } } : {}) });
  // With idle receivers every serve wins. After the former cutoff let one team start returning serves.
  const tennis = id === 'tennis'; let n = 0;
  while (g.phase !== 'done') {
    const hit = tennis && idle && g.time > 220 && g.play === 'live' && g.turn === 0 && n % 15 === 0;
    g.step(hit ? g.birds.map(b => ({ jump: b.team === 0 })) : []); for (const b of g.birds) { b.events.length = 0; assert.ok(Number.isFinite(b.x + b.y + b.z + b.score), id); } g.marks.length = 0; assert.ok(++n < (tennis ? 1200 : g.limit + 6) / STEP, `${id} never ends`); }
  if (tennis) { if (idle) assert.ok(g.time > 220); assert.ok(g.pts[g.done] - g.pts[1 - g.done] >= 2); }
  return g; };

test('party with rivals off: only the players take part, and every game on offer works', () => {
  for (const players of [1, 2, 3, 4]) {
    const save = newSave(); Cup.seatPlayers(save, players); const pool = Cup.gamesFor(rules(players)); assert.equal(pool.length, players === 1 ? 14 : Cup.ALL_IDS.length - GAME_IDS.filter((id) => GAMES[id].full).length - (players < 4 ? 1 : 0)); assert.ok(!pool.some((id) => GAMES[id].full), 'games for twenty-two need computers');
    const cup = Cup.newCup(save, rules(players), pool, `H${players}`), field = Cup.lineup(save, cup); assert.equal(field.length, players); assert.ok(field.every((e) => e.human >= 0));
    for (const id of pool) for (const idle of [false, true]) { const g = play(id, field, `H${players}`, idle); assert.ok(g.time > (idle ? 1.5 : 5), `${id} with ${players} ended at once`); assert.equal(g.ranked[0].rank, 1); }
  }
});
test('party with rivals off: team games split the players, lengths fit the games on offer', () => {
  const save = newSave(); Cup.seatPlayers(save, 4); for (const [n, want] of [[2, [1, 1]], [3, [2, 1]], [4, [2, 2]]]) { const cup = Cup.newCup(save, rules(n), ['flamingoal'], 'T'), g = new PartySim('flamingoal', Cup.lineup(save, cup)); assert.deepEqual([0, 1].map((t) => g.birds.filter((b) => b.team === t).length), want); }
  assert.deepEqual(Cup.lengthsFor(Cup.gamesFor(rules(1))), [3, 5, 8, 14]); assert.deepEqual(Cup.lengthsFor(GAME_IDS), [...Cup.LENGTHS, GAME_IDS.length]); for (const id of Cup.pickGames(7, 'x', Cup.gamesFor(rules(1)))) assert.ok(!GAMES[id].versus);
});
test('playing alone does not pay first-place money', () => {
  const pay = (players) => { const save = newSave(); Cup.seatPlayers(save, players); const cup = Cup.newCup(save, rules(players), ['shrimpStorm', 'danceOff', 'hotTiles'], 'P'); let sum = 0; for (let i = 0; i < 3; i++) { const field = Cup.lineup(save, cup), g = play(cup.games[cup.at], field, 'P', true), out = Cup.finishGame(save, cup, g, field); sum += out.rows.find((r) => r.human === 0).paid; assert.equal(out.done, i === 2); } return sum; };
  assert.equal(pay(1), 3 * 90); assert.ok(pay(2) > 3 * 90);
});
test('races with humans only finish in every event', () => {
  for (const [mode, players] of [['circuit', 1], ['circuit', 2], ['circuit', 4], ['elimination', 2], ['elimination', 4], ['rally', 1], ['rally', 3], ['drift', 2]]) {
    const code = `BOARDWALK/HUMANS${mode === 'rally' ? '/RALLY' : ''}`, sim = new RaceSim(trackFromCode(code), Array.from({ length: players }, (_, i) => ({ key: `P${i + 1}`, name: `P${i + 1}`, human: i })), { laps: 2, mode, timeLimit: 30, target: 99999 });
    const minds = sim.racers.map((r, i) => new AIDriver(AI_DATA.archetypes.technical, { corner: 0.9 - i * 0.05, pace: 1, reaction: 0.1, wobble: 0.3 }, r.key));
    while (sim.phase !== 'done' && sim.time < 300) { sim.step(sim.racers.map((r, i) => minds[i].control(r, sim, 1 / 120))); for (const r of sim.racers) r.events.length = 0; }
    assert.equal(sim.phase, 'done', `${mode} ${players}`); assert.equal(sim.racers.length, players); assert.deepEqual(sim.ranked.map((r) => r.rank), sim.ranked.map((_, i) => i + 1)); assert.ok(sim.time > 20, `${mode} ${players} ended at once`);
  }
});
