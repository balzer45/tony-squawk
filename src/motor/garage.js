// What a player keeps for the car games: the setup of each car, the driving help, the paint, and how they steer. Plain data, checked whenever it is loaded or arrives over a LAN.
import { cleanAssists } from './level.js';
import { cleanTune } from './cars.js';
import { TEAMS } from './crews.js';
import { FEELS, SHAKES, SHIFTS } from './hands.js';

export const KINDS = ['stock', 'grand'], TRIMS = ['#ffffff', '#15161c', '#ffd21f', '#ff3b30', '#ff8a1f', '#4fe07f', '#19b8ff', '#7a3ae0', '#ff5fa8', '#c9ced8'], SCHEMES = ['Skirts', 'Two-tone', 'Roof and sills', 'Diagonal stripes', 'Dipped tail'];
export const HANDS = { keys: ['Keys', 'Or whatever controller or wheel is in your hands'], mouse: ['Mouse', 'Left and right steers, left button is the gas, right button the brake, the scroll wheel changes gear'] };
/** How far a racing wheel turns from lock to lock, in degrees, as set in its own driver. */
export const TURNS = [270, 360, 540, 900, 1080];
const one = (kind, q) => ({ tune: cleanTune(kind, q?.tune), assists: cleanAssists(q?.assists), no: Number.isInteger(q?.no) && q.no >= 0 && q.no < 100 ? q.no : null, art: Number.isInteger(q?.art) && SCHEMES[q.art] ? q.art : 0, trim: TRIMS.includes(q?.trim) ? q.trim : TRIMS[0], tire: ['soft', 'medium', 'hard'].includes(q?.tire) ? q.tire : 'medium' });
/** The constructor a player drives for in a formula car (crews.js), or null: whoever has a seat. paint: the constructor's colors, or the player's own. */
const drives = (q) => ({ team: Number.isInteger(q?.team) && q.team >= 0 && q.team < TEAMS.length ? q.team : null, paint: q?.paint === 'own' ? 'own' : 'team' });
export const cleanCars = (raw) => ({ stock: one('stock', raw?.stock), grand: { ...one('grand', raw?.grand), ...drives(raw?.grand) }, hands: HANDS[raw?.hands] ? raw.hands : 'keys', feel: FEELS[raw?.feel] ? raw.feel : 'normal', shift: SHIFTS[raw?.shift] ? raw.shift : 'face', shake: SHAKES[raw?.shake] ? raw.shake : 'full', turn: TURNS.includes(raw?.turn) ? raw.turn : 900 });
