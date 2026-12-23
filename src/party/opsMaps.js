// The places Beak Ops is played. A map is described for one side only; the other side is the same thing turned half a circle, so neither team has the better end.
//   K: things that appear on both sides. C: things in the middle, once. Both take metres; z runs from one nest to the other.
import { mapOut } from './arena.js';

const W = 0.45, RISE = 0.6, RUN = 0.95;
export class Kit {
  constructor() { this.boxes = []; this.zones = []; this.pads = []; this.posts = []; }
  /** h: height of the top. y: underside, for things that hang in the air. */
  box(x, z, hx, hz, h, kind, y = 0) { this.boxes.push({ x, z, hx, hz, h, kind, y }); return this; }
  wallX(a, b, z, h = 5, kind = 'wall', y = 0) { return this.box((a + b) / 2, z, Math.abs(b - a) / 2, W, h, kind, y); }
  wallZ(a, b, x, h = 5, kind = 'wall', y = 0) { return this.box(x, (a + b) / 2, W, Math.abs(b - a) / 2, h, kind, y); }
  /** An upper floor you can walk under. */
  deck(x, z, hx, hz, top = 4.2) { return this.box(x, z, hx, hz, top, 'deck', top - 0.4); }
  rail(x, z, hx, hz, top = 4.2) { return this.box(x, z, hx, hz, top + 1.1, 'rail', top); }
  /** Stairs that arrive at (x, z), climbing in the direction (dx, dz). */
  stairs(x, z, dx, dz, top = 4.2, w = 1.5) { const n = Math.round(top / RISE); for (let i = 0; i < n; i++) { const d = (n - i - 0.5) * RUN; this.box(x - dx * d, z - dz * d, dx ? RUN / 2 : w, dz ? RUN / 2 : w, (i + 1) * RISE, 'step'); } this.posts.push([x - dx * (n * RUN + 1.3), z - dz * (n * RUN + 1.3), 0], [x + dx * 1.2, z + dz * 1.2, top]); return this; }
  zone(x, z, hx, hz, kind) { this.zones.push({ x, z, hx, hz, kind }); return this; }
  /** A spring: up is the launch speed, dx and dz the push. */
  pad(x, z, up, dx, dz, y = 0) { this.pads.push({ x, z, y, up, dx, dz }); return this; }
}
const say = (s, text, color = '#ff7a7a') => s.birds.forEach((b) => s.say(b, text, color));

export const MAPS = {
  estate: { name: 'The Estate', blurb: 'A 1974 housing estate with a tour bus parked in the middle.', biome: 'concrete', style: 'liquid', hx: 34, hz: 46, places: { flag: [2, 27], egg: [4, 35], sites: [[-20, 18], [20, 14]], hills: [[-20, 18], [20, 24]] },
    build(K, C, r) {
      const all = [
        // The house: three ways in, and two window sills to shoot over.
        [-24, 24, 3.5, W, 5.4, 'house'], [-15.5, 24, 2.5, W, 5.4, 'house'], [-24.8, 11, 2.7, W, 5.4, 'house'], [-17.6, 11, 1.8, W, 1.7, 'sill'], [-14.4, 11, 1.4, W, 5.4, 'house'], [-27.5, 13.5, W, 2.9, 5.4, 'house'], [-27.5, 18, W, 1.6, 1.7, 'sill'], [-27.5, 22, W, 2.4, 5.4, 'house'], [-13, 13, W, 2.4, 5.4, 'house'], [-13, 21.6, W, 2.8, 5.4, 'house'], [-20.5, 18, 1.1, 1.1, 1.5, 'crate'], [-15, 22, 1.2, 1.2, 1.5, 'crate'],
        // The container yard: climb the small crate to get on top.
        [14, 13, 1.5, 4.6, 3.4, 'container'], [21.5, 19.5, 4.6, 1.5, 3.4, 'container'], [24.5, 9.5, 1.5, 4.6, 3.4, 'container'], [16.6, 9.4, 0.9, 0.9, 1.6, 'crate'], [19.5, 12.5, 1.9, 0.7, 1.7, 'bags'], [27.6, 16.6, 1, 1, 1.6, 'crate'],
        // The middle lane.
        [0, 9.5, 2.4, 0.7, 1.7, 'bags'], [6.2, 15.5, 1.5, 1.5, 3, 'crate'], [-6.5, 14.5, W, 3.2, 5, 'wall'], [3, 24, 4.4, W, 5, 'wall'], [-6.5, 23.5, 1.9, 0.7, 1.7, 'bags'], [9, 4.5, 0.7, 1.9, 1.7, 'bags'],
        // The flanks, and cover in front of each home end.
        [-14.5, 3, 1.5, 4.4, 3.4, 'container'], [-31, 4.5, 1.6, 0.7, 1.7, 'bags'], [31, 14, 1.3, 1.3, 3, 'crate'], [-24, 3.5, 1.4, 1.4, 1.6, 'crate'], [-10, 33.5, 4.4, W, 5, 'wall'], [10.5, 31.5, 4.6, 1.5, 3.4, 'container'], [-23, 33, 4.6, 1.5, 3.4, 'container'], [24, 30, 1.9, 0.7, 1.7, 'bags'], [0, 38, 4.6, 1.5, 3.4, 'container'], [-14, 40.5, 1.9, 0.7, 1.7, 'bags'], [15.5, 39.5, 4, W, 5, 'wall'], [28, 37.5, 1.3, 1.3, 1.6, 'crate'],
        ...r.pick([[[-19, 28.5, 1.9, 0.7, 1.7, 'bags']], [[3.5, 19.5, 1.2, 1.2, 1.6, 'crate']], [[29.5, 24, 1.3, 1.3, 3, 'crate']]]),
      ]; for (const b of all) K.box(...b); C.box(0, 0, 6.2, 1.5, 3.4, 'truck');
    } },
  motel: { name: 'The Pink Motel', blurb: 'Two floors of rooms on both sides of a swimming pool. The springs throw you up to the balcony.', biome: 'boardwalk', style: 'poster', hx: 36, hz: 46, places: { flag: [1, 24], egg: [-4, 33], sites: [[-20, 24], [24, 20]], hills: [[-31, 9], [21, 24]] },
    build(K, C) {
      C.zone(0, 0, 9, 5.5, 'water'); K.deck(-30.3, 0, 5.2, 14); for (const z of [14, 4.7, -4.7, -14]) K.wallX(-35.5, -27.6, z, 3.8, 'house');
      for (const [a, b, k] of [[4.7, 7.4, 1], [10.6, 14, 0], [-4.7, -1.8, 0], [1.4, 4.7, 1], [-14, -11, 1], [-7.8, -4.7, 0]]) K.wallZ(a, b, -27.6, k ? 3.8 : 1.7, k ? 'house' : 'sill');
      for (const z of [8, -8]) K.box(-33, z, 2.4, W, 7.8, 'house', 4.2).rail(-25.3, z + Math.sign(z) * 0.6, 0.12, 5.2); K.box(-32, 0, 0.7, 1.8, 5.8, 'crate', 4.2).stairs(-28.2, 14, 0, -1).stairs(-28.2, -14, 0, 1).pad(-19.5, 1, 17, -6.5, -0.6);
      for (const [x, z] of [[-13, 27], [-7.5, 27], [8.5, 29.5], [14, 29.5]]) K.box(x, z, 1.15, 2.4, 1.9, 'car'); K.box(0, 9.5, 3, 0.7, 1.7, 'planter').box(-12.5, 5, 0.7, 2.6, 1.7, 'planter').wallX(-1.5, 6, 18).wallZ(10, 16.5, 15.5).box(10, 12.5, 1.2, 1.2, 3, 'vend').box(-18, 18.5, 1.4, 1.4, 1.6, 'crate');
      K.wallX(-21, -13, 34).box(2, 36, 4.4, 1.4, 3.2, 'van').wallX(14, 21, 36).box(29, 22, 4.2, 1.4, 3.2, 'van').box(23, 29, 1.9, 0.7, 1.7, 'planter').box(31.5, 31, 1.2, 1.2, 3, 'vend').box(-31, 30, 1.9, 0.7, 1.7, 'planter');
    } },
  docks: { name: 'Shrimp Dock', blurb: 'Stacked containers under a crane bridge, with shallow water down both sides.', biome: 'salt', style: 'poster', hx: 38, hz: 48, places: { flag: [-1, 27], egg: [-11, 37], sites: [[-27, 32], [16, 21]], hills: [[-27, 32], [28, 8]] },
    build(K, C) {
      C.deck(0, 0, 8, 1.8); K.stairs(8, 0, -1, 0).rail(0, 1.7, 5.5, 0.12).box(6.6, 1.2, 0.45, 0.45, 3.8, 'pillar').zone(-34.5, 0, 3.5, 22, 'water').box(-34.3, 11, 1.9, 5, 2.4, 'boat');
      for (const [x, z, a, up] of [[-15, 9, 0, 1], [-6, 15, 1, 0], [9.5, 10, 0, 0], [18, 6, 1, 0], [23.5, 16, 0, 1], [3, 22.5, 1, 0], [-21, 20.5, 1, 0], [10.5, 31, 1, 0], [25, 34, 0, 0], [4.5, 38, 1, 0]]) { const hx = a ? 4.6 : 1.5, hz = a ? 1.5 : 4.6; K.box(x, z, hx, hz, 3.4, 'container'); if (up) K.box(x, z, hx, hz, 6.8, 'container', 3.4); }
      K.wallX(-33.5, -29.5, 27).wallX(-26, -20, 27).wallZ(27, 30.5, -20).wallZ(34, 38, -20).wallX(-33.5, -20, 38).box(-24, 34.5, 1.2, 1.2, 1.6, 'crate').box(-30.5, 31, 1.3, 1.3, 3, 'crate');
      K.box(6.4, 13, 0.9, 0.9, 1.6, 'crate').box(-10.5, 6, 0.7, 1.9, 1.7, 'bags').box(15, 15.5, 1.9, 0.7, 1.7, 'bags').box(29, 6, 1.3, 1.3, 3, 'crate').box(-9, 27, 1.9, 0.7, 1.7, 'bags').wallX(-9, -2, 33).box(17, 39, 1.9, 0.7, 1.7, 'bags').box(-12.5, 41, 1.9, 0.7, 1.7, 'bags').box(15.5, 25, 1.2, 1.2, 1.6, 'crate');
    } },
  trenches: { name: 'No Man\'s Land', blurb: 'Two trench lines, a burnt-out tank between them, and shells that do not care whose side you are on.', biome: 'war', style: 'comic', hx: 40, hz: 50, places: { flag: [-2, 22], egg: [5, 36], sites: [[-27, 22], [29, 23]], hills: [[-12, 14], [29, 23]] },
    build(K, C) {
      C.box(0, 0, 3.4, 1.8, 2.7, 'tank'); const bank = (list, z) => { for (const [a, b] of list) K.box((a + b) / 2, z, (b - a) / 2, 0.9, 2.5, 'bank'); };
      bank([[-39, -29], [-24.5, -14], [-9.5, 3], [7.5, 18], [22.5, 36]], 11); bank([[-35, -21], [-16.5, -5], [0, 12], [17, 24]], 17); bank([[-39, -24], [-19, -7], [-2, 9], [14, 28], [32, 39]], 29); bank([[-30, -14], [-9, 4], [9.5, 24]], 34.5);
      for (const x of [-26.5, -11, 14.5]) K.box(x, 14 + (x > 0 ? 1.4 : -1.2), 0.5, 1.1, 2.5, 'bank'); for (const [x, z] of [[-19, 12.4], [-3, 12.4], [12, 12.4], [28, 12.4], [-13, 30.4], [4, 30.4], [20, 30.4]]) K.box(x, z, 1.4, 0.5, 0.6, 'step');
      K.wallX(25.5, 33, 26, 3.6, 'pill').wallZ(19.5, 26, 33, 3.6, 'pill').wallX(25.5, 28, 19.5, 3.6, 'pill').wallX(30.5, 33, 19.5, 3.6, 'pill').wallZ(20, 22, 25.5, 1.7, 'pill').box(29.2, 22.7, 4.2, 3.7, 4, 'deck', 3.6);
      K.box(-6, 5.5, 1.9, 0.7, 1.7, 'bags').box(10, 5, 1.9, 0.7, 1.7, 'bags').box(21, 3, 0.7, 1.9, 1.7, 'bags').box(-17, 4, 1.9, 0.7, 1.7, 'bags').box(-30, 5, 1.6, 1.6, 1.6, 'crate').zone(13, 8.3, 6, 0.9, 'wire').zone(-19, 7.6, 5, 0.9, 'wire').zone(31, 7.5, 4.5, 0.9, 'wire');
      K.wallX(-34, -27, 39.5, 5, 'ruin').wallZ(36, 39.5, -34, 5, 'ruin').wallZ(39.5, 41, -27, 5, 'ruin').wallX(12, 19, 39.5, 5, 'ruin').box(-3, 40, 1.9, 0.7, 1.7, 'bags').box(29, 38, 1.4, 1.4, 1.6, 'crate').box(-20, 22.5, 1.4, 1.4, 1.6, 'crate').box(7, 24, 1.9, 0.7, 1.7, 'bags');
    },
    step(s) { s.shellAt ??= 24; if (s.time < s.shellAt) return; s.shellAt = s.time + s.rng.range(24, 34); say(s, 'Incoming shells!'); const x = s.rng.range(-24, 24), z = s.rng.range(-9, 9); for (let i = 0; i < 7; i++) s.strikes.push({ x: x + s.rng.range(-11, 11), z: z + s.rng.range(-6, 6), at: s.time + 2.6 + i * 0.35, by: -1 }); } },
  disco: { name: 'Studio Forty-Squawk', blurb: 'Two balconies and a catwalk over a glowing dance floor.', biome: 'boardwalk', style: 'blacklight', hx: 31, hz: 38, places: { flag: [0, 23], egg: [2, 28], sites: [[-25, 5], [13, 23]], hills: [[-25, -6], [14, 16]] },
    build(K, C) {
      C.box(0, 0, 3.2, 1.2, 1.7, 'bar'); K.deck(-26, 0, 4.4, 17).stairs(-26, 17, 0, -1).stairs(-26, -17, 0, 1).deck(0, 12.5, 21.6, 1.4); for (const z of [-15.5, -8, 0, 8, 15.5]) K.box(-22.2, z, 0.5, 0.5, 3.8, 'pillar'); for (const x of [-11, 0, 11]) K.box(x, 12.5, 0.45, 0.45, 3.8, 'pillar');
      K.rail(-21.7, 5.4, 0.12, 5).rail(-21.7, -9, 0.12, 6).rail(-8, 13.8, 7, 0.12).rail(9, 11.2, 7, 0.12).box(-28.8, -6, 1.2, 0.7, 5.8, 'booth', 4.2).box(-28.8, 8, 1.2, 0.7, 5.8, 'booth', 4.2);
      K.box(-26.5, 4, 0.7, 4, 1.7, 'bar').box(-28.8, -5, 1.6, 0.6, 1.7, 'booth').box(-28.8, -10, 1.6, 0.6, 1.7, 'booth').box(6.6, 4.6, 1.1, 1.1, 3.4, 'amp').box(-11, 5.5, 1.1, 1.1, 3.4, 'amp').box(14.5, 6.5, 1.6, 0.6, 1.7, 'booth').box(-15, 11, 0.6, 1.6, 1.7, 'booth').pad(-17, -4, 17, -6, 0);
      K.wallX(-21, -11, 23.5).wallX(-5, 4, 19).wallX(10, 20, 24).wallZ(17.5, 22, 7.5).wallZ(24, 27.5, -11).box(17, 19, 1.1, 1.1, 3.4, 'amp').box(25, 25.5, 1.6, 0.6, 1.7, 'booth').box(-3, 26.5, 1.6, 0.6, 1.7, 'booth').box(9, 30, 1.1, 1.1, 3.4, 'amp').box(-21, 30.5, 0.7, 2, 1.7, 'bar');
    } },
  moon: { name: 'Moon Nest', blurb: 'A lunar base where you weigh half as much. Jump on everything.', biome: 'salt', style: 'space', grav: 0.5, hx: 38, hz: 46, places: { flag: [2, 24], egg: [-9, 33], sites: [[-22, 10], [20, 25]], hills: [[-22, 10], [23, 12]] },
    build(K, C) {
      C.box(0, 0, 2.4, 2.4, 5.4, 'lander'); K.deck(-23, 10, 6, 5, 4.8).stairs(-23, 15, 0, -1, 4.8).wallX(-29, -25.5, 5, 4.4, 'hab').wallX(-20.5, -17, 5, 4.4, 'hab').wallZ(5, 9, -29, 4.4, 'hab').wallZ(12, 15, -29, 4.4, 'hab').wallZ(7.5, 12.5, -17, 1.7, 'hab').rail(-23, 5.2, 5.8, 0.12, 4.8).box(-20, 11, 1.1, 1.1, 6.4, 'crate', 4.8).pad(-11, 2, 17, -8.5, 5.5);
      for (const [x, z, a, b, h] of [[8, 11, 2, 1.5, 2.3], [18, 6, 1.4, 2.4, 3.4], [-8, 18, 2, 2, 3], [29, 14, 2.6, 1.3, 3.4], [-33, 2, 1.6, 1.6, 2.4], [31, 27, 1.6, 2, 3], [-3, 8.5, 1.6, 0.8, 1.7]]) K.box(x, z, a, b, h, 'rock');
      K.box(12.5, 26, 3.6, 1.3, 3.4, 'hab').box(24, 21, 1.3, 2.3, 2, 'rover').wallX(-3, 4, 29.5, 5, 'hab').box(-15, 26, 1.3, 3.6, 3.4, 'hab').box(1, 37, 4, 1.3, 3.4, 'hab').box(-21, 35, 3.2, 1.2, 3.4, 'hab').box(21, 36, 3.2, 1.2, 3.4, 'hab').box(5, 19, 1.8, 0.7, 1.7, 'rock').pad(14, 16, 16, 0, 0).box(-29, 27, 1.3, 1.3, 1.6, 'crate');
    } },
  gallery: { name: 'The Eye Gallery', blurb: 'A maze of black and white rooms. Close corners, and nowhere is safe.', biome: 'concrete', style: 'opart', hx: 28, hz: 34, places: { flag: [2, 21], egg: [-7, 24], sites: [[-21, 14], [16, 13]], hills: [[-21, 14], [16, 22]] },
    build(K, C) {
      C.box(0, 0, 1.5, 1.5, 3, 'cube'); K.wallZ(-4.5, 5, -9).wallX(-27.5, -19, 7).wallX(-14.5, -4.5, 9).wallX(0, 9, 7.5).wallX(14, 22, 9).wallZ(9, 14.5, -4.5).wallZ(7.5, 14, 9).wallX(-23, -14, 18).wallZ(18, 22.5, -9.5).wallX(-3, 5, 18).wallZ(13, 18, 14.5).wallX(14.5, 22, 18).wallZ(1, 5, -17).wallX(-4, 3, 25.5).wallX(8.5, 16, 23.5).wallX(-22, -15, 24.5);
      for (const [x, z, h] of [[-21, 12.5, 3], [5, 12.5, 1.6], [19, 13.5, 3], [-12.5, 13.5, 1.6], [-24.5, 2, 1.6], [22.5, 3.5, 3], [0.5, 21.5, 1.6], [24, 22, 1.6], [9, 28.5, 3]]) K.box(x, z, 1, 1, h, 'cube');
    } },
  cathedral: { name: 'Our Lady of the Wading Pool', blurb: 'A stained-glass cathedral with galleries over the aisles and pews to crouch behind.', biome: 'frozen', style: 'glass', hx: 29, hz: 47, places: { flag: [0, 28], egg: [0, 36], sites: [[-24, 12], [15, 27]], hills: [[-24, -10], [15, 14]] },
    build(K, C) {
      C.box(0, 0, 6.6, 6.6, 0.6, 'step').box(0, 0, 5.5, 5.5, 1.2, 'step').box(0, 0, 4.4, 4.4, 1.8, 'step').box(0, 0, 1.6, 0.8, 3.7, 'altar'); for (const z of [10, 18.5, 27, 35.5]) for (const x of [-11, 11]) K.box(x, z, 1.1, 1.1, 11, 'pillar');
      K.deck(-24.5, 0, 4, 24).stairs(-24.5, 24, 0, -1).stairs(-24.5, -24, 0, 1); for (const z of [-20, -12, -4, 4, 12, 20]) K.box(-20.8, z, 0.5, 0.5, 3.8, 'pillar'); K.rail(-20.6, 12, 0.12, 9).rail(-20.6, -12, 0.12, 9).box(-25, 9, 1.4, 0.5, 5.9, 'booth', 4.2).box(-25, -13, 1.4, 0.5, 5.9, 'booth', 4.2).pad(-15.5, 1.5, 17, -6.5, -0.6);
      for (const z of [13, 16.5, 20, 23.5]) for (const x of [-5.2, 5.2]) K.box(x, z, 3, 0.5, 1.4, 'pew'); K.box(-27, 8, 1, 1.6, 3.3, 'booth').box(-27, -9, 1, 1.6, 3.3, 'booth').box(-15.5, 14, 0.7, 2, 1.7, 'altar').box(16, 20.5, 0.7, 2, 1.7, 'altar').wallX(-8.5, -2.5, 32.5).wallX(3.5, 8.5, 32.5).box(-19, 34, 1.3, 1.3, 3, 'booth').box(20, 35.5, 3, 1.1, 3.3, 'altar').box(16, 5, 1, 1, 3, 'booth');
    } },
  foundry: { name: 'The Feather Foundry', blurb: 'Two rivers of lava. Cross by the planks, the ends or the catwalks, and do not slip.', biome: 'volcano', style: 'inferno', hx: 36, hz: 46, places: { flag: [2, 24], egg: [0, 33], sites: [[-24, 19], [17, 25]], hills: [[-27, 19], [28, 10]] },
    build(K, C) {
      C.box(0, 0, 2.6, 2.6, 3.6, 'vat'); K.zone(-18, 9, 12, 2.2, 'lava').zone(17, 12, 10, 2.2, 'lava').deck(-20, 9, 1.7, 6).stairs(-20, 15, 0, -1).stairs(-20, 3, 0, 1).rail(-18.4, 9, 0.12, 5).rail(-21.6, 9, 0.12, 5).box(-10.5, 9, 1.5, 2.6, 0.6, 'step').box(17, 12, 1.5, 2.6, 0.6, 'step').box(24.5, 12, 1.2, 2.6, 0.6, 'step');
      K.box(-1, 14, 2, 2, 3.6, 'vat').box(10.5, 6, 1.9, 1.9, 3.6, 'vat').box(-28.5, 15.5, 3.5, 0.6, 1.7, 'pipe').box(28, 7, 3.4, 0.6, 1.7, 'pipe').box(-31.5, 3, 0.6, 3, 1.7, 'pipe').wallX(-4, 5, 20).wallZ(18.5, 25, -11.5).box(17, 20, 4.6, 1.5, 3.4, 'container').box(28.5, 21, 1.3, 1.3, 3, 'crate').wallX(-31, -23, 25);
      K.box(-19.5, 32, 4.6, 1.5, 3.4, 'container').box(8.5, 30, 1.5, 4, 3.4, 'container').wallX(19, 27, 32).box(-4, 28, 1.9, 0.7, 1.7, 'pipe').box(1, 37.5, 4, 0.6, 1.7, 'pipe').box(-30, 34, 1.3, 1.3, 1.6, 'crate').box(14, 26, 1.1, 1.1, 1.6, 'crate').box(-11, 37, 1.3, 1.3, 3, 'crate');
    } },
  mangrove: { name: 'Stilt Town', blurb: 'Huts on stilts over a slow brown river. The boardwalks are quick; the water is not.', biome: 'salt', style: 'liquid', hx: 40, hz: 48, places: { flag: [2, 25], egg: [-4, 36], sites: [[-27, 22], [22, 26]], hills: [[-14, 14], [28, 16]] },
    build(K, C) {
      C.zone(0, 0, 39, 13.5, 'water').deck(0, 0, 6, 6); for (const [x, z] of [[-5, 5], [5, 5]]) K.box(x, z, 0.45, 0.45, 3.8, 'pillar'); K.stairs(6, 0, -1, 0).box(-3, 5.4, 2.4, 0.3, 7.6, 'house', 4.2).box(5.4, 3.6, 0.3, 1.6, 5.4, 'rail', 4.2).box(-1.5, 1.6, 0.9, 0.9, 5.7, 'crate', 4.2);
      K.box(-15, 5, 1.4, 11, 0.6, 'plank').box(19.5, 0, 6.6, 1.3, 0.6, 'plank').box(27, 6, 1.4, 9.5, 0.6, 'plank').box(3, 10.5, 1.4, 4.2, 0.6, 'plank'); for (const [x, z] of [[-24, 7], [-8, 10.5], [20, 8], [33, 3], [11, 17], [-32, 13], [-20, -3], [10, 7]]) K.box(x, z, 0.8, 0.8, 9, 'trunk');
      K.deck(-28, 23, 5, 4).stairs(-23, 23, -1, 0).box(-32, 20, 0.45, 0.45, 3.8, 'pillar').box(-32, 26, 0.45, 0.45, 3.8, 'pillar').box(-24, 26, 0.45, 0.45, 3.8, 'pillar').wallX(-32, -27, 19.4, 7.6, 'house', 4.2).box(-29, 23, 1, 1, 5.7, 'crate', 4.2).box(-28, 25, 1.2, 1.2, 1.6, 'crate');
      K.box(20, 17, 1.6, 4, 1.9, 'boat').box(-8, 18.5, 4, 1.6, 1.9, 'boat').wallX(4, 12, 23, 5, 'house').wallZ(23, 28, 12, 5, 'house').box(24, 28, 1.3, 1.3, 3, 'crate').box(-3, 30, 1.9, 0.7, 1.7, 'bags').wallX(-15, -8, 33, 5, 'house').box(9, 34, 4, 1.6, 1.9, 'boat').box(27, 36, 3.5, 1.3, 3.2, 'crate').box(-27, 36, 1.9, 0.7, 1.7, 'bags').box(34, 24, 0.8, 0.8, 9, 'trunk').box(18, 31, 0.8, 0.8, 9, 'trunk');
    } },
  railyard: { name: 'The Night Train', blurb: 'Parked carriages, two footbridges, and an express down the middle that stops for nobody.', biome: 'volcano', style: 'comic', hx: 42, hz: 46, places: { flag: [0, 25], egg: [6, 33], sites: [[-26, 18], [25, 25]], hills: [[-27, 14], [26, 14]] },
    build(K, C) {
      K.box(-23, 7, 7, 1.6, 4, 'carriage').box(1.5, 9, 7, 1.6, 4, 'carriage').box(25, 7, 7, 1.6, 4, 'carriage').deck(13, 0, 1.5, 13, 5.4).stairs(13, 13, 0, -1, 5.4).stairs(13, -13, 0, 1, 5.4).rail(14.4, 6.5, 0.12, 5.5, 5.4).rail(11.6, -6.5, 0.12, 5.5, 5.4).box(13, 12, 1.2, 0.35, 5, 'pillar');
      K.box(-12, 17, 13, 2.2, 1.2, 'platform').box(-12, 14.4, 13, 0.4, 0.6, 'step').box(-12, 19.6, 13, 0.4, 0.6, 'step').box(-20, 17, 0.5, 1.6, 2.9, 'bench').box(-6, 17, 0.5, 1.6, 2.9, 'bench').box(32, 17, 1.4, 1.4, 3, 'crate').box(23, 14, 1.9, 0.7, 1.7, 'bags');
      K.deck(-34, 28, 4, 4).stairs(-30, 28, -1, 0).box(-37, 31, 0.45, 0.45, 3.8, 'pillar').box(-31, 31, 0.45, 0.45, 3.8, 'pillar').box(-31, 25, 0.45, 0.45, 3.8, 'pillar').wallX(-38, -33, 24.4, 7, 'house', 4.2).wallZ(23, 30, 5).box(21, 23, 4.6, 1.5, 3.4, 'container').wallX(-16, -8, 27).box(-19, 36, 4.6, 1.5, 3.4, 'container').box(14.5, 32, 4.6, 1.5, 3.4, 'container').wallX(27, 34, 32).box(0, 38, 1.9, 0.7, 1.7, 'bags').box(-4, 32, 1.3, 1.3, 1.6, 'crate');
      K.box(39, 3.6, 0.15, 0.15, 5, 'lamp').box(39, -3.6, 0.15, 0.15, 5, 'lamp');   // the signals at the crossing
    },
    /** Every half minute or so: a horn, then forty metres of express. */
    ready(s) { s.train = { x: 999, dir: 1, warn: false, at: 22 }; s.boxes.push({ x: 999, z: 0, hx: 20, hz: 1.7, h: 4.4, y: 0, kind: 'train' }); },
    step(s, dt, K) { const T = s.train, box = s.boxes.at(-1); if (!T.warn && s.time > T.at) { T.warn = true; T.dir = s.rng.chance(0.5) ? 1 : -1; T.x = -T.dir * (s.hx + 145); say(s, 'Train! Off the tracks', '#ffd21f'); s.birds.forEach((b) => s.tell(b, 'honk', {})); } if (!T.warn) return; T.x += T.dir * 38 * dt; box.x = T.x; for (const b of s.birds) if (!b.out && Math.abs(b.z) < 2.3 && Math.abs(b.x - T.x) < 20.6 && b.y < 3.6) K.hurt(s, b, 999, b, 'train'); if (T.x * T.dir > s.hx + 60) { T.warn = false; T.x = box.x = 999; T.at = s.time + s.rng.range(24, 36); } } },
  icefort: { name: 'Snowball Fort', blurb: 'Two snow forts glare at each other over a frozen pond. Mind your footing.', biome: 'frozen', style: 'liquid', hx: 38, hz: 50, places: { flag: [-4, 19], egg: [-4, 36], sites: [[-20, 34], [15, 34]], hills: [[-25, 12], [22, 13]] },
    build(K, C) {
      C.zone(0, 0, 17, 9, 'ice').box(0, 0, 1.4, 1.4, 6, 'statue'); K.box(-19, 23, 9, 1.4, 4.2, 'deck').box(14, 23, 12, 1.4, 4.2, 'deck').stairs(-19, 24.4, 0, -1).stairs(14, 24.4, 0, -1); for (const [a, b] of [[-27, -23], [-20, -16.5], [-13.5, -10.5], [3, 7], [10, 14], [17, 21], [23.5, 26]]) K.box((a + b) / 2, 21.9, (b - a) / 2, 0.25, 5.5, 'rail', 4.2);
      for (const [x, z, a, b, h, k] of [[-7, 11, 3, 0.7, 1.7, 'bank'], [10, 12, 3, 0.7, 1.7, 'bank'], [-22, 6, 0.7, 3, 1.7, 'bank'], [22, 6, 3, 0.7, 1.7, 'bank'], [-30, 14, 2.3, 2.3, 3.3, 'igloo'], [3, 16, 2.3, 2.3, 3.3, 'igloo'], [31, 14, 1.4, 1.4, 3, 'ice'], [-15, 14.5, 1.3, 1.3, 3, 'ice'], [30, 2, 1.4, 1.4, 1.6, 'ice']]) K.box(x, z, a, b, h, k);
      K.wallX(-9, -1, 30.5, 5, 'bank').box(-28, 32, 2.3, 2.3, 3.3, 'igloo').box(25, 33, 3, 0.7, 1.7, 'bank').wallZ(30, 36, 5, 5, 'bank').box(-13, 38, 3, 0.7, 1.7, 'bank').box(12, 40, 2.3, 2.3, 3.3, 'igloo').box(-31, 41, 1.4, 1.4, 3, 'ice').box(29, 40.5, 1.4, 1.4, 1.6, 'ice');
    } },
  shoebox: { name: 'The Shoebox', blurb: 'Tiny. No nests, no plan, no mercy.', biome: 'fire', style: 'blacklight', loose: true, nests: false, most: 10, hx: 18, hz: 18, places: { flag: [2, 12], egg: [-1, 14.5], sites: [[-11, 10], [11, 9]], hills: [[-10, 3], [11, 9]] },
    build(K, C) { C.box(0, 0, 3.8, 1.5, 3.4, 'container'); K.box(-6.5, 8, 1.5, 4, 3.4, 'container').box(4.5, 8.5, 4, 1.5, 3.4, 'container').box(-12.5, 2, 1.5, 2.6, 3.4, 'container').box(8.5, 3, 1, 1, 1.6, 'crate').box(-1.5, 13.5, 1.9, 0.7, 1.7, 'bags').box(12.5, 13, 1.3, 1.3, 3, 'crate').box(-12.5, 13, 1.3, 1.3, 1.6, 'crate'); } },
};
export const MAP_IDS = Object.keys(MAPS);

/** Put a map up in a match: boxes, special ground, waypoints, and where everybody comes back. */
/** bare: leave out the waypoints and the start positions, for a map that is only a town on a bigger one. */
export function raise(s, M, r, bare = false) {
  const m = r.chance(0.5) ? 1 : -1, K = new Kit(), C = new Kit(); M.build(K, C, r); const { hx, hz } = M, both = (list, turn) => list.flatMap((q) => [turn(q, 1), turn(q, -1)]);
  s.hx = hx; s.hz = hz; s.nest = hz - 7.4; s.side = m; s.boxes = [...C.boxes.map((q) => ({ ...q, x: q.x * m })), ...both(K.boxes, (q, k) => ({ ...q, x: q.x * m * k, z: q.z * k }))];
  s.zones = [...C.zones.map((q) => ({ ...q, x: q.x * m })), ...both(K.zones, (q, k) => ({ ...q, x: q.x * m * k, z: q.z * k }))]; s.pads = both(K.pads, (q, k) => ({ ...q, x: q.x * m * k, z: q.z * k, dx: q.dx * m * k, dz: q.dz * k })); s.posts = both(K.posts, ([x, z, y], k) => [x * m * k, z * k, y]);
  if (!s.zones.length) s.zones = null; if (!s.pads.length) s.pads = null; s.tiers = s.boxes.some((b) => b.kind === 'deck' || b.kind === 'step') || !!s.zones?.some((z) => z.kind === 'lava'); M.ready?.(s); if (bare) return; mapOut(s, 7);
  const F = (p) => [p[0] * m, p[1]], P = M.places; s.places = { flag: F(P.flag), egg: F(P.egg), sites: P.sites.map(F), hills: P.hills.map(F) };
  const cols = 10, row = Array.from({ length: cols }, (_, i) => (i / (cols - 1) - 0.5) * 2 * (hx - 3)); s.spawns = [...row.flatMap((x) => [[x, hz - 4.5], [x, hz - 2]]), ...[-1, 1].flatMap((k) => [hx - 3, hx - 7].flatMap((x) => [[k * x, hz * 0.59], [k * x, hz * 0.72]]))];
}
