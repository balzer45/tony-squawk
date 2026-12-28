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
test('timing tower never reaches the mini-map and end cards stay framed in the lower third without overlap, up to four players and 48-letter names', () => {
  const longName = 'featherstonehaugh-montgomery-flamingo-the-third'; assert.equal(longName.length, 47);
  for (const [id, venue] of [['formula', 'spielberg'], ['flockcar', 'bristol']]) {
    const s = new PartySim(id, field('hud', 3, 14).map((e, i) => ({ ...e, name: i < 2 ? `${longName}${i}` : e.name, human: i < 4 ? i : -1 })), { seed: 'fit', extra: { car: { venue, laps: 5, field: 14, drama: false } } });
    for (let i = 0; i < 6000 && ['film', 'plan'].includes(s.flag); i++) { for (const b of s.birds) if (b.book) b.book.ready = true; s.step([]); }
    s.caution = { why: 'Debris', step: 'form', t: 1 };
    const cam = { projectionMatrix: { elements: Array(16).fill(0) }, matrixWorldInverse: { elements: Array(16).fill(0) } };
    for (const [w, h, rects] of [[1280, 720, [[0, 0, 1, 1]]], [1280, 720, [[0, 0.5, 1, 0.5], [0, 0, 1, 0.5]]], [960, 720, [[0, 0, 0.5, 1], [0.5, 0, 0.5, 1]]], [1024, 600, [[0, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, 0.5], [0, 0, 0.5, 0.5], [0.5, 0, 0.5, 0.5]]]]) {
      const g = canvas(), H = { g, w, h, msg: [], size: 1, text() {} }, ses = { sim: s, time: 8, humans: rects.map((_, i) => s.birds[i]), view: s.birds.map((q) => ({ id: q.id, x: q.x, y: q.y, z: q.z })), pads: [], seats: [], input: null, icon: () => ({}) };
      const panes = rects.map(([x, y, pw, ph], i) => ({ x, y, w: pw, h: ph, seat: s.birds[i], camera: cam }));
      motorHUD(H, ses, panes, 1 / 60);
      rects.forEach(([px, py, pw, ph]) => {
        const X = px * w, Y = (1 - py - ph) * h, W = pw * w, B = ph * h, k = Math.min(1.5, Math.max(0.5, Math.min(W / 1000, B / 600)));
        if (B >= 280 * k) {
          const mapTop = Y + B - 132 * k, leftCol = g.said.filter(([, tx, ty]) => tx >= X && tx < X + 210 * k && ty >= Y && ty < Y + B);
          assert.ok(leftCol.every(([, , ty]) => ty < mapTop), `${id} ${w}x${h} pane ${B}: tower (${Math.max(...leftCol.map((q) => q[2]))}) stays above map (${mapTop})`);
        }
      });
      s.flag = 'over'; const g2 = canvas(), H2 = { g: g2, w, h, msg: [], size: 1, text() {} };
      motorHUD(H2, ses, panes, 0.6); motorHUD(H2, ses, panes, 0.6);
      rects.forEach(([px, py, pw, ph]) => {
        const X = px * w, Y = (1 - py - ph) * h, W = pw * w, B = ph * h, cardWords = g2.said.filter(([, tx, ty]) => tx >= X && tx <= X + W && ty >= Y && ty <= Y + B);
        assert.ok(cardWords.length >= 3, `${id} ${w}x${h} end card drawn`);
        assert.ok(cardWords.every(([, tx, ty]) => tx >= X + 8 && tx <= X + W - 8 && ty > Y + B * 0.42 && ty <= Y + B - 6), `${id} ${w}x${h} end card framed in lower half inside pane`);
      });
      s.flag = 'green';
    }
  }
});
