import * as THREE from 'three';
// One door to the node materials of Phase 2. Every scene builder asks usable() before it makes a sky, a road, a land or a piece of scenery,
// and gets the TSL version once the node code is loaded. Only ?gpu=nodes asks for it (see backend.js and index.html), so a node material is
// never handed to a renderer without the bridge, and Phase 6 is what turns the default over. Until then the ordinary game draws exactly the
// GLSL it always did.
// Nothing of the node code is imported until prepareTSL() runs: three/tsl and three/webgpu are 2.5 MB, and the ordinary boot must not pay for
// them. The colours live in ink.js; repaint() follows the GLSL setLook(), and setSceneLook() gives each scene its own set.
let mods = null, want = null;

/** Whether the game was started with the node bridge in place (?gpu=nodes). */
export const tslOn = () => typeof location !== 'undefined' && /[?&]gpu=nodes(?:&|$)/.test(location.search);
/** Whether the node materials have been loaded and can be made. */
export const tslReady = () => mods !== null;
/** For a test or a probe that wants the node path without a browser. */
export const setTSL = (v) => { want = v; };

/** Each scene's own colours, kept beside the scene so one world's inks are never painted into another pane. A weak map: a scene that is
 *  thrown away takes its colours with it, and a game that opens one world after another cannot pile them up. */
const held = new WeakMap();

/** Load the node materials, once. Called at boot for a WebGPU renderer and for ?gpu=nodes, before the first scene is built: usable() is false
 *  until it has finished, and every scene builder takes its GLSL materials while it is false, which a WebGPURenderer cannot draw. */
export async function prepareTSL() {
  if (mods) return true;
  const [sky, mats, ink, crowd, city, glow, wonder, real, sets, fx, show, warp, photo, car, trail, plumage, islands] = await Promise.all([import('./sky.js'), import('./materials.js'), import('./ink.js'), import('./crowd.js'), import('./city.js'), import('./glow.js'), import('./wonder.js'), import('./real.js'), import('./sets.js'), import('./fx.js'), import('./show.js'), import('./warp.js'), import('./photo.js'), import('./car.js'), import('./trail.js'), import('./plumage.js'), import('./islands.js')]);
  mods = { sky, mats, ink, crowd, city, glow, wonder, real, sets, fx, show, warp, photo, car, trail, plumage, islands, bits: await import('./bits.js'), tsl: await import('three/tsl') };
  if (want) ink.paint(ink.TSL_LOOK, want.look, want.snow);   // whatever the game painted while this was loading
  return true;
}

/** The sky for the look in front of the camera. Every style of skins.js and skins2.js has a sky of its own (skinsSky.js). */
export const skyFor = () => (mods ? mods.sky.makeSkyNode() : null);
export const trackNode = () => mods.mats.trackMaterialNode();
export const groundNode = () => mods.mats.groundMaterialNode();
export const flameNode = (H) => mods.mats.flameMaterialNode(H);
export const propNode = (...args) => mods.mats.propMaterialNode(...args);
/** The grounds of the two games that stand on islands: a golf hole, its sea, and the royale's hills. */
export const golfGround = (U) => mods.islands.golfGround(U);
export const golfWater = (U) => mods.islands.golfWater(U);
export const isleGround = (road, o) => mods.islands.isleGround(road, o);
/** The birds of the city: their feathers and the shadow they cast. */
export const crowdPlumage = () => mods.crowd.plumageMaterial();
export const crowdBounce = () => mods.fx.crowdBounce();
export const crowdShade = () => mods.crowd.shadeMaterial();
/** The city: its ground, its walls and its mountain, and the picture and clock the ground reads. */
export const cityGround = () => mods.city.groundMaterial();
export const cityWall = () => mods.city.wallMaterial();
export const cityMountain = () => mods.city.mountainMaterial();
/** Treetops with a hole where the camera looks through them, and where the bird of this view is. */
export const seeThrough = (o, r, w) => mods.city.seeThroughMaterial(o, r, w);
export const seeing = (p, up) => { mods.city.SEE.value.copy(p); mods.city.UP.value.copy(up); };
export const cityMaps = (cells, inks, walk, tar, edge) => { Object.assign(mods.city.MAPS, { cells, inks, walk, tar, edge }); };
export const cityTick = (seconds) => { mods.city.CLOCK.value = seconds; };
/** The shared glow of gear, shoes and hats: the material itself, and the one with moving parts that reads the game's clock. */
export const gearMaterial = () => mods.glow.glowMaterial();
export const lively = (u) => mods.glow.livelyMaterial(u?.isNode ? u : mods.ink.TRIP.uTime);
export const kitStuff = (finish, k) => mods.glow.kitStuff(finish, k);
export const plumageNode = (color, decal, opts) => mods.plumage.plumageNode(color, decal, opts);
/** A painted figure of the resort: the gear glow, with its servos, beak and lids moving on the card. */
export const figure = (at) => mods.glow.figureMaterial(at);
/** The wonders: the one material every sculpture is painted by, and the light you can see through. */
export const wonder = (haze, melt) => mods.wonder.wonderMaterial(haze, melt);
export const veil = (mode, o) => mods.wonder.veil(mode, o);
/** The portal's light, with the wheel of the next world's five inks. */
export const portal = (body, o) => mods.wonder.portalGlow(body, o);
/** A texture the game holds, read as a texture node whose texture follows the game's object: the pane's tunnel picture arrives after the
 *  portal is built, so the node must not be made from a picture that is not there yet. */
export const textured = (t) => mods.tsl.texture(t, mods.tsl.uv());
/** A texture node whose picture follows a game object like { value }: the portal's tunnel picture is assigned long after the portal is built, so
 *  the node is made from a stand-in and reads the real one on the frame it draws. */
export const texturedFollowing = (u) => { const t = mods.tsl.texture(u.value ?? new THREE.Texture(), mods.tsl.uv()); return t.onRenderUpdate((_, self) => u.value ?? self.value); };
/** A Vector4 or Vector2 the game writes as an object, read as a vec4 node that follows it (the pane's screen rectangle). */
export const vec4Of = (v) => mods.tsl.uniform(v, 'vec4');
/** A vector uniform the game writes as an object, read as a node array of five (portal.js's uTo). */
export const inkWheel = (v) => { const n = mods.tsl.uniformArray(v.value.map((c) => c.clone()), 'vec3'), up = n.update.bind(n); n.update = (frame) => { v.value.forEach((c, i) => n.array[i].copy(c)); return up(frame); }; return n; };
/** The resort's surfaces, and the stack of tile pictures they read, which ResortSession.js hands over once when the tiles are made. */
export const real = (o) => mods.real.realMaterial(o ?? {});
export const realTiles = (array) => { mods.real.TILES.array = array; };
/** A leaf card of the resort's trees: `part` true for the small things that thin out right in front of the camera. */
export const leaf = (map, o) => mods.real.leafMaterial(map, o);
/** resort/real.js's thin(), for any material (three hands a plain one's maskNode on to the node material it makes of it): guests, carts and trunks right in front of the camera let you look through them. */
export const thin = (mat) => { mat.maskNode = mods.bits.inTheWay().not(); return mat; };
export const realClock = (now, night, cast) => {
  // real.js's own clock objects, read again for every picture: real.js hands them over only once, when a material is made, so a copy would
  // leave the windows dark at night and the castle without its pictures of light.
  mods.real.setNow(clock(now)); mods.real.NIGHT.onRenderUpdate(() => night.value); for (const k in mods.real.CAST) mods.real.CAST[k].onRenderUpdate(() => cast[k].value);
};
/** The frost the resort asked for: 1 at Christmas, 0 the rest of the year. */
export const realFrost = (frost) => { mods.real.FROST.value = frost; };
/** The sky over the resort: realSky()'s twin. `now` and `night` are real.js's own clock objects, and the door points the sky's two numbers at
 *  the very objects, so the game's per-frame writes are seen by the sky as they happen. The castle's light rides on the same pair. */
export const realSky = (sun, now, night) => mods.real.skyMaterial(sun, now, night);
/** The small things of a race: the tyre smoke, the venue ground and the shadow under a car. */
export const smoke = () => mods.sets.smokeMaterial();
export const venueGround = (how, white) => mods.sets.groundMaterial(how, white);
/**
 * The depth material a bent car casts its shadow with: carModel.js's own bend, and nothing else (item 2 for the cars). */
export const carShade = (kind) => mods.bits.shadeOf(() => mods.sets.carBend(kind));
/** The cars themselves: the paint, the carbon, the glass, the number boards, the wheels' rubber and rims, and the shadow material. */
export const carPaint = (kind, sky) => mods.car.paintMaterial(kind, { sky });
export const carCarbon = (kind, sky, weave) => mods.car.carbonMaterial(kind, { sky, weave });
export const carGlass = (kind) => mods.car.glassMaterial(kind);
export const carMarks = (sheet, kind) => mods.car.marksMaterial(sheet, kind);
export const carRubber = () => mods.car.wheelRubber();
export const carRim = (kind, map) => mods.car.wheelRim(kind, map);
export const carShadeOf = (kind) => mods.car.carShadeOf(kind);
/** The war's smoke, a star in the sky, and the mark where a bomb will land. */
export const warSmoke = () => mods.sets.warSmoke();
export const starSprite = (map) => mods.sets.star(map);
export const warMark = (BOMB, uU, uId) => mods.sets.warMark(BOMB, uU, uId);
/** Points that keep their size on a WebGPURenderer (bits.js's flecks()): `at` where they stand, `more` what else each one carries. */
export const flecks = (at, more, material) => mods.bits.flecks(at, more, material);
/** new THREE.Points with a PointsMaterial, for either renderer: a WebGPURenderer would draw each dot one pixel wide. */
export const points = (geometry, look) => (usable() ? mods.fx.dots({ geometry, ...look }) : new THREE.Points(geometry, new THREE.PointsMaterial(look)));
/** The world's sparks, dust and splashes: round flecks in the colours each one carries. */
export const weather = () => mods.sets.weather();
/** The painted sky over a car: the node twin of motor/photo.js's skyMesh(). */
export const photoSky = (kind, P, sun, diceTex) => mods.sets.photoSky(kind, P, sun, diceTex);
/** The photographic surfaces of the venue (motor/photo.js's dress()), and the shade under a tyre or a body. */
export const photoSurface = (kind, o) => mods.photo.photoSurface(kind.startsWith('road-') ? 'road' : kind, o);
export const photoShade = (o) => mods.photo.carShade(o);
export const photoLeaf = (map, o) => mods.photo.photoLeaf(map, o);
/** The Christmas snowfall that follows the camera, on the set's clock. */
export const snowfall = (at, o) => mods.sets.snowfall(at, o);
/** The tyre smoke painted for the realistic look, and the rubber a drift leaves. */
export const smokePainted = (dice) => mods.fx.smokeMaterial({ painted: true, dice: dice.value ?? dice });
export const rubber = () => mods.fx.rubberMaterial();
/** A number, vector or matrix the game writes as an object, read as a node pointed at it: a uniform whose value IS that object, so one write
 *  paints both backends. */
export const uniformOf = (u, type) => mods.tsl.uniform(u.value, type).onRenderUpdate(() => u.value);
/** Rain in a box that follows the camera. t, c and v are nodes the caller keeps up to date. */
export const rain = (t, c, v) => mods.fx.rainMaterial(t, c, v);
/** The shade under a car, and the soft patch beside a tyre: kind is 'tyre', 'soft' or 'body'. */
export const carShadow = (o) => mods.fx.carShadow(o ?? {});
/** Warm air climbing the ramp, and the Isle's wall of purple weather. */
export const warmAir = (at) => mods.fx.warmMaterial(at);
export const weatherWall = (t, r) => mods.fx.weatherWall(t, r);
/** A world's own weather, as the GLSL Weather class draws it. cam is the game's own Vector3, written each frame. */
export const worldWeather = (kind, cam) => mods.fx.worldWeather(kind, cam);
/** The powder a snowball throws up. */
export const powder = () => mods.fx.powderMaterial();
/** The resort's shows: the fireworks, the fountains, the bulbs of the parade, the film on the mist and the beams. */
export const shells = (geo, t) => mods.show.shellDots(geo, t);
export const fountain = (geo, t, tJ) => mods.show.fountainDots(geo, t, tJ);
export const bulbs = (geo, t, on) => mods.show.bulbDots(geo, t, on);
export const mist = (t, on, pic) => mods.show.mistMaterial(t, on, pic);
export const beams = () => mods.show.beamMaterial();
/** The venue's own painted sky over a car race: the GLSL is motorSet.js's skyDome(). `P` is [top, low, cloud, how much cloud, sun]. */
export const venueSky = (kind, P) => mods.fx.venueSky(kind, P);
/** The tunnel between two worlds, and the black overlay that keeps everything outside its hole from showing the next world. U is warp.js's
 *  own table of {value} objects; every number and every vector in it becomes a node pointed at the very object the game writes, so one write
 *  paints both backends and neither can lag the other. */
export function tunnelNodes(U) {
  const t = mods.tsl, live = (k, type) => t.uniform(U[k].value, type).onRenderUpdate(() => U[k].value);   // read again for every picture: a plain number would stay as it was when the tunnel was built
  return { ...Object.fromEntries(['uNow', 'uRun', 'uMix', 'uStretch', 'uFade', 'uWind', 'uFlare', 'uOpen', 'uFrom_', 'uTo_'].map((k) => [k, live(k, 'float')])), uFrom: inkWheel(U.uFrom), uTo: inkWheel(U.uTo), uHole: live('uHole', 'vec3'), uInv: live('uInv', 'mat4') };
}
export const warpWall = (U) => mods.warp.wallMaterial(U);
export const warpRoad = (U) => mods.warp.roadMaterial(U);
export const warpDisc = (U) => mods.warp.discMaterial(U);
export const warpBlank = (U) => mods.warp.blankMaterial(U);
/** A bird's ribbon trail: the pattern a look chose, faded at its edge.
 *  mode is that look's number; uPow and uLen are the game's own numbers, written each frame. */
export const trail = (uPow, mode, uLen) => mods.trail.trailMaterial(uPow, mode, uLen);
/** Whether a node material can be made right now. A caller that gets false uses the GLSL one and is never left with nothing. */
export const usable = () => mods !== null;
/** The style clock, kept in step with the frame: psychedelia.js's advanceTrip() calls this, so the node patterns drift at the same speed
 *  as the GLSL ones and nothing can show the trip at two rates. */
export const advance = (dt, level) => { if (mods) mods.ink.advanceTrip(dt, level); };
/** The game's own clock as a node: the GLSL reads { value } objects like TRIP.uTime, and a node material reads a uniform that is pointed at
 *  the same number. A plain { value } is not a node, so this makes the uniform once and keeps it. */
const clocks = new WeakMap();
export function clock(u) {
  if (!mods || !u) return null;   // a set that has no such number yet (the pane's tunnel picture before there is one)
  let n = clocks.get(u);
  if (!n) { n = mods.tsl.uniform(u.value, 'float').onRenderUpdate(() => u.value); clocks.set(u, n); }   // read again for every picture, so a set that forgets syncClock() does not stand still
  // The two are the same number: the game writes the plain object, the node material reads the uniform, and neither can lag the other.
  if (n.value !== u.value) { n.value = u.value; } return n;
}
/** Copy a clock object's number into the uniform `clock()` made for it, once a frame. A set whose clock the game writes itself calls this
 *  beside the write, so the card sees the same number. */
export const syncClock = (u) => { const n = clocks.get(u); if (n) n.value = u.value; };
/** Repaint the shared node colours, whenever the game repaints the GLSL ones. Safe before the node code is loaded: the look is kept. */
export function repaint(look, snow) {
  want = { look, snow };
  if (mods) mods.ink.paint(mods.ink.TSL_LOOK, look, snow);
}
/** Tell a scene which world's colours its node materials are drawn in. Called by whoever builds the scene, with the look it paints the
 *  GLSL with, so the two can never drift apart. */
export function setSceneLook(scene, look) {
  if (!mods || !scene) return;
  let L = held.get(scene);
  if (!L) { L = mods.ink.lookOf(); held.set(scene, L); }
  mods.ink.paint(L, look); mods.ink.bindLook(scene, L);
}
/** The last style with a branch of its own in the core node shaders. skins.js and skinsSky.js draw 8 to 19, so every style has a twin. */
export const LAST_CORE = 7;
export const skyKnown = () => true;

export default { tslOn, tslReady, setTSL, prepareTSL, skyFor, trackNode, groundNode, propNode, usable, repaint, setSceneLook, advance };
