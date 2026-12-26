// The half-court game of Flamingsketball: a court twice the size, plays that are lined up and run, a defence that gets set, weight on the feet and birds that bump.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { FLOOR } from '../src/party/hoops.js';
import { SETS, callSet, matchUp } from '../src/party/hoopsPlays.js';

const field = (n, humans = []) => Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: humans.indexOf(i), mods: {}, look: {}, skill: 0.6 }));
const start = (n, humans = [], deal = {}, seed = 'P') => { const s = new PartySim('hoops', field(n, humans), { seed, extra: { deal: { size: n / 2, secs: 120, periods: 4, calls: 'full', ...deal } } }); while (s.phase === 'countdown' || s.tip) s.step([]); return s; };
const lay = (s, spots) => { s.tip = s.inb = s.free = null; s.birds.forEach((b, i) => Object.assign(b, { x: -18 + i * 0.1, z: (i - 3) * 2.6, y: 0, vx: 0, vz: 0, vy: 0, speed: 0, stun: 0, snag: 0, knock: 0, burst: 0, deke: 0, grounded: true, aim: null, slam: null, grab: 0, screen: null, picked: false, post: false }, spots[i])); };
const hold = (s, b) => { Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, missed: false, lob: false, x: b.x, z: b.z }); s.side = b.team; s.shot = s.long; s.front = true; b.safe = 9; b.trip = false; };

test('the court has four times the floor of the first one, and every play fits inside it', () => {
  const area = FLOOR.CX * FLOOR.CZ * 4; assert.ok(Math.abs(area / (32.8 * 18) - 4) < 0.03, `${area}`); assert.ok(FLOOR.ARC < FLOOR.CZ - 2, 'room for a shot from the corner');
  for (const [id, S] of Object.entries(SETS)) { assert.equal(Object.keys(S.form).length, 5, id); assert.deepEqual([1, ...S.cast].sort(), [1, 2, 3, 4, 5], id); const at = [...Object.values(S.form), ...Object.values(S.run).flat().map((q) => [q[1], q[2]])]; for (const [out, z] of at) assert.ok(out > -1 && out < FLOOR.HX && Math.abs(z) < FLOOR.CZ - 1, `${id}: ${out} ${z}`); for (const q of S.ball) assert.ok(q[0] < q[1] && q[2] >= 1 && q[2] <= 5, id); }
});
test('rivals walk it up, line up and run a play in most possessions, and take their time over it', () => {
  for (const n of [10, 6]) { const sets = new Set(); let poss = 0, ran = 0, near = 0, all = 0, time = 0; for (const seed of ['P', 'Q', 'R']) { const s = start(n, [], {}, seed); let side = -1; while (s.phase === 'play' && s.time < 330) {
    s.step([]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; if (s.side >= 0 && s.side !== side) { side = s.side; poss++; } const Q = s.side >= 0 ? s.coach[s.side].play : null; if (Q?.set && Q.st === 'run' && !Q.seen) { Q.seen = true; ran++; sets.add(Q.set); const h = { x: s.side ? -FLOOR.HX : FLOOR.HX, dx: s.side ? -1 : 1 }; if (Q.set !== 'motion') for (const id in Q.parts) { const b = s.birds[id], [out, z] = SETS[Q.set].form[Q.parts[id]]; all++; if (Math.hypot(b.x - (h.x - h.dx * out), b.z - Q.side * z) < 4) near++; } }
  } time += s.time; } assert.ok(ran > poss * 0.6, `${n}: ${ran} plays in ${poss} possessions`); assert.ok(sets.size >= 5, [...sets].join()); assert.ok(near / all > 0.75, `in place: ${near / all}`); assert.ok(time / poss > 8, `${time / poss} s each`); }
});
test('the defence gets back and gets set: everybody between their own bird and the hoop', () => {
  let good = 0, all = 0; for (const seed of 'ABCDEFGHIJ') { const s = start(10, [], {}, seed); while (s.phase === 'play' && s.time < 150) { s.step([]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; const Q = s.side >= 0 ? s.coach[s.side].play : null; if (!Q?.set || Q.st !== 'run' || Q.checked) continue; Q.checked = true; const D = s.coach[1 - s.side]; if (D.zone) continue; const home = s.side ? -FLOOR.HX : FLOOR.HX; for (const b of s.birds) if (b.team !== s.side) { const m = s.birds[s.match[b.id]]; all++; if (Math.hypot(b.x - home, b.z) < Math.hypot(m.x - home, m.z) + 0.6) good++; } } } assert.ok(all > 60 && good / all > 0.8, `${good} of ${all}`);
  const t = start(6); lay(t, {}); matchUp(t, 1); const M = [1, 3, 5].map((i) => t.match[i]); assert.deepEqual([...M].sort(), [0, 2, 4], 'one each');
});
test('friends of a player line up for a called play, and keep moving when none is called', () => {
  const s = start(6, [0]); lay(s, { 0: { x: 7, z: 0 }, 2: { x: 4, z: 6 }, 4: { x: 4, z: -6 } }); hold(s, s.birds[0]); const Q = callSet(s, s.birds[0], 'stagger', { kind: 'three', fast: true }), who = s.birds[Q.by], x = who.x; assert.equal(who.team, 0); for (let i = 0; i < 80; i++) s.step([{}]); assert.ok(who.x > x + 4, 'on the way'); assert.equal(s.birds[0].human, 0);
  const m = start(6, [0]); lay(m, { 0: { x: 7, z: 0 }, 2: { x: 10, z: 8 }, 4: { x: 10, z: -8 } }); hold(m, m.birds[0]); let motion = false; for (let i = 0; i < 60 * 9; i++) { m.step([{}]); m.shot = m.long; if (m.ball.by !== 0) { hold(m, m.birds.find((b) => b.human === 0)); m.inb = m.free = null; } motion ||= m.coach[0].play?.kind === 'motion'; } assert.ok(motion);
});
test('weight: full speed takes a moment to stop and to turn round, slow feet answer at once, and a dribble move beats both', () => {
  const run = (spots, script) => { const s = start(2, [0, 1]), b = s.birds[0]; lay(s, spots); hold(s, b); return script(s, b); }, far = { 1: { x: -18, z: 0 } };
  const stop = run({ 0: { x: -4, z: 0, vx: 9, speed: 9 }, ...far }, (s, b) => { const x = b.x; for (let i = 0; i < 80; i++) s.step([{}]); return b.x - x; }); assert.ok(stop > 0.7 && stop < 2.4, `slides ${stop} m`);
  const turn = run({ 0: { x: 6, z: 0, vx: 8, speed: 8 }, ...far }, (s, b) => { let n = 0; while (b.vx > 0 && n++ < 200) s.step([{ mx: 1 }]); return n / 60; }); assert.ok(turn > 0.15 && turn < 0.8, `${turn} s to turn round`);
  const slow = run({ 0: { x: 6, z: 0 }, ...far }, (s, b) => { for (let i = 0; i < 12; i++) s.step([{ mx: -1 }]); return b.vx; }); assert.ok(slow > 3.5, `off the mark: ${slow}`);
  const back = run({ 0: { x: 6, z: 0, vx: 8, speed: 8 }, ...far }, (s, b) => { let n = 0; while (b.vx > 0 && n++ < 200) s.step([{ mx: -1, ...(n < 6 ? { ax: 1 } : {}) }]); return n / 60; }); assert.ok(back < turn, `a step back: ${back} s against ${turn}`);
});
test('bodies: a set defender stops a drive, running into somebody costs speed, and friends brush past', () => {
  const s = start(2, [0, 1]); lay(s, { 0: { x: 2, z: 0, vx: 9, speed: 9 }, 1: { x: 6, z: 0 } }); hold(s, s.birds[0]); s.deal.calls = 'street'; let least = 99, hit = false; for (let i = 0; i < 45; i++) { s.step([{ mx: -1, r2: true }, { l2: true }]); if (s.hits || s.bodies) { hit = true; least = Math.min(least, s.birds[0].speed); } } assert.ok(hit); assert.ok(least < 4, `down to ${least}`); assert.ok(s.marks.some((m) => m.sound === 'body'));
  const f = start(4, [0, 1, 2, 3]); lay(f, { 0: { x: 2, z: 0, vx: 5, speed: 5 }, 2: { x: 4.4, z: 0.4 } }); hold(f, f.birds[0]); for (let i = 0; i < 40; i++) f.step([{ mx: -0.6 }, {}, {}, {}]); assert.ok(!f.hits, 'nobody is hurt by a friend at a jog');
});
test('the right stick is the way past: a move leaves a leaning defender behind more often than the left stick does', () => {
  const drive = (move) => { let past = 0; for (let i = 0; i < 40; i++) { const s = start(2, [0], {}, `D${i}`), b = s.birds[0], f = s.birds[1]; lay(s, { 0: { x: 10, z: 0, vx: 7, speed: 7 }, 1: { x: 15, z: 0 } }); hold(s, b); b.hand = 1; f.mind.t = 0; for (let k = 0; k < 90 && s.ball.by === 0; k++) s.step([{ mx: -1, my: k < 14 ? 0.7 : k < 30 ? -0.7 : 0, ...(move && k > 14 && k < 19 ? { ax: -0.7, ay: -0.7 } : {}) }]); if (b.x > f.x + 0.5 || f.stun > 0) past++; } return past; }; const with1 = drive(true), without = drive(false); assert.ok(with1 >= without + 4, `${with1} with, ${without} without`);
});
test('somebody stuck on a set defender is told about the right stick, but not all match long', () => {
  const s = start(2, [0, 1]), b = s.birds[0], f = s.birds[1]; let told = 0, last = null; lay(s, { 0: { x: 2, z: 0 }, 1: { x: 4, z: 0 } }); s.deal.calls = 'street';
  for (let i = 0; i < 60 * 60; i++) { hold(s, b); s.inb = s.free = null; s.clock = 99; b.x = 2; b.z = 0; f.x = 4; f.z = 0; f.y = 0; b.stun = f.stun = 0; s.step([{ mx: -1 }, { l2: true }]); for (const q of s.birds) q.events.length = 0; s.marks.length = 0; if (b.grade !== last && b.grade?.text?.includes('right stick')) told++; last = b.grade; } assert.equal(told, 3);
});
