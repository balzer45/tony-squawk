// Shaders are the slowest part of opening a scene: a graphics chip or a driver needs up to seconds for each big one. A new scene hands all of its
// shaders over at once, the driver works on several at a time, and the first picture waits for them, so a race does not hitch when a world
// appears. What is drawn is exactly the same.
//
// WebGL asked this question through `info.programs` and `program.isReady()`. Neither exists on a WebGPURenderer, and the WebGL program list is
// only a side effect of the WebGL backend. So the question is asked once, in a way both renderers answer: `compileAsync()` hands a scene over
// and gives back a promise that settles when its shaders (or pipelines) are ready. A renderer with no `compileAsync` (a fake in a test) builds
// the shaders at once, as it always did. Nothing blocks: the promise is only asked when it settles, and a driver that has said nothing for
// twenty seconds is not waited for again, so a broken driver can never hold the race for ever.
import * as THREE from 'three';

const spare = new Set();
/** Three.js forgets the source of a hand-written shader when its last material goes, and would then build it again. So one material of each kind stays. */
export const lastOfKind = (m) => { if (!m.isShaderMaterial) return false; const k = `${m.vertexShader}\n${m.fragmentShader}`; if (spare.has(k)) return false; spare.add(k); return true; };

/** How long a driver may leave us waiting before it is not asked again. */
export const PATIENCE = 20000;

export class Kiln {
  /** most: how many shaders to keep. patient: whoever draws can wait for a picture, and looks at busy meanwhile. */
  constructor(r, most = 260) { this.r = r; this.most = most; this.held = new Map(); this.list = null; this.n = 0; this.turn = 0; this.ready = new WeakSet(); this.patient = false; this.busy = false; this.since = 0; this.step = 0; this.scene = null; this.cooking = 0; this.deaf = false; this.failed = new WeakSet(); }
  /** Hand one scene's shaders to the driver and do not wait for them. Returns whether there is anything to wait for: a renderer without an
   *  asynchronous compile builds them now, as the GLSL world always did, and there is nothing left to ask. */
  cook(scene, camera) {
    const c = this.r.compileAsync;
    if (typeof c !== 'function') { this.r.compile(scene, camera); return false; }
    if (this.failed.has(scene)) return false;   // already refused once: handing it over again would only build the same broken pipeline again
    // The pipelines that are here before this scene is handed over. Only the ones the compile adds belong to this scene, so one scene's broken
    // shader can never make another scene look refused. The keys are copied, because the renderer's list grows as the compile goes.
    const before = this.pipelines(), was = before ? new Set(before.keys()) : null;
    this.cooking++;
    // A refused compile must never hold a race: it is counted as arrived, and the picture is drawn with whatever the driver made of it.
    Promise.resolve(c.call(this.r, scene, camera)).catch(() => {}).then(() => { this.cooking--; }).finally(() => {
      // A compile that came back with a pipeline refused is remembered, so one broken shader cannot make the kiln hand that whole scene over on
      // every frame, and the picture flicker as the same pipelines are built and thrown away in the background. The scene keeps drawing with
      // what it has, and the driver's own error is reported once, by the driver. A compile that merely threw is asked again as before.
      if (this.refused(was)) this.failed.add(scene);
    });
    return true;
  }
  /** The render pipelines the renderer is holding, if it keeps them. A renderer that keeps none (WebGL, a fake) says so with null. */
  pipelines() { return this.r._pipelines?.caches ?? this.r.info?.pipelines ?? null; }
  /** Whether the compile left a render pipeline of its own in an error state: only the ones that were not there before it. Was: the pipelines
   *  handed in at the start of the compile, or null when the renderer keeps none, and then nothing is ever claimed refused. */
  refused(was) {
    const P = this.pipelines(); if (!P || !was) return false;
    for (const [k, v] of P) if (!was.has(k) && v?.error === true) return true;
    return false;
  }
  /** Holds on to whatever has been built since the last look. A renderer without a program list (a WebGPU one, a fake) has nothing to hold. */
  keep() {
    const L = this.r.info?.programs; if (!L) return; if (L !== this.list) { this.list = L; this.held.clear(); this.n = 0; }
    if (L.length === this.n) return; for (const p of L) if (!this.held.has(p)) { p.usedTimes++; this.held.set(p, this.turn); } this.n = L.length;
  }
  /** A new scene: whatever has not been used for the longest time makes room, if there are too many. Only a WebGL program list can give one back. */
  trim() {
    this.turn++; this.keep(); if (!this.r.properties) return;
    for (const p of this.held.keys()) if (p.usedTimes > 1) this.held.set(p, this.turn); const over = this.held.size - this.most; if (over <= 0) return;
    const old = [...this.held].filter(([p]) => p.usedTimes === 1).sort((a, b) => a[1] - b[1]).slice(0, over).map(([p]) => p); if (!old.length) return;
    // Only a material can give a shader back, so one that is made for it takes the old ones along.
    const m = new THREE.MeshBasicMaterial(), s = new THREE.Scene(), g = new THREE.BufferGeometry(); s.add(new THREE.Mesh(g, m)); this.r.compile(s, new THREE.Camera()); const has = this.r.properties.get(m).programs; if (!has) return; this.keep();
    for (const p of old) { has.set(`old${p.id}`, p); this.held.delete(p); } m.dispose(); g.dispose(); this.n = this.r.info.programs.length;
  }
  /** Whether the driver is done with everything. Asking does not hold anything up. On WebGL the program list says so (`isReady()`); on a
   *  renderer without one (WebGPU, a fake) the compile promises say so by settling. A driver that has once said nothing for twenty seconds is
   *  not waited for again. */
  done() {
    if (performance.now() - this.since > PATIENCE) { this.deaf = true; this.cooking = 0; }
    if (this.deaf) return true;
    for (const p of this.r.info?.programs ?? []) if (!p.isReady()) return false;
    return this.cooking === 0;
  }
  /** One look while waiting. True: go on and draw. */
  look() { if (!this.busy) return true; if (!this.done()) return false; this.busy = false; return true; }
  /** May this picture be drawn yet? steps(scene): what a scene needs, one list of things to hand over after another, each only when the one
   *  before is done. Nothing is ever built twice: a scene that has been waited for is drawn at once from then on. */
  gate(scenes, steps) {
    if (!this.patient) { this.keep(); return true; } const s = scenes.find((q) => !this.ready.has(q)); if (!s) { this.keep(); return true; }
    if (this.scene !== s) { this.trim(); this.scene = s; this.step = 0; this.since = performance.now(); this.todo = steps(s); this.busy = false; }
    if (!this.look()) return false;
    while (this.step < this.todo.length) { this.since = performance.now(); this.todo[this.step++](); if (!this.done()) { this.busy = true; return false; } }
    this.ready.add(s); this.scene = this.todo = null; this.busy = false; return this.gate(scenes, steps);
  }
}
