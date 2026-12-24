import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import { EV, EVENTS, HURDLES, brain, pointsOf } from '../src/party/decaEvents.js';
import { listFor, sampler } from '../src/party/decathlon.js';
import { modsFor } from '../src/game/Campaign.js';
import { statKeys } from '../src/game/Save.js';
import { makeRng } from '../src/core/rng.js';

const field = (n, human = 0, o = {}) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < human ? i : -1, mods: {}, skill: 0.6, ...o }));
const make = (list, n = 6, human = 0, o = {}, seed = 'DECA') => new PartySim('decathlon', field(n, human, o), { seed, extra: { list } });
const tidy = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
const play = (s, pads = () => []) => { let c = 0; while (s.phase !== 'done') { s.step(pads(s)); tidy(s); assert.ok(++c < 60000, `${s.ev} ends`); } return s; };
/** The rivals' plan through a person's two buttons. */
const thumbs = (s) => s.locals().map((b) => { const o = s.phase === 'play' && s.stage === 'play' ? brain(s, b, STEP) : { runs: s.phase === 'play' && Math.floor(s.stageT * 4) % 2 === 1 }; return { jump: !!(o.run || o.runs), sq: !!(o.act || o.acts), mx: o.mx ?? 0, my: 0 }; });

test('all ten events, in the real order, with the real points tables', () => {
  assert.deepEqual(EVENTS.map((e) => e.short.length > 0 && e.id), ['dash', 'long', 'shot', 'high', 'quarter', 'hurdles', 'discus', 'vault', 'spear', 'mile']); assert.equal(HURDLES.length, 10);
  for (const [id, mark, points] of [['dash', 10.395, 1000], ['long', 7.76, 1000], ['shot', 18.4, 1000], ['high', 2.2, 1000], ['quarter', 46.17, 1000], ['hurdles', 13.8, 1000], ['discus', 56.17, 1000], ['vault', 5.28, 1000], ['spear', 77.19, 1000], ['mile', 233.79, 1000]]) assert.ok(Math.abs(pointsOf(EV[id], mark) - points) < 10, `${id}: ${pointsOf(EV[id], mark)}`);
  assert.equal(pointsOf(EV.long, 0), 0); assert.equal(pointsOf(EV.dash, null), 0);
});
test('a whole decathlon among rivals ends, with a mark for everybody and the most points first', () => {
  const s = play(make()); assert.equal(s.list.length, 10); for (const b of s.birds) { assert.equal(b.pts.length, 10); assert.equal(b.feats.length, 10); assert.equal(b.score, b.pts.reduce((a, v) => a + v, 0)); assert.ok(b.score > 6000 && b.score < 10500, b.score); } for (let i = 1; i < 6; i++) assert.ok(s.ranked[i - 1].score >= s.ranked[i].score);
});
test('two buttons are enough for a person in every event', () => {
  for (const E of EVENTS) { const s = play(make([E.id], 2, 1, { skill: 0.9 }), thumbs), b = s.birds[0]; assert.ok(b.score > 450, `${E.id}: ${b.score}`); }
});
test('doing nothing never hangs the party, and a try far from the line is no foul', () => {
  play(make(undefined, 2, 1), () => [{ mx: 0, my: 0 }]); const s = make(['vault'], 2, 1); while (s.phase !== 'play' || s.stage !== 'play') { s.step([{ jump: Math.floor(s.time * 4) % 2 === 1, mx: 0, my: 0 }]); tidy(s); } const b = s.birds[0]; let k = 0; while (b.mode !== 'run') { s.step([{ jump: k++ % 8 < 4 }]); tidy(s); } s.step([{ sq: true }]); assert.equal(b.mode, 'run'); assert.equal(b.tries.length, 0);
});
const start = (list, n, o) => { const s = make(list, n, 1, o); while (s.phase !== 'play' || s.stage !== 'play') { s.step([{ jump: Math.floor(s.time * 4) % 2 === 1 }]); tidy(s); } return s; }, press = (s, p, secs, f) => { for (let i = 0; i < secs * 60; i++) { s.step([p(i)]); f?.(s); tidy(s); } };
test('the faster the button is hammered, the faster the bird', () => {
  const run = (rate) => { const s = start(['dash'], 2), b = s.birds[0]; let k = 0; while (b.mode === 'marks') { s.step([{ jump: s.stageT > s.gun + 0.15 && k++ % 2 === 0 }]); tidy(s); } let t = 0; while (b.mode === 'run') { t += rate / 60; s.step([{ jump: t % 1 < 0.5 }]); tidy(s); } return b.res; }; const [a, b, c, d] = [4, 6, 8, 11].map(run); assert.ok(a > b + 0.5 && b > c + 0.4 && c > d + 0.1, `${[a, b, c, d]}`); assert.ok(d > 9.5 && c < 11.2 && a < 15);
});
test('false starts: the first warns the whole field, the next one is out, and a tenth of a second counts', () => {
  const s = start(['dash'], 3), b = s.birds[0]; press(s, () => ({}), 1.8); assert.ok(s.stageT < s.gun); s.step([{ jump: true }]); assert.ok(s.warned && s.recall > 0); assert.equal(b.dq, false); press(s, () => ({}), 2.4); assert.ok(s.birds.every((q) => q.mode === 'marks' && q.s === q.s0)); while (s.stageT < s.gun + 0.05) { s.step([{}]); tidy(s); } s.step([{ jump: true }]); assert.ok(b.dq && b.mode === 'home'); play(s, () => [{}]); assert.equal(b.score, 0); assert.ok(s.birds[1].res > 0);
});
test('the bar is the same for everybody, only goes up, and three misses in a row end it', () => {
  for (const id of ['high', 'vault']) { const s = make([id], 5); let was = 0, rows = new Map(); while (s.phase !== 'done') { s.step([]); tidy(s); if (s.stage !== 'play') continue; assert.ok(s.bar >= was - 1e-9); if (was && s.bar > was) assert.ok(Math.abs(s.bar - was - EV[id].step) < 1e-9); was = s.bar; for (const b of s.birds) if (b.mode === 'rest') rows.set(b.id, [...b.tries]); }
    for (const b of s.birds) { const T = rows.get(b.id); assert.deepEqual(T.slice(-3), [-1, -1, -1]); assert.ok(!T.slice(0, -3).join().includes('-1,-1,-1')); assert.equal(b.feats[0], Math.max(0, ...T)); } }
});
test('running through a hurdle is a disqualification, not turning up ends the competition, and every event can be played alone', () => {
  const s = start(['hurdles', 'long'], 2), b = s.birds[0]; while (b.mode === 'marks') { s.step([{ jump: s.stageT > s.gun + 0.2 }]); tidy(s); } let k = 0; while (b.mode === 'run') { s.step([{ jump: k++ % 8 < 4 }]); tidy(s); } assert.ok(b.dq); play(s, () => [{}]); assert.ok(b.retired, 'it never started the long jump'); assert.equal(b.rank, 2); for (const E of EVENTS) assert.deepEqual(listFor(E.id), [E.id]);
});
test('garage work and skill both pay', () => {
  const full = modsFor(Object.fromEntries(statKeys.map((k) => [k, 10]))), list = ['dash', 'long', 'shot', 'high', 'hurdles', 'discus', 'vault', 'spear'], total = (o) => play(make(list, 4, 0, o)).birds.reduce((a, b) => a + b.score, 0); const low = total({ skill: 0.3 }), top = total({ skill: 0.95 }); assert.ok(top > low * 1.05); assert.ok(total({ skill: 0.95, mods: full }) > top * 1.1);
});
test('among party games it is a race, a jump and a throw; what a guest needs goes over the wire', async () => {
  for (let i = 0; i < 20; i++) { const L = sampler(makeRng(`s${i}`)); assert.deepEqual(['run', 'field'].map((k) => L.filter((id) => EV[id].kind === k).length), [1, 2]); }
  const { armsFor } = await import('../src/party/cup.js'); assert.equal(new PartySim('decathlon', field(2), { seed: 'x', extra: armsFor('decathlon', 'P1') }).list.length, 3); assert.ok(GAMES.decathlon.ghosts);
  const wire = await import('node:fs').then((f) => f.readFileSync(new URL('../src/net/graph.js', import.meta.url), 'utf8')); for (const k of ['feats', 'pts', 'meter', 'mode', 'modeT', 'tries', 'bar', 'best']) assert.ok(!new RegExp(`['"\\s]${k}['"\\s,]`).test(wire.match(/SKIP[^;]*;/)[0]), k);
});
