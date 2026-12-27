// Playtown: every minigame is somewhere in the city, and you can walk up to it and play.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/hangout/places.js';
import { PartySim } from '../src/party/PartySim.js';
import { EVERY_ID } from '../src/party/cup.js';
import { HANG } from '../src/hangout/hang.js';
import { COLS, OLD_ROWS, PITCH, X0, Z0, block, cityFloor, cityWalls, hillAt, onRoad, theCity, wetAt, whereAt } from '../src/hangout/city.js';
import { VENUES, venueOf } from '../src/hangout/venues.js';
import { placesOf } from '../src/hangout/mapPlaces.js';
import { route } from '../src/hangout/gps.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] }, P = PLACES[9];
const begin = () => new PartySim('hang', [{ key: 'P1', name: 'B', human: 0 }], { game: HANG, seed: 'PLAYTOWN', extra: { place: P, folk: [], found: [], chat: () => ({ lines: ['x'] }) } });
test('every minigame has exactly one place in the city', () => { for (const id of EVERY_ID) assert.equal(VENUES.filter((V) => V.games.includes(id)).length, 1, `${id}: a new minigame needs a place in src/hangout/venues.js`); assert.equal(VENUES.flatMap((V) => V.games).length, EVERY_ID.length); assert.equal(new Set(VENUES.map((V) => V.name)).size, VENUES.length); assert.equal(venueOf('hoops').id, 'arena'); });
test('you can stand in front of each of them, and one press opens it', () => {
  const s = begin(), b = s.birds[0]; b.walk = true;
  VENUES.forEach((V, i) => { const [x, z] = V.door, o = { x, y: 0, z }; cityWalls(o, 0.6); assert.ok(Math.hypot(o.x - x, o.z - z) < 0.01, `${V.id}: something stands in the way`); assert.ok(cityFloor(x, z, 0.5) < 0.3 && !wetAt(x, z) && hillAt(x, z) === 0, V.id);
    s.spawnAt(b, x, z, 0); b.view = 0; b.rest = 0; let open = null; for (let k = 0; k < 12 && !open; k++) { s.step([{ ...REST, sq: k === 8 }]); open = s.marks.splice(0).find((m) => m.type === 'open'); b.events.length = 0; } assert.ok(open, `${V.id}: ${JSON.stringify(b.near)}`); assert.equal(open.spot, 'venue', V.id); assert.equal(open.venue, i, V.id); });
});
test('there is a way on foot from the street to every door', () => { for (const V of VENUES.filter((v) => !v.spot)) { const [x, z] = V.door; for (let q = z; q > z - 13; q -= 0.4) { const o = { x, y: 0, z: q }; cityWalls(o, 0.6); assert.ok(Math.hypot(o.x - x, o.z - q) < 0.01, `${V.id} at ${z - q}`); } } });
test('the map shows them all, each under a picture of its own, and the guide finds the way', () => { const L = placesOf(begin()).filter((o) => o.kind === 'venue'); assert.equal(L.length, VENUES.length); assert.equal(new Set(L.map((o) => o.icon)).size, L.length); for (const V of VENUES) { const R = route({ x: 0, z: -100, y: 0, a: Math.PI }, V.door), e = R.pts.at(-1); assert.ok(R.len > 0 && Math.hypot(e[0] - V.door[0], e[1] - V.door[1]) < 60, `${V.id} ${e}`); } });
test('no two places overlap, none has a street through it, and the older city stands where it stood', () => {
  const G = VENUES.filter((V) => !V.spot); for (const V of G) { for (const W of G) if (V !== W) assert.ok(Math.abs(V.x - W.x) >= V.a + W.a - 0.1 || Math.abs(V.z - W.z) >= V.b + W.b - 0.1, `${V.id} and ${W.id}`); const k = 'ABCDG'; for (let x = V.x - V.a + 36; x < V.x + V.a; x += 72) for (let z = V.z - V.b + 36; z < V.z + V.b; z += 72) assert.ok(k.includes(block(Math.floor(x / PITCH), Math.floor(z / PITCH))), `${V.id} is not on its own ground`); for (let u = -0.8; u <= 0.8; u += 0.2) assert.ok(!onRoad(V.x + u * V.a, V.z), `${V.id}: a road runs through it`); assert.equal(whereAt(V.x, V.z).area, 'Playtown'); }
  const C = theCity(); assert.equal(C.shrimps.slice(0, 196).filter(([, , z]) => z < (Z0 + OLD_ROWS) * PITCH).length, 196, 'saved shrimps keep their numbers'); assert.equal(C.parks.length, 25); assert.ok(COLS === 23 && X0 === -7);
});
