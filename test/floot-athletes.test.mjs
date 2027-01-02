// What a Flootball bird is built like: position and roster measurements set its height, wingspan, frame and reach, and the same numbers shape how it runs and reaches on the field.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { flootBuild, flootPos, sizeOf } from '../src/party/flootball.js';
import { bodyGait } from '../src/party/sportBuild.js';

const near = (a, b, e) => Math.abs(a - b) <= e;
const build = (more = {}) => flootBuild({ key: 'K0', ...more });
const start = (seed = 'ATH') => new PartySim('flootball', Array.from({ length: 22 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, skill: 0.6 })), { seed, extra: { floot: { size: 11, mins: 1, sides: 'mixed', only: '' } } });
/** The physical job of each seat, in the order the playbook lines them up. */
const SEAT = ['QB', 'OL', 'WR', 'WR', 'HB', 'OL', 'OL', 'OL', 'OL', 'TE', 'WR'];

test('every seat gets real measurements: a solid frame, reach in inches over 78, and numbers around its job', () => {
  for (let seat = 0; seat < 11; seat++) {
    const A = build({ seat }), role = SEAT[seat], [hi, wi] = sizeOf({ seat });
    assert.equal(A.role, role, `seat ${seat}`);
    for (const k of ['height', 'span', 'frame', 'reach']) assert.ok(Number.isFinite(A[k]), `${k} at seat ${seat}`);
    assert.ok(A.frame >= 0.85 && A.frame <= 1.25, `frame ${A.frame} at seat ${seat}`);
    assert.ok(near(A.reach, A.span / 78, 0.01), `reach ${A.reach} is span over 78`);
    assert.ok(A.span >= A.height - 0.01, `a wingspan is never shorter than the bird at seat ${seat}`);
    assert.ok(near(A.height, hi, 1.0), `height ${A.height} by ${role} at seat ${seat}`);
    assert.ok(A.span >= wi - 1.3 && A.span <= wi + 1.3, `span ${A.span} by ${role} at seat ${seat}`);
  }
});

test('the line and the receivers differ by place: tackles over guards over the center, and a small one in the slot', () => {
  const tall = (seat) => { let n = 0; for (let i = 0; i < 24; i++) n += flootBuild({ seat, key: `${seat}/${i}` }).height; return n / 24; }; assert.ok(tall(7) > tall(5) + 0.5 && tall(5) > tall(1) + 0.5); assert.ok(tall(2) > tall(10) + 1.5); assert.ok(tall(4) < tall(10) + 0.5);
});

test('a bird keeps one body across its role swaps, and a listed place wins over its seat', () => {
  assert.deepEqual(SEAT.map((_, seat) => flootPos({ seat })), SEAT);
  // Defensive places swap onto the same body, never a second one.
  assert.equal(flootPos({ pos: 'CB1' }), 'WR'); assert.equal(flootPos({ pos: 'FS' }), 'WR'); assert.equal(flootPos({ pos: 'SS' }), 'WR'); assert.equal(flootPos({ pos: 'NB' }), 'WR');
  assert.equal(flootPos({ pos: 'MLB' }), 'OL'); assert.equal(flootPos({ pos: 'OLB' }), 'OL'); assert.equal(flootPos({ pos: 'NT' }), 'OL'); assert.equal(flootPos({ pos: 'DE1' }), 'OL'); assert.equal(flootPos({ pos: 'DT' }), 'OL');
  // Offensive job names from the playbook map to the same families.
  for (const [pos, role] of [['C', 'OL'], ['LG', 'OL'], ['RT', 'OL'], ['X', 'WR'], ['Z', 'WR'], ['H', 'WR'], ['Y', 'TE'], ['QB', 'QB'], ['HB', 'HB']]) assert.equal(flootPos({ pos }), role, pos);
  // A listed size takes priority over the seat's usual size.
  const A = build({ seat: 1, height: 80, span: 85, frame: 1.2 });
  assert.equal(A.role, 'OL'); assert.ok(near(A.height, 80, 0.95)); assert.ok(near(A.span, 85, 1.2)); assert.ok(near(A.frame, 1.2, 1e-9)); assert.ok(near(A.reach, A.span / 78, 0.01));
});

test('the same bird is built the same way every time, and different birds differ a little', () => {
  const b = { seat: 2, key: 'WR7' };
  assert.deepEqual(flootBuild(b), flootBuild({ ...b }));
  const heights = new Set(Array.from({ length: 12 }, (_, i) => flootBuild({ seat: 2, key: `w${i}` }).height));
  assert.ok(heights.size > 3, 'individual height varies a little between birds');
  const a = start('SAME'), c = start('SAME');
  assert.deepEqual(a.birds.map((q) => q.ath), c.birds.map((q) => q.ath), 'both ends of a LAN build the same birds');
});

test('bigger jobs are bigger birds: linemen and tight ends carry more, backs are smaller and longer of wing', () => {
  const avg = (seat, k) => { let n = 0; for (let i = 0; i < 24; i++) n += flootBuild({ seat, key: `${seat}/${i}` })[k]; return n / 24; };
  assert.ok(avg(1, 'height') > avg(4, 'height') + 2, 'linemen are taller than halfbacks');
  assert.ok(avg(1, 'frame') > avg(2, 'frame') + 0.1, 'linemen carry more than receivers');
  assert.ok(avg(9, 'height') > avg(2, 'height'), 'tight ends are taller than wide receivers');
  assert.ok(avg(2, 'reach') > avg(4, 'reach'), 'receivers reach further than halfbacks');
  assert.ok(avg(0, 'height') > avg(4, 'height') && avg(0, 'height') < avg(1, 'height'), 'quarterbacks sit between backs and linemen');
});

test('a whole game gives every bird its build and gait, reach only grows, and first step and top speed come from the frame', () => {
  const s = start('GAIT'), ol = s.birds.find((b) => b.seat === 1), hb = s.birds.find((b) => b.seat === 4);
  for (const b of s.birds) {
    assert.deepEqual(b.ath, flootBuild(b), 'the game uses the same builder the mesh does');
    assert.deepEqual(b.gait, bodyGait(b.ath), 'gait comes from the shared bodyGait');
    assert.ok(b.S.reach >= 1 && b.S.reach <= 1.16 + 1e-9, `reach ${b.S.reach} is a bonus, never below a plain bird`);
    assert.ok(near(b.S.speed, 1 * b.gait.top, 1e-9) && near(b.S.accel, 1 * b.gait.first, 1e-9), 'first step and top speed are applied to the bird');
  }
  assert.ok(ol.ath.frame > 1.1 && hb.ath.frame < 1.02, 'lineman heavy, halfback light');
  assert.ok(ol.gait.first < 1 && hb.gait.first > 1, 'a heavy bird is slower off the mark');
  assert.ok(ol.gait.top < hb.gait.top, 'a heavy bird has less top speed');
  assert.ok(ol.gait.sprint < hb.gait.sprint, 'a heavy bird gains less from a sprint');
});
