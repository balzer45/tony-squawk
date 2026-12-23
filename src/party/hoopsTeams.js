// The league: eight clubs, their colours, and what kind of player each bird is.
import { clamp } from '../core/math.js';
export const CLUBS = {
  stilts: { name: 'Lagoon City Stilts', nick: 'Stilts', short: 'LAG', color: '#ff3f97', trim: '#ffe27a' }, skaters: { name: 'Frostbeak Skaters', nick: 'Skaters', short: 'FRO', color: '#35c4ff', trim: '#ffffff' },
  boilers: { name: 'Shrimp Bay Boilers', nick: 'Boilers', short: 'SHR', color: '#ff8a2e', trim: '#2a0d3f' }, croakers: { name: 'Marsh Croakers', nick: 'Croakers', short: 'MAR', color: '#3fcf6f', trim: '#fff3d1' },
  cinders: { name: 'Ashfall Cinders', nick: 'Cinders', short: 'ASH', color: '#ff5a4a', trim: '#2a0d3f' }, mirages: { name: 'Saltflat Mirages', nick: 'Mirages', short: 'SAL', color: '#ffd21f', trim: '#5b2a7d' },
  walkers: { name: 'Orbit Moonwalkers', nick: 'Moonwalkers', short: 'ORB', color: '#b98cff', trim: '#7ff5e6' }, pigeons: { name: 'Concrete Pigeons', nick: 'Pigeons', short: 'CON', color: '#c3d0de', trim: '#ff7a14' },
};
export const CLUB_IDS = Object.keys(CLUBS);
/** Clubs whose colours are too close to tell apart on one court. */
const ALIKE = [['stilts', 'cinders'], ['boilers', 'cinders'], ['skaters', 'pigeons'], ['skaters', 'walkers'], ['stilts', 'walkers'], ['boilers', 'mirages'], ['walkers', 'pigeons']];
export const clash = (a, b) => a === b || ALIKE.some((p) => p.includes(a) && p.includes(b));
/** The next club that can play against `foe`, going round. */
export const nextClub = (id, foe) => { for (let i = CLUB_IDS.indexOf(id) + 1; ; i++) { const c = CLUB_IDS[i % CLUB_IDS.length]; if (!foe || !clash(c, foe)) return c; } };

const TYPES = [['Sharpshooter', ['steady']], ['High flyer', ['jump', 'glide']], ['Speedster', ['speed', 'accel']], ['Ball wizard', ['turn', 'grip']], ['Lockdown', ['reach', 'stop']], ['Powerhouse', ['dash', 'tank']]];
const SPAN = { steady: 0.6, jump: 0.45, glide: 0.45, speed: 0.4, accel: 0.55, turn: 0.55, grip: 0.7, reach: 0.5, stop: 0.7, dash: 0.6, tank: 0.7 };
/** The one number everybody argues about, 60 to 99, and what the bird is best at. Upgrades make most of it; a rival's cunning the rest. */
export function rating(b) {
  const up = (k) => clamp((b.S[k] - 1) / SPAN[k], 0, 1), all = Object.keys(SPAN), gear = all.reduce((n, k) => n + up(k), 0) / all.length, mind = b.human >= 0 ? 0.6 : b.skill, best = TYPES.map(([n, ks], i) => [n, ks.reduce((v, k) => v + up(k), 0) / ks.length + ((b.id * 7 + i * 3) % 11) * 0.004]).sort((p, q) => q[1] - p[1])[0][0];
  return { n: Math.round(clamp(62 + 27 * gear + 12 * (mind - 0.2), 60, 99)), type: best };
}
