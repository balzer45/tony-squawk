// How the computers play The Beakiful Game: a shape that breathes with the ball, one bird that presses and one that covers, runs behind the last line, and for the bird on the ball a look at every way out. Nobody here knows more than somebody in the stands could see.
import { clamp } from '../core/math.js';
import { GW, MOODS, SHAPES, blocked, dir, dive, far, holder, having, inBox, keeper, lineFor, near, path, reachAt, restart, strike, tackle } from './pitch.js';
import { autoswap, trick } from './pitchPads.js';

const { hypot: hyp, abs, sign, min, max, exp, sin, cos, atan2 } = Math, minds = new WeakMap();
/** Seconds a player's keeper may hold the ball in the hands before it goes out by itself. Nobody can take it off a keeper, so without this a match could be held still to the end. */
export const KEEP = 8;
/** And seconds the ball may stay on one spot before the nearest computer comes right up to it, whoever else is close. */
export const STAND = 5;
/** How fast a computer runs compared with a player: the easy ones jog. */
export const legs = (b) => (b.human >= 0 ? 1 : 0.86 + 0.16 * b.skill);
/** To where the head has decided to go. */
export function steerTo(s, b) { const dx = b.go.x - b.x, dz = b.go.z - b.z, d = hyp(dx, dz), slack = b.mind.near ?? 0.35; if (d < slack) return { wx: 0, wz: 0 }; const v = b.mind.fast ? 1 : clamp(d / 3.2, 0.25, 1) * (b.mind.ease ?? 1); return { wx: (dx / d) * v, wz: (dz / d) * v }; }
const go = (b, x, z, fast = false, slack = 0.35, ease = 1) => { b.go.x = x; b.go.z = z; b.mind.fast = fast; b.mind.near = slack; b.mind.ease = ease; };

/** Where a place in the formation is right now. at: where the ball is, ours: do we have it. */
export function post(s, b, at = s.ball, ours = having(s) === b.team) {
  const F = s.F, d = dir(s, b.team), A = SHAPES[s.shape[b.team]].at[b.seat] ?? SHAPES[s.shape[b.team]].at.at(-1), u = clamp((at.x * d) / F.HL * 0.5 + 0.5, 0, 1), m = MOODS[s.mood[b.team]][1], back = (ours ? clamp(u - 0.24, 0.17, 0.56) : clamp(u - 0.29, 0.1, 0.44)) + m, front = (ours ? clamp(u + 0.2, 0.5, 0.88) : clamp(u + 0.08, 0.34, 0.66)) + m * 0.6, x = back + (front - back) * A[0], z = A[1] * (ours ? 0.86 : 0.6) + (at.z / F.HW) * (ours ? 0.1 : 0.3); return { x: d * (x * 2 - 1) * F.HL, z: clamp(z, -0.95, 0.95) * F.HW };
}
export function think(s, dt) {
  let M = minds.get(s); if (!M) minds.set(s, (M = { at: -9, first: [null, null], second: [null, null], want: [null, null] })); if (s.time - M.at > 0.1 || s.play !== M.play) { M.at = s.time; M.play = s.play; duties(s, M); } autoswap(s);
  const g = s.play === 'live' && s.ball.hand ? holder(s) : null; if (g && g.human >= 0 && !g.chg && g.held.hold > KEEP) { s.say(g, 'Held it too long', '#ffd21f'); release(s, g); }
  const o = s.ball; if (s.play !== 'live' || !M.rest || hyp(o.x - M.rest.x, o.z - M.rest.z) > 2) M.rest = { x: o.x, z: o.z, t: s.time }; M.stale = s.time - M.rest.t > STAND;
  for (const b of s.birds) { if (b.out || (b.human >= 0 && !(b.seat === 0 && s.ball.by !== b.id && !(s.set?.k === 'pen' && s.pens)))) continue; if (b.seat === 0) { keeping(s, b, dt); if (s.ball.by !== b.id) continue; } if (b.stun > 0 || b.fallen > 0 || b.tk || b.dive) continue; if (s.play === 'live') { if (s.pens) continue; s.ball.by === b.id ? onBall(s, b, dt) : off(s, b, M, dt); } else if (s.play === 'dead') idle(s, b); else setWait(s, b); }
}
/** Who goes to the ball, and who stands behind them. */
function duties(s, M) { const o = s.ball, h = holder(s); for (const t of [0, 1]) { const L = s.side[t].filter((b) => !b.out && b.seat && !(b.fallen > 0) && !(M.stale && b.human >= 0)); if (h && h.team === t) { M.first[t] = M.second[t] = null; continue; } const d = dir(s, t), val = h ? (b) => far(b, h) + ((b.x - h.x) * d > 0.5 ? 6 : 0) : (b) => reachAt(s, b).t * 9 + (b.id === o.to ? -4 : 0); const R = L.map((b) => [b, val(b) - (M.first[t] === b ? 0.8 : 0)]).sort((a, b) => a[1] - b[1]); M.first[t] = R[0]?.[0] ?? null; M.second[t] = R[1]?.[0] ?? null; } }
function idle(s, b) { if (b.joy > 0) { const e = s.after?.x ?? 0, who = s.ball.last >= 0 ? s.birds[s.ball.last] : b, z = sign(who.z || 1) * (s.F.HW - 4); go(b, e * 0.86 + (b.seat % 4) * 1.4, z + (b.seat % 3) * 1.5, b.id === who.id, 0.8); return; } const p = s.next ? post(s, b, s.next, s.next.team === b.team) : { x: b.x, z: b.z }; go(b, p.x, p.z, false, 1.5, 0.7); }
function setWait(s, b) { const Q = s.set; if (Q.id === b.id) return; if (b.spot) go(b, b.spot.x, b.spot.z, false, 0.6); else { const p = post(s, b, Q, Q.team === b.team); go(b, p.x, p.z, false, 0.8); } }

// ---------- without the ball
function off(s, b, M, dt) {
  const o = s.ball, h = holder(s), t = b.team, d = dir(s, t), F = s.F, ours = having(s) === t, r = s.rng;
  if (!h) {   // the ball is free
    if (o.to === b.id || M.first[t] === b) { const q = reachAt(s, b, F.HL - abs(b.x) < 18 ? 3.2 : 2); go(b, q.x, q.z, true, 0.15); if (o.y > 2 && !ours) b.plan = null; if (ours && o.pass && q.t < 0.5 && !b.plan) first(s, b); return; }
    if (b.run && b.run.until > s.time) { go(b, b.run.x, b.run.z, true); return; }
  } else if (!ours) {
    const e = -d, gx = e * F.HL; if (M.first[t] === b) return press(s, b, h, d, dt, M.stale); const helped = s.help[t] > 0 || !s.side[t].some((q) => q.human >= 0 && !q.solo);
    if (M.second[t] === b && far(b, h) < 24) { const u = helped ? 2.6 : 6; const [ux, uz] = to(h.x, h.z, gx, 0); go(b, h.x + ux * u + h.vx * 0.3, h.z + uz * u + h.vz * 0.3, far(b, h) > 9, 0.6); if (helped && far(b, o) < 1.7 && b.lost <= 0 && r.chance((0.25 + b.skill) * dt)) tackle(s, b, false); return; }
  }
  const P = post(s, b, o, ours); let { x, z } = P, fast = false;
  if (ours) {
    const line = lineFor(s, t) - 0.8; b.mind.r = (b.mind.r ?? r.range(1, 5)) - dt; if (b.run && b.run.until > s.time) { const Rn = b.run, free = Rn.on; x = free ? Rn.x : d * min(Rn.x * d, line); z = Rn.z; fast = true; }
    else { b.run = null; if (h && b.mind.r < 0 && b.job !== 'GK') { b.mind.r = r.range(3, 7) * (b.job === 'FW' ? 0.7 : b.job === 'MF' ? 1.2 : 2.4); const room = line - b.x * d; if (far(b, h) < 34 && room < 18 && r.chance(0.45 + 0.5 * b.skill)) b.run = { x: d * min(F.HL - 7, b.x * d + 20), z: clamp(z * 0.72 + r.range(-6, 6), -F.HW + 3, F.HW - 3), until: s.time + 2.4 }; }
      /* not too far from whoever has it, and not in the shadow of an opponent */
      if (h) { const D = hyp(x - h.x, z - h.z); if (D < 8) { const [ux, uz] = to(h.x, h.z, x, z); x = h.x + ux * 9; z = h.z + uz * 9; } else if (D > 26 && b.job !== 'DF') { x += (h.x - x) * 0.18; z += (h.z - z) * 0.12; } const f = near(s, b, s.side[1 - t]); if (f && f.d < 4) { const [ux, uz] = to(f.o.x, f.o.z, b.x, b.z); x += ux * 2.5; z += uz * 3; } if (abs(h.z) > F.wide * 0.75 && h.x * d > F.HL - 26 && b.job === 'FW') { x = d * (F.HL - 6 - (b.id % 3) * 2.5); z = -sign(h.z) * (b.seat % 2 ? 1 : -1) * 5 + (b.id % 2) * 2; fast = b.x * d < F.HL - 14; } }
      x = d * min(x * d, line); }
  } else {
    /* stand goal side of whoever is in this part of the field */
    const L = s.side[1 - t].filter((q) => !q.out && q.seat && q !== h); let m = null, md = b.job === 'DF' ? 13 : 9; for (const q of L) { const e = hyp(q.x - x, q.z - z); if (e < md) { md = e; m = q; } } if (m) { const [ux, uz] = to(m.x, m.z, -d * F.HL, 0), k = (b.job === 'DF' ? 0.75 : 0.5) * (0.55 + 0.45 * b.skill), gap = 1.6 + 3 * clamp(far(m, o) / 40, 0, 1); x += (m.x + ux * gap - x) * k; z += (m.z + uz * gap - z) * k; } if (b.job === 'DF') { const last = d * -F.HL * 0.86; if (x * d < last * d) x = last; } fast = hyp(x - b.x, z - b.z) > 6 && (o.x * d < -F.HL * 0.1);
  }
  go(b, x, clamp(z, -F.HW + 1, F.HW - 1), fast || hyp(x - b.x, z - b.z) > 12, 0.8, 0.92);
}
const to = (x, z, X, Z) => { const d = hyp(X - x, Z - z) || 1; return [(X - x) / d, (Z - z) / d]; };
/** Between the ball and the goal, close, and a foot in when it leaves the other's. */
function press(s, b, h, d, dt, stale) {
  const o = s.ball, F = s.F, [ux, uz] = to(o.x, o.z, -d * F.HL, o.z * 0.35), D = far(b, h), hot = -h.x * d > F.HL - 28, lead = clamp(D / 14, 0, 0.7), gap = stale ? 0.5 : b.solo ? 1.2 : D > 5 ? 1.4 : 0.6 + 1.1 * (1 - b.skill), others = !stale && s.side[b.team].some((q) => q.human >= 0 && !q.solo && far(q, h) < 9) && !(s.help[b.team] > 0), g = others ? 4.5 : gap;
  go(b, h.x + h.vx * lead + ux * g, h.z + h.vz * lead + uz * g, D > 3.2 || hot || h.sprint, 0.15); if (o.hand) { go(b, h.x - d * -8, h.z * 0.6, false, 1); return; } if (others || b.lost > 0 || b.stun > 0) return; const n = far(b, o), side = (b.x - h.x) * sin(h.psi) + (b.z - h.z) * cos(h.psi) > -0.2; if (n < 1.9 && s.rng.chance((side ? 0.5 + 1.15 * b.skill : 0.35) * dt)) tackle(s, b, false); else if (n < 4 && n > 2 && h.sprint && s.rng.chance((hot && !inBox(s, h.x, h.z, b.team) ? 0.45 : 0.2) * dt)) tackle(s, b, true);
}
/** The ball is on its way: hit it straight away? */
function first(s, b) { const d = dir(s, b.team), g = hyp(d * s.F.HL - b.x, b.z); if (b.mind.f === s.ball.n) return; b.mind.f = s.ball.n; if (g < 17 && abs(b.z) < 12 && s.rng.chance(0.45 + 0.35 * b.skill)) b.plan = { k: 'shot', p: s.rng.range(0.35, 0.75), ax: 0, az: 0, until: s.time + 0.8 }; }

// ---------- with the ball
/** How good a chance is from here: about how often it goes in. */
export function chanceAt(s, b) { const d = dir(s, b.team), gx = d * s.F.HL, D = hyp(gx - b.x, b.z), a = abs(atan2(b.z + GW, abs(gx - b.x)) - atan2(b.z - GW, abs(gx - b.x))), f = s.side[1 - b.team].filter((q) => !q.out && q.seat && (q.x - b.x) * d > 0 && abs(q.z - b.z * (1 - (q.x - b.x) / (gx - b.x || 1))) < 1.3).length; return clamp(a * 0.62 * exp(-D / 34), 0, 0.7) * 0.72 ** f; }
function onBall(s, b, dt) {
  const o = s.ball, F = s.F, d = dir(s, b.team), r = s.rng, k = b.skill, N = b.mind; if (o.hand) { const p = post(s, b, { x: b.x, z: 0 }, true); go(b, -d * (F.HL - 9), clamp(p.z, -6, 6), false, 1); if ((b.held.hold ?? 0) > (N.wait ??= r.range(0.9, 2.4))) { N.wait = null; release(s, b); } return; }
  const foe = near(s, b, s.side[1 - b.team]), tight = foe ? clamp((3.4 - foe.d) / 2.4, 0, 1) : 0, hold = b.held.hold ?? 0; N.k = (N.k ?? 0) - dt; if (N.k <= 0) {
    N.k = 0.34 - 0.2 * k + r.next() * 0.1; const up1 = b.x * d, xg = chanceAt(s, b), told = N.shoot > s.time; if (hold > 0.12 && up1 > 0 && (xg > 0.095 - 0.03 * hold + (r.next() - 0.5) * 0.05 || (told && xg > 0.02)) && r.chance(0.55 + 0.4 * k)) { const D = hyp(d * F.HL - b.x, b.z), open = keeper(s, 1 - b.team), side = open ? (open.z > b.z * 0.25 ? -1 : 1) : 1; strike(s, b, D > 13 && r.chance(0.35 * k) ? 'fine' : 'shot', clamp(0.3 + D * 0.013 + r.range(-0.14, 0.2), 0.2, 1), { ax: d * 0.4, az: side * r.range(0.45, 0.95) }); return; }
    if (up1 < -F.HL + F.box + 4 && tight > 0.55 && r.chance(0.35)) { strike(s, b, 'clear', 0.8, { ax: d, az: sign(b.z || 1) * 0.6 }); return; } if (up1 > F.HL - 20 && abs(b.z) > F.wide * 0.55) { const n = s.side[b.team].filter((q) => q !== b && !q.out && q.seat && inBox(s, q.x, q.z, 1 - b.team)).length; if (n && (tight > 0.2 || up1 > F.HL - 12 || hold > 0.8) && r.chance(0.4 + 0.18 * n)) { strike(s, b, 'lob', r.range(0.2, 0.9), {}); return; } }
    const Lm = options(s, b, k), q = Lm[0], need = 1.3 - tight * 1.1 - hold * 0.22 - (b.job === 'DF' ? 0.35 : 0); if (q && hold > 0.18 && q.v > need) { strike(s, b, q.k, q.p, { mate: q.m, ax: q.m.x - b.x, az: q.m.z - b.z }); return; }
    if (tight > 0.75 && foe && up1 > -F.HL * 0.3 && r.chance(0.10 + 0.2 * k)) { const [ux, uz] = to(b.x, b.z, foe.o.x, foe.o.z), e = r.chance(0.5) ? 1 : -1; trick(s, b, -uz * e * 0.85 + d * 0.5, ux * e * 0.85); }
    /* the way with the most room, rather forward */
    let best = -1e9, bx = d, bz = 0; for (let i = -4; i <= 4; i++) { const a = (i / 4) * 1.9 + clamp(-b.z * d * 0.012, -0.4, 0.4), x = cos(a) * d, z = sin(a) * d; let v = cos(a) * (up1 > F.HL - 14 ? 0.7 : 1.5); for (const f of s.side[1 - b.team]) { if (f.out) continue; const dx = f.x - b.x, dz = f.z - b.z, e = dx * x + dz * z; if (e < -1 || e > 12) continue; const w = hyp(dx - x * e, dz - z * e); v -= clamp(3.4 - w, 0, 3.4) * (1 - e / 13) * 0.75; } if (abs(b.z + z * 5) > F.HW - 1.5) v -= 2.5; if ((b.x + x * 4) * d > F.HL - 1) v -= 3; if (up1 > F.HL - 26) v += abs(b.z + z * 6) < abs(b.z) ? 0.45 : 0; v -= abs(atan2(sin(atan2(x, z) - b.psi), cos(atan2(x, z) - b.psi))) * 0.18; if (v > best) { best = v; bx = x; bz = z; } } N.dx = bx; N.dz = bz; N.open = best > 0.9;
  }
  const dx = N.dx ?? d, dz = N.dz ?? 0; go(b, b.x + dx * 6, b.z + dz * 6, !!N.open && tight < 0.5); b.shield = !N.open && tight > 0.7 && !b.sprint && (N.sh ??= r.chance(0.5)); if (b.shield) { go(b, b.x - dx * 3, b.z + dz * 3); }
}
/** Everybody the ball could go to, the best first: how far it gets us, how free they are, and what stands in the way. */
export function options(s, b, k = b.skill) {
  const F = s.F, d = dir(s, b.team), line = lineFor(s, b.team), out = [], r = s.rng; for (const q of s.side[b.team]) {
    if (q === b || q.out || q.fallen > 0) continue; const D = far(q, b); if (D < 4 || D > 48) continue; const f = near(s, q, s.side[1 - b.team])?.d ?? 20, gain = ((q.x - b.x) * d) / 22, gone = q.x * d > line + 0.2, n = blocked(s, b, q), noise = (r.next() - 0.5) * (1.1 - k) * 1.1, call = q.call > 0 ? 0.7 : 0; if (gone && r.chance(0.45 + 0.52 * k)) continue; const free = clamp(f, 0, 9) * 0.1; let v = 0.35 + clamp(gain, -0.7, 1.2) * 0.55 + free - n * 1.0 - max(0, D - 20) * 0.025 + noise + call; if (q.seat === 0) v -= 0.75; v += (chanceAt(s, q) - chanceAt(s, b)) * 2.2; out.push({ m: q, k: D > 27 && n ? 'lob' : 'pass', p: clamp(D / 45, 0.12, 0.8), v: v - (D > 27 && n ? -n * 0.5 + 0.25 : 0) });
    const run = (q.run && q.run.until > s.time) || (q.job === 'FW' && line - q.x * d < 5), room = F.HL - q.x * d; if ((run || q.wantsRun > s.time) && room > 12 && D < 34) { const K = keeper(s, 1 - b.team), into = { x: q.x + d * 10, z: q.z * 0.9 }, clear = near(s, { ...into, id: -1 }, s.side[1 - b.team])?.d ?? 9; void K; out.push({ m: q, k: blocked(s, b, { ...into }) ? 'lobthru' : 'thru', p: clamp(D / 40, 0.15, 0.8), v: 0.75 + clamp(clear, 0, 7) * 0.13 + noise + call - blocked(s, b, into) * 0.3 }); }
  } return out.sort((a, c) => c.v - a.v);
}
function release(s, b) { const L = options(s, b).filter((q) => q.k === 'pass' && far(q.m, b) < 34 && (near(s, q.m, s.side[1 - b.team])?.d ?? 9) > 5.5 && !blocked(s, b, q.m, 2.4)), q = L[0]; if (q && s.rng.chance(0.72)) strike(s, b, 'pass', 0.3, { mate: q.m }); else { const M = s.side[b.team].filter((e) => !e.out && e.job !== 'DF' && e.seat); strike(s, b, 'lob', 0.95, { mate: s.rng.pick(M.length ? M : s.side[b.team].filter((e) => e !== b)) }); } }

// ---------- the keeper
export function keeping(s, k, dt) {
  const o = s.ball, F = s.F, d = dir(s, k.team), gx = -d * F.HL, N = k.mind; if (k.dive || s.ball.by === k.id || k.fallen > 0) return; if (s.pens || (s.play === 'set' && s.set.k === 'pen')) { if (keeper(s, 1 - s.set.team) !== k) go(k, gx * 0.5, F.HW * 0.5); else if (k.human < 0) go(k, k.x, sin(s.time * 3) * 1.1, false, 0.1); return; } if (s.play === 'set' && s.set.id === k.id) return;
  const h = holder(s), G = o.goalward, shot = o.by < 0 && o.shot && G && G.on && sign(o.vx) === sign(gx) && s.birds[o.last]?.team !== k.team;
  if (shot) { if (N.sn !== o.kt) { N.sn = o.kt; N.err = (s.rng.next() + s.rng.next() - 1) * (1.35 - k.skill) * 4.2; N.slow = s.rng.range(0.6, 1.6); } const seen = s.time - o.kt, slow = N.slow * 0.15 + 0.2 * (1 - k.skill) * N.slow; if (seen < slow) { go(k, k.x, k.z, false, 0.1); return; } const L = path(s), i = L.findIndex((p) => (p.x - k.x) * sign(gx) >= -0.2), p = L[max(0, i)]; if (!p) return; const T = max(0.05, p.t), z = p.z + N.err * T, dz = z - k.z; if (abs(dz) > 0.7 && (abs(dz) - 0.7) / T > 3.2 * T + 1.2 && abs(dz) < 7) { if (T < 0.55 || abs(dz) > 3) { dive(s, k, z, p.y); return; } } go(k, k.x, z, true, 0.05); return; }
  /* a ball in the box that nobody has: go when we are there first */
  if (o.by < 0 && s.play === 'live') { const q = reachAt(s, k, 3.4), mine = inBox(s, q.x, q.z, k.team) && abs(q.z) < F.wide - 1; if (mine && !(o.pass && having(s) === k.team && o.to !== k.id)) { const f = min(...s.side[1 - k.team].filter((e) => !e.out).map((e) => reachAt(s, e, 3.4).t)); if (q.t < f - 0.12 || (o.to === k.id) || (abs(q.x) > F.HL - F.small && q.t < f + 0.1)) { go(k, q.x, q.z, true, 0.1); return; } } }
  const D = hyp(o.x - gx, o.z), alone = h && h.team !== k.team && D < 21 && abs(o.z) < F.wide && !s.side[k.team].some((q) => q !== k && !q.out && (q.x - gx) * d < (o.x - gx) * d - 0.5 && abs(q.z - o.z * 0.6) < 5), out = s.rush[k.team] > 0 && h && h.team !== k.team;
  if (alone || out) { const u = clamp(out ? 0.95 : (D < 13 ? 0.62 : 0.4) + 0.12 * k.skill, 0, 0.95); go(k, gx + (o.x - gx) * u, o.z * u, true, 0.1); return; }
  const off = clamp(1.3 + D * 0.05, 1.3, 7), [ux, uz] = to(gx, 0, o.x, o.z), wide = clamp(uz * off, -GW + 0.7, GW - 0.7); go(k, gx + max(0.7, ux * d * off) * d, D > 40 ? wide * 0.5 : wide, false, 0.12); N.fast = D < 24 && hyp(k.go.x - k.x, k.go.z - k.z) > 1.5;
}

// ---------- set pieces
/** Places for everybody but the taker. cut: they stand there at once. */
export function crowdIn(s, Q, cut) {
  const F = s.F, d = dir(s, Q.team), r = s.rng, A = s.side[Q.team].filter((b) => !b.out && b.id !== Q.id), D = s.side[1 - Q.team].filter((b) => !b.out), at = (b, x, z) => { b.spot = { x: clamp(x, -F.HL + 0.4, F.HL - 0.4), z: clamp(z, -F.HW + 0.6, F.HW - 0.6) }; }; for (const b of s.birds) b.spot = null; s.wall = [];
  if (Q.k === 'kickoff') for (const b of [...A, ...D]) { const p = post(s, b, { x: 0, z: 0 }, false), w = dir(s, b.team), x = -abs(p.x === 0 ? 1 : 0) + p.x * w; at(b, w * min(-1.2, x * 0.95 - (b.team === Q.team ? 2 : 4)), p.z * 1.25); } else if (Q.k === 'pen') { [...A, ...D].forEach((b, i) => { if (b.seat === 0) return at(b, (b.team === Q.team ? -d : d) * (F.HL - 1), 0); if (s.pens) at(b, -d * 2 + (b.team === 0 ? 3 : -3) , -9 + b.seat * 1.7); else at(b, d * (F.HL - F.box - 1.2 - (i % 3) * 1.6), ((i % 10) - 4.5) * 3.1); }); }
  else if (Q.k === 'corner' || (Q.k === 'free' && (Q.x * d > F.HL - 36))) {
    const X = d * F.HL, corner = Q.k === 'corner', near1 = -sign(Q.z), line = corner ? 0 : max(6, F.HL - max(Q.x * d + 9, F.HL - 11)), slots = [[5, near1 * -3.2], [8, near1 * 1], [6.5, near1 * 5], [10.5, near1 * -2], [12.5, near1 * 4.5], [F.box + 4, near1 * 2], [F.box + 3, near1 * -9]], shooters = A.filter((b) => b.seat).sort((p, q) => (q.job === 'FW') - (p.job === 'FW') || (q.S.jump - p.S.jump) || p.id - q.id), n = F.HL > 45 ? 7 : 4; shooters.forEach((b, i) => { if (i < n) { const [e, z] = slots[i]; at(b, X - d * max(e, line + 0.6), z + r.range(-0.6, 0.6)); } else { const p = post(s, b, { x: -d * 6, z: 0 }, false); at(b, d * min(p.x * d, 4), p.z); } }); const K = A.find((b) => b.seat === 0); if (K) at(K, -d * (F.HL - 9), 0);
    const men = D.filter((b) => b.seat), marks = shooters.slice(0, n), dist = hyp(X - Q.x, Q.z); let wall = corner ? 0 : dist < 32 ? (dist < 24 ? 4 : 3) : 0; if (F.HL < 45) wall = min(wall, 2); if (!marks.length) wall = 0; const [ux, uz] = to(Q.x, Q.z, X, sign(Q.z || 1) * GW * 0.35), W = []; men.sort((p, q) => (q.job === 'MF') - (p.job === 'MF') || p.id - q.id).forEach((b, i) => { if (i < wall) { const e = (i - (wall - 1) / 2) * 1.15; at(b, Q.x + ux * (F.ring + 0.2) - uz * e, Q.z + uz * (F.ring + 0.2) + ux * e); W.push(b.id); return; } const m = marks[i - wall]; if (m) { const [mx, mz] = to(m.spot.x, m.spot.z, X, 0); at(b, m.spot.x + mx * 1.35, m.spot.z + mz * 1.35); } else at(b, d * (F.HL - F.box - 8 - (i % 3) * 7), near1 * (6 - i * 2)); }); s.wall = W; const G = D.find((b) => b.seat === 0); if (G) at(G, X - d * 1.1, corner ? near1 * 0.8 : -sign(Q.z || 1) * 1);
  } else for (const b of [...A, ...D]) { if (b.seat === 0 && b.team !== Q.team) { at(b, d * (F.HL - 3), 0); continue; } const p = post(s, b, Q, b.team === Q.team); at(b, p.x, p.z); }
  if (Q.k === 'throw') { const L = A.filter((b) => b.seat).sort((p, q) => far(p, Q) - far(q, Q)).slice(0, 3); L.forEach((b, i) => at(b, Q.x + d * [6, -5, 13][i], Q.z - sign(Q.z) * [5, 7, 3][i])); }
  if (cut) for (const b of [...A, ...D]) if (b.spot) { s.spawnAt(b, b.spot.x, b.spot.z, atan2(Q.x - b.spot.x, Q.z - b.spot.z)); b.zip = 0; }
}
/** A computer takes the kick. */
export function clears(s, b, Q) {
  const r = s.rng, d = dir(s, Q.team), F = s.F, D = hyp(d * F.HL - Q.x, Q.z); if (Q.k === 'pen') return restart(s, b, 'shot', r.range(0.3, 0.72), { ax: 0, az: r.pick([-1, 1, 1, -1, 0.01]) * r.range(0.6, 1) }); if (Q.k === 'corner') { if (r.chance(0.16)) { const m = near(s, b, s.side[b.team])?.o; if (m) return restart(s, b, 'pass', 0.3, { mate: m }); } return restart(s, b, 'lob', r.range(0.15, 0.95), {}); }
  if (Q.k === 'free' && D < 29 && abs(Q.z) < 19 && r.chance(0.75)) return restart(s, b, 'fine', clamp(0.45 + D * 0.011 + r.range(-0.12, 0.12), 0, 1), { ax: d * 0.4, az: -sign(Q.z || r.next() - 0.5) * r.range(0.6, 1) }); if (Q.k === 'free' && Q.x * d > F.HL - 36) return restart(s, b, 'lob', r.range(0.2, 0.9), {}); if (Q.k === 'goal') { b.held.hold = 9; const L = options(s, b).filter((q) => q.k === 'pass' && (near(s, q.m, s.side[1 - b.team])?.d ?? 9) > 7); if (L[0] && r.chance(0.6)) return restart(s, b, 'pass', 0.4, { mate: L[0].m }); const M = s.side[b.team].filter((e) => !e.out && e.job !== 'DF' && e.seat); return restart(s, b, 'lob', 1, { mate: r.pick(M) }); }
  const L = options(s, b).filter((q) => q.k === 'pass' && (Q.k !== 'throw' || far(q.m, b) < 20)), q = L[0]; const m = q?.m ?? near(s, b, s.side[b.team])?.o; return restart(s, b, 'pass', 0.3, { mate: m });
}
/** A player who lets go of the stick is helped along: to a pass that is meant for them, and into the way when they hold the button to contain. */
export function containTo(s, b) { const o = s.ball, h = holder(s); let x, z; if (!h && o.to === b.id) ({ x, z } = reachAt(s, b, 2.4)); else if (b.contain && h && h.team !== b.team) { const d = dir(s, b.team), [ux, uz] = to(h.x, h.z, -d * s.F.HL, h.z * 0.4); x = h.x + ux * 1.9 + h.vx * 0.25; z = h.z + uz * 1.9 + h.vz * 0.25; } else return [0, 0]; const D = hyp(x - b.x, z - b.z); return D < 0.3 ? [0, 0] : [((x - b.x) / D) * min(1, D / 1.2), ((z - b.z) / D) * min(1, D / 1.2)]; }
