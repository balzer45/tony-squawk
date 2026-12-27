import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/game/Campaign.js';
import * as Q from '../src/game/atlas.js';
import * as S from '../src/story/story.js';
import { BIOMES, COSMETICS, wareOf } from '../src/core/data.js';
import { newSave } from '../src/game/Save.js';
import { newStory } from '../src/story/state.js';
import { SCENES } from '../src/story/script.js';
import { ATLAS_AFTER, ATLAS_BEFORE, ATLAS_SCENES, ATLAS_WHY, atlasLines } from '../src/story/atlas.js';
import { RaceSim } from '../src/sim/RaceSim.js';
import { parseCode, formatCode, planTour, trackFromCode } from '../src/track/library.js';
import { HIGH, doorsFor, stampsOf } from '../src/track/quest.js';
import { Listener, Teller } from '../src/net/graph.js';
import { packOut, readOut } from '../src/net/crew.js';
import { festiveHat } from '../src/render/santa.js';

const over = (crew = 1) => { const s = newSave(); s.crew = crew; s.story = newStory(); for (const L of C.LEAGUES) for (const e of L.events) s.events[e.id] = { best: 1, won: true, runs: 1 }; return s; };
const pass = (s, e) => { s.events[e.id] = { best: 1, won: true, runs: 1 }; };
/** Run a race without steering anybody: put everybody where the test wants them. */
const simOf = (s, id) => { s.active = null; C.startEvent(s, id); const r = C.currentRace(s); return { r, sim: new RaceSim(trackFromCode(r.code), r.entrants, r.opts) }; };

test('twenty-one runs through all twenty-two worlds, never two alike in a row', () => {
  assert.equal(Q.ATLAS.events.length, 21); assert.equal(new Set(Q.ATLAS.events.map((e) => e.id)).size, 21); assert.deepEqual([...new Set(Q.ATLAS.events.flatMap((e) => e.via))].sort(), Object.keys(BIOMES).sort());
  for (const e of Q.ATLAS.events) { assert.ok(e.via.length >= 5 && e.via.length <= 7, e.id); assert.equal(new Set(e.via.map((b) => BIOMES[b].style)).size, e.via.length, `${e.id}: two worlds look alike`); assert.ok(ATLAS_WHY[e.id], e.id); if (e.need) assert.ok(e.need <= e.via.length * 3 - 3, e.id); assert.equal(C.findEvent(e.id).ev, e); }
  for (const L of C.LEAGUES) assert.ok(!L.events.some((e) => e.type === 'tour'), L.id);
});
test('a tour with a route of its own has a code, and the code finds the way back', () => {
  const via = ['salt', 'war', 'casino'], code = formatCode({ tour: true, seed: 'PINK-1', wild: 3, via }), p = parseCode(code); assert.deepEqual(p.via, via); assert.equal(formatCode(p), code); assert.deepEqual(planTour(p.seed, p.wild, p.via).map((q) => q.biome), via); assert.equal(parseCode('TOUR/PINK-1/ALL').via, undefined);
  const T = trackFromCode(code); assert.deepEqual(T.legs.map((t) => t.biome), via); assert.ok(parseCode('TOUR/X/BY-NOPE')); assert.equal(parseCode(`TOUR/X/BY-${Array(40).fill('SALT').join('-')}`).via.length, 7);
});
test('the quest waits for the end of the story, and then opens sheet by sheet', () => {
  const s = newSave(); s.story = newStory(); assert.ok(!Q.atlasOpen(s)); for (const e of Q.ATLAS.events) assert.ok(!C.eventOpen(s, e.id)); assert.equal(Q.nextRun(s), null);
  const o = over(); assert.ok(Q.atlasOpen(o)); Q.SHEETS.forEach((H, k) => { const [a, b, c, d] = H.events; assert.ok(Q.sheetOpen(o, k)); assert.ok(!Q.sheetOpen(o, k + 1)); for (const e of [a, b, c]) assert.ok(C.eventOpen(o, e.id)); assert.ok(!C.eventOpen(o, d.id)); assert.equal(Q.nextRun(o), a); pass(o, a); assert.equal(Q.nextRun(o), b); pass(o, c); assert.equal(Q.nextRun(o), d); assert.ok(C.eventOpen(o, d.id)); pass(o, d); });
  assert.equal(Q.nextRun(o), Q.FINAL); pass(o, Q.FINAL); assert.ok(Q.atlasDone(o)); assert.equal(Q.nextRun(o), null); assert.equal(S.nextStep(o).act, 'done');
});
test('whoever ran the old Grand Tours keeps them', () => {
  const s = over(); for (const id of ['motel-tour', 'front-tour', 'city-tour']) s.events[id] = { best: 2, runs: 1 }; assert.equal(Q.doneRuns(s), 3); assert.equal(Q.tried(s, 0), 1); assert.equal(Q.nextRun(s).id, 'atlas-1-stamps');
  const mid = newSave(); mid.story = newStory(); mid.active = { id: 'motel-tour', run: 1, race: 0, seed: 'OLD', points: {}, field: null }; assert.doesNotThrow(() => S.nextStep(mid)); assert.equal(C.findEvent('motel-tour').ev.kind, 'race');
});
test('golden stamps: three in every world, within reach, picked up once, for the whole flock', () => {
  const s = over(2), e = Q.SHEETS[0].events[1], { sim, r } = simOf(s, e.id), T = sim.track; assert.equal(r.opts.kind, 'stamps'); assert.equal(sim.stamps.length, e.via.length * 3); assert.deepEqual(sim.stamps, stampsOf(T));
  for (const q of sim.stamps) { const t = T.legs[q.leg], c = t.sample(q.s); assert.ok(Math.abs(q.d) < c.half - 0.5); assert.ok(q.s > 60 && q.s < t.goal - 60); assert.ok(Math.abs(q.y - HIGH - t.heightAt(q.s, q.d)) < 1e-6); }
  sim.time = 1; sim.phase = 'racing'; const [a, b] = sim.humans(), foe = sim.racers.find((x) => x.human < 0), put = (o, q) => Object.assign(o, { leg: q.leg, s: q.s, d: q.d, x: q.x, y: q.y - HIGH, z: q.z, warp: 0 }); put(foe, sim.stamps[1]); put(a, sim.stamps[0]); sim.step([]); assert.equal(sim.got, 1); assert.equal(sim.stamps[1].by, -1, 'rivals leave them alone'); assert.ok(b.events.some((x) => x.type === 'stamp' && x.n === 1 && !x.mine)); put(b, sim.stamps[1]); sim.step([]); assert.equal(sim.got, 2); put(a, sim.stamps[0]); sim.step([]); assert.equal(sim.got, 2);
  const fin = (o) => Object.assign(o, { finished: true, out: false, estimated: false }); assert.ok(!Q.clears(e, sim)); fin(a); assert.ok(!Q.clears(e, sim)); sim.got = e.need; assert.ok(Q.clears(e, sim));
});
test('doors: each lets fewer through, and whoever is late is out', () => {
  assert.deepEqual(doorsFor(12, 4), [10, 8, 5, 3]); for (let n = 1; n <= 12; n++) for (let d = 1; d < 7; d++) { const L = doorsFor(n, d); assert.equal(L.at(-1), Math.min(3, n)); assert.ok(L.every((x, i) => x <= n && (!i || x <= L[i - 1]))); }
  const s = over(), e = Q.SHEETS[0].events[2], { sim } = simOf(s, e.id); assert.equal(sim.racers.length, 12); let t = 0; while (sim.phase !== 'done' && t < 60 * 60 * 14) { sim.step([]); t++; } const out = sim.racers.filter((r) => r.out); assert.ok(sim.humans()[0].out, 'the player stood still'); assert.ok(!Q.clears(e, sim)); assert.ok(out.length >= 2);
});
test('a duel is one against one, and gets easier after a defeat; the great run brings everybody', () => {
  const s = over(), d = Q.SHEETS[0].events[3]; pass(s, Q.SHEETS[0].events[0]); pass(s, Q.SHEETS[0].events[1]); let { r } = simOf(s, d.id); assert.equal(r.entrants.length, 2); assert.ok(r.entrants.some((x) => x.name === 'Cornelius Crumple')); assert.deepEqual(S.beforeRace(s), ['atlas.1.duel']);
  for (const H of Q.SHEETS) for (const e of H.events) pass(s, e); r = simOf(s, Q.FINAL.id).r; assert.equal(r.entrants.length, 12); const names = r.entrants.map((x) => x.name); assert.ok(names.includes('Cornelius Crumple')); for (const L of C.LEAGUES) assert.ok(names.includes(L.events.at(-1).rival.name), L.id); assert.deepEqual(S.beforeRace(s), ['atlas.final.pre']);
});
test('winning brings the reward once, to everybody in the crew, and to visitors on a LAN', () => {
  const s = over(2), H = Q.SHEETS[0], d = H.events[3]; pass(s, H.events[0]); pass(s, H.events[1]); const { sim } = simOf(s, d.id), had = s.players.map((p) => p.sequins); sim.racers.forEach((x) => { x.finished = true; x.finishTime = x.human === 0 ? 10 : 20 + x.id; x.rank = x.human === 0 ? 1 : 2 + x.id; }); sim.ranked = [...sim.racers].sort((a, b) => a.rank - b.rank); sim.phase = 'done';
  const out = C.finishRace(s, sim); assert.ok(out.pass && out.first && out.reward); for (const p of s.players.slice(0, 2)) assert.ok(p.owned.includes(H.gift[0])); assert.ok(s.players[0].sequins >= had[0] + 3000); assert.ok(Q.flat(s, 0)); assert.ok(out.unlocked.some((x) => x.includes('The Folded Map'))); assert.ok(out.unlocked.some((x) => x === 'The next sheet is open: Weather Permitting'));
  const info = { order: sim.ranked.map((x) => ({ id: x.id, name: x.name, human: x.human, rank: x.rank, time: 1, look: {} })), out, mode: 'tour', target: 0, won: true, li: 5 }, got = readOut(JSON.parse(JSON.stringify(packOut(info))), sim.racers, sim.racers.map(() => ({}))); assert.deepEqual(got.out.reward, out.reward); assert.ok(got.out.pass);
  assert.deepEqual(Q.cleanReward({ gift: ['hat:crown', 'hat:papership', 5], bucks: 1e12, sequins: -4 }), { gift: ['hat:papership'], bucks: 40000, sequins: 0 }); assert.equal(Q.cleanReward('x'), null);
});
test('the prizes are real things to wear, and not for sale', () => {
  for (const g of Q.gifts) { const [slot, id] = g.split(':'); assert.ok(wareOf(slot, id), g); const p = newSave().players[0]; p.bucks = p.sequins = 1e6; assert.ok(!C.shelf(p, slot).some((c) => c.id === id)); assert.equal(C.chooseCosmetic(p, slot, id), 'secret'); p.owned.push(g); assert.equal(C.chooseCosmetic(p, slot, id), 'equipped'); if (slot === 'hat') { const m = festiveHat(id, null); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; assert.ok(Number.isFinite(b.min.x + b.max.y) && b.max.y < 0.85 && b.min.y > -0.15 && b.max.x < 0.45, `${id} ${JSON.stringify(b)}`); } }
  assert.equal(Object.values(COSMETICS.map).flat().filter((c) => c.quest).length, Q.gifts.length);
});
test('the story of the quest comes in order, once, and only after the end of the big one', () => {
  const s = over(), st = s.story; const due = () => S.due(s).filter((x) => x.startsWith('atlas')); st.seen.homecoming = 1; assert.deepEqual(due(), ['atlas.start']); const see = (id) => { st.seen[id] = 1; }; see('atlas.start'); assert.deepEqual(due(), []);
  Q.SHEETS.forEach((H, k) => { pass(s, H.events[0]); assert.deepEqual(due(), []); pass(s, H.events[2]); assert.deepEqual(due(), [`atlas.${k + 1}.mid`]); see(`atlas.${k + 1}.mid`); pass(s, H.events[3]); assert.deepEqual(due(), [`atlas.${k + 1}.won`]); see(`atlas.${k + 1}.won`); }); pass(s, Q.FINAL); assert.deepEqual(due(), ['atlas.final.won']);
  const fresh = newSave(); fresh.story = newStory(); assert.ok(!S.due(fresh).some((x) => x.startsWith('atlas')));
});
test('the words are short enough to read, and have a place', () => {
  for (const [id, D] of Object.entries(ATLAS_SCENES)) { assert.equal(SCENES[id], D); assert.ok(D.title); assert.ok(D.lines.length > 1 && D.lines.length < 14, id); const [place, intro] = ATLAS_BEFORE[id]; assert.ok(place.length <= 45, id); assert.ok(intro.length >= 40 && intro.length <= 245, `${id} ${intro.length}`); for (const [who, t, o] of D.lines) { assert.ok(t.length <= 230, `${id}: ${t}`); assert.ok(D.cast[who], `${id} ${who}`); assert.doesNotMatch(t, /[—–]/); assert.ok(o.cam); } assert.ok((ATLAS_AFTER[id]?.length ?? 0) <= 260); }
  assert.ok(atlasLines().length > 30);
});
test('on a LAN a guest sees every stamp go and every door close', () => {
  const pair = (id) => { const s = over(); for (const e of Q.SHEETS[0].events) pass(s, e); const a = simOf(s, id), b = new RaceSim(trackFromCode(a.r.code), a.r.entrants, a.r.opts); return [a.sim, b, new Teller(a.sim), new Listener(b)]; }, send = (t, l) => l.apply(JSON.parse(JSON.stringify(t.diff())));
  { const [a, b, t, l] = pair('atlas-1-stamps'); send(t, l); a.stamps[2].by = 0; a.got = 1; send(t, l); assert.equal(b.stamps[2].by, 0); assert.equal(b.got, 1); assert.equal(b.need, a.need); } { const [a, b, t, l] = pair('atlas-1-doors'); send(t, l); a.through[0] = 4; send(t, l); assert.deepEqual(b.through, a.through); assert.deepEqual(b.doors, a.doors); }
});
