// Flockdown: a battle royale on an island 2.2 km across. Forty birds ride in on a golden goose, jump out, and start with nothing but a beak.
// The shooting is Beak Ops (ops.js); this file is the flight in, what lies about, the haze that closes in, and how rivals get through it all.
import { clamp, wrapAngle } from '../core/math.js';
import { boxAt, cast, clear, floor, route, walls, zoneAt } from './arena.js';
import { GUNS, LOBS, MAINS, SIDES, SLOTS, fits } from './opsGuns.js';
import { TWISTS } from './opsModes.js';
import { ease as easy } from './stats.js';
import { eyeOf, gunOf, ops, sees, tall } from './ops.js';
import { HALF, ROAD, isle, ways } from './isle.js';

const hyp = Math.hypot, NEWS = '#ffd21f', BAD = '#ff7a7a', GOOD = '#7ff5c0', TALL = 250, WING = 44;
export const FLOCKS = { 1: 'Everyone for themselves', 2: 'Pairs', 4: 'Flocks of four' }, CROWD = 40;
/** Rarer guns come with more attachments and hit a little harder. */
export const RARE = [['Common', '#d8d0dc'], ['Uncommon', '#6fdc5f'], ['Rare', '#4db0ff'], ['Epic', '#c07bff'], ['Legendary', '#ffb52e']];
export const rareOf = (parts) => +(parts?.match(/q(\d)/)?.[1] ?? 0);
/** The haze: radius it closes to, seconds of warning, seconds it takes, damage a second outside. */
const RINGS = [[620, 58, 52, 1], [360, 42, 42, 2], [200, 32, 36, 4], [100, 25, 32, 7], [45, 18, 28, 11], [0, 12, 30, 16]];
const FLOOR = [0.42, 0.32, 0.17, 0.07, 0.02], CHEST = [0.08, 0.3, 0.34, 0.2, 0.08], WORTH = { beak: 0, m1911: 20, python: 28, db: 38, mac10: 41, mp5: 46, thompson: 48, p90: 50, pump: 48, garand: 52, m16: 55, ak: 58, fal: 57, m249: 58, svd: 52, m24: 48 };
export const ROOM = { snacks: 3, lob: 4 };

/** A gun fresh off the ground: { id, parts }. The last part is its rarity. */
export function forge(r, odds) {
  let q = 0, v = r.next(); while (q < 4 && (v -= odds[q]) > 0) q++; const id = r.chance(0.2 - q * 0.03) ? r.pick(SIDES) : r.pick(MAINS), own = SLOTS.map((k) => (SIDES.includes(id) ? [] : fits(id, k).slice(1))), fit = SLOTS.map((k) => fits(id, k)[0]), order = [0, 1, 2, 3].sort((a, b) => hashy(id, a, v) - hashy(id, b, v)); let n = q; for (const i of order) if (n > 0 && own[i].length) { fit[i] = r.pick(own[i]); n--; } return { id, parts: `${fit.join(',')},q${q}` };
}
const hashy = (id, a, v) => (id.charCodeAt(1) * 7 + a * 31 + Math.floor(Math.abs(v) * 1e4) * (a + 3)) % 97;
const value = (id, parts) => (WORTH[id] ?? 0) + rareOf(parts) * 9, spare = (b) => (b.main === 'beak' ? 'main' : b.side === 'beak' ? 'side' : null);
/** What a thing on the ground is called, and its colour. */
export const label = (q) => (q.k === 'gun' ? [GUNS[q.id].name, RARE[rareOf(q.parts)][1]] : q.k === 'shell' ? ['Eggshell armour', '#8fe8ff'] : q.k === 'snack' ? ['Shrimp cocktail', '#ff9ac0'] : q.k === 'lob' ? [`${LOBS[q.id].name}${q.id === 'sauce' ? '' : 's'}`, LOBS[q.id].color] : ['Chest', NEWS]);

/** Put something on the ground. Empty places in the list are used again, so it never grows for long. */
function lay(s, q) { const i = s.loot.findIndex((o) => o.gone && o.k !== 'box'), it = { k: '', id: '', parts: '', gone: false, t: s.time, ...q }; it.x = clamp(it.x, 2 - HALF, HALF - 2); it.z = clamp(it.z, 2 - HALF, HALF - 2); it.y = floor(s, it.x, it.z, { y: (q.y ?? 0) + 0.5 }); if (i >= 0) Object.assign(s.loot[i], it); else s.loot.push(it); }
function spill(s, x, y, z, list) { list.forEach((q, i) => { const a = (i / list.length) * 6.283 + 0.6, d = 1.5 + list.length * 0.12; let X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d; if (boxAt(s, X, y + 0.72, Z, 0.4) || floor(s, X, Z, { y: y + 0.5 }) < y - 1) { X = x; Z = z; } lay(s, { ...q, x: X, y, z: Z }); }); }
const filling = (r) => { const v = r.next(); return v < 0.4 ? { k: 'shell' } : v < 0.75 ? { k: 'snack' } : { k: 'lob', id: r.pick(['frag', 'frag', 'sauce', 'disco', 'mine']) }; };

/** Put a gun in a slot, dropping whatever was there. */
function take(s, b, q, slot) {
  const main = slot === 'main', was = main ? [b.main, b.parts] : [b.side, b.parts2]; if (was[0] !== 'beak') delete b.ammo[was[0]]; if (main) { b.main = q.id; b.parts = q.parts; } else { b.side = q.id; b.parts2 = q.parts; } q.gone = true;
  const held = b.gun; if (held === was[0] || held === 'beak' || value(q.id, q.parts) > value(held, held === b.main ? b.parts : b.parts2) + 6) { b.gun = q.id; b.swap = 0.35; b.ads = 0; b.load = 0; b.salvo = 0; } b.ammo[q.id] = Math.round(gunFull(b, q.id)); if (was[0] !== 'beak') lay(s, { k: 'gun', id: was[0], parts: was[1], x: b.x + Math.sin(b.view) * 1.4, y: b.y, z: b.z + Math.cos(b.view) * 1.4 });
  s.tell(b, 'loaded'); if (b.human >= 0) s.say(b, `${RARE[rareOf(q.parts)][0]} ${GUNS[q.id].name}`, RARE[rareOf(q.parts)][1]);
}
const gunFull = (b, id) => { const was = b.gun; b.gun = id; const n = gunOf(b).mag * b.S.tank ** 0.7; b.gun = was; return n; };
/** The slot a gun would go in, if taking it is plainly right: an empty one, or a better copy of what you have. */
const slotFor = (b, q) => (b.main === q.id ? (rareOf(q.parts) > rareOf(b.parts) ? 'main' : null) : b.side === q.id ? (rareOf(q.parts) > rareOf(b.parts2) ? 'side' : null) : spare(b));
const holds = (b, q) => b.main === q.id || b.side === q.id;

/** Standing on something useful: take it. Guns that would replace another wait for the button. */
function gather(s, b) {
  b.near = -1; let bd = 2.4; for (let i = 0; i < s.loot.length; i++) {
    const q = s.loot[i]; if (q.gone || Math.abs(q.x - b.x) > 2.6 || Math.abs(q.z - b.z) > 2.6 || Math.abs(q.y - b.y) > 2) continue; const d = hyp(q.x - b.x, q.z - b.z); if (d > 2.6) continue;
    if (q.k === 'box') { q.gone = true; const r = s.rng, list = [{ k: 'gun', ...forge(r, CHEST) }, filling(r)]; if (r.chance(0.55)) list.push(filling(r)); if (r.chance(0.22)) list.push({ k: 'gun', ...forge(r, CHEST) }); spill(s, q.x, q.y, q.z, list); s.tell(b, 'boost', { tier: 2 }); s.mark('yum', q.x, q.y + 1, q.z, { color: NEWS }); continue; }
    if (d > 1.9) continue; if (q.k === 'shell') { if (b.plates < 100) { q.gone = true; b.plates = Math.min(100, b.plates + 50); s.tell(b, 'loaded'); s.say(b, '+50 armour', '#8fe8ff'); } continue; }
    if (q.k === 'snack') { if (b.snacks < ROOM.snacks) { q.gone = true; b.snacks++; s.tell(b, 'loaded'); s.say(b, 'Shrimp cocktail', '#ff9ac0'); } continue; }
    if (q.k === 'lob') { if (b.lob <= 0 || (b.lobs === q.id && b.lob < ROOM.lob)) { q.gone = true; b.lob = Math.min(ROOM.lob, (b.lobs === q.id ? b.lob : 0) + 2); b.lobs = q.id; s.tell(b, 'loaded'); s.say(b, label(q)[0], label(q)[1]); } continue; }
    const slot = slotFor(b, q); if (slot) { take(s, b, q, slot); continue; } if (!holds(b, q) && d < bd) { bd = d; b.near = i; }
  }
}
const swapNear = (s, b) => { const q = s.loot[b.near]; if (!q || q.gone) return; take(s, b, q, b.gun === b.side ? 'side' : 'main'); b.near = -1; };

/** Nothing but a beak. */
function bare(s, b) { b.view = b.psi; Object.assign(b, { main: 'beak', side: 'beak', parts: null, parts2: null, gun: 'beak', ammo: { beak: 1 }, lobs: 'frag', lob: 0, snacks: 0, plates: 0, hp: 100, max: 100, eat: 0, rush: 0, near: -1, extra: null, wind: 0, fly: null, hot: 0, blind: 0, tough: false, cool: 0, load: 0, swap: 0, ads: 0, rise: 0, bloom: 0, salvo: 0, tilt: 0, back: 0, calm: 9, streak: 0, peck: 0, jog: 0, sprint: false, low: false, duck: 0, prone: false, flat: 0, duckT: 0, dived: false, diveAt: -9, drop: 0, nest: 0, slide: 0, gibbed: false, lost: false, bornAt: s.time, fired: false, killer: null, use: 0, out: false, safe: 0, grounded: false, stun: 0, dashT: 0, vx: 0, vy: 0, vz: 0 }); b.mind = { t: 0, inp: {} }; }

const standing = (s, team) => s.birds.some((b) => b.team === team && !b.gone), flocksLeft = (s) => new Set(s.birds.filter((b) => !b.gone).map((b) => b.team)).size;
export const birdsLeft = (s) => s.birds.reduce((n, b) => n + !b.gone, 0);
/** What place a bird's flock finished in, or would if it all ended now. */
export const placeOf = (s, b) => { const mine = s.game.worth(s, b), seen = new Set(); for (const o of s.birds) if (o.team !== b.team && s.game.worth(s, o) > mine) seen.add(o.team); return seen.size + 1; };

const RULE = {
  name: 'Battle royale', word: 'Last flamingo standing wins', teams: false, noBack: true, noHeal: true, ownGuns: true, streaks: false, drops: false, nests: false, home: false, royale: true, card: (s, b) => `${b.kills} ${b.kills === 1 ? 'kill' : 'kills'}`,
  kill(s, by) { s.goals[by.id]++; },
  died(s, o) {
    const list = [[o.main, o.parts], [o.side, o.parts2]].filter(([id]) => id !== 'beak').map(([id, parts]) => ({ k: 'gun', id, parts })); if (o.lob > 0) list.push({ k: 'lob', id: o.lobs }); if (o.snacks > 0) list.push({ k: 'snack' }); list.push({ k: 'shell' }); spill(s, o.x, o.y, o.z, list);
    const early = s.time < s.second && !o.winded, mates = s.flock > 1 && s.haze.i < 2 && s.birds.some((b) => b.team === o.team && b !== o && !b.out); if (early || mates) { o.wind = s.time + (early ? 6 : 20); if (early) o.winded = true; s.say(o, early ? 'Second wind! You will drop back in' : 'Your flock is still up. You will drop back in', GOOD); return; }
    o.gone = true; if (standing(s, o.team)) { s.say(o, 'Out. Your flock fights on', BAD); return; } s.birds.forEach((b) => { if (b.team === o.team) { if (!b.gone) b.gone = true; b.wind = 0; } }); o.fell = s.time; const n = placeOf(s, o); s.say(o, `You came ${n}${['th', 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) || n % 10 > 3 ? 0 : n % 10]}`, NEWS);
  },
};

// ---------- the haze
const inside = (s, x, z) => { const h = s.haze; return hyp(x - h.x, z - h.z) < h.r; };
function plan(s) {
  const r = s.rng, I = s.isle, rings = s.birds.length > 12 ? RINGS : RINGS.slice(1), ok = (x, z) => I.height(x, z) > 2.5 && hyp(x - I.lava.x, z - I.lava.z) > 120, out = []; let c = null, was = 0;
  rings.forEach(([rad], i) => { let best = null; for (let k = 0; k < 60 && !best; k++) { const a = r.range(0, 6.283), d = c ? Math.sqrt(r.next()) * (was - rad) * 0.85 : r.range(0, 330), x = (c?.x ?? 0) + Math.sin(a) * d, z = (c?.z ?? 0) + Math.cos(a) * d; if (ok(x, z)) best = { x, z }; } c = best ?? c ?? { x: 0, z: 0 }; was = rad; out.push([Math.round(c.x), Math.round(c.z), ...rings[i]]); });
  s.rings = out; const start = s.birds.length > 12 ? 46 : 38; s.haze = { x: 0, z: 0, r: 1600, fx: 0, fz: 0, fr: 1150, i: -1, closing: false, at: start }; let t = start; s.second = Infinity; out.forEach(([, , , wait, shut], i) => { t += wait; if (i === 1) s.second = t; t += shut; });
}
/** The short game: everybody is already in the air over one town, and the haze stands round it. */
function hurry(s) {
  const p = s.rng.pick(s.isle.places.filter((q) => q.town)), x = Math.round(p.x), z = Math.round(p.z); s.rings = [[x, z, 75, 22, 24, 7], [x, z, 34, 14, 22, 12], [x, z, 0, 14, 26, 18]]; s.haze = { x, z, r: 130, fx: x, fz: z, fr: 130, i: 0, closing: false, at: 22 }; s.second = -9; s.nextGift = 25;
  s.birds.forEach((b, i) => { const a = (i / s.birds.length) * 6.283, d = s.rng.range(35, 95); comeBack(s, b); b.x = x + Math.sin(a) * d; b.z = z + Math.cos(a) * d; b.y = s.land(b.x, b.z) + 95; b.psi = b.view = Math.atan2(-Math.sin(a), -Math.cos(a)); b.mind.drop = { x: x + Math.sin(a) * d * 0.6, z: z + Math.cos(a) * d * 0.6 }; b.plates = 25; });
}
function roll(s, dt) {
  const h = s.haze, all = (f) => s.birds.forEach((b) => s.say(b, ...f(b))); if (s.time >= h.at) {
    if (h.i < 0) { h.i = 0; h.at = s.time + s.rings[0][3]; h.r = h.fr; h.x = h.z = 0; all(() => ['The haze is coming. The ring is on your map', NEWS]); }
    else if (!h.closing) { h.closing = true; h.fx = h.x; h.fz = h.z; h.fr = h.r; h.at = s.time + s.rings[h.i][4]; all((b) => [hyp(b.x - s.rings[h.i][0], b.z - s.rings[h.i][1]) > s.rings[h.i][2] ? 'The haze is closing in. Run for the ring!' : 'The haze is closing in', '#d9a0ff']); s.birds.forEach((b) => s.tell(b, 'honk', {})); }
    else { h.closing = false; [h.x, h.z, h.r] = s.rings[h.i]; if (h.i < s.rings.length - 1) { h.i++; h.at = s.time + s.rings[h.i][3]; if (h.i === 2 && !s.short) all(() => ['No more second winds', BAD]); } else h.at = Infinity; }
  }
  if (h.closing) { const R = s.rings[h.i], k = 1 - (h.at - s.time) / R[4]; h.x = h.fx + (R[0] - h.fx) * k; h.z = h.fz + (R[1] - h.fz) * k; h.r = h.fr + (R[2] - h.fr) * k; }
  if ((s.pulse += dt) < 1) return; s.pulse -= 1; if (h.i < 0) return; const n = s.rings[h.i][5]; for (const b of s.birds) { if (b.out || b.fly || inside(s, b.x, b.z)) continue; b.calm = 0; if (b.hp > n) { b.hp -= n; b.hurt = 0.3; s.tell(b, 'hurt'); } else { b.plates = 0; b.safe = 0; ops.hurt(s, b, 999, null, 'the haze'); } }
}

// ---------- in the air
function soar(s, b, inp, dt) {
  const g = s.goose; if (b.fly === 'ride') {
    const c = Math.cos(g.psi), n = Math.sin(g.psi), i = b.id, fx = ((i % 5) - 2) * 1.7, fz = 6 - Math.floor(i / 5) * 2.1; b.x = g.x + c * fx + n * fz; b.z = g.z - n * fx + c * fz; b.y = g.y + 3.3 - Math.abs(fx) * 0.35; b.psi = g.psi; b.vx = g.vx; b.vz = g.vz; b.vy = 0; b.speed = 0; b.grounded = true; const press = inp.jump && !b.held.hop; b.held.hop = !!inp.jump; if ((press && s.time > 0.6) || g.left <= 0) { b.fly = 'dive'; b.grounded = false; b.vy = 4; b.vx *= 0.7; b.vz *= 0.7; s.tell(b, 'jump'); } return;
  }
  const low = b.y - floor(s, b.x, b.z, b), press = inp.jump && !b.held.hop; b.held.hop = !!inp.jump; if (b.vy < 0) b.loft = false;
  if (b.fly === 'dive' ? press || inp.wings || low < WING : (press || inp.wings === false) && low > WING + 12 && !b.loft) { b.fly = b.fly === 'dive' ? 'glide' : 'dive'; s.tell(b, 'dash'); }
  const glide = b.fly === 'glide', want = hyp(inp.wx, inp.wz), top = (glide ? 22 : 25) * b.S.air ** 0.5, still = b.human >= 0 && glide && want < 0.1 ? 0.4 : 0, tx = (inp.wx + Math.sin(b.view) * still) * top, tz = (inp.wz + Math.cos(b.view) * still) * top, k = Math.min(1, 2.6 * dt), fall = glide ? -7.2 / b.S.glide : -36;
  b.vx += (tx - b.vx) * k; b.vz += (tz - b.vz) * k; b.vy += clamp(fall - b.vy, -34 * dt, (glide ? 60 : 34) * dt); b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; walls(s, b); b.gliding = glide; b.airTime += dt; b.grounded = false; b.speed = hyp(b.vx, b.vz); if (b.speed > 2) b.psi += wrapAngle(Math.atan2(b.vx, b.vz) - b.psi) * Math.min(1, 5 * dt);
  const f = floor(s, b.x, b.z, { y: b.y - b.vy * dt + 0.7 }); if (b.y <= f && !b.loft) { b.y = f; b.vy = 0; b.fly = null; b.mind.down = true; b.gliding = false; b.grounded = true; b.airTime = 0; b.vx *= 0.5; b.vz *= 0.5; b.psi = b.view; b.held.jump = true; b.safe = Math.max(b.safe, 1.2); s.tell(b, 'land', { grade: 'ok', force: 0.5 }); }
}
function comeBack(s, b) {
  const mate = s.birds.find((o) => o.team === b.team && o !== b && !o.out && !o.fly), R = s.rings[Math.max(0, s.haze.i)], a = s.rng.range(0, 6.283), d = mate ? 14 : R[2] * s.rng.range(0.25, 0.75); bare(s, b); b.x = (mate ? mate.x : R[0]) + Math.sin(a) * d; b.z = (mate ? mate.z : R[1]) + Math.cos(a) * d; b.y = s.land(b.x, b.z) + 130; b.psi = b.view = Math.atan2(-Math.sin(a), -Math.cos(a)); b.mind.drop = { x: R[0] + (b.x - R[0]) * 0.8, z: R[1] + (b.z - R[1]) * 0.8 }; b.fly = 'dive'; b.vy = -10; b.main = 'm1911'; b.parts = 'iron,none,none,std,q0'; b.gun = 'm1911'; b.ammo.m1911 = 8; s.tell(b, 'reset');
}

export const royale = Object.assign(Object.create(ops), {
  name: 'Flockdown', tag: 'Battle royale', place: 'Squawk Island', versus: true, teams: false, camera: 'first', biome: 'boardwalk', style: 'liquid', time: 900, unit: 'kills', squad: CROWD, half: HALF,
  blurb: 'Forty birds, one huge island, one winner. Jump off the golden goose, glide down, and find guns, armour and shrimp cocktails before anyone finds you. Then stay ahead of the purple haze.',
  keys: ['move', 'aim', 'leap', 'fire', 'sights', 'pickUp', 'otherGun', 'snack', 'grenade', 'bigMap', 'crouch', 'prone', 'peck'], helps: ['speed', 'glide', 'dash', 'steady', 'recharge', 'tank', 'turn'],
  variant(o = {}) { if (o.short) return Object.assign(Object.create(royale), { squad: 0, time: 170, blurb: 'Everybody at the table drops into one small ring that keeps shrinking. Grab a gun, stay out of the purple haze, and be the last one standing. No second winds.' }); const n = FLOCKS[o.flock] ? +o.flock : 1; return n === 1 ? royale : Object.assign(Object.create(royale), { flock: n, title: FLOCKS[n], blurb: `${n === 2 ? 'Pairs' : 'Flocks of four'} on one huge island, and the last ${n === 2 ? 'pair' : 'flock'} standing wins. Players land on the same side. Jump off the golden goose, glide down, find guns, armour and shrimp cocktails, and stay ahead of the purple haze.` }); },
  init(s) {
    const I = isle(), r = s.rng; for (const [k, value] of Object.entries({ rule: RULE, bend: { ...TWISTS.none, bite: 0.52 }, isle: I, land: I.land, grid: I.grid })) Object.defineProperty(s, k, { value, enumerable: false });
    Object.assign(s, { mode: 'royale', hx: HALF, hz: HALF, boxes: I.boxes, zones: I.zones, pads: I.pads, nests: false, grav: 1, flock: s.birds.length > (+s.flock || 1) && FLOCKS[s.flock] ? +s.flock : s.flock > 2 && s.birds.length > 2 ? 2 : 1, goals: Array(s.birds.length).fill(0), win: 1e6, feed: [], tracers: [], nades: [], strikes: [], holes: 0, graves: [], rockets: [], fires: [], drops: [], guns: [], ships: [], gulls: [], radar: {}, nextDrop: 1e9, nextGift: r.range(85, 110), hold: 0, pulse: 0, beat: 0, only: null, pool: [], reach: 240, longer: 1.6, loot: [] });
    s.birds.forEach((b, i) => { b.team = Math.floor(i / s.flock); b.color = s.flock > 1 ? HUE[b.team % HUE.length] : HUE[i % HUE.length]; Object.assign(b, { kills: 0, deaths: 0, deeds: 0, seenAt: -9, radar: -9, jam: 0, perks: [], pick: 0, called: -9, perkAt: -9, gone: false, winded: false, fell: 0, mapOn: false }); bare(s, b); b.fly = 'ride'; });
    plan(s); for (const q of I.spots) { const v = r.next(); s.loot.push({ k: '', id: '', parts: '', gone: false, t: 0, x: q.x, y: q.y, z: q.z, ...(q.chest ? { k: 'box' } : v < 0.64 ? { k: 'gun', ...forge(r, FLOOR) } : filling(r)) }); }
    // The goose crosses the island in a straight line, never the same one twice.
    const a = r.range(0, 6.283), off = r.range(-190, 190), v = 46, dx = Math.sin(a), dz = Math.cos(a); s.goose = { sx: -dx * 930 + dz * off, sz: -dz * 930 - dx * off, x: 0, y: TALL, z: 0, vx: dx * v, vz: dz * v, psi: a, left: 1860 / v }; royale.fly(s); s.birds.forEach((b) => { soar(s, b, {}, 0); b.view = a; }); if (s.short) hurry(s);
  },
  fly(s) { const g = s.goose, t = Math.max(0, s.time); g.x = g.sx + g.vx * t; g.z = g.sz + g.vz * t; g.left = 1860 / 46 - t; },
  /** L1 eats; there are no killstreaks to call. */
  input: (p) => ({ ...ops.input(p), call: false, heal: !!p.l1, map: !!p.next || !!p.prev }),
  ready() {}, dead(s, b, inp) { if (ops.tapped(b, inp, 'fire') || ops.tapped(b, inp, 'jump')) b.watch = (b.watch ?? 0) + 1; if (ops.tapped(b, inp, 'map')) b.mapOn = !b.mapOn; },
  own(s, b, inp, dt) {
    if (b.human >= 0 && ops.tapped(b, inp, 'map')) b.mapOn = !b.mapOn; if (b.fly) return soar(s, b, inp, dt);
    // Square swaps when there is something to swap for, and only reloads otherwise.
    if (inp.reload) { if (!b.held.grab && b.near >= 0 && b.human >= 0) { swapNear(s, b); b.grab = true; } b.held.grab = true; if (b.grab) inp.reload = false; } else b.held.grab = b.grab = false;
    if (ops.tapped(b, inp, 'heal') && b.eat <= 0) { if (b.hp >= b.max) { if (b.human >= 0) s.say(b, 'You are in perfect health', '#ffc9e3'); } else if (b.snacks > 0) { b.eat = 1.7; s.tell(b, 'click'); } else if (b.human >= 0) s.say(b, 'No shrimp cocktails left', '#ffc9e3'); }
    if (b.eat > 0) { if (inp.fire || b.dashT > 0) b.eat = 0; else if ((b.eat -= dt) <= 0) { b.eat = 0; b.snacks--; b.hp = Math.min(b.max, b.hp + 60); s.tell(b, 'boost', { tier: 1 }); s.mark('yum', b.x, b.y + 2, b.z, { color: '#ff9ac0' }); } inp.sights = false; }
    b.rush = b.sprint && b.stun <= 0 ? Math.min(1, b.rush + dt / 2.2) : Math.max(0, b.rush - dt * 3); s.move(b, inp.wx, inp.wz, inp, dt);
    if (b.grounded) for (const q of s.pads) if (q.sky && Math.abs(b.x - q.x) < 2 && Math.abs(b.z - q.z) < 2 && Math.abs(b.y - q.y) < 1.5) { b.fly = 'glide'; b.loft = true; b.vy = q.up; b.grounded = false; b.y += 0.1; b.prone = false; b.flat = 0; b.held.hop = true; s.tell(b, 'jump'); s.mark('pow', b.x, b.y + 0.5, b.z, { color: GOOD }); break; }
  },
  floor, walls,
  /** Flamingos cover ground: a sprint builds up to racing speed, faster still on a road. */
  feel(s, b) { const o = ops.feel(s, b), wet = b.y < -0.35, road = b.rush > 0.05 && s.isle.road(b.x, b.z) < ROAD + 0.6; o.max *= (1 + 0.75 * b.rush * b.rush) * (road ? 1 + 0.24 * b.rush : 1) * (wet ? 0.66 : 1) * (b.eat > 0 ? 0.6 : 1); if (b.rush > 0.3) o.dash = undefined; return o; },
  carried: (b) => b.fly === 'ride',
  foresee(s, b, p, dt) { const inp = (b.inp = s.steer(b, royale.input(p))); if (b.fly) soar(s, b, inp, dt); else { b.rush = b.sprint ? Math.min(1, b.rush + dt / 2.2) : Math.max(0, b.rush - dt * 3); s.move(b, inp.wx, inp.wz, inp, dt); } ops.aim(s, b, inp, dt); },
  /** Too far from every player to be seen or heard: rivals out there think less often. */
  remote: (s, b, d = 330) => { let any = false; for (const o of s.birds) if (o.human >= 0) { any = true; if (Math.abs(o.x - b.x) < d && Math.abs(o.z - b.z) < d) return false; } return any; },
  step(s, dt) {
    royale.fly(s); ops.step(s, dt); roll(s, dt);
    for (const b of s.birds) { if (b.wind > 0 && s.time >= b.wind) comeBack(s, b); else if (!b.out && !b.fly && (b.human >= 0 || (s.beat + b.id) % 6 === 0)) gather(s, b); } s.beat = (s.beat + 1) % 60;
    if (s.time > s.nextGift && s.haze.i >= 0 && s.haze.i < 5) { s.nextGift = s.time + s.rng.range(48, 70); const [x, z, R] = s.rings[s.haze.i], a = s.rng.range(0, 6.283), d = Math.sqrt(s.rng.next()) * R * 0.8, X = x + Math.sin(a) * d, Z = z + Math.cos(a) * d, g = s.land(X, Z); s.drops.push({ x: X, z: Z, y: g + 70, base: g, down: false, kind: s.rng.pick(['rpg', 'mini', 'plates', 'hot']), team: -1, t: s.time }); if (s.drops.length > 6) s.drops.shift(); s.birds.forEach((b) => s.say(b, 'A supply crate is falling inside the ring', NEWS)); }
  },
  over(s) {
    const left = flocksLeft(s), n = Math.ceil(s.birds.length / s.flock); if (left <= (n > 1 ? 1 : 0)) return true; const us = s.humans(); if (!us.length) return false; if (us.some((b) => !b.gone)) { s.lone = 0; return false; } s.lone = (s.lone ?? 0) + 1 / 60; return s.lone > 7;
  },
  /** The last flock standing is first. Below it, whoever lasted longest. */
  worth(s, b) { let up = false, last = 0, kills = 0; for (const o of s.birds) if (o.team === b.team) { if (!o.gone) up = true; last = Math.max(last, o.fell); kills += o.kills; } return up ? 1e6 + kills : last; },
  place_: (s, b) => placeOf(s, b),
  end(b) { return b?.birds ? undefined : 1; },

  // ---------- rivals
  bot(s, b) {
    const M = b.mind, r = s.rng; if (b.fly) return pilot(s, b); if (royale.remote(s, b)) M.t += 0.2; const G = gunOf(b), was = M.see, see = G.scope ? 135 : 82; let foe = null, bs = Infinity;
    if (b.blind < 0.6) for (const o of s.birds) { if (o.team === b.team || o.out || o.fly === 'ride') continue; const dx = o.x - b.x, dz = o.z - b.z; if (Math.abs(dx) > see || Math.abs(dz) > see) continue; const d = hyp(dx, dz), off = Math.abs(wrapAngle(Math.atan2(dx, dz) - b.view)); if (d > see || (off > 1.2 && d > 7 && o !== M.foe && o !== was)) continue; const v = d + o.hp * 0.05 - (o === was ? 8 : 0) - (o === M.foe ? 10 : 0); if (v < bs && sees(s, b, o)) { bs = v; foe = o; } }
    if (foe !== was) { M.met = s.time; M.high = r.chance(0.08 + 0.24 * b.skill); } M.see = foe; if (foe) { M.wasAt = { x: foe.x, y: foe.y, z: foe.z, t: s.time }; M.foe = null; }
    const wild = G.scope ? 1.5 : 1; M.ex = (r.next() - 0.5) * (0.25 - 0.16 * b.skill) * wild * (1 + 1.3 * easy(b)); M.ey = (r.next() - 0.5) * (0.13 - 0.08 * b.skill) * wild * (1 + easy(b)); const out = { fire: false, sights: false, reload: false, side: false, lobs: false, peck: false, duck: false, lie: false, rise: false, jump: false, dash: false, call: false, heal: false }, quiet = s.time - (M.wasAt?.t ?? -9), gun = G.melee ? null : b.gun;
    if (!foe) { const o = M.foe && !M.foe.out ? M.foe : s.birds.find((q) => q.team !== b.team && !q.out && s.time - q.radar < 0.8 && Math.abs(q.x - b.x) < 55 && Math.abs(q.z - b.z) < 55); M.turn = o && gun ? Math.atan2(o.x - b.x, o.z - b.z) : null; if (r.chance(0.2)) M.foe = null; if (gun && b.ammo[b.gun] < gunFull(b, b.gun) * 0.5 && quiet > 0.8) out.reload = true; if (b.prone && quiet > 1.6) out.rise = true; if (b.hp < 66 && b.snacks > 0 && quiet > 1.4) out.heal = true; if (value(b.main, b.parts) > value(b.side, b.parts2) ? b.gun === b.side : b.gun === b.main && b.side !== 'beak') out.side = b.swap <= 0 && quiet > 3; }
    if (Math.abs(b.x - (M.px ?? 1e4)) + Math.abs(b.z - (M.pz ?? 1e4)) > 1) { M.px = b.x; M.pz = b.z; M.pt = s.time; } else if (!foe && b.eat <= 0 && s.time - M.pt > 1.6) { M.pt = s.time; if (M.item >= 0) (M.no ??= {})[M.item] = s.time + 40; M.item = -1; M.goal = null; if (M.path) M.path.way = null; const a = r.range(0, 6.283); M.hop = s.time + 0.5; M.ha = a; } if (M.hop > s.time) return { ...out, rise: true, jump: true, wx: Math.sin(M.ha), wz: Math.cos(M.ha) };
    const close = (g, n) => hyp(g.x - b.x, g.z - b.z) < n, danger = s.nades.find((g) => g.by !== b && !g.stuck && close(g, 7)) ?? s.fires.find((q) => close(q, q.r + 1) && Math.abs(q.y - b.y) < 1.5); if (danger && r.chance(0.3 + 0.6 * b.skill)) { const a = Math.atan2(b.x - danger.x, b.z - danger.z); return { ...out, rise: true, ...steer(s, b, Math.sin(a), Math.cos(a)), dash: r.chance(0.4 * b.skill) }; }
    // The haze comes first, unless somebody is right in front of you.
    const h = s.haze, R = s.rings[Math.max(0, h.i)], gap = h.i < 0 ? 0 : hyp(b.x - R[0], b.z - R[1]) - R[2] * 0.86, left = h.closing ? 0 : h.at - s.time, run = gap > 0 && (!inside(s, b.x, b.z) || gap / 13 + 6 > left + (h.closing ? 0 : R[4] * 0.35)); if (M.ring !== h.i) { M.ring = h.i; const a = r.range(0, 6.283), d = R[2] * r.range(0.1, 0.72); M.safe = { x: R[0] + Math.sin(a) * d, z: R[1] + Math.cos(a) * d }; }
    if (foe && !(run && !inside(s, b.x, b.z) && hyp(foe.x - b.x, foe.z - b.z) > 22)) { const act = fight(s, b, foe, out, G); if (act) return act; }
    if (run) return { ...out, rise: true, ...go(s, b, M.safe), dash: r.chance(0.04) };
    if (b.eat > 0 || (out.heal && b.hp < 45)) return { ...out, ...go(s, b, M.safe ?? { x: 0, z: 0 }) };
    const it = pickLoot(s, b); if (it) return { ...out, rise: true, ...go(s, b, it) };
    if (gun && quiet < 7 && b.hp > 45) { M.hunt ??= M.wasAt; if (hyp(M.hunt.x - b.x, M.hunt.z - b.z) > 4) return { ...out, ...go(s, b, M.hunt) }; M.wasAt = null; } M.hunt = null;
    if (!M.goal || close(M.goal, 7) || s.time > M.goalFor) { M.goal = wander(s, b); M.goalFor = s.time + 70; } return { ...out, rise: true, ...go(s, b, M.goal) };
  },
});
const HUE = ['#ff3f97', '#35c4ff', '#ffd21f', '#4fe07f', '#ff8a2e', '#b98cff', '#5ff0df', '#ff6b5a', '#c9e265', '#f29bff', '#8fb0ff', '#e6b98a'];

/** Choose a town on the way, jump in time, and come down on it. */
function pilot(s, b) {
  const M = b.mind, g = s.goose, r = s.rng, v = 46, ux = g.vx / v, uz = g.vz / v; if (!M.drop) {
    const mate = s.birds.find((o) => o.team === b.team && o.id < b.id && (o.human >= 0 || o.mind.drop)), list = s.isle.places.map((p) => { const dx = p.x - g.sx, dz = p.z - g.sz, along = dx * ux + dz * uz, side = Math.abs(dx * uz - dz * ux); return { p, along, side, w: along < 40 || along > 1840 || side > 430 ? 0 : (p.town ? 3 : 1.4) * (1.15 - side / 430) }; }), sum = list.reduce((n, q) => n + q.w, 0); let k = r.next() * sum, q = list.find((o) => (k -= o.w) <= 0) ?? list[0]; if (mate?.mind.drop) q = list.find((o) => o.p === mate.mind.drop.p) ?? q; const spot = r.pick(q.p.spots); M.drop = { p: q.p, x: spot.x, z: spot.z, at: Math.max(30, q.along - 40 - r.range(0, 60)) };
  }
  if (b.fly === 'ride') { const mate = s.flock > 1 && s.birds.find((o) => o.team === b.team && o.human >= 0 && o.fly !== 'ride'); return { jump: s.time > 1 && (!!mate || s.time * v > M.drop.at) && r.chance(0.7) }; }
  const D = M.down ? M.safe ?? M.goal ?? M.drop : M.drop, dx = D.x - b.x, dz = D.z - b.z, d = hyp(dx, dz), up = b.y - s.land(b.x, b.z); return { wx: d > 3 ? dx / d : 0, wz: d > 3 ? dz / d : 0, wings: d > up * 0.62, jump: false };
}
/** Something on the ground worth a detour. */
function pickLoot(s, b) {
  const M = b.mind, worst = Math.min(value(b.main, b.parts), value(b.side, b.parts2)), poor = b.main === 'beak' && b.side === 'beak', want = (q) => !q.gone && !(q.t > s.time - 0.6) && (q.k === 'box' || (q.k === 'gun' ? !holds(b, q) ? value(q.id, q.parts) > worst + 8 : slotFor(b, q) : q.k === 'shell' ? b.plates < 60 : q.k === 'snack' ? b.snacks < 2 : b.lob <= 0)), at = (i) => { const q = s.loot[i]; return (M.spot = M.spot?.q === q && M.spot.x === q.x ? M.spot : { x: q.x, y: q.y, z: q.z, q }); };
  if (M.item >= 0) { const q = s.loot[M.item]; if (want(q) && s.time < M.itemFor && inRing(s, q)) { if (q.k === 'gun' && hyp(q.x - b.x, q.z - b.z) < 1.9 && Math.abs(q.y - b.y) < 2 && !slotFor(b, q)) { const low = value(b.main, b.parts) <= value(b.side, b.parts2) ? 'main' : 'side'; take(s, b, q, low); M.item = -1; return null; } return at(M.item); } if (want(q)) (M.no ??= {})[M.item] = s.time + 45; M.item = -1; }
  if (s.time < (M.look ?? 0)) return null; M.look = s.time + 0.7; const reach = poor ? 130 : 48; let best = -1, bd = reach; s.loot.forEach((q, i) => { const dx = Math.abs(q.x - b.x), dz = Math.abs(q.z - b.z); if (dx > bd || dz > bd || !want(q) || (M.no?.[i] ?? 0) > s.time) return; const d = hyp(dx, dz) + Math.abs(q.y - b.y) * 2.5 - (q.k === 'box' ? 6 : 0); if (d < bd && inRing(s, q)) { bd = d; best = i; } });
  const c = s.drops.find((q) => hyp(q.x - b.x, q.z - b.z) < 90 && b.id % 3 !== 1 && q.y - (q.base ?? 0) < 40); if (c && !poor) return (M.crate = M.crate?.q === c ? M.crate : { x: c.x, z: c.z, q: c }); if (best < 0) return null; M.item = best; M.itemFor = s.time + 6 + bd / 6; return at(best);
}
const inRing = (s, q) => { const h = s.haze; if (h.i < 0) return true; const R = s.rings[h.i]; return hyp(q.x - h.x, q.z - h.z) < h.r - 6 && (h.at - s.time > 18 && !h.closing ? true : hyp(q.x - R[0], q.z - R[1]) < R[2]); };
/** Nothing here: on to the next place in the ring that still has something in it. */
function wander(s, b) { const r = s.rng, R = s.rings[Math.max(0, s.haze.i)], list = s.isle.places.filter((p) => hyp(p.x - R[0], p.z - R[1]) < R[2] + 20 && hyp(p.x - b.x, p.z - b.z) > 45).sort((p, q) => hyp(p.x - b.x, p.z - b.z) - hyp(q.x - b.x, q.z - b.z)); if (list.length && r.chance(0.8)) { const p = list[Math.min(list.length - 1, Math.floor(r.next() * r.next() * 5))], q = r.pick(p.spots); return { x: q.x, y: q.y, z: q.z }; } const a = r.range(0, 6.283), d = Math.sqrt(r.next()) * R[2] * 0.8; return { x: R[0] + Math.sin(a) * d, z: R[1] + Math.cos(a) * d }; }
/** Towns have proper ways through them; out in the open, head straight there and bend round whatever is in the way. */
function go(s, b, to) {
  const M = b.mind, P = s.isle.place(b.x, b.z, 2); if (P) {
    const lx = to.x - P.x, lz = to.z - P.z, there = Math.abs(lx) < P.hx && Math.abs(lz) < P.hz, x = b.x - P.x, z = b.z - P.z, edge = Math.min(P.hx - Math.abs(x), P.hz - Math.abs(z)); if (there || edge > 3.5) {
      const L = ways(P); if (M.navTo !== to || M.navP !== P) { M.navTo = to; M.navP = P; let n = { x: clamp(lx, 2 - P.hx, P.hx - 2), z: clamp(lz, 2 - P.hz, P.hz - 2), y: there && to.y !== undefined ? to.y - P.g : undefined }; if (!there) n = L.nodes.reduce((p, q) => { const d = hyp(q.x - n.x, q.z - n.z) + q.y * 3; return !p || d < p.d ? { x: q.x, y: q.y, z: q.z, d } : p; }, null); M.nav = n; }
      const w = route(L, { x, y: b.y - P.g, z, mind: (M.path ??= {}) }, M.nav), dx = w.x - x, dz = w.z - z, d = hyp(dx, dz); if (there || d > 1.2) return { wx: dx / (d || 1), wz: dz / (d || 1) };
    }
  }
  const dx = to.x - b.x, dz = to.z - b.z, d = hyp(dx, dz) || 1; return steer(s, b, dx / d, dz / d);
}
function steer(s, b, ux, uz) {
  const M = b.mind, base = Math.atan2(ux, uz), far = b.speed > 12 ? 7 : 4, free = (a) => { const sx = Math.sin(a), sz = Math.cos(a); for (let q = 1.3; q <= far; q += 1.4) { const x = b.x + sx * q, z = b.z + sz * q, y = Math.max(b.y, s.land(x, z)); if (boxAt(s, x, y + 0.72, z, 0.72) || zoneAt(s, x, z, y)?.kind === 'lava') return false; } return true; };
  if (free(base)) { M.bend = 0; return { wx: ux, wz: uz }; } const k = M.bend || (M.bend = b.id % 2 ? 1 : -1); for (const off of [0.4, 0.8, 1.2, 1.7, 2.2]) for (const e of [k, -k]) if (free(base + off * e)) { if (e !== k && off > 0.8) M.bend = e; return { wx: Math.sin(base + off * e), wz: Math.cos(base + off * e) }; } return { wx: ux, wz: uz, jump: true };
}
/** Up against somebody. Returns nothing when there are better things to do. */
function fight(s, b, foe, out, G) {
  const M = b.mind, r = s.rng, dx = foe.x - b.x, dz = foe.z - b.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d; if (!M.side || r.chance(0.1)) M.side = r.chance(0.5) ? 1 : -1;
  if (G.melee) { if (b.main !== 'beak' || b.side !== 'beak') return { ...out, side: true, wx: -ux, wz: -uz }; if (d > 9 && !(foe.gun === 'beak' && d < 16)) return null; const w = go(s, b, M.wasAt); return { ...out, peck: d < 3.1 && Math.abs(foe.y - b.y) < 2, wx: w.wx, wz: w.wz, dash: d < 9 && r.chance(0.2 * b.skill) }; }
  const far = G.range[1] * s.longer; if (d > far * 1.25 && !G.scope) { const o = b.gun === b.main ? b.side : b.main; if (GUNS[o].scope) return { ...out, side: b.swap <= 0, wx: 0, wz: 0 }; if (b.hp + b.plates < 90 || r.chance(0.4)) return null; return { ...out, ...go(s, b, M.wasAt) }; }
  const other = b.gun === b.main ? b.side : b.main; if ((G.scope && d < 15 && !GUNS[other].scope && other !== 'beak') || (b.ammo[b.gun] <= 0 && b.ammo[other] > 0 && other !== 'beak' && d < 24)) out.side = b.swap <= 0; if (d < 2.7) out.peck = true; if (b.lob > 0 && d > (b.lobs === 'mine' ? 6 : 9) && d < 22 && r.chance(0.015 + 0.025 * b.skill)) out.lobs = true;
  if (b.hp < 38 && r.chance(0.2 + 0.5 * b.skill)) { const w = steer(s, b, -ux + uz * M.side * 0.8, -uz - ux * M.side * 0.8); return { ...out, rise: true, ...w, dash: r.chance(0.12), heal: b.snacks > 0 && !clear(s, b.x, b.z, foe.x, foe.z, b.y + 2.4) }; }
  if (d > 16 && b.duck < 0.5 && !b.low && !b.prone && r.chance(0.05 * b.skill)) out.duck = true; if (d > 26 && !b.prone && r.chance((G.scope || b.gun === 'm249' ? 0.02 : 0.005) * b.skill)) out.lie = true; if (b.prone && d < 13 && s.time - b.diveAt > 1.8) out.rise = true;
  const push = clamp((d - G.near * 1.25) / 6, -1, 1), k = G.scope ? 0.35 : 0.8, wx = ux * push + uz * M.side * k, wz = uz * push - ux * M.side * k; if (boxAt(s, b.x + wx * 1.8, b.y + 0.75, b.z + wz * 1.8, 0.6) || zoneAt(s, b.x + wx * 3, b.z + wz * 3, b.y)?.kind === 'lava') { M.side *= -1; if (push > 0.3) return { ...out, ...go(s, b, M.wasAt) }; } return { ...out, wx, wz, jump: d < 9 && r.chance(0.03 * b.skill) };
}
