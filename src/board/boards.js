// The six boards of Flamingo party: where every space lies, what it does, and the trick each place has up its sleeve. No drawing here.
// Letters: + gives shrimp, - takes some, ? something happens here, i item, l luck, x Count Quackula, d duel, E a space where the goose may sit.
// Stops do not cost a step: s shop, b bank, p pigeon. Points are [x, height, z]; the camera looks along minus z.
const mix = (a, b, c, d, t) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
/** A smooth line through points, cut into n even pieces. Returns n places, or n + 1 with both ends when it is open. */
export function trace(pts, n, closed) {
  const L = pts.length, at = (i) => pts[closed ? (i + L) % L : Math.max(0, Math.min(L - 1, i))], legs = closed ? L : L - 1, fine = [], K = 24;
  for (let i = 0; i < legs; i++) for (let k = 0; k < K; k++) fine.push([0, 1, 2].map((q) => mix(at(i - 1)[q], at(i)[q], at(i + 1)[q], at(i + 2)[q], k / K))); fine.push([...at(closed ? 0 : L - 1)]);
  const len = [0]; for (let i = 1; i < fine.length; i++) len.push(len[i - 1] + Math.hypot(...[0, 1, 2].map((q) => fine[i][q] - fine[i - 1][q]))); const all = len.at(-1), out = []; let j = 1;
  for (let k = 0; k < (closed ? n : n + 1); k++) { const d = (all * k) / n; while (j < len.length - 1 && len[j] < d) j++; const f = (d - len[j - 1]) / (len[j] - len[j - 1] || 1); out.push([0, 1, 2].map((q) => fine[j - 1][q] + (fine[j][q] - fine[j - 1][q]) * f)); }
  return out;
}
const TYPE = { '+': 'plus', '-': 'minus', '?': 'event', i: 'item', l: 'luck', x: 'count', d: 'duel', E: 'plus', s: 'shop', b: 'bank', p: 'pigeon' };
export const STOPS = ['shop', 'bank', 'pigeon'];
/** How much bigger a board is than its drawing below: every length is doubled, and between two drawn spaces lies one more. The space drawn as number i is number 2i. */
export const BIG = 2;
const BETWEEN = ['+', '?', '+', 'i', '-', '+', 'l', '+', '-', '+', 'E', '+', 'x', '+', '-', '?', '+', 'd', '+', 'i', '-', '+', 'l'];
const DEFS = {
  lagoon: {
    name: 'Flamingo Lagoon', biome: 'boardwalk', style: 'liquid', word: 'Warm water, soft sand, a whale with places to be', trick: 'The tide turns every third round. At high tide the sandbar is under water, and whoever stands on it floats ashore.',
    main: [[-30, 0, 2], [-25, 0.6, -14], [-9, 2.4, -21], [7, 1, -16], [21, 2.4, -20], [32, 1.2, -7], [29, 0, 9], [15, 0, 19], [0, 0, 15], [-14, 0, 20], [-26, 0, 14]], types: '++E?-+ib+l+E-+s+d+?E+-+x+iE?+p+-+E',
    ways: [{ id: 'low', from: 3, to: 21, pts: [[-15, -0.7, -6], [-4, -0.9, 1], [8, -0.7, 5], [17, -0.4, 9]], types: '+iE+l+i' }, { id: 'pier', from: 11, to: 17, pts: [[24, 4, -29], [41, 4, -24], [43, 2.4, -6]], types: '+?l+Ei-+' }],
  },
  volcano: {
    name: 'Mount Flambé', biome: 'fire', style: 'inferno', word: 'A mountain with a temper and a cable car', trick: 'The mountain heats up every round, and faster when somebody pokes it. At five it blows: everybody on the slopes is thrown off, and for one round every plus costs you instead.',
    main: [[-31, 0, 6], [-29, 0, -12], [-15, 1, -24], [4, 1.4, -26], [22, 1, -21], [33, 0, -5], [28, 0, 13], [12, 0, 21], [-7, 0, 21], [-22, 0, 18]], types: '+E-+?i+-E+xb+l+-?+E+s-+d+i+?-Ep+l-+',
    ways: [{ id: 'high', from: 5, to: 21, pts: [[-16, 6, -10], [-3, 10, -15], [11, 14, -8], [12, 14, 4], [1, 11, 9], [13, 5, 13]], types: '+-iE+l+?E+-i' }, { id: 'low', from: 24, to: 33, pts: [[13, 0.4, 30], [-13, 0.4, 31], [-33, 0.4, 22]], types: '+?-+Ei+' }],
  },
  disco: {
    name: 'Boogie Boulevard', biome: 'concrete', style: 'blacklight', word: 'One big dance floor and a DJ who cannot sit still', trick: 'The DJ changes the record every round: double shrimp, plus and minus swapped, two dice for everybody, or half price in the shop.',
    main: [[-29, 0, -17], [-10, 0, -19], [10, 0, -19], [29, 0, -17], [32, 0, 0], [29, 0, 17], [10, 0, 19], [-10, 0, 19], [-29, 0, 17], [-32, 0, 0]], types: '+E-+i?+-+lE+s-+?+dE+-+i+bx+?E-+l+p-+',
    ways: [{ id: 'mid', from: 5, to: 22, pts: [[-8, 0.4, -9], [0, 0, 0], [8, 0.4, 9]], types: '+iE?l+' }, { id: 'side', from: 13, to: 30, pts: [[19, 3, -5], [6, 6.4, -4], [-6, 6.4, 5], [-19, 3, 5]], types: '+-+?Ei+-' }],
  },
  moon: {
    name: 'Moon Motel', biome: 'salt', style: 'space', word: 'Three small planets, one long way down', trick: 'Everything is lighter up here, so everybody walks one space further than they roll. Every fourth round a black hole opens and drags everybody three spaces back.',
    main: [[-35, 0, 8], [-37, 1, -7], [-24, 3, -13], [-13, 5, -10], [-3, 8, -20], [12, 9, -24], [22, 7, -15], [30, 4, -5], [38, 1, 6], [30, 0, 18], [17, 0, 14], [4, 1, 8], [-9, 1, 13], [-22, 0, 19]], types: '+?+E-+i+lx+E?b+-+d+E+s-+i?+E+-p+l+?-E+',
    ways: [{ id: 'comet', from: 6, to: 31, pts: [[-17, 6, -1], [-12, 4, 6]], types: '+lE' }, { id: 'ring', from: 14, to: 21, pts: [[22, 13, -31], [38, 12, -24], [44, 7, -9]], types: 'i+E-+l+i' }],
  },
  fjord: {
    name: 'Cold Feet Fjord', biome: 'frozen', style: 'glass', word: 'Fresh air, thin ice, one very large snowball', trick: 'Pale blue ice will not let you stop: land on it and you slide two spaces on. And somebody up there keeps rolling snowballs down the hill.',
    main: [[-33, 0, -4], [-24, 4, -18], [-8, 7, -23], [9, 7, -22], [24, 4, -18], [34, 1, -5], [31, 0, 10], [17, 0, 18], [6, 0, 12], [-6, 0, 12], [-17, 0, 18], [-31, 0, 11]], types: '+E?-+i+l+-E?+b+-d+E+is+-?+x+E+-+p?l+', ice: [4, 9, 15, 23, 29],
    ways: [{ id: 'ice', from: 9, to: 24, pts: [[-6, 5, -12], [-2, 1.6, -3], [4, 0.2, 4]], types: 'iE?+l', slick: true }, { id: 'out', from: 18, to: 27, pts: [[42, 0.6, 4], [38, 0, 22], [18, 0, 28], [2, 0, 24]], types: '+-iE+?l+-i' }],
  },
  hotel: {
    name: 'The Pink Grand', biome: 'volcano', style: 'popup', word: 'Three floors, one lift, and a slot machine in the lobby', trick: 'The goose changes her price every round, from 10 shrimp to 40. The lift takes you to the floor of your choice, if it is in the mood.',
    main: [[-30, 0, 18], [-34, 0, 3], [-26, 3.5, -8], [-12, 7, -7], [4, 7, -7], [20, 7, -7], [31, 10.5, -13], [22, 14, -23], [4, 14, -23], [-14, 14, -23], [-31, 9, -21], [-43, 3, -8], [-43, 0, 14], [-32, 0, 29], [-10, 0, 29], [10, 0, 27], [28, 0, 20], [25, 0, 8], [6, 0, 8], [-12, 0, 12]], types: '+E+-?i+sE+-+l+?+bx+E-+d+i+?E+-p+l+?-E+-+i+?+E-+s+l+',
    ways: [{ id: 'stairs', from: 12, to: 22, pts: [[-1, 10.5, -14.5], [-6, 13.5, -18]], types: '+lE' }, { id: 'slide', from: 16, to: 41, pts: [[43, 12.6, -25], [51, 5, -6], [42, 0.6, 14]], types: '?i+-+' }],
    floors: [[-25.6, 23.6, -14.1, -2.9, 7], [-34.1, 28.1, -30.6, -17.4, 14]],   // x from, to, z from, to, height: no space may sink into a balcony
  },
};
/** The letters of a stretch with one more between each two. A loop also gets a second shop, bank and pigeon loft, on the far side. */
function fill(types, k, loop) { const L = [...types], n = L.length, B = L.map((_, i) => BETWEEN[(i * 5 + k * 7) % BETWEEN.length]); if (loop) for (const c of 'sbp') B[(L.indexOf(c) + (n >> 1)) % n] = c; const out = L.flatMap((c, i) => (loop ? [c, B[i]] : [B[i], c])); if (!loop) out.push('+'); return out; }
function make(id, D0, k) {
  const up = (P) => P.map((p) => p.map((v) => v * BIG)), D = { ...D0, main: up(D0.main), types: fill(D0.types, k, true), ice: D0.ice?.map((i) => i * 2), ways: D0.ways.map((W, j) => ({ ...W, from: W.from * 2, to: W.to * 2, pts: up(W.pts), types: fill(W.types, k + j + 3, false) })) };
  const nodes = [], add = (p, ch, way) => { const n = { id: nodes.length, x: p[0], y: p[1], z: p[2], type: TYPE[ch], egg: ch === 'E', way, next: [], prev: [], ice: false }; nodes.push(n); return n; }, link = (a, b) => { nodes[a].next.push(b); nodes[b].prev.push(a); };
  const M = trace(D.main, D.types.length, true).map((p, i) => add(p, D.types[i], '')); M.forEach((n, i) => link(i, (i + 1) % M.length)); for (const i of D.ice ?? []) nodes[i].ice = true;
  for (const W of D.ways) { const a = nodes[W.from], b = nodes[W.to], P = trace([[a.x, a.y, a.z], ...W.pts, [b.x, b.y, b.z]], W.types.length + 1, false); let was = W.from; for (let i = 1; i <= W.types.length; i++) { const n = add(P[i], W.types[i - 1], W.id); n.ice = !!W.slick && i % 4 === 0; link(was, n.id); was = n.id; } link(was, W.to); }
  for (const [x0, x1, z0, z1, y] of D.floors ?? []) for (const n of nodes) if (n.x > x0 * BIG && n.x < x1 * BIG && n.z > z0 * BIG && n.z < z1 * BIG && n.y > (y - 3.5) * BIG) n.y = Math.max(n.y, y * BIG);
  return { id, name: D.name, biome: D.biome, style: D.style, word: D.word, trick: D.trick, nodes, loop: M.length, eggs: nodes.filter((n) => n.egg).map((n) => n.id) };
}
export const BOARDS = Object.fromEntries(Object.entries(DEFS).map(([k, D], i) => [k, make(k, D, i)])), BOARD_IDS = Object.keys(BOARDS);
/** Where a space of the old, small boards is now (parties put away before 0.48.0). */
export function moved(id, i) { const D = DEFS[id]; let n = D.types.length, m = n * 2; if (i < n) return i * 2; i -= n; for (const W of D.ways) { const w = W.types.length; if (i < w) return m + i * 2 + 1; i -= w; m += w * 2 + 1; } return 0; }
