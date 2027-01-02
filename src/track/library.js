// Share codes: "TOUR/SEED/ALL" is a Grand Tour, with a giant moment in every world; "/WORLDS" is one from when there were seventeen worlds, "/WILD" one from when there were seven, and "TOUR/SEED" one from before there were giant moments. Everything else is "BIOME/SEED", then optionally "/RALLY", or "/SHORTCUT" for a second road across the infield. A bare seed picks its own biome.
// Every world has one look, and that look shapes its road. Codes from when a map could wear another map's look still work: they lead to the same seed in the world's own look. "/CLASSIC" is the road the seed made before looks had a say.
import { BIOMES, STYLES } from '../core/data.js';
import { hashString, makeRng } from '../core/rng.js';
import { Track, generateTrack } from './TrackGenerator.js';
import { planWonders } from './wonders.js';
import { planWar } from './war.js';
import { joinLegs } from './tour.js';
import { addShortcut } from './shortcut.js';
import { forget } from './space.js';

const KEYS = Object.keys(BIOMES), FIRST = ['salt', 'boardwalk', 'volcano', 'concrete', 'frozen'], SEVEN = [...FIRST, 'fire', 'war'], SEVENTEEN = KEYS.slice(0, 17);   // the worlds there were when old tours were dealt
export const CLASSIC = 'classic';
/** The first road with a true shortcut: a big oval on the Lucky Strip, with a sandy road across its infield. */
export const SHORTCUT = 'CASINO/INFIELD-6/60S/SHORTCUT';
/** A bare seed's biome. World War Two and World on Fire came later and take one seed in seven and one in six; every other seed keeps the biome it always had. */
const biomeOf = (seed) => (hashString(seed + '/war') % 7 === 0 ? 'war' : hashString(seed + '/fire') % 6 === 0 ? 'fire' : FIRST[hashString(seed + '/biome') % FIRST.length]);
const layoutIn = (words, biome) => (words.includes('CLASSIC') ? CLASSIC : BIOMES[biome].style);
/** The worlds a Grand Tour goes through, from its seed alone: five to seven biomes, no two alike, and no two that look alike. */
export function planTour(seed, wild = 0, via = null) {
  const rng = makeRng(`${seed}/tour`); if (via) return via.map((biome, k) => ({ biome, seed: `${seed}-${k + 1}`, rally: true, layout: BIOMES[biome].style, lap: rng.pick([40, 45, 45, 50, 60]) }));   // a route somebody chose
  const deal = (list) => { const a = [...list]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng.next() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const n = 5 + Math.floor(rng.next() * 3), worn = new Set(), biomes = deal(wild === 3 ? KEYS : wild === 2 ? SEVENTEEN : SEVEN).filter((k) => !worn.has(BIOMES[k].style) && worn.add(BIOMES[k].style)); return biomes.slice(0, n).map((biome, k) => ({ biome, seed: `${seed}-${k + 1}`, rally: true, layout: BIOMES[biome].style, ...(wild ? { lap: rng.pick([40, 45, 45, 50, 60]) } : {}) }));
}
/** How much longer every lap is than it was up to 0.91. */
export const LONGER = 1.5;
/** How long a lap can be, in seconds, and how often a road picks each by itself: about a minute most of all. */
export const LAPS = [30, 40, 45, 50, 60, 70, 75, 90, 110, 135, 180];
const OFTEN = [[30, 5], [40, 8], [45, 11], [50, 12], [60, 34], [70, 10], [75, 8], [90, 6], [110, 4], [135, 2]];
export const lapFor = (seed) => { let n = hashString(`${seed}/length`) % 100; for (const [s, w] of OFTEN) if ((n -= w) < 0) return s; return 60; };
/** The biome a seed picks among all there are. */
export const anyBiome = (seed) => KEYS[hashString(`${seed}/anywhere`) % KEYS.length];
const lapIn = (words) => { const w = words.find((x) => /^\d{2,3}S$/.test(x));  return w ? near(parseInt(w, 10)) : 0; };
export function parseCode(code) {
  const parts = String(code).trim().toUpperCase().replace(/[^A-Z0-9/_-]/g, '').split('/').filter(Boolean);
  if (parts[0] === 'TOUR' && parts.length > 1) { const by = parts.find((x, i) => i > 1 && x.startsWith('BY-')), via = by && by.slice(3).split('-').map((x) => KEYS.find((k) => k.toUpperCase() === x)).filter(Boolean).slice(0, 7); if (via?.length > 1) return { tour: true, wild: 3, via, seed: parts[1], rally: false, biome: via.at(-1), layout: BIOMES[via.at(-1)].style };
    const wild = parts.includes('ALL', 2) ? 3 : parts.includes('WORLDS', 2) ? 2 : parts.includes('WILD', 2) ? 1 : 0, end = planTour(parts[1], wild).at(-1); return { tour: true, ...(wild ? { wild } : {}), seed: parts[1], rally: false, biome: end.biome, layout: end.layout }; }   // the world it ends in
  const named = KEYS.find((k) => k.toUpperCase() === parts[0]), full = named && parts.length > 1, seed = (full ? parts[1] : parts[0]) || 'PINK-LAGOON-1', biome = full ? named : biomeOf(seed), words = parts.slice(full ? 2 : 1);
  const layout = layoutIn(words, biome), lap = layout === CLASSIC ? 0 : lapIn(words); return { biome, seed, rally: words.includes('RALLY'), layout, ...(lap ? { lap } : {}), ...(words.includes('SHORTCUT') && !words.includes('RALLY') && layout !== CLASSIC ? { cut: true } : {}) };
}
export const near = (n) => LAPS.reduce((a, b) => (Math.abs(b - n) < Math.abs(a - n) ? b : a));
export const formatCode = ({ biome, seed, rally, layout, tour, lap, wild, via, cut }) => tour ? `TOUR/${seed}${via ? `/BY-${via.join('-').toUpperCase()}` : ['', '/WILD', '/WORLDS', '/ALL'][wild ?? 0]}` : `${biome.toUpperCase()}/${seed}${rally ? '/RALLY' : ''}${layout === CLASSIC ? '/CLASSIC' : ''}${lap && layout !== CLASSIC ? `/${near(lap)}S` : ''}${cut && !rally && layout !== CLASSIC ? '/SHORTCUT' : ''}`;

/** A longer lap has more corners, not just longer straights. */
const more = (points) => points.map((n) => Math.round(n * 1.3));
/** Generator settings: the biome sets the limits (surface, slopes, hazards), its look draws the line within them. */
export function genFor(biome, layout) {
  const g0 = BIOMES[biome].gen, g = { ...g0, ...(g0.points ? { points: more(g0.points) } : {}), lengthMin: g0.lengthMin * LONGER, lengthMax: g0.lengthMax * LONGER }, L = STYLES[layout]?.layout; if (!L) return g;
  const hills = L.hills ?? 1, [lengthMin, lengthMax] = L.length?.map((m) => m * LONGER) ?? [g.lengthMin, g.lengthMax].map((m) => m * (L.stretch ?? 1)), wide = L.wide ?? 0, had = { points: g.points, radii: g.radii };
  return { ...g, ...(L.points ? { points: more(L.points), radii: L.radii } : had.points ? had : {}), shape: L.shape, lengthMin, lengthMax, minRadius: Math.max(23, Math.min(L.maxRadius ?? 99, g.minRadius * (L.bend ?? 1))), halfBase: g.halfBase + wide, ampMin: g.ampMin * hills, ampMax: g.ampMax * hills, maxSlope: Math.min(0.18, g.maxSlope * hills), ramps: g.ramps + (L.ramps ?? 0), ...(L.more ?? {}) };
}

const cache = new Map(), keep = (key, t) => { if (!cache.has(key) && cache.size > 6) cache.delete(cache.keys().next().value); cache.set(key, t); return t; };
// LAN: every computer draws the road itself, so the host checks that they all drew the same one, and lends its own to a computer that did not.
const ROUGH = (k, v) => (ArrayBuffer.isView(v) ? Array.from(v) : v);
export const packRoad = (track) => JSON.stringify(track, ROUGH);
/** A short number for a road: the same on two computers only if the roads are. */
export const roadMark = (track) => hashString(JSON.stringify(track, (k, v) => { v = ROUGH(k, v); return typeof v === 'number' ? Math.round(v * 100) / 100 + 0 : v; }));
export function lendRoad(code, packed) { const q = JSON.parse(packed); return keep(formatCode(parseCode(code)), q.legs ? joinLegs(q.code, q.seed, q.legs.map((t) => new Track(t))) : new Track(q)); }
function build(p, key) {
  const t = generateTrack(p.seed, { ...genFor(p.biome, p.layout), biome: p.biome, rally: p.rally, ...(p.lap ? { seconds: p.lap } : {}) });
  t.biome = p.biome; t.code = key; t.layout = p.layout; planWonders(t, p.biome, { play: p.layout !== CLASSIC }); if (p.biome === 'war') planWar(t, { play: p.layout !== CLASSIC }); if (p.cut) { addShortcut(t, Track); forget(t); } return t;
}
export function trackFromCode(code) {
  const p = parseCode(code), key = formatCode(p);
  if (!cache.has(key)) keep(key, p.tour ? joinLegs(key, p.seed, planTour(p.seed, p.wild, p.via).map((q) => build(q, formatCode(q)))) : build(p, key));
  return cache.get(key);
}
