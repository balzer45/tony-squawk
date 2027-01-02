// Guns and police in the city.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PLACES } from '../src/hangout/places.js';
import { PartySim } from '../src/party/PartySim.js';
import { HANG } from '../src/hangout/hang.js';
import { ALL, crowdOf, lifeOf } from '../src/hangout/townsfolk.js';
import { MOST, RACK, sight, starsOf } from '../src/hangout/trouble.js';
import { SEARCH, crime, hunted, postOf, spots } from '../src/hangout/police.js';
import { BOUNDS, safeAt } from '../src/hangout/city.js';
import { GUNS } from '../src/party/opsGuns.js';
import { Listener, Teller } from '../src/net/graph.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] };
const begin = (n = 1, li = 9) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `B${i}`, human: i })), { game: HANG, seed: 'BANG', extra: { place: PLACES[li], folk: [], found: [], chat: () => ({ lines: ['x'] }) } });
const run = (s, n, inp = {}, seen = {}) => { for (let i = 0; i < n; i++) { s.step(s.birds.map((_, k) => ({ ...REST, ...(k ? {} : inp) }))); for (const m of s.marks) seen[m.type] = (seen[m.type] ?? 0) + 1; s.marks.length = 0; for (const b of s.birds) b.events.length = 0; } return seen; };
/** Next to a bird that stands still, facing it, gun out. */
function meet(s) { const b = s.birds[0]; for (let i = 0; i < 900; i++) { const o = lifeOf(s, i, {}); if (o.v || Math.abs(o.x) < 70) continue; for (const a of [0, 1.57, 3.14, 4.71]) { s.spawnAt(b, o.x - Math.sin(a) * 6, o.z - Math.cos(a) * 6, a); b.view = a; b.tilt = 0.1; run(s, 1); if (Math.hypot(b.x - o.x, b.z - o.z) < 5.5) continue; b.arm.out = true; run(s, 25, { l2: true }); if (s.wild[i]?.st === 'plead') return [b, i]; s.wild = {}; } } throw new Error('nobody about'); }

/** An officer on the beat at x, z, looking that way. */
const officer = (s, x, z, a, o = {}) => { const c = { id: (s.copN += 1), x, y: 0, z, a, v: 0, hp: 60, st: 'beat', t: 0, to: -1, gun: 'm1911', cool: 1, see: false, look: 0.3, n: null, side: 0, say: null, role: 'after', rest: 60, ...o }; s.cops.push(c); return c; };
const alone = (s) => { s.cops = []; s.beatT = 1e9; };
/** Puts the middle of the screen on somebody, as a player does. The eye looks past the shoulder, so facing them is not enough. */
const target = (s, b, o) => { for (let k = 0; k < 4; k++) { const S = sight(s, b), dx = o.x - S.o.x, dz = o.z - S.o.z; b.view = Math.atan2(dx, dz); b.tilt = -Math.atan2((o.y ?? 0) + 1.9 - S.o.y, Math.hypot(dx, dz)); } };

test('a gun comes out with the D-pad, and keeps you on foot in the street', () => {
  const s = begin(), b = s.birds[0]; b.walk = false; s.spawnAt(b, 0, -100, Math.PI); run(s, 5); assert.ok(b.race); run(s, 2, { du: true }); assert.ok(b.arm.out); run(s, 5); assert.ok(!b.race, 'on foot'); run(s, 2, { du: true }); run(s, 5); assert.ok(b.race, 'racing again');
});
test('aiming makes a bird plead, shooting has everybody running, and with an officer looking on the police are on the way', () => {
  const s = begin(), [b, i] = meet(s); alone(s); let c = null; for (let k = 0; k < 48 && !c; k++) { const a = k * 0.4, r = 9 - Math.floor(k / 16) * 2.5, q = officer(s, b.x - Math.sin(a) * r, b.z - Math.cos(a) * r, a); if (spots(s, q, b)) c = q; else s.cops = []; } assert.ok(c); target(s, b, s.wild[i]); const seen = run(s, 60, { l2: true, r2: true }); assert.ok(seen.bang > 5 && seen.plume >= 1, JSON.stringify(seen)); assert.ok(['down', 'gone'].includes(s.wild[i].st)); run(s, 60 * 6); assert.ok(starsOf(b) >= 1); assert.ok(s.cops.filter((q) => q.st === 'chase').length >= 1);
});
test('every gun and everything that is thrown goes off', () => {
  for (let g = 0; g < RACK.length; g++) { const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -100, Math.PI); b.view = Math.PI; Object.assign(b.arm, { out: true, i: g, ammo: GUNS[RACK[g]].mag }); const seen = run(s, 4, { r2: true }); run(s, 150, {}, seen); assert.ok(seen.bang >= 1, RACK[g]); assert.ok(GUNS[RACK[g]].rocket ? seen.blast === 1 : seen.trace >= 1, `${RACK[g]} ${JSON.stringify(seen)}`); }
  for (const [lob, what] of [[0, 'blast'], [1, 'blast'], [2, 'flash']]) { const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -100, Math.PI); b.view = Math.PI; b.arm.out = true; b.arm.lob = lob; const seen = run(s, 2, { l1: true }); run(s, 150, {}, seen); assert.equal(seen[what], 1, `${lob} ${JSON.stringify(seen)}`); assert.equal(s.shells.length, 0); }
});
test('five stars end on the ground, and you get up elsewhere with a clean slate', () => {
  const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -100, Math.PI); b.heat = 5; const seen = {}; let most = 0, k = 0; for (; k < 60 * 90 && !seen.fine; k++) { run(s, 1, {}, seen); most = Math.max(most, s.cops.filter((c) => c.st === 'chase').length); } assert.equal(seen.fine, 1, 'caught or knocked out'); assert.ok(most <= MOST && most >= 3); run(s, 60 * 4); assert.ok(!b.ko); assert.equal(b.hp, 100); assert.equal(starsOf(b), 0); run(s, 60 * 30); assert.equal(s.cops.filter((c) => c.st === 'chase' || c.st === 'leave').length, 0, 'they go home');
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
test('without an officer who sees it, a crime does not count; one who heard it comes to look', () => {
  const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -140, Math.PI); alone(s); run(s, 2); crime(s, b, 0.8, 45); run(s, 120); assert.equal(b.heat, 0); assert.equal(b.due, null); assert.equal(b.tip, null); assert.ok(b.slyAt > 0);
  const back = officer(s, 0, -180, Math.PI); crime(s, b, 0.8, 0); run(s, 30); assert.equal(b.tip, null, 'looking the other way'); assert.equal(back.st, 'beat'); crime(s, b, 0.1, 45); run(s, 14); assert.equal(back.st, 'check'); assert.equal(b.heat, 0); run(s, 60 * 32); assert.equal(back.st, 'beat', 'and goes back to work'); assert.equal(b.heat, 0);
});
test('a witness calls it in first, and only then you are wanted; stop them in time and nobody knows', () => {
  for (const stop of [false, true]) { const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -140, Math.PI); alone(s); const c = officer(s, 0, -160, 0); run(s, 1); crime(s, b, 0.6); run(s, 15); assert.equal(b.tip?.id, c.id); assert.equal(b.heat, 0); if (stop) c.groove = 6; run(s, 100); assert.equal(starsOf(b), stop ? 0 : 2); assert.equal(c.st, stop ? 'beat' : 'chase'); assert.equal(b.tip, null); }
});
test('they walk the streets by themselves, never on the plaza, and never more than there is room for', () => { const s = begin(2), [a, b] = s.birds; s.spawnAt(a, 0, -140, 0); s.spawnAt(b, -300, -300, 0); let near = 99; for (let k = 0; k < 60 * 60; k++) { run(s, 1); for (const c of s.cops) near = Math.min(near, Math.max(Math.abs(c.x), Math.abs(c.z))); } assert.ok(s.cops.length >= 3 && s.cops.length <= MOST, `${s.cops.length}`); assert.deepEqual([...new Set(s.cops.map((c) => c.st))], ['beat']); assert.ok(near > 64, `${near}`); assert.equal(starsOf(a) + starsOf(b), 0); });
test('they share what they saw, send some ahead of you, and search one corner each when you are gone', () => {
  const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -140, Math.PI); b.heat = 5; for (let k = 0; k < 60 * 9; k++) { b.hp = 100; b.nab = 0; b.ko = null; run(s, 1); } const L = s.cops.filter((c) => c.st === 'chase'); assert.ok(L.length >= 6, `${L.length}`); b.seen = { x: 0, z: -300, vx: 0, vz: -30 }; const ahead = postOf(b, 'ahead'), left = postOf(b, 'left'), right = postOf(b, 'right'); assert.ok(ahead[1] * 72 < -340); assert.ok(left[0] !== right[0]);
  s.spawnAt(b, -430, 60, 0); b.heat = 3; b.lost = 3; b.seen = { x: 0, z: -140, vx: 0, vz: 0 }; s.sky = null; for (const c of s.cops) c.see = false; assert.ok(hunted(b)); run(s, 60); const H = s.cops.filter((c) => c.hunt).map((c) => c.hunt.join()); assert.ok(H.length >= 5 && new Set(H).size >= H.length - 1, H.join(' ')); let k = 0; for (; k < 60 * SEARCH[3] && b.heat > 0; k++) run(s, 1); assert.equal(b.heat, 0); assert.ok(b.clearAt > 0);
});
test('three stars bring barriers with a way past, four the helicopter, two neither', () => {
  const at = (heat) => { const s = begin(), b = s.birds[0]; s.spawnAt(b, 0, -140, Math.PI); b.heat = heat; let fences = 0, sky = 0; for (let k = 0; k < 60 * 12; k++) { b.heat = heat; b.due = null; b.hp = 100; b.nab = 0; b.lost = 0; b.vz = -30; b.speed = 30; s.birds[0].x = 0; b.z = -140 - ((k * 0.5) % 700); officerEye(s, b); run(s, 1); fences = Math.max(fences, s.blocks.length); sky += s.sky ? 1 : 0; } return [fences, sky]; }; const officerEye = (s, b) => { if (!s.cops.some((c) => c.st === 'chase')) officer(s, 0, b.z + 20, Math.PI, { st: 'chase', to: 0 }); const c = s.cops.find((q) => q.st === 'chase'); c.x = 5; c.z = b.z + 20; c.see = true; c.look = 9; };
  assert.deepEqual(at(2), [0, 0]); const [f3, s3] = at(3); assert.ok(f3 >= 1 && f3 <= 3); assert.equal(s3, 0); assert.ok(at(4)[1] > 100);
});
test('the streets of every world have police and can be rough, and every hangout in the middle is a safe zone', () => { for (let li = 0; li < 9; li++) { const s = begin(1, li), b = s.birds[0], P = PLACES[li]; assert.ok(s.cops, P.id); s.spawnAt(b, P.start[0], P.start[1], 0); assert.ok(safeAt(b.x, b.z), P.id); assert.ok(!safeAt(BOUNDS.x0 + 60, BOUNDS.z0 + 60) && !safeAt(BOUNDS.x1 - 60, BOUNDS.z1 - 60), P.id); run(s, 5, { du: true, l2: true, r2: true }); assert.ok(!(b.heat > 0), `${P.id}: nothing starts in the safe zone`); } });
test('officers chasing somebody through the houses of a small town do not end up running on the spot', () => {
  for (const [li, q] of [[0, 4], [3, 4], [4, 4]]) {
    const P = PLACES[li], s = new PartySim('hang', [{ key: 'P0', name: 'B', human: 0 }], { game: HANG, seed: `COP${q}`, extra: { place: P, folk: [], found: [], chat: () => ({ lines: ['x'] }) } }), b = s.birds[0], a = q * 1.05, r = P.r + 45 + q * 25, B = BOUNDS, on = (v, lo, hi) => Math.max(lo + 20, Math.min(hi - 20, Math.round((v * r) / 72) * 72)); s.spawnAt(b, on(Math.sin(a), B.x0, B.x1), on(Math.cos(a), B.z0, B.z1), a); b.walk = true; const was = new Map(); let still = 0;
    for (let k = 0; k < 3600; k++) { b.heat = 5; b.lost = 0; if (k % 30 === 0) b.hp = 100; if (b.ko) { b.ko = null; b.nab = 0; b.hp = 100; } s.step([{ ...REST, my: 1, ax: k % 400 < 30 ? 0.8 : 0 }]); s.marks.length = 0; b.events.length = 0; if (k % 30) continue;
      for (const c of s.cops) { if (c.st !== 'chase') continue; const w = was.get(c.id); if (w && Math.hypot(c.x - b.x, c.z - b.z) > 45 && Math.hypot(w[0] - c.x, w[1] - c.z) < 0.3) { if (++w[2] > 8) still++; } else was.set(c.id, [c.x, c.z, 0]); } }
    assert.ok(still < 12, `${P.id}: ${still} half seconds on the spot`);
  }
});
