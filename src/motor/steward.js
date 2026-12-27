// The race steward: looks at every car all the time, not only at the moment something happens, so nothing is missed because it came at a bad time.
//   s.spots: where yellow flags wave, [{ at, id, n }], n 2 being double yellow for a car that burns. b.orange: this car is shown the black and orange flag.
import { along, near0 } from './track.js';
import { wallsAt } from './road.js';

/** In a race this short nobody should spend a lap behind a safety car: trouble gets a yellow flag where it is, and only a fire more than that. */
export const SHORT = 8, short = (s) => (s.planned ?? s.laps) <= SHORT;
const LOOK = 450, LIFT = 220;
const ahead = (T, from, to) => (((to - from) % T.len) + T.len) % T.len;
/** The nearest yellow flag a driver at this place is coming up to, or null. */
export function flagFor(s, at, far = LOOK) { let best = null, d = far; for (const q of s.spots ?? []) { const g = ahead(s.track, at, q.at); if (g < d) { d = g; best = q; } } return best; }
/** The yellow flag on a player's own screen: not for the car it is about. */
export const local = (s, b) => { const q = s.spots?.length && !b.fin ? flagFor(s, b.at ?? 0) : null; return q && q.id !== b.id ? q : null; };
/** The words for it, with how far away it is in steps of 50 meters. */
export const warning = (s, b) => { const q = local(s, b); if (!q) return null; const m = Math.max(50, Math.round(ahead(s.track, b.at ?? 0, q.at) / 50) * 50), far = s.track.kind === 'grand' ? `${m} m` : `${Math.max(50, Math.round((m * 3.281) / 50) * 50)} feet`; return [q.n > 1 ? 'Double yellow flags' : 'Yellow flag', q.n > 1 ? `Car on fire in ${far}. Be ready to stop` : `Trouble in ${far}. Slow down`]; };
/** How fast the computers go past a yellow flag, as a share of what they could. */
export const easedBy = (s, b) => { if (!s.spots?.length) return 1; const q = flagFor(s, b.mind.p.s ?? 0, LIFT); return !q || q.id === b.id ? 1 : q.n > 1 ? 0.7 : 0.85; };
/** Damage the crew can and should mend before the car goes on. */
export const unsafe = (kind, c) => Math.max(c.f0, c.f1, c.f2, c.f3) > 0.3 || c.dent.front > (kind === 'grand' ? 0.5 : 0.6) || (kind !== 'grand' && c.dent.engine > 0.45);

/** full(b): brings out the safety car or the caution. tell(text, color): to all players. */
export function steward(s, dt, { full, tell }) {
  const T = s.track, on = s.rules && (s.flag === 'green' || s.flag === 'quali'), grand = T.kind === 'grand', list = [];
  if (!on) { if (s.spots?.length) s.spots = []; if (s.caution) for (const b of s.birds) if (b.dead) b.mind.seen = true; return; }
  for (const b of s.birds) {
    const M = b.mind, c = M.c; if (b.gone || (b.pit && !b.dead)) { M.still = 0; b.orange = false; continue; } const at = M.p.s ?? 0, i = M.p.i ?? 0, v = Math.hypot(c.vx, c.vy);
    if (b.dead) {
      M.fire = (M.fire ?? 0) + dt; if (M.fire < 0.7) continue;   // a second pair of eyes takes a moment
      if (!b.pit) list.push({ at: Math.round(at), id: b.id, n: 2 });
      if (!M.seen) { M.seen = true; if (s.flag === 'green' && !s.checkered && !b.pit && !(grand && s.white)) { full(b); if (s.caution || s.checkered) { s.spots = []; return; } if (!(s.vsc > 0)) tell(`Double yellow flags. ${b.name} is on fire`, '#ffd21f'); } else if (!b.pit) tell(`Double yellow flags. ${b.name} is on fire`, '#ffd21f'); }
      continue;
    }
    // Stopped or turned round where others come by. The first seconds after a start do not count: there everybody is slow.
    const turned = Math.cos(b.psi - T.H[i]) < 0.35, slow = !b.fin && !b.job && (s.since ?? 9) > 6 && s.flag === 'green' && Math.abs(M.p.d ?? 0) < T.hw[i] + 8 && (v < 6 || (turned && v > 2)); M.still = slow ? (M.still ?? 0) + dt : Math.max(0, Math.min(0.9, M.still ?? 0) - dt); if (M.still > 0.5) list.push({ at: Math.round(at), id: b.id, n: 1 });
    // Black and orange: something on the car is a danger to others. Shown for a while, and again only after it was mended.
    if (!b.fin && s.flag === 'green' && unsafe(T.kind, c)) { M.orange = (M.orange ?? 0) + dt; if (M.orange <= dt * 1.5 && b.human >= 0 && s.laps - b.lap > 1) s.say(b, 'Black and orange flag. Bring the car in for repairs', '#ff9a3c'); } else M.orange = 0;
    const show = M.orange > 0 && M.orange < 8 && s.laps - b.lap > 1; if (!!b.orange !== show) b.orange = show;
  }
  const was = s.spots ?? []; if (list.length !== was.length || list.some((q, k) => q.id !== was[k].id || q.n !== was[k].n || Math.abs(q.at - was[k].at) > 12)) s.spots = list;
}
/** Beside the road, never on it: behind the wall, or six meters out where the wall is far away. On ovals outside, elsewhere across from the pits. */
const outside = (T, s) => { const side = T.oval ? 1 : -(T.pit.side || 1), w = along(T, T.hw, s), [lo, hi] = wallsAt(T, near0(T, s)); return side > 0 ? Math.max(w + 1.2, Math.min(hi + 0.7, w + 6)) : -Math.max(w + 1.2, Math.min(-lo + 0.7, w + 6)); };
/** Under a caution, a safety car or a virtual one flags wave all around the track, about every 300 meters. */
export const allPosts = (T) => { const n = Math.max(6, Math.min(18, Math.round(T.len / 300))); return Array.from({ length: n }, (_, i) => { const at = ((i + 0.5) * T.len) / n; return { at, n: 1, d: outside(T, at) }; }); };
/** Where the marshals stand for a yellow flag: two places before it, on the outside. */
export const postsOf = (T, spots) => (spots ?? []).slice(0, 3).flatMap((q) => [160, 45].map((m) => ({ at: q.at - m, n: q.n, d: outside(T, q.at - m) }))).slice(0, 6);
