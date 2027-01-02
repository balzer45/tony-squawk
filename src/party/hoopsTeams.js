// The league: thirty-two clubs in two conferences, their colours, and what kind of player each bird is.
import { clamp } from '../core/math.js';
/** The short name of a club in the code is as old as the league and never changes, so every season and career ever saved still finds its club. The names on the shirts may, and the players' own rosters change them (useClubs). Places, names and colours are all invented. */
export const CLUBS = {
  stilts: { name: 'Lagoon City Stilts', nick: 'Stilts', short: 'LAG', color: '#ff3f97', trim: '#2a0d3f', sys: 'balance' }, skaters: { name: 'Glass Pond Skaters', nick: 'Skaters', short: 'GLA', color: '#2fb8d8', trim: '#ffffff', sys: 'post' },
  boilers: { name: 'Ironwater Boilers', nick: 'Boilers', short: 'IRN', color: '#d9480f', trim: '#3b3f4a', sys: 'run' }, croakers: { name: 'Cobble Bay Croakers', nick: 'Croakers', short: 'COB', color: '#3fae2a', trim: '#ffe27a', sys: 'motion' },
  cinders: { name: 'Ember Hill Cinders', nick: 'Cinders', short: 'EMB', color: '#b3261e', trim: '#ffb347', sys: 'space' }, mirages: { name: 'Silver Dune Mirages', nick: 'Mirages', short: 'SDM', color: '#c49a6c', trim: '#0f5c63', sys: 'space' },
  walkers: { name: 'High Meadow Walkers', nick: 'Walkers', short: 'HIG', color: '#0f6b52', trim: '#f4e9c8', sys: 'space' }, pigeons: { name: 'Chimney Row Pigeons', nick: 'Pigeons', short: 'CHI', color: '#59616f', trim: '#f58fb8', sys: 'post' },
  divers: { name: 'Deepwater Divers', nick: 'Divers', short: 'DEE', color: '#0a3d91', trim: '#5ff0d0', sys: 'space' }, crabbers: { name: 'Tidepool Crabbers', nick: 'Crabbers', short: 'TID', color: '#e8590c', trim: '#12343b', sys: 'space' },
  drifters: { name: 'Fogbank Drifters', nick: 'Drifters', short: 'FOG', color: '#7a8fa6', trim: '#ff8a5c', sys: 'balance' }, honkers: { name: 'Reedmoor Honkers', nick: 'Honkers', short: 'REE', color: '#8a7a1f', trim: '#1f2a12', sys: 'grind' },
  nightjars: { name: 'Moonlake Nightjars', nick: 'Nightjars', short: 'MOO', color: '#35227a', trim: '#ffd6f0', sys: 'balance' }, dodos: { name: 'Lost Island Dodos', nick: 'Dodos', short: 'LOS', color: '#149e8c', trim: '#ffcf56', sys: 'run' },
  maulers: { name: 'Granite Gap Maulers', nick: 'Maulers', short: 'GRA', color: '#2c2f36', trim: '#9ae62f', sys: 'post' }, strutters: { name: 'Marquee Hill Strutters', nick: 'Strutters', short: 'MAR', color: '#d4145a', trim: '#ffe9a8', sys: 'grind' },
  paddlers: { name: 'Two Canals Paddlers', nick: 'Paddlers', short: 'TWO', color: '#1a7fb8', trim: '#ffdf8a', sys: 'run' }, terns: { name: 'Butter Bay Terns', nick: 'Terns', short: 'BUT', color: '#f2c230', trim: '#7a2e0e', sys: 'grind' },
  plumes: { name: 'Pink Sands Plumes', nick: 'Plumes', short: 'PIN', color: '#ff7ab8', trim: '#5a1846', sys: 'grind' }, bills: { name: 'Marble Hill Shoebills', nick: 'Shoebills', short: 'MBL', color: '#5b6b8c', trim: '#e9d8ff', sys: 'run' },
  preeners: { name: 'Mirrorlake Preeners', nick: 'Preeners', short: 'MIR', color: '#9b4fd6', trim: '#d8fff4', sys: 'grind' }, petrels: { name: 'Stormcliff Petrels', nick: 'Petrels', short: 'STO', color: '#1f4e5f', trim: '#ffb000', sys: 'run' },
  herons: { name: 'Willow Bend Herons', nick: 'Herons', short: 'WIL', color: '#4f7fd1', trim: '#e8ffd1', sys: 'balance' }, stompers: { name: 'Puddle Park Stompers', nick: 'Stompers', short: 'PUD', color: '#7b4a1e', trim: '#8fe3ff', sys: 'motion' },
  quills: { name: 'Inkwell Quills', nick: 'Quills', short: 'INK', color: '#1b1f6b', trim: '#f7f1dc', sys: 'space' }, rocs: { name: 'Skytop Rocs', nick: 'Rocs', short: 'SKY', color: '#8c1f4d', trim: '#f3b9a0', sys: 'motion' },
  condors: { name: 'Canyon Gate Condors', nick: 'Condors', short: 'CAN', color: '#a63d1c', trim: '#f6d5a8', sys: 'run' }, vultures: { name: 'Dry Gulch Vultures', nick: 'Vultures', short: 'DRY', color: '#6b6f2a', trim: '#ff6f61', sys: 'balance' },
  runners: { name: 'Saltpan Runners', nick: 'Runners', short: 'SLT', color: '#e39a7b', trim: '#3a1f2b', sys: 'balance' }, swifts: { name: 'Gale Point Swifts', nick: 'Swifts', short: 'GAL', color: '#00a86b', trim: '#14213d', sys: 'grind' },
  grebes: { name: 'Silt Flats Grebes', nick: 'Grebes', short: 'SIL', color: '#5e2b5f', trim: '#ffb3c7', sys: 'grind' }, snipes: { name: 'Breaker Bay Snipes', nick: 'Snipes', short: 'BRK', color: '#0091d5', trim: '#ff5d2e', sys: 'run' },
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
/** The thirty-two as the game ships them, whatever the open season calls them. */
const PLAIN = Object.fromEntries(CLUB_IDS.map((id) => [id, { ...CLUBS[id] }]));
export const plainClub = (id) => PLAIN[id];
/** Another name and other colours for one of the thirty-two, from a player's own rosters (rosterFile.js). Its place in the league and its system stay. */
export function cleanLook(id, c) { const B = PLAIN[id], name = plain(c?.name, 31), nick = plain(c?.nick, 14); if (!B) return null; return { ...B, name: name || B.name, nick: nick || B.nick, short: plain(c?.short, 3).toUpperCase() || B.short, color: HEX.test(c?.color) ? c.color : B.color, trim: HEX.test(c?.trim) ? c.trim : B.trim, worn: true }; }
export const cleanLooks = (L) => Object.fromEntries(Object.entries(L && typeof L === 'object' ? L : {}).filter(([id]) => Object.hasOwn(PLAIN, id)).map(([id, c]) => [id, cleanLook(id, c)]));
/** The built clubs of the season that is open now, and what its rosters call the others. Whatever the season before had leaves the list. */
export function useClubs(extra = {}, looks = {}) { const W = cleanLooks(looks); for (const id of CLUB_IDS) CLUBS[id] = W[id] ?? PLAIN[id]; const L = Object.entries(extra ?? {}).filter(([id]) => OWN_ID.test(id)).map(([id, c]) => [id, cleanClub(c)]).filter((q) => q[1]); for (const id of Object.keys(CLUBS)) if (CLUBS[id].own && !L.some((q) => q[0] === id)) delete CLUBS[id]; for (const [id, c] of L) CLUBS[id] = c; return Object.fromEntries(L); }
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
