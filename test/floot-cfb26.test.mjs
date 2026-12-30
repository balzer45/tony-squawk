// Regression tests for Flootball CFB 26 upgrades: 136 FBS flamingo teams, individual player ratings,
// 2x sprint stamina with coasting momentum, penalty accept/decline, CPU pre-snap defensive adjustment time,
// hurry-up (no-huddle) offense, and clean flicker-free stadium/helmet setup.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PartySim } from '../src/party/PartySim.js';
import { FBS_CONFS, FBS_IDS, FBS_TEAMS, makeRatings, topRatings } from '../src/party/flootTeams.js';
import { flootball, captain } from '../src/party/flootball.js';
import { newGame, previewFoul, settle } from '../src/party/flootRules.js';
import { SETUPS } from '../src/party/setups.js';
import { COVERS, PLAYS } from '../src/party/flootPlays.js';

const none = { mx: 0, my: 0, ax: 0, ay: 0, wx: 0, wz: 0 };
const clean = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
const makeSim = (humans = [0], floot = {}, seed = 'CFB26') => new PartySim(
  'flootball',
  Array.from({ length: 22 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: humans[i] ?? -1, skill: 0.6 })),
  { seed, extra: { floot: { size: 11, mins: 5, sides: 'mixed', only: '', ...floot } } },
);

test('all 136 FBS CFB 26 flamingo knock-off teams exist with unique ids, names, and individual player ratings', () => {
  assert.equal(FBS_IDS.length, 136);
  assert.equal(Object.keys(FBS_TEAMS).length, 136);
  const names = new Set(), nicks = new Set(), confCounts = new Map();
  for (const id of FBS_IDS) {
    const t = FBS_TEAMS[id];
    assert.ok(t && t.place && t.nick && t.short && t.color);
    assert.ok(t.ovr >= 65 && t.ovr <= 99, `${id} ovr ${t.ovr}`);
    assert.ok(t.off >= 65 && t.off <= 99 && t.def >= 65 && t.def <= 99);
    assert.ok(!names.has(t.name), `duplicate team name: ${t.name}`);
    names.add(t.name);
    nicks.add(t.nick);
    confCounts.set(t.conf, (confCounts.get(t.conf) ?? 0) + 1);
  }
  assert.ok(nicks.size > 110, 'diverse flamingo-themed nicknames');
  assert.equal(Object.keys(FBS_CONFS).length, 11);
  for (const confId of Object.keys(FBS_CONFS)) assert.ok((confCounts.get(confId) ?? 0) >= 2, `conference ${confId} populated`);

  // Setup menu exposes all 136 teams for Home and Away pickers
  const homeList = SETUPS.flootball.list(SETUPS.flootball.start, 'home');
  const awayList = SETUPS.flootball.list(SETUPS.flootball.start, 'away');
  assert.equal(homeList.filter((r) => FBS_TEAMS[r[0]]).length, 136);
  assert.equal(awayList.filter((r) => FBS_TEAMS[r[0]]).length, 136);

  // Individual ratings on every bird in a live match
  const s = makeSim([0], { home: 'ore', away: 'osu' });
  assert.equal(s.clubs[0].id, 'ore');
  assert.equal(s.clubs[1].id, 'osu');
  for (const b of s.birds) {
    assert.ok(b.R && b.R.ovr >= 60 && b.R.ovr <= 99);
    assert.ok(b.R.spd >= 52 && b.R.thp >= 52 && b.R.cth >= 52 && b.R.pbk >= 52 && b.R.mcv >= 52);
  }
  const qbR = makeRatings('test', 'QB', 92, 0.8);
  const olR = makeRatings('test', 'C', 92, 0.8);
  assert.ok(qbR.thp > olR.thp && olR.pbk > qbR.pbk, 'position archetypes differentiate ratings');
  assert.match(topRatings(qbR, 'QB', true), /\d+ THP · \d+ THA/);
});

test('sprint has 2x stamina, strong speed boost, and coasting momentum carryover when stamina runs out', () => {
  assert.ok(flootball.sprint.secs >= 9.0, `sprint secs ${flootball.sprint.secs} should be ~2x original 4.8s`);
  assert.ok(flootball.sprint.more >= 0.35, `sprint boost ${flootball.sprint.more} should feel impactful`);
  assert.ok(flootball.sprint.coast >= 1.2, `sprint coast ${flootball.sprint.coast} carries momentum`);

  const s = makeSim([0]);
  const b = s.birds[0];
  b.wind = 0.03; b.zip = 1; b.blown = false;
  // Drain the last bit of stamina while running full speed
  for (let i = 0; i < 45 && !b.blown; i++) s.pace(b, { run: true }, 1, 1 / 60);
  assert.equal(b.blown, true, 'stamina depleted marks bird blown');
  assert.ok(b.zip > 0.75, `momentum carries over after depletion (zip=${b.zip.toFixed(2)})`);
  // After 0.6s of continued running, still coasting smoothly above 0.35
  for (let i = 0; i < 36; i++) s.pace(b, { run: true }, 1, 1 / 60);
  assert.ok(b.zip > 0.35 && b.zip < 0.85, `gradual coast decay (zip=${b.zip.toFixed(2)})`);
  // Stopping drops zip crisply
  for (let i = 0; i < 18; i++) s.pace(b, { run: false }, 0, 1 / 60);
  assert.ok(b.zip < 0.05, `stopping drops zip fast (zip=${b.zip.toFixed(2)})`);
});

test('penalties can be accepted or declined by the user in both rules and live dead-ball prompt', () => {
  const R = Object.assign(newGame({ secs: 300 }), { mode: 'play', off: 0, at: 40, down: 2, line: 50, run: true });
  const P = { kind: 'run', by: 0, last: 0, at: 58, fouls: [{ type: 'offside', by: 1, at: 40, bird: 12 }] };
  const pre = previewFoul(R, P);
  assert.ok(pre && pre.hurt === 0);
  assert.equal(pre.autoTake, false, '18-yard gain beats 5-yard offside by default');

  // Force accept vs force decline
  const Racc = structuredClone(R), Rdec = structuredClone(R);
  settle(Racc, structuredClone(P), { take: true });
  settle(Rdec, structuredClone(P), { take: false });
  assert.equal(Racc.at, 45, 'accepting offside moves ball to 45');
  assert.equal(Rdec.at, 58, 'declining offside keeps 18-yard gain at 58');

  // Live dead-ball prompt responds to jump (Accept) and circle (Decline)
  const runPrompt = (btn) => {
    const s = makeSim([0]);
    s.phase = 'play'; s.play = 'dead'; s.t = 0.56;
    Object.assign(s.g, { mode: 'play', off: 0, at: 40, down: 2, line: 50, run: true });
    s.P = { id: 'sweep', kind: 'run', by: 0, last: 0, at: 58, fouls: [{ type: 'offside', by: 1, at: 40, bird: 12 }], settled: false };
    s.step([none]); clean(s);
    assert.ok(s.pen, 'penalty prompt opens for human captain');
    for (let i = 0; i < 4; i++) { s.step([{ ...none, [btn]: true }]); clean(s); }
    assert.equal(s.pen, null, 'penalty prompt closes after choice');
    return s.g.at;
  };
  assert.equal(runPrompt('jump'), 45, 'tapping X accepts penalty');
  assert.equal(runPrompt('circle'), 58, 'tapping O declines penalty');
});

test('CPU gives extra pre-snap time for defensive adjustments normally, snaps fast in crunch time, and offense can run hurry-up', () => {
  const s = makeSim([0]);
  // Force CPU offense vs Human defense on normal play vs crunch time
  const measureWait = (q, clock, goals) => {
    s.phase = 'play'; s.play = 'call'; s.t = 0.6; s.ask = 0;
    Object.assign(s.g, { q, clock, goals: [...goals], mode: 'play', off: 1, at: 35, down: 1, line: 45, run: true, ot: 0 });
    s.pick[0].ok = true; s.pick[1].ok = true;
    const passId = Object.keys(PLAYS).find((k) => PLAYS[k].type === 'pass');
    const covId = Object.keys(COVERS)[0];
    s.pick[1].list = [passId]; s.pick[1].i = 0;
    s.pick[0].list = [covId]; s.pick[0].i = 0;
    s.step([none]); clean(s);
    assert.equal(s.play, 'set');
    return s.wait;
  };
  const normalWait = measureWait(1, 240, [7, 7]);
  const crunchWait = measureWait(4, 75, [14, 10]);
  assert.ok(normalWait >= 3.5, `normal CPU pre-snap wait (${normalWait.toFixed(2)}s) gives time for adjustments`);
  assert.ok(crunchWait <= 1.7, `crunch-time CPU pre-snap wait (${crunchWait.toFixed(2)}s) is fast`);

  // Hurry-up / No-huddle: tapping Triangle during dead ball on offense skips play-call straight to set
  const s2 = makeSim([0]);
  s2.phase = 'play'; s2.play = 'dead'; s2.t = 0.8; s2.stay = 2.0;
  Object.assign(s2.g, { mode: 'play', off: 0, at: 45, down: 2, line: 50, run: true, clock: 120 });
  const passId2 = Object.keys(PLAYS).find((k) => PLAYS[k].type === 'pass');
  const covId2 = Object.keys(COVERS)[0];
  s2.P = { id: passId2, kind: 'pass', by: 0, last: 0, at: 45, fouls: [], settled: true, wasOff: 0, stop: false, score: false, flag: false };
  s2.pick[0].list = [passId2]; s2.pick[0].i = 0;
  s2.pick[1].list = [covId2]; s2.pick[1].i = 0;
  assert.ok(captain(s2, 0), 'human is offensive captain');
  for (let i = 0; i < 3; i++) { s2.step([{ ...none, tri: true }]); clean(s2); }
  assert.equal(s2.play, 'set', 'hurry-up skips play-call huddle straight to set');
  assert.equal(s2.hurry, true, 'hurry-up flag active');
});

test('stadium and helmet visuals avoid wavy ground, psychedelic floaters, and Z-fighting flicker', () => {
  const setSrc = readFileSync(new URL('../src/party/flootSet.js', import.meta.url), 'utf8');
  const sesSrc = readFileSync(new URL('../src/party/PartySession.js', import.meta.url), 'utf8');
  assert.ok(!setSrc.includes('calmLand('), 'no wavy calmLand ground around sidelines');
  assert.ok(!setSrc.includes('floaters('), 'no psychedelic floaters outside stands');
  assert.ok(setSrc.includes('polygonOffset: true'), 'field layers use polygonOffset to prevent Z-fighting');
  assert.ok(setSrc.includes('THREE.FrontSide'), 'helmet uses FrontSide to prevent shell/head Z-fighting');
  assert.ok(sesSrc.includes('shadow.normalBias'), 'directional sun light sets shadow.normalBias to prevent model shadow acne');
});
