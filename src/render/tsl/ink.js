// The 1970s look in TSL: the same ink wheel, noise and patterns the GLSL in psychedelia.js draws, written as nodes so a WebGPU renderer can
// draw them. Phase 2 of the WebGPU migration. The GLSL strings stay beside these until every art style has been compared side by side; the
// rules are the same in both: colours drift and never flash, patterns fade before they can shimmer, and the road stays the calmest thing.
// Nothing here knows about the game's rules, and nothing draws by itself: every function returns a node the material can use.
// Style numbers are the same as styles.js: 0 liquid light, 1 black light, 2 rock poster, 3 op art, 4 stained glass, 5 outer space, 6 inferno,
// 7 war comic, 8 to 19 in skins.js and skins2.js.
import { Fn, If, Loop, Discard, float, int, vec2, vec3, vec4, mix, smoothstep, step, clamp, floor, fract, abs, min, max, pow, sin, cos, atan, length, dot, select, uniform, uniformArray, fwidth, cameraPosition, screenCoordinate } from 'three/tsl';
import * as THREE from 'three';

/** The numbers every TSL material reads by default: one TRIP object repainted by setLook(TSL_LOOK), so one style switch repaints the whole
 *  game. The GLSL world keeps plain uniforms in psychedelia.js's TRIP; the node world keeps one node per value, and a material that must stay
 *  in one world's colours (a split-screen pane can show another world) builds its own copy with lookOf()/lookNode(). */
export const TRIP = {
  uTime: uniform(0, 'float'), uTrip: uniform(1, 'float'), uSkyDim: uniform(0.86, 'float'), uStyle: uniform(0, 'int'), uGray: uniform(0, 'float'),
  uSnow: uniform(0, 'float'), uFine: uniform(1, 'float'),
  uInk: uniformArray(['#ff6b00', '#ff1a85', '#6b17d1', '#00b8ad', '#ffc70d'].map((h) => new THREE.Color(h)), 'color'),
  uHorizon: uniform(new THREE.Color('#ff805c'), 'color'), uRoadA: uniform(new THREE.Color('#2b124f'), 'color'), uRoadB: uniform(new THREE.Color('#1a1a57'), 'color'),
};
/** Point sizes are in screen pixels, so they shrink with the pane being drawn. */
export const PANE = uniform(1, 'float');
/** The five-colour ink wheel, from the same uniform array the GLSL reads. Not named `ink` here: a material sets its own `ink` function. */
export const inks = TRIP.uInk;
/** A fresh set of the same uniforms, for a material that has to keep one world's colours while another pane paints over TRIP. */
export const lookOf = () => ({
  style: uniform(TRIP.uStyle.value, 'int'), snow: uniform(TRIP.uSnow.value, 'float'), skyDim: uniform(TRIP.uSkyDim.value, 'float'),
  ink: uniformArray(TRIP.uInk.array.map((c) => c.clone()), 'color'), horizon: uniform(TRIP.uHorizon.value.clone(), 'color'),
  roadA: uniform(TRIP.uRoadA.value.clone(), 'color'), roadB: uniform(TRIP.uRoadB.value.clone(), 'color'),
});
/** Point one set of uniforms at what styles.js lookOf() worked out. Takes effect on the next frame; nothing is recompiled. */
export function paint(L, l, snow = L.snow.value) {
  L.snow.value = snow; L.style.value = l.index; L.ink.array = l.ink.map((c) => new THREE.Color(c)); L.horizon.value = new THREE.Color(l.horizon);
  L.skyDim.value = l.skyDim; L.roadA.value = new THREE.Color(l.road[0]); L.roadB.value = new THREE.Color(l.road[1]);
}
/** Repaint the shared colours, for the whole game at once. */
export const setLook = (l, snow) => paint(TSL_LOOK, l, snow);
export const TSL_LOOK = { style: TRIP.uStyle, snow: TRIP.uSnow, skyDim: TRIP.uSkyDim, ink: TRIP.uInk, horizon: TRIP.uHorizon, roadA: TRIP.uRoadA, roadB: TRIP.uRoadB };
/** The style clock, kept in step with the frame by psychedelia.js's advanceTrip(), so the node patterns drift at exactly the speed the
 *  GLSL ones do. One number, one speed: nothing can show the trip at two rates. */
export function advanceTrip(dt, level) { TRIP.uTrip.value += (level - TRIP.uTrip.value) * Math.min(1, dt * 3); TRIP.uTime.value += dt * (0.25 + 0.75 * TRIP.uTrip.value); }

/** The look a scene is drawn in. A pane may show another world than the one before it, and every pane sets its look before it draws; a node
 *  material built for a scene reads that scene's colours, so one world's inks can never be painted into another world's pane. A material
 *  that is not in a scene (the probe, a test) falls back to the shared colours. */
const sceneLook = new WeakMap();
export const bindLook = (scene, L) => sceneLook.set(scene, L);
export const lookIn = (builder) => { const scene = builder?.scene, L = scene && sceneLook.get(scene); if (!L) return TSL_LOOK; L.snow.value = TRIP.uSnow.value; return L; };   // snow is the season, the same in every pane

/** `lin()` in the GLSL: a colour taken to the same working space the rest of the game uses. */
export const lin = (c) => vec3(c).pow(vec3(2.2));
/** ink(): five-colour wheel, the active biome's colours, drifting smoothly from one to the next. */
export const ink = Fn(([t]) => {
  const s = fract(t).mul(5).toVar(), i = s.floor().toInt().toVar(), j = select(i.equal(4), int(0), i.add(1)).toVar();
  return mix(TRIP.uInk.element(i), TRIP.uInk.element(j), smoothstep(0.15, 0.85, s.fract()));
});
/** The same wheel over one set of colours, for a material built around lookOf(). */
export const inkWith = (L) => Fn(([t]) => {
  const s = fract(t).mul(5).toVar(), i = s.floor().toInt().toVar(), j = select(i.equal(4), int(0), i.add(1)).toVar();
  return mix(L.ink.element(i), L.ink.element(j), smoothstep(0.15, 0.85, s.fract()));
});
export const hash = Fn(([p]) => fract(sin(dot(p, vec2(127.1, 311.7))).mul(43758.5453)));
/** Value noise, smooth in both directions, the same lattice as the GLSL. */
export const noise = Fn(([p]) => {
  const i = floor(p), f0 = fract(p), f = f0.mul(f0).mul(vec2(3).sub(f0.mul(2)));
  const h = (a) => hash(i.add(a));
  return mix(mix(h(vec2(0, 0)), h(vec2(1, 0)), f.x), mix(h(vec2(0, 1)), h(vec2(1, 1)), f.x), f.y);
});
/** Four octaves; the rotation is written out as the GLSL's mat2(1.6,1.2,-1.2,1.6) applies it: GLSL mat2 arguments are COLUMNS, so the matrix is
 *  [[1.6,-1.2],[1.2,1.6]] and the product turns every octave the way the GLSL does. */
export const fbm = Fn(([p]) => {
  const v = p.toVar(); const s = float(0).toVar(); const a = float(0.5).toVar();
  Loop(4, () => { s.addAssign(a.mul(noise(v))); v.assign(vec2(v.x.mul(1.6).add(v.y.mul(1.2)), v.x.mul(-1.2).add(v.y.mul(1.6)))); a.mulAssign(0.5); });
  return s;
});
/** Oil on water: noise pushed around by other noise. */
export const liquid = Fn(([p, t]) => {
  const q = vec2(fbm(p.add(t.mul(0.13))), fbm(p.add(vec2(5.2, 1.3)).sub(t.mul(0.11))));
  return fbm(p.add(q.mul(3.2)).add(t.mul(0.05)));
});
/** Flower-power tile: petals inside rings. Positive inside a petal. */
export const flower = Fn(([p, petals, spin]) => { const c = fract(p).sub(0.5); return length(c).sub(float(0.27).add(cos(atan(c.y, c.x).add(spin).mul(petals)).mul(0.11))); });
/** Square wave, one cycle per unit, melted to grey before it can shimmer at a distance. */
export const bar = Fn(([x]) => { const w = fwidth(x); return mix(clamp(abs(fract(x).sub(0.5)).mul(4).sub(1).div(w.mul(4).add(1e-5)).add(0.5), 0, 1), 0.5, smoothstep(0.3, 0.8, w)); });
/** Thin line at every whole x, w wide, never thinner than a pixel but fading out instead of aliasing. */
export const wire = Fn(([x, w]) => { const a = fwidth(x), d = abs(fract(x.sub(0.5)).sub(0.5)); return float(1).sub(smoothstep(w.mul(0.5), w.mul(0.5).add(a.mul(1.2)).add(1e-5), d)).mul(float(1).sub(smoothstep(0.25, 0.7, a))); });
/** Pane of glass: x distance to the lead, y pane id, z distance from the pane's middle. Nine cells read, the two nearest kept. */
export const pane = Fn(([p]) => {
  const n = floor(p), f = fract(p), a = float(8).toVar(), b = float(8).toVar(), id = float(0).toVar();
  // Three's Loop stops before its end, and the GLSL's for(j=-1;j<=1;j++) runs to it: end 2, or only four of the nine cells are read.
  Loop({ start: -1, end: 2, type: 'int', name: 'j' }, ({ j }) => Loop({ start: -1, end: 2, type: 'int', name: 'i' }, ({ i }) => {
    const g = vec2(i, j), d = length(g.add(0.1).add(vec2(hash(n.add(g)), hash(n.add(g).add(57))).mul(0.8)).sub(f));
    If(d.lessThan(a), () => { b.assign(a); a.assign(d); id.assign(hash(n.add(g).add(11))); }).Else(() => { b.assign(min(b, d)); });
  }));
  return vec3(b.sub(a), id, a);
});
export const lead = Fn(([d, w]) => float(1).sub(smoothstep(w, w.add(fwidth(d)).add(1e-4), d)));
/** The grain a lit material has always carried, built once: the same number for the colour and for the gloss, so the two can never disagree. */
const grainNode = Fn((p, dist) => grainAt(p, dist));
export const grain = (p, dist) => grainNode(p, dist);
export const VELVET = vec3(0.006, 0.002, 0.014), PRESS = vec3(0.018, 0.004, 0.028), CHALK = vec3(0.78, 0.76, 0.7), SOOT = vec3(0.012, 0.012, 0.015);
/** Round craters on two scales: x light on the rim (-1..1), y how deep inside a bowl. */
export const craters = Fn(([p]) => {
  const v = p.toVar(), o = vec2(0).toVar();
  Loop(2, ({ i }) => {
    const n = floor(v), f = fract(v).sub(0.5), h = hash(n.add(float(i).mul(17))), r = float(0.16).add(h.mul(0.22));
    const q = f.sub(vec2(hash(n.add(3)), hash(n.add(9))).sub(0.5).mul(float(0.9).sub(r.mul(2))).mul(0.9)), d = length(q).div(r);
    const rim = smoothstep(0.55, 0.95, d).mul(smoothstep(1.35, 1, d)).mul(step(0.3, h));
    o.assign(vec2(o.x.add(rim.mul(dot(q.div(length(q).add(1e-4)), vec2(0.6, 0.8))).mul(select(i.equal(0), float(1), float(0.6)))), max(o.y, step(0.3, h).mul(smoothstep(1, 0.6, d)))));
    v.assign(v.mul(2.7).add(5.3));
  });
  return o;
});
/** Pin-sharp stars on a flat chart. */
export const stars = Fn(([p, dens]) => { const n = floor(p), o = vec2(0.2).add(vec2(hash(n.add(2)), hash(n.add(7))).mul(0.6)), h = hash(n), d = length(fract(p).sub(o)), a = fwidth(p.x).add(fwidth(p.y)); return step(float(1).sub(dens), h).mul(float(1).sub(smoothstep(float(0.03).add(fract(h.mul(91)).mul(0.05)), float(0.05).add(fract(h.mul(91)).mul(0.05)).add(a), d))); });
/** Heat to colour in the map's own inks: soot, embers, flame, white-hot. `L` keeps one world's colours; with no L it uses the shared ones. */
export const blaze = (h, L = TSL_LOOK) => {
  let c = mix(vec3(0.01, 0.004, 0.008), L.ink.element(2).mul(0.45), smoothstep(0.05, 0.3, h));
  c = mix(c, L.ink.element(0), smoothstep(0.25, 0.5, h)); c = mix(c, L.ink.element(1), smoothstep(0.45, 0.7, h)); c = mix(c, L.ink.element(3), smoothstep(0.65, 0.9, h));
  return mix(c, vec3(1, 0.96, 0.8), smoothstep(0.9, 1.15, h));
};
/** Lazy art-nouveau curls, about -2..2. */
export const curls = Fn(([p]) => { const v = p.add(vec2(sin(p.y.mul(0.8).add(TRIP.uTime.mul(0.05))), cos(p.x.mul(0.7).sub(TRIP.uTime.mul(0.04)))).mul(1.3)); return sin(v.x.add(sin(v.y.mul(0.7)).mul(1.6))).add(cos(v.y.mul(0.9).add(sin(v.x.mul(0.6)).mul(1.4)))); });
/** The grain itself: fine close to the eye, long along the way so it streams past instead of flickering, gone before it could shimmer. */
export const grainAt = Fn(([p, dist]) => { const k = TRIP.uFine.mul(float(1).sub(smoothstep(12, 48, dist))); return noise(p).mul(0.6).add(noise(p.mul(3.3).add(7)).mul(0.4)).sub(0.5).mul(k); });
/** The same grain laid on a colour, as the GLSL grain() does with c*=1.+g*.13. */
export const grained = Fn(([c, p, dist]) => vec3(c.mul(grainAt(p, dist).mul(0.13).add(1))));
/** The roughness grain leaves behind: the spot is a little glossier where the grain is light, as gGloss - gFine*.25 in the GLSL. */
export const grainedGloss = Fn(([gloss, p, dist]) => gloss.mul(TRIP.uFine).add(grainAt(p, dist).mul(0.25)));

/** The road surface patterns of styles 0 to 7, on the land, the kerbs and the barriers. k: KIND from psychedelia.js. s: distance along the
 *  road, d: across it, h: half the road's width, y: the barrier's height above the road. far: 1 near, 0 far away, so fine patterns fade
 *  before they can shimmer. base: the colour the surface starts from (the mesh's own), which a start line keeps. Returns vec4: the colour
 *  in xyz, the glow in w. */
export const coreRoad = (L, k, s, d, h, y, deep, vW, base) => {
  const style = L.style, ink5 = inkWith(L), out = { color: (base ?? deep).toVar(), glow: float(0.12).toVar() };
  const way = vec2(d, s.mul(0.2)), far = float(1).sub(smoothstep(60, 220, length(vW.sub(cameraPosition))));
  If(style.equal(0), () => {
    const c = out.color, glow = out.glow;
    If(k.equal(0), () => {   // slow ribbons running down a dark road
      const w = sin(d.mul(1.05).add(sin(s.mul(0.05)).mul(2.4)).add(sin(s.mul(0.021).add(d.mul(0.3))).mul(0.8)).sub(TRIP.uTime.mul(0.7)));
      c.assign(mix(deep, mix(deep, ink5(s.mul(0.0016).add(TRIP.uTime.mul(0.03))), 0.4), mix(0.5, smoothstep(-0.18, 0.18, w), far)));
    }).ElseIf(k.equal(1), () => {   // sand: golden contour lines
      const n = liquid(way.mul(0.05), TRIP.uTime); c.assign(mix(lin(vec3(0.93, 0.56, 0.1)), lin(vec3(0.99, 0.8, 0.28)), mix(0.5, smoothstep(0.4, 0.6, fract(n.mul(9))), far)));
    }).ElseIf(k.equal(2), () => {   // lagoon: oil on water
      const n = liquid(way.mul(0.07), TRIP.uTime.mul(2)); c.assign(mix(lin(vec3(0, 0.42, 0.62)), lin(vec3(0.25, 0.95, 0.85)), mix(0.5, smoothstep(0.35, 0.65, fract(n.mul(6).sub(TRIP.uTime.mul(0.1)))), far))); glow.assign(0.3);
    }).ElseIf(k.equal(3), () => {  // boardwalk: chunky rainbow planks
      c.assign(ink5(floor(d.mul(0.45).add(0.5)).mul(0.2).add(s.mul(0.002))).mul(0.62)); c.assign(c.mul(step(0.1, fract(s.mul(0.25))).mul(far).mul(0.14).add(0.86).add(float(1).sub(far).mul(0.14))));
    }).ElseIf(k.equal(4), () => { const v = lin(vec3(0.72, 0.86, 1)); c.assign(mix(v, ink5(noise(way.mul(0.3)).add(TRIP.uTime.mul(0.05))), 0.25)); })
    .ElseIf(k.equal(5), () => {    // run-off: paisley mud
      const p0 = vec2(d, s.mul(0.45)).mul(0.22).add(vec2(sin(vec2(d, s.mul(0.45)).mul(0.22).y.mul(2).add(TRIP.uTime.mul(0.4))), cos(vec2(d, s.mul(0.45)).mul(0.22).x.mul(2))).mul(0.35));
      const fl = flower(p0, 2, hash(floor(p0)).mul(6.28));
      c.assign(mix(lin(vec3(0.25, 0.12, 0.1)), lin(vec3(0.48, 0.26, 0.1)), mix(0.4, smoothstep(0.03, -0.03, fl).mul(0.9).add(smoothstep(0.03, 0, abs(fl.sub(0.06))).mul(0.6)), far)));
    }).ElseIf(k.equal(15), () => { const n = fbm(way.mul(0.22)); c.assign(mix(lin(vec3(0.3, 0.26, 0.29)), lin(vec3(0.5, 0.44, 0.46)), n)); c.assign(mix(c, L.ink.element(1), smoothstep(0.72, 0.8, n).mul(0.5).mul(far))); })   // ash with embers in it
    .ElseIf(k.equal(8), () => { c.assign(ink5(floor(vW.y.mul(0.7).add(s.mul(0.01))).mul(0.2).add(0.4)).mul(0.55)); })
    .ElseIf(k.equal(13), () => { const n = liquid(way.mul(0.09), float(0)); c.assign(mix(lin(vec3(0.8, 0.86, 1)), mix(vec3(1), ink5(n.mul(2)), 0.22), smoothstep(0.35, 0.65, fract(n.mul(5))))); });
  }).Else(() => {
    // Every other style redraws each surface from a dark and a light tone of its own hue.
    const road = k.equal(0).or(k.equal(3)), A = deep.toVar(), B = mix(deep, ink5(s.mul(0.0016).add(TRIP.uTime.mul(0.03))), 0.5).toVar();
    If(k.equal(1), () => { A.assign(lin(vec3(0.86, 0.48, 0.08))); B.assign(lin(vec3(1, 0.82, 0.3))); })
    .ElseIf(k.equal(2), () => { A.assign(lin(vec3(0, 0.34, 0.6))); B.assign(lin(vec3(0.25, 0.95, 0.88))); })
    .ElseIf(k.equal(3), () => { A.assign(ink5(floor(d.mul(0.5).add(0.5)).mul(0.2)).mul(0.32)); B.assign(ink5(floor(d.mul(0.5).add(0.5)).mul(0.2)).mul(0.7)); })
    .ElseIf(k.equal(4), () => { A.assign(lin(vec3(0.52, 0.76, 1))); B.assign(lin(vec3(0.88, 0.97, 1))); })
    .ElseIf(k.equal(5), () => { A.assign(lin(vec3(0.24, 0.11, 0.1))); B.assign(lin(vec3(0.55, 0.29, 0.12))); })
    .ElseIf(k.equal(8), () => { A.assign(ink5(s.mul(0.004).add(0.4)).mul(0.25)); B.assign(ink5(s.mul(0.004).add(0.4)).mul(0.6)); })
    .ElseIf(k.equal(13), () => { A.assign(lin(vec3(0.7, 0.79, 1))); B.assign(lin(vec3(0.97, 0.98, 1))); })
    .ElseIf(k.equal(15), () => { A.assign(lin(vec3(0.28, 0.24, 0.27))); B.assign(lin(vec3(0.52, 0.46, 0.48))); });
    const c = out.color, glow = out.glow, p0 = way;
    // Snow and white glass would drown the kerbs, so they are darkened as the GLSL does.
    If(style.equal(4), () => { If(k.equal(4), () => { A.assign(lin(vec3(0.13, 0.34, 0.78))); B.assign(lin(vec3(0.5, 0.78, 0.98))); }).ElseIf(k.equal(13), () => { A.assign(lin(vec3(0.58, 0.6, 0.86))); B.assign(lin(vec3(0.86, 0.84, 0.98))); }); })
    .ElseIf(k.equal(4).or(k.equal(13)), () => { A.assign(A.mul(select(style.greaterThan(7), float(0.66), float(0.52)))); B.assign(B.mul(select(style.greaterThan(7), float(0.72), float(0.56)))); });   // dazzling snow makes every passing line a flash
    const pale = k.equal(4).or(k.equal(13)).or(k.equal(1));
    If(style.equal(1), () => {   // fluorescent lines on velvet
      const x = select(road, d.mul(0.42).add(sin(s.mul(0.045)).mul(0.7)).add(sin(s.mul(0.11).add(d.mul(0.3))).mul(0.25)), curls(p0.mul(0.11)).mul(1.6));
      const w = wire(x, select(k.equal(0), float(0.07), float(0.13))), dye = select(k.equal(0), ink5(floor(x.add(0.5)).mul(0.2).add(s.mul(0.002))), select(k.equal(4).or(k.equal(13)), A.mul(vec3(0.35, 0.7, 1.2)), B));
      const cold = k.equal(4).or(k.equal(13)), body = select(k.equal(0), float(0), select(cold, float(0.12), float(0.1)));
      c.assign(mix(mix(VELVET, B, body), dye, w.mul(select(k.equal(0), float(0.55), select(cold, float(0.8), float(1))))));
      glow.assign(w.mul(select(k.equal(0), float(0.5), select(cold, float(0.4), float(1)))).add(0.25));
    }).ElseIf(style.equal(2), () => {   // flat ink, two tones and a drawn line
      const x = select(road, d.mul(0.2).add(sin(s.mul(0.032)).mul(0.9)).add(sin(s.mul(0.075).add(d.mul(0.25))).mul(0.35)), curls(p0.mul(0.1)).mul(0.9)), m = bar(x);
      c.assign(mix(A, B, select(k.equal(0), m.mul(0.8), select(pale, m.mul(0.5).add(0.25), m))));
      c.assign(mix(c, PRESS, wire(x.mul(2).add(0.5), select(k.equal(0), float(0.05), float(0.1))).mul(select(k.equal(0), float(0.5), select(pale, float(0.35), float(0.85)))))); glow.assign(0.2);
    }).ElseIf(style.equal(3), () => {   // illusions; hue survives only where grip changes
      If(k.equal(0), () => { c.assign(mix(SOOT.mul(0.7), vec3(0.045), bar(d.mul(0.34).add(sin(s.mul(0.05)).mul(1.1).mul(cos(d.mul(0.12)).mul(0.5).add(0.5)))))); })
      .ElseIf(k.equal(3), () => { c.assign(mix(SOOT, L.ink.element(1).mul(0.55), bar(d.mul(0.25).add(sin(s.mul(0.05)).mul(0.6))))); })
      .ElseIf(k.equal(5).or(k.equal(8)), () => { c.assign(mix(SOOT, select(k.equal(5), B.mul(1.3), CHALK), bar(d.add(select(k.equal(8), vW.y, float(0))).mul(0.3).add(sin(s.mul(0.09)).mul(0.9))))); })
      .Else(() => { const q = p0.mul(0.12).add(sin(p0.mul(0.12).yx.mul(1.3).add(TRIP.uTime.mul(0.1))).mul(0.5)); const m = bar(q.x.add(sin(q.y.mul(3)).mul(0.4))); c.assign(mix(select(k.equal(1), B.mul(0.45), A), select(k.equal(1), B, select(k.equal(2), CHALK.mul(1.15), B.mul(1.05))), m)); });
      glow.assign(0.06);
    }).ElseIf(style.equal(5), () => {   // moon rock; the road is a strip of deep sky with stardust in it
      If(k.equal(0), () => { const n = fbm(vec2(d.mul(0.16).add(sin(s.mul(0.02)).mul(0.6)), s.mul(0.018))); c.assign(mix(lin(vec3(0.035, 0.03, 0.11)), ink5(n.mul(1.6).add(s.mul(0.001))), smoothstep(0.45, 0.8, n).mul(0.22).add(0.06))); c.addAssign(stars(vec2(d.mul(0.9), s.mul(0.35)), 0.22).mul(far).mul(0.5)); glow.assign(0.35); c.addAssign(ink5(s.mul(0.0016)).mul(wire(d.mul(0.2), 0.02)).mul(0.25)); })
      .ElseIf(k.equal(3), () => { c.assign(mix(A, B, sin(d.mul(0.6).add(sin(s.mul(0.05)).mul(0.5))).mul(0.5).add(0.5)).mul(0.8)); glow.assign(0.2); })
      .ElseIf(k.equal(2), () => { const n = liquid(p0.mul(0.05), TRIP.uTime.mul(1.5)); c.assign(mix(A.mul(0.5), B, smoothstep(0.35, 0.75, n))); c.addAssign(stars(p0.mul(0.5), 0.2).mul(far).mul(0.6)); glow.assign(0.4); })
      .Else(() => { const q = craters(p0.mul(0.1)).mul(mix(0.3, 1, far)); c.assign(mix(B, A, q.y.mul(0.5).add(0.35)).mul(q.x.mul(0.45).add(1))); glow.assign(0.1); });
    }).ElseIf(style.equal(6), () => {   // charred ground split by glowing cracks, hot-rod flames licking in from the road's edges
      const q = pane(select(road, vec2(d.mul(0.2), s.mul(0.04)), p0.mul(0.13))), hot = sin(TRIP.uTime.mul(0.6).add(q.y.mul(30))).mul(0.45).add(0.55).mul(far);
      If(road, () => {
        c.assign(mix(select(k.equal(0), deep.mul(1.25), A), B.mul(0.8), fbm(vec2(d.mul(0.5), s.mul(0.06))).mul(0.22)));
        c.assign(mix(c, blaze(0.62, L), lead(q.x, 0.022).mul(hot).mul(0.6))); glow.assign(lead(q.x, 0.022).mul(hot).mul(0.5).add(0.16));
        const e = h.sub(abs(d)), side = select(d.lessThan(0), float(0), float(2.1)), tip = pow(sin(s.mul(0.11).add(side)).mul(0.5).add(0.5), 2).mul(2.2).add(0.7).add(sin(s.mul(0.23).add(side.mul(2)).add(TRIP.uTime.mul(0.8))).mul(0.5));
        const lick = smoothstep(0.1, -0.1, e.sub(tip));
        c.assign(mix(c, blaze(float(0.98).sub(clamp(e.div(max(tip, 0.2)), 0, 1).mul(0.52)), L), lick.mul(0.8).mul(mix(0.6, 1, far)))); glow.addAssign(lick.mul(0.35));
      }).Else(() => { c.assign(mix(A.mul(0.55), B.mul(0.9), smoothstep(0.3, 0.75, fbm(p0.mul(0.25))))); If(pale.not(), () => { c.assign(mix(c, blaze(0.6, L), lead(q.x, 0.03).mul(hot).mul(0.55))); }); glow.assign(0.14); });
    }).ElseIf(style.equal(7), () => {   // flat cheap inks with brushed edges
      If(road, () => { const x = d.mul(0.16).add(sin(s.mul(0.027)).mul(0.35)).add(sin(s.mul(0.09).add(d.mul(0.5))).mul(0.12)), m = bar(x); c.assign(mix(select(k.equal(0), deep.mul(0.9), A.mul(1.1)), select(k.equal(0), mix(deep, L.ink.element(4), 0.16).mul(1.5), B.mul(0.85)), m.mul(0.75))); glow.assign(0.14); })
      .Else(() => { const n = fbm(p0.mul(0.26)), a = n.fwidth().mul(1.5).add(0.004), m = smoothstep(a.negate().add(0.5), a.add(0.5), n); c.assign(mix(A.mul(select(pale, float(0.9), float(0.8))), B, m)); c.assign(mix(c, PRESS, float(1).sub(smoothstep(0.012, a.add(0.012), abs(n.sub(0.5)))).mul(far).mul(select(pale, float(0.4), float(0.8))))); glow.assign(0.1); });
    }).Else(() => {   // leaded panes, long diamonds on the road
      const q = pane(select(road, vec2(d.mul(0.27), s.mul(0.085)), p0.mul(0.17)));
      c.assign(mix(A, B, q.y.mul(select(k.equal(0), float(0.75), float(1)))).mul(float(1.15).sub(q.z.mul(0.45))));
      c.assign(mix(c, vec3(0.004, 0.003, 0.01), lead(q.x, select(k.equal(0), float(0.035), float(0.05))).mul(mix(0.35, 1, far)).mul(select(pale, float(0.6), float(1)))));
      glow.assign(select(k.equal(0), float(0.28), float(0.1)));
    });
  });
  return vec4(out.color, out.glow);
};
/** Christmas snow on the land, in every style: c and glow are changed in place. */
export const snowed = (L, w, c, glow) => {
  const style = L.style;
  // Snow: drifts that lie still, so nothing blinks.
  If(L.snow.greaterThan(0), () => {
    const q = fbm(w.mul(0.028).add(7)), a = q.fwidth().mul(1.5).add(0.004), e = smoothstep(a.negate().add(0.53), a.add(0.53), q).mul(select(style.equal(6), float(0.55), float(0.86)));
    c.assign(mix(c, vec3(0.74, 0.82, 0.95).mul(select(style.equal(1).or(style.equal(5)), float(0.5), float(0.82))).mul(smoothstep(0.53, 0.68, q).mul(0.2).add(0.9)), e));
    glow.assign(mix(glow, 0.1, e));
  });
};
/** The land under everything: the ground patterns of styles 0 to 7, and the snow that lies still at Christmas. w: world xz, dist: distance
 *  from the eye. base: the colour to start from, if the caller has one. Returns vec4: the colour in xyz, the glow in w. */
export const coreGround = (L, w, dist, base) => {
  const style = L.style, ink5 = inkWith(L), out = { color: (base ?? vec3(0)).toVar(), glow: float(0.14).toVar() };
  const near = float(1).sub(smoothstep(90, 260, dist)), g = w.mul(0.045), c = out.color, glow = out.glow;
  If(style.equal(1), () => {   // glowing daisies and contour lines
    const x = curls(w.mul(0.022)).mul(2.2), a = wire(x, 0.05), f = flower(g, 6, TRIP.uTime.mul(0.15)), id = hash(floor(g));
    c.assign(mix(VELVET, ink5(floor(x.add(0.5)).mul(0.2).add(0.1)), a.mul(0.8)));
    const o = max(smoothstep(0.035, 0, abs(f)), smoothstep(0.03, 0, abs(length(fract(g).sub(0.5)).sub(0.09)))).mul(near).mul(step(0.35, id));
    c.assign(mix(c, ink5(id.add(TRIP.uTime.mul(0.02))), clamp(o, 0, 1))); glow.assign(a.mul(0.5).add(o.mul(1.1)).add(0.2));
  }).ElseIf(style.equal(2), () => {   // fat ribbons of flat ink
    const x = curls(w.mul(0.02)).mul(2); c.assign(ink5(floor(x).mul(0.2).add(0.1)).mul(0.72));
    c.assign(mix(c, c.mul(0.45).add(L.ink.element(4).mul(0.25)), step(0.62, fract(x))));
    c.assign(mix(c, PRESS, wire(x, 0.09))); c.assign(mix(c, PRESS, wire(x.add(0.38), 0.05))); glow.assign(0.16);
  }).ElseIf(style.equal(3), () => {   // chequerboard that swells and sinks
    const q = w.mul(0.03).add(vec2(sin(w.x.mul(0.03).mul(0.55).add(TRIP.uTime.mul(0.06))), sin(w.y.mul(0.03).mul(0.55).sub(TRIP.uTime.mul(0.05)))).mul(sin(w.yx.mul(0.03).mul(0.31)).mul(0.75)));
    const a = bar(q.x.mul(0.5)), b = bar(q.y.mul(0.5)); c.assign(mix(SOOT.mul(2), CHALK.mul(0.8), a.add(b).sub(a.mul(b).mul(2)))); glow.assign(0.05);
  }).ElseIf(style.equal(4), () => {   // fields of coloured glass
    const q = pane(w.mul(0.045)); c.assign(ink5(q.y.add(sin(TRIP.uTime.mul(0.2).add(q.y.mul(40))).mul(0.02))).mul(float(0.95).sub(q.z.mul(0.5))).mul(0.8));
    c.assign(mix(c, vec3(0.004, 0.003, 0.01), lead(q.x, 0.045))); glow.assign(0.3);
  }).ElseIf(style.equal(5), () => {   // cratered moon under coloured light
    const q = craters(w.mul(0.022)).mul(near).add(craters(w.mul(0.0045).add(3)).mul(0.9)), n = fbm(w.mul(0.006)), dust = mix(lin(vec3(0.3, 0.28, 0.42)), ink5(n.mul(1.4).add(0.05)), 0.5);
    c.assign(dust.mul(q.y.mul(-0.2).add(0.5).add(q.x.mul(0.42)).add(n.mul(0.25)))); glow.assign(0.12);
  }).ElseIf(style.equal(6), () => {   // cooled plates over a lava sea, with rivers running between them
    const q = pane(w.mul(0.034)), n = fbm(w.mul(0.0065).add(vec2(TRIP.uTime.mul(0.006), 0))), river = smoothstep(0.045, 0, abs(n.sub(0.47))), crack = lead(q.x, 0.035).mul(near).mul(sin(TRIP.uTime.mul(0.5).add(q.y.mul(30))).mul(0.4).add(0.6));
    c.assign(mix(blaze(0.02, L), L.ink.element(4).mul(0.35), q.y.mul(0.45).add(0.25))); c.assign(c.mul(fbm(w.mul(0.05)).mul(0.6).add(0.7)));
    const heat = max(river.mul(fbm(w.mul(0.03).sub(TRIP.uTime.mul(0.05))).mul(0.28).add(0.62)), crack.mul(0.66));
    c.assign(mix(c, blaze(heat, L), smoothstep(0.12, 0.45, heat))); glow.assign(heat.mul(0.95).add(0.14));
  }).ElseIf(style.equal(7), () => {   // churned fields: flat patches with a drawn edge, and shell holes
    const n = fbm(w.mul(0.011)), a = n.fwidth().mul(1.5).add(0.002);
    c.assign(mix(mix(L.ink.element(2).mul(0.62), lin(vec3(0.36, 0.25, 0.14)), 0.45), mix(L.ink.element(2), lin(vec3(0.62, 0.45, 0.24)), 0.35), smoothstep(a.negate().add(0.42), a.add(0.42), n)));
    c.assign(mix(c, mix(L.ink.element(3), L.ink.element(1), 0.3).mul(0.62), smoothstep(a.negate().add(0.6), a.add(0.6), n)));
    const edge = min(abs(n.sub(0.42)), abs(n.sub(0.6)));
    c.assign(mix(c, PRESS, float(1).sub(smoothstep(0.004, a.add(0.004), edge)).mul(0.75).mul(float(1).sub(smoothstep(150, 420, dist)))));
    const q = craters(w.mul(0.03)).mul(mix(0.25, 1, near)); c.assign(mix(c, lin(vec3(0.16, 0.1, 0.07)), q.y.mul(0.75))); c.assign(c.mul(q.x.mul(0.5).add(1))); glow.assign(0.1);
  }).Else(() => {
    const n = liquid(w.mul(0.008), TRIP.uTime.mul(0.5)), bands = fract(n.mul(7).sub(TRIP.uTime.mul(0.03)));
    c.assign(mix(ink5(floor(n.mul(7).sub(TRIP.uTime.mul(0.03))).mul(0.2).add(0.1)), ink5(floor(n.mul(7).sub(TRIP.uTime.mul(0.03))).mul(0.2).add(0.3)), smoothstep(0.86, 1, bands)).mul(0.62));
    const f = flower(w.mul(0.045), 6, TRIP.uTime.mul(0.15));
    c.assign(mix(c, ink5(hash(floor(w.mul(0.045))).add(TRIP.uTime.mul(0.02))), smoothstep(0.02, -0.02, f).mul(near).mul(0.85)));
    const q = fract(w.mul(0.045)).sub(0.5); c.assign(mix(c, lin(vec3(1, 0.93, 0.6)), smoothstep(0.11, 0.09, length(q)).mul(near)));
  });
  snowed(L, w, c, glow);
  return vec4(out.color, out.glow);
};
/** A node that is written once per build, however many places read it: a long pattern would otherwise be inlined into every use. */
export const once = (build) => Fn(build).once()();

/** The GLSL's ordered dither: one number from 0 to 1, worked out from the pixel's place on the screen (gl_FragCoord). It is steady from
 *  frame to frame, so a hole in a leaf or a beam does not crawl as the camera moves. */
export const dither = (at) => fract(fract(dot(at, vec2(0.06711056, 0.00583715))).mul(52.9829189));
/** Leave this spot out, as the GLSL's `discard` does: nothing is left standing between the camera and what the player must see. */
export const cut = (on) => If(on, () => { Discard(); });

