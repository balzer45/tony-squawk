// The 136 schools of Flootball with their eleven conferences, and what every bird on the field is good at. All of it is invented, names, places and colours. Whoever wants other schools brings a table (schoolFile.js).
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { bright } from './teams.js';

export const LEAGUES = {
  lily: 'Lily Pad League',
  reed: 'Big Reed Conference',
  tide: 'High Tide Conference',
  pink: 'Pink Coast Conference',
  mud: 'Mudflat Athletic',
  dune: 'Dune Grass Conference',
  fog: 'Foghorn League',
  pine: 'Pine and Pond',
  delta: 'Delta Wing Conference',
  frost: 'Frostwater League',
  lamp: 'Lamplight Conference',
};

// [id, conf, place, nick, short, color, ovr, off, def]
const RAW = [
  // Lily Pad League (13)
  ['marigold', 'lily', 'Marigold Poly', 'Marsh Kings', 'MAR', '#b82b18', 92, 91, 93],
  ['ripplewood', 'lily', 'Ripplewood State', 'Quails', 'RIP', '#1c8547', 85, 85, 84],
  ['windrush', 'lily', 'Windrush Poly', 'Cattails', 'WIN', '#8d1abd', 93, 93, 92],
  ['rainbarrel', 'lily', 'Rainbarrel U', 'Tanagers', 'RAI', '#9c9c2a', 88, 90, 86],
  ['millpond', 'lily', 'Millpond Poly', 'Dodos', 'MIL', '#226e8c', 90, 91, 88],
  ['sugarcane', 'lily', 'Sugarcane Tech', 'Ptarmigans', 'SUG', '#ab1b58', 89, 91, 87],
  ['quillhaven', 'lily', 'Quillhaven', 'Dunlins', 'QUI', '#379429', 82, 81, 83],
  ['inkberry', 'lily', 'Inkberry U', 'Rollers', 'INK', '#312379', 87, 88, 86],
  ['pinefeather', 'lily', 'Pinefeather', 'Reed Warblers', 'PIN', '#754a25', 87, 86, 87],
  ['puffball', 'lily', 'Puffball State', 'Nuthatches', 'PUF', '#10b68c', 88, 89, 87],
  ['dabblerbay', 'lily', 'Dabbler Bay', 'Avocets', 'DAB', '#c025ba', 92, 91, 92],
  ['cricketcreek', 'lily', 'Cricket Creek U', 'Emus', 'CRI', '#95d414', 86, 86, 85],
  ['foghorn', 'lily', 'Foghorn Tech', 'Crawdads', 'FOG', '#2262ca', 83, 84, 81],
  // Big Reed Conference (13)
  ['sedgewickfen', 'reed', 'Sedgewick Fen', 'Kingfishers', 'SED', '#902a33', 86, 85, 86],
  ['coppercreek', 'reed', 'Copper Creek', 'Fulmars', 'COP', '#278139', 94, 94, 93],
  ['toadstool', 'reed', 'Toadstool', 'Plungers', 'TOA', '#761cd2', 87, 89, 85],
  ['birchwade', 'reed', 'Birchwade Tech', 'Macaws', 'BIR', '#ac8b0f', 83, 84, 81],
  ['buttercup', 'reed', 'Buttercup', 'Muskrats', 'BUT', '#2c8087', 91, 90, 92],
  ['stillwaterbend', 'reed', 'Stillwater Bend', 'Flappers', 'STI', '#8b2565', 85, 84, 86],
  ['whistlingbay', 'reed', 'Whistling Bay', 'Crossbills', 'WHI', '#3f7822', 83, 82, 83],
  ['butterfield', 'reed', 'Butterfield', 'Bustards', 'BUD', '#111799', 83, 84, 81],
  ['hollyhock', 'reed', 'Hollyhock State', 'Orioles', 'HOL', '#8a2f11', 84, 84, 83],
  ['gooseberry', 'reed', 'Gooseberry U', 'Croakers', 'GOO', '#18955b', 86, 87, 85],
  ['applewade', 'reed', 'Applewade U', 'Thistles', 'APP', '#a236b7', 85, 86, 84],
  ['ironreed', 'reed', 'Ironreed Tech', 'Jellies', 'IRO', '#bed519', 85, 87, 83],
  ['hickorymire', 'reed', 'Hickory Mire Poly', 'Foghorns', 'HIC', '#1b6ea9', 93, 94, 91],
  // High Tide Conference (13)
  ['saltwhistle', 'tide', 'Saltwhistle Poly', 'Mudskippers', 'SAL', '#b6214d', 82, 83, 80],
  ['cattailridge', 'tide', 'Cattail Ridge', 'Downpours', 'CAT', '#33ad33', 80, 80, 80],
  ['yarrow', 'tide', 'Yarrow Tech', 'Hermit Crabs', 'YAR', '#381983', 84, 86, 82],
  ['beakershill', 'tide', 'Beakers Hill', 'Nightjars', 'BEA', '#a06b22', 82, 83, 81],
  ['limpetrock', 'tide', 'Limpet Rock', 'Kneecaps', 'LIM', '#30b5a4', 78, 79, 77],
  ['ruddyshore', 'tide', 'Ruddy Shore', 'High Tides', 'RUD', '#c91aac', 84, 84, 83],
  ['opalshore', 'tide', 'Opal Shore State', 'Coots', 'OPA', '#6bac1d', 84, 82, 86],
  ['wetstone', 'tide', 'Wetstone U', 'Sanderlings', 'WET', '#274ab3', 82, 83, 80],
  ['periwinkle', 'tide', 'Periwinkle State', 'Riptides', 'PER', '#7b2522', 79, 79, 79],
  ['mosswater', 'tide', 'Mosswater Poly', 'Skimmers', 'MOS', '#239d4c', 80, 80, 80],
  ['pebblecreek', 'tide', 'Pebble Creek', 'Bell Ringers', 'PEB', '#761faa', 76, 77, 75],
  ['greenwade', 'tide', 'Greenwade State', 'Waders', 'GRE', '#ab9f1d', 82, 82, 82],
  ['thistledown', 'tide', 'Thistledown', 'Plovers', 'THI', '#28788d', 82, 84, 80],
  // Pink Coast Conference (13)
  ['glimmerbay', 'pink', 'Glimmer Bay', 'Egrets', 'GLI', '#b71365', 93, 92, 94],
  ['saltgrass', 'pink', 'Saltgrass Tech', 'Cranes', 'SAS', '#4fa838', 81, 80, 82],
  ['dragonfly', 'pink', 'Dragonfly', 'Bitterns', 'DRA', '#271e88', 85, 84, 86],
  ['catfishbend', 'pink', 'Catfish Bend Poly', 'Dabblers', 'CAD', '#ab4f18', 89, 87, 91],
  ['gullwing', 'pink', 'Gullwing State', 'Kite Flyers', 'GUL', '#23a076', 86, 87, 85],
  ['turtlebend', 'pink', 'Turtle Bend U', 'Bee-Eaters', 'TUR', '#b230b8', 80, 80, 80],
  ['kettlepond', 'pink', 'Kettle Pond', 'Partridges', 'KET', '#75980c', 87, 86, 88],
  ['mangrove', 'pink', 'Mangrove', 'Snowy Owlets', 'MAN', '#32649f', 80, 81, 79],
  ['saffronhill', 'pink', 'Saffron Hill', 'Whimbrels', 'SAF', '#d31131', 79, 80, 78],
  ['cloverfen', 'pink', 'Cloverfen Tech', 'Swifts', 'CLO', '#21a031', 82, 81, 83],
  ['waxwing', 'pink', 'Waxwing U', 'Snipes', 'WAX', '#6b2ebf', 81, 81, 80],
  ['candlewick', 'pink', 'Candlewick', 'Lifeguards', 'CAN', '#c19529', 78, 79, 77],
  ['pinkwater', 'pink', 'Pinkwater', 'Pond Skaters', 'PIR', '#249191', 79, 81, 77],
  // Mudflat Athletic (12)
  ['hummock', 'mud', 'Hummock', 'Pheasants', 'HUM', '#c52d99', 81, 82, 80],
  ['tumbleweed', 'mud', 'Tumbleweed State', 'Phalaropes', 'TUM', '#57a520', 78, 80, 76],
  ['lanternbay', 'mud', 'Lantern Bay', 'Lapwings', 'LAN', '#172fd7', 90, 90, 90],
  ['papayapoint', 'mud', 'Papaya Point', 'Honkers', 'PAP', '#ba3013', 80, 82, 78],
  ['starlingheights', 'mud', 'Starling Heights', 'Linnets', 'STA', '#129d52', 83, 83, 83],
  ['kelpwood', 'mud', 'Kelpwood', 'Martins', 'KEL', '#681783', 79, 79, 79],
  ['larkspur', 'mud', 'Larkspur', 'Toads', 'LAR', '#b1b73b', 83, 83, 83],
  ['lowerreeds', 'mud', 'Lower Reeds U', 'Oystercatchers', 'LOW', '#2986b6', 79, 80, 78],
  ['moonwade', 'mud', 'Moonwade Tech', 'Shearwaters', 'MOO', '#752643', 76, 76, 76],
  ['dunegrass', 'mud', 'Dunegrass Poly', 'Jacanas', 'DUN', '#36bd2a', 82, 82, 82],
  ['brineport', 'mud', 'Brineport State', 'Urchins', 'BRI', '#3e2794', 84, 83, 84],
  ['briarmarsh', 'mud', 'Briar Marsh', 'Drizzlers', 'BRH', '#af5f0f', 82, 82, 82],
  // Dune Grass Conference (12)
  ['poppyfield', 'dune', 'Poppyfield State', 'Paddlers', 'POP', '#26b295', 78, 78, 78],
  ['sorrel', 'dune', 'Sorrel U', 'Wagtails', 'SOR', '#7f1b76', 83, 82, 84],
  ['nettlebrook', 'dune', 'Nettlebrook', 'Puffins', 'NET', '#61940e', 74, 74, 74],
  ['lilypad', 'dune', 'Lilypad', 'Creepers', 'LIL', '#254994', 77, 77, 77],
  ['tadpolecreek', 'dune', 'Tadpole Creek', 'Lanterns', 'TAD', '#a02b2f', 80, 81, 79],
  ['goosehollow', 'dune', 'Goose Hollow', 'Puddle Jumpers', 'GOW', '#208539', 74, 74, 74],
  ['driftmere', 'dune', 'Driftmere State', 'Ferrymen', 'DRI', '#7c2cbf', 82, 82, 82],
  ['cinnamoncove', 'dune', 'Cinnamon Cove', 'Tumbleweeds', 'CIN', '#817225', 82, 83, 81],
  ['owlethollow', 'dune', 'Owlet Hollow U', 'Salamanders', 'OWL', '#128798', 79, 79, 79],
  ['vinegarhill', 'dune', 'Vinegar Hill', 'Kittiwakes', 'VIN', '#cb1880', 75, 76, 74],
  ['timberfen', 'dune', 'Timberfen U', 'Peacocks', 'TIM', '#55ac32', 79, 78, 80],
  ['waterlily', 'dune', 'Waterlily Poly', 'Pipits', 'WAT', '#2322c6', 81, 82, 80],
  // Foghorn League (12)
  ['sandpipercove', 'fog', 'Sandpiper Cove', 'Barnacles', 'SAN', '#ae3f10', 77, 75, 79],
  ['sundown', 'fog', 'Sundown', 'Anchovies', 'SUN', '#23b579', 74, 74, 74],
  ['duckweed', 'fog', 'Duckweed Poly', 'Sturgeons', 'DUC', '#871897', 79, 77, 81],
  ['jellyfishbay', 'fog', 'Jellyfish Bay', 'Lorikeets', 'JEL', '#b0ce21', 74, 75, 74],
  ['hazelmere', 'fog', 'Hazelmere', 'Buntings', 'HAZ', '#146ab5', 77, 78, 76],
  ['nightbloom', 'fog', 'Nightbloom', 'Minnows', 'NIG', '#821a34', 80, 80, 80],
  ['frostfen', 'fog', 'Frostfen', 'Hornbills', 'FRO', '#288b2c', 80, 81, 79],
  ['fogbottom', 'fog', 'Fogbottom State', 'Dippers', 'FOM', '#55309d', 76, 76, 76],
  ['zigzagcreek', 'fog', 'Zigzag Creek', 'Turnstones', 'ZIG', '#c98e28', 76, 77, 75],
  ['puddlemere', 'fog', 'Puddlemere State', 'Cloudbursts', 'PUD', '#20827a', 77, 77, 77],
  ['coralglen', 'fog', 'Coral Glen U', 'Storks', 'COR', '#b81294', 78, 79, 77],
  ['lavender', 'fog', 'Lavender Poly', 'Ibises', 'LAV', '#517e25', 77, 78, 76],
  // Pine and Pond (12)
  ['quicksand', 'pine', 'Quicksand State', 'Cassowaries', 'QUD', '#1a3397', 80, 81, 79],
  ['wrenfield', 'pine', 'Wrenfield U', 'Sandstorms', 'WRE', '#a71d10', 75, 77, 73],
  ['maplefen', 'pine', 'Maplefen Tech', 'Lamplighters', 'MAP', '#1dba59', 79, 80, 78],
  ['splashdown', 'pine', 'Splashdown', 'Godwits', 'SPL', '#9d12e0', 72, 72, 72],
  ['elderbank', 'pine', 'Elderbank Tech', 'Tadpoles', 'ELD', '#7a7723', 77, 80, 74],
  ['shellmound', 'pine', 'Shellmound Tech', 'Screechers', 'SHE', '#2d7189', 79, 80, 78],
  ['mudlark', 'pine', 'Mudlark U', 'Long Legs', 'MUD', '#952e5c', 77, 78, 76],
  ['honeydew', 'pine', 'Honeydew Poly', 'Siskins', 'HON', '#399b26', 77, 78, 76],
  ['eelgrass', 'pine', 'Eelgrass U', 'Water Striders', 'EEL', '#3727a2', 79, 80, 78],
  ['kingsreed', 'pine', 'Kingsreed State', 'Preeners', 'KIN', '#934a14', 75, 77, 73],
  ['wadersprings', 'pine', 'Wader Springs', 'Tail Feathers', 'WAD', '#11bb8b', 85, 86, 84],
  ['upperreeds', 'pine', 'Upper Reeds Poly', 'Splashers', 'UPP', '#cd24cb', 79, 80, 78],
  // Delta Wing Conference (12)
  ['flintmarsh', 'delta', 'Flintmarsh State', 'Flip-Flops', 'FLI', '#709027', 76, 76, 76],
  ['oldlantern', 'delta', 'Old Lantern', 'Larks', 'OLD', '#264777', 77, 78, 76],
  ['pumpkinhollow', 'delta', 'Pumpkin Hollow', 'Wing Nuts', 'PUM', '#8a1f2c', 77, 76, 78],
  ['seabright', 'delta', 'Seabright Poly', 'Pink Tide', 'SEA', '#18bb34', 77, 77, 77],
  ['reedport', 'delta', 'Reedport State', 'Spoonbills', 'REE', '#521e8d', 78, 78, 78],
  ['loonlake', 'delta', 'Loon Lake State', 'Waxwings', 'LOO', '#8b742b', 71, 71, 71],
  ['bluestem', 'delta', 'Bluestem State', 'Beachcombers', 'BLU', '#36a3a9', 75, 74, 76],
  ['cranberry', 'delta', 'Cranberry State', 'Snapping Turtles', 'CRA', '#9a3176', 73, 73, 73],
  ['otterfalls', 'delta', 'Otter Falls', 'Mud Kickers', 'OTT', '#64b038', 83, 78, 88],
  ['barleyfen', 'delta', 'Barley Fen', 'Pinions', 'BAR', '#111ec3', 74, 74, 74],
  ['jasminecove', 'delta', 'Jasmine Cove', 'Cockatoos', 'JAS', '#a94c33', 73, 74, 72],
  ['oystergate', 'delta', 'Oystergate Tech', 'Otters', 'OYS', '#12b364', 74, 74, 74],
  // Frostwater League (12)
  ['juniperflats', 'frost', 'Juniper Flats', 'Barn Dancers', 'JUN', '#a71ec9', 74, 75, 73],
  ['umberlake', 'frost', 'Umber Lake U', 'Bullfrogs', 'UMB', '#a6b322', 78, 78, 78],
  ['rosewater', 'frost', 'Rosewater Poly', 'Mudhens', 'ROS', '#2788c5', 72, 73, 71],
  ['twoponds', 'frost', 'Two Ponds', 'Fiddler Crabs', 'TWO', '#992b4f', 77, 79, 75],
  ['bogwater', 'frost', 'Bogwater State', 'Sea Slugs', 'BOG', '#219d1d', 72, 72, 72],
  ['willowmere', 'frost', 'Willowmere', 'Nest Builders', 'WIL', '#552cc8', 76, 75, 77],
  ['tidebrook', 'frost', 'Tidebrook', 'Curlews', 'TID', '#cb7e1f', 77, 77, 77],
  ['heronsgate', 'frost', 'Heronsgate', 'Dragonflies', 'HER', '#24ad98', 74, 74, 74],
  ['mallowbrook', 'frost', 'Mallowbrook', 'Toucans', 'MAL', '#9b1b8a', 74, 75, 73],
  ['fernhollow', 'frost', 'Fernhollow', 'Featherweights', 'FER', '#5e9910', 75, 76, 74],
  ['lagoonhills', 'frost', 'Lagoon Hills', 'Stilters', 'LAG', '#1446c8', 74, 74, 74],
  ['muskratfalls', 'frost', 'Muskrat Falls', 'Grebes', 'MUS', '#9f1614', 78, 77, 79],
  // Lamplight Conference (12)
  ['velvetmarsh', 'lamp', 'Velvet Marsh U', 'Brambles', 'VEL', '#258b44', 79, 80, 78],
  ['rushwater', 'lamp', 'Rushwater U', 'Hoopoes', 'RUS', '#721eab', 73, 73, 73],
  ['amberly', 'lamp', 'Amberly Tech', 'Gannets', 'AMB', '#81751a', 69, 69, 69],
  ['fiddlehead', 'lamp', 'Fiddlehead', 'Moas', 'FID', '#3897ab', 73, 73, 73],
  ['newthollow', 'lamp', 'Newt Hollow', 'Grouse', 'NEW', '#b73178', 73, 73, 73],
  ['paddlecreek', 'lamp', 'Paddle Creek U', 'Krill Kings', 'PAD', '#38891f', 71, 71, 71],
  ['bramblewick', 'lamp', 'Bramblewick', 'Whirlpools', 'BRA', '#1f15cd', 72, 72, 72],
  ['cobblemarsh', 'lamp', 'Cobblemarsh', 'Magpies', 'COB', '#c65920', 77, 77, 77],
  ['dewberry', 'lamp', 'Dewberry State', 'Kiwis', 'DEW', '#1cb37c', 72, 72, 72],
  ['silverfin', 'lamp', 'Silverfin State', 'Big Beaks', 'SIL', '#bf23cb', 77, 77, 77],
  ['snailshell', 'lamp', 'Snailshell', 'Night Herons', 'SNA', '#a2ca13', 80, 81, 79],
  ['plumfield', 'lamp', 'Plumfield', 'Newts', 'PLU', '#1762b1', 71, 71, 71],
];

export const TEAMS = Object.fromEntries(RAW.map(([id, conf, place, nick, short, color, ovr, off, def]) => [id, { id, conf, place, nick, name: `${place} ${nick}`, short, color: bright(color), rawColor: color, ovr, off, def }]));
/** A school from somewhere else, a player's own table or another computer, made safe to show. null: it has no name. */
export function schoolOf(id, q) {
  const words = (v, n) => `${v ?? ''}`.replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n).trim(), n = (v) => (Number.isFinite(v) ? Math.round(clamp(v, 50, 99)) : 80), place = words(q?.place, 18), nick = words(q?.nick, 16), color = [q?.rawColor, q?.color].find((c) => /^#[0-9a-f]{6}$/i.test(c)) ?? '#ff3f97'; if (!place) return null;
  return { id, conf: words(q.conf, 28), place, nick: nick || place, name: `${place} ${nick}`.trim(), short: words(q.short, 4).toUpperCase() || place.slice(0, 3).toUpperCase(), color: bright(color), rawColor: color, ovr: n(q.ovr), off: n(q.off), def: n(q.def) };
}
export const TEAM_IDS = RAW.map((r) => r[0]);

// Position rating templates (offsets from team OVR) so every player has authentic strengths & weaknesses.
const ARCH = {
  QB: { spd: -2, acc: 0, agi: 1, str: -8, sta: 4, jmp: -6, thp: 7, tha: 7, btk: -4, elu: 0, trk: -10, car: -6, cth: -18, cit: -18, spc: -18, rte: -18, pbk: -24, rbk: -24, pmv: -12, bsh: -8, tak: -4, pow: -6, mcv: -10, zcv: -4, prc: 2, kpw: 6 },
  HB: { spd: 7, acc: 7, agi: 7, str: 0, sta: 4, jmp: 2, thp: -24, tha: -24, btk: 8, elu: 8, trk: 5, car: 6, cth: 0, cit: -2, spc: -4, rte: 0, pbk: -8, rbk: -6, pmv: -10, bsh: -6, tak: 0, pow: 2, mcv: 2, zcv: 4, prc: 2, kpw: -18 },
  X:  { spd: 8, acc: 8, agi: 7, str: -8, sta: 4, jmp: 7, thp: -26, tha: -26, btk: 2, elu: 5, trk: -8, car: 0, cth: 8, cit: 6, spc: 8, rte: 7, pbk: -16, rbk: -10, pmv: -14, bsh: -10, tak: -2, pow: -4, mcv: 7, zcv: 6, prc: 4, kpw: -22 },
  Z:  { spd: 9, acc: 8, agi: 7, str: -10, sta: 4, jmp: 5, thp: -26, tha: -26, btk: 0, elu: 6, trk: -10, car: 0, cth: 7, cit: 4, spc: 6, rte: 6, pbk: -16, rbk: -12, pmv: -14, bsh: -10, tak: -4, pow: -6, mcv: 8, zcv: 5, prc: 3, kpw: -22 },
  H:  { spd: 6, acc: 7, agi: 8, str: -6, sta: 4, jmp: 3, thp: -24, tha: -24, btk: 2, elu: 7, trk: -6, car: 2, cth: 7, cit: 7, spc: 4, rte: 8, pbk: -12, rbk: -8, pmv: -10, bsh: -8, tak: 0, pow: -2, mcv: 6, zcv: 7, prc: 5, kpw: -20 },
  Y:  { spd: 0, acc: 1, agi: 0, str: 6, sta: 4, jmp: 4, thp: -24, tha: -24, btk: 4, elu: -2, trk: 6, car: 4, cth: 6, cit: 8, spc: 5, rte: 3, pbk: 4, rbk: 6, pmv: 0, bsh: 2, tak: 5, pow: 6, mcv: 0, zcv: 4, prc: 4, kpw: -16 },
  C:  { spd: -16, acc: -14, agi: -14, str: 10, sta: 5, jmp: -12, thp: -28, tha: -28, btk: -10, elu: -18, trk: 2, car: -6, cth: -22, cit: -20, spc: -24, rte: -24, pbk: 8, rbk: 9, pmv: 6, bsh: 8, tak: 6, pow: 7, mcv: -18, zcv: -16, prc: 4, kpw: -20 },
  LG: { spd: -15, acc: -13, agi: -14, str: 10, sta: 4, jmp: -12, thp: -28, tha: -28, btk: -10, elu: -18, trk: 2, car: -6, cth: -22, cit: -20, spc: -24, rte: -24, pbk: 7, rbk: 9, pmv: 7, bsh: 8, tak: 6, pow: 7, mcv: -18, zcv: -16, prc: 3, kpw: -20 },
  RG: { spd: -15, acc: -13, agi: -14, str: 10, sta: 4, jmp: -12, thp: -28, tha: -28, btk: -10, elu: -18, trk: 2, car: -6, cth: -22, cit: -20, spc: -24, rte: -24, pbk: 7, rbk: 9, pmv: 7, bsh: 8, tak: 6, pow: 7, mcv: -18, zcv: -16, prc: 3, kpw: -20 },
  LT: { spd: -11, acc: -9, agi: -9, str: 9, sta: 5, jmp: -8, thp: -28, tha: -28, btk: -8, elu: -14, trk: 2, car: -6, cth: -20, cit: -18, spc: -22, rte: -22, pbk: 9, rbk: 7, pmv: 9, bsh: 7, tak: 6, pow: 6, mcv: -16, zcv: -14, prc: 4, kpw: -20 },
  RT: { spd: -12, acc: -10, agi: -10, str: 9, sta: 5, jmp: -8, thp: -28, tha: -28, btk: -8, elu: -14, trk: 2, car: -6, cth: -20, cit: -18, spc: -22, rte: -22, pbk: 8, rbk: 8, pmv: 8, bsh: 8, tak: 6, pow: 6, mcv: -16, zcv: -14, prc: 4, kpw: -20 },
};

const KEYS = Object.keys(ARCH.QB);

/** Deterministic individual player ratings (55..99) for a seat & team OVR. */
export function makeRatings(seed, role, teamOvr = 82, skill = 0.6) {
  const rng = makeRng(`rat/${seed}/${role}`);
  const base = clamp(teamOvr + (skill - 0.6) * 14 + (rng.next() + rng.next() - 1) * 5, 62, 96);
  const A = ARCH[role] ?? ARCH.HB;
  const R = { ovr: Math.round(clamp(base, 60, 99)) };
  for (const k of KEYS) {
    const jitter = (rng.next() + rng.next() - 1) * 4.5;
    R[k] = Math.round(clamp(base + (A[k] ?? 0) + jitter, 52, 99));
  }
  return R;
}

/** Normalized rating factor around 80 OVR: 60 -> ~0.86, 80 -> 1.0, 99 -> ~1.13. */
export const ratK = (v, span = 0.14) => 1 + clamp(((v ?? 80) - 80) / 20, -1.2, 1.0) * span;

/** Top two display ratings for a player's current role (for pre-snap L2 overlay & matchup HUD). */
export function topRatings(R, role, att) {
  if (!R) return '';
  const pairs = att
    ? ({ QB: [['THP', R.thp], ['THA', R.tha]], HB: [['SPD', R.spd], ['ELU', R.elu]], X: [['SPD', R.spd], ['CTH', R.cth]], Z: [['SPD', R.spd], ['CTH', R.cth]], H: [['RTE', R.rte], ['CIT', R.cit]], Y: [['CIT', R.cit], ['RBK', R.rbk]] }[role] ?? [['PBK', R.pbk], ['RBK', R.rbk]])
    : ({ CB1: [['MCV', R.mcv], ['SPD', R.spd]], CB2: [['MCV', R.mcv], ['SPD', R.spd]], NB: [['ZCV', R.zcv], ['MCV', R.mcv]], FS: [['ZCV', R.zcv], ['PRC', R.prc]], SS: [['POW', R.pow], ['ZCV', R.zcv]], MLB: [['TAK', R.tak], ['POW', R.pow]], OLB: [['TAK', R.tak], ['BSH', R.bsh]] }[role] ?? [['PMV', R.pmv], ['BSH', R.bsh]]);
  return pairs.map(([k, v]) => `${v} ${k}`).join(' · ');
}
