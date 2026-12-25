// Loads the JSON design data in both the browser and Node.
const load = async (name) => {
  const url = new URL(`../../data/${name}.json`, import.meta.url);
  if (typeof window === 'undefined') return JSON.parse(await (await import('node:fs/promises')).readFile(url, 'utf8'));
  const r = await fetch(url); if (!r.ok) throw new Error(`Could not load ${name}.json`); return r.json();
};
export const [BIOMES, UPGRADES, AI_DATA, CAMPAIGN, COSMETICS, STYLES] = await Promise.all(['biomes', 'upgrades', 'ai', 'campaign', 'cosmetics', 'styles'].map(load));
/** Everything there is for a slot: the shelf of the whole year, then what is sold at Christmas only. Rivals dress from the first one alone. */
export const wares = (slot) => [...(COSMETICS.items[slot] ?? []), ...(COSMETICS.yule[slot] ?? [])];
export const wareOf = (slot, id) => wares(slot).find((c) => c.id === id);
export const seasonal = (slot, id) => id !== 'none' && !!COSMETICS.yule[slot]?.some((c) => c.id === id);
