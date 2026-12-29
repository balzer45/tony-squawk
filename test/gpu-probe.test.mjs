// Phase 0 of the WebGPU migration: the restored build files, the hidden probe, and the WebGL node bridge.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');

test('the WebGPU build files are present and export what the migration needs', async () => {
  for (const f of ['three.core.js', 'three.nodes.js', 'three.webgpu.js', 'three.tsl.js']) assert.ok(existsSync(new URL(`node_modules/three/build/${f}`, root)), f);
  const W = await import('three/webgpu'), T = await import('three/tsl');
  for (const n of ['WebGPURenderer', 'RenderTarget', 'NodeMaterial', 'MeshStandardNodeMaterial', 'RenderPipeline', 'PostProcessing']) assert.equal(typeof W[n], 'function', n);
  assert.equal(typeof W.RenderPipeline, 'function');
  assert.equal(typeof T.pass, 'function'); assert.equal(typeof T.Fn, 'function'); assert.equal(typeof T.attribute, 'function');
});

test('the ordinary game still loads the WebGL build, and the probe is hidden behind ?gpu=probe', () => {
  const h = read('index.html');
  assert.ok(h.includes('"three":"/node_modules/three/build/three.module.js"'));
  assert.ok(h.includes('"three/webgpu":"/node_modules/three/build/three.webgpu.js"'));
  assert.ok(h.includes('"three/tsl":"/node_modules/three/build/three.tsl.js"'));
  assert.ok(h.includes('"three/addons/":"/src/vendor/three/"'));
  assert.ok(h.includes("gpu === 'probe'"));
  assert.ok(h.includes("import('/src/main.js')"));
});

test('the WebGL node bridge is kept in src so the installer cannot drop it', () => {
  const p = 'src/vendor/three/tsl/WebGLNodesHandler.js';
  assert.ok(existsSync(new URL(p, root)));
  const s = read(p);
  assert.ok(s.includes("from 'three'") && s.includes("from 'three/tsl'") && s.includes("from 'three/webgpu'"));
  assert.ok(read('src/render/gpuProbe.js').includes('installNodes'), 'the probe proves the factory\'s own bridge, not a copy');
  assert.ok(read('src/render/backend.js').includes("three/addons/tsl/WebGLNodesHandler.js"));
});
