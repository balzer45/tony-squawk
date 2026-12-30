import test from 'node:test';
import { assert } from './helpers.mjs';
import { newSave } from '../src/game/Save.js';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import * as Cup from '../src/party/cup.js';

const OFF = Cup.LEVELS.findIndex((l) => l.off);
const play = (id, field, seed) => { const g = new PartySim(id, field.map((e) => ({ ...e, human: -1 })), { seed }); let n = 0; while (g.phase !== 'done') { g.step([]); for (const b of g.birds) { b.events.length = 0; assert.ok(Number.isFinite(b.x + b.y + b.z + b.score), id); } g.marks.length = 0; assert.ok(++n < (id === 'tennis' ? 1200 : g.limit + 6) / STEP, `${id} never ends`); } return g; };
test('party with any number of rivals: that many come, and every game on offer works', () => {
  for (const [players, rivals] of [[1, 1], [1, 2], [1, 3]]) {
    const R = { players, level: 1, own: true, rivals }, save = newSave(); Cup.seatPlayers(save, players); const pool = Cup.gamesFor(R).filter((id) => !GAMES[id].squad && id !== 'quiz' && id !== 'kingdom'); assert.ok(pool.length > 25); assert.equal(pool.includes('who'), players + rivals >= 4);
    const cup = Cup.newCup(save, R, pool, `R${players}${rivals}`), field = Cup.lineup(save, cup); assert.equal(field.length, players + rivals); for (const id of pool) assert.equal(play(id, field, `R${players}`).ranked[0].rank, 1);
    const ops = Cup.newCup(save, R, ['ops'], 'O'); assert.equal(Cup.lineup(save, ops).length, 12);
  }
  assert.equal(Cup.rivalsFor(1, 1), 5); assert.equal(Cup.rivalsFor(4, 1, 5), 2); assert.equal(Cup.rivalsFor(2, OFF, 3), 0); assert.ok(!Cup.tooFew('flootball', 1, 1, 1));
});
