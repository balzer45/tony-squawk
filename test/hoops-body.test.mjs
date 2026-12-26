// Bodies, the ball and screens: weight decides, a boxed-out rival stays out, the ball bounces and jumps off wings, and a called screen stands as long as the button is down.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { FLOOR } from '../src/party/hoops.js';
import { press, carom, sealed } from '../src/party/hoopsBody.js';
import { tread } from '../src/party/tread.js';
import { order } from '../src/party/hoopsOrders.js';
import { levelOf } from '../src/party/hoopsSliders.js';
const make = (n, people = [0], seed = 'B', mods = () => ({})) => { const s = new PartySim('hoops', Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: people.indexOf(i), mods: mods(i), look: {}, skill: 0.6 })), { seed, extra: { deal: { size: n / 2, secs: 120, calls: 'full' } } }); for (let k = 0; (s.phase !== 'play' || s.tip) && k < 1500; k++) s.step([]); s.inb = s.free = null; s.asleep = false; s.front = true; return s; };
const put = (s, i, o) => Object.assign(s.birds[i], { y: 0, vx: 0, vy: 0, vz: 0, grounded: true, stun: 0, hands: 0, grab: 0, swipe: 0, aim: null, slam: null, picked: false, trip: false }, o), hold = (s, i) => { const b = s.birds[i]; Object.assign(s.ball, { by: i, last: i, mode: 'held', t: 0, off: false, ph: '', x: b.x + 0.8, y: 1.5, z: b.z }); s.side = b.team; }, still = (b) => { b.mind.t = 99; b.mind.inp = { wx: 0, wz: 0 }; };

test('two bodies: the heavier one keeps its ground', () => {
  const s = make(4), a = s.birds[0], b = s.birds[1]; put(s, 0, { x: 0, z: 0, vx: 5 }); put(s, 1, { x: 1, z: 0 }); a.S = { ...a.S, dash: 2, steady: 2 }; b.S = { ...b.S, dash: 0.7, steady: 0.7 }; press(s, a, b, 1, 0, 0.4); assert.ok(-a.x < b.x - 1, `${-a.x} against ${b.x - 1}`); assert.ok(b.vx > 2.5, `${b.vx}`); assert.ok(Math.abs(b.x - a.x - 1.4) < 1e-9);
});
test('the dribble: the ball falls, hits the floor and comes back up to the wing, about twice in a second and a half', () => {
  const s = make(2, [0]); put(s, 0, { x: 0, z: 0 }); put(s, 1, { x: -20, z: 8 }); still(s.birds[1]); hold(s, 0); let bounces = 0, lo = 9, hi = 0, jump = 0, was = null; for (let i = 0; i < 180; i++) { s.step([{ mx: -0.6 }]); const o = s.ball; if (i > 10) { lo = Math.min(lo, o.y); hi = Math.max(hi, o.y); jump = Math.max(jump, Math.abs(o.y - was)); } was = o.y; bounces += s.birds[0].events.filter((e) => e.type === 'dribble').length; s.birds[0].events.length = 0; }
  assert.ok(bounces >= 4 && bounces <= 7, `${bounces}`); assert.ok(lo < 0.5 && hi > 1.3 && hi < 2.8, `${lo} to ${hi}`); assert.ok(jump < 0.3, `never jumps: ${jump}`);
});
test('a wing that gets to the ball knocks it loose, one that is too far away or behind the body does not', () => {
  const go = (gap, turn) => { let n = 0; for (let k = 0; k < 40; k++) { const s = make(2, [0], `P${k}`); put(s, 0, { x: 0, z: 0, psi: Math.PI / 2 }); put(s, 1, { x: gap * Math.cos(turn), z: gap * Math.sin(turn), psi: Math.atan2(-Math.cos(turn), -Math.sin(turn)) }); still(s.birds[1]); hold(s, 0); for (let i = 0; i < 20 + k % 12; i++) { s.step([{}]); put(s, 0, { x: 0, z: 0 }); } s.birds[1].mind.inp = { wx: 0, wz: 0, steal: true }; for (let i = 0; i < 20 && s.ball.by === 0; i++) s.step([{}]); if (s.ball.by !== 0) n++; } return n; };
  const side = Math.max(go(1.9, 0.6), go(1.9, -0.6)), back = go(1.9, Math.PI), far = go(3.6, 0); assert.ok(side > 4, `from the ball side ${side}`); assert.ok(back < side, `through the back ${back}`); assert.equal(far, 0);
});
test('a pass into somebody who is not looking bounces off them, and out off them is the other side\'s ball', () => {
  const s = make(4, [0]); for (const b of s.birds) still(b); put(s, 0, { x: 0, z: 12 }); put(s, 1, { x: 6, z: 12.3, psi: Math.PI / 2, grab: 2 }); put(s, 2, { x: 14, z: 12 }); put(s, 3, { x: -15, z: -9 }); hold(s, 0); Object.assign(s.ball, { by: -1, mode: 'pass', to: 2, last: 0, t: 0.2, x: 3, y: 2, z: 12, vx: 22, vz: 0, vy: 1 }); let hit = false; for (let i = 0; i < 30; i++) { s.birds[1].grab = 2; s.step([{}]); if (s.ball.last === 1) { hit = true; break; } } assert.ok(hit); assert.equal(s.ball.mode, 'loose'); assert.ok(s.ball.vx < 6, `${s.ball.vx}`); assert.ok(s.ball.off);
});
test('a called screen stands while the button is down, and the screener goes to the hoop when it is let go', () => {
  const s = make(6, [0]); put(s, 0, { x: 8, z: 0 }); put(s, 1, { x: 10, z: 0 }); put(s, 2, { x: 11, z: 5 }); put(s, 4, { x: 4, z: -9 }); put(s, 3, { x: 15, z: 6 }); put(s, 5, { x: 12, z: -8 }); hold(s, 0); const keep = () => { for (const i of [1, 3, 5]) { still(s.birds[i]); s.birds[i].vx = s.birds[i].vz = 0; } s.shot = 20; s.birds[0].safe = 1; if (s.ball.by !== 0) hold(s, 0); s.birds.forEach((b) => { b.events.length = 0; }); };
  for (let i = 0; i < 60 * 7; i++) { keep(); s.step([{ l1: true }]); } const Q = s.coach[0].play; assert.equal(Q?.kind, 'pick'); assert.equal(Q.st, 'set', 'seven seconds later it still stands there'); const p = s.birds[Q.by], d = Math.hypot(FLOOR.HX - p.x, p.z); assert.ok(p.screen); for (let i = 0; i < 70; i++) { keep(); s.step([{}]); } assert.ok(!p.screen); assert.ok(Math.hypot(FLOOR.HX - p.x, p.z) < d - 4, 'on its way to the hoop');
});
test('boxing out: whoever stands between a rival and the rebound with the guard button down holds them off', () => {
  const s = make(4, [0]); for (const b of s.birds) still(b); put(s, 0, { x: 24, z: 0 }); put(s, 1, { x: 22.2, z: 0 }); put(s, 2, { x: -10, z: 5 }); put(s, 3, { x: -10, z: -5 }); Object.assign(s.ball, { by: -1, last: 3, mode: 'loose', missed: true, hoop: 0, t: 0, x: 28, y: 6, z: 0, vx: -1, vy: 6, vz: 0 }); s.side = 1; let on = false; for (let i = 0; i < 25; i++) { s.birds[1].mind.inp = { wx: 1, wz: 0 }; s.step([{ l2: true }]); on ||= !!sealed(s, s.birds[1]); } assert.ok(on); assert.ok(s.birds[1].x < s.birds[0].x, 'still behind');
});
test('misses from far away bounce further', () => {
  const far = (from) => { const s = make(2); let sum = 0; for (let i = 0; i < 300; i++) { const o = { x: FLOOR.HX - 0.6, z: 0.3, y: 5, vx: from > 8 ? 9 : 3, vz: 0, vy: from > 8 ? -11 : -7 }; carom(s, o, 0.6 * Math.cos(i), 0.6 * Math.sin(i), { x: FLOOR.HX, z: 0, dx: 1, dz: 0 }, from); const T = (o.vy + Math.sqrt(o.vy ** 2 + 80)) / 20; sum += Math.hypot(o.vx, o.vz) * T; } return sum / 300; }; assert.ok(far(13) > far(3) * 1.3, `${far(13)} ${far(3)}`);
});
test('feet: a hard cut plants first and pushes off after, and nothing drifts on sideways', () => {
  const b = { vx: 9, vz: 0, stride: 0.5, S: { turn: 1, stop: 1, accel: 1, speed: 1 } }; let t = 0; while (b.vz < 7 && t < 60) { tread(b, 0, 1, 9, 1 / 60, {}); t++; } assert.ok(t > 6 && t < 26, `${t} steps`); assert.ok(Math.abs(b.vx) < 0.5, `${b.vx}`); const c = { ...b, vx: 9, vz: 0 }; let x = 0; for (let i = 0; i < 40; i++) { tread(c, 0, 0, 9, 1 / 60, {}); x += c.vx / 60; } assert.equal(c.vx, 0); assert.ok(x < 2, `${x}`);
});
test('the level can be changed in the middle of a match, by whoever hosts it', () => {
  const s = make(4, [0]), was = s.birds[1].skill; assert.ok(order(s, 0, { k: 'level', v: { level: 'rookie' } }), 'a guest may not'); assert.equal(s.birds[1].skill, was); assert.ok(!order(s, 0, { k: 'level', v: { level: 'rookie' } }, true)); const low = s.birds[1].skill; assert.ok(!order(s, 0, { k: 'level', v: { level: 'hof' } }, true)); assert.ok(s.birds[1].skill > low); assert.equal(levelOf(s.dials).level ?? levelOf(s.dials), 'hof');
});
