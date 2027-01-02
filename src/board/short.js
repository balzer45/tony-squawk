// The minigames of a party on a board. Most are short already and go in as they are; the long ones get a version that is over in a minute or two.
import { GAMES, MINI_IDS } from '../party/games.js';
import { MAP_IDS } from '../party/opsMaps.js';
import { makeRng } from '../core/rng.js';
import { boardRace } from '../motor/race.js';

/** Every full-size Beak Ops map. The Shoebox is left out: far too cramped for a party. */
export const NORMAL = MAP_IDS.filter((id) => id !== 'shoebox');
/** What the long ones are cut down to. calm: no fights on the court, because whoever is thrown out would be replaced by a stranger. r: a seeded source of chance; teams: is it one side against the other. */
export const SHORT = {
  ops: (r, teams) => ({ mode: r.pick(teams ? ['tdm', 'conf'] : ['ffa', 'heavy', 'sick']), map: r.pick(NORMAL), twist: 'none', limit: 90 }),
  royale: () => ({ short: true, flock: 1 }), longShot: () => ({ flights: 1 }), golf: (r) => ({ round: { from: r.int(0, 17), holes: 1 } }), decathlon: (r) => ({ list: [r.pick(['dash', 'quarter', 'hurdles', 'long', 'spear', 'shot'])] }), baseball: () => ({ innings: 1 }), tennis: () => ({ tennis: { len: 'quick', wild: true, two: true } }),
  quiz: () => ({ show: { len: 'dash' } }), kingdom: () => ({ trip: { len: 'dash' } }), flockcar: (r) => boardRace('flockcar', r), formula: (r) => boardRace('formula', r),
  hoops: () => ({ deal: { size: 3, secs: 60, periods: 1, calls: 'street', calm: true } }),
};
export const shortFor = (id, seed, teams = false) => SHORT[id]?.(makeRng(`short/${seed}`), teams);
const TEAMS = ['flamingoal', 'hoops', 'baseball', 'tennis', 'ops'];
/** Which minigames a party can draw from, given the ones that are open: for everybody against everybody, side against side, and two birds alone. */
const pair = (id) => !GAMES[id].squad && !(GAMES[id].least > 2);
export function poolOf(open) { const own = open.filter((id) => !GAMES[id].teams || id === 'ops'), solo = own.length ? own : ['shrimpStorm']; return { solo, only: !own.length, teams: open.filter((id) => TEAMS.includes(id)), duel: solo.filter(pair).length ? solo.filter(pair) : ['shrimpStorm'] }; }
/** Ready-made choices of minigames: [name, what is in it, ids]. all: whatever is open; own: ticked one by one. */
export const PRESETS = {
  all: ['Everything', 'Every minigame you have opened', null],
  party: ['Party specials', 'The short ones, over in a minute or so', MINI_IDS],
  simple: ['Simple ones', 'One stick, one or two buttons, understood in five seconds', ['hotTiles', 'shrimpStorm', 'hotEgg', 'skipBeak', 'rollOut', 'bumperNest', 'kingNest', 'paintPond', 'danceOff', 'redLight', 'nests', 'sink', 'bowl', 'walls', 'cargo', 'bounce', 'bonk', 'pump', 'draw', 'cups', 'clock', 'racks', 'jams']],
  action: ['Action', 'Shoving, shooting and falling off things', ['bumperNest', 'kingNest', 'hotEgg', 'brawl', 'ops', 'royale', 'rollOut', 'bowl', 'walls', 'snow', 'jail', 'trail', 'bonk']],
  sports: ['Sports day', 'Balls, clubs, hurdles and rods', ['flamingoal', 'hoops', 'baseball', 'tennis', 'golf', 'decathlon', 'longShot', 'fishing', 'racks', 'jams']],
  calm: ['Take it easy', 'Nothing that shoots back', ['fishing', 'golf', 'shrimpStorm', 'paintPond', 'danceOff', 'longShot', 'skipBeak', 'herd', 'path', 'count', 'stack', 'cups', 'echo', 'clock', 'quiz', 'kingdom']],
  brains: ['Sharp minds', 'Knowing, remembering, counting, timing and catching the fox', ['path', 'count', 'cups', 'echo', 'clock', 'draw', 'stack', 'sink', 'who', 'quiz', 'kingdom']],
  own: ['Your own choice', 'Tick exactly the ones you want', []],
};
/** The minigames a party is made of, out of the open ones. A choice that leaves nothing falls back to everything. */
export function chosen(open, choice) { const want = choice.set === 'own' ? choice.own : PRESETS[choice.set]?.[2]; const L = want ? open.filter((id) => want.includes(id)) : open; return L.length ? L : open; }
