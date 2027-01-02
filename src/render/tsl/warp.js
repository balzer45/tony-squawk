// The tunnel between two worlds of a Grand Tour, as nodes: the wall of light, the ribbon under the feet, the end of the tunnel, and the black
// overlay that fills everything outside the hole with nothing. render/warp.js holds the same four shaders as GLSL; this is their twin, with the
// GLSL's own numbers. Phase 5 of the WebGPU migration.
// The overlay is the one place the game writes a depth of its own: everything outside the hole is put at the far distance (gl_FragDepth = 1.),
// so the next world stands behind it and the tunnel is laid over the world, not through it. A node material writes that depth through
// `setupDepth`, the one hook three itself uses for a material's depth, so the same picture is drawn on both backends.
import { Fn, If, float, int, vec2, vec3, vec4, mix, smoothstep, clamp, floor, fract, abs, max, pow, sin, cos, atan, dot, length, varying, positionLocal, positionGeometry, modelWorldMatrix, cameraPosition, Discard, select, step, depth } from 'three/tsl';
import { MeshBasicNodeMaterial, DoubleSide, BackSide, AlwaysDepth } from 'three/webgpu';

/** The GLSL's BEND: everything in the tunnel is pushed sideways the same way, more the further off it is, and around the bird it is straight. */
export const bendFn = (U) => Fn(([p0, wall]) => {
  const p = p0.toVar(), k = max(p.z, 0).div(700).toVar();
  k.assign(k.mul(k).mul(U.uWind));
  p.xy.assign(mix(p.xy, vec2(p.x.mul(1.36), p.y.sub(4).mul(1.36).add(13.5)), U.uFlare.mul(pow(clamp(float(1).sub(p.z.div(140)), 0, 1), 2)).mul(step(0.5, wall))));
  return p.add(vec3(sin(U.uNow.mul(0.9).add(k.mul(2.6))).mul(330).mul(k), cos(U.uNow.mul(0.7).add(k.mul(2.1))).mul(190).mul(k), 0));
});

/** The GLSL's LIB: the wheel of the old world's five inks and of the new one's, mixed by how far the jump has got. */
export const wheelFn = (U) => Fn(([x]) => {
  const pick = (set, q) => { const s = fract(q).mul(5).toVar(), i = s.floor().toInt().toVar(), j = select(i.equal(4), int(0), i.add(1)); return mix(set.element(i), set.element(j), smoothstep(0, 1, s.fract())); };
  return mix(pick(U.uFrom, x), pick(U.uTo, x), U.uMix);
});

// vL is always the spot in the tunnel as it was built (positionGeometry): three's positionLocal has been bent already by the time it is read.
/** The wall: slow clouds of colour and four layers of light streaming past at different speeds. At the start they are stars, then they
 *  stretch. The GLSL is warp.js's wall material. */
export function wallMaterial(U) {
  const m = new MeshBasicNodeMaterial({ side: BackSide, fog: false });
  const vL = varying(positionGeometry, 'vL'), to = wheelFn(U), hash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453))), bend = bendFn(U);
  m.positionNode = bend(positionLocal, float(U.uWall)).mul(1);
  m.colorNode = Fn(() => {
    If(vL.z.lessThan(U.uFrom_).or(vL.z.greaterThan(U.uTo_)), () => { Discard(); });
    // The pattern is read from the tunnel's own middle line, as the GLSL's `vL` was: the wall's pattern was never bent with it.
    const a = atan(vL.y.sub(4), vL.x).div(6.2832).add(0.5), z = vL.z, far = smoothstep(30, 560, z), col = vec3(0).toVar();
    const cloud = float(0.5).add(sin(float(6.2832).mul(a.mul(2).add(z.mul(0.0042)).add(U.uRun.mul(0.0011))).add(float(2).mul(sin(float(6.2832).mul(a).add(z.mul(0.006)).add(U.uNow.mul(0.5)))))).mul(0.5));
    const deep = to(a.add(z.mul(0.0009)).add(U.uNow.mul(0.03)));
    col.addAssign(deep.mul(deep).mul(float(0.03).add(cloud.mul(cloud).mul(cloud).mul(0.75))));
    // Four layers of light, each its own speed and length: the GLSL's `for(int j=0;j<4;j++)`.
    for (let j = 0; j < 4; j++) {
      const f = float(j), n = float(34).add(f.mul(27)), c = a.mul(n).add(f.mul(0.37)), id = floor(c), h = hash(vec2(id, f)), gap = float(150).add(h.mul(90)), s = fract(z.add(U.uRun.mul(h.mul(0.6).add(0.7))).div(gap).add(h.mul(7)));
      const len = mix(0.012, 0.62, U.uStretch).mul(h.mul(0.5).add(0.5)), w = mix(0.16, 0.34, far), core = smoothstep(w, 0, abs(fract(c).sub(0.5).sub(h.sub(0.5).mul(0.25))));
      const body = smoothstep(0, len.mul(0.25), s).mul(smoothstep(len, len.mul(0.35), s));
      col.addAssign(to(h.add(f.mul(0.21)).add(U.uNow.mul(0.02))).mul(0.95).add(0.22).mul(body).mul(core).mul(h.mul(0.55).add(0.45)).mul(float(1).sub(far.mul(0.85))).mul(1.25));
    }
    col.assign(mix(col, to(U.uNow.mul(0.05).add(0.1)).mul(1.15).add(0.22), pow(far, 1.6).mul(0.92)));
    return vec4(col.mul(U.uFade), 1);
  })();
  return m;
}

/** The ribbon of light under the feet, bright at the sides, fading away into the distance. The GLSL is warp.js's road material. */
export function roadMaterial(U) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  const vL = varying(positionGeometry, 'vL'), to = wheelFn(U), bend = bendFn(U);
  m.positionNode = bend(positionLocal, float(0));
  m.colorNode = Fn(() => {
    If(vL.z.lessThan(U.uFrom_).or(vL.z.greaterThan(U.uTo_)), () => { Discard(); });
    const x = abs(vL.x).div(5.5), z = vL.z, side = smoothstep(0.1, 0, abs(x.sub(0.9))), lane = smoothstep(0.035, 0, abs(x.sub(0.32))).mul(sin(z.add(U.uRun).mul(0.02)).mul(0.2).add(0.8)), c = to(z.mul(0.002).add(U.uRun.mul(0.0006)));
    return vec4(c.mul(float(0.16).add(side.mul(1.1)).add(lane.mul(0.7))).add(side.mul(0.25)).mul(U.uFade), float(0.45).add(side.mul(0.5)).add(lane.mul(0.3)).mul(smoothstep(430, 200, z)));
  })();
  return m;
}

/** The end of the tunnel: light in the colours of the next world, which clears once that world is there, and a rim that stays. The GLSL is
 *  warp.js's disc material. The disc lies at the end of the tunnel and is bent with it, so its own middle is bent and the circle is laid there. */
export function discMaterial(U) {
  const m = new MeshBasicNodeMaterial({ transparent: true, side: DoubleSide, fog: false });
  const vL = varying(positionGeometry, 'vL'), to = wheelFn(U), bend = bendFn(U);
  // The disc's own middle is bent with the tunnel and the circle is laid round it, as the GLSL's `bend(w.xyz)+position` was.
  // three still adds the disc's own place afterwards, so what is added here is only how far the bend carries its middle.
  const at = modelWorldMatrix.mul(vec4(0, 0, 0, 1)).xyz; m.positionNode = positionGeometry.add(bend(at, float(0))).sub(at);
  m.colorNode = Fn(() => {
    const r = length(vL.xy).div(17), a = atan(vL.y, vL.x).div(6.2832), rim = to(a.mul(2).add(U.uNow.mul(0.08))).mul(1.1).add(0.15), light = to(U.uNow.mul(0.05).add(0.1)).mul(1.15).add(0.22), edge = smoothstep(0.86, 0.97, r);
    return vec4(mix(light, rim, edge), max(float(1).sub(U.uOpen), edge).mul(smoothstep(1, 0.985, r)));
  })();
  return m;
}

/** Laid over the next world, everything outside the hole starts again from nothing: black, and as far away as can be. The GLSL is warp.js's
 *  blank, whose `gl_FragDepth=1.` is written through `setupDepth` here, so the world behind it is hidden outside the hole and only the hole
 *  shows the world.
 *  `uInv` is the camera's own inverse matrix; `uHole` the middle of the hole in the world; `vD` the way the screen goes. */
export function blankMaterial(U) {
  const m = new MeshBasicNodeMaterial({ depthWrite: true, depthTest: true, depthFunc: AlwaysDepth, fog: false, side: DoubleSide });
  m.vertexNode = vec4(positionGeometry.xy, 0, 1);   // over the whole screen, wherever the camera is
  // The GLSL's vD: the way the screen goes for this corner, as the camera sees it: b.xyz/b.w - a.xyz/a.w, over the two ends of the ray.
  const vD = varying(Fn(() => {
    const p = positionGeometry.xy, a = U.uInv.mul(vec4(p.x, p.y, -1, 1)).toVar(), b = U.uInv.mul(vec4(p.x, p.y, 1, 1)).toVar();
    return b.xyz.div(b.w).sub(a.xyz.div(a.w));
  })(), 'vD');
  m.colorNode = Fn(() => {
    // e = uHole - cameraPosition: the way to the hole. Nothing in front of the camera is drawn.
    const e = U.uHole.sub(cameraPosition).toVar();
    If(e.z.lessThanEqual(0), () => { Discard(); });
    If(vD.z.greaterThan(0), () => {
      const q = vD.xy.mul(e.z.div(vD.z)).sub(e.xy);
      If(length(q).lessThan(17 * 0.99), () => { Discard(); });
    });
    return vec4(0, 0, 0, 1);
  })();
  // The whole of what is left shows black at the far depth: the GLSL's `gl_FragDepth=1.`. Depth is written through the builder's own depth
  // stage, which three calls for every material that tests or writes it, so this is the same hook every material's depth goes through.
  m.setupDepth = function () { depth.assign(float(1)).toStack(); };
  m.frustumCulled = false;
  return m;
}

export default { bendFn, wheelFn, wallMaterial, roadMaterial, discMaterial, blankMaterial };
