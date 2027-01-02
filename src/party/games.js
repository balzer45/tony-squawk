// The nineteen party minigames: rules and rival brains. The short ones only Flamingo Party has are in minis.js, minis2.js and who.js. Each one plugs into PartySim. No rendering here; PartyStage draws what these leave in `s`.
//   init(s)  floor(s,x,z,b) -> height   step(s,dt)   bot(s,b) -> { wx, wz, jump, dash, fire }
//   optional: feel, walls, touch, fell, over, end, own (replaces walking), live (runs every tick for rivals), worth, survival, ghosts, radius
import { cue } from './reel.js';
import { stepOf } from './pace.js';
import { clamp, wrapAngle } from '../core/math.js';
import { rollOut } from './rollout.js';
import { longShot } from './longshot.js';
import { brawl } from './brawl.js';
import { ops } from './ops.js';
import { royale } from './royale.js';
import { baseball } from './baseball.js';
import { tennis } from './tennis.js';
import { flootball } from './flootball.js';
import { soccer } from './pitch.js';
import { fishing } from './fishing.js';
import { hoops } from './hoopsGame.js';
import { golf } from './golf.js';
import { decathlon } from './decathlon.js';
import { flockcar, formula } from '../motor/games.js';
import { quiz } from './quiz.js';
import { kingdom } from './kingdom.js';
import { GAB } from './gab.js';
import { fowlGame } from './fowl.js';
import { TEAMS as TEAM_COLORS } from './teams.js';
import { VOID, bell, go, inBox, inDisc, lined } from './feet.js';
import { FEET } from './minis.js';
import { NERVE } from './minis2.js';
import { who } from './who.js';
import { racks } from './racks.js';
import { jams } from './jams.js';

const hyp = Math.hypot;

// ---------- 1. Flamin' Floor: the floor falls away behind you
const T = 2.6, TN = 6;
const hotTiles = {
  name: "Flamin' Floor", blurb: 'Every tile you touch falls away. Keep moving, and be the last bird standing.', keys: ['move', 'jump', 'glide', 'dash'], helps: ['speed', 'jump', 'glide', 'turn'], unit: '', survival: true,
  camera: { y: 30, z: 23, fov: 42 }, biome: 'volcano', style: 'liquid', time: 80,
  init(s) { s.tiles = []; s.at = new Map(); for (let i = -TN; i <= TN; i++) for (let j = -TN; j <= TN; j++) if (hyp(i, j) < TN - 0.35) { const t = { i, j, x: i * T, z: j * T, heat: 0, gone: 0 }; s.at.set(i * 100 + j, t); s.tiles.push(t); } s.ring(9); },
  tile(s, x, z) { return s.at.get(Math.round(x / T) * 100 + Math.round(z / T)); },
  floor(s, x, z) { const t = hotTiles.tile(s, x, z); return t && !t.gone ? 0 : VOID; },
  step(s, dt) {
    for (const b of s.alive()) if (b.grounded) { const t = hotTiles.tile(s, b.x, b.z); if (t && !t.heat) t.heat = 1e-6; }
    const back = s.time > 34 ? 0 : 2.6 + s.time * 0.13;                                   // tiles return, ever more slowly, then never
    for (const t of s.tiles) {
      if (t.gone) { t.gone += dt; if (back && t.gone > back) { t.gone = 0; t.heat = 0; } }
      else if (t.heat) { t.heat += dt; if (t.heat > 0.8) { t.gone = 1e-6; s.mark('crumble', t.x, 0, t.z); } }
      else if (s.time > 20 && hyp(t.i, t.j) > TN - 0.35 - (s.time - 20) * 0.09) t.heat = 1e-6;     // the edge closes in
    }
  },
  fell(s, b) { s.knockOut(b); }, over: (s) => s.settled(),
  bot(s, b) {
    const solid = (t) => t && !t.gone && t.heat < 0.35; let best = null, bs = -Infinity; const m = b.mind;
    for (const t of s.tiles) {
      if (!solid(t)) continue; const d = hyp(t.x - b.x, t.z - b.z); if (d < 1.6 || d > 8.5) continue;
      let n = 0; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (solid(s.at.get((t.i + i) * 100 + t.j + j))) n++;
      const near = s.nearest({ x: t.x, z: t.z }, s.alive().filter((o) => o !== b)); let sc = n * 0.5 - d * 0.35 - (near && near.d < 3 ? 1.5 : 0) + bell(s.rng) * (1.6 - b.skill) + (t === m.goal ? 0.6 : 0) - hyp(t.i, t.j) * 0.08; if (sc > bs) { bs = sc; best = t; }
    }
    m.goal = best; if (!best) return { ...go(b, 0, 0), jump: true };
    const w = go(b, best.x, best.z), ahead = hotTiles.tile(s, b.x + w.wx * 2, b.z + w.wz * 2), here = hotTiles.tile(s, b.x, b.z);
    return { ...w, jump: !b.grounded || ((!ahead || ahead.gone > 0) && !!here && s.rng.chance(0.55 + 0.45 * b.skill)) };
  },
};

// ---------- 2. Bumpmingo: shove everyone off a shrinking platform
const bumperNest = {
  name: 'Bumpmingo', versus: true, blurb: 'Dash into the others and send them over the edge. Every bird you knock off is a point; falling costs one.', keys: ['move', 'dash', 'jump'], helps: ['steady', 'dash', 'recharge', 'accel'], unit: 'pts',
  camera: { y: 23, z: 20, fov: 40 }, biome: 'boardwalk', style: 'poster', time: 60,
  init(s) { s.size = 11; s.ring(7); }, floor: (s, x, z) => (hyp(x, z) < s.size ? 0 : VOID),
  step(s, dt) { s.size = Math.max(5.5, 11 - Math.max(0, s.time - 8) * 0.115); for (const b of s.birds) if (b.back > 0 && (b.back -= dt) <= 0) { const a = s.rng.range(0, 6.28); s.spawnAt(b, Math.sin(a) * 2, Math.cos(a) * 2, Math.PI, 7); b.grounded = false; b.out = false; b.safe = 1.6; b.stun = 0; } },
  fell(s, b) { const by = b.hitBy; if (by && s.time - b.hitAt < 4 && by !== b) { by.score++; s.say(by, `Knocked off ${b.name}!`, '#ffd21f'); } b.score--; b.hitBy = null; b.out = true; b.back = 1.3; b.y = -20; s.tell(b, 'eliminated'); },
  bot(s, b) {
    const r = hyp(b.x, b.z), foe = s.nearest(b, s.alive(), (o) => o.safe <= 0); if (r > s.size - 1.9 || !foe) return go(b, 0, 0);
    const o = foe.o, or = hyp(o.x, o.z) || 1, px = o.x - (o.x / or) * 2.6, pz = o.z - (o.z / or) * 2.6;      // get between them and the middle, then charge
    const inside = r < or + 0.8 && foe.d < 5.5, land = hyp(b.x + (b.vx / (b.speed || 1)) * 4.6, b.z + (b.vz / (b.speed || 1)) * 4.6) < s.size - 0.4; const w = inside ? go(b, o.x + o.vx * 0.15, o.z + o.vz * 0.15) : go(b, px, pz);
    return { ...w, dash: inside && (land || foe.d < 2.6) && lined(b, o, 4.6) && s.rng.chance(0.35 + 0.6 * b.skill), jump: o.dashT > 0 && foe.d < 4 && s.rng.chance(b.skill * 0.6) };
  },
};

/** Every tick: rivals notice when they are about to run off the edge, the careful ones sooner. */
bumperNest.live = (s, b) => { const k = 0.12 + 0.22 * b.skill, r = hyp(b.x + b.vx * k, b.z + b.vz * k); return r > s.size - 1 ? { ...go(b, 0, 0), dash: b.stun <= 0 && r > s.size + 0.6 && b.skill > 0.5, jump: false } : {}; };

// ---------- 3. Hot Eggtato: tag with a fuse
const EGG = 12;
const hotEgg = {
  name: 'Hot Eggtato', versus: true, blurb: 'One bird is holding an egg that is about to hatch, loudly. Touch someone to pass it on. The holder is out when it goes.', keys: ['move', 'dash', 'jump'], helps: ['speed', 'accel', 'turn', 'recharge'], unit: '', survival: true,
  camera: { y: 25, z: 21, fov: 42 }, biome: 'salt', style: 'space', time: 90,
  init(s) { s.posts = [[0, 0, 1.8], [6, 5, 1.1], [-6, 5, 1.1], [6, -5, 1.1], [-6, -5, 1.1]].map(([x, z, r]) => ({ x, z, r })); s.ring(8.5); hotEgg.light(s, s.rng.pick(s.birds)); },
  light(s, b) { s.holder = b; s.fuse = s.fuse0 = s.rng.range(7.5, 12); s.calm = 0.8; s.say(b, 'You have the egg!', '#ff7a7a'); },
  floor: () => 0, feel: (s, b) => ({ max: b === s.holder ? 1.12 : 1 }),
  walls(s, b) { inBox(b, EGG + 3, EGG - 1); for (const p of s.posts) { const dx = b.x - p.x, dz = b.z - p.z, d = hyp(dx, dz), m = p.r + 0.75; if (d < m && d > 0) { b.x = p.x + (dx / d) * m; b.z = p.z + (dz / d) * m; } } },
  touch(s, a, b) { if (s.calm > 0 || (a !== s.holder && b !== s.holder)) return; const to = a === s.holder ? b : a; if (to.out) return; s.holder = to; s.calm = 0.7; s.say(to, 'You have the egg!', '#ff7a7a'); s.tell(to, 'driftTier', { tier: 1 }); },
  step(s, dt) {
    s.calm -= dt; if ((s.fuse -= dt) > 0) return; const h = s.holder; s.mark('boom', h.x, 1, h.z); s.knockOut(h);
    for (const o of s.alive()) { const dx = o.x - h.x, dz = o.z - h.z, d = hyp(dx, dz) || 1; if (d < 5) s.shove(o, dx / d, dz / d, 13, 7); }
    const left = s.alive(); if (left.length > 1) hotEgg.light(s, s.rng.pick(left)); else s.holder = null;
  },
  over: (s) => s.settled(),
  bot(s, b) {
    const h = s.holder; if (!h) return {};
    if (h === b) { const f = s.nearest(b, s.alive().filter((o) => o !== b)); if (!f) return {}; const lead = 0.12 + 0.25 * b.skill; return { ...go(b, f.o.x + f.o.vx * lead, f.o.z + f.o.vz * lead), dash: lined(b, f.o, 5) && s.rng.chance(b.skill) }; }
    const d = hyp(h.x - b.x, h.z - b.z); let bx = 0, bz = 0, bs = -Infinity;
    for (let k = 0; k < 12; k++) { const a = (k / 12) * 6.283, x = b.x + Math.sin(a) * 4, z = b.z + Math.cos(a) * 4; let sc = hyp(x - h.x, z - h.z) * (d < 9 ? 1 : 0.3) - Math.max(0, Math.abs(x) - EGG - 1) * 3 - Math.max(0, Math.abs(z) - EGG + 3) * 3 - hyp(x, z) * 0.18 + bell(s.rng) * (1.3 - b.skill); for (const p of s.posts) if (hyp(x - p.x, z - p.z) < p.r + 1.4) sc -= 4; if (sc > bs) { bs = sc; bx = x; bz = z; } }
    return { ...go(b, bx, bz), dash: d < 3.4 && s.rng.chance(0.3 + 0.5 * b.skill) };
  },
};

// ---------- 4. Flamin-Go-Round: jump the spinning bars
const skipBeak = {
  name: 'Flamin-Go-Round', blurb: 'Two giant beaks sweep the platform, faster and faster. Jump them. Last bird standing wins.', keys: ['move', 'jump', 'glide'], helps: ['jump', 'glide', 'steady', 'air'], unit: '', survival: true,
  camera: { y: 19, z: 20, fov: 40 }, biome: 'concrete', style: 'opart', time: 80,
  init(s) { s.size = 9; s.arms = [{ a: 0.5, w: 0.95, dir: 1, r: 9.4, on: true }, { a: 2.2, w: 0, dir: -1, r: 9.4, on: false }]; s.ring(5.5); },
  floor: (s, x, z) => (hyp(x, z) < s.size ? 0 : VOID),
  step(s, dt) {
    const t = s.time; s.size = Math.max(6.5, 9 - Math.max(0, t - 25) * 0.06);
    const rush = Math.max(0, t - 32) * 0.055; s.arms[0].w = 0.95 + t * 0.034 + rush; if (t > 15) { s.arms[1].on = true; s.arms[1].w = Math.min(0.6 + (t - 15) * 0.028, 2.2) + rush * 0.7; }
    for (const m of s.arms) {
      if (!m.on) continue; m.a += m.w * m.dir * dt; const ux = Math.sin(m.a), uz = Math.cos(m.a);
      for (const b of s.alive()) { if (b.y > 0.85 || b.y < -0.6 || b.safe > 0) continue; const off = b.x * uz - b.z * ux, along = Math.abs(b.x * ux + b.z * uz); if (Math.abs(off) < 0.55 && along < m.r) {
        const side = Math.sign(b.x * ux + b.z * uz) * m.dir, r = hyp(b.x, b.z) || 1; let nx = uz * side + (b.x / r) * 0.9, nz = -ux * side + (b.z / r) * 0.9; const n = hyp(nx, nz); s.shove(b, nx / n, nz / n, 5.5 + 2.4 * m.w, 5.5); b.safe = 0.9; } }
    }
  },
  fell(s, b) { s.knockOut(b); }, over: (s) => s.settled(),
  bot(s, b) {
    const a = Math.atan2(b.x, b.z); let soon = 9, w0 = 1; for (const m of s.arms) if (m.on) for (const half of [0, Math.PI]) { const gap = wrapAngle(a - m.a - half) * m.dir, t = (gap < -0.12 ? gap + Math.PI * 2 : gap) / m.w; if (t < soon) { soon = t; w0 = m.w; } }
    const m = b.mind; if (soon > 0.5) m.slip = bell(s.rng) * 0.2 * (1.12 - b.skill) * (0.5 + w0 * 0.35);           // how badly this jump will be timed
    const r = hyp(b.x, b.z), k = 5 / (r || 1), w = go(b, b.x * k, b.z * k, 2.5); return { ...w, jump: !b.grounded ? soon < 0.16 : soon < 0.24 + (m.slip ?? 0) };
  },
};
skipBeak.live = (s, b) => { const o = skipBeak.bot(s, b); return { jump: o.jump }; };

// ---------- 5. Shrimply the Best: catch what falls
const shrimpStorm = {
  name: 'Shrimply the Best', blurb: 'It is raining shrimp. Gold ones are worth three. Urchins sting, and a dash makes others drop theirs.', keys: ['move', 'dash', 'jump'], helps: ['reach', 'speed', 'rough', 'stop'], unit: 'shrimp',
  camera: { y: 25, z: 21, fov: 42 }, biome: 'boardwalk', style: 'glass', time: 60,
  init(s) { s.food = []; s.drop = 0.3; s.mud = [[-8, 4], [8, 4], [-5, -6], [6, -5]].map(([x, z]) => ({ x, z, r: 3.1 })); s.ring(6); },
  floor: () => 0, walls: (s, b) => inBox(b, 15, 11), feel: (s, b) => (s.mud.some((m) => hyp(b.x - m.x, b.z - m.z) < m.r) ? { max: Math.min(1, 0.55 * b.S.rough) } : {}),
  spawn(s, kind, x, z, y = 15) { s.food.push({ kind, x, z, y, v: 6.5, age: 0, id: (s.ids = (s.ids ?? 0) + 1) }); },
  step(s, dt) {
    if ((s.drop -= dt) <= 0) { s.drop = s.time > 45 ? 0.17 : 0.33; const k = s.rng.next(); shrimpStorm.spawn(s, k < 0.76 ? 'shrimp' : k < 0.86 ? 'gold' : 'urchin', s.rng.range(-14, 14), s.rng.range(-10, 10)); }
    for (const f of s.food) {
      f.age += dt; if (f.y > 0.5) f.y = Math.max(0.5, f.y - f.v * dt); if (f.age > (f.kind === 'urchin' ? 5.5 : 8.5)) f.dead = true;
      if (f.y > 3.4 || f.dead || f.age < 0.25) continue; let who = null, bd = Infinity;
      for (const b of s.birds) { const d = hyp(b.x - f.x, b.z - f.z), reach = f.kind === 'urchin' ? 1.15 : 1.5 * b.S.reach; if (d < reach && b.y < f.y + 1.6 && b.stun <= 0 && d < bd) { bd = d; who = b; } }
      if (!who) continue; f.dead = true;
      if (f.kind === 'urchin') { who.stun = 1 / who.S.steady; who.score = Math.max(0, who.score - 2); s.tell(who, 'bump', { force: 0.8 }); s.say(who, 'Stung!', '#ff7a7a'); s.mark('pow', f.x, 1.5, f.z, { color: '#b98cff' }); }
      else { who.score += f.kind === 'gold' ? 3 : 1; s.tell(who, 'driftTier', { tier: f.kind === 'gold' ? 2 : 0 }); s.mark('yum', f.x, 1.6, f.z, { color: f.kind === 'gold' ? '#ffd21f' : '#ff8fb0' }); }
    }
    s.food = s.food.filter((f) => !f.dead);
  },
  touch(s, a, b, da, db) { for (const [hit, o] of [[da, b], [db, a]]) if (hit) { const n = Math.min(3, o.score); o.score -= n; for (let i = 0; i < n; i++) shrimpStorm.spawn(s, 'shrimp', clamp(o.x + s.rng.range(-3.5, 3.5), -14, 14), clamp(o.z + s.rng.range(-3.5, 3.5), -10, 10), 4); } },
  bot(s, b) {
    let best = null, bs = -Infinity; for (const f of s.food) { if (f.kind === 'urchin') continue; const d = hyp(f.x - b.x, f.z - b.z), wait = Math.max(0, (f.y - 2) / f.v), rival = s.nearest({ x: f.x, z: f.z }, s.birds.filter((o) => o !== b)); const sc = (f.kind === 'gold' ? 3 : 1) / (1 + Math.max(d / 9, wait * 0.8)) - (rival && rival.d < d ? 0.35 * b.skill : 0) + bell(s.rng) * 0.25 * (1.1 - b.skill); if (sc > bs) { bs = sc; best = f; } }
    const foe = s.nearest(b), rob = foe && foe.o.score > 4 && lined(b, foe.o, 4) && s.rng.chance(b.skill * 0.35); let w = best ? go(b, best.x, best.z, 1.2) : go(b, 0, 0, 4);
    for (const f of s.food) if (f.kind === 'urchin' && f.y < 5) { const dx = b.x - f.x, dz = b.z - f.z, d = hyp(dx, dz); if (d < 2.6 && d > 0 && s.rng.chance(0.4 + 0.6 * b.skill)) { w.wx += (dx / d) * 1.3; w.wz += (dz / d) * 1.3; } }
    return { ...w, dash: rob };
  },
};

// ---------- 6. Pinkasso: cover the most floor
const PX = 20, PZ = 14, PS = 1.5;
const paintPond = {
  name: 'Pinkasso', blurb: 'You leave paint wherever you run. Own the most floor when time runs out. Other colours slow you down.', keys: ['move', 'dash', 'jump'], helps: ['speed', 'reach', 'rough', 'turn'], unit: 'tiles',
  camera: { y: 28, z: 22, fov: 42 }, biome: 'boardwalk', style: 'blacklight', time: 60,
  init(s) { s.cells = new Int8Array(PX * PZ).fill(-1); s.grid = { nx: PX, nz: PZ, size: PS }; s.pots = []; s.nextPot = 5; s.ring(7.5); },
  cell: (x, z) => { const i = Math.floor(x / PS + PX / 2), j = Math.floor(z / PS + PZ / 2); return i < 0 || j < 0 || i >= PX || j >= PZ ? -1 : j * PX + i; },
  floor: () => 0, walls: (s, b) => inBox(b, (PX * PS) / 2 - 0.4, (PZ * PS) / 2 - 0.4),
  feel(s, b) { const c = s.cells[paintPond.cell(b.x, b.z)] ?? -1; return c >= 0 && c !== b.id ? { max: Math.min(1, 0.74 * b.S.rough ** 0.6) } : {}; },
  splat(s, b, x, z, r) { for (let j = 0; j < PZ; j++) for (let i = 0; i < PX; i++) { const cx = (i + 0.5 - PX / 2) * PS, cz = (j + 0.5 - PZ / 2) * PS, k = j * PX + i; if (hyp(cx - x, cz - z) < r && s.cells[k] !== b.id) { if (s.cells[k] >= 0) s.birds[s.cells[k]].score--; s.cells[k] = b.id; b.score++; } } },
  step(s, dt) {
    if ((s.nextPot -= dt) <= 0) { s.nextPot = 5.5; s.pots.push({ x: s.rng.range(-12, 12), z: s.rng.range(-8, 8), age: 0 }); }
    for (const b of s.birds) if (b.grounded) paintPond.splat(s, b, b.x, b.z, 0.98 * b.S.reach);
    for (const p of s.pots) { p.age += dt; for (const b of s.birds) if (!p.dead && hyp(b.x - p.x, b.z - p.z) < 1.4 * b.S.reach) { p.dead = true; paintPond.splat(s, b, p.x, p.z, 4.6); s.mark('splash', p.x, 0.6, p.z, { color: b.color }); s.say(b, 'Paint bomb!', b.color); s.tell(b, 'boost', { tier: 1 }); } }
    s.pots = s.pots.filter((p) => !p.dead);
  },
  bot(s, b) {
    const m = b.mind; for (const p of s.pots) if (hyp(p.x - b.x, p.z - b.z) < 6 + 8 * b.skill) return go(b, p.x, p.z);
    let best = null, bs = -Infinity; const lead = s.ranked[0]; for (let k = 0; k < 26; k++) { const i = s.rng.int(0, PX - 1), j = s.rng.int(0, PZ - 1), c = s.cells[j * PX + i]; if (c === b.id) continue; const x = (i + 0.5 - PX / 2) * PS, z = (j + 0.5 - PZ / 2) * PS, d = hyp(x - b.x, z - b.z); if (d < 1.2) continue; const sc = -d * 0.4 + (c === lead.id ? b.skill : c < 0 ? 0.6 : 0.3) * 2 + ((b.vx * (x - b.x) + b.vz * (z - b.z)) / (d * 9)) * 1.2; if (sc > bs) { bs = sc; best = { x, z }; } }
    if (!m.to || hyp(m.to.x - b.x, m.to.z - b.z) < 1.3 || s.cells[paintPond.cell(m.to.x, m.to.z)] === b.id) m.to = best; return m.to ? { ...go(b, m.to.x, m.to.z), dash: s.rng.chance(0.06 * b.skill) } : go(b, 0, 0);
  },
};

// ---------- 7. Flaminking: hold the middle of a moving circle
const kingNest = {
  name: 'Flaminking', versus: true, blurb: 'Stand in the glowing nest to score. The bird nearest its middle scores double. It moves, so chase it.', keys: ['move', 'dash', 'jump'], helps: ['steady', 'grip', 'dash', 'accel'], unit: 'pts',
  camera: { y: 25, z: 21, fov: 42 }, biome: 'frozen', style: 'glass', time: 60,
  init(s) { s.nest = { x: 0, z: 0, r: 3.4, left: 9, next: null }; s.pulse = 0.5; s.ring(9); }, floor: () => 0, walls: (s, b) => inDisc(b, 13), feel: () => ({ ice: 0.62 }),
  step(s, dt) {
    const n = s.nest; n.left -= dt; if (n.left < 2 && !n.next) { let x, z; do { const a = s.rng.range(0, 6.28), r = s.rng.range(2, 9); x = Math.sin(a) * r; z = Math.cos(a) * r; } while (hyp(x - n.x, z - n.z) < 6); n.next = { x, z }; }
    if (n.left <= 0) { Object.assign(n, n.next, { left: 8.5, next: null }); s.mark('ring', n.x, 0.3, n.z, { color: '#ffd21f' }); }
    if ((s.pulse -= dt) > 0) return; s.pulse = 0.5; const inside = s.birds.filter((b) => hyp(b.x - n.x, b.z - n.z) < n.r && b.y < 2).sort((a, b) => hyp(a.x - n.x, a.z - n.z) - hyp(b.x - n.x, b.z - n.z)); s.king = inside[0] ?? null; inside.forEach((b, i) => { b.score += i ? 1 : 2; s.tell(b, 'tick'); });
  },
  bot(s, b) {
    const n = s.nest, to = n.next && b.skill > 0.45 && n.left < 0.4 + b.skill ? n.next : n, d = hyp(to.x - b.x, to.z - b.z), foe = s.nearest(b); const w = go(b, to.x + bell(s.rng) * (1 - b.skill), to.z + bell(s.rng) * (1 - b.skill), 1.5);
    if (foe && d < 5 && hyp(foe.o.x - n.x, foe.o.z - n.z) < n.r && foe.d < 4) { const c = go(b, foe.o.x, foe.o.z); if (lined(b, foe.o, 4) && s.rng.chance(0.3 + 0.5 * b.skill)) return { ...c, dash: true }; if (s.king !== b) return c; } return w;
  },
};

// ---------- 8. Flamingoal: three a side
const GX = 17, GZ = 10.5, GOAL = 4.8;
const flamingoal = {
  name: 'Flamingoal', versus: true, tread: true, pace: stepOf, blurb: 'Two teams, one very large egg. Run into it to push, dash to shoot. First to five.', keys: ['move', 'sprint', 'dash', 'jump'], sprint: { secs: 3.2, more: 0.38 }, helps: ['dash', 'speed', 'steady', 'turn', 'tank', 'recharge'], unit: 'goals', teams: true,
  camera: { y: 27, z: 22, fov: 42 }, biome: 'concrete', style: 'poster', time: 90,
  init(s) { s.goals = [0, 0]; s.birds.forEach((b, i) => { b.team = i % 2; b.color = TEAM_COLORS[b.team]; b.goals = 0; }); flamingoal.kickOff(s); },
  kickOff(s) { s.ball = { x: 0, y: 1.3, z: 0, vx: 0, vy: 0, vz: 0, r: 1.3, roll: 0 }; s.hold = 0; [0, 1].forEach((t) => s.birds.filter((b) => b.team === t).forEach((b, i) => s.spawnAt(b, (t ? 1 : -1) * [6, 9, 14][i], [0, 4.5, -2][i] * (t ? -1 : 1), t ? -Math.PI / 2 : Math.PI / 2))); },
  floor: () => 0, walls: (s, b) => inBox(b, GX - 0.5, GZ - 0.5),
  step(s, dt) {
    const o = s.ball; if (s.hold > 0) { if ((s.hold -= dt) <= 0) flamingoal.kickOff(s); return; }
    o.vy -= 24 * dt; const f = Math.exp(-(o.y <= o.r + 0.05 ? 0.75 : 0.15) * dt); o.vx *= f; o.vz *= f; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < o.r) { o.y = o.r; o.vy = o.vy < -3 ? -o.vy * 0.55 : 0; }
    for (const b of s.birds) {
      const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz) || 1, m = o.r + 0.8; if (d > m || o.y - o.r > b.y + 2.9 || b.y > o.y + o.r) continue; const nx = dx / d, nz = dz / d; o.x = b.x + nx * m; o.z = b.z + nz * m; o.last = b;
      if (b.dashT > 0) { const k = 21 * b.S.dash; o.vx = nx * k * 0.35 + b.dashX * k * 0.75; o.vz = nz * k * 0.35 + b.dashZ * k * 0.75; o.vy = 5.5; b.dashT = 0; b.vx *= 0.3; b.vz *= 0.3; s.tell(b, 'bump', { force: 0.9 }); s.mark('pow', o.x, o.y, o.z, { color: b.color }); }
      else { const v = Math.max(0, b.vx * nx + b.vz * nz) * 1.12 * b.S.steady ** 0.25, now = o.vx * nx + o.vz * nz; if (now < v) { o.vx += nx * (v - now); o.vz += nz * (v - now); } }
    }
    if (Math.abs(o.z) > GZ - o.r) { o.z = Math.sign(o.z) * (GZ - o.r); o.vz *= -0.8; }
    const mouth = Math.abs(o.z) < GOAL - 0.4 && o.y < 4.6; if (Math.abs(o.x) > GX - o.r && !mouth) { o.x = Math.sign(o.x) * (GX - o.r); o.vx *= -0.8; }
    o.roll += hyp(o.vx, o.vz) * dt / o.r;
    if (Math.abs(o.x) > GX + 0.6) { const t = o.x > 0 ? 0 : 1; s.goals[t]++; const by = o.last; if (by?.team === t) by.goals++; s.birds.forEach((b) => { b.score = s.goals[b.team]; s.say(b, by ? (by.team === t ? `${by.name} scores!` : 'Own goal!') : 'Goal!', TEAM_COLORS[t]); if (b.team === t) s.tell(b, 'lap', {}); }); s.mark('boom', o.x, 2, o.z, { color: TEAM_COLORS[t] }); s.hold = 1.7; if (by) cue(s, by, by.team === t ? 'GOAL!' : 'OWN GOAL!', { sub: `${by.name}. ${s.goals[0]} : ${s.goals[1]}`, pre: 1.6, post: 0.35, wait: 0.7, color: TEAM_COLORS[t] }); }
  },
  over: (s) => Math.max(...s.goals) >= 5 && s.hold <= 0.1, worth: (s, b) => s.goals[b.team],
  bot(s, b) {
    const o = s.ball, side = b.team ? -1 : 1, mates = s.birds.filter((x) => x.team === b.team).sort((p, q) => hyp(p.x - o.x, p.z - o.z) - hyp(q.x - o.x, q.z - o.z)), role = mates.indexOf(b), px = o.x + o.vx * 0.25, pz = o.z + o.vz * 0.25;
    if (role === 0) { // get goal-side of the egg, then hit it at the mouth of the goal
      const gx = side * GX - px, gz = clamp(bell(s.rng) * 3 * (1.1 - b.skill), -3, 3) - pz, g = hyp(gx, gz), ux = gx / g, uz = gz / g, behind = (b.x - px) * ux + (b.z - pz) * uz < -0.8, off = Math.abs((b.x - px) * uz - (b.z - pz) * ux);
      if (behind && off < 1.3) return { ...go(b, px + ux * 2, pz + uz * 2), dash: hyp(px - b.x, pz - b.z) < 3.6 && s.rng.chance(0.25 + 0.6 * b.skill) };
      const flip = (b.x - px) * uz - (b.z - pz) * ux > 0 ? 1 : -1; return behind ? go(b, px - ux * 2.6, pz - uz * 2.6) : go(b, px - ux * 2.8 + uz * flip * 2.4, pz - uz * 2.8 - ux * flip * 2.4);
    }
    return role === 1 ? go(b, px - side * 6, pz * 0.4 + (b.id % 2 ? 3 : -3), 2) : go(b, -side * (GX - 2.2), clamp(pz * 0.6, -2.4, 2.4), 1.5);
  },
};

// ---------- 12. Flamingo-Go: hit the arrows on the beat
export const BPM = 112, BEAT = 60 / BPM;
const danceOff = {
  name: 'Flamingo-Go', blurb: 'Press each arrow as it lands on the line. Longer streaks are worth more. Your own victory dance does the rest.', keys: ['arrows'], helps: ['steady', 'recharge', 'tank'], unit: 'pts', ghosts: true,
  camera: { y: 5.6, z: 17, fov: 40, look: 4.5 }, biome: 'salt', style: 'blacklight', time: 47,
  init(s) {
    s.notes = []; let last = -1; for (let n = 4; n * BEAT < 44; n += 0.5) { const t = n * BEAT, whole = n % 1 === 0, p = whole ? (n % 2 === 0 ? 1 : 0.45 + n / 130) : n < 24 ? 0 : 0.18 + n / 280; if (!s.rng.chance(p)) continue; let lane; do lane = s.rng.int(0, 3); while (lane === last && s.rng.chance(0.7)); last = lane; s.notes.push({ t, lane }); }
    s.birds.forEach((b, i) => { s.spawnAt(b, -(i - (s.birds.length - 1) / 2) * 3.3, 0); b.hits = new Int8Array(s.notes.length); b.combo = b.best = 0; b.win = [0.065 * b.S.steady ** 0.5, 0.14 * b.S.steady ** 0.5]; b.miss = 0;
      if (b.human < 0) b.plan = s.notes.map(() => (s.rng.chance((1 - b.skill) * 0.28) ? 9 : bell(s.rng) * (0.17 - 0.13 * b.skill))); });
  },
  floor: () => 0, scale: (b) => 1 + Math.min(1, b.combo * 0.035 * b.S.recharge) * b.S.tank,
  /** ago: on a LAN, how old the picture was that this player danced to. */
  judge(s, b, lane, ago = 0) {
    const now = s.time - ago; let k = -1, bd = b.win[1]; for (let i = b.miss; i < s.notes.length && s.notes[i].t < s.time + 0.4; i++) if (!b.hits[i] && s.notes[i].lane === lane) { const d = Math.abs(s.notes[i].t - now); if (d < bd) { bd = d; k = i; } }
    if (k < 0) { b.combo = 0; b.grade = { text: 'Early', t: 0.4, color: '#ff7a7a' }; return; }
    const great = bd < b.win[0]; b.hits[k] = great ? 2 : 1; b.combo++; b.best = Math.max(b.best, b.combo); b.score += Math.round((great ? 100 : 60) * danceOff.scale(b)); b.grade = { text: great ? 'Far out!' : 'Groovy', t: 0.45, color: great ? '#ffd21f' : '#7ff5c0' }; s.tell(b, 'note', { lane, great });
  },
  own(s, b, inp, dt) {
    if (b.grade && (b.grade.t -= dt) <= 0) b.grade = null; if (b.human >= 0) for (const l of inp.taps ?? []) danceOff.judge(s, b, l, inp.ago); else s.notes.forEach((n, i) => { if (!b.hits[i] && b.plan[i] < 5 && s.time >= n.t + b.plan[i] && s.time < n.t + b.plan[i] + 0.05) danceOff.judge(s, b, n.lane); });
    while (b.miss < s.notes.length && s.notes[b.miss].t + b.win[1] + (inp.late ?? 0) < s.time) { if (!b.hits[b.miss]) { b.hits[b.miss] = -1; b.combo = 0; b.grade = { text: 'Missed', t: 0.4, color: '#ff7a7a' }; } b.miss++; }
  },
  step(s, dt) { const n = Math.floor((s.time / BEAT) * 2); if (n !== s.lastBeat) { s.lastBeat = n; s.mark('beat', 0, 0, 0, { n }); } }, bot: () => ({}),
};

// Shared local tables have their own turn loop and never enter timed PartySim cups.
export const TABLE_GAMES = {
  chess: { name: 'Chess', blurb: 'Checkmate the other king. Share a board or challenge a computer rival.',
    how: ['Tap twice or drag a piece to move.', 'Use the stick or D-pad and confirm to pick and place.', 'Back cancels a selection. Flip rotates the board.'] }
};
export const GAMES = { hotTiles, bumperNest, rollOut, shrimpStorm, ops, royale, brawl, hotEgg, longShot, paintPond, fishing, skipBeak, flamingoal, soccer, hoops, golf, decathlon, flockcar, formula, quiz, kingdom, baseball, flootball, tennis, kingNest, danceOff, ...FEET, ...NERVE, racks, jams, who, ...GAB, fowl: fowlGame };
/** The minigames of the party lobby, the hangouts and the LAN room. */
export const GAME_IDS = Object.keys(GAMES).filter((id) => !GAMES[id].mini);
/** The ones only Flamingo Party has. They are open from the start. */
export const MINI_IDS = Object.keys(GAMES).filter((id) => GAMES[id].mini && !GAMES[id].web);
/** Played on phones alone. Open from the start too, but never part of a mix, a board game or a LAN evening: a whole evening each. */
export const PHONE_IDS = Object.keys(GAMES).filter((id) => GAMES[id].web);
