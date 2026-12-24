// The minigames of a party on a board. Most are short already and go in as they are; the seven long ones get a version that is over in a minute or two.
import { GAMES } from '../party/games.js';
import { MAP_IDS } from '../party/opsMaps.js';
import { makeRng } from '../core/rng.js';

/** Every full-size Beak Ops map. The Shoebox is left out: far too cramped for a party. */
export const NORMAL = MAP_IDS.filter((id) => id !== 'shoebox');
/** What the long ones are cut down to. calm: no fights on the court, because whoever is thrown out would be replaced by a stranger. r: a seeded source of chance; teams: is it one side against the other. */
export const SHORT = {
  ops: (r, teams) => ({ mode: r.pick(teams ? ['tdm', 'conf'] : ['ffa', 'heavy', 'sick']), map: r.pick(NORMAL), twist: 'none', limit: 90 }),
  royale: () => ({ short: true, flock: 1 }), longShot: () => ({ flights: 1 }), golf: (r) => ({ round: { from: r.int(0, 17), holes: 1 } }), decathlon: (r) => ({ list: [r.pick(['dash', 'quarter', 'hurdles', 'long', 'spear', 'shot'])] }), baseball: () => ({ innings: 1 }),
  hoops: () => ({ deal: { size: 3, secs: 60, periods: 1, calls: 'street', calm: true } }),
};
export const shortFor = (id, seed, teams = false) => SHORT[id]?.(makeRng(`short/${seed}`), teams);
const TEAMS = ['flamingoal', 'hoops', 'baseball', 'ops'];
/** Which minigames a party can draw from, given the ones that are open: for everybody against everybody, side against side, and two birds alone. */
export function poolOf(open) { const own = open.filter((id) => !GAMES[id].teams || id === 'ops'), solo = own.length ? own : ['shrimpStorm']; return { solo, only: !own.length, teams: open.filter((id) => TEAMS.includes(id)), duel: solo.filter((id) => !GAMES[id].squad).length ? solo.filter((id) => !GAMES[id].squad) : ['shrimpStorm'] }; }
/** Ready-made choices of minigames: [name, what is in it, ids]. all: whatever is open; own: ticked one by one. */
export const PRESETS = {
  all: ['Everything', 'Every minigame you have opened', null],
  simple: ['Simple ones', 'One stick, one or two buttons, understood in five seconds', ['hotTiles', 'shrimpStorm', 'hotEgg', 'skipBeak', 'rollOut', 'bumperNest', 'kingNest', 'paintPond', 'danceOff']],
  action: ['Action', 'Shoving, shooting and falling off things', ['bumperNest', 'kingNest', 'hotEgg', 'brawl', 'ops', 'royale', 'rollOut']],
  sports: ['Sports day', 'Balls, clubs, hurdles and rods', ['flamingoal', 'hoops', 'baseball', 'golf', 'decathlon', 'longShot', 'fishing']],
  calm: ['Take it easy', 'Nothing that shoots back', ['fishing', 'golf', 'shrimpStorm', 'paintPond', 'danceOff', 'longShot', 'skipBeak']],
  own: ['Your own choice', 'Tick exactly the ones you want', []],
};
/** The minigames a party is made of, out of the open ones. A choice that leaves nothing falls back to everything. */
export function chosen(open, choice) { const want = choice.set === 'own' ? choice.own : PRESETS[choice.set]?.[2]; const L = want ? open.filter((id) => want.includes(id)) : open; return L.length ? L : open; }
