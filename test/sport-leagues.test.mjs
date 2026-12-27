// Seasons and careers in Flootball, Beaksball and the Beakiful Game: the league engine, the life of one bird, and real matches between clubs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { SPORTS, sportOf } from '../src/party/sportKinds.js';
import * as L from '../src/party/sportLeague.js';
import * as K from '../src/party/sportCareer.js';
import { bright, deep, inkOn } from '../src/party/teams.js';

const IDS = Object.keys(SPORTS), me = [{ name: 'Tony', level: 80 }], person = [{ name: 'Tony', mods: {}, look: {}, key: 'P1', human: 0 }];
const summer = (S) => { L.toDraft(S); L.scoutPicks(S); for (const id of [...(S.ending ?? [])]) if (!L.keepBird(S, id)) L.dropBird(S, id); L.newYear(S); };
const whole = (S) => { const seen = new Set(); for (const c of L.ids(S)) for (const id of S.clubs[c].roster) { assert.ok(S.birds[id], `${c} ${id}`); assert.ok(!seen.has(id), `${id} plays for two`); seen.add(id); } for (const id of S.free) assert.ok(!seen.has(id)); };

test('every sport has its clubs in even groups, and a calendar in which everybody plays once a day', () => {
  assert.equal(sportOf('flootball'), 'floot'); assert.equal(sportOf('baseball'), 'park'); assert.equal(sportOf('hoops'), undefined);
  for (const sport of IDS) { const X = SPORTS[sport], n = Object.keys(X.clubs).length; for (const k of ['name', 'nick', 'short']) assert.equal(new Set(Object.values(X.clubs).map((c) => c[k])).size, n, `${sport} ${k}`);
    for (const games of Object.keys(X.long).map(Number)) { const S = L.newLeague({ sport, seed: 'cal', games }), D = L.calendar(S); assert.equal(D.length, games); for (const d of D) assert.equal(new Set(d.flat()).size, n, `${sport} ${games}`); } }
});
test('six years run by themselves: one champion a year, whole rosters, clubs that stay level, and files that come back as they were', () => {
  for (const sport of IDS) { let S = L.newLeague({ sport, seed: 'years' }); L.seatHumans(S, me); const won = new Set(); for (let y = 1; y <= 6; y++) { assert.equal(S.year, y); L.skip(S, 'season'); assert.equal(S.phase, 'playoffs'); assert.equal(S.out.seeds.length, 8); L.skip(S, 'end'); assert.equal(S.phase, 'over'); assert.ok(S.clubs[S.out.champ]); won.add(S.out.champ); for (const k of Object.keys(SPORTS[sport].prizes)) assert.ok(S.birds[S.prize[k]], `${sport} ${k}`); summer(S); whole(S); S = L.revive(JSON.parse(JSON.stringify(S))); assert.ok(S); } assert.ok(won.size > 1); const mid = L.ids(S).map((c) => L.strength(S, c)).sort((a, b) => a - b); assert.ok(mid[mid.length >> 1] > 68 && mid[mid.length >> 1] < 86, `${sport} ${mid}`); }
});
test('games worked out look like the real thing, and the stronger club wins more often', () => {
  for (const [sport, lo, hi] of [['floot', 24, 38], ['park', 3.4, 5.6], ['pitch', 1.0, 1.9]]) { const S = L.newLeague({ sport, seed: 'real' }), by = L.ids(S).sort((a, b) => L.strength(S, b) - L.strength(S, a)); let sum = 0, up = 0; for (let i = 0; i < 160; i++) { const r = L.simulate(S, by[i % 5], by[by.length - 1 - (i % 5)], `t${i}`); sum += r.score[0] + r.score[1]; if (r.score[0] > r.score[1]) up++; } assert.ok(up > (sport === 'pitch' ? 80 : 95), `${sport} ${up}`); const mean = sum / 320; assert.ok(mean > lo && mean < hi, `${sport} ${mean}`); }
});
test('trades, free agents and the limit: nobody gives a star away, and a deal both sides like moves both birds', () => {
  for (const sport of IDS) { const S = L.newLeague({ sport, seed: 'deal' }), other = L.ids(S).find((c) => c !== S.club), rank = (c) => [...S.clubs[c].roster].sort((a, b) => L.overall(S, S.birds[b]) - L.overall(S, S.birds[a])); assert.equal(L.weigh(S, other, [rank(S.club).at(-1)], [rank(other)[0]]).ok, false);
    let done = 0; for (const id of S.clubs[S.club].roster) { const O = L.offersFor(S, id); if (!O.length) continue; const { c, p } = O[0]; assert.ok(L.trade(S, c, [id], [p.id]).ok); assert.ok(S.clubs[S.club].roster.includes(p.id) && S.clubs[c].roster.includes(id)); done++; break; } assert.equal(done, 1); whole(S); }
});
test('a career goes from three letters to the statue without ever getting stuck', () => {
  for (const [sport, pos] of [['floot', 'QB'], ['floot', 'WR'], ['park', 'P'], ['park', 'OF'], ['pitch', 'FW'], ['pitch', 'DF']]) { if (!SPORTS[sport].hero.includes(pos)) continue; let S = K.newCareer({ sport, seed: `life ${pos}`, name: 'Tony', pos, build: 0, own: true }); assert.equal(S.career.letters.length, 3); K.answerLetter(S, 1); const first = L.overall(S, K.hero(S));
    for (let y = 0; y < 5 && !K.mustStop(S); y++) { while (S.phase !== 'over') { const T = K.talkNow(S); if (T) { assert.ok(T.text && T.say.length > 1); assert.ok(K.reply(S, 0)); } if (K.canNight(S)) K.evening(S, Object.keys(K.NIGHTS(S))[0]); for (const k of Object.keys(S.career.caps)) K.raise(S, k); assert.equal(K.tonight(S).length <= 3, true); L.playDay(S); K.careerNight(S); } K.summer(S); for (const c of L.ids(S)) { assert.ok(L.strength(S, c) > 40); assert.ok(L.lineNow(S, c).line.every(Boolean)); } if (S.career.offers) { assert.ok(S.career.offers.length); K.signDeal(S, 0); } if (y < 4 && !K.mustStop(S)) assert.ok(K.nextYear(S)); S = L.revive(JSON.parse(JSON.stringify(S))); assert.ok(K.sound(S)); whole(S); }
    const last = L.overall(S, K.hero(S)); assert.ok(last > first && last <= 99, `${pos} ${first} ${last}`); K.retire(S); assert.equal(S.career.stage, 'done'); assert.ok(K.verdict(K.legacy(S))); }
});
test('a match between two clubs is played to the end by their own birds, and its numbers go into the book', () => {
  for (const [sport, own] of [['floot', false], ['park', true], ['pitch', false], ['pitch', true]]) { const X = SPORTS[sport], S = own ? K.newCareer({ sport, seed: 'match', name: 'Tony', pos: X.hero[0], build: 0, own }) : L.newLeague({ sport, seed: 'match', clock: Math.min(...X.clock.map((c) => c[0])) }); if (own) { K.answerLetter(S, 0); S.clock = Math.min(...X.clock.map((c) => c[0])); } else L.seatHumans(S, me);
    const N = L.nextGame(S), V = L.sidesOf(S, person, () => null), M = L.fieldOf(S, person, 0.5, V.folk), league = { clubs: M.clubs, pens: M.pens }, extra = sport === 'floot' ? { floot: { size: 11, mins: S.clock, sides: 'mixed', only: '', throws: 'place', league } } : sport === 'pitch' ? { pitch: { what: 'game', size: 11, mins: S.clock, shape: '433', level: 'draw', sides: 'mixed', league: { ...league, shapes: L.shapesOf(S, N), knock: false } } } : { base: { innings: S.clock, hit: 'zone', pitch: 'meter', arm: 'aim', sides: 'mixed', league } };
    const s = new PartySim(X.game, M.birds, { seed: 'book', skill: 0.5, extra }); assert.equal(s.clubs[N.at].name, L.clubInfo(S, S.club).name); let n = 0; while (!s.finished && n < 400000) { s.step([{ mx: 0, my: 0, jump: n % 40 < 3 }]); n++; } assert.ok(s.finished, sport);
    const day = S.day; L.playDay(S, L.booked(S, s)); if (own) assert.ok(K.careerNight(S)); assert.equal(S.day, day + 1); assert.ok(S.log[0].real); const T = S.clubs[S.club]; assert.equal(T.w + T.l + (T.d ?? 0), 1); const w = s.goals[N.at] > s.goals[1 - N.at]; assert.equal(!!T.w, w); }
});
test('club colours can be read on the dark panels, and letters can be read on them', () => {
  const lum = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255).map((v) => (v < 0.04 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0), k = (a, b) => (Math.max(lum(a), lum(b)) + 0.05) / (Math.min(lum(a), lum(b)) + 0.05);
  for (const X of Object.values(SPORTS)) for (const c of Object.values(X.clubs)) { const b = bright(c.color); assert.ok(k(b, '#2a0d3f') >= 3, `${c.name} ${k(b, '#2a0d3f')}`); assert.ok(k(b, inkOn(b)) >= 2.9, `${c.name} letters ${k(b, inkOn(b))}`); assert.ok(k(deep(c.color), '#fff8e6') >= 3, `${c.name} deep`); }
});
test('soccer counts three points for a win and one for a draw, and a playoff match always has a winner', () => {
  const S = L.newLeague({ sport: 'pitch', seed: 'pts' }); L.skip(S, 'season'); const T = S.clubs[S.club]; assert.equal(L.points(T), T.w * 3 + T.d); assert.equal(L.record(S, S.club), `${T.w}-${T.d}-${T.l}`); const O = L.table(S).map((c) => L.points(S.clubs[c])); assert.ok(L.ids(S).some((c) => S.clubs[c].d)); for (let i = 1; i < O.length; i++) assert.ok(O[i] <= O[i - 1], `${O}`);
  let pens = 0; const [a, b] = L.ids(S); for (let i = 0; i < 120; i++) { const r = L.simulate(S, a, b, `k${i}`); assert.ok(L.wonBy(r) >= 0); if (r.pens) { pens++; assert.equal(r.score[0], r.score[1]); assert.notEqual(r.pens[0], r.pens[1]); } } assert.ok(pens > 10 && pens < 60, `${pens}`); L.skip(S, 'end'); assert.equal(S.phase, 'over'); for (const Q of S.out.all) for (const q of Q) assert.ok(q.won);
});
test('no soccer club wears a shirt that disappears on the grass, and two clubs never look the same', () => {
  const S = L.newLeague({ sport: 'pitch', seed: 'kit' }), C = L.ids(S), rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), far = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i])); let seen = 0;
  for (const c of C) { S.club = c; for (S.day = 0; S.day < S.games; S.day++) { const q = L.fieldOf(S, [], 0.5, () => null).clubs.map((k) => k.color); assert.ok(far(q[0], q[1]) > 60, `${c} ${S.day} ${q}`); for (const h of q) assert.ok(far(h, '#5fb35f') > 60, `${c} ${h}`); seen++; } } assert.ok(seen > 200);
});
