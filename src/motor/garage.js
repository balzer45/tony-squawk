// What a player keeps for the car games: the setup of each car, the driving help, the paint, and how they steer. Plain data, checked whenever it is loaded or arrives over a LAN.
import { cleanAssists } from './level.js';
import { cleanTune } from './cars.js';
import { TEAMS } from './crews.js';
import { FEELS, SHAKES, SHIFTS } from './hands.js';
import { DAMPING, MIN_FORCE, ROAD_FX, STRENGTHS } from '../input/force.js';

export const KINDS = ['stock', 'grand'], TRIMS = ['#ffffff', '#15161c', '#ffd21f', '#ff3b30', '#ff8a1f', '#4fe07f', '#19b8ff', '#7a3ae0', '#ff5fa8', '#c9ced8'], SCHEMES = ['Skirts', 'Two-tone', 'Roof and sills', 'Diagonal stripes', 'Dipped tail'];
export const HANDS = { keys: ['Keys', 'Or whatever controller or wheel is in your hands'], mouse: ['Mouse', 'Left and right steers, left button is the gas, right button the brake, the scroll wheel changes gear'] };
/** How far a racing wheel turns from lock to lock, in degrees, as set in its own driver. */
export const TURNS = [180, 270, 360, 450, 540, 720, 900, 1080, 1200];
/** The view a race starts with: [name, word, number of the camera]. Any of them can be changed while driving. */
export const VIEWS = { chase: ['Behind the car', 'The usual', 0], far: ['Further behind', '', 1], cockpit: ['Cockpit', 'Steering wheel and wings in view', 2], sim: ['Sim rig', 'For a real wheel in front of the screen: no wheel and no hands in the picture, and the view never sways', 5], hood: ['Hood', '', 3] };
/** How much the sim rig view takes in, in degrees from top to bottom. */
export const FIELDS = { 30: 'True to life for a screen on a desk, an arm away', 38: 'The usual', 46: 'More to the sides', 56: 'Wide, for a small or distant screen' };
const one = (kind, q) => ({ tune: cleanTune(kind, q?.tune), assists: cleanAssists(q?.assists), no: Number.isInteger(q?.no) && q.no >= 0 && q.no < 100 ? q.no : null, art: Number.isInteger(q?.art) && SCHEMES[q.art] ? q.art : 0, trim: TRIMS.includes(q?.trim) ? q.trim : TRIMS[0], tire: ['soft', 'medium', 'hard'].includes(q?.tire) ? q.tire : 'medium' });
/** The constructor a player drives for in a formula car (crews.js), or null: whoever has a seat. paint: the constructor's colors, or the player's own. */
const drives = (q) => ({ team: Number.isInteger(q?.team) && q.team >= 0 && q.team < TEAMS.length ? q.team : null, paint: q?.paint === 'own' ? 'own' : 'team' });
/** The calm stick is what everybody starts with. Until 0.118.0 that was the normal one, so whoever still has it from then is moved over once; made: 2 says that this has been done, and a choice made since stays. */
const feelOf = (raw) => (!FEELS[raw?.feel] || (raw.made !== 2 && raw.feel === 'normal') ? 'calm' : raw.feel);
export const cleanCars = (raw) => ({ made: 2, stock: one('stock', raw?.stock), grand: { ...one('grand', raw?.grand), ...drives(raw?.grand) }, hands: HANDS[raw?.hands] ? raw.hands : 'keys', feel: feelOf(raw), shift: SHIFTS[raw?.shift] ? raw.shift : 'face', shake: SHAKES[raw?.shake] ? raw.shake : 'full', turn: TURNS.includes(raw?.turn) ? raw.turn : 900, force: STRENGTHS[raw?.force] ? raw.force : 'medium', damp: DAMPING[raw?.damp] ? raw.damp : 'medium', road: ROAD_FX[raw?.road] ? raw.road : 'medium', minForce: MIN_FORCE[raw?.minForce] ? raw.minForce : 'off', flip: raw?.flip === true, view: VIEWS[raw?.view] ? raw.view : 'chase', field: FIELDS[raw?.field] ? +raw.field : 38, rig: raw?.rig === true, post: raw?.post !== false, pit: raw?.pit === 'mash' ? 'mash' : 'crew' });
