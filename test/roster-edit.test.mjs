// Editing a season by hand, and matches that count up to the length of a game that is worked out.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as E from '../src/party/rosterEdit.js';
import * as L from '../src/party/season.js';
import * as K from '../src/party/career.js';

const me = [{ name: 'Tony', mods: {}, human: 0, look: {} }], fresh = (o = {}) => { const S = L.newLeague({ seed: 'ED', club: 'stilts', games: 16, mins: 2, ...o }); L.seatHumans(S, me); return S; };
const sane = (S) => { const seen = new Set(); for (const id of [...L.ids(S).flatMap((c) => S.clubs[c].roster), ...S.free]) { assert.ok(S.birds[id], id); assert.ok(!seen.has(id), `${id} twice`); seen.add(id); } for (const c of L.ids(S)) { const n = E.paid(S, c); assert.ok(n >= L.ROSTER.min && n <= L.ROSTER.max, `${c} ${n}`); for (const id of S.clubs[c].line) assert.ok(S.clubs[c].roster.includes(id)); assert.ok(S.clubs[c].line.length >= 5); } const R = L.reviveLeague(JSON.stringify(S)); assert.ok(R); };
const bird = (o) => ({ fgm: 0, fga: 0, tpm: 0, tpa: 0, ftm: 0, fta: 0, reb: 0, ast: 0, stl: 0, blocks: 0, tov: 0, onFloor: 480, energy: 1, ...o });
/** A match of 2 minute quarters that ended 21 to 17, with one bird who did a lot. */
const match = (S, id, goals = [21, 17]) => ({ goals, played: 480, birds: [{ ...bird({ fgm: 5, fga: 9, tpm: 2, tpa: 4, ftm: 1, fta: 2, reb: 3, ast: 4, stl: 1, blocks: 1, tov: 1 }), card: { id } }], squad: [[], []] });

test('2 minute quarters count 5 times against 10 minute ones, and 6 times against 12: every number and the score', () => {
  for (const [sim, k] of [[10, 5], [12, 6]]) { const S = fresh({ sim }), id = S.clubs.stilts.line[1], r = L.played(S, match(S, id)); assert.equal(r.scale, k); assert.deepEqual(r.score, [21 * k, 17 * k]); assert.deepEqual(r.raw, [21, 17]); assert.deepEqual(r.box[id], [1, sim * 4, 13 * k, 3 * k, 4 * k, k, k, k, 5 * k, 9 * k, 2 * k, 4 * k, k, 2 * k]);
    const g = L.nextGame(S), T = S.clubs[g.home], pf = T.pf; L.playDay(S, r); assert.equal(T.pf - pf, 21 * k); assert.equal(S.birds[id].t[2], 13 * k); assert.equal(T.w, 1); }
});
test('the winner stays the winner when a long match counts for less', () => { const S = fresh({ sim: 8, mins: 5 }); for (const goals of [[60, 59], [59, 60]]) { const r = L.played({ ...S, mins: 99 }, match(S, 'h0', goals)); assert.equal(r.score[0] > r.score[1], goals[0] > goals[1]); } });
test('career: the numbers are multiplied too, with nothing bent back', () => {
  const S = K.newCareer({ seed: 'C', games: 16, mins: 2, sim: 10, name: 'Tony', pos: 1, b: 'deep', second: 'guard' }); K.scouted(S); K.draftNight(S); assert.equal(L.simOf(S), 10); const M = match(S, 'h0'); L.hold(S, L.played(S, M)); const g = K.lastGame(S); assert.equal(g.s[2], 65); assert.equal(S.birds.h0.t[2], 65); assert.equal(Math.max(g.us, g.them), 105); assert.equal(S.career.best.pts, 65);
});
test('worked out games follow the length that was chosen, and old seasons stay at 12 minutes', () => {
  const total = (sim) => { const S = fresh({ sim }); let n = 0, m = 0; for (let i = 0; i < 30; i++) { const r = L.simulate(S, 'stilts', L.ids(S)[i % 2 ? 3 : 5], i); n += r.score[0] + r.score[1]; if (!r.extra) m = Object.values(r.box).reduce((q, l) => q + l[1], 0); } return [n, m]; }, [a, am] = total(10), [b, bm] = total(12); assert.ok(a / b > 0.78 && a / b < 0.89, `${a / b}`); assert.ok(Math.abs(am - 400) < 12 && Math.abs(bm - 480) < 12, `${am} ${bm}`); const old = fresh(); delete old.sim; assert.equal(L.timesOf(L.reviveLeague(JSON.stringify(old))), 6);
});

test('every skill, name, place, age, contract and injury can be set, within reason', () => {
  const S = fresh(), id = S.clubs.stilts.roster.find((q) => q !== 'h0'), p = S.birds[id]; for (let i = 0; i < 12; i++) { assert.equal(E.change(S, id, i, 60 + i), ''); assert.equal(p.r[i], 60 + i); } E.change(S, id, 0, 500); assert.equal(p.r[0], 99); E.change(S, id, 0, 'x'); assert.equal(p.r[0], 25); assert.ok(E.change(S, id, 12, 50));
  assert.equal(E.change(S, id, 'name', ' <b>Sir  Beak</b> '), ''); assert.equal(p.name, 'bSir Beakb'); assert.ok(E.change(S, id, 'name', '  ')); assert.ok(E.change(S, S.clubs.stilts.roster.at(-1) === id ? S.free[0] : S.clubs.stilts.roster.at(-1), 'name', 'bSir Beakb')); E.change(S, id, 'pos', 4); assert.equal(p.pos, 4); assert.ok(E.buildsAt(4).includes(p.b)); assert.ok(E.change(S, id, 'b', 'general')); assert.equal(E.change(S, id, 'b', 'glass'), '');
  E.change(S, id, 'age', 99); assert.equal(p.age, 42); E.change(S, id, 'pay', 12.4); assert.equal(p.pay, 12.5); E.change(S, id, 'years', 4); assert.equal(p.years, 4); E.change(S, id, 'hurt', 7); L.settleAll(S); assert.ok(!S.clubs.stilts.line.includes(id)); E.change(S, id, 'pot', 10); assert.equal(p.pot, L.overall(p)); assert.ok(E.change(S, id, 'toString', 1)); sane(S);
});
test('everything at once: any overall can be reached, and going back brings the skills back', () => { const S = fresh(), p = S.birds[S.free[0]], base = [...p.r], o = L.overall(p); for (const want of [40, 60, 85, 99]) assert.ok(Math.abs(L.overall({ r: E.lift(base, p.pos, want), pos: p.pos }) - want) <= 1, `${want}`); assert.deepEqual(E.lift(base, p.pos, o), base); });
test('a player\'s own flamingo keeps skills that were set, on the court too, until they are taken back', () => {
  const S = fresh(), was = [...S.birds.h0.r]; assert.ok(E.change(S, 'h0', 'name', 'X')); assert.equal(E.change(S, 'h0', 2, 97), ''); L.seatHumans(S, me); assert.equal(S.birds.h0.r[2], 97); assert.ok(L.cardOf(S.birds.h0, S).gift.deep > 1.1); const R = L.reviveLeague(JSON.stringify(S)); L.seatHumans(R, me); assert.equal(R.birds.h0.r[2], 97); const M = L.entrantsFor(S, me), i = M.birds.findIndex((b) => b.human === 0); assert.deepEqual(M.birds[i].mods, L.modsOf(S.birds.h0)); E.ownAgain(S, 'h0'); L.seatHumans(S, me); assert.deepEqual(S.birds.h0.r, was); assert.deepEqual(L.cardOf(S.birds.h0, S).gift, L.giftOf(S.birds.h0));
});
test('birds go anywhere, clubs keep between ten and fourteen, and swaps always work', () => {
  const S = fresh(), [a, b] = L.ids(S).filter((c) => c !== 'stilts'); for (let i = 0; i < 9; i++) { const id = S.clubs[a].roster[0]; const why = E.move(S, id, b); assert.equal(!why, L.clubOf(S, id) === b); sane(S); } const id = S.clubs[a].roster[0]; assert.match(E.moveWhy(S, id, b), /Swap instead/); const other = S.clubs[b].roster[0]; assert.equal(E.swap(S, id, other), ''); assert.equal(L.clubOf(S, id), b); assert.equal(L.clubOf(S, other), a); sane(S);
  const f = S.free[0], x = S.clubs[a].roster[2]; assert.equal(E.swap(S, x, f), ''); assert.ok(S.free.includes(x) && L.clubOf(S, f) === a); assert.ok(S.birds[f].pay >= 1 && S.birds[f].years >= 1 && S.birds[x].pay === 0); assert.match(E.moveWhy(S, 'h0', b), /Players and clubs/); assert.ok(E.swap(S, 'h0', x)); assert.ok(E.moveWhy(S, f, 'nowhere')); sane(S);
});
test('new flamingos join, and an edited league plays on for years', () => {
  const S = fresh({ seed: 'LONG' }); for (let i = 0; i < 6; i++) assert.ok(E.create(S, i % 2 ? '' : 'stilts')); sane(S); const star = S.clubs.stilts.roster.find((q) => q !== 'h0'); E.skills(S, star, E.lift(S.birds[star].r, S.birds[star].pos, 97)); for (let y = 0; y < 2; y++) { L.skip(S, 'season'); if (S.phase === 'playoffs') while (S.phase === 'playoffs') L.skip(S, 'one'); if (!y) assert.ok(L.leaders(S, 'pts', 25).some((q) => q.p.id === star) || S.birds[star].hurt > 0, 'a star scores'); L.toDraft(S); L.skipDraft(S); L.toMarket(S); L.newYear(S); L.seatHumans(S, me); sane(S); }
  while (S.free.length < E.MOST_FREE) assert.ok(E.create(S)); assert.equal(E.create(S), null);
});
test('badges: they follow the skills, can be set by hand to any level, and reach the court and the file', () => {
  const S = L.newLeague({ seed: 'BADGE', games: 31, mins: 2, club: 'stilts', users: [] }), id = S.clubs.stilts.line[0], p = S.birds[id]; E.skills(S, id, Array(12).fill(97)); assert.ok(Object.values(L.badgesFor(p)).every((v) => v === 4)); E.skills(S, id, Array(12).fill(60)); assert.ok(Object.values(L.badgesFor(p)).every((v) => v === 1));
  assert.equal(E.change(S, id, 'badge:deadeye', 4), ''); assert.equal(E.change(S, id, 'badge:wall', 9), ''); assert.ok(E.change(S, id, 'badge:nope', 2)); const card = L.cardOf(p, S); assert.equal(card.tiers.deadeye, 3); assert.equal(card.tiers.wall, 3); E.change(S, id, 'badge:wall', 0); assert.ok(!L.cardOf(p, S).badges.includes('wall'));
  const raw = JSON.parse(JSON.stringify(S)); raw.birds[id].bt.junk = 3; const N = L.reviveLeague(raw); assert.equal(N.birds[id].bt.deadeye, 4); assert.equal(N.birds[id].bt.junk, undefined);
});
