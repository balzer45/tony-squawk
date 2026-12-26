// On foot at the edge of the map: walking mode, cover, the safe plaza, and an aim with nothing in front of it.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/hangout/places.js';
import { PartySim } from '../src/party/PartySim.js';
import { HANG } from '../src/hangout/hang.js';
import { safeAt, theCity } from '../src/hangout/city.js';
import { clearShot, findCover, hiddenFrom, normalOf } from '../src/hangout/cover.js';
import { gunIn, sight, starsOf } from '../src/hangout/trouble.js';
import { Listener, Teller } from '../src/net/graph.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] };
const begin = (n = 1) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `B${i}`, human: i })), { game: HANG, seed: 'COVER', extra: { place: PLACES[9], folk: [], found: [], chat: () => ({ lines: ['x'] }) } });
const run = (s, n, inp = {}, seen = {}) => { for (let i = 0; i < n; i++) { s.step(s.birds.map((_, k) => ({ ...REST, ...(k ? {} : inp) }))); for (const m of s.marks) seen[m.type] = (seen[m.type] ?? 0) + 1; s.marks.length = 0; for (const b of s.birds) b.events.length = 0; } return seen; };
const cop = (b, x, z, o = {}) => ({ id: 77, x, y: 0, z, a: 0, v: 0, hp: 100, st: 'chase', t: 0, to: b.id, gun: 'ak', cool: 0, see: false, look: 0, n: null, side: 0, say: null, ...o });
/** Beside the first thing in town that fits, facing it. low: a thing to crouch behind. */
function beside(s, low) { const b = s.birds[0]; for (const o of theCity().solids) { if (o.from || !o.hz || Math.abs(o.x) < 90 || (low ? o.h < 1 || o.h > 2.4 : o.h < 5) || o.hx < 1.1 || o.hz < 1.1 || o.hx > 12) continue; s.spawnAt(b, o.x, o.z - o.hz - 1.5, 0); b.view = 0; b.walk = true; run(s, 2); if (Math.hypot(b.x - o.x, b.z - (o.z - o.hz - 1.5)) > 0.3) continue; if (findCover(s, b)) return [b, o]; } throw new Error('nothing to hide behind'); }

test('hold the button and the street is for walking; hold it again and it is a race; a tap is still a dance', () => {
  const s = begin(), b = s.birds[0]; run(s, 40, { tri: true }); assert.ok(!b.walk); s.spawnAt(b, 0, -120, Math.PI); b.view = Math.PI; run(s, 5); assert.ok(b.race); run(s, 150, { throttle: 1, r2: true }); assert.ok(b.speed > 20); run(s, 40, { tri: true, r2: true, throttle: 1 }); assert.ok(b.walk); run(s, 200, { r2: true, my: 1, throttle: 1 }); assert.ok(!b.race, 'on its feet'); assert.ok(b.speed > 3 && b.speed < 20, `${b.speed}`);
  run(s, 1); run(s, 40, { tri: true }); assert.ok(!b.walk); run(s, 5); assert.ok(b.race, 'racing again'); run(s, 40, { tri: true }); run(s, 2); s.spawnAt(b, -250, -400, 0); b.race = null; run(s, 6, { tri: true }); assert.ok(!b.finished); run(s, 2); assert.ok(b.finished, 'a tap dances'); assert.ok(b.walk);
});
test('there is cover all over town: a bird goes to it, moves along it, and lets go', () => {
  const s = begin(), [b, o] = beside(s, false); run(s, 3, { r1: true }); assert.ok(b.cover); run(s, 30); assert.ok(Math.abs(b.z - (o.z - o.hz - 0.78)) < 0.05, 'against the wall'); const x = b.x; run(s, 30, { mx: 1 }); assert.ok(Math.abs(b.x - x) > 1, 'along it'); run(s, 900, { mx: 1 }); assert.ok(Math.abs(b.x - o.x) <= o.hx, 'never past the end'); run(s, 30, { my: -1 }); assert.ok(!b.cover, 'walking away lets go');
  let n = 0; for (const q of theCity().solids) if (!q.from && q.h > 1 && (q.hz ? Math.max(q.hx, q.hz) > 0.7 : q.hx >= 0.6 && q.hx <= 3.2)) n++; assert.ok(n > 500, `${n}`);
});
test('behind cover the police cannot hit you, from the side they can', () => {
  for (const low of [false, true]) { const s = begin(), [b, o] = beside(s, low); run(s, 3, { r1: true }); run(s, 30); assert.equal(b.cover.low, low); b.heat = 5; const back = o.z + o.hz + 16; for (let k = 0; k < 400; k++) { s.callT = 9; s.cops = [cop(b, o.x, back, { see: true, knew: 3 })]; run(s, 1); } assert.equal(b.hp, 100, `low ${low}`); assert.ok(hiddenFrom(b, o.x, back)); assert.ok(!hiddenFrom(b, o.x, b.z - 10), 'open from behind'); }
});
test('aiming leans out, letting go leans back, and the shots go past the cover', () => {
  for (const low of [false, true]) { const s = begin(), [b, o] = beside(s, low); run(s, 3, { r1: true }); b.arm.out = true; b.arm.ammo = 30; run(s, 150, { l2: true }); assert.equal(b.cover.out, 1, `low ${low}`); assert.ok(clearShot(b)); b.tilt = 0; const S = sight(s, b); assert.ok(low ? S.o.y > o.h : Math.abs(S.o.x - o.x) > o.hx, `the eye is clear of the cover, low ${low}`); const seen = run(s, 30, { l2: true, r2: true }); assert.ok(seen.bang >= 1); run(s, 40); assert.equal(b.cover.out, 0); assert.ok(gunIn(b)); }
});
test('the plaza is safe: no shots in or out, no arrest, and they are still waiting when you leave', () => {
  const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -50, 0); b.heat = 4; b.arm.out = true; run(s, 2); assert.ok(safeAt(b.x, b.z)); assert.ok(!b.arm.out, 'guns away'); const seen = {}; let near = 99; for (let k = 0; k < 60 * 40; k++) { run(s, 1, { r2: true, l1: true, du: k % 20 < 3 }, seen); for (const c of s.cops) near = Math.min(near, Math.max(Math.abs(c.x), Math.abs(c.z))); }
  assert.equal(b.hp, 100); assert.ok(!b.ko); assert.ok(!seen.bang, 'not one shot'); assert.equal(starsOf(b), 4, 'they have not forgotten'); assert.ok(s.cops.length >= 3); assert.ok(near >= 64.9, `they stay out: ${near}`);
  s.spawnAt(b, 0, -100, Math.PI); b.walk = true; for (let k = 0; k < 60 * 40 && b.hp === 100 && !b.ko; k++) run(s, 1); assert.ok(b.hp < 100 || b.ko, 'outside it is business as usual');
});
test('over the shoulder: the bird is well to the side, and the other shoulder is used at a wall', () => {
  const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -120, Math.PI); b.walk = true; b.view = Math.PI; b.arm.out = true; run(s, 30); assert.equal(b.arm.side, 1); const S = sight(s, b); assert.ok(Math.hypot(S.o.x - b.x, S.o.z - b.z) > 1.6);
  const [c, o] = beside(s, false); s.spawnAt(c, o.x, o.z - o.hz - 0.75, 0); c.view = Math.PI / 2; c.psi = c.view; c.arm.out = true; const right = [-Math.cos(c.view), Math.sin(c.view)]; run(s, 40); const wall = right[1] > 0; if (wall) assert.equal(c.arm.side, -1); c.view = -Math.PI / 2; run(s, 90); assert.equal(c.arm.side, wall ? 1 : -1);
});
test('cover arrives on another computer as it is', () => { const s = begin(2), far = begin(2), T = new Teller(s), L = new Listener(far); const [b] = beside(s, true); run(s, 3, { r1: true }); L.apply(JSON.parse(JSON.stringify(T.diff()))); run(s, 20, { mx: 1 }); L.apply(JSON.parse(JSON.stringify(T.diff()))); for (const k in b.cover) assert.ok(far.birds[0].cover[k] === b.cover[k] || Math.abs(far.birds[0].cover[k] - b.cover[k]) < 0.02, `${k} ${far.birds[0].cover[k]} ${b.cover[k]}`); assert.equal(far.birds[0].walk, true); assert.ok(normalOf(far.birds[0].cover)); });
