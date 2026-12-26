// Mingo Kingdom: the park, whole games at every setting, one controller for all, phones, and questions that get harder.
import test from 'node:test';
import assert from 'node:assert/strict';
import { CLOCKS, HUB, PLACES, RING, TRIPS, kingdom as PARK, pinsOf, reach, spotOf } from '../src/party/kingdom.js';
import { LANDS, akin, decks } from '../src/party/quizPool.js';
import { PartySim } from '../src/party/PartySim.js';
import { SETUPS, setupOf } from '../src/party/setups.js';
import { createFolk } from '../src/party/phones.js';
import { PerspectiveCamera, Vector3 } from 'three';
import { barsOf, fitBetween } from '../src/ui/scale.js';
import { meeting, shotOf } from '../src/party/film.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, jump: false, dash: false, fire: false, taps: [] };
const game = (trip, humans = 0, n = 4, seed = 'K') => new PartySim('kingdom', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < humans ? i : -1, mods: {}, look: {}, skill: 0.5 })), { seed, extra: { trip } });
const run = (g, press = () => [], see = () => {}) => { let n = 0; while (g.phase !== 'done' && n++ < 1.5e6) { g.step(press(g)); see(g); g.birds.forEach((b) => { b.events.length = 0; }); g.marks.length = 0; } assert.equal(g.phase, 'done'); return g; };

test('the park: every path leads both ways, all six subjects are near every corner, and any roll goes somewhere', () => {
  for (const p of PLACES) { for (const n of p.next) assert.ok(PLACES[n].next.includes(p.id), `${p.id} ${n}`); for (let d = 1; d <= 6; d++) { const W = reach(p.id, d); assert.ok(W.size >= 2); for (const [end, way] of W) { assert.equal(way.length, d); assert.equal(way.at(-1), end); } } }
  assert.equal(PLACES.filter((p) => p.kind === 'pin').length, 6); for (let l = 0; l < 6; l++) assert.ok(PLACES.filter((p) => p.land === l).length >= 5, `${l}`); assert.ok(reach(0, 6, true).has(HUB), 'the castle needs no exact roll'); assert.equal(PLACES.length, RING + 19);
});
test('every length and level comes to an end, nobody is asked the same thing twice, and the winner has the pins', () => {
  for (const len of Object.keys(TRIPS)) for (const level of ['easy', 'hard', 'tough', 'expert']) for (const set of ['park', 'all']) {
    const asked = new Set(); let last = null; const g = run(game({ len, level, set }, 0, 4, `${len}${level}${set}`), undefined, (s) => { if (s.q && s.q !== last && s.stage === 'ask') { last = s.q; assert.ok(!asked.has(s.q.q), s.q.q);
       asked.add(s.q.q); } }); if (g.winner >= 0) { assert.ok(pinsOf(g.birds[g.winner]) >= TRIPS[len][2]); assert.equal(g.birds[g.winner].rank, 1); } else assert.ok(g.round >= TRIPS[len][4] || (len === 'dash' && g.time >= g.limit));
  }
});
test('more pins, harder questions', () => {
  const hard = [[], []]; for (let k = 0; k < 6; k++) { let last = null; run(game({ len: 'normal', level: 'hard' }, 0, 4, `H${k}`), undefined, (s) => { if (s.stage === 'ask' && s.q !== last) { last = s.q; hard[pinsOf(s.birds[s.turn]) > 3 ? 1 : 0].push(s.q.hard); } }); } const mean = (L) => L.reduce((a, b) => a + b, 0) / L.length; assert.ok(mean(hard[1]) > mean(hard[0]) + 1.5, `${mean(hard[0])} ${mean(hard[1])}`);
  for (const l of ['easy', 'hard', 'tough', 'expert']) for (const d of decks('park', l)) assert.ok(d.length >= 10); assert.equal(LANDS.park.length, 6); assert.equal(LANDS.all.length, 6);
});
test('one controller for everybody: only the bird whose turn it is moves, and the right answers win', () => {
  const g = run(game({ len: 'short', how: 'pass' }, 3, 3), (s) => { const on = s.span - s.left > 0.5 && Math.floor(s.time * 6) % 2 === 0; return [s.stage === 'ask' ? { ...REST, taps: on ? [s.turn === 1 ? s.q.ok : (s.q.ok + 1) % 4] : [] } : { ...REST, jump: on }, REST, REST]; }); assert.equal(g.winner, 1); assert.equal(g.birds[0].right, 0);
});
test('nobody is hurried: without a clock a question waits, and a player who is not on turn cannot answer', () => {
  const g = game({ len: 'short', clock: 'none' }, 2, 2); let n = 0; while (g.stage !== 'ask' && n++ < 20000) g.step([]); assert.equal(g.stage, 'ask'); const t = g.turn; for (let i = 0; i < 60 * 300; i++) g.step([]); assert.equal(g.stage, 'ask'); const other = 1 - t; const inp = [REST, REST]; inp[other] = { ...REST, taps: [g.q.ok] }; g.step(inp); assert.equal(g.stage, 'ask'); inp[other] = REST; inp[t] = { ...REST, taps: [g.q.ok] }; g.step(inp); assert.equal(g.stage, 'tell'); assert.equal(g.birds[t].right, 1); assert.equal(CLOCKS.none[2], 0);
});
test('a whole game from two phones', () => {
  const box = {}, folk = createFolk({ send: (id, t) => { box[id] = JSON.parse(t); }, now: () => 0 }); [1, 2].forEach((id) => folk.hear(id, JSON.stringify({ t: 'hi', key: `phone000${id}`, name: `P${id}` }))); const field = folk.entrants(6), g = new PartySim('kingdom', field.map((e) => ({ ...e, skill: 0.5 })), { seed: 'PH', extra: { trip: { len: 'short' } } }); folk.begin(g); let n = 0, k = {}; const seen = new Set();
  for (let i = 0; i < 400000 && g.phase !== 'done'; i++) { g.step(folk.inputs([], g)); g.birds.forEach((b) => { b.events.length = 0; }); g.marks.length = 0; folk.frame(g, 'play'); for (const id of [1, 2]) { const v = box[id]; if (v?.st === 'tell') { assert.equal(v.ok, g.q?.ok ?? v.ok); if (g.stage === 'tell') assert.equal(v.pick, g.birds[g.turn].pick, 'the red mark is the pick of whoever answered'); } if (!v?.can || k[id] === v.k) continue; if (v.can === 'map' && g.pick !== v.list.length - 1) { const was = g.birds[g.turn].at; assert.equal(v.list.length, g.opts.length); assert.equal(v.plan.length, PLACES.length); v.list.forEach((o, i) => assert.equal(o[2].at(-1), g.opts[i])); folk.hear(id, JSON.stringify({ t: 'do', do: 'cell', v: v.list.length - 1, n: ++n, k: v.k, ms: 0 })); g.step(folk.inputs([], g)); assert.equal(g.stage, 'go', 'choosing is not walking'); assert.equal(g.pick, v.list.length - 1); assert.equal(g.birds[g.turn].at, was); continue; } k[id] = v.k; seen.add(v.can); assert.ok(!(v.can === 'tap' && v.ok >= 0), 'the answer never travels early'); folk.hear(id, JSON.stringify({ t: 'do', do: v.can === 'roll' || v.can === 'map' ? 'buzz' : v.can === 'list' ? 'cell' : 'tap', v: v.can === 'tap' && id === 1 ? g.q.ok : 0, n: ++n, k: v.k, ms: 0 })); } }
  assert.equal(g.phase, 'done'); for (const c of ['roll', 'map', 'tap']) assert.ok(seen.has(c), c); assert.equal(box[1].st, 'over'); assert.ok(g.birds[0].right >= 3); assert.equal(box[1].pins.length, 6);
});
test('its card offers only choices that make sense', () => { const S = SETUPS.kingdom, o = setupOf({}, 'kingdom'); assert.equal(S.rows(o, 1).length, 5); assert.equal(S.rows(o, 2).length, 6); assert.equal(S.rows({ ...o, level: 'expert' }, 1).length, 4); for (const [k] of S.rows(o, 3)) for (const [v] of S.list(o, k, 3)) { const q = { ...o }; S.put(q, k, v); assert.ok(S.ok(q)); } });

test('on the grand tour only the six big dots and the castle give pins', () => {
  const won = new Set(); let ends = 0; for (let n = 0; n < 4; n++) { let had = null; const g = run(game({ len: 'long' }, 0, 4, `BIG${n}`), undefined, (s) => { const now = s.birds.map(pinsOf); if (had) s.birds.forEach((b, i) => { if (now[i] > had[i]) won.add(PLACES[b.at].kind); }); had = now; }); if (g.birds.some((b) => pinsOf(b) === 6)) ends++; }
  assert.ok(won.has('pin') && [...won].every((k) => k === 'pin' || k === 'castle'), [...won].join()); assert.ok(ends >= 3, `${ends} of 4 games got somebody all six`);
});

test('six birds on the longest walk never hear a question twice, and hardly ever the same answer', () => {
  for (const [level, set] of [['expert', 'park'], ['easy', 'park'], ['tough', 'all']]) { const asked = []; let last = null, twins = 0; run(game({ len: 'long', level, set }, 0, 6, `SIX${level}`), undefined, (s) => { if (s.q && s.q !== last && s.stage === 'ask') { last = s.q; const row = [s.q.q, s.q.four[s.q.ok]]; assert.ok(!asked.some((r) => r[0] === row[0]), row[0]); if (asked.length < 120 && asked.some((r) => akin(r, row))) twins++; asked.push(row); } }); assert.ok(asked.length > 60); assert.ok(twins <= 2, `${level}: ${twins}`); }
});

test('no camera goes through the castle or the corners, and the bird it is about is in plain view', () => {
  const S = PARK.solids, free = (p, l, what) => { for (let i = 0; i <= 40; i++) { const k = i / 40, at = p.map((v, j) => v + (l[j] - v) * k); for (const [x, z, r, h] of S) assert.ok(at[1] > h || Math.hypot(at[0] - x, at[2] - z) > r - 0.01, `${what}: ${at.map((v) => v.toFixed(1))}`); } }, near = (p, what) => { for (const [x, z, r, h] of S) assert.ok(p[1] > h || Math.hypot(p[0] - x, p[2] - z) > r + 0.4, what); };
  for (let n = 1; n <= 6; n++) {
    const s = new PartySim('kingdom', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, mods: {}, look: {}, skill: 0.5 })), { seed: `CAM${n}`, extra: { trip: { len: 'short' }, film: true } }); s.film = true; s.phase = 'play'; s.stage = 'hello'; s.span = 11.5;
    for (let t = 0; t <= 11.5; t += 0.05) { s.left = s.span - t; const c = shotOf(s, s.birds), m = meeting(s); near(c.p, `${n} birds, ${t.toFixed(2)}`); if (m) free(c.p, c.l, `meeting ${m.i} of ${n}`); }
    for (const b of s.birds) assert.ok(b.z < 0, 'nobody starts behind the castle');
    for (const p of PLACES) { s.phase = 'done'; s.birds.forEach((b, i) => { b.at = i ? HUB : p.id; Object.assign(b, spotOf(s, b)); b.rank = i + 1; b.psi = p.id === HUB && !i ? Math.atan2(b.x, b.z) : Math.PI; }); delete s.bow; delete s.bowed; const t0 = s.time; for (let k = 0; k < 24; k++) { s.time = t0 + k * 0.5; const c = shotOf(s, s.birds); near(c.p, `winner on ${p.id}`); free(c.p, c.l, `winner on ${p.id}`); } assert.ok(s.bowed, `a free view of space ${p.id}`); }
  }
});
test('the whole park lies between the bars, at every size of the text', () => {
  for (const [w, h] of [[1200, 760], [1680, 945], [1024, 768], [2100, 900]]) for (const size of [0.85, 1, 1.2]) {
    const cam = new PerspectiveCamera(PARK.camera.fov, w / h, 0.1, 500), far = Math.max(1, 1.5 / (w / h)), bars = barsOf(w, h, size, PARK.bars); cam.position.set(0, PARK.camera.y * far, -PARK.camera.z * far); cam.lookAt(0, 0, PARK.camera.at); fitBetween(cam, bars); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); assert.ok(Math.abs(cam.projectionMatrix.elements[5] / cam.projectionMatrix.elements[0] - w / h) < 1e-6, 'nothing is stretched');
    for (const p of PLACES) for (const [dx, dz] of [[1.6, 0], [-1.6, 0], [0, 1.6], [0, -1.6]]) { const v = new Vector3(p.x + dx, 0, p.z + dz).project(cam), y = (1 - v.y) / 2; assert.ok(Math.abs(v.x) < 1 && y > bars[0] && y < 1 - bars[1], `${w}x${h} at ${size}: space ${p.id} at ${y.toFixed(3)}`); }
  }
});
test('the castle gives the pin of the subject you pick, on every kind of trip, and says so', () => {
  for (const len of Object.keys(TRIPS)) for (let land = 0; land < 6; land++) {
    const g = game({ len, clock: 'none' }, 1, 1, `C${len}${land}`), b = g.birds[0]; let n = 0; while (g.stage !== 'roll' && n++ < 20000) g.step([]); b.at = 36; const p = PLACES[36]; b.x = p.x; b.z = p.z; g.way = [37, 38, HUB]; g.stage = 'walk'; g.left = g.span = 20;
    while (g.stage === 'walk' && n++ < 20000) g.step([]); assert.equal(g.stage, 'subject', len); assert.match(PARK.view(g, b).list[land][0], /for a pin/); PARK.phone(g, b, { n: 1, k: g.no, do: 'cell', v: land }); assert.equal(g.stage, 'ask'); assert.ok(g.q.pin, `${len}: the question counts for a pin`); PARK.phone(g, b, { n: 2, k: g.no, do: 'tap', v: g.q.ok }); assert.equal(b.pins[land], true, len); assert.equal(pinsOf(b), 1);
  }
});
