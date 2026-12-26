// What makes each level type its own place: sections you race through, launchers with rings to fly through, moving hazards, colossal landmarks and creatures.
// This file only decides what goes where and what it does to a bird. It draws nothing, so races stay testable in Node. src/render/wonders draws it.
// Everything comes from its own random stream, so the road a seed makes is the same with or without it.
import { awayFrom } from './space.js';
import { offView } from './yeti.js';
import { TAU, clamp, mod } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { Math, sq } from '../core/steady.js';

export const WONDERS = {
  salt: {
    passages: { hoops: ['The Humming Hoops', 'Ring Road', 'The Neon Artery'], prisms: ['Prism Canyon', 'The Shard Walk', 'Splinter Pass'] },
    landmarks: { bigbird: ['The Big Pink', 'Electra', 'The Last Motel Sign'], orrery: ['The Orrery', 'Clockwork Heaven', 'The Moon Engine'], pyramid: ['The Upside-Down Pyramid', 'Point Zero', 'The Visitors’ Pyramid'] },
    launcher: { kind: 'dish', say: 'Lift-off!' }, mover: { kind: 'saucer', r: 2.6, say: 'Abducted!' }, fauna: ['saucers'],
  },
  boardwalk: {
    passages: { wave: ['The Endless Barrel', 'Big Wednesday', 'The Green Room'], tentacles: ['Tentacle Pier', 'Eight-Arm Alley', 'The Squid Gate'] },
    landmarks: { ferris: ['The Sunwheel', 'The Giant Daisy Wheel', 'Wheel of Shrimp'], kraken: ['Old Inky', 'The Kraken', 'Auntie Octavia'], coaster: ['The Loop-de-Beak', 'The Screaming Shrimp', 'The Cyclone'] },
    launcher: { kind: 'spout', say: 'Thar she blows!' }, mover: { kind: 'beachball', r: 2.7, say: 'Boing!' }, fauna: ['whale', 'balloons'],
  },
  volcano: {
    passages: { ribs: ['The Belly of the Beast', 'Ribcage Run', 'Old Bones'], tube: ['The Lava Tube', 'The Throat', 'Ember Tunnel'] },
    landmarks: { mountain: ['Mount Squawk', 'Big Red', 'The Mother Volcano'], islands: ['The Weeping Islands', 'The Floating Isles', 'Lava Falls'], idols: ['The Long-Necked Gods', 'The Watchers', 'The Seven Aunts'] },
    launcher: { kind: 'geyser', say: 'Eruption!' }, mover: { kind: 'boulder', r: 2.6, say: 'Bowled over!' }, fauna: ['pterosaurs'],
  },
  concrete: {
    passages: { bend: ['The Folding City', 'Bent Street', 'Kissing Towers'], vertigo: ['Vertigo Tunnel', 'The Turning Square', 'The Op-Tunnel'] },
    landmarks: { twist: ['The Corkscrew Tower', 'Turncoat Heights', 'The Twist'], penrose: ['The Impossible Triangle', 'Penrose Plaza', 'The Paradox'], discoball: ['The Great Mirror Ball', 'Saturday Night', 'The Disco Moon'] },
    launcher: { kind: 'vent', say: 'Mind the updraft!' }, mover: { kind: 'wrecker', r: 2.4, say: 'Wrecked!' }, fauna: ['blimps'],
  },
  frozen: {
    passages: { nave: ['The Glass Nave', 'Cathedral Mile', 'The Winter Choir'], cave: ['The Blue Grotto', 'Icicle Cave', 'The Glacier’s Heart'] },
    landmarks: { cathedral: ['The Cathedral of Ice', 'Our Lady of Shrimp', 'The Frozen Minster'], tree: ['The Crystal Tree', 'The World Tree', 'The Frost Oak'], globe: ['The Snow Globe', 'The Tiny Winter', 'The Shaken World'] },
    launcher: { kind: 'snowgun', say: 'Snow cannon!' }, mover: { kind: 'snowball', r: 2.7, say: 'Snowballed!' }, fauna: ['aurora', 'mantas'],
  },
  fire: {
    passages: { opera: ['The Burning Stage', 'Royal Box Row', 'Act Three'], gauntlet: ['The Gates of Fire', 'The Overture', 'Hell’s Colonnade'] },
    landmarks: { organ: ['The Infernal Organ', 'The Great Pipes', 'Opus 666'], conductor: ['The Conductor', 'Maestro Flamingo', 'Il Direttore'], crown: ['The Crown of Fire', 'The Burning Crown', 'The Last Coronation'] },
    launcher: { kind: 'pipe', say: 'High note!' }, mover: { kind: 'chandelier', r: 2.4, say: 'Chandelier!' }, fauna: ['phoenix', 'twisters'],
  },
  war: {
    passages: { bridge: ['A Beak Too Far', 'Pontoon Bridge', 'Bailey’s Crossing'], village: ['Rue de la Plume', 'What’s Left of Main Street', 'Saint-Bec'] },
    landmarks: { biggun: ['Long-Necked Lola', 'Big Bertha Beak', 'The Loud Aunt'], wreck: ['The Pink Lady', 'Miss Fortune', 'The One That Got Down'], belfry: ['The Belfry of Saint-Bec', 'The Last Bell', 'Our Lady of the Potholes'] },
    launcher: { kind: 'ammo', say: 'Ammo dump!' }, mover: { kind: 'tank', r: 2.7, say: 'Tanked!' }, fauna: ['barrage', 'bombers'],
  },
  // The ones that came later.
  temple: {
    passages: { coils: ['The Coils', 'Snake Alley', 'The Long Embrace'], idols: ['The Row of Faces', 'Aunties in Stone', 'The Disapproving Mile'] },
    landmarks: { ziggurat: ['The Temple of the First Shrimp', 'Nine Hundred Steps', 'The House of Noon'], plumed: ['The Plumed Serpent', 'Old Feathers', 'She Who Naps'], stoneface: ['The Sleeping Face', 'The Forgotten King', 'Great-Grandfather'] },
    launcher: { kind: 'altar', say: 'The altar has spoken!' }, mover: { kind: 'rollstone', r: 2.6, say: 'Rolled flat!' }, fauna: ['macaws'],
  },
  casino: {
    passages: { housecards: ['The House of Cards', 'A Full House', 'Don’t Breathe'], marquee: ['The Marquee Mile', 'Bulb Street', 'Ten Thousand Watts'], ballroom: ['The Hall of Mirrors', 'The Glitter Tunnel', 'Last Dance'] },
    landmarks: { roulette: ['The Big Wheel', 'Double Zero', 'The Widowmaker'], slots: ['The One-Armed Bandit', 'Three Shrimps in a Row', 'Lucky Lorraine'], dicetower: ['Snake Eyes', 'The Loaded Pair', 'Fate and Her Sister'] },
    launcher: { kind: 'jackpot', say: 'Jackpot!' }, mover: { kind: 'chip', r: 2.6, say: 'Cashed out!' }, fauna: ['cards'],
  },
  clouds: {
    passages: { puffs: ['The Puff Tunnel', 'Cumulus Row', 'Inside the Weather'], rainbows: ['Rainbow Row', 'The Seven Gates', 'Every Colour at Once'], theatre: ['The Paper Theatre', 'Act Three, Scene One', 'The Folding Forest'] },
    landmarks: { skycastle: ['The Castle Upstairs', 'Fort Fluff', 'The Duke’s Other House'], skyship: ['The Good Ship Drizzle', 'The Flying Heron', 'The Unsinkable Betty'], moonswing: ['The Moon’s Swing', 'The Night Shift', 'The Crescent'], popbook: ['Once Upon a Castle', 'The Big Book', 'Page Forty-Two'] },
    launcher: { kind: 'cloudpuff', say: 'Up, up!' }, mover: { kind: 'thunder', r: 2.5, say: 'Thunderstruck!' }, fauna: ['whales', 'balloons'],
  },
  swamp: {
    passages: { willows: ['The Weeping Row', 'Moss Tunnel', 'The Hanging Hair'], graves: ['Cemetery Gates', 'The Quiet Neighbours', 'Plot Forty-One'] },
    landmarks: { mansion: ['Crooked Manor', 'The House That Watches', 'Aunt Mildew’s'], pumpkin: ['The Great Gourd', 'Old Grinner', 'Jack'], handtree: ['The Grabbing Tree', 'Five Fingers', 'The Reacher'] },
    launcher: { kind: 'hex', say: 'Bewitched!' }, mover: { kind: 'cauldron', r: 2.4, say: 'Stewed!' }, fauna: ['bats', 'ghosts'],
  },
  toys: {
    passages: { bricks: ['Brick by Brick', 'The Plastic Pass', 'Mind Your Bare Feet'], spring: ['Inside the Spring', 'The Long Slinker', 'Coil Street'], yarncoil: ['Inside the Jumper', 'The Long Sleeve', 'Knit One, Purl One'] },
    landmarks: { robot: ['Tin Tommy', 'The Wind-Up Giant', 'Batteries Not Included'], rocker: ['The Rocking Flamingo', 'Old Paint', 'Giddy Aunt'], stacker: ['The Ring Tower', 'Biggest to Smallest', 'The Wobbler'], yarn: ['Grandma’s Unfinished Business', 'The Big Skein', 'The Ball of the Century'] },
    launcher: { kind: 'jackbox', say: 'Pop goes the bird!' }, mover: { kind: 'top', r: 2.4, say: 'Spun out!' }, fauna: ['paperplanes'],
  },
  blossom: {
    passages: { cherries: ['The Pink Mile', 'Petal Tunnel', 'Ten Thousand Cherries'], parasols: ['Parasol Lane', 'The Umbrella Makers', 'A Chance of Rain'], torii: ['A Thousand Gates', 'The Vermilion Mile', 'Lantern Road'] },
    landmarks: { dragon: ['The Paper Dragon', 'Grandfather Ribbon', 'The New Year'], teapot: ['The Bottomless Pot', 'Auntie’s Teapot', 'The Pourer'], ninetier: ['The Nine-Tier Tower', 'Heaven’s Staircase', 'The Tall Quiet House'], greatwave: ['The Great Wave', 'The Wave off Nowhere', 'The Claw'] },
    launcher: { kind: 'gong', say: 'Gong!' }, mover: { kind: 'daruma', r: 2.5, say: 'Bowled by luck!' }, fauna: ['cranes', 'koi'],
  },
  sunken: {
    passages: { aquarium: ['The Glass Tunnel', 'Under Glass', 'The Other Side of the Tank'], seacolumns: ['The Drowned Forum', 'Pillar Street', 'The Tide’s Library'], coral: ['The Coral Arcade', 'Jellyfish Lane', 'The Antler Gardens'] },
    landmarks: { seapalace: ['The Palace of Bubbles', 'The Drowned Court', 'Low Tide Hall'], neptune: ['Neptuna', 'Her Wet Majesty', 'The Sea Aunt'], galleon: ['The Golden Shrimp', 'The Late Admiral', 'The Not-So-Merry Widow'], jelly: ['Her Majesty', 'The Moon Jelly', 'Grandmother Bell'] },
    launcher: { kind: 'bubblevent', say: 'Bubbles!' }, mover: { kind: 'puffer', r: 2.6, say: 'Puffed!' }, fauna: ['turtles', 'fishschool'],
  },
  moon: {
    passages: { airlock: ['Airlock Seven', 'The White Tube', 'Mind the Vacuum'], panels: ['Solar Alley', 'The Blue Wings', 'Watt Street'] },
    landmarks: { rocket: ['The Pink Rocket', 'Beak One', 'The Last Bus Home'], earthrise: ['Earthrise', 'Home', 'The Blue Marble'], bigdish: ['The Big Ear', 'The Listener', 'Hello, Anybody?'] },
    launcher: { kind: 'thruster', say: 'Ignition!' }, mover: { kind: 'rover', r: 2.6, say: 'Roved over!' }, fauna: ['satellites'],
  },
  works: {
    passages: { pipes: ['Pipe Alley', 'The Boiler Walk', 'Under Pressure'], pendulums: ['The Hall of Pendulums', 'Tick Street', 'Between the Seconds'], cogs: ['Through the Works', 'Figure 7', 'The Gear Train'] },
    landmarks: { clocktower: ['The Tower of Quarter Past', 'Big Bill', 'The Late Shift'], engine: ['The Beam Engine', 'Hungry Harriet', 'The Great Flywheel'], cuckoo: ['The Cuckoo', 'The Two O’Clock Bird', 'On the Hour'], clockwork: ['The Prime Mover', 'Drawing No. 1', 'The Grand Escapement'] },
    launcher: { kind: 'steamvent', say: 'Steam!' }, mover: { kind: 'cogroll', r: 2.6, say: 'Geared down!' }, fauna: ['ornithopters'],
  },
  candy: {
    passages: { canes: ['Candy Cane Lane', 'The Peppermint Mile', 'Hook Street'], donuts: ['The Doughnut Tunnel', 'Glazed Avenue', 'Hole in One'] },
    landmarks: { cake: ['The Birthday Cake', 'Seven Tiers', 'Somebody’s Hundredth'], sundae: ['Mount Sundae', 'The Brain Freeze', 'The Big Scoop'], gumball: ['The Gumball Machine', 'One Penny', 'The Great Dispenser'] },
    launcher: { kind: 'jelly', say: 'Wobble!' }, mover: { kind: 'jawbreaker', r: 2.6, say: 'Jawbroken!' }, fauna: ['butterflies'],
  },
  dawn: {
    passages: { tusks: ['The Tusk Road', 'Old Ivory', 'Under the Elders'], handwall: ['The Wall of Hands', 'Everybody Was Here', 'The First Autographs'] },
    landmarks: { longnecks: ['The Long Family', 'Breakfast in the Clouds', 'Mother and Child, Mostly Mother'], mammoth: ['Old Woolly', 'The Hairy Hill', 'Somebody’s Grandfather'], eggnest: ['The Nest', 'Three Minutes Exactly', 'Do Not Wake'] },
    launcher: { kind: 'drum', say: 'Boom!' }, mover: { kind: 'dinoegg', r: 2.6, say: 'Scrambled!' }, fauna: ['pterosaurs'],
  },
  garden: {
    passages: { blades: ['In the Long Grass', 'The Green Dark', 'Between the Blades'], arbor: ['The Sweet Pea Arch', 'Tendril Row', 'The Climbing Mile'], sunflowers: ['Sunflower Avenue', 'The Yellow Mile', 'The Nodding Giants'] },
    landmarks: { daisytower: ['The Tallest Daisy', 'She Loves Me', 'The Lookout'], wateringcan: ['The Watering Can', 'Afternoon Showers', 'The Tin Cloud'], snail: ['The Commuter', 'Mind the Paint', 'Home, and Wherever It Goes'], windmill: ['The Seed Packet Mill', 'The Windmill on the Hill', 'Old Turner'] },
    launcher: { kind: 'mushroom', say: 'Boing!' }, mover: { kind: 'ladybird', r: 2.6, say: 'Seven spots, all of them on you!' }, fauna: ['dragonflies', 'bees'],
  },
  cavern: {
    passages: { shards: ['The Shard Gate', 'A Thousand Edges', 'Bright Teeth'], agates: ['Inside the Agate', 'Ring After Ring', 'The Banded Mile'] },
    landmarks: { crystalcrown: ['The Crown Below', 'The Queen Who Stayed Down', 'Seven Points'], splitstone: ['The Split Stone', 'What Was in It', 'The Open Secret'], gemwheel: ['The Hanging Jewel', 'Forty Thousand Carats', 'The Slow Sparkle'] },
    launcher: { kind: 'prismpad', say: 'Refracted!' }, mover: { kind: 'rollgem', r: 2.5, say: 'Cut and polished!' }, fauna: ['glowmoths'],
  },
  bazaar: {
    passages: { awnings: ['Awning Alley', 'The Street of Shade', 'Two for One'], horseshoes: ['The Hundred Arches', 'Keyhole Lane', 'The Weavers’ Gate'] },
    landmarks: { domes: ['The Blue Domes', 'The House of Tiles', 'The Sultana’s Second Home'], wishlamp: ['The Lamp', 'Three Wishes, Terms Apply', 'Do Not Rub'], caravan: ['The Late Caravan', 'Eleven Humps', 'The Long Delivery'] },
    launcher: { kind: 'rugpad', say: 'Up, rug!' }, mover: { kind: 'urn', r: 2.5, say: 'You break it, you buy it!' }, fauna: ['carpets'],
  },
  metro: {
    passages: { sungates: ['The Sunrise Gates', 'Opening Night', 'The Golden Mile'], finway: ['The Fin Walk', 'Chrome Street', 'Under the Eagles'] },
    landmarks: { sunspire: ['The Sun Spire', 'One Hundred and One Floors', 'The Needle and Thread'], globebird: ['She Who Holds the World', 'The Lobby Goddess', 'The Heavy Evening'], gramophone: ['The Loud Speaker', 'The Bandstand', 'Side B'] },
    launcher: { kind: 'lift', say: 'Going up!' }, mover: { kind: 'cab', r: 2.6, say: 'Taxi!' }, fauna: ['airships'],
  },
};

export const FLING = { reach: 5, run: 46 };                    // half-width of the plate, speed the rings are laid out for
/** Launch sizes, biggest first: upward speed, metres of road needed beyond the plate, tightest bend allowed there. Twisty roads get a smaller hop. */
const SIZES = [[14.5, 145, 1 / 170], [11, 112, 1 / 130], [11, 112, 1 / 85], [8.5, 86, 1 / 80], [8.5, 80, 1 / 48], [7, 64, 1 / 36]];
export const RING = { r: 4.4, tank: 0.12 };
const GLIDE = 12.4;                                            // average pull on a gliding bird, for placing rings on the arc it will fly

/** Add the level's own parts to a track. Original roads keep their old times honest: they get the scenery, but nothing that touches a bird. */
export function planWonders(track, biome, { play = true, goal = track.goal } = {}) {
  const W = WONDERS[biome], rng = makeRng(`${track.seed}/wonders/${biome}`), { N, ds, L } = track, at = (m) => Math.round(m / ds), end = goal ? goal - 60 : L - 70;
  const worst = (s, back, fwd) => { let m = 0; for (let j = -at(back); j <= at(fwd); j++) m = Math.max(m, Math.abs(track.kappa[mod(at(s) + j, N)])); return m; };
  const taken = track.ramps.map((r) => [r.s0 - 25, r.s1 + 105]).concat(track.splits.map((q) => [q.s0 - 45, q.s1 + 45])).concat((track.moments ?? []).map((q) => [q.s0 - 55, q.s1 + 40])), hits = (a, b, list) => list.some(([p, q]) => a < q && b > p);
  const lr = rng.fork('launch'), launchers = [], rings = [], flat = track.geysers.map((g) => [g.s - 12, g.s + 12]);
  for (let tries = 0; play && tries < 1200 && launchers.length < (L > 3800 ? 3 : L > 1900 ? 2 : 1); tries++) {
    const [v, need, bend] = SIZES[Math.floor(tries / 200)], s = lr.range(130, end - need - 40); if (worst(s, 20, need) > bend || hits(s - 25, s + need + 12, taken) || hits(s - 8, s + 8, flat)) continue;
    const q = { s, v, d: lr.range(-0.3, 0.3) * track.sample(s).half, w: FLING.reach, kind: W.launcher.kind, say: W.launcher.say, rings: [] }, base = track.heightAt(s, q.d); launchers.push(q); taken.push([s - 30, s + need + 20]);
    for (let k = 1; k <= 5; k++) {                                // on the arc, but never lower than a bird can reach on a road that climbs to meet it
      const t = (0.095 + k * 0.142) * (2 * v / GLIDE), g = s + FLING.run * t, c = track.sample(g), h = Math.max(base + v * t - 0.5 * GLIDE * t * t, track.heightAt(g, q.d) + 1.2), i = rings.length;
      rings.push({ i, s: mod(g, L), d: q.d, x: c.x - Math.cos(c.psi) * q.d, y: h + 1.2, z: c.z + Math.sin(c.psi) * q.d, psi: c.psi, r: RING.r, last: k === 5 }); q.rings.push(i);
    }
  }
  const pr = rng.fork('passages'), passages = [], names = Object.keys(W.passages), first = pr.int(0, names.length - 1), order = names.map((_, i) => names[(i + first) % names.length]), want = L > 4000 ? 4 : L > 2300 ? 3 : 2;
  for (let tries = 0; tries < 500 && passages.length < want; tries++) {
    const len = pr.range(100, 165) * (tries > 250 ? 0.6 : 1), s0 = pr.range(110, Math.max(111, end - len - 30)), s1 = s0 + len;
    if (hits(s0, s1, taken) || worst((s0 + s1) / 2, len / 2, len / 2) > 1 / 30) continue;
    const kind = order[passages.length % order.length]; passages.push({ kind, name: pr.pick(W.passages[kind]), s0, s1, seed: `${track.seed}/${kind}/${passages.length}`, side: pr.chance(0.5) ? 1 : -1 }); taken.push([s0 - 35, s1 + 35]);
  }
  const mr = rng.fork('movers'), movers = [];
  for (let tries = 0; play && tries < 600 && movers.length < (L > 3200 ? 4 : L > 1900 ? 3 : 2); tries++) {
    const s = mr.range(170, end - 40); if (hits(s - 14, s + 14, taken) || movers.some((m) => Math.abs(m.s - s) < (tries < 300 ? 170 : 100)) || track.geysers.some((g) => Math.abs(g.s - s) < 30) || track.pads.some((g) => Math.abs(g.s - s) < 20) || worst(s, 20, 10) > (tries < 400 ? 1 / 50 : 1 / 30)) continue;
    movers.push({ s, amp: track.sample(s).half - 1.5, period: mr.range(6, 9), phase: mr.next(), kind: W.mover.kind, r: W.mover.r, say: W.mover.say });
  }
  Object.assign(track, { passages, launchers, rings, movers, landmarks: placeLandmarks(track, W, rng.fork('landmarks')), fauna: W.fauna, wonderSeed: `${track.seed}/wonders/${biome}` });
  return track;
}

/** Where a moving hazard is across the road at a given time, metres right of centre. */
export const moverAt = (m, time) => m.amp * Math.sin((time / m.period + m.phase) * TAU);

/** The giants need open ground. The first stands where the grid can see it; the others spread out around the course. */
function placeLandmarks(track, W, rng) {
  const b = track.bounds, kinds = Object.keys(W.landmarks).map((k) => [rng.next(), k]).sort((p, q) => p[0] - q[0]).map(([, k]) => k), out = [], spots = [];
  const near = (x, z) => { let m = 1e9; for (let i = 0; i < track.N; i += 5) m = Math.min(m, sq(x - track.x[i]) + sq(z - track.z[i])); m = Math.sqrt(m); if (track.moments && offView(track, x, z) < 130) return 0; return track.moments && m < 400 ? Math.min(m, awayFrom(track, x, z, 0, 1e9)) : m; };   // the road as it is shown, too: a loop or a ride leaves the flat one
  for (let x = b.x0 - 220; x <= b.x1 + 220; x += 26) for (let z = b.z0 - 220; z <= b.z1 + 220; z += 26) { const n = near(x, z); if (n > 82 && n < 330) spots.push({ x: x + rng.range(-9, 9), z: z + rng.range(-9, 9), n }); }
  const o = track.sample(0);
  for (const kind of kinds) {
    let best = null, top = -Infinity;
    for (const q of spots) {
      if (out.some((p) => Math.hypot(p.x - q.x, p.z - q.z) < 270)) continue;
      const dx = q.x - o.x, dz = q.z - o.z, far = Math.hypot(dx, dz), ahead = (dx * Math.sin(o.psi) + dz * Math.cos(o.psi)) / far;
      const score = out.length ? -Math.abs(q.n - 120) * 0.01 + rng.next() * 1.5 : ahead * 3 - Math.abs(far - 300) / 110 - Math.max(0, q.n - 170) / 160;
      if (score > top) { top = score; best = q; }
    }
    if (!best) break;
    const room = Math.min(best.n - 24, 130), i = nearest(track, best.x, best.z);     // face the closest stretch of road
    out.push({ kind, name: rng.pick(W.landmarks[kind]), x: best.x, z: best.z, room, face: Math.atan2((out.length ? track.x[i] : o.x) - best.x, (out.length ? track.z[i] : o.z) - best.z), seed: `${track.seed}/${kind}` });
  }
  return out;
}
const nearest = (track, x, z) => { let m = 1e12, at = 0; for (let i = 0; i < track.N; i += 5) { const d = sq(x - track.x[i]) + sq(z - track.z[i]); if (d < m) { m = d; at = i; } } return at; };

/** One step of everything here that can touch a bird. Called by RaceSim after the bird has moved. */
export function touchWonders(r, track, time, dt, fling) {
  if (r.wonderT > 0) r.wonderT -= dt;
  if (track.launchers) for (const q of track.launchers) if (r.grounded && !(r.wonderT > 0) && Math.abs(r.s - q.s) < 3.4 && Math.abs(r.d - q.d) < q.w && r.fwd > 12) { fling(r, q.v); r.wonderT = 1; r.events.push({ type: 'fling', say: q.say }); }
  if (!r.grounded && track.rings?.length) for (const q of track.rings) {
    const gap = mod(r.s - q.s + track.L / 2, track.L) - track.L / 2; if (gap < 0 || gap > Math.max(1, r.speed * dt * 1.5) || r.ringAt === q.i || Math.hypot(r.d - q.d, r.y + 1.2 - q.y) > q.r) continue;
    r.ringRun = r.ringAt === q.i - 1 && r.ringRun ? r.ringRun + 1 : 1; r.ringAt = q.i; r.tank = Math.min(r.T.tankMax, r.tank + RING.tank); r.stats.rings = (r.stats.rings ?? 0) + 1; r.events.push({ type: 'ring', n: r.ringRun, i: q.i });
  }
  if (r.grounded) r.ringAt = undefined;
  if (track.movers && !(r.wonderT > 0)) for (const m of track.movers) {
    if (Math.abs(r.s - m.s) > m.r + 1.2) continue; const d = moverAt(m, time), gap = Math.hypot(r.s - m.s, r.d - d); if (gap > m.r + 0.6 || r.y - track.heightAt(r.s, r.d) > 3.4) continue;
    const c = track.sample(r.s), side = Math.sign(r.d - d) || 1; r.vx = r.vx * 0.74 - Math.cos(c.psi) * side * 9; r.vz = r.vz * 0.74 + Math.sin(c.psi) * side * 9; r.wonderT = 1.4;
    if (r.drift.mode === 'drift') { Object.assign(r.drift, { mode: 'none', charge: 0, tier: 0 }); r.events.push({ type: 'driftEnd', tier: 0 }); } r.events.push({ type: 'wall', force: 0.6, side: -side }, { type: 'bonk', say: m.say, kind: m.kind });
  }
}

/** Lay out where a rival should be to miss the moving hazards ahead: null when the way is clear. */
export function dodge(track, s, d, v, time) {
  for (const m of track.movers ?? []) { const gap = mod(m.s - s, track.L); if (gap > 55) continue; const x = moverAt(m, time + gap / Math.max(v, 8)); if (Math.abs(x - d) < m.r + 2) return clamp(x + (x > 0 ? -1 : 1) * (m.r + 3.2), -m.amp, m.amp); }
  return null;
}
