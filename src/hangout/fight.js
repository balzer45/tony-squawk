// City fights: RDR2-style intelligent melee combat, contextual choreography, and impact physics.
// Only the host rolls for an encounter. Walking into somebody never starts one.
import { clamp, wrapAngle } from '../core/math.js';
import { around, lifeOf, theFolk, upset } from './townsfolk.js';
import { harm, inSafe, pvpDamage, sees, unseen } from './trouble.js';
import { crime } from './police.js';
import { hiddenFrom } from './cover.js';
import { cityFloor, cityWalls, safeAt } from './city.js';

export const CONTACT = 0.18, SWING = 0.46, REACH = 1.9;
const ENGAGE_RANGE = 4.6, LUNGE_RANGE = 2.65, COMBO_WINDOW = 0.95, PARRY_WINDOW = 0.28, SLIP_DUR = 0.34, SLIP_IFRAME = 0.26, COUNTER_WINDOW = 0.9;

/** Strike definitions: timing, damage, momentum transfer, lunge, stagger, and guard-break properties. */
export const MOVES = {
  jab:      { contact: 0.18, dur: 0.46, dmg: 20, knock: 2.8, lift: 0,   lunge: 2.6, stagger: 0.24, heavy: false, guardBreak: false },
  cross:    { contact: 0.18, dur: 0.46, dmg: 22, knock: 3.6, lift: 0,   lunge: 3.4, stagger: 0.30, heavy: false, guardBreak: false },
  hook:     { contact: 0.20, dur: 0.48, dmg: 25, knock: 5.4, lift: 0.3, lunge: 3.6, stagger: 0.38, heavy: true,  guardBreak: false },
  uppercut: { contact: 0.20, dur: 0.48, dmg: 26, knock: 4.8, lift: 2.2, lunge: 3.2, stagger: 0.45, heavy: true,  guardBreak: true  },
  haymaker: { contact: 0.26, dur: 0.58, dmg: 32, knock: 8.6, lift: 0.6, lunge: 4.6, stagger: 0.56, heavy: true,  guardBreak: true  },
  counter:  { contact: 0.15, dur: 0.42, dmg: 30, knock: 7.2, lift: 0.4, lunge: 3.8, stagger: 0.52, heavy: true,  guardBreak: true  },
};

const AI_STYLE = {
  standard: { blockChance: 0.26, slipChance: 0.10, heavyChance: 0.22, comboChance: 0.18, coolScale: 1.0,  strafeSpeed: 1.8 },
  tough:    { blockChance: 0.46, slipChance: 0.22, heavyChance: 0.34, comboChance: 0.36, coolScale: 0.84, strafeSpeed: 2.3 },
  wild:     { blockChance: 0.32, slipChance: 0.28, heavyChance: 0.52, comboChance: 0.52, coolScale: 0.72, strafeSpeed: 2.8 },
};

export const extension = (t, contact = CONTACT, dur = SWING) => {
  if (t < 0 || t > dur) return 0;
  return Math.sin(Math.PI * 0.5 * (t < contact ? t / contact : (dur - t) / (dur - contact))) ** 2;
};

/** Returns normalized { wind, ext, follow } curves for procedural animation of a strike. */
export function swingPhase(t, move = 'jab') {
  const M = MOVES[move] ?? MOVES.jab;
  if (t < 0 || t > M.dur) return { wind: 0, ext: 0, follow: 0, u: 0 };
  const c = M.contact, d = M.dur;
  const wind = t < c ? Math.sin(Math.PI * (t / c)) * (1 - t / c) : 0;
  const ext = extension(t, c, d);
  const follow = t >= c ? Math.sin(Math.PI * clamp((t - c) / (d - c), 0, 1)) : 0;
  return { wind, ext, follow, u: clamp(t / d, 0, 1) };
}

const available = (b) => b && !b.ko && !b.ride && !b.talk && !b.rod && !b.slam && !b.job && !unseen(b) && !inSafe(b) && !(b.safe > 0);
const open = (s, a, b) => Math.abs(a.y - b.y) < 1.1 && !safeAt(a.x, a.z) && !safeAt(b.x, b.z) && sees(s, a, b) && !hiddenFrom(b, a.x, a.z);
const idle = (w) => !w || ['back', 'huff', 'gawk', 'cheer'].includes(w.st);
const range = (a, b) => Math.hypot(b.x - a.x, b.z - a.z);
const facing = (a, b, angle, dot = 0.55) => (b.x - a.x) * Math.sin(angle) + (b.z - a.z) * Math.cos(angle) > range(a, b) * dot;
const canSwing = (b) => available(b) && b.grounded && !b.race && !b.cover && !b.arm?.out;
const ensureBrawl = (b) => (b.brawl ??= { guard: false, guardAt: -9, slip: null, iframe: -9, counterUntil: -9, combo: 0, comboAt: -9, engaged: false, foe: null, recoil: null, stop: 0, slipPressed: false, stamina: 100 });

/** Find the best nearby opponent for soft target lock-on / contextual strike selection. */
function nearestFoe(s, b, maxD = ENGAGE_RANGE) {
  if (!s) return null;
  let best = null, bd = maxD;
  for (const o of s.birds) {
    if (o === b || !pvpDamage(s, b, o, 'melee', 1) || !available(o) || o.race) continue;
    const d = range(b, o);
    if (d < bd && open(s, b, o)) { bd = d; best = { o, id: -1, d, blocking: !!o.brawl?.guard }; }
  }
  for (const [key, w] of Object.entries(s.wild ?? {})) {
    if (w.st !== 'fight') continue;
    const d = range(b, w);
    if (d < bd && open(s, b, w)) { bd = d; best = { o: w, id: +key, d, blocking: (w.block ?? 0) > 0 }; }
  }
  return best;
}

/** Pick the next RDR2 strike intelligently from combo step, counter state, spacing, and opponent guard. */
function pickMove(b, input, time, foe) {
  const B = ensureBrawl(b);
  if (B.counterUntil > time) { B.counterUntil = -9; B.combo = 1; return { move: 'counter', side: -(b.arm.hand || 1) }; }
  const chained = time - B.comboAt <= COMBO_WINDOW && B.combo > 0;
  const step = chained ? B.combo : 0;
  const side = -(b.arm.hand || 1);
  // First strike is always a crisp jab (also preserves deterministic 1st-hit timing & 20 dmg).
  if (step === 0) return { move: 'jab', side };
  // Second strike: driving cross (or uppercut if foe is actively guarding right in your face).
  if (step === 1) {
    if (foe?.blocking && foe.d < 1.55) return { move: 'uppercut', side };
    return { move: 'cross', side };
  }
  // Third strike: contextual hook or uppercut depending on stick lateral input, distance, or guard.
  const lat = Math.abs(input.mx ?? 0);
  if (step === 2) {
    if (foe?.blocking || (foe && foe.d < 1.25 && lat < 0.35)) return { move: 'uppercut', side };
    return { move: 'hook', side: lat > 0.35 ? Math.sign(input.mx) : side };
  }
  // Fourth strike (finisher): heavy haymaker!
  return { move: 'haymaker', side };
}

// Tap L1 with empty wings to fight; hold L2 to guard/parry; tap Circle/dash while engaged to slip/weave.
export function punch(b, input, time, s = null) {
  const B = ensureBrawl(b);
  const ready = canSwing(b);
  const tap = input.l1 && !b.arm.pressed; b.arm.pressed = !!input.l1;
  const wantGuard = ready && !!input.l2 && !b.swing && !(B.slip && time < B.slip.until) && !(B.recoil && time < B.recoil.until);
  if (wantGuard && !B.guard) B.guardAt = time;
  B.guard = wantGuard;

  // Slip / weave dodge while engaged in a fist fight or holding guard.
  const slipTap = !!(input.circle || input.dash) && !B.slipPressed; B.slipPressed = !!(input.circle || input.dash);
  if (slipTap && ready && !b.swing && (B.engaged || B.guard) && !(B.slip && time < B.slip.until) && B.stamina >= 16) {
    const dir = Math.abs(input.mx ?? 0) > 0.2 ? Math.sign(input.mx) : -(b.arm.hand || 1);
    B.slip = { at: time, until: time + SLIP_DUR, dir };
    B.iframe = time + SLIP_IFRAME;
    B.guard = false;
    B.stamina = Math.max(0, B.stamina - 16);
    // Lateral footwork impulse perpendicular to facing angle
    const rx = Math.cos(b.psi) * dir, rz = -Math.sin(b.psi) * dir;
    b.vx += rx * 5.2; b.vz += rz * 5.2;
    return;
  }

  const canCancel = b.swing && b.swing.hit && time - b.swing.at >= (b.swing.contact ?? CONTACT) + 0.22;
  if (!tap || input.du || input.sq || input.fire || input.r1 || (b.swing && !canCancel) || !ready) return;
  if (B.recoil && time < B.recoil.until - 0.08) return;
  const foe = nearestFoe(s, b, LUNGE_RANGE + 0.8);
  const { move, side } = pickMove(b, input, time, foe);
  const M = MOVES[move];
  b.arm.hand = side;
  B.guard = false;
  B.slip = null;
  B.combo = move === 'haymaker' ? 0 : Math.min(3, (time - B.comboAt <= COMBO_WINDOW ? B.combo : 0) + 1);
  B.comboAt = time;
  b.swing = { at: time, side, move, contact: M.contact, dur: M.dur, lunged: false };
}

function challenge(s, i, b, gun) {
  const w = upset(s, i, 'fight', { quiet: true, ambush: false, target: b.id, gun, cool: 0.6, wind: 0, hand: 1, say: null, move: 'jab', block: 0, slip: 0, kx: 0, kz: 0, strafe: (i % 2 ? 1 : -1), recoil: null, stop: 0, hits: 0 });
  if (w) w.a = Math.atan2(b.x - w.x, b.z - w.z);
  return w;
}

/** Apply physical knockback impulse and check for RDR2-style wall slam. */
function pushTarget(s, target, isNpc, dirX, dirZ, knock, lift, attacker, id) {
  if (!isNpc) {
    target.vx = (target.vx ?? 0) + dirX * knock;
    target.vz = (target.vz ?? 0) + dirZ * knock;
    if (lift > 0 && target.grounded) { target.vy = Math.max(target.vy ?? 0, lift); target.grounded = false; }
    return;
  }
  target.kx = (target.kx ?? 0) + dirX * knock;
  target.kz = (target.kz ?? 0) + dirZ * knock;
  // Immediate proximity wall-slam check if target is already backed up against a wall
  const probe = { x: target.x + dirX * 0.65, z: target.z + dirZ * 0.65, y: target.y ?? 0 };
  if (knock >= 5 && cityWalls(probe, 0.55)) {
    target.hp = (target.hp ?? 55) - 10;
    target.recoil = { at: s.time, until: s.time + 0.65, side: 0, kind: 'slam', power: 1.2 };
    target.kx *= -0.25; target.kz *= -0.25;
    s.mark('slam', target.x, 1.5, target.z, { id: attacker?.id ?? -1, i: id });
  }
}

function strike(s, b) {
  const a = b.swing, move = a?.move ?? 'jab', M = MOVES[move] ?? MOVES.jab;
  let hit = null, best = REACH + (move === 'haymaker' || move === 'counter' ? 0.3 : 0);
  const tryHit = (o, id) => {
    const d = range(b, o); if (d >= best || !facing(b, o, b.psi, 0.48) || !open(s, b, o)) return;
    hit = { o, id }; best = d;
  };
  for (const o of s.birds) if (pvpDamage(s, b, o, 'melee', 1) && available(o) && !o.race) tryHit(o, -1);
  for (const [, i] of around(s, b.x, b.z, best + 0.8)) {
    const w = s.wild[i]; if (theFolk()[i].fast || (!idle(w) && w.st !== 'fight')) continue;
    tryHit(lifeOf(s, i), i);
  }
  if (!hit) return;
  const { o, id } = hit;
  const dx = o.x - b.x, dz = o.z - b.z, d = Math.hypot(dx, dz) || 1, dirX = dx / d, dirZ = dz / d;
  const B = ensureBrawl(b);

  if (id < 0) {
    // PvP hit: respect opponent's slip/weave, timed parry, and guard!
    const OB = ensureBrawl(o);
    if (OB.iframe > s.time) {
      OB.counterUntil = s.time + COUNTER_WINDOW;
      s.say(o, 'Slipped!', '#7ff5c0');
      return;
    }
    if (OB.guard) {
      if (s.time - OB.guardAt <= PARRY_WINDOW) {
        // Timed parry!
        OB.counterUntil = s.time + COUNTER_WINDOW;
        B.recoil = { at: s.time, until: s.time + 0.48, side: -a.side, kind: 'parry', power: 0.9 };
        b.vx -= dirX * 3.8; b.vz -= dirZ * 3.8;
        s.tell(o, 'bump', { force: 0.45 });
        s.mark('parry', (b.x + o.x) * 0.5, 1.9, (b.z + o.z) * 0.5, { id: o.id });
        return;
      }
      const chip = M.guardBreak ? 0.55 : 0.25;
      const dmg = Math.round(pvpDamage(s, b, o, 'melee', M.dmg) * chip);
      if (dmg > 0) harm(s, o, dmg, 'pvp');
      if (M.guardBreak) { OB.guard = false; OB.recoil = { at: s.time, until: s.time + 0.45, side: a.side, kind: move, power: 1 }; }
      else OB.recoil = { at: s.time, until: s.time + 0.2, side: a.side, kind: 'block', power: 0.45 };
      pushTarget(s, o, false, dirX, dirZ, M.knock * (M.guardBreak ? 0.85 : 0.42), 0, b, -1);
      s.tell(b, 'bump', { force: 0.28 });
      s.mark('punch', o.x, 1.85, o.z, { id: b.id, move, heavy: false, blocked: !M.guardBreak });
      return;
    }
    s.tell(b, 'bump', { force: M.heavy ? 0.6 : 0.35 });
    const dmg = pvpDamage(s, b, o, 'melee', M.dmg);
    harm(s, o, dmg, 'pvp');
    OB.recoil = { at: s.time, until: s.time + M.stagger, side: a.side, kind: move, power: M.heavy ? 1.1 : 0.7 };
    if (M.heavy) { B.stop = 0.05; OB.stop = 0.055; }
    pushTarget(s, o, false, dirX, dirZ, M.knock, M.lift, b, -1);
    s.mark('punch', o.x, 1.9, o.z, { id: b.id, move, heavy: M.heavy, blocked: false });
    return;
  }

  // NPC hit
  let w = s.wild[id];
  const fresh = w?.st !== 'fight';
  if (fresh) {
    w = challenge(s, id, b, false); if (!w) return;
    s.grudge?.(id, b, 'punch', 1); crime(s, b, 0.22, 6);
  }
  // Check if NPC slipped the strike
  if (!fresh && (w.slip ?? 0) > 0 && move === 'jab') {
    w.cool = Math.min(w.cool ?? 0.3, 0.14);
    w.move = 'counter';
    return;
  }
  // Check if NPC blocked the strike
  const blocked = !fresh && (w.block ?? 0) > 0 && !M.guardBreak;
  if (blocked) {
    w.block = Math.max(0, w.block - 0.35);
    w.hp = (w.hp ?? 55) - Math.round(M.dmg * 0.3);
    w.recoil = { at: s.time, until: s.time + 0.22, side: a.side, kind: 'block', power: 0.45 };
    pushTarget(s, w, true, dirX, dirZ, M.knock * 0.45, 0, b, id);
    s.tell(b, 'bump', { force: 0.25 });
    s.mark('punch', w.x, 1.85, w.z, { id: b.id, move, heavy: false, blocked: true });
    return;
  }

  if (M.guardBreak && (w.block ?? 0) > 0) w.block = 0;
  w.hits = (w.hits ?? 0) + 1;
  w.hp = (w.hp ?? 55) - M.dmg;
  w.wind = 0; // landing a clean punch interrupts the NPC's wind-up
  w.recoil = { at: s.time, until: s.time + M.stagger, side: a.side, kind: move, power: M.heavy ? 1.15 : 0.72 };
  if (M.heavy) { B.stop = 0.05; w.stop = 0.055; }
  s.tell(b, 'bump', { force: M.heavy ? 0.62 : 0.35 });
  pushTarget(s, w, true, dirX, dirZ, M.knock, M.lift, b, id);
  s.mark('punch', w.x, 1.9, w.z, { id: b.id, move, heavy: M.heavy, blocked: false });

  if (w.hp <= 0) {
    const launch = M.heavy ? 3.8 : 2.3;
    const vy = move === 'uppercut' ? 3.4 : M.heavy ? 2.1 : 1.4;
    upset(s, id, 'down', { dx: launch * dirX, dz: launch * dirZ, vy, hp: 55, kx: 0, kz: 0, block: 0, slip: 0, recoil: null });
    s.mark('bowled', w.x, 1.4, w.z, { i: id, voice: theFolk()[id].voice, heavy: M.heavy });
    B.engaged = false; B.foe = null;
  } else if (w.t > 1.2 && w.hp > 22) {
    // Intelligent NPC reacts to taking a combo by raising guard or slipping!
    const style = AI_STYLE[s.brawlAI] ?? AI_STYLE.standard;
    if (s.rng.range(0, 1) < style.blockChance) w.block = 0.65;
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
  const style = AI_STYLE[s.brawlAI] ?? AI_STYLE.standard;

  for (const b of s.birds) {
    const B = ensureBrawl(b);
    if (B.stop > 0) B.stop = Math.max(0, B.stop - dt);
    if (B.recoil && s.time >= B.recoil.until) B.recoil = null;
    if (B.slip && s.time >= B.slip.until) B.slip = null;
    B.stamina = Math.min(100, B.stamina + (B.guard ? 8 : 26) * dt);

    // Engagement tracking & soft lock-on facing
    const foe = canSwing(b) ? nearestFoe(s, b, ENGAGE_RANGE) : null;
    B.engaged = !!foe;
    B.foe = foe ? { x: foe.o.x, z: foe.o.z, d: foe.d } : null;
    if (foe && (B.guard || b.swing)) {
      const want = Math.atan2(foe.o.x - b.x, foe.o.z - b.z);
      b.psi = wrapAngle(b.psi + wrapAngle(want - b.psi) * Math.min(1, (b.swing ? 16 : 11) * dt));
    }

    const a = b.swing;
    if (a) {
      const t = s.time - a.at, dur = a.dur ?? SWING, contact = a.contact ?? CONTACT;
      const M = MOVES[a.move] ?? MOVES.jab;
      // Step-in lunge momentum during wind-up to contact
      if (!a.lunged && t >= contact * 0.35 && t < contact) {
        a.lunged = true;
        const gap = foe ? Math.max(0, foe.d - 1.25) : 0.7;
        const impulse = Math.min(M.lunge, 1.1 + gap * 2.2);
        b.vx = (b.vx ?? 0) + Math.sin(b.psi) * impulse;
        b.vz = (b.vz ?? 0) + Math.cos(b.psi) * impulse;
      }
      if (!canSwing(b) || t > dur) b.swing = null;
      else if (!a.hit && t >= contact) { a.hit = true; strike(s, b); }
    }
    spot(s, b);
  }

  for (const [key, w] of Object.entries(s.wild)) {
    if (w.st !== 'fight') continue;
    const i = +key, b = s.birds[w.target], d = b && range(w, b);
    if (!available(b) || d > 18 || w.t > 12 || (w.ambush && !s.rival?.(i, b)) || !open(s, w, b)) {
      upset(s, i, 'back', { quiet: true, wind: 0, gun: false, block: 0, slip: 0, kx: 0, kz: 0, recoil: null }); continue;
    }

    // Integrate physical knockback velocity with ground friction & wall-slam check
    if (Math.abs(w.kx ?? 0) > 0.08 || Math.abs(w.kz ?? 0) > 0.08) {
      const nx = w.x + w.kx * dt, nz = w.z + w.kz * dt, probe = { x: nx, z: nz, y: w.y ?? 0 };
      if (cityWalls(probe, 0.55)) {
        const speed = Math.hypot(w.kx, w.kz);
        if (speed > 3.2 && (!w.recoil || w.recoil.kind !== 'slam')) {
          w.hp = (w.hp ?? 55) - 8;
          w.recoil = { at: s.time, until: s.time + 0.55, side: 0, kind: 'slam', power: 1.1 };
          s.mark('slam', w.x, 1.5, w.z, { id: b.id, i });
        }
        w.kx *= -0.25; w.kz *= -0.25;
      } else {
        w.x = nx; w.z = nz; w.y = cityFloor(w.x, w.z, w.y ?? 0);
      }
      const damp = Math.exp(-8.5 * dt);
      w.kx *= damp; w.kz *= damp;
      if (w.hp <= 0) {
        upset(s, i, 'down', { dx: w.kx, dz: w.kz, vy: 1.6, hp: 55, kx: 0, kz: 0, block: 0, slip: 0, recoil: null });
        s.mark('bowled', w.x, 1.4, w.z, { i, voice: theFolk()[i].voice, heavy: true });
        continue;
      }
    }

    if (w.stop > 0) { w.stop = Math.max(0, w.stop - dt); w.dx = w.dz = 0; continue; }
    if (w.block > 0) w.block = Math.max(0, w.block - dt);
    if (w.slip > 0) w.slip = Math.max(0, w.slip - dt);
    if (w.recoil && s.time >= w.recoil.until) w.recoil = null;
    if (w.recoil) { w.dx = w.dz = 0; continue; }

    w.a = Math.atan2(b.x - w.x, b.z - w.z);
    const shoot = w.gun && d > REACH;
    if (w.wind > 0) {
      w.wind = Math.max(0, w.wind - dt);
      // Slight step-in lunge during melee swing
      if (!w.firing && d > 1.25 && w.wind < 0.14) {
        w.dx = Math.sin(w.a) * 2.4; w.dz = Math.cos(w.a) * 2.4;
      } else {
        w.dx = w.dz = 0;
      }
      if (!w.wind) {
        if (w.firing) {
          const hit = s.rng.range(0, 1) < 0.5;
          s.mark('bang', w.x, 2, w.z, { gun: 'm1911' });
          s.mark('trace', w.x, 1.9, w.z, { to: [b.x, b.y + (hit ? 1.8 : 4.4), b.z] });
          if (hit) harm(s, b, 9, 'shot');
        } else if (d <= REACH + (w.move === 'haymaker' ? 0.25 : 0)) {
          const B = ensureBrawl(b), mv = w.move ?? 'jab', heavy = mv === 'hook' || mv === 'haymaker' || mv === 'uppercut';
          const dmg = mv === 'haymaker' ? 18 : heavy ? 15 : 12;
          const dirX = Math.sin(w.a), dirZ = Math.cos(w.a);
          if (B.iframe > s.time) {
            // Player slipped the NPC's punch!
            B.counterUntil = s.time + COUNTER_WINDOW;
            s.say(b, 'Slipped! Counter now!', '#7ff5c0');
          } else if (B.guard && s.time - B.guardAt <= PARRY_WINDOW) {
            // Player parried the NPC's punch!
            B.counterUntil = s.time + COUNTER_WINDOW;
            w.recoil = { at: s.time, until: s.time + 0.6, side: -w.hand, kind: 'parry', power: 1.0 };
            w.kx = -dirX * 4.5; w.kz = -dirZ * 4.5;
            s.tell(b, 'bump', { force: 0.48 });
            s.mark('parry', (b.x + w.x) * 0.5, 1.9, (b.z + w.z) * 0.5, { id: b.id });
          } else if (B.guard) {
            // Blocked: 25% chip damage, heavy haymaker can stagger guard
            const chip = Math.max(2, Math.round(dmg * (mv === 'haymaker' ? 0.4 : 0.25)));
            harm(s, b, chip, 'fight');
            B.recoil = { at: s.time, until: s.time + (mv === 'haymaker' ? 0.34 : 0.18), side: w.hand, kind: 'block', power: 0.45 };
            pushTarget(s, b, false, dirX, dirZ, heavy ? 3.2 : 1.8, 0, null, -1);
            s.tell(b, 'bump', { force: 0.25 });
            s.mark('punch', b.x, 1.85, b.z, { id: b.id, move: mv, heavy: false, blocked: true });
          } else {
            // Clean hit on player
            harm(s, b, dmg, 'fight');
            B.recoil = { at: s.time, until: s.time + (heavy ? 0.38 : 0.24), side: w.hand, kind: mv, power: heavy ? 1.05 : 0.7 };
            if (heavy) B.stop = 0.045;
            pushTarget(s, b, false, dirX, dirZ, heavy ? 5.8 : 3.2, mv === 'uppercut' ? 1.6 : 0, null, -1);
            s.tell(b, 'bump', { force: heavy ? 0.55 : 0.32 });
            s.mark('punch', b.x, 1.9, b.z, { id: b.id, move: mv, heavy, blocked: false });
          }
        }
        // Decide next cooldown: occasionally chain a quick 2nd punch on tough/wild AI
        const chain = !w.firing && w.t > 1.2 && s.rng.range(0, 1) < style.comboChance;
        w.cool = w.firing ? 1.45 : chain ? 0.26 : 0.8 * style.coolScale;
        if (!w.firing && !chain && w.t > 1.2 && w.hp > 22 && s.rng.range(0, 1) < style.blockChance * 0.65) w.block = 0.55;
      }
    } else if (!shoot && d > 1.45) {
      w.dx = Math.sin(w.a) * 4.2; w.dz = Math.cos(w.a) * 4.2;
    } else {
      // Circling boxer footwork while waiting for cooldown (only after initial exchange so 1st hit timing stays exact)
      if (!shoot && w.t > 1.1 && d > 1.15 && d < 2.2) {
        if (s.rng.range(0, 1) < 0.02) w.strafe = -(w.strafe || 1);
        const side = w.strafe || 1;
        w.dx = Math.cos(w.a) * style.strafeSpeed * side;
        w.dz = -Math.sin(w.a) * style.strafeSpeed * side;
      } else {
        w.dx = w.dz = 0;
      }
      // Reactive NPC slip if player starts swinging close by
      if (!shoot && b.swing && w.t > 1.2 && w.hp > 22 && !(w.slip > 0) && !(w.block > 0) && s.time - b.swing.at < 0.06 && s.rng.range(0, 1) < style.slipChance) {
        w.slip = 0.28; w.slipDir = -b.swing.side;
      }
      if ((w.cool -= dt) <= 0) {
        w.hand = -(w.hand || 1);
        w.firing = shoot;
        if (shoot) {
          w.move = 'jab'; w.wind = 0.65;
        } else if (w.t < 1.0) {
          // Opening strike stays crisp 0.32s jab (consistent reaction window & test timing)
          w.move = 'jab'; w.wind = 0.32;
        } else {
          const r = s.rng.range(0, 1);
          w.move = r < style.heavyChance * 0.45 ? 'haymaker' : r < style.heavyChance ? (d < 1.4 ? 'uppercut' : 'hook') : (w.hand > 0 ? 'cross' : 'jab');
          w.wind = w.move === 'haymaker' ? 0.48 : (w.move === 'hook' || w.move === 'uppercut') ? 0.38 : 0.30;
        }
        w.block = 0;
        w.jab = s.time + w.wind - (MOVES[w.move]?.contact ?? CONTACT);
      }
    }
  }
}
