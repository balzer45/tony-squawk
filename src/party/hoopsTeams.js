// The league: thirty-two clubs in two conferences, their colours, and what kind of player each bird is.
import { clamp } from '../core/math.js';
export const CLUBS = {
  stilts: { name: 'Lagoon City Stilts', nick: 'Stilts', short: 'LAG', color: '#ff3f97', trim: '#ffe27a' }, skaters: { name: 'Frostbeak Skaters', nick: 'Skaters', short: 'FRO', color: '#35c4ff', trim: '#ffffff' },
  boilers: { name: 'Shrimp Bay Boilers', nick: 'Boilers', short: 'SHR', color: '#ff8a2e', trim: '#2a0d3f' }, croakers: { name: 'Marsh Croakers', nick: 'Croakers', short: 'MAR', color: '#3fcf6f', trim: '#fff3d1' },
  cinders: { name: 'Ashfall Cinders', nick: 'Cinders', short: 'ASH', color: '#ff5a4a', trim: '#2a0d3f' }, mirages: { name: 'Saltflat Mirages', nick: 'Mirages', short: 'SAL', color: '#ffd21f', trim: '#5b2a7d' },
  walkers: { name: 'Orbit Moonwalkers', nick: 'Moonwalkers', short: 'ORB', color: '#b98cff', trim: '#7ff5e6' }, pigeons: { name: 'Concrete Pigeons', nick: 'Pigeons', short: 'CON', color: '#c3d0de', trim: '#ff7a14' },
  divers: { name: 'Kelp Cove Divers', nick: 'Divers', short: 'KEL', color: '#14b8a0', trim: '#fff3d1' }, crabbers: { name: 'Coral Key Crabbers', nick: 'Crabbers', short: 'COR', color: '#e8344e', trim: '#ffd9c0' },
  drifters: { name: 'Driftwood Drifters', nick: 'Drifters', short: 'DRI', color: '#b8834a', trim: '#fff3d1' }, honkers: { name: 'Glacier Point Honkers', nick: 'Honkers', short: 'GLA', color: '#8fd8ff', trim: '#1d3f8a' },
  nightjars: { name: 'Neon Harbor Nightjars', nick: 'Nightjars', short: 'NEO', color: '#5a6cff', trim: '#ffe14d' }, dodos: { name: 'Dustbowl Dodos', nick: 'Dodos', short: 'DUS', color: '#d8c48a', trim: '#5b2a7d' },
  maulers: { name: 'Mangrove Maulers', nick: 'Maulers', short: 'MAN', color: '#a4d61e', trim: '#2a0d3f' }, strutters: { name: 'Sunset Strutters', nick: 'Strutters', short: 'SUN', color: '#ff7ad0', trim: '#5b2a7d' },
  paddlers: { name: 'Pelican Bay Paddlers', nick: 'Paddlers', short: 'PEL', color: '#1f6fd6', trim: '#ffd21f' }, terns: { name: 'Tidewater Terns', nick: 'Terns', short: 'TID', color: '#5fd3c4', trim: '#1d3f8a' },
  plumes: { name: 'Palmetto Plumes', nick: 'Plumes', short: 'PAL', color: '#c43fd6', trim: '#d9ff6a' }, bills: { name: 'Bayou Bills', nick: 'Bills', short: 'BAY', color: '#2f7d3f', trim: '#ffd21f' },
  preeners: { name: 'Pearl City Preeners', nick: 'Preeners', short: 'PRL', color: '#f0dfe9', trim: '#c2185b' }, petrels: { name: 'Stormwatch Petrels', nick: 'Petrels', short: 'STO', color: '#51658c', trim: '#a8f0ff' },
  herons: { name: 'Harborlight Herons', nick: 'Herons', short: 'HAR', color: '#8c1d3f', trim: '#ffe27a' }, stompers: { name: 'Cypress Swamp Stompers', nick: 'Stompers', short: 'CYP', color: '#7a8c1e', trim: '#fff3d1' },
  quills: { name: 'Cactus Flats Quills', nick: 'Quills', short: 'CAC', color: '#0f9d58', trim: '#ffc9e3' }, rocs: { name: 'Thunder Mesa Rocs', nick: 'Rocs', short: 'THU', color: '#3b2a8c', trim: '#ffb347' },
  condors: { name: 'Copper Canyon Condors', nick: 'Condors', short: 'COP', color: '#a8471f', trim: '#7ff5e6' }, vultures: { name: 'Velvet City Vultures', nick: 'Vultures', short: 'VEL', color: '#7a1fa8', trim: '#ff9ac9' },
  runners: { name: 'Redrock Roadrunners', nick: 'Roadrunners', short: 'RED', color: '#ff9a6b', trim: '#1d3f8a' }, swifts: { name: 'Starfall Swifts', nick: 'Swifts', short: 'STA', color: '#2a3350', trim: '#ffd21f' },
  grebes: { name: 'Granite Peak Grebes', nick: 'Grebes', short: 'GRA', color: '#8a8f98', trim: '#ff3f97' }, snipes: { name: 'Snowdrift Snipes', nick: 'Snipes', short: 'SNO', color: '#dff3ff', trim: '#d6202f' },
};
/** The two halves of the league. Playoffs start inside them. */
export const WINGS = { tide: 'Tide Conference', dune: 'Dune Conference' };
for (const id of ['stilts', 'boilers', 'croakers', 'divers', 'crabbers', 'drifters', 'maulers', 'nightjars', 'paddlers', 'terns', 'plumes', 'bills', 'preeners', 'petrels', 'herons', 'stompers']) CLUBS[id].wing = 'tide';
for (const c of Object.values(CLUBS)) c.wing ??= 'dune';
export const CLUB_IDS = Object.keys(CLUBS);
/** Two teams of hopefuls for a showcase on the beach. They belong to no league. */
Object.assign(CLUBS, { sand: { name: 'Sandbar Skippers', nick: 'Skippers', short: 'SAN', color: '#ffb84d', trim: '#2a0d3f', wing: 'tide' }, shell: { name: 'Shell Beach Shufflers', nick: 'Shufflers', short: 'SHE', color: '#2fb8d8', trim: '#fff3d1', wing: 'dune' } });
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
/** Clubs whose colours are too close to tell apart on one court. */
const ALIKE = [['stilts', 'cinders'], ['boilers', 'cinders'], ['skaters', 'pigeons'], ['skaters', 'walkers'], ['stilts', 'walkers'], ['boilers', 'mirages'], ['walkers', 'pigeons']];
export const clash = (a, b) => a === b || ALIKE.some((p) => [a, b].every((c) => p.some((k) => k === c || CLUBS[k] === c))) || apart(a, b) < 44;
/** The next club that can play against `foe`, going round. */
export const nextClub = (id, foe) => { for (let i = CLUB_IDS.indexOf(id) + 1; ; i++) { const c = CLUB_IDS[i % CLUB_IDS.length]; if (!foe || !clash(c, foe)) return c; } };

const TYPES = [['Sharpshooter', ['steady']], ['High flyer', ['jump', 'glide']], ['Speedster', ['speed', 'accel']], ['Ball wizard', ['turn', 'grip']], ['Lockdown', ['reach', 'stop']], ['Powerhouse', ['dash', 'tank']]];
const SPAN = { steady: 0.6, jump: 0.45, glide: 0.45, speed: 0.4, accel: 0.55, turn: 0.55, grip: 0.7, reach: 0.5, stop: 0.7, dash: 0.6, tank: 0.7 };
/** The one number everybody argues about, 60 to 99, and what the bird is best at. Upgrades make most of it; a rival's cunning the rest. */
export function rating(b) {
  const up = (k) => clamp((b.S[k] - 1) / SPAN[k], 0, 1), all = Object.keys(SPAN), gear = all.reduce((n, k) => n + up(k), 0) / all.length, mind = b.human >= 0 ? 0.6 : b.skill, best = TYPES.map(([n, ks], i) => [n, ks.reduce((v, k) => v + up(k), 0) / ks.length + ((b.id * 7 + i * 3) % 11) * 0.004]).sort((p, q) => q[1] - p[1])[0][0];
  return { n: Math.round(clamp(62 + 27 * gear + 12 * (mind - 0.2), 60, 99)), type: best };
}
