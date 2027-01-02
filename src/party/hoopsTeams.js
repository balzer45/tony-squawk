// The league: thirty-two clubs in two conferences, their colours, and what kind of player each bird is.
import { clamp } from '../core/math.js';
/** The short name of a club in the code is as old as the league and never changes, so every season and career ever saved still finds its club. The names on the shirts may. */
export const CLUBS = {
  stilts: { name: 'Big Apple Stilts', nick: 'Stilts', short: 'BIG', color: '#1f6fd6', trim: '#ff8a2e', sys: 'balance' }, skaters: { name: 'Lone Star Mallards', nick: 'Mallards', short: 'LSM', color: '#0b5cab', trim: '#c3ced8', sys: 'motion' },
  boilers: { name: 'Motor City Boilers', nick: 'Boilers', short: 'MOT', color: '#d11f3e', trim: '#1f4fb5', sys: 'grind' }, croakers: { name: 'Beantown Croakers', nick: 'Croakers', short: 'BEA', color: '#0f9d4a', trim: '#ffffff', sys: 'space' },
  cinders: { name: 'Space City Rockhoppers', nick: 'Rockhoppers', short: 'SPC', color: '#d4202f', trim: '#c8ccd2', sys: 'grind' }, mirages: { name: 'Golden Gate Warblers', nick: 'Warblers', short: 'GGW', color: '#1f4fc4', trim: '#ffc72c', sys: 'space' },
  walkers: { name: 'Mile High Nuthatches', nick: 'Nuthatches', short: 'MHN', color: '#16305e', trim: '#ffc72c', sys: 'motion' }, pigeons: { name: 'Brownstone Pigeons', nick: 'Pigeons', short: 'BRO', color: '#2b2f38', trim: '#ffffff', sys: 'balance' },
  divers: { name: 'Orange Grove Magpies', nick: 'Magpies', short: 'ORA', color: '#1583d8', trim: '#d7dee6', sys: 'grind' }, crabbers: { name: 'Windy City Bullfinches', nick: 'Bullfinches', short: 'WIN', color: '#c8102e', trim: '#1c1a22', sys: 'run' },
  drifters: { name: 'Forest City Cavalgulls', nick: 'Cavalgulls', short: 'FOR', color: '#7d1d3a', trim: '#ffb81c', sys: 'space' }, honkers: { name: 'Riverwalk Spurfowl', nick: 'Spurfowl', short: 'RIV', color: '#b4bcc6', trim: '#1c1a22', sys: 'balance' },
  nightjars: { name: 'Twin Lakes Timberowls', nick: 'Timberowls', short: 'TWI', color: '#123a6b', trim: '#7ed321', sys: 'grind' }, dodos: { name: 'River City Kingfishers', nick: 'Kingfishers', short: 'RCK', color: '#6b35a5', trim: '#c3ced8', sys: 'run' },
  maulers: { name: 'Queen City Hummers', nick: 'Hummers', short: 'QUE', color: '#13a3b5', trim: '#4b2a8c', sys: 'space' }, strutters: { name: 'Neon Strip Strutters', nick: 'Strutters', short: 'NEO', color: '#e0b040', trim: '#ff3f97', sys: 'run' },
  paddlers: { name: 'Crossroads Prancers', nick: 'Prancers', short: 'CRO', color: '#ffc233', trim: '#12306b', sys: 'run' }, terns: { name: 'Cream City Ducks', nick: 'Ducks', short: 'CRE', color: '#1c6b3c', trim: '#efe3c2', sys: 'space' },
  plumes: { name: 'South Beach Heatwings', nick: 'Heatwings', short: 'SOU', color: '#a8182f', trim: '#ff9a1f', sys: 'grind' }, bills: { name: 'Capital Bills', nick: 'Bills', short: 'CAP', color: '#16386e', trim: '#e03a4a', sys: 'run' },
  preeners: { name: 'Liberty Bell Preeners', nick: 'Preeners', short: 'LIB', color: '#2468d8', trim: '#e8304a', sys: 'post' }, petrels: { name: 'Maple City Petrels', nick: 'Petrels', short: 'MAP', color: '#c2143c', trim: '#b9c0d4', sys: 'motion' },
  herons: { name: 'Peachtree Herons', nick: 'Herons', short: 'PEA', color: '#e23a3a', trim: '#d6f24a', sys: 'run' }, stompers: { name: 'Emerald City Songbirds', nick: 'Songbirds', short: 'EME', color: '#0a7a4a', trim: '#ffd21f', sys: 'balance' },
  quills: { name: 'Red Dirt Thunderbirds', nick: 'Thunderbirds', short: 'RED', color: '#1e8fe0', trim: '#ff6a2e', sys: 'grind' }, rocs: { name: 'Bluff City Rocs', nick: 'Rocs', short: 'BLU', color: '#5a7fb0', trim: '#12284a', sys: 'post' },
  condors: { name: 'Crescent City Spoonbills', nick: 'Spoonbills', short: 'CRC', color: '#1a3a5e', trim: '#c9a45c', sys: 'post' }, vultures: { name: 'Tinseltown Drakes', nick: 'Drakes', short: 'TIN', color: '#6a2aa8', trim: '#ffc72c', sys: 'balance' },
  runners: { name: 'Desert Valley Sunbirds', nick: 'Sunbirds', short: 'DES', color: '#ff7a1f', trim: '#3b1a6e', sys: 'grind' }, swifts: { name: 'Rose City Swifts', nick: 'Swifts', short: 'ROS', color: '#e0243a', trim: '#1c1a22', sys: 'run' },
  grebes: { name: 'Salt Flats Jays', nick: 'Jays', short: 'SAL', color: '#3a1f78', trim: '#ffe23a', sys: 'space' }, snipes: { name: 'Surf City Snipes', nick: 'Snipes', short: 'SUR', color: '#1d4fa8', trim: '#e0243a', sys: 'balance' },
};
/** The two halves of the league. Playoffs start inside them. */
export const WINGS = { tide: 'Tide Conference', dune: 'Dune Conference' };
for (const id of ['herons', 'croakers', 'pigeons', 'maulers', 'crabbers', 'drifters', 'boilers', 'paddlers', 'plumes', 'terns', 'stilts', 'divers', 'preeners', 'petrels', 'bills', 'nightjars']) CLUBS[id].wing = 'tide';
for (const c of Object.values(CLUBS)) c.wing ??= 'dune';
export const CLUB_IDS = Object.keys(CLUBS);
/** Two teams of hopefuls for a showcase on the beach. They belong to no league. */
Object.assign(CLUBS, { sand: { name: 'Sandbar Skippers', nick: 'Skippers', short: 'SAN', color: '#ffb84d', trim: '#2a0d3f', wing: 'tide' }, shell: { name: 'Shell Beach Shufflers', nick: 'Shufflers', short: 'SHE', color: '#2fb8d8', trim: '#fff3d1', wing: 'dune' } });
/** The crews at the lot, for street games in a career (careerStreet.js). In no league either. */
Object.assign(CLUBS, { night: { name: 'The Night Shift', nick: 'Night Shift', short: 'NIT', color: '#ff3f97', trim: '#1d1524', wing: 'tide' }, bins: { name: 'Dumpster Divas', nick: 'Divas', short: 'DIV', color: '#3fae5a', trim: '#f2ffd9', wing: 'dune' }, chains: { name: 'Chain Net Choir', nick: 'Choir', short: 'CHO', color: '#8d97a8', trim: '#14161c', wing: 'dune' }, kiosk: { name: 'Corner Kiosk Kicks', nick: 'Kicks', short: 'KIX', color: '#ffc21f', trim: '#2a1a08', wing: 'dune' }, cones: { name: 'Traffic Cone Crew', nick: 'Cones', short: 'CON', color: '#ff7a1f', trim: '#ffffff', wing: 'dune' }, limos: { name: 'Limousine Flock', nick: 'Limousines', short: 'LIM', color: '#3a2a78', trim: '#ffe27a', wing: 'dune' } });
// ---------- clubs that players built themselves. They live inside a season's file and join the list while that season is open
const HEX = /^#[0-9a-f]{6}$/i, plain = (v, n) => `${v ?? ''}`.replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n);
/** A built club made safe to show, or null when it has no name. */
export function cleanClub(c) { const place = plain(c?.place, 16), nick = plain(c?.nick, 14); if (!place || !nick) return null; return { place, nick, name: `${place} ${nick}`, short: (place.replace(/[^\p{L}\p{N}]/gu, '') + nick + 'XXX').slice(0, 3).toUpperCase(), color: HEX.test(c.color) ? c.color : '#ff3f97', trim: HEX.test(c.trim) ? c.trim : '#ffe27a', wing: c.wing === 'dune' ? 'dune' : 'tide', sys: plain(c.sys, 12) || null, own: true }; }
export const OWN_ID = /^x\d{1,2}$/;
/** The built clubs of the season that is open now. The ones of the season before leave the list. */
export function useClubs(extra = {}) { const L = Object.entries(extra ?? {}).filter(([id]) => OWN_ID.test(id)).map(([id, c]) => [id, cleanClub(c)]).filter((q) => q[1]); for (const id of Object.keys(CLUBS)) if (CLUBS[id].own && !L.some((q) => q[0] === id)) delete CLUBS[id]; for (const [id, c] of L) CLUBS[id] = c; return Object.fromEntries(L); }
/** How far apart two colours look, roughly the way eyes see it. */
const lab = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2), f = Math.cbrt, x = f(0.4124 * r + 0.3576 * g + 0.1805 * b), y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.089); return [116 * y, 500 * (x / 0.983 - y), 200 * (y - z)]; };
/** Clubs by their name in the list, or as they are. */
const paint = (c) => (typeof c === 'string' ? CLUBS[c] : c).color;
export const apart = (a, b) => { const p = lab(paint(a)), q = lab(paint(b)); return Math.hypot((p[0] - q[0]) * 0.8, p[1] - q[1], p[2] - q[2]); };
/** Clubs whose colours are too close to tell apart on one court. The visitors wear white then. */
export const clash = (a, b) => a === b || apart(a, b) < 44;
/** The next club that can play against `foe`, going round. */
export const nextClub = (id, foe) => { for (let i = CLUB_IDS.indexOf(id) + 1; ; i++) { const c = CLUB_IDS[i % CLUB_IDS.length]; if (!foe || !clash(c, foe)) return c; } };

const TYPES = [['Sharpshooter', ['steady']], ['High flyer', ['jump', 'glide']], ['Speedster', ['speed', 'accel']], ['Ball wizard', ['turn', 'grip']], ['Lockdown', ['reach', 'stop']], ['Powerhouse', ['dash', 'tank']]];
const SPAN = { steady: 0.6, jump: 0.45, glide: 0.45, speed: 0.4, accel: 0.55, turn: 0.55, grip: 0.7, reach: 0.5, stop: 0.7, dash: 0.6, tank: 0.7 };
/** The one number everybody argues about, 60 to 99, and what the bird is best at. Upgrades make most of it; a rival's cunning the rest. */
export function rating(b) {
  const up = (k) => clamp((b.S[k] - 1) / SPAN[k], 0, 1), all = Object.keys(SPAN), gear = all.reduce((n, k) => n + up(k), 0) / all.length, mind = b.human >= 0 ? 0.6 : b.skill, best = TYPES.map(([n, ks], i) => [n, ks.reduce((v, k) => v + up(k), 0) / ks.length + ((b.id * 7 + i * 3) % 11) * 0.004]).sort((p, q) => q[1] - p[1])[0][0];
  return { n: Math.round(clamp(62 + 27 * gear + 12 * (mind - 0.2), 60, 99)), type: best };
}
