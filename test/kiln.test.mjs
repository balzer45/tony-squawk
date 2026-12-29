// Opening scenes quickly: shaders are kept between scenes and handed over together; roads are the same to the last digit as when they were first published; the NVIDIA window on Linux.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { Kiln, lastOfKind } from '../src/render/kiln.js';
import { trackFromCode } from '../src/track/library.js';
import { Math as Steady } from '../src/core/steady.js';
import { onNvidia } from '../nvidia.mjs';

/** Just enough of a renderer: every material gets a shader by name, and gives it back when it goes. */
function fake() {
  const programs = [], props = new Map(), r = { info: { programs }, done: true, properties: { get: (m) => props.get(m) ?? props.set(m, {}).get(m) } };
  const drop = (p) => { if (--p.usedTimes === 0) { programs.splice(programs.indexOf(p), 1); p.gone = true; } };
  r.use = (m, key) => { let p = programs.find((q) => q.key === key); if (p) p.usedTimes++; else programs.push((p = { key, id: programs.length, usedTimes: 1, isReady: () => r.done })); const q = r.properties.get(m); if (!q.programs) { q.programs = new Map(); m.addEventListener('dispose', () => { for (const x of q.programs.values()) drop(x); props.delete(m); }); } q.programs.set(key, p); return p; };
  r.compile = (s) => s.traverse((o) => { if (o.material) r.use(o.material, 'plain'); }); return r;
}
const mat = () => { const L = []; return { addEventListener: (_, f) => L.push(f), dispose: () => L.forEach((f) => f()) }; };
test('a shader outlives its scene, and the oldest go when there are too many', () => {
  const r = fake(), k = new Kiln(r, 3), a = mat(), p = r.use(a, 'a'); k.gate([{}], () => []); a.dispose(); assert.ok(!p.gone); assert.equal(r.use(mat(), 'a'), p); assert.equal(p.usedTimes, 2);
  const ms = 'bcdef'.split('').map((n) => { const m = mat(), q = r.use(m, n); k.trim(); m.dispose(); return q; }); k.trim(); assert.ok(k.held.size <= 4, `${k.held.size}`); assert.ok(ms[0].gone && ms[1].gone); assert.ok(!ms[4].gone); assert.ok(!p.gone, 'one in use never goes');
});
test('a new scene is drawn once its shaders are there, step by step, and one already seen at once', () => {
  const r = fake(), k = new Kiln(r), s = {}, log = [], steps = () => [() => log.push('sky'), () => log.push('world')]; k.patient = true; r.use(mat(), 'x'); r.done = false; assert.equal(k.gate([s], steps), false); assert.deepEqual(log, ['sky']); assert.ok(k.busy); assert.equal(k.look(), false); assert.equal(k.gate([s], steps), false); r.done = true; assert.ok(k.look()); assert.ok(k.gate([s], steps)); assert.deepEqual(log, ['sky', 'world']); assert.ok(k.gate([s], steps)); assert.equal(log.length, 2);
  const t = {}; r.done = false; assert.equal(k.gate([t], steps), false); k.since -= 30000; assert.ok(k.look(), 'never waits for ever'); const u = {}; assert.equal(k.gate([u], steps), true, 'a driver that says nothing for 20 seconds is not asked again'); 
});
test('whoever cannot wait gets the picture at once', () => { const r = fake(), k = new Kiln(r); r.done = false; r.use(mat(), 'x'); assert.ok(k.gate([{}], () => { throw new Error('not asked'); })); assert.equal(k.held.size, 1); });
test('of hand-written shaders one of a kind stays', () => { const m = (f) => ({ isShaderMaterial: true, vertexShader: 'v', fragmentShader: f }); assert.ok(lastOfKind(m('one'))); assert.ok(!lastOfKind(m('one'))); assert.ok(lastOfKind(m('two'))); assert.ok(!lastOfKind({})); });
test('roads and angles are what they always were', () => {
  const R = (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v), h = createHash('sha256'); for (const c of ['BOARDWALK/MARK-1/60S', 'FIRE/MARK-2/60S', 'WAR/MARK-3/45S', 'MOON/MARK-4/90S']) h.update(JSON.stringify(trackFromCode(c), R)); assert.equal(h.digest('hex').slice(0, 16), '38616645200a767a');
  const a = createHash('sha256'); for (let i = 0; i < 4000; i++) { const x = ((i * 7919) % 2003) - 1001, y = ((i * 104729) % 1999) - 999; a.update(String(Steady.atan2(y / 7, x / 3))); a.update(String(Steady.hypot(x / 9, y / 5))); a.update(String(Steady.hypot(x, y / 5, i, 1.5))); } assert.equal(a.digest('hex').slice(0, 16), '71f47cc232fa888d');
});
test('Linux: a Chrome window of its own on the NVIDIA chip, and the usual browser wherever that cannot be', () => {
  const o = { platform: 'linux', env: { HOME: '/home/bo', PATH: '/bin:/opt/x' }, has: (f) => f === '/usr/bin/google-chrome-stable', there: () => true }, url = 'http://localhost:5178', N = onNvidia(url, o);
  assert.equal(N.cmd, '/usr/bin/google-chrome-stable'); assert.deepEqual(N.args, ['--user-data-dir=/home/bo/.local/share/tony-squawk-chrome', '--no-first-run', '--no-default-browser-check', '--ozone-platform=x11', '--use-gl=angle', '--use-angle=gl', '--class=TonySquawk', '--app=http://localhost:5178']);
  assert.equal(N.env.__NV_PRIME_RENDER_OFFLOAD, '1'); assert.equal(N.env.__GLX_VENDOR_LIBRARY_NAME, 'nvidia'); assert.equal(N.env.__VK_LAYER_NV_optimus, 'NVIDIA_only'); assert.equal(N.env.HOME, '/home/bo'); assert.equal(onNvidia(url, { ...o, env: { ...o.env, XDG_DATA_HOME: '/data' } }).args[0], '--user-data-dir=/data/tony-squawk-chrome'); assert.equal(onNvidia(url, { ...o, has: (f) => f === '/opt/x/google-chrome' }).cmd, '/opt/x/google-chrome');
  for (const x of [{ platform: 'darwin' }, { platform: 'win32' }, { has: () => false }, { there: () => false }, { env: { ...o.env, TONY_BROWSER: 'default' } }]) assert.equal(onNvidia(url, { ...o, ...x }), null);
});

test('a scene whose pipelines the driver refused is not handed over again every frame, so nothing flickers in the background', async () => {
  // A broken shader makes a WebGPU driver refuse that pipeline. compileAsync answers all the same, and the game drew its picture, so the next
  // frame asked for that scene again: the same pipelines were built, refused and thrown away behind the picture, the background flickered and
  // the log filled with the same error. A scene the renderer itself could not finish is remembered and not resubmitted; nothing else is.
  // A compile adds the pipelines of the scene it was given; `broken` says whether the one it adds is refused by the driver.
  const caches = new Map(), r = { info: { programs: [] }, _pipelines: { caches }, calls: 0, broken: true, compileAsync() { this.calls++; caches.set(`p${this.calls}`, { error: this.broken }); return Promise.resolve(); } };
  const k = new Kiln(r), scene = {}, clean = {};
  assert.equal(k.cook(scene), true, 'the first hand-over is made');
  await new Promise((res) => setTimeout(res, 0));
  assert.equal(k.cooking, 0, 'and it is counted as arrived, so nothing waits for it for ever');
  assert.equal(k.cook(scene), false, 'a scene the driver refused is not handed over again');
  assert.equal(r.calls, 1, 'the driver is asked once, not once a frame');
  r.broken = false;
  assert.equal(k.cook(clean), true, 'a scene that is fine is handed over as always');
  await new Promise((res) => setTimeout(res, 0));
  assert.equal(r.calls, 2, 'and its own pipelines were built');
  assert.equal(k.cook(scene), false, 'the refused one stays refused: its shaders have not changed');
  // A compile that threw is not a refused pipeline: the promise settles and the scene may be asked again, as a transient driver fault should be.
  const flaky = { compileAsync() { this.calls++; return Promise.reject(new Error('driver busy')); } }, k2 = new Kiln(flaky);
  await k2.cook({}); await new Promise((res) => setTimeout(res, 0));
  assert.equal(k2.cooking, 0, 'a refused promise is counted as arrived too');
  assert.ok(!k2.refused(), 'and a renderer with no pipeline list never claims a refusal');
});
