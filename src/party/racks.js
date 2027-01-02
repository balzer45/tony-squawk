// The three-point contest: a hoop, an arc of racks and five balls on each. Everybody shoots at the same time and moves one rack along when the whistle goes.
// A party special like those in minis2.js, and the contest in the middle of a basketball career (careerMenu.js), where `s.wide` says how large each bird's perfect moment is.
import { bell } from './feet.js';
import { G, GATHER, LIFT, PULL, RIM } from './hoops.js';

const TURNS = 5, BALLS = 5, SHOOT = 7.2, WALK = 1.5, FAR = 11.2, HOOP = { x: 0, z: 8.2, dx: 0, dz: 1 }, SPAN = 1.24, BEST = LIFT / PULL, LATE = 0.3, FLIGHT = 1.2;
const clamp01 = (v) => Math.max(0, Math.min(1, v)), stops = (s) => Math.max(TURNS, s.birds.length), angle = (s, k) => SPAN - (2 * SPAN * k) / (stops(s) - 1);
/** Where somebody at rack k stands, and where the rack is: just beside them, on the side of the middle. */
const spot = (s, k, far = FAR, turn = 0) => { const a = angle(s, k) + turn; return [HOOP.x + Math.sin(a) * far, HOOP.z - Math.cos(a) * far]; };
const rackOf = (s, b) => (b.id + s.turn - 1) % stops(s), facing = (b) => Math.atan2(HOOP.x - b.x, HOOP.z - b.z);
/** How far off the perfect moment still goes in every time. A streak helps, good balance helps, and so does a good shooter in a career. */
const window = (s, b) => 0.046 * b.S.steady ** 0.7 * (b.row >= 3 ? 1.3 : 1) * (s.wide?.[b.id] ?? 1);
/** Just outside of it the rim may still be kind. */
const luck = (off, w) => (off <= w ? 1 : 0.55 * clamp01(1 - (off - w) / 0.1));

export const racks = {
  mini: true, name: 'Flamin-Swish', blurb: 'The three-point contest. Hold the button to jump, and let go at the very top. Five racks, five balls on each, and the golden one counts double.', keys: ['rackShot'], helps: ['steady', 'recharge'], unit: 'pts', mindful: true, plate: 0.17,
  camera: { y: 12.5, z: 24, fov: 42, look: 3.6 }, biome: 'boardwalk', style: 'glass', time: 62, ghosts: true, HOOP, BALLS, SPAN, FAR, spot, stops, rackOf, window, BEST, LATE,
  init(s) { s.turn = 1; s.stage = 'shoot'; s.until = SHOOT; s.balls = []; s.made = 0; s.birds.forEach((b) => { Object.assign(b, { left: BALLS, hits: 0, all: 0, row: 0, aim: null, rest: 0.25, shotAt: -9, plan: null, hand: 1, perfect: 0 }); const [x, z] = spot(s, rackOf(s, b)); s.spawnAt(b, x, z, 0); b.psi = facing(b); }); },
  floor: () => 0, step(s, dt) {
    for (const o of s.balls) { o.t += dt; if (o.t < 0) continue; o.vy -= G * dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; o.roll += dt * 9; if (!o.done && o.t >= FLIGHT) racks.land(s, o); if (o.y < 0.44 && o.vy < 0) { o.y = 0.44; o.vy *= -0.6; } }
    s.balls = s.balls.filter((o) => o.t < FLIGHT + 1.1);
    if (s.stage === 'shoot' && (s.time >= s.until || s.birds.every((b) => !b.left && !b.aim))) { for (const b of s.birds) { b.aim = null; b.left = 0; } if (s.turn >= TURNS) { s.stage = 'end'; s.until = s.time + FLIGHT + 0.7; } else { s.stage = 'walk'; s.from = s.time; s.until = s.time + WALK; s.turn++; s.birds.forEach((b) => { b.fx = b.x; b.fz = b.z; }); s.mark('call', 0, 0, 0, { sound: 'whistle' }); } }
    else if (s.stage === 'walk' && s.time >= s.until) { s.stage = 'shoot'; s.until = s.time + SHOOT; s.birds.forEach((b) => { b.left = BALLS; b.hits = 0; b.rest = 0.2; b.plan = null; }); } else if (s.stage === 'end' && s.time >= s.until) s.stop = true;
  },
  /** A ball has reached the rim. */
  land(s, o) {
    const b = s.birds[o.by]; o.done = true; if (o.in) { const n = o.gold ? 2 : 1; b.score += n; b.all++; b.row++; o.vx *= 0.1; o.vz *= 0.1; o.vy = -7; s.mark('ring', HOOP.x, RIM, HOOP.z, { color: o.gold ? '#ffd21f' : b.color, sound: 'swish' }); if (o.rack.n !== undefined && ++o.rack.n === BALLS) { b.score += 2; s.say(b, 'Clean rack! +2', '#ffd21f'); s.tell(b, 'driftTier', { tier: 2 }); } else if (b.row === 3) { s.say(b, 'On fire!', '#ff9a4d'); s.tell(b, 'driftTier', { tier: 1 }); } else s.say(b, `+${n}`, o.gold ? '#ffd21f' : '#7ff5c0'); }
    else { const a = s.rng.range(0, 6.28); b.row = 0; o.vx = Math.sin(a) * 4; o.vz = Math.cos(a) * 4 - 2; o.vy = s.rng.range(3, 6); s.mark('spark', o.x, RIM, o.z, { color: '#ff9a4d', sound: 'clank' }); }
  },
  let(s, b) {
    const off = b.aim.t - BEST, w = window(s, b), good = Math.abs(off) <= w, hit = s.rng.chance(luck(Math.abs(off), w)), gold = b.left === 1, x = b.x + Math.sin(b.psi) * 0.5, z = b.z + Math.cos(b.psi) * 0.5, y = b.y + 4.3, T = FLIGHT, a = s.rng.range(0, 6.28), r = hit ? 0 : 0.75 + Math.min(1, Math.abs(off) * 4) * s.rng.range(0.1, 0.6), tx = HOOP.x + Math.sin(a) * r, tz = HOOP.z + Math.cos(a) * r; b.aim = null; b.left--; b.rest = 0.42 / b.S.recharge ** 0.5; b.shotAt = s.time; b.plan = null; if (good) b.perfect++; if (b.left === BALLS - 1) b.rack = { n: 0 };
    s.balls.push({ id: ++s.made, by: b.id, gold, in: hit, done: false, rack: b.rack, t: 0, x, y, z, vx: (tx - x) / T, vz: (tz - z) / T, vy: (RIM - y + 0.5 * G * T * T) / T, roll: 0 }); s.say(b, good ? 'Perfect!' : off < 0 ? 'Early' : 'Late', good ? '#7ff5c0' : '#ffe9a8'); s.tell(b, good ? 'green' : 'toss', {});
  },
  own(s, b, inp, dt) {
    const down = b.human >= 0 ? !!(inp.jump || inp.dash || inp.fire || inp.sq) : racks.mind(s, b, dt); b.soon = down && !b.was ? 0.3 : (b.soon ?? 0) - dt; b.was = down; b.speed = 0;   /* soon: a press just before the next ball is in hand still counts */
    if (s.stage === 'walk') { const u = clamp01(1 - (s.until - s.time) / (WALK - 0.15)), k = u * u * (3 - 2 * u), [x, z] = spot(s, rackOf(s, b)), ax = b.fx - HOOP.x, az = b.fz - HOOP.z, a0 = Math.atan2(ax, -az), a1 = Math.atan2(x - HOOP.x, HOOP.z - z), a = a0 + (a1 - a0) * k, out = FAR + 2.6 * Math.sin(k * Math.PI), nx = HOOP.x + Math.sin(a) * out, nz = HOOP.z - Math.cos(a) * out, d = Math.hypot(nx - b.x, nz - b.z); b.speed = Math.min(11, d / dt); b.stride += d / 2.1; if (d > 0.01) b.psi = k > 0.93 ? facing(b) : Math.atan2(nx - b.x, nz - b.z); b.x = nx; b.z = nz; b.y = 0; b.vy = 0; b.grounded = true; return; }
    b.psi = facing(b); if (!b.grounded) { b.vy -= PULL * dt; b.y += b.vy * dt; if (b.y <= 0) { b.y = 0; b.vy = 0; b.grounded = true; s.tell(b, 'land', { grade: 'ok', force: 0.3 }); } } if ((b.rest -= dt) > 0) return;
    if (b.aim) { const was = b.aim.t; b.aim.t += dt; if (was < 0 && b.aim.t >= 0) { b.vy = LIFT; b.y = 0.001; b.grounded = false; s.tell(b, 'jump'); } if ((!down && b.aim.t > 0.05) || b.aim.t > BEST + LATE) racks.let(s, b); else if (!down) b.aim = b.aim.t < 0 ? null : b.aim; return; }
    if (down && b.soon > 0 && b.left > 0 && s.stage === 'shoot' && b.grounded) { b.soon = 0; b.aim = { t: -GATHER }; b.hand = b.id % 2 ? 1 : -1; }
  },
  /** A computer holds the button for about as long as it is good. */
  mind(s, b, dt) { if (s.stage !== 'shoot' || !b.left) return false; if (b.aim) return b.aim.t < BEST + b.plan; if (b.rest > 0 || !b.grounded) { b.wait = undefined; return false; } b.wait ??= s.rng.range(0.02, 0.1) + (1.1 - b.skill) * 0.34; if ((b.wait -= dt) > 0) return false; b.wait = undefined; b.plan = Math.max(-0.28, Math.min(0.26, bell(s.rng) * (1.32 - b.skill) * 0.17)); return !b.was; },
  over: (s) => !!s.stop, bot: () => ({}), badge: (s, b) => (b.row >= 3 ? `${b.score}, hot` : `${b.score}`), sign: (s) => [s.stage === 'walk' ? 'Next rack!' : s.stage === 'end' ? 'Hands off!' : `Rack ${s.turn} of ${TURNS}`, s.stage === 'shoot' ? `${Math.ceil(Math.max(0, s.until - s.time))}` : '', s.stage === 'shoot' ? '#7ff5c0' : '#ffd21f'],
  /** For the meter beside a bird: how far along, where the perfect moment begins and ends, all 0 to 1. */
  meter(s, b) { if (!b.aim) return null; const all = GATHER + BEST + LATE, w = window(s, b), at = (t) => clamp01((t + GATHER) / all); return { k: at(b.aim.t), from: at(BEST - w), to: at(BEST + w) }; },
};
