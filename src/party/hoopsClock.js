// The last five seconds, for the ears: one beep a second for the quarter, and another sound for the shot clock. Every computer works it out from the clocks it shows.
export const LAST = 5;
/** was: what this gave back a moment ago. Returns { now, say }: say is what to play, 'quarter' or 'shot', once for every second that begins. A clock that stands still or starts again says nothing. */
export function countdown(s, was = null) {
  const live = s.phase === 'play' && !s.over && !(s.pause > 0) && !s.show, sec = (t) => (t > 0 ? Math.ceil(t - 1e-6) : 0), now = { clock: s.clock, shot: s.shot, period: s.period }, say = []; if (!live || !was || was.period !== s.period) return { now, say };
  const hit = (k) => now[k] < was[k] && was[k] - now[k] < 1.5 && sec(now[k]) > 0 && sec(now[k]) <= LAST && sec(was[k]) > sec(now[k]);
  if (hit('clock')) say.push('quarter'); if (hit('shot') && s.side >= 0 && !s.free && s.shot < s.clock) say.push('shot');   // with less time in the quarter than on the shot clock, only the quarter counts
  return { now, say };
}
