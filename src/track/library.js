// Share codes: "BIOME/SEED", then optionally "/RALLY" and "/STYLE". A bare seed picks its own biome.
// The art style shapes the road. A style is only written into a code when it is not the map's own. "/CLASSIC" is the road the seed made before styles had a say.
import { BIOMES, STYLES } from '../core/data.js';
import { hashString } from '../core/rng.js';
import { Track, generateTrack } from './TrackGenerator.js';
import { planWonders } from './wonders.js';
import { planWar } from './war.js';

const KEYS = Object.keys(BIOMES), FIRST = ['salt', 'boardwalk', 'volcano', 'concrete', 'frozen'];
export const CLASSIC = 'classic';
/** A bare seed's biome. World War Two and World on Fire came later and take one seed in seven and one in six; every other seed keeps the biome it always had. */
const biomeOf = (seed) => (hashString(seed + '/war') % 7 === 0 ? 'war' : hashString(seed + '/fire') % 6 === 0 ? 'fire' : FIRST[hashString(seed + '/biome') % FIRST.length]);
const layoutIn = (words, biome) => [...Object.keys(STYLES), CLASSIC].find((k) => words.includes(k.toUpperCase())) ?? BIOMES[biome].style;
export function parseCode(code) {
  const parts = String(code).trim().toUpperCase().replace(/[^A-Z0-9/_-]/g, '').split('/').filter(Boolean);
  const named = KEYS.find((k) => k.toUpperCase() === parts[0]), full = named && parts.length > 1, seed = (full ? parts[1] : parts[0]) || 'PINK-LAGOON-1', biome = full ? named : biomeOf(seed), words = parts.slice(full ? 2 : 1);
  return { biome, seed, rally: words.includes('RALLY'), layout: layoutIn(words, biome) };
}
export const formatCode = ({ biome, seed, rally, layout }) => `${biome.toUpperCase()}/${seed}${rally ? '/RALLY' : ''}${layout && layout !== BIOMES[biome].style ? `/${layout.toUpperCase()}` : ''}`;

/** Generator settings: the biome sets the limits (surface, slopes, hazards), the art style draws the line within them. */
export function genFor(biome, layout) {
  const g = BIOMES[biome].gen, L = STYLES[layout]?.layout; if (!L) return g;
  const hills = L.hills ?? 1, [lengthMin, lengthMax] = L.length ?? [g.lengthMin, g.lengthMax].map((m) => m * (L.stretch ?? 1)), wide = L.wide ?? 0, had = { points: g.points, radii: g.radii };
  return { ...g, ...(L.points ? { points: L.points, radii: L.radii } : had.points ? had : {}), shape: L.shape, lengthMin, lengthMax, minRadius: Math.max(23, Math.min(L.maxRadius ?? 99, g.minRadius * (L.bend ?? 1))), halfBase: g.halfBase + wide, ampMin: g.ampMin * hills, ampMax: g.ampMax * hills, maxSlope: Math.min(0.18, g.maxSlope * hills), ramps: g.ramps + (L.ramps ?? 0), ...(L.more ?? {}) };
}

const cache = new Map(), keep = (key, t) => { if (!cache.has(key) && cache.size > 6) cache.delete(cache.keys().next().value); cache.set(key, t); return t; };
// LAN: every computer draws the road itself, so the host checks that they all drew the same one, and lends its own to a computer that did not.
const ROUGH = (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v);
export const packRoad = (track) => JSON.stringify(track, ROUGH);
/** A short number for a road: the same on two computers only if the roads are. */
export const roadMark = (track) => hashString(JSON.stringify(track, (k, v) => { v = ROUGH(k, v); return typeof v === 'number' ? Math.round(v * 100) / 100 + 0 : v; }));
export function lendRoad(code, packed) { return keep(formatCode(parseCode(code)), new Track(JSON.parse(packed))); }
export function trackFromCode(code) {
  const p = parseCode(code), key = formatCode(p);
  if (!cache.has(key)) {
    const t = generateTrack(p.seed, { ...genFor(p.biome, p.layout), rally: p.rally });
    t.biome = p.biome; t.code = key; t.layout = p.layout; planWonders(t, p.biome, { play: p.layout !== CLASSIC, layout: p.layout }); if (p.biome === 'war') planWar(t, { play: p.layout !== CLASSIC }); keep(key, t);
  }
  return cache.get(key);
}
