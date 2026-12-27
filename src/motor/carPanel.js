// Your car from above, for the corner of the screen: every part that can break, in the color of how bad it is, and by name with a number. The tires stand where they are on the car.
const { max, min, round, abs } = Math, clamp = (v, a, b) => max(a, min(b, v));
export const WHOLE = '#4fe07f', LIGHT = '#e8e04a', WORSE = '#ff9a3c', BROKEN = '#ff4a4a';
/** A color for the damage of one part, 0 to 1. */
export const hurtColor = (d) => (d < 0.04 ? WHOLE : d < 0.25 ? LIGHT : d < 0.55 ? WORSE : BROKEN);
/** Every part of a car that can be damaged: [key, name, damage 0 to 1]. */
export function partsOf(b, grand) {
  const d = b.dent ?? [], at = (i) => clamp(d[i] ?? 0, 0, 1);
  return [['front', grand ? 'Front wing' : 'Nose', at(0)], ['rear', grand ? 'Rear wing' : 'Tail', at(1)], ['left', 'Left side', at(2)], ['right', 'Right side', at(3)], ['engine', 'Engine', b.dead ? 1 : at(4)], ['steer', 'Steering', clamp(abs(b.bent ?? 0), 0, 1)]];
}
export const hurtWord = (d) => (d < 0.04 ? 'OK' : d >= 0.995 ? 'Broken' : `${round(d * 100)}%`);

// Shapes in a box 100 wide and 150 high, the front at the top. Every part is a list of points.
const GRAND = {
  front: [[22, 8], [78, 8], [80, 20], [62, 18], [57, 24], [43, 24], [38, 18], [20, 20]], nose: [[45, 24], [55, 24], [59, 56], [41, 56]], left: [[40, 58], [40, 106], [31, 102], [26, 88], [27, 68], [33, 60]], right: [[60, 58], [60, 106], [69, 102], [74, 88], [73, 68], [67, 60]],
  engine: [[43, 80], [57, 80], [55, 124], [45, 124]], seat: [[43, 58], [57, 58], [57, 78], [43, 78]], rear: [[28, 130], [72, 130], [72, 142], [28, 142]], steer: [[28, 38], [72, 38], [72, 42], [28, 42]], wheels: [[13, 28], [73, 28], [11, 106], [73, 106]], tire: [[14, 24], [16, 28]],
};
const STOCK = {
  front: [[33, 8], [67, 8], [75, 14], [76, 30], [24, 30], [25, 14]], nose: [], left: [[24, 32], [35, 32], [35, 120], [24, 120]], right: [[65, 32], [76, 32], [76, 120], [65, 120]],
  engine: [[38, 34], [62, 34], [62, 54], [38, 54]], seat: [[39, 64], [61, 64], [63, 104], [37, 104]], rear: [[24, 122], [76, 122], [75, 138], [68, 143], [32, 143], [25, 138]], steer: [[35, 57], [65, 57], [65, 61], [35, 61]], wheels: [[9, 32], [79, 32], [9, 96], [79, 96]], tire: [[12, 26], [12, 26]],
};
/** g: a 2D context. x, y: the top left corner. h: how high. tire(i): [color, share left 0 to 1, word, bad]. ink: the color of what cannot break. */
export function drawCar(g, x, y, h, b, grand, { tire, ink = '#3a3048' }) {
  const C = grand ? GRAND : STOCK, q = h / 150, P = Object.fromEntries(partsOf(b, grand).map(([k, , d]) => [k, d]));
  const shape = (L, col) => { if (!L.length) return; g.fillStyle = col; g.beginPath(); L.forEach(([a, c], i) => (i ? g.lineTo(x + a * q, y + c * q) : g.moveTo(x + a * q, y + c * q))); g.closePath(); g.fill(); };
  shape(C.steer, hurtColor(P.steer)); shape(C.nose, ink); shape(C.seat, ink); for (const k of ['left', 'right', 'engine', 'front', 'rear']) shape(C[k], hurtColor(P[k]));
  C.wheels.forEach(([a, c], i) => { const [w, l] = C.tire[i > 1 ? 1 : 0], [col, left, bad] = tire(i); g.fillStyle = ink; g.fillRect(x + a * q, y + c * q, w * q, l * q); g.fillStyle = col; g.fillRect(x + a * q, y + (c + l * (1 - left)) * q, w * q, l * left * q); if (bad) { g.strokeStyle = BROKEN; g.lineWidth = max(1.5, 2.5 * q); g.beginPath(); g.moveTo(x + (a - 1) * q, y + (c - 1) * q); g.lineTo(x + (a + w + 1) * q, y + (c + l + 1) * q); g.moveTo(x + (a + w + 1) * q, y + (c - 1) * q); g.lineTo(x + (a - 1) * q, y + (c + l + 1) * q); g.stroke(); } });
  return C.wheels.map(([a, c], i) => { const [w, l] = C.tire[i > 1 ? 1 : 0]; return [x + (a + w / 2) * q, y + (c + l) * q]; });
}
