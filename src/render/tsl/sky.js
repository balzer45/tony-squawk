// The painted sky as a node material: makeSky() from psychedelia.js, the same picture drawn with TSL so a WebGPU renderer can show it.
// The core styles (0 to 7) are here, in the order and with the numbers of the GLSL, so the two can be compared side by side until the switch
// is thrown. Styles 8 to 19 are skins.js's and skins2.js's, ported branch for branch in skinsSky.js: every style has a sky of its own, so a
// WebGPU renderer never falls back to another world's sky.
// The rules hold here too: colours drift and never flash, no band turns faster than a tenth of a turn a second, and nothing smears.
import { Fn, If, float, int, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, max, sin, cos, acos, asin, atan, length, normalize, dot, cross, pow, sqrt, varying, select, positionLocal, cameraProjectionMatrix, modelViewMatrix } from 'three/tsl';
import { MeshBasicNodeMaterial } from 'three/webgpu';
import * as THREE from 'three';
import { inkWith, lin, liquid, fbm, hash, wire, bar, curls, pane, craters, stars, blaze, lead, lookIn, VELVET, PRESS, CHALK, TRIP } from './ink.js';
import { skinSky } from './skinsSky.js';

/** Above this style number the sky belongs to skinsSky.js, which draws the twelve styles of skins.js and skins2.js. */
export const LAST_CORE_STYLE = 7;

const vec = (...a) => vec3(...a);

/** One style's sky, from the direction looked in and the sun's own frame. c is a var so each branch can paint over the one before. */
const core = (L, ink5, style, v, ang, az, sd, e, g, up, p, c, R) => {
  If(style.equal(1), () => {
    // neon smoke rings and a tube-light sun
    const x = curls(p.mul(1.5)).mul(2.4).add(TRIP.uTime.mul(0.03)), q = ang.mul(13).sub(TRIP.uTime.mul(0.2));
    c.assign(mix(VELVET, ink5(floor(x.add(0.5)).mul(0.2)), wire(x, 0.055)));
    c.assign(mix(c, mix(VELVET, ink5(floor(q.add(0.5)).mul(0.2)), wire(q, 0.24)), smoothstep(0.56, 0.54, ang)));
    c.assign(mix(c, L.ink.element(4), smoothstep(0.105, 0.095, ang)));
  }).ElseIf(style.equal(2), () => {
    // flowing hair around a sunburst, all flat ink
    const x = az.mul(1.9099).add(sin(ang.mul(3.2).sub(TRIP.uTime.mul(0.08))).mul(1.1)).add(sin(ang.mul(7).add(az.mul(3))).mul(0.5)), q = ang.mul(11).sub(TRIP.uTime.mul(0.15));
    c.assign(ink5(floor(x).mul(0.2)));
    c.assign(mix(c, lin(vec(1, 0.9, 0.66)), step(0.8, fract(x))));
    c.assign(mix(c, PRESS, max(wire(x, 0.05), wire(x.add(0.2), 0.03)).mul(smoothstep(0.4, 0.46, ang))));
    c.assign(mix(c, mix(ink5(floor(q).mul(0.2).add(0.6)), PRESS, wire(q, 0.1)), smoothstep(0.43, 0.42, ang)));
    c.assign(mix(c, lin(vec(1, 0.9, 0.66)), smoothstep(0.125, 0.12, ang)));
  }).ElseIf(style.equal(3), () => {
    // turning tunnel, one hot disc
    const q = ang.add(0.06).log().mul(2.6), dim = vec(0.1, 0.1, 0.115), lit = CHALK.mul(0.72);
    c.assign(mix(dim, lit, bar(az.mul(0.95493).add(sin(q.mul(1.7).sub(TRIP.uTime.mul(0.07))).mul(0.9)).add(q.mul(0.6)))));
    const k = bar(ang.mul(7).sub(TRIP.uTime.mul(0.05)));
    c.assign(mix(c, mix(dim, lit, k), smoothstep(0.5, 0.495, ang)));
    c.assign(mix(c, L.ink.element(1), smoothstep(0.27, 0.265, ang)));
    c.assign(mix(c, vec(0.42), smoothstep(0.5, 1.2, ang).mul(0.45)));
  }).ElseIf(style.equal(7), () => {
    // a comic's splash page: speed rays around the sun, flat clouds with inked bellies
    const rays = bar(az.mul(1.27324).add(TRIP.uTime.mul(0.012)));
    const high = mix(L.ink.element(4), L.ink.element(4).mul(0.62).add(L.ink.element(3).mul(0.12)), rays), low = mix(L.ink.element(1), mix(L.ink.element(1), L.ink.element(0), 0.42), rays);
    c.assign(mix(low, high, smoothstep(0.16, 0.62, v.y.add(sin(az.mul(2)).mul(0.1)).sub(smoothstep(1.2, 0.2, ang).mul(0.18)))));
    c.assign(mix(c, lin(vec(1, 0.92, 0.66)), smoothstep(0.215, 0.21, ang)));
    c.assign(mix(c, PRESS, smoothstep(0.215, 0.21, ang).mul(smoothstep(0.198, 0.203, ang))));
    c.assign(mix(c, L.ink.element(0), smoothstep(0.17, 0.165, ang).mul(smoothstep(0.1, 0.105, ang))));
    const q = v.xz.div(up.add(0.3)).mul(1.5).add(vec2(TRIP.uTime.mul(0.01), 0)), n = fbm(q), m = fbm(q.add(vec2(0.05, 0.1))), a = n.fwidth().mul(1.2).add(0.003);
    const cl = smoothstep(float(0.56).sub(a), float(0.56).add(a), n).mul(smoothstep(0.02, 0.1, v.y));
    c.assign(mix(c, mix(lin(vec(1, 0.97, 0.88)), lin(vec(0.86, 0.74, 0.6)), smoothstep(0.62, 0.55, m)), cl));
    c.assign(mix(c, PRESS, float(1).sub(smoothstep(float(0.006), a.add(0.006), abs(n.sub(0.56)))).mul(smoothstep(0.02, 0.1, v.y)).mul(0.8)));
  }).ElseIf(style.equal(5), () => {
    // nebula, stars, a ringed gas giant and its moon
    const q = v.xz.div(up.add(0.55)), n = liquid(q.mul(1.1), TRIP.uTime.mul(0.25)), m = fbm(q.mul(2.3).add(7));
    c.assign(mix(lin(vec(0.02, 0.015, 0.07)), ink5(n.mul(1.7).add(0.1)), smoothstep(0.34, 0.8, n).mul(0.95).mul(m.add(0.35))));
    c.addAssign(ink5(m.mul(2)).mul(0.16).mul(smoothstep(0.45, 0.8, m)));
    const veil = float(1).sub(smoothstep(0.45, 0.85, n).mul(0.7));
    c.addAssign(vec(0.95, 0.93, 1).mul(stars(q.mul(30), 0.05).mul(1.1).add(stars(q.mul(52).add(9), 0.07).mul(0.5))).mul(veil));
    c.addAssign(ink5(hash(floor(q.mul(11)))).mul(stars(q.mul(11), 0.05)).mul(1.4));
    const f0 = vec2(dot(v, e), dot(v, g)), fq = vec2(f0.x.mul(0.94).add(f0.y.mul(0.34)), f0.x.mul(-0.34).add(f0.y.mul(0.94)));
    const pr = 0.3, rad = length(fq).div(pr), front = step(0, dot(v, sd));
    const pn = vec3(fq.div(pr), sqrt(max(float(0), float(1).sub(rad.mul(rad)))));
    const lat = pn.y.add(sin(pn.x.mul(5).add(pn.y.mul(9)).add(TRIP.uTime.mul(0.12))).mul(0.05)).add(sin(pn.x.mul(11).sub(TRIP.uTime.mul(0.09))).mul(0.03));
    const gas = mix(ink5(floor(lat.mul(5)).mul(0.2).add(0.1)), ink5(floor(lat.mul(5)).mul(0.2).add(0.3)), smoothstep(0.2, 0.9, fract(lat.mul(5))));
    const gasLit = gas.mul(smoothstep(-0.35, 0.85, dot(pn, normalize(vec(-0.55, 0.5, 0.65)))).mul(1.05).add(0.1)).add(ink5(0.7).mul(pow(float(1).sub(pn.z), 3)).mul(0.5));
    const rr = length(vec2(fq.x, fq.y.mul(4.2))).div(pr), rs = sin(rr.mul(34)).mul(sin(rr.mul(13))).mul(0.45).add(0.55);
    const gap = select(rr.greaterThan(1.78).and(rr.lessThan(1.86)), float(0.12), float(1));
    const ring = smoothstep(1.35, 1.38, rr).mul(smoothstep(2.25, 2.2, rr)).mul(gap).mul(rs.mul(0.55).add(0.45));
    const disc = smoothstep(1, 0.985, rad).mul(front), over = step(f0.y, 0), rc = mix(lin(vec(1, 0.86, 0.62)), ink5(rr.mul(1.1)), 0.45);
    c.addAssign(ink5(0.7).mul(0.22).mul(front).mul(smoothstep(1.9, 0.9, rad)).mul(float(1).sub(disc)));
    c.assign(mix(c, rc, ring.mul(front).mul(0.9).mul(float(1).sub(over))));
    c.assign(mix(c, gasLit, disc)); c.assign(mix(c, rc, ring.mul(front).mul(0.92).mul(over)));
    const md = normalize(vec(-0.55, 0.42, 0.72)), ma = acos(clamp(dot(v, md), -1, 1));
    const me = normalize(cross(md, vec(0, 1, 0))), mg = cross(me, md), mf = vec2(dot(v, me), dot(v, mg)).div(0.085);
    const mc = craters(mf.mul(1.6).add(4)), ml = smoothstep(-0.3, 0.8, dot(vec3(mf, sqrt(max(float(0), float(1).sub(dot(mf, mf))))), normalize(vec(-0.6, 0.45, 0.6))));
    c.assign(mix(c, mix(lin(vec(0.8, 0.78, 0.9)), ink5(0.25), 0.25).mul(ml.add(0.08)).mul(float(1).sub(mc.y.mul(0.35)).add(mc.x.mul(0.4))), smoothstep(0.0855, 0.084, ma)));
  }).ElseIf(style.equal(6), () => {
    // a wall of airbrushed flame under black smoke, and a sun gone out
    const fx = v.xz.div(max(length(v.xz), 0.05)), t = TRIP.uTime.mul(0.16);
    const w = vec2(fbm(fx.mul(2.6).add(vec2(0, v.y.mul(2.6)).sub(t))), fbm(fx.yx.mul(2.3).add(vec2(v.y.mul(2.4).sub(t.mul(1.2)), 5))));
    const n = fbm(fx.mul(4.2).add(w.mul(1.6)).add(vec2(v.y.mul(1.5), t.negate().mul(1.6)))).mul(0.5).add(w.x.mul(0.5));
    const tongue = sin(fx.x.mul(9).add(fx.y.mul(7)).add(w.y.mul(7))).mul(0.5).add(0.5);
    const heat0 = n.mul(1.22).add(0.5).add(tongue.mul(0.22)).sub(v.y.mul(2.05)), lvl = heat0.mul(7);
    // soft-edged bands, like paint built up in layers
    const heat = floor(lvl).add(smoothstep(0.55, 1, fract(lvl))).div(7);
    c.assign(blaze(heat, L));
    const smoke = fbm(p.mul(1.7).add(vec2(TRIP.uTime.mul(0.03), 0)));
    c.addAssign(L.ink.element(2).mul(0.3).mul(smoothstep(0.42, 0.75, smoke)).mul(smoothstep(0.25, 0.6, v.y)));
    c.addAssign(vec(1, 0.55, 0.15).mul(stars(p.mul(16).add(vec2(0, TRIP.uTime.mul(0.1))), 0.05)).mul(0.8).mul(smoothstep(0.2, 0.4, v.y)));
    const cor = fbm(vec2(cos(az), sin(az)).mul(2.4).add(vec2(ang.mul(3).sub(TRIP.uTime.mul(0.12)), TRIP.uTime.mul(0.05)))), fl = ang.div(cor.mul(0.34).add(0.3));
    c.assign(mix(c, blaze(float(1.18).sub(fl.mul(0.62)), L), smoothstep(1.05, 0.75, fl)));
    c.assign(mix(c, vec(1, 0.93, 0.7), smoothstep(0.252, 0.244, ang)));
    c.assign(mix(c, vec(0.01, 0.003, 0.006), smoothstep(0.236, 0.228, ang)));
  }).ElseIf(style.equal(4), () => {
    // rose window in a wall of panes
    const q = pane(p.mul(2.6));
    c.assign(ink5(q.y.add(TRIP.uTime.mul(0.004))).mul(float(1.2).sub(q.z.mul(0.6))));
    c.assign(mix(c, vec(0.004, 0.003, 0.01), lead(q.x, 0.045)));
    const rr = ang.mul(9), ri = floor(rr), sg = az.mul(select(ri.lessThan(1), float(0), select(ri.lessThan(3), float(1.9099), float(3.8197)))).add(ri.mod(2).mul(0.5));
    let rose = ink5(hash(vec2(ri, floor(sg).mod(2))).add(ri.mul(0.2)).add(0.1)).mul(1.35);
    rose = mix(rose, vec(0.004, 0.003, 0.01), max(wire(rr, 0.12), select(ri.lessThan(1), float(0), wire(sg, 0.09))));
    rose = select(ri.lessThan(1), mix(lin(vec(1, 0.93, 0.6)), vec(0.004, 0.003, 0.01), wire(rr, 0.12).mul(step(0.5, rr))), rose);   // the gold glass in the middle is the sun
    c.assign(mix(c, rose, smoothstep(0.557, 0.555, ang)));
  }).Else(() => {
    // the poster sun every plain style shares: scalloped rings around a hot disc, and rays that turn slowly
    c.assign(mix(c, ink5(floor(R.mul(17).sub(TRIP.uTime.mul(0.25))).mul(0.2)), smoothstep(0.44, 0.42, R)));
    c.assign(mix(c, lin(vec(1, 0.93, 0.6)), smoothstep(0.105, 0.095, R)));
    const ray = smoothstep(0, 0.25, sin(az.mul(12).sub(TRIP.uTime.mul(0.2))));
    c.assign(mix(c, mix(c, lin(vec(1, 0.55, 0.1)), 0.45), ray.mul(smoothstep(1.1, 0.42, R)).mul(step(0.43, R))));
  });
  return c;
};

/** The colour of the sky in one direction, for one set of look colours. */
export const skyColor = (L, dir) => {
  const style = L.style, v = normalize(dir), up = clamp(v.y, 0, 1);
  const sd = normalize(vec(0.45, 0.3, 0.84)), e = normalize(cross(sd, vec(0, 1, 0))), g = cross(e, sd);
  const ang = acos(clamp(dot(v, sd), -1, 1)), az = atan(dot(v, g), dot(v, e));
  const R = ang.mul(cos(az.mul(12).add(TRIP.uTime.mul(0.35))).mul(0.09).add(1));
  // The oil-on-water ground of style 0 is drawn before the sun, as in the GLSL; the poster sun then paints over it.
  const p = v.xz.div(up.add(0.35)).mul(1.3), ink5 = inkWith(L);
  const c = Fn(() => {
    const k = vec(0).toVar();
    If(style.equal(0), () => { const n = liquid(p, TRIP.uTime), t = n.mul(2.2).add(TRIP.uTime.mul(0.025)), line = abs(fract(n.mul(8).sub(TRIP.uTime.mul(0.06))).sub(0.5)); k.assign(mix(ink5(t), ink5(t).mul(0.35), smoothstep(0.09, 0.02, line).mul(0.7))); });
    // Styles 8 to 19 are skins.js's and skins2.js's, ported branch for branch: the same sky, from the same direction looked in.
    If(style.lessThanEqual(LAST_CORE_STYLE), () => { k.assign(core(L, ink5, style, v, ang, az, sd, e, g, up, p, k, R)); })
      .Else(() => { const dir = normalize(v.xz.div(max(length(v.xz), 0.02)).toVar()); k.assign(skinSky(L, style, v, ang, az, dir, vec2(dot(v, e), dot(v, g)), e, g, step(0, dot(v, sd)), up, atan(v.x, v.z), asin(clamp(v.y, -1, 1)), k)); });
    // The horizon band, then the dimming every style asks for: space and the painted styles keep their light.
    const horizon = mix(L.horizon, k, select(style.greaterThan(7), smoothstep(-0.03, 0.012, v.y), smoothstep(-0.02, 0.16, v.y)));   // a painted style goes down to the very edge of the land
    const dim = mix(L.skyDim, float(1), select(style.equal(5).or(style.greaterThan(7)), float(1), select(style.equal(6), smoothstep(0.62, 0.4, ang), smoothstep(0.45, 0.4, R))));
    return horizon.mul(dim);
  })();
  return c;
};

/** Whether the node sky has a sky of its own for this style. Every one does now: the core seven here, 8 to 19 in skinsSky.js. */
export const skyKnown = () => true;
/** The style the node sky actually draws: always the style itself, so nothing is ever drawn in another world's sky. */
export const drawnAs = (style) => style;

/** The sky sphere: drawn last and at the very back, so nothing is spent on sky behind a hill. Its colours are its scene's, decided when the
 *  shader is built, so a pane showing another world gets that world's sky. */
export function makeSkyNode() {
  const dir = varying(positionLocal, 'vSkyDir');
  const m = new MeshBasicNodeMaterial({ side: THREE.BackSide, depthWrite: false, fog: false });
  // The GLSL puts the sphere at the far plane (gl_Position.z = gl_Position.w) so it cannot be clipped by the camera's far plane.
  m.vertexNode = Fn(() => { const q = cameraProjectionMatrix.mul(modelViewMatrix.mul(vec4(positionLocal, 1))); return vec4(q.x, q.y, q.w, q.w); })();
  m.colorNode = Fn((builder) => skyColor(lookIn(builder), dir))();
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(1000, 48, 32), m);
  mesh.userData.sky = true; mesh.frustumCulled = false; mesh.renderOrder = 900;
  return mesh;
}

export default { makeSkyNode, skyColor, skyKnown, drawnAs, LAST_CORE_STYLE };
