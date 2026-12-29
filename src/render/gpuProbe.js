// The hidden migration check: open the game with ?gpu=probe. It loads none of the game; it reports the browser's WebGPU adapter, whether
// WebGPURenderer starts, and whether the factory's own node bridge (src/render/backend.js) can draw a NodeMaterial on WebGL. Nothing here runs
// on the ordinary path.
const PREFIX = '[gpu-probe]';
const text = (e) => String(e?.stack || e?.message || e);

export async function probe() {
  const out = { when: new Date().toISOString(), secure: isSecureContext, gpu: !!navigator.gpu, adapter: null, exports: null, webgpu: null, webglNodes: null, ua: navigator.userAgent };
  const lines = [], say = (ok, what, more = '') => { const line = `${ok ? 'ok  ' : 'FAIL'} ${what}${more ? `: ${more}` : ''}`; lines.push(line); console.log(`${PREFIX} ${line}`); return line; };
  const pre = Object.assign(document.createElement('pre'), { id: 'gpu-probe' }); pre.style.cssText = 'position:fixed;inset:0;margin:0;padding:18px;overflow:auto;background:#1a0b2a;color:#fff3d1;font:14px ui-monospace,Menlo,monospace;white-space:pre-wrap;z-index:99'; document.body.append(pre);
  const show = () => { pre.textContent = `${PREFIX}\n${lines.join('\n')}\n\n${JSON.stringify(out, null, 2)}`; };

  try {
    const W = await import('three/webgpu'), T = await import('three/tsl');
    out.exports = { WebGPURenderer: typeof W.WebGPURenderer, RenderTarget: typeof W.RenderTarget, RenderPipeline: typeof W.RenderPipeline, PostProcessing: typeof W.PostProcessing, NodeMaterial: typeof W.NodeMaterial, MeshStandardNodeMaterial: typeof W.MeshStandardNodeMaterial, WebGLNodesHandler: typeof W.WebGLNodesHandler, pass: typeof T.pass, Fn: typeof T.Fn };
    say(out.exports.WebGPURenderer === 'function' && out.exports.RenderTarget === 'function' && out.exports.NodeMaterial === 'function' && out.exports.MeshStandardNodeMaterial === 'function' && out.exports.pass === 'function', 'exports', JSON.stringify(out.exports));
  } catch (e) { out.exports = { error: text(e) }; say(false, 'exports', out.exports.error); }

  if (!navigator.gpu) say(false, 'navigator.gpu', 'absent');
  else {
    say(true, 'navigator.gpu', 'present');
    const { adapterInfo } = await import('./backend.js');   // the same reading the game logs, so a probe and a game run never disagree
    out.adapter = await adapterInfo(); say(!!out.adapter, 'adapter', out.adapter ? JSON.stringify(out.adapter) : 'none');
  }

  try {
    const W = await import('three/webgpu'), canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), r = new W.WebGPURenderer({ canvas, antialias: false, alpha: false });
    r.setSize(64, 64, false); await r.init();
    const m = new W.MeshBasicNodeMaterial(); m.color.setHex(0xff2d86);
    const scene = new W.Scene(); scene.add(new W.Mesh(new W.BoxGeometry(1, 1, 1), m));
    const cam = new W.PerspectiveCamera(50, 1, 0.1, 10); cam.position.z = 2; r.render(scene, cam);
    const backend = r.backend?.isWebGPUBackend ? 'webgpu' : r.backend?.isWebGLBackend ? 'webgl2-fallback' : 'unknown';
    out.webgpu = { ok: true, backend, webgpuBackend: !!r.backend?.isWebGPUBackend, fallback: !!r.backend?.isWebGLBackend }; say(true, 'WebGPURenderer', backend);
    await r.dispose();
  } catch (e) { out.webgpu = { ok: false, error: text(e) }; say(false, 'WebGPURenderer', out.webgpu.error); }

  try {
    // The same bridge the game will use, from the factory itself, so this checks src/render/backend.js and not a copy of it.
    const THREE = await import('three'), W = await import('three/webgpu'), { installNodes } = await import('./backend.js');
    const canvas = Object.assign(document.createElement('canvas'), { width: 64, height: 64 }), r = new THREE.WebGLRenderer({ canvas, antialias: false });
    const has = typeof r.setNodesHandler === 'function'; r.setSize(64, 64, false); const bridged = await installNodes(r);
    const target = new THREE.WebGLRenderTarget(64, 64), m = new W.MeshBasicNodeMaterial(); m.color.setHex(0xff2d86);
    const scene = new THREE.Scene(); scene.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), m));
    const cam = new THREE.PerspectiveCamera(50, 1, 0.1, 10); cam.position.z = 2;
    r.setRenderTarget(target); r.render(scene, cam); const px = new Uint8Array(4); r.readRenderTargetPixels(target, 32, 32, 1, 1, px); r.setRenderTarget(null);
    out.webglNodes = { ok: has && bridged && px[0] + px[1] + px[2] > 0, setNodesHandler: has, pixel: [...px], handler: 'WebGLNodesHandler', via: 'src/render/backend.js' };
    say(out.webglNodes.ok, 'WebGLRenderer + WebGLNodesHandler', `pixel ${px.join(',')}`);
    target.dispose(); r.dispose();
  } catch (e) { out.webglNodes = { ok: false, error: text(e) }; say(false, 'WebGLRenderer + WebGLNodesHandler', out.webglNodes.error); }

  out.ok = !!(out.webgpu?.ok && out.webglNodes?.ok); out.lines = lines; window.__gpuProbe = out; show();
  console.log(`${PREFIX} RESULT ${JSON.stringify(out)}`); return out;
}
