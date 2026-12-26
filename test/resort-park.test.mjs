// What the park sounds like: songs for every land, every line and every street show, and which of them you hear where.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { K, makeMap } from '../src/resort/map.js';
import { BARE } from '../src/resort/icons.js';
import { RIDES } from '../src/resort/rides.js';
import { ACTS } from '../src/resort/popups.js';
import { SHOWS } from '../src/resort/shows.js';
import { LAND_BEDS, LAND_SONGS, ParkRadio, bedOf, heardBy, landsAt, together } from '../src/resort/park.js';
const dir = new URL('../data/park/', import.meta.url), have = JSON.parse(readFileSync(new URL('list.json', dir))), M = makeMap(JSON.parse(readFileSync(new URL('../data/resort.json', import.meta.url))), BARE), fx = new Set(JSON.parse(readFileSync(new URL('../data/fx/list.json', import.meta.url))));
const node = () => { const N = { gain: at(), frequency: at(), pan: at(), connect: (q) => q ?? N, disconnect() {} }; return N; }, at = () => ({ value: 0, to: [], setTargetAtTime(v) { this.value = v; this.to.push(v); } });
const radio = () => { const ctx = { currentTime: 0, state: 'running', createGain: node, createBiquadFilter: node, createStereoPanner: node, createMediaElementSource: node }, made = []; const R = new ParkRadio({ ctx, lanes: { music: node() }, voices: [] }, { rand: () => 0, open: async (f) => f, make: (f) => { const e = { f, paused: true, currentTime: 0, on: {}, addEventListener(k, g) { this.on[k] = g; }, play() { this.paused = false; return Promise.resolve(); }, pause() { this.paused = true; } }; made.push(e); return e; } }); R.have = have; R.ready = true; return { R, ctx, made }; }, soon = () => new Promise((r) => setTimeout(r, 1));

test('every song on the list is there, and nothing else, with a name of our own', () => {
  const files = readdirSync(dir).filter((f) => f.endsWith('.mp3')).map((f) => f.slice(0, -4)).sort(); assert.deepEqual(files, Object.keys(have).sort()); const names = new Set();
  for (const [id, [secs, title]] of Object.entries(have)) { assert.ok(secs > 15 && secs < 400, `${id}: ${secs}`); assert.ok(title.length > 2 && !names.has(title), `${id}: ${title}`); names.add(title); assert.doesNotMatch(title, /disney|mickey|pixar|matterhorn|star wars|small world|yo ho|pirate'?s life|grim grinning|zip-a-dee|tiki room|dapper/i); }
});
test('every land has songs that take turns and a sound of its own underneath', () => {
  const { R } = radio(); for (const l of M.lands) { const s = LAND_SONGS[l.id]; assert.ok(s, l.id); assert.ok(R.takes({ id: `land:${s}`, key: s, songs: s }).length >= 2, l.id); assert.ok(fx.has(LAND_BEDS[l.id]) && fx.has(bedOf(l.id, 1)), `${l.id} has no background`); }
});
test('every ride, street show and big show plays a recording', () => { const { R } = radio(); for (const q of RIDES) if (q.tune) assert.ok(R.takes({ id: q.id, key: q.tune }).length, `ride ${q.id}`); for (const A of ACTS) assert.ok(R.takes({ id: A.id, key: A.tune, act: true }).length >= 1, `act ${A.id}`); for (const s of SHOWS) if (s.tune) assert.ok(R.takes({ id: s.id, key: s.tune }).length, `show ${s.id}`); });
test('a song grows as you come closer and fades into the next land', () => {
  const s = { time: 50, map: M, birds: [], tracks: {} }, hear = (x, z) => heardBy(s, { x: x * K, z: z * K, ride: null }, { K, lands: landsAt(M, x * K, z * K) }), land = (L, k) => L.find((q) => q.id === `land:${k}`)?.vol ?? 0; assert.ok(land(hear(4, 120), 'street') > 0.1); assert.equal(land(hear(4, 120), 'jungle'), 0);
  const A = [], g = RIDES.find((R) => R.id === 'horses').gates[0]; for (const d of [6, 14, 24]) A.push(hear(g[0], g[1] + d).find((q) => q.id.startsWith('ride:') && q.key === 'organ')?.vol ?? 0); assert.ok(A[0] > A[2], A.join()); const two = together([[{ id: 'a', vol: 0.2 }], [{ id: 'a', vol: 0.5 }, { id: 'b', vol: 0.1 }]]); assert.equal(two.find((q) => q.id === 'a').vol, 0.5);
});
test('the radio fades out what you leave, goes on where it was, and starts the next song at the end', async () => {
  const { R, ctx, made } = radio(), q = { id: 'land:street', key: 'street', songs: 'street', vol: 0.5 }; const go = (L, n = 1) => { for (let i = 0; i < n; i++) { ctx.currentTime += 0.1; R.frame(L, true, {}); } }; go([q]); await soon(); go([q], 8); assert.equal(made.length, 1); assert.equal(made[0].paused, false); made[0].currentTime = 12;
  go([], 1); assert.equal(R.on.get('land:street').vol.gain.value, 0); go([], 40); assert.equal(R.on.size, 0); assert.equal(made[0].paused, true); go([q]); await soon(); go([q], 8); assert.equal(made[1].f, made[0].f); assert.equal(made[1].currentTime, 12);
  made[1].on.ended(); await soon(); go([q], 8); assert.notEqual(made[2].f, made[1].f); R.stop(); assert.equal(R.on.size, 0);
});
test('all park music runs through the lane that makes room for voices', () => { const src = readFileSync(new URL('../src/resort/park.js', import.meta.url), 'utf8'); assert.match(src, /connect\(this\.audio\.lanes\.music\)/); assert.doesNotMatch(src, /hush\(/); assert.ok(existsSync(new URL('../tools/parkmusic.py', import.meta.url))); });
