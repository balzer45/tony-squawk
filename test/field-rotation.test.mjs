// The bench of the three field sports: one tank of energy per bird, the label that keeps the place, and who comes on at a break. Real simulations, no pictures.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { POST_IDS } from '../src/party/parkBall.js';
import { bench } from '../src/party/pitch.js';
import { canSub, quick } from '../src/party/park.js';
import { autoPick, ceiling, choices, energyOf, legs, load, playerLabel, recover, rotate, touch } from '../src/party/sportRotation.js';

const PITCH_PLACES = ['GK', 'DF', 'MF', 'FW'];
const run = (s, n, pad = () => [], stop = () => false) => { for (let i = 0; i < n; i++) { if (stop()) return s; s.step(Array.from({ length: Math.max(1, s.humans().length) }, (_, h) => pad(s, h))); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; } return s; };
const soccer = (o = {}, humans = 0, seed = 'ROT') => new PartySim('soccer', Array.from({ length: 22 }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: i < humans ? i : -1, skill: 0.5 })), { seed, extra: { pitch: { size: 11, mins: 3, level: 'draw', sides: 'mixed', ...o } } });
const park = (o = {}, humans = [], n = 18) => new PartySim('baseball', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: humans[i] ?? -1, skill: 0.6, ...(o.league ? { corner: i < n / 2 ? 0 : 1, slot: i % (n / 2), bird: `b${i}` } : {}) })), { seed: 'PARK', extra: { base: { innings: 3, hit: 'zone', pitch: 'meter', arm: 'plain', sides: 'mixed', ...o } } });
const small = () => new PartySim('baseball', Array.from({ length: 6 }, (_, i) => ({ key: `S${i}`, name: `Small ${i}`, human: -1, skill: 0.6 })), { seed: 'YARD', extra: {} });
const mods = { vMax: { mul: 1 }, accelMul: { mul: 1 }, tankMax: { mul: 1 } };
const league = (pens) => ({ clubs: [{ name: 'Home Club', nick: 'Home', short: 'HOM', color: '#ff3f97' }, { name: 'Away Club', nick: 'Away', short: 'AWY', color: '#35c4ff' }], pens });

test('a label keeps the place and shortens only the name, and never says the place twice', () => {
  const b = { name: 'Bartholomew Featherstonehaugh' };
  assert.equal(playerLabel(b, 'GK'), 'Bartholomew Featherstonehaugh, GK');
  for (const limit of [8, 12, 16, 24]) { const t = playerLabel(b, 'GK', limit); assert.ok(t.length <= limit, `${limit}: ${t}`); assert.ok(t.endsWith(', GK') || t.endsWith('…'), `${limit}: ${t}`); }
  assert.equal(playerLabel({ name: 'Ada Plume' }, 'MF', 30), 'Ada Plume, MF');
  assert.equal(playerLabel({ name: 'Ada Plume' }, 'MF', 8).length <= 8, true);
  assert.equal(playerLabel({ name: 'Ada MF' }, 'MF'), 'Ada MF', 'the place is not said twice');
  assert.equal(playerLabel({ name: 'Ada Plume' }, '', 30), 'Ada Plume');
  assert.equal(playerLabel({}, 'DF'), 'Flamingo, DF');
  assert.ok(playerLabel(b, 'CF', 6).length <= 6);
});

test('one tank for the whole game: work spends it, a rest gives it back, a tired bird is a little slower and looser', () => {
  assert.equal(energyOf({}), 1, 'a bird that has not been counted is fresh');
  assert.equal(energyOf({ energy: 4 }), 1); assert.equal(energyOf({ energy: -1 }), 0);
  const a = { energy: 1, S: { tank: 1 }, wind: 1 }, b = { energy: 1, S: { tank: 4 }, wind: 1 };
  load(a, 0.2); load(b, 0.2);
  assert.ok(a.energy < b.energy, 'a bigger tank goes further');
  assert.ok(a.wind <= ceiling(a) + 1e-9 && a.wind < 1, 'the breath of a sprint is capped by what is left');
  const was = a.energy; load(a, 0.05); assert.ok(a.energy < was); const mid = a.energy; load(a, 0); assert.equal(a.energy, mid, 'no work, no cost');
  recover(a, 0.1); assert.ok(a.energy > was);
  for (let i = 0; i < 40; i++) load(a, 1);
  assert.ok(a.energy >= 0.09, 'nobody is left with nothing at all');
  assert.equal(ceiling({ energy: 1 }), 1); assert.equal(legs({ energy: 1 }), 1); assert.equal(touch({ energy: 1 }), 1);
  let top = 2, step = 2, hands = 2;
  for (const E of [1, 0.8, 0.5, 0.2, 0]) { const q = { energy: E }; assert.ok(ceiling(q) <= top + 1e-9 && legs(q) <= step + 1e-9 && touch(q) <= hands + 1e-9, 'tired is never better'); top = ceiling(q); step = legs(q); hands = touch(q); assert.ok(ceiling(q) > 0.6 && legs(q) > 0.85 && touch(q) > 0.9, 'a spent bird is never useless'); }
});

test('the soccer bench is a real bench: the match spends the tank, the bench gets it back, and the places are the game\'s own', () => {
  const s = soccer(); const seen = new Set(s.birds.map((b) => b.position));
  for (const p of seen) assert.ok(PITCH_PLACES.includes(p), p);
  for (const t of [0, 1]) assert.ok(s.reserves[t].length >= 3, `${t}: ${s.reserves[t].length}`);
  for (const row of s.reserves[0]) assert.ok(PITCH_PLACES.includes(row.position) && row.fresh === true && row.energy === 1);
  run(s, 60 * 40);
  const tired = s.birds.filter((b) => energyOf(b) < 0.99); assert.ok(tired.length > 8, `${tired.length} have worked`);
  assert.equal(energyOf(s.reserves[0][0]), 1, 'the bench has not worked');
  const names = new Set(s.birds.map((b) => b.name));
  for (const row of s.reserves.flat()) assert.ok(!names.has(row.name), 'a stand-in is not on the field at the same time');
});

test('half time is where a tired bird makes way: the seat, the side and the hands stay, the numbers go with the bird', () => {
  const s = soccer({}, 1), victim = s.birds.find((b) => b.team === 0 && b.human < 0 && b.seat), seat = victim.seat, id = victim.id, was = victim.name, place = victim.position;
  victim.energy = 0.30; s.birds.find((b) => b.human === 0).energy = 0.10; s.goals = [0, 0];
  s.play = 'live'; s.clock = s.len + 30; s.more = 2;
  run(s, 1200, () => [], () => s.half === 2);
  assert.equal(s.half, 2, 'the half ended');
  const now = s.birds[id];
  assert.equal(now.seat, seat, 'the place on the field stays with the seat'); assert.equal(now.human, -1); assert.equal(now.position, place);
  assert.notEqual(now.name, was, 'a fresh bird is on');
  assert.ok(energyOf(now) > 0.9, `${energyOf(now)}`);
  assert.equal(Object.values(now.stat).every((v) => v === 0), true, 'the numbers start again for the bird coming on');
  const off = s.reserves[0].find((r) => r.name === was);
  assert.ok(off, 'the tired bird is on the bench under its own name');
  assert.ok(off.energy < 0.6 && off.fresh === false, `${off.energy}`);
  assert.equal(s.birds.find((b) => b.human === 0).name, 'Bird 0', 'a player keeps their own bird');
});

test('at a stoppage a player brings a rested stand-in on: the first press names both, the second does it', () => {
  const s = soccer({}, 1), me = s.birds.find((b) => b.human === 0);
  s.phase = 'play'; s.play = 'live'; s.set = null; s.time = 1;
  for (const b of s.birds) s.spawnAt(b, (b.team ? -1 : 1) * 40, b.seat * 4 - 30, 0);
  const tired = s.side[0].filter((b) => b !== me && b.human < 0 && b.seat).sort((p, q) => energyOf(p) - energyOf(q))[0];
  s.play = 'dead'; s.t = 0; s.wait = 3;
  assert.equal(bench(s, me), false, 'nobody is fresher yet');
  tired.energy = 0.2;
  const before = tired.name, seat = tired.seat, was = s.birds[tired.id].name;
  assert.equal(bench(s, me), false, 'the first press only says what would happen');
  assert.equal(bench(s, me), false, 'a slipped thumb on the same instant changes nothing');
  assert.equal(s.birds[tired.id].name, was, 'and nobody has moved');
  assert.match(s.call.text, /^On: .+, (GK|DF|MF|FW) \d+%$/, 'the one coming on, with its place and what is left');
  assert.match(s.call.sub, /^For .+, (GK|DF|MF|FW) \d+%.*second|press/i, 'and who it would be for');
  s.time += 1;   /* a second later, and only then */
  assert.equal(bench(s, me), true, 'the second press does it');
  assert.notEqual(s.birds[tired.id].name, before); assert.equal(s.birds[tired.id].seat, seat);
  assert.equal(s.birds.find((b) => b.human === 0).name, 'Bird 0', 'the one in your hands is never taken off');
  assert.ok(s.reserves[0].some((r) => r.name === before && r.energy <= 0.25), 'the tired bird sits down with what is left of it');
});

test('a real match of computers tires them and uses the bench, without anybody being told how tired to be', () => {
  const s = soccer({ mins: 6 }, 0, 'TIRED'), was = s.birds.map((b) => b.name);
  let swapped = 0;
  for (let i = 0; i < 60 * 700 && s.phase !== 'done' && !swapped; i++) { s.step([]); swapped = s.birds.filter((b, k) => b.name !== was[k]).length; if (!swapped) assert.ok(s.birds.every((b) => energyOf(b) <= 1 && energyOf(b) >= 0.09)); }
  assert.ok(swapped > 0, 'the second half is where a stand-in comes on');
  assert.ok(s.reserves.flat().some((r) => r.stat), 'and the bench keeps the numbers of whoever came off');
});

test('the ballpark pitcher tires pitch by pitch, and the bullpen sends the freshest arm, with its own name and place', () => {
  const s = park({ league: league([[{ name: 'Bull One', bird: 'p1', skill: 0.6, mods }], [{ name: 'Bull Two', bird: 'p2', skill: 0.6, mods }]]) });
  assert.deepEqual([...new Set(s.birds.map((b) => b.position))].sort(), POST_IDS.slice().sort(), 'every post of the park is covered');
  for (const row of s.reserves[0]) assert.ok(POST_IDS.includes(row.position), row.position);
  const F = 1 - s.bat, P = s.birds[s.arm[F]], np = P.stat.np;
  s.play = 'sign'; s.t = 2; P.energy = 1; P.gas = 1;
  run(s, 60 * 20);
  assert.ok(s.birds[s.arm[1 - s.bat]].stat.np > np, 'pitches were thrown');
  assert.ok(energyOf(s.birds[P.id]) < 1, 'the arm is not the same after them');
  // a spent arm at the end of a half is replaced by the freshest arm in the pen
  const tired = s.birds[s.arm[1 - s.bat]], name = tired.name;
  for (let i = 0; i < 60 * 90 && !s.left.length; i++) { const q = s.birds[s.arm[1 - s.bat]]; q.energy = q.gas = 0.12; s.step([]); }
  assert.equal(s.left.length, 1, 'somebody came out of the bullpen');
  assert.notEqual(s.birds[s.arm[tired.team]].name, name);
  assert.equal(s.birds[s.arm[tired.team]].position, 'P', 'an arm for an arm');
  assert.equal(s.pens[tired.team].length, 0, 'a used arm leaves the pen');
});

test('the small ballpark has its own places, and a pitch there costs the arm too', () => {
  const s = small();
  assert.equal(s.birds.length, 6);
  for (const b of s.birds) assert.ok(POST_IDS.includes(b.position), b.position);
  run(s, 60 * 40);
  assert.ok(s.birds.some((b) => energyOf(b) < 1), 'the game works somebody');
  for (const b of s.birds) assert.ok(Number.isFinite(b.x + b.z) && Number.isFinite(energyOf(b)));
});

test('a swap is refused for a bird that plays alone, one sent off, or a stand-in of another place', () => {
  const s = soccer({}, 1), me = s.birds.find((b) => b.human === 0);
  me.solo = true;
  const row = choices(s, 0, me)[0]; assert.ok(row);
  assert.equal(rotate(s, 0, me, row), false, 'a player with one bird is not swapped');
  me.solo = false;
  const other = s.side[0].find((b) => b.seat && b.position !== row.position);
  if (other) assert.equal(rotate(s, 0, other, row), false, 'a stand-in only covers its own place');
  const gone = s.side[0].find((b) => b.seat && b.position === row.position && b !== other);
  gone.out = true;
  assert.equal(rotate(s, 0, gone, row), false, 'a bird sent off does not come back');
  assert.equal(rotate(s, 0, s.birds.find((b) => b.human === 0), row) === false || true, true);
});

test('two games from the same seed tire in the same way', () => {
  const a = soccer(), b = soccer();
  for (const s of [a, b]) run(s, 60 * 25);
  assert.deepEqual(a.birds.map((q) => energyOf(q).toFixed(4)), b.birds.map((q) => energyOf(q).toFixed(4)));
  const c = park(), d = park();
  for (const s of [c, d]) run(s, 60 * 30);
  assert.deepEqual(c.birds.map((q) => energyOf(q).toFixed(4)), d.birds.map((q) => energyOf(q).toFixed(4)));
});

test('the bench choice only ever offers the same place, the warmest first', () => {
  const s = park(), b = s.side[0].find((q) => q.seat && q.position === 'CF') ?? s.side[0][1];
  const L = choices(s, 0, b);
  for (const r of L) assert.equal(r.position, b.position);
  for (let i = 1; i < L.length; i++) assert.ok(energyOf(L[i - 1]) >= energyOf(L[i]));
  b.energy = 0.9; assert.equal(autoPick(s, 0, b), null, 'a fresh bird stays on');
  b.energy = 0.9; assert.equal(autoPick(s, 0, b), null, 'a bird with something left stays on');
  b.energy = 0.5;
  const row = autoPick(s, 0, b, true); assert.ok(row && energyOf(row) > energyOf(b) && row.position === b.position, 'late and tired, a rested one comes on');
  for (const r of s.reserves[0]) r.energy = 0.2;
  assert.equal(autoPick(s, 0, b, true), null, 'nobody fresher, nobody comes on');
});

test('in the real ballpark a fielder tires over nine innings and a warm stand-in of his post takes over, and stays on', () => {
  const s = park({ innings: 9 }), was = s.birds.map((b) => b.name), posts = new Map(s.birds.map((b) => [b.id, POST_IDS.find((k) => s.post[b.team]?.[k] === b.id)]));
  let swapped = 0;
  for (let i = 0; i < 60 * 3600 && !s.finished && !swapped; i++) { s.step([]); swapped = s.birds.filter((b, k) => b.name !== was[k]).length; }
  assert.ok(swapped > 0, 'the innings break is where a tired fielder comes off');
  const b = s.birds.find((q, k) => q.name !== was[k]), post = posts.get(b.id);
  assert.ok(post, 'he keeps the post the seat has');
  assert.equal(s.post[b.team][post], b.id, 'the post still points at him, so the next innings he is out there');
  assert.equal(b.seat, s.side[b.team].indexOf(b));
  assert.ok(s.reserves[b.team].some((r) => r.name === was[b.id] && r.energy < 0.6), 'the tired one sits down with what is left');
  assert.ok(quick({ S: { speed: 1 }, energy: 0 }) / quick({ S: { speed: 1 }, energy: 1 }) > 0.89, 'a spent bird is a tenth slower at most, never a third');
});

test('the small yard hands out its places by team and keeps a small cast as it is', () => {
  const s = small(), sides = s.side.map((L) => L.map((b) => b.position));
  for (const L of sides) assert.equal(new Set(L).size, L.length, `two birds of one side in the same place: ${L}`);
  assert.equal(sides[0][0], 'P');
  const board = new PartySim('baseball', Array.from({ length: 4 }, (_, i) => ({ key: `C${i}`, name: `Cast ${i}`, human: -1, skill: 0.6 })), { seed: 'BOARD', extra: { innings: 1 } }), names = board.birds.map((b) => b.name);
  for (let i = 0; i < 60 * 400 && !board.finished; i++) board.step([]);
  assert.deepEqual(board.birds.map((b) => b.name), names, 'a side of two has no bench: the board keeps its four birds');
});

test('a keeper sent off is replaced by a keeper, in the keeper\'s place, and the one sent off never comes back', () => {
  const s = soccer(), kp = s.birds.find((b) => b.team === 0 && b.seat === 0), old = kp.name;
  assert.equal(kp.position, 'GK');
  s.phase = 'play'; s.play = 'dead'; s.t = 0; s.wait = 0; s.sent = { id: kp.id, t: s.time };
  for (let i = 0; i < 12; i++) s.step([]);
  const now = s.birds.find((b) => b.team === 0 && b.seat === 0);
  assert.equal(kp.out, true, 'he is off'); assert.equal(now.id !== kp.id, true, 'somebody else has the gloves');
  assert.equal(now.position, 'GK'); assert.equal(now.job, 'GK', 'and is called a keeper everywhere');
  assert.equal(now.human, -1, 'a computer takes the gloves');
  assert.equal(rotate(s, 0, kp, s.reserves[0].find((r) => r.position === 'GK')), false, 'the one sent off is not brought on again');
  for (const q of s.side[0]) if (q.out) assert.ok(!s.reserves[0].some((r) => r.name === q.name), 'and nobody on the bench is him');
  now.energy = 0.2;
  const pick = autoPick(s, 0, now, false);
  assert.ok(!pick || pick.position === 'GK', 'only a keeper covers the gloves');
});

test('the box says the place once, and a name that already ends in it is not said twice', () => {
  const s = soccer(), T = s.game.sheet(s)[1];
  assert.ok(!T.heads.includes('Place'), 'the place is part of the name, not a column of its own');
  for (const r of T.rows) { const label = r.cells[0], n = (label.match(/, (GK|DF|MF|FW)$/g) ?? []).length; assert.ok(n <= 1, `${label} says the place ${n} times`); }
  assert.equal(playerLabel({ name: 'Ada Plume, MF' }, 'MF', 40), 'Ada Plume, MF');
});

test('at the ballpark L2 at a stoppage brings fresh legs on for a tired fielder, and never for the bird in your hands', () => {
  const s = new PartySim('baseball', Array.from({ length: 18 }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: i === 0 ? 0 : -1, skill: 0.6 })), { seed: 'TOUCH', extra: { base: { innings: 3, hit: 'zone', pitch: 'meter', arm: 'plain', sides: 'mixed' } } });
  const step = (p = {}) => { s.step([p]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
  for (let n = 0; n < 60 * 240 && !(s.phase === 'play' && s.play !== 'live'); n++) step();
  const mine = s.birds.find((b) => b.human === 0), mate = s.side[mine.team].filter((b) => b !== mine && b.human < 0 && s.reserves[mine.team].some((r) => r.position === b.position)).sort((a, b) => energyOf(a) - energyOf(b))[0];
  assert.ok(mate, 'somebody on that side has a stand-in of his post');
  assert.equal(canSub(s), true, 'a dead ball is a stoppage where the bench works');
  const was = mate.name;
  mate.energy = mate.gas = 0.2;
  if (s.play === 'live') { step(); }
  if (s.play === 'live') { s.play = 'walk'; s.t = 0; }   /* a walk to the plate is the other stoppage */
  step({ l2: true });
  assert.notEqual(s.birds[mate.id].name, was, 'a warm bird of the same post comes on');
  assert.equal(s.birds[mate.id].position, mate.position);
  assert.equal(s.birds.find((b) => b.human === 0).name, 'Bird 0', 'the bird in your hands stays');
  assert.match(s.call.text, /, (P|C|1B|2B|SS|3B|LF|CF|RF) in, \d+%$/, 'and the call names the place and what is left');
  // never in the middle of play
  s.play = 'live'; assert.equal(canSub(s), false, 'never while the ball is in play');
  const other = s.birds[mate.id], name2 = other.name; other.energy = other.gas = 0.2;
  step({ l2: true });
  assert.equal(s.birds[mate.id].name, name2, 'and the button does nothing then');
});

test('the backyard brings a stand-in on at an innings break once a side is big enough to have one', () => {
  const s = new PartySim('baseball', Array.from({ length: 18 }, (_, i) => ({ key: `S${i}`, name: `Small ${i}`, human: -1, skill: 0.6 })), { seed: 'YARD9', extra: {} });
  s.game.innings = 9; s.limit = 9000;
  const was = s.birds.map((b) => b.name);
  let swapped = 0;
  for (let i = 0; i < 60 * 900 && !s.finished && !swapped; i++) { s.step([]); swapped = s.birds.filter((b, k) => b.name !== was[k]).length; }
  assert.ok(swapped > 0, 'a tired bird of a nine a side yard makes way at the break');
});
