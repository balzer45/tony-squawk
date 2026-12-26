// The game on a phone: its graphics preset, the picture around the notch, the icon on the home screen, and addresses for a friend in another house.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import os from 'node:os';
import * as THREE from 'three';
import { widen } from '../src/render/widen.js';
import { PHONE, firstGraphics, iconTip } from '../src/ui/phone.js';
import { PRESETS, presetOf } from '../src/render/quality.js';
import { addresses } from '../lan-server.mjs';
const read = (f) => readFileSync(new URL(`../${f}`, import.meta.url));

test('a phone starts with Mobile once, a computer never, and a choice made later stays', () => {
  assert.equal(PHONE, false); const s = { ...PRESETS.high, size: 1 }; assert.ok(!firstGraphics(s, false, PRESETS.mobile)); assert.equal(presetOf(s), 'high'); assert.ok(firstGraphics(s, true, PRESETS.mobile)); assert.equal(presetOf(s), 'mobile'); Object.assign(s, PRESETS.low); assert.ok(!firstGraphics(s, true, PRESETS.mobile)); assert.equal(presetOf(s), 'low');
});
test('the picture reaches the edges of the glass, and everything in it stays where the words expect it', () => {
  const W = 844, L = 47, R = 30, safe = W - L - R, cam = (a) => { const c = new THREE.PerspectiveCamera(60, a, 0.1, 500); c.position.set(1, 3, 8); c.lookAt(0, 1, 0); c.updateMatrixWorld(); return c; };
  for (const cuts of [[[0, 1]], [[0, 0.5], [0.5, 0.5]]]) { const ps = cuts.map(([x, w]) => ({ x, y: 0, w, h: 1, camera: cam((safe * w) / 390) })), pts = [[0, 0, 0], [2, 1, -3], [-3, 2, 1]].map((p) => new THREE.Vector3(...p)), at = (list, off, wide) => list.flatMap((p) => pts.map((v) => { const q = v.clone().project(p.camera); return [off + (p.x + ((q.x + 1) / 2) * p.w) * wide, q.y]; }));
    const words = at(ps, L, safe), before = ps.map((p) => p.camera.projectionMatrix.toArray()), V = widen(ps, [L / W, R / W]), drawn = at(V.panes, 0, W); words.forEach((q, i) => { assert.ok(Math.abs(q[0] - drawn[i][0]) < 1e-6 && Math.abs(q[1] - drawn[i][1]) < 1e-9, `${q} ${drawn[i]}`); });
    assert.ok(Math.abs(V.panes[0].x) < 1e-9); const z = V.panes.at(-1); assert.ok(Math.abs(z.x + z.w - 1) < 1e-9); V.back(); assert.deepEqual(ps.map((p) => p.camera.projectionMatrix.toArray()), before); }
  const c = cam(2), same = widen([{ x: 0, y: 0, w: 1, h: 1, camera: c }, { x: 0.7, y: 0.7, w: 0.3, h: 0.3, camera: c }], [0.05, 0.05]); assert.equal(same.panes.length, 2); same.back();
});
test('the page can live on a home screen, and everything it needs for that is open to guests', () => {
  const page = read('index.html').toString(), m = JSON.parse(read('data/app.webmanifest')); for (const q of ['viewport-fit=cover', 'apple-mobile-web-app-capable', 'black-translucent', '/data/app.webmanifest', '/data/icon-180.png']) assert.ok(page.includes(q), q); assert.equal(m.display, 'fullscreen'); assert.equal(m.start_url, '/'); assert.match(iconTip(false, true, false), /Add to Home Screen/); for (const q of [[true, true, false], [false, false, false], [false, true, true]]) assert.equal(iconTip(...q), '');
  for (const i of m.icons) { assert.match(i.src, /^\/data\//); const b = read(i.src.slice(1)); assert.equal(`${b.readUInt32BE(16)}x${b.readUInt32BE(20)}`, i.sizes); }
});
test('a Tailscale address is shown, after the ones at home, and public ones never are', (t) => {
  const one = (address) => [{ family: 'IPv4', internal: false, address }]; t.mock.method(os, 'networkInterfaces', () => ({ utun4: one('100.127.1.2'), en0: one('10.0.0.5'), en1: one('100.128.0.1'), en2: one('100.63.0.1'), en3: one('8.8.8.8') })); assert.deepEqual(addresses(), ['10.0.0.5', '100.127.1.2']);
});
