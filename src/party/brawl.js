// Beak Brawl: third-person melee. Light combos, heavy blows, blocks, parries, dodges, and weapons off the rack. Most knockouts wins.
import { clamp, wrapAngle } from '../core/math.js';
import { boxAt, clear, floor, mapOut, route, toBoxes, walls } from './arena.js';

const hyp = Math.hypot, H = 17, PARRY = 0.17;
/** wind: seconds before it can land. live: seconds it can land for. rest: seconds to recover. arc: half angle. push, lift: how the other bird flies. */
export const MOVES = {
  jab: { wind: 0.1, live: 0.09, rest: 0.15, dmg: 8, reach: 3, arc: 1.05, push: 4, step: 6 }, hook: { wind: 0.11, live: 0.09, rest: 0.17, dmg: 9, reach: 3, arc: 1.2, push: 5, step: 6 },
  spin: { wind: 0.2, live: 0.12, rest: 0.3, dmg: 15, reach: 3.3, arc: 3.2, push: 13, lift: 4.5, step: 7 }, heavy: { wind: 0.44, live: 0.12, rest: 0.34, dmg: 25, reach: 3.4, arc: 1.15, push: 15, lift: 5.5, step: 8, breaks: true }, dive: { wind: 0.05, live: 0.7, rest: 0.32, dmg: 19, reach: 3.1, arc: 3.2, push: 11, lift: 4, step: 0, breaks: true },
};
export const WEAPONS = {
  wings: { name: 'Wings', dmg: 1, reach: 0, time: 1, push: 1 }, bat: { name: 'Baseball bat', dmg: 1.4, reach: 0.9, time: 1.08, push: 1.5, uses: 12 }, katana: { name: 'Katana', dmg: 1.35, reach: 1.3, time: 0.86, push: 0.7, uses: 14 }, hammer: { name: 'Sledgehammer', dmg: 1.95, reach: 1, time: 1.45, push: 1.8, uses: 7, breaks: true },
};
const CHAIN = ['jab', 'hook', 'spin'], front = (b, o) => Math.abs(wrapAngle(Math.atan2(o.x - b.x, o.z - b.z) - b.face));

export const brawl = {
  name: 'Beak Brawl', tag: 'Third-person melee', versus: true, blurb: 'Hand-to-wing combat. Chain light hits, break guards with heavy ones, and block at the last instant to parry. Grab a bat, a katana or a sledgehammer. Most knockouts wins.',
  keys: ['move', 'look', 'light', 'heavy', 'block', 'dodge', 'dive'], helps: ['dash', 'tank', 'recharge', 'steady', 'reach', 'speed'], unit: 'KOs', camera: 'orbit', shoulder: { back: 8.8, up: 3.7, side: 0 }, ghosts: true, biome: 'boardwalk', style: 'liquid', time: 100, half: H,
  init(s) {
    s.hx = s.hz = H; const r = s.rng, k = r.range(6.6, 8.4), j = r.range(6.6, 8.4), low = r.chance(0.5); s.boxes = toBoxes([...[-1, 1].flatMap((a) => [-1, 1].map((c) => [a * k, c * j, 1.05, 1.05, 5.5, 'pillar'])), ...(low ? [[0, 12.4, 3, 0.8, 1.3, 'bench'], [0, -12.4, 3, 0.8, 1.3, 'bench']] : [[12.4, 0, 0.8, 3, 1.3, 'bench'], [-12.4, 0, 0.8, 3, 1.3, 'bench']])]); mapOut(s, 5);
    s.gifts = [[0, 0, 'hammer'], [0, 8.5, 'katana'], [0, -8.5, 'bat'], [10.2, 10.2, 'heart'], [-10.2, -10.2, 'heart'], [10.2, -10.2, 'bat'], [-10.2, 10.2, 'katana']].map(([x, z, kind], i) => ({ x, z, kind, wait: i ? 0 : 6 }));
    s.birds.forEach((b, i) => { const a = (i / s.birds.length) * 6.283 + 0.5; s.spawnAt(b, Math.sin(a) * 14, Math.cos(a) * 14); brawl.fresh(b); b.deaths = 0; });
  },
  fresh(b) { b.view = b.psi = b.face = Math.atan2(-b.x, -b.z); Object.assign(b, { hp: 100, guard: 100, act: null, chain: 0, chainT: 0, want: null, wantT: 0, block: false, blockAt: -9, broke: 0, arm: 'wings', uses: 0, tilt: -0.16, back: 0, flinch: 0 }); },
  input: (p) => ({ ...p, light: !!p.sq || !!p.fire, heavy: !!p.tri, block: !!p.l2, dash: !!p.dash }),
  tapped(b, inp, k) { const was = b.held[k]; b.held[k] = !!inp[k]; return !!inp[k] && !was; },
  floor, walls,
  /** Seconds for each part of a move, with this bird's weapon and upgrades. */
  timing(b, m) { const k = WEAPONS[b.arm].time / b.S.recharge ** 0.25; return { wind: m.wind * k, live: m.live, rest: m.rest * k }; },
  feel(s, b) { return b.act ? { face: b.face, max: 0.12, dash: b.act.t < b.act.T.wind ? undefined : false, jump: false } : b.block ? { face: b.face, max: 0.42, jump: false } : { max: 0.96 }; },
  /** Swing at whoever is nearest to the way you are pushing. */
  start(s, b, id) {
    const m = MOVES[id], inp = b.inp ?? {}, push = hyp(inp.wx ?? 0, inp.wz ?? 0) > 0.3, want = push ? Math.atan2(inp.wx, inp.wz) : b.psi, W = WEAPONS[b.arm]; let best = null, bs = Infinity;
    for (const o of s.birds) { if (o === b || o.out) continue; const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz), off = Math.abs(wrapAngle(Math.atan2(dx, dz) - want)); if (d > m.reach + W.reach + 3.2 || off > (d < 3 ? 2.4 : 1.2)) continue; const v = d + off * 3; if (v < bs) { bs = v; best = o; } }
    b.face = best ? Math.atan2(best.x - b.x, best.z - b.z) : want; b.psi = b.face; b.act = { id, m, T: brawl.timing(b, m), t: 0, hit: new Set(), foe: best, side: b.chain % 2 ? -1 : 1 }; b.block = false; const d = best ? hyp(best.x - b.x, best.z - b.z) : 9; if (m.step && d > 1.9) { const v = m.step * Math.min(1, (d - 1.6) / 1.5) * 1.5; b.vx = Math.sin(b.face) * v; b.vz = Math.cos(b.face) * v; } if (id === 'dive') b.vy = -13; s.tell(b, 'swing', { heavy: !!m.breaks });
  },
  step(s, dt) {
    for (const b of s.birds) {
      if (b.mark > 0) b.mark -= dt; if (b.hurt > 0) b.hurt -= dt; if (b.flinch > 0) b.flinch -= dt;
      if (b.back > 0 && (b.back -= dt) <= 0) { brawl.respawn(s, b); continue; } if (b.out) continue;
      const S = b.S, inp = b.inp ?? {}; if (b.human >= 0) brawl.look(s, b, inp, dt); else b.view = b.psi;
      for (const k of ['light', 'heavy']) if (brawl.tapped(b, inp, k)) { b.want = k; b.wantT = 0.28; } if (b.wantT > 0 && (b.wantT -= dt) <= 0) b.want = null; if (b.chainT > 0 && (b.chainT -= dt) <= 0) b.chain = 0; if (b.broke > 0) b.broke -= dt;
      const free = !b.act && b.stun <= 0 && b.dashT <= 0, hold = !!inp.block && free && b.grounded && b.guard > 0 && b.broke <= 0 && !b.want; if (hold && !b.block) { b.blockAt = s.time - (b.human < 0 && !s.rng.chance(0.08 + 0.17 * b.skill) ? 1 : 0); b.face = brawl.towards(s, b); } b.block = hold; if (hold) { const w = wrapAngle(brawl.towards(s, b) - b.face); b.face += w * Math.min(1, 8 * dt); } else b.guard = Math.min(100, b.guard + 24 * S.recharge * dt);
      if (b.dashT > 0 && b.act && b.act.t < b.act.T.wind) b.act = null;      // a dodge cancels a blow that has not started to land
      if (free && b.want) { const w = b.want; b.want = null; if (!b.grounded) brawl.start(s, b, 'dive'); else if (w === 'heavy') { b.chain = 0; brawl.start(s, b, 'heavy'); } else { brawl.start(s, b, CHAIN[b.chain]); b.chain = (b.chain + 1) % 3; b.chainT = 0.75; } }
      const A = b.act; if (A) {
        A.t += dt; const { wind, rest } = A.T; if (b.stun > 0) { b.act = null; continue; } if (A.id === 'dive' && b.grounded && !A.down) { A.down = true; A.t = Math.max(A.t, wind); A.T.live = A.t - wind + 0.08; s.mark('ring', b.x, b.y + 0.2, b.z, { color: '#ffffff' }); }
        if (A.t >= wind && A.t < wind + A.T.live && (A.id !== 'dive' || A.down)) brawl.reap(s, b, A); if (A.t >= wind + A.T.live + rest) b.act = null;
      }
      for (const g of s.gifts) if (g.wait <= 0 && b.y < 2 && hyp(b.x - g.x, b.z - g.z) < 1.4 * S.reach) { if (g.kind === 'heart') { if (b.hp >= 100) continue; b.hp = Math.min(100, b.hp + 45); s.say(b, 'Snack! Health up', '#7ff5c0'); } else { if (b.arm !== 'wings' && b.uses > 2) continue; b.arm = g.kind; b.uses = Math.round(WEAPONS[g.kind].uses * S.tank ** 0.5); s.say(b, WEAPONS[g.kind].name, '#ffd21f'); } g.wait = g.kind === 'hammer' ? 20 : 14; s.tell(b, 'boost', { tier: 1 }); s.mark('yum', g.x, 1.5, g.z, { color: '#ffd21f' }); }
    }
    for (const g of s.gifts) if (g.wait > 0) g.wait -= dt;
    // Birds jostle, but a dodge slips straight past.
    const A = s.birds; for (let i = 0; i < A.length; i++) for (let j = i + 1; j < A.length; j++) { const a = A[i], b = A[j]; if (a.out || b.out || a.dashT > 0 || b.dashT > 0 || Math.abs(a.y - b.y) > 2.4) continue; const dx = b.x - a.x, dz = b.z - a.z, d = hyp(dx, dz); if (d >= 1.7 || d < 1e-4) continue; const k = (1.7 - d) / 2 / d; a.x -= dx * k; a.z -= dz * k; b.x += dx * k; b.z += dz * k; }
  },
  towards(s, b) { const n = s.nearest(b, s.alive(), (o) => hyp(o.x - b.x, o.z - b.z) < 8); return n ? Math.atan2(n.o.x - b.x, n.o.z - b.z) : b.human >= 0 ? b.view : b.psi; },
  /** A LAN guest runs its own birds ahead of the host with this. */
  foresee(s, b, p, dt) { const inp = (b.inp = s.steer(b, brawl.input?.(p) ?? p)); s.move(b, inp.wx, inp.wz, inp, dt); brawl.look(s, b, inp, dt); },
  /** The right stick turns the view. Left alone, it drifts round behind you, or towards the bird you are fighting. */
  look(s, b, inp, dt) {
    const { ax = 0, ay = 0 } = inp; b.view -= ax * 3.1 * dt; b.tilt = clamp(b.tilt + ay * 1.4 * dt, -0.7, 0.2); if (Math.abs(ax) > 0.05) { b.steady = 1.2; return; } if (b.steady > 0) { b.steady -= dt; return; }
    const foe = b.act?.foe, to = foe && !foe.out ? Math.atan2(foe.x - b.x, foe.z - b.z) : b.speed > 3 ? b.psi : null; if (to === null) return; const w = wrapAngle(to - b.view); if (Math.abs(w) < 2.5) b.view += Math.sin(w) * (foe ? 2 : 1.5) * dt;
  },
  reap(s, b, A) {
    const W = WEAPONS[b.arm], far = (A.m.reach + W.reach) * b.S.reach ** 0.4; for (const o of s.birds) {
      if (o === b || o.out || A.hit.has(o) || o.safe > 0 || o.dashT > 0 || Math.abs(o.y - b.y) > 2.6) continue; const d = hyp(o.x - b.x, o.z - b.z); if (d > far || front(b, o) > A.m.arc || !clear(s, b.x, b.z, o.x, o.z, 1.6)) continue; A.hit.add(o); brawl.strike(s, b, o, A.m, W);
    }
  },
  strike(s, b, o, m, W) {
    const breaks = m.breaks || W.breaks, nx = (o.x - b.x) / (hyp(o.x - b.x, o.z - b.z) || 1), nz = (o.z - b.z) / (hyp(o.x - b.x, o.z - b.z) || 1); let n = (m.dmg * W.dmg * b.S.dash ** 0.4) / o.S.steady ** 0.3; if (b.arm !== 'wings' && --b.uses <= 0) { b.arm = 'wings'; s.say(b, 'Your weapon broke', '#ffc9e3'); s.mark('crumble', b.x, b.y + 2, b.z); }
    if (o.block && front(o, b) < 1.35) {
      if (s.time - o.blockAt < PARRY) { b.stun = 1; b.act = null; b.vx = -nx * 5; b.vz = -nz * 5; b.flinch = 1; o.guard = Math.min(100, o.guard + 25); o.mark = 0.3; s.say(o, 'Parry!', '#ffd21f'); s.say(b, 'Parried', '#ff7a7a'); s.tell(o, 'parry'); s.tell(b, 'bump', { force: 0.6 }); s.mark('spark', (o.x + b.x) / 2, o.y + 2.1, (o.z + b.z) / 2, { big: true }); return; }
      o.guard -= (n * (breaks ? 2.6 : 1.5)) / o.S.tank ** 0.5; o.vx += nx * 4; o.vz += nz * 4; s.tell(o, 'clang'); s.tell(b, 'clang'); s.mark('spark', (o.x + b.x) / 2, o.y + 2.1, (o.z + b.z) / 2); o.mind.foe = b;
      if (o.guard <= 0) { o.guard = 0; o.block = false; o.broke = 1.4; o.stun = 1.05; o.flinch = 1; s.say(o, 'Guard broken', '#ff7a7a'); s.say(b, 'Guard broken!', '#ffd21f'); s.mark('pow', o.x, o.y + 2, o.z, { color: '#ffd21f' }); } return;
    }
    o.hp -= n; o.act = null; o.hurt = 0.3; o.flinch = 0.3; o.mind.foe = b; b.mark = 0.16; s.tell(o, 'thwack', { force: clamp(n / 30, 0.3, 1) }); s.tell(b, 'thwack', { force: clamp(n / 40, 0.2, 0.8) }); s.mark('spat', o.x, o.y + 2, o.z, { color: o.color }); s.mark('hitch', b.x, b.y, b.z, { by: b.id, o: o.id, heavy: !!m.lift });
    if (m.lift) s.shove(o, nx, nz, m.push * W.push, m.lift, b); else { o.vx = nx * m.push * W.push; o.vz = nz * m.push * W.push; o.stun = Math.max(o.stun, 0.24 / o.S.steady); }
    if (m.lift) o.safe = Math.max(o.safe, 0.55);
    if (o.hp > 0) return; o.hp = 0; o.out = true; o.back = 2.4; o.deaths++; b.score++; b.hp = Math.min(100, b.hp + 15); s.tell(o, 'eliminated'); s.mark('poof', o.x, o.y + 1.6, o.z, { color: o.color }); s.mark('pow', o.x, o.y + 2, o.z, { color: '#ffd21f' }); s.say(b, `${o.name} is out cold!`, '#ffd21f'); s.say(o, `Knocked out by ${b.name}`, '#ff7a7a'); s.tell(b, 'lap', {});
  },
  respawn(s, b) { let best = null, bd = -1; for (let i = 0; i < 12; i++) { const a = s.rng.range(0, 6.283), x = Math.sin(a) * 15, z = Math.cos(a) * 15; if (boxAt(s, x, 0.1, z, 0.8)) continue; const d = s.nearest({ x, z })?.d ?? 99; if (d > bd) { bd = d; best = [x, z]; } } s.spawnAt(b, ...(best ?? [15, 0])); b.out = false; brawl.fresh(b); b.safe = 1.4; s.tell(b, 'reset'); },
  worth: (s, b) => b.score - b.deaths * 0.001,

  bot(s, b) {
    const M = b.mind, r = s.rng, k = b.skill, out = { light: false, heavy: false, block: false, dash: false, jump: false }; let foe = null, bs = Infinity; for (const o of s.birds) { if (o === b || o.out) continue; const v = hyp(o.x - b.x, o.z - b.z) + o.hp * 0.05 - (o === M.foe ? 3 : 0) + (o.safe > 0.3 ? 6 : 0); if (v < bs) { bs = v; foe = o; } }
    const go = (to) => { const w = route(s, b, to), dx = w.x - b.x, dz = w.z - b.z, d = hyp(dx, dz) || 1; return { wx: dx / d, wz: dz / d }; }, d = foe ? hyp(foe.x - b.x, foe.z - b.z) : 99, reach = 3 + WEAPONS[b.arm].reach, near = (test) => s.gifts.filter((g) => g.wait <= 0 && test(g)).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z))[0];
    const snack = b.hp < 50 && near((g) => g.kind === 'heart'), tool = b.arm === 'wings' && near((g) => g.kind !== 'heart'); if (snack && (d > 4 || r.chance(0.25))) return { ...out, ...go(snack), dash: r.chance(0.1) }; if (tool && hyp(tool.x - b.x, tool.z - b.z) < d + 3 && d > 3.4) return { ...out, ...go(tool) }; if (!foe) return { ...out, wx: 0, wz: 0 };
    // See a blow coming: block it, or get out of the way of one that would break the guard.
    const A = foe.act, coming = A && A.t < A.T.wind + 0.05 && d < A.m.reach + WEAPONS[foe.arm].reach + 1 && front(foe, b) < 1.4; if (coming && !b.act && r.chance(0.2 + 0.65 * k)) { if ((A.m.breaks || b.guard < 35) && b.charge >= 1) { const a = Math.atan2(foe.x - b.x, foe.z - b.z) + (r.chance(0.5) ? 1.9 : -1.9); return { ...out, wx: Math.sin(a), wz: Math.cos(a), dash: true }; } return { ...out, wx: 0, wz: 0, block: true }; }
    if (b.block && d < 4.5 && b.guard > 30 && r.chance(0.35)) return { ...out, wx: 0, wz: 0, block: true };
    if (d < reach + 0.7) { const open = foe.stun > 0.3 || foe.broke > 0.3; return { ...out, ...go(foe), heavy: foe.block || open ? r.chance(0.3 + 0.5 * k) : r.chance(0.09), light: !foe.block && r.chance(0.35 + 0.55 * k), jump: !b.act && r.chance(0.02) }; }
    const w = go(foe); return { ...out, ...w, dash: d > 6 && r.chance(0.06), jump: d > 3.5 && d < 5 && r.chance(0.05), light: !b.grounded && d < 3.6 };
  },
};
