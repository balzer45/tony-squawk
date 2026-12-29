// The shared glow a hat, a shoe, a prop and a whole wonder give off, as nodes: the GLSL's `totalEmissiveRadiance += colour * vGlow * k`
// (gear.js), the hangout kit's aGlow (hangout/kit.js), and the moving parts of a hat (lively.js). One file, so nothing of these three can
// drift apart. MOVES holds the same numbers lively.js does: round 1, bob 2, rise 3, fall 4, twirl 5, beat 6, burst 7, sway 8, wheel 9.
import { Fn, If, float, int, vec2, vec3, attribute, varying, positionGeometry, normalGeometry, select, sin, cos, exp, fract, smoothstep, clamp, max, min, abs, floor, atan, sign, mix, step, fwidth, length } from 'three/tsl';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { shineNode } from './lit.js';
import { uniform } from 'three/tsl';
import { placedFn, placedNormal } from './bits.js';

/** The glow a merged prop carries per vertex (aGlow): the GEAR, hangout kit and SHOE strength is the caller's own number. */
export const glowNode = (k) => attribute('aGlow', 'float').mul(k);
/** A lit material that glows where its vertices say so, over the colours the mesh carries. The GLSL's `totalEmissiveRadiance += vColor.rgb*.75*vGlow`
 *  for gear.js and the hangout kit; a lit material, so a shoe and a hat still take the light. */
export function glowMaterial({ k = 0.75, roughness = 0.45, metalness = 0.12 } = {}) {
  const m = new MeshStandardNodeMaterial({ vertexColors: false, roughness, metalness, side: 2 });
  const c = varying(attribute('color', 'vec3'), 'vColor'), g = varying(attribute('aGlow', 'float'), 'vGlow');
  m.colorNode = c; m.emissiveNode = c.mul(g).mul(k);
  return shineNode(m);
}

/** Turn a pair about the middle, the way hatTurn() does: (c*x + s*y, c*y - s*x). */
const turned = (p, a) => { const s = sin(a), c = cos(a); return vec2(c.mul(p.x).add(s.mul(p.y)), c.mul(p.y).sub(s.mul(p.x))); };
/** Where a moved spot of a hat goes: lively.js's GLSL hatMove(), branch for branch. way: true gives the normal's way, so the light lands
 *  where the moved part really is. `at` is a node the set writes each frame, so every hat on screen turns at one rate. Named apart from the
 *  GLSL string's own hatMove so a reader (and startup.test.mjs) cannot take one for the other. */
export function hatSpot(at) {
  return Fn(([p, way]) => {
    const aMove = attribute('aMove', 'vec4'), aMid = attribute('aMid', 'vec3');
    const k = aMove.x, t = at.mul(aMove.y).add(aMove.z), a = t.mul(6.28318), w = aMove.w, out = vec3(p).toVar();
    If(k.lessThan(0.5), () => { /* a part that does not move is left where it is */ })
      .ElseIf(k.lessThan(1.5), () => {   // round: about the middle of the hat, amount up and down on the way
        const r = turned(out.xz, a); out.assign(vec3(r.x, out.y, r.y));
        If(way.not(), () => { out.y.addAssign(w.mul(sin(a.mul(2)))); });
      }).ElseIf(k.lessThan(2.5), () => {   // bob
        If(way.not(), () => { out.y.addAssign(w.mul(sin(a))); });
      }).ElseIf(k.lessThan(4.5), () => {   // rise and fall: it comes, travels that far and goes
        const u = fract(t).toVar();
        If(way.not(), () => {
          out.assign(aMid.add(out.sub(aMid).mul(sin(u.mul(3.14159))))); out.y.addAssign(select(k.lessThan(3.5), float(1), float(-1)).mul(u).mul(w)); out.x.addAssign(sin(u.mul(9).add(aMove.z.mul(20))).mul(0.022));
        });
      }).ElseIf(k.lessThan(5.5), () => {   // twirl: about itself
        const m = select(way, vec3(0), vec3(aMid.x, 0, aMid.z)), r = turned(out.xz.sub(m.xz), a); out.assign(vec3(r.x.add(m.x), out.y, r.y.add(m.z)));
      }).ElseIf(k.lessThan(6.5), () => {   // beat: swells and shrinks
        If(way.not(), () => { out.assign(aMid.add(out.sub(aMid).mul(sin(a).mul(w).add(1)))); });
      }).ElseIf(k.lessThan(7.5), () => {   // burst: outward from amount above the head
        If(way.not(), () => {
          const u = fract(t).toVar(), e = float(1).sub(float(1).sub(u).mul(float(1).sub(u))), c = vec3(0, w, 0);
          out.assign(c.add(aMid.sub(c).mul(e)).add(out.sub(aMid).mul(float(1).sub(u)))); out.y.subAssign(u.mul(u).mul(0.12));
        });
      }).ElseIf(k.lessThan(8.5), () => {   // sway: leans from side to side
        const b = w.mul(sin(a)), m = select(way, vec3(0), vec3(aMid.x, 0, 0)), r = turned(out.xy.sub(m.xy), b); out.assign(vec3(r.x.add(m.x), r.y.add(m.y), out.z));
      }).Else(() => {   // wheel: turns like a big wheel seen from the front
        const h = select(way, vec3(0), vec3(0, w, 0)), r = turned(out.xy, a); out.assign(vec3(r.x.add(h.x), r.y.add(h.y), out.z));
      });
    return out;
  });
}
/** A hat with moving parts: the glow of a gear material, and the vertex that moves, worked out on the card. The same bend is done to the
 *  normal, so the light lands where the moved part really is. */
export function livelyMaterial(at) {
  const m = glowMaterial(), move = hatSpot(at);
  m.positionNode = placedFn(() => move(positionGeometry, false));
  m.normalNode = Fn((builder) => placedNormal((n) => move(n, true), builder))();
  return m;
}

/** A hangout's own surface: the paint of a kit, with the clothes it chose for its things (kit.finish: roughness, metalness), and its glow.
 *  k is the kit's own brightness of that glow. This is stuff() in hangout/kit.js. */
export function kitStuff(finish = {}, k = 1) {
  const m = new MeshStandardNodeMaterial({ vertexColors: false, roughness: 0.75, ...finish, side: 2 });
  const c = varying(attribute('color', 'vec3'), 'vColor'), g = varying(attribute('aGlow', 'float'), 'vGlow');
  m.colorNode = c; m.emissiveNode = c.mul(g).mul(0.75 * k);
  return m;
}

/** A painted figure of the resort: servos that go, stop and settle, a beak in time, lids that shut. The GLSL is figurePaint() in
 *  resort/figures.js, and the surface is a gear material with the resort's own wear on top. `at` is the figures' own clock. */
export function figureMaterial(at) {
  const m = glowMaterial({ k: 0.75, roughness: 0.62, metalness: 0.02 });
  const aJoint = attribute('aJoint', 'vec2'), aPivot = attribute('aPivot', 'vec3'), aBeat = attribute('aBeat', 'vec3'), aNeck = attribute('aNeck', 'vec4');
  const vOwn = varying(positionGeometry, 'vOwn');
  const h1 = Fn(([n]) => fract(sin(n.mul(12.9898)).mul(43758.5453)));
  const servo = Fn(([t]) => { const f = floor(t), u = t.sub(f); return mix(h1(f), h1(f.add(1)), smoothstep(0, 0.3, u)).add(h1(f.add(1)).sub(h1(f)).mul(0.1).mul(sin(max(u.sub(0.24), 0).mul(34))).mul(exp(max(u.sub(0.24), 0).mul(-11))).mul(step(0.24, u))); });
  const turn = (a, w) => { const s = sin(w), c = cos(w); return vec2(c.mul(a.x).add(s.mul(a.y)), c.mul(a.y).sub(s.mul(a.x))); };
  /** The pose of one joint: p is the spot, n the normal, both moved together so the light lands where the part really is. */
  const pose = Fn(([p, n]) => {
    const j = aJoint.x.add(0.5).toInt(), w = aJoint.y, t = at, q = aBeat.x, k = aBeat.y;
    If(j.equal(0).and(aNeck.w.lessThan(0.5)), () => { /* a piece with no joint stays put */ })
      .Else(() => {
        If(j.equal(8), () => {   // the flame of a torch: a fast flicker
          const e = p.y.mul(p.y); p.y.mulAssign(sin(t.mul(9).add(q).add(p.x.mul(7))).mul(sin(t.mul(5.3).add(q.mul(2)))).mul(0.34).add(0.8).add(sin(t.mul(17).add(q)).mul(0.16)));
          p.x.addAssign(e.mul(0.13).mul(sin(t.mul(7.7).add(q).sub(p.y.mul(3))))); p.z.addAssign(e.mul(0.13).mul(cos(t.mul(6.1).add(q.mul(1.7)).sub(p.y.mul(3))))); return;
        });
        If(j.equal(7), () => {   // wings that flap about their shoulder
          const a = sin(t.mul(24).add(q)).mul(0.75).mul(sign(p.x)), d = p.sub(aPivot), r = turn(d.xy, a), rn = turn(n.xy, a);
          p.assign(aPivot.add(vec3(r.x, r.y, d.z))); n.assign(vec3(rn.x, rn.y, n.z)); return;
        });
        If(j.equal(6), () => { p.x.addAssign(sin(t.mul(5).add(q).sub(p.z.mul(1.2))).mul(0.3).mul(w).mul(k)); return; });   // a tail
        If(j.equal(5), () => {   // lids that shut
          const b = fract(t.mul(0.27).add(h1(q))), lid = float(1).sub(smoothstep(0, 0.012, b).mul(float(1).sub(smoothstep(0.03, 0.045, b))));
          p.y.assign(aPivot.y.add(p.y.sub(aPivot.y).mul(max(lid, 0.06))));
        });
        If(j.equal(2).or(j.equal(3)), () => {   // arms that lift
          const e = select(j.equal(2), float(1), float(-1)), up = servo(t.mul(0.62).add(q).add(e.mul(3))).mul(k).pow(2).mul(aBeat.z.mul(0.5).add(0.7)), d = p.sub(aPivot).toVar(), dn = n.toVar(), r = turn(d.yz, up.mul(-0.55)), rn = turn(dn.yz, up.mul(-0.55)), r2 = turn(d.xy, e.mul(up).mul(0.95)), rn2 = turn(dn.xy, e.mul(up).mul(0.95));
          p.assign(aPivot.add(vec3(r2.x, r.y, r2.y))); n.assign(vec3(rn2.x, rn.y, rn2.y));
        });
        If(j.equal(4), () => { const a = abs(sin(t.mul(7.3).add(q)).mul(sin(t.mul(3.1).add(q.mul(2))))).mul(0.5).mul(k).mul(step(0.4, servo(t.mul(0.45).add(q.mul(1.7))))), d = p.sub(aPivot), r = turn(d.yz, a), rn = turn(n.yz, a); p.assign(aPivot.add(vec3(d.x, r.x, r.y))); n.assign(vec3(n.x, rn.x, rn.y)); });
        If(j.equal(1).or(j.equal(4)).or(j.equal(5)), () => {   // the head on its neck
          const v = select(j.equal(1), w, float(1)), s = aNeck.w.mul(k), y = servo(t.mul(0.5).add(q)).sub(0.5).mul(1.15).mul(s).mul(v), x = servo(t.mul(0.74).add(q.mul(1.9))).sub(0.5).mul(0.42).mul(s).mul(v), c = aNeck.xyz,
            d = p.sub(c).toVar(), dn = n.toVar(), a = turn(d.yz, x), an = turn(dn.yz, x), b = turn(d.zx, y), bn = turn(dn.zx, y);
          p.assign(c.add(vec3(b.x, a.x, a.y))); n.assign(vec3(bn.x, an.x, an.y));
        });
        If(aNeck.w.greaterThan(0.5), () => {   // the beak, on the head
          const l = smoothstep(0.7, 1.5, p.y).mul(k), z = servo(t.mul(0.4).add(q.mul(2.3))).sub(0.5).mul(0.13).mul(l), y = servo(t.mul(0.33).add(q.mul(0.7))).sub(0.5).mul(0.36).mul(l), c = vec3(0, 1, 0), d = p.sub(c).toVar(), dn = n.toVar(), a = turn(d.xy, z), an = turn(dn.xy, z), b = turn(d.zx, y), bn = turn(dn.zx, y);
          p.assign(c.add(vec3(b.x, a.x, a.y)).add(vec3(0, sin(t.mul(2.1).add(q)).mul(0.02).mul(l), 0))); n.assign(vec3(bn.x, an.x, an.y));
        });
      });
  });
  m.positionNode = placedFn(() => { const p = positionGeometry.toVar(), n = normalGeometry.toVar(); pose(p, n); return p; });
  m.normalNode = placedFn(() => { const p = positionGeometry.toVar(), n = normalGeometry.toVar(); pose(p, n); return n; });
  // The resort's own wear: a row of feathers over the gear's colour and glow.
  const c = varying(attribute('color', 'vec3'), 'vColor'), g = varying(attribute('aGlow', 'float'), 'vGlow'), own = vOwn;
  m.colorNode = Fn(() => {
    const u = vec2(atan(own.x, own.z.add(0.01)).mul(3.2), own.y.mul(5.2)), row = floor(u.y), q = vec2(fract(u.x.add(row.mul(0.5))).sub(0.5), fract(u.y)), far = float(1).sub(smoothstep(0.25, 0.9, max(fwidth(u.x), fwidth(u.y)))), edge = smoothstep(0.34, 0.5, length(vec2(q.x, q.y.sub(1).mul(0.8).add(0.35)))), out = c.toVar();
    out.mulAssign(float(1).sub(edge.mul(0.17).sub(0.04).mul(far).mul(float(1).sub(min(float(1), g)))));
    return out;
  })();
  m.emissiveNode = c.mul(g).mul(0.75);
  return m;
}

export default { glowNode, glowMaterial, livelyMaterial, hatSpot, kitStuff, figureMaterial };
