// The rotation and the tired legs of Flamingsketball: everybody has a place on the floor, the bench covers those places, a tired bird is slower and cannot fill its tank again, and the HUD says how much is left.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { FLOOR } from '../src/party/hoops.js';
import { ceiling, energyOf, playerLabel } from '../src/party/sportRotation.js';
import { changes, coverFor, legs, tire, touchOf, wide } from '../src/party/hoopsCoach.js';
import { openBoard, rowsOf } from '../src/party/hoopsBoard.js';
import { hoopsHUD } from '../src/party/hoopsHUD.js';

const PLACES = ['PG', 'SG', 'SF', 'PF', 'C'], { HX } = FLOOR, DEAL = { size: 3, secs: 120, periods: 4, calls: 'full' };
const card = (pos) => ({ r: Array(12).fill(78), ovr: 74, type: 'Powerhouse', bt: {}, pos, ...(pos === 4 ? { big: [84, 262] } : {}) });
const benchOf = (poses) => [poses.map((p, i) => ({ name: `Bench0${i}`, look: {}, mods: {}, skill: 0.5, card: card(p) })), poses.map((p, i) => ({ name: `Bench1${i}`, look: {}, mods: {}, skill: 0.5, card: card(p) }))];
const field = (n, humans = []) => Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: humans.indexOf(i), mods: {}, look: {}, skill: 0.6 }));
/** A match past the tip. n birds, bench: the places the reserves cover, if any. */
const start = (n, humans = [], deal = {}, seed = 'R') => { const s = new PartySim('hoops', field(n, humans), { seed, extra: { deal: { ...DEAL, ...deal } } }); while (s.phase === 'countdown' || s.tip) s.step([]); return s; };
const lay = (s, spots = {}) => { s.tip = s.inb = s.free = null; s.birds.forEach((b, i) => Object.assign(b, { x: -18 + i * 0.1, z: (i - 3) * 2.6, y: 0, vx: 0, vz: 0, vy: 0, speed: 0, stun: 0, snag: 0, knock: 0, burst: 0, deke: 0, grounded: true, aim: null, slam: null, grab: 0, screen: null, picked: false, post: false, key: 0, idle: 0, asked: -99 }, spots[i])); };
const hold = (s, b) => { Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, missed: false, lob: false, from: -1, x: b.x, z: b.z }); s.side = b.team; s.shot = s.long; s.front = true; b.safe = 9; b.trip = false; };

test('every bird has a place on the floor, starters and bench alike, and it walks to the bench with the bird', () => {
  const s = start(6, [0, 1], { bench: benchOf([0, 1, 4]) });
  for (const b of s.birds) assert.ok(PLACES.includes(b.position), `${b.name}: ${b.position}`);
  for (const p of s.squad.flat()) assert.ok(PLACES.includes(p.position), `${p.name}: ${p.position}`);
  assert.deepEqual(s.squad[0].map((p) => p.position), ['PG', 'SG', 'C'], 'the place on the card is the place the bird plays');
  const pg = s.birds.find((b) => b.team === 0 && b.position === 'PG'), reserve = s.squad[0].find((p) => p.position === 'PG'), name = reserve.name, was = pg.name, resWho = reserve.who;
  assert.ok(pg && reserve); s.coach[0].subs[pg.who] = resWho; lay(s); changes(s);
  const on = s.birds.find((b) => b.who === resWho);
  assert.equal(on.position, 'PG', 'the place travels with the bird onto the court'); assert.equal(on.name, name);
  assert.equal(s.squad[0].find((p) => p.name === was).position, 'PG', 'and to the bench with the tired one');
  assert.equal(s.birds.filter((b) => b.team === 0 && b.position === 'PG').length, 1, 'nobody doubles up on the court');
});

test('a label says who and where once, is cut rather than squeezed, and never needs a column of its own', () => {
  const b = { name: 'Ivica Reedbeak', position: 'C' };
  assert.equal(playerLabel(b), 'Ivica Reedbeak, C'); assert.equal(playerLabel(b, 'PF'), 'Ivica Reedbeak, PF');
  const cut = playerLabel(b, undefined, 12); assert.ok(cut.length <= 12 && cut.endsWith(', C') && cut.startsWith('Ivica'), cut);
  assert.equal(playerLabel(b, undefined, 6), 'Ivica…', 'with no room for the place, the name alone is cut');
  assert.equal(playerLabel({ name: 'Centre Bird C', position: 'C' }), 'Centre Bird C', 'the place is not said twice');
  const s = start(6, [0, 1], { bench: benchOf([0, 1, 4]) }), all = [...s.birds, ...s.squad.flat()];
  const shown = all.map((q) => playerLabel(q));
  assert.equal(new Set(shown).size, shown.length, 'every athlete has a label of his own');
  for (const q of all) assert.equal(shown.filter((t) => t === playerLabel(q)).length, 1);
});

test('legs: a match drains them, the bench brings them back, and a tired bird cannot fill its tank again', () => {
  const s = start(6, [0, 1], { bench: benchOf([0, 1, 4]) }), b = s.birds[0], r = s.squad[0][0];
  r.energy = 0.4; tire(s, 20); assert.ok(b.energy < 1, `${b.energy} after twenty seconds`); assert.ok(r.energy > 0.4, 'the bench gets its breath back');
  for (let i = 0; i < 400; i++) tire(s, 1); assert.ok(b.energy < 0.8, `a starter is well down by the end: ${b.energy}`);
  b.energy = 0.5; assert.ok(Math.abs(legs(b) - 0.95) < 1e-12 && Math.abs(touchOf(b) - 0.96) < 1e-12 && Math.abs(ceiling(b) - 0.84) < 1e-12);
  b.energy = 1; assert.equal(legs(b), 1); assert.equal(touchOf(b), 1); assert.equal(ceiling(b), 1);
  b.energy = 0; assert.equal(legs(b), 0.9); assert.equal(ceiling(b), 0.68); assert.equal(energyOf(b), 0);
  // the sprint: the tank fills no further than the ceiling, and running spends it at the plain rate with nothing on top
  const run = (b, dt, secs) => { for (let i = 0; i < secs * 60; i++) s.move(b, 0, 0, {}, dt); };
  b.energy = 0.5; b.wind = 0.2; b.sprint = false; b.blown = true; run(b, 1 / 60, 20);
  assert.ok(Math.abs(b.wind - ceiling(b)) < 1e-9, `a rest fills to ${b.wind}, not past the ceiling of ${ceiling(b)}`);
  b.wind = 1; run(b, 1 / 60, 2); assert.ok(b.wind <= ceiling(b) + 1e-9, `${b.wind} above ${ceiling(b)}`);
  b.wind = ceiling(b); b.blown = false; s.move(b, 1, 0, { run: true }, 1 / 60);
  const plain = 1 / 60 / (5 * b.S.tank ** 0.5);
  assert.ok(Math.abs(b.wind - (ceiling(b) - plain)) < 1e-9, `one step of sprint spent ${ceiling(b) - b.wind}, not ${plain}`);
  b.energy = 1; b.wind = 0.5; run(b, 1 / 60, 1); assert.ok(b.wind > 0.5, 'a fresh bird fills up as it always did');
});

test('a tired bird runs slower and shoots a little worse, and neither is counted twice', () => {
  const s = start(6, [0, 1]), b = s.birds[0]; lay(s); hold(s, s.birds[1]);
  Object.assign(b, { guarding: true, hands: 0, planted: 0, burst: 0, snag: 0, deke: 0, inp: { wx: 0, wz: 1 } });
  b.energy = 1; const fresh = s.game.stand(s, b).max; b.energy = 0.4; const tired = s.game.stand(s, b).max;
  assert.ok(tired < fresh && Math.abs(tired / fresh - legs(b)) < 1e-9, `${tired} against ${fresh}`);
  const h = { x: HX, z: 0, dx: 1 }, shot = (e) => { lay(s); hold(s, s.birds[1]); b.energy = e; return wide(s, b, 'jumper', h); };
  assert.ok(shot(1) > shot(0), 'tired legs take the edge off a shot');
  assert.ok(Math.abs(shot(1) / touchOf({ energy: 1 }) - shot(0) / touchOf({ energy: 0 })) < 0.02, 'and only once');
});

test('at a whistle the tired go off for the same place on the floor, and nobody plays out of place while a rested bird of that place waits', () => {
  const s = start(6, [], { bench: benchOf([0, 1, 4]) }), B = s.squad[0], pg = s.birds.find((b) => b.team === 0 && b.position === 'PG'), tired = pg.name;
  lay(s); assert.equal(pg.position, 'PG'); pg.energy = 0.2; B[0].energy = 0.15; B[1].energy = 1; B[2].energy = 1;
  assert.equal(coverFor(s, B, pg, new Set()), null, 'the only other point guard is as tired: nobody comes on out of place for a rest');
  B[0].fouls = 6; const cover = coverFor(s, B, pg, new Set()); assert.ok(cover && cover.position !== 'PG', 'with no point guard left, the freshest bird of any place covers');
  B[0].fouls = 0; B[0].energy = 1; assert.equal(coverFor(s, B, pg, new Set()), B[0], 'a rested point guard comes first');
  changes(s);
  assert.equal(pg.position, 'PG'); assert.equal(pg.name, 'Bench00'); assert.equal(s.swaps, 1, 'one swap, not a shuttle');
  assert.equal(s.squad[0].find((p) => p.name === tired).energy, 0.2, 'the tired one is on the bench with his own breath');
});

test('a foul-out is always covered, a manual swap is done as asked, your own bird is left alone, and nobody is pulled about twice in a wink', () => {
  const s = start(6, [0], { bench: benchOf([0, 1, 4]) }), B = s.squad[0], mine = s.birds.find((q) => q.team === 0 && q.human >= 0);
  lay(s); hold(s, s.birds[1]);
  const out = s.birds.find((q) => q.team === 0 && q.human < 0), was = out.name; out.fouls = 6; changes(s);
  assert.equal(s.birds.some((q) => q.fouls >= 6), false, 'six fouls and off'); assert.ok(s.birds.find((q) => q.who === out.who).name.startsWith('Bench'), `${was} was replaced`);
  const next = s.birds.find((q) => q.team === 0 && q.human < 0 && q.who !== out.who), asked = B.find((p) => p.fouls < 6 && p.who !== out.who), askedName = asked.name, askedWho = asked.who;
  s.coach[0].subs[next.who] = askedWho; changes(s);
  assert.equal(s.birds.find((q) => q.who === askedWho).name, askedName, 'the change the coach asked for');
  const mineWho = mine.who, mineName = mine.name; mine.energy = 0.05; mine.asked = -99; changes(s);
  assert.equal(s.birds.find((q) => q.who === mineWho).name, mineName, 'a player’s own bird is never taken off behind their back');
  const just = s.birds.find((q) => q.team === 0 && q.human < 0 && q.asked > -9); if (just) { const who = just.who, name = just.name; just.energy = 0.05; changes(s); assert.equal(s.birds.find((q) => q.who === who).name, name, 'a bird just on stays on for a while'); }
});

test('late in a close one the rested starters come back for the finish, place for place', () => {
  const s = start(6, [], { bench: benchOf([0, 1, 4]) }), B = s.squad[0], pg = s.birds.find((b) => b.team === 0 && b.position === 'PG'), starter = pg.name, res = B.find((p) => p.position === 'PG'), resName = res.name, resWho = res.who, pgWho = pg.who;
  lay(s); s.coach[0].subs[pgWho] = resWho; changes(s); const on = s.birds.find((b) => b.who === resWho); assert.equal(on.name, resName);
  s.period = s.deal.periods; s.clock = 24; s.goals = [40, 38]; on.energy = 0.45; on.asked = -99; B.find((p) => p.name === starter).energy = 0.9;
  changes(s); const now = s.birds.find((b) => b.who === pgWho);
  assert.equal(now.name, starter, 'the rested starter finishes it'); assert.equal(now.position, 'PG', 'in his own place');
  assert.equal(B.find((p) => p.name === resName).energy, 0.45, 'and the tired one sits with his own breath');
  s.goals = [40, 20]; s.clock = 100; now.energy = 0.45; now.asked = -99; changes(s); assert.equal(s.birds.find((b) => b.who === pgWho).name, starter, 'not in a game that is over');
});

test('the box score keeps the bare name in its cell and shows the place beside it, both sides and the bench', () => {
  const s = start(6, [0, 1], { bench: benchOf([0, 1, 4]) });
  for (const b of s.birds) b.pts = b.id; for (const p of s.squad.flat()) p.energy = 0.5;
  const T = s.game.sheet(s);
  for (const [t, table] of T.entries()) { const folk = [...s.birds.filter((b) => b.team === t), ...s.squad[t]];
    for (const r of table.rows.slice(0, -1)) { assert.equal(typeof r.cells[0], 'string'); assert.ok(!r.cells[0].includes(', '), `a raw cell holds the bare name: ${r.cells[0]}`);
      const who = folk.find((p) => p.name === r.cells[0]); assert.ok(who, `${r.cells[0]} is one of theirs`); assert.equal(r.place, who.position, `${r.cells[0]} plays ${who.position}`); }
    assert.ok(table.rows.slice(0, -1).some((r) => s.squad[t].some((p) => p.name === r.cells[0])), `the bench is in the ${t} table`);
    assert.equal(table.rows.at(-1).place, undefined, 'the team row is nobody'); }
  // and on the screen each one is drawn once, with one place and not two
  s.pause = 5; const said = hud(s, s.humans());
  for (const q of [...s.birds, ...s.squad.flat()]) { const label = `${q.name}, ${q.position}`; const shown = said.filter((x) => x.startsWith(q.name)).map((x) => (x.match(/, (PG|SG|SF|PF|C)/g) ?? []).length);
    assert.ok(shown.every((n) => n === 1), `${label} said the place ${shown.join('/')} times`); assert.ok(said.some((x) => x === label || (x.startsWith(q.name) && x.endsWith(`, ${q.position}`))), `${label} is in the box score`); }
});

test('somebody out of place carries his own place, once, on the court and on the bench', () => {
  const s = start(6, [0], { bench: benchOf([1, 4]) }), B = s.squad[0], pg = s.birds.find((b) => b.team === 0 && b.position === 'PG'), name = pg.name;
  lay(s); hold(s, s.birds[1]);
  assert.deepEqual(B.map((p) => p.position), ['SG', 'C'], 'nobody on the bench plays the point');
  const resName = B[0].name; pg.energy = 0.2; B.forEach((p) => { p.energy = 1; }); changes(s);
  assert.equal(s.swaps, 1, 'the tired point guard goes off for a reserve out of place');
  assert.equal(pg.name, resName); assert.equal(pg.position, 'SG', 'on the court he is the small forward he always was, not the point');
  const out = s.squad[0].find((p) => p.name === name); assert.ok(out); assert.equal(out.position, 'PG', 'and the tired point guard keeps his own place on the bench');
  const folk = [...s.birds.filter((b) => b.team === 0), ...s.squad[0]];
  for (const q of folk) { const label = playerLabel(q), places = (label.match(/, (PG|SG|SF|PF|C)$/g) ?? []).length;
    assert.equal(places, 1, `${label} says the place ${places} times`); assert.ok(label.startsWith(q.name), label);
    if (q !== out) assert.notEqual(q.position, 'PG', `only the point guard plays the point: ${label}`); }
  assert.equal(new Set(folk.map((q) => playerLabel(q))).size, folk.length, 'no two labels alike');
  assert.equal(playerLabel(pg), `${resName}, SG`);
});

test('a close finish never takes a player’s own bird, or a locked one, off the floor', () => {
  const s = start(8, [0, 1], { bench: benchOf([0, 1, 4]) }); lay(s); hold(s, s.birds[1]);
  s.period = s.deal.periods; s.clock = 20; s.goals = [30, 28];
  const mine = s.birds.find((b) => b.team === 0 && b.human >= 0), free = s.birds.filter((b) => b.team === 0 && b !== mine);
  const lockedBird = free[0]; lockedBird.pilot = 3; lockedBird.lock = 3; lockedBird.owner = -1;
  const owned = free[1]; owned.owner = 2; owned.pilot = -1;
  for (const b of [mine, lockedBird, owned, free[2]]) { b.energy = 0.2; b.asked = -99; }
  const was = [mine, lockedBird, owned].map((b) => b.name);
  changes(s);
  assert.deepEqual([mine, lockedBird, owned].map((b) => b.name), was, 'the player’s own bird and the birds someone has hold of stay on');
  assert.equal(free[2].name.startsWith('Bench'), true, 'while the coach still rests a bird that is nobody’s');
  assert.ok(s.birds.some((b) => b.name === was[0]) && s.birds.some((b) => b.name === was[1]));
});

test('a timeout fills the tank only as far as the legs allow, and stepping never puts it back above that', () => {
  const s = start(6, [0, 1], { bench: benchOf([0, 1, 4]) }); lay(s); hold(s, s.birds[0]);
  for (const b of s.birds) { b.energy = 0.5; b.wind = 0.1; }
  s.coach[0].left = 2; s.wantRest = 0; s.step([{}]);
  assert.ok(s.pause > 0 && s.next === 'rest', 'the timeout stands');
  for (const b of s.birds) {
    assert.ok(Math.abs(b.wind - ceiling(b)) < 1e-9, `${b.name}: ${b.wind} against a ceiling of ${ceiling(b)}`);
    assert.ok(b.wind < 1, 'a tired bird does not get a full tank at the bench');
  }
  const r = s.squad[0][0]; r.energy = 0.3; r.wind = 1; tire(s, 1);
  assert.ok(Math.abs(r.wind - ceiling(r)) < 1e-9, `the bench fills to its own ceiling: ${r.wind}`);
  for (let i = 0; i < 90; i++) { s.step([{}]); for (const b of s.birds) assert.ok(b.wind <= ceiling(b) + 1e-9, `${b.name} on step ${i}: ${b.wind} over ${ceiling(b)}`); }
});

// ---------- the screen
const canvas = () => { const drawn = [], g = { drawn, fillStyle: '', strokeStyle: '', lineWidth: 0, lineJoin: '', globalAlpha: 1, font: '', textAlign: '', fillRect() {}, strokeRect() {}, beginPath() {}, closePath() {}, moveTo() {}, lineTo() {}, arc() {}, fill() {}, stroke() {}, save() {}, restore() {}, clip() {}, translate() {}, rotate() {}, roundRect() {}, measureText: (t) => ({ width: `${t}`.length * 7 }), fillText: (t) => drawn.push(`${t}`), strokeText() {} }; return g; };
const hud = (s, humans, w = 1280, u = 1) => { const g = canvas(), H = { g, text: (t) => g.drawn.push(`${t}`) }; hoopsHUD(H, { sim: s, humans, view: {}, set: {}, input: { families: () => ['sony'] } }, w, 720, u); return g.drawn; };

test('the card says how much is left in whole numbers, and says so when it runs out', () => {
  const s = start(6, [0, 1], { bench: benchOf([0, 1, 4]) }); lay(s); hold(s, s.birds[0]);
  const [a, b] = s.humans(); a.energy = 1; b.energy = 0.33;
  let said = hud(s, s.humans());
  assert.ok(said.includes('100%'), said.join(' | ')); assert.ok(said.includes('Low 33%'), 'a tired bird is told so');
  assert.ok(said.some((t) => t.endsWith(playerLabel(a))) && said.some((t) => t.endsWith(playerLabel(b))), 'and every card says who and where');
  a.name = 'Bartholomew Featherstonehaugh'; said = hud(s, [...s.humans(), ...s.birds.filter((q) => q.team === 0 && q.human < 0), s.birds[3]], 640, 0.5);
  const long = said.find((t) => t.includes('Barth')); assert.ok(long && long.includes('…') && long.length < a.name.length, `${long} on a card of ${a.name}`);
  s.pause = 5; for (const q of s.humans()) openBoard(s, q, 20); said = hud(s, s.humans());
  for (const q of rowsOf(s, 0)) assert.ok(said.some((t) => t.startsWith(q.name.slice(0, 5)) && t.endsWith(`, ${q.position}`) || t.startsWith(`${q.name.slice(0, 5)}`)), `${playerLabel(q)} is on the board`);
  assert.ok(said.some((t) => /^\d+%$/.test(t)), 'and every row has its breath beside it');
});
