// Friends and nemeses: the birds you know, talks with them, the race they turn up in.
import test from 'node:test';
import { assert, RaceSim, trackFromCode } from './helpers.mjs';
import { at, REST } from './hangouts-kit.mjs';
import * as B from '../src/game/bonds.js';
import { LISTS, TEMPERS, bondLines } from '../src/game/bondTalk.js';
import * as C from '../src/game/Campaign.js';
import { newSave, normalise } from '../src/game/Save.js';
import { PartySim } from '../src/party/PartySim.js';
import { HANG } from '../src/hangout/hang.js';
import { PLACES } from '../src/hangout/places.js';
import { chatWith, folkOf, hailed, replied } from '../src/hangout/people.js';
import { openingOf } from '../src/game/raceFilm.js';
import { cleanTable, tableOf, viewOf } from '../src/net/crew.js';

const foe = (s, id = 'c5', name = 'Marge Plume', key = 'P1') => { const q = B.meet(s, id, { name, li: 1 }); while (!q.foe) B.feel(s, q, key, -60); return q; };
const world = (s, li, n = 1) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: C.keyOf(s, i), name: `B${i}`, human: i })), { game: HANG, seed: 'T', extra: { place: PLACES[li], folk: folkOf(s, li), found: [], chat: (m, b) => (m.bond ? hailed(s, li, { id: m.bond, name: m.name }, b.human, { race: true }) : chatWith(s, li, m, b.human)), hail: (i, b) => hailed(s, li, { id: `c${i}`, name: 'Walker' }, b.human, { race: true }), reply: (id, p, b) => replied(s, id, p, b.human, { race: true }) } });
const press = (sim, inp, i = 0) => { const L = sim.birds.map(() => ({ ...REST })); sim.step(L); L[i] = { ...REST, ...inp }; sim.step(L); };
test.beforeEach(() => B.setBonds('on'));

test('every temper has every kind of line, no line twice, nothing left to fill in', () => {
  const seen = new Set(); for (const [k, T] of Object.entries(TEMPERS)) { for (const l of LISTS) assert.ok(T[l]?.length, `${k} ${l}`); assert.ok(B.WEAK[T.weak], k); }
  for (const [v, t] of bondLines()) { assert.ok(!seen.has(v + t), t); seen.add(v + t); assert.doesNotMatch(t, /[{}]|undefined/); assert.ok(t.length < 170, t); assert.match(v, /^x-/); } assert.ok(seen.size > 600);
});
test('what happens to one bird changes that bird and nobody else', () => {
  const s = newSave(), a = B.meet(s, 'c1', { name: 'A' }), others = ['c2', 'c3', 'c4'].map((id) => B.meet(s, id, { name: id })), was = JSON.stringify(others);
  B.wronged(s, a, 'P1', 'ram'); B.feel(s, a, 'P1', -300); assert.equal(a.foe, 'P1'); B.settled(s, a, 'P1', true); B.settled(s, a, 'P1', false); B.peace(s, a, 'P1'); assert.equal(JSON.stringify(others), was);
});
test('from friend to nemesis and back: marks, titles, higher ranks, and an offer of peace', () => {
  const s = newSave(), q = foe(s); assert.ok(q.title && q.due === 'turn'); const t = q.title; let C1 = B.greet(s, q, 'P1', {}); assert.equal(C1.bond.film, 'enter'); assert.equal(q.due, null); assert.equal(B.greet(s, q, 'P1', {}).bond.film, null);
  B.settled(s, q, 'P1', false); assert.equal(q.grade, 2); assert.equal(q.due, 'grow'); const plain = B.meet(s, 'x', { name: 'x' }); assert.ok(B.formOf(q) > B.formOf({ ...plain, morale: q.morale })); let n = 0; while (q.due !== 'peace' && n++ < 12) B.settled(s, q, 'P1', true); assert.ok(n < 8, `${n}`); assert.ok(q.scar); assert.notEqual(q.title, t);
  C1 = B.greet(s, q, 'P1', {}); assert.deepEqual(C1.ask.map((a) => a[0]), ['peace', 'mock', 'chat']); const out = B.answer(s, q, 'P1', 'peace'); assert.equal(q.foe, null); assert.ok(B.tieOf(q, 'P1') >= B.FRIEND); assert.equal(out.ask, null);
});
test('kindness makes friends, insults make enemies, but never in one breath', () => {
  for (const [pick, good] of [['nice', true], ['tease', false]]) { let days = 0, ties = 0; for (let k = 0; k < 24; k++) { const s = newSave(), q = B.meet(s, `c${k}`, { name: `N${k}` }); let d = 0; while (d++ < 60 && Math.abs(B.tieOf(q, 'P1')) < (good ? B.FRIEND : 100)) { B.greet(s, q, 'P1'); for (let i = 0; i < 3 && !q.foe; i++) B.answer(s, q, 'P1', pick); if (d === 1) assert.ok(!q.foe && Math.abs(B.tieOf(q, 'P1')) < 65, `${pick} ${q.kind} ${B.tieOf(q, 'P1')}`); B.nextDay(s); } days += d; ties += B.tieOf(q, 'P1'); } assert.ok(good ? ties > 24 * 25 : ties < -24 * 25, `${pick} ${ties}`); }
});
test('a friend tells you where a nemesis is weak', () => {
  const s = newSave(), q = foe(s), f = B.meet(s, 'c9', { name: 'Otis Reed' }); B.feel(s, f, 'P1', 80); assert.ok(B.choices(s, f, 'P1').some(([id]) => id === 'ask')); const R = B.answer(s, f, 'P1', 'ask'); assert.deepEqual(R.bond.tip, ['Marge Plume', B.WEAK[TEMPERS[q.kind].weak]]); assert.ok(q.known.includes('weak')); assert.ok(!B.choices(s, f, 'P1').some(([id]) => id === 'ask'));
});
test('switched to friends only nobody turns into a nemesis, and switched off everything is as it was', () => {
  const s = at(1); foe(s); B.setBonds('calm'); assert.deepEqual(B.foesOf(s), []); const q = B.meet(s, 'c8', { name: 'Q' }); B.feel(s, q, 'P1', -500); assert.equal(q.foe, null); assert.ok(folkOf(s, 1).every((n) => !n.due)); B.setBonds('off'); assert.ok(folkOf(s, 1).every((n) => !n.bond)); assert.deepEqual(B.runnersFor(s, ['P1'], 'r', 3), []); assert.equal(B.wronged(s, q, 'P1', 'ram'), null);
});
test('at most three nemeses at once, at most sixty birds remembered, and a save keeps them all', () => {
  const s = newSave(); for (let i = 0; i < 90; i++) { const q = B.meet(s, `c${i}`, { name: `N${i}`, look: { palette: 'ember', form: {} } }); B.feel(s, q, 'P1', i % 2 ? -400 : 30); } assert.equal(B.foesOf(s).length, 3); assert.equal(Object.keys(s.bonds.birds).length, B.MOST); assert.deepEqual(normalise(JSON.parse(JSON.stringify(s))).bonds, s.bonds.birds && { ...s.bonds, birds: normalise(JSON.parse(JSON.stringify(s))).bonds.birds }); assert.equal(Object.keys(normalise(JSON.parse(JSON.stringify(s))).bonds.birds).length, B.MOST);
  const odd = normalise({ ...JSON.parse(JSON.stringify(newSave())), bonds: { birds: { a: 5, b: { name: 'x', kind: 'nonsense' }, c: { name: 'ok', kind: 'hot', tie: { P1: 'x', P2: 900 } } } } }); assert.deepEqual(Object.keys(odd.bonds.birds), ['c']); assert.deepEqual(odd.bonds.birds.c.tie, { P2: 100 });
});
test('in every place a waiting nemesis comes to you, says their piece, and you can answer until you leave', () => {
  for (let li = 0; li < PLACES.length; li++) {
    const s = at(li), q = foe(s), sim = world(s, li, li % 2 ? 2 : 1), b = sim.birds[0]; while (!b.talk && sim.time < 14) sim.step(sim.birds.map(() => ({ ...REST }))); assert.ok(b.talk, PLACES[li].id); assert.equal(b.talk.bond.film, 'enter'); assert.equal(b.talk.who.name, 'Marge Plume'); assert.equal(q.due, null);
    for (let k = 0; k < 400 && b.talk && b.talk.i + 1 < b.talk.lines.length; k++) press(sim, { fire: true }); assert.ok(b.talk.ask.length > 3); for (let k = 0; k < 30; k++) sim.step(sim.birds.map(() => ({ ...REST }))); const was = b.talk.lines; press(sim, { my: -1 }); assert.equal(b.talk.pick, 1); press(sim, { my: 1 }); assert.equal(b.talk.pick, 0); press(sim, { fire: true }); assert.ok(b.talk.typing); press(sim, { circle: true }); assert.ok(b.talk && !b.talk.typing); for (let i = 0; i < 30; i++) sim.step(sim.birds.map(() => ({ ...REST }))); press(sim, { my: -1 }); press(sim, { fire: true }); assert.notEqual(b.talk.lines, was); assert.ok(b.talk.lines[0].startsWith('>'));
    press(sim, { dash: true }); for (let k = 0; k < 5; k++) sim.step(sim.birds.map(() => ({ ...REST }))); assert.equal(b.talk, null, PLACES[li].id); assert.ok(sim.folk.every((n) => n.busy < 0));
  }
});
test('a cursor picks the answer it is on, the D-pad goes on from there, and nonsense picks nothing', async () => {
  const { ROW } = await import('../src/hangout/hang.js'), s = at(0); foe(s); const sim = world(s, 0, 1), b = sim.birds[0], wait = (n, o = {}) => { for (let i = 0; i < n; i++) sim.step(sim.birds.map((_, k) => (k ? { ...REST } : { ...REST, ...o }))); };
  while (!b.talk && sim.time < 14) wait(1); for (let k = 0; k < 400 && b.talk.i + 1 < b.talk.lines.length; k++) press(sim, { fire: true }); wait(30); const n = b.talk.ask.length;
  wait(1, { at: 3 * ROW }); assert.equal(b.talk.pick, 2); wait(20, { at: 3 * ROW, my: -1 }); assert.equal(b.talk.pick, 2, 'the stick moves the cursor, not the list'); press(sim, { dd: true }); assert.equal(b.talk.pick, 3 % n); wait(3); wait(3, { at: 1 }); assert.equal(b.talk.pick, 3 % n);
  const id = b.talk.ask[1][0], was = b.talk.lines; wait(2, { at: 2 * ROW, fire: true }); assert.notEqual(b.talk.lines, was, id); assert.ok(b.talk.lines[0].startsWith('>'));
});
test('in a race: they take the place of a rival, say something in the opening film, and lose their nerve at their weak spot', () => {
  const s = newSave(), q = foe(s); B.feel(s, B.meet(s, 'c9', { name: 'Otis Reed' }), 'P1', 80); const ev = C.LEAGUES[0].events[0]; let R, k = 0; do { s.active = null; s.events[ev.id] = { runs: k, best: 3 }; C.startEvent(s, ev.id); R = C.currentRace(s); } while (!R.entrants.some((e) => e.bond === 'c5') && k++ < 20);
  const e = R.entrants.find((x) => x.bond === 'c5'); assert.ok(e.cue.foe && e.cue.before.text && e.cue.won.text && e.cue.lost.text && e.weak); assert.equal(new Set(R.entrants.map((x) => x.key)).size, R.entrants.length); assert.ok(openingOf(R) > openingOf({ entrants: [{}, {}] }));
  const sim = new RaceSim(trackFromCode(R.code), R.entrants, R.opts), r = sim.racers.find((x) => x.bond === 'c5'), me = sim.humans()[0]; for (let i = 0; i < 120 * 12; i++) sim.step([]); r.weak = 'shadow'; r.calmT = 0; const v = r.speed; let hit = 0; for (let i = 0; i < 120 * 4; i++) { Object.assign(me, { dist: r.dist - 6 }); sim.nerves(r, 1 / 120); hit += me.events.filter((x) => x.type === 'rattled').length; me.events.length = 0; } assert.equal(hit, 1); assert.ok(r.ai.rattle > 1); assert.ok(v > 0);
  for (const [j, x] of sim.racers.entries()) { x.finished = true; x.finishTime = 100 + j * 3; x.rank = j + 1; } sim.phase = 'done'; const out = C.finishRace(s, sim); assert.ok(out.bonds.some(([n]) => n === 'Marge Plume')); assert.ok(q.due); assert.equal(s.bonds.day > 0, C.findEvent(ev.id).ev.type === 'cup' || out.eventDone);
});
test('bosses, duels against the clock and quests stay among themselves', () => { const s = newSave(); foe(s); for (const L of C.LEAGUES) for (const ev of L.events) if (ev.kind) { s.active = null; C.startEvent(s, ev.id); assert.ok(!s.active.field.some((f) => f.bond), ev.id); } });
test('on a LAN the guests know the same birds', () => { const s = at(1); foe(s); B.feel(s, B.meet(s, 'c9', { name: 'Otis Reed' }), 'P1', 80); const t = tableOf(s, { players: s.players }), g = cleanTable(JSON.parse(JSON.stringify(viewOf(t, C.keyOf))), []); const pick = (L) => L.map((n) => [n.name, n.x, n.z, n.bond, n.due]); assert.deepEqual(pick(folkOf(g, 1)), pick(folkOf(t, 1))); assert.ok(folkOf(g, 1).some((n) => n.due)); });
