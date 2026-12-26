// The ways of the resort: paved everywhere, open from the gate to every land, and nothing standing in them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { K, PASSAGES, makeMap } from '../src/resort/map.js';
import { BARE, gates } from '../src/resort/icons.js';
import { RIDE, RIDES, layTracks } from '../src/resort/rides.js';
import { banks, bridged, sidings, SPOTS } from '../src/resort/resort.js';
import { blockSites } from '../src/resort/climb.js';
import { flood } from '../src/resort/reach.js';
import { ACTS } from '../src/resort/popups.js';
import { bent } from '../src/resort/crag.js';
const hyp = Math.hypot, M = makeMap(JSON.parse(readFileSync(new URL('../data/resort.json', import.meta.url))), BARE); gates(M); const T = layTracks(M); banks(M, T.railroad); sidings(M, T); blockSites(M);
const F = flood(M, SPOTS[0][1] * K, SPOTS[0][2] * K), near = (x, z, r = 4.5) => { for (let i = 0; i < 16; i++) for (let d = 0; d <= r; d += 1.5) if (F(x + Math.sin(i * 0.39) * d, z + Math.cos(i * 0.39) * d)) return true; return false; }, paved = (x, z) => [5, 6, 11].includes(M.code(x, z));

test('with every wall and fence in place you still get to every ride and every place on the list', () => {
  for (const R of RIDES) for (const [x, z] of R.gates) assert.ok(near(x * K, z * K), `${R.id} is shut in`); for (const [name, x, z] of SPOTS) assert.ok(near(x * K, z * K), `${name} is shut in`);
});
test('both passages under the railroad and the gateway are open for their whole width', () => {
  for (const [w, a, b, c, d] of [...PASSAGES, [7, 4, 292, 4, 264]]) for (let i = 0; i <= 40; i++) for (const e of [-0.3, 0, 0.3]) { const x = (a + ((c - a) * i) / 40 + e * w) * K, z = (b + ((d - b) * i) / 40) * K; if (a !== 4 && (z / K > 262 || z / K < 231)) continue; assert.ok(paved(x, z), `no paving at ${x / K},${z / K}`); assert.ok(F(x, z), `something stands at ${x / K},${z / K}`); }
});
test('where a path meets the railroad it is level with the ground or high enough to walk under', () => {
  const t = T.railroad; let under = 0; for (const [x, z] of M.over) { let k = 0, best = Infinity; for (let i = 0; i < t.N; i++) { const d = hyp(t.X[i] - x, t.Z[i] - z); if (d < best) { best = d; k = i; } } assert.ok(t.Y[k] < 1.05 || t.Y[k] > 4.8, `the bank blocks a path at ${x / K | 0},${z / K | 0}: ${t.Y[k]}`); if (t.Y[k] > 4.8) { under++; assert.ok(bridged(M, t, k)); } }
  assert.ok(under > 20); for (let k = 0; k < t.N; k++) { const q = (k + 1) % t.N; assert.ok(Math.abs(t.Y[q] - t.Y[k]) < 0.2, 'too steep for a steam train'); }
});
test('no fence runs across open paving, and no tree stands in the middle of a path', () => {
  let across = 0; for (const W of M.walls) for (let i = 1; i < W.L.length; i++) { const [a, b] = [W.L[i - 1], W.L[i]], l = hyp(b[0] - a[0], b[1] - a[1]) || 1, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2, ux = (b[0] - a[0]) / l, uz = (b[1] - a[1]) / l; if (W.h > 0.6 && M.land(x, z) && paved(x + uz * 1.4, z - ux * 1.4) && paved(x - uz * 1.4, z + ux * 1.4)) across += l; } assert.ok(across < 400, `${across | 0} m of fence`);
  for (const [x, z] of M.trees) if (M.land(x, z) && paved(x, z)) assert.ok([0, 1, 2, 3, 4, 5, 6, 7].some((i) => !paved(x + Math.sin(i * 0.785) * 2.6, z + Math.cos(i * 0.785) * 2.6)), `a tree at ${x / K},${z / K}`);
});
test('every land is paved between its paths', () => { for (const l of M.lands) { if (l.id === 'park1' || l.id === 'park2') continue; let bare = 0, all = 0; const xs = l.L.map((p) => p[0]), zs = l.L.map((p) => p[1]); for (let x = Math.min(...xs); x < Math.max(...xs); x += 9) for (let z = Math.min(...zs); z < Math.max(...zs); z += 9) if (z > -425 * K && M.land(x, z) === l.id && [[2, 0], [-2, 0], [0, 2], [0, -2]].every(([a, b]) => M.land(x + a, z + b) === l.id) && !M.high(x, z)) { all++; if (!M.code(x, z)) bare++; } assert.ok(bare <= all * 0.02 + 1, `bare ground in ${l.id}: ${bare} of ${all}`); } });
test('nobody walks through a low coaster, and a hop off the train lands outside', () => {
  for (const id of ['thunder', 'bobA', 'circus', 'pier', 'cars']) { const t = T[id]; let shut = 0, all = 0; for (let k = 0; k < t.N; k += 5) if (t.Y[k] > 1 && t.Y[k] < 2.8 && !M.high(t.X[k], t.Z[k])) { all++; const q = (k + 1) % t.N, a = Math.atan2(t.X[q] - t.X[k], t.Z[q] - t.Z[k]), b = { x: t.X[k] + Math.cos(a) * 5, z: t.Z[k] - Math.sin(a) * 5, y: 0, vx: 0, vz: 0 }; let through = true; for (let i = 0; i < 60; i++) { b.x -= Math.cos(a) * 0.17; b.z += Math.sin(a) * 0.17; M.push(b, 0.78, 0.7); } if ((b.x - t.X[k]) * Math.cos(a) - (b.z - t.Z[k]) * Math.sin(a) > 0.5) through = false; if (!through) shut++; } assert.ok(all && shut / all > 0.8, `${id}: ${shut} of ${all}`); } void RIDE;
});
test('the Christmas singers stand clear of the way in', () => { const A = ACTS.find((q) => q.season); assert.ok(A); for (const [, a, b, c, d] of [...PASSAGES, [8, 4, 310, 4, 250]]) for (let i = 0; i <= 20; i++) assert.ok(hyp(a * K + ((c - a) * K * i) / 20 - A.x, b * K + ((d - b) * K * i) / 20 - A.z) > 18, 'they are in the way'); assert.ok(F(A.x, A.z)); });
test('a bank of rocks that curves round a river is not drawn as one hill over it', () => { assert.ok(bent([[0, 0], [20, 0], [20, 20], [0, 20], [0, 17], [17, 17], [17, 3], [0, 3]], [12, 10])); assert.ok(!bent([[0, 0], [20, 0], [20, 20], [0, 20]], [10, 10])); });
