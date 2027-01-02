// The ground of the two games that stand on islands, as nodes: a golf hole and the sea round it (party/golfSet.js's groundOf() and water()),
// and the island of Mingo Royale (party/isleSet.js's hills()). Each writes the same numbers as the GLSL it stands beside; neither may drift.
import { Fn, If, Loop, Discard, float, int, vec2, vec3, vec4, mix, step, smoothstep, clamp, floor, fract, abs, min, max, sin, cos, length, dot, fwidth, attribute, varying, positionGeometry, positionWorld, cameraPosition, texture, uniform, uniformArray } from 'three/tsl';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import * as THREE from 'three';
import { TRIP, hash, noise, fbm, flower, bar, wire, curls } from './ink.js';

const rgb = (c) => new THREE.Vector3(c.r, c.g, c.b);
const inside = (d) => clamp(float(0.5).sub(d.div(max(fwidth(d), 1e-4))), 0, 1);
const edgeLine = (d, w) => { const a = max(fwidth(d), 1e-4).toVar(), e = max(float(w), a.mul(0.8)).toVar(); return float(1).sub(smoothstep(e, e.add(a), abs(d))); };
/** A material whose pattern hands back its color in xyz and its glow in w, worked out once per spot. */
const painted = (m, build) => { const p = Fn(build)(); m.colorNode = p.xyz; m.emissiveNode = p.xyz.mul(p.w); return m; };

/** A golf hole, painted by its own shapes. U is groundOf()'s own set of uniforms. */
export function golfGround(U) {
  const arr = (u, type) => uniformArray(u.value, type), solid = arr(U.uSolid, 'vec4'), fair = arr(U.uFair, 'vec4'), E = arr(U.uE, 'vec4'), R = arr(U.uR, 'vec2'), tone = uniformArray(U.uTone.value.map(rgb), 'vec3');
  const count = uniform(U.uCount.value), wide = uniform(U.uWide.value), pin = uniform(U.uPin.value), lit = uniform(U.uGlow.value, 'float'), G = U.uSolid.value.length, N = U.uE.value.length;
  const seg = (g, p) => { const d = g.zw.sub(g.xy), t = clamp(dot(p.sub(g.xy), d).div(max(dot(d, d), 1e-4)), 0, 1); return length(p.sub(g.xy).sub(d.mul(t))); };
  return painted(new MeshStandardNodeMaterial({ roughness: 0.95, side: THREE.DoubleSide }), () => {
    const vG = varying(positionGeometry, 'vG'), p = vG.xz.toVar(), far0 = () => float(1e3).toVar(), land = far0(), lawn = far0(), green = far0(), sand = far0(), pond = far0(), box = far0(), T = (i) => tone.element(int(i));
    Loop(G, ({ i }) => { If(float(i).lessThan(count.x), () => { land.assign(min(land, seg(solid.element(i), p).sub(wide.x).sub(wide.y))); }); If(float(i).lessThan(count.y), () => { lawn.assign(min(lawn, seg(fair.element(i), p).sub(wide.x))); }); });
    Loop(N, ({ i }) => { If(float(i).lessThan(count.z), () => {
      const o = E.element(i), r = R.element(i), q = p.sub(o.xy).toVar(), c = cos(r.x).toVar(), s = sin(r.x).toVar(), k = r.y;
      const d = length(vec2(q.x.mul(c).sub(q.y.mul(s)), q.x.mul(s).add(q.y.mul(c))).div(o.zw)).sub(1).mul(min(o.z, o.w)).toVar();
      If(k.lessThan(0.5), () => { land.assign(min(land, d)); }).ElseIf(k.lessThan(1.5), () => { lawn.assign(min(lawn, d)); }).ElseIf(k.lessThan(2.5), () => { green.assign(min(green, d)); }).ElseIf(k.lessThan(3.5), () => { sand.assign(min(sand, d)); }).ElseIf(k.lessThan(4.5), () => { pond.assign(min(pond, d)); }).Else(() => { box.assign(min(box, d)); });
    }); });
    const far = float(1).sub(smoothstep(70, 190, length(vG.sub(cameraPosition)))), c = vec3(0).toVar();
    // rough: two tones and a scatter of daisies; fairway: mown in stripes; green: mown both ways
    const g = p.mul(0.13).add(vec2(3.7, 1.3)).toVar(), id = hash(floor(g)).toVar(), f = flower(g, 6, id.mul(6)).toVar(), some = step(0.62, id).mul(far);
    c.assign(mix(T(2), T(3), smoothstep(0.46, 0.54, noise(p.mul(0.16))))); c.assign(mix(c, mix(T(2), T(7), 0.2), inside(f.mul(8).add(1.2)).mul(some))); c.assign(mix(c, T(3).mul(0.8), inside(length(fract(g).sub(0.5)).sub(0.07).mul(8)).mul(some)));
    const q = fbm(p.mul(0.045).add(5)).toVar(), a = fwidth(q).mul(1.5).add(0.004); c.assign(mix(c, vec3(0.80, 0.87, 0.96), smoothstep(float(0.5).sub(a), float(0.5).add(a), q).mul(0.92).mul(step(1e-4, TRIP.uSnow))));
    c.assign(mix(c, mix(T(0), T(1), bar(p.y.mul(0.05).add(sin(p.x.mul(0.2)).mul(0.03)))), inside(lawn)));
    const t1 = bar(p.x.mul(0.28).add(0.5)).toVar(), t2 = bar(p.y.mul(0.28)).toVar(); c.assign(mix(c, mix(T(0), T(1), t1).mul(1.12), inside(box)));
    const on = inside(green).toVar(), fringe = inside(green.sub(1.1)).toVar(), S = inside(sand).toVar(); c.assign(mix(c, T(1).mul(1.04), fringe.mul(float(1).sub(on)))); c.assign(mix(c, mix(T(4), T(5), t1.mul(0.5).add(t2.mul(0.5))), on));
    c.assign(mix(c, T(6).mul(bar(length(p.sub(pin)).mul(0.55)).mul(0.07).add(0.93)), S));
    const line = max(edgeLine(lawn, 0.07).mul(float(1).sub(fringe)).mul(float(1).sub(S)), max(edgeLine(green, 0.09), edgeLine(box, 0.08))).mul(0.75).toVar();
    line.assign(max(max(line, edgeLine(sand, 0.09).mul(0.55)), max(edgeLine(land.add(0.3), 0.16), edgeLine(pond, 0.12).mul(0.9))));
    If(land.greaterThan(0), () => { Discard(); });   // last, so that every edge above still knows its neighbors
    return vec4(mix(c, T(7), line), line.mul(lit).add(0.10));
  });
}

/** Two calm tones in slow waves, for the sea and the ponds of a golf hole. */
export function golfWater(U) {
  const A = uniform(rgb(U.uA.value)), B = uniform(rgb(U.uB.value)), lit = uniform(U.uLit.value, 'float'), off = uniform(U.uOff.value, 'float');
  return painted(new MeshStandardNodeMaterial({ roughness: 0.55 }), () => {
    const p = positionWorld.xz.mul(0.055).add(off).toVar(), t = TRIP.uTime, n = sin(p.x.mul(1.3).add(sin(p.y.mul(0.8).add(t.mul(0.16))).mul(1.4))).add(sin(p.y.mul(1.7).add(sin(p.x.mul(0.7).sub(t.mul(0.12))).mul(1.2)))).mul(1.1).toVar();
    const a = fwidth(n).mul(1.2).add(1e-4).toVar(), k = abs(fract(n).sub(0.5));
    return vec4(mix(A, B, mix(smoothstep(float(0.25).sub(a), float(0.25).add(a), k), 0.5, smoothstep(0.15, 0.5, a))), lit);
  });
}

/** The hills of the royale's island. road: the picture that holds how far the nearest road is; half, cells and edge: isleSet.js's HALF, that
 *  picture's width and ROAD. No vertexColors: the pattern reads the color itself, and three would multiply it in once more. */
export function isleGround(road, { half, cells, edge }) {
  return painted(new MeshStandardNodeMaterial({ roughness: 1, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 3 }), () => {
    const vW = positionWorld, vB = varying(attribute('aBloom', 'float'), 'vB'), w = vW.xz, dist = length(vW.sub(cameraPosition)).toVar(), near = float(1).sub(smoothstep(30, 110, dist)).toVar(), glow = float(0.10).toVar(), c = varying(attribute('color', 'vec3'), 'vColor').toVar();
    const x = curls(w.mul(0.016)).mul(1.4).add(vW.y.mul(0.16)).toVar(); c.mulAssign(mix(0.86, 1.1, bar(x.mul(0.5)))); c.assign(mix(c, c.mul(0.55), wire(x, float(0.05)).mul(0.55).mul(float(1).sub(smoothstep(150, 420, dist)))));
    c.mulAssign(mix(1, noise(w.mul(0.8)).mul(0.20).add(0.90), near));
    const q = w.mul(0.42).toVar(), id = hash(floor(q)).toVar(), f = flower(q.add(vec2(id.sub(0.5), float(0.5).sub(id)).mul(0.28)), 6, id.mul(6)).toVar(), on = step(0.70, id).mul(max(vB, 0)).mul(near).toVar();
    // The GLSL's smoothstep(-.12,-.15,f) runs downwards, which WGSL leaves undefined: the same slope, written upwards.
    const petal = mix(mix(vec3(1, 0.66, 0.16), vec3(1, 0.96, 0.86), step(0.8, id)), vec3(1, 0.42, 0.62), step(0.9, id)); c.assign(mix(c, petal, float(1).sub(smoothstep(-0.15, -0.12, f)).mul(on))); c.assign(mix(c, vec3(1, 0.74, 0.05), float(1).sub(smoothstep(-0.27, -0.24, f)).mul(on)));
    const n = noise(w.mul(0.09)).add(noise(w.mul(0.21)).mul(0.5)).toVar(), e = abs(fract(n.mul(2.2)).sub(0.5)).toVar(), crack = float(1).sub(smoothstep(0.02, sin(TRIP.uTime.mul(0.9).add(n.mul(9))).add(1).mul(0.025).add(0.05), e)).mul(smoothstep(0.25, 0.8, vB.negate())).toVar();
    c.assign(mix(c, mix(vec3(1, 0.25, 0.04), vec3(1, 0.82, 0.22), float(1).sub(smoothstep(0, 0.03, e))), crack)); glow.assign(mix(glow, 0.95, crack));
    c.assign(mix(c, vec3(0.80, 0.87, 0.96), smoothstep(0.55, 0.565, fbm(w.mul(0.028).add(7))).mul(step(0, vB.add(0.5))).mul(0.9).mul(step(1e-4, TRIP.uSnow))));
    const r = texture(road, vW.zx.add(half).div(4).add(0.5).div(cells)).r.mul(30).toVar(), a = fwidth(r).add(0.03).toVar(), lane = vec3(0.085, 0.055, 0.15).mul(noise(w.mul(1.7)).mul(0.25).add(1)).toVar(), past = (d) => smoothstep(float(d).sub(a), d, r);
    lane.assign(mix(lane, vec3(1, 0.80, 0.36), float(1).sub(smoothstep(0.16, a.add(0.16), r)).mul(step(0.4, fract(vW.x.add(vW.z).mul(0.11))))));
    lane.assign(mix(lane, vec3(0.95, 0.20, 0.42), past(3.05))); lane.assign(mix(lane, vec3(1, 0.44, 0.10), past(3.6))); lane.assign(mix(lane, vec3(1, 0.80, 0.30), past(4.15)));
    return vec4(mix(lane, c, past(edge)), glow);
  });
}
export default { golfGround, golfWater, isleGround };
