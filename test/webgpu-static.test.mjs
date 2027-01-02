// Phase 1 of the WebGPU migration, as a ratchet. The game must draw through one factory, and no GLSL may be counted as migrated until it is.
// Each phase deletes the files it finished from GLSL, so the list can only get shorter; adding a new ShaderMaterial site fails here first.
// Phase 2 adds the node side: src/render/tsl/ holds the TSL twins of the sky, the land and the lit-material patch, and the rule that the
// node path is only ever taken when the node bridge is in place and never loaded by the ordinary boot.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { decideGPU, gpuChoice, MODES } from '../src/render/backend.js';

const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
const srcFiles = readdirSync(new URL('src/', root), { recursive: true }).map(String).filter((f) => f.endsWith('.js')).map((f) => f.replace(/\\/g, '/'));
const srcText = (f) => read(`src/${f}`);

/** Every file that still contains GLSL of its own. Phases 2-5 shrink this; nothing may ever grow it. A file that gains a TSL twin is
 *  listed in TSL below at the same time, so the count of ported material sites only goes up as the GLSL list goes down. */
const GLSL = new Set([
  'hangout/citySet.js', 'hangout/crowdSet.js', 'hangout/kit.js', 'motor/carModel.js', 'motor/land.js', 'motor/motorSet.js', 'motor/photo.js',
  'party/arenaSet.js', 'party/isleSet.js', 'party/longshotSet.js', 'render/World.js', 'render/finish.js', 'render/flurry.js', 'render/gear.js',
  'render/kiln.js', 'render/lively.js', 'render/portal.js', 'render/psychedelia.js', 'render/war.js', 'render/warp.js', 'render/wonders/kit.js',
  'render/yeti.js', 'resort/figures.js', 'resort/foliage.js', 'resort/real.js', 'resort/showSet.js', 'vendor/three/tsl/WebGLNodesHandler.js',
]);
/** The node side of the migration, one file per thing ported. Nothing here may contain a ShaderMaterial or onBeforeCompile of its own. */
const TSL = [
  'render/tsl/index.js',   // the one door: the switch, and the lazy loading that keeps three/webgpu out of the ordinary boot
  'render/tsl/ink.js',     // the shared library: ink wheel, noise, grain, and the road and land patterns of the core styles
  'render/tsl/sky.js',     // makeSky
  'render/tsl/materials.js', 'render/tsl/islands.js',   // trackMaterial, groundMaterial, propMaterial
  'render/tsl/patch.js',   // the lit-material patch
  'render/tsl/post.js',    // every pass of TripPost and Finish, with the strobe guard
  'render/tsl/postRun.js', // the node twin of TripPost and Finish: same targets, order and pane scissor
  'render/tsl/lit.js',     // the gloss-only environment of a shiny material, without editing a shader chunk
  'render/tsl/bits.js',    // the small parts every ported material needs: the haze, the thinning, the placed copy, the depth material
  'render/tsl/city.js', 'render/tsl/crowd.js', 'render/tsl/glow.js', 'render/tsl/wonder.js', 'render/tsl/real.js', 'render/tsl/sets.js',
  'render/tsl/fx.js',      // the smoke, rain, rubber, warm air, the weather wall and the powder of Phase 5
  'render/tsl/show.js',    // the resort's fireworks, fountains, bulbs, mist and beams
  'render/tsl/warp.js',    // the tunnel and the hole-fill overlay that writes its own depth
  'render/tsl/photo.js',   // the photographic surfaces of the venue, and the shade under a car
  'render/tsl/car.js',     // the cars: paint, carbon, glass, the boards, the wheels and the bend
  'render/tsl/trail.js',   // the ribbon trails
  'render/tsl/plumage.js', // flamingo feathers, finishes and decals
];
const usesGLSL = (f) => /ShaderMaterial|onBeforeCompile/.test(srcText(f));
/** Phase 3, part one: the files whose material a node twin now draws, and how the ported thing is declared in each. The GLSL below each
 *  question stays, so the default WebGL picture is unchanged, but the node path must keep being reachable from it. The rest of Phase 3
 *  (portal, war, warp, yeti, the resort's shows and the car models) is still GLSL and is named in the handback. */
const PORTED = [
  ['hangout/citySet.js', 'function groundPaint'], ['hangout/citySet.js', 'function wallPaint'], ['hangout/citySet.js', 'function mountain'],
  ['hangout/crowdSet.js', 'function plumage'], ['hangout/kit.js', 'export function stuff'], ['render/gear.js', 'export const gearMaterial'], ['render/gear.js', 'export function seeThrough'],
  ['render/lively.js', 'export function livelyMaterial'], ['render/wonders/kit.js', 'export function wonderMaterial'], ['render/wonders/kit.js', 'export function veil'],
  ['motor/carModel.js', 'const shadeMat'], ['render/portal.js', 'const glow = '], ['render/war.js', 'const smoke = '], ['render/war.js', 'const starMaterial = '], ['render/war.js', 'class Mark'], ['render/World.js', 'function roundPoints'], ['motor/land.js', 'export function ground'], ['motor/motorSet.js', 'class Smoke'], ['motor/photo.js', 'function skyMesh'],
  ['render/flurry.js', 'function layer'], ['resort/figures.js', 'export const figurePaint'], ['resort/real.js', 'export function real('],
  // Phase 5: the party sets, the resort's shows, the tunnel, the cars, the photographic venue and the trails.
  ['party/arenaSet.js', 'function house'], ['party/isleSet.js', 'function weather'], ['party/longshotSet.js', 'const warm'], ['render/yeti.js', 'function powder'],
  ['motor/motorSet.js', 'function skyDome'], ['motor/motorSet.js', 'class Rubber'], ['motor/motorSet.js', 'function rainfall'], ['motor/photo.js', 'function dress'], ['motor/photo.js', 'const soft '], ['motor/photo.js', 'const underCar '],
  ['motor/carModel.js', 'const paintMat'], ['motor/carModel.js', 'const carbonMat'], ['motor/carModel.js', 'const glassMat'], ['motor/carModel.js', 'const marksMat'], ['motor/carModel.js', 'const rubberMat'], ['motor/carModel.js', 'const rimMat'],
  ['render/warp.js', 'const N = TSL.usable()'], ['render/psychedelia.js', 'class RainbowTrail'], ['render/psychedelia.js', 'class Weather'], ['render/psychedelia.js', 'export function plumage'],
];

test('one factory makes the renderer, and nobody else constructs one', () => {
  const makers = srcFiles.filter((f) => /new (THREE\.)?WebGLRenderer\b/.test(srcText(f)));
  assert.deepEqual(makers, ['render/backend.js', 'render/gpuProbe.js'], 'backend.js makes the game\'s renderer; gpuProbe.js keeps its hidden one for the isolated bridge check');
  assert.match(read('src/render/backend.js'), /new THREE\.WebGLRenderer\(/, 'the factory itself may still make one until Phase 6');
  assert.match(read('src/main.js'), /createBackend\(/, 'the game boots through the factory');
  assert.doesNotMatch(read('src/main.js'), /new THREE\.WebGLRenderer/, 'main.js must not make its own');
});

test('backend.js offers exactly the four modes and one hidden probe, and defaults to auto (WebGPU)', () => {
  assert.deepEqual(MODES, ['auto', 'webgl', 'webgpu', 'nodes', 'probe']);
  for (const m of MODES) assert.equal(gpuChoice(`?gpu=${m}`), m); assert.equal(gpuChoice(''), 'auto'); assert.equal(gpuChoice('?gpu=nonsense'), 'auto');
  assert.equal(decideGPU('webgl').kind, 'webgl'); assert.equal(decideGPU('nodes').kind, 'webgl');
  assert.equal(decideGPU('auto').kind, 'webgpu', 'auto prefers WebGPU - every material and the post chain are nodes');
  assert.equal(decideGPU('auto', { ready: true }).kind, 'webgpu', 'and becomes WebGPU when it does');
  const early = decideGPU('webgpu', { ready: false }); assert.equal(early.kind, 'webgl'); assert.match(early.why, /GLSL/);
  assert.equal(decideGPU('webgpu', { ready: true }).kind, 'webgpu');
});

test('the node bridge comes from the vendored addon and is not loaded at boot', () => {
  const b = read('src/render/backend.js');
  assert.match(b, /import\('three\/addons\/tsl\/WebGLNodesHandler\.js'\)/, 'the official bridge, dynamically imported from src/vendor through the import map');
  assert.match(b, /setNodesHandler\(/, 'installed on the renderer it was proved against');
  assert.doesNotMatch(b, /^import .*WebGLNodesHandler/m, 'loaded only when TSL first needs it, never with the boot');
  assert.doesNotMatch(read('src/main.js'), /WebGLNodesHandler/, 'the 2.5 MB bridge is not in the ordinary boot path');
  assert.match(read('test/gpu-probe.test.mjs'), /installNodes/, 'the probe still proves it draws');
});

test('the game still loads one three and one WebGPU/TSL pair, and Phase 1 did not flip the single-copy map early', () => {
  const map = /<script type="importmap">(.*?)<\/script>/.exec(read('index.html'))[1], json = JSON.parse(map).imports;
  assert.equal(json['three'], '/node_modules/three/build/three.module.js', 'Phase 1 keeps the WebGL build: 31 GLSL ShaderMaterials and ShaderChunk do not exist in three.webgpu.js');
  assert.equal(json['three/webgpu'], '/node_modules/three/build/three.webgpu.js');
  assert.equal(json['three/tsl'], '/node_modules/three/build/three.tsl.js');
  assert.equal(json['three/addons/'], '/src/vendor/three/');
  const W = readFileSync(new URL('node_modules/three/build/three.webgpu.js', root), 'utf8'), C = read('node_modules/three/build/three.module.js');
  assert.match(W, /^export \{ .*WebGPURenderer/m, 'the WebGPU build exports the renderer');
  assert.ok(!/^export \{[^}]*\bWebGLRenderer\b/m.test(W), 'and has no WebGLRenderer: the single-copy map cannot carry the game yet');
  assert.match(C, /^export \{ .*ShaderChunk\b/m, 'the core build is where ShaderChunk lives');
});

test('no addon post-processing composer creeped in: the post chain stays hand-written and hand-ported', () => {
  const vendored = srcFiles.filter((f) => /^vendor\//.test(f));
  assert.deepEqual(vendored.sort(), ['vendor/three/tsl/WebGLNodesHandler.js', 'vendor/three/utils/BufferGeometryUtils.js'], 'only the two proved addons are vendored');
  const composers = srcFiles.filter((f) => /EffectComposer|UnrealBloomPass|ShaderPass|new RenderPass/.test(srcText(f)));
  assert.deepEqual(composers, [], 'the post chain is TripPost and Finish, not a composer');
  assert.ok(srcFiles.includes('render/psychedelia.js') && srcFiles.includes('render/finish.js'));
});

test('Phase 3: a file whose GLSL is ported asks the node door first, so no ported material is a GLSL one again', () => {
  // Each ported file keeps its GLSL below the question, never beside it: if the door says no (the ordinary ?gpu=webgl boot), the GLSL is
  // what draws; if it says yes, the node twin is taken instead. A file that loses this question has quietly stopped being ported.
  for (const [f, decl] of PORTED) {
    const t = srcText(f), at = t.indexOf(decl);
    assert.ok(at >= 0, `${f} still declares "${decl}"`);
    assert.match(t.slice(at, at + (decl.startsWith('class ') || decl.includes('class ') ? 2600 : 1200)), /TSL\.usable\(\)|usable\(\)/, `${f}'s "${decl}" asks the door before it builds the GLSL`);
  }
  // The portrait is read back without standing still for it, and its callers wait for it.
  const p = srcText('render/portrait.js');
  assert.match(p, /readRenderTargetPixelsAsync/, 'the wardrobe picture is read back asynchronously');
  assert.match(read('src/main.js'), /portrait: async \(look, slot\)/, 'the game hands the caller a promise');
  assert.match(read('src/party/menu.js'), /await ctx\.portrait/, 'and the wardrobe waits for the picture before it is sent');
  // The texture array of the resort is read as a stack, not as a plain sampler: the port never lost the layer.
  assert.match(srcText('render/tsl/real.js'), /texture\(TILES\.array, u\)\.depth\(k\)/, 'a tile is read from the stack by its kind');
  // The crowd's shadow is built from the same bend as the bird, so a bent bird's shadow is its own shape.
  assert.match(srcText('render/tsl/crowd.js'), /shadeOf\(\(\) => bend\(\)\)/, 'the shadow is the bend, and nothing else');
});

test('Phase 5: every effect, show, tunnel, car, photographic surface and trail has its node twin, and each asks the door', () => {
  // The twin modules are one per kind of thing ported in Phase 5, and each must be built from nodes with no GLSL of its own.
  for (const f of ['render/tsl/fx.js', 'render/tsl/show.js', 'render/tsl/warp.js', 'render/tsl/photo.js', 'render/tsl/car.js', 'render/tsl/trail.js']) {
    assert.ok(existsSync(new URL(`src/${f}`, root)), `${f} is missing`);
    assert.doesNotMatch(srcText(f), /new THREE\.(Raw)?ShaderMaterial|onBeforeCompile/, `${f} is the node side: no GLSL may creep back in`);
  }
  // The overlay that fills the world outside the tunnel's hole writes its own depth through three's own depth stage, not a GLSL gl_FragDepth.
  assert.match(srcText('render/tsl/warp.js'), /setupDepth[\s\S]{0,80}depth\.assign\(float\(1\)\)/, 'the blank writes a far depth, as gl_FragDepth=1 did');
  assert.match(srcText('render/tsl/warp.js'), /blankMaterial/, 'the hole-fill overlay is ported');
  // The depth material a bent car casts its shadow with is the car's own bend, as the crowd's is the bird's.
  assert.match(srcText('render/tsl/car.js'), /carShadeOf/, 'the car shadow is the car bend');
  // Every effect the race and the shows draw reaches the node side through the door.
  for (const [f, name] of [['render/tsl/fx.js', 'smokeMaterial'], ['render/tsl/fx.js', 'crowdBounce'], ['render/tsl/show.js', 'shellDots'], ['render/tsl/photo.js', 'photoSurface'], ['render/tsl/car.js', 'paintMaterial'], ['render/tsl/trail.js', 'ribbon']]) assert.match(srcText(f), new RegExp(`export (function|const) ${name}\\b`), `${f} exports ${name}`);
  // The trail is all forty-odd patterns, so a look's own trail draws on either backend.
  assert.match(srcText('render/tsl/trail.js'), /case 46:/, 'the last trail pattern is ported');
});

test('the GLSL surface only shrinks: a file leaves the list when it is ported, and a new ShaderMaterial site fails', () => {
  const actual = new Set(srcFiles.filter(usesGLSL));
  for (const f of actual) assert.ok(GLSL.has(f), `${f} now has ShaderMaterial or onBeforeCompile: add it to GLSL, and to the phase that will port it`);
  for (const f of GLSL) assert.ok(actual.has(f), `${f} no longer needs GLSL: delete it from the GLSL list so the ratchet closes`);
  assert.ok(srcFiles.filter((f) => /^vendor\//.test(f)).every((f) => f === 'vendor/three/tsl/WebGLNodesHandler.js' || f === 'vendor/three/utils/BufferGeometryUtils.js'));
});

test('the node side of Phase 2 exists, is TSL only, and is never in the ordinary boot', () => {
  for (const f of TSL) assert.ok(existsSync(new URL(`src/${f}`, root)), `${f} is missing`);
  for (const f of TSL) {
    const t = srcText(f);
    assert.doesNotMatch(t, /ShaderMaterial|onBeforeCompile/, `${f} is the node side: no GLSL patch may creep back in`);
    // index.js is the door and imports nothing of its own until asked; the others are the node code itself.
    if (f !== 'render/tsl/index.js') assert.match(t, /from 'three\/(tsl|webgpu)'/, `${f} is built from nodes`);
  }
  // Three TSL node materials, not the GLSL ones, for what Phase 2 ported.
  for (const [f, names] of [['render/tsl/materials.js', ['trackMaterialNode', 'groundMaterialNode', 'propMaterialNode']], ['render/tsl/sky.js', ['makeSkyNode', 'skyColor']], ['render/tsl/patch.js', ['patchNode']]]) for (const n of names) assert.match(srcText(f), new RegExp(`export (function|const) ${n}\\b`), `${f} exports ${n}`);
  // The 2.5 MB of three.webgpu and three.tsl must not be in the boot path. psychedelia.js may speak to the door, which is a few hundred
  // bytes and imports nothing; no ordinary file may speak to the node code itself, nor to three/tsl or three/webgpu.
  const door = /^import [^;]*from '[^']*tsl\/index\.js'/m;
  const eager = srcFiles.filter((f) => !f.startsWith('render/tsl/') && /from '[^']*tsl\/(?!index\.js)[a-z]+\.js'/.test(srcText(f)));
  assert.deepEqual(eager, [], 'the node code is reached only through the door, which loads it on demand');
  assert.deepEqual(srcFiles.filter((f) => !f.startsWith('render/tsl/') && door.test(srcText(f))).sort(), ['board/BoardSession.js', 'board/boardSet.js', 'hangout/citySet.js', 'hangout/crowdSet.js', 'hangout/kit.js', 'motor/carModel.js', 'motor/land.js', 'motor/motorSet.js', 'motor/photo.js', 'party/PartySession.js', 'party/arenaSet.js', 'party/golfSet.js', 'party/isleSet.js', 'party/longshotSet.js', 'render/Stage.js', 'render/World.js', 'render/flurry.js', 'render/gear.js', 'render/lively.js', 'render/portal.js', 'render/psychedelia.js', 'render/war.js', 'render/warp.js', 'render/wonders/kit.js', 'render/yeti.js', 'resort/figures.js', 'resort/foliage.js', 'resort/icons.js', 'resort/real.js', 'resort/showSet.js'], 'only the files that build a world or a set, and so need the node twin of a material, talk to the door; each does so with a static import of a few hundred bytes');
  for (const f of srcFiles.filter((f) => f.endsWith('.js') && !f.startsWith('render/tsl/') && !f.startsWith('vendor/'))) assert.doesNotMatch(srcText(f), /from 'three\/(webgpu|tsl)(\.js)?'/, `${f} must not pull the WebGPU build into the ordinary page`);
  assert.match(read('src/main.js'), /back\.kind === 'webgpu' \|\| back\.requested === 'nodes'[\s\S]{0,160}prepareTSL/, 'a WebGPU backend, and ?gpu=nodes, load the node materials before the first scene');
});

test('a WebGPU renderer has the node materials loaded before any scene is built, so it is never handed a GLSL material', () => {
  // usable() false means every scene builder builds its GLSL twin - and a WebGPURenderer cannot draw one: the sky of the first scene was made by
  // the GLSL makeSky(), and Surroundings.use() handed that material to the WebGPU PMREM generator (finish.js:152), which answered
  // "Material ShaderMaterial is not compatible" through kiln.js's compileAsync every frame. The node materials are loaded first, and before
  // the game's own post chain is made.
  const m = read('src/main.js'), load = m.indexOf(".then((m) => m.prepareTSL())"), post = m.indexOf('const post = new TripPost(');
  assert.ok(load >= 0 && post >= 0, 'main.js loads the node materials and makes the post chain');
  assert.match(m.slice(m.lastIndexOf('\n', load), load), /back\.kind === 'webgpu' \|\| back\.requested === 'nodes'/, 'a WebGPU backend loads them too, not only ?gpu=nodes');
  assert.ok(load < post, 'the node materials are loaded before the post chain, and so before the first scene');
  assert.match(read('src/render/tsl/index.js'), /Called at boot for a WebGPU renderer and for \?gpu=nodes, before the first scene is built/, 'the door says what it promises');
});

test('the game asks before it takes the node path, so it can never hand a node material to a renderer without the bridge', () => {
  const p = read('src/render/psychedelia.js');
  for (const [what, fn] of [['trackMaterial', 'trackNode'], ['groundMaterial', 'groundNode'], ['propMaterial', 'propNode'], ['makeSky', 'skyFor']]) {
    assert.match(p, new RegExp(`if \\(usable\\(\\)\\)[^\\n]*${fn}\\(`), `${what} takes the node twin only when the node materials are loaded`);
  }
  assert.doesNotMatch(p, /if \(tslOn\(\)\)/, 'the URL switch alone is not enough: the modules must also be loaded');
  // Every entry into a node material is behind usable(); tslOn() is only what decides whether the modules are asked for at boot.
  const idx = read('src/render/tsl/index.js');
  assert.match(idx, /export const usable = \(\) => mods !== null/, 'usable() is the one test');
  assert.match(idx, /export async function prepareTSL/, 'and prepareTSL() is the one way mods becomes non-null');
  assert.doesNotMatch(idx, /^import .*\.\/(sky|materials|ink|patch)\.js/m, 'nothing of the node side is imported until prepareTSL runs');
});

test('every node material in Phase 2 builds a shader the node bridge can draw', async () => {
  // The real check: build each ported material to GLSL with the builder the WebGL node bridge uses. A port that names a node wrong, or
  // misses an argument, fails here rather than in the game. It runs in Node, with no browser and no graphics chip.
  const { glslOf } = await import('./support/nodec.mjs'), THREE = await import('three');
  const { trackMaterialNode, groundMaterialNode, propMaterialNode } = await import('../src/render/tsl/materials.js');
  const { makeSkyNode } = await import('../src/render/tsl/sky.js');
  const geo = new THREE.BoxGeometry();
  for (const a of ['aTrk', 'color']) geo.setAttribute(a, new THREE.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * (a === 'aTrk' ? 4 : 3)), a === 'aTrk' ? 4 : 3));
  const sky = makeSkyNode();
  const parts = [['sky', sky.material, sky.geometry], ['track', trackMaterialNode(), geo], ['ground', groundMaterialNode(), geo], ['prop', propMaterialNode(), geo]];
  for (const [name, m, g] of parts) for (const stage of ['vertex', 'fragment']) {
    const r = glslOf(m, { geometry: g, stage });
    assert.ok(r.ok, `${name} ${stage}: ${r.error}`);
    assert.match(r.code, /void main/, `${name} ${stage} has a main`);
    assert.ok(r.code.length > 400, `${name} ${stage} is a real shader`);
  }
  // The instanced prop reads a number per instance; drawn once it must still build, with no instance matrix to read.
  const inst = new THREE.InstancedMesh(geo, propMaterialNode(), 4);
  const v = glslOf(inst.material, { object: inst, geometry: geo, stage: 'vertex' });
  assert.ok(v.ok, v.error);
  assert.match(v.code, /vId = fract/, 'an instanced prop still numbers itself from where it stands');
});

test('the node colours follow the GLSL ones, pane by pane, without a recompile', async () => {
  const ink = await import('../src/render/tsl/ink.js'), { setLook } = await import('../src/render/psychedelia.js'), { lookOf } = await import('../src/render/styles.js');
  const before = ink.TRIP.uStyle.value;
  setLook(lookOf('salt', 'liquid'));
  assert.notEqual(ink.TRIP.uStyle.value, before + 99);
  assert.equal(ink.TRIP.uStyle.value, lookOf('salt', 'liquid').index, 'setLook paints the node style the same as the GLSL style');
  const own = ink.lookOf();
  ink.paint(own, lookOf('salt', 'liquid'));
  assert.notEqual(own.style, ink.TRIP.uStyle, 'a material with its own colours is not repainted by the shared ones');
});

test('the migration checks can really be reached, by name only, and never touch the player\'s saves', () => {
  const d = read('desktop/main.mjs');
  // tools/desktop.mjs passes --check= through; without a branch in desktop/main.mjs the two check tools could never run at all.
  assert.match(d, /startsWith\('--check='\)/, 'desktop/main.mjs reads --check=');
  for (const [name, file] of [['gpu', 'tools/gpu-check.mjs'], ['play', 'tools/gpu-play.mjs']]) {
    assert.ok(d.includes(`${name}: '../${file}'`), `${name} is in the list`);
    assert.ok(existsSync(new URL(file, root)), file);
    const t = read(file);
    // A check may start a race, and a race writes a save: it must keep in a folder of its own, never in tony-squawk-saves.
    assert.match(t, /process\.env\.TONY_SAVES\s*=/, `${file} sets TONY_SAVES`);
    assert.match(t, /5291/, `${file} uses the check port, not the player's 5178`);
  }
  assert.doesNotMatch(d, /import\([^)]*process\.argv/, 'the check name is looked up in a fixed list, never turned into a path');
  assert.match(d, /if \(check && !CHECKS\[check\]\)/, 'an unknown check stops instead of falling back to the game');
  assert.match(read('.gitignore'), /^\/runtime\/$/m, 'the check saves folder lives under runtime/, which is never published');
});

test('Linux gets the GPU flags it needs, and only Linux, and the log says what is drawing', () => {
  const d = read('desktop/main.mjs');
  // Linux is the one platform where WebGPU is not offered by default: Vulkan has to be allowed and the unsafe door opened, before the window
  // exists. Windows (D3D12) and macOS (Metal) get nothing, because a flag there can only put the WebGL 2 fallback at risk.
  assert.match(d, /process\.platform === 'linux'\)\s*\{[^}]*appendSwitch\('enable-unsafe-webgpu'\)/, 'the unsafe door is opened on Linux alone');
  assert.match(d, /process\.platform === 'linux'\)\s*\{[^}]*appendSwitch\('enable-features', 'Vulkan'\)/, 'and Vulkan is allowed there, on the same guarded line');
  assert.match(d, /appendSwitch\('autoplay-policy', 'no-user-gesture-required'\)/, 'the intro is allowed to play');
  assert.equal((d.match(/appendSwitch\(/g) ?? []).length, 3, 'only autoplay and the two Linux flags are allowed');
  // The one startup line: WebGPU present or not, the adapter, and which backend the page is really drawing with.
  assert.match(d, /async function gpuReport/, 'the log line is taken once the page has started');
  assert.match(d, /navigator\.gpu\.requestAdapter/, 'it asks for the real adapter rather than trusting a name from the page');
  assert.match(d, /drawing=\$\{r\.backend\?\.drawing/, 'and names the backend, so a fallback is visible in tony-squawk.log');
  assert.match(read('src/main.js'), /window\.__game = \{ backend: \{ kind: back\.kind, drawing: back\.drawing/, 'the page hands its own choice to the ?debug console, so the log and the game cannot disagree');
  assert.match(read('src/render/backend.js'), /isWebGLBackend \? 'webgl' : renderer\.backend\?\.isWebGPUBackend \? 'webgpu'/, 'drawing is read off the backend that really started');
});

test('nothing in the rules learned about the renderer', () => {
  for (const f of srcFiles) if (/^(sim|track|core|net)\//.test(f)) assert.doesNotMatch(srcText(f), /from 'three'|backend\.js/, `${f} must stay a rule file`);
  const b = read('src/render/backend.js');
  assert.doesNotMatch(b, /Math\.random|document\.createElement/, 'the factory draws nothing of its own');
  assert.equal(/from 'three'/.test(b), true, 'it speaks Three and nothing else');
});

test('a node bridge that is not there yet is waited for before any node material is made (ledger: backend.js:60)', () => {
  const b = read('src/render/backend.js');
  // main.js makes its first node material after createBackend returns; if the bridge is still loading, every node material would draw with none.
  assert.match(b, /if \(requested === 'nodes' && !\(await installNodes\(renderer\)\)\) return \{ renderer, kind, drawing: 'webgl', requested: 'webgl', why: 'node bridge unavailable'/, 'the door says no before the game is handed node materials');
  assert.doesNotMatch(b, /if \(requested === 'nodes'\) installNodes\(renderer\);/, 'and never starts the bridge without waiting for it');
  // The fallback reports itself plainly: the page draws WebGL, and the log says why.
  assert.match(b, /why: 'node bridge unavailable'/, 'the fallback has a reason the log can print');
});


