// Loads the JSON design data in both the browser and Node.
const load = async (name) => {
  const url = new URL(`../../data/${name}.json`, import.meta.url);
  if (typeof window === 'undefined') return JSON.parse(await (await import('node:fs/promises')).readFile(url, 'utf8'));
  const r = await fetch(url); if (!r.ok) throw new Error(`Could not load ${name}.json`); return r.json();
};
export const [BIOMES, UPGRADES, AI_DATA, CAMPAIGN, COSMETICS, STYLES] = await Promise.all(['biomes', 'upgrades', 'ai', 'campaign', 'cosmetics', 'styles'].map(load));
/** Everything there is for a slot: the shelf of the whole year, then what is sold at Christmas only, then what the open world alone has, then what comes and goes with the seasons. Rivals dress from the first one alone. */
export const wares = (slot) => [...(COSMETICS.items[slot] ?? []), ...(COSMETICS.yule[slot] ?? []), ...(COSMETICS.map[slot] ?? []), ...(COSMETICS.year[slot] ?? [])];
export const wareOf = (slot, id) => wares(slot).find((c) => c.id === id);
export const seasonal = (slot, id) => id !== 'none' && !!COSMETICS.yule[slot]?.some((c) => c.id === id);
/** Sold in one shop of the open world, or hidden there: { at: the shop } or { egg: the secret }. */
export const farAway = (slot, id) => COSMETICS.map[slot]?.find((c) => c.id === id) ?? null;
/** Sold in the seasonal shop only, while its time lasts: { when: a month, a season or a holiday, see core/season.js }. */
export const passing = (slot, id) => COSMETICS.year[slot]?.find((c) => c.id === id) ?? null;
/** Everything one shop of the open world sells: [slot, item]. */
export const storeWares = (at) => Object.entries(COSMETICS.map).flatMap(([slot, L]) => L.filter((c) => c.at === at).map((c) => [slot, c]));
/** What a secret gives: 'hat:phone'. */
export const giftOf = (egg) => Object.entries(COSMETICS.map).flatMap(([slot, L]) => L.filter((c) => c.egg === egg).map((c) => `${slot}:${c.id}`))[0];
