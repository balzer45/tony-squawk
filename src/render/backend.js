// The one place a graphics renderer is made. Phase 1 of the WebGPU migration: the game still draws with WebGLRenderer, and Three's official node
// bridge is wired so the TSL materials coming next can be checked while the picture stays exactly as it was. Nothing here knows about the rules.
// ?gpu=webgl (default) | auto | webgpu | nodes | probe. auto is WebGL until the post chain is TSL too (Phase 6); webgpu asked for before then
// says why it fell back. nodes: the WebGL renderer with the node bridge installed up front. probe: index.html answers it without loading the game.
import * as THREE from 'three';

export const PREFIX = '[gpu]';
export const MODES = ['auto', 'webgl', 'webgpu', 'nodes', 'probe'];
/** Phase 6 turns this on: by then the post chain and every GLSL material are TSL, so WebGPURenderer can draw the whole game. */
export const TSL_READY = true;

export const gpuChoice = (search = location.search) => { const v = new URLSearchParams(search).get('gpu'); return MODES.includes(v) ? v : 'auto'; };

/** Which renderer to make, and why. Pure, so a test can look at both halves of the migration without flipping the switch. */
export function decideGPU(request = 'auto', { ready = TSL_READY } = {}) {
  if (request === 'webgpu' && !ready) return { kind: 'webgl', why: 'webgpu was asked for, but the post chain is still GLSL: drawing with WebGL until Phase 6' };
  if (request === 'auto') return { kind: ready ? 'webgpu' : 'webgl', why: '' };
  if (request === 'webgpu') return { kind: 'webgpu', why: '' };
  return { kind: 'webgl', why: '' };   // webgl, nodes, probe and anything misspelled
}

/** What the browser says about its WebGPU adapter, in plain words. null: no WebGPU, no adapter, or a browser that will not say. */
export async function adapterInfo() {
  try {
    if (typeof navigator === 'undefined' || !navigator.gpu) return null;
    let a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); a ??= await navigator.gpu.requestAdapter();
    if (!a) return null;
    // GPUAdapterInfo is all getters, so it cannot be spread; read the fields. requestAdapterInfo() is the older door, kept for older browsers.
    let i = {}; try { i = a.info ?? (a.requestAdapterInfo ? await a.requestAdapterInfo() : {}); } catch { /* an older browser */ }
    const field = (k) => { try { return String(i?.[k] ?? ''); } catch { return ''; } };
    const vendor = field('vendor'), architecture = field('architecture'), device = field('device'), description = field('description');
    // Chromium hides the marketing name (nvidia, ampere), so the game's graphics page still names the chip by asking WebGL, as it always has.
    return { name: description || [vendor, device].filter(Boolean).join(' ') || architecture || 'unknown', vendor, device, architecture, fallback: !!a.isFallbackAdapter, features: a.features ? a.features.size : 0, maxBufferSize: a.limits?.maxBufferSize ?? 0, maxTextureDimension2D: a.limits?.maxTextureDimension2D ?? 0 };
  } catch (e) { console.warn(`${PREFIX} could not ask for an adapter`, e); return null; }
}

const bridged = new WeakSet();
/** Three's official addon that lets a TSL node material draw on WebGLRenderer. Kept out of the boot path: it is 2.5 MB of three.webgpu and
 *  three.nodes, and nothing needs it before the first TSL material. Phase 2 calls this, or ask for ?gpu=nodes to install it now.
 *  three/addons is a bare specifier, answered by the import map with the vendored addon's own `three`/`three/node` imports. */
export function installNodes(renderer) {
  if (renderer.isWebGPURenderer || bridged.has(renderer)) return Promise.resolve(bridged.has(renderer));
  bridged.add(renderer);
  return import('three/addons/tsl/WebGLNodesHandler.js').then(({ WebGLNodesHandler }) => { renderer.setNodesHandler(new WebGLNodesHandler()); console.info(`${PREFIX} node bridge ready`); return true; })
    .catch((e) => { bridged.delete(renderer); console.warn(`${PREFIX} node bridge unavailable`, e); return false; });
}

/** The game's renderer, and what it chose: { renderer, kind, drawing, requested, why, adapter }. kind is the renderer class, 'webgpu' for a
 *  WebGPURenderer and 'webgl' for the old one; drawing is the GPU backend actually in use, which can be 'webgl' when a WebGPURenderer fell back.
 *  adapter is a promise of the WebGPU adapter, or null. Nothing waits on it: it is a log line, asked for once so a WebGPU renderer can share its
 *  adapter with it rather than race a second. */
export async function createBackend(canvas, { search = location.search, debug = false, adapter: given } = {}) {
  const requested = gpuChoice(search), { kind, why } = decideGPU(requested);
  console.info(`${PREFIX} ${kind} backend${why ? `: ${why}` : ''}; three r${THREE.REVISION}; webgpu ${typeof navigator !== 'undefined' && navigator.gpu ? 'present' : 'absent'}`);
  let renderer;
  if (kind === 'webgpu') { const W = await import('three/webgpu'); renderer = new W.WebGPURenderer({ canvas, antialias: false, alpha: false, depth: false, stencil: false }); await renderer.init(); }
  else {
    renderer = new THREE.WebGLRenderer({ canvas, powerPreference: 'high-performance', depth: false, stencil: false });
    if (renderer.debug) renderer.debug.checkShaderErrors = debug;   // asking for its remarks makes the driver finish one shader before the next
    // Three hands every GLSL material to this bridge, so in Phase 2 the game can run TSL while the picture stays on WebGL. Asked for by
    // ?gpu=nodes, or by Phase 2's first TSL material; the 2.5 MB of three.webgpu is not shipped in the ordinary boot path.
    // The node side is loaded only when ?gpu=nodes asked for it, and it must be in place before main.js makes the first node material: a
    // material handed over while the bridge is still arriving draws with nothing. A bridge that cannot be installed falls back to the GLSL.
    if (requested === 'nodes' && !(await installNodes(renderer))) return { renderer, kind, drawing: 'webgl', requested: 'webgl', why: 'node bridge unavailable', adapter: given ?? adapterInfo() };
  }
  // Which GPU backend is really drawing, for the log: a WebGPURenderer can fall back to WebGL 2 by itself, and that is the first thing a report
  // about a wrong or missing picture needs to know. A renderer that has not started yet says null.
  const drawing = renderer.isWebGPURenderer ? (renderer.backend?.isWebGLBackend ? 'webgl' : renderer.backend?.isWebGPUBackend ? 'webgpu' : null) : 'webgl';
  const adapter = (given ?? adapterInfo()).then((a) => {
    console.info(`${PREFIX} adapter ${a ? `${a.name}${a.vendor ? ` (${a.device || a.architecture || 'no model name'})` : ''}, ${a.features} features, maxTexture2D ${a.maxTextureDimension2D}${a.fallback ? ', fallback' : ''}` : 'none'}`);
    return a;
  });
  return { renderer, kind, drawing, requested, why, adapter };
}

