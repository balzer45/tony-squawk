// What a save remembers about the story: scenes seen, answers given, the last chapter your buddy came over in, and which Christmas presents have been opened.
import { SCENES } from './script.js';

export const newStory = () => ({ seen: {}, picks: {}, night: null, pending: null, noel: null });
/** Keep what is usable of a stored story. */
export function cleanStory(raw) {
  if (!raw || typeof raw !== 'object') return null; const s = newStory(), num = (x) => (Number.isFinite(x) && x >= 0 ? Math.floor(x) : null);
  for (const k of Object.keys(raw.seen ?? {})) if (Object.hasOwn(SCENES, k)) s.seen[k] = 1;
  for (const [k, v] of Object.entries(raw.picks ?? {})) if (v === 'a' || v === 'b') s.picks[String(k).slice(0, 20)] = v;
  if (num(raw.noel?.y)) s.noel = { y: raw.noel.y, told: (Array.isArray(raw.noel.told) ? raw.noel.told : []).filter((k) => typeof k === 'string' && Object.hasOwn(SCENES, k)).slice(0, 20) };
  s.night = num(raw.night); s.pending = typeof raw.pending === 'string' && Object.hasOwn(SCENES, raw.pending) ? raw.pending : null; return s;
}
