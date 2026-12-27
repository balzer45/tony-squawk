// Films in the middle of the games: they hold the clock, anybody can skip them, they stay out of the way, and the switch turns all of them off.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import { OPEN, cue, reeling } from '../src/party/reel.js';
import { Director } from '../src/party/director.js';
import { Listener, Teller } from '../src/net/graph.js';
import { RaceSim, field, trackFromCode } from './helpers.mjs';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, jump: false, taps: [] }, JUMP = { ...REST, jump: true };
const game = (id, extra = { films: true }, humans = 1, n = 4) => new PartySim(id, Array.from({ length: n }, (_, i) => ({ name: `B${i}`, color: '#ff3f97', human: i < humans ? i : -1, look: {}, skill: 0.8, mods: {} })), { seed: 'FILM', extra });
const run = (s, secs, inp = REST) => { for (let i = 0; i < secs / STEP; i++) s.step([inp]); s.marks.length = 0; s.birds.forEach((b) => { b.events.length = 0; }); };

test('an opening comes before the count, and the count is as long as ever', () => {
  const s = game('hotTiles'), t = s.time; assert.ok(reeling(s)); run(s, OPEN - 0.1); assert.equal(s.time, t); run(s, 0.3); assert.equal(s.cine, null); assert.ok(s.time > t && s.time < t + 0.3 && s.phase === 'countdown');
});
test('a fresh press skips it, a button that was held all along does not, and the press is no jump', () => {
  const s = game('hotTiles'); run(s, 1, JUMP); assert.ok(reeling(s), 'held since the menu'); run(s, 0.1); s.step([JUMP]); assert.equal(s.cine, null); s.step([JUMP]); assert.equal(s.birds[0].vy || 0, 0);
});
test('switched off, or never asked for, there is none of it', () => {
  for (const extra of [{ films: false }, {}]) { const s = game('flamingoal', extra); assert.ok(!s.cine); assert.equal(cue(s, s.birds[0], 'x'), false); run(s, 4); assert.equal(s.phase, 'play'); assert.equal(cue(s, s.birds[0], 'x'), false); }
});
test('games with a film of their own keep it, and none gets two', () => { for (const id of ['hoops', 'golf', 'decathlon', 'royale', 'flockcar', 'formula']) assert.equal(game(id).cine, null, id); assert.equal(game('quiz', { films: true, film: true }).cine, null); for (const id of Object.keys(GAMES)) assert.ok(game(id).films !== undefined, id); });
test('a big moment plays out first, then stands still, never two close together, and only so many', () => {
  const s = game('flamingoal'); s.cine = null; run(s, 5); assert.equal(s.phase, 'play'); s.cineAt = -99; s.cine = null; s.cines = 2; assert.ok(cue(s, s.birds[1], 'GOAL!', { wait: 0.5, post: 0.3 })); const t = s.time; run(s, 0.3); assert.ok(s.time > t && !reeling(s)); run(s, 0.4); assert.ok(reeling(s)); const at = s.time, where = s.birds.map((b) => [b.x, b.z]); run(s, 1);
  assert.equal(s.time, at); assert.deepEqual(s.birds.map((b) => [b.x, b.z]), where); run(s, 9); assert.equal(s.cine, null); assert.ok(s.time > at); assert.equal(cue(s, s.birds[1], 'again'), s.time - t >= 9); s.cines = 0; s.cineAt = -99; s.cine = null; assert.equal(cue(s, s.birds[1], 'too many'), false);
});
test('a guest on the LAN sees the same film, to the same moment, and its end', () => { const a = game('flamingoal'), b = game('flamingoal'), T = new Teller(a), L = new Listener(b), send = () => L.apply(JSON.parse(JSON.stringify(T.diff()))); run(a, 1); send(); assert.ok(reeling(b)); assert.ok(Math.abs(b.cine.left - a.cine.left) < 1e-3); run(a, 0.1); a.step([JUMP]); send(); assert.ok(!reeling(b)); });
test('a replay leaves the game exactly as it found it', () => {
  const s = game('flamingoal', { films: true }, 0), ses = { sim: s, view: [], idle: 0, audio: {}, humans: [] }, D = new Director(ses); s.cine = null; run(s, 3.5); for (let i = 0; i < 240; i++) { s.step([]); ses.view = s.birds.map((b) => ({ ...b })); D.keep(); }
  s.cine = null; s.cineAt = -99; s.cines = 3; assert.ok(cue(s, s.birds[2], 'GOAL!', { wait: 0, post: 0 })); s.step([]); s.step([]); assert.equal(D.mode, 'replay'); const plain = () => JSON.stringify([s.birds.map((b) => [b.x, b.y, b.z, b.psi, b.score, b.human]), Object.entries(s.ball).filter(([, v]) => typeof v !== 'object'), s.time, s.goals, s.cine, s.hold, s.phase]), was = plain(), x = s.birds.map((b) => b.x); s.cine.left -= 0.3; const left = plain(); D.rewind(); assert.notDeepEqual(s.birds.map((b) => b.x), x, 'back in time'); assert.ok(s.cine); D.back(); assert.equal(plain(), left); assert.notEqual(was, '');
});
test('a race: the count waits for the film, a press ends it, and the winner is shown until somebody presses on', () => {
  const T = trackFromCode('BOARDWALK/FILM'), make = (o) => new RaceSim(T, field('BOARDWALK/FILM', 1, 4), { laps: 1, ...o }), s = make({ films: true, open: 5 }), t = s.time; for (let i = 0; i < 120; i++) s.step([REST]); assert.equal(s.time, t); assert.ok(s.open < 4.1 && s.open > 3.9); s.step([{ ...REST, taps: [1] }]); assert.equal(s.open, 0); s.step([REST]); assert.ok(s.time > t);
  const p = make({}); p.step([REST]); assert.ok(p.time > t); s.phase = 'done'; for (let i = 0; i < 200; i++) s.step([REST]); assert.ok(!s.endSkip); s.step([JUMP]); assert.ok(s.endSkip);
});
