// The Beakiful Game: the rules, the ball, the keepers, the buttons, and whole matches of computers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { BALL, FIELDS, GH, GW, SHAPES, dir, inBox, keeper, lineFor, minute, soccer, strike, tackle } from '../src/party/pitch.js';
import { KEEP } from '../src/party/pitchMind.js';
import { SETUPS } from '../src/party/setups.js';
import { armsFor } from '../src/party/cup.js';
import { thumbs } from './pitch-look.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] };
export const match = (o = {}, { seed = 'S', skill = 0.6, humans = 0, films = false, extra = {} } = {}) => { const n = (o.size ?? 11) * 2; return new PartySim('soccer', Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `Bird ${i}`, human: i < humans ? i : -1, skill: typeof skill === 'function' ? skill(i) : skill })), { seed, extra: { films, pitch: { size: 11, mins: 2, level: 'draw', ...o }, ...extra } }); };
const calm = (s) => { s.marks.length = 0; for (const b of s.birds) b.events.length = 0; };
const play = (s, pad = () => [], max = 90000, each) => { let k = 0; while (s.phase !== 'done' && k++ < max) { s.step(pad(s)); each?.(s); calm(s); } return s; };
/** Straight into open play, everybody else out of the way. */
const open = (s) => { s.phase = 'play'; s.time = 1; s.play = 'live'; s.set = null; s.cine = null; for (const b of s.birds) s.spawnAt(b, (b.team ? -1 : 1) * 40, b.seat * 4 - 30, 0); return s; };

test('whole matches of computers end with a proper score, and nobody ever leaves the ground or the numbers', () => {
  let goals = 0, passes = 0, tried = 0, shots = 0, wild = 0; for (let g = 0; g < 6; g++) { const s = play(match({}, { seed: `M${g}` }), undefined, undefined, (q) => { if (!Number.isFinite(q.ball.x + q.ball.y + q.ball.z) || q.birds.some((b) => !Number.isFinite(b.x + b.z) || Math.abs(b.x) > q.F.HL + 6 || Math.abs(b.z) > q.F.HW + 5)) wild++; });
    assert.equal(s.phase, 'done'); assert.equal(s.half, 2); goals += s.goals[0] + s.goals[1]; for (const T of s.team) { passes += T.ps; tried += T.pa; shots += T.sh; assert.ok(T.on <= T.sh && T.ps <= T.pa); } assert.equal(s.goals[0], s.feed.filter((f) => f.t === 0).length); }
  assert.equal(wild, 0); assert.ok(goals >= 2 && goals <= 30, `${goals} goals`); assert.ok(passes / tried > 0.6 && passes / tried < 0.92, `${passes} of ${tried}`); assert.ok(shots / 12 > 2.5, `${shots} shots`);
});
test('seven a side, and good teams beat bad ones', () => {
  const s = play(match({ size: 7 }, { seed: '7' })); assert.equal(s.birds.length, 14); assert.equal(s.F, FIELDS[7]); let w = 0; for (let g = 0; g < 3; g++) { const q = match({ size: 7 }, { seed: `W${g}`, skill: 0.5 }); for (const b of q.birds) b.skill = b.team ? 0.15 : 0.95; play(q); w += Math.sign(q.goals[0] - q.goals[1]); } assert.ok(w >= 2, `${w}`);
});
test('level after two halves: a draw, or penalties until somebody has won', () => {
  for (let g = 0; g < 5; g++) { const s = play(match({ what: 'pens' }, { seed: `P${g}` })), P = s.pens; assert.notEqual(P.n[0], P.n[1]); assert.ok(Math.abs(P.took[0] - P.took[1]) <= 1); assert.equal(P.log[0].filter(Boolean).length, P.n[0]); assert.match(s.game.final(s), /on penalties!$/); s.rank(); assert.equal(s.ranked.filter((b) => b.rank === 1).every((b) => b.team === (P.n[0] > P.n[1] ? 0 : 1)), true); }
  const s = match({ level: 'pens' }); s.phase = 'play'; s.play = 'live'; s.half = 2; s.clock = 9e3; s.more = 1; for (let i = 0; i < 400 && !s.pens; i++) s.step([]); assert.ok(s.pens); const d = match(); d.phase = 'play'; d.play = 'live'; d.half = 2; d.clock = 9e3; d.more = 1; play(d); assert.equal(d.pens, null); assert.equal(d.game.final(d), 'A draw!');
});
test('over the whole line between the posts is a goal, beside it a corner or a goal kick', () => {
  const at = (z, y, last) => { const s = open(match()), d = dir(s, 0); Object.assign(s.ball, { x: d * (s.F.HL - 0.2), y, z, vx: d * 20, vz: 0, vy: 0, by: -1, last: s.side[last].at(-1).id, kt: s.time, n: 1 }); s.spawnAt(keeper(s, 1), 0, 20, 0); for (let i = 0; i < 6 && s.play === 'live'; i++) s.step([]); return s; };
  let s = at(0, 1, 0); assert.deepEqual(s.goals, [1, 0]); assert.equal(s.next.k, 'kickoff'); assert.equal(s.next.team, 1); s = at(0, GH + 1.5, 0); assert.deepEqual(s.goals, [0, 0]); assert.equal(s.next.k, 'goal'); assert.equal(s.next.team, 1); s = at(GW + 3, BALL, 1); assert.equal(s.next.k, 'corner'); assert.equal(s.next.team, 0); s = at(0, 1, 1); assert.deepEqual(s.goals, [1, 0]); assert.equal(s.feed[0].own, true);
});
test('offside: behind the last line when the ball is played, never in the own half or from a throw-in', () => {
  const go = (ahead, half = 1) => { const s = open(match()), d = dir(s, 0), a = s.side[0].at(-1), b = s.side[0].at(-2); for (const q of s.side[1]) s.spawnAt(q, d * (q.seat === 0 ? 53 : 20), q.seat * 5 - 28, 0); s.spawnAt(b, d * 5 * half, 0, d > 0 ? Math.PI / 2 : -Math.PI / 2); s.spawnAt(a, d * (half > 0 ? 20 + ahead : -4), 6, 0); Object.assign(s.ball, { x: b.x, z: b.z, y: BALL, by: b.id, last: b.id }); strike(s, b, 'pass', 0.3, { ax: 1, az: 0, mate: a }); return s.offs.includes(a.id); };
  assert.equal(go(3), true); assert.equal(go(-3), false); assert.equal(go(0, -1), false); const s = open(match()); assert.ok(lineFor(s, 0) >= 0);
});
test('a foul in the box is a penalty, two yellow cards send a computer off, and never a player who stays with one bird', () => {
  let pens = 0, frees = 0, reds = 0; for (let g = 0; g < 200; g++) { const s = open(match({}, { seed: `F${g}` })), d = dir(s, 0), v = s.side[0].at(-1), t = s.side[1][3], deep = g % 2; t.stat.yc = 1; s.spawnAt(v, d * (deep ? 45 : 10), 0, d > 0 ? Math.PI / 2 : -Math.PI / 2); s.spawnAt(t, v.x - d * 1.4, 0, d > 0 ? Math.PI / 2 : -Math.PI / 2); Object.assign(s.ball, { x: v.x + d * 0.8, z: 0, y: BALL, by: v.id, last: v.id }); tackle(s, t, true); for (let i = 0; i < 40 && s.play === 'live'; i++) s.step([]); if (s.next?.k === 'pen') { pens++; assert.ok(inBox(s, v.x, v.z, 1)); } if (s.next?.k === 'free' && s.birds[t.id].stat.fl) frees++; if (t.stat.rc) { reds++; for (let i = 0; i < 260; i++) s.step([]); assert.equal(t.out, true); assert.equal(s.side[1].filter((b) => !b.out).length, 10); } }
  assert.ok(pens > 10 && frees > 10 && reds > 5, `${pens} ${frees} ${reds}`);
});
test('a keeper is always there, in the box, and only there in the wings', () => { const s = match(); play(s, undefined, 9000, (q) => { for (const t of [0, 1]) assert.ok(keeper(q, t)); const h = q.ball.by >= 0 && q.ball.hand ? q.birds[q.ball.by] : null; if (h && q.play === 'live') assert.equal(h.seat, 0); }); });
test('a person with slow thumbs beats the easy ones over a few matches, and changes birds with the ball', () => {
  let d = 0, birds = 0; for (let g = 0; g < 3; g++) { const had = new Set(), s = play(match({}, { seed: `H${g}`, skill: 0.1, humans: 1 }), (q) => [thumbs(q)], undefined, (q) => { const L = q.birds.filter((b) => b.human === 0); if (q.phase === 'play') assert.equal(L.length, 1); had.add(L[0]?.id); }); d += s.goals[0] - s.goals[1]; birds = Math.max(birds, had.size); assert.equal(s.birds.find((b) => b.human === 0).name, 'Bird 0'); } assert.ok(d > 0, `${d}`); assert.ok(birds > 5);
});
test('the buttons: hold to give it more, press early for first time, and too much goes over the bar', () => {
  const shoot = (hold) => { const s = open(match({}, { humans: 1 })), b = s.birds.find((q) => q.human === 0), d = dir(s, b.team); for (let i = 0; i < 8; i++) s.step([REST]); s.spawnAt(b, d * 36, 0, d > 0 ? Math.PI / 2 : -Math.PI / 2); for (const q of s.birds) if (q !== b) s.spawnAt(q, -d * 40, q.id * 2 - 20, 0); Object.assign(s.ball, { x: b.x + d * 0.7, z: 0, y: BALL, by: b.id, last: b.id, hand: false }); const way = { ...REST, mx: -d }; for (let i = 0; i < hold; i++) s.step([{ ...way, circle: true }]); s.step([way]); return s; };
  const a = shoot(8), b = shoot(26); assert.ok(a.ball.shot && b.ball.shot); assert.ok(Math.hypot(b.ball.vx, b.ball.vz) > Math.hypot(a.ball.vx, a.ball.vz)); let over = 0; for (let i = 0; i < 6; i++) { const c = shoot(60); if ((c.ball.goalward?.y ?? 9) > GH) over++; } assert.ok(over > 3);
});
test('every choice on the rules card gives a game that starts, and in a party it is a shootout', () => {
  const D = SETUPS.soccer; for (const k of ['what', 'size', 'mins', 'shape', 'level', 'sides']) for (const [v] of D.list(D.start, k)) { const o = { ...D.start }; D.put(o, k, v); assert.ok(D.ok(o), `${k} ${v}`); const s = new PartySim('soccer', Array.from({ length: soccer.variant(D.extra(o)).squad }, (_, i) => ({ key: `B${i}`, name: `${i}`, human: i < 2 ? i : -1 })), { seed: 'x', extra: D.extra(o) }); for (let i = 0; i < 400; i++) s.step([]); if (o.sides === 'together') assert.equal(s.birds[0].team, s.birds[1].team); } assert.deepEqual(armsFor('soccer', 'x'), { pitch: { what: 'pens' } });
  for (const [k, S] of Object.entries(SHAPES)) { assert.equal(S.at.length, k === '7' ? 7 : 11, k); assert.equal(S.at[0][2], 'GK'); assert.equal(S.at.filter((a) => a[2] === 'GK').length, 1); }
});
test('the clock says 1 to 90, and the sides change ends', () => { const s = match(); assert.equal(minute(s), 1); const d = dir(s, 0); s.half = 2; assert.equal(dir(s, 0), -d); s.clock = 9e3; assert.equal(minute(s), 90); });
test('a player who keeps the ball in the keeper\'s hands has to let it go after a while, and one who kicks in time kicks it', () => {
  const held = (pad) => { const s = open(match({}, { humans: 1 })), me = s.birds.find((q) => q.human === 0), k = s.side[me.team][0]; if (k !== me) { k.human = k.pilot = 0; me.human = me.pilot = -1; } s.spawnAt(k, -dir(s, k.team) * (s.F.HL - 5), 0, 0); Object.assign(s.ball, { by: k.id, hand: true, last: k.id, to: -1 }); k.held.hold = 0; let t = 0; while (s.ball.by === k.id && s.ball.hand && t < 30) { s.step([{ ...REST, ...pad(t) }]); calm(s); t += 1 / 60; } return t; };
  const t = held(() => ({})); assert.ok(t > KEEP - 0.5 && t < KEEP + 0.5, `idle hands let go after ${t.toFixed(1)} s`); assert.ok(held((q) => ({ jump: q > 1 && q < 1.2 })) < 2, 'a press still kicks at once');
});
test('a player who stands still on the ball loses it, to easy opponents too and with another player beside them', () => {
  const stands = (skill, humans, near = 4) => { const s = open(match({}, { humans, skill })), me = s.birds.find((q) => q.human === 0); s.spawnAt(me, 0, 0, 0); if (humans > 1) { const q = s.birds.find((e) => e.human === 1); assert.notEqual(q.team, me.team); s.spawnAt(q, near, near, 0); } Object.assign(s.ball, { by: me.id, hand: false, last: me.id, to: -1, x: 0, z: 0.7 }); let t = 0; while (s.ball.by === me.id && s.play === 'live' && t < 60) { s.step([REST, REST]); calm(s); t += 1 / 60; } return t; };
  for (const skill of [0.1, 0.4, 0.9]) for (const humans of [1, 2]) { const t = stands(skill, humans); assert.ok(t < 30, `skill ${skill}, ${humans} players: ${t.toFixed(1)} s`); }
  assert.ok(stands(0.4, 2, 1.2) < 30, 'also with the other player right beside the ball and doing nothing');
});
