// The city of Playtown, as nodes: the big ground sheet that works out its own streets (citySet.js's groundPaint), the buildings that draw
// their own windows (wallPaint), and Mount Flockmore with its trail and its stream (mountain). Phase 3 of the WebGPU migration.
// Every number is the GLSL's, in the GLSL's branch order. The ground reads the same 64 by 64 cells, the same inks and the same clock, and the
// walls read the same size and kind per building, so two panes in one city can never disagree.
// Where the GLSL writes over diffuseColor, a node carries the colour in a variable and writes over that: the branch order is the GLSL's and
// the last write wins, which is what the GLSL means.
import { Fn, If, bool, float, int, vec2, vec3, mix, smoothstep, step, clamp, floor, fract, abs, min, max, sin, cos, atan, length, dot, cross, select, texture, attribute, varying, positionWorld, positionView, positionGeometry, normalLocal, materialColor, instanceColor, uniform, uniformArray, fwidth } from 'three/tsl';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import * as THREE from 'three';
import { BOWL, PITCH, RUNWAY, HALF } from '../../hangout/city.js';
/** The order of the ground codes in citySet.js's picture: index + 1 is the code of a cell, so this module reads the same picture. */
const CODES = ['t', 'm', 'o', 'v', 'b', 'h', 'i', 'q', 'c', 'a', 's', 'f', 'P', 'k', 'g', 'e', 'x', 'y', 'w', 'n', 'r', 'l', 'p', 'M', 'A', 'B', 'C', 'D', 'G', '~', 'z', 'u', 'J', 'H'];

/** The cell picture the ground reads, the inks in the picture's order, the pavement and the tar. edge: whether this is the one world with a sea around it. Put in by citySet.js, which makes both for the GLSL already. */
export const MAPS = { cells: null, inks: null, walk: new THREE.Color(0.86, 0.80, 0.84), tar: new THREE.Color(0.205, 0.175, 0.275), edge: true };
/** The city's clock, written each frame beside the GLSL's, so the water laps and the stream flows at one rate on both backends. */
/** A number the game writes each frame, read in the shader as a uniform: a plain { value } is not a node. */
export const CLOCK = uniform(0, 'float');
const LAND = CODES.indexOf('w') + 1, BAY = CODES.indexOf('~') + 1;

const fw = (x) => fwidth(x);
/** Thin edges that never shimmer: the GLSL's upTo, band and every. */
const upTo = Fn(([d, edge]) => { const w = max(fw(d), 1e-4); return float(1).sub(smoothstep(edge.sub(w), edge.add(w), d)); });
const band = Fn(([d, a, b]) => { const w = max(fw(d), 1e-4), k = min(float(1), b.sub(a).div(w)); return smoothstep(a.sub(w), a.add(w), d).mul(float(1).sub(smoothstep(b.sub(w), b.add(w), d))).mul(k); });
const every = Fn(([u, stepW, on]) => { const w = fw(u), p = abs(u.mod(stepW).sub(stepW.mul(0.5))), fade = clamp(float(1).sub(w.div(stepW).mul(2)), 0, 1); return mix(on.div(stepW), float(1).sub(smoothstep(on.mul(0.5).sub(w), on.mul(0.5).add(w), p)), fade); });

/** The ground: streets, pavements, crossings, the runway and the oval, all from the cell picture. The GLSL is groundPaint(). */
export function groundMaterial() {
  const m = new MeshStandardNodeMaterial({ roughness: 0.95 }), wet = float(0).toVar(), vG = varying(positionWorld, 'vG').xz;
  const cells = MAPS.cells, inks = uniformArray(MAPS.inks ?? [new THREE.Color('#888888')], 'color'), cellAt = (c) => texture(cells, c.add(32.5).div(64));
  const tone = (c) => vec3(c.r, c.g, c.b), ink = Fn(() => {
    const g = vG.div(PITCH), line = floor(g.add(0.5)), cell = floor(g), d = abs(vG.sub(line.mul(PITCH)));
    const here = cellAt(cell), up = cellAt(vec2(line.x, cell.y)).r, side = cellAt(vec2(cell.x, line.y)).g, code = here.b.mul(255).add(0.5).toInt().toVar(), out = vec3(0).toVar(), far = float(99).toVar();
    if (MAPS.edge) If(code.equal(0).and(vG.y.lessThan(-930).or(vG.x.greaterThan(500))), () => { code.assign(BAY); });
    // The bay and the salt flats, with the swell that runs along the coast.
    If(code.equal(BAY).or(code.equal(LAND)), () => {
      If(code.equal(BAY), () => {
        for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
          const q = cell.add(vec2(i, j)), c = cellAt(q).b.mul(255).add(0.5).toInt(), a = q.mul(PITCH), e = max(max(a.sub(vG), vG.sub(a).sub(PITCH)), vec2(0));
          If(c.equal(0).or(c.equal(BAY)).or(c.equal(LAND)).not(), () => { far.assign(min(far, length(e))); });
        }
        far.subAssign(float(17).add(sin(vG.x.mul(0.07).add(vG.y.mul(0.031))).mul(4)).add(sin(vG.y.mul(0.083).sub(vG.x.mul(0.02))).mul(3.5)));
      }).Else(() => { far.assign(sin(vG.x.mul(0.09).add(sin(vG.y.mul(0.05)).mul(2))).add(sin(vG.y.mul(0.11).add(sin(vG.x.mul(0.04)).mul(1.5)))).add(0.35).mul(5)); });
      const w = max(fw(far), 0.03); wet.assign(smoothstep(w.negate(), w, far));
      const near = clamp(float(1.3).sub(length(fw(vG)).mul(0.5)), 0, 1), lap = far.add(sin(CLOCK.mul(0.9).add(vG.x.mul(0.05))).mul(0.7));
      const r1 = sin(vG.x.mul(0.35).add(vG.y.mul(0.12)).add(CLOCK.mul(0.8)).add(sin(vG.y.mul(0.21).sub(CLOCK.mul(0.5))).mul(1.6)));
      const r2 = sin(vG.y.mul(0.41).sub(vG.x.mul(0.17)).sub(CLOCK.mul(0.7)).add(sin(vG.x.mul(0.19).add(CLOCK.mul(0.4))).mul(1.4)));
      const glint = smoothstep(1.35, 1.75, r1.add(r2)).mul(near);
      const sea = select(code.equal(BAY), mix(vec3(0.22, 0.74, 0.74), vec3(0.05, 0.36, 0.62), smoothstep(0, 24, far)), vec3(0.05, 0.10, 0.07));
      const sand = select(code.equal(BAY), vec3(0.94, 0.86, 0.66), mix(out, vec3(0.34, 0.30, 0.15), smoothstep(-2.5, 0, far)));
      sea.addAssign(glint.mul(select(code.equal(BAY), vec3(0.34, 0.36, 0.34), vec3(0.10, 0.13, 0.07))));
      If(code.equal(BAY), () => { sand.mulAssign(float(1).sub(smoothstep(-2.4, -0.4, far).mul(0.16))); sea.assign(mix(sea, vec3(0.94, 1, 1), float(1).sub(smoothstep(0.25, 1.1, abs(lap.sub(0.6)))).mul(0.85).mul(near))); });
      out.assign(mix(sand, sea, wet)); If(code.equal(LAND), () => { wet.mulAssign(0.3); });
    }).Else(() => {
      // A cell's own ink: the picture carries its index, and the same inks the GLSL reads by that index.
      out.assign(inks.element(clamp(code, 0, MAPS.inks ? MAPS.inks.length - 1 : 0)));
    });
    // The paving tiles melt to one tone far away, so a grid never shimmers.
    const tile = floor(vG.div(6)); out.mulAssign(float(0.965).add(tile.x.add(tile.y).mod(2).mul(0.05).mul(clamp(float(1).sub(fw(vG.x).mul(0.4)), 0, 1))));
    const dx = select(up.greaterThan(0.5), d.x, float(99)), dz = select(side.greaterThan(0.5), d.y, float(99));
    const walk = max(upTo(dx, select(up.lessThan(0.8), float(8.2), float(11.6))), upTo(dz, select(side.lessThan(0.8), float(8.2), float(11.6))));
    wet.mulAssign(float(1).sub(walk));
    const slab = max(every(vG.x, 2.4, 0.1), every(vG.y, 2.4, 0.1));
    out.assign(mix(out, tone(MAPS.walk).mul(float(1).sub(slab.mul(0.10))), select(code.equal(0), float(0), walk)));
    const a = upTo(dx, HALF), b = upTo(dz, HALF), road = max(a, b), curb = max(band(dx, HALF, 7.45), band(dz, HALF, 7.45));
    out.assign(mix(out, vec3(0.98, 0.94, 0.86), curb.mul(float(1).sub(road))));
    const ox = a.mul(step(8, dz)), oz = b.mul(step(8, dx)), lines = ox.mul(band(dx, 6.35, 6.6)).add(oz.mul(band(dz, 6.35, 6.6)));
    const dash = ox.mul(step(12.5, dz)).mul(upTo(dx, 0.16)).mul(every(vG.y, 6, 3)).add(oz.mul(step(12.5, dx)).mul(upTo(dz, 0.16)).mul(every(vG.x, 6, 3)));
    const zebra = ox.mul(band(dz, 8.4, 11.6)).mul(every(vG.x, 1.5, 0.75)).mul(step(dz, 20)).add(oz.mul(band(dx, 8.4, 11.6)).mul(every(vG.y, 1.5, 0.75)).mul(step(dx, 20)));
    out.assign(mix(out, tone(MAPS.tar), road)); out.assign(mix(out, vec3(1, 0.95, 0.86), clamp(lines.add(zebra), 0, 1).mul(0.92))); out.assign(mix(out, vec3(1, 0.76, 0.12), clamp(dash, 0, 1)));
    // The runway, with its centre line and its bars.
    const rw = vec2(abs(vG.x.sub((RUNWAY.x0 + RUNWAY.x1) / 2)), abs(vG.y.sub(RUNWAY.z))), strip = upTo(rw.x, (RUNWAY.x1 - RUNWAY.x0) / 2).mul(upTo(rw.y, RUNWAY.w));
    out.assign(mix(out, vec3(0.24, 0.22, 0.31), strip));
    out.assign(mix(out, vec3(1), strip.mul(max(band(rw.y, 10, 10.4), max(upTo(rw.y, 0.35).mul(every(vG.x, 16, 9)), band(rw.x, 158, 170).mul(every(vG.y, 2.6, 1.3)))))));
    // The Bowl: its oval, the ways in, and the two thin lines of it.
    const bv = vG.sub(vec2(BOWL.x, BOWL.z)), r = length(bv), ways = select(r.greaterThan(40).and(r.lessThan(76)), upTo(min(abs(bv.x), abs(bv.y)), 6), float(0)), oval = band(r, BOWL.a, BOWL.b);
    out.assign(mix(out, vec3(0.72, 0.36, 0.24), max(oval, ways.mul(step(BOWL.b, r)))));
    out.assign(mix(out, vec3(1), max(band(r, 32.2, 32.7), band(r, 45.3, 45.8)).mul(0.9).add(oval.mul(band(abs(r.sub(39)), 0, 0.2)).mul(every(atan(bv.x, bv.y).mul(39), 5, 2.4)).mul(0.8))));
    return out;
  })();
  m.colorNode = ink;
  m.roughnessNode = mix(uniform(0.95, 'float'), uniform(0.28, 'float'), wet);
  return m;
}

/** The walls with windows: some lit, some dark, a door band at street level, melted to one even tone far away instead of flickering.
 *  The GLSL is wallPaint(). Each building's own colour comes in as its instance colour, as it does in the GLSL. */
export function wallMaterial() {
  const m = new MeshStandardNodeMaterial({ roughness: 0.7 });
  const aSize = attribute('aSize', 'vec3'), aKind = attribute('aKind', 'vec2'), vNo = varying(normalLocal, 'vNo');
  const vS = varying(aSize, 'vS'), vK = varying(aKind, 'vK'), vB = varying(positionGeometry.mul(aSize), 'vB');
  const hsh = Fn(([p]) => fract(sin(dot(p, vec2(12.9898, 78.233))).mul(43758.5453)));
  const windowState = () => {
    const x = abs(vNo.x).greaterThan(0.5), u = select(x, vB.z, vB.x), wide = select(x, vS.z, vS.x), y = vB.y.add(vS.y.mul(0.5));
    const gap = select(vK.x.greaterThan(1.5), vec2(4.2, 4.4), select(vK.x.greaterThan(0.5), vec2(3.0, 3.4), vec2(3.2, 3.6))).toVar();
    gap.x.assign(wide.div(max(float(1), floor(wide.div(gap.x).add(0.01)))));
    const q = vec2(u.add(wide.mul(0.5)), y.sub(0.4)).div(gap), id = floor(q), f = fract(q), w = fwidth(q);
    const side = select(vNo.x.add(vNo.z).greaterThan(0), float(13), float(-13));
    // the seed of a building comes in through the corners, a hair off, and so does its width: rounded, or every dot of a window picks its own light
    const h = hsh(id.add(floor(vK.y.add(0.5)).mul(7)).add(select(x, float(31), float(0))).add(side));
    const hole = select(vK.x.greaterThan(0.5), vec2(0.27, 0.26), vec2(0.14, 0.2));
    const e = smoothstep(hole.sub(w), hole.add(w), f).mul(float(1).sub(smoothstep(float(1).sub(hole).sub(w), float(1).sub(hole).add(w), f)));
    const near = clamp(float(1.4).sub(max(w.x, w.y).mul(2.2)), 0, 1), area = float(1).sub(hole.x.mul(2)).mul(float(1).sub(hole.y.mul(2)));
    const wall = abs(vNo.y).lessThan(0.5);
    const pane = select(wall, mix(area.mul(0.8), e.x.mul(e.y), near).mul(step(y, vS.y.sub(0.5))).mul(step(0, y.sub(0.4))), float(0));
    return { wall, f, h, near, pane };
  };
  m.colorNode = Fn((builder) => {
    const own = builder.object?.instanceColor ? materialColor.mul(instanceColor) : materialColor;
    const { wall, f, pane } = windowState();
    const res = own.toVar();
    If(wall, () => {
      const glass = mix(vec3(0.13, 0.12, 0.3), res.mul(0.45), 0.35);
      res.assign(mix(res.mul(float(0.94).add(step(0.5, f.y).mul(0.06))), glass, pane));
    });
    return res;
  })();
  m.emissiveNode = Fn(() => {
    const { wall, h, near, pane } = windowState();
    const out = vec3(0).toVar();
    If(wall, () => {
      const on = mix(0.42, step(0.58, h), near);
      const lamp = mix(vec3(1, 0.8, 0.42), vec3(0.55, 0.92, 1), step(0.88, h).mul(near));
      out.assign(lamp.mul(pane.mul(on)).mul(0.62));
    });
    return out;
  })();
  // setupDiffuseColor would post-multiply the final colorNode (including glass) by instanceColor; colorNode already applied it to `own`.
  const baseDiffuse = MeshStandardNodeMaterial.prototype.setupDiffuseColor;
  m.setupDiffuseColor = function (builder) {
    const saved = builder.object?.instanceColor;
    if (saved) builder.object.instanceColor = null;
    try { baseDiffuse.call(this, builder); } finally { if (saved) builder.object.instanceColor = saved; }
  };
  return m;
}

/** Mount Flockmore: grass at the foot, rock above, snow on top, with a trail winding up and a stream coming down. The GLSL is mountain(). */
export function mountainMaterial() {
  const m = new MeshStandardNodeMaterial({ roughness: 0.95 }), vW = varying(positionWorld, 'vW'), vUp = varying(normalLocal, 'vUp');
  m.colorNode = Fn(() => {
    const c = vec3(0).toVar();
    If(vW.y.lessThan(0), () => { /* nothing is drawn under the hill */ });
    const n = sin(vW.x.mul(0.23).add(sin(vW.z.mul(0.13)).mul(2))).mul(sin(vW.z.mul(0.19).add(sin(vW.x.mul(0.11)).mul(1.7)))), y = vW.y.add(n.mul(3));
    c.assign(mix(vec3(0.42, 0.56, 0.28), vec3(0.34, 0.47, 0.25), smoothstep(-0.2, 0.3, n)));
    c.assign(mix(c, mix(vec3(0.60, 0.50, 0.46), vec3(0.70, 0.60, 0.55), sin(vW.y.mul(1.1).add(n.mul(2))).mul(0.5).add(0.5)), max(smoothstep(0.90, 0.80, vUp), smoothstep(30, 36, y))));
    c.assign(mix(c, vec3(0.95, 0.96, 1), smoothstep(47, 50, y).mul(smoothstep(0.68, 0.8, vUp))));
    const q = vW.xz.sub(vec2(1030, 24)), r = length(q), a = atan(q.x, q.y), turn = abs(fract(a.div(6.2832).add(r.div(23))).sub(0.5)).mul(23);
    c.assign(mix(c, vec3(0.80, 0.66, 0.44), float(1).sub(smoothstep(1.5, 2.0, turn)).mul(step(vW.y, 58)).mul(step(0.4, vW.y)).mul(0.9)));
    const sx = abs(vW.x.sub(1046).sub(sin(vW.z.mul(0.07)).mul(9)).add(vW.z.mul(0.12))), water = float(1).sub(smoothstep(1.9, 2.5, sx)).mul(step(vW.z, 4));
    const foam = smoothstep(0.55, 0.95, sin(vW.y.mul(2.2).add(CLOCK.mul(5)).add(vW.x))).mul(smoothstep(0.96, 0.85, vUp));
    c.assign(mix(c, mix(vec3(0.20, 0.60, 0.78), vec3(0.95), foam), water));
    return c;
  })();
  return m;
}

/** Treetops, parasols and crates: what of them is between the camera and its bird is left out, in a clean round hole. SEE: that bird, UP: the sky, as the camera of this view sees them. The GLSL is seeThrough() in render/gear.js. */
export const SEE = uniform(new THREE.Vector3(0, 0, -1), 'vec3'), UP = uniform(new THREE.Vector3(0, 1, 0), 'vec3');
export function seeThroughMaterial(o = {}, r = 1.9, w = 1.7) {
  const m = new MeshStandardNodeMaterial({ roughness: 0.75, ...o }), t = clamp(dot(positionView, SEE).div(max(dot(SEE, SEE), 0.01)), 0, 1);
  m.maskNode = t.greaterThan(0.84).or(dot(positionView.sub(SEE), UP).lessThanEqual(-1.7)).or(length(positionView.sub(SEE.mul(t))).greaterThan(float(r).add(float(1).sub(t).mul(w)))); m.maskShadowNode = bool(true); return m;
}

export default { MAPS, CLOCK, groundMaterial, wallMaterial, mountainMaterial, SEE, UP, seeThroughMaterial };
