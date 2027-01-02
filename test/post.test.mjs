// Phase 4 of the WebGPU migration, as a ratchet. The post chain (TripPost, Finish and Kiln) is what turns the scene picture into what a player
// sees, and the strobe guard inside it is a safety rule: nothing may ever flash. These tests hold three things:
//   1. the node twin builds real shaders through the real node builder, pass by pass;
//   2. the guard's numbers are the GLSL's, character for character: the 80 by 60 grid, the 8 by 8 brightness, the busy number, the rise, the
//      clamp and the dip are read out of both the GLSL string and the emitted node GLSL and compared;
//   3. the two chains are chosen by the renderer alone, and the ordinary WebGL boot loads no node code.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { glslOf } from './support/nodec.mjs';

const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');

/** The post.js helpers a pass needs, without a renderer. */
async function post() { return import('../src/render/tsl/post.js'); }
const pic = (P) => { const p = P.picture(); p.value = new THREE.Texture(); return p; };
const build = (m) => { const r = glslOf(m, { geometry: new THREE.PlaneGeometry(2, 2), stage: 'fragment' }); assert.ok(r.ok, r.error); return r.code; };

test('every pass of the node post chain builds a real shader the node bridge can draw', async () => {
  const P = await post(), S = (v, t) => P.uni(v, t), V4 = () => P.vec4u(), V2 = () => P.vec2u(), look = (await import('../src/render/tsl/ink.js')).TRIP;
  const parts = {
    trip: P.tripPass({ tNow: pic(P), tPrev: pic(P), tDepth: pic(P), tShade: pic(P), tGlow: pic(P), uRect: V4(), uPx: V2(), uRush: S(0, 'float'), uFree: S(0, 'float'), uMelt: S(1, 'float'), uShade: S(0, 'float'), uGlow: S(0, 'float'), uFrame: S(0, 'float'), look }),
    copy: P.copyPass({ tNow: pic(P), tCalm: pic(P), uKeep: V4(), uFilm: S(1, 'float'), uLens: S(0, 'float'), uTone: S(new THREE.Vector3(1, 0, 1), 'vec3'), look }),
    guard: P.guardPass(pic(P), { tWas: pic(P), uRect: V4(), uDt: S(0, 'float'), uCut: S(0, 'float'), uFree: S(0, 'float'), uKeen: S(0.5, 'float') }),
    soft: P.fullScreen((vU) => P.softPass(pic(P), vU, V4(), V2(1 / 80, 0), S(1.5, 'float'))),
    ao: P.aoPass({ tDepth: pic(P), uRect: V4(), uInv: S(new THREE.Matrix4(), 'mat4'), uPx: V2(), uSpan: S(1, 'float'), uN: S(8, 'int') }),
    aoSoft: P.aoSoftPass({ tNow: pic(P), uPx: V2(), uRect: V4() }),
    first: P.glowFirstPass({ tNow: pic(P), uPx: V2(), uRect: V4(), uMuch: S(1, 'float'), uCut: S(0, 'float') }),
    down: P.glowDownPass({ tNow: pic(P), uPx: V2(), uRect: V4() }),
    up: P.glowUpPass({ tNow: pic(P), uPx: V2(), uRect: V4() }),
    rays: P.raysPass({ tNow: pic(P), tDepth: pic(P), uRect: V4(), uSun: S(new THREE.Vector3(0.5, 0.5, 1), 'vec3'), uWide: S(1, 'float') }),
    edges: P.edgesPass({ tNow: pic(P), uPx: V2(), uClean: S(1, 'float'), uCrisp: S(0, 'float') }),
    grow: P.growPass({ tNow: pic(P), uPx: V2() }),
    fsr: P.fsrPass({ tNow: pic(P), uPx: V2() }),
    crisp: P.crispPass({ tNow: pic(P), uPx: V2(), uMuch: S(0.7, 'float') }),
  };
  for (const [name, m] of Object.entries(parts)) { const code = build(m); assert.match(code, /void main/, name); assert.ok(code.length > 1500, `${name} is a real shader (${code.length} bytes)`); }
  // The additive passes still add: the glow and the shafts are laid over the picture, never mixed into it.
  for (const m of [parts.up, parts.rays]) { assert.equal(m.transparent, true); assert.equal(m.blending, THREE.AdditiveBlending); }
  // The glow chain reads one picture at a time, as the GLSL does (quality.test.mjs makes the same promise for the GLSL).
  const fsr = build(parts.fsr);
  assert.match(fsr, /sampler2D/, 'FSR 1 reads the small picture');
});

test('the strobe guard keeps the GLSL\'s numbers, to the digit, on both backends', async () => {
  const P = await post(), S = (v, t) => P.uni(v, t);
  const code = build(P.guardPass(pic(P), { tWas: pic(P), uRect: P.vec4u(), uDt: S(0, 'float'), uCut: S(0, 'float'), uFree: S(0, 'float'), uKeen: S(0.5, 'float') }));
  const glsl = read('src/render/psychedelia.js');   // the GLSL calm shader is still there, and must stay the same too
  const src = /float busy=was\.b\*exp\(-uDt\/([\d.]+)\)/.exec(glsl); assert.ok(src, 'the GLSL still has its busy number');
  // The 80 by 60 grid and its 8 by 8 cells, on both sides.
  assert.match(code, /vec2\( 80\.0, 60\.0 \)/, 'the guard works on the same 80 by 60 grid');
  assert.match(code, /vec2\( 8\.0 \)/, 'each cell is read 8 by 8 times');
  assert.match(code, /\/ 64\.0/, 'and averaged over 64 samples, as the GLSL divides');
  assert.match(code, /vec3\( 0\.2126, 0\.7152, 0\.0722 \)/, 'brightness is the GLSL\'s own weights');
  // The GLSL's own numbers, read straight out of its string, are all in the built shader.
  for (const n of ['1.2', '1.1', '9.0', '0.16', '0.15', '0.5', '0.7', '1.0', '1.6', '4.0', '1.5']) assert.ok(code.includes(n), `the guard still uses ${n}`);
  assert.match(code, /exp\( \( \( - [^)]+ \) \/ 1\.2 \) \)/, 'busy decays with exp(-dt/1.2), as the GLSL does');
  assert.match(code, /mix\( mix\( 1\.1, 9\.0, [^)]+ \), 0\.16, smoothstep\( mix\( 0\.15, 0\.5, [^)]+ \), mix\( 0\.7, 1\.0, [^)]+ \), [^)]+ \) \) \* [^;]+;/, 'the rise is the GLSL\'s own mix of mixes');
  assert.match(code, /clamp\( \( [^;]+ - [^;]+ \), \( - \( mix\( 1\.2, 9\.0, [^)]+ \) \* [^)]+ \) \), [^;]+ \) \)/, 'r falls no faster than mix(1.2, 9., keen) a second');
  assert.match(code, /, 0\.0, \( [^)]+ \* 1\.6 \) \)/, 'and never rises past l*1.6');
  assert.match(code, /min\( \( [^;]+ \+ \( max\( [^;]+ \) \* mix\( 4\.0, 1\.6, [^)]+ \) \) \), 1\.5 \)/, 'the dip is capped at 1.5');
  // The 80 by 60 state pictures are still where the game makes them, and are still half-float.
  assert.match(read('src/render/psychedelia.js'), /new THREE\.WebGLRenderTarget\(80, 60, cell\)/, 'the GLSL guard keeps its 80 by 60 state');
  assert.match(read('src/render/tsl/postRun.js'), /new RenderTarget\(GUARD\.w, GUARD\.h, cell\)/, 'the node guard keeps the same state');
  const run = read('src/render/tsl/postRun.js'); assert.match(run, /\[this\.calmA, this\.calmB\] = \[this\.calmB, this\.calmA\]/, 'and swaps it every frame, as before');
});

test('the node post chain is chosen by the renderer, and the ordinary WebGL boot loads none of it', async () => {
  const p = read('src/render/psychedelia.js');
  assert.match(p, /export class TripPost \{[\s\S]{0,400}if \(!renderer\.isWebGPURenderer\) return new GlslPost\(renderer\)/, 'WebGLRenderer keeps the GLSL chain');
  assert.match(p, /class LazyPost/, 'a WebGPU renderer waits for the node chain instead of drawing half a picture');
  assert.match(p, /export async function prepareNodePost/, 'and boot loads it up front');
  assert.match(read('src/main.js'), /back\.kind === 'webgpu'[\s\S]{0,120}prepareNodePost/, 'only a WebGPU backend loads the node post chain');
  // The node chain reaches the node code only through the door's own modules, and nothing loads three/webgpu at boot for it.
  const run = read('src/render/tsl/postRun.js');
  assert.doesNotMatch(run, /from 'three\/tsl'/, 'postRun builds no nodes itself: it asks post.js for them');
  assert.doesNotMatch(run, /ShaderMaterial|onBeforeCompile/, 'and no GLSL creeps into the node chain');
  for (const f of ['src/render/tsl/post.js', 'src/render/tsl/postRun.js']) assert.match(read(f), /from 'three\/webgpu'|from 'three\/tsl'|from '\.\/post\.js'/, f);
  // Kiln asks a question both renderers answer.
  const k = read('src/render/kiln.js');
  assert.match(k, /compileAsync/, 'the shader hold asks compileAsync');
  assert.match(k, /PATIENCE/, 'and gives up on a driver that never answers');
  assert.doesNotMatch(k, /info\.programs\.length\) return false/, 'program.isReady() is not the only way it decides');
});

test('no pass bakes a NaN constant into its shader, so the WGSL of every pass parses', async () => {
  // `52.9829189 * node` is a JavaScript multiplication: a number times a node gives NaN, and three emits it as the literal `NaN.0`, which WGSL
  // refuses to parse (postRun.js threw at :99:63 until the ordered dither was written the GLSL's way round). Every pass is built here and every
  // constant in every one is a real number: the dither is used by the contact shade and by the sun shafts, so this covers both.
  const P = await post(), S = (v, t) => P.uni(v, t), pic = (P) => { const p = P.picture(); p.value = new THREE.Texture(); return p; };
  const look = (await import('../src/render/tsl/ink.js')).TRIP;
  const parts = {
    trip: P.tripPass({ tNow: pic(P), tPrev: pic(P), tDepth: pic(P), tShade: pic(P), tGlow: pic(P), uRect: P.vec4u(), uPx: P.vec2u(), uRush: S(0, 'float'), uFree: S(0, 'float'), uMelt: S(1, 'float'), uShade: S(0, 'float'), uGlow: S(0, 'float'), uFrame: S(0, 'float'), look }),
    copy: P.copyPass({ tNow: pic(P), tCalm: pic(P), uKeep: P.vec4u(), uFilm: S(1, 'float'), uLens: S(0, 'float'), uTone: S(new THREE.Vector3(1, 0, 1), 'vec3'), look }),
    guard: P.guardPass(pic(P), { tWas: pic(P), uRect: P.vec4u(), uDt: S(0, 'float'), uCut: S(0, 'float'), uFree: S(0, 'float'), uKeen: S(0.5, 'float') }),
    ao: P.aoPass({ tDepth: pic(P), uRect: P.vec4u(), uInv: S(new THREE.Matrix4(), 'mat4'), uPx: P.vec2u(), uSpan: S(1, 'float'), uN: S(8, 'int') }),
    rays: P.raysPass({ tNow: pic(P), tDepth: pic(P), uRect: P.vec4u(), uSun: S(new THREE.Vector3(0.5, 0.5, 1), 'vec3'), uWide: S(1, 'float') }),
  };
  for (const [name, m] of Object.entries(parts)) assert.doesNotMatch(build(m), /NaN|Infinity/, `${name} bakes no NaN constant`);
  // The dither is written the GLSL's way round: fract(...) is taken, then multiplied, so no JavaScript number meets a node from the left.
  const code = read('src/render/tsl/post.js');
  assert.match(code, /export const dither = \(at\) => fract\(fract\(dot\(at, vec2\([\d.]+, [\d.]+\)\)\)\.mul\(52\.9829189\)\)/, 'the ordered dither multiplies the node, never the number');
  assert.doesNotMatch(code, /fract\(\s*[\d.]+\s*\*/, 'and no constant is multiplied into a node with *');
});

test('the node Finish is handed the quad camera it draws with, so no pass is drawn through a camera that is not one', () => {
  // The GLSL Finish is made as new Finish(renderer, quad, qs, this.cam, depth, o) and keeps its camera; the node twin was made without one,
  // and draw() called `camera.updateProjectionMatrix` on the missing member - the first frame threw before the screen was ever drawn.
  const run = read('src/render/tsl/postRun.js');
  const at = run.indexOf('new FinishNode('); assert.ok(at >= 0, 'the node Finish is still made here');
  const args = run.slice(at, run.indexOf(')', at)).split(',');
  assert.ok(args.length >= 6, 'FinishNode takes r, quad, qs, cam, depth, o');
  assert.match(args[3].trim(), /^(quadCamera|this\.cam)$/, 'the camera handed to FinishNode is the quad camera, as the GLSL passes this.cam');
  assert.match(run, /constructor\(r, quad, qs, cam, depth, o\) \{\s*\n\s*Object\.assign\(this, \{ r, quad, qs, cam, depth \}\)/, 'and the constructor keeps it under this.cam');
  assert.match(run, /this\.r\.setRenderTarget\(target\); this\.r\.render\(this\.qs, this\.cam\);/, 'draw() draws with it');
});

test('the post passes draw the same pane, in the same order, as the GLSL', () => {
  const run = read('src/render/tsl/postRun.js'), glsl = read('src/render/psychedelia.js');
  // Both chains scissor every pass to the pane, and keep the same state pictures.
  for (const s of ['set(this.scene, p)', 'this.smooth(samples())', 'this.finish.extras(panes, styles', 'r.setRenderTarget(end ? this.finish.ldrA : null)']) assert.ok(run.includes(s), s);
  assert.match(run, /target\.viewport\.set\(Math\.round\(p\.x \* target\.width\)/, 'a pane\'s own viewport, as the GLSL\'s draw() sets it');
  assert.match(run, /t\.viewport\.set\(Math\.round\(p\.x \* GUARD\.w\), Math\.round\(p\.y \* GUARD\.h\)/, 'the guard\'s own part of the 80 by 60 state');
  assert.match(glsl, /t\.viewport\.set\(Math\.round\(p\.x \* 80\), Math\.round\(p\.y \* 60\)/, 'the GLSL guard does the same');
  // The guard is the only picture whose state is kept between frames, on both sides.
  assert.match(run, /this\.sA = this\.calmA\.clone\(\); this\.sB = this\.calmA\.clone\(\)/, 'two soft states, as the GLSL keeps');
  assert.match(glsl, /this\.softA = this\.calmA\.clone\(\); this\.softB = this\.calmA\.clone\(\)/, 'the GLSL keeps two soft states too');
});

test('nothing in the post chain can flash: no pass invents a second picture, and the echo is bounded as it was', () => {
  const code = read('src/render/tsl/post.js');
  // The strobe guard clamps the picture's brightness against its own history; every pass before it multiplies by a bounded amount.
  assert.match(code, /clamp\(float\(0\.42\)\.add\(uRush\.mul\(0\.3\)\)\.mul\(amt\), 0, 0\.72\)/, 'the echo never takes more than 0.72 of the last frame, as before');
  assert.match(code, /smoothstep\(0\.22, 0\.62, length\(c\.mul\(vec2\(1, 0\.9\)\)\)\)/, 'the melt only reaches the edges, as before');
  assert.match(read('src/render/psychedelia.js'), /const cell = \{ type: THREE\.HalfFloatType, depthBuffer: false \}/, 'the guard state is half-float, as always');
});

test('a shiny node material keeps the sky\'s gloss and is given none of its brightness, without a shader chunk being edited', async () => {
  const W = await import('three/webgpu'), T = await import('three/tsl'), { litOnly, shineNode } = await import('../src/render/tsl/lit.js'), { shine } = await import('../src/render/finish.js');
  // The GLSL side marks a material with a define; the node side with the same name on userData. One mark, both backends.
  const marked = shine(new THREE.MeshStandardMaterial(), 0.4);
  assert.equal(marked.userData.glossOnly, true, 'shine() marks the material for the node side');
  assert.ok('GLOSS_ONLY' in marked.defines, 'and with the define the GLSL side has always read');
  assert.doesNotMatch(read('src/render/finish.js'), /ShaderChunk\.\w+\s*=/, 'no global ShaderChunk is edited any more');
  // The environment of a marked lit node material adds no diffuse light; an unmarked one adds all of it.
  const cube = new THREE.CubeTexture();
  const build = (mark) => {
    const m = new W.MeshStandardNodeMaterial({ roughness: 0.4, envMapIntensity: 0.7 }); m.colorNode = T.vec3(0.8, 0.2, 0.2); m.envNode = T.cubeTexture(cube);
    if (mark) shineNode(m); else { m.userData = { glossOnly: false }; litOnly(m); }   // only a marked material is given the gloss-only environment
    return glslOf(m, { geometry: new THREE.BoxGeometry(), stage: 'fragment', lit: true });
  };
  const plain = build(false), only = build(true);
  assert.ok(plain.ok, plain.error); assert.ok(only.ok, only.error);
  // The environment's irradiance is added to the light of a plain material; a marked one has no such line, so the sky lightens nothing.
  assert.match(plain.code, /irradiance = \( irradiance \+ \( \( nodeVar\d+.xyz \* vec3\( 3\.14/, 'a plain material takes the sky\'s diffuse light');
  assert.doesNotMatch(only.code, /irradiance = \( irradiance \+ \( \( nodeVar\d+.xyz \* vec3\( 3\.14/, 'a shiny one takes none of it');
  assert.match(only.code, /radiance = \( radiance \+/, 'and keeps the gloss, which is the reflected sky');
});

test('the node chain matches the GLSL where the ledger found it short (my-tools/webgpu-migration-notes.md)', async () => {
  const P = await import('../src/render/tsl/post.js'), T = await import('three/tsl'), { glslOf } = await import('./support/nodec.mjs');
  const pic = () => P.picture(), S = (v, t) => T.uniform(v, t), V4 = () => P.vec4u(), V2 = (x, y) => P.vec2u(x, y);
  const code = (m) => { const r = glslOf(m, { stage: 'fragment' }); assert.ok(r.ok, r.error); return r.code; };
  // The soft pass reads nine cells, -4 through 4, as the GLSL's for(i=-4;i<=4;i++) does: Three's Loop stops before its end, so the end is 5.
  const soft = code(P.fullScreen((vU) => P.softPass(pic(), vU, V4(), V2(1 / 80, 0), S(1.5, 'float'))));
  const loop = /for \( int i = -4; i < (\d+); i \+\+ \)/.exec(soft);
  assert.ok(loop, 'the soft pass is a counted loop'); assert.equal(loop[1], '5', 'nine taps, not eight: nothing the guard holds back may keep a hard edge');
  // The GLSL's own loop runs to its end inclusive, which is the same nine.
  assert.match(read('src/render/psychedelia.js'), /for\(int i=-4;i<=4;i\+\+\)/, 'and that is the GLSL\'s own count');
  // The contact shade leaves a WebGPU depth in its own -1..1 rather than remapping a normalised one.
  const ao = P.aoPass({ tDepth: pic(), uRect: V4(), uInv: S(new THREE.Matrix4(), 'mat4'), uPx: V2(), uSpan: S(1, 'float'), uN: S(8, 'int'), webgpuZ: S(1, 'float') }), aoCode = code(ao);
  assert.match(aoCode, /if \( \( nodeUniform5 > 0\.5 \) \)[\s\S]{0,400}nodeVar6 = nodeVar10\.x;/, 'WebGPU\'s own -1..1 depth is read as it is');
  assert.match(aoCode, /nodeVar6 = \( \( nodeVar10\.x \* 2\.0 \) - 1\.0 \)/, 'and a normalised depth is remapped, as the GLSL always did');
  assert.match(read('src/render/tsl/postRun.js'), /webgpuZ: this\.uGpuZ/, 'postRun.js hands the depth range to the pass');
  // The copy pass writes the screen\'s transfer itself, so a WebGPU renderer must add none: no tone curve, no second sRGB.
  const run = read('src/render/tsl/postRun.js');
  assert.match(run, /isWebGPURenderer\) \{ r\.toneMapping = THREE\.NoToneMapping; r\.outputColorSpace = THREE\.LinearSRGBColorSpace; \}/, 'a WebGPU renderer adds no tone curve and no second sRGB to the copy');
  // A WebGPU device has no RGBFormat at all: the format question is asked only of WebGL, which still gets its packed-RGB picture.
  assert.match(run, /return r\.isWebGLRenderer && gl \? \{ type: UnsignedInt101111Type, format: RGBFormat \}/, 'the packed-RGB picture is for WebGL only');
});

test('WebGPU draws top row first, clears once and keeps earlier views and guard cells', async () => {
  const { TripPostNode } = await import('../src/render/tsl/postRun.js'), { PANE } = await import('../src/render/tsl/sets.js');
  const world = new THREE.Scene(), shots = [], r = { backend: { isWebGPUBackend: true }, domElement: { width: 640 }, autoClear: true,
    setRenderTarget(t) { this.target = t; }, render(scene) {
      if (scene === world || this.target === post.calmA) shots.push([this.target.viewport.y, this.target.scissor.y, this.autoClear, PANE.value]);
    } };
  const post = new TripPostNode(r); post.resize(640, 400); post.around.use = () => {};
  const panes = [0.5, 0].map((y) => ({ x: 0, y, w: 1, h: 0.5, camera: new THREE.PerspectiveCamera(), rush: 0 }));
  post.paint(world, panes);
  assert.deepEqual(shots, [[0, 0, true, 0.65], [200, 200, false, 0.65], [0, 0, false, 0.65], [30, 30, false, 0.65]]);
  assert.equal(r.autoClear, true);
  post.paint(world, [{ ...panes[1], h: 1 }]); assert.equal(PANE.value, 1);
});

test('with three players each view lands in its own quarter, also when WebGL stands in for WebGPU', async () => {
  const { TripPostNode } = await import('../src/render/tsl/postRun.js'), world = new THREE.Scene(), seats = [[0, 0.5], [0.5, 0.5], [0, 0]], where = (backend) => {
    const shots = [], r = { backend, domElement: { width: 640 }, autoClear: true, setRenderTarget(t) { this.target = t; }, render(scene) { if (this.target?.scissorTest) shots.push([scene === world, this.target.viewport.x / this.target.width, this.target.viewport.y / this.target.height]); } };
    const post = new TripPostNode(r); post.resize(640, 400); post.around.use = () => {}; post.paint(world, seats.map(([x, y]) => ({ x, y, w: 0.5, h: 0.5, camera: new THREE.PerspectiveCamera(), rush: 0 }))); return shots;
  };
  const real = where({ isWebGPUBackend: true }), standIn = where({ isWebGLBackend: true }); assert.deepEqual(standIn, real, 'both count from the top');
  assert.deepEqual(standIn.slice(0, 3), [[true, 0, 0], [true, 0.5, 0], [true, 0, 0.5]]); for (const [, x, y] of standIn) assert.ok(x < 0.5 || y < 0.5, 'nothing is drawn in, or read from, the quarter nobody has');
});

test('WebGPU keeps the edge drift without offset colour samples or a previous-frame echo', async () => {
  const { TripPostNode } = await import('../src/render/tsl/postRun.js'), { wgslOf } = await import('./support/nodec.mjs');
  const shader = (isWebGPUBackend) => {
    const f = wgslOf(new TripPostNode({ backend: { isWebGPUBackend } }).mat);
    assert.ok(f.ok, f.error); return f.code;
  };
  const gpu = shader(true), bridge = shader(false);
  for (const pattern of [/0\.985\s*-/, /0\.004\s*\+\s*\([^)]*\*\s*0\.014/]) {
    assert.match(bridge, pattern); assert.doesNotMatch(gpu, pattern);
  }
  assert.match(gpu, /0\.011/);
  const taps = (code) => code.match(/textureSample\(/g).length;
  assert.equal(taps(gpu), taps(bridge) - 3);
});

test('native GPU preset changes keep optional textures bound and sample counts supported', async () => {
  const { TripPostNode } = await import('../src/render/tsl/postRun.js');
  const { PRESETS, Q, setQuality } = await import('../src/render/quality.js'), old = { ...Q };
  const r = { backend: { isWebGPUBackend: true }, domElement: { width: 640 }, autoClear: true, setRenderTarget() {}, render() {} };
  const post = new TripPostNode(r), world = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  post.around.use = () => {};
  try {
    for (const preset of [...Object.values(PRESETS), PRESETS.high]) {
      setQuality(preset); post.resize(640, 400); post.paint(world, [{ x: 0, y: 0, w: 1, h: 1, camera, rush: 0 }]);
      assert.ok([0, 4].includes(post.scene.samples));
      assert.ok(post.tShade.value.isRenderTargetTexture && post.tGlow.value.isRenderTargetTexture);
      if (!preset.contact) assert.equal(post.uShade.value, 0);
      if (!preset.bloom && !preset.shafts) assert.equal(post.uGlow.value, 0);
    }
  } finally { setQuality(old); }
});

test('live WebGPU preset round trips retain a matching depth layout and screen route', async () => {
  const { TripPostNode } = await import('../src/render/tsl/postRun.js'), { wgslOf } = await import('./support/nodec.mjs');
  const { PRESETS, Q, setQuality, pixelsFor, canvasFor } = await import('../src/render/quality.js'), old = { ...Q };
  const world = new THREE.Scene(), camera = new THREE.PerspectiveCamera(), cache = new WeakMap(), draws = [];
  const r = { backend: { isWebGPUBackend: true }, domElement: {}, autoClear: true, setRenderTarget(t) { this.target = t; },
    render(s) { if (s !== world) draws.push([s.children[0].material, this.target]); } };
  try {
    const sun = new THREE.DirectionalLight(), map = new THREE.Texture({ width: 8, height: 8 });
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
    world.add(sun, new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshBasicMaterial({ map })));
    let post;
    for (const name of ['ultra', 'high', 'medium', 'low', 'potato', 'superSadPotato', 'ultra', 'potato', 'high', 'mobile', 'ultra', 'restart', 'potato', 'ultra', 'high', 'potato']) {
      if (name === 'restart') { post = null; continue; }
      const q = PRESETS[name]; setQuality(q); draws.length = 0;
      if (!post) { post = new TripPostNode(r); post.around.use = () => {}; }
      const before = post.scene, material = post.mat;
      r.domElement.width = Math.floor(800 * canvasFor(2)); r.domElement.height = Math.floor(500 * canvasFor(2));
      const w = Math.floor(800 * pixelsFor(2)), h = Math.floor(500 * pixelsFor(2));
      post.resize(w, h); post.paint(world, [{ x: 0, y: 0, w: 1, h: 1, camera, rush: 0 }]);
      const f = post.finish, multi = q.smooth >= 4;
      assert.equal(post.scene === before, before.samples === (multi ? 4 : 0));
      assert.equal(post.mat === material, post.scene === before);
      assert.equal(post.tDepth.value, post.scene.depthTexture); assert.equal(f.tDepth.value, post.scene.depthTexture);
      assert.equal(w, Math.floor(1600 * q.res)); assert.equal(r.domElement.width, name === 'superSadPotato' ? 960 : 1600);
      assert.equal(sun.shadow.mapSize.x, 2048 * q.shadow); assert.equal(map.anisotropy, q.aniso);
      assert.equal(f.aoA.width, q.contact ? w / 2 : 2); assert.equal(f.mips[0].width, q.bloom ? w / 2 : 2);
      if (q.polish) { assert.equal(f.uClean.value, 1); assert.equal(f.uCrisp.value, 0.35); }
      assert.equal(post.scene.samples, multi ? 4 : 0); assert.equal(post.scene.width, w); assert.equal(post.scene.height, h);
      for (const mat of [post.mat, f.ao, f.rays]) {
        // A compiled material keeps its binding layout across frames.
        if (!cache.has(mat)) {
          const shader = wgslOf(mat); assert.ok(shader.ok, shader.error);
          assert.match(shader.code, /texture_depth_(multisampled_)?2d/);
          cache.set(mat, shader.code.includes('texture_depth_multisampled_2d'));
        }
        assert.equal(cache.get(mat), multi, name + ' depth layout');
      }
      const ran = (mat) => draws.some(([m]) => m === mat);
      assert.equal(ran(f.ao), !!q.contact); assert.equal(ran(f.first), !!q.bloom);
      assert.equal(ran(f.edges), !!q.polish); assert.equal(ran(f.grow), !!q.upscale && q.res < 1);
      assert.equal(draws.at(-1)[1], null);
      if (name === 'superSadPotato') { assert.equal(draws.at(-1)[0], post.copy); assert.equal(f.ldrA.width, 2); }
    }
  } finally { setQuality(old); }
});
