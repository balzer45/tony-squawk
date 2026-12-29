// The photographic surfaces of a car race, as nodes: the road, the verge, the kerbs, the lines, the walls and the leaves (motor/photo.js's
// dress() and its six bodies), and the shade under a tyre and a body that lift with the car (photo.js's soft() and underCar()). Phase 5 of the
// WebGPU migration.
// Every one of them starts from a grain picture (a stone or a blade relief) and a small picture of dice, and works out the same three things the
// GLSL wrote over three of three's shader chunks: the surface's colour, how rough it is, and the way the grain leans its normal. A node
// material is built from the graph instead, so the whole chain is written here rather than patched into a shader.
import { Fn, If, float, int, vec2, vec3, vec4, mix, smoothstep, clamp, floor, fract, abs, min, max, pow, sin, cos, length, dot, attribute, varying, positionWorld, positionView, normalWorld, normalView, uv, texture, uniform, select, fwidth, dFdx, dFdy, Discard } from 'three/tsl';
import { MeshStandardNodeMaterial, MeshBasicNodeMaterial, DoubleSide } from 'three/webgpu';
import * as THREE from 'three';
import { shineNode } from './lit.js';

/** The GLSL's `dice()` picture read the way photo.js's NOISE string reads it: a value from 0 to 1, smoothed between its own pixels. The
 *  picture is 256 by 256, and a read is `textureLod(tDice, (i+f+.5)/256., 0)` — the picture is its own mip, so it is one plain read. */
export const diceTools = (diceTex) => {
  const pn = Fn(([p]) => { const i = floor(p), f = fract(p), s = f.mul(f).mul(float(3).sub(f.mul(2))); return texture(diceTex, i.add(s).add(0.5).div(256), 0).r; });
  return { pn };
};
// Use the pixel footprint to filter distant grain. Never drag the ground along with the car.
export const grainTools = (grainTex, diceTex) => {
  const grain = Fn(([p, k]) => texture(grainTex, p.mul(k)));
  return { grain, still: grain, ...diceTools(diceTex) };
};

export function photoSurface(kind, { source, base = source?.color ?? new THREE.Color(), grainTex, diceTex, uClock, uTone, wet = 0, frost = 0 } = {}) {
  const tone = uTone?.isNode ? uTone : uniform(uTone ?? new THREE.Vector2(), 'vec2');
  // The graph reads vertex colours itself. Keep the paint and depth bias from the original material.
  const m = new MeshStandardNodeMaterial({ roughness: kind === 'soil' ? 1 : 0.92, side: DoubleSide });
  if (source) {
    for (const key of ['map', 'side', 'polygonOffset', 'polygonOffsetFactor', 'polygonOffsetUnits']) m[key] = source[key];
    m.userData.layer = source.userData.layer;
  }
  const vW = varying(positionWorld, 'vW'), vTr = Fn(({ geometry }) => geometry.hasAttribute('uv') ? varying(uv(), 'vTr') : vec2(0))();
  const wetU = uniform(wet, 'float');
  const { grain, still, pn } = grainTools(grainTex, diceTex);
  void frost;
  const colour = Fn(({ geometry }) => {
    const own = geometry.hasAttribute('color') ? varying(attribute('color', 'vec3'), 'vColor') : uniform(base, 'color'), c = own.toVar();
    if (m.map) c.mulAssign(texture(m.map).rgb);
    // A road is drawn with its two tones and no colour of its own; the others keep the mesh's colour as the GLSL started from diffuseColor.
    if (kind === 'road') {
      const rub = (geometry.hasAttribute('color') ? clamp(own.rgb.dot(vec3(0.3, 0.6, 0.1)).negate().add(tone.x).div(max(tone.x.sub(tone.y), 0.001)), 0, 1) : float(0.12)).toVar(),
        G = grain(vW.xz, 0.64), G2 = still(vec2(vW.z, vW.x).add(7.3), 0.18), P = vW.xz;
      const lane = vTr.x.mul(46), streak = pn(vec2(lane, vTr.y.mul(0.35))).mul(0.6).add(pn(vec2(lane.mul(2.7), vTr.y.mul(0.9))).mul(0.4));
      rub.mulAssign(streak.mul(0.78).add(0.52));
      const marb = clamp(float(1).sub(rub.mul(1.4)).mul(smoothstep(0.12, 0.38, rub)).mul(smoothstep(0.64, 0.82, pn(P.mul(4.4)).mul(0.65).add(G.b.mul(0.35)))), 0, 1);
      const px = max(length(dFdx(vW)), length(dFdy(vW)));
      const tar = vec3(min(tone.x, 0.27)).mul(select(tone.x.greaterThan(0.2), vec3(1.03, 1, 0.94), vec3(1, 1, 1.03))).toVar();
      const joint = select(tone.x.greaterThan(0.22), smoothstep(0.022, 0, abs(fract(vTr.y.mul(0.65)).sub(0.5))).mul(float(1).sub(smoothstep(0.04, 0.18, px))), float(0));
      const patchy = pn(P.mul(0.045)).sub(0.5).mul(0.34).add(pn(P.mul(0.31)).sub(0.5).mul(0.2)).add(pn(P.mul(1.9)).sub(0.5).mul(0.12));
      tar.mulAssign(patchy.add(1).mul(G.b.mul(0.74).add(0.60)).mul(G2.b.sub(0.45).mul(0.3).add(1)).mul(float(1).sub(joint.mul(0.36))));
      tar.assign(mix(tar, vec3(0.018, 0.018, 0.021).mul(G.b.mul(0.52).add(0.76)), clamp(rub.mul(0.94), 0, 0.92)));
      tar.assign(mix(tar, vec3(0.014), marb.mul(0.7)));
      const pool = select(tone.x.greaterThan(-1).and(wetU.greaterThan(0)), smoothstep(0.62, 0.68, pn(P.mul(0.13)).mul(0.58).add(pn(P.mul(0.47).add(3)).mul(0.34)).add(pn(P.mul(2.1)).mul(0.08)).add(wetU.mul(0.10)).sub(rub.mul(0.14))).mul(min(1, wetU.mul(2.4))), float(0)).toVar();
      tar.mulAssign(float(1).sub(min(1, wetU.mul(1.5)).mul(0.52)));
      tar.assign(mix(tar, tar.mul(0.45), pool));
      c.assign(tar);
      void marb;
    } else {
      // The other five bodies read the grain the same way and keep the colour the mesh carries, so they are written once, surface by surface.
      const surface = SURFACES[kind];
      c.assign(surface(vW, vTr, c, { grain, still, pn, uClock }));
    }
    return c;
  })();
  // Roughness and the way the grain leans the normal: each surface's own numbers, the GLSL's.
  const px = max(length(dFdx(vW)), length(dFdy(vW)));
  m.colorNode = colour;
  m.roughnessNode = kind === 'road' ? float(0.92) : SURFACE_ROUGH[kind](vW, vTr, rough0(kind), { grain, still, pn, uClock, px, wet });
  return shineNode(m);
}
// A base roughness the surfaces start from (photoKit() sets the material's own before dress() runs).
const rough0 = (kind) => ({ soil: 1, curb: 0.62, line: 0.4, wall: 0.75, leaves: 0.8 }[kind] ?? 0.92);

/** Each surface's colour, the GLSL body it was: `vW` the world spot, `vTr` its own uv, `c` its colour. */
const SURFACES = {
  soil: (vW, vTr, c, { grain, still, pn }) => {
    const P = vW.xz, stony = smoothstep(0, 0.10, c.r.sub(c.g).div(max(c.r, 0.001)).add(0.02)), G = grain(P, 0.44), G2 = still(vec2(P.y, P.x).add(3), 0.09);
    const mow = stony.oneMinus().mul(sin(P.x.mul(0.78).add(P.y.mul(0.62)).mul(0.52))).mul(0.055), rake = stony.mul(sin(vTr.x.mul(26).add(pn(P.mul(0.4)).mul(2)))).mul(0.07);
    const a = pn(P.mul(0.021)).sub(0.5).mul(0.56).add(pn(P.mul(0.09)).sub(0.5).mul(0.4)).add(pn(P.mul(0.6).add(3)).sub(0.5).mul(0.25)).add(mow).add(rake);
    c.mulAssign(mix(vec3(0.62, 0.66, 0.52), vec3(0.74), stony));
    c.mulAssign(a.add(1).mul(G.b.mul(1.05).add(0.46)).mul(G2.b.sub(0.4).mul(0.35).add(1)));
    c.assign(mix(c, c.mul(vec3(1.35, 1.1, 0.6)), clamp(float(0.3).add(pn(P.mul(0.035).add(9)).sub(0.5).mul(1.5)), 0, 0.7).mul(stony.oneMinus())));
    return c;
  },
  curb: (vW, vTr, c, { grain, pn }) => {
    const G = grain(vW.xz, 0.52), tooth = sin(vTr.y.mul(37.699)), n = pn(vW.xz.mul(1.7)).mul(0.55).add(pn(vW.xz.mul(7)).mul(0.45)), apex = float(1).sub(smoothstep(0.05, 0.82, vTr.x));
    const worn = smoothstep(0.48, 0.74, n.add(G.b.sub(0.5).mul(0.35)).add(apex.mul(0.18))), scuff = apex.mul(smoothstep(0.36, 0.68, pn(vec2(vTr.x.mul(4), vTr.y.mul(2.4)).add(vW.xz.mul(0.18)))));
    c.mulAssign(G.b.mul(0.22).add(0.82).mul(tooth.mul(0.07).add(0.93)));
    c.assign(mix(c, vec3(0.24, 0.235, 0.23).mul(G.b.mul(0.6).add(0.65)), worn.mul(0.72)));
    c.assign(mix(c, vec3(0.035, 0.035, 0.04), scuff.mul(0.78)));
    return c;
  },
  line: (vW, vTr, c, { grain, pn }) => {
    const G = grain(vW.xz, 0.62), worn = smoothstep(0.50, 0.78, pn(vW.xz.mul(2.3)).mul(0.6).add(pn(vW.xz.mul(11)).mul(0.25)).add(G.b.mul(0.22)));
    c.mulAssign(G.b.mul(0.2).add(0.74)); c.assign(mix(c, vec3(0.10), worn.mul(0.78))); return c;
  },
  wall: (vW, vTr, c, { grain, pn }) => {
    const q = vec2(vW.x.add(vW.z), vW.y), G = grain(q, 0.3), run = pn(vec2(q.x.mul(0.9), q.y.mul(0.25))).mul(0.6).add(pn(vec2(q.x.mul(4), q.y.mul(0.6))).mul(0.4)), rub = smoothstep(0.65, 0.18, vW.y.sub(floor(vW.y))).mul(smoothstep(0.56, 0.82, pn(q.mul(1.8))));
    c.mulAssign(G.b.mul(0.36).add(0.72).mul(float(1).sub(smoothstep(0.45, 0.85, run).mul(0.38))).mul(float(1).sub(rub.mul(0.45))));
    c.mulAssign(float(1).sub(pn(vec2(q.x.mul(0.05), 2)).mul(0.25)));
    return c;
  },
  leaves: (vW, vTr, c, { grain, pn }) => {
    const q = vW.xz.mul(0.8).add(vec2(vW.y.mul(0.63), vW.y.mul(0.41))), G = grain(q, 0.34);
    c.mulAssign(vec3(0.66, 0.68, 0.58).mul(G.b.mul(1.3).add(0.32)).mul(pn(vW.xz.mul(0.6).add(vW.y)).mul(0.4).add(0.8)));
    return c;
  },
};
/** Each surface's roughness, the GLSL body it was: `px` the size of a pixel in the world, `wet` how wet the road is. */
const SURFACE_ROUGH = {
  road: () => float(0.92),
  soil: (vW, vTr, base, { grain }) => { const G = grain(vW.xz, 0.44); return float(1); void G; },
  curb: (vW, vTr, base, { grain, pn }) => { const G = grain(vW.xz, 0.52), n = pn(vW.xz.mul(1.7)).mul(0.55).add(pn(vW.xz.mul(7)).mul(0.45)), apex = float(1).sub(smoothstep(0.05, 0.82, vTr.x)), worn = smoothstep(0.48, 0.74, n.add(G.b.sub(0.5).mul(0.35)).add(apex.mul(0.18))); return clamp(mix(0.34, 0.88, worn).add(G.a.sub(0.5).mul(0.18)), 0.22, 0.98); },
  line: (vW, vTr, base, { grain, pn }) => { const G = grain(vW.xz, 0.62), worn = smoothstep(0.50, 0.78, pn(vW.xz.mul(2.3)).mul(0.6).add(pn(vW.xz.mul(11)).mul(0.25)).add(G.b.mul(0.22))); return float(0.48).add(worn.mul(0.42)); },
  wall: (vW, vTr, base, { grain }) => { const q = vec2(vW.x.add(vW.z), vW.y), G = grain(q, 0.3); return float(0.58).add(G.a.mul(0.36)); },
  leaves: () => float(0.8),
};

/** The soft shade beside a tyre, and the shadow of a whole body that lifts with the car. The GLSL is photo.js's soft() and underCar(); the
 *  `lift` a chassis shadow fades by is the car's own number, written each frame. */
export function carShade({ kind = 'soft', k = 1, grand = false } = {}) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: kind === 'soft' ? -6 : -5, polygonOffsetUnits: kind === 'soft' ? -6 : -5 });
  const u = uv();
  if (kind === 'soft') { m.colorNode = vec4(0, 0, 0, Fn(() => { const q = u.sub(0.5).mul(2), r = length(q.mul(vec2(1.06, 0.94))), core = smoothstep(0.64, 0.12, r), halo = smoothstep(1, 0.14, abs(q.x)).mul(smoothstep(1, 0.12, abs(q.y))); return clamp(core.mul(0.58).add(halo.mul(0.42)), 0, 1).mul(k); })()); return m; }
  const lift = varying(attribute('lift', 'float'), 'vL'), box = Fn(([p, b, s]) => { const d = abs(p).sub(b); return float(1).sub(smoothstep(s.negate(), s, max(d.x, d.y))); });
  m.colorNode = Fn(() => {
    const p = vec2(u.x.sub(0.5).mul(grand ? 2.46 : 2.58), u.y.sub(0.5).mul(grand ? 5.96 : 5.46)), l = clamp(float(1).sub(lift.mul(1.85)), 0.35, 1.06);
    if (grand) {
      const sp = float(0.22).add(max(0, lift).mul(1.4)), fl = box(p.sub(vec2(0, -0.42)), vec2(0.78, 1.38), sp), ns = box(p.sub(vec2(0, 1.72)), vec2(mix(0.28, 0.12, clamp(p.y.sub(0.8).div(1.85), 0, 1)), 0.92), sp.mul(0.85));
      const fw = box(p.sub(vec2(0, 2.43)), vec2(0.91, 0.24), sp.mul(0.75)).mul(0.72), rw = box(p.sub(vec2(0, -2.16)), vec2(0.53, 0.36), sp.mul(0.8)).mul(0.74);
      return vec4(0, 0, 0, max(max(fl.mul(0.9), ns.mul(0.78)), max(fw, rw)).mul(l).mul(0.86));
    }
    const sp = float(0.24).add(max(0, lift).mul(1.4)), corner = length(max(abs(p).sub(vec2(0.76, 2.14)), vec2(0))).sub(0.22);
    const body = float(1).sub(smoothstep(sp.negate(), sp, corner)), core = float(1).sub(smoothstep(-0.18, 0.28, max(abs(p.x).sub(0.72), abs(p.y).sub(1.95))));
    return vec4(0, 0, 0, body.mul(0.56).add(core.mul(0.44)).mul(l).mul(0.88));
  })();
  return m;
}


/** A tree's spray of leaves: the picture's own alpha is the leaf, darkened by where it stands and by the sky above it. The GLSL is
 *  motor/photo.js's tree() body. `map` is the spray picture; the card carries no colour of its own, so the picture's own is the colour. */
export function photoLeaf(map, { part = false, diceTex = null } = {}) {
  const m = new MeshStandardNodeMaterial({ side: DoubleSide, roughness: 0.85, alphaTest: 0.42 });
  const vW = varying(positionWorld, 'vW'), vN = varying(normalWorld, 'vN'), tx = texture(map, uv());
  const { pn } = diceTools(diceTex ?? new THREE.Texture());
  m.colorNode = Fn(() => {
    const cover = clamp(tx.a.sub(0.42).div(max(fwidth(tx.a), 0.02)).add(0.5), 0, 1);
    return vec4(tx.rgb.mul(vec3(1.0, 1.02, 0.86)).mul(pn(vW.xz.mul(0.23).add(vW.y.mul(0.4))).mul(0.5).add(0.75)).mul(smoothstep(-0.6, 0.7, vN.normalize().y).mul(0.45).add(0.55)), cover);
  })();
  m.opacityNode = Fn(() => clamp(tx.a.sub(0.42).div(max(fwidth(tx.a), 0.02)).add(0.5), 0, 1))();
  void part;
  m.userData.leaf = true;
  return m;
}

export default { diceTools, grainTools, photoSurface, carShade, photoLeaf };
