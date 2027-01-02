// Everything outside the middle of a hangout: districts, each with something to do, and more of them in every hangout than in the last. Plain data and arithmetic, the same on every computer.
//   A district is a template at a place with a name. Templates write solids (as in places.js), things to do (things.js) and shiny shrimps, in their own coordinates; the kit turns them to face the middle.
import { EDGE, PITCH } from './cityGrid.js';
import { SIZE, WORLDS } from './worlds.js';
export { SIZE };
import { LAYOUT, WAS } from './fresh.js';
import { FUN } from './fun.js';
import { BEDS, BUILD, HOUSES, PADS, SITES } from './plans.js';
const LOOP = 47.5, TAU = Math.PI * 2;
/** Template and name of every district, from the entrance round. */
const NAMES = {
  pond: [['steps', 'The Long Lilies'], ['firefly', 'The Firefly Jar'], ['tea', 'Nana\'s Tea Party'], ['pen', 'Runaway Ducklings'], ['regatta', 'The Leaf Regatta'], ['rope', 'The Reed Rope']],
  marsh: [['bowl', 'Mud Ball'], ['valves', 'Pressure Point'], ['dig', 'Lost Bolts'], ['pipes', 'The Leaky Floor'], ['crane', 'The Scrap Crane'], ['cart', 'The Hand Cart Line'], ['tires', 'Tire Tower']],
  lagoon: [['director', 'Director Says'], ['stomp', 'The Monster Set'], ['van', 'The Stunt Van'], ['five', 'Dead on Five'], ['spotlight', 'The Follow Spot'], ['costume', 'The Costume Racks'], ['continuity', 'Continuity'], ['bouncy', 'Stunt School'], ['trunk', 'The Magic Trunk']],
  world: [['curling', 'The Curling Sheet'], ['tower', 'The Ice Spire'], ['camp', 'The Hot Springs'], ['thinice', 'Thin Ice'], ['torch', 'The Torch Relay'], ['snowman', 'Snowman Hill'], ['feeding', 'Feeding Time'], ['skate', 'Two Left Skates'], ['scales', 'The Honest Scales'], ['greatbell', 'The Great Bell']],
  apex: [['craterhop', 'Crater Hop'], ['stargazer', 'Star Gazers'], ['updraft', 'The Moon\'s Breath'], ['parade', 'The Moon Mouse Parade'], ['meteorbat', 'Meteor Batting'], ['mirrors', 'The Crystal Mirrors'], ['band', 'Humming Stones'], ['rover', 'The Moon Rover'], ['stairs', 'The Blinking Stairs'], ['orbit', 'Orbit'], ['spacewalk', 'The Space Walk']],
  motel: [['fair', 'Desert Carnival'], ['lasso', 'The Lasso Ring'], ['carhop', 'Car Hop'], ['launch', 'The Dune Jump'], ['dinosaur', 'Some Assembly Required'], ['hattoss', 'Hats for Cactuses'], ['village', 'Ghost Town'], ['billiards', 'The Pool Pool'], ['goldpan', 'Panning for Gold'], ['reels', 'Lucky Reels'], ['highnoon', 'High Noon'], ['valet', 'Valet Parking']],
  front: [['maze', 'The Trenches'], ['morse', 'The Signal Lamp'], ['buckets', 'The Leaky Bucket'], ['sorting', 'The Sorting Office'], ['parcel', 'Kit Bag Relay'], ['tank', 'The Cardboard Tank'], ['flaphome', 'Letter Home'], ['tugofwar', 'Kitchen Against Band'], ['wire', 'The Telegraph Wire'], ['searchlights', 'Lights Out'], ['kite', 'The Weather Kite'], ['radio', 'Radio Flamingo'], ['metronome', 'Without a Drummer'], ['longplank', 'The Long Plank'], ['matchsticks', 'The General\'s Matches']],
  city: [['tiles', 'Window Lights'], ['tilttable', 'The Tilting Roof'], ['chairs', 'Musical Chairs'], ['windows', 'The Window Washers'], ['haggle', 'The Night Haggler'], ['moles', 'The Broken Billboard'], ['lightsout', 'Lights Out, Please'], ['keepup', 'Keep It Up'], ['neonrepair', 'Neon Repairs'], ['dominoes', 'The Domino Run'], ['pairs', 'Neon Pairs'], ['roofsumo', 'Big Rodrigo'], ['elevator', 'Going Up'], ['paperplane', 'Paper Airlines'], ['dodge', 'Runaway Kegs'], ['chopper', 'Rescue Chopper'], ['buzzwire', 'Bzzzt'], ['lightcycles', 'Light Cycles']],
  light: [['catch', 'Raining Herring'], ['pilot', 'Bring Them Home'], ['untangle', 'The Tangled Buoys'], ['shells', 'Twenty-one Shells'], ['treasure', 'The Upside-down Map'], ['snail', 'The Snail Derby'], ['crabwalk', 'The Crab Walk'], ['tide', 'Beat the Tide'], ['tunas', 'Three Tunas'], ['paint', 'Swab the Deck'], ['lobsters', 'Under the Lids'], ['bottle', 'Message in a Bottle'], ['gulls', 'Guard the Chips'], ['hide', 'Stowaways'], ['surf', 'The Big Wave'], ['cargo', 'Pack the Hold'], ['whales', 'Snap the Whale'], ['pins', 'Skittle Bay'], ['flags', 'Say It with Flags'], ['ferry', 'Fox, Gull, Fish'], ['greasypole', 'The Greasy Pole']],
  edge: [['chain', 'The Whole Sky at Once'], ['pogo', 'The Pogo Garden'], ['bumpers', 'Bumper Cars'], ['dancebattle', 'The Dance Battle'], ['movingvan', 'Moving Day'], ['balloonride', 'Where the Wind Goes'], ['unseen', 'The Unseen Bridge'], ['carousel', 'The Brass Ring'], ['dogwalk', 'Three Dogs'], ['keepaway', 'Bird in the Middle'], ['pizza', 'Midnight Pizza'], ['knight', 'The Knight\'s Lunch'], ['paperround', 'The Paper Round'], ['eggtoss', 'The Egg Toss'], ['safe', 'Crack the Safe'], ['fountains', 'The Color Fountains'], ['sneak', 'The Night Watchman'], ['trafficcop', 'Rush Hour'], ['oddone', 'Not Like the Others'], ['fourrow', 'The Pigeon Plays Yellow'], ['roadcross', 'Why Did You Cross?'], ['rps', 'Rock, Paper, Habit'], ['hanoi', 'The Traveling Tower'], ['higherlower', 'Higher or Lower'], ['spelling', 'The Riddle Ring']],
};
/** The same as it was in 0.59.0, when hangouts still shared their attractions: only for reading saves from then. FROM: which plan of a save first had the new list. */
const WERE59 = {
  pond: [['steps', 'The Long Lilies'], ['band', 'Frog Chorus'], ['tower', 'Nana\'s Giant Teapot'], ['pen', 'Runaway Ducklings'], ['bouncy', 'Daisy Field'], ['camp', 'Reed Campfire']],
  marsh: [['bowl', 'Mud Ball'], ['tower', 'The Old Water Tower'], ['dig', 'Lost Bolts'], ['maze', 'The Reed Maze'], ['fair', 'Pump Day Fair'], ['steps', 'Barrel Crossing'], ['pen', 'Loose Frogs']],
  lagoon: [['village', 'Cardboard Town'], ['tower', 'The Monster Set'], ['course', 'Chase Scene'], ['band', 'Sound Check'], ['fair', 'The Midway Set'], ['pen', 'Escaped Extras'], ['maze', 'The Prop Store'], ['bouncy', 'Stunt School'], ['camp', 'Crew Break']],
  world: [['bowl', 'Snow Cup'], ['tower', 'The Ice Spire'], ['camp', 'The Hot Springs'], ['maze', 'The Ice Maze'], ['village', 'Upper Village'], ['steps', 'Floe to Floe'], ['pen', 'Penguin Patrol'], ['course', 'Speed Skate Loop'], ['fair', 'Winter Market'], ['band', 'Bell Ringers']],
  apex: [['bouncy', 'Low Gravity'], ['tower', 'The Star Needle'], ['dig', 'Meteor Hunt'], ['band', 'Humming Stones'], ['camp', 'Star Gazers'], ['steps', 'The Floating Stairs'], ['village', 'Moon Base One'], ['pen', 'Moon Mice'], ['maze', 'Crystal Maze'], ['bowl', 'Crater Cup'], ['course', 'Orbit']],
  motel: [['fair', 'Desert Carnival'], ['tower', 'World\'s Biggest Cactus'], ['camp', 'Drive-in Movie'], ['dig', 'Dinosaur Dig'], ['bowl', 'Dust Bowl'], ['village', 'Ghost Town'], ['maze', 'The Scrap Maze'], ['pen', 'Armadillo Roundup'], ['course', 'Lap of the Lot'], ['bouncy', 'Mattress Mountain'], ['band', 'Hub Cap Chimes'], ['steps', 'Tire Hop']],
  front: [['village', 'The Quiet Village'], ['tower', 'The Bell Tower'], ['maze', 'The Trenches'], ['camp', 'Soup Kitchen'], ['dig', 'Buried Mail'], ['course', 'Dispatch Run'], ['bowl', 'Truce Match'], ['band', 'The Brass Band'], ['steps', 'Broken Bridge'], ['pen', 'Lost Pigeons'], ['fair', 'Harvest Fair'], ['bouncy', 'Parachute School'], ['parcel', 'Kit Bag Relay'], ['wire', 'The Telegraph Wire'], ['sneak', 'The Sleepy Sentry']],
  city: [['village', 'Water Tank Row'], ['tower', 'The Neon Spire'], ['band', 'Rooftop Disco'], ['course', 'Skyline Dash'], ['fair', 'Night Market'], ['maze', 'Vent Maze'], ['bowl', 'Cage Football'], ['steps', 'Gap Jumps'], ['camp', 'Roof Garden'], ['bouncy', 'Laundry Lines'], ['pen', 'Pigeon Coop'], ['dig', 'Lost Property'], ['tiles', 'Window Lights'], ['launch', 'The Helipad'], ['updraft', 'Hot Air Alley'], ['moles', 'The Broken Billboard'], ['dodge', 'Runaway Kegs'], ['pairs', 'Neon Pairs']],
  light: [['village', 'Harbor Street'], ['tower', 'The First Lighthouse'], ['steps', 'Mooring Posts'], ['camp', 'Smugglers\' Fire'], ['dig', 'Pirate Beach'], ['pen', 'Crab Race'], ['bowl', 'Low Tide Cup'], ['fair', 'Fish Fair'], ['maze', 'Lobster Pots'], ['band', 'Buoy Bells'], ['course', 'Coast Path'], ['bouncy', 'Sail Loft'], ['catch', 'Raining Herring'], ['wire', 'The Rigging Walk'], ['snail', 'The Snail Derby'], ['hide', 'Stowaways'], ['paint', 'Swab the Deck'], ['pins', 'Skittle Bay'], ['launch', 'Man Overboard'], ['sneak', 'The Napping Walrus'], ['dodge', 'Barrel Quay']],
  edge: [['fair', 'The Night Fair'], ['pen', 'Duckling Rescue'], ['bowl', 'Five-a-side'], ['band', 'The Bandstand'], ['maze', 'The Lost Corner'], ['bouncy', 'Bounce Park'], ['dig', 'The Old Harbour'], ['tower', 'The Watchtower'], ['village', 'Little Pond'], ['steps', 'The Duck Pond'], ['camp', 'Midnight Noodles'], ['pins', 'Skittle Park'], ['wire', 'The Clothes Lines'], ['snail', 'The Tortoise Track'], ['launch', 'The Dartboard'], ['catch', 'Falling Fruit'], ['sneak', 'The Night Watchman'], ['parcel', 'Rush Hour Post'], ['hide', 'Hide and Squeak'], ['moles', 'The Fountain Lights'], ['paint', 'The Blank Canvas'], ['updraft', 'Subway Breeze'], ['tiles', 'The Mosaic'], ['dodge', 'Rolling Oranges'], ['pairs', 'Memory Lane']],
};
const FROM = { pond: 3, marsh: 3, lagoon: 3, world: 3, apex: 4, motel: 4, front: 4, city: 5, light: 5, edge: 6 };
export const PLAN = 6;
/** What runs off when somebody leaves the gate open. */
export const CRITTER = { pond: 'ducklings', marsh: 'frogs', lagoon: 'extras', world: 'penguins', apex: 'moon mice', motel: 'armadillos', front: 'pigeons', city: 'pigeons', light: 'crabs', edge: 'runaway ducklings' };
import { hillAt, theCity } from './city.js';
const rnd = (n) => { const v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

/** What each template builds. e: the kit below. */
const T = { ...LAYOUT,
  village(e) {
    const L = HOUSES[e.id]; L.forEach(([x, z, hx, hz, h]) => e.s('house', x, z, hx, hz, h)); const [x, z, hx, , h] = L[0]; e.s('crateb', x + hx + 1, z, 0.9, 0.9, 1.4); e.s('crateb', x + hx + 1, z - 2, 0.9, 0.9, 2.8); e.shrimp(x, h + 1, z); e.shrimp(x + hx + 1, 3.8, z - 2); e.shrimp(-12.6, 1, 0.6); e.shrimp(2, 1, 3.6); e.shrimp(-4.2, 1, -4); e.shrimp(12.6, 1, -6);
    e.thing({ k: 'pop', label: 'Pop the balloons', at: [0, 0], secs: 34, spots: [[-8.4, 6, -6.6], [0, 7, -6.6], [8.4, 6, -6.6], [8.4, 7, 6.6], [0, 6, 6.6], [-8.4, 7, 6.6], [-11.6, 2, 0], [11.6, 2, 0]] }); e.local(3, -1.5); e.local(-5, 1.6);
  },
  tower(e) {
    const n = e.v.steps, top = +(1.4 * (n + 1)).toFixed(1); e.s('landmark', 0, 0, 2.6, 0, top); for (let i = 0; i < n; i++) { const [x, z] = e.v.turn ? [Math.sin(i * e.v.turn) * e.v.far, Math.cos(i * e.v.turn) * e.v.far] : [[4.4, -4.4], [4.4, 0], [4.4, 4.4], [0, 5], [-4.4, 4.4], [-4.4, 0], [-4.4, -4.4], [0, -5]][i % 8], h = 1.4 * (i + 1); e.s('plat', x, z, 1.5, 0, h, { from: h - 0.5 }); if (i % 2 && i < 8) e.shrimp(x, h + 1.1, z); }
    e.thing({ k: 'bell', label: 'Ring the bell', at: [0, 0], y: top }); e.thing({ k: 'zip', label: 'Ride the line down', at: [0, 1.6], y: top, r: 1.1 }); e.local(-3.5, -9);
  },
  maze(e) {
    const n = e.v.cells, w = 21 / n, seen = new Set(), open = new Set(), key = (a, b) => (a < b ? `${a}/${b}` : `${b}/${a}`), walk = [0]; seen.add(0); let r = e.seed; const ends = [];
    while (walk.length) { const c = walk.at(-1), x = c % n, y = Math.floor(c / n), to = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => [x + a, y + b]).filter(([a, b]) => a >= 0 && b >= 0 && a < n && b < n && !seen.has(b * n + a)); if (!to.length) { const g = walk.pop(); if (!ends.length || ends.at(-1)[1]) ends.push([g, false]); continue; } if (ends.length) ends.at(-1)[1] = true; const [a, b] = to[Math.floor(rnd(r += 1.7) * to.length)], q = b * n + a; open.add(key(c, q)); seen.add(q); walk.push(q); }
    const at = (i) => (i - (n - 1) / 2) * w, H = w / 2, wall = (x, z, hx, hz) => e.s('hedge', x, z, hx, hz, 3.1);
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const c = y * n + x; if (x < n - 1 && !open.has(key(c, c + 1))) wall(at(x) + H, at(y), 0.35, H + 0.35); if (y < n - 1 && !open.has(key(c, c + n))) wall(at(x), at(y) + H, H + 0.35, 0.35); }
    const E = (n * w) / 2; wall(0, E, E + 0.35, 0.35); wall(-E, 0, 0.35, E); wall(E, 0, 0.35, E); wall(H, -E, E - H, 0.35);   // the way in is the first corner
    const spots = ends.map(([g]) => g).filter((g, i, L) => g && L.indexOf(g) === i); const best = spots[0] ?? n * n - 1; for (const g of spots.slice(1, 5)) e.shrimp(at(g % n), 1, at(Math.floor(g / n))); e.thing({ k: 'bell', chest: 1, label: 'Open the chest', at: [at(best % n), at(Math.floor(best / n))], y: 0 }); e.local(-4, -E - 2.4);
  },
  bowl(e) {
    const g = 11.5; for (const x of [-g, g]) { for (const z of [-2.6, 2.6]) e.s('post', x, z, 0.16, 0, 2.6); e.s('hedge', x + Math.sign(x) * 1.7, 0, 0.2, 2.8, 2.2); } for (const x of [-7, 0, 7]) e.s('bench2', x, 8.6, 2.6, 0.6, 0.8);
    e.floor(0, 0, g, 7, 1); e.thing({ k: 'ball', label: '', at: [0, 0], goals: [[-g - 0.8, 0], [g + 0.8, 0]] }); e.shrimp(-g - 0.8, 1, 0); e.shrimp(g + 0.8, 1, 0); e.shrimp(0, 1.9, 8.6); e.local(-4, 10.6); e.local(5, 10.6);
  },
  course(e) {
    for (const x of [-3, 3]) e.s('post', x, -9, 0.3, 0, 5); for (let i = 0; i < 4; i++) e.s('bench2', 0, 1 + i * 1.8, 8, 0.9, 0.7 + i * 0.7); e.shrimp(-6, 3.9, 6.4); e.shrimp(6, 3.9, 6.4); e.thing({ k: 'dash', label: 'Start the run', at: [0, -9], loop: true }); e.local(-5, -5); e.local(9.6, 2);
  },
  steps(e) {
    e.water(0, 0, 11); const L = Array.from({ length: 10 }, (_, i) => { const u = i / 9; const [wide, bends, tall] = e.v.weave; return [Math.sin(u * bends) * Math.min(wide, 21 / bends), -9.6 + u * 19.2, 0.4 + Math.sin(u * Math.PI) * Math.min(tall, 4)]; }); for (const [i, [x, z, h]] of L.entries()) { e.s('plat', x, z, 1.25, 0, h, { from: Math.max(0, h - 0.5) }); if (i % 3 === 1) e.shrimp(x, h + 1.1, z); }
    e.thing({ k: 'dash', label: 'Cross without falling in', at: [0, -12.6], dry: 1, path: L.map(([x, z, h]) => [x, h, z]), secs: 26 }); e.shrimp(-7, 0.8, 2); e.local(-4, -13);
  },
  fair(e) {
    for (const [i, x] of [-9.5, -5].entries()) e.s('stall2', x, 6.4, 1.9, 1.3, 2.9, { i }); e.s('stand', 0, 7.4, 1, 0.9, 7.5); e.s('stall2', 9.4, -5.5, 1.9, 1.3, 2.9, { i: 2 }); e.s('wheel', 8.6, 5, 1, 1, 9);
    e.thing({ k: 'hammer', label: 'Swing the hammer', at: [0, 4.6], top: [0, 7.4] }); e.thing({ k: 'snack', label: 'Grab a corn dog', at: [9.4, -3.2] }); e.thing({ k: 'seat', wheel: 1, label: 'Ride the big wheel', at: [8.6, 2.2], hub: [8.6, 5, 7.2, 5.4] }); e.shrimp(-7.2, 1, 8.8); e.shrimp(11.4, 1, 8); e.local(-7, 3.4); e.local(3, 1);
  },
  camp(e) {
    e.s('fire', 0, 0, 1, 0, 0.6); for (let i = 0; i < 4; i++) { const a = i * 1.571 + 0.785; e.s('log', Math.sin(a) * 4.4, Math.cos(a) * 4.4, 1.2, 0, 0.6); } e.s('tent', -8.6, 5.6, 2.1, 0, 3); e.s('tent', 8.6, 5.6, 2.1, 0, 3); e.s('crateb', 8.4, -5.6, 0.9, 0.9, 1.3);
    e.thing({ k: 'seat', label: 'Sit by the fire', at: [3.1, 5.4], pose: [3.1, 3.1, 0.6], face: [0, 0], r: 2 }); e.thing({ k: 'snack', label: 'Have some soup', at: [8.4, -3.6] }); e.shrimp(-8.6, 1, 8.6); e.shrimp(8.4, 2.3, -5.6); e.local(-3.1, 5.6); e.local(-5.6, -3.1);
  },
  dig(e) {
    const spots = []; for (let i = 0; i < 9; i++) { const x = ((i % 3) - 1) * 5.6 + (rnd(e.seed + i) - 0.5) * 2, z = (Math.floor(i / 3) - 1) * 5 + (rnd(e.seed + i + 0.5) - 0.5) * 1.6; spots.push([x, z]); } e.s('rockb', -11, 6, 1.6, 0, 2.2); e.s('rockb', 11, -4, 1.4, 0, 1.4); e.thing({ k: 'dig', label: 'Dig here', at: [0, 0], spots }); e.shrimp(-11, 3.2, 6); e.shrimp(11, 1, -7); e.local(0, -9.6);
  },
  band(e) {
    e.floor(0, 0, 8, 8, 1); const spots = Array.from({ length: 6 }, (_, i) => PADS[e.v.pads](i)); e.s('stand', 0, 0, 0.45, 0.45, 1.3); e.thing({ k: 'song', label: 'Play it back', at: [0, 0], r: 2, spots }); e.s('stage2', 0, 10.4, 5, 1.6, 0.8); e.shrimp(0, 1.9, 10.4); e.shrimp(-7.4, 1, -7.4); e.local(-3, 10.4); e.local(3, 10.4);
  },
  pen(e) {
    const w = 6; for (const [x, z, a, b] of [[0, w, w, 0.2], [-w, 0, 0.2, w], [w, 0, 0.2, w], [-w * 0.65, -w, w * 0.35, 0.2], [w * 0.65, -w, w * 0.35, 0.2]]) e.s('fence', x, z, a, b, 1.2); e.s('house', -9.6, 3, 1.8, 1.8, 2.8); e.s('crateb', -9.6, 0, 0.9, 0.9, 1.4); e.shrimp(-9.6, 3.9, 3); e.shrimp(4, 1, 4); e.thing({ k: 'herd', label: `Round up the ${e.critter}`, at: [0, -8], n: 6, secs: 45, home: [0, 0] }); e.local(-3, -9);
  },
  bouncy(e) {
    for (let i = 0; i < 5; i++) { const [x, z] = BEDS[e.v.beds](i); e.bounce(x, z, 1.8, 0.7, 15 + (i % 3) * 2.4); if (i % 2 === 0) e.shrimp(x, 5.4 + (i % 3), z); } e.s('plat', 0, 0, 1.7, 0, 5.4, { from: 4.9 }); e.thing({ k: 'bell', label: 'Take a bow at the top', at: [0, 0], y: 5.4 }); e.local(-4, -10);
  },
};
/** The way it is told to the players. */
export const TOLD = { pop: 'Pop every balloon before the time is up', dash: 'Through every ring, in order', herd: 'Touch them all before the time is up', song: 'Watch the pads, then step on them in the same order', hammer: 'Press again when the bar is full', dig: 'Dig. The colder it gets, the wronger you are', bell: '', zip: '', seat: '', snack: '', ball: '' };

/** Makes the rest of the hangout P. */
const BARE = new Map();
export function grow(P, li, names = NAMES[P.id]) {
  if (!BARE.has(P.id)) BARE.set(P.id, structuredClone(P)); P.r = SIZE[li] ?? 46; P.districts = []; P.things = []; P.shrimps = []; P.locals = []; P.floors = []; P.paths = []; P.waters ??= []; const edge = P.id === EDGE; if (!NAMES[P.id]) return P;
  const spots = edge ? theCity().parks.map(([x, z], i) => ({ x, z, a: (i % 4) * (Math.PI / 2), d: Math.hypot(x, z), ring: 0 })) : []; if (!edge) for (const [x, z] of SITES[P.id](names.length)) spots.push({ x: +x.toFixed(2), z: +z.toFixed(2), a: Math.atan2(x, z), d: Math.hypot(x, z) });
  spots.forEach((o, i) => {
    const [t, name] = names[i % names.length], q = (Math.round(o.a / (Math.PI / 2)) % 4 + 4) % 4, c = [1, 0, -1, 0][q], s = [0, 1, 0, -1][q], m = FUN[t] ? 1 : BUILD[P.id].flip, w = (x0, z, x = x0 * m) => [+(o.x + x * c + z * s).toFixed(2), +(o.z - x * s + z * c).toFixed(2)], D = { t, name, x: o.x, z: o.z, q, i }; P.districts.push(D);
    const e = { id: P.id, v: BUILD[P.id], seed: li * 100 + i * 7 + 1, critter: CRITTER[P.id], w,
      s: (skin, x, z, hx, hz, h, opt) => P.solids.push([skin, ...w(x, z), ...(hz && q % 2 ? [hz, hx] : [hx, hz]), +h.toFixed(2), { ...opt, d: i, q }]), shrimp: (x, y, z) => { const [a, b] = w(x, z); P.shrimps.push([a, +y.toFixed(2), b]); }, local: (x, z) => { const [a, b] = w(x, z); if (!edge && P.locals.length < 4 + li * 1.25) P.locals.push({ x: a, z: b, t, name }); }, water: (x, z, r) => P.waters.push([...w(x, z), r]), bounce: (x, z, r, h, up) => P.bounce.push([...w(x, z), r, h, up]), vent: (x, z, r, h) => P.vents.push([...w(x, z), r, h]), floor: (x, z, hx, hz, ink) => P.floors.push([...w(x, z), ...(q % 2 ? [hz, hx] : [hx, hz]), ink]),
      thing: (o2) => { const [x, z] = w(...o2.at), N = { y: null, r: 2.4, ...(FUN[t] ? { k: t, o: [o.x, o.z], q } : {}), ...o2, x, z, i: P.things.length, d: i, name }; for (const f of ['spots', 'goals', 'path']) if (N[f]) N[f] = N[f].map((p) => { if (p.length === 2) return w(...p); const [a, b] = w(p[0], p[2]); return [a, p[1], b]; }); for (const f of ['top', 'face', 'home']) if (N[f]) N[f] = w(...N[f]); if (N.hub) { const [a, b] = w(N.hub[0], N.hub[1]); N.hub = [a, b, N.hub[2], N.hub[3]]; } if (N.pose) N.pose = [...w(N.pose[0], N.pose[1]), N.pose[2]]; delete N.at; P.things.push(N); } };
    if (FUN[t]) FUN[t].lay(e); else T[t](e);
  });
  if (edge) return cityExtras(P);
  const far = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  spots.forEach((o, i) => { const inner = o.d < 72 ? null : spots.filter((p) => p.d < o.d - 8 && far(p, o) < o.d - 40).sort((a, b) => far(a, o) - far(b, o))[0]; const f = inner ? [inner.x, inner.z] : [(o.x / o.d) * 40, (o.z / o.d) * 40]; const l = far({ x: f[0], z: f[1] }, o) || 1, cut = (k) => FUN[names[k % names.length]?.[0]] ? 12.6 : 0, a = inner ? cut(spots.indexOf(inner)) / l : 0, b = cut(i) / l, dx = o.x - f[0], dz = o.z - f[1]; P.paths.push([f[0] + dx * a, f[1] + dz * a, o.x - dx * b, o.z - dz * b].map((v) => +v.toFixed(2))); });
  // the running loops, and where the lines from the towers come down
  let loops = 0; for (const t of P.things) {
    if (t.k === 'dash' && t.loop) { const big = loops++, R = big ? P.r - 2.6 : LOOP, a0 = Math.atan2(t.x, t.z), n = 12; t.path = Array.from({ length: n }, (_, i) => { const a = a0 + ((i + 1) / n) * TAU; return [+(Math.sin(a) * R).toFixed(1), 0, +(Math.cos(a) * R).toFixed(1)]; }); let len = 0, p = [t.x, 0, t.z]; for (const g of t.path) { len += Math.hypot(g[0] - p[0], g[2] - p[2]); p = g; } t.secs = Math.ceil(len / 10.4 + 4); }
    if (t.k === 'zip') { const D = P.districts[t.d], o = spots.map((s, i) => ({ s, i, e: far(s, D) })).filter((p) => p.i !== t.d).sort((a, b) => a.e - b.e)[1], u = 1 - 15 / o.e; t.to = [+(D.x + (o.s.x - D.x) * u).toFixed(1), +(D.z + (o.s.z - D.z) * u).toFixed(1)]; }
  }
  // what stands between the districts: trees, rocks and lamps, some with a shrimp behind them
  const onPath = (x, z) => P.paths.some(([a, b, c, d]) => { const l = (c - a) ** 2 + (d - b) ** 2, u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * u, z - b - (d - b) * u) < 3.4; }), want = Math.round((P.r * P.r - 50 * 50) / 190); let put = 0;
  for (let i = 0; i < want * 5 && put < want; i++) { const a = rnd(i + li * 31) * TAU, d = Math.sqrt(52 * 52 + rnd(i * 1.7 + li) * ((P.r - 6) ** 2 - 52 * 52)), x = +(Math.sin(a) * d).toFixed(2), z = +(Math.cos(a) * d).toFixed(2); if (spots.some((s) => Math.hypot(s.x - x, s.z - z) < 17) || onPath(x, z) || P.solids.some((o) => Math.hypot(o[1] - x, o[2] - z) < 4.5) || P.things.some((t) => t.to && Math.hypot(t.to[0] - x, t.to[1] - z) < 4)) continue; const kind = ['treeb', 'treeb', 'rockb', 'lampb', 'treeb'][put % 5], s = 0.8 + rnd(i + 0.3) * 0.7; P.solids.push([kind, x, z, kind === 'rockb' ? 1.5 * s : 0.5, 0, kind === 'rockb' ? 1.7 * s : 6 * s, { s }]); if (put % 6 === 2) P.shrimps.push([x + 2.4, 1, z]); put++; }
  return townExtras(P);
}
/** Which number a thing or a shrimp has now, for a save from before the repeats were replaced. what: 'things' or 'shrimps'. Leaves out what is gone. */
const WERE = new Map();
export function moved(P, li, what, list, plan = 0) {
  const was = plan < 2 ? WAS[P.id] : null; if (!(plan < FROM[P.id]) && !was) return list; const key = `${P.id}/${was ? 1 : 2}`; if (!WERE.has(key)) WERE.set(key, grow(structuredClone(BARE.get(P.id)), li, WERE59[P.id].map((q, i) => was?.[i] ?? q)));
  const same = what === 'things' ? (a, b) => a.k === b.k && a.name === b.name && a.x === b.x && a.z === b.z : (a, b) => a.every((v, i) => Math.abs(v - b[i]) < 0.01), old = WERE.get(key)[what]; return list.map((i) => (old[i] ? P[what].findIndex((q) => same(q, old[i])) : -1)).filter((i) => i >= 0);
}
/** What the city at the Edge adds to its parks: rides down from the towers, warm air up to the roofs, shrimps, and races through the streets. */
const RACES = [['Downtown Dash', [57, -66], [[72, -100], [72, -210], [130, -216], [144, -160], [144, -40], [100, 0], [80, -30], [72, -66]]], ['The Skyway Sprint', [-206, -279], [[-252, -288], [-180, -288, 9], [-60, -288, 9], [72, -288, 9], [180, -288, 9], [262, -288], [288, -240], [240, -216], [160, -216]]], ['Around the Bowl', [218, -132], [[249, -144], [288, -105], [327, -144], [288, -183], [249, -144], [288, -105], [327, -144], [288, -183], [249, -144]]], ['Beach Road Blast', [-436, 60], [[-432, 30], [-432, -100], [-432, -230], [-432, -360], [-432, -490], [-432, -620], [-432, -740]]], ['Runway Record', [-62, -853], [[-110, -864], [-200, -864], [-290, -864], [-380, -864], [-290, -864], [-200, -864], [-110, -864]]], ['The Grand Tour', [57, 82], [[72, 100], [144, 72], [288, 72], [432, 40], [432, -140], [432, -330], [430, -504], [330, -504], [216, -504], [144, -560], [40, -576], [-72, -576], [-144, -500], [-144, -400], [-144, -330], [-144, -160], [-100, -72], [-72, -20], [-72, 50], [-20, 72], [50, 72]]], ['Hay Corner Hop', [218, -780], [[216, -800], [260, -792], [360, -792], [430, -792], [432, -720], [380, -720], [300, -720], [216, -720], [216, -770]]], ['Dockside Dodge', [296, 10], [[320, 0], [420, 0], [432, -70], [470, -72], [504, -110], [504, -200], [470, -216], [432, -180], [432, -90], [360, -72], [360, -20]]]];
/** And out in the country, added later: always after the ones above, so nobody's list of finished things shifts. */
const FAR_RACES = [['Peach Shore Cruise', [638, -62], [[648, -30], [648, 60], [640, 144], [576, 130], [576, 30], [576, -100], [576, -190], [612, -216], [648, -180], [648, -120], [648, -30]]], ['The Long Way South', [10, -946], [[0, -990], [0, -1090], [40, -1152], [180, -1152], [330, -1152], [480, -1152], [630, -1152], [780, -1152], [864, -1130], [864, -1010], [864, -880]]], ['Swamp Thing', [874, -855], [[864, -890], [864, -1000], [864, -1100], [910, -1152], [1010, -1152], [1110, -1152]]], ['Sugar Rush', [874, -494], [[900, -504], [1000, -504], [1080, -470], [1080, -400], [1080, -340], [1010, -288], [950, -288], [936, -326], [900, -360], [864, -400], [864, -490]]], ['Once Round the Mountain', [874, -154], [[910, -144], [1040, -144], [1152, -120], [1152, 0], [1152, 120], [1040, 144], [900, 144], [864, 110], [864, 0], [864, -110]]]];
const CLIMB = ['Up Mount Flockmore', [1000, -137], [[1002, -112], [1010, -85], [1020, -60], [1016, -35], [1008, -10], [1012, 8]]];
const race = (P, name, x, z, path) => { let len = 0, p = [x, 0, z]; for (const g of path) { len += Math.hypot(g[0] - p[0], g[2] - p[2]); p = g; } P.things.push({ k: 'dash', label: `Race: ${name}`, name, x, z, y: 0, r: 2.6, wide: 8, i: P.things.length, d: -1, path, secs: Math.ceil(len / 21 + 9), street: true }); };
/** What the streets around the other nine add: warm air, shrimps, and races round the blocks. Always after what the hangout itself has, so nobody's list shifts. */
function townExtras(P) {
  const C = theCity(); P.vents.push(...C.vents); P.shrimps.push(...C.shrimps);
  for (const [name, i0, j0, i1, j1] of WORLDS[P.id].runs) { const path = [[i0 * PITCH, 0, j0 * PITCH + 26]], on = (i, j) => path.push([i * PITCH, 0, j * PITCH]); for (let j = j0 + 1; j <= j1; j++) on(i0, j); for (let i = i0 + 1; i <= i1; i++) on(i, j1); for (let j = j1 - 1; j >= j0; j--) on(i1, j); for (let i = i1 - 1; i >= i0; i--) on(i, j0); race(P, name, i0 * PITCH + 11, j0 * PITCH + 11, path); }
  return P;
}
function cityExtras(P) {
  const C = theCity(); for (const T of P.things) if (T.k === 'zip') T.to = [T.x + 19, T.z + 17]; P.vents.push(...C.vents); P.shrimps.push(...C.shrimps);
  const [top, foot, up] = CLIMB; for (const [name, [x, z], path] of [...RACES, ...FAR_RACES]) { race(P, name, x, z, path.map(([a, b, y = 0]) => [a, y, b])); }
  P.things.push({ k: 'dash', label: `Race: ${top}`, name: top, x: foot[0], z: foot[1], y: 0, r: 2.6, wide: 8, i: P.things.length, d: -1, path: up.map(([x, z]) => [x, hillAt(x, z), z]), secs: 34 });
  return P;
}
