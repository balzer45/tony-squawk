import test from 'node:test';
import assert from 'node:assert/strict';
import { FLOOR } from '../src/party/hoops.js';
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

const { HX, CX, CZ } = FLOOR, ball = (n, human = 0, seed = 'H', deal) => { const s = new PartySim('hoops', field(n, human), { seed, extra: deal && { deal } }); while (s.phase === 'countdown') s.step([]); return s; };
const until = (s, f, max = 60) => { for (let i = 0; i < max * 60 && s.phase === 'play'; i++) { s.step([{}, {}]); clean(s); if (f()) return true; } return false; };
const holds = (s, b) => { s.tip = s.inb = s.free = null; Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, missed: false }); s.side = b.team; s.shot = s.long; b.safe = 0; b.grab = 0; };
test('Flamingsketball: every match starts with a tip-off, and the bird that jumps at the right moment wins it', () => {
  const wins = [0, 0]; for (let i = 0; i < 20; i++) { const s = ball(6, 0, `T${i}`); assert.ok(s.tip); s.step([]); const [a, b] = s.tip.ids.map((k) => s.birds[k]); assert.ok(a.team !== b.team && Math.abs(a.x) < 1.5 && Math.abs(b.x) < 1.5 && s.ball.vy > 0); assert.ok(until(s, () => s.ball.by >= 0, 6)); assert.ok(!s.tip); wins[s.birds[s.ball.by].team]++; assert.ok(s.clock > s.deal.secs - 1.8, 'the clock waited for the tip'); }
  assert.ok(wins[0] && wins[1], `both sides win some: ${wins}`);
  const s = ball(2, 2); for (let i = 0; s.tip && i < 300; i++) { s.step([{ jump: s.tip.t > 0.75 }, {}]); clean(s); } assert.equal(s.ball.last, 0, 'the one that jumped');
});
test('Flamingsketball: points add up in every column, throw-ins come from outside the lines, and nobody leaves the court', () => {
  for (const [i, size] of [3, 3, 5].entries()) {
    const s = ball(size * 2, 0, `I${i}`, { size }); let n = 0, out = 0; while (s.phase === 'play') { const was = [...s.goals]; s.step([]); if (s.call?.text.startsWith('Out of bounds')) out++; clean(s); const got = s.goals.map((g, t) => g - was[t]); assert.ok(got.every((g) => [0, 1, 2, 3].includes(g))); const I = s.inb; if (I && s.ball.mode === 'dead' && !I.seen) { I.seen = true; n++; } if (I?.set) { const b = s.birds[I.by]; assert.equal(b.team, I.team); assert.ok(Math.abs(b.x) > CX || Math.abs(b.z) > CZ, 'stands outside the lines'); for (const f of s.birds) if (f.team !== I.team) assert.ok(Math.hypot(f.x - I.x, f.z - I.z) > 3.2, 'nobody crowds the throw'); } for (const b of s.birds) if (I?.by !== b.id && !b.outside) assert.ok(Math.abs(b.x) < CX + 0.2 && Math.abs(b.z) < CZ + 0.3, `${b.x} ${b.z}`); }
    assert.ok(n >= 3, `${n} throw-ins`); assert.ok(s.time < 390, `${s.time}`); assert.notEqual(s.goals[0], s.goals[1], 'somebody wins');
    for (const t of [0, 1]) { const L = s.birds.filter((b) => b.team === t), sum = (k) => L.reduce((a, b) => a + b[k], 0); assert.equal(sum('pts'), s.goals[t]); assert.equal(sum('fgm') * 2 + sum('tpm') + sum('ftm'), s.goals[t]); assert.equal(s.lines[t].reduce((a, b) => a + (b ?? 0), 0), s.goals[t]); for (const b of L) assert.ok(b.fgm <= b.fga && b.tpm <= b.tpa && b.ftm <= b.fta && b.tpa <= b.fga, JSON.stringify(b.fga)); }
    const T = s.game.sheet(s); assert.equal(T.length, 2); assert.ok(T.every((q) => q.rows.length === size + 1 && q.rows.every((r) => r.cells.length === q.heads.length)));
  }
});
test('Flamingsketball: after a basket the other side throws the ball in from behind that hoop', () => {
  const s = ball(6, 0, 'B'); let team = -1; assert.ok(until(s, () => { if (s.ball.mode === 'net' && !s.free) team = s.ball.hoop; else if (s.ball.mode !== 'dead' && !s.inb) team = -1; return team >= 0 && s.inb?.set; }, 200)); assert.equal(s.inb.team, 1 - team); assert.ok(Math.sign(s.inb.x) === (team ? -1 : 1), 'behind the hoop that was scored on'); assert.ok(until(s, () => !s.inb && s.ball.by >= 0, 8));
});
test('Flamingsketball: four quarters, the shot clock, a ball over the line, and a level score goes to overtime with a new tip-off', () => {
  const idle = [{}, {}, {}, {}], s = ball(4, 4); while (s.tip) { s.step(idle); clean(s); } const b = s.birds[0]; holds(s, b); s.shot = 0.05; assert.ok(until(s, () => s.inb, 1)); assert.equal(s.inb.team, 1 - b.team); assert.ok(Math.abs(s.inb.z) > CZ && s.inb.nx === 0);
  s.inb = null; Object.assign(s.ball, { by: -1, last: 0, mode: 'loose', x: 3, z: CZ - 0.4, y: 1, vx: 0, vz: 9, vy: 0, missed: false }); for (const q of s.birds) { q.x = -8; q.z = q.id * 2 - 3; } assert.ok(until(s, () => s.inb, 1)); assert.equal(s.inb.team, 1, 'touched last by the other side'); assert.ok(s.inb.z > CZ);
  const q = ball(4, 4, 'Q', { periods: 4, secs: 10 }), seen = new Set(); q.goals = [3, 0]; for (let i = 0; i < 60 * 200 && q.phase === 'play'; i++) { q.step(idle); clean(q); seen.add(q.period); } assert.deepEqual([...seen], [1, 2, 3, 4]); assert.equal(q.phase, 'done');
  const t = ball(4, 4, 'O'); while (t.tip) { t.step(idle); clean(t); } Object.assign(t.ball, { by: -1, mode: 'loose', x: 9, z: 7, y: 0.44, vx: 0, vz: 0 }); t.goals = [9, 9]; t.period = t.deal.periods; t.clock = 0.05; t.asleep = false; assert.ok(until(t, () => t.extra, 12)); assert.ok(t.tip && t.phase === 'play'); holds(t, t.birds[0]); Object.assign(t.birds[0], { x: HX - 1.5, z: 0 }); for (let i = 0; i < 400 && t.phase === 'play'; i++) { t.step([{ sq: i > 2 }, {}, {}, {}]); clean(t); } assert.equal(t.phase, 'done', 'the next basket wins'); assert.equal(t.goals[0], 11);
});
test('Flamingsketball: Square shoots, Cross passes and never jumps with the ball; timing beats rushing, a tap is only a fake', () => {
  const shoot = (hold, x = HX - 8) => { let made = 0; for (let i = 0; i < 40; i++) { const s = ball(1, 1, `S${hold}${i}`), b = s.birds[0]; holds(s, b); Object.assign(b, { x, z: 0, vx: 0, vz: 0 }); s.goals = [0, 0]; for (let t = 0; t < 150 && !s.goals[0]; t++) { s.step([{ sq: t > 2 && t < 2 + hold }]); clean(s); } made += s.goals[0] > 0; } return made / 40; };
  const good = shoot(29), rushed = shoot(12); assert.ok(good > 0.9, `well timed ${good}`); assert.ok(rushed < good - 0.3, `rushed ${rushed}`); assert.equal(shoot(4), 0, 'a fake keeps the ball');
  const s = ball(1, 1), b = s.birds[0]; holds(s, b); Object.assign(b, { x: HX - 1.8, z: 0 }); let slam = false; for (let i = 0; i < 90; i++) { s.step([{ sq: i > 2 }]); clean(s); slam ||= !!b.slam; } assert.ok(slam); assert.equal(s.goals[0], 2);
  const p = ball(4, 4, 'P'); while (p.tip) { p.step([{}, {}, {}, {}]); clean(p); } const [a, , m] = p.birds; holds(p, a); Object.assign(a, { x: 0, z: 0, vx: 0, vz: 0 }); Object.assign(m, { x: 4, z: 4 }); let up = 0; for (let i = 0; i < 40; i++) { p.step([{ jump: i > 2 && i < 12 }, {}, {}, {}]); clean(p); up = Math.max(up, a.y); } assert.equal(p.ball.last, m.id, 'Cross finds the friend'); assert.equal(up, 0, 'and the feet stay down');
  const key = ball(1, 1), k = key.birds[0]; holds(key, k); k.x = HX - 8; k.z = 0; for (let i = 0; i < 20; i++) { key.step([{ keys: true, jump: true }]); clean(key); } assert.ok(k.aim, 'a keyboard shoots with its jump key');
});
test('Flamingsketball: fouls. Hitting a shooter means free throws, one point each, with the clock standing still', () => {
  const s = ball(4, 4, 'F'), idle = [{}, {}, {}, {}]; while (s.tip) { s.step(idle); clean(s); } const a = s.birds[0], f = s.birds[1]; holds(s, a); Object.assign(a, { x: HX - 5, z: 0 }); for (let i = 0; i < 12; i++) { s.step([{ sq: true }, {}, {}, {}]); clean(s); } assert.ok(a.aim); s.game.touch; const clock = s.clock, tries = a.fga; a.stun = 0.3; s.game.touch(s, f, a, true, false); assert.equal(s.free?.by, 0); assert.equal(s.free.of, 2); assert.equal(f.fouls, 1);
  let n = 0; for (let i = 0; i < 60 * 14 && s.free; i++) { const down = a.aim ? a.aim.t < 0.6 : s.free.st === 'set' && s.free.t > 0.4; s.step([{ sq: down }, {}, {}, {}]); clean(s); n++; } assert.ok(!s.free, 'both taken'); assert.equal(s.clock, clock); assert.equal(a.fta, 2); assert.equal(a.fga, tries, 'no shot counted'); for (let i = 0; i < 90; i++) { s.step(idle); clean(s); } assert.equal(a.ftm, 2, 'well timed ones go in'); assert.equal(s.goals[0], 2); assert.ok(n < 600);
});
test('Flamingsketball: clubs, sides and lengths follow the choices, and bad choices fall back', async () => {
  const { SETUPS, setupOf, setupRows } = await import('../src/party/setups.js'), { armsFor } = await import('../src/party/cup.js'), { clash, CLUB_IDS } = await import('../src/party/hoopsTeams.js');
  const P = { hoops: { size: 4, mins: 9, home: 'x' } }; assert.deepEqual(setupOf(P, 'hoops'), SETUPS.hoops.start); const V = { hoops: { size: 3, mins: 1, sides: 'mixed', home: 'stilts', away: 'skaters', control: 'team', calls: 'street' } }; assert.equal(setupOf(V, 'hoops').mins, 2, 'stored before the court grew'); assert.equal(V.hoops.size, 3); V.hoops.mins = 1; assert.equal(setupOf(V, 'hoops').mins, 1, 'a choice made since then stays'); for (let i = 0; i < 30; i++) for (const k of ['size', 'mins', 'home', 'away']) { const L = SETUPS.hoops.list(P.hoops, k, 2).filter((q) => !q[3]?.off); SETUPS.hoops.put(P.hoops, k, L[(i * 7 + 3) % L.length][0]); assert.ok(SETUPS.hoops.ok(P.hoops), JSON.stringify(P.hoops)); assert.ok(!clash(P.hoops.home, P.hoops.away)); } assert.ok(setupRows(P, 'hoops', 2).includes('Home club')); assert.ok(CLUB_IDS.length === 32);
  const s = new PartySim('hoops', field(10, 3), { seed: 'D', extra: armsFor('hoops', 'D', { size: 5, mins: 2, sides: 'together', home: 'croakers', away: 'cinders' }) }); assert.equal(s.clock, 120); assert.equal(s.deal.periods, 4); assert.deepEqual(s.birds.slice(0, 3).map((b) => b.team), [0, 0, 0]); assert.equal(s.birds.filter((b) => b.team === 0).length, 5); assert.equal(s.clubs[0].nick, 'Croakers'); for (const b of s.birds) assert.ok(b.ovr >= 60 && b.ovr <= 99 && b.type);
});
