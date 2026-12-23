import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim, STEP } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import { WEAPONS } from '../src/party/brawl.js';
import { BASES } from '../src/party/baseball.js';
const field = (n, human = 0, skill = 0.6) => Array.from({ length: n }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i < human ? i : -1, mods: {}, skill }));
const begin = (id, n, human = 0, seed = 'T') => { const s = new PartySim(id, field(n, human), { seed }); while (s.phase === 'countdown') s.step([]); return s; };
const clean = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };

test('Beak Ops is a five-minute team deathmatch on a big map', () => {
  const G = GAMES.ops, s = begin('ops', 12); assert.equal(G.time, 300); assert.equal(s.limit, 300); assert.ok(s.hx * 2 >= 60 && s.hz * 2 >= 60, `${s.hx * 2} by ${s.hz * 2} metres`); assert.deepEqual([0, 1].map((t) => s.birds.filter((b) => b.team === t).length), [6, 6]);
  let far = 0; const from = s.birds.map((b) => [b.x, b.z]); while (s.phase === 'play') { s.step([]); clean(s); s.birds.forEach((b, i) => { far = Math.max(far, Math.hypot(b.x - from[i][0], b.z - from[i][1])); }); }
  assert.ok(far > 40, 'birds cross the map'); assert.equal(s.goals[0] + s.goals[1] > 40, true, 'plenty of action'); const kills = [0, 1].map((t) => s.birds.filter((b) => b.team === t).reduce((a, b) => a + b.kills, 0)); kills.forEach((k, t) => assert.ok(s.goals[t] >= k && s.goals[t] - k <= 4, `${k} kills, ${s.goals[t]} points: the rest are the other side's own grenades`));
});

const duel = () => { const s = begin('brawl', 2, 2), [a, b] = s.birds; s.boxes.length = 0; s.gifts.length = 0; const reset = (gap = 2.2) => { Object.assign(a, { x: 0, z: 0, vx: 0, vz: 0, view: 0, psi: 0, face: 0, hp: 100, guard: 100, act: null, stun: 0, safe: 0, block: false }); Object.assign(b, { x: 0, z: gap, vx: 0, vz: 0, view: Math.PI, psi: Math.PI, face: Math.PI, hp: 100, guard: 100, act: null, stun: 0, safe: 0, block: false, out: false }); }; reset(); return { s, a, b, reset, go: (pa, pb, secs) => { for (let t = 0; t < secs; t += STEP) { s.step([typeof pa === 'function' ? pa(t) : pa, typeof pb === 'function' ? pb(t) : pb]); } } }; };
const tap = (k, at = 0) => (t) => (t >= at && t < at + 0.05 ? { [k]: true } : {});
test('Beak Brawl: hits hurt, blocks hold, heavy blows wear a guard down, and a late block parries', () => {
  const { a, b, go, reset, s } = duel(); go({}, {}, 1.6); reset(); go(tap('sq'), {}, 0.5); assert.ok(b.hp < 100 && b.hp > 85, `a jab takes ${100 - b.hp}`);
  reset(); go(tap('tri'), {}, 1); const heavy = 100 - b.hp; assert.ok(heavy > 18, 'a heavy blow takes more');
  reset(); go((t) => tap('sq', 0.5)(t), { l2: true }, 1); assert.equal(b.hp, 100, 'blocked'); assert.ok(b.guard < 100); const light = b.guard; reset(); go((t) => tap('tri', 0.5)(t), { l2: true }, 1.05); assert.equal(b.hp, 100); assert.ok(b.guard < light, 'heavy costs more guard');
  reset(); b.guard = 5; go((t) => tap('tri', 0.5)(t), { l2: true }, 0.98); assert.ok(b.stun > 0, 'an empty guard breaks');
  go({}, {}, 1.5); reset(); go(tap('tri'), (t) => (t > 0.36 ? { l2: true } : {}), 0.6); assert.equal(b.hp, 100); assert.ok(a.stun > 0.4, 'a parry leaves the attacker open'); void s;
});
test('Beak Brawl: a dodge slips through, weapons hit harder and wear out, knocked-out birds return', () => {
  const { s, a, b, go, reset } = duel(); go({}, {}, 1.6); reset(); b.charge = 1; go(tap('tri'), (t) => (t > 0.38 && t < 0.42 ? { dash: true, mx: 1 } : {}), 0.7); assert.equal(b.hp, 100, 'dodged');
  reset(); go(tap('sq'), {}, 0.5); const bare = 100 - b.hp; go({}, {}, 1); reset(3); a.arm = 'hammer'; a.uses = 1; go(tap('sq'), {}, 0.7); assert.ok(100 - b.hp > bare * 1.5); assert.equal(a.arm, 'wings', 'it broke'); assert.ok(Object.values(WEAPONS).filter((w) => w.uses).length >= 3);
  go({}, {}, 1); reset(); b.hp = 1; go(tap('sq'), {}, 0.5); assert.ok(b.out); assert.equal(a.score, 1); go({}, {}, 2.6); assert.ok(!b.out && b.hp === 100);
});

const upTo = (s, want, inputs = () => [{}, {}], max = 40) => { let t = 0; while (s.play !== want && t < max && s.phase === 'play') { s.step(inputs()); clean(s); t += STEP; } assert.equal(s.play, want); };
test('Flamingo Baseball: strikes, walks, hits and home runs count the way they should', () => {
  const s = begin('baseball', 2, 2), [bat, arm] = [s.batter, s.pitcher]; assert.notEqual(bat.team, arm.team); const input = (pb, pa) => { const o = []; o[bat.human] = pb; o[arm.human] = pa; return o; };
  const pitch = (aim) => { upTo(s, 'ready'); for (let i = 0; i < 40 && s.play === 'ready'; i++) { s.step(input({}, i > 25 ? { jump: true, mx: aim } : { mx: aim })); clean(s); } assert.equal(s.play, 'pitch'); };
  pitch(0); upTo(s, 'dead'); assert.equal(s.strikes, 1, 'watched one down the middle'); pitch(1); upTo(s, 'dead'); assert.equal(s.balls, 1, 'wide'); pitch(1); upTo(s, 'dead'); pitch(-1); upTo(s, 'dead'); assert.ok(s.runs.length === 1 && s.runs[0].goal === 1, 'a walk'); 
  pitch(0); const q = s.pitch; while (q.T - q.t > 0.1) s.step([{}, {}]); const o = []; o[s.batter.human] = { jump: true }; s.step(o); assert.ok(s.batter.swung.hit); while (s.play === 'pitch') s.step([{}, {}]); assert.ok(['live', 'dead'].includes(s.play)); assert.ok(Math.hypot(s.ball.vx, s.ball.vz) > 10, 'well struck');
  Object.assign(s, { play: 'live', t: 0.3, landed: false, hold: null, toss: null, homer: false, wide: true, path: [{ t: 9, x: 0, y: 0, z: 0 }], shot: { by: s.batter } }); s.runs = [{ b: null, p: 2, goal: 2 }, { b: s.batter, p: 0, goal: 1, bat: true }]; Object.assign(s.ball, { x: 0, y: 6, z: BASES[0].z + 32, vx: 0, vy: 5, vz: 30 }); const was = s.goals[s.bat], side = s.bat; for (let i = 0; i < 700 && s.runs.length; i++) { s.step([{}, {}]); clean(s); } assert.equal(s.goals[side], was + 2, 'a homer brings everyone home');
});
test('Flamingo Baseball: every side bats, three outs change ends, and the clock is rarely needed', () => {
  for (const n of [2, 3, 4, 6]) for (let k = 0; k < 4; k++) { const s = begin('baseball', n, 0, `N${n}${k}`); while (s.phase === 'play') { s.step([]); clean(s); assert.ok(s.outs <= 3 && s.strikes <= 3 && s.balls <= 3 && s.runs.length <= 4); } assert.ok(s.lines[0].length >= 2 || s.time >= s.limit - 1, `${n} birds: ${s.lines[0].length} innings`); assert.ok(s.time > 40); assert.equal(s.birds.reduce((a, b) => a + b.homers, 0) >= 0, true); }
});

const ball = (n, human = 0, seed = 'H') => { const s = new PartySim('hoops', field(n, human), { seed }); while (s.phase === 'countdown') s.step([]); return s; };
const until = (s, f, max = 60) => { for (let i = 0; i < max * 60 && s.phase === 'play'; i++) { s.step([{}, {}]); clean(s); if (f()) return true; } return false; };
test('Flamingsketball: every match starts with a tip-off, and the bird that jumps at the right moment wins it', () => {
  const wins = [0, 0]; for (let i = 0; i < 20; i++) { const s = ball(6, 0, `T${i}`); assert.ok(s.tip); s.step([]); const [a, b] = s.tip.ids.map((k) => s.birds[k]); assert.ok(a.team !== b.team && Math.abs(a.x) < 1.5 && Math.abs(b.x) < 1.5 && s.ball.vy > 0); const left = s.limit - s.time; assert.ok(until(s, () => s.ball.by >= 0, 6)); assert.ok(!s.tip); wins[s.birds[s.ball.by].team]++; assert.ok(s.limit - s.time > left - 1.8, 'the clock waited for the tip'); }
  assert.ok(wins[0] && wins[1], `both sides win some: ${wins}`);
  const s = ball(2, 2); for (let i = 0; s.tip && i < 300; i++) { s.step([{ jump: s.tip.t > 0.75 }, {}]); clean(s); } assert.equal(s.ball.last, 0, 'the one that jumped');
});
test('Flamingsketball: a basket is worth 2 or 3, then the other side throws the ball in from behind the baseline', () => {
  for (let i = 0; i < 4; i++) { const s = ball(6, 0, `I${i}`); let n = 0; while (s.phase === 'play') { const was = [...s.goals]; s.step([]); clean(s); const got = s.goals.map((g, t) => g - was[t]); assert.ok(got.every((g) => [0, 2, 3].includes(g))); const I = s.inb; if (I && s.ball.mode === 'dead' && !I.seen) { I.seen = true; n++; } if (I?.set) { const b = s.birds[I.by]; assert.equal(b.team, I.team); assert.ok(Math.abs(b.x) > 16.4 || Math.abs(b.z) > 9, 'stands outside the lines'); for (const f of s.birds) if (f.team !== I.team) assert.ok(Math.hypot(f.x - I.x, f.z - I.z) > 3.4, 'nobody crowds the throw'); } for (const b of s.birds) if (I?.by !== b.id && !b.outside) assert.ok(Math.abs(b.x) < 16.5 && Math.abs(b.z) < 9.1); } assert.ok(n >= 8, `${n} throw-ins`); assert.ok(s.time < 190, `${s.time}`); }
  const s = ball(6, 0, 'B'); let team = -1; assert.ok(until(s, () => { if (s.ball.mode === 'net') team = s.ball.hoop; return s.inb?.set; })); assert.equal(s.inb.team, 1 - team); assert.ok(Math.sign(s.inb.x) === (team ? -1 : 1), 'behind the hoop that was scored on'); assert.ok(until(s, () => !s.inb && s.ball.by >= 0, 8)); assert.equal(s.birds[s.ball.by].team, 1 - team, 'the pass finds a friend');
});
test('Flamingsketball: holding on too long hands the ball over at the sideline; a level score goes to overtime with a new tip-off', () => {
  const s = ball(4, 4); while (s.tip) { s.step([{}, {}, {}, {}]); clean(s); } const b = s.birds[0]; Object.assign(s.ball, { by: 0, last: 0, mode: 'held' }); s.side = 0; s.shot = 0.05; assert.ok(until(s, () => s.inb, 1)); assert.equal(s.inb.team, 1 - b.team); assert.ok(Math.abs(s.inb.z) > 9 && s.inb.nx === 0);
  const t = ball(4, 4, 'O'); while (t.tip) { t.step([{}, {}, {}, {}]); clean(t); } Object.assign(t.ball, { by: -1, mode: 'loose', x: 9, z: 7, y: 0.44, vx: 0, vz: 0 }); t.goals = [9, 9]; t.time = t.limit - 0.05; assert.ok(until(t, () => t.extra, 2)); assert.ok(t.tip && t.phase === 'play'); t.goals = [11, 9]; t.madeAt = t.time; until(t, () => false, 3); assert.equal(t.phase, 'done');
});
test('Flamingsketball: letting go at the top of the jump beats rushing it, and close to the hoop a jump is a dunk', () => {
  const shoot = (hold, x = 6) => { let made = 0; for (let i = 0; i < 40; i++) { const s = ball(1, 1, `S${hold}${i}`), b = s.birds[0]; Object.assign(b, { x, z: 0, vx: 0, vz: 0 }); Object.assign(s.ball, { by: 0, last: 0, mode: 'held' }); s.goals = [0, 0]; for (let t = 0; t < 150 && !s.goals[0]; t++) { s.step([{ jump: t > 2 && t < 2 + hold }]); clean(s); } made += s.goals[0] > 0; } return made / 40; };
  const good = shoot(23), rushed = shoot(6); assert.ok(good > 0.9, `well timed ${good}`); assert.ok(rushed < good - 0.3, `rushed ${rushed}`);
  const s = ball(1, 1), b = s.birds[0]; Object.assign(b, { x: 12.2, z: 0 }); Object.assign(s.ball, { by: 0, last: 0, mode: 'held' }); let slam = false; for (let i = 0; i < 90; i++) { s.step([{ jump: i > 2 }]); clean(s); slam ||= !!b.slam; } assert.ok(slam); assert.equal(s.goals[0], 2);
});
