// Builds on the basketball court: who is big, who is quick off the mark, and that size reaches contests without stacking one rating twice.
import test from 'node:test';
import assert from 'node:assert/strict';
import { athlete, speedTier, stepTier } from '../src/party/sportBuild.js';
import { hoopsBuild, shapeBird } from '../src/party/hoopsBody.js';
import { bodyOf, cleanCourt, courtCard } from '../src/party/hoopsCards.js';
import { cardOf } from '../src/party/season.js';
import { heft } from '../src/party/hoopsGame.js';
import { SKILLS } from '../src/party/hoopsBuilds.js';

const SK = Object.keys(SKILLS), SPEED = SK.indexOf('speed'), rated = (n) => SK.map((k) => (k === 'speed' ? n : 78)), stats = (accel) => ({ speed: 1, accel, turn: 1, stop: 1, dash: 1, steady: 1, jump: 1, reach: 1 });
const bird = (S = stats(1), extra = {}) => ({ inp: { wx: 1, wz: 0 }, speed: 0, vx: 0, vz: 0, S, mind: {}, ...extra });

test('the rating curves hit their three numbers and keep going one way', () => {
  assert.equal(speedTier(0), 0.84); assert.equal(speedTier(0.5), 1.1); assert.equal(speedTier(1), 1.37);
  assert.equal(stepTier(0), 0.74); assert.equal(stepTier(0.5), 1.15); assert.equal(stepTier(1), 1.55);
  for (const f of [speedTier, stepTier]) { let was = -1; for (let k = 0; k <= 1.0001; k += 0.1) { const v = f(k); assert.ok(v >= was - 1e-12); was = v; } }
});

test('a listed size wins over the place it plays, and every place has a real fallback', () => {
  const c = hoopsBuild({ id: 'a', pos: 4, big: [84, 270] }), pg = hoopsBuild({ id: 'b', pos: 0, big: [74, 190] });
  assert.equal(c.height, 84); assert.equal(pg.height, 74); assert.ok(c.span > pg.span); assert.equal(c.reach, Math.round((c.span / 78) * 1000) / 1000);
  assert.ok(c.frame > pg.frame && c.frame <= 1.25 && pg.frame >= 0.85);
  const tall = hoopsBuild({ id: 'c', pos: 4 }), small = hoopsBuild({ id: 'd', pos: 0 });
  assert.ok(tall.height > small.height, `${tall.height} ${small.height}`);
  assert.equal(hoopsBuild({ id: 'e', type: 'High flyer' }).role, 'PF', 'the real archetype name is read');
  const big = hoopsBuild({ id: 'e', type: 'Powerhouse' }), quick = hoopsBuild({ id: 'e', type: 'Speedster' });
  assert.ok(big.height > quick.height, 'a fallback still knows a big bird from a guard');
  assert.deepEqual(hoopsBuild({ id: 'f', pos: 2 }), hoopsBuild({ id: 'f', pos: 2 }), 'the same bird is the same size every time');
  assert.deepEqual(hoopsBuild({ id: 'f', pos: 2, key: 0 }), hoopsBuild({ id: 'f', pos: 2, key: 7.4 }), 'the clock in b.key never changes the size');
  const court = hoopsBuild({ id: 'g', human: 0, court: { r: rated(78), ovr: 78, type: 'Powerhouse', bt: {} } }), guard = hoopsBuild({ id: 'g', human: 0, court: { r: rated(78), ovr: 78, type: 'Speedster', bt: {} } });
  assert.ok(court.height > guard.height, 'a quick-play player is built from its court card');
  const plain = hoopsBuild({ type: 'All-rounder' });
  assert.ok(plain.height >= 71 && plain.height <= 91 && plain.reach > 0.9 && plain.reach < 1.3);
});

test('size reaches contests once: the same legs are not multiplied twice', () => {
  const S = stats(1), short = { pos: 0, big: [74, 180], S }, tall = { id: 't', pos: 4, big: [84, 270], S: { ...S } };
  shapeBird(short); shapeBird(tall);
  assert.ok(tall.S.reach > short.S.reach && tall.build.frame > short.build.frame);
  assert.ok(tall.S.reach <= 1.5 && short.S.reach >= 0.8);
  assert.equal(tall.S.reach, Math.min(1.5, Math.max(0.8, S.reach * Math.min(1.16, tall.build.reach))));
  const once = tall.S.reach; shapeBird(tall); assert.equal(tall.S.reach, once, 'a second call does not compound the reach');
  const bench = { human: 0, type: 'Powerhouse', S: { ...S } }; shapeBird(bench); const first = bench.S.reach; bench.S = { ...S }; shapeBird(bench); assert.equal(bench.S.reach, first, 'coming back from the bench starts from the old reach again');
  const fallback = { id: 'q', human: 0, type: 'Powerhouse', S: { ...S } }; shapeBird(fallback); assert.ok(fallback.S.reach > S.reach, 'quick play with no listed size still reaches');
  const pickup = { id: 3, who: 3, human: -1, type: 'Powerhouse', S: { ...S, reach: 1.2 } };
  shapeBird(pickup); const build = pickup.build; pickup.human = 0; shapeBird(pickup);
  assert.equal(pickup.S.reach, 1.2); assert.deepEqual(pickup.build, build, 'switching controllers does not change a pickup player');
  assert.equal(bodyOf(rated(99)).vMax.mul, speedTier(1), 'the card is not tiered twice');
  assert.equal(bodyOf(rated(20)).vMax.mul, speedTier(0));
  assert.ok(Math.abs(bodyOf(rated(99)).accelMul.mul - (1 + (stepTier(1) - 1) / 0.7)) < 1e-12);
});

test('first step and top speed clearly separate a sprinter from a heavy bird, in quick play too', () => {
  const slow = bodyOf(rated(30)), fast = bodyOf(rated(99));
  assert.ok(fast.vMax.mul > slow.vMax.mul * 1.4);
  const push = (accel) => heft(bird(stats(accel))).push;
  assert.ok(push(stepTier(1)) > push(stepTier(0)) * 1.5, `${push(stepTier(1))} against ${push(stepTier(0))}`);
  const quick = hoopsBuild({ type: 'Speedster' }), big = hoopsBuild({ type: 'Powerhouse' });
  assert.ok(quick.reach < big.reach);
});

test('a season card carries the place and the listed measurements, and refuses junk', () => {
  const p = { id: 'p9', name: 'Test Bird', pos: 4, big: [84, 270], r: rated(78), b: 'anchor', age: 25, pot: 88 };
  const c = cardOf(p);
  assert.equal(c.pos, 4); assert.deepEqual(c.big, [84, 270]);
  const clean = cleanCourt({ r: rated(78), ovr: 78, type: 'Powerhouse', bt: {}, pos: 4, big: [84, 270] });
  assert.equal(clean.pos, 4); assert.deepEqual(clean.big, [84, 270]);
  const court = courtCard({ r: rated(78), ovr: 78, type: 'Powerhouse', bt: {}, pos: 4, big: [84, 270] });
  assert.equal(court.pos, 4); assert.deepEqual(court.big, [84, 270]);
  const junk = cleanCourt({ r: rated(78), ovr: 78, type: 'Powerhouse', bt: {}, pos: 9, big: [999, 'fat'] });
  assert.equal(junk.pos, undefined); assert.equal(junk.big, undefined);
});

test('the size given to athlete is used exactly when it is a listed measurement', () => {
  const a = athlete({ id: 'x' }, 'C', 84, 90, 1.17, true), b = athlete({ id: 'x' }, 'C', 84, 90, 1.17, true);
  assert.equal(a.height, 84); assert.equal(a.span, 90); assert.equal(a.frame, 1.17); assert.equal(a.reach, Math.round((90 / 78) * 1000) / 1000);
  assert.deepEqual(a, b);
});
