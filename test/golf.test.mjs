import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import { FX } from '../src/input/dualsense.js';
import { swingFeel } from '../src/input/triggers.js';
import { UP, capOf, hole, overPar, toPar } from '../src/party/golf.js';
import { CLUBS, PUTT } from '../src/party/golfBall.js';
import { COUNT, FLAG, MILL, PARS, holeAt, shut } from '../src/party/golfCourse.js';
const field = (n, human = 0, mods = {}) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < human ? i : -1, mods, skill: 0.6 }));
const begin = (n, human = 0, round = { from: 0, holes: 1 }, seed = 'GOLF') => { const s = new PartySim('golf', field(n, human), { seed, extra: { round } }); while (s.phase === 'countdown') s.step([]); return s; };
const tidy = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
/** Plays on until something is true. inputs: (time) => list. */
const until = (s, ok, inputs = () => [], most = 60) => { let n = 0; while (!ok()) { s.step(inputs(n * STEP)); tidy(s); assert.ok(++n < most / STEP, 'took too long'); } return n * STEP; };
const A = { jump: true }, REST = {};
/** Player one takes a swing: power up to p, then the third press this far from the line (in meter lengths, early is positive). */
const swing = (s, p, off = 0, more = {}) => { const b = s.birds[0], rest = () => [REST]; until(s, () => b.mode === 'aim' && b.modeT > 0.3, rest); s.step([A]); s.step([REST]); until(s, () => b.meter.at >= p - 0.004, () => [more]); s.step([{ ...A, ...more }]); const power = b.meter.power; if (!CLUBS[b.club].putt) { until(s, () => b.meter.at <= off + 0.006, () => [more]); s.step([{ ...A, ...more }]); } const err = b.meter.err; until(s, () => b.mode === 'fly', rest); return { power, err }; };

test('eighteen holes, par 72, every one with a tee, a green you can stand on and a way round', () => {
  assert.equal(COUNT, 18); assert.equal(PARS.reduce((a, b) => a + b, 0), 72); const names = new Set(), looks = new Set(), first = PARS.slice(0, 9).reduce((a, b) => a + b, 0); assert.equal(first, 36);
  for (let i = 0; i < COUNT; i++) {
    const H = holeAt(i); names.add(H.name); looks.add(`${H.biome}/${H.style}`); assert.ok(H.par >= 3 && H.par <= 5); assert.ok(H.len > 40 && H.len < 400, H.name); assert.equal(H.lie(0, 0), 'tee', H.name); assert.equal(H.lie(H.pin.x, H.pin.z), 'green', H.name);
    for (let a = 0; a < 6.28; a += 0.4) { const x = H.pin.x + Math.sin(a) * 1.2, z = H.pin.z + Math.cos(a) * 1.2; assert.equal(H.lie(x, z), 'green', `${H.name}: the cup is well inside the green`); assert.ok(Math.hypot(...H.slope(x, z)) < 0.12, `${H.name}: a ball can stop by the cup`); }
    assert.ok(H.height(0, 0) > -3 && H.pin.y > -3.5, `${H.name} is above the sea`); for (const t of H.trees) assert.ok(Math.hypot(t.x, t.z) > 6 && H.edge(t.x, t.z) < 0 && !['green', 'water'].includes(H.lie(t.x, t.z)), `${H.name}: a tree in the way`);
    for (let x = H.bounds.x0; x < H.bounds.x1; x += 7) for (let z = H.bounds.z0; z < H.bounds.z1; z += 7) assert.ok(Number.isFinite(H.height(x, z)) && Number.isFinite(H.edge(x, z)));
  }
  assert.equal(names.size, 18); assert.ok(looks.size >= 12, `${looks.size} looks`); assert.ok(FLAG > 2 && MILL.door > 0.4); let open = 0; for (let t = 0; t < 30; t += 0.05) open += !shut(t); assert.ok(open > 200 && open < 590, 'the windmill opens and shuts');
});
test('three presses: start, power, and a clean hit on the line', () => {
  let s = begin(1, 1), b = s.birds[0]; until(s, () => b.mode === 'aim', () => [REST]); assert.equal(b.club, 0, 'the caddy hands over a driver'); assert.ok(Math.hypot(b.x - b.ball.x, b.z - b.ball.z) < 1.4, 'the bird stands by its ball');
  const full = swing(s, 1); assert.ok(full.power > 0.97); assert.equal(full.err, 0, 'clean'); assert.equal(b.strokes, 1); until(s, () => b.mode !== 'fly', () => [REST]); const far = Math.hypot(b.ball.x - b.from.x, b.ball.z); assert.ok(far > 65 && far < 125, `${far} m`);
  s = begin(1, 1); b = s.birds[0]; const half = swing(s, 0.5); assert.ok(Math.abs(half.power - 0.5) < 0.03); until(s, () => b.mode !== 'fly', () => [REST]); const near = Math.hypot(b.ball.x - b.from.x, b.ball.z); assert.ok(near < far * 0.75 && near > 20, `${near} m`);
  const side = [0.1, -0.1].map((off) => { const g = begin(1, 1), q = g.birds[0], r = swing(g, 0.9, off); assert.ok(Math.sign(r.err) === Math.sign(off), `${r.err}`); let x = 0; const at = q.ball.x; until(g, () => q.mode !== 'fly', () => { x = q.ball.x - at; return [REST]; }); return x; }); assert.ok(side[0] * side[1] < 0, `early and late bend opposite ways: ${side}`);
});
test('letting the meter come all the way back is no swing, and W and S choose clubs', () => {
  const s = begin(1, 1), b = s.birds[0]; until(s, () => b.mode === 'aim' && b.modeT > 0.3, () => [REST]); s.step([A]); s.step([REST]); assert.equal(b.mode, 'swing'); const t = until(s, () => b.mode === 'aim', () => [REST]); assert.ok(t > UP * 1.8 && b.strokes === 0);
  const tap = (p) => { s.step([p]); s.step([REST]); }; const c = b.club; tap({ r1: true }); assert.equal(b.club, c + 1); tap({ l1: true }); assert.equal(b.club, c); tap({ keys: true, my: -1 }); assert.equal(b.club, c + 1, 'S on the keyboard'); tap({ keys: true, my: 1 }); assert.equal(b.club, c);
  const was = b.view; for (let i = 0; i < 40; i++) s.step([{ mx: 1 }]); assert.ok(b.view < was - 0.1, 'the stick aims'); const reach = b.reach; assert.ok(b.supers >= 1); tap({ tri: true }); assert.ok(b.reach > reach * 1.08, 'a power shot reaches further'); tap({ tri: true }); assert.ok(Math.abs(b.reach - reach) < 1e-6);
});
test('any of the three buttons swings, and over a network a press counts from when it was made', () => {
  for (const k of ['jump', 'sq', 'r2']) { const s = begin(1, 1), b = s.birds[0]; until(s, () => b.mode === 'aim' && b.modeT > 0.3, () => [REST]); s.step([{ [k]: true }]); assert.equal(b.mode, 'swing', k); }
  const power = (ago) => { const s = begin(1, 1), b = s.birds[0]; until(s, () => b.mode === 'aim' && b.modeT > 0.3, () => [REST]); s.step([A]); s.step([REST]); until(s, () => b.meter.at >= 0.7, () => [REST]); s.step([{ ...A, ago }]); return b.meter.power; }; assert.ok(Math.abs(power(0) - power(0.1) - 0.1 / UP) < 0.01);
});
test('water costs a stroke and puts the ball back on land', () => {
  const s = begin(1, 1, { from: 1, holes: 1 }), b = s.birds[0], H = hole(s); until(s, () => b.mode === 'aim', () => [REST]); swing(s, 0.35); until(s, () => b.mode !== 'fly', () => [REST]); assert.equal(b.strokes, 2, 'the shot and the penalty'); assert.ok(H.edge(b.ball.x, b.ball.z) < 0); assert.ok(!['water', 'sea'].includes(H.lie(b.ball.x, b.ball.z)));
});
test('a short putt drops, and the hole is written on the card', () => {
  const s = begin(1, 1), b = s.birds[0], H = hole(s); until(s, () => b.mode === 'aim', () => [REST]); Object.assign(b.ball, { x: H.pin.x, z: H.pin.z - 1.6, mode: 'rest' }); b.ball.y = H.height(b.ball.x, b.ball.z) + 0.16; b.lie = 'green'; b.mind.idea = null; b.strokes = 2; b.mode = 'run'; b.x = b.ball.x; b.z = b.ball.z - 1; until(s, () => b.mode === 'aim', () => [REST]); assert.ok(b.club >= PUTT, 'the caddy hands over a putter'); assert.ok(b.mark > 0 && b.mark < 1);
  swing(s, b.mark); until(s, () => b.mode === 'in', () => [REST]); assert.deepEqual(b.card, [3]); assert.equal(overPar(s, b), 3 - H.par); until(s, () => s.phase === 'done', () => [REST]); assert.equal(b.score, 3);
});
test('once every player has holed out the rivals finish too, and nobody waits', () => {
  const s = begin(6, 2); until(s, () => s.stage === 'play' && s.birds[0].mode === 'aim' && s.birds[1].mode === 'aim', () => [REST, REST]); for (const b of s.birds.slice(0, 2)) { b.strokes = 3; b.mode = 'in'; b.card.push(3); } const t = until(s, () => s.stage === 'card' || s.phase === 'done', () => [REST, REST]); assert.ok(t < 4, `${t} s`); for (const b of s.birds) { assert.equal(b.card.length, 1); assert.ok(b.card[0] >= 1 && b.card[0] <= capOf(hole(s))); }
});
test('the scorecard adds up, the lowest score wins, and the same seed plays the same round', () => {
  const play = () => { const s = begin(6, 0, { from: 6, holes: 12 }, 'CARD'); until(s, () => s.phase === 'done', () => [], 1500); return s; }, s = play(), T = s.game.sheet(s); assert.equal(T.length, 2); const pars = PARS.slice(6, 18).reduce((a, b) => a + b, 0);
  for (const b of s.birds) { assert.equal(b.card.length, 12); const sum = b.card.reduce((a, v) => a + v, 0); assert.equal(b.score, sum); assert.equal(overPar(s, b), sum - pars); const rows = T.map((t) => t.rows.find((r) => r.cells[0] === b.name).cells); assert.equal(rows[0].at(-1) + rows[1].at(-3), sum); assert.equal(rows[1].at(-2), sum); assert.equal(rows[1].at(-1), toPar(sum - pars)); for (const q of T) for (const r of q.rows) assert.equal(r.cells.length, q.heads.length); }
  const L = s.ranked; for (let i = 1; i < L.length; i++) assert.ok(L[i - 1].score <= L[i].score); assert.deepEqual(play().birds.map((b) => b.card), s.birds.map((b) => b.card)); assert.ok(GAMES.golf.time > 0);
});
test('a round is a full eighteen, or a part of it, and a party picks three holes', async () => {
  const { armsFor } = await import('../src/party/cup.js'), a = armsFor('golf', 'P1'), g = new PartySim('golf', field(2), { seed: 'x', extra: a }); assert.equal(g.round.holes, 3); assert.ok(g.round.from + 3 <= 18); const { SETUPS } = await import('../src/party/setups.js'); const all = SETUPS.golf.extra(SETUPS.golf.start); assert.ok(all.round.holes === 18 && all.round.from === 0);
});
test('the trigger pulls like a bowstring while the meter climbs', () => {
  const s = begin(1, 1), b = s.birds[0]; until(s, () => b.mode === 'aim' && b.modeT > 0.3, () => [REST]); const rest = swingFeel(b); s.step([A]); s.step([REST]); until(s, () => b.meter?.at > 0.8, () => [REST]); const up = swingFeel(b); assert.ok(Array.isArray(up) || ArrayBuffer.isView(up)); assert.notDeepEqual([...rest], [...up]); assert.notDeepEqual([...up], [...FX.off()]);
});
