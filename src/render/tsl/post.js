// The whole picture after the scene is drawn, as nodes: TripPost's melt, echo, edge and printed-paper pass and the film copy (src/render/psychedelia.js),
// with its strobe guard, and Finish's contact shade, glow, sun shafts, clean edges, sharpen, cubic upscale and FSR1 (src/render/finish.js).
// Every number is the GLSL's, copied line for line, because the guard is a safety rule of the game: nothing may ever flash. The 80 by 60 grid,
// the busy number (b) and the rise and fall of r are written with the same signs and the same order of operations, so both backends hold back
// exactly as much. Colours may drift between the backends; no frame may swing lighter and darker faster than before.
// The passes are hand-written full-screen draws, as they always were: one picture in, one picture out, scissored to a player's own part of the
// screen. No composer, no addon, nothing that would change what a pane may show or how a pane is cut out of the window.
//
// Two coordinates have to be said plainly, because the GLSL took them for granted:
//  - gl_FragCoord (fragCoord): physical pixels with y up from the bottom of the target. A node's screenCoordinate turns the point up the other
//    way under WebGL, so it is turned back here; the guard's grid and the printed dots then sit exactly where they always did.
//  - sampling a target: the GLSL read a render target with the quad's own uv, with no flip. Three's node sampler turns v over once for a render
//    target under WebGL, so every read here turns v over once too: the one turn a node needs, and the same picture texel for texel.
import {
  Fn, If, Loop, float, int, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, sin, cos, atan, length, dot, pow, exp,
  select, uniform, texture, varying, uv as uvNode, screenCoordinate, screenSize, attribute, oneMinus, mod, cross, normalize, sqrt,
} from 'three/tsl';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import * as THREE from 'three';
import { hash as inkHash, noise as inkNoise } from './ink.js';
import { SUN, tasteOf, PHOTO } from '../finish.js';
export { SUN, tasteOf, PHOTO };

/** The quad's own corner, read where the GLSL read `uv`. */
const QUAD_UV = uvNode();
/** A picture a pass reads: the node is made once and only its `value` moves, as the GLSL's `uniforms.tNow.value` did. A texture node made afresh
 *  for every target would build a shader for every target. */
export function picture() {
  const t = new THREE.Texture(), node = texture(t, QUAD_UV);
  // Two pictures that hold the same texture on the day the shader is built would be made into one by three, for good: after a race in a style
  // without glow, the glow's place held the scene itself, and every later race was too bright and had no glow at all.
  node.mergeable = false;
  return { node, get value() { return node.value; }, set value(v) { node.value = v ?? t; } };
}
/** A number a pass reads, written by the game each frame. */
export const uni = (value, type) => uniform(value, type);
export const vec4u = (x = 0, y = 0, z = 0, w = 0) => uniform(new THREE.Vector4(x, y, z, w), 'vec4');
export const vec2u = (x = 0, y = 0) => uniform(new THREE.Vector2(x, y), 'vec2');

/** The camera and quad of every full-screen pass: the camera sees exactly the quad's corners, so the quad fills the target as the GLSL's
 *  gl_Position=vec4(position.xy,0.,1.) did. */
export const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1);
export const QUAD = new THREE.PlaneGeometry(2, 2);
export const quadScene = (material) => { const scene = new THREE.Scene(), mesh = new THREE.Mesh(QUAD, material); mesh.frustumCulled = false; scene.add(mesh); return { scene, mesh }; };

/** A full-screen pass: a quad in the view and a fragment node that reads where its own pixel is. more carries blending, so a pass that adds
 *  light (glow, shafts) adds it as the GLSL's AdditiveBlending did. */
export function fullScreen(frag, more = {}) {
  const m = new MeshBasicNodeMaterial({ depthTest: false, depthWrite: false, fog: false, ...more });
  m.vertexNode = vec4(attribute('position', 'vec3').xy, 0, 1);
  m.fragmentNode = Fn(() => frag(varying(QUAD_UV, 'vU')))();
  return m;
}
/** gl_FragCoord as the GLSL read it: physical pixels with y up from the bottom of the target being drawn. three's screenCoordinate follows its own
 *  screen-uv convention (top-down), so it is turned back here; the guard's cells, the printed dots and the AO's turn then sit where they always did. */
export const fragCoord = () => vec2(screenCoordinate.x, screenSize.y.sub(screenCoordinate.y));
/** The GLSL's ordered dither from the pixel's place on the screen (gl_FragCoord). Written as the GLSL's own nesting of fract and only then
 *  multiplied: a product the other way round (`52.9829189 * fract(dot(...))`) is a JavaScript multiplication, and a node times a number gives
 *  NaN, which three then bakes into the shader as the constant `fract( NaN.0 )` - a WGSL parse error. */
export const dither = (at) => fract(fract(dot(at, vec2(0.06711056, 0.00583715))).mul(52.9829189));
/** The GLSL's `lin()`: a colour taken to the working space the rest of the game uses. */
export const lin = (c) => vec3(c).pow(vec3(2.2));
/** Where a pass reads a picture: three's screen-uv convention, which is top-down (`screenUV`'s own y), so the pass's bottom-up uv is turned once
 *  here. three then turns a render-target texture back the way the rows of that backend lie, which is what makes the read upright on both: WebGL
 *  rows run bottom-up and WebGPU rows top-down, and one convention cannot serve both without the sampler doing its half. */
export const texUV = (u) => vec2(u.x, u.y.oneMinus());
/** A picture at a place, read as the GLSL's texture2D(tNow, u) did. */
export const read = (pic, u) => pic.node.sample(texUV(u));
/** The GLSL's hash(vec2) as the skins use it. */
const hash = (p) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
/** The GLSL's noise(vec2) as the skins use it. */
const noise = (p) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(vec2(3).sub(f0.mul(2)));
  return mix(mix(hash(i), hash(i.add(vec2(1, 0))), f.x), mix(hash(i.add(vec2(0, 1))), hash(i.add(vec2(1, 1))), f.x), f.y);
};
const WASHI = vec3(0.88, 0.74, 0.49), PENCIL = vec3(0.86, 0.94, 1), SHEET = vec3(0.012, 0.085, 0.3);
const COAL = vec3(0.02, 0.012, 0.01);

// ---------- the strobe guard. Its numbers are the GLSL's and must not change: test/post.test.mjs builds this pass and compares it with the GLSL
// string in psychedelia.js, number by number.
/** The state a pass writes and the next frame reads: the brightness a cell showed (r), what the frame wanted (g), how much it dipped (b). */
export const GUARD = { w: 80, h: 60 };
/** The guard's per-cell brightness: 8 by 8 samples of the cell, weighed 0.2126/0.7152/0.0722 and divided by 64, exactly as the GLSL sums it. */
export function cellBrightness(tNow, vU, uRect) {
  const size = vec2(GUARD.w, GUARD.h), l = float(0).toVar(), at = uRect.xy.add(vU.mul(uRect.zw)), o = floor(at.mul(size)).div(size);
  Loop({ start: 0, end: 8, type: 'int', name: 'j' }, ({ j }) => Loop({ start: 0, end: 8, type: 'int', name: 'i' }, ({ i }) => {
    l.addAssign(dot(clamp(read(tNow, o.add(vec2(i, j).add(0.5).div(8).div(size))).rgb, 0, 1), vec3(0.2126, 0.7152, 0.0722)));
  }));
  return l.div(64);
}
/** One cell of the guard, one frame: the GLSL's calm shader, line for line. was: last frame's r/g/b for this cell, l: what the picture wants
 *  now, dt: seconds since the last frame, free: the view is being turned (the guard steps aside), keen: how freely one change passes.
 *  Gives [r, l, busy]. */
export function guardCell(was, l, uDt, uFree, uKeen) {
  const busy = was.z.mul(exp(uDt.negate().div(1.2)));
  // A cell that keeps dipping may only recover slowly, so it settles; a single change passes. Both bounds are the GLSL's mix(1.2, 9., keen).
  const rise = mix(mix(1.1, 9, uKeen), 0.16, smoothstep(mix(0.15, 0.5, uKeen), mix(0.7, 1, uKeen), busy)).mul(uDt);
  const r = clamp(was.x.add(clamp(l.sub(was.x), mix(1.2, 9, uKeen).mul(uDt).negate(), rise)), 0, l.mul(1.6));
  const rr = mix(r, l, uFree);
  return vec3(rr, l, min(busy.add(max(was.x.sub(rr), 0).mul(mix(4, 1.6, uKeen))), 1.5).mul(float(1).sub(uFree)));
}
/** The guard pass: 80 by 60 of these, scissored to the pane; cut: a fresh start (brightness only, no history). Writes the next state. */
export function guardPass(tNow, o) {
  return fullScreen((vU) => {
    const { uRect, tWas, uDt, uCut, uFree, uKeen } = o, l = cellBrightness(tNow, vU, uRect), at = uRect.xy.add(vU.mul(uRect.zw)), out = vec4().toVar();
    If(uCut.greaterThan(0.5), () => { out.assign(vec4(l, l, 0, 1)); }).Else(() => { out.assign(vec4(guardCell(read(tWas, at).rgb, l, uDt, uFree, uKeen), 1)); });
    return out;
  });
}
/** The soft pass: what the guard holds back is spread wide and soft, so it dims a region and never draws the outline of what was there a moment
 *  ago. One direction at a time (uWay), nine taps, weighted exp(-d²/2w²). */
export function softPass(tNow, vU, uRect, uWay, uWide) {
  const size = vec2(GUARD.w, GUARD.h), at = uRect.xy.add(vU.mul(uRect.zw)), lo = uRect.xy.add(vec2(0.5).div(size)), hi = uRect.xy.add(uRect.zw).sub(vec2(0.5).div(size)), s = vec3(0).toVar();
  Loop({ start: -4, end: 5, type: 'int', name: 'i' }, ({ i }) => {   // nine taps -4..4, inclusive: Three's Loop stops before its end, so 5 is the GLSL's i<=4 and 4 would cut it to eight
    const d = float(i), w = exp(d.mul(d).negate().div(uWide.mul(uWide).mul(2))), q = read(tNow, clamp(at.add(uWay.mul(d)), lo, hi));
    s.addAssign(vec3(q.r, q.g, 1).mul(w));
  });
  return vec4(s.r.div(s.z), s.g.div(s.z), 0, 1);
}

// ---------- TripPost's composite: the scene picture, the shade and glow laid on it, the echo of the last frame, the printed-paper pass.
/** The composite. o: tNow, tPrev, tDepth, tShade, tGlow (pictures), uRect, uPx (vec4/vec2 uniforms), uRush, uFree, uMelt, uShade, uGlow,
 *  uFrame, and look: the shared TRIP uniforms (styles and inks repainted per pane, as the GLSL reads them). On WebGPU singleFrame keeps the drifting pattern but takes all three colours from the same pixel. */
export function tripPass(o) {
  const { tNow, tPrev, tDepth, tShade, tGlow, uRect, uPx, uRush, uFree, uMelt, uShade, uGlow, uFrame, look } = o;
  const { uTime, uTrip, uStyle, uGray } = look;
  const zero = float(0);
  return fullScreen((vU) => {
    const at = (u) => uRect.xy.add(clamp(u, 0.002, 0.998).mul(uRect.zw));
    const zi = (u) => float(1).sub(read(tDepth, at(u)).x);
    // Inverse depth is linear across any flat surface, so its second difference is zero except at a silhouette or crease.
    const edge = (u, w) => {
      const m = zi(u), p = uPx.mul(w).mul(clamp(m.div(0.006), 0.45, 1)).div(uRect.zw);
      const l = zi(u.sub(vec2(p.x, 0))), r = zi(u.add(vec2(p.x, 0))), d = zi(u.sub(vec2(0, p.y))), t = zi(u.add(vec2(0, p.y)));
      const hi = max(m, max(max(l, r), max(d, t)));
      return smoothstep(0.05, 0.16, abs(l.add(r).sub(m.mul(2))).add(abs(d.add(t).sub(m.mul(2)))).div(max(hi, 1e-6))).mul(smoothstep(0.0007, 0.0036, hi));
    };
    const halo = (u, w, cut) => {
      const s = vec3(0).toVar();
      If(uGlow.lessThanEqual(0.5), () => {
        Loop(8, ({ i }) => {
          const a = float(i).mul(0.7854), k = select(mod(float(i), 2).lessThan(0.5), float(1), float(0.45));
          s.addAssign(max(read(tNow, at(u.add(vec2(cos(a), sin(a)).mul(uPx).mul(w).mul(k).div(uRect.zw)))).rgb.sub(cut), 0));
        });
        s.mulAssign(0.125);
      });
      return s;
    };
    const c = vU.sub(0.5);
    // space and black light stay sharp to the edges: no melt, no split colours, no echo
    const liq = select(uStyle.equal(0), float(1), select(uStyle.equal(6), float(0.6), select(uStyle.equal(1).or(uStyle.equal(5)).or(uStyle.greaterThan(7)), zero, float(0.2))));
    const e = smoothstep(0.22, 0.62, length(c.mul(vec2(1, 0.9)))), amt = e.mul(uTrip).mul(liq).mul(uMelt);
    const melt = vec2(sin(vU.y.mul(9).add(uTime.mul(1.1))).add(sin(vU.y.mul(17).sub(uTime.mul(0.7))).mul(0.5)), cos(vU.x.mul(8).sub(uTime.mul(0.9)))).mul(0.011).mul(amt);
    const u = vU.add(melt), ca = c.mul(float(0.004).add(uRush.mul(0.014))).mul(amt);
    const now = o.singleFrame ? read(tNow, at(u)).rgb : vec3(read(tNow, at(u.add(ca))).r, read(tNow, at(u)).g, read(tNow, at(u.sub(ca))).b);
    const nowC = vec3(now).toVar();
    // things that glow keep their light
    If(uShade.greaterThan(0), () => { nowC.mulAssign(mix(1, read(tShade, at(u)).r, uShade.mul(float(1).sub(smoothstep(0.7, 1.4, dot(nowC, vec3(0.3, 0.6, 0.1))))))); });
    If(uGlow.greaterThan(0.5), () => { nowC.addAssign(read(tGlow, at(u)).rgb); });
    const old = read(tPrev, at(vec2(0.5).add(c.mul(float(0.985).sub(uRush.mul(0.012)))))).rgb;
    const col = vec3(o.singleFrame ? nowC : mix(nowC, max(nowC.mul(0.75), old), clamp(float(0.42).add(uRush.mul(0.3)).mul(amt), 0, 0.72).mul(float(1).sub(uFree)))).toVar();
    const px = select(uPx.y.greaterThan(0), float(1).div(uPx.y.mul(820)), float(1));   // line weights hold at any resolution
    const l0 = dot(col, vec3(0.3, 0.6, 0.1));
    col.assign(mix(vec3(l0), col, float(1).add(uTrip.mul(0.22))));
    // The styles' own pass, in the GLSL's order: 8 to 19 (skins), then the core styles 1, 2, 7, 3, 6, 5, 4. 0 and 98 pass through.
    const style = uStyle, vX = vU.x.mul(uRect.z).div(uPx.x).div(px), vY = vU.y.mul(uRect.w).div(uPx.y).div(px);   // the print's own unit: screen points
    const ink = (t) => {
      const s = fract(t).mul(5).toVar(), i = s.floor().toInt().toVar(), j = select(i.equal(4), int(0), i.add(1)).toVar();
      return mix(look.uInk.element(i), look.uInk.element(j), smoothstep(0.15, 0.85, s.fract()));
    };
    const press = vec3(0.018, 0.004, 0.028);
    If(style.equal(8), () => {   // pop-up book: card edges with a soft shadow under them
      const off = uPx.mul(px).mul(vec2(-5, 6)).div(uRect.zw), m = zi(u), n = zi(u.add(off)), sh = smoothstep(0.04, 0.22, n.sub(m).div(max(n, 1e-6))).mul(smoothstep(0.0012, 0.005, n)), close = smoothstep(0.008, 0.026, max(m, n));
      col.mulAssign(float(1).sub(mix(0.4, 0.08, close).mul(sh)));
      col.assign(mix(col, vec3(1, 0.97, 0.9), edge(u, px.mul(1.2)).mul(mix(0.8, 0.22, close))));
      const g = vec2(vX, vY); col.mulAssign(float(0.965).add(noise(g.mul(0.55)).mul(0.07)));
    }).ElseIf(style.equal(10), () => {   // woodblock: six flat tones, paper grain
      col.assign(max(col, 0));
      const g = pow(max(dot(col, vec3(0.3, 0.6, 0.1)), 1e-4), 0.4545), t = g.mul(6), b = floor(t), gq = b.add(smoothstep(0.35, 0.65, fract(t))).div(6);
      col.mulAssign(pow(max(mix(gq, g, 0.35), 0.05).div(g), 2.2));
      col.assign(mix(col, vec3(0.01, 0.022, 0.06), edge(u, px.mul(1.7)).mul(0.92)));
      const q = vec2(vX, vY), fib = noise(q.mul(vec2(0.05, 0.8))).mul(0.5).add(noise(q.mul(vec2(0.6, 0.04))).mul(0.5));
      col.assign(mix(col, col.mul(vec3(1.06, 0.97, 0.8)), 0.8).mul(float(0.93).add(fib.mul(0.14)))); col.addAssign(vec3(0.02, 0.015, 0.008));
    }).ElseIf(style.equal(11), () => {   // oils: a brush cannot paint smaller than itself
      const q = uPx.mul(px).mul(1.5).div(uRect.zw), best = vec3(col).toVar(), bv = float(1e3).toVar();
      Loop({ start: 0, end: 4, type: 'int', name: 'kk' }, ({ kk }) => {
        const s = vec2(select(kk.equal(0).or(kk.equal(2)), float(-1), float(1)), select(kk.lessThan(2), float(-1), float(1))), m = vec3(0).toVar(), a = float(0).toVar(), bb = float(0).toVar();
        Loop({ start: 0, end: 4, type: 'int', name: 'ii' }, ({ ii }) => {
          const o = vec2(select(ii.equal(1).or(ii.equal(3)), float(2), float(0.6)), select(ii.greaterThanEqual(2), float(2), float(0.6))).mul(s);
          const t = read(tNow, at(u.add(o.mul(q)))).rgb, l = dot(t, vec3(0.3, 0.6, 0.1));
          m.addAssign(t); a.addAssign(l); bb.addAssign(l.mul(l));
        });
        m.mulAssign(0.25); a.mulAssign(0.25); bb.assign(bb.mul(0.25).sub(a.mul(a)));
        If(bb.lessThan(bv), () => { bv.assign(bb); best.assign(m); });
      });
      const l0b = dot(best, vec3(0.3, 0.6, 0.1)); col.assign(mix(vec3(l0b), best, 1.28));
      const r = dot(read(tNow, at(u.add(q.mul(vec2(1, -1))))).rgb.sub(read(tNow, at(u.sub(q.mul(vec2(1, -1))))).rgb), vec3(0.3, 0.6, 0.1));
      col.mulAssign(float(1).add(clamp(r.mul(1.1).div(l0b.add(0.12)), -0.28, 0.28)));
      col.assign(mix(col, vec3(0.008, 0.014, 0.05), edge(u, px.mul(1.5)).mul(0.55)));
    }).ElseIf(style.equal(12), () => {   // mirror ball: a close glow and four rings of glints
      col.addAssign(halo(u, px.mul(5), float(0.55)).mul(0.8));
      const st = vec3(0).toVar();
      Loop({ start: 1, end: 5, type: 'int', name: 'mi' }, ({ mi }) => {
        const o = float(mi).mul(4).mul(px), q = uPx.mul(o).div(uRect.zw), w = float(1).div(float(1).add(float(mi)));
        st.addAssign(max(read(tNow, at(u.add(vec2(q.x, 0)))).rgb.sub(0.95), 0).add(max(read(tNow, at(u.sub(vec2(q.x, 0)))).rgb.sub(0.95), 0)).add(max(read(tNow, at(u.add(vec2(0, q.y)))).rgb.sub(0.95), 0)).add(max(read(tNow, at(u.sub(vec2(0, q.y)))).rgb.sub(0.95), 0)).mul(w));
      });
      col.addAssign(st.mul(0.35)); col.assign(mix(col, vec3(0.01, 0.004, 0.03), edge(u, px.mul(0.9)).mul(0.6))); col.mulAssign(float(1).sub(smoothstep(0.42, 0.8, length(c)).mul(0.3)));
    }).ElseIf(style.equal(13), () => {   // deep reef: sunken light and rays
      const m = zi(u), fd = smoothstep(0.006, 0.0005, m);
      col.assign(mix(col, col.mul(vec3(0.55, 0.96, 1.02)).add(vec3(0, 0.012, 0.018)), 0.65));
      col.assign(mix(col, vec3(0.02, 0.22, 0.3).add(col.mul(0.5)), fd.mul(0.25).mul(step(1e-5, m))));
      const ray = noise(vec2(c.x.add(c.y.mul(0.35)).mul(7).add(uTime.mul(0.1)), uTime.mul(0.08))).mul(0.6).add(noise(vec2(c.x.add(c.y.mul(0.35)).mul(17).sub(uTime.mul(0.07)), 3)).mul(0.4));
      col.addAssign(vec3(0.1, 0.26, 0.26).mul(smoothstep(0.5, 0.9, ray)).mul(smoothstep(-0.25, 0.5, c.y)).mul(0.55));
      col.assign(mix(col, vec3(0, 0.03, 0.05), edge(u, px.mul(1.1)).mul(0.65))); col.addAssign(halo(u, px.mul(4), float(0.6)).mul(0.35));
      col.mulAssign(float(1).sub(smoothstep(0.38, 0.8, length(c)).mul(0.32)));
    }).ElseIf(style.equal(14), () => {   // blueprint: only coloured things keep their colour
      const L = dot(max(col, 0), vec3(0.3, 0.6, 0.1)), mx = max(col.r, max(col.g, col.b)), mn = min(col.r, min(col.g, col.b)), keepc = smoothstep(0.1, 0.55, mx.sub(mn)).mul(step(col.b.mul(0.8), max(col.r, col.g)));
      const b = mix(SHEET.mul(float(0.55).add(L.mul(1.6))), PENCIL, smoothstep(0.45, 1.1, L).mul(0.85));
      col.assign(mix(b, col.mul(0.95), float(0.12).add(keepc.mul(0.72))));
      const q = vec2(vX, vY), ha = smoothstep(0.62, 0.8, abs(fract(q.x.add(q.y).mul(0.16)).sub(0.5)).mul(2));
      col.assign(mix(col, PENCIL.mul(0.55), ha.mul(smoothstep(0.055, 0, L)).mul(0.22))); col.assign(mix(col, vec3(0.93, 0.98, 1), edge(u, px.mul(1.25)).mul(0.95)));
    }).ElseIf(style.equal(15), () => {   // woolly: felted edges
      col.assign(mix(col, read(tNow, at(u.add(uPx.mul(px).mul(vec2(1.2, 0.6)).div(uRect.zw)))).rgb.add(read(tNow, at(u.sub(uPx.mul(px).mul(vec2(1.2, 0.6)).div(uRect.zw)))).rgb).mul(0.5), 0.4));
      col.addAssign(halo(u, px.mul(5), float(0.45)).mul(0.35)); col.assign(mix(col, col.mul(0.35), edge(u, px.mul(1.4)).mul(0.6))); col.mulAssign(vec3(1.04, 1, 0.94));
    }).ElseIf(style.equal(9), () => {   // cave painting: charcoal and dust, a coal-dark line
      const q = vec2(vX, vY), g = noise(q.mul(0.42)).mul(0.6).add(noise(q.mul(1.1)).mul(0.4));
      col.assign(mix(col, col.mul(vec3(1.05, 0.95, 0.82)), 0.6)); col.mulAssign(float(0.95).add(g.mul(0.1))); col.assign(mix(col, COAL, edge(u, px.mul(1.7)).mul(float(0.62).add(g.mul(0.38)))));
    }).ElseIf(style.equal(16), () => {   // watercolour: luminous washes and a wavy rim
      col.assign(max(col, 0));
      const L = dot(col, vec3(0.3, 0.6, 0.1)); col.assign(max(mix(vec3(L), col, 1.38), 0)); col.assign(mix(col, vec3(1, 0.985, 0.94).mul(max(L, 0.75)), 0.05));
      const q = vec2(vX, vY), g = noise(q.mul(0.38)).mul(0.6).add(noise(q.mul(0.95)).mul(0.4));
      col.mulAssign(float(0.955).add(g.mul(0.09))); col.assign(mix(col, vec3(0.055, 0.05, 0.085), edge(u, px.mul(1.05)).mul(float(0.42).add(g.mul(0.28)))));
      const rim = max(abs(c.x).mul(2), abs(c.y).mul(2));
      col.assign(mix(col, vec3(0.93, 0.91, 0.85), smoothstep(0.975, 1, rim.add(noise(vU.mul(vec2(26, 17))).mul(0.03))).mul(0.85)));
    }).ElseIf(style.equal(17), () => {   // cut crystal
      col.addAssign(halo(u, px.mul(5), float(0.55)).mul(0.55)); col.assign(mix(col, vec3(0.012, 0.006, 0.04), edge(u, px.mul(1.1)).mul(0.7))); col.mulAssign(float(1).sub(smoothstep(0.42, 0.8, length(c)).mul(0.22)));
    }).ElseIf(style.equal(18), () => {   // gilded tile
      col.assign(mix(col, col.mul(vec3(1.05, 0.98, 0.9)), 0.5)); col.assign(mix(col, vec3(0.06, 0.028, 0.03), edge(u, px.mul(1.3)).mul(0.8)));
    }).ElseIf(style.equal(19), () => {   // art deco
      col.addAssign(halo(u, px.mul(5), float(0.6)).mul(vec3(1, 0.82, 0.5)).mul(0.5));
      col.assign(mix(col, vec3(0.004, 0.006, 0.008), edge(u, px.mul(1.15)).mul(0.75))); col.mulAssign(float(1).sub(smoothstep(0.42, 0.8, length(c)).mul(0.2)));
    }).ElseIf(style.equal(1), () => {   // thin bright lines on black: the glow stays close and soft
      col.addAssign(halo(u, px.mul(2.6), float(0.5)).mul(0.4)); col.addAssign(ink(vU.x.mul(0.4).add(vU.y.mul(0.3)).add(uTime.mul(0.03))).mul(edge(u, px.mul(1.1)).mul(0.75)));
    }).ElseIf(style.equal(2), () => {   // screen print: few tones, a dot screen, plates slightly off
      col.assign(max(col, 0)); col.r.assign(mix(col.r, read(tNow, at(u.add(uPx.mul(vec2(1.6, -1)).mul(px).div(uRect.zw)))).r, 0.6));
      const g = pow(max(dot(col, vec3(0.3, 0.6, 0.1)), 1e-4), 0.4545), dq0 = vec2(vU.x.mul(uRect.z).div(uPx.x), vU.y.mul(uRect.w).div(uPx.y)).div(px.mul(5)), dq = vec2(dq0.x.mul(0.8).add(dq0.y.mul(0.6)), dq0.x.mul(-0.6).add(dq0.y.mul(0.8))), dots = float(0.5).add(cos(dq.x.mul(6.283)).add(cos(dq.y.mul(6.283))).mul(0.25));
      const gq = (floor(g.mul(5).add(0.25).add(dots.mul(0.5)))).div(5);
      const gq2 = mix(gq, g, smoothstep(0.5, 0.75, g).mul(0.75));
      col.mulAssign(pow(max(gq2, 0.06).div(g), 2.2)); col.assign(mix(col, press, edge(u, px.mul(1.7)).mul(0.95))); col.assign(mix(vec3(0.03, 0.008, 0.04), col.mul(vec3(1.04, 0.98, 0.86)), 0.96));
    }).ElseIf(style.equal(7), () => {   // cheap print: five flat tones drawn as dots, warm paper
      col.assign(max(col, 0));
      const g = pow(max(dot(col, vec3(0.3, 0.6, 0.1)), 1e-4), 0.4545), dq0 = vec2(vU.x.mul(uRect.z).div(uPx.x), vU.y.mul(uRect.w).div(uPx.y)).div(px.mul(6.2)), dq = vec2(dq0.x.mul(0.7071).add(dq0.y.mul(0.7071)), dq0.x.mul(-0.7071).add(dq0.y.mul(0.7071))), dots = float(0.5).add(cos(dq.x.mul(6.283)).add(cos(dq.y.mul(6.283))).mul(0.25)), w = float(0.16);
      const t = g.mul(5), b = floor(t), gq = b.add(smoothstep(dots.sub(w), dots.add(w), fract(t))).div(5);
      col.mulAssign(pow(max(mix(gq, g, 0.35), 0.05).div(g), 2.2)); col.assign(mix(vec3(dot(col, vec3(0.3, 0.6, 0.1))), col, 1.12));
      col.assign(mix(col, vec3(0.01, 0.006, 0.012), edge(u, px.mul(1.9)).mul(0.95))); col.assign(mix(vec3(0.022, 0.012, 0.016), col.mul(vec3(1.03, 0.98, 0.88)), 0.97));
    }).ElseIf(style.equal(3), () => {   // op art: a drawn line, nothing else
      col.assign(mix(col, vec3(0.004), edge(u, px.mul(1.1)).mul(0.9)));
    }).ElseIf(style.equal(6), () => {   // inferno: heat round the edges, soot in the corners
      col.addAssign(halo(u, px.mul(10), float(0.45)).mul(vec3(1, 0.72, 0.45)).mul(0.8)); col.assign(mix(col, vec3(0.01, 0.002, 0.004), edge(u, px).mul(0.55)));
      col.mulAssign(float(1).sub(smoothstep(0.35, 0.75, length(c)).mul(0.3)));
    }).ElseIf(style.equal(5), () => {   // outer space: crisp, a soft close glow, a hairline round every shape
      const q = uPx.mul(px).div(uRect.zw);
      const near = read(tNow, at(u.add(vec2(q.x, 0)))).rgb.add(read(tNow, at(u.sub(vec2(q.x, 0)))).rgb).add(read(tNow, at(u.add(vec2(0, q.y)))).rgb).add(read(tNow, at(u.sub(vec2(0, q.y)))).rgb).mul(0.25);
      col.assign(max(col.add(clamp(nowC.sub(near), -0.12, 0.12).mul(0.55)), 0)); col.addAssign(halo(u, px.mul(2.6), float(0.6)).mul(0.28));
      col.assign(mix(col, vec3(0.006, 0.004, 0.02), edge(u, px.mul(0.8)).mul(0.6))); col.mulAssign(float(1).sub(smoothstep(0.45, 0.8, length(c)).mul(0.22)));
    }).ElseIf(style.equal(4), () => {   // stained glass: a wide halo and a hard lead
      col.addAssign(halo(u, px.mul(7), float(0.8)).mul(0.5)); col.assign(mix(col, vec3(0.004, 0.003, 0.01), edge(u, px.mul(1.8))));
    });
    // The photograph takes nothing painted over it, and falls off at the corners as a lens does; every other style gets the frame's fall-off.
    If(style.equal(98), () => { col.assign(nowC.mul(float(1).sub(uFrame.mul(2.4).mul(smoothstep(0.34, 0.86, length(c)))))); })
      .Else(() => { col.mulAssign(float(1).sub(uFrame.mul(smoothstep(0.4, 0.8, length(c))))); });
    return vec4(max(col, 0), 1);
  });
}

/** The copy to film: the lens curve of a photograph, the film curve of the cinema, the strobe guard's own darkening, the colour drained out of a
 *  story scene, the tone and grain of the picture, and the transfer to the screen. Every line is the GLSL's copy shader. */
export function copyPass(o) {
  const { tNow, tCalm, uKeep, uFilm, uLens, uTone, look } = o;
  const { uTime, uGray } = look;
  return fullScreen((vU) => {
    const aces = (cc) => {
      // The film curve of the cinema (ACES, after Stephen Hill's fit).
      let c = vec3(
        cc.r.mul(0.59719).add(cc.g.mul(0.35458)).add(cc.b.mul(0.04823)),
        cc.r.mul(0.076).add(cc.g.mul(0.90834)).add(cc.b.mul(0.01566)),
        cc.r.mul(0.0284).add(cc.g.mul(0.13383)).add(cc.b.mul(0.83777)));
      c = c.mul(c.add(0.0245786)).sub(0.000090537).div(c.mul(c.mul(0.983729).add(0.432951)).add(0.238081));
      return clamp(vec3(c.r.mul(1.60475).sub(c.g.mul(0.53108)).sub(c.b.mul(0.07367)), c.r.mul(-0.10208).add(c.g.mul(1.10813)).sub(c.b.mul(0.00605)), c.r.mul(-0.00327).sub(c.g.mul(0.07276)).add(c.b.mul(1.07602))), 0, 1);
    };
    // Bright colours ease into white instead of hitting a wall; everything darker stays exactly as it was painted (Khronos neutral).
    const film = (c) => {
      const p = max(c.r, max(c.g, c.b)), out = vec3(c).toVar();
      If(p.greaterThanEqual(0.9), () => {
        const n = float(1).sub(float(0.01).div(p.sub(0.8))), h = min(c, 1);
        out.assign(mix(c.mul(n).div(p), h, 0.6));
        out.assign(mix(out, vec3(n), float(1).sub(float(1).div(p.sub(n).mul(0.08).add(1)))));
      });
      return out;
    };
    const c0 = read(tNow, vU).rgb;
    const c = (select(uLens.greaterThan(0), aces(c0.mul(uLens).div(0.6)), select(uFilm.greaterThan(0.5), film(c0), min(c0, 1)))).toVar();
    const k = read(tCalm, vU).rg;
    c.mulAssign(k.r.add(0.004).div(k.g.add(0.004)));
    const inside = vU.x.greaterThan(uKeep.x).and(vU.y.greaterThan(uKeep.y)).and(vU.x.lessThan(uKeep.x.add(uKeep.z))).and(vU.y.lessThan(uKeep.y.add(uKeep.w)));
    c.assign(mix(c, vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))).mul(vec3(0.94, 0.98, 1.06)), select(inside, float(0), uGray)));
    const l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    c.assign(max(mix(vec3(l), c, uTone.x), 0)); c.assign(mix(c, c.mul(c).mul(vec3(3).sub(c.mul(2))), uTone.y));
    c.addAssign(hash(vU.mul(917).add(fract(uTime))).sub(0.5).mul(0.018).mul(c).mul(uTone.z));
    // sRGBTransferOETF: the game's copy has always written the screen's own transfer itself (the renderer adds none to a node draw).
    const s = clamp(c, 0, 1).toVar();
    s.assign(select(s.lessThanEqual(0.0031308), s.mul(12.92), s.pow(vec3(1 / 2.4)).mul(1.055).sub(0.055)));
    return vec4(s, 1);
  });
}

// ---------- Finish: contact shade from the depth, the glow chain, the sun's shafts, clean edges, the cubic upscale and AMD FSR 1.
/** Contact shade (scalable ambient obscurance): how much of the space right above a point is taken up by something else. From the depth alone,
 *  at half size. o: tDepth, uRect, uInv (the camera's inverse projection), uPx, uSpan, uN (how many looks round). */
export function aoPass(o) {
  const { tDepth, uRect, uInv, uPx, uSpan, uN } = o;
  const webgpuZ = o.webgpuZ ?? uniform(0, 'float');   // 1 under a WebGPURenderer, whose clip-space z already runs -1..1; postRun.js writes it
  return fullScreen((vU) => {
    // The middle of the pixel the depth belongs to, or flat ground would shade itself. The quarter keeps points on a border from falling either way.
    const pos = (u0) => {
      const q = uPx.div(uRect.zw), u = floor(clamp(u0, 0.001, 0.999).div(q).add(0.25)).add(0.5).mul(q), d = read(tDepth, uRect.xy.add(u.mul(uRect.zw))).r;
      // A normalised depth is remapped to [-1,1]; WebGPU's own clip-space z already runs from -1 at the near plane to 1 at the far, so it is left as it is.
      const p = uInv.mul(vec4(u.mul(2).sub(1), select(webgpuZ.greaterThan(0.5), d, d.mul(2).sub(1)), 1));
      return p.xyz.div(p.w);
    };
    const out = vec4(1, 1e4, 0, 1).toVar(), raw = read(tDepth, uRect.xy.add(vU.mul(uRect.zw))).r;
    If(raw.lessThan(0.999999), () => {
      const P = pos(vU), z = P.z.negate(), fade = smoothstep(110, 45, z);
      If(fade.greaterThan(0), () => {
        const e = uPx.div(uRect.zw);
        const l = P.sub(pos(vU.sub(vec2(e.x, 0)))), r = pos(vU.add(vec2(e.x, 0))).sub(P), b = P.sub(pos(vU.sub(vec2(0, e.y)))), t = pos(vU.add(vec2(0, e.y))).sub(P);   // the GLSL's l, r, b, t
        const N = normalize(cross(select(abs(l.z).lessThan(abs(r.z)), l, r), select(abs(b.z).lessThan(abs(t.z)), b, t)));
        const R = float(0.55).add(z.mul(0.012)), px = clamp(R.mul(uSpan).div(z), 3, 110), turn = dither(fragCoord()).mul(6.28318);   // the GLSL's ordered dither, one spelling
        const sum = float(0).toVar();
        Loop({ start: 0, end: 16, type: 'int', name: 'i' }, ({ i }) => {
          If(i.toFloat().lessThan(uN), () => {
            const a = float(i).add(0.5).div(uN), k = a.mul(18.85).add(turn), v = pos(vU.add(vec2(cos(k), sin(k)).mul(a).mul(px).mul(e))).sub(P);
            const vv = dot(v, v), vn = dot(v, N).sub(0.02).sub(z.mul(0.003)), f = max(R.mul(R).sub(vv), 0).div(R.mul(R));
            sum.addAssign(f.mul(f).mul(f).mul(max(vn, 0)).div(float(0.02).mul(R).add(vv)).mul(R));
          });
        });
        out.assign(vec4(mix(1, clamp(float(1).sub(sum.mul(2.6).div(uN)), 0, 1), fade), z, 0, 1));
      }).Else(() => { out.assign(vec4(1, z, 0, 1)); });
    });
    return out;
  });
}
/** The soft shade that follows the contact shade, so its dots do not show. o: tNow (the contact shade), uPx, uRect. */
export function aoSoftPass(o) {
  const { tNow, uPx, uRect } = o;
  return fullScreen((vU) => {
    const at = uRect.xy.add(vU.mul(uRect.zw)), lo = uRect.xy.add(uPx.mul(0.5)), hi = uRect.xy.add(uRect.zw).sub(uPx.mul(0.5)), z = read(tNow, at).g, s = float(0).toVar(), w = float(0).toVar();
    Loop({ start: 0, end: 4, type: 'int', name: 'y' }, ({ y }) => Loop({ start: 0, end: 4, type: 'int', name: 'x' }, ({ x }) => {
      const q = read(tNow, clamp(at.add(vec2(x, y).sub(1.5).mul(uPx)), lo, hi)).rg, k = max(1e-3, float(1).sub(abs(q.g.sub(z)).div(float(0.12).add(z.mul(0.03)))));
      s.addAssign(q.r.mul(k)); w.addAssign(k);
    }));
    return vec4(s.div(w), z, 0, 1);
  });
}
/** Glow, first step: the bright parts only, shrunk a little, so a wide glow has no ghosts. o: tNow, uPx, uRect. */
export function glowFirstPass(o) {
  const { tNow, uPx, uRect, uMuch, uCut } = o;
  const T = (u, x, y) => read(tNow, clamp(uRect.xy.add(u.mul(uRect.zw)).add(vec2(x, y).mul(uPx)), uRect.xy.add(uPx.mul(0.5)), uRect.xy.add(uRect.zw).sub(uPx.mul(0.5)))).rgb;
  const hot = (c0) => {
    const c = clamp(c0, 0, 6), l = dot(c, vec3(0.25, 0.6, 0.15)).mul(0.55).add(max(c.r, max(c.g, c.b)).mul(0.45)), k = clamp(l.sub(0.85).sub(uCut), 0, 0.4).toVar();
    k.assign(k.mul(k).div(1.6));
    // The GLSL writes `c *= ...` and then divides by `1.+dot(c,...)` of the ALREADY scaled colour, so the scaled colour is used twice.
    const cm = c.mul(max(k, l.sub(1.05).sub(uCut)));
    return cm.div(max(l, 1e-4)).div(float(1).add(dot(cm, vec3(0.25, 0.6, 0.15))));
  };
  return fullScreen((vU) => vec4(hot(T(vU, -1, -1)).add(hot(T(vU, 1, -1))).add(hot(T(vU, -1, 1))).add(hot(T(vU, 1, 1))).mul(0.25).mul(uMuch), 1));
}
/** Glow, then down: the picture shrunk a step, from nine taps, so it stays round and soft. */
export function glowDownPass(o) {
  const { tNow, uPx, uRect } = o;
  const T = (u, x, y) => read(tNow, clamp(uRect.xy.add(u.mul(uRect.zw)).add(vec2(x, y).mul(uPx)), uRect.xy.add(uPx.mul(0.5)), uRect.xy.add(uRect.zw).sub(uPx.mul(0.5)))).rgb;
  return fullScreen((vU) => {
    const a = T(vU, -1, -1).add(T(vU, 1, -1)).add(T(vU, -1, 1)).add(T(vU, 1, 1)), b = T(vU, -2, -2).add(T(vU, 2, -2)).add(T(vU, -2, 2)).add(T(vU, 2, 2)), c = T(vU, 0, -2).add(T(vU, -2, 0)).add(T(vU, 2, 0)).add(T(vU, 0, 2));
    return vec4(a.mul(0.125).add(b.mul(0.03125)).add(c.mul(0.0625)).add(T(vU, 0, 0).mul(0.125)), 1);
  });
}
/** Glow, back up: the picture grown a step and added to the one below it. Additive, as the GLSL's up pass was. */
export function glowUpPass(o) {
  const { tNow, uPx, uRect } = o;
  const T = (u, x, y) => read(tNow, clamp(uRect.xy.add(u.mul(uRect.zw)).add(vec2(x, y).mul(uPx)), uRect.xy.add(uPx.mul(0.5)), uRect.xy.add(uRect.zw).sub(uPx.mul(0.5)))).rgb;
  return fullScreen((vU) => {
    const a = T(vU, -1, -1).add(T(vU, 1, -1)).add(T(vU, -1, 1)).add(T(vU, 1, 1)), c = T(vU, 0, -1).add(T(vU, -1, 0)).add(T(vU, 1, 0)).add(T(vU, 0, 1));
    return vec4(a.mul(0.0625).add(c.mul(0.125)).add(T(vU, 0, 0).mul(0.25)), 1);
  }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
}
/** The sun's shafts: from every point, how much open sky lies on the way to the sun. o: tNow, tDepth, uRect, uSun (x, y, how much), uWide. */
export function raysPass(o) {
  const { tNow, tDepth, uRect, uSun, uWide } = o;
  return fullScreen((vU) => {
    const d = uSun.xy.sub(vU), s = vec2(uWide, 1), n = dither(fragCoord()), sum = vec3(0).toVar();
    Loop({ start: 0, end: 18, type: 'int', name: 'i' }, ({ i }) => {
      const u = vU.add(d.mul(float(i).add(n).div(18)));
      If(u.x.greaterThan(0.002).and(u.y.greaterThan(0.002)).and(u.x.lessThan(0.998)).and(u.y.lessThan(0.998)), () => {
        const a = uRect.xy.add(u.mul(uRect.zw));
        sum.addAssign(clamp(read(tNow, a).rgb, 0, 1.5).mul(step(0.999999, read(tDepth, a).r)).mul(smoothstep(0.5, 0.05, length(u.sub(uSun.xy).mul(s)))));
      });
    });
    return vec4(sum.div(18).mul(0.55).mul(uSun.z).mul(smoothstep(1.1, 0.1, length(d.mul(s)))), 1);
  }, { transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
}
/** Clean edges for whatever the samples in the scene cannot catch: patterns, glowing lines and the drawn outlines. o: tNow, uPx, uClean, uCrisp. */
export function edgesPass(o) {
  const { tNow, uPx, uClean, uCrisp } = o;
  const L = (c) => dot(c, vec3(0.299, 0.587, 0.114));
  return fullScreen((vU) => {
    const m = read(tNow, vU).rgb, ca = read(tNow, vU.add(vec2(-1, -1).mul(uPx))).rgb, cb = read(tNow, vU.add(vec2(1, -1).mul(uPx))).rgb, cc = read(tNow, vU.add(vec2(-1, 1).mul(uPx))).rgb, cd = read(tNow, vU.add(uPx)).rgb;
    const M = L(m), a = L(ca), b = L(cb), c = L(cc), d = L(cd), base = m.toVar();
    const lo = min(M, min(min(a, b), min(c, d))), hi = max(M, max(max(a, b), max(c, d)));
    If(uClean.greaterThanEqual(0.5).and(hi.sub(lo).greaterThanEqual(max(0.09, hi.mul(0.22)))), () => {
      let g = vec2(a.add(b).sub(c).sub(d).negate(), a.add(c).sub(b).sub(d));
      g = clamp(g.div(min(abs(g.x), abs(g.y)).add(max(a.add(b).add(c).add(d).mul(0.03125), 0.0078))), -4, 4).mul(uPx);
      const A = read(tNow, vU.sub(g.div(6))).rgb.add(read(tNow, vU.add(g.div(6))).rgb).mul(0.5);
      const B = A.mul(0.5).add(read(tNow, vU.sub(g.mul(0.5))).rgb.add(read(tNow, vU.add(g.mul(0.5))).rgb).mul(0.25));
      const aa = select(L(B).lessThan(lo).or(L(B).greaterThan(hi)), A, B);
      base.assign(mix(aa, m, 0.25));
    });
    const s = base.add(base.sub(ca.add(cb).add(cc).add(cd).mul(0.25)).mul(uCrisp));
    return vec4(clamp(s, min(m, min(min(ca, cb), min(cc, cd))), max(m, max(max(ca, cb), max(cc, cd)))), 1);   // crisper, never past its own neighbours
  });
}
/** Upscaling: a sharp cubic that keeps edges crisp, held between its neighbours so nothing rings. o: tNow, uPx (one of the small picture). */
export function growPass(o) {
  const { tNow, uPx } = o;
  return fullScreen((vU) => {
    const p = vU.div(uPx), c = floor(p.sub(0.5)).add(0.5), f = p.sub(c);
    const w0 = f.mul(f.mul(float(1).sub(f.mul(0.5))).sub(0.5)), w1 = float(1).add(f.mul(f).mul(f.mul(1.5).sub(2.5))), w2 = f.mul(f.mul(float(2).sub(f.mul(1.5))).add(0.5)), w3 = f.mul(f).mul(f.mul(0.5).sub(0.5));
    const w = w1.add(w2), a = c.sub(1).mul(uPx), b = c.add(w2.div(w)).mul(uPx), d = c.add(2).mul(uPx);
    const m = read(tNow, b).rgb, t = read(tNow, vec2(b.x, a.y)).rgb, l = read(tNow, vec2(a.x, b.y)).rgb, r = read(tNow, vec2(d.x, b.y)).rgb, o0 = read(tNow, vec2(b.x, d.y)).rgb;
    const s = m.mul(w.x).mul(w.y).add(t.mul(w.x).mul(w0.y)).add(l.mul(w0.x).mul(w.y)).add(r.mul(w3.x).mul(w.y)).add(o0.mul(w.x).mul(w3.y)).div(w.x.mul(w.y).add(w.x.mul(w0.y)).add(w0.x.mul(w.y)).add(w3.x.mul(w.y)).add(w.x.mul(w3.y)));
    return vec4(clamp(s, min(m, min(min(t, l), min(r, o0))), max(m, max(max(t, l), max(r, o0)))), 1);
  });
}
/** AMD FidelityFX Super Resolution 1, first step: twelve neighbours weighed by a small lens turned and stretched along the edge they lie on. One
 *  picture at a time, so nothing can smear. Written anew after AMD's published method (Copyright (c) 2021 Advanced Micro Devices, Inc., MIT
 *  licence, see docs/1-architecture.md). o: tNow, uPx (one of the small picture). */
export function fsrPass(o) {
  const { tNow, uPx } = o;
  return fullScreen((vU) => {
    const F = floor(vU.div(uPx).sub(0.5)), p = vU.div(uPx).sub(0.5).sub(F);
    const dir = vec2(0).toVar(), len = float(0).toVar(), sum = vec3(0).toVar(), wei = float(0).toVar();
    const T = (x, y) => read(tNow, F.add(vec2(x, y)).add(0.5).mul(uPx)).rgb, Y = (c) => c.g.add(c.r.add(c.b).mul(0.5));
    const b = T(0, -1), c = T(1, -1), e = T(-1, 0), f = T(0, 0), g = T(1, 0), h = T(2, 0), i = T(-1, 1), j = T(0, 1), k = T(1, 1), l = T(2, 1), n0 = T(0, 2), o0 = T(1, 2);
    const yf = Y(f), yg = Y(g), yj = Y(j), yk = Y(k);
    const turn = (w, up, left, mid, right, down) => { const d = vec2(right.sub(left), down.sub(up)), m = max(vec2(max(abs(right.sub(mid)), abs(mid.sub(left))), max(abs(down.sub(mid)), abs(mid.sub(up)))), 1e-5), kk = clamp(abs(d).div(m), 0, 1); dir.addAssign(d.mul(w)); len.addAssign(dot(kk.mul(kk), vec2(w))); };
    turn(float(1).sub(p.x).mul(float(1).sub(p.y)), Y(b), Y(e), yf, yg, yj); turn(p.x.mul(float(1).sub(p.y)), Y(c), yf, yg, Y(h), yk);
    turn(float(1).sub(p.x).mul(p.y), yf, Y(i), yj, yk, Y(n0)); turn(p.x.mul(p.y), yg, yj, yk, Y(l), Y(o0));
    const r2 = dot(dir, dir); dir.assign(select(r2.lessThan(3.0517578e-5), vec2(1, 0), dir.div(sqrt(r2))));
    len.mulAssign(0.5); len.assign(len.mul(len));
    const L2 = vec2(float(1).add(float(1).div(max(abs(dir.x), abs(dir.y))).sub(1).mul(len)), float(1).sub(len.mul(0.5))), lob = float(0.5).sub(len.mul(0.29)), clp = float(1).div(lob);
    // Each neighbour is weighed from where it lies relative to this spot inside its pixel: the GLSL taps at (o - p), twelve of them.
    const tap = (ox, oy, cc0) => { const o = vec2(ox, oy).sub(p), v = vec2(dot(o, dir), dot(o, vec2(dir.y.negate(), dir.x))).mul(L2), q = min(dot(v, v), clp), a = lob.mul(q).sub(1), bb = q.mul(0.4).sub(1), w = bb.mul(bb).mul(1.5625).sub(0.5625).mul(a).mul(a); sum.addAssign(cc0.mul(w)); wei.addAssign(w); };
    tap(0, -1, b); tap(1, -1, c); tap(-1, 0, e); tap(0, 0, f); tap(1, 0, g); tap(2, 0, h); tap(-1, 1, i); tap(0, 1, j); tap(1, 1, k); tap(2, 1, l); tap(0, 2, n0); tap(1, 2, o0);
    // The lens is centred on the spot's own pixel, as F's offset: the GLSL taps at (o - p) from the pixel's middle.
    return vec4(clamp(sum.div(wei), min(min(f, g), min(j, k)), max(max(f, g), max(j, k))), 1);
  });
}
/** AMD FSR 1, second step: crisper at the screen's own size, as much as each spot can take without going past black or white. */
export function crispPass(o) {
  const { tNow, uPx, uMuch } = o;
  return fullScreen((vU) => {
    const e = read(tNow, vU).rgb, b = read(tNow, vU.sub(vec2(0, uPx.y))).rgb, h = read(tNow, vU.add(vec2(0, uPx.y))).rgb, d = read(tNow, vU.sub(vec2(uPx.x, 0))).rgb, f = read(tNow, vU.add(vec2(uPx.x, 0))).rgb;
    const lo = min(min(b, h), min(d, f)), hi = max(max(b, h), max(d, f)), a = min(lo, e).div(max(hi.mul(4), vec3(1e-4))), c = float(1).sub(max(hi, e)).div(min(lo.mul(4).sub(4), vec3(-1e-4)));
    const q = max(a.negate(), c), k = max(-0.1875, min(max(q.r, max(q.g, q.b)), 0)).mul(uMuch);
    return vec4(clamp(k.mul(b.add(d).add(f).add(h)).add(e).div(k.mul(4).add(1)), 0, 1), 1);
  });
}
