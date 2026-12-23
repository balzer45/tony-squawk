// Killstreaks, supply drops and everything else that shoots or lands by itself in Beak Ops. K is the shooter (ops.js).
import { clamp } from '../core/math.js';
import { boxAt, cast, floor } from './arena.js';
import { PACKS, STREAKS } from './opsGuns.js';

const hyp = Math.hypot, foes = (s, t) => s.birds.filter((o) => o.team !== t && !o.out && o.safe <= 0), NICE = '#7fdcff', BAD = '#ff7a7a';
const both = (s, by, ours, theirs) => s.birds.forEach((b) => { if (b === by || !s.rule.teams) { if (b === by) s.say(b, ours.replace('%', 'Your'), NICE); else s.say(b, theirs, BAD); } else s.say(b, b.team === by.team ? ours.replace('%', `${by.name}'s`) : theirs, b.team === by.team ? NICE : BAD); });

/** Every kill in one life counts towards the next streak. After the last one the ladder starts again. */
export function earn(s, b) { const n = ((b.streak - 1) % 10) + 1; for (const id of PACKS[b.pack].list) if (STREAKS[id].at === n) { b.perks.push(id); if (b.perks.length > 4) b.perks.shift(); b.perkAt = s.time; s.tell(b, 'ready', { id }); } }
export const nextStreak = (b) => { const n = b.streak % 10; return PACKS[b.pack].list.map((id) => ({ id, left: STREAKS[id].at - n })).filter((q) => q.left > 0)[0] ?? { id: PACKS[b.pack].list[0], left: 10 - n + STREAKS[PACKS[b.pack].list[0]].at }; };

/** L1: call the newest one in. */
export function call(s, b, K) {
  const id = b.perks.pop(); if (!id) return false; b.called = s.time; s.tell(b, 'boost', { tier: 2 }); s.calls = (s.calls ?? 0) + 1;
  if (id === 'radar') { s.radar[b.team] = s.time + 12; both(s, b, '% radar is up', 'Enemy radar is up'); }
  else if (id === 'jam') { s.birds.forEach((o) => { if (o.team !== b.team) o.jam = s.time + 15; }); both(s, b, '% jammer is on', 'Your radar is jammed'); }
  else if (id === 'supply') { drop(s, b.x + Math.sin(b.view) * 3, b.z + Math.cos(b.view) * 3, null, b.team); both(s, b, '% supply drop is falling', 'Enemy supply drop'); }
  else if (id === 'strike') K.airstrike(s, b);
  else if (id === 'gulls') { const list = foes(s, b.team).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z)); for (let i = 0; i < 4; i++) { const o = list[i % Math.max(1, list.length)]; s.gulls.push({ x: b.x + (i - 1.5) * 1.5, y: b.y + 6 + i, z: b.z, vx: 0, vy: 6, vz: 0, prey: o ? o.id : -1, by: b.id, t: -i * 0.5 }); } both(s, b, '% gulls are hunting', 'Angry gulls! Keep moving'); s.mark('jet', b.x, 20, b.z); }
  else if (id === 'sentry') { const x = b.x + Math.sin(b.view) * 2, z = b.z + Math.cos(b.view) * 2, on = boxAt(s, x, b.y + 0.1, z, 0.5); s.guns.push({ x: on ? b.x : x, y: floor(s, on ? b.x : x, on ? b.z : z, b), z: on ? b.z : z, yaw: b.view, tilt: 0, hp: 220, by: b.id, team: b.team, until: s.time + 45, cool: 0.6 }); both(s, b, '% sentry gun is up', 'Enemy sentry gun'); }
  else if (id === 'gunship') { s.ships.push({ a: s.rng.range(0, 6.283), x: 0, y: 19, z: 0, yaw: 0, hp: 600, by: b.id, team: b.team, until: s.time + 20, cool: 1.5 }); both(s, b, '% gunship is overhead', 'Enemy gunship! Get inside'); s.mark('jet', b.x, 20, b.z); }
  else if (id === 'plates') { s.birds.forEach((o) => { if (o.team === b.team && !o.out) o.plates = 80; }); both(s, b, '% side has armour', 'They have armour'); }
  else if (id === 'carpet') { const k = s.rng.chance(0.5) ? 1 : -1, far = s.hz - (s.nests ? 9 : 3); for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) s.strikes.push({ x: clamp(k * (i / 11 - 0.5) * 2 * (s.hx - 3) + s.rng.range(-2, 2), 2 - s.hx, s.hx - 2), z: clamp((j - 1) * far * 0.62 + s.rng.range(-6, 6), -far, far), at: s.time + 2.5 + i * 0.28, by: b.id }); both(s, b, '% bombers are on the way', 'Carpet bombing! Take cover'); s.mark('jet', b.x, 20, b.z); }
  return true;
}

/** Crates that fall from the sky. What is inside depends on luck; team -1 is anybody's. */
const LOOT = [['rpg', 'RPG-7'], ['mini', 'M134 minigun'], ['plates', 'Armour plates'], ['hot', 'Hot sauce: double damage for 15 seconds'], ['perk', 'A free killstreak']];
export function drop(s, x, z, kind = null, team = -1) { x = clamp(x, 2 - s.hx, s.hx - 2); z = clamp(z, 2 - s.hz, s.hz - 2); s.drops.push({ x, z, y: 26, ground: 0, down: false, kind: kind ?? s.rng.pick(LOOT)[0], team, t: s.time }); if (s.drops.length > 6) s.drops.shift(); }
function open(s, b, q, K) {
  if (q.kind === 'rpg' || q.kind === 'mini') K.found(s, b, q.kind); else if (q.kind === 'plates') b.plates = 100; else if (q.kind === 'hot') b.hot = s.time + 15; else { b.perks.push(s.rng.pick(['strike', 'sentry', 'gunship', 'gulls'])); b.perkAt = s.time; s.tell(b, 'ready', {}); }
  s.say(b, LOOT.find((l) => l[0] === q.kind)[1], '#ffd21f'); s.tell(b, 'boost', { tier: 2 }); s.mark('yum', q.x, q.y + 1, q.z, { color: '#ffd21f' });
}

export function stepStreaks(s, dt, K) {
  // Falling crates.
  if (s.rule.drops && !s.quiet && s.time > s.nextDrop) { s.nextDrop = s.time + s.rng.range(38, 52); const n = s.rng.pick(s.nodes.filter((p) => p.y < 0.1 && Math.abs(p.z) < s.hz * 0.45)); drop(s, n.x, n.z); s.birds.forEach((b) => s.say(b, 'Supply crate falling', '#ffd21f')); }
  if (s.drops.length) { for (const q of s.drops) { if (!q.down) { q.y -= (q.base === undefined ? 7 : 11) * dt; const f = floor(s, q.x, q.z, { y: q.y + 0.5 }); if (q.y <= f) { q.y = f; q.down = true; q.t = s.time; } } const b = q.y - (q.base ?? 0) < 5 && s.birds.find((o) => !o.out && (q.team < 0 || o.team === q.team) && hyp(o.x - q.x, o.z - q.z) < 1.9 && Math.abs(o.y - q.y) < 2.5); if (b) { q.gone = true; open(s, b, q, K); } else if (q.down && s.time - q.t > 45) q.gone = true; } s.drops = s.drops.filter((q) => !q.gone); }
  // Things with a gun of their own.
  for (const g of s.guns) {
    if (s.time > g.until || g.hp <= 0) { g.gone = true; s.mark('blast', g.x, g.y + 1, g.z, { small: true }); continue; } const p = { x: g.x, y: g.y + 1.9, z: g.z }; let best = null, bd = 30; for (const o of foes(s, g.team)) { const d = hyp(o.x - g.x, o.z - g.z); if (d < bd && K.open(s, p, o)) { bd = d; best = o; } } g.cool -= dt; if (!best) { g.yaw += Math.sin(s.time * 0.8) * 0.4 * dt; g.on = 0; continue; }
    const want = Math.atan2(best.x - g.x, best.z - g.z), off = Math.atan2(Math.sin(want - g.yaw), Math.cos(want - g.yaw)); g.yaw += clamp(off, -4 * dt, 4 * dt); g.tilt = Math.atan2(best.y + 1.6 * K.tall(best) - p.y, bd); g.on = Math.abs(off) < 0.12 ? (g.on ?? 0) + dt : 0; if (g.on > 0.25 && g.cool <= 0) { g.cool = 0.11; K.pellet(s, s.birds[g.by], p, g.yaw, g.tilt, 0.03, 9, 'sentry gun', 'm249'); }
  } if (s.guns.length) s.guns = s.guns.filter((g) => !g.gone);
  for (const g of s.ships) {
    if (g.hp <= 0) { g.gone = true; s.mark('blast', g.x, g.y, g.z); s.mark('blast', g.x, floor(s, g.x, g.z, { y: 20 }), g.z); s.birds.forEach((b) => s.say(b, 'The gunship is down', '#ffd21f')); continue; } const left = g.until - s.time; if (left < -3) { g.gone = true; continue; }
    g.a += dt * 0.32; const R = 0.52; g.x = Math.sin(g.a) * s.hx * R; g.z = Math.cos(g.a) * s.hz * R; g.y = left < 0 ? 19 - left * 14 : 19; g.yaw = g.a + Math.PI / 2; g.cool -= dt; if (left < 0 || g.cool > 0) continue; let best = null, bd = 70; for (const o of foes(s, g.team)) { const d = hyp(o.x - g.x, o.z - g.z); if (d < bd && K.open(s, g, o)) { bd = d; best = o; } } if (!best) { g.cool = 0.4; continue; }
    if (g.prey !== best.id) { g.prey = best.id; g.cool = 0.7; continue; } g.salvo = ((g.salvo ?? 0) + 1) % 9; g.cool = g.salvo === 0 ? 1.1 : 0.12; K.pellet(s, s.birds[g.by], g, Math.atan2(best.x - g.x, best.z - g.z), Math.atan2(best.y + 1.4 * K.tall(best) - g.y, bd), 0.026, 15, 'gunship', 'm249');
  } if (s.ships.length) s.ships = s.ships.filter((g) => !g.gone);
  // Gulls climb, then dive. They cannot turn on a coin, so a dash or a doorway shakes them off.
  for (const g of s.gulls) {
    g.t += dt; if (g.t < 0) continue; let o = s.birds[g.prey]; if (!o || o.out) { const L = foes(s, s.birds[g.by].team); o = L.length ? L.sort((p, q) => hyp(p.x - g.x, p.z - g.z) - hyp(q.x - g.x, q.z - g.z))[0] : null; g.prey = o ? o.id : -1; } const tx = o ? o.x : g.x, tz = o ? o.z : g.z, far = hyp(tx - g.x, tz - g.z), ty = far > 9 ? 9 : (o?.y ?? 0) + 1, d = hyp(tx - g.x, ty - g.y, tz - g.z) || 1, v = 17, k = Math.min(1, 2.6 * dt);
    g.vx += (((tx - g.x) / d) * v - g.vx) * k; g.vy += (((ty - g.y) / d) * v - g.vy) * k * 1.4; g.vz += (((tz - g.z) / d) * v - g.vz) * k; const n = hyp(g.vx, g.vy, g.vz) || 1, w = cast(s, g, { x: g.vx / n, y: g.vy / n, z: g.vz / n }, n * dt + 0.3); g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt;
    if (w.t < n * dt + 0.3 || (o && hyp(o.x - g.x, o.y + 1.2 - g.y, o.z - g.z) < 1.5) || g.t > 14) { g.gone = true; K.blast(s, g.x, Math.max(0.3, g.y), g.z, 4.2, 105, s.birds[g.by], 'angry gull'); }
  } if (s.gulls.length) s.gulls = s.gulls.filter((g) => !g.gone);
}
