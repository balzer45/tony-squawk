// City fights. A swing can connect once, when the tip reaches the other bird.
// Only the host rolls for an encounter. Walking into somebody never starts one.
import { around, lifeOf, theFolk, upset } from './townsfolk.js';
import { harm, inSafe, pvpDamage, sees, unseen } from './trouble.js';
import { crime } from './police.js';
import { hiddenFrom } from './cover.js';
import { safeAt } from './city.js';

export const CONTACT = 0.18, SWING = 0.46, REACH = 1.9;
export const extension = (t) => t < 0 || t > SWING ? 0 : Math.sin(Math.PI * 0.5 * (t < CONTACT ? t / CONTACT : (SWING - t) / (SWING - CONTACT))) ** 2;
const available = (b) => b && !b.ko && !b.ride && !b.talk && !b.rod && !b.slam && !b.job && !unseen(b) && !inSafe(b) && !(b.safe > 0);
const open = (s, a, b) => Math.abs(a.y - b.y) < 1.1 && !safeAt(a.x, a.z) && !safeAt(b.x, b.z) && sees(s, a, b) && !hiddenFrom(b, a.x, a.z);
const idle = (w) => !w || ['back', 'huff', 'gawk', 'cheer'].includes(w.st);
const range = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const facing = (a, b, angle) => (b.x - a.x) * Math.sin(angle) + (b.z - a.z) * Math.cos(angle) > range(a, b) * 0.55;
const canSwing = (b) => available(b) && b.grounded && !b.race && !b.cover && !b.arm.out;

// Tap L1 with empty wings. No auto-repeat when coming out of a menu or putting a gun away.
export function punch(b, input, time) {
  const tap = input.l1 && !b.arm.pressed; b.arm.pressed = !!input.l1;
  if (!tap || input.du || input.sq || input.fire || input.r1 || b.swing || !canSwing(b)) return;
  b.arm.hand = -(b.arm.hand || 1);
  b.swing = { at: time, side: b.arm.hand };
}
function challenge(s, i, b, gun) {
  const w = upset(s, i, 'fight', { quiet: true, ambush: false, target: b.id, gun, cool: 0.6, wind: 0, hand: 1, say: null });
  if (w) w.a = Math.atan2(b.x - w.x, b.z - w.z);
  return w;
}
function strike(s, b) {
  let hit = null, best = REACH;
  const tryHit = (o, id) => {
    const d = range(b, o); if (d >= best || !facing(b, o, b.psi) || !open(s, b, o)) return;
    hit = { o, id }; best = d;
  };
  for (const o of s.birds) if (pvpDamage(s, b, o, 'melee', 1) && available(o) && !o.race) tryHit(o, -1);
  for (const [, i] of around(s, b.x, b.z, REACH + 0.8)) {
    const w = s.wild[i]; if (theFolk()[i].fast || (!idle(w) && w.st !== 'fight')) continue;
    tryHit(lifeOf(s, i), i);
  }
  if (!hit) return;
  const { o, id } = hit;
  s.tell(b, 'bump', { force: 0.35 });
  if (id < 0) { harm(s, o, pvpDamage(s, b, o, 'melee', 20), 'pvp'); return; }
  let w = s.wild[id];
  if (w?.st !== 'fight') {
    w = challenge(s, id, b, false); if (!w) return;
    s.grudge?.(id, b, 'punch', 1); crime(s, b, 0.22, 6);
  }
  w.hp = (w.hp ?? 55) - 20;
  if (w.hp <= 0) {
    upset(s, id, 'down', { dx: 2 * Math.sin(b.psi), dz: 2 * Math.cos(b.psi), vy: 1.4, hp: 55 });
    s.mark('bowled', w.x, 1.4, w.z, { i: id, voice: theFolk()[id].voice });
  }
}

// One chance on sight, then leave the area before another roll. Only the bird's own rival qualifies.
function spot(s, b) {
  if (!s.rival || !available(b) || b.human < 0 || s.time < (b.scanAt ?? 0)) return;
  b.scanAt = s.time + 0.35;
  const seen = [];
  for (const [, i] of around(s, b.x, b.z, 14, 32)) {
    const kind = s.rival(i, b);
    if ((kind !== 'hot' && kind !== 'sly') || theFolk()[i].fast) continue;
    if (b.spotted?.includes(i)) { seen.push(i); continue; }
    if (!idle(s.wild[i])) continue;
    const o = lifeOf(s, i);
    if (!facing(o, b, o.psi) || !open(s, o, b)) continue;
    seen.push(i);
    if (s.rng.range(0, 1) < (kind === 'hot' ? 0.6 : 0.35)) {
      const gun = kind === 'sly';
      const w = challenge(s, i, b, gun);
      if (w) { w.ambush = true; s.say(b, theFolk()[i].name + (gun ? ' is aiming at you!' : ' wants a fight!'), '#ff8666'); }
    }
  }
  if (seen.length || b.spotted?.length) b.spotted = seen;
}
export function fightStep(s, dt) {
  for (const b of s.birds) {
    const a = b.swing;
    if (a) {
      const t = s.time - a.at;
      if (!canSwing(b) || t > SWING) b.swing = null;
      else if (!a.hit && t >= CONTACT) { a.hit = true; strike(s, b); }
    }
    spot(s, b);
  }
  for (const [key, w] of Object.entries(s.wild)) {
    if (w.st !== 'fight') continue;
    const i = +key, b = s.birds[w.target], d = b && range(w, b);
    if (!available(b) || d > 18 || w.t > 12 || (w.ambush && !s.rival?.(i, b)) || !open(s, w, b)) {
      upset(s, i, 'back', { quiet: true, wind: 0, gun: false }); continue;
    }
    w.a = Math.atan2(b.x - w.x, b.z - w.z);
    const shoot = w.gun && d > REACH;
    if (w.wind > 0) {
      w.wind = Math.max(0, w.wind - dt);
      if (!w.wind) {
        if (w.firing) {
          const hit = s.rng.range(0, 1) < 0.5;
          s.mark('bang', w.x, 2, w.z, { gun: 'm1911' });
          s.mark('trace', w.x, 1.9, w.z, { to: [b.x, b.y + (hit ? 1.8 : 4.4), b.z] });
          if (hit) harm(s, b, 9, 'shot');
        } else if (d <= REACH) harm(s, b, 12, 'fight');
        w.cool = w.firing ? 1.45 : 0.8;
      }
    } else if (!shoot && d > 1.45) {
      w.dx = Math.sin(w.a) * 4.2; w.dz = Math.cos(w.a) * 4.2;
    } else {
      w.dx = w.dz = 0;
      if ((w.cool -= dt) <= 0) { w.hand *= -1; w.firing = shoot; w.wind = shoot ? 0.65 : 0.32; w.jab = s.time + w.wind - CONTACT; }
    }
  }
}
