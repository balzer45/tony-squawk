import test from 'node:test';
import assert from 'node:assert/strict';
import { newSave } from '../src/game/Save.js';
import { LEAGUES, finishRace, leagueOpen, startEvent } from '../src/game/Campaign.js';
import { PLACES } from '../src/hangout/places.js';
import { GAMES, GAME_IDS, MINI_IDS } from '../src/party/games.js';
import * as Cup from '../src/party/cup.js';

const beat = (s, li) => { s.events[LEAGUES[li].events.at(-1).id] = { runs: 1, best: 1, won: true }; };
test('minigames open with the campaign: each new place brings the games in its arcade, and the last one brings the rest', () => {
  const s = newSave(), P = { players: 2, level: 1, own: true };
  for (let li = 0; li < PLACES.length; li++) {
    assert.ok(leagueOpen(s, li)); const all = Cup.gamesFor(P, s), open = all.filter((id) => !GAMES[id].mini); assert.equal(all.length, open.length + MINI_IDS.length, 'the short ones are always open'); assert.deepEqual([...open].sort(), [...PLACES[li].games].sort(), PLACES[li].id); assert.ok(open.includes('hoops'), 'basketball and its season are there from the start');
    const N = Cup.nextGames(s); if (open.length < GAME_IDS.length) { assert.ok(li < 4, 'chapter 5 has them all'); assert.equal(N.games, PLACES[li + 1].games.length - PLACES[li].games.length); assert.equal(N.boss, LEAGUES[li].events.at(-1).name); } else assert.equal(N, null);
    assert.ok(Cup.lengthsFor(open).every((n) => n <= open.length)); assert.equal(new Set(Cup.pickGames(99, 'x', open)).size, open.length); beat(s, li);
  }
  assert.equal(Cup.gamesFor(P, s).length, Cup.ALL_IDS.length);
});
test('a first visit without a save offers the first chapter; a lone player without rivals always has something to play', () => {
  const lone = { players: 1, level: Cup.LEVELS.findIndex((l) => l.off), own: true }; assert.deepEqual(Cup.gamesFor({ players: 2, level: 1 }, null).sort(), [...PLACES[0].games, ...MINI_IDS].sort()); const L = Cup.gamesFor(lone, newSave()); assert.ok(L.length >= 1); assert.ok(L.every((id) => !GAMES[id].versus && !GAMES[id].mini)); assert.ok(Cup.tooFew('who', 3, lone.level) && !Cup.tooFew('who', 4, lone.level) && !Cup.tooFew('who', 1, 1)); assert.match(Cup.needWord('who'), /four/); assert.match(Cup.shutWord('ops'), /chapter 5/);
});
test('winning the last race of a chapter says how many minigames that opened, once', () => {
  const s = newSave(), boss = LEAGUES[0].events.at(-1); s.players[0].joined = true; startEvent(s, boss.id); const r = (human, rank) => ({ human, rank, key: human >= 0 ? 'P1' : 'B', name: 'x', laps: [60], lapTimes: [60], finishTime: 60 + rank, finished: true, overtakes: 0, stats: { wallHits: 0, resets: 0, driftScore: 0 } }), me = r(0, 1), sim = { racers: [me, r(-1, 2)], ranked: [me], humans: () => [me], mode: 'duel', laps: 1, track: { code: 'T' } };
  const out = finishRace(s, sim); assert.ok(out.unlocked.some((x) => /3 new minigames/.test(x)), out.unlocked.join()); startEvent(s, boss.id); assert.ok(!finishRace(s, sim).unlocked.some((x) => /minigames/.test(x)));
});
