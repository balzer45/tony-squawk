// Everything in the city worth finding on a map: what it is called, where it is, and its little picture.
import { actOf } from './acts.js';
import { NAMES } from './places.js';
import { STATIONS, STORES } from './citySpots.js';
import { VENUES } from './venues.js';

const LOOK = { board: ['🏁', '#ffd21f'], fish: ['🎣', '#7ff5c0'], court: ['🏀', '#ff9a3d'], games: ['🕹️', '#c9a2ff'], tune: ['🔧', '#35c4ff'], wear: ['👒', '#ff8fd0'], store: ['🛍️', '#ff8fd0'], gas: ['⛽', '#5ff0df'], sell: ['🐟', '#7ff5c0'], act: ['🎡', '#ff7a5a'], street: ['🏎️', '#ffd21f'], thing: ['⭐', '#ff5a9e'], venue: ['🎮', '#c9a2ff'] }, kept = new WeakMap();
/** [{ id, kind, name, x, z, icon, ink, i }] i: its number among the things to do. */
export function placesOf(S) {
  const was = kept.get(S); if (was) return was; const P = S.place, out = [], put = (kind, name, x, z, i = -1, look = LOOK[kind]) => out.push({ id: `${kind}/${out.length}`, kind, name, x, z, i, icon: look[0], ink: look[1] }), mid = (k) => (Math.min(...P.cabinets.map((c) => c[k])) + Math.max(...P.cabinets.map((c) => c[k]))) / 2;
  put('board', NAMES.board, ...P.spots.board); if (S.pool) put('fish', NAMES.fish, S.pool.x, S.pool.z); if (P.hoop) put('court', NAMES.court, P.hoop.x, P.hoop.z); if (P.cabinets?.length) put('games', NAMES.games, mid('x'), mid('z')); const A = actOf(S); if (A) put('act', A.name ?? NAMES.act, A.at[0], A.at[1]);
  for (const n of S.folk) { const k = n.src?.shop ?? (n.src?.buys ? 'sell' : null); if (k && LOOK[k]) put(k, NAMES[k] ?? n.name, n.x, n.z); }
  if (P.city) { for (const q of Object.values(STORES)) put('store', q.name, q.x, q.z); for (const q of STATIONS) put('gas', q.name, q.x, q.z); for (const V of VENUES) put('venue', V.name, V.door[0], V.door[1], -1, [V.icon, V.ink]); }
  for (const T of P.things ?? []) if (!['zip', 'snack', 'seat'].includes(T.k) || T.wheel) put(T.street ? 'street' : 'thing', T.name, T.x, T.z, T.i); kept.set(S, out); return out;
}
export const doneAt = (S, o) => o.i >= 0 && S.done.includes(o.i);
