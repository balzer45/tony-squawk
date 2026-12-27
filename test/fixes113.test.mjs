// Nobody is thrown into the air for walking, no wild throw leaves the ballpark, and the football camera turns round with the ball.
import test from 'node:test';
import assert from 'node:assert/strict';
import { PartySim } from '../src/party/PartySim.js';
import { HANG } from '../src/hangout/hang.js';
import { PLACES } from '../src/hangout/places.js';
import { BACK, HOME, bearing, fall, fenceAt, launch, range } from '../src/party/parkBall.js';

const REST = { mx: 0, my: 0, ax: 0, ay: 0, taps: [] }, calm = (s) => { for (const b of s.birds) b.events.length = 0; s.marks.length = 0; };
test('trampolines and warm air only throw a bird that holds jump', () => {
  let pads = 0, vents = 0;
  for (const P of PLACES) for (const [kind, L] of [['pad', P.bounce], ['vent', P.vents]]) for (const q of L.slice(0, 12)) for (const jump of [false, true]) {
    const s = new PartySim('hang', [{ key: 'A', name: 'A', human: 0, mods: {}, look: {} }], { game: HANG, seed: 'J', extra: { place: P, folk: [], found: [], chat: () => ({ lines: ['Hm.'] }) } }), b = s.birds[0]; s.phase = 'play'; const h = kind === 'pad' ? q[3] : 0; if (Math.abs(s.game.floor(s, q[0], q[1], { ...b, x: q[0], z: q[1], y: h }) - h) > 0.05) continue; s.spawnAt(b, q[0], q[1], 0); b.y = h; b.grounded = true; let top = h; for (let i = 0; i < 40; i++) { s.step([{ ...REST, jump: jump && i > 4 }]); calm(s); top = Math.max(top, b.y); }
    if (jump) { assert.ok(top > h + 3, `${P.id} ${kind} at ${q[0]}, ${q[1]} does not lift: ${top}`); kind === 'pad' ? pads++ : vents++; } else assert.ok(top < h + 0.3, `${P.id} ${kind} at ${q[0]}, ${q[1]} threw a bird by itself`); }
  assert.ok(pads > 10 && vents > 5, `${pads} ${vents}`);
});
test('the ballpark is closed all the way round: a thrown ball stays in, a batted one can still leave', () => {
  for (let i = 0; i < 360; i++) for (const up of [0, 6, 14]) { const a = (i * Math.PI) / 180, o = { x: 0, y: 1.8, z: HOME + 30, vx: Math.sin(a) * 60, vz: Math.cos(a) * 60, vy: up, lift: 0, kept: true, gone: false }; for (let n = 0; n < 500; n++) { fall(o, 1 / 60); assert.ok(!o.gone); assert.ok(range(o) < fenceAt(bearing(o)) + 1.5 && o.z > HOME + BACK[1] - 1.5 && Math.abs(o.x) < 118, `${i} ${up}: ${o.x}, ${o.z}`); } }
  const out = launch({ x: 0, y: 1.3, z: HOME }, { ev: 112, loft: 28, way: 0 }); for (let n = 0; n < 500 && !out.gone; n++) fall(out, 1 / 60); assert.equal(out.gone, true);
});
test('a wild throw over the outfield is an error, never a home run', () => {
  let wild = 0; for (let g = 0; g < 12 && wild < 4; g++) { const s = new PartySim('baseball', Array.from({ length: 18 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: -1, skill: 0.5 })), { seed: `W${g}`, extra: { films: false, base: { innings: 1, hit: 'zone', pitch: 'meter', arm: 'plain', sides: 'mixed' } } });
    for (let n = 0; n < 60 * 200 && s.phase !== 'done'; n++) { s.step([]); calm(s); if (s.play === 'live' && s.toss && s.toss.t < 0.05 && !s.toss.made) { Object.assign(s.toss, { made: true, tx: 60, tz: HOME + 118, T: 0.6 }); let k = 0; while (s.play === 'live' && k++ < 1800) { s.step([]); calm(s); assert.equal(s.homer, false); assert.ok(!s.ball.gone); } wild++; break; } } } assert.ok(wild >= 3, `${wild}`);
});
test('after a punt and after an interception everybody looks the way the ball is coming back', () => {
  let punts = 0, picks = 0; for (let g = 0; g < 10 && (punts < 6 || picks < 3); g++) { const s = new PartySim('flootball', Array.from({ length: 22 }, (_, i) => ({ key: `B${i}`, name: `B${i}`, human: i ? -1 : 0, skill: 0.25 })), { seed: `T${g}`, extra: { films: false, floot: { size: 11, mins: 3, sides: 'mixed', only: '' } } }); let P = null, face = 0, t = 0;
    for (let n = 0; n < 60 * 900 && s.phase !== 'done'; n++) { s.step([{ ...REST, jump: n % 30 < 3 }]); calm(s); if (s.play === 'set') face = s.face; if (s.P?.swung && s.P !== P) { P = s.P; t = 0; assert.equal(s.face, -face); if (P.pick) picks++; else { punts++; assert.equal(P.kind, 'punt'); } } if (P && s.P === P && ++t === 90 && s.play === 'live') { assert.equal(s.swing, 0); const want = s.face > 0 ? 0 : Math.PI; for (const b of s.birds) assert.equal(b.view, want); const e = s.game.eye(s); assert.ok((e.l[2] - e.p[2]) * s.face > 0); } if (s.play === 'call' && s.t < 0.02) assert.equal(s.swing, 0); } }
  assert.ok(punts >= 3 && picks >= 1, `${punts} punts, ${picks} picks`);
});
