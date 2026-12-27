// Every number that shapes how a flamingo handles. Units: metres, seconds, radians.
export const BASE = Object.freeze({
  // Legs & Tendons (engine)
  vMax: 48,                 // sprint speed on asphalt, about 107 mph
  accelMul: 1,
  gearTop: [0.18, 0.36, 0.56, 0.78, 1.0],  // top of each gear as a fraction of vMax
  gearAccel: [23, 19, 15, 11, 7.5],         // peak drive acceleration per gear
  shiftTime: 0.12,
  roll: 0.02,               // linear drag, 1/s
  coast: 2.0,               // engine braking when the throttle is released
  reverseMax: 9,
  // Webbed Feet (tyres)
  grip: 27,                 // peak lateral acceleration on asphalt
  magicB: 8, magicC: 1.5,   // simplified Pacejka curve; peak near 12 degrees of slip
  yawRate: 10,              // how quickly yaw follows the stick
  minRadius: 6,
  slideRetain: 0.85,        // share of slide energy turned back into forward speed
  offroad: 1,               // divides off-road drag
  // Drift
  driftGrip: 38,            // lateral acceleration at the tightest drift line
  driftWide: 0.25,          // share of driftGrip at the widest line
  driftYawMax: 1.7,
  driftMinSpeed: 14,
  driftChargeRate: 1,
  driftTiers: [0.9, 2.1, 3.6],
  driftScrub: [1.0, 3.2],   // speed lost per second, wide to tight
  hopVel: 2.4,
  // Wings (aerodynamics)
  brake: 24,
  wingDrag: 0.006,          // air-brake, multiplied by v squared
  downforce: 0,             // extra grip per (v / vMax) squared
  gravity: 22, glideGravity: 14,
  airTurn: 0.55,            // how fast the path bends to the stick in the air, rad/s; big flights answer four times as quickly, and the nose follows its root
  airReach: 3,              // on a big flight: metres to the side it heads for, twelve metres on, at full stick; up and down it is two and a half times as much
  // Diet / Lungs (nitro)
  tankMax: 1, nitroBurn: 0.34, nitroMul: 1.27, boostMul: 1,
  // Knees & Ankles (suspension)
  roughness: 1,             // multiplies surface bumpiness
  landingLoss: 1,           // multiplies speed lost on heavy landings
  // Drafting
  draftTime: 1.5, draftMin: 2.5, draftMax: 16, draftWidth: 2.2, draftDrag: 0.62,
});

/** Mini-turbo bursts, indexed by tier 1..3. */
export const BURSTS = [
  null,
  { name: 'Mini-Dash', time: 0.7, mul: 1.12, tank: 0.08 },
  { name: 'Turbo-Squawk', time: 1.3, mul: 1.20, tank: 0.18 },
  { name: 'Super-Flamingo Surge', time: 2.1, mul: 1.30, tank: 0.32 },
];
export const SLINGSHOT = { name: 'Slingshot', time: 1.0, mul: 1.17, tank: 0.05 };

export const LAUNCH = { name: 'Launch', time: 1.5, mul: 1.16, tank: 0.04 };
export const PAD = { name: 'Boost pad', time: 0.9, mul: 1.2, tank: 0.04 };

/** grip/drift multiply lateral force; drag is linear (1/s); rough drives rumble and bump loss. */
export const SURFACES = Object.freeze({
  asphalt:   { grip: 1.00, drift: 1.00, drag: 0.000, rough: 0.00, color: 0x59606e, dust: 0xb8b8c0 },
  sand:      { grip: 0.80, drift: 1.12, drag: 0.012, rough: 0.12, color: 0xc9a765, dust: 0xe0c48a },
  lagoon:    { grip: 0.88, drift: 0.95, drag: 0.050, rough: 0.05, color: 0x2fa6c4, dust: 0xbff0ff, boostImmune: true },
  boardwalk: { grip: 0.95, drift: 0.95, drag: 0.006, rough: 0.35, color: 0x9b6b43, dust: 0xc7a07a },
  ice:       { grip: 0.38, drift: 0.72, drag: 0.000, rough: 0.02, color: 0xbfe6f5, dust: 0xffffff },
  snow:      { grip: 0.55, drift: 0.72, drag: 0.240, rough: 0.35, color: 0xeaf2ff, dust: 0xffffff, offroad: true },
  ash:       { grip: 0.82, drift: 1.16, drag: 0.014, rough: 0.14, color: 0x5a5256, dust: 0x9c8f94 },
  lava:      { grip: 0.84, drift: 0.90, drag: 0.110, rough: 0.50, color: 0xff5a14, dust: 0xffa51f, boostImmune: true },   // boost across it and it cannot slow you
  mud:       { grip: 0.62, drift: 0.70, drag: 0.260, rough: 0.60, color: 0x5d4a33, dust: 0x6b5234, offroad: true },
});

/** mods: { stat: { mul?, add? } }, the shape used by data/upgrades.json. */
export function buildTuning(mods = {}) {
  const t = { ...BASE };
  for (const [k, m] of Object.entries(mods)) {
    if (!(k in t) || typeof t[k] !== 'number') throw new Error(`Unknown tuning stat: ${k}`);
    t[k] = t[k] * (m.mul ?? 1) + (m.add ?? 0);
  }
  // Solve quadratic drag so full throttle in 5th settles exactly at vMax.
  t.dragK = (t.gearAccel[4] * t.accelMul * 0.7 - t.roll * t.vMax) / (t.vMax * t.vMax);
  return t;
}
