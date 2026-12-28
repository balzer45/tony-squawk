import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { photoKit, realistic, REAL } from '../src/motor/photo.js';
import { cleanCars } from '../src/motor/garage.js';
import { FEELS, stick } from '../src/motor/hands.js';
import { PRESETS, Q, cleanQuality, setQuality } from '../src/render/quality.js';
import { tasteOf } from '../src/render/finish.js';

const kit = (kind = 'stock', sky = 'day', scene = new THREE.Scene()) => photoKit({ T: { kind }, scene, sky, n: 2 }), hold = (K, b, secs, i = 0) => { let r; for (let t = 0; t < secs; t += 1 / 60) r = K.ride(i, b, 50, 1 / 60); return [...r]; };
test('both looks are there: realistic is the usual one, classic for a computer that needs things easy, and a choice stays', () => {
  assert.equal(cleanQuality({}).cars, 'real'); assert.equal(cleanQuality({ ...PRESETS.low }).cars, 'classic'); assert.equal(cleanQuality({ ...PRESETS.low, cars: 'real' }).cars, 'real'); assert.equal(cleanQuality({ cars: 'x' }).cars, 'real');
  setQuality({ cars: 'classic' }); assert.equal(realistic(), false); setQuality({ cars: 'real' }); assert.equal(realistic(), true); assert.equal(Q.cars, 'real');
  const set = readFileSync(new URL('../src/motor/motorSet.js', import.meta.url), 'utf8'); assert.match(set, /realistic\(\) \? photoKit/); assert.match(set, /index: kit \? REAL : 99/); assert.notDeepEqual(tasteOf(REAL), tasteOf(99));
});
test('a body moves on its springs: nose down on the brakes, up under power, out of the bend, and level again', () => {
  for (const kind of ['stock', 'grand']) { const K = kit(kind), stop = hold(K, { lon: -1.4 }, 1.5), go = hold(K, { lon: 0.9 }, 1.5), left = hold(K, { lat: 1.2 }, 1.5), right = hold(K, { lat: -1.2 }, 1.5), rest = hold(K, {}, 3); assert.ok(stop[1] > 0.005, `${kind} ${stop}`); assert.ok(go[1] < -0.004); assert.ok(left[0] > 0.004 && right[0] < -0.004); assert.ok(Math.abs(rest[0]) < 1e-3 && Math.abs(rest[1]) < 1e-3); }
  const K = kit(); for (const dt of [1 / 240, 1 / 20, 0.5]) for (let i = 0; i < 200; i++) assert.ok(K.ride(1, { lon: i % 7 - 3, lat: i % 5 - 2, rough: 0.2 }, 80, dt).every((v) => Math.abs(v) < 0.2), 'never off its springs, however slow the computer');
});
test('brakes glow after hard braking from speed, not from a touch, and cool down', () => {
  const K = kit('grand'), m = new THREE.Matrix4(), run = (b, sp, secs) => { let h; for (let t = 0; t < secs; t += 1 / 60) h = K.wheel(0, m, b, sp, 1 / 60, 0, 0, 0); return h; }; assert.equal(run({ brk: 0.1 }, 40, 2), 0); assert.ok(run({ brk: 1 }, 70, 1.2) > 0.4); assert.equal(run({ brk: 0 }, 50, 6), 0);
});
test('smoke starts with the angle of a slide', () => { const K = kit(), v = { speed: 30, psi: 0 }, at = (a) => K.slide({ vx: Math.sin(a) * 30, vz: Math.cos(a) * 30 }, v); assert.equal(at(0.05), 0); assert.ok(at(0.3) > 0.5); assert.ok(at(-0.3) > 0.5); assert.equal(K.slide({ vx: 2, vz: 0 }, { speed: 2, psi: 0 }), 0); });
test('every kind of weather has its sky, its light and something to mirror', () => { for (const sky of ['day', 'damp', 'rain', 'night']) { const S = new THREE.Scene(), K = kit('stock', sky, S); assert.ok(K.dome.userData.sky && S.userData.photo.exposure > 0.5 && S.userData.around.children.length > 3); assert.equal(K.light.length, 7); } });
test('the calm stick is the usual one for the cars: old games are moved over once, and a choice made since stays', () => {
  assert.equal(cleanCars().feel, 'calm'); assert.equal(cleanCars({ feel: 'normal' }).feel, 'calm'); assert.equal(cleanCars({ feel: 'quick' }).feel, 'quick'); const c = cleanCars({}); c.feel = 'normal'; assert.equal(cleanCars(JSON.parse(JSON.stringify(c))).feel, 'normal'); assert.ok(FEELS.calm && stick(0.5) < stick(0.5, 'normal'));
});
test('ultra realistic cars: clearcoat Fresnel, carbon roughness, launch wheelspin blur, HDR brake lamps, 16x anisotropy, and clean exit', async () => {
  const fake = () => new Proxy({}, { get: (o, k) => (k === 'measureText' ? () => ({ width: 10 }) : /Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : o[k] ?? (() => {})), set: (o, k, v) => { o[k] = v; return true; } });
  globalThis.document ??= { querySelector: () => null, createElement: () => ({ width: 64, height: 64, style: {}, getContext: () => fake(), addEventListener() {}, toDataURL: () => '' }) };
  const { Fleet, numberSheet, wheelGeo } = await import('../src/motor/carModel.js');
  setQuality(PRESETS.ultra);
  for (const kind of ['grand', 'stock']) {
    const S = new THREE.Scene(), K = photoKit({ T: { kind }, scene: S, sky: 'day', wet: 0.3, n: 2 }), car = { no: 7, a: '#e02a32', b: '#ffffff', art: 1, by: 'Squawk' }, F = new Fleet(kind, [car, car], numberSheet([car, car]), S, { sky: true });
    const sh = { vertexShader: '#include <common>\n#include <beginnormal_vertex>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <metalnessmap_fragment>\n#include <normal_fragment_begin>\n#include <opaque_fragment>', uniforms: {} };
    F.paint.material.onBeforeCompile(sh); assert.match(sh.fragmentShader, /getIBLRadiance/); assert.match(sh.fragmentShader, /D_GGX/);
    const cSh = { ...sh, uniforms: {} }; F.black.material.onBeforeCompile(cSh); assert.match(cSh.fragmentShader, /vTrim/);
    const [wGeo, [rubM, rimM]] = K.wheels(wheelGeo(kind)), rSh = { vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <map_fragment>\n#include <emissivemap_fragment>', uniforms: {} };
    rimM.onBeforeCompile(rSh); assert.match(rSh.fragmentShader, /for\(int i=1;i<=4;i\+\+\)/); assert.ok(rubM.onBeforeCompile);
    const roadMat = K.road(new THREE.MeshStandardMaterial(), '#55565c', '#303136'), dSh = { vertexShader: '#include <common>\n#include <begin_vertex>', fragmentShader: '#include <common>\n#include <color_fragment>\n#include <roughnessmap_fragment>\n#include <normal_fragment_maps>', uniforms: {} };
    roadMat.onBeforeCompile(dSh); assert.equal(dSh.uniforms.tGrain.value.anisotropy, 16);
    K.wheel(2, new THREE.Matrix4(), { skid: 0.8, thr: 1 }, 3, 1 / 60, 0, 0, 0); assert.ok(wGeo.getAttribute('turning').getX(2) > 0.6, 'rear wheelspin blurs spokes at launch');
    K.chassis(0, new THREE.Matrix4(), 0.04); K.lamps(0, new THREE.Matrix4(), { brk: 1 }); K.update(1);
    const rearMesh = S.children.find((o) => o.isInstancedMesh && o.count === (kind === 'grand' ? 6 : 4) && o.instanceColor);
    const c = new THREE.Color(); rearMesh.getColorAt(0, c); assert.ok(c.r > 2.5, `${kind} brake lamp HDR intensity ${c.r} crosses selective bloom threshold`);
    const kept = S.userData.around.userData.own; assert.ok(kept.length > 6); S.environment = new THREE.Texture(); K.dispose();
    assert.equal(S.environment, null); assert.equal(S.userData.around, undefined); assert.equal(S.userData.photo, undefined);
  }
  setQuality(PRESETS.high);
});
test('motorSet runs every camera, kerb and off-track particle, and disposes cleanly in both games', async () => {
  const fake = () => new Proxy(function () {}, { get: (o, k) => (k === Symbol.toPrimitive ? () => 0 : k === 'measureText' ? () => ({ width: 10 }) : k === 'createImageData' || k === 'getImageData' ? (a, b, c, d) => ({ data: new Uint8ClampedArray((c || a) * (d || b) * 4), width: c || a, height: d || b }) : /Gradient/.test(String(k)) ? () => ({ addColorStop() {} }) : fake()), set: () => true, apply: () => fake() });
  globalThis.document ??= { createElement: () => ({ width: 64, height: 64, style: {}, getContext: () => fake(), addEventListener() {}, toDataURL: () => '' }) };
  const { motorSet } = await import('../src/motor/motorSet.js'), { PartySim } = await import('../src/party/PartySim.js'), { FlamingoModel } = await import('../src/render/FlamingoModel.js'), { lookOf } = await import('../src/render/styles.js');
  setQuality({ ...PRESETS.ultra, cars: 'real' });
  for (const [id, venue] of [['formula', 'spielberg'], ['flockcar', 'bristol']]) {
    const entrants = Array.from({ length: 4 }, (_, i) => ({ key: `P${i}`, name: `Bird ${i}`, human: i < 2 ? i : -1, mods: {}, look: {}, skill: 0.5 }));
    const s = new PartySim(id, entrants, { seed: 'set', extra: { car: { venue, laps: 3, field: 4, drama: false } } });
    const scene = new THREE.Scene(), sun = new THREE.DirectionalLight(); sun.castShadow = true; scene.add(new THREE.HemisphereLight(), sun, sun.target);
    const models = entrants.map(() => new FlamingoModel({}, { simple: true, npc: true, light: true })), discs = entrants.map(() => new THREE.Mesh()); models.forEach((m) => scene.add(m.root));
    const ses = { inks: lookOf('concrete', 'poster'), land: new THREE.Mesh(), sky: new THREE.Mesh(), sun, looks: entrants.map(() => ({})), models, discs, humans: s.locals(), audio: {}, time: 1, view: s.birds, fx: { emit() {}, burst() {} }, hud: { h: 720, brake: [] } };
    const set = motorSet(s, scene, ses), cam = new THREE.PerspectiveCamera(60, 16 / 9, 0.1, 2000), eye = {};
    while (['film', 'plan'].includes(s.flag)) { for (const b of s.birds) if (b.book) b.book.ready = true; s.step([]); }
    for (let k = 0; k < 40; k++) s.step([]);
    set.update(1 / 60, 1, s.birds);
    for (const c of [0, 1, 2, 3, 4, 5]) { s.birds[0].camera = c; set.lens(cam, 0, s.birds[0], s.birds[0], 1 / 60, 16 / 9, eye); assert.ok(Number.isFinite(cam.fov) && cam.fov > 8 && cam.fov < 90, `${id} cam ${c}`); set.before(cam, s.birds[0]); set.after(cam, s.birds[0], null); }
    set.dispose(); assert.equal(scene.environment, null);
  }
  setQuality(PRESETS.high);
});
