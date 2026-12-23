// The five hangouts, one per chapter: where everything stands. Plain data, so the rules can be tested without a screen. Metres; you arrive at `start` facing +z.
//   solids: [skin, x, z, half width or radius, half depth (0 = round), height, options]. Tops you can reach are walkable.
//   bounce: [x, z, radius, height, throw]   ice: [x, z, radius]   vents: [x, z, radius, lift height]   water: [x, z, radius]
//   feathers: [x, y, z], five to find. spots: what you can use.
//   court: [x, z], a half court whose hoop stands over the painted key at its outer edge and faces the camp. fisher: [x, z], who buys fish, and [x, z], the counter. games: which party games stand in the arcade.
export const R = 46, COURT_W = 13, COURT_D = 12.4;
export const PLACES = [
  { id: 'pond', name: 'The Lily Pad', sub: 'Nana\'s end of the water', biome: 'boardwalk', style: 'liquid', land: ['#57b86a', '#4da860'], water: ['#1a8fb0', '#38bcc4', '#a8f0e4'], tint: { ink: ['#ff8fb8', '#ff5a9e', '#8a5cff', '#1fc7b6', '#ffd34d'], horizon: '#ffb08a' },
    start: [0, -37], court: [14.5, -28.5], fisher: [[2.8, -6.2], [5.4, -6.2]],
    games: ['hoops', 'fishing', 'hotEgg'],
    pool: [0, 9, 12.5], shop: 'Webbed Feat', tuner: 'Nana\'s caravan',
    spots: { tune: [-17, -8, 3.4], wear: [17, -9, 3.4], board: [0, -14.5, 2.8] },
    solids: [['caravan', -21, -6.5, 3.4, 1.8, 3.6], ['stall', 21, -8.5, 2.6, 1.6, 3.4], ['board', 0, -12.8, 2.6, 0.3, 3.4],
      ['pad', -8, 3, 1.7, 0, 0.3], ['pad', -5, 7.6, 1.6, 0, 0.35], ['pad', -1.2, 10.6, 2.6, 0, 0.4], ['pad', 5, 13, 1.6, 0, 0.35], ['pad', 8.4, 16.6, 1.6, 0, 0.3],
      ['trunk', -21, 18, 1.7, 0, 13], ['branch', -17.5, 17, 1.7, 0, 1.4], ['branch', -18.6, 21.2, 1.7, 0, 2.9], ['branch', -23, 21.6, 1.7, 0, 4.4], ['branch', -24.6, 17, 1.9, 0, 5.9], ['stage', 20, 18, 5, 0, 0.6], ['bench', -8, -10.5, 1.7, 0.5, 0.8], ['bench', 9, -10.5, 1.7, 0.5, 0.8], ['lamp', -11, -20, 0.6, 0, 6], ['lamp', 11, -20, 0.6, 0, 6], ['lamp', 27, 4, 0.6, 0, 6], ['lamp', -28, 4, 0.6, 0, 6]],
    bounce: [[12.5, 1, 1.7, 0.5, 14], [-13, 24, 1.7, 0.5, 14]], ice: [], vents: [], feathers: [[-1.2, 1.6, 10.6], [-24.6, 7.2, 17], [12.5, 6.2, 1], [-23, 1.2, -10.5], [23.5, 1.9, 21.5]] },
  { id: 'marsh', name: 'Joan\'s Yard', sub: 'Pumps, tires and tea', biome: 'boardwalk', style: 'liquid', land: ['#5a7a48', '#547244'], water: ['#2f6a4a', '#4f9a62', '#d6f0a0'], tint: { ink: ['#8fd14a', '#2f9a5a', '#1f5a6a', '#ffd34d', '#c0e060'], horizon: '#d8d06a' },
    start: [0, -37], court: [14.5, -28.5], fisher: [[15, -1.5], [17.5, -1.5]],
    games: ['hoops', 'fishing', 'hotEgg', 'bumperNest', 'rollOut', 'flamingoal'],
    pool: [15, 11, 9.5], shop: 'The Thrift Bus', tuner: 'Joan\'s garage',
    spots: { tune: [-17, -7, 3.6], wear: [17.5, -11.5, 3.4], board: [2, -15.5, 2.8] },
    solids: [['garage', -22.5, -6, 4, 4, 4.4], ['bus', 18, -16, 5, 1.7, 3.3], ['board', 2, -13.8, 2.6, 0.3, 3.4],
      ['crate', -10.5, 8.5, 1.1, 1.1, 1.3], ['pipe', -10, 14, 12, 0.9, 2.6], ['pump', -20, 14, 1.8, 0, 5], ['pump', -6, 18.5, 1.8, 0, 5], ['pump', 4, 26, 1.8, 0, 5], ['crate', -27, 5, 1.3, 1.3, 1.4], ['crate', -27, 8, 1.3, 1.3, 2.9], ['gantry', -27.5, 12.5, 1.9, 2, 4.4],
      ['crate', 24.4, -16, 1.1, 1.1, 1.5], ['tires', -12, -19, 1.1, 0, 1.5], ['tires', -14.3, -18, 1.1, 0, 0.8], ['drum', 9, -4, 0.8, 0, 1.4], ['drum', 10.8, -4.6, 0.8, 0, 1.4], ['drum', 28, 1, 0.8, 0, 1.4], ['lamp', -6, -20, 0.6, 0, 6], ['lamp', 28, -6, 0.6, 0, 6], ['lamp', 0, 32, 0.6, 0, 6]],
    bounce: [[0, 2.5, 1.7, 0.7, 13], [-3.5, 8, 1.7, 0.7, 15], [24, 24, 1.8, 0.7, 14]], ice: [], vents: [], feathers: [[-10, 3.9, 14], [-27.5, 5.7, 12.5], [-3.5, 7.2, 8], [18, 4.6, -16], [6.5, 1.2, 28]] },
  { id: 'lagoon', name: 'The Backlot', sub: 'Channel Five, behind the scenery', biome: 'salt', style: 'liquid', land: ['#c98aa8', '#c08098'], water: ['#1f7fc0', '#3fb0e0', '#c8f4ff'], tint: { ink: ['#ff2d86', '#ff7a14', '#ffc61a', '#5b2a7d', '#12b5a6'], horizon: '#ff9a6a' },
    start: [0, -37], court: [14.5, -28.5], fisher: [[13, 0], [15.6, 0]],
    games: ['hoops', 'fishing', 'hotEgg', 'bumperNest', 'rollOut', 'flamingoal', 'danceOff', 'shrimpStorm', 'paintPond', 'golf'],
    pool: [13, 13, 10], shop: 'Hair and Makeup', tuner: 'The prop shop',
    spots: { tune: [-18, -9.5, 3.4], wear: [18.5, -9.5, 3.4], board: [0, -15.5, 2.8] },
    solids: [['garage', -23, -9, 3.6, 3.8, 4.2], ['trailer', 23.4, -9, 2.8, 4.4, 3.3], ['board', 0, -13.8, 2.6, 0.3, 3.4],
      ['stage', -13, 13, 6.2, 0, 1], ['flat', -13, 21, 7, 0.4, 7], ['flat', 13, 25.6, 9, 0.4, 6], ['crate', -24.4, 5, 1.2, 1.2, 1.4], ['crate', -27, 6.6, 1.2, 1.2, 2.9], ['trailer', -27, 13, 2, 4.4, 3.3], ['camera', -4.5, 4.5, 0.9, 0, 3], ['camera', -21, 4, 0.9, 0, 3], ['crate', 4, 1, 1.1, 1.1, 1.2], ['crate', 23.4, -14.9, 1.1, 1.1, 1.5], ['palm', 5.5, -21, 0.7, 0, 7], ['palm', -8, -22, 0.7, 0, 7], ['palm', 28, 5, 0.7, 0, 7], ['palm', 0, 24, 0.7, 0, 7]],
    bounce: [[-27, -18, 2, 0.6, 14], [8, -4.5, 2, 0.6, 14], [27, 20, 2, 0.6, 15]], ice: [], vents: [], feathers: [[8, 6.3, -4.5], [-27, 4.6, 13], [23.4, 4.6, -9], [-13, 1.4, 23.4], [27, 7.2, 20]] },
  { id: 'world', name: 'Federation Square', sub: 'Skates may be required', biome: 'frozen', style: 'glass', land: ['#cfe2f6', '#c4daf2'], water: ['#2f6fb0', '#5aa4dc', '#e8f8ff'],
    start: [0, -37], court: [14.5, -29], fisher: [[21, 3.5], [18.4, 3.5]],
    games: ['hoops', 'fishing', 'hotEgg', 'bumperNest', 'rollOut', 'flamingoal', 'danceOff', 'shrimpStorm', 'paintPond', 'golf', 'baseball', 'longShot', 'kingNest', 'hotTiles'],
    pool: [21, 14, 7.5], shop: 'Ilse, tailor', tuner: 'Sprocket and Blade',
    spots: { tune: [-18.5, -10.5, 3.4], wear: [18.5, -10.5, 3.4], board: [0, -15.5, 2.8] },
    solids: [['garage', -23.5, -10, 3.6, 3.8, 4.2], ['stall', 22.6, -10, 2.6, 1.6, 3.4], ['board', 0, -13.8, 2.6, 0.3, 3.4],
      ['statue', 0, 7, 1.7, 0, 6], ['bandstand', -22, 15, 4.6, 0, 0.7], ['iceblock', -9, 23.5, 1.7, 1.7, 1.4], ['iceblock', -5.4, 25.4, 1.7, 1.7, 2.9], ['iceblock', -1.4, 26.6, 1.9, 1.9, 4.4], ['iceblock', 3.2, 27.2, 2.2, 1.9, 5.9], ['pillar', -12, -20, 0.9, 0, 8], ['pillar', 12, -20, 0.9, 0, 8], ['pillar', 28.5, 1, 0.9, 0, 8], ['pillar', -29, 3, 0.9, 0, 8], ['bench', -6, -11, 1.7, 0.5, 0.8], ['bench', 7, -11, 1.7, 0.5, 0.8]],
    bounce: [], ice: [[0, 7, 12.5]], vents: [[13.6, 26.5, 1.8, 8]], feathers: [[0, 1.2, 10.2], [3.2, 7.2, 27.2], [13.6, 8.4, 26.5], [-25.5, 1.2, 20], [-28, 1.2, -6]] },
  { id: 'apex', name: 'The Last Camp', sub: 'One night below the summit', biome: 'salt', style: 'space', land: ['#4a3a72', '#443468'], water: ['#3a1f7a', '#7a3fc0', '#ffc8f4'],
    start: [0, -37], court: [14.5, -30.5], fisher: [[2.6, -0.5], [5.2, -0.5]],
    games: ['hoops', 'fishing', 'hotEgg', 'bumperNest', 'rollOut', 'flamingoal', 'danceOff', 'shrimpStorm', 'paintPond', 'golf', 'baseball', 'longShot', 'kingNest', 'hotTiles', 'skipBeak', 'brawl', 'ops', 'royale'],
    pool: [0, 13, 10.5], shop: 'Duke\'s wardrobe', tuner: 'Joan\'s truck',
    spots: { tune: [-17.5, -8.5, 3.6], wear: [17.5, -8.5, 3.4], board: [0, -14.5, 2.8] },
    solids: [['truck', -22.5, -8, 3.8, 2.2, 3.4], ['stall', 21.6, -8, 2.6, 1.6, 3.4], ['board', 0, -12.8, 2.6, 0.3, 3.4],
      ['van', 21, 14, 3.4, 1.8, 3.4], ['tent', -21, 6, 2.6, 0, 3.6], ['tent', -23.5, 13.5, 2.6, 0, 3.6], ['rock', 21, 17.6, 1.4, 0, 1.5], ['campfire', -13.5, 2, 1.1, 0, 0.5], ['rock', -13, 25.5, 2.3, 0, 1.4], ['rock', -7.6, 28, 2, 0, 3], ['rock', -2, 29.5, 1.9, 0, 4.5, { from: 3.3 }], ['rock', 4, 29.8, 1.9, 0, 6, { from: 4.8 }], ['rock', 10, 28.4, 2, 0, 7.5, { from: 6.3 }], ['crystal', 28.5, 2, 1.1, 0, 5], ['crystal', -30, -1, 1.1, 0, 5], ['crystal', 10, -22, 0.9, 0, 4], ['crystal', -10, -22, 0.9, 0, 4]],
    bounce: [], ice: [], vents: [[24, 23, 1.9, 10], [-28.5, 20, 1.9, 9]], feathers: [[10, 8.9, 28.4], [24, 10.4, 23], [-28.5, 9.4, 20], [21, 4.8, 14], [-21, 1.2, 9.6]] },
];
/** The arcade: a cabinet per party game, in one row facing the way in, or two rows facing each other. */
for (const P of PLACES) {
  const n = P.games.length, a = n > 8 ? Math.ceil(n / 2) : n, x0 = n > 16 ? -7.4 : -8.4, gap = n > 16 ? 2.15 : 2.35; P.cabinets = P.games.map((id, i) => (i < a ? { id, x: x0 - i * gap, z: -24.6, turn: Math.PI } : { id, x: x0 - (i - a) * gap, z: -37.4, turn: 0 }));
  P.hoop = { x: P.court[0], z: P.court[1] - COURT_D / 2 + 3.4, dx: 0, dz: -1 }; P.solids.push(['hoop', P.hoop.x, P.hoop.z - 2.6, 0.35, 0, 6], ['fishstand', ...P.fisher[1], 1.3, 0.6, 1.1], ...P.cabinets.map((c) => ['cabinet', c.x, c.z, 0.85, 0.6, 2.7]));
}
export const placeOf = (li) => PLACES[li];
/** Which fish live where. The gold one turns up anywhere, seldom. */
export const NAMES = { tune: 'Upgrades', wear: 'Cosmetics', board: 'Race board', fish: 'Fishing', court: 'Flamingsketball', games: 'Party games', sell: 'Sell fish' };
