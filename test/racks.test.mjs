// The three-point contest: the shot, the racks, and the all-star weekend of a basketball career.
import assert from 'node:assert/strict';
import test from 'node:test';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { racks } from '../src/party/racks.js';
import { DUNK } from '../src/party/hoops.js';
import { JAMS, jams, judge } from '../src/party/jams.js';
import * as K from '../src/party/career.js';
import * as Stars from '../src/party/careerStars.js';
import * as L from '../src/party/season.js';

const game = (n = 4, extra = {}, human = 0) => new PartySim('racks', Array.from({ length: n }, (_, i) => ({ key: `b${i}`, name: `Bird ${i}`, human: i === human ? 0 : -1, skill: 0.6 })), { seed: 'RACKS', extra });
/** Plays it through with a thumb that lets go this long after the jump. */
const play = (s, hold) => { for (let i = 0; i < 6000 && s.phase !== 'done'; i++) { const b = s.birds[0], down = b.aim ? b.aim.t < hold : b.left > 0 && b.rest <= 0 && b.grounded; s.step([{ sq: down }]); } return s.birds[0]; };

test('letting go at the top goes in every time, early and late mostly do not', () => {
  const s = game(), b = play(s, racks.BEST); assert.equal(s.phase, 'done'); assert.equal(b.all, 25); assert.equal(b.score, 25 + 5 + 10, 'golden balls count double and a clean rack is worth two'); const early = play(game(), 0.12), late = play(game(), 9); assert.ok(early.all < 8 && late.all < 8, `${early.all} and ${late.all}`);
});
test('everybody has a rack alone and moves one along, however many there are', () => {
  for (const n of [1, 2, 4, 6, 8]) { const s = game(n, {}, -1), seen = s.birds.map(() => new Set()); for (let i = 0; i < 6000 && s.phase !== 'done'; i++) { s.step([]); if (s.stage === 'shoot') { const at = s.birds.map((b) => racks.rackOf(s, b)); assert.equal(new Set(at).size, n); at.forEach((k, j) => seen[j].add(k)); } } assert.equal(s.phase, 'done'); assert.ok(seen.every((q) => q.size === 5)); assert.ok(s.birds.every((b) => b.left === 0)); }
});
test('a press just before the next ball is in hand counts, a tap shorter than the crouch is no shot, and a wide moment forgives more', () => {
  const s = game(1); while (s.time < 0.3) s.step([]); s.step([{ sq: true }]); s.step([]); for (let i = 0; i < 20; i++) s.step([]); assert.equal(s.birds[0].left, 5, 'just a tap'); assert.ok(racks.window(game(1, { wide: [1.4] }), s.birds[0]) > racks.window(s, s.birds[0]) * 1.3); assert.ok(STEP > 0);
});

const pro = (o = {}) => { const S = K.newCareer({ seed: 'stars', name: 'Tony', pos: 1, b: K.buildsFor(1)[1], second: 'make', games: 14, mins: 2, injuries: false, ...o }); K.scouted(S); K.draftNight(S); return S; }, THREE = 2;
test('all-star weekend: once a year, for good shooters, and it pays', () => {
  const S = pro(); assert.ok(!Stars.open(S)); while (S.day < S.games / 2) L.skip(S, 'one'); assert.ok(Stars.open(S)); S.stars = []; S.birds.h0.r[THREE] = 50; assert.ok(!Stars.invited(S).ok); S.birds.h0.r[THREE] = 80; assert.ok(Stars.invited(S).ok); const R = Stars.rivals(S); assert.equal(R.length, 5); assert.ok(R.every((q) => q.n >= 60), R.map((q) => q.n).join());
  const F = Stars.field(S, [{ key: 'p1', name: 'Tony', human: 0, mods: { a: 1 } }, { key: 'p2', name: 'Pal', human: 1, mods: {} }]); assert.equal(F.birds.length, 6); assert.equal(new Set(F.birds.map((b) => b.name)).size, 6); assert.equal(F.birds.filter((b) => b.human >= 0).length, 2); assert.ok(F.extra.wide[0] > 1 && F.extra.wide[1] === 1);
  const gold = S.career.feathers, n = K.legacy(S.career), T = Stars.worked(S); assert.equal(T.length, 6); assert.deepEqual(T, Stars.worked(S)); assert.ok(Stars.done(S, 1, 33).length >= 2); assert.ok(S.career.feathers >= gold + 1500); assert.ok(K.legacy(S.career) > n); assert.ok(!Stars.open(S)); assert.deepEqual(Stars.done(S, 1, 40), [], 'only once');
  const B = L.reviveLeague(JSON.parse(JSON.stringify(S))); assert.ok(B); assert.equal(B.career.best.contest, 33); assert.ok(B.career.honours.some((h) => h.k === 'three')); for (let i = 0; i < 300 && S.phase !== 'over'; i++) L.skip(S, 'one'); K.summer(S); assert.ok(!Stars.open(S));
});
test('the computers of the league shoot like their numbers say', () => {
  const pts = (n) => { let t = 0; for (let g = 0; g < 6; g++) { const s = new PartySim('racks', [0, 1, 2].map((i) => ({ key: `k${i}`, name: `k${i}`, human: -1, skill: Stars.skillOf(n) })), { seed: `s${g}` }); for (let i = 0; i < 6000 && s.phase !== 'done'; i++) s.step([]); t += s.birds.reduce((a, b) => a + b.score, 0) / 18; } return t; }; const a = pts(60), b = pts(78), c = pts(96); assert.ok(a < b && b < c, `${a} ${b} ${c}`); assert.ok(a > 12 && c < 36, `${a} ${c}`); 
});

const fly = (o = {}, n = 3) => { const s = new PartySim('jams', Array.from({ length: n }, (_, i) => ({ key: `b${i}`, name: `Bird ${i}`, human: i ? -1 : 0, skill: 0.6 })), { seed: 'JAMS', extra: o.extra }), b = s.birds[0], dir = { one: [0, 0], back: [0, -1], mill: [-1, 0], turn: [1, 0], legs: [0, 1] }, seen = []; for (let i = 0; i < 9000 && s.phase !== 'done'; i++) { const [mx, my] = dir[(o.styles ?? Object.keys(JAMS))[(s.turn - 1) % (o.styles ?? Object.keys(JAMS)).length]]; s.step([{ mx, my, sq: b.st === 'run' ? b.z >= jams.LINE - (o.short ?? 0.1) : b.st === 'air' && b.t / jams.AIR < (o.let ?? DUNK) - 0.01 }]); if (b.st === 'show' && seen.length < s.turn) seen.push(b.got); } return { s, b, seen }; };
test('the dunk contest: five different ones on time are close to perfect, and the hardest gets a fifty', () => { const { s, b, seen } = fly(); assert.equal(s.phase, 'done'); assert.equal(b.perfect, 5); assert.equal(seen.length, 5); assert.ok(b.score >= 225, `${b.score}`); assert.equal(Math.max(...seen), 50); assert.equal(b.rank, 1); });
test('the judges tire of the same dunk, like a take-off close to the line, and a badly timed one hits the rim', () => { const same = fly({ styles: ['one'] }); assert.ok(same.seen[4] < same.seen[0] - 10, same.seen.join()); assert.ok(fly({ short: 3 }).b.score < fly().b.score - 15); assert.ok(fly({ let: 0.4 }).seen.every((n) => n === 10)); assert.ok(fly({ let: 2 }).seen.every((n) => n === 10), 'never let go'); assert.equal(judge('legs', 1, 1), 50); for (const k of Object.keys(JAMS)) assert.ok(judge(k, 0, 0, 9) >= 20 && judge(k, 1, 1) <= 50); });
test('one to eight birds can fly, and somebody who never presses still gets through it', () => { for (const n of [1, 2, 5, 8]) { const s = new PartySim('jams', Array.from({ length: n }, (_, i) => ({ key: `b${i}`, name: `Bird ${i}`, human: i ? -1 : 0, skill: 0.5 })), { seed: `n${n}` }); for (let i = 0; i < 9000 && s.phase !== 'done'; i++) s.step([{}]); assert.equal(s.phase, 'done'); assert.equal(s.birds[0].score, 50); assert.ok(s.time < jams.time); } });
test('the dunk contest in a career: its own invitation, its own trophy, and it does not use up the other one', () => {
  const S = pro(); while (S.day < S.games / 2) L.skip(S, 'one'); S.stars = []; for (const i of [0, 9, 10]) S.birds.h0.r[i] = 50; assert.ok(!Stars.invited(S, 'jam').ok); for (const i of [0, 9, 10]) S.birds.h0.r[i] = 85; assert.ok(Stars.open(S, 'jam') && Stars.invited(S, 'jam').ok); const F = Stars.field(S, [{ key: 'p1', name: 'Tony', human: 0, mods: {} }], 'jam'); assert.equal(F.birds.length, 6); assert.ok(F.extra.wide[0] > 1); assert.equal(Stars.worked(S, 'jam').length, 6); assert.ok(Stars.worked(S, 'jam').every(([, n]) => n >= 90 && n <= 250));
  assert.ok(Stars.done(S, 1, 231, 'jam').length >= 2); assert.ok(!Stars.open(S, 'jam')); assert.ok(Stars.open(S)); assert.equal(S.career.best.jam, 231); assert.ok(L.reviveLeague(JSON.parse(JSON.stringify(S))).career.honours.some((h) => h.k === 'jam')); Stars.stay(S); assert.ok(!Stars.open(S));
});
