// Arcade tennis: real scoring, serves that have to land where they should, shots that clear the net, and matches that end.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { COURTS, L, LENGTHS, SHOTS, SL, W1, W2 } from '../src/party/tennis.js';
const begin = (n, opt = {}, { people = 0, skill = 0.6, seed = 'T' } = {}) => new PartySim('tennis', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: i < people ? i : -1, skill: Array.isArray(skill) ? skill[i % 2] : skill })), { seed, extra: { tennis: { len: 'tie', wild: true, two: true, ...opt } } });
const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] }, clear = (s) => { s.marks.length = 0; for (const b of s.birds) b.events.length = 0; };
const play = (s, each, most = 1600) => { for (let i = 0; i < 60 * most && s.phase !== 'done'; i++) { each?.(s, i); s.step([]); clear(s); } return s; };

test('every length ends with a winner, on every court, with two to six birds', () => {
  let i = 0; for (const len of ['quick', 'tie', 'short', 'four']) for (const court of Object.keys(COURTS)) { const n = 2 + (i++ % 5), s = play(begin(n, { len, court }, { seed: `${len}${court}` })), R = LENGTHS[len], [a, b] = s.goals, hi = Math.max(a, b), lo = Math.min(a, b); assert.equal(s.phase, 'done'); assert.ok(s.birds.every((q) => Number.isFinite(q.x + q.z)));
    assert.notEqual(s.done, undefined); assert.equal(hi, s.goals[s.done]); if (R.tie) assert.ok(hi >= R.tie && hi - lo >= 2, `${len} ${s.goals}`); else assert.ok((hi === R.games && hi - lo >= 2) || hi === R.games + 1, `${len} ${s.goals}`); }
});
test('no match clock can interrupt a rally or award a one-point lead, including on tour', () => {
  for (const len of Object.keys(LENGTHS)) for (const whole of [false, true]) {
    const s = begin(2, { len, whole }, { people: 2 });
    for (let k = 0; k < 60 * 30 && s.play !== 'live'; k++) s.step([]);
    assert.equal(s.play, 'live'); s.time = 10000; s.step([]);
    assert.equal(s.phase, 'play'); assert.equal(s.play, 'live'); assert.equal(s.limit, Infinity);
    if (!s.tie) { const games = LENGTHS[len].games; s.games = [games, games]; s.tie = true; }
    const target = LENGTHS[len].tie ?? 7; s.pts = [target - 1, target - 1];
    s.game.point(s, 0, 'Winner'); assert.equal(s.done, undefined); play(s, null, 3); assert.equal(s.phase, 'play');
    s.play = 'live'; s.game.point(s, 0, 'Winner'); play(s, null, 3);
    assert.equal(s.phase, 'done'); assert.equal(s.done, 0); assert.equal(s.birds[0].rank, 1);
  }
});
test('points go love, 15, 30, 40, and deuce has to be won by two', () => {
  const s = begin(2, { len: 'four' }), T = s.game, win = (t) => { s.play = 'live'; T.point(s, t, 'x'); }; play(s, null, 5); s.pts = [0, 0]; win(0); assert.equal(s.now, '15 : Love'); win(1); assert.equal(s.now, '15 all'); win(0); win(0); assert.equal(s.now, '40 : 15'); win(1); win(1); assert.equal(s.now, 'Deuce'); win(1); assert.match(s.now, /^Advantage Bird 1/); win(0); assert.equal(s.now, 'Deuce'); win(0); win(0); assert.deepEqual([s.games, s.pts], [[1, 0], [0, 0]]); assert.match(s.now, /^Game, Bird 0/);
  s.games = [4, 3]; s.tie = false; for (let i = 0; i < 4; i++) win(1); assert.ok(s.tie, 'four all goes to a tiebreak'); for (let i = 0; i < 6; i++) win(0); assert.equal(s.done, undefined); win(0); assert.equal(s.done, 0); assert.deepEqual(s.goals, [5, 4]);
});
test('games are served in turn, and in a tiebreak it changes after the first point and then every two', () => {
  const s = begin(4, { len: 'tie' }), T = s.game, who = []; for (let i = 0; i < 9; i++) { T.line(s); who.push([s.serving, s.server]); s.play = 'live'; T.point(s, i % 2, 'x'); } const f = who[0][0]; assert.deepEqual(who.map((w) => w[0]), [f, 1 - f, 1 - f, f, f, 1 - f, 1 - f, f, f]); assert.equal(new Set(who.map((w) => w[1])).size, 4, 'everybody on court serves');
});
test('a serve lands in the box across, and every other shot clears the net and comes down where it was sent', () => {
  for (const right of [1, -1]) for (const team of [0, 1]) for (const wx of [-1, 0, 1]) for (const kind of ['top', 'slice', 'flat']) { const s = begin(2, { court: 'hard' }); s.serving = team; s.right = right; const b = s.birds[team], e = team ? 1 : -1; Object.assign(s.ball, { x: e * right * 1.6, z: e * (L + 0.3) }); s.play = 'toss'; s.game.serve(s, b, kind, { wx }, 1); const q = s.fate.land; assert.ok(q.z * -e > 0 && q.z * -e < SL, `${kind} ${q.z}`); assert.ok(q.x * -e * right > 0 && Math.abs(q.x) < W1, `${kind} ${right} ${team} ${wx}: ${q.x}`); }
  for (const court of Object.keys(COURTS)) for (const kind of Object.keys(SHOTS)) for (const p of [0, 0.5, 1]) for (const [x, y, z] of [[0, 1, -L], [5, 0.5, -L - 3], [-6, 2.5, -2], [6, 0.4, -1.5]]) for (const tx of [-4.5, 4.5]) for (const tz of [3.2, 8, 12]) { const s = begin(2, { court }); Object.assign(s.ball, { x, y, z }); s.game.send(s, s.birds[0], kind, tx, tz, { p }); const o = s.ball; while (o.z < 0) { const z0 = o.z, y0 = o.y; s.game.drift(s, 1 / 240); if (o.z >= 0) assert.ok(y0 + (o.y - y0) * (-z0 / (o.z - z0)) > 1.1, `${kind} ${p} from ${[x, y, z]} to ${[tx, tz]} hits the net`); } assert.ok(Math.hypot(s.fate.land.x - tx, s.fate.land.z - tz) < 1.6, `${kind}: ${s.fate.land.x.toFixed(1)} ${s.fate.land.z.toFixed(1)} instead of ${tx} ${tz}`); }
});
test('a longer hold hits harder, a third of the gauge buys a hot shot and a full one the Grand Squawk', () => {
  const T = begin(2).game, fast = (kind, p) => { const s = begin(2, { court: 'hard' }); Object.assign(s.ball, { x: 0, y: 1, z: -L }); T.send(s, s.birds[0], kind, 0, 10, { p }); return Math.hypot(s.ball.vx, s.ball.vz); }; for (const k of ['top', 'slice', 'flat']) assert.ok(fast(k, 1) > fast(k, 0) * 1.05, k); assert.ok(fast('hot', 1) > fast('flat', 1)); assert.ok(fast('grand', 1) > fast('hot', 1));
  for (const [heat, want, left] of [[0.2, null], [0.5, 'hot', 0.16], [1, 'grand', 0]]) { const s = begin(2, {}, { people: 1 }), b = s.birds[0]; play(s, null, 5); s.play = 'live'; s.turn = 0; s.last = 1; s.by = 1; s.serveHit = false; s.fate = null; b.role = 'on'; b.heat = heat; b.inp = { ...REST, hot: true, wx: 0, wz: 0 }; b.was = {}; Object.assign(s.ball, { x: b.x, y: 6, z: 0, vx: 0, vy: 0, vz: -0.1, g: 0, live: true, fierce: 0 }); s.game.step(s, 1 / 60); assert.equal(b.prep?.kind ?? null, want); if (want) { Object.assign(s.ball, { y: 1.2, z: b.z }); s.game.meet(s, b); assert.equal(s.ball.kind, want); assert.ok(b.heat < left + 0.12); } }
  const calm = play(begin(2, { wild: false }, { skill: 0.9 }), (s) => assert.ok(!s.ball.fierce)); assert.ok(calm.birds.every((b) => !b.stat.hot));
});
test('people always play, and computers wait their turn on the bench', () => {
  for (const [n, people] of [[6, 1], [6, 2], [6, 3], [5, 4]]) { const s = begin(n, { len: 'quick' }, { people }), seen = new Set(); play(s, () => { for (const q of s.birds) if (q.role === 'on') seen.add(q.id); for (let i = 0; i < people; i++) if (s.side[s.birds[i].team].filter((b) => b.human >= 0).length <= 2) assert.equal(s.birds[i].role, 'on'); }, 260); assert.ok(seen.size > 4 || n === 5); }
  const s = begin(6, { together: true }, { people: 2 }); assert.deepEqual(s.birds.slice(0, 2).map((b) => b.team), [0, 0]); assert.ok(s.side[1].length >= 2);
});
test('a better bird wins more often, and an ordinary person can win against easy rivals', () => {
  let good = 0; for (let i = 0; i < 8; i++) { const s = play(begin(2, { len: 'quick' }, { skill: [0.9, 0.3], seed: `g${i}` })); if (s.goals[0] > s.goals[1]) good++; } assert.ok(good >= 6, `${good} of 8`);
  /* somebody with slow hands: runs to the ring, presses topspin when the ball is on its way, aims now and then */ let won = 0; for (let i = 0; i < 6; i++) { const s = begin(2, { len: 'quick' }, { people: 1, skill: 0.2, seed: `p${i}` }); for (let k = 0; k < 60 * 400 && s.phase !== 'done'; k++) { const b = s.birds[0], q = s.fate?.strike, mine = s.play === 'live' && s.turn === 0 && s.flown > 0.3, tx = mine && q ? q.x : 0, tz = mine && q ? q.z - 0.3 : -L, d = Math.hypot(tx - b.x, tz - b.z); const near = mine && Math.hypot(s.ball.x - b.x, s.ball.z - b.z) < 5, dir = near ? [(s.n + s.rally) % 3 ? 0.8 : -0.8, 0.3] : d > 0.4 ? [(tx - b.x) / d, (tz - b.z) / d] : [0, 0], serve = s.server === 0 && (s.play === 'serve' ? s.t > 1 : s.play === 'toss' && s.t > 0.75); s.step([{ ...REST, mx: -dir[0], my: dir[1], jump: serve || (mine && s.flown > 0.5) }]); clear(s); } if (s.goals[0] > s.goals[1]) won++; } assert.ok(won >= 2, `${won} of 6`);
});
test('the ball stays on a court that is as wide as the match needs', () => { assert.equal(begin(2).W, W1); assert.equal(begin(4).W, W2); assert.equal(begin(4, { two: false }).W, W1); });
