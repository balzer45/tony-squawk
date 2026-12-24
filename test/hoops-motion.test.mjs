// Moving without the ball, zones and match-ups, the arrow at the bird to guard, and the passing menu.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { FLOOR } from '../src/party/hoops.js';
import { matchUp } from '../src/party/hoopsPlays.js';
import { dutyOf } from '../src/party/hoopsMotion.js';
import { DEFENCE, MAN, ZONES, pickDefence, setsFor } from '../src/party/hoopsZone.js';
import { edge } from '../src/party/hoopsCoach.js';
import { pick } from '../src/party/hoopsPass.js';
import * as K from '../src/party/career.js';
import { cleanCourt, matching } from '../src/party/hoopsCards.js';
import { cleanCrew } from '../src/net/crew.js';
import { makeRng } from '../src/core/rng.js';

const field = (n, humans = []) => Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: humans.indexOf(i), mods: {}, look: {}, skill: 0.6 }));
const start = (n, humans = [], deal = {}, seed = 'M') => { const s = new PartySim('hoops', field(n, humans), { seed, extra: { deal: { size: n / 2, secs: 120, periods: 4, calls: 'full', ...deal } } }); while (s.phase === 'countdown' || s.tip) s.step([]); return s; };
const lay = (s, spots) => { s.tip = s.inb = s.free = null; s.birds.forEach((b, i) => Object.assign(b, { x: -18 + i * 0.1, z: (i - 3) * 2.6, y: 0, vx: 0, vz: 0, vy: 0, speed: 0, stun: 0, snag: 0, knock: 0, burst: 0, deke: 0, grounded: true, aim: null, slam: null, grab: 0, screen: null, picked: false, post: false }, spots[i])); };
const hold = (s, b) => { Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, missed: false, lob: false, x: b.x, z: b.z }); s.side = b.team; s.shot = s.long; s.front = true; b.safe = 9; b.trip = false; };
const quiet = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };

test('a side that is set keeps moving together: screens off the ball, cuts, and somebody comes free', () => {
  let screens = 0, cuts = 0, time = 0; const kinds = new Set(); for (const seed of ['A', 'B', 'C']) { const s = start(10, [], {}, seed), was = {}, cut = {}; while (s.phase === 'play' && s.time < 400) { s.step([]); quiet(s); const F = s.side >= 0 ? s.coach[s.side].flow : null; if (!F) continue; time += 1 / 60; assert.ok(Object.values(F.jobs).length <= 5); for (const id in F.jobs) kinds.add(F.jobs[id].k); const hx = s.side ? -FLOOR.HX : FLOOR.HX; for (const b of s.birds) { if (b.team === s.side) { if (b.screen && !was[b.id]) screens++; was[b.id] = !!b.screen; const c = b.vx * Math.sign(hx) > 4 && Math.hypot(b.x - hx, b.z) < 9; if (c && !cut[b.id]) cuts++; cut[b.id] = c; } } } }
  assert.ok(time > 60, `${time} s of it`); for (const k of ['screen', 'use', 'cut', 'back']) assert.ok(kinds.has(k), k); assert.ok(screens > 6, `${screens} screens`); assert.ok(cuts > 20, `${cuts} cuts`);
});
test('zones: everybody gets a part of the floor, somebody always takes the ball, and going back to man gives one each', () => {
  for (const def of ZONES) { const s = start(10); lay(s, { 0: { x: 14, z: 0 }, 2: { x: 20, z: 10 }, 4: { x: 20, z: -10 }, 6: { x: 27, z: 13 }, 8: { x: 25, z: -5 }, 1: { x: 17, z: 1 }, 3: { x: 20, z: 6 }, 5: { x: 20, z: -6 }, 7: { x: 25, z: 5 }, 9: { x: 26, z: 0 } }); const D = s.coach[1]; let near = 0, all = 0; for (let i = 0; i < 240; i++) { D.def = def; hold(s, s.birds[0]); Object.assign(s.birds[0], { x: 15, z: 0, vx: 0, vz: 0 }); s.step([]); quiet(s); if (i > 120) { all++; if (Math.min(...[1, 3, 5, 7, 9].map((k) => Math.hypot(s.birds[k].x - 15, s.birds[k].z))) < 4.5) near++; } }
    assert.ok(D.zone, DEFENCE[def]); assert.ok(near / all > 0.8, `${DEFENCE[def]}: ball covered ${near / all}`); for (const k of [1, 3, 5, 7, 9]) assert.equal(s.birds[s.match[k]].team, 0); D.def = 0; hold(s, s.birds[0]); s.step([]); assert.equal(D.zone, null); assert.deepEqual([1, 3, 5, 7, 9].map((k) => s.match[k]).sort(), [0, 2, 4, 6, 8]); }
  assert.deepEqual([...MAN, ...ZONES].sort((a, b) => a - b), DEFENCE.map((_, i) => i)); assert.deepEqual(setsFor(1), MAN); assert.deepEqual(setsFor(3), [...MAN, 1, 7]);
});
test('rival coaches play man to man most of the time', () => { const s = start(10); let man = 0; const seen = new Set(); for (let i = 0; i < 2000; i++) { const k = pickDefence(s, 1); seen.add(k); if (MAN.includes(k)) man++; } assert.ok(man / 2000 > 0.8 && man / 2000 < 0.95, `${man / 2000}`); assert.ok(ZONES.every((k) => seen.has(k))); });
test('the arrow: at your own bird\'s match on defence, along with every switch, and gone when your side has the ball', () => {
  const s = start(6, [1]); lay(s, { 0: { x: 16, z: 0 }, 2: { x: 18, z: 8 }, 4: { x: 18, z: -8 }, 1: { x: 20, z: 7 }, 3: { x: 19, z: 0 }, 5: { x: 20, z: -7 } }); matchUp(s, 1); hold(s, s.birds[0]); assert.equal(dutyOf(s, s.birds[1]).id, 2); [s.match[1], s.match[3]] = [s.match[3], s.match[1]]; assert.equal(dutyOf(s, s.birds[1]).id, 0); hold(s, s.birds[1]); assert.equal(dutyOf(s, s.birds[1]), null);
});
test('the passing menu: one press on, another off, a pass closes it, it never lobs, and goes when the ball does', () => {
  const s = start(10, [0]); lay(s, { 0: { x: 14, z: 0 }, 2: { x: 20, z: 9 }, 4: { x: 20, z: -9 }, 6: { x: 26, z: 12 }, 8: { x: 26, z: -12 }, 1: { x: 17, z: -5 } }); hold(s, s.birds[0]); const tick = (n, p) => { for (let i = 0; i < n; i++) { s.step([p]); quiet(s); } }, me = () => s.birds.find((b) => b.human === 0);
  tick(3, { r1: true }); assert.ok(me().icons); tick(20, {}); assert.ok(me().icons, 'still up without holding'); tick(3, { r1: true }); assert.ok(!me().icons, 'the second press takes it away'); tick(3, {}); tick(3, { r1: true }); tick(2, {}); hold(s, me()); tick(2, { tri: true }); assert.equal(s.ball.mode, 'pass'); assert.equal(s.ball.to, 8, 'the triangle bird'); assert.notEqual(s.ball.kind, 'lob'); assert.ok(!s.ball.lob); tick(4, {}); assert.ok(!me().icons, 'gone with the pass'); hold(s, me()); tick(3, {}); assert.ok(!me().icons, 'and still gone after the catch'); tick(3, { sq: true }); assert.equal(s.ball.mode, 'held'); assert.ok(me().aim, 'Square shoots again at once'); me().aim = null; tick(3, {}); hold(s, me()); tick(3, { r1: true }); assert.ok(me().icons, 'one press brings it back'); hold(s, s.birds[1]); tick(2, {}); assert.ok(!me().icons);
});
test('good passers pick the pass that gets there more often than bad ones, and lobs are never among them', () => {
  const S = { speed: 1, reach: 1 }, bird = (x, z, o = {}) => ({ x, z, y: 0, vx: 0, vz: 0, stun: 0, S, human: -1, mind: {}, ...o }), rng = makeRng('pass'), sum = { lo: 0, hi: 0 }, kinds = new Set(); for (let i = 0; i < 400; i++) { const b = bird(0, 0), m = bird(rng.range(5, 20), rng.range(-8, 8), { vx: rng.range(-5, 5), vz: rng.range(-5, 5) }), foes = [0, 1, 2].map(() => bird(rng.range(1, 18), rng.range(-6, 6))); for (const [k, iq] of [['lo', 0.1], ['hi', 1]]) { const w = pick(b, m, foes, iq, rng); kinds.add(w.kind); sum[k] += w.risk; } } assert.ok(sum.hi < sum.lo * 0.75, JSON.stringify(sum)); assert.ok(!kinds.has('lob')); for (const k of ['chest', 'bounce', 'skip']) assert.ok(kinds.has(k), k);
});
test('a shot with somebody all over it hardly ever falls, whoever takes it, unless Deadeye is at its very best', () => {
  const rate = (gap, o = {}, n = 160) => { let made = 0; for (let i = 0; i < n; i++) { const s = start(2, [0], {}, `S${i}`), b = s.birds[0], f = s.birds[1]; lay(s, { 0: { x: 14, z: 0 }, 1: { x: 14 + gap, z: 0 } }); hold(s, b); Object.assign(b, o); b.psi = Math.PI / 2; let up = true; for (let k = 0; k < 200 && s.ball.mode !== 'net' && s.ball.mode !== 'loose'; k++) { Object.assign(b, { x: 14, z: 0, vx: 0, vz: 0 }); Object.assign(f, { x: b.x + gap, z: 0, vx: 0, vz: 0, y: 0, hands: 1, stun: 0 }); f.mind.t = 9; f.mind.inp = { wx: 0, wz: 0, hands: 1 }; if (b.aim && b.aim.t >= b.aim.best) up = false; const flew = s.ball.mode === 'shot'; s.step([{ sq: up }]); quiet(s); if (s.free || s.inb || (flew && s.ball.mode === 'held')) break; } if (s.ball.mode === 'net') made++; } return made / n; };
  const tight = rate(1.1), open = rate(9), star = rate(1.1, { fire: 9 }), best = rate(1.1, { badges: ['deadeye'], tiers: { deadeye: 3 } }), gold = rate(1.1, { badges: ['deadeye'], tiers: { deadeye: 2 } }), say = JSON.stringify({ tight, open, star, best, gold }); assert.ok(open > 0.85, say); assert.ok(tight < 0.07, say); assert.ok(star < 0.07, say); assert.ok(gold < 0.08, say); assert.ok(best > 0.15 && best < 0.6, say);
});
test('somebody on fire draws a second defender', () => {
  const s = start(10); lay(s, { 0: { x: 16, z: 0 }, 2: { x: 20, z: 10 }, 4: { x: 20, z: -10 }, 6: { x: 27, z: 13 }, 8: { x: 26, z: -12 }, 1: { x: 19, z: 0 }, 3: { x: 21, z: 8 }, 5: { x: 21, z: -8 }, 7: { x: 26, z: 9 }, 9: { x: 26, z: -7 } }); matchUp(s, 1); const run = (fire) => { let two = 0; for (let i = 0; i < 150; i++) { hold(s, s.birds[0]); Object.assign(s.birds[0], { x: 16, z: 0, vx: 0, vz: 0, fire }); s.coach[1].def = 0; s.step([]); quiet(s); if (i > 90 && [1, 3, 5, 7, 9].filter((k) => Math.hypot(s.birds[k].x - 16, s.birds[k].z) < 3.6).length > 1) two++; } return two / 59; }; assert.ok(run(0) < 0.3); assert.ok(run(9) > 0.8);
});
test('quick play: a career\'s skills and badges come along, anybody else is pretty good at everything, and rivals and the bench have cards too', () => {
  const S = K.newCareer({ seed: 'Q', games: 16, mins: 2, injuries: true, name: 'B0', pos: 0, b: 'allround', second: 'shoot' }); S.birds.h0.r = S.birds.h0.r.map((v, i) => (i === 5 ? 99 : v)); S.career.xp.deadeye = S.career.xp.dimer = 1e6; const court = K.courtOf(S);
  const mk = (e0) => new PartySim('hoops', field(6, [0]).map((e, i) => ({ ...e, mods: {}, ...(i ? {} : e0) })), { seed: 'Q', extra: { deal: { size: 3, bench: [[{ name: 'Sub', look: {}, mods: {}, skill: 0.5 }], []] } } }), up = { mul: 1.6, add: 0 }, plain = mk({}), rich = mk({ mods: { slideRetain: up, grip: up, vMax: up } }), pro = mk({ court }), odd = mk({ court: { r: [1, 'x'] } });
  for (const s of [plain, pro]) for (const b of [...s.birds, ...s.squad[0]]) assert.ok(b.gift && b.badges.length && b.badges.every((id) => b.tiers[id] >= 0 && b.tiers[id] <= 3), b.name);
  assert.equal(plain.birds[0].ovr, 78); assert.ok(Object.values(plain.birds[0].tiers).every((v) => v === 1)); assert.deepEqual(rich.birds[0].S, plain.birds[0].S, 'racing upgrades change nothing'); assert.deepEqual(odd.birds[0].S, plain.birds[0].S);
  assert.equal(pro.birds[0].tiers.deadeye, 3); assert.equal(pro.birds[0].ovr, court.ovr); assert.ok(pro.birds[0].gift.pass > plain.birds[0].gift.pass && pro.birds[0].gift.deep < plain.birds[0].gift.deep); assert.ok(edge(pro, pro.birds[0], 'pass') > edge(plain, plain.birds[0], 'pass'));
});
test('cards: the newest career under a name counts, and what other computers send is checked', async () => {
  const mk = (name, seed, v) => { const S = K.newCareer({ seed, games: 16, mins: 2, injuries: true, name, pos: 2, b: 'allround', second: 'body' }); S.birds.h0.r.fill(v); return S; }, box = { a: mk('Jeans', 'N', 90), b: mk('Jeans', 'O', 60), c: { broken: 1 } }, files = { list: async () => ['c', 'a', 'b'].map((id) => ({ id })), load: async (id) => box[id] };
  const ps = [{ name: 'Jeans' }, { name: 'Pickles', court: { r: [] } }]; await K.handOut(ps, files); assert.equal(ps[0].court.r[0], 90); assert.equal(ps[1].court, null);
  assert.deepEqual(cleanCourt(JSON.parse(JSON.stringify(ps[0].court))), ps[0].court); const bad = cleanCourt({ r: Array(12).fill(500), ovr: 1e9, type: '<b>', bt: { deadeye: 77, nope: 3, wall: 'x' } }); assert.ok(bad.r.every((v) => v === 99) && bad.ovr === 99 && bad.bt.deadeye === 4 && !('nope' in bad.bt) && !('wall' in bad.bt)); assert.equal(cleanCourt({ r: [1] }), null); assert.ok(matching([{ ovr: 95 }]) > matching([null]) && matching([null]) > matching([{ ovr: 64 }]));
  const slim = cleanCrew([{ name: 'Jeans', court: ps[0].court }], [])[0]; assert.deepEqual(slim.court, ps[0].court);
});
