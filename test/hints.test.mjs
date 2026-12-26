// Pep's hints: she sees what really happened, names an upgrade that really helps, and does not repeat herself.
import test from 'node:test';
import assert from 'node:assert/strict';
import { RaceSim, trackFromCode, field, STEP } from './helpers.mjs';
import { AIDriver } from '../src/sim/AIDriver.js';
import { AI_DATA, UPGRADES } from '../src/core/data.js';
import { GAP, RaceWatch, WATCH, choose, cleanPep, newPep, record, strong, tipFor, told } from '../src/game/hints.js';
import { newSave, normalise } from '../src/game/Save.js';
import { modsFor, upgradeCost } from '../src/game/Campaign.js';
import { buildTuning } from '../src/sim/tuning.js';
import { pepLines, smallPrint, waysOf } from '../src/story/pepTalk.js';
import { createPep } from '../src/ui/pep.js';

const player = (o = {}) => Object.assign(newSave().players[0], { bucks: 1e6 }, o), money = (n) => `${n} SB`;
const fake = () => { const r = { id: 0, human: 0, rank: 3, drift: { mode: 'none' }, tank: 0.5, T: { tankMax: 1 }, surface: 'asphalt', grounded: true, airTime: 0, slope: 0, s: 0 }; return [r, new RaceWatch({ phase: 'racing', racers: [r], track: { sample: () => ({ kappa: 0 }) } })]; };
test('she tells a wall in a drift from a wall in a bend, and a pass on a hill from one after a mistake', () => {
  const [r, W] = fake(), go = (ev = [], dt = 0.1) => W.frame([ev], dt); for (let i = 0; i < 100; i++) go();
  for (let i = 0; i < 3; i++) { r.drift.mode = 'drift'; go([{ type: 'driftStart' }]); r.drift.mode = 'none'; go([{ type: 'wall', force: 0.9 }, { type: 'driftEnd', tier: 0 }]); } assert.equal(W.now(0, newPep()), 'driftWall'); go([{ type: 'wall', force: 0.2 }]); go([{ type: 'wall', force: 0.8 }]);
  r.slope = 0.1; r.rank = 4; go(); for (let i = 0; i < 40; i++) go(); r.rank = 5; go(); r.slope = 0; r.rank = 6; go(); const n = W.sum(0); assert.equal(n.driftWall, 3); assert.equal(n.wide, 1); assert.equal(n.crash, 1); assert.equal(n.hill, 1, 'the pass right after the wall does not count'); assert.equal(n.straight, 1); assert.equal(n.short, undefined, 'a wall ended those drifts'); assert.equal(W.sum(0), null, 'once per race');
});
test('a whole race can be watched', () => {
  const F = field('SALT/PEP', 2, 5); F[0].human = 0; const s = new RaceSim(trackFromCode('SALT/PEP'), F, { laps: 1 }), feet = new AIDriver(AI_DATA.archetypes.technical, AI_DATA.leagues[1], 'x'), W = new RaceWatch(s); while (s.phase !== 'done' && s.time < 300) { s.step(s.phase === 'countdown' ? [] : [feet.control(s.racers.find((r) => r.human === 0), s, STEP)]); W.see(s.racers.map((r) => r.events.splice(0)), STEP); }
  const n = W.sum(0); assert.ok(n && Object.entries(n).every(([k, v]) => WATCH[k] && Number.isFinite(v) && v > 0)); assert.ok(!Object.hasOwn(n, 'nodrift'));
});
test('every upgrade she names changes the thing she names it for', () => {
  const none = Object.fromEntries(Object.keys(UPGRADES.stats).map((k) => [k, 0])), T0 = buildTuning(modsFor(none)), up = (part) => buildTuning(modsFor({ ...none, [part]: 3 }));
  const more = { driftWall: ['driftGrip'], wide: ['grip', 'downforce'], crash: ['brake', 'wingDrag'], snow: ['offroad'], straight: ['vMax'], start: ['accelMul'], short: ['driftChargeRate'], pads: ['boostMul'] }, less = { stumble: ['landingLoss'], rough: ['roughness'], air: ['glideGravity'], draft: ['draftTime'] };
  for (const [k, W] of Object.entries(WATCH)) for (const part of W.parts) { const T = up(part); if (more[k]) assert.ok(more[k].some((q) => T[q] > T0[q]), `${k} ${part}`); else if (less[k]) assert.ok(less[k].some((q) => T[q] < T0[q]), `${k} ${part}`); else if (k === 'hill') assert.ok(T.gravity < T0.gravity || T.accelMul > T0.accelMul); else if (k === 'dry') assert.ok(T.nitroBurn < T0.nitroBurn || T.tankMax > T0.tankMax); else assert.fail(k); }
});
test('a pattern over several races brings her out more often, and she does not repeat herself', () => {
  const tips = (run, n = 24) => { const p = player(), L = []; for (let i = 0; i < n; i++) { record(p.pep, run); const t = choose(p, true); if (t) { L.push([i, t.key]); told(p, t); } } return L; };
  const clear = tips({ driftWall: 5, wide: 6, short: 9 }), faint = tips({ driftWall: 1.4 }), fine = tips({}); assert.ok(clear.length > faint.length * 1.4, `${clear.length} ${faint.length}`); assert.equal(fine.length, 0, 'nothing to say, nothing said'); assert.ok(clear.length <= 12); assert.ok(clear.some(([, k]) => k.startsWith('driftWall'))); for (const L of [clear, faint]) L.forEach(([i, k], j) => { const was = L.slice(0, j).filter((q) => q[1] === k).at(-1); if (was) assert.ok(i - was[0] >= GAP.same, k); });
});
test('she names something you can still buy, only where it counts, and says when it worked', () => {
  const p = player(); for (let i = 0; i < 3; i++) record(p.pep, { driftWall: 4 }); assert.ok(strong(p.pep, 'driftWall')); assert.equal(tipFor(p, 'driftWall', true).part, 'feet'); p.bucks = upgradeCost('skids', 0); assert.equal(tipFor(p, 'driftWall', true).part, 'skids', 'what the purse allows'); p.bucks = 0; assert.equal(tipFor(p, 'driftWall', true).part, 'feet');
  p.upgrades.feet = 10; assert.equal(tipFor(p, 'driftWall', true).part, 'skids'); p.upgrades.skids = 10; assert.equal(tipFor(p, 'driftWall', true).part, null); assert.equal(tipFor(p, 'pads', false), null); p.upgrades.skids = 0; assert.equal(tipFor(p, 'driftWall', false).part, null, 'a quick race gives everybody the same bird');
  const t = choose(p, true); told(p, t); assert.equal(p.pep.try.part, 'skids'); p.upgrades.skids = 1; for (let i = 0; i < 3; i++) record(p.pep, {}); const w = choose(p, true); assert.ok(w.worked); assert.equal(choose(p, true)?.worked, undefined, 'said once');
});
test('a save keeps what she knows, and old or broken ones are no trouble', () => {
  const s = newSave(); record(s.players[0].pep, { driftWall: 3, wide: 1 }); told(s.players[0], tipFor(s.players[0], 'driftWall', true)); const back = normalise(JSON.parse(JSON.stringify(s))); assert.deepEqual(back.players[0].pep, s.players[0].pep); for (let i = 0; i < 40; i++) record(s.players[0].pep, { snow: 6 }); assert.equal(s.players[0].pep.runs.length, 10); delete s.players[0].pep; assert.deepEqual(normalise(JSON.parse(JSON.stringify(s))).players[0].pep, newPep());
  for (const bad of [null, 7, [], { runs: [null, 'x', { driftWall: 'many', nope: 3 }], said: { '<b>/x': 1 }, try: { k: 'constructor', part: 'x' }, n: NaN }]) { const c = cleanPep(bad); assert.equal(c.n, 0); assert.ok(c.runs.every((r) => !Object.keys(r).length)); assert.deepEqual(c.said, {}); assert.equal(c.try, null); }
});
test('every tip has words that are on the list for recording', () => {
  const L = new Set(pepLines().map((l) => l[1])); for (const [k, W] of Object.entries(WATCH)) for (const part of [...W.parts, ...(W.good ? [] : [null])]) { const t = { k, part, races: 3, of: 5, cost: 500, level: 1 }, ways = waysOf(t); assert.ok(ways.length); for (const w of ways) { assert.ok(L.has(w), w); assert.ok(w.length < 130); } assert.doesNotMatch(smallPrint(t, money), /undefined|NaN|null/); }
});
test('she pops up in the race, waits for others to finish speaking, and says it only once', () => {
  const [r, W] = fake(), save = newSave(), said = [], audio = { lips: new Map([['radio', { on: true }]]), has: () => true, say: (id, o) => { said.push(id); o.then?.(3); return true; } }, hud = {}, settings = { pep: 'on' }, P = createPep({ save: () => save, settings, audio, hud, persist() {}, money, esc: (s) => s }), ses = { sim: W.sim, watch: W, ctx: 'campaign' };
  const run = (n) => { for (let i = 0; i < n; i++) { W.frame([[]], 0.1); P.tick(0.1, ses); } }; run(300); for (let i = 0; i < 4; i++) { r.drift.mode = 'drift'; W.frame([[]], 0.1); r.drift.mode = 'none'; W.frame([[{ type: 'wall', force: 0.4 }]], 0.1); }
  run(20); assert.equal(said.length, 0, 'somebody else is speaking'); audio.lips.clear(); run(400); assert.equal(said.length, 1); assert.match(hud.tips[0].text, /Webbed Feet|Drift Skids/); P.note(ses); assert.equal(save.players[0].pep.n, 1); P.note(ses); assert.equal(save.players[0].pep.n, 1); assert.equal(P.pick(ses, () => true), null, 'not again on the results');
  settings.pep = 'off'; for (let i = 0; i < 5; i++) record(save.players[0].pep, { wide: 9 }); assert.equal(P.pick(ses, () => true), null); settings.pep = 'after'; const tip = P.pick(ses, () => true); assert.ok(tip.part); assert.match(P.html(tip, (l) => l), /Webbed Feet|Wings/); P.tick(2, null); assert.equal(said.length, 2);
});
test('her voice can be switched off on its own: the cards still come, in the race and after it', () => {
  const [r, W] = fake(), save = newSave(), said = [], audio = { lips: new Map(), has: () => true, say: (id) => { said.push(id); return true; } }, hud = {}, settings = { pep: 'on', pepVoice: false }, P = createPep({ save: () => save, settings, audio, hud, persist() {}, money, esc: (s) => s }), ses = { sim: W.sim, watch: W, ctx: 'campaign' };
  const run = (n) => { for (let i = 0; i < n; i++) { W.frame([[]], 0.1); P.tick(0.1, ses); } }; run(300); for (let i = 0; i < 4; i++) { r.drift.mode = 'drift'; W.frame([[]], 0.1); r.drift.mode = 'none'; W.frame([[{ type: 'wall', force: 0.4 }]], 0.1); }
  run(400); assert.ok(hud.tips[0].text); assert.ok(hud.tips[0].time >= 6); for (let i = 0; i < 5; i++) record(save.players[0].pep, { wide: 9 }); assert.ok(P.pick(ses, () => true).text); P.tick(2, null); assert.equal(said.length, 0);
});
