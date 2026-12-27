// Flock 'n' Roll: the fifty levels. Ten worlds of five; each world looks different and brings a new kind of road. Everything about a level follows from its number.
import { lerp } from '../core/math.js';

/** name, look, road colours, and the kinds of road in it: what is new here first, then what came before. */
export const WORLDS = [
  { name: 'Easy Street', biome: 'salt', style: 'liquid', deck: ['#8f7bf0', '#9d8bf4', '#ffd21f'], alt: ['#ff8a5c', '#ff9a70', '#fff3d1'], kinds: ['wide', 'slope', 'wide'], note: 'Rails nearly everywhere' },
  { name: 'Pinball Park', biome: 'boardwalk', style: 'poster', deck: ['#35b8a8', '#48c4b4', '#fff3d1'], alt: ['#f4b544', '#f7c768', '#c2410c'], kinds: ['posts', 'slope', 'wide', 'pipe'], note: 'Posts to weave through, and gutters that hold you' },
  { name: 'The Rolling Hills', biome: 'boardwalk', style: 'woolly', deck: ['#5aa86a', '#68b578', '#fff3d1'], alt: ['#d98a5a', '#e39a6c', '#fff3d1'], kinds: ['waves', 'boost', 'slope', 'posts'], note: 'Humps, dips and arrows that throw you forward' },
  { name: 'Mind the Gap', biome: 'volcano', style: 'popup', deck: ['#c25a7a', '#cf6c8a', '#ffe9a8'], alt: ['#5a72c2', '#6c82cf', '#ffe9a8'], kinds: ['gap', 'drop', 'boost', 'slope'], note: 'Jumps. Arrive with speed' },
  { name: 'Narrow Escape', biome: 'metro', style: 'deco', deck: ['#6a57c9', '#7a69d6', '#5ff0df'], alt: ['#c2479a', '#cf5ba8', '#5ff0df'], kinds: ['beam', 'pipe', 'posts', 'gap'], note: 'Thin roads and no rails' },
  { name: 'Slip and Slide', biome: 'frozen', style: 'glass', deck: ['#6fb6d8', '#82c2e0', '#ffffff'], alt: ['#8f9be8', '#a0abee', '#ffffff'], kinds: ['ice', 'slope', 'beam', 'boost'], note: 'Ice. Turn before you need to' },
  { name: 'Hammer Time', biome: 'volcano', style: 'comic', deck: ['#e0963a', '#e8a54e', '#2a0d3f'], alt: ['#4a9bca', '#5ba8d4', '#2a0d3f'], kinds: ['hammer', 'gap', 'waves', 'posts'], note: 'Hammers that swing across the road' },
  { name: 'The Merry-Go-Round', biome: 'boardwalk', style: 'opart', deck: ['#d65a5a', '#e06c6c', '#fff3d1'], alt: ['#3f8fc0', '#4a9bca', '#fff3d1'], kinds: ['spin', 'sway', 'pipe', 'drop'], note: 'Turning bars, and roads that sway' },
  { name: 'Crumble Canyon', biome: 'salt', style: 'oils', deck: ['#a8794a', '#b5875a', '#ffe2a0'], alt: ['#7a8a4a', '#88985a', '#ffe2a0'], kinds: ['crumble', 'ice', 'hammer', 'gap'], note: 'Tiles that fall once you have rolled on them' },
  { name: 'Cloud Nine Hundred', biome: 'salt', style: 'space', deck: ['#5a4ac0', '#6a5acb', '#ff9ad0'], alt: ['#2f8a9a', '#3f98a8', '#ff9ad0'], kinds: ['wind', 'crumble', 'spin', 'beam', 'hammer', 'sway', 'ice', 'gap'], note: 'Wind, and everything you have met before' },
];
const NAMES = ['First Wobble', 'Round the Bend', 'Shrimp Trail', 'Keep It Tidy', 'Downhill Dash', 'Post Haste', 'The Gutter Press', 'Bumper Crop', 'No Tilting', 'Extra Ball', 'Hump Day', 'Arrow Dynamic', 'Dip and Chips', 'Woolly Thinking', 'Over Hill, Over Dale', 'Leap of Beak', 'Hop, Skip and Flop', 'Picnic by the Edge', 'Look Before You Leap', 'The Long Way Down', 'On the Straight and Narrow', 'Tightrope Tango', 'Thin Pickings', 'Balance of Flower', 'Needle in a Neon Stack', 'Cold Feet', 'Black Ice, Pink Bird', 'Frozen Seafood', 'Skate Expectations', 'The Big Chill', 'Stop!', 'Mind Your Head', 'Hammered Shrimp', 'Nailed It', 'Clean Swing', 'Round and Round', 'Sway With Me', 'Fairground Attraction', 'Dizzy Spell', 'The Last Carousel', 'Watch Your Step', 'Do Not Look Back', 'Crumbs', 'Handle With Care', 'Canyon Run', 'Head Wind', 'Loose Feathers', 'Pie in the Sky', 'The Eye of the Needle', 'Heaven on a Roll'];
const JOBS = ['race', 'race', 'feast', 'clean', 'clock'];
export const LEVELS50 = NAMES.length;
/** Level n, counted from 0: { n, name, world, job, need: shrimps to bring home, falls: how often you may fall, ... } and what the road is made of. */
export function levelOf(n) {
  const w = Math.floor(n / 5), k = n % 5, d = n / (LEVELS50 - 1), W = WORLDS[w], job = JOBS[k];
  return { n, name: NAMES[n], world: w, job, hard: d, seed: `roll/${n}`, need: job === 'feast' ? Math.round(lerp(8, 14, d)) : 0, falls: job === 'clean' ? Math.round(lerp(1, 3, d)) : 99, kinds: W.kinds,
    many: Math.round(lerp(7, 15, d)) + (k === 4 ? 1 : 0), wide: lerp(1.3, 0.84, d), bend: lerp(0.5, 1, d), rails: w < 2 ? 1 : w < 4 ? 0.7 : 0.35, fresh: 0.36 + 0.06 * k };
}
export const jobWord = (L) => ({ race: 'Reach the finish in time', feast: `Reach the finish with ${L.need} shrimps or more`, clean: L.falls === 1 ? 'Reach the finish and fall off once at most' : `Reach the finish and fall off ${L.falls} times at most`, clock: 'Reach the finish. The clock is tight' })[L.job];

// ---------- how far somebody has come. Kept in the save as roll: { open: the highest level that may be played, stars: [0 to 3 for each] }.
export const newRoll = () => ({ open: 0, stars: [] });
export function cleanRoll(raw) { const n = (v, top) => (Number.isFinite(v) ? Math.min(top, Math.max(0, Math.floor(v))) : 0), stars = Array.isArray(raw?.stars) ? raw.stars.slice(0, LEVELS50).map((v) => n(v, 3)) : []; return { open: n(raw?.open, LEVELS50 - 1), stars }; }
/** The setup screens ask here which levels are open. main.js points it at the save in use. */
export const progress = { save: () => null };
export const rollNow = () => progress.save()?.roll ?? newRoll();
/** Write down how a level went. Returns { level, passed, stars, best, next: the level this opened or null }, or null when it was not a level. */
export function rollDone(save, sim) {
  if (!Number.isInteger(sim.roll?.n)) return null; const L = levelOf(sim.roll.n), us = sim.birds.filter((b) => b.human >= 0), stars = Math.max(0, ...us.map((b) => sim.game.stars(sim, b))), R = (save.roll ??= newRoll()), was = R.stars[L.n] ?? 0; for (let i = 0; i <= L.n; i++) R.stars[i] ??= 0; R.stars[L.n] = Math.max(was, stars);
  const next = stars && L.n + 1 < LEVELS50 && R.open <= L.n ? L.n + 1 : null; if (next !== null) R.open = next; return { level: L, passed: stars > 0, stars, best: R.stars[L.n], next };
}
