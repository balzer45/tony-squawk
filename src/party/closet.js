// The wardrobe on the phone. Whoever plays with a phone can dress their flamingo between two games. A guest has no purse here, so everything on these racks is free to borrow, and it is only for looks.
// The phone shows the names, the computer takes the pictures (render/portrait.js), and the phone itself remembers the outfit for the next evening.
import { COSMETICS, farAway, passing, seasonal, wares } from '../core/data.js';
import { inSeason, yule } from '../core/season.js';

/** What hangs there, in this order. No wing trail: nobody runs in a phone game. */
export const RACKS = ['palette', 'hat', 'eyewear', 'shoes', 'decal', 'dance'];
/** Christmas things at Christmas, holiday things at their time, and what has to be found in the city stays a secret. */
export const onRack = (slot) => wares(slot).filter((c) => !farAway(slot, c.id)?.egg && (!seasonal(slot, c.id) || yule()) && (!passing(slot, c.id) || inSeason(passing(slot, c.id).when)));
/** Everything the phone lists: [slot, its name, [[id, name, color]]]. */
export const racks = () => RACKS.map((slot) => [slot, COSMETICS.slots[slot], onRack(slot).map((c) => [c.id, c.name, ...(c.body ? [c.body] : [])])]);
/** What a phone says it wears, without anything that does not exist or is not on the racks today. */
export function cleanOutfit(o) { const out = {}; if (o && typeof o === 'object') for (const slot of RACKS) { const id = o[slot]; if (typeof id === 'string' && onRack(slot).some((c) => c.id === id)) out[slot] = id; } return out; }
/** An outfit over the clothes and the build a bird has already. Feathers from the rack win over colors that were mixed by hand. */
export function putOn(look, outfit) { const L = { ...look, ...outfit }; if (outfit.palette && L.form) { const { cBody, cTip, cAccent, ...form } = L.form; L.form = form; } return L; }
/** What somebody has on. No feathers from the rack when the colors were mixed by hand. */
export const wearing = (look) => Object.fromEntries(RACKS.map((slot) => [slot, slot === 'palette' && look.form?.cBody ? '' : look[slot] ?? wares(slot)[0].id]));
