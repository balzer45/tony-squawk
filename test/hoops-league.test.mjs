// Today's league, what every bird likes to do, the difficulty with its sliders, and when a computer bird sprints.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/party/season.js';
import * as E from '../src/party/rosterEdit.js';
import { PartySim } from '../src/party/PartySim.js';
import { LEAGUE, shirt } from '../src/party/hoopsLeague.js';
import { CLUBS, CLUB_IDS } from '../src/party/hoopsTeams.js';
import { TEND_GROUPS, TEND_IDS, cleanTend, often, tendsOf } from '../src/party/hoopsTend.js';
import { DIAL_IDS, GRADE_IDS, brains, cleanDials, dial, gradeOf, likes } from '../src/party/hoopsSliders.js';
import { SETUPS } from '../src/party/setups.js';

const field = (n, humans = 0) => Array.from({ length: n }, (_, i) => ({ key: `k${i}`, name: `Bird ${i}`, human: i < humans ? i : -1, kits: {}, mods: {}, look: {} }));
const match = (o = {}) => L.quickMatch({ seed: 'T', clubs: ['stompers', 'vultures'], humans: [], picks: [], level: 0.6, size: 5, secs: 60, calls: 'full', control: 'team', dials: null, ...o });

test('thirty-two clubs of fourteen, everybody once, with the rating they are listed with', () => {
  const S = L.newLeague({ seed: 'Q', club: 'stilts' }), names = Object.values(LEAGUE).flat().map((p) => p.name); assert.equal(names.length, 448); assert.equal(new Set(names).size, 448); assert.deepEqual(Object.keys(LEAGUE).sort(), [...CLUB_IDS].sort());
  for (const c of CLUB_IDS) { const T = S.clubs[c]; assert.equal(T.roster.length, 14); assert.ok(L.payroll(S, c) <= L.CAP + 0.01, `${c} ${L.payroll(S, c)}`); for (const id of T.roster) { const p = S.birds[id], q = LEAGUE[c].find((x) => x.name === p.name); assert.ok(q, p.name); assert.ok(Math.abs(L.overall(p) - q.ovr) <= 1, `${p.name} ${L.overall(p)} for ${q.ovr}`); assert.ok(L.BUILDS[p.b][1].includes(p.pos), p.name); assert.ok(shirt(p.name).length > 1); } }
  const T = L.newLeague({ seed: 'other', club: 'stilts' }); const at = (X, n) => Object.values(X.birds).find((p) => p.name === n).r; assert.deepEqual(at(S, 'Kofi Marshescu'), at(T, 'Kofi Marshescu'), 'the same skills whatever the seed'); assert.ok(L.reviveLeague(JSON.stringify(S)));
});
test('tendencies follow the bird, can be set one by one, and travel onto the court', () => {
  assert.deepEqual(Object.values(TEND_GROUPS).flat().sort(), [...TEND_IDS].sort()); const S = L.newLeague({ seed: 'Q', club: 'stilts' }), of = (n) => Object.values(S.birds).find((p) => p.name === n), T = (n) => tendsOf(of(n)); assert.ok(T('Kofi Marshescu').three > 90 && T('Yusuf Driftski').three < 10 && T('Harlan Beachworth').post > 85); for (const p of Object.values(S.birds)) for (const k of TEND_IDS) { const v = tendsOf(p)[k]; assert.ok(Number.isInteger(v) && v >= 0 && v <= 100, `${p.name} ${k} ${v}`); }
  const g = of('Yusuf Driftski'); assert.equal(E.change(S, g.id, 'tend:three', 88), ''); assert.equal(tendsOf(g).three, 88); assert.ok(E.change(S, g.id, 'tend:nothing', 5)); assert.equal(L.reviveLeague(JSON.stringify(S)).birds[g.id].td.three, 88); assert.equal(cleanTend({ three: 'x', no: 4 }), null); assert.ok(often(0) < 0.1 && often(50) === 1 && often(100) > 2);
  const M = match(), s = new PartySim('hoops', M.birds, { seed: 'a', extra: { deal: M.deal } }); assert.ok(s.birds.every((b) => b.tend && TEND_IDS.every((k) => Number.isFinite(b.tend[k])))); const c = s.birds.find((b) => b.name === 'Marshescu'); assert.ok(likes(s, c, 'three') > 2); assert.ok(s.squad.flat().every((b) => b.tend));
});
test('a shooter in a simulated season shoots, and a big bird who never does, does not', () => {
  const S = L.newLeague({ seed: 'Z', club: 'stilts', games: 16 }); for (let i = 0; i < 16 && S.phase === 'regular'; i++) L.skip(S, 'one'); const of = (n) => Object.values(S.birds).find((p) => p.name === n).t, c = of('Kofi Marshescu'), g = of('Yusuf Driftski'); assert.ok(c[10 + 1] / c[9] > 0.42, `${c[11]}/${c[9]}`); assert.ok(g[11] / Math.max(1, g[9]) < 0.08, `${g[11]}/${g[9]}`);
});
test('sliders: every level is whole, a moved one makes it your own, and nonsense falls back', () => {
  let was = -1; for (const g of GRADE_IDS) { const D = gradeOf(g); assert.equal(cleanDials({ level: g }).level, g); assert.ok(brains(D) > was); was = brains(D); assert.equal(new Set(Object.values(D).flatMap(Object.keys)).size, DIAL_IDS.length); } const o = cleanDials({ level: 'own', base: 'star', dials: { cpu: { three: 500, x: 3 }, you: { mid: 'a' } } }); assert.equal(o.level, 'own'); assert.equal(o.dials.cpu.three, 100); assert.equal(o.dials.you.mid, gradeOf('star').you.mid); assert.equal(cleanDials({ level: '?' }).level, 'pro'); assert.deepEqual(cleanDials(JSON.parse(JSON.stringify(o))), o);
});
test('on the court a slider changes the side it is for, and the middle changes nothing', () => {
  const D = gradeOf('pro'); D.cpu.three = 100; D.you.steal = 0; const M = match({ humans: [{ ...field(1, 1)[0], court: null }], picks: [{ side: 0, lock: true }], dials: D }), s = new PartySim('hoops', M.birds, { seed: 'a', extra: { deal: { ...M.deal, dials: D } } }), us = s.birds.find((b) => b.team === 0), them = s.birds.find((b) => b.team === 1); assert.ok(s.birds.some((b) => b.human === 0)); s.step([]); assert.ok(dial(s, them, 'deep') > 1.4); assert.equal(dial(s, us, 'deep'), 1); assert.ok(dial(s, us, 'steal') < 0.4); assert.equal(dial(s, them, 'steal'), 1); assert.equal(dial(s, us, 'rim'), 1);
});
test('your own flamingo joins the club you pick, or you play as its stars', () => {
  const me = { ...field(1, 1)[0], name: 'Jeans', court: null }, one = match({ humans: [me], picks: [{ side: 1, lock: false }] }), stars = match({ humans: [me], picks: [{ side: 1, lock: false }], stars: true }); const s = new PartySim('hoops', one.birds, { seed: 'a', extra: { deal: one.deal } }), t = new PartySim('hoops', stars.birds, { seed: 'a', extra: { deal: stars.deal } }); assert.equal(s.birds.length, 10); assert.ok(s.birds.some((b) => b.name === 'Jeans' && b.team === 1)); assert.ok(!t.birds.some((b) => b.name === 'Jeans')); assert.ok(t.birds.some((b) => b.human === 0 && b.team === 1));
  for (const size of [3, 4, 5]) if (SETUPS.hoops.list(SETUPS.hoops.start, 'size').some(([v]) => v === size)) { const M = match({ size }), q = new PartySim('hoops', M.birds, { seed: 'b', extra: { deal: M.deal } }); assert.equal(q.birds.length, size * 2); for (let i = 0; i < 600; i++) q.step([]); }
});
test('computers sprint back on defence, and save their breath the rest of the time', () => {
  const D = gradeOf('super'), M = match({ dials: D, level: brains(D) }), s = new PartySim('hoops', M.birds.map((b) => ({ ...b, human: -1 })), { seed: 'run', extra: { deal: { ...M.deal, dials: D } } }); let back = 0, backN = 0, all = 0, n = 0; while (s.phase !== 'done' && s.time < 400) { s.step([]); for (const b of s.birds) { b.events.length = 0; if (s.pause > 0 || s.free || s.inb || s.tip) continue; n++; if (b.sprint) all++; if (s.side >= 0 && s.side !== b.team && !s.front && Math.abs(b.x - (b.team ? 29 : -29)) > 20) { backN++; if (b.sprint) back++; } } s.marks.length = 0; }
  assert.ok(backN > 50); assert.ok(back / backN > 0.6, `${back / backN}`); assert.ok(all / n < 0.55, `${all / n}`); assert.ok(back / backN > (all / n) * 1.5);
});
test('a basket with a foul on the shot counts, and brings one free throw', () => {
  const M = match(), s = new PartySim('hoops', M.birds, { seed: 'one', extra: { deal: M.deal } }); for (let i = 0; i < 6000 && !(s.side >= 0 && s.ball.mode === 'held' && !s.pause && !s.inb && !s.free && !s.tip); i++) s.step([]); const F = s.birds.find((b) => b.team === 0), q = s.birds.find((b) => b.team === 1); F.fouled = { by: q.id, pts: 2 }; s.ball.mode = 'net'; s.ball.t = 0; s.ball.last = F.id; s.step([]); assert.equal(F.fouled, null); assert.ok(s.free, 'a free throw is waiting'); for (let i = 0; i < 900; i++) s.step([]); assert.ok(!s.birds.some((b) => b.fouled));
});
test('everybody has the height and weight of the place they play', () => {
  const tall = [[72, 76], [75, 79], [78, 81], [80, 84], [82, 86]], heavy = [[165, 212], [184, 236], [203, 242], [216, 263], [224, 276]], mean = [0, 1, 2, 3, 4].map(() => [0, 0, 0]);
  for (const b of Object.values(LEAGUE).flat()) { const [a, z] = tall[b.pos], [l, h] = heavy[b.pos]; assert.ok(b.tall >= a && b.tall <= z && b.heavy >= l && b.heavy <= h, `${b.name} ${b.pos} ${b.tall} ${b.heavy}`); const m = mean[b.pos]; m[0]++; m[1] += b.tall; m[2] += b.heavy; }
  for (let p = 1; p < 5; p++) for (const k of [1, 2]) assert.ok(mean[p][k] / mean[p][0] > mean[p - 1][k] / mean[p - 1][0]);
});
