import test from 'node:test';
import assert from 'node:assert/strict';
import { drawCar, hurtColor, hurtWord, partsOf, BROKEN, WHOLE } from '../src/motor/carPanel.js';
import { motorHUD } from '../src/motor/motorHUD.js';
import { PartySim } from '../src/party/PartySim.js';
import { field } from './helpers.mjs';

/** A canvas that only remembers which words were written, and where. */
const canvas = () => { const said = [], fills = []; let font = 10; const own = { said, fills, measureText: (t) => ({ width: `${t}`.length * font * 0.5 }), fillText: (t, x, y) => said.push([`${t}`, x, y, font]), fill() { fills.push(own.fillStyle); } }; return new Proxy(own, { get: (o, k) => (k in o ? o[k] : () => {}), set: (o, k, v) => { o[k] = v; if (k === 'font') font = +/([\d.]+)px/.exec(v)[1]; return true; } }); };
const race = (id, venue) => { const s = new PartySim(id, field('look', 3, 6).map((e, i) => ({ ...e, human: i ? -1 : 0 })), { seed: 'panel', extra: { car: { venue, laps: 3, field: 6, drama: false } } }); for (let i = 0; i < 6000 && ['film', 'plan'].includes(s.flag); i++) { for (const b of s.birds) if (b.book) b.book.ready = true; s.step([]); } return s; };

test('every part has a name, a number and a color', () => {
  for (const grand of [true, false]) { const P = partsOf({ dent: [0.42, 0.12, 0.7, 0.02, 0.3], bent: -0.33 }, grand); assert.deepEqual(P.map((p) => p[0]), ['front', 'rear', 'left', 'right', 'engine', 'steer']); assert.deepEqual(P.map((p) => hurtWord(p[2])), ['42%', '12%', '70%', 'OK', '30%', '33%']); }
  assert.equal(hurtWord(1), 'Broken'); assert.equal(hurtColor(0), WHOLE); assert.equal(hurtColor(0.9), BROKEN); assert.equal(partsOf({ dent: [0, 0, 0, 0, 0], dead: true }, true)[4][2], 1); assert.equal(partsOf({}, true).length, 6);
});
test('a hurt part changes its color on the drawing, and only that part', () => {
  for (const grand of [true, false]) { const paint = (b) => { const g = canvas(); drawCar(g, 0, 0, 150, { dent: [0, 0, 0, 0, 0], bent: 0, ...b }, grand, { tire: () => ['#123456', 1, false] }); return g.fills; }, ok = paint({}); for (let i = 0; i < 5; i++) { const hit = paint({ dent: [0, 0, 0, 0, 0].map((v, k) => (k === i ? 0.9 : 0)) }); assert.equal(hit.filter((c, k) => c !== ok[k]).length, 1, `${grand} ${i}`); } assert.equal(paint({ bent: 0.9 }).filter((c, k) => c !== ok[k]).length, 1); }
});
test('both car games show all of it in every view, on a big screen and in a quarter of one, and the race tells how bent the steering is', () => {
  for (const [id, venue] of [['formula', 'spielberg'], ['flockcar', 'bristol']]) {
    const s = race(id, venue), b = s.birds.find((q) => q.human === 0), c = b.mind.c; Object.assign(c.dent, { front: 0.42, rear: 0.12, left: 0.7, right: 0, engine: 0.3, bent: 0.33 }); for (let i = 0; i < 13; i++) s.step([]); assert.equal(b.bent, 0.33);
    for (const camera of [0, 1, 2, 3, 5]) for (const [w, h] of [[1600, 900], [640, 360]]) {
      b.camera = camera; const g = canvas(), H = { g, w, h, msg: [], size: 1, text() {} }; motorHUD(H, { sim: s, time: 1, humans: [b], view: s.birds.map((q) => ({ id: q.id, x: q.x, y: q.y, z: q.z })), pads: [], seats: [], input: null, icon: () => ({}) }, [{ x: 0, y: 0, w: 1, h: 1, seat: b, camera: null }].map((p) => ({ ...p, camera: { projectionMatrix: { elements: Array(16).fill(0) }, matrixWorldInverse: { elements: Array(16).fill(0) } } })), 1 / 60);
      const all = g.said.map((q) => q[0]); for (const [, name, d] of partsOf(b, id === 'formula')) { assert.ok(all.includes(name), `${id} ${camera} ${w} ${name}`); assert.ok(all.includes(hurtWord(d))); } const L = g.said.filter((q) => partsOf(b, id === 'formula').some((p) => p[1] === q[0])); assert.ok(L.every((q) => q[1] > w * 0.6 && q[2] < h), 'beside the car');
    }
  }
});
