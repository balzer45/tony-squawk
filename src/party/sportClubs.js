// The clubs of the leagues that are not basketball: the colleges of Flootball, the towns of Beaksball and the clubs of the Beakiful Game. Every one is made up.
const INK = ['#c8102e', '#1f6fd6', '#0f8a4a', '#6b35a5', '#e07a1f', '#13a3b5', '#8a1538', '#16386e', '#d6a21e', '#3a7d2c', '#b0307a', '#4a5568', '#0b7285', '#a0522d', '#5a3ec8', '#d13f5a'];
/** 'Place|Nickname' for every group, eight or five to a group. The short name in the code never changes, whatever happens to the words. */
const make = (pre, groups) => { const out = {}; let n = 0; for (const [g, L] of Object.entries(groups)) for (const row of L) { const [place, nick] = row.split('|'), id = `${pre}${n}`, big = place.toUpperCase().replace(/[^A-Z]/g, ''), short = [place.replace(/[^A-Z]/g, '').padEnd(3, big.slice(1)).slice(0, 3), ...[3, 4, 5].map((i) => big.slice(0, 2) + big[i])].find((s) => !Object.values(out).some((c) => c.short === s)); out[id] = { id, place, nick, name: `${place} ${nick}`, short, color: INK[(n * 7 + (n >> 4)) % INK.length], group: g }; n++; } return out; };
export const SCHOOLS = make('u', {
  puddle: ['Mudflat State|Waders', 'Lower Lagoon Tech|Snappers', 'Reedbank|Herons', 'Silt Valley|Stompers', 'Brackish State|Bitterns', 'Cattail College|Croakers', 'Puddleton|Paddlers', 'Old Marsh|Moorhens'],
  tide: ['Shrimp Bay|Skimmers', 'Kelp Point|Kingfishers', 'Barnacle State|Brawlers', 'Salt Meadow|Sandpipers', 'Driftwood Tech|Drakes', 'Low Tide|Loons', 'Pier Nine|Plungers', 'Coral Shelf|Cormorants'],
  dune: ['Cactus Flat|Quails', 'Red Mesa|Rattlebeaks', 'Mirage University|Mockingbirds', 'Gulch State|Gobblers', 'Dust Bowl Tech|Dusters', 'Canyon Rim|Condors', 'Sagebrush|Strutters', 'Oasis State|Ostriches'],
  sky: ['Cloudline|Cranes', 'Thunderhead State|Thumpers', 'Alpine Tech|Ptarmigans', 'Summit Ridge|Swifts', 'Pinewood|Egrets', 'North Fog|Nightjars', 'Glacier State|Grebes', 'Skyline|Shrikes'],
});
export const CONFERENCES = { puddle: 'Big Puddle Conference', tide: 'Tidewater Conference', dune: 'Dune Belt Conference', sky: 'Sky Coast Conference' };
export const TOWNS = make('t', {
  se: ['Harbor Town|Hummers', 'Cobblestone|Cuckoos', 'Lighthouse|Larks', 'Maple Street|Martins', 'Ferry Point|Finches'], sc: ['Smokestack|Starlings', 'Cornfield|Crows', 'Lakefront|Loons', 'Rust Creek|Roosters', 'Prairie|Partridges'], sw: ['Redwood|Rooks', 'Goldrush|Goldeneyes', 'Boardwalk|Buntings', 'Vineyard|Vireos', 'Starlight|Sparrows'],
  ne: ['Magnolia|Mallards', 'Peach Pit|Pipits', 'Bayou|Bobolinks', 'Cannonball|Coots', 'Steamboat|Stilts'], nc: ['Jukebox|Jackdaws', 'Barbecue|Buzzards', 'Windmill|Wrens', 'River Bend|Rails', 'Thunder Alley|Terns'], nw: ['Neon|Nighthawks', 'Dry Lake|Drongos', 'Palm Grove|Parakeets', 'Canyon|Kestrels', 'Surfside|Sanderlings'],
});
export const DIVISIONS = { se: 'Sunrise East', sc: 'Sunrise Central', sw: 'Sunrise West', ne: 'Sunset East', nc: 'Sunset Central', nw: 'Sunset West' };
export const PITCHES = make('b', {
  north: ['Wadebury|Wanderers', 'Frostpool|Rovers', 'Grimsbeak|Trawlers', 'Loch Stilt|Highlanders', 'Puddlewick|Pilgrims', 'Coldharbor|Mariners', 'Sootford|Smiths', 'Mossley Marsh|Magpies'],
  south: ['Costa Pluma|Corsairs', 'Villa Rosada|Toreros', 'Porto Pico|Navigators', 'Lagoa Linda|Dancers', 'Santa Zancuda|Saints', 'Isla Coral|Islanders', 'Bahia Beak|Buccaneers', 'Monte Flamenco|Matadors'],
  east: ['Wingdorf|Engines', 'Pondhaven|Foxes', 'Quackenburg|Millers', 'Stiltstad|Tulips', 'Beakovar|Wolves', 'Kneesk|Bears', 'Marshgrad|Hammers', 'Feathersee|Swans'],
  west: ['Savanna City|Lions', 'Mangrove Town|Crocodiles', 'Sandbar|Scorpions', 'Kilima Point|Elephants', 'Palm Harbor|Sharks', 'Red Delta|Flames', 'Coral Coast|Stingrays', 'Baobab|Leopards'],
});
export const REGIONS = { north: 'Northern Marshes', south: 'Southern Coast', east: 'Eastern Canals', west: 'Western Shores' };
