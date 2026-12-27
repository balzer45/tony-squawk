import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { LONG, PARTS, partAt, stageOf, starOf } from '../src/motor/cheer.js';
import { surface } from '../src/motor/track.js';
import { wallsAt } from '../src/motor/road.js';

const race = (id, venue, { human = 0, films = true } = {}) => { const s = new PartySim(id, Array.from({ length: 6 }, (_, i) => ({ key: `R${i}`, name: `Racer ${i}`, human: i === 0 ? human : -1, mods: {}, look: {}, skill: 0.5 })), { seed: 'cheer', extra: { films, car: { venue, laps: 3, field: 6, drama: false } } }); while (s.phase === 'countdown') s.step([]); return s; };
/** The race as it stands when the last one is home. */
const home = (s) => { s.flag = 'green'; s.checkered = true; s.flagAt = s.clock; s.birds.forEach((b, i) => { b.fin = i + 1; b.at = 30; }); s.tail = 99; };

test('after the flag the winners celebrate, then the results come, and the party does not change the result', () => {
  for (const [id, venue, n] of [['formula', 'spielberg', 3], ['flockcar', 'bristol', 1]]) {
    const s = race(id, venue); home(s); s.step([]); assert.equal(s.flag, 'cheer', id); assert.equal(s.cast.length, n); assert.equal(s.cast[0], s.order[0]); assert.ok(s.birds[s.order[0]].points > 0, 'points are given before the party'); const was = JSON.stringify([s.order, s.birds.map((b) => [b.fin, b.place, b.score])]); let k = 0; while (s.flag === 'cheer' && k++ < 60 * 40) { s.step([]); for (const c of s.cast) for (const q of ['x', 'y', 'z', 'psi']) assert.ok(Number.isFinite(s.birds[c][q])); } assert.equal(s.flag, 'over'); assert.ok(Math.abs(k / 60 - LONG(s.track.kind)) < 0.2, `${k / 60}`); s.step([]); assert.equal(s.phase, 'done'); assert.equal(JSON.stringify([s.order, s.birds.map((b) => [b.fin, b.place, b.score])]), was);
  }
});
test('films switched off, or nobody watching: straight to the results', () => { for (const o of [{ films: false }, { human: -1 }]) { const s = race('formula', 'spielberg', o); home(s); s.step([]); assert.equal(s.flag, 'over'); assert.equal(s.cast, undefined); } });
test('a button skips it, but not one still held from the race', () => { const s = race('flockcar', 'bristol'); home(s); s.step([]); const press = () => s.step([{ human: 0, jump: true }]); s.birds[0].mind.inp.jump = false; for (let i = 0; i < 30; i++) press(); assert.equal(s.flag, 'cheer'); for (let i = 0; i < 90 && s.flag === 'cheer'; i++) press(); assert.equal(s.flag, 'over'); });
test('the stage stands above the road and between the walls on every track, and the cars stay on the road beside it', () => {
  for (const [id, venues] of [['formula', ['spielberg', 'monaco']], ['flockcar', ['bristol']]]) for (const venue of venues) { const s = race(id, venue), T = s.track, S = stageOf(T), [lo, hi] = wallsAt(T, S.at); for (const a of [-3, 0, 3]) for (const d of [-S.w, 0, S.w]) assert.ok(S.y > surface(T, S.at + a, d) + 0.5, venue); assert.ok(S.w <= -lo && S.w <= hi, venue); home(s); s.step([]); assert.equal(s.flag, 'cheer'); while (s.flag === 'cheer') { for (const c of s.cast) { const b = s.birds[c]; assert.ok(b.d > lo + 0.8 && b.d < hi - 0.8, `${venue} ${b.d}`); } s.step([]); } }
});
test('the steps fill from third to first, and the winner has the last word', () => { const s = race('formula', 'spielberg'); home(s); s.step([]); const seen = []; for (let t = 6.55; t < 14.4; t += 0.1) { s.cheer = t; const q = starOf(s); if (seen.at(-1) !== q) seen.push(q); } assert.deepEqual(seen, [2, 1, 0]); for (const kind of ['grand', 'stock']) { PARTS[kind].slice(1).forEach((p, i) => assert.equal(p[1], PARTS[kind][i][2])); assert.equal(partAt(kind, 999).k, PARTS[kind].at(-1)[0]); } });
