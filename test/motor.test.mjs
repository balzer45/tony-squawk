// The two car games: the tracks, the rules, the garage, the steering wheels and the sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GRAND, GRAND_ORDER, STOCK, STOCK_ORDER } from '../src/motor/venues.js';
import { trackOf } from '../src/motor/track.js';
import { CARS, KNOBS, carFor, topSpeed } from '../src/motor/cars.js';
import { STOCK_POINTS, GRAND_POINTS, lapsFor, shortRace } from '../src/motor/race.js';
import { cleanCars } from '../src/motor/garage.js';
import { pauseCamera } from '../src/motor/cameraMenu.js';
import { engineLoop } from '../src/motor/motorSound.js';
import { readWheel, wheelOf } from '../src/input/wheels.js';
import { PartySim } from '../src/party/PartySim.js';
import { GAMES } from '../src/party/games.js';
import { SETUPS, setupOf } from '../src/party/setups.js';
import { armsNow, finishGame, newCup } from '../src/party/cup.js';
import { newSave } from '../src/game/Save.js';
import { makeRng } from '../src/core/rng.js';
import { OWN, TUNES } from '../src/audio/tunes.js';

test('every track closes, is as long as the real one, and never doubles back on itself', () => {
  assert.equal(GRAND_ORDER.length, 24); assert.ok(STOCK_ORDER.length >= 28);
  for (const [kind, order, V] of [['stock', STOCK_ORDER, STOCK], ['grand', GRAND_ORDER, GRAND]]) for (const id of order) {
    const T = trackOf(kind, id), n = T.n; assert.ok(Math.abs(T.len - V[id].len) / T.len < 0.01, `${id} length`); assert.ok(V[id].laps > 0 && V[id].name && V[id].real && V[id].word, id);
    const gap = Math.hypot(T.X[0] - T.X[n - 1], T.Z[0] - T.Z[n - 1]); assert.ok(gap < T.ds * 1.6, `${id} closes`); for (const L of [T.X, T.Z, T.H, T.K, T.B, T.wl, T.wr]) for (let i = 0; i < n; i += 7) assert.ok(Number.isFinite(L[i]), id);
    assert.ok(fs.existsSync(new URL(`../data/previews/${kind}-${id}.webp`, import.meta.url)), `a picture of ${id}`);
  }
  for (const id of Object.keys(OWN)) for (const k of OWN[id]) assert.ok(TUNES[k] && GAMES[id], `${id} ${k}`);
});

test('no organisation or driver is called by its real name', () => {
  const all = JSON.stringify([STOCK, GRAND, GAMES.flockcar.name, GAMES.flockcar.blurb, GAMES.formula.name, GAMES.formula.blurb]).toLowerCase(); assert.ok(!/nascar|formula 1|formula one/.test(all));
});

test('both cars are as heavy and as fast as the real ones', () => {
  const s = carFor('stock', trackOf('stock', 'michigan')), g = carFor('grand', trackOf('grand', 'monza')); assert.ok(topSpeed(s) * 3.6 > 270 && topSpeed(s) * 3.6 < 340, `${topSpeed(s) * 3.6}`); assert.ok(topSpeed(g) * 3.6 > 300 && topSpeed(g) * 3.6 < 390, `${topSpeed(g) * 3.6}`); assert.equal(CARS.grand.mass, 768); assert.equal(CARS.grand.base, 3.4);
});

test('points as in the real series', () => { assert.deepEqual([1, 2, 3, 36, 40].map(STOCK_POINTS), [55, 35, 34, 1, 1]); assert.deepEqual(GRAND_POINTS, [25, 18, 15, 12, 10, 8, 6, 4, 2, 1]); });

const run = (id, car, n, seed, secs = 900) => { const s = new PartySim(id, Array.from({ length: n }, (_, i) => ({ key: `k${i}`, name: `Bird ${i}`, human: -1, skill: 0.5 + (i % 5) * 0.03 })), { seed, game: GAMES[id].variant({ car }), extra: { car } }); s.film = 0.1; let k = 0; for (; k < 60 * secs && s.phase !== 'done'; k++) { s.step([]); for (const b of s.birds) { b.events.length = 0; assert.ok(Number.isFinite(b.speed), `${id} ${b.id}`); } s.marks.length = 0; } return s; };

test('a stock car race starts under the pace car, runs to the flag and hands out points', () => {
  const s = run('flockcar', { venue: 'bristol', laps: 8, field: 12 }, 12, 'one'); assert.equal(s.phase, 'done'); assert.equal(s.birds.length, 12); assert.ok(s.birds.filter((b) => b.fin).length >= 5); const W = s.birds[s.order[0]]; assert.equal(W.place, 1); assert.ok(W.points >= 55); assert.equal(new Set(s.birds.map((b) => b.place)).size, 12);
});

test('a formula race runs to the flag, and the results name whoever really won', () => {
  const car = { venue: 'spielberg', laps: 3, field: 10 }, s = run('formula', car, 10, 'two'); assert.equal(s.phase, 'done'); assert.equal(s.birds[s.order[0]].points, 25); const save = newSave(), cup = newCup(save, { players: 1, level: 1, own: false }, ['formula'], 'x');
  const res = finishGame(save, cup, s, s.birds.map((b) => ({ key: b.key, name: b.name, human: -1, extra: b.id > 5 }))); assert.equal(res.rows.length, 10); assert.equal(res.rows[0].name, s.birds[s.order[0]].name); const T = s.game.sheet(s)[0]; assert.equal(T.rows.length, 10); assert.equal(T.rows[0].cells.length, T.heads.length);
});

test('the same race twice is the same race', () => { const car = { venue: 'martinsville', laps: 5, field: 8 }, f = () => run('flockcar', car, 8, 'same', 45).birds.map((b) => [b.at.toFixed(6), b.speed.toFixed(6)]).join(); assert.equal(f(), f()); });

test('every choice on the card is a valid one', () => {
  for (const id of ['flockcar', 'formula']) { const S = SETUPS[id], o = setupOf({}, id); assert.ok(S.ok(o)); for (const [k] of S.rows(o)) for (const [v] of S.list(o, k)[k] ?? S.list(o, k)) { const q = { ...o }; S.put(q, k, v); assert.ok(S.ok(q), `${id} ${k} ${v}`); const c = S.extra(q).car; assert.ok(c.laps >= 3 && c.field >= 6); } assert.ok(lapsFor(id === 'formula' ? 'grand' : 'stock', o.venue, 1) >= 40); for (let i = 0; i < 20; i++) { const r = shortRace(id, makeRng(`s${i}`)); assert.ok((id === 'formula' ? GRAND : STOCK)[r.venue] && r.laps <= 5); } }
});

test('a garage from any save is put in order', () => {
  const c = cleanCars({ stock: { tune: { nonsense: 5, [Object.keys(KNOBS.stock)[0]]: 99 }, no: -4, art: 77 }, turn: 12, hands: 'feet' }); assert.equal(c.stock.tune[Object.keys(KNOBS.stock)[0]], 1); assert.ok(!('nonsense' in c.stock.tune)); assert.equal(c.hands, 'keys'); assert.ok([270, 360, 540, 900, 1080].includes(c.turn)); assert.deepEqual(cleanCars(c), c); assert.deepEqual(cleanCars(cleanCars(null)), cleanCars(null)); assert.ok(newSave().players[0].cars);
});

test('racing wheels are recognised, and an ordinary pad is not one', () => {
  for (const id of ['Logitech G29 Driving Force Racing Wheel (Vendor: 046d Product: c24f)', 'Thrustmaster T300RS Racing Wheel (Vendor: 044f Product: b66e)', 'Fanatec CSL DD (Vendor: 0eb7 Product: 0020)', 'MOZA R9 Base (Vendor: 346e Product: 0002)']) assert.ok(wheelOf(id), id);
  assert.equal(wheelOf('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)'), null); const raw = { id: 'Logitech G29 Driving Force Racing Wheel (Vendor: 046d Product: c24f)', axes: [0.5, 0, 1, 0, 0, 1, 0, 0, 0, 0], buttons: Array.from({ length: 25 }, () => ({ pressed: false, value: 0 })) }; const r = readWheel(raw, { buttons: raw.buttons }, null); assert.ok(r && Math.abs(Math.abs(r.turn) - 0.5) < 0.02);
});

test('engine loops have no click at the seam and no silence', () => {
  for (const [k, list] of [['stock', [1100, 5300, 8900]], ['grand', [3600, 9400, 12400]]]) for (const rpm of list) for (const load of [0, 1]) { const d = engineLoop(k, rpm, load); let step = 0, e = 0, peak = 0; for (let i = 1; i < d.length; i++) { step = Math.max(step, Math.abs(d[i] - d[i - 1])); e += d[i] * d[i]; peak = Math.max(peak, Math.abs(d[i])); } assert.ok(Math.abs(d[0] - d.at(-1)) <= step * 1.2, `${k} ${rpm}`); assert.ok(Math.sqrt(e / d.length) > 0.15 && peak < 1.3, `${k} ${rpm} ${peak}`); }
});

test('humans only: nobody but the players is on the track, under their own names', () => {
  const save = newSave(); for (const id of ['flockcar', 'formula']) { const cup = newCup(save, { players: 2, level: 3, own: true }, [id], 'H'), g = new PartySim(id, [0, 1].map((i) => ({ key: i, name: `P${i}`, human: i, mods: {}, look: {} })), { seed: 'h', extra: armsNow(cup) }); assert.deepEqual(g.birds.map((b) => b.name), ['P0', 'P1'], id); }
});

test('the formula computers are slow on Chill, beatable on Groovy and quick on Wild', () => {
  const lap = (skill) => { const s = new PartySim('formula', Array.from({ length: 3 }, (_, i) => ({ key: `P${i}`, name: `P${i}`, human: -1, mods: {}, look: {}, skill })), { seed: 'pace', extra: { car: { venue: 'monaco', laps: 3, field: 3, damage: 0, rules: false } } }); for (let n = 0; n < 60 * 600 && !s.birds.every((b) => b.lap >= 2); n++) { s.step([]); for (const b of s.birds) b.events.length = 0; s.marks.length = 0; } return Math.min(...s.birds.map((b) => b.best)); };
  const [easy, mid, hard] = [0.1, 0.5, 0.85].map(lap); assert.ok(easy > hard * 1.12 && easy < hard * 1.3, `${easy} against ${hard}`); assert.ok(mid > hard * 1.06 && mid < easy * 0.96, `${mid}`);
});

test('arcade driving: far quicker through corners, and full lock with the foot flat never spins the car', () => {
  const worst = (id, venue, feel) => { const s = new PartySim(id, [{ key: 'a', name: 'A', human: 0, mods: {}, look: {} }], { seed: 'c', extra: { car: { venue, laps: 3, field: 1, damage: 0, rules: false, feel } } }); s.film = 0.1; let most = 0; for (let n = 0; n < 60 * 45; n++) { s.step([s.flag === 'plan' ? { jump: n % 20 < 2 } : { analog: true, throttle: 1, jump: s.flag === 'green' && s.birds[0].gear < 1, steer: n % 240 < 120 ? 1 : -1 }]); const c = s.birds[0].mind.c; if (c.vx > 12 && !s.birds[0].scrape) most = Math.max(most, Math.abs(Math.atan2(c.vy, c.vx))); s.birds[0].events.length = 0; s.marks.length = 0; } return most; };
  for (const [id, venue] of [['formula', 'monza'], ['flockcar', 'daytona']]) assert.ok(worst(id, venue, 'arcade') < 0.3, id); const g = GAMES.formula.variant({ car: { feel: 'nonsense' } }); assert.equal(g.o.feel, 'sport');
});

test('standing start: neutral cannot jump the start, must shift up even on automatic, then automatic takes over', () => {
  const s = new PartySim('formula', [{ key: 'a', name: 'A', human: 0, mods: {}, look: {} }], { seed: 'n1', extra: { car: { venue: 'spielberg', laps: 3, field: 1, damage: 0, rules: true } } });
  s.film = 0.02; for (let n = 0; n < 200 && s.flag !== 'grid'; n++) s.step([s.flag === 'plan' ? { jump: n % 10 < 2 } : {}]);
  const b = s.birds[0]; assert.equal(s.flag, 'grid'); assert.equal(b.gear, 0);
  // Full throttle in neutral during red lights: revs climb, car never moves, no jump start
  for (let n = 0; n < 180; n++) s.step([{ analog: true, throttle: 1 }]);
  assert.equal(b.gear, 0); assert.ok(b.rpm > b.mind.spec.idle * 1.5); assert.ok(b.mind.c.vx < 0.05); assert.ok(!b.jumped && b.pen === 0);
  // Wait for lights out while still in neutral: still does not move until shifting up
  while (s.flag === 'grid') s.step([{ analog: true, throttle: 1 }]);
  for (let n = 0; n < 30; n++) s.step([{ analog: true, throttle: 1 }]);
  assert.equal(b.gear, 0); assert.ok(b.mind.c.vx < 0.1);
  // Shift up into 1st on automatic: launches and automatic shifts up through gears
  s.step([{ analog: true, throttle: 1, jump: true }]);
  assert.equal(b.gear, 1);
  for (let n = 0; n < 360; n++) s.step([{ analog: true, throttle: 1 }]);
  assert.ok(b.gear >= 3, `expected automatic upshift, got gear ${b.gear}`); assert.ok(b.mind.c.vx > 40);
});

test('stock car races begin with rolling starts already at pace speed', () => {
  for (const venue of ['daytona', 'austin']) {
    const s = new PartySim('flockcar', [{ key: 'a', name: 'A', human: 0, mods: {}, look: {} }], { seed: 'r1', extra: { car: { venue, laps: 3, field: 1, damage: 0, rules: true } } });
    s.film = 0.02; for (let n = 0; n < 200 && s.flag !== 'grid'; n++) s.step([s.flag === 'plan' ? { jump: n % 10 < 2 } : {}]);
    assert.equal(s.flag, 'grid'); assert.ok(s.pace && s.pace.v > 15, `${venue} pace car rolling`); assert.ok(s.birds[0].mind.c.vx > 12 && s.birds[0].mind.c.gear >= 1, `${venue} car rolling in gear`);
  }
});

test('pauseCamera updates live camera, sim FOV, and halo post immediately and persists', () => {
  const save = { players: [{ cars: cleanCars(null) }] };
  const live = { human: 0, camera: 0, cars: cleanCars(null) };
  let screen = null, html = '', actions = {}, pick = null, persisted = 0;
  const ctx = {
    session: () => ({ sim: { game: { kind: 'grand' } }, humans: [live] }),
    save: () => save,
    persist: () => { persisted++; },
    btn: (label, act) => `<button data-do="${act}">${label}</button>`,
    show: (fn, id) => { screen = id; [html, actions] = fn(); },
    pickOne: (cfg) => { pick = cfg; },
  };
  pauseCamera(ctx, () => { screen = 'pause'; });
  assert.equal(screen, 'camera-menu');
  assert.ok(html.includes('Middle beam of the halo'));
  assert.ok(html.includes('Shown'));
  // Toggle halo middle bar off
  actions.post();
  assert.equal(live.cars.post, false);
  assert.equal(save.players[0].cars.post, false);
  assert.ok(html.includes('Hidden'));
  assert.equal(persisted, 1);
  // Switch live camera to Cockpit (2)
  actions.view();
  pick.set(2);
  assert.equal(live.camera, 2);
  assert.equal(live.cars.view, 'cockpit');
  assert.equal(save.players[0].cars.view, 'cockpit');
  // Switch live camera to Trackside (4) without overwriting saved default view
  pick.set(4);
  assert.equal(live.camera, 4);
  assert.equal(save.players[0].cars.view, 'cockpit');
  // Change Sim rig FOV
  actions.field();
  pick.set(46);
  assert.equal(live.cars.field, 46);
  assert.equal(save.players[0].cars.field, 46);
  // Stock car hides the halo toggle
  const stockCtx = { ...ctx, session: () => ({ sim: { game: { kind: 'stock' } }, humans: [live] }) };
  pauseCamera(stockCtx, () => {});
  assert.ok(!html.includes('Middle beam of the halo'));
});

test('finish estimates remaining drivers so leader penalties cost places, and waits for all humans in 2-player', () => {
  // 1-player Formula: leader finishes with a 10s penalty while P2 is still on track ~3s back
  const s = new PartySim('formula', [{ key: 'a', name: 'Leader', human: 0, mods: {}, look: {} }, { key: 'b', name: 'Chaser', human: -1, mods: {}, look: {} }], { seed: 'p1', extra: { car: { venue: 'monza', laps: 3, field: 2, damage: 0, rules: true } } });
  s.time = 1; s.films = false; s.film = 0; s.flag = 'green'; s.checkered = true; s.flagAt = 100; s.clock = 107; s.laps = 3; s.twoKinds = false;
  const [lead, chaser] = s.birds;
  lead.fin = 1; lead.laps = 3; lead.time2 = 100; lead.pen = 10; lead.lap = 3; lead.mind.p.s = 50; lead.mind.prev = 50; lead.run = 3 * s.track.len + 50;
  chaser.fin = 0; chaser.lap = 2; chaser.mind.p.s = s.track.len - 180; chaser.mind.prev = s.track.len - 180; chaser.run = 3 * s.track.len - 180; chaser.last = s.track.len / 60; chaser.mind.c.vx = 60;
  s.finishers = 1; s.tail = 7.1;
  s.step([{}]);
  assert.equal(s.flag, 'over');
  assert.equal(chaser.place, 1, 'chaser wins after leader 10s penalty is applied against estimated finish time');
  assert.equal(lead.place, 2, 'penalized leader drops to 2nd');
  assert.ok(chaser.fin > 0 && chaser.laps === 3 && chaser.time2 > 107 && chaser.time2 < 111);

  // 2-player: tail does NOT start while second human is still on track
  const s2 = new PartySim('formula', [{ key: 'a', name: 'P1', human: 0, mods: {}, look: {} }, { key: 'b', name: 'P2', human: 1, mods: {}, look: {} }], { seed: 'p2', extra: { car: { venue: 'monza', laps: 3, field: 2, damage: 0, rules: true } } });
  s2.time = 1; s2.films = false; s2.film = 0; s2.flag = 'green'; s2.checkered = true; s2.flagAt = 100; s2.clock = 105; s2.laps = 3;
  s2.birds[0].fin = 1; s2.birds[0].laps = 3; s2.birds[0].time2 = 100;
  s2.birds[1].fin = 0; s2.birds[1].dnf = false; s2.birds[1].lap = 2; s2.birds[1].mind.p.s = s2.track.len * 0.5; s2.birds[1].mind.prev = s2.track.len * 0.5; s2.birds[1].run = 2.5 * s2.track.len;
  for (let i = 0; i < 60; i++) s2.step([{}, {}]);
  assert.equal(s2.tail, 0, 'finish tail waits while P2 is still on track');
  assert.notEqual(s2.flag, 'over');
});
