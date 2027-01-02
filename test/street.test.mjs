// Street games of a basketball career: one night before a game, the winner stays on, crews get better, names grow, and every match ends at eleven.
import assert from 'node:assert/strict';
import test from 'node:test';
import * as K from '../src/party/career.js';
import * as L from '../src/party/season.js';
import * as St from '../src/party/careerStreet.js';
import { CLUBS, CLUB_IDS } from '../src/party/hoopsTeams.js';
import { periodName } from '../src/party/hoopsGame.js';
import { PartySim } from '../src/party/PartySim.js';

const pro = (seed = 'LOT', pos = 1) => { const S = K.newCareer({ seed, games: 16, mins: 2, injuries: true, name: 'Tony', pos, b: K.buildsFor(pos)[1], second: 'guard' }); K.scouted(S, null); K.draftNight(S); return S; };
test('one night before a game: it takes the evening, goes on while you win, and the fifth crew brings your rival', () => {
  const S = pro(), C = S.career; assert.ok(St.open(S)); assert.equal(St.tonight(S), null); St.begin(S); assert.equal(St.tonight(S), 0); assert.ok(!K.canNight(S), 'the evening is spent'); assert.ok(St.open(S), 'but the night goes on'); const met = [], at = []; let had = C.feathers;
  for (let n = 0; n < St.CREWS; n++) { const F = St.crew(S); met.push(F.club); at.push(F.level); assert.equal(!!F.lead, n === St.CREWS - 1); const R = St.done(S, true); assert.ok(C.feathers > had); had = C.feathers; assert.equal(R.on, n < St.CREWS - 1); } assert.equal(new Set(met).size, St.CREWS, 'nobody twice'); assert.ok(at.every((v, i) => !i || v > at[i - 1]), 'every crew is better');
  assert.equal(St.tonight(S), null); assert.ok(!St.open(S), 'over for today'); assert.equal(C.street.best, 5); assert.ok(C.miles.lot); L.skip(S, 'one'); if (S.phase === 'regular') assert.ok(St.open(S), 'and open again after the next game');
});
test('losing ends the night but never takes a rank away, going home keeps everything, and a new day ends a night too', () => {
  const S = pro('L'), C = S.career; St.begin(S); St.done(S, true); const R = St.done(S, false); assert.ok(!R.on); assert.equal(St.tonight(S), null); assert.equal(C.street.rep, 4); C.street.rep = 61; L.skip(S, 'one'); St.begin(S); St.done(S, false); assert.equal(C.street.rep, 60); assert.equal(St.rankOf(C), 1);
  L.skip(S, 'one'); St.begin(S); St.done(S, true); const f = C.feathers; assert.match(St.goHome(S), /1 game /); assert.equal(C.feathers, f); assert.ok(!St.open(S)); L.skip(S, 'one'); St.begin(S); L.skip(S, 'one'); assert.equal(St.tonight(S), null); assert.deepEqual(St.done(S, true), { lines: [], on: false }, 'no pay for a night that is gone');
});
test('a name on the street: every rank pays once, two of them bring a crown, and friends, pay and crews grow with it', () => {
  const S = pro('R'), C = S.career, crowns = C.crowns, pay = St.payOf(C, 0), easy = St.crew(S, 0).level; let days = 0; while (St.rankOf(C) < St.RANKS.length - 1 && days++ < 60) { C.did = ''; C.street && (C.street.night = null); St.begin(S); while (St.done(S, true).on); } assert.ok(days > 10 && days < 30, `${days} perfect nights`); assert.equal(C.crowns, crowns + 2); assert.ok(St.payOf(C, 0) > pay); assert.ok(St.crew(S, 0).level > easy); assert.ok(C.miles.king); assert.match(St.rankWord(C), /nothing above/);
});
test('an old career without any of this opens, and the file stays plain', () => { const S = pro('O'); delete S.career.street; assert.equal(St.rankOf(S.career), 0); assert.equal(St.tonight(S), null); assert.ok(St.open(S)); St.begin(S); St.done(S, true); assert.deepEqual(JSON.parse(JSON.stringify(S.career.street)), S.career.street); });
test('the crews are in no league, and two sides of three stand on the court for every place on the floor', () => {
  for (const id of ['night', 'bins', 'chains', 'kiosk', 'cones', 'limos']) { assert.ok(CLUBS[id]); assert.ok(!CLUB_IDS.includes(id)); } for (let pos = 0; pos < 5; pos++) for (const n of [0, 4]) { const S = pro(`P${pos}`, pos); St.begin(S); S.career.street.night.n = n; const M = St.sides(S); assert.deepEqual(M.lines.map((T) => T.length), [3, 3]); assert.equal(M.lines[0][0].id, 'h0'); assert.equal(new Set(M.lines.flat().map((p) => `${p.id}`)).size, 6); if (n === 4) assert.equal(M.lines[1][0].id, S.career.rival); assert.deepEqual(St.sides(S).lines[0].map((p) => p.name), M.lines[0].map((p) => p.name), 'the same friends'); }
});
test('on the court it ends with eleven, or with the clock when nobody gets there', () => {
  for (const pos of [1, 4]) { const S = pro(`G${pos}`, pos); St.begin(S); const M = St.sides(S), f = L.lineUps(S, M.clubs, M.lines, [{ name: 'Tony', key: 'P1', human: 0, mods: {} }], 0.6, [{ side: 0, lock: true }], M.deal); for (const b of f.birds) { b.human = -1; b.skill ??= 0.6; } const s = new PartySim('hoops', f.birds, { seed: `g${pos}`, extra: { deal: f.deal } }); assert.equal(periodName(s), 'First to 11'); let most = 0; for (let k = 0; k < 60 * 700 && s.phase !== 'done'; k++) { s.step([]); most = Math.max(most, ...s.goals); } assert.equal(s.phase, 'done'); assert.ok(s.goals[0] !== s.goals[1]); assert.ok(most <= 13); assert.ok(most >= St.TO || s.clock <= 0, `${s.goals}`); assert.ok(s.birds.every((b) => b.energy > 0.2), 'nobody can come off, so nobody runs dry'); }
});
