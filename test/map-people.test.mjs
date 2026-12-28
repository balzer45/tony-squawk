// Friends, foes and fellow players on the maps, and the categories of the big map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, inGroup, matesOf, onRim, peopleOf } from '../src/hangout/mapPeople.js';
import { Finder } from '../src/hangout/bigmap.js';
import { placesOf } from '../src/hangout/mapPlaces.js';
import { PLACES } from '../src/hangout/places.js';

const bird = (id, x, z) => ({ id, human: id, x, y: 0, z, name: `Player ${id + 1}`, color: '#fff', speed: 0, vx: 0, vz: 0 });
const world = () => ({ place: PLACES[9], birds: [bird(0, 0, 0), bird(1, 300, 40)], folk: [{ bond: 'r9/0', name: 'A', x: 10, z: 20 }], wild: { 4: { x: 50, z: 60, a: 0, v: 0, st: 'back', t: 0 }, 5: { x: 1, z: 1, a: 0, v: 0, st: 'gone', t: 0 } }, late: {}, time: 0, done: [], map: null });
const known = [{ id: 'c4', name: 'Foe', foe: true }, { id: 'r9/0', name: 'Pal', foe: false }, { id: 'c5', name: 'Gone', foe: false }, { id: 'r2/1', name: 'Elsewhere', foe: true }];
const finder = (S) => new Finder({ sim: S, humans: [S.birds[0]], view: S.birds.map((b) => ({ x: b.x, z: b.z, view: 0 })), knownBy: () => known, settings: {}, audio: {} });
const PAD = { pad: true, mx: 0, my: 0, ax: 0, ay: 0 };

test('friends and foes are where they really are, and only while they are around', () => {
  const L = peopleOf(world(), known); assert.deepEqual(L.map((o) => [o.kind, o.x, o.z]), [['foe', 50, 60], ['friend', 10, 20]]);
});
test('every other player is on the map, never yourself', () => { const S = world(), L = matesOf(S, S.birds[0]); assert.deepEqual(L.map((o) => [o.icon, o.x]), [['2', 300]]); });
test('the rim shows all players, and one friend and one foe at most', () => {
  const o = (kind, x) => ({ kind, x, z: 0 }), L = onRim([o('foe', 900), o('foe', 500), o('friend', 700), o('mate', 1), o('mate', 2)], 0, 0); assert.deepEqual(L.map((q) => q.x).sort((a, b) => a - b), [1, 2, 500, 700]);
});
test('every place belongs to a category besides everything', () => { for (const o of placesOf(world())) assert.equal(GROUPS.slice(1).filter((_, i) => inGroup(o, i + 1)).length, 1, `${o.kind} ${o.name}`); });
test('L1 and R1 change the category, the D-pad steps through it only, and an empty one does no harm', () => {
  const S = world(), F = finder(S), M = F.at(S.birds[0]), press = (k) => { F.buttons([{ ...PAD, [k]: true }], 1 / 60, true); F.buttons([PAD], 1 / 60, true); }; press('map'); assert.ok(M.open); const all = M.list.length;
  press('r1'); assert.equal(GROUPS[M.group][0], 'people'); assert.equal(M.list.length, 2); press('dr'); assert.equal(M.hover.name, 'Pal'); press('dr'); assert.equal(M.hover.name, 'Foe'); press('l1'); assert.equal(M.list.length, all); press('l1'); assert.equal(GROUPS[M.group][0], 'todo'); assert.ok(M.list.every((o) => inGroup(o, M.group)));
  S.birds.pop(); while (GROUPS[M.group][0] !== 'mates') press('r1'); assert.equal(M.list.length, 0); press('dr'); press('jump'); assert.ok(M.open);
});
test('a route to somebody goes after them', () => { const S = world(), F = finder(S), b = S.birds[0], M = F.at(b); M.G = { to: [50, 60], who: 'who/c4' }; S.wild[4].x = 200; F.chase(b, M.G, 1 / 60); assert.deepEqual(M.G.to, [50, 60]); F.chase(b, M.G, 2); assert.deepEqual(M.G.to, [200, 60]); });
