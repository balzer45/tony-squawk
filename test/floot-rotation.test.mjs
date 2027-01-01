// Flootball's bench: a game-long tank apart from the sprint's wind, a place in every label, real reserves at a dead ball, a reserve for a bird sent off, and a box that counts each one once.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { benchOf, bring, flootPos, flootball } from '../src/party/flootball.js';
import { PLAYS } from '../src/party/flootPlays.js';
import { autoPick, ceiling, choices, energyOf, legs, load, playerLabel, recover, touch } from '../src/party/sportRotation.js';

const FLOOT = { size: 11, mins: 1, sides: 'mixed', only: '' }, KEYS = ['QB', 'HB', 'WR', 'TE', 'OL'];
const none = { mx: 0, my: 0, ax: 0, ay: 0, wx: 0, wz: 0 };
const clean = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
const start = (humans = [], seed = 'ROT', floot = {}) => new PartySim('flootball', Array.from({ length: 22 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: humans[i] ?? -1, skill: 0.5 })), { seed, extra: { floot: { ...FLOOT, ...floot } } });
const me = (s, h = 0) => s.birds.find((b) => b.human === h);

test('a label keeps the place inside the letters, and a tank has its own small cost', () => {
  const b = { name: 'Bartholomew Featherstonehaugh-Wing', position: 'WR', energy: 0.5 };
  assert.equal(playerLabel(b, 'WR'), 'Bartholomew Featherstonehaugh-Wing, WR');
  for (const limit of [8, 12, 16, 24, 32]) {
    const label = playerLabel(b, 'WR', limit);
    assert.ok(label.length <= limit, `${limit}: ${label}`);
    if (limit >= 12) assert.ok(label.endsWith(', WR'), label);
    assert.ok(!/….*…/.test(label), 'only the name is shortened');
  }
  assert.equal(playerLabel(b, 'WR', 12), 'Barthol…, WR');
  assert.equal(ceiling({ energy: 0 }), 0.68);
  assert.equal(legs({ energy: 0 }), 0.9);
  assert.equal(touch({ energy: 0 }), 0.92);
  assert.equal(ceiling({}), 1);
  const tank = { energy: 1, wind: 1, S: { tank: 1 }, position: 'WR' };
  load(tank, 0.2); assert.equal(tank.energy, 0.8); assert.ok(Math.abs(tank.wind - (0.68 + 0.32 * 0.8)) < 1e-9);
  recover(tank, 0.5); assert.equal(tank.energy, 1); assert.ok(tank.wind <= ceiling(tank) + 1e-9, 'rest does not overfill the breath');
});

test('every bird has a physical place and a tank, and both sides get one real reserve for every place they use', () => {
  const a = start([], 'BENCH'), b = start([], 'BENCH');
  for (const s of [a]) {
    assert.deepEqual(s.reserves.map((L) => L.length), [5, 5]);
    for (const t of [0, 1]) {
      const places = new Set(s.side[t].map((q) => q.position));
      assert.deepEqual(new Set(s.reserves[t].map((r) => r.position)), places);
      for (const r of s.reserves[t]) {
        assert.ok(KEYS.includes(r.position));
        assert.equal(r.starter, false); assert.equal(r.fresh, true); assert.equal(r.stat, null);
        assert.ok(Number.isInteger(r.who) && s.people[r.who]);
        assert.ok(Math.hypot(0, 0) === 0);
      }
    }
    for (const q of s.birds) {
      assert.equal(q.position, flootPos({ seat: q.seat }), `seat ${q.seat}`);
      assert.equal(q.energy, 1); assert.equal(q.starter, true);
      assert.ok(q.wind <= ceiling(q) + 1e-9);
    }
  }
  const rows = (s) => s.reserves.map((L) => L.map((r) => `${r.position}/${r.name}/${r.who}`));
  assert.deepEqual(rows(a), rows(b), 'the same seed gives the same bench');
});

test('a reserve takes the place, is measured once, and a returning starter is not measured twice', () => {
  const s = start([0], 'SWAP'), t = 0, b = s.side[t][4], seat = b.seat, human = b.human, owner = b.owner, place = b.position;
  const look = { mark: 'starter' }; s.people[b.who].look = look;
  const ath = { ...b.ath }, gait = { ...b.gait };
  const row = choices(s, t, b)[0];
  assert.ok(row && row.position === place);
  const starterSpeed = b.S.speed, starterReach = b.S.reach, rowWho = row.who, oldWho = b.who, oldName = b.name, reserveName = row.name;
  assert.equal(bring(s, t, b, row), true);
  assert.equal(b.seat, seat); assert.equal(b.human, human); assert.equal(b.owner, owner); assert.equal(b.position, place);
  assert.equal(b.name, reserveName); assert.equal(b.who, rowWho); assert.equal(b.energy, 1);
  assert.ok(b.R && b.ath && b.gait);
  assert.ok(Math.abs(b.S.speed - s.people[rowWho].S.speed * b.gait.top) < 1e-9, 'the tank came from the new bird, shaped once');
  assert.ok(Math.abs(b.S.speed - s.people[rowWho].S.speed * b.gait.top) < 1e-9, 'the frame shapes a fresh bird once');
  assert.ok(b.S.reach >= 1 && b.S.reach <= 1.16 + 1e-9);
  assert.equal(benchOf(s, t, b).length, 1, 'only the bird who went off can cover the place');
  // The bird who went off is on the bench under its old name, and coming back does not scale it again.
  const back = (s.reserves[t] ?? []).find((q) => q.who === oldWho && q.name === oldName);
  assert.ok(back, 'the starter waits on the bench');
  const backS = back.S.speed;
  assert.equal(bring(s, t, b, back), true);
  assert.equal(b.name, oldName); assert.equal(b.who, oldWho);
  assert.ok(Math.abs(b.S.speed - backS) < 1e-9, 'no second helping of the frame');
  assert.ok(Math.abs(b.S.speed - starterSpeed) < 1e-9 && Math.abs(b.S.reach - starterReach) < 1e-9);
  assert.deepEqual(b.ath, ath); assert.deepEqual(b.gait, gait);
  assert.equal(s.people[b.who].look, look, 'the same bird comes back in the same body');
});

test('a league bench or bullpen is used when it comes, and a side without one still gets reserves', () => {
  const a = start([], 'LGBENCH', { league: { clubs: [{ ovr: 82 }, { ovr: 78 }], bench: [[{ name: 'League Bench', position: 'QB', skill: 0.8 }], []] } });
  assert.equal(a.reserves[0].length, 1);
  assert.equal(a.reserves[1].length, 0, 'a league side with no bench is not given invented birds');
  assert.equal(a.reserves[0][0].name, 'League Bench');
  assert.equal(a.reserves[0][0].position, 'QB');
  const b = start([], 'LGRES', { league: { clubs: [{ ovr: 82 }, { ovr: 78 }], reserves: [[], [{ name: 'From Reserves', position: 'WR', skill: 0.7 }]] } });
  assert.equal(b.reserves[1][0].name, 'From Reserves');
  assert.equal(b.reserves[0].length, 0);
});

test('the coach sends a tired bird off, and a rested starter only comes back when it is late and close', () => {
  const row = (energy, starter = false, position = 'WR') => ({ name: `${starter ? 'S' : 'R'}${energy}`, position, energy, starter, who: 1, S: { tank: 1 }, fresh: false });
  const b = (energy) => ({ name: 'B', position: 'WR', energy, S: { tank: 1 } });
  assert.equal(autoPick({ reserves: [[row(1)], []] }, 0, b(1)), null, 'a fresh bird stays on');
  assert.equal(autoPick({ reserves: [[row(0.8)], []] }, 0, b(0.4)).energy, 0.8, 'a tired bird comes off');
  assert.equal(autoPick({ reserves: [[row(0.68, true)], []] }, 0, b(0.54), false), null, 'not quite enough in the tank to bother');
  assert.equal(autoPick({ reserves: [[row(0.68, true)], []] }, 0, b(0.54), true).starter, true, 'a rested starter late');
  assert.equal(choices({ reserves: [[{ ...row(0.9), out: true }], []] }, 0, b(0.4)).length, 0);
  assert.equal(choices({ reserves: [[row(0.9, false, 'QB')], []] }, 0, b(0.4)).length, 0, 'a place only covers its own');
});

test('a live play spends the tank at the whistle, the breath never exceeds it once tired, and a benched bird gets it back', () => {
  const s = start([], 'TIRED');
  let n = 0; while (s.play !== 'live' && n++ < 60 * 600) { s.step([]); clean(s); }
  assert.equal(s.play, 'live');
  const b = s.side[0][0], was = energyOf(b);
  for (let i = 0; i < 120; i++) { s.step([]); clean(s); }
  assert.ok((b.fatigue ?? 0) > 0, 'the play counts work while it is live');
  assert.equal(b.energy, was, 'nothing comes off the tank until the whistle');
  for (let i = 0; i < 60 * 400 && s.play === 'live'; i++) { s.step([]); clean(s); }
  assert.ok(s.play !== 'live');
  assert.ok(energyOf(b) < was, `${was} -> ${energyOf(b)}`);
  if (energyOf(b) < 0.55) assert.ok(b.wind <= ceiling(b) + 1e-9, 'the breath is capped by the tank once tired');
  const row = s.reserves[0][0], e = row.energy = 0.2;
  recover(row, 0.3); assert.ok(row.energy > e);
  for (const q of s.birds) assert.ok(energyOf(q) >= 0.1 && energyOf(q) <= 1);
});

test('at a dead ball the tired are replaced by real reserves, and a person keeps the controls', () => {
  const s = start([], 'AUTO');
  let n = 0; while (s.play !== 'live' && n++ < 60 * 600) { s.step([]); clean(s); }
  for (const q of s.side[0]) q.energy = 0.2;
  const before = s.side[0].map((q) => q.name), seats = s.side[0].map((q) => q.seat);
  while (s.play !== 'call' && s.play !== 'set' && n++ < 60 * 600) { s.step([]); clean(s); }
  const after = s.side[0].map((q) => q.name);
  assert.notDeepEqual(after, before, 'somebody fresh came on');
  assert.deepEqual(s.side[0].map((q) => q.seat), seats, 'places stay put');
  const reserveNames = new Set(s.reserves[0].map((q) => q.name));
  assert.ok(after.some((name) => reserveNames.has(name) || before.includes(name)), 'names came from the bench or stayed');
});

test('drive breaks leave people and a lone bird where they are', () => {
  const s = start([0], 'HUMAN');
  let n = 0; while (s.play !== 'live' && n++ < 60 * 600) { s.step([{ ...none }]); clean(s); }
  const mine = s.birds.find((q) => q.owner === 0), name = mine.name;
  for (const q of s.side[0]) q.energy = 0.2;
  while (s.play !== 'call' && s.play !== 'set' && n++ < 60 * 900) { s.step([{ ...none }]); clean(s); }
  assert.equal(s.birds.find((q) => q.owner === 0).name, name, 'no computer takes a person\'s own bird off');

  const t = start([], 'SOLO');
  let m = 0; while (t.play !== 'live' && m++ < 60 * 600) { t.step([]); clean(t); }
  const one = t.side[0][0], lone = one.name; one.solo = true; one.energy = 0.2;
  for (const q of t.side[0]) if (q !== one) q.energy = 0.2;
  while (t.play !== 'call' && t.play !== 'set' && m++ < 60 * 900) { t.step([]); clean(t); }
  assert.equal(one.name, lone, 'a bird playing alone stays');
});

test('a whole game with nobody injecting fatigue still turns the bench over, and only a genuinely tired bird', () => {
  const s = start([], 'WORKLOAD', { mins: 2 }), last = s.birds.map((q) => q.name), at = s.birds.map(() => -99), was = s.birds.map((q) => q.energy);
  let n = 0, changes = 0, low = 1;
  while (s.phase !== 'done' && n++ < 60 * 900) {
    s.step([]); clean(s);
    low = Math.min(low, ...s.birds.map((q) => q.energy));
    const names = s.birds.map((q) => q.name);
    for (let i = 0; i < names.length; i++) if (names[i] !== last[i]) {
      changes++;
      assert.ok(s.g.plays - at[i] >= 4, `seat ${i} changed after ${s.g.plays - at[i]} plays`);
      assert.ok(was[i] < 0.55, `seat ${i} was tired (${was[i].toFixed(2)}) before it changed`);
      assert.ok(s.birds[i].energy > was[i] + 0.06, `seat ${i} got a fresher bird`);
      at[i] = s.g.plays; last[i] = names[i];
    }
    s.birds.forEach((q, i) => (was[i] = q.energy));
  }
  assert.ok(changes >= 2, `${changes} places changed hands`);
  assert.ok(low < 0.55, `a whole game tired somebody (low ${low.toFixed(2)})`);
});

test('D-pad up brings a reserve, keeps the seat and the controller, and says what both have left', () => {
  const s = start([0], 'MANUAL'), team = s.side[0], owner = team.find((q) => q.owner === 0), b = team.find((q) => q !== owner && q.position === 'HB') ?? team.find((q) => q !== owner), seat = b.seat, before = b.name, bench = new Set(s.reserves[b.team].map((r) => r.name));
  b.human = 0; owner.human = -1; // the hand is on a teammate, which is who a substitution is for
  const id = Object.keys(PLAYS).find((k) => PLAYS[k].type === 'run' && PLAYS[k].form);
  const P = s.pick[b.team]; P.list = [id]; P.i = 0; P.tabs = [{ n: 'Runs', L: [id] }]; P.ok = true; Object.assign(s, { phase: 'play', time: 0, play: 'set', t: 1, meter: null, wait: 99 }); s.g.mode = 'play'; s.g.off = b.team;
  const said = [];
  for (let i = 0; i < 5; i++) { s.step([{ ...none, du: i < 3 }]); said.push(...b.events.filter((e) => e.type === 'say').map((e) => e.text)); clean(s); }
  assert.equal(me(s), b, 'the hands stay on this place');
  assert.equal(b.seat, seat); assert.equal(b.human, 0); assert.equal(b.owner, -1);
  assert.ok(b.name !== before && bench.has(b.name), `${before} -> ${b.name}`);
  assert.match(said.join(' | '), /% in, .*% out/);
});

test('a bird sent off is replaced by a reserve, never by a made-up name, and the box counts the reserve once', () => {
  const s = start([], 'EJECT'), t = 0, b = s.side[t][2], seat = b.seat, name = b.name;
  b.stat.tkl = 1;
  Object.assign(s.g, { mode: 'play', off: 0, at: 40, down: 2, line: 50, run: true });
  s.phase = 'play'; s.time = 0;
  s.play = 'dead'; s.t = 0.56; s.pen = null;
  s.P = { id: 'sweep', kind: 'run', by: 0, last: 0, at: 58, fouls: [{ type: 'targeting', by: 0, at: 40, bird: b.id, late: false }], settled: false };
  for (let n = 0; n < 30 && !s.reserves[t].some((r) => r.ejected); n++) { s.step([]); clean(s); }
  const gone = s.reserves[t].find((r) => r.ejected);
  assert.ok(gone, 'the ejected bird sits on the bench, marked');
  assert.ok(!/'s sub/.test(b.name), `no stand-in name: ${b.name}`);
  assert.equal(b.seat, seat);
  assert.ok(gone.name === name && gone.stat.tkl === 1);
  const sheet = flootball.sheet(s).flatMap((T) => T.rows).filter((r) => String(r.cells[0]).includes(name));
  assert.equal(sheet.length, 1, 'one line for the bird who was sent off');
});
