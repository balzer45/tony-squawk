// The big things that stand just outside each Beak Ops map: chimneys, crane legs, a pair of shoes. In a match nobody can reach them. On the battle royale's island you can walk up to them,
// so there they have to be solid. This one list says where they stand and how thick they are; opsScenery.js paints them from it and isle.js builds the walls from it. No rendering here.
//   at(x, z, ...boxes): x and z from the middle of the map, each box [dx, dz, hx, hz, top, underside].
const at = (x, z, ...boxes) => ({ x, z, boxes }), PI2 = Math.PI * 2, two = (f) => [-1, 1].map(f);
/** A pane of the cathedral's stained glass is as wide as one window of its painting. */
export const PANE = 8.4;

const LIST = {
  motel: (X, Z) => [...[[-X - 8, -30], [-X - 9, 6], [-X - 7, 34], [X + 6, -34], [X + 7, -4], [X + 6, 30], [-14, Z + 8], [12, Z + 9], [-10, -Z - 9], [16, -Z - 8]].map(([x, z]) => at(x, z, [0, 0, 0.62, 0.62, 9])), ...two((k) => at(k * 12, k * (Z + 14), [0, 0, 0.8, 0.8, 24], [0, 0, 8.8, 0.5, 27.8, 20.2]))],
  docks: (X) => two((k) => two((q) => at(k * (X + 5), q * 7, [0, 0, 0.8, 0.8, 30]))).flat(),
  trenches: (X, Z) => Array.from({ length: 26 }, (_, i) => { const a = (i / 26) * PI2; return at(Math.cos(a) * (X + 12 + (i % 3) * 7), Math.sin(a) * (Z + 12 + (i % 4) * 6), [0, 0, 0.5, 0.5, 7 + (i % 5) * 1.6]); }),
  disco: (X, Z) => two((k) => [-20, 0, 20].map((x) => at(x, k * (Z + 6), [0, 0, 4.5, 2.9, 16]))).flat(),
  moon: (X) => [[X + 16, -18, 1], [-X - 18, 24, 0.8]].map(([x, z, k]) => at(x, z, [0, 0, 3.3 * k, 3.3 * k, 24 * k], [0, 0, 0.3 * k, 6.4 * k, 9 * k], [0, 0, 6.4 * k, 0.3 * k, 9 * k])),
  // The glass stands in panes with open arches between them, each one between two ribs of the roof.
  cathedral: (X, Z) => [...two((k) => [-43.2, -31.25, -14.25, 0, 14.25, 31.25, 43.2].map((z) => at(k * (X + 0.4), z, [0, 0, 0.4, PANE / 2, 17]))).flat(), ...two((k) => [-25.2, -10, 10, 25.2].map((x) => at(x, k * (Z + 0.4), [0, 0, PANE / 2, 0.4, 17]))).flat()],
  foundry: (X, Z) => [...[[-X - 16, -26], [X + 17, 28], [-X - 20, 20], [X + 19, -14], [8, Z + 20], [-10, -Z - 20]].map(([x, z]) => at(x, z, [0, 0, 4.4, 4.4, 44])), ...two((k) => at(k * (X + 7), -k * 4, [0, -6, 0.6, 0.6, 26], [0, 6, 0.6, 0.6, 26], [0, 0, 0.8, 6.8, 26.8, 25.2]))],
  mangrove: (X, Z) => Array.from({ length: 18 }, (_, i) => { const a = (i / 18) * PI2; return at(Math.cos(a) * (X + 13 + (i % 3) * 6), Math.sin(a) * (Z + 12 + (i % 2) * 8), [0, 0, 1.75, 1.75, 22 + (i % 4) * 5]); }),
  railyard: (X, Z) => [...two((k) => at(k * (X + 5), 0, [0, 0, 5, 7.5, 12.5])), ...Array.from({ length: 9 }, (_, i) => two((k) => at((i - 4) * 26, k * (Z + 26), [0, 0, 10, 7, 16 + ((i * 7) % 5) * 6]))).flat()],
  icefort: (X, Z) => [[-X - 14, 0, 1, 1], [X + 14, 0, 1, 1], [16, Z + 16, 0.9, 0], [-16, -Z - 16, 0.9, 0]].map(([x, z, k, side]) => at(x, z, [0, 0, 6.4 * k, 6.4 * k, 4.2 * k], [0, 0, (side ? 7.6 : 5.8) * k, (side ? 5.8 : 7.6) * k, 13.6 * k])),
  shoebox: (X, Z) => [...two((k) => at(k * (X + 13), 0, [0, 0, 7.5, 18, 2.4], [0, 4 * k, 7.5, 15.5, 7.5], [0, 4 * k, 5, 10, 10], [0, -9 * k, 6.4, 6.4, 16], [0, 16 * k, 5.6, 5.8, 8])), at(0, -Z - 24, [0, -4, 4, 4, 17], [0, 0, 8, 8, 31, 17])],
};
/** Everything that stands round a map of half size X by Z, in the order the painter counts them. */
export const landmarks = (map, X, Z) => LIST[map]?.(X, Z) ?? [];
