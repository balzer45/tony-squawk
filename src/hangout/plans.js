// The floor plan of each hangout: where you come in, where the shops, the race board, the court and the arcade stand, and how the districts lie. No two are alike. Plain data and arithmetic, the same on every computer.
//   tune and wear: [x, z, half width, half depth (0 = round), height, turn]; the front looks where turn points (0 = +z), and the keeper stands before it. board: [x, z, turn]. cabs: where cabinet i of n stands, [x, z, turn]. court: the half court; null where there is none, as only one hangout has it.
const TAU = Math.PI * 2, H = Math.PI / 2, PI = Math.PI;
/** On a circle round x, z; inward: which way they look. */
const ring = (x, z, r, a0, a1, inward = true) => (i, n) => { const a = a0 + ((a1 - a0) * (i + 0.5)) / n; return [x + Math.sin(a) * r, z + Math.cos(a) * r, inward ? a + PI : a]; };
export const PLANS = {
  // a clearing among the reeds
  pond: { start: [0, -38], tune: [-22, -7, 3.4, 1.8, 3.6, 0], wear: [21, -8.5, 2.6, 1.6, 3.4, 0], board: [0, -12.8, 0], court: null, cabs: ring(-13, -25, 7.2, -0.7, 2.5), lamps: [[-6, -34], [6, -17], [27, 3], [-29, 3]], seats: [[-8, -9.6], [8, -9.6]], boxes: [], pal: [3.4, -23] },
  // the works yard: everything along one pipeline
  marsh: { start: [2, -39], tune: [-22.5, -6, 4, 4, 4.4, H], wear: [18, -15.6, 5, 1.7, 3.3, 0], board: [1, -12.6, 0], court: null, cabs: (i, n) => [9 + i * 2.5, -24.5, PI], lamps: [[-4, -21], [28.6, -6], [0, 33], [6.5, -34]], seats: [[5, -7.4]], boxes: [[-28, 4.6, 1.3, 1.4], [-28, 7.8, 1.3, 2.9], [-10.5, 8.5, 1.1, 1.3], [24.6, -16, 1.1, 1.5]], pal: [3.4, -29] },
  // a studio street with the race board at the end of it
  lagoon: { start: [0, -40], tune: [23.4, -9, 3.6, 3.8, 4.2, -H], wear: [-23.4, -9, 2.8, 4.4, 3.3, H], board: [0, -12.8, 0], court: null, cabs: (i, n) => { const m = Math.ceil(n / 2), s = i < m ? 1 : -1; return [s * 6.4, -33.4 + (i % m) * 2.6, -s * H]; }, lamps: [[-8.4, -36], [8.4, -36], [28, 5], [0, 24]], seats: [[-12, -7], [12, -7]], boxes: [[-23.4, -15.2, 1.1, 1.5], [-24.4, 5, 1.2, 1.4], [-27, 6.8, 1.2, 2.9], [4, 1, 1.1, 1.2]], pal: [0, -22] },
  // a round square with a ring of globes and the board in the middle of it
  world: { start: [0, -43.4], tune: [-24, -10, 3.6, 3.8, 4.2, H], wear: [24, -10, 3.2, 0, 5, -H], board: [0, -25, 0], court: null, cabs: (i, n) => { const m = Math.ceil(n / 2), s = i < m ? 1 : -1, a = PI - s * (0.42 + ((i % m) / (m - 1)) * 2.3); return [Math.sin(a) * 10.6, -25 + Math.cos(a) * 10.6, a + PI]; }, lamps: [[-14, -36], [-14, -14], [28.5, 0], [-29.6, 2]], seats: [[-7, -9.6], [7, -9.6]], boxes: [], pal: [3.4, -20] },
  // two crescents of crystals, open to the summit
  apex: { start: [3, -39], tune: [23, -8, 2.2, 3.8, 3.4, -H], wear: [-22, -8, 3, 0, 3.8, H], board: [0, -12.4, 0], court: [-15.6, -30], cabs: (i, n) => { const near = i < 8; return ring(13, -27, near ? 6.6 : 11.4, near ? -1.5 : -1.36, near ? 1.5 : 1.42)(near ? i : i - 8, near ? 8 : n - 8); }, lamps: [[28.5, 2], [-30, -1], [-5, -21], [1.4, -16.6]], seats: [], boxes: [], pal: [3.4, -31] },
  // the strip: a wall of lights along the road
  motel: { start: [9, -38], tune: [-23.4, -7, 3.6, 3.6, 4.2, H], wear: [22.6, -8, 2.2, 3.2, 3.6, -H], board: [0, -12, 0], court: [-13, -31], cabs: (i, n) => { const m = Math.ceil(n / 2), s = i < m ? 1 : -1; return [s * (3.6 + (i % m) * 2.2), -20.6, PI]; }, lamps: [[-26.6, -20], [30.4, -13], [28, 23], [-31, 2]], seats: [[1.2, 15], [1.2, 10.6]], boxes: [], pal: [3.4, -27] },
  // a field camp in rank and file
  front: { start: [-1, -39], tune: [23, -8, 3.8, 3.4, 4, -H], wear: [-22.6, -8, 3, 2.8, 3.2, H], board: [0, -12.8, 0], court: [-16, -30], cabs: (i, n) => [8 + (i % 5) * 2.8, -36 + Math.floor(i / 5) * 5, PI], lamps: [[-5.6, -21], [4, -21], [-28, 10], [29.6, -1.6]], seats: [[-7, -9]], boxes: [[-23, -13.6, 1.1, 1.4], [-13.4, -2, 0.9, 1.4]], pal: [2.4, -26] },
  // the cage in the middle, and four towers of screens about it
  city: { start: [0, -42.6], tune: [-23.6, -8, 3.6, 3.6, 4.6, H], wear: [23, -8, 3, 0, 5.2, -H], board: [0, -11.4, 0], court: [0, -26.6], cabs: (i, n) => { const [x, z] = [[-14, -35], [14, -35], [-14, -20.6], [14, -20.6]][Math.floor(i / 6)], a = ((i % 6) / 6) * TAU + 0.3; return [x + Math.sin(a) * 2.8, z + Math.cos(a) * 2.8, a]; }, lamps: [[-24, -24], [24, -24], [29, -1], [-30, 1]], seats: [], boxes: [], pal: [-9, -27.6] },
  // the quay: one long curve above the water
  light: { start: [-2, -38], tune: [23, -8, 3.6, 3.8, 5, -H], wear: [-22.6, -7, 3, 3, 6, H], board: [0, -12.4, 0], court: [15, -30], cabs: (i, n) => ring(0, 0, 33.5, 3.42, 4.86)(i, n), lamps: [[5.4, -22], [28.6, 3], [-8, -20], [-31.5, 9]], seats: [[-5.6, -8.6], [5.6, -8.6]], boxes: [[-7, 5, 1.1, 1.2], [23, -14.4, 1.1, 1.2]], pal: [-9, -26] },
  // you arrive in the middle of a great compass
  edge: { start: [0, -28.6], tune: [-22.6, -7, 3.4, 2, 3.8, 0], wear: [22.6, -8, 3, 2, 4, -H], board: [0, -9.6, 0], court: [24.6, -26], cabs: (i, n) => { const q = Math.floor(i / 6), a = q * H + 0.28 + ((i % 6) / 5) * (H - 0.56); return [Math.sin(a) * 13.4, -28 + Math.cos(a) * 13.4, a + PI]; }, lamps: [[-17, -16], [15.6, -13.4], [-19, -38], [27.6, 9]], seats: [], boxes: [], pal: [3.4, -22] },
};
/** Where the districts stand. n: as many as this hangout has. */
const at = (a, d) => [Math.sin(a) * d, Math.cos(a) * d];
export const SITES = {
  pond: (n) => Array.from({ length: n }, (_, i) => at(0.45 + (i / n) * TAU, 62 + (i % 2) * 2)),
  marsh: (n) => Array.from({ length: n }, (_, i) => at(-2.55 + (i / (n - 1)) * 5.1, 64 + Math.abs(i - 3) * 3.4)),
  lagoon: () => [[66, -45], [65, -12], [65, 21], [58, 54], [0, 70], [-58, 54], [-65, 21], [-65, -12], [-66, -45]],
  world: (n) => Array.from({ length: n }, (_, i) => (i < 6 ? at((i / 6) * TAU, 64) : at(((i - 6) / 4) * TAU + 0.52, 99))),
  apex: (n) => Array.from({ length: n }, (_, i) => at(0.3 + i * 0.86, 63 + i * 4.8)),
  motel: () => [66, -66].flatMap((z) => [[-90, z], [-54, z], [-18, z], [18, z], [54, z], [90, z]]),
  front: () => [[50, 50], [50, -50], [-50, -50], [-50, 50], [100, 0], [-100, 0], [100, 50], [100, -50], [-100, -50], [-100, 50], [50, 100], [50, -100], [-50, -100], [-50, 100], [0, 100]],
  city: (n) => { const L = []; for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) { const x = (i + (j & 1 ? 0.5 : 0)) * 50, z = j * 50, d = Math.hypot(x, z); if (d > 62 && d < 146) L.push([x, z, d]); } return L.sort((a, b) => a[2] - b[2] || a[0] - b[0] || a[1] - b[1]).slice(0, n).map(([x, z]) => [x, z]); },
  light: () => [...[5, 7, 9].flatMap((k, j) => Array.from({ length: k }, (_, i) => at(-2.05 + (i / (k - 1)) * 4.1, [64, 109, 156][j])))],
};
/** How the shared ideas (a tower, a maze, stepping stones...) are built here. steps and tall: how far up a tower goes, more in every hangout. */
export const BUILD = {
  pond: { flip: 1, steps: 6, turn: 0.9, far: 5.2, cells: 4, weave: [6.4, 5.2, 3.4], pads: 'ring', beds: 'ring' },
  marsh: { flip: -1, steps: 7, turn: -0.82, far: 5.6, cells: 4, weave: [4.6, 9, 2.6], pads: 'row', beds: 'dice' },
  lagoon: { flip: 1, steps: 8, turn: 0, far: 5, cells: 5, weave: [7.4, 3.3, 4.2], pads: 'vee', beds: 'line' },
  world: { flip: -1, steps: 9, turn: 0.74, far: 6.1, cells: 5, weave: [6, 7.4, 2], pads: 'arc', beds: 'ring' },
  apex: { flip: 1, steps: 10, turn: -1.02, far: 4.9, cells: 5, weave: [7, 6.3, 6.4], pads: 'star', beds: 'coil' },
  motel: { flip: -1, steps: 11, turn: 0.64, far: 6.6, cells: 5, weave: [3, 12, 3], pads: 'row', beds: 'dice' },
  front: { flip: 1, steps: 12, turn: -0.7, far: 6.2, cells: 5, weave: [5.4, 3, 1.6], pads: 'ring', beds: 'line' },
  city: { flip: -1, steps: 13, turn: 0, far: 5, cells: 6, weave: [6.8, 4.2, 7], pads: 'keys', beds: 'coil' },
  light: { flip: 1, steps: 14, turn: 0.86, far: 5.6, cells: 6, weave: [7.6, 6, 2.4], pads: 'arc', beds: 'ring' },
  edge: { flip: -1, steps: 14, turn: -0.92, far: 5.4, cells: 6, weave: [6.6, 8, 5], pads: 'star', beds: 'coil' },
};
/** The six pads of the song, as this place lays them. */
export const PADS = {
  ring: (i) => at(i * 1.0472, 5.4), row: (i) => [(i - 2.5) * 3, i % 2 ? 2.4 : -2.4], keys: (i) => [(i - 2.5) * 2.8, 3], vee: (i) => [(i - 2.5) * 2.7, 5 - Math.abs(i - 2.5) * 3.2], arc: (i) => at(-1.5 + i * 0.6, 6.2), star: (i) => at(i * 1.0472, i % 2 ? 3.4 : 6.6),
};
/** Where the five springs stand. */
export const BEDS = {
  ring: (i) => at(i * 1.2566, 6.4), dice: (i) => [[-6, -5], [6, -5], [0, 6.6], [-6, 5.4], [6, 5.4]][i], line: (i) => [(i - 2) * 4.4, i % 2 ? 4.8 : -4.8], coil: (i) => at(i * 1.5, 5 + i * 1.05),
};
/** The houses of a village: [x, z, half width, half depth (0 = round), height]. The first is the one with crates beside it. */
export const HOUSES = {
  lagoon: [[-9, -5, 2.5, 1.2, 3.9], [0, 9, 3.4, 1.4, 6], [9, -5, 2.5, 1.2, 7], [-9, 6, 2.4, 1.2, 6.4], [9, 6, 2.4, 1.2, 5]],
  world: [[-9.6, -3, 2.7, 2.6, 4], [-6.6, 7, 2.6, 2.4, 5], [0.6, 10, 2.8, 2.3, 6], [7.6, 6.6, 2.6, 2.4, 5], [9.8, -3, 2.6, 2.6, 4.6]],
  apex: [[-8.6, -3, 2.6, 0, 3.8], [-5, 6.6, 3.2, 0, 5], [4, 8, 2.4, 0, 4.4], [9, 1, 3, 0, 5.6], [5, -7, 1.9, 0, 3.6]],
  motel: [[-9.6, -5.4, 2, 2.4, 4], [-4.6, 7, 2, 2.4, 5.4], [0, 7, 2, 2.4, 6.4], [4.6, 7, 2, 2.4, 5], [9.6, -5.4, 2, 2.4, 5.8], [9.6, 7, 2, 2.4, 4.4]],
  front: [[-9, -3, 2.4, 3.6, 4], [0, 9.4, 5, 2.1, 5.4], [9, -1, 2.4, 4.6, 5]],
  city: [[-8, -7, 2.6, 2.6, 4], [-8, 6, 2.8, 2.8, 9], [3, 8.6, 2.6, 2.4, 13], [9.4, 1, 2.4, 2.8, 7], [6, -8, 2.2, 2, 5]],
  light: [[-10.4, -4, 1.9, 2.4, 4], [-8, 5.4, 1.8, 2.3, 5], [-3.6, 8.6, 1.8, 2.3, 6], [1, 9.6, 1.8, 2.3, 7], [5.6, 8.2, 1.8, 2.3, 6.2], [10, 3.4, 1.8, 2.3, 5]],
  edge: [[-9, -7, 2.2, 0, 4], [-9, 7, 2.4, 0, 7], [9, 7, 2.4, 0, 8], [9, -7, 2.2, 0, 6], [0, 8.6, 4, 2, 5.4]],
};
export { TAU, at };
