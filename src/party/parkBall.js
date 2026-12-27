// The ballpark in numbers: true distances, pitches with real speeds and breaks, what bat and ball do to each other, and a ball that flies with drag and backspin. No birds, no screen.
// One foot is FT of our metres, so that a runner needs as long to first base as in the real game. Screen right is -x; u goes across the plate as the batter sees it (-1 to 1 is the strike zone), v goes up (-1 knees, 1 letters).
import { clamp } from '../core/math.js';
export const FT = 0.42, MPH = 1.467 * FT, HOME = -60, ZW = 0.62, ZH = 0.8, ZY = 1.95, LEG = 90 * FT, GRAV = 32.2 * FT, WALL = 4;
const D = LEG / Math.SQRT2, hyp = Math.hypot;
export const BASES = [{ x: 0, z: HOME }, { x: -D, z: HOME + D }, { x: 0, z: HOME + D * 2 }, { x: D, z: HOME + D }, { x: 0, z: HOME }], MOUND = { x: 0, z: HOME + 60.5 * FT };
/** Where somebody stands: feet from home and degrees to the right of straight ahead. */
export const spot = (feet, deg) => { const a = (deg * Math.PI) / 180; return { x: -Math.sin(a) * feet * FT, z: HOME + Math.cos(a) * feet * FT }; };
export const POSTS = { P: [60.5, 0], C: [-5, 0], '1B': [108, 37], '2B': [146, 14], SS: [148, -14], '3B': [110, -37], LF: [285, -27], CF: [318, 0], RF: [285, 27] }, POST_IDS = Object.keys(POSTS);
/** Angle to the right of straight ahead, and how far from home. */
export const bearing = (o) => Math.atan2(-o.x, o.z - HOME), range = (o) => hyp(o.x, o.z - HOME);
/** 330 feet down the lines, 400 to dead centre. */
export const fenceAt = (a) => (330 + 70 * Math.max(0, Math.cos(2 * a)) ** 0.8) * FT;
/** The walls round foul ground: along the stands from the pole to the dugout, in front of the dugout, and the backstop. */
export const SIDE_WALL = 19.6, GATE = [21.6, -6], BACK = [14, -24.4], FOUL_WALL = 2.6;
/** Keeps o inside those walls, m metres off them. bounce: how much of its speed it keeps. Returns true when it touched one. */
export function hemmed(o, m = 0, bounce = 0) {
  let hit = false; const k = Math.sign(o.x) || 1, off = (nx, nz, by) => { if (by <= 0) return; hit = true; o.x -= k * nx * by; o.z -= nz * by; const v = o.vx * k * nx + o.vz * nz; if (v > 0) { o.vx -= k * nx * v * (1 + bounce); o.vz -= nz * v * (1 + bounce); } }, Z = () => o.z - HOME, X = () => Math.abs(o.x);
  if (Z() > GATE[1]) off(Math.SQRT1_2, -Math.SQRT1_2, (X() - Z()) * Math.SQRT1_2 - SIDE_WALL + m); else { const dx = GATE[0] - BACK[0], dz = GATE[1] - BACK[1], l = hyp(dx, dz); off(dz / l, -dx / l, ((X() - BACK[0]) * dz - (Z() - BACK[1]) * dx) / l + m); } off(0, -1, BACK[1] - Z() + m); return hit;
}
export const inFair = (o) => o.z > HOME && Math.abs(bearing(o)) <= Math.PI / 4 + 0.004;

/** mph; side: how far it breaks towards the pitcher's arm (the batter's right hand), drop: how far down, both in halves of the zone; hard: how difficult it is to place. */
export const PITCHES = {
  four: { name: 'Four-seam fastball', short: '4-seam', mph: 95, side: 0.12, drop: -0.5, hard: 0.85 }, sink: { name: 'Sinker', short: 'Sinker', mph: 93, side: 0.6, drop: 0.35, hard: 0.95 }, cut: { name: 'Cutter', short: 'Cutter', mph: 89, side: -0.4, drop: -0.05, hard: 0.95 },
  slide: { name: 'Slider', short: 'Slider', mph: 86, side: -0.8, drop: 0.45, hard: 1.1 }, sweep: { name: 'Sweeper', short: 'Sweeper', mph: 82, side: -1.4, drop: 0.2, hard: 1.2 }, curve: { name: 'Curveball', short: 'Curve', mph: 79, side: -0.5, drop: 1.4, hard: 1.2 },
  change: { name: 'Changeup', short: 'Change', mph: 84, side: 0.5, drop: 0.7, hard: 1.05 }, split: { name: 'Splitter', short: 'Splitter', mph: 87, side: 0.15, drop: 1, hard: 1.15 },
};
/** Five pitches for one arm: always a fastball, something that breaks and something slow. */
export const armoury = (r) => { const L = ['four', r.pick(['slide', 'sweep', 'cut']), r.pick(['curve', 'curve', 'slide']), r.pick(['change', 'split'])]; const rest = Object.keys(PITCHES).filter((k) => !L.includes(k)); if (L[1] === L[2]) L[2] = 'curve'; return [...L, r.pick(rest.filter((k) => !L.includes(k)))]; };
/** Where the ball is on its way: it seems to go somewhere else and breaks late. p: 0 at the hand, 1 at the plate. */
export function along(q, p, o) { const tx = -q.u * ZW, ty = ZY + q.v * ZH, bx = -q.side * ZW, by = -q.drop * ZH, hx = 0.55, hy = 3.1, hz = MOUND.z - 5.5 * FT; o.x = hx + (tx - bx - hx) * p + bx * p * p; o.y = hy + (ty - by - hy) * p + by * p * p + 0.55 * p * (1 - p); o.z = hz + (HOME - hz) * p; return o; }
/** The shapes to trace for pinpoint pitching: places on the edge of the stick, in degrees, 0 is right and 90 is up. The last one is the flick. */
export const SHAPES = { four: [270, 90], sink: [270, 0, 90], cut: [270, 180, 90], slide: [0, 270, 180, 90], sweep: [0, 270, 180, 110], curve: [90, 180, 270, 90], change: [180, 270, 0, 90], split: [90, 270, 90] };

export const LAG = 0.15, PERFECT = 0.026, GOOD = 0.055;
export const SWINGS = { normal: { name: 'Normal', r: 0.86, win: 0.088, ev: 0 }, power: { name: 'Power', r: 0.6, win: 0.074, ev: 5 }, contact: { name: 'Contact', r: 1.12, win: 0.1, ev: -8 } };
/** Bat meets ball, or does not. du, dv: ball minus marker, err: seconds late (minus: early). Returns null for a miss, or { ev, loft, way } in mph and degrees; way is to the right, and early means to the left. */
export function strike(r, { kind, du, dv, err, eye = 1, muscle = 1, hot = 0, mph = 90 }) {
  const K = SWINGS[kind], ro = K.r * eye ** 0.3 * (1 + 0.14 * hot), win = K.win * eye ** 0.3, d = hyp(du * 0.85, dv), bell = () => r.next() + r.next() + r.next() - 1.5; if (d > ro || Math.abs(err) > win) return null;
  const on = d < 0.2 && Math.abs(err) < PERFECT, q = 1 - 0.75 * (d / ro) ** 1.4, t = 1 - 0.5 * (Math.abs(err) / win) ** 2; let ev = (67 + 41 * q * t + (mph - 88) * 0.2 + K.ev * q + 3 * hot) * muscle ** 0.22 + bell() * 5; if (on) ev = Math.max(ev, 101 + r.next() * 8 * muscle ** 0.3);
  const loft = (on ? 17 + dv * 40 : 11 + (dv / ro) * 62) + bell() * (on ? 5 : 11), way = (err / win) * 66 + du * 12 + bell() * (on ? 5 : 24); return { ev: clamp(ev, 20, 118), loft: clamp(loft, -60, 86), way: clamp(way, -100, 100), perfect: on, q: q * t };
}
/** One step of a ball that nobody holds. Returns true when it touches the ground. */
export function fall(o, dt) {
  const v = hyp(o.vx, o.vy, o.vz), air = o.y > 0.2 || o.vy > 0.5; if (air) { const k = (0.002 / FT) * v * dt, L = ((o.lift ?? 0) * 0.00125 * v * dt) / FT, h = hyp(o.vx, o.vz) || 1, ux = o.vx / h, uz = o.vz / h; const vx = o.vx, vy = o.vy; o.vx -= o.vx * k + ux * vy * L; o.vz -= o.vz * k + uz * vy * L; o.vy -= vy * k - h * L + GRAV * dt; void vx; }
  o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; let hit = false; if (o.y <= 0.16) { o.y = 0.16; hit = true; o.lift = 0; if (o.vy < -1.6) { o.vy *= -0.46; o.vx *= 0.84; o.vz *= 0.84; } else { o.vy = 0; const h = hyp(o.vx, o.vz), k = Math.max(0, h - (1.8 + 0.17 * h) * dt) / (h || 1); o.vx *= k; o.vz *= k; } }
  const d = range(o), a = bearing(o), f = fenceAt(a); if (d > f && (o.y < WALL || o.kept) && o.z > HOME && Math.abs(a) < 1.1 && !o.gone) { const nx = o.x / d, nz = (o.z - HOME) / d, k = o.vx * nx + o.vz * nz; if (k > 0) { o.vx -= nx * k * 1.4; o.vz -= nz * k * 1.4; } o.x = nx * f; o.z = HOME + nz * f; } else if (d > f && !o.kept) o.gone = true; if (!o.gone && Math.abs(a) > Math.PI / 4 && (o.y < FOUL_WALL || o.kept)) hemmed(o, 0.2, 0.4);
  return hit;
}
/** Off the bat. */
export function launch(o, h) { const a = (h.way * Math.PI) / 180, l = (h.loft * Math.PI) / 180, v = h.ev * MPH; return Object.assign(o, { vx: -Math.sin(a) * Math.cos(l) * v, vz: Math.cos(a) * Math.cos(l) * v, vy: Math.sin(l) * v, lift: clamp((h.loft - 4) / 24, -0.3, 1) * (h.loft > 50 ? 0.6 : 1), gone: false, kept: false }); }
/** Where it will be, fifteen times a second for nine seconds. */
export function predict(o) { const q = { ...o }, path = []; for (let i = 0; i < 135; i++) { path.push({ t: i / 15, x: q.x, y: q.y, z: q.z, up: !path.down }); for (let j = 0; j < 4; j++) if (fall(q, 1 / 60)) path.down = true; } return path; }
