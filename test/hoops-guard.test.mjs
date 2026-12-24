// Defence by position: a body between the ball and the basket, wings up at the price of slow feet, shots at the rim, and who touched it last.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { COURT } from '../src/party/hoopsGame.js';
import { FLOOR, GUARD, TOUCH, coverWord, pressure } from '../src/party/hoops.js';
const start = (n = 2, people = [0], seed = 'G') => { const s = new PartySim('hoops', Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: people.indexOf(i), mods: {}, look: {}, skill: 0.6 })), { seed, extra: { deal: { size: n / 2, secs: 120 } } }); for (let k = 0; s.phase !== 'play' && k < 900; k++) s.step([]); s.tip = s.inb = null; s.asleep = false; s.front = true; return s; };
const put = (s, i, o) => Object.assign(s.birds[i], { y: 0, vx: 0, vy: 0, vz: 0, grounded: true, stun: 0, hands: 0, grab: 0, aim: null, slam: null }, o), hold = (s, i) => { Object.assign(s.ball, { by: i, last: i, mode: 'held', t: 0, off: false }); s.side = s.birds[i].team; }, quiet = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
const at = (gap, o = {}, turn = 0) => { const s = start(); put(s, 0, { x: 14, z: 0 }); put(s, 1, { x: 14 + gap * Math.cos(turn), z: gap * Math.sin(turn), ...o }); return pressure(s, COURT, s.birds[0]); };
test('a contest is a body between the ball and the basket, light from about four feet and stronger with every step', () => {
  assert.equal(at(GUARD + 0.1), 0); assert.equal(coverWord(at(GUARD - 0.05)), 'light'); const steps = [3.7, 3.2, 2.7, 2.2, TOUCH].map((g) => at(g)); steps.reduce((a, b) => { assert.ok(b > a); return b; }); assert.ok(['heavy', 'smothered'].includes(coverWord(at(TOUCH))));
  assert.ok(at(2, {}, Math.PI / 2) < 0.06, 'beside is no contest'); assert.equal(at(2, {}, Math.PI), 0, 'nor is behind'); assert.ok(at(2, {}, 0.9) < at(2) && at(2, {}, 0.9) > 0.2);
  for (const g of [3.5, 2.5, TOUCH]) { const up = at(g, { hands: 1 }) - at(g); assert.ok(up > 0.05 && up < 0.2, `wings up: ${up}`); assert.ok(at(g, { grounded: false, y: 1 }) > at(g, { hands: 1 })); }
});
test('wings up, on the stick up or down, costs speed', () => {
  const run = (pad) => { const s = start(2, [-1, 0]); s.birds[1].human = 0; s.birds[0].human = -1; s.birds[0].mind.t = 99; put(s, 0, { x: 14, z: 0 }); put(s, 1, { x: 17, z: -10 }); hold(s, 0); let hands = 0, z = 0; for (let k = 0; k < 60; k++) { put(s, 0, { x: 14, z: 0 }); hold(s, 0); s.shot = 20; s.step([{ mx: 0, my: 0, ...pad }]); hands = s.birds[1].hands; z = Math.max(z, Math.hypot(s.birds[1].x - 17, s.birds[1].z + 10)); quiet(s); } return { hands, z }; };
  const walk = run({ my: 1 }), up = run({ my: 1, ay: 1 }), down = run({ my: 1, ay: -1 }), side = run({ my: 1, ax: 1 }); assert.equal(walk.hands, 0); assert.equal(up.hands, 1); assert.equal(down.hands, 1); assert.equal(side.hands, 0); assert.ok(walk.z > 2, `${walk.z}`); assert.ok(up.z < walk.z * 0.8, `${up.z} ${walk.z}`);
});
const rate = (x, gap, o = {}, n = 150) => { let made = 0; for (let i = 0; i < n; i++) { const s = start(2, [0], `S${i}`), b = s.birds[0], f = s.birds[1]; let up = true; put(s, 0, { x, z: 0 }); hold(s, 0); b.psi = Math.PI / 2; b.aim = { t: -0.1, best: 0.28, kind: 'layup' }; for (let k = 0; k < 200 && s.ball.mode !== 'net' && s.ball.mode !== 'loose'; k++) { Object.assign(b, { x, z: 0, vx: 0, vz: 0 }); Object.assign(f, { x: x + gap, z: 0, y: 0, vx: 0, vz: 0, stun: 0, ...o }); f.mind.t = 9; f.mind.inp = { wx: 0, wz: 0, hands: o.hands }; if (b.aim && b.aim.t >= b.aim.best) up = false; const flew = s.ball.mode === 'shot'; s.step([{ sq: up }]); quiet(s); if (s.free || s.inb || (flew && s.ball.mode === 'held')) break; } if (s.ball.mode === 'net') made++; } return made / n; };
test('a lay-up always has a chance: nearly sure when open, and still a fair one with a defender chest to chest, wings up', () => {
  const x = FLOOR.HX - 3, open = rate(x, -9), tight = rate(x, TOUCH, { hands: 1 }), say = JSON.stringify({ open, tight }); assert.ok(open > 0.9, say); assert.ok(tight > 0.3 && tight < open - 0.15, say);
});
test('a block out of bounds is still the shooter\'s side, unless it goes out off them', () => {
  const out = (last) => { const s = start(4, [0]); for (const b of s.birds) { b.mind.t = 9; b.mind.inp = { wx: 0, wz: 0 }; } put(s, 0, { x: 20, z: 5 }); put(s, 1, { x: -10, z: 0 }); put(s, 2, { x: -5, z: 9 }); put(s, 3, { x: -5, z: -9 }); hold(s, 0); s.shot = 9; Object.assign(s.ball, { by: -1, last, mode: 'loose', off: true, missed: true, x: 20, z: FLOOR.CZ - 0.2, y: 2, vx: 0, vz: 9, vy: 0 }); for (let k = 0; k < 60 && !s.inb; k++) s.step([]); return s; };
  const s = out(1); assert.equal(s.inb.team, 0); assert.ok(s.shot > 5 && s.shot < 10, 'and the shot clock goes on'); assert.match(s.call.text, /off Bird1$/); assert.equal(out(0).inb.team, 1);
  const w = start(4, [0]); put(w, 0, { x: 14, z: 0, y: 1, grounded: false }); put(w, 1, { x: 15, z: 0, y: 2, vy: 3, grounded: false }); put(w, 2, { x: -5, z: 9 }); put(w, 3, { x: -5, z: -9 }); Object.assign(w.ball, { by: -1, last: 0, mode: 'shot', how: 'jumper', pts: 2, hoop: 0, t: 0.25, x: 14.6, z: 0, y: 5, vx: 4, vz: 0, vy: 4 }); w.side = 0; w.step([]); assert.equal(w.ball.mode, 'loose'); assert.equal(w.ball.last, 1, 'the blocker touched it last');
  Object.assign(w.ball, { t: 0.3, x: 8, z: 0, y: 2, vx: -6, vz: 0, vy: 0 }); put(w, 0, { x: 7.4, z: 0, grab: 1 }); put(w, 1, { x: 20, z: 0 }); w.step([]); assert.equal(w.ball.last, 0, 'now it is off the shooter'); assert.ok(w.ball.vx > 0);
});
