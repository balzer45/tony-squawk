import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { setSeason } from '../src/core/season.js';
import { prepareTSL } from '../src/render/tsl/index.js';
import { ACTS, ACT, LEN, COME, GO, actOn, castAt } from '../src/resort/popups.js';
import { buildPopups } from '../src/resort/popupSet.js';
import { groundOf } from '../src/resort/ground.js';
import { buildShows } from '../src/resort/showSet.js';
import { SHOW_BY, floatAt } from '../src/resort/shows.js';
import { wgslOf } from './support/nodec.mjs';

function canvas(t) {
  const ctx = new Proxy({}, { get: (_, k) => k === 'measureText' ? () => ({ width: 30 }) : () => {} });
  const was = globalThis.document;
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  t.after(() => { if (was) globalThis.document = was; else delete globalThis.document; });
}

for (const gpu of [false, true]) test((gpu ? 'WebGPU' : 'WebGL') + ' street acts arrive, perform, leave and return', async t => {
  setSeason(true); t.after(() => setSeason(null));
  if (gpu) await prepareTSL();
  canvas(t);
  const scene = new THREE.Scene(), pops = buildPopups(scene, { put() { return this; } });
  for (const A of ACTS) {
    // Night mode at this time excludes the daytime parade and its route closures.
    const s = { hour: 'night', encore: { id: A.id, at: 100 } };
    const tick = time => pops.tick(s, time, [A]);
    assert.equal(actOn(s, A, 110), 10, A.id);
    let cast, first;
    for (let i = -COME * 10; i < (LEN + GO) * 10; i++) {
      tick(100 + i / 10);
      if (i === 100) {
        const positions = A.cast.map(m => castAt(A, m, 10));
        cast = pops.group.children.find(g => g.isGroup && g.visible && g.children.some(m => {
          const a = m.instanceMatrix.array;
          return positions.some(p => Math.hypot(a[12] - p.x, a[14] - p.z) < 0.01);
        }));
        assert.ok(cast, A.id);
        assert.equal(cast.children.reduce((n, m) => n + m.count, 0), A.cast.length, A.id);
        for (const m of cast.children) {
          assert.ok(m.visible && m.geometry.attributes.position.count && m.instanceMatrix.array.every(Number.isFinite), A.id);
          if (gpu) {
            // Three binds interleaved attributes once, plus the per-instance colour and transform.
            const inputs = [...Object.values(m.geometry.attributes), m.instanceMatrix, m.instanceColor];
            const slots = new Set(inputs.map(a => a.isInterleavedBufferAttribute ? a.data : a)).size;
            assert.ok(slots <= 8, A.id + ' uses ' + slots + ' vertex buffers');
            for (const stage of ['vertex', 'fragment']) {
              const shader = wgslOf(m.material, { object: m, geometry: m.geometry, stage });
              assert.ok(shader.ok, A.id + ': ' + shader.error);
            }
          }
        }
        first = cast.children[0].instanceMatrix.array.slice();
      }
      if (i === 117) assert.notDeepEqual(cast.children[0].instanceMatrix.array, first, A.id);
    }
    tick(100 + LEN + GO); assert.equal(cast.visible, false, A.id);
    tick(110); assert.ok(cast.visible);
    pops.tick(s, 110, []); assert.equal(cast.visible, false);
    tick(110); assert.ok(cast.visible);
  }
  t.diagnostic(ACTS.length + ' acts');
});

test('nearby day and night floats keep the live update running by the quartet', async t => {
  await prepareTSL(); canvas(t);
  const scene = new THREE.Scene(), stage = buildShows(scene), eyes = [ACT.quartet];
  const pops = buildPopups(scene, { put() { return this; } });
  for (const id of ['parade', 'glow']) {
    const show = SHOW_BY[id], s = { encore: { id: 'quartet', at: show.at + 65 } }; let near = false;
    for (let time = 0; time < show.len; time++) {
      const p = floatAt(show, 0, time, {});
      const now = time + show.at;
      stage.tick({ show, t: time }, Number(id === 'glow'), eyes, now);
      pops.tick(s, now, eyes);
      if (p && Math.hypot(p.x - eyes[0].x, p.z - eyes[0].z) < 240 && time > 65 && time < 165) {
        near = true;
        const expected = castAt(ACT.quartet, ACT.quartet.cast[0], time - 65);
        assert.ok(pops.group.children.some(g => g.visible && g.children.length === 4 && g.children.some(m => {
          const a = m.instanceMatrix.array;
          return Math.hypot(a[12] - expected.x, a[14] - expected.z) < 0.01;
        })), id + ' interrupted the quartet');
      }
    }
    assert.ok(near); stage.tick(null, 0, eyes, show.at + show.len);
  }
});

test('WebGPU resort paving keeps the base depth and ordered overlay offsets', async () => {
  await prepareTSL();
  const scene = new THREE.Scene(), plaza = [[0, 0], [0, 20], [20, 20], [20, 0]];
  groundOf(scene, { lands: [{ L: plaza, id: 'street' }], ground: { path: [[plaza]] }, ways: {}, land: () => 'street' });
  assert.ok(scene.children.length >= 5);
  for (const m of scene.children) {
    const layer = m.renderOrder + 60, mat = m.material;
    assert.ok(mat.isNodeMaterial);
    assert.ok(mat.depthTest);
    const shader = wgslOf(mat, { object: m, geometry: m.geometry });
    assert.ok(shader.ok, shader.error);
    assert.equal(mat.depthWrite, layer === 0);
    if (layer > 0) {
      assert.ok(mat.polygonOffset, 'missing offset on layer ' + layer);
      assert.equal(mat.polygonOffsetFactor, -layer * 0.5);
      assert.equal(mat.polygonOffsetUnits, -layer * 6);
      assert.equal(mat.vertexColors, true);
    }
  }
});
