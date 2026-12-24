// Spreading the floor, and three in the key for both sides.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { FLOOR } from '../src/party/hoops.js';
import { WIDE, empty, places, roomy, throwPlaces } from '../src/party/hoopsSpace.js';

const start = (n, humans = [], deal = {}, seed = 'SP') => { const s = new PartySim('hoops', Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: humans.indexOf(i), mods: {}, look: {}, skill: 0.6 })), { seed, extra: { deal: { size: n / 2, secs: 120, periods: 4, calls: 'full', ...deal } } }); while (s.phase === 'countdown' || s.tip) s.step([]); return s; };
const lay = (s, spots) => { s.tip = s.inb = s.free = null; s.birds.forEach((b, i) => Object.assign(b, { x: -18 + i * 0.1, z: (i - 3) * 2.6, y: 0, vx: 0, vz: 0, vy: 0, speed: 0, stun: 0, snag: 0, knock: 0, burst: 0, deke: 0, grounded: true, aim: null, slam: null, grab: 0, screen: null, picked: false, post: false, key: 0, idle: 0 }, spots[i])); };
const hold = (s, b) => { Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, missed: false, lob: false, x: b.x, z: b.z }); s.side = b.team; s.shot = s.long; s.front = true; b.safe = 9; b.trip = false; };
const quiet = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
const D = (p, q) => Math.hypot(p.x - q.x, p.z - q.z);

test('places: wherever the ball is, friends get places far from it and from each other, on both sides of the floor', () => {
  const h = { x: FLOOR.HX, z: 0, dx: 1 }, S = { dash: 1, steady: 1, jump: 1 }; for (const n of [2, 3, 4]) for (let x = 12; x < 27; x += 3) for (let z = -15; z < 16; z += 5) {
    const H = { id: 0, x, z, S }, L = Array.from({ length: n }, (_, i) => ({ id: i + 1, x: 14 + i, z: 1 + i, S })), to = places(H, L, h), P = [H, ...Object.values(to).map(([a, b]) => ({ x: a, z: b }))]; assert.equal(P.length, n + 1); let near = 99; P.forEach((p, i) => P.forEach((q, k) => { if (i < k) near = Math.min(near, D(p, q)); })); assert.ok(near > (Math.hypot(29 - x, z) < 8 ? 2 : 5), `${n} at ${x} ${z}: ${near.toFixed(1)}`); if (n > 1) assert.ok(P.some((p) => p.z > 1) && P.some((p) => p.z < -1), `${n} at ${x} ${z} all on one side`); assert.deepEqual(places(H, L, h), to);
  }
  const b = { x: 20, z: 0, vx: 0, vz: 0 }, q = { x: 22, z: 0, vx: 0, vz: 0 }; assert.ok(roomy(b, [b, q], { wx: 0, wz: 0 }).wx < -0.5, 'too close: step away'); assert.deepEqual(roomy(b, [b], { wx: 0.3, wz: 0 }), { wx: 0.3, wz: 0 }); const to = empty(b, [b, { x: 26.6, z: 13.8 }, { x: 18.8, z: 10 }], h); assert.ok(to.z <= 0); assert.equal(WIDE.length, 5);
});
test('in a match nobody bunches up: with the computer on the ball, and round a player', () => {
  let n = 0, bad = 0; const look = (s, H) => { const L = s.birds.filter((b) => b.team === H.team); n++; if (L.some((a) => L.some((b) => a.id < b.id && !a.screen && !b.screen && D(a, b) < 4))) bad++; };
  for (let i = 0; i < 4; i++) { const s = start(10, [], {}, `SP${i}`); for (let k = 0; k < 60 * 110 && s.phase !== 'done'; k++) { s.step([]); quiet(s); const o = s.ball; if (k % 10 === 0 && s.front && !s.inb && !s.free && !(s.pause > 0) && o.by >= 0 && o.mode === 'held') look(s, s.birds[o.by]); } } assert.ok(n > 300 && bad / n < 0.4, `${bad} of ${n}`); n = bad = 0;
  for (const [x, z] of [[14, 0], [19, 10], [19, -10], [25, 13]]) { const s = start(10, [0]); lay(s, { 0: { x, z }, 2: { x: 10, z: 1 }, 4: { x: 11, z: -1 }, 6: { x: 12, z: 2 }, 8: { x: 13, z: -2 } }); for (let k = 0; k < 300; k++) { hold(s, s.birds[0]); Object.assign(s.birds[0], { x, z, vx: 0, vz: 0, key: 0 }); s.step([{}]); quiet(s); if (k > 170 && !s.free && !s.inb) look(s, s.birds[0]); } } assert.ok(n > 300 && bad / n < 0.35, `round a player ${bad} of ${n}`);
});
test('throw-ins: nobody crowds the thrower, from any line, with or without a player', () => {
  const h = { x: FLOOR.HX, z: 0, dx: 1 }, S = { dash: 1, steady: 1, jump: 1 }; for (const I of [{ x: -33.7, z: 3.4, nx: 1, nz: 0 }, { x: 20, z: 18.9, nx: 0, nz: -1 }, { x: 28, z: -18.9, nx: 0, nz: 1 }, { x: -10, z: 18.9, nx: 0, nz: -1 }, { x: 1, z: -18.9, nx: 0, nz: 1 }, { x: -28, z: 18.9, nx: 0, nz: -1 }]) for (const n of [1, 2, 3, 4]) for (const player of [false, true]) {
    const L = Array.from({ length: n }, (_, i) => ({ id: i + 1, x: I.x, z: i, S })), to = throwPlaces(I, L, player, h), P = Object.values(to); assert.equal(P.length, n); P.forEach(([x, z], i) => { assert.ok(Math.abs(x) < FLOOR.CX && Math.abs(z) < FLOOR.CZ, `${x} ${z}`); P.forEach(([a, b], k) => { if (i < k) assert.ok(Math.hypot(a - x, b - z) > 5, `${JSON.stringify(I)} ${n} ${player}: ${P}`); }); }); if (!player) assert.ok(P.some(([x, z]) => Math.hypot(x - I.x, z - I.z) < 11), 'somebody comes for it');
  }
});
const lazy = (deal = {}) => { const s = start(10, [0, 1], deal); lay(s, { 0: { x: 12, z: 0 }, 1: { x: 24, z: 0 }, 2: { x: 14, z: 13 }, 4: { x: 14, z: -13 }, 6: { x: 27, z: 15 }, 8: { x: 27, z: -15 }, 3: { x: 13, z: 11 }, 5: { x: 13, z: -11 }, 7: { x: 26, z: 13 }, 9: { x: 26, z: -13 } }); hold(s, s.birds[0]); return s; };
test('three seconds on defence: waiting in the lane without a bird to guard gives one free throw, and the ball stays', () => {
  const s = lazy(); s.shot = 9; let said = '', warned = false; for (let k = 0; k < 260 && !s.free; k++) { for (const b of s.birds) if (b.id !== 1 && b.team === 0) { b.mind.t = 9; b.mind.inp = { wx: 0, wz: 0 }; } s.birds[0].safe = 9; s.step([{}, {}]); warned ||= s.birds[1].idle > 2; said = s.call?.text ?? said; quiet(s); } assert.match(said, /Defensive three seconds: Bird1/); assert.ok(warned); assert.ok(s.free && s.free.of === 1); assert.equal(s.birds[s.free.by].team, 0); const was = s.goals[0];
  for (let k = 0; k < 60 * 14 && s.free; k++) { s.step([{}, {}]); quiet(s); } assert.ok(!s.free); assert.ok(s.inb && s.inb.team === 0, 'the same side throws in'); assert.ok(Math.abs(s.shot - 14) < 0.2, `${s.shot}`); assert.ok(s.goals[0] - was <= 1); assert.equal(s.goals[1], 0);
});
test('guarding somebody up close is allowed, and street rules do not care', () => {
  const s = lazy(); for (let k = 0; k < 240; k++) { for (const b of s.birds) if (b.human < 0) { b.mind.t = 9; b.mind.inp = { wx: 0, wz: 0 }; } Object.assign(s.birds[2], { x: 23, z: 5, vx: 0, vz: 0 }); Object.assign(s.birds[1], { x: 23, z: 3, vx: 0, vz: 0 }); s.step([{}, {}]); quiet(s); } assert.ok(!s.free); assert.equal(s.birds[1].idle, 0);
  const t = lazy({ calls: 'street' }); for (let k = 0; k < 240; k++) { t.step([{}, {}]); quiet(t); assert.ok(!t.free); }
});
test('computer birds know the clock in the lane: both calls are rare', () => {
  let calls = 0; for (let i = 0; i < 3; i++) { const s = start(10, [], { periods: 2 }, `LANE${i}`); let was = null; for (let k = 0; k < 60 * 420 && s.phase !== 'done'; k++) { s.step([]); quiet(s); if (s.call && s.call !== was) { was = s.call; if (/three seconds|Three seconds/.test(was.text)) calls++; } } } assert.ok(calls <= 4, `${calls} in three matches`);
});
