// How good every car and every driver is. The numbers follow how the real season of 2026 went for whoever a flamingo is drawn after: 82 is an ordinary one in these fields, the best are close to 100.
// A race uses them for its computer drivers, and the car half also for a player who sits in a constructor's car. How fast the whole field is stays what the difficulty says: these numbers only decide who is quicker than whom, and where.
import { clamp } from '../core/math.js';
import { ENTRIES, TEAMS } from './crews.js';

/** What the columns mean: [short name, what it does]. */
export const CAR_WORDS = { pace: ['Overall', 'how quick it is over a lap'], top: ['Straights', 'engine, battery and little drag'], slow: ['Slow corners', 'grip and drive out of them'], fast: ['Fast corners', 'downforce'], tires: ['Tires', 'how kind it is to them'], start: ['Starts', 'getting off the line'], sure: ['Reliability', 'how seldom it breaks'] };
export const DRIVER_WORDS = { pace: ['Race pace', ''], lap: ['One lap', 'qualifying'], craft: ['Racecraft', 'overtaking and defending'], tires: ['Tire care', ''], wet: ['Rain', ''], start: ['Starts', ''], calm: ['Calm', 'few mistakes'] };
export const GARAGE_WORDS = { pace: ['Overall', ''], top: ['Engine', ''], tires: ['Tires', ''], crew: ['Pit crew', ''] };
export const STOCK_WORDS = { pace: ['Race pace', ''], super: ['Super speedways', 'pack racing'], mid: ['Big ovals', ''], short: ['Short tracks', ''], road: ['Road courses', ''], craft: ['Racecraft', ''], tires: ['Tire care', ''], start: ['Restarts', ''], calm: ['Calm', 'few mistakes'] };
/** The choice in the menu. */
export const FORMS = { real: ['As they are this year', 'Every car and driver has their own strengths and weaknesses'], even: ['Anybody can win', 'All cars are alike, and who is quick changes from race to race'] };
const row = (words) => { const K = Object.keys(words); return (...v) => Object.fromEntries(K.map((k, i) => [k, v[i]])); };

/** The constructors, in the order of TEAMS. */
const car = row(CAR_WORDS), man = row(DRIVER_WORDS);
export const GRAND_CARS = [
  car(90, 74, 95, 86, 84, 97, 84), car(97, 95, 92, 96, 88, 80, 84), car(91, 78, 94, 82, 80, 80, 72), car(90, 94, 78, 88, 84, 84, 82), car(62, 56, 70, 76, 74, 84, 50), car(79, 88, 82, 70, 78, 80, 80),
  car(70, 90, 66, 64, 74, 78, 78), car(80, 82, 76, 82, 80, 80, 84), car(74, 78, 78, 86, 78, 80, 82), car(76, 88, 72, 78, 76, 55, 64), car(56, 74, 74, 56, 70, 76, 72),
];
/** Their two drivers each. */
export const GRAND_MEN = [
  [man(92, 94, 88, 84, 82, 88, 78), man(91, 86, 93, 92, 93, 86, 88)], [man(89, 92, 85, 84, 86, 84, 82), man(96, 96, 90, 95, 88, 80, 88)], [man(94, 91, 87, 93, 95, 84, 92), man(86, 86, 85, 85, 78, 84, 84)], [man(99, 98, 97, 93, 97, 90, 93), man(87, 88, 82, 80, 84, 82, 78)],
  [man(90, 87, 96, 92, 95, 97, 90), man(68, 64, 72, 74, 82, 78, 72)], [man(86, 90, 88, 84, 86, 82, 84), man(77, 78, 76, 76, 76, 78, 68)], [man(76, 76, 80, 82, 80, 80, 78), man(84, 87, 86, 87, 84, 82, 74)], [man(88, 84, 92, 86, 84, 84, 92), man(80, 87, 80, 72, 80, 80, 68)],
  [man(77, 79, 84, 80, 86, 80, 76), man(86, 87, 86, 80, 80, 86, 80)], [man(80, 83, 84, 82, 92, 80, 87), man(81, 86, 81, 80, 82, 80, 76)], [man(78, 76, 84, 88, 78, 80, 74), man(74, 78, 76, 82, 80, 78, 76)],
];
/** Stock car garages: [name, car, who drives there: name and numbers]. */
const shop = row(GARAGE_WORDS), oval = row(STOCK_WORDS);
export const GARAGES = [
  ['Henwick Motorbirds', shop(92, 92, 88, 92), { 'Kyle Larkson': oval(97, 86, 97, 93, 92, 94, 88, 94, 84), 'Chase Eggliott': oval(89, 90, 88, 90, 91, 89, 90, 86, 93), 'William Bywing': oval(89, 90, 89, 90, 87, 86, 87, 86, 86), 'Alex Bowtail': oval(78, 84, 79, 80, 82, 79, 82, 78, 80) }],
  ['Gullibs Racing', shop(95, 94, 92, 93), { 'Denny Hatchlin': oval(96, 88, 97, 94, 78, 95, 95, 92, 91), 'Christopher Bill': oval(94, 85, 92, 94, 91, 90, 91, 88, 90), 'Chase Biscotti': oval(91, 84, 94, 87, 84, 87, 90, 87, 88), 'Ty Gulls': oval(89, 82, 86, 94, 88, 84, 84, 87, 84) }],
  ['Team Pengull', shop(91, 93, 87, 94), { 'Ryan Bluejay': oval(95, 97, 94, 94, 82, 93, 88, 90, 88), 'Joey Loganberry': oval(90, 93, 85, 95, 82, 96, 85, 97, 86), 'Austin Cygnet': oval(82, 94, 79, 81, 86, 82, 82, 82, 80) }],
  ['Twenty Three Wing', shop(92, 94, 89, 89), { 'Tyler Reddish': oval(97, 95, 96, 91, 93, 92, 90, 91, 88), 'Bubba Wattle': oval(86, 93, 88, 84, 72, 84, 85, 87, 83), 'Riley Herbswan': oval(70, 76, 71, 68, 70, 70, 74, 72, 72), 'Corey Heron': oval(89, 82, 91, 85, 93, 85, 84, 86, 82) }],
  ['Roost Racing', shop(84, 87, 84, 85), { 'Brad Beakslowski': oval(79, 91, 78, 82, 70, 86, 87, 82, 85), 'Chris Quacker': oval(84, 87, 83, 84, 90, 85, 92, 80, 94), 'Ryan Peepce': oval(85, 93, 80, 88, 77, 86, 86, 85, 84) }],
  ['Nest of Spires', shop(84, 85, 80, 82), { 'Carson Hocoot': oval(86, 95, 88, 84, 78, 88, 74, 90, 66), 'Daniel Swanrez': oval(84, 92, 87, 78, 89, 83, 82, 86, 82), 'Michael McDowny': oval(78, 88, 75, 76, 94, 82, 84, 80, 84) }],
  ['The Track Coop', shop(80, 84, 78, 84), { 'Ross Chastwing': oval(81, 82, 85, 81, 80, 84, 86, 84, 76), 'Shane van Gosling': oval(78, 72, 72, 74, 100, 86, 82, 78, 84), 'Connor Zilwing': oval(74, 72, 71, 72, 93, 76, 74, 74, 68) }],
  ['Dove Row', shop(77, 85, 76, 78), { 'Todd Gullilan': oval(77, 86, 76, 77, 79, 77, 80, 77, 82), 'Noah Gragsong': oval(73, 82, 72, 75, 70, 74, 74, 75, 68), 'Zane Smitheron': oval(77, 83, 79, 75, 76, 78, 77, 80, 74) }],
  ['Childbeak Racing', shop(76, 88, 74, 80), { 'Dale Wingheart': oval(77, 86, 77, 82, 68, 82, 81, 81, 83) }], ['Timber Birds', shop(81, 86, 80, 82), { 'Josh Berrybird': oval(80, 83, 81, 86, 70, 78, 82, 79, 78) }],
  ['High Yak Racing', shop(73, 87, 74, 76), { 'Ricky Stoathouse': oval(74, 93, 73, 74, 66, 82, 76, 84, 66) }], ['Cawlig Racing', shop(74, 80, 75, 76), { 'AJ Allmendingo': oval(77, 78, 78, 74, 95, 81, 82, 78, 80), 'Ty Dillwing': oval(70, 80, 69, 72, 72, 74, 76, 74, 80) }],
  ['The Hatch Factory', shop(73, 80, 74, 77), { 'Cole Custardo': oval(74, 78, 74, 74, 80, 73, 76, 74, 78) }], ['Long Ago Flock', shop(77, 82, 76, 76), { 'Erik Joneswing': oval(80, 87, 82, 76, 70, 81, 84, 79, 82), 'John Hunter Nestchek': oval(77, 85, 78, 76, 70, 77, 78, 77, 78), 'Jimmie Johnswan': oval(68, 72, 72, 68, 64, 74, 82, 70, 76) }],
  ['Rick\'s Rafts Racing', shop(63, 74, 68, 68), { 'Cody Warebill': oval(65, 80, 64, 66, 68, 68, 72, 68, 74) }], ['One-weekend garages', shop(62, 76, 66, 64), { 'Corey LaJuck': oval(68, 84, 67, 68, 66, 74, 72, 72, 74), 'Martin Truegull': oval(84, 78, 86, 84, 84, 84, 88, 78, 88), 'Katie Leggybird': oval(58, 66, 60, 58, 60, 62, 70, 62, 68) }],
];

/** A number as a share: 0 is ordinary, 1 is the very best, below 0 is worse. */
const share = (n) => clamp((n - 82) / 16, -1.6, 1.15), all = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, share(v)]));
const home = new Map(GARAGES.flatMap(([, , men], g) => Object.keys(men).map((n) => [n, g])));
export const garageOf = (name) => home.get(name) ?? GARAGES.length - 1, stockMan = (name) => GARAGES[garageOf(name)][2][name] ?? null;
/** How many points of skill the car and the driver are worth. The difficulty puts a field between about 0.3 and 1. */
const CAR = 0.115, MAN = 0.055, PLAIN = { pace: 0, lap: 0, craft: 0, tires: 0, wet: 0, start: 0, calm: 0 };
/** One seat of a formula car: { skill, car, man }. known: false for somebody who took the seat over, of whom only the car is known. */
export function grandForm(t, k, known = true) { const C = all(GRAND_CARS[t]), M = known ? all(GRAND_MEN[t][k]) : PLAIN; return { car: C, man: M, crew: 0, skill: C.pace * CAR + M.pace * MAN }; }
/** One stock car on a kind of track. A driver is as quick as they are on this kind of track, more than in general. */
export function stockForm(name, type = 'mid') { const q = stockMan(name), C = all(GARAGES[garageOf(name)][1]), M = q ? all(q) : PLAIN, turn = type === 'road', here = q ? (turn ? 0.15 * M.pace + 0.85 * M.road : 0.35 * M.pace + 0.65 * (M[type] ?? M.mid)) : 0; /* left and right: the driver counts for more, the car for less */ return { car: C, man: { ...M, lap: here, wet: 0 }, crew: C.crew, skill: C.pace * (turn ? 0.05 : 0.07) + here * (turn ? 0.16 : 0.12) }; }
/** Who turns up when the field is smaller than the whole series: mostly the good ones for this kind of track, but never the same ones every time. Gives indexes into ENTRIES. */
export function lineUp(type, rng) { return ENTRIES.map((e, i) => [i, stockForm(e.name, type).skill * 6 + rng.range(0, 1.3)]).sort((a, b) => b[1] - a[1]).map(([i]) => i); }

/** The character of a car, put into its numbers. weight: 1 for a computer's car, whose own pace already says how good it is over a lap; a player's car gets that part here as well. */
export function shaped(c, F, own) {
  const q = F.car, up = 1 + 0.018 * q.top; c.power *= up; c.peak *= up; c.cda *= 1 - 0.015 * q.top; c.wearLife *= 1 + 0.07 * q.tires + (own ? 0 : 0.07 * F.man.tires);
  if (own) { c.mu *= 1 + 0.01 * q.pace + 0.004 * (q.slow ?? 0); c.cla *= 1 + 0.012 * q.pace + 0.012 * (q.fast ?? 0); } return c;
}
/** How much more or less of a corner this one takes than its pace says. bend: how sharply the road turns there, 1 over the radius. */
export const bendOf = (F, bend) => (bend > 1 / 110 ? 0.007 * (F.car.slow ?? 0) : bend > 1 / 700 ? 0.007 * (F.car.fast ?? 0) : 0);

/** What stands out about a constructor's car, in a few words. */
export function wordsOf(t) { const C = GRAND_CARS[t], L = ['top', 'slow', 'fast', 'tires', 'start', 'sure'].map((k) => [k, C[k]]).sort((a, b) => b[1] - a[1]), W = { top: 'the straights', slow: 'slow corners', fast: 'fast corners', tires: 'its tires', start: 'the start', sure: 'reliability' }; return `Good at ${W[L[0][0]]}, less so at ${W[L.at(-1)[0]]}`; }
