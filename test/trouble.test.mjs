// Guns and police in the city.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/hangout/places.js';
import { PartySim } from '../src/party/PartySim.js';
import { HANG } from '../src/hangout/hang.js';
import { ALL, crowdOf, lifeOf } from '../src/hangout/townsfolk.js';
import { MOST, RACK, sight, starsOf } from '../src/hangout/trouble.js';
import { GUNS } from '../src/party/opsGuns.js';
import { Listener, Teller } from '../src/net/graph.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] };
const begin = (n = 1, li = 9) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `B${i}`, human: i })), { game: HANG, seed: 'BANG', extra: { place: PLACES[li], folk: [], found: [], chat: () => ({ lines: ['x'] }) } });
const run = (s, n, inp = {}, seen = {}) => { for (let i = 0; i < n; i++) { s.step(s.birds.map((_, k) => ({ ...REST, ...(k ? {} : inp) }))); for (const m of s.marks) seen[m.type] = (seen[m.type] ?? 0) + 1; s.marks.length = 0; for (const b of s.birds) b.events.length = 0; } return seen; };
/** Next to a bird that stands still, facing it, gun out. */
function meet(s) { const b = s.birds[0]; for (let i = 0; i < 900; i++) { const o = lifeOf(s, i, {}); if (o.v || Math.abs(o.x) < 70) continue; for (const a of [0, 1.57, 3.14, 4.71]) { s.spawnAt(b, o.x - Math.sin(a) * 6, o.z - Math.cos(a) * 6, a); b.view = a; b.tilt = 0.1; run(s, 1); if (Math.hypot(b.x - o.x, b.z - o.z) < 5.5) continue; b.arm.out = true; run(s, 25, { l2: true }); if (s.wild[i]?.st === 'plead') return [b, i]; s.wild = {}; } } throw new Error('nobody about'); }

/** Puts the middle of the screen on somebody, as a player does. The eye looks past the shoulder, so facing them is not enough. */
const target = (s, b, o) => { for (let k = 0; k < 4; k++) { const S = sight(s, b), dx = o.x - S.o.x, dz = o.z - S.o.z; b.view = Math.atan2(dx, dz); b.tilt = -Math.atan2((o.y ?? 0) + 1.9 - S.o.y, Math.hypot(dx, dz)); } };

test('a gun comes out with the D-pad, and keeps you on foot in the street', () => {
  const s = begin(), b = s.birds[0]; b.walk = false; s.spawnAt(b, 0, -100, Math.PI); run(s, 5); assert.ok(b.race); run(s, 2, { du: true }); assert.ok(b.arm.out); run(s, 5); assert.ok(!b.race, 'on foot'); run(s, 2, { du: true }); run(s, 5); assert.ok(b.race, 'racing again');
});
test('aiming makes a bird plead, shooting has everybody running and the police on the way', () => {
  const s = begin(), [b, i] = meet(s); target(s, b, s.wild[i]); const seen = run(s, 60, { l2: true, r2: true }); assert.ok(seen.bang > 5 && seen.plume >= 1, JSON.stringify(seen)); assert.ok(['down', 'gone'].includes(s.wild[i].st)); assert.ok(starsOf(b) >= 1); run(s, 60 * 6); assert.ok(s.cops.length >= 1);
});
test('every gun and everything that is thrown goes off', () => {
  for (let g = 0; g < RACK.length; g++) { const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -100, Math.PI); b.view = Math.PI; Object.assign(b.arm, { out: true, i: g, ammo: GUNS[RACK[g]].mag }); const seen = run(s, 4, { r2: true }); run(s, 150, {}, seen); assert.ok(seen.bang >= 1, RACK[g]); assert.ok(GUNS[RACK[g]].rocket ? seen.blast === 1 : seen.trace >= 1, `${RACK[g]} ${JSON.stringify(seen)}`); }
  for (const [lob, what] of [[0, 'blast'], [1, 'blast'], [2, 'flash']]) { const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -100, Math.PI); b.view = Math.PI; b.arm.out = true; b.arm.lob = lob; const seen = run(s, 2, { l1: true }); run(s, 150, {}, seen); assert.equal(seen[what], 1, `${lob} ${JSON.stringify(seen)}`); assert.equal(s.shells.length, 0); }
});
test('five stars end on the ground, and you get up elsewhere with a clean slate', () => {
  const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -100, Math.PI); b.heat = 5; const seen = {}; let most = 0, k = 0; for (; k < 60 * 90 && !seen.fine; k++) { run(s, 1, {}, seen); most = Math.max(most, s.cops.length); } assert.equal(seen.fine, 1, 'caught or knocked out'); assert.ok(most <= MOST && most >= 3); run(s, 60 * 4); assert.ok(!b.ko); assert.equal(b.hp, 100); assert.equal(starsOf(b), 0); run(s, 60 * 30); assert.equal(s.cops.length, 0, 'they go home');
});
test('one star: they walk up and catch you', () => { const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -100, Math.PI); b.heat = 1; const seen = {}; let why = null; for (let k = 0; k < 60 * 60 && !b.ko; k++) { b.heat = Math.max(b.heat, 0.8); run(s, 1, {}, seen); why = b.ko?.why; } assert.equal(why, 'nab'); assert.ok(!seen.bang, 'without a shot'); });
test('hiding works, and players cannot shoot each other', () => {
  const s = begin(2), [a, b] = s.birds; a.heat = 1.4; s.spawnAt(a, -430, 60, 0); for (let k = 0; k < 60 * 40 && a.heat > 0; k++) { s.cops = []; run(s, 1); } assert.equal(a.heat, 0);
  s.spawnAt(a, 0, -100, Math.PI); s.spawnAt(b, 0, -106, 0); a.view = Math.PI; a.arm.out = true; a.tilt = 0.1; run(s, 40, { r2: true }); assert.equal(b.hp, 100); const S = sight(s, a); assert.ok(Math.abs(Math.hypot(S.d.x, S.d.y, S.d.z) - 1) < 1e-9);
});
test('a shoot-out fits in a LAN message and arrives whole', () => {
  const s = begin(2), far = begin(2), T = new Teller(s), L = new Listener(far); let most = 0; s.spawnAt(s.birds[0], 0, -100, Math.PI); for (const b of s.birds) b.heat = 5; for (let k = 0; k < 900; k++) { s.birds[0].hp = 100; run(s, 1, { l2: true, r2: k % 90 < 50, l1: k % 200 === 0, du: k === 2 }); if (k % 3 === 0) { const m = JSON.stringify(T.diff()); if (k) most = Math.max(most, m.length); L.apply(JSON.parse(m)); } } L.apply(JSON.parse(JSON.stringify(T.diff())));
  assert.ok(most < 9000, `${most}`); assert.equal(far.cops.length, s.cops.length); assert.deepEqual({ ...far.birds[0].arm, held: 0 }, { ...s.birds[0].arm, held: 0 }); assert.ok(crowdOf(far).x.length === ALL);
});
test('there are no guns in the other hangouts', () => { const s = begin(1, 3), b = s.birds[0]; run(s, 5, { du: true, l2: true, r2: true }); assert.ok(!b.arm && !s.cops); });
