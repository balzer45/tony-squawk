// The giants of the art styles 8 to 19 as nodes: the node twin of skins.js's skinWonder() and skins2.js's FRESH_WONDER. The surface of a wonder
// is settled in wonder.js before the style has its say, exactly as the GLSL orders it, so only the style's own pass is here.
// Every line is the GLSL's, with the GLSL's constants. The sky of the same styles is in skinsSky.js.
import { If, select, float, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, sin, length, mod } from 'three/tsl';
import { inkWith, hash, noise, fbm, lin, wire as wireOf, bar, TRIP, PRESS } from './ink.js';
import { knit, scales, facet, khatam, ridge, caust, washes, WASHI, PENCIL, SHEET, COAL, KAOLIN, SHEETW, GILT } from './skins.js';

/** A wonder's own surface of styles 8 to 19. In: L the world's colours, k the kind (K in wonders/kit.js), q the surface's own coordinates, far 1
 *  near to 0 far off. c and glow are written in place, as the GLSL writes them through inout. Returns vec4: colour xyz, glow w. */
export const skinWonder = (L, k, q, far, c, glow) => {
  const style = L.style, ink5 = inkWith(L), wire = wireOf;
  If(style.lessThanEqual(15), () => {   // skins.js's styles: 8, 10 to 15
    If(style.equal(8), () => {   // a card with a cut edge, lifted a little off the one behind
      const x = q.x.mul(0.5).add(sin(q.y.mul(1.7)).mul(0.35)), f = fract(x);
      c.assign(mix(c, lin(vec3(1, 0.95, 0.84)), 0.1).mul(float(0.82).add(hash(vec2(floor(x), 2)).mul(0.18))));
      c.mulAssign(float(1).sub(smoothstep(0.22, 0, f).mul(far).mul(0.35)));
      c.assign(mix(c, vec3(1, 0.98, 0.93), smoothstep(0.93, 0.95, f).mul(far).mul(0.8))); glow.assign(min(glow, 0.3));
    }).ElseIf(style.equal(10), () => {   // the grain of the block, drawn as one wave
      const s = scales(q.mul(0.8));
      c.assign(mix(c, WASHI, 0.12)); c.assign(mix(c, c.mul(0.6), bar(s.x.mul(2)).mul(far).mul(0.65)));
      c.assign(mix(c, PRESS.mul(2), smoothstep(0.93, 0.97, s.x).mul(far).mul(0.7))); glow.assign(min(glow, 0.25));
    }).ElseIf(style.equal(11), () => {   // thick paint, worked wet into wet
      const n = noise(vec2(q.x.mul(1.4).add(sin(q.y.mul(0.8)).mul(1.5)), q.y.mul(6))).mul(0.65).add(noise(q.mul(vec2(3, 13))).mul(0.35));
      c.assign(mix(c.mul(0.6), mix(c, ink5(floor(n.mul(4)).mul(0.2)), 0.25).mul(1.2), smoothstep(0.2, 0.8, n)));
      c.mulAssign(float(1).add(ridge(n).mul(far).mul(0.45)));
    }).ElseIf(style.equal(12), () => {   // a skin of little mirrors
      const n = floor(q.mul(2.5)), g = abs(fract(q.mul(2.5)).sub(0.5)), r = hash(n), t = sin(r.mul(60).add(TRIP.uTime.mul(0.7))).mul(0.5).add(0.5);
      c.assign(mix(c.mul(0.25), mix(vec3(1), c.mul(1.6), 0.7), mix(0.4, t.mul(t), far)));
      c.mulAssign(float(1).sub(step(0.44, max(g.x, g.y)).mul(far).mul(0.7))); glow.assign(max(glow, 0.45));
    }).ElseIf(style.equal(13), () => {   // wet, and close under the light
      const p = q.mul(2.2), r = length(fract(p).sub(0.5));
      c.assign(mix(c, c.mul(0.45), smoothstep(0.2, 0.5, r).mul(far)));
      c.assign(mix(c, vec3(1, 0.93, 0.8), smoothstep(0.16, 0.1, r).mul(far).mul(0.45)));
      c.addAssign(vec3(0.12, 0.35, 0.35).mul(caust(q.mul(1.3), TRIP.uTime.mul(0.5))).mul(0.5)); glow.assign(max(glow, 0.22));
    }).ElseIf(style.equal(14), () => {   // the drawing, and only the drawing
      const w = max(wire(q.x.mul(0.5), 0.035), wire(q.y, 0.05));
      c.assign(mix(SHEET.mul(1.7).add(c.mul(0.12)), mix(PENCIL, c, 0.3), w)); glow.assign(float(0.35).add(w.mul(0.4)));
    }).Else(() => {   // wool
      const s = knit(q.mul(vec2(3, 3.4))), m = step(mod(s.z, 9), 1.5);
      c.assign(mix(c, lin(vec3(0.97, 0.91, 0.8)), m.mul(0.8)).mul(mix(0.85, s.x.mul(1.15), far))); glow.assign(min(glow, 0.25));
    });
  }).Else(() => {   // skins2.js's own styles: 9 and 16 to 19
    If(style.equal(9), () => { const n = fbm(q.mul(0.8)); c.mulAssign(float(0.7).add(n.mul(0.62))); c.assign(mix(c, COAL.mul(3), wire(n.mul(7), 0.07).mul(far).mul(0.45))); glow.assign(min(glow, 0.35)); })
      .ElseIf(style.equal(16), () => { const n = fbm(q.mul(0.42).add(3)), w = washes(n, 5); c.assign(mix(c.mul(0.86), mix(c, SHEETW, 0.52), w.x)); c.mulAssign(float(1).sub(w.y.mul(far).mul(0.24))); glow.assign(clamp(glow, 0.18, 0.5)); })
      .ElseIf(style.equal(17), () => { const f = facet(q.mul(0.7)); c.assign(mix(c, ink5(f.y.mul(0.5).add(0.1)), 0.22).mul(float(0.55).add(f.y.mul(0.8)))); c.addAssign(vec3(0.85, 0.92, 1).mul(float(1).sub(smoothstep(0, 0.05, f.z))).mul(far).mul(0.28)); glow.assign(max(glow, 0.36)); })
      .ElseIf(style.equal(18), () => { const r = khatam(q.mul(0.6)); c.mulAssign(0.92); c.assign(mix(c, mix(c, GILT, 0.65), step(r, 0.27).mul(mix(0.4, 1, far)))); c.assign(mix(c, GILT, smoothstep(0.355, 0.365, r).mul(float(1).sub(smoothstep(0.4, 0.41, r))).mul(far).mul(0.8))); glow.assign(min(glow, 0.5)); })
      .Else(() => {   // art deco: gold drawn into black lacquer
        const a = abs(fract(q.x.mul(0.5)).sub(0.5)).mul(2);
        c.mulAssign(0.62); c.assign(mix(c, GILT.mul(1.05), wire(q.y.add(a.mul(0.8)), 0.08).mul(mix(0.4, 1, far)).mul(0.75))); glow.assign(max(glow, 0.3));
      });
  });
  return vec4(c, glow);
};

export default { skinWonder };
