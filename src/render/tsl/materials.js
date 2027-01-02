// The world's lit materials as nodes: the road, the land and the scenery, built from the shared patterns in ink.js and drawn by either
// renderer (the WebGL node bridge now, WebGPURenderer from Phase 6). This is the node twin of trackMaterial(), groundMaterial() and
// propMaterial() in psychedelia.js; the GLSL stays until every style has been compared with it on both backends. Styles 0 to 7 are drawn
// here, 8 to 19 by skins.js beside it, so every one of the twenty styles is painted and none comes out black.
// A material built here keeps its own set of look colours, so two split-screen panes in two worlds cannot repaint each other.
import { Fn, If, Discard as TSLDiscard, float, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, sin, atan, length, select, varying, attribute, referenceAttribute, positionWorld, normalWorld, cameraPosition, positionGeometry, cos } from 'three/tsl';
import { MeshStandardNodeMaterial, MeshBasicNodeMaterial } from 'three/webgpu';
import { shineNode } from './lit.js';
import { placedFn, instanced } from './bits.js';
import * as THREE from 'three';
import { coreRoad, coreGround, snowed, grain, grained, grainedGloss, hash as hashOf, inkWith, lin, liquid as liquidOf, noise, pane as paneOf, lead as leadOf, fbm as fbmOf, wire, bar, blaze, lookIn, VELVET, PRESS, SOOT, CHALK, TRIP } from './ink.js';
import { skinRoad, skinGround, skinProp } from './skins.js';
import { freshRoad, freshGround, freshProp, isFresh } from './skins2.js';

/** How far away fine patterns still show: 1 underfoot, 0 far off. The GLSL fades them the same way, so nothing shimmers at speed. */
/** The last style with a hand-written branch in the node shaders. skins.js's node twin takes over after it. */
const LAST_CORE = 7;
const nearOf = (vW) => float(1).sub(smoothstep(60, 220, length(vW.sub(cameraPosition))));

/** The road, the kerbs and the barriers. Reads aTrk: x distance along the road, y across it, z which kind of surface, w half the width. */
export function trackMaterialNode() {
  const mat = new MeshStandardNodeMaterial({ roughness: 0.85, side: THREE.DoubleSide });   // no vertexColors: three would lay the mesh's own grey over the finished paint, and every road came out dark. The pattern reads that colour itself.
  // Interpolation can leave a wall just below 7. Round as the GLSL does before choosing its paint, gloss or grain.
  const vTrk = varying(attribute('aTrk', 'vec4'), 'vTrk'), vW = varying(positionWorld, 'vW'), vC = varying(attribute('color', 'vec3'), 'vColor');
  const built = Fn((builder) => {
    const L = lookIn(builder), s = vTrk.x, d = vTrk.y, kind = vTrk.z.add(0.5).toInt(), h = vTrk.w, vCol = vC;
    const deep = mix(L.roadA, L.roadB, sin(s.mul(0.01)).mul(0.5).add(0.5)), c = vCol.toVar(), g = float(0.12).toVar();
    // Kerbs, barriers, ramps, pads, vents, lava and the start line are drawn below, as the GLSL orders it, so a start line keeps the mesh's own
    // chequer and a boost pad is never painted over by a style.
    If(L.style.lessThanEqual(LAST_CORE), () => { const out = coreRoad(L, kind, s, d, h, h, deep, vW, c); c.assign(out.xyz); g.assign(out.w); });
    // Styles 8 to 19 are skins.js's, ported branch for branch: the same surfaces, in the same order, with the same constants.
    const far = float(1).sub(smoothstep(60, 220, length(vW.sub(cameraPosition))));
    If(L.style.greaterThan(LAST_CORE), () => {
      // The GLSL starts every style of skins.js from a dark and a light tone of its own hue, as coreRoad() does for the core styles.
      const A = deep.toVar(), B = mix(deep, inkWith(L)(s.mul(0.0016).add(TRIP.uTime.mul(0.03))), 0.5).toVar();
      If(kind.equal(1), () => { A.assign(lin(vec3(0.86, 0.48, 0.08))); B.assign(lin(vec3(1, 0.82, 0.3))); })
        .ElseIf(kind.equal(2), () => { A.assign(lin(vec3(0, 0.34, 0.6))); B.assign(lin(vec3(0.25, 0.95, 0.88))); })
        .ElseIf(kind.equal(3), () => { A.assign(inkWith(L)(floor(d.mul(0.5).add(0.5)).mul(0.2)).mul(0.32)); B.assign(inkWith(L)(floor(d.mul(0.5).add(0.5)).mul(0.2)).mul(0.7)); })
        .ElseIf(kind.equal(4), () => { A.assign(lin(vec3(0.52, 0.76, 1))); B.assign(lin(vec3(0.88, 0.97, 1))); })
        .ElseIf(kind.equal(5), () => { A.assign(lin(vec3(0.24, 0.11, 0.1))); B.assign(lin(vec3(0.55, 0.29, 0.12))); })
        .ElseIf(kind.equal(8), () => { A.assign(inkWith(L)(s.mul(0.004).add(0.4)).mul(0.25)); B.assign(inkWith(L)(s.mul(0.004).add(0.4)).mul(0.6)); })
        .ElseIf(kind.equal(13), () => { A.assign(lin(vec3(0.7, 0.79, 1))); B.assign(lin(vec3(0.97, 0.98, 1))); })
        .ElseIf(kind.equal(15), () => { A.assign(lin(vec3(0.28, 0.24, 0.27))); B.assign(lin(vec3(0.52, 0.46, 0.48))); });
      If(L.style.equal(4), () => { If(kind.equal(4), () => { A.assign(lin(vec3(0.13, 0.34, 0.78))); B.assign(lin(vec3(0.5, 0.78, 0.98))); }).ElseIf(kind.equal(13), () => { A.assign(lin(vec3(0.58, 0.6, 0.86))); B.assign(lin(vec3(0.86, 0.84, 0.98))); }); })
        .ElseIf(kind.equal(4).or(kind.equal(13)), () => { A.assign(A.mul(0.66)); B.assign(B.mul(0.72)); });   // dazzling snow makes every passing line a flash
      // A barrier's height above the road is in the place where a road spot has its distance across (World.js's quad()).
      If(isFresh(L.style), () => { const out = freshRoad(L, kind, s, d, h, d, A, B, deep, far); c.assign(out.xyz); g.assign(out.w); })
        .Else(() => { const out = skinRoad(L, kind, s, d, h, d, d, vW, A, B, deep, far); c.assign(out.xyz); g.assign(out.w); });
    });
    If(kind.equal(10), () => { c.assign(vCol); g.assign(0.12); });   // the start line and the marks on the road: as coloured by the mesh, in every style
    // Kerbs are the brightest thing on the ground, so the edge always reads; the warning corners stay the same in every style.
    If(kind.equal(6).and(L.style.lessThanEqual(LAST_CORE)), () => {
      const style = L.style, gap = select(style.equal(1), inkWith(L)(s.mul(0.012).sub(TRIP.uTime.mul(0.12))).mul(0.22), select(style.equal(2), lin(vec3(1, 0.93, 0.74)), vec3(1)));
      const dye = select(style.equal(3), L.ink.element(1), select(style.greaterThanEqual(6), L.ink.element(0), inkWith(L)(s.mul(0.012).sub(TRIP.uTime.mul(0.12)))));
      const gap2 = select(style.greaterThanEqual(6), lin(vec3(1, 0.9, select(style.equal(6), float(0.55), float(0.72)))), gap);
      c.assign(mix(gap2, dye, step(0.5, fract(s.mul(0.05))))); g.assign(select(style.equal(1), float(1.5), float(0.75)));
    });
    If(kind.equal(7).and(L.style.lessThanEqual(LAST_CORE)), () => {   // barriers; the later styles have drawn their own
      const style = L.style, y = vW.y.mul(0.9);
      c.assign(inkWith(L)(s.mul(0.006).add(vW.y.mul(0.09)).sub(TRIP.uTime.mul(0.08)))); g.assign(0.42);
      If(style.equal(1), () => { const w = wire(y.add(sin(s.mul(0.09)).mul(0.25)), 0.16); c.assign(mix(VELVET, c, w)); g.assign(w.mul(1.5).add(0.1)); })
      .ElseIf(style.equal(2), () => { c.assign(inkWith(L)(floor(y.mul(1.6).add(sin(s.mul(0.07)).mul(0.5))).mul(0.2).add(floor(s.mul(0.02)).mul(0.4)))); })
      .ElseIf(style.equal(3), () => { c.assign(mix(SOOT, CHALK, bar(y.mul(1.3).add(sin(s.mul(0.06)).mul(0.8))))); g.assign(0.15); })
      .ElseIf(style.equal(4), () => { const q = paneOf(vec2(s.mul(0.12), vW.y.mul(0.5))); c.assign(inkWith(L)(q.y).mul(float(1.1).sub(q.z.mul(0.4))).mul(float(1).sub(leadOf(q.x, 0.05)))); g.assign(0.7); })
      .ElseIf(style.equal(6), () => { const f = fbmOf(vec2(s.mul(0.05), y.mul(0.8).sub(TRIP.uTime.mul(0.35)))); c.assign(blaze(f.mul(0.75).add(sin(s.mul(0.045)).mul(0.15)).add(0.25), L)); g.assign(0.55); })
      .ElseIf(style.equal(7), () => { const row = floor(y.mul(3.2)), b = fract(vec2(s.mul(0.42).add(row.mul(0.5)), y.mul(3.2))).sub(0.5), id = hashOf(vec2(floor(s.mul(0.42).add(row.mul(0.5))), row)); c.assign(mix(lin(vec3(0.78, 0.62, 0.36)), lin(vec3(0.95, 0.82, 0.54)), id.mul(mix(0.4, 1, nearOf(vW))))); c.assign(mix(c, PRESS, smoothstep(0.4, 0.47, max(abs(b.x), abs(b.y))).mul(nearOf(vW)).mul(0.85))); g.assign(0.16); })   // sandbags
      .ElseIf(style.equal(5), () => { const w = smoothstep(0.3, 0.24, length(fract(vec2(s.mul(0.125), y.mul(0.9).add(0.05))).sub(0.5).mul(vec2(2.2, 1)))); c.assign(mix(lin(vec3(0.1, 0.09, 0.2)), inkWith(L)(floor(s.mul(0.125)).mul(0.2)), w.mul(0.9))); g.assign(w.mul(0.9).add(0.12)); });
    });
    If(kind.equal(7).and(vCol.r.greaterThan(0.9)).and(vCol.g.lessThan(0.3)), () => { c.assign(mix(vec3(1), lin(vec3(1, 0.1, 0.2)), step(0.5, fract(s.mul(0.05))))); g.assign(0.8); });   // corner warning, same in every style
    If(kind.equal(9), () => { const ch = fract(s.add(abs(d).mul(0.7)).mul(0.13).sub(TRIP.uTime.mul(0.5))), nr = smoothstep(9, 24, length(vW.sub(cameraPosition))); c.assign(mix(lin(vec3(0.1, 0.05, 0.2)), lin(vec3(1, 0.78, 0.05)), mix(sin(ch.mul(6.2832)).mul(0.09).add(0.5), smoothstep(0.45, 0.5, ch), nr))); g.assign(0.5); })
    .ElseIf(kind.equal(11), () => { const ch = fract(s.add(abs(d).mul(0.8)).mul(0.45).sub(TRIP.uTime.mul(1.6))), nr = smoothstep(8, 18, length(vW.sub(cameraPosition))); c.assign(mix(lin(vec3(0, 0.25, 0.35)), lin(vec3(0.35, 1, 0.95)), mix(sin(ch.mul(6.2832)).mul(0.12).add(0.6), smoothstep(0.42, 0.5, ch), nr))); g.assign(1.1); })   // boost pad
    .ElseIf(kind.equal(12), () => {   // geyser vent
      const r = length(vec2(s, d)), rg = smoothstep(0.2, 0, abs(fract(r.mul(0.8).sub(TRIP.uTime.mul(0.7))).sub(0.5)));
      c.assign(mix(lin(vec3(0.12, 0.03, 0.05)), lin(vec3(1, 0.35, 0.02)), rg.mul(step(r, 2.9)))); g.assign(0.9);
      If(r.greaterThan(2.9), () => { TSLDiscard(); });
    }).ElseIf(kind.equal(14), () => {   // lava, the same in every style: glowing seams between dark crusts, sliding along
      const n = liquidOf(vec2(d, s.mul(0.2)).mul(0.16).add(vec2(0, TRIP.uTime.mul(0.1))), TRIP.uTime.mul(0.7));
      c.assign(mix(lin(vec3(1, 0.34, 0.02)), lin(vec3(1, 0.72, 0.12)), smoothstep(0.42, 0.3, n))); c.assign(mix(c, lin(vec3(0.2, 0.03, 0.02)), smoothstep(0.52, 0.62, n).mul(0.85))); g.assign(0.85);
    });
    // Grain last, as the GLSL does: it lightens the colour and calms the gloss, and is what makes a painted surface feel painted. It is
    // worked out once and read twice, so the colour and the gloss can never disagree about how rough this spot is.
    return vec4(grained(c, grainSpot(vTrk, vW), length(vW.sub(cameraPosition))), g);
  })();
  mat.colorNode = built.xyz; mat.emissiveNode = built.xyz.mul(built.w); mat.roughnessNode = clamp(float(0.85).sub(grainedGloss(glossOf(vTrk.z.add(0.5).toInt()), grainSpot(vTrk, vW), length(vW.sub(cameraPosition)))), 0.12, 1);
  return shineNode(mat);
}
/** The grain coordinates of the road: long along the way, so it streams past instead of flickering. */
const grainSpot = (trk, w) => select(trk.z.add(0.5).toInt().equal(7).or(trk.z.add(0.5).toInt().equal(8)), vec2(trk.x.mul(1.6), w.y.mul(5)), vec2(trk.y.mul(8), trk.x.mul(3)));

/** The gloss a road spot has: a little for a plain road, more for ice and glass, none for the roughest run-off. */
const glossOf = (kind) => select(kind.equal(0).or(kind.equal(3)), float(0.16), select(kind.equal(2).or(kind.equal(4)), float(0.5), select(kind.equal(11), float(0.3), float(0))));
/** The land under everything. */
export function groundMaterialNode() {
  const mat = new MeshStandardNodeMaterial({ roughness: 1 });
  const vW = varying(positionWorld, 'vW');
  const built = Fn((builder) => {
    const L = lookIn(builder), dist = length(vW.sub(cameraPosition)), c = vec3(0).toVar(), glow = float(0.14).toVar();
    If(L.style.lessThanEqual(LAST_CORE), () => { const out = coreGround(L, vW.xz, dist); c.assign(out.xyz); glow.assign(out.w); });
    // Styles 8 to 19 are skins.js's: the same land, in the same order, with the same constants.
    If(L.style.greaterThan(LAST_CORE), () => {
      const near = float(1).sub(smoothstep(90, 260, dist));
      If(isFresh(L.style), () => { const out = freshGround(L, vW.xz, dist, near); c.assign(out.xyz); glow.assign(out.w); })
        .Else(() => { const out = skinGround(L, vW.xz, dist, near); c.assign(out.xyz); glow.assign(out.w); });
      snowed(L, vW.xz, c, glow);
    });
    return vec4(grained(c, vW.xz.mul(2.2), dist), glow);
  })();
  // The land is matte everywhere: its roughness is the graphics setting's grain on the GLSL side, and here it is simply 1.
  mat.colorNode = built.xyz; mat.emissiveNode = built.xyz.mul(built.w); mat.roughnessNode = float(1);
  return mat;
}

/** Scenery: concentric bands that crawl up the object. shift/scale/glowAmt are the same three numbers propMaterial() takes. */
export function propMaterialNode(shift = 0.2, scale = 0.35, glowAmt = 0.25) {
  const mat = new MeshStandardNodeMaterial({ roughness: 0.7 });
  // A prop drawn many times over keeps its own number, taken from where its instance stands, exactly as the GLSL reads the fourth column
  // of instanceMatrix under #ifdef USE_INSTANCING; a prop drawn once has no such matrix, so its number is 0 as the GLSL's fallback leaves it.
  // Whether a mesh is instanced is fixed when the shader is built, so the choice is made once, not per pixel.
  const vL = varying(positionGeometry, 'vL'), vUp = varying(normalWorld.normalize(), 'vUpNorm');
  const vId = varying((Fn((builder) => { if (builder.object?.isInstancedMesh !== true) return float(0); const at = referenceAttribute('instanceMatrix', 'mat4').element(3); return fract(at.x.mul(0.137).add(at.z.mul(0.071))); }))(), 'vId');
  const built = Fn((builder) => {
    const L = lookIn(builder), style = L.style, an = atan(vL.z, vL.x), r = length(vL.xz).mul(scale).add(vL.y.mul(scale * 0.8)).add(sin(an.mul(3).add(TRIP.uTime.mul(0.6))).mul(0.3).mul(scale).mul(select(style.equal(4), float(0), float(1))));
    const b = r.sub(TRIP.uTime.mul(select(style.equal(4), float(0), float(0.12)))).mul(3), id = floor(b);
    const dye = inkWith(L)(id.mul(0.2).add(vId).add(shift)).toVar(), glow = float(glowAmt).toVar();
    If(style.greaterThan(LAST_CORE), () => {
      If(isFresh(style), () => { const sk = freshProp(L, vL, an, b, vId, shift, scale); dye.assign(sk.xyz); glow.assign(sk.w); })
        .Else(() => { const sk = skinProp(L, vL, an, b, vId, shift, scale); dye.assign(sk.xyz); glow.assign(sk.w); });
    })
    .ElseIf(style.equal(1), () => { const w = wire(b, 0.22); dye.assign(mix(VELVET.add(dye.mul(0.05)), inkWith(L)(floor(b.add(0.5)).mul(0.2).add(vId).add(shift)), w)); glow.assign(w.mul(1.3).add(0.2)); })
    .ElseIf(style.equal(2), () => { dye.assign(mix(dye, PRESS, wire(b, 0.13))); glow.assign(min(glow, 0.5)); })
    .ElseIf(style.equal(7), () => { dye.assign(mix(dye, dye.mul(0.62), step(0.55, fract(b)))); dye.assign(mix(dye, PRESS, wire(b, 0.1))); glow.assign(min(glow, 0.3)); })
    .ElseIf(style.equal(3), () => { dye.assign(mix(SOOT, CHALK, bar(b.mul(0.5)))); If(fract(vId.mul(7)).greaterThan(0.72), () => { dye.assign(mix(SOOT, L.ink.element(1), bar(b.mul(0.5)))); }); glow.assign(min(glow, 0.12)); })
    .ElseIf(style.equal(5), () => { const w = vL.y.mul(scale * 1.6).add(sin(an.mul(2).add(vL.y.mul(scale * 2)).add(TRIP.uTime.mul(0.2))).mul(0.5)).add(sin(an.mul(5).sub(vL.y.mul(scale * 3))).mul(0.25)); dye.assign(inkWith(L)(w.mul(0.35).add(vId).add(shift))); dye.assign(dye.mul(sin(w.mul(6)).mul(0.45).add(0.55))); dye.addAssign(inkWith(L)(vId.add(0.4)).mul(0.12)); glow.assign(max(glow, 0.3)); })
    .ElseIf(style.equal(6), () => { const f = noise(vec2(vL.x.mul(scale * 2).add(vId.mul(9)), vL.y.mul(scale * 1.6).sub(TRIP.uTime.mul(0.35)))).mul(0.6).add(noise(vec2(vL.z.mul(scale * 2.4), vL.y.mul(scale * 1.6).sub(TRIP.uTime.mul(0.25)))).mul(0.4)), lit = smoothstep(0.46, 0.6, f); dye.assign(mix(VELVET.mul(2).add(dye.mul(0.16)), blaze(f.sub(0.46).mul(0.9).add(0.5), L), lit)); glow.assign(lit.mul(0.8).add(0.15)); })
    .ElseIf(style.equal(4), () => { const seg = an.mul(1.2732).add(id.mod(2).mul(0.5)); dye.assign(inkWith(L)(hashOf(vec2(id, floor(seg))).add(vId).add(shift))); dye.assign(mix(dye, vec3(0.004, 0.003, 0.01), max(wire(b, 0.12), wire(seg, 0.1)))); glow.assign(max(glow, 0.35)); });
    // Snow on top at Christmas, and never on the sides: it lies still, so nothing blinks.
    const cap = L.snow.mul(smoothstep(0.42, 0.56, vUp.y.add(sin(an.mul(5).add(vId.mul(9))).mul(0.12))));
    dye.assign(mix(dye, vec3(0.78, 0.86, 0.97).mul(select(style.equal(1).or(style.equal(5)), float(0.55), float(0.85))), cap.mul(select(style.equal(6), float(0.5), float(0.92)))));
    glow.assign(mix(glow, 0.1, cap));
    return vec4(dye, glow);
  })();
  mat.colorNode = built.xyz; mat.emissiveNode = built.xyz.mul(built.w); mat.roughnessNode = clamp(float(0.7).sub(Fn((builder) => glossOfProp(lookIn(builder).style))()).add(0.05), 0.12, 1);
  return shineNode(mat);
}
/** Living fire, psychedelia.js's flameMaterial(): a lathe whose edge is eaten away by rising noise. H is its height. */
export function flameMaterialNode(H) {
  const m = new MeshBasicNodeMaterial({ side: 2 }), t = TRIP.uTime, vL = varying(positionGeometry, 'vL');
  const own = Fn((builder) => { const M = instanced(builder); if (!M) return float(0); const at = M.element(3); return fract(at.x.mul(0.137).add(at.z.mul(0.071))); }), vId = varying(own(), 'vId');
  m.positionNode = placedFn(() => { const p = positionGeometry, k = p.y.div(H), id = own(); return p.add(vec3(k.mul(k).mul(H * 0.16).mul(sin(t.mul(1.1).add(id.mul(30)).add(k.mul(3)))), 0, k.mul(k).mul(H * 0.12).mul(cos(t.mul(0.9).add(id.mul(20)).add(k.mul(2.5)))))); });
  m.colorNode = Fn((builder) => {
    const L = lookIn(builder), k = vL.y.div(H).toVar(), n = noise(vec2(vL.x.mul(5 / H).add(vId.mul(17)), k.mul(3.2).sub(t.mul(0.95)))).mul(0.55).add(noise(vec2(vL.z.mul(8 / H).add(vId.mul(9)), k.mul(5.5).sub(t.mul(1.3)))).mul(0.45)).toVar();
    If(k.greaterThan(n.mul(0.95).add(0.30)), () => { TSLDiscard(); });
    return blaze(clamp(float(1.12).sub(k.mul(0.95)).add(n.sub(0.5).mul(0.55)), 0.42, 1.15), L).mul(select(L.style.equal(3), float(0.8), float(1.1)));
  })();
  return m;
}
/** Shiny scenery reflects more of the sky: glass, crystal and mirror ball. Only the gloss changes, never how easy a bird is to see. */
const glossOfProp = (style) => select(style.equal(4), float(0.3), select(style.equal(5), float(0.15), float(0.1)));

export default { trackMaterialNode, groundMaterialNode, propMaterialNode, flameMaterialNode };
