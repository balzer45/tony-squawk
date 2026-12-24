import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { DEAL } from '../src/party/hoopsGame.js';
import { fighterOf, startFight } from '../src/party/hoopsDrama.js';
import { Listener, Teller } from '../src/net/graph.js';
import { act, flairOf } from '../src/party/hoopsFlair.js';

const make = (humans = [0], deal = {}, seed = 'DRAMA') => new PartySim('hoops', Array.from({ length: 6 }, (_, i) => ({ key: `B${i}`, name: `Bird${i}`, human: humans.indexOf(i), mods: {}, skill: 0.6 })), { seed, extra: { deal: { ...DEAL, secs: 60, ...deal } } });
const step = (s, inp = []) => { s.step(inp); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; }, run = (s, secs, inp, till) => { for (let i = 0; i < secs * 60; i++) { step(s, typeof inp === 'function' ? inp(i) : inp); if (till?.()) return true; } return false; };
const bench = [0, 1].map((t) => [0, 1].map((i) => ({ name: `Sub${t}${i}`, look: { color: '#fff' }, mods: {}, skill: 0.6 })));

test('a wild dunk stops the match for a scene, and play goes on exactly where it was', () => {
  const s = make(); run(s, 14, [], () => !s.tip && !s.inb && s.time > 13); s.due = { at: 0, kind: 'hype', what: 'poster', a: 0, b: 1 }; while (s.tip || s.inb || s.pause > 0 || s.free) step(s); s.due = { at: 0, kind: 'hype', what: 'poster', a: 0, b: 1 }; const was = s.birds.map((b) => [b.x, b.z]), clock = s.clock, by = s.ball.by; step(s); assert.equal(s.show?.kind, 'hype'); assert.match(s.show.text, /Bird/); const far = Math.hypot(s.show.home[0].x - was[0][0], s.show.home[0].z - was[0][1]); assert.ok(far < 1);
  for (let i = 0; i < 60; i++) { step(s); for (const b of s.birds) { const J = flairOf(act(s, b), s.time); for (const k of ['up', 'pitch', 'roll', 'twist']) assert.ok(Number.isFinite(J?.[k] ?? 0)); } } assert.equal(s.clock, clock, 'the clock waits'); assert.ok(run(s, 5, [], () => !s.show)); assert.equal(s.ball.by, by); s.birds.forEach((b, i) => assert.ok(Math.hypot(b.x - was[i][0], b.z - was[i][1]) < 1));
  s.due = { at: 0, kind: 'hype', what: 'fire', a: 0, b: 1 }; while (!s.show) step(s); run(s, 1, []); step(s, [{ jump: true }]); assert.equal(s.show, null, 'Cross skips it');
});
test('a fight: buttons matter, both birds are thrown out, the bench or a fan comes on, and it looks the same on a LAN', () => {
  for (const deal of [{ bench }, {}]) {
    const s = make([0], deal), far = make([0], deal), T = new Teller(s), L = new Listener(far); run(s, 8, [], () => !s.tip && !s.inb && s.ball.by >= 0); startFight(s, 2, 1); assert.equal(s.birds[2].human, 0, 'the player takes over the bird in the fight'); const clock = s.clock; run(s, 4, [], () => s.show.st === 'fight'); const me = fighterOf(s, s.birds[2]), foe = fighterOf(s, s.birds[1]);
    run(s, 24, (i) => [{ mx: i % 9 ? -1 : 0, sq: i % 24 < 3, l2: false }], () => { for (const b of s.birds) flairOf(act(s, b), s.time)?.neck?.(1); return s.show?.st !== 'fight'; }); assert.ok(foe.hp < 90, `${foe.hp}`); assert.ok(me.hits > 0); L.apply(JSON.parse(JSON.stringify(T.diff()))); assert.equal(far.show.st, 'end'); assert.ok(Math.abs(far.show.sides[1].hp - s.show.sides[1].hp) < 0.01);
    assert.ok(run(s, 8, [], () => !s.show)); assert.equal(s.clock, clock); assert.notEqual(s.birds[2].name, 'Bird2'); assert.notEqual(s.birds[1].name, 'Bird1'); assert.equal(s.birds[2].human, 0, 'the player goes on with the one who came in'); if (deal.bench) assert.match(s.birds[1].name, /^Sub1/); const out = s.squad.flat().filter((p) => /^Bird[12]$/.test(p.name)); assert.equal(out.length, 2); assert.ok(out.every((p) => p.fouls >= 6)); assert.ok(s.fought); L.apply(JSON.parse(JSON.stringify(T.diff()))); assert.equal(far.birds[1].name, s.birds[1].name); assert.ok(far.people[far.birds[1].who].look);
    run(s, 10, []); s.game.end(s); assert.deepEqual(s.birds.map((b) => b.name), ['Bird0', 'Bird1', 'Bird2', 'Bird3', 'Bird4', 'Bird5']);
  }
});
test('blocking beats a jab, a haymaker beats a block, a dodge beats a haymaker', () => {
  const duel = (mine, theirs) => { const s = make([2, 1]); run(s, 8, [], () => !s.tip && !s.inb); startFight(s, 2, 1); run(s, 4, [], () => s.show.st === 'fight'); const a = fighterOf(s, s.birds[2]), b = fighterOf(s, s.birds[1]); a.x = -1; b.x = 1; run(s, 1.1, (i) => { const I = []; I[s.birds[2].human] = mine(i); I[s.birds[1].human] = theirs(i); return I; }); return [100 - a.hp, 100 - b.hp]; }, jab = (i) => ({ sq: i > 2 && i < 6 }), slam = (i) => ({ tri: i > 2 && i < 6 }), block = () => ({ l2: true }), late = (i) => ({ circle: i > 22 && i < 26 });
  assert.deepEqual(duel(jab, block), [0, 0]); assert.ok(duel(slam, block)[1] > 15); assert.deepEqual(duel(slam, late), [0, 0]); assert.ok(duel(jab, () => ({}))[1] > 4);
});
test('scenes are rare: a few in a match, and a fight only now and then', () => {
  let scenes = 0, fights = 0; for (let k = 0; k < 10; k++) { const s = make([0], { bench, periods: 2, secs: 60 }, `RARE${k}`); let on = false; run(s, 400, (i) => [{ mx: Math.sin(i / 50), my: Math.cos(i / 70), sq: i % 90 < 28, r2: i % 200 < 90 }], () => { if (s.show && !on) s.show.kind === 'fight' ? fights++ : scenes++; on = !!s.show; return s.phase === 'done'; }); assert.equal(s.phase, 'done'); } console.log(`# scenes ${scenes} fights ${fights} in 10`); assert.ok(scenes >= 3 && scenes <= 45, `${scenes}`); assert.ok(fights <= 6, `${fights}`);
});
