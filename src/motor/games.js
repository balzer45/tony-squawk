// The two car games, as the arcade knows them.
import { motorGame } from './race.js';
const KEYS = ['#Driving', 'carGas', 'carBrake', 'carSteer', 'carUp', 'carDown', 'carBack', 'carCam', '#Crew', 'carPit', 'carPanel', 'carSet'];
export const flockcar = motorGame('stock', { name: 'Flockcar', blurb: 'Stock car racing on every track of the real season. Draft, trade paint, look after your tires, and get your crew to win you the race on pit road.', keys: KEYS, biome: 'concrete', style: 'poster' });
export const formula = motorGame('grand', { name: 'Formula Flamingo', blurb: 'Grand prix racing in cars built like this year\'s: wings that lie flat on the straights, half the power from a battery, and 24 circuits drawn after the real ones.', keys: [...KEYS.slice(0, 8), 'carBoost', 'carWing', ...KEYS.slice(8)], biome: 'concrete', style: 'poster' });
