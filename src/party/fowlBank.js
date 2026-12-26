// Murder Most Fowl: the case. Five portraits, five weapons, five rooms, and what clears each of them. The questions come from the trivia banks: dark corners first (ghosts, villains, pirates), then a good mix of the rest.
import { CAN, shelf } from './fowlDeck.js';
/** [name, color, what clears it, a look for the portrait] */
export const WHO = [
  ['Lady Wattle', '#e0607a', 'Lady Wattle snored all night. The whole east wing heard it.', 'turkey'], ['Sir Bill Mallard', '#4fae6a', 'Sir Bill Mallard was asleep in the pond at midnight. He always is.', 'duck'], ['Baroness von Hoot', '#a98a5a', 'Baroness von Hoot was playing cards with the maid, and losing.', 'owl'],
  ['Professor Pouch', '#6a9ad8', 'Professor Pouch was locked in the pantry. He asked for more time.', 'pelican'], ['Madame Magpie', '#8a6ac8', 'Madame Magpie was stealing spoons at the time. She has receipts.', 'magpie'],
];
export const HOW = [
  ['The frozen haddock', '#8fd8e8', 'The frozen haddock is still frozen, and still in the icebox.'], ['The poisoned scone', '#e8b060', 'All the scones were counted. Nobody has touched them, and nobody will.'], ['The sharp umbrella', '#6a7ae0', 'The umbrella is bone dry and covered in dust.'],
  ['The brass bathtub', '#d8a040', 'The bathtub has not moved an inch since 1911.'], ['The piano lid', '#b06a8a', 'The piano lid has been nailed shut since the last recital.'],
];
export const WHERE = [
  ['The boot room', '#b0784a', 'The boot room was full of boots. There was no room for a murder.'], ['The orangery', '#f0a040', 'The orangery was locked, and the key is in the soup.'], ['The trophy room', '#c8b060', 'The trophies saw nothing, and they never blink.'],
  ['The wine cellar', '#a04a6a', 'The wine cellar was flooded to the ceiling at midnight.'], ['The gold bathroom', '#e8d060', 'The gold bathroom was occupied all night. Do not ask.'],
];
export const CASE = [WHO, HOW, WHERE], ASK = ['Who was it?', 'With what?', 'In which room?'], HEADS = ['Who', 'With what', 'Where'];
/** What a wrong answer leads to: [the room, what to do there, seconds on the phone, the line above it]. */
export const PERILS = {
  goblets: ['The Dining Hall', 'One of the four goblets is poisoned. Drink from another one', 14], floor: ['The Long Gallery', 'Remember which tiles the butler steps on', 13], blade: ['The Clock Tower', 'Stop the pendulum right on the line', 12], bats: ['The Attic', 'Count the shrimp the bats left behind', 13],
  sums: ['The Study', 'Work out what the accountant could not', 14], keys: ['The Locked Door', 'Two keys are the same. Find both', 13], coffins: ['The Crypt', 'Choose a coffin that nobody else is in. The butler has one already', 14], mirror: ['The Hall of Mirrors', 'Tap the letters backward, last one first', 14],
  portrait: ['The Portrait Gallery', 'One of them is not like the others. Tap it', 12], bells: ['The Chapel', 'Remember the order the bells ring in', 13],
};
export const PERIL_IDS = Object.keys(PERILS);
export const GOBLETS = [['The ruby goblet', '#ff5a6a'], ['The emerald goblet', '#4fd080'], ['The sapphire goblet', '#5a9aff'], ['The topaz goblet', '#ffc040']], COFFINS = [['The oak coffin', '#a8703a'], ['The velvet coffin', '#b04a7a'], ['The iron coffin', '#8a94a8'], ['The one with a window', '#6fd0d8']], BELLS = [['Red', '#ff5a6a'], ['Gold', '#ffd21f'], ['Green', '#4fe07f'], ['Blue', '#6fb7ff']];
export const FACTS = shelf(), READS = FACTS.map((f) => f.q); export { CAN };
