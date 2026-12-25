// Every ride of the resort: its own flamingo name, where you get on, and where its seats are at any moment. Places are in real metres from the middle of the first park: x runs east, z runs south.
import { clamp } from '../core/math.js';
import { K } from './map.js';
import { darkTrack, distAt, makeTrack, placeAt, standing, untilStop } from './tracks.js';
const TAU = Math.PI * 2, { sin, cos, max, min, abs, floor } = Math;

/** run: how it moves. track: along the rails. spin: round and round, with a rest to change birds.
 *  gates: [x, z, name of the stop]. cars: how many in a train, gap: metres between them, seats: places in a car as [side, up, along]. free: you may hop off while it moves. roof: you look out of the window, not over it. */
const TWO = [[-0.62, 0, 0], [0.62, 0, 0]], FOUR = [[-0.62, 0, 1.15], [0.62, 0, 1.15], [-0.62, 0, -0.35], [0.62, 0, -0.35]], BENCH = [[-1, 0, 0.9], [1, 0, 0.9], [-1, 0, -0.9], [1, 0, -0.9]];
export const RIDES = [
  { id: 'railroad', roof: true, name: 'Flockland Railroad', what: 'A steam train right round the park, with four stations', run: 'track', on: 'railroad', trains: 5, cars: 5, gap: 9.4, seats: BENCH, first: 1, free: true, loud: 'chug', tune: 'rail', gates: [[4, 229, 'Main Strut'], [-262, 98, 'New Orlegs Square'], [34, -293, 'Squawktown'], [285, -40, 'Tomorrowing']], o: { speed: 15, base: 0.35, bridge: 7.6, soft: 34, round: 4, stopWait: 10 } },
  { id: 'monorail', roof: true, name: 'The Pinkline Monorail', what: 'High over both parks, from Tomorrowing to Downtown Flock', run: 'track', on: 'monorail', trains: 4, cars: 5, gap: 9.6, seats: BENCH, first: 0, loud: 'hum', tune: 'mono', gates: [[213, -68, 'Tomorrowing'], [-525.6, 306, 'Downtown Flock']], o: { speed: 27, base: 9.8, soft: 20, round: 4, stopWait: 12, lean: true } },
  { id: 'streetcar', roof: true, name: 'Main Strut Streetcar', what: 'Up the street to the castle and back, behind a very patient ostrich', run: 'track', on: 'streetcar', trains: 2, cars: 1, gap: 0, seats: [...BENCH, [-1, 0, -2.6], [1, 0, -2.6]], first: 0, free: true, loud: 'clop', tune: 'street', gates: [[8, 172, 'Town Square'], [8, -16, 'Plume Plaza']], o: { speed: 5.4, base: 0.12, soft: 2, round: 5, stopWait: 9 } },
  { id: 'thunder', name: 'Big Thunderbird Mountain', what: 'A runaway mine train through the red rocks', run: 'track', on: 'thunder', trains: 5, cars: 5, gap: 3.9, seats: FOUR, first: 1, loud: 'rattle', tune: 'mine', coaster: true, gates: [[-128.2, -45.5, '']], stop: [-112, -58], o: { drop: true, up: 4.1, base: 0.8, soft: 17, hills: 1.5, lift: 8, least: 11, most: 27, stopWait: 7 } },
  { id: 'bobA', name: 'Matterbeak Bobsleds', what: 'Down the ice of the big white mountain. Something lives in there', run: 'track', on: 'bobA', trains: 6, cars: 3, gap: 3.4, seats: TWO.map(([a]) => [a * 0.9, 0, 0]), first: 0, loud: 'ice', tune: 'alps', coaster: true, gates: [[125.6, -149, 'West sled']], stop: [122, -134], o: { drop: true, up: 7.4, peak: 46, base: 0.8, soft: 18, hills: 0.9, lift: 8.5, least: 11, most: 28, stopWait: 7 } },
  { id: 'bobB', name: 'Matterbeak Bobsleds', what: 'The other track down the same mountain', run: 'track', on: 'bobB', trains: 6, cars: 3, gap: 3.4, seats: TWO.map(([a]) => [a * 0.9, 0, 0]), first: 0, loud: 'ice', tune: 'alps', coaster: true, gates: [[96, -148, 'East sled']], stop: [102, -138], o: { drop: true, up: 7.4, peak: 41, base: 0.8, soft: 18, hills: 0.9, lift: 8.5, least: 11, most: 28, stopWait: 7 } },
  { id: 'space', name: 'Mount Mingo: Lights Out', what: 'A rocket through the dark, among a few thousand stars', run: 'track', dark: [138.5, 125.5, 24, 27], trains: 5, cars: 4, gap: 3.6, seats: TWO, first: 0, loud: 'rush', tune: 'space', coaster: true, gates: [[172, 45, '']], o: { drop: true, soft: 9, lift: 9, least: 12, most: 27, stopWait: 7 } },
  { id: 'gosling', name: 'The Gosling Coaster', what: 'Small, wooden and very proud of itself', run: 'track', on: 'gosling', trains: 2, cars: 5, gap: 2.9, seats: TWO, first: 0, loud: 'rattle', tune: 'toon', coaster: true, gates: [[-40.8, -314.5, '']], stop: [-46, -339], o: { drop: true, up: 2.4, base: 1, soft: 8, lift: 6, least: 7.5, most: 17, stopWait: 7 } },
  { id: 'pier', name: 'The Stupendobeak', what: 'The longest coaster in the resort, all along the pier', run: 'track', on: 'pier', trains: 5, cars: 6, gap: 3.7, seats: FOUR, first: 0, loud: 'roar', tune: 'pier', coaster: true, gates: [[-150, 812, '']], stop: [-136, 823], o: { drop: true, up: 9.6, base: 1.6, soft: 24, hills: 2.6, lift: 14, least: 15, most: 38, acc: 13, stopWait: 8 } },
  { id: 'school', name: "Goose's Sky School", what: 'Flying lessons from somebody who never passed', run: 'track', on: 'school', trains: 5, cars: 1, gap: 0, seats: FOUR, first: 0, loud: 'rattle', tune: 'farm', coaster: true, gates: [[-349, 645.2, '']], stop: [-358, 634], o: { drop: true, up: 2.9, base: 1, soft: 7, round: 1, lift: 6, least: 7, most: 17, stopWait: 6 } },
  { id: 'circus', name: 'Puff Junior Circus Train', what: 'A tiny train that thinks it can, over the storybook hills', run: 'track', on: 'circus', trains: 2, cars: 5, gap: 4.6, seats: TWO, first: 1, free: true, loud: 'toot', tune: 'circus', gates: [[-22, -174, '']], stop: [-14, -180], o: { speed: 7.5, up: 1.1, base: 0.3, soft: 16, round: 3, stopWait: 9 } },
  { id: 'canal', name: 'Storybeak Canal Boats', what: 'A quiet boat past villages the size of your foot', run: 'track', on: 'canal', trains: 5, cars: 1, gap: 0, seats: BENCH, first: 0, free: true, loud: 'boat', tune: 'music box', boat: true, gates: [[48, -170, '']], stop: [43, -174], o: { speed: 4.6, base: -0.35, soft: 4, round: 4, stopWait: 8 } },
  { id: 'cars', name: 'Flockopia', what: 'Small cars, a real motorway and nobody with a licence', run: 'track', on: 'cars', trains: 12, cars: 1, gap: 0, seats: TWO, first: 0, free: true, loud: 'motor', tune: 'motor', gates: [[219.4, -74.6, '']], stop: [226, -60], o: { speed: 9.5, up: 1.5, base: 0.15, soft: 18, round: 3, stopWait: 5, acc: 6, slow: 7, lean: false } },
  { id: 'cups', name: 'The Mad Mingo Tea Party', what: 'Teacups on plates on a bigger plate', run: 'spin', at: [67, -152.5], r: 7.4, n: 18, seats: TWO, loud: 'whirl', tune: 'waltz', gates: [[55, -153, '']], ride: 48, rest: 10 },
  { id: 'horses', name: "King Flarthur's Carousel", what: 'Sixty painted ostriches, all of them jumpers', run: 'spin', at: [4, -142.5], r: 8.6, n: 40, seats: [[0, 0, 0]], loud: 'organ', tune: 'organ', gates: [[4, -129, '']], ride: 50, rest: 10 },
  { id: 'flyers', name: 'The Flying Eggs', what: 'Sixteen eggs that found out they could fly', run: 'spin', at: [9, -174], r: 8.5, n: 16, seats: TWO, loud: 'whirl', tune: 'circus', gates: [[21, -164, '']], ride: 46, rest: 10 },
  { id: 'rockets', name: 'Astro Flockets', what: 'A dozen rockets round the planets', run: 'spin', at: [66, 1], r: 7.6, n: 12, seats: [[0, 0, 0.6], [0, 0, -0.7]], loud: 'whirl', tune: 'space', gates: [[54, 4, '']], ride: 46, rest: 10 },
  { id: 'wheel', name: 'The Pink-A-Round', what: 'A giant wheel on the water, and half of its cabins slide', run: 'spin', at: [-295, 772.5], r: 20.5, n: 24, seats: BENCH.map(([a, b, c]) => [a * 0.75, b, c * 0.8]), loud: 'pier', tune: 'pier', gates: [[-296.7, 788.7, '']], ride: 110, rest: 0 },
  { id: 'swings', name: 'Silly Feather Swings', what: 'Chairs on chains, out over the bay', run: 'spin', at: [-339.5, 714.5], r: 9.5, n: 32, seats: [[0, 0, 0]], loud: 'whirl', tune: 'waltz', gates: [[-357, 706, '']], ride: 48, rest: 10 },
  { id: 'zephyr', name: 'The Silver Zephyr', what: 'Shiny rocket ships from the future of 1928', run: 'spin', at: [-302, 681], r: 9, n: 6, seats: [...FOUR, [-0.62, 0, 2.3], [0.62, 0, 2.3]], loud: 'whirl', tune: 'organ', gates: [[-302, 667, '']], ride: 46, rest: 10 },
  { id: 'critters', name: 'The Critter-Go-Round', what: 'Armadillos, rabbits and one skunk, all with saddles', run: 'spin', at: [-201.5, 838.5], r: 8, n: 32, seats: [[0, 0, 0]], loud: 'organ', tune: 'farm', gates: [[-214, 830, '']], ride: 48, rest: 10 },
  { id: 'whirl', name: 'The Mood Swing', what: 'Round and round, with feelings', run: 'spin', at: [-359, 761.5], r: 7.4, n: 8, seats: TWO, loud: 'whirl', tune: 'waltz', gates: [[-346, 762, '']], ride: 44, rest: 10 },
];
export const RIDE = Object.fromEntries(RIDES.map((r, i) => [r.id, Object.assign(r, { i })]));

/** Lays the tracks. Returns id -> track. */
export function layTracks(M) {
  const T = {}; for (const R of RIDES) if (R.run === 'track') {
    const w = R.o.stopWait, near = R.stop ? [R.stop] : R.gates, dark = R.dark ? darkTrack(R.dark[0] * K, R.dark[1] * K, R.dark[2] * K, R.dark[3] * K) : null, raw = dark?.raw ?? M.tracks[R.on];
    const t = (T[R.id] = makeTrack(raw, { ...R.o, ...(dark ? { y: dark.y } : {}), stops: dark ? [{ x: raw.P[4][0] / K, z: raw.P[4][1] / K, wait: w }] : near.map(([x, z], g) => ({ x, z, wait: w, g })) })); t.stops.forEach((s) => { s.g ??= 0; }); t.each = t.lap / R.trains;
  } return T;
}
/** Which part of its round a spinning ride is in: 0..1 for how fast it goes, the angle it has turned, and how long it still rests. */
export function turnOf(R, time) {
  if (!R.rest) return { go: 1, a: (time / R.ride) * TAU, rest: 0, u: 0.5 }; const T = R.ride + R.rest, n = floor(time / T), t = time - n * T, u = (t - R.rest) / R.ride; if (t < R.rest) return { go: 0, a: 0, rest: R.rest - t, u: 0 };
  const e = 0.14, turns = 9, v = 1 / (1 - e), s = u < e ? (v * u * u) / (2 * e) : u > 1 - e ? 1 - (v * (1 - u) ** 2) / (2 * e) : v * (u - e / 2); return { go: clamp(min(u, 1 - u) / e, 0, 1), a: s * turns * TAU, rest: 0, u };
}
const P = {}, spun = (out, x, y, z, psi, pitch = 0, bank = 0) => Object.assign(out, { x, y, z, psi, pitch, bank });
/** Where car c of vehicle v is. */
export function carAt(R, T, time, v, c = 0, out = {}) {
  if (R.run === 'track') { const t = T[R.id]; placeAt(t, distAt(t, time + v * t.each) - c * R.gap, out); return out; }
  const X = R.at[0] * K, Z = R.at[1] * K, r = R.r * K, { a, go } = turnOf(R, time), n = R.n, q = (v / n) * TAU;
  if (R.id === 'cups') { const g = floor(v / 6), m = v % 6, A = -a * 0.35 + (g / 3) * TAU, B = a * 0.75 + (m / 6) * TAU, x = X + sin(A) * r * 0.5, z = Z + cos(A) * r * 0.5; return spun(out, x + sin(B) * r * 0.36, 0.5, z + cos(B) * r * 0.36, a * 2.1 + v); }
  if (R.id === 'horses' || R.id === 'critters') { const row = v % 4, ring = r * (0.93 - row * 0.16), A = (floor(v / 4) / (n / 4)) * TAU + row * 0.16 - a * 0.6; return spun(out, X + sin(A) * ring, 0.95 + go * 0.75 * (0.5 + 0.5 * sin(a * 3 + v * 2.4)), Z + cos(A) * ring, A - Math.PI / 2); }
  if (R.id === 'wheel') { const A = q + a, slide = v % 3 ? 1 + 0.0 : 1, inn = v % 3 ? r * (0.72 + 0.12 * sin(A * 2 + v)) : r * 0.97 * slide; return spun(out, X + sin(A) * inn, r + 6 - cos(A) * inn, Z, Math.PI / 2 * 0, 0, 0.1 * sin(time * 0.9 + v) * (v % 3 ? 1.6 : 0.6)); }
  if (R.id === 'swings') { const A = q - a * 0.8, out1 = go * 0.95, row = v % 2 ? 0 : 1.7, l = 9; return spun(out, X + sin(A) * (r * 0.72 + row + sin(out1) * l), 1.1 + (1 - cos(out1)) * l + go * 3.2, Z + cos(A) * (r * 0.72 + row + sin(out1) * l), A - Math.PI / 2, 0, out1 * 0.8); }
  if (R.id === 'zephyr') { const A = q - a * 0.55, o = go * 0.62, l = 8.5; return spun(out, X + sin(A) * (r * 0.55 + 2 + sin(o) * l), 1 + (1 - cos(o)) * l, Z + cos(A) * (r * 0.55 + 2 + sin(o) * l), A - Math.PI / 2, 0, o * 0.8); }
  if (R.id === 'whirl') { const A = q + a * 0.7, s = 0.62 + 0.38 * sin(a * 0.5 + (v % 2) * Math.PI); return spun(out, X + sin(A) * r * (0.75 + 0.25 * s), 0.9 + go * (1.4 + 1.2 * sin(a + v * 1.57)), Z + cos(A) * r * (0.75 + 0.25 * s), A + Math.PI / 2 + a * 1.1); }
  const A = q - a * (R.id === 'rockets' ? 0.62 : 0.55), y = 1.1 + go * (R.id === 'rockets' ? 5.6 : 4.6) * (0.55 + 0.45 * sin(a * 0.45 + v * 1.3)); return spun(out, X + sin(A) * r * (1 - 0.012 * y), y, Z + cos(A) * r * (1 - 0.012 * y), A - Math.PI / 2, 0, 0.14 * go);
}
/** Every seat of a ride, in order: [vehicle, car, place]. */
export const seatsOf = (R) => (R.list ??= Array.from({ length: R.run === 'track' ? R.trains : R.n }, (_, v) => Array.from({ length: R.run === 'track' ? R.cars - R.first : 1 }, (_, c) => R.seats.map((s) => [v, c + (R.first ?? 0), s])).flat()).flat());
/** Where a seat is: out gets x, y, z, psi, pitch and bank. */
export function seatAt(R, T, time, n, out = {}) {
  const [v, c, [sx, sy, sz]] = seatsOf(R)[n]; carAt(R, T, time, v, c, P); const s = sin(P.psi), k = cos(P.psi), cb = cos(P.bank), sb = sin(P.bank), cp = cos(P.pitch), sp = sin(P.pitch), side = sx * cb - sy * sb, up = sx * sb + sy * cb, along = sz * cp - up * sp, high = sz * sp + up * cp;
  out.x = P.x - side * k + along * s; out.z = P.z + side * s + along * k; out.y = P.y + high; out.psi = P.psi; out.pitch = P.pitch; out.bank = P.bank; return out;
}
/** Can you get on at gate g now? The vehicles that stand there, or all of them on a ride that rests. */
export function boarding(R, T, time, g) { if (R.run === 'spin') { const t = turnOf(R, time); return !R.rest || t.rest > 0.4 ? 'all' : null; } const t = T[R.id], L = []; for (let v = 0; v < R.trains; v++) { const s = standing(t, time + v * t.each); if (s?.g === g) L.push(v); } return L.length ? L : null; }
/** Seconds until something comes to gate g. */
export function waitFor(R, T, time, g) { if (R.run === 'spin') { if (!R.rest || turnOf(R, time).rest > 0.4) return 0; const L = R.ride + R.rest; return L - (time % L); } const t = T[R.id], s = t.stops.find((q) => q.g === g); let w = Infinity; for (let v = 0; v < R.trains; v++) w = min(w, untilStop(t, time + v * t.each, s)); return w; }
void max; void abs;
