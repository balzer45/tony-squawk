// Ten different films for a bird that arrives at the castle, one of them by chance. Here: what they are called, which one comes, where the camera stands and how the bird behaves. What there is to see is built in castleShows.js.
import { clamp, lerp } from '../core/math.js';
/** Where the bird stands while everybody watches: out in front of the gate, clear of the others. */
export const STAGE = [0, -6.6];
const ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
/** A shot: [until which part of the film, camera from, to, looks from, to, angle]. x is mirrored now and then. */
const FACE = [1, [2.3, 2.7, -14.2], [1, 2.9, -13.4], [0, 3, -5], [0, 3.1, -5], 48], WIDE = (until, high = 4.6, fov = 58) => [until, [6.4, 5.4, -15.8], [2.6, 6.8, -15.6], [0, high, -1], [0, high + 0.4, -1], fov];
export const SHOWS = [
  { id: 'fireworks', words: 'The castle lights up the night', shots: [WIDE(0.7, 7, 64), FACE] },
  { id: 'carpet', words: 'The gates open, and out rolls the red carpet', shots: [[0.4, [4.2, 4.6, -11.6], [2.6, 4.2, -12.2], [0, 1.4, -3.4], [0, 1.6, -4.6], 48], [0.7, [-7, 6.6, -15], [-3, 5.4, -15.4], [0, 2.6, -4], [0, 3, -4], 52], FACE] },
  { id: 'dragon', words: 'The castle dragon only breathes confetti', shots: [WIDE(0.72, 5.6, 62), [1, [2.6, 3.4, -15.4], [1.4, 3.5, -14.8], [0, 4.6, -5], [0, 4.6, -5], 54]] },
  { id: 'popup', words: 'The whole castle unfolds like a pop-up book', shots: [[0.68, [5, 4.4, -15.6], [-1.5, 6.4, -15.6], [0, 2.6, -1], [0, 4.6, -1], 56], FACE] },
  { id: 'giant', words: 'Somebody very big wants to say hello', shots: [WIDE(0.62, 6.6, 66), [1, [2, 2.7, -14.8], [0.6, 2.9, -14.4], [0, 5.4, -3], [0, 5.8, -3], 64]] },
  { id: 'lanterns', words: 'A hundred lanterns, one for every wish', shots: [[0.45, [-1.6, 3.4, -12], [0.4, 3.8, -13], [0, 3.4, -5], [0, 4.6, -4], 50], WIDE(0.78, 6.4, 64), FACE] },
  { id: 'balloons', words: 'Up, up and away, for a look at the whole kingdom', shots: [[0.24, [2.6, 3, -14.4], [2, 3.2, -14.2], [0, 3.4, -6.6], [0, 4, -6.6], 50], [0.8, [6.6, 6.4, -15.8], [2.4, 8.6, -15.8], [0, 5.6, -4], [0, 7.2, -4], 62], FACE] },
  { id: 'fountains', words: 'The fountains dance for the guest of honor', shots: [WIDE(0.72, 4.2, 58), FACE] },
  { id: 'rainbow', words: 'A rainbow, straight over the rooftops', shots: [WIDE(0.72, 6, 66), [1, [2, 2.7, -15.2], [0.8, 2.9, -14.8], [0, 5, -4], [0, 5.2, -4], 60]] },
  { id: 'crown', words: 'Even the castle puts on its crown today', shots: [[0.3, [3, 8, -15.4], [2.4, 8.4, -15.4], [0, 13, 0], [0, 10, 0], 60], [0.72, [4.4, 7.8, -14.6], [1.6, 7.2, -14.8], [0, 7.4, 0], [0, 6.4, 0], 54], FACE] },
];
/** The number of the next film: a shuffled pack, so that all ten come before one comes again, and never the same twice in a row. */
export function dealShow(s) {
  if (!s.shows?.length) { const L = SHOWS.map((_, i) => i); for (let i = L.length - 1; i > 0; i--) { const j = s.rng.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } if (L.at(-1) === s.shown) L.unshift(L.pop()); s.shows = L; } return (s.shown = s.shows.pop());
}
/** The camera, k from 0 to 1 through the film, d is the side it comes from. */
export function showShot(n, k, d = 1) {
  const L = SHOWS[n].shots; let from = 0, i = 0; while (i < L.length - 1 && k >= L[i][0]) from = L[i++][0]; const [to, p0, p1, l0, l1, fov] = L[i], u = ease((k - from) / (to - from)), at = (a, b) => [lerp(a[0], b[0], u) * d, lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; return { p: at(p0, p1), l: at(l0, l1), fov, cut: (k - from) / (to - from) < 0.03 };
}
/** From when on the bird turns round to everybody and celebrates. */
export const TURN = 0.66;
/** How high the balloons have carried it. */
export const lift = (n, k) => (SHOWS[n].id === 'balloons' ? 5.2 * ease((k - 0.16) / 0.3) * (1 - ease((k - 0.62) / 0.18)) : 0);
/** Which way it looks: at the castle first, then at us. Under the balloons it goes round once. */
export const facingOf = (n, k) => (SHOWS[n].id === 'balloons' ? Math.PI * (1 + 2 * ease((k - 0.2) / 0.5)) : Math.PI * ease((k - TURN + 0.06) / 0.1));
