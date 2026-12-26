// The Flockfinder: the shortest way through the streets, told in time.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { BOUNDS, onRoad, theCity } from '../src/hangout/city.js';
import { PLACES } from '../src/hangout/places.js';
import { Guide, along, route, snap } from '../src/hangout/gps.js';
import { gpsLines, lineOf, wordsFor } from '../src/hangout/gpsTalk.js';
import { makeRng } from '../src/core/rng.js';

const rng = makeRng('GPS'), spot = () => [rng.range(BOUNDS.x0 + 40, BOUNDS.x1 - 40), rng.range(BOUNDS.z0 + 40, BOUNDS.z1 - 40)];
test('a route goes from anywhere to anywhere, on streets only, and is never silly', () => {
  for (let k = 0; k < 160; k++) { const [x, z] = spot(), to = spot(), R = route({ x, z }, to); assert.ok(R, `${x} ${z}`); let len = 0;
    for (let i = 1; i < R.pts.length; i++) { const [a, b] = R.pts[i - 1], [c, d] = R.pts[i], l = Math.hypot(c - a, d - b); len += l; assert.ok(a === c || b === d, 'along the grid'); for (let u = 0; u <= l; u += 6) assert.ok(onRoad(a + ((c - a) * u) / l, b + ((d - b) * u) / l), `off the street at ${a} ${b}`); }
    const S = snap(x, z), T = snap(...to), air = Math.abs(S.x - T.x) + Math.abs(S.z - T.z); assert.ok(Math.abs(len - R.len) < 0.01); const town = [S, T].every((q) => q.x < 505 && q.z > -937); assert.ok(len < (town ? air + 340 : air * 1.5 + 1000), `${len} for ${air}`);   /* across the bay it has to be a bridge */ assert.ok(R.turns.every((t) => t.street), 'every turn has a street name'); }
});
test('left is left: the way a bird has to steer', () => {
  const s = (a, b, c, d) => route({ x: a, z: b }, [c, d]).turns.map((t) => t.way); assert.deepEqual(s(0, -180, 100, -144), ['left'], 'north, then east, is a left turn here'); assert.deepEqual(s(0, -180, -60, -144), ['right']);
});
test('everything on the map can be reached', () => { for (const T of PLACES[9].things) { const R = route({ x: 0, z: -100 }, [T.x, T.z]); assert.ok(R, T.name); assert.ok(Math.hypot(R.pts.at(-1)[0] - T.x, R.pts.at(-1)[1] - T.z) < 170, T.name); } });
test('it warns before a turn, notices a wrong one, and ends when you are there', () => {
  let turns = 0, told = 0; for (let k = 0; k < 14; k++) {
    const from = snap(...spot()), to = snap(...spot()); if (Math.hypot(from.x - to.x, from.z - to.z) < 200) continue; const G = new Guide([to.x, to.z]), b = { x: from.x, z: from.z, y: 0, vx: 0, vz: 0, speed: 0 }, heard = [], v = 32, dt = 1 / 30; let h = G.step(b, dt); assert.equal(h[0], 'start'); const R = G.R; let at = 0;
    for (let n = 0; n < 4000 && !G.done; n++) { at = Math.min(R.len, at + v * dt); let s = 0; for (let i = 1; i < R.pts.length; i++) { const [ax, az] = R.pts[i - 1], [bx, bz] = R.pts[i], l = Math.hypot(bx - ax, bz - az); if (at <= s + l || i === R.pts.length - 1) { const u = (at - s) / l; Object.assign(b, { x: ax + (bx - ax) * u, z: az + (bz - az) * u, vx: ((bx - ax) / l) * v, vz: ((bz - az) / l) * v, speed: v }); break; } s += l; } h = G.step(b, dt); if (h) heard.push([at, ...h]); }
    assert.ok(G.done, 'arrived'); assert.equal(heard.at(-1)[1], 'there'); assert.ok(!heard.some((q) => q[1] === 'again'), 'on the road all the way'); for (const T of R.turns) { turns++; const q = heard.find((e) => ['turn', 'now'].includes(e[1]) && e[2] === T.way && e[0] < T.at && T.at - e[0] < 175); if (q) told++; } }
  assert.equal(told, turns); assert.ok(turns > 10);
  const G = new Guide([300, -500]), b = { x: 0, z: -100, y: 0, vx: 0, vz: -20, speed: 20 }; G.step(b, 0.1); b.x = -216; b.z = -180; let again = null; for (let k = 0; k < 30 && !again; k++) again = G.step(b, 0.1); assert.equal(again?.[0], 'again'); assert.ok(along(G.R, b.x, b.z).d < 12, 'the new route starts here');
});
test('up on the highway it waits for the end of it', () => { const R = route({ x: 0, z: -288, y: 9, a: Math.PI / 2 }, [0, -500]); assert.deepEqual(R.pts[0], [0, -288]); assert.ok(R.turns[0].at > 270, `${R.turns[0].at}`); });
test('every line of it is recorded, and nothing it can report is without words', () => {
  const have = new Set(JSON.parse(fs.readFileSync('data/voice/list.json', 'utf8'))), L = gpsLines(); assert.equal(new Set(L.map((l) => l[1])).size, L.length); assert.deepEqual(L.filter(([, t]) => !have.has(lineOf(t))).map((l) => l[1]), []);
  for (const q of [['start'], ['back'], ['again'], ['there'], ['now', 'left'], ['turn', 'right', 'Main Street'], ['foot', 'left'], ['gone'], ['cops'], ['safe']]) for (const t of wordsFor(q)) assert.ok(L.some((l) => l[1] === t), t); assert.ok(theCity());
});
