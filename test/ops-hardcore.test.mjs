import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { ops, NEST, eyeOf } from '../src/party/ops.js';

const start = (n = 2) => { const s = new PartySim('ops', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `P${i + 1}`, human: i, mods: {} })), { seed: 'DROP' }); while (s.phase !== 'play') s.step([]); for (const b of s.birds) b.safe = 0; return s; };
const run = (s, secs, inputs) => { for (let t = 0; t < secs; t += STEP) s.step(inputs); };

test('hold to go prone, tap to crouch, jump to get up', () => {
  const s = start(), [a] = s.birds, tall = eyeOf(a); run(s, 0.1, [{ circle: true }]); assert.equal(a.prone, false); run(s, 0.4, [{ circle: true }]); assert.equal(a.prone, true); run(s, 0.6, [{}]); assert.ok(eyeOf(a) < tall * 0.45, 'eyes near the ground');
  run(s, 0.1, [{ circle: true }]); run(s, 0.5, [{}]); assert.equal(a.prone, false); assert.ok(a.low, 'a tap brings you up to a crouch'); run(s, 0.1, [{ jump: true }]); run(s, 0.6, [{}]); assert.equal(a.low, false);
});
test('drop shots: the trigger keeps working all the way down', () => {
  const s = start(), [a] = s.birds; run(s, 0.3, [{ fire: true }]); const mid = a.ammo[a.gun]; run(s, 0.45, [{ fire: true, circle: true }]); assert.equal(a.prone, true); assert.ok(a.flat < 1, 'still falling'); assert.ok(mid - a.ammo[a.gun] >= 3, 'shots left the barrel during the drop');
});
test('nest guards warn, then kill anyone who camps the enemy nest', () => {
  const s = start(), [a] = s.birds, z = -ops.end(a) * (NEST + 3); let warned = false; const spot = (() => { for (let x = -30; x <= 30; x++) { a.x = x; a.z = z; if (!s.boxes.some((b) => Math.abs(b.x - x) < b.w / 2 + 1.5 && Math.abs(b.z - z) < b.d / 2 + 1.5)) return x; } return 0; })();
  let t = 0; for (; t < 12 && !a.out; t += STEP) { a.x = spot; a.z = z; s.step([]); warned ||= a.events.splice(0).some((e) => /nest/i.test(e.text ?? '')); } assert.ok(warned); assert.ok(a.out && t > 4 && t < 9, `guards took ${t.toFixed(1)} s`);
});
test('a bird that has just spawned cannot be hurt until it shoots', () => {
  const s = start(), [a, b] = s.birds; ops.hurt(s, b, 200, a, 'AK-47'); assert.ok(b.out); run(s, 6, []); assert.equal(b.out, false); b.safe = 1; ops.hurt(s, b, 200, a, 'AK-47'); assert.equal(b.out, false);
});
