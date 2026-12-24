// The coach's board of Flamingsketball: who comes off, who comes on, and the timeout, for every player and every kind of controller. It lives inside the match,
// so it works the same with four players at one screen and with players at other computers. Nothing here pauses anybody: in the middle of play it is a small list
// worked with the D-pad, and in a timeout everybody gets a board and play goes on when all of them are ready.
import { hands, settle } from './hoopsMoves.js';
import { OUTS, setPlan, timeout } from './hoopsCoach.js';

export const OPEN = 5, WAIT = 25;
/** The boards that are up. by: the player, by the number the host gave them. row 0 is the timeout, then one row for every bird on the court. */
export const boardOf = (s, b) => (b.pilot >= 0 ? s.boards.find((q) => q.by === b.pilot && q.t > 0) : undefined);
export const rowsOf = (s, t) => s.birds.filter((b) => b.team === t).sort((a, b) => a.id - b.id);
/** Who comes on for a bird at the next whistle, or nobody. */
export const nextFor = (s, b) => s.squad[b.team].find((p) => p.who === s.coach[b.team].subs[b.who]) ?? null;
const tell = (s, b, text) => { s.news = { text, team: b.team, until: s.time + 1.8 }; };

export function openBoard(s, b, t = OPEN) {
  let Q = s.boards.find((q) => q.by === b.pilot); if (!Q) s.boards.push((Q = { by: b.pilot, team: b.team, row: 0, t: 0, ready: false, stick: 0 })); if (!(Q.t > 0)) { const L = rowsOf(s, b.team), tired = [...L].sort((p, q) => p.energy - q.energy)[0]; Q.row = s.squad[b.team].length ? 1 + L.indexOf(tired) : 0; Q.ready = false; } Q.team = b.team; Q.t = t; return Q;
}
/** One press on the board. dy: down or up a row. dx: another choice on this row. */
export function press(s, b, Q, dx, dy) {
  const L = rowsOf(s, b.team), n = L.length + 3; if (dy) Q.row = (Q.row + dy + n) % n; if (!dx) return;
  if (Q.row === 0) { if (s.pause > 0) return; const ours = s.side === b.team; if (!ours) return tell(s, b, 'You need the ball for a timeout'); if (s.wantRest === b.team) return; if (s.coach[b.team].left <= 0) return tell(s, b, 'No timeouts left'); if (timeout(s, b.team)) { tell(s, b, 'Timeout called'); Q.t = 0; } else tell(s, b, 'Not right now'); return; }
  if (Q.row > L.length) return setPlan(s, b, Q.row === L.length + 1, dx);
  const out = L[Q.row - 1], C = s.coach[b.team], taken = new Set(Object.entries(C.subs).filter(([k]) => +k !== out.who).map(([, v]) => v)), pool = [-1, ...s.squad[b.team].filter((p) => p.fouls < OUTS && !taken.has(p.who)).map((p) => p.who)]; if (pool.length < 2) return tell(s, b, 'Nobody else on the bench');
  const now = Math.max(0, pool.indexOf(C.subs[out.who] ?? -1)), to = pool[(now + dx + pool.length) % pool.length]; if (to < 0) delete C.subs[out.who]; else C.subs[out.who] = to;
}
/** In the middle of play. Returns true while the D-pad belongs to the board. */
export function liveBoard(s, b, E, P) {
  const Q = boardOf(s, b); if (!Q) { if (E.bench.hit) openBoard(s, b); return false; } const dy = E.bench.hit ? 1 : E.du.hit ? -1 : 0, dx = E.tight.hit ? 1 : E.plan.hit && !b.inp?.keys ? -1 : 0; if (dx || dy) { Q.t = OPEN; press(s, b, Q, dx, dy); for (const k of ['bench', 'du', 'tight', 'plan']) if (E[k].on) P.used[k] = true; } return true;
}
/** Everybody who plays gets a board in a timeout. */
export function gather(s) { for (const b of s.birds) if (b.human >= 0) { const Q = openBoard(s, b, WAIT); Q.ready = false; } }
export const waiting = (s) => s.boards.some((q) => q.t > 0);
/** While play is stopped: D-pad, left stick or walking keys, and one button to say you are ready. */
export function restBoard(s, dt) {
  let up = 0, ready = 0;
  for (const b of s.birds) {
    if (b.human < 0) continue; const p = b.inp ?? {}, H = hands(s, b); let Q = boardOf(s, b), fresh = false; const k = !!p.keys, dy = p.bench || (p.my ?? 0) < -0.6 ? 1 : p.du || (p.my ?? 0) > 0.6 ? -1 : 0, dx = (!k && p.tight) || (p.mx ?? 0) > 0.6 ? 1 : (!k && p.plan) || (p.mx ?? 0) < -0.6 ? -1 : 0, go = !!(k ? p.shoot : p.pass), was = H.rest ?? { d: 1, go: 1 }; H.rest = { d: dx || dy ? 1 : 0, go: go ? 1 : 0 };
    if (!Q && p.bench && !was.d) { Q = openBoard(s, b, WAIT); s.pause = Math.max(s.pause, WAIT); fresh = true; } if (!Q) continue; up++; if (!fresh && !was.d && (dx || dy)) { Q.ready = false; press(s, b, Q, dy ? 0 : dx, dy); } if (go && !was.go) Q.ready = !Q.ready; if (Q.ready) ready++;
  }
  if (up && ready === up) s.pause = Math.min(s.pause, 0.5);
}
/** Play goes on. Whatever is still held down does not count as a press. */
export function closeBoards(s) { for (const q of s.boards) q.t = 0; for (const b of s.birds) if (b.human >= 0) { settle(s, b, b.inp ?? {}); delete hands(s, b).rest; } }
