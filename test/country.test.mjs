// The country around the city, and the insides of the buildings: every road joins up, every door opens, and nobody falls out of the world.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/hangout/places.js';
import { PartySim } from '../src/party/PartySim.js';
import { HANG, inside } from '../src/hangout/hang.js';
import { BOUNDS, COLS, DISTRICTS, PITCH, ROWS, X0, Z0, block, cityFloor, cityWalls, hillAt, sideStreet, streetName, theCity, upStreet, wetAt } from '../src/hangout/city.js';
import { cityRooms } from '../src/hangout/cityRooms.js';
import { FAR, doorstep, layout } from '../src/resort/rooms.js';
import { starsOf } from '../src/hangout/trouble.js';
import { Listener, Teller } from '../src/net/graph.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] }, P = PLACES[9], R = cityRooms().rooms, OUT = R.filter((q) => q.x !== undefined);
const begin = (n = 1) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `B${i}`, human: i })), { game: HANG, seed: 'COUNTRY', extra: { place: P, folk: [], found: [], chat: () => ({ lines: ['x'] }) } });
const step = (s, inp = {}, n = 1) => { for (let i = 0; i < n; i++) { s.step(s.birds.map(() => ({ ...REST, ...inp }))); s.marks.length = 0; for (const b of s.birds) b.events.length = 0; } };

test('all roads join up, and every one of them has a name', () => {
  const key = (i, j) => i * 1000 + j, next = (i, j) => [upStreet(i, j) && [i, j + 1], upStreet(i, j - 1) && [i, j - 1], sideStreet(i, j) && [i + 1, j], sideStreet(i - 1, j) && [i - 1, j]].filter(Boolean), seen = new Set(), Q = [[0, -1]];
  while (Q.length) { const [i, j] = Q.pop(); if (seen.has(key(i, j))) continue; seen.add(key(i, j)); Q.push(...next(i, j)); }
  for (let i = X0; i <= X0 + COLS; i++) for (let j = Z0; j <= Z0 + ROWS; j++) if (next(i, j).length) assert.ok(seen.has(key(i, j)), `the corner ${i} ${j} is cut off`);
  for (let i = X0; i <= X0 + COLS; i++) for (let j = Z0; j < Z0 + ROWS; j++) { if (upStreet(i, j)) assert.ok(streetName(true, i), `avenue ${i}`); if (sideStreet(i, j)) assert.ok(streetName(false, j), `street ${j}`); }
});
test('ten kinds of country, each with a name of its own', () => { const names = new Set(); for (const k of 'exywnrlpM~') { let n = 0; for (let i = X0; i < X0 + COLS; i++) for (let j = Z0; j < Z0 + ROWS; j++) if (block(i, j) === k) n++; assert.ok(n > 2, k); names.add(DISTRICTS[k]); } assert.equal(names.size, 10); assert.ok(!names.has(undefined)); });
test('water is for wading, bridges are dry, and the mountain can be climbed', () => {
  assert.ok(wetAt(-250, -1010)); assert.ok(!wetAt(0, -1010), 'the bridge'); assert.ok(cityFloor(-250, -1010, 0) < 0); assert.equal(cityFloor(0, -1010, 0), 0); assert.ok(hillAt(1030, 24) > 50); assert.equal(hillAt(864, 0), 0);
  for (let x = 860; x < 1156; x += 2) for (let z = -148; z < 148; z += 2) { assert.ok(hillAt(x, z) >= 0); assert.ok(Math.abs(hillAt(x + 1, z) - hillAt(x, z)) < 2.2, `a cliff at ${x} ${z}`); }
  const s = begin(), b = s.birds[0]; b.walk = true; s.spawnAt(b, 1000, -128, 0); b.view = 0; let most = 0; for (let i = 0; i < 60 * 30; i++) { step(s, { my: 1 }); most = Math.max(most, b.y); assert.ok(b.y > hillAt(b.x, b.z) - 1.5, `sank at ${b.x} ${b.z}`); } assert.ok(most > 25, `${most}`);
});
test('nobody can walk off the edge or sink, wherever they start', () => {
  const s = begin(4); [[-540, -1320], [1170, -1320], [1170, 160], [560, -700]].forEach(([x, z], i) => { s.spawnAt(s.birds[i], x, z, i); s.birds[i].walk = true; });
  for (let i = 0; i < 60 * 25; i++) { step(s, { mx: Math.sin(i / 90), my: Math.cos(i / 130), jump: i % 100 < 8 }); for (const b of s.birds) { assert.ok(b.x >= BOUNDS.x0 - 1 && b.x <= BOUNDS.x1 + 1 && b.z >= BOUNDS.z0 - 1 && b.z <= BOUNDS.z1 + 1 && b.y > -2 && Number.isFinite(b.x + b.y + b.z), `${b.x} ${b.y} ${b.z}`); } }
});
test('hundreds of doors, no two with the same name, and a furnished room behind each', () => {
  assert.ok(OUT.length > 300, `${OUT.length}`); assert.equal(new Set(OUT.map((q) => q.name)).size, OUT.length); assert.ok(new Set(OUT.map((q) => q.kind)).size > 40); for (const q of R) { layout(q); assert.ok(q.fix.length > 4, q.name); assert.ok(q.fix.some((o) => o.ok), `${q.name}: nothing to use`); assert.ok(q.name.length < 44, q.name); }
  for (const q of OUT) { const p = { x: q.x + Math.sin(q.a) * 1.9, y: 0.7, z: q.z + Math.cos(q.a) * 1.9 }, x = p.x, z = p.z; cityWalls(p); assert.ok(Math.hypot(p.x - x, p.z - z) < 0.4, `${q.name} is blocked`); }
});
test('in by every tenth door, out by the same one', () => {
  const s = begin(), b = s.birds[0]; b.walk = true;
  for (let k = 0; k < OUT.length; k += 10) { const q = OUT[k]; s.spawnAt(b, q.x + Math.sin(q.a) * 1.7, q.z + Math.cos(q.a) * 1.7, q.a + Math.PI); b.y = cityFloor(b.x, b.z, 1); b.view = q.a + Math.PI; b.rest = 0; step(s, {}, 3); assert.equal(b.near?.kind, 'door', `${q.name}: ${JSON.stringify(b.near)}`); assert.equal(b.near.id, q.i, q.name);
    step(s, { sq: true }); assert.ok(inside(b), q.name); assert.equal(b.room, q.i); step(s, {}, 30); assert.ok(b.x > FAR && b.y > -0.1); const D = doorstep(s, b); b.x = q.at[0]; b.z = q.at[1] + 0.9; b.view = 0; for (let i = 0; i < 90 && inside(b); i++) step(s, { my: -1 }); assert.ok(!inside(b), `${q.name}: no way out`); assert.ok(Math.hypot(b.x - D[0], b.z - D[1]) < 6, q.name); step(s, {}, 40); }
});
test('inside, the police lose you and nobody can hurt you', () => {
  const s = begin(), b = s.birds[0], q = OUT.find((o) => o.kind === 'bar'); b.walk = true; s.spawnAt(b, q.x + Math.sin(q.a) * 1.7, q.z + Math.cos(q.a) * 1.7, q.a + Math.PI); b.heat = 2; step(s, {}, 120); assert.ok(starsOf(b) > 0); s.spawnAt(b, q.x + Math.sin(q.a) * 1.7, q.z + Math.cos(q.a) * 1.7, q.a + Math.PI); b.ko = null; b.rest = 0; step(s, {}, 2); step(s, { sq: true }); assert.ok(inside(b)); const hp = b.hp; for (let i = 0; i < 60 * 45 && starsOf(b); i++) { step(s); assert.ok(b.hp >= hp && !b.ko); } assert.equal(starsOf(b), 0);
});
test('a guest on the LAN sees who is in which room, and the rooms themselves never travel', () => {
  const s = begin(2), far = begin(2), T = new Teller(s), L = new Listener(far), b = s.birds[1], q = OUT[5]; const first = JSON.stringify(T.diff()); assert.ok(!first.includes(OUT[40].name)); L.apply(JSON.parse(first)); s.spawnAt(b, q.x + Math.sin(q.a) * 1.7, q.z + Math.cos(q.a) * 1.7, q.a + Math.PI); b.rest = 0; b.walk = true; step(s, {}, 3); step(s, { sq: true }); step(s, {}, 20);
  L.apply(JSON.parse(JSON.stringify(T.diff()))); assert.equal(far.birds[1].room, q.i); assert.ok(inside(far.birds[1])); assert.ok(Math.abs(far.birds[1].x - b.x) < 0.1);
});
test('nobody falls through the mountain, however fast the bird and wherever it meets the slope', () => {
  let seed = 7920, races = 0; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let k = 0; k < 24; k++) {   // birds as quick as a full garage makes them, sprinting, dashing and jumping all over it. Before 0.98.0 dozens of these fell
    const s = begin(4); s.birds.forEach((b) => { const S = b.S; b.S = Object.create(S); for (const q of Object.keys(S)) if (typeof S[q] === 'number') b.S[q] = S[q] * 1.8; assert.ok(b.S.race); const x = 880 + rnd() * 256, z = -128 + rnd() * 256; b.walk = k % 4 > 0; s.spawnAt(b, x, z, 0); b.y = hillAt(x, z); b.view = b.psi = rnd() * 6.28; });
    let inp = {}; for (let i = 0; i < 600; i++) { if (i % 40 === 0) inp = { my: 1, run: rnd() < 0.8, r2: rnd() < 0.8, throttle: 1, steer: rnd() - 0.5, jump: rnd() < 0.3, boost: rnd() < 0.3 }; step(s, { ...inp, dash: rnd() < 0.05 }); for (const b of s.birds) { if (b.race) races++; if (!b.act && b.z < FAR) assert.ok(b.y > (b.x > 864 && b.z > -144 ? hillAt(b.x, b.z) : -0.5) - 1.1, `under the ground at ${b.x} ${b.z}: ${b.y}`); } }
  }
  assert.ok(races > 3000, 'and up here you can race too');
});
