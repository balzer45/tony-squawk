// Two computers must draw the same road from the same code, even when their browsers disagree about the last digit of Math.sin. Once they did not: in a LAN race everybody
// vanished for one player, who ran the wrong way round a road that started somewhere else.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { generateTrack } from '../src/track/TrackGenerator.js';
import { genFor, lendRoad, packRoad, parseCode, roadMark, trackFromCode } from '../src/track/library.js';
import { planWonders } from '../src/track/wonders.js';
import { planWar } from '../src/track/war.js';
import { PartySim } from '../src/party/PartySim.js';
import { BIOMES } from '../src/core/data.js';
import { Math as Steady } from '../src/core/steady.js';

const build = (code) => { const p = parseCode(code), t = generateTrack(p.seed, { ...genFor(p.biome, p.layout), rally: p.rally }); t.biome = p.biome; planWonders(t, p.biome, { play: true }); if (p.biome === 'war') planWar(t, { play: true }); return t; };
/** Another computer: every one of these answers may be off by the last digit. */
function elsewhere(run) {
  const was = {}, f = new Float64Array(1), u = new BigInt64Array(f.buffer); let k = 0;
  for (const m of ['sin', 'cos', 'tan', 'pow', 'hypot', 'atan', 'atan2', 'exp', 'log', 'tanh']) { const o = (was[m] = Math[m]); Math[m] = (...x) => { const v = o(...x); if (!v || !Number.isFinite(v) || Number.isInteger(v)) return v; f[0] = v; u[0] += BigInt((k++ % 3) - 1); return f[0]; }; }
  try { return run(); } finally { Object.assign(Math, was); }
}

test('the same code draws the same road on a computer whose maths differs in the last digit', () => {
  const codes = Object.keys(BIOMES).flatMap((b) => ['PINK-LAGOON-102', 'PINK-LAGOON-108', 'PINK-LAGOON-111', 'TWIN-1/RALLY', 'TWIN-2/40S'].map((s) => `${b.toUpperCase()}/${s}`)), here = codes.map((c) => roadMark(build(c))), there = elsewhere(() => codes.map((c) => roadMark(build(c))));
  assert.deepEqual(there, here);
});
test('the islands and golf courses are the same there too', () => {
  const look = (id) => { const s = new PartySim(id, Array.from({ length: 4 }, (_, i) => ({ key: `k${i}`, name: `B${i}`, human: -1 })), { seed: 'TWIN' }); return JSON.stringify([s.isle ?? s.map ?? s.holes ?? s.round ?? s.list ?? s.game.map, s.birds.map((b) => [b.x, b.z])], (k, v) => (typeof v === 'number' ? Math.round(v * 100) / 100 : ArrayBuffer.isView(v) ? Array.from(v) : v)); };
  for (const id of ['royale', 'golf', 'longShot', 'decathlon']) assert.equal(elsewhere(() => look(id)), look(id), id);
});
test('files that build worlds stay away from the maths that differs', () => {
  for (const f of ['track/TrackGenerator', 'track/wonders', 'track/moments', 'track/war', 'track/shortcut', 'party/isle', 'party/golfCourse', 'party/longshot']) { const s = readFileSync(new URL(`../src/${f}.js`, import.meta.url), 'utf8'); assert.match(s, /import \{ Math(, sq)? \} from '\.\.\/core\/steady\.js'/, f); assert.doesNotMatch(s.replace(/\/\*\*/g, ''), /\*\*/, `${f}: ** is not the same everywhere, use sq() or Math.pow`); }
});
test('the steady maths is right to the last few digits', () => {
  for (let i = 0; i < 4000; i++) { const x = (i - 2000) * 0.0371, y = Math.cos(i) * 9; for (const [k, ...v] of [['sin', x], ['cos', x], ['tan', y / 9], ['atan', x], ['atan2', x, y], ['exp', y], ['log', i + 0.3], ['hypot', x, y], ['pow', i * 0.01 + 0.1, y / 4], ['tanh', y]]) { const a = Steady[k](...v), b = Math[k](...v); assert.ok(Math.abs(a - b) <= 1e-13 * Math.max(1, Math.abs(b)), `${k}(${v}) ${a} ${b}`); } }
  assert.equal(Steady.atan2(0, -1), Math.PI); assert.equal(Steady.atan2(-1, 0), -Math.PI / 2); assert.equal(Steady.pow(3, 2), 9); assert.equal(Steady.max(1, 2), 2);
});
test('a road the host lends arrives whole', () => {
  for (const c of ['SALT/LENT', 'WAR/LENT', 'FIRE/LENT/RALLY']) { const own = trackFromCode(c), got = lendRoad(c, packRoad(own)); assert.deepEqual(got, own); assert.equal(roadMark(got), roadMark(own)); assert.equal(trackFromCode(c), got); assert.ok(packRoad(own).length < 1 << 20); }
});
