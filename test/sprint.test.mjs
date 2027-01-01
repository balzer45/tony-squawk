// Sprinting: the right trigger in the sports, a click of the left stick in the hangouts.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import { HANG } from '../src/hangout/hang.js';
import { PLACES } from '../src/hangout/places.js';
import { REST, packInput, readInput } from '../src/net/wire.js';
const birds = (n, humans = 1) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < humans ? i : -1, mods: {}, skill: 0.6 }));
const begin = (id, n = 1, h = n) => { const s = new PartySim(id, birds(n, h), { seed: 'RUN' }); while (s.phase === 'countdown') s.step([]); return s; };

test('every sport sprints on the right trigger, runs out of breath, and gets it back', () => {
  for (const id of ['flamingoal', 'hoops']) {
    const s = begin(id), b = s.birds[0], dash = (inp, secs) => { let top = 0; for (let i = 0; i < secs * 60; i++) { if (i % (id === 'hoops' ? 120 : 60) === 0) s.spawnAt(b, -8, 6, Math.PI / 2); s.ball.x = 0; s.ball.z = -7; s.step([{ ...REST, mx: -1, ...inp }]); top = Math.max(top, b.speed); } return top; };
    const n = id === 'hoops' ? 2 : 1, walk = dash({}, n), run = dash({ r2: true, fire: true }, n);   // on the big court speed has to be built
     assert.ok(run > walk * 1.3, `${id}: ${run} against ${walk}`); assert.ok(b.wind < 1); dash({ r2: true, fire: true }, 3.5 * n); assert.ok(b.blown || b.wind < 0.4, `${id}: breath runs out`);
    dash({}, 6);
    if (id === 'hoops') { assert.equal(b.wind, 0.68 + 0.32 * b.energy, 'a worn bird breathes back only as far as its legs allow'); assert.ok(b.wind < 1, 'the match has spent something, so the tank is not full'); b.energy = 1; b.wind = 0.1; for (let i = 0; i < 400; i++) s.pace(b, REST, 0, 1 / 60, { run: false }); assert.equal(b.wind, 1, 'a fresh bird breathes all the way back'); }
    else assert.equal(b.wind, 1);
    assert.equal(b.blown, false); assert.ok(dash({ keys: true, l2: true }, n) > walk * 1.3, `${id}: the keyboard too`);
  }
});
test('the right trigger never passes, swings or pitches; the keys for that still do', () => {
  for (const id of ['hoops', 'baseball', 'flamingoal']) { const s = begin(id, 2); assert.equal(s.read({ ...REST, fire: true, r2: true }).fire, false); assert.equal(s.read({ ...REST, fire: true, keys: true }).fire, true); assert.ok(GAMES[id].keys.includes('sprint')); }
  assert.equal(new PartySim('brawl', birds(6), { seed: 'A' }).read({ ...REST, fire: true, r2: true }).fire, true, 'elsewhere it still fires');
});
test('base runners sprint, and rivals sprint in every sport', () => {
  const s = begin('baseball', 2), b = s.birds[0]; s.runs = [{ b, p: 0, goal: 1, color: b.color }]; b.inp = {}; GAMES.baseball.runners(s, 1 / 60, () => false); const slow = s.runs[0].v; b.inp = { run: true }; for (let i = 0; i < 20; i++) GAMES.baseball.runners(s, 1 / 60, () => false); assert.ok(s.runs[0].v > slow * 1.2);
  for (const id of ['hoops', 'baseball', 'flamingoal']) { const g = begin(id, 6, 0), ran = new Set(); for (let i = 0; i < 60 * 60 && g.phase === 'play'; i++) { g.step([]); for (const q of g.birds) if (q.sprint) ran.add(q.id); } assert.ok(ran.size >= 4, `${id}: ${ran.size} rivals ran`); }
});
test('in every hangout a click of the left stick sprints until the stick is let go', () => {
  PLACES.forEach((place, li) => {
    const s = new PartySim('hang', birds(1), { seed: `${li}`, game: HANG, extra: { place, folk: [], found: [], chat: () => ({ lines: ['.'] }) } }), b = s.birds[0], go = (n, inp) => { for (let i = 0; i < n; i++) s.step([{ ...REST, my: 1, ...inp }]); }, fresh = () => { s.spawnAt(b, place.start[0], place.start[1], 0); b.view = 0; };
    fresh(); go(40); const walk = b.speed; fresh(); go(3, { l3: true }); go(37); assert.ok(b.speed > walk * 1.4, `${place.id}: ${b.speed} against ${walk}`); s.step([{ ...REST }]); assert.equal(b.latch, false); go(40); assert.ok(b.speed < walk * 1.1); assert.equal(b.wind, 1, 'nobody gets tired on a stroll');
  });
});
test('sprint buttons cross the LAN', () => { const q = readInput(JSON.parse(JSON.stringify(packInput({ ...REST, r2: true, l3: true })))); assert.ok(q.r2 && q.l3); assert.ok(!readInput(packInput(REST)).r2); });
