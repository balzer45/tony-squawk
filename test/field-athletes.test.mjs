// Field athletes: how a bird is built for its job in Beaksball and the Beakiful Game, and how that
// build and its speed, sprint and acceleration ratings split its first step, top speed and sprint on
// the field and on the bases. Pure measurements, plus the wiring into a running game, with no screen.
import test from 'node:test';
import assert from 'node:assert/strict';
import { athlete, bodyGait } from '../src/party/sportBuild.js';
import { parkBuild, BUILDS as PARK, hustle, catchCeil, HUSTLE } from '../src/party/park.js';
import { pitchBuild, BUILDS as SOCCER } from '../src/party/pitch.js';
import { PartySim } from '../src/party/PartySim.js';
import { baseball } from '../src/party/baseball.js';

const birds = (n) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i === 0 ? 0 : -1 }));
const begin = (id, n, extra) => { const s = new PartySim(id, birds(n), { seed: 'ATH', extra }); while (s.phase === 'countdown') s.step([]); return s; };
const near = (a, b, tol = 1e-9) => Math.abs(a - b) < tol;

test('a bird is measured in inches: the same bird every time, a slight spread, and reach is span over 78', () => {
  const a = athlete({ key: 'Tony' }, 'OF', 74, 81, 0.94), b = athlete({ key: 'Tony' }, 'OF', 74, 81, 0.94);
  assert.deepEqual(a, b, 'the same bird measures the same');
  assert.ok(near(a.reach, a.span / 78, 2e-3), `${a.reach} against ${a.span}`);
  assert.ok(a.frame >= 0.85 && a.frame <= 1.25, `frame ${a.frame}`);
  assert.ok(Math.abs(a.height - 74) <= 1 && Math.abs(a.span - 81) <= 1.2, `slight variation: ${a.height} ${a.span}`);
  const spread = new Set([0, 1, 2, 3, 4, 5, 6, 7].map((i) => athlete({ key: `K${i}` }, 'IF', 72, 78, 0.98).height));
  assert.ok(spread.size >= 3, `individuals differ: ${[...spread]}`);
  // A listed size stands as it is, without the role estimate's jitter, and reach follows the wingspan.
  const own = parkBuild({ key: 'Tony', slot: 'OF', height: 80, span: 86, frame: 1.1 });
  assert.deepEqual([own.height, own.span, own.frame], [80, 86, 1.1]);
  assert.ok(near(own.reach, 86 / 78, 1e-3));
});

test('outfielders are rangy and quick off the mark, catchers strong and slow to start, keepers the biggest', () => {
  const of = parkBuild({ key: 'x', slot: 'OF' }), ca = parkBuild({ key: 'x', slot: 'C' });
  assert.equal(ca.role, 'CA', 'the catcher of baseball, not a basketball centre');
  assert.ok(of.frame < ca.frame && of.span > ca.span, `OF ${of.frame}/${of.span}, C ${ca.frame}/${ca.span}`);
  assert.ok(bodyGait(of).first > bodyGait(ca).first && bodyGait(of).top > bodyGait(ca).top, 'the outfielder is quicker off the mark and in the open');
  const gk = pitchBuild({ key: 'x', slot: 'GK' }), fw = pitchBuild({ key: 'x', slot: 'FW' });
  assert.ok(gk.frame > fw.frame && gk.span > fw.span, `GK ${gk.frame}/${gk.span}, FW ${fw.frame}/${fw.span}`);
  assert.ok(bodyGait(fw).first > bodyGait(gk).first && bodyGait(fw).top > bodyGait(gk).top);
  for (const B of [...Object.values(PARK), ...Object.values(SOCCER)]) { const a = athlete({ key: 'z' }, 'IF', B[0], B[1], B[2]); assert.ok(a.frame >= 0.85 && a.frame <= 1.25, `${a.frame}`); }
});

test('the shared gait keeps the first step apart from the top speed, and a heavy bird loses a little of each', () => {
  const light = bodyGait({ frame: 0.9 }), heavy = bodyGait({ frame: 1.2 }), plain = bodyGait({ frame: 1.02 });
  assert.ok(light.first > light.top, 'the first step is the stronger of the two');
  assert.ok(heavy.first < plain.first && heavy.top < plain.top && heavy.sprint < plain.sprint, 'heavy loses first step, top and sprint');
  assert.ok(light.first > heavy.first && light.top > heavy.top && light.sprint > heavy.sprint, 'light is quicker all round');
  assert.equal(plain.first, 1); assert.equal(plain.top, 1); assert.equal(plain.sprint, 1);
});

test('every bird at the small ballpark and on the pitch carries its build, and its speeds are that build', () => {
  for (const [id, n, extra] of [['baseball', 8, undefined], ['soccer', 22, { pitch: { size: 11, mins: 2, level: 'draw' } }]]) {
    const s = begin(id, n, extra);
    for (const b of s.birds) {
      assert.ok(b.ath && b.gait, `${id} bird ${b.id} has a build`);
      assert.ok(near(b.ath.reach, b.ath.span / 78, 2e-3), `${id} ${b.ath.reach}`);
      assert.ok(near(b.S.reach, b.ath.reach), `${id} reach is the physique's`);
      assert.ok(near(b.S.speed, b.gait.top), `${id} speed ${b.S.speed} against top ${b.gait.top}`);
      assert.ok(near(b.S.accel, b.gait.first), `${id} accel ${b.S.accel} against first ${b.gait.first}`);
    }
  }
});

test('a live pitch has the four jobs, and each bird is built for the one it plays', () => {
  const s = begin('soccer', 22, { pitch: { size: 11, mins: 2, level: 'draw' } });
  const jobs = new Set(s.birds.map((b) => b.job));
  assert.deepEqual([...jobs].sort(), ['DF', 'FW', 'GK', 'MF'], 'the real job strings of the pitch');
  for (const b of s.birds) assert.equal(b.ath.role, b.job, `${b.job} builds like its job`);
  const gk = s.birds.find((b) => b.job === 'GK'), fw = s.birds.find((b) => b.job === 'FW');
  assert.ok(gk.S.accel < fw.S.accel && gk.S.speed < fw.S.speed, 'keeper starts slowest and tops out lowest');
  assert.ok(gk.S.reach > fw.S.reach, 'but the keeper reaches highest');
});

test('on the bases and in the field, the speed and acceleration ratings tell, not just the build', () => {
  const s = begin('baseball', 2, undefined), a = s.birds[0], z = s.birds[1];
  a.S.speed = 0.85; a.S.accel = 0.85; z.S.speed = 1.3; z.S.accel = 1.3;
  const run = (b) => { s.runs = [{ b, p: 0, goal: 2, from: 0, v: 0, color: b.color }]; for (let i = 0; i < 24; i++) baseball.runners(s, 1 / 60, () => false); return s.runs[0]?.v ?? b.speed; };
  assert.ok(run(z) > run(a) * 1.2, `a faster, quicker starter runs the bases faster: ${run(z)} against ${run(a)}`);
  const field = (b, x) => { s.spawnAt(b, x, 0, 0); for (let i = 0; i < 40; i++) s.move(b, 1, 0, {}, 1 / 60, {}); return b.speed; };
  assert.ok(field(z, -10) > field(a, 10) * 1.2, 'and gets across the grass faster');
});

test('a full ballpark quick game fields the four real posts, and the bullpen is built like the birds it sends in', () => {
  const league = { clubs: [{}, {}], pens: [[{ name: 'Ropey', bird: 'R0', skill: 0.5, mods: {}, look: {} }], [{ name: 'Pip', bird: 'R1', skill: 0.5, mods: {}, look: {} }]] };
  const entrants = Array.from({ length: 18 }, (_, i) => ({ key: `S${i}`, name: `S${i}`, human: -1, corner: i < 9 ? 0 : 1, slot: i % 9, bird: `S${i}` }));
  const s = new PartySim('baseball', entrants, { seed: 'PEN', extra: { base: { innings: 3, hit: 'zone', pitch: 'meter', arm: 'aim', sides: 'mixed', league } } });
  const roles = new Set(s.birds.map((b) => b.ath?.role));
  assert.ok(roles.has('P') && roles.has('CA') && roles.has('OF') && roles.has('IF'), `fields the four posts: ${[...roles]}`);
  const pen = s.pens[0][0], S = s.people[pen.who].S;
  assert.ok(pen.ath && pen.gait, 'the reliever has a build too');
  assert.ok(near(S.reach, pen.ath.reach) && near(S.speed, pen.gait.top) && near(S.accel, pen.gait.first), 'and reaches and runs like it');
});

test('the full ballpark bursts by itself, the acceleration rating says who gets there first, and the top stays bounded', () => {
  const s = new PartySim('baseball', Array.from({ length: 18 }, (_, i) => ({ key: `H${i}`, name: `H${i}`, human: -1 })), { seed: 'HUSTLE', extra: { base: { innings: 3, hit: 'zone', pitch: 'meter', arm: 'aim', sides: 'mixed' } } });
  const quick = (b) => 11.4 * b.S.speed ** 0.8;
  const burst = (b, accel) => { b.S.accel = accel; s.spawnAt(b, -40, 0, 0); for (let i = 0; i < 40; i++) { const max = (quick(b) / (9 * b.S.speed)) * hustle(b, true, 1 / 60); s.move(b, 1, 0, {}, 1 / 60, { max, push: 0.5, jump: false, dash: false }); } return b.speed; };
  const a = s.birds[0], z = s.birds[1];
  for (const b of [a, z]) { b.S.speed = 1; b.S.tank = 1; b.wind = 1; b.zip = 0; b.blown = false; }
  const slow = burst(a, 0.8), fast = burst(z, 1.3);
  assert.ok(fast > slow * 1.1, `the quicker starter gets there first: ${fast} against ${slow}`);
  assert.ok(Math.max(fast, slow) <= quick(a) * (1 + HUSTLE.more) + 1e-6, `the burst top is bounded: ${Math.max(fast, slow)}`);
  a.wind = 0.001; hustle(a, true, 1 / 60); assert.ok(a.blown);
  for (let i = 0; i < 180; i++) hustle(a, false, 1 / 60);
  assert.ok(!a.blown && hustle(a, true, 1 / 60) > 1, 'a rested fielder can burst again');
});

test('a taller bird gets a wing higher for a catch than a shorter one, so no fixed 3.3', () => {
  assert.ok(near(catchCeil({ ath: { height: 72 } }), 3.3, 1e-9), 'an average bird is the old height');
  assert.ok(catchCeil({ ath: { height: 80 } }) > 3.6 && catchCeil({ ath: { height: 64 } }) < 3.0, 'a tall bird reaches higher, a short one lower');
  assert.ok(catchCeil({ ath: { height: 80 } }) > catchCeil({ ath: { height: 72 } }) && catchCeil({ ath: { height: 72 } }) > catchCeil({ ath: { height: 64 } }));
});
