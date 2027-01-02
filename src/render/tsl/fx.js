// The effects that hang in the air and lie on the road, as nodes: the tyre smoke and the rain of a car race (motor/motorSet.js), the shadow a
// car lays under itself and beside its tyres (motor/photo.js), the rubber a drift leaves, the warm air over a ramp (party/longshotSet.js), the
// purple weather wall of the Isle (party/isleSet.js) and the powder a yeti's ball throws up (render/yeti.js).
// Phase 5 of the WebGPU migration. Every number is the GLSL's own, so nothing is thicker, brighter or faster on one backend:
//  - the smoke and the powder thin out before they reach the camera, so nothing ever blinds a player;
//  - the weather wall and the warm air drift on the clock and never step from one colour to the next, so nothing flashes.
import { Fn, If, float, int, vec2, vec3, vec4, mix, smoothstep, clamp, floor, fract, abs, min, max, sin, cos, atan, length, dot, pow, attribute, varying, positionView, positionLocal, modelViewMatrix, cameraProjectionMatrix, screenSize, uv, select, Discard, texture, vertexIndex, instanceIndex, uniform, normalize, step, positionGeometry } from 'three/tsl';
import { MeshBasicNodeMaterial, MeshStandardNodeMaterial, PointsNodeMaterial, LineBasicNodeMaterial, DoubleSide } from 'three/webgpu';
import * as THREE from 'three';
import { noise, lookIn, TRIP } from './ink.js';
import { PANE } from './sets.js';
import { placedFn, pointAt, spot, pixels, flecks } from './bits.js';

/** The ink wheel over one set of colours: the GLSL's `ink()`, kept here so a split-screen pane paints its own world's inks. */
const inkOf = (L, t) => { const s = fract(t.mul(5)).toVar(), i = s.floor().toInt().toVar(), j = select(i.equal(4), int(0), i.add(1)); return mix(L.ink.element(i), L.ink.element(j), smoothstep(0.15, 0.85, s.fract())); };

/** The tyre smoke: a soft round puff, brightest in the middle, thinned before it reaches the camera so a drift never blinds the player behind
 *  it. `painted`: the photographic smoke of the realistic look, whose uneven shape and colour come from the dice picture. `uH`: the number the
 *  game writes for how big a point is on this screen (motorSet.js's uH). The GLSL is motor/photo.js's SMOKE and motorSet.js's Smoke; both are
 *  here, because they are one puff drawn two ways. */
export function smokeMaterial({ painted = false, dice = null, uH = null } = {}) {
  const m = new PointsNodeMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false });
  const vT = varying(attribute('tone', 'vec4'), 'vT');
  // The GLSL's gl_PointSize: min(size*uH/max(-z,.1)*proj[1][1]*.5, 360), where uH is the height of the picture.
  m.positionNode = spot; m.sizeNode = pixels(min(attribute('size', 'float').mul(uH ?? screenSize.y).div(max(positionView.z.negate(), 0.1)).mul(cameraProjectionMatrix.element(1).element(1)).mul(0.5), 360));
  if (!painted) {
    m.colorNode = vec4(vT.rgb, vT.a.mul(smoothstep(0.6, 3, positionView.z.negate())).mul(pow(max(float(1).sub(length(pointAt().sub(0.5)).mul(2)), 0), 1.4)));
    return m;
  }
  // The painted smoke: the GLSL's vS, fract(gl_VertexID*.618034), turns each puff, and the dice picture gives it its grain.
  const seed = varying(fract(Fn(({ object }) => (object?.userData?.flecks ? instanceIndex : vertexIndex))().toFloat().mul(0.618034)), 'vSeed');
  const pn = (p) => { const q = floor(p), f = fract(p), s = f.mul(f).mul(float(3).sub(f.mul(2))); return dice ? texture(dice, q.add(s).add(0.5).div(256), 0).r : fract(sin(dot(q.add(s), vec2(12.9898, 78.233))).mul(43758.5453)); };
  m.colorNode = Fn(() => {
    const q = pointAt().sub(0.5).mul(2), a = seed.mul(6.283), c = cos(a), sn = sin(a), r = vec2(c.mul(q.x).sub(sn.mul(q.y)), sn.mul(q.x).add(c.mul(q.y)));
    const n = pn(r.mul(2.1).add(seed.mul(40))).mul(0.6).add(pn(r.mul(5.3).add(seed.mul(90))).mul(0.4));
    // The GLSL's smoothstep(1.,.15,d+(n-.5)*.75), its alpha, and its slightly uneven colour: vT.rgb*(.62+.5n-.22q.y).
    const k = smoothstep(1, 0.15, length(q).add(n.sub(0.5).mul(0.75)));
    return vec4(vT.rgb.mul(n.mul(0.5).add(0.62).sub(q.y.mul(0.22))), vT.a.mul(smoothstep(0.6, 3, positionView.z.negate())).mul(k).mul(n.mul(0.6).add(0.55)));
  })();
  return m;
}

/** The rubber left on the road: a flat dark mark, its own strength in every corner. The GLSL is motorSet.js's Rubber. */
export function rubberMaterial() {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  m.colorNode = vec4(0.012, 0.012, 0.014, varying(attribute('dark', 'float'), 'vDark'));
  return m;
}

/** Rain that is always round whoever is looking: short lines in a box that follows the camera, faded before they reach the eye. The GLSL is
 *  motorSet.js's rainfall(). t, c and v are nodes pointed at the very objects the game writes (see the door's uniformOf()). */
export function rainMaterial(t, c, v) {
  const m = new LineBasicNodeMaterial({ transparent: true, depthWrite: false, fog: false });
  const at = attribute('at', 'vec4');
  // Each drop's two ends lie at `at.xyz` (at.w = 0) and one step on (at.w = 1): the line between them is the drop. How much of it shows is
  // the GLSL's smoothstep(18.,5.,z)*smoothstep(.4,2.,z)*.32, read in the view as the line is drawn.
  m.positionNode = Fn(() => {
    const b = vec3(36, 18, 36), q0 = at.xyz.sub(vec3(0, t.mul(13), 0)).sub(c);
    const q = q0.sub(floor(q0.div(b)).mul(b)).sub(b.mul(0.5)), l = vec3(0, 0.55, 0).add(v.mul(0.012));
    return c.add(q).add(l.mul(at.w));
  })();
  m.colorNode = vec4(0.75, 0.82, 0.9, smoothstep(18, 5, positionView.z.negate()).mul(smoothstep(0.4, 2, positionView.z.negate())).mul(0.32));
  return m;
}

/** The shadow under a car, and the softer shade beside a tyre. kind: 'tyre' (motorSet's blob under every car), 'soft' (photo.js's soft(),
 *  a tyre's shade), 'body' (photo.js's underCar(), the whole chassis, which fades as the car lifts). The GLSL is motor/photo.js's
 *  soft()/underCar() and motorSet.js's blob. */
export function carShadow({ kind = 'soft', k = 1, grand = false } = {}) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, polygonOffset: true, polygonOffsetFactor: kind === 'soft' ? -6 : -5, polygonOffsetUnits: kind === 'soft' ? -6 : -5 });
  const u = uv();
  if (kind === 'tyre') {
    // `vec2 q=abs(vU-.5)*2.; a=smoothstep(1.,.45,q.x)*smoothstep(1.,.6,q.y)`, a patch of shade under one wheel.
    m.colorNode = vec4(0, 0, 0, Fn(() => { const q = abs(u.sub(0.5)).mul(2); return smoothstep(1, 0.45, q.x).mul(smoothstep(1, 0.6, q.y)).mul(0.6); })());
    return m;
  }
  if (kind === 'soft') {
    m.colorNode = vec4(0, 0, 0, Fn(() => { const q = u.sub(0.5).mul(2), r = length(q.mul(vec2(1.06, 0.94))), core = smoothstep(0.64, 0.12, r), halo = smoothstep(1, 0.14, abs(q.x)).mul(smoothstep(1, 0.12, abs(q.y))); return clamp(core.mul(0.58).add(halo.mul(0.42)), 0, 1).mul(k); })());
    return m;
  }
  // The whole body: four patches on a grand car, one rounded one on a stock car, both fading as the chassis lifts (`lift`).
  const lift = varying(attribute('lift', 'float'), 'vL');
  const box = Fn(([p, b, s]) => { const d = abs(p).sub(b); return float(1).sub(smoothstep(s.negate(), s, max(d.x, d.y))); });
  m.colorNode = Fn(() => {
    // The quad is 2.46 by 5.96 metres across on a grand car; vU runs 0..1, so the GLSL's `position.xz` is this.
    const p = vec2(u.x.sub(0.5).mul(grand ? 2.46 : 2.58), u.y.sub(0.5).mul(grand ? 5.96 : 5.46)), l = clamp(float(1).sub(lift.mul(1.85)), 0.35, 1.06);
    if (grand) {
      const sp = float(0.22).add(max(0, lift).mul(1.4)), fl = box(p.sub(vec2(0, -0.42)), vec2(0.78, 1.38), sp),
        ns = box(p.sub(vec2(0, 1.72)), vec2(mix(0.28, 0.12, clamp(p.y.sub(0.8).div(1.85), 0, 1)), 0.92), sp.mul(0.85)),
        fw = box(p.sub(vec2(0, 2.43)), vec2(0.91, 0.24), sp.mul(0.75)).mul(0.72), rw = box(p.sub(vec2(0, -2.16)), vec2(0.53, 0.36), sp.mul(0.8)).mul(0.74);
      return vec4(0, 0, 0, max(max(fl.mul(0.9), ns.mul(0.78)), max(fw, rw)).mul(l).mul(0.86));
    }
    const sp = float(0.24).add(max(0, lift).mul(1.4)), corner = length(max(abs(p).sub(vec2(0.76, 2.14)), vec2(0))).sub(0.22),
      body = float(1).sub(smoothstep(sp.negate(), sp, corner)), core = float(1).sub(smoothstep(-0.18, 0.28, max(abs(p.x).sub(0.72), abs(p.y).sub(1.95))));
    return vec4(0, 0, 0, body.mul(0.56).add(core.mul(0.44)).mul(l).mul(0.88));
  })();
  return m;
}

/** Warm air climbing the ramp of the Long Shot: pale bands that rise, fading at both ends of the column. The GLSL is party/longshotSet.js's
 *  warm(). at: the game's clock as a node. */
export function warmMaterial(at) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, fog: false }), vU = varying(uv(), 'vU');
  m.colorNode = Fn(() => {
    const w = sin(vU.y.mul(9).add(vU.x.mul(2)).sub(at.mul(0.9)).mul(6.283)).mul(0.5).add(0.5), e = smoothstep(0, 0.12, vU.y).mul(smoothstep(1, 0.7, vU.y));
    return vec4(mix(vec3(1, 0.62, 0.3), vec3(1, 0.93, 0.62), w), float(0.10).add(smoothstep(0.55, 0.95, w).mul(0.24)).mul(e));
  })();
  return m;
}

/** The Isle's wall of purple weather: bands climbing round a column, fading at the top. The GLSL is party/isleSet.js's weather(); the pattern
 *  is read from the wall's own spot, as the GLSL's `vP=position` was, and uR is how wide the wall stands. */
export function weatherWall(uT, uR) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, fog: false }), vP = varying(positionLocal, 'vP');
  m.colorNode = Fn(() => {
    const a = atan(vP.z, vP.x), h = vP.y.mul(360), s = max(6, floor(uR.mul(0.07)));
    const w = sin(a.mul(s).add(sin(h.mul(0.035).add(uT.mul(0.7))).mul(1.7)).add(uT.mul(0.35))).add(sin(a.mul(s).mul(2).add(h.mul(0.06)).sub(uT.mul(0.8))).mul(0.6));
    const c = mix(mix(vec3(0.36, 0.05, 0.62), vec3(0.98, 0.24, 0.72), smoothstep(-0.8, 1.4, w)), vec3(1, 0.72, 0.95), smoothstep(1.15, 1.45, w));
    return vec4(c, float(0.44).add(smoothstep(-0.5, 1.2, w).mul(0.2)).mul(smoothstep(1, 0.35, vP.y)));
  })();
  return m;
}

/** The powder a ball throws up when it lands: soft round puffs that thin out before they reach the camera. The GLSL is render/yeti.js's
 *  powder(). aAt: xyz where the puff floats, w how wide; aHow: x how strong, y its own turn. */
export function powderMaterial() {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, fog: false });
  const aAt = attribute('aAt', 'vec4'), aHow = attribute('aHow', 'vec2'), vP = varying(positionLocal.xy, 'vP');
  // A puff's strength, thinned as it comes close: the GLSL read the puff's own middle in the view and thinned it before 9 m.
  const vA = varying(aHow.x.mul(smoothstep(9, 24, modelViewMatrix.mul(vec4(aAt.xyz, 1)).z.negate().sub(aAt.w.mul(0.4)))), 'vA'), vR = varying(aHow.y, 'vR');
  m.colorNode = Fn((builder) => {
    const L = lookIn(builder), r = length(vP);
    If(r.greaterThan(1).or(vA.lessThan(0.01)), () => { Discard(); });
    const n = noise(vP.mul(1.6).add(vR.mul(17)).add(vec2(0, TRIP.uTime.mul(0.12)))), a = smoothstep(1, 0.25, r.add(n.sub(0.5).mul(0.75))).mul(vA);
    const top = smoothstep(-0.8, 0.7, vP.y.add(n.sub(0.5).mul(0.6))), c = mix(mix(vec3(0.55, 0.70, 0.98), vec3(1), top), inkOf(L, float(0.55).add(vR.mul(0.1))), 0.08).toVar();
    If(L.style.equal(1), () => { c.assign(mix(vec3(0.05, 0.10, 0.22), vec3(0.55, 0.85, 1), top.mul(n).mul(1.5))); });
    If(L.style.equal(3), () => { c.assign(vec3(mix(0.55, 1, top))); });
    return vec4(c, a);
  })();
  // The puff is laid where the ball threw it and as wide, on the copy's own card: the GLSL's `q.xy += position.xy*aAt.w`.
  m.positionNode = Fn(() => vec3(aAt.x.add(positionLocal.x.mul(aAt.w)), aAt.y.add(positionLocal.y.mul(aAt.w)), aAt.z))();
  m.frustumCulled = false; m.renderOrder = 3;
  return m;
}


/** The venue's own painted sky over a car race: deep overhead, pale at the horizon, clouds that drift and a moon at night, all in the colours
 *  of the weather it is. The GLSL is motorSet.js's skyDome(); P is [top, low, cloud, how much cloud, how much sun]. `tick()` is called once a
 *  frame by the dome itself, so the clouds drift on the game's clock as they always did. */
export function venueSky(kind, P) {
  const m = new MeshBasicNodeMaterial({ side: 2, depthWrite: false, fog: false }), at = { value: 0 };
  const t = uniform(at.value, 'float');
  const top = uniform(new THREE.Color(P[0]), 'color'), low = uniform(new THREE.Color(P[1]), 'color'), cloud = uniform(new THREE.Color(P[2]), 'color');
  const much = uniform(P[3], 'float'), sunK = uniform(P[4], 'float'), night = uniform(kind === 'night' ? 1 : 0, 'float');
  const vD = varying(positionLocal, 'vD');
  const h = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
  const n = Fn(([p]) => { const i = floor(p), f = fract(p), s = f.mul(f).mul(float(3).sub(f.mul(2))); return mix(mix(h(i), h(i.add(vec2(1, 0))), s.x), mix(h(i.add(vec2(0, 1))), h(i.add(vec2(1, 1))), s.x), s.y); });
  const fbm = Fn(([p0]) => { const p = p0.toVar(), s = float(0).toVar(), a = float(0.5).toVar(); for (let i = 0; i < 5; i++) { s.addAssign(a.mul(n(p))); p.assign(p.mul(2.03).add(17)); a.mulAssign(0.5); } return s; });
  // The GLSL's `gl_Position.z = gl_Position.w`: the sky is drawn at the far plane, so nothing is ever in front of it.
  m.vertexNode = Fn(() => { const q = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(positionLocal, 1))); return vec4(q.x, q.y, q.w, q.w); })();
  m.colorNode = Fn(() => {
    const v = normalize(vD), up = max(v.y, 0).toVar(), c = mix(low, top, pow(up, 0.55)).toVar();
    const p = v.xz.div(up.add(0.12)).mul(1.1).add(t.mul(0.004)), k = fbm(p.mul(1.4)), d = smoothstep(float(1).sub(much.mul(0.72)), float(1).sub(much.mul(0.72)).add(0.28), k).mul(smoothstep(0, 0.16, up));
    const cl = cloud.mul(mix(0.78, 1.05, smoothstep(0.4, 0.8, fbm(p.mul(1.4).add(vec2(0.12, 0.2))))));
    c.assign(mix(c, cl, d.mul(0.92)));
    const s = max(dot(v, normalize(vec3(0.45, 0.30, 0.84))), 0);
    c.addAssign(vec3(1, 0.86, 0.62).mul(pow(s, 3200).mul(14).add(pow(s, 24).mul(0.22)).mul(sunK).mul(float(1).sub(d.mul(0.8)))));
    If(night.greaterThan(0.5), () => {
      const q = floor(v.xz.div(abs(v.y).add(0.3)).mul(170));
      c.addAssign(vec3(0.8, 0.85, 1).mul(step(0.9965, h(q))).mul(float(1).sub(d)).mul(smoothstep(0.05, 0.3, up)));
      c.addAssign(vec3(0.20, 0.17, 0.24).mul(pow(2.7182818, up.mul(-9))));
    });
    return vec4(c.mul(c), 1);
  })();
  m.frustumCulled = false; m.renderOrder = -10;
  // The sky is drawn last and at the very back, and it is not turned by any copy, so a dome always faces the eye.
  return { m, tick(seconds) { if (seconds !== undefined) { at.value = seconds; t.value = seconds; } } };
}


/** The bouncing crowd of a stand: a bird on its feet, hopping on the beat and swaying a little. The GLSL is party/arenaSet.js's house(); the
 *  material is a lit one drawn many times over, and each copy carries the number of its seat (`seat`) so no two hop in step. `joy(t, j)` writes
 *  the clock and how lively the crowd is. */
export function crowdBounce() {
  const m = new MeshStandardNodeMaterial({ vertexColors: true, roughness: 0.9 });
  const time = uniform(0, 'float'), joy = uniform(0, 'float');
  const seat = attribute('seat', 'float');
  m.positionNode = placedFn(() => {
    const p = positionGeometry.toVar();
    // The GLSL's `transformed.y += max(0., sin(uT*(2.+mod(seat,3.)*.4)+seat*1.7))*uJoy*.75; transformed.x += sin(uT*.7+seat)*.05*step(1.2, position.y)`.
    p.y.addAssign(max(0, sin(time.mul(seat.mod(3).mul(0.4).add(2)).add(seat.mul(1.7)))).mul(joy).mul(0.75));
    p.x.addAssign(sin(time.mul(0.7).add(seat)).mul(0.05).mul(step(1.2, positionGeometry.y)));
    return p;
  });
  m.userData.run = (t, j) => { time.value = t; joy.value = j; };
  return m;
}


/** The world's own weather as the GLSL Weather class draws it (psychedelia.js): snow, embers, petals or fireflies in a box that wraps around
 *  whichever camera is drawing. The points keep their places; only where they wrap moves, so nothing ever jumps. `cam` is the game's own
 *  Vector3, written each frame. */
export function worldWeather(kind, cam) {
  const S = { snow: { n: 1400, v: [1.5, -5, 1], size: 5, col: '#ffffff', sway: 1.2 }, firestorm: { n: 1200, v: [2.6, 4.4, 1.2], size: 5, col: '#ff8a1e', sway: 2 }, embers: { n: 700, v: [1, 3.2, 0.6], size: 5, col: '#ff9a2e', sway: 1.6 }, petals: { n: 420, v: [2.5, -1.6, 1], size: 7, col: '#ffb3dc', sway: 2.4 }, bubbles: { n: 520, v: [0.3, 3.4, 0.2], size: 7, col: '#c8fbff', sway: 1.4 }, confetti: { n: 480, v: [1.6, -2.2, 0.8], size: 8, col: '#fff2dc', sway: 2.6 }, glitter: { n: 620, v: [0.3, -0.9, 0.2], size: 5, col: '#fff6ff', sway: 1.2 }, fireflies: { n: 420, v: [0.4, 0.3, 0.2], size: 6, col: '#b8fff2', sway: 2 } }[kind];
  if (!S) return { mesh: null };
  const p = new Float32Array(S.n * 3).map(() => Math.random() * 80), m = new PointsNodeMaterial({ transparent: true, depthWrite: false, sizeAttenuation: false });
  const uCam = uniform(cam.value ?? cam, 'vec3'), uV = uniform(new THREE.Vector3(...S.v), 'vec3'), uCol = uniform(new THREE.Color(S.col), 'color'), uSize = uniform(S.size, 'float'), uSway = uniform(S.sway, 'float');
  const vH = varying(fract(spot.x.mul(7.13).add(spot.z.mul(3.7))), 'vH');
  // The GLSL's vertex node, number for number: the flecks fall with their kind's wind, sway on their own clocks, and wrap in their box.
  m.positionNode = Fn(() => {
    const h = fract(spot.x.mul(7.13).add(spot.z.mul(3.7))), q = spot.add(uV.mul(TRIP.uTime.mul(h.mul(0.6).add(0.7)))).toVar();
    q.x.addAssign(sin(TRIP.uTime.mul(h.add(0.6)).add(h.mul(40))).mul(uSway)); q.z.addAssign(cos(TRIP.uTime.mul(h.add(0.5)).add(h.mul(31))).mul(uSway));
    return q.sub(uCam).add(40).mod(80).sub(40).add(uCam);
  })();
  m.sizeNode = pixels(clamp(PANE.mul(uSize).mul(22).div(max(positionView.z.negate(), 1)), 1.5, 16));
  const shown = varying(smoothstep(40, 24, length(positionLocal.sub(uCam))), 'vShown');
  m.colorNode = Fn((builder) => {
    const L = lookIn(builder), ink5 = inkOf(L, vH);
    return vec4(mix(uCol, ink5, 0.35).mul(1.3), shown.mul(smoothstep(0.5, 0.25, length(pointAt().sub(0.5)))).mul(0.9));
  })();
  return { mesh: flecks(new THREE.InstancedBufferAttribute(p, 3), {}, m) };
}

/** What THREE.PointsMaterial draws: square dots, size in meters, smaller the further off. Each dot's own `color` when it carries one. */
export function dots({ geometry, size, color = '#ffffff', opacity = 1, transparent = false, depthWrite = true }) {
  const m = new PointsNodeMaterial({ transparent, depthWrite, sizeAttenuation: false }), P = geometry.attributes, at = (a) => new THREE.InstancedBufferAttribute(a.array, 3);
  m.positionNode = spot; m.sizeNode = pixels(screenSize.y.mul(size / 2).div(max(positionView.z.negate(), 0.1)));
  m.colorNode = vec4(P.color ? varying(attribute('color', 'vec3'), 'vColor') : uniform(new THREE.Color(color), 'color'), opacity);
  return flecks(at(P.position), P.color ? { color: at(P.color) } : {}, m);
}

export default { dots, smokeMaterial, rubberMaterial, rainMaterial, carShadow, warmMaterial, weatherWall, powderMaterial, venueSky, crowdBounce, worldWeather };
