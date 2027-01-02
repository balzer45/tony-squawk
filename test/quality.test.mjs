// The graphics settings: presets, what they may change, and that nobody gets an edge from them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { CHOICES, FLOOR, LOOKS, PLAIN, PRESETS, Q, SHARPEST, canvasFor, cleanQuality, nameChip, pixelsFor, presetOf, samples, setQuality, tune } from '../src/render/quality.js';
import { Finish, settle, shine, tasteOf } from '../src/render/finish.js';
import { STYLE_KEYS } from '../src/render/styles.js';

const root = new URL('../src/', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
test('every preset is made of values that are on offer, and each one is lighter than the last', () => {
  const list = Object.values(PRESETS); for (const p of list) { assert.deepEqual(Object.keys(p), Object.keys(CHOICES)); for (const k in CHOICES) assert.ok(CHOICES[k].includes(p[k]), k); }
  const desk = ['ultra', 'high', 'medium', 'low', 'potato', 'superSadPotato'].map((k) => PRESETS[k]); for (let i = 1; i < desk.length; i++) for (const k in CHOICES) assert.ok(desk[i][k] <= desk[i - 1][k], k);
  assert.equal(Object.keys(PRESETS).at(-1), 'superSadPotato');
  for (const k in CHOICES) if (!['res', 'upscale'].includes(k)) assert.ok(PRESETS.mobile[k] <= PRESETS.medium[k], `mobile ${k}`);
  for (const k in PRESETS) assert.equal(presetOf({ ...PRESETS[k], sound: true }), k); assert.equal(presetOf({ ...PRESETS.high, smooth: 0 }), 'custom');
});
test('fair: settings change only how finely the picture is drawn, and never beyond the limits', () => {
  assert.deepEqual([...Object.keys(CHOICES), ...Object.keys(LOOKS)].sort(), ['aniso', 'bloom', 'cars', 'colour', 'contact', 'edge', 'film', 'fine', 'frame', 'grain', 'polish', 'res', 'shadow', 'shafts', 'sharpen', 'shine', 'smooth', 'upscale'], 'a new setting must not change what a player can see: think about fairness first');
  assert.ok(Math.min(...CHOICES.shadow) > 0, 'shadows give birds away, so nobody can turn them off'); assert.ok(Math.min(...CHOICES.res) >= FLOOR);
  for (const p of Object.values(PRESETS)) { setQuality(p); for (const d of [1, 1.5, 2, 3]) for (const a of [1, 0.7, 0.1]) { const k = pixelsFor(d, a); assert.ok(k >= Math.min(d, SHARPEST) * FLOOR - 1e-9 && k <= SHARPEST); } } setQuality(PRESETS.high);
  assert.deepEqual(cleanQuality({ res: 9, smooth: -1, shadow: 0, colour: 'xray', edge: 'none' }), { ...PRESETS.high, ...PLAIN }, 'an edited settings file gains nothing');
  const s = read('render/finish.js'); assert.match(s, /GLOSS_ONLY/, 'reflections add gloss and never lighten a bird'); assert.doesNotMatch(s, /ShaderChunk\.\w+ =/, 'no global shader chunk is edited for it'); assert.match(read('render/tsl/lit.js'), /addAssign: \(\) => \{\}, add: \(n\) => n/, 'the node side takes the sky\'s brightness out the same way, per material');
});
test('fair: the rules, the rivals and LAN know nothing about graphics settings', () => {
  const files = readdirSync(root, { recursive: true }).filter((f) => String(f).endsWith('.js')).map((f) => String(f).replace(/\\/g, '/')), users = files.filter((f) => /quality\.js'/.test(read(f)));
  assert.deepEqual(users.sort(), ['main.js', 'motor/cockpit.js', 'motor/photo.js', 'render/finish.js', 'render/psychedelia.js', 'render/tsl/postRun.js'], 'render/backend.js draws nothing, so it does not read the graphics settings; postRun.js is the node post chain and reads the same settings');
  assert.match(read('motor/cockpit.js'), /if \(!Q\.shine\) return this\.mirrors\.forEach\(\(m\) => m\.paint\(\)\)/, 'without reflections the mirrors still show every car behind');
  for (const f of files) if (/^(sim|net|party|game)\//.test(f)) assert.doesNotMatch(read(f), /presetOf|pixelsFor|setQuality/, f);
});
test('shadows follow the setting and go back again', () => {
  const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); scene.add(sun);
  setQuality(PRESETS.potato); tune(scene); assert.equal(sun.shadow.mapSize.x, 512); assert.equal(samples(), 0); setQuality(PRESETS.low); tune(scene); assert.equal(sun.shadow.mapSize.x, 1024); assert.equal(samples(), 0); setQuality(PRESETS.high); tune(scene); assert.equal(sun.shadow.mapSize.x, 2048); assert.equal(samples(), 4);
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
test('settings from before 0.47.0 keep their preset, so an old laptop is not handed the heavy extras', () => {
  for (const [old, name] of [[{ res: 1, smooth: 4, shadow: 1 }, 'high'], [{ res: 0.85, smooth: 2, shadow: 0.5 }, 'medium'], [{ res: 0.7, smooth: 0, shadow: 0.5 }, 'low'], [{}, 'high']]) assert.equal(presetOf(cleanQuality({ ...old })), name);
  assert.doesNotMatch(/const settings = \{.*/.exec(read('main.js'))[0], /PRESETS/, 'the defaults must not fill in for an older settings file');
});
test('looks are a matter of taste: presets leave them alone and none of them darkens the middle of the picture', () => {
  for (const p of Object.values(PRESETS)) for (const k in LOOKS) assert.ok(!(k in p)); for (const k in LOOKS) assert.ok(LOOKS[k].includes(PLAIN[k])); assert.match(read('render/psychedelia.js'), /uFrame\*smoothstep\(\.40,/);
});
test('upscaling fills the whole screen without asking for more than the sharpest picture', () => {
  setQuality(PRESETS.low); assert.equal(canvasFor(2), SHARPEST); assert.ok(pixelsFor(2) < SHARPEST); setQuality({ upscale: 0 }); assert.equal(canvasFor(2), pixelsFor(2)); setQuality(PRESETS.high);
});
test('AMD FSR 1 is a choice for everybody, only works on a picture that is made larger, and never mixes in an earlier one', () => {
  assert.deepEqual(CHOICES.upscale, [2, 1, 0]); assert.equal(cleanQuality({ ...PRESETS.low, upscale: 2 }).upscale, 2); assert.equal(presetOf({ ...PRESETS.low, upscale: 2 }), 'custom'); setQuality({ ...PRESETS.low, upscale: 2 }); assert.equal(canvasFor(1), 1); assert.ok(pixelsFor(1) < 1); setQuality(PRESETS.high);
  const s = read('render/finish.js'), f = s.slice(s.indexOf('this.fsr = pass'), s.indexOf('resize(w, h)')); assert.match(s, /fsr = Q\.upscale === 2 && this\.grows/); assert.deepEqual([...new Set(f.match(/sampler2D \w+/g))], ['sampler2D tNow'], 'one picture in, one picture out'); assert.match(read('main.js'), /AMD FSR 1/);
});
test('every art style says how much light it can take, and flat print does not glow', () => {
  for (const [i, k] of STYLE_KEYS.entries()) { const t = tasteOf(i); assert.equal(t.length, 4, k); assert.ok(t.every((x) => x >= 0 && x <= 1), k); if (['poster', 'comic', 'woodblock', 'opart'].includes(k)) assert.equal(t[0] + t[2], 0, k); }
});
test('a sun that follows a player moves in whole shadow pixels', () => {
  const sun = new THREE.DirectionalLight(), c = sun.shadow.camera, side = new THREE.Vector3(), up = new THREE.Vector3(), z = new THREE.Vector3(), m = new THREE.Matrix4(); Object.assign(c, { left: -40, right: 40, top: 40, bottom: -40 }); sun.shadow.mapSize.set(1024, 1024);
  for (let i = 0; i < 50; i++) { const x = i * 0.37, y = i * 0.05, w = -i * 0.61; sun.target.position.set(x, y, w); sun.position.set(x + 40, y + 90, w + 30); settle(sun); const t = sun.target.position; m.lookAt(sun.position, t, c.up).extractBasis(side, up, z);
    for (const a of [side, up]) { const k = t.dot(a) / (80 / 1024); assert.ok(Math.abs(k - Math.round(k)) < 1e-3); } assert.ok(t.distanceTo(new THREE.Vector3(x, y, w)) < 0.12); assert.ok(Math.abs(sun.position.distanceTo(t) - Math.hypot(40, 90, 30)) < 1e-6); }
});
test('views side by side take each light step together, and one over another waits its turn', () => {
  setQuality(PRESETS.high); const log = [], f = Object.create(Finish.prototype), cam = new THREE.PerspectiveCamera(60, 1, 0.1, 100); cam.updateMatrixWorld(); Object.assign(f, { r: { autoClear: true }, w: 64, h: 64, v: new THREE.Vector3(), aoA: {}, aoB: { texture: 'shade' }, mips: Array.from({ length: 5 }, (_, i) => ({ texture: `m${i}`, width: 2, height: 2 })), draw: (mat, to, p) => log.push([p.n, to]) });
  const mat = () => ({ uniforms: new Proxy({}, { get: (o, k) => (o[k] ??= { value: { set() {}, copy() {} } }) }) }); for (const k of ['ao', 'aoSoft', 'first', 'down', 'up', 'rays']) f[k] = mat();
  const half = [0, 1].map((n) => ({ n, x: n / 2, y: 0, w: 0.5, h: 1, camera: cam })), taste = [tasteOf(0), tasteOf(0)]; f.extras(half, taste, 'scene', () => true); assert.ok(log.length > 10); for (let i = 0; i < log.length; i += 2) assert.ok(log[i][0] === 0 && log[i + 1][0] === 1 && log[i][1] === log[i + 1][1]); assert.equal(f.r.autoClear, true);
  log.length = 0; f.extras([{ ...half[0], w: 1 }, half[1]], taste, 'scene', () => true); assert.equal(log.map((l) => l[0]).join('').replace(/(.)\1+/g, '$1'), '0101');
  log.length = 0; setQuality(PRESETS.low); assert.deepEqual(f.extras(half, taste, 'scene', () => true), [{ shade: null, glow: null }, { shade: null, glow: null }]); assert.equal(log.length, 0); setQuality(PRESETS.high);
});
test('shiny things pick up the sky of their place without a slip when there is none yet', () => { const m = shine(new THREE.MeshStandardMaterial(), 0.4); assert.equal(m.envMapIntensity, 0.4); assert.ok('GLOSS_ONLY' in m.defines); m.dispose(); });
test('the GLSL side leaves the sky\'s brightness out of a marked material, whatever patch it is given', () => {
  const made = (m) => { const s = { vertexShader: '', fragmentShader: '#include <lights_fragment_maps>' }; m.onBeforeCompile(s); return s.fragmentShader; }, guarded = /#ifndef GLOSS_ONLY\n.*getIBLIrradiance.*\n#endif/;
  const m = shine(new THREE.MeshStandardMaterial()); assert.match(made(m), guarded);
  let ran = 0; m.onBeforeCompile = () => { ran++; }; const was = m.onBeforeCompile; m.onBeforeCompile = (s, r) => { was(s, r); ran++; };
  assert.match(made(m), guarded); assert.equal(ran, 2, 'a patch may call the one before it');
  const other = shine(new THREE.MeshStandardMaterial()); other.onBeforeCompile = () => { void 'another'; }; assert.notEqual(other.onBeforeCompile.toString(), m.onBeforeCompile.toString(), 'two patches still read as two');
});
