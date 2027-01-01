// What a player asks for from the pause menu: who comes on, how the side plays, a timeout, and which side they are on. Plain data in, a reason out when it cannot be, so a LAN
// player's order goes through the same checks at the host as one made at the same computer. seat: the player's number at the host (b.pilot).
import { note } from './hoops.js';
import { gradeName, regrade } from './hoopsSliders.js';
import { BOARDS, OFFENCE, OUTS, PICKS, TIGHT, locked, pilot, plansFor, takeOver, timeout } from './hoopsCoach.js';
import { playerLabel } from './sportRotation.js';

export const birdOf = (s, seat) => (seat >= 0 ? s.birds.find((b) => b.pilot === seat) : undefined);
/** The flamingo somebody brought, on the court or on the bench. */
export const ownOf = (s, seat) => [...s.birds, ...s.squad.flat()].find((p) => p.owner === seat);
/** In a career you are one flamingo on one club, and stay it. */
export const settled = (s, seat) => !!ownOf(s, seat)?.card?.grade;
/** Whom a player would get on a side: the bird they have, their own if it is out there, or whoever is closest to the ball. Nobody when friends play them all. */
export function landing(s, seat, side) {
  const b = birdOf(s, seat); if (b?.team === side) return b; const o = s.ball, L = s.birds.filter((q) => q.team === side && q.human < 0 && q.pilot < 0 && !q.out);
  return L.find((q) => q.owner === seat) ?? L.sort((p, q) => Math.hypot(p.x - o.x, p.z - o.z) - Math.hypot(q.x - o.x, q.z - o.z) || p.id - q.id)[0];
}
/** Returns an empty text when it is done, or why not. boss: the order was given at the computer that runs the match. Only there can the difficulty change, because it counts for everybody. */
export function order(s, seat, m, boss = false) {
  const b = birdOf(s, seat); if (!b || s.phase !== 'play' || s.over) return 'Not right now'; if (!m || typeof m !== 'object') return 'Not right now'; const C = s.coach[b.team], v = m.v;
  if (m.k === 'sub') {
    if (!s.birds.some((q) => q.team === b.team && q.who === m.out)) return 'Already off the court'; if (v === -1) { delete C.subs[m.out]; return ''; } const p = s.squad[b.team].find((q) => q.who === v); if (!p) return 'Already on the court'; if (p.fouls >= OUTS) return 'Fouled out';
    for (const k of Object.keys(C.subs)) if (C.subs[k] === v) delete C.subs[k]; C.subs[m.out] = v; return '';
  }
  if (m.k === 'off' || m.k === 'def') { if (!plansFor(s, m.k === 'off').includes(v)) return 'Not right now'; C[m.k] = v; return ''; }
  if (m.k === 'level') { if (!boss) return 'Whoever hosts the match sets the difficulty'; if (!v || typeof v !== 'object') return 'Not right now'; const N = regrade(s, v); s.news = { text: `Difficulty: ${gradeName(N)}`, team: b.team, until: s.time + 3 }; return ''; }
  if (m.k === 'boards' || m.k === 'tight' || m.k === 'pnr') { if (!Number.isInteger(v) || !{ boards: BOARDS, tight: TIGHT, pnr: PICKS }[m.k][v]) return 'Not right now'; C[m.k] = v; return ''; }
  if (m.k === 'rest') { if (s.wantRest === b.team) return ''; const why = restWhy(s, b); return why || (timeout(s, b.team) ? '' : 'Not right now'); }
  if (m.k === 'side') {
    if (v !== 0 && v !== 1) return 'Not right now'; if (settled(s, seat)) return 'In a career you play your own flamingo'; if (!landing(s, seat, v)) return 'Friends play every flamingo on that side';
    s.shifts = s.shifts.filter((q) => q.seat !== seat); if (v !== b.team || !!m.lock !== locked(b)) s.shifts.push({ seat, side: v, lock: !!m.lock }); return '';
  }
  return 'Not right now';
}
/** Why there can be no timeout now, or an empty text. */
export const restWhy = (s, b) => (s.pause > 0 ? 'Play has stopped already' : s.coach[b.team].left <= 0 ? 'No timeouts left' : s.side !== b.team ? 'You need the ball for a timeout' : s.free || s.tip || s.ball.mode === 'shot' || s.birds.some((q) => q.aim || q.slam) ? 'Not right now' : '');

/** Players who asked for another side get it as soon as nothing hangs in the air for them. */
export function moveSeats(s) { if (s.shifts.length) s.shifts = s.shifts.filter((m) => !shift(s, m)); }
function shift(s, m) {
  let b = birdOf(s, m.seat); if (!b) return true; if (b.aim || b.slam || !b.grounded || s.tip?.ids.includes(b.id) || s.free?.by === b.id || (s.ball.mode === 'pass' && s.ball.to === b.id)) return false;
  if (m.side !== b.team) {
    const to = landing(s, m.seat, m.side); if (!to) return true; const all = [...s.birds.filter((q) => q.team === m.side), ...s.squad[m.side]], first = new Set(s.birds.filter((q) => q.team === m.side).map((q) => q.id)), own = ownOf(s, m.seat);
    // the result counts for the side you finish on, so a bird from its first line-up carries your name now
    const p = [to, ...all].find((q) => first.has(q.who) && !(q.owner >= 0)); if (p) { if (own) own.owner = -1; p.owner = m.seat; }
    takeOver(s, b, to); for (const q of s.boards) if (q.by === m.seat) { q.t = 0; q.team = m.side; } s.news = { text: `${playerLabel(to)} now plays for the ${s.clubs[m.side].name}`, team: m.side, until: s.time + 3 }; b = to;
  }
  for (const q of s.birds) if (q.lock === m.seat) q.lock = -1; if (m.lock) { const q = s.birds.find((x) => x.owner === m.seat && x.team === b.team && !x.out); if (q && q !== b && pilot(s, b, q)) b = q; b.lock = m.seat; }
  note(b, 'You', '#ffd21f'); b.grade.t = 2; return true;
}

/** One line for every way to play, for the lists in the pause menu. */
export const NOTES = {
  off: ['Everybody reads the game: cuts, screens and passes', 'Wide apart, room to drive and shoot', 'The ball goes to a big bird near the hoop', 'Up the court before they are set', 'Use the clock and wait for a good shot'],
  def: ['Everybody guards their own bird', 'Two up front, three near the hoop', 'All over the court, tiring for both sides', 'Stay close to the hoop, leave long shots', 'Stay close to shooters, leave the lane', 'Trade birds whenever they cross', 'Get between your bird and the ball', 'Three up front against long shots', 'A long line down the middle', 'One bird follows their best scorer', 'One up front, strong on the wings'],
  pnr: ['Your coach reads who is in it, and changes what keeps failing', 'The big bird waits in the lane, the other one chases over the top', 'Trade birds at the screen. Watch for a small bird on a big one', 'The big bird jumps out for a moment, then runs back', 'Two on the ball. Somebody else is open for a moment', 'Keep them on the side, away from the middle'],
  boards: ['More rebounds under their hoop', 'Safe against fast breaks'], tight: ['The usual distance', 'Close, harder to shoot, easier to pass by', 'Further off, harder to pass by, easier to shoot'],
};
