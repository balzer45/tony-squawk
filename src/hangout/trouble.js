// Trouble in the city: the guns of Beak Ops, what they do to the birds in the street, and the police who come about it. No drawing.
//   b.arm: what is in your wings. b.heat: how much the police want you, 0 to 5. s.cops: the police on the street. s.shells: rockets and grenades in the air.
import { clamp, wrapAngle } from '../core/math.js';
import { GUNS } from '../party/opsGuns.js';
import { COLS, PITCH, ROWS, SAFE, X0, Z0, cityBlocks, cityFloor, cityWalls, safeAt, sideStreet, upStreet } from './city.js';
import { clearShot, facingIn, hiddenFrom, shoulder } from './cover.js';
import { ALL, around, crowdOf, lifeOf, theFolk, upset } from './townsfolk.js';

const hyp = Math.hypot, r2 = (v) => Math.round(v * 100) / 100, TOP = 3.7;
export const RACK = ['m1911', 'python', 'mp5', 'thompson', 'ak', 'm16', 'pump', 'm24', 'm249', 'rpg', 'mini'], LOBBED = ['frag', 'sauce', 'disco'], HEALTH = 100, MOST = 12, SIDE = 1.75, EYE = 3.05;
const SQUAD = [0, 2, 3, 5, 7, 10], KIT = [null, 'm1911', 'm1911', 'mp5', 'ak', 'ak'], TOUGH = [0, 60, 70, 85, 100, 125], CALLS = ['Freeze!', 'Drop it, Pinky!', 'Wings where I can see them!', 'This is the police!', 'Not on my beat!'], NABBED = 2.6;
export const starsOf = (b) => Math.max(0, Math.ceil((b.heat ?? 0) - 0.01)), gunIn = (b) => GUNS[RACK[b.arm.i]], armed = (b) => !!b.arm?.out;
export function troubleInit(s) { s.cops = []; s.shells = []; s.fires = []; s.copN = 0; s.callT = 0; for (const b of s.birds) Object.assign(b, { arm: { i: 4, out: false, cool: 0, load: 0, ammo: GUNS.ak.mag, aim: 0, lob: 0, wait: 0, was: 0, hit: -9, side: 1, sx: 1, keep: 0 }, heat: 0, lost: 0, hp: HEALTH, hurtAt: -9, nab: 0, ko: null }); }

// ---------- lines of fire
const solidAt = (s, x, y, z) => { if (y < cityFloor(x, z, y) + 0.02 || cityBlocks(x, y, z)) return true; for (const o of s.solids) if (o.h > y && o.from < y && (o.hz ? Math.abs(x - o.x) < o.hx && Math.abs(z - o.z) < o.hz : hyp(x - o.x, z - o.z) < o.hx)) return true; return false; };
/** How far a shot flies before a wall stops it. */
export function reach(s, o, d, max) { for (let t = 0.8; t < max; t += 0.6) if (solidAt(s, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)) { for (let k = 0; k < 4; k++) { t -= 0.15; if (!solidAt(s, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)) break; } return t; } return max; }
const sees = (s, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = hyp(dx, dy, dz); return d < 1 || reach(s, { x: a.x, y: a.y + 2, z: a.z }, { x: dx / d, y: dy / d, z: dz / d }, d) >= d - 0.7; };
const life = {};
/** Everybody a shot could hit: [where, what kind, which]. */
function* marks(s, x, z, r) { const V = crowdOf(s); for (let i = 0; i < ALL; i++) if (Math.abs(V.x[i] - x) < r && Math.abs(V.z[i] - z) < r && s.wild[i]?.st !== 'gone') yield [lifeOf(s, i, life), 'bird', i]; for (const c of s.cops) if (c.st !== 'gone') yield [c, 'cop', c.id]; }
function struck(s, o, d, max) {
  let best = null, bt = max; const flat = d.x * d.x + d.z * d.z || 1e-6; for (const [p, kind, id] of marks(s, o.x, o.z, max)) { const t = ((p.x - o.x) * d.x + (p.z - o.z) * d.z) / flat; if (t < 0.3 || t > bt) continue; const off = hyp(o.x + d.x * t - p.x, o.z + d.z * t - p.z), y = o.y + d.y * t - (p.y ?? 0), low = p.st === 'down'; if (off < 0.72 && y > 0 && y < (low ? 1.4 : TOP)) { bt = t; best = { kind, id, t, head: !low && y > 2.9, x: p.x, y: p.y ?? 0, z: p.z }; } } return best;
}

// ---------- hurting
function hurt(s, b, H, dmg, d, burst = false) {
  s.mark('plume', H.x, H.y + (H.head ? 3.2 : 1.8), H.z, { head: H.head, dx: r2(d.x), dy: r2(d.y ?? 0), dz: r2(d.z) }); if (b) b.arm.hit = r2(s.time); const F = H.kind === 'bird' ? theFolk()[H.id] : null, fell = (color, voice) => { s.mark('gone', H.x, H.y + 1.6, H.z, { burst, color, voice, n: H.id, a: r2(Math.atan2(d.x, d.z)) }); if (b) b.arm.fell = r2(s.time); };
  if (H.kind === 'bird') { const was = s.wild[H.id]?.hp ?? 55, hp = was - dmg; if (hp <= 0) { const w = upset(s, H.id, 'gone', { dx: d.x * 5, dz: d.z * 5, vy: 3.2, quiet: true, hp: 0 }); if (w) { w.say = null; fell('#ff8fc4', F.voice); wanted(b, 0.75); } } else { const w = upset(s, H.id, 'down', { dx: d.x * 2.5, dz: d.z * 2.5, vy: 2 }); if (w) w.hp = hp; wanted(b, 0.35); } }
  else { const c = s.cops.find((q) => q.id === H.id); if (!c) return; c.hp -= dmg; c.mad = true; wanted(b, 0.3); if (c.hp <= 0) { Object.assign(c, { st: 'gone', t: 0, v: 0, say: null }); fell('#4a72e8', (c.id % 5) / 2.5 - 1); wanted(b, 0.7); } }
}
const wanted = (b, n) => { if (!b) return; b.heat = clamp(Math.max(b.heat, 0.55) + n, 0, 5); b.lost = 0; };
/** A loud noise: whoever hears it runs, the nearest first. */
function scare(s, x, z, r, n = 9) { for (const [, i] of around(s, x, z, r, 40)) { if (n <= 0) break; const w = s.wild[i]; if (w && !['back', 'chat', 'cheer', 'gawk', 'plead', 'dance'].includes(w.st)) continue; const V = crowdOf(s), a = Math.atan2(V.x[i] - x, V.z[i] - z) + s.rng.range(-0.4, 0.4); upset(s, i, 'flee', { dx: Math.sin(a) * 6.4, dz: Math.cos(a) * 6.4, a, long: s.rng.range(5, 9), turn: 0, quiet: s.rng.range(0, 1) > 0.4 }); n--; } }
/** Taking part in an attraction, or inside a building: out of reach of the street. */
const unseen = (b) => !!b.act || b.x > 8000;
function harm(s, b, dmg, why) { if (b.ko || unseen(b) || b.safe > 0 || inSafe(b)) return; b.hp -= dmg; b.hurtAt = r2(s.time); s.tell(b, 'hurt'); if (b.hp <= 0) drop(s, b, why); }
/** At home on the plaza: nobody can touch you there, and your guns stay away. */
export const inSafe = (b) => !unseen(b) && safeAt(b.x, b.z);
/** Out cold, or caught: a short lie-down, a fine, and back on your feet some streets away. */
function drop(s, b, why) { b.ko = { t: 0, why }; b.hp = Math.max(0, b.hp); b.race = null; b.near = null; b.vx = b.vz = b.speed = 0; b.finished = false; b.arm.out = false; b.cover = null; b.low = 0; s.mark('gone', b.x, b.y + 1.6, b.z, { color: b.color, a: r2(b.psi), n: b.id, quiet: why === 'nab' }); if (why !== 'nab') s.mark('ark', b.x, b.y + 2, b.z, { id: b.id }); s.mark('fine', b.x, 0, b.z, { id: b.id, who: b.human, why }); }
function boom(s, x, y, z, b, r, dmg) {
  s.mark('blast', x, y, z); for (const [p, kind, id] of [...marks(s, x, z, r)].map(([p, k, i]) => [{ ...p }, k, i])) { const d = hyp(p.x - x, p.z - z); if (d > r || Math.abs((p.y ?? 0) - y) > 6) continue; hurt(s, b, { kind, id, x: p.x, y: p.y ?? 0, z: p.z, head: false }, dmg * (1 - (d / r) * 0.6), { x: ((p.x - x) / (d || 1)) * 2, y: 0.5, z: ((p.z - z) / (d || 1)) * 2 }, d < r * 0.45); }
  for (const o of s.birds) { const d = hyp(o.x - x, o.y - y, o.z - z); if (d < r) { const k = 1 - d / r; o.vx += ((o.x - x) / (d || 1)) * 11 * k; o.vz += ((o.z - z) / (d || 1)) * 11 * k; if (o === b) harm(s, o, 60 * k, 'boom'); } } scare(s, x, z, 60, 16);
}

// ---------- your own gun
/** Where a shot of b starts and which way it goes. On foot that is the middle of the screen; while racing it finds the nearest target ahead by itself. */
export function sight(s, b) {
  if (b.race) { const f = { x: Math.sin(b.psi), z: Math.cos(b.psi) }, o = { x: b.x, y: b.y + 2.2, z: b.z }; let best = null, bd = 1e9; for (const [p, kind] of marks(s, b.x, b.z, 55)) { const dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz); if (d > 55 || d < 1 || (dx * f.x + dz * f.z) / d < 0.86 || p.st === 'down') continue; const w = d * (kind === 'cop' ? 0.35 : 1); if (w < bd && sees(s, b, { x: p.x, y: p.y ?? 0, z: p.z })) { bd = w; best = { x: dx, y: (p.y ?? 0) + 1.8 - o.y, z: dz }; } } if (!best) return { o, d: { x: f.x, y: 0, z: f.z } }; const l = hyp(best.x, best.y, best.z); return { o, d: { x: best.x / l, y: best.y / l, z: best.z / l }, on: true }; }
  const v = b.view, c = Math.cos(b.tilt), sn = Math.sin(v), cs = Math.cos(v); const w = SIDE * (b.arm.sx ?? 1); return { o: { x: b.x - cs * w, y: b.y + EYE, z: b.z + sn * w }, d: { x: sn * c, y: -Math.sin(b.tilt), z: cs * c } };
}
/** The nearest target to the middle of the screen: which way to turn to have it there. */
function aimAt(s, b, cone, far) { const S = sight(s, b); let best = null, ba = cone; for (const [p, kind] of marks(s, b.x, b.z, far)) { const dx = p.x - S.o.x, dy = (p.y ?? 0) + (p.st === 'down' ? 0.7 : 1.9) - S.o.y, dz = p.z - S.o.z, d = hyp(dx, dz); if (d > far || d < 1) continue; const yaw = wrapAngle(Math.atan2(dx, dz) - b.view), tilt = -Math.atan2(dy, d), a = hyp(yaw, (tilt - b.tilt) * 0.7) * (kind === 'cop' ? 0.6 : 1); if (a < ba && sees(s, b, { x: p.x, y: p.y ?? 0, z: p.z })) { ba = a; best = { yaw, tilt }; } } return best; }
function fire(s, b) {
  const A = b.arm, id = RACK[A.i], G = GUNS[id], S = sight(s, b); A.cool = G.burst ? G.every * 1.6 : G.every; A.ammo--; s.mark('bang', r2(S.o.x), r2(S.o.y), r2(S.o.z), { gun: id }); s.tell(b, 'shot', { gun: false }); if (!b.race) b.tilt = clamp(b.tilt - G.kick * 0.55, -0.9, 0.8);
  if (G.rocket) { s.shells.push({ id: (s.copN = (s.copN + 1) % 9999), k: 'rocket', by: b.id, x: S.o.x + S.d.x * 1.4, y: S.o.y + S.d.y * 1.4, z: S.o.z + S.d.z * 1.4, vx: S.d.x * 46, vy: S.d.y * 46, vz: S.d.z * 46, t: 0 }); wanted(b, 0.2); return scare(s, b.x, b.z, 40, 8); }
  const blind = b.cover && facingIn(b) && b.cover.out < 0.6 ? 0.075 : 0, wide = b.race ? 0.012 : G.spread[0] + (G.spread[1] - G.spread[0]) * A.aim + blind; let seen = null; for (let k = 0; k < (G.pellets ?? 1); k++) {
    const a = s.rng.range(0, 6.283), q = Math.sqrt(s.rng.range(0, 1)) * wide, d = { ...S.d }, flat = hyp(d.x, d.z) || 1; d.x += (-d.z / flat) * Math.cos(a) * q; d.z += (d.x / flat) * Math.cos(a) * q; d.y += Math.sin(a) * q; const far = reach(s, S.o, d, 95), H = struck(s, S.o, d, far), t = H?.t ?? far; if (H) { const [n, f] = G.range, u = clamp((t - n) / (f - n), 0, 1); hurt(s, b, H, (G.dmg[0] + (G.dmg[1] - G.dmg[0]) * u) * (H.head ? 1.8 : 1), d); }
    if (k < 3) { seen = [r2(S.o.x + d.x * t), r2(S.o.y + d.y * t), r2(S.o.z + d.z * t)]; s.mark('trace', r2(b.x - Math.cos(b.view) * 0.45), r2(b.y + 2.1), r2(b.z + Math.sin(b.view) * 0.45), { to: seen, wall: !H && far < 95 }); }
  }
  if (s.time - (b.loud ?? -9) > 0.5) { b.loud = r2(s.time); scare(s, b.x, b.z, 42, 8); if (around(s, b.x, b.z, 45, 1).length || s.cops.length) wanted(b, 0.12); }
}
/** One step of gun handling. Returns true while the gun keeps the bird on its own two feet. */
export function arms(s, b, p, dt) {
  const A = b.arm; A.cool = Math.max(0, A.cool - dt); A.wait = Math.max(0, A.wait - dt); A.keep = Math.max(0, (A.keep ?? 0) - dt); if (A.load > 0 && (A.load -= dt) <= 0) { A.load = 0; A.ammo = gunIn(b).mag; } const bits = (p.du ? 1 : 0) | (p.next && !p.du ? 2 : 0) | (p.prev && !p.du ? 4 : 0) | (p.dd ? 8 : 0), hit = bits & ~A.was; A.was = bits; const swap = (i) => { A.i = (i + RACK.length) % RACK.length; A.ammo = gunIn(b).mag; A.load = 0; A.cool = 0.25; A.aim = 0; };
  if (inSafe(b)) { const shot = b.race ? p.l1 && !p.du : hit & 7; if (A.out || shot) { if (A.out || s.time - (b.toldSafe ?? -9) > 3) { b.toldSafe = r2(s.time); s.say(b, 'Safe zone: guns stay away', '#7ff5c0'); } A.out = false; } A.aim = 0; A.held = true; return false; }
  if (hit & 1) A.out = !A.out; if (hit & 6) { if (!A.out) A.out = true; else if (p.keys && A.i === RACK.length - 1) { A.out = false; swap(0); } else swap(A.i + (hit & 2 ? 1 : -1)); } if (hit & 8) A.lob = (A.lob + 1) % LOBBED.length; if (hit & 15) s.tell(b, 'shift', { up: true });
  const G = gunIn(b), foot = !b.race, aim = foot && A.out && p.l2 && A.load <= 0, was = A.aim; if (foot && A.out) { const k = shoulder(s, b, solidAt, SIDE, EYE); if (k !== A.side) { A.side = k; A.keep = 0.8; } A.sx = r2(A.sx + clamp(A.side - A.sx, -5 * dt, 5 * dt)); if (Math.abs(A.sx - A.side) < 0.05) A.sx = A.side; } else A.sx = A.side = 1; A.aim = clamp(A.aim + (aim ? dt : -dt) / G.ads, 0, 1); if (aim && was === 0) { const T = aimAt(s, b, p.keys ? 1.2 : 0.2, 60); if (T) { b.view += T.yaw; b.tilt = clamp(T.tilt, -0.9, 0.8); } } else if (aim && p.keys) { const T = aimAt(s, b, 0.6, 60); if (T) { b.view += T.yaw * Math.min(1, 9 * dt); b.tilt += (T.tilt - b.tilt) * Math.min(1, 9 * dt); } }
  const pull = foot ? A.out && (p.r2 || (p.keys && p.fire)) : p.l1 && !p.du, lob = foot && A.out && p.l1 && !p.du && A.wait <= 0;
  if (pull && A.cool <= 0 && A.load <= 0 && (G.auto || !A.held || G.burst)) { if (A.ammo > 0 && clearShot(b)) fire(s, b); } A.held = !!pull; if (A.ammo <= 0 && A.load <= 0) { A.load = G.reload; s.tell(b, 'click'); }
  if (lob) { const S = sight(s, b), k = LOBBED[A.lob]; A.wait = 1.1; s.shells.push({ id: (s.copN = (s.copN + 1) % 9999), k, by: b.id, x: S.o.x, y: S.o.y, z: S.o.z, vx: S.d.x * 19 + b.vx * 0.5, vy: S.d.y * 19 + 5.5, vz: S.d.z * 19 + b.vz * 0.5, t: 0 }); }
  if (aim && A.aim > 0.8) { const S = sight(s, b), H = struck(s, S.o, S.d, 13); if (H?.kind === 'bird' && (!s.wild[H.id] || s.wild[H.id].st === 'back' || s.wild[H.id].st === 'chat')) { upset(s, H.id, 'plead', { a: Math.atan2(b.x - H.x, b.z - H.z) }); wanted(b, 0); } }
  return A.out;
}

// ---------- in the air
function flying(s, dt) {
  for (const o of s.shells) { o.t += dt; const n = 2; for (let i = 0; i < n && !o.done; i++) { const h = dt / n, x = o.x + o.vx * h, y = o.y + o.vy * h, z = o.z + o.vz * h; if (o.k !== 'rocket') o.vy -= 20 * h; const wall = solidAt(s, x, y, z); if (o.k === 'rocket') { let near = false; for (const [p] of marks(s, x, z, 1.4)) if (Math.abs((p.y ?? 0) + 1.8 - y) < 2.2 && hyp(p.x - x, p.z - z) < 1.4) near = true; if (wall || near || o.t > 3) o.done = true; else Object.assign(o, { x, y, z }); } else if (wall) { if (o.k === 'sauce') o.done = true; else if (solidAt(s, x, o.y, z)) { o.vx *= -0.35; o.vz *= -0.35; } else { o.vy = Math.abs(o.vy) * 0.35; o.vx *= 0.6; o.vz *= 0.6; } } else Object.assign(o, { x, y, z }); }
    if (!o.done && ((o.k === 'frag' && o.t > 1.9) || (o.k === 'disco' && o.t > 1.3) || o.t > 6)) o.done = true; if (!o.done) continue; const b = s.birds[o.by];
    if (o.k === 'disco') { s.mark('flash', r2(o.x), r2(o.y + 1), r2(o.z)); for (const [, i] of around(s, o.x, o.z, 17, 16)) upset(s, i, 'dance', { quiet: s.rng.range(0, 1) > 0.4, long: 8 }); for (const c of s.cops) if (c.st !== 'gone' && hyp(c.x - o.x, c.z - o.z) < 17) { c.groove = 6; c.say = 'I love this song!'; } } else if (o.k === 'sauce') { s.fires.push({ x: r2(o.x), z: r2(o.z), y: r2(cityFloor(o.x, o.z, o.y + 0.5)), t: 6, by: o.by }); s.mark('blast', o.x, o.y, o.z, { small: true }); scare(s, o.x, o.z, 35, 8); } else boom(s, r2(o.x), r2(o.y), r2(o.z), b, o.k === 'rocket' ? 8.5 : 7.5, 150);
  }
  if (s.shells.some((o) => o.done)) s.shells = s.shells.filter((o) => !o.done);
  for (const f of s.fires) { const was = f.t; f.t -= dt; if (Math.floor(was * 2.5) !== Math.floor(f.t * 2.5)) { for (const [p, kind, id] of [...marks(s, f.x, f.z, 3.6)].map(([p, k, i]) => [{ ...p }, k, i])) if (hyp(p.x - f.x, p.z - f.z) < 3.6 && Math.abs((p.y ?? 0) - f.y) < 2) hurt(s, s.birds[f.by], { kind, id, x: p.x, y: p.y ?? 0, z: p.z }, 13, { x: 0, z: 0 }); for (const b of s.birds) if (hyp(b.x - f.x, b.z - f.z) < 3.4 && Math.abs(b.y - f.y) < 1) harm(s, b, 9, 'fire'); } } if (s.fires.some((f) => f.t <= 0)) s.fires = s.fires.filter((f) => f.t > 0);
}

// ---------- the police
const W = COLS + 1, key = (i, j) => (j - Z0) * W + (i - X0), fields = new WeakMap();
const next = (i, j) => { const L = []; if (upStreet(i, j)) L.push([i, j + 1]); if (upStreet(i, j - 1)) L.push([i, j - 1]); if (sideStreet(i, j)) L.push([i + 1, j]); if (sideStreet(i - 1, j)) L.push([i - 1, j]); return L.filter(([a, b]) => a >= X0 && a <= X0 + COLS && b >= Z0 && b <= Z0 + ROWS); };
const corner = (x, z) => { let i = clamp(Math.round(x / PITCH), X0, X0 + COLS), j = clamp(Math.round(z / PITCH), Z0, Z0 + ROWS); if (next(i, j).length) return [i, j]; let best = null, bd = 1e9; for (let a = X0; a <= X0 + COLS; a++) for (let b = Z0; b <= Z0 + ROWS; b++) { const d = hyp(a * PITCH - x, b * PITCH - z); if (d < bd && next(a, b).length) { bd = d; best = [a, b]; } } return best; };
/** How many crossings away every corner of town is from this one. */
function field(s, at) { let M = fields.get(s); if (!M) fields.set(s, (M = new Map())); const k = key(...at); let F = M.get(k); if (F) return F; if (M.size > 40) M.clear(); F = new Int16Array(W * (ROWS + 1)).fill(999); F[k] = 0; const Q = [at]; for (let q = 0; q < Q.length; q++) for (const n of next(...Q[q])) if (F[key(...n)] === 999) { F[key(...n)] = F[key(...Q[q])] + 1; Q.push(n); } M.set(k, F); return F; }
function call(s, b, stars) { // a new pair of boots, from round a corner
  const [i, j] = corner(b.x, b.z); for (let k = 0; k < 14; k++) { const a = i + s.rng.int(-2, 2), c = j + s.rng.int(-2, 2), x = a * PITCH, z = c * PITCH, d = hyp(x - b.x, z - b.z); if (a < X0 || a > X0 + COLS || c < Z0 || c > Z0 + ROWS || !next(a, c).length || d < 48 || d > 165 || (k < 9 && d < 120 && Math.abs(wrapAngle(Math.atan2(x - b.x, z - b.z) - b.view)) < 0.7)) continue; s.cops.push({ id: (s.copN = (s.copN + 1) % 9999), x, y: 0, z, a: 0, v: 0, hp: TOUGH[stars], st: 'chase', t: 0, to: b.id, gun: KIT[stars], cool: 1.2, see: false, look: s.rng.range(0, 0.4), n: null, side: 0, say: null }); return; }
}
const WAITS = ['We can wait all day.', 'You have to come out sometime!', 'Nice plaza. Shame about the exits.', 'One foot over that kerb, Pinky!', 'I have a sandwich. I am not going anywhere.'], nearSafe = (c) => Math.abs(c.x) < SAFE + 6 && Math.abs(c.z) < SAFE + 6;
function police(s, dt) {
  const count = s.birds.map(() => 0); for (const c of s.cops) if (c.st !== 'gone' && c.st !== 'leave') count[c.to]++;
  s.callT -= dt; for (const b of s.birds) { const k = starsOf(b), eyes = s.cops.some((c) => c.to === b.id && c.st === 'chase' && c.see); if (b.heat > 0 && !b.act && !inSafe(b)) { b.lost = eyes ? 0 : (b.lost ?? 0) + dt; if (b.lost > 7) b.heat = Math.max(0, b.heat - dt * 0.14); }   /* on the plaza they cannot touch you, but they do not forget you either */ if (k && s.callT <= 0 && !b.ko && !unseen(b) && count[b.id] < SQUAD[k] && s.cops.length < MOST) { s.callT = 1.1; call(s, b, k); } if (b.hp < HEALTH && !b.ko && s.time - b.hurtAt > 5) b.hp = Math.min(HEALTH, b.hp + 22 * dt); }
  for (const c of s.cops) {
    c.t += dt; if (c.st === 'gone') { c.v = 0; continue; } const b = s.birds[c.to], home = inSafe(b), stars = starsOf(b), dx = b.x - c.x, dz = b.z - c.z, d = hyp(dx, dz); if ((!stars || b.ko || unseen(b)) && c.st !== 'leave') { c.st = 'leave'; c.t = 0; c.see = false; c.say = b.ko ? null : 'Nothing to see here.'; } if (c.say && (c.sayT = (c.sayT ?? 0) + dt) > 2.4) { c.say = null; c.sayT = 0; }
    if (c.groove > 0) { c.groove -= dt; c.v = 0; continue; } if ((c.look -= dt) <= 0) { c.look = 0.35; const saw = c.see; c.see = c.st === 'chase' && d < 75 && !hiddenFrom(b, c.x, c.z) && sees(s, c, b); if (c.see) c.knew = 3.5; if (c.see && !saw && !c.say && s.rng.range(0, 1) < 0.35) c.say = home ? WAITS[s.rng.int(0, WAITS.length - 1)] : CALLS[s.rng.int(0, CALLS.length - 1)]; }
    c.knew = Math.max(0, (c.knew ?? 0) - dt); const pinned = !c.see && !!b.cover && c.knew > 0 && stars >= 2 && d < 46 && !home && c.st === 'chase';   /* they saw where you went, and keep your head down for a while */
    let gx = b.x, gz = b.z; const stop = stars < 2 ? 1.4 : (c.gun === 'mp5' ? 9 : 13) + (c.id % 5) * 2.6, fights = c.see && stars >= 2 && d < 46 && !home; if (c.st === 'leave') { const n = corner(c.x + (c.x - b.x), c.z + (c.z - b.z)); gx = n[0] * PITCH; gz = n[1] * PITCH; } else if (!c.see || d > 60) { const at = corner(b.x, b.z), F = field(s, at); if (!c.n || hyp(c.n[0] * PITCH - c.x, c.n[1] * PITCH - c.z) < 6) { const here = c.n ?? corner(c.x, c.z); let best = here; if (c.n) for (const n of next(...here)) if (F[key(...n)] < F[key(...best)]) best = n; c.n = best; } if (F[key(...c.n)] > 0 || hyp(c.n[0] * PITCH - c.x, c.n[1] * PITCH - c.z) > 6) { gx = c.n[0] * PITCH + ((c.id % 3) - 1) * 2.5; gz = c.n[1] * PITCH + ((c.id % 5) - 2) * 1.4; } } else c.n = null;
    const ex = gx - c.x, ez = gz - c.z, e = hyp(ex, ez), want = home && c.st === 'chase' && nearSafe(c) ? 0 : (c.see && d < stop) || pinned ? 0 : (fights ? 6.5 : d > 45 ? 19 : 11) * (stars > 3 ? 1.12 : 1); c.v += clamp(want - c.v, -30 * dt, 16 * dt); const a = Math.atan2(ex, ez) + c.side; if (e > 0.5) { const ox = c.x, oz = c.z; c.x += Math.sin(a) * c.v * dt; c.z += Math.cos(a) * c.v * dt; if (safeAt(c.x, c.z)) { if (safeAt(ox, oz)) { const k = Math.abs(ox) > Math.abs(oz); c.x = ox + (k ? Math.sign(ox) * 9 * dt : 0); c.z = oz + (k ? 0 : (Math.sign(oz) || 1) * 9 * dt); } else { c.x = ox; c.z = oz; c.v = 0; } } }   /* the plaza is not theirs: they stop at the kerb */ if (cityWalls(c, 0.6)) c.side = clamp(c.side + dt * 4 * (c.id % 2 ? 1 : -1), -2.2, 2.2); else c.side *= Math.exp(-1.6 * dt); c.y = cityFloor(c.x, c.z, c.y);
    c.a += wrapAngle((c.see ? Math.atan2(dx, dz) : a) - c.a) * Math.min(1, 9 * dt); for (const o of s.cops) if (o !== c && o.st !== 'gone') { const q = hyp(c.x - o.x, c.z - o.z); if (q < 1.6 && q > 1e-3) { c.x += ((c.x - o.x) / q) * (1.6 - q) * 0.4; c.z += ((c.z - o.z) / q) * (1.6 - q) * 0.4; } }
    // racing into one of them works as it does on anybody else, and they remember it
    if (b.speed > 11 && d < 1.5 && b.y < 2.2 && !home) { hurt(s, b, { kind: 'cop', id: c.id, x: c.x, y: c.y, z: c.z }, b.speed * 2.2, { x: b.vx / b.speed, y: 0.3, z: b.vz / b.speed }); b.vx *= 0.8; b.vz *= 0.8; continue; }
    c.cool -= dt; if ((fights || pinned) && c.cool <= 0 && !unseen(b)) { const G = GUNS[c.gun]; c.cool = c.gun === 'm1911' ? s.rng.range(0.6, 1.1) : s.rng.range(0, 1) < 0.28 ? s.rng.range(0.9, 1.5) : G.every * 1.25; const p = clamp(0.5 - d * 0.009 - b.speed * 0.011 + (stars > 3 ? 0.07 : 0), 0.05, 0.5), ok = s.rng.range(0, 1) < p && !pinned && !hiddenFrom(b, c.x, c.z), off = ok ? 0 : 1.4; s.mark('bang', r2(c.x), 2, r2(c.z), { gun: c.gun }); s.mark('trace', r2(c.x), r2(c.y + 2.1), r2(c.z), { to: [r2(b.x + s.rng.range(-off, off)), r2(b.y + 1.8 + s.rng.range(-off, off)), r2(b.z + s.rng.range(-off, off))] }); if (ok) harm(s, b, c.gun === 'm1911' ? 9 : c.gun === 'ak' ? 7 : 5, 'shot'); scare(s, c.x, c.z, 22, 2); }
  }
  for (const b of s.birds) { const on = !b.ko && !inSafe(b) && b.speed < 4 && starsOf(b) > 0 && s.cops.some((c) => c.st === 'chase' && !(c.groove > 0) && hyp(c.x - b.x, c.z - b.z) < NABBED && Math.abs(c.y - b.y) < 1.5); b.nab = clamp((b.nab ?? 0) + (on ? dt / 2.2 : -dt), 0, 1); if (b.nab >= 1) { b.nab = 0; drop(s, b, 'nab'); } }
  const gone = (c) => (c.st === 'gone' && c.t > 12) || (c.st === 'leave' && (c.t > 25 || s.birds.every((b) => hyp(b.x - c.x, b.z - c.z) > 65))) || (c.st === 'chase' && hyp(s.birds[c.to].x - c.x, s.birds[c.to].z - c.z) > 230); if (s.cops.some(gone)) s.cops = s.cops.filter((c) => !gone(c));
}
/** Lying there. Returns true while it lasts. */
export function outCold(s, b, dt) {
  const K = b.ko; if (!K) return false; K.t += dt; b.vx = b.vz = b.speed = 0; b.near = null; b.y = Math.max(cityFloor(b.x, b.z, b.y), b.y - 9 * dt); if (K.t < 3.4) return true;
  let at = [0, -64]; for (let k = 0; k < 30; k++) { const [i, j] = corner(b.x + s.rng.range(-190, 190), b.z + s.rng.range(-190, 190)), p = { x: i * PITCH + 9.4, y: 0, z: j * PITCH + 9.4 }, d = hyp(p.x - b.x, p.z - b.z); if (d > 90 && !cityWalls(p, 0.9)) { at = [p.x, p.z]; break; } } s.spawnAt(b, at[0], at[1], Math.PI); b.view = Math.PI; b.tilt = 0.2; b.ko = null; b.cover = null; b.hp = HEALTH; b.heat = 0; b.lost = 0; b.safe = 2; b.stride = 0; return true;
}
export function troubleStep(s, dt) { for (const b of s.birds) if (b.rams) { b.rams = 0; if (around(s, b.x, b.z, 30, 3).length > 1) wanted(b, 0.22); } if (s.shells.length || s.fires.length) flying(s, dt); police(s, dt); }
