// How hard a car race is: the pace number of the rivals, rivals that adapt, the five drivers and their help, and the balanced way of driving.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import { SETUPS, setupOf, setupPick } from '../src/party/setups.js';
import { ADAPT, ASSISTS, DRIVERS, FASTEST, awake, cleanAssists, driverOf, numberFor, skillFor, tideFor } from '../src/motor/level.js';
import { cleanCars } from '../src/motor/garage.js';
import { planOf, steerTo } from '../src/motor/driver.js';

const cpu = (id, car, n = 3, skill = 0.1, secs = 420) => { const s = new PartySim(id, Array.from({ length: n }, (_, i) => ({ key: `k${i}`, name: `B${i}`, human: -1, skill })), { seed: 'lap', game: GAMES[id].variant({ car }), extra: { car } }); s.film = 0.1; for (let k = 0; k < 60 * secs && s.phase !== 'done'; k++) { s.step([]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; } return Math.min(...s.birds.map((b) => b.best || 1e9)); };
test('the scale: every ten points are quicker, and the party difficulty lands where the menu says', () => {
  for (let n = 5; n <= FASTEST; n += 5) assert.ok(skillFor(n) > skillFor(n - 5)); assert.deepEqual([0.1, 0.5, 0.85].map(numberFor), [40, 65, 95]); assert.ok(awake(0.1) > 0.3 && awake(0.85) === 0.85);
  const L = [0, 40, 75, 110].map((fast) => cpu('formula', { venue: 'spielberg', laps: 2, field: 3, damage: 0, rules: false, drama: false, fast })); for (let i = 1; i < 4; i++) assert.ok(L[i] < L[i - 1] * 0.97, L.join()); assert.ok(L[0] / L[3] > 1.25 && L[0] / L[3] < 1.45, L.join());
  const S = [0, 65, 110].map((fast) => cpu('flockcar', { venue: 'bristol', laps: 5, field: 3, damage: 0, rules: false, drama: false, fast })); assert.ok(S[0] > S[1] && S[1] > S[2], S.join());
});
test('rivals that adapt wait when far ahead, hurry when far behind, and leave a close fight alone', () => {
  assert.equal(tideFor(1, 1), 0); assert.ok(tideFor(6, 1) < 0 && tideFor(-6, 1) > 0); assert.ok(tideFor(99, 1) >= -0.1 && tideFor(-99, 1) <= 0.035); assert.equal(tideFor(20, 0), 0);
  const lead = (adapt) => { const car = { venue: 'spielberg', laps: 3, field: 3, damage: 0, rules: false, drama: false, fast: 100, grid: 'back', adapt }, s = new PartySim('formula', [{ key: 'me', name: 'Me', human: 0, look: {}, mods: {} }, ...[1, 2].map((i) => ({ key: `k${i}`, name: `B${i}`, human: -1, skill: 0.5 }))], { seed: 'a', game: GAMES.formula.variant({ car }), extra: { car } }); s.film = 0.1; for (let k = 0; k < 60 * 100; k++) { const b = s.birds[0]; s.step([s.flag === 'plan' ? { jump: k % 20 < 2 } : { analog: true, throttle: b.speed > 25 ? 0 : 0.6 }]); for (const q of s.birds) q.events.length = 0; s.marks.length = 0; } return Math.max(...s.birds.filter((b) => b.human < 0).map((b) => b.run)); };
  assert.ok(lead('full') < lead('off') - 60);
});
test('five drivers, and saves from before', () => {
  for (const [id, d] of Object.entries(DRIVERS)) { assert.deepEqual(cleanAssists(d[2]), d[2], id); assert.equal(driverOf(cleanAssists(d[2])), id); } assert.equal(driverOf(cleanAssists(null)), 'flyer'); assert.equal(driverOf(cleanAssists({ tc: 'half' })), null);
  const old = cleanAssists({ steer: true, brakes: false, tc: false, gears: true, pits: false, line: true }); assert.deepEqual(old, { steer: 'on', stops: 'off', brakes: false, tc: 'off', gears: true, pits: false, line: 'full' }); assert.equal(cleanAssists({ steer: 'constructor', tc: 7 }).steer, 'on'); assert.equal(cleanCars({ stock: { assists: { steer: false } } }).stock.assists.steer, 'off'); assert.ok(Object.keys(ASSISTS).length >= 6 && Object.keys(ADAPT).length === 3);
});
test('everybody starts with balanced driving once, even with an older choice kept', () => {
  for (const id of ['flockcar', 'formula']) { const P = { [id]: { ...SETUPS[id].start, feel: 'arcade', laps: 3 } }; delete P[id].v; assert.equal(setupOf(P, id).feel, 'sport'); setupPick(P, id, 'feel', 1).set('arcade'); assert.equal(setupOf(P, id).feel, 'arcade', 'and may change it for good'); assert.equal(SETUPS[id].extra({ ...setupOf(P, id), fast: 'party' }).car.fast, null); assert.equal(GAMES[id].variant({ car: { fast: 999, adapt: 'constructor' } }).o.fast, FASTEST); assert.equal(GAMES[id].variant({ car: { adapt: 'constructor' } }).o.adapt, 'off'); }
});
/** Somebody with heavy feet: the gas is all or nothing, so are the brakes, and the wheel is turned too far. */
const heavy = (id, venue, feel, help, more = {}, pace = 0.92) => { const kind = id === 'formula' ? 'grand' : 'stock', s = new PartySim(id, [{ key: 'a', name: 'A', human: 0, mods: {}, look: {}, cars: { [kind]: { assists: { ...DRIVERS[help][2], gears: true } } } }], { seed: 'h', extra: { car: { venue, laps: 3, field: 1, damage: 0, rules: false, feel, drama: false, ...more } } }); s.film = 0.1; const b = s.birds[0], M = b.mind, X = {}; let spins = 0, was = false; for (let k = 0; k < 60 * 150 && s.phase !== 'done' && !b.fin; k++) { let i = { jump: k % 20 < 2 }; if (help === 'hatchling' && s.flag !== 'plan') i = { analog: true, throttle: 1 }; else if (s.flag === 'green') { steerTo(M.spec, s.track, M.c, b, M.p, { k: pace }, planOf(M.spec, s.track, { tire: b.tire, wet: 0, fuel: 0.35, grip: 1 }), X); i = { analog: true, throttle: X.thr > 0.3 ? 1 : 0, brake: X.brk > 0.05 ? 1 : 0, steer: -Math.sign(X.steer) * Math.min(1, Math.abs(X.steer) * 2.2) }; } else if (s.flag !== 'plan') i = { analog: true, throttle: 1 }; if (s.flag === 'green' && b.gear === 0) i.jump = true; s.step([i]); b.events.length = 0; s.marks.length = 0; const now = Math.hypot(M.c.vx, M.c.vy) > 5 && Math.abs(Math.atan2(M.c.vy, M.c.vx)) > 0.9; if (now && !was) spins++; was = now; } return { spins, best: b.best, laps: b.lap }; };
test('a restrained Formula lap is possible without steering or traction help', () => {
  for (const feel of ['real', 'sport']) { const lap = heavy('formula', 'spielberg', feel, 'legend', { form: 'even' }, 0.8); assert.ok(lap.best > 0); assert.equal(lap.spins, 0); }
});
// Stress both car classes at the same share of their planned speed, after shifting out of neutral.
test('balanced driving: heavy feet spin the realistic car and not this one', () => {
  for (const [id, venue] of [['formula', 'spielberg'], ['flockcar', 'sonoma']]) { const real = heavy(id, venue, 'real', 'legend', { form: 'even' }), sport = heavy(id, venue, 'sport', 'legend', { form: 'even' }); assert.ok(real.spins >= 3, `${venue} ${real.spins}`); assert.equal(sport.spins, 0, venue); assert.ok(sport.best > 0); }
  /* And with cars that differ as they do this year: how often the realistic one goes round is a matter of luck then, but it does, and the balanced one never. */
  for (const [id, venue] of [['formula', 'spielberg'], ['flockcar', 'sonoma']]) { assert.ok(heavy(id, venue, 'real', 'legend').spins > 0, venue); assert.equal(heavy(id, venue, 'sport', 'legend').spins, 0, venue); }
});
test('a hatchling only holds the gas, gets round, and does not beat the best', () => {
  for (const [id, venue, best] of [['formula', 'spielberg', 72], ['flockcar', 'bristol', 16.3]]) { const r = heavy(id, venue, 'sport', 'hatchling'); assert.equal(r.spins, 0); assert.ok(r.best > best && r.best < best * 1.25, `${venue} ${r.best}`); }
});
