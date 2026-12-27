// Who is good at what in the car races: the numbers belong to somebody, they decide who is in front, and they never decide everything.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ENTRIES, TEAMS } from '../src/motor/crews.js';
import * as F from '../src/motor/form.js';
import * as C from '../src/motor/champ.js';
import { carFor } from '../src/motor/cars.js';
import { trackOf } from '../src/motor/track.js';
import { PartySim } from '../src/party/PartySim.js';
import { cleanCars } from '../src/motor/garage.js';
import { makeRng } from '../src/core/rng.js';

const whole = (o, words) => { assert.deepEqual(Object.keys(o), Object.keys(words)); for (const [k, v] of Object.entries(o)) assert.ok(Number.isInteger(v) && v >= 50 && v <= 100, `${k} ${v}`); };
const field = (n, me) => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, name: `R${i}`, human: me && !i ? 0 : -1, look: {}, skill: 0.65, ...(me && !i ? { cars: me } : {}) }));
const race = (id, seed, car, n, me) => new PartySim(id, field(n, me), { seed, extra: { car: { field: n, ...car } } });
test('every car and every driver has all their numbers, and everybody is in one garage only', () => {
  assert.equal(F.GRAND_CARS.length, TEAMS.length); assert.equal(F.GRAND_MEN.length, TEAMS.length); F.GRAND_CARS.forEach((c) => whole(c, F.CAR_WORDS)); F.GRAND_MEN.forEach((m) => { assert.equal(m.length, 2); m.forEach((q) => whole(q, F.DRIVER_WORDS)); });
  const names = F.GARAGES.flatMap((g) => Object.keys(g[2])); assert.deepEqual([...names].sort(), ENTRIES.map((e) => e.name).sort()); assert.equal(new Set(names).size, names.length); for (const g of F.GARAGES) { whole(g[1], F.GARAGE_WORDS); Object.values(g[2]).forEach((q) => whole(q, F.STOCK_WORDS)); }
  TEAMS.forEach((_, t) => assert.match(F.wordsOf(t), /^Good at .+, less so at .+$/));
});
test('a stock car driver is better where they are better', () => {
  const s = (n, t) => F.stockForm(n, t).skill; assert.ok(s('Shane van Gosling', 'road') > s('Shane van Gosling', 'mid') + 0.1); assert.ok(s('Shane van Gosling', 'road') > s('Denny Hatchlin', 'road')); assert.ok(s('Kyle Larkson', 'mid') > s('Shane van Gosling', 'mid'));
  const a = F.lineUp('road', makeRng('a')); assert.equal(new Set(a).size, ENTRIES.length); let there = 0; for (let i = 0; i < 40; i++) if (F.lineUp('road', makeRng(`r${i}`)).slice(0, 12).some((q) => ENTRIES[q].name === 'Shane van Gosling')) there++; assert.ok(there > 25, `${there}`); assert.notDeepEqual(F.lineUp('mid', makeRng('a')).slice(0, 12), F.lineUp('mid', makeRng('b')).slice(0, 12));
});
test('the field keeps the speed the difficulty asks for, the best are mostly in front, and not always the same one', () => {
  const at = {}, first = new Set(); for (let g = 0; g < 40; g++) { const s = race('formula', `f${g}`, { venue: 'spielberg', laps: 3 }, 22), L = [...s.birds].sort((a, b) => b.mind.pace - a.mind.pace); first.add(L[0].name); L.forEach((b, i) => { (at[b.name] ??= []).push(i + 1); }); const mean = s.birds.reduce((n, b) => n + b.skill, 0) / 22; assert.ok(Math.abs(mean - 0.65) < 0.03, `${mean}`); }
  const m = (n) => at[n].reduce((a, b) => a + b, 0) / at[n].length; assert.ok(m('Kiki Antonelly') < 5 && m('Max Featherstappen') < 6); assert.ok(m('Checo Perch') > 15 && m('Lance Strut') > 15); assert.ok(m('Max Featherstappen') < m('Isla Hatchar') && m('Lando Nestris') < m('Oskar Pinkastri')); assert.ok(first.size >= 3, [...first].join());
});
test('anybody can win: without the numbers all cars are alike', () => {
  const s = race('formula', 'even', { venue: 'spielberg', laps: 3, form: 'even' }, 12), t = race('formula', 'even', { venue: 'spielberg', laps: 3 }, 12); assert.equal(new Set(s.birds.map((b) => b.mind.spec.power)).size, 1); assert.ok(new Set(t.birds.map((b) => b.mind.spec.power)).size > 3); assert.ok(s.birds.every((b) => b.mind.form === null));
  const u = race('formula', 'same', { venue: 'spielberg', laps: 1, same: true }, 4); assert.equal(new Set(u.birds.map((b) => b.mind.spec.power)).size, 1, 'a round of a party is the same for all');
});
test('a player feels the constructor, but only a little', () => {
  const car = (team) => race('formula', 'me', { venue: 'monza', laps: 3 }, 12, cleanCars({ grand: { team } })).birds[0].mind.spec, best = car(1), last = car(10); assert.ok(best.power > last.power && best.mu > last.mu && best.cla > last.cla); for (const k of ['power', 'mu', 'cla', 'cda']) assert.ok(Math.abs(best[k] / last[k] - 1) < 0.08, k);
  const plain = carFor('stock', trackOf('stock', 'bristol')); assert.equal(race('flockcar', 'me', { venue: 'bristol', laps: 5 }, 12, cleanCars(null)).birds[0].mind.spec.power, plain.power);
});
test('the first year of a championship goes much like the real one, later years drift away from it', () => {
  const won = {}, last = []; let moved = 0; for (let g = 0; g < 24; g++) { const S = C.newChamp({ seed: `Y${g}`, games: 24, grid: 11, far: 'laps5', sky: 'any', start: 'middle', level: 1, teams: [10] }, ['Ann']); const was = { ...S.car }; while (!C.over(S)) C.workOut(S); const B = C.builders(S); won[B[0].team] = (won[B[0].team] ?? 0) + 1; last.push(B.findIndex((b) => b.team === 4)); C.newYear(S); if (Object.keys(was).some((t) => Math.abs(S.car[t] - was[t]) > 0.03)) moved++; assert.ok(C.revive(JSON.parse(JSON.stringify(S)))); }
  assert.ok((won[1] ?? 0) >= 12, JSON.stringify(won)); assert.ok(last.reduce((a, b) => a + b, 0) / 24 > 6); assert.equal(moved, 24);
});
