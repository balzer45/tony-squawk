// The birds of the city, as nodes: the same bird the GLSL in crowdSet.js draws, built from the same numbers per bird, so a street of
// different flamingos is still one mesh drawn in one go. Phase 3 of the WebGPU migration.
//   aPart: which piece a vertex belongs to (body 0, neck 1, head 2, beak 3, tail 4, eye 5, wing 6). aBuild: neck, girth, head, beak.
//   aMore: tail, stoop, pattern, outfit. aSecond, aCloth, aBill: the bird's other colour, its clothes and its beak.
// The build is one function, used by the lit material and by the depth material that casts the bird's shadow, so the shadow is the shape the
// bird really has. Everything the pattern needs is a node, and the scene's own inks are read for the wear that drifts with the style.
import { Fn, If, float, vec2, vec3, mix, smoothstep, step, clamp, floor, fract, abs, min, max, atan, length, attribute, varying, positionGeometry, instanceColor, select, fwidth } from 'three/tsl';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { shineNode } from './lit.js';
import { shadeOf, placedFn } from './bits.js';

/** The bend the GLSL's BEND string works out, number for number: each branch returns its own moved spot, and the neck falls through from
 *  the beak's step. up is measured before the spot moves, as the GLSL measures it. */
export const bend = Fn(() => {
    const aPart = attribute('aPart', 'float'), aBuild = attribute('aBuild', 'vec4'), aMore = attribute('aMore', 'vec4');
    const p = positionGeometry.toVar(), up = p.y.sub(1.75).toVar();
    const body = aPart.lessThan(0.5).or(aPart.greaterThan(5.5)), tail = aPart.greaterThan(3.5).and(aPart.lessThan(4.5)), beak = aPart.greaterThan(2.5).and(aPart.lessThan(3.5)), head = aPart.greaterThan(1.5);
    If(body, () => {   // the body and the wings: wider or narrower, and settled about 1.6
      p.assign(vec3(p.x.mul(aBuild.y), float(1.6).add(p.y.sub(1.6).mul(mix(float(1), aBuild.y, 0.6))), p.z.mul(aBuild.y)));
    }).ElseIf(tail, () => {   // the tail: shorter or longer about its root, and set back by the girth
      const c = vec3(0, 1.72, -0.5);
      p.assign(c.add(p.sub(c).mul(aMore.x))); p.z.subAssign(aBuild.y.sub(1).mul(0.5));
    }).Else(() => {
      If(beak, () => { p.z.assign(float(1).add(p.z.sub(1).mul(aBuild.w))); });
      If(head, () => {   // the head, about the neck's top, lifted by the neck's length
        const c = vec3(0, 3.35, 0.8);
        p.assign(c.add(p.sub(c).mul(aBuild.z))); p.y.addAssign(float(1.5).mul(aBuild.x.sub(1))); p.z.addAssign(aMore.y);
      }).Else(() => {   // the neck: bent by its own length
        const u = clamp(up.div(1.5), 0, 1);
        p.y.addAssign(float(1.5).mul(u).mul(aBuild.x.sub(1)));
        p.z.addAssign(aMore.y.mul(u).mul(u).add(u.oneMinus().mul(0.4).mul(aBuild.y.sub(1))));
      });
    });
  return p;
});

/** The pattern on the feathers: a bird's own colour, its second colour, its clothes and its beak, painted by where on the bird a spot is.
 *  `own` is the colour the mesh's vertices carry, which the GLSL starts from as diffuseColor. */
export const plumage = Fn(([own]) => {
    const aPart = attribute('aPart', 'float'), aMore = attribute('aMore', 'vec4');
    const aSecond = attribute('aSecond', 'vec3'), aCloth = attribute('aCloth', 'vec3'), aBill = attribute('aBill', 'vec3');
    const vAt = varying(positionGeometry, 'vAt'), vPart = varying(aPart, 'vPart'), vWear = varying(aMore.zw, 'vWear');
    const vSecond = varying(aSecond, 'vSecond'), vCloth = varying(aCloth, 'vCloth'), vBill = varying(aBill, 'vBill');
    const edge = Fn(([a, x]) => { const w = max(fwidth(x), 0.004); return smoothstep(a.sub(w), a.add(w), x); });
    const bars = Fn(([x, n]) => { const q = x.mul(n), w = fwidth(q); return mix(smoothstep(float(0.25).sub(w), float(0.25).add(w), abs(fract(q).sub(0.5))), float(0.5), clamp(w.mul(2).sub(0.4), 0, 1)); });
    const p = vAt, P = vWear.x, O = vWear.y, a = abs(p.x), up = clamp(p.y.sub(1.75).div(1.5), 0, 1), k = vPart.add(0.5).toInt().toVar(), c = own.toVar();
    If(k.equal(1), () => {   // the neck: a bib, hoops or a plain second colour
      If(P.greaterThan(0.5).and(P.lessThan(1.5)), () => { c.assign(mix(c, vSecond, edge(0.62, up))); })
        .ElseIf(P.greaterThan(1.5).and(P.lessThan(2.5)), () => { c.assign(mix(c, vSecond, bars(up, 5).mul(edge(0.2, up)))); })
        .ElseIf(P.greaterThan(3.5).and(P.lessThan(4.5)), () => { c.assign(mix(c, vSecond, up)); });
    }).ElseIf(k.equal(2), () => {   // the head
      If(P.greaterThan(0.5).and(P.lessThan(1.5)).or(P.greaterThan(3.5).and(P.lessThan(4.5))), () => { c.assign(vSecond); })
        .ElseIf(P.greaterThan(4.5), () => { c.assign(mix(c, vSecond, edge(0.86, p.z).mul(edge(3.3, p.y)))); });
    }).ElseIf(k.equal(3), () => { c.assign(mix(vBill, vBill.mul(0.35), edge(1.24, p.z))); })
      .ElseIf(k.equal(4), () => { c.assign(mix(c, vSecond, edge(0, p.z.negate().sub(0.8)))); })
      .ElseIf(k.equal(6), () => {   // the wing: a sleeve, a cuff, or a stripe
        const coat = O.greaterThan(1.5).and(O.lessThan(2.5)).or(O.greaterThan(5.5).and(O.lessThan(6.5))).or(O.greaterThan(7.5).and(O.lessThan(8.5)));
        c.assign(select(coat, vCloth.mul(0.9), mix(c.mul(0.92), vSecond, edge(0.2, p.z.negate()))));
      }).ElseIf(k.equal(0), () => {   // the body: spots on the neck, and whatever is worn
        If(P.greaterThan(2.5).and(P.lessThan(3.5)), () => {
          const q = vec2(p.x.mul(5), p.z.mul(5)); q.x.addAssign(float(0.5).mul(floor(q.y.mod(2))));
          c.assign(mix(c, vSecond, float(1).sub(edge(0.28, length(fract(q).sub(0.5)))).mul(edge(1.62, p.y))));
        });
        const mid = edge(-0.42, p.z).mul(float(1).sub(edge(0.5, p.z))), front = edge(0.12, p.z), light = vec3(0.92, 0.9, 0.84);
        If(O.greaterThan(0.5).and(O.lessThan(1.5)), () => { c.assign(mix(c, vCloth, mid.mul(edge(0.09, a.add(step(p.z, 0)))))); })
          .ElseIf(O.greaterThan(1.5).and(O.lessThan(2.5)), () => { c.assign(mix(c, mix(vCloth, light, bars(p.z, 5)), mid)); })
          .ElseIf(O.greaterThan(2.5).and(O.lessThan(3.5)), () => { c.assign(mix(c, vCloth, max(front.mul(float(1).sub(edge(1.78, p.y))), float(1).sub(edge(0.05, abs(p.z.sub(0.05)))).mul(edge(1.5, p.y))))); })
          .ElseIf(O.greaterThan(3.5).and(O.lessThan(4.5)), () => { c.assign(mix(c, mix(vCloth, light, float(1).sub(edge(0.055, min(abs(p.z.add(0.22)), abs(p.z.sub(0.24)))))), mid)); })
          .ElseIf(O.greaterThan(4.5).and(O.lessThan(5.5)), () => { c.assign(mix(c, vCloth, max(float(1).sub(edge(1.56, p.y)), float(1).sub(edge(0.055, abs(a.sub(0.24)))).mul(mid)))); })
          .ElseIf(O.greaterThan(5.5).and(O.lessThan(6.5)), () => { c.assign(mix(c, vCloth, edge(-0.5, p.z))); c.assign(mix(c, light, float(1).sub(edge(0.17, a)).mul(edge(0.42, p.z)))); c.assign(mix(c, vec3(0.5, 0.05, 0.08), float(1).sub(edge(0.05, a)).mul(edge(0.42, p.z)))); })
          .ElseIf(O.greaterThan(6.5).and(O.lessThan(7.5)), () => { const q = vec2(p.x.mul(4.5), p.z.mul(4.5)); c.assign(mix(c, mix(vCloth, light, float(1).sub(edge(0.25, length(fract(q).sub(0.5))))), mid)); })
          .ElseIf(O.greaterThan(7.5).and(O.lessThan(8.5)), () => { c.assign(mix(c, vCloth, mid)); c.assign(mix(c, light, float(1).sub(edge(0.04, a)).mul(front).mul(mid))); })
          .ElseIf(O.greaterThan(8.5), () => { c.assign(mix(c, vCloth, float(1).sub(edge(0.11, abs(p.x.mul(0.7).add(p.z.mul(0.7)).sub(0.08)))))); });
      });
  return c;
});

/** The lit bird of the city: the plumage pattern over the colours the mesh carries, with the bird's own build. */
export function plumageMaterial() {
  const m = new MeshStandardNodeMaterial({ vertexColors: false, roughness: 0.8 });
  m.positionNode = placedFn(() => bend());
  m.colorNode = Fn((builder) => {
    const vCol = varying(attribute('color', 'vec3'), 'vColor');
    const own = builder.object?.instanceColor ? vCol.mul(instanceColor) : vCol;
    return plumage(own);
  })();
  // setupDiffuseColor would post-multiply the final colorNode (including outfits & beak) by instanceColor; plumage() already applied it to `own`.
  const baseDiffuse = MeshStandardNodeMaterial.prototype.setupDiffuseColor;
  m.setupDiffuseColor = function (builder) {
    const saved = builder.object?.instanceColor;
    if (saved) builder.object.instanceColor = null;
    try { baseDiffuse.call(this, builder); } finally { if (saved) builder.object.instanceColor = saved; }
  };
  return shineNode(m);
}
/** The depth material that casts a bird's shadow: the same bend, and nothing else. */
export const shadeMaterial = () => shadeOf(() => bend());

export default { bend, plumage, plumageMaterial, shadeMaterial };
