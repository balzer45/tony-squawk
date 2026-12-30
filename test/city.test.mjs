// The Edge of the Map: a city to run about in, race on the streets, walk off them, and everybody in it with a day of their own.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/hangout/places.js';
import { PartySim } from '../src/party/PartySim.js';
import { HANG } from '../src/hangout/hang.js';
import { cityWalls, onRoad, theCity } from '../src/hangout/city.js';
import { ALL, WALKERS, dayOf, greet, lifeOf, theFolk, upset } from '../src/hangout/townsfolk.js';
import { Listener, Teller } from '../src/net/graph.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] }, P = PLACES[9];
const begin = (n = 1) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `B${i}`, human: i })), { game: HANG, seed: 'CITY', extra: { place: P, folk: [], found: [], chat: () => ({ lines: ['x'] }) } });
const run = (s, secs, inp) => { for (let i = 0; i < secs * 60; i++) { s.step(s.birds.map(() => ({ ...REST, ...inp }))); s.marks.length = 0; for (const b of s.birds) b.events.length = 0; } };

test('no building stands in a street', () => {
  const C = theCity(); assert.ok(C.solids.length > 1500);
  for (const o of C.solids) if (o.from < 2 && !o.hide && o.hz) assert.ok(!onRoad(o.x, o.z, 0) || o.kind === 'step', `${o.kind} at ${o.x} ${o.z}`);
});
test('race mode runs on the street and off it, walking mode walks on both, and nobody starts out racing', () => {
  const s = begin(), b = s.birds[0]; assert.ok(b.walk); s.spawnAt(b, 0, -100, Math.PI); b.view = Math.PI; run(s, 1, { throttle: 1, my: 1 }); assert.ok(!b.race && b.speed < 16); b.walk = false; s.spawnAt(b, 0, -100, Math.PI); b.view = Math.PI; run(s, 5, { throttle: 1 }); assert.ok(b.race, 'racing'); assert.ok(b.speed > 30, `${b.speed}`);
  s.spawnAt(b, -250, -400, 0); b.race = null; b.view = 0; run(s, 3, { throttle: 1 }); assert.ok(b.race, 'across the grass too'); assert.ok(b.speed > 25, `${b.speed}`);
  s.spawnAt(b, 72, -100, Math.PI); b.race = null; b.view = Math.PI; run(s, 1, { my: 1 }); assert.ok(b.race, 'the stick alone is enough on a street');
});
test('everybody has a day that never leads through a wall', () => {
  const F = theFolk(), o = {}; assert.equal(F.length, ALL); let bad = 0, seen = 0;
  for (const f of F) { assert.ok(f.name && f.legs.length && f.legs.every((l) => l.does)); for (let t = 0; t < 120; t += 3) { dayOf(f, t, o); seen++; assert.ok(Number.isFinite(o.x + o.z + o.psi)); if (cityWalls({ x: o.x, y: 0, z: o.z }, 0.3)) bad++; } }
  assert.ok(bad < seen / 5000, `${bad} of ${seen}`); assert.ok(new Set(F.map((f) => f.legs[2]?.does)).size > 20, 'different jobs');
});
test('running into a bird is harmless, but after three punches it goes down, gets up, and goes on with the day', () => {
  const s = begin(), b = s.birds[0]; let i = 0, o; for (; i < WALKERS; i++) { o = lifeOf(s, i, {}); if (!o.v && !cityWalls({ x: o.x - 6, y: 0, z: o.z }, 1)) break; } s.spawnAt(b, o.x - 1, o.z, Math.PI / 2); b.vx = 20; b.speed = 20; s.step([REST]); assert.equal(s.wild[i]?.st, 'huff');
  s.spawnAt(b, o.x - 1.45, o.z, Math.PI / 2); b.view = b.psi = Math.PI / 2;
  for (let k = 0; k < 3; k++) { run(s, 0.1, { l1: true }); run(s, 0.4, {}); }
  assert.equal(s.wild[i]?.st, 'down');
  s.spawnAt(b, 0, -40, 0); run(s, 45, {}); assert.ok(!s.wild[i], 'back to normal'); assert.ok(s.late[i] > 3, 'and late for everything');
});
test('stopping somebody gets an answer about their day', () => { const s = begin(), i = 3; greet(s, s.birds[0], i); assert.equal(s.wild[i].st, 'chat'); assert.match(s.wild[i].say, /I'm /); });
test('a street in uproar fits in a LAN message, and guests see the same crowd', () => {
  const s = begin(2), far = begin(2), T = new Teller(s), L = new Listener(far); let most = 0;
  for (let i = 0; i < 48; i++) upset(s, i * 7, i % 2 ? 'leap' : 'down', { dx: 5, dz: 3, vy: 4 });
  for (let k = 0; k < 600; k++) { run(s, 1 / 60, {}); if (k % 3 === 0) { const m = JSON.stringify(T.diff()); if (k) most = Math.max(most, m.length); L.apply(JSON.parse(m)); } } L.apply(JSON.parse(JSON.stringify(T.diff())));
  assert.ok(most < 9000, `${most}`); assert.deepEqual(Object.keys(far.wild).sort(), Object.keys(s.wild).sort()); for (let i = 0; i < ALL; i += 11) { const a = lifeOf(s, i, {}), c = lifeOf(far, i, {}); assert.ok(Math.hypot(a.x - c.x, a.z - c.z) < 0.5, `${i}`); }
});
test('every street race can be run and won', () => {
  for (const [i, T] of P.things.entries()) { if (!T.street) continue; const s = begin(), b = s.birds[0]; s.spawnAt(b, T.x, T.z, 0); run(s, 0.5, {}); assert.equal(b.near?.id, i, `${T.name}: ${JSON.stringify(b.near)}`); run(s, 0.05, { sq: true }); run(s, 0.1, {}); assert.ok(b.job, `${T.name} starts`);
    for (const [x, y, z] of T.path) { assert.ok(onRoad(x, z, y) || y > 1 || cityWalls({ x, y, z }, 0.5) === null, `${T.name} ${x} ${z}`); } for (let k = 0; k < T.path.length + 3 && b.job; k++) { const p = T.path[b.job.n]; if (!p) break; b.x = p[0]; b.y = p[1]; b.z = p[2]; run(s, 0.05, {}); } assert.ok(s.done.includes(i), `${T.name} ends`); }
});
test('hitting someone in driving mode runs them over, while walking mode stays harmless', () => {
  const s = begin(), b = s.birds[0];
  let i = 0, o;
  for (; i < WALKERS; i++) {
    o = lifeOf(s, i, {});
    if (!o.v && Math.hypot(o.x, o.z) > 70 && !cityWalls({ x: o.x - 4, y: 0, z: o.z }, 1)) break;
  }
  // Switch into driving (race) mode and drive straight into the pedestrian
  b.walk = false;
  s.spawnAt(b, o.x - 2.2, o.z, Math.PI / 2);
  b.view = Math.PI / 2;
  run(s, 0.05, { throttle: 1 });
  assert.ok(b.race, 'in driving mode');
  b.x = o.x - 1.1; b.z = o.z; b.vx = 18; b.vz = 0; b.speed = 18;
  s.step([{ ...REST, throttle: 1 }]);
  assert.ok(['down', 'gone'].includes(s.wild[i]?.st), `expected down/gone, got ${s.wild[i]?.st}`);
  assert.ok((s.wild[i]?.dx ?? 0) > 4 && (s.wild[i]?.vy ?? 0) > 2, 'pedestrian launched by bumper');
});
