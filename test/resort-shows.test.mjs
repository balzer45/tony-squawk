// The shows of the resort: the timetable, the ways they go, the street acts and the places you can climb.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { K, makeMap } from '../src/resort/map.js';
import { BARE, gates } from '../src/resort/icons.js';
import { RIDES, layTracks } from '../src/resort/rides.js';
import { RIDE_TUNES } from '../src/resort/music.js';
import { SPOTS, banks, clear } from '../src/resort/resort.js';
import { flood } from '../src/resort/reach.js';
import { DAY, FLOATS_BY, GAP, JETS, PARTS, ROUTE, SHELLS, SHOWS, dim, floatAt, jet, nightOf, offRoute, showOn, startShow } from '../src/resort/shows.js';
import { PARADE } from '../src/resort/showSet.js';
import { ACTS, COME, GO, LEN, WIDE, actOn, callFor, castAt, listeners, makeRoom, placeOf, wordsOf } from '../src/resort/popups.js';
import { STEPS } from '../src/resort/popupSet.js';
import { KINDS, shape } from '../src/resort/figures.js';
import { DECKS, SITES, blockSites, deckAt } from '../src/resort/climb.js';
import { makeRng } from '../src/core/rng.js';
import { setSeason } from '../src/core/season.js';

const M = makeMap(JSON.parse(readFileSync(new URL('../data/resort.json', import.meta.url))), BARE); gates(M); const T = layTracks(M); banks(M, T.railroad); blockSites(M);
const reach = flood(M, SPOTS[0][1] * K, SPOTS[0][2] * K), walk = (x, z, far = 2) => { const [a, b] = reach.near(x, z); return Math.hypot(a - x, b - z) < far; };

test('the parade has a clear way, and no float drives into another', () => {
  for (const [x, z] of ROUTE.slice(12, -12)) { assert.ok(!M.high(x, z), `a wall at ${x / K}, ${z / K}`); assert.ok(!M.wet(x, z)); }
  for (const id in FLOATS_BY) for (const k of FLOATS_BY[id]) assert.ok(PARADE[k], k);
  const S = SHOWS[0]; for (let t = 0; t < S.len; t += 7) for (let n = 1; n < 8; n++) { const a = floatAt(S, n - 1, t, {}), b = floatAt(S, n, t, {}); if (a && b) assert.ok(Math.abs(a.d - b.d - GAP) < 1e-6 && Math.hypot(a.x - b.x, a.z - b.z) > 12); }
  assert.equal(floatAt(S, 7, S.len + 1, {}), null);
});
test('shows never overlap, the dark ones are in the dark, and a wish comes first', () => {
  for (const [i, o] of SHOWS.entries()) { assert.ok(RIDE_TUNES[o.tune], o.tune); assert.ok(o.at + o.len < (SHOWS[i + 1]?.at ?? DAY) - 30, o.id); if (o.dark) assert.ok(nightOf(o.at) === 1 && nightOf(o.at + o.len) === 1, o.id); const [x, z] = clear(M, o.from[0] * K, o.from[1] * K); assert.ok(walk(x, z), o.id); }
  const s = { time: 500, hour: 'auto' }; dim(s, 1 / 60); assert.equal(s.dark, 0); startShow(s, 'sky'); assert.equal(showOn(s).show.id, 'sky'); let was = s.dark; for (let i = 0; i < 60 * 12; i++) { s.time += 1 / 60; dim(s, 1 / 60); assert.ok(Math.abs(s.dark - was) < 0.01); was = s.dark; } assert.equal(s.dark, 1);
  s.hour = 'day'; s.cue = null; s.time = SHOWS[3].at + 5; assert.equal(showOn(s), null);
  for (const id of ['river', 'lagoon']) for (let q = 0; q < JETS[id]; q++) for (let t = 0; t < 150; t += 9) { const o = {}; jet(id, q, t, 150, o); assert.ok(Object.values(o).every(Number.isFinite)); } for (const q of SHELLS) assert.ok(Number.isFinite(q.x + q.y + q.z + q.t)); assert.ok(PARTS > 3);
});
test('every street act has costumes, a tune, a clear stage you can walk to, and enough to say', () => {
  setSeason(true); const seen = new Set(), rng = makeRng('T');
  for (const A of ACTS) {
    assert.ok(!seen.has(A.id) && RIDE_TUNES[A.tune], A.id); seen.add(A.id); for (const [k, , , how] of A.cast) { assert.ok(KINDS[k], k); assert.ok(STEPS[how], how); const g = shape(k); assert.ok(g.attributes.position.array.every(Number.isFinite), k); } for (const [k] of A.props ?? []) { assert.ok(KINDS[k], k); shape(k); }
    const { x, z } = placeOf(A, 0, 7, {}); assert.ok(walk(x, z, 3), `${A.id} cannot be reached`);
    for (const m of A.cast) for (let t = 0; t < LEN; t += 9) { const p = castAt(A, m, t, {}); assert.ok(!M.high(p.x, p.z) && !M.wet(p.x, p.z), `${A.id} stands in a wall`); assert.ok((offRoute(p.x, p.z)?.far ?? 9) > 3.2 || A.hush.includes('parade'), `${A.id} stands in the parade`); }
    for (const R of RIDES) for (const [a, b] of R.gates) assert.ok(Math.hypot(a * K - A.x, b * K - A.z) > 12, `${A.id} blocks ${R.id}`);
    A.says.forEach(([t, w], i) => { assert.ok(t + 2 < LEN); if (i) assert.ok(t - A.says[i - 1][0] >= 2.4 + A.says[i - 1][1].length * 0.045, `${A.id}: no time to read "${A.says[i - 1][1]}"`); assert.equal(wordsOf(A, t + 1), w); });
    assert.ok(listeners(A, () => true, rng).length > 6);
  }
  for (const A of ACTS) for (const B of ACTS) if (A !== B) assert.ok(Math.hypot(A.x - B.x, A.z - B.z) > 24, `${A.id} and ${B.id}`);
  setSeason(null);
});
test('street acts come and go, come when called, and keep quiet for the big shows', () => {
  setSeason(false); const s = { time: 0, hour: 'day' }; assert.equal(actOn(s, ACTS.find((a) => a.season)), null); setSeason(true);
  for (const A of ACTS) { let was = null, on = 0; for (s.time = 3000; s.time < 3400; s.time += 0.5) { const t = actOn(s, A); if (t !== null) { on++; assert.ok(t >= -COME && t < LEN + GO); if (was === null && !showOn(s) && s.time > 3000) assert.ok(t < -COME + 1 || A.hush.length, `${A.id} pops up out of nowhere`); } was = t; } assert.ok(on > 80, A.id); }
  const A = ACTS[0]; s.time = 5000; while (actOn(s, A) !== null) s.time++; callFor(s, A.id); assert.equal(actOn(s, A), -COME); let was = -COME; for (let i = 0; i < 400; i++) { s.time += 0.5; const t = actOn(s, A); if (t !== null && was !== null) assert.ok(t > was); was = t; }
  const p = placeOf(A, A.cast[0][1], A.cast[0][2], {}), b = { x: p.x + 0.1, z: p.z, y: 0 }; s.birds = [b]; s.encore = { id: A.id, at: s.time - 10 }; makeRoom(s); assert.ok(Math.hypot(b.x - p.x, b.z - p.z) > 1.4); assert.ok(Object.keys(WIDE).every((k) => KINDS[k])); setSeason(null);
});
test('the treehouse and the trail can be climbed from the ground to the top', () => {
  for (const S of SITES) { const D = DECKS[S.id], X = S.x * K, Z = S.z * K; assert.ok(walk(X + D.ways[0][0], Z + D.ways[0][1], 6), `${S.id} starts nowhere`);
    let L = [[D.ways[0][0], D.ways[0][1], 0]]; const seen = new Set(); let top = 0; while (L.length) { const [x, z, y] = L.pop(), k = `${Math.round(x * 2)}/${Math.round(z * 2)}/${Math.round(y)}`; if (seen.has(k)) continue; seen.add(k); top = Math.max(top, y); for (const [a, b] of [[0.5, 0], [-0.5, 0], [0, 0.5], [0, -0.5]]) { const h = deckAt(X + x + a, Z + z + b, y); if (h !== null && h > y - 0.7) L.push([x + a, z + b, h]); } }
    const high = Math.max(...D.discs.map((d) => d[3])); assert.ok(top >= high - 0.1, `${S.id}: ${top} of ${high}`); for (const [x, z, , y] of D.discs) assert.ok([...seen].some((k) => { const [a, b, c] = k.split('/').map(Number); return Math.hypot(a / 2 - x, b / 2 - z) < 3 && Math.abs(c - y) < 1; }), `${S.id} ${y}`); }
});

test('Flockland starts walking immediately and can create the show lights', async () => {
  const { beams } = await import('../src/resort/showSet.js'), { startReel } = await import('../src/party/reel.js');
  const s = { id: 'resort', game: {}, films: true, birds: [{}] };
  startReel(s); assert.equal(s.cine, null);
  const m = beams(14);
  assert.ok(m.isInstancedMesh); assert.equal(m.count, 14); assert.equal(m.instanceColor.count, 14);
  assert.equal(m.visible, false); m.geometry.dispose(); m.material.dispose(); m.dispose();
});
