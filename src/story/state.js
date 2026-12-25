// What a save remembers about the story: scenes seen, answers given, and when your buddy turns up.
import { SCENES } from './script.js';

export const newStory = () => ({ seen: {}, picks: {}, runs: 0, crib: null, pending: null, noel: null });
/** Keep what is usable of a stored story. */
export function cleanStory(raw) {
  if (!raw || typeof raw !== 'object') return null; const s = newStory(), num = (x) => (Number.isFinite(x) && x >= 0 ? Math.floor(x) : null);
  for (const k of Object.keys(raw.seen ?? {})) if (Object.hasOwn(SCENES, k)) s.seen[k] = 1;
  for (const [k, v] of Object.entries(raw.picks ?? {})) if (v === 'a' || v === 'b') s.picks[String(k).slice(0, 20)] = v;
  if (num(raw.noel?.y) && num(raw.noel?.at) !== null) s.noel = { y: raw.noel.y, at: raw.noel.at, told: (Array.isArray(raw.noel.told) ? raw.noel.told : []).filter((k) => typeof k === 'string' && Object.hasOwn(SCENES, k)).slice(0, 20) };
  s.runs = num(raw.runs) ?? 0; s.crib = num(raw.crib); s.pending = ['crib', 'clue'].includes(raw.pending) || (typeof raw.pending === 'string' && Object.hasOwn(SCENES, raw.pending)) ? raw.pending : null; return s;
}
