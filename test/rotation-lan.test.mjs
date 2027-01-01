// The bench over a LAN. A substitution only changes who is standing in a seat, so the other computers have to end up with the same names, the same
// places, the same tired legs and the same book. Real leagues, real PartySims and the real Teller and Listener, no pictures and no network.
//
// Flamingsketball is finished on the guest: GuestWire.reseat measures the bird who walked on from this computer's own people before it is played
// ahead, so the last test compares his numbers and not only his name. The field sports still keep the outgoing bird's numbers on the guest, because
// sportRotation.rotate shapes the body (gait, reach) on the host as well; nothing there reads S on a guest, so that is reported, not pinned.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import * as L from '../src/party/sportLeague.js';
import { SPORTS } from '../src/party/sportKinds.js';
import { POST_IDS } from '../src/party/parkBall.js';
import { Listener, Teller } from '../src/net/graph.js';
import { GuestWire, REST } from '../src/net/wire.js';
import { bench } from '../src/party/pitch.js';
import { bring } from '../src/party/flootball.js';
import { changes } from '../src/party/hoopsCoach.js';
import { order } from '../src/party/hoopsOrders.js';
import { energyOf, rotate } from '../src/party/sportRotation.js';

const PEOPLE = [{ name: 'Tony Squawk', level: 80 }, { name: 'Ada Plume', level: 77 }];
const ENTRANTS = PEOPLE.map((p, i) => ({ name: p.name, key: `P${i + 1}`, mods: {}, look: {}, human: i }));
const PLACES = { floot: Object.keys(SPORTS.floot.pos), pitch: Object.keys(SPORTS.pitch.pos), park: POST_IDS };
const copy = (o) => JSON.parse(JSON.stringify(o));
const total = (st) => Object.values(st ?? {}).reduce((n, v) => n + (Number.isFinite(v) ? v : 0), 0);

/** The recipe the room hands to every computer: the real league's line-ups, and the bench it warms for each side. */
function recipe(sport, humans = 1, seed = `ROT-LAN ${sport}`) {
  const S = L.newLeague({ sport, seed }), ps = PEOPLE.slice(0, humans).map((p) => ({ name: p.name, level: p.level })), es = ENTRANTS.slice(0, humans);
  L.seatHumans(S, ps);
  const V = L.sidesOf(S, es, () => null), picks = humans > 1 ? V.folk.map((f, i) => ({ ...f, side: i })) : V.folk;
  return { S, M: L.fieldOf(S, es, 0.5, picks) };
}
const extraOf = (sport, M) => {
  const league = { clubs: M.clubs, pens: M.pens, reserves: M.bench };
  return sport === 'floot' ? { floot: { size: 11, mins: 1, sides: 'mixed', only: '', throws: 'place', league } }
    : sport === 'pitch' ? { pitch: { what: 'game', size: 11, mins: 1, shape: '433', level: 'draw', sides: 'mixed', league } }
      : { base: { innings: 3, hit: 'zone', pitch: 'meter', arm: 'aim', sides: 'mixed', league } };
};

/** Both computers build the same match from the same recipe; then only the host runs it and the guest has what the wire said. */
function pair(sport, { humans = 1, seed = `ROT-LAN ${sport}` } = {}) {
  const { S, M } = recipe(sport, humans, seed), game = SPORTS[sport].game, extra = extraOf(sport, M);
  const a = new PartySim(game, copy(M.birds), { seed, skill: 0.5, extra: copy(extra) });
  const b = new PartySim(game, copy(M.birds), { seed, skill: 0.5, extra: copy(extra) });
  const T = new Teller(a), ear = new Listener(b);
  const sync = () => { ear.apply(copy(T.diff())); return b; };
  /** One frame of the host, as HostWire.push does it: events and marks are read off every step. */
  const run = (n, each) => {
    for (let i = 0; i < n; i++) {
      a.step([]); for (const q of a.birds) q.events.length = 0; a.marks.length = 0;
      const keep = each?.(i); if (i % 20 === 19) sync(); if (keep === false) break;
    }
    sync(); return a;
  };
  return { S, M, a, b, game, extra, T, ear, sync, run };
}

// What the graph never sends (graph.js SKIP), and what belongs to one computer alone: numbers of the body are built from the same recipe everywhere,
// and a player's own input and mind are their own business.
const OWN = new Set(['S', 'look', 'mods', 'mind', 'inp', 'events', 'held', 'kits', 'cars', 'human', 'ai', 'benched', 'people', 'bench', '__proto__']);
const plain = (v) => v !== null && typeof v === 'object' && !ArrayBuffer.isView(v) && !(v instanceof Map) && !(v instanceof Set);
/** Everything both computers hold has to be the same, field by field, all the way down. */
function agree(a, b, tag, seen = new Set()) {
  if (!plain(a) || !plain(b) || seen.has(a)) return; seen.add(a);
  for (const k of Object.keys(a)) {
    if (OWN.has(k)) continue; const x = a[k], y = b[k];
    if (typeof x === 'function' || x === undefined) continue;
    if (plain(x)) {
      assert.ok(plain(y), `${tag}.${k} is missing on the guest`); assert.equal(Array.isArray(y), Array.isArray(x), `${tag}.${k}`);
      if (Array.isArray(x)) assert.equal(y.length, x.length, `${tag}.${k} length`); agree(x, y, `${tag}.${k}`, seen);
    } else if (typeof x === 'number') {
      if (!Number.isFinite(x) || !Number.isFinite(y)) assert.ok(Object.is(x, y), `${tag}.${k}: ${x} / ${y}`);
      else assert.ok(Math.abs(x - y) <= 2e-4, `${tag}.${k}: ${x} / ${y}`);
    } else assert.equal(y, x, `${tag}.${k}`);
  }
}
/** Both computers, the field and the bench, bird by bird. */
function agreeMatch(a, b, tag) {
  assert.equal(b.birds.length, a.birds.length, `${tag}: the field`);
  a.birds.forEach((q, i) => agree(q, b.birds[i], `${tag} bird ${i}`));
  assert.deepEqual(b.reserves.map((T) => T.length), a.reserves.map((T) => T.length), `${tag}: the bench`);
  a.reserves.forEach((T, t) => T.forEach((r, i) => agree(r, b.reserves[t][i], `${tag} bench ${t}.${i}`)));
}

test('the bench a league match warms is built the same on both computers, with real ids, and every place both teams put out has a cover', () => {
  for (const sport of ['floot', 'pitch', 'park']) {
    const { S, M, a, b, sync } = pair(sport, { humans: 2 }), ids = new Set(Object.keys(S.birds));
    sync();
    assert.equal(a.reservesKind, sport);
    assert.equal(a.reserves.length, 2, sport);
    for (const t of [0, 1]) {
      const side = a.birds.filter((q) => q.team === t), on = new Set(side.map((q) => q.position));
      assert.ok(M.bench[t].length > 0, `${sport} side ${t} brings a bench`);
      assert.equal(a.reserves[t].length, M.bench[t].length, `${sport} side ${t}: the whole bench came along`);
      for (const row of M.bench[t]) {
        assert.ok(ids.has(row.bird), `${sport}: ${row.bird} is a real bird of the league`);
        assert.ok(PLACES[sport].includes(row.position), `${sport}: ${row.position} is a place of this sport`);
        if (sport === 'park') assert.notEqual(row.position, 'P', 'pitchers wait in the bullpen, not on the bench');
      }
      for (const r of a.reserves[t]) {
        assert.ok(on.has(r.position), `${sport} side ${t}: nobody on that side plays ${r.position}`);
        assert.ok(ids.has(r.bird), `${sport}: bench ${r.bird}`);
        assert.equal(r.starter, false); assert.equal(r.energy, 1); assert.equal(r.stat, null);
      }
      // nobody is on the field and on the bench at once, and no id is used twice on one side
      const birds = new Set([...side.map((q) => q.bird), ...a.reserves[t].map((r) => r.bird)]);
      assert.equal(birds.size, side.length + a.reserves[t].length, `${sport} side ${t}: a bird is in two places`);
      assert.deepEqual([...new Set(side.map((q) => q.name))].length, side.length, `${sport} side ${t}: two birds with one name`);
    }
    agreeMatch(a, b, `${sport} before a ball is thrown`);
  }
});

test('a stand-in brought on at a break in Flootball is the same bird in the same place elsewhere, and his numbers wait with him', () => {
  const { a, b, sync, run } = pair('floot', { humans: 2 });
  run(60 * 20);
  const out = a.birds.find((q) => q.team === 0 && q.human < 0 && q.seat && q.position === 'WR'), row = a.reserves[0].find((r) => r.position === 'WR');
  assert.ok(out && row, 'a receiver to rest and a fresh one to bring on');
  const was = { name: out.name, bird: out.bird, seat: out.seat };
  Object.assign(out.stat, { rec: 4, yds: 55, tds: 1 }); out.energy = 0.31; out.sprint = true; out.blown = true; out.zip = 1;
  assert.equal(bring(a, 0, out, row), true);
  sync();
  const g = b.birds[out.id];
  assert.equal(g.name, out.name, 'the same name on the other computer'); assert.equal(g.bird, out.bird, 'under the same real id');
  assert.equal(g.position, 'WR', 'the place on the field does not change with the bird'); assert.equal(g.seat, was.seat); assert.equal(g.starter, out.starter);
  assert.ok(energyOf(g) > 0.9, `a rested bird comes on: ${energyOf(g)}`); assert.equal(total(g.stat), 0, 'the one coming on starts a fresh book');
  assert.equal(Object.keys(g.stat).length, Object.keys(out.stat).length, 'the same book, empty');
  const off = b.reserves[0].find((r) => r.bird === was.bird);
  assert.ok(off, 'the tired receiver is on the bench in his own name'); assert.equal(off.name, was.name);
  assert.equal(off.stat.rec, 4); assert.equal(off.stat.yds, 55); assert.equal(off.stat.tds, 1); assert.equal(off.energy.toFixed(3), '0.310'); assert.equal(off.fresh, false);
  agreeMatch(a, b, 'floot after one change');
  // numbers the stand-in makes travel on the object the wire made for him
  a.birds[out.id].stat.rec = 3; a.birds[out.id].stat.yds = 21;
  sync();
  assert.equal(b.birds[out.id].stat.rec, 3); assert.equal(b.birds[out.id].stat.yds, 21);
  // and he can come back, with everything he did
  const stand = out.name, standBird = out.bird;
  assert.equal(bring(a, 0, a.birds[out.id], a.reserves[0].find((r) => r.bird === was.bird)), true);
  sync();
  assert.equal(b.birds[out.id].name, was.name); assert.equal(b.birds[out.id].bird, was.bird);
  assert.equal(b.birds[out.id].stat.rec, 4); assert.equal(b.birds[out.id].stat.yds, 55);
  assert.equal(total(a.birds[out.id].stat), total(b.birds[out.id].stat), 'no number is dropped on the way back');
  const sat = b.reserves[0].find((r) => r.bird === standBird);
  assert.ok(sat && sat.name === stand && sat.stat.rec === 3 && sat.stat.yds === 21, 'the stand-in keeps what he did while he waits');
  agreeMatch(a, b, 'floot after the tired receiver returns');
});

test('soccer: the half-time change and a stoppage swap land the same bird in the same place on the other computer', () => {
  const { a, b, sync, run } = pair('pitch', { humans: 1 }), me = a.birds.find((q) => q.human === 0);
  const victim = a.birds.find((q) => q.team === 0 && q.human < 0 && q.seat), was = { name: victim.name, bird: victim.bird, seat: victim.seat, place: victim.position };
  victim.energy = 0.30; victim.stat.pa = 12; victim.stat.gl = 2; me.energy = 0.10;
  a.play = 'live'; a.clock = a.len + 30; a.more = 2;
  run(60 * 60, () => a.half !== 2);
  assert.equal(a.half, 2, 'the half ended');
  sync();
  const now = b.birds[victim.id];
  assert.notEqual(now.name, was.name, 'a fresh bird is on, on both computers'); assert.equal(now.name, a.birds[victim.id].name);
  assert.equal(now.position, was.place); assert.equal(now.seat, was.seat);
  assert.ok(energyOf(now) > 0.9, `${energyOf(now)}`); assert.equal(total(now.stat), 0, 'his own book starts again');
  const off = b.reserves[0].find((r) => r.bird === was.bird);
  assert.ok(off, 'the tired bird waits on the bench'); assert.equal(off.name, was.name); assert.ok(energyOf(off) < 0.6, `${energyOf(off)}`);
  assert.equal(off.stat.pa, 12); assert.equal(off.stat.gl, 2, 'what he did goes with him to the bench');
  assert.equal(b.birds.find((q) => q.human === 0).name, me.name, 'a player keeps their own bird');
  agreeMatch(a, b, 'soccer at half time');
  // a stoppage: a player brings a rested stand-in on for their tiredest bird
  a.play = 'dead'; a.t = 0; a.wait = 3;
  const tired = a.side[me.team].filter((q) => q !== me && q.human < 0 && q.seat).sort((p, q) => energyOf(p) - energyOf(q))[0], out = { name: tired.name, bird: tired.bird, place: tired.position };
  tired.energy = 0.2;
  const id = tired.id, before = a.birds[id].name;
  bench(a, me); a.time += 0.7; bench(a, me);   // the game asks for a second press a moment later, so a slipped thumb changes nothing
  assert.notEqual(a.birds[id].name, before, 'the swap is made');
  sync();
  const on = b.birds[id];
  assert.notEqual(on.name, out.name); assert.equal(on.position, out.place, 'a stand-in covers its own place only');
  assert.ok(energyOf(on) > 0.6, `${energyOf(on)}`); assert.equal(total(on.stat), 0);
  assert.ok(b.reserves[me.team].some((r) => r.bird === out.bird && energyOf(r) <= 0.25), 'the tired one sits down with what is left of him');
  agreeMatch(a, b, 'soccer after a stoppage swap');
});

test('the ballpark: a rested arm comes out of the bullpen with his book, and a bench change swaps the batting order round', () => {
  const { a, b, sync } = pair('park', { humans: 1 });
  const arm = () => a.birds[a.arm[1 - a.bat]];
  for (let i = 0; i < 60 * 200 && !a.left.length; i++) { const P = arm(); P.energy = P.gas = 0.12; a.step([]); for (const q of a.birds) q.events.length = 0; a.marks.length = 0; if (i % 15 === 14) sync(); }
  sync();
  assert.equal(a.left.length, 1, 'somebody came out of the bullpen');
  assert.equal(b.left.length, 1, 'and the other computer saw him go');
  const left = a.left[0], seen = b.left[0];
  assert.equal(seen.bird, left.bird); assert.deepEqual(seen.stat, left.stat, 'the arm leaves with what he did');
  assert.ok(seen.stat.np > 0, `${seen.stat.np}`);
  assert.equal(b.pens[0].length + b.pens[1].length, a.pens[0].length + a.pens[1].length, 'the pen is the same length');
  assert.equal(b.birds[a.arm[1 - a.bat]].name, arm().name, 'the new arm is on the mound on both computers');
  assert.equal(b.birds[a.arm[1 - a.bat]].bird, arm().bird);
  // a tired fielder makes way between innings, and the change is a change of who, not of where
  const f = a.birds.find((q) => q.team === 0 && q.human < 0 && q.position === 'CF'), row = a.reserves[0].find((r) => r.position === 'CF');
  assert.ok(f && row, 'a centre fielder to rest and one to bring on');
  const was = { name: f.name, bird: f.bird, seat: f.seat };
  f.stat.h = 2; f.stat.ab = 5; f.energy = 0.4;
  assert.equal(rotate(a, 0, f, row), true);
  sync();
  const g = b.birds[f.id], off = b.reserves[0].find((r) => r.bird === was.bird);
  assert.equal(g.name, f.name); assert.equal(g.bird, f.bird); assert.equal(g.position, 'CF', 'an outfielder for an outfielder'); assert.equal(g.seat, was.seat);
  assert.equal(total(g.stat), 0); assert.ok(off, 'the tired one is on the bench'); assert.equal(off.stat.h, 2); assert.equal(off.stat.ab, 5); assert.equal(off.energy.toFixed(2), '0.40');
  assert.deepEqual(b.post, a.post, 'the posts of both sides are the host\'s posts');
  agreeMatch(a, b, 'park after a bench change');
  // and the change can be undone, with his at-bats intact
  assert.equal(rotate(a, 0, a.birds[f.id], a.reserves[0].find((r) => r.bird === was.bird)), true);
  sync();
  assert.equal(b.birds[f.id].name, was.name); assert.equal(b.birds[f.id].stat.h, 2); assert.equal(b.birds[f.id].stat.ab, 5);
  agreeMatch(a, b, 'park after the centre fielder returns');
});

test('Flamingsketball: the bench comes along, a player\'s order lands the same bird, and points made on the floor come back to him', () => {
  const rows = [[{ name: 'Sub One', look: {}, mods: { vMax: { mul: 1.35 }, accelMul: { mul: 1.2 }, tankMax: { mul: 1.1 } }, skill: 0.6 }, { name: 'Sub Two', look: {}, mods: { vMax: { mul: 1.2 } }, skill: 0.6 }], [{ name: 'Sub Three', look: {}, mods: {}, skill: 0.6 }]];
  const make = () => new PartySim('hoops', Array.from({ length: 6 }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: i === 0 ? 0 : -1, mods: {}, skill: 0.6 })), { seed: 'ROT-LAN hoops', extra: copy({ deal: { size: 3, secs: 120, periods: 4, sides: 'mixed', bench: rows } }) });
  const a = make(), b = make(), T = new Teller(a), view = b.birds.map(() => ({})), ses = { sim: b, party: true, view, acc: 0 }, G = new GuestWire(ses, 1, () => {});
  /** One frame of a guest: the host's changes arrive, then this computer plays its own birds ahead with the numbers the bird on the floor has. */
  const sync = () => { G.ear.apply(copy(T.diff())); G.b = 0; G.a = 0; G.now = 1 / 50; G.past = [{ n: 1, dt: 1 / 60, p: [{ ...REST }] }]; G.predict(ses, 1 / 60); };
  for (let i = 0; i < 60 * 30; i++) { a.step([]); for (const q of a.birds) q.events.length = 0; a.marks.length = 0; if (i % 20 === 19) sync(); }
  sync();
  assert.deepEqual(a.squad.map((t) => t.length), [2, 1], 'both sides brought a bench');
  a.squad.forEach((t, k) => t.forEach((p, i) => agree(p, b.squad[k][i], `bench ${k}.${i}`)));
  const b0 = a.birds.find((q) => q.pilot === 0), p0 = a.squad[0][0], was = { name: b0.name, bird: b0.who };
  assert.ok(b0 && p0, 'a bird on the floor and one on the bench');
  const coming = { name: p0.name, who: p0.who, position: p0.position }, own = b0.S.speed;
  assert.equal(a.phase, 'play', 'the game is under way');
  assert.equal(order(a, 0, { k: 'sub', out: b0.who, v: p0.who }, true), '', 'a player may ask for the change');
  b0.pts = 7; b0.reb = 3; b0.ast = 2; b0.fga = 6; b0.energy = 0.4;
  changes(a); sync();
  const g = b.birds[b0.id], off = b.squad[0].find((q) => q.who === was.bird);
  assert.equal(g.name, coming.name); assert.equal(g.who, coming.who); assert.equal(g.position, coming.position, 'he plays the place he came on for');
  assert.equal(g.pts, 0); assert.equal(g.reb, 0); assert.equal(g.fga, 0, 'a new bird, a new line');
  assert.ok(energyOf(g) > 0.9, `a fresh bird: ${energyOf(g)}`); assert.equal(g.owner, -1);
  assert.ok(off, 'the man he replaced is on the bench'); assert.equal(off.name, was.name); assert.equal(off.pts, 7); assert.equal(off.reb, 3); assert.equal(off.ast, 2); assert.equal(off.energy.toFixed(2), '0.40');
  agree(b0, g, 'hoops bird after the change'); a.squad.forEach((t, k) => t.forEach((p, i) => agree(p, b.squad[k][i], `hoops bench ${k}.${i}`)));
  assert.equal(a.swaps, b.swaps, 'both computers count the same changes');
  // the numbers he plays with are the ones the host gave him, measured here from this computer's own people
  for (const k of ['speed', 'accel', 'dash', 'reach', 'tank', 'jump']) assert.equal(g.S[k], a.birds[b0.id].S[k], `the guest plays him with the host's ${k}`);
  assert.ok(Math.abs(g.S.speed - 1.35) < 1e-9, `the guest plays the bench bird at the speed he was warmed with: ${g.S.speed}`);
  sync(); sync(); assert.equal(b.birds[b0.id].S.speed, a.birds[b0.id].S.speed, 'and the numbers stay his while he plays');
  // he comes back for the finish, with everything he did
  assert.equal(order(a, 0, { k: 'sub', out: g.who, v: off.who }, true), '');
  changes(a); sync();
  assert.equal(b.birds[b0.id].name, was.name); assert.equal(b.birds[b0.id].pts, 7); assert.equal(b.birds[b0.id].reb, 3);
  assert.equal(b.birds[b0.id].S.speed, own, 'and his own numbers come back with him');
  assert.equal(b.birds[b0.id].S.speed, a.birds[b0.id].S.speed, 'the guest and the host play him alike');
  agree(b0, b.birds[b0.id], 'hoops bird back for the finish');
});
