// How a game is set up: how good the computers are, how many there are in Beak Ops and on which side, and what the list says about every game.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ABOUT, aboutHTML } from '../src/party/about.js';
import { crewFor, crewWord } from '../src/party/opsCrew.js';
import { EVERY_ID, LEVELS, lineup, newCup, nextGame } from '../src/party/cup.js';
import { GAMES } from '../src/party/games.js';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { newSave } from '../src/game/Save.js';
import { RIVALS, rivalAt } from '../src/game/Campaign.js';
import { RaceSim, makeField, trackFromCode } from './helpers.mjs';

test('every minigame says what it is about, how it is played and how it is won', () => {
  assert.deepEqual(Object.keys(ABOUT).sort(), [...EVERY_ID].sort()); for (const id of EVERY_ID) { const [goal, how, win] = ABOUT[id]; assert.ok(goal.length > 20 && how.length >= 3 && how.length <= 4 && win.length > 15, id); const h = aboutHTML(id); assert.ok(h.includes(GAMES[id].name) && !h.includes('undefined'), id); }
});
test('the computers of Beak Ops: as many as you like, on the side you like, and nobody without an enemy', () => {
  assert.deepEqual(crewFor(null, 1, 12), { n: 11, us: [0], ai: [1, 0, 1, 0, 1, 0, 1, 0, 1, 0, 1] }); const all = crewFor({ n: 5, ai: [1, 1, 1, 1, 1] }, 1, 12); assert.deepEqual(all.ai, [1, 1, 1, 1, 1]); assert.equal(crewWord(all, true), '5 computers, 1 against 5');
  assert.equal(crewFor({ n: 0 }, 1, 12).n, 1, 'alone you need somebody'); assert.equal(crewFor({ n: 0 }, 2, 12).n, 0); assert.equal(crewFor({ n: 40 }, 4, 12).n, 8);
  for (const want of [{ n: 3, us: [0, 0], ai: [0, 0, 0] }, { n: 0, us: [1, 1] }]) { const C = crewFor(want, 2, 12); assert.equal(new Set([...C.us, ...C.ai]).size, 2, 'both teams have somebody'); }
});
test('what you chose is what turns up on the field', () => {
  const save = newSave(); for (const crew of [{ n: 3, us: [1, 1], ai: [0, 1, 0] }, { n: 9, us: [0, 0], ai: Array(9).fill(1) }, { n: 0, us: [0, 1] }]) {
    const cup = newCup(save, { players: 2, level: 0, own: true, arms: { mode: 'tdm', map: 'docks', twist: 'none', crew } }, ['ops'], 'CREW'), L = lineup(save, cup), g = nextGame(cup), s = new PartySim('ops', L, { seed: g.seed, skill: g.skill, extra: g.extra });
    assert.equal(L.length, 2 + crew.n); assert.deepEqual(s.birds.map((b) => b.team), [...crew.us, ...(crew.ai ?? [])]); assert.equal(s.crew, undefined); for (let i = 0; i < 60 * 8; i++) s.step([], STEP);
  }
  const solo = newCup(save, { players: 1, level: 1, own: true, arms: { mode: 'ffa', map: 'docks', twist: 'none', crew: { n: 4 } } }, ['ops'], 'CREW'); assert.equal(lineup(save, solo).length, 5); const plain = newCup(save, { players: 1, level: 1, own: true, arms: { mode: 'tdm', map: 'docks', twist: 'none' } }, ['ops'], 'CREW'); assert.equal(lineup(save, plain).length, 12);
});
test('Chill computers are easy: slower on the road, and they hit you far less often', () => {
  const code = 'TWO', F = makeField(code, 4, 0), best = [0, 1, 2].map((lv) => { const s = new RaceSim(trackFromCode(code), F.map((a) => rivalAt(lv, a, 0, code)), { laps: 1 }); while (s.phase !== 'done' && s.time < 300) { s.step([]); for (const r of s.racers) r.events.length = 0; } return Math.min(...s.racers.map((r) => r.finishTime)); });
  assert.equal(RIVALS.length, 3); assert.ok(best[0] > best[1] * 1.15 && best[1] > best[2], best.join()); 
  const falls = (skill) => { let n = 0; for (let k = 0; k < 3; k++) { const s = new PartySim('ops', Array.from({ length: 6 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i ? -1 : 0, skill, corner: i ? 1 : 0 })), { seed: `t${k}`, extra: { mode: 'tdm', map: 'docks', twist: 'none' } }); while (s.time < 60) s.step([{ mx: Math.sin(s.time * 0.4 + k), my: 0.6, ax: 0.1, ay: 0 }], STEP); n += s.birds[0].deaths; } return n; };
  assert.ok(falls(LEVELS[0].skill) < falls(LEVELS[2].skill) * 0.65);
});
