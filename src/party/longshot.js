// Flamin-Go Long: three long flights, each harder than the last, from a ramp to a target, through rings, balloons and warm air, stone arches and a storm.
// Speed and height trade places: dive to go faster, pull up to climb. What hangs in the air is there for every bird, so nobody can take yours.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { Math, sq } from '../core/steady.js';

const hyp = Math.hypot, PI = Math.PI;
export const RAMP = { z0: -34, y0: 131, y1: 118 }, RINGS = [[1.6, 150], [4, 100], [7.5, 65], [11.5, 40], [16, 20]], FLIGHTS = 3, CAP = 78;
export const STAGES = [
  { name: 'The Ring Run', z: 0, tip: 'Push the stick up to dive for speed, pull it back to climb' }, { name: 'Balloon Fair', z: 235, tip: 'Warm air carries you up. Steer round the balloons' },
  { name: 'The Stone Teeth', z: 475, tip: 'Fly through the arches for 15 points each' }, { name: 'Thunder Alley', z: 725, tip: 'Dark clouds sting, and the wind swings about' }, { name: 'The Target', z: 950, tip: 'Fold your wings to drop on the target' },
];
export const END = 1090, stageOf = (z) => { let i = 0; while (i < 4 && z >= STAGES[i + 1].z) i++; return i; };
/** What there is to pick up: how near counts, points, and the word for it. */
export const GOODS = {
  shrimp: { r: 3.2, pts: 2 }, ring: { r: 5.4, pts: 4 }, feather: { r: 3.8, pts: 3, say: 'Feather! Up you go', color: '#8fe8ff' }, magnet: { r: 3.8, pts: 3, say: 'Shrimp magnet!', color: '#ff8fb8' },
  bubble: { r: 3.8, pts: 3, say: 'Bubble! One knock is free', color: '#c9b8ff' }, chili: { r: 3.8, pts: 3, say: 'Chili! Hot tail', color: '#ff8a5c' }, egg: { r: 4, pts: 5, say: 'Golden egg! Your landing counts double', color: '#ffd21f' },
};
const lip = 0, rampY = (z) => RAMP.y0 + ((z - RAMP.z0) / (lip - RAMP.z0)) * (RAMP.y1 - RAMP.y0);
const LINE = [[0, 118], [235, 74], [475, 66], [725, 50], [950, 48], [END, 0]];
/** The height a tidy flight has at each point of the way. */
export const heightAt = (z) => { for (let i = 1; i < LINE.length; i++) if (z <= LINE[i][0]) { const [a, p] = LINE[i - 1], [b, q] = LINE[i]; return p + ((q - p) * (z - a)) / (b - a); } return 0; };

/** One flight's air, the same on every computer. solids: balloon and cloud are balls, stone stands in the sea, arch is a doorway of stone. */
export function layout(seed, n) {
  const R = makeRng(`${seed}/air/${n}`), f1 = R.range(0, 6.283), f2 = R.range(0, 6.283), X = (z) => (Math.sin(z / 74 + f1) * 19 + Math.sin(z / 41 + f2) * 7) * clamp(z / 60, 0, 1) * clamp((END - 40 - z) / 140, 0, 1), items = [], solids = [], lifts = [], hard = n - 1;
  const add = (k, x, y, z, more) => items.push({ id: items.length, k, x, y, z, ...more }), string = (z0, z1, step, dy = () => 0, dx = () => 0) => { for (let z = z0; z < z1; z += step) add('shrimp', X(z) + dx(z), heightAt(z) + dy(z), z); };
  // 1. rings down a winding slope
  for (let i = 0; i < 9; i++) { const z = 28 + i * 23; add('ring', X(z), heightAt(z) + Math.sin(i * 1.1 + f2) * 4, z, { n: i }); if (i % 2) for (const a of [6, 11.5, 17]) add('shrimp', X(z + a), heightAt(z + a) + Math.sin(i * 1.1 + f2 + a * 0.048) * 4, z + a); } add('feather', X(150) + (R.chance(0.5) ? 17 : -17), heightAt(150) + 5, 150);
  // 2. balloons, and warm air with shrimp winding up it
  for (let i = 0; i < 3; i++) { const z = 268 + i * 72, x = X(z) + R.range(-7, 7); lifts.push({ x, z, r: 11, h: 104 }); for (let k = 0; k < 7; k++) { const a = k * 0.9 + i; add('shrimp', x + Math.sin(a) * 6, heightAt(z) - 14 + k * 5.5, z + Math.cos(a) * 6); } }
  for (let i = 0, tries = 0; i < 11 + hard * 4 && tries < 400; tries++) { const z = R.range(252, 462), x = R.range(-62, 62), y = heightAt(z) + R.range(-26, 26), r = R.range(6, 8.5); if (Math.abs(x - X(z)) < r + 7 || lifts.some((l) => hyp(l.x - x, l.z - z) < l.r + r + 2) || solids.some((o) => hyp(o.x - x, o.y - y, o.z - z) < o.r + r + 9)) continue; solids.push({ k: 'balloon', x, y, z, r, a: 3 + hard * 2.5, w: R.range(0.25, 0.5), p: R.range(0, 6), c: i }); i++; }
  add('magnet', X(300) + (R.chance(0.5) ? 14 : -14), heightAt(300) + 9, 300); add('chili', X(445), heightAt(445) - 6, 445);
  // 3. a doorway in each row of stones
  for (let i = 0; i < 4; i++) {
    const z = 512 + i * 62, x = X(z) + R.range(-6, 6), h = heightAt(z) + 4, gap = 7.6 - hard * 0.6; solids.push({ k: 'arch', id: i, x, z, h, gap, t: 5.4 }); for (const a of [-13, -8, -3.5]) add('shrimp', x + (X(z + a) - X(z)) * 0.4, h - 3, z + a); for (const k of [-1, 1]) for (let j = 0; j < 3; j++) solids.push({ k: 'stone', x: x + k * (31 + j * 21 + R.range(-3, 3)), z: z + R.range(-12, 12), r: R.range(5, 7.5), h: heightAt(z) + R.range(6, 34), p: R.range(0, 6) });
  }
  { const z = 543, k = R.chance(0.5) ? 1 : -1; add('bubble', X(z) + k * 23, heightAt(z) - 18, z); add('feather', X(668), heightAt(668) + 12, 668); }
  // 4. rings between thunderclouds
  for (let i = 0; i < 7; i++) { const z = 748 + i * 29, k = i % 2 ? 1 : -1; add('ring', X(z), heightAt(z) + Math.sin(i * 1.7) * 6, z, { n: 20 + i }); solids.push({ k: 'cloud', x: X(z) + k * R.range(19, 24), y: heightAt(z) + R.range(-5, 6), z: z + R.range(-4, 4), r: 7.5 + hard * 0.8, a: 5 + hard * 2, w: R.range(0.5, 0.8), p: R.range(0, 6) }); solids.push({ k: 'cloud', x: X(z) - k * R.range(36, 48), y: heightAt(z) + R.range(-10, 14), z: z + R.range(-10, 10), r: 9, a: 5, w: 0.4, p: R.range(0, 6) }); }
  { const z = 850, k = R.chance(0.5) ? 1 : -1; add('egg', X(z) + k * 25, heightAt(z) - 13, z); solids.push({ k: 'cloud', x: X(z) + k * 38, y: heightAt(z) - 13, z, r: 7, a: 3, w: 0.6, p: 0 }); lifts.push({ x: X(905), z: 905, r: 10, h: 66 }); }
  // 5. a trail down to the target
  string(965, END - 34, 11, (z) => 5 - (z - 965) * 0.03);
  return { n, X, items, solids, lifts, wind: R.range(1, 2.4) * (R.chance(0.5) ? 1 : -1) * (1 + hard * 0.4), goal: { x: R.range(-12, 12), z: END, sway: hard * 5.5 } };
}
/** Balloons and clouds drift; everything else stands still. */
export const whereX = (s, o) => o.x + (o.a ? Math.sin((s.time - s.t0) * o.w + o.p) * o.a : 0);
export const breeze = (s, z) => s.wind * (stageOf(z) === 3 ? 2.6 * Math.sin((s.time - s.t0) * 0.8) : 1);
export const wings = (b) => 3 + (b.S.tank >= 1.25 ? 1 : 0);
const cruise = (b) => 27 * (0.45 + 0.55 * b.S.speed) * b.kick, sinkOf = (b) => 3.3 / Math.pow(b.S.glide, 0.8), TILT = 0.62;

/** Moving through the air, and nothing else: a guest on a LAN runs this for its own birds too. */
function motion(s, b, inp, dt) {
  const x0 = b.x, z0 = b.z; glide(s, b, inp, dt); b.vx = (b.x - x0) / dt; b.vz = (b.z - z0) / dt;
}
function glide(s, b, inp, dt) {
  const S = b.S, tap = inp.jump && !b.held.jump, flap = inp.dash && !b.held.dash; b.held.jump = !!inp.jump; b.held.dash = !!inp.dash; const my = clamp(inp.my ?? 0, -1, 1), mx = clamp(inp.mx ?? 0, -1, 1), windy = breeze(s, b.z) / S.air;
  if (b.mode === 'ramp') {
    b.v += 9.5 * dt; b.z += b.v * dt; b.y = rampY(Math.min(b.z, lip)); b.x = clamp(b.x - mx * 4 * dt, -10, 10); const left = (lip - b.z) / b.v;
    if (tap || (b.human < 0 && b.pop && left < 0.1)) { if (left < 0.16) { b.kick = 1.12; s.say(b, 'Perfect launch!', '#ffd21f'); s.tell(b, 'boost', { tier: 2 }); } else if (left < 0.4) { b.kick = 1.05; s.say(b, 'Good launch', '#7ff5c0'); s.tell(b, 'boost', { tier: 1 }); } else if (b.kick === 1) { b.kick = 0.97; s.say(b, 'Too early', '#ff7a7a'); } }
    if (b.z >= lip) { b.mode = 'fly'; b.v = cruise(b) * b.kick; b.grounded = false; b.vy = 2; b.tip = 0; }
  } else if (b.mode === 'fly') {
    if (tap && b.toss <= 0) { b.mode = 'drop'; b.v0 = b.v; s.tell(b, 'dash'); }
    if (flap && b.flaps >= 1 && b.toss <= 0) { b.flaps -= 1; b.up = 0.55; b.v = Math.max(b.v, cruise(b) * 0.9); s.tell(b, 'dash'); }
    if (b.flaps < wings(b)) b.flaps = Math.min(wings(b), b.flaps + (dt / 9) * S.recharge); if (b.up > 0) b.up -= dt; if (b.hot > 0) b.hot -= dt; if (b.toss > 0) b.toss -= dt; if (b.daze > 0) b.daze -= dt;
    const slow = b.v < 15, want = slow ? Math.min(-my * TILT, -0.18) : -my * TILT; b.tip += (want - b.tip) * Math.min(1, 3.6 * dt); const c = cruise(b) * (b.hot > 0 ? 1.45 : 1), n = Math.sin(b.tip);
    b.v = clamp(b.v + (-12 * n + (c - b.v) * (b.v > c ? 0.17 : 0.75)) * dt, 11, 56); let climb = b.v * n - sinkOf(b); if (b.up > 0) climb = Math.max(climb, 0) + 17; for (const l of s.air.lifts) if (b.y < l.h && hyp(b.x - l.x, b.z - l.z) < l.r) climb += 17; if (b.toss > 0) climb = 27;
    b.vy += (climb - b.vy) * Math.min(1, 5 * dt); const turn = -mx * 1.05 * S.turn * (b.daze > 0 ? 0.35 : 1); b.psi = clamp(b.psi + turn * dt, -1.15, 1.15); if (!mx) b.psi *= 1 - 0.5 * dt; b.yawRate = turn;
    const go = b.v * Math.cos(b.tip); b.x += (Math.sin(b.psi) * go + windy) * dt; b.z += Math.cos(b.psi) * go * dt; b.y += b.vy * dt;
  } else if (b.mode === 'drop') {
    if (tap && b.y > 5) { b.mode = 'fly'; b.v = clamp(hyp(b.v, b.vy) * 0.92, 15, 54); b.tip = -0.5; b.vy *= 0.45; s.tell(b, 'dash'); }
    else { b.vy -= 26 * dt; b.v += (b.v0 * 0.5 - b.v) * Math.min(1, 5 * dt); b.psi -= mx * 0.6 * S.turn * dt; b.x += Math.sin(b.psi) * b.v * dt; b.z += Math.cos(b.psi) * b.v * dt; b.y += b.vy * dt; }
  }
  if (b.mode === 'fly' || b.mode === 'drop') b.x = clamp(b.x, -95, 95); b.view += (b.psi - b.view) * Math.min(1, 4 * dt); b.speed = b.v; b.airTime = b.mode === 'fly' || b.mode === 'drop' ? 1 : 0; b.gliding = b.mode === 'fly'; b.rush = b.mode === 'fly' ? clamp((b.v - 33) / 12, 0, 1) : 0;
}
const earn = (b, n) => { b.score = Math.max(0, b.score + n); };
function grab(s, b, q) {
  const G = GOODS[q.k]; b.took.push(q.id); let pts = G.pts;
  if (q.k === 'ring') { b.chain = q.n === b.lastRing + 1 ? b.chain + 1 : 1; b.lastRing = q.n; pts += Math.min(6, b.chain); b.v = Math.min(56, b.v + 8); if (b.chain > 2) s.say(b, `${b.chain} rings in a row`, '#ffd21f'); s.tell(b, 'driftTier', { tier: Math.min(3, b.chain) }); s.mark('ring', q.x, q.y, q.z, { color: '#ffd21f' }); }
  else if (q.k === 'shrimp') { s.tell(b, 'tick'); s.mark('yum', q.x, q.y, q.z, { color: '#ff9ac0' }); }
  else { if (q.k === 'feather') { b.flaps = wings(b); b.up = 1.1; } else if (q.k === 'magnet') b.pull = 9; else if (q.k === 'bubble') b.bubble = true; else if (q.k === 'chili') { b.hot = 4; b.v = Math.min(56, b.v + 14); } else b.egg = true; s.say(b, G.say, G.color); s.tell(b, 'boost', { tier: 1 }); s.mark('ring', q.x, q.y, q.z, { color: G.color }); }
  earn(b, pts);
}
/** nx, ny, nz point away from what was hit. */
function knock(s, b, nx, ny, nz, what) {
  if (b.daze > 0) return; b.daze = 0.9 / b.S.steady; if (b.bubble) { b.bubble = false; s.say(b, 'The bubble took it!', '#c9b8ff'); s.mark('ring', b.x, b.y + 1, b.z, { color: '#c9b8ff' }); s.tell(b, 'tick'); b.daze = 0.5; return; }
  b.knocks++; b.v = Math.max(12, b.v * 0.55); b.vy = ny * 9; b.psi = clamp(b.psi + nx * 0.5, -1.1, 1.1); b.chain = 0; b.hot = 0; if (b.mode === 'drop') { b.mode = 'fly'; b.tip = 0; } s.say(b, { balloon: 'Boing!', cloud: 'Zap!', stone: 'Bonk!' }[what], '#ff7a7a'); s.tell(b, 'bump', { force: 1 }); s.mark('pow', b.x, b.y + 1.5, b.z, { color: what === 'cloud' ? '#ffe14d' : b.color }); if (what === 'cloud') earn(b, -4); void nz;
}
function solidsStep(s, b) {
  const y = b.y + 1.4; for (const o of s.air.solids) {
    if (Math.abs(o.z - b.z) > 16) continue; const x = b.x - whereX(s, o), z = b.z - o.z;
    if (o.k === 'arch') {
      const top = y > o.h, d = top ? hyp(x, y - o.h) : Math.abs(x), out = o.gap + o.t; if (b.was < o.z && b.z >= o.z && d < o.gap && !b.arches.includes(o.id)) { b.arches.push(o.id); earn(b, 15); s.say(b, 'Through the arch! +15', '#ffd21f'); s.tell(b, 'driftTier', { tier: 3 }); }
      if (Math.abs(z) < 2.6 && d > o.gap - 0.7 && d < out + 0.7) { const inside = d < o.gap + o.t / 2, k = top ? 1 / (d || 1) : 0, ux = top ? x * k : Math.sign(x), uy = top ? (y - o.h) * k : 0, to = inside ? o.gap - 0.75 : out + 0.75; b.x += ux * (to - d); b.y += uy * (to - d); knock(s, b, inside ? -ux : ux, inside ? -uy : uy, 0, 'stone'); } continue;
    }
    if (o.k === 'stone') { const d = hyp(x, z), r = o.r * (1.12 - 0.3 * clamp(b.y / o.h, 0, 1)) + 0.7; if (b.y < o.h && d < r) { const ux = x / (d || 1), uz = z / (d || 1); b.x += ux * (r - d); b.z += uz * (r - d); knock(s, b, ux || 1, 0.2, uz, 'stone'); } continue; }
    const dy = y - o.y, d = hyp(x, dy, z), r = o.r + 0.8; if (d < r) { const k = 1 / (d || 1); if (o.k === 'balloon') { b.x += x * k * (r - d); b.y += dy * k * (r - d); b.z += z * k * (r - d); } knock(s, b, x * k, dy * k, z * k, o.k); }
  }
}

export const longShot = {
  name: 'Flamin-Go Long', blurb: 'Three long flights to a target far out at sea. Dive for speed, pull up to climb, and catch what hangs in the air: rings and chilies hurry you along, feathers and warm air lift you, a golden egg doubles your landing. Mind the balloons, the stone arches and the thunderclouds.', keys: ['launch', 'soar', 'flap', 'drop'], helps: ['glide', 'speed', 'turn', 'air', 'tank', 'recharge', 'reach', 'steady', 'stop', 'grip'], unit: 'pts', ghosts: true,
  camera: 'chase', crisp: true, biome: 'boardwalk', style: 'liquid', time: FLIGHTS * CAP + 6, flights: FLIGHTS,
  variant: (x) => (x?.flights === 1 ? { ...longShot, flights: 1, time: CAP + 6, blurb: 'One long flight to a target far out at sea. Dive for speed, pull up to climb, and catch what hangs in the air. Mind the balloons, the stone arches and the thunderclouds.' } : longShot),
  init(s) { const all = Array.from({ length: s.game.flights }, (_, i) => layout(s.seed, i + 1)); s.round = 0; Object.defineProperty(s, 'air', { get: () => all[Math.max(0, s.round - 1)], enumerable: false }); longShot.begin(s); },
  begin(s) {
    s.round++; const A = s.air; s.wind = A.wind; s.goal = { x: A.goal.x, px: A.goal.x, z: A.goal.z, x0: A.goal.x, sway: A.goal.sway }; s.t0 = Math.max(0, s.time); s.rest = 0;
    s.birds.forEach((b, i) => { s.spawnAt(b, (i - (s.birds.length - 1) / 2) * -3, RAMP.z0, 0, RAMP.y0); Object.assign(b, { mode: 'ramp', v: 7, v0: 0, view: 0, kick: 1, got: null, tip: 0, flaps: wings(b), up: 0, hot: 0, toss: 0, daze: 0, pull: 0, bubble: false, egg: false, took: [], arches: [], chain: 0, lastRing: -9, stage: 0, wet: 0, knocks: 0, was: RAMP.z0, rush: 0, from: b.score, aimErr: (s.rng.next() + s.rng.next() - 1) * (24 - 21 * b.skill) / b.S.stop, sideErr: (s.rng.next() + s.rng.next() - 1) * (17 - 15 * b.skill) / b.S.turn, pop: s.rng.next() < 0.25 + 0.65 * b.skill }); b.held.jump = b.held.dash = true; b.mind.aim = null; });
  },
  floor: () => -99,
  foresee(s, b, p, dt) { if (b.mode === 'ramp' || b.mode === 'fly' || b.mode === 'drop') motion(s, b, (b.inp = s.steer(b, p)), dt); },
  own(s, b, inp, dt) {
    const S = b.S, g = s.goal; b.was = b.z; motion(s, b, inp, dt); if (b.grounded && b.mode !== 'rest') b.stride += (b.v * dt) / 2.4;
    if (b.mode === 'slide') {
      b.v = Math.max(0, b.v - 10 * S.stop * S.grip * dt); b.x += Math.sin(b.psi) * b.v * dt + (g.x - g.px); b.z += Math.cos(b.psi) * b.v * dt; b.y = 0; const d = hyp(b.x - g.x, b.z - g.z);
      if (d > 16.2) longShot.splash(s, b); else if (b.v <= 0) { b.mode = 'rest'; b.got = (RINGS.find(([r]) => d <= r)?.[1] ?? 0) * (b.egg ? 2 : 1); earn(b, b.got); s.say(b, `${b.got} for the landing!`, b.got > 90 ? '#ffd21f' : '#7ff5c0'); s.tell(b, 'lap', {}); s.mark('ring', b.x, 0.5, b.z, { color: b.color }); } return;
    }
    if (b.mode === 'rest') { if (b.got) b.x += g.x - g.px; return; } if (b.mode === 'ramp') return;
    // what hangs in the air
    if (b.pull > 0) b.pull -= dt; for (const q of s.air.items) { const dz = q.z - b.z; if (dz > 24 || dz < -9 || b.took.includes(q.id)) continue; const G = GOODS[q.k], far = q.k === 'shrimp' && b.pull > 0 ? 17 : G.r * Math.pow(S.reach, 0.5), d = hyp(q.x - b.x, q.y - b.y - 1.4); if (q.k === 'ring' ? b.was < q.z && b.z >= q.z && d < far : hyp(d, dz) < far) grab(s, b, q); }
    solidsStep(s, b); const n = stageOf(b.z); if (n > b.stage) { const dry = !b.wet; b.stage = n; b.wet = 0; if (dry) earn(b, 10); s.say(b, dry ? `${STAGES[n].name}! +10` : STAGES[n].name, '#fff3d1'); s.tell(b, 'tick'); }
    if (b.z > g.z + 42 && b.mode === 'fly') { b.mode = 'drop'; b.v0 = b.v; }
    if (b.y <= 0) {
      if (hyp(b.x - g.x, b.z - g.z) < 16) { b.y = 0; b.v *= b.mode === 'drop' ? 0.45 : 0.8; b.mode = 'slide'; b.grounded = true; b.gliding = false; s.tell(b, 'land', { grade: 'ok', force: 0.8 }); }
      else if (b.z > g.z - 75) { if (b.y < -1.6) longShot.splash(s, b); }
      else { // a whale throws you back; it only costs points
        b.y = 0.2; b.toss = 1.35; b.mode = 'fly'; b.tip = 0; b.vy = 22; b.v = Math.max(b.v * 0.6, cruise(b) * 0.8); b.chain = 0; s.mark('splash', b.x, 0.3, b.z, { color: '#8fe8ff', whale: true }); s.tell(b, 'land', { grade: 'ok', force: 1 }); if (b.bubble) { b.bubble = false; s.say(b, 'The bubble took it!', '#c9b8ff'); } else { b.wet++; earn(b, -10); s.say(b, 'Whale! -10', '#8fe8ff'); }
      }
    }
  },
  splash(s, b) { b.mode = 'rest'; b.got = 0; b.y = -1.6; b.v = 0; b.grounded = true; b.gliding = false; s.say(b, 'Splash! No landing points', '#5ff0df'); s.tell(b, 'land', { grade: 'ok', force: 1 }); s.mark('splash', b.x, -0.5, b.z, { color: '#8fe8ff' }); },
  step(s, dt) { const g = s.goal, t = s.time - s.t0; g.px = g.x; g.x = g.x0 + Math.sin(t * 0.55) * g.sway; if (t > CAP) for (const b of s.birds) if (b.mode !== 'rest' && b.mode !== 'slide') longShot.splash(s, b); if (s.birds.every((b) => b.mode === 'rest')) { s.rest += dt; if (s.rest > 2.2 && s.round < s.game.flights) longShot.begin(s); } },
  over: (s) => s.round === s.game.flights && s.rest > 1.4,

  /** A few times a second a rival picks something ahead worth flying to, and a way round what is in front of it. */
  bot(s, b) {
    const M = b.mind, k = b.skill, r = s.rng; if (b.mode !== 'fly') return { mx: 0, my: 0 }; const low = b.y < heightAt(b.z) - 16 || b.y < 16, ahead = b.z + 48; let best = { x: s.air.X(Math.min(ahead, END - 60)), y: Math.max(12, heightAt(ahead)), z: ahead, v: 0.6 };
    for (const q of s.air.items) { const dz = q.z - b.z; if (dz < 9 || dz > 80 || b.took.includes(q.id)) continue; const side = Math.abs(q.x - b.x) / dz, rise = (q.y - b.y - 1.4) / dz; if (side > 0.85 || rise > 0.42 || rise < -0.75) continue; const v = ({ shrimp: 2, ring: 7, feather: low ? 14 : 4, magnet: 5, bubble: 4, chili: 5, egg: 5 + 20 * k }[q.k] * (1 - 0.8 * side - 0.7 * Math.abs(rise))) / (18 + dz); if (v * 30 > best.v) best = { x: q.x, y: q.y - 1.4, z: q.z, v: v * 30 }; }
    if (low) for (const l of s.air.lifts) { const dz = l.z - b.z; if (dz > 5 && dz < 110 && Math.abs(l.x - b.x) / dz < 0.7) best = { x: l.x, y: b.y, z: l.z, v: 9 }; }
    for (const o of s.air.solids) { const dz = o.z - b.z; if (dz < 3 || dz > 85) continue; if (o.k === 'arch') { if (dz < 62 && best.v < 9) best = { x: o.x, y: o.h - 3.5, z: o.z, v: 9 }; } }
    for (const o of s.air.solids) { const dz = o.z - b.z, R0 = (o.r ?? 0) + 4.5; if (o.k === 'arch' || dz < 2 || dz > 42 || r.chance(0.75 * (1 - k))) continue; const f = dz / Math.max(8, best.z - b.z), x = b.x + (best.x - b.x) * f, y = b.y + (best.y - b.y) * f, ox = whereX(s, o), hit = o.k === 'stone' ? y < o.h && Math.abs(x - ox) < R0 : hyp(x - ox, y + 1.4 - o.y) < R0; if (hit) { best = { x: ox + (x >= ox ? R0 + 2 : -R0 - 2), y: best.y, z: o.z, v: 9 }; break; } }
    const e = 17 * (1 - k); M.aim = { x: best.x + r.range(-e, e), y: best.y + r.range(-e, e) * 0.6, z: best.z }; return { mx: 0, my: 0, dash: b.flaps >= 1 && b.up <= 0 && (b.y < 15 || (best.y - b.y > 9 && r.chance(0.3))) && b.z < END - 90 };
  },
  live(s, b) {
    const g = s.goal, A = b.mind.aim; if (b.mode !== 'fly') return { mx: 0, my: 0, jump: false, dash: false }; const steer = (x, dz) => clamp((b.psi - Math.atan2(x - b.x - (breeze(s, b.z) / b.S.air) * Math.min(1.5, dz / b.v), Math.max(5, dz))) * 3.4, -1, 1), pitch = (y, d) => -clamp(Math.atan2(y - b.y, Math.max(6, d)) + sinkOf(b) / b.v, -TILT, TILT) / TILT;
    if (b.z > END - 135) { // the approach: come in low and fold where the fall and the slide will use up the rest
      const dz = g.z - b.z, T = (b.vy + Math.sqrt(b.vy * b.vy + 52 * Math.max(0, b.y))) / 26, reach = b.v * (0.5 * T + 0.1) + sq(0.225 * b.v) / (20 * b.S.stop * b.S.grip), x = g.x + Math.cos((s.time - s.t0) * 0.55) * g.sway * 0.45 * b.skill + b.sideErr; return { mx: steer(x, dz), my: pitch(13, dz - 24), jump: dz + b.aimErr < reach, dash: false };
    }
    return A && A.z > b.z + 1 ? { mx: steer(A.x, A.z - b.z), my: b.v < 19 ? 0.35 : pitch(A.y, A.z - b.z) } : { mx: steer(s.air.X(b.z + 40), 40), my: pitch(Math.max(12, heightAt(b.z + 40)), 40) };
  },
};
