// All 136 FBS college programs from College Football 26 (flamingo-inspired knock-offs), plus individual CFB 26 player ratings.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { bright } from './teams.js';

export const FBS_CONFS = {
  sec: 'South-Beak Conference (SEC)',
  b10: 'Big Feather Ten (B10)',
  b12: 'Big Nest 12 (B12)',
  acc: 'Atlantic Wing Coast (ACC)',
  pac: 'Pacific Plume 2 (PAC)',
  aac: 'American Flock (AAC)',
  mwc: 'Mountain Wing West (MWC)',
  sbc: 'Sun Beak Belt (SBC)',
  mac: 'Mid-Marsh Conference (MAC)',
  cusa: 'Conference Flamingo USA (CUSA)',
  ind: 'Independent Flocks (IND)',
};

// [id, conf, place, nick, short, color, ovr, off, def]
const RAW = [
  // SEC (16)
  ['bama', 'sec', 'Alabird', 'Crimson Plumes', 'ALA', '#b51a36', 92, 91, 92],
  ['ark', 'sec', 'Arkanbeak', 'Razorwings', 'ARK', '#c22036', 80, 81, 79],
  ['aub', 'sec', 'Aubill', 'War Flamingos', 'AUB', '#1b4785', 84, 83, 84],
  ['fla', 'sec', 'Flamingo Bay', 'Wadergators', 'FLA', '#1c56c4', 84, 84, 83],
  ['uga', 'sec', 'Georgibird', 'Dawgmingos', 'UGA', '#cc1433', 93, 92, 94],
  ['uk', 'sec', 'Kentuckwing', 'Wildplumes', 'UK', '#1d58c4', 79, 77, 81],
  ['lsu', 'sec', 'Lagoon State', 'Bayou Beaks', 'LSU', '#6c34a8', 90, 91, 88],
  ['msst', 'sec', 'Marsh State', 'Mud-Dogs', 'MSU', '#8c2238', 77, 78, 76],
  ['miz', 'sec', 'Mizzou-Bill', 'Gold Plumes', 'MIZ', '#d49a1a', 85, 85, 84],
  ['ou', 'sec', 'Oklamingos', 'Pink Sooners', 'OU', '#a81c30', 87, 86, 87],
  ['miss', 'sec', 'Ole Marsh', 'Flock Rebels', 'OMS', '#2255a8', 88, 90, 86],
  ['sc', 'sec', 'South Coral', 'Gamebeaks', 'SC', '#9c1b33', 85, 84, 86],
  ['tenn', 'sec', 'Tennessea', 'Vol-Waders', 'TEN', '#e8751a', 88, 89, 87],
  ['tex', 'sec', 'Tex-Nest', 'Longnecks', 'TEX', '#cc5a14', 93, 93, 92],
  ['tamu', 'sec', 'Tex-Marsh A&M', 'Aggie Bills', 'TAM', '#7a1f36', 87, 86, 88],
  ['van', 'sec', 'Vanderbill', 'Commo-Waders', 'VAN', '#b89438', 79, 80, 78],

  // Big Ten (18)
  ['ill', 'b10', 'Illini-Wing', 'Fighting Bills', 'ILL', '#e0581e', 83, 82, 83],
  ['ind', 'b10', 'Indi-Plume', 'Hoosier Beaks', 'IND', '#b31b2c', 86, 87, 85],
  ['iowa', 'b10', 'Iowader', 'Hawkmingos', 'IOW', '#d9a416', 83, 78, 88],
  ['md', 'b10', 'Marylagoon', 'Terrabeaks', 'MD', '#d12432', 79, 80, 78],
  ['mich', 'b10', 'Michi-Marsh', 'Waderines', 'MIC', '#1f4994', 89, 87, 91],
  ['msu', 'b10', 'Michi-State', 'Sparta-Bills', 'MSU2', '#1d7548', 80, 80, 80],
  ['minn', 'b10', 'Minne-Wader', 'Golden Stilts', 'MIN', '#99223b', 81, 80, 82],
  ['neb', 'b10', 'Nebrask-Beak', 'Corn-Flocks', 'NEB', '#d41c2c', 83, 82, 84],
  ['nw', 'b10', 'North-Wing', 'Wild-Waders', 'NW', '#683aa8', 77, 75, 79],
  ['osu', 'b10', 'Ohio Stilt', 'Buckbeaks', 'OSU', '#cc182c', 94, 94, 93],
  ['ore', 'b10', 'Eugenebill', 'Pink Ducks', 'ORE', '#188542', 93, 94, 91],
  ['psu', 'b10', 'Penn-Plume', 'Nittany Bills', 'PSU', '#1e4280', 91, 90, 92],
  ['pur', 'b10', 'Pur-Plume', 'Boilermingos', 'PUR', '#c29838', 74, 75, 74],
  ['rut', 'b10', 'Rut-Marsh', 'Scarlet Beaks', 'RUT', '#cc2233', 79, 79, 79],
  ['ucla', 'b10', 'UC Lagoon', 'Bruin-Bills', 'UCL', '#2a7fd4', 80, 81, 79],
  ['usc', 'b10', 'South Coral U', 'Trojan Plumes', 'USC', '#b81d33', 87, 89, 85],
  ['wash', 'b10', 'Wash-Wing', 'Huskmingos', 'WAS', '#5e359e', 84, 84, 83],
  ['wis', 'b10', 'Wisco-Wader', 'Badger-Beaks', 'WIS', '#c91c2c', 82, 81, 83],

  // Big 12 (16)
  ['ariz', 'b12', 'Arizo-Nest', 'Wild-Beaks', 'ARZ', '#1c4da8', 81, 82, 80],
  ['asu', 'b12', 'Arizo-Stilt', 'Sun Flamingos', 'ASU', '#a8223d', 87, 88, 86],
  ['bay', 'b12', 'Bay-Plume', 'Bear-Waders', 'BAY', '#1c7844', 83, 84, 81],
  ['byu', 'b12', 'Brigham Bill', 'Cougar-Stilts', 'BYU', '#1b52b8', 85, 84, 86],
  ['cin', 'b12', 'Cinci-Wing', 'Bear-Beaks', 'CIN', '#cc2230', 80, 80, 80],
  ['col', 'b12', 'Colora-Plume', 'Buff-Flocks', 'COL', '#c29b38', 84, 86, 82],
  ['hou', 'b12', 'Houst-Wing', 'Coog-Waders', 'HOU', '#d12432', 79, 78, 80],
  ['isu', 'b12', 'Iowa Stilt', 'Cyclo-Beaks', 'ISU', '#c41e36', 86, 85, 86],
  ['ku', 'b12', 'Kans-Wing', 'Jaymingos', 'KU', '#1c56c9', 82, 83, 80],
  ['ksu', 'b12', 'Kans-Stilt', 'Wild-Stilts', 'KSU', '#6d39a8', 86, 86, 85],
  ['okst', 'b12', 'Okla-Stilt', 'Cow-Flamingos', 'OKS', '#e86814', 80, 81, 79],
  ['tcu', 'b12', 'TC-Wing', 'Horned Beaks', 'TCU', '#6238a8', 83, 84, 81],
  ['ttu', 'b12', 'Tex-Tech Bill', 'Red Plumes', 'TTU', '#cc1e2c', 85, 87, 83],
  ['ucf', 'b12', 'Central Flock', 'Knight-Bills', 'UCF', '#c49b33', 81, 82, 80],
  ['utah', 'b12', 'Utah-Wing', 'Ute-Flamingos', 'UTA', '#cc1a2e', 84, 82, 86],
  ['wvu', 'b12', 'West Marsh', 'Mountain Beaks', 'WVU', '#1f54a8', 81, 81, 80],

  // ACC (17)
  ['bc', 'acc', 'Boston Beak', 'Eagle-Stilts', 'BC', '#a62238', 80, 80, 80],
  ['cal', 'acc', 'Cali-Plume', 'Golden Waders', 'CAL', '#1b4e99', 80, 80, 80],
  ['clem', 'acc', 'Clem-Wing', 'Tiger-Bills', 'CLM', '#eb6517', 90, 90, 90],
  ['duke', 'acc', 'Duke-Stilt', 'Blue Beaks', 'DUK', '#1e4db8', 82, 81, 83],
  ['fsu', 'acc', 'Flori-Stilt', 'Semi-Plumes', 'FSU', '#9c223b', 83, 83, 83],
  ['gt', 'acc', 'Georgi-Tech', 'Yellow Beaks', 'GT', '#c79b2c', 83, 84, 81],
  ['lou', 'acc', 'Louis-Bill', 'Cardi-Waders', 'LOU', '#cf1e2e', 85, 86, 84],
  ['mia', 'acc', 'Miami Marsh', 'Hurri-Flocks', 'MIA', '#eb6b1c', 89, 91, 87],
  ['ncst', 'acc', 'NC Stilt', 'Wolf-Beaks', 'NCS', '#cc1e2c', 82, 82, 82],
  ['unc', 'acc', 'North Coral', 'Tar-Plumes', 'UNC', '#4ea0e0', 82, 83, 81],
  ['pitt', 'acc', 'Pitt-Plume', 'Panther-Bills', 'PIT', '#2158b8', 82, 82, 82],
  ['smu', 'acc', 'South Marsh U', 'Mustang-Beaks', 'SMU', '#cf2036', 86, 87, 85],
  ['stan', 'acc', 'Stan-Plume', 'Tree-Waders', 'STA', '#a81e30', 77, 77, 77],
  ['syr', 'acc', 'Syra-Wing', 'Orange Bills', 'SYR', '#eb6a14', 82, 84, 80],
  ['uva', 'acc', 'Virgini-Wing', 'Cava-Flocks', 'UVA', '#264f9c', 78, 78, 78],
  ['vt', 'acc', 'Virgini-Tech', 'Hokie-Beaks', 'VT', '#99223c', 82, 82, 82],
  ['wake', 'acc', 'Wake Marsh', 'Deacon-Bills', 'WAK', '#c29a32', 77, 78, 76],

  // Pac-12 (2)
  ['orst', 'pac', 'Ore-Stilt', 'Beaver-Bills', 'ORS', '#e65c14', 79, 80, 78],
  ['wsu', 'pac', 'Wash-Stilt', 'Coug-Plumes', 'WSU', '#b51e36', 80, 82, 78],

  // American / AAC (14)
  ['army', 'aac', 'Army-Wing', 'Black Plumes', 'ARM', '#b8943a', 80, 81, 79],
  ['char', 'aac', 'Char-Lagoon', '49er-Beaks', 'CHA', '#1b7a48', 73, 73, 73],
  ['ecu', 'aac', 'East Coral', 'Pirate-Bills', 'ECU', '#6d39a8', 77, 78, 76],
  ['fau', 'aac', 'Flamingo Atl.', 'Owl-Waders', 'FAU', '#1d54a8', 74, 74, 74],
  ['mem', 'aac', 'Memphi-Bill', 'Tiger-Waders', 'MEM', '#1c56b8', 82, 83, 80],
  ['navy', 'aac', 'Navy-Nest', 'Mid-Waders', 'NAV', '#224c8c', 79, 80, 78],
  ['unt', 'aac', 'North Tex-Bill', 'Mean Plumes', 'UNT', '#198548', 77, 80, 74],
  ['rice', 'aac', 'Rice-Marsh', 'Owl-Bills', 'RIC', '#2a569e', 74, 74, 74],
  ['usf', 'aac', 'South Flock', 'Bull-Waders', 'USF', '#1a7d48', 79, 80, 78],
  ['tem', 'aac', 'Temple-Wing', 'Owl-Plumes', 'TEM', '#b31e36', 72, 72, 72],
  ['tul', 'aac', 'Tul-Lagoon', 'Green Waders', 'TUL', '#168568', 83, 83, 83],
  ['tlsa', 'aac', 'Tulsa-Bill', 'Gold-Beaks', 'TLS', '#2458a8', 72, 73, 71],
  ['uab', 'aac', 'UA-Beak', 'Blazer-Bills', 'UAB', '#1b7548', 74, 75, 73],
  ['utsa', 'aac', 'UT-Sandbar', 'Road-Waders', 'UTS', '#e3641a', 78, 79, 77],

  // Mountain West (12)
  ['af', 'mwc', 'Air-Flock', 'Falcon-Bills', 'AF', '#2266cc', 76, 76, 76],
  ['bsu', 'mwc', 'Boise-Beak', 'Blue Broncos', 'BSU', '#1d56d4', 85, 86, 84],
  ['csu', 'mwc', 'Colo-Stilt', 'Ram-Plumes', 'CSU', '#1e7844', 77, 77, 77],
  ['fres', 'mwc', 'Fresno-Flock', 'Bull-Beaks', 'FRS', '#cc1e30', 78, 78, 78],
  ['haw', 'mwc', 'Hawai-Wing', 'Rainbow Bills', 'HAW', '#1a8052', 75, 77, 73],
  ['nev', 'mwc', 'Neva-Nest', 'Wolf-Plumes', 'NEV', '#24549c', 74, 74, 74],
  ['unm', 'mwc', 'New Marsh U', 'Lobo-Beaks', 'UNM', '#cc2238', 75, 77, 73],
  ['sdsu', 'mwc', 'San Diego Bill', 'Aztec-Plumes', 'SDS', '#c41e30', 76, 75, 77],
  ['sjsu', 'mwc', 'San Jose Wing', 'Spartan-Bills', 'SJS', '#1f5cc4', 77, 79, 75],
  ['unlv', 'mwc', 'Vegas-Flock', 'Rebel-Plumes', 'UNL', '#cc2233', 82, 83, 81],
  ['usu', 'mwc', 'Utah Stilt', 'Aggie-Waders', 'USU', '#245299', 75, 76, 74],
  ['wyo', 'mwc', 'Wyo-Wing', 'Cowboy-Bills', 'WYO', '#d49a22', 75, 74, 76],

  // Sun Belt (14)
  ['app', 'sbc', 'App-Plume', 'Mountie-Bills', 'APP', '#d4a01c', 78, 78, 78],
  ['arst', 'sbc', 'Ark-Stilt', 'Red-Waders', 'ARS', '#cc1e2e', 76, 77, 75],
  ['ccu', 'sbc', 'Coast-Coral', 'Chanti-Bills', 'CCU', '#188a8a', 77, 78, 76],
  ['gaso', 'sbc', 'Georgi-South', 'Eagle-Plumes', 'GSO', '#245499', 78, 79, 77],
  ['gast', 'sbc', 'Georgi-Stilt', 'Panther-Beaks', 'GST', '#1e58cc', 75, 76, 74],
  ['jmu', 'sbc', 'James Marsh', 'Duke-Plumes', 'JMU', '#6b38a8', 82, 82, 82],
  ['ul', 'sbc', 'Louisi-Lagoon', 'Cajun-Beaks', 'ULL', '#cc1e2e', 80, 81, 79],
  ['ulm', 'sbc', 'Marsh-Monroe', 'Warhawk-Bills', 'ULM', '#992238', 74, 74, 74],
  ['mrsh', 'sbc', 'Marsh-Hall', 'Thundering Bills', 'MRH', '#19874c', 79, 79, 79],
  ['odu', 'sbc', 'Old Dune U', 'Monarch-Beaks', 'ODU', '#2864a8', 76, 76, 76],
  ['usa', 'sbc', 'South Alabird', 'Jag-Plumes', 'USA', '#2052a8', 77, 78, 76],
  ['usm', 'sbc', 'South Marsh', 'Gold-Eagles', 'USM', '#d9a41a', 73, 73, 73],
  ['txst', 'sbc', 'Tex-Stilt', 'Bobcat-Bills', 'TXS', '#8f2438', 79, 81, 77],
  ['troy', 'sbc', 'Troy-Wing', 'Trojan-Beaks', 'TRY', '#a82236', 76, 76, 76],

  // MAC (13)
  ['akr', 'mac', 'Akro-Nest', 'Zip-Waders', 'AKR', '#245299', 71, 71, 71],
  ['ball', 'mac', 'Ball-Stilt', 'Cardi-Bills', 'BAL', '#cc2233', 73, 74, 72],
  ['bgsu', 'mac', 'Bowl-Marsh', 'Falcon-Plumes', 'BGS', '#e66418', 77, 77, 77],
  ['buf', 'mac', 'Buff-Wing', 'Bull-Plumes', 'BUF', '#1e58c4', 77, 77, 77],
  ['cmu', 'mac', 'Central Marsh', 'Chip-Beaks', 'CMU', '#9c2238', 74, 74, 74],
  ['emu', 'mac', 'East Marsh', 'Eagle-Beaks', 'EMU', '#1a7d48', 74, 74, 74],
  ['kent', 'mac', 'Kent-Stilt', 'Flash-Bills', 'KNT', '#24549c', 69, 69, 69],
  ['umas', 'mac', 'U-Marsh', 'Minute-Bills', 'UMA', '#9c243a', 71, 71, 71],
  ['moh', 'mac', 'Miami-Ohio Bill', 'Red-Plumes', 'MOH', '#cc2030', 78, 77, 79],
  ['niu', 'mac', 'North Illi-Wing', 'Husky-Bills', 'NIU', '#cc2232', 77, 76, 78],
  ['ohio', 'mac', 'Ohio-Wing', 'Bobcat-Beaks', 'OHI', '#1a7d48', 79, 79, 79],
  ['tol', 'mac', 'Tole-Plume', 'Rocket-Bills', 'TOL', '#2056b0', 79, 80, 78],
  ['wmu', 'mac', 'West Marsh U', 'Bronco-Bills', 'WMU', '#a3642e', 76, 77, 75],

  // Conference USA (12)
  ['del', 'cusa', 'Dela-Wader', 'Blue Hens', 'DEL', '#1f64c4', 74, 75, 73],
  ['fiu', 'cusa', 'Flamingo Int.', 'Panther-Plumes', 'FIU', '#225299', 73, 73, 73],
  ['jsu', 'cusa', 'Jack-Stilt', 'Game-Plumes', 'JSU', '#cc2030', 78, 79, 77],
  ['ken', 'cusa', 'Kenne-Wing', 'Owl-Stilts', 'KEN', '#d9a41a', 71, 71, 71],
  ['lib', 'cusa', 'Liber-Wing', 'Flame-Bills', 'LIB', '#c42038', 79, 80, 78],
  ['lt', 'cusa', 'Lagoon Tech', 'Bull-Stilts', 'LT', '#1f58c4', 74, 74, 74],
  ['mtsu', 'cusa', 'Mid-Marsh', 'Blue-Raiders', 'MTS', '#1e60cc', 73, 73, 73],
  ['most', 'cusa', 'Mo-Stilt', 'Bear-Beaks', 'MOS', '#992238', 72, 72, 72],
  ['nmsu', 'cusa', 'NM-Stilt', 'Aggie-Plumes', 'NMS', '#a62036', 72, 72, 72],
  ['shsu', 'cusa', 'Sam-Stilt', 'Bearkat-Bills', 'SHS', '#e66818', 77, 77, 77],
  ['utep', 'cusa', 'UT-Plume', 'Miner-Beaks', 'UTP', '#e66216', 72, 72, 72],
  ['wku', 'cusa', 'West Kent-Bill', 'Topper-Plumes', 'WKU', '#cc2030', 78, 80, 76],

  // Independents (2)
  ['nd', 'ind', 'Notre Plume', 'Fighting Flamingos', 'ND', '#c9a22c', 92, 91, 93],
  ['ucon', 'ind', 'U-Conwing', 'Husky-Waders', 'UCN', '#224c94', 77, 77, 77],
];

export const FBS_TEAMS = Object.fromEntries(RAW.map(([id, conf, place, nick, short, color, ovr, off, def]) => [id, { id, conf, place, nick, name: `${place} ${nick}`, short, color: bright(color), rawColor: color, ovr, off, def }]));
export const FBS_IDS = RAW.map((r) => r[0]);
export const nextFbsTeam = (id) => FBS_IDS[(FBS_IDS.indexOf(id) + 1) % FBS_IDS.length];

// Position rating templates (offsets from team OVR) so every player has authentic CFB 26 strengths & weaknesses.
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

/** Deterministic CFB 26 individual player ratings (55..99) for a seat & team OVR. */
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
