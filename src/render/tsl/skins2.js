// The giants of the art styles 8 to 19 as nodes: the node twin of skins.js's skinWonder() and skins2.js's FRESH_WONDER. The surface of a wonder
// is settled in wonder.js before the style has its say, exactly as the GLSL orders it, so only the style's own pass is here. Below them, the road, the land and the scenery of the five styles skins.js does not draw (9, 16 to 19).
// Every line is the GLSL's, with the GLSL's constants. The sky of the same styles is in skinsSky.js.
import { If, select, float, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, sin, cos, length, mod, fwidth } from 'three/tsl';
import { inkWith, hash, noise, fbm, lin, wire as wireOf, wire, bar, pane, lead, flower, TRIP, PRESS } from './ink.js';
import { knit, scales, facet, khatam, ridge, caust, washes, beast, WASHI, PENCIL, SHEET, COAL, KAOLIN, SHEETW, GILT, LACQ } from './skins.js';

/** A wonder's own surface of styles 8 to 19. In: L the world's colours, k the kind (K in wonders/kit.js), q the surface's own coordinates, far 1
 *  near to 0 far off. c and glow are written in place, as the GLSL writes them through inout. Returns vec4: colour xyz, glow w. */
export const skinWonder = (L, k, q, far, c, glow) => {
  const style = L.style, ink5 = inkWith(L), wire = wireOf;
  If(isFresh(style).not(), () => {   // skins.js's styles: 8, 10 to 15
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

/** Whether a style is drawn by this file: 9 cave painting, 16 watercolour, 17 cut crystal, 18 gilded tile, 19 art deco. */
export const isFresh = (style) => style.equal(9).or(style.greaterThan(15));
/** wire() and bar() fade out by how fast their number runs across the picture; `thin` is a line that is never thinner than a pixel and a half. */
const thin = (w, d, at) => float(1).sub(smoothstep(w, fwidth(d).mul(1.5).add(w), abs(at)));

/** The road, the kerbs and the barriers of styles 9 and 16 to 19: the twin of skins2.js's freshRoad(). In and out as skinRoad() in skins.js. */
export const freshRoad = (L, k, s, d, h, y, A, B, deep, far) => {
  const style = L.style, ink5 = inkWith(L), I = (i) => L.ink.element(i), c = vec3(0).toVar(), glow = float(0.12).toVar(), road0 = k.equal(0), seam = (z) => float(1).sub(smoothstep(0, 0.05, z));
  If(k.equal(6), () => {   // kerbs
    const m = step(0.5, fract(s.mul(0.05))), a = I(0).mul(1.1).toVar(), b = KAOLIN.mul(1.05).toVar(); glow.assign(0.7);
    If(style.equal(16), () => { a.assign(I(0).mul(1.05)); b.assign(vec3(1, 0.98, 0.92)); })
      .ElseIf(style.equal(17), () => { a.assign(I(1).mul(1.1)); b.assign(I(2)); })
      .ElseIf(style.equal(18), () => { a.assign(I(0).mul(1.2)); b.assign(I(1).mul(1.15)); })
      .ElseIf(style.equal(19), () => { a.assign(GILT.mul(1.25)); b.assign(vec3(0.02, 0.05, 0.045)); });
    c.assign(mix(b, a, m));
    If(style.equal(17), () => { c.mulAssign(mix(1, facet(vec2(d.mul(1.5), s.mul(0.5))).x, far)); });
    If(style.equal(9).or(style.equal(16)), () => { c.mulAssign(float(0.86).add(noise(vec2(d.mul(2), s.mul(0.6))).mul(0.28).mul(far)).add(float(1).sub(far).mul(0.14))); });
  }).ElseIf(k.equal(7), () => {   // barriers
    If(style.equal(9), () => {   // plaster, with a beast drawn on it every fifteen metres
      const n = fbm(vec2(s.mul(0.06), y.mul(0.7))), id = floor(s.div(15)), q = vec2(mod(s, 15).div(2.7).sub(2.7), y.sub(1.15).div(1.05));
      c.assign(mix(lin(vec3(0.7, 0.44, 0.26)), lin(vec3(0.88, 0.64, 0.4)), n));
      c.assign(mix(c, c.mul(0.6), wire(y.mul(0.8).add(n.mul(0.5)).add(sin(s.mul(0.05)).mul(0.2)), 0.1).mul(far)));
      c.assign(mix(c, select(hash(vec2(id, 2)).greaterThan(0.5), I(0).mul(0.75), COAL.mul(3)), beast(q, floor(hash(vec2(id, 7)).mul(3)), id.add(1)).mul(far).mul(0.85))); glow.assign(0.2);
    }).ElseIf(style.equal(16), () => {
      const w = washes(fbm(vec2(s.mul(0.05), y.mul(0.45))).add(y.mul(0.1)), 5);
      c.assign(mix(ink5(floor(s.mul(0.02)).mul(0.2).add(0.1)), vec3(1, 0.98, 0.93), w.x.mul(0.45).add(0.3))); c.mulAssign(float(1).sub(w.y.mul(far).mul(0.3))); glow.assign(0.42);
    }).ElseIf(style.equal(17), () => {
      const f = facet(vec2(s.mul(0.28), y.mul(0.7)));
      c.assign(ink5(f.y.mul(0.5).add(floor(s.mul(0.025)).mul(0.2))).mul(f.x).mul(0.75)); c.addAssign(vec3(0.9, 0.95, 1).mul(float(1).sub(smoothstep(0, 0.07, f.z))).mul(far).mul(0.35)); glow.assign(0.55);
    }).ElseIf(style.equal(18), () => {
      const q = vec2(s.mul(0.3), y.mul(0.6)), r = khatam(q);
      c.assign(mix(I(0).mul(0.75), I(2), hash(floor(q)))); c.assign(mix(c, I(1).mul(1.1), step(r, 0.17))); c.assign(mix(c, I(4), step(r, 0.07)));
      c.assign(mix(c, GILT.mul(0.9), smoothstep(0.36, 0.38, r).mul(float(1).sub(smoothstep(0.42, 0.44, r))).mul(far))); glow.assign(0.35);
    }).Else(() => {
      const a = abs(fract(s.mul(0.055)).sub(0.5)).mul(2);
      c.assign(LACQ.mul(2).add(I(1).mul(0.12))); c.assign(mix(c, GILT, wire(y.mul(1.3).add(a.mul(2.4)), 0.22).mul(mix(0.35, 1, far)).mul(0.9)));
      c.assign(mix(c, GILT.mul(1.2), step(0.93, fract(y.mul(0.5))).mul(0.8))); glow.assign(0.55);
    });
  }).ElseIf(style.equal(9), () => {   // trodden clay with charcoal rubbed into it
    const n = fbm(vec2(d.mul(0.35), s.mul(0.045))), m = noise(vec2(d.mul(1.8), s.mul(0.3)));
    If(road0, () => {
      const e = h.sub(abs(d));
      c.assign(mix(deep.mul(0.75), deep.mul(1.75), n)); c.assign(mix(c, I(4).mul(0.4), smoothstep(0.62, 0.9, n).mul(0.45))); c.mulAssign(m.mul(far).mul(0.16).add(0.92));
      c.assign(mix(c, KAOLIN.mul(0.75), step(1.1, e).mul(step(e, 1.45)).mul(smoothstep(0.25, 0.45, noise(vec2(s.mul(0.5), 3)))).mul(0.8)));
    }).Else(() => { c.assign(mix(A, B, n.mul(0.55).add(0.25)).mul(m.mul(far).mul(0.2).add(0.9))); }); glow.assign(0.12);
  }).ElseIf(style.equal(16), () => {   // a wet brush pulled along the road
    const w = washes(fbm(vec2(d.mul(0.22).add(sin(s.mul(0.02)).mul(0.4)), s.mul(0.028))), select(road0, float(4), float(5)));
    If(road0, () => {
      const e = h.sub(abs(d));
      c.assign(mix(deep.mul(0.85), deep.mul(1.7), w.x)); c.assign(mix(c, ink5(s.mul(0.0015)).mul(0.5), 0.1)); c.mulAssign(float(1).sub(w.y.mul(far).mul(0.22))); c.assign(mix(c, SHEETW, step(1.1, e).mul(step(e, 1.4)).mul(0.55)));
    }).Else(() => { c.assign(mix(A, B, w.x.mul(0.5).add(0.35))); c.assign(mix(c, SHEETW, 0.16)); c.mulAssign(float(1).sub(w.y.mul(far).mul(0.25))); }); glow.assign(0.2);
  }).ElseIf(style.equal(17), () => {   // dark glass, cut along the way you run
    const f = facet(vec2(d.mul(0.3), s.mul(0.045)));
    If(road0, () => { c.assign(deep.mul(f.y.mul(0.95).add(0.65))); c.assign(mix(c, ink5(f.y.mul(0.4).add(0.5)).mul(0.35), f.y.mul(0.3))); c.addAssign(ink5(s.mul(0.002)).mul(0.16).mul(seam(f.z)).mul(far)); })
      .Else(() => { c.assign(mix(A, B, f.y.mul(0.7).add(0.2)).mul(float(1).sub(seam(f.z).mul(far).mul(0.3)))); }); glow.assign(0.3);
  }).ElseIf(style.equal(18), () => {   // long paving with a runner of stars down the middle
    If(road0, () => {
      const q = vec2(d.mul(0.45).add(0.5), s.mul(0.1)), n = floor(vec2(q.x.add(mod(floor(q.y), 2).mul(0.5)), q.y)), r = khatam(vec2(d.mul(0.2).add(0.5), s.mul(0.05))), mid = float(1).sub(smoothstep(2.4, 2.6, abs(d))), e = h.sub(abs(d));
      c.assign(deep.mul(mix(0.5, hash(n), far).mul(0.5).add(0.85))); c.assign(mix(c, I(0).mul(0.42), mid.mul(0.55))); c.assign(mix(c, I(1).mul(0.55), mid.mul(step(r, 0.2)).mul(mix(0.4, 0.8, far)))); c.assign(mix(c, GILT.mul(0.75), step(1.1, e).mul(step(e, 1.5))));
    }).Else(() => { const r = khatam(vec2(d.mul(0.5), s.mul(0.08))); c.assign(mix(A, B, mix(0.5, step(r, 0.27), far).mul(0.4).add(0.3))); }); glow.assign(0.16);
  }).Else(() => {   // black lacquer with gold drawn into it
    If(road0, () => {
      const a = abs(d), v = wire(s.mul(0.035).add(a.mul(0.1)), 0.03).mul(step(a, h.mul(0.45)));
      c.assign(deep.mul(noise(vec2(d.mul(0.5), s.mul(0.02))).mul(0.5).add(0.8))); c.assign(mix(c, GILT.mul(0.8), thin(0.06, d, a.sub(h.sub(1.4))))); c.assign(mix(c, GILT.mul(0.55), thin(0.04, d, a.sub(h.sub(2.1))).mul(0.8)));
      c.assign(mix(c, I(1).mul(0.55).add(GILT.mul(0.1)), v.mul(far).mul(0.8))); glow.assign(0.34);
    }).Else(() => { const v = bar(d.mul(0.35).add(abs(fract(s.mul(0.03)).sub(0.5)).mul(2))); c.assign(mix(A, B, mix(0.5, v, far).mul(0.35).add(0.3))); glow.assign(0.18); });
  });
  return vec4(c, glow);
};

/** The land of the same five: the twin of freshGround(). */
export const freshGround = (L, w, dist, near) => {
  const style = L.style, ink5 = inkWith(L), I = (i) => L.ink.element(i), c = vec3(0).toVar(), glow = float(0.14).toVar(), far = float(1).sub(smoothstep(160, 420, dist));
  If(style.equal(9), () => {   // ochre earth, cracked, with the odd beast scratched into it
    const n = fbm(w.mul(0.01)), m = fbm(w.mul(0.045).add(4)), t = pane(w.mul(0.05)), q = w.div(46), id = floor(q), f = fract(q).sub(0.5).mul(3.6), a0 = floor(hash(id).mul(4)).mul(1.5708), cs = cos(a0), sn = sin(a0);
    c.assign(mix(lin(vec3(0.8, 0.52, 0.29)), lin(vec3(0.93, 0.72, 0.46)), smoothstep(0.3, 0.7, n))); c.assign(mix(c, I(0).mul(0.75), smoothstep(0.56, 0.7, m).mul(0.45)));
    c.mulAssign(float(1).sub(wire(n.mul(13).add(m.mul(0.5)), 0.07).mul(far).mul(0.34))); c.mulAssign(float(1).sub(lead(t.x, 0.02).mul(near).mul(step(0.45, n)).mul(0.35)));
    c.assign(mix(c, select(hash(id.add(3)).greaterThan(0.5), COAL.mul(4), KAOLIN), beast(vec2(cs.mul(f.x).sub(sn.mul(f.y)), sn.mul(f.x).add(cs.mul(f.y))), floor(hash(id.add(9)).mul(3)), hash(id).mul(6)).mul(step(0.62, hash(id.add(5)))).mul(far).mul(0.6))); glow.assign(0.12);
  }).ElseIf(style.equal(16), () => {   // washes of meadow, with flowers dabbed on
    const m = fbm(w.mul(0.006).add(8)), a = washes(fbm(w.mul(0.016)), 6), q = w.mul(0.055), id = floor(q), fl = flower(q, 5, hash(id).mul(6)), on = step(0.66, hash(id.add(4))).mul(near), r = length(fract(q).sub(0.5));
    const g = mix(mix(I(2), I(1), smoothstep(0.45, 0.75, m).mul(0.6)), I(3), smoothstep(0.55, 0.35, m).mul(0.35));
    c.assign(mix(g.mul(0.75), mix(g, SHEETW, 0.62), a.x)); c.mulAssign(float(1).sub(a.y.mul(far).mul(0.22)));
    c.assign(mix(c, mix(ink5(hash(id).mul(0.8)), vec3(1), r.mul(0.35).add(0.25)), on.mul(smoothstep(0.03, -0.05, fl)))); c.assign(mix(c, I(1), on.mul(smoothstep(0.09, 0.06, r)))); glow.assign(0.2);
  }).ElseIf(style.equal(17), () => {   // the floor of the stone
    const f = facet(w.mul(0.045)), g = facet(w.mul(0.013).add(7)), v = smoothstep(0.45, 0.62, fbm(w.mul(0.008)));
    c.assign(mix(vec3(0.03, 0.018, 0.085), ink5(g.y.mul(0.6).add(0.05)).mul(0.42), v).mul(f.y.mul(0.9).add(0.55))); c.addAssign(ink5(g.y.mul(0.6).add(0.3)).mul(float(1).sub(smoothstep(0, 0.05, f.z))).mul(v).mul(near).mul(0.24));
    c.assign(mix(c, I(2).mul(0.8), wire(fbm(w.mul(0.012)).mul(6), 0.05).mul(far).mul(0.55))); glow.assign(0.42);
  }).ElseIf(style.equal(18), () => {   // dunes, and squares laid in glazed tile
    const n = fbm(w.mul(0.007)), dune = sin(w.x.mul(0.05).add(w.y.mul(0.022)).add(n.mul(5))), sq = smoothstep(0.505, 0.515, n), q = w.mul(0.05), id = floor(q), r = khatam(q), big = khatam(w.mul(0.0125).add(0.5)), soft = mix(0.3, 1, far);
    const sand = mix(lin(vec3(0.88, 0.62, 0.36)), lin(vec3(0.98, 0.82, 0.56)), dune.mul(far).mul(0.5).add(0.5)).mul(float(1).sub(bar(w.x.mul(0.4).add(w.y.mul(0.9)).mul(0.1).add(n.mul(3))).mul(near).mul(0.1)));
    const t = mix(I(2).mul(0.8), I(0).mul(0.85), step(0.5, hash(floor(w.mul(0.0125).add(0.5))))).toVar(); t.assign(mix(t, I(4), step(r, 0.27).mul(soft))); t.assign(mix(t, select(hash(id).greaterThan(0.5), I(3), I(1)), step(r, 0.15).mul(soft))); t.assign(mix(t, GILT.mul(0.9), step(big, 0.33).mul(step(0.3, big))));
    c.assign(mix(sand, t, sq)); c.assign(mix(c, GILT, float(1).sub(smoothstep(0.003, fwidth(n).add(0.004), abs(n.sub(0.51)))).mul(far))); glow.assign(0.14);
  }).Else(() => {   // gold fans on lacquer, and lit streets between the blocks
    const q = w.mul(0.022), e = scales(q), b = abs(fract(w.div(92)).sub(0.5)), edge = max(b.x, b.y), st = step(0.462, edge);
    c.assign(mix(LACQ.mul(1.5), I(1).mul(0.22), hash(floor(q.mul(0.5))).mul(0.65).add(0.35))); c.assign(mix(c, GILT.mul(0.62), max(wire(e.x.mul(4), 0.16), smoothstep(0.93, 0.98, e.x)).mul(far).mul(0.85)));
    c.assign(mix(c, vec3(0.012, 0.014, 0.018), st)); c.assign(mix(c, vec3(1, 0.72, 0.34).mul(0.75), st.mul(step(0.4, fract(select(b.x.greaterThan(b.y), w.y, w.x).mul(0.1)))).mul(step(0.48, edge)).mul(step(edge, 0.484)).mul(far))); glow.assign(0.36);
  });
  return vec4(c, glow);
};

/** The scenery of the same five: the twin of freshProp(). In and out as skinProp() in skins.js. */
export const freshProp = (L, Lpos, an, b, vid, sh, sc) => {
  const style = L.style, ink5 = inkWith(L), up = Lpos.y.mul(sc), own = vid.add(sh), c = vec3(0).toVar(), glow = float(0.12).toVar();
  If(style.equal(9), () => {
    const n = noise(vec2(an.mul(2), up.mul(4))).mul(0.6).add(noise(vec2(an.mul(5), up.mul(11).add(vid.mul(9)))).mul(0.4));
    c.assign(ink5(own).mul(n.mul(0.55).add(0.72))); c.assign(mix(c, KAOLIN, wire(up.mul(1.6).add(sin(an.mul(3)).mul(0.3)), 0.1).mul(0.6))); glow.assign(0.12);
  }).ElseIf(style.equal(16), () => {
    const w = washes(noise(vec2(an.mul(1.4).add(vid.mul(5)), up.mul(2.2))).mul(0.6).add(noise(vec2(an.mul(4), up.mul(6))).mul(0.4)), 4);
    c.assign(ink5(own.add(w.x.mul(0.06)))); c.assign(mix(c.mul(0.85), mix(c, SHEETW, 0.6), w.x)); c.mulAssign(float(1).sub(w.y.mul(0.25))); glow.assign(0.24);
  }).ElseIf(style.equal(17), () => {
    const q = facet(vec2(an.mul(1.2732), up.mul(1.5)));
    c.assign(ink5(q.y.mul(0.35).add(own)).mul(q.y.mul(0.95).add(0.45))); c.addAssign(vec3(0.8, 0.9, 1).mul(float(1).sub(smoothstep(0, 0.06, q.z))).mul(0.3)); glow.assign(0.6);
  }).ElseIf(style.equal(18), () => {
    const q = vec2(an.mul(1.2732), up.mul(2)), r = khatam(q), row = floor(q.y.mul(0.34)).mul(0.2).add(own);
    c.assign(mix(ink5(row), L.ink.element(4), step(r, 0.28))); c.assign(mix(c, ink5(row.add(0.4)), step(r, 0.16))); c.assign(mix(c, GILT, wire(up.mul(0.68), 0.07))); glow.assign(0.18);
  }).Else(() => {
    const a = abs(fract(an.mul(1.2732)).sub(0.5)).mul(2);
    c.assign(mix(LACQ.mul(3), ink5(vid.mul(0.4).add(sh)).mul(0.4), step(0.5, fract(floor(b).mul(0.5))).mul(0.5).add(0.5))); c.assign(mix(c, GILT, wire(up.mul(3).add(a.mul(0.9)), 0.13))); glow.assign(0.4);
  });
  return vec4(c, glow);
};

export default { skinWonder, freshRoad, freshGround, freshProp, isFresh };
