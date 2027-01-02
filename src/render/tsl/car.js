// The cars, as nodes: the metal that bends (motor/carModel.js's SHAPE and bend()), the paint and its livery, the carbon, the glass, the
// number boards, and the rubber and rims of the wheels turning. Phase 5 of the WebGPU migration.
// The GLSL patched three's own shader chunks and even wrote the clear coat by hand into `opaque_fragment`. A node material is
// built from the graph, so this file writes the whole chain: each car's own numbers (its two colours, its livery, its dents, whether its wings
// are open) arrive as attributes, the bend moves the spot and the normal together, and a clear coat is a real `ClearcoatNodeMaterial` rather
// than a shader patch. Every number is the GLSL's, so a car is the same shape and the same shade on both backends.
import { Fn, If, float, int, vec2, vec3, vec4, mix, smoothstep, clamp, floor, fract, abs, min, max, pow, sin, cos, length, dot, normalize, atan, select, attribute, varying, positionGeometry, normalGeometry, positionWorld, normalView, normalWorld, positionView, uv, texture, fwidth, Discard } from 'three/tsl';
import { MeshStandardNodeMaterial, MeshPhysicalNodeMaterial, MeshBasicNodeMaterial, DoubleSide } from 'three/webgpu';
import * as THREE from 'three';
import { shineNode } from './lit.js';
import { placedFn, placedNormal, shadeOf } from './bits.js';

/** The bend the GLSL's SHAPE string makes, number for number: the wings tip about their hinges, the nose crumples, and a knock dents the
 *  whole body. `kind` is 'grand' or 'stock'. The shape's own `bend(p, n)` moved both the spot and the normal together; here the spot (and the
 *  dirt a knock leaves, in w) comes from moveBend(), and the normal from the same knock from normalBend(), so the light lands where the moved
 *  metal really is. Returns vec4: the moved spot in xyz, the dirt in w. */
export const carBend = (kind) => Fn(() => {
  const mark = attribute('mark', 'vec2'), dent = attribute('dent', 'vec4'), mods = attribute('mods', 'vec2');
  const p = positionGeometry.toVar(), dirt = float(0).toVar();
  const knock = (q) => sin(q.x.mul(9.1).add(q.z.mul(5.3))).mul(sin(q.y.mul(11.7).add(q.z.mul(7.9)))).mul(0.6).add(sin(q.x.mul(19).add(q.y.mul(23)).add(q.z.mul(17))).mul(0.4));
  /** Tip a spot about a hinge in its own yz: the GLSL's tip(), on the spot alone. */
  const tip = (a, h0, h1, ang) => { const c = cos(ang), s = sin(ang), y = a.y.sub(h0).mul(c).sub(a.z.sub(h1).mul(s)).add(h0), z = a.y.sub(h0).mul(s).add(a.z.sub(h1).mul(c)).add(h1); a.y.assign(y); a.z.assign(z); };
  if (kind === 'grand') {
    If(mark.y.greaterThan(1.5).and(mark.y.lessThan(2.5)), () => { tip(p, 0.15, 2.36, mods.x.mul(0.36).sub(0.42)); });
    If(mark.y.greaterThan(2.5), () => { tip(p, 0.86, -2.36, float(1).sub(mods.x).mul(0.62).sub(0.05)); });
    If(mark.y.greaterThan(0.5).and(mark.y.lessThan(2.5)), () => {
      If(dent.x.greaterThan(0.5), () => { p.assign(vec3(0, 0.3, 1)); dirt.assign(0.12); })
        .Else(() => { const a = dent.x.mul(0.12); p.assign(vec3(p.x.mul(cos(a)).sub(p.y.mul(sin(a))), p.x.mul(sin(a)).add(p.y.mul(cos(a))), p.z)); });
    });
  }
  If(dent.x.add(dent.y).add(dent.z).add(dent.w).greaterThan(0), () => {
    const L = float(kind === 'grand' ? 2.7 : 2.45), q = knock(p), f = max(0, p.z.sub(0.9).div(L.sub(0.9))), b = max(0, p.z.negate().sub(1).div(L.sub(1))), l = max(0, p.x), r = max(0, p.x.negate()), y = p.y;
    p.z.subAssign(dent.x.mul(f).mul(f).mul(q.mul(0.3).add(0.62))); p.y.addAssign(dent.x.mul(f).mul(q.mul(0.12).add(select(y.greaterThan(0.5), sin(f.mul(3.1416)).mul(0.1), float(0)))));
    p.z.addAssign(dent.y.mul(b).mul(b).mul(q.mul(0.28).add(0.5))); p.y.addAssign(dent.y.mul(b).mul(0.1).mul(q));
    const e = float(1).sub(abs(p.z).mul(0.35).div(L)); p.x.addAssign(dent.w.mul(r).mul(r).sub(dent.z.mul(l).mul(l)).mul(q.mul(0.2).add(0.24)).mul(e)); p.y.assign(max(0.05, p.y));
    dirt.assign(min(0.75, dent.x.mul(f).add(dent.y.mul(b)).add(dent.z.mul(l).mul(0.8)).add(dent.w.mul(r).mul(0.8)).mul(max(0, q).mul(0.5).add(0.55))));
  });
  return vec4(p, dirt);
});
/** The normal the same knock turns: the GLSL's tip() on the normal too, and nothing of the dent's own push. Returns vec3. */
export const carNormalBend = (kind) => Fn(() => {
  const mark = attribute('mark', 'vec2'), mods = attribute('mods', 'vec2'), n = normalGeometry.toVar();
  const tipN = (a, ang) => { const c = cos(ang), s = sin(ang), y = a.y.mul(c).sub(a.z.mul(s)), z = a.y.mul(s).add(a.z.mul(c)); a.y.assign(y); a.z.assign(z); };
  if (kind === 'grand') {
    If(mark.y.greaterThan(1.5).and(mark.y.lessThan(2.5)), () => { tipN(n, mods.x.mul(0.36).sub(0.42)); });
    If(mark.y.greaterThan(2.5), () => { tipN(n, float(1).sub(mods.x).mul(0.62).sub(0.05)); });
  }
  return n;
});

/** How much of the second colour a car shows, by its livery: the GLSL's SCHEME string. `p` the spot on the body, `art` the livery's number. */
const scheme = (kind) => Fn(([p, art]) => {
  const edge = (d) => clamp(d.div(max(fwidth(d), 1e-4)).add(0.5), 0, 1);
  if (kind === 'grand') {
    const side = smoothstep(0.20, 0.30, abs(p.x));
    let k = edge(p.z.sub(2.02).sub(p.y.sub(0.3).mul(0.5)));
    k = max(k, edge(p.z.negate().sub(1.02).sub(p.y.sub(0.55).mul(1.1))));
    k = max(k, side.mul(edge(p.z.mul(0.13).negate().sub(p.y).add(0.335).add(sin(p.z.mul(2.2)).mul(0.05)))));   // .335-p.z*.13-p.y
    return k;
  }
  const skirt = edge(p.z.mul(0.035).sub(0.36).negate()), out = float(0).toVar();   // edge(.36-p.z*.035-p.y)
  If(art.lessThan(0.5), () => { out.assign(skirt); })
    .ElseIf(art.lessThan(1.5), () => { out.assign(edge(p.z.sub(0.95).sub(p.y.sub(0.5).mul(0.7)))); })
    .ElseIf(art.lessThan(2.5), () => { out.assign(max(skirt, edge(p.y.sub(0.70)).mul(edge(float(0.70).sub(abs(p.x)))).mul(max(edge(p.z.sub(0.70)), edge(p.z.negate().sub(1.70)))))); })
    .ElseIf(art.lessThan(3.5), () => { const q = p.z.add(p.y.mul(0.75)).add(6).div(2.7); out.assign(clamp(float(0.25).sub(abs(fract(q).sub(0.5))).div(max(fwidth(q), 1e-4)).add(0.5), 0, 1)); })
    .Else(() => { out.assign(edge(p.y.sub(0.5).mul(0.9).sub(p.z).sub(0.85))); });   // edge(-.85+(.y-.5)*.9-p.z)
  return out;
});

/** The paint: each car's two colours, its livery, the flake of the paint at Christmas, and the dirt of a knock. `sky`: light it with the whole
 *  sky. The GLSL is carModel.js's paintMat(); the clear coat it wrote by hand is a ClearcoatNodeMaterial here. */
export function paintMaterial(kind, { sky = false } = {}) {
  const coat = !!sky;   // no vertexColors here or in the carbon: both read the color themselves, and three would multiply it in once more
  const m = (coat ? new MeshPhysicalNodeMaterial({ roughness: coat ? 0.36 : 0.3, metalness: coat ? 0.28 : 0.2, side: DoubleSide, clearcoat: 1 }) : new MeshStandardNodeMaterial({ roughness: 0.3, metalness: 0.2, side: DoubleSide }));
  const move = carBend(kind)(), nrm = carNormalBend(kind)(), vO = varying(positionGeometry, 'vO'), vA = varying(attribute('toneA', 'vec3'), 'vA'), vB = varying(attribute('toneB', 'vec3'), 'vB');
  const detail = varying(vec3(attribute('mark', 'vec2').x, attribute('mods', 'vec2').y, move.w), 'vDetail'), vSlot = detail.x, vArt = detail.y, vDirt = detail.z;
  m.positionNode = placedFn(() => move.xyz);
  m.normalNode = varying(Fn((builder) => placedNormal(() => nrm, builder))(), 'vBentNormal').normalize();
  const vStripe = float(0).toVar(), schemeOf = scheme(kind);
  m.colorNode = Fn(() => {
    const k = schemeOf(vO, vArt);
    vStripe.assign(select(vSlot.greaterThan(2.5), k, select(vSlot.greaterThan(1.5), float(1), float(0))));
    const c = select(vSlot.greaterThan(2.5), mix(vA, vB, k), select(vSlot.greaterThan(1.5), vB, select(vSlot.greaterThan(0.5), vA, varying(attribute('color', 'vec3'), 'vColor')))).toVar();
    if (coat) { const flake = fract(sin(dot(floor(vO.mul(260)), vec3(12.9898, 78.233, 37.719))).mul(43758.5453)).mul(0.06).add(0.97); c.mulAssign(flake); }
    // The dirt a knock leaves: the GLSL's `mix(diffuseColor.rgb, vec3(.06), vDirt)`. It is read at each spot by the same bend.
    return mix(c, vec3(0.06), vDirt);
  })();
  if (coat) {
    // The clear coat, as the GLSL's own opaque_fragment patch worked it out: a thin film over the paint, thinner where the dirt is.
    m.roughnessNode = mix(float(0.33).add(vStripe.mul(0.09)), float(0.84), clamp(vDirt.mul(1.3), 0, 1));
    m.metalnessNode = mix(float(0.32).sub(vStripe.mul(0.12)), float(0.06), clamp(vDirt.mul(1.3), 0, 1));
    m.clearcoatNode = float(1).sub(clamp(vDirt.mul(1.45), 0, 0.96)).mul(mix(1, 0.78, vStripe));
    m.clearcoatRoughnessNode = mix(float(0.048), float(0.38), clamp(vDirt.mul(1.3), 0, 1));
  }
  return shineNode(m);
}

/** The carbon and the black trim of a car: woven fibre, matte black, and the trim of a grand car's livery. The GLSL is carModel.js's
 *  carbonMat(); its clearcoat patch is a ClearcoatNodeMaterial here. */
export function carbonMaterial(kind, { sky = false, weave = null } = {}) {
  const m = new MeshPhysicalNodeMaterial({ roughness: 0.62, metalness: 0.1, side: DoubleSide, clearcoat: 0.55, clearcoatRoughness: 0.2 });
  const move = carBend(kind)(), nrm = carNormalBend(kind)(), vO = varying(positionGeometry, 'vO'), vDirt = varying(move.w, 'vDirt'), vWeave = varying(select(abs(uv().x).add(abs(uv().y)).greaterThan(1e-4), float(1), float(0)), 'vWeave');
  m.positionNode = placedFn(() => move.xyz);
  m.normalNode = varying(Fn((builder) => placedNormal(() => nrm, builder))(), 'vBentNormal').normalize();
  if (weave) m.bumpMap = weave;
  const vTrim = float(0).toVar();
  m.colorNode = Fn(() => {
    const c = varying(attribute('color', 'vec3'), 'vColor').toVar();
    return c;
  })();
  m.roughnessNode = Fn(() => {
    const c = varying(attribute('color', 'vec3'), 'vColor'), lum = dot(c, vec3(0.3, 0.6, 0.1)), span = abs(c.r.sub(c.b)), pat = float(0.9).add(sin(vO.z.mul(3.9).add(vO.x.mul(5.3))).mul(cos(vO.y.mul(6.1).sub(vO.z.mul(2.1)))).mul(0.2));
    vTrim.assign(select(vWeave.greaterThan(0.5), float(1), select(span.lessThan(0.05).and(lum.greaterThan(0.06)), float(2), select(lum.lessThan(0.006), float(0), float(3)))));
    // The GLSL's four trims: the weave (its own roughness times the pattern), the coloured trim, the matte rubber, the rest.
    const base = varying(attribute('color', 'vec3'), 'vColor');
    void base;
    const r0 = select(vTrim.greaterThan(0.5).and(vTrim.lessThan(1.5)), clamp(float(0.22).add(pat.mul(0.36)), 0.16, 0.72), select(vTrim.greaterThan(1.5).and(vTrim.lessThan(2.5)), clamp(float(0.22).add(pat.mul(0.08)), 0.16, 0.36), select(vTrim.lessThan(0.5), float(0.90), float(0.66))));
    return mix(r0, 0.86, clamp(vDirt.mul(1.2), 0, 1));
  })();
  m.metalnessNode = select(vTrim.greaterThan(1.5).and(vTrim.lessThan(2.5)), float(0.84), select(vTrim.greaterThan(0.5).and(vTrim.lessThan(1.5)), float(0.16), float(0.03)));
  m.clearcoatNode = select(vTrim.greaterThan(0.5).and(vTrim.lessThan(1.5)), pow(float(1).sub(dot(normalView, positionView.normalize()).abs()), 5).mul(0.52).add(0.035).mul(float(1).sub(clamp(vDirt.mul(1.4), 0, 1))), float(0));
  return shineNode(m);
}

/** The glass of a stock car: see-through, and it thins where you look through it edge-on. The GLSL is carModel.js's glassMat(). */
export function glassMaterial(kind) {
  const m = new MeshPhysicalNodeMaterial({ color: '#0e151b', roughness: 0.04, metalness: 0.1, transparent: true, opacity: 0.6, side: DoubleSide, depthWrite: false });
  const move = carBend(kind)(), nrm = carNormalBend(kind)();
  m.positionNode = placedFn(() => move.xyz);
  m.normalNode = varying(Fn((builder) => placedNormal(() => nrm, builder))(), 'vBentNormal').normalize();
  // The GLSL's own opaque_fragment patch: the glass thins where you look through it square on.
  const nv = dot(normalView, positionView.normalize()).abs(); m.opacityNode = clamp(mix(0.34, 0.92, pow(float(1).sub(nv), 4.2).mul(0.94).add(0.06)), 0, 1);
  return shineNode(m);
}

/** The number boards: one picture for the whole field, read at each car's own cell. The GLSL is carModel.js's marksMat(). */
export function marksMaterial(sheet, kind) {
  const m = new MeshStandardNodeMaterial({ map: sheet.t, transparent: true, alphaTest: 0.05, roughness: 0.4, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, depthWrite: false });
  const move = carBend(kind)(), nrm = carNormalBend(kind)(), cell = attribute('cell', 'vec4'), word = attribute('word', 'float');
  m.positionNode = placedFn(() => move.xyz);
  m.normalNode = varying(Fn((builder) => placedNormal(() => nrm, builder))(), 'vBentNormal').normalize();
  m.map = sheet.t;
  // The board is read in its own cell: the GLSL's `vMapUv=vec2(cell.x+uv.x*cell.z, cell.y+uv.y*cell.w-word*rowDown)`. The uv is worked out in
  // the vertex stage and carried to the fragment, so both stages know it.
  const mapUV = varying(vec2(cell.x.add(uv().x.mul(cell.z)), cell.y.add(uv().y.mul(cell.w)).sub(word.mul(sheet.row))), 'vBoard');
  const uvNode = uv(); void uvNode;
  m.colorNode = texture(sheet.t, mapUV).rgb;
  m.opacityNode = texture(sheet.t, mapUV).a;
  m.alphaTest = 0.05; m.transparent = true;
  return shineNode(m);
}

/** A wheel's rubber: a scuff that turns with the wheel, ribs on its side, and the grip its turning says it has. The GLSL is carModel.js's
 *  rubberMat(); `turning` is the wheel's own speed. */
export function wheelRubber() {
  const m = new MeshStandardNodeMaterial({ color: '#1c1c1e', roughness: 0.88, metalness: 0, side: DoubleSide });
  const vTire = varying(positionGeometry, 'vTire'), vTurn = varying(attribute('turning', 'float'), 'vTurn');
  m.colorNode = Fn(() => {
    const r = length(vTire.yz), ax = abs(vTire.x), ang = atan(vTire.y, vTire.z), side = smoothstep(0.105, 0.142, ax);
    const scuff = float(1).sub(side).mul(sin(ax.mul(95)).mul(cos(ang.mul(14))).mul(float(1).sub(vTurn.mul(0.85))).mul(0.14).add(0.92)), rib = side.mul(smoothstep(0.005, 0, abs(r.sub(0.282)))).mul(0.18);
    return vec3(0.109, 0.109, 0.118).mul(mix(scuff.mul(0.84), rib.add(1.06), side));
  })();
  m.roughnessNode = mix(float(0.74).sub(vTurn.mul(0.08)), float(0.48), smoothstep(0.105, 0.142, abs(vTire.x)));
  return shineNode(m);
}

/** A wheel's rim: the face picture, smeared the way the spokes run into one another as the wheel turns, and the brake's own glow between
 *  them. The GLSL is carModel.js's rimMat(); `turning` the wheel's speed, `heat` the brake's heat per tyre. */
export function wheelRim(kind, map) {
  const m = new MeshStandardNodeMaterial({ map, color: kind === 'stock' ? '#ffffff' : '#aeb2bc', roughness: 0.28, metalness: 0.76 });
  m.vertexColors = true;
  const vTurn = varying(attribute('turning', 'float'), 'vTurn'), vHeat = varying(attribute('heat', 'vec3'), 'vHeat'), vUv = uv();
  const face = texture(map, vUv);
  m.colorNode = Fn(() => {
    const from = vUv.sub(0.5), sum = face.rgb.mul(1.4).toVar(), wSum = float(1.4).toVar();
    // The spokes melt as the wheel spins: five reads of the face, turned, averaged. The GLSL's own loop, over i=1..4.
    for (let i = 1; i <= 4; i++) {
      const fi = float(i), w = float(1.36).sub(fi.mul(0.22)), a = fi.mul(0.157).mul(vTurn), c = cos(a), sn = sin(a);
      const a1 = texture(map, vec2(0.5, 0.5).add(vec2(c.mul(from.x).sub(sn.mul(from.y)), sn.mul(from.x).add(c.mul(from.y)))));
      const a2 = texture(map, vec2(0.5, 0.5).add(vec2(c.mul(from.x).add(sn.mul(from.y)), c.mul(from.y).sub(sn.mul(from.x)))));
      sum.addAssign(a1.rgb.mul(w).add(a2.rgb.mul(w))); wSum.addAssign(w.mul(2));
    }
    return face.rgb.mul(0).add(sum.div(wSum));
  })();
  m.emissiveNode = Fn(() => {
    const from = vUv.sub(0.5), r = length(from), open = float(1).sub(smoothstep(0.04, 0.24, max(face.r, face.g).mul(float(1).sub(vTurn.mul(0.38))))), disc = smoothstep(0.13, 0.175, r).mul(float(1).sub(smoothstep(0.34, 0.405, r)));
    const slot = float(0.8).add(sin(r.mul(185)).mul(float(1).sub(vTurn.mul(0.55))).mul(0.2)), pad = float(1).add(smoothstep(0.12, 0.92, from.div(length(from).add(1e-5)).x).mul(0.65));
    return vHeat.mul(open).mul(disc).mul(slot).mul(pad);
  })();
  return shineNode(m);
}

/** The depth material a bent car casts its shadow with: the same bend, and nothing else. */
export const carShadeOf = (kind) => shadeOf(() => carBend(kind)().xyz);

export default { carBend, paintMaterial, carbonMaterial, glassMaterial, marksMaterial, wheelRubber, wheelRim, carShadeOf };
