// Where racers really are: the road as it is shown, curled stretches and flights included. Whatever only decorates asks here before it is put anywhere.
import { FLY, curl, curlAt, overGap } from './moments.js';

const KEEP = new WeakMap();
/** The road has changed since somebody asked. */
export const forget = (track) => KEEP.delete(track);
/** Points along the middle of the shown road, every few metres: { s, x, y, z, w (half its width), curl, fly }. */
export function shownRoad(track, step = 4) {
  if (KEEP.has(track)) return KEEP.get(track); const out = [], end = track.goal ? track.goal + 60 : track.L;
  for (let s = 0; s < end; s += step) {
    if (!track.open(s)) continue; const c = track.sample(s), gap = track.moments && overGap(track, s), q = track.moments && curlAt(track, s), o = { x: c.x, y: c.y, z: c.z };
    if (gap) { const t = (s - gap.a) / FLY.v; o.y = track.sample(gap.a - 1).y + gap.v0 * t - 0.5 * FLY.g * t * t; } if (q) curl(track, s, o);
    out.push({ s, ...o, w: gap ? 5 : c.half + track.shoulder, curl: !!q, fly: !!gap });
  }
  for (const c of track.cuts ?? []) for (let s = c.a; s < c.b; s += step) { const p = c.road.sample(s); out.push({ s: -1e6, x: p.x, y: p.y, z: p.z, w: p.half + c.road.shoulder, curl: false, fly: false }); }   // a shortcut has no place on the main lap
  KEEP.set(track, out); return out;
}
/** Is an upright cylinder (standing on y, r wide, h tall) clear of the shown road? Roads that curl count as wide in every direction. */
export function clearOf(track, x, y, z, r = 1, h = 4) {
  for (const p of shownRoad(track)) { const pad = p.w + r + 1.5, up = p.curl ? p.w : 1; if (p.y - up < y + h && p.y + (p.curl ? p.w : 5) > y && (p.x - x) ** 2 + (p.z - z) ** 2 < pad * pad) return false; } return true;
}
/** Metres sideways to the nearest point of the shown road that is not far above (more than over higher than y). */
export function awayFrom(track, x, z, y = 0, over = 60) { let m = 1e12; for (const p of shownRoad(track)) if (p.y < y + over) m = Math.min(m, (p.x - x) ** 2 + (p.z - z) ** 2); return Math.sqrt(m); }
/** How high the shown road comes within r metres of a spot: -1e9 when there is none. */
export function roadTop(track, x, z, r) { let m = -1e9; for (const p of shownRoad(track)) { const pad = r + p.w; if ((p.x - x) ** 2 + (p.z - z) ** 2 < pad * pad) m = Math.max(m, p.y + (p.curl ? p.w * 0.6 : 0)); } return m; }
