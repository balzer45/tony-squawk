// The graphics settings: presets, what they may change, and that nobody gets an edge from them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { CHOICES, FLOOR, PRESETS, SHARPEST, cleanQuality, nameChip, pixelsFor, presetOf, samples, setQuality, tune } from '../src/render/quality.js';

const root = new URL('../src/', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
test('every preset is made of values that are on offer, and each one is lighter than the last', () => {
  const list = Object.values(PRESETS); for (const p of list) { assert.deepEqual(Object.keys(p), Object.keys(CHOICES)); for (const k in CHOICES) assert.ok(CHOICES[k].includes(p[k]), k); }
  for (let i = 1; i < list.length; i++) for (const k in CHOICES) assert.ok(list[i][k] <= list[i - 1][k], k);
  for (const k in PRESETS) assert.equal(presetOf({ ...PRESETS[k], sound: true }), k); assert.equal(presetOf({ ...PRESETS.high, smooth: 0 }), 'custom');
});
test('fair: settings change only how finely the picture is drawn, and never beyond the limits', () => {
  assert.deepEqual(Object.keys(CHOICES).sort(), ['res', 'shadow', 'smooth'], 'a new setting must not change what a player can see: think about fairness first');
  assert.ok(Math.min(...CHOICES.shadow) > 0, 'shadows give birds away, so nobody can turn them off'); assert.ok(Math.min(...CHOICES.res) >= FLOOR);
  for (const p of Object.values(PRESETS)) { setQuality(p); for (const d of [1, 1.5, 2, 3]) for (const a of [1, 0.7, 0.1]) { const k = pixelsFor(d, a); assert.ok(k >= Math.min(d, SHARPEST) * FLOOR - 1e-9 && k <= SHARPEST); } } setQuality(PRESETS.high);
  assert.deepEqual(cleanQuality({ res: 9, smooth: -1, shadow: 0 }), PRESETS.high, 'an edited settings file gains nothing');
});
test('fair: the rules, the rivals and LAN know nothing about graphics settings', () => {
  const files = readdirSync(root, { recursive: true }).filter((f) => String(f).endsWith('.js')).map(String), users = files.filter((f) => /quality\.js'/.test(read(f)));
  assert.deepEqual(users.sort(), ['main.js', 'render/psychedelia.js']);
  for (const f of files) if (/^(sim|net|party|game)\//.test(f)) assert.doesNotMatch(read(f), /presetOf|pixelsFor|setQuality/, f);
});
test('shadows follow the setting and go back again', () => {
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
  setQuality(PRESETS.low); tune(scene); assert.equal(sun.shadow.mapSize.x, 1024); assert.equal(samples(), 0); setQuality(PRESETS.high); tune(scene); assert.equal(sun.shadow.mapSize.x, 2048); assert.equal(samples(), 4);
});
test('the graphics chip is named in plain words', () => {
  for (const [raw, name, soft] of [
    ['ANGLE (NVIDIA Corporation, NVIDIA GeForce GTX 1050 Ti/PCIe/SSE2, OpenGL 4.5.0)', 'NVIDIA GeForce GTX 1050 Ti', false], ['ANGLE (Intel, Mesa Intel(R) UHD Graphics 630 (CFL GT2), OpenGL 4.6)', null, false],
    ['ANGLE (Apple, ANGLE Metal Renderer: Apple M3 Pro, Unspecified Version)', 'Apple M3 Pro', false], ['ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)', null, true], ['llvmpipe (LLVM 15.0.7, 256 bits)', null, true], ['', 'unknown', false],
  ]) { const c = nameChip(raw); if (name) assert.equal(c.name, name); assert.equal(c.soft, soft, raw); assert.ok(c.name.length > 0); }
});
test('black light and space are drawn without wide copies of their lines, and black light keeps the stronger flash guard', () => {
  const s = read('render/psychedelia.js'), f = s.slice(s.indexOf('if(uStyle==1){ // thin bright')); assert.ok(Number(/halo\(u,([\d.]+)\*px/.exec(f)[1]) < 4); assert.match(s, /uStyle==1\|\|uStyle==5(\|\|uStyle>7)?\?0\./); assert.match(s, /value === 1 \? 0\.4 : 0\.5/);
});
