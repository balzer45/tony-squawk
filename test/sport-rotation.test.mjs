// The bench of the field sports: the shared words on a screen, how tired a bird is, who the league has warm, and the swap itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { SPORTS } from '../src/party/sportKinds.js';
import * as L from '../src/party/sportLeague.js';
import { POST_IDS } from '../src/party/parkBall.js';
import { autoPick, ceiling, choices, clipName, energyOf, legs, load, playerLabel, prepare, recover, rotate, touch } from '../src/party/sportRotation.js';

const folk = (n, extra = {}) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: -1, ...extra }));
const person = [{ name: 'Tony', level: 80 }], entrant = [{ name: 'Tony', mods: {}, look: {}, key: 'P1', human: 0 }];

test('a label says the name and the place, shortens only the name, and never says a word twice', () => {
  assert.equal(playerLabel({ name: 'Tony Squawk', position: 'QB' }), 'Tony Squawk, QB');
  assert.equal(playerLabel({ name: 'Tony Squawk' }), 'Tony Squawk');
  assert.equal(playerLabel({}), 'Flamingo');
  assert.equal(playerLabel({ name: 'Tony QB', position: 'QB' }), 'Tony QB');
  assert.equal(playerLabel({ name: 'Tony  Tony   Squawk', position: 'WR' }), 'Tony Squawk, WR');
  for (let limit = 4; limit < 46; limit++) {
    const long = { name: 'Bartholomew Featherstonehaugh', position: 'TE' }, t = playerLabel(long, 'TE', limit);
    assert.ok(t.length <= limit, `${limit} ${t}`); assert.ok(t.endsWith('TE') || t.endsWith('…'), `${limit} ${t}`);
  }
  assert.equal(playerLabel({ name: 'Bartholomew Featherstonehaugh', position: 'TE' }, 'TE', 12), 'Barthol…, TE');
  assert.equal(clipName('Alexander', 5), 'Alex…'); assert.equal(clipName('short', 99), 'short');
});

test('energy is nought to one, work costs more without a tank, rest never passes one, and the factors stay in their band', () => {
  assert.equal(energyOf({}), 1); assert.equal(energyOf({ energy: NaN }), 1); assert.equal(energyOf({ energy: 3 }), 1); assert.equal(energyOf({ energy: -2 }), 0);
  const small = { energy: 1, S: { tank: 1 } }, big = { energy: 1, S: { tank: 4 } };
  load(small, 0.3); load(big, 0.3); assert.ok(small.energy < big.energy && big.energy < 1, `${small.energy} ${big.energy}`);
  const spent = { energy: 1, wind: 1 }; load(spent, 40); assert.equal(spent.energy, 0.10); assert.ok(spent.wind <= ceiling(spent) + 1e-9, 'breath stops at the ceiling, not at the energy itself');
  recover(spent, 5); assert.equal(spent.energy, 1); recover(spent, 1); assert.equal(spent.energy, 1);
  for (const e of [0, 0.1, 0.5, 1]) {
    const b = { energy: e }; assert.ok(ceiling(b) > 0.6 && ceiling(b) <= 1); assert.ok(legs(b) >= 0.9 && legs(b) <= 1); assert.ok(touch(b) >= 0.92 && touch(b) <= 1);
    assert.ok(ceiling(b) <= legs(b) && legs(b) <= touch(b));
  }
});

test('a game with no league warms the same bench every time, only in the places that are on the field, and adds nobody', () => {
  const make = () => new PartySim('flootball', folk(22), { seed: 'quick', skill: 0.5 });
  const a = make(), b = make(), had = a.birds.length;
  prepare(a, 'floot'); assert.equal(a.birds.length, had);
  assert.equal(a.rng.next(), b.rng.next());   // the match's own dice are untouched
  prepare(b, 'floot');
  const shape = (s) => s.reserves.map((R) => R.map((r) => `${r.name}/${r.position}`).sort());
  assert.deepEqual(shape(a), shape(b)); assert.ok(a.reserves[0].length >= 3 && a.reserves[1].length >= 3);
  for (const t of [0, 1]) for (const r of a.reserves[t]) {
    const places = new Set(a.birds.filter((x) => x.team === t).map((x) => x.position));
    assert.ok(a.birds.every((x) => x.position), 'every bird knows its place');
    assert.ok(places.has(r.position), `${r.position} is not on that field`); assert.equal(r.starter, false); assert.equal(r.energy, 1); assert.equal(r.stat, null);
    assert.ok(a.people[r.who]?.S, 'a reserve has its own numbers to play with');
  }
  assert.ok(a.people.length > had);                                             // they live on the bench, not on the field
  // a party or board round keeps exactly its own cast: a short side gets no invented stand-ins
  for (const [id, n, extra] of [['baseball', 6, {}], ['soccer', 6, {}], ['flootball', 8, {}]]) {
    const small = new PartySim(id, folk(n), { seed: 'party', skill: 0.5, extra }); prepare(small, id === 'baseball' ? 'baseball' : id === 'soccer' ? 'pitch' : 'floot');
    assert.deepEqual(small.reserves.flat(), [], `${id}: nobody who is not in the game`);
    assert.equal(small.people.length, small.birds.length, `${id}: no stranger on the bench`);
    assert.ok(small.birds.every((b) => b.position && b.starter === true && b.energy === 1), id);
  }
  const soccer = new PartySim('soccer', folk(22), { seed: 'quick', extra: { pitch: { size: 11, mins: 2, level: 'draw' } } });
  prepare(soccer, 'pitch');
  assert.ok(soccer.reserves.flat().every((r) => ['GK', 'DF', 'MF', 'FW'].includes(r.position)));
});

test('a league match warms up its own birds, in exact places, and the ballpark keeps its bullpen', () => {
  for (const sport of Object.keys(SPORTS)) {
    const S = L.newLeague({ sport, seed: `rot ${sport}`, games: Object.keys(SPORTS[sport].long).map(Number)[0] });
    L.seatHumans(S, person); const V = L.sidesOf(S, entrant, () => null), M = L.fieldOf(S, entrant, 0.5, V.folk);
    assert.equal(M.bench.length, 2, sport); assert.ok(Array.isArray(M.pens), sport);
    for (const t of [0, 1]) for (const r of M.bench[t]) {
      const p = S.birds[r.bird]; assert.ok(p, `${sport} ${r.bird} is a real bird`); assert.equal(p.name.split(' ')[0].length > 0, true);
      if (sport === 'park') assert.ok(POST_IDS.includes(r.position) && r.position !== 'P', `${sport} ${r.position}`); else assert.ok(Object.hasOwn(SPORTS[sport].pos, r.position), `${sport} ${r.position}`);
      assert.ok(r.name && r.skill > 0 && r.skill < 1 && r.look && r.mods);
    }
    if (sport === 'park') assert.ok(M.pens.some((L2) => L2.length), 'the bullpen is still there');
    else assert.deepEqual(M.pens.map((L2) => L2.length), [0, 0]);
    const called = [...M.birds.map((b) => b.name), ...M.bench.flat().map((r) => r.name)];
    assert.equal(new Set(called).size, called.length, `${sport}: two birds answer to one name`);
    const game = SPORTS[sport].game, s = new PartySim(game, M.birds, { seed: `rot ${sport}`, skill: 0.5, extra: sport === 'floot' ? { floot: { size: 11, mins: 1, sides: 'mixed', only: '', throws: 'place', league: { clubs: M.clubs, pens: M.pens, reserves: M.bench } } } : sport === 'pitch' ? { pitch: { what: 'game', size: 11, mins: 1, shape: '433', level: 'draw', sides: 'mixed', league: { clubs: M.clubs, pens: M.pens, reserves: M.bench } } } : { base: { innings: 3, hit: 'zone', pitch: 'meter', arm: 'aim', sides: 'mixed', league: { clubs: M.clubs, pens: M.pens, reserves: M.bench } } } });
    prepare(s, sport === 'park' ? 'baseball' : sport, M.bench);
    assert.equal(s.reserves.flat().length, M.bench.flat().length, sport);
    const onField = new Set(s.birds.map((b) => b.position)), bench = new Set(s.reserves.flat().map((r) => r.position));
    for (const q of bench) assert.ok(onField.has(q), `${sport}: nobody plays ${q}`);
    assert.equal(rotate(s, 0, s.birds[0], { position: 'nonsense', who: 0 }), false, sport);
  }
});

test('breath comes back only as far as the legs have left in the team sports, and all the way in the others', () => {
  const rest = (s, b, n = 480) => { let top = 0; for (let i = 0; i < n; i++) { s.pace(b, { run: false }, 0, 1 / 60, { run: false }); top = Math.max(top, b.wind); } return top; };
  for (const [id, n, extra] of [['soccer', 22, { pitch: { size: 11, mins: 2, level: 'draw' } }], ['flootball', 22, {}], ['baseball', 6, {}], ['hoops', 10, {}]]) {
    const s = new PartySim(id, folk(n), { seed: 'breath', skill: 0.5, extra }), b = s.birds[0];
    b.energy = 0.4; b.wind = 0.12; b.sprint = b.blown = false;
    const top = rest(s, b);
    assert.ok(Math.abs(b.wind - ceiling(b)) < 0.02, `${id} settled at ${b.wind}, not ${ceiling(b)}`);
    assert.ok(top <= ceiling(b) + 1e-9, `${id} breathed back through its ceiling: ${top}`);
    b.energy = 1; b.wind = 0.12; rest(s, b); assert.equal(b.wind, 1, `${id} a fresh bird fills the bar`);
  }
  const other = new PartySim('flamingoal', folk(6), { seed: 'breath', skill: 0.5 }), q = other.birds[0];
  assert.equal(q.energy, undefined, 'the other games have no long tank'); q.wind = 0.12; rest(other, q); assert.equal(q.wind, 1);
  // and in a match played by the real steps, nobody's breath ever sits above what the legs allow
  const match = new PartySim('soccer', folk(22), { seed: 'breath', skill: 0.5, extra: { pitch: { size: 11, mins: 2, level: 'draw' } } });
  for (let i = 0; i < 900; i++) { match.step([]); for (const b of match.birds) if (Number.isFinite(b.energy) && b.energy < 0.995) assert.ok(b.wind <= ceiling(b) + 1e-9, `step ${i}: ${b.name} at ${b.wind} of ${ceiling(b)}`); }
});

test('the bench answers to either name, and a game with a league never invents a stand-in', () => {
  const S = L.newLeague({ sport: 'floot', seed: 'alias' }); L.seatHumans(S, person);
  const V = L.sidesOf(S, entrant, () => null), M = L.fieldOf(S, entrant, 0.5, V.folk);
  assert.deepEqual(M.reserves, M.bench, 'one bench, two names');
  const extra = (league) => ({ floot: { size: 11, mins: 1, sides: 'mixed', only: '', throws: 'place', league } }), birds = () => L.fieldOf(S, entrant, 0.5, V.folk).birds;
  const warm = new PartySim('flootball', birds(), { seed: 'alias', skill: 0.5, extra: extra({ clubs: M.clubs, pens: M.pens, bench: M.bench }) });
  prepare(warm, 'floot');                              // the caller forgot the rows: the game's own league says who is warm
  assert.equal(warm.reserves.flat().length, M.bench.flat().length);
  assert.ok(warm.reserves.flat().every((r) => S.birds[r.bird]));
  const bare = new PartySim('flootball', birds(), { seed: 'alias', skill: 0.5, extra: extra({ clubs: M.clubs, pens: M.pens }) });
  prepare(bare, 'floot');
  assert.deepEqual(bare.reserves.flat(), [], 'a league with nobody on the bench gets no guests');
  assert.equal(bare.people.length, bare.birds.length);
  // a row that came without a face still gets one, so no model is ever built from nothing
  const lookless = new PartySim('flootball', folk(22), { seed: 'look', skill: 0.5 });
  prepare(lookless, 'floot', [[{ name: 'Nobody', position: 'QB', mods: {}, skill: 0.5, bird: 'x1' }], []]);
  const row = lookless.reserves[0][0];
  assert.ok(row.look && row.look.palette, 'a stand-in always has a face'); assert.equal(lookless.people[row.who].look, row.look);
});

test('birds come and go all match without the bench growing or a rating being counted twice', () => {
  const s = new PartySim('flootball', folk(22), { seed: 'again', skill: 0.5 }); prepare(s, 'floot');
  const people = s.people.length, shape = s.reserves.map((R) => R.length), snap = s.people.map((p) => ({ ...p.S })), faces = s.people.map((p) => p.look);
  const qb = s.birds.find((b) => b.team === 0 && b.position === 'QB'), owns = new Map(); qb.stat.cmp = 1; qb.energy = 0.3;
  for (let k = 0; k < 6; k++) {
    const row = s.reserves[0].find((r) => r.position === 'QB'), fresh = row.fresh;
    assert.ok(row, 'somebody is always waiting to come on'); assert.equal(rotate(s, 0, qb, row), true);
    assert.equal(row.fresh, fresh, 'the answer about the S does not change because it was asked afterwards');
    assert.equal(qb.position, 'QB'); assert.equal(qb.stat.cmp, k % 2, 'the book travels with the bird, once');
    const kept = owns.get(qb.who); if (kept) assert.equal(qb.S, kept, 'the numbers a bird went off with come back with it'); owns.set(qb.who, qb.S);
    if (fresh) qb.S.speed *= 0.97;                     // what a sport does with a raw S
  }
  assert.equal(s.people.length, people); assert.deepEqual(s.reserves.map((R) => R.length), shape);
  s.people.forEach((p, i) => { assert.equal(p.S.speed, snap[i].speed, 'a rating is never scaled twice'); assert.equal(p.look, faces[i]); });
  assert.ok(s.reserves.flat().every((r) => r.look && r.look.palette && r.name && r.who >= 0));
});

test('two birds change places: only who is who travels, never the controllers, the side or the seat', () => {
  const s = new PartySim('flootball', folk(22), { seed: 'swap', skill: 0.5 }); prepare(s, 'floot');
  const out = s.birds.find((b) => b.team === 0 && b.position === 'QB'), res = s.reserves[0].find((r) => r.position === 'QB');
  assert.ok(out && res, 'a quarterback to rest and one to bring on');
  Object.assign(out.stat, { cmp: 2, att: 4 }); out.energy = 0.35; out.sprint = true; out.blown = true; out.zip = 1;
  const keys = Object.keys(out.stat).sort(), kept = { human: out.human, seat: out.seat, slot: out.slot, team: out.team, id: out.id, bird: out.bird, who: out.who, name: out.name, S: s.people[out.who].S };
  const base = { ...s.people[res.who].S };
  assert.equal(res.fresh, true);
  assert.equal(rotate(s, 0, out, res), true);
  assert.equal(out.name, res.name); assert.equal(out.who, res.who); assert.equal(out.bird, res.bird); assert.equal(out.skill, res.skill);
  assert.equal(out.energy, 1); assert.equal(out.sprint, false); assert.equal(out.blown, false); assert.equal(out.zip, 0);
  assert.equal(out.human, kept.human); assert.equal(out.seat, kept.seat); assert.equal(out.slot, kept.slot); assert.equal(out.team, kept.team); assert.equal(out.id, kept.id);
  assert.deepEqual(Object.keys(out.stat).sort(), keys); assert.ok(Object.values(out.stat).every((v) => v === 0), 'the one coming on starts a fresh book');
  assert.notEqual(out.S, s.people[res.who].S); assert.equal(out.S.speed, base.speed);          // the numbers handed over are the reserve's own, unscaled
  const back = s.reserves[0].find((r) => r.bird === kept.bird);
  assert.ok(back, 'the one who came off waits on the bench'); assert.equal(back.stat.cmp, 2); assert.equal(back.energy, 0.35); assert.equal(back.fresh, false);
  assert.equal(back.S, kept.S);
  // and he can come back, with what he had done
  const again = s.reserves[0].find((r) => r.bird === kept.bird);
  assert.equal(rotate(s, 0, out, again), true); assert.equal(out.stat.cmp, 2); assert.equal(out.stat.att, 4);
  assert.equal(out.name, kept.name); assert.equal(out.human, kept.human); assert.equal(out.bird, kept.bird);
  // the ones who may not be moved
  const one = s.birds.find((b) => b.team === 1 && b.position === 'QB'), spare = s.reserves[1].find((r) => r.position === 'QB');
  one.solo = true; assert.equal(rotate(s, 1, one, spare), false); one.solo = false;
  one.out = true; assert.equal(rotate(s, 1, one, spare), false); one.out = false;
  one.ejected = true; assert.equal(rotate(s, 1, one, spare), false); one.ejected = false;
  assert.equal(rotate(s, 1, one, { ...spare }), false, 'a row that is not on the bench');
  const other = s.reserves[1].find((r) => r.position !== one.position); if (other) assert.equal(rotate(s, 1, one, other), false, 'a place it cannot cover');
});

test('a tired bird comes off for a warmer one of the same place, and whoever has just come off is not sent straight back on', () => {
  const s = new PartySim('soccer', folk(22), { seed: 'tired', extra: { pitch: { size: 11, mins: 2, level: 'draw' } } }); prepare(s, 'pitch');
  const out = s.birds.find((b) => b.team === 0 && b.position === 'GK');
  out.energy = 0.4;
  const warm = choices(s, 0, out); assert.ok(warm.length); assert.ok(warm.every((r) => r.position === 'GK'));
  for (let i = 1; i < warm.length; i++) assert.ok(energyOf(warm[i - 1]) >= energyOf(warm[i]));
  assert.equal(autoPick(s, 0, out), warm[0]);
  out.energy = 0.9; assert.equal(autoPick(s, 0, out), null, 'a fresh bird stays on');
  out.energy = 0.5; for (const r of s.reserves[0]) r.energy = 0.6;
  assert.equal(autoPick(s, 0, out), null, 'a little warmer is not enough to churn');
  assert.deepEqual(choices(s, 0, { position: 'nowhere' }), [], 'nobody covers a place nobody plays');
  const rest = s.reserves[0][0]; rest.starter = true; rest.energy = 0.8;
  assert.equal(autoPick(s, 0, out, true), rest, 'late, a rested starter comes back');
  assert.equal(rotate(s, 0, out, rest), true);
  assert.equal(autoPick(s, 0, s.birds.find((b) => b.team === 0 && b.position === 'GK')), null, 'the one who just came on is fit');
});

test('whoever came off the bench is in the book once, with the numbers he really made, and nobody else is', () => {
  const S = L.newLeague({ sport: 'floot', seed: 'book rot', clock: 1 });
  L.seatHumans(S, person); const V = L.sidesOf(S, entrant, () => null), M = L.fieldOf(S, entrant, 0.5, V.folk);
  const s = new PartySim('flootball', M.birds, { seed: 'book rot', skill: 0.5, extra: { floot: { size: 11, mins: 1, sides: 'mixed', only: '', throws: 'place', league: { clubs: M.clubs, pens: M.pens, reserves: M.bench } } } });
  prepare(s, 'floot', M.bench);
  const out = s.birds.find((b) => b.team === 0 && b.position === 'WR'), res = s.reserves[0].find((r) => r.position === 'WR');
  assert.ok(out && res);
  out.stat.rec = 3; out.stat.yds = 44; assert.equal(rotate(s, 0, out, res), true);
  out.stat.rec = 1; out.stat.yds = 9;
  const B = L.booked(S, s);
  assert.ok(B.box[out.bird], 'the one on the field is counted');
  assert.equal(B.box[out.bird].g, 1); assert.equal(B.box[out.bird].rec, Math.round(1 * B.k));
  const waited = [...s.reserves[0], ...s.reserves[1]].filter((r) => !r.stat);
  assert.ok(waited.length > 0);
  for (const r of waited) assert.ok(!B.box[r.bird], `${r.name} never played and is not in the book`);
});
