// The practice court of Flamingsketball: the ball always comes back, nothing blows a whistle, and the tally is right.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PartySim } from '../src/party/PartySim.js';
import { GYM, gymOf, gymWords, onChart } from '../src/party/hoopsGym.js';
import { booths } from '../src/party/booth.js';
import { quickMatch } from '../src/party/season.js';
import { makeRng } from '../src/core/rng.js';
import { BARE, wide } from '../src/party/hoopsCoach.js';
import { FLOOR } from '../src/party/hoops.js';

const court = (what, n = 1) => { const hs = Array.from({ length: n }, (_, i) => ({ key: `p${i}`, name: `Pal ${i}`, human: i, mods: {} })), M = gymOf(quickMatch({ seed: 'GYM', clubs: ['stilts', 'croakers'], humans: hs, picks: hs.map(() => ({ side: 0, lock: true })), level: 0.6, size: 5, secs: 120, calls: 'street', control: 'bird' }), what); return new PartySim('hoops', M.birds, { seed: 'GYM', extra: { deal: M.deal } }); };
/** Thumbs that shoot as soon as they have the ball and let go about right. */
const shooter = (s, hold) => s.birds.filter((b) => b.human >= 0).map((b) => ({ sq: s.ball.by === b.id && (b.aim ? b.aim.t < b.aim.best + hold : s.tick % 2 === 0) }));
const run = (s, secs, pads) => { for (s.tick = 0; s.tick < secs * 60; s.tick++) s.step(pads(s)); return s; };

test('who is there: the people, and a guard each only when asked for', () => {
  for (const what of Object.keys(GYM)) for (const n of [1, 2, 4]) { const s = court(what, n); assert.equal(s.birds.filter((b) => b.human >= 0 && b.team === 0).length, n); assert.equal(s.birds.filter((b) => b.team === 1).length, what === 'guard' ? n : 0); assert.ok(s.birds.filter((b) => b.human >= 0).every((b) => b.lock === b.human)); }
});
test('shooting around: well timed shots fall, the ball comes back every time, in turns, and nothing ever ends', () => {
  const s = run(court('shoot', 2), 180, (q) => shooter(q, 0)), [a, b] = s.birds; assert.equal(s.phase, 'play'); assert.equal(s.period, 1); assert.ok(a.fga + b.fga > 40, `${a.fga + b.fga} shots in three minutes`); assert.ok(Math.abs(a.fga - b.fga) <= 2, 'in turns'); assert.ok(a.fgm + b.fgm > 0.8 * (a.fga + b.fga - 1)); assert.ok(s.gym.got[a.id].green > 0 && s.gym.got[a.id].best > 3); assert.equal(s.coach[0].left, 0); assert.equal(a.energy, 1);
  const hits = s.gym.dots.filter((d) => d.hit).length; assert.ok(s.gym.dots.length <= 60 && hits > 0.8 * s.gym.dots.length - 2); assert.match(gymWords(s, a)[0], /perfect/); assert.equal(booths(s), null, 'nobody comments on practice');
});
test('bad timing misses, and the ball still comes back', () => { const s = run(court('shoot'), 120, (q) => shooter(q, 0.3)), b = s.birds[0]; assert.ok(b.fga > 14, `${b.fga}`); assert.ok(b.fgm < 0.5 * b.fga); assert.ok(s.gym.dots.some((d) => !d.hit)); });
test('free throws come ten at a time, for one after the other', () => { const s = run(court('line', 2), 200, (q) => shooter(q, 0)), [a, b] = s.birds; assert.ok(a.fta >= 10 && b.fta >= 10, `${a.fta} and ${b.fta}`); assert.equal(a.fga, 0); assert.ok(a.ftm > 7); assert.match(gymWords(s, a)[0], /free throws/); });
test('a guard never keeps the ball, and any buttons at all never stop practice', () => {
  for (const what of Object.keys(GYM)) { const R = makeRng(`mash/${what}`), s = court(what, 2); let hold = [{}, {}], lost = 0, most = 0; run(s, 150, (q) => { if (q.tick % 9 === 0) hold = hold.map(() => ({ mx: R.range(-1, 1), my: R.range(-1, 1), ax: R.chance(0.3) ? R.range(-1, 1) : 0, ay: R.chance(0.3) ? R.range(-1, 1) : 0, ...Object.fromEntries(['jump', 'fire', 'dash', 'sq', 'circle', 'tri', 'l1', 'r1', 'l2', 'r2', 'du', 'dd', 'dl', 'dr', 'r3', 'pad'].map((k) => [k, R.chance(0.2)])) })); const H = q.birds[q.ball.by]; lost = H && !H.team ? 0 : lost + 1; most = Math.max(most, lost); return hold; }); assert.equal(s.phase, 'play'); assert.ok(most < 60 * 9, `${what}: ${most / 60} s without the ball`); for (const b of s.birds) assert.ok(Number.isFinite(b.x + b.z + b.pts)); assert.ok(!s.inb && !s.tip && !(s.pause > 0)); }
});
test('the picture of the court has the hoop at the bottom and half-way at the top', () => { assert.deepEqual(onChart(FLOOR.CX, 0), [0.5, 0]); assert.equal(onChart(0, 0)[1], 1); assert.ok(onChart(FLOOR.HX, 5)[0] > 0.5); });
test('without the meter a person has a little more room, and the computers do not', () => { const s = court('guard'), [me, them] = s.birds, h = { x: FLOOR.HX, z: 0, dx: 1, dz: 0 }, at = (b) => wide(s, b, 'jumper', h), a = [at(me), at(them)]; s.bare = true; assert.ok(Math.abs(at(me) / a[0] - BARE) < 1e-9); assert.equal(at(them), a[1]); });
test('a guard who wins the ball stands still with it, hands it back, and it counts as one stop', () => {
  const s = court('guard'), me = s.birds[0], f = s.birds.find((b) => b.team); for (let k = 0; k < 300; k++) s.step([]);   /* the countdown */ Object.assign(s.ball, { by: f.id, last: f.id, mode: 'held', t: 0, pts: 0 }); Object.assign(me, { x: FLOOR.HX - 3, z: 2, vx: 0, vz: 0 }); const x = f.x, z = f.z, n = s.gym.stops; let t = 0; while (s.ball.by !== me.id && t++ < 60 * 8) { s.step([]); assert.ok(s.ball.mode !== 'shot', 'no scoring at the other hoop'); if (s.ball.by === f.id) assert.ok(Math.hypot(f.x - x, f.z - z) < 4, 'stays about where the ball was won'); } assert.equal(s.ball.by, me.id); assert.equal(s.gym.stops, n + 1);
});
