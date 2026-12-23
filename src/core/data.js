// Loads the JSON design data in both the browser and Node.
const load = async (name) => {
  const url = new URL(`../../data/${name}.json`, import.meta.url);
  if (typeof window === 'undefined') return JSON.parse(await (await import('node:fs/promises')).readFile(url, 'utf8'));
  const r = await fetch(url); if (!r.ok) throw new Error(`Could not load ${name}.json`); return r.json();
};
export const [BIOMES, UPGRADES, AI_DATA, CAMPAIGN, COSMETICS, STYLES] = await Promise.all(['biomes', 'upgrades', 'ai', 'campaign', 'cosmetics', 'styles'].map(load));
