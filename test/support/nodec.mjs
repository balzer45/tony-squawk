// Builds a node material to GLSL in Node, with no browser and no graphics chip, so a port can be checked for mistakes by the ordinary test
// run. It is the same GLSLNodeBuilder the WebGL node bridge uses to draw: if this makes no shader, the game would draw nothing.
import * as THREE from 'three';
import * as W from 'three/webgpu';
import * as T from 'three/tsl';

/** The least a renderer has to be for the builder: no canvas, no driver, no drawing. */
function bare() {
  const gl = { getParameter: () => 4096, getExtension: () => null, getShaderPrecisionFormat: () => ({ precision: 23, rangeMin: 127, rangeMax: 127 }), getContextAttributes: () => ({}), VERSION: 0x1f02 };
  const backend = { isWebGLBackend: true, capabilities: { isWebGL2: true, maxAnisotropy: 1 }, extensions: { has: () => false, get: () => null }, getContext: () => gl, getMaxAnisotropy: () => 1, getRenderTarget: () => null };
  backend.capabilities.getUniformBufferLimit = () => 64 * 1024;
  backend.getUniformBufferLimit = () => 64 * 1024;
  return { backend, isWebGLRenderer: true, library: new W.StandardNodeLibrary(), contextNode: T.context({}), lighting: { enabled: false }, shadowMap: { enabled: false, type: 1 }, nodes: {}, info: { render: {} }, debug: { diagnostics: { keywords: false, declarationErrors: false, shaderErrors: false } }, toneMapping: THREE.NoToneMapping, outputColorSpace: THREE.SRGBColorSpace, getRenderTarget: () => null, getMRT: () => null, getPMREMGenerator: () => ({ fromCubemap: () => ({ texture: Object.assign(new THREE.CubeTexture(), { isPMREMTexture: true }) }), fromEquirectangular: () => ({ texture: Object.assign(new THREE.CubeTexture(), { isPMREMTexture: true }) }), fromScene: () => ({ texture: Object.assign(new THREE.CubeTexture(), { isPMREMTexture: true }) }) }), hasFeature: () => false, getRenderTargetCount: () => 0, depth: true, stencil: true, autoClear: true };
}

/** The shader a material would build, or the error it cannot get past. */
export function glslOf(material, { geometry = new THREE.BoxGeometry(), stage = 'fragment', object = null, lit = false } = {}) {
  const mesh = object ?? new THREE.Mesh(geometry, material), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 10); cam.position.z = 3; cam.updateMatrixWorld();
  const b = new W.GLSLNodeBuilder(mesh, bare()); b.setShaderStage(stage); b.camera = cam; b.scene = new THREE.Scene(); if (lit) { b.renderer.lighting.enabled = true; const L = new W.LightsNode(); L.setLights([new THREE.AmbientLight(0xffffff, 1)]); b.lightsNode = L; b.materials = [material]; }
  try { b.build(); return { ok: true, code: stage === 'fragment' ? b.fragmentShader : b.vertexShader }; }
  catch (e) { return { ok: false, error: `${e.message}\n${String(e.stack).split('\n').slice(1, 6).join('\n')}` }; }
}
/** Both halves of a material, as [vertex, fragment]. */
export const bothOf = (m, more) => ({ vertex: glslOf(m, { ...more, stage: 'vertex' }), fragment: glslOf(m, { ...more, stage: 'fragment' }) });

/** The least a renderer has to be for the WGSL builder: the same stand-in, saying it is a WebGPU backend so every node that asks which
 *  renderer is drawing takes the WebGPU branch. No device and no canvas: the shader is written, never run. */
function bareGpu() {
  const r = bare();
  r.backend = { isWebGPUBackend: true, capabilities: { isWebGL2: false, maxAnisotropy: 1 }, extensions: { has: () => false, get: () => null }, getMaxAnisotropy: () => 1, getRenderTarget: () => null };
  r.backend.utils = { getTextureSampleData: (t) => ({ primarySamples: t?.isDepthTexture && !t.isArrayTexture ? t.renderTarget?.samples || 1 : 1 }) };
  r.backend.capabilities.getUniformBufferLimit = () => 64 * 1024;
  r.backend.getUniformBufferLimit = () => 64 * 1024;
  r.isWebGPURenderer = true; r.isWebGLRenderer = false;
  return r;
}

/** The WGSL a material would build on a WebGPU renderer, or the error it cannot get past. A raw GLSL builtin (gl_PointCoord, gl_FragCoord)
 *  that has no WGSL twin is written out as it is, and the browser's own compiler is the one that refuses it; the tests read the shader here
 *  instead, so a shader full of GLSL names is caught without a GPU. */
export function wgslOf(material, { geometry = new THREE.BoxGeometry(), stage = 'fragment', object = null } = {}) {
  const obj = object ?? new THREE.Mesh(geometry, material), cam = new THREE.PerspectiveCamera(50, 1, 0.1, 10); cam.position.z = 3; cam.updateMatrixWorld();
  const b = new W.WGSLNodeBuilder(obj, bareGpu()); b.setShaderStage(stage); b.camera = cam; b.scene = new THREE.Scene();
  try { b.build(); return { ok: true, code: stage === 'fragment' ? b.fragmentShader : b.vertexShader }; }
  catch (e) { return { ok: false, error: `${e.message}\n${String(e.stack).split('\n').slice(1, 6).join('\n')}` }; }
}
