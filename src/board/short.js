// The minigames of a party on a board. Most are short already and go in as they are; the seven long ones get a version that is over in a minute or two.
import { GAMES } from '../party/games.js';
import { makeRng } from '../core/rng.js';

/** What the long ones are cut down to. r: a seeded source of chance; teams: is it one side against the other. */
export const SHORT = {
  ops: (r, teams) => ({ mode: r.pick(teams ? ['tdm', 'conf'] : ['ffa', 'heavy', 'sick']), map: r.pick(['shoebox', 'disco', 'cathedral']), twist: 'none', limit: 90 }),
  royale: () => ({ short: true, flock: 1 }), longShot: () => ({ flights: 1 }), golf: (r) => ({ round: { from: r.int(0, 17), holes: 1 } }), decathlon: (r) => ({ list: [r.pick(['dash', 'quarter', 'hurdles', 'long', 'spear', 'shot'])] }), baseball: () => ({ innings: 1 }),
  hoops: () => ({ deal: { size: 3, secs: 60, periods: 1, calls: 'street' } }),
};
export const shortFor = (id, seed, teams = false) => SHORT[id]?.(makeRng(`short/${seed}`), teams);
const TEAMS = ['flamingoal', 'hoops', 'baseball', 'ops'];
/** Which minigames a party can draw from, given the ones that are open: for everybody against everybody, side against side, and two birds alone. */
export function poolOf(open) { const own = open.filter((id) => !GAMES[id].teams || id === 'ops'), solo = own.length ? own : ['shrimpStorm']; return { solo, teams: open.filter((id) => TEAMS.includes(id)), duel: solo.filter((id) => !GAMES[id].squad).length ? solo.filter((id) => !GAMES[id].squad) : ['shrimpStorm'] }; }
