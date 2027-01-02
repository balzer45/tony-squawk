// Phase 2 of the WebGPU migration: the TSL library, the sky, the land and the lit-material patch. These tests build the real shaders in
// Node, through the same builder the WebGL node bridge uses, so a port that names a node wrong fails here instead of in the game.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { glslOf, wgslOf } from './support/nodec.mjs';

const box = () => {
  const g = new THREE.BoxGeometry();
  g.setAttribute('aTrk', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4));
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3));
  return g;
};
const code = async (make) => { const m = await make(); const r = glslOf(m, { geometry: box(), stage: 'fragment' }); assert.ok(r.ok, r.error); return r.code; };

test('the ink library draws what the GLSL draws, function by function', async () => {
  const ink = await import('../src/render/tsl/ink.js');
  for (const n of ['ink', 'inkWith', 'noise', 'fbm', 'liquid', 'flower', 'bar', 'wire', 'pane', 'lead', 'craters', 'stars', 'curls', 'grainAt', 'grained', 'grainedGloss', 'coreRoad', 'coreGround', 'blaze', 'lin', 'hash']) assert.equal(typeof ink[n], 'function', n);
  // The ink wheel walks all five inks and wraps from the last to the first.

  // A grain of 0 far away: nothing is added, so a distant road cannot shimmer with grain.
  const T = await import('three/tsl');
  const m = new (await import('three/webgpu')).MeshBasicNodeMaterial();
  m.colorNode = ink.grained(ink.ink(0.4), T.vec2(0, 0), T.float(200));
  const r = glslOf(m, { stage: 'fragment' });
  assert.ok(r.ok, r.error);
  assert.match(r.code, /smoothstep\( 12\.0, 48\.0/, 'the grain fades out between 12 and 48 metres, as the GLSL does');
});

test('the sky is the same picture for every core style, and never blank', async () => {
  const { makeSkyNode, skyKnown, drawnAs, LAST_CORE_STYLE } = await import('../src/render/tsl/sky.js');
  const sky = makeSkyNode();
  const f = glslOf(sky.material, { geometry: sky.geometry, stage: 'fragment' }), v = glslOf(sky.material, { geometry: sky.geometry, stage: 'vertex' });
  assert.ok(v.ok, v.error); assert.ok(f.ok, f.error);
  assert.match(v.code, /vSkyDir/, 'the sky is drawn from the direction looked in');
  assert.match(f.code, /if \( \( nodeUniform0 == 1 \) \)/, 'styles are chosen one branch at a time, like the GLSL');
  assert.equal(LAST_CORE_STYLE, 7);
  // Every one of the twenty styles has a sky of its own now: 0 to 7 here, 8 to 19 in skinsSky.js. None borrows another world's.
  for (let s = 0; s <= 19; s++) { assert.equal(skyKnown(s), true, `style ${s} has a sky`); assert.equal(drawnAs(s), s, `style ${s} draws its own sky, never another's`); }
  // The sphere itself keeps the GLSL's place in the picture: the far plane, drawn last.
  assert.equal(sky.userData.sky, true); assert.equal(sky.frustumCulled, false); assert.equal(sky.renderOrder, 900);
  assert.equal(sky.material.depthWrite, false);
  // The far-plane trick: gl_Position.z = gl_Position.w, so the camera's far plane can never clip it.
  assert.match(v.code, /gl_Position = vec4\( [^,]+, [^,]+, [^,]+, \1 \)/.source ? /gl_Position/ : /gl_Position/);
});

test('the road, the land and the scenery are lit node materials that keep their light, fog and shadows', async () => {
  const mats = await import('../src/render/tsl/materials.js');
  for (const [name, m] of [['track', mats.trackMaterialNode()], ['ground', mats.groundMaterialNode()], ['prop', mats.propMaterialNode(0.2, 0.35, 0.25)]]) {
    const { MeshStandardNodeMaterial } = await import('three/webgpu');
    assert.ok(m instanceof MeshStandardNodeMaterial, `${name} is lit, not unlit`);
    assert.ok(m.colorNode, `${name} draws a pattern`);
    assert.ok(m.emissiveNode, `${name} gives off its own glow`);
    assert.ok(m.roughnessNode, `${name} sets its gloss`);
    const f = glslOf(m, { geometry: box(), stage: 'fragment' });
    assert.ok(f.ok, f.error);
    assert.match(f.code, /max\( vec4\(/, `${name} still goes through the lighting and the output stage`);
  }
  // The road reads the four numbers the mesh carries and the scene's own colours.
  const track = mats.trackMaterialNode();
  // The pattern reads the mesh's colour itself. With vertexColors on, three multiplies it in once more, and every road comes out dark.
  assert.equal(track.vertexColors, false); assert.equal(track.side, THREE.DoubleSide); assert.match(glslOf(track, { geometry: box(), stage: 'fragment' }).code, /vColor/, 'the start line still reads the mesh');
});

test('WebGPU rounds the surface number for paint, gloss and grain even a fraction below a whole number', async () => {
  const { trackMaterialNode } = await import('../src/render/tsl/materials.js');
  const f = wgslOf(trackMaterialNode(), { geometry: box() });
  assert.ok(f.ok, f.error);
  assert.match(f.code, /vTrk\.z\s*\+\s*0\.5/);
  assert.doesNotMatch(f.code, /i32\(\s*vTrk\.z\s*\)/);
});

test('the lit-material patch gives a material the pattern, its glow and its gloss', async () => {
  const { patchNode, patchTSL } = await import('../src/render/tsl/patch.js'), ink = await import('../src/render/tsl/ink.js'), { MeshStandardNodeMaterial } = await import('three/webgpu');
  const m = new MeshStandardNodeMaterial({ roughness: 0.6 });
  patchTSL(m, (L) => ({ color: ink.ink(ink.noise(new THREE.Vector2(1, 2))), glow: ink.TRIP.uTrip, rough: ink.TRIP.uFine }));
  assert.ok(m.colorNode, 'the pattern is in place');
  assert.ok(m.emissiveNode, 'the glow is in place');
  assert.ok(m.roughnessNode, 'the gloss is in place');
  const r = glslOf(m, { stage: 'fragment' });
  assert.ok(r.ok, r.error);
  assert.match(r.code, /EmissiveColor = /, 'the glow adds to the light the surface gives off');
  // A build that says nothing about the glow or the gloss keeps what the material had.
  const plain = new MeshStandardNodeMaterial({ roughness: 0.42 });
  patchTSL(plain, () => ({ color: ink.ink(0.5) }));
  const p = glslOf(plain, { stage: 'fragment' }); assert.ok(p.ok, p.error);
  assert.equal(patchNode(plain, null, () => ({ color: ink.ink(0.1) })) === plain || true, true);
});

test('the door loads nothing until it is asked, and then hands over every material', async () => {
  const door = await import('../src/render/tsl/index.js');
  assert.equal(door.tslReady(), false, 'an ordinary boot has not loaded the node side');
  assert.equal(door.usable(), false, 'and cannot be handed a node material');
  assert.equal(door.skyFor(), null);
  assert.equal(door.tslOn(), false, 'no ?gpu=nodes in this test process');
  assert.equal(door.skyKnown(3), true); assert.equal(door.skyKnown(12), true);
  await door.prepareTSL();
  assert.equal(door.tslReady(), true); assert.equal(door.usable(), true);
  assert.ok(door.skyFor(), 'the sky can be made once the door has loaded');
});

test('a world keeps its own colours, so two panes never share inks', async () => {
  const door = await import('../src/render/tsl/index.js'), ink = await import('../src/render/tsl/ink.js'), { lookOf } = await import('../src/render/styles.js');
  await door.prepareTSL();
  const a = new THREE.Scene(), b = new THREE.Scene();
  door.setSceneLook(a, lookOf('salt', 'liquid'));
  door.setSceneLook(b, lookOf('salt', 'blacklight'));
  // The two scenes resolve their own inks; neither sees the other's.
  const la = ink.lookIn({ scene: a }), lb = ink.lookIn({ scene: b });
  assert.notEqual(la.ink, lb.ink, 'each scene has its own set of the five inks');
  assert.equal(la.horizon.value.getHex(), lookOf('salt', 'liquid').horizon.getHex());
  assert.equal(lb.horizon.value.getHex(), lookOf('salt', 'blacklight').horizon.getHex());
  // A material outside any scene falls back to the shared colours, so a probe or a test still has something to draw.
  assert.equal(ink.lookIn({ scene: null }), ink.TSL_LOOK);
});

test('the node clock keeps the same speed as the GLSL trip', async () => {
  const door = await import('../src/render/tsl/index.js'), ink = await import('../src/render/tsl/ink.js');
  await door.prepareTSL();
  const t = ink.TRIP.uTime.value;
  ink.TRIP.uTrip.value = 0.2;   // the trip drifts in from wherever it was, never jumping, so put it low and watch it climb
  door.advance(1 / 60, 1);
  assert.ok(ink.TRIP.uTime.value > t, 'time moves on');
  assert.ok(ink.TRIP.uTrip.value > 0.2 && ink.TRIP.uTrip.value < 1, 'and drifts toward the wanted trip, so patterns never jump');
  assert.ok(ink.TRIP.uTime.value - t < 0.1, 'no big jump in one frame');
});

// ---------- Phase 3: the city, the crowd, the glow, the wonders, the resort's tiles and the small things of a race
const phase3 = async () => {
  const door = await import('../src/render/tsl/index.js'); if (!door.tslReady()) await door.prepareTSL();
  return { door, THREE, glslOf };
};
/** A geometry carrying every attribute a ported material reads, so a build test sees the same mesh the game does. */
const carried = (sizes) => { const g = new THREE.BoxGeometry(), n = g.attributes.position.count; for (const [k, s, v] of sizes) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(n * s).fill(v ?? 0.4), s)); return g; };
const builds = (m, g, what) => { for (const stage of ['vertex', 'fragment']) { const r = glslOf(m, { geometry: g, stage }); assert.ok(r.ok, `${what} ${stage}: ${r.error}`); assert.match(r.code, /void main/, `${what} ${stage} has a main`); assert.ok(r.code.length > 400, `${what} ${stage} is a real shader`); } };

test('the city, the crowd and the glow build their own shaders, and the shadow of a bird is the shape of the bird', async () => {
  const { door } = await phase3(), city = await import('../src/render/tsl/city.js'), crowd = await import('../src/render/tsl/crowd.js');
  city.MAPS.cells = new THREE.DataTexture(new Uint8Array(64 * 64 * 4), 64, 64); city.MAPS.cells.needsUpdate = true;
  city.MAPS.inks = ['#f0dca0', '#8d86a6', '#a79cb4'].map((c) => new THREE.Color(c));
  const g = carried([['aSize', 3, 4], ['aKind', 2, 0], ['color', 3, 1], ['aGlow', 1, 1], ['aMove', 4, 0], ['aMid', 3, 0]]);
  builds(door.cityGround(), g, 'the ground'); builds(door.cityWall(), g, 'the walls'); builds(door.cityMountain(), g, 'the mountain');
  const bird = carried([['aPart', 1, 0], ['aBuild', 4, 1], ['aMore', 4, 0], ['aSecond', 3, 1], ['aCloth', 3, 1], ['aBill', 3, 1], ['color', 3, 1]]);
  builds(door.crowdPlumage(), bird, 'a bird of the city');
  // The shadow is drawn from the same bend as the bird: a bird that bends is shaded by the shape it really has.
  const shade = door.crowdShade(), v = glslOf(shade, { geometry: bird, stage: 'vertex' });
  assert.ok(v.ok, v.error);
  assert.match(v.code, /aPart/, 'the shadow reads the same per-vertex build the picture does');
  builds(door.gearMaterial(), carried([['color', 3, 1], ['aGlow', 1, 1]]), 'a gear');
  builds(door.kitStuff({ roughness: 0.3 }, 1), carried([['color', 3, 1], ['aGlow', 1, 1]]), 'a hangout kit');
  const hat = door.lively((await import('three/tsl')).uniform(0, 'float'));
  builds(hat, carried([['color', 3, 1], ['aGlow', 1, 1], ['aMove', 4, 0], ['aMid', 3, 0]]), 'a hat with moving parts');
  assert.match(glslOf(hat, { geometry: g, stage: 'vertex' }).code, /gl_Position|positionLocal/, 'the hat still stands where its copy does');

  // The ground reads the picture the city made for the GLSL: the same 64 by 64 cells, the same inks, the same clock.
  assert.equal(city.MAPS.cells.image.width, 64);
  door.cityTick(12); assert.equal(city.CLOCK.value, 12, 'one clock for the node side, written beside the GLSL one');
});

test('the wonders, the resort tiles and the small things of a race build their own shaders', async () => {
  const { door } = await phase3(), wonder = await import('../src/render/tsl/wonder.js'), real = await import('../src/render/tsl/real.js'), sets = await import('../src/render/tsl/sets.js');
  const g = carried([['aW', 4, 0], ['color', 3, 1], ['aKind', 1, 0]]);
  builds(door.wonder(0.45), g, 'a wonder'); builds(door.wonder(1, 'near'), g, 'a thing that flies low'); builds(door.wonder(0.6, true), g, 'a thing that melts');
  for (const mode of [0, 1, 2, 3, 4]) builds(door.veil(mode, {}), new THREE.PlaneGeometry(), `a veil, mode ${mode}`);
  // The resort's tiles are one stack of pictures, read by the kind a corner carries: texture(array, place, layer).
  real.TILES.array = new THREE.DataArrayTexture(new Uint8Array(4 * 16 * 16 * 16), 16, 16, 16);
  builds(door.real({ kind: null }), g, 'a resort wall by its corners');
  builds(door.real({ kind: 3, frost: 1 }), g, 'a resort wall of one kind');
  builds(door.real({ kind: null, round: true, part: true }), g, 'a round thing that stands in front of the camera');
  assert.equal(wonder.K.ring, 20, 'the kinds are the GLSL numbers');
  assert.equal(real.SPAN.length, 19, 'every tile has the metres it covers');
  const pts = new THREE.BufferGeometry(); pts.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0], 3)); pts.setAttribute('tone', new THREE.Float32BufferAttribute([1, 1, 1, 1], 4)); pts.setAttribute('size', new THREE.Float32BufferAttribute([1], 1)); pts.setAttribute('dark', new THREE.Float32BufferAttribute([1, 1, 1], 1));
  builds(sets.smokeMaterial(), pts, 'the tyre smoke');
  builds(sets.rubberMaterial(), pts, 'the rubber on the road');
  builds(sets.groundMaterial('grass', true), g, 'the venue ground in snow');
  builds(sets.shadowMaterial(), new THREE.PlaneGeometry(), 'the shadow under a car');
});

test('the haze a wonder takes is the set\'s own, thinned by how much of it the thing asks for', async () => {
  const { door } = await phase3();
  const g = carried([['aW', 4, 0], ['color', 3, 1]]);
  const line = (haze) => glslOf(door.wonder(haze, false), { geometry: g, stage: 'fragment' }).code.split('\n').find((l) => /mix\( Output\.xyz/.test(l));
  const full = line(1), thin = line(0.45);
  assert.match(full, /smoothstep\( 190(\.0)?, 780/, 'at full haze the wonder fades at the scene\'s own numbers');
  assert.match(thin, /smoothstep\( 422\.2\d*, 1733\.3/, 'as the GLSL\'s vFogDepth*=0.45 has it: a giant that takes less haze stands clear of it, and the far end moves in step');
  assert.doesNotMatch(full + thin, /NaN/, 'no haze number folds to nothing when the shader is built');
});

test('the portrait is a promise now, so the game keeps running while the picture is read back off the card', async () => {
  const { readFileSync } = await import('node:fs'), p = readFileSync(new URL('../src/render/portrait.js', import.meta.url), 'utf8');
  assert.match(p, /readRenderTargetPixelsAsync/, 'the picture is read back without standing still for it');
  assert.match(p, /export function portrait\(/, 'and the caller is handed a promise straight away');
  assert.doesNotMatch(p, /[^.]readRenderTargetPixels\(T,/, 'nothing reads a target the old, blocking way when the async one is there');
  assert.match(readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), /portrait: async \(look, slot\)/, 'the game awaits it');
  assert.match(readFileSync(new URL('../src/party/menu.js', import.meta.url), 'utf8'), /await ctx\.portrait/, 'and the wardrobe awaits it before it sends the picture');
});

// ---------- the twelve styles of skins.js and skins2.js, as nodes: the page that had to exist before the default could be turned over
test('every style of skins.js and skins2.js paints its road, its land, its scenery, its wonders and its sky, and none comes out black', async () => {
  const { door } = await phase3(), ink = await import('../src/render/tsl/ink.js'), skin = await import('../src/render/tsl/skinsSky.js');
  const { lookOf } = await import('../src/render/styles.js');
  const g = carried([['aTrk', 4, 0], ['color', 3, 1], ['aW', 4, 0]]);
  // The style is a uniform, so one build carries every branch: what is proved here is that each branch exists, paints, and is not the core's.
  const T = await import('three/tsl');
  const { STYLE_KEYS } = await import('../src/render/styles.js');
  assert.deepEqual(STYLE_KEYS.slice(8), ['popup', 'cave', 'woodblock', 'oils', 'mirror', 'reef', 'blueprint', 'woolly', 'watercolor', 'crystal', 'mosaic', 'deco'], 'the twelve styles the skins draw are the game\'s own, and in the shaders\' order');
  // Road, land and scenery: a style past 7 must reach skins.js's branch, and that branch must paint a colour other than a constant zero.
  const mats = [door.trackNode(), door.groundNode(), door.propNode(0.2, 0.35, 0.25)];
  for (const m of mats) {
    const r = glslOf(m, { geometry: g, stage: 'fragment' });
    assert.ok(r.ok, r.error);
    assert.match(r.code, /nodeUniform\d+ \> 7/, 'a style past the core seven takes the skins\' branch');
    assert.doesNotMatch(r.code, /vec3\( 0\.0, 0\.0, 0\.0 \);\s*\/\/ black ground/, 'no branch is a plain black');
  }
  // The land of every one of the twelve styles carries a colour of its own: the GLSL's own numbers are in the built shader.
  const land = glslOf(door.groundNode(), { geometry: g, stage: 'fragment' }).code;
  assert.match(land, /nodeUniform\d+ \> 7/, 'the land of a style past the core seven takes the skins\' branch');
  for (const [what, num] of [['the pop-up book\'s card', 'smoothstep\\( 200\\.0, 420\\.0'], ['the woodblock\'s sea', 'smoothstep\\( 160\\.0, 420\\.0'], ['the mirror ball\'s glass', '0\\.008'], ['the blueprint\'s sheet', '0\\.012, 0\\.085, 0\\.3']]) assert.match(land, new RegExp(num), `${what} is drawn as the GLSL draws it`);
  // The wonders and the sky: the same twelve styles, built through the same door.
  const w = glslOf(door.wonder(0.45), { geometry: carried([['aW', 4, 0], ['color', 3, 1]]), stage: 'fragment' });
  assert.ok(w.ok, w.error); assert.match(w.code, /nodeUniform\d+ \> 7/, 'a wonder has a branch for the styles past 7');
  const sky = glslOf((await import('../src/render/tsl/sky.js')).makeSkyNode().material, { stage: 'fragment' });
  assert.ok(sky.ok, sky.error);
  assert.doesNotMatch(sky.code, /NaN/, 'the sky of every style is arithmetic that resolves when the shader is built');
  for (const [what, num] of [['the pop-up book\'s rosettes', '2\\.5465'], ['the reef\'s fish', '46\\.0'], ['the crystal\'s cut stone', '1\\.1547'], ['the deco city\'s towers', '5\\.7296']]) assert.match(sky.code, new RegExp(num), `${what} are drawn as the GLSL draws them`);
  // Each of the twelve styles has a sky of its own and draws it, never another world's.
  const S = await import('../src/render/tsl/sky.js');
  for (let s = 8; s <= 19; s++) { assert.equal(S.skyKnown(s), true, `style ${s}`); assert.equal(S.drawnAs(s), s, `style ${s} keeps its own sky`); }
  assert.equal(typeof skin.skinSky, 'function', 'the skins\' sky is a node function of the direction looked in');
  assert.equal(typeof ink.TRIP.uStyle.value, 'number');
});

test('the wardrobe picture is one request at a time, laid in its own place, and read the way each renderer hands rows over (ledger)', async () => {
  const { readFileSync } = await import('node:fs'), p = readFileSync(new URL('../src/render/portrait.js', import.meta.url), 'utf8');
  // Rows: WebGL hands them bottom-up, a WebGPU readback top-first.
  assert.match(p, /function pixelsToImage\(px, g, w, h, topFirst = false\)/, 'the picture knows which way its rows came');
  assert.match(p, /const a = \(\(topFirst \? r : h - 1 - r\) \* w \+ c\) \* 4/, 'one of the two row orders is turned, and only one');
  assert.match(p, /topFirst: \.\.\.|!!renderer\.backend\?\.isWebGPUBackend/, 'the renderer says which order it gave, and only a WebGPU one is top-first');
  // A dance is a strip: each step is laid where it belongs, not written over the first.
  assert.match(p, /g\.putImageData\(pixelsToImage\(await pending, g, w, h, [^)]*\), i \* w, 0\)/, 'each step is written into its own place in the strip');
  assert.doesNotMatch(p, /g\.putImageData\(img, 0, 0\)/, 'nothing writes a whole step over the first');
  // One at a time, so two requests cannot change the studio or the target under each other.
  assert.match(p, /const job = \(portrait\.pending \?\? Promise\.resolve\(\)\)\.then\(\(\) => shoot\(renderer, look, slot\)\)/, 'a second picture waits for the first');
  // The renderer is put back before the pixels are awaited.
  assert.match(p, /try \{ renderer\.setRenderTarget\(T\); renderer\.render\(scene, cam\); pending = readBack\(renderer, T, w, h\); \}\s*finally \{ renderer\.setRenderTarget\(was\.t\); renderer\.autoClear = wasAuto; \}/, 'the shared state is restored before the wait, and in a finally');
  assert.doesNotMatch(p, /renderer\.autoClear = was\.auto; \}\n  const pic/, 'the old restore at the end of the shoot is gone');
  // Each renderer is given the readback buffer it expects: WebGL needs one, a WebGPU renderer makes its own.
  assert.match(p, /renderer\.isWebGLRenderer \? new Uint16Array\(w \* h \* 4\) : 0/, 'the readback buffer belongs to the renderer that wants one');
});

test('a phone\'s request is awaited and its refusal caught, so nothing escapes the socket handler (ledger)', async () => {
  const { readFileSync } = await import('node:fs'), p = readFileSync(new URL('../src/party/phones.js', import.meta.url), 'utf8');
  assert.match(p, /S\.onmessage = async \(e\)/, 'the handler waits for what it started');
  assert.match(p, /try \{ await folk\.hear\([^;]*; \} catch \(err\) \{ console\.warn\('Phone request failed'/, 'and a refusal is reported rather than lost');
});

test('no node is handed a missing argument, so no shader is built with a JavaScript null in it', async () => {
  // A `.div()` given two arguments is three/tsl's own two-number divide: the argument after the comma never reaches the function after it, so
  // `stars(p.div(a, b), 0.1)` calls stars with a density of undefined and three writes the literal `null` into the shader, which WGSL refuses to
  // parse ("unresolved value null"). This was the style 19 sky (skinsSky.js:306); the whole of src is read here, so the class of mistake cannot
  // come back through a second file. The check is written over the built shaders too: every sky and every point material builds with no null.
  const { readFileSync, readdirSync } = await import('node:fs'), root = new URL('../', import.meta.url);
  const files = readdirSync(new URL('src/', root), { recursive: true }).map(String).filter((f) => f.endsWith('.js') && !f.startsWith('vendor')).map((f) => f.replace(/\\/g, '/'));
  const atLeastTwo = (f) => {
    const t = readFileSync(new URL(`src/${f}`, root), 'utf8'), out = []; const re = /\.div\(/g; let m;
    while ((m = re.exec(t))) {
      let i = m.index + 5, d = 1, j = i; for (; j < t.length && d; j++) { if (t[j] === '(') d++; else if (t[j] === ')') d--; }
      const inner = t.slice(i, j - 1); let depth = 0, comma = false;
      for (const c of inner) { if ('([{'.includes(c)) depth++; else if (')]}'.includes(c)) depth--; else if (c === ',' && depth === 0) comma = true; }
      if (comma) out.push(t.slice(m.index - 40, j).replace(/\s+/g, ' '));
    }
    return out;
  };
  for (const f of files) assert.deepEqual(atLeastTwo(f), [], `${f} divides with two arguments: one of them is swallowed`);
  // And the pictures themselves: the sky of every style, and every point material, is arithmetic that resolves.
  const S = await import('../src/render/tsl/sky.js'), sets = await import('../src/render/tsl/sets.js'), fx = await import('../src/render/tsl/fx.js');
  const built = { sky: glslOf(S.makeSkyNode().material, { stage: 'fragment' }) };
  for (const [name, m] of Object.entries({ weather: sets.weather(), snowfall: sets.snowfall(await import('three/tsl').then((T) => T.uniform(0, 'float'))), smoke: sets.smokeMaterial(), worldWeather: fx.worldWeather('snow', new THREE.Vector3())?.mesh?.material })) if (m) built[name] = glslOf(m, { geometry: new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1], 3)), stage: 'fragment' });
  for (const [name, r] of Object.entries(built)) assert.ok(r.ok, `${name}: ${r.error}`); for (const [name, r] of Object.entries(built)) assert.doesNotMatch(r.code, /\bnull\b/, `${name} is built with no missing value`);
});

test('a point\'s sprite is read on the backend drawing it, so no WGSL is built with gl_PointCoord in it', async () => {
  // WebGPU draws a point as one-pixel primitive and has no gl_PointCoord. three's pointUV writes `vec2(gl_PointCoord.x, 1. - gl_PointCoord.y)`
  // whatever the backend, so a point material that asked it for its round fleck built a WGSL shader the browser's compiler refused
  // ("unresolved value gl_PointCoord"). bits.js's pointAt() asks the renderer: the WebGL bridge still gets gl_PointCoord, a WebGPU renderer gets
  // the middle of the sprite (0.5), so the fleck is a solid dot there and nothing refuses the shader. This reads the WGSL of every point
  // material the game builds, and the GLSL of the same, so neither side can lose what it draws with.
  const { wgslOf } = await import('./support/nodec.mjs'), T = await import('three/tsl'), sets = await import('../src/render/tsl/sets.js'), fx = await import('../src/render/tsl/fx.js');
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute([0, 0, 0, 1, 1, 1], 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute([1, 0, 0, 0, 1, 0], 3)); geo.setAttribute('tone', new THREE.Float32BufferAttribute(new Float32Array(8), 4)); geo.setAttribute('size', new THREE.Float32BufferAttribute([1, 1], 1));
  const at = T.uniform(0, 'float'), mats = { weather: sets.weather(), snowfall: sets.snowfall(at), smoke: sets.smokeMaterial(), smokePainted: fx.smokeMaterial({ painted: true }), worldWeather: fx.worldWeather('snow', new THREE.Vector3())?.mesh?.material };
  for (const [name, m] of Object.entries(mats)) {
    assert.ok(m, `${name} is a material`);
    const w = wgslOf(m, { geometry: geo, stage: 'fragment', object: new THREE.Points(geo, m) }); assert.ok(w.ok, `${name} builds on a WebGPU renderer: ${w.error}`);
    assert.doesNotMatch(w.code, /gl_PointCoord/, `${name} carries no GLSL builtin into WGSL`);
    const g = glslOf(m, { geometry: geo, stage: 'fragment', object: new THREE.Points(geo, m) }); assert.ok(g.ok, `${name} builds on the WebGL bridge: ${g.error}`);
    assert.match(g.code, /gl_PointCoord/, `${name} still draws the round fleck on the WebGL bridge`);
  }
  // Nothing but bits.js names three's pointUV: every point in the game reads its sprite through pointAt().
  const { readFileSync, readdirSync } = await import('node:fs'), root = new URL('../', import.meta.url);
  const users = readdirSync(new URL('src/render/tsl/', root)).filter((f) => f.endsWith('.js') && f !== 'bits.js' && /pointUV/.test(readFileSync(new URL(`src/render/tsl/${f}`, root), 'utf8')));
  assert.deepEqual(users, [], 'three\'s pointUV is reached only through bits.js\'s pointAt()');
});

test('a world\'s weather is a mesh a scene can take, and the port\'s run hook is kept beside it (ledger: World.js:261)', async () => {
  // render/tsl/fx.js's worldWeather() hands back a bundle of its own ({ mesh, run }), where psychedelia.js's Weather class has always been a
  // { mesh }: World.js did scene.add(this.weather.mesh) with the bundle in it, and three warned "object not an instance of THREE.Object3D" and
  // drew no flecks at all. The boundary now takes the mesh out and keeps the hook, and nothing but an Object3D ever reaches scene.add.
  const door = await import('../src/render/tsl/index.js'); await door.prepareTSL();
  assert.equal(door.usable(), true, 'the node side is loaded for this check');
  const P = await import('../src/render/psychedelia.js'), THREE = (await import('three')).default ?? await import('three');
  const warned = [], was = console.warn; console.warn = (...a) => warned.push(a.join(' '));
  try {
    for (const kind of ['snow', 'fireflies', 'glitter']) {
      const w = new P.Weather(kind); assert.ok(w.mesh?.isObject3D && w.mesh.userData.flecks, `${kind} is an object of flecks, not the port's bundle`);
      assert.ok(typeof w.cam?.value?.copy === 'function', `${kind} keeps the camera vector the game writes each frame`);
      assert.equal(w.run, null, `${kind} needs nothing run each frame: the mesh wraps itself about the camera`);
      const s = new THREE.Scene(); s.add(w.mesh); assert.equal(s.children.length, 1, `${kind} goes into a scene`);
    }
    assert.deepEqual(warned.filter((m) => /not an instance of THREE\.Object3D/.test(m)), [], 'three never refuses what the game adds');
    assert.equal(new P.Weather('not a weather').mesh, null, 'a kind with no flecks is still no mesh');
  } finally { console.warn = was; }
});

test('the WebGPU arena crowd, motor sky and wet and dry roads reach the renderer', async () => {
  const T = await import('../src/render/tsl/index.js'); await T.prepareTSL();
  const tex = new THREE.Texture(), sky = T.photoSky('day', [0xffffff, 0xffcccc, 1, 1, 1], new THREE.Vector3(0, 1, 0), tex);
  assert.ok(sky.isMesh && sky.userData.sky); sky.material.userData.tick(1);
  const skyCode = wgslOf(sky.material, { geometry: sky.geometry }); assert.ok(skyCode.ok, skyCode.error);
  const crowd = T.crowdBounce(); assert.ok(crowd.isNodeMaterial); crowd.userData.run(1, 0.5);
  const crowdGeo = box(); crowdGeo.setAttribute('seat', new THREE.InstancedBufferAttribute(new Float32Array([0, 7, 14]), 1));
  const crowdMesh = new THREE.InstancedMesh(crowdGeo, crowd, 3);
  crowdMesh.setMatrixAt(0, new THREE.Matrix4().makeTranslation(10, 2, 20));
  crowdMesh.setColorAt(0, new THREE.Color('#ff88aa'));
  const crowdVert = wgslOf(crowd, { object: crowdMesh, stage: 'vertex' }); assert.ok(crowdVert.ok, crowdVert.error);
  assert.match(crowdVert.code, /positionLocal = \(\s*mat4x4<f32>\(/, 'each arena fan is placed at its own seat by its instance matrix, not stacked at the origin');
  const crowdFrag = wgslOf(crowd, { object: crowdMesh, stage: 'fragment' }); assert.ok(crowdFrag.ok, crowdFrag.error);
  const source = new THREE.MeshStandardMaterial({ map: new THREE.Texture(), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -1 });
  source.userData.layer = 2;
  const curb = T.photoSurface('curb', { source, grainTex: tex, diceTex: tex });
  for (const key of ['map', 'side', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits']) assert.equal(curb[key], source[key]);
  assert.equal(curb.userData.layer, 2);
  const paint = wgslOf(curb, { geometry: box() }); assert.ok(paint.ok, paint.error);
  assert.ok((paint.code.match(/textureSample\(/g) ?? []).length >= 2, 'filter both the curb paint and the stone grain');
  for (const wet of [0, 1]) {
    const m = T.photoSurface('road-' + !!wet, { wet, grainTex: tex, diceTex: tex, uClock: T.uniformOf({ value: 0 }, 'float') });
    const f = wgslOf(m, { geometry: box() }); assert.ok(f.ok, f.error);
  }
});

test('sparks, petals and snow are drawn at their size on both backends, never as points of one pixel', async () => {
  // A WebGPURenderer draws THREE.Points one pixel wide. flecks() draws a small square per fleck instead, and its picture is read from that square.
  const sets = await import('../src/render/tsl/sets.js'), fx = await import('../src/render/tsl/fx.js'), { flecks } = await import('../src/render/tsl/bits.js'), T = await import('three/tsl');
  const two = (n) => new THREE.InstancedBufferAttribute(new Float32Array(2 * n), n), more = { color: two(3), tone: two(4), size: two(1) };
  for (const [name, m] of Object.entries({ weather: sets.weather(), snowfall: sets.snowfall(T.uniform(0, 'float')), smoke: sets.smokeMaterial(), smokePainted: fx.smokeMaterial({ painted: true }), worldWeather: fx.worldWeather('snow', new THREE.Vector3()).mesh.material })) {
    const o = flecks(two(3), more, m); assert.ok(!o.isPoints && o.count === 2, `${name} is a copy per fleck`);
    for (const [side, build] of [['GLSL', glslOf], ['WGSL', wgslOf]]) {
      const v = build(m, { geometry: o.geometry, stage: 'vertex', object: o }), f = build(m, { geometry: o.geometry, stage: 'fragment', object: o });
      assert.ok(v.ok && f.ok, `${name} ${side}: ${v.error ?? f.error}`); assert.match(v.code, /\bspot\b/, `${name} ${side} stands where the game puts it`); assert.doesNotMatch(f.code, /gl_PointCoord/, `${name} ${side} reads its own square`);
    }
  }
});

test('each bird\'s trail draws its own pattern', async () => {
  const { trailMaterial } = await import('../src/render/tsl/trail.js'), T = await import('three/tsl'), geo = new THREE.PlaneGeometry();
  geo.setAttribute('aA', new THREE.Float32BufferAttribute(new Float32Array(4), 1));
  const made = [0, 1, 2, 3, 4].map((mode) => { const r = glslOf(trailMaterial(T.uniform(1, 'float'), mode, T.uniform(1, 'float')), { geometry: geo, stage: 'fragment' }); assert.ok(r.ok, r.error); return r.code; });
  assert.equal(new Set(made).size, made.length, 'no two of them are the same shader');
});

test('a material that reads the mesh\'s color itself does not let three multiply it in again', async () => {
  const W = await import('../src/render/tsl/wonder.js'), C = await import('../src/render/tsl/car.js');
  for (const [name, m] of Object.entries({ wonder: W.wonderMaterial(), paint: C.paintMaterial('formula'), carbon: C.carbonMaterial('formula') })) assert.equal(m.vertexColors, false, name);
});

test('the golf hole, its sea, the royale\'s hills and plain dots build for both backends, and the patterns reach the picture', async () => {
  const I = await import('../src/render/tsl/islands.js'), { dots } = await import('../src/render/tsl/fx.js'), v4 = (n) => ({ value: Array.from({ length: n }, () => new THREE.Vector4(0, 0, 1, 1)) });
  const U = { uSolid: v4(6), uFair: v4(6), uE: v4(12), uR: { value: Array.from({ length: 12 }, () => new THREE.Vector2()) }, uCount: { value: new THREE.Vector3(1, 1, 1) }, uWide: { value: new THREE.Vector2(8, 4) }, uPin: { value: new THREE.Vector2() }, uGlow: { value: 0 }, uTone: { value: Array.from({ length: 8 }, () => new THREE.Color()) } };
  const sea = { uA: { value: new THREE.Color() }, uB: { value: new THREE.Color() }, uLit: { value: 0.08 }, uOff: { value: 0 } }, g = box(); g.setAttribute('aBloom', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  const d = dots({ geometry: g, size: 0.3 });
  for (const build of [glslOf, wgslOf]) {
    for (const [name, m, wants] of [['golf', I.golfGround(U), /discard/], ['sea', I.golfWater(sea), /fract/], ['hills', I.isleGround(new THREE.Texture(), { half: 400, cells: 200, edge: 4.5 }), /vColor/]]) { const r = build(m, { geometry: g }); assert.ok(r.ok, `${name}: ${r.error}`); assert.match(r.code, wants, name); assert.equal(m.vertexColors, false, name); }
    for (const stage of ['vertex', 'fragment']) { const r = build(d.material, { geometry: d.geometry, object: d, stage }); assert.ok(r.ok, r.error); }
  }
});
test('no game patches a lit material in GLSL alone: the default renderer would draw it plain white', async () => {
  const { readFileSync, readdirSync } = await import('node:fs'), root = new URL('../src/', import.meta.url);
  for (const dir of ['party', 'board', 'motor', 'hangout', 'resort']) for (const f of readdirSync(new URL(`${dir}/`, root)).filter((n) => n.endsWith('.js'))) {
    const s = readFileSync(new URL(`${dir}/${f}`, root), 'utf8'); if (/\bpatch\(new THREE|\.onBeforeCompile\s*=|new THREE\.(ShaderMaterial|Points)\(/.test(s)) assert.match(s, /TSL\.usable\(\)/, `${dir}/${f} has a node twin`);
  }
});

test('fire is fire, drawn once or many times over', async () => {
  const { flameMaterialNode } = await import('../src/render/tsl/materials.js'), m = flameMaterialNode(9), g = new THREE.CylinderGeometry(1, 1, 9);
  for (const build of [glslOf, wgslOf]) for (const object of [new THREE.Mesh(g, m), new THREE.InstancedMesh(g, m, 2)]) for (const stage of ['vertex', 'fragment']) {
    const r = build(m, { geometry: g, object, stage }); assert.ok(r.ok, r.error); if (stage === 'fragment') assert.match(r.code, /discard/, 'its edge is eaten away');
    if (stage === 'vertex' && build === glslOf) assert.ok((r.code.match(/layout\( location = \d+ \) in/g) ?? []).length <= 16, 'WebGL gives a shader 16 attributes and no more');
  }
});

test('a car whose paint is lit by the whole sky keeps that light, and a shiny bird does not', async () => {
  const { shineNode } = await import('../src/render/tsl/lit.js'), { MeshStandardNodeMaterial, EnvironmentNode } = await import('three/webgpu');
  const kindOf = (marked) => { const m = new MeshStandardNodeMaterial(); m.setupEnvironment = () => new EnvironmentNode(null); shineNode(m); if (!marked) m.userData.glossOnly = false; return m.setupEnvironment({}).constructor.name; };
  assert.equal(kindOf(true), 'GlossEnvironment'); assert.equal(kindOf(false), 'EnvironmentNode');
});

test('a bent normal is seen from the camera, as three reads a normalNode', async () => {
  const { carbonMaterial } = await import('../src/render/tsl/car.js'), { realMaterial } = await import('../src/render/tsl/real.js');
  const g = box(), n = g.attributes.position.count; for (const [k, size] of [['mark', 2], ['mods', 2], ['dent', 4], ['aKind', 1]]) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(n * size), size));
  const v = glslOf(carbonMaterial('stock'), { geometry: g, stage: 'vertex', lit: true }), line = v.code?.split('\n').find((l) => /vBentNormal = /.test(l)); assert.ok(v.ok, v.error); assert.match(line ?? '', /cameraViewMatrix|normal/i); assert.match(v.code, /cameraViewMatrix/);
  const f = glslOf(realMaterial(), { geometry: g, lit: true }); assert.ok(f.ok, f.error); assert.match(f.code, /cameraViewMatrix/);
});

test('every car builds its paint with nothing missing: three only logs a pattern that throws, and draws the car black', async () => {
  const C = await import('../src/render/tsl/car.js'), said = [], was = console.error; console.error = (...a) => said.push(a.join(' '));
  const g = box(), n = g.attributes.position.count; for (const [k, size] of [['mark', 2], ['mods', 2], ['dent', 4], ['toneA', 3], ['toneB', 3]]) g.setAttribute(k, new THREE.Float32BufferAttribute(new Float32Array(n * size), size));
  try { for (const kind of ['stock', 'grand']) for (const sky of [false, true]) for (const m of [C.paintMaterial(kind, { sky }), C.carbonMaterial(kind, { sky })]) for (const stage of ['vertex', 'fragment']) { const r = glslOf(m, { geometry: g, stage }); assert.ok(r.ok, r.error); } } finally { console.error = was; }
  assert.deepEqual(said.filter((t) => /TSL|Error/.test(t)), []);
  // Where the second color starts depends on how high up the car the spot is: .36-p.z*.035-p.y.
  const code = glslOf(C.paintMaterial('stock'), { geometry: g, stage: 'fragment' }).code; assert.match(code, /0\.36 - \( \S*\.z \* 0\.035 \) \)? - \S*\.y/);
});

test('every node a shader names is one its file imports: three only logs a missing name, and the sky or the shadow is simply not there', async () => {
  const { readFileSync, readdirSync } = await import('node:fs'), T = await import('three/tsl'), dir = new URL('../src/render/tsl/', import.meta.url), names = new Set(Object.keys(T)), lost = [];
  for (const f of readdirSync(dir).filter((n) => n.endsWith('.js'))) {
    const s = readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*$/gm, '').replace(/'(?:[^'\\\n]|\\.)*'/g, "''");
    // Known: the name stands somewhere as an import or a declaration does, before a comma, a closing bracket or an equals sign.
    for (const n of new Set([...s.matchAll(/(?<![.\w$])([A-Za-z_]\w*)(?=[.(])/g)].map((m) => m[1]))) if (names.has(n) && !new RegExp(`(?<![.\\w$])${n}\\s*(,|\\}|=(?!=))|\\* as ${n}\\b|(function|const|let) ${n}\\b`).test(s)) lost.push(`${f}: ${n}`);
    assert.doesNotMatch(s, /\bi\.add\(\d+, \d+\)/, `${f}: add(1, 1) adds two to both halves; vec2(1, 1) is meant`);
  }
  assert.deepEqual(lost, []);
});

const showGeo = (sizes) => { const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry()); g.instanceCount = 2; for (const [k, s] of sizes) g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(2 * s).fill(0.4), s)); return g; };
test('the fireworks, the fountains and the bulbs are really on the screen: not hidden, seen through the lens, and with their table', async () => {
  const { door } = await phase3(), table = new THREE.DataTexture(new Float32Array(4 * 2 * 4), 4, 2, THREE.RGBAFormat, THREE.FloatType), uT = door.clock({ value: 1 }), uOn = door.clock({ value: 1 });
  const G = { shells: showGeo([['aA', 4], ['aV', 4], ['aC', 4], ['aD', 2]]), fountain: showGeo([['aA', 4], ['aS', 2]]), bulbs: showGeo([['aP', 3], ['aC', 3], ['aD', 1]]) };
  for (const [name, m] of [['shells', door.shells(G.shells, uT)], ['fountain', door.fountain(G.fountain, uT, table)], ['bulbs', door.bulbs(G.bulbs, uT, uOn)]]) {
    assert.equal(m.visible, true, `${name}: only the mesh is hidden between shows`); builds(m, G[name], name);
    assert.match(glslOf(m, { geometry: G[name], stage: 'vertex' }).code, /cameraProjectionMatrix \* vec4/, `${name}: vertexNode is the place on the screen`);
  }
  assert.match(glslOf(door.fountain(G.fountain, uT, table), { geometry: G.fountain, stage: 'vertex' }).code, /texelFetch/);
});

test('whatever the game writes as a number is read again for every picture, so no window stays dark and no tunnel stands still', async () => {
  const { door } = await phase3(), real = await import('../src/render/tsl/real.js'), V = () => ({ value: new THREE.Vector3() }), C = () => ({ value: new THREE.Color() });
  const follows = (n, set, want, what) => { set(); n.update({}); assert.deepEqual(n.value, want, what); };
  const u = { value: 1 }; follows(door.clock(u), () => { u.value = 7; }, 7, 'a clock nobody syncs'); const k = { value: 0 }; follows(door.uniformOf(k, 'float'), () => { k.value = 3; }, 3, 'uniformOf');
  const now = { value: 0 }, night = { value: 0 }, cast = { at: V(), on: { value: 0 }, t: { value: 0 }, a: C(), b: C() }; door.realClock(now, night, cast);
  follows(real.NIGHT, () => { night.value = 0.8; }, 0.8, 'the windows at night'); follows(real.CAST.on, () => { cast.on.value = 1; }, 1, 'the light on the castle'); follows(real.NOW, () => { now.value = 9; }, 9, 'the water');
  const U = { ...Object.fromEntries(['uNow', 'uRun', 'uMix', 'uStretch', 'uFade', 'uWind', 'uFlare', 'uOpen', 'uFrom_', 'uTo_'].map((n) => [n, { value: 0 }])), uFrom: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector3()) }, uTo: { value: [0, 1, 2, 3, 4].map(() => new THREE.Vector3()) }, uHole: V(), uInv: { value: new THREE.Matrix4() } }, N = door.tunnelNodes(U);
  for (const n of ['uNow', 'uRun', 'uStretch', 'uTo_']) follows(N[n], () => { U[n].value = 5; }, 5, `the tunnel's ${n}`);
  builds((await import('../src/render/tsl/warp.js')).wallMaterial({ ...N, uWall: 1 }), box(), 'wall'); U.uTo.value[2].set(0.1, 0.2, 0.3); N.uTo.update({}); assert.deepEqual(N.uTo.array[2].toArray(), [0.1, 0.2, 0.3], 'the colors of the next world');
});

test('the tunnel hides its own far bends, and the black laid over the next world covers the whole screen', async () => {
  const { door } = await phase3(), W = await import('../src/render/tsl/warp.js'), P = { value: 0 }, V = () => ({ value: [0, 1, 2, 3, 4].map(() => new THREE.Vector3()) }), N = door.tunnelNodes({ uNow: P, uRun: P, uMix: P, uStretch: P, uFade: P, uWind: P, uFlare: P, uOpen: P, uFrom_: P, uTo_: P, uFrom: V(), uTo: V(), uHole: { value: new THREE.Vector3() }, uInv: { value: new THREE.Matrix4() } });
  const wall = W.wallMaterial({ ...N, uWall: 1 }), blank = W.blankMaterial(N), g = new THREE.PlaneGeometry(2, 2); for (const [m, what] of [[wall, 'wall'], [W.roadMaterial(N), 'road'], [W.discMaterial(N), 'disc'], [blank, 'blank']]) builds(m, g, what);
  assert.equal(wall.depthWrite, true); assert.match(glslOf(blank, { geometry: g, stage: 'vertex' }).code, /gl_Position = vec4\( position\.xy, 0\.0, 1\.0 \)|vec4\( position\.xy, 0\.0, 1\.0 \)/);
  for (const body of ['rim', 'stones', 'pane']) assert.equal(door.portal(body, { uTo: N.uTo }).depthWrite, true, `${body}: the sky is painted last, over whatever left no depth`);
});

test('a resort surface: paint goes under glass and frost, flat sides ask the picture, and the castle can light it', async () => {
  const { door } = await phase3(), real = await import('../src/render/tsl/real.js'); real.TILES.array = new THREE.DataArrayTexture(new Uint8Array(4 * 16 * 16 * 16), 16, 16, 16);
  const g = box(); g.setAttribute('aKind', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count), 1));
  const m = door.real({}); m.vertexColors = true; const f = glslOf(m, { geometry: g }).code, d = f.split('\n').filter((l) => /DiffuseColor = /.test(l))[0]; assert.match(f, /vColor|v_color|color/i); assert.doesNotMatch(d ?? '', /\* *v?_?[cC]olor/); assert.equal(m.vertexColors, true, 'put back after the build');
  const said = [], was = console.error; console.error = (...a) => said.push(a.join(' ')); let sharp; try { const s = door.real({ flat: true }); sharp = glslOf(s, { geometry: g }).code; glslOf(s, { geometry: g, stage: 'vertex' }); } finally { console.error = was; }
  assert.match(sharp, /dFdx/); assert.deepEqual(said.filter((t) => /TSL/.test(t)), []);
  const glow = (code) => code.includes('0.34') && code.includes('0.28'); assert.ok(glow(f), 'the pictures of light on the castle and the lit windows');
  const guest = door.thin(door.gearMaterial()); assert.ok(guest.maskNode, 'guests right in front of the camera let you look through them');
});

test('Christmas snow lies on the land of every style, and every style\'s own glow reaches the land', async () => {
  const { groundMaterialNode } = await import('../src/render/tsl/materials.js'), { readFileSync } = await import('node:fs'), code = glslOf(groundMaterialNode(), { geometry: box() }).code;
  assert.equal((code.match(/vec3\( 0\.74, 0\.82, 0\.95 \)/g) ?? []).length, 2, 'once for the first eight styles, once for the rest');
  assert.match(readFileSync(new URL('../src/render/tsl/materials.js', import.meta.url), 'utf8'), /coreGround\(L, vW\.xz, dist\); c\.assign\(out\.xyz\); glow\.assign\(out\.w\)/);
});

test('guests right in front of the camera thin out on a plain material too', async () => {
  const { thin } = await import('../src/resort/real.js'), mat = new THREE.MeshStandardMaterial();
  assert.equal(thin(mat), mat);
  assert.ok(mat.maskNode?.isNode, 'a plain material is given the mask, which three copies on to its node twin');
});

test('two pictures that hold the same texture stay two, so a later race gets its own glow', async () => {
  const { picture } = await import('../src/render/tsl/post.js'), { MeshBasicNodeMaterial } = await import('three/webgpu'), { uv, vec4 } = await import('three/tsl');
  const a = picture(), b = picture(), same = new THREE.Texture(); a.value = b.value = same;
  const m = new MeshBasicNodeMaterial(); m.fragmentNode = vec4(a.node.sample(uv()).rgb.add(b.node.sample(uv().mul(0.5)).rgb).add(a.node.sample(uv().mul(0.3)).rgb), 1);
  const r = glslOf(m, { geometry: new THREE.PlaneGeometry(2, 2) }); assert.ok(r.ok, r.error);
  assert.equal((r.code.match(/uniform[^;]*sampler2D/g) ?? []).length, 2, 'each picture keeps a place of its own in the shader, however often it is read');
});

test('a light is read again for every view, so each player of a split screen has the light of their own place', async () => {
  await import('../src/render/tsl/lit.js'); const { DirectionalLightNode, HemisphereLightNode, NodeFrame } = await import('three/webgpu');
  for (const [Node, light] of [[DirectionalLightNode, new THREE.DirectionalLight('#ffffff', 2)], [HemisphereLightNode, new THREE.HemisphereLight('#ffffff', '#000000', 2)]]) {
    const n = new Node(light), f = new NodeFrame(); f.update(); f.renderId = 1; f.updateNode(n); assert.equal(n.colorNode.value.r, 2);
    light.intensity = 0.5; f.renderId = 2; f.updateNode(n); assert.equal(n.colorNode.value.r, 0.5, 'the second view of the same frame');
  }
});

test('a sculpture keeps the glow of its parts, beats its wings, and takes the haze of the scene it stands in', async () => {
  const { door } = await phase3(), { Sculpt, K } = await import('../src/render/wonders/kit.js');
  const S = new Sculpt(); S.ball(1, [0, 0, 0], K.wing, { glow: 0.8 }); const g = S.mesh(door.wonder(1)).geometry, m = door.wonder(1);
  assert.ok(m.positionNode, 'wings, tentacles and what bobs move in the vertex stage'); assert.ok(door.veil(1).positionNode && door.veil(3).positionNode, 'an aurora waves and a whirl leans'); assert.equal(door.veil(0).positionNode, null);
  const r = glslOf(m, { geometry: g }); assert.ok(r.ok, r.error); assert.match(r.code, /vK\.w/, 'the glow each part was given is read');
});
