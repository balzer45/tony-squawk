// What the resort is made of, as nodes: brick, boards, cut stone, plaster, rock, shingles, planks, asphalt and the rest, drawn once as small
// tiles with their own bumps and gloss and laid over everything by where it stands in the world (resort/real.js). Phase 3 of the WebGPU
// migration. The tiles are one stack of pictures, and a spot reads the picture its own kind names: in GLSL a sampler2DArray read with a
// layer, here texture(array, place, layer), the same read the same way.
//   aKind: which tile a corner (or a copy) is made of, a number from KIND, unless the whole thing is one kind.
import { Fn, If, float, int, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, length, select, attribute, varying, materialColor, vertexColor, instanceColor, positionWorld, positionLocal, normalWorld, positionView, cameraPosition, cameraProjectionMatrix, modelViewMatrix, texture, screenCoordinate, Discard, normalView, mat3, uniform, uniformArray, dot, atan, sin, sqrt, pow, normalize, cross, dFdx, dFdy, cameraViewMatrix, normalViewGeometry } from 'three/tsl';
import { MeshStandardNodeMaterial, MeshBasicNodeMaterial, BackSide } from 'three/webgpu';
import { shineNode } from './lit.js';
import * as THREE from 'three';
import { dither } from './ink.js';
import { uv } from 'three/tsl';
import { thinning, inTheWay } from './bits.js';
import { cut } from './ink.js';

/** Kinds from here on are no picture: lit glass 16, something smooth 17, water 18. */
const PICTURES = 16;

/** The stack of tile pictures (real.js's stack(), made once and shared) and the metres each tile covers. */
export const TILES = { array: null };
export const SPAN = [4, 3.2, 3.2, 7, 5, 15, 4.4, 3.6, 3.5, 6, 3.4, 9.6, 5, 6, 7, 3, 4, 4, 4];
/** The clock the water ripples read, pointed at real.js's own CLOCK by the door (setNow). */
export let NOW = uniform(0, 'float');
export const setNow = (n) => { NOW = n; };
/** The frost the material was asked for, and the window light at night. real.js writes these each frame, beside the GLSL's CLOCK and NIGHT. */
export const FROST = uniform(0, 'float'), NIGHT = uniform(0, 'float'), CAST = { on: uniform(0, 'float'), t: uniform(0, 'float'), a: uniform(new THREE.Color('#4a8aff'), 'color'), b: uniform(new THREE.Color('#ff5ab0'), 'color'), at: uniform(new THREE.Vector3(), 'vec3') };

/** The two noises the tiles use: a hash and a smooth value noise, laid the way the tile pictures are, so the sun, the rain and the years
 *  land on a wall in the same places. */
const rh = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
const rn = Fn(([p]) => { const i = floor(p), f = fract(p), s = f.mul(f).mul(float(3).sub(f.mul(2))); return mix(mix(rh(i), rh(i.add(vec2(1, 0))), s.x), mix(rh(i.add(vec2(0, 1))), rh(i.add(vec2(1, 1))), s.x), s.y); });

/** One tile read, and the axes it was laid on. Returns the tile (shade, slope across, slope up, gloss and joint as the picture packs them)
 *  and the two directions the surface runs in, so the bump follows it. The GLSL is the whole of real()'s color_fragment block. */
function laid(vAt, n, k, round) {
  const a = abs(n), q = vec2(0).toVar(), rt = vec3(1, 0, 0).toVar(), rb = vec3(0, 1, 0).toVar(), tile = vec4(0.6, 0.5, 0.5, 0.1).toVar();
  If(a.y.greaterThan(0.72), () => { q.assign(vAt.xz); rt.assign(vec3(1, 0, 0)); rb.assign(vec3(0, 0, 1)); })
    .Else(() => {
      If(round ? float(1) : k.equal(5), () => {
        If(a.x.greaterThan(a.z), () => { rt.assign(vec3(0, 0, 1)); q.assign(vec2(vAt.z, vAt.y)); }).Else(() => { rt.assign(vec3(1, 0, 0)); q.assign(vec2(vAt.x, vAt.y)); });
      }).Else(() => { rt.assign(vec3(n.z, 0, n.x.negate()).normalize()); q.assign(vec2(vAt.xz.dot(rt.xz), vAt.y)); });
      rb.assign(n.cross(rt).normalize()); If(rb.y.lessThan(0), () => { rb.assign(rb.negate()); });
    });
  const span = uniformArray(SPAN, 'float').element(k), u = q.div(span).toVar();
  If(k.lessThan(PICTURES), () => {
    tile.assign(texture(TILES.array, u).depth(k));
    If(k.equal(5).or(k.equal(8)).or(k.equal(12)).or(k.equal(14)).or(k.equal(9)).or(k.equal(4)), () => {
      const b = texture(TILES.array, u.yx.mul(0.31).add(0.37)).depth(k); tile.assign(mix(tile, b, select(k.equal(5), float(0.5), float(0.34))));
    });
  });
  return { tile, rt, rb, q, a };
}
/** The resort's surface colour: the tile over the mesh's own colour, the mortar in its joints, the weather on it, and the frost at
 *  Christmas. The GLSL is real()'s color_fragment block, whole. */
export function colourOf(vAt, n, k, vView, own, frost, round) {
  const { tile } = laid(vAt, n, k, round), res = vec3(own).toVar();
  const joint = step(0.5, tile.a).mul(tile.a.sub(0.5)).mul(2);
  res.mulAssign(tile.r.mul(1.6667));
  const mortar = vec3(0.42, 0.39, 0.35);
  res.assign(mix(res, mortar.mul(dot(res, vec3(0.33)).div(0.3).mul(0.9).add(0.4)), joint.mul(0.42).mul(float(1).sub(smoothstep(14, 60, length(vView))))));
  const big = rn(vAt.xz.mul(0.11).add(vAt.y.mul(0.07))).mul(0.6).add(rn(vAt.xz.mul(0.43).add(vAt.y.mul(0.31))).mul(0.4));
  res.mulAssign(big.mul(0.2).add(0.9));   // the sun, the rain and the years
  If(abs(n.y).lessThan(0.6).and(k.notEqual(8)).and(k.notEqual(16)), () => { res.mulAssign(mix(0.74, 1, smoothstep(0, 1.5, vAt.y.add(big.mul(0.5))))); });
  If(k.equal(16), () => {   // glass: dark, with a few curtains behind it
    const cur = smoothstep(0.35, 0.75, rn(floor(vAt.xz.mul(0.31)).add(floor(vAt.y.mul(0.2)))));
    res.assign(mix(vec3(0.018, 0.022, 0.028), vec3(0.11, 0.095, 0.075), cur.mul(0.5)));
  }).ElseIf(k.equal(18), () => { const dep = rn(vAt.xz.mul(0.06)); res.mulAssign(dep.mul(0.4).add(0.8)); });   // water
  const cold = FROST.mul(step(vAt.x, 3000)).mul(frost).mul(smoothstep(0.55, 0.85, n.y)).mul(smoothstep(0.40, 0.62, rn(vAt.xz.mul(0.55)).mul(0.55).add(rn(vAt.xz.mul(2.3)).mul(0.3)).add(rn(vAt.xz.mul(9)).mul(0.15))));
  If(k.notEqual(16).and(k.notEqual(17)).and(k.notEqual(18)).and(k.notEqual(8)), () => { res.assign(mix(res, vec3(0.82, 0.88, 0.96), cold.mul(0.9))); });
  return res;
}
/** The gloss of a resort surface: what the tile says, a little more for water and a window, and frost calms it. */
export function glossOf(vAt, vUp, k, frost = 1, round = false) {
  const { tile } = laid(vAt, vUp, k, round), g = select(tile.a.lessThan(0.5), tile.a.mul(2), float(0.04)).toVar();
  If(k.equal(16), () => { g.assign(0.95); }).ElseIf(k.equal(18), () => { g.assign(0.97); }).ElseIf(k.equal(17), () => { g.assign(0.72); }).ElseIf(k.equal(0), () => { g.assign(0.42); });
  const cold = FROST.mul(step(vAt.x, 3000)).mul(frost).mul(smoothstep(0.55, 0.85, vUp.y)).mul(smoothstep(0.40, 0.62, rn(vAt.xz.mul(0.55)).mul(0.55).add(rn(vAt.xz.mul(2.3)).mul(0.3)).add(rn(vAt.xz.mul(9)).mul(0.15))));
  If(k.notEqual(16).and(k.notEqual(17)).and(k.notEqual(18)).and(k.notEqual(8)), () => { g.mulAssign(float(1).sub(cold.mul(0.6))); });
  return mix(float(1), float(0.08), g);
}
/** The bump of a resort surface, from the slopes the picture packs, and the ripples on water. The GLSL is real()'s
 *  normal_fragment_maps block; a node material takes the normal it draws with, in the world. */
export function normalOf(vAt, n, k, round = false) {
  const { tile, rt, rb } = laid(vAt, n, k, round), out = vec3(n).toVar();
  If(k.lessThan(PICTURES), () => {
    const e = tile.gb.sub(0.5).mul(2); out.assign(n.add(rt.mul(e.x)).add(rb.mul(e.y)).normalize());
  }).ElseIf(k.equal(18), () => {   // water: slow ripples, finer nearer the eye
    const p = vAt.xz, a = vec2(NOW.mul(0.5), NOW.mul(0.32)), e = vec2(0.09, 0), fade = float(1).div(length(positionView).mul(0.02).add(1));
    const R = (q) => rn(q.mul(0.7).add(a)).mul(0.5).add(rn(q.mul(1.9).sub(a.mul(1.3))).mul(0.28)).add(rn(q.mul(5.1).add(a.yx.mul(2))).mul(0.12));
    const h0 = R(p), g = vec2(R(p.add(e.xy)).sub(h0), R(p.add(e.yx)).sub(h0)).mul(1.5).mul(fade);
    out.assign(vec3(g.x.negate(), 1, g.y.negate()).normalize());
  });
  return out;
}
/** The light the castle throws on a wall during the fireworks, added to the glow of a surface. The GLSL is real()'s
 *  emissivemap_fragment block. */
export function castleGlow(vAt, vUp, tileShade) {
  const w = vec3(0).toVar();
  If(CAST.on.greaterThan(0.01).and(abs(vUp.y).lessThan(0.75)), () => {
    const d = length(vAt.xz.sub(CAST.at.xy));
    If(d.lessThan(CAST.at.z).and(vAt.y.lessThan(45)), () => {
      const q = vec2(atan(vAt.x.sub(CAST.at.x), vAt.z.sub(CAST.at.y)).mul(9), vAt.y.mul(0.34)), kk = floor(CAST.t.div(9)).mod(3);
      const f = select(kk.lessThan(0.5), sin(q.y.mul(2).add(sin(q.x.mul(0.9).add(CAST.t)).mul(1.8)).sub(CAST.t.mul(2.4))).mul(0.5).add(0.5),
        select(kk.lessThan(1.5), smoothstep(0.35, 0.6, rn(q.mul(1.1).add(vec2(CAST.t.mul(0.5), CAST.t.mul(-0.9))))), step(0.5, fract(q.x.mul(0.28).add(q.y.mul(0.22)).sub(CAST.t.mul(0.25))))));
      w.assign(mix(CAST.a, CAST.b, f).mul(f.mul(0.75).add(0.25)).mul(CAST.on).mul(0.55).mul(float(1).sub(smoothstep(CAST.at.z.mul(0.7), CAST.at.z, d))).mul(tileShade().mul(1.2)));
    });
  });
  return w;
}
/** A window, lit at night: the one thing a wall gives off. */
export const windowGlow = (vAt, k) => { const w = vec3(0).toVar(); If(k.equal(16).and(NIGHT.greaterThan(0.01)), () => { const h = rh(floor(vAt.xz.mul(0.4)).add(floor(vAt.y.mul(0.28)).mul(7.3))); w.assign(mix(vec3(1, 0.62, 0.27), vec3(1, 0.8, 0.52), rh(vec2(h, 3.1))).mul(step(0.4, h)).mul(h.mul(0.4).add(0.35)).mul(NIGHT).mul(rn(vAt.xy.mul(3).add(vAt.z)).mul(0.2).add(0.8))); }); return w; };

/** The surfaces of the resort, as one lit material. kind: one kind for the whole thing, or null to read aKind per corner. round: shapes with
 *  bent sides. frost: how much frost at Christmas. part: it may stand right in front of the camera, so a few of its pixels thin out.
 *  The GLSL is real() in resort/real.js. */
export function realMaterial({ kind = null, round = false, frost = 1, part = false, flat = false } = {}) {
  // frost is the caller's own share (0 outside Christmas); FROST is the season itself, written by real.js each frame.
  const m = new MeshStandardNodeMaterial({ roughness: 0.55, flatShading: flat });
  const kk = kind === null ? attribute('aKind', 'float') : float(kind ?? 0), vAt = varying(positionWorld, 'vAt'), vUp = flat ? null : varying(normalWorld.normalize(), 'vUp'), vK = varying(kk, 'vKind');
  // Which way the surface faces: a thing with flat sides asks the picture itself, as the GLSL's FLAT_SHADED does.
  const facing = () => (flat ? normalize(cross(dFdx(vAt), dFdy(vAt))) : normalize(vUp)), kindAt = () => vK.add(0.5).toInt();
  m.colorNode = Fn((builder) => {
    const k = kindAt().toVar(); if (part) thinning(); else cut(k.equal(8).and(inTheWay()));   // leaves and hedges close to the eye thin out
    // The paint under the picture: glass, mortar and frost have a color of their own, so the paint comes first and not over the whole of it.
    let own = materialColor; if (m.vertexColors && builder.geometry?.hasAttribute('color')) own = own.mul(vertexColor().rgb); if (builder.object?.instanceColor) own = own.mul(instanceColor);
    return colourOf(vAt, facing().toVar(), k, positionView, own, frost, round); })();
  m.roughnessNode = Fn(() => glossOf(vAt, facing().toVar(), kindAt().toVar(), frost, round))();
  m.normalNode = Fn(() => cameraViewMatrix.transformDirection(normalOf(vAt, facing().toVar(), kindAt().toVar(), round)))();   // three reads a normalNode as seen from the camera
  m.emissiveNode = Fn(() => { const k = kindAt().toVar(), n = facing().toVar(); return windowGlow(vAt, k).add(castleGlow(vAt, n, () => laid(vAt, n, k, round).tile.r)); })();
  // three would lay the corner's and the copy's color over the finished surface once more.
  const plain = MeshStandardNodeMaterial.prototype.setupDiffuseColor;
  m.setupDiffuseColor = function (builder) { const o = builder.object, was = this.vertexColors, tint = o?.instanceColor; this.vertexColors = false; if (tint) o.instanceColor = null; try { plain.call(this, builder); } finally { this.vertexColors = was; if (tint) o.instanceColor = tint; } };
  m.userData.anisoTex = TILES.array;
  return shineNode(m);
}

/** The sky over the resort: a clear winter afternoon going to night, clouds that drift, the sun's own disc and the moon, and the castle's
 *  light painting the whole sky when the fireworks go up. The GLSL is resort/real.js's realSky(); NOW and NIGHT are that file's own clocks,
 *  pointed at by the door, and SUN is finish.js's sun. */
export function skyMaterial(sun, nowU, nightU) {
  const m = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false });
  // The sky's two clocks are the game's own objects, read live, so the sky darkens and the clouds drift the moment the resort writes them.
  const N2 = nowU ? uniform(nowU.value, 'float') : NOW, NIT = nightU ? uniform(nightU.value, 'float') : NIGHT;
  // The game writes its own objects; the copy reads them at the start of every frame the sky is drawn, so the numbers never disagree.
  const sync = () => { if (nowU) N2.value = nowU.value; if (nightU) NIT.value = nightU.value; };
  const vD = varying(positionLocal, 'vD'), uSun = uniform(sun, 'vec3');
  const h = Fn(([p0]) => { const p = fract(p0.mul(vec2(0.1031, 0.1030))).toVar(); p.addAssign(dot(p, p.yx.add(33.33))); return fract(p.x.add(p.y).mul(p.x)); });
  const n = Fn(([p]) => { const i = floor(p), f = fract(p), s = f.mul(f).mul(float(3).sub(f.mul(2))); return mix(mix(h(i), h(i.add(vec2(1, 0))), s.x), mix(h(i.add(vec2(0, 1))), h(i.add(vec2(1, 1))), s.x), s.y); });
  const f = Fn(([p0]) => { const p = p0.toVar(), s = float(0).toVar(), a = float(0.5).toVar(); for (let i = 0; i < 6; i++) { s.addAssign(a.mul(n(p))); p.assign(n(vec2(0)).mul(0).add(n(p.mul(vec2(1.6))))); a.mulAssign(0.5); } return s; });
  void f;
  const fbm6 = Fn(([p0]) => { const p = p0.toVar(), s = float(0).toVar(), a = float(0.5).toVar(); for (let i = 0; i < 6; i++) { s.addAssign(a.mul(n(p))); p.assign(vec2(p.x.mul(1.6).add(p.y.mul(1.2)), p.x.mul(-1.2).add(p.y.mul(1.6))).add(7.3)); a.mulAssign(0.5); } return s; });
  m.vertexNode = Fn(() => { const q = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(positionLocal, 1))); return vec4(q.x, q.y, q.w, q.w); })();
  m.colorNode = Fn(() => {
    const v = normalize(vD), up = max(v.y, 0).toVar(), s = max(dot(v, uSun), 0);
    const c = mix(vec3(0.50, 0.66, 0.84), vec3(0.085, 0.235, 0.56), float(1).sub(pow(2.7182818, up.mul(-3.4)))).toVar();
    c.assign(mix(c, vec3(0.80, 0.83, 0.86), pow(2.7182818, up.mul(-11)).mul(0.62)));
    c.addAssign(vec3(1, 0.82, 0.58).mul(pow(s, 7).mul(0.10).add(pow(s, 60).mul(0.28))));
    If(v.y.greaterThan(0.015), () => {
      const p = v.xz.div(v.y.add(0.16)).mul(1.15).add(vec2(N2.mul(0.0035), N2.mul(0.0012))).toVar();
      // The GLSL's `f(p*vec2(1.,1.5)+f(p*.7)*1.1)`.
      const d = fbm6(p.mul(vec2(1, 1.5)).add(fbm6(p.mul(0.7)).mul(1.1)));
      const k = smoothstep(0.50, 0.78, d).mul(smoothstep(0.015, 0.2, v.y)), tt = fbm6(p.mul(1.02).add(vec2(uSun.x, uSun.z).mul(0.09)));
      const lit = mix(vec3(0.60, 0.66, 0.75), vec3(1.12, 1.08, 1.02), clamp(d.sub(tt).mul(3.2).add(0.62), 0, 1));
      c.assign(mix(c, lit.add(vec3(1, 0.8, 0.55).mul(pow(s, 10).mul(0.25))), k.mul(0.82)));
    });
    c.assign(mix(c, vec3(9, 8, 6.4), smoothstep(0.99955, 0.99982, dot(v, uSun))));
    If(v.y.lessThan(0), () => { c.assign(mix(c, vec3(0.52, 0.55, 0.56), float(1).sub(smoothstep(-0.06, 0, v.y)))); });
    If(NIT.greaterThan(0.004), () => {
      const low = pow(2.7182818, up.mul(-5)), k = mix(vec3(0.006, 0.010, 0.030), vec3(0.050, 0.042, 0.075), low).add(vec3(0.09, 0.045, 0.02).mul(pow(2.7182818, up.mul(-16)))).toVar();
      const g = v.y.greaterThan(0.02).select(v.xz.div(v.y.add(0.35)).mul(46), vec2(0)), i = floor(g), f2 = fract(g).sub(0.5), rr = h(i), tw = float(0.7).add(sin(N2.mul(2).add(rr.mul(60))).mul(0.3)), o = vec2(h(i.add(7.1)), h(i.add(3.7))).mul(0.6).sub(0.3);
      k.addAssign(vec3(0.9, 0.95, 1).mul(step(0.86, rr)).mul(float(1).sub(smoothstep(0, 0.11, length(f2.sub(o))))).mul(tw).mul(rr.sub(0.8)).mul(6).mul(smoothstep(0.02, 0.25, v.y)));
      const mm = dot(v, uSun); k.addAssign(vec3(0.95, 0.97, 1).mul(1.5).mul(smoothstep(0.99935, 0.99955, mm)).mul(n(v.xy.mul(190)).mul(0.25).add(0.75)).add(vec3(0.12, 0.15, 0.22).mul(pow(max(mm, 0), 180).mul(0.8))));
      const dusk = NIT.mul(float(1).sub(NIT)).mul(4); c.assign(mix(c, k, NIT)); c.addAssign(vec3(0.62, 0.23, 0.10).mul(dusk).mul(0.5).mul(pow(2.7182818, up.mul(-4))).mul(pow(s, 2).mul(0.6).add(0.4)));
    });
    return vec4(c, 1);
  })();
  return { m, sync };
}


/** A leaf: a card with real gaps in it, its picture's own light, and the leaves right in front of the camera thinned out. The GLSL is
 *  resort/foliage.js's realKit() leaf material; `map` is the four-leaf sheet, `part` true for the small things that thin before the eye. */
export function leafMaterial(map, { part = true } = {}) {
  const m = new MeshStandardNodeMaterial({ side: 2, roughness: 0.78, alphaTest: 0.42 });   // no vertexColors: the card reads its color itself
  const c = varying(attribute('color', 'vec3'), 'vColor'), at = texture(map, uv());
  m.colorNode = Fn(() => {
    // Leaves close to the eye thin out, as the GLSL's discard does: thinning() adds its own discard to this stage.
    if (part) thinning();
    // tw.rgb /= max(tw.a,.25); diffuseColor.rgb *= tw.rgb*1.75; diffuseColor.a *= tw.a, on the colour the card carries.
    const tw = at, rgb = tw.rgb.div(max(tw.a, 0.25));
    return vec4(c.mul(rgb).mul(1.75), tw.a);
  })();
  m.normalNode = normalViewGeometry;   // a leaf is lit the same from both sides, as in the GLSL. No opacityNode: three would multiply the picture's own see-through part in twice, and half the leaves would fall

  m.userData.leaf = true;
  m.userData.anisoTex = map;
  return m;
}

export default { TILES, SPAN, FROST, NIGHT, CAST, realMaterial, colourOf, glossOf, normalOf, skyMaterial, leafMaterial };
