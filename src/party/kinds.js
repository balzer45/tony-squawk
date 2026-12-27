// The minigames in nine groups, so that fifty of them stay easy to look through. Every list of minigames uses these. No rules here.
import { GAMES } from './games.js';
import { SPECIALS } from '../hangout/places.js';

/** [name, what they have in common, ids]. Every minigame is in exactly one. */
export const KINDS = {
  phones: ['Phone party', 'Everybody holds a phone: write, draw, lie and vote', ['quip', 'lies', 'doodle', 'chain', 'tees', 'flock', 'nest', 'acro', 'peck', 'fowl']],
  sports: ['Sports', 'Balls, clubs, hurdles and rods', ['soccer', 'hoops', 'flootball', 'baseball', 'tennis', 'golf', 'decathlon']],
  wheels: ['Motor racing', 'Real cars, real tracks, real rules', ['flockcar', 'formula']],
  arcade: ['Arcade sports', 'One simple rule, no referee', ['flamingoal', 'longShot', 'fishing']],
  fights: ['Fights and shoving', 'Knock the others about, or out', ['ops', 'royale', 'brawl', 'bumperNest', 'kingNest', 'snow']],
  dodge: ['Dodge and survive', 'Keep your feet while everything comes at you', ['hotTiles', 'skipBeak', 'hotEgg', 'rollOut', 'redLight', 'bowl', 'walls', 'trail']],
  grab: ['Grab and gather', 'Fetch more than the others', ['shrimpStorm', 'paintPond', 'nests', 'herd', 'cargo', 'jail', 'bounce']],
  quick: ['Quick beaks', 'Press at the right moment', ['danceOff', 'bonk', 'draw', 'pump', 'stack', 'clock']],
  brains: ['Brain games', 'Know it, remember it, count it, catch the fox', ['path', 'sink', 'count', 'cups', 'echo', 'who', 'quiz', 'kingdom']],
};
export const KIND_IDS = Object.keys(KINDS);
export const kindOf = (id) => KIND_IDS.find((k) => KINDS[k][2].includes(id));
/** A list of minigames as groups, empty ones left out: [[kind, name, ids]], by name inside a group. */
export const grouped = (ids) => KIND_IDS.map((k) => [k, KINDS[k][0], KINDS[k][2].filter((id) => ids.includes(id)).sort((a, b) => GAMES[a].name.localeCompare(GAMES[b].name))]).filter((g) => g[2].length);
/** What is written on a cabinet. */
export const cabinetName = (id) => (id === SPECIALS ? 'Party specials' : GAMES[id].name);
