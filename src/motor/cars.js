// The two cars, in numbers: a 2026 stock car and a 2026 grand prix car. Metres, kilograms, newtons, watts. And everything a crew can change about them.
import { clamp } from '../core/math.js';
const HP = 745.7;

/** Torque at the crank as a share of the best, by share of the red line. A pushrod V8 breathes in the middle and at the top; the turbo V6 is flat once the fuel flow limit is reached. */
const curve = (pts) => (x) => { if (x <= pts[0][0]) return pts[0][1]; for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) { const [a, p] = pts[i - 1], [b, q] = pts[i]; return p + ((q - p) * (x - a)) / (b - a); } return pts.at(-1)[1]; };
export const CARS = {
  stock: {
    kind: 'stock', mass: 1452, driver: 91, base: 2.794, track: 1.69, rear: 0.505, cg: 0.4, inertia: 2550, radius: 0.351, wheel: 1.9, crank: 0.17, wide: 1.99, long: 4.91, high: 1.28,
    power: 670 * HP, red: 9200, idle: 1100, torque: curve([[0, 0.5], [0.25, 0.66], [0.45, 0.85], [0.6, 0.97], [0.72, 1], [0.84, 0.965], [0.94, 0.89], [1, 0.8], [1.06, 0.3]]), brakeTorque: 52,
    gears: [2.9, 2.0, 1.5, 1.2, 1.0], shift: 0.055, tank: 55.3, burn: 0.0000675,   // tank in kg: twenty gallons. burn: kg for every kilojoule at the crank... of a thousand
    cda: 1.02, cla: 2.35, aeroFront: 0.42, roll: 0.0115, mu: 1.5, hold: 0.865, loadLoss: 0.11, slipA: 0.098, slipK: 0.085, C: 1.36, relax: 0.42, rollStiff: 0.56, sway: 0.075, dive: 0.035, brake: 7600, bias: 0.67, even: -0.05, lock: 0.42, rack: 1, warm: 0.2, wearLife: 1, abs: false,
    draft: 0.42, wake: 0.24, push: 0.07, ratio: 'final', flank: 2.6, tail: 0.42, pitch: 0.012, floor: 0.03, soak: 2.4e-6,
  },
  grand: {
    kind: 'grand', mass: 768, driver: 0, base: 3.4, track: 1.58, rear: 0.545, cg: 0.27, inertia: 1080, radius: 0.357, wheel: 1.05, crank: 0.045, wide: 1.9, long: 5.4, high: 0.97,
    power: 400000, red: 12500, idle: 4000, torque: curve([[0, 0.4], [0.3, 0.62], [0.5, 0.92], [0.7, 1], [0.84, 0.985], [0.92, 0.93], [1, 0.8], [1.04, 0.3]]), brakeTorque: 26,
    gears: [2.9, 2.25, 1.8, 1.5, 1.28, 1.12, 1.0, 0.9], shift: 0.03, tank: 80, burn: 0.0000505,
    cda: 1.1, cla: 4.8, aeroFront: 0.445, roll: 0.012, mu: 2.36, hold: 0.9, loadLoss: 0.055, slipA: 0.088, slipK: 0.08, C: 1.45, relax: 0.3, rollStiff: 0.54, sway: 0.014, dive: 0.01, brake: 9800, bias: 0.61, even: -0.045, lock: 0.34, rack: 1, warm: 0.22, wearLife: 1, abs: false,
    draft: 0.3, wake: 0.27, push: 0, flank: 1.9, tail: 0.55, pitch: 0.012, floor: 0.09, soak: 3.4e-6, straight: { drag: 0.62, down: 0.52 }, ratio: 'final',
    boost: { power: 350000, fade: [80.5, 95.8], store: 4.0e6, lap: 8.5e6, regen: 350000 },   // the electric half: flat out up to 290, gone at 345
  },
};

// ---------- tuning. Every number runs from -1 to 1 and 0 is what the crew chief would do.
/** key: [name, what it is, what low does, what high does] */
export const KNOBS = {
  stock: {
    wedge: ['Cross weight', 'Weight carried by the right front and left rear', 'Looser off the corner', 'Tighter off the corner'],
    bar: ['Track bar', 'Height of the rear roll center', 'Low: more rear grip, tighter', 'High: the rear turns, looser'],
    springs: ['Front springs', 'How the nose stands up in the corners', 'Soft: more grip in front, lazy', 'Stiff: sharp, but pushes'],
    rears: ['Rear springs', 'How the tail squats', 'Soft: more drive', 'Stiff: freer in the middle'],
    tape: ['Grille tape', 'Covers the radiator opening', 'Open: cool engine, more drag', 'Closed: more grip in front and speed, hotter engine'],
    press: ['Tire pressure', 'Set cold, grows with heat', 'Low: grip now, wears and may fail', 'High: slower to come in, lasts'],
    camber: ['Camber', 'Lean of the front wheels', 'Little: better braking', 'Much: grip in the corner, hot inside edge'],
    gear: ['Final gear', 'Rear end ratio', 'Tall: top speed', 'Short: leaves the corners harder'],
    bias: ['Brake bias', 'Share of the braking done in front', 'To the rear: turns in, can come round', 'To the front: stable, locks the fronts'],
    steer: ['Steering ratio', 'How quick the wheel is', 'Slow and calm', 'Quick'],
  },
  grand: {
    front: ['Front wing', 'Angle of the front wing', 'Less: understeer, faster', 'More: the nose bites'],
    rear: ['Rear wing', 'Size of the rear wing', 'Less: top speed', 'More: grip everywhere'],
    ride: ['Ride height', 'The floor above the road', 'Low: more grip, bottoms out on bumps', 'High: forgiving, less grip'],
    arbf: ['Front anti-roll bar', 'Stiffness against roll in front', 'Soft: more bite', 'Stiff: sharp, but washes wide'],
    arbr: ['Rear anti-roll bar', 'Stiffness against roll at the back', 'Soft: traction', 'Stiff: turns, but nervous'],
    diffOn: ['Differential, power', 'How far the rear wheels lock under power', 'Open: easy on the tires', 'Locked: traction, then a snap'],
    diffOff: ['Differential, coast', 'How far they lock off the gas', 'Open: turns in', 'Locked: stable under braking'],
    press: ['Tire pressure', 'Set cold, grows with heat', 'Low: grip, heat', 'High: lasts, less grip'],
    camber: ['Camber', 'Lean of the front wheels', 'Little: better braking', 'Much: corner grip, hot inside edge'],
    bias: ['Brake bias', 'Share of the braking done in front', 'To the rear: rotates', 'To the front: locks the fronts'],
    gear: ['Gear ratios', 'Length of all eight gears', 'Long: top speed', 'Short: acceleration'],
  },
};
/** Ready-made setups, so that nobody has to turn a single knob: name, word, knobs. */
export const PRESETS = {
  stock: { crew: ['Crew chief\'s choice', 'Neutral. Suits every track', {}], safe: ['Tight and safe', 'Pushes a little, never bites', { wedge: 0.5, bar: -0.4, bias: 0.3, steer: -0.4 }], loose: ['Loose is fast', 'Turns on a thought. Mind the wall', { wedge: -0.45, bar: 0.5, springs: -0.3, steer: 0.3 }], long: ['Long run', 'Slow to come in, good on old tires', { press: 0.5, camber: -0.3, rears: -0.4, wedge: 0.1 }], draft: ['Superspeedway', 'Tape on, tall gear, made for the draft', { tape: 0.7, gear: -0.5, bar: -0.2 }] },
  grand: { crew: ['Engineer\'s choice', 'Balanced for this track', {}], safe: ['Stable', 'More wing behind, easy on the limit', { rear: 0.4, front: 0.1, diffOff: 0.4, bias: 0.2, arbr: -0.3 }], sharp: ['Sharp', 'All the bite in front', { front: 0.45, arbf: -0.3, arbr: 0.3, diffOff: -0.3 }], low: ['Low drag', 'For long straights', { rear: -0.7, front: -0.5, gear: -0.4 }], high: ['High downforce', 'For streets and hairpins', { rear: 0.8, front: 0.65, gear: 0.4, ride: -0.2 }], tires: ['Tire saver', 'Goes a stop less', { press: 0.4, camber: -0.4, diffOn: -0.4, rear: 0.2 }] },
};
export const cleanTune = (kind, t) => Object.fromEntries(Object.keys(KNOBS[kind]).map((k) => [k, Number.isFinite(t?.[k]) ? clamp(Math.round(t[k] * 10) / 10, -1, 1) : 0]));

/** The car as it leaves the garage: the plain car, the rules package for this kind of track, the setup, and a very small touch of the bird's own upgrades. */
export function carFor(kind, T, tune = {}, S = null) {
  const c = { ...CARS[kind] }, k = cleanTune(kind, tune), V = T.V; c.bal = c.even; c.traction = 1; c.cool = 1; c.lockOn = 0.35; c.lockOff = 0.2; c.air = V.air ?? 1;
  if (kind === 'stock') {
    // Three rules packages: tapered engine and big spoiler for the superspeedways, 670 horsepower for the intermediates, 750 for short tracks and road courses.
    if (V.type === 'super') Object.assign(c, { power: 510 * HP, cda: 1.0, cla: 2.75 }); else if (V.type === 'short' || V.type === 'road' || T.len < 2414) Object.assign(c, { power: 750 * HP, cda: 1.0, cla: 2.1 });
    c.bal += -0.022 * k.wedge + 0.022 * k.bar - 0.012 * k.springs + 0.01 * k.rears; c.traction += -0.012 * k.rears; c.aeroFront += 0.006 * k.tape; c.cda *= 1 - 0.018 * k.tape; c.cool -= 0.22 * k.tape; c.rack = 1 + 0.25 * k.steer; c.turnIn = -0.25 * k.springs;
    if (T.oval) Object.assign(c, { lean: 0.018, stagger: 0.006, cross: 0.012 + 0.03 * k.wedge }); else c.cross = 0;
  } else {
    c.cla *= 1 + 0.14 * k.rear + 0.05 * k.front - 0.035 * k.ride; c.cda *= 1 + 0.13 * k.rear + 0.03 * k.front; c.aeroFront += 0.02 * k.front - 0.022 * k.rear; c.bal += -0.012 * k.arbf + 0.012 * k.arbr; c.lockOn = 0.4 + 0.3 * k.diffOn; c.lockOff = 0.25 + 0.2 * k.diffOff; c.bounce = Math.max(0, -k.ride) * 0.5; c.turnIn = -0.25 * k.arbf;
    const long = V.id; void long; const fast = clamp((straightOf(T) - 700) / 700, -0.5, 1); c.cla *= 1 - 0.16 * fast; c.cda *= 1 - 0.13 * fast;   // the engineer has already fitted the right wings for this place
  }
  c.mu *= 1 - 0.014 * k.press - 0.02 * k.press * k.press + 0.01 * k.camber - 0.012 * k.camber * k.camber; c.wearLife *= 1 - 0.18 * k.press + 0.12 * Math.max(0, k.camber); c.heatIn = 1 - 0.14 * k.press + 0.08 * k.camber; c.bias += 0.035 * k.bias; c.gearing = 1 + 0.09 * k.gear;
  if (S) { const s = (v) => clamp((v ?? 1) - 1, -0.3, 0.6); c.power *= 1 + 0.02 * s(S.accel); c.cda *= 1 - 0.02 * s(S.speed); c.mu *= 1 + 0.015 * s(S.grip); c.brake *= 1 + 0.03 * s(S.stop); }
  c.a = c.base * c.rear; c.b = c.base * (1 - c.rear); c.peak = c.power / ((c.red * 0.86 * Math.PI) / 30) / c.torque(0.86); c.B = Math.tan(Math.PI / (2 * c.C));
  c.final = finalFor(c, T); return c;
}
export const DRIVING = { sport: ['Balanced', 'The real car, with anti-lock brakes and a hand that catches it before it spins'], arcade: ['Arcade', 'Much more grip, and the car catches itself. For the computers too'], real: ['Realistic', 'As in the real car: brake early, and mind the gas out of corners'] };
/** The same car for arcade driving: far more grip, most of all at the back, brakes to match, and it is held straight when it starts to slide. A bird's own upgrades count for more here. */
export function eased(c, S = null) { const g = c.kind === 'grand', up = (v) => clamp((v ?? 1) - 1, 0, 0.6); if (S) { c.power *= 1 + 0.05 * up(S.accel); c.cda *= 1 - 0.05 * up(S.speed); } return Object.assign(c, { arcade: true, mu: c.mu * (g ? 1.3 : 1.42), traction: c.traction * 1.12, wearLife: c.wearLife * 0.55, loadLoss: c.loadLoss * 0.7, brake: c.brake * 1.3 }); }
/** The real car, never left alone: it slides, but it does not come round. */
export const caught = (c) => Object.assign(c, { caught: true });
/** The longest run without a real corner, in metres. */
function straightOf(T) { if (T.longest) return T.longest; let run = 0, best = 0; for (let i = 0; i < T.n * 2; i++) { if (Math.abs(T.K[i % T.n]) < 1 / 420) { run += T.ds; best = Math.max(best, run); } else run = 0; } return (T.longest = Math.min(best, T.len)); }
/** Top gear just reaches the red line at the end of the longest straight. */
function finalFor(c, T) {
  const top = topSpeed(c), run = straightOf(T), oval = T.oval, reach = c.kind === 'grand' ? clamp(62 + Math.sqrt(run) * 0.95, 74, 97) : Math.min(top * (T.V.type === 'super' ? 1.08 : 1.02), oval ? 27 + Math.sqrt(run + T.len * 0.12) * 2.35 : 74);
  return ((c.red * 0.985 * Math.PI) / 30) * c.radius / reach / c.gears.at(-1) * c.gearing;
}
export function topSpeed(c) { let v = 60; for (let i = 0; i < 30; i++) { const drag = 0.6 * c.air * c.cda * v * v + c.roll * (c.mass + 150) * 9.81; v += (c.power * 0.93 - drag * v) / (0.6 * c.air * c.cda * 3 * v * v + 2000) * 0.8; } return v; }
