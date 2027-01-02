import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { FLOOR } from '../src/party/hoops.js';
import { packInput, readInput } from '../src/net/wire.js';
import { Listener, Teller } from '../src/net/graph.js';

const DEAL = { size: 3, secs: 60, periods: 4, calls: 'full' }, field = (n, humans, mods = {}) => Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: humans.indexOf(i), mods, look: {}, skill: 0.6 }));
/** A match past the tip. humans: the birds that are played, in the order of their seats. */
const start = (n, humans, deal = {}, seed = 'M') => { const s = new PartySim('hoops', field(n, humans), { seed, extra: { deal: { ...DEAL, ...deal } } }); while (s.phase === 'countdown' || s.tip) s.step([]); return s; };
const FAR = FLOOR.HX - 14;   // places near the hoop were first written for a hoop at 14
const TOWARDS = { ax: -1 }, BACK = { ax: 1 }, RIGHT = { ay: 1 }, LEFT = { ay: -1 };   // the stick for a side that attacks the hoop at +x
const lay = (s, spots) => { s.tip = s.inb = s.free = null; s.wantRest = -1; s.birds.forEach((b, i) => Object.assign(b, { x: -13 + i * 0.1, z: (i - 3) * 2.6, y: 0, vx: 0, vz: 0, vy: 0, stun: 0, grounded: true, aim: null, slam: null, grab: 0, snag: 0, bite: 0, picked: false, post: false, screen: null })); for (const i in spots) Object.assign(s.birds[i], spots[i]); };
const hold = (s, b) => { Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, missed: false, lob: false }); s.side = b.team; s.shot = s.long; s.front = true; s.ball.x = b.x; s.ball.z = b.z; b.safe = 0; b.trip = false; };
/** Plays a script: [[steps, input or inputs], …]. Collects every word shown over any bird. */
const play = (s, script, words = new Set()) => { for (const [n, p] of script) for (let i = 0; i < n; i++) { s.step(Array.isArray(p) ? p : [p]); for (const b of s.birds) if (b.grade) words.add(b.grade.text.replace(/ ×\d/, '')); if (s.call) words.add(s.call.text); } return words; };
const said = (w, t) => assert.ok(w.has(t), `${t}: ${[...w].join(' | ')}`);
import { BACK as REFILL, POPS, dueStep, jumpCue, popStep, spend, strictly, timing } from '../src/party/hoopsFeel.js';

test('a pass leaves the wing at once, and only a long press asks for it back', () => {
  const s = start(4, [0]); lay(s, { 0: { x: 2, z: 0 }, 2: { x: 5, z: 3 } }); hold(s, s.birds[0]); play(s, [[2, { jump: true }]]); assert.equal(s.ball.mode, 'pass', 'two steps after the press it is on its way');
  play(s, [[6, {}]]); assert.equal(s.birds[2].human, 0, 'a tap: control goes along with the ball');
});
test('three bursts a possession: big moves tire, and they come back with time or the other way', () => {
  const s = start(4, [0]), b = s.birds[0]; lay(s, { 0: { x: 2, z: 0 } }); hold(s, b); popStep(s, 1 / 60); assert.equal(b.pop, POPS); const used = [1, 2, 3].map(() => spend(s, b)); assert.deepEqual(used, [1, 1, 1]); assert.equal(spend(s, b), 0.45, 'the fourth is a tired one'); const low = b.pop; popStep(s, REFILL); assert.ok(b.pop > low + 0.9); s.side = 1; popStep(s, 1 / 60); assert.equal(b.pop, POPS, 'fresh when the ball changes sides');
  const q = start(4, [0]), c = q.birds[0]; lay(q, { 0: { x: 2, z: 0 } }); hold(q, c); c.hand = 1; popStep(q, 1 / 60); play(q, [[5, { ...TOWARDS, r2: true }], [8, { r2: true }]]); assert.ok(c.pop < POPS, 'a hard dribble move costs one');
});
test('words for a release, and hard levels where only the green goes in', () => {
  assert.deepEqual([timing(0, 0.04), timing(-0.06, 0.04), timing(0.09, 0.04), timing(-0.3, 0.04)], ['Perfect', 'Slightly early', 'Late', 'Very early']);
  const shots = (strict, late, n = 40) => { let made = 0; for (let k = 0; k < n; k++) { const s = start(2, [0, 1], {}, `G${k}`), b = s.birds[0]; s.dials = { all: { strict } }; assert.equal(strictly(s, s.birds[0]), Math.max(0, (strict - 50) / 50)); lay(s, { 0: { x: 6 + FAR, z: 0 } }); hold(s, b); play(s, [[9, BACK]]); const A = b.aim, m = Math.max(1, Math.round((A.best - A.t) * 60) + late); play(s, [[m, BACK], [14, {}]]); assert.ok(b.read, 'there is a read'); assert.equal(b.read.cover, 0); if (!late) assert.equal(b.read.word, 'Perfect'); const at = s.goals[0]; play(s, [[110, {}]]); if (s.goals[0] > at) made++; } return made / n; };
  assert.equal(shots(100, 0, 12), 1, 'green and open: in'); assert.equal(shots(100, 7, 24), 0, 'late on the hardest level: never'); assert.ok(shots(50, 5, 24) > 0, 'late on an easy one can still fall');
});
test('the ring for a rebound: far off first, then the moment', () => {
  const s = start(2, [0, 1]), b = s.birds[0]; lay(s, { 0: { x: FLOOR.HX - 1.5, z: 0 } }); Object.assign(s.ball, { by: -1, mode: 'loose', missed: true, x: FLOOR.HX - 1.2, y: 9, z: 0, vx: 0, vz: 0, vy: 3, last: 1 }); const seen = []; for (let i = 0; i < 90 && s.ball.y > 3.6; i++) { const C = jumpCue(s, b); if (C) seen.push(C); s.ball.vy -= 24 / 60; s.ball.y += s.ball.vy / 60; }
  assert.ok(seen.length > 5, `${seen.length}`); assert.ok(seen[0].u > seen.at(-1).u); assert.ok(!seen[0].now && seen.some((c) => c.now)); assert.equal(jumpCue(s, { ...b, grounded: false }), null);
});
test('a full meter waits for the right stick on a pad, and starts by itself for everybody else', () => {
  const s = { time: 10, birds: [{ human: 0, due: ['shoot', 9], fire: 0, press: {}, inp: { keys: false } }, { human: -1, due: ['guard', 9], fire: 0, press: {}, inp: {} }] }, went = []; const go = () => dueStep(s, (b, k) => went.push(k)); go(); assert.deepEqual(went, ['guard']); s.birds[0].inp.take = true; go(); assert.deepEqual(went, ['guard', 'shoot']); s.birds[0].due = ['play', 10]; go(); assert.equal(went.length, 2, 'held is not pressed again'); s.time = 40; go(); assert.equal(went.length, 3, 'and after a while it goes anyway');
});
test('a flick during a move comes out after it, and a shot asked for while the pass is in the air goes up', () => {
  const s = start(2, [0, 1]), b = s.birds[0]; lay(s, { 0: { x: 3, z: 0 } }); hold(s, b); b.hand = 1; const w = play(s, [[5, LEFT], [9, {}], [4, LEFT], [30, {}]]); said(w, 'Between the legs'); said(w, 'Hesitation');
  const c = start(4, [0]); lay(c, { 0: { x: 2, z: 0 }, 2: { x: 6 + FAR, z: 5 } }); hold(c, c.birds[0]); play(c, [[3, { jump: true }]]); let up = false; for (let i = 0; i < 90 && !up; i++) { play(c, [[1, { sq: true }]]); up = !!c.birds[2].aim; } assert.ok(up, 'caught and already shooting');
});
test('all of it travels to a second computer', () => {
  const make = () => new PartySim('hoops', field(4, [0]), { seed: 'LAN', extra: { deal: DEAL } }), a = make(), b = make(), T = new Teller(a), L = new Listener(b); Object.assign(a.birds[0], { pop: 1.5, due: ['shoot', 3], read: { t: 2, word: 'Perfect', cover: 10, tempo: 'good', good: true } }); L.apply(JSON.parse(JSON.stringify(T.diff())));
  for (const k of ['pop', 'due', 'read']) assert.deepEqual(b.birds[0][k], a.birds[0][k]);
});
