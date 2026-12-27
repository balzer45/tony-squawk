// Constructors in Formula Flamingo: two cars each, their own table, and a championship over a year.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TEAMS, gridOf, makers } from '../src/motor/crews.js';
import * as C from '../src/motor/champ.js';
import { PartySim } from '../src/party/PartySim.js';
import { cleanCars } from '../src/motor/garage.js';

const order = TEAMS.map((_, i) => i), O = { seed: 'TEST', games: 5, grid: 11, far: 'laps5', sky: 'any', start: 'middle', level: 1 };
test('every constructor has two cars, and players get the team they chose', () => {
  for (const n of [6, 10, 16, 22]) for (const picks of [{ 0: null }, { 0: 4 }, { 0: 4, 1: 4 }, { 0: 4, 1: 4, 2: 4, 3: null }]) {
    const L = gridOf(picks, n, order); assert.equal(L.length, n); assert.equal(new Set(L.map(String)).size, n, 'no seat twice');
    const count = {}; for (const [t] of L) count[t] = (count[t] ?? 0) + 1; assert.ok(Object.values(count).every((c) => c === 2), `${n} ${JSON.stringify(picks)} ${JSON.stringify(count)}`);
    if (picks[0] === 4) assert.equal(L[0][0], 4); if (picks[1] === 4) assert.equal(L[1][0], 4);
  }
});
test('a race seats the pairs, paints the cars and has a table for the constructors', () => {
  const cars = cleanCars({ grand: { team: 2 } }), E = Array.from({ length: 10 }, (_, i) => ({ key: `K${i}`, name: `Bird ${i}`, human: i ? -1 : 0, look: {}, ...(i ? {} : { cars }) }));
  const s = new PartySim('formula', E, { seed: 'pairs' }); assert.equal(s.birds[0].car.team, 2); assert.equal(s.birds[0].car.by, TEAMS[2][0]); assert.equal(s.birds[0].car.a, TEAMS[2][1]); assert.equal(s.birds[0].name, 'Bird 0');
  assert.equal(s.birds.filter((b) => b.car.team === 2).length, 2); const M = makers(s.birds.map((b, i) => ({ ...b, place: i + 1, points: 10 - i }))); assert.equal(M.length, 5); assert.equal(M.reduce((n, m) => n + m.points, 0), 55);
});
test('garage: the constructor is kept, nonsense is not', () => { assert.equal(cleanCars({ grand: { team: 10, paint: 'own' } }).grand.team, 10); assert.equal(cleanCars({ grand: { team: 11 } }).grand.team, null); assert.equal(cleanCars(null).grand.paint, 'team'); });
test('a year: points add up for drivers and constructors, and it survives a file', () => {
  let S = C.newChamp({ ...O, teams: [3, 3, null] }, ['Ann', 'Bo', 'Cy']); assert.equal(new Set(S.seats).size, 3); assert.ok(S.seats[0].startsWith('3/') && S.seats[1].startsWith('3/'));
  while (!C.over(S)) { assert.ok(C.workOut(S)); S = C.revive(JSON.parse(JSON.stringify(S))); assert.ok(S); const D = C.drivers(S), B = C.builders(S), sum = (L) => L.reduce((n, x) => n + x.pts, 0); assert.equal(sum(D), sum(B)); assert.equal(D.length, 22); assert.equal(B.length, 11); }
  assert.equal(C.workOut(S), null); assert.equal(S.past.length, 1); C.newYear(S, { 0: 7 }); assert.ok(S.seats[0].startsWith('7/')); assert.equal(C.nameOf(S, S.seats[0]), 'Ann'); assert.equal(S.year, 2); assert.equal(C.drivers(S)[0].pts, 0); assert.ok(C.revive(JSON.parse(JSON.stringify(S))));
});
test('files that make no sense are refused', () => { const S = C.newChamp(O, ['Ann']); for (const bad of [null, {}, { ...S, rounds: ['nowhere'] }, { ...S, at: 99 }, { ...S, seats: ['99/0'] }, { ...S, drivers: {} }]) assert.equal(C.revive(bad), null); });
test('a championship race puts every driver in the seat the table knows', () => {
  const S = C.newChamp({ ...O, grid: 6, teams: [1] }, ['Ann']), L = C.lineOf(S, [0]), E = L.map((id, i) => ({ key: id, name: C.nameOf(S, id), human: i ? -1 : 0, look: {}, skill: C.skillOf(S, id, 0.6) }));
  const s = new PartySim('formula', E, { seed: 'round' , game: undefined, extra: {} }); assert.equal(s.birds.length, 12); assert.equal(C.crewed(S, L)[0][2], 'Ann');
});
test('the screens: a new championship, a race on the road, and the result in the tables', async () => {
  const { createChamp } = await import('../src/motor/champMenu.js'), { setupOf } = await import('../src/party/setups.js'); let page, acts, sent; const disk = new Map();
  const ctx = { show: (f) => { const [h, a] = f(); page = h; acts = a; }, pickOne(o) { sent = o; }, btn: (n, a, v) => `<button data-a="${a}" data-v="${v ?? ''}">${n}</button>`, item: (n, w, r) => `<b>${n}</b> ${w} ${r}`, esc: (t) => `${t}`, humans: () => [{ name: 'Ann', key: 'A', cars: cleanCars({ grand: { team: 5 } }) }], levels: [[0, 'Chill', ''], [1, 'Groovy', ''], [2, 'Wild', '']], level: () => 1, toast(t) { assert.fail(t); }, leave() {}, scene() {}, files: { dir: 'x', list: async () => [...disk.values()], load: async (id) => JSON.parse(disk.get(id).value), write: (id, kind, title, sub, v) => { disk.set(id, { id, kind, title, sub, updated: 1, value: JSON.stringify(v) }); return true; } }, kick(j) { sent = j; } };
  const X = createChamp(ctx); await X.open(); assert.match(page, /Championship/); assert.ok(page.includes(TEAMS[5][0])); acts.go(); assert.match(page, /Year 1, race 1 of 10/); assert.equal(X.league.seats[0][0], '5');
  acts.play(); const hs = [{ key: 'A', name: 'Ann', human: 0, look: {}, cars: cleanCars({ grand: { team: 5 } }) }], F = sent.field(hs, 0.6), extra = sent.extra(F, setupOf({}, 'formula')), sim = new PartySim('formula', F.birds, { seed: 'x', extra });
  assert.equal(sim.birds.length, 16); assert.equal(sim.birds[0].car.team, 5); assert.equal(sim.track.V.name, C.venue(X.league).name); sim.birds.forEach((b, i) => assert.equal(b.name, F.birds[i].name));
  const teams = {}; for (const b of sim.birds) teams[b.car.team] = (teams[b.car.team] ?? 0) + 1; assert.ok(Object.values(teams).every((n) => n === 2)); sim.order = sim.birds.map((b) => b.id); const R = X.result(sim); assert.match(R.title, /Victory/); assert.match(R.lines[0], /1st, 25 points/);
  X.office(); assert.match(page, /race 2 of 10/); for (const k of ['drivers', 'builders', 'calendar', 'settings']) { X.office(); acts[k](); assert.ok(!/undefined|NaN/.test(page), k); } while (!C.over(X.league)) { X.office(); acts.one(); assert.ok(!/undefined|NaN/.test(page)); } assert.match(page, /Next year/); acts.year(); assert.match(page, /Year 2, race 1/); acts.past(); assert.ok(!/undefined|NaN/.test(page)); await X.open(); assert.match(page, /Championships/); await acts.load([...disk.keys()][0]); assert.match(page, /Year 2/);
});
test('the tables after a race have no holes in them, finished or not', () => {
  const E = Array.from({ length: 6 }, (_, i) => ({ key: `K${i}`, name: `Bird ${i}`, human: -1, look: {} })), text = (s) => JSON.stringify(s.game.sheet(s));
  const s = new PartySim('formula', E, { seed: 'sheet', extra: { car: { venue: 'spielberg', laps: 1, field: 6 } } }); for (let i = 0; i < 600; i++) s.step([]); assert.ok(!/NaN|null|undefined/.test(text(s)), text(s)); for (let i = 0; i < 60 * 240 && s.phase !== 'done'; i++) s.step([]); assert.equal(s.phase, 'done');
  const T = s.game.sheet(s); assert.ok(!/NaN|null|undefined/.test(text(s)), text(s)); assert.equal(T.length, 2); assert.equal(T[1].rows.length, 3); assert.equal(T[0].rows.reduce((n, r) => n + r.cells[3], 0), T[1].rows.reduce((n, r) => n + r.cells[3], 0));
});
