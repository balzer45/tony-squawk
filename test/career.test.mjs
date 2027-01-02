// Career mode and built clubs: a flamingo's whole way through the league, clubs that join it, and files that make sense.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as K from '../src/party/career.js';
import * as L from '../src/party/season.js';
import { TALKS } from '../src/party/careerTalks.js';
import { BADGES } from '../src/party/hoopsCoach.js';
import { CLUBS, CLUB_IDS, cleanClub, useClubs } from '../src/party/hoopsTeams.js';
import { inventClub } from '../src/party/clubMenu.js';
import { hoops } from '../src/party/hoopsGame.js';

const make = (seed = 'C', o = {}) => K.newCareer({ seed, games: 16, mins: 2, injuries: true, name: 'Tony', pos: 1, b: 'deep', second: 'guard', ...o }), pro = (seed, o) => { const S = make(seed, o); K.scouted(S, null); K.draftNight(S); return S; };
const fine = (S) => { const seen = new Set(); for (const c of L.ids(S)) for (const id of S.clubs[c].roster) { assert.ok(S.birds[id], id); assert.ok(!seen.has(id), `${id} twice`); seen.add(id); } for (const id of S.free) assert.ok(S.birds[id] && !seen.has(id)); assert.ok(L.reviveLeague(JSON.stringify(S)), 'the file can be read again'); };
const playYear = (S) => { while (['regular', 'playoffs'].includes(S.phase)) { L.skip(S, 'one'); if (S.career.talk) assert.ok(K.reply(S, S.day % 2) ?? K.reply(S, 0)); } };

test('every kind of player starts weak, can become great, and never at everything', () => {
  for (let pos = 0; pos < 5; pos++) for (const b of K.buildsFor(pos).filter((q) => !K.noCaps(q))) for (const g of Object.keys(K.GROUPS)) { const caps = K.capsOf(pos, b, g), from = K.startOf(pos, b, g), o = (r) => L.overall({ r, pos }); assert.ok(o(from) >= 62 && o(from) <= 67, `${b} starts at ${o(from)}`); assert.ok(o(caps) >= 90 && o(caps) <= 95, `${b} ends at ${o(caps)}`); assert.ok(caps.every((v, i) => v >= from[i]), b); assert.ok(Math.min(...caps) < 90, `${b} has a weak side`); }
});
test('do-it-all: on offer everywhere, no limit on any skill or badge, but all of it has to be earned', () => {
  for (let pos = 0; pos < 5; pos++) { assert.ok(K.buildsFor(pos).includes('allround')); assert.ok(K.capsOf(pos, 'allround', 'make').every((v) => v === 99)); const r = K.startOf(pos, 'allround', 'make'), o = L.overall({ r, pos }); assert.ok(o >= 62 && o <= 67, `starts at ${o}`); }
  const S = pro('ALL', { b: 'allround', pos: 4 }), C = S.career; assert.equal(C.b, 'allround'); assert.ok(K.badgeIds().every((id) => K.badgeTop(C, id) === 4)); assert.equal(C.feathers < 2000, true); C.feathers = 1e7; for (let i = 0; i < 12; i++) while (K.raise(S, i)); assert.ok(S.birds.h0.r.every((v) => v === 99)); assert.equal(L.overall(S.birds.h0), 99); fine(S); assert.equal(L.reviveLeague(JSON.stringify(S)).career.b, 'allround'); assert.ok(Object.values(S.birds).every((p) => p.id === 'h0' || p.b !== 'allround'), 'nobody else has it');
});
test('badges: every one is known on the court, belongs to one group, and grows by playing', () => {
  assert.deepEqual([...K.badgeIds()].sort(), Object.keys(BADGES).sort()); for (const id of K.badgeIds()) assert.equal(K.BADGE_NAMES[id], BADGES[id][0]); const S = pro('B'), C = S.career; C.xp.deadeye = 1e6; assert.equal(K.badgeAt(C, 'deadeye'), K.badgeTop(C, 'deadeye')); const card = L.cardOf(S.birds.h0, S); assert.ok(card.badges.includes('deadeye') && card.tiers.deadeye === K.badgeAt(C, 'deadeye') - 1); const other = L.cardOf(S.birds[S.clubs[S.club].line.find((id) => id !== 'h0')], S); assert.ok(other.badges.length && other.badges.every((id) => other.tiers[id] >= 0 && other.tiers[id] <= 3));
  // feathers buy the next level, all the way to Hall of Fame, whatever the kind of player
  const T = pro('B2'), D = T.career; D.feathers = 0; assert.ok(!K.upgradeBadge(T, 'wall')); const full = K.badgeCost(D, 'wall'); D.xp.wall = 50; assert.ok(K.badgeCost(D, 'wall') < full, 'closer is cheaper'); D.feathers = 1e5; for (let n = K.badgeAt(D, 'wall'); n < 4; n++) { assert.ok(K.upgradeBadge(T, 'wall')); assert.equal(K.badgeAt(D, 'wall'), n + 1); } assert.equal(K.badgeCost(D, 'wall'), 0); assert.ok(!K.upgradeBadge(T, 'wall')); assert.equal(L.cardOf(T.birds.h0, T).tiers.wall, 3); assert.equal(K.badgeAt(L.reviveLeague(JSON.parse(JSON.stringify(T))).career, 'wall'), 4);
});
test('a grade rises with the line and falls with what is expected', () => {
  const line = (pts, tov = 0) => [1, 34, pts, 4, 4, 1, 0, tov, pts / 2, pts, 0, 0, 0, 0]; let last = -1; for (const p of [0, 6, 12, 18, 26, 40]) { const g = K.gradeOf(line(p), 75); assert.ok(g >= last && g < K.GRADES.length); last = g; } assert.ok(K.gradeOf(line(16), 62) > K.gradeOf(line(16), 92)); assert.ok(K.gradeOf(line(16, 7), 75) < K.gradeOf(line(16), 75));
});
test('draft night puts the flamingo and the rival on different clubs, and a better showcase goes higher', () => {
  const S = pro('D'); assert.equal(L.clubOf(S, 'h0'), S.club); assert.notEqual(L.clubOf(S, S.career.rival), S.club); assert.deepEqual(S.users, [S.club]); fine(S);
  const A = make('E'), B = make('E'); K.scouted(A, [1, 48, 34, 8, 9, 3, 1, 1, 13, 18, 4, 7, 4, 4]); K.scouted(B, [1, 48, 2, 1, 0, 0, 0, 6, 1, 9, 0, 3, 0, 0]); assert.ok(A.career.stock < B.career.stock); const M = K.showcase(make('E')); assert.equal(M.lines[0][0].id, 'h0'); assert.ok(M.lines.every((T) => T.length === 8 && new Set(T.slice(0, 5).map((p) => p.pos)).size === 5));
});
test('three years: pay, trust, talks, honours and contracts, and the league around it stays whole', () => {
  const S = pro('Y'), C = S.career; for (let y = 1; y <= 3; y++) { const had = C.feathers; playYear(S); assert.equal(S.phase, 'over'); assert.ok(C.feathers > had); for (const k of ['trust', 'chem']) assert.ok(C[k] >= 0 && C[k] <= 100); fine(S); K.summer(S); assert.equal(S.phase, 'market'); fine(S); if (C.offers) { assert.ok(!K.nextYear(S), 'no contract, no year'); const q = C.offers.at(-1); assert.ok(K.signDeal(S, C.offers.length - 1)); assert.equal(S.club, q.c); } assert.ok(K.nextYear(S)); assert.equal(S.year, y + 1); assert.equal(L.clubOf(S, 'h0'), S.club); fine(S); }
  assert.ok(Object.keys(C.told).length > 3); assert.ok(C.tot[0] > 40);
});
test('a bird on the bench comes off it as the coach learns to trust it', () => {
  const S = pro('T'); for (const [trust, at] of [[5, 9], [20, 7], [40, 5]]) { S.career.trust = trust; L.settleAll(S); assert.equal(S.clubs[S.club].line.indexOf('h0'), at); } S.career.trust = 60; L.settleAll(S); assert.ok(S.clubs[S.club].line.indexOf('h0') < 5); fine(S);
});
test('skills cost feathers and stop at the ceiling; one evening a day; one trade wish a season', () => {
  const S = pro('F'), C = S.career; C.feathers = 0; assert.ok(!K.raise(S, 0)); C.feathers = 1e6; let n = 0; while (K.raise(S, 2)) n++; assert.equal(S.birds.h0.r[2], C.caps[2]); assert.ok(n > 5 && C.feathers < 1e6); assert.ok(K.night(S, 'dinner')); assert.equal(K.night(S, 'film'), ''); L.skip(S, 'one'); assert.ok(K.canNight(S)); while (K.badgeIds().length && S.birds.h0.r.some((v, i) => K.raise(S, i))); const to = L.ids(S).find((c) => c !== S.club), was = S.club, q = K.askTrade(S, to); assert.ok(q.ok, q.why); assert.equal(S.club, to); assert.ok(!S.clubs[was].roster.includes('h0')); assert.ok(!K.askTrade(S, was).ok); fine(S);
});
test('every talk has a speaker, words and answers that change something', () => {
  const S = pro('W'); L.skip(S, 'one'); for (const [id, T] of Object.entries(TALKS)) for (let i = 0; i < T.say.length; i++) { S.career.talk = id; const q = K.talkNow(S); assert.ok(q.who && q.text && !/undefined|NaN/.test(q.who + q.text), id); const r = K.reply(S, i); assert.ok(r.text && !/undefined|NaN/.test(r.text) && r.did.length, `${id} ${i}`); }
});
test('onto the court: only the own bird, with the skills of the career and not of the garage', () => {
  const S = pro('G'), hs = [{ name: 'Tony', key: 'P1', human: 0, mods: { vMax: { mul: 3, add: 0 } } }, { name: 'Pal', key: 'P2', human: 1, mods: {} }]; L.seatHumans(S, hs); const M = L.entrantsFor(S, hs, 0.5), i = M.birds.findIndex((b) => b.human === 0); assert.ok(M.deal.locks[i]); assert.equal(M.deal.cards[i].id, 'h0'); assert.ok(M.birds[i].mods.vMax.mul < 1.4); assert.equal(M.deal.seats[M.birds.findIndex((b) => b.human === 1)], M.deal.seats[i], 'friends start on your side'); const P = K.scrimmage(S), N = L.lineUps(S, P.clubs, P.lines, hs, 0.5, [{ side: 0, lock: true }, { side: 1 }], P.deal); assert.equal(N.birds.length, 6); assert.equal(N.deal.size, 3); assert.ok(hoops.variant({ deal: N.deal }));
  const good = { pts: 99, tpm: 99, ast: 99, reb: 99, stl: 99, blocks: 99, fgm: 40, fga: 50, tov: 0, fouls: 0, plus: 9, used: { deadeye: 40 }, onFloor: 200 }, bad = { pts: 0, fgm: 0, fga: 9, tov: 9, fouls: 5, plus: -9, onFloor: 200 }, asked = new Set(); for (let d = 0; d < 40; d++) { S.day = d; const aims = K.gameAims(S); assert.equal(aims.length, 3); assert.deepEqual(aims, K.gameAims(S)); assert.ok(aims.every((q) => q.text && !/%|undefined|NaN/.test(q.text))); assert.ok(K.aimsMet(aims, good).every((q) => q.done), JSON.stringify(aims)); assert.ok(K.aimsMet(aims, bad).every((q) => !q.done), JSON.stringify(aims)); assert.ok(K.aimsMet(aims, undefined).every((q) => !q.done)); aims.forEach((q) => asked.add(q.m ?? q.s)); } assert.ok(asked.size > 10, 'plenty of different ones');
  const T = pro('DUE'), me = T.birds.h0, was = K.due(T); me.r = me.r.map(() => 97); assert.ok(K.due(T) > was, 'the coach sees who is good'); me.r = me.r.map(() => 40); assert.ok(K.due(T) >= 38 && K.due(T) < 45);
});
test('retiring ends it, and broken career files are refused', () => {
  const S = pro('R'); playYear(S); K.summer(S); assert.ok(K.retire(S)); assert.equal(L.reviveLeague(JSON.stringify(S)).career.stage, 'done'); for (const spoil of [(q) => { q.career.caps = [1]; }, (q) => { q.career.feathers = null; }, (q) => { delete q.birds.h0; }, (q) => { q.career.stage = 'king'; }]) { const q = JSON.parse(JSON.stringify(S)); spoil(q); assert.equal(L.reviveLeague(JSON.stringify(q)), null); }
});
test('built clubs: safe names, a league of 34, and an expansion draft that leaves everybody a team', () => {
  assert.equal(cleanClub({ place: '<b>', nick: '' }), null); const c = cleanClub({ place: '<b>Bay', nick: 'Ünicorns & co', color: 'red;}', trim: '#123456', wing: 'x' }); assert.equal(c.name, 'bBay Ünicorns co'); assert.match(c.color, /^#[0-9a-f]{6}$/); assert.equal(c.trim, '#123456');
  const S = L.newLeague({ seed: 'X', club: 'x0', games: 16, extra: { x0: { ...inventClub([], 'a'), sys: 'run' }, x1: { ...inventClub([], 'b'), wing: 'dune' }, stilts: { place: 'No', nick: 'Way' } } }); assert.equal(L.ids(S).length, 34); assert.equal(S.clubs.x0.sys, 'run'); assert.equal(CLUBS.stilts.nick, 'Stilts'); L.skip(S, 'season'); L.skip(S, 'playoffs'); while (S.phase === 'playoffs') L.skip(S, 'one'); L.toDraft(S); L.skipDraft(S); L.toMarket(S); fine(S);
  const hs = [{ name: 'Tony', mods: {} }, { name: 'Pal', mods: {} }]; L.seatHumans(S, hs); const pal = Object.values(S.birds).find((p) => p.name === 'Pal' && p.me !== undefined).id; assert.ok(!L.expand(S, [inventClub()], '')); assert.ok(L.expand(S, [inventClub([], 'c'), inventClub([], 'd')], pal)); assert.equal(S.phase, 'expo'); assert.equal(L.expoTurn(S), 'x2'); assert.ok(L.runs(S, 'x2')); fine(S);
  L.as(S, 'x2', () => { const first = L.expoPool(S)[0]; assert.ok(L.expoPick(S, first.p.id)); assert.ok(!L.expoPool(S).some((q) => q.c === first.c), 'one from each club at most'); assert.ok(L.expoScouts(S)); }); assert.equal(S.phase, 'market'); assert.equal(S.clubs.x2.roster.length, 13); assert.equal(S.clubs.x3.roster.length, 12); assert.ok(!L.expand(S, [inventClub(), inventClub()]), 'thirty-six is the most'); L.newYear(S); fine(S); L.skip(S, 'week'); fine(S);
  const g = L.nextGame(S), M = L.entrantsFor(S, hs, 0.5); assert.ok(!CLUBS[g.home].own || M.deal.built[g.home]); useClubs({}); assert.deepEqual(Object.keys(CLUBS).filter((id) => CLUBS[id].own), []); assert.equal(CLUB_IDS.length, 32); assert.ok(L.reviveLeague(JSON.stringify(S))); assert.ok(CLUBS.x2.own); useClubs({});
});
test('a goal for one of something reads like one', () => {
  for (let i = 0; i < 12; i++) { const S = K.newCareer({ seed: `one${i}`, name: 'Tony', pos: i % 5, mins: 1 }); K.sign?.(S, 0); for (let d = 0; d < 20; d++) { S.day = d; for (const q of K.gameAims(S)) assert.ok(!/%|undefined|: \d| 1 (threes|assists|rebounds|shots|times)/.test(q.text), q.text); } }
});
test('the summer page with contract offers can name the strength of every club, though birds have stopped playing', () => {
  let asked = 0, gone = 0; for (let i = 0; i < 5; i++) { const S = pro(`offers${i}`); S.career.deal.years = 1; for (let d = 0; d < 400 && S.phase !== 'over' && !S.career.year; d++) { if (!L.skip(S, 'one') && S.out?.champ !== undefined) break; if (S.career.talk) K.reply(S, 0); } K.summer(S); if (!S.career.offers) continue; for (const q of S.career.offers) { const n = L.strength(S, q.c); assert.ok(n >= 50 && n <= 99, `${n}`); asked++; } gone += L.ids(S).filter((c) => S.clubs[c].line.some((id) => !S.birds[id])).length; }
  assert.ok(asked > 5, `${asked}`); assert.ok(gone > 0, 'some line-ups still name a bird who is gone');
});
