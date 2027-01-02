// The skies of the art styles 8 to 19 as nodes: the node twin of skins.js's skinSky() and skins2.js's FRESH_SKY. Sky.js asks this for a
// direction looked in, once the style is past the core seven; the picture, the order and the numbers are the GLSL's.
import { Fn, If, float, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, pow, sin, cos, asin, atan, length, normalize, dot, select, mod, cross, exp, sqrt, sign } from 'three/tsl';
import { inkWith, hash, noise, fbm, lin, wire, bar, stars, TRIP, VELVET, PRESS, SOOT, CHALK } from './ink.js';
import { knit, scales, facet, khatam, washes, beast, caust, WASHI, PENCIL, SHEET, COAL, KAOLIN, SHEETW, GILT, GROUT, LACQ } from './skins.js';

/** One style's sky, drawn from the direction looked in and the sun's own frame. v: the direction, ang: how far from the sun, az: where around
 *  it, dir: the way along the ground, f: the two axes at the sun, e and g: right and up at the sun, fr: 1 in front of the sun, up: the height
 *  looked at, A0: the angle about the upright, el: the height, c: the colour so far. Returns the colour. */
export const skinSky = (L, style, v, ang, az, dir, f, e, g, fr, up, A0, el, c0) => {
  const ink5 = inkWith(L), c = c0.toVar(), at = TRIP.uTime;
  If(style.lessThanEqual(15).and(style.notEqual(9)), () => {   // skins.js's styles: 8, 10 to 15
    If(style.equal(8), () => {   // a paper theatre: a sun of stacked rosettes, clouds on strings, seven rows of hills
      c.assign(mix(lin(vec3(1, 0.9, 0.74)), lin(vec3(0.5, 0.8, 0.9)), smoothstep(0.05, 0.75, v.y)));
      for (let i = 0; i < 5; i++) {
        const r = float(0.56 - 0.1 * i), k = float(16 - 2 * i), R = ang.mul(float(1).add(cos(az.mul(k).add(at.mul(0.05).mul(i % 2 * 2 - 1))).mul(0.055)));
        c.mulAssign(float(1).sub(smoothstep(r.add(0.05), r, R).mul(0.3)));
        const card = i === 4 ? lin(vec3(1, 0.93, 0.62)) : mix(ink5(float(i * 0.2 + 0.2)), vec3(1), 0.08);
        c.assign(mix(c, vec3(1, 0.98, 0.93), smoothstep(r.add(0.002), r.sub(0.002), R)));
        c.assign(mix(c, card, smoothstep(r.sub(0.009), r.sub(0.013), R)));
      }
      for (let i = 0; i < 2; i++) {
        const o = float(i), q = v.xz.div(up.add(0.42).mul(float(2.1).add(o.mul(0.7)))).add(vec2(at.mul(0.012).mul(float(1).add(o)), o.mul(5))), q2 = q.add(vec2(0.05, 0.09));
        const n = noise(q).mul(0.7).add(noise(q.mul(2.3)).mul(0.3)), m = noise(q2).mul(0.7).add(noise(q2.mul(2.3)).mul(0.3)), on = smoothstep(0.16, 0.24, v.y);
        c.mulAssign(float(1).sub(smoothstep(0.6, 0.66, m).mul(on).mul(0.28)));
        c.assign(mix(c, vec3(1, 0.99, 0.95).mul(float(1).sub(o.mul(0.1))), smoothstep(0.628, 0.632, n).mul(on)));
        const s = abs(fract(A0.mul(2.5465).add(o.mul(0.4))).sub(0.5));
        c.assign(mix(c, vec3(0.55, 0.42, 0.36), smoothstep(0.006, 0.003, s).mul(step(0.62, noise(vec2(floor(A0.mul(2.5465).add(o.mul(0.4))), o)))).mul(smoothstep(0.3, 0.5, v.y)).mul(0.5)));
      }
      for (let i = 0; i < 7; i++) {
        const o = float(i);
        let h = float(0.3 - 0.043 * i).add(noise(dir.mul(float(1.7).add(o.mul(0.55))).add(o.mul(11))).sub(0.5).mul(float(0.24 - 0.018 * i)));
        if (i === 2 || i === 4) h = h.add(abs(sin(A0.mul(46))).mul(0.012));
        const s = v.y.sub(h);
        c.mulAssign(float(1).sub(smoothstep(0.028, 0, s).mul(step(0, s)).mul(0.34)));
        const card = mix(ink5(o.mul(0.2).add(0.4)), lin(vec3(1, 0.9, 0.76)), float(0.55 - 0.075 * i));
        c.assign(mix(c, vec3(1, 0.98, 0.93), smoothstep(0.0015, -0.0015, s)));
        c.assign(mix(c, card, smoothstep(-0.005, -0.008, s)));
      }
    }).ElseIf(style.equal(10), () => {   // washi paper, a red sun, the mountain, and the sea standing up
      const sky = mix(WASHI.mul(1.05), lin(vec3(0.93, 0.72, 0.55)), smoothstep(0.3, 0.02, v.y).mul(0.6));
      c.assign(mix(sky, L.ink.element(0).mul(0.75), smoothstep(0.42, 0.98, v.y))); c.mulAssign(float(0.97).add(noise(vec2(A0.mul(3), v.y.mul(160))).mul(0.06)));
      c.assign(mix(c, L.ink.element(1), smoothstep(0.232, 0.229, ang).mul(float(0.9).add(noise(f.mul(60)).mul(0.1)))));
      for (let i = 0; i < 3; i++) {   // clouds, drawn as bands rolled at their ends
        const o = float(i), y = float(0.3).add(o.mul(0.17));
        const n = noise(dir.mul(float(2.2).add(o)).add(o.mul(9)).add(at.mul(0.006))).mul(0.7).add(noise(dir.mul(float(6).add(o)).add(o.mul(4))).mul(0.3));
        const th = smoothstep(0.4, 0.72, n).mul(0.045).mul(float(1).add(o.mul(0.25))), d = abs(v.y.sub(y).sub(sin(A0.mul(3).add(o.mul(2))).mul(0.025)));
        c.assign(mix(c, WASHI.mul(1.12), smoothstep(th, th.sub(0.004), d).mul(step(0.005, th))));
        c.assign(mix(c, L.ink.element(0).mul(0.35), float(1).sub(smoothstep(0.0015, 0.004, abs(d.sub(th)))).mul(step(0.008, th))));
      }
      let mx = A0.add(0.62); mx = select(abs(mx).greaterThan(3.14159), mx.sub(sign(mx).mul(6.28318)), mx);
      const x = abs(mx), h = float(0.4).div(pow(x.mul(2.9), 1.35).add(1)).sub(0.055), s = v.y.sub(h);
      const mt = mix(L.ink.element(0).mul(0.62), mix(L.ink.element(2), WASHI, 0.3), smoothstep(0.02, 0.3, v.y)).toVar();
      const cap = v.y.sub(float(0.235).add(abs(fract(mx.mul(13)).sub(0.5)).mul(0.07)).add(sin(mx.mul(41)).mul(0.02)));
      mt.assign(mix(mt, vec3(1, 0.97, 0.9), smoothstep(-0.002, 0.002, cap)));
      c.assign(mix(c, mt, smoothstep(0.001, -0.001, s))); c.assign(mix(c, L.ink.element(0).mul(0.28), float(1).sub(smoothstep(0.0015, 0.004, abs(s))).mul(step(x, 1.6))));
      for (let i = 0; i < 4; i++) {   // the sea: each crest leans over its own front and breaks into claws
        const o = float(i), N = float(8).add(o.mul(2)), dirn = mod(o, 2).mul(2).sub(1);
        const U = A0.div(6.28318).add(0.5).mul(N).add(o.mul(0.37)).mul(dirn).add(at.mul(0.012)), lean = v.y.mul(N).mul(0.3), u = U.sub(lean);
        const id = floor(u), t = fract(u), big = float(0.55).add(hash(vec2(mod(id.mul(dirn), N), o)).mul(0.65));
        const sm = select(t.lessThan(0.7), pow(t.div(0.7), 2.4), pow(float(1).sub(t).div(0.3), 0.42));
        let H = float(0.27 - 0.058 * i).mul(big).mul(sm).add(float(0.03 - 0.007 * i));
        H = H.add(abs(sin(u.mul(31))).mul(0.01).mul(smoothstep(0.5, 0.7, t)).mul(step(t, 0.96)));
        const q = v.y.sub(H), dep = q.negate();
        let w = mix(L.ink.element(0).mul(0.8), L.ink.element(2).mul(1.05), bar(dep.mul(17).add(t.mul(2.2)).add(sin(t.mul(9)).mul(0.3))));
        w = mix(w, L.ink.element(0).mul(0.42), smoothstep(0.05, 0.2, dep));
        const foam = smoothstep(0.4, 0.85, t).mul(0.03).mul(big).add(0.004);
        w = mix(w, vec3(1, 0.97, 0.9), smoothstep(foam.add(0.002), foam.sub(0.002), dep.add(abs(sin(u.mul(39))).mul(0.01))));
        c.assign(mix(c, w, smoothstep(0.001, -0.001, q))); c.assign(mix(c, L.ink.element(0).mul(0.22), float(1).sub(smoothstep(0.001, 0.003, abs(q)))));
      }
    }).ElseIf(style.equal(11), () => {   // the night, going round and round
      const p = v.xz.div(up.add(0.46).mul(1.55)).toVar(), glowy = float(0).toVar(), gl = vec3(0).toVar();
      for (let i = 0; i < 9; i++) {
        const o = float(i), q = vec2(cos(o.mul(2.4)), sin(o.mul(2.4))).mul(float(0.35).add(o.sqrt().mul(0.32))).mul(1.25).add(vec2(0.2, 0.1));
        const d = p.sub(q), r = length(d), z = float(0.24).add(hash(vec2(o, 2)).mul(0.2));
        const tw = (i < 3 ? float(4.6) : float(2.2)).mul(exp(r.mul(r).negate().div(z.mul(z).mul(1.8)))).add(at.mul(0.05).mul(exp(r.negate().div(z)))), cs = cos(tw), sn = sin(tw);
        p.assign(q.add(vec2(cs.mul(d.x).sub(sn.mul(d.y)), sn.mul(d.x).add(cs.mul(d.y)))));
        const s = exp(r.mul(r).negate().div(z.mul(z).mul(0.3)));
        glowy.assign(max(glowy, s)); gl.addAssign(mix(L.ink.element(1), vec3(1, 0.95, 0.75), smoothstep(0.55, 0.9, s)).mul(smoothstep(0.1, 0.9, s)));
      }
      const n = noise(vec2(p.x.mul(1.1).add(p.y.mul(0.4)), p.y.mul(13))).mul(0.55).add(noise(vec2(p.x.mul(2.6), p.y.mul(29).add(5))).mul(0.45)), big = noise(p.mul(1.1).add(3));
      c.assign(mix(L.ink.element(0).mul(0.32), mix(L.ink.element(0).mul(1.1), L.ink.element(4), smoothstep(0.45, 0.85, big)), n));
      c.assign(mix(c, L.ink.element(2).mul(0.7), smoothstep(0.62, 0.9, noise(p.mul(1.7).add(9))).mul(0.6)));
      c.assign(mix(c, gl.mul(float(0.55).add(n.mul(0.75))), clamp(glowy.mul(1.15), 0, 1)));
      const ra = ang.add(noise(vec2(az.mul(3), ang.mul(30))).mul(0.02)), rn = noise(vec2(az.mul(4).add(ang.mul(12)), ang.mul(46).sub(at.mul(0.15))));
      const halo = mix(L.ink.element(1), L.ink.element(3), rn);
      c.assign(mix(c, halo.mul(float(0.55).add(rn.mul(0.6))), smoothstep(0.66, 0.18, ra).mul(0.9))); c.assign(mix(c, vec3(1, 0.9, 0.52), smoothstep(0.165, 0.15, ra)));
      c.assign(mix(c, L.ink.element(3).mul(0.95), smoothstep(0.125, 0.115, length(f.sub(vec2(0.055, 0.035)))).mul(fr)));
      for (let i = 0; i < 3; i++) {
        const o = float(i), h = float(0.15 - 0.05 * i).add(noise(dir.mul(float(2).add(o.mul(1.3))).add(o.mul(5))).sub(0.5).mul(0.15));
        const s = noise(vec2(A0.mul(9).add(v.y.mul(30)), v.y.mul(110).add(o.mul(7))));
        let hill = mix(L.ink.element(0).mul(float(0.42 - 0.1 * i)), L.ink.element(2).mul(float(0.55 - 0.12 * i)), s);
        hill = mix(hill, L.ink.element(1), step(0.965, hash(floor(vec2(A0.mul(60), v.y.mul(120))))).mul(step(1, o)).mul(0.9));
        c.assign(mix(c, hill, smoothstep(0.002, -0.002, v.y.sub(h))));
      }
      const t = abs(fract(A0.mul(1.4324).add(0.15)).sub(0.5)), id = floor(A0.mul(1.4324).add(0.15)), hh = float(0.3).add(hash(vec2(id, 4)).mul(0.34));
      const wd = float(0.085).mul(float(1).sub(v.y.div(hh))).mul(float(1).add(sin(v.y.mul(46).add(id)).mul(0.35)));
      c.assign(mix(c, mix(vec3(0.006, 0.03, 0.035), L.ink.element(2).mul(0.42), noise(vec2(t.mul(90).add(v.y.mul(16)), v.y.mul(14)))), step(v.y, hh).mul(smoothstep(wd, wd.sub(0.012), t)).mul(step(0.45, hash(vec2(id, 8))))));
    }).ElseIf(style.equal(12), () => {   // the ball
      c.assign(mix(L.ink.element(2).mul(0.1), vec3(0.01, 0.004, 0.03), smoothstep(0, 0.7, v.y)));
      const row = floor(el.mul(9)), ce = cos(row.add(0.5).div(9)), N = floor(float(44).mul(ce).add(1));
      const q = vec2(A0.div(6.28318).add(0.5).add(at.mul(0.004).mul(mod(row, 2).mul(2).sub(1))).mul(N), el.mul(9)), n = vec2(mod(floor(q.x), N), row);
      const r = length(fract(q).sub(0.5).sub(vec2(hash(n), hash(n.add(4))).sub(0.5).mul(0.3)).mul(vec2(1, 1)));
      c.addAssign(ink5(hash(n.add(2))).mul(smoothstep(0.17, 0.1, r)).mul(step(0.38, hash(n.add(8)))).mul(float(0.35).add(sin(hash(n).mul(40).add(at.mul(0.5))).mul(0.35))));
      const bc = vec3(0).toVar();
      for (let i = 0; i < 3; i++) {
        const o = float(i), b = pow(sin(az.mul(float(5).add(o.mul(2))).add(at.mul(float(0.1).add(o.mul(0.05))).mul(mod(o, 2).mul(2).sub(1))).add(o.mul(2))).mul(0.5).add(0.5), 14);
        bc.addAssign(ink5(o.mul(0.3).add(0.05).add(at.mul(0.01))).mul(b));
      }
      c.addAssign(bc.mul(exp(max(ang.sub(0.4), 0).mul(-1.25))).mul(0.75).mul(smoothstep(0.4, 0.44, ang)));
      c.assign(mix(c, vec3(0.45, 0.42, 0.55), smoothstep(0.006, 0.003, abs(f.x)).mul(step(0, f.y)).mul(fr).mul(step(0.4, ang))));
      const b = f.div(0.4), rr = length(b);
      If(rr.lessThan(1).and(fr.greaterThan(0.5)), () => {
        const z = sqrt(float(1).sub(rr.mul(rr))), la = asin(clamp(b.y, -1, 1)), lo = atan(b.x, z).add(at.mul(0.1));
        const Lr = floor(la.mul(7)), M = floor(float(44).mul(cos(Lr.add(0.5).div(7))).add(1)), t = vec2(lo.div(6.28318).mul(M), la.mul(7));
        const i0 = vec2(mod(floor(t.x), M), Lr), k = abs(fract(t).sub(0.5)), h = hash(i0), s = sin(h.mul(70).add(at.mul(0.9)).add(b.x.mul(4))).mul(0.5).add(0.5);
        let m = mix(vec3(0.07, 0.06, 0.13), mix(vec3(1), ink5(h.mul(0.6).add(0.1)), 0.5), s.mul(s).mul(float(0.35).add(z.mul(0.65))));
        m = m.add(vec3(1, 0.96, 0.9).mul(pow(s, 26)).mul(1.6)); m = m.mul(float(1).sub(step(0.43, max(k.x, k.y)).mul(0.85)));
        m = m.mul(float(0.35).add(smoothstep(-0.6, 0.8, dot(vec3(b, z), normalize(vec3(-0.4, 0.6, 0.7)))).mul(0.75)));
        c.assign(mix(c, m, smoothstep(1, 0.985, rr)));
      });
      c.addAssign(L.ink.element(0).mul(0.14).mul(smoothstep(0.75, 0.38, ang)).mul(smoothstep(0.39, 0.41, ang)));
      const bu = vec2(A0.div(6.28318).add(0.5).mul(150), v.y.mul(24)), br = length(fract(bu).sub(0.5)), rw = floor(bu.y);
      If(rw.greaterThanEqual(0).and(rw.lessThan(3)), () => { c.assign(mix(c, ink5(rw.mul(0.2).add(floor(bu.x.mul(0.0667)).mul(0.2))).mul(float(0.55).add(sin(at.mul(0.8).add(floor(bu.x).mul(0.419)).add(rw)).mul(0.5).mul(0.5)).add(0.3)), smoothstep(0.36, 0.26, br))); });
    }).ElseIf(style.equal(13), () => {   // the roof of the sea
      const p = v.xz.div(up.add(0.22).mul(2.6)), roof = caust(p.mul(0.8), at.mul(0.5)), wob = noise(p.mul(1.2).add(at.mul(0.3)));
      c.assign(mix(lin(vec3(0.02, 0.24, 0.34)), lin(vec3(0.1, 0.62, 0.72)), smoothstep(-0.05, 0.65, v.y)));
      c.assign(mix(c, lin(vec3(0.45, 0.95, 0.95)), smoothstep(0.45, 1, v.y).mul(0.55)));
      c.addAssign(vec3(0.55, 0.95, 0.9).mul(roof).mul(smoothstep(0.12, 0.7, v.y)).mul(0.55));
      const ra = ang.add(wob.sub(0.5).mul(0.05)).add(noise(vec2(az.mul(3), at.mul(0.4))).mul(0.03));
      c.assign(mix(c, vec3(1, 1, 0.9), smoothstep(0.2, 0.12, ra))); c.addAssign(vec3(0.55, 0.85, 0.65).mul(exp(max(ra.sub(0.12), 0).mul(-3.6))).mul(0.6));
      const ray = noise(vec2(az.mul(6), at.mul(0.12))).mul(0.6).add(noise(vec2(az.mul(17), float(4).sub(at.mul(0.09)))).mul(0.4));
      c.addAssign(vec3(0.35, 0.7, 0.65).mul(smoothstep(0.48, 0.85, ray)).mul(exp(ang.mul(-1.05))).mul(0.75));
      for (let i = 0; i < 3; i++) {   // a shoal of fish
        const o = float(i), sp = mod(o, 2).mul(2).sub(1), N = float(46).add(o.mul(18));
        const q = vec2(A0.div(6.28318).add(0.5).mul(N).add(at.mul(0.1).mul(sp)), el.mul(7.3).add(sin(A0.mul(3).add(o.mul(2))).mul(0.6)).mul(float(1).add(o.mul(0.4)))), n = floor(q);
        const on = step(0.6, noise(vec2(cos(A0), sin(A0)).mul(2.6).add(o.mul(7)).add(vec2(at.mul(0.02).mul(sp), el.mul(3))))).mul(step(0.35, hash(vec2(mod(n.x, N), n.y).add(o)))).mul(smoothstep(0.1, 0.18, v.y));
        const w = fract(q).sub(0.5).mul(vec2(sp, 1)).toVar(); w.y.addAssign(sin(at.mul(2).add(n.x.mul(2))).mul(0.05));
        const body = length(w.mul(vec2(1, 2.6)).sub(vec2(0.05, 0))), tail = step(w.x, -0.2).mul(step(-0.36, w.x)).mul(step(abs(w.y), w.x.negate().sub(0.18).mul(0.95)));
        const fish = max(smoothstep(0.27, 0.24, body), tail);
        c.assign(mix(c, mix(ink5(o.mul(0.3).add(0.05)), vec3(0.01, 0.12, 0.18), float(0.35).add(o.mul(0.2))), fish.mul(on).mul(0.9)));
      }
      const wa = mod(A0.add(at.mul(0.018)).add(3.14159), 6.28318).sub(3.14159), wx = wa.mul(3.2), wy = el.sub(0.6).mul(3.4);
      const r = length(vec2(wx.mul(0.62), wy.add(wx.mul(wx).mul(0.06)).mul(2.3)));
      const fl = step(abs(wy.sub(0.12).sub(abs(wx.add(1.55)).sub(0.3).mul(0.5).mul(step(0, abs(wx.add(1.55)))))), float(0.09).mul(float(1).sub(abs(wx.add(1.6)).div(0.42))));
      c.assign(mix(c, lin(vec3(0.03, 0.22, 0.34)), max(smoothstep(1, 0.96, r), fl.mul(step(abs(wx.add(1.6)), 0.42))).mul(0.8)));
      for (let i = 0; i < 2; i++) {   // weed that sways with the swell
        const o = float(i), u = A0.div(6.28318).add(0.5).mul(float(34).add(o.mul(15))), id = floor(u), h = float(0.1).add(hash(vec2(id, o.add(3))).mul(float(0.4).add(o.mul(-0.35))));
        const x = fract(u).sub(0.5).add(sin(v.y.mul(15).add(at.mul(0.6)).add(id.mul(2))).mul(0.22).mul(smoothstep(0, 0.3, v.y))), wd = float(0.13).mul(float(1).sub(v.y.div(h))).mul(float(1).add(sin(v.y.mul(70).add(id)).mul(0.5)));
        c.assign(mix(c, mix(lin(vec3(0, 0.22, 0.24)), L.ink.element(2).mul(0.35), o), step(v.y, h).mul(smoothstep(wd, wd.sub(0.03), abs(x))).mul(0.92)));
      }
    }).ElseIf(style.equal(14), () => {   // the drawing the world was built from
      c.assign(SHEET.mul(float(0.95).add(smoothstep(1.4, 0.2, ang).mul(0.35))).mul(float(0.94).add(noise(vec2(A0.mul(40), el.mul(60))).mul(0.12))));
      const q = vec2(A0.div(6.28318).add(0.5), el.div(6.28318)), mi = abs(fract(q.mul(144)).sub(0.5)), ma = abs(fract(q.mul(24)).sub(0.5));
      c.assign(mix(c, PENCIL, smoothstep(0.46, 0.49, max(mi.x, mi.y)).mul(0.16))); c.assign(mix(c, PENCIL, smoothstep(0.488, 0.496, max(ma.x, ma.y)).mul(0.38)));
      const l = float(0).toVar();
      for (let i = 0; i < 4; i++) { const r0 = float(0.14).add(i * 0.12); l.assign(max(l, float(1).sub(smoothstep(0.0016, 0.00384, abs(ang.sub(r0)))).mul(i === 2 ? step(0.4, fract(az.mul(9.549))) : float(1)))); }
      l.assign(max(l, float(1).sub(smoothstep(0.0016, 0.00384, min(abs(f.x), abs(f.y)))).mul(step(ang, 0.62)).mul(fr).mul(step(0.3, fract(ang.mul(26))))));
      l.assign(max(l, step(0.5, ang).mul(step(ang, float(0.5).add(step(0.9, fract(az.mul(1.9099).add(0.05))).mul(0.028).add(0.028)))).mul(smoothstep(0.06, 0.03, abs(fract(az.mul(11.459)).sub(0.5))))));
      c.assign(mix(c, vec3(1, 0.9, 0.62), smoothstep(0.142, 0.138, ang).mul(0.55)));
      for (let i = 0; i < 5; i++) {   // the suns of the plan, each with its own teeth
        const o = float(i), z = float(0.13).add(hash(vec2(o, 1)).mul(0.1));
        const D = normalize(vec3(cos(o.mul(1.4).add(2.2)), float(0.42).add(hash(vec2(o, 5)).mul(0.3)), sin(o.mul(1.4).add(2.2))));
        const X = normalize(cross(D, vec3(0, 1, 0))), Y = cross(X, D), u = vec2(dot(v, X), dot(v, Y)).div(z);
        const r0 = length(u), a = atan(u.y, u.x).add(at.mul(0.12).mul(mod(o, 2).mul(2).sub(1))), T = floor(float(10).add(hash(vec2(o, 3)).mul(6)));
        const tooth = float(1).add(smoothstep(-0.35, 0.35, sin(a.mul(T))).mul(0.11)), ww = float(0.012).div(z).mul(0.16), on = step(0, dot(v, D));
        l.assign(max(l, on.mul(float(1).sub(smoothstep(ww, ww.mul(2.2), abs(r0.sub(tooth)))))));
        l.assign(max(l, on.mul(float(1).sub(smoothstep(ww, ww.mul(2), abs(r0.sub(0.72)))))));
        l.assign(max(l, on.mul(float(1).sub(smoothstep(ww, ww.mul(2), abs(r0.sub(0.22)))))));
        l.assign(max(l, on.mul(float(1).sub(smoothstep(ww, ww.mul(2), abs(sin(a.mul(2.5)).mul(r0).mul(0.4))))).mul(step(0.22, r0)).mul(step(r0, 0.72))));
      }
      const N = float(52), bx = q.x.mul(N), id = floor(bx), h = float(0.05).add(hash(vec2(mod(id, N), 6)).mul(0.15)), h2 = float(0.05).add(hash(vec2(mod(id.sub(1), N), 6)).mul(0.15)), t = fract(bx);
      l.assign(max(l, float(1).sub(smoothstep(0.0016, 0.00384, abs(v.y.sub(h))))));
      l.assign(max(l, step(t, 0.035).mul(step(v.y, max(h, h2)))));
      l.assign(max(l, step(v.y, h).mul(step(0.86, abs(fract(t.mul(4)).sub(0.5)).mul(2))).mul(step(0.5, hash(vec2(id, 9)))).mul(0.55)));
      l.assign(max(l, step(v.y, h).mul(step(0.8, abs(fract(v.y.mul(40)).sub(0.5)).mul(2))).mul(step(0.35, hash(vec2(id, 2)))).mul(0.55)));
      c.assign(mix(c, PENCIL, clamp(l, 0, 1).mul(0.92)));
    }).Else(() => {   // a blanket the size of the sky
      const st = vec2(A0.div(6.28318).add(0.5).mul(216), el.mul(42)), fx = fract(st.x).sub(0.5), yy = st.y.sub(abs(fx).mul(0.95));
      const sh = float(0.42).add(pow(max(sin(fract(yy).mul(3.1416)), 0), 0.55).mul(0.58)).mul(float(0.45).add(smoothstep(0, 0.13, abs(fx)).mul(0.55))).mul(float(0.5).add(smoothstep(0.5, 0.36, abs(fx)).mul(0.5))).mul(1.28);
      const n = vec2(floor(st.x), floor(yy)), t = n.y.div(60), cream = lin(vec3(0.98, 0.92, 0.8));
      c.assign(mix(mix(L.ink.element(1), L.ink.element(0), 0.25), mix(L.ink.element(2), L.ink.element(4), smoothstep(0.45, 0.95, t)), smoothstep(0.05, 0.42, t)));
      c.assign(mix(c, c.mul(0.86), step(0.5, fract(n.y.mul(0.125)))));
      const rw = mod(n.y.sub(6), 24), m = vec2(mod(n.x, 18).sub(8.5), rw.sub(10)), x = abs(m.x), y = abs(m.y);
      const fl = max(max(step(x, 0.6).mul(step(y, 7)), step(y, 0.6).mul(step(x, 7))), max(step(abs(x.sub(y)), 0.6).mul(step(x, 5.6)), step(abs(x.add(y).sub(5)), 0.6).mul(step(1, min(x, y)))));
      c.assign(mix(c, cream, fl.mul(step(n.y, 56))));
      c.assign(mix(c, L.ink.element(0), step(abs(rw.sub(21).sub(abs(mod(n.x, 6).sub(3)).mul(0.6))), 0.6).mul(step(n.y, 56))));
      c.mulAssign(sh);
      c.mulAssign(float(1).sub(smoothstep(0.52, 0.42, ang).mul(0.35)));
      If(ang.lessThan(0.43), () => {   // the wool ball of the sun, wound with four colours
        const b = f.div(0.42), z = sqrt(max(float(0), float(1).sub(dot(b, b)))), P = vec3(b, z), w = float(0).toVar();
        let yarn = L.ink.element(1).toVar();
        for (let i = 0; i < 4; i++) {
          const o = float(i), ax = normalize(vec3(sin(o.mul(2.1)), cos(o.mul(1.7)), sin(o.mul(3.3).add(1)))), d = dot(P, ax), on = step(abs(d.sub(o.mul(0.1)).add(0.12)), float(0.4).sub(o.mul(0.05)));
          If(on.greaterThan(0.5), () => { w.assign(sin(d.mul(66).add(o)).mul(0.5).add(0.5)); yarn.assign(mix(L.ink.element(1), L.ink.element(0), o.mul(0.18))); w.mulAssign(float(0.55).add(smoothstep(float(0.4).sub(o.mul(0.05)), float(0.33).sub(o.mul(0.05)), abs(d.sub(o.mul(0.1)).add(0.12))).mul(0.45))); })
            .ElseIf(i === 0, () => { w.assign(sin(dot(P, vec3(0.6, 0.8, 0))).mul(60).mul(0.5).add(0.5)); });
        }
        const ball = yarn.mul(float(0.4).add(pow(w, 0.6).mul(0.75))).mul(float(0.55).add(z.mul(0.6)));
        c.assign(mix(c, ball, smoothstep(0.43, 0.42, ang)));
      });
      const tl = abs(f.x.sub(0.3).sub(sin(f.y.mul(13)).mul(0.07)));
      c.assign(mix(c, L.ink.element(1).mul(float(0.55).add(sin(f.y.mul(160).add(f.x.mul(90))).mul(0.5).mul(0.5)).add(0.3)), smoothstep(0.013, 0.009, tl).mul(fr).mul(step(f.y, -0.22))));
    });
  }).Else(() => {   // skins2.js's own styles: 9 and 16 to 19
    If(style.equal(9), () => {   // the wall of a cave by firelight, with everybody who ever ran here painted on it
      const p = v.xz.div(up.add(0.5).mul(1.4)), n = fbm(p.mul(1.7)), m = fbm(p.mul(4).add(n.mul(2)));
      c.assign(mix(lin(vec3(0.93, 0.66, 0.38)), lin(vec3(0.52, 0.25, 0.14)), smoothstep(0.05, 0.95, v.y))); c.mulAssign(float(0.74).add(n.mul(0.55)));
      c.assign(mix(c, c.mul(0.55), wire(n.mul(6).add(m.mul(0.3)), 0.05).mul(0.55))); c.mulAssign(float(0.9).add(sin(at.mul(0.7).add(n.mul(6))).mul(0.1)));
      c.addAssign(L.ink.element(1).mul(0.55).mul(exp(ang.mul(-1.7))));
      c.assign(mix(c, L.ink.element(0).mul(0.95), step(ang, 0.27).mul(smoothstep(0.3, 0.24, abs(fract(ang.mul(13).add(az.mul(0.15915))).sub(0.5))))));
      c.assign(mix(c, L.ink.element(0).mul(0.9), step(0.31, ang).mul(step(ang, float(0.31).add(step(0.45, fract(az.mul(2.8648))).mul(0.1)))).mul(smoothstep(0.2, 0.12, abs(fract(az.mul(2.8648).add(0.27)).sub(0.5))))));
      for (let i = 0; i < 3; i++) {   // the beasts, in a row along the wall
        const o = float(i), N = float(11).add(o.mul(3)), dr = mod(o, 2).mul(2).sub(1), u = A0.div(6.28318).add(0.5).mul(N).add(dr.mul(at).mul(float(0.03).add(o.mul(0.008)))), id = mod(floor(u), N), hh = float(0.115).add(o.mul(0.035));
        const q = vec2(fract(u).sub(0.5).mul(2.3).mul(dr).mul(-1), el.sub(float(0.3).add(o.mul(0.235))).sub(sin(id.mul(4).add(at.mul(0.8))).mul(0.018)).div(hh).mul(0.62));
        const on = step(0.22, hash(vec2(id, o.add(2)))), k = floor(hash(vec2(id, o.add(6))).mul(3)), s = beast(q, k, at.mul(1.1).add(id.mul(3)));
        c.assign(mix(c, select(k.lessThan(0.5), L.ink.element(0).mul(0.62), select(k.lessThan(1.5), COAL.mul(4), KAOLIN.mul(0.95))).mul(float(0.8).add(m.mul(0.4))), s.mul(on).mul(smoothstep(0.28, 0.36, ang)).mul(0.88)));
      }
      for (let i = 0; i < 4; i++) {
        const o = float(i), h = float(0.17 - 0.045 * i).add(smoothstep(0.46, 0.52, noise(dir.mul(float(2.4).add(o.mul(0.8))).add(o.mul(7)))).mul(float(1).sub(o.mul(0.18))).mul(0.1)).add(noise(dir.mul(float(20).add(o.mul(9)))).mul(0.012));
        const s = v.y.sub(h), r0 = mix(lin(vec3(0.86, 0.52, 0.3)), lin(vec3(0.4, 0.17, 0.1)), o.mul(0.26)).mul(float(0.86).add(bar(v.y.mul(float(34).add(o.mul(6))).add(noise(dir.mul(5)))).mul(0.22)));
        c.assign(mix(c, r0, smoothstep(0.0015, -0.0015, s)));
      }
    }).ElseIf(style.equal(16), () => {   // paper, water and not much paint
      const n = fbm(dir.mul(2.2).add(up.mul(2)).add(at.mul(0.006))), m = fbm(v.xz.div(up.add(0.4).mul(1.3)).add(vec2(at.mul(0.008), 0))), w = washes(m, 6);
      c.assign(mix(SHEETW.mul(1.06), mix(L.ink.element(3), vec3(0.75, 0.88, 1), 0.35), smoothstep(0.1, 0.95, v.y.add(n.sub(0.5).mul(0.35))).mul(0.85)));
      c.assign(mix(c, SHEETW.mul(1.08), smoothstep(0.5, 0.66, w.x).mul(0.8))); c.mulAssign(float(1).sub(w.y.mul(0.09)));
      const ra = ang.add(noise(vec2(az.mul(2), 3)).sub(0.5).mul(0.035)).add(noise(vec2(az.mul(9), 1)).mul(0.012));
      c.assign(mix(c, mix(L.ink.element(1), vec3(1, 0.95, 0.75), 0.25).mul(1.1), smoothstep(0.232, 0.225, ra).mul(float(0.72).add(smoothstep(0, 0.21, ra).mul(0.28)))));
      c.assign(mix(c, L.ink.element(1), smoothstep(0.62, 0.23, ra).mul(0.22))); c.assign(mix(c, L.ink.element(0), smoothstep(0.95, 0.35, ang).mul(0.12)));
      for (let i = 0; i < 4; i++) {
        const o = float(i), h = float(0.245 - 0.058 * i).add(noise(dir.mul(float(2).add(o.mul(0.9))).add(o.mul(5))).sub(0.5).mul(0.17)), s = v.y.sub(h);
        let hill = mix(mix(L.ink.element(2), L.ink.element(3), float(0.75 - 0.25 * i)), SHEETW, float(0.62 - 0.14 * i));
        hill = mix(hill, hill.mul(0.78), smoothstep(-0.018, -0.002, s));
        c.assign(mix(c, hill, smoothstep(0.002, -0.003, s).mul(0.9)));
      }
      for (let i = 0; i < 2; i++) {   // little trees on the far bank
        const o = float(i), N = float(13).add(o.mul(6)), u = A0.div(6.28318).add(0.5).mul(N).add(o.mul(0.4)), id = mod(floor(u), N);
        const top = float(0.26).add(hash(vec2(id, o.add(3))).mul(0.3)), r0 = float(0.075).add(hash(vec2(id, o.add(8))).mul(0.055)), sw = sin(at.mul(0.5).add(id.mul(2))).mul(0.02);
        const q = vec2(fract(u).sub(0.5).mul(6.28318).div(N).mul(cos(el)).sub(sw.mul(v.y)), v.y.sub(top));
        const on = step(0.38, hash(vec2(id, o.add(11)))).mul(smoothstep(0.45, 0.6, ang));
        c.assign(mix(c, mix(L.ink.element(2), SHEETW, float(0.25).sub(o.mul(0.2))), step(abs(q.x.add(sin(v.y.mul(12).add(id)).mul(0.02))), float(0.0055).add(o.mul(0.003))).mul(step(v.y, top)).mul(on).mul(0.9)));
        const a = atan(q.y, q.x), r = length(q.mul(vec2(1, 1.25))), pe = r0.mul(float(0.62).add(abs(cos(a.mul(select(id.greaterThan(6), 3, 2.5)).add(id))).mul(0.38)));
        const col = mix(ink5(hash(vec2(id, o.add(5)))), SHEETW, float(0.18).add(smoothstep(0, pe, r).mul(0.45)));
        c.assign(mix(c, col.mul(float(1).sub(smoothstep(pe.mul(0.86), pe.mul(0.98), r).mul(0.25))), smoothstep(pe, pe.sub(0.004), r).mul(on).mul(0.92)));
        c.assign(mix(c, L.ink.element(1).mul(0.95), smoothstep(r0.mul(0.25), r0.mul(0.21), r).mul(on)));
      }
    }).ElseIf(style.equal(17), () => {   // the inside of the stone
      const p = v.xz.div(up.add(0.4).mul(1.6)), t = facet(p.mul(1.7).add(2)), t2 = facet(p.mul(4.1));
      c.assign(mix(vec3(0.045, 0.022, 0.13), vec3(0.012, 0.008, 0.045), up).mul(float(0.6).add(t.y.mul(0.9))));
      c.addAssign(ink5(t.y.mul(0.4).add(0.1).add(at.mul(0.004))).mul(t2.y).mul(0.1));
      c.addAssign(vec3(0.7, 0.95, 1).mul(starsOf(p.mul(9), 0.16)).mul(float(0.5).add(sin(at.mul(0.4).add(t2.y.mul(30))).mul(0.4))));
      const ra = ang.add(sin(az.mul(5).add(1)).mul(0.018)).add(sin(az.mul(11)).mul(0.012));
      If(ra.lessThan(0.62), () => {
        const x = ra.mul(17), id = floor(x);
        let band = mix(ink5(id.mul(0.2).add(0.05)), vec3(1, 0.96, 0.95), float(0.25).add(hash(vec2(id, 4)).mul(0.35))).mul(float(0.6).add(fract(x).mul(0.35)));
        band = mix(band, vec3(1, 0.93, 0.86).mul(1.25), smoothstep(0.17, 0.11, ra));
        const cut = facet(f.mul(16)); band = mix(band, band.mul(float(0.65).add(cut.y.mul(0.8))), smoothstep(0.22, 0.12, ra).mul(0.6));
        c.assign(mix(c, band.mul(mix(1, 0.55, smoothstep(0.2, 0.6, ra))), smoothstep(0.505, 0.5, ra)));
        c.assign(mix(c, vec3(0.02, 0.01, 0.05), smoothstep(0.5, 0.505, ra).mul(smoothstep(0.56, 0.53, ra))));
      });
      c.addAssign(mix(L.ink.element(1), L.ink.element(0), 0.5).mul(exp(ang.mul(-2.1))).mul(0.35));
      for (let i = 0; i < 4; i++) {   // stalagmites under the stone
        const o = float(i), N = float(17).add(o.mul(7)), u = A0.div(6.28318).add(0.5).mul(N).add(o.mul(0.37)), id = mod(floor(u), N);
        const hh = float(0.24).add(hash(vec2(id, o.add(1))).mul(0.44)).mul(float(1).sub(o.mul(0.19))), ln = hash(vec2(id, o.add(4))).sub(0.5).mul(0.7);
        const x = fract(u).sub(0.5).sub(ln.mul(v.y)), wd = float(0.3).mul(float(1).sub(o.mul(0.1))), tip = min(1, hh.sub(v.y).div(float(0.1).add(hh.mul(0.05))));
        const in1 = step(abs(x), wd.mul(tip)).mul(step(v.y, hh)), side = step(x, wd.mul(float(0.25).sub(hash(vec2(id, o.add(7))).mul(0.5))).mul(tip));
        let k = ink5(hash(vec2(id, o.add(9))).mul(0.55).add(o.mul(0.02))).mul(select(side.greaterThan(0.5), 0.72, 0.3)).mul(float(0.35).add(v.y.div(hh).mul(0.9))).mul(float(0.55).add(o.mul(0.18)));
        k = k.add(vec3(0.7, 0.85, 1).mul(float(1).sub(smoothstep(0, 0.02, abs(x.sub(wd.mul(float(0.25).sub(hash(vec2(id, o.add(7))).mul(0.5))).mul(tip)))))).mul(0.2));
        c.assign(mix(c, k, in1));
      }
      const N = float(26), u = A0.div(6.28318).add(0.5).mul(N), id = floor(u), hh = float(0.18).add(hash(vec2(id, 33)).mul(0.34));
      const x = fract(u).sub(0.5), tp = clamp(v.y.sub(float(1).sub(hh)).div(0.28), 0, 1);
      c.assign(mix(c, ink5(hash(vec2(id, 34)).mul(0.5).add(0.4)).mul(select(x.greaterThan(0.05), 0.1, 0.24)), step(abs(x), tp.mul(0.45)).mul(step(0.45, ang))));
    }).ElseIf(style.equal(18), () => {   // evening over the domes, laid in glazed tile
      c.assign(mix(lin(vec3(1, 0.74, 0.42)), L.ink.element(0).mul(0.42), smoothstep(0.02, 0.72, v.y)));
      const p = v.xz.div(up.add(0.4).mul(3)), r = khatam(p), r2 = khatam(p.add(0.5)), on = smoothstep(0.16, 0.42, v.y);
      c.assign(mix(c, mix(c, L.ink.element(2), 0.45), step(r, 0.28).mul(on).mul(0.8)));
      c.assign(mix(c, GILT.mul(0.8), smoothstep(0.275, 0.285, r).mul(float(1).sub(smoothstep(0.305, 0.315, r))).mul(on).mul(0.85)));
      c.assign(mix(c, L.ink.element(4).mul(0.9), step(r2, 0.085).mul(on).mul(0.65)));
      const a8 = mod(az.add(0.3927), 0.7854).sub(0.3927);
      for (let i = 0; i < 5; i++) {   // a sun of five rings, laid in tile
        const o = float(4 - i), R = float(0.15).add(o.mul(0.085));
        const t = select(o.lessThan(0.5), vec3(1, 0.9, 0.58).mul(1.15), select(o.lessThan(1.5), L.ink.element(3), select(o.lessThan(2.5), L.ink.element(4), select(o.lessThan(3.5), L.ink.element(2), L.ink.element(0)))));
        const q = ang.mul(float(1).add(cos(az.mul(8)).mul(select(mod(o, 2).lessThan(0.5), 0.13, 0)).add(select(mod(o, 2).lessThan(0.5), 0, cos(az.mul(8).add(3.1416)).mul(0.1)))));
        c.assign(mix(c, GILT.mul(1.1), smoothstep(R.add(0.01), R.add(0.006), q))); c.assign(mix(c, t.mul(float(0.92).add(cos(az.mul(16)).mul(0.12))), smoothstep(R, R.sub(0.004), q)));
      }
      for (let i = 0; i < 3; i++) {   // the city, in tile
        const o = float(i), N = float(15).add(o.mul(5)), u = A0.div(6.28318).add(0.5).mul(N).add(o.mul(0.33)), id = mod(floor(u), N), x = fract(u).sub(0.5);
        const h1 = float(0.055).add(hash(vec2(id, o.add(1))).mul(float(1).sub(o.mul(0.2))).mul(0.1)), wd = float(0.2).add(hash(vec2(id, o.add(2))).mul(0.14)), kind = hash(vec2(id, o.add(3)));
        const y = v.y.sub(h1), k = float(6.28318).div(N), d = float(-1).toVar();
        If(kind.lessThan(0.55), () => {
          const R = wd.mul(k), t = y.div(R), prof = select(t.lessThan(0), float(1), select(t.lessThan(1.45), sqrt(max(float(1).sub(pow(max(t.sub(0.35), 0).div(1.1), 1.7)), 0)).mul(float(1).add(sin(clamp(t, 0, 1).mul(3.1416)).mul(0.16))), float(0)));
          d.assign(step(abs(x).div(wd), prof)); d.assign(max(d, step(abs(x).div(wd), 0.05).mul(step(t, 1.95))));
        }).Else(() => { d.assign(step(abs(x).div(wd), 0.26).mul(step(y, 0.17)).add(step(abs(x).div(wd), 0.36).mul(step(abs(y.sub(0.13)), 0.008))).add(step(abs(x).div(wd), max(float(0), float(0.3).sub(y.sub(0.17).mul(8)))).mul(step(0.17, y)))); });
        d.assign(max(d, step(y, 0)));
        let w = mix(lin(vec3(0.98, 0.8, 0.56)), lin(vec3(0.42, 0.24, 0.34)), o.mul(0.42).add(0.06));
        If(kind.lessThan(0.55).and(y.greaterThan(0)), () => { w.assign(mix(select(mod(id, 2).lessThan(0.5), L.ink.element(2), L.ink.element(0)).mul(0.85), w, float(0.3).add(o.mul(0.18))).mul(float(0.82).add(bar(x.div(wd).mul(3.5)).mul(0.25)))); });
        w = mix(w, vec3(1, 0.8, 0.4).mul(1.05), step(0.66, hash(floor(vec2(u.mul(14), v.y.mul(85))))).mul(step(y, -0.012)).mul(step(abs(fract(u.mul(14)).sub(0.5)), 0.22)).mul(step(abs(fract(v.y.mul(85)).sub(0.5)), 0.3)).mul(float(0.35).add(o.mul(0.3))));
        c.assign(mix(c, w, clamp(d, 0, 1)));
      }
    }).Else(() => {   // a gold sunrise behind a city that dressed for the evening
      c.assign(mix(L.ink.element(1).mul(0.3), LACQ, smoothstep(0.02, 0.85, v.y)));
      const ray = bar(az.mul(5.7296).mul(0.5)), lon = smoothstep(1.9, 0.3, ang);
      c.assign(mix(c, mix(L.ink.element(1).mul(0.62), GILT.mul(0.7), smoothstep(1.1, 0.2, ang)), ray.mul(lon).mul(0.75)));
      c.assign(mix(c, GILT, float(1).sub(smoothstep(0.02, 0.05, abs(fract(az.mul(5.7296).mul(0.5)).sub(0.25)))).mul(lon).mul(0.6)));
      c.addAssign(vec3(1, 0.93, 0.75).mul(starsOf(v.xz.div(up.add(0.4)).mul(11), 0.1).mul(0.7).mul(smoothstep(0.9, 1.4, ang))));
      for (let i = 0; i < 4; i++) {
        const R = float(0.44).sub(i * 0.085), t = i === 3 ? vec3(1, 0.9, 0.62).mul(1.2) : i === 1 ? GILT : i === 0 ? LACQ.mul(2) : L.ink.element(2).mul(0.9);
        c.assign(mix(c, GILT.mul(1.2), smoothstep(R.add(0.006), R.add(0.003), ang))); c.assign(mix(c, t, smoothstep(R.sub(0.004), R.sub(0.007), ang)));
      }
      for (let i = 0; i < 3; i++) {   // searchlights sweeping the sky
        const o = float(i);
        let a = A0.sub(o.mul(2.1).add(0.6).add(sin(at.mul(0.1).add(o.mul(2))).mul(0.35))); a = mod(a.add(3.14159), 6.28318).sub(3.14159);
        const x = abs(a.sub(v.y.mul(0.55).mul(sin(at.mul(0.13).add(o.mul(1.7))))));
        c.addAssign(vec3(1, 0.9, 0.66).mul(0.16).mul(smoothstep(float(0.03).add(v.y.mul(0.05)), 0, x)).mul(smoothstep(0.95, 0.1, v.y)).mul(smoothstep(0.5, 0.8, ang)));
      }
      for (let i = 0; i < 4; i++) {   // the towers, with their windows lit
        const o = float(i), N = float(20).add(o.mul(6)), u = A0.div(6.28318).add(0.5).mul(N).add(o.mul(0.41)), id = mod(floor(u), N), x = abs(fract(u).sub(0.5));
        const h = float(0.1).add(pow(hash(vec2(id, o.add(1))), 1.6).mul(0.36)).mul(float(1).sub(o.mul(0.17))).add(0.02);
        const st = select(x.lessThan(0.06), float(1.12), select(x.lessThan(0.16), float(1), select(x.lessThan(0.27), float(0.84), select(x.lessThan(0.4), float(0.62), float(0.4)))));
        const top = h.mul(st).add(select(x.lessThan(0.012), h.mul(0.22), float(0))), s = v.y.sub(top);
        let b = mix(L.ink.element(1).mul(0.24), LACQ.mul(1.5), o.mul(0.33));
        const wi = vec2(fract(u).sub(0.5).mul(26), v.y.mul(float(95).sub(o.mul(9)))), wf = abs(fract(wi).sub(0.5)), lit = step(0.5, hash(floor(wi).add(id.mul(7)).add(o.mul(3))));
        b = mix(b, vec3(1, 0.74, 0.34).mul(0.85), lit.mul(step(wf.x, 0.24)).mul(step(wf.y, 0.3)).mul(step(s, -0.012)).mul(float(0.35).add(o.mul(0.2))));
        b = mix(b, GILT.mul(float(0.55).add(o.mul(0.15))), smoothstep(0.0045, 0.002, abs(s.add(0.003))));
        b = mix(b, GILT.mul(0.5), float(1).sub(smoothstep(0, 0.012, abs(x.sub(0.16)))).mul(step(v.y, h.mul(0.98))).mul(0.6));
        c.assign(mix(c, b, smoothstep(0.001, -0.001, s)));
      }
    });
  });
  return c;
};
/** `stars()` in ink.js, named here so the sky reads as the GLSL does; the shape is the same pin-sharp star on a flat chart. */
const starsOf = (p, dens) => stars(p, dens);

export default { skinSky };
