// Which clues a trivia game draws from: the easy bank, the hard one about the parks, or both. Columns always run from easy to hard, so more points always mean a harder clue.
import { BANK } from './quizBank.js';
import { DEEP } from './quizDeep.js';
import { HARDER } from './quizHarder.js';
import { MORE } from './quizMore.js';
import { NEW } from './quizNew.js';
import { TOUGH } from './quizTough.js';

export const TOPICS = { all: ['Everything', 'Films, songs, people and all the parks', null], park: ['The parks', 'Disneyland in Anaheim above all, and its sisters round the world', ['park', 'anaheim', 'world']], film: ['The screen', 'Cartoons, Pixar, live action and songs', ['film', 'pixar', 'live', 'music']] };
export const LEVELS = { easy: ['For everybody', 'The easier clues, about the films as much as the parks'], hard: ['Harder and harder', 'The first clue in a column is friendly, the last one is for people who live at the park'], tough: ['Hard all the way', 'No warming up. Hard ones about films, songs, people and every park'], expert: ['Park experts', 'Hundreds of hard ones about the parks alone. Yesterland, secrets and all'] };

/** The easier clues, the ones that were checked and recorded and the ones that came later (tools/trivia.mjs). */
const EASY = [...BANK, ...MORE, ...NEW], HARD = [...DEEP, ...TOUGH, ...HARDER], PARKS = [...DEEP, ...HARDER.filter((c) => c[1] === 'park' || c[1] === 'anaheim')];
/** The columns of the middle level: a hard category with an easy one of its own starts with two clues from there. */
const mixed = (() => { const free = new Map(EASY.map((c) => [c[0], c])), out = []; for (const [name, group, list, of] of HARD) { const e = of && free.get(of); if (e) free.delete(of); out.push([e ? e[0] : name, group, e ? [e[2][1], e[2][3], list[1], list[3], list[4]] : list, e ? 1 : 2]); } return [...[...free.values()].map((c) => [c[0], c[1], c[2], 0]), ...out]; })();
/** [[name, group, five clues, how hard it is as a whole]] */
const kept = {};
export const columns = (level = 'hard', topic = 'all') => (kept[`${level}/${topic}`] ??= pickColumns(level, topic));
const pickColumns = (level, topic) => { const want = level === 'expert' ? null : TOPICS[topic]?.[2]; return (level === 'expert' || level === 'tough' ? (level === 'tough' ? HARD : PARKS).map((c) => [c[0], c[1], c[2], 2]) : level === 'easy' ? EASY.map((c) => [c[0], c[1], c[2], 0]) : mixed).filter((c) => !want || want.includes(c[1])); };

/** The six subjects of the board game, two sets of them: [name, color, short name]. */
export const LANDS = {
  park: [['Main Street and the beginnings', '#ff5f6d', 'Main Street'], ['Adventure and the frontier', '#ff9a3d', 'Frontier'], ['Fantasyland', '#ff7fd0', 'Fantasyland'], ['Tomorrowland and beyond', '#4fb8ff', 'Tomorrowland'], ['Ghosts, pirates and secrets', '#a884ff', 'Secrets'], ['The other parks', '#58d68d', 'Other parks']],
  all: [['Cartoons', '#ff5f6d', 'Cartoons'], ['Pixar', '#4fb8ff', 'Pixar'], ['Live action and songs', '#ff9a3d', 'Songs'], ['People and characters', '#a884ff', 'People'], ['Disneyland', '#ff7fd0', 'Disneyland'], ['The other parks', '#58d68d', 'Other parks']],
};
const WHERE = [
  ['Town Square', 'Rides on Main Street', 'Birth of a Park', 'Visitors to Remember', 'Lands and Names', 'Fireworks and Parties', 'Opening Day, 1955', 'Main Street and Beyond', 'On the Rails', 'Opening Year', 'Opened and Gone in a Blink', 'Before There Was a Park', 'Ticket Books', 'The Real Red Wagon', 'The Disneyland Railroad: Deep Cuts', 'Main Street: Deep Cuts', 'Old Main Street Shops', 'Mr. Lincoln', 'Parades After Dark', 'Parades by Day', 'Dancing at Disneyland', 'Money and Sponsors', 'The Year Is...', 'Which Came First?', 'Parades from the Movies', 'Shops of Yesterday', 'Thirty-Five Years of Magic', 'Videopolis Nights', "Prince Ali's Parade", 'Parade of the Stars', 'One Tall Dog', 'Lions on Parade', 'Christmas at the Castle', 'Characters Out for a Walk', 'Goofy Goes Around the World', 'Days Behind Closed Gates', "Facts That Weren't", 'Summer of 1961', 'Pride Rock Rolls By', 'Trees, Lights and Wurlitzers', 'Turkeys at Disneyland', 'Oranges on Main Street', 'Birds of 2005', 'Sugar and Citrus'],
  ['Into the Jungle Boats', 'Bears and Honey', 'Up on the Mountain', 'River Days', 'Birds and Tikis', 'Adventure Calls', 'The Jungle Cruise', 'The Enchanted Tiki Room', 'The Big Railroads', 'On the Water', 'Temple and Stars', 'Country Bears', 'Critter Country', 'Splash Mountain', "Tiana's Bayou Adventure", "Nature's Wonderland", 'Mules and Wagons', 'Big Thunder: Deep Cuts', 'Tom Sawyer Island', 'Rivers of America', 'Paddles and Canoes', 'Fantasmic!', 'The Golden Horseshoe', 'Up in the Treehouse', 'Tahitian Nights', 'Tiki Room: Deep Cuts', 'Jungle Cruise: Deep Cuts', 'Indiana Jones: Deep Cuts', 'Corner of the Critters', 'The Cabin in Four Lands', "The Bears' Summer", 'Ceremonies by the River', 'Jungle Boats, New and Old', 'Jungle, Then and Later', 'The Ranch at Big Thunder', 'Big Thunder Ranch'],
  ['Once Upon a Ride', 'Off to Never Land', 'Small World, Big World', 'Snow on the Mountain', 'Toons at Home', 'Princes and Palaces', 'The Matterhorn', "It's a Small World", 'Fantasyland Classics', 'Toontown and Neighbors', 'More Disneyland Rides', 'Mary Blair', "It's a Small World: Deep Cuts", 'Matterhorn Secrets', "The Mountain's Other Lives", 'Dumbo', 'Mr. Toad', 'Alice', "Snow White's Ride", "Peter Pan's Flight", "Captain Hook's Corner", 'New Fantasyland, 1983', 'King Arthur Carrousel', 'Storybook Land', 'Inside the Castle', 'Lost Corners of Fantasyland', 'Toontown Deep Cuts', 'A Cartoon Takeover', 'Over the Park in a Bucket', "Mermaid's Garden", 'Stage by the Castle', 'Last Trip on the Skyway', "Triton's Corner", 'Videopolis: The Shows'],
  ['Out of This World', 'A Galaxy Nearby', 'Edge of the Galaxy', 'Roads and Rails of Tomorrow', 'Toys in Space', 'Under the Sea of Tomorrow', 'Space Mountain', "Galaxy's Edge", 'The Astro-Jets', 'The Moonliner', 'House of the Future', 'Adventure Thru Inner Space', 'The PeopleMover', 'Rocket Rods', 'Submarine Voyage', 'The Subs Come Back', 'The Monorail', 'The Skyway', 'Flying Saucers', 'Carousel of Progress', 'America Sings', 'Movies All Around', 'Captain EO and Friends', 'Autopia', 'Space Mountain Secrets', 'Tomorrowland 1998', 'Rocket to the Moon', 'Star Tours: Deep Cuts', 'Rise of the Resistance', 'Smugglers Run', 'Buzz and the Toys', 'Little Cars, Little Town', 'The Mural Corridor', 'The Little Cars of 1957', "Father's Family", 'The House That Would Not Break', "Father's Four Kitchens", 'The World Beneath', 'Moonliner Number Two', 'The Other Monorail'],
  ['The Mansion for Beginners', 'Haunted Abroad', 'Pirate Life', 'Secret Places', 'Hidden Mickeys', 'Below and Behind', 'The Haunted Mansion', 'Yo Ho', 'Gone but Not Forgotten', 'Secrets of the Park', 'The Mansion Before the Ghosts', 'Foolish Mortals', 'The Hatbox Ghost', 'Mansion Makers', 'Jack Moves In', 'Pirates: Deep Cuts', 'Dead Men Tell No Tales', 'New Orleans Square', 'Behind the Door of Club 33', 'True or False Tales', 'Signs and Numbers', "Rolly's Own Window", 'Members Only'],
], AT = new Map(WHERE.flatMap((L, i) => L.map((n) => [n, i])));
const KIN = { film: 0, pixar: 1, live: 2, music: 2, people: 3, park: 4, anaheim: 5, world: 5 };
/** Where a category belongs on the board, or -1 when that set has no place for it. */
export const landOf = (set, [name, group]) => (set === 'all' ? KIN[group] ?? -1 : AT.get(name) ?? (['anaheim', 'world'].includes(group) ? 5 : group === 'park' ? [...name].reduce((n, c) => n + c.charCodeAt(0), 0) % 5 : -1));
/** Every clue for the board game by subject: six lists of { row, cat, hard }. hard runs from 0 to 7. */
export const decks = (set, level) => (kept[`deck/${set}/${level}`] ??= pickDecks(set, level));
/** What a subject falls back on once a game has used up its own: everything else there is about it, whatever the level. */
export const spare = (set, level) => (kept[`spare/${set}/${level}`] ??= decks(set, 'every').map((L, i) => { const own = new Set(decks(set, level)[i].map((x) => x.row[0])); return L.filter((x) => !own.has(x.row[0])); }));
const plain = (t) => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9 ]/g, '').replace(/^(the|a|an) /, '').trim(), flat = new Map(), of = (row) => { let v = flat.get(row); if (!v) flat.set(row, (v = [plain(row[0]), plain(row[1])])); return v; };
/** Are two clues much the same: one answer for both, or each gives the other away? years: may a year or a number be the answer twice? */
export const akin = (x, y, years = false) => { const [p, a] = of(x), [q, b] = of(y); return (a === b && !(years && /^\d+( |$)/.test(a))) || (a.length > 3 && b.length > 3 && p.includes(b) && q.includes(a)); };
function pickDecks(set, level) {
  const out = Array.from({ length: 6 }, () => []), add = (bank, plus) => { for (const c of bank) { const i = landOf(set, c); if (i >= 0) c[2].forEach((row, k) => out[i].push({ row, cat: c[0], hard: k + plus })); } };
  if (level === 'easy' || level === 'hard' || level === 'every') add(EASY, 0); add(level === 'easy' ? HARD.map((c) => [c[0], c[1], c[2].slice(0, 1)]) : level === 'expert' ? PARKS : HARD, 3); return out;
}
