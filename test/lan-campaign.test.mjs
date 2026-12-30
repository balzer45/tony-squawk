// The campaign on a LAN, without a network or a screen: one save, birds from several computers, and a hangout over a pretend cable.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { RaceSim } from '../src/sim/RaceSim.js';
import { trackFromCode } from '../src/track/library.js';
import { meet } from '../src/game/bonds.js';
import { converseWith } from '../src/hangout/typing.js';
import { HANG } from '../src/hangout/hang.js';
import { PLACES } from '../src/hangout/places.js';
import { basketOf, chatWith, folkOf } from '../src/hangout/people.js';
import { newSave } from '../src/game/Save.js';
import * as C from '../src/game/Campaign.js';
import { GuestWire, HostWire, REST, packInput } from '../src/net/wire.js';
import { Listener, Teller } from '../src/net/graph.js';
import { cleanCrew, cleanTable, numbered, packOut, readOut, rosterOf, squads, tableOf, viewOf } from '../src/net/crew.js';
import { cribMatch } from '../src/story/crib.js';

const SLOTS = ['palette', 'shoes', 'eyewear', 'decal', 'trail', 'dance'], cable = (x) => JSON.parse(JSON.stringify(x));
const bird = (name, up = {}) => ({ name, look: { palette: 'sky' }, up, xp: 40, earned: 900 });
/** A host's save with crew players of its own, and one computer for each list of names. */
function house(crew, ...rooms) { const save = newSave(); save.crew = crew; const guests = rooms.map((names, i) => [i + 1, { crew: cleanCrew(names.map((n) => bird(n)), SLOTS) }]), roster = rosterOf(save, guests), t = tableOf(save, roster); return { save, guests, roster, t }; }
/** The race as everybody finished it, in the order of the line-up. */
function raced(t, seat = (e) => e) { const r = C.currentRace(t), sim = new RaceSim(trackFromCode(r.code), r.entrants.map((e) => ({ ...seat(e), ai: undefined })), r); sim.racers.forEach((x, i) => { x.rank = i + 1; x.finished = true; x.finishTime = 60 + i; x.lapTimes = [20 + i, 20, 20]; x.dist = 3000 - i; }); sim.order = [...sim.racers]; return { r, sim }; }

test('the host\'s save has everybody in it, and keeps only what is its own', () => {
  const { save, t, roster, guests } = house(2, ['Jeans', 'Player 1'], ['Pip']); assert.equal(t.crew, 5); assert.equal(save.crew, 2); assert.equal(new Set(t.players.map((p) => p.name)).size, 5, 'no two share a name');
  assert.deepEqual(roster.owners, [[0, 0], [0, 1], [1, 0], [1, 1], [2, 0]]); const keys = t.players.map((_, i) => C.keyOf(t, i)); assert.equal(new Set(keys).size, 5); assert.deepEqual(keys.slice(0, 2), ['P1', 'P2']);
  t.crew = 8; t.players = []; assert.equal(save.crew, 2); assert.ok(save.players.length >= 4); t.heat = 0.7; assert.equal(save.heat, 0.7, 'progress goes to the host\'s save');
  const away = rosterOf(save, guests.slice(1)), back = rosterOf(save, guests); assert.equal(away.players.length, 3); assert.equal(back.players[2], roster.players[2], 'somebody who comes back is the same bird'); assert.equal(back.players[2].key, keys[2]);
  assert.ok(!JSON.stringify(save).includes('G:'), 'guests are never written into the save');
});
test('a full house of eight can enter every event, finish it, and be paid', () => {
  for (const [li, L] of C.LEAGUES.entries()) for (const ev of L.events) {
    const { save, t } = house(4, ['Ann', 'Bob', 'Cat'], ['Dot']); C.LEAGUES.slice(0, li).forEach((l) => l.events.forEach((e) => { save.events[e.id] = { runs: 1, best: 1, won: 1 }; })); C.startEvent(t, ev.id); let done = false;
    for (let k = 0; k < 9 && !done; k++) { const { r, sim } = raced(t); assert.equal(r.entrants.filter((e) => e.human >= 0).length, 8, ev.id); assert.equal(new Set(r.entrants.map((e) => e.key)).size, r.entrants.length); if (ev.type !== 'drift') assert.ok(r.entrants.length > 8, `${ev.id} has somebody to beat`); const was = t.players.map((p) => p.earned), out = C.finishRace(t, sim); assert.equal(out.pay.length, 8); t.players.forEach((p, i) => assert.ok(p.earned >= was[i])); done = out.eventDone; if (out.standings && !done) assert.ok(Object.keys(save.active.points).some((q) => q.startsWith('G:')), ev.id); }
    assert.ok(done, ev.id);
  }
});
test('cup points stay with a player who leaves and comes back', () => {
  const { save, t, guests, roster } = house(1, ['Ann'], ['Bob']); C.startEvent(t, 'pond-cup1'); C.finishRace(t, raced(t).sim); const mine = save.active.points['G:Bob']; assert.ok(mine > 0);
  Object.assign(roster, rosterOf(save, guests.slice(0, 1))); C.finishRace(t, raced(t).sim); assert.equal(save.active.points['G:Bob'], mine); assert.ok(C.standings(t).every((r) => r.name && Number.isFinite(r.points)));
  Object.assign(roster, rosterOf(save, guests)); const last = C.finishRace(t, raced(t).sim); assert.ok(last.eventDone); assert.ok(last.standings.find((r) => r.name === 'Bob').points > mine);
});
test('the guest reads the same campaign and the same results, with its own birds as its own', () => {
  const { save, t, roster } = house(2, ['Ann', 'Bob']); C.startEvent(t, 'pond-cup1'); const seen = cleanTable(cable(viewOf(t, C.keyOf)), SLOTS); assert.equal(seen.crew, 4); assert.deepEqual(seen.players.map((p, i) => [p.name, C.keyOf(seen, i)]), t.players.map((p, i) => [p.name, C.keyOf(t, i)])); assert.equal(seen.active.id, 'pond-cup1'); assert.ok(seen.players.every((p) => p.bucks === 0), 'nobody\'s money is told');
  const list = C.currentRace(t).entrants, seat = (at) => (e) => { if (e.human < 0) return e; const [p, s] = roster.owners[e.human]; return { ...e, human: p === at ? s : 4 + e.human }; }, a = raced(t, seat(0)), b = raced(t, seat(1)); const out = C.finishRace(t, a.sim), looks = list.map((e) => e.look);
  const info = { order: a.sim.order.map((r) => ({ id: r.id, name: r.name, human: r.human, rank: r.rank, time: r.finishTime, best: 20, top: 40, drift: 0, score: 0, look: looks[r.id] })), out, mode: 'circuit', target: 0, won: false, li: 0 }, got = readOut(cable(packOut(info)), b.sim.racers, looks);
  assert.equal(got.out.pay.length, 4); for (const p of got.out.pay) { const sent = out.pay.find((q) => q.racer.name === p.racer.name); assert.equal(p.total, sent.total); assert.equal(p.racer.human, b.sim.racers.find((r) => r.name === p.racer.name).human); } assert.deepEqual(got.out.pay.filter((p) => p.racer.human < 4).map((p) => p.racer.name).sort(), ['Ann', 'Bob']); assert.equal(save.players[0].earned > 0, true);
});
test('nonsense from another computer is thrown out or made harmless', () => {
  for (const bad of [null, 7, 'x', [], {}, { players: 4 }, { players: [] }]) assert.equal(cleanTable(bad, SLOTS), null);
  const t = cleanTable({ version: 1, players: [{ name: 'A\u0000'.repeat(40), xp: 'lots', up: { engine: 1e9, grip: 'x' }, look: { palette: 5, form: { neck: 1e9 } } }], events: { __proto__: { x: 1 }, nope: { runs: 4 }, 'pond-cup1': { runs: 'a', best: -3 } }, active: { id: 'nope' }, story: 5, hang: 'x' }, SLOTS);
  assert.ok(t.players[0].name.length <= 14); assert.equal(t.players[0].xp, 0); assert.deepEqual([t.players[0].upgrades.engine, t.players[0].upgrades.grip], [50, 0]); assert.equal(t.active, null); assert.deepEqual(Object.keys(t.events), ['pond-cup1']); assert.equal(t.events['pond-cup1'].runs, 0);
  const racers = [{ human: 0 }, { human: -1 }]; for (const bad of [null, 3, {}, { order: [] }, { order: 3, out: {} }, { order: [{ id: 99 }], out: { pay: [] } }]) assert.equal(readOut(bad, racers, []), null);
  const r = readOut({ order: [{ id: 0, name: 'x'.repeat(500), rank: 'z' }], out: { pay: [{ id: 0, total: 1e12, items: [{ label: '<b>', amount: 'q' }] }, { id: 50, items: [] }, 4], unlocked: 'no', standings: 4 } }, racers, []); assert.equal(r.out.pay.length, 1); assert.ok(r.out.pay[0].total <= 1e5); assert.equal(r.order[0].rank, 0); assert.deepEqual(r.out.unlocked, []); assert.equal(r.out.standings, null); assert.ok(r.order[0].name.length <= 90);
});
test('with three computers in a team game, everybody drives their own bird', () => {
  const people = [[0, 0], [0, 1], [1, 0], [2, 0], [2, 1], [2, 2]], list = people.map((owner, i) => ({ key: `K${i}`, owner, human: owner[0] ? 4 + i - 2 : owner[1] })), line = numbered(squads([...list, ...Array.from({ length: 6 }, (_, i) => ({ key: `A${i}`, human: -1 }))], 6)), away = line.filter((e) => e.owner?.[0]);
  assert.equal(line.length, 12); assert.deepEqual(away.map((e) => e.human), [4, 5, 6, 7], 'numbered in the order their input arrives'); assert.equal(new Set(line.map((e) => e.key)).size, 12); for (const id of [0, 1, 2]) assert.equal(new Set(line.flatMap((e, i) => (e.owner?.[0] === id ? [i % 2] : []))).size, 1, 'one computer, one side');
});
test('crib night seats everybody who is there', () => { for (const rooms of [[['Ann']], [['Ann', 'Bob', 'Cat'], ['Dot']]]) for (const crew of [1, 4]) { const { t } = house(crew, ...rooms), { field } = cribMatch(t); assert.equal(field.filter((e) => e.human >= 0).length, t.crew); assert.equal(field.length, 12); assert.equal(new Set(field.map((e) => e.key)).size, 12); } });

/** The same hangout on both sides, each built from its own copy of the campaign. */
function hangout(li, delay, secs, hands, local = () => REST) {
  const { save, t } = house(2, ['Ann', 'Bob']); C.LEAGUES.slice(0, li).forEach((l) => l.events.forEach((e) => { save.events[e.id] = { runs: 1, best: 1, won: 1 }; })); const there = cleanTable(cable(viewOf(t, C.keyOf)), SLOTS), found = [];
  const make = (s, seats, got) => new PartySim('hang', s.players.map((p, i) => ({ key: C.keyOf(s, i), name: p.name, human: seats[i], mods: C.modsFor(p.upgrades) })), { game: HANG, seed: 5, extra: { place: PLACES[li], folk: folkOf(s, li), found: got, chat: (m, b) => chatWith(s, li, m, b.id) } });
  const clock = { t: 1 }, real = performance.now; performance.now = () => clock.t * 1000;
  const ses = (sim) => { const o = { sim, party: true, acc: 0, view: [], list: () => sim.birds, snap() { this.prev = sim.birds.map((b) => ({ ...b })); }, build() { this.view = sim.birds.map((b) => ({ ...b })); }, marks() {} }; o.snap(); o.build(); return o; };
  try {
    const A = ses(make(t, [0, 1, 4, 5], found)), B = ses(make(there, [4, 5, 0, 1], [])), mail = []; let bytes = 0, late = 0; const post = (to) => (m) => { const text = JSON.stringify(m); if (to === 'B') bytes += text.length; mail.push({ at: (late = Math.max(late, clock.t + delay)), to, text }); };
    const H = new HostWire(A, [{ peer: 1, seat: 0 }, { peer: 1, seat: 1 }], post('B')), G = new GuestWire(B, 1, post('A')); B.wire = G; let far = 0, wild = false; const heard = [];
    for (let i = 0; i < secs * 60; i++) {
      G.predict(B, 1 / 60); wild ||= B.view.some((v) => !Number.isFinite(v.x + v.z + v.view)); clock.t += 1 / 60; while (mail.length && mail[0].at <= clock.t) { const m = mail.shift(), d = JSON.parse(m.text); if (m.to === 'B') G.heard(d); else H.heard(1, d.n, d.p, d.s); }
      A.snap(); A.sim.step(H.inputs([{ ...REST, ...local(i / 60) }, { ...REST }])); H.push(A.sim.birds.map((b) => b.events.splice(0)), A.sim.marks.splice(0), 1 / 60); G.pull(B, 1 / 60, [hands(i / 60, A.sim), { ...REST, my: 0.6 }], true, B.sim.birds.map(() => [])); B.build();
      heard.push(...B.sim.birds.filter((b) => b.talk).map((b) => b.name)); if (i > 60) far = Math.max(far, ...[2, 3].map((k) => Math.hypot(B.view[k].x - A.sim.birds[k].x, B.view[k].z - A.sim.birds[k].z)));
    }
    return { A: A.sim, B: B.sim, far, wild, bytes: bytes / (secs * 60), heard: new Set(heard) };
  } finally { performance.now = real; }
}
test('two computers walk about in every hangout and see the same one', () => {
  PLACES.forEach((P, li) => {
    const r = hangout(li, 0.02, 14, (t) => ({ ...REST, analog: true, mx: Math.sin(t * 0.8), my: Math.cos(t * 0.5), ax: Math.sin(t) * 0.4, jump: t % 3 < 0.2, l3: t % 4 < 0.1 })); if (process.env.SHOW) console.log(P.id, r.far, r.bytes);
    assert.ok(!r.wild, `${P.id}: a guest never sees a bird nowhere, not even before the first word from the host`); assert.ok(r.far < 3, `${P.id}: ${r.far} m apart`); assert.ok(r.bytes < 3500, `${P.id}: ${r.bytes} bytes a frame`); assert.equal(r.A.folk.length, r.B.folk.length); assert.equal(r.A.fish?.length, r.B.fish?.length); r.A.folk.forEach((f, i) => assert.equal(f.name, r.B.folk[i].name));
    r.A.birds.forEach((b, i) => assert.ok(Math.hypot(b.x - r.B.birds[i].x, b.z - r.B.birds[i].z) < 2, `${P.id}: ${b.name}`));
  });
});
test('a guest can talk to a shopkeeper, and the words arrive', () => {
  const r = hangout(0, 0.01, 6, (t, A) => { if (t < 0.02) { const f = A.folk.find((n) => n.src?.shop); A.spawnAt(A.birds[2], f.x - 1.4, f.z - 1, 0); } return { ...REST, sq: t > 1.5 && t < 1.7 }; }); assert.ok(r.heard.has('Ann')); assert.ok(r.A.birds[2].talk?.lines.length || r.heard.size);
});
test('every bird has its own fish basket', () => { const { t } = house(2, ['Ann'], ['Bob']); assert.deepEqual(t.players.map((_, i) => basketOf(t, i)), [0, 1, 'G:Ann', 'G:Bob']); });
test('the hangout\'s numbering holds after somebody joins', () => { const { save, t, roster, guests } = house(1, ['Ann']); guests.push([2, { crew: cleanCrew([bird('Bob'), bird('Cat')], SLOTS) }]); Object.assign(roster, rosterOf(save, guests)); const there = cleanTable(cable(viewOf(t, C.keyOf)), SLOTS), mk = (s) => new PartySim('hang', s.players.map((p, i) => ({ key: C.keyOf(s, i), name: p.name, human: i })), { game: HANG, seed: 9, extra: { place: PLACES[0], folk: folkOf(s, 0), found: [], chat: (m, b) => chatWith(s, 0, m, b.id) } }), a = mk(t), b = mk(there), T = new Teller(a), L = new Listener(b); for (let i = 0; i < 300; i++) { a.step(a.birds.map(() => ({ ...REST, my: 1 }))); a.marks.length = 0; a.birds.forEach((x) => { x.events.length = 0; }); L.apply(cable(T.diff())); } a.birds.forEach((x, i) => assert.ok(Math.abs(x.z - b.birds[i].z) < 0.02)); });
test('when a guest falls silent its bird lets go of the controls', () => { const sim = { birds: [], time: 0 }, H = new HostWire({ sim, idle: true }, [{ peer: 1, seat: 0 }], () => {}), held = packInput({ ...REST, throttle: 1, steer: 1 }); const drive = (secs) => { for (let i = 0; i < secs * 60; i++) H.push([], [], 1 / 60); return H.inputs([{}, {}, {}, {}])[4]; }; H.heard(1, 1, [held], 0); assert.equal(drive(0.3).throttle, 1, 'a hiccup changes nothing'); assert.equal(drive(0.4).throttle, 0); H.heard(1, 2, [held], 0); assert.equal(H.inputs([])[4].throttle, 1, 'and it takes them again'); });

test('a LAN guest receives the same offline answer and bird identity as the host', async () => {
  const save = { players: [] }, q = meet(save, 'c0', { name: 'Ollie Featherby' }), text = 'Where do you live?';
  const answer = await converseWith({ ready: false, ask: () => assert.fail() }, save, q, 'P3', 'Ann', text, { race: false });
  const { B } = hangout(0, 0.01, 1, (t, A) => {
    if (!t) {
      const b = A.birds[2];
      b.talk = { n: -1, c: -1, who: { name: q.name, x: b.x, z: b.z + 1 }, bond: answer.bond, typing: true, lines: ['Hi'], say: [null], i: 0, all: 0 };
      HANG.answered(A, b, HANG.typed(A, b, text), answer);
    }
    return { ...REST };
  });
  const line = B.birds[2].talk;
  assert.deepEqual(line.lines, answer.lines); assert.equal(line.bond.id, q.id);
  assert.equal(line.who.name, q.name); assert.equal(line.live, true);
});

test('city host and guest trade punches with the host damage scale', () => {
  const { A, B } = hangout(9, 0.02, 2, (t, s) => {
    if (!t) {
      s.pvp = { melee: 50, guns: 0 };
      [s.birds[0], s.birds[2]].forEach((b, i) => { s.spawnAt(b, 0, 130 + i * 1.6, i * Math.PI); b.view = b.psi = i * Math.PI; });
    }
    return { ...REST, l1: t > 0.3 && t < 0.45 };
  }, t => ({ l1: t > 0.9 && t < 1.05 }));
  for (const s of [A, B]) for (const i of [0, 2]) assert.equal(s.birds[i].hp, 90);
});

test('host and guest can both shoot and the host can turn damage off mid-session', () => {
  const { A, B } = hangout(9, 0.02, 3, (t, s) => {
    if (t === 0 || t === 1 || t === 2) {
      s.pvp = t === 2 ? null : { melee: 0, guns: 200 };
      const [a, b] = t === 1 ? [s.birds[0], s.birds[2]] : [s.birds[2], s.birds[0]];
      s.spawnAt(a, 0, 130, 0); s.spawnAt(b, -1.75, 138, Math.PI);
      a.view = a.psi = 0; a.arm.out = true; a.tilt = 0.15;
    }
    return { ...REST, r2: (t > 0.3 && t < 0.38) || (t > 2.3 && t < 2.38) };
  }, t => ({ r2: t > 1.3 && t < 1.38 }));
  for (const s of [A, B]) for (const i of [0, 2]) assert.equal(s.birds[i].hp, 54);
});
