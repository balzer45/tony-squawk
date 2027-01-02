// The wonders of the world as nodes: wonderMaterial() from wonders/kit.js, the one lit material every sculpture is painted by, and veil(),
// the light you can see through (a beam, an aurora, a glass bubble, a whirl of fire, a sheet of spray). Phase 3 of the WebGPU migration.
// A surface knows the twenty ways a thing can be made (K: bands, glass, water, lava, windows, neon, bone, velvet, ice, gold, wing, checker,
// rock, dye, lamp, flesh, crust, mirror, bob, ring), and then the art style has its say. The core styles 0 to 7 are here in full; 8 and up
// are skins.js's, which keep the GLSL material until that page is ported, exactly as the sky does.
//   aW: u along, v up, kind, glow per vertex. The haze is the set's own, so a giant stands clear of it instead of being a grey shape.
import { Fn, If, float, int, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, sin, cos, atan, length, dot, normalize, select, pow, attribute, varying, positionWorld, positionGeometry, normalWorld, cameraPosition, uv, uniform, Discard, screenCoordinate, screenSize, texture } from 'three/tsl';
import { MeshStandardNodeMaterial, MeshBasicNodeMaterial, AdditiveBlending } from 'three/webgpu';
import { shineNode } from './lit.js';
import * as THREE from 'three';
import { inkWith, lin, liquid, fbm, noise, hash, bar, wire, pane, lead, stars, blaze, lookIn, TRIP, VELVET, PRESS, SOOT, CHALK, dither } from './ink.js';
import { fogged, placedFn } from './bits.js';
import { skinWonder } from './skins2.js';

/** The same numbers wonders/kit.js uses for K. */
export const K = { plain: 0, bands: 1, glass: 2, water: 3, lava: 4, windows: 5, neon: 6, bone: 7, velvet: 8, ice: 9, gold: 10, wing: 11, checker: 12, rock: 13, dye: 14, lamp: 15, flesh: 16, crust: 17, mirror: 18, bob: 19, ring: 20 };
/** The last style with a branch of its own here: skins.js takes over after it. */
const LAST_CORE = 7;

/** What a wonder's surface is made of, and then what its art style makes of it. Returns vec4: colour xyz, glow w. Everything the GLSL's
 *  wonderMaterial() writes over diffuseColor and totalEmissiveRadiance, in the GLSL's own order. */
function surface(L, k, q, t, far, at, ink5, vK, melt) {
  const c = t.toVar(), glow = vK.w.toVar(), own = float(0).toVar(), vW = positionWorld, black = L.style.equal(1);   // glow starts from what the sculptor gave each part
  If(k.equal(1), () => { const b = q.x.sub(at.mul(0.10)); c.assign(mix(ink5(floor(b).mul(0.2).add(0.1)), ink5(floor(b).mul(0.2).add(0.3)), fract(b).mul(0.35))); })
    .ElseIf(k.equal(2), () => { const p = pane(q); c.assign(ink5(p.y.add(q.x.mul(0.01))).mul(float(1.25).sub(p.z.mul(0.6))).mul(t)); c.assign(mix(c, vec3(0.004, 0.003, 0.01), lead(p.x, 0.045))); own.assign(1); })
    .ElseIf(k.equal(3), () => { const n = liquid(vec2(q.x.mul(0.22), q.y.mul(1.3).sub(at.mul(0.10))), at.mul(0.8)), foam = t.r; c.assign(mix(lin(vec3(0, 0.30, 0.52)), lin(vec3(0.10, 0.86, 0.86)), smoothstep(0.30, 0.66, n))); c.assign(mix(c, ink5(q.y.mul(0.12).add(0.55)), 0.16)); c.assign(mix(c, vec3(1, 1, 0.97), smoothstep(0.62, 0.40, noise(vec2(q.x.mul(0.9), q.y.mul(5))).add(0.55).sub(foam.mul(1.15))))); })
    .ElseIf(k.equal(4), () => { c.assign(blaze(fbm(vec2(q.x.mul(1.6), q.y.mul(0.55).add(at.mul(0.45)))).mul(0.95).add(0.40), L)); own.assign(1); })
    .ElseIf(k.equal(5), () => {   // windows, some lit and some dark
      const g = floor(q), f = abs(fract(q).sub(0.5)), w = step(f.x, 0.30).mul(step(f.y, 0.33)), h = hash(g.add(floor(t.r.mul(40))));
      const wall = select(L.style.equal(3), mix(SOOT.mul(3), CHALK.mul(0.75), bar(q.y.mul(0.25).add(sin(q.x.mul(0.5)).mul(0.6)))), t);
      c.assign(mix(wall, mix(vec3(0.02, 0.018, 0.045), mix(lin(vec3(1, 0.80, 0.42)), ink5(h.mul(3)), 0.55), step(0.42, h)), w.mul(mix(0.25, 1, far))));
      glow.addAssign(w.mul(step(0.42, h)).mul(0.75).mul(far)); own.assign(select(black, w, float(1)));
    }).ElseIf(k.equal(6).or(k.equal(20)), () => { c.assign(ink5(q.x.add(at.mul(0.025))).mul(1.15)); own.assign(1); })   // neon, and the launch rings
    .ElseIf(k.equal(7).or(k.equal(13)), () => {   // bone and rock
      const n = fbm(q.mul(1.3)); c.assign(t.mul(n.mul(0.62).add(0.62))); c.assign(mix(c, t.mul(0.22), wire(q.x.add(n.mul(0.9)), 0.06).mul(0.6)));
      If(k.equal(13), () => { c.assign(mix(c, ink5(floor(q.y.mul(0.8).add(n.mul(1.5))).mul(0.2)), 0.42)); });
    }).ElseIf(k.equal(8), () => { const f = sin(q.x.mul(6.2832).add(sin(q.y.mul(2)).mul(0.7))).mul(0.5).add(0.5); c.assign(t.mul(f.mul(f).mul(0.95).add(0.20))); own.assign(select(black, float(0), float(1))); })   // velvet
    .ElseIf(k.equal(9), () => { const n = noise(q.mul(1.7)), v = normalize(vW.sub(cameraPosition)); c.assign(mix(lin(vec3(0.16, 0.42, 0.95)), lin(vec3(0.80, 0.96, 1)), smoothstep(0.1, 0.95, n.mul(0.6).add(abs(v.y).oneMinus().mul(0.45))))); c.assign(mix(c, ink5(n.mul(0.8).add(q.y.mul(0.05))), 0.34).mul(t)); })   // ice
    .ElseIf(k.equal(10), () => { c.assign(lin(vec3(1, 0.68, 0.17)).mul(sin(q.x.mul(6.2832)).mul(0.5).add(0.5).pow(2).mul(0.60).add(0.55))); })   // gold
    .ElseIf(k.equal(12), () => { const a = bar(q.x.mul(0.5)), b = bar(q.y.mul(0.5)); c.assign(mix(select(L.style.equal(3), SOOT, ink5(0.35).mul(0.30)), select(L.style.equal(3), CHALK, t), a.add(b).sub(a.mul(b).mul(2)))); own.assign(1); })   // checker
    .ElseIf(k.equal(14).or(k.equal(11)).or(k.equal(19)), () => { c.assign(ink5(q.x).mul(t)); })   // dye, wing, bob
    .ElseIf(k.equal(15), () => { own.assign(1); })   // a lamp
    .ElseIf(k.equal(16), () => { const d = length(fract(vec2(q.x.mul(1.1), q.y.mul(8))).sub(0.5)); c.assign(mix(ink5(q.x.mul(0.012).add(0.32)), ink5(0.55), sin(q.x.mul(0.5)).mul(0.5).add(0.5))); c.assign(mix(c, lin(vec3(1, 0.86, 0.70)), smoothstep(0.34, 0.30, d).mul(step(0.5, fract(q.y.add(0.25)))))); })   // flesh
    .ElseIf(k.equal(17), () => {   // crust, split by hot seams
      const p = pane(q), hot = sin(at.mul(0.5).add(p.y.mul(30))).mul(0.30).add(0.62); c.assign(t.mul(p.y.mul(0.7).add(0.5)).mul(float(1.1).sub(p.z.mul(0.5))));
      const l = lead(p.x, 0.05); c.assign(mix(c, select(L.style.equal(4), ink5(p.y), blaze(hot.mul(0.35).add(0.42), L)), l.mul(0.9))); glow.addAssign(l.mul(0.75)); own.assign(1);
    }).ElseIf(k.equal(18), () => {   // a mirror
      const g = floor(q), v = normalize(vW.sub(cameraPosition)), h = hash(g), s = sin(h.mul(40).add(v.x.mul(7)).add(v.y.mul(9)).add(v.z.mul(5))).mul(0.5).add(0.5);
      c.assign(mix(vec3(0.16, 0.15, 0.22), mix(vec3(1), ink5(h.add(0.2)), 0.65), s.mul(s))); const f = abs(fract(q).sub(0.5)); c.mulAssign(float(1).sub(step(0.44, max(f.x, f.y)).mul(0.75).mul(far))); glow.addAssign(s.mul(0.35)); own.assign(1);
    });
  // A thing that flies low over the road, and a ring that is swept across the picture, are thinned out of the way first, in the GLSL's order and
  // with its own hashed pixels: nothing may stand between the camera and what the player must see.
  const dist = length(vW.sub(cameraPosition)), n = dither(vec2(screenCoordinate.x, screenSize.y.sub(screenCoordinate.y)));
  if (melt !== false) If(smoothstep(melt === 'near' ? 3 : 7, melt === 'near' ? 6 : 15, dist).lessThan(n), () => { Discard(); });
  If(k.equal(20).and(smoothstep(8, 17, dist).lessThan(n)), () => { Discard(); });
  // Then the art style has its say, unless the surface lights itself.
  If(own.lessThan(0.5), () => {
    If(L.style.lessThanEqual(LAST_CORE), () => {
      If(L.style.equal(1), () => { const w = max(wire(q.x, 0.09), wire(q.y, 0.09)), n = c.div(max(c.r, max(c.g, c.b)).add(0.05)), dye = select(k.equal(9).or(k.equal(7)).or(k.equal(13)), mix(n, ink5(floor(q.x.add(0.5)).mul(0.2).add(floor(q.y.add(0.5)).mul(0.13))), 0.8), n); c.assign(mix(VELVET.add(dye.mul(0.10)), dye, w)); glow.assign(glow.mul(0.4).add(w.mul(0.85)).add(0.15)); })
        .ElseIf(L.style.equal(2), () => { const m = step(0.5, fract(q.x.mul(0.5).add(sin(q.y.mul(1.7)).mul(0.35)))); c.assign(mix(c.mul(0.62), c.mul(1.08), m)); c.assign(mix(c, PRESS, wire(q.x.mul(0.5).add(sin(q.y.mul(1.7)).mul(0.35)), 0.07).mul(far))); })
        .ElseIf(L.style.equal(7), () => { const n = fbm(q.mul(0.55)), a = n.fwidth().mul(1.5).add(0.004); c.assign(mix(c.mul(0.70), c.mul(1.06), smoothstep(float(0.45).sub(a), float(0.45).add(a), n))); glow.assign(min(glow, 0.3)); })
        .ElseIf(L.style.equal(3), () => { const m = bar(q.x.mul(0.5).add(sin(q.y.mul(0.9)).mul(0.6))); c.assign(select(k.equal(10).or(k.equal(8)), mix(SOOT, L.ink.element(1), m.mul(0.9).add(0.1)), mix(SOOT.mul(1.5), CHALK.mul(0.95), m))); })
        .ElseIf(L.style.equal(4), () => { const p = pane(q.mul(0.8).add(3)); c.assign(mix(c, ink5(p.y), 0.35).mul(float(1.2).sub(p.z.mul(0.5)))); c.assign(mix(c, vec3(0.004, 0.003, 0.01), lead(p.x, 0.045).mul(mix(0.4, 1, far)))); glow.assign(max(glow, 0.25)); })
        .ElseIf(L.style.equal(5), () => { c.assign(mix(c, ink5(fbm(q.mul(0.5)).mul(1.6)), 0.30)); c.addAssign(stars(q.mul(3), 0.10).mul(far).mul(0.6)); glow.assign(max(glow, 0.18)); })
        .ElseIf(L.style.equal(6), () => { const n = fbm(q.mul(0.9).add(vec2(0, at.mul(0.05)))); c.assign(mix(c.mul(0.55), blaze(n.sub(0.4).mul(0.6).add(0.46), L), smoothstep(0.55, 0.70, n).mul(0.7))); glow.addAssign(smoothstep(0.55, 0.70, n).mul(0.35)); });
    });
    // Styles 8 to 19 are skins.js's and skins2.js's, ported branch for branch: the same pass, in the same place, after the surface's own colour.
    If(L.style.greaterThan(LAST_CORE), () => { const out = skinWonder(L, k, q, far, c, glow); c.assign(out.xyz); glow.assign(out.w); });
  });
  return vec4(c, glow);
}

/** How a sculpture moves, as the GLSL's vertex stage has it: wings beat with the tips a little behind, tentacles sway more towards the tip,
 *  and what bobs goes up and down. Each copy has a beat of its own, from where it stands. */
const alive = () => placedFn((M) => {
  const p = positionGeometry.toVar(), g = positionGeometry, aW = attribute('aW', 'vec4'), k = aW.z.add(0.5).toInt(), t = TRIP.uTime, u = aW.x, ph = M ? fract(M.element(3).x.mul(0.137).add(M.element(3).z.mul(0.071))).mul(6.283) : float(0);
  If(k.equal(K.wing), () => { p.y.addAssign(abs(g.x).mul(sin(t.mul(1.7).add(ph).sub(abs(g.x).mul(0.10))).mul(0.42).add(0.12))); })
    .ElseIf(k.equal(K.flesh), () => { p.addAssign(vec3(sin(t.mul(0.7).add(u.mul(0.35))), sin(t.mul(0.9).add(u.mul(0.5))).mul(0.5), cos(t.mul(0.6).add(u.mul(0.4)))).mul(0.0035).mul(u).mul(u)); })
    .ElseIf(k.equal(K.bob), () => { p.y.addAssign(sin(t.mul(2).add(ph)).mul(0.22).mul(smoothstep(0.6, 1.6, g.y))); });
  return p;
});

/** A wonder's surface as a node material: a lit material that carries the look of its own scene and its own haze. haze: how much of the
 *  set's fog it takes, so a giant stands clear of it. melt: 'near' dissolves only right in front of the camera, true for what flies low
 *  over the road. Both mean nothing may stand between the camera and what the player must see. */
export function wonderMaterial(haze = 0.5, melt = false) {
  const m = new MeshStandardNodeMaterial({ roughness: 0.75, side: 2 });   // no vertexColors: the surface reads the color itself, and three would multiply it in once more
  const aW = attribute('aW', 'vec4'), vK = varying(aW, 'vK'), vW = varying(positionWorld, 'vW'), vC = varying(attribute('color', 'vec3'), 'vColor');
  // One Fn for both the colour and the glow, so the long pattern is worked out once per spot and both can never disagree.
  const built = Fn((builder) => { const L = lookIn(builder), far = float(1).sub(smoothstep(140, 480, length(vW.sub(cameraPosition)))); return surface(L, vK.z.add(0.5).toInt(), vK.xy, vC, far, TRIP.uTime, inkWith(L), vK, melt); })();
  m.colorNode = built.xyz; m.emissiveNode = built.xyz.mul(built.w);
  m.positionNode = alive(); m.fog = false; m.outputNode = fogged(TRIP.uHorizon, haze);   // the haze is the set's own, thinned by how much of it the thing takes
  return shineNode(m);
}

/** Light you can see through. mode 0: a beam fading along v. 1: an aurora. 2: a glass bubble. 3: a whirl of fire. 4: a soft sheet of spray.
 *  The GLSL is veil() in wonders/kit.js. */
export function veil(mode, { hue = 0, power = 1 } = {}) {
  const m = new MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: 2, blending: mode === 2 ? THREE.NormalBlending : THREE.AdditiveBlending, fog: false });
  const vU = varying(uv(), 'vU'), vN = varying(normalWorld, 'vN'), vV = varying(normalize(cameraPosition.sub(positionWorld)), 'vV'), vFar = varying(length(cameraPosition.sub(positionWorld)), 'vFar');
  const hueU = uniform(hue, 'float'), powU = uniform(power, 'float');
  // An aurora waves and a whirl of fire leans, as the GLSL's vertex stage has it.
  const g = positionGeometry, t = TRIP.uTime, a = t.mul(0.5).add(g.y.mul(0.05));
  if (mode === 1) m.positionNode = g.add(vec3(sin(uv().x.mul(9).add(t.mul(0.22))), 0, cos(uv().x.mul(7).sub(t.mul(0.18)))).mul(14).mul(uv().y.add(0.4)));
  if (mode === 3) m.positionNode = g.add(vec3(sin(a), 0, cos(a.mul(0.8))).mul(g.y).mul(0.10));
  m.colorNode = Fn((builder) => {
    const L = lookIn(builder), ink5 = inkWith(L), c = ink5(hueU.add(TRIP.uTime.mul(0.01))).toVar(), a = float(1).toVar(), f = abs(dot(normalize(vN), normalize(vV)));
    If(mode === 0 || false, () => { a.assign(float(1).sub(vU.y).pow(1.4).mul(smoothstep(0, 0.75, f)).mul(0.5)); });
    If(mode === 1, () => { const no = fbm(vec2(vU.x.mul(13), TRIP.uTime.mul(0.05))), r = noise(vec2(vU.x.mul(70), TRIP.uTime.mul(0.25))).mul(0.45).add(0.55); a.assign(smoothstep(0, 0.12, vU.y).mul(float(1).sub(vU.y).pow(1.6)).mul(smoothstep(0.28, 0.62, no)).mul(r).mul(smoothstep(0, 0.1, vU.x)).mul(smoothstep(1, 0.9, vU.x)).mul(0.95)); c.assign(mix(ink5(hueU.add(0.05)), ink5(hueU.add(0.45)), smoothstep(0.05, 0.7, vU.y.add(no.mul(0.2))))); })
      .ElseIf(mode === 2, () => { const r = float(1).sub(f).pow(2.4); c.assign(mix(vec3(0.80, 0.92, 1), ink5(hueU.add(vU.y.mul(0.5))), 0.35)); a.assign(r.mul(0.75).add(0.07)); })
      .ElseIf(mode === 3, () => { const no = fbm(vec2(vU.x.mul(6).add(vU.y.mul(5)).sub(TRIP.uTime.mul(0.55)), vU.y.mul(4).sub(TRIP.uTime.mul(0.35)))); a.assign(smoothstep(0.36, 0.62, no).mul(smoothstep(0, 0.05, vU.y)).mul(smoothstep(1, 0.55, vU.y)).mul(smoothstep(0.05, 0.8, f)).mul(0.75)); c.assign(blaze(no.mul(0.62).add(0.30), L)); })
      .ElseIf(mode === 4, () => { const no = noise(vec2(vU.x.mul(9), vU.y.mul(5).add(TRIP.uTime.mul(0.8)))); a.assign(smoothstep(0.25, 0.75, no).mul(float(1).sub(vU.y).pow(1.5)).mul(smoothstep(0.05, 0.9, f)).mul(0.6)); c.assign(mix(vec3(0.8, 0.96, 1), ink5(hueU.add(0.5)), 0.35)); });
    If(L.style.equal(3), () => { c.assign(mix(c, vec3(dot(c, vec3(0.33))), 0.8)); });
    // A sheet the camera flies through thins out first, or it would wash over the whole picture for a blink.
    return vec4(c.mul(powU), clamp(a, 0, 1).mul(smoothstep(3, 16, vFar)));
  })();
  return m;
}

/** The portal's light: its rim, the stones that drift round it, the pane you look through and the beam that stands on the road. The GLSL is
 *  portal.js's glow(); `body` names which of the five, and uTo is the wheel of the next world's five inks. `tun` is the tunnel's own picture
 *  the pane shows (a texture and the rectangle of the screen it was drawn in), which a node material reads as a texture node. */
export function portalGlow(body, { uTo, near = null, tun = null, rect = null } = {}) {
  // near is the pane's uNear: how much of the tunnel's picture shows through. Left as null, the pane is only its swirl, as the GLSL draws
  // it while there is no picture yet. tun and rect are the render target and the screen rectangle the tunnel was drawn in.
  const m = new MeshBasicNodeMaterial({ transparent: !['rim', 'stones', 'pane'].includes(body), depthWrite: body !== 'beam', side: body === 'beam' ? 2 : 0, fog: false });
  if (body === 'beam') m.blending = AdditiveBlending;
  const to = (x) => { const s = fract(x).mul(5).toVar(), i = s.floor().toInt().toVar(), j = select(i.equal(4), int(0), i.add(1)); return mix(uTo.element(i), uTo.element(j), smoothstep(0, 1, s.fract())); };
  const vU = varying(uv(), 'vU'), vN = varying(normalWorld, 'vN'), vP = varying(positionWorld, 'vP'), vL = varying(positionGeometry, 'vL');
  const eye = normalize(cameraPosition.sub(vP));
  m.colorNode = Fn(() => {
    const at = TRIP.uTime;
    if (body === 'rim') { const a = vU.x.mul(3).add(vU.y.mul(0.5)).sub(at.mul(0.05)), r = abs(dot(normalize(vN), eye)); return vec4(to(a).mul(r.mul(0.5).add(0.75)).add(pow(float(1).sub(r), 3).mul(0.35)), 1); }
    if (body === 'stones') { const l = dot(normalize(vN), normalize(vec3(0.4, 0.8, -0.3))).max(0).mul(0.55).add(0.45); return vec4(to(vP.y.mul(0.012).add(at.mul(0.03))).mul(l).mul(1.15), 1); }
    if (body === 'pane') {
      const r = length(vL.xy).div(23), a = atan(vL.y, vL.x).div(6.2832), arm = sin(a.mul(3).add(r.mul(1.6)).sub(at.mul(0.05)).mul(6.2832)).mul(0.5).add(0.5), ring = to(r.mul(0.6).add(a.mul(2)).sub(at.mul(0.03))).mul(arm.mul(0.6).add(0.55));
      if (tun) {
        // gl_FragCoord is y-up from the bottom of the target; a node's screenCoordinate is y-down, so the screen point is turned back once.
        const q = vec2(screenCoordinate.x, screenSize.y.sub(screenCoordinate.y)).sub(rect.xy).div(rect.zw), picture = texture(tun, q.flipY()).rgb, k = near ?? float(0);
        return vec4(mix(ring, picture, k.mul(smoothstep(1, 0.9, r))), 1);
      }
      return vec4(ring.mul(mix(0.45, 1, r)), 0.92);
    }
    // the beam that stands on the road, so everyone can see from far off where it is going
    const f = abs(dot(normalize(vN), eye)); return vec4(to(vU.y.mul(0.8).sub(at.mul(0.03))), pow(f, 1.6).mul(0.30).mul(pow(float(1).sub(vU.y), 1.5)));
  })();
  return m;
}

export default { wonderMaterial, veil, portalGlow, K };
