// The feel of a match: short bursts that run out, a full read on every shot, a cue for the perfect jump at a rebound, a takeover you start yourself, and shots that have to be timed on the hard levels. Plain rules, no screen.
//   b.pop: bursts left, 0 to POPS   b.due: [kind, when] of a takeover that waits   b.read: { t, word, cover, tempo, good }: how the last shot went
import { clamp } from '../core/math.js';
import { boards, landing } from './hoopsBody.js';
import { edge } from './hoopsCoach.js';
import { note } from './hoops.js';

const hyp = Math.hypot;
/** Three explosive moves a possession. They come back when the ball changes sides, and one by one for whoever lies low. */
export const POPS = 3, BACK = 5;
export const popStep = (s, dt) => { if (s.popSide !== s.side) { if (s.side >= 0) { for (const b of s.birds) b.pop = POPS; s.popSide = s.side; } } else for (const b of s.birds) if ((b.pop ?? POPS) < POPS && b.deke <= 0) b.pop = Math.min(POPS, (b.pop ?? POPS) + (dt / BACK) * edge(s, b, 'pops')); };
/** Takes one. Returns what is left of the move: all of it, or a tired half. */
export function spend(s, b) { const have = b.pop ?? POPS; if (have < 1) { if (b.human >= 0) note(b, 'No burst left', '#ff9a8a'); return 0.45; } b.pop = have - clamp(edge(s, b, 'tire') ** 0.5, 0.5, 1); return 1; }

/** In words, how far off a release was. off: seconds from the perfect moment, wide: half the green. */
export function timing(off, wide) { const a = Math.abs(off) - wide; return a <= 0 ? 'Perfect' : `${a < 0.035 ? 'Slightly ' : a > 0.1 ? 'Very ' : ''}${off < 0 ? 'early' : 'late'}`.replace(/^./, (c) => c.toUpperCase()); }
/** How often a badly timed jump shot is a sure miss, 0 to 1: nothing up to the middle of its slider, always at the end. Only for people; computers have their own way of missing. */
export const strictly = (s, b) => (b.human >= 0 && s.dials ? clamp(((s.dials.all?.strict ?? 50) - 50) / 50, 0, 1) : 0);

/** A miss is on its way down: when to jump. { u: 1 far off to 0 now, now: this is the moment }, or null when there is nothing to jump for. */
export function jumpCue(s, b) {
  const o = s.ball; if (!boards(s) || o.mode !== 'loose' || !b.grounded || b.stun > 0 || b.out) return null; const P = landing(o, 4.9), d = hyp(P.x - b.x, P.z - b.z); if (d > 5.5 || o.y < 3.6) return null;
  const easy = 0.06 * (edge(s, b, 'board') - 1); return { u: clamp((P.T - 0.12) / 0.8, 0, 1), now: P.T > 0.08 - easy && P.T < 0.3 + easy && d < 2.6 };
}

/** A full meter. On a pad it waits for a click of the right stick, for a while; everywhere else it starts by itself, as it always did. */
export const WAITS = 18;
export const byHand = (b) => b.human >= 0 && b.inp?.keys === false;
export function dueStep(s, start) { for (const b of s.birds) if (b.due && !(b.fire > 0) && (b.human < 0 || (b.inp?.take && !(b.press.take)) || s.time - b.due[1] > WAITS)) { const k = b.due[0]; b.due = null; start(b, k); } for (const b of s.birds) b.press.take = !!b.inp?.take; }
