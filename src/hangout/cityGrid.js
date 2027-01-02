// The size of the grid of blocks, and which of the ten open worlds is being looked at. On its own, because both the city and the places in it need it before anything else.
//   Everything about the streets (city.js, venues.js, townsfolk.js and whoever imports from them) belongs to one world at a time. useWorld() turns to another one: whatever differs changes its value, and what was worked out for a world is kept for the next time.
import { WORLDS } from './worlds.js';
export const PITCH = 72, HALF = 7, SAFE = 65, OLD_ROWS = 20, EDGE = 'edge';
export let WORLD = EDGE, X0 = -7, Z0 = -18, COLS = 23, ROWS = 30;
const heard = [], rowsOf = (W) => W.map.trim().split('\n');
/** f is called with the id of the world now, and again with every change. */
export const onWorld = (f) => { heard.push(f); f(WORLD); };
export function useWorld(id) {
  if (id === WORLD) return; const W = WORLDS[id]; if (!W && id !== EDGE) return; WORLD = id; [X0, Z0, COLS, ROWS] = W ? [W.x0, W.z0, rowsOf(W)[0].length, rowsOf(W).length] : [-7, -18, 23, 30]; for (const f of heard) f(id);
}
/** Looks something up in another world and comes straight back. */
export function inWorld(id, f) { const was = WORLD; useWorld(id); try { return f(); } finally { useWorld(was); } }
/** Keeps what make() works out, once for each world. */
export function perWorld(make) { const kept = new Map(); return () => { let v = kept.get(WORLD); if (v === undefined) kept.set(WORLD, (v = make())); return v; }; }
