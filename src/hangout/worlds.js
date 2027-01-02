// The open worlds of the story, one around each hangout up to Lighthouse Point, each bigger than the last. The biggest is the Edge of the Map, which city.js draws by itself.
//   at: the name of the hangout itself. map: one letter for each block of 72 metres, north (plus z) at the top and west (the lowest x) on the left; x0 and z0 say which block the south-west corner is. H is the hangout in the middle, A to D and G the grounds of the minigames,
//   s the Bowl, J a gas station, z the homes and u the green that only this place has (kits/), and the rest the kinds of block the Edge has too (city.js, country.js).
//   lots: the south-west block of every minigame's place, [column, row] counted from the south-west corner; how big each is stands in venues.js. Two grounds next to each other need different letters, or there is no street between them.
//   kicks: jumps in the middle of a street, [x, z, the way it faces (0 north, 1 east, 2 south, 3 west)]. runs: races round a rectangle of streets, [name, west line, south line, east line, north line].
//   roads run north and south, and the streets across them are counted: First Ripple, Second Ripple. ink: the colors of what is built here. tall: how high its towers go. walkers and drivers: how many birds live here.
/** How far a hangout reaches from its middle, chapter by chapter. */
export const SIZE = [80, 92, 104, 116, 128, 140, 152, 164, 176];
export const WORLDS = {
  pond: { at: 'The Lily Pad', x0: -4, z0: -4, tall: 20, walkers: 70, drivers: 5, cross: 'Ripple', play: 'The Lily Fair',
    map: `
CzuuDuzD
zzCuuzzz
GJqHHzzz
zzHHHHzA
zGHHHHoo
zvvHHzoo
ssvkBzAA
sskkzzAA`,
    lots: { arena: [6, 0], tenevents: [0, 0], manor: [2, 6], foxglove: [7, 7], bea: [0, 5], otto: [7, 4], twins: [4, 1], couch: [0, 7], hatchery: [4, 7], pier: [1, 3] },
    kicks: [[144, 252, 2], [-108, -216, 1]],
    runs: [['Once Round the Lilies', 1, 1, 3, 4]],
    roads: ['Reed Row', 'Lily Lane', 'Tadpole Way', 'Petal Path', 'Nana\'s Walk', 'Minnow Lane', 'Dragonfly Drive', 'Willow Row', 'Puddle Lane'],
    names: { z: 'Toadstool Row', u: 'The Big Blooms', o: 'Nanatown', v: 'Petal Hill', k: 'Duckling Green', q: 'Teapot Square', s: 'The Bowl' },
    ink: { ground: '#57b86a', mix: 0.5, tower: ['#c2457a', '#5a8a3a', '#7a4ab8'], shop: ['#ff8fb8', '#ffe08a', '#9fe0c0', '#d8b0ff'], house: ['#fff6dc', '#ffd6e4', '#d8f0c0', '#ffe9b8'], roof: ['#ff5a7a', '#ffb03a', '#a06aff', '#3ab8a0'], neon: ['#ff8fd0', '#ffd34d', '#7fe0a0', '#ff9a5a', '#b08aff'], leaf: [['#ff8fb8', '#ffc9dc'], ['#58b85a', '#8fdc7a'], ['#a06aff', '#d0b0ff']] } },
  marsh: { at: 'Joan\'s Yard', x0: -4, z0: -5, tall: 22, walkers: 90, drivers: 7, cross: 'Pipe', play: 'The Junk Fair',
    map: `
sszzGziiA
sszzzzzii
uuhHHGzDi
uuHHHHzzz
AuHHHHzzz
zzCHHCrzB
zzhhhrrrz
BBJBhAAwz
BBhhhAAwD`,
    lots: { arena: [5, 0], bigegg: [0, 0], tenevents: [0, 7], manor: [7, 6], foxglove: [4, 8], bea: [0, 4], otto: [8, 3], twins: [2, 3], couch: [8, 0], bumpers: [5, 6], marble: [8, 8], hatchery: [3, 1], pier: [5, 3] },
    kicks: [[-72, -252, 0], [-36, 144, 1], [324, -216, 3]],
    runs: [['The Leaky Loop', -4, -2, -2, 1]],
    roads: ['Gasket Lane', 'Valve Street', 'Piston Road', 'Rust Row', 'Bolt Street', 'Lever Lane', 'Washer Way', 'Grease Road', 'Boiler Street', 'Crank Lane'],
    names: { z: 'Tin Town', u: 'The Pipe Garden', h: 'The Scrap Yards', i: 'The Pump Works', w: 'Gurgle Swamp', r: 'Ratchet', s: 'The Bowl' },
    ink: { ground: '#5a7a48', mix: 0.5, tower: ['#4a5a5a', '#7a4a34', '#5a6a3a'], shop: ['#c87a4a', '#8aa07a', '#c8b060', '#7a9a98'], house: ['#c8b890', '#a8b898', '#c89a78', '#98a8a0'], roof: ['#7a4a34', '#3a5a5a', '#8a7a3a', '#4a5a3a'], neon: ['#ffcf3a', '#ff8a3a', '#8fd14a', '#3ac0a0', '#e8603a'], leaf: [['#4a7a3a', '#6a9a48'], ['#7a8a3a', '#a0b050'], ['#3a6a4a', '#5a8a5a']] } },
  lagoon: { at: 'The Backlot', x0: -5, z0: -5, tall: 30, walkers: 140, drivers: 10, cross: 'Take', play: 'The Studio Lots',
    map: `
CzBzGztAAA
zzzzzttAAA
BBqzzCttmm
BBqCzztemD
ttzHHHHeem
AzJHHHHAuu
zzBHHHHuuu
ssmHHHHuuD
ssmqqqBzzz
eemCCzzzDD
eGeCCzAzDD`,
    lots: { links: [7, 9], arena: [0, 7], racket: [3, 0], bigegg: [8, 0], tenevents: [0, 2], club: [7, 5], manor: [2, 10], foxglove: [5, 8], bea: [9, 7], otto: [1, 0], twins: [6, 0], couch: [2, 4], bumpers: [0, 10], marble: [9, 3], market: [4, 10], hatchery: [0, 5], gallery: [6, 2], pier: [3, 7] },
    kicks: [[-180, 360, 3], [-216, 36, 0], [-252, -288, 1], [0, -252, 0]],
    runs: [['The Chase Scene', 0, 3, 5, 6], ['One Take Only', -3, 4, 2, 6]],
    roads: ['Matinee Street', 'Clapper Lane', 'Stuntman Way', 'Ticket Row', 'Spotlight Street', 'Popcorn Lane', 'Premiere Avenue', 'Extras Alley', 'Villain Street', 'Credits Road', 'Curtain Lane'],
    names: { z: 'Cardboard Street', u: 'The Painted Forest', m: 'Premiere Row', e: 'Starlet Shore', q: 'Popcorn Square', t: 'The Producers', s: 'The Bowl' },
    ink: { ground: '#c98aa8', mix: 0.5, tower: ['#7a2a5a', '#2a3a7a', '#a8503a'], shop: ['#ffb088', '#8fd8e0', '#ffc8dc', '#d8c0ff', '#ffe08a'], house: ['#ffe8d0', '#ffd0e0', '#d8e8ff'], roof: ['#c2185b', '#1f6f9a', '#8a5a14', '#5b2a7d'], neon: ['#ffc61a', '#ff2d86', '#3fe0d0', '#ff7a14', '#ffffff'], leaf: [['#3fae62', '#58c878'], ['#ff8fb8', '#ffc0d8'], ['#2f9a8a', '#58c0a8']] } },
  world: { at: 'Federation Square', x0: -6, z0: -5, tall: 26, walkers: 190, drivers: 14, cross: 'Frost', play: 'The Winter Games',
    map: `
CBBBzzDppBpD
pBBBzzzzppzz
GoookBBzDDzz
zzookBBzDDJC
AAuBqqqzzzzz
AAuuHHHHGzqG
DzuuHHHHooqz
zzzAHHHHDkzz
CCooHHHHkAAA
CCoozuuCkAAA
zJsszGGzzqqq
CzsszGGzzAqA`,
    lots: { gridiron: [9, 2], links: [1, 10], arena: [0, 2], ballpark: [8, 8], racket: [5, 0], bigegg: [0, 6], beakiful: [5, 8], tenevents: [2, 0], club: [11, 11], manor: [11, 6], foxglove: [9, 0], bea: [0, 11], otto: [0, 0], twins: [6, 11], couch: [8, 6], baths: [3, 4], bumpers: [3, 7], marble: [11, 8], market: [8, 4], hatchery: [0, 9], ramp: [11, 0], gallery: [9, 11], pier: [7, 2], goldnest: [0, 5] },
    kicks: [[-360, -36, 2], [144, -180, 2], [360, 396, 2], [144, 252, 2], [396, 72, 3]],
    runs: [['The Snowplow Derby', -5, 3, -2, 5], ['Gold Medal Mile', -5, -5, 1, -3]],
    roads: ['Mitten Street', 'Icicle Lane', 'Sleigh Road', 'Medal Street', 'Toboggan Way', 'Cocoa Lane', 'Federation Avenue', 'Scarf Street', 'Blizzard Row', 'Lantern Lane', 'Anthem Street', 'Snowplow Road', 'Skate Street'],
    names: { z: 'Chalet Row', u: 'The Bauble Woods', o: 'Old Federation', p: 'Whistler Pines', q: 'Lantern Market', k: 'Snowball Green', s: 'The Bowl' },
    ink: { ground: '#e6eefa', mix: 0.72, tower: ['#2a4a8a', '#a01f34', '#1f5a4a'], shop: ['#e8dcc8', '#c8d8f0', '#f0c8c0', '#d0e0d0'], house: ['#f4ead8', '#dce8f6', '#f0d8c8', '#e0e8d8'], roof: ['#a01f34', '#1f3a7a', '#1f5a4a', '#5a2f7a'], neon: ['#ffd34d', '#ff5a5a', '#7fd8ff', '#7ff5c0', '#ffffff'], leaf: [['#2f6a4a', '#f2f8ff'], ['#3a7a5a', '#ffffff'], ['#9fc8e8', '#e8f6ff']], snow: true } },
  apex: { at: 'The Last Camp', x0: -6, z0: -7, tall: 34, walkers: 250, drivers: 18, cross: 'Orbit', play: 'The Star Fair',
    map: `
CqBqBBrGrrCzD
AAqqBBurAAAzz
AAqzuuurAAAzA
zzzzzJBrzzzzz
DDzlCppzzzzzG
DDllHHHHzGGzq
AuulHHHHzGGqq
kkpAHHHHzzlAA
ssppHHHHDzlAA
sspuuDrrrzzzB
ppCCCzzrzDzzz
GqCCCzCCzzzzC
DDJllkCCzBBBz
DDGlBkkkDBBBC`,
    lots: { gridiron: [8, 11], speedway: [9, 0], links: [2, 2], arena: [0, 8], ballpark: [9, 7], paddock: [0, 11], racket: [4, 12], bigegg: [6, 1], beakiful: [0, 0], goose: [11, 5], tenevents: [0, 4], owl: [12, 2], tavern: [4, 9], club: [12, 13], manor: [12, 9], foxglove: [2, 13], bea: [4, 0], otto: [12, 0], twins: [8, 5], couch: [7, 13], camp: [3, 6], dojo: [6, 10], baths: [0, 13], bumpers: [5, 4], marble: [0, 2], market: [12, 11], hatchery: [8, 0], ramp: [10, 13], gallery: [9, 3], pier: [2, 0], carousel: [0, 7], goldnest: [12, 4] },
    kicks: [[-252, 144, 3], [180, -360, 3], [-252, -360, 3], [468, -144, 1], [180, -72, 1], [108, 216, 3]],
    runs: [['First Man Round the Moon', -4, 3, 1, 5], ['The Comet Tail', 2, -3, 5, 2], ['Zero Gravity Grand Prix', 0, -7, 7, -3]],
    roads: ['Comet Road', 'Nebula Lane', 'Gravity Street', 'Halo Row', 'Meteor Way', 'Lunar Street', 'Zenith Road', 'Eclipse Lane', 'Stardust Street', 'Rocket Row', 'Satellite Way', 'Quasar Street', 'Twilight Lane', 'Vacuum Road'],
    names: { z: 'Moon Base Row', u: 'The Crystal Garden', p: 'The Dark Pines', r: 'Cosmo Springs', l: 'The Landing Strip', k: 'Crater Green', q: 'Star Market', s: 'The Bowl' },
    ink: { ground: '#4a3a72', mix: 0.6, tower: ['#3a2a7a', '#5a3a9a', '#2a5a8a'], shop: ['#b8a8f0', '#8fd0e8', '#f0a8d8', '#d8d0f8'], house: ['#e0d8ff', '#c8e8f4', '#f8d0ec'], roof: ['#5a4498', '#a04a9a', '#2f7a9a', '#3a2a6a'], neon: ['#3fe8ff', '#ff8fd0', '#ffd34d', '#a88aff', '#7ff5c0'], leaf: [['#7a5cd8', '#b8a0ff'], ['#d86ac0', '#ffb0e4'], ['#3a9ab8', '#8fe0f0']] } },
  motel: { at: 'The Halfway Motel', x0: -8, z0: -7, tall: 26, walkers: 330, drivers: 26, cross: 'Mile', play: 'The Roadside Fair',
    map: `
DzzDDnBqzBggAlC
ggzDDnqqzzzgllJ
CCuuuzzGGzrBBBz
CCuuzzzGGrrBBBz
gguuuzzzzzrnnnD
AglCrrGHHzCgnnn
zlllJzHHHHllAAn
rCCCzHHHHHHzAAq
rCCCzHHHHHHzzzC
DzqqqGHHHHqqzzz
zzqqqzzHHzAqqBB
GGzsslzzGzzqnBB
GGzsslDDzzzznnA
zzzzrrDDzzAAAuu
BuBrDrrzzBAAAJG`,
    lots: { gridiron: [10, 0], speedway: [11, 11], links: [1, 6], arena: [3, 13], ballpark: [0, 2], paddock: [12, 7], racket: [13, 3], bigegg: [0, 11], beakiful: [6, 1], goose: [7, 11], tenevents: [3, 2], owl: [9, 14], tavern: [14, 14], club: [0, 14], manor: [14, 0], foxglove: [10, 4], bea: [0, 0], otto: [3, 9], twins: [14, 10], couch: [5, 5], camp: [0, 9], dojo: [6, 14], baths: [14, 6], bumpers: [4, 0], marble: [6, 9], market: [12, 14], hatchery: [9, 0], ramp: [10, 9], gallery: [0, 5], pier: [8, 3], carousel: [14, 2], goldnest: [2, 0] },
    kicks: [[-108, -216, 3], [-396, -216, 1], [252, 0, 3], [324, 288, 3], [-324, 144, 3], [108, 504, 1], [468, -288, 1], [-108, 360, 1]],
    runs: [['Checkout Time', -6, 2, -3, 8], ['The Gravel Grinder', 1, 2, 3, 8], ['Sundown Sprint', -2, 4, 3, 8]],
    roads: ['Checkout Lane', 'Cactus Road', 'Vacancy Street', 'Tumbleweed Way', 'Ice Machine Alley', 'Neon Road', 'Pillow Street', 'Lost Luggage Lane', 'Halfway Road', 'Rattle Street', 'Mirage Lane', 'Jukebox Road', 'Diner Street', 'Sunburn Way', 'Gravel Road', 'Keyring Lane'],
    names: { z: 'Ghost Town', u: 'The Cactus Garden', l: 'Motel Row', r: 'Dry Gulch', n: 'The Brittle Fields', g: 'The Long Lot', q: 'Trading Post', s: 'The Bowl' },
    ink: { ground: '#e8b070', mix: 0.62, tower: ['#a8503a', '#0f7a80', '#7a3a5a'], shop: ['#f0c890', '#8fd8d0', '#f0a080', '#f8e0b0'], house: ['#f8e0b8', '#f0c0a0', '#d0e0d0'], roof: ['#b8503a', '#0fb8ae', '#c2185b', '#8a5a3a'], neon: ['#ff5a9e', '#3fe8dc', '#ffd34d', '#ff7a3a', '#fff3d1'], leaf: [['#4a8a4a', '#78b060'], ['#a8a050', '#c8c070'], ['#3a7a5a', '#68a078']] } },
  front: { at: 'Pigeon Post', x0: -7, z0: -9, tall: 20, walkers: 420, drivers: 32, cross: 'Line', play: 'The Truce Fair',
    map: `
DDzGGrBuDnDDnnss
DDJGGrruznDDvnss
rrzhhrzzzznzvzzz
GvzhAzzBzozzzzzD
vvzzzzzzzoBzqznn
AAAzzHHHHohqqqBB
AAAzHHHHHHhhqqBB
uuzzHHHHHHhhDrrr
CuvGHHHHHHCzrrrr
hhvvHHHHHHzzJrrG
GGvzzHHHHzzvvvoz
GGznzAzhhhBBBooo
qzzzzzzoCoBBBzoA
BCCCzzzooozooozz
qCCCzhGvvzzzoozz
qqJoouuvvCCrruAA
DuuAuuCqvCCrBuAA`,
    lots: { gridiron: [0, 10], speedway: [10, 4], links: [1, 2], arena: [10, 15], ballpark: [3, 15], paddock: [14, 0], racket: [14, 10], bigegg: [9, 0], beakiful: [0, 15], goose: [0, 5], tenevents: [14, 15], owl: [7, 13], tavern: [6, 0], club: [0, 0], manor: [15, 7], foxglove: [5, 5], bea: [10, 12], otto: [10, 8], twins: [15, 13], couch: [3, 8], camp: [15, 4], dojo: [12, 0], baths: [0, 8], bumpers: [8, 16], marble: [0, 13], market: [4, 13], hatchery: [0, 3], ramp: [8, 4], gallery: [12, 9], pier: [6, 2], carousel: [3, 0], goldnest: [6, 16] },
    kicks: [[540, -504, 3], [324, 0, 1], [-324, -144, 3], [-108, -360, 3], [-432, -540, 0], [360, 324, 2], [-216, 396, 2], [612, -144, 1]],
    runs: [['The Morning Post', -4, 3, 5, 6], ['Over the Sandbags', -2, 5, 7, 8], ['Special Delivery', 1, -7, 9, -3], ['Home by Supper', -7, -9, -3, 0]],
    roads: ['Dispatch Road', 'Parcel Street', 'Sandbag Lane', 'Bugle Street', 'Pigeon Row', 'Postcard Lane', 'Helmet Street', 'Whistle Road', 'Truce Avenue', 'Blanket Lane', 'Marmalade Street', 'Periscope Road', 'Medal Row', 'Kettle Lane', 'Candle Street', 'Poppy Road', 'Homeward Lane'],
    names: { z: 'The Patched Houses', u: 'Poppy Woods', o: 'Old Village', h: 'The Supply Yards', r: 'Letterbox', n: 'The Long Fields', v: 'Officers Hill', q: 'Ration Square', s: 'The Bowl' },
    ink: { ground: '#8a8a56', mix: 0.55, tower: ['#5a5a4a', '#6a4a3a', '#4a5a62'], shop: ['#c8a884', '#b8b090', '#c89a8a', '#a8b0a0'], house: ['#e0d0b0', '#d0c0a8', '#c8c8b0'], roof: ['#8a4a34', '#5a5a5e', '#6a6a3a', '#7a5a4a'], neon: ['#ff6b5e', '#ffd98a', '#8fae5a', '#8fb0d0', '#ffb060'], leaf: [['#6a7a3a', '#8a9a50'], ['#8a6a3a', '#b09050'], ['#4a6a42', '#6a8a58']] } },
  city: { at: 'The Rooftops', x0: -9, z0: -8, tall: 62, walkers: 560, drivers: 48, cross: 'Level', play: 'The Night Fair',
    map: `
BtttzzCuuuiBtJtDiG
zzCCCzzuCCiqzttzii
zzCCCziqCCqqzDDzss
DmmmiiqqzzzzzDDzss
mJmttiqqzztzzzzzmm
mmtttzuzDittzzqmmm
GtttuuuuiiiDzzquBB
zzGGuuBHHHHzzzqzBB
zzGGuqHHHHHHzgzzzt
AtttqqHHHHHHCigztt
zztggqHHHHHHiiiggG
zzAgggHHHHHHzimgJt
mzmgggzHHHHBzBBBtt
mmmAAAggGmmztBBBtq
BmmAAAggmmutttuttA
mmzzzzzmJmuCtuuutm
DDzqzzztAAugttGGzm
DDqqqCmmAAgggtGGzA`,
    lots: { gridiron: [3, 3], speedway: [13, 4], links: [2, 15], arena: [13, 14], ballpark: [2, 9], paddock: [8, 0], racket: [16, 10], bigegg: [8, 15], beakiful: [0, 0], goose: [14, 0], tenevents: [16, 14], owl: [0, 17], tavern: [12, 8], club: [8, 12], manor: [0, 11], foxglove: [17, 3], bea: [0, 3], otto: [5, 0], twins: [15, 17], couch: [17, 7], camp: [2, 6], dojo: [6, 10], baths: [6, 17], bumpers: [0, 14], marble: [8, 4], market: [17, 0], hatchery: [11, 17], ramp: [11, 2], gallery: [11, 11], pier: [17, 17], carousel: [0, 8], goldnest: [11, 5] },
    kicks: [[-468, 432, 3], [-360, 684, 2], [180, 432, 3], [576, -468, 0], [432, 612, 0], [-252, -360, 3], [-72, 612, 2], [612, 288, 1], [252, 144, 1], [144, -468, 2]],
    runs: [['Lights Out Lap', -7, 3, 3, 9], ['The Midnight Mile', -5, 0, -3, 7], ['Short Circuit', -3, -6, 1, -3], ['Forty Floors Flat', 6, 0, 9, 9], ['Insomnia 500', 3, -1, 9, 8]],
    roads: ['Static Street', 'Voltage Lane', 'Gutter Row', 'Midnight Avenue', 'Fuse Street', 'Echo Lane', 'Skylight Road', 'Antenna Row', 'Circuit Street', 'Flicker Lane', 'Glass Avenue', 'Basement Road', 'Siren Street', 'Laser Lane', 'Shadow Row', 'Signal Street', 'Rooftop Road', 'Chrome Lane', 'Insomnia Avenue'],
    names: { z: 'The Neon Blocks', u: 'The Glow Garden', t: 'High Town', m: 'The Midnight Mile', i: 'The Power Works', q: 'Night Market', g: 'The Stacks', s: 'The Bowl' },
    ink: { ground: '#3a2f5c', mix: 0.62, tower: ['#1f2436', '#2a2050', '#173a4a', '#3a1f4a'], shop: ['#3a4060', '#5a3a6a', '#2f5a6a', '#6a3a50'], house: ['#4a4a6a', '#5a4060', '#3a5a68'], roof: ['#19b8ff', '#ff3fa0', '#8a5cff', '#2fe0a0'], neon: ['#19e6ff', '#ff3fa0', '#ffd34d', '#7dff6a', '#a88aff'], leaf: [['#1f7a6a', '#2fb08a'], ['#ff7ac0', '#ffa8d8'], ['#3a5ab0', '#6a8ae0']] } },
  light: { at: 'Lighthouse Point', x0: -10, z0: -11, tall: 30, walkers: 700, drivers: 62, cross: 'Tide', play: 'The Harbor Fair',
    map: `
GGJzGhhuuuqqAbbDzzC~
GGzzzhhuCCeeebbzvvz~
eehzbbbbCCeeeAAvvvz~
ehhhBbbbzzzeqAAovGG~
BhheeebzzzvvqooovGG~
zzvvezDzzzGvvoooooz~
DzzvzzzzHHHHvGzoooz~
ozzBBBzHHHHHHuuJooz~
zzqBBBzHHHHHHuuuAAA~
zzqqqzzHHHHHHuuuAAA~
zBqqhhhHHHHHHCzuuzz~
zzzzhhhCHHHHuzzzuzz~
AzzzzhzbbbhuzzzCbbG~
uuqqDezDDhhzzzvbbbz~
uoqqqevDDeeeBvvvbzz~
DDqqqvvvzeeeovvvhBB~
DDJuzzvzzzeqozvhhBB~
qqquzzsszzCCCzzohhu~
qqAuzzsszzCCCzAooBJ~
~~~~~~~~~~~~~~~~~~~~`,
    lots: { gridiron: [16, 10], speedway: [3, 11], links: [10, 1], arena: [0, 3], ballpark: [0, 18], paddock: [13, 16], racket: [17, 3], bigegg: [8, 17], beakiful: [7, 5], goose: [17, 15], tenevents: [6, 1], owl: [1, 9], tavern: [15, 7], club: [0, 13], manor: [4, 19], foxglove: [2, 1], bea: [17, 1], otto: [18, 19], twins: [6, 14], couch: [13, 13], camp: [12, 19], dojo: [12, 5], baths: [7, 8], bumpers: [4, 6], marble: [18, 7], market: [14, 1], hatchery: [4, 16], ramp: [13, 9], gallery: [15, 19], pier: [10, 14], carousel: [0, 7], goldnest: [0, 15] },
    kicks: [[252, 216, 1], [360, -612, 2], [648, 108, 2], [108, -360, 3], [-72, 396, 2], [-108, -576, 1], [-396, -648, 3], [432, 468, 0], [-612, -432, 3], [612, -432, 1], [-180, -288, 3], [-432, 612, 2]],
    runs: [['The Herring Run', -7, -9, -4, 3], ['Foghorn Five Hundred', -4, -3, 3, 9], ['Low Tide Loop', 3, -9, 6, 0], ['Round the Lighthouse', 4, 2, 9, 4], ['The Smugglers\' Way', 0, -10, 5, -3], ['Last Boat Home', -3, -6, 8, -3]],
    roads: ['Anchor Street', 'Barnacle Lane', 'Chowder Road', 'Driftwood Way', 'Ebb Street', 'Foghorn Lane', 'Gull Street', 'Harpoon Row', 'Jetty Lane', 'Keel Street', 'Lantern Road', 'Mussel Lane', 'Net Street', 'Oyster Row', 'Porthole Lane', 'Quay Street', 'Rigging Road', 'Starfish Lane', 'Teredo Street', 'Walrus Way', 'Yardarm Road'],
    names: { z: 'Upturned Boats', u: 'The Kelp Garden', o: 'Old Harbor', h: 'The Long Quays', b: 'Shell Beach', e: 'The Sea Front', q: 'Chowder Square', v: 'Captains\' Hill', s: 'The Bowl', '~': 'Lantern Bay' },
    ink: { ground: '#7a9a7a', mix: 0.5, tower: ['#22407a', '#3f6a86', '#a8502a'], shop: ['#dfe6f2', '#9ad0d8', '#ffc8a8', '#ffe2a0'], house: ['#ffffff', '#cfe6ec', '#ffe0c8', '#fff0c8'], roof: ['#c83a34', '#22407a', '#3a9a8a', '#8a6a4a'], neon: ['#ffe2a0', '#ff8a6a', '#7fd8e8', '#ffffff', '#ffb03a'], leaf: [['#3a8a5a', '#58a86a'], ['#e8806a', '#ffc0a0'], ['#2f7a7a', '#58a8a0']] } },
};
