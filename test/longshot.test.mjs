// Flamin-Go Long: three flights through five stages, with things to catch and things to dodge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { END, FLIGHTS, GOODS, STAGES, heightAt, layout, stageOf, wings } from '../src/party/longshot.js';
const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] };
const begin = (n = 1, humans = n, skill = 0.6, seed = 'FLY') => { const s = new PartySim('longShot', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < humans ? i : -1, mods: {}, skill })), { seed }); while (s.phase === 'countdown') s.step([]); return s; };
const inAir = (z = 100, y = 70, seed) => { const s = begin(1, 1, 0.6, seed), b = s.birds[0]; while (b.mode === 'ramp') s.step([REST]); Object.assign(b, { x: s.air.X(z) + 60, y, z, was: z, v: 27, vy: 0, stage: stageOf(z), psi: 0 }); return [s, b, (secs, inp = {}) => { for (let i = 0; i < secs * 60; i++) s.step([{ ...REST, ...inp }]); }]; };
const drop = (b, q) => Object.assign(b, { x: q.x, y: q.y - 1.4, z: q.z - 0.6, was: q.z - 0.6 });

test('every flight has rings, warm air, balloons, arches, clouds and one of each prize, and leaves a way through', () => {
  for (const seed of ['A', 'B', 'C', 'D', 'E', 'F']) for (let n = 1; n <= FLIGHTS; n++) {
    const A = layout(seed, n), of = (k) => A.items.filter((q) => q.k === k).length, is = (k) => A.solids.filter((o) => o.k === k).length; assert.deepEqual(A, Object.assign(layout(seed, n), { X: A.X }), 'the same on every computer');
    assert.equal(of('ring'), 16); assert.ok(of('shrimp') > 45 && of('shrimp') <= 90, `${of('shrimp')} shrimp`); assert.deepEqual(['feather', 'magnet', 'bubble', 'chili', 'egg'].map(of), [2, 1, 1, 1, 1]); assert.equal(is('arch'), 4); assert.ok(is('balloon') >= 9, `${is('balloon')} balloons`); assert.equal(is('cloud'), 15); assert.equal(A.lifts.length, 4);
    for (const q of A.items) for (const o of A.solids) { if (o.k === 'arch') continue; const d = o.k === 'stone' ? (q.y < o.h ? Math.hypot(q.x - o.x, q.z - o.z) : 99) : Math.hypot(q.x - o.x, q.y - o.y, q.z - o.z); assert.ok(d > o.r + (q.k === 'egg' ? 0.8 : -1.5), `${seed}/${n}: ${q.k} inside a ${o.k}`); }
  } assert.equal(new Set([1, 2, 3].map((n) => JSON.stringify(layout('A', n).items))).size, 3, 'each flight is new');
});
test('diving buys speed, climbing spends it, and wings flap a few times', () => {
  const [, b, go] = inAir(); go(1.5, { my: 1 }); const fast = b.v, low = b.y; assert.ok(fast > 34, `${fast}`); go(1.6, { my: -1 }); assert.ok(b.y > low + 4, 'speed becomes height'); assert.ok(b.v < fast - 8);
  const [, c, on] = inAir(); on(0.5); const n = Math.floor(c.flaps), y = c.y; assert.equal(n, wings(c)); on(0.1, { dash: true }); on(0.6); assert.ok(c.y > y + 4, 'a flap lifts'); assert.ok(c.flaps < n); 
  const [, d, off] = inAir(); off(1); const h = d.y; off(0.05, { jump: true }); off(0.8); assert.equal(d.mode, 'drop'); assert.ok(d.y < h - 7); off(0.05, { jump: true }); assert.equal(d.mode, 'fly', 'and open again'); assert.ok(d.v > 25, 'the fall turns into speed');
});
test('everything in the air does what it says', () => {
  for (const k of Object.keys(GOODS)) { const [s, b, go] = inAir(200, 60), q = s.air.items.find((o) => o.k === k && !s.air.lifts.some((l) => Math.hypot(l.x - o.x, l.z - o.z) < l.r)) ?? s.air.items.find((o) => o.k === k); drop(b, q); b.stage = stageOf(q.z); b.flaps = 0; const pts = b.score, v = b.v; go(0.1); assert.ok(b.took.includes(q.id), k); assert.ok(b.score >= pts + GOODS[k].pts, k); if (k === 'ring' || k === 'chili') assert.ok(b.v > v + 5); if (k === 'feather') assert.ok(b.flaps >= 3 && b.up > 0); if (k === 'magnet') assert.ok(b.pull > 8); if (k === 'bubble') assert.ok(b.bubble); if (k === 'egg') assert.ok(b.egg); const n = b.score; drop(b, q); go(0.1); assert.ok(b.took.filter((i) => i === q.id).length === 1 && b.score - n < 30, 'once each'); }
});
test('knocks slow you down, a bubble takes one, a whale saves you from the sea', () => {
  const hit = (bubble) => { const [s, b, go] = inAir(300, 60), o = s.air.solids.find((q) => q.k === 'cloud'); b.stage = 3; b.score = 50; b.v = 30; b.bubble = bubble; s.t0 = s.time; Object.assign(b, { x: o.x + Math.sin(o.p) * o.a, y: o.y - 1, z: o.z - o.r - 0.5 }); go(0.1); return b; }; const a = hit(false), b = hit(true); assert.equal(a.knocks, 1); assert.ok(a.v < 22 && a.score < 50); assert.equal(b.knocks, 0); assert.equal(b.bubble, false); assert.ok(b.v > 25);
  const [, c, go] = inAir(400, 0.5); c.score = 40; go(1.2); assert.ok(c.y > 8, `${c.y}`); assert.ok(c.score <= 30); assert.equal(c.mode, 'fly'); go(1); assert.ok(c.y > 20, 'high enough to carry on');
});
test('a bird nobody steers still reaches the end, and rivals of every skill finish three flights', () => {
  const s = begin(); while (s.phase === 'play') s.step([REST]); assert.equal(s.round, FLIGHTS); assert.ok(s.time < s.limit, 'on its own, not by the clock');
  const mean = [0.2, 0.9].map((skill) => { let sum = 0; for (const seed of ['A', 'B', 'C']) { const g = begin(6, 0, skill, seed); while (g.phase === 'play') g.step([]); assert.equal(g.round, FLIGHTS); assert.ok(g.time > 70 && g.time < 150, `${g.time}`); sum += g.birds.reduce((a, b) => a + b.score, 0) / 18; } return sum; }); assert.ok(mean[1] > mean[0] * 1.25, `better rivals score more: ${mean}`); assert.ok(STAGES.length === 5 && heightAt(END) === 0);
});
