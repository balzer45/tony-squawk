// How hard a car race is: how fast the rivals are, on a scale from 0 to 110, whether they adapt to you, and how much help a driver gets. Everything apart from the rest, so that quick rivals and a lot of help go together.
import { clamp } from '../core/math.js';
import { guideOf } from './line.js';

export const FASTEST = 110;
/** What a number on the scale means. */
export const paceWord = (n) => (n < 20 ? 'Out for a stroll' : n < 40 ? 'Gentle' : n < 60 ? 'Steady' : n < 80 ? 'Quick' : n < 95 ? 'Very quick' : n < 105 ? 'Championship' : 'As fast as the car can go');
/** The scale against the skill of a computer bird: ten points are about 2 percent of a lap, one to two seconds on most tracks. */
const SCALE = [[0, 0.08], [40, 0.33], [65, 0.5], [95, 0.86], [110, 1.02]];
const read = (L, v) => { if (v <= L[0][0]) return L[0][1]; for (let i = 1; i < L.length; i++) if (v <= L[i][0]) return L[i - 1][1] + ((L[i][1] - L[i - 1][1]) * (v - L[i - 1][0])) / (L[i][0] - L[i - 1][0]); return L.at(-1)[1]; };
export const skillFor = (n) => read(SCALE, clamp(n, 0, FASTEST));
/** Without a number of its own, a race goes by the difficulty of the party. The easiest rivals of the other games would be asleep at the wheel here. */
export const awake = (skill) => (skill < 0.5 ? 0.5 - (0.5 - skill) * 0.42 : skill);
export const numberFor = (skill) => Math.round(read(SCALE.map(([a, b]) => [b, a]), awake(skill)) / 5) * 5;
/** Rivals who wait for you and fight back: [name, what it does, how much]. */
export const ADAPT = { off: ['Off', 'Everybody drives their own race', 0], some: ['A little', 'Whoever is far ahead eases off a bit, whoever is far behind hurries', 0.5], full: ['A lot', 'The field stays close to you, whatever happens', 1] };
/** How much faster or slower a rival drives. gap: seconds ahead of the nearest player, below 0 behind. */
export const tideFor = (gap, much) => (much ? clamp(-(Math.abs(gap) < 1.5 ? 0 : gap - Math.sign(gap) * 1.5) * 0.012, -0.1, 0.035) * much + 0 : 0);

const ON = { true: ['On', ''], false: ['Off', ''] };
/** The help, one by one: [name, what it does, choices]. */
export const ASSISTS = {
  steer: ['Steering help', 'Catches slides. Strong also pulls you toward the racing line', { strong: ['Strong', 'Steers along the racing line with you, and catches slides'], on: ['Normal', 'Catches slides and keeps you pointed the right way'], off: ['Off', 'The wheels go where you point them'] }],
  stops: ['Braking help', 'Slows down for corners', { full: ['Full', 'Brakes for every corner by itself'], some: ['Some', 'Steps in when you have left it late'], off: ['Off', 'You brake'] }],
  brakes: ['Anti-lock brakes', 'The wheels never stop turning under braking', ON],
  tc: ['Traction control', 'Holds the rear tires back when they spin up', { full: ['Full', 'The rear tires never spin up'], half: ['Medium', 'Lets them slip a little: faster, if you are careful'], off: ['Off', 'Your right foot decides'] }],
  gears: ['Automatic gears', 'Off: change gear yourself', ON], pits: ['Automatic pit road', 'Off: hold the limit and stop in your stall yourself', ON],
};
const USUAL = { steer: 'on', stops: 'off', brakes: true, tc: 'full', gears: true, pits: true }, OLD = { steer: { true: 'on', false: 'off' }, tc: { true: 'full', false: 'off' } };
/** Older saves only knew on and off. */
export const cleanAssists = (a) => ({ ...Object.fromEntries(Object.entries(ASSISTS).map(([k, [, , L]]) => { const v = typeof a?.[k] === 'boolean' && OLD[k] ? OLD[k][a[k]] : a?.[k]; return [k, L === ON ? (typeof v === 'boolean' ? v : USUAL[k]) : typeof v === 'string' && Object.hasOwn(L, v) ? v : USUAL[k]]; })), line: guideOf(a?.line) });
export const wordOf = (k, v) => ASSISTS[k][2][v][0];
/** Five drivers to pick from. Each one is a set of help. */
export const DRIVERS = {
  hatchling: ['Hatchling', 'Never drove before: the car brakes, and steers along with you', { steer: 'strong', stops: 'full', brakes: true, tc: 'full', gears: true, pits: true, line: 'full' }],
  fledgling: ['Fledgling', 'You drive, and the car steps in when you brake too late', { steer: 'on', stops: 'some', brakes: true, tc: 'full', gears: true, pits: true, line: 'full' }],
  flyer: ['Flyer', 'The usual: you brake, the car stays in one piece', { ...USUAL, line: 'full' }],
  ace: ['Ace', 'Medium traction control, your own gears, a line only where you brake', { steer: 'on', stops: 'off', brakes: true, tc: 'half', gears: false, pits: true, line: 'brake' }],
  legend: ['Legend', 'No help at all', { steer: 'off', stops: 'off', brakes: false, tc: 'off', gears: false, pits: false, line: 'off' }],
};
export const driverOf = (a) => Object.keys(DRIVERS).find((d) => Object.entries(DRIVERS[d][2]).every(([k, v]) => a[k] === v)) ?? null;
