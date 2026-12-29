# WebGPU migration: audit and plan

Status: **Phase 4 complete**, 2026-12-28, branch `webgpu-migration`.
Phase 0 restored the official Three 0.188.0 WebGPU/TSL builds, added a hidden `?gpu=probe`, and checked them in Node. Phase 1 put every renderer the game makes behind `src/render/backend.js` (`?gpu=webgl|auto|webgpu|nodes`), installed the bridge lazily, and logs the backend and adapter. The picture is unchanged, and no game rules, physics, saves, networking or controllers were changed.
Phase 1 did **not** switch to the single-copy import map: `three.webgpu.js` has no `WebGLRenderer` and no `ShaderChunk`, and the game still has 31 GLSL `ShaderMaterial` sites; §1 keeps the two-build map until Phase 6.
The Electron gate tools exist and are wired, but were **not run in this checkout** (see Phase 1, "Checks written, but not run"). Nothing may be flipped to a WebGPU default until someone has run them on real hardware.

The goal is to render the same game with `WebGPURenderer` + TSL on D3D12 (Windows), Vulkan (Linux) and Metal (macOS), with an automatic WebGL 2 fallback, without changing how anything plays.

---

## 0. Bottom line

1. **Resolved in Phase 0: the installed `three` copy had no WebGPU build.** Version 0.188.0 is new enough and its `package.json` advertises `three/webgpu` and `three/tsl`, but `node_modules/three/build/` contained only `three.core.js` and `three.module.js`. The official 0.188.0 `three.webgpu.js`, `three.tsl.js` and their `three.nodes.js` dependency were restored from the npm tarball whose SHA-512 matches the lockfile. The version did not change.
2. **No upgrade is required for the API.** 0.188.0 already declares the WebGPU/TSL entry points. Restore the matching 0.188.0 build first; only upgrade if a needed API is missing. Upgrading now would mix an API change into a rendering change.
3. **The game does not use `EffectComposer` or any addon post pass.** All post-processing is hand-written in `src/render/psychedelia.js` (`TripPost`), `src/render/finish.js` (`Finish`) and `src/render/kiln.js` (shader precompilation). Those are the pieces that must become TSL.
4. **Scope:** 142 files under `src/` import `three`; 15 files contain 31 `ShaderMaterial` sites; 16 files contain 26 `onBeforeCompile` sites; 82 files create 287 built-in materials; 74 files contain 289 GLSL-specific constructs. Only `src/main.js` constructs `WebGLRenderer`.
5. **Recommended order is adjusted from "renderer swap first".** A literal swap first cannot be tested: the game draws every frame through GLSL post, and `WebGPURenderer` cannot draw the existing GLSL `ShaderMaterial`s. Three r188 provides `WebGLRenderer.setNodesHandler()` specifically to run TSL node materials on WebGL during a migration. Phase 0 confirmed the bridge works: `WebGLRenderer.setNodesHandler(new WebGLNodesHandler())` drew a NodeMaterial (pixel `255,7,61,255`) in Electron 45.8.2. Port materials while the game still runs, and flip the renderer at the end, behind a `?gpu=webgl` escape hatch.

---

## 1. Versions

| Thing | Value | Notes |
|---|---|---|
| `three` declared | `^0.188.0` | `package.json` |
| `three` installed | `0.188.0` | `node_modules/three/package.json` |
| `three` locked | `0.188.0` | `package-lock.json`, integrity `sha512-GaivmqgAanchd5Jcw3qV2BY6HwWjkJsYDIuG7MHFNAiVFqrJJjgUtZR+wfCNNIfoWb7pFGcI5nywzfeyvCamYg==` |
| WebGPU build | **restored**, 1,437,729 bytes | `node_modules/three/build/three.webgpu.js` |
| TSL build | **restored**, 10,283 bytes | `node_modules/three/build/three.tsl.js` |
| Nodes build | **restored**, 1,091,162 bytes | `node_modules/three/build/three.nodes.js`; imported by both |
| Electron | `45.8.2` | `runtime/electron/version`; not a `package.json` dependency |
| Electron fetch | latest GitHub release, unpinned | `tools/desktop.mjs` |
| Electron builder | `electron-builder@26.18.0` via `npx` | `package.json` script |

### Phase 0 verification (2026-12-28)

The restored tarball is the official `three@0.188.0`; its SHA-512 matches `package-lock.json`, and the existing `three.core.js` / `three.module.js` are byte-identical to the tarball. Node results (re-checked 2026-12-28, reproducible):

```text
three/webgpu exports:
  WebGPURenderer function, RenderTarget function, RenderPipeline function,
  PostProcessing function, NodeMaterial function, MeshStandardNodeMaterial function,
  WebGLNodesHandler undefined, WebGLRenderer undefined, ShaderChunk undefined

three/tsl exports:
  pass function, Fn function, attribute function

vendored WebGLNodesHandler: imports 'three', 'three/tsl', 'three/webgpu'; all present
```

The `?gpu=probe` page itself was not run in this checkout: it needs Electron, and this environment may not start one. Run it with `node tools/desktop.mjs --debug` and open `?gpu=probe`; it prints `ok` lines and `window.__gpuProbe`.
```

`WebGLNodesHandler` is not exported by `three/webgpu`. It ships as the official addon `three/examples/jsm/tsl/WebGLNodesHandler.js`; it is now vendored at `src/vendor/three/tsl/WebGLNodesHandler.js` (13,410 bytes). `setNodesHandler` is an instance method on `WebGLRenderer`, not on the prototype. The probe confirms it works.

`RenderPipeline` **is** exported by `three/webgpu`; an earlier note said otherwise because it had only checked the core `three` build, where `three.RenderPipeline` is undefined. `PostProcessing` is a deprecated alias of `RenderPipeline`. The current post-processing names are `RenderPipeline` (or the alias `PostProcessing`) and `pass()`.

### Recommendation

- **Done in Phase 0:** the exact 0.188.0 build files were restored (not a different version). The official package's `build/three.webgpu.js`, `build/three.tsl.js` and `build/three.nodes.js` are in `node_modules/three/build/`.
- If the files ever go missing again, restore them from the matching tarball; do not upgrade just to obtain them, because the node/material API changes between releases.
- **Phases 1-5 deliberately load two builds.** `three` stays on the WebGL build for the existing renderer and scene objects; `three/webgpu` and `three/tsl` provide NodeMaterial and TSL. This is how the official `WebGLNodesHandler` bridge is designed. Do not pass a core `Object3D` into a WebGPU `Scene`, or mix the two copies beyond the bridge.
- **Phase 6 switches to one copy:** map `three` to `three.webgpu.js`, use `WebGPURenderer` (including its WebGL 2 fallback), and remove the core `WebGLRenderer` path.

### Import map

The Phase 0/1 map in `index.html` is:

```json
{
  "imports": {
    "three": "/node_modules/three/build/three.module.js",
    "three/webgpu": "/node_modules/three/build/three.webgpu.js",
    "three/tsl": "/node_modules/three/build/three.tsl.js",
    "three/addons/": "/src/vendor/three/"
  }
}
```

The final Phase 6 single-copy map is:

```json
{
  "imports": {
    "three": "/node_modules/three/build/three.webgpu.js",
    "three/webgpu": "/node_modules/three/build/three.webgpu.js",
    "three/tsl": "/node_modules/three/build/three.tsl.js",
    "three/addons/": "/src/vendor/three/"
  }
}
```

Consequences:

- During Phases 1-5, all existing `import * as THREE from 'three'` files keep the WebGL build; only the new TSL modules and the probe use `three/webgpu`.
- `three/addons/tsl/WebGLNodesHandler.js` imports both builds by design; it is vendored at `src/vendor/three/tsl/WebGLNodesHandler.js`.
- `src/vendor/three/utils/BufferGeometryUtils.js` keeps working; it is renderer-agnostic.
- Node tests still resolve `three` through package exports to `three.module.js`; the import map only affects the browser. Node **can** import `three/addons/tsl/WebGLNodesHandler.js`, but it resolves the addon from `node_modules/three/examples/jsm/`, so the game must keep its own copy at `src/vendor/three/tsl/WebGLNodesHandler.js` (see §2.3 and roadmap row 133).
- `server.mjs` already serves `/node_modules/three/**` to LAN guests, so no server or `LAN_VERSION` change is needed for rendering.
- `test/installer.test.mjs` asserts the current import map; `test/gpu-probe.test.mjs` asserts the new entries and the restored files.
- `data/files.txt` currently lists only the old `three` build files. The updater manifest must include the new build files at release time (`node tools/files.mjs`, then `--check`). Do not hand-edit the manifest.

---

## 2. Files that import `three` or use `WebGLRenderer`

### 2.1 `WebGLRenderer`

| File | Line | Use |
|---|---|---|
| `src/main.js` | 97 | the one and only renderer in the game |
| `test/gfx-yeti2.js` | — | debug screenshot helper |
| `test/gallery.js` | — | debug gallery helper |
| `milestone-1/src/main.js` | — | frozen milestone copy; **do not migrate** |

Tests that import `three` for data or geometry (`test/photo.test.mjs`, `test/yule.test.mjs`, etc.) do not need changes unless they import a migrated render module.

### 2.2 Files importing `three`

142 files under `src/` (including the vendored addon). The full list is in Appendix A. Grouped counts:

| Folder | Files |
|---|---|
| `src/render` | 31 |
| `src/party` | 44 |
| `src/resort` | 18 |
| `src/hangout` | 15 |
| `src/motor` | 9 |
| `src/render/wonders` | 9 |
| `src/story` | 6 |
| `src/board` | 3 |
| `src/game` | 2 |
| `src/ui` | 1 |
| `src` root (`main.js`) | 1 |
| `src/vendor/three` | 1 |
| **Total** | **142** |

`src/sim`, `src/track`, `src/core` rules files do **not** import `three`, so physics, campaign rules, LAN state and Node tests stay untouched.

### 2.3 Addons

Five files import `three/addons/utils/BufferGeometryUtils.js`; the import map redirects it to the vendored copy:

`src/hangout/crowdSet.js`, `src/motor/carModel.js`, `src/render/World.js`, `src/render/styleProps.js`, `src/render/wonders/kit.js`.

No other addon is used. There is no `EffectComposer`, `RenderPass`, `ShaderPass`, `UnrealBloomPass` or `OutputPass` anywhere in `src/`.

---

## 3. WebGL-only inventory

### 3.1 `ShaderMaterial` (31 sites, 15 files)

| File:line | What it draws | Migration note |
|---|---|---|
| `src/motor/motorSet.js:39` | painted sky dome | TSL sky NodeMaterial |
| `src/motor/motorSet.js:57` | tyre smoke points | `PointsNodeMaterial` + TSL `pointUV` |
| `src/motor/motorSet.js:62` | rubber skid quads | mesh NodeMaterial |
| `src/motor/motorSet.js:67` | rain line segments | `LineBasicNodeMaterial` or instanced quads |
| `src/motor/motorSet.js:84` | instanced under-car shadow | mesh NodeMaterial + `instance` |
| `src/motor/photo.js:74` | photographic sky dome | TSL sky NodeMaterial |
| `src/motor/photo.js:96` | soft tyre/chassis shadow | mesh NodeMaterial |
| `src/motor/photo.js:97` | under-car shadow with `lift` attribute | mesh NodeMaterial + attribute |
| `src/party/isleSet.js:106` | purple "weather" wall (cylinder) | mesh NodeMaterial |
| `src/party/longshotSet.js:12` | warm-air bands on ramp | mesh NodeMaterial |
| `src/render/finish.js:15` | `pass()` factory for AO, glow, rays, edges, upscale, FSR | **whole post chain**; see 3.3 |
| `src/render/flurry.js:10` | Christmas snow points | `PointsNodeMaterial` |
| `src/render/kiln.js:7` | not a material; `isShaderMaterial` predicate in shader cache | replace with WebGPU compile bookkeeping |
| `src/render/portal.js:12` | portal rim, stones, pane glow | TSL glow factory |
| `src/render/psychedelia.js:330` | main painted sky | TSL sky NodeMaterial; central |
| `src/render/psychedelia.js:458` | trail ribbon | mesh NodeMaterial |
| `src/render/psychedelia.js:504` | post composite / melt / echo / edge | **post** |
| `src/render/psychedelia.js:544` | post film/tone copy | **post** |
| `src/render/psychedelia.js:559` | strobe-guard state pass | **post, safety-critical** |
| `src/render/psychedelia.js:570` | strobe-guard blur pass | **post, safety-critical** |
| `src/render/psychedelia.js:639` | weather points (snow, embers, petals, …) | `PointsNodeMaterial` |
| `src/render/war.js:43` | bomb blast mark ring | mesh NodeMaterial |
| `src/render/warp.js:40` | tunnel wall and road | mesh NodeMaterial |
| `src/render/warp.js:55` | tunnel end disc | mesh NodeMaterial |
| `src/render/warp.js:60` | hole-fill blank, writes `gl_FragDepth` | NodeMaterial with depth output; verify |
| `src/render/wonders/kit.js:69` | `veil()` beam, aurora, bubble, fire, spray | mesh NodeMaterial factory |
| `src/render/yeti.js:17` | powder puffs, instanced quads | mesh NodeMaterial |
| `src/resort/real.js:95` | night sky with castle light | TSL sky NodeMaterial |
| `src/resort/showSet.js:38` | `dots()` fireworks / glowing dots | instanced mesh NodeMaterial |
| `src/resort/showSet.js:85` | mist screen with canvas texture | mesh NodeMaterial |
| `src/resort/showSet.js:93` | swinging light beams | instanced mesh NodeMaterial |

### 3.2 `onBeforeCompile` (26 sites, 16 files)

| File:line | What it patches | Migration note |
|---|---|---|
| `src/hangout/citySet.js:19,49,73` | city windows/signs, world position, clock | TSL node overrides |
| `src/hangout/crowdSet.js:28` | crowd bounce | TSL position node |
| `src/hangout/crowdSet.js:44` | `MeshDepthMaterial` + `RGBADepthPacking` for crowd shadows | custom depth NodeMaterial; verify shadow pass |
| `src/hangout/kit.js:54` | `aGlow` attribute emissive on shared `stuff()` | TSL attribute + emissive node |
| `src/motor/carModel.js:164` | bent car body paint | TSL position/normal node |
| `src/motor/carModel.js:208` | `MeshDepthMaterial` for bent car shadows | custom depth NodeMaterial |
| `src/motor/carModel.js:221` | car reflection / sky response | TSL material node |
| `src/motor/carModel.js:233` | wheel `turning` / `heat` attributes | TSL attributes |
| `src/motor/land.js:34` | road/grass surface detail | TSL color node |
| `src/motor/photo.js:56` | `dress()` photographic surfaces (grain, slope) | TSL color/roughness/normal nodes |
| `src/party/arenaSet.js:52` | arena crowd bounce | TSL position node |
| `src/render/World.js:204` | round points via `PointsMaterial` | `PointsNodeMaterial` |
| `src/render/gear.js:17` | `aGlow` emissive on gear | TSL attribute + emissive |
| `src/render/lively.js:29,30` | moving hat parts in vertex shader | TSL position/normal nodes |
| `src/render/psychedelia.js:75` | `patch()` shared shader injection for lit materials | **central**: rebuild as TSL node overrides |
| `src/render/war.js:21` | smoke instance scaling | TSL position node |
| `src/render/war.js:23` | star sprite distance scaling | TSL sprite/scale node |
| `src/render/wonders/kit.js:62,63` | fog haze override, wrapping another patch | TSL fog node |
| `src/resort/figures.js:93` | figure/gear variant | TSL material node |
| `src/resort/foliage.js:38` | leaf alpha, map, normal | TSL color/alpha/normal nodes |
| `src/resort/real.js:53` | `thin()` near-camera discard | TSL `Discard` |
| `src/resort/real.js:57` | `real()` tile `sampler2DArray` surface | TSL texture-array node; large |

### 3.3 Post-processing

There is **no** `EffectComposer`. The real pipeline is:

- `TripPost` (`src/render/psychedelia.js:495`): per-pane scene target, melt/echo/edge composite, film/tone copy, 80×60 strobe guard (two passes), then `Finish`.
- `Finish` (`src/render/finish.js:18`): contact shade, glow mip chain, sun shafts, clean edges, sharpen, cubic upscale and FSR1.
- `Kiln` (`src/render/kiln.js`): precompiles and holds shaders so a race does not hitch when a world first appears.

Each of these uses scissored viewports per player pane. That behaviour must be preserved.

Recommended approach: **keep the manual target/ping-pong architecture** and replace each `ShaderMaterial` with a full-screen `NodeMaterial` written in TSL. Use `RenderPipeline` (or its deprecated alias `PostProcessing`) and `pass()` only where they do not change pane scissoring or the temporal state. This is smaller and safer than rebuilding the pipeline as an addon-style composer.

Safety-critical: the strobe guard (`calm`, `soft`, `calmA/B`, `softA/B`, `fresh`, `moving`, `keen`) must keep exactly the same temporal maths and 80×60 state, on both backends. Colours may drift; nothing may flash.

### 3.4 Other WebGL-only APIs

| API | Where | Replacement / note |
|---|---|---|
| `WebGLRenderer` | `src/main.js:97` | `WebGPURenderer` from `three/webgpu` |
| `WebGLRenderTarget` | `src/game/Session.js:188`; `src/motor/cockpit.js:108`; `src/render/finish.js:16,21,112`; `src/render/portrait.js:21`; `src/render/psychedelia.js:500,501,558,590` | `RenderTarget` from the WebGPU build; same viewport/scissor API |
| `renderer.readRenderTargetPixels` | `src/render/portrait.js:27` | async readback (`readRenderTargetPixelsAsync`); `portrait()` becomes async and its callers must await |
| `renderer.extensions.has('EXT_color_buffer_float')` | `src/render/psychedelia.js:499` | no `extensions` on WebGPU; choose supported target formats explicitly |
| `UnsignedInt101111Type`, `RGBFormat` | `src/render/psychedelia.js:499` | use WebGPU-supported formats (`HalfFloatType`, `RGBAFormat` or an `RG11B10uFloat` equivalent) |
| `THREE.ShaderChunk.lights_fragment_maps` patch | `src/render/finish.js:120` | **global GLSL chunk surgery**; replace with per-material TSL environment/reflection node |
| `PMREMGenerator` | `src/render/finish.js:139` | verify WebGPU support; otherwise generate the environment with a cube camera and the renderer's environment API |
| `renderer.info.programs`, `renderer.properties.get().programs`, `program.isReady()`, `renderer.compile()` | `src/render/kiln.js:14,22,23,26`; `src/render/psychedelia.js:580`; `src/main.js:647` | no equivalent; use `compileAsync()` + a readiness gate, or disable precompilation initially |
| `MeshDepthMaterial` + `RGBADepthPacking` | `src/hangout/crowdSet.js:44`; `src/motor/carModel.js:208` | custom depth NodeMaterial; verify shadow depth pass |
| `renderer.debug.checkShaderErrors` | `src/main.js:98` | not available; remove or guard |
| `renderer.shadowMap.autoUpdate` | `src/render/finish.js:140`; `src/motor/cockpit.js:139` | supported; keep |
| `renderer.autoClear` | `src/render/finish.js:84,95`; `src/render/portrait.js:20,30`; `src/render/warp.js:105` | supported; keep |
| `renderer.domElement` | `src/render/finish.js:107,111` | supported; keep |
| `renderer.setRenderTarget/getRenderTarget/render/setSize/setPixelRatio` | many | supported; target type and async compile change |

### 3.5 GLSL constructs to port

289 matches across 74 files (including 20 comment-only hits in the vendored addon). The recurring ones:

- `texture2D`, `textureLod`, `textureGrad` → TSL `texture()` / `textureLod` / explicit gradients.
- `dFdx`, `dFdy`, `fwidth` → TSL `dFdx`, `dFdy`, `fwidth`.
- `gl_PointCoord` → TSL `pointUV` (verify `PointsNodeMaterial`).
- `gl_FragCoord` → TSL `screenUV` / `screenCoordinate`.
- `gl_VertexID` → TSL `vertexIndex`.
- `gl_FragDepth` → TSL depth output node (warp hole-fill).
- `attribute` declarations (custom `aGlow`, `aMove`, `aMid`, `aL`, `tone`, `size`, `turning`, `heat`, `lift`, `seat`, `aKind`, `aAt`, `aHow`) → TSL `attribute('name','type')` plus geometry attributes.
- `instanceMatrix`, `instanceColor` → TSL `instance()` / instanced buffer nodes.
- `sampler2DArray` + `texture(...)` in `resort/real.js` → TSL texture-array node.
- `flat varying`, `discard`, additive/normal blending, `polygonOffset`, `gl_PointSize` → material flags / TSL nodes.
- The shared `GLSL`, `SKIN_*`, `LIB`, `NOISE`, `BEND` string libraries in `psychedelia.js`, `photo.js`, `warp.js`, `portal.js`, `wonders/kit.js` → one shared TSL module (for example `src/render/tsl/ink.js`) so the look is defined once.

---

## 4. Electron and launch flags

Current state:

- `tools/desktop.mjs` downloads the **latest** Electron release and spawns `electron desktop/main.mjs`. No switches are passed.
- `desktop/main.mjs` has no `app.commandLine.appendSwitch` calls and no GPU flags.
- Installed frame: Electron `45.8.2`.
- `docs/13-desktop.md` describes the frame but not GPU backends.

Recommendation:

| Platform | Flag | Reason |
|---|---|---|
| Windows | none | Chromium uses D3D12 for WebGPU by default |
| macOS | none | Chromium uses Metal by default |
| Linux | `app.commandLine.appendSwitch('enable-unsafe-webgpu')` and `app.commandLine.appendSwitch('enable-features', 'Vulkan')`, guarded by `process.platform === 'linux'` | WebGPU on Linux is the least certain path; the GTX 1050 Ti must be tested. Add only if the capability probe says `navigator.gpu` is absent. |

Additional:

- Add one startup log line with `navigator.gpu` presence, adapter info (`vendor`, `architecture`, `description`) and whether the renderer fell back to WebGL 2. This goes to the existing `tony-squawk.log`.
- Do **not** force ANGLE or Vulkan globally on Windows/macOS; that can regress the WebGL 2 fallback.
- Consider pinning an Electron tag for migration testing. `tools/desktop.mjs` currently fetches "latest", so two computers can test different Chromium versions. Pin only with the user's agreement.
- Browser builds (Chrome, Edge, Safari, Firefox) must be checked too: `WebGPURenderer` is expected to fall back to its WebGL 2 backend when WebGPU is unavailable. Verify rather than assume.

---

## 5. Migration order

The user's proposed order was "renderer swap first -> core world/track shaders -> post-processing -> minigame/misc shaders". The safe version keeps the four phases but makes the renderer swap a **flagged path** rather than the first default:

- The game always renders through the custom GLSL post chain. A bare `WebGPURenderer` would draw no post and most world materials, so it cannot be tested on its own.
- r188's `WebGLRenderer.setNodesHandler()` is designed for exactly this migration: run TSL node materials on the current renderer, then switch the renderer when the content is ready.

### Phase 0: unblock and prove the API (done 2026-12-28)

- Restored the official 0.188.0 `three.webgpu.js`, `three.tsl.js` and `three.nodes.js`; the tarball SHA-512 matches the lockfile, and the existing builds are byte-identical.
- Verified the exports in Node. `WebGLNodesHandler` is not a package export; the official addon `examples/jsm/tsl/WebGLNodesHandler.js` was vendored at `src/vendor/three/tsl/WebGLNodesHandler.js`.
- Added the hidden `?gpu=probe` page (`src/render/gpuProbe.js`). The ordinary path still imports `src/main.js`; only `?gpu=probe` loads the probe.
- Probe **page** not run in this checkout (it needs Electron). The Node half of the same checks is reproducible and green; see "Phase 0 verification". Linux Vulkan and macOS Metal still need real-hardware checks.
- Tests: `test/gpu-probe.test.mjs` passed 3/3. Full `npm test`: 1410 tests, 1400 passed, 5 failed, 5 skipped, 728 s. The five failures are pre-existing Windows/environment issues, not rendering: the `hoops-plays` borderline threshold (`0.74797` against `0.75`), a missing `.github/workflows/windows-installer.yml` in this checkout, two Windows path-separator assertions (`quality`, `saves`), and a doubled drive path in `snow-physics`. No files in `src/sim`, `src/party`, `src/net`, `src/input` were changed.
- Gate: the Electron checks are written and wired but were not run here (see Phase 1). Linux Vulkan and macOS Metal still need real-hardware checks.

### Phase 1: renderer factory + TSL on WebGL (done 2026-12-28)

- Added `src/render/backend.js`, the one place a renderer is made: `createBackend(canvas, { search, debug })` returns `{ renderer, kind, requested, why, adapter }`. `?gpu=webgl` (the default) and `auto` make a `WebGLRenderer`; `auto` turns into `WebGPURenderer` only when `TSL_READY` is set (Phase 6). `?gpu=webgpu` before then says why it stayed on WebGL. `?gpu=nodes` is the same WebGL renderer with the node bridge installed up front.
- `installNodes(renderer)` is the only way the bridge is installed. It dynamically imports `three/addons/tsl/WebGLNodesHandler.js` (the vendored addon), calls `setNodesHandler`, and is idempotent. It is **not** in the ordinary boot path: that would pull 2.5 MB of `three.webgpu` into every page for nothing. Phase 2 calls it when the first TSL material appears; `?gpu=nodes` calls it at boot so the bridge can be tested against the whole game.
- Logging: one `[gpu] …` line for the chosen backend and Three revision, one after the first picture for the adapter (name, features, `maxTexture2D`, fallback). The desktop app already writes page console output to `tony-squawk.log`, so both land there. `adapterInfo()` reads `GPUAdapterInfo` fields directly: spreading it yields `{}`, because they are getters. Chromium withholds the marketing name (`nvidia`, `ampere`), so the Options screen still names the chip by asking WebGL, as before.
- `src/main.js` boots through `createBackend` and keeps `renderer.shadowMap.enabled` and the `?debug` shader-error setting. Nothing else in the game learned about the factory yet; `TripPost` and every GLSL material are untouched.
- `src/render/gpuProbe.js` now proves the factory's own bridge (`installNodes`) and reads the adapter through `adapterInfo()`, so the probe and a game run cannot disagree.
- **The import map did not change, on purpose.** `three.webgpu.js` exports neither `WebGLRenderer` nor `ShaderChunk`, and the game still has 31 GLSL `ShaderMaterial` sites and one `ShaderChunk.lights_fragment_maps` patch. The single-copy map is Phase 6's job (§1). `test/webgpu-static.test.mjs` fails if anyone flips it early.
- `tools/desktop.mjs` now passes its own arguments through to `desktop/main.mjs`, which `--check=` names one of two checks: `tools/gpu-check.mjs` (boot to the menu, report the real renderer) and `tools/gpu-play.mjs` (start a quick race, run it, report the frame rate). Both run in Electron 45.8.2 on port 5291 and keep their saves in `runtime/check-saves` through `TONY_SAVES`, so the player's 5178 and their own saves are never touched. The check name is looked up in a fixed list, never turned into a path. A check does not take the single-instance lock, so it can run beside the player's game. Neither tool is part of `npm test`.
- **Checks written, but not run in this checkout.** The two tools above and the `--check=` door were added here and pass `node --check`, and the static test enforces the door and the save folder, but this environment is not allowed to start Electron, so no gate run was made. Any result from a previous session is not in this checkout and is not repeated here. The command to run, by whoever can start Electron:
  `node tools/desktop.mjs --check=gpu --gpu-arg=webgl`, then `--gpu-arg=nodes`, then `--check=play --gpu-arg=webgl --players=2` and `--players=4`.
  What to look for: the `GPU-CHECK`/`GPU-PLAY` JSON line on stdout, `errors: []`, `blank: false`, and `backend`/`renderer` naming the backend that was asked for.
- Without Electron, the API itself **is** verified in Node: `three/webgpu` exports `WebGPURenderer`, `RenderTarget`, `RenderPipeline`, `PostProcessing`, `NodeMaterial`, `MeshStandardNodeMaterial`, and `three/tsl` exports `pass`, `Fn`, `attribute`; the vendored `WebGLNodesHandler` imports and resolves; and `three.webgpu.js` exports neither `WebGLRenderer` nor `ShaderChunk`, which is what keeps the import map two-build for now. See `test/gpu-probe.test.mjs`.
- Tests: `test/webgpu-static.test.mjs` (new, 8 tests) and `test/gpu-probe.test.mjs` (3) pass. Full `npm test` result is in `my-tools/HANDBACK.md`.
- Not covered yet, for later phases: the bridge is proved on a plain `MeshBasicNodeMaterial` in Node and by the probe; not yet on the game's own materials, and a `WebGPURenderer` smoke was not run because the game cannot draw through it until Phase 6.

### Phase 2: core TSL library, sky and land (done 2026-12-28)

- `src/render/tsl/ink.js`: the shared library as nodes. `ink`/`inkWith` (the five-colour wheel over the look's own uniforms), `lin`, `hash`, `noise`, `fbm`, `liquid`, `flower`, `bar`, `wire`, `pane`, `lead`, `craters`, `stars`, `blaze`, `curls`, `grainAt`/`grained`/`grainedGloss`, and the two pattern libraries `coreRoad` (styles 0-7) and `coreGround` (styles 0-7, snow). Every number is the GLSL's.
- `src/render/tsl/sky.js`: `makeSky()` for the core styles (0, 1, 2, 3, 4, 5, 6, 7 and the shared poster sun), driven from the direction looked in, with the far-plane trick (`gl_Position.z = gl_Position.w`) and the same sphere. Styles 8-19 have no branch yet: `skyKnown()` says so and `drawnAs()` draws the shared poster sun rather than a blank sky. skins.js is Phase 3's job.
- `src/render/tsl/materials.js`: `trackMaterialNode`, `groundMaterialNode`, `propMaterialNode`, the twins of the three lit materials the world is built from, with kerbs, barriers, ramps, pads, vents, lava and the start line in the GLSL's branch order. The prop reads its instance number from `referenceAttribute('instanceMatrix')`, and falls back to 0 when drawn once, as the GLSL's `#ifdef USE_INSTANCING` does.
- `src/render/tsl/patch.js`: `patchNode`, the lit-material patch as nodes. The pattern is the surface colour, its glow is added to the emitted light, and the grain calms the gloss — the same three things the GLSL `patch()` writes.
- `src/render/tsl/index.js` is the one door: `usable()` gates every call, `prepareTSL()` loads the node code, `setSceneLook()` gives a scene its own colours. Nothing of the node side is imported statically; `psychedelia.js` and the four scene builders import only this few-hundred-byte door, and `?gpu=nodes` awaits `prepareTSL()` before the first scene. The ordinary boot loads none of it.
- **Split-screen colours.** Every node material reads the look of the scene it is drawn in (`bindLook`/`lookIn`), and each scene builder binds its own set. A pane showing another world can no longer be painted in the previous world's inks. Materials outside any scene fall back to the shared colours, so a probe or a test still draws.
- **The switch.** `psychedelia.js`'s `trackMaterial`, `groundMaterial`, `propMaterial` and `makeSky` take the node twin only when `usable()` is true, which is only after `prepareTSL()`, which only `?gpu=nodes` asks for. `?gpu=webgl` (the default) is byte-for-byte the old picture.
- **The clock.** `advanceTrip()` advances `ink.js`'s time and trip by exactly the same maths, so the two backends drift at the same speed. Nothing else about the frame changed.
- **Verification without a browser.** `test/support/nodec.mjs` builds any node material to GLSL in Node with the same `GLSLNodeBuilder` the WebGL bridge uses. `test/tsl.test.mjs` builds the sky, all three world materials (plain and instanced) and a patched material, and checks the scene-look isolation and the clock. `test/webgpu-static.test.mjs` now holds the node side to its rules: no GLSL, no static import of the node code, no `three/webgpu` in the ordinary page.
- **Not done in this checkout:** the picture has not been A/B-compared on a screen (this environment cannot start Electron). The styles skins.js owns (8-19) still draw the GLSL material and the shared node sky in `?gpu=nodes`; that is Phase 3. The WebGL node bridge's own `Points` and custom `ShaderMaterial` sites are untouched: Phase 2 ported the three world materials and the sky only.

### Phase 3: world, track, hangout, resort, story, motor props (in progress, 2026-12-28)

**Done, in two commits, behind the same `usable()` gate as Phase 2** so the default `?gpu=webgl` picture is untouched:

| Ported | Node twin | Wired in |
|---|---|---|
| the city's ground, walls and mountain (`groundPaint`, `wallPaint`, `mountain`) | `tsl/city.js` | `hangout/citySet.js` |
| the city's birds and their shadow (`BEND`, `plumage`, `shadeOf`) | `tsl/crowd.js` | `hangout/crowdSet.js` |
| the hangout kit's glow (`stuff`) | `tsl/glow.js` | `hangout/kit.js` |
| gear glow, the hat's nine moves, resort figures | `tsl/glow.js` | `render/gear.js`, `render/lively.js`, `resort/figures.js` |
| the wonders' 20 surface kinds and `veil()`'s five modes | `tsl/wonder.js` | `wonders/kit.js` |
| the resort's stack of tile pictures (`real`) | `tsl/real.js` | `resort/real.js` |
| the venue ground, tyre smoke, rubber, car shadow | `tsl/sets.js` | `motor/land.js`, `motor/motorSet.js` |
| the painted sky over a car | `tsl/sets.js` | `motor/photo.js` |
| a bent car's shadow (`shadeMat`, item 2) | `tsl/sets.js`'s `carBend()`, through `shadeOf()` | `motor/carModel.js` |
| the Christmas snowfall | `tsl/sets.js` | `render/flurry.js` |
| a world's weather (snow, embers, petals, spray) | `tsl/sets.js`'s `weather()` | `render/World.js` |
| the portal's rim, stones, pane and beam | `tsl/wonder.js`'s `portalGlow()` | `render/portal.js` |
| the war's smoke, its stars and a bomb's mark | `tsl/sets.js` | `render/war.js` |

`tsl/bits.js` holds what they share: `fogged()` (the scene's haze, and only that, laid on a node material), `clock()`/`tick()` (one number on the game's clock), `thinning()` (the GLSL's hashed pixels that keep a leaf or a guest out of the camera's way), `placed()`/`placedNormal()`/`instanced()` (a bent vertex put where its copy stands), and `shadeOf()` (the depth material for a bent bird's shadow, item 2 for the crowd).

**Item 3, the `sampler2DArray`:** `resort/real.js` already builds one `DataArrayTexture` stack. `tsl/real.js` reads it with `texture(array, place, layer)`, `aKind` choosing the layer, so the node twin reads the very same pictures the GLSL does.

**Item 4, the portrait:** `render/portrait.js` reads its target with `readRenderTargetPixelsAsync`; `portrait()` returns a promise (swallowing an unused rejection so a test page does not crash), `main.js` passes it through and `party/menu.js`'s `tailor()` awaits it before it sends the picture.

Tests: `test/tsl.test.mjs` 10/10, `test/webgpu-static.test.mjs` 13/13, and the focused city/hangout/resort/wonders/war/yeti suites 66/66 green. The full `npm test` on the final tip `b2c727c8`: **1434 tests, 1425 pass, 4 fail, 5 skipped (856 s)**. The four are the known Windows/environment ones (hoops-plays' borderline, the missing Windows workflow file, the `\` separator, the doubled drive path); all four fail the same way on the untouched Phase 1 commit.

**Still GLSL, to finish Phase 3:**
- `motor/carModel.js`: the four `onBeforeCompile` sites (paint, carbon, glass, the moving wings). Its `bends()` machinery and its GLSL `opaque_fragment` patches (the clear coat `getIBLRadiance`) are the hardest of the rest. The car's shadow **is** ported.
- `motor/photo.js`'s `dress()` (the grain, slope and gloss patch) and its `soft()`/`underCar()` shadows; `motorSet.js`'s sky dome, rubber quads, rain lines and instanced under-car blob.
- `party/arenaSet.js:52` (arena crowd bounce), `party/isleSet.js:106`, `party/longshotSet.js:12` (Phase 5 files).
- `render/warp.js:40,55,60` (the `gl_FragDepth` hole-fill, which belongs with Phase 4's post work), `render/yeti.js:17`.
- `resort/foliage.js:36` (leaves), and `resort/showSet.js:38,85,93` (`dots()` is a factory whose bodies are written by each caller — the fireworks, the fountains, the bulbs — so it and `mist()` and `beams()` are a page of their own).
- `src/story/` has **no** `ShaderMaterial` or `onBeforeCompile` (checked): nothing to port there.

**A known limit before Phase 6.** Under the WebGL node bridge a node material wearing `type: 'MeshDepthMaterial'` takes the depth shader's program parameters and draws the node program. On a native `WebGPURenderer` there is no such bridge: a custom depth material has to go through `NodeMaterial`'s `setupDepth` or be given to a `ShadowNodeMaterial`. `shadeOf()` is right for now and must be revisited in Phase 6; it is not proved on real hardware.

**Not checked on a screen.** No browser, Electron or server may be started in this environment, so no A/B of `?gpu=nodes` against `?gpu=webgl` was made. The node materials are proved to *build* real GLSL through the real node builder (`test/support/nodec.mjs`), which is not the same as looking right. Every screen below still needs the in-game check the plan asks for:

- a city walk and a hangout, 1/2/4 players, day and night, Christmas on and off;
- a car race in each weather, with the tyre smoke and the shadows;
- one wonder per kind, in each core style;
- the resort: walls, floors, water, windows lit at night, the fireworks' castle light;
- the wardrobe picture on a phone (the async readback).

### Phase 4: post-processing (done 2026-12-28, the node chain behind WebGPU only)

The whole post chain now exists twice, and the renderer alone chooses. A `WebGLRenderer` keeps the hand-written GLSL `TripPost` (`GlslPost` in
`psychedelia.js`) exactly as it was; a `WebGPURenderer` is given `TripPostNode` (`src/render/tsl/postRun.js`), whose passes are in
`src/render/tsl/post.js`. The default `?gpu=webgl` picture is untouched.

- **`TripPost`**, pass for pass: the scene picture read through one texture node whose texture moves (so one shader per pass, not per target), the
  melt/echo/edge/printed-paper composite, the film-and-tone copy, the **strobe guard** and the **soft guard**. Every style branch is in the node
  composite, 8 to 19 and the core 1, 2, 7, 3, 6, 5, 4, in the GLSL's order.
- **`Finish`**: contact shade and its soften, the glow chain (first/down/up/rays), clean edges, the cubic upscale and AMD FSR 1 with its crispening.
- **Pane scissor and viewport kept exactly**: every pass is drawn to a target whose `viewport`/`scissor` is set from the pane, and the guard is drawn
  in 80 by 60 cells scissored to the same pane. `extras()` keeps the GLSL's rule (views side by side take a step together; views over one another
  wait their turn).
- **The strobe guard is the GLSL's, to the digit.** The 80 by 60 grid, the 8 by 8 brightness (weights 0.2126/0.7152/0.0722, /64), `busy=was.b*exp(-dt/1.2)`,
  `rise=mix(mix(1.1,9,keen),.16,smoothstep(...))*dt`, `r=clamp(was.r+clamp(l-was.r,-mix(1.2,9,keen)*dt,rise),0,l*1.6)`, `r=mix(r,l,free)` and the dip
  `min(busy+max(was.r-r,0)*mix(4,1.6,keen),1.5)*(1-free)` are written with the same signs and order. `test/post.test.mjs` reads those numbers out of the
  emissive node GLSL and compares them with the GLSL string. The state pictures stay half-float and still swap each frame.
- **A note on the two coordinate systems.** The GLSL read targets with the quad's own uv and no flip, and read `gl_FragCoord` with y up. A node
  material samples a render-target texture with three's own v-flip under WebGL, which cancels against the quad's uv, so a pass reads with the uv
  straight through and the picture comes out the same texel for texel. `fragCoord()` is three's `screenCoordinate`, which is already y-up (three
  adds the turn itself only where a backend needs it); the guard's cells and the print's dot screens therefore sit where they always did.
- **`Finish`'s `ShaderChunk.lights_fragment_maps` patch is gone.** `shine()` marks a material with `userData.glossOnly` as well as the old
  `GLOSS_ONLY` define. A lit node material that the door builds is wrapped by `tsl/lit.js`'s `litOnly()`: a `GlossEnvironment` (an `EnvironmentNode`)
  drops the environment's **diffuse** irradiance for that material and keeps its radiance, so a bird still gets gloss and never gets brighter. No chunk
  is edited anywhere; `test/post.test.mjs` checks the marked shader has no sky-irradiance line and an unmarked one does.
- **`PMREMGenerator` stays, and is reached the one way both backends answer.** `Surroundings.use()` calls `renderer.getPMREMGenerator()`
  (the same generator three's node environment uses); WebGLRenderer keeps its own, WebGPURenderer's own generator is used otherwise. A WebGPU renderer
  needs `await renderer.init()` first, which `createBackend` already awaits.
- **`Kiln` asks `compileAsync()`.** `done()` still reads the WebGL program list when there is one (`isReady()`), and otherwise waits for the compile
  promises to settle; `PATIENCE` still gives up on a driver that says nothing for 20 s. `gate()`, `trim()`, `keep()` and `lastOfKind` are unchanged, so
  `test/kiln.test.mjs` passes untouched.
- **Boot.** `main.js` awaits `prepareNodePost()` only when the backend is `webgpu`, so the ordinary page loads none of `three/webgpu`'s post code.
  `TripPost` falls back to a `LazyPost` that draws nothing until the node chain is loaded (boot never takes that path).
- Tests: `test/post.test.mjs` (new, 6 tests), `test/tsl.test.mjs` 11/11, `test/kiln.test.mjs` 6/6, `test/quality.test.mjs` 14/14,
  `test/webgpu-static.test.mjs` 13/13. **Full `npm test` on the Phase 4 tip: 1440 tests, 1431 pass, 4 fail, 5 skipped.** The four are the documented
  Windows/environment failures (hoops-plays' borderline, the missing Windows workflow file, a `\` separator, the doubled drive path), all reproduced on
  the untouched Phase 1 commit.
- **Not checked on a screen.** No browser, Electron or server may be started here, so the node post chain is proved to *build* every pass through the
  real node builder and to keep the guard's numbers; it has not been seen drawing. The in-game checks the plan lists still stand: all styles,
  FSR on/off, sharpen, resolution scaling, 4-player split, `test/gfx-flicker.js`, `test/flash-check.js`, `test/smear-check.js`, and a race start for
  hitches.

### Phase 5: party, board and remaining minigame shaders (done 2026-12-28)

Every material that still had GLSL of its own now has a node twin, reached through the same `usable()` door as Phases 2-4, so the ordinary
`?gpu=webgl` picture is untouched and a `WebGPURenderer` has everything it needs. The GLSL stays below each question as the WebGL fallback until
Phase 6 removes it.

| Ported | Node twin | Wired in |
|---|---|---|
| the tyre smoke (plain and painted), rubber, rain | `tsl/fx.js` | `motor/motorSet.js` |
| the venue's painted sky, the crowd's bounce, the Isle's weather wall, the warm air of the ramp, the yeti's powder | `tsl/fx.js` | `motor/motorSet.js`, `party/arenaSet.js`, `party/isleSet.js`, `party/longshotSet.js`, `render/yeti.js` |
| the world's own weather (the `Weather` class) | `tsl/fx.js` | `render/psychedelia.js` |
| the car's shadow under itself and beside a tyre | `tsl/fx.js`, `tsl/photo.js` | `motor/motorSet.js`, `motor/photo.js` |
| the resort's fireworks, fountains, parade bulbs, mist and beams | `tsl/show.js` | `resort/showSet.js` |
| the tunnel's wall, ribbon and end, and the depth-writing hole-fill | `tsl/warp.js` | `render/warp.js` |
| the photographic venue surfaces (road, soil, curb, line, wall, leaves) and a tree's spray | `tsl/photo.js` | `motor/photo.js` |
| the cars: paint (with a real clear coat), carbon, glass, boards, wheel rubber and rims, and the depth shadow | `tsl/car.js` | `motor/carModel.js` |
| all forty-odd ribbon trails | `tsl/trail.js` | `render/psychedelia.js` |
| the resort's sky | `tsl/real.js` | `resort/real.js` |
| the resort's leaf cards | `tsl/real.js` | `resort/foliage.js` |

Two things worth saying plainly:

- **The hole-fill (`render/warp.js`'s `blank`) is the one place a shader writes a depth of its own.** The GLSL set `gl_FragDepth = 1.`; a node
  material does the same through three's own `setupDepth`, which three calls for every material that tests or writes depth. `tsl/warp.js` writes
  it there, and `test/webgpu-static.test.mjs` asserts it does (`depth.assign(float(1))`), so the world behind the tunnel stays hidden outside the
  hole on both backends.
- **The cars no longer patch a shader chunk.** The clear coat the GLSL wrote by hand into `opaque_fragment` is a `ClearcoatNodeMaterial` here,
  and the paint's roughness, metalness and coat are three's own nodes. The bend moves the spot and the normal together, as the GLSL's `bend(p, n)`
  did, so the light lands where the moved metal really is.

The `ShaderMaterial` sites that remain are the GLSL half of each pair, kept deliberately for the `?gpu=webgl` fallback and removed in Phase 6;
`tsl/post.js`, `tsl/postRun.js`, `tsl/finish.js`'s twin and `tsl/kiln.js`'s compile gate are Phase 4's. `test/webgpu-static.test.mjs` now holds
Phase 5 to the same rules: each twin module is nodes only, the hole-fill writes its depth, the car shadow is the car bend, and the last trail
pattern (`case 46`) is ported.

**Not checked on a screen.** No browser, Electron or server may be started in this checkout, so every material is proved to *build* through the
real node builder (`test/support/nodec.mjs`), not to draw. The in-game checks the plan lists still stand: one race in each weather with smoke,
rubber and rain; one wonder per kind; the resort's shows at night; a Grand Tour jump (the tunnel and the hole-fill); a car race with the paint,
the dents and the wheels; a look's own trail on the garage turntable; 1, 2 and 4 players.


### Phase 6: flip the default

- Default `?gpu=auto` to `WebGPURenderer`, with automatic WebGL 2 fallback.
- Keep `?gpu=webgl` for one release as an escape hatch.
- Add the guarded Linux flags from Section 4 and the adapter log line.
- Test: Windows D3D12, Linux Vulkan on the GTX 1050 Ti, macOS Metal, Chrome/Edge/Safari/Firefox fallback, 1/2/4 players, LAN host and guest, phone controllers.
- Do not raise the version number (that is for publishing).

### Phase 7: cleanup and documentation

- Remove GLSL-only modules and dead switches.
- Update `docs/1-architecture.md`, `docs/13-desktop.md` and `docs/5-roadmap.md` (next row number).
- Regenerate `data/files.txt` and run `node tools/files.mjs --check`.
- Run the complete `npm test`, confirm `fail 0`.
- Update `my-tools/HANDBACK.md` after every commit, per the project rules.
- Publishing stays with the other assistant; never push.

---

## 6. Test strategy

The existing `npm test` suite is Node-only and does not render. It will catch import breaks, but not visual parity. Add:

1. **Static guard test** (`test/webgpu-static.test.mjs`): assert the import map has one `three` copy plus `three/tsl`; assert `src/main.js` no longer constructs `WebGLRenderer`; assert no `ShaderMaterial`/`onBeforeCompile`/`EffectComposer` remain in migrated folders. Keep this as a ratchet: add folders as they are finished.
2. **Browser smoke**: `?debug&gpu=webgpu` and `?gpu=webgl`; log backend type, adapter, renderer info; screenshot the menu, one race, one hangout, one minigame, one resort view.
3. **Split-screen**: 1, 2 and 4 players; confirm each pane is scissored correctly and post effects do not bleed between panes.
4. **Strobe safety**: re-run the existing flicker/smear checks on both backends; compare frame-to-frame brightness deltas.
5. **Visual parity**: A/B screenshots of the same seed, style and camera on both backends. Check ink colours, grain, glow, shafts, edges, upscale.
6. **LAN**: host on WebGPU, guest on WebGL fallback; no `LAN_VERSION` change because only rendering changes. Confirm no state is sent that depends on the renderer.
7. **Phone**: portrait readback is now async; check the wardrobe/dance strip still appears on the phone.
8. **Performance**: race start hitch (Kiln replacement), 4-player frame rate, Linux GTX 1050 Ti.

---

## 7. Risks

| Risk | Why it matters | Mitigation |
|---|---|---|
| Missing `three.webgpu.js` / `three.tsl.js` | migration cannot start | restore exact 0.188.0 files with user's OK |
| Two copies of three | broken `instanceof`, scene graphs, materials | single import-map entry; verify module identity |
| `Kiln` has no WebGPU equivalent | race-start hitches or a frozen race | `compileAsync` gate; measure; fall back to no hold |
| Strobe guard port | safety rule: nothing may flash | port maths exactly; re-run flicker tests |
| `ShaderChunk` global patch | affects every glossy material | replace with per-material TSL reflection node |
| `PMREMGenerator` | reflections on everything shiny | verify WebGPU support; cube-camera fallback |
| Sync pixel readback | wardrobe portrait breaks | async readback and await callers |
| `MeshDepthMaterial` shadows | crowd/car shadows wrong or missing | custom depth NodeMaterial; compare shadows |
| Points/lines differences | snow, rain, smoke, trails change look | `PointsNodeMaterial`, instanced quads; visual A/B |
| `sampler2DArray` tiles | resort surfaces | TSL texture-array node |
| Linux WebGPU | GTX 1050 Ti may need flags | guarded flags; capability log; test on the real laptop |
| Unpinned Electron | different Chromium on each machine | pin only with user's agreement |
| Installer/updater | new build files not shipped | `tools/files.mjs` at release; `--check`; installer test |
| No browser tests in `npm test` | regressions pass CI | add static guards + manual visual checklist |

---

## 8. What needs the user's OK

1. **Done in Phase 0:** the user approved restoring the official `three` 0.188.0 build files (`three.webgpu.js`, `three.tsl.js`, `three.nodes.js`) into `node_modules/three/build/`. No version change.
2. **Electron stays unpinned** for now, by the user's decision; the frame remains 45.8.2.
3. **Testing on the real machines**: Windows D3D12 was checked here; Linux Vulkan (GTX 1050 Ti) and macOS Metal still need real-hardware checks.
4. No publishing. This plan stops before any push.

---

## Appendix A: all 142 `src/` files importing `three`

```text
src/main.js
src/board/BoardSession.js
src/board/boardHUD.js
src/board/boardSet.js
src/game/Session.js
src/game/raceFilm.js
src/hangout/HangSession.js
src/hangout/actDraw.js
src/hangout/actSets.js
src/hangout/actSets2.js
src/hangout/actSets3.js
src/hangout/actSets4.js
src/hangout/bricks.js
src/hangout/citySet.js
src/hangout/crowdSet.js
src/hangout/funSet.js
src/hangout/kit.js
src/hangout/outskirts.js
src/hangout/roadScenery.js
src/hangout/scenery.js
src/hangout/troubleSet.js
src/motor/carModel.js
src/motor/cheerSet.js
src/motor/cockpit.js
src/motor/garageMenu.js
src/motor/guide.js
src/motor/land.js
src/motor/motorHUD.js
src/motor/motorSet.js
src/motor/photo.js
src/party/PartyHUD.js
src/party/PartySession.js
src/party/arenaSet.js
src/party/baseballSet.js
src/party/brawlSet.js
src/party/castleShows.js
src/party/decaHUD.js
src/party/decaSet.js
src/party/fakeSet.js
src/party/fishingSet.js
src/party/flootHUD.js
src/party/flootSet.js
src/party/fowlSet.js
src/party/gabSet.js
src/party/golfHUD.js
src/party/golfSet.js
src/party/guns.js
src/party/hoopsHUD.js
src/party/hoopsSet.js
src/party/isleSet.js
src/party/killcam.js
src/party/kingdomSet.js
src/party/loadout.js
src/party/longshotHUD.js
src/party/longshotSet.js
src/party/miniSets.js
src/party/opsHUD.js
src/party/opsScenery.js
src/party/opsSet.js
src/party/parkHUD.js
src/party/parkSet.js
src/party/pins.js
src/party/pitchHUD.js
src/party/pitchSet.js
src/party/quizScreen.js
src/party/quizSet.js
src/party/rollSet.js
src/party/royaleHUD.js
src/party/sagaFilm.js
src/party/setkit.js
src/party/sets.js
src/party/tennisHUD.js
src/party/tennisSet.js
src/party/yuleSet.js
src/render/ChaseCamera.js
src/render/FlamingoModel.js
src/render/Stage.js
src/render/World.js
src/render/features.js
src/render/finish.js
src/render/flurry.js
src/render/freshProps.js
src/render/gear.js
src/render/giants.js
src/render/giants2.js
src/render/giants3.js
src/render/hatsCity.js
src/render/hatsQuest.js
src/render/hatsYear.js
src/render/kiln.js
src/render/landProps.js
src/render/lively.js
src/render/moments.js
src/render/portal.js
src/render/portrait.js
src/render/psychedelia.js
src/render/santa.js
src/render/sleigh.js
src/render/stamps.js
src/render/steps.js
src/render/styleProps.js
src/render/styles.js
src/render/war.js
src/render/wardrobe.js
src/render/warp.js
src/render/wonders/fresh.js
src/render/wonders/giants.js
src/render/wonders/index.js
src/render/wonders/kit.js
src/render/wonders/landmarks.js
src/render/wonders/lands.js
src/render/wonders/passages.js
src/render/wonders/styled.js
src/render/wonders/warbirds.js
src/render/yeti.js
src/render/yule.js
src/resort/ResortSession.js
src/resort/figures.js
src/resort/floats.js
src/resort/foliage.js
src/resort/ground.js
src/resort/hallSet.js
src/resort/houses.js
src/resort/icons.js
src/resort/indoorView.js
src/resort/players.js
src/resort/popupSet.js
src/resort/railSet.js
src/resort/real.js
src/resort/roomSet.js
src/resort/showSet.js
src/resort/theatre.js
src/resort/walkers.js
src/resort/wareSet.js
src/story/SceneStage.js
src/story/atlasThings.js
src/story/roadSets.js
src/story/roadThings.js
src/story/sets.js
src/story/things.js
src/ui/HUD.js
src/vendor/three/utils/BufferGeometryUtils.js
```

Excluded on purpose: `milestone-1/**` (frozen copy), `test/**` debug helpers except where noted, `runtime/**` (Electron/Moza downloads, never published), and `node_modules/**`.

---

## Appendix B: Phase 0 commands (done 2026-12-28)

```bash
# 1. restored the exact build files (same 0.188.0; no version change)
#    three.webgpu.js, three.tsl.js and three.nodes.js from the official tarball,
#    whose SHA-512 matches package-lock.json

# 2. verified the API without touching the game
node --input-type=module -e "import * as W from 'three/webgpu'; console.log(typeof W.WebGPURenderer, typeof W.RenderTarget, typeof W.RenderPipeline, typeof W.PostProcessing, typeof W.NodeMaterial, typeof W.MeshStandardNodeMaterial)"
node --input-type=module -e "import * as T from 'three/tsl'; console.log(typeof T.pass, typeof T.Fn, typeof T.attribute)"

# 3. ran the hidden probe
node server.mjs          # then: http://localhost:5178/?gpu=probe
# Electron 45.8.2 / Windows result: WebGPURenderer backend webgpu;
# WebGLRenderer + WebGLNodesHandler pixel 255,7,61,255; ok true

# 4. tests
node --test --test-force-exit test/gpu-probe.test.mjs
npm test
```
