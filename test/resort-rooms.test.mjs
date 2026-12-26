// The insides of the resort: every door, every room, every piece of furniture and everything you can pick up.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PartySim } from '../src/party/PartySim.js';
import { K, makeMap } from '../src/resort/map.js';
import { BARE, gates } from '../src/resort/icons.js';
import { RESORT, SPOTS, inRoom } from '../src/resort/resort.js';
import { flood } from '../src/resort/reach.js';
import { FIX, GOODS } from '../src/resort/fixtures.js';
import { KIND_OF, SAYS } from '../src/resort/roomKinds.js';
import { doorstep, enter, keepers, label, layout, lightAt, makeRooms, offer, roomOf, stateOf } from '../src/resort/rooms.js';
import { SHELF, WARES } from '../src/resort/wares.js';
import { roomTune } from '../src/resort/roomSound.js';
import { RIDE_TUNES } from '../src/resort/music.js';
import { builder, coat } from '../src/resort/roomSet.js';
import { GEO } from '../src/hangout/bricks.js';
import { KINDS } from '../src/resort/figures.js';
import '../src/resort/players.js';
const read = (f) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url))), M = makeMap(read('resort.json'), BARE); gates(M); Object.assign(M, makeRooms(read('rooms.json')));
const hyp = Math.hypot, idle = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] }, start = (n = 1) => new PartySim('resort', Array.from({ length: n }, (_, i) => ({ name: `P${i + 1}`, human: i })), { game: RESORT, extra: { map: M, from: 0 }, seed: 'T' });
const kind = (k) => M.rooms.find((R) => R.kind === k), press = (s, b, p) => { s.game.own(s, b, { ...idle, wx: 0, wz: 0, ...p }, 1 / 60); s.game.own(s, b, { ...idle, wx: 0, wz: 0 }, 1 / 60); };
/** Puts a bird in front of a piece and uses it. */
const useIt = (s, b, R, k) => { const o = layout(R).find((q) => q.k === k && q.ok); assert.ok(o, `${R.kind} has no ${k}`); enter(s, b, R.i); b.rest = 0; b.near = { fix: o.j }; b.scan = 9; b.was = false; press(s, b, { sq: true }); return o; };

test('every door and every window can be walked up to, and there are a great many', () => {
  const F = flood(M, SPOTS[0][1] * K, SPOTS[0][2] * K); let far = 0; const real = M.rooms.filter((R) => R.x !== undefined); assert.ok(real.length > 1000 && M.stands.length > 150);
  for (const R of [...real, ...M.stands]) { const x = R.x + Math.sin(R.a) * 1.5, z = R.z + Math.cos(R.a) * 1.5; if (!F(x, z) && !F.near(x, z, 2.4)) far++; } assert.ok(far <= real.length * 0.01, `${far} doors nobody gets to`);
});
test('names are ours, and every kind of room has furniture, colors, words and a tune', () => {
  assert.doesNotMatch(readFileSync(new URL('../data/rooms.json', import.meta.url), 'utf8'), /disney|mickey|pixar|matterhorn|star wars|\boga\b|dumbo|marvel\b/i); for (const R of M.rooms) { assert.ok(KIND_OF[R.kind], R.kind); assert.ok(R.name.length > 2); }
  const s = start(); for (const k in KIND_OF) { const T = KIND_OF[k], c = coat({ kind: k, i: 3 }); for (const q of Object.values(c)) assert.match(q, /^#[0-9a-f]{6}$/); for (const f of [...T.must, ...(T.wall ?? []), ...(T.mid ?? []), ...(T.back ?? []), ...(T.counter ? [T.counter] : [])]) assert.ok(FIX[f], `${k}: ${f}`); if (T.goods) assert.ok(GOODS[T.goods], T.goods); if (T.cat) assert.ok(SHELF[T.cat]?.length, T.cat); if (T.menu) assert.ok(SHELF[T.menu]?.length, T.menu); if (T.who) assert.ok(KINDS[T.who], T.who); if (kind(k)) for (let n = 0; n < 14; n++) { stateOf(s, kind(k)).tune = n; assert.ok(RIDE_TUNES[roomTune(s, kind(k))], `${k} ${n}`); } }
  for (const L of Object.values(SAYS)) for (const q of L) assert.ok(q.length < 100, q);
});
test('no room is too full to walk in, nothing stands in anything else, and there is always enough to do', () => {
  let total = 0; for (const R of M.rooms) {
    const L = layout(R), at = `${R.i} ${R.kind} ${R.name}`, solid = L.filter((o) => !FIX[o.k].soft && !o.up); for (const o of L) { assert.ok(Math.abs(o.x) + o.hx <= R.w / 2 + 0.02 && o.z + o.hz <= R.d + 0.02 && o.z - o.hz >= -0.02, `${at}: ${o.k} sticks out`); assert.ok(o.h < R.high + 0.6, `${at}: ${o.k} is too tall`); }
    for (let i = 0; i < solid.length; i++) for (let j = 0; j < i; j++) { const a = solid[i], b = solid[j]; if (FIX[a.k].ringbar || FIX[b.k].ringbar) continue; assert.ok(Math.abs(a.x - b.x) > a.hx + b.hx - 0.35 || Math.abs(a.z - b.z) > a.hz + b.hz - 0.35, `${at}: ${a.k} in ${b.k}`); }
    assert.ok(R.walk(0, 1.5), `${at}: the door is blocked`); const ok = L.filter((o) => o.ok && FIX[o.k].act); assert.ok(ok.length >= 4, `${at}: only ${ok.length}`); total += ok.length; for (const o of ok) if (['take', 'eat'].includes(FIX[o.k].act)) for (const id of offer(R, o)) assert.ok(WARES[id], `${at}: ${o.k} ${id}`);
    for (const g of [...R.guests, ...keepers(R)]) assert.ok(Math.abs(g.x) < R.w / 2 && g.z > 0.5 && g.z < R.d, `${at}: somebody stands in the wall`);
  } assert.ok(total > 20000);
});
test('every piece can be built, switched on and off, and says what it does', () => {
  for (const k in FIX) { const F = FIX[k]; for (const g of Object.keys(GOODS)) for (const n of [1, 4]) { let count = 0; const sink = { put(shape, c, ...q) { count++; assert.ok(GEO[shape], `${k}: ${shape}`); assert.match(c, /^#[0-9a-f]{6}$/i, `${k}: ${c}`); for (const v of q.slice(0, 6)) assert.ok(Number.isFinite(v), `${k}: ${shape}`); } }; const R = { ...kind('gift'), goods: g, high: 6 }, half = (f) => f(builder(sink, R, { n })); F.draw(builder(sink, R, { n }, half, half, () => {}), coat(R), { n }); assert.ok(count > 0, k); if (!['shelf', 'table', 'tower', 'glass'].includes(k)) break; }
    if (F.act) assert.ok(F.say.length > 3, k); if (F.act === 'toggle') assert.ok(F.off, k); if (F.act === 'line') assert.ok(F.lines.length > 1, k); if (['sit', 'lie'].includes(F.act)) assert.ok(F.seats.length, k); if (F.cat) assert.ok(SHELF[F.cat], F.cat); }
});
test('in through the door and out again, on your own feet', () => {
  const s = start(2), b = s.birds[0], R = kind('gift'); s.step([idle, idle]); s.spawnAt(b, R.x + Math.sin(R.a) * 1.7, R.z + Math.cos(R.a) * 1.7, R.a); b.rest = 0; b.scan = 0; b.was = false; s.step([idle, idle]); assert.equal(b.near?.door, R.i); assert.match(label(s, b).say, /^Go in/); s.step([{ ...idle, sq: true }, idle]); assert.ok(inRoom(b)); assert.equal(roomOf(s, b), R); assert.ok(!inRoom(s.birds[1]));
  for (let i = 0; i < 60; i++) s.step([idle, idle]); assert.equal(b.y, 0); b.view = Math.PI; for (let i = 0; i < 200 && inRoom(b); i++) s.step([{ ...idle, my: 1 }, idle]); assert.ok(!inRoom(b) && hyp(b.x - R.x, b.z - R.z) < 6, 'still inside');
  enter(s, b, R.i); assert.ok(doorstep(s, b)); s.game.goTo(s, b, 2); s.step([idle, idle]); assert.equal(b.room, null); assert.equal(doorstep(s, b), null);
});
test('nobody runs through the walls or the furniture', () => {
  const s = start(1), b = s.birds[0]; for (const k of ['gift', 'cantina', 'lobby', 'arcade', 'cinema', 'cottage', 'fire']) { const R = kind(k); enter(s, b, R.i); let a = 0.4; for (let i = 0; i < 900; i++) { if (i % 50 === 0) a += 2.1; s.step([{ ...idle, mx: Math.sin(a) * 0.7, my: Math.abs(Math.cos(a)), r2: true, jump: i % 70 === 0 }]); if (!inRoom(b)) { enter(s, b, R.i); continue; } const x = b.x - R.at[0], z = b.z - R.at[1]; assert.ok(Math.abs(x) <= R.w / 2 && z >= 0 && z <= R.d && b.y >= 0 && b.y < R.high, `${k}: ${x} ${b.y} ${z}`); if (b.y < 0.1) for (const o of layout(R)) if (!FIX[o.k].soft && !FIX[o.k].ringbar && !o.up) assert.ok(Math.abs(x - o.x) > o.hx - 0.25 || Math.abs(z - o.z) > o.hz - 0.25, `${k}: inside the ${o.k}`); } }
});
test('try on, take, eat, sit, lie, play, win, ride the lift', () => {
  const s = start(1), b = s.birds[0]; s.step([idle]); useIt(s, b, kind('hats'), 'hatwall'); const first = b.pick.i; assert.equal(b.hat ?? null, null); press(s, b, { mx: 1 }); assert.equal(b.pick.i, (first + 1) % b.pick.list.length); for (let i = 0; i < 12; i++) press(s, b, {}); press(s, b, { sq: true }); assert.equal(WARES[b.hat].slot, 'hat'); assert.equal(b.pick, null);
  useIt(s, b, kind('hats'), 'hatwall'); const was = b.hat; press(s, b, { mx: 1 }); press(s, b, { circle: true }); assert.equal(b.pick, null); assert.equal(b.hat, was);
  useIt(s, b, kind('icecream'), 'icecase'); for (let i = 0; i < 12; i++) press(s, b, {}); press(s, b, { sq: true }); const all = b.hold.all; assert.ok(all > 0); b.rest = 0; for (let i = 0; i < all; i++) { b.near = null; b.scan = 9; press(s, b, { sq: true }); } assert.equal(b.hold, null);
  useIt(s, b, kind('jewels'), 'mirror'); for (let i = 0; i < 12; i++) press(s, b, {}); press(s, b, { sq: true }); assert.equal(b.hat, null);
  for (const [k, f] of [['suite', 'bed'], ['cinema', 'rows'], ['cottage', 'tub'], ['cantina', 'booth']]) { useIt(s, b, kind(k), f); assert.ok(b.seat, f); press(s, b, {}); assert.equal(b.speed, 0); press(s, b, { circle: true }); assert.equal(b.seat, null, f); }
  useIt(s, b, kind('arcade'), 'claw'); for (let i = 0; i < 2000 && b.game; i++) { const hit = !b.game.done && b.game.t > 0.3 && Math.abs(lightAt(b.game) - 0.5) < 0.02; press(s, b, hit ? { sq: true } : {}); } assert.equal(b.game, null); assert.equal(WARES[b.hold.id].slot, 'beak');
  const H = kind('lobby'); useIt(s, b, H, 'elevator'); assert.equal(roomOf(s, b).kind, 'suite'); assert.equal(roomOf(s, b).from, H.i); useIt(s, b, H, 'fireplace'); const f = layout(H).find((o) => o.k === 'fireplace'); assert.equal(stateOf(s, H)[f.j].on, false);
});
test('the cantina has its bar, its owner, its tanks and its DJ', () => { const R = kind('cantina'), L = layout(R), who = keepers(R).map((k) => k.kind); assert.equal(R.name, "Yolka's Cantina"); assert.ok(who.includes('yolka') && who.includes('toaster')); assert.ok(L.filter((o) => o.k === 'vat').length >= 3); const s = start(1), b = s.birds[0]; s.step([idle]); useIt(s, b, R, 'barring'); assert.ok(b.pick && b.told.text.length > 5); });
