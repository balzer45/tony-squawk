// Rosters that players bring along: reading a table, what it becomes on the court and in a league, and that our own birds stay invented.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../src/party/season.js';
import * as K from '../src/party/career.js';
import * as R from '../src/party/rosterFile.js';
import { PartySim } from '../src/party/PartySim.js';
import { LEAGUE } from '../src/party/hoopsLeague.js';
import { CLUBS, CLUB_IDS, plainClub, useClubs } from '../src/party/hoopsTeams.js';
import { SETUPS, clubOfSetup, packOf } from '../src/party/setups.js';

const TABLE = `Team,Player,Pos,OVR,Age,Ht,Wt,Color\nPuddle Town Ducklings,Ada Test,PG,95,22,6'1",180,#123456\nPuddle Town Ducklings,Bo Test,C,88,30,213 cm,110 kg,\nPuddle Town Ducklings,Cy Test,quarterback,70,,,,\nSkaters,Di Test,3,81,25,79,220,\nSkaters,Ada Test,SG,60,,,,\n,Nobody,PG,60,,,,\n`;
const full = () => R.readRosters('my_big-league.csv', TABLE), court = (pack, clubs = ['stilts', 'skaters']) => L.quickMatch({ seed: 'T', clubs, humans: [], picks: [], level: 0.6, size: 5, secs: 60, calls: 'full', control: 'team', dials: null, pack });

test('a table becomes clubs and birds, and says what it could not read', () => {
  const { rosters: P, clubs, birds, bad } = full(); assert.equal(clubs, 2); assert.equal(birds, 4); assert.equal(P.name, 'my big league'); assert.equal(bad.length, 3, JSON.stringify(bad)); assert.deepEqual(bad.map((b) => b[0]), [4, 6, 7]);
  const ada = P.birds.stilts.find((p) => p.name === 'Ada Test'), bo = P.birds.stilts.find((p) => p.name === 'Bo Test'), di = P.birds.skaters.find((p) => p.name === 'Di Test'); assert.deepEqual([ada.pos, ada.ovr, ada.age, ada.tall, ada.heavy], [0, 95, 22, 73, 180]); assert.deepEqual([bo.pos, bo.tall, bo.heavy], [4, 84, 243]); assert.equal(di.pos, 2);
  assert.equal(P.looks.stilts.name, 'Puddle Town Ducklings'); assert.equal(P.looks.stilts.nick, 'Ducklings'); assert.equal(P.looks.stilts.color, '#123456'); assert.equal(P.looks.stilts.short, 'PTD'); assert.equal(P.looks.skaters, undefined, 'called like ours, so it is ours');
  for (const c of ['stilts', 'skaters']) { assert.ok(P.birds[c].length >= 12 && P.birds[c].length <= L.ROSTER.max); for (let pos = 0; pos < 5; pos++) assert.ok(P.birds[c].filter((p) => p.pos === pos).length >= 2); }
  const names = Object.values(P.birds).flat().map((p) => p.name); assert.equal(new Set(names).size, names.length); assert.deepEqual(R.cleanRosters(JSON.parse(JSON.stringify(P))).birds, P.birds, 'the same again from a file');
});
test('nonsense is refused, and what is odd is mended', () => {
  for (const t of ['', 'hello', 'a,b\n1,2', 'Club,Name\n,,', 'Club,Name\n"']) assert.equal(R.readRosters('x', t).rosters, null, t); for (const v of [null, 5, [], {}, { v: 1 }, { v: 1, birds: { nowhere: [{ name: 'A' }] } }, { v: 1, birds: { stilts: 'x' } }]) assert.equal(R.cleanRosters(v), null);
  const P = R.readRosters('<b>', 'Club;First name;Last name;Position;Overall\nA;<img src=x>;Bee;PF/C;900\n').rosters, b = P.birds.stilts.find((p) => /Bee/.test(p.name)); assert.ok(!/[<>=]/.test(b.name + P.name)); assert.equal(b.ovr, 99); assert.equal(b.pos, 3); assert.equal(R.inches('6-7'), 79); assert.equal(R.inches(`5'11`), 71); assert.equal(R.inches('1.98'), 78); assert.equal(R.inches('tall'), null);
  const many = ['Club,Name', ...Array.from({ length: 34 * 16 }, (_, i) => `Club ${String.fromCharCode(65 + (i % 34) % 26)}${i % 34},Bird ${i}`)].join('\n'), M = R.readRosters('many', many); assert.equal(Object.keys(M.rosters.birds).length, 32); assert.ok(Object.values(M.rosters.birds).every((q) => q.length <= 15)); assert.ok(M.bad.length > 0);
});
test('our own league comes back the same from the table it is saved as', () => {
  const { rosters: P, bad } = R.readRosters('ours', R.tableOf()); assert.deepEqual(bad, []); assert.deepEqual(P.looks, Object.fromEntries(CLUB_IDS.map((c) => [c, { ...plainClub(c), worn: true }]))); for (const c of CLUB_IDS) assert.deepEqual(P.birds[c].map((p) => [p.name, p.pos, p.ovr, p.b, p.age, p.tall, p.heavy]).sort(), LEAGUE[c].map((p) => [p.name, p.pos, p.ovr, p.b, p.age, p.tall, p.heavy]).sort());
});
test('a season with them: names, clubs and skills, kept in its file, and gone again in the next league', () => {
  const P = full().rosters, S = L.newLeague({ seed: 'Q', club: 'stilts', pack: P }), ada = Object.values(S.birds).find((p) => p.name === 'Ada Test'); assert.equal(CLUBS.stilts.name, 'Puddle Town Ducklings'); assert.ok(S.clubs.stilts.roster.includes(ada.id)); assert.ok(Math.abs(L.overall(ada) - 95) <= 1); assert.ok(L.payroll(S, 'stilts') <= L.CAP + 0.01);
  const text = JSON.stringify(S); useClubs(); assert.equal(CLUBS.stilts.name, plainClub('stilts').name); const T = L.reviveLeague(text); assert.ok(T); assert.equal(CLUBS.stilts.nick, 'Ducklings'); assert.equal(T.pack, 'my big league'); for (let i = 0; i < 6; i++) L.skip(T, 'one'); const g = L.nextGame(T); assert.ok(g); L.skip(T, 'season'); assert.ok(L.reviveLeague(JSON.stringify(T)));
  const again = R.readRosters('again', R.tableOfSeason(T)).rosters, a2 = again.birds.stilts.find((p) => p.name === 'Ada Test') ?? Object.values(again.birds).flat().find((p) => p.name === 'Ada Test'); assert.deepEqual(Object.values(a2.set), Object.values(T.birds).find((p) => p.name === 'Ada Test').r, 'every skill comes along');
  const U = L.newLeague({ seed: 'Q', club: 'stilts' }); assert.equal(CLUBS.stilts.name, plainClub('stilts').name); assert.ok(!U.looks && !U.pack); const C = K.newCareer({ seed: 'C', name: 'Tony', pos: 0, b: 'general', second: 'make', games: 16, pack: P }); assert.ok(Object.values(C.birds).some((p) => p.name === 'Ada Test')); assert.ok(L.reviveLeague(JSON.stringify(C)));
});
test('on the court the match brings the names along, so another computer needs no file', () => {
  const M = court(full().rosters); L.newLeague({ seed: 'other', club: 'stilts' }); const s = new PartySim('hoops', M.birds, { seed: 'a', extra: { deal: JSON.parse(JSON.stringify(M.deal)) } }); assert.equal(s.clubs[0].name, 'Puddle Town Ducklings'); assert.equal(s.clubs[1].name, plainClub('skaters').name); for (let i = 0; i < 300; i++) s.step([]);
  const N = court(); assert.equal(N.deal.built, undefined); assert.equal(new PartySim('hoops', N.birds, { seed: 'a', extra: { deal: N.deal } }).clubs[0].name, plainClub('stilts').name);
});
test('quick play: the file can be chosen, names its clubs, and a file that is gone falls back to ours', () => {
  const H = SETUPS.hoops, o = { ...H.start }; assert.ok(H.ok(o)); assert.ok(!H.rows(o).some(([k]) => k === 'pack')); const P = R.shelve({ ...full().rosters, id: 'roster-x' }); assert.ok(H.rows(o).some(([k]) => k === 'pack')); o.pack = 'roster-x'; assert.ok(H.ok(o)); assert.equal(packOf(o), P); assert.equal(clubOfSetup(o, 'stilts').nick, 'Ducklings'); assert.ok(H.list(o, 'home').some((r) => r[1] === 'Puddle Town Ducklings' && /Test 95/.test(r[2]))); assert.equal(H.list(o, 'pack').length, 2);
  assert.equal(packOf({ ...o, cast: 'crew' }), null); R.unshelve('roster-x'); assert.equal(packOf(o), null); assert.equal(clubOfSetup(o, 'stilts').name, plainClub('stilts').name); assert.ok(H.list(o, 'home').length === 32);
});
