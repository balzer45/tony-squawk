// The finer points of Flamingsketball: ready wings, pulling a shot back, the hip, slow steps, timed rebounds, turned screens, uneven matches, and feet that go where the bird goes.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { FLOOR } from '../src/party/hoops.js';
import { gift } from '../src/party/hoopsMotion.js';
import { feet } from '../src/party/hoopsSet.js';
import { Steps } from '../src/render/steps.js';
const DEAL = { size: 3, secs: 60, periods: 4, calls: 'full' }, field = (n, humans) => Array.from({ length: n }, (_, i) => ({ key: `K${i}`, name: `Bird${i}`, human: humans.indexOf(i), mods: {}, look: {}, skill: 0.6 }));
const start = (n, humans, seed = 'T') => { const s = new PartySim('hoops', field(n, humans), { seed, extra: { deal: DEAL } }); while (s.phase === 'countdown' || s.tip) s.step([]); return s; }, { HX } = FLOOR;
const lay = (s, spots) => { s.tip = s.inb = s.free = null; s.wantRest = -1; s.birds.forEach((b, i) => Object.assign(b, { x: -13 + i * 0.1, z: (i - 3) * 2.6, y: 0, vx: 0, vz: 0, vy: 0, stun: 0, grounded: true, aim: null, slam: null, grab: 0, snag: 0, bite: 0, picked: false, post: false, screen: null })); for (const i in spots) Object.assign(s.birds[i], spots[i]); };
const hold = (s, b) => { Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, missed: false, lob: false }); s.side = b.team; s.shot = s.long; s.front = true; s.ball.x = b.x; s.ball.z = b.z; b.safe = 0; b.trip = false; };
const play = (s, script, words = new Set()) => { for (const [n, p] of script) for (let i = 0; i < n; i++) { s.step(Array.isArray(p) ? p : [p]); for (const b of s.birds) if (b.grade) words.add(b.grade.text.replace(/ ×\d/, '')); } return words; }, said = (w, t) => assert.ok(w.has(t), `${t}: ${[...w].join(' | ')}`);

test('wings ready before the pass arrives: the shot goes up sooner', () => {
  const run = (ready) => { const s = start(4, [0, 2]), a = s.birds[0], b = s.birds[2]; assert.equal(a.team, b.team); lay(s, { 0: { x: HX - 14, z: 0 }, 2: { x: HX - 13, z: 9 } }); hold(s, a); const w = play(s, [[2, [{ jump: true }, { l2: ready }]]]); let n = 0; while (s.ball.by !== b.id && n++ < 120) play(s, [[1, [{}, { l2: ready }]]], w); assert.equal(s.ball.by, b.id); n = 0; while (!(b.aim?.t >= b.aim?.best) && n++ < 90) play(s, [[1, [{}, { sq: true }]]], w); return { n, w }; };
  const quick = run(true), plain = run(false); said(quick.w, 'Quick catch'); assert.ok(!plain.w.has('Quick catch')); assert.ok(quick.n < plain.n - 4, `${quick.n} against ${plain.n} steps`);
});
test('a shot that was never meant is pulled back into the dribble, but only straight away', () => {
  const run = (wait) => { const s = start(2, [0, 1]), b = s.birds[0]; lay(s, { 0: { x: HX - 14, z: 0 } }); hold(s, b); const w = play(s, [[3, { sq: true }], [2 + wait, {}], [4, { ay: 1 }], [3, {}]]); return { b, w }; };
  const now = run(0), late = run(40); said(now.w, 'Pulls it back'); assert.equal(now.b.picked, false); assert.ok(late.b.picked && !late.w.has('Pulls it back'));
});
test('a tap of guard pins a chaser on the hip, and a euro step can slow down', () => {
  const s = start(2, [0, 1]), b = s.birds[0], f = s.birds[1]; lay(s, { 0: { x: HX - 16, z: 0, vx: 6 }, 1: { x: HX - 17.6, z: 0.6, vx: 6 } }); hold(s, b); said(play(s, [[4, { l2: true, mx: -1 }], [2, { mx: -1 }]]), 'On the hip'); assert.ok(f.snag > 0.2);
  const e = start(2, [0, 1]), c = e.birds[0]; lay(e, { 0: { x: HX - 5, z: 0, vx: 8 } }); hold(e, c); const w = play(e, [[9, { mx: -1, ax: 0.75, ay: 0.75 }], [6, { ax: 0.75, ay: 0.75, l2: true }]]); said(w, 'Slow step');
});
test('rebounds: a jump just before the ball comes down reaches a ball that standing still does not', () => {
  const run = (jump) => { const s = start(2, [0, 1]), b = s.birds[0]; lay(s, { 0: { x: 10, z: 0 }, 1: { x: -20, z: 9 } }); Object.assign(s.ball, { by: -1, last: 1, mode: 'loose', missed: true, t: 1, x: 11.6, z: 0, y: 8.4, vx: 0, vz: 0, vy: 0, pts: 0 }); s.side = 1; const w = new Set(); for (let i = 0; i < 38 && s.ball.by < 0; i++) play(s, [[1, { tri: jump && i > 14 && i < 20 }]], w); return { s, b, w }; };
  const up = run(true); assert.equal(up.s.ball.by, 0); said(up.w, 'Great timing!'); assert.equal(run(false).s.ball.by, -1);
});
test('a screener turns with a tap of the stick and stays where it stands', () => {
  const s = start(4, [2, 0]), p = s.birds[2]; lay(s, { 0: { x: 8, z: 6 }, 2: { x: 12, z: 0 } }); hold(s, s.birds[0]); const w = play(s, [[20, { circle: true }], [12, { circle: true, mx: -1 }], [6, { circle: true }]]); said(w, 'Turns the screen'); assert.ok(p.screen); const x = p.x, a = p.psi; play(s, [[14, { circle: true, my: 1 }]]); assert.ok(Math.abs(Math.sin(p.psi - a)) > 0.7, 'turned a quarter'); assert.ok(Math.abs(p.x - x) < 0.05, 'and never walked');
});
test('uneven matches: a quick bird against slow feet and a big one against a small one are gifts, even ones are not', () => {
  const S = { speed: 1, turn: 1, dash: 1, steady: 1, jump: 1, reach: 1 }, q = (o) => ({ S: { ...S, ...o } }); assert.deepEqual(gift(q({}), q({})), { feet: 0, size: 0 }); assert.ok(gift(q({ speed: 1.3, turn: 1.3 }), q({})).feet > 0.3); assert.ok(gift(q({ dash: 1.4, steady: 1.3 }), q({})).size > 0.3); assert.deepEqual(gift(q({}), null), { feet: 0, size: 0 });
});
test('feet: a foot that carries the bird stays where it is, whichever way the bird goes and faces, and standing still nothing moves', () => {
  for (const [v, a] of [[1.5, 0], [4, 1.57], [4, 3.14], [8, 0], [11, 0.6]]) {
    const S = new Steps(), pin = start(2, [0, 1]).game.pace(v), f = { x: 0, z: 0, vx: Math.sin(a) * v, vz: Math.cos(a) * v, stride: 0, pin }; let slid = 0, put = 0, far = 0; const was = [null, null];
    for (let i = 0; i < 400; i++) { f.x += f.vx / 60; f.z += f.vz / 60; f.stride += v / 60 / pin; for (const k of [0, 1]) { const m = S.place(k, f, 0, 1 / 60, 1, 0.17); if (i > 60) { if (m.on && was[k]?.on) { slid += Math.hypot(m.x - was[k].x, m.z - was[k].z); put++; } far = Math.max(far, Math.hypot(m.x - f.x, m.z - f.z)); } was[k] = { on: m.on, x: m.x, z: m.z }; } }
    assert.ok(put > 60 && slid < 0.01, `${v} m/s: slid ${slid} in ${put}`); assert.ok(far < 1.35, `${far}`);
  }
  const S = new Steps(), f = { x: 0, z: 0, vx: 0, vz: 0, stride: 0.7, pin: 0.6 }; for (let i = 0; i < 60; i++) for (const k of [0, 1]) S.place(k, f, 0, 1 / 60, 1, 0.17); const x = S.legs[0].x; f.x = 0.1; for (let i = 0; i < 60; i++) for (const k of [0, 1]) S.place(k, f, 0, 1 / 60, 1, 0.17); assert.equal(S.legs[0].x, x, 'swaying is not a step'); f.x = 0.6; for (let i = 0; i < 60; i++) for (const k of [0, 1]) S.place(k, f, 0, 1 / 60, 1, 0.17); assert.ok(Math.abs(S.legs[0].x - 0.43) < 0.02, 'but a real move is');
  const m = {}, v = { grounded: true, vx: 0, vz: 8 }; feet(m, v, 1 / 60); let hard = 0; for (let q = 8; q > 2; q -= 0.45) { v.vz = q; feet(m, v, 1 / 60); hard = Math.max(hard, v.brake); } assert.ok(hard > 0.5, `${hard}`);
});
