// The police of the city: who walks a beat, what they see, and what they do about it. No drawing.
//   A crime counts only if an officer sees it. They then call it in, which takes a moment, and only after that you are wanted.
//   s.cops: st beat (walking the streets), check (gone to look what that noise was), chase, leave, gone. s.blocks: barriers across a street. s.sky: the helicopter.
//   b.due: what you just did, not judged yet. b.tip: somebody is calling it in. b.heat: 0 to 5, the stars. b.seen: where they last saw you, which is all the chasers know. b.lost: for how long nobody has seen you.
import { clamp, wrapAngle } from '../core/math.js';
import { GUNS } from '../party/opsGuns.js';
import { COLS, PITCH, ROWS, SAFE, X0, Z0, cityFloor, cityWalls, safeAt, sideStreet, upStreet } from './city.js';
import { hiddenFrom } from './cover.js';
import { HEALTH, armed, drop, harm, hurt, inSafe, scare, sees, starsOf, unseen } from './trouble.js';

const hyp = Math.hypot, r2 = (v) => Math.round(v * 100) / 100, key = (i, j) => (j - Z0) * (COLS + 1) + (i - X0), fields = new WeakMap();
export const MOST = 14, CALL = 1.4, LOST = 2.5, COMING = 6, SKY = 32;
const SQUAD = [0, 2, 4, 6, 8, 10], KIT = [null, 'm1911', 'm1911', 'mp5', 'ak', 'ak'], TOUGH = [60, 60, 70, 85, 100, 125], NABBED = 2.6, GAP = 8.6;
/** How long you have to stay out of sight at each number of stars, and how far from the last sighting they look for you. */
export const SEARCH = [0, 12, 18, 25, 33, 42], areaOf = (b) => 45 + clamp((b.lost ?? 0) / 20, 0, 1) * 75, hunted = (b) => (b.heat ?? 0) > 0 && (b.lost ?? 0) > LOST;
const SAY = { call: ['Dispatch, you will not believe this.', 'Dispatch! One pink suspect!', 'Calling it in!'], chase: ['Freeze!', 'Drop it, Pinky!', 'Wings where I can see them!', 'This is the police!', 'Not on my beat!'], lost: ['Where did they go?', 'I had them a second ago!', 'Check the side streets!', 'Nobody just vanishes.'], hunt: ['Come out, come out.', 'I can smell shrimp.', 'Not down here.', 'Was that a feather?'], check: ['What was that noise?', 'Who is there?', 'I heard that!'], calm: ['Must have been a car.', 'Nothing here.', 'I need a holiday.'], warn: ['Put that away. Now.', 'Is that thing real?', 'I will count to three.'], hello: ['Move along.', 'Mind how you run.', 'Lovely evening for it.', 'Keep it under forty.'], cut: ['Go round! Go round!', 'Cut them off!', 'I will take the next street!'], wait: ['We can wait all day.', 'You have to come out sometime!', 'Nice plaza. Shame about the exits.', 'One foot over that kerb, Pinky!', 'I have a sandwich. I am not going anywhere.'], over: ['Nothing to see here.', 'Back to the donuts.'], up: ['Hands up and stay there!', 'Easy now. No sudden moves.'] };
const says = (s, c, what, p = 1) => { if (!c.say && (p >= 1 || s.rng.range(0, 1) < p)) { c.say = SAY[what][s.rng.int(0, SAY[what].length - 1)]; c.sayT = 0; } };
const about = (c) => c.st !== 'gone' && c.st !== 'leave', walks = (c) => c.st === 'beat' || c.st === 'check';

// ---------- finding their way
const next = (i, j) => { const L = []; if (upStreet(i, j)) L.push([i, j + 1]); if (upStreet(i, j - 1)) L.push([i, j - 1]); if (sideStreet(i, j)) L.push([i + 1, j]); if (sideStreet(i - 1, j)) L.push([i - 1, j]); return L.filter(([a, b]) => a >= X0 && a <= X0 + COLS && b >= Z0 && b <= Z0 + ROWS); };
export const corner = (x, z) => { const i = clamp(Math.round(x / PITCH), X0, X0 + COLS), j = clamp(Math.round(z / PITCH), Z0, Z0 + ROWS); if (next(i, j).length) return [i, j]; let best = null, bd = 1e9; for (let a = X0; a <= X0 + COLS; a++) for (let b = Z0; b <= Z0 + ROWS; b++) { const d = hyp(a * PITCH - x, b * PITCH - z); if (d < bd && next(a, b).length) { bd = d; best = [a, b]; } } return best; };
/** How many crossings away every corner of town is from this one. */
function field(s, at) { let M = fields.get(s); if (!M) fields.set(s, (M = new Map())); const k = key(...at); let F = M.get(k); if (F) return F; if (M.size > 80) M.clear(); F = new Int16Array((COLS + 1) * (ROWS + 1)).fill(999); F[k] = 0; const Q = [at]; for (let q = 0; q < Q.length; q++) for (const n of next(...Q[q])) if (F[key(...n)] === 999) { F[key(...n)] = F[key(...Q[q])] + 1; Q.push(n); } M.set(k, F); return F; }
/** The next point on the way to a corner, along the streets, or null when c is there. */
function toward(s, c, at) {
  const F = field(s, at), far = (n) => hyp(n[0] * PITCH - c.x, n[1] * PITCH - c.z); if (!c.n || far(c.n) < 7) { const here = c.n ?? corner(c.x, c.z); let best = here; if (c.n) for (const n of next(...here)) if (F[key(...n)] < F[key(...best)]) best = n; c.n = best; }
  if (F[key(...c.n)] === 0 && far(c.n) < 9) return null; return [c.n[0] * PITCH + ((c.id % 3) - 1) * 2.5, c.n[1] * PITCH + ((c.id % 5) - 2) * 1.4];
}
/** A corner between near and far away from x, z where nobody sees somebody appear. */
function doorstep(s, x, z, near, far) {
  const [i, j] = corner(x, z), L = [[], []]; for (let a = Math.max(X0, i - 2); a <= Math.min(X0 + COLS, i + 2); a++) for (let c = Math.max(Z0, j - 2); c <= Math.min(Z0 + ROWS, j + 2); c++) { const X = a * PITCH, Z = c * PITCH, d = hyp(X - x, Z - z); if (d < near || d > far || safeAt(X, Z) || !next(a, c).length) continue; let hid = true, ok = true; for (const b of s.birds) { const e = hyp(X - b.x, Z - b.z); if (e < near * 0.9) ok = false; if (e < 120 && Math.abs(wrapAngle(Math.atan2(X - b.x, Z - b.z) - b.view)) < 0.8) hid = false; } if (ok && (hid || d > 80)) L[hid ? 0 : 1].push([a, c]); }
  const from = L[0].length ? L[0] : L[1]; return from.length ? from[s.rng.int(0, from.length - 1)] : null;
}
/** Which side of the street an officer walks: always the same one, but along the plaza the far side. */
const kerb = (n, odd) => (Math.abs(n) === 1 ? Math.sign(n) : odd ? 1 : -1) * GAP;
const recruit = (s, at, st, stars, to = -1) => { const c = { id: (s.copN = (s.copN + 1) % 9999), x: at[0] * PITCH, y: 0, z: at[1] * PITCH, a: 0, v: 0, hp: TOUGH[stars], st, t: 0, to, gun: KIT[Math.max(1, stars)], cool: 1.2, see: false, look: s.rng.range(0, 0.4), n: null, side: 0, say: null, role: 'after' }; if (st === 'beat') { c.x += kerb(at[0], c.id % 2); c.z += kerb(at[1], c.id % 4 > 1); } s.cops.push(c); return c; };

// ---------- crimes and witnesses
/** Something forbidden. n: how bad. loud: how far it can be heard. who: the officer it was done to, who needs no second look. */
export function crime(s, b, n, loud = 0, who = -1) { if (!b || s.policeMode === 'off') return; const D = b.due; b.due = { n: r2((D?.n ?? 0) + n), loud: Math.max(D?.loud ?? 0, loud), who: who >= 0 ? who : D?.who ?? -1 }; }
/** Whether this officer sees b right now. Walking a beat they look ahead only; a shot close by turns every head. */
export function spots(s, c, b, loud = 0) {
  if (!about(c) || c.groove > 0 || unseen(b) || b.ko) return false; const dx = b.x - c.x, dz = b.z - c.z, d = hyp(dx, dz), keen = c.st === 'chase' && !hunted(b); if (d > (keen ? 80 : 60)) return false;
  if (!keen && d > 8 && d > loud * 0.7 && Math.abs(wrapAngle(Math.atan2(dx, dz) - c.a)) > 1.15) return false; return !hiddenFrom(b, c.x, c.z) && sees(s, c, b);
}
const note = (b) => { b.seen = { x: r2(b.x), z: r2(b.z), vx: r2(b.vx), vz: r2(b.vz) }; };
const raise = (b, n, cap = 5) => { const fresh = !(b.heat > 0); b.heat = clamp(Math.max(b.heat, 0.55) + n, 0, cap); b.lost = fresh ? -COMING : 0; note(b); };
function join(s, b) { for (const c of s.cops) if (walks(c) && hyp(c.x - b.x, c.z - b.z) < 150) Object.assign(c, { st: 'chase', t: 0, to: b.id, n: null, at: null, role: 'after', gun: KIT[Math.max(1, starsOf(b))] }); }
function judge(s, b) {
  const D = b.due; b.due = null; const eyes = s.cops.filter((c) => about(c) && (c.id === D.who || spots(s, c, b, D.loud))).sort((a, c) => hyp(a.x - b.x, a.z - b.z) - hyp(c.x - b.x, c.z - b.z));
  if (eyes.length) { if (b.heat > 0) raise(b, D.n, s.policeMode === 'calm' ? 2 : 5); else if (b.tip) b.tip.n = r2(b.tip.n + D.n); else { b.tip = { id: eyes[0].id, n: D.n, t: 0 }; eyes[0].say = null; says(s, eyes[0], 'call'); } return; }
  if (!(b.heat > 0) && !b.tip && s.time - (b.clearAt ?? -99) > 1) b.slyAt = r2(s.time); for (const c of s.cops) if (walks(c) && hyp(c.x - b.x, c.z - b.z) < D.loud * 1.6) { if (c.st === 'beat') says(s, c, 'check'); Object.assign(c, { st: 'check', t: 0, at: [r2(b.x), r2(b.z)], n: null, rest: 0 }); }
}

// ---------- the chase
/** Who goes after you and who takes another street to come out ahead of you. */
function brief(s, b) {
  const k = starsOf(b), L = s.cops.filter((c) => c.st === 'chase' && c.to === b.id && c.role !== 'post').sort((a, c) => hyp(a.x - b.seen.x, a.z - b.seen.z) - hyp(c.x - b.seen.x, c.z - b.seen.z)); L.forEach((c, i) => { const role = k < 2 || i < Math.ceil(L.length / 2) || c.hot > 0 ? 'after' : ['ahead', 'left', 'right'][(i + L.length) % 3]; if (role !== c.role) { c.role = role; c.n = null; c.wait = 0; if (role !== 'after') says(s, c, 'cut', 0.4); } });
}
/** Where somebody with that task has to be: a corner of town. */
export function postOf(b, role, id = 0) {
  const K = b.seen, v = hyp(K.vx, K.vz); if (role === 'after') return corner(K.x, K.z); const a = v > 5 ? Math.atan2(K.vx, K.vz) : id * 2.4, far = v > 5 ? Math.min(180, 60 + v * 2.6) : 70, side = role === 'ahead' ? 0 : (role === 'left' ? 1 : -1) * PITCH, f = role === 'ahead' ? far : far * 0.6; let at = corner(K.x + Math.sin(a) * f + Math.cos(a) * side, K.z + Math.cos(a) * f - Math.sin(a) * side); if (safeAt(at[0] * PITCH, at[1] * PITCH)) at = corner(K.x, K.z); return at;
}
/** Another corner to search, one nobody else is searching. */
function lead(s, c, b) {
  const r = areaOf(b) + PITCH, n = Math.ceil(r / PITCH), [i, j] = corner(b.seen.x, b.seen.z), taken = new Set(s.cops.filter((o) => o !== c && o.hunt).map((o) => key(...o.hunt))); let best = null, bs = -1e9;
  for (let a = Math.max(X0, i - n); a <= Math.min(X0 + COLS, i + n); a++) for (let k = Math.max(Z0, j - n); k <= Math.min(Z0 + ROWS, j + n); k++) { const x = a * PITCH, z = k * PITCH; if (!next(a, k).length || safeAt(x, z) || hyp(x - b.seen.x, z - b.seen.z) > r) continue; const v = s.rng.range(0, 60) - hyp(x - c.x, z - c.z) * 0.3 - (taken.has(key(a, k)) ? 500 : 0) - (c.hunt?.[0] === a && c.hunt[1] === k ? 300 : 0); if (v > bs) { bs = v; best = [a, k]; } } return best ?? [i, j];
}

/** One step of somebody's legs: toward gx, gz at that pace, round what is in the way, and never onto the plaza. */
const stuck = new WeakMap();
function walk(s, c, gx, gz, want, dt, face) {
  /* in a nook between two houses, going round one way never ends: no further after a second, and they turn about and try the other way, and after that any way at all */
  let K = stuck.get(c); if (!K) stuck.set(c, (K = { x: c.x, z: c.z, t: 0, way: c.id % 2 ? 1 : -1, tries: 0, out: 0, a: 0 })); if (want < 3) { K.t = 0; K.x = c.x; K.z = c.z; } else if ((K.t += dt) > 1) { if (hyp(c.x - K.x, c.z - K.z) < 1.5) { K.way = -K.way; K.tries++; c.side = K.way * (1.2 + (K.tries % 3) * 0.9); if (K.tries > 1) { K.out = 1 + K.tries * 0.3; K.a = s.rng.range(-Math.PI, Math.PI); } } else if (!(K.out > 0)) K.tries = Math.max(0, K.tries - 0.5); K.t = 0; K.x = c.x; K.z = c.z; }
  c.v += clamp(want - c.v, -34 * dt, 18 * dt); const ex = gx - c.x, ez = gz - c.z, a = K.out > 0 && want >= 3 ? K.a : Math.atan2(ex, ez) + c.side; K.out -= dt;
  if (hyp(ex, ez) > 0.5) { const ox = c.x, oz = c.z; c.x += Math.sin(a) * c.v * dt; c.z += Math.cos(a) * c.v * dt; if (safeAt(c.x, c.z)) { if (safeAt(ox, oz)) { const k = Math.abs(ox) > Math.abs(oz); c.x = ox + (k ? Math.sign(ox) * 9 * dt : 0); c.z = oz + (k ? 0 : (Math.sign(oz) || 1) * 9 * dt); } else { c.x = ox; c.z = oz; c.v = 0; } } if (cityWalls(c, 0.6)) c.side = clamp(c.side + dt * 4 * K.way, -3, 3); else c.side *= Math.exp(-1.6 * dt); c.y = cityFloor(c.x, c.z, c.y); }
  c.a = wrapAngle(c.a + wrapAngle((face ?? (c.v > 0.3 ? a : c.a)) - c.a) * Math.min(1, 9 * dt)); for (const o of s.cops) if (o !== c && o.st !== 'gone') { const q = hyp(c.x - o.x, c.z - o.z); if (q < 1.6 && q > 1e-3) { c.x += ((c.x - o.x) / q) * (1.6 - q) * 0.4; c.z += ((c.z - o.z) / q) * (1.6 - q) * 0.4; } }
}
function beat(s, c, dt) {
  if (c.rest > 0) { c.rest -= dt; walk(s, c, c.x, c.z, 0, dt, c.a + Math.sin(c.t * 0.9) * 0.12); return; } if (!c.n) c.n = corner(c.x, c.z); const gx = c.n[0] * PITCH + kerb(c.n[0], c.id % 2), gz = c.n[1] * PITCH + kerb(c.n[1], c.id % 4 > 1);
  if (hyp(gx - c.x, gz - c.z) < 2.5 || c.t > 50) { const L = next(...c.n).filter((n) => !safeAt(n[0] * PITCH, n[1] * PITCH) && (n[0] !== c.from?.[0] || n[1] !== c.from?.[1])), to = L.length ? L[s.rng.int(0, L.length - 1)] : c.from ?? c.n; c.from = c.n; c.n = to; c.t = 0; if (s.rng.range(0, 1) < 0.4) c.rest = s.rng.range(1.5, 4); return; } walk(s, c, gx, gz, 2.7, dt);
}
function check(s, c, dt) {   // somebody heard something: they come and look, and that is all
  const [x, z] = c.at, d = hyp(x - c.x, z - c.z); if (c.t > 25 || (d < 9 && (c.rest = (c.rest ?? 0) + dt) > 4)) { c.st = 'beat'; c.t = 0; c.n = null; c.at = null; c.rest = 0; says(s, c, 'calm'); return; } if (d < 9) return walk(s, c, c.x, c.z, 0, dt, c.a + 0.25); const near = d < 60 && sees(s, c, { x, y: cityFloor(x, z, 0), z }), to = near ? [x, z] : toward(s, c, corner(x, z)) ?? [x, z]; if (near) c.n = null; walk(s, c, to[0], to[1], 8, dt);
}
function chase(s, c, b, dt) {
  const k = starsOf(b), dx = b.x - c.x, dz = b.z - c.z, d = hyp(dx, dz), home = inSafe(b), at = Math.atan2(dx, dz), yields = !armed(b) && (b.still ?? 0) > 1.2, blocked = s.cops.some((o) => o !== c && about(o) && hyp(o.x - c.x, o.z - c.z) < d - 1 && Math.abs(wrapAngle(Math.atan2(o.x - c.x, o.z - c.z) - at)) < 1 / Math.max(1.2, hyp(o.x - c.x, o.z - c.z)));
  const pinned = !c.see && !!b.cover && c.knew > 0 && k >= 2 && d < 46 && !home, fights = c.see && k >= 2 && d < 50 && !home && !yields; c.hot = Math.max(0, (c.hot ?? 0) - dt);
  const quick = Math.max(19, Math.min(b.speed * 0.98, 19 + k * 4.5));   /* the more stars, the better their runners */
  if (home && Math.abs(c.x) < SAFE + 6 && Math.abs(c.z) < SAFE + 6) walk(s, c, c.x, c.z, 0, dt, at);
  else if (c.role === 'post' && !hunted(b) && c.t < 14 && hyp(b.x - c.x, b.z - c.z) < 210) walk(s, c, c.x, c.z, 0, dt, at);
  else if (c.see && d < 65) { c.n = null; c.hunt = null; if (c.role === 'post') c.role = 'after'; if (k < 2 || yields || home) walk(s, c, b.x, b.z, d < 1.5 ? 0 : d > 20 ? quick : 11, dt, at); else {
    /* they spread out round you instead of standing in one heap, and step aside when a colleague is in the line of fire */
    const stop = (c.gun === 'mp5' ? 9 : 13) + (c.id % 4) * 2.4 + (c.hp < 30 ? 9 : 0), own = Math.atan2(-dx, -dz); let turn = blocked ? (c.id % 2 ? 0.7 : -0.7) : 0; if (!blocked) for (const o of s.cops) if (o !== c && o.st === 'chase' && o.to === c.to && o.see) { const q = wrapAngle(own - Math.atan2(o.x - b.x, o.z - b.z)); if (Math.abs(q) < 0.7) turn += (q || (c.id - o.id) * 0.01 > 0 ? Math.sign(q || 1) : -1) * (0.7 - Math.abs(q)); } turn = clamp(turn, -0.8, 0.8);
    const gx = b.x + Math.sin(own + turn) * stop, gz = b.z + Math.cos(own + turn) * stop, e = hyp(gx - c.x, gz - c.z); walk(s, c, gx, gz, e < 1.6 ? 0 : d > stop + 14 ? quick : d < stop - 4 ? 5 : 6.5, dt, at); } }
  else if (pinned) walk(s, c, c.x, c.z, 0, dt, at);
  else if (hunted(b)) {   // nobody knows where you are: every one of them searches a corner of their own, with their eyes open
    if (!c.hunt || c.rest > 1.6) { c.hunt = lead(s, c, b); c.rest = 0; says(s, c, 'hunt', 0.25); } const to = toward(s, c, c.hunt); if (to) walk(s, c, to[0], to[1], k > 2 ? 12 : 9, dt); else { c.rest = (c.rest ?? 0) + dt; walk(s, c, c.x, c.z, 0, dt, c.a + 0.3); }
  } else {
    c.hunt = null; const to = toward(s, c, postOf(b, c.role, c.id)); if (to) walk(s, c, to[0], to[1], d > 18 ? quick : 11, dt); else if (c.role !== 'after') { walk(s, c, c.x, c.z, 0, dt, at); if ((c.wait = (c.wait ?? 0) + dt) > 3) { c.hot = 6; c.role = 'after'; c.n = null; } } else walk(s, c, b.seen.x, b.seen.z, 11, dt);
  }
  // Driving-mode run-overs on cops are handled centrally in trouble.js runOver() so walking mode stays harmless.
  c.cool -= dt; if (yields && c.see && d < 30) says(s, c, 'up', 0.01); if ((fights || pinned) && !blocked && c.cool <= 0 && !unseen(b)) { const G = GUNS[c.gun]; c.cool = c.gun === 'm1911' ? s.rng.range(0.6, 1.1) : s.rng.range(0, 1) < 0.28 ? s.rng.range(0.9, 1.5) : G.every * 1.25; const p = clamp(0.48 - d * 0.009 - b.speed * 0.011 - c.v * 0.008 + (k > 3 ? 0.07 : 0), 0.05, 0.5), ok = s.rng.range(0, 1) < p && !pinned && !hiddenFrom(b, c.x, c.z), off = ok ? 0 : 1.4; s.mark('bang', r2(c.x), 2, r2(c.z), { gun: c.gun }); s.mark('trace', r2(c.x), r2(c.y + 2.1), r2(c.z), { to: [r2(b.x + s.rng.range(-off, off)), r2(b.y + 1.8 + s.rng.range(-off, off)), r2(b.z + s.rng.range(-off, off))] }); if (ok) harm(s, b, c.gun === 'm1911' ? 9 : c.gun === 'ak' ? 7 : 5, 'shot'); scare(s, c.x, c.z, 22, 2); }
}

// ---------- from three stars on: barriers. From four: the helicopter
export const BOARDS = [-4.9, -1.2, 2.5], BOARD = 3.4;
function barrier(s, b) {   // across the street you are running down, far enough ahead to see it, with a gap at one side
  const K = b.seen, up = Math.abs(K.vz) > Math.abs(K.vx), v = up ? K.vz : K.vx, dir = Math.sign(v), line = Math.round((up ? K.x : K.z) / PITCH), at = up ? K.z : K.x; if (Math.abs(v) < 13 || Math.abs((up ? K.x : K.z) - line * PITCH) > 9) return false;
  const cell = Math.floor((at + dir * 150) / PITCH), mid = (cell + 0.5) * PITCH, x = up ? line * PITCH : mid, z = up ? mid : line * PITCH; if (!(up ? upStreet(line, cell) : sideStreet(cell, line)) || safeAt(x, z) || cityFloor(x, z, 0) > 0.6 || s.blocks.some((o) => hyp(o.x - x, o.z - z) < 90)) return false;
  s.blocks.push({ id: (s.copN = (s.copN + 1) % 9999), x, z, up, s: s.rng.range(0, 1) < 0.5 ? 1 : -1, t: 0, down: 0 }); for (const q of [-1, 1]) if (s.cops.length < MOST) { const c = recruit(s, [0, 0], 'chase', starsOf(b), b.id); Object.assign(c, { role: 'post', x: x + (up ? q * 7.6 : dir * 3), z: z + (up ? dir * 3 : q * 7.6) }); } return true;
}
function barriers(s, dt) {
  for (const o of s.blocks) { o.t += dt; if (o.t < 0.7) continue; for (const b of s.birds) { if (unseen(b) || b.y > 1.3 || b.ko) continue; const across = (o.up ? b.x - o.x : b.z - o.z) * o.s, along = o.up ? b.z - o.z : b.x - o.x; if (Math.abs(along) > 1 + b.speed * dt) continue; BOARDS.forEach((q, i) => { if (o.down & (1 << i) || Math.abs(across - q) > BOARD / 2 + 0.4) return; o.down |= 1 << i; b.vx *= 0.45; b.vz *= 0.45; s.mark('thud', r2(b.x), 1, r2(b.z), { id: b.id }); }); } }
  if (s.blocks.some((o) => o.t > 26)) s.blocks = s.blocks.filter((o) => o.t <= 26);
}
function helicopter(s, dt) {
  let H = s.sky; const b = H && s.birds[H.to], stays = b && starsOf(b) > 3 && !b.ko && !unseen(b); if (!H) { const q = s.birds.find((o) => starsOf(o) > 3 && o.seen && !o.ko && !unseen(o) && !inSafe(o)); if (!q) return; const a = s.rng.range(-3, 3); s.sky = { to: q.id, x: q.x + Math.sin(a) * 230, z: q.z + Math.cos(a) * 230, a: 0, see: false, t: 0, look: 0, off: 0 }; return; }
  H.t += dt; if (!stays) { H.off += dt; H.see = false; H.x += Math.sin(H.a) * 40 * dt; H.z += Math.cos(H.a) * 40 * dt; if (H.off > 7) s.sky = null; return; } H.off = 0;
  const lost = hunted(b), r = lost ? areaOf(b) * 0.7 : 9, gx = b.seen.x + (lost ? 0 : b.seen.vx * 0.8) + Math.sin(H.t * (lost ? 0.35 : 0.6)) * r, gz = b.seen.z + (lost ? 0 : b.seen.vz * 0.8) + Math.cos(H.t * (lost ? 0.35 : 0.6)) * r, d = hyp(gx - H.x, gz - H.z), v = Math.min(d * 1.1, lost ? 22 : 46); if (d > 0.5) { H.x += ((gx - H.x) / d) * v * dt; H.z += ((gz - H.z) / d) * v * dt; H.a = wrapAngle(H.a + wrapAngle(Math.atan2(gx - H.x, gz - H.z) - H.a) * Math.min(1, 2 * dt)); }
  if ((H.look -= dt) <= 0) { H.look = 0.35; H.see = hyp(b.x - H.x, b.z - H.z) < (lost ? 17 : 48) && sees(s, { x: H.x, y: SKY - 2, z: H.z }, { x: b.x, y: b.y + 2, z: b.z }); }
}

// ---------- every step
export function police(s, dt) {
  if (s.policeMode === 'off') {
    for (const b of s.birds) {
      b.still = b.speed < 2.5 ? (b.still ?? 0) + dt : 0;
      if (b.hp < HEALTH && !b.ko && s.time - b.hurtAt > 5) b.hp = Math.min(HEALTH, b.hp + 22 * dt);
      b.due = null; b.tip = null; b.heat = 0; b.stars = 0; b.lost = 0; b.seen = null; b.nab = 0;
    }
    if (s.cops.length) s.cops = [];
    if (s.blocks.length) s.blocks = [];
    s.sky = null;
    return;
  }
  const calmMode = s.policeMode === 'calm', cap = calmMode ? 2 : 5, callTime = calmMode ? CALL * 1.6 : CALL;
  s.callT -= dt; s.beatT -= dt; const count = s.birds.map(() => 0); for (const c of s.cops) if (c.st === 'chase') count[c.to]++; const judging = (s.eyeT -= dt) <= 0; if (judging) s.eyeT = 0.2;
  for (const b of s.birds) {
    b.still = b.speed < 2.5 ? (b.still ?? 0) + dt : 0; if (b.hp < HEALTH && !b.ko && s.time - b.hurtAt > 5) b.hp = Math.min(HEALTH, b.hp + 22 * dt); if (b.due && judging) judge(s, b);
    if (b.tip) { const T = b.tip, c = s.cops.find((q) => q.id === T.id); if (!c || !about(c) || c.groove > 0) { b.tip = null; b.slyAt = r2(s.time); } else if ((T.t += dt) >= callTime) { b.tip = null; raise(b, T.n, cap); join(s, b); } }
    if (calmMode && (b.heat ?? 0) > cap) b.heat = cap;
    const k = starsOf(b); if (k > (b.stars ?? 0)) b.grew = r2(s.time); b.stars = k; if (!k) { b.lost = 0; b.seen = null; continue; } if (!b.seen) { note(b); b.lost = -COMING; } if (b.act) continue; const safe = inSafe(b);
    const eyes = s.cops.some((c) => c.to === b.id && c.st === 'chase' && c.see) || (s.sky?.to === b.id && s.sky.see); if (eyes || safe) {   /* on the plaza they cannot touch you, but they know where you are */
      b.lost = 0; note(b); } else { const was = b.lost, away = b.seen && hyp(b.x - b.seen.x, b.z - b.seen.z) > areaOf(b) + 40; b.lost += dt * (away ? 2 : 1); if (was <= LOST && b.lost > LOST) { const c = s.cops.find((q) => q.st === 'chase' && q.to === b.id); if (c) { c.say = null; says(s, c, 'lost'); } } if (b.lost > SEARCH[k]) { b.heat = 0; b.lost = 0; b.clearAt = r2(s.time); continue; } }
    const squadMax = calmMode ? Math.max(1, Math.ceil(SQUAD[k] * 0.5)) : SQUAD[k];
    if (s.callT <= 0 && !b.ko && !unseen(b)) { s.callT = 1; brief(s, b); if (!hunted(b) && count[b.id] < squadMax && s.cops.length < MOST) { const at = doorstep(s, b.seen.x, b.seen.z, 48, 165); if (at) recruit(s, at, 'chase', k, b.id); } if (k >= 3 && eyes && s.time - (b.fence ?? -9) > 9 && s.blocks.length < 3 && barrier(s, b)) b.fence = r2(s.time); }
  }
  if (s.beatT <= 0) { s.beatT = 0.7; const each = s.birds.length > 2 ? 1 : s.birds.length > 1 ? 2 : (calmMode ? 2 : 3); for (const b of s.birds) if (!unseen(b) && !b.ko && !starsOf(b) && s.cops.length < MOST - 4 && s.cops.filter((c) => walks(c) && hyp(c.x - b.x, c.z - b.z) < 170).length < each) { const at = doorstep(s, b.x, b.z, 58, 160); if (at) { recruit(s, at, 'beat', 0); break; } } }
  for (const c of s.cops) {
    c.t += dt; if (c.st === 'gone') { c.v = 0; continue; } if (c.say && (c.sayT = (c.sayT ?? 0) + dt) > 2.4) { c.say = null; c.sayT = 0; } if (c.groove > 0) { c.groove -= dt; c.v = 0; c.see = false; continue; } const b = s.birds[c.to];
    if (c.st === 'chase' && (!starsOf(b) || b.ko || unseen(b))) { Object.assign(c, { st: 'leave', t: 0, see: false, say: null, hunt: null, n: null }); if (!b.ko) says(s, c, 'over', 0.5); }
    if (walks(c)) { if (s.birds.some((q) => q.tip?.id === c.id)) { const q = s.birds.find((o) => o.tip?.id === c.id); walk(s, c, c.x, c.z, 0, dt, Math.atan2(q.x - c.x, q.z - c.z)); continue; }   // on the radio
      if ((c.look -= dt) <= 0) { c.look = 0.4; const q = s.birds.find((o) => armed(o) && !starsOf(o) && !inSafe(o) && spots(s, c, o)); if (q) { c.warn = (c.warn ?? 0) + 0.4; if (c.warn < 0.5) says(s, c, 'warn'); else if (c.warn > 3.6) { c.warn = 0; crime(s, q, 0, 0, c.id); } } else { c.warn = 0; if (c.st === 'beat' && s.birds.some((o) => hyp(o.x - c.x, o.z - c.z) < 9 && !unseen(o))) says(s, c, 'hello', 0.03); } }
      if (c.warn > 0) { const q = s.birds.reduce((a, o) => (hyp(o.x - c.x, o.z - c.z) < hyp(a.x - c.x, a.z - c.z) ? o : a)); walk(s, c, c.x, c.z, 0, dt, Math.atan2(q.x - c.x, q.z - c.z)); } else if (c.st === 'beat') beat(s, c, dt); else check(s, c, dt); continue; }
    if (c.st === 'leave') { const to = toward(s, c, corner(c.x + (c.x - b.x), c.z + (c.z - b.z))) ?? [c.x + (c.x - b.x), c.z + (c.z - b.z)]; walk(s, c, to[0], to[1], 8, dt); continue; }
    if ((c.look -= dt) <= 0) { c.look = 0.35; const saw = c.see; c.see = spots(s, c, b); if (c.see) c.knew = 3.5; if (c.see && !saw) says(s, c, inSafe(b) ? 'wait' : 'chase', 0.35); } c.knew = Math.max(0, (c.knew ?? 0) - dt); if (!b.seen) note(b); chase(s, c, b, dt);
  }
  barriers(s, dt); helicopter(s, dt);
  for (const b of s.birds) { const on = !b.ko && !inSafe(b) && b.speed < 4 && starsOf(b) > 0 && s.cops.some((c) => c.st === 'chase' && !(c.groove > 0) && hyp(c.x - b.x, c.z - b.z) < NABBED && Math.abs(c.y - b.y) < 1.5); b.nab = clamp((b.nab ?? 0) + (on ? dt / 2.2 : -dt), 0, 1); if (b.nab >= 1) { b.nab = 0; drop(s, b, 'nab'); } }
  const all = (c, r) => s.birds.every((b) => hyp(b.x - c.x, b.z - c.z) > r), gone = (c) => (c.st === 'gone' && c.t > 12) || (c.st === 'leave' && (c.t > 25 || all(c, 65))) || (walks(c) && all(c, 210)) || (c.st === 'chase' && hyp((s.birds[c.to].seen ?? s.birds[c.to]).x - c.x, (s.birds[c.to].seen ?? s.birds[c.to]).z - c.z) > 230); if (s.cops.some(gone)) s.cops = s.cops.filter((c) => !gone(c));
}
