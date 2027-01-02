// The dunk contest: everybody has a hoop and runs at it at the same moment. Five dunks, five judges, and nobody likes to see the same one twice.
// A party special like racks.js, and the second contest of the all-star weekend (careerStars.js), where `s.wide` says how large each bird's perfect moment is.
import { bell } from './feet.js';
import { DUNK, RIM } from './hoops.js';

const TURNS = 5, Z = 8.6, START = -9.5, LINE = 2.6, PICK = 1.7, RUN = 11, AIR = 0.95, SHOW = 1.9, LATE = 1.5, TOP = RIM - 3.1;
/** What the stick asks for: name, the pose in hoopsFlair.js, what the judges give for it, and how much room the timing has. */
export const JAMS = { one: ['Tomahawk', 'tomahawk', 31, 0.1], back: ['Cradle', 'cradle', 34, 0.085], mill: ['Windmill', 'windmill', 36, 0.072], turn: ['Two turns', 'seven20', 38, 0.06], legs: ['Leg through', 'underleg', 40, 0.05] };
const IDS = Object.keys(JAMS), clamp01 = (v) => Math.max(0, Math.min(1, v)), gap = (s) => Math.min(5.4, 34 / Math.max(1, s.birds.length)), lane = (s, i) => (i - (s.birds.length - 1) / 2) * gap(s);
const styleOf = (x, z) => (Math.hypot(x, z) < 0.45 ? null : Math.abs(x) > Math.abs(z) ? (x < 0 ? 'mill' : 'turn') : z > 0 ? 'legs' : 'back');
/** How far off still counts as the perfect moment, on the way down and at the line. */
const window = (s, b, k = b.style) => JAMS[k][3] * b.S.steady ** 0.5 * (s.wide?.[b.id] ?? 1), EDGE = 1.15;
/** What five judges make of it. lift: how close to the line the jump was, clean: how well the slam was timed, both 0 to 1. */
export const judge = (style, lift, clean, seen = 0) => Math.round(Math.max(20, Math.min(50, JAMS[style][2] + 6 * lift + 6 * clean - 7 * seen)));

export const jams = {
  mini: true, name: 'Flam Dunk', blurb: 'The dunk contest. Pick a dunk with the stick, press at the line to take off, and let go as the wing reaches the rim. Five dunks, and the judges want to see something new each time.', keys: ['jamPick', 'jamGo'], helps: ['jump', 'steady'], unit: 'pts', mindful: true, plate: 0.17,
  camera: { y: 11.5, z: 25, fov: 42, look: 4 }, biome: 'boardwalk', style: 'glass', time: 60, ghosts: true, JAMS, TURNS, Z, LINE, START, AIR, lane, gap, window,
  init(s) { s.turn = 0; s.birds.forEach((b) => { Object.assign(b, { done: {}, best: 0, perfect: 0, was: true, hand: b.id % 2 ? 1 : -1 }); s.spawnAt(b, lane(s, b.id), START, 0); b.psi = 0; }); jams.fresh(s); },
  /** The next dunk: everybody back to the start, with a ball. */
  fresh(s) { s.turn++; s.from = s.time < 0 ? 0 : s.time; for (const b of s.birds) Object.assign(b, { st: 'pick', t: 0, style: 'one', lift: 0, let: -1, got: null, plan: null, speed: 0, x: lane(s, b.id), z: START, y: 0, vy: 0, psi: 0, grounded: true }); },
  floor: () => 0, step(s) { if (s.stop || !s.birds.every((b) => b.st === 'show' && b.t > SHOW)) return; if (s.turn >= TURNS) s.stop = true; else { s.mark('call', 0, 0, 0, { sound: 'whistle' }); jams.fresh(s); } },
  /** Off the floor. */
  leap(s, b) { const off = b.z - LINE; b.lift = off > 0.5 ? 0 : clamp01(1 - (Math.abs(off) - 0.25) / 3.2); b.st = 'air'; b.t = 0; b.fz = b.z; b.grounded = false; b.seen = b.done[b.style] ?? 0; s.tell(b, 'dash'); if (b.lift > 0.95) s.tell(b, 'driftTier', { tier: 1 }); },
  /** The ball meets the rim. */
  land(s, b) {
    const off = b.let < 0 ? 9 : Math.abs(b.let - DUNK), w = window(s, b), hit = off <= w || s.rng.chance(0.5 * clamp01(1 - (off - w) / 0.08)), x = lane(s, b.id); b.st = 'show'; b.t = 0; b.fell = b.y; b.done[b.style] = b.seen + 1;
    if (hit) { const clean = off <= w ? 0.55 + 0.45 * (1 - off / w) : 0.15; b.got = judge(b.style, b.lift, clean, b.seen); if (off <= w) b.perfect++; b.best = Math.max(b.best, b.got); b.score += b.got; s.mark('pow', x, RIM, Z, { color: b.color, sound: 'slam' }); s.tell(b, 'thwack', { force: 1 }); if (b.got >= 47) s.mark('roar', x, 0, Z, { sound: 'roar' }); }
    else { b.got = 10; b.score += 10; b.word = b.let < 0 ? 'Never let go' : b.let < DUNK ? 'Too early' : 'Too late'; b.loose = { x, y: RIM + 0.3, z: Z - 0.5, vx: s.rng.range(-3, 3), vy: 5, vz: -s.rng.range(3, 6) }; s.mark('spark', x, RIM, Z, { sound: 'clank' }); s.tell(b, 'bump', { force: 0.4 }); }
  },
  own(s, b, inp, dt) {
    if (s.phase !== 'play') return; const bot = b.human < 0 ? jams.mind(s, b) : null, down = bot ? bot.down : !!(inp.jump || inp.dash || inp.fire || inp.sq), hit = down && !b.was; b.was = down; b.t += dt; if (b.st === 'pick' || b.st === 'run') { const k = bot ? bot.style : styleOf(inp.mx ?? 0, inp.my ?? 0); if (k && k !== b.style) { b.style = k; if (!bot) s.tell(b, 'click'); } }
    if (b.st === 'pick') { if (s.time - s.from >= PICK) { b.st = 'run'; b.t = 0; } return; }
    if (b.st === 'run') { b.speed = Math.min(RUN, 3 + b.t * 16); b.z += b.speed * dt; b.stride += (b.speed * dt) / 2.1; if (hit && b.z > START + 5) return jams.leap(s, b); if (b.z > LINE + LATE) { jams.leap(s, b); b.lift = 0; } return; }
    if (b.st === 'air') { const u = Math.min(1, b.t / AIR), e = b.lift; b.speed = 0; b.z = b.fz + (Z - 1.05 - b.fz) * u; b.y = TOP * u + Math.sin(u * Math.PI) * (0.9 + 1.5 * e); if (!down && b.let < 0 && u > 0.12) b.let = u; if (u >= 1) jams.land(s, b); return; }
    b.y = Math.max(0, b.fell - 16 * b.t * b.t); b.grounded = b.y <= 0; if (b.loose) { const o = b.loose; o.vy -= 26 * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; if (o.y < 0.44 && o.vy < 0) { o.y = 0.44; o.vy *= -0.6; } if (b.t > SHOW - 0.1) b.loose = null; }
  },
  /** A computer shows what it has not shown yet, the hard ones if it is good, and holds the button for about as long as it should. */
  mind(s, b) {
    if (!b.plan) { const fresh1 = IDS.filter((k) => !b.done[k]), L = (fresh1.length ? fresh1 : IDS).slice(0, 5); b.plan = { style: L[Math.min(L.length - 1, Math.floor(s.rng.next() * L.length))], go: LINE - 0.3 + bell(s.rng) * (1.3 - b.skill) * 2.4, let: DUNK + bell(s.rng) * (1.3 - b.skill) * 0.13 }; }
    return { style: b.plan.style, down: b.st === 'run' ? b.z >= Math.min(LINE + LATE - 0.2, Math.max(START + 5.2, b.plan.go)) : b.st === 'air' && b.t / AIR < b.plan.let };
  },
  over: (s) => !!s.stop, bot: () => ({}), /** Over the bird: the dunk it is going for, then what the judges say. */ badge: (s, b) => (b.st === 'show' ? (b.got > 10 ? `${b.got}${b.got === 50 ? '!' : ''}` : b.word) : b.human >= 0 || b.st === 'air' ? `${JAMS[b.style][0]}${b.done[b.style] && b.st !== 'air' ? ', again' : ''}` : `${b.score}`), sign: (s) => [`Dunk ${s.turn} of ${TURNS}`, s.birds.some((b) => b.st === 'pick') ? 'Pick one' : '', '#7ff5c0'],
  /** For the bar beside a bird: first the way to the line, then the way to the rim. All 0 to 1. */
  meter(s, b) { if (b.st === 'run') { const at = (z) => clamp01((z - START) / (LINE + LATE - START)); return { k: at(b.z), from: at(LINE - EDGE), to: at(LINE + 0.5) }; } if (b.st !== 'air' || b.let >= 0) return null; const w = window(s, b), u = b.t / AIR; return { k: clamp01(u), from: DUNK - w, to: Math.min(1, DUNK + w) }; },
};
