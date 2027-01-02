// The node twin of TripPost and Finish (src/render/psychedelia.js and src/render/finish.js): the same targets, the same passes in the same order,
// the same pane viewport and scissor, and the same 80x60 guard state. The passes themselves are in post.js, written with the GLSL's own numbers.
// What a pane may show and where its edges are is not touched: the scene goes into one picture with a viewport and scissor per pane, every effect
// is drawn scissored to that same pane, and the guard keeps its two states and swaps them, exactly as before.
import * as THREE from 'three';
import { RenderTarget, HalfFloatType, RGBAFormat, RGFormat, RGBFormat, UnsignedInt101111Type, UnsignedIntType, DepthTexture } from 'three/webgpu';
import { PANE } from './sets.js';
import { Q, samples, tune } from '../quality.js';
import { Kiln } from '../kiln.js';
import { tasteOf, GUARD, picture, uni, vec2u, vec4u, quadCamera, quadScene, fullScreen } from './post.js';
import * as P from './post.js';
import { TRIP as INK_TRIP } from './ink.js';
import { settle, Surroundings } from '../finish.js';
import { widen } from '../widen.js';

/** Repainting the world from styles.js: setLook() lives in psychedelia.js, which imports this module for the node post chain, so the one function
 *  is handed over once at load (psychedelia.js calls setPaint(setLook)) rather than imported back into a circle. */
let repaintWorld = null;
export const setPaint = (fn) => { repaintWorld = fn; };
const setLook = (l) => { if (repaintWorld) repaintWorld(l); };

/** The scene picture and the ping-pong pictures. WebGL kept a 32-bit packed-RGB picture where the chip allowed it; a WebGPU device has no
 *  RGBFormat at all, so it takes a half-float RGBA picture and the format question is never asked of it. */
function sceneFormat(r) {
  const gl = !!(r.extensions && r.extensions.has && r.extensions.has('EXT_color_buffer_float'));
  return r.isWebGLRenderer && gl ? { type: UnsignedInt101111Type, format: RGBFormat } : { type: HalfFloatType, format: RGBAFormat };
}
const half = (more) => new RenderTarget(2, 2, { type: HalfFloatType, depthBuffer: false, ...more });

// A WebGPURenderer counts a viewport from the top, whether it draws with WebGPU or with its WebGL stand-in, so the bottom-up one is turned over once.
// (Left as it was on the stand-in, panes landed in each other's place: nobody could tell with two or four players, but with three one pane went stale.)
// WebGPU also clears the whole attachment before scissoring, so there earlier panes are kept by clearing only for the first.
function paneDraw(r, target, scene, camera, first = false) {
  if (!r.backend || !target?.scissorTest || (target.viewport.w === target.height && target.viewport.z === target.width)) return r.render(scene, camera);
  const v = target.viewport, y = v.y, auto = r.autoClear;
  v.y = target.scissor.y = target.height - y - v.w; if (r.backend.isWebGPUBackend) r.autoClear = first && auto;
  try { r.render(scene, camera); } finally { r.autoClear = auto; v.y = target.scissor.y = y; }
}

// The depth binding type is part of the compiled WebGPU shader. Three uses zero for no MSAA.
const sampleCount = (r, n) => r.backend?.isWebGPUBackend ? (n >= 4 ? 4 : 0) : n;
const sceneTarget = (w, h, o, samples) => new RenderTarget(w, h, { ...o, samples, depthTexture: new DepthTexture(w, h, UnsignedIntType) });

/** The scene, pane by pane, then the picture of it: TripPost's paint() with the passes from post.js. */
export class TripPostNode {
  constructor(r) {
    this.r = r; this.v = new THREE.Vector3(); this.w = this.h = 2; this.dt = 1 / 60; this.fresh = true; this.was = 0; this.went = []; this.side = null;
    const o = sceneFormat(r);
    this.scene = sceneTarget(2, 2, o, sampleCount(r, samples()));
    this.a = new RenderTarget(2, 2, { ...o, depthBuffer: false }); this.b = this.a.clone();
    this.cam = quadCamera;
    // One picture object per thing a pass reads; only the texture inside it moves, so a shader is built once and then reused for every target.
    this.tScene = picture(); this.tPrev = picture(); this.tDepth = picture(); this.tShade = picture(); this.tGlow = picture(); this.tWas = picture(); this.tCalm = picture();
    this.tScene.value = this.scene.texture; this.tDepth.value = this.scene.depthTexture;
    this.uRect = vec4u(); this.uPx = vec2u(); this.uRush = uni(0, 'float'); this.uFree = uni(0, 'float'); this.uMelt = uni(1, 'float');
    this.uShade = uni(0, 'float'); this.uGlow = uni(0, 'float'); this.uFrame = uni(0, 'float');
    this.makeTrip = () => P.tripPass({ singleFrame: r.backend?.isWebGPUBackend === true, tNow: this.tScene, tPrev: this.tPrev, tDepth: this.tDepth, tShade: this.tShade, tGlow: this.tGlow, uRect: this.uRect, uPx: this.uPx, uRush: this.uRush, uFree: this.uFree, uMelt: this.uMelt, uShade: this.uShade, uGlow: this.uGlow, uFrame: this.uFrame, look: INK_TRIP });
    this.mat = this.makeTrip();
    this.uKeep = vec4u(); this.uFilm = uni(1, 'float'); this.uLens = uni(0, 'float'); this.uTone = uni(new THREE.Vector3(1, 0, 1), 'vec3');
    this.copy = P.copyPass({ tNow: this.tScene, tCalm: this.tCalm, uKeep: this.uKeep, uFilm: this.uFilm, uLens: this.uLens, uTone: this.uTone, look: INK_TRIP });
    // The strobe guard: 80 by 60 cells that remember the brightness they showed, what the frame wanted and how much they have dipped.
    const cell = { type: HalfFloatType, depthBuffer: false };
    this.calmA = new RenderTarget(GUARD.w, GUARD.h, cell); this.calmB = this.calmA.clone();
    this.sA = this.calmA.clone(); this.sB = this.calmA.clone();
    this.uDt = uni(0, 'float'); this.uCut = uni(0, 'float'); this.uFreeS = uni(0, 'float'); this.uKeen = uni(0, 'float');
    this.guard = P.guardPass(this.tScene, { tWas: this.tWas, uRect: this.uRect, uDt: this.uDt, uCut: this.uCut, uFree: this.uFreeS, uKeen: this.uKeen });
    this.uWay = vec2u(1 / GUARD.w, 0); this.uWide = uni(1.5, 'float'); this.tSoft = picture();
    this.soft = fullScreen((vU) => P.softPass(this.tSoft, vU, this.uRect, this.uWay, this.uWide));
    this.qs = quadScene(this.mat).scene; this.quad = this.qs.children[0];
    this.finish = new FinishNode(r, this.quad, this.qs, quadCamera, this.scene.depthTexture, o);   // the same quad camera TripPostNode draws every pass with
    this.around = new Surroundings(r);   // the one picture of each place's sky that the shiny things reflect
    this.kiln = new Kiln(r);
  }
  /** Draw one pass to a target, scissored to a pane. The GLSL's draw(), unchanged. */
  draw(mat, target, p = null) {
    if (target) { if (p) { target.viewport.set(Math.round(p.x * target.width), Math.round(p.y * target.height), Math.round(p.w * target.width), Math.round(p.h * target.height)); target.scissor.copy(target.viewport); } else target.viewport.set(0, 0, target.width, target.height); target.scissorTest = !!p; }
    this.quad.material = mat; if (p) { this.r.setRenderTarget(target); return paneDraw(this.r, target, this.qs, this.cam); }
    this.r.setRenderTarget(target); this.r.render(this.qs, this.cam);
  }
  /** What a scene needs before its first picture: the painter's brushes and the sky, then the world that stands under that sky. */
  needs(s, p) {
    const K = this.kiln, brush = (mat) => { this.quad.material = mat; K.cook(this.qs, this.cam); }, look = () => { if (p.look) setLook(p.look); tune(s); return `${INK_TRIP.uStyle.value}/${INK_TRIP.uInk.array[0].getHex()}`; };
    const all = () => { look(); K.cook(s, p.camera); };
    // The reflections are taken once, from the sky this scene shows, before the world under that sky is handed over: the GLSL's needs() does the
    // same, so a shiny material's envMap (and so its shader) is settled before the material is built, not after.
    const sky = () => { const from = this.around.from(s, look()); if (from) K.cook(from, p.camera); };
    return [() => {
      if (!this.lit) {
        this.lit = true; const F = this.finish, end = F.more;
        for (const m of [this.mat, this.guard, this.soft, F.ao, F.aoSoft, F.first, F.down, F.up]) if (m) brush(m);
        brush(this.copy); if (end) brush(F.edges);
      }
      sky(); all();
    }, () => { look(); this.around.use(s, `${INK_TRIP.uStyle.value}/${INK_TRIP.uInk.array[0].getHex()}`); all(); }];
  }
  smooth(n) {
    n = sampleCount(this.r, n);
    if (this.scene.samples === n) return;
    if (!this.r.backend?.isWebGPUBackend) { this.scene.samples = n; this.scene.dispose(); return; }
    // A new target alone leaves the old depth layout in the composite, AO and shafts.
    const old = this.scene;
    this.scene = sceneTarget(this.w, this.h, sceneFormat(this.r), n);
    this.tScene.value = this.scene.texture; this.tDepth.value = this.scene.depthTexture;
    this.mat.dispose(); this.mat = this.makeTrip();
    this.finish.bindDepth(this.scene.depthTexture);
    old.dispose();
  }
  resize(w, h) { this.w = w; this.h = h; for (const t of [this.scene, this.a, this.b]) t.setSize(w, h); this.finish.resize(w, h); }
  /** One picture of a scene from a camera, as raw light, to hang inside another scene. */
  photo(world, camera, size, look) {
    const t = new RenderTarget(size, size, { type: HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), was = this.r.getRenderTarget();
    setLook(look); PANE.value = 1; this.r.setRenderTarget(t); this.r.render(world, camera); this.r.setRenderTarget(was); return t;
  }
  /** Call after a cut to a new scene, so the guard does not fade it in. */
  cut() { this.fresh = true; }
  /** How fast the view is being turned, as the GLSL's moving() works it out. */
  moving(p, i) {
    const M = (this.went[i] ??= { p: new THREE.Vector3(), q: new THREE.Quaternion(), w: 1 }), c = p.camera, dt = Math.max(this.dt, 1e-3); if (!p.free) return 0;
    const go = Math.min(1, Math.max(0, (M.q.angleTo(c.quaternion) / dt - 0.05) / 0.2 + (M.p.distanceTo(c.position) / dt - 0.2) / 1.2)); M.p.copy(c.position); M.q.copy(c.quaternion); return (M.w = Math.max(go, M.w - dt / 0.6));
  }
  /** side: the shares of the screen left and right of where the views are laid out, on a phone with a notch. */
  render(world, panes, keep = null) { const s = this.side; if (!s || s[0] + s[1] < 0.001) return this.paint(world, panes, keep); const W = widen(panes, s); try { this.paint(world, W.panes, keep); } finally { W.back(); } }
  /** One picture of a scene, pane by pane: the GLSL paint(), line for line. */
  paint(world, panes, keep) {
    const { r, w, h } = this;
    this.smooth(samples());
    if (!this.kiln.gate([...new Set(panes.map((p) => p.scene ?? world))], (s) => this.needs(s, panes.find((p) => (p.scene ?? world) === s)))) return false;
    this.uKeep.value.set(keep?.x ?? 0, keep?.y ?? 0, keep?.w ?? 0, keep?.h ?? 0);
    tune(world);
    const set = (t, p) => { t.viewport.set(p.x * w, p.y * h, p.w * w, p.h * h); t.scissor.copy(t.viewport); t.scissorTest = true; };
    // Every pane into the one scene picture, each scissored to its own part, in its own world's colours and with its own sun settled.
    for (const p of panes) {
      set(this.scene, p); r.setRenderTarget(this.scene); PANE.value = Math.min(1, p.h * 1.3); if (p.look) setLook(p.look);
      const s = p.scene ?? world; if (p.scene) tune(s); p.before?.(); INK_TRIP.uFine.value = Q.fine * tasteOf(INK_TRIP.uStyle.value)[3];
      (s.userData.suns ?? []).forEach(settle); this.around.use(s, `${INK_TRIP.uStyle.value}/${INK_TRIP.uInk.array[0].getHex()}`); this.tDepth.value = this.scene.depthTexture; r.setRenderTarget(this.scene); paneDraw(r, this.scene, s, p.camera, p === panes[0]); p.after?.(r);
    }
    const styles = panes.map((p) => { if (p.look) setLook(p.look); return tasteOf(INK_TRIP.uStyle.value); }),
      extras = this.finish.extras(panes, styles, this.scene.texture, (p) => (p.scene ?? world).userData.sky?.visible);
    for (const [i, p] of panes.entries()) {
      const taste = styles[i], { shade, glow } = extras[i]; if (p.look) setLook(p.look); set(this.a, p);
      // Disabled branches still need valid texture bindings on Metal.
      this.tShade.value = shade ?? this.scene.texture; this.uShade.value = shade ? taste[1] : 0; this.tGlow.value = glow ?? this.scene.texture; this.uGlow.value = glow ? 1 : 0; this.uFrame.value = Q.frame ? 0.1 : 0;
      this.tScene.value = this.scene.texture; this.tPrev.value = this.b.texture; this.uRect.value.set(p.x, p.y, p.w, p.h); this.uRush.value = p.rush; this.uFree.value = p.free || p.crisp || p.cut ? 1 : 0; this.uMelt.value = p.still ? 0 : 1; this.uPx.value.set(1 / w, 1 / h);
      this.draw(this.mat, this.a, p);
    }
    if (panes.length !== this.was) { this.was = panes.length; this.fresh = true; }
    const first = this.fresh; this.fresh = false;
    const small = (t, p) => { t.viewport.set(Math.round(p.x * GUARD.w), Math.round(p.y * GUARD.h), Math.round(p.w * GUARD.w), Math.round(p.h * GUARD.h)); t.scissor.copy(t.viewport); t.scissorTest = true; r.setRenderTarget(t); paneDraw(r, t, this.qs, this.cam); };
    this.uDt.value = this.dt;
    this.quad.material = this.guard;
    for (const [i, p] of panes.entries()) {
      if (p.look) setLook(p.look); this.uCut.value = first || p.cut ? 1 : 0; this.uRect.value.set(p.x, p.y, p.w, p.h);
      this.uFreeS.value = this.moving(p, i); this.uKeen.value = p.free ? 1 : (this.keen ?? (p.crisp || INK_TRIP.uStyle.value === 5 || INK_TRIP.uStyle.value > 7 ? 0.85 : INK_TRIP.uStyle.value === 1 ? 0.4 : 0.5));
      this.tScene.value = this.a.texture; this.tWas.value = this.calmB.texture; small(this.calmA, p);
    }
    this.quad.material = this.soft;
    for (const p of panes) {
      this.uRect.value.set(p.x, p.y, p.w, p.h);
      this.tSoft.value = this.calmA.texture; this.uWay.value.set(1 / GUARD.w, 0); small(this.sA, p);
      this.tSoft.value = this.sA.texture; this.uWay.value.set(0, 1 / GUARD.h); small(this.sB, p);
    }
    const end = this.finish.more; this.quad.material = this.copy; this.uFilm.value = Q.film; this.uLens.value = world.userData.photo?.exposure ?? 0;
    this.uTone.value.set(...{ natural: [1, 0], vivid: [1.16, 0.18], soft: [0.84, 0] }[Q.colour], Q.grain);
    this.tCalm.value = this.sB.texture; this.tScene.value = this.a.texture;
    r.setRenderTarget(end ? this.finish.ldrA : null); r.render(this.qs, this.cam); if (end) this.finish.toScreen();
    [this.calmA, this.calmB] = [this.calmB, this.calmA];
    [this.a, this.b] = [this.b, this.a];
  }
}

/** The node twin of Finish: contact shade, glow, sun shafts, clean edges, sharpen, cubic upscale and FSR1, in the GLSL's order and with its
 *  numbers, the same viewport and scissor per pane, and the same pictures kept between frames. */
export class FinishNode {
  constructor(r, quad, qs, cam, depth, o) {
    Object.assign(this, { r, quad, qs, cam, depth });   /* cam: the quad's own camera, as the GLSL Finish is handed this.cam */ this.v = new THREE.Vector3(); this.w = this.h = 2; this.big = null;
    // The copy pass writes the screen's own transfer itself, so nothing may transfer it again: a WebGPURenderer's own tone curve and sRGB output
    // are switched off once here, or every colour would be encoded twice.
    if (r.isWebGPURenderer) { r.toneMapping = THREE.NoToneMapping; r.outputColorSpace = THREE.LinearSRGBColorSpace; }
    this.aoA = half({ format: RGFormat }); this.aoB = this.aoA.clone(); this.mips = Array.from({ length: 5 }, () => half(o));
    this.ldrA = new RenderTarget(2, 2, { depthBuffer: false }); this.ldrB = this.ldrA.clone();
    // One picture per thing a pass reads; the texture inside moves, the shader is built once.
    this.tDepth = picture(); this.tNow = picture(); this.tFirstP = picture();
    this.uRect = vec4u(); this.uInv = uni(new THREE.Matrix4(), 'mat4'); this.uPx2 = vec2u(); this.uSpan = uni(1, 'float'); this.uN = uni(8, 'int');
    // A WebGPURenderer's depth runs -1..1 in clip space, so the contact shade reads it as it is instead of remapping a normalised depth.
    this.uGpuZ = uni(r.isWebGPURenderer ? 1 : 0, 'float');
    this.uMuch = uni(1, 'float'); this.uCut = uni(0, 'float'); this.uSun = uni(new THREE.Vector3(), 'vec3'); this.uWide = uni(1, 'float');
    this.uClean = uni(1, 'float'); this.uCrisp = uni(0, 'float'); this.uPx1 = vec2u(); this.uMuch1 = uni(0.7, 'float');
    this.bindDepth(depth);
    this.aoSoft = P.aoSoftPass({ tNow: this.tFirstP, uPx: this.uPx2, uRect: this.uRect });
    this.first = P.glowFirstPass({ tNow: this.tNow, uPx: this.uPx2, uRect: this.uRect, uMuch: this.uMuch, uCut: this.uCut });
    this.down = P.glowDownPass({ tNow: this.tNow, uPx: this.uPx2, uRect: this.uRect });
    this.up = P.glowUpPass({ tNow: this.tNow, uPx: this.uPx2, uRect: this.uRect });
    this.edges = P.edgesPass({ tNow: this.tNow, uPx: this.uPx1, uClean: this.uClean, uCrisp: this.uCrisp });
    this.grow = P.growPass({ tNow: this.tNow, uPx: this.uPx1 });
    this.fsr = P.fsrPass({ tNow: this.tNow, uPx: this.uPx1 });
    this.crisp = P.crispPass({ tNow: this.tNow, uPx: this.uPx1, uMuch: this.uMuch1 });
  }
  bindDepth(depth) {
    this.ao?.dispose(); this.rays?.dispose();
    this.depth = this.tDepth.value = depth;
    this.ao = P.aoPass({ tDepth: this.tDepth, uRect: this.uRect, uInv: this.uInv, uPx: this.uPx2, uSpan: this.uSpan, uN: this.uN, webgpuZ: this.uGpuZ });
    this.rays = P.raysPass({ tNow: this.tNow, tDepth: this.tDepth, uRect: this.uRect, uSun: this.uSun, uWide: this.uWide });
  }
  resize(w, h) {
    this.w = w; this.h = h; const at = (k) => [Math.max(2, Math.ceil(w / k)), Math.max(2, Math.ceil(h / k))];
    for (const t of [this.aoA, this.aoB]) t.setSize(...(Q.contact ? at(2) : [2, 2]));
    this.mips.forEach((m, i) => m.setSize(...(Q.bloom || Q.shafts ? at(2 ** (i + 1)) : [2, 2])));
    for (const t of [this.ldrA, this.ldrB]) t.setSize(...(this.more ? [w, h] : [2, 2]));
  }
  draw(mat, target, p = null) {
    if (target) { if (p) { target.viewport.set(Math.round(p.x * target.width), Math.round(p.y * target.height), Math.round(p.w * target.width), Math.round(p.h * target.height)); target.scissor.copy(target.viewport); } else target.viewport.set(0, 0, target.width, target.height); target.scissorTest = !!p; }
    this.quad.material = mat; if (p) { this.r.setRenderTarget(target); return paneDraw(this.r, target, this.qs, this.cam); }
    this.r.setRenderTarget(target); this.r.render(this.qs, this.cam);
  }
  /** Contact shade, glow and sun shafts for every view: [{ shade, glow }]. Views side by side take each step together; views over one another go
   *  one after the other, as the GLSL's extras() decides it. */
  extras(panes, tastes, from, sky) {
    const far = panes.length > 2, jobs = panes.map((p, i) => [this.shade(p, far), this.light(p, from, tastes[i], far ? 4 : 5, sky(p))]), out = jobs.map(([a, b]) => ({ shade: a.length ? this.aoB.texture : null, glow: b.length ? this.mips[0].texture : null }));
    const auto = this.r.autoClear, side = panes.every((p) => p.w * p.h < 0.6); for (const kind of [0, 1]) if (side) { const most = Math.max(...jobs.map((j) => j[kind].length)); for (let n = 0; n < most; n++) for (const j of jobs) j[kind][n]?.(); } else for (const j of jobs) for (const step of j[kind]) step();
    this.r.autoClear = auto; return out;
  }
  shade(p, far) {
    if (!Q.contact) return [];
    return [() => {
      const c = p.camera; this.tDepth.value = this.depth; this.uRect.value.set(p.x, p.y, p.w, p.h); this.uInv.value.copy(c.projectionMatrixInverse); this.uPx2.value.set(1 / this.w, 1 / this.h);
      this.uSpan.value = c.projectionMatrix.elements[5] * 0.5 * p.h * this.h; this.uN.value = Q.contact > 1 ? 14 : far ? 5 : 7; this.draw(this.ao, this.aoA, p);
    }, () => { this.tFirstP.value = this.aoA.texture; this.uPx2.value.set(1 / this.aoA.width, 1 / this.aoA.height); this.uRect.value.set(p.x, p.y, p.w, p.h); this.draw(this.aoSoft, this.aoB, p); }];
  }
  light(p, from, taste, steps, sky) {
    const much = Q.bloom * taste[0], sun = Q.shafts && sky ? this.sunIn(p, taste[2]) : null; if (!much && !sun) return []; const M = this.mips.slice(0, much ? steps : 2), list = [];
    const go = (mat, tex, w, h, to, add) => () => { this.tNow.value = tex; this.uPx2.value.set(1 / w, 1 / h); this.uRect.value.set(p.x, p.y, p.w, p.h); if (!add && to === M[0]) { this.uMuch.value = much; this.uCut.value = taste === P.PHOTO ? 0.35 : 0; } this.r.autoClear = !add; this.draw(mat, to, p); };
    let was = from, w = this.w, h = this.h; M.forEach((m, i) => { list.push(go(i ? this.down : this.first, was, w, h, m)); was = m.texture; w = m.width; h = m.height; });
    if (sun) list.push(() => { this.uSun.value.set(...sun); this.tNow.value = from; this.tDepth.value = this.depth; this.uRect.value.set(p.x, p.y, p.w, p.h); this.uWide.value = p.camera.aspect ?? 1; this.r.autoClear = false; this.draw(this.rays, M[1], p); });
    for (let i = M.length - 1; i > 0; i--) list.push(go(this.up, M[i].texture, M[i].width, M[i].height, M[i - 1], true)); return list;
  }
  /** Where the sun stands in a view, and how much of its light streams in: nothing once it is well outside. */
  sunIn(p, much) {
    const v = this.v, c = p.camera; v.copy(P.SUN).transformDirection(c.matrixWorldInverse); const ahead = -v.z; if (!much || ahead < 0.05) return null; v.multiplyScalar(500).applyMatrix4(c.projectionMatrix); const x = v.x * 0.5 + 0.5, y = v.y * 0.5 + 0.5;
    const on = much * Math.min(1, (ahead - 0.05) * 3) * Math.max(0, 1 - Math.max(Math.abs(x - 0.5) - 0.5, Math.abs(y - 0.5) - 0.5, 0) * 2.5); return on > 0.01 ? [x, y, on] : null;
  }
  get more() { return !!(Q.polish || Q.sharpen) || this.grows; }
  get grows() { const c = this.r.domElement; return c.width > this.w + 1; }
  toScreen() {
    let t = this.ldrA; const px = [1 / this.w, 1 / this.h], fsr = Q.upscale === 2 && this.grows;
    if (Q.polish || (Q.sharpen && !fsr)) { this.tNow.value = t.texture; this.uPx1.value.set(...px); this.uClean.value = Q.polish; this.uCrisp.value = fsr ? 0 : [0, 0.35, 0.8][Q.sharpen]; this.draw(this.edges, this.grows ? this.ldrB : null); t = this.ldrB; }
    if (fsr) {
      const c = this.r.domElement; this.tNow.value = t.texture; this.uPx1.value.set(...px); if (!Q.sharpen) return this.draw(this.fsr, null);
      this.big ??= new RenderTarget(2, 2, { depthBuffer: false }); if (this.big.width !== c.width || this.big.height !== c.height) this.big.setSize(c.width, c.height); this.draw(this.fsr, this.big); this.tNow.value = this.big.texture; this.uPx1.value.set(1 / c.width, 1 / c.height); this.uMuch1.value = Q.sharpen > 1 ? 0.8 : 0.5; return this.draw(this.crisp, null);
    }
    if (this.big) { this.big.dispose(); this.big = null; }
    if (this.grows) { this.tNow.value = t.texture; this.uPx1.value.set(...px); this.draw(this.grow, null); }
  }
}
