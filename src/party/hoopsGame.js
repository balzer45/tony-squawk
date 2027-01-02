// Flamingsketball, the party game: two clubs, three or five a side, played in quarters. Tip-off, throw-ins, shot clock, fouls and free throws, lobs, takeovers and a box score.
// The ball itself is in hoops.js. s.deal is how the match was set up: { size, secs, periods, sides, clubs }.
import { tape } from './tape.js';
import { stepOf } from './pace.js';
import { idle, leave, places, roomy, seatOf, stepOut, throwPlaces } from './hoopsSpace.js';
import { partyStats } from './stats.js';
import { buildTuning } from '../sim/tuning.js';
import { PLAIN, bodyOf, cleanCourt } from './hoopsCards.js';
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { BALL, DUNK, FLOOR, FREE, G as GB, ballStep, carries, gait, handle, lose, newBall, note, readyBird, rest, scored, slamRange, SHOTS, hopeless } from './hoops.js';
import { CLUBS, OWN_ID, clash, cleanClub, rating } from './hoopsTeams.js';
import { moveSeats } from './hoopsOrders.js';
import { cutoff, faked, hands, iconMenu, pro, proButtons, send, settle, stickShot, target } from './hoopsMoves.js';
import { options, reachFor, wise } from './hoopsPass.js';
import { breathOf, calls, cleanDials, likes, quickOf, speedOf, sprintOf } from './hoopsSliders.js';
import { effort } from './hoopsHustle.js';
import { battle, bodyUp, boards, boxing, carom, crash, expect, holdOff, landing, overBack, press, round, sealed, shapeBird, wall, weight } from './hoopsBody.js';
import { after, coverPick, readPick, tradePick, useScreen } from './hoopsScreen.js';
import { feed, fetchStep, nearRef, newRefs, refGrip, refLook, refStep, refTo, signal } from './hoopsRefs.js';
import { WAIT, closeBoards, gather, restBoard, waiting } from './hoopsBoard.js';
import { ceiling } from './sportRotation.js';
import { POPS, byHand, dueStep, popStep, strictly, timing } from './hoopsFeel.js';
import { drama, temper, wow } from './hoopsDrama.js';
import { flowLead, inFlow } from './hoopsMotion.js';
import { callSet, go, lane, lead, matchUp, pickSet, running, shell, trade } from './hoopsPlays.js';
import { OUTS, badgesOf, changes, coachThink, asks, calm, edge, follow, icons, inPlay, lastBow, legs, locked, newCoach, nextBird, pilot, playStep, runPlay, shine, signUp, spotsOf, team, timeout, tire, wide } from './hoopsCoach.js';

const hyp = Math.hypot;
/** PACE: how fast birds run here, next to the other games. */
export const { HX, CX, CZ, ARC, LINE } = FLOOR, SHOT = 24, BONUS = 4, PACE = 0.94;
/** control: team (you play whoever has the ball) or bird (only your own). locks: the same choice for every bird by itself, true for locked. seats: the side of every bird. calls: full (every whistle) or street (only the plain ones). calm: nobody ever fights. bench: who else came along. dials: the sliders (hoopsSliders.js), or none for the plain game. */
export const DEAL = { size: 3, secs: 75, periods: 2, sides: 'mixed', clubs: ['stilts', 'skaters'], control: 'team', calls: 'street', bench: null, dials: null };
const other = (s, b) => s.birds.filter((q) => q.team !== b.team), own = (s, b) => s.birds.filter((q) => q.team === b.team && q !== b), flat = (b, h) => hyp(h.x - b.x, h.z - b.z);
const shout = (s, text, color, secs = 1.5) => { s.call = { text, color, until: s.time + secs }; }, bell = (rng) => rng.next() + rng.next() + rng.next() - 1.5;
const strict = (s) => s.deal.calls === 'full';
/** Good plays fill the meter they belong to, bad ones drain it. The first to run over is a takeover of that kind. */
const heat = (s, b, n, kind = 'shoot') => { if (b.fire > 0) return; const M = b.meters; M[kind] = clamp(M[kind] + n * (n > 0 ? 1.1 * edge(s, b, 'warm') : 1), -1, 1); const v = Object.values(M), top = Math.max(...v); b.heat = top > 0.05 ? top : Math.min(...v); if (top >= 1 && !b.due) { if (byHand(b)) { b.due = [kind, s.time]; note(b, 'Takeover ready!', '#ff9a3d'); b.grade.t = 1.8; s.tell(b, 'ready'); } else ignite(s, b, kind); } };
/** The takeover itself. */
const ignite = (s, b, kind) => { for (const k in b.meters) b.meters[k] = 0; b.take = b.card?.style?.take || kind; b.heat = 0; b.fire = 14; note(b, 'Takeover!', '#ff9a3d'); shout(s, `${b.name} takes over!`, '#ff9a3d'); s.tell(b, 'ready'); };
/** What the four parts of a match are called. */
export const periodName = (s) => (s.extra ? 'Overtime' : s.deal.periods === 2 ? ['1st half', '2nd half'][s.period - 1] : `Quarter ${s.period}`);

/** Where a side lines up around its own end: the first bird in the middle, the others spread behind it. */
const HOME = [[1.25, 0], [7, 6.5], [7, -6.5], [14, 9], [14, -9]];
function lineUp(s, near = 0) { [0, 1].forEach((t) => { const k = t ? 1 : -1; s.birds.filter((b) => b.team === t).forEach((b, i) => { const [x, z] = HOME[i % 5]; s.spawnAt(b, k * Math.max(x, i ? 0 : near), z, t ? -Math.PI / 2 : Math.PI / 2); b.aim = b.slam = b.screen = null; b.grab = 0; b.lift = b.outside = b.picked = b.post = false; b.mind.tip = 0.72 + bell(s.rng) * (0.34 - 0.24 * b.skill); }); }); }
/** The start of play, and of overtime: one bird from each side at center court, the ball straight up between them. Jump as it comes down. */
function tipOff(s, wait = 0) {
  lineUp(s); s.asleep = true; const by = [0, 1].map((t) => s.birds.filter((b) => b.team === t)); s.inb = null; s.side = -1; s.shot = s.long; s.tip = by[0].length && by[1].length ? { t: -wait, up: false, ids: by.map((L) => L[0].id) } : null; Object.assign(s.ball, { x: 0, y: 3, z: 0, vx: 0, vy: 0, vz: 0, by: -1, last: -1, to: -1, mode: s.tip ? 'tip' : 'loose', t: 0, pts: 0, lob: false, missed: false });
}
function tipStep(s, dt) {
  const T = s.tip, o = s.ball; T.t += dt; if (T.t < 0) return; if (!T.up) { T.up = true; o.vy = 13.5; shout(s, 'Tip-off! Jump for it', '#ffd21f', 1.2); tape(s, 'tip'); s.mark('call', 0, 3, 0, { sound: 'whistle' }); } o.vy -= GB * dt; o.y += o.vy * dt; o.roll += dt * 3; if (o.vy > 0) return;
  const up = T.ids.map((i) => s.birds[i]).map((b) => ({ b, h: b.y + 4.3 * b.S.reach ** 0.3 })).filter((q) => !q.b.grounded && q.h >= o.y).sort((p, q) => q.h - p.h);
  if (up.length) { s.asleep = false; const b = up[0].b, m = own(s, b).sort((p, q) => hyp(p.x, p.z) - hyp(q.x, q.z))[0]; s.tip = null; s.arrow = 1 - b.team; Object.assign(o, { mode: 'loose', t: 0, last: b.id, vx: (m ? m.x : b.team ? 4 : -4) * 1.5, vz: (m ? m.z : 0) * 1.5, vy: 3 }); for (const i of T.ids) s.birds[i].grab = 0.7; if (!m) b.grab = 0.2; note(b, 'Won the tip!', '#7ff5c0'); s.mark('pow', 0, o.y, 0, { color: b.color, sound: 'swat' }); }
  else if (o.y < 2.4) { s.tip = null; o.mode = 'loose'; o.t = 0; }
}
/** Throwing the ball in from behind a line. (nx, nz) points onto the court. After a basket the nearest bird takes the ball out of the net, steps out and passes. After a whistle an official gets it and hands it over.
 *  Players are not the one who throws: they play the bird that gets the ball, run to get free, and the throw goes where they are heading. */
function inbound(s, team, x, z, nx, nz, made = false) {
  s.free = s.tip = null; s.asleep = true; changes(s); s.front = false; s.bring = 0; for (const C of s.coach) C.play = null;
  const b = s.birds.filter((q) => q.team === team).sort((p, q) => (p.human >= 0) - (q.human >= 0) || hyp(p.x - x, p.z - z) - hyp(q.x - x, q.z - z))[0]; if (!b) { s.ball.mode = 'loose'; return; } for (const q of s.birds) { q.aim = q.slam = q.screen = null; q.oop = q.key = 0; q.picked = q.post = false; }
  b.stun = 0; s.wonAt = -9; matchUp(s, 1 - team); Object.assign(s.ball, { by: -1, mode: 'dead', to: -1, pts: 0, t: 0, lob: false, missed: false }); s.side = team; s.shot = s.long; s.inb = { by: b.id, team, x, z, nx, nz, px: b.x, pz: b.z, vx: 0, vz: 0, t: 0, got: false, set: false, made, ref: s.refs && !made ? nearRef(s, s.ball.x, s.ball.z).id : -1, st: 'chase', t1: 0, down: {} };
  for (const q of s.birds) if (q.team === team && q !== b && q.human >= 0) { s.inb.down[q.human] = 15; note(q, 'Get open, then call for it', '#ffd21f'); q.grade.t = 2.2; }
}
function inboundStep(s, dt) {
  const I = s.inb, b = s.birds[I.by], o = s.ball, w = b.inp ?? {}, tap = !!(w.pass || w.shoot || w.bounce || w.lob), [gx, gz] = I.got || I.ref >= 0 ? [I.x, I.z] : [o.x, o.z], dx = gx - I.px, dz = gz - I.pz, d = hyp(dx, dz), v = Math.min(I.ref >= 0 ? Math.max(5.5, d / Math.max(0.2, 2.6 - I.t)) : 8.5, d * 5, d / dt); I.t += dt; b.safe = Math.max(b.safe, 0.3); b.dashT = 0;
  if (o.mode === 'dead' && !(I.ref >= 0 && I.st !== 'chase')) { o.vy -= GB * dt; o.y += o.vy * dt; if (o.y < BALL) { o.y = BALL; o.vy = o.vy < -2 ? -o.vy * 0.6 : 0; } }
  if (!I.set) {
    I.vx = d > 0.05 ? (dx / d) * v : 0; I.vz = d > 0.05 ? (dz / d) * v : 0; I.px += I.vx * dt; I.pz += I.vz * dt;
    if (I.ref >= 0) { if (d < 0.6) b.psi = Math.atan2(I.nx, I.nz); if (!fetchStep(s, I, d < 0.5 || I.t > 4, dt)) return; Object.assign(o, { by: b.id, last: b.id, mode: 'held', t: 0 }); s.tell(b, 'grab'); I.got = I.set = I.pad = true; I.t = 0; I.px = I.x; I.pz = I.z; I.vx = I.vz = 0; b.psi = Math.atan2(I.nx, I.nz); s.mark('call', I.x, 2, I.z, { sound: 'chirp' }); if (own(s, b).length) note(b, 'Pass it in', '#ffd21f'); }
    else if (!I.got && (d < 1.4 || I.t > 2.8)) { I.got = true; Object.assign(o, { by: b.id, last: b.id, mode: 'held', t: 0 }); s.tell(b, 'grab'); }
    else if (I.got && (d < 0.2 || I.t > 3.6)) { I.set = I.pad = true; I.t = 0; I.px = I.x; I.pz = I.z; I.vx = I.vz = 0; b.psi = Math.atan2(I.nx, I.nz); if (own(s, b).length) note(b, 'Pass it in', '#ffd21f'); }
  }
  if (I.got) { o.x = b.x + Math.sin(b.psi) * 0.6; o.z = b.z + Math.cos(b.psi) * 0.6; o.y = b.y + 2.6; } if (!I.set) return;
  b.outside = true; if (!own(s, b).length) { s.inb = null; b.safe = 1.4; o.t = 0; settle(s, b, w); return; }   // nobody to pass to: walk it in
  if (b.human < 0) return throwIn(s, b, dt); const hit = tap && !I.pad; I.pad = tap; if (!hit && strict(s) && I.t > 5) return fiveSeconds(s, b); if (!hit && (strict(s) || I.t < 4)) return; s.inb = null; b.trip = false; settle(s, b, w); if (hyp(w.wx ?? 0, w.wz ?? 0) < 0.3) b.psi = Math.atan2(I.nx, I.nz);
  const L = icons(s, b), i = b.icons ? ['pass', 'bounce', 'shoot', 'lob'].findIndex((k) => w[k]) : -1; if (i >= 0) hands(s, b).menu = b.icons = false; send(s, COURT, b, L[i] ?? target(s, COURT, b, w.wx ?? 0, w.wz ?? 0) ?? L[0], i >= 0 ? 'smart' : w.lob ? 'lob' : w.bounce ? 'bounce' : 'auto'); b.outside = true;
}
function fiveSeconds(s, b) { const I = s.inb; b.tov++; shout(s, 'Five seconds!', '#ff9a8a'); s.mark('call', b.x, 2, b.z, { sound: 'whistle' }); inbound(s, 1 - I.team, I.x, I.z, I.nx, I.nz); }
/** The thrower is nobody's bird. A player calls for the ball where they are running: Cross for whatever pass gets there, Circle off the floor, Triangle over the top. Square plays another friend instead, R1 and a button a certain one. */
function throwIn(s, b, dt) {
  const I = s.inb, foes = other(s, b), go1 = (m, kind) => { s.inb = null; b.trip = false; if (m.human >= 0) { hands(s, m).menu = false; settle(s, m, m.inp ?? {}); } send(s, COURT, b, m, kind); b.outside = true; }, L = own(s, b), us = L.filter((q) => q.human >= 0);
  // after a basket the line is free to run along, so the thrower shifts away from whoever stands in front
  if (I.made) { const m = us[0] ?? L[0], z = clamp(m.z * 0.6, -CZ + 2, CZ - 2), k = Math.abs(z) < 3.2 ? 3.2 * (Math.sign(I.z) || 1) : z, v = clamp((k - I.pz) * 1.6, -3.4, 3.4); I.vz = v; I.pz += v * dt; I.z = I.pz; }
  for (const q of us) { const w = q.inp ?? {}, now = (w.pass ? 1 : 0) | (w.bounce ? 2 : 0) | (w.lob ? 4 : 0) | (w.shoot ? 8 : 0), hit = now & ~(I.down[q.human] ?? 15); I.down[q.human] = now; if (!hit) continue;
    if (q.icons && !locked(q)) { const m = icons(s, q)[hit & 1 ? 0 : hit & 2 ? 1 : hit & 8 ? 2 : 3]; if (m && m !== b && m.human < 0) { I.down[q.human] = 15; hands(s, q).menu = false; pilot(s, q, m); } return; }
    if (hit & 8) { const m = !locked(q) && L.filter((n) => n.human < 0 && n.stun <= 0).sort((p, n) => (p.id > q.id ? 0 : 1) - (n.id > q.id ? 0 : 1) || p.id - n.id)[0]; if (m) { I.down[q.human] = 15; pilot(s, q, m); note(m, 'You', '#ffd21f'); } return; }
    if (I.t > 0.1) return go1(q, hit & 4 ? 'lob' : hit & 2 ? 'bounce' : 'auto'); }
  if (us.length) { if (I.t < 3.4) return; const q = us.map((m) => ({ m, w: wise(b, m, foes) })).sort((p, n) => p.w.cost - n.w.cost)[0]; if (q.w.risk < 0.25 || I.t > 4.3) go1(q.m, 'auto'); return; }
  if (I.t < 0.45 || (I.look ?? 0) > I.t) return; I.look = I.t + 0.12; const q = options(s, b, L, foes, COURT.hoops[b.team])[0]; if (q && ((q.risk < 0.2 && q.room > 1.5 - I.t * 0.3) || (I.t > 2.6 && q.risk < 0.5) || I.t > 4)) go1(q.m, q.kind);
}
/** Free throws. Everybody lines up along the key and the clock stands still; the last one is live as soon as it leaves the wing. */
function freeThrows(s, b, n, team = b.team) {
  const h = COURT.hoops[b.team], spots = {}; let k = 0; for (const q of s.birds) { q.aim = q.slam = null; q.stun = 0; q.oop = 0; if (q === b) spots[q.id] = [h.x - h.dx * LINE, 0]; }
  const foes = other(s, b), mates = own(s, b), lane = []; for (let i = 0; i < 4; i++) { if (foes[i]) lane.push(foes[i]); if (mates[i]) lane.push(mates[i]); } for (const q of lane) { const i = k++; spots[q.id] = i < 6 ? [h.x - h.dx * (0.9 + Math.floor(i / 2) * 2.6), i % 2 ? -FLOOR.KEYW - 0.9 : FLOOR.KEYW + 0.9] : [h.x - h.dx * (ARC + 1.4), (i % 2 ? -1 : 1) * 5]; }
  const at = {}; for (const q of s.birds) at[q.id] = { x: q.x, z: q.z }; const r = s.refs?.[0]; s.free = { by: b.id, left: n, of: n, t: 0, st: 'walk', spots, at, ref: r ? r.id : -1 }; s.inb = s.tip = null; for (const q of s.birds) { q.screen = null; q.picked = q.post = false; } Object.assign(s.ball, { by: b.id, last: b.id, mode: 'held', t: 0, to: -1, pts: 0, lob: false, missed: false }); s.side = team; s.shot = s.long; s.late = 0; changes(s); const P = mine(s, b.team); if (P && b.human < 0) pilot(s, P, b);
}
/** Somebody has earned a celebration. on: the bird it happened to. */
const cheer = (s, b, how, on, pts = 0) => { s.cheer = { t: s.time, by: b.id, on: on?.id ?? -1, how, pts, n: (s.cheer?.n ?? 0) + 1 }; };
const mine = (s, team) => s.birds.find((q) => q.team === team && q.human >= 0);
function freeStep(s, dt) {
  const F = s.free, b = s.birds[F.by], o = s.ball; F.t += dt; const h = COURT.hoops[b.team], r = F.ref >= 0 ? s.refs[F.ref] : null, ready = () => { F.st = 'set'; F.t = 0; F.down = true; b.mind.rel = bell(s.rng) * (0.28 - 0.18 * b.skill); note(b, F.left > 1 ? `${F.left} free throws` : 'One free throw', '#ffd21f'); };
  if (r) { refTo(r, h.x - h.dx * 1.6, 1.4, dt, F.st === 'walk' ? 14 : 6); refLook(r, b.x, b.z, dt); }
  if (F.st === 'walk') { let far = 0; for (const id in F.spots) { const p = F.at[id], [x, z] = F.spots[id], dx = x - p.x, dz = z - p.z, d = hyp(dx, dz), v = Math.min(Math.max(5.2, d / Math.max(0.15, 2.3 - F.t)), d * 5 + 0.4); far = Math.max(far, d); if (d > 0.05) { const k = Math.min(1, (v * dt) / d); p.vx = (dx / d) * v; p.vz = (dz / d) * v; p.x += dx * k; p.z += dz * k; } else p.vx = p.vz = 0; } if (r) refGrip(s, r); else { o.x = b.x; o.z = b.z; o.y = b.y + 2.6; } rest(s, dt); if (F.t > 0.9 && (far < 0.15 || F.t > 3)) { if (r) { F.st = 'feed'; F.t = 0; } else ready(); } return; }
  if (F.st === 'feed') { rest(s, dt); feed(s, r, b, clamp((F.t - 0.35) / 0.55, 0, 1)); if (F.t < 0.35) refGrip(s, r); if (F.t > 0.9) { s.tell(b, 'grab'); ready(); } return; }
  if (F.st === 'set') { const w = b.inp ?? {}, P = hands(s, b), on = !!w.shoot || (w.sy ?? 0) ** 2 + (w.sx ?? 0) ** 2 > 0.4; if (!b.aim) { rest(s, dt); o.x = b.x; o.z = b.z; o.y = b.y + 2.6; if ((on && !F.down) || F.t > 6) { b.aim = { t: 0, best: FREE, kind: 'free', wide: (1 + 0.15 * Math.min(1, b.energy / 0.6)) * edge(s, b, 'free'), stick: on && !w.shoot ? 'any' : undefined }; F.auto = !on; } F.down = on; return; } if (F.auto) b.inp = { ...w, shoot: b.aim.t < 0.5 }; else if (b.aim.stick) { P.m = hyp(w.sx ?? 0, w.sy ?? 0); w.shoot = stickShot(P, b.aim); } ballStep(s, COURT, dt); if (!b.aim) { F.st = 'fly'; F.t = 0; F.left--; b.fta++; if (!F.left && !F.tech) { s.free = null; s.asleep = true; } } return; }
  for (const q of s.birds) q.grab = Math.max(q.grab, 0.2); ballStep(s, COURT, dt); if ((o.mode === 'net' && o.t > 0.5) || (o.mode === 'loose' && F.t > 1.5) || F.t > 3) { if (!F.left) { const left = F.tech, k = b.id % 2 ? 1 : -1; s.free = null; s.asleep = true; Object.assign(o, { pts: 0, missed: false }); inbound(s, b.team, h.x - h.dx * 14, k * (CZ + 0.9), 0, -k); s.shot = left; return; } Object.assign(o, { by: b.id, last: b.id, mode: 'held', t: 0, pts: 0, missed: false }); s.side = b.team; F.st = r ? 'feed' : 'set'; F.t = 0; F.down = true; b.mind.rel = bell(s.rng) * (0.28 - 0.18 * b.skill); }
}
/** The game clock sleeps from the whistle, or the last free throw, until somebody standing on the court has the ball in their wings or gets a feather to it. Whoever throws in stands off the court. */
const onCourt = (b) => !b.outside && Math.abs(b.x) < CX && Math.abs(b.z) < CZ;
/** Birds stay on the court, except while throwing in. Nobody crowds a tip-off or a throw-in. */
function fence(s, b) {
  const I = s.inb, T = s.tip, F = s.free; b.ghost = I?.by === b.id; if (F) { const p = F.at[b.id]; b.vx = b.vz = 0; if (F.st === 'walk' && p) { b.x = p.x; b.z = p.z; b.vx = p.vx ?? 0; b.vz = p.vz ?? 0; } else if (F.spots[b.id]) [b.x, b.z] = F.spots[b.id]; return; } if (I?.by === b.id) { b.x = I.px; b.z = I.pz; b.vx = I.vx; b.vz = I.vz; return; }
  if (T) { const k = T.ids.indexOf(b.id), d = hyp(b.x, b.z); if (k >= 0) { b.x = k ? 1.25 : -1.25; b.z = b.vx = b.vz = 0; return; } if (d < 3.4) { b.x *= 3.4 / (d || 1); b.z *= 3.4 / (d || 1); } }
  if (b.screen) { b.x = b.screen.x; b.z = b.screen.z; b.vx = b.vz = 0; }
  if (I && b.team !== I.team) { const dx = b.x - I.x, dz = b.z - I.z, d = hyp(dx, dz) || 1; if (d < 4) { b.x = I.x + (dx / d) * 4; b.z = I.z + (dz / d) * 4; } }
  const ox = Math.abs(b.x) - (CX - 0.6), oz = Math.abs(b.z) - (CZ - 0.6), most = b.outside ? 0.11 : 9; if (ox <= 0 && oz <= 0) { b.outside = false; return; }   // back over the line after a throw-in, without a jolt
  if (ox > 0) { b.x -= Math.sign(b.x) * Math.min(ox, most); if (!b.outside) b.vx *= -0.3; } if (oz > 0) { b.z -= Math.sign(b.z) * Math.min(oz, most); if (!b.outside) b.vz *= -0.3; }
}
/** The ball crossed a line: the other side throws it in from there. */
function outOfPlay(s) {
  const o = s.ball, ax = Math.abs(o.x) - CX, az = Math.abs(o.z) - CZ, by = s.birds[o.last], team = by ? 1 - by.team : s.arrow; const keep = by && s.side !== by.team ? Math.max(5, s.shot) : 0; shout(s, by ? `Out of bounds off ${by.name}` : 'Out of bounds', '#ffe9a8', 1.3); signal(s, nearRef(s, o.x, o.z)?.id, 'out'); s.mark('call', o.x, 1, o.z, { sound: 'whistle' }); if (by && s.side === by.team && !o.missed) by.tov++;
  if (ax > az) inbound(s, team, Math.sign(o.x) * (CX + 0.95), (o.z >= 0 ? 1 : -1) * Math.max(3.4, Math.min(CZ - 1, Math.abs(o.z))), -Math.sign(o.x), 0); else inbound(s, team, clamp(o.x, -CX + 2, CX - 2), Math.sign(o.z) * (CZ + 0.9), 0, -Math.sign(o.z)); if (keep) s.shot = keep;   // knocked out by the defence, after a block for one: same side, same shot clock
}
export const COURT = {
  hoops: [{ x: HX, z: 0, dx: 1, dz: 0 }, { x: -HX, z: 0, dx: -1, dz: 0 }], arc: ARC, hoop: (s, b) => b.team, foes: other, mates: own, calls: true, strict: strictly, /** A player's shot has left the wing: everything there is to know about it. */ read(s, b, A, off, wide, c, clean, near) { const h = COURT.hoops[b.team]; s.ball.lit = A.kind === 'free' ? ['free'] : [...asks(s, b, A.kind, h), ...(c > 0.12 ? ['cover', near ? 'contact' : 'tall'] : []), ...(A.kind === 'jumper' ? ['quick'] : [])]; if (b.human < 0) return; b.read = { t: s.time, word: timing(off, wide), cover: Math.round(100 * c), tempo: A.tempo ?? '', good: clean }; if (clean && A.kind !== 'free') s.mark('green', s.ball.x, s.ball.y, s.ball.z, { by: b.id, color: '#4fe07f', sound: 'green' }); }, often: (s, kind) => calls(s, kind === 'reach' ? 'fReach' : 'fShot'), pro: (s, b, inp) => pro(s, COURT, b, inp), edge, team, icons, nextBird, locked, pilot(s, b, m) { return pilot(s, b, m); }, wide: (s, b, kind) => wide(s, b, kind, COURT.hoops[b.team]), faked: (s, b, A) => faked(s, COURT, b, A), style(s, b) { heat(s, b, 0.05, 'play'); },
  /** Touching a shot on its way down counts as if it had gone in. */
  tend(s, o) { const b = s.birds[o.last], h = COURT.hoops[o.hoop]; if (!strict(s) || !b || hyp(o.x - h.x, o.z - h.z) > 2.4) return false; const f = other(s, b).find((q) => !q.grounded && q.y > 0.5 && hyp(q.x - o.x, q.z - o.z) < 1.2 && o.y < q.y + 4.6 * q.S.reach ** 0.3); if (!f) return false; note(f, 'Goaltending', '#ff9a8a'); s.mark('call', o.x, 3, o.z, { sound: 'whistle' }); o.x = h.x; o.z = h.z; scored(s, COURT, o.pts, 'tend'); shout(s, 'Goaltending! It counts', '#ffe9a8', 1.8); return true; },
  calm, carom, held: (s, b) => (sealed(s, b) ? 1.45 : s.ball.last >= 0 && s.birds[s.ball.last].team === b.team && b.human < 0 ? 1.18 : 1), /** Several wings around a rebound. */
  battle(s, L) { const b = battle(s, COURT, L); if (!b) return null; if (strict(s) && overBack(s, COURT, b)) return null; return b; },
  /** Stopping the clock on purpose. */
  hack(s, b, v) { COURT.foul(s, b, v, 'hack'); },
  /** Off a shot the ball stays in play a little longer, so a rebound is worth chasing to the line. */
  keep(o, s) { const m = o.missed ? 0.9 : 0.35; if (o.mode === 'loose' && (Math.abs(o.x) > CX + m || Math.abs(o.z) > CZ + m)) s.out = true; for (const [p, v, e] of [['x', 'vx', CX + 1.6], ['z', 'vz', CZ + 1.6]]) if (Math.abs(o[p]) > e) { o[p] = Math.sign(o[p]) * e; if (o[p] * o[v] > 0) o[v] *= -0.4; } },
  shot(s, b, pts) { if (pts === 1) return; b.fga++; if (pts === 3) b.tpa++; }, broke(s, b, f, down) { shine(s, b, ['break', 'burst']); if (!down) return heat(s, b, 0.08, 'play'); cheer(s, b, 'broke', f); s.floored = { t: s.time, by: b.id, on: f.id }; s.broken = (s.broken ?? 0) + 1; shout(s, `${b.name} drops ${f.name}!`, b.color, 1.8); tape(s, 'drop', { b: b.id }); heat(s, b, 0.3, 'play'); s.mark('roar', b.x, 0, b.z, { sound: 'ooh' }); s.reel = { t: s.time, by: b.id, rate: 4.5 }; },
  poked(s, f, v) { heat(s, f, 0.08, 'guard'); s.asleep = false; },
  got(s, b, was) {
    const o = s.ball, K0 = o.poke; o.poke = null; if (K0 && s.time - K0.t < 5 && s.birds[K0.by].team === b.team && s.birds[K0.from].team !== b.team) { const f = s.birds[K0.by], v = s.birds[K0.from]; f.stl++; v.tov++; shine(s, f, ['steal']); heat(s, f, 0.2, 'guard'); heat(s, v, -0.12, 'play'); tape(s, 'steal', { b: f.id }); }
    const from = s.birds[was.last]; if (o.missed) { b.reb++; shine(s, b, ['board', ...(b.box ? ['seal'] : []), ...(o.taps ? ['again'] : [])]); heat(s, b, 0.16, 'board'); if (from && from.team === b.team && from !== b) { s.shot = Math.max(s.shot, s.long * 0.6); tape(s, 'board', { b: b.id }); } } else if (was.mode === 'pass' && from && from.team !== b.team) { b.stl++; from.tov++; shine(s, b, ['pick']); heat(s, b, 0.2, 'guard'); heat(s, from, -0.12, 'play'); note(b, 'Picked off!', '#7ff5c0'); tape(s, 'steal', { b: b.id }); s.picks = (s.picks ?? 0) + 1; }
    o.from = was.mode === 'pass' && from && from.team === b.team ? from.id : was.last === b.id && s.time - o.fromAt < 4 ? o.from : -1; if (o.from >= 0 && was.mode === 'pass') o.fromAt = s.time; o.missed = false; if (s.side !== b.team) { s.side = b.team; s.shot = s.long; s.front = false; s.bring = 0; s.wonAt = s.time; matchUp(s, 1 - b.team); coachThink(s, b.team); coachThink(s, 1 - b.team); } if (b.human < 0 && !Object.values(s.held ?? {}).some((P) => P.give?.to === b.id || P.owe?.to === b.id)) follow(s, b);
  },
  tip(s, b) { if (onCourt(b)) s.asleep = false; note(b, 'Tipped!', '#7ff5c0'); s.mark('pow', s.ball.x, s.ball.y, s.ball.z, { color: b.color, sound: 'swat' }); heat(s, b, 0.08, 'guard'); s.tips = (s.tips ?? 0) + 1; }, miss(s, b) { s.ball.missed = true; s.shot = s.long; if (b) { heat(s, b, -0.1, 'shoot'); tape(s, 'miss', { b: b.id }); } }, stole(s, b, v) { cheer(s, b, 'steal', v); tape(s, 'steal', { b: b.id }); b.stl++; v.tov++; shine(s, b, ['steal']); heat(s, b, 0.24, 'guard'); heat(s, v, -0.12, 'play'); }, block(s, f, b) { cheer(s, f, 'block', b); s.ball.missed = true; tape(s, 'block', { b: f.id }); shout(s, `Blocked by ${f.name}!`, f.color); f.blocks++; shine(s, f, ['block', 'chase', 'rimwall']); heat(s, f, 0.28, 'guard'); heat(s, b, -0.08, 'finish'); },
  /** kind: reach (went for the ball), shot (hit the shooter), late (hit the shooter with the ball already gone), hack (on purpose), block (moved into the way too late), charge (f has the ball and ran somebody over). */
  foul(s, f, b, kind) {
    const o = s.ball; f.fouls++; if (kind !== 'charge') s.fouls[f.team]++; const out = strict(s) && f.fouls >= OUTS; shout(s, out ? `${f.name} has fouled out` : `${{ hack: 'Intentional foul', back: 'Over the back, foul', block: 'Blocking foul', charge: 'Offensive foul' }[kind] ?? 'Foul'} by ${f.name}`, '#ffe9a8', 1.6); tape(s, 'foul', { b: f.id, kind, out, n: f.fouls }); s.mark('call', b.x, 2, b.z, { sound: 'whistle' }); signal(s, nearRef(s, b.x, b.z)?.id, 'foul', 2); f.grab = f.swipe = 0.6; const three = flat(b, COURT.hoops[b.team]) > ARC && !b.slam;
    temper(s, f, b, kind); if (kind === 'late') { b.fouled = { pts: o.pts, t: s.time }; return; } if (kind === 'shot') { if (b.slam) b.fga--; b.aim = b.slam = null; return freeThrows(s, b, three ? 3 : 2); }
    if (kind === 'charge') { f.tov++; heat(s, b, 0.24, 'guard'); const k = f.z >= 0 ? 1 : -1; lose(s, f, 0, 3, 0); return inbound(s, b.team, clamp(f.x, -CX + 3, CX - 3), k * (CZ + 0.9), 0, -k); }
    if (s.fouls[f.team] >= BONUS) return freeThrows(s, b, 2); const k = b.z >= 0 ? 1 : -1; lose(s, b, 0, 3, 0); inbound(s, b.team, clamp(b.x, -CX + 3, CX - 3), k * (CZ + 0.9), 0, -k);
  },
  score(s, b, pts, how) {
    const free = how === 'free', o = s.ball, m = s.birds[o.from]; s.goals[b.team] += pts; if (pts === 3) signal(s, 1, 'good', 1.8); s.lines[b.team][s.period - 1] = (s.lines[b.team][s.period - 1] ?? 0) + pts; if (free) b.ftm++; else { b.fgm++; if (pts === 3) b.tpm++; shine(s, b, how === 'slam' ? ['dunk'] : how === 'oop' ? ['dunk', 'air'] : o.lit ?? []); const close = ['slam', 'oop', 'layup', 'euro', 'scoop', 'reverse', 'through', 'floater', 'hook'].includes(how); heat(s, b, how === 'slam' || how === 'oop' ? 0.34 : pts === 3 ? 0.32 : 0.24, close ? 'finish' : 'shoot'); }
    let helped = false; if (!free && m && m !== b && m.team === b.team && s.time - o.fromAt < 2) { m.ast++; helped = true; shine(s, m, ['dime', 'pass', 'thread', ...(o.hardly ?? [])]); heat(s, m, 0.2, 'play'); note(m, 'Assist', '#7ff5c0'); } o.from = -1;
    if (!s.run || s.run.team !== b.team) s.run = { team: b.team, pts: 0 }; s.run.pts += pts; if (s.run.pts >= 8 && !mine(s, 1 - b.team) && s.coach[1 - b.team].left > 0 && s.clock > 5) { s.run.pts = 0; s.wantRest = 1 - b.team; s.coach[1 - b.team].left--; }
    s.side = -1; s.shot = s.long; s.madeAt = s.time; for (const q of s.birds) { q.score = s.goals[q.team]; if (q.team === b.team && !free) s.tell(q, 'lap', {}); q.plus += q.team === b.team ? pts : -pts; } if (free) { tape(s, 'free', { b: b.id }); return; } cheer(s, b, how === 'slam' || how === 'oop' ? 'slam' : pts === 3 ? 'three' : 'near', other(s, b).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0], pts); s.mark('roar', b.x, 0, b.z, { sound: 'roar', big: how === 'slam' || how === 'oop' || pts === 3 });
    const last = s.clock <= 0; shout(s, last ? 'At the buzzer!' : how === 'oop' ? 'Alley-oop!' : how === 'slam' ? (b.over ? 'Posterized!' : ['Slam dunk!', 'Throws it down!', 'With authority!'][b.fgm % 3]) : pts === 3 ? (b.streak >= 3 ? `${b.name} cannot miss!` : ['From downtown!', 'Splash! Three!', 'Three!'][b.tpm % 3]) : how === 'hook' ? 'Hook shot!' : how === 'floater' ? 'Floats it in' : how === 'postfade' || how === 'fade' ? 'Fading away!' : how === 'euro' ? 'Euro step, and in!' : ['layup', 'scoop', 'reverse', 'through'].includes(how) ? (helped ? 'Lovely pass, easy two' : 'Lays it in') : b.streak >= 3 ? `${b.name} is on fire!` : 'Good!', b.streak >= 3 ? '#ff9a3d' : b.color, 1.6); s.reel = { t: s.time, by: b.id, rate: (how === 'oop' ? 5 : how === 'slam' ? 4 : pts === 3 ? 3 : 1) + (last ? 5 : 0) + b.streak * 0.2 }; tape(s, 'make', { b: b.id, who: b.who ?? b.id, how, pts, last, over: !!b.over, help: helped ? m.id : -1, streak: b.streak, run: s.run.pts, total: (b.fgm - b.tpm) * 2 + b.tpm * 3 + b.ftm }); wow(s, b, s.birds[s.cheer.on], pts, how);
  },
};
/** The end of a period: a short break, then on, or a last look at the board. */
function buzzer(s) {
  const level = s.goals[0] === s.goals[1]; s.mark('call', 0, 5, 0, { sound: 'buzzer' }); if (s.extra ? !level : s.period >= s.deal.periods && !level) { s.over = s.time; return; } if (s.birds.length < 2 && s.period >= s.deal.periods) { s.over = s.time; return; }
  s.pause = 6.6; for (const q of s.boards) q.t = 0; s.free = s.inb = s.tip = null; s.wantRest = -1; for (const b of s.birds) { b.aim = b.slam = b.screen = null; b.fouled = null; b.energy = Math.min(1, b.energy + 0.12); } Object.assign(s.ball, { by: -1, mode: 'dead', pts: 0, vx: 0, vz: 0, lob: false }); const was = periodName(s); tape(s, 'period', { extra: s.period >= s.deal.periods, half: s.period * 2 === s.deal.periods }); if (s.period >= s.deal.periods) { s.next = 'extra'; shout(s, 'All square! Overtime', '#ffd21f', 3); } else { s.next = 'on'; shout(s, s.deal.periods === 4 && s.period === 2 ? 'Halftime' : `End of the ${was.replace(/^Quarter (\d)/, (_, n) => ['', '1st', '2nd', '3rd'][n] + ' quarter')}`, '#ffd21f', 3); }
}
/** The clock stops, everybody breathes, and the same side brings the ball in again. */
function restNow(s) {
  const t = s.wantRest, I = s.inb, o = s.ball, H = o.by >= 0 ? s.birds[o.by] : null, k = o.z >= 0 ? 1 : -1; s.wantRest = -1; s.spot = I ? [I.team, I.x, I.z, I.nx, I.nz] : [H ? H.team : t, clamp(o.x, -CX + 3, CX - 3), k * (CZ + 0.9), 0, -k]; s.inb = null; s.pause = 5; s.next = 'rest'; for (const q of s.boards) q.t = 0; gather(s); if (waiting(s)) s.pause = mine(s, t) ? WAIT : 12; for (const b of s.birds) { b.aim = b.slam = b.screen = null; b.picked = b.post = false; b.energy = Math.min(1, b.energy + (b.team === t ? 0.16 : 0.1)); b.wind = ceiling(b); }   /* a timeout fills the tank, but no further than what is left in the legs */
  Object.assign(o, { by: -1, mode: 'dead', pts: 0, vx: 0, vz: 0, lob: false }); shout(s, `Timeout, ${s.clubs[t].nick}`, '#ffd21f', 2.4); tape(s, 'rest', { team: t }); s.mark('call', 0, 5, 0, { sound: 'whistle' });
}
function resume(s) {
  if (s.next === 'rest') { inbound(s, ...s.spot); return; }
  s.fouls = [0, 0]; s.shot = s.long; if (s.next === 'extra') { s.period++; s.extra = true; s.clock = Math.min(60, s.deal.secs); tipOff(s, 0.6); shout(s, 'Next basket wins!', '#ffd21f', 1.8); return; }
  s.period++; s.clock = s.deal.secs; lineUp(s, 3); const team = s.period === 4 ? 1 - s.arrow : s.arrow; Object.assign(s.ball, { x: 0, y: 1, z: CZ, vx: 0, vy: 0, vz: 0 }); inbound(s, team, 0, CZ + 0.9, 0, -1);
}

/** The calls that depend on where everybody stands. Returns true when play stopped. */
function whistle(s, dt) {
  const o = s.ball, H = o.by >= 0 ? s.birds[o.by] : null, end = (text, x, z) => { const b = s.birds[o.last], k = z >= 0 ? 1 : -1; b.tov++; lose(s, b, 0, 3, 0); shout(s, text, '#ff9a8a'); s.mark('call', x, 2, z, { sound: 'whistle' }); inbound(s, 1 - b.team, clamp(x, -CX + 3, CX - 3), k * (CZ + 0.9), 0, -k); return true; };
  if (!H) { if (o.mode === 'shot') for (const b of s.birds) b.key = 0; return false; } const h = COURT.hoops[H.team], up = o.x * h.dx; if (up > 0.6) { s.front = true; s.bring = 0; } else if (s.front && up < -0.5) return end('Backcourt violation', H.x, H.z); else if (!s.front && (s.bring += dt) > 9) return end('Too slow over half court', H.x, H.z);
  for (const b of s.birds) { const inside = b.team === H.team && Math.abs(b.z) < FLOOR.KEYW && b.x * h.dx > HX - FLOOR.KEYD; b.key = inside && !H.aim && !H.slam ? b.key + dt * (b === H ? 0.6 : 1) : 0; if (b.key > 2 && b.key - dt <= 2 && b.human >= 0) note(b, 'Leave the paint!', '#ffd21f'); if (b.key > 3) { o.last = b.id; if (b !== H) { H.grab = 0.5; Object.assign(o, { by: -1 }); } return end(`Three seconds: ${b.name}`, b.x, b.z); } }
  // the same for the side without the ball: nobody waits in the lane without a bird to guard. One free throw, and the ball stays where it was
  for (const b of s.birds) { if (b.team === H.team || b.out) { b.idle = 0; continue; } b.idle = s.front && !H.aim && !H.slam && idle(s, b, h) ? (b.idle ?? 0) + dt : 0; if (b.idle > 2 && b.idle - dt <= 2 && b.human >= 0) note(b, 'Guard somebody or leave the paint!', '#ffd21f'); if (b.idle > 3) { for (const q of s.birds) q.idle = q.key = 0; shout(s, `Defensive three seconds: ${b.name}`, '#ff9a8a'); s.mark('call', b.x, 2, b.z, { sound: 'whistle' }); const left = Math.max(s.shot, Math.min(14, s.long)), by = s.birds.filter((q) => q.team === H.team && !q.out).sort((p, q) => (q.gift?.free ?? 1) - (p.gift?.free ?? 1) || p.id - q.id)[0]; freeThrows(s, by, 1); s.free.tech = left; return true; } } return false;
}

/** Momentum. The first step is quick, but speed has to be built: every stride adds a little less than the one before, so a bird is only really going after a second and a half.
 *  Stopping and turning take feet too, and more of them the faster it runs. A dribble move is the quick way out, and the steps after it come easier. */
const TOP = 13.5, FIRST = 27, DRIVE = 14.5;
export function heft(b, max = 1) {
  const w = b.inp ?? {}, m = hyp(w.wx ?? 0, w.wz ?? 0), v = b.speed, k = (b.guarding ? 1.25 : 1) * (b.deke > 0 ? 0.55 : b.burst > 0 ? 1.9 : 1), n = clamp((v - 2) / 9, 0, 1), halt = 0.62 - 0.24 * n; if (m < 0.1) return { push: 0.5 * k, halt };
  const along = v > 0.5 ? (w.wx * b.vx + w.wz * b.vz) / (m * v) : 1, want = 9 * b.S.speed * max * (1 + 0.42 * b.zip) * m, build = v < 2.4 ? FIRST * (b.S.accel ?? 1) : DRIVE * Math.max(0.12, 1 - v / (TOP * b.S.speed ** 0.5)), brake = 22 - 7 * n, t = v > want + 0.3 ? 0 : clamp((along - 0.45) / 0.4, 0, 1);
  return { push: ((brake + (build - brake) * t) * k) / 38, halt };
}
/** A defender's body slows the one with the ball long before they touch: down low and in front most of all. A dribble move gets half of it back. */
function body(s, b) { const w = b.inp ?? {}, m = hyp(w.wx ?? 0, w.wz ?? 0); let k = 1; if (m < 0.2) return 1; for (const f of other(s, b)) { if (f.stun > 0) continue; const dx = f.x - b.x, dz = f.z - b.z, d = hyp(dx, dz) || 0.1; if (d > 3.3) continue; const way = (dx * w.wx + dz * w.wz) / (d * m); if (way > 0.1) k -= (f.guarding ? 0.27 : 0.12) * clamp((3.3 - d) / 1.4, 0, 1) * way * (b.burst > 0 ? 0.25 : 1) / b.S.dash ** 0.3; } return clamp(k, 0.6, 1); }
/** Holding guard near the ball keeps a player's bird between it and the hoop: a gentle pull to the right spot, which gives way to the stick. A tired bird gets back to that spot more slowly, which is the whole of his defensive reaction. */
function magnet(s, dt) {
  const H = s.ball.by >= 0 ? s.birds[s.ball.by] : null; if (!H || H.slam || s.free || s.inb) return; const h = COURT.hoops[H.team], d = flat(H, h) || 1; for (const b of s.birds) {
    if (b.human < 0 || b.team === H.team || !b.guarding || b.stun > 0 || !b.grounded || b.deke > 0) continue; const q = hyp(b.x - H.x, b.z - H.z); if (q > 6 || flat(b, h) > d + 1.5) continue; const gap = clamp(q, 1.9, 3.2), x = H.x + H.vx * 0.12 + ((h.x - H.x) / d) * gap, z = H.z + H.vz * 0.12 + ((h.z - H.z) / d) * gap, tx = clamp((x - b.x) * 4, -7, 7), tz = clamp((z - b.z) * 4, -7, 7), w = b.inp ?? {}, against = (w.wx ?? 0) * tx + (w.wz ?? 0) * tz < -1.5, k = against ? 0 : (b.hands > 0 ? 1.5 : 3.4) * dt * ceiling(b); b.vx += (tx - b.vx) * k; b.vz += (tz - b.vz) * k;
  }
}
export const hoops = {
  /** How far a foot carries the bird: as far as the leg really swings at that speed, so nobody slides. */
  pace: stepOf, tread: true,
  name: 'Flamingsketball', versus: true, teams: true, blurb: 'Full-court basketball with a ball that tends to catch fire. Win the tip, let go of a shot at the top of your jump, run at the hoop to dunk, and lob one up for a friend.', keys: ['#The basics', 'move', 'sprint', 'nbaShoot', 'nbaPass', 'nbaIn', 'nbaSteal', 'nbaBlock', 'nbaSwap', '#More with the ball', 'nbaDribble', 'nbaCatch', 'nbaTake', 'nbaStick', 'nbaGather', 'nbaSlow', 'nbaQuick', 'nbaPull', 'nbaHip', 'nbaPost', 'nbaFoot', 'nbaBounce', 'nbaLob', 'nbaTricks', 'nbaIcon', '#More in defence', 'nbaGuard', 'nbaSwim', 'nbaHands', 'nbaCut', 'nbaCharge', 'nbaDouble', '#Plays and coaching', 'nbaPlay', 'nbaScreen', 'nbaRoll', 'nbaCoach', 'nbaTight', 'nbaBench', 'nbaRest', 'courtView'], sprint: { secs: 5, more: 0.42 }, helps: ['speed', 'jump', 'reach', 'steady', 'turn', 'dash', 'tank', 'recharge'], unit: 'pts',
  camera: { y: 20, z: 20, fov: 42 }, free: true, radius: 0.92, biome: 'concrete', style: 'liquid', time: 600, deal: DEAL,
  /** A match as it was set up. */
  variant(x) { const deal = { ...DEAL, ...x?.deal }; return { ...hoops, deal, time: 400 + deal.secs * deal.periods * 5, ...(deal.size > 3 ? { squad: deal.size * 2 } : {}) }; },
  input: proButtons,
  /** The camera leans after the ball and moves in when a side sets up at one end. */
  eye: (s) => { const x = clamp(s.ball.x, -HX, HX), n = Math.abs(x) / HX; return { p: [x * 0.68, 18.6 - n * 1.6, -33.4 + n * 2.6], l: [x * 0.78, 2.2, 1.2], fov: 42, rate: 2.4 }; },
  init(s) {
    const D = (s.deal = { ...DEAL, ...s.game.deal }); s.dials = D.dials ? cleanDials({ level: 'own', dials: D.dials }).dials : null; Object.assign(s, { goals: [0, 0], lines: [[], []], fouls: [0, 0], side: -1, long: D.secs >= 100 ? 24 : SHOT, call: null, madeAt: -9, extra: false, late: 0, period: 1, clock: D.secs, asleep: true, pause: 0, next: '', over: 0, free: null, out: false, arrow: 0, reel: null, cheer: null, show: null, due: null, fought: false, floored: null, calm: 12, fans: [null, null], wantRest: -1, boards: [], shifts: [], front: false, bring: 0, run: null, news: null, coach: [0, 1].map((t) => { const [off, def] = D.plans?.[t] ?? [0, 0]; return { ...newCoach(), off, def }; }), ball: newBall(0, 0) }); s.shot = s.long; const own = D.built ?? {}, known = (id) => (OWN_ID.test(id) && Object.hasOwn(own, id) ? cleanClub(own[id]) : null) ?? CLUBS[id] ?? CLUBS.stilts; s.clubs = D.clubs.map(known); if (s.clubs[0] !== s.clubs[1] && clash(...s.clubs)) s.clubs[1] = { ...s.clubs[1], color: '#eee8de', trim: s.clubs[1].color };   // away shirts, when the colours are too alike
   
    const most = Math.ceil(s.birds.length / 2), n = [0, 0], put = (b, t) => { b.team = n[t] < most ? t : 1 - t; n[b.team]++; }; s.birds.forEach((b, i) => { b.team = i % 2; }); if (D.sides === 'together' && s.birds.some((b) => b.human < 0)) { for (const b of s.birds) if (b.human >= 0) put(b, 0); for (const b of s.birds) if (b.human < 0) put(b, n[0] < most ? 0 : 1); } if (D.seats) s.birds.forEach((b, i) => { b.team = D.seats[i]; });
    s.birds.forEach((b) => { b.color = s.clubs[b.team].color; if (b.human >= 0 && !D.cards) { b.court = cleanCourt(b.court); b.S = partyStats(buildTuning(bodyOf((b.court ?? PLAIN).r))); } Object.assign(b, { fouled: null, over: false, icons: false, screen: null, planted: 0, key: 0, spinBy: 1, keep: 1, move: '', beat: 0, knock: 0, pop: POPS, due: null, read: null }); readyBird(b); const R = rating(b); b.ovr = R.n; b.type = R.type; b.badges = badgesOf(R.type, R.n); b.spots = spotsOf(makeRng(`${s.seed}/spots/${b.id}`), R.type); }); s.refs = D.calls === 'full' ? newRefs() : null; signUp(s); s.birds.forEach(shapeBird); s.birds.forEach((b, i) => { if (b.pilot >= 0 && (D.locks?.[i] ?? D.control === 'bird')) b.lock = b.pilot; }); s.callers = Object.fromEntries(s.birds.filter((b) => b.pilot >= 0).map((b) => [b.pilot, b.name])); tipOff(s);
  },
  floor: () => 0, walls: fence,
  feel(s, b) {
    if (s.show) return { max: 0, jump: false, dash: false, run: false, face: b.psi };
    if (s.pause > 0) return { max: 0.35, jump: false, dash: false, run: false }; if (s.free) { const h = COURT.hoops[s.birds[s.free.by].team]; const p = s.free.at?.[b.id], walks = s.free.st === 'walk' && p && hyp(p.vx ?? 0, p.vz ?? 0) > 1.5; return { max: 0, jump: false, dash: false, run: false, face: walks ? Math.atan2(p.vx, p.vz) : Math.atan2(h.x - b.x, h.z - b.z) }; }
    if (s.inb?.by === b.id) return { jump: false, dash: false, run: false }; if (s.tip?.ids.includes(b.id)) return { dash: false, run: false, face: b.team ? -Math.PI / 2 : Math.PI / 2 };
    const o = this.stand(s, b); if (o.max !== undefined || !o.face) o.max = (o.max ?? 1) * PACE * speedOf(s, b); if (s.dials) { o.more = 0.42 * sprintOf(s); o.breath = breathOf(s); } const H = heft(b, o.max ?? 1); if (s.dials) { const q = quickOf(s); H.push *= q; H.halt *= q; } return Object.assign(o, H);
  },
  /** What somebody may do right now, before weight and pace come into it. */
  stand(s, b) {
    if (b.box) { const P = expect(s); return { max: 0.62, dash: false, run: false, face: Math.atan2(P.x - b.x, P.z - b.z) }; }   // back into the rival, eyes on the ball
    const H = s.ball.by >= 0 ? s.birds[s.ball.by] : null, g = gait(s, COURT, b), k = (b.fire > 0 ? 1.06 : 1) * legs(b) * (b.snag > 0 ? 0.55 : 1) * (b.burst > 0 ? 1.26 : 1), still = (face) => ({ max: 0, jump: false, dash: false, run: false, ...(face === undefined ? {} : { face }) });
    if (H === b) { if (!b.aim && !b.slam) { const h = COURT.hoops[b.team], to = Math.atan2(h.x - b.x, h.z - b.z); if (b.picked) return b.deke > 0 || b.free > 0.45 ? { ...g, max: 0.5, run: false } : still(); if (b.trip) return { ...g, max: 0.35, run: false }; if (b.post) return { max: 0.4 * k, jump: false, dash: false, run: false, face: to + Math.PI }; } return { ...g, max: (g.max ?? 1) * k * body(s, b) }; }
    if (b.screen?.psi !== undefined) return still(b.screen.psi); if (b.screen || b.planted > 0) return still(H ? Math.atan2(H.x - b.x, H.z - b.z) : undefined); return { ...g, max: (g.max ?? 1) * k * (b.hands > 0 ? 0.6 : 1), ...(b.hands && H ? { face: Math.atan2(H.x - b.x, H.z - b.z), run: false } : {}) };
  },
  /** Bodies meeting: a screen stops whoever runs into it, a planted defender draws a foul, the post is a shoving match, and a lunge can knock the ball loose. */
  press(s, a, b, nx, nz, over, da, db) { press(s, a, b, nx, nz, over); },
  touch(s, a, b, da, db, meet = 0) {
    if (s.show || s.pause > 0 || s.free || s.inb || s.tip) return; if (!da && !db && !(carries(s, a) && a.team !== b.team && bodyUp(s, COURT, b, a, meet)) && !(carries(s, b) && a.team !== b.team && bodyUp(s, COURT, a, b, meet))) crash(s, COURT, a, b, meet); if (s.free || s.inb) return; for (const [p, q] of [[a, b], [b, a]]) {
      if (p.team === q.team || q.stun > 0) continue; const nx = p.x - q.x, nz = p.z - q.z, d = hyp(nx, nz) || 1, into = (q.vx * nx + q.vz * nz) / d;
      if (p.screen && p.screen.t > 0.1) wall(s, p, q, Math.max(0, into));
      if (!carries(s, q)) continue; if (p.planted > 0 && q.speed > 5 && into > -1 && strict(s)) { if (p.planted > 0.25 && !q.slam) { p.stun = 0.5; note(p, 'Took the charge!', '#7ff5c0'); s.tell(p, 'bump', { force: 1 }); if (s.rng.chance(calls(s, 'fBody'))) return COURT.foul(s, q, p, 'charge'); return; } if (p.planted < 0.2 && s.rng.chance(calls(s, 'fBody'))) return COURT.foul(s, p, q, q.aim || q.slam ? 'shot' : 'block'); }
      if (q.post) { const h = COURT.hoops[q.team], w = q.inp ?? {}, push = (w.wx ?? 0) * (h.x - q.x) + (w.wz ?? 0) * (h.z - q.z); if (push > 0) { const f = flat(q, h) || 1, k = clamp(0.046 * (weight(s, q) / weight(s, p)) ** 1.3, 0.012, 0.09); p.x += ((h.x - q.x) / f) * k; p.z += ((h.z - q.z) / f) * k; q.x += ((h.x - q.x) / f) * k; q.z += ((h.z - q.z) / f) * k; p.wind = Math.max(0, p.wind - 0.004); } }
    } for (const [p, q, hit] of [[a, b, da], [b, a, db]]) if (hit && p.team !== q.team && carries(s, q) && q.stun > 0) { if (q.aim || q.slam) return COURT.foul(s, p, q, 'shot'); if (s.rng.chance(0.6 * calls(s, 'fBody'))) return COURT.foul(s, p, q, 'reach'); q.tov++; lose(s, q, p.dashX * 6, 6, p.dashZ * 6); q.streak = 0; }
  },
  foresee(s, b, p, dt) { const inp = (b.inp = s.steer(b, s.read(p))); if (!b.slam && !s.free && !s.show) s.move(b, inp.wx, inp.wz, inp, dt); },
  step(s, dt) {
    if (drama(s, dt)) return; moveSeats(s); refStep(s, dt); reachFor(s, dt); magnet(s, dt); const o = s.ball; if (s.over) { ballStep(s, COURT, dt); return; } if (s.pause > 0) { rest(s, dt); restBoard(s, dt); if ((s.pause -= dt) <= 0) { closeBoards(s); resume(s); } return; } for (const q of s.boards) q.t = Math.max(0, q.t - dt); if (s.wantRest >= 0 && !s.free && !s.tip && (s.inb ? s.inb.team === s.wantRest : o.by >= 0 && s.birds[o.by].team === s.wantRest && !s.birds[o.by].aim && !s.birds[o.by].slam)) return restNow(s); if (s.free) return freeStep(s, dt);
    if (s.tip || s.inb) { rest(s, dt); if (s.inb) this.idle(s); return s.tip ? tipStep(s, dt) : inboundStep(s, dt); } tire(s, dt); popStep(s, dt); dueStep(s, (b, k) => ignite(s, b, k)); playStep(s, dt); for (const t of [0, 1]) { readPick(s, t, dt); tradePick(s, t); } if (o.by >= 0) trade(s, s.birds[o.by]);
    if (o.mode === 'pass' && o.lob) { const m = s.birds[o.to], h = COURT.hoops[m.team], d = flat(m, h); if (m.oop > 0 && m.stun <= 0 && d > 1.8) { const v = 9.6 * m.S.speed; m.vx = ((h.x - m.x) / d) * v; m.vz = ((h.z - m.z) / d) * v; } }   // whoever the lob is for runs to it by itself
    for (const b of s.birds) if (!b.out) { handle(s, COURT, b, b.inp ?? {}); if (s.free || s.inb) return; } holdOff(s, dt); ballStep(s, COURT, dt); if (s.free || s.inb) return;
    const F = s.birds.find((b) => b.fouled); if (F && o.mode !== 'shot') { const q = F.fouled; F.fouled = null; if (o.mode === 'net') { tape(s, 'foul', { b: F.id, count: true }); shout(s, 'And one!', F.color, 1.6); return freeThrows(s, F, 1); } F.fga--; if (q.pts === 3) F.tpa--; return freeThrows(s, F, q.pts); }
    if (s.out) { s.out = false; if (o.mode === 'loose') return outOfPlay(s); }
    if (o.mode === 'net') { if (s.extra) { if (s.goals[0] !== s.goals[1]) s.over = s.time; return; } if (s.clock <= 0) { if (o.t > 0.7) buzzer(s); return; } if (o.t > 0.7) { const h = COURT.hoops[o.hoop]; return inbound(s, 1 - o.hoop, h.dx * (CX + 0.95), o.last % 2 ? 3.4 : -3.4, -h.dx, 0, true); } return; }   // the clock waits for a dead ball
    if (strict(s) && whistle(s, dt)) return;
    if (s.asleep && o.by >= 0 && onCourt(s.birds[o.by])) s.asleep = false;
    if (s.clock > 0 && !s.asleep) { s.clock = Math.max(0, s.clock - dt); if (s.clock <= 0) s.late = 0; }
    if (s.clock <= 0) { const live = o.mode === 'shot' || o.lob || (o.by >= 0 && (s.birds[o.by].aim || s.birds[o.by].slam)); if (live && (s.late += dt) < 4) return; if (s.extra && s.goals[0] === s.goals[1]) { s.clock = 30; return; } return buzzer(s); }
    if (o.by >= 0 && !s.birds[o.by].aim && !s.birds[o.by].slam && (s.shot -= dt) <= 0) { const b = s.birds[o.by], k = b.z >= 0 ? 1 : -1; b.tov++; lose(s, b, 0, 3, 0); shout(s, 'Shot clock!', '#ff9a8a'); tape(s, 'clock'); s.mark('call', b.x, 2, b.z, { sound: 'whistle' }); return inbound(s, 1 - b.team, clamp(b.x, -CX + 3, CX - 3), k * (CZ + 0.9), 0, -k); }
  },
  /** While the ball waits for a throw-in, only the coach's buttons and swapping birds do anything. */
  idle(s) { for (const b of s.birds) b.icons = b.human >= 0 && iconMenu(s, b, b.inp ?? {}, s.side === b.team); },
  end: lastBow,
  over: (s) => s.over > 0 && s.time - s.over > 0.8, worth: (s, b) => s.goals[b.team],
  /** The box score, for the results and the breaks. A row keeps the bird's bare name in its first cell and its place on the floor beside it, so a table can show one without the other. */
  card: (s, b) => `${b.pts} pts, ${b.reb} reb, ${b.ast} ast`,
  sheet(s) {
    const of = (m, a) => `${m}/${a}`, line = (b) => [b.name, b.pts, b.reb, b.ast, b.stl, b.blocks, of(b.fgm, b.fga), of(b.tpm, b.tpa), of(b.ftm, b.fta), b.fouls, b.tov]; return [0, 1].map((t) => { const L = [...s.birds.filter((b) => b.team === t), ...s.squad[t].filter((p) => p.energy < 1 || p.fga || p.reb || p.fouls)].sort((p, q) => q.pts - p.pts || q.reb - p.reb), sum = (k) => L.reduce((n, b) => n + b[k], 0);
      return { title: `${s.clubs[t].name}: ${s.goals[t]}`, color: s.clubs[t].color, heads: ['', 'Pts', 'Reb', 'Ast', 'Stl', 'Blk', 'Shots', '3s', 'Free', 'Fouls', 'Lost'], rows: [...L.map((b) => ({ me: b.owner >= 0, place: b.position, cells: line(b) })), { sum: true, cells: ['Team', s.goals[t], sum('reb'), sum('ast'), sum('stl'), sum('blocks'), of(sum('fgm'), sum('fga')), of(sum('tpm'), sum('tpa')), of(sum('ftm'), sum('fta')), sum('fouls'), sum('tov')] }] }; });
  },
  /** Best of the match so far, by the usual rough sum. */
  star: (s) => [...s.birds].sort((a, b) => b.pts + b.reb * 1.2 + b.ast * 1.5 + b.stl * 2 + b.blocks * 2 - b.tov - (a.pts + a.reb * 1.2 + a.ast * 1.5 + a.stl * 2 + a.blocks * 2 - a.tov) || a.id - b.id)[0],
  /** Runs every tick for rivals: letting go of a shot needs better timing than thinking a few times a second allows. */
  live(s, b) {
    const rel = b.mind.rel ?? 0; if (s.tip) return { jump: s.tip.ids.includes(b.id) && s.tip.t > b.mind.tip }; if (s.free) return { shoot: s.free.by === b.id && s.free.st === 'set' && s.free.t > 0.7 + (b.id % 4) * 0.12 && (!b.aim || b.aim.t < FREE + rel) };
    if (b.aim) { const near = b.aim.best < 0.31; return { shoot: b.aim.t < b.aim.best + rel, wx: near ? b.mind.inp.wx : 0, wz: near ? b.mind.inp.wz : 0 }; } if (b.slam) return { shoot: b.slam.win >= 1 || b.slam.t / b.slam.T < DUNK + rel * 0.45 }; if (b.bite > 0 && b.stun <= 0) return { wx: b.bx, wz: b.bz, guard: false }; if (b.mind.plant > s.time) return { plant: true, wx: 0, wz: 0 };
    if (b.oop > 0 && s.ball.lob && s.ball.to === b.id) { const h = COURT.hoops[b.team]; return go(b, h.x - h.dx * 1.6, h.z, 1); } return null;
  },
  /** Rivals run when it matters: back on defence, out on a break, to a loose ball, at a shooter. The rest of the time they save their breath. */
  effort: (s, b) => effort(s, b, COURT),
  bot(s, b) { const w = hoops.plan(s, b); return w.shoot && s.ball.by === b.id && !b.aim && !b.slam && !b.picked && !s.free && !s.tip && !s.inb && !(b.key > 1.7) && w.shot !== 'pump' ? hoops.doubt(s, b, w) : w; },
  /** About to shoot with somebody all over it: such a shot hardly ever falls, so look for a friend or make room first, unless there is no time left. */
  doubt(s, b, w) {
    const h = COURT.hoops[b.team], d = flat(b, h), R = s.rng, near = d < 6, k = b.skill; if (d < slamRange(b) || s.shot < 3 || (s.clock > 0 && s.clock < 2) || R.chance(0.2 - 0.16 * k)) return w; const soon = (q) => { const x = q.x - b.x, z = q.z - b.z, v = hyp(x, z) || 0.1, by = -(q.vx * x + q.vz * z) / v; return q.stun <= 0 && v - Math.max(0, by) * 0.4 < 2.7; };   // who will be here when the ball leaves the wing
    if (hopeless(s, COURT, b, SHOTS[near ? 'layup' : 'jumper'], near) < 0.4 && (near || !other(s, b).some(soon))) return w;
    const m = options(s, b, own(s, b), other(s, b), h).filter((q) => q.risk < 0.32)[0]; if (m && R.chance(0.45 + 0.3 * k)) return { ...go(b, m.m.x, m.m.z), pass: true, how: hyp(m.m.x - b.x, m.m.z - b.z) > 17 ? 'skip' : m.kind };
    return near && b.fake <= 0 && R.chance(0.35) ? { ...w, shot: 'pump' } : { ...w, shoot: false, shot: undefined, move: b.deke <= 0 && R.chance(0.5) ? R.pick(['back', 'cross', 'hesi']) : undefined };
  },
  plan(s, b) {
    const o = s.ball, M = b.mind, h = COURT.hoops[b.team], home = COURT.hoops[1 - b.team], side = h.dx, mates = own(s, b), foes = other(s, b), k = b.skill, R = s.rng, still = { wx: 0, wz: 0 }, li = (what) => likes(s, b, what), half = (what) => li(what) ** 0.5;
    if (s.free) return hoops.live(s, b); if (s.pause > 0 || s.over) return still; if (s.tip) return s.tip.ids.includes(b.id) ? still : { ...still };
    if (s.inb?.team === b.team) {
      const I = s.inb; if (I.by === b.id) return still;
      const L = [b, ...mates].filter((q) => q.id !== I.by && !q.out), A = (I.at?.[b.id] ? I.at : (I.at = throwPlaces(I, L.filter((q) => q.human < 0 || q === b), L.some((q) => q.human >= 0), h)))[b.id], sway = Math.sin(s.time * 1.6 + b.id * 2) * 1.6; return roomy(b, L, go(b, clamp(A[0] + (I.nz ? sway : 0), -CX + 1.4, CX - 1.4), clamp(A[1] + (I.nx ? sway : 0), -CZ + 1.4, CZ - 1.4), 1.5), 0.8);
    }
    if (o.by === b.id) {
      if (b.aim || b.slam) return { ...hoops.live(s, b) }; if (Object.values(s.held ?? {}).some((P) => P.give?.to === b.id || P.owe?.to === b.id)) return { ...still, guard: true }; const C = s.coach[b.team], d = flat(b, h), f = s.nearest(b, foes), open = f ? f.d : 9, hurry = s.shot < 2.2 || (s.clock > 0 && s.clock < 1.2), up = { ...go(b, h.x, h.z), shoot: true }; M.rel = bell(R) * (0.5 - 0.33 * k); const soft = li('floater') > 1.3 ? ['floater', 'floater', 'scoop'] : ['scoop', 'euro', 'scoop'], rim = () => (li('dunk') < 0.8 && R.chance(1 - li('dunk')) ? { ...up, shot: R.pick(soft) } : up); const ask = mates.find((m) => m.wants > 0 && (m.human >= 0 || (C.play && !C.play.set && C.play.kind !== 'pick' && C.play.by === m.id))); if (ask && R.chance(0.75)) return { ...go(b, ask.x, ask.z), ...(ask.askUp > 0 && flat(ask, h) < 7 ? { lob: true } : { pass: true, how: lane(b, ask, foes) < 1.3 ? 'bounce' : 'chest' }) };
      if (d > 5 && foes.filter((q) => q.stun <= 0 && hyp(q.x - b.x, q.z - b.z) < 3.3).length > 1 && R.chance(0.25 + 0.35 * k)) { const m = options(s, b, mates, foes, h)[0]; if (m && m.risk < 0.5) return { ...go(b, m.m.x, m.m.z), pass: true, how: hyp(m.m.x - b.x, m.m.z - b.z) > 17 ? 'skip' : m.kind }; }   // two on the ball: somebody is alone
      if (b.key > 1.7 && strict(s) && d < 7) return b.press.shoot ? { ...up, shoot: false } : up;   // three seconds are nearly over
      if (b.picked) { const m = options(s, b, mates, foes, h).sort((p, q) => p.risk - q.risk)[0]; return d < 6.5 && open > 1 ? up : m ? { ...go(b, m.m.x, m.m.z), pass: true } : up; }
      const big = (b.tend ? b.tend.post > 60 : b.type === 'Powerhouse') || (C.play?.set === 'post' && C.play.parts[b.id] === 5); if (b.post) { M.back = (M.back ?? 0) + 0.15; if (d < 3.4 || M.back > 1.2 || hurry || b.key > 1.5) { M.back = 0; return { ...go(b, h.x, h.z), guard: true, shoot: true }; } return { ...go(b, h.x, h.z), guard: true }; } M.back = 0; if (big && d < 6 && d > 3 && open < 2.6 && R.chance(0.3 * half('post'))) return { ...go(b, h.x, h.z), guard: true };
      const rushing = (b.vx * (h.x - b.x) + b.vz * (h.z - b.z)) / (d || 1); if (rushing > 4 && d < 6.4 && d > 3 && open < 3 && R.chance((0.14 + 0.22 * k) * half('drive'))) return { ...up, shot: R.pick(['euro', 'hop', 'spin', 'scoop', ...(li('floater') > 0.7 ? ['floater'] : []), ...(li('floater') > 1.4 ? ['floater', 'floater'] : [])]) };
      if (C.play?.kind === 'pick' && C.play.hand === b.id && !hurry && d > slamRange(b) - 0.2) { const L = useScreen(s, b, h, foes, open, { go, lane, shotOk: s.shot < 19 }); if (L) return L; }
      // set it up: walk it over half court, everybody to their place, then a play. Only a real break skips that
      if (mates.length && !hurry && s.shot > 5 && !running(s, b, h)) {
        const Q = C.play; if (!Q && (d > 21 || (s.time - C.freeAt > 3.4 && !(C.flow && (C.flow.t < 7 || s.shot < 11))))) { const pg = [b, ...mates.filter((m) => m.stun <= 0 && m.human < 0)].sort((p, q) => q.S.turn + q.S.speed - p.S.turn - p.S.speed || p.id - q.id)[0]; if (pg !== b && d > 28 && lane(b, pg, foes) > 2 && hyp(pg.x - b.x, pg.z - b.z) < 17) { if (R.chance(0.3)) return { ...go(b, pg.x, pg.z), pass: true }; return { ...go(b, h.x, b.z * 0.7), wx: side * 0.4 }; } callSet(s, b, pickSet(s, b.team, C.ran, b)); }
        if (C.play?.set) { if (d < slamRange(b) - 0.2) return rim(); const deep = d > ARC, late = C.play.t > 2.4; if (C.play.st === 'run' && d < ARC + 0.9 && open > (deep ? 4.2 : 3.6) - (late ? 1.2 : 0) && R.chance((deep ? 0.12 + 0.2 * k : 0.03 + 0.08 * k) * li(deep ? 'three' : 'mid') * half('shot'))) return up; const L = lead(s, b, h, f?.o, open); if (L) return L; }
      }
      if (C.flow && !C.play && !hurry && !running(s, b, h) && d >= slamRange(b) - 0.2) { const L = flowLead(s, b, h, open); if (L) return L; }
      if (d < slamRange(b) - 0.2) return rim(); if (d < 3.6 && (open > 1.4 || R.chance(0.35))) return up;
      if (d < ARC + 1.8 && (hurry || (open > 2.2 + clamp(s.shot - 7, 0, 9) * 0.13 && R.chance((d > ARC ? (0.36 + 0.24 * k) * li('three') : d > 6 ? 0.08 * li('mid') : 0.2) * half('shot') * (d > 6 && s.shot > 15 && foes.filter((q) => flat(q, h) < d).length < 3 ? 0.3 : 1))))) { if (!hurry && open < 3 && b.fake <= 0 && R.chance(0.12)) return { ...up, shot: 'pump' }; if (!hurry && open < 2.2 && b.deke <= 0 && R.chance(0.3 * li('pull'))) return { ...up, shoot: false, move: 'back' }; return up; } if (hurry && d < 32) return up;   // now and then only a fake
      const cutter = mates.find((m) => flat(m, h) < 5.5 && (m.vx * h.dx > 1.5 || M.lob) && (s.nearest(m, foes)?.d ?? 9) > 2.4); if (cutter && d > 5 && R.chance(0.02 + 0.06 * k)) return { ...go(b, cutter.x, cutter.z), lob: true };
      const best = options(s, b, mates, foes, h)[0], mine = Math.min(5, open) - d * 0.12; if (best && ((open < 2.4 && R.chance((0.16 + 0.3 * k) * half('pass') / half('drive'))) || best.v > mine + 2.6 / half('pass')) && best.v > mine - 0.6 && best.risk < 0.3 && R.chance(0.5)) return { ...go(b, best.m.x, best.m.z), pass: true, how: hyp(best.m.x - b.x, best.m.z - b.z) > 17 ? 'skip' : best.kind };
      const w = go(b, h.x - side * 0.8, h.z); if (f && open < 4.5 && (f.o.x - b.x) * w.wx + (f.o.z - b.z) * w.wz > 0) { const turn = (f.o.x - b.x) * w.wz - (f.o.z - b.z) * w.wx > 0 ? -1 : 1, g = 0.95 * (1 - open / 6); return { wx: w.wx + w.wz * turn * g, wz: w.wz - w.wx * turn * g, ...(open < 2.8 && R.chance(((f.o.hands > 0 ? 0.5 : 0.24) + 0.36 * k) * half('iso')) ? { move: R.pick(['cross', 'cross', 'legs', 'behind', 'hesi', 'inout', 'spin', 'half']), side: turn } : {}) }; } return w;
    }
    const C = s.coach[b.team], holder = s.inb ? s.birds[s.inb.by] : o.by >= 0 ? s.birds[o.by] : null;
    if (o.mode === 'net' && !s.inb && o.last >= 0 && s.birds[o.last].team === b.team && !s.free) { const i = [b, ...mates].sort((p, q) => p.id - q.id).indexOf(b); return go(b, home.x - home.dx * [6, 9, 12, 14, 14][i], [0, 5, -5, 9, -9][i], 2); }
    if (!holder) {
      if (o.mode === 'pass' && o.to === b.id) return go(b, o.tx ?? o.x + o.vx * 0.3, o.tz ?? o.z + o.vz * 0.3); const T = o.y > 2.5 ? clamp((o.vy + Math.sqrt(Math.max(0, o.vy * o.vy + 2 * GB * (o.y - 2)))) / GB, 0, 1.2) : 0.12, lx = clamp(o.x + o.vx * T, -CX + 0.8, CX - 0.8), lz = clamp(o.z + o.vz * T, -CZ + 0.8, CZ - 0.8), close = [b, ...mates].sort((p, q) => hyp(p.x - lx, p.z - lz) - hyp(q.x - lx, q.z - lz)), own1 = o.missed && o.last >= 0 && s.birds[o.last].team === b.team, late = own1 && o.y > 2 && flat(b, h) > 7 && foes.some((q) => q.stun <= 0 && hyp(q.x - lx, q.z - lz) < hyp(b.x - lx, b.z - lz) + 0.8), near = (close[0] === b && !late) || (o.missed && !own1 && close[1] === b) || (o.mode !== 'pass' && close[1] === b && (s.deal.size > 3 ? C.boards === 0 || s.side !== b.team : false)) || (o.mode !== 'pass' && s.side === b.team && o.missed && close[2] === b && li('crash') > 1.35);
      if (o.mode === 'shot' && o.t < 0.35 && o.last >= 0 && s.birds[o.last].team !== b.team && hyp(o.x - b.x, o.z - b.z) < 3) return { ...go(b, o.x, o.z), jump: hyp(o.x - b.x, o.z - b.z) < 2.6 && R.chance((0.05 + 0.16 * k) * half('block')) };
      if (boards(s) && !(o.mode === 'loose' && o.y < 3.6)) {   // the shot is up: find a body first, then the ball
        const P = expect(s), theirs = o.last >= 0 && s.birds[o.last].team !== b.team, soon = o.mode === 'loose' && (near || hyp(P.x - b.x, P.z - b.z) < 3.4) && (P.T < 0.42 || hyp(P.x - b.x, P.z - b.z) / 7.5 > P.T - 0.3), m = foes.filter((q) => !q.out && q.stun <= 0 && flat(q, home) < ARC + 1).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - (s.match?.[b.id] === p.id ? 2 : 0) - hyp(q.x - b.x, q.z - b.z) + (s.match?.[b.id] === q.id ? 2 : 0))[0], far = hyp(P.x - b.x, P.z - b.z);
        if (sealed(s, b) && !(b.swam > 0) && R.chance(0.05 + 0.1 * k * half('crash'))) return { ...go(b, P.x, P.z), swim: R.chance(0.5) ? 1 : -1 };
        const order = [b, ...mates].sort((p, q) => hyp(p.x - P.x, p.z - P.z) - hyp(q.x - P.x, q.z - P.z) || p.id - q.id).indexOf(b), mf = m ? hyp(m.x - P.x, m.z - P.z) : 99; if (theirs && !soon && far > 2.2 && flat(b, home) < ARC + 8 && (order < 1 || mf > 8) && order < 3) return go(b, P.x + (b.x - P.x) * 0.12, P.z + (b.z - P.z) * 0.12, 1);   /* nobody dangerous to hold off, or first one there: get under it */
        if (!soon && theirs && m && hyp(m.x - b.x, m.z - b.z) < 6.5 && flat(b, home) < ARC + 1 && (M.boxAt === o.last || R.chance(0.35 + 0.5 * k))) { M.boxAt = o.last; const e = hyp(P.x - m.x, P.z - m.z) || 1, w = go(b, m.x + ((P.x - m.x) / e) * 1.7, m.z + ((P.z - m.z) / e) * 1.7, 0.8); return { ...w, guard: true }; } M.boxAt = -1;
        const crashes = !theirs && C.boards === 0 && flat(b, h) < ARC && [b, ...mates].sort((p, q) => flat(p, h) - 3 * (p.S.jump + p.S.dash) - flat(q, h) + 3 * (q.S.jump + q.S.dash) || p.id - q.id).indexOf(b) < 2 && li('crash') > 0.6; if (crashes || soon || (near && o.mode === 'loose')) return { ...go(b, P.x, P.z, 1), jump: o.mode === 'loose' && o.y > 3.6 && o.y < 6.4 && o.vy < 0 && far < 1.9 && R.chance(k) };
      }
      if (near) return { ...go(b, lx, lz), jump: o.y > 3.6 && o.vy < 0 && (o.mode !== 'shot' || o.y < 5) && hyp(o.x - b.x, o.z - b.z) < 1.8 && R.chance(k) }; return roomy(b, [b, ...mates], spot((o.mode === 'shot' || o.missed) && o.last >= 0 && (s.birds[o.last].team !== b.team || C.boards === 1 || [b, ...mates].sort((p, q) => flat(p, h) - flat(q, h) || p.id - q.id).indexOf(b) > 2)), 0.7);
    }
    if (holder.team === b.team && b.key > 1.1 && strict(s)) { M.cut = 0; b.screen = null; return leave(s, b, h); } if (holder.team !== b.team) return guard(); const way = spot(), J = C.flow?.jobs[b.id], Q = C.play, busy = way.screen || b.screen || J?.k === 'screen' || J?.k === 'use' || (Q?.kind === 'pick' && Q.by === b.id); return busy || s.inb ? way : roomy(b, [b, ...mates], way, J || M.cut > s.time || b.cut > 0 || b.wants > 0 ? 0.35 : 1);
    /** Room to receive a pass: wide on either side and in the corners, with a cut to the hoop now and then. */
    function spot(back = false) {
      const i = mates.concat(b).sort((p, q) => p.id - q.id).filter((m) => m !== holder).indexOf(b), z = [10.4, -10.4, 14, -14, 0][i], out = [10.6, 10.6, 2, 2, 14.6][i]; if (back) return go(b, home.x - home.dx * 8, z * 0.4, 1.5); if (b.key > 1.1 && strict(s)) { M.cut = 0; return leave(s, b, h); } if (b.key > 1.3) { M.cut = 0; return go(b, h.x - side * 3, h.z + (Math.sign(z) || 1) * 5, 0.5); } if (holder?.human >= 0 && !C.play && s.front && !s.inb && mates.length > 1 && s.time > C.stir) { C.stir = s.time + 6.5; if (C.off !== 1) callSet(s, holder, R.pick(['stagger', 'back']), { kind: 'motion', fast: true }); }   /* friends of a player keep moving by themselves */ const Q = inPlay(s, b, holder ?? b, h); if (Q && holder) return Q; const W = holder && C.flow ? inFlow(s, b, holder, h) : null; if (W) return W; if (M.cut > s.time || b.cut > 0) return go(b, h.x - side * 1.5, h.z, 0.5); if (R.chance((0.03 + 0.04 * k) * li('cut') * (C.off === 3 ? 2 : C.off === 4 ? 0.4 : 1))) M.cut = s.time + 1.1; const f = s.nearest(b, foes), dodge = f && f.d < 2.5 ? Math.sin(s.time * 0.9 + b.id) * 2.5 : 0; if (holder && !s.inb && !back) { const seat = seatOf(holder, h), W = C.wide; if (!W || s.time - W.t > 1.2 || (seat !== W.seat && s.time - W.t > 0.4) || W.by !== holder.id || !W.at[b.id]) C.wide = { t: s.time, seat, by: holder.id, at: places(holder, mates.concat(b).filter((m) => m !== holder && !m.out), h, { inside: C.off === 2 || (mates.length > 3 && C.off !== 1), out: C.off === 1 ? 1.6 : 0 }) }; const A = C.wide.at[b.id]; if (A) return go(b, clamp(A[0] + dodge, -CX + 1.4, CX - 1.4), clamp(A[1] + dodge * 0.4, -CZ + 1.4, CZ - 1.4), 2); } const far = C.off === 1 ? 1.6 : 0; if (C.off === 2 && i === 0) return go(b, h.x - side * 3.4, h.z + 4, 1); return go(b, h.x - side * (out + (out > 2 ? far : 0)) + dodge, clamp(z + dodge * 0.5, -CZ + 1.2, CZ - 1.2), 2);
    }
    function guard() {
      if (!foes.length) return go(b, home.x - home.dx * 5, 0, 1); if (!s.match) matchUp(s, b.team); const P = shell(s, b, holder, home); if (C.def !== 2 && !P.on && (!s.front || s.inb) && !(s.inb && s.inb.x * h.dx < -3)) { const u = s.inb && C.def !== 2 && s.inb.x * h.dx > 20 ? 0.62 : clamp((flat(b, home) - flat(P.m, home) + 7) / 14, 0.12, 0.6); P.x += (home.x - P.x) * u; P.z += (home.z - P.z) * u * 0.6; }   /* first back, then out to their bird */ if (strict(s) && b.idle > 1 && !s.inb && !holder.aim && !holder.slam) { Object.assign(P, stepOut(s, b, holder, home)); } const m = P.m, near = !!P.on && !s.inb, dh = flat(m, home) || 1, ux = (home.x - m.x) / dh, uz = (home.z - m.z) / dh, d = hyp(m.x - b.x, m.z - b.z), back = hyp(P.x - b.x, P.z - b.z), w = round(s, b, go(b, P.x, P.z, back > 7 ? 1.2 : 1.8), m === holder ? holder : m, !P.under), set = back < 1.6 && !P.help && s.side !== b.team;
      if (C.dbl > 0 && !s.inb && !near && (C.dblBy === b.id || (C.dblBy < 0 && [...mates, b].filter((q) => q.human < 0).sort((p, q) => hyp(p.x - holder.x, p.z - holder.z) - hyp(q.x - holder.x, q.z - holder.z)).slice(0, 2).includes(b)))) { const hx = home.x - holder.x, hz = home.z - holder.z, hd = hyp(hx, hz) || 1, w2 = (b.x - holder.x) * -hz + (b.z - holder.z) * hx > 0 ? 1 : -1; return { ...go(b, holder.x + (hx * 0.7 - hz * w2 * 1.5) / hd, holder.z + (hz * 0.7 + hx * w2 * 1.5) / hd, 0.6), guard: true, hands: holder.aim ? 1 : 0, jump: !!holder.aim && hyp(holder.x - b.x, holder.z - b.z) < 2.8 && R.chance(0.05 + 0.2 * k), steal: hyp(holder.x - b.x, holder.z - b.z) < 2.3 && !b.press.steal && R.chance(0.05) }; }
      if (m === holder && near) { const behind = s.goals[1 - b.team] - s.goals[b.team]; if (strict(s) && s.period >= s.deal.periods && s.clock < 14 && s.clock > 1 && behind > 0 && behind < 7 && s.shot > s.clock - 2 && d < 2.4 && !m.aim && !m.slam && b.fouls < OUTS - 1 && R.chance(0.3)) { COURT.hack(s, b, m); return w; }
        if (strict(s) && d < 3 && d > 1.6 && m.speed > 7 && (b.x - m.x) * m.vx + (b.z - m.z) * m.vz > 0 && R.chance(0.03 * k)) M.plant = s.time + 0.8; if (d < 4 && d > 1.8 && b.deke <= 0 && !b.blown && Math.abs(m.vx * uz - m.vz * ux) > 5 && R.chance(0.1 + 0.2 * k)) cutoff(s, COURT, b, m.vx, m.vz);
        if ((m.aim || m.slam || (m.fake > 0.2 && R.chance(0.7 - 0.5 * k))) && d < (m.aim ? 4.8 : 3.2)) return { ...go(b, m.x + ux * 1.7, m.z + uz * 1.7), jump: d < 3.2 && R.chance((0.08 + 0.34 * k) * half('block')), hands: d < 3.4 ? 1 : 0, steal: d < 2.2 && !b.press.steal && R.chance(0.02 * Math.max(0, li('foul') - 1)) };   /* out to the shooter, and wings up once there */ return { ...w, guard: (d < 3.6 && dh < ARC + 5 && !P.help) || (P.wait && set), hands: m.aim || m.picked ? 1 : 0, steal: d < 2.3 && !b.press.steal && R.chance(((m.deke > 0 || m.trip ? 0.009 : 0.002) + 0.0045 * k) * li('steal')) }; } return set && s.front ? { ...w, guard: true } : w;
    }
  },
};
