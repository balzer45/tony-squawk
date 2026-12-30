import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { TripPost } from '../src/render/psychedelia.js';
import { PRESETS, setQuality } from '../src/render/quality.js';
import { RoomSet } from '../src/resort/roomSet.js';

function driver(ext, accepts = () => true) {
  const initial = {}, probes = []; let current = initial, released = 0;
  const gl = { FRAMEBUFFER_COMPLETE: 1, checkFramebufferStatus: () => +accepts(current) };
  return { extensions: { has: (k) => ext.includes(k) }, domElement: { width: 640 }, getContext: () => gl,
    getRenderTarget: () => current, setRenderTarget(t) { current = t; if (t !== initial) { probes.push(t); t.addEventListener('dispose', () => released++); } },
    check() { assert.equal(current, initial); assert.equal(released, probes.length); } };
}
const full = ['EXT_color_buffer_float'], half = ['EXT_color_buffer_half_float'];
test('WebGL without float attachments keeps outlines and the guard on byte targets', () => {
  for (const r of [driver([]), driver(full, () => false), driver(half, () => { throw Error('unsupported'); })]) {
    const p = new TripPost(r); p.resize(640, 360); r.check();
    for (const t of [p.scene, p.a, p.b, p.calmA, p.calmB, p.softA, p.softB, p.finish.aoA, p.finish.aoB, ...p.finish.mips]) assert.equal(t.texture.type, THREE.UnsignedByteType);
    assert.equal(p.scene.samples, 0); assert.equal(p.mat.uniforms.tDepth.value, p.scene.depthTexture);
    assert.equal(p.calm.defines.BYTE_GUARD, 1); assert.equal(p.around.floatOK, false);
    assert.deepEqual([p.calmA.width, p.calmA.height], [80, 60]);
  }
});
test('WebGL accepts half-only or rejects packed and MSAA independently', () => {
  for (const ext of [half, full]) {
    const r = driver(ext, t => t.texture.type === THREE.HalfFloatType && !t.samples), p = new TripPost(r);
    p.resize(640, 360); r.check(); assert.equal(p.scene.texture.type, THREE.HalfFloatType); assert.equal(p.scene.samples, 0);
    assert.equal(p.calmA.texture.type, THREE.HalfFloatType);
  }
});
test('both potato presets start without MSAA and can switch to Ultra and back at fixed size', () => {
  try {
    for (const low of [PRESETS.potato, PRESETS.superSadPotato]) {
      setQuality(low); const r = driver(full), p = new TripPost(r);
      for (const q of [low, PRESETS.ultra, low]) {
        setQuality(q); p.resize(640, 360); r.check();
        for (const t of [p.scene, p.a, p.b, ...p.finish.mips]) {
          assert.equal(t.texture.type, q === low ? THREE.UnsignedByteType : THREE.UnsignedInt101111Type);
          assert.equal(t.texture.format, q === low ? THREE.RGBAFormat : THREE.RGBFormat);
        }
        assert.equal(p.scene.samples, q.smooth); assert.equal(p.finish.ldrA.width, q.polish ? 640 : 2);
      }
    }
  } finally { setQuality(PRESETS.high); }
});
test('compact city drops only vacated interiors, even with four independent views', () => {
  const map = { rooms: Array.from({ length: 6 }, (_, i) => ({ i })) }, dropped = [];
  const rooms = Object.create(RoomSet.prototype);
  Object.assign(rooms, { compact: () => true, wait: 1, made: new Map(map.rooms.map(({ i }) => [i, { group: {}, tick() {}, dispose() { dropped.push(i); } }])) });
  rooms.tick(0, 0, { map }, [1, 2, 3, 5].map(room => ({ room })));
  assert.deepEqual(dropped, [0, 4]); assert.deepEqual([...rooms.made.keys()], [1, 2, 3, 5]);
});
test('WebGL can use RGBA for shade when the two-channel attachment fails', () => {
  const r = driver(full, t => t.texture.format !== THREE.RGFormat), p = new TripPost(r);
  assert.equal(p.finish.aoA.texture.format, THREE.RGBAFormat); assert.equal(p.finish.aoA.texture.type, THREE.HalfFloatType);
  assert.equal(p.scene.texture.type, THREE.UnsignedInt101111Type); r.check();
});
test('detached door signs release geometry, texture and material exactly once', () => {
  const rooms = Object.create(RoomSet.prototype), released = [];
  const part = name => ({ dispose: () => released.push(name) });
  rooms.signs = [{ geometry: part('plane'), material: { ...part('paint'), map: part('sign') } }];
  rooms.dropSigns(); rooms.dropSigns();
  assert.deepEqual(released, ['plane', 'sign', 'paint']); assert.equal(rooms.signs.length, 0);
});
