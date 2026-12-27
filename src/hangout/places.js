// The ten hangouts, one per chapter: where everything stands. Plain data, so the rules can be tested without a screen. Metres; you arrive at `start` facing +z. The shops, the board, the court and the arcade are placed by plans.js.
//   solids: [skin, x, z, half width or radius, half depth (0 = round), height, options]. Tops you can reach are walkable.
//   bounce: [x, z, radius, height, throw]   ice: [x, z, radius]   vents: [x, z, radius, lift height]   water: [x, z, radius]
//   feathers: [x, y, z], five to find. spots: what you can use.
//   court: a half court whose hoop stands over the painted key at its outer edge and faces the camp. fisher: [x, z], who buys fish, and [x, z], the counter. games: which party games stand in the arcade.
import { grow } from './grow.js';
import { PLANS } from './plans.js';
export const R = 46, COURT_W = 13, COURT_D = 12.4;
/** Everything the arcades ever got, which is what every town on the road has. */
const EVERY = ['hoops', 'fishing', 'hotEgg', 'bumperNest', 'rollOut', 'flamingoal', 'danceOff', 'shrimpStorm', 'paintPond', 'golf', 'baseball', 'tennis', 'soccer', 'longShot', 'kingNest', 'hotTiles', 'skipBeak', 'brawl', 'ops', 'royale', 'decathlon', 'flootball', 'flockcar', 'formula', 'quiz', 'kingdom'];
export const PLACES = [
  { id: 'pond', name: 'The Lily Pad', sub: 'Nana\'s end of the water', biome: 'boardwalk', style: 'liquid', land: ['#57b86a', '#4da860'], water: ['#1a8fb0', '#38bcc4', '#a8f0e4'], tint: { ink: ['#ff8fb8', '#ff5a9e', '#8a5cff', '#1fc7b6', '#ffd34d'], horizon: '#ffb08a' },
    fisher: [[2.8, -6.2], [5.4, -6.2]],
    games: ['hoops', 'fishing', 'hotEgg', 'decathlon'],
    pool: [0, 9, 12.5], shop: 'Webbed Feat', tuner: 'Nana\'s caravan',
    solids: [['pad', -8, 3, 1.7, 0, 0.3], ['pad', -5, 7.6, 1.6, 0, 0.35], ['pad', -1.2, 10.6, 2.6, 0, 0.4], ['pad', 5, 13, 1.6, 0, 0.35], ['pad', 8.4, 16.6, 1.6, 0, 0.3],
      ['trunk', -21, 18, 1.7, 0, 13], ['branch', -17.5, 17, 1.7, 0, 1.4], ['branch', -18.6, 21.2, 1.7, 0, 2.9], ['branch', -23, 21.6, 1.7, 0, 4.4], ['branch', -24.6, 17, 1.9, 0, 5.9], ['lilystage', 20, 18, 5, 0, 0.6]],
    bounce: [[12.5, 1, 1.7, 0.5, 14], [-13, 24, 1.7, 0.5, 14]], ice: [], vents: [], feathers: [[-1.2, 1.6, 10.6], [-24.6, 7.2, 17], [12.5, 6.2, 1], [-23, 1.2, -10.5], [23.5, 1.9, 21.5]] },
  { id: 'marsh', name: 'Joan\'s Yard', sub: 'Pumps, tires and tea', biome: 'boardwalk', style: 'liquid', land: ['#5a7a48', '#547244'], water: ['#2f6a4a', '#4f9a62', '#d6f0a0'], tint: { ink: ['#8fd14a', '#2f9a5a', '#1f5a6a', '#ffd34d', '#c0e060'], horizon: '#d8d06a' },
    fisher: [[15, -1.5], [17.5, -1.5]],
    games: ['hoops', 'fishing', 'hotEgg', 'decathlon', 'bumperNest', 'rollOut', 'flamingoal'],
    pool: [15, 11, 9.5], shop: 'The Thrift Bus', tuner: 'Joan\'s garage',
    solids: [['pipe', -10, 14, 12, 0.9, 2.6], ['pump', -20, 14, 1.8, 0, 5], ['pump', -6, 18.5, 1.8, 0, 5], ['pump', 4, 26, 1.8, 0, 5], ['gantry', -27.5, 12.5, 1.9, 2, 4.4],
      ['tires', -12, -19, 1.1, 0, 1.5], ['tires', -14.3, -18, 1.1, 0, 0.8], ['cannon', -13.5, 2.2, 1.5, 0, 1.9], ['drum', 9, -4, 0.8, 0, 1.4], ['drum', 10.8, -4.6, 0.8, 0, 1.4], ['drum', 28, 1, 0.8, 0, 1.4]],
    bounce: [[0, 2.5, 1.7, 0.7, 13], [-3.5, 8, 1.7, 0.7, 15], [24, 24, 1.8, 0.7, 14]], ice: [], vents: [], feathers: [[-10, 3.9, 14], [-27.5, 5.7, 12.5], [-3.5, 7.2, 8], [18, 4.6, -16], [6.5, 1.2, 28]] },
  { id: 'lagoon', name: 'The Backlot', sub: 'Channel Five, behind the scenery', biome: 'salt', style: 'liquid', land: ['#c98aa8', '#c08098'], water: ['#1f7fc0', '#3fb0e0', '#c8f4ff'], tint: { ink: ['#ff2d86', '#ff7a14', '#ffc61a', '#5b2a7d', '#12b5a6'], horizon: '#ff9a6a' },
    fisher: [[13, 0], [15.6, 0]],
    games: ['hoops', 'fishing', 'hotEgg', 'decathlon', 'bumperNest', 'rollOut', 'flamingoal', 'danceOff', 'shrimpStorm', 'paintPond', 'golf', 'tennis'],
    pool: [13, 13, 10], shop: 'Hair and Makeup', tuner: 'The prop shop',
    solids: [['studio', -6, 36, 7, 4, 8], ['stage', -13, 13, 6.2, 0, 1], ['flat', -13, 21, 7, 0.4, 7], ['flat', 13, 25.6, 9, 0.4, 6], ['trailer', -27, 13, 2, 4.4, 3.3], ['camera', -4.5, 4.5, 0.9, 0, 3], ['camera', -21, 4, 0.9, 0, 3]],
    bounce: [[-27, -18, 2, 0.6, 14], [8, -4.5, 2, 0.6, 14], [27, 20, 2, 0.6, 15]], ice: [], vents: [], feathers: [[8, 6.3, -4.5], [-27, 4.6, 13], [-23.4, 4.6, -9], [-13, 1.4, 23.4], [27, 7.2, 20]] },
  { id: 'world', name: 'Federation Square', sub: 'Skates may be required', biome: 'frozen', style: 'glass', land: ['#cfe2f6', '#c4daf2'], water: ['#2f6fb0', '#5aa4dc', '#e8f8ff'],
    fisher: [[21, 3.5], [18.4, 3.5]],
    games: ['hoops', 'fishing', 'hotEgg', 'decathlon', 'bumperNest', 'rollOut', 'flamingoal', 'danceOff', 'shrimpStorm', 'paintPond', 'golf', 'tennis', 'soccer', 'baseball', 'flootball', 'longShot', 'kingNest', 'hotTiles'],
    pool: [21, 14, 7.5], shop: 'Ilse, tailor', tuner: 'Sprocket and Blade',
    solids: [['snowgate', -16, 34, 4, 1.4, 5], ['statue', 0, 7, 1.7, 0, 6], ['bandstand', -22, 15, 4.6, 0, 0.7], ['iceblock', -9, 23.5, 1.7, 1.7, 1.4], ['iceblock', -5.4, 25.4, 1.7, 1.7, 2.9], ['iceblock', -1.4, 26.6, 1.9, 1.9, 4.4], ['iceblock', 3.2, 27.2, 2.2, 1.9, 5.9]],
    bounce: [], ice: [[0, 7, 12.5]], vents: [[13.6, 26.5, 1.8, 8]], feathers: [[0, 1.2, 10.2], [3.2, 7.2, 27.2], [13.6, 8.4, 26.5], [-25.5, 1.2, 20], [-28, 1.2, -6]] },
  { id: 'apex', name: 'The Last Camp', sub: 'One night below the summit', biome: 'salt', style: 'space', land: ['#4a3a72', '#443468'], water: ['#3a1f7a', '#7a3fc0', '#ffc8f4'],
    fisher: [[2.6, -0.5], [5.2, -0.5]],
    games: EVERY,
    pool: [0, 13, 10.5], shop: 'Duke\'s wardrobe', tuner: 'Joan\'s truck',
    solids: [['starpost', -33.4, 6.4, 1.2, 0, 7], ['van', 21, 14, 3.4, 1.8, 3.4], ['tent', -21, 6, 2.6, 0, 3.6], ['tent', -23.5, 13.5, 2.6, 0, 3.6], ['rock', 21, 17.6, 1.4, 0, 1.5], ['campfire', -13.5, 2, 1.1, 0, 0.5], ['rock', -13, 25.5, 2.3, 0, 1.4], ['rock', -7.6, 28, 2, 0, 3], ['rock', -2, 29.5, 1.9, 0, 4.5, { from: 3.3 }], ['rock', 4, 29.8, 1.9, 0, 6, { from: 4.8 }], ['rock', 10, 28.4, 2, 0, 7.5, { from: 6.3 }]],
    bounce: [], ice: [], vents: [[24, 23, 1.9, 10], [-28.5, 20, 1.9, 9]], feathers: [[10, 8.9, 28.4], [24, 10.4, 23], [-28.5, 9.4, 20], [21, 4.8, 14], [-21, 1.2, 9.6]] },
  // ---------- act two: the towns along the Long Way Round
  { id: 'motel', name: 'The Halfway Motel', sub: 'Forty beds, all made', biome: 'salt', style: 'poster', land: ['#e8b070', '#e2a662'], water: ['#0fb0c8', '#4fe0e0', '#e8fffa'], rim: '#fff3d1', tint: { ink: ['#ff5a3a', '#ff9a3d', '#ffd34d', '#0fb8ae', '#c2185b'], horizon: '#ffb36a' },
    fisher: [[13, 0], [15.6, 0]], games: EVERY,
    pool: [13, 13, 9.5], shop: 'Lost and Found', tuner: 'Halfway Garage',
    solids: [['pinhall', 12, 32, 5, 2.6, 6], ['motel', -20.5, 20, 9, 3, 4], ['icebox', -8.4, 16.4, 1.1, 1.1, 1.4], ['icebox', -8.4, 20.6, 1.2, 1.2, 2.8], ['neon', 26.5, -2.5, 0.6, 0, 10], ['shrimp', 1, 27, 2.6, 0, 9], ['pickup', -27, 6, 2, 3.4, 1.5]],
    bounce: [[-5, 6, 1.9, 0.7, 14], [26.5, -18, 1.9, 0.7, 14], [-12, 31, 1.9, 0.7, 15]], ice: [], vents: [], feathers: [[-15, 5.2, 20], [-5, 6.3, 6], [1, 1.2, 31.2], [-27, 2.7, 6], [26.5, 6.3, -18]] },
  { id: 'front', name: 'Pigeon Post', sub: 'Still open. Mind the trench', biome: 'war', style: 'comic', land: ['#8a8a56', '#82824e'], water: ['#5a6a4a', '#8a9a62', '#e0e8b0'], rim: '#c8a86a', tint: { ink: ['#6b7430', '#c8945a', '#8a90a0', '#ff6b5e', '#ffd34d'], horizon: '#e8c890' },
    fisher: [[2.6, -0.5], [5.2, -0.5]], games: EVERY,
    pool: [-1, 12, 9], shop: 'Quartermaster', tuner: 'Field workshop',
    solids: [['bags', 12.4, 15, 2, 1.1, 1.3], ['bags', 14.6, 19.4, 1.6, 1.6, 2.7], ['lookout', 20, 21.4, 2.6, 2.6, 4.2], ['bags', -15.4, 18, 1.1, 1.8, 1.2], ['tank', -21, 17, 3.4, 2.3, 2.5], ['biplane', 16, 33.6, 4, 2.4, 3], ['loft', 4, 28, 3.4, 2, 5], ['flag', -8, 26, 0.3, 0, 11],
      ['bags', -28, 4, 1.1, 3.4, 1.3], ['bags', 27.6, 6, 1.1, 3, 1.3]],
    bounce: [[24, 0, 1.9, 0.6, 14], [-14, 27, 1.9, 0.6, 14]], ice: [], vents: [], feathers: [[20, 5.4, 21.4], [-21, 3.7, 17], [24, 6.2, 0], [-14, 6.2, 27], [4, 1.2, 31.6]] },
  { id: 'city', name: 'The Rooftops', sub: 'Low Town, forty floors up', biome: 'concrete', style: 'blacklight', land: ['#3a2f5c', '#342a54'], water: ['#1a3a8a', '#3f7ae0', '#c8e0ff'], rim: '#19b8ff',
    fisher: [[14.5, 0], [17.1, 0]], games: EVERY,
    pool: [15, 12, 8.6], shop: 'Neon Threads', tuner: 'Night Shift Motors',
    solids: [['clocktower', -2, 21, 3.2, 3.2, 15], ['aircon', -10.4, 10, 1.5, 1.5, 1.4], ['aircon', -14.2, 11.6, 1.6, 1.6, 2.8], ['watertower', -18.8, 14.4, 2.5, 0, 4.2], ['billboard', -24, 24, 6, 0.5, 7], ['skylight', 4.4, 3, 2, 2, 0.6], ['skylight', -6, 1, 2, 2, 0.6],
      ['neonramp', 14, 33.4, 4, 1.6, 5], ['aerial', 9, 26, 0.4, 0, 9]],
    bounce: [], ice: [], vents: [[-27, 8, 1.9, 9], [27, 22, 1.9, 10]], feathers: [[-18.8, 5.4, 14.4], [-27, 9.4, 8], [27, 10.4, 22], [-2, 1.2, 26], [-24, 1.2, 27]] },
  { id: 'light', name: 'Lighthouse Point', sub: 'Soup is on the stove', biome: 'boardwalk', style: 'liquid', land: ['#7a9a7a', '#729272'], water: ['#1f4f7a', '#3f86b0', '#e0f4ff'], rim: '#dfe6f2', tint: { ink: ['#22407a', '#3f86b0', '#7fb8d0', '#ffd98a', '#5a4a8a'], horizon: '#ffb89a' },
    fisher: [[10, -1], [12.6, -1]], games: EVERY,
    pool: [12, 13, 10.5], shop: 'The Net Loft', tuner: 'The boathouse',
    solids: [['lighthouse', -16, 17, 3.2, 0, 17], ['searock', -9.4, 14.6, 1.7, 0, 1.4], ['searock', -8.4, 19, 1.7, 0, 2.8], ['searock', -10.4, 23.4, 1.7, 0, 4.2], ['searock', -15, 25.4, 2, 0, 5.6], ['boat', -27, 6, 2, 3.8, 1.5], 
      ['jetty', 0, 33.8, 3.6, 2, 3]],
    bounce: [[26.6, -18, 1.9, 0.6, 14]], ice: [], vents: [[26, 25, 1.9, 9]], feathers: [[-15, 6.8, 25.4], [-27, 2.7, 6], [26, 9.4, 25], [26.6, 6.2, -18], [-22.6, 1.2, 17]] },
  { id: 'edge', city: true, name: 'The Edge of the Map', sub: 'Here be everybody', biome: 'salt', style: 'space', land: ['#ecdcb0', '#e6d5a6'], water: ['#2f8fb8', '#6fd0e0', '#ffffff'], rim: '#a8683a', tint: { horizon: '#5b2a7d' },
    fisher: [[2.6, -0.5], [5.2, -0.5]], games: EVERY,
    pool: [0, 13, 10.5], shop: 'The Contessa\'s trunk', tuner: 'Nana\'s caravan',
    solids: [['fold', -14, 25.5, 2.3, 0, 1.4], ['fold', -8.8, 28, 2, 0, 2.9], ['fold', -3.2, 29.5, 1.9, 0, 4.4, { from: 3.2 }], ['fold', 2.8, 29.8, 1.9, 0, 5.9, { from: 4.7 }], ['pin', 8.8, 28.6, 2, 0, 7.4, { from: 6.4 }], ['serpent', -23, 14, 3, 0, 6], ['compass', 21, 14, 4.6, 0, 0.6], ['table', -8.4, 1, 3.6, 1, 1],
      ['tent', -27.6, 3, 2.4, 0, 3.6], ['tent', 27.6, 3, 2.4, 0, 3.6], ['dragonnest', 17.5, 33.4, 3.8, 2.6, 4]],
    bounce: [], ice: [], vents: [[25, 24, 1.9, 10], [-28.5, 22, 1.9, 9]], feathers: [[8.8, 8.8, 28.6], [25, 10.4, 24], [-28.5, 9.4, 22], [21, 1.8, 14], [-23, 1.2, 9.4]] },
];
/** The one cabinet in every arcade that holds all the short minigames. */
export const SPECIALS = 'minis';
/** Puts the shops, the board, the court, the arcade and the small things where this place's own plan wants them. */
for (const P of PLACES) {
  const L = PLANS[P.id], round = (v) => +v.toFixed(2), quarter = (t) => Math.abs(Math.sin(t)) > 0.95, before = ([x, z, hx, hz, , t], far, side = 0) => { const d = (hz ? (quarter(t) ? hx : hz) : hx) + far; return [round(x + Math.sin(t) * d + Math.cos(t) * side), round(z + Math.cos(t) * d - Math.sin(t) * side)]; };
  P.start = L.start; P.court = L.court ?? [0, -5000]; P.pal = L.pal; P.keep = { tune: [...before(L.tune, 3, 1.5), L.tune[5]], wear: [...before(L.wear, 3, -1.5), L.wear[5]] }; P.spots = { tune: [...before(L.tune, 2.4), 3.4], wear: [...before(L.wear, 2.4), 3.4], board: [round(L.board[0] - Math.sin(L.board[1 + 1]) * 1.7), round(L.board[1] - Math.cos(L.board[2]) * 1.7), 2.8] };
  P.solids.push(['tune', ...L.tune.slice(0, 5), { turn: L.tune[5] }], ['wear', ...L.wear.slice(0, 5), { turn: L.wear[5] }], ['board', L.board[0], L.board[1], 2.6, 0.3, 3.4, { turn: L.board[2] + Math.PI }], ...L.lamps.map(([x, z], i) => ['lamp', x, z, 0.6, 0, 6, { i }]), ...L.seats.map(([x, z]) => ['seat', x, z, 1.7, 0.5, 0.8]), ...L.boxes.map(([x, z, w, h]) => ['box', x, z, w, w, h]));
  const all = [...P.games, SPECIALS]; P.cabinets = all.map((id, i) => { const [x, z, turn] = L.cabs(i, all.length); return { id, x: round(x), z: round(z), turn }; });
  P.hoop = { x: P.court[0], z: P.court[1] - COURT_D / 2 + 3.4, dx: 0, dz: -1 }; P.solids.push(...(L.court ? [['hoop', P.hoop.x, P.hoop.z - 2.6, 0.35, 0, 6]] : []), ['fishstand', ...P.fisher[1], 1.3, 0.6, 1.1], ...P.cabinets.map((c) => ['cabinet', c.x, c.z, ...(Math.abs(Math.sin(c.turn * 2)) > 0.1 ? [0.8, 0] : quarter(c.turn) ? [0.6, 0.85] : [0.85, 0.6]), 2.7]));
}
PLACES.forEach((P, li) => grow(P, li));
export const placeOf = (li) => PLACES[li];
/** Which fish live where. The gold one turns up anywhere, seldom. */
export const NAMES = { act: 'Attraction', tune: 'Upgrades', wear: 'Cosmetics', board: 'Race board', fish: 'Fishing', court: 'Flamingsketball', games: 'Party games', sell: 'Sell fish' };
