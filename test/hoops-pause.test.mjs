// The pause menu of Flamingsketball: what a player may order, changing sides in the middle of a match, whose controller works the menu, and the countdown beeps.
import test from 'node:test';
import assert from 'node:assert/strict';
let pads = []; globalThis.addEventListener = () => {}; Object.defineProperty(globalThis, 'navigator', { value: { getGamepads: () => pads }, configurable: true });
const { InputManager } = await import('../src/input/InputManager.js');
import { PartySim } from '../src/party/PartySim.js';
import { FLOOR } from '../src/party/hoops.js';
import { changes, locked } from '../src/party/hoopsCoach.js';
import { NOTES, birdOf, moveSeats, order, ownOf } from '../src/party/hoopsOrders.js';
import { DEFENCE, OFFENCE } from '../src/party/hoopsCoach.js';
import { countdown } from '../src/party/hoopsClock.js';
import { finishGame, newCup } from '../src/party/cup.js';
import { newSave } from '../src/game/Save.js';

const extras = (t) => [0, 1, 2].map((i) => ({ name: `Bench${t}${i}`, look: {}, mods: {}, skill: 0.5 }));
const start = (n, humans = [], deal = {}, seed = 'SP') => { const s = new PartySim('hoops', Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: humans.indexOf(i), mods: {}, look: {}, skill: 0.6 })), { seed, extra: { deal: { size: n / 2, secs: 120, periods: 4, calls: 'full', ...deal } } }); while (s.phase === 'countdown' || s.tip) s.step([]); return s; };
const lay = (s, spots) => { s.tip = s.inb = s.free = null; s.birds.forEach((b, i) => Object.assign(b, { x: -18 + i * 0.1, z: (i - 3) * 2.6, y: 0, vx: 0, vz: 0, vy: 0, speed: 0, stun: 0, snag: 0, knock: 0, burst: 0, deke: 0, grounded: true, aim: null, slam: null, grab: 0, screen: null, picked: false, post: false, key: 0, idle: 0 }, spots[i])); };
const hold = (s, b) => { Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, missed: false, lob: false, x: b.x, z: b.z }); s.side = b.team; s.shot = s.long; s.front = true; b.safe = 9; b.trip = false; };
const quiet = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
const match = (humans = [0, 1], deal = {}) => start(10, humans, { bench: [extras(0), extras(1)], ...deal });

test('substitutions: only your own side, only from your own bench, one at a time, and they happen at the whistle', () => {
  const s = match(); lay(s, {}); hold(s, s.birds[2]); const [p, q, r] = s.squad[0], a = s.birds[2], b = s.birds[4]; assert.equal(order(s, 0, { k: 'sub', out: a.who, v: p.who }), ''); assert.equal(s.coach[0].subs[a.who], p.who); assert.deepEqual(s.coach[1].subs, {});
  assert.equal(order(s, 0, { k: 'sub', out: b.who, v: p.who }), ''); assert.deepEqual(s.coach[0].subs, { [b.who]: p.who }, 'the same bird cannot come on twice'); assert.ok(order(s, 0, { k: 'sub', out: s.birds[3].who, v: q.who }), 'not for the other side'); assert.ok(order(s, 0, { k: 'sub', out: a.who, v: s.squad[1][0].who }), 'not from their bench');
  r.fouls = 6; assert.equal(order(s, 0, { k: 'sub', out: a.who, v: r.who }), 'Fouled out'); const name = p.name; changes(s); assert.equal(b.name, name); assert.equal(order(s, 0, { k: 'sub', out: a.who, v: q.who }), ''); assert.equal(order(s, 0, { k: 'sub', out: a.who, v: -1 }), ''); assert.deepEqual(s.coach[0].subs, {});
});
test('coaching: each player coaches their own side, and nonsense from a LAN is refused', () => {
  const s = match(); assert.equal(order(s, 0, { k: 'def', v: 7 }), ''); assert.equal(order(s, 1, { k: 'def', v: 3 }), ''); assert.equal(order(s, 0, { k: 'off', v: 2 }), ''); assert.equal(order(s, 0, { k: 'tight', v: 1 }), ''); assert.equal(order(s, 0, { k: 'boards', v: 1 }), ''); assert.deepEqual([s.coach[0].def, s.coach[1].def, s.coach[0].off, s.coach[1].off], [7, 3, 2, 0]);
  for (const m of [null, 5, 'x', {}, { k: 'def', v: 99 }, { k: 'def', v: '__proto__' }, { k: 'off', v: -1 }, { k: 'tight', v: 1.5 }, { k: 'boards', v: 'length' }, { k: 'sub', out: 'constructor', v: 1 }, { k: 'sub', out: 0, v: null }, { k: 'side', v: 2 }]) assert.ok(order(s, 0, m), JSON.stringify(m)); assert.ok(order(s, 7, { k: 'def', v: 1 }), 'nobody sits there'); assert.ok(order(s, -1, { k: 'def', v: 1 }), 'nor is a computer bird a player');
  assert.equal(NOTES.def.length, DEFENCE.length); assert.equal(NOTES.off.length, OFFENCE.length); lay(s, {}); hold(s, s.birds[1]); assert.ok(order(s, 0, { k: 'rest' }), 'no timeout without the ball'); assert.equal(order(s, 1, { k: 'rest' }), ''); assert.equal(s.wantRest, 1); assert.equal(s.coach[1].left, 2);
});
test('controller select: a player changes sides as soon as nothing hangs in the air, and the match counts for where they finish', () => {
  const s = match([0, 1]); lay(s, {}); hold(s, s.birds[0]); const was = s.birds[0]; was.aim = { t: 0 }; assert.equal(order(s, 0, { k: 'side', v: 1, lock: false }), ''); moveSeats(s); assert.equal(birdOf(s, 0), was, 'not in the middle of a shot'); was.aim = null; moveSeats(s); const b = birdOf(s, 0);
  assert.equal(b.team, 1); assert.equal(b.human, 0); assert.ok(was.human < 0 && was.pilot < 0); assert.ok(birdOf(s, 1) !== b, 'nobody loses their bird to it'); assert.equal(ownOf(s, 0).team ?? 1, 1); assert.equal(s.birds.filter((q) => q.pilot === 0).length, 1); assert.equal(s.shifts.length, 0); quiet(s); for (let i = 0; i < 600; i++) { s.step([{}, {}]); quiet(s); } assert.equal(birdOf(s, 0).team, 1);
  assert.equal(order(s, 0, { k: 'side', v: 1, lock: true }), ''); lay(s, {}); hold(s, s.birds[2]); moveSeats(s); assert.ok(locked(birdOf(s, 0))); assert.equal(birdOf(s, 0).owner, 0, 'only your own bird'); assert.equal(order(s, 0, { k: 'side', v: 1, lock: false }), ''); moveSeats(s); assert.ok(!locked(birdOf(s, 0)));
  s.goals = [10, 30]; s.game.end(s); assert.equal(s.birds.filter((q) => q.human === 0).length, 1); assert.equal(s.birds.find((q) => q.human === 0).team, 1); const full = start(4, [0, 1, 2, 3]); assert.ok(order(full, 0, { k: 'side', v: 1 }), 'friends play them all');
  const c = match([0]); c.birds[0].card = { grade: true }; assert.match(order(c, 0, { k: 'side', v: 1 }), /career/);
});
test('the results pay a player who changed sides once, under their own name, for the side they finished on', () => {
  const s = match([0]), save = newSave(), E = s.birds.map((b, i) => ({ key: `K${i}`, name: b.name, human: i ? -1 : 0, extra: i > 5 })); lay(s, {}); hold(s, s.birds[2]); order(s, 0, { k: 'side', v: 1 }); moveSeats(s); s.goals = [4, 30]; s.game.end(s); for (const b of s.birds) b.rank = b.team === 1 ? 1 : 6; s.ranked = [...s.birds].sort((p, q) => p.rank - q.rank); const was = save.players[0].bucks;
  const cup = newCup(save, { players: 1, level: 1, own: true }, ['hoops'], 'x'), f = finishGame(save, cup, s, E), me = f.rows.filter((r) => r.human === 0); assert.equal(me.length, 1); assert.equal(me[0].rank, 1); assert.equal(me[0].name, 'Bird0'); assert.equal(me[0].key, 'K0'); assert.ok(save.players[0].bucks > was); assert.equal(new Set(f.rows.map((r) => r.key)).size, f.rows.length);
});
const pad = (index) => ({ index, id: 'Vendor: 054c Product: 0ce6', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 18 }, () => ({ pressed: false, value: 0 })) });
const press = (io, p, b) => { p.buttons[b] = { pressed: true, value: 1 }; const r = io.poll(); p.buttons[b] = { pressed: false, value: 0 }; io.poll(); return r; };
test('the menu belongs to whoever paused: other controllers and other keyboards do nothing in it', () => {
  const [a, b] = (pads = [pad(0), pad(1)]), io = new InputManager(); io.crew = 3; press(io, a, 3); press(io, b, 3); assert.equal(press(io, b, 9).menu.by, 1, 'who pressed it'); io.only = 1;
  for (const k of [0, 1, 9, 12, 13]) { const m = press(io, a, k).menu; assert.ok(!m.ok && !m.back && !m.pause && !m.up && !m.down, `button ${k}`); } assert.ok(press(io, b, 0).menu.ok); assert.ok(press(io, b, 13).menu.down); io.pressed.add('ArrowDown'); io.pressed.add('Escape'); const m = io.poll().menu; assert.ok(!m.down && !m.pause, 'player 3 sits at the keyboard'); assert.ok(io.shut);
  io.crew = 2; io.pressed.add('ArrowDown'); assert.ok(io.poll().menu.down, 'nobody plays on the keyboard: it is a way in for everybody'); io.only = null; assert.ok(press(io, a, 0).menu.ok); pads = []; const kb = new InputManager(); kb.crew = 2; kb.pressed.add('Escape'); const t = kb.poll().menu; assert.equal(t.by, 0); assert.deepEqual(t.typed, [0, 1], 'two people, one Esc key');
});
test('countdown: one beep a second, five for the quarter and five for the shot clock, none for a clock that stands still', () => {
  const s = { phase: 'play', over: 0, pause: 0, period: 1, side: 0, free: null, clock: 60, shot: 24 }; let was = null; const heard = [], run = (secs, f = 1) => { for (let i = 0; i < secs * 60; i++) { s.clock = Math.max(0, s.clock - f / 60); s.shot = Math.max(0, s.shot - f / 60); const c = countdown(s, was); was = c.now; heard.push(...c.say); } };
  run(18.5); assert.deepEqual(heard, []); run(10); assert.deepEqual(heard, Array(5).fill('shot')); heard.length = 0; s.shot = 24; run(10, 0); s.shot = 4.5; run(0.1, 0); s.shot = 24; run(18); assert.deepEqual(heard, []); s.shot = 14; run(15); assert.deepEqual(heard, Array(5).fill('quarter'), 'late in the quarter only the quarter counts'); heard.length = 0; s.clock = 120; s.period = 2; run(1); assert.deepEqual(heard, []);
  const m = start(10, []), n = { quarter: 0, shot: 0 }; let w = null; for (let i = 0; i < 60 * 200 && m.period < 2; i++) { m.step([]); quiet(m); const c = countdown(m, w); w = c.now; for (const k of c.say) n[k]++; } assert.equal(n.quarter, 5, 'in a real match');
});
