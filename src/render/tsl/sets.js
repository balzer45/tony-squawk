// The small things of a race, as nodes: the photographic sky of a photograph (motor/photo.js), the tyre smoke, the rubber left on the road,
// the rain and the shadow under a car (motor/motorSet.js, photo.js), the venue ground from a car (motor/land.js), and the bouncing crowd of
// the arena (party/arenaSet.js). Phase 3 of the WebGPU migration.
// Every number is the GLSL's. Anything that can come between the camera and the path thins out, as the GLSL's hashed pixels do.
import { Fn, If, float, int, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, sin, cos, atan, length, select, attribute, varying, positionWorld, positionView, positionLocal, cameraPosition, cameraProjectionMatrix, modelViewMatrix, referenceAttribute, uniform, uv, texture, Discard, normalize, dot, pow, fwidth, screenCoordinate, screenSize, exp, cross, positionGeometry } from 'three/tsl';
import { MeshStandardNodeMaterial, MeshBasicNodeMaterial, PointsNodeMaterial, LineBasicNodeMaterial, SpriteNodeMaterial, BackSide } from 'three/webgpu';
import * as THREE from 'three';
import { dither, cut, noise, lin, lookIn, TRIP } from './ink.js';
import { placedFn, pointAt, spot, pixels } from './bits.js';

/** Point sizes are in screen pixels, so they shrink with the pane being drawn: the GLSL is psychedelia.js's PANE. */
export const PANE = uniform(1, 'float');

/** The venue ground from a car: soft patches far off, blades or stones close by, nothing that shimmers in the distance. The GLSL is
 *  ground() in motor/land.js. white: snow lying in patches at Christmas; how: 'grass' or 'road'. */
export function groundMaterial(how = 'grass', white = false) {
  const m = new MeshStandardNodeMaterial({ roughness: 0.92, side: 2 }), P = varying(positionWorld, 'vW').xz;
  const gh = Fn(([p]) => { const q = fract(p.mul(vec2(0.1031, 0.103))); q.addAssign(dot(q, q.yx.add(33.33))); return fract(q.x.add(q.y).mul(q.x).mul(7)); });
  const gn = Fn(([p]) => { const i = floor(p), f = fract(p), s = f.mul(f).mul(float(3).sub(f.mul(2))); return mix(mix(gh(i), gh(i.add(vec2(1, 0))), s.x), mix(gh(i.add(vec2(0, 1))), gh(i.add(vec2(1, 1))), s.x), s.y); });
  // A layer of soft patches that fades before its own pattern can shimmer.
  const lay = Fn(([p, k, w]) => gn(p.mul(k)).sub(0.5).mul(float(1).sub(smoothstep(0.25, 0.7, w.mul(k)))));
  m.colorNode = Fn(() => {
    const w = max(length(fwidth(P.x)), length(fwidth(P.y))), c = vec3(0.5).toVar();
    if (how === 'grass') {
      const a = lay(P, 0.021, w).mul(0.5).add(lay(P, 0.09, w).mul(0.34)).add(lay(P.add(3), 0.6, w).mul(0.26)).add(lay(P, 3.7, w).mul(0.34)).add(lay(P.yx, 14, w).mul(0.42));
      c.mulAssign(a.add(1));
      c.assign(mix(c, c.mul(vec3(1.22, 1.06, 0.62)), clamp(lay(P.add(9), 0.035, w).mul(1.6).add(0.35), 0, 0.75).mul(step(c.r, c.g))));
      if (white) { const q = gn(P.mul(0.022)).mul(0.6).add(gn(P.mul(0.07).add(4)).mul(0.3)).add(gn(P.mul(0.21)).mul(0.1)); c.assign(mix(c, vec3(0.80, 0.86, 0.94).mul(a.mul(0.25).add(1)), smoothstep(0.50, 0.56, q).mul(0.9))); }
    } else {
      const a = lay(P, 0.05, w).mul(0.16).add(lay(P, 0.7, w).mul(0.1)).add(lay(P, 9, w).mul(0.22)).add(lay(P, 34, w).mul(0.4));
      c.mulAssign(a.add(1));
    }
    return c;
  })();
  return m;
}

/** The tyre smoke: a soft round puff, brightest in the middle, thinned before it reaches the camera. tone: colour and strength, size: how
 *  big. The GLSL is Smoke's material in motorSet.js. */
export function smokeMaterial() {
  const m = new PointsNodeMaterial({ transparent: true, depthWrite: false });
  const vT = varying(attribute('tone', 'vec4'), 'vT');
  // A puff right in front of the camera is thinned out first, as the GLSL's vT.a *= smoothstep(.6,3.,-m.z) does, so smoke never blinds.
  const alpha = vT.a.mul(smoothstep(0.6, 3, positionView.z.negate())).mul(float(1).sub(length(pointAt().sub(0.5)).mul(2)).max(0).pow(1.4));
  m.positionNode = spot; m.sizeNode = pixels(min(attribute('size', 'float').mul(screenSize.y).div(max(positionView.z.negate(), 0.1)).mul(cameraProjectionMatrix.element(1).element(1)).mul(0.5), 360));   // the GLSL's gl_PointSize
  m.colorNode = vec4(vT.rgb, alpha);
  return m;
}

/** The rubber left on the road: a flat dark mark, its own strength per quad. The GLSL is Rubber's material in motorSet.js. */
export function rubberMaterial() {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.colorNode = vec4(0.012, 0.012, 0.014, varying(attribute('dark', 'float'), 'vDark'));
  return m;
}

/** The shadow under a car: a soft dark quad that follows the body. size and strength are the caller's. The GLSL is photo.js's soft() and
 *  motorSet's blob. */
export function shadowMaterial({ core = 0.58, halo = 0.42, k = 1 } = {}) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }), u = uv();
  m.colorNode = vec4(0, 0, 0, Fn(() => { const q = u.sub(0.5).mul(2); return clamp(smoothstep(0.64, 0.12, length(q.mul(vec2(1.06, 0.94)))).mul(core).add(smoothstep(1, 0.14, abs(q.x)).mul(smoothstep(1, 0.12, abs(q.y))).mul(halo)), 0, 1).mul(k); })());
  return m;
}

/** A world's weather: round flecks of snow, embers, petals or spray, in the colours each point carries, and rounded rather than square.
 *  The GLSL is roundPoints() in World.js, which draws a square and throws away what is outside a circle. The size shrinks with the pane. */
export function weather() {
  const m = new PointsNodeMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false });
  // 0.34 m wide as three's own PointsMaterial reckons it (half the picture's height a metre away), and never wider than 26 pixels.
  m.positionNode = spot; m.sizeNode = pixels(min(screenSize.y.mul(0.17).div(max(positionView.z.negate(), 0.01)), 26).mul(PANE));
  m.colorNode = vec4(varying(attribute('color', 'vec3'), 'vC'), 1);
  m.opacityNode = smoothstep(0.5, 0.46, length(pointAt().sub(0.5)));
  return m;
}

/** The painted sky over a car, in any weather: deep blue overhead, pale at the horizon, clouds that drift, and stars and a moon at night.
 *  The GLSL is skyMesh() in motor/photo.js; P is its [top, low, how much cloud, how much sun, how lit the cloud is], sun where it stands,
 *  dice the small picture the clouds are read from. */
export function photoSky(kind, P, sun, diceTex) {
  const m = new MeshBasicNodeMaterial({ side: BackSide, depthWrite: false, fog: false }), top = uniform(new THREE.Color(P[0]), 'color'), low = uniform(new THREE.Color(P[1]), 'color');
  const much = uniform(P[2], 'float'), sunK = uniform(P[3], 'float'), litK = uniform(P[4], 'float'), night = uniform(kind === 'night' ? 1 : 0, 'float'), at = uniform(0, 'float');
  const vD = varying(positionLocal, 'vD'), q = varying(positionLocal, 'vD2');
  const ph = Fn(([p]) => { const q = fract(p.mul(vec2(0.1031, 0.103))); q.addAssign(dot(q, q.yx.add(33.33))); return fract(q.x.add(q.y).mul(q.x).mul(7)); });
  const pn = Fn(([p]) => { const i = floor(p), f = fract(p), s = f.mul(f).mul(float(3).sub(f.mul(2))), u = i.add(f).add(0.5).div(256); return texture(diceTex, u, 0).r; });
  const fbm = (p, n) => { const v = p.toVar(), s = float(0).toVar(), a = float(0.5).toVar(); for (let i = 0; i < n; i++) { s.addAssign(a.mul(pn(v))); v.assign(vec2(v.x.mul(1.62).add(v.y.mul(1.18)).add(17), v.y.mul(1.62).sub(v.x.mul(1.18)).add(17))); a.mulAssign(0.5); } return s; };
  m.vertexNode = Fn(() => { const p = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(positionLocal, 1))); return vec4(p.x, p.y, p.w, p.w); })();   // at the far plane, as the GLSL's gl_Position.z = gl_Position.w
  m.colorNode = Fn(() => {
    const v = normalize(vD), up = max(v.y, 0), s = max(dot(v, sun), 0), c = mix(low, top, exp(up.mul(-3.4)).oneMinus()).toVar();
    c.assign(mix(c, vec3(1, 0.93, 0.82).mul(dot(low, vec3(0.33)).mul(1.5)), exp(up.mul(-13)).mul(pow(s, 4).mul(0.55).add(0.25)).mul(float(1).sub(night))));
    c.addAssign(vec3(1, 0.82, 0.58).mul(pow(s, 7).mul(0.13).add(pow(s, 90).mul(0.5)).mul(sunK)));
    const p = v.xz.div(up.add(0.16)).mul(0.85).add(at.mul(0.0035)), k = fbm(p.mul(1.25), 6), lo = float(1).sub(much.mul(0.66)), d = smoothstep(lo, lo.add(0.22), k).mul(smoothstep(0.015, 0.2, up)), th = fbm(p.mul(1.25).add(vec2(sun.x, sun.z).mul(0.16)), 3).add(0.055);
    const lit = clamp(k.sub(th).mul(2.6).add(float(1).sub(d).mul(0.2)).add(0.62), 0.25, 1.25), cl = mix(low.mul(0.62), vec3(1, 0.98, 0.95).mul(1.22).mul(litK), lit).mul(float(1).sub(night.mul(0.93)));
    c.assign(mix(c, cl, d.mul(0.9)));
    c.addAssign(vec3(1, 0.9, 0.74).mul(pow(s, 5200).mul(42).mul(sunK).mul(float(1).sub(d.mul(0.92)))));
    If(night.greaterThan(0.5), () => { const qq = floor(v.xz.div(abs(v.y).add(0.3)).mul(230)); c.addAssign(step(0.9968, ph(qq)).mul(float(1).sub(d)).mul(vec3(0.7, 0.78, 1)).mul(0.8).mul(smoothstep(0.06, 0.3, up))); c.addAssign(vec3(0.12, 0.10, 0.12).mul(exp(up.mul(-8)))); });
    return c;
  })();
  m.userData.tick = (seconds) => { at.value = seconds; };
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 32), m); dome.frustumCulled = false; dome.renderOrder = 9;
  dome.userData.sky = true; dome.userData.fog = P[1]; return dome;
}

/** The Christmas snowfall: a box of flakes that goes along with whichever camera draws, falling and drifting as the GLSL does, and a flake
 *  never fills the eyes. The GLSL is flurry.js's layer(); near: the close box, whose flakes fade out sooner. */
export function snowfall(at, { box = 60, big = [130, 110], near = true } = {}) {
  const m = new PointsNodeMaterial({ transparent: true, depthWrite: false }), h = fract(spot.x.mul(7.13).add(spot.z.mul(3.7)));
  const H = box / 2, q = Fn(() => {
    const p = spot.add(vec3(0.8, -2.6, 0.4).mul(at).mul(h.mul(0.6).add(0.7)).mul(near ? 1 : 1.7)).toVar();
    p.x.addAssign(sin(at.mul(h.mul(0.6).add(0.5)).add(h.mul(40))).mul(1.1)); p.z.addAssign(cos(at.mul(h.mul(0.6).add(0.4)).add(h.mul(31))).mul(1.1));
    return p.sub(cameraPosition).add(H).mod(box).sub(H).add(cameraPosition);   // wrapped into its box about the camera
  })();
  m.positionNode = q;
  m.sizeNode = clamp(PANE.mul(float(big[0]).add(float(big[1]).mul(h))).div(max(positionView.z.negate(), 1)), near ? 2 : 3, near ? 13 : 9); m.sizeNode = pixels(m.sizeNode); m.sizeAttenuation = false;
  const d = varying(length(positionWorld.sub(cameraPosition)), 'vFar');
  m.colorNode = vec4(vec3(1.05, 1.08, 1.15), smoothstep(H, box * 0.3, d).mul(smoothstep(near ? 2.5 : 14, near ? 7 : 26, d)).mul(0.92));
  m.opacityNode = smoothstep(0.5, 0.25, length(pointAt().sub(0.5)));
  m.frustumCulled = false; m.renderOrder = 900;
  return m;
}

/** The bend of a car, as a node: the GLSL is carModel.js's SHAPE string. `kind` is 'grand' or 'stock'; mark, dent and mods are the numbers
 *  each car carries (which piece a vertex is, how the metal is knocked in, and how far its wings are folded). A bent car's shadow is the
 *  shape the bent car really has, which is what this is for: it is drawn for the shadow pass. */
export function carBend(kind) {
  return Fn(() => {
    const mark = attribute('mark', 'vec2'), dent = attribute('dent', 'vec4'), mods = attribute('mods', 'vec2'), p = positionGeometry.toVar();
    const knock = (q) => sin(q.x.mul(9.1).add(q.z.mul(5.3))).mul(sin(q.y.mul(11.7).add(q.z.mul(7.9)))).mul(0.6).add(sin(q.x.mul(19).add(q.y.mul(23)).add(q.z.mul(17))).mul(0.4));
    /** Tip a spot about a hinge in its own yz: the GLSL's tip() on the spot alone (its normal is not needed for a shadow). */
    const tip = (a, hy, hz, ang) => { const c = cos(ang), s = sin(ang), y = a.y.sub(hy).mul(c).sub(a.z.sub(hz).mul(s)).add(hy), z = a.y.sub(hy).mul(s).add(a.z.sub(hz).mul(c)).add(hz); a.y.assign(y); a.z.assign(z); };
    if (kind === 'grand') {
      If(mark.y.greaterThan(1.5).and(mark.y.lessThan(2.5)), () => { tip(p, 0.15, 2.36, mods.x.mul(0.36).sub(0.42)); });
      If(mark.y.greaterThan(2.5), () => { tip(p, 0.86, -2.36, float(1).sub(mods.x).mul(0.62).sub(0.05)); });
      If(mark.y.greaterThan(0.5).and(mark.y.lessThan(2.5)), () => {
        If(dent.x.greaterThan(0.5), () => { p.assign(vec3(0, 0.3, 1)); }).Else(() => { const a = dent.x.mul(0.12); p.assign(vec3(p.x.mul(cos(a)).sub(p.y.mul(sin(a))), p.x.mul(sin(a)).add(p.y.mul(cos(a))), p.z)); });
      });
    }
    If(dent.x.add(dent.y).add(dent.z).add(dent.w).greaterThan(0), () => {
      const L = float(kind === 'grand' ? 2.7 : 2.45), q = knock(p), f = max(0, p.z.sub(0.9).div(L.sub(0.9))), b = max(0, p.z.negate().sub(1).div(L.sub(1))), l = max(0, p.x), r = max(0, p.x.negate()), y = p.y;
      p.z.subAssign(dent.x.mul(f).mul(f).mul(q.mul(0.3).add(0.62)));
      p.y.addAssign(dent.x.mul(f).mul(q.mul(0.12).add(select(y.greaterThan(0.5), sin(f.mul(3.1416)).mul(0.1), float(0)))));
      p.z.addAssign(dent.y.mul(b).mul(b).mul(q.mul(0.28).add(0.5))); p.y.addAssign(dent.y.mul(b).mul(0.1).mul(q));
      const e = float(1).sub(abs(p.z).mul(0.35).div(L)); p.x.addAssign(dent.w.mul(r).mul(r).sub(dent.z.mul(l).mul(l)).mul(q.mul(0.2).add(0.24)).mul(e));
      p.y.assign(max(0.05, p.y));
    });
    return p;
  });
}

// ---------- the war, and the resort's shows
/** The war's smoke: it draws back from any camera that comes near, so running through a blast never blinds a player. The GLSL is smoke()
 *  in war.js. Drawn many times over, so the copy's own scale and place are read from its matrix. */
export function warSmoke() {
  const m = new MeshStandardNodeMaterial({ roughness: 1, emissive: 0xffffff, emissiveIntensity: 0.04 });
  m.positionNode = placedFn(() => {
    const p = positionLocal.toVar(), M = instancedMatrix();
    if (M) { const r = length(vec3(M.element(0).x, M.element(0).y, M.element(0).z)), at = M.element(3).xyz; p.mulAssign(smoothstep(r.add(2), r.add(14), length(at.sub(cameraPosition)))); }
    return p;
  });
  return m;
}
const instancedMatrix = () => { try { return referenceAttribute('instanceMatrix', 'mat4'); } catch { return null; } };

/** A star never covers more of the view than it does from 36 m away, and is gone by the time a camera reaches it. The GLSL is
 *  starMaterial() in war.js: the sprite is shrunk in the view, which a node sprite does with its scale. */
export function star(map) {
  const m = new SpriteNodeMaterial({ map, transparent: true, depthWrite: false });
  m.scaleNode = Fn(() => { const d = positionView.z.negate(); return float(1).mul(min(1, d.div(36))).mul(smoothstep(5, 13, d)); })();
  return m;
}

/** Where a bomb will land, and the hole it made: a disc that lies on the road wherever it is put. The GLSL is war.js's Mark; uU is how
 *  long until it lands (negative: it has landed, and the hole fades), uId which bomb. BOMB is war.js's own table. */
/** Where a bomb will land, and the hole it made: a disc that lies on the road wherever it is put. The GLSL is war.js's Mark; uU is how
 *  long until it lands (negative: it has landed, and the hole fades), uId which bomb. BOMB is war.js's own table. The two numbers are the
 *  game's own objects (a plain { value }), read as nodes by the door. */
export function warMark(BOMB, uU, uId) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 }), aL = varying(attribute('aL', 'vec2'), 'vL');
  m.colorNode = Fn((builder) => {
    const L = lookIn(builder), at = TRIP.uTime, c = lin(vec3(1, 0.93, 0.78)).toVar(), red = lin(vec3(0.93, 0.16, 0.10)), r = length(aL), a = atan(aL.y, aL.x), al = float(0).toVar();
    If(uU.lessThan(0), () => {
      const p = clamp(uU.div(BOMB.warn).add(1), 0, 1), R = float(BOMB.r), rim = smoothstep(0.34, 0.26, abs(r.sub(R).add(0.4))), inn = smoothstep(0.30, 0.22, abs(r.sub(mix(R.sub(0.8), 0.5, p)))), cross = smoothstep(0.20, 0.13, min(abs(aL.x), abs(aL.y))).mul(step(R.mul(0.55), r)).mul(step(r, R.sub(0.5)));
      c.assign(mix(red, c, step(0.5, fract(a.mul(1.9099).add(at.mul(0.15)))).mul(rim)));
      al.assign(max(max(rim, inn), max(cross, step(r, R.sub(0.4)).mul(p.mul(0.26).add(0.16)))).mul(smoothstep(0, 0.08, p)));
    }).Else(() => {
      const w = sin(a.mul(5).add(uId)).mul(0.22).add(sin(a.mul(9).add(uId.mul(2))).mul(0.12)).add(1), hole = r.div(float(BOMB.crater).mul(w)), fade = smoothstep(BOMB.scar, BOMB.scar - 1.4, uU), n = noise(aL.mul(1.7).add(uId));
      c.assign(mix(lin(vec3(0.10, 0.07, 0.07)), lin(vec3(0.36, 0.24, 0.14)), smoothstep(0.55, 1.15, hole.add(n.mul(0.25)))));
      c.assign(mix(c, L.ink.element(1), smoothstep(0.62, 0.74, n).mul(smoothstep(1, 0.3, hole)).mul(exp(uU.mul(-0.6)))));
      al.assign(smoothstep(1.55, 1.2, hole.add(n.mul(0.3))).mul(fade).mul(0.94));
    });
    cut(al.lessThan(0.02));
    return vec4(c, al);
  })();
  m.frustumCulled = false; m.renderOrder = 2;
  return m;
}

export default { PANE, groundMaterial, smokeMaterial, rubberMaterial, shadowMaterial, photoSky, snowfall, carBend, weather, warSmoke, star, warMark };

