// The commentary booth: what it says fits what happened, big moments cut in, nothing is said over and over, and it keeps going without names, without recordings and without sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { Booth, booths, crewOf, nameOf } from '../src/party/booth.js';
import { ANY, BANKS, CREWS, HALL, bit, boothLines, word } from '../src/party/boothTalk.js';
import { EXTRAS } from '../src/story/extras.js';
import { clip } from '../src/story/spoken.js';
import { makeRng } from '../src/core/rng.js';
import { firstNames } from './voice-lines.js';
const FIRST = ['Beaky', 'Flo', 'Pinky', 'Mango', 'Disco', 'Dizzy', 'Salty', 'Turbo', 'Velvet', 'Ziggy', 'Honey', 'Krill', 'Moxie', 'Paprika', 'Waldo', 'Biscuit', 'Fern', 'Gus', 'Olive', 'Rusty', 'Dot', 'Hoagie'];
const SPORTS = { hoops: [10, { deal: { periods: 2, secs: 60, size: 5 } }], flootball: [22, { secs: 45 }], baseball: [18, { base: { innings: 1 } }] };
const make = (id, seed = 'BOOTH', human = -1) => new PartySim(id, FIRST.slice(0, SPORTS[id][0]).map((n, i) => ({ key: n, name: i || human < 0 ? `${n} Bell` : 'Player 1', human: i ? -1 : human, skill: 0.6 })), { seed, skill: 0.6, extra: SPORTS[id][1] });
/** Ears: knows what is recorded and takes about as long as speech does. */
const ears = (lines, some = () => true) => { const all = new Map(lines.filter(some).map(([v, t]) => [clip(v, t), [v, t]])), A = { T: 0, said: [], end: 0, on: false, has: (i) => all.has(i), talking: () => A.on && A.T < A.end, hush() { A.on = false; }, quiet(on) { A.low = on; }, fetchLine() {}, say(i) { const [v, t] = all.get(i); A.on = true; A.end = A.T + 0.25 + t.length * 0.06; A.said.push([A.T, v, t]); return true; } }; return A; };
const LINES = boothLines(FIRST, ['Pink', 'Blue', 'The Stilts', 'The Skaters']);
const run = (s, A, secs = 1500, watch) => { const dice = makeRng('BOOTH'); const b = new Booth({ audio: A, sim: s, box: null, rng: dice.next.bind(dice) }); let done = 0; while (A.T < secs && done < 25) { s.step([]); for (const q of s.birds) q.events.length = 0; s.marks.length = 0; A.T += 1 / 60; b.update(1 / 60); watch?.(b); if (s.phase === 'done') done += 1 / 60; } return b; };

test('every line has a voice made for the booth, is said without a pronoun, and no real announcer, league or brand is in it', () => {
  const seen = new Set(); for (const [v, t] of boothLines(firstNames(), ['Pink'])) { assert.ok(EXTRAS[v], v); assert.ok(t.length > 1 && t.length < 200, t); const k = `${v}|${t}`; assert.ok(!seen.has(k), k); seen.add(k); if (t.length > 20) assert.doesNotMatch(t, /\b(he|she|his|her|him|ESPN|NBA|NFL|MLB|NCAA|Madden|boomshakalaka)\b/i, t); assert.doesNotMatch(t.replace(/\[(excited|laugh)\] ?/g, ''), /[[\]{}\d]/, t); } for (const v of [...CREWS.flatMap((c) => [c.P, c.C]), ...Object.values(HALL)]) { assert.ok(EXTRAS[v]); }
  for (const [id, B] of Object.entries(BANKS)) { assert.ok(B.start && B.idle.C.length >= 10, id); for (const [k, X] of Object.entries(B)) for (const r of Object.keys(X)) assert.ok(['P', 'C', 'H', 'S', 'hot'].includes(r), `${id} ${k} ${r}`); } assert.ok(ANY.bridge.C.length > 3); assert.equal(word(42), 'forty two'); assert.equal(bit.down(3, 7), 'Third and seven.'); assert.equal(bit.down(1, 'goal'), 'First and goal.');
});
for (const id of Object.keys(SPORTS)) test(`${id}: a whole game is called, one voice at a time, with the final score at the end`, () => {
  const s = make(id), A = ears(LINES), V = CREWS[crewOf(s)]; assert.equal(booths(s), id); run(s, A); assert.equal(s.phase, 'done'); assert.ok(A.said.length > 20, `${A.said.length} lines`); const talk = A.said.reduce((n, [, , t]) => n + 0.25 + t.length * 0.06, 0) / A.T; assert.ok(talk > 0.15 && talk < 0.8, `talks ${talk}`);
  const all = A.said.map((q) => q[2]); assert.ok(all.some((t) => [...ANY.win.P, ...ANY.easy.P].includes(t)), 'the end'); assert.ok(A.said.some(([, v]) => v === V.P) && A.said.some(([, v]) => v === V.C)); assert.ok(!A.said.some(([, v]) => CREWS[1 - crewOf(s)].P === v), 'only one crew'); const [a, b] = [...s.goals].sort((x, y) => y - x); if (a !== b) assert.ok(all.includes(bit.much(a)) && all.includes(bit.to(b)), `${a} to ${b}`); assert.ok(all.some((t) => FIRST.map(bit.name).includes(t)), 'names are called');
  const long = A.said.filter(([, , t]) => t.length > 34), last = new Map(); let twice = 0; for (const [t, , x] of long) { if (t - (last.get(x) ?? -999) < 40) twice++; last.set(x, t); } assert.ok(twice <= Math.max(2, long.length * 0.12), `${twice} of ${long.length} long lines came back within 40 seconds`); assert.equal(A.low, false, 'the music is back');
});
test('small talk is finished, then the big moment comes first', () => {
  const s = make('hoops'), A = ears(LINES), b = new Booth({ audio: A, sim: s, box: null, rng: () => 0.99 }), tick = (n) => { for (let i = 0; i < n; i++) { A.T += 1 / 60; b.update(1 / 60); } }; b.fresh = false; s.phase = 'play'; b.list = []; A.hush = () => assert.fail('cut off'); const story = BANKS.hoops.idle.C[0]; b.put(4, [['C', story]]); tick(60); assert.equal(A.said.at(-1)[2], story); const end = A.end;
  b.put(3, [['P', BANKS.hoops.run.P[0]]]); s.tape = [{ n: 1, k: 'make', b: 0, who: 0, how: 'oop', pts: 2, last: false, over: false, help: -1, streak: 1, run: 2, total: 2 }]; s.goals = [2, 0]; tick(9); assert.equal(A.said.at(-1)[2], story, 'nobody is cut off'); while (A.said.at(-1)[2] === story && A.T < end + 5) tick(1); assert.equal(A.said.at(-1)[2], bit.name('Beaky'), 'the big moment is next'); assert.ok(A.said.at(-1)[0] >= end); tick(600); assert.ok(A.said.some((q) => BANKS.hoops.oop.P.includes(q[2]))); b.stop();
});
test('names: every one a computer bird can have is there, and without one the line still works', () => {
  assert.equal(nameOf({ name: 'Beaky2 Bell', human: -1, pilot: -1 }), 'Beaky'); const known = new Set(firstNames()); for (const n of ['Beaky', 'Flozzy', 'Snorbert']) assert.ok(known.has(n), n);
  const A = ears(LINES, ([, t]) => !FIRST.map(bit.name).includes(t)); run(make('hoops', 'NONAMES'), A); assert.ok(A.said.length > 20); assert.ok(!A.said.some(([, , t]) => BANKS.hoops.points.P.includes(t)), 'no points without a name'); const N = ears([]); run(make('baseball', 'MUTE'), N); assert.equal(N.said.length, 0);
});
