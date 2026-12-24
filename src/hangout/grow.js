// Everything outside the middle of a hangout: districts, each with something to do, and more of them in every hangout than in the last. Plain data and arithmetic, the same on every computer.
//   A district is a template at a place with a name. Templates write solids (as in places.js), things to do (things.js) and shiny shrimps, in their own coordinates; the kit turns them to face the middle.
export const SIZE = [80, 92, 104, 116, 128, 140, 152, 164, 176];
/** How many districts stand on which circle. */
const RINGS = [[[62, 6]], [[68, 7]], [[63, 4], [88, 5]], [[63, 5], [99, 5]], [[63, 5], [111, 6]], [[63, 5], [123, 7]], [[63, 5], [98, 4], [136, 6]], [[63, 5], [104, 6], [147, 7]], [[63, 6], [108, 7], [159, 8]]];
const LOOP = 47.5, TAU = Math.PI * 2;
/** Template and name of every district, from the entrance round. */
const NAMES = {
  pond: [['steps', 'The Long Lilies'], ['band', 'Frog Chorus'], ['tower', 'Nana\'s Giant Teapot'], ['pen', 'Runaway Ducklings'], ['bouncy', 'Daisy Field'], ['camp', 'Reed Campfire']],
  marsh: [['bowl', 'Mud Ball'], ['tower', 'The Old Water Tower'], ['dig', 'Lost Bolts'], ['maze', 'The Reed Maze'], ['fair', 'Pump Day Fair'], ['steps', 'Barrel Crossing'], ['pen', 'Loose Frogs']],
  lagoon: [['village', 'Cardboard Town'], ['tower', 'The Monster Set'], ['course', 'Chase Scene'], ['band', 'Sound Check'], ['fair', 'The Midway Set'], ['pen', 'Escaped Extras'], ['maze', 'The Prop Store'], ['bouncy', 'Stunt School'], ['camp', 'Crew Break']],
  world: [['bowl', 'Snow Cup'], ['tower', 'The Ice Spire'], ['camp', 'The Hot Springs'], ['maze', 'The Ice Maze'], ['village', 'Upper Village'], ['steps', 'Floe to Floe'], ['pen', 'Penguin Patrol'], ['course', 'Speed Skate Loop'], ['fair', 'Winter Market'], ['band', 'Bell Ringers']],
  apex: [['bouncy', 'Low Gravity'], ['tower', 'The Star Needle'], ['dig', 'Meteor Hunt'], ['band', 'Humming Stones'], ['camp', 'Star Gazers'], ['steps', 'The Floating Stairs'], ['village', 'Moon Base One'], ['pen', 'Moon Mice'], ['maze', 'Crystal Maze'], ['bowl', 'Crater Cup'], ['course', 'Orbit']],
  motel: [['fair', 'Desert Carnival'], ['tower', 'World\'s Biggest Cactus'], ['camp', 'Drive-in Movie'], ['dig', 'Dinosaur Dig'], ['bowl', 'Dust Bowl'], ['village', 'Ghost Town'], ['maze', 'The Scrap Maze'], ['pen', 'Armadillo Roundup'], ['course', 'Lap of the Lot'], ['bouncy', 'Mattress Mountain'], ['band', 'Hub Cap Chimes'], ['steps', 'Tire Hop']],
  front: [['village', 'The Quiet Village'], ['tower', 'The Bell Tower'], ['maze', 'The Trenches'], ['camp', 'Soup Kitchen'], ['dig', 'Buried Mail'], ['course', 'Dispatch Run'], ['bowl', 'Truce Match'], ['band', 'The Brass Band'], ['steps', 'Broken Bridge'], ['pen', 'Lost Pigeons'], ['fair', 'Harvest Fair'], ['bouncy', 'Parachute School'], ['village', 'Mill Street'], ['tower', 'Radio Mast'], ['maze', 'The Hedgerows']],
  city: [['village', 'Water Tank Row'], ['tower', 'The Neon Spire'], ['band', 'Rooftop Disco'], ['course', 'Skyline Dash'], ['fair', 'Night Market'], ['maze', 'Vent Maze'], ['bowl', 'Cage Football'], ['steps', 'Gap Jumps'], ['camp', 'Roof Garden'], ['bouncy', 'Laundry Lines'], ['pen', 'Pigeon Coop'], ['dig', 'Lost Property'], ['village', 'Sign Painters\' Row'], ['tower', 'The Antenna'], ['maze', 'Duct City'], ['band', 'Neon Piano'], ['steps', 'Billboard Hop'], ['camp', 'Late Noodles']],
  light: [['village', 'Harbor Street'], ['tower', 'The First Lighthouse'], ['steps', 'Mooring Posts'], ['camp', 'Smugglers\' Fire'], ['dig', 'Pirate Beach'], ['pen', 'Crab Race'], ['bowl', 'Low Tide Cup'], ['fair', 'Fish Fair'], ['maze', 'Lobster Pots'], ['band', 'Buoy Bells'], ['course', 'Coast Path'], ['bouncy', 'Sail Loft'], ['village', 'Net Makers\' Lane'], ['tower', 'The Crow\'s Nest'], ['steps', 'Wreck Hop'], ['camp', 'Whale Watchers'], ['maze', 'The Boat Yard'], ['dig', 'Mussel Bank'], ['band', 'Shell Song'], ['bowl', 'Sand Football'], ['bouncy', 'Blow Holes']],
  edge: [['fair', 'The Night Fair'], ['pen', 'Duckling Rescue'], ['bowl', 'Five-a-side'], ['band', 'The Bandstand'], ['maze', 'The Lost Corner'], ['bouncy', 'Bounce Park'], ['dig', 'The Old Harbour'], ['tower', 'The Watchtower'], ['village', 'Little Pond'], ['pen', 'Pigeon Yard'], ['band', 'Busker Steps'], ['bowl', 'Sunday League'], ['tower', 'Radio Edge'], ['fair', 'Tide Fair'], ['bouncy', 'Spring Garden'], ['dig', 'Pirate Lot'], ['maze', 'Hedge End'], ['village', 'The Mews'], ['pen', 'Crab Corner'], ['band', 'Shell Stage'], ['bowl', 'Hilltop Pitch'], ['tower', 'The Old Mast'], ['bouncy', 'Moon Springs'], ['dig', 'Buried Bus'], ['fair', 'Runway Fair']],
};
/** What runs off when somebody leaves the gate open. */
export const CRITTER = { pond: 'ducklings', marsh: 'frogs', lagoon: 'extras', world: 'penguins', apex: 'moon mice', motel: 'armadillos', front: 'pigeons', city: 'pigeons', light: 'crabs', edge: 'runaway ducklings' };
import { theCity } from './city.js';
const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** What each template builds. e: the kit below. */
const T = {
  village(e) {
    for (const [i, x] of [-8.4, 0, 8.4].entries()) for (const z of [-6.6, 6.6]) { const h = 3.8 + ((i + (z > 0 ? 1 : 0)) % 2) * 1.2; e.s('house', x, z, 2.9, 2.5, h); if (i !== 1) e.shrimp(x, h + 1, z); }
    e.s('crateb', -4.2, -6.6, 0.9, 0.9, 1.4); e.s('crateb', -4.2, -8.6, 0.9, 0.9, 2.8); e.s('crateb', 4.2, 6.6, 0.9, 0.9, 1.4); e.s('crateb', 4.2, 8.6, 0.9, 0.9, 2.8); e.shrimp(-4.2, 1, -4); e.shrimp(12.2, 1, 9);
    e.thing({ k: 'pop', label: 'Pop the balloons', at: [0, 0], secs: 34, spots: [[-8.4, 6, -6.6], [0, 7, -6.6], [8.4, 6, -6.6], [8.4, 7, 6.6], [0, 6, 6.6], [-8.4, 7, 6.6], [-11.6, 2, 0], [11.6, 2, 0]] }); e.local(3, -1.5); e.local(-5, 1.6);
  },
  tower(e) {
    e.s('landmark', 0, 0, 2.6, 0, 12.6); for (let i = 0; i < 8; i++) { const a = i * 0.9, h = 1.4 * (i + 1); e.s('plat', Math.sin(a) * 5.2, Math.cos(a) * 5.2, 1.5, 0, h, { from: h - 0.5 }); if (i % 2) e.shrimp(Math.sin(a) * 5.2, h + 1.1, Math.cos(a) * 5.2); }
    e.thing({ k: 'bell', label: 'Ring the bell', at: [0, 0], y: 12.6 }); e.thing({ k: 'zip', label: 'Ride the line down', at: [0, 1.6], y: 12.6, r: 1.1 }); e.local(-3.5, -9);
  },
  maze(e) {
    const n = 5, w = 4.2, seen = new Set(), open = new Set(), key = (a, b) => (a < b ? `${a}/${b}` : `${b}/${a}`), walk = [0]; seen.add(0); let r = e.seed; const ends = [];
    while (walk.length) { const c = walk.at(-1), x = c % n, y = Math.floor(c / n), to = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen.has(b * n + a)); if (!to.length) { const g = walk.pop(); if (!ends.length || ends.at(-1)[1]) ends.push([g, false]); continue; } if (ends.length) ends.at(-1)[1] = true; const [a, b] = to[Math.floor(rnd(r += 1.7) * to.length)], q = b * n + a; open.add(key(c, q)); seen.add(q); walk.push(q); }
    const at = (i) => (i - (n - 1) / 2) * w, H = w / 2, wall = (x, z, hx, hz) => e.s('hedge', x, z, hx, hz, 3.1);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = y * n + x; if (x < n - 1 && !open.has(key(c, c + 1))) wall(at(x) + H, at(y), 0.35, H + 0.35); if (y < n - 1 && !open.has(key(c, c + n))) wall(at(x), at(y) + H, H + 0.35, 0.35); }
    const E = (n * w) / 2; wall(0, E, E + 0.35, 0.35); wall(-E, 0, 0.35, E); wall(E, 0, 0.35, E); wall(H, -E, E - H, 0.35);   // the way in is the first corner
    const spots = ends.map(([g]) => g).filter((g, i, L) => g && L.indexOf(g) === i); const best = spots[0] ?? 24; for (const g of spots.slice(1, 5)) e.shrimp(at(g % n), 1, at(Math.floor(g / n))); e.thing({ k: 'bell', chest: 1, label: 'Open the chest', at: [at(best % n), at(Math.floor(best / n))], y: 0 }); e.local(-4, -E - 2.4);
  },
  bowl(e) {
    const g = 11.5; for (const x of [-g, g]) { for (const z of [-2.6, 2.6]) e.s('post', x, z, 0.16, 0, 2.6); e.s('hedge', x + Math.sign(x) * 1.7, 0, 0.2, 2.8, 2.2); } for (const x of [-7, 0, 7]) e.s('bench2', x, 8.6, 2.6, 0.6, 0.8);
    e.floor(0, 0, g, 7, 1); e.thing({ k: 'ball', label: '', at: [0, 0], goals: [[-g - 0.8, 0], [g + 0.8, 0]] }); e.shrimp(-g - 0.8, 1, 0); e.shrimp(g + 0.8, 1, 0); e.shrimp(0, 1.9, 8.6); e.local(-4, 10.6); e.local(5, 10.6);
  },
  course(e) {
    for (const x of [-3, 3]) e.s('post', x, -9, 0.3, 0, 5); for (let i = 0; i < 4; i++) e.s('bench2', 0, 1 + i * 1.8, 8, 0.9, 0.7 + i * 0.7); e.shrimp(-6, 3.9, 6.4); e.shrimp(6, 3.9, 6.4); e.thing({ k: 'dash', label: 'Start the run', at: [0, -9], loop: true }); e.local(-5, -5); e.local(9.6, 2);
  },
  steps(e) {
    e.water(0, 0, 11); const L = Array.from({ length: 10 }, (_, i) => { const u = i / 9; return [Math.sin(u * 5.2) * 6.4, -9.6 + u * 19.2, 0.4 + Math.sin(u * Math.PI) * 3.4]; }); for (const [i, [x, z, h]] of L.entries()) { e.s('plat', x, z, 1.25, 0, h, { from: Math.max(0, h - 0.5) }); if (i % 3 === 1) e.shrimp(x, h + 1.1, z); }
    e.thing({ k: 'dash', label: 'Cross without falling in', at: [0, -12.6], dry: 1, path: L.map(([x, z, h]) => [x, h, z]), secs: 26 }); e.shrimp(-7, 0.8, 2); e.local(-4, -13);
  },
  fair(e) {
    for (const [i, x] of [-9.5, -5].entries()) e.s('stall2', x, 6.4, 1.9, 1.3, 2.9, { i }); e.s('stand', 0, 7.4, 1, 0.9, 7.5); e.s('stall2', 9.4, -5.5, 1.9, 1.3, 2.9, { i: 2 }); e.s('wheel', 8.6, 5, 1, 1, 9);
    e.thing({ k: 'hammer', label: 'Swing the hammer', at: [0, 4.6], top: [0, 7.4] }); e.thing({ k: 'snack', label: 'Grab a snack', at: [9.4, -3.2] }); e.thing({ k: 'seat', wheel: 1, label: 'Ride the big wheel', at: [8.6, 2.2], hub: [8.6, 5, 7.2, 5.4] }); e.shrimp(-7.2, 1, 8.8); e.shrimp(11.4, 1, 8); e.local(-7, 3.4); e.local(3, 1);
  },
  camp(e) {
    e.s('fire', 0, 0, 1, 0, 0.6); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; e.s('log', Math.sin(a) * 4.4, Math.cos(a) * 4.4, 1.2, 0, 0.6); } e.s('tent', -8.6, 5.6, 2.1, 0, 3); e.s('tent', 8.6, 5.6, 2.1, 0, 3); e.s('crateb', 8.4, -5.6, 0.9, 0.9, 1.3);
    e.thing({ k: 'seat', label: 'Sit by the fire', at: [3.1, 5.4], pose: [3.1, 3.1, 0.6], face: [0, 0], r: 2 }); e.thing({ k: 'snack', label: 'Have some soup', at: [8.4, -3.6] }); e.shrimp(-8.6, 1, 8.6); e.shrimp(8.4, 2.3, -5.6); e.local(-3.1, 5.6); e.local(-5.6, -3.1);
  },
  dig(e) {
    const spots = []; for (let i = 0; i < 9; i++) { const x = ((i % 3) - 1) * 5.6 + (rnd(e.seed + i) - 0.5) * 2, z = (Math.floor(i / 3) - 1) * 5 + (rnd(e.seed + i + 0.5) - 0.5) * 1.6; spots.push([x, z]); } e.s('rockb', -11, 6, 1.6, 0, 2.2); e.s('rockb', 11, -4, 1.4, 0, 1.4); e.thing({ k: 'dig', label: 'Dig here', at: [0, 0], spots }); e.shrimp(-11, 3.2, 6); e.shrimp(11, 1, -7); e.local(0, -9.6);
  },
  band(e) {
    e.floor(0, 0, 8, 8, 1); const spots = Array.from({ length: 6 }, (_, i) => [Math.sin(i * 1.0472) * 5.4, Math.cos(i * 1.0472) * 5.4]); e.s('stand', 0, 0, 0.45, 0.45, 1.3); e.thing({ k: 'song', label: 'Play it back', at: [0, 0], r: 2, spots }); e.s('stage2', 0, 10.4, 5, 1.6, 0.8); e.shrimp(0, 1.9, 10.4); e.shrimp(-7.4, 1, -7.4); e.local(-3, 10.4); e.local(3, 10.4);
  },
  pen(e) {
    const w = 6; for (const [x, z, a, b] of [[0, w, w, 0.2], [-w, 0, 0.2, w], [w, 0, 0.2, w], [-w * 0.65, -w, w * 0.35, 0.2], [w * 0.65, -w, w * 0.35, 0.2]]) e.s('fence', x, z, a, b, 1.2); e.s('house', -9.6, 3, 1.8, 1.8, 2.8); e.s('crateb', -9.6, 0, 0.9, 0.9, 1.4); e.shrimp(-9.6, 3.9, 3); e.shrimp(4, 1, 4); e.thing({ k: 'herd', label: `Round up the ${e.critter}`, at: [0, -8], n: 6, secs: 45, home: [0, 0] }); e.local(-3, -9);
  },
  bouncy(e) {
    for (let i = 0; i < 5; i++) { const a = i * 1.2566; e.bounce(Math.sin(a) * 6.4, Math.cos(a) * 6.4, 1.8, 0.7, 15 + (i % 3) * 2.4); if (i % 2 === 0) e.shrimp(Math.sin(a) * 6.4, 5.4 + (i % 3), Math.cos(a) * 6.4); } e.s('plat', 0, 0, 1.7, 0, 5.4, { from: 4.9 }); e.thing({ k: 'bell', label: 'Ring the high bell', at: [0, 0], y: 5.4 }); e.local(-4, -10);
  },
};
/** The way it is told to the players. */
export const TOLD = { pop: 'Pop every balloon before the time is up', dash: 'Through every ring, in order', herd: 'Touch them all before the time is up', song: 'Watch the pads, then step on them in the same order', hammer: 'Press again when the bar is full', dig: 'Dig. The colder it gets, the wronger you are', bell: '', zip: '', seat: '', snack: '', ball: '' };

/** Makes the rest of the hangout P. */
export function grow(P, li) {
  P.r = SIZE[li] ?? 46; P.districts = []; P.things = []; P.shrimps = []; P.locals = []; P.floors = []; P.paths = []; P.waters ??= []; if (!NAMES[P.id]) return P;
  const names = NAMES[P.id], spots = P.city ? theCity().parks.map(([x, z], i) => ({ x, z, a: (i % 4) * (Math.PI / 2), d: Math.hypot(x, z), ring: 0 })) : []; let k = 0; if (!P.city) RINGS[li].forEach(([d, n], ring) => { for (let i = 0; i < n; i++) { const a = 0.45 + ring * 0.42 + (i / n) * TAU; spots.push({ x: Math.sin(a) * d, z: Math.cos(a) * d, a, d, ring }); } });
  spots.forEach((o, i) => {
    const [t, name] = names[i % names.length], q = (Math.round(o.a / (Math.PI / 2)) % 4 + 4) % 4, c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], w = (x, z) => [+(o.x + x * c + z * s).toFixed(2), +(o.z - x * s + z * c).toFixed(2)], D = { t, name, x: o.x, z: o.z, q, i }; P.districts.push(D);
    const e = { seed: li * 100 + i * 7 + 1, critter: CRITTER[P.id], w,
      s: (skin, x, z, hx, hz, h, opt) => P.solids.push([skin, ...w(x, z), ...(hz && q % 2 ? [hz, hx] : [hx, hz]), +h.toFixed(2), { ...opt, d: i, q }]), shrimp: (x, y, z) => { const [a, b] = w(x, z); P.shrimps.push([a, +y.toFixed(2), b]); }, local: (x, z) => { const [a, b] = w(x, z); if (!P.city && P.locals.length < 4 + li * 1.25) P.locals.push({ x: a, z: b, t, name }); }, water: (x, z, r) => P.waters.push([...w(x, z), r]), bounce: (x, z, r, h, up) => P.bounce.push([...w(x, z), r, h, up]), floor: (x, z, hx, hz, ink) => P.floors.push([...w(x, z), ...(q % 2 ? [hz, hx] : [hx, hz]), ink]),
      thing: (o2) => { const [x, z] = w(...o2.at), N = { y: null, r: 2.4, ...o2, x, z, i: P.things.length, d: i, name }; for (const f of ['spots', 'goals', 'path']) if (N[f]) N[f] = N[f].map((p) => { if (p.length === 2) return w(...p); const [a, b] = w(p[0], p[2]); return [a, p[1], b]; }); for (const f of ['top', 'face', 'home']) if (N[f]) N[f] = w(...N[f]); if (N.hub) { const [a, b] = w(N.hub[0], N.hub[1]); N.hub = [a, b, N.hub[2], N.hub[3]]; } if (N.pose) N.pose = [...w(N.pose[0], N.pose[1]), N.pose[2]]; delete N.at; P.things.push(N); } };
    T[t](e); k++;
  }); void k;
  if (P.city) return cityExtras(P);
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  spots.forEach((o, i) => { const inner = spots.filter((p) => p.ring === o.ring - 1).sort((a, b) => far(a, o) - far(b, o))[0]; const f = inner ? [inner.x, inner.z] : [(o.x / o.d) * 40, (o.z / o.d) * 40]; P.paths.push([f[0], f[1], o.x, o.z]); void i; });
  // the running loops, and where the lines from the towers come down
  let loops = 0; for (const t of P.things) {
    if (t.k === 'dash' && t.loop) { const big = loops++, R = big ? P.r - 2.6 : LOOP, a0 = Math.atan2(t.x, t.z), n = 12; t.path = Array.from({ length: n }, (_, i) => { const a = a0 + ((i + 1) / n) * TAU; return [+(Math.sin(a) * R).toFixed(1), 0, +(Math.cos(a) * R).toFixed(1)]; }); let len = 0, p = [t.x, 0, t.z]; for (const g of t.path) { len += Math.hypot(g[0] - p[0], g[2] - p[2]); p = g; } t.secs = Math.ceil(len / 10.4 + 4); }
    if (t.k === 'zip') { const D = P.districts[t.d], o = spots.map((s, i) => ({ s, i, e: far(s, D) })).filter((p) => p.i !== t.d).sort((a, b) => a.e - b.e)[1], u = 1 - 15 / o.e; t.to = [+(D.x + (o.s.x - D.x) * u).toFixed(1), +(D.z + (o.s.z - D.z) * u).toFixed(1)]; }
  }
  // what stands between the districts: trees, rocks and lamps, some with a shrimp behind them
  const onPath = (x, z) => P.paths.some(([a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2, u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * u, z - b - (d - b) * u) < 3.4; }), want = Math.round((P.r * P.r - 50 * 50) / 190); let put = 0;
  for (let i = 0; i < want * 5 && put < want; i++) { const a = rnd(i + li * 31) * TAU, d = Math.sqrt(52 * 52 + rnd(i * 1.7 + li) * ((P.r - 6) ** 2 - 52 * 52)), x = +(Math.sin(a) * d).toFixed(2), z = +(Math.cos(a) * d).toFixed(2); if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 17) || onPath(x, z) || P.solids.some((o) => Math.hypot(o[1] - x, o[2] - z) < 4.5) || P.things.some((t) => t.to && Math.hypot(t.to[0] - x, t.to[1] - z) < 4)) continue; const kind = ['treeb', 'treeb', 'rockb', 'lampb', 'treeb'][put % 5], s = 0.8 + rnd(i + 0.3) * 0.7; P.solids.push([kind, x, z, kind === 'rockb' ? 1.5 * s : 0.5, 0, kind === 'rockb' ? 1.7 * s : 6 * s, { s }]); if (put % 6 === 2) P.shrimps.push([x + 2.4, 1, z]); put++; }
  return P;
}
/** What the city adds to its parks: rides down from the towers, warm air up to the roofs, shrimps, and races through the streets. */
const RACES = [['Downtown Dash', [57, -66], [[72, -100], [72, -210], [130, -216], [144, -160], [144, -40], [100, 0], [80, -30], [72, -66]]], ['The Skyway Sprint', [-206, -279], [[-252, -288], [-180, -288, 9], [-60, -288, 9], [72, -288, 9], [180, -288, 9], [262, -288], [288, -240], [240, -216], [160, -216]]], ['Around the Bowl', [218, -132], [[249, -144], [288, -105], [327, -144], [288, -183], [249, -144], [288, -105], [327, -144], [288, -183], [249, -144]]], ['Beach Road Blast', [-436, 60], [[-432, 30], [-432, -100], [-432, -230], [-432, -360], [-432, -490], [-432, -620], [-432, -740]]], ['Runway Record', [-62, -853], [[-110, -864], [-200, -864], [-290, -864], [-380, -864], [-290, -864], [-200, -864], [-110, -864]]], ['The Grand Tour', [57, 82], [[72, 100], [144, 72], [288, 72], [432, 40], [432, -140], [432, -330], [430, -504], [330, -504], [216, -504], [144, -560], [40, -576], [-72, -576], [-144, -500], [-144, -400], [-144, -330], [-144, -160], [-100, -72], [-72, -20], [-72, 50], [-20, 72], [50, 72]]], ['Hay Corner Hop', [218, -780], [[216, -800], [260, -792], [360, -792], [430, -792], [432, -720], [380, -720], [300, -720], [216, -720], [216, -770]]], ['Dockside Dodge', [296, 10], [[320, 0], [420, 0], [432, -70], [470, -72], [504, -110], [504, -200], [470, -216], [432, -180], [432, -90], [360, -72], [360, -20]]]];
function cityExtras(P) {
  const C = theCity(); for (const T of P.things) if (T.k === 'zip') T.to = [T.x + 19, T.z + 17]; P.vents.push(...C.vents); P.shrimps.push(...C.shrimps);
  for (const [name, [x, z], path] of RACES) { const p3 = path.map(([a, b, y = 0]) => [a, y, b]); let len = 0, p = [x, 0, z]; for (const g of p3) { len += Math.hypot(g[0] - p[0], g[2] - p[2]); p = g; } P.things.push({ k: 'dash', label: `Race: ${name}`, name, x, z, y: 0, r: 2.6, wide: 8, i: P.things.length, d: -1, path: p3, secs: Math.ceil(len / 21 + 9), street: true }); }
  return P;
}
