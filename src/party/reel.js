// Films in the middle of a game, as far as the rules know them: play stands still for a few seconds, any fresh press ends it, and it is the same on every computer. What there is to see is up to director.js.
//   s.films: films are wanted at all. s.cine: the one that is on, or about to be, { k: open | big, wait, left, span, who, title, sub, color, from, to, rate }.
/** Seconds of the opening, and how long a close look at the hero lasts after a replay. */
export const OPEN = 5.4, HERO = 1.5;
/** Openings of their own, or none at all. */
const OWN = new Set(['hoops', 'golf', 'decathlon', 'royale', 'hang', 'resort']);
/** How many big moments a game may stop for, and how far apart they have to be. The last seconds of a close game are left alone. */
const MOST = { flamingoal: 5, tennis: 6, baseball: 5, flootball: 7, soccer: 6 }, APART = 9;
const pressed = (inputs) => inputs.some((p) => p && (p.jump || p.circle || p.taps?.length || p.phone?.do === 'buzz'));

export function startReel(s) {
  s.films = !!s.films; s.cine = null; if (!s.films) return; s.cines = MOST[s.id] ?? 0; s.cineAt = -99; s.cineHeld = true;
  if (!s.film && !s.game.motor && !OWN.has(s.id) && s.birds.length) { const S = s.saga && !s.saga.quiet ? s.saga.before.secs + 2 : 0, span = S || OPEN;   /* somebody you know has something to say: their scene takes the place of the introductions */ s.cine = { k: 'open', wait: 0, left: span, span, who: -1, title: '', sub: '', color: '' }; }
}
/** Something worth seeing again has just happened to bird b. pre, post: seconds to show from before and after now. wait: how long play goes on first. rate: how slow. */
export function cue(s, b, title, { sub = '', pre = 1.5, post = 0.6, wait = 0.8, rate = 0.55, color = b?.color ?? '#ffd21f' } = {}) {
  if (!s.films || !b || s.cine || s.phase !== 'play' || s.cines <= 0 || s.time - s.cineAt < APART) return false; s.cines--; s.cineAt = s.time; const span = (pre + post) / rate + HERO;
  s.cine = { k: 'big', wait: Math.max(wait, post), left: span, span, who: b.id, title, sub, color, from: s.time - pre, to: s.time + post, rate }; return true;
}
/** Once a step, before anything else. True: play stands still. */
export function reel(s, inputs, dt) {
  const on = pressed(inputs), fresh = on && !s.cineHeld; s.cineHeld = on; if (s.phase === 'done') { s.cine = null; s.endT = (s.endT ?? 0) + dt; if (fresh && s.endT > 1) s.endSkip = true; return false; }
  const c = s.cine; if (!c) return false; if (c.wait > 0) { c.wait -= dt; return false; } c.left -= dt; if (fresh && c.span - c.left > 0.35) c.left = 0; if (c.left > 0) return true;
  s.cine = null; for (const b of s.birds) if (b.human >= 0) b.held.jump = b.held.dash = true;   // the press that ended the film is not a jump
  return true;
}
/** A film is on the screen right now. */
export const reeling = (s) => !!s.cine && s.cine.wait <= 0 && s.phase !== 'done';
