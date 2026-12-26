import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/game/Campaign.js';
import { CAMPAIGN, UPGRADES, BIOMES, COSMETICS, AI_DATA } from '../src/core/data.js';
import { PIECES, buff, oldWorth } from '../src/core/parts.js';
import { ATTRIBUTES, gains, percent } from '../src/game/attributes.js';
import { createFlock } from '../src/game/flock.js';
import { newSave, normalise, exportSave, importSave, SaveStore, toggleFavorite, statKeys } from '../src/game/Save.js';
import { buildTuning } from '../src/sim/tuning.js';

test('data is consistent: 10 leagues, 10 tiers, cups of 3 to 5 races, valid biomes and archetypes', () => {
  assert.equal(CAMPAIGN.leagues.length, 10); const ids = new Set(); let races = 0;
  for (const l of CAMPAIGN.leagues) {
    assert.deepEqual(l.events.map((e) => e.type), ['cup', 'cup', 'cup', 'drift', 'elimination', 'rally', ...(C.LEAGUES.indexOf(l) > 4 ? ['tour'] : []), 'boss']); assert.ok(l.field >= 8 && l.field <= 12);
    for (const e of l.events) { assert.ok(!ids.has(e.id)); ids.add(e.id); for (const r of e.type === 'tour' ? [] : e.races ?? [e]) { assert.ok(BIOMES[r.biome], e.id); races++; } if (e.races) assert.ok(e.races.length >= 3 && e.races.length <= 5); if (e.rival) assert.ok(AI_DATA.archetypes[e.rival.arch]); if (e.type === 'drift') assert.ok(e.target > 0); }
  }
  console.log(`  ${races} campaign races`);
  for (const k of statKeys) assert.equal(PIECES[k].length, 5); assert.deepEqual(statKeys, ['engine', 'grip', 'aero', 'boost', 'balance']); assert.equal(statKeys.length * C.TIERS, 250); assert.equal(C.FULL_GARAGE, 1212500, 'everything costs what it did when there were 25 upgrades'); assert.ok(UPGRADES.costs.every((c, i, L) => !i || c > L[i - 1]));
  assert.deepEqual(Object.values(COSMETICS.items).map((l) => l.length), [80, 60, 40, 50, 40, 50]); for (const l of Object.values(COSMETICS.items)) assert.equal(new Set(l.map((c) => c.id)).size, l.length);
});

test('every upgrade tier improves the bird', () => {
  const at = (n) => buildTuning(C.modsFor(Object.fromEntries(statKeys.map((k) => [k, n]))));
  for (let n = 1; n <= C.TIERS; n++) { const a = at(n - 1), b = at(n); for (const k of ['vMax', 'accelMul', 'grip', 'driftGrip', 'offroad', 'downforce', 'wingDrag', 'tankMax', 'driftChargeRate', 'boostMul']) assert.ok(b[k] > a[k], k); for (const k of ['roughness', 'landingLoss', 'glideGravity']) assert.ok(b[k] < a[k], k); assert.ok(b.dragK > 0 && b.roughness > 0); }
});

test('shop: cannot overspend, exceed fifty levels, or wear locked gear', () => {
  const s = newSave(), p = s.players[0]; assert.equal(C.buyUpgrade(p, 'engine'), false);
  p.bucks = 1e6; for (let i = 0; i < 60; i++) C.buyUpgrade(p, 'engine'); assert.equal(p.upgrades.engine, 50); assert.equal(p.bucks, 1e6 - UPGRADES.costs.reduce((a, b) => a + b));
  assert.equal(C.chooseCosmetic(p, 'dance', 'wave'), 'locked'); p.xp = 1e6; p.sequins = 1e6; assert.equal(C.chooseCosmetic(p, 'dance', 'wave'), 'bought'); const b = p.sequins; C.chooseCosmetic(p, 'dance', 'hop'); assert.equal(C.chooseCosmetic(p, 'dance', 'wave'), 'equipped'); assert.equal(p.sequins, b);
  for (const [slot, list] of Object.entries(COSMETICS.items)) assert.equal(list[0].price, 0, slot);
});

test('unlock chain: boss needs two cup podiums, next league needs the boss', () => {
  const s = newSave(); assert.equal(C.eventOpen(s, 'pond-boss'), false); assert.equal(C.leagueOpen(s, 1), false);
  s.events['pond-cup1'] = { runs: 1, best: 3 }; s.events['pond-cup2'] = { runs: 1, best: 4 }; assert.equal(C.eventOpen(s, 'pond-boss'), false);
  s.events['pond-cup2'].best = 2; assert.equal(C.eventOpen(s, 'pond-boss'), true); s.events['pond-boss'] = { runs: 1, best: 1, won: true }; assert.equal(C.leagueOpen(s, 1), true); assert.equal(C.leagueOpen(s, 2), false);
});

test('co-op pools points for the squad; versus keeps them apart', () => {
  const s = newSave(); s.players[0].earned = 1000; C.addPlayer(s); assert.equal(s.players[1].bucks, 0, 'never unasked'); s.players[0].xp = 5000; assert.equal(C.lift(s.players[1], s.players[0]), 1000); assert.equal(s.players[1].earned, 1000); assert.equal(C.playerLevel(s.players[1]), C.playerLevel(s.players[0])); assert.equal(C.lift(s.players[1], s.players[0]), 0, 'paid once'); assert.equal(s.players[1].bucks, 1000);
  C.startEvent(s, 'pond-cup1'); s.active.points = { P1: 10, P2: 8, A0: 15, A1: 1, A2: 12 };
  assert.deepEqual(C.standings(s).map((x) => x.key), ['A0', 'A2', 'P1', 'P2', 'A1']); s.team = 'coop'; const t = C.standings(s); assert.equal(t[0].name, 'Flamingo Squad'); assert.equal(t[0].points, 18); assert.equal(t.length, 3);
});

test('four players: every event has room, rivals make way, co-op rivals team up in fours', () => {
  const s = newSave(); for (let i = 0; i < 5; i++) C.addPlayer(s); assert.equal(s.crew, 4); assert.equal(new Set(s.players.map((p) => p.look.palette)).size, 4);
  for (const L of C.LEAGUES) for (const ev of L.events) {
    C.startEvent(s, ev.id); const { entrants } = C.currentRace(s), size = ev.type === 'boss' ? 5 : ev.type === 'drift' ? 4 : ev.field ?? L.field;
    assert.equal(entrants.length, size, ev.id); assert.deepEqual(entrants.filter((e) => e.human >= 0).map((e) => e.key), ['P1', 'P2', 'P3', 'P4']); assert.equal(new Set(entrants.map((e) => e.key)).size, size);
  }
  C.startEvent(s, 'pond-cup1'); C.dropPlayer(s); C.dropPlayer(s); C.dropPlayer(s); C.dropPlayer(s); assert.equal(s.crew, 1); assert.equal(C.currentRace(s).entrants.length, 8, 'rivals fill the empty places');
  s.crew = 4; s.team = 'coop'; s.active.points = { P1: 1, P2: 2, P3: 3, P4: 4, A0: 5, A1: 6, A2: 7, A3: 8 }; assert.deepEqual(C.standings(s).map((x) => x.points), [26, 10]);
});

test('two-player saves from before four-player still load', () => {
  const old = JSON.parse(JSON.stringify(newSave())); delete old.crew; old.players.length = 2; old.players[1].bucks = 55; old.p2 = true;
  const s = normalise(old); assert.equal(s.crew, 2); assert.equal(s.players.length, 4); assert.equal(s.players[1].bucks, 55); assert.equal(normalise({ ...old, p2: false }).crew, 1); assert.equal(normalise({ ...old, crew: 99 }).crew, 4);
});

test('saves survive storage, export, corruption and hostile input', () => {
  const m = new Map(), st = new SaveStore({ getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k) }), s = newSave();
  s.players[0].name = 'Zoë 🦩'; s.players[0].bucks = 77; C.startEvent(s, 'pond-cup1'); toggleFavorite(s, 'SALT/A'); assert.ok(st.write(0, s)); assert.deepEqual(st.load(0), s); assert.deepEqual(importSave(exportSave(s)), s);
  m.set('flamingo-gp/save/1', '{oops'); assert.equal(st.load(1), null); assert.equal(st.load(2), null); assert.equal(importSave('nonsense'), null); assert.equal(normalise({ version: 99, players: [] }), null);
  const bad = normalise({ version: 1, players: [{ bucks: -5, xp: 'x', upgrades: { engine: 99, grip: -3, aero: 'x' }, look: { palette: 'hax' } }] }); assert.equal(bad.players[0].bucks, 0); assert.deepEqual(bad.players[0].upgrades, { engine: 50, grip: 0, aero: 0, boost: 0, balance: 0 }); assert.equal(bad.players[0].look.palette, 'pink');
});

test('each upgrade helps on its own, at every level, and lifts everything its pieces stand for', () => {
  const base = { up: ['vMax', 'accelMul', 'grip', 'driftGrip', 'offroad', 'downforce', 'wingDrag', 'tankMax', 'driftChargeRate', 'boostMul', 'yawRate', 'slideRetain', 'brake', 'nitroMul', 'driftYawMax'], down: ['roughness', 'landingLoss', 'glideGravity', 'shiftTime', 'minRadius', 'driftMinSpeed', 'draftTime', 'draftDrag', 'nitroBurn', 'gravity'] };
  for (const k of statKeys) for (let n = 1; n <= C.TIERS; n++) { const a = buildTuning(C.modsFor({ [k]: n - 1 })), b = buildTuning(C.modsFor({ [k]: n })); assert.ok(base.up.some((s) => b[s] > a[s]) || base.down.some((s) => b[s] < a[s]), k); for (const q of PIECES[k]) for (const s of Object.keys(UPGRADES.pieces[q].perLevel)) if (n <= 25) assert.notEqual(b[s], a[s], `${k} ${n} leaves out ${s}`); assert.ok(base.up.every((s) => b[s] >= a[s]) && base.down.every((s) => b[s] <= a[s]), `${k} makes something worse`); }
  const full = buildTuning(C.modsFor(Object.fromEntries(statKeys.map((k) => [k, C.TIERS])))); for (const [k, v] of Object.entries(full)) if (typeof v === 'number') assert.ok(Number.isFinite(v) && v >= -1e-9, k); assert.ok(full.slideRetain < 1 && full.vMax < 67);
});

test('rivals shop with a budget that follows the player, at the same prices', () => {
  const s = newSave(), p = s.players[0], full = Object.fromEntries(statKeys.map((k) => [k, C.TIERS]));
  for (const budget of [0, 900, 12000, 60000, 1e7]) for (const a of Object.values(AI_DATA.archetypes)) { const b = C.buildFor(budget, a.build); assert.ok(C.garageValue(b) <= budget); assert.ok(statKeys.every((k) => b[k] >= 0 && b[k] <= C.TIERS)); }
  assert.deepEqual(C.buildFor(1e7), full); assert.equal(C.garageValue(full), C.FULL_GARAGE); assert.ok(C.buildFor(30000, AI_DATA.archetypes.demon.build).engine > C.buildFor(30000, AI_DATA.archetypes.drifter.build).engine);
  for (let li = 0; li < C.LEAGUES.length; li++) { p.upgrades = C.buildFor(0); const low = C.rivalBudget(li, [p]); p.upgrades = { ...full }; const high = C.rivalBudget(li, [p]); assert.ok(high > low, `league ${li + 1}`); assert.ok(high < C.FULL_GARAGE, 'a full garage always stays ahead of the field'); if (li) assert.ok(high > C.rivalBudget(li - 1, [p])); }
  // Bought mid-cup: an edge until the next event, then the field answers.
  p.upgrades = C.buildFor(0); C.startEvent(s, 'world-cup1'); const worth = () => C.currentRace(s).entrants.filter((e) => e.human < 0).reduce((n, e) => n + C.garageValue(e.look.gear), 0), before = worth(); p.upgrades = { ...full }; assert.equal(worth(), before); C.startEvent(s, 'world-cup1'); assert.ok(worth() > before * 2);
  const e = C.currentRace(s).entrants[0]; assert.deepEqual(e.mods, C.modsFor(e.look.gear), 'the gear you see is the gear they have');
});

test('whatever was paid for the 25 old upgrades comes back, once, and nothing else of the save changes', () => {
  const old = JSON.parse(JSON.stringify(newSave())); old.players[0].upgrades = { legs: 5, feet: 4, wings: 3, diet: 2, knees: 1 }; old.players[0].owned = ['eyewear:hearts', 'dance:wave']; old.players[0].look.eyewear = 'hearts';
  old.active = { id: 'marsh-cup1', run: 1, race: 1, field: Array.from({ length: 7 }, (_, i) => ({ key: `A${i}`, name: `R ${i}`, arch: 'demon', color: '#fff', corner: 0.7, pace: 0.9, level: 1.2, shoes: 2, eyewear: 4 })), points: { P1: 15 } };
  old.players[0].bucks = 40; old.players[0].earned = 999; const s = normalise(old), p = s.players[0], owed = 13300 + 7300 + 3700 + 1600 + 500; assert.equal(oldWorth(old.players[0].upgrades), owed); assert.equal(p.bucks, 40 + owed); assert.equal(p.refund, owed); assert.equal(p.earned, 999, 'a refund is not a wage'); assert.ok(Object.values(p.upgrades).every((n) => n === 0));
  C.buyUpgrade(p, 'grip'); const again = normalise(JSON.parse(JSON.stringify(s))); assert.equal(again.players[0].bucks, p.bucks, 'only once'); assert.equal(again.players[0].upgrades.grip, 1); assert.equal(s.players[1].refund, undefined); assert.equal(s.players[0].look.eyewear, 'hearts'); assert.deepEqual(s.players[0].owned, ['eyewear:hearts', 'dance:wave']);
  const r = C.currentRace(s); assert.equal(r.entrants.length, 8); for (const x of r.entrants) buildTuning(x.mods);
});

test('a full old garage is worth a full new one, on the list of flamingos too', () => {
  const full = Object.fromEntries(Object.keys(UPGRADES.pieces).map((k) => [k, 10])); assert.equal(oldWorth(full), C.FULL_GARAGE); assert.equal(oldWorth({ legs: 99, x: 3, heart: 'a' }), 83300); assert.equal(oldWorth(null), 0);
  const m = new Map(), st = { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }, bird = { ...JSON.parse(JSON.stringify(newSave().players[0])), id: 'abcdefgh1', name: 'Jeans', upgrades: full }; m.set('flamingo-gp/flock', JSON.stringify({ version: 1, birds: [{ at: 5, player: bird }] }));
  const save = normalise({ ...JSON.parse(JSON.stringify(newSave())), updated: 9, players: [bird] }), F = createFlock(st); F.take(save); assert.equal(F.size, 1); assert.equal(F.get('abcdefgh1').bucks, C.FULL_GARAGE); assert.equal(save.players[0].bucks, C.FULL_GARAGE); for (let i = 0; i < 50; i++) assert.ok(C.buyUpgrade(save.players[0], 'aero')); F.keep(save); assert.equal(createFlock(st).get('abcdefgh1').bucks, C.FULL_GARAGE - 242500);
});
test('what a level gives is written out, and it is what the race gets', () => {
  const levels = { engine: 12, grip: 0, aero: 30, boost: 49, balance: 50 }; for (const k of statKeys) { const L = gains(levels, k), top = levels[k] === 50; assert.ok(L.length >= 3, k); for (const a of L) { assert.ok(top ? a.next === a.now : a.next > a.now, `${k} ${a.name}`); assert.ok(a.full >= a.next - 1e-9 && a.now >= -1e-9); assert.match(percent(a.now), /^(0%|\+\d+\.\d%)$/); } }
  const v = gains(levels, 'engine').find((a) => a.name === 'Top speed'); assert.ok(Math.abs(buildTuning(C.modsFor({ ...levels, engine: 13 })).vMax / 48 - 1 - v.next) < 1e-9); const seen = new Set(statKeys.flatMap((k) => gains({ ...levels, balance: 26 }, k).map((a) => a.name))); for (const [n] of ATTRIBUTES) assert.ok(seen.has(n), `${n} belongs to no upgrade`);
});
test('upgrades train the body a little at every level and add nothing to it', () => {
  const at = (n) => Object.fromEntries(statKeys.map((k) => [k, n])); assert.equal(buff(undefined), 0); assert.equal(buff({}), 0); assert.equal(buff(at(50)), 1); assert.equal(buff({ engine: 'x', grip: 999 }), buff({ grip: 50 })); for (let n = 1; n <= 50; n++) assert.ok(buff(at(n)) > buff(at(n - 1)));
});
test('sequins: what pays bucks pays them too, looks cost only them, and upgrades never do', () => {
  assert.equal(C.sequinsFor(200, 'race'), 100); assert.equal(C.sequinsFor(200, 'party'), 200); assert.equal(C.sequinsFor(200, 'trade'), 0); assert.equal(C.sequinsFor(-40, 'fun'), 0);
  const p = newSave().players[0], hat = COSMETICS.items.palette.find((c) => c.price && c.level === 1); p.bucks = 50000; assert.equal(C.chooseCosmetic(p, 'palette', hat.id), 'poor'); C.earn(p, 0, hat.price); assert.equal(C.chooseCosmetic(p, 'palette', hat.id), 'bought'); assert.equal(p.sequins, 0); assert.equal(p.bucks, 50000); p.sequins = 9; assert.ok(C.buyUpgrade(p, 'engine')); assert.equal(p.sequins, 9); assert.ok(p.bucks < 50000);
});
test('a save from before there were sequins gets as many as it has bucks, once, and loses nothing', () => {
  const s = JSON.parse(JSON.stringify(newSave())), q = s.players[0]; Object.assign(q, { bucks: 7000, refund: 3000 }); q.owned.push('hat:x'); delete q.sequins; const a = normalise(s).players[0]; assert.equal(a.bucks, 7000); assert.equal(a.sequins, 4000); assert.ok(a.owned.includes('hat:x')); a.sequins = 0; a.bucks = 9000; assert.equal(normalise(JSON.parse(JSON.stringify({ ...s, players: [a] }))).players[0].sequins, 0);
});
test('rivals sharpen when you win by a distance and ease off when you do not', () => {
  const up = C.heatAfter(0.4, { rank: 1, margin: 0.4 }); assert.ok(up > 0.5); assert.ok(C.heatAfter(0.4, { rank: 1, margin: 0.01 }) < up); assert.equal(C.heatAfter(0.4, { rank: 2, margin: -0.02 }), 0.4); assert.ok(C.heatAfter(0.4, { rank: 7, margin: -0.2 }) < 0.33); assert.equal(C.heatAfter(C.HARDEST - 0.03, { rank: 1, margin: 1 }), C.HARDEST); assert.equal(C.heatAfter(C.EASIEST + 0.05, { rank: 8, margin: -1 }), C.EASIEST);
  for (let li = 0; li < C.LEAGUES.length; li++) { const a = C.levelFor(li, 0), b = C.levelFor(li, 1); assert.ok(b.corner > a.corner && b.pace > a.pace && b.drift >= a.drift && b.reaction < a.reaction && b.wobble < a.wobble, `league ${li + 1}`); if (li) assert.ok(C.levelFor(li, 0.5).corner > C.levelFor(li - 1, 0.5).corner); }
  const s = newSave(), p = s.players[0], worth = () => C.currentRace(s).entrants.filter((e) => e.human < 0).reduce((n, e, _, all) => n + C.garageValue(e.look.gear) / all.length, 0); p.upgrades = C.buildFor(12000); s.heat = 0; C.startEvent(s, 'pond-cup1'); const cool = worth(); s.heat = 1; C.startEvent(s, 'pond-cup1'); assert.ok(worth() > cool * 1.3); assert.ok(worth() > 12000 * 0.55, 'rivals keep up with your garage'); p.upgrades = Object.fromEntries(statKeys.map((k) => [k, C.TIERS])); C.startEvent(s, 'apex-cup1'); assert.ok(worth() < C.FULL_GARAGE);
});
test('bosses: Greg has the smallest edge, each one after him a bigger one, and losing makes a boss easier to catch', () => {
  const s = newSave(), rows = C.LEAGUES.map((L, li) => { s.heat = 0.7; return C.levelFor(li, C.bossHeat(s, li)); }); for (let i = 1; i < rows.length; i++) assert.ok(rows[i].corner > rows[i - 1].corner && rows[i].pace > rows[i - 1].pace, `boss ${i + 1}`);
  for (const [li, L] of C.LEAGUES.entries()) { const id = L.events.at(-1).id, one = newSave(); one.players[0].upgrades = C.buildFor(20000 + li * 20000); const fitted = C.garageValue(one.players[0].upgrades), gear = () => { C.startEvent(one, id); return C.garageValue(C.currentRace(one).entrants[0].look.gear); };
    one.heat = 0.7; const first = gear(), h = C.bossHeat(one, li); assert.ok(first > fitted * 0.85, `${id}: ${first} of ${fitted}`); one.events[id] = { runs: 2, best: 2 }; assert.ok(C.bossHeat(one, li) < h - 0.3); assert.ok(gear() < first); one.events[id] = { runs: 3, best: 1, won: true }; assert.equal(C.bossHeat(one, li), h, 'a rematch is at full strength'); }
});
test('heat is saved, and an older save starts from how its campaign has gone', () => {
  const copy = (x) => JSON.parse(JSON.stringify(x)), s = newSave(); assert.equal(normalise(copy(s)).heat, 0.25); s.heat = 0.83; assert.equal(normalise(copy(s)).heat, 0.83); assert.equal(normalise({ ...copy(s), heat: 9 }).heat, C.HARDEST);
  const old = copy(s); delete old.heat; assert.equal(normalise(old).heat, 0.25); old.events = { 'pond-cup1': { runs: 1, best: 1 }, 'pond-cup2': { runs: 1, best: 1 }, 'pond-boss': { runs: 1, best: 1, won: true } }; assert.equal(normalise(old).heat, 0.7); old.events['pond-cup2'].best = 3; assert.ok(normalise(old).heat < 0.7);
});

test('difficulty: Adaptive follows the results, every other level stays put, and each one is harder than the last', () => {
  const s = newSave(), copy = (x) => normalise(JSON.parse(JSON.stringify(x))); assert.equal(C.levelOf(s), 'adaptive'); assert.equal(copy({ ...s, level: 'nonsense' }).level, 'adaptive'); const old = JSON.parse(JSON.stringify(s)); delete old.level; assert.equal(normalise(old).level, 'adaptive', 'a save from before goes on as it was');
  s.players[0].upgrades = C.buildFor(12000); s.heat = 0.5; const worth = () => C.currentRace(s).entrants.filter((e) => e.human < 0).reduce((n, e, _, all) => n + C.garageValue(e.look.gear) / all.length, 0); C.startEvent(s, 'pond-cup1'); let heat = -9, gear = 0, boss = -9;
  for (const id of ['mellow', 'easy', 'groovy', 'wild', 'far']) { assert.ok(C.setLevel(s, id)); assert.equal(copy(s).level, id); assert.ok(C.heatOf(s) > heat && worth() > gear && C.bossHeat(s, 0) >= boss, id); heat = C.heatOf(s); gear = worth(); boss = C.bossHeat(s, 0); s.events['pond-boss'] = { runs: 5, best: 2 }; assert.equal(C.bossHeat(s, 0), boss, 'no mercy that nobody asked for'); s.events = {}; assert.equal(s.heat, 0.5, 'what Adaptive had learned is kept'); }
  assert.ok(!C.setLevel(s, 'nonsense') && !C.setLevel(s, 'far')); C.setLevel(s, 'adaptive'); assert.equal(C.heatOf(s), 0.5);
});
test('a race moves the rivals on Adaptive and on nothing else', () => { for (const id of ['adaptive', 'groovy']) { const s = newSave(); s.level = id; C.startEvent(s, 'pond-cup1'); const race = C.currentRace(s), sim = { mode: 'circuit', laps: 3, track: { code: race.code }, racers: [], ranked: [] }, mk = (e, i) => ({ ...e, id: i, rank: i + 1, finished: true, out: false, finishTime: 100 + i * 20, lapTimes: [33, 33, 34 + i], bestRank: 1, overtakes: 0, points: 0, stats: { driftScore: 0, driftDist: 0, wallHits: 0, resets: 0, topSpeed: 40 }, dist: 0 }); const L = [race.entrants.find((e) => e.human >= 0), ...race.entrants.filter((e) => e.human < 0)].map(mk); sim.racers = sim.ranked = L; sim.humans = () => L.filter((r) => r.human >= 0); const was = s.heat; C.finishRace(s, sim); assert.equal(s.heat > was, id === 'adaptive', `${id}: ${was} ${s.heat}`); } });
