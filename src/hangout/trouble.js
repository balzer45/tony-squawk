// Trouble in the city: the guns of Beak Ops, what they do to the birds in the street, and lying on the ground after it. The police are in police.js. No drawing.
//   b.arm: what is in your wings. s.shells: rockets and grenades in the air.
import { clamp, wrapAngle } from '../core/math.js';
import { GUNS } from '../party/opsGuns.js';
import { PITCH, cityBlocks, cityFloor, cityWalls, safeAt } from './city.js';
import { hiddenFrom, clearShot, facingIn, shoulder } from './cover.js';
import { MOST, corner, crime, police } from './police.js';
import { ALL, around, crowdOf, lifeOf, theFolk, upset } from './townsfolk.js';

const hyp = Math.hypot, r2 = (v) => Math.round(v * 100) / 100, TOP = 3.7;
export const RACK = ['m1911', 'python', 'mp5', 'thompson', 'ak', 'm16', 'pump', 'm24', 'm249', 'rpg', 'mini'], LOBBED = ['frag', 'sauce', 'disco'], HEALTH = 100, SIDE = 1.75, EYE = 3.05;
export { MOST };
export const starsOf = (b) => Math.max(0, Math.ceil((b.heat ?? 0) - 0.01)), gunIn = (b) => GUNS[RACK[b.arm.i]], armed = (b) => !!b.arm?.out;
export function troubleInit(s) { s.cops = []; s.shells = []; s.fires = []; s.blocks = []; s.sky = null; s.copN = 0; s.callT = 0; s.beatT = 0; s.eyeT = 0; for (const b of s.birds) Object.assign(b, { arm: { i: 4, out: false, cool: 0, load: 0, ammo: GUNS.ak.mag, aim: 0, lob: 0, wait: 0, was: 0, hit: -9, side: 1, sx: 1, keep: 0 }, heat: 0, lost: 0, stars: 0, still: 0, due: null, tip: null, seen: null, hp: HEALTH, hurtAt: -9, nab: 0, ko: null }); }

// The host owns both percentages. A missing setting never enables friendly fire.
export function pvpRules({ pvp, pvpMelee, pvpGuns } = {}) {
  const pct = (v) => [0, 25, 50, 75, 100, 150, 200].includes(v) ? v : 100;
  return pvp === true ? { melee: pct(pvpMelee), guns: pct(pvpGuns) } : null;
}
export function pvpDamage(s, b, o, type, damage) {
  if (!s.pvp?.[type] || !b || !o || b === o || b.human < 0 || o.human < 0 || b.ko || o.ko || b.talk || o.talk || o.job || o.rod || o.ride || o.slam || unseen(b) || unseen(o) || inSafe(b) || inSafe(o) || b.safe > 0 || o.safe > 0) return 0;
  return damage * s.pvp[type] / 100;
}
// ---------- lines of fire
const solidAt = (s, x, y, z) => { if (y < cityFloor(x, z, y) + 0.02 || cityBlocks(x, y, z)) return true; for (const o of s.solids) if (o.h > y && o.from < y && (o.hz ? Math.abs(x - o.x) < o.hx && Math.abs(z - o.z) < o.hz : hyp(x - o.x, z - o.z) < o.hx)) return true; return false; };
/** How far a shot flies before a wall stops it. */
export function reach(s, o, d, max) { for (let t = 0.8; t < max; t += 0.6) if (solidAt(s, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)) { for (let k = 0; k < 4; k++) { t -= 0.15; if (!solidAt(s, o.x + d.x * t, o.y + d.y * t, o.z + d.z * t)) break; } return t; } return max; }
export const sees = (s, a, b) => { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = hyp(dx, dy, dz); return d < 1 || reach(s, { x: a.x, y: a.y + 2, z: a.z }, { x: dx / d, y: dy / d, z: dz / d }, d) >= d - 0.7; };
const life = {};
/** Everybody a shot could hit: [where, what kind, which]. */
function* marks(s, x, z, r, shooter) { if (shooter && s.pvp?.guns) for (const o of s.birds) if (pvpDamage(s, shooter, o, 'guns', 1) && !hiddenFrom(o, x, z)) yield [o, 'player', o.id]; const V = crowdOf(s); for (let i = 0; i < ALL; i++) if (Math.abs(V.x[i] - x) < r && Math.abs(V.z[i] - z) < r && s.wild[i]?.st !== 'gone') yield [lifeOf(s, i, life), 'bird', i]; for (const c of s.cops) if (c.st !== 'gone') yield [c, 'cop', c.id]; }
function struck(s, o, d, max, shooter) {
  let best = null, bt = max; const flat = d.x * d.x + d.z * d.z || 1e-6; for (const [p, kind, id] of marks(s, o.x, o.z, max, shooter)) { const t = ((p.x - o.x) * d.x + (p.z - o.z) * d.z) / flat; if (t < 0.3 || t > bt) continue; const off = hyp(o.x + d.x * t - p.x, o.z + d.z * t - p.z), y = o.y + d.y * t - (p.y ?? 0), low = p.st === 'down'; if (off < 0.72 && y > 0 && y < (low ? 1.4 : TOP)) { bt = t; best = { kind, id, t, head: !low && y > 2.9, x: p.x, y: p.y ?? 0, z: p.z }; } } return best;
}

// ---------- hurting
export function hurt(s, b, H, dmg, d, burst = false) {
  if (H.kind === 'player') {
    const target = s.birds[H.id], hit = pvpDamage(s, b, target, 'guns', dmg);
    if (hit) { harm(s, target, hit, 'pvp'); b.arm.hit = r2(s.time); }
    return;
  }
  s.mark('plume', H.x, H.y + (H.head ? 3.2 : 1.8), H.z, { head: H.head, dx: r2(d.x), dy: r2(d.y ?? 0), dz: r2(d.z) }); if (b) b.arm.hit = r2(s.time); const F = H.kind === 'bird' ? theFolk()[H.id] : null, fell = (color, voice) => { s.mark('gone', H.x, H.y + 1.6, H.z, { burst, color, voice, n: H.id, a: r2(Math.atan2(d.x, d.z)) }); if (b) b.arm.fell = r2(s.time); };
  if (H.kind === 'bird') { if (b?.human >= 0) s.grudge?.(H.id, b, 'shot', s.rng.range(0, 1)); const was = s.wild[H.id]?.hp ?? 55, hp = was - dmg; if (hp <= 0) { const w = upset(s, H.id, 'gone', { dx: d.x * 5, dz: d.z * 5, vy: 3.2, quiet: true, hp: 0 }); if (w) { w.say = null; fell('#ff8fc4', F.voice); crime(s, b, 0.75, 25); } } else { const w = upset(s, H.id, 'down', { dx: d.x * 2.5, dz: d.z * 2.5, vy: 2 }); if (w) w.hp = hp; crime(s, b, 0.35, 25); } }
  else { const c = s.cops.find((q) => q.id === H.id); if (!c) return; c.hp -= dmg; crime(s, b, 0.3, 30, c.id); if (c.hp <= 0) { Object.assign(c, { st: 'gone', t: 0, v: 0, say: null }); fell('#4a72e8', (c.id % 5) / 2.5 - 1); crime(s, b, 0.7, 30); } }
}
/** A loud noise: whoever hears it runs, the nearest first. */
export function scare(s, x, z, r, n = 9) { for (const [, i] of around(s, x, z, r, 40)) { if (n <= 0) break; const w = s.wild[i]; if (w && !['back', 'chat', 'cheer', 'gawk', 'plead', 'dance'].includes(w.st)) continue; const V = crowdOf(s), a = Math.atan2(V.x[i] - x, V.z[i] - z) + s.rng.range(-0.4, 0.4); upset(s, i, 'flee', { dx: Math.sin(a) * 6.4, dz: Math.cos(a) * 6.4, a, long: s.rng.range(5, 9), turn: 0, quiet: s.rng.range(0, 1) > 0.4 }); n--; } }
/** Taking part in an attraction, or inside a building: out of reach of the street. */
export const unseen = (b) => !!b.act || b.x > 8000;
export function harm(s, b, dmg, why) { if (b.ko || unseen(b) || b.safe > 0 || inSafe(b)) return; b.hp -= dmg; b.hurtAt = r2(s.time); s.tell(b, 'hurt'); if (b.hp <= 0) drop(s, b, why); }
/** At home on the plaza: nobody can touch you there, and your guns stay away. */
export const inSafe = (b) => !unseen(b) && safeAt(b.x, b.z);
/** Out cold, or caught: a short lie-down, a fine, and back on your feet some streets away. */
export function drop(s, b, why) { b.ko = { t: 0, why }; b.hp = Math.max(0, b.hp); b.race = null; b.near = null; b.vx = b.vz = b.speed = 0; b.finished = false; b.arm.out = false; b.cover = null; b.low = 0; b.due = b.tip = null; s.mark('gone', b.x, b.y + 1.6, b.z, { color: b.color, a: r2(b.psi), n: b.id, quiet: why === 'nab' }); if (why !== 'nab') s.mark('ark', b.x, b.y + 2, b.z, { id: b.id }); if (why !== 'pvp') s.mark('fine', b.x, 0, b.z, { id: b.id, who: b.human, why }); }
function boom(s, x, y, z, b, r, dmg) {
  s.mark('blast', x, y, z); for (const [p, kind, id] of [...marks(s, x, z, r)].map(([p, k, i]) => [{ ...p }, k, i])) { const d = hyp(p.x - x, p.z - z); if (d > r || Math.abs((p.y ?? 0) - y) > 6) continue; hurt(s, b, { kind, id, x: p.x, y: p.y ?? 0, z: p.z, head: false }, dmg * (1 - (d / r) * 0.6), { x: ((p.x - x) / (d || 1)) * 2, y: 0.5, z: ((p.z - z) / (d || 1)) * 2 }, d < r * 0.45); }
  for (const o of s.birds) { const d = hyp(o.x - x, o.y - y, o.z - z); if (d < r) { const hit = o === b ? 60 : pvpDamage(s, b, o, 'guns', 60);
    if (!hit || (o !== b && !sees(s, { x, y, z }, o))) continue;
    const k = 1 - d / r; o.vx += ((o.x - x) / (d || 1)) * 11 * k; o.vz += ((o.z - z) / (d || 1)) * 11 * k; harm(s, o, hit * k, o === b ? 'boom' : 'pvp'); } } scare(s, x, z, 60, 16);
}

// ---------- your own gun
/** Where a shot of b starts and which way it goes. On foot that is the middle of the screen; while racing it finds the nearest target ahead by itself. */
export function sight(s, b) {
  if (b.race) { const f = { x: Math.sin(b.psi), z: Math.cos(b.psi) }, o = { x: b.x, y: b.y + 2.2, z: b.z }; let best = null, bd = 1e9; for (const [p, kind] of marks(s, b.x, b.z, 55, b)) { const dx = p.x - b.x, dz = p.z - b.z, d = hyp(dx, dz); if (d > 55 || d < 1 || (dx * f.x + dz * f.z) / d < 0.86 || p.st === 'down') continue; const w = d * (kind === 'cop' ? 0.35 : 1); if (w < bd && sees(s, b, { x: p.x, y: p.y ?? 0, z: p.z })) { bd = w; best = { x: dx, y: (p.y ?? 0) + 1.8 - o.y, z: dz }; } } if (!best) return { o, d: { x: f.x, y: 0, z: f.z } }; const l = hyp(best.x, best.y, best.z); return { o, d: { x: best.x / l, y: best.y / l, z: best.z / l }, on: true }; }
  const v = b.view, c = Math.cos(b.tilt), sn = Math.sin(v), cs = Math.cos(v); const w = SIDE * (b.arm.sx ?? 1); return { o: { x: b.x - cs * w, y: b.y + EYE, z: b.z + sn * w }, d: { x: sn * c, y: -Math.sin(b.tilt), z: cs * c } };
}
/** The nearest target to the middle of the screen: which way to turn to have it there. */
function aimAt(s, b, cone, far) { const S = sight(s, b); let best = null, ba = cone; for (const [p, kind] of marks(s, b.x, b.z, far, b)) { const dx = p.x - S.o.x, dy = (p.y ?? 0) + (p.st === 'down' ? 0.7 : 1.9) - S.o.y, dz = p.z - S.o.z, d = hyp(dx, dz); if (d > far || d < 1) continue; const yaw = wrapAngle(Math.atan2(dx, dz) - b.view), tilt = -Math.atan2(dy, d), a = hyp(yaw, (tilt - b.tilt) * 0.7) * (kind === 'cop' ? 0.6 : 1); if (a < ba && sees(s, b, { x: p.x, y: p.y ?? 0, z: p.z })) { ba = a; best = { yaw, tilt }; } } return best; }
function fire(s, b) {
  const A = b.arm, id = RACK[A.i], G = GUNS[id], S = sight(s, b); A.cool = G.burst ? G.every * 1.6 : G.every; A.ammo--; s.mark('bang', r2(S.o.x), r2(S.o.y), r2(S.o.z), { gun: id }); s.tell(b, 'shot', { gun: false }); if (!b.race) b.tilt = clamp(b.tilt - G.kick * 0.55, -0.9, 0.8);
  if (G.rocket) { s.shells.push({ id: (s.copN = (s.copN + 1) % 9999), k: 'rocket', by: b.id, x: S.o.x + S.d.x * 1.4, y: S.o.y + S.d.y * 1.4, z: S.o.z + S.d.z * 1.4, vx: S.d.x * 46, vy: S.d.y * 46, vz: S.d.z * 46, t: 0 }); crime(s, b, 0.2, 60); return scare(s, b.x, b.z, 40, 8); }
  const blind = b.cover && facingIn(b) && b.cover.out < 0.6 ? 0.075 : 0, wide = b.race ? 0.012 : G.spread[0] + (G.spread[1] - G.spread[0]) * A.aim + blind; let seen = null; for (let k = 0; k < (G.pellets ?? 1); k++) {
    const a = s.rng.range(0, 6.283), q = Math.sqrt(s.rng.range(0, 1)) * wide, d = { ...S.d }, flat = hyp(d.x, d.z) || 1; d.x += (-d.z / flat) * Math.cos(a) * q; d.z += (d.x / flat) * Math.cos(a) * q; d.y += Math.sin(a) * q; const far = reach(s, S.o, d, 95), H = struck(s, S.o, d, far, b), t = H?.t ?? far; if (H) { const [n, f] = G.range, u = clamp((t - n) / (f - n), 0, 1); hurt(s, b, H, (G.dmg[0] + (G.dmg[1] - G.dmg[0]) * u) * (H.head ? 1.8 : 1), d); }
    if (k < 3) { seen = [r2(S.o.x + d.x * t), r2(S.o.y + d.y * t), r2(S.o.z + d.z * t)]; s.mark('trace', r2(b.x - Math.cos(b.view) * 0.45), r2(b.y + 2.1), r2(b.z + Math.sin(b.view) * 0.45), { to: seen, wall: !H && far < 95 }); }
  }
  if (s.time - (b.loud ?? -9) > 0.5) { b.loud = r2(s.time); scare(s, b.x, b.z, 42, 8); crime(s, b, 0.12, 45); }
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
  if (aim && A.aim > 0.8) { const S = sight(s, b), H = struck(s, S.o, S.d, 13, b); if (H?.kind === 'bird' && (!s.wild[H.id] || s.wild[H.id].st === 'back' || s.wild[H.id].st === 'chat')) { upset(s, H.id, 'plead', { a: Math.atan2(b.x - H.x, b.z - H.z) }); crime(s, b, 0); } }
  return A.out;
}

// ---------- in the air
function flying(s, dt) {
  for (const o of s.shells) { o.t += dt; const n = 2; for (let i = 0; i < n && !o.done; i++) { const h = dt / n, x = o.x + o.vx * h, y = o.y + o.vy * h, z = o.z + o.vz * h; if (o.k !== 'rocket') o.vy -= 20 * h; const wall = solidAt(s, x, y, z); if (o.k === 'rocket') { let near = false; for (const [p] of marks(s, x, z, 1.4, s.birds[o.by])) if (Math.abs((p.y ?? 0) + 1.8 - y) < 2.2 && hyp(p.x - x, p.z - z) < 1.4) near = true; if (wall || near || o.t > 3) o.done = true; else Object.assign(o, { x, y, z }); } else if (wall) { if (o.k === 'sauce') o.done = true; else if (solidAt(s, x, o.y, z)) { o.vx *= -0.35; o.vz *= -0.35; } else { o.vy = Math.abs(o.vy) * 0.35; o.vx *= 0.6; o.vz *= 0.6; } } else Object.assign(o, { x, y, z }); }
    if (!o.done && ((o.k === 'frag' && o.t > 1.9) || (o.k === 'disco' && o.t > 1.3) || o.t > 6)) o.done = true; if (!o.done) continue; const b = s.birds[o.by];
    if (o.k === 'disco') { s.mark('flash', r2(o.x), r2(o.y + 1), r2(o.z)); for (const [, i] of around(s, o.x, o.z, 17, 16)) upset(s, i, 'dance', { quiet: s.rng.range(0, 1) > 0.4, long: 8 }); for (const c of s.cops) if (c.st !== 'gone' && hyp(c.x - o.x, c.z - o.z) < 17) { c.groove = 6; c.say = 'I love this song!'; } } else if (o.k === 'sauce') { s.fires.push({ x: r2(o.x), z: r2(o.z), y: r2(cityFloor(o.x, o.z, o.y + 0.5)), t: 6, by: o.by }); s.mark('blast', o.x, o.y, o.z, { small: true }); scare(s, o.x, o.z, 35, 8); } else boom(s, r2(o.x), r2(o.y), r2(o.z), b, o.k === 'rocket' ? 8.5 : 7.5, 150);
  }
  if (s.shells.some((o) => o.done)) s.shells = s.shells.filter((o) => !o.done);
  for (const f of s.fires) { const was = f.t; f.t -= dt; if (Math.floor(was * 2.5) !== Math.floor(f.t * 2.5)) { for (const [p, kind, id] of [...marks(s, f.x, f.z, 3.6)].map(([p, k, i]) => [{ ...p }, k, i])) if (hyp(p.x - f.x, p.z - f.z) < 3.6 && Math.abs((p.y ?? 0) - f.y) < 2) hurt(s, s.birds[f.by], { kind, id, x: p.x, y: p.y ?? 0, z: p.z }, 13, { x: 0, z: 0 }); for (const b of s.birds) if (hyp(b.x - f.x, b.z - f.z) < 3.4 && Math.abs(b.y - f.y) < 1) { const dmg = b.id === f.by ? 9 : pvpDamage(s, s.birds[f.by], b, 'guns', 9); if (dmg) harm(s, b, dmg, b.id === f.by ? 'fire' : 'pvp'); } } } if (s.fires.some((f) => f.t <= 0)) s.fires = s.fires.filter((f) => f.t > 0);
}

/** Lying there. Returns true while it lasts. */
export function outCold(s, b, dt) {
  const K = b.ko; if (!K) return false; K.t += dt; b.vx = b.vz = b.speed = 0; b.near = null; b.y = Math.max(cityFloor(b.x, b.z, b.y), b.y - 9 * dt); if (K.t < 3.4) return true;
  let at = [0, -64]; for (let k = 0; k < 30; k++) { const [i, j] = corner(b.x + s.rng.range(-190, 190), b.z + s.rng.range(-190, 190)), p = { x: i * PITCH + 9.4, y: 0, z: j * PITCH + 9.4 }, d = hyp(p.x - b.x, p.z - b.z); if (d > 90 && !cityWalls(p, 0.9)) { at = [p.x, p.z]; break; } } s.spawnAt(b, at[0], at[1], Math.PI); b.view = Math.PI; b.tilt = 0.2; b.ko = null; b.cover = null; b.hp = HEALTH; b.heat = 0; b.lost = 0; b.safe = 2; b.stride = 0; return true;
}
/** Driving-mode (race mode, not walking mode) run-over collisions on townsfolk, police, and PvP players. */
function runOver(s, dt) {
  const V = crowdOf(s);
  for (const c of s.cops) if (c.hitT > 0) c.hitT = Math.max(0, c.hitT - dt);
  for (const b of s.birds) {
    if (!b.race || b.walk || b.act || b.ride || b.ko || b.y > 2.2 || b.speed <= 5.5 || inSafe(b)) continue;
    const v = b.speed, nx = b.vx / v, nz = b.vz / v, dir = { x: nx, y: 0.45, z: nz };
    const dmg = v * 3.2, burst = v > 24;
    for (const [d, i] of around(s, b.x, b.z, 2.2, 8)) {
      if (d > 1.65) continue;
      const w0 = s.wild[i];
      if (w0?.st === 'down' || w0?.st === 'gone' || (w0?.y ?? 0) > 1.6) continue;
      const tx = V.x[i], tz = V.z[i], side = Math.sign((tx - b.x) * nz - (tz - b.z) * nx) || 1;
      hurt(s, b, { kind: 'bird', id: i, x: tx, y: w0?.y ?? 0, z: tz, head: false }, dmg, dir, burst);
      const w = s.wild[i];
      if (w) {
        const launch = Math.min(18, v * 0.72);
        w.dx = nx * launch + nz * side * 2.6;
        w.dz = nz * launch - nx * side * 2.6;
        w.vy = clamp(2.8 + v * 0.14, 3, 7.5);
      }
      s.mark('thud', r2(tx), 1.2, r2(tz), { id: b.id });
      s.tell(b, 'bump', { force: clamp(v / 28, 0.35, 1) });
      scare(s, tx, tz, 24, 5);
      b.vx *= 0.92; b.vz *= 0.92;
    }
    for (const c of s.cops) {
      if (c.st === 'gone' || c.hitT > 0) continue;
      const d = hyp(c.x - b.x, c.z - b.z);
      if (d > 1.65 || Math.abs((c.y ?? 0) - b.y) > 2.2) continue;
      c.hitT = 0.55;
      hurt(s, b, { kind: 'cop', id: c.id, x: c.x, y: c.y, z: c.z }, dmg, dir, burst);
      c.x += nx * 1.4; c.z += nz * 1.4; c.v = 0;
      s.mark('thud', r2(c.x), 1.2, r2(c.z), { id: b.id });
      s.tell(b, 'bump', { force: clamp(v / 26, 0.4, 1) });
      b.vx *= 0.86; b.vz *= 0.86;
    }
    if (s.pvp?.melee) {
      for (const o of s.birds) {
        if (o === b) continue;
        const d = hyp(o.x - b.x, o.z - b.z);
        if (d > 1.65 || Math.abs(o.y - b.y) > 2.2) continue;
        const hit = pvpDamage(s, b, o, 'melee', v * 2.5);
        if (!hit) continue;
        o.vx += nx * Math.min(16, v * 0.65); o.vz += nz * Math.min(16, v * 0.65); o.vy = Math.max(o.vy, 4.5);
        harm(s, o, hit, 'pvp');
        s.tell(b, 'bump', { force: clamp(v / 28, 0.35, 1) });
      }
    }
  }
}
export function troubleStep(s, dt) { runOver(s, dt); if (s.shells.length || s.fires.length) flying(s, dt); police(s, dt); }
