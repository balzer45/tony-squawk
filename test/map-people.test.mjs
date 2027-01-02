// Friends, foes and fellow players on the maps, and the categories of the big map.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GROUPS, apart, inGroup, matesOf, onRim, peopleOf } from '../src/hangout/mapPeople.js';
import { Finder, named } from '../src/hangout/bigmap.js';
import { useWorld, whereAt } from '../src/hangout/city.js';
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

test('both halves stay neutral until full and map badges belong to one player', async () => {
  const B = await import('../src/game/bonds.js'), { HUD } = await import('../src/ui/HUD.js');
  const save = {}, q = B.meet(save, 'c4', { name: 'Ann' });
  for (let n = -99; n < B.FRIEND; n++) { assert.equal(B.tieWord(n), 'Neutral'); assert.ok(Math.abs(B.tieFill(n)) < 1); }
  const labels = [], g = new Proxy({ fillText: (icon) => labels.push(icon) }, { get: (o, k) => o[k] ?? (() => {}) });
  const show = (key) => HUD.prototype.familiar.call({ g, relation: (id, k) => B.relation(save, id, k) }, { key }, { bond: q.id, human: -1 }, 20, 30, 6);
  B.feel(save, q, 'P1', B.FRIEND); assert.equal(B.tieFill(B.FRIEND), 1); assert.ok(show('P1')); assert.ok(!show('P2'));
  B.feel(save, q, 'P1', -200); assert.equal(B.tieFill(-100), -1); assert.ok(show('P1')); assert.ok(!show('P2'));
  assert.equal(labels.length, 2); assert.notEqual(labels[0], labels[1]);
});
test('a nearby friend does not hide the direction of another outside the radar', async () => {
  const { crewOnMap } = await import('../src/hangout/cityHUD.js');
  const S = world(), marks = []; S.birds.length = 1;
  const g = new Proxy({ fillText: (icon, x, y) => marks.push([x, y]) }, { get: (o, k) => o[k] ?? (() => {}) });
  crewOnMap(g, S, S.birds[0], known.map((n) => ({ ...n, foe: false })), 0, 0, 40, 1, 0, [0, 0], (x, y) => [x, y]);
  assert.equal(marks.length, 2);
});
test('names on the big map are whole: never cut by the edge, never half under a bar', () => {
  const S = world(), F = finder(S), b = S.birds[0], M = F.at(b), seen = []; let size = 10; const g = new Proxy({ measureText: (t) => ({ width: t.length * size * 0.55 }) }, { get: (o, k) => o[k] ?? (() => {}), set: (o, k, v) => { o[k] = v; return true; } });
  Object.assign(F.ses, { sim: S, view: S.birds.map((q) => ({ ...q, view: 0 })), settings: {}, hud: { g, text: (t, x, y, s, o = {}) => { size = s; if (t && o.align === 'center') seen.push([t, x, y, s, t.length * s * 0.55 / 2]); } } });
  const had = globalThis.document; globalThis.document = { createElement: () => ({ getContext: () => g }) };
  const names = { ok: 'Cross', zoom: 'L2 R2', step: 'D-pad', tabs: 'L1 R1', talk: 'Triangle', shut: 'Circle' }; let areas = 0;
  for (const [W, H] of [[1280, 720], [640, 720], [640, 360]]) for (const zoom of [0.8, 1.2, 1.8]) for (let x = -400; x <= 400; x += 80) { seen.length = 0; Object.assign(M, { open: true, zoom, x, z: x / 2, hover: null, list: [], group: 0 }); F.draw(b, 0, 0, W, H, 1, names); for (const [t, tx, ty, s, w] of seen.filter((q) => q[3] === 19)) { areas++; assert.ok(tx - w >= 0 && tx + w <= W, `${t} is cut at ${tx}`); assert.ok(ty - s >= 84 && ty <= H - 35, `${t} is under a bar`); } }
  assert.ok(areas > 50); globalThis.document = had;
});
test('the name of a part of town is written on ground that belongs to it', () => {
  for (const P of PLACES) { useWorld(P.id); const L = named(); assert.ok(L.length > 2); for (const [q, x, z] of L) if (q !== 'Blue Heron Bay') assert.equal(whereAt(x, z).area, q, `${P.id}: ${q}`); } useWorld(PLACES[9].id);
});
test('names of players who stand together are not written over each other', () => {
  const w = () => 80, L = apart([['a', 100, 50], ['b', 110, 52], ['c', 130, 48], ['d', 400, 50]], w, 20); assert.equal(L.length, 4);
  for (const a of L) for (const b of L) if (a !== b) assert.ok(Math.abs(a[1] - b[1]) >= 80 || Math.abs(a[2] - b[2]) >= 19.9, `${a} over ${b}`); assert.deepEqual(L.find((q) => q[0] === 'd'), ['d', 400, 50]);
});
