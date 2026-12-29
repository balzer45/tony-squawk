// Lit flamingo feathers as TSL nodes: the twin of plumage() and DECALS in psychedelia.js.
// Supports all 53 decals, shot silk (finish 1), sequins (finish 2), warm rim glow, and style ink swirl.
import * as THREE from 'three';
import {
  Fn, float, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, pow, sin, cos, atan, length, dot, sqrt, log,
  select, uniform, varying, positionGeometry, normalView, materialColor, normalize,
} from 'three/tsl';
import { MeshStandardNodeMaterial } from 'three/webgpu';
import { TRIP, lookIn, inkWith, lin, flower, fbm, noise, pane, hash, stars } from './ink.js';
import { shineNode } from './lit.js';

const star5 = (p) => {
  const a = atan(p.x, p.y), r = length(p);
  return r.mul(float(1).add(abs(fract(a.mul(0.795775).add(0.5)).sub(0.5)).mul(0.84)));
};
const heartD = (p) => {
  const px = abs(p.x), py = p.y.sub(0.08);
  return length(vec2(px, py).sub(vec2(0, sqrt(px.add(0.001)).mul(0.3025))));
};

/** Evaluates one of the 53 procedural body decals. Dispatched in JS so each material compiles only its active decal. */
function applyDecal(m, L, base, acc, ink5) {
  const q = vec2(L.z.mul(1.4), L.y), dk = base.mul(0.22), t = TRIP.uTime;
  switch (m) {
    case 1: {
      const fl = L.z.mul(0.9).add(sin(L.y.mul(9).add(t.mul(3))).mul(0.25)).add(sin(L.y.mul(21)).mul(0.12));
      return mix(mix(lin(vec3(1, 0.75, 0.05)), lin(vec3(1, 0.15, 0.02)), smoothstep(0, 0.55, fl.negate().add(0.6))), base, smoothstep(0.28, 0.2, fl));
    }
    case 2: {
      const b = fract(L.y.mul(2.2).add(L.z.mul(0.6)));
      return select(b.lessThan(0.62), ink5(floor(b.mul(8)).mul(0.2)), base);
    }
    case 3: {
      const p = vec2(L.z, L.y).mul(2.3), f = flower(p, float(6), float(0));
      const c = mix(base, vec3(1), smoothstep(0.02, -0.02, f));
      return mix(c, lin(vec3(1, 0.75, 0.05)), smoothstep(0.13, 0.1, length(fract(p).sub(0.5))));
    }
    case 4: {
      const p = floor(vec2(L.z, L.y).mul(5));
      return select(p.x.add(p.y).mod(2).lessThan(0.5), base, mix(vec3(0.02), vec3(1), step(0.5, fract(p.x.mul(0.5)))));
    }
    case 5: {
      const p0 = q.mul(3), p = vec2(p0.x.add(floor(p0.y.mod(2)).mul(0.5)), p0.y);
      return mix(acc, base, smoothstep(0.27, 0.30, length(fract(p).sub(0.5))));
    }
    case 6:
      return mix(acc, base, smoothstep(0.09, 0.13, abs(fract(q.y.mul(6)).sub(0.5))));
    case 7: {
      const n = fract(q.y.mul(4).add(sin(q.x.mul(6).add(t.mul(0.8))).mul(0.35)));
      return select(n.lessThan(0.33), acc, select(n.lessThan(0.66), lin(vec3(0.05, 0.45, 0.9)), base));
    }
    case 8: {
      const p0 = q.mul(2.6), p = vec2(p0.x.add(floor(p0.y.mod(2)).mul(0.5)), p0.y);
      return mix(lin(vec3(1, 0.10, 0.22)), base, smoothstep(0.27, 0.30, heartD(fract(p).sub(0.5).mul(vec2(-1, 1)))));
    }
    case 9: {
      const p0 = q.mul(2.6), p = vec2(p0.x.add(floor(p0.y.mod(2)).mul(0.5)), p0.y);
      return mix(lin(vec3(1, 0.82, 0.12)), base, smoothstep(0.34, 0.37, star5(fract(p).sub(0.5))));
    }
    case 10: {
      const a = step(0.5, fract(q.x.mul(2.2))), b = step(0.5, fract(q.y.mul(2.2)));
      const c = mix(base, lin(vec3(0.75, 0.06, 0.06)), a.mul(0.5).add(b.mul(0.5)));
      return mix(c, acc, max(step(0.94, fract(q.x.mul(2.2).add(0.25))), step(0.94, fract(q.y.mul(2.2).add(0.25)))).mul(0.7));
    }
    case 11: {
      const p = q.mul(1.7), d = abs(fract(p.x).sub(0.5)).add(abs(fract(p.y).sub(0.5)));
      const c = select(d.lessThan(0.42), select(floor(p.x).add(floor(p.y)).mod(2).lessThan(0.5), acc, dk), base);
      const l = min(abs(fract(p.x.add(p.y)).sub(0.5)), abs(fract(p.x.sub(p.y)).sub(0.5)));
      return mix(vec3(1), c, smoothstep(0.02, 0.04, l));
    }
    case 12: {
      const n = fbm(q.mul(2.6).add(4));
      return select(n.lessThan(0.42), base, select(n.lessThan(0.52), acc, select(n.lessThan(0.62), dk, mix(base, ink5(float(0.3)), 0.6))));
    }
    case 13: {
      const n = fract(q.y.mul(3.5).add(abs(fract(q.x.mul(2)).sub(0.5))));
      return select(n.lessThan(0.3), acc, select(n.lessThan(0.6), dk, base));
    }
    case 14: {
      const w = q.x.mul(5).add(sin(q.y.mul(3.5)).mul(1.1)).add(noise(q.mul(5)).mul(0.8));
      return mix(vec3(0.02, 0.01, 0.01), base, smoothstep(0.16, 0.22, abs(fract(w).sub(0.5)).mul(abs(q.y).mul(0.8).add(0.6))));
    }
    case 15: {
      const g = pane(q.mul(4.5)), r = g.z.add(noise(q.mul(14)).mul(0.12));
      return select(r.lessThan(0.17), mix(base, lin(vec3(0.55, 0.22, 0.05)), 0.7), select(r.lessThan(0.34), vec3(0.025, 0.012, 0.01), base));
    }
    case 16: {
      const p0 = q.mul(vec2(4, 5)), p = vec2(p0.x.add(floor(p0.y).mod(2).mul(0.5)), p0.y);
      const r = length(vec2(fract(p.x).sub(0.5), fract(p.y).mul(0.8)));
      return mix(mix(base, acc, fract(p.y).mul(0.55)), dk, smoothstep(0.46, 0.52, r));
    }
    case 17: {
      const p = q.mul(3.4), r = vec2(1, 1.732), rh = r.mul(0.5);
      const a = p.mod(r).sub(rh), b = p.sub(rh).mod(r).sub(rh);
      const h = abs(select(dot(a, a).lessThan(dot(b, b)), a, b));
      const d = max(dot(h, vec2(0.5, 0.866)), h.x);
      return mix(mix(base, lin(vec3(1, 0.72, 0.05)), 0.65), dk, smoothstep(0.40, 0.44, d));
    }
    case 18: {
      const k = floor(length(q.sub(vec2(-0.1, 0.35))).mul(4.2)).mod(3);
      return select(k.lessThan(0.5), lin(vec3(0.9, 0.05, 0.1)), select(k.lessThan(1.5), vec3(1), lin(vec3(0.05, 0.15, 0.7))));
    }
    case 19: {
      const p = q.mul(2.4), f = fract(p), a = f.x.lessThan(0.5), b = f.y.lessThan(0.5), d = fract(p.x.add(p.y).mul(4));
      return select(a.and(b).or(a.notEqual(b).and(d.lessThan(0.5))), dk, mix(base, vec3(1), 0.6));
    }
    case 20: {
      const col = floor(q.x.mul(7)), len = hash(vec2(col, 3)).mul(0.75).add(0.1);
      const fx = abs(fract(q.x.mul(7)).sub(0.5)), edge = float(0.45).sub(len).add(fx.mul(fx).mul(1.4));
      return select(q.y.greaterThan(edge), ink5(col.mul(0.37)), base);
    }
    case 21: {
      const p = q.mul(7), g = floor(p), f = abs(fract(p).sub(0.5));
      return select(max(f.x, f.y).greaterThan(0.43), vec3(0.85), mix(ink5(hash(g)), base, step(0.55, hash(g.add(9)))));
    }
    case 22: {
      const p = q.sub(vec2(-0.1, 0.3)), a = atan(p.y, p.x).mul(0.31831);
      const n = fract(log(length(p).add(0.02)).mul(1.1).add(a).sub(t.mul(0.05)));
      return select(n.lessThan(0.5), acc, dk);
    }
    case 23: {
      const p = q.mul(4.5), g = floor(p), f = fract(p).sub(0.5), h = hash(g);
      const l = select(h.lessThan(0.35), abs(f.y), select(h.lessThan(0.7), abs(f.x), min(abs(f.x), abs(f.y))));
      const c = mix(dk, lin(vec3(0.2, 1, 0.5)), smoothstep(0.09, 0.05, l));
      return mix(c, lin(vec3(1, 0.8, 0.2)), smoothstep(0.17, 0.13, length(f)).mul(step(0.6, h)));
    }
    case 24: {
      const n = fbm(q.mul(2.2).add(t.mul(0.02)));
      const c = mix(vec3(0.01, 0.005, 0.05), ink5(n.mul(1.4).add(t.mul(0.01))), smoothstep(0.35, 0.75, n).mul(0.8));
      return c.add(vec3(1, 0.95, 0.8).mul(stars(q.mul(9), float(0.35))).mul(1.2));
    }
    case 25: {
      const a = step(0.5, fract(q.x.mul(3))), b = step(0.5, fract(q.y.mul(3)));
      const pick = select(acc.g.greaterThan(0.9).and(acc.r.greaterThan(0.9)), base, acc);
      return mix(vec3(0.95), pick, a.mul(0.5).add(b.mul(0.5)));
    }
    case 26: {
      const p = q.mul(6), g = floor(p), a = hash(g).mul(6.28), c0 = cos(a), s0 = sin(a), fp = fract(p).sub(0.5);
      const f = vec2(c0.mul(fp.x).add(s0.mul(fp.y)), s0.negate().mul(fp.x).add(c0.mul(fp.y)));
      return select(max(abs(f.x).mul(1.1), abs(f.y).mul(2.6)).lessThan(0.33).and(hash(g.add(3)).greaterThan(0.3)), ink5(hash(g.add(7))), base);
    }
    case 27: {
      const n = fbm(q.mul(2.1).add(vec2(t.mul(0.03), 2)));
      return mix(base, mix(vec3(0.82, 0.88, 1), vec3(1), smoothstep(0.55, 0.68, n)), smoothstep(0.48, 0.53, n));
    }
    case 28: {
      const p0 = q.mul(2.2), p = vec2(p0.x.add(floor(p0.y.mod(2)).mul(0.5)), p0.y), f = fract(p).sub(0.5);
      const r = length(f), a = abs(fract(atan(f.y, f.x).mul(1.2732)).sub(0.5));
      const o = select(hash(floor(p)).lessThan(0.5), lin(vec3(1, 0.55, 0.05)), lin(vec3(0.75, 0.95, 0.15)));
      const inner = select(r.greaterThan(0.35), o, select(r.greaterThan(0.31).or(a.greaterThan(0.42)), vec3(1, 0.97, 0.85), mix(o, vec3(1), 0.25)));
      return select(r.lessThan(0.40), inner, base);
    }
    case 29: {
      const n = fract(q.y.mul(2.6).add(abs(fract(q.x.mul(1.6)).sub(0.5)).mul(1.7)));
      return select(n.lessThan(0.25), acc, select(n.lessThan(0.5), dk, base));
    }
    case 30: {
      const w = q.x.mul(4.6).add(noise(q.mul(2.4)).mul(0.9)).add(sin(q.y.mul(4)).mul(0.5));
      return mix(vec3(0.03), vec3(0.96), smoothstep(0.20, 0.26, abs(fract(w).sub(0.5))));
    }
    case 31: {
      const n = noise(q.mul(2.5).add(3)).mul(0.8).add(noise(q.mul(6)).mul(0.2));
      return mix(vec3(0.97), mix(vec3(0.04), base, 0.25), smoothstep(0.55, 0.58, n));
    }
    case 32: {
      const g = pane(q.mul(2.7));
      return mix(vec3(1, 0.93, 0.75), mix(lin(vec3(0.66, 0.35, 0.12)), base, 0.35), smoothstep(0.05, 0.10, g.x));
    }
    case 33: {
      const p0 = q.mul(vec2(3.2, 6.4)), p = vec2(p0.x.add(floor(p0.y).mod(2).mul(0.5)), p0.y), f = abs(fract(p).sub(0.5));
      return select(f.x.greaterThan(0.46).or(f.y.greaterThan(0.42)), vec3(0.86, 0.80, 0.72), mix(lin(vec3(0.72, 0.24, 0.13)), base, hash(floor(p)).mul(0.4).add(0.25)));
    }
    case 34: {
      const p = q.mul(2.4), g = floor(p), f = fract(p).sub(0.5), k = hash(g), d = abs(f.x).add(abs(f.y));
      const c = select(k.lessThan(0.34), select(f.x.mul(f.y).greaterThan(0), acc, base), select(k.lessThan(0.67), select(d.lessThan(0.5), ink5(hash(g.add(2))), base), select(max(abs(f.x), abs(f.y)).lessThan(0.25), dk, ink5(hash(g.add(5))))));
      return select(max(abs(f.x), abs(f.y)).greaterThan(0.465), vec3(0.95), c);
    }
    case 35: {
      const p = q.sub(vec2(-0.1, -0.35)), a = atan(p.y, p.x);
      return select(length(p).lessThan(0.24), lin(vec3(0.95, 0.10, 0.12)), select(fract(a.mul(2.5465)).lessThan(0.5), lin(vec3(1, 0.78, 0.15)), mix(base, vec3(1), 0.15)));
    }
    case 36: {
      const n = noise(q.mul(1.3).add(9)).mul(0.75).add(noise(q.mul(2.6)).mul(0.25)).mul(7);
      return mix(acc, mix(base.mul(0.6), base.mul(1.15), fract(floor(n).mul(0.27))), smoothstep(0.06, 0.12, abs(fract(n).sub(0.5))));
    }
    case 37: {
      const p0 = q.mul(1.9), p = vec2(p0.x.add(floor(p0.y.mod(2)).mul(0.5)), p0.y), f = fract(p).sub(0.5);
      const w = abs(f.x.sub(select(f.y.greaterThan(0), float(0.16), float(-0.16))).add(f.y.mul(0.55)));
      return mix(lin(vec3(1, 0.90, 0.15)), base, max(smoothstep(0.10, 0.13, w), step(0.44, abs(f.y))));
    }
    case 38: {
      const p0 = q.mul(2.1), p = vec2(p0.x.add(floor(p0.y.mod(2)).mul(0.5)), p0.y), fp = fract(p).sub(0.5);
      const fx0 = fp.x.mul(0.8).add(fp.y.mul(0.6)), fy = fp.x.mul(-0.6).add(fp.y.mul(0.8));
      const fx = fx0.add(fy.mul(abs(fy)).mul(0.55));
      const r = length(vec2(fx.mul(float(1.7).sub(fy.mul(0.9))), fy));
      return select(r.lessThan(0.11), dk, select(r.lessThan(0.19), acc, select(r.lessThan(0.27), ink5(hash(floor(p))), select(r.lessThan(0.33), vec3(1), base))));
    }
    case 39: {
      const p0 = q.mul(1.7), p = vec2(p0.x.add(floor(p0.y.mod(2)).mul(0.5)), p0.y);
      return select(abs(L.x).lessThan(0.05).and(L.y.greaterThan(0)), vec3(0.02), select(length(fract(p).sub(0.5)).lessThan(0.24), vec3(0.02), lin(vec3(0.92, 0.08, 0.08))));
    }
    case 40: {
      const p = vec2(q.x.add(q.y).mul(0.707), q.y.sub(q.x).mul(0.707)).mul(6.5);
      const k = smoothstep(-0.8, 0.8, q.y).mul(0.34).add(0.14);
      return mix(acc, base, smoothstep(k.sub(0.03), k.add(0.03), length(fract(p).sub(0.5))));
    }
    case 41: {
      const c0 = lin(vec3(0.05, 0.16, 0.45)), sea = mix(lin(vec3(0.08, 0.30, 0.70)), base, 0.3);
      const wave = (off, prev) => {
        const p = q.mul(vec2(2.4, 4)).add(off), r = length(vec2(fract(p.x).sub(0.5), fract(p.y).mul(0.55)));
        return select(r.lessThan(0.5), select(fract(r.mul(6).add(0.1)).lessThan(0.5), vec3(0.95), sea), prev);
      };
      return wave(0.5, wave(0, c0));
    }
    case 42: {
      const g = pane(q.mul(3.1));
      return mix(vec3(0.01), ink5(g.y.mul(1.7)).mul(1.25), smoothstep(0.04, 0.08, g.x));
    }
    case 43: {
      const g = pane(q.mul(2.6).add(noise(q.mul(8)).mul(0.12)));
      const lava = lin(mix(vec3(1, 0.28, 0.02), vec3(1, 0.85, 0.25), sin(t.mul(0.9).add(g.y.mul(6))).mul(0.5).add(0.5)));
      return mix(lava, mix(vec3(0.035, 0.02, 0.02), base, 0.12), smoothstep(0.03, 0.14, g.x));
    }
    case 44: {
      const p = q.mul(1.8), f = fract(p).sub(0.5), a = atan(f.y, f.x), r = length(f);
      const arm = abs(fract(a.mul(0.95493).add(0.5)).sub(0.5)).mul(r).mul(2.1);
      const k = min(arm, abs(fract(r.mul(7)).sub(0.5)).mul(0.16).add(arm.mul(0.45)));
      return mix(vec3(0.93, 0.98, 1), mix(base, lin(vec3(0.35, 0.65, 1)), 0.45), smoothstep(0.02, 0.055, k.add(step(0.46, r))));
    }
    case 45: {
      let c = mix(vec3(0.01, 0.015, 0.07), base.mul(0.25), 0.4);
      const p = q.mul(2.6), g = floor(p), f = fract(p);
      const A = vec2(hash(g), hash(g.add(4))).mul(0.6).add(0.2);
      for (const [ox, oy] of [[1, 0], [0, 1]]) {
        const o = vec2(ox, oy), B = o.add(vec2(hash(g.add(o)), hash(g.add(o).add(4))).mul(0.6).add(0.2)), e = B.sub(A);
        const u = clamp(dot(f.sub(A), e).div(dot(e, e)), 0, 1);
        c = mix(c, acc.mul(0.8), smoothstep(0.03, 0.012, length(f.sub(A).sub(e.mul(u)))).mul(step(0.35, hash(g.add(o.mul(7))))));
      }
      return mix(c, vec3(1, 0.95, 0.75), smoothstep(0.10, 0.05, length(f.sub(A))));
    }
    case 46: {
      const w = vec2(fbm(q.mul(1.6)), fbm(q.mul(1.6).add(5))), n = fbm(q.mul(1.5).add(w.mul(1.8)));
      return mix(mix(base, vec3(1), 0.35), ink5(n.mul(1.6).add(0.1)), smoothstep(0.25, 0.7, w.x.add(0.12)).mul(0.8)).mul(smoothstep(0.45, 0.5, n).mul(0.3).add(0.85));
    }
    case 47: {
      const n = noise(q.mul(2.3).add(7)), k = noise(q.mul(3).add(20));
      const sc = step(0.40, length(fract(q.mul(6).add(vec2(floor(q.y.mul(6)).mod(2).mul(0.5), 0))).sub(vec2(0.5, 0.1))));
      return select(n.greaterThan(0.60), lin(vec3(0.95, 0.22, 0.05)), select(k.greaterThan(0.68), vec3(0.04), mix(vec3(0.97), vec3(0.86, 0.88, 0.92), sc)));
    }
    case 48: {
      const w = q.y.mul(2).add(fbm(vec2(q.x.mul(2.2).add(t.mul(0.06)), 1)).mul(0.6));
      const r = pow(sin(w.mul(5)).mul(0.5).add(0.5), 3);
      return mix(vec3(0.01, 0.02, 0.08), mix(lin(vec3(0.1, 1, 0.5)), lin(vec3(0.65, 0.2, 1)), smoothstep(-0.6, 0.8, q.y)), r.mul(0.95)).add(vec3(0.9).mul(stars(q.mul(10), float(0.2))).mul(float(1).sub(r)));
    }
    case 49: {
      const p = q.sub(vec2(-0.1, 0.1)), a = abs(fract(atan(p.y, p.x).mul(0.95493).add(t.mul(0.01))).sub(0.5)), r = length(p);
      const k = vec2(a.mul(r).mul(2.2), r.mul(1.7));
      return ink5(floor(k.x.mul(3).add(sin(k.y.mul(4)).mul(1.2))).mul(0.23).add(floor(k.y.mul(2)).mul(0.31))).mul(1.1);
    }
    case 50: {
      const s = fract(q.x.add(q.y).mul(2.1));
      const w = smoothstep(0, 0.03, s).mul(smoothstep(0.52, 0.49, s)), tn = smoothstep(0.72, 0.74, s).mul(smoothstep(0.80, 0.78, s));
      return mix(vec3(0.97), lin(vec3(0.88, 0.06, 0.14)), max(w, tn));
    }
    case 51: {
      const p0 = q.mul(1.7), p = vec2(p0.x.add(floor(p0.y.mod(2)).mul(0.5)), p0.y), f = fract(p).sub(0.5);
      const a = atan(f.y, f.x), r = length(f), s = abs(fract(a.mul(0.95493).add(0.5)).sub(0.5)).mul(1.0472);
      const y = r.mul(sin(s)), x = r.mul(cos(s));
      const b1 = abs(y.sub(x.sub(0.16).mul(0.9))).mul(0.75).add(step(x, 0.16)).add(step(0.27, x));
      const b2 = abs(y.sub(x.sub(0.25).mul(0.9))).mul(0.75).add(step(x, 0.25)).add(step(0.34, x));
      const k = min(y, min(b1, b2));
      return mix(base.mul(0.8), vec3(0.97), smoothstep(0.024, 0.012, k).mul(step(r, 0.38)));
    }
    case 52: {
      const r = q.y.mul(5), k = floor(r).mod(4), f = fract(r), x = q.x.mul(5);
      const red = lin(vec3(0.82, 0.09, 0.14)), gr = lin(vec3(0.10, 0.45, 0.24)), cr = vec3(0.93, 0.90, 0.82);
      const v0 = mix(red, cr, step(abs(f.sub(0.5).sub(abs(fract(x).sub(0.5)).mul(4).sub(1).mul(0.28))), 0.13));
      const v1 = mix(gr, cr, step(length(vec2(fract(x).sub(0.5), f.sub(0.5))), 0.2));
      const v2 = mix(red, lin(vec3(1, 0.75, 0.2)), step(abs(fract(x).sub(0.5)).add(abs(f.sub(0.5))), 0.28));
      const v3 = mix(cr, gr, step(abs(fract(x.mul(0.5)).sub(0.5)).mul(1.6), float(1).sub(f).mul(0.62)).mul(step(0.1, f)));
      const v = select(k.lessThan(0.5), v0, select(k.lessThan(1.5), v1, select(k.lessThan(2.5), v2, v3)));
      return v.mul(sin(q.y.mul(110).add(abs(sin(q.x.mul(55))).mul(3))).mul(0.18).add(0.82));
    }
    case 53: {
      const p0 = q.mul(3.2), p = vec2(p0.x.add(floor(p0.y.mod(2)).mul(0.5)), p0.y);
      const v = mix(lin(vec3(0.10, 0.42, 0.26)), vec3(0.95), step(length(fract(p).sub(0.5)), 0.13));
      const w = min(abs(L.x).mul(1.25), abs(L.z.add(0.05)));
      return select(w.lessThan(0.055), vec3(0.02), select(w.lessThan(0.115), lin(vec3(1, 0.72, 0.16)).mul(step(0.03, abs(w.sub(0.085))).mul(0.3).add(0.8)), v));
    }
    default:
      return base;
  }
}

/** Lit flamingo feathers: soft paisley drift, warm rim, decal (0..53), finish (1 shot silk, 2 sequins). */
export function plumageNode(color, decal = 0, { accent = '#ffffff', finish = 0, tip = null } = {}) {
  const m = new MeshStandardNodeMaterial({ color, roughness: 0.6 });
  m.envMapIntensity = 0.45;
  const uAccent = uniform(new THREE.Color(accent), 'color');
  const uSheen = uniform(new THREE.Color(tip ?? accent), 'color');
  const decalId = Math.round(decal);

  const evalFeathers = (builder) => {
    const L = lookIn(builder), ink5 = inkWith(L);
    const vL = varying(positionGeometry, 'vL');
    const a = atan(vL.y, vL.z), r = length(vL.yz);
    const sw = sin(a.mul(3).add(r.mul(9)).sub(TRIP.uTime.mul(1.2))).mul(0.5).add(0.5);
    const face = abs(normalize(normalView).z), rim = pow(float(1).sub(face), 2.5);
    let c = vec3(materialColor), glow = float(0.2).add(rim.mul(0.7));

    if (finish === 1) {
      const k = face.mul(2.2).add(a.mul(0.16)).add(TRIP.uTime.mul(0.03));
      c = mix(c, cos(vec3(k, k.add(0.33), k.add(0.67)).mul(6.28318)).mul(0.5).add(0.5), 0.42);
      c = mix(c, uSheen, smoothstep(0.75, 0.25, face).mul(0.5));
    } else if (finish === 2) {
      const q0 = vec2(atan(vL.x, vL.z).mul(5), vL.y.mul(9));
      const q = vec2(q0.x.add(floor(q0.y).mod(2).mul(0.5)), q0.y);
      const h = hash(floor(q)), d = length(fract(q).sub(0.5));
      c = mix(c.mul(0.45), mix(c.mul(1.25), uSheen, step(0.72, h)), smoothstep(0.5, 0.42, d));
      glow = glow.add(smoothstep(0.5, 0.3, d).mul(h.mul(0.65).add(0.35)).mul(0.55));
    }

    const base = c;
    c = mix(base, ink5(sw.mul(0.4).add(TRIP.uTime.mul(0.05))), sw.mul(select(L.style.equal(0), float(0.3), float(0.12))).mul(TRIP.uTrip));
    glow = glow.add(select(L.style.equal(1), float(0.1), select(L.style.equal(5).or(L.style.equal(6)), rim.mul(0.1).add(0.1), float(0))));
    c = select(L.style.equal(2), mix(c, base.mul(0.55), step(0.62, sw).mul(0.6)), c);

    if (decalId >= 1 && decalId <= 53) c = applyDecal(decalId, vL, c, uAccent, ink5);
    c = mix(c, vec3(1, 0.95, 0.8), rim.mul(0.5));
    return vec4(c, glow);
  };

  const out = Fn((builder) => evalFeathers(builder))();
  m.colorNode = out.xyz;
  m.emissiveNode = out.xyz.mul(out.w);
  return shineNode(m);
}

export default { plumageNode };
