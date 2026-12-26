// The resort: the map, the tracks, the rides and walking about. No drawing.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PartySim } from '../src/party/PartySim.js';
import { K, makeMap } from '../src/resort/map.js';
import { BARE, gates } from '../src/resort/icons.js';
import { RESORT, SPOTS, clear, leave, sit } from '../src/resort/resort.js';
import { FLAG, RIDE, RIDES, raceAt, boarding, carAt, layTracks, seatAt, seatsOf, waitFor } from '../src/resort/rides.js';
import { LANDS } from '../src/resort/lands.js';
import { LAND_TUNES, RIDE_TUNES, pitch } from '../src/resort/music.js';
import { flood } from '../src/resort/reach.js';
import { aimAt, roomOf, targetsOf } from '../src/resort/halls.js';
import { FRONTS, ROOMS } from '../src/resort/scenes.js';
import { STAGES } from '../src/resort/theatre.js';
import { OUTSIDE, roomKit } from '../src/resort/hallSet.js';
import { Cast, KINDS, shape } from '../src/resort/figures.js';
import { GEO } from '../src/hangout/bricks.js';
import { FLOATS, FLOAT_LOOK } from '../src/resort/floats.js';
const D = JSON.parse(readFileSync(new URL('../data/resort.json', import.meta.url))), M = makeMap(D, BARE); gates(M); const T = layTracks(M), hyp = Math.hypot, idle = { mx: 0, my: 0, ax: 0, ay: 0 };
const start = (n = 1, from = 0) => new PartySim('resort', Array.from({ length: n }, (_, i) => ({ name: `P${i + 1}`, human: i })), { game: RESORT, extra: { map: M, from }, seed: 'T' });

test('the map credits its makers and names nothing that is not ours', () => {
  assert.match(JSON.stringify(D.about), /OpenStreetMap/); assert.match(JSON.stringify(D.about), /Open Database Licen[cs]e|ODbL/); const dir = new URL('../src/resort/', import.meta.url);
  for (const f of readdirSync(dir)) assert.doesNotMatch(readFileSync(new URL(f, dir), 'utf8'), /disney|mickey|pixar|matterhorn|space mountain|star wars|small world|incredicoaster|mad tea party|dumbo/i, f);
});
test('you can walk from the front gates to every ride and every place on the list', () => {
  const F = flood(M, SPOTS[0][1] * K, SPOTS[0][2] * K); for (const R of RIDES) for (const [x, z] of R.gates) { const [a, c] = F.near(x * K, z * K); assert.ok(hyp(a - x * K, c - z * K) < 3, `${R.id} is out of reach`); }
  for (const [name, x, z] of SPOTS) { const p = clear(M, x * K, z * K), [a, c] = F.near(...p); assert.ok(hyp(a - p[0], c - p[1]) < 3, `${name} is out of reach`); assert.ok(!M.wet(...p) && !M.high(...p), `${name} is wet or in a wall`); }
});
test('every track is smooth, closed and rideable, and trains on it never touch', () => {
  for (const R of RIDES) { if (R.run !== 'track') continue; const t = T[R.id]; assert.ok(t.lap > 20 && t.lap < 900, `${R.id} takes ${t.lap}`); for (let k = 0; k < t.N; k++) assert.ok(Number.isFinite(t.X[k] + t.Y[k] + t.Z[k]), `${R.id} has a hole`);
    const a = {}, b = {}; for (let time = 0; time < t.lap; time += 0.25) for (let v = 0; v < R.trains; v++) { carAt(R, T, time, v, 0, a); carAt(R, T, time + 1 / 60, v, 0, b); assert.ok(hyp(a.x - b.x, a.y - b.y, a.z - b.z) < 1.2, `${R.id} jumps at ${time}`); if (R.id === 'streetcar') continue; carAt(R, T, time, (v + 1) % R.trains, 0, b); if (R.trains > 1) assert.ok(hyp(a.x - b.x, a.y - b.y, a.z - b.z) > 2.2, `${R.id}: two trains in one place at ${time}`); } }
});
test('something comes to every gate, and nobody waits forever', () => { for (const R of RIDES) R.gates.forEach((_, g) => { let worst = 0; for (let time = 0; time < 400; time += 7) worst = Math.max(worst, waitFor(R, T, time, g)); assert.ok(worst < 130, `${R.id} gate ${g}: ${worst} s`); }); });
test('ride everything: get on at the gate, go somewhere, and get off at a place you can stand', () => {
  for (const R of RIDES) { const s = start(), b = s.birds[0], [x, z] = R.gates[0]; s.spawnAt(b, x * K, z * K, 0); s.time += Math.max(0, waitFor(R, T, s.time, 0) - 1); let n = 0; while (!b.ride && n++ < 60 * 20) s.step([{ ...idle, sq: n % 20 === 1 }]); assert.equal(b.ride?.id, R.id, `${R.id} did not let anybody on`);
    let far = 0, top = 0; const a = [b.x, b.z]; for (let i = 0; i < 60 * 25; i++) { s.step([idle]); far = Math.max(far, hyp(b.x - a[0], b.z - a[1])); top = Math.max(top, b.fast); if (!b.ride) break; } assert.ok(far > 4, `${R.id} went nowhere`); assert.ok(top < 60, `${R.id} goes ${top}`); if (b.ride) leave(s, b); assert.equal(b.ride, null); s.step([idle]); assert.ok(!M.high(b.x, b.z), `${R.id} put its rider in a wall`); }
});
test('four friends sit in four seats of the same train', () => { const s = start(4), R = RIDE.pier; for (const b of s.birds) assert.ok(sit(s, b, R, 'all')); const seats = s.birds.map((b) => b.ride.n); assert.equal(new Set(seats).size, 4); const vs = new Set(seats.map((n) => seatsOf(R)[n][0])); assert.equal(vs.size, 1); const p = {}; for (const b of s.birds) { seatAt(R, T, s.time, b.ride.n, p); assert.ok(Number.isFinite(p.x + p.y + p.z)); } assert.ok(boarding(RIDE.wheel, T, 40, 0)); });
test('walk for a minute in circles: never inside a building', () => { const s = start(1, 1), b = s.birds[0]; for (let i = 0; i < 3600; i++) { s.step([{ ...idle, mx: Math.sin(i / 97), my: 1, jump: i % 140 === 0, sprint: i % 900 > 450 }]); if (b.y < 1) assert.ok(M.high(b.x, b.z) < 2.5 || M.push({ x: b.x, z: b.z, y: b.y }, 0.1, 0) >= 0, 'stuck in a wall'); assert.ok(Number.isFinite(b.x + b.y + b.z)); } });
test('every ride has a tune, every land has a name and a tune, and every tune fits its bars', () => { for (const R of RIDES) assert.ok(RIDE_TUNES[R.tune], `${R.id}: ${R.tune}`); for (const [id] of D.lands) assert.ok(LANDS[id]?.[0] && RIDE_TUNES[LAND_TUNES[id]], id); for (const [k, t] of Object.entries(RIDE_TUNES)) { assert.equal(t.lead.length, t.chords.length * t.wide * 2, k); for (const n of t.lead) if (n !== null) assert.ok(pitch(t, n) > 60 && pitch(t, n) < 3000, `${k}: ${n}`); } });

test('every ride indoors has a front, a car and a set in every room, and nothing stands on the track', () => {
  for (const k in KINDS) assert.ok(shape(k).attributes.position.array.every(Number.isFinite), k); for (const k in FLOATS) assert.ok(FLOATS[k]().attributes.position.count > 100, k);
  for (const R of RIDES) { if (!R.hall) continue; if (R.stage) { let n = 0; const C = new Cast(), bad = (g, c, ...a) => { assert.ok(GEO[g], g); assert.ok(a.slice(0, 6).every((v) => v === undefined || Number.isFinite(v)), `${R.id} ${g} ${a}`); n++; }, act = (k, x, y, z, o) => C.add(k, x, y, z, o), S = STAGES[R.stage]; S.set(bad, act, bad, { at() {}, put: bad, act }); assert.ok(n > 80 && C.all > 2, R.id); assert.ok(FRONTS[R.id] && KINDS[FRONTS[R.id].pet], R.id); S.lines.forEach((l, i) => assert.ok(l[0] < R.ride && (!i || l[0] >= S.lines[i - 1][0] + 2.6 + S.lines[i - 1][1].length * 0.05), `${R.id}: ${l[1]}`)); continue; } if (R.hall.shaft) { const E = new Cast(); for (const r of ROOMS[R.id]) { let n = 0; r.set((g, c, ...a) => { assert.ok(GEO[g], g); assert.ok(a.every(Number.isFinite), g); n++; }, (kind, x, y, z, o) => E.add(kind, x, y, z, o)); assert.ok(n > 8 || E.all > 3, `${R.id} ${r.y}`); } continue; } const F = FRONTS[R.id]; assert.ok(F && KINDS[F.pet], R.id); assert.ok([FLOAT_LOOK[R.id]].flat().every((k) => FLOATS[k]), R.id); assert.equal(ROOMS[R.id].length, R.hall.rooms, R.id); assert.ok(!R.shoot || F.targets.every((k) => KINDS[k]));
    ROOMS[R.id].forEach((r, i) => { let n = 0; const B = { put(s, c, ...a) { assert.ok(GEO[s], `${R.id} ${i}: ${s}`); assert.ok(a.slice(0, 6).every(Number.isFinite), `${R.id} ${i}: ${s} ${a}`); n++; return B; } }, C = new Cast(); r.set(roomKit(R, T[R.id], i, B, C)); assert.ok(n + C.all * 5 > 45, `${R.id} room ${i} is bare: ${n} and ${C.all}`); }); }
});
test('the beasts on the banks keep clear of the boats', () => { for (const [kind, ride, x, z] of OUTSIDE) { assert.ok(KINDS[kind], kind); const t = T[ride]; for (let k = 0; k < t.N; k++) assert.ok(hyp(t.X[k] - x * K, t.Z[k] - z * K) > (ride === 'river' ? 9 : 5), `${kind} at ${x}, ${z}`); } });
test('the big boats and the canoes never meet', () => { const a = {}, b = {}; assert.ok(Math.abs(T.river.lap - T.canoes.lap) < 0.05); for (let t = 0; t < T.river.lap; t += 0.5) for (const v of [0, 1]) for (const w of [0, 1]) { carAt(RIDE.river, T, t, v, 0, a); carAt(RIDE.canoes, T, t, w, 0, b); assert.ok(hyp(a.x - b.x, a.z - b.z) > 21, `at ${t}`); } });
test('blasters hit what you look at and count it', () => {
  for (const R of RIDES.filter((r) => r.shoot)) { const s = start(), b = s.birds[0]; assert.ok(sit(s, b, R, 'all')); for (let i = 0; i < 60 * 40; i++) { const L = targetsOf(R), S = s.struck?.[R.id]; let ax = 0, ay = 0; const room = roomOf(R.hall, b.x, b.z), up = 2.1; let best = null, bd = 1e9; if (room >= 0) L.forEach((t, n) => { if (t.i !== room || (S && s.time - S[n] < 4)) return; const yaw = Math.atan2(t.x - b.x, t.z - b.z), d = Math.abs(Math.atan2(Math.sin(yaw - b.view), Math.cos(yaw - b.view))) + hyp(t.x - b.x, t.z - b.z) * 0.02; if (d < bd) { bd = d; best = [t, yaw]; } }); if (best) { const [t, yaw] = best, dy = Math.atan2(Math.sin(yaw - b.view), Math.cos(yaw - b.view)), want = Math.atan2(t.y - b.y - up, hyp(t.x - b.x, t.z - b.z)), have = b.pitch + 0.2 - b.tilt; ax = Math.max(-1, Math.min(1, -dy * 6)); ay = Math.max(-1, Math.min(1, (want - have) * 6)); } s.step([{ ...idle, ax, ay, sq: true }]); if (!b.ride) break; } assert.ok(b.ride?.pts > 800, `${R.id}: ${b.ride?.pts} points`); const t = targetsOf(R)[3]; assert.equal(aimAt(R, t.x - 6, t.y, t.z, Math.PI / 2, 0, () => false), -1); }
});
test('two cars race side by side, never touch, and are level again at the platform', () => {
  const R = RIDE.racers, t = T.racers, a = {}, b = {}, won = [0, 0]; for (let time = 0; time < t.lap * 40; time += 0.2) { carAt(R, T, time, 0, 0, a); carAt(R, T, time, 1, 0, b); assert.ok(hyp(a.x - b.x, a.z - b.z) > 3.2, `they touch at ${time}`); const A = raceAt(R, T, time, 0), B = raceAt(R, T, time, 1); assert.notEqual(A.won, B.won); if (A.f < 0.1) assert.ok(Math.abs(A.lead) < 1e-9); if (Math.abs(A.f - FLAG) < 0.003) { assert.equal(A.lead > B.lead, A.won); won[A.won ? 0 : 1]++; } } assert.ok(won[0] > 3 && won[1] > 3, String(won));
  const s = start(), q = s.birds[0]; s.time = t.lap * 3 + 1; assert.ok(sit(s, q, R, [0])); let said = 0; for (let i = 0; i < 60 * t.lap * 1.2 && q.ride; i++) { q.events.length = 0; s.step([idle]); said += q.events.filter((e) => e.type === 'raced').length; } assert.equal(said, 1);
});
