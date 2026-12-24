// Flamingone Fishing: pick your spot, wait for the bite, then reel without snapping the line. The same rod works in party mode and at the hangouts.
import { clamp } from '../core/math.js';

const hyp = Math.hypot;
/** Every fish there is. home: league whose water it lives in, or null for party water only. pts: party points. kg: smallest and biggest. rare: how seldom it turns up. fight: how hard it pulls. */
export const FISH = {
  duckling: { name: 'Rubber Ducky', home: 'pond', kg: [0.1, 0.2], pts: 1, rare: 0.5, fight: 0.05, size: 0.5, color: '#ffd21f' },
  minnow: { name: 'Mellow Minnow', home: 'pond', kg: [0.2, 0.6], pts: 1, rare: 0, fight: 0.1, size: 0.55, color: '#8fd0ff' },
  lilycarp: { name: 'Lily Carp', home: 'pond', kg: [1, 3], pts: 2, rare: 0.35, fight: 0.35, size: 0.85, color: '#ff8fb8' },
  oldboot: { name: 'Greg\'s Other Loafer', home: 'pond', kg: [0.9, 0.9], pts: 0, rare: 0.7, fight: 0.05, size: 0.6, color: '#7a4a2e' },
  mudskip: { name: 'Mudskipper', home: 'marsh', kg: [0.3, 0.9], pts: 1, rare: 0, fight: 0.2, size: 0.6, color: '#a8683a' },
  bogpike: { name: 'Bog Pike', home: 'marsh', kg: [2, 6], pts: 3, rare: 0.45, fight: 0.6, size: 1.1, color: '#4fae3a' },
  eel: { name: 'Electric Slide Eel', home: 'marsh', kg: [1, 4], pts: 3, rare: 0.6, fight: 0.75, size: 1, color: '#ffe93d' },
  spark: { name: 'Lost Spark Plug', home: 'marsh', kg: [0.1, 0.1], pts: 0, rare: 0.75, fight: 0.05, size: 0.45, color: '#c8ccd8' },
  parrot: { name: 'Paisley Parrotfish', home: 'lagoon', kg: [0.8, 2.4], pts: 2, rare: 0, fight: 0.3, size: 0.8, color: '#b06bff' },
  starfish: { name: 'Movie Starfish', home: 'lagoon', kg: [0.4, 1], pts: 2, rare: 0.45, fight: 0.15, size: 0.7, color: '#ff7a14' },
  marlin: { name: 'Hang Ten Marlin', home: 'lagoon', kg: [20, 60], pts: 5, rare: 0.8, fight: 0.9, size: 1.7, color: '#2f6bff' },
  char: { name: 'Glass Char', home: 'world', kg: [0.7, 2], pts: 2, rare: 0, fight: 0.35, size: 0.75, color: '#bfeaff' },
  icecod: { name: 'Cold Shoulder Cod', home: 'world', kg: [3, 9], pts: 3, rare: 0.45, fight: 0.55, size: 1.1, color: '#8fb0e8' },
  record: { name: 'Frozen LP', home: 'world', kg: [0.2, 0.2], pts: 1, rare: 0.75, fight: 0.05, size: 0.6, color: '#1c1a22' },
  comet: { name: 'Comet Koi', home: 'apex', kg: [1, 5], pts: 3, rare: 0, fight: 0.5, size: 0.9, color: '#ff4fd8' },
  moonray: { name: 'Moon Ray', home: 'apex', kg: [6, 18], pts: 4, rare: 0.5, fight: 0.7, size: 1.4, color: '#e6ecff' },
  groove: { name: 'The Groovefish', home: 'apex', kg: [30, 80], pts: 6, rare: 0.88, fight: 1, size: 1.9, color: '#ffc61a' },
  hubcap: { name: 'Hubcap Bream', home: 'motel', kg: [0.6, 2], pts: 2, rare: 0, fight: 0.25, size: 0.75, color: '#c8ccd8' },
  catfish: { name: 'Vacancy Catfish', home: 'motel', kg: [3, 9], pts: 3, rare: 0.45, fight: 0.55, size: 1.1, color: '#ff7a5a' },
  sunray: { name: 'Mirage Ray', home: 'motel', kg: [8, 22], pts: 5, rare: 0.75, fight: 0.8, size: 1.5, color: '#ffd98a' },
  roomkey: { name: 'Key to Room Six', home: 'motel', kg: [0.1, 0.1], pts: 0, rare: 0.75, fight: 0.05, size: 0.45, color: '#ffc61a' },
  tinfish: { name: 'Tin Hat Tench', home: 'front', kg: [0.8, 2.6], pts: 2, rare: 0, fight: 0.3, size: 0.8, color: '#6b7430' },
  sergeant: { name: 'Sergeant Fish', home: 'front', kg: [2, 7], pts: 3, rare: 0.45, fight: 0.65, size: 1, color: '#8a90a0' },
  torpedo: { name: 'Torpedo Trout', home: 'front', kg: [9, 26], pts: 5, rare: 0.78, fight: 0.9, size: 1.5, color: '#b8412a' },
  medal: { name: 'Lost Medal', home: 'front', kg: [0.1, 0.1], pts: 0, rare: 0.75, fight: 0.05, size: 0.45, color: '#ffc61a' },
  neontetra: { name: 'Neon Tetra', home: 'city', kg: [0.1, 0.5], pts: 2, rare: 0, fight: 0.3, size: 0.6, color: '#5ff0df' },
  nightpike: { name: 'Night Bus Pike', home: 'city', kg: [3, 10], pts: 4, rare: 0.5, fight: 0.7, size: 1.2, color: '#6a5cff' },
  discus: { name: 'Mirrorball Discus', home: 'city', kg: [5, 14], pts: 5, rare: 0.78, fight: 0.8, size: 1.3, color: '#ff9ef0' },
  cog: { name: 'Official Cog', home: 'city', kg: [0.3, 0.3], pts: 0, rare: 0.75, fight: 0.05, size: 0.5, color: '#d99a2b' },
  herring: { name: 'Foghorn Herring', home: 'light', kg: [0.3, 1.1], pts: 2, rare: 0, fight: 0.3, size: 0.7, color: '#8fd0ff' },
  lobster: { name: 'Left-Clawed Lobster', home: 'light', kg: [1, 4], pts: 4, rare: 0.5, fight: 0.6, size: 1, color: '#e0243a' },
  sturgeon: { name: 'Keeper\'s Sturgeon', home: 'light', kg: [25, 70], pts: 5, rare: 0.82, fight: 0.95, size: 1.7, color: '#5a6070' },
  bottle: { name: 'Message in a Bottle', home: 'light', kg: [0.5, 0.5], pts: 0, rare: 0.75, fight: 0.05, size: 0.55, color: '#4fae7a' },
  inkfish: { name: 'Inkblot Squid', home: 'edge', kg: [1, 5], pts: 3, rare: 0, fight: 0.45, size: 0.9, color: '#22307a' },
  papercarp: { name: 'Folded Carp', home: 'edge', kg: [0.2, 0.9], pts: 4, rare: 0.5, fight: 0.6, size: 1, color: '#fff3d1' },
  monster: { name: 'Here Be Monster', home: 'edge', kg: [60, 140], pts: 6, rare: 0.9, fight: 1, size: 1.9, color: '#1fa89a' },
  spoon: { name: 'Nana\'s Good Spoon', home: 'edge', kg: [0.1, 0.1], pts: 0, rare: 0.75, fight: 0.05, size: 0.5, color: '#dfe6f2' },
  gold: { name: 'Golden Shrimp', home: null, kg: [0.5, 1.5], pts: 5, rare: 0.86, fight: 0.65, size: 0.8, color: '#ffc61a' },
};
export const FISH_IDS = Object.keys(FISH);
export const livesIn = (home) => FISH_IDS.filter((k) => FISH[k].home === home);

/** A pool of fish. kinds: ids that live here. */
export function stock(s, x, z, r, kinds, n) { s.pool = { x, z, r, kinds }; s.fish = Array.from({ length: n }, (_, id) => { const f = { id }; hatch(s, f); f.t = s.rng.range(0, 3); return f; }); }
function hatch(s, f, kind) {
  const P = s.pool, R = s.rng; let k = kind; while (!k) { const c = R.pick(P.kinds); if (R.next() >= FISH[c].rare) k = c; } const F = FISH[k], a = R.range(0, 6.283), d = Math.sqrt(R.range(0.02, 0.85)) * P.r, u = R.next() * R.next();
  Object.assign(f, { kind: k, kg: +(F.kg[0] + (F.kg[1] - F.kg[0]) * u).toFixed(1), x: P.x + Math.sin(a) * d, z: P.z + Math.cos(a) * d, a: R.range(0, 6.283), v: 0.6, t: 0, by: -1, shy: 1.2, tx: P.x, tz: P.z, up: 0 });
}
export const newRod = (b) => { b.rod = { st: 'aim', x: b.x, z: b.z, t: 0, fish: -1, ten: 0, L: 0, bite: 0, nib: 0, pull: 0, was: true }; };
export const rodReach = (b) => 9.5 * (0.5 + 0.5 * b.S.reach);
const MAX = 17;

/** One bird, one tick, standing still with a rod. press: is the button down. aim: { wx, wz }. Returns a caught fish { kind, kg } or null. */
export function rodStep(s, b, aim, press, dt) {
  const r = b.rod, P = s.pool, hit = press && !r.was; r.was = press; r.t += dt; const wet = (x, z) => { const d = hyp(x - P.x, z - P.z); return d > P.r - 0.6 ? [P.x + ((x - P.x) / d) * (P.r - 0.6), P.z + ((z - P.z) / d) * (P.r - 0.6)] : [x, z]; };
  if (r.st === 'aim') {
    r.x += (aim.wx ?? 0) * 11 * b.S.reach * dt; r.z += (aim.wz ?? 0) * 11 * b.S.reach * dt; const m = rodReach(b), dx = r.x - b.x, dz = r.z - b.z, d = hyp(dx, dz); if (d > m) { r.x = b.x + (dx / d) * m; r.z = b.z + (dz / d) * m; } [r.x, r.z] = wet(r.x, r.z);
    if (hit) { r.st = 'fly'; r.t = 0; s.tell(b, 'swing', {}); }
  } else if (r.st === 'fly') { if (r.t > 0.45) { r.st = 'wait'; r.t = 0; r.fish = -1; s.mark('plop', r.x, 0.1, r.z); } }
  else if (r.st === 'wait') {
    const f = s.fish[r.fish]; if (hit) { if (f && r.bite > 0) { r.st = 'fight'; r.t = 0; r.bite = 0; r.ten = 0.3; r.L = hyp(r.x - b.x, r.z - b.z); r.pull = 0; f.v = 0; s.tell(b, 'boost', { tier: 1 }); s.mark('drip', r.x, 0.2, r.z); s.say(b, 'Hooked! Hold to reel', '#7ff5c0'); }
      else { scare(s, r.x, r.z, r.fish); r.st = 'aim'; r.t = 0; r.fish = -1; r.bite = 0; } return null; }
    if (r.bite > 0 && (r.bite -= dt) <= 0) { if (f) { f.by = -1; f.shy = 5; flee(s, f, r.x, r.z); } r.fish = -1; r.bite = 0; s.say(b, 'Too slow', '#ffc9e3'); }
  } else if (r.st === 'fight') {
    const f = s.fish[r.fish], F = FISH[f.kind], big = 0.35 + 0.65 * F.fight; r.pull = Math.sin(r.t * (1.5 + F.fight * 1.1) + f.id * 1.3) > 0.55 - F.fight * 0.75 ? 1 : 0;   // it rests, then it runs
    if (press) { r.L -= (r.pull ? 0.6 : 4.4 - 1.9 * F.fight) * b.S.recharge * dt; r.ten += ((r.pull ? 0.95 * big : 0.12) / b.S.steady) * dt; } else { r.L += (r.pull ? 1.9 : 0.35) * big * dt; r.ten -= 0.85 * dt; }
    r.ten = clamp(r.ten, 0, 1.01); const a = Math.atan2(r.x - b.x, r.z - b.z) + Math.sin(r.t * 1.9 + f.id) * 0.5 * dt * (r.pull ? 2.2 : 0.8); r.x = b.x + Math.sin(a) * r.L; r.z = b.z + Math.cos(a) * r.L; f.x = r.x; f.z = r.z; f.a = r.pull ? a : a + Math.PI; f.up = 0.35;
    if (r.pull && Math.floor(r.t * 6) !== Math.floor((r.t - dt) * 6)) { s.mark('drip', r.x, 0.2, r.z); s.tell(b, 'dash'); }
    if (r.ten >= 1 || r.L > MAX) { s.say(b, r.ten >= 1 ? 'The line snapped! Let go when it pulls' : 'It got away', '#ff7a7a'); s.tell(b, 'bump', { force: 0.6 }); f.by = -1; f.shy = 6; flee(s, f, b.x, b.z); r.st = 'aim'; r.fish = -1; r.t = 0; }
    else if (r.L < 2.4) { const out = { kind: f.kind, kg: f.kg, id: f.id }; s.mark('catch', f.x, 0.3, f.z, { to: b.id, kind: f.kind, kg: f.kg }); hatch(s, f); f.t = 1; r.st = 'show'; r.t = 0; r.fish = -1; r.got = out.kind; r.kg = out.kg; return out; }
  } else if (r.st === 'show') { if (r.t > 1.15) { r.st = 'aim'; r.t = 0; r.x = b.x + (P.x - b.x) * 0.45; r.z = b.z + (P.z - b.z) * 0.45; } }
  return null;
}
const flee = (s, f, x, z) => { f.a = Math.atan2(f.x - x, f.z - z); f.v = 5; f.t = 1.4; };
const scare = (s, x, z, skip) => { for (const f of s.fish) if (f.id !== skip || f.by >= 0) if (hyp(f.x - x, f.z - z) < 2.6 && !s.birds.some((b) => b.rod?.st === 'fight' && b.rod.fish === f.id)) { f.by = -1; f.shy = 3; flee(s, f, x, z); } };

/** Fish mind their own business until a float lands near them. */
export function swim(s, dt) {
  const P = s.pool, R = s.rng; for (const f of s.fish) {
    f.shy -= dt; f.t -= dt; const o = f.by >= 0 ? s.birds[f.by] : null, r = o?.rod; if (r?.st === 'fight' && r.fish === f.id) continue; f.up = 0;
    if (o) { // on its way to somebody's float, or already nosing it
      if (r?.st !== 'wait' || r.fish !== f.id) { f.by = -1; f.shy = 2; continue; }
      const dx = r.x - f.x, dz = r.z - f.z, d = hyp(dx, dz); if (d > 0.55) { f.a = Math.atan2(dx, dz); const v = Math.min(3.2, 1 + d); f.x += (dx / d) * v * dt; f.z += (dz / d) * v * dt; f.t = R.range(0.35, 1); continue; }
      if (r.bite > 0 || f.t > 0) continue; if (r.nib > 0) { r.nib--; r.dip = s.time; f.t = R.range(0.45, 1.1); s.tell(o, 'step', { gear: 1, rpm: 0.2 }); s.mark('plop', r.x, 0.1, r.z); } else { r.bite = 0.85 - 0.3 * FISH[f.kind].fight; r.dip = s.time; s.tell(o, 'driftTier', { tier: 2 }); s.say(o, 'Bite!', '#ffd21f'); s.mark('drip', r.x, 0.1, r.z); }
      continue;
    }
    if (f.shy <= 0) for (const b of s.birds) { const q = b.rod; if (q?.st !== 'wait' || q.fish >= 0 || hyp(q.x - f.x, q.z - f.z) > 3.6) continue; q.fish = f.id; q.nib = R.int(0, 2); f.by = b.id; break; }
    if (f.t <= 0) { f.t = R.range(1.5, 4); f.v = R.range(0.5, 1.5); f.a += R.range(-1.2, 1.2); }
    f.v += (0.9 - f.v) * dt * 0.8; f.x += Math.sin(f.a) * f.v * dt; f.z += Math.cos(f.a) * f.v * dt; const d = hyp(f.x - P.x, f.z - P.z); if (d > P.r - 1.3) { f.a = Math.atan2(P.x - f.x, P.z - f.z) + R.range(-0.6, 0.6); f.x = P.x + ((f.x - P.x) / d) * (P.r - 1.3); f.z = P.z + ((f.z - P.z) / d) * (P.r - 1.3); }
  }
}
export const kilos = (kg) => `${kg} kg`;

const POOL = 9.4, DOCK = 10.9;
export const fishing = {
  name: 'Flamingone Fishing', blurb: 'Aim your float near a fish and cast. When it bites, press again, then hold to reel. Let go while it pulls, or the line snaps. Big fish and gold ones score most.', keys: ['spot', 'cast', 'reel'], helps: ['reach', 'steady', 'recharge'], unit: 'pts',
  camera: { y: 25, z: 19, fov: 42, at: -1.9 }, biome: 'boardwalk', style: 'liquid', time: 75, ghosts: true,
  init(s) { stock(s, 0, 0, POOL, FISH_IDS.filter((k) => FISH[k].pts > 0 && FISH[k].size < 1.6), 16); const n = s.birds.length; s.birds.forEach((b, i) => { const a = ((i + 0.5) / n) * Math.PI * 2; s.spawnAt(b, Math.sin(a) * DOCK, Math.cos(a) * DOCK); b.psi = Math.atan2(-b.x, -b.z); newRod(b); b.rod.x = b.x * 0.5; b.rod.z = b.z * 0.5; b.catches = 0; b.best = 0; }); },
  floor: () => 0,
  own(s, b, inp, dt) { b.vx = b.vz = b.speed = 0; const got = rodStep(s, b, inp, !!inp.jump, dt), r = b.rod; b.psi = Math.atan2(r.x - b.x, r.z - b.z); if (got) { const F = FISH[got.kind]; b.score += F.pts; b.catches++; b.best = Math.max(b.best, got.kg); s.say(b, `${F.name}, ${kilos(got.kg)}: ${F.pts} point${F.pts > 1 ? 's' : ''}`, got.kind === 'gold' ? '#ffd21f' : '#7ff5c0'); s.tell(b, 'lap', {}); } },
  step(s, dt) { swim(s, dt); },
  bot(s, b) {
    const r = b.rod, m = b.mind, k = b.skill, f = s.fish[r.fish]; if (r.st === 'aim') {
      let best = null, bs = -Infinity; for (const q of s.fish) { if (q.by >= 0 || q.shy > 0.8) continue; const d = hyp(q.x - b.x, q.z - b.z); if (d > rodReach(b) + 1) continue; const sc = FISH[q.kind].pts * (0.35 + 0.5 * k) - hyp(q.x - r.x, q.z - r.z) * 0.22 + s.rng.range(-1, 1) * (1.2 - k); if (sc > bs) { bs = sc; best = q; } }
      if (!best) return {}; const dx = best.x - r.x, dz = best.z - r.z, d = hyp(dx, dz) || 1, near = d < 1.3 + (1 - k) * 1.5; m.wait = 5 + s.rng.range(0, 4); return { wx: (dx / d) * Math.min(1, d), wz: (dz / d) * Math.min(1, d), jump: near && !r.was && s.rng.chance(0.75) };
    }
    if (r.st === 'wait') { if (r.bite > 0) return { jump: !r.was && s.rng.chance(0.08 + 0.9 * k * k) }; return { jump: !f && r.t > m.wait && !r.was }; }
    if (r.st === 'fight') return { jump: r.ten < (r.pull ? 0.25 + 0.3 * k : 0.86) - s.rng.range(0, 0.2) * (1 - k) }; return {};
  },
};
/** Every tick: a rival feels the line go tight a little after it does. */
fishing.live = (s, b) => (b.rod.st === 'fight' && b.rod.ten > 1.04 - 0.34 * b.skill ? { jump: false } : {});
