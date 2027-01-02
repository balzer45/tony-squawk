// Walking about in a hangout: the rules, without a screen. Runs on the party engine, so your upgrades still count and one to four players share a place.
import { socialStep } from './ties.js';
import { clamp, wrapAngle } from '../core/math.js';
import { FISH, livesIn, newRod, rodStep, stock, swim } from '../party/fishing.js';
import { ARC, BALL, ballStep, buttons, carries, gait, handle, holdAll, lose, newBall, readyBird } from '../party/hoops.js';
import { HILL, SAFE_R, cityFloor, cityWalls, hillAt, useWorld } from './city.js';
import { cityRooms } from './cityRooms.js';
import { bite, doorNear, enter, floorIn, forget, hold as walled, indoors, settle } from '../resort/rooms.js';
import { drive } from './drive.js';
import { coverStep, findCover, leave, modeHold } from './cover.js';
import { punch, fightStep } from './fight.js';
import { armed, arms, outCold, troubleInit, troubleStep } from './trouble.js';
import { folkInit, folkStep, greet, nearFolk, theFolk, lifeOf, upset } from './townsfolk.js';
import { farOf } from './actKit.js';
import { nearVenue } from './venues.js';
import { EGGS, danceEggs, nearEgg, pokeEgg, refuel } from './citySpots.js';
import { ACTS, actOf, actOwn, actStep, join } from './acts.js';
import { begin, nearThings, quit, riding, toysOf, toysStep, working } from './things.js';
import { COURT_D, COURT_W, NAMES, PLACES } from './places.js';
import { PLAN, moved } from './grow.js';
import { funFloor } from './fun.js';

/** Inside one of the buildings of the open world. The rooms lie far to the east of everything. */
export const inside = (b) => (b.room ?? null) !== null && b.x > 8000;
const hyp = Math.hypot, WADE = -0.5, STEP = 0.7;
const over = (o, x, z, m = 0) => (o.hz ? Math.abs(x - o.x) < o.hx + m && Math.abs(z - o.z) < o.hz + m : hyp(x - o.x, z - o.z) < o.hx + m);
export const solid = ([skin, x, z, hx, hz, h, o = {}]) => ({ skin, x, z, hx, hz, h, from: o.from ?? 0 });
/** Pushes a round body out of a solid. */
function pushOut(b, o, r) {
  if (o.hz) { const dx = b.x - o.x, dz = b.z - o.z, px = o.hx + r - Math.abs(dx), pz = o.hz + r - Math.abs(dz); if (px <= 0 || pz <= 0) return false; if (px < pz) b.x += Math.sign(dx || 1) * px; else b.z += Math.sign(dz || 1) * pz; return true; }
  const dx = b.x - o.x, dz = b.z - o.z, d = hyp(dx, dz) || 1e-3, m = o.hx + r; if (d >= m) return false; b.x = o.x + (dx / d) * m; b.z = o.z + (dz / d) * m; return true;
}
const stop = (b, x, z) => { if (hyp(b.x - x, b.z - z) > 1e-6) { const nx = b.x - x, nz = b.z - z, d = hyp(nx, nz), into = b.vx * (nx / d) + b.vz * (nz / d); if (into < 0) { b.vx -= (nx / d) * into; b.vz -= (nz / d) * into; } } };

/** Nobody gets below the ground of the city. A fast bird can meet the mountainside metres further up than its feet were a step ago, more than a step up covers. */
function aground(b) { const low = b.x > HILL.x0 && b.z > HILL.z0 ? hillAt(b.x, b.z) : WADE; if (b.y >= low) return; b.y = low; if (b.vy <= 0) { b.vy = 0; b.grounded = true; b.airTime = 0; } }

/** What sits under your button right now, nearest first. */
export function nearest(s, b) {
  useWorld(s.place.id); let best = null, bd = 1; const P = s.place, try1 = (kind, id, label, x, z, r) => { const d = hyp(b.x - x, b.z - z) / r; if (d < bd) { bd = d; best = { kind, id, label }; } };
  { const [x, z, r] = P.spots.board; try1('spot', 'board', NAMES.board, x, z, r); }
  s.folk.forEach((n, i) => { if (n.busy < 0 && Math.abs(n.y - b.y) < 1.5) try1('folk', i, `Talk to ${n.name}`, n.x, n.z, 3.5); });
  nearThings(s, b, try1); const X = actOf(s); if (X) try1('act', P.id, X.call, X.at[0], X.at[1], X.at[2]); if (P.city) { nearFolk(s, b, try1); nearEgg(s, b, try1); nearVenue(s, b, try1); const D = s.map && b.grounded && !(b.rest > 0) ? doorNear(s, b) : null; if (D && D.d / 6 < bd) { bd = D.d / 6;   /* somebody walking past does not get between you and the handle */ best = { kind: 'door', id: D.door, label: `Go in: ${s.map.rooms[D.door].name}` }; } }
  if (!best && b.grounded && b.y > -0.2 && b.y < 1.2) { const d = hyp(b.x - s.pool.x, b.z - s.pool.z); if (d < s.pool.r + 2.4 && d > s.pool.r - 0.4) best = { kind: 'fish', id: 0, label: 'Go fishing' }; }
  return best;
}
/** The half court in a hangout: everybody standing on it can pass to you, and steal from you. */
export const onCourt = (s, b, m = 0) => Math.abs(b.x - s.place.court[0]) < COURT_W / 2 + m && Math.abs(b.z - s.place.court[1]) < COURT_D / 2 + m;
function courtOf(P) {
  const [cx, cz] = P.court, near = (s, b) => s.birds.filter((q) => q !== b && !q.talk && !q.rod && !q.act && onCourt(s, q));
  return { hoops: [P.hoop], arc: ARC, hoop: () => 0, foes: near, mates: near,
    keep(o) { for (const [p, v, c, e] of [['x', 'vx', cx, COURT_W / 2 - BALL], ['z', 'vz', cz, COURT_D / 2 - BALL]]) if (Math.abs(o[p] - c) > e) { const k = Math.sign(o[p] - c); o[p] = c + k * e; if (o[v] * k > 0) o[v] *= -0.7; } },
    score(s, b, pts, how) { const n = b.streak; b.grade = { text: n > 1 ? `${n} in a row!` : how === 'oop' ? 'Alley-oop!' : how === 'slam' ? 'Slam dunk!' : pts === 3 ? 'Three!' : 'Good!', color: n > 2 ? '#ff9a3d' : '#7ff5c0', t: 1.4 }; s.mark('basket', b.x, 0, b.z, { id: b.id, who: b.human, n }); } };
}
/** How the view turns: the right stick, or gently after you without one. */
function lookRound(b, inp, dt) { const look = !b.talk && (Math.abs(inp.ax ?? 0) > 0.1 || Math.abs(inp.ay ?? 0) > 0.1); b.view -= (look ? (inp.ax ?? 0) * 2.7 : b.talk || (b.cover && !(b.arm.aim > 0)) ? 0 : (inp.mx ?? 0) * 1.25) * dt; b.tilt = clamp(b.tilt - (b.talk ? 0 : inp.ay ?? 0) * 1.4 * dt, armed(b) ? -0.9 : -0.08, 0.8); }
/** With a gun out you look over it: slower while aiming, and the bird faces where you look. */
const steady = (b, inp) => (armed(b) ? { ...inp, fire: false, l1: false, run: inp.run && !(b.arm.aim > 0), dash: !!inp.circle && !inp.r1, ax: (inp.ax ?? 0) * (1 - 0.55 * b.arm.aim), ay: (inp.ay ?? 0) * (1 - 0.45 * b.arm.aim), mx: Math.abs(inp.ax ?? 0) > 0.1 ? inp.mx : b.arm.aim > 0 ? 0 : inp.mx } : inp);
const face = (b, dt) => { if (armed(b) && (b.arm.aim > 0 || b.arm.cool > 0)) b.psi += wrapAngle(b.view - b.psi) * Math.min(1, 18 * dt); };
/** Little jobs are done on foot, all but the races. So is anything on the basketball court. */
const footwork = (s, b) => { const T = b.job && s.place.things[b.job.i]; return T ? T.k !== 'dash' || T.dry || T.thin || T.air : onCourt(s, b, 0.8); };
/** Whether something keeps b from running as in a race: only once it has slowed down. */
const onFoot = (s, b) => { if (!armed(b) && !b.walk && !b.cover && !footwork(s, b)) return false; if (b.race && b.speed < 8) { b.spare = b.race.tank; b.race = null; } return !b.race; };
const stroll = (s, b, inp, dt) => s.move(b, inp.wx, inp.wz, inp, dt, { ...HANG.feel(s, b), ...gait(s, s.court, b), more: onCourt(s, b, 1) ? 0.38 : undefined });
/** Trampolines and warm air, for whoever holds the jump button. Nobody is thrown about for walking across. Returns the trampoline that threw the bird, if one did. */
function lifted(s, b, dt) {
  const go = b.held.jump && !b.race && b.stun <= 0; let thrown = null, on = false; for (const q of s.place.bounce) { const [x, z, r, h, up] = q; if (hyp(b.x - x, b.z - z) >= r || Math.abs(b.y - h) > 0.5) continue; if (b.grounded) on = true; if (go && (b.grounded || (b.vy > 0 && b.airTime < 0.06))) { b.vy = up * Math.sqrt(b.S.jump); b.grounded = false; s.tell(b, 'jump'); thrown = q; } }
  for (const [x, z, r, h] of s.place.vents) if (hyp(b.x - x, b.z - z) < r && b.y < h) { if (b.grounded && !b.race) on = true; if (go) { b.vy = Math.min(b.vy + 62 * dt, 11); b.grounded = false; } } if (on && !b.lift && !(b.toldLift > 1) && b.human >= 0) { b.toldLift = (b.toldLift ?? 0) + 1; s.say(b, 'Hold jump here to fly up', '#7ff5c0'); } b.lift = on; return thrown;
}
/** What happens to a bird by the way: trampolines, dripping, feathers. */
function passing(s, b, dt) {
  if (s.place.city) { if (!b.race) refuel(s, b, dt); danceEggs(s, b, dt); }
  const thrown = lifted(s, b, dt); if (thrown) s.mark('boing', thrown[0], thrown[3], thrown[1]);
  if (b.y < -0.2 && b.speed > 3 && (b.wet = (b.wet ?? 0) - dt) <= 0) { b.wet = 0.18; s.mark('drip', b.x, 0, b.z); }
  s.place.feathers.forEach(([x, y, z], i) => { if (!s.found.includes(i) && hyp(b.x - x, b.z - z) < 1.7 && Math.abs(b.y + 1.2 - y) < 2) { s.found.push(i); s.mark('feather', x, y, z, { id: b.id, who: b.human, i }); s.tell(b, 'driftTier', { tier: 3 }); } });
}
/** Where everybody stands on arrival: four abreast, a second row behind. */
export const rows = (n, i, gap) => { const back = Math.floor(i / 4), wide = Math.min(4, n - back * 4); return [((i % 4) - (wide - 1) / 2) * gap, -back * 2.2]; };
const hush = (s, b) => { const T = b.talk; if (T?.n >= 0) s.folk[T.n].busy = -1; if (T?.c >= 0 && s.wild[T.c]?.st === 'chat') upset(s, T.c, 'back', { next: true, quiet: true }); if (T?.bond) s.mark('bond', b.x, 0, b.z, { id: b.id, who: b.human, act: T.act ?? null }); b.talk = null; };
/** A talk begins. n: who of the residents, or -1 with c: who of the city. who: where they stand and what they are called. */
function converse(s, b, n, c, who, C, inp = {}) { b.talk = { n, c, who, lines: C.lines, say: C.say ?? [], key: C.key ?? null, shop: C.shop ?? null, end: C.end ?? null, ask: C.ask ?? null, bond: C.bond ?? null, act: null, pick: 0, way: 0, hold: 0, i: 0, t: 0, all: 0 }; b.held.tri = !!inp.tri; b.vx = b.vz = 0; s.tell(b, 'word', { n }); }
const spotOf = (n) => ({ x: n.x, y: n.y, z: n.z, name: n.name });
/** Somebody out in the city is stopped. With friends and nemeses switched on that is a real talk, otherwise one line in passing. */
function stopped(s, b, i, inp) { const C = s.hail?.(i, b); if (!C) return greet(s, b, i); const q = lifeOf(s, i, {}); if (!upset(s, i, 'chat', { a: Math.atan2(b.x - q.x, b.z - q.z), quiet: true })) return; s.wild[i].say = null; converse(s, b, -1, i, { x: q.x, y: 0, z: q.z, name: theFolk()[i].name }, C, inp); }
/** A cursor says which answer it is on by its number, as an input between 0 and 1: (number + 1) times this. 0 means no cursor. */
export const ROW = 1 / 20;
/** What you say back: up and down to choose, or a cursor on the answer itself, then the button. */
function choosing(s, b, inp, dt, sure) {
  const T = b.talk, y = inp.du ? 1 : inp.dd ? -1 : inp.my ?? 0, way = y > 0.5 ? -1 : y < -0.5 ? 1 : 0, n = T.ask.length, at = Math.round((inp.at ?? 0) / ROW) - 1; if (at >= 0 && at < n) { T.way = 0; if (at !== T.pick) { T.pick = at; s.tell(b, 'flip'); } } else if (way !== T.way) { T.way = way; T.hold = 0.4; if (way) { T.pick = (T.pick + way + n) % n; s.tell(b, 'flip'); } } else if (way && (T.hold -= dt) < 0) { T.hold = 0.15; T.pick = (T.pick + way + n) % n; s.tell(b, 'flip'); }
  if (!sure || T.t < 0.35) return; if (T.ask[T.pick][0] === 'chat') { T.typing = true; T.t = 0; return; } said(s, b, s.reply?.(T.bond.id, T.ask[T.pick][0], b));
}
/** The next words of a talk. C: what bonds.js made of it. */
function said(s, b, C) {
  const T = b.talk; if (!C) return hush(s, b); Object.assign(T, { lines: C.lines, say: C.say, ask: C.ask ?? null, bond: C.bond, live: !!C.live, wait: false, typing: false, i: 0, t: 0, pick: 0 }); if (C.act?.race) T.act = C.act; else if (C.act || C.bond.tip || C.bond.turned) s.mark('bond', b.x, 0, b.z, { id: b.id, who: b.human, act: C.act ?? null, tip: C.bond.tip ?? null }); s.tell(b, 'word', { n: T.n });
}
/** A nemesis with something to say comes to you, once you stand still enough to listen. */
const free = (s, x, z, m = 0.9) => !s.solids.some((q) => { if (!(q.h > STEP)) return false; const o = { x, z }; pushOut(o, q, m); return hyp(o.x - x, o.z - z) > 0.01; });
const clearWay = (s, a, b) => { const d = hyp(b.x - a.x, b.z - a.z), n = Math.ceil(d); for (let i = 0; i < n - 1; i++) if (!free(s, a.x + ((b.x - a.x) * i) / n, a.z + ((b.z - a.z) * i) / n)) return false; return true; };
function pursue(s, n, dt) {
  const b = s.birds.find((q) => q.key === n.due); if (b && !n.set) { n.set = true; if (s.time < 0.5) look: for (const far of [11, 9, 7]) for (const a of [0.35, -0.35, 0.6, -0.6, 0.1, 0.9, -0.9, 1.3, -1.3]) { const p = { x: b.x + Math.sin(b.psi + a) * far, z: b.z + Math.cos(b.psi + a) * far }; if (clearWay(s, p, b)) { n.x = p.x; n.z = p.z; break look; } } }
  if (!b || b.talk || b.rod || b.act || b.job || b.race || b.ko || b.ride || b.pick || inside(b) || armed(b) || (b.heat ?? 0) > 0) return false; if (s.time < 2.2) { n.speed = 0; return true; } const dx = b.x - n.x, dz = b.z - n.z, d = hyp(dx, dz); if (d > 26) return false; n.psi += wrapAngle(Math.atan2(dx, dz) - n.psi) * Math.min(1, 8 * dt); n.wait = (n.wait ?? 0) + dt;
  if (d < 3.6 || (n.wait > 5 && d < 9)) { if (b.y > 1.2 || !b.grounded) return true; n.due = null; n.busy = b.id; n.speed = 0; n.mood = null; b.near = null; converse(s, b, n.id, -1, spotOf(n), s.chat(n, b)); return true; }
  n.speed = Math.min(7, n.speed + 12 * dt); if (!(n.veerT > 0)) { n.veer = clearWay(s, n, { x: n.x + (dx / d) * 3, z: n.z + (dz / d) * 3 }) ? 0 : n.veer || (n.id % 2 ? 1.2 : -1.2); n.veerT = 0.35; } n.veerT -= dt; const way = Math.atan2(dx, dz) + n.veer, o = { x: n.x + Math.sin(way) * n.speed * dt, z: n.z + Math.cos(way) * n.speed * dt }; for (const q of s.solids) if (q.h > STEP) pushOut(o, q, 0.7); n.x = o.x; n.z = o.z; n.stride += (n.speed * dt) / 2.1; n.y = HANG.floor(s, n.x, n.z, n); return true;
}

/** One step of a bird that is inside a building. */
function within(s, b, inp, dt) {
  const use = !!(inp.sq || inp.fire), hit = use && !b.was, off = (inp.dash || inp.circle) && !b.held.dash, tri = inp.tri && !b.held.tri; b.was = use; b.held.tri = !!inp.tri; b.triT = 0; if (!b.pick && !b.game) lookRound(b, inp, dt);
  indoors(s, b, { ...inp, dash: false }, dt, { hit, off, tri }); if (b.pick || b.game || b.seat) b.held.jump = !!inp.jump; b.held.dash = !!(inp.dash || inp.circle);
}
/** What Square does about whatever is next to you. */
function meet(s, b, inp) {
  const N = b.near; b.finished = false; b.vx = b.vz = 0;
  if (N.kind === 'venue') { s.mark('open', b.x, 0, b.z, { id: b.id, who: b.human, spot: 'venue', venue: N.id }); return; }
  if (N.kind === 'spot') { s.mark('open', b.x, 0, b.z, { id: b.id, who: b.human, spot: N.id }); return; }
  if (N.kind === 'egg') return pokeEgg(s, b, N.id); if (N.kind === 'citizen') return stopped(s, b, N.id, inp); if (N.kind === 'door') { Object.assign(b, { race: null, cover: null }); if (b.arm) b.arm.out = false; return enter(s, b, N.id); }
  if (N.kind === 'thing') return begin(s, b, N.id); if (N.kind === 'act') { quit(s, b); return join(s, b); }
  if (N.kind === 'fish') { newRod(b); b.rod.x = b.x + (s.pool.x - b.x) * 0.45; b.rod.z = b.z + (s.pool.z - b.z) * 0.45; s.say(b, 'Aim, then press to cast', '#7ff5c0'); return; }
  const n = s.folk[N.id], c = s.chat(n, b); n.busy = b.id; n.mood = null; n.due = null; converse(s, b, N.id, -1, spotOf(n), c, inp); return;
}
export const HANG = {
  /** Somebody typed something: it is shown at once, and whoever hears it thinks about it. */
  typed(s, b, text) { const T = b.talk; if (!T?.typing) return null; T.typing = false; if (!text) { T.t = 0; return null; } Object.assign(T, { wait: true, was: { lines: T.lines, say: T.say, ask: T.ask, i: T.i }, lines: [`>${text}`], say: [null], ask: null, i: 0, t: 0 }); s.tell(b, 'word', { n: T.n }); return T; },
  answered(s, b, T, C) { if (b.talk === T && T.wait) said(s, b, C); },
  name: 'Hangout', keys: ['stroll', 'jogOn', 'lookAbout', 'use', 'jump', 'glide', 'dash', 'dance', 'shoot', 'courtPass', 'courtDribble', 'fishOff', 'cityMode', 'cityMap', 'cityCover', 'cityFight', 'cityGun', 'cityLob'], camera: 'stroll', sprint: { secs: Infinity, more: 0.65 }, time: Infinity, helps: [], unit: '',
  /** s.place, s.folk, s.found and s.chat arrive with the simulation. */
  init(s) {
    const P = s.place; useWorld(P.id); Object.assign(s, { phase: 'play', time: 0, fun: null, solids: P.solids.map(solid), waters: [P.pool, ...(P.waters ?? [])], visits: [],  court: courtOf(P), ball: newBall(P.hoop.x, P.hoop.z + 3) }); if (P.city) { folkInit(s); troubleInit(s); Object.defineProperty(s, 'map', { value: cityRooms(), configurable: true }); }   /* the rooms are the same on every computer, so they never travel */ stock(s, P.pool[0], P.pool[1], P.pool[2], [...livesIn(P.id), 'gold'], 9); toysOf(s);
    s.folk.forEach((n, i) => Object.assign(n, { id: i, y: 0, hx: n.x, hz: n.z, psi: n.psi ?? 0, home: n.psi ?? 0, speed: 0, stride: 0, busy: -1, t: s.rng.range(0, 4), gx: n.x, gz: n.z, mood: null }));
    s.birds.forEach((b, i) => { const [dx, dz] = rows(s.birds.length, i, 2.4), at = b.at ?? [P.start[0] + dx, P.start[1] + dz, 0]; s.spawnAt(b, at[0], at[1], at[2] ?? 0); b.view = at[2] ?? 0; b.tilt = 0.24; b.talk = null; b.rod = null; b.act = null; b.job = null; b.ride = null; b.race = null; forget(b); b.rest = 0; b.hat = b.back = b.hold = b.told = null; b.walk = true; b.cover = null; b.low = 0; b.zest = 0; b.near = null; b.was = true; readyBird(b); });
    s.folk.forEach((n) => { for (const o of s.solids) if (o.h > STEP) pushOut(n, o, 0.6); for (const [x, z, r] of s.waters) if (!s.solids.some((o) => over(o, n.x, n.z))) pushOut(n, { x, z, hx: r, hz: 0 }, 0.9); n.y = this.floor(s, n.x, n.z, n); n.hx = n.gx = n.x; n.hz = n.gz = n.z; });
  },
  floor(s, x, z, b) {
    useWorld(s.place.id); if (b && inside(b)) return b.seat ? 0 : floorIn(s, b, x, z); if (z > farOf(s.place)) return actOf(s)?.floor?.(s, x, z, b?.y ?? 0) ?? 0; const y = b?.y ?? 0; let f = -9, wade = false; for (const [wx, wz, r] of s.waters) if (hyp(x - wx, z - wz) < r) { f = WADE; wade = SAFE_R > 0; }   /* the pool at the Edge is dry land underneath, and always was */
    for (const o of s.solids) if (o.h > f && o.h <= y + STEP && over(o, x, z, 0.15)) f = o.h; for (const [bx, bz, r, h] of s.place.bounce) if (h > f && h <= y + STEP && hyp(x - bx, z - bz) < r) f = h; f = funFloor(s, x, z, y, f); return wade ? f : Math.max(f, cityFloor(x, z, y));
  },
  walls(s, b) {
    useWorld(s.place.id); if (inside(b)) { walled(s, b); if (!inside(b)) b.view += 1.1; return; }   /* out of the door you look along the street, not away from the wall */ if (b.z > farOf(s.place)) return actOf(s)?.walls?.(s, b); if (s.place.city) { const x = b.x, z = b.z; if (cityWalls(b)) stop(b, 2 * x - b.x, 2 * z - b.z); aground(b); } else { const d = hyp(b.x, b.z), R = s.place.r; if (d > R) { b.x *= R / d; b.z *= R / d; stop(b, b.x * 2, b.z * 2); } }
    for (const o of s.solids) if (o.h > b.y + STEP && o.from < b.y + 2.4) { const x = b.x, z = b.z; if (pushOut(b, o, 0.62)) stop(b, 2 * x - b.x, 2 * z - b.z); }
    if (!b.act) for (const n of s.folk) if (Math.abs(n.y - b.y) < 1.8) { const e = hyp(b.x - n.x, b.z - n.z); if (e < 1.25 && e > 1e-3) { b.x = n.x + ((b.x - n.x) / e) * 1.25; b.z = n.z + ((b.z - n.z) / e) * 1.25; } }
  },
  feel(s, b) { if (b.y < -0.2) return { max: 0.62 }; if (b.brawl?.guard) return { max: 0.52 }; if (b.brawl?.recoil) return { max: 0.35 }; if (b.grounded && b.y < 0.2 && s.place.ice.some(([x, z, r]) => hyp(b.x - x, b.z - z) < r)) return { ice: 0.16, max: 1.15 }; return b.zest > 0 ? { max: 1.3 } : {}; },
  own(s, b, inp, dt) {
    useWorld(s.place.id); if (b.rest > 0) b.rest -= dt; if (b.toy > 0) b.toy -= dt; if (inside(b)) return within(s, b, inp, dt); if ((b.room ?? null) !== null) forget(b); if (b.told && (b.told.t -= dt) <= 0) b.told = null;
    if (b.act) return actOwn(s, b, inp, dt, HANG, lookRound);
    if (s.place.city) { if (outCold(s, b, dt)) return; if (!b.rod && !b.talk && !b.slam && !b.ride && !carries(s, b)) { if (!b.job) inp = modeHold(s, b, inp, dt); arms(s, b, inp, dt); if (!onCourt(s, b, 1.4)) punch(b, inp, s.time, s); if (b.ko) return; const near = !b.race && !b.cover && inp.r1 && !!findCover(s, b, inp.wx, inp.wz); inp = steady(b, inp); if (b.brawl?.engaged || b.brawl?.guard || b.brawl?.slip) inp = { ...inp, dash: false }; else if (near || b.cover) inp = { ...inp, dash: !!inp.circle }; } else if (b.cover) leave(b); }
    const use = !!(inp.sq || inp.fire), hit = use && !b.was, go = inp.jump && !b.held.jump, off = (inp.dash || inp.circle) && !b.held.dash; b.was = use; if (riding(s, b, inp, dt, hit)) return lookRound(b, inp, dt);
    if (s.place.city && !b.rod && !b.talk && !b.slam && !carries(s, b) && !onFoot(s, b) && drive(s, b, inp, dt, HANG)) { const busy = working(s, b, false, dt); b.near = b.grounded && b.speed < 7 ? nearest(s, b) : null; if (hit && b.near && !busy) { if (!['thing', 'citizen'].includes(b.near.kind) && b.race) { b.spare = b.race.tank; b.race = null; } return meet(s, b, inp); } return passing(s, b, dt); }
    // the camera: right stick turns it; without one it swings gently after you
    if (!b.rod) lookRound(b, inp, dt);
    if (b.talk) {
      const n = b.talk.who; b.talk.all += dt; if (b.talk.c >= 0) { const w = s.wild[b.talk.c]; if (w?.st !== 'chat') { hush(s, b); return; } w.t = 0; } b.vx = b.vz = b.speed = 0; b.talk.t += dt; b.psi += wrapAngle(Math.atan2(n.x - b.x, n.z - b.z) - b.psi) * Math.min(1, 9 * dt); b.held.jump = !!inp.jump; b.held.dash = !!inp.dash;
      const last = b.talk.i + 1 >= b.talk.lines.length; if (off && b.talk.typing) { if (inp.circle) b.talk.typing = false; } else if (off) hush(s, b); else if (b.talk.typing || b.talk.wait) { /* somebody is typing, or thinking about what was typed */ } else if (last && b.talk.ask) choosing(s, b, inp, dt, hit || go); else if (b.talk.shop && inp.tri && !b.held.tri) { const T = b.talk; hush(s, b); b.held.tri = true; s.mark('talked', b.x, 0, b.z, { id: b.id, who: b.human, n: T.n, key: null, shop: T.shop }); } else if ((hit || go) && b.talk.t > 0.25) { if (++b.talk.i >= b.talk.lines.length) { const T = b.talk; hush(s, b); s.mark('talked', b.x, 0, b.z, { id: b.id, who: b.human, n: T.n, key: T.key, shop: T.key ? null : T.shop }); } else { b.talk.t = 0; s.tell(b, 'word', { n: b.talk.n }); } } b.held.tri = !!inp.tri; return;
    }
    if (b.rod) {
      if (off && b.rod.st !== 'fight') { b.rod = null; b.held.dash = true; return; } b.vx = b.vz = b.speed = 0; b.held.jump = !!inp.jump; const got = rodStep(s, b, { wx: inp.wx * 0.8, wz: inp.wz * 0.8 }, !!inp.jump || use, dt), r = b.rod; b.psi = Math.atan2(r.x - b.x, r.z - b.z); b.view += wrapAngle(Math.atan2(s.pool.x - b.x, s.pool.z - b.z) - b.view) * Math.min(1, 3 * dt);
      if (got) s.mark('landed', b.x, 0, b.z, { id: b.id, who: b.human, kind: got.kind, kg: got.kg }); return;
    }
    // the court: with the ball in your wings, the buttons belong to it
    if (b.slam) { b.held.jump = !!inp.jump; b.near = null; return; } if (carries(s, b) && !onCourt(s, b, 1.4)) { const dx = s.place.hoop.x - b.x, dz = s.place.hoop.z + 3 - b.z, d = hyp(dx, dz) || 1; lose(s, b, (dx / d) * 5, 5, (dz / d) * 5); b.grab = 1.5; } const mine = carries(s, b);
    const N0 = b.near, N1 = b.grounded && !mine ? nearest(s, b) : null; b.near = N0 && N1 && N0.kind === N1.kind && N0.id === N1.id ? N0 : N1; if (mine) b.finished = false; const q = buttons(inp); inp.shoot = q.shoot; const busy = working(s, b, hit, dt); if (!b.near && onCourt(s, b, 0.8)) handle(s, s.court, b, { ...inp, ...q }); else { holdAll(b, q); b.guarding = false; }
    if (hit && b.near && !busy) {
      return meet(s, b, inp);
    }
    if (hit && !b.near && !busy && !mine && b.hold && !armed(b) && !onCourt(s, b, 1)) bite(s, b);
    if (inp.tri && !b.held.tri && !mine) b.finished = !b.finished; b.held.tri = !!inp.tri; if (hyp(inp.mx, inp.my) > 0.2 || inp.jump) b.finished = false;
    if (s.place.city && !mine && coverStep(s, b, inp, dt)) return; stroll(s, b, inp, dt); face(b, dt); passing(s, b, dt);
  },
  step(s, dt) {
    useWorld(s.place.id); if (s.place.city) { settle(s); folkStep(s, dt); fightStep(s, dt); socialStep(s, dt); troubleStep(s, dt); } actStep(s, dt); toysStep(s, dt, (o, r) => { let hit = false; for (const q of s.solids) if (q.h > o.y + 0.5 && q.from < o.y + 1 && Math.abs(q.x - o.x) < 30 && pushOut(o, q, r)) hit = true; if (s.place.city) return hit; const d = hyp(o.x, o.z), R = s.place.r - r; if (d > R) { o.x *= R / d; o.z *= R / d; hit = true; } return hit; }); ballStep(s, s.court, dt); swim(s, dt); for (const b of s.birds) if (b.y < -0.2) for (const f of s.fish) if (f.shy < 1 && !s.birds.some((o) => o.rod?.fish === f.id && o.rod.st === 'fight') && hyp(f.x - b.x, f.z - b.z) < 2.6) { f.shy = 3; f.by = -1; f.v = 5; f.t = 1.2; f.a = Math.atan2(f.x - b.x, f.z - b.z); }
    for (const n of s.folk) {
      let near = null, nd = 5.5; for (const b of s.birds) { const d = hyp(b.x - n.x, b.z - n.z); if (d < nd) { nd = d; near = b; } } const turn = (a, k) => { n.psi += wrapAngle(a - n.psi) * Math.min(1, k * dt); };
      if (n.busy >= 0) { const b = s.birds[n.busy]; n.speed = 0; turn(Math.atan2(b.x - n.x, b.z - n.z), 7); continue; }
      if (n.due && pursue(s, n, dt)) continue;
      n.t -= dt; const dx = n.gx - n.x, dz = n.gz - n.z, d = hyp(dx, dz);
      if (n.roam && d > 0.3 && !(near && nd < 3.4)) { // off to somewhere, at an amble
        n.mood = null; n.speed = Math.min(n.pace ?? 2, n.speed + 5 * dt); turn(Math.atan2(dx, dz), 5); const x = n.x + (dx / d) * n.speed * dt, z = n.z + (dz / d) * n.speed * dt, was = { x, z }; let blocked = false; for (const o of s.solids) if (o.h > STEP && pushOut(was, o, 0.7)) blocked = true; if (s.waters.some(([wx, wz, r]) => hyp(was.x - wx, was.z - wz) < r + 0.7)) blocked = true;
        if (blocked) { n.gx = n.x; n.gz = n.z; n.t = 0.5; } else { n.x = was.x; n.z = was.z; n.stride += (n.speed * dt) / 2.1; n.y = HANG.floor(s, n.x, n.z, n); } continue;
      }
      n.speed = 0; if (near && !n.dances) turn(Math.atan2(near.x - n.x, near.z - n.z), 4); else if (!n.roam) turn(n.home, 2);
      if (n.t <= 0) { n.t = s.rng.range(3, 8); n.mood = n.dances || s.rng.chance(0.12) ? 'cheer' : null; if (n.roam && s.rng.chance(0.7)) { const a = s.rng.range(0, 6.283), r = s.rng.range(1, n.roam); n.gx = n.hx + Math.sin(a) * r; n.gz = n.hz + Math.cos(a) * r; } }
    }
  },
  bot: () => ({}), carried: (b) => !!b.ride || !!b.act && !ACTS[b.act.id].free,
  /** On a LAN, how a guest's computer works out its own bird's next steps. Talking, fishing and shooting wait for the host. */
  foresee(s, b, p, dt) { useWorld(s.place.id); let inp = (b.inp = s.steer(b, s.read(p))); if (b.rod || b.ko) return; if (inside(b)) { if (b.pick || b.game) return; lookRound(b, inp, dt); if (!b.seat) s.move(b, inp.wx, inp.wz, inp, dt, { max: 0.62, dash: false }); return; } if (b.ride) return lookRound(b, inp, dt); if (b.act) { const X = ACTS[b.act.id], e = X.eye(b); if (!X.fix && !e.p && e.yaw === undefined) lookRound(b, inp, dt); if (X.free) { b.act = { ...b.act, held: { ...b.act.held } }; X.ride(s, b, inp, dt, HANG); } return; } if (s.place.city && !b.talk && !b.slam && !carries(s, b) && !onFoot(s, b) && drive(s, b, p, dt, HANG)) return; if (s.place.city) inp = steady(b, inp); lookRound(b, inp, dt); if (b.talk || b.slam) return; if (s.place.city && b.cover && coverStep(s, b, inp, dt)) return; stroll(s, b, inp, dt); face(b, dt); lifted(s, b, dt); },
};

// ---------- what a save remembers about the hangouts
export const newHang = () => ({ been: {}, feathers: {}, fish: {}, favor: {}, heard: {}, basket: {}, hoops: 0, fun: {}, done: {}, shrimp: {}, eggs: [], plan: PLAN });
export function cleanHang(raw, ids) {
  const h = newHang(); if (!raw || typeof raw !== 'object') return h; const n = (x) => Number.isFinite(x) && x >= 0;
  for (const id of ids) { if (raw.been?.[id]) h.been[id] = 1; if (n(raw.fun?.[id])) h.fun[id] = Math.floor(raw.fun[id]); const f = raw.feathers?.[id]; if (Array.isArray(f)) h.feathers[id] = [...new Set(f.filter((i) => Number.isInteger(i) && i >= 0 && i < 5))]; if ([1, 2].includes(raw.favor?.[id])) h.favor[id] = raw.favor[id]; for (const k of ['done', 'shrimp']) { const L = raw[k]?.[id]; if (Array.isArray(L)) { const ok = [...new Set(L.filter((i) => Number.isInteger(i) && i >= 0 && i < 400))]; const P = PLACES.find((q) => q.id === id), list = k === 'done' ? 'things' : 'shrimps', now = (raw.plan >= PLAN ? ok : moved(P, ids.indexOf(id), list, ok, raw.plan ?? 0)).filter((i) => i < (P?.[list]?.length ?? 400)); if (now.length) h[k][id] = now; } } }
  for (const k of Object.keys(FISH)) { const f = raw.fish?.[k]; if (Array.isArray(f) && n(f[0]) && n(f[1])) h.fish[k] = [Math.floor(f[0]), +f[1].toFixed(1)]; }
  for (const [k, v] of Object.entries(raw.heard ?? {}).slice(0, 200)) if (n(v)) h.heard[String(k).slice(0, 40)] = Math.floor(v); 
  for (const i of [0, 1, 2, 3, ...Object.keys(raw.basket ?? {}).filter((k) => k.startsWith('G:') && k.length < 24).slice(0, 12)]) { const B = raw.basket?.[i]; if (Array.isArray(B)) { const ok = B.filter((q) => Array.isArray(q) && Object.hasOwn(FISH, q[0]) && n(q[1]) && q[1] <= FISH[q[0]].kg[1]).slice(0, BASKET).map(([k, kg]) => [k, +kg.toFixed(1)]); if (ok.length) h.basket[i] = ok; } }
  if (Array.isArray(raw.eggs)) h.eggs = [...new Set(raw.eggs.filter((i) => Number.isInteger(i) && i >= 0 && i < EGGS.length))]; if (n(raw.hoops)) h.hoops = Math.floor(raw.hoops); return h;
}
export const BASKET = 60;
/** What the fisherman gives for one: rarer and harder kinds are worth more, and so is a big one of its kind, up to three times a small one. Pocket money, so racing stays the way to get rich. */
export function fishPrice(kind, kg) { const F = FISH[kind], [a, z] = F.kg, u = z > a ? clamp((kg - a) / (z - a), 0, 1) : 0.3; return Math.round((4 + 6 * F.pts + 10 * F.rare) * (0.6 + 1.4 * u)); }
/** Into the log, and into the catcher's basket if there is room. A kind you never caught before pays at once. */
export function landFish(h, kind, kg, who = 0) { const F = FISH[kind], f = h.fish[kind], first = !f, best = first || kg > f[1]; h.fish[kind] = [(f?.[0] ?? 0) + 1, Math.max(kg, f?.[1] ?? 0)]; const B = (h.basket[who] ??= []), room = B.length < BASKET; if (room) B.push([kind, kg]); return { first, best, room, worth: fishPrice(kind, kg), pay: first ? 60 + 30 * F.pts : 0 }; }
/** Everything in one basket, sold. Returns { n, pay }. */
export function sellFish(h, who = 0) { const B = h.basket[who] ?? [], pay = B.reduce((n, [k, kg]) => n + fishPrice(k, kg), 0); delete h.basket[who]; return { n: B.length, pay }; }
/** The one somebody asked for leaves the basket it was in. */
export function handOver(h, kind, who = 0) { for (const i of [who, 0, 1, 2, 3, ...Object.keys(h.basket)]) { const k = h.basket[i]?.findIndex((q) => q[0] === kind) ?? -1; if (k >= 0) { h.basket[i].splice(k, 1); if (!h.basket[i].length) delete h.basket[i]; return; } } }
export const FEATHER_PAY = 30, ALL_FEATHERS = 200, FAVOR_PAY = 250;
