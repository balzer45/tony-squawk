// Beak Ops: a first-person shooter with real guns. Bullets are instant; health comes back if you stay out of trouble.
// opsModes.js says what wins, opsMaps.js where it happens, opsGuns.js what everyone carries, opsStreaks.js what falls out of the sky.
import { clamp, wrapAngle } from '../core/math.js';
import { boxAt, cast, clear, floor, look, route, walls, zoneAt } from './arena.js';
import { GUNS, KITS, LOBS, MAINS, STREAKS, partsOf, rivalKits, tuned } from './opsGuns.js';
import { MODES, TWISTS } from './opsModes.js';
import { MAPS, raise } from './opsMaps.js';
import { call, earn, stepStreaks } from './opsStreaks.js';
import { TEAMS } from './teams.js';
import { ease as easy } from './stats.js';

export { GUNS, MAINS };
const hyp = Math.hypot, REGEN = 5;
/** Bullets bite harder than in most games, and a head counts double. Each team's nest is the painted strip at its own end: enemies get this long in it. */
const LETHAL = 1.25, HEAD = 2, FLAT = 0.42;
export const NEST = 38.6, NEST_TIME = 4;   // NEST: where it starts on the estate; every map has its own in s.nest
/** Eyes sit in the head, high enough to see over sandbags. The neck is a small target; the head is smaller and worse to be hit in. */
export const EYE = 3.05;
/** The gun in a bird's wings, with its attachments. */
export const partsNow = (b) => (b.gun === b.main ? b.parts : b.gun === b.side ? b.parts2 : null) ?? null;
export const gunOf = (b) => { const p = partsNow(b); return p ? tuned(b.gun, p) : GUNS[b.gun]; };
const full = (b, id = b.gun) => (GUNS[id].melee ? 1 : Math.round((id === b.main && b.parts ? tuned(id, b.parts) : id === b.side && b.parts2 ? tuned(id, b.parts2) : GUNS[id]).mag * (GUNS[id].rocket ? 1 : b.S.tank ** 0.7)));
const foes = (s, b) => s.birds.filter((o) => o.team !== b.team && !o.out);
/** How tall a bird stands right now: 1 upright, 0.68 crouched, 0.42 on its belly. */
export const tall = (b) => (1 - 0.32 * b.duck) * (1 - b.flat) + FLAT * b.flat;
export const eyeOf = (b) => EYE * tall(b);
/** Is b standing in the other team's nest? */
export const trespass = (s, b) => s.nests && b.z * -ops.end(b) > s.nest;
const eye = (b) => ({ x: b.x, y: b.y + eyeOf(b), z: b.z });
/** Whose column of the score a bird adds to. */
export const slot = (s, b) => (s.rule.teams ? b.team : b.id);
const HUES = ['#ff3f97', '#35c4ff', '#ffd21f', '#4fe07f', '#ff8a2e', '#b98cff', '#5ff0df', '#ff6b5a', '#c9e265', '#f29bff', '#8fb0ff', '#e6b98a'];

/** Ray against one bird: body, then neck and head. Returns { t, head } or null. */
function meets(o, p, d, big = 1) {
  let best = null; const q = tall(o); for (const [r, y0, y1, fwd, head] of [[0.72, 0, 2.35 * q, 0, false], [0.36 * big, 2.35 * q, (3.65 + (big - 1) * 0.7) * q, 0.5, true]]) {
    const cx = o.x + Math.sin(o.view) * fwd - p.x, cz = o.z + Math.cos(o.view) * fwd - p.z, a = d.x * d.x + d.z * d.z; if (a < 1e-6) continue; const b = cx * d.x + cz * d.z, c = cx * cx + cz * cz - r * r, e = b * b - a * c; if (e < 0) continue;
    const t = (b - Math.sqrt(e)) / a, y = p.y + d.y * t; if (t > 0 && y > o.y + y0 && y < o.y + y1 && (!best || t < best.t)) best = { t, head };
  } return best;
}
/** Ray against a ball in the air, for things that are not birds. */
const ball = (q, y, r, p, d) => { const x = q.x - p.x, h = y - p.y, z = q.z - p.z, b = x * d.x + h * d.y + z * d.z, c = x * x + h * h + z * z - r * r, e = b * b - c; return e < 0 || b < 0 ? null : b - Math.sqrt(e); };
/** Is o in the open, seen from the point p? Chest or head is enough. */
function open(s, p, o) { for (const h of [1.7 * tall(o), 3 * tall(o)]) { const dx = o.x - p.x, dy = o.y + h - p.y, dz = o.z - p.z, n = hyp(dx, dy, dz) || 1; if (cast(s, p, { x: dx / n, y: dy / n, z: dz / n }, n).t >= n - 0.05) return true; } return false; }
/** Can b see any of o? */
export const sees = (s, b, o) => open(s, eye(b), o);

export const ops = {
  name: 'Beak Ops', tag: 'First-person shooter', versus: true, teams: true, camera: 'first', biome: 'concrete', style: 'liquid', time: 300, unit: 'kills', squad: 12,
  blurb: 'Hardcore first-person shooting with real guns. Pick a mode, a map and a loadout. Three kills in one life start earning killstreaks, and L1 calls them in.',
  keys: ['move', 'aim', 'fire', 'sights', 'streak', 'reload', 'sidearm', 'grenade', 'nextGun', 'jump', 'crouch', 'prone', 'peck'], helps: ['dash', 'steady', 'recharge', 'tank', 'turn', 'speed'],
  /** The same shooter with another mode or map: its own name, length, sides and look. */
  variant(o = {}) {
    if (!o.mode && !o.map) return ops; const M = MODES[o.mode] ?? MODES.tdm, map = MAPS[o.map] ?? MAPS.estate; return Object.assign(Object.create(ops), { mode: o.mode ?? 'tdm', name: 'Beak Ops', title: M.name, place: map.name, teams: M.teams, time: M.time, unit: M.unit, squad: Math.min(M.squad, map.most ?? 12), biome: map.biome, style: map.style, blurb: M.blurb });
  },
  card: (s, b) => s.rule.card(s, b),
  init(s) {
    s.mode ??= 'tdm'; s.map ??= 'estate'; s.twist ??= 'none'; const R = MODES[s.mode], T = TWISTS[s.twist], r = s.rng;
    // rule and bend hold functions, so they stay off the wire: each computer looks them up by name.
    for (const [k, v] of [['rule', R], ['bend', T]]) Object.defineProperty(s, k, { value: v, enumerable: false }); raise(s, MAPS[s.map], r); s.nests = R.nests && MAPS[s.map].nests !== false; s.grav = (MAPS[s.map].grav ?? 1) * (T.grav ?? 1);
    const n = s.birds.length; s.win = R.win(n); Object.assign(s, { goals: Array(R.teams ? 2 : n).fill(0), feed: [], tracers: [], nades: [], strikes: [], holes: 0, graves: [], rockets: [], fires: [], drops: [], guns: [], ships: [], gulls: [], radar: {}, nextDrop: r.range(18, 30), hold: 0 });
    s.only = T.guns && !R.ownGuns ? T.guns : null; s.pool = s.only ?? MAINS;
    s.birds.forEach((b, i) => { b.team = R.teams ? b.corner ?? i % 2 : i; b.color = R.teams ? TEAMS[b.team] : HUES[i % HUES.length]; b.kits ??= b.human >= 0 ? KITS : rivalKits(r, b.skill); Object.assign(b, { kills: 0, deaths: 0, deeds: 0, seenAt: -9, radar: -9, jam: 0, perks: [], pick: b.human >= 0 ? 0 : r.int(0, KITS.length - 1), max: 100, called: -9, perkAt: -9 }); });
    R.init?.(s, ops); if (R.paint) s.birds.forEach((b) => { b.color = R.paint(s, b); });
    s.birds.forEach((b) => { if (R.home && !MAPS[s.map].loose) { const mates = s.birds.filter((o) => o.team === b.team); s.spawnAt(b, (mates.indexOf(b) - (mates.length - 1) / 2) * Math.min(5.5, (s.hx * 1.7) / mates.length), ops.end(b) * (s.hz - 3)); } else { const n = s.nodes.filter((p) => p.y < 0.1), far = (p) => Math.min(99, ...s.birds.filter((o) => o.id < b.id).map((o) => hyp(o.x - p.x, o.z - p.z))); const p = Array.from({ length: 12 }, () => r.pick(n)).sort((p, q) => far(q) - far(p))[0]; s.spawnAt(b, p.x, p.z); } ops.arm(s, b); });
  },
  end: (b) => (b.team ? 1 : -1),
  arm(s, b) {
    const R = s.rule, own = R.gunFor?.(s, b), K = b.kits[b.pick], main = own ?? (s.only ? (s.only.includes(K.main) ? K.main : s.only[b.pick % s.only.length]) : K.main), side = s.only ? s.only.find((g) => g !== main) ?? main : K.side; b.view = b.psi = Math.atan2(-b.x * 0.3, -b.z);
    Object.assign(b, { main, side, parts: main === K.main ? partsOf(K) : null, lobs: K.lob, pack: K.pack, max: 100, hp: 100, plates: 0, hot: 0, blind: 0, tough: false, extra: null, gun: main, ammo: { [side]: full(b, side) }, cool: 0, load: 0, swap: 0, ads: 0, rise: 0, bloom: 0, salvo: 0, tilt: 0, back: 0, calm: 9, streak: 0, lob: b.S.tank >= 1.25 ? 2 : 1, peck: 0, jog: 0, sprint: false, low: false, duck: 0, prone: false, flat: 0, duckT: 0, dived: false, diveAt: -9, drop: 0, nest: 0, slide: 0, gibbed: false, lost: false, bornAt: s.time, fired: false, killer: null, use: 0 });
    b.ammo[main] = full(b, main); if (R.paint) b.color = R.paint(s, b); R.armed?.(s, b); b.mind.see = null; b.mind.goal = null;
  },
  /** Hand over another main gun in the middle of a life. */
  give(s, b, id) { b.main = id; b.parts = null; b.gun = id; b.ammo[id] = full(b, id); b.load = 0; b.salvo = 0; b.swap = 0.3; b.ads = 0; s.tell(b, 'click'); },
  /** Something out of a crate, on top of what you carry. It goes when it is empty. */
  found(s, b, id) { b.extra = id; b.gun = id; b.ammo[id] = GUNS[id].mag; b.spare = GUNS[id].spare; b.load = 0; b.salvo = 0; b.swap = 0.4; b.ads = 0; s.tell(b, 'loaded'); },
  /** Pads send held buttons; presses are worked out here, so a fast screen can never drop one. */
  input: (p) => { const k = p.keys; return { ...p, dash: !!p.circle, duck: !!p.circle, sights: !!p.l2, reload: !!p.sq, side: !!p.tri, lobs: !!p.r1, peck: !!p.r3, call: !!p.l1, ax: k ? (p.ax ?? 0) + (p.mx ?? 0) : p.ax, mx: k ? 0 : p.mx }; },
  tapped(b, inp, k) { const was = b.held[k]; b.held[k] = !!inp[k]; return !!inp[k] && !was; },
  /** The loadout for this life can change until you fire; after that, the choice waits for the next one. */
  choose(s, b, inp) {
    const step = (ops.tapped(b, inp, 'next') ? 1 : 0) - (ops.tapped(b, inp, 'prev') ? 1 : 0); if (!step || s.rule.ownGuns) return; b.pick = (b.pick + step + KITS.length) % KITS.length; b.pickAt = s.time; s.tell(b, 'click');
    if (!b.out && !b.fired && s.time < b.bornAt + 6) { const { safe, view, tilt, bornAt } = b; ops.arm(s, b); Object.assign(b, { safe, view, tilt, bornAt, psi: view, swap: 0.25 }); } else s.say(b, `Next life: ${b.kits[b.pick].name}`, '#ffc9e3');
  },
  ready(s, inputs) { for (const b of s.humans()) if (inputs[b.human]) ops.choose(s, b, ops.input(inputs[b.human])); },
  dead(s, b, inp) { ops.choose(s, b, inp); if (ops.tapped(b, inp, 'fire') || ops.tapped(b, inp, 'jump')) b.watch = (b.watch ?? 0) + 1; },
  floor, walls,
  feel(s, b) {
    if (s.time < s.hold) return { face: b.view, max: 0.001, dash: false, jump: false }; const Z = zoneAt(s, b.x, b.z, b.y), ground = Z?.kind === 'water' ? 0.62 : Z?.kind === 'wire' ? 0.42 : Z?.kind === 'mud' ? 0.75 : 1;
    return { face: b.view, max: 0.86 * gunOf(b).move * ground * (s.bend.speed ?? 1) * (s.rule.burden?.(s, b) ?? 1) * (b.sprint ? 1.34 : (1 - 0.42 * b.ads) * (1 - 0.45 * b.duck) * (1 - 0.55 * b.flat)), ice: Z?.kind === 'ice' ? 0.3 : undefined, dash: (b.human < 0 || b.sprint) && !b.prone ? undefined : false, jump: b.flat > 0.25 ? false : undefined };
  },
  /** Pads get a slower stick over a target and a gentle pull towards it, stronger down the sights. The keyboard cannot look up or down, so it is helped all the way. */
  assist(s, b, dt, moving, keys) {
    if (b.blind > 0.3) return 1; let best = null, bd = keys ? 0.3 : 0.1; const p = eye(b); for (const o of foes(s, b)) { const dx = o.x - p.x, dz = o.z - p.z, d = hyp(dx, dz); if (d > 60) continue; const yaw = wrapAngle(Math.atan2(dx, dz) - b.view), tilt = Math.atan2(o.y + 1.9 * tall(o) - p.y, d) - b.tilt, off = keys ? Math.abs(yaw) : hyp(yaw, tilt * 0.7); if (off < Math.max(bd, best ? 0 : 0.9 / Math.max(d, 1)) && sees(s, b, o)) { bd = off; best = { yaw, tilt, wide: Math.atan2(0.75, d) }; } }
    if (!best) return 1; const pull = (moving ? 2.2 + 2.4 * b.ads : 0) * dt; if (Math.abs(best.yaw) > best.wide * 0.4) b.view += best.yaw * Math.min(1, keys ? pull * 1.6 : pull); b.tilt += best.tilt * Math.min(1, keys ? 9 * dt : Math.abs(best.tilt) > 0.02 ? pull : 0); return 0.55;
  },
  /** One step of a bird's own movement and aim, for a LAN guest to run ahead of the host. */
  foresee(s, b, p, dt) { const inp = (b.inp = s.steer(b, ops.input(p))); s.move(b, inp.wx, inp.wz, inp, dt); ops.aim(s, b, inp, dt); },
  aim(s, b, inp, dt) {
    const { ax = 0, ay = 0 } = inp, G = gunOf(b), slow = 1 - b.ads * (G.scope ? 0.72 : 0.4), sticky = ops.assist(s, b, dt, hyp(ax, ay, inp.mx ?? 0, inp.my ?? 0) > 0.1 || inp.fire, inp.keys), v = Math.sqrt(b.S.turn) * sticky * slow * dt;
    b.view -= ax * 3.3 * v; b.tilt = clamp(b.tilt + ay * 2 * v, -1.1, 1.1); if (inp.keys && sticky === 1) b.tilt *= Math.exp(-2 * dt);
  },
  tall, open,
  /** Follow one bullet to whatever it meets first: { t, wall, who, head, box }. box: a sentry gun or a gunship. */
  trace(s, by, p, d) {
    const w = cast(s, p, d, s.reach); let t = w.t, who = null, head = false, box = null; for (const o of s.birds) { if (o.out || o === by || o.team === by.team) continue; const h = meets(o, p, d, s.bend.head); if (h && h.t < t) { t = h.t; who = o; head = h.head; } }
    for (const g of s.guns) if (g.team !== by.team) { const h = ball(g, g.y + 1.3, 0.9, p, d); if (h !== null && h < t) { t = h; who = null; box = g; } } for (const g of s.ships) if (g.team !== by.team) { const h = ball(g, g.y, 2.4, p, d); if (h !== null && h < t) { t = h; who = null; box = g; } } return { t, wall: w, who, head, box };
  },
  /** What a bullet leaves behind: a hole, or feathers. */
  land(s, h, p, d) { const x = p.x + d.x * h.t, y = p.y + d.y * h.t, z = p.z + d.z * h.t; if (h.who) { if (h.who.safe > 0) s.mark('spark', x, y, z); else s.mark('feather', x, y, z, { color: '#ffffff', dx: d.x, dy: d.y, dz: d.z, head: h.head }); } else if (h.box) s.mark('spark', x, y, z); else if (h.t < (s.reach ?? 90) - 1) s.mark('chip', x, y, z, { nx: h.wall.nx, ny: h.wall.ny, nz: h.wall.nz }); return { x, y, z }; },
  /** A single shot from something that is not a bird. by: whoever called it in. */
  pellet(s, by, p, yaw, tilt, spread, dmg, how, sound) { const a = s.rng.range(0, 6.283), q = Math.sqrt(s.rng.next()) * spread, d = look(yaw + Math.cos(a) * q, tilt + Math.sin(a) * q), at = { x: p.x, y: p.y, z: p.z }, h = ops.trace(s, by, at, d), e = ops.land(s, h, at, d); s.tracers.push({ by: -1, fx: p.x, fy: p.y, fz: p.z, ...e, life: 0.09 }); if (h.who) ops.hurt(s, h.who, dmg * (h.head ? 1.4 : 1), by, how); else if (h.box) h.box.hp -= dmg; s.mark('bang', p.x, p.y, p.z, { gun: sound, by: -1 }); },
  shoot(s, b) {
    const G = gunOf(b), p = eye(b), fast = b.speed > 3 ? 1.25 : 1, set = G.bipod && (b.duck > 0.5 || b.flat > 0.5), spread = ((G.spread[0] * (1 - b.ads) + G.spread[1] * b.ads) * fast * (1 - 0.3 * b.duck) * (1 - 0.45 * b.flat) * (b.grounded ? 1 : 1.7) * (b.drop > 0 ? 1.25 : 1) + b.bloom * (1 - 0.7 * b.ads)) / b.S.steady ** 0.4;
    b.cool = G.every; b.ammo[b.gun]--; b.fired = true; b.safe = 0; if (!G.quiet) b.radar = s.time; b.load = 0; let last = null; const hurt = new Map();
    if (G.rocket) { const d = look(b.view + s.rng.range(-1, 1) * spread, b.tilt + s.rng.range(-1, 1) * spread); s.rockets.push({ x: p.x + d.x * 1.4, y: p.y - 0.25 + d.y * 1.4, z: p.z + d.z * 1.4, vx: d.x * 42, vy: d.y * 42, vz: d.z * 42, by: b.id, t: 0 }); }
    else for (let i = 0; i < (G.pellets ?? 1); i++) {
      const a = s.rng.range(0, 6.283), q = Math.sqrt(s.rng.next()) * spread, d = look(b.view + Math.cos(a) * q, b.tilt + Math.sin(a) * q), h = ops.trace(s, b, p, d); last = ops.land(s, h, p, d); if (i % 2 === 0) s.tracers.push({ by: b.id, ...last, life: 0.07 }); const L = s.longer ?? 1, f = clamp((h.t / L - G.range[0]) / (G.range[1] - G.range[0]), 0, 1), dmg = (G.dmg[0] * (1 - f) + G.dmg[1] * f) * LETHAL * (h.head ? HEAD : 1);
      if (h.who) { const k = hurt.get(h.who) ?? { n: 0, head: false }; k.n += dmg; k.head ||= h.head; hurt.set(h.who, k); } else if (h.box) { h.box.hp -= dmg; b.mark = 0.14; b.markHead = false; s.tell(b, 'tick', {}); }
    }
    for (const [o, k] of hurt) ops.hurt(s, o, k.n * b.S.dash ** 0.5, b, G.name, k.head);
    const up = (G.kick * (1 - 0.35 * b.ads) * (1 - 0.4 * b.flat) * (set ? 0.45 : 1)) / b.S.steady ** 0.6; b.tilt = Math.min(1.1, b.tilt + up); b.rise += up; b.view += s.rng.range(-0.35, 0.35) * up; b.bloom = Math.min(0.03, b.bloom + G.kick * 0.35 * (G.bloom ?? 1)); s.tell(b, 'shot', { gun: b.gun }); s.mark('bang', b.x, b.y + 2.4, b.z, { gun: b.gun, by: b.id, quiet: !!G.quiet, ping: !!G.ping && b.ammo[b.gun] === 0 });
    if (b.gun === b.extra && b.ammo[b.gun] <= 0) { if (b.spare > 0) b.spare--; else { delete b.ammo[b.extra]; b.extra = null; b.gun = b.main; b.swap = 0.5; b.ads = 0; b.cool = 0; } } return last;
  },
  hurt(s, o, n, by, how, head = false) {
    by ??= o; if (o.out || (by !== o && by.team === o.team)) return;
    if (o.safe > 0) { if (by !== o) { by.exposed = s.time + 4; by.radar = s.time + 4; } return; }                      // shooting at someone fresh out of the nest only gives you away
    n *= s.bend.bite ?? 1; if (s.rule.sure && by !== o) n = 999; if (by !== o && by.hot > s.time) n *= 2; if (o.plates > 0) { const k = Math.min(o.plates, n); o.plates -= k; n -= k; if (o.plates <= 0) s.tell(o, 'clang'); }
    o.hp -= n; o.calm = 0; o.hurt = 0.3; o.from = { x: by.x, z: by.z, t: s.time }; if (by !== o) { o.mind.foe = by; by.mark = head ? 0.22 : 0.14; by.markHead = head; s.tell(by, 'tick', { head }); } s.tell(o, 'hurt');
    if (o.hp > 0) return; const R = s.rule, fresh = by !== o && s.nests && s.time - o.bornAt < 5, burst = /grenade|airstrike|carpet|gull|rocket|bomb|mine|train|shell|guards/i.test(how) || (GUNS.pump.name === how || GUNS.db.name === how ? hyp(by.x - o.x, by.z - o.z) < 7 : false); o.hp = 0; o.out = true; o.outAt = s.time; o.speed = 0; o.back = R.noBack ? 1e6 : fresh ? 1.8 : 3.5; o.deaths++; o.killer = by; o.gibbed = burst; o.lost = head && !burst; o.fallen = by === o ? 0 : Math.atan2(o.x - by.x, o.z - by.z); s.graves.push({ x: o.x, z: o.z, t: s.time, team: o.team }); if (s.graves.length > 12) s.graves.shift(); s.tell(o, 'eliminated'); s.mark('poof', o.x, o.y + 1.8 * tall(o), o.z, { color: o.color, id: o.id, burst, head: o.lost, a: o.fallen }); s.feed.push({ by: by === o ? null : by, o, how, head, t: s.time, c: o.color, k: by.color }); if (s.feed.length > 5) s.feed.shift();
    if (by === o) { if (!R.kill && !/train|shell/.test(how)) { if (R.teams) s.goals[1 - o.team]++; else s.goals[o.id] = Math.max(0, s.goals[o.id] - 1); } s.say(o, { 'nest guards': 'Their nest guards got you', lava: 'Mind the lava', 'the haze': 'The haze got you', train: 'Mind the train', shell: 'Shelled', bomb: 'Too close to the bomb', 'hot sauce': 'Your own hot sauce' }[how] ?? 'Your own grenade', '#ff7a7a'); R.died?.(s, o, ops); return; }
    by.kills++; if (R.kill) R.kill(s, by, o, how, ops); else s.goals[slot(s, by)]++; if (!fresh) by.streak++; else { by.exposed = s.time + 6; by.radar = s.time + 6; s.say(by, 'Spawn kill: they can all see you', '#ff9a4d'); } if (s.bend.vamp) by.hp = Math.min(by.max, by.hp + 55); by.mark = 0.4; by.killed = true; s.tell(by, 'lap', {}); by.chain = s.time - (by.lastKill ?? -99) < 4 ? (by.chain ?? 1) + 1 : 1; by.lastKill = s.time; s.say(o, `${by.name}, ${how}`, '#ff7a7a'); if (!fresh) s.say(by, s.time - by.diveAt < 1.1 && by.prone && by.chain < 2 ? 'Drop shot!' : by.chain > 1 ? ['Double kill!', 'Triple kill!', 'Slaughter!', 'Flockbuster!'][Math.min(by.chain, 5) - 2] : head ? `Headshot! ${o.name}` : burst ? `${o.name} is in pieces` : `${o.name} down`, by.chain > 1 ? '#ff5a4a' : '#ffd21f');
    R.died?.(s, o, ops); if (!fresh && R.streaks) earn(s, by);
  },
  airstrike(s, by) {
    const list = foes(s, by), aim = list.map((o) => ({ o, n: list.filter((q) => hyp(q.x - o.x, q.z - o.z) < 9).length })).sort((a, b) => b.n - a.n)[0]?.o ?? { x: 0, z: -ops.end(by) * 15 }, a = s.rng.range(0, 6.283), far = s.nests ? s.nest - 6 : s.hz - 2;
    for (let i = 0; i < 6; i++) { const k = (i - 2.5) * 4.6; s.strikes.push({ x: clamp(aim.x + Math.cos(a) * k + s.rng.range(-1.5, 1.5), 2 - s.hx, s.hx - 2), z: clamp(aim.z + Math.sin(a) * k + s.rng.range(-1.5, 1.5), -far, far), at: s.time + 2 + i * 0.22, by: by.id }); }
    s.birds.forEach((b) => s.say(b, b.team === by.team ? `${by.name}: airstrike on the way` : 'Airstrike! Get clear', b.team === by.team ? '#7fdcff' : '#ff7a7a')); s.mark('jet', aim.x, 20, aim.z);
  },
  /** Anything solid in between saves you. */
  blast(s, x, y, z, r, dmg, by, how) {
    s.mark('blast', x, y, z); for (const g of [...s.guns, ...s.ships]) if (by && g.team !== by.team && hyp(g.x - x, g.y - y, g.z - z) < r) g.hp -= dmg;
    for (const o of s.birds) { if (o.out) continue; const d = hyp(o.x - x, (o.y + 1.4 - y) * 0.7, o.z - z); if (d > r) continue; const n = d || 1, p = { x, y: y + 0.5, z }, h = 1.8 * tall(o), e = hyp(o.x - x, o.y + h - p.y, o.z - z) || 1; if (cast(s, p, { x: (o.x - x) / e, y: (o.y + h - p.y) / e, z: (o.z - z) / e }, e).t < e - 0.8) continue; o.vx += ((o.x - x) / n) * 6; o.vz += ((o.z - z) / n) * 6; ops.hurt(s, o, dmg * clamp(1.25 - d / r, 0, 1), by, how); }
  },
  throw(s, b) { const d = look(b.view, b.tilt + 0.22), L = LOBS[b.lobs]; b.lob--; b.swap = Math.max(b.swap, 0.35); b.throwT = 0.35; b.safe = 0; const v = L.mine ? 9 : 19; s.nades.push({ x: b.x + d.x * 0.6, y: b.y + eyeOf(b) - 0.2, z: b.z + d.z * 0.6, vx: d.x * v + b.vx * 0.5, vy: d.y * v + 1.5, vz: d.z * v + b.vz * 0.5, fuse: L.fuse, by: b, spin: 0, kind: b.lobs }); s.tell(b, 'dash'); },
  /** What each kind of grenade does when its time comes. */
  burst(s, g) {
    if (g.kind === 'sauce') { const y = floor(s, g.x, g.z, g); s.fires.push({ x: g.x, y, z: g.z, r: 3.6, until: s.time + 6, by: g.by.id, tick: 0 }); s.mark('spat', g.x, g.y + 0.4, g.z, { color: '#ff6a2a' }); s.mark('blast', g.x, y + 0.2, g.z, { small: true }); }
    else if (g.kind === 'disco') { s.mark('flash', g.x, g.y + 0.6, g.z); for (const o of s.birds) { if (o.out || (o.team === g.by.team && o !== g.by)) continue; const d = hyp(o.x - g.x, o.z - g.z); if (d > 24 || !open(s, { x: g.x, y: g.y + 0.6, z: g.z }, o)) continue; const facing = Math.abs(wrapAngle(Math.atan2(g.x - o.x, g.z - o.z) - o.view)) < 1.1; o.blind = Math.max(o.blind, (facing ? 3 : 0.8) * (1.15 - d / 26)); if (o !== g.by) { g.by.mark = 0.14; s.tell(g.by, 'tick', {}); } } }
    else ops.blast(s, g.x, g.y, g.z, g.kind === 'mine' ? 5.5 : 6.5, 120, g.by, g.kind === 'mine' ? 'nest mine' : 'grenade');
  },
  step(s, dt) {
    const R = s.rule;
    for (const b of s.birds) {
      if (b.mark > 0 && (b.mark -= dt) <= 0) b.killed = false; if (b.hurt > 0) b.hurt -= dt; if (b.blind > 0) b.blind -= dt;
      if (b.back > 0 && (b.back -= dt) <= 0) { ops.respawn(s, b); continue; } if (b.out) continue; if (b.fly) { if (b.human >= 0) ops.aim(s, b, b.inp ?? {}, dt); continue; }
      const S = b.S, inp = b.inp ?? {}, human = b.human >= 0, G0 = gunOf(b); if (human) { ops.aim(s, b, inp, dt); ops.choose(s, b, inp); } const G = gunOf(b), press = ops.tapped(b, inp, 'fire'), quick = S.recharge ** 0.7;
      if (ops.tapped(b, inp, 'call') && s.time > s.hold) { if (!call(s, b, ops) && R.streaks) s.say(b, 'No killstreak ready yet', '#ffc9e3'); } else if (!human && b.perks.length && s.time - b.perkAt > 1.5 + (b.id % 5) * 0.7) call(s, b, ops);
      b.calm += dt; if (b.calm > REGEN && !s.bend.vamp && !b.tough && !R.noHeal) b.hp = Math.min(b.max, b.hp + 45 * dt); b.cool -= dt; b.bloom *= Math.exp(-7 * dt); const settle = b.rise * Math.min(1, 6 * dt); if (b.cool < G.every * 0.4) { b.rise -= settle; b.tilt -= settle * 0.75; } if (b.throwT > 0) b.throwT -= dt; if (b.peck > 0) b.peck -= dt;
      const aiming = inp.sights && !G.melee && b.drop <= 0 && b.load <= 0 && b.swap <= 0 && b.dashT <= 0 && b.stun <= 0; b.ads = clamp(b.ads + (aiming ? dt : -dt * 1.4) / G0.ads, 0, 1);
      const ahead = inp.wx * Math.sin(b.view) + inp.wz * Math.cos(b.view) > 0.85; b.jog = ahead && !b.prone && !inp.fire && !inp.sights && b.load <= 0 ? b.jog + dt : 0; const slid = b.dashT > 0; if (slid && b.slide <= 0) { b.slide = 0.55; b.low = false; } if (b.slide > 0) b.slide -= dt;
      // Tap to crouch, hold to hit the dirt. From the dirt, a tap brings you to a crouch and a jump to your feet.
      if (ops.tapped(b, inp, 'duck') && !slid && !b.sprint) { if (b.prone) { b.prone = false; b.low = b.dived = true; } else b.low = !b.low; } b.duckT = inp.duck ? b.duckT + dt : 0; if (!inp.duck) b.dived = false;
      if (((b.duckT > 0.2 && !b.dived) || inp.lie) && !b.prone && !slid && b.grounded) { b.prone = b.dived = true; b.low = false; b.drop = 0.42; b.diveAt = s.time; b.ads = 0; s.tell(b, 'land', { grade: 'ok', force: 0.35 }); } if (b.prone && (inp.rise || !b.grounded)) b.prone = false; if (b.drop > 0) b.drop -= dt; b.flat = clamp(b.flat + (b.prone ? dt : -dt) * 3.4, 0, 1);
      if (inp.jump && b.prone) b.prone = false; if (inp.jump || b.jog > 0.35) b.low = false; b.sprint = b.jog > 0.35; b.duck = clamp(b.duck + (b.low || b.slide > 0 ? dt : -dt) * 7, 0, 1);
      if (b.swap > 0) b.swap -= dt;
      if (ops.tapped(b, inp, 'side') && b.load <= 0 && !G.melee && !R.sure) { const to = b.gun === b.extra ? b.main : b.gun === b.main ? b.extra ?? b.side : b.main; if (to !== b.gun) { b.gun = to; b.ammo[b.gun] ??= full(b); b.swap = 0.35; b.ads = 0; b.salvo = 0; s.tell(b, 'click'); } }
      if (ops.tapped(b, inp, 'lobs') && b.lob > 0 && b.swap <= 0 && s.time > s.hold) ops.throw(s, b);
      if ((ops.tapped(b, inp, 'peck') || (press && (G.melee || (R.sure && b.ammo[b.gun] <= 0)))) && b.peck <= 0) { b.peck = 0.75; b.load = 0; b.safe = 0; s.tell(b, 'dash'); const o = foes(s, b).find((q) => { const dx = q.x - b.x, dz = q.z - b.z; return hyp(dx, dz) < (G.melee ? 3.2 : 2.9) * S.reach && Math.abs(q.y - b.y) < 2 && Math.abs(wrapAngle(Math.atan2(dx, dz) - b.view)) < 0.8 && clear(s, b.x, b.z, q.x, q.z, b.y + 2); }); if (o) ops.hurt(s, o, b.tough || !o.tough ? 100 : 60, b, 'beak'); }
      const have = b.ammo[b.gun]; if (b.load > 0) { if ((b.load -= dt * quick) <= 0) { b.load = 0; b.ammo[b.gun] = full(b); s.tell(b, 'loaded'); } }
      else if (b.swap <= 0 && !G.melee && !R.sure && have < full(b) && (ops.tapped(b, inp, 'reload') || (have <= 0 && b.cool <= 0))) { b.load = G.reload; b.salvo = 0; s.tell(b, 'reload', { t: G.reload / quick }); }
      b.held.reload = !!inp.reload; const can = b.load <= 0 && b.swap <= 0 && b.peck <= 0.45 && b.ammo[b.gun] > 0 && b.stun <= 0 && !G.melee && s.time > s.hold;
      if (G.burst) { if (b.salvo > 0 && can && b.cool <= 0) { ops.shoot(s, b); if (--b.salvo <= 0) b.cool = G.gap; } else if ((press || b.eager > 0) && can && b.salvo <= 0 && b.cool <= 0 && !b.sprint) { b.eager = 0; b.salvo = G.burst - 1; ops.shoot(s, b); } else if (press) b.eager = 0.2; else if (b.eager > 0) b.eager -= dt; if (!can) b.salvo = 0; }
      else if (inp.fire && (G.auto || press || b.eager > 0) && b.cool <= 0 && can && !b.sprint) { b.eager = 0; ops.shoot(s, b); } else if (press) b.eager = 0.2; else if (b.eager > 0) b.eager -= dt;
      if (b.sprint && inp.fire) b.sprint = false;
      if (b.exposed > s.time) b.radar = s.time; ops.ground(s, b, dt);
      // The nest looks after its own: a short warning, then its guards open fire.
      if (trespass(s, b)) { const was = b.nest; b.nest += dt; if (was < 0.4 && b.nest >= 0.4) { s.say(b, 'Enemy nest! Get out', '#ff5a4a'); s.tell(b, 'click'); } if (b.nest > NEST_TIME && Math.floor(b.nest * 5) !== Math.floor(was * 5)) { s.mark('guard', b.x, b.y + 1.6 * tall(b), b.z, { by: b.id }); ops.hurt(s, b, 13, b, 'nest guards'); } } else b.nest = Math.max(0, b.nest - dt * 1.5);
    }
    if (s.tracers.length) { for (const t of s.tracers) t.life -= dt; s.tracers = s.tracers.filter((t) => t.life > 0); }
    for (const g of s.nades) {
      const L = LOBS[g.kind]; if (g.stuck) { if ((g.arm = (g.arm ?? 0) + dt) > 1 && s.birds.some((o) => !o.out && o.team !== g.by.team && o.safe <= 0 && hyp(o.x - g.x, o.y - g.y, o.z - g.z) < 2.8)) g.fuse = 0; } else {
        g.vy -= 24 * s.grav * dt; g.spin += dt * 9; const v = hyp(g.vx, g.vy, g.vz); if (v > 0.01) { const w = cast(s, g, { x: g.vx / v, y: g.vy / v, z: g.vz / v }, v * dt + 0.15); if (w.t < v * dt + 0.15 && (w.nx || w.ny || w.nz)) { if (L.burst) g.fuse = 0; else if (L.mine && w.ny > 0) g.stuck = true; const k = g.vx * w.nx + g.vy * w.ny + g.vz * w.nz; g.vx = (g.vx - 1.45 * k * w.nx) * 0.72; g.vy = (g.vy - 1.45 * k * w.ny) * 0.72; g.vz = (g.vz - 1.45 * k * w.nz) * 0.72; } else { g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; } } g.y = Math.max((s.land?.(g.x, g.z) ?? 0) + 0.15, g.y); }
      if ((g.fuse -= dt) <= 0) { g.dead = true; if (!L.mine || g.stuck) ops.burst(s, g); }
    }
    if (s.nades.length) s.nades = s.nades.filter((g) => !g.dead);
    for (const g of s.rockets) { g.t += dt; const v = 42, d = { x: g.vx / v, y: g.vy / v, z: g.vz / v }, by = s.birds[g.by], h = ops.trace(s, by, g, d); if (h.t < v * dt + 0.1 || g.t > 4) { g.gone = true; ops.blast(s, g.x + d.x * Math.max(0, h.t - 0.3), Math.max((s.land?.(g.x, g.z) ?? 0) + 0.2, g.y + d.y * Math.max(0, h.t - 0.3)), g.z + d.z * Math.max(0, h.t - 0.3), 5.6, 150, by, 'rocket'); } else { g.x += g.vx * dt; g.y += g.vy * dt; g.z += g.vz * dt; } } if (s.rockets.length) s.rockets = s.rockets.filter((g) => !g.gone);
    for (const f of s.fires) if ((f.tick += dt) >= 0.25) { f.tick -= 0.25; for (const o of s.birds) if (!o.out && (o.id === f.by || o.team !== s.birds[f.by].team) && Math.abs(o.y - f.y) < 1.5 && hyp(o.x - f.x, o.z - f.z) < f.r) ops.hurt(s, o, 10, s.birds[f.by], 'hot sauce'); } if (s.fires.length) s.fires = s.fires.filter((f) => s.time < f.until);
    if (s.strikes.length) { for (const q of s.strikes) if (s.time >= q.at) { q.dead = true; ops.blast(s, q.x, floor(s, q.x, q.z, { y: 9 }), q.z, 6, 130, s.birds[q.by] ?? null, q.by < 0 ? 'shell' : 'airstrike'); } s.strikes = s.strikes.filter((q) => !q.dead); }
    stepStreaks(s, dt, ops); MAPS[s.map]?.step?.(s, dt, ops); R.step?.(s, dt, ops);
    for (const b of s.birds) b.score = s.goals[slot(s, b)];
  },
  /** What is underfoot: lava burns, springs throw you in the air. */
  ground(s, b, dt) {
    if (s.zones && b.grounded && zoneAt(s, b.x, b.z, b.y)?.kind === 'lava' && (b.sear = (b.sear ?? 0) + dt) > 0.2) { b.sear = 0; ops.hurt(s, b, 14, b, 'lava'); }
    if (s.pads && b.grounded) for (const q of s.pads) if (!q.sky && Math.abs(b.y - q.y) < 0.6 && hyp(b.x - q.x, b.z - q.z) < 1.3) { b.vy = q.up * Math.sqrt(s.grav); b.vx = q.dx; b.vz = q.dz; b.grounded = false; b.y += 0.05; b.prone = false; s.tell(b, 'jump'); s.mark('pow', b.x, b.y + 0.4, b.z, { color: '#7ff5c0' }); break; }
  },
  /** Come back in your own nest, wherever the enemy is not looking and nobody has just died. If every corner of it is watched, come in from the side instead. Without sides, anywhere quiet will do. */
  respawn(s, b) {
    const them = foes(s, b), us = s.birds.filter((o) => o.team === b.team && o !== b && !o.out), home = s.rule.home && !MAPS[s.map].loose ? ops.end(b) : 0; let best = null, bs = -Infinity; s.graves = s.graves.filter((g) => s.time - g.t < 9);
    const list = home ? s.spawns.map(([x, z]) => [x, home * z]) : Array.from({ length: 22 }, () => { const n = s.rng.pick(s.nodes); return [n.x, n.z, n.y]; });
    for (const [x, z, y = 0] of list) {
      if (y > 0.1 || boxAt(s, x, 0.1, z, 1) || us.some((o) => hyp(o.x - x, o.z - z) < 1.8)) continue; const near = Math.min(60, ...them.map((o) => hyp(o.x - x, o.z - z))), seen = them.filter((o) => clear(s, o.x, o.z, x, z, 2.2)).length, bad = s.graves.reduce((n, g) => n + (g.team === b.team && hyp(g.x - x, g.z - z) < 13 ? 7 : 0), 0) + [...s.nades, ...s.strikes, ...s.fires].reduce((n, g) => n + (hyp(g.x - x, g.z - z) < 9 ? 25 : 0), 0);
      const v = (b.sick ? -Math.abs(near - 18) : Math.min(near, 34)) - seen * 14 - bad + (Math.abs(z) > s.nest ? 9 : 0) - Math.min(40, ...us.map((o) => hyp(o.x - x, o.z - z))) * (home ? 0.1 : s.rule.teams ? 0.25 : 0) + s.rng.range(0, 6); if (v > bs) { bs = v; best = [x, z]; }
    }
    s.spawnAt(b, ...(best ?? [home * 4, (home || 1) * (s.hz - 3)])); b.out = false; ops.arm(s, b); b.safe = s.rule.nests ? 3 : 2; s.tell(b, 'reset');
  },
  over: (s) => (s.rule.over ? s.rule.over(s) : Math.max(...s.goals) >= s.win), worth: (s, b) => s.rule.worth(s, b),

  // ---- rivals
  bot(s, b) {
    const M = b.mind, r = s.rng, G = gunOf(b), R = s.rule, was = M.see, bare = G.melee || (R.sure && b.ammo[b.gun] <= 0); let foe = null, bs = Infinity; if (s.time < s.hold) return {};
    if (b.blind < 0.6) for (const o of foes(s, b)) { const d = hyp(o.x - b.x, o.z - b.z), off = Math.abs(wrapAngle(Math.atan2(o.x - b.x, o.z - b.z) - b.view)); if (off > 1.25 && d > 6 && o !== M.foe && o !== was) continue; if (s.bend.night && d > 26) continue; if (!sees(s, b, o)) continue; const v = d + o.hp * 0.05 - (o === was ? 5 : 0) - (o === M.foe ? 3 : 0); if (v < bs) { bs = v; foe = o; } }
    if (foe !== was) { M.met = s.time + (b.jam > s.time ? 0.25 : 0); M.high = r.chance((0.12 + 0.3 * b.skill) * (s.bend.head ? 2 : 1)); } M.see = foe; if (foe) { M.wasAt = { x: foe.x, y: foe.y, z: foe.z, t: s.time }; M.foe = null; }
    const wild = G.scope ? 1.5 : 1; M.ex = (r.next() - 0.5) * (0.25 - 0.16 * b.skill) * wild * (1 + 1.3 * easy(b)); M.ey = (r.next() - 0.5) * (0.13 - 0.08 * b.skill) * wild * (1 + easy(b)); const out = { fire: false, sights: false, reload: false, side: false, lobs: false, peck: false, duck: false, lie: false, rise: false, jump: false, dash: false, call: false }, have = b.ammo[b.gun] / full(b);
    if (b.gun === b.side && b.ammo[b.main] > 0 && !foe) out.side = true; if (!foe && have < 0.5 && s.time - (M.wasAt?.t ?? -9) > 0.8) out.reload = true;
    // A bird that hears someone nearby, or is shot at, turns to look.
    if (!foe) { const o = M.foe && !M.foe.out ? M.foe : foes(s, b).find((q) => s.time - q.radar < 1 && hyp(q.x - b.x, q.z - b.z) < 26); M.turn = o ? Math.atan2(o.x - b.x, o.z - b.z) : null; if (r.chance(0.2)) M.foe = null; }
    if (trespass(s, b)) M.goal = { x: clamp(b.x, -20, 20), z: ops.end(b) * -(s.nest - 9) }; if (b.prone && !foe && s.time - (M.wasAt?.t ?? -9) > 1.6) out.rise = true;
    const go = (to) => { const w = route(s, b, to), dx = w.x - b.x, dz = w.z - b.z, d = hyp(dx, dz) || 1; return { wx: dx / d, wz: dz / d }; };
    // Wedged against something: hop and try another way.
    if (hyp(b.x - (M.px ?? 1e3), b.z - (M.pz ?? 1e3)) > 0.8) { M.px = b.x; M.pz = b.z; M.pt = s.time; } else if (!foe && !M.post && s.time - M.pt > 1.4) { M.pt = s.time; M.goal = null; M.way = null; const a = r.range(0, 6.283); return { ...out, rise: true, jump: true, wx: Math.sin(a), wz: Math.cos(a) }; } M.post = false;
    const close = (g, n) => hyp(g.x - b.x, g.z - b.z) < n, danger = [...s.nades.filter((g) => g.by !== b && !g.stuck && close(g, 7)), ...s.strikes.filter((q) => close(q, 7)), ...s.fires.filter((q) => Math.abs(q.y - b.y) < 1.5 && close(q, q.r + 1)), ...(s.train && s.train.warn && Math.abs(b.z) < 3 && b.y < 2 ? [{ x: b.x, z: b.z > 0 ? -2 : 2 }] : [])][0]; if (danger && r.chance(0.3 + 0.6 * b.skill)) { const a = Math.atan2(b.x - danger.x, b.z - danger.z); return { ...out, rise: true, wx: Math.sin(a), wz: Math.cos(a), dash: r.chance(0.4 * b.skill) }; }
    if (foe && b.nest > 0.8) return { ...out, rise: true, ...go(M.goal) }; let want = R.goal?.(s, b); const at = want?.at ?? want;
    if (foe && !(want?.rush && b.hp > 35) && !(want?.use && close(want, want.r) && b.use > 0.4)) {
      const dx = foe.x - b.x, dz = foe.z - b.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d; if (!M.side || r.chance(0.12)) M.side = r.chance(0.5) ? 1 : -1;
      if (bare) { if (d < 3 && Math.abs(foe.y - b.y) < 2) out.peck = true; const w = go(M.wasAt), k = d > 5 ? 0.35 * M.side : 0; return { ...out, peck: d < 3.1, wx: w.wx + uz * k, wz: w.wz - ux * k, jump: r.chance(0.05), dash: d < 9 && r.chance(0.25 * b.skill) }; }
      if (b.ammo[b.gun] <= 0 && b.gun === b.main && d < 14 && r.chance(b.skill)) out.side = true; if (d < 2.6) out.peck = true; if (b.lob > 0 && d > (b.lobs === 'mine' ? 6 : 9) && d < 20 && r.chance(0.02 + 0.03 * b.skill)) out.lobs = true;
      if ((b.hp < 40 || b.load > 0) && !b.tough && r.chance(0.35 + 0.55 * b.skill)) { let hide = null, hd = 13; for (const n of s.nodes) { const k = hyp(n.x - b.x, n.z - b.z); if (k < hd && Math.abs(n.y - b.y) < 1 && !clear(s, foe.x, foe.z, n.x, n.z, 2.9 + b.y)) { hd = k; hide = n; } } if (hide) return { ...out, rise: true, ...go(hide), dash: r.chance(0.15) }; }
      if (d > 14 && b.duck < 0.5 && !b.low && !b.prone && r.chance(0.05 * b.skill)) out.duck = true; if (d > 17 && !b.prone && r.chance((G.scope || b.gun === 'm249' ? 0.022 : 0.006) * b.skill)) out.lie = true; if (b.prone && d < 11 && s.time - b.diveAt > 1.8) out.rise = true; if (d < 13 && !b.prone && b.load <= 0 && s.time - (M.met ?? 0) > 0.25 && r.chance(0.05 * Math.max(0, b.skill - 0.45))) out.lie = true;
      const push = clamp((d - G.near) / 5, -1, 1), k = G.scope ? 0.35 : 0.8; let wx = ux * push + uz * M.side * k, wz = uz * push - ux * M.side * k; const nx = b.x + wx * 1.6, nz = b.z + wz * 1.6; if (boxAt(s, nx, b.y + 0.71, nz, 0.6) || zoneAt(s, nx, nz, b.y)?.kind === 'lava' || (b.y > 1 && floor(s, nx, nz, b) < b.y - 1.5 && !r.chance(0.1))) { M.side *= -1; if (push > 0.3) return { ...out, ...go(foe) }; wx = -uz * M.side * -1; wz = ux * M.side * -1; } return { ...out, wx, wz, jump: d < 8 && r.chance(0.03 * b.skill) };
    }
    // Something to do: a perch to hold, an egg to carry, a crate that has just landed.
    const crate = !want?.rush && s.drops.find((q) => q.y < 12 && (q.team < 0 || q.team === b.team) && close(q, 20) && b.id % 3 !== 2);
    if (want && !crate) {
      if (want.hold && close(want, want.r * 0.8) && Math.abs((want.y || 0) - b.y) < 2) { M.post = true; if (want.use) return { ...out, wx: 0, wz: 0, rise: true }; if (!M.goal || M.goal.src !== want.src || close(M.goal, 1.2) || r.chance(0.02)) { const a = r.range(0, 6.283), q = r.range(0, want.r * 0.75); M.goal = { x: want.x + Math.sin(a) * q, z: want.z + Math.cos(a) * q, y: want.y, src: want.src, key: want.key }; if (boxAt(s, M.goal.x, (want.y || 0) + 0.1, M.goal.z, 0.8)) M.goal = { x: at.x, y: at.y, z: at.z, src: want.src, key: want.key }; } const w = go(M.goal), slow = r.chance(0.5) ? 0 : 0.6; M.turn ??= M.watchAt = (M.watchAt ?? b.view) + r.range(-0.7, 0.7); return { ...out, wx: w.wx * slow, wz: w.wz * slow }; }
      if (!M.goal || M.goal.src !== want.src || M.goal.key !== want.key) { const j = want.hold ? want.r * 0.4 : 0; M.goal = { x: at.x + r.range(-j, j), y: at.y || 0, z: at.z + r.range(-j, j), src: want.src, key: want.key }; if (boxAt(s, M.goal.x, M.goal.y + 0.1, M.goal.z, 0.8)) M.goal = { x: at.x, y: at.y || 0, z: at.z, src: want.src, key: want.key }; M.age = 0; } return { ...out, ...go(M.goal), dash: want.rush && r.chance(0.1) };
    }
    if (crate) { if (M.goal?.src !== crate) M.goal = { x: crate.x, z: crate.z, src: crate }; return { ...out, ...go(M.goal) }; }
    const prey = s.nearest(b, foes(s, b)), fresh = M.wasAt && s.time - M.wasAt.t < 5, cap = s.nests ? s.nest : 1e3; if (!M.goal || M.goal.src || hyp(M.goal.x - b.x, M.goal.z - b.z) < 2.5 || (M.age = (M.age ?? 0) + 1) > 22) { M.age = 0; const at = fresh ? M.wasAt : prey?.o ?? { x: 0, z: 0 }, j = fresh ? 1.5 : 12; M.goal = { x: clamp(at.x + r.range(-j, j), 2 - s.hx, s.hx - 2), z: clamp(at.z + r.range(-j, j), 2 - s.hz, s.hz - 2) }; if (s.nests) M.goal.z = ops.end(b) * Math.max(-(cap - 2.5), M.goal.z * ops.end(b)); if (boxAt(s, M.goal.x, 0.1, M.goal.z, 0.8) || (s.tiers && zoneAt(s, M.goal.x, M.goal.z)?.kind === 'lava')) M.goal = s.nodes.reduce((p, q) => (hyp(q.x - M.goal.x, q.z - M.goal.z) < hyp(p.x - M.goal.x, p.z - M.goal.z) ? q : p)); if (fresh) M.wasAt = null; else if (s.tiers && r.chance(0.3)) M.goal = r.pick(s.nodes.filter((n) => n.y > 1).concat(s.nodes[0])); else if (r.chance(0.45)) M.goal = r.pick(s.nodes.filter((n) => !s.nests || n.z * -ops.end(b) < cap - 2)); }
    return { ...out, ...go(M.goal) };
  },
  live(s, b, dt) {
    const M = b.mind, o = M.see, G = gunOf(b); let yaw, tilt = 0, on = false;
    if (o && !o.out) { const d = hyp(o.x - b.x, o.z - b.z) || 1, settle = clamp(1.5 - (s.time - (M.met ?? 0)) * (0.5 + b.skill), 0.45, 1.5); yaw = Math.atan2(o.x - b.x, o.z - b.z) + M.ex * settle; tilt = Math.atan2(o.y + (G.rocket ? 0.3 : (M.high ? 2.9 : 1.6) * tall(o)) - b.y - eyeOf(b), d) + M.ey * settle; on = s.time - (M.met ?? 0) > (0.9 - 0.6 * b.skill + 0.7 * easy(b)) * (G.scope ? 1.7 : 1); } else yaw = M.turn ?? Math.atan2(M.inp.wx ?? 0, M.inp.wz ?? 1);
    const gap = wrapAngle(yaw - b.view), turn = (2.2 + 3.4 * b.skill) * Math.sqrt(b.S.turn) * dt; b.view += clamp(gap * Math.min(1, 14 * dt), -turn, turn); b.tilt += clamp((tilt - b.tilt) * Math.min(1, 14 * dt), -turn, turn); const d = o ? hyp(o.x - b.x, o.z - b.z) : 99, wide = Math.atan2(G.pellets ? 1.6 : 1, d) + 0.02;
    M.beat = (M.beat ?? 0) + dt; const pull = G.auto ? easy(b) ? M.beat % 1.1 < 0.5 - 0.2 * easy(b) : d < 12 || M.beat % 0.75 < 0.5 : M.beat % ((G.gap ?? G.every) + 0.12 + 0.5 * easy(b)) < 0.05; return { sights: !!o && d > (G.scope ? 4 : 8), fire: on && !o.out && Math.abs(gap) < wide && o.safe <= 0 && pull && (!G.scope || b.ads > 0.95) && d < G.range[1] * 1.15 && !(G.rocket && d < 6) };
  },
};
/** The killstreaks a bird is holding, newest last, for the overlay. */
export const ready = (b) => b.perks.map((id) => STREAKS[id]);
