// The ten open worlds: each chapter's is bigger than the last, has a building for every minigame of its time, and birds of its own who remember you.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/hangout/places.js';
import { WORLDS } from '../src/hangout/worlds.js';
import { PartySim } from '../src/party/PartySim.js';
import { HANG } from '../src/hangout/hang.js';
import { BOUNDS, COLS, KICKS, PITCH, ROWS, SAFE_R, WORLD, X0, Z0, block, cityFloor, cityWalls, inWorld, onRoad, sideStreet, theCity, upStreet, useWorld, whereAt } from '../src/hangout/city.js';
import { VENUES, venueOf } from '../src/hangout/venues.js';
import { STATIONS } from '../src/hangout/citySpots.js';
import { ALL, DRIVERS, WALKERS, citizen, idOf, lifeOf, theFolk } from '../src/hangout/townsfolk.js';
import { cityRooms } from '../src/hangout/cityRooms.js';
import { route } from '../src/hangout/gps.js';
import { placesOf } from '../src/hangout/mapPlaces.js';
import { storyOf } from '../src/hangout/lives.js';
import { KITS } from '../src/hangout/kit.js';
import { drawer } from '../src/hangout/scenery.js';
import { GAME_IDS } from '../src/party/games.js';
import { newSave } from '../src/game/Save.js';
import * as B from '../src/game/bonds.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] }, TOWNS = PLACES.slice(0, 9), hyp = Math.hypot;
const begin = (P, extra = {}) => new PartySim('hang', [{ key: 'P1', name: 'B', human: 0 }], { game: HANG, seed: 'WORLDS', extra: { place: P, folk: [], found: [], chat: () => ({ lines: ['x'] }), ...extra } });
const free = (x, z, r = 0.6) => { const o = { x, y: 0, z }; cityWalls(o, r); return hyp(o.x - x, o.z - z) < 0.01; };

test('every world is bigger than the one before, fuller and with more to play, and the Edge is the biggest of all', () => {
  const L = PLACES.map((P) => { useWorld(P.id); return [COLS * ROWS, WALKERS, DRIVERS, cityRooms().rooms.length, VENUES.length]; }); assert.deepEqual(Object.keys(WORLDS), TOWNS.map((P) => P.id));
  for (let i = 1; i < 10; i++) { for (const k of [0, 1, 2]) assert.ok(L[i][k] > L[i - 1][k], `${PLACES[i].id} ${k}: ${L[i][k]} after ${L[i - 1][k]}`); assert.ok(L[i][4] >= L[i - 1][4], PLACES[i].id); } assert.ok(L[9][3] > Math.max(...L.slice(0, 9).map((q) => q[3]))); assert.ok(L[0][0] * 10 < L[9][0], 'the first one is small');
});
test('every minigame that is unlocked has one building in that world, on ground of its own, with nothing in front of the door', () => {
  for (const P of TOWNS) { useWorld(P.id); for (const g of P.games) assert.equal(VENUES.filter((V) => V.games.includes(g)).length, 1, `${P.id} ${g}`); for (const V of VENUES) { assert.ok(V.games.some((g) => P.games.includes(g) || !GAME_IDS.includes(g)) /* the short ones are open from the start */, `${P.id}: ${V.id} is not open yet`); const [x, z] = V.door; assert.ok(free(x, z) && cityFloor(x, z, 0.5) < 0.3, `${P.id} ${V.id}: the door`);
    if (V.ring) continue; for (const W of VENUES) if (!W.ring && W !== V) assert.ok(Math.abs(V.x - W.x) >= V.a + W.a - 0.1 || Math.abs(V.z - W.z) >= V.b + W.b - 0.1, `${P.id}: ${V.id} and ${W.id}`); for (let u = -0.8; u <= 0.8; u += 0.2) assert.ok(!onRoad(V.x + u * V.a, V.z), `${P.id} ${V.id}: a road runs through it`); for (let q = z; q > z - 10.5; q -= 0.4) assert.ok(free(x, q), `${P.id} ${V.id}: the way in at ${(z - q).toFixed(1)}`); } }
});
test('one press at the door opens that minigame, in every world', () => {
  for (const P of TOWNS) { const s = begin(P), b = s.birds[0]; b.walk = true; VENUES.forEach((V, i) => { s.spawnAt(b, V.door[0], V.door[1], 0); b.view = 0; b.rest = 0; let open = null; for (let k = 0; k < 12 && !open; k++) { s.step([{ ...REST, sq: k === 8 }]); open = s.marks.splice(0).find((m) => m.type === 'open'); b.events.length = 0; } assert.ok(open?.spot === 'venue' && open.venue === i, `${P.id} ${V.id}: ${JSON.stringify(b.near)}`); }); }
});
test('the streets of a world hang together, and the guide finds every building from the hangout', () => {
  for (const P of TOWNS) { const s = begin(P), all = new Set(), to = new Map(), link = (a, b) => { for (const [p, q] of [[a, b], [b, a]]) to.set(p, [...(to.get(p) ?? []), q]); all.add(a).add(b); }; for (let i = X0; i <= X0 + COLS; i++) for (let j = Z0; j <= Z0 + ROWS; j++) { if (upStreet(i, j)) link(`${i}/${j}`, `${i}/${j + 1}`); if (sideStreet(i, j)) link(`${i}/${j}`, `${i + 1}/${j}`); }
    const seen = new Set([[...all][0]]), q = [...seen]; while (q.length) for (const n of to.get(q.pop())) if (!seen.has(n)) { seen.add(n); q.push(n); } assert.equal(seen.size, all.size, `${P.id}: a street leads nowhere`);
    const L = placesOf(s).filter((o) => o.kind === 'venue'); assert.equal(L.length, VENUES.length); for (const V of VENUES) { const R = route({ x: 0, z: SAFE_R + 20, y: 0, a: 0 }, V.door), e = R.pts.at(-1); assert.ok(R.len > 0 && hyp(e[0] - V.door[0], e[1] - V.door[1]) < 60, `${P.id} ${V.id} ${e}`); } assert.ok(STATIONS.length >= 1, `${P.id}: somewhere to fill up`); for (const o of placesOf(s)) assert.ok(o.x > BOUNDS.x0 && o.x < BOUNDS.x1 && o.z > BOUNDS.z0 && o.z < BOUNDS.z1, `${P.id} ${o.name}`); }
});
test('the hangout in the middle keeps its ground, and every race in the streets has a clear way', () => {
  for (const P of TOWNS) { useWorld(P.id); for (let a = 0; a < 6.28; a += 0.1) assert.equal(block(Math.floor((Math.sin(a) * P.r) / PITCH), Math.floor((Math.cos(a) * P.r) / PITCH)), 'H', P.id); assert.equal(whereAt(0, 0).area, P.name); for (const o of theCity().solids) assert.ok(hyp(o.x, o.z) > P.r, `${P.id}: ${o.kind} in the hangout`);
    const runs = P.things.filter((T) => T.path && hyp(T.x, T.z) > P.r); assert.ok(runs.length >= 1, P.id); for (const T of runs) { assert.ok(free(T.x, T.z), `${P.id} ${T.name}`); let a = [T.x, 0, T.z]; for (const g of T.path) { const n = Math.ceil(hyp(g[0] - a[0], g[2] - a[2]) / 2); for (let q = 1; q <= n; q++) { const x = a[0] + ((g[0] - a[0]) * q) / n, z = a[2] + ((g[2] - a[2]) * q) / n; if (a[1] === 0 && !KICKS.some((K) => hyp(K.x - x, K.z - z) < 12)) assert.ok(free(x, z), `${P.id} ${T.name} at ${x.toFixed()}, ${z.toFixed()}`); } a = g; } } }
});
test('whatever a world builds can be drawn in the style of that place', () => { for (const P of TOWNS) { useWorld(P.id); const K = KITS[P.id]; for (const skin of new Set(theCity().own.map((o) => o[0]))) assert.equal(typeof drawer(K, skin), 'function', `${P.id} ${skin}`); if (P.vents.length) assert.equal(typeof K.skins.vent, 'function', P.id); } });
test('looking into another world and back changes nothing', () => {
  useWorld('edge'); const C = theCity(), F = theFolk(), at = [COLS, ROWS, X0, Z0, ALL]; assert.ok(inWorld('pond', () => theCity() !== C && theFolk() !== F && WORLD === 'pond')); assert.throws(() => inWorld('marsh', () => { throw new Error('x'); })); assert.equal(WORLD, 'edge'); assert.equal(theCity(), C); assert.equal(theFolk(), F); assert.deepEqual([COLS, ROWS, X0, Z0, ALL], at);
});
test('the birds of every world walk about, have a name and a life, and each is somebody of their own', () => {
  const ids = new Set(); for (const P of PLACES) { const s = begin(P); for (let i = 0; i < 60; i++) { s.step([REST]); s.marks.length = 0; } assert.equal(theFolk().length, ALL); for (let i = 0; i < ALL; i++) { const id = idOf(i); assert.ok(!ids.has(id), id); ids.add(id); assert.deepEqual(citizen(id), { world: P.id, i }); } for (let i = 0; i < ALL; i += 7) { const o = lifeOf(s, i, {}); assert.ok(Number.isFinite(o.x + o.z) && (o.x > 8000 || (o.x > BOUNDS.x0 - 1 && o.x < BOUNDS.x1 + 1)), `${P.id} ${i}`); } }
  assert.ok(ids.has('c0') && ids.has('pond-c0'), 'old saves know the birds of the Edge as c and a number');
});
test('a nemesis made in one world is a nemesis only there and only that bird, in every world', () => {
  for (const P of PLACES) { const save = newSave(); useWorld(P.id); for (const W of ['pond-c3', 'city-c3', 'c3', 'pond-c4', 'c4']) if (W !== idOf(3)) B.meet(save, W, { name: W }); const id = idOf(3), name = theFolk()[3].name, was = JSON.stringify(Object.values(save.bonds?.birds ?? {})), q = B.meet(save, id, { name }); for (let n = 0; n < 8 && q.foe !== 'P1'; n++) B.wronged(save, q, 'P1', 'ram'); B.feel(save, q, 'P1', -300); assert.equal(q.foe, 'P1', P.id); assert.equal(B.streetFoe(B.birdOf(save, idOf(3)), 'P1'), q.kind); assert.equal(JSON.stringify(Object.values(save.bonds.birds).filter((o) => o !== q)), was, `${P.id}: nobody else changed`); assert.ok(storyOf(id)); assert.equal(B.foesOf(save).length, 1); const back = B.cleanBonds(JSON.parse(JSON.stringify(save.bonds))); assert.deepEqual(Object.keys(back.birds).sort(), Object.keys(save.bonds.birds).sort(), 'the save keeps them all'); }
});
test('a nemesis comes for you in the streets of a small world too', () => {
  const P = PLACES[1], s = begin(P, { rival: (i) => (i === 3 ? 'ram' : null), grudge: () => 0 }), b = s.birds[0]; assert.ok(s.place === P && ALL > 3); const o = lifeOf(s, 3, {}); s.spawnAt(b, o.x + 3, o.z, 0); for (let i = 0; i < 60; i++) { s.step([REST]); s.marks.length = 0; b.events.length = 0; } assert.ok(s.wild, 'the crowd can act up');
});
