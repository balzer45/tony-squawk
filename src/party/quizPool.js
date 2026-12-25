// Which clues a trivia game draws from: the easy bank, the hard one about the parks, or both. Columns always run from easy to hard, so more points always mean a harder clue.
import { BANK } from './quizBank.js';
import { DEEP } from './quizDeep.js';

export const TOPICS = { all: ['Everything', 'Films, songs, people and all the parks', null], park: ['The parks', 'Disneyland in Anaheim above all, and its sisters round the world', ['park', 'anaheim', 'world']], film: ['The screen', 'Cartoons, Pixar, live action and songs', ['film', 'pixar', 'live', 'music']] };
export const LEVELS = { easy: ['For everybody', 'The easier clues, about the films as much as the parks'], hard: ['Harder and harder', 'The first clue in a column is friendly, the last one is for people who live at the park'], expert: ['Park experts', '465 hard ones about the parks alone. Yesterland, secrets and all'] };

/** The columns of the middle level: a hard category with an easy one of its own starts with two clues from there. */
const mixed = (() => { const free = new Map(BANK.map((c) => [c[0], c])), out = []; for (const [name, group, list, of] of DEEP) { const e = of && free.get(of); if (e) free.delete(of); out.push([e ? e[0] : name, group, e ? [e[2][1], e[2][3], list[1], list[3], list[4]] : list, e ? 1 : 2]); } return [...[...free.values()].map((c) => [c[0], c[1], c[2], 0]), ...out]; })();
/** [[name, group, five clues, how hard it is as a whole]] */
const kept = {};
/** Somebody's own questions, while a show plays with them. The game state only says that they are used, never what they are. */
let own = [], said = new Map(), ownDecks = []; export const setOwn = (cols, how = new Map(), board = null) => { own = cols; said = how; if (board) { LANDS.own = board.lands; ownDecks = board.decks; } }, saidOwn = (q) => said.get(q) ?? q;
export const columns = (level = 'hard', topic = 'all') => (topic === 'own' ? own : (kept[`${level}/${topic}`] ??= pickColumns(level, topic)));
const pickColumns = (level, topic) => { const want = level === 'expert' ? null : TOPICS[topic]?.[2]; return (level === 'expert' ? DEEP.map((c) => [c[0], c[1], c[2], 2]) : level === 'easy' ? BANK.map((c) => [c[0], c[1], c[2], 0]) : mixed).filter((c) => !want || want.includes(c[1])); };

/** The six subjects of the board game, two sets of them: [name, color, short name]. */
export const LANDS = {
  park: [['Main Street and the beginnings', '#ff5f6d', 'Main Street'], ['Adventure and the frontier', '#ff9a3d', 'Frontier'], ['Fantasyland', '#ff7fd0', 'Fantasyland'], ['Tomorrowland and beyond', '#4fb8ff', 'Tomorrowland'], ['Ghosts, pirates and secrets', '#a884ff', 'Secrets'], ['The other parks', '#58d68d', 'Other parks']],
  all: [['Cartoons', '#ff5f6d', 'Cartoons'], ['Pixar', '#4fb8ff', 'Pixar'], ['Live action and songs', '#ff9a3d', 'Songs'], ['People and characters', '#a884ff', 'People'], ['Disneyland', '#ff7fd0', 'Disneyland'], ['The other parks', '#58d68d', 'Other parks']],
};
const WHERE = [
  ['Opening Day, 1955', 'Main Street and Beyond', 'On the Rails', 'Opening Year', 'Opened and Gone in a Blink', 'Before There Was a Park', 'Ticket Books', 'The Real Red Wagon', 'The Disneyland Railroad: Deep Cuts', 'Main Street: Deep Cuts', 'Old Main Street Shops', 'Mr. Lincoln', 'Parades After Dark', 'Parades by Day', 'Dancing at Disneyland', 'Money and Sponsors', 'The Year Is...', 'Which Came First?'],
  ['The Jungle Cruise', 'The Enchanted Tiki Room', 'The Big Railroads', 'On the Water', 'Temple and Stars', 'Country Bears', 'Critter Country', 'Splash Mountain', "Tiana's Bayou Adventure", "Nature's Wonderland", 'Mules and Wagons', 'Big Thunder: Deep Cuts', 'Tom Sawyer Island', 'Rivers of America', 'Paddles and Canoes', 'Fantasmic!', 'The Golden Horseshoe', 'Up in the Treehouse', 'Tahitian Nights', 'Tiki Room: Deep Cuts', 'Jungle Cruise: Deep Cuts', 'Indiana Jones: Deep Cuts'],
  ['The Matterhorn', "It's a Small World", 'Fantasyland Classics', 'Toontown and Neighbors', 'More Disneyland Rides', 'Mary Blair', "It's a Small World: Deep Cuts", 'Matterhorn Secrets', "The Mountain's Other Lives", 'Dumbo', 'Mr. Toad', 'Alice', "Snow White's Ride", "Peter Pan's Flight", "Captain Hook's Corner", 'New Fantasyland, 1983', 'King Arthur Carrousel', 'Storybook Land', 'Inside the Castle', 'Lost Corners of Fantasyland', 'Toontown Deep Cuts'],
  ['Space Mountain', "Galaxy's Edge", 'The Astro-Jets', 'The Moonliner', 'House of the Future', 'Adventure Thru Inner Space', 'The PeopleMover', 'Rocket Rods', 'Submarine Voyage', 'The Subs Come Back', 'The Monorail', 'The Skyway', 'Flying Saucers', 'Carousel of Progress', 'America Sings', 'Movies All Around', 'Captain EO and Friends', 'Autopia', 'Space Mountain Secrets', 'Tomorrowland 1998', 'Rocket to the Moon', 'Star Tours: Deep Cuts', 'Rise of the Resistance', 'Smugglers Run', 'Buzz and the Toys'],
  ['The Haunted Mansion', 'Yo Ho', 'Gone but Not Forgotten', 'Secrets of the Park', 'The Mansion Before the Ghosts', 'Foolish Mortals', 'The Hatbox Ghost', 'Mansion Makers', 'Jack Moves In', 'Pirates: Deep Cuts', 'Dead Men Tell No Tales', 'New Orleans Square', 'Behind the Door of Club 33', 'True or False Tales', 'Signs and Numbers'],
], AT = new Map(WHERE.flatMap((L, i) => L.map((n) => [n, i])));
const KIN = { film: 0, pixar: 1, live: 2, music: 2, people: 3, park: 4, anaheim: 5, world: 5 };
/** Where a category belongs on the board, or -1 when that set has no place for it. */
export const landOf = (set, [name, group]) => (set === 'all' ? KIN[group] ?? -1 : AT.get(name) ?? (['anaheim', 'world'].includes(group) ? 5 : -1));
/** Every clue for the board game by subject: six lists of { row, cat, hard }. hard runs from 0 to 7. */
export const decks = (set, level) => (set === 'own' ? ownDecks : kept[`deck/${set}/${level}`] ??= pickDecks(set, level));
function pickDecks(set, level) {
  const out = Array.from({ length: 6 }, () => []), add = (bank, plus) => { for (const c of bank) { const i = landOf(set, c); if (i >= 0) c[2].forEach((row, k) => out[i].push({ row, cat: c[0], hard: k + plus })); } };
  if (level !== 'expert') add(BANK, 0); add(level === 'easy' ? DEEP.map((c) => [c[0], c[1], c[2].slice(0, 1)]) : DEEP, 3); return out;
}
