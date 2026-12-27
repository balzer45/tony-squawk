// The open world's gas stations, its shops with things of their own, and its secrets.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/hangout/places.js';
import { PartySim } from '../src/party/PartySim.js';
import { HANG, cleanHang } from '../src/hangout/hang.js';
import { cityFloor, cityWalls, onRoad, safeAt, theCity, wetAt } from '../src/hangout/city.js';
import { ALL_EGGS, EGGS, STATIONS, STORES, stationAt } from '../src/hangout/citySpots.js';
import { placesOf } from '../src/hangout/mapPlaces.js';
import { chatWith, folkOf } from '../src/hangout/people.js';
import { COSMETICS, farAway, giftOf, storeWares, wareOf } from '../src/core/data.js';
import { CITY_HATS } from '../src/render/hatsCity.js';
import { merged } from '../src/render/gear.js';
import * as C from '../src/game/Campaign.js';
import { newSave } from '../src/game/Save.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] }, P = PLACES[9], saved = () => { const s = newSave(); s.players[0].bucks = s.players[0].sequins = 1e6; return s; };
const begin = (n = 1, save = null) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `B${i}`, human: i })), { game: HANG, seed: 'SPOTS', extra: { place: P, folk: save ? folkOf(save, 9) : [], found: [], done: [], got: [], eggs: [], chat: save ? (m, b) => chatWith(save, 9, m, b.id) : () => ({ lines: ['x'] }) } });
const run = (s, secs, inp) => { const out = []; for (let i = 0; i < Math.max(1, Math.round(secs * 60)); i++) { s.step(s.birds.map(() => ({ ...REST, ...inp }))); out.push(...s.marks); s.marks.length = 0; for (const b of s.birds) b.events.length = 0; } return out; };

test('every gas station stands clear of the streets and the water, and can be run through', () => {
  assert.equal(new Set(STATIONS.map((G) => G.name)).size, STATIONS.length);
  for (const G of STATIONS) for (const lane of [-3.2, 3.2]) for (let x = -11; x <= 11; x += 0.5) { const q = { x: G.x + x, y: 0, z: G.z + lane }; assert.equal(cityWalls(q), null, `${G.name}: something in the lane at ${x}`); assert.ok(!wetAt(G.x + x, G.z + lane), G.name); if (Math.abs(x) < 8) assert.ok(!onRoad(G.x + x, G.z + lane), G.name); assert.ok(cityFloor(G.x + x, G.z + lane, 0) < 0.3, G.name); }
});
test('a gas station fills the boost of a runner and of a walker, and nowhere else does', () => {
  const G = STATIONS[0], s = begin(), b = s.birds[0]; b.walk = false; s.spawnAt(b, G.x - 6, G.z + 3.2, Math.PI / 2); b.view = Math.PI / 2; run(s, 0.1, { throttle: 0.2 }); assert.ok(b.race); b.race.tank = 0; const m = run(s, 0.4, { throttle: 0.2 }); assert.ok(b.race.tank > 0.3, `${b.race.tank}`); assert.ok(m.some((q) => q.type === 'gulp'));
  b.race.tank = 0; b.x = G.x; b.z = G.z + 3.2; b.vx = b.vz = 0; run(s, 1.2, {}); assert.equal(b.race.tank, b.S.race.tankMax);
  b.walk = true; b.race = null; b.spare = 0.1; s.spawnAt(b, G.x, G.z - 3.2, 0); run(s, 1.2, {}); assert.equal(b.spare, b.S.race.tankMax, 'on foot as well'); b.walk = false; run(s, 0.1, { throttle: 1 }); assert.ok(b.race.tank > 0.95, 'and it is there in race mode');
  s.spawnAt(b, 0, -100, 0); b.race.tank = 0.2; run(s, 1, {}); assert.ok(b.race.tank < 0.3, 'not in the street'); assert.equal(stationAt({ x: G.x, z: G.z, y: 7 }), null, 'not on the roof');
});
test('every shop has a keeper you can walk up to, a shelf of its own and nothing else', () => {
  const save = saved(), s = begin(1, save), b = s.birds[0], sold = new Set();
  for (const [k, S] of Object.entries(STORES)) {
    const n = s.folk.find((f) => f.src?.store === k); assert.ok(n, k); assert.ok(Math.hypot(n.x - S.keep[0], n.z - S.keep[1]) < 0.7, `${S.name}: the keeper was pushed away`); assert.equal(safeAt(n.x, n.z), k === 'almanac'); run(s, 0.1, {}); s.spawnAt(b, n.x + 0.5, n.z + 1.6, 0); run(s, 0.1, {}); assert.equal(b.near?.label, `Talk to ${n.name}`); run(s, 0.05, { sq: true }); assert.equal(b.talk?.shop, `wear:${k}`);
    assert.equal(run(s, 0.05, { tri: true }).find((m) => m.type === 'talked')?.shop, `wear:${k}`); if (k === 'almanac') continue; /* that one goes by the calendar */ const L = storeWares(k); assert.equal(L.length, 4, S.name); for (const [slot, c] of L) { assert.ok(c.price > 0); assert.ok(!sold.has(`${slot}:${c.id}`)); sold.add(`${slot}:${c.id}`); }
  }
  for (const [slot, L] of Object.entries(COSMETICS.map)) for (const c of L) assert.ok(c.quest ? !c.at && !c.egg : c.at ? STORES[c.at] : c.egg === 'all' || EGGS.some((E) => E.id === c.egg), `${slot}:${c.id}`);
});
test('what a far shop sells is not in the wardrobe until it is bought there, and stays yours', () => {
  const p = saved().players[0], [slot, c] = storeWares('sunk')[0]; assert.ok(!C.shelf(p, slot).includes(c)); assert.equal(C.chooseCosmetic(p, slot, c.id), 'bought'); assert.equal(p.sequins, 1e6 - c.price); assert.ok(C.shelf(p, slot).includes(c)); assert.equal(p.look[slot], c.id);
  const [gs, gi] = giftOf('phone').split(':'); assert.equal(C.chooseCosmetic(p, gs, gi), 'secret'); assert.notEqual(p.look[gs], gi); p.owned.push(`${gs}:${gi}`); assert.equal(C.chooseCosmetic(p, gs, gi), 'equipped'); assert.ok(farAway(gs, gi) && !farAway('hat', 'santa'));
});
test('every secret can be reached, found once, and gives something to wear', () => {
  const s = begin(), b = s.birds[0]; EGGS.forEach((E, i) => {
    const y = E.y > 5 ? E.y : 0; let at = null; for (let k = 0; k < 24 && !at; k++) { const a = k * 0.55, r = E.how === 'dance' ? 0 : 1.2 + (k % 5) * 0.4, q = { x: E.x + Math.sin(a) * r, y: y + 0.6, z: E.z + Math.cos(a) * r }; if (cityWalls({ ...q }, 0.62) === null) at = q; } assert.ok(at, `${E.name}: no way there`); s.spawnAt(b, at.x, at.z, 0); b.y = Math.max(cityFloor(at.x, at.z, at.y), 0); b.walk = true; b.race = null; run(s, 0.2, {}); let marks = [];
    if (E.how === 'dance') { b.finished = true; marks = run(s, 2.2, {}); b.finished = false; } else { assert.equal(b.near?.label, E.label, `${E.name}: ${JSON.stringify(b.near)} at ${b.y}`); for (let k = 0; k < E.n; k++) { assert.ok(!s.eggs.includes(i)); marks.push(...run(s, 0.05, { sq: true }), ...run(s, 0.05, {})); } assert.equal(E.say.length, E.n); }
    assert.ok(s.eggs.includes(i), E.name); assert.equal(marks.filter((m) => m.type === 'egg').length, 1); const [slot, id] = giftOf(E.id).split(':'); assert.ok(wareOf(slot, id));
  }); assert.ok(giftOf('all') && ALL_EGGS > 0);
});
test('secrets are remembered, and nonsense in a save is not', () => { assert.deepEqual(cleanHang({ eggs: [1, 1, 99, -2, 'x', 3] }, ['edge']).eggs, [1, 3]); assert.deepEqual(cleanHang({}, ['edge']).eggs, []); });
test('every hat of the open world is a hat: on the head, not in the eyes, not too heavy', () => {
  const worn = COSMETICS.map.hat.filter((c) => !c.quest).map((c) => c.id); assert.deepEqual(worn.slice().sort(), Object.keys(CITY_HATS).sort()); for (const id of worn) { const g = merged(CITY_HATS[id]()); g.computeBoundingBox(); const b = g.boundingBox; assert.ok(Number.isFinite(b.min.x + b.max.y), id); assert.ok(b.min.y > -0.15 && b.max.y < 0.85 && b.max.x < 0.45 && b.max.z < 0.55, `${id} ${JSON.stringify(b)}`); assert.ok(g.attributes.position.count / 3 < 4500, id); }
});
test('the map shows the gas stations and the shops, and keeps quiet about the secrets', () => { const save = saved(), s = begin(1, save), L = placesOf(s); assert.equal(L.filter((o) => o.kind === 'gas').length, STATIONS.length); assert.equal(L.filter((o) => o.kind === 'store').length, Object.keys(STORES).length); for (const E of EGGS) assert.ok(!L.some((o) => o.name === E.name)); assert.ok(theCity().shrimps.slice(0, 196).every(([, , z]) => z < 144), 'no shrimp has moved'); });
