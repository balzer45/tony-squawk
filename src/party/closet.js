// The wardrobe on the phone. Whoever plays with a phone can dress their flamingo between two games. A guest has no purse here, so everything on these racks is free to borrow, and it is only for looks.
// The phone shows the names, the computer takes the pictures (render/portrait.js), and the phone itself remembers the outfit for the next evening.
import { COSMETICS, farAway, passing, seasonal, wares } from '../core/data.js';
import { inSeason, yule } from '../core/season.js';

/** What hangs there, in this order. No wing trail: nobody runs in a phone game. */
export const RACKS = ['palette', 'hat', 'eyewear', 'shoes', 'decal', 'dance'];
/** Christmas things at Christmas, holiday things at their time, and what has to be found in the city stays a secret. */
export const onRack = (slot) => wares(slot).filter((c) => !farAway(slot, c.id)?.egg && !farAway(slot, c.id)?.quest && (!seasonal(slot, c.id) || yule()) && (!passing(slot, c.id) || inSeason(passing(slot, c.id).when)));
/** The looks the phone lists, each a whole outfit: name, feathers, hat, eyewear, shoes, pattern, dance. One tap and dressed. */
const LOOKS = [
  ['Classic Flamingo', 'pink', 'none', 'none', 'none', 'none', 'hop'], ['Disco Royalty', 'disco', 'none', 'discoball', 'mirror', 'none', 'disco'], ['Flower Child', 'sherbet', 'none', 'round', 'sandals', 'daisies', 'twist'],
  ['Road Hog', 'ember', 'none', 'goggles', 'chelsea', 'flames', 'headbang'], ['Rodeo Star', 'cocoa', 'tengallon', 'none', 'cowboy', 'gingham', 'lasso'], ['Pirate Captain', 'brick', 'galleon', 'patch', 'spats', 'none', 'rowboat'],
  ['Deep Sea Trouble', 'reef', 'octopus', 'fishbowl', 'flippers', 'scales', 'swim'], ['Moon Walker', 'lunar', 'none', 'visor', 'moon', 'constellation', 'moonwalk'], ['Pool Party', 'lagoon', 'none', 'pineapple', 'slides', 'citrus', 'surf'],
  ['Golf Uncle', 'mint', 'none', 'oval', 'spats', 'argyle', 'poses'], ['Rock Legend', 'ink', 'none', 'stars', 'platforms', 'bolts', 'guitar'], ['The Professor', 'olive', 'none', 'monocle', 'loafers', 'houndstooth', 'bow'],
  ['Movie Star', 'ruby', 'none', 'diamond', 'platforms', 'none', 'strut'], ['Lumberjack', 'rust', 'none', 'square', 'hiking', 'plaid', 'cossack'], ['Knight in Armor', 'platinum', 'none', 'knight', 'sabatons', 'none', 'poses'],
  ['Traffic Jam', 'tangerine', 'roadworks', 'octagon', 'sneakers', 'chevron', 'robot'], ['Pocket Galaxy', 'stardust', 'none', 'saturn', 'hover', 'galaxy', 'liftoff'], ['Queen Bee', 'bumble', 'none', 'hex', 'gogo', 'honeycomb', 'shimmy'],
  ['Jungle Explorer', 'jungle', 'croc', 'round', 'hiking', 'leopard', 'snake'], ['Prima Ballerina', 'cotton', 'none', 'lashes', 'ballet', 'none', 'jete'], ['Skate Punk', 'lime', 'none', 'pixel', 'skateboard', 'drips', 'floss'],
  ['Desert Hugger', 'sunset', 'cactus', 'aviators', 'mocs', 'zigzag', 'limbo'], ['Bedtime', 'lavender', 'none', 'moon', 'bunny', 'clouds', 'meditate'], ['Little Dinosaur', 'emerald', 'none', 'none', 'dino', 'polka', 'chicken'],
  ['Comic Hero', 'macaw', 'none', 'domino', 'rocket', 'halftone', 'boxer'], ['Dairy Farmer', 'snow', 'weathervane', 'clover', 'wellies', 'cow', 'conga'], ['Court Jester', 'neapolitan', 'none', 'swirl', 'jester', 'checker', 'cartwheel'],
  ['Lava Lounge', 'magma', 'none', 'flame', 'lavalamp', 'cracks', 'hustle'], ['Fruit Salad', 'melon', 'none', 'wedge', 'espadrille', 'none', 'hula'], ['Ninety Minutes', 'jukebox', 'none', 'cassette', 'hightops', 'confetti', 'runningman'],
  ['Cathedral', 'sapphire', 'none', 'kaleido', 'winged', 'glass', 'spin'], ['Birthday Cake', 'bubblegum', 'none', 'hearts', 'cake', 'confetti', 'cancan'], ['All That Glitters', 'gold', 'none', 'crown', 'platforms', 'none', 'strut'],
  ["Santa's Helper", 'candycane', 'santa', 'none', 'santaboots', 'none', 'nutcracker'], ['Reindeer', 'gingerbread', 'antlers', 'none', 'snowshoes', 'sweater', 'sleighride'], ['Little Elf', 'evergreen', 'elf', 'none', 'elfshoes', 'candystripe', 'snowangel'],
];
/** What the phone lists today: [name, color, outfit]. A look with something in it that is out of season stays away; the seasonal ones come first. */
export const looks = () => LOOKS.map(([name, ...w], i) => [name, onRack('palette').find((c) => c.id === w[0])?.body ?? '', Object.fromEntries(RACKS.map((slot, k) => [slot, w[k]])), i]).filter((L) => Object.keys(cleanOutfit(L[2])).length === RACKS.length)
  .sort((a, b) => RACKS.some((s) => seasonal(s, b[2][s])) - RACKS.some((s) => seasonal(s, a[2][s])) || a[3] - b[3]).map((L) => L.slice(0, 3));
/** What a phone says it wears, without anything that does not exist or is not on the racks today. */
export function cleanOutfit(o) { const out = {}; if (o && typeof o === 'object') for (const slot of RACKS) { const id = o[slot]; if (typeof id === 'string' && onRack(slot).some((c) => c.id === id)) out[slot] = id; } return out; }
/** An outfit over the clothes and the build a bird has already. Feathers from the rack win over colors that were mixed by hand. */
export function putOn(look, outfit) { const L = { ...look, ...outfit }; if (outfit.palette && L.form) { const { cBody, cTip, cAccent, ...form } = L.form; L.form = form; } return L; }
/** What somebody has on. No feathers from the rack when the colors were mixed by hand. */
export const wearing = (look) => Object.fromEntries(RACKS.map((slot) => [slot, slot === 'palette' && look.form?.cBody ? '' : look[slot] ?? wares(slot)[0].id]));
