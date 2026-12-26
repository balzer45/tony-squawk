// A flamingo's career in numbers: counted right, kept in the save, and shown without a gap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RaceSim, trackFromCode, field, STEP } from './helpers.mjs';
import { AIDriver } from '../src/sim/AIDriver.js';
import { AI_DATA } from '../src/core/data.js';
import { GameBook, RaceBook, cleanTally, gameLine, merge, newTally } from '../src/game/tally.js';
import { careerOf, span, statsHTML } from '../src/game/statsPage.js';
import { newSave, normalise } from '../src/game/Save.js';
import { PartySim } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';

/** A whole race with a computer's feet under player 1. */
const race = (code, opts) => { const F = field(code, 2, 5); F[0].human = 0; const s = new RaceSim(trackFromCode(code), F, opts), feet = new AIDriver(AI_DATA.archetypes.technical, AI_DATA.leagues[4], 'x'), B = new RaceBook(s); while (s.phase !== 'done' && s.time < 400) { const me = s.racers.find((r) => r.human === 0), evs = s.racers.map(() => []); for (let k = 0; k < 2 && s.phase !== 'done'; k++) { s.step(s.phase === 'countdown' ? [] : [feet.control(me, s, STEP)]); s.racers.forEach((r, i) => evs[i].push(...r.events.splice(0))); } B.frame(evs, STEP * 2); } return [s, B, s.racers.find((r) => r.human === 0)]; };
test('a race is counted as it was run', () => {
  const [s, B, me] = race('SALT/CAREER', { laps: 2 }), [[seat, t]] = B.take(); assert.equal(seat, 0); assert.equal(t.races, 1); assert.equal(t['m.circuit'], 1); assert.equal(t.laps, 1, 'the flag ends the last one'); assert.ok(Math.abs(t.raceT - me.finishTime) < 0.1, `${t.raceT} ${me.finishTime}`); assert.ok(Math.abs(t.raceD - me.dist) / me.dist < 0.12); assert.ok(Math.abs(t['hi.speed'] - me.stats.topSpeed) < 1.5); assert.equal(t.wins ?? 0, me.rank === 1 ? 1 : 0); assert.ok((t.leadT ?? 0) <= t.raceT + 0.01); assert.ok(Math.abs((t.passes ?? 0) - me.overtakes) < 1); assert.ok(t.steps > 50 && t.boosts > 0); assert.ok((t.clean ?? 0) + (t.stumbles ?? 0) <= (t.jumps ?? 0)); assert.equal(s.phase, 'done');
  B.frame(s.racers.map(() => []), STEP); assert.equal(B.take().length, 0, 'nothing counts after the flag');
});
test('records keep the best, sums add up, and a save keeps both', () => {
  const t = newTally(); merge(t, { 'hi.speed': 40, races: 1, raceT: 60.123 }); merge(t, { 'hi.speed': 38, races: 1, raceT: 50, bad: NaN }); assert.deepEqual(t, { 'hi.speed': 40, races: 2, raceT: 110.12 }); const s = newSave(); s.players[1].tally = t; assert.deepEqual(normalise(JSON.parse(JSON.stringify(s))).players[1].tally, t); const old = JSON.parse(JSON.stringify(s)); for (const p of old.players) delete p.tally; assert.deepEqual(normalise(old).players[0].tally, {}, 'an older save starts at nothing');
  assert.deepEqual(cleanTally({ ok: 1, 'g.hoops.pts': 4, '<b>': 3, text: 'x', inf: Infinity, __proto__: { no: 1 } }), { ok: 1, 'g.hoops.pts': 4 }); assert.deepEqual(cleanTally([1]), {}); assert.deepEqual(cleanTally(null), {});
});
test('every minigame has a line, and the page can show all of them', () => {
  const T = newTally(); for (const id of Object.keys(GAMES)) { const s = new PartySim(id, Array.from({ length: Math.max(4, Math.min(8, GAMES[id].min ?? 4)) }, (_, i) => ({ key: `K${i}`, name: `B${i}`, human: i ? -1 : 0, skill: 0.6 })), { seed: 'TALLY', skill: 0.6 }); for (let k = 0; k < 90; k++) s.step([]); const b = s.birds.find((q) => q.human === 0), t = gameLine(s, b); assert.equal(t[`g.${id}.n`], 1, id); for (const [k, v] of Object.entries(t)) assert.ok(Number.isFinite(v), `${k} ${v}`); merge(T, t); }
  merge(T, { 'g.hoops.fgm': 5, 'g.hoops.fga': 10, races: 3, wins: 1, raceT: 200, raceD: 6000, 'hi.speed': 52, carD: 900, carT: 30, 'hi.car': 80, hangT: 100 }); for (const metric of [true, false]) { const C = careerOf(newSave().players[0], T, metric, { level: 3, events: 2 }), html = statsHTML(C, 0, ['A<b>', 'B'], { tab: (l) => l, btn: (l) => l, esc: (s) => s.replace(/</g, '&lt;') }); assert.doesNotMatch(html, /NaN|undefined|Infinity|null/); assert.ok(!html.includes('A<b>')); assert.ok(C.groups.reduce((n, g) => n + g[1].length, 0) > 90); assert.equal(C.games.reduce((n, g) => n + g[1].length, 0), Object.keys(GAMES).length, 'all of them'); }
  const none = careerOf(newSave().players[0], {}, false); assert.doesNotMatch(JSON.stringify(none), /NaN|undefined|Infinity|null/); assert.equal(span(3725), '1 h 2 min');
});
test('a side is counted together, and a game once', () => {
  const s = new PartySim('hoops', Array.from({ length: 6 }, (_, i) => ({ key: `K${i}`, name: `B${i}`, human: i ? -1 : 0, skill: 0.6 })), { seed: 'T', skill: 0.6 }); const me = s.birds[0]; for (const b of s.birds) b.pts = b.team === me.team ? 7 : 50; const mates = [...s.birds, ...(s.squad ?? []).flat()].filter((b) => b.team === me.team && b.pts); s.phase = 'done'; const B = new GameBook({ id: 'hoops', sim: s, humans: [me] }); B.frame(0); B.frame(0); const [[, t]] = B.take(); assert.equal(t['g.hoops.n'], 1); assert.equal(t['g.hoops.pts'], mates.reduce((n, b) => n + b.pts, 0));
});
