// Schools that players bring along for Flootball: reading a table, choosing them, and what a match takes along for the others on a LAN.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../src/party/schoolFile.js';
import { TEAMS, TEAM_IDS } from '../src/party/flootTeams.js';
import { PartySim } from '../src/party/PartySim.js';
import { SETUPS } from '../src/party/setups.js';

const TABLE = 'Team;Mascot;Conf;Colour;Offense;Defence\nPuddle State;Ducklings;North;#123456;90;80\nMud U;Boots;South;;;\n;Nobody;;;;\nPuddle State;Ducklings;North;;;\nSoap College;Bubbles;North;nonsense;400;-3\n';
const H = SETUPS.flootball, sim = (floot) => new PartySim('flootball', Array.from({ length: 22 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, skill: 0.6 })), { seed: 'S', extra: { floot: JSON.parse(JSON.stringify(floot)) } });
test('a table becomes schools, and says what it could not read', () => {
  const { got, bad } = F.readSchools('my_schools.csv', TABLE); assert.equal(got.name, 'my schools'); assert.deepEqual(got.teams.map((t) => t.name), ['Puddle State Ducklings', 'Mud U Boots', 'Soap College Bubbles']); assert.deepEqual(bad.map((b) => b[0]), [4, 5]); const [a, b, c] = got.teams; assert.deepEqual([a.ovr, a.off, a.def, a.rawColor, a.short], [85, 90, 80, '#123456', 'PUD']); assert.deepEqual([b.ovr, b.off, b.def], [80, 80, 80]); assert.deepEqual([c.off, c.def], [99, 50]); assert.match(c.color, /^#[0-9a-f]{6}$/);
  assert.deepEqual(F.cleanSchools(JSON.parse(JSON.stringify(got))).teams, got.teams); for (const t of ['', 'x', 'School\nOnly One', 'a,b\n1,2']) assert.equal(F.readSchools('x', t).got, null, t); for (const v of [null, {}, { v: 1, teams: 5 }, { v: 1, teams: [{}, {}] }]) assert.equal(F.cleanSchools(v), null);
});
test('our own schools come back the same from the table they are saved as', () => { const { got, bad } = F.readSchools('ours', F.tableOfSchools()); assert.deepEqual(bad, []); assert.deepEqual(got.teams.map((t) => [t.place, t.nick, t.short, t.rawColor, t.ovr, t.off, t.def]), TEAM_IDS.map((id) => TEAMS[id]).map((t) => [t.place, t.nick, t.short, t.rawColor, t.ovr, t.off, t.def])); });
test('choosing them, playing with them, and going back', () => {
  const o = { ...H.start }; assert.ok(H.ok(o) && !H.rows(o).some(([k]) => k === 'pack')); assert.equal(H.extra(o).floot.home, H.start.home); F.shelveSchools({ ...F.readSchools('mine', TABLE).got, id: 'school-x' }); H.put(o, 'pack', 'school-x'); assert.ok(H.ok(o)); assert.notEqual(o.home, o.away); assert.equal(H.list(o, 'home').length, 3); H.put(o, 'home', 's2'); H.put(o, 'away', 's0'); const x = H.extra(o).floot; assert.deepEqual(x.teams.map((t) => t.place), ['Soap College', 'Puddle State']);
  F.unshelveSchools('school-x'); const s = sim(x); assert.equal(s.clubs[0].name, 'Soap College Bubbles'); assert.equal(s.clubs[1].ovr, 85); for (let i = 0; i < 200; i++) s.step([]); assert.equal(H.extra(o).floot.teams, undefined, 'a file that is gone falls back to ours'); assert.ok(H.rows(o).some(([k, , v]) => k === 'home' && /\(\d+\)/.test(v))); H.put(o, 'pack', ''); assert.ok(TEAMS[o.home] && TEAMS[o.away]);
  const old = { ...H.start, home: 'ore', away: 'osu', mins: 5 }; H.renew(old); assert.ok(TEAMS[old.home] && TEAMS[old.away] && old.home !== old.away && old.mins === 5); assert.ok(sim({ size: 11, mins: 1, teams: [{ place: 'A' }, { place: '<b>' }] }).clubs.every((c) => !/[<>]/.test(c.name)));
});
