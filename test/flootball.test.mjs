// Flootball: the college rulebook, whole games by the computer, hands on the ball, and the same game on every computer.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { chooseTry, deadFoul, drive, downWord, kickOff, newGame, settle, tick, timeOut, FOULS } from '../src/party/flootRules.js';
import { COVERS, FORMS, PLAYS, ROLES, ROUTES, callsFor } from '../src/party/flootPlays.js';
import { captain, flootball, who } from '../src/party/flootball.js';
import { SETUPS, setupOf } from '../src/party/setups.js';
import { LEVELS, lineup, newCup, nextGame } from '../src/party/cup.js';
import { newSave } from '../src/game/Save.js';
import { Listener, Teller } from '../src/net/graph.js';
import { openGames } from '../src/board/table.js';

const at = (o = {}) => Object.assign(newGame({ secs: 900 }), { mode: 'play', off: 0, at: 40, down: 1, line: 50, run: true }, o), run = (R, y, o = {}) => settle(R, { kind: 'run', by: R.off, last: R.off, at: R.at + y, fouls: [], ...o }), foul = (type, by, o = {}) => ({ type, by, at: 40, bird: 0, ...o });
const start = (o = {}, people = [], skill = 0.5, seed = 'T') => { const x = { floot: { size: 11, mins: 1, sides: 'mixed', only: '', ...o } }, n = x.floot.size * 2; return new PartySim('flootball', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < people.length ? people[i] : -1, skill })), { seed, extra: x }); };
const clean = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; }, play = (s, most = 40 * 3600) => { let n = 0; while (s.phase !== 'done' && n++ < most) { s.step([]); clean(s); if (n % 60 === 0) for (const b of s.birds) assert.ok(Number.isFinite(b.x + b.y + b.z)); } assert.equal(s.phase, 'done'); return s; };

test('four downs to make ten yards', () => {
  const R = at(); run(R, 4); assert.equal(downWord(R), '2nd and 6'); run(R, 6); assert.equal(downWord(R), '1st and 10'); assert.equal(R.line, 60); for (let i = 0; i < 4; i++) run(R, 1); assert.deepEqual([R.off, R.at, R.down], [1, 46, 1]); const G = at({ at: 93, line: 100 }); assert.equal(downWord(G), '1st and goal');
});
test('the clock stops for incompletions, and late in a half for first downs and the sideline', () => {
  const R = at(); run(R, 3); assert.equal(R.run, true); settle(R, { kind: 'pass', inc: true, at: 60, fouls: [] }); assert.equal(R.run, false); assert.equal(R.at, 43); const early = at({ clock: 600 }); run(early, 3, { out: true }); assert.equal(early.run, true); const end = at({ q: 2, clock: 60, warned: true }); run(end, 3, { out: true }); assert.equal(end.run, false); const first = at({ q: 4, clock: 60, warned: true }); run(first, 12); assert.equal(first.run, false);
  const w = at({ q: 2, clock: 118 }); assert.ok(run(w, 2).some((e) => /Two-minute/.test(e.text))); const t = at(); assert.ok(timeOut(t, 1)); assert.equal(t.run, false); t.outs[1] = 0; assert.equal(timeOut(t, 1), false); const k = newGame({ secs: 60 }); tick(k, 5); assert.equal(k.clock, 60, 'no time runs before the kick');
});
test('touchdown six, try one or two, and the defense can take a try back for two', () => {
  const R = at({ at: 95, line: 100 }); run(R, 5); assert.deepEqual([R.goals[0], R.mode, R.at], [6, 'try', 97]); const two = structuredClone(R), back = structuredClone(R), one = structuredClone(R); settle(R, { kind: 'goal', good: true, fouls: [] }); assert.deepEqual([R.goals, R.mode, R.off, R.at], [[7, 0], 'kick', 0, 35]);
  chooseTry(two, true); settle(two, { kind: 'run', by: 0, last: 0, at: 101, fouls: [] }); assert.equal(two.goals[0], 8); chooseTry(back, true); settle(back, { kind: 'pass', by: 1, last: 1, at: -1, pick: true, fouls: [] }); assert.deepEqual(back.goals, [6, 2]); chooseTry(one, true); settle(one, { kind: 'run', by: 1, last: 1, at: 101, push: 1, fouls: [] }); assert.deepEqual(one.goals, [7, 0]);
});
test('safeties, touchbacks and field goals', () => {
  const R = at({ at: 3, line: 13 }); run(R, -4); assert.deepEqual([R.goals, R.mode, R.off, R.at], [[0, 2], 'free', 0, 20]); const k = newGame({ secs: 900 }); settle(k, { kind: 'kick', back: true, by: null, at: 105, fouls: [] }); assert.deepEqual([k.off, k.at], [1, 25]); const p = at({ down: 4 }); settle(p, { kind: 'punt', back: true, by: null, at: 104, fouls: [] }); assert.deepEqual([p.off, p.at], [1, 20]);
  const i = at({ at: 80, line: 90 }); settle(i, { kind: 'pass', by: 1, last: 1, at: 104, pick: true, push: 0, fouls: [] }); assert.deepEqual([i.off, i.at, i.goals], [1, 20, [0, 0]]); const g = at({ at: 70 }); settle(g, { kind: 'goal', good: true, fouls: [] }); assert.deepEqual([g.goals, g.mode], [[3, 0], 'kick']); const m = at({ at: 60 }); settle(m, { kind: 'goal', missed: true, fouls: [] }); assert.deepEqual([m.off, m.at], [1, 40]); const o = newGame({ secs: 900 }); settle(o, { kind: 'kick', outKick: true, at: 90, by: null, fouls: [] }); assert.deepEqual([o.off, o.at], [1, 35]);
});
test('penalties: the other side picks what is better for it, and never more than half the way', () => {
  const R = at(); run(R, 8, { fouls: [foul('holding', 0)] }); assert.deepEqual([R.at, R.down], [30, 1]); const no = at(); assert.match(run(no, 30, { fouls: [foul('offside', 1)] })[0].text, /declined/); assert.equal(no.at, 70); const both = at(); run(both, 20, { fouls: [foul('holding', 0), foul('offside', 1)] }); assert.deepEqual([both.at, both.down], [40, 1]);
  const half = at({ at: 94, line: 100 }); deadFoul(half, 'encroach', 1); assert.equal(half.at, 97); const deep = at({ at: 8, line: 18 }); run(deep, 0, { fouls: [foul('holding', 0, { at: 8 })] }); assert.equal(deep.at, 4); const end = at({ at: 8, line: 18 }); run(end, 2, { fouls: [foul('holding', 0, { at: -1 })] }); assert.deepEqual(end.goals, [0, 2], 'holding in the own end zone is a safety');
  const d = at(); settle(d, { kind: 'pass', inc: true, at: 70, fouls: [foul('dpi', 1, { at: 48 })] }); assert.deepEqual([d.at, d.down], [48, 1]); const far = at(); settle(far, { kind: 'pass', inc: true, at: 80, fouls: [foul('dpi', 1, { at: 80 })] }); assert.equal(far.at, 55, 'fifteen yards at most'); const t = at({ down: 3, line: 50 }); settle(t, { kind: 'pass', inc: true, at: 60, fouls: [foul('rough', 1)] }); assert.deepEqual([t.at, t.down], [55, 1]);
  const g = at({ down: 2 }); settle(g, { kind: 'pass', inc: true, at: 60, fouls: [foul('grounding', 0, { at: 32 })] }); assert.deepEqual([g.at, g.down], [32, 3]); assert.equal(FOULS.targeting.out, true); assert.equal(FOULS.opi.yards, 10, 'ten yards since 2026');
});
test('fumbles on fourth down, a half that cannot end on a foul, and the fair-catch kick', () => {
  const R = at({ down: 4 }); run(R, 14, { fumbled: { team: 0, bird: 3, at: 42, got: 5 } }); assert.equal(R.off, 1); assert.equal(R.at, 58); const F = at({ q: 2, clock: 0 }); settle(F, { kind: 'pass', inc: true, at: 60, fouls: [foul('dpi', 1, { at: 55 })] }); assert.equal(F.q, 2); assert.equal(F.extra, true); run(F, 1); assert.deepEqual([F.q, F.mode], [3, 'kick']);
  const K = at({ q: 2, clock: 0, down: 4 }); settle(K, { kind: 'punt', fair: true, by: 1, at: 40, fouls: [] }); assert.deepEqual([K.mode, K.off, K.at], ['fair', 1, 60]); settle(K, { kind: 'goal', good: true, fouls: [] }); assert.equal(K.goals[1], 3); assert.equal(K.q, 3); const C = at({ down: 4 }); settle(C, { kind: 'punt', fair: true, by: 1, at: 35, fouls: [] }); assert.equal(C.mode, 'play'); assert.ok(callsFor(C, 1, 'dive').includes('fairkick')); run(C, 2); assert.ok(!callsFor(C, 1, 'dive').includes('fairkick'), 'only right after the catch');
});
test('overtime: one series each from the 25, two points from the second round, only tries from the third', () => {
  const R = newGame({ secs: 60, only: 'ot' }); assert.deepEqual([R.ot.n, R.at], [1, 75]); const a = R.off, goal = () => settle(R, { kind: 'goal', good: true, fouls: [] }); goal(); assert.equal(R.off, 1 - a); goal(); assert.deepEqual([R.ot.n, R.at, R.over], [2, 75, false]); settle(R, { kind: 'run', by: R.off, last: R.off, at: 101, fouls: [] }); assert.equal(R.mode, 'two'); chooseTry(R, false); assert.equal(R.mode, 'two'); settle(R, { kind: 'pass', inc: true, at: 105, fouls: [] }); settle(R, { kind: 'run', by: R.off, last: R.off, at: 101, fouls: [] }); settle(R, { kind: 'pass', inc: true, at: 105, fouls: [] });
  assert.deepEqual([R.ot.n, R.mode], [3, 'two']); settle(R, { kind: 'run', by: R.off, last: R.off, at: 101, fouls: [] }); assert.equal(R.over, false); settle(R, { kind: 'pass', inc: true, at: 105, fouls: [] }); assert.equal(R.over, true);
});
test('every play has a place for every bird and says what it is', () => { for (const [id, P] of Object.entries(PLAYS)) { assert.ok(P.name && P.note, id); if (P.form) for (const r of ROLES) assert.ok(FORMS[P.form].at[r], `${id} ${r}`); if (P.routes) for (const q of Object.values(P.routes)) assert.ok(ROUTES[q](1).length, `${id} ${q}`); } for (const [id, C] of Object.entries(COVERS)) assert.ok(C.name && C.note, id); });
for (const [size, skill, seed] of [[11, 0.1, 'A'], [11, 0.5, 'B'], [11, 0.85, 'C'], [7, 0.5, 'D']]) test(`a whole game, ${size} a side at level ${skill}, ends with a winner and a full sheet`, () => {
  const s = play(start({ size }, [], skill, seed)), R = s.g; assert.notEqual(R.goals[0], R.goals[1]); assert.deepEqual([0, 1].map((t) => R.quarters.reduce((a, q) => a + q[t], 0)), [...R.goals]); assert.equal(s.birds.filter((b) => b.team === 0).length, size); const T = flootball.sheet(s); assert.ok(T.length >= 4 && T.every((q) => q.rows.every((r) => r.cells.length === q.heads.length || r.cells.length === q.heads.filter(Boolean).length + (q.heads[0] === '' ? 1 : 0)))); for (const b of s.birds) assert.ok(flootball.card(s, b).length);
});
test('overtime only is over in a few minutes', () => { for (const seed of ['a', 'b', 'c']) { const s = play(start({ only: 'ot' }, [], 0.5, seed), 12 * 3600); assert.ok(s.g.ot); assert.notEqual(s.g.goals[0], s.g.goals[1]); } });
test('a player always has a bird: the quarterback before the snap, the receiver after the throw', () => {
  const s = start({}, [0, 1]); let threw = 0, swaps = 0, was = -1; for (let n = 0; n < 5 * 3600 && s.phase !== 'done' && threw < 3; n++) {
    const inp = [0, 1].map((h) => { const c = [0, 1].map((t) => captain(s, t)).find((q) => q?.owner === h), press = n % 24 < 3; return { mx: 0, my: 0, wx: 0, wz: 0, jump: press && s.play !== 'live', sq: s.play === 'live' && s.P.t > 1.6 && c?.team === s.g.off && n % 20 < 3 }; }); s.step(inp); clean(s); for (const h of [0, 1]) assert.equal(s.birds.filter((b) => b.human === h).length, 1, `one bird for player ${h + 1}`);
    if (s.play === 'live' && s.P.thrown && s.P.passer !== was) { was = s.P.passer; threw++; } else if (s.play !== 'live') was = -1; const q = s.birds.find((b) => b.human === 0); if (q.id !== s.birds.findIndex((b) => b.owner === 0)) swaps++;
  } assert.ok(threw >= 1, 'somebody threw'); assert.ok(swaps > 0, 'hands went to another bird');
});
test('together or against each other, always two full teams, even with the computers switched off', () => {
  for (const [sides, want] of [['mixed', [1, 1]], ['together', [2, 0]]]) { const s = start({ sides }, [0, 1]); assert.deepEqual([0, 1].map((t) => s.side[t].filter((b) => b.owner >= 0).length), want); assert.deepEqual(s.side.map((L) => L.length), [11, 11]); assert.ok(who(s, s.g.off, 'QB')); }
  for (const level of LEVELS.keys()) for (const size of [7, 11]) { const save = newSave(), cup = newCup(save, { players: 2, level, own: true, arms: { ...SETUPS.flootball.start, size } }, ['flootball'], 'CUP'), field = lineup(save, cup), g = nextGame(cup); assert.equal(g.extra.floot.size, size); assert.equal(field.length, size * 2, `level ${level}, ${size} a side`); }
});
test('in a mix of games it is overtime only, and never part of the board game', () => { const save = newSave(), cup = newCup(save, { players: 1, level: 1, own: true }, ['flootball', 'kingNest'], 'MIX'); assert.equal(nextGame(cup).extra.floot.only, 'ot'); save.level = 99; assert.ok(!openGames(save).includes('flootball')); const P = {}; assert.equal(setupOf(P, 'flootball').mins, 2); P.flootball.size = 40; assert.equal(setupOf(P, 'flootball').size, 11); });
test('another computer that only listens has the same game', () => {
  const a = start({}, [0], 0.5, 'L'), b = start({}, [0], 0.5, 'L'), T = new Teller(a), L = new Listener(b); for (let n = 0; n < 3 * 3600 && a.phase !== 'done'; n++) { a.step([{ mx: 0, my: 0, wx: 0, wz: 0, jump: n % 30 < 3 }]); if (n % 3 === 0) { const d = T.diff(); if (d) L.apply(JSON.parse(JSON.stringify(d))); } clean(a); } const last = T.diff(); if (last) L.apply(JSON.parse(JSON.stringify(last)));
  const soft = (R) => ({ ...R, clock: +R.clock.toFixed(2), at: +R.at.toFixed(2), line: +R.line.toFixed(2), gain: +R.gain.toFixed(2) }); assert.deepEqual(soft(b.g), soft(a.g)); assert.equal(b.play, a.play); a.birds.forEach((q, i) => { assert.equal(b.birds[i].name, q.name); assert.equal(b.birds[i].pilot, q.pilot); assert.ok(Math.hypot(b.birds[i].x - q.x, b.birds[i].z - q.z) < 0.1); });
});
