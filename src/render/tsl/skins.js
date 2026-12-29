// The art styles 8 to 19 as nodes: the node twin of src/render/skins.js (8 pop-up book, 10 woodblock, 11 oils, 12 mirror ball, 13 deep reef,
// 14 blueprint, 15 woolly) and of FRESH_* in skins2.js (9 cave, 16 watercolour, 17 crystal, 18 gilded tile, 19 art deco), which is ported in
// skins2.js beside this file. The GLSL stays until the default is turned over; until then both draw the same pictures and neither may drift.
// Every line here is the GLSL's, in the GLSL's order, with the same constants: a style that draws nothing here draws black, which is why the
// default was held back until these existed (see my-tools/HANDBACK.md).
// The rules of the GLSL hold here too: colours drift and never flash, patterns fade before they can shimmer, and the road stays the calmest thing.
import { Fn, If, float, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, pow, sin, cos, length, mod, ceil, select, fwidth, dFdx, dFdy, dot, exp, cameraPosition } from 'three/tsl';
import { hash, noise, fbm, lin, inkWith, bar, wire, curls, flower, stars, liquid, TRIP, VELVET, PRESS, SOOT, CHALK } from './ink.js';

/** The two papers and the two inks the woodblock and the blueprint are drawn on, and the cave's coal. */
export const WASHI = vec3(0.88, 0.74, 0.49), PENCIL = vec3(0.86, 0.94, 1), SHEET = vec3(0.012, 0.085, 0.3);
export const COAL = vec3(0.02, 0.012, 0.01), KAOLIN = vec3(0.86, 0.76, 0.58), SHEETW = vec3(0.9, 0.88, 0.8), GILT = vec3(0.92, 0.56, 0.14), GROUT = vec3(0.62, 0.44, 0.24), LACQ = vec3(0.006, 0.01, 0.013);

// ---------- the library every style of skins.js borrows
/** Knitting. p in stitches. x: light on the yarn, yz: which stitch. */
export const knit = Fn(([p]) => {
  const fx = fract(p.x).sub(0.5), y = p.y.sub(abs(fx).mul(0.95)), f = fract(y), w = max(fwidth(p.x), fwidth(p.y)), l = sin(f.mul(3.1416));
  const s = float(0.35).add(pow(max(l, 0), 0.55).mul(0.65)).toVar();
  s.mulAssign(float(0.35).add(smoothstep(0, 0.13, abs(fx)).mul(0.65)));
  s.mulAssign(float(0.45).add(smoothstep(0.5, 0.36, abs(fx)).mul(0.55)));
  return vec3(mix(s.mul(1.25), 0.72, smoothstep(0.22, 0.6, w)), floor(p.x), floor(y));
});
/** Overlapping fish-scale waves. x: 0 in the middle to 1 at the rim, y: which one. The GLSL returns from inside its loop; the first wave
 *  that covers the spot is kept here, exactly as returning would have kept it. */
export const scales = Fn(([p]) => {
  const r0 = ceil(p.y.mul(4).sub(2)), out = vec2(1, 0).toVar(), found = float(0).toVar();
  for (let i = 0; i < 4; i++) {
    const r = r0.add(i), o = mod(r, 2).mul(0.5), n = floor(p.x.sub(o).add(0.5)), dd = length(p.sub(vec2(n.add(o), r.mul(0.25)))).mul(2);
    If(found.lessThan(0.5).and(dd.lessThan(1)), () => { out.assign(vec2(dd, hash(vec2(n, r)))); found.assign(1); });
  }
  return out;
});
/** The net of light a wavy surface throws on what is below it. */
export const caust = Fn(([p, t]) => {
  const q = p.add(vec2(sin(p.y.mul(1.1).add(t)), cos(p.x.mul(1.3).sub(t.mul(0.8)))).mul(0.6));
  const a = abs(noise(q.mul(1.7).add(t.mul(0.3))).sub(0.5)), b = abs(noise(q.yx.mul(2.1).sub(t.mul(0.25)).add(9)).sub(0.5));
  return pow(clamp(float(1).sub(min(a, b).mul(4.6)), 0, 1), 3);
});
/** Light on the ridges of thick paint. n is how high the paint stands. */
export const ridge = Fn(([n]) => clamp(dFdx(n).sub(dFdy(n)).mul(2.2).div(fwidth(n).add(0.02)), -1, 1));

// ---------- the library every style of skins2.js borrows
/** A face of a cut stone. x: light on it, y: which one, z: how far to its edge. */
export const facet = Fn(([p]) => {
  const q = vec2(p.x.add(p.y.mul(0.57735)), p.y.mul(1.1547)), n = floor(q), f = fract(q), up = step(1, f.x.add(f.y));
  const e = select(up.lessThan(0.5), min(min(f.x, f.y), float(1).sub(f.x).sub(f.y)), min(min(float(1).sub(f.x), float(1).sub(f.y)), f.x.add(f.y).sub(1)));
  const id = hash(n.add(up.mul(37)));
  return vec3(float(0.62).add(id.mul(0.76)), id, e);
});
/** Two squares laid over each other, corner over side: how far from the middle of such a star. */
export const khatam = Fn(([p]) => { const q = abs(fract(p).sub(0.5)); return min(max(q.x, q.y), q.x.add(q.y).mul(0.7071)); });
/** Wet paint that dried: x its tone in steps, y the darker rim where the colour gathered. */
export const washes = Fn(([n, k]) => {
  const x = n.mul(k), f = fract(x), a = fwidth(x).add(0.002);
  return vec2(floor(x).add(smoothstep(0, a.add(0.1), f)).div(k), smoothstep(0, a, f).mul(smoothstep(a.add(0.16), 0.03, f)));
});
/** One beast from the wall of a cave, walking to the right, about 1.6 wide. kind 0: tusks and a hump, 1: horns, 2: one of us. */
export const beast = Fn(([q, kind, t]) => {
  const leg = float(0).toVar();
  for (let i = 0; i < 4; i++) {
    const x = float(-0.42 + 0.26 * i).add(select(kind.greaterThan(1.5), 0.12, 0)), sw = sin(t.add(i * 1.9)).mul(0.1).mul(clamp(q.y.negate().mul(2), 0, 1));
    const stepLeg = step(abs(q.x.sub(x).sub(sw)), float(0.05).sub(step(q.y, -0.35).mul(0.012))).mul(step(q.y, -0.05)).mul(step(-0.56, q.y)).mul(select(kind.greaterThan(1.5), step(abs(float(i).sub(1.5)), 0.6), float(1)));
    leg.assign(max(leg, stepLeg));
  }
  const b = q.sub(vec2(-0.03, 0.06)), body = step(length(b.mul(vec2(1.55, float(2.6).sub(step(kind, 0.5).mul(0.5))))), 1).toVar();
  const top = step(length(q.sub(vec2(0.2, 0.24)).mul(vec2(2.7, 3.1))), 1).mul(step(kind, 0.5));
  const out = float(0).toVar();
  If(kind.greaterThan(1.5), () => {
    body.assign(step(length(q.sub(vec2(0, 0.05)).mul(vec2(2.6, 4.2))), 1));
    const n = step(abs(q.x.sub(0.34).sub(sin(q.y.sub(0.1).mul(7)).mul(0.1))), 0.045).mul(step(0.05, q.y)).mul(step(q.y, 0.6));
    out.assign(max(max(body, leg), max(n, max(step(length(q.sub(vec2(0.38, 0.62)).mul(vec2(1, 1.2))), 0.085), step(abs(q.y.sub(0.6).add(q.x.sub(0.42).mul(0.8))), 0.035).mul(step(0.42, q.x)).mul(step(q.x, 0.56))))));
  }).Else(() => {
    const e = q.sub(vec2(0.68, 0.14)), head = step(length(e.mul(vec2(3.8, 3.2))), 1);
    const arc = abs(length(q.sub(vec2(0.92, select(kind.lessThan(0.5), 0.1, 0.42)))).sub(0.21));
    const horn = step(arc, 0.026).mul(select(kind.lessThan(0.5), step(q.y, 0.06), step(q.y, 0.44).mul(step(q.x, 1)).mul(step(0.3, q.y))));
    const trunk = select(kind.lessThan(0.5), step(abs(q.x.sub(0.9).sub(sin(q.y.mul(9)).mul(0.05))), 0.034).mul(step(q.y, 0.1)).mul(step(-0.42, q.y)), float(0));
    out.assign(max(max(max(body, leg), max(top, head)), max(horn, trunk)));
  });
  return out;
});

/** The road, the kerbs and the barriers of styles 8, 10 to 15. In: k the kind (KIND in psychedelia.js), s along the road, d across it, h half its
 *  width, y the barrier's height, A and B the style's dark and light tone, deep the road's own, far 1 near to 0 far off. Returns vec4: the
 *  colour in xyz, the glow in w. */
export const skinRoad = (L, k, s, d, h, y, up, vW, A, B, deep, far) => {
  const style = L.style, ink5 = inkWith(L), c = vec3(0).toVar(), glow = float(0.12).toVar(), road = k.equal(0).or(k.equal(3)), p = vec2(d, s.mul(0.2));
  If(k.equal(6), () => {   // kerbs: the brightest thing on the ground, so the edge always reads
    const m = step(0.5, fract(s.mul(0.05))), a = ink5(floor(s.mul(0.05)).mul(0.2)).toVar(), b = lin(vec3(1, 0.96, 0.88)).toVar();
    glow.assign(0.7);
    If(style.equal(10), () => { a.assign(L.ink.element(1)); b.assign(WASHI.mul(1.1)); })
      .ElseIf(style.equal(14), () => { a.assign(vec3(1)); b.assign(lin(vec3(0.45, 0.7, 1))); })
      .ElseIf(style.equal(13), () => { a.assign(L.ink.element(0).mul(1.1)); b.assign(L.ink.element(1).mul(1.05)); });
    c.assign(mix(b, a, m));
    If(style.equal(15), () => { c.mulAssign(knit(vec2(d.mul(3), s.mul(1.4))).x); });
    If(style.equal(12), () => { c.mulAssign(float(0.7).add(hash(floor(vec2(d.mul(3), s.mul(1.5)))).mul(0.6).mul(far))); glow.assign(1); });
  }).ElseIf(k.equal(7), () => {   // barriers
    c.assign(ink5(s.mul(0.006).add(up.mul(0.09))));   // the GLSL's ink(s*.006+vW.y*.09): the caller passes the height the mesh has
    glow.assign(0.42);
    If(style.equal(8), () => {
      const id = floor(s.mul(0.0414)), e0 = float(0.45).add(abs(sin(s.mul(0.13))).mul(0.32));
      c.assign(select(y.lessThan(e0), ink5(id.mul(0.2).add(0.2)), ink5(id.mul(0.2).add(0.6)).mul(0.95)));
      c.assign(mix(c, vec3(1), float(1).sub(smoothstep(0.03, 0.05, abs(y.sub(e0)))).mul(far)));
      c.mulAssign(float(1).sub(smoothstep(0.22, 0, y.sub(e0)).mul(step(e0, y)).mul(0.3))); glow.assign(0.3);
    }).ElseIf(style.equal(10), () => {
      const q = scales(vec2(s.mul(0.3), y.mul(0.55)));
      c.assign(mix(L.ink.element(0), WASHI, bar(q.x.mul(2.5)).mul(0.8))); c.assign(mix(c, PRESS, smoothstep(0.93, 0.98, q.x).mul(far))); glow.assign(0.2);
    }).ElseIf(style.equal(11), () => {
      const n = noise(vec2(s.mul(0.35).add(y.mul(1.5)), y.mul(7).add(sin(s.mul(0.08)).mul(2))));
      c.assign(mix(ink5(s.mul(0.006)), ink5(s.mul(0.006).add(0.3)), smoothstep(0.3, 0.7, n)));
      c.mulAssign(float(1).add(ridge(n).mul(0.4).mul(far))); glow.assign(0.3);
    }).ElseIf(style.equal(12), () => {
      const n = floor(vec2(s.mul(1.2), y.mul(3))), f = abs(fract(vec2(s.mul(1.2), y.mul(3))).sub(0.5)), r = hash(n), t = sin(r.mul(50).add(TRIP.uTime.mul(0.7)).add(s.mul(0.05))).mul(0.5).add(0.5);
      c.assign(mix(vec3(0.1, 0.09, 0.16), mix(vec3(1), ink5(r.add(0.2)), 0.6), mix(0.35, t.mul(t), far)));
      c.mulAssign(float(1).sub(step(0.44, max(f.x, f.y)).mul(far).mul(0.8))); glow.assign(0.6);
    }).ElseIf(style.equal(13), () => {
      const q = vec2(s.mul(0.55), y.mul(1.5)), n = floor(q), r = length(fract(q).sub(0.5).sub(vec2(hash(n), hash(n.add(5))).sub(0.5).mul(0.25)));
      c.assign(ink5(hash(n.mul(vec2(1, 3))).mul(0.5).add(floor(s.mul(0.03)).mul(0.2))).mul(0.8));
      c.assign(mix(c, c.mul(0.35).add(vec3(0, 0.03, 0.05)), smoothstep(0.2, 0.46, r).mul(far)));
      c.addAssign(smoothstep(0.14, 0.05, r).mul(far).mul(0.35)); glow.assign(0.3);
    }).ElseIf(style.equal(14), () => {
      c.assign(SHEET.mul(1.5));
      const w = max(wire(s.add(y.mul(1.1)).mul(0.5), 0.05), max(wire(s.sub(y.mul(1.1)).mul(0.5), 0.05), step(0.93, y)));
      c.assign(mix(c, PENCIL, w.mul(0.9))); glow.assign(0.55);
    }).Else(() => {
      const q = knit(vec2(s.mul(2.4), y.mul(6))), m = abs(mod(q.yz, vec2(12, 8)).sub(vec2(6, 4))), dia = step(m.x.add(m.y), 3.5);
      c.assign(mix(ink5(floor(s.mul(0.05)).mul(0.2)), lin(vec3(0.98, 0.93, 0.84)), dia).mul(q.x)); glow.assign(0.2);
    });
  }).ElseIf(style.equal(8), () => {   // sheets of card, each with a cut edge and a shadow on the one below
    const x = select(road, d.mul(0.17).add(sin(s.mul(0.026)).mul(0.55)).add(sin(s.mul(0.09)).mul(0.12)), curls(p.mul(0.095)).mul(1.15)), f = fract(x), a = fwidth(x).mul(1.3).add(0.002), id = hash(vec2(floor(x), 3));
    c.assign(select(k.equal(0), mix(deep.mul(0.85), deep.mul(1.6), id), mix(A, B, float(0.25).add(id.mul(0.5)))));
    c.mulAssign(float(1).sub(smoothstep(0.26, 0, f).mul(smoothstep(0, a, f)).mul(0.42)));
    c.assign(mix(c, mix(c, vec3(1, 0.98, 0.93), select(k.equal(0), 0.34, 0.36)), smoothstep(float(1).sub(0.045).sub(a), float(1).sub(0.045), f).mul(far)));
    c.mulAssign(float(0.95).add(noise(vec2(d.mul(3), s.mul(3))).mul(0.1).mul(far))); glow.assign(0.12);
  }).ElseIf(style.equal(10), () => {   // the grain of the block, and waves laid over each other like tiles
    If(road, () => {
      const g = d.mul(0.9).add(noise(vec2(d.mul(0.35), s.mul(0.022))).mul(2.2));
      c.assign(mix(select(k.equal(0), deep.mul(0.95), A), select(k.equal(0), deep.mul(1.7), B.mul(0.8)), bar(g).mul(0.45).mul(far)));
      c.assign(mix(c, select(k.equal(0), L.ink.element(2).mul(0.55), B), smoothstep(0.35, 1, abs(d).div(h)).mul(0.45))); glow.assign(0.12);
    }).Else(() => {   // these cross the road often, so they stay close in brightness
      const q = scales(vec2(d, s.mul(0.45)).mul(0.14));
      c.assign(mix(A, B, float(0.38).add(bar(q.x.mul(2.5)).mul(0.24)))); c.assign(mix(c, c.mul(0.66), smoothstep(0.92, 0.97, q.x).mul(far))); glow.assign(0.1);
    });
  }).ElseIf(style.equal(11), () => {   // brush loaded with three colours at once, pulled along the road
    const q = select(road, vec2(d.mul(1.5).add(sin(s.mul(0.035)).mul(1.1)), s.mul(0.045)), vec2(curls(p.mul(0.1)).mul(5), s.mul(0.05).add(d.mul(0.12))));
    const n = noise(q).mul(0.6).add(noise(q.mul(vec2(2.7, 1.9)).add(7)).mul(0.4)), r = ridge(n).mul(far);
    c.assign(select(k.equal(0), mix(deep.mul(0.7), mix(deep.mul(1.8), ink5(floor(noise(q.mul(0.5).add(3)).mul(4)).mul(0.2)), 0.22), n), mix(A.mul(0.8), B.mul(1.05), smoothstep(0.25, 0.75, n))));
    c.mulAssign(float(1).add(select(k.equal(0), 0.45, 0.35).mul(r))); glow.assign(0.14);
  }).ElseIf(style.equal(12), () => {   // a lit floor: lanes of long glass panels that take their time changing colour
    If(road, () => {
      const q = vec2(d.div(3.1).add(0.5), s.div(26)), n = floor(q), f = abs(fract(q).sub(0.5)), on = sin(hash(n).mul(40).add(TRIP.uTime.mul(0.55))).mul(0.5).add(0.5), l = ink5(hash(n.add(3)).add(TRIP.uTime.mul(0.01)));
      c.assign(mix(deep.mul(0.5), l.mul(0.42), float(0.18).add(on.mul(on).mul(0.55)))); c.mulAssign(float(1).sub(smoothstep(0.3, 0.5, f.x).mul(0.55)));
      c.assign(mix(c, vec3(0.01, 0.005, 0.03), step(0.47, f.x))); c.addAssign(l.mul(0.1).mul(exp(f.x.mul(f.x).mul(-8)))); glow.assign(0.62);
    }).Else(() => {
      const q = vec2(d.mul(0.8), s.mul(0.042)), n = floor(q), f = abs(fract(q).sub(0.5)), r = hash(n);
      c.assign(mix(A.mul(0.8), B, mix(0.5, sin(r.mul(30).add(TRIP.uTime.mul(0.5))).mul(0.5).add(0.5), far))); c.mulAssign(float(1).sub(step(0.45, f.x).mul(far).mul(0.45))); glow.assign(0.32);
    });
  }).ElseIf(style.equal(13), () => {   // under a moving roof of light
    const n = fbm(vec2(d.mul(0.25), s.mul(0.05))), l = caust(vec2(d.mul(0.2), s.mul(0.04)), TRIP.uTime.mul(0.55));
    c.assign(select(k.equal(0), mix(deep.mul(0.75), deep.mul(1.7), n), mix(A.mul(0.75), B.mul(0.95), float(0.5).add(mix(float(0), sin(d.mul(2.2).add(sin(s.mul(0.06)).mul(3)).add(n.mul(5))), far.mul(0.8)).mul(0.5)))));
    c.addAssign(select(k.equal(0), vec3(0.1, 0.42, 0.48), B.mul(0.6).add(vec3(0.05, 0.2, 0.2))).mul(l).mul(mix(0.16, 0.85, smoothstep(14, 60, length(vW.sub(cameraPosition)))).mul(mix(0.35, 1, far))));
    glow.assign(0.22);
  }).ElseIf(style.equal(14), () => {   // everything is a line somebody drew
    If(k.equal(0), () => {
      c.assign(mix(deep, SHEET.mul(1.3), 0.4));
      const e = h.sub(abs(d));
      c.assign(mix(c, PENCIL, float(1).sub(smoothstep(0.05, fwidth(d).mul(1.5).add(0.05), abs(e.sub(1.4)))).mul(0.75)));
      c.assign(mix(c, PENCIL, wire(d.mul(0.5), 0.022).mul(0.22).mul(far)));
      c.assign(mix(c, PENCIL, wire(s.mul(0.04), 0.004).mul(0.35).mul(far).mul(step(abs(d), h.sub(1.4)))));
      c.assign(mix(c, PENCIL, wire(d.add(s.mul(0.15)).mul(1.4), 0.1).mul(step(e, 1.4)).mul(0.6).mul(far))); glow.assign(0.32);
    }).Else(() => {
      c.assign(mix(SHEET.mul(1.2), B, select(k.equal(3), 0.35, 0.52)));
      const w = select(k.equal(2), wire(d.mul(0.9).add(sin(s.mul(0.2)).mul(0.5)), 0.1), select(k.equal(4).or(k.equal(13)), max(wire(d.add(s.mul(0.4)).mul(0.4), 0.05), wire(d.sub(s.mul(0.4)).mul(0.4), 0.05)), wire(d.add(s.mul(0.12)).mul(0.9), 0.08)));
      c.assign(mix(c, PENCIL, w.mul(0.6).mul(far))); glow.assign(0.28);
    });
  }).Else(() => {   // plain knit, with a cable of colour now and then
    const q = knit(vec2(d.mul(1.7), s.mul(0.85)));
    If(k.equal(0), () => {
      const col = mod(q.y.add(300), 7), b0 = mix(deep, deep.mul(1.5), step(3, col)).toVar();
      If(col.lessThan(1), () => { b0.assign(mix(deep, ink5(floor(q.y.div(7)).mul(0.2).add(0.1)), 0.5)); });
      c.assign(b0.mul(mix(0.95, q.x.mul(1.25), far.mul(0.6).add(0.1)))); glow.assign(0.1);
    }).Else(() => {
      const m = step(0.5, noise(q.yz.mul(vec2(0.16, 0.09))));
      c.assign(mix(A, B, float(0.32).add(m.mul(0.44))).mul(mix(0.9, q.x.mul(1.2), far.mul(0.6).add(0.05)))); glow.assign(0.1);
    });
  });
  return vec4(c, glow);
};
/** The land of styles 8, 10 to 15. In: w world xz, dist from the eye, near 1 underfoot. Returns vec4: colour xyz, glow w. */
export const skinGround = (L, w, dist, near) => {
  const style = L.style, ink5 = inkWith(L), c = vec3(0).toVar(), glow = float(0.14).toVar();
  If(style.equal(8), () => {   // sheets of card folded over each other, with flowers laid on top
    const x = curls(w.mul(0.019)).mul(2.4), f = fract(x), a = fwidth(x).mul(1.3).add(0.002), id = floor(x);
    c.assign(mix(ink5(id.mul(0.2).add(0.45)), lin(vec3(1, 0.95, 0.84)), 0.18));
    c.mulAssign(float(1).sub(smoothstep(0.22, 0, f).mul(smoothstep(0, a, f)).mul(0.42)));
    c.assign(mix(c, vec3(1, 0.98, 0.93), smoothstep(float(0.965).sub(a), 0.965, f).mul(float(1).sub(smoothstep(200, 420, dist)))));
    const q = w.mul(0.05), n = floor(q), fl = flower(q, 5, hash(n).mul(6)), on = step(0.72, hash(n.add(4))).mul(near), q2 = q.add(vec2(0.05, 0.06));
    c.mulAssign(float(1).sub(on.mul(smoothstep(0.02, -0.02, flower(q2, 5, hash(floor(q2)).mul(6)))).mul(0.35)));
    c.assign(mix(c, ink5(hash(n)), on.mul(smoothstep(0.015, -0.015, fl))));
    c.assign(mix(c, vec3(1, 0.96, 0.85), on.mul(smoothstep(0.1, 0.08, length(fract(q).sub(0.5)))))); glow.assign(0.14);
  }).ElseIf(style.equal(10), () => {   // the sea standing up, and fields drawn in waves
    const land = smoothstep(0.5, 0.51, fbm(w.mul(0.0045))), q = scales(w.mul(0.045)), far = float(1).sub(smoothstep(160, 420, dist));
    const sea = mix(L.ink.element(0).mul(0.8), mix(L.ink.element(2), WASHI, 0.28), float(0.2).add(bar(q.x.mul(2.5)).mul(0.42))).toVar();
    sea.assign(mix(sea, L.ink.element(0).mul(0.45), smoothstep(0.93, 0.98, q.x).mul(far)));
    const field = mix(L.ink.element(4), WASHI, float(0.45).add(bar(curls(w.mul(0.02)).mul(3)).mul(0.25)));
    c.assign(mix(sea, field, land));
    const e = abs(fbm(w.mul(0.0045)).sub(0.505));
    c.assign(mix(c, PRESS.mul(3), float(1).sub(smoothstep(0.002, fwidth(e).add(0.004), e)).mul(far))); glow.assign(0.1);
  }).ElseIf(style.equal(11), () => {   // thick paint, worked in every direction
    const k = curls(w.mul(0.018)).mul(4), q = vec2(k.mul(2.2), w.x.sub(w.y).mul(0.02));
    const n = noise(q).mul(0.6).add(noise(q.mul(vec2(3.1, 2.3)).add(4)).mul(0.4)), b = noise(vec2(k.mul(0.45), 3));
    c.assign(mix(mix(L.ink.element(2).mul(0.5), L.ink.element(1).mul(0.75), smoothstep(0.35, 0.65, b)), mix(L.ink.element(0).mul(0.7), L.ink.element(3).mul(0.85), smoothstep(0.45, 0.8, b)), n));
    c.mulAssign(float(1).add(ridge(n).mul(0.42).mul(float(1).sub(smoothstep(120, 320, dist))))); glow.assign(0.12);
  }).ElseIf(style.equal(12), () => {   // a floor of glass panels, each with its own light
    const q = w.div(11), n = floor(q), f = abs(fract(q).sub(0.5)), a = smoothstep(0.35, 0.8, fwidth(q.x).add(fwidth(q.y))), on = sin(hash(n).mul(50).add(TRIP.uTime.mul(0.6))).mul(0.5).add(0.5), l = ink5(hash(n.add(7)).add(TRIP.uTime.mul(0.008)));
    c.assign(mix(l.mul(float(0.05).add(on.mul(on).mul(on).mul(0.6))), ink5(0.1).mul(0.14), a));
    c.mulAssign(float(1).sub(smoothstep(0.44, 0.47, max(f.x, f.y)).mul(float(1).sub(a)).mul(0.9)));
    c.addAssign(l.mul(0.16).mul(on).mul(exp(dot(f, f).mul(-10))).mul(float(1).sub(a))); glow.assign(0.75);
  }).ElseIf(style.equal(13), () => {   // sand under water, with weed and the sun's net
    const n = fbm(w.mul(0.02)), r = sin(w.x.add(w.y.mul(0.4)).mul(0.55).add(n.mul(6)));
    c.assign(mix(lin(vec3(0.52, 0.44, 0.3)), lin(vec3(0.86, 0.76, 0.52)), float(0.5).add(r.mul(near).mul(0.4)).add(n.sub(0.5).mul(0.3))));
    const weed = smoothstep(0.56, 0.62, fbm(w.mul(0.013).add(5)));
    c.assign(mix(c, L.ink.element(2).mul(0.4).mul(float(0.6).add(noise(w.mul(vec2(0.5, 0.12))).mul(0.8))), weed.mul(0.85)));
    const q = w.mul(0.09), m = floor(q), o = length(fract(q).sub(0.5)).div(float(0.16).add(hash(m).mul(0.2)));
    c.assign(mix(c, ink5(hash(m.add(3))).mul(float(0.95).sub(o.mul(0.5))), step(0.74, hash(m)).mul(smoothstep(1, 0.94, o)).mul(near)));
    c.addAssign(vec3(0.25, 0.55, 0.5).mul(caust(w.mul(0.07), TRIP.uTime.mul(0.5))).mul(near).mul(0.55));
    c.mulAssign(vec3(0.62, 0.95, 1)); glow.assign(0.14);
  }).ElseIf(style.equal(14), () => {   // the drawing the world was built from
    c.assign(SHEET.mul(1.05).mul(float(0.92).add(noise(w.mul(0.6)).mul(0.16).mul(near))));
    c.assign(mix(c, PENCIL, max(wire(w.x.mul(0.1), 0.03), wire(w.y.mul(0.1), 0.03)).mul(0.2)));
    c.assign(mix(c, PENCIL, max(wire(w.x.mul(0.02), 0.012), wire(w.y.mul(0.02), 0.012)).mul(0.5)));
    const x = fbm(w.mul(0.006)).mul(9);
    c.assign(mix(c, PENCIL, wire(x, 0.035).mul(0.8)));
    const q = w.mul(0.012), n = floor(q), r = length(fract(q).sub(0.5)), on = step(0.62, hash(n));
    c.assign(mix(c, PENCIL, on.mul(wire(r.mul(8), 0.05)).mul(step(r, 0.42)).mul(0.6)));
    c.assign(mix(c, PENCIL, on.mul(step(r, 0.46)).mul(max(wire(q.x.add(0.5), 0.006), wire(q.y.add(0.5), 0.006))).mul(0.7))); glow.assign(0.34);
  }).Else(() => {   // a blanket with a cable pattern in it
    const a = float(1).sub(smoothstep(70, 200, dist)), q = knit(w.mul(vec2(0.62, 0.52))), n = q.yz, rows = mod(n.y, 34);
    const m = vec2(mod(n.x, 12).sub(5.5), rows.sub(17)), x = abs(m.x), y = abs(m.y);
    let mo = max(step(x.add(y), 3.6).mul(step(1.5, x.add(y))), max(step(x, 0.6).mul(step(y, 6)), step(abs(y.sub(x)), 0.6).mul(step(y, 5.6))));
    mo = max(mo, step(abs(rows.sub(float(4).add(abs(mod(n.x, 8).sub(4)).mul(0.5)))), 0.6));
    const b0 = mix(L.ink.element(2), L.ink.element(2).mul(0.62), step(0.5, fract(floor(n.y.div(34)).mul(0.5))));
    const k0 = mix(lin(vec3(0.97, 0.9, 0.78)), L.ink.element(0), step(0.5, fract(floor(n.y.div(34)).mul(0.5).add(floor(n.x.div(12)).mul(0.5)))));
    c.assign(mix(b0, k0, mo.mul(float(1).sub(smoothstep(0.35, 1.2, fwidth(w.x.mul(0.62)).add(fwidth(w.y.mul(0.52))))))));
    c.mulAssign(mix(0.8, q.x.mul(1.15), a)); glow.assign(0.1);
  });
  return vec4(c, glow);
};

/** Scenery of styles 8, 10 to 15. In: Lpos the object's own position, an the angle about its upright axis, b the bands, vid its own number,
 *  sh the shift the caller asked for, sc the scale of the pattern. Returns vec4: colour xyz, glow w. */
export const skinProp = (L, Lpos, an, b, vid, sh, sc) => {
  const style = L.style, ink5 = inkWith(L), id = floor(b), f = fract(b), c = ink5(id.mul(0.2).add(vid).add(sh)).toVar(), glow = float(0.12).toVar();
  If(style.equal(8), () => {
    c.assign(mix(c, lin(vec3(1, 0.95, 0.84)), 0.12).mul(select(Lpos.x.add(Lpos.z).greaterThan(0), 1, 0.8)));
    c.mulAssign(float(1).sub(smoothstep(0.3, 0, f).mul(0.35))); c.assign(mix(c, vec3(1, 0.98, 0.93), smoothstep(0.86, 0.9, f).mul(0.9))); glow.assign(0.12);
  }).ElseIf(style.equal(10), () => {
    const q = scales(vec2(an.mul(1.27324), Lpos.y.mul(sc).mul(1.1)));
    c.assign(mix(c, WASHI, 0.12)); c.assign(mix(c, c.mul(0.55), bar(q.x.mul(2)).mul(0.7))); c.assign(mix(c, PRESS.mul(2), smoothstep(0.92, 0.97, q.x).mul(0.8))); glow.assign(0.12);
  }).ElseIf(style.equal(11), () => {
    const n = noise(vec2(an.mul(2.5).add(Lpos.y.mul(sc).mul(2.6)), Lpos.y.mul(sc).mul(9).add(sin(an.mul(2)).mul(3)))).mul(0.65).add(noise(vec2(an.mul(7), Lpos.y.mul(sc).mul(17).add(vid.mul(9)))).mul(0.35));
    c.assign(mix(c.mul(0.55), mix(c, ink5(id.mul(0.2).add(vid).add(sh).add(0.2)), 0.5).mul(1.2), smoothstep(0.2, 0.8, n)));
    c.mulAssign(float(1).add(ridge(n).mul(0.45))); glow.assign(0.16);
  }).ElseIf(style.equal(12), () => {
    const q = vec2(an.mul(3.1831), Lpos.y.mul(sc).mul(7)), n = floor(q), g = abs(fract(q).sub(0.5)), r = hash(n.add(vid.mul(31))), t = sin(r.mul(60).add(TRIP.uTime.mul(0.8)).add(an.mul(2))).mul(0.5).add(0.5);
    const m = mix(vec3(0.16, 0.13, 0.26), mix(vec3(1), ink5(r.mul(0.4).add(vid).add(sh)), 0.72), t.mul(t)), a = smoothstep(0.3, 0.8, fwidth(q.y));
    c.assign(mix(m, c.mul(0.6), a)); c.mulAssign(float(1).sub(step(0.43, max(g.x, g.y)).mul(float(1).sub(a)).mul(0.75))); glow.assign(0.45);
  }).ElseIf(style.equal(13), () => {
    const q = vec2(an.mul(1.9099), Lpos.y.mul(sc).mul(4)).toVar(), n = floor(q).toVar();
    q.x.addAssign(mod(n.y, 2).mul(0.5)); n.assign(floor(q));
    const r = length(fract(q).sub(0.5));
    c.assign(mix(c, c.mul(0.35), smoothstep(0.18, 0.5, r))); c.assign(mix(c, mix(c, vec3(1, 0.95, 0.85), 0.7), smoothstep(0.17, 0.1, r)));
    c.mulAssign(vec3(0.8, 0.98, 1.05)); glow.assign(max(glow.mul(0.6), 0.26));
  }).ElseIf(style.equal(14), () => {
    const w = max(wire(b, 0.05), wire(an.mul(1.27324), 0.035));
    c.assign(mix(SHEET.mul(1.6).add(c.mul(0.1)), mix(PENCIL, c, 0.25), w)); glow.assign(float(0.35).add(w.mul(0.4)));
  }).Else(() => {
    const q = knit(vec2(an.mul(5.093), Lpos.y.mul(sc).mul(9))), st = mod(q.z, 10);
    c.assign(select(st.lessThan(2), lin(vec3(0.97, 0.91, 0.8)), select(st.lessThan(3), c.mul(0.6), c)));
    If(st.greaterThan(5).and(st.lessThan(8)), () => { c.assign(mix(c, lin(vec3(0.97, 0.91, 0.8)), step(mod(q.y.add(q.z), 3), 0.5))); });
    c.mulAssign(q.x.mul(1.15)); glow.assign(0.12);
  });
  return vec4(c, glow);
};

export default { knit, scales, caust, ridge, facet, khatam, washes, beast, skinRoad, skinGround, skinProp, WASHI, PENCIL, SHEET, COAL, KAOLIN, SHEETW, GILT, GROUT, LACQ };
