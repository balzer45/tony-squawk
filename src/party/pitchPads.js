// The buttons of The Beakiful Game. What they do depends on who has the ball. Hold a kick to give it more, let go to kick; press it before the ball arrives and it goes first time.
import { MOODS, bench, dir, far, holder, having, passTo, restart, strike, tackle } from './pitch.js';

const { hypot: hyp, abs, min, sin, cos, atan2 } = Math, KEYS = ['jump', 'circle', 'sq', 'tri', 'l1', 'r1', 'l2', 'du', 'dd', 'r3'], KICKS = { jump: 'pass', tri: 'thru', sq: 'lob', circle: 'shot' }, SECS = { pass: 0.55, thru: 0.7, lob: 0.8, shot: 0.75 };
/** A player's hands move to another bird of the same team. */
export function pilot(s, from, to) { if (from.solo || !to || from === to || from.human < 0 || to.human >= 0 || from.team !== to.team || to.out) return false; to.human = to.pilot = from.human; from.human = from.pilot = -1; to.inp = from.inp; to.was = { ...from.was }; to.latch = from.latch; from.latch = false; to.held = { ...to.held, l3: from.held.l3 }; to.chg = null; from.chg = from.plan = null; from.shield = from.contain = false; to.since = s.time; return true; }
/** The nearest player of a team who may change birds and does not have the ball. */
export const spare = (s, t, to) => s.side[t].filter((b) => b.human >= 0 && !b.solo && b.id !== s.ball.by && b !== to).sort((a, b) => far(a, to) - far(b, to))[0];
/** Who should be in hand when the others have it: close to the ball, and rather in front of it than behind. */
export function best(s, b) { const o = s.ball, d = dir(s, b.team), tx = o.to >= 0 && o.by < 0 ? o.tx : o.x + o.vx * 0.4, tz = o.to >= 0 && o.by < 0 ? o.tz : o.z + o.vz * 0.4, val = (q) => hyp(q.x - tx, q.z - tz) + ((q.x - tx) * d > 1 ? 5 : 0); return s.side[b.team].filter((q) => q !== b && q.human < 0 && q.seat && !q.out && !(q.fallen > 0)).sort((p, q) => val(p) - val(q))[0]; }
export function swap(s, b) { const q = best(s, b); if (q && pilot(s, b, q)) s.tell(q, 'tick'); }
function toward(s, b, x, z) { const q = s.side[b.team].filter((e) => e !== b && e.human < 0 && e.seat && !e.out).map((e) => [e, ((e.x - b.x) * x + (e.z - b.z) * z) / (far(e, b) || 1), far(e, b)]).filter((e) => e[1] > 0.6).sort((p, e) => p[2] - e[2])[0]; if (q && pilot(s, b, q[0])) s.tell(q[0], 'tick'); }
/** A little something with the feet: sideways, a knock past the other bird, or a turn on the spot. */
export function trick(s, b, x, z) { if (b.trickT > 0 || b.lost > 0 || s.time - (b.trickAt ?? -9) < 0.75) return false; const fx = sin(b.psi), fz = cos(b.psi), on = x * fx + z * fz, a = on < -0.5 ? 0.3 : 0.36; Object.assign(b, { trickT: a, trickX: x, trickZ: z, trickAt: s.time, trick: on > 0.6 ? 1 : on < -0.5 ? 3 : 2 }); s.tell(b, 'dash'); return true; }

export function hands(s, b, dt) {
  const p = b.inp ?? {}, W = b.was, tap = {}, o = s.ball, h = holder(s), has = h === b, Q = s.play === 'set' && s.set.id === b.id ? s.set : null; for (const k of KEYS) { tap[k] = !!p[k] && !W[k]; W[k] = !!p[k]; }
  const m = hyp(p.ax ?? 0, p.ay ?? 0); let flick = null; if (m > 0.6) { if (!W.rs) { W.rs = true; const x = p.ax / m, y = p.ay / m, S = sin(b.view), C = cos(b.view); flick = [S * y - C * x, C * y + S * x]; } } else if (m < 0.35) W.rs = false; b.shield = false; b.contain = false;
  if (tap.r3) { s.zoom = (s.zoom + 1) % 3; } if (tap.du || tap.dd) { const t = b.team, n = Math.max(0, min(4, s.mood[t] + (tap.du ? 1 : -1))); if (n !== s.mood[t]) { s.mood[t] = n; s.say(b, MOODS[n][0], '#7fdcff'); } }
  if (tap.l2 && s.play !== 'live' && !b.solo) bench(s, b);   // at a stoppage the bench is one press away, and never while the ball is in play
  if (s.play === 'dead') { b.chg = null; return; } const ax = p.wx ?? 0, az = p.wz ?? 0, stick = hyp(ax, az);
  if (Q) {
    if (stick > 0.3 && Q.k !== 'pen') { const now = atan2(Q.ax, Q.az), to = atan2(ax, az), turn = atan2(sin(to - now), cos(to - now)), a = now + Math.max(-2.6 * dt, min(2.6 * dt, turn)), inX = Q.x + sin(a) * 3, inZ = Q.z + cos(a) * 3; if (abs(inX) < s.F.HL + 0.2 && abs(inZ) < s.F.HW + 0.2) { Q.ax = sin(a); Q.az = cos(a); } }
    if (s.t < 0.35) return; const go = charge(s, b, p, tap, dt); if (go) restart(s, b, go.k, go.p, { ax: Q.k === 'pen' ? 0 : stick > 0.3 ? ax : Q.ax, az: Q.k === 'pen' ? az : stick > 0.3 ? az : go.shot ? 0 : Q.az }); return;
  }
  if (s.play !== 'live') { if (s.set?.k === 'pen') return; if (tap.l1) swap(s, b); if (flick) toward(s, b, ...flick); return; }
  const near = far(b, o) < 5, ours = h ? h.team === b.team : having(s) === b.team || near;
  if (has || (ours && !h)) {
    const go = charge(s, b, p, tap, dt); if (go) { const A = { ax, az }; if (o.hand && has && go.shot) go.k = 'lob'; if (has) strike(s, b, go.k, go.p, A); else if (b.stun <= 0) b.plan = { ...go, ax, az, until: s.time + 1.1 }; return; }
    if (has) { b.shield = !!p.l2 && !o.hand; if (tap.l1 && !b.chg) forward(s, b, ax, az); if (flick && !o.hand) trick(s, b, ...flick); } else { if (tap.l1 && b.id !== o.to) swap(s, b); if (flick && b.id !== o.to) toward(s, b, ...flick); } return;
  }
  b.chg = null; if (ours) { if (tap.jump || tap.tri) { b.call = 2.6; s.say(b, tap.tri ? 'Send me!' : 'Here!', '#fff3d1'); if (tap.tri) b.wantsRun = s.time + 2.6; } if (tap.circle) { h.mind.shoot = s.time + 1.2; s.say(b, 'Shoot!', '#ffd21f'); } if (tap.l1) swap(s, b); if (flick) toward(s, b, ...flick); return; }
  b.contain = !!p.jump || !!p.l2; if (tap.circle) tackle(s, b, false); if (tap.sq) tackle(s, b, true); if (p.tri) s.rush[b.team] = 0.3; if (p.r1) s.help[b.team] = 0.3; if (tap.l1) swap(s, b); if (flick) toward(s, b, ...flick);
}
/** Watches one kick button from the press to the letting go. Returns { k, p, shot } when it is time to kick. */
function charge(s, b, p, tap, dt) {
  for (const k in KICKS) if (tap[k]) b.chg = { b: k, k: KICKS[k], p: 0 }; const C = b.chg; if (!C) return null; if (p[C.b]) { C.p = min(1, C.p + dt / SECS[C.k]); if (C.p < 1) return null; } b.chg = null; const k = C.k === 'shot' ? (p.r1 ? 'fine' : p.l1 ? 'chip' : 'shot') : C.k === 'thru' && p.l1 ? 'lobthru' : C.k; return { k, p: C.p, shot: C.k === 'shot' };
}
/** L1 with the ball: the mate over there sets off. */
function forward(s, b, ax, az) { const q = passTo(s, b, ax, az, 0.35, { any: true }); if (!q) return; const d = dir(s, b.team); q.run = { x: q.x + d * 18, z: q.z * 0.85, until: s.time + 2.8 }; s.say(q, 'Off I go', '#7ff5c0'); }
/** When the others have it and your bird is far from everything, a better one is put in your hands. */
export function autoswap(s) { if (s.play !== 'live') return; const o = s.ball, t = having(s); for (const b of s.birds) { if (b.human < 0 || b.solo || b.out || o.by === b.id || o.to === b.id || b.tk || s.time - (b.since ?? -9) < 1.2) continue; if (t === b.team && o.by >= 0) continue; const q = best(s, b); if (!q || far(b, o) < 17 || far(q, o) > far(b, o) - 9) continue; if (b.seat === 0 || far(b, o) > 17) pilot(s, b, q); } }
