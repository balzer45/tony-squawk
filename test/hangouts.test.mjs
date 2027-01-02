import { PLAY } from '../src/hangout/fresh.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { BOUNDS, cityWalls, theCity, useWorld } from '../src/hangout/city.js';
import { venueOf } from '../src/hangout/venues.js';
import { ALL_EGGS, EGGS, EGG_PAY } from '../src/hangout/citySpots.js';
import { FUN } from '../src/hangout/fun.js';
import { PLAN } from '../src/hangout/grow.js';
import { readFileSync, readdirSync } from 'node:fs';
import { PartySim } from '../src/party/PartySim.js';
import { FISH, FISH_IDS, livesIn } from '../src/party/fishing.js';
import { HANG, ALL_FEATHERS, FAVOR_PAY, FEATHER_PAY, cleanHang, fishPrice, handOver, landFish, newHang, onCourt, sellFish, solid } from '../src/hangout/hang.js';
import { COURT_D, COURT_W, PLACES } from '../src/hangout/places.js';
import { JOB_PAY, SHRIMP_PAY, paceOf } from '../src/hangout/things.js';
import { Teller, Listener } from '../src/net/graph.js';
import { GAME_IDS } from '../src/party/games.js';
import { PEOPLE, chatWith, favorOf, folkOf, grayOf } from '../src/hangout/people.js';
import { newSave } from '../src/game/Save.js';
import { FULL_GARAGE, LEAGUES } from '../src/game/Campaign.js';
import { KITS } from '../src/hangout/kit.js';
import * as S from '../src/story/story.js';

/** A save with everything up to chapter li won, and n events of that chapter. */
const at = (li, n = 0, crew = 1) => { const s = newSave(); s.crew = crew; LEAGUES.forEach((L, i) => L.events.forEach((e, k) => { if (i < li || (i === li && k < n)) s.events[e.id] = { runs: 1, best: 1, won: 1 }; })); S.catchUp(s); if (li && li < 10) S.markSeen(s, S.arrival(li)); return s; };
const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] }, begin = (save, li, n = 1, folk = folkOf(save, li), found = []) => new PartySim('hang', Array.from({ length: n }, (_, i) => ({ key: `P${i + 1}`, name: `B${i}`, human: i })), { game: HANG, seed: 'T', extra: { place: PLACES[li], folk, found, chat: (f, b) => chatWith(save, li, f, b.human) } });
const inside = (o, x, z, m) => (o.hz ? Math.abs(x - o.x) < o.hx + m && Math.abs(z - o.z) < o.hz + m : Math.hypot(x - o.x, z - o.z) < o.hx + m);

test('one hangout per league, and nobody stands in a wall or the water', () => {
  assert.deepEqual(PLACES.map((p) => p.id), LEAGUES.map((l) => l.id)); assert.equal(new Set(PLACES.map((p) => p.name)).size, 10);
  PLACES.forEach((P, li) => { for (const save of [at(li), at(10)]) { const s = begin(save, li); assert.ok(s.folk.length >= 9, P.id); for (const n of s.folk) { assert.ok(!s.solids.some((o) => o.h > n.y + 0.7 && inside(o, n.x, n.z, 0.4)), `${n.name} in ${P.id}`); assert.ok(n.y >= 0, `${n.name} is wet`); assert.ok(theCity().near(n.x, n.z) && !cityWalls({ x: n.x, y: n.y, z: n.z }) && (P.id === 'edge' || Math.hypot(n.x, n.z) < P.r), `${n.name} is in ${P.id}`); } assert.equal(new Set(s.folk.map((n) => n.name)).size, s.folk.length); }
    for (const [k, [x, z]] of Object.entries(P.spots)) assert.ok(!P.solids.map(solid).some((o) => inside(o, x, z, 0.6)), `${P.id} ${k} can be stood at`); assert.equal(P.feathers.length, 5); });
});
test('four birds wander for a minute without leaving, sinking or walking through anything', () => {
  PLACES.forEach((P, li) => { const s = begin(at(li), li, 4); for (let i = 0; i < 3600; i++) { s.step(s.birds.map((b, k) => ({ ...REST, mx: Math.sin(i / (70 + k * 23) + k), my: Math.cos(i / (110 + k * 31)), ax: Math.sin(i / 200 + k) * 0.4, jump: i % (90 + k * 7) < 30, dash: i % 140 === k }))); s.marks.length = 0; for (const b of s.birds) { b.events.length = 0; if (i % 20) continue; assert.ok(Number.isFinite(b.x + b.y + b.z), P.id); assert.ok(b.x > BOUNDS.x0 && b.x < BOUNDS.x1 && b.z > BOUNDS.z0 && b.z < BOUNDS.z1 && b.y > -0.6 && b.y < 30, `${P.id} ${b.x} ${b.y} ${b.z}`); assert.ok(!s.solids.some((o) => o.h > b.y + 0.75 && o.from < b.y + 2 && inside(o, b.x, b.z, 0.05)), `${P.id}: in a wall`); } } });
});
test('a bird with no upgrades can reach every feather', () => {
  const missing = []; PLACES.forEach((P, li) => P.feathers.forEach((F, fi) => {
    const tops = [...P.solids.map(solid).filter((o) => o.h < 8).map((o) => [o.x, o.h, o.z]), ...P.bounce.map(([x, z, , h]) => [x, h, z]), ...P.vents.map(([x, z]) => [x, 0, z])], q = [], seen = new Set(); for (const o of [F, ...tops]) for (let a = 0; a < 12; a++) for (const d of [3.2, 5.5]) { const g = [o[0] + Math.sin(a * 0.5236) * d, 0, (o[2] ?? 0) + Math.cos(a * 0.5236) * d]; if (Math.hypot(g[0], g[2]) < P.r - 1) q.push(g); }
    for (let n = 0; q.length && n < 400; n++) { const from = q.shift(); for (const to of [[F[0], F[1] - 1.2, F[2]], ...tops]) { const d = Math.hypot(to[0] - from[0], to[2] - from[2]); if (d > 9.5 || d < 0.5 || to[1] > from[1] + 9) continue; const s = begin(newSave(), li, 1, []), b = s.birds[0]; s.spawnAt(b, from[0], from[2], 0, from[1]); b.view = 0; let was = false;
      for (let i = 0; i < 150; i++) { const dx = to[0] - b.x, dz = to[2] - b.z, e = Math.hypot(dx, dz) || 1, k = Math.min(1, e / 1.2), jump = i > 8 && !(b.grounded && was); was = jump; s.step([{ ...REST, mx: (-dx / e) * k, my: (dz / e) * k, jump }]); if (s.found.includes(fi)) return; if (b.grounded && b.y > 0.25) { const key = `${Math.round(b.y * 2)}/${Math.round(b.x / 2)}/${Math.round(b.z / 2)}`; if (!seen.has(key)) { seen.add(key); q.unshift([b.x, b.y, b.z]); } } } } } missing.push(`${P.id} ${fi}`); }));
  assert.deepEqual(missing, []);
});
test('everybody has something to say at every point of the story, short enough to read', () => {
  for (let now = 0; now <= 10; now++) for (const n of [0, 3]) for (const crew of [1, 3]) PLACES.forEach((P, li) => { if (li > now) return; const save = at(now, now < 10 ? n : 0, crew); save.players.forEach((p, i) => { p.name = `Player ${i}`; }); if (n && now < 10) save.active = null;
    const folk = folkOf(save, li); assert.equal(folk.some((f) => f.key === 'pickles'), crew === 1); for (const f of folk) for (let k = 0; k < 4; k++) { const c = chatWith(save, li, f, crew - 1); assert.ok(c.lines.length >= 1 && c.lines.length <= 8, f.name); for (const t of c.lines) { assert.ok(typeof t === 'string' && t.length > 1 && t.length < 150, t); assert.ok(!/[{}]|undefined|NaN/.test(t), t); } assert.ok(!c.lines[0].startsWith('>'), 'they speak first'); } });
});
test('nobody gives the story away: no Al before Reedmouth, no gray before the last chapter', () => {
  for (let li = 0; li < 4; li++) { const save = at(li, 5); for (let i = 0; i <= li; i++) { assert.ok(!folkOf(save, i).some((f) => f.key === 'al')); assert.equal(grayOf(save, i), 0); } }
  const words = (save, li) => folkOf(save, li).flatMap((f) => [0, 1, 2, 3, 4, 5].flatMap(() => chatWith(save, li, f).lines)).join(' '); assert.ok(!/turns? (a)?round|innocent|Reedmouth, /i.test(words(at(2), 2)), 'the film'); assert.ok(!/He.ll sing|Tony\. He can/i.test(words(at(3), 0)));
  const a = at(4); assert.ok(grayOf(a, 0) > 0.8 && grayOf(a, 4) > 0.8); assert.ok(grayOf(at(4, 4), 4) < grayOf(a, 4) - 0.3, 'color comes back as you win'); assert.equal(grayOf(at(5), 4), 0); assert.equal(folkOf(at(4), 4).find((f) => f.key === 'al').name, 'Tony Squawk');
});
test('talking, a favor, a catch and a reward, all through the buttons', () => {
  const save = at(0), F = favorOf('pond'), s = begin(save, 0), b = s.birds[0], n = s.folk.find((f) => f.key === 'nana'), tap = (o) => { s.step([{ ...REST, ...o }]); for (let i = 0; i < 20; i++) s.step([REST]); return s.marks.splice(0); };
  const chat = () => { s.spawnAt(b, n.x + 1.8, n.z, 0); tap({}); assert.equal(b.near?.label, 'Talk to Nana Fondue'); tap({ sq: true }); assert.ok(b.talk && n.busy === 0); let out = []; for (let i = 0; i < 12 && b.talk; i++) out = tap({ jump: i % 2 === 0, sq: i % 2 === 1 }); assert.equal(b.talk, null); assert.equal(n.busy, -1); return out.find((m) => m.type === 'talked'); };
  assert.equal(chat().key, 'ask'); save.hang.favor.pond = 1; assert.notEqual(chat().key, 'done'); landFish(save.hang, F.favor.fish, 0.9); assert.equal(chat().key, 'done'); save.hang.favor.pond = 2; assert.equal(chat().key, null);
  // walking off mid-sentence frees the other bird
  s.spawnAt(b, n.x + 1.8, n.z, 0); tap({}); tap({ sq: true }); tap({ dash: true }); assert.equal(b.talk, null); assert.equal(n.busy, -1);
  const [x, z] = PLACES[0].spots.board; s.spawnAt(b, x, z, 0); tap({}); assert.ok(tap({ sq: true }).some((m) => m.type === 'open' && m.spot === 'board')); s.spawnAt(b, -2, -4.6, 0); b.view = 0; tap({}); assert.equal(b.near.kind, 'fish'); tap({ sq: true }); assert.equal(b.rod.st, 'aim'); tap({ sq: true }); assert.notEqual(b.rod.st, 'aim'); for (let i = 0; i < 40; i++) s.step([REST]); tap({ dash: true }); assert.equal(b.rod, null);
});
test('every water has fish of its own, and every fish can be caught there', () => {
  PLACES.forEach((P, li) => { assert.ok(livesIn(P.id).length >= 3, P.id); assert.ok(livesIn(P.id).includes(favorOf(P.id).favor.fish), 'the favor can be done here'); const s = begin(newSave(), li, 1, []), b = s.birds[0], got = new Set(), [x, z, r] = P.pool; s.spawnAt(b, x, z - r - 1, 0); b.view = 0; s.step([REST]);
    for (let i = 0; i < 60 * 60 * 25 && got.size < livesIn(P.id).length + 1; i++) { const q = b.rod, f = q && s.fish[q.fish], u = { ...REST }; if (!q) u.sq = i % 6 === 0; else if (q.st === 'aim') { const t = [...s.fish].filter((o) => o.by < 0 && Math.hypot(o.x - b.x, o.z - b.z) < 10 && !got.has(o.kind))[0] ?? s.fish.find((o) => o.by < 0); if (t) { const dx = t.x - q.x, dz = t.z - q.z, d = Math.hypot(dx, dz) || 1, c = Math.cos(b.view), n = Math.sin(b.view); u.mx = -(dx * c - dz * n) / d; u.my = (dx * n + dz * c) / d; u.jump = d < 1.6 && i % 3 === 0; } else u.jump = i % 40 === 0; } else if (q.st === 'wait') u.jump = q.bite > 0 ? i % 3 === 0 : q.t > 9 && !f; else if (q.st === 'fight') u.jump = q.ten < (q.pull ? 0.5 : 0.85); s.step([u]); for (const m of s.marks.splice(0)) if (m.type === 'landed') got.add(m.kind); b.events.length = 0; }
    for (const k of livesIn(P.id)) assert.ok(got.has(k), `${FISH[k].name} in ${P.id}: ${[...got]}`); });
});
test('a hangout is a nice extra, not a way around racing', () => {
  const h = newHang(); let first = 0, n = 0; for (const k of FISH_IDS) { const r = landFish(h, k, 1); assert.ok(r.first); first += r.pay; const again = landFish(h, k, 0.5); assert.ok(!again.first && !again.best && again.pay === 0); if (h.basket && k !== FISH_IDS.at(-1) && FISH_IDS.indexOf(k) % 20 !== 19) continue; const sold = sellFish(h, 0); n += sold.n; first += sold.pay; } assert.equal(n, FISH_IDS.length * 2); assert.equal(h.fish.minnow[0], 2);
  const all = first + PLACES.length * (5 * FEATHER_PAY + ALL_FEATHERS + FAVOR_PAY) + PLACES.reduce((n, P) => n + P.things.length * JOB_PAY + P.shrimps.length * SHRIMP_PAY, 0) + EGGS.length * EGG_PAY + ALL_EGGS; assert.ok(all < FULL_GARAGE * 0.12, `${all} of ${FULL_GARAGE}`);
  assert.deepEqual(cleanHang(JSON.parse(JSON.stringify(h)), PLACES.map((p) => p.id)), h); const junk = cleanHang({ been: 3, feathers: { pond: [1, 1, 9, 'x', 2] }, fish: { minnow: ['a', 1], gold: [2, 1.23] }, favor: { marsh: 7, pond: 2 }, heard: { a: -1, b: 2 } }, ['pond', 'marsh']); assert.deepEqual(junk, { been: {}, feathers: { pond: [1, 2] }, fish: { gold: [2, 1.2] }, favor: { pond: 2 }, heard: { b: 2 }, basket: {}, hoops: 0, fun: {}, done: {}, shrimp: {}, eggs: [], plan: PLAN }); assert.deepEqual(cleanHang(null, []), newHang());
});
test('a fish is worth more the rarer and the bigger it is, and Skipper Gill buys the basket of whoever talks to him', () => {
  for (const k of FISH_IDS) { const [a, z] = FISH[k].kg, lo = fishPrice(k, a), hi = fishPrice(k, z); assert.ok(lo > 0 && hi <= 100, `${k} ${lo} to ${hi}`); if (z > a) assert.ok(hi > lo * 2.5 && fishPrice(k, (a + z) / 2) > lo, k); } const mid = (k) => fishPrice(k, (FISH[k].kg[0] + FISH[k].kg[1]) / 2); assert.ok(mid('minnow') < mid('lilycarp') && mid('lilycarp') < mid('marlin') && mid('marlin') < mid('groove'));
  PLACES.forEach((P, li) => { const save = at(li, 0, 2), s = begin(save, li, 2), n = s.folk.find((f) => f.key === 'gill'); assert.ok(n, P.id); assert.ok(/No fish/.test(chatWith(save, li, n, 0).lines[0])); landFish(save.hang, 'minnow', 0.3, 0); landFish(save.hang, 'marlin', 50, 1); landFish(save.hang, 'marlin', 30, 1); const c = chatWith(save, li, n, 1), want = fishPrice('marlin', 50) + fishPrice('marlin', 30); assert.equal(c.key, 'sell'); assert.ok(c.lines.at(-1).includes(`2 catches, ${want} SB`)); assert.ok(chatWith(save, li, n, 0).lines.at(-1).includes(`${fishPrice('minnow', 0.3)} SB`)); assert.deepEqual(sellFish(save.hang, 1), { n: 2, pay: want }); assert.ok(!save.hang.basket[1] && save.hang.basket[0].length === 1); });
  const h = newHang(); for (let i = 0; i < 80; i++) landFish(h, 'minnow', 0.4, 0); assert.equal(h.basket[0].length, 60); assert.equal(landFish(h, 'minnow', 0.4, 0).room, false); landFish(h, 'oldboot', 0.9, 2); handOver(h, 'oldboot', 0); assert.equal(h.basket[2], undefined); assert.deepEqual(cleanHang({ basket: { 0: [['minnow', 0.4], ['nope', 1], ['minnow', 99], 3], 9: [] } }, []).basket, { 0: [['minnow', 0.4]] });
});
test('both shops in every hangout open by talking to the shopkeeper, and nowhere else', () => {
  PLACES.forEach((P, li) => { for (const kind of ['tune', 'wear']) { const save = at(li), keepers = folkOf(save, li).filter((f) => f.src?.shop === kind); assert.equal(keepers.length, 1, `${P.id} ${kind}`); save.hang.favor[P.id] = 2; const s = begin(save, li), b = s.birds[0], n = s.folk.find((f) => f.src?.shop === kind), tap = (o) => { s.step([{ ...REST, ...o }]); for (let i = 0; i < 20; i++) s.step([REST]); return s.marks.splice(0); }; assert.ok(Math.hypot(n.x - P.spots[kind][0], n.z - P.spots[kind][1]) < 7, 'stands by the shop');
    const meet = () => { s.spawnAt(b, n.x + (kind === 'tune' ? 1.7 : -1.7), n.z - 0.6, 0); tap({}); assert.equal(b.near?.label, `Talk to ${n.name}`); tap({ sq: true }); assert.ok(b.talk); assert.equal(b.talk.shop, kind); }; for (let round = 0; round < 6; round++) { meet(); assert.equal(b.talk.end, 'open the shop'); let out = []; for (let i = 0; i < 12 && b.talk; i++) out = tap({ jump: true }); assert.equal(out.find((m) => m.type === 'talked').shop, kind); }
    meet(); assert.equal(tap({ tri: true }).find((m) => m.type === 'talked')?.shop, kind, 'straight to the shop'); meet(); assert.ok(!tap({ dash: true }).some((m) => m.shop), 'or not now'); const [x, z] = P.spots[kind]; s.spawnAt(b, x, z, 0); tap({}); assert.ok(!tap({ sq: true }).some((m) => m.type === 'open')); } });
  const save = at(0), s = begin(save, 0), n = s.folk.find((f) => f.key === 'nana'); assert.equal(chatWith(save, 0, n).key, 'ask'); assert.equal(chatWith(save, 0, n).shop, 'tune', 'a favor does not close the shop');
});
test('every hangout up to The Last Camp has more party games than the one before, from there on all of them, each in a building of its own, and no arcade machine is left', () => {
  let was = []; PLACES.forEach((P, li) => { assert.ok(P.games.includes('hoops')); assert.ok(was.every((g) => P.games.includes(g)) && (li > 4 ? P.games.length === was.length : P.games.length > was.length), P.id); assert.equal(new Set(P.games).size, P.games.length); was = P.games; begin(at(li), li); for (const g of P.games) assert.ok(venueOf(g), `${P.id}: no building for ${g}`);
    const solids = P.solids.map(solid); assert.equal(P.cabinets, undefined); assert.ok(!solids.some((o) => o.skin === 'cabinet') && !KITS[P.id].cabinet, P.id);
    if (P.court[1] > -4000) for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) assert.ok(Math.hypot(P.court[0] + sx * COURT_W / 2, P.court[1] + sz * COURT_D / 2) < P.r); for (const o of solids) if (o.skin !== 'hoop') assert.ok(!inside(o, P.hoop.x, P.hoop.z - 3, 3), `${o.skin} on the court in ${P.id}`); }); assert.deepEqual([...was].sort(), [...GAME_IDS].sort());
});
test('the court in a hangout: pick the ball up, shoot, dunk, count a streak; it stays when you leave, and a friend can take it', () => {
  PLACES.forEach((P, li) => { if (P.court[1] < -4000) return; const s = begin(at(li), li, 2, []), [a, b] = s.birds, h = P.hoop, run = (n, f = () => REST, g = () => REST) => { for (let i = 0; i < n; i++) { s.step([f(i), g(i)]); a.events.length = b.events.length = 0; } }; assert.ok(h.z < P.court[1] && h.dz === -1, `${P.id}: the hoop stands over the painted key, on the outer side`); s.spawnAt(b, 0, -14.5); s.spawnAt(a, h.x, h.z + 3, Math.PI); a.view = Math.PI; run(20); assert.equal(s.ball.by, 0, P.id); assert.equal(a.near, null, 'no other prompt while you hold it');
    s.spawnAt(a, h.x, h.z + 5.6, Math.PI); run(4); for (let i = 0; i < 200 && !s.marks.some((m) => m.type === 'basket'); i++) run(1, () => ({ ...REST, sq: i < 28 })); assert.equal(s.marks.splice(0).find((m) => m.type === 'basket')?.n, 1, `${P.id} a good shot goes in`);
    Object.assign(s.ball, { by: 0, last: 0, mode: 'held' }); s.spawnAt(a, h.x, h.z + 1.8, Math.PI); run(4); for (let i = 0; i < 120 && !s.marks.some((m) => m.type === 'basket'); i++) run(1, () => ({ ...REST, sq: true })); assert.ok(s.marks.some((m) => m.sound === 'slam')); assert.equal(s.marks.splice(0).find((m) => m.type === 'basket').n, 2);
    Object.assign(s.ball, { by: 0, last: 0, mode: 'held' }); s.spawnAt(a, h.x - 9.5, h.z + 6, Math.PI); run(30); assert.notEqual(s.ball.by, 0, 'you cannot walk off with it'); assert.ok(onCourt(s, s.ball));
    s.spawnAt(a, h.x, h.z + 4, Math.PI); s.spawnAt(b, h.x + 3, h.z + 4, Math.PI); a.view = b.view = Math.PI; Object.assign(s.ball, { by: 0, last: 0, mode: 'held' }); a.grab = b.grab = 0; run(3); run(60, (i) => ({ ...REST, jump: i === 5, mx: 1 })); assert.equal(s.ball.last, 1, 'a pass'); });
});
test('no code hides behind a comment on its own line', () => {
  const walk = (d) => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${d}/${f.name}`) : f.name.endsWith('.js') ? [`${d}/${f.name}`] : [])), bad = []; for (const f of walk('src')) readFileSync(f, 'utf8').split('\n').forEach((l, i) => { const m = l.match(/ \/\/ (.*)$/); if (m && l.trimStart().indexOf('//') > 0 && /(\|\|=|&&=|\) *;|\w = [^=].*;) *$|;\s+(const|let|if|for|return)\b/.test(m[1])) bad.push(`${f}:${i + 1}`); }); assert.deepEqual(bad, []);
});

test('every hangout is bigger than the one before, with more to do, and nothing stands in the way of any of it', () => {
  PLACES.slice(0, 9).forEach((P, li) => { useWorld(P.id); const was = PLACES[li - 1], solids = P.solids.map(solid); if (was) for (const [a, b] of [[P.r, was.r], [P.districts.length, was.districts.length], [P.shrimps.length, was.shrimps.length]]) assert.ok(a > b, P.id); assert.equal(new Set(P.districts.map((d) => d.name)).size, P.districts.length);
    for (const D of P.districts) { assert.ok(Math.hypot(D.x, D.z) + 14 < P.r + 1, `${P.id} ${D.name}`); assert.ok(P.things.some((T) => T.d === D.i), D.name); for (const E of P.districts) if (E.i > D.i) assert.ok(Math.hypot(D.x - E.x, D.z - E.z) > 25, `${P.id}: ${D.name} and ${E.name}`); }
    for (const T of P.things) { const at = T.k === 'dig' || T.k === 'song' ? T.spots : [[T.x, T.z]]; for (const [x, z] of [...at, ...(T.to ? [T.to] : []), ...(T.loop ? T.path.map((g) => [g[0], g[2]]) : [])]) { const y = T.y && !(T.to && x === T.to[0] && z === T.to[1]) ? T.y : 0, bad = solids.find((o) => o.h > y + 0.7 && o.from < y + 2 && inside(o, x, z, 0.3)); assert.ok(!bad || (T.chest || T.k === 'song'), `${P.id} ${T.name} ${T.k}: ${bad?.skin}`); } if (T.path) assert.ok(paceOf(T) < (Math.hypot(T.x, T.z) > P.r ? 2.2 : 1.35), /* out in the streets you run in race mode */ `${P.id} ${T.name} ${paceOf(T)}`); }
    P.shrimps.forEach(([x, y, z], i) => { const bad = solids.find((o) => o.h > y - 0.3 && o.from < y && inside(o, x, z, -0.2)); assert.ok(!bad, `${P.id} shrimp ${i} in ${bad?.skin}`); assert.ok(x > BOUNDS.x0 && x < BOUNDS.x1 && z > BOUNDS.z0 && z < BOUNDS.z1); }); });
});
test('every kind of thing to do can be started, won, and paid once', () => {
  const kinds = new Set(); PLACES.slice(0, 9).forEach((P, li) => { const s = begin(at(li), li), b = s.birds[0], tap = (o = REST, n = 1) => { const out = []; for (let i = 0; i < n; i++) { s.step([{ ...REST, ...o }]); out.push(...s.marks.splice(0)); b.events.length = 0; } return out; }, to = (x, z, y = 0) => { s.spawnAt(b, x, z, 0, y); b.y = y; };
    for (const T of P.things) { if (FUN[T.k] || PLAY[T.k] || T.k === 'pins' || T.air || T.thin) continue; if (kinds.has(T.k + !!T.chest + !!T.wheel + !!T.dry)) continue; kinds.add(T.k + !!T.chest + !!T.wheel + !!T.dry); const G = s.toys[T.i], won = []; if (T.k !== 'ball') { const a = T.k === 'dig' ? T.spots[0] : [T.x, T.z]; to(a[0] + (T.chest || T.k === 'song' ? 1.2 : 0), a[1], T.y ?? 0); tap(); assert.equal(b.near?.id, T.i, `${P.id} ${T.name} ${T.k}: ${b.near?.label}`); won.push(...tap({ sq: true })); tap(); }
      if (T.k === 'pop') for (const [x, y, z] of T.spots) { to(x, z, y - 1.4); won.push(...tap(REST, 2)); } if (T.k === 'dash') { for (const [x, y, z] of T.path) { to(x, z, y); won.push(...tap()); } } if (T.k === 'herd') for (let i = 0; i < 40 && b.job; i++) { const c = G.c.find((q) => q[2]); if (c) to(c[0], c[1]); won.push(...tap()); }
      if (T.k === 'hammer') for (let i = 0; i < 400 && b.job; i++) won.push(...tap({ sq: b.job.t > 0.4 && G.u > 0.93 })); if (T.k === 'zip') won.push(...tap(REST, 900)); if (T.k === 'seat') { won.push(...tap(REST, 400)); assert.ok(b.ride); tap({ jump: true }); assert.equal(b.ride, null); }
      if (T.k === 'song') { for (let i = 0; i < 600 && b.job.show >= 0; i++) won.push(...tap()); for (const k of [...G.seq]) { to(T.spots[k][0], T.spots[k][1]); won.push(...tap()); to(T.x, T.z + 2); won.push(...tap()); } } if (T.k === 'dig') for (let i = 0; i < 9 && !won.some((m) => m.type === 'job'); i++) { const n = T.spots.findIndex((_, k) => !G.dug.includes(k)); to(...T.spots[n]); tap(); won.push(...tap({ sq: true })); tap(); }
      if (T.k === 'ball') { const [gx, gz] = T.goals[1], dx = Math.sign(gx - T.x) * (Math.abs(gx - T.x) > 3), dz = Math.sign(gz - T.z) * (Math.abs(gz - T.z) > 3); Object.assign(G, { x: T.x + dx * 6, z: T.z + dz * 6, vx: dx * 22, vz: dz * 22, by: 0 }); to(T.x, T.z); won.push(...tap(REST, 120)); }
      const m = won.find((q) => q.type === 'job' && q.i === T.i); assert.ok(m?.first, `${P.id} ${T.name} ${T.k}`); assert.ok(s.done.includes(T.i)); b.job = null; b.ride = null; } }); assert.ok(kinds.size >= 13, [...kinds].join());
});

test('two players busy in the biggest hangout stay the same on both computers, in small messages', () => {
  const s = begin(at(8), 8), far = begin(at(8), 8), T = new Teller(s), L = new Listener(far); let most = 0; const P = s.place, job = P.things.find((q) => q.k === 'gulls'), b = s.birds[0]; s.spawnAt(b, job.x, job.z, 0); s.step([REST]); s.step([{ ...REST, sq: true }]);
  for (let i = 0; i < 600; i++) { s.step([{ ...REST, y: -1 }]); s.marks.length = 0; if (i % 3 === 0) { const m = JSON.stringify(T.diff()); if (i > 60) most = Math.max(most, m.length); L.apply(JSON.parse(m)); } }
  L.apply(JSON.parse(JSON.stringify(T.diff()))); assert.ok(most < 9000, `${most}`); assert.deepEqual(far.toys[job.i], s.toys[job.i]); assert.deepEqual(far.got, s.got);
});
test('no two hangouts share a drawing: every prop, toy, ground, edge and lettering is its own, and each is complete', () => {
  const ids = Object.keys(KITS); assert.deepEqual(ids, PLACES.map((p) => p.id)); const seen = new Map(), one = (what, id, v) => { const k = `${what}|${String(v).replace(/\s+/g, ' ')}`; assert.ok(!seen.has(k), `${id} and ${seen.get(k)} have the same ${what}`); seen.set(k, id); };
  const props = Object.keys(KITS.pond.skins), toys = Object.keys(KITS.pond.toys); assert.ok(props.length >= 29 && toys.length >= 11);
  for (const id of ids) { const K = KITS[id]; for (const k of props) assert.equal(typeof K.skins[k], 'function', `${id} ${k}`); for (const k of toys) assert.ok(K.toys[k], `${id} ${k}`); for (const [k, f] of Object.entries(K.skins)) one(k, id, f); for (const [k, f] of Object.entries(K.toys)) one(k, id, typeof f === 'function' ? f : JSON.stringify(f)); for (const k of ['ground', 'border', 'wonder', 'font', 'ink']) one(k, id, K[k]); one('court', id, K.court.paint); one('ball', id, K.court.ball); one('net', id, K.net.draw); one('patch', id, K.patch.draw); }
});
