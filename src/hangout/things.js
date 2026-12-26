// Things to do in the districts of a hangout: the rules. What there is stands in P.things (grow.js); what is going on is in s.toys (one per thing) and on the bird: b.job (a game with a goal) and b.ride (being carried or sitting). All plain numbers, so a LAN can send it.
import { clamp, wrapAngle } from '../core/math.js';
import { RUN } from '../party/PartySim.js';
import { PLAY, RESET, skittle } from './fresh.js';
import { TOLD } from './grow.js';
import { FUN, funDrive, funStart, funToy, funWork } from './fun.js';

const hyp = Math.hypot, r2 = (n) => Math.round(n * 100) / 100, BALL = 0.95;
export const SNACK = 25, SHRIMP_PAY = 3, JOB_PAY = 40, AGAIN_PAY = 4;
const STARTS = new Set(['pop', 'dash', 'herd', 'song', 'hammer', ...Object.keys(PLAY), ...Object.keys(FUN)]);
/** Where a thing on the big wheel is at time t. */
export function seatAt(T, t) { if (!T.wheel) return [T.pose[0], T.pose[2], T.pose[1]]; const [x, z, y, r] = T.hub, a = t * 0.35; return [x + Math.sin(a) * r, y - Math.cos(a) * r - 0.9, z + 0.9]; }

export function toysOf(s) {
  const P = s.place; s.got = (s.got ?? []).filter((i) => i < (P.shrimps?.length ?? 0)); s.done ??= [];
  s.toys = (P.things ?? []).map((T) => (FUN[T.k] ? funToy(T) : PLAY[T.k] ? PLAY[T.k].toy() : T.k === 'ball' || T.k === 'pins' ? { ...(T.k === 'pins' ? { p: RESET(T), t: 0 } : {}), x: T.x, y: BALL, z: T.z, vx: 0, vy: 0, vz: 0, by: -1 } : T.k === 'dig' ? { g: s.rng.int(0, T.spots.length - 1), dug: [] } : T.k === 'pop' ? { on: 0, left: [] } : T.k === 'herd' ? { on: 0, c: [] } : T.k === 'song' ? { seq: [], lit: -1 } : T.k === 'hammer' ? { u: 0, top: 0 } : {}));
}
/** The thing under your button, for nearest(). */
export function nearThings(s, b, try1) {
  (s.place.things ?? []).forEach((T, i) => {
    if (!T.label || Math.abs(T.x - b.x) > 14 || Math.abs(T.z - b.z) > 14 || Math.abs((T.y ?? 0) - b.y) > 1.5 || (STARTS.has(T.k) && s.birds.some((q) => q.job?.i === i))) return;
    if (T.k === 'dig') return T.spots.forEach(([x, z], n) => { if (!s.toys[i].dug.includes(n)) try1('thing', i, T.label, x, z, 1.7); }); try1('thing', i, T.label, T.x, T.z, T.r);
  });
}
export const quit = (s, b, words) => { const J = b.job; if (!J) return; const G = s.toys[J.i], T = s.place.things[J.i]; if (FUN[T.k]) { Object.assign(G, funToy(T)); if (b.ride?.k === 'own') { b.ride = null; [b.x, b.z] = [T.x, T.z]; b.y = Math.max(0, T.y ?? 0); b.vx = b.vy = b.vz = 0; b.grounded = true; } } else if (PLAY[s.place.things[J.i].k]) Object.assign(G, PLAY[s.place.things[J.i].k].toy()); if (G.on) G.on = 0; if (G.seq) { G.seq = []; G.lit = -1; } if (G.c) G.c = []; if (J.walk !== undefined) b.walk = J.walk; b.job = null; if (words) { s.say(b, words, '#ff9a8a'); s.tell(b, 'bump', { force: 0.2 }); } };
function win(s, b, i, note) { const first = !s.done.includes(i); if (first) s.done.push(i); const T = s.place.things[i]; s.mark('job', b.x, b.y + 2, b.z, { id: b.id, who: b.human, i, first, name: T.name, note }); s.tell(b, 'driftTier', { tier: 3 }); quit(s, b); }

/** You pressed the button at thing i. */
export function begin(s, b, i) {
  const T = s.place.things[i], G = s.toys[i], J = (o) => { quit(s, b); b.job = { i, t: 0, n: 0, ...o }; if (T.street) { b.job.walk = b.walk; b.walk = false; } if (TOLD[T.k]) s.say(b, TOLD[T.k], '#7ff5c0'); };
  if (T.k === 'bell') { s.mark('ding', T.x, T.y + 2, T.z, { i }); return win(s, b, i); }
  if (T.k === 'zip') { b.ride = { k: 'zip', i, u: 0 }; b.job = null; return; } if (T.k === 'seat') { b.ride = { k: 'seat', i, u: 0 }; return; }
  if (T.k === 'snack') { b.zest = SNACK; s.say(b, 'Delicious! Fast feet for a while', '#7ff5c0'); s.tell(b, 'grab'); if (!s.done.includes(i)) win(s, b, i); return; }
  if (T.k === 'dig') {
    let n = -1, d = 9; T.spots.forEach(([x, z], k) => { const e = hyp(b.x - x, b.z - z); if (e < d && !G.dug.includes(k)) { d = e; n = k; } }); if (n < 0) return; const [x, z] = T.spots[n]; s.mark('dug', x, 0.4, z);
    if (n === G.g) { G.dug = []; G.g = (G.g + 1 + s.rng.int(0, T.spots.length - 2)) % T.spots.length; return win(s, b, i, 'Treasure!'); } G.dug.push(n); const e = hyp(T.spots[G.g][0] - x, T.spots[G.g][1] - z); s.say(b, e < 6.6 ? 'Hot!' : e < 9 ? 'Warm' : 'Cold', e < 6.6 ? '#ff7a5a' : e < 9 ? '#ffd21f' : '#8fd0ff'); return;
  }
  if (T.k === 'pop') { G.left = T.spots.map((_, k) => k); G.on = 1; return J({ secs: T.secs, of: T.spots.length }); }
  if (T.k === 'herd') { const n = T.n; G.on = 1; G.c = Array.from({ length: n }, (_, k) => { const a = (k / n) * 6.283 + 0.4; return [r2(T.home[0] + Math.sin(a) * 11), r2(T.home[1] + Math.cos(a) * 11), 1, 0]; }); return J({ secs: T.secs, of: n }); }
  if (FUN[T.k]) { quit(s, b); return funStart(s, T, i, b); } const F = PLAY[T.k]; if (F) { quit(s, b); const o = F.start(s, T, G, b); b.job = { i, t: 0, n: 0, secs: T.secs, ...o }; return s.say(b, F.told, '#7ff5c0'); }
  if (T.k === 'dash') return J({ secs: T.secs, of: T.path.length }); if (T.k === 'hammer') return J({ secs: 9, of: 0 });
  if (T.k === 'song') { const len = 4 + Math.min(2, Math.floor(s.done.length / 3)), q = []; while (q.length < len) { const k = s.rng.int(0, 5); if (k !== q.at(-1)) q.push(k); } G.seq = q; G.lit = -1; J({ secs: 40, of: len, show: 0, on: -1 }); }
}
/** Each step for a bird with a job. press: Square went down. Returns true if the press was used. */
export function working(s, b, press, dt) {
  const J = b.job; if (!J) return false; const T = s.place.things[J.i], G = s.toys[J.i]; J.t += dt; const far = hyp(b.x - T.x, b.z - T.z);
  if (T.k === 'dash') { const [x, y, z] = T.path[J.n], fine = T.dry || T.thin; if (T.dry && b.y < -0.2) return quit(s, b, 'Splash! Try again'), false; if (T.thin && b.y < T.y - 2) return quit(s, b, 'Off the wire! Try again'), false; if (hyp(b.x - x, b.z - z) < (fine ? 1.6 : T.air ? 2.6 : T.wide ?? 4) && Math.abs(b.y - y) < (fine ? 1.2 : T.air ? 2.8 : 5)) { J.n++; s.tell(b, 'driftTier', { tier: 1 }); s.mark('ringed', x, y + 1.6, z); if (J.n >= J.of) return win(s, b, J.i, `${J.t.toFixed(1)} seconds`), false; } }
  if (T.k === 'hammer') { G.u = r2(Math.abs(Math.sin(J.t * 2.6))); if (far > 5) return quit(s, b), false; if (press && J.t > 0.3) { G.top = G.u; s.mark('whack', T.top[0], 1, T.top[1], { u: G.u }); if (G.u > 0.9) win(s, b, J.i, 'Right to the top!'); else quit(s, b, G.u > 0.7 ? 'So close!' : 'Weak! Again?'); G.u = 0; return true; } }
  if (T.k === 'song') {
    if (J.show >= 0) { J.show += dt; const k = Math.floor((J.show - 0.7) / 0.62), on = k >= 0 && k < J.of && (J.show - 0.7) % 0.62 < 0.45 ? G.seq[k] : -1; if (on !== G.lit) { G.lit = on; if (on >= 0) s.mark('note', T.spots[on][0], 1, T.spots[on][1], { n: on }); } if (J.show > 0.9 + J.of * 0.62) { J.show = -1; J.t = 0; G.lit = -1; s.say(b, 'Your turn', '#ffd21f'); } return false; }
    let on = -1; T.spots.forEach(([x, z], k) => { if (hyp(b.x - x, b.z - z) < 1.35 && b.y < 0.6) on = k; }); if (on !== J.on) { J.on = on; G.lit = on; if (on >= 0) { s.mark('note', T.spots[on][0], 1, T.spots[on][1], { n: on }); if (on === G.seq[J.n]) { if (++J.n >= J.of) return win(s, b, J.i, 'Perfect!'), false; } else return quit(s, b, 'Wrong note! Try again'), false; } }
  }
  if (FUN[T.k]) { const used = funWork(s, T, G, b, J, dt, press, (ok, words) => (ok ? win(s, b, J.i, words) : quit(s, b, words))); if (used || b.job !== J) return !!used; }
  if (PLAY[T.k]) { const used = PLAY[T.k].work(s, T, G, b, J, dt, press, (ok, words) => (ok ? win(s, b, J.i, words) : quit(s, b, words))); if (used || b.job !== J) return !!used; }
  if (T.k === 'pop') { J.n = J.of - G.left.length; if (!G.left.length) return win(s, b, J.i), false; } if (T.k === 'herd') { J.n = G.c.filter((c) => !c[2]).length; if (J.n >= J.of) return win(s, b, J.i), false; }
  if (J.t > J.secs) quit(s, b, 'Out of time!'); else if (far > 46 && T.k !== 'dash') quit(s, b); return false;
}
/** Sitting down, or on a line. Returns true while it lasts. */
export function riding(s, b, inp, dt, hit = false) {
  const R = b.ride; if (!R) return false; const T = s.place.things[R.i], go = inp.jump && !b.held.jump, off = (inp.dash || inp.circle) && !b.held.dash; b.held.jump = !!inp.jump; b.held.dash = !!inp.dash; b.vx = b.vy = b.vz = b.speed = 0; b.grounded = true; b.near = null; R.u += dt;
  if (R.k === 'own') { const J = b.job; if (!J || J.i !== R.i) { b.ride = null; return false; } J.t += dt; const end = (ok, words) => (ok ? win(s, b, J.i, words) : quit(s, b, words)); if (off) { quit(s, b); return true; } funDrive(s, T, s.toys[R.i], b, J, inp, dt, hit, go, end); if (b.job === J && J.t > J.secs) quit(s, b, 'Out of time!'); return true; }
  if (R.k === 'zip') { const L = hyp(T.to[0] - T.x, T.to[1] - T.z), u = clamp((R.u * (6 + Math.min(12, R.u * 7))) / L, 0, 1), dx = (T.to[0] - T.x) / L, dz = (T.to[1] - T.z) / L; b.x = T.x + dx * L * u; b.z = T.z + dz * L * u; b.y = zipY(T, u); b.psi = Math.atan2(dx, dz); b.view += wrapAngle(b.psi - b.view) * Math.min(1, 3 * dt); if (u >= 1 || go) { b.ride = null; b.grounded = false; b.vx = dx * 9; b.vz = dz * 9; b.vy = go ? 5 : 0; if (u >= 1) win(s, b, R.i); } return true; }
  const [x, y, z] = seatAt(T, s.time); b.x = x; b.y = y; b.z = z; if (T.face) b.psi = Math.atan2(T.face[0] - x, T.face[1] - z); else b.psi = b.view; if (R.u > 5 && !R.paid) { R.paid = 1; if (!s.done.includes(R.i)) win(s, b, R.i); } if (R.u > 0.4 && (go || off)) { b.ride = null; b.x = T.x; b.z = T.z; b.y = 0; b.vy = 4; b.grounded = false; } return true;
}
export const zipY = (T, u) => T.y * (1 - u) + 0.6 * u + 1.6 * Math.sin(Math.PI * Math.min(1, u * 1.0)) * (u < 0.5 ? 0.6 : -0.6) * (1 - u);
/** Everything that moves by itself, and what is picked up by walking into it. bump(o, r): keeps a round thing out of walls. */
export function toysStep(s, dt, bump) {
  const P = s.place, X = P.things ?? [];
  for (const b of s.birds) { if (b.zest > 0) b.zest -= dt; if (b.act) { if (b.job) quit(s, b); continue; } (P.shrimps ?? []).forEach(([x, y, z], i) => { if (Math.abs(x - b.x) < 1.6 && Math.abs(z - b.z) < 1.6 && Math.abs(b.y + 1.2 - y) < 2 && !s.got.includes(i)) { s.got.push(i); s.mark('shrimp', x, y, z, { id: b.id, who: b.human, i }); s.tell(b, 'grab'); } }); }
  X.forEach((T, i) => {
    const G = s.toys[i];
    if (T.k === 'pop' && G.on) for (const b of s.birds) G.left = G.left.some((k) => near(T.spots[k], b)) ? G.left.filter((k) => { const hit = near(T.spots[k], b); if (hit) { const [x, y, z] = T.spots[k]; s.mark('popped', x, y, z, { k }); s.tell(b, 'grab'); } return !hit; }) : G.left;
    if (T.k === 'herd' && G.on) for (const c of G.c) { if (!c[2]) continue; let ax = 0, az = 0, hit = null; for (const b of s.birds) { const dx = c[0] - b.x, dz = c[1] - b.z, d = hyp(dx, dz) || 1; if (d < 1.7 && b.y < 1.5) hit = b; if (d < 9) { ax += dx / d / d; az += dz / d / d; } } if (hit) { c[2] = 0; s.mark('caught', c[0], 1, c[1]); s.tell(hit, 'grab'); continue; } const hx = T.home[0] - c[0], hz = T.home[1] - c[1], h = hyp(hx, hz); if (h > 15) { ax += (hx / h) * 0.35; az += (hz / h) * 0.35; } const a = hyp(ax, az); if (a > 0.02) { c[3] = r2(Math.atan2(ax, az)); const o = { x: c[0] + (ax / a) * 5.4 * dt, z: c[1] + (az / a) * 5.4 * dt, y: 0 }; bump(o, 0.5); c[0] = r2(o.x); c[1] = r2(o.z); } }
    if (T.k !== 'ball' && T.k !== 'pins') return; if (!s.birds.some((b) => Math.abs(b.x - G.x) < 60 && Math.abs(b.z - G.z) < 60) && hyp(G.vx, G.vz) < 0.1) return;
    for (const b of s.birds) { if (b.act || b.ride) continue; const dx = G.x - b.x, dz = G.z - b.z, dy = G.y - b.y - 0.9, d = hyp(dx, dz) || 1e-3; if (d < BALL + 0.75 && Math.abs(dy) < 1.7) { const v = hyp(b.vx, b.vz), k = 2.5 + v * 1.15; G.x = b.x + (dx / d) * (BALL + 0.76); G.z = b.z + (dz / d) * (BALL + 0.76); if (G.vx * dx + G.vz * dz < k * d) { G.vx = (dx / d) * k * 0.7 + b.vx * 0.5; G.vz = (dz / d) * k * 0.7 + b.vz * 0.5; G.vy = Math.max(G.vy, v > 9 ? 4 : 1.2); G.by = b.id; s.tell(b, 'bump', { force: 0.2 }); } } }
    G.vy -= 20 * dt; G.x += G.vx * dt; G.y += G.vy * dt; G.z += G.vz * dt; if (G.y < BALL) { G.y = BALL; G.vy = G.vy < -2 ? -G.vy * 0.55 : 0; } const drag = Math.exp(-(G.y <= BALL ? 0.75 : 0.1) * dt); G.vx *= drag; G.vz *= drag; if (hyp(G.vx, G.vz) < 0.15 && G.y <= BALL) G.vx = G.vz = 0;
    const o = { x: G.x, z: G.z, y: G.y - BALL }; if (bump(o, BALL)) { const nx = o.x - G.x, nz = o.z - G.z, n = hyp(nx, nz) || 1, into = (G.vx * nx + G.vz * nz) / n; if (into < 0) { G.vx -= 1.6 * into * (nx / n); G.vz -= 1.6 * into * (nz / n); } G.x = o.x; G.z = o.z; }
    if (T.k === 'pins') { const n = skittle(T, G, BALL, dt), who = s.birds[G.by]; if (n < 0 && G.t > 0 && hyp(G.x - T.x, G.z - T.z) > 26) { G.x -= G.vx * dt; G.z -= G.vz * dt; G.vx = G.vz = 0; } else if (n >= 0 || hyp(G.x - T.x, G.z - T.z) > 26) { if (who && n >= 7) win(s, who, i, n === 10 ? 'Strike!' : `${n} down!`); else if (who && n >= 0) s.say(who, `${n} down. Seven wins`, '#ffd21f'); Object.assign(G, { x: T.x, y: 5, z: T.z, vx: 0, vy: 0, vz: 0, by: -1, p: RESET(T), t: 0 }); } return; }
    const goal = G.y < 2.6 && inGoal(T, G); if (goal || hyp(G.x - T.x, G.z - T.z) > 34) { if (goal && s.birds[G.by]) { s.mark('goal', G.x, 2, G.z, { i }); win(s, s.birds[G.by], i, 'Goal!'); } Object.assign(G, { x: T.x, y: 5, z: T.z, vx: 0, vy: 0, vz: 0, by: -1 }); }
  });
}
/** Between the posts: the goals lie on one line, so the mouth is across it. */
const inGoal = (T, G) => { const [a, b] = T.goals, dx = b[0] - a[0], dz = b[1] - a[1], L = hyp(dx, dz), u = ((G.x - a[0]) * dx + (G.z - a[1]) * dz) / L, w = Math.abs((G.x - a[0]) * dz - (G.z - a[1]) * dx) / L; return w < 2.4 && (u < 0.5 || u > L - 0.5) && u > -1.4 && u < L + 1.4; };
const near = ([x, y, z], b) => hyp(b.x - x, b.z - z) < 1.9 && Math.abs(b.y + 1.4 - y) < 2.2;
export const paceOf = (T) => { let len = 0, p = [T.x, 0, T.z]; for (const g of T.path) { len += hyp(g[0] - p[0], g[2] - p[2]); p = g; } return len / T.secs / RUN; };
