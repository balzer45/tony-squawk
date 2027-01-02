// The resort's shows, as nodes: the thousands of glowing dots that are the fireworks, the fountains and the bulbs of the parade
// (resort/showSet.js), the film on the wall of mist, and the long soft beams over the water. Phase 5 of the WebGPU migration.
// One helper, `dots()`, draws every one of them the way the GLSL did: a square turned to the eye, grown to at least one pixel, drawn as a round
// bright spot with an extra hot core. Each caller writes only where its own dots stand this frame, in the same instructions the GLSL's body
// had, so a firework bursts and a jet rises on both backends by the same numbers.
import { Fn, If, float, int, ivec2, vec2, vec3, vec4, mix, smoothstep, clamp, floor, fract, abs, max, min, pow, sin, cos, dot, length, attribute, varying, positionGeometry, modelViewMatrix, cameraProjectionMatrix, positionView, normalize, uv, texture, textureLoad, select, Discard } from 'three/tsl';
import { MeshBasicNodeMaterial, AdditiveBlending, DoubleSide } from 'three/webgpu';
import { instanced } from './bits.js';
import * as THREE from 'three';

/** `fract(sin(n*91.345)*47453.5453)` of the GLSL: one steady number from another. */
export const h1 = Fn(([n]) => fract(sin(n.mul(91.345)).mul(47453.5453)));
const E = 2.7182818;

/** A set of glowing dots, drawn as the GLSL did. `body` is one `Fn` that works out, for one dot, where it stands and how it looks: `p` where,
 *  `s` how wide (nothing is drawn when it is not more than 0), `c` its colour, and, for a stretched dot, its way `go` and length `len`.
 *  `geometry` carries what every dot is (`aA`, `aV`, `aC`, `aD`, ...). */
function dots(geometry, body) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, fog: false });
  const vQ = varying(positionGeometry.xy.mul(2), 'vQ'), vC = varying(vec3(0), 'vC');
  m.vertexNode = Fn(() => {
    // p, c, go, s and len start at nothing and the body fills in what a dot needs, in the GLSL's own order.
    const p = vec3(0).toVar(), c = vec3(0).toVar(), go = vec3(0).toVar(), s = float(0).toVar(), len = float(0).toVar();
    body({ p, c, s, go, len });
    // A dot right in front of the eye is not drawn: a square grown to fill the view would be a flash.
    const v = modelViewMatrix.mul(vec4(p, 1)).toVar();
    const least = float(0.0011).mul(v.z.negate()), big = max(s, least);
    c.mulAssign(min(1, s.div(big).mul(s.div(big)).add(0.12)));
    const e = positionGeometry.xy.mul(big).toVar();
    If(len.greaterThan(0), () => {
      // A stretched dot (a jet of water) leans the way its drop is going, and its card is turned along that in the view.
      const d = vec2(modelViewMatrix.mul(vec4(go, 0)).x, modelViewMatrix.mul(vec4(go, 0)).y).toVar(), l = length(d).toVar();
      If(l.greaterThan(1e-4), () => { d.assign(d.div(l)); e.assign(d.mul(positionGeometry.y).mul(big.add(l.mul(len))).add(vec2(d.y.negate(), d.x).mul(positionGeometry.x).mul(big))); });
    });
    // A dot that is not there this frame goes off the screen, as in the GLSL. vertexNode is the place on the screen, so the lens belongs in it.
    const gone = s.lessThanEqual(0).or(v.z.greaterThan(-0.2)); vC.assign(select(gone, vec3(0), c));
    return select(gone, vec4(2, 2, 2, 1), cameraProjectionMatrix.mul(vec4(v.xy.add(e), v.z, v.w)));
  })();
  m.colorNode = Fn(() => {
    const r = dot(vQ, vQ);
    If(r.greaterThan(1), () => { Discard(); });
    const a = float(1).sub(r).toVar(); a.assign(a.mul(a));
    // The hot core is what makes a firework a spark rather than a disc: the GLSL's a + pow(a,6)*1.4.
    return vec4(vC.mul(a.add(pow(a, 6).mul(1.4))), 1);
  })();
  return m;   // showSet.js hides the mesh until its show is on; hidden here, on the material, it would never be drawn
}

/** The fireworks of an evening. showSet.js's shells() fills the geometry with every spark's place, way, colour and kind. */
export const shellDots = (geometry, uT) => dots(geometry, ({ p, c, s, go, len }) => {
  const aA = attribute('aA', 'vec4'), aV = attribute('aV', 'vec4'), aC = attribute('aC', 'vec4'), aD = attribute('aD', 'vec2'), t = uT.sub(aA.w).toVar(), k = aD.x, e = aC.w;
  c.assign(aC.rgb.mul(2.6));
  // A spark that falls as ash for a moment after the burst: the GLSL's `k>2.5&&k<3.5`.
  If(k.greaterThan(2.5).and(k.lessThan(3.5)), () => {
    const u = t.add(1.5).toVar();
    If(u.greaterThan(0).and(u.lessThan(1.5)), () => {
      const y = float(1).sub(pow(float(1).sub(u.div(1.5)), 1.8));
      p.assign(vec3(aA.x.add(aV.x.mul(3).mul(float(1).sub(y))).add(h1(aD.y).sub(0.5).mul(0.7)), mix(6, aA.y, y), aA.z.add(aV.z.mul(3).mul(float(1).sub(y)))));
      s.assign(e); c.assign(c.mul(0.5).add(h1(aD.y.add(floor(uT.mul(20)))).mul(0.5)));
    });
  }).ElseIf(t.greaterThan(0).and(t.lessThan(aV.w)), () => {
    const a = t.div(aV.w).toVar();
    If(k.greaterThan(3.5), () => { p.assign(aA.xyz); s.assign(e.mul(float(1).sub(a))); c.assign(c.mul(float(1).sub(a).mul(0.55))); })
      .Else(() => {
        const palm = k.greaterThan(0.5).and(k.lessThan(1.5)), g = select(palm, float(1.05), float(1.9)), ex = float(1).sub(pow(E, g.mul(t).negate()));
        p.assign(aA.xyz.add(aV.xyz.mul(ex)).sub(vec3(0, select(palm, float(2.3), float(1.5)).mul(t).mul(t), 0)));
        go.assign(aV.xyz.mul(g).mul(pow(E, g.mul(t).negate())).sub(vec3(0, t.mul(3), 0))); len.assign(0.05); s.assign(e.mul(float(1).sub(a.mul(0.5))));
        const fade = float(1).sub(smoothstep(0.55, 1, a)).toVar();
        // A spark that crackles is seen or not, frame by frame; one that does not twinkles gently. Either way it fades, never flashes.
        If(k.greaterThan(1.5), () => { fade.mulAssign(select(a.greaterThan(0.45), select(h1(aD.y.add(floor(uT.mul(16)))).greaterThan(0.55), float(2.2), float(0)), float(1))); })
          .Else(() => { fade.mulAssign(float(0.82).add(sin(uT.mul(30).add(aD.y.mul(50))).mul(0.18))); });
        c.assign(c.mul(fade).add(vec3(1, 0.9, 0.7).mul(2).mul(pow(E, t.mul(-9)))));
      });
  });
});

/** Water that dances: every dot reads its jet's height, lean and colour from a small table the show writes once a frame (`tJ`), one row of
 *  heights and one of colours, and falls as a drop or rises as the burning jet of a coloured fountain. The GLSL body is showSet.js's
 *  fountains(). */
export const fountainDots = (geometry, uT, tJ) => dots(geometry, ({ p, c, s, go, len }) => {
  const aA = attribute('aA', 'vec4'), aS = attribute('aS', 'vec2');
  // The table is read where the dot's own jet stands: the GLSL's texelFetch(tJ, ivec2(int(aA.z+.5), row), 0).
  const at = ivec2(int(aA.z.add(0.5)), 0), j = textureLoad(tJ, at, 0), q = textureLoad(tJ, ivec2(int(aA.z.add(0.5)), 1), 0);
  const H = j.x;
  If(H.greaterThan(0.25), () => {
    const T = max(0.7, float(2).mul(pow(float(2).mul(H).div(10), 0.5))), a = fract(uT.div(T).add(aA.w)).toVar(), up = float(4).mul(H).mul(a).mul(float(1).sub(a)).toVar();
    // q.w > 0.5: the burning jets of a colour fountain rise and burn out; the rest fall as drops.
    If(q.w.greaterThan(0.5), () => {
      a.assign(fract(uT.mul(1.5).add(aA.w))); up.assign(H.mul(a));
      p.assign(vec3(aA.x.add(aS.x.mul(float(1.2).sub(a)).mul(0.9)).add(sin(uT.mul(9).add(a.mul(7))).mul(a).mul(0.5)), up, aA.y.add(aS.y.mul(float(1.2).sub(a)).mul(0.9))));
      s.assign(float(1.3).sub(a).mul(1.5)); c.assign(mix(vec3(3, 1.5, 0.35), vec3(1.4, 0.16, 0.02), a).mul(float(1).sub(a.mul(0.75))).mul(0.5));
    }).Else(() => {
      const w = float(0.05).add(a.mul(0.34)).add(H.mul(0.014).mul(a));
      p.assign(vec3(aA.x.add(aS.x.mul(w)).add(j.y.mul(H).mul(a).mul(0.9)), up, aA.y.add(aS.y.mul(w))));
      s.assign(float(0.09).add(a.mul(0.2)).add(H.mul(0.004)));
      c.assign(mix(q.rgb.mul(1.25), q.rgb.mul(0.5).add(vec3(0.32)), clamp(up.div(16), 0, 1)).mul(0.62).mul(float(1).sub(a.mul(0.6))));
      go.assign(vec3(j.y.mul(H).mul(0.9), float(4).mul(H).mul(float(1).sub(float(2).mul(a))), 0).div(T)); len.assign(0.085);
    });
  });
});

/** The bulbs on the parade floats: each one blinks on its own, on the show's clock, and every one is dark until the float is on. */
export const bulbDots = (geometry, uT, uOn) => dots(geometry, ({ p, c, s }) => {
  const aP = attribute('aP', 'vec3'), aC = attribute('aC', 'vec3'), aD = attribute('aD', 'float');
  const w = fract(uT.mul(0.55).sub(aD.mul(0.0312)).add(aP.z)), tw = float(0.55).add(select(w.greaterThan(0.4), float(0.45), float(0)));
  p.assign(aP); s.assign(uOn.mul(0.13)); c.assign(aC.mul(tw).mul(sin(uT.mul(3).add(aD)).mul(0.7).add(1.5)).mul(uOn));
});

/** A wall of fine spray with a film on it: the picture the show draws each frame, laid on a drifting wall of mist that fades at its edges.
 *  The GLSL is resort/showSet.js's mist(). */
export function mistMaterial(uT, uOn, tPic) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, fog: false }), vU = varying(uv(), 'vU');
  const hashAt = (p) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453));
  const noiseAt = (p) => { const i = floor(p), f = fract(p), s = f.mul(f).mul(float(3).sub(f.mul(2))); return mix(mix(hashAt(i), hashAt(i.add(vec2(1, 0))), s.x), mix(hashAt(i.add(vec2(0, 1))), hashAt(i.add(vec2(1, 1))), s.x), s.y); };
  m.colorNode = Fn(() => {
    const q = vU.mul(vec2(9, 5)).add(vec2(0, uT.mul(-1.3))), mm = noiseAt(q).mul(0.5).add(noiseAt(q.mul(2.3).add(3)).mul(0.3)).add(noiseAt(q.mul(5.1)).mul(0.2));
    const e = abs(vU.sub(vec2(0.5, 0.42))).mul(vec2(2, 1.72)), edge = float(1).sub(smoothstep(0.72, 1, length(e.mul(vec2(1, 0.92))).add(mm.mul(0.24))));
    const pic = texture(tPic, vU.add(mm.sub(0.5).mul(0.012))).rgb;
    return vec4(pic.mul(1.5).mul(mm.mul(0.6).add(0.62)).add(vec3(0.045, 0.06, 0.085).mul(mm)).mul(edge).mul(uOn), 1);
  })();
  return m;
}

/** Long soft beams that swing about: brightest where you look at one square on, fading along the way up, in the copy's own colour
 *  (instanceColor). The GLSL is resort/showSet.js's beams(). */
export function beamMaterial() {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: DoubleSide, blending: AdditiveBlending, fog: false });
  const vY = varying(positionGeometry.y, 'vY');
  // The GLSL's vN: the side of the beam in view space, `normalize(mat3(mm)*vec3(position.x,0.,position.z))`, each beam turned its own way.
  const vN = varying(Fn((builder) => { const side = vec4(positionGeometry.x, 0, positionGeometry.z, 0), M = instanced(builder); return normalize(modelViewMatrix.mul(M ? M.mul(side) : side).xyz); })(), 'vBeamN');
  // three lays the copy's own color (instanceColor) over a colorNode by itself: read here as well, every beam would be squared and dark.
  m.colorNode = Fn(() => { const r = abs(dot(vN.normalize(), positionView.negate().normalize())); return vec4(vec3(pow(float(1).sub(vY), 1.6).mul(r.mul(r)).mul(0.34)), 1); })();
  return m;
}

export default { dots, shellDots, fountainDots, bulbDots, mistMaterial, beamMaterial, h1 };
