// The open worlds: streets and buildings around every hangout, and a whole city around the last one, the Edge of the Map. Where every street and building stands, and what a bird can stand on or bump into. No drawing.
//   The map of the Edge is here, those of the nine before it in worlds.js. Everything below is about the world of the moment (cityGrid.js).
//   Streets run on a grid. One letter per block says what is there; blocks of the same capital-size place (plaza, park, stadium, airport, farm) have no street between them.
import { countryMakers, landmarks } from './country.js';
import { citySpots } from './citySpots.js';
import { COLS, EDGE, HALF, OLD_ROWS, PITCH, ROWS, SAFE, WORLD, X0, Z0, inWorld, onWorld, useWorld } from './cityGrid.js';
import { BOWL, buildVenues } from './venues.js';
import { SIZE as REACH, WORLDS } from './worlds.js';
export { BOWL, COLS, EDGE, HALF, OLD_ROWS, PITCH, ROWS, SAFE, WORLD, X0, Z0, inWorld, useWorld };
const hyp = Math.hypot;
export const WADE = -0.5, DECK = 9;
// The first ten rows are Playtown (venues.js), where the capitals A to D and G are the grounds of the minigames. Then the older rows,
// from the north end (z = 144) down to the far south (z = -1296); left is west (x = -504). The first fourteen columns and fifteen rows are the city, the rest is the country around it
const EDGE_MAP = `
bkAAAtBBmCCAA~~DDD~AAAp
bvAAAqBBtCCAA~~DDD~AAAp
bomtkmotmqtkob~ex~~pppp
bGtCmGtDoGvAmG~Bx~~pGpn
bvkmqoktvmokvb~ex~~ppnn
GmCtGvDmGtAkGh~Gx~~GpGn
bovtmkqotvmoth~ex~~nnpp
bGoBBmDDtCCvAh~Dx~~AAnp
bkmBBtDDoCCmkh~ex~~AAnp
bvomtqtmokmvoh~ex~~pppp
bbvkomoqmokhhi~ex~pMMMM
bkvoooPPmmtkhh~ex~pMMMM
bbvokmPPtmkthh~ex~pMMMM
bvvmmttqttsskh~ex~pMMMM
bkomtttttksshh~ex~ppppp
bvoqmtttttmmkh~~~~ppppp
bvcccmtkttmohh~~~lppnnn
bkcccqmtmmkoii~~llrrnnn
bvcccmomqmovik~~llrrnnn
bvvkoomkmovvii~~llrrnnn
bbvvokoookvkii~~~lnnnnn
bkvvvvqvvvvvgi~~~lnnnnn
bvkvvovvkvqvvk~~wwwwwnn
baaaaaavvkffff~~wwwwwww
baaaaaavkvffff~~wwwwwww
~~~~~~~~~~~~~~~wwwwwwww
~~~~~~~~~~~~~~~~wwwwwww
~~yy~~y~~yy~~yy~~~wwwww
~~yy~~y~~yy~~yy~~~~wwww
~~~~~~~~~~~~~~~~~~~~www`.trim().split('\n').reverse();
let MAP = EDGE_MAP;
const WHOLE = 'Pcasf~MwnpxABCDGH', SHORE = '~xyw', SEA = '~';
export const block = (cx, cz) => MAP[cz - Z0]?.[cx - X0] ?? '';
const EDGE_DISTRICTS = { t: 'Downtown', m: 'Midtown', o: 'Old Town', b: 'Flotsam Beach', h: 'The Docks', i: 'The Cannery', v: 'Birdbath Hills', c: 'Central Marsh', a: 'Edge International', s: 'The Bowl', f: 'Hay Corner', P: 'Contessa Plaza', q: 'Market Square', k: null, g: 'The Cannery', e: 'Peach Shore', x: 'Peach Beach', y: 'The Featherbones', w: 'Sawbill Swamp', n: 'Sweetgrass', r: 'Molasses', l: 'Port Pelican', p: 'Pine Hollow', M: 'Mount Flockmore', A: 'Playtown', B: 'Playtown', C: 'Playtown', D: 'Playtown', G: 'Playtown', '~': 'Blue Heron Bay' };
/** What each kind of block is called here. */
export let DISTRICTS = EDGE_DISTRICTS;
const EDGE_AVENUES = ['Beach Road', 'Plume Street', 'Ruffle Street', 'Heron Avenue', 'Marsh Avenue', 'Pickle Street', 'Nest Street', 'Main Street', 'Joan Street', 'Skyway West', 'Stadium Way', 'Bowl Street', 'Dock Road', 'Crane Street', 'Tide Road', 'Peach Drive', 'Shell Road', 'Pelican Strip', 'Hollow Road', 'Swamp Road', 'Sugar Lane', 'Silo Road', 'Ridge Road', 'Last Road'], EDGE_STREETS = ['Nowhere Road', 'Reef Road', 'The Long Bridge', 'Gull Road', 'Heartbreak Road', 'Farm Road', 'Runway Road', 'Hill Street', 'Twelfth Street', 'Eleventh Street', 'Tenth Street', 'Ninth Street', 'Eighth Street', 'Seventh Street', 'Skyway South', 'Fifth Street', 'Fourth Street', 'Third Street', 'Second Street', 'First Street', 'Lighthouse Road', 'Overtime Road', 'Halftime Street', 'Kickoff Street', 'Encore Street', 'Rematch Road', 'Jackpot Street', 'Podium Road', 'Matchpoint Street', 'Confetti Street', 'Last Orders Road'];
let AVENUES = EDGE_AVENUES, STREETS = EDGE_STREETS; const NTH = ['First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth', 'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth', 'Twenty-first'];
const rnd = (n) => { const v = Math.sin(n * 91.345 + 47.853) * 47453.5453; return v - Math.floor(v); };

/** Roads that do not follow from the blocks: bridges over the bay, the long one from island to island, and the lonely ones through swamp, woods and fields. One key for each stretch of a block. */
const EDGE_UP = new Set(), EDGE_SIDE = new Set(), NONE_AT = new Set(), many = (a, b, f) => { for (let i = a; i <= b; i++) f(i); }, at2 = (i, j) => i * 1000 + j;
many(-15, -14, (j) => EDGE_UP.add(at2(0, j))); EDGE_UP.add(at2(0, -16)); many(-5, 15, (i) => EDGE_SIDE.add(at2(i, -16))); many(-17, -11, (j) => EDGE_UP.add(at2(12, j))); many(-4, -3, (j) => EDGE_UP.add(at2(13, j))); many(-10, -9, (j) => EDGE_UP.add(at2(13, j))); many(-10, -5, (j) => EDGE_UP.add(at2(15, j)));
for (const j of [-1, -3]) for (const i of [7, 9, 10]) EDGE_SIDE.add(at2(i, j)); many(7, 8, (i) => { EDGE_SIDE.add(at2(i, -6)); EDGE_SIDE.add(at2(i, -12)); }); many(9, 15, (i) => EDGE_SIDE.add(at2(i, -12))); many(11, 12, (i) => EDGE_SIDE.add(at2(i, -4))); many(13, 15, (i) => EDGE_SIDE.add(at2(i, -7))); for (const j of [5, 9]) for (const i of [7, 9, 10, 11, 12]) EDGE_SIDE.add(at2(i, j));
let UP = EDGE_UP, SIDE = EDGE_SIDE;
const meets = (a, b) => !!(a || b) && !(a === b && WHOLE.includes(a)) && !((a === SEA || b === SEA) && (!a || !b || SHORE.includes(a) && SHORE.includes(b))) && !((!a || !b) && 'wx'.includes(a || b));
/** Is there a street along x = ix * PITCH beside row cz? And along z = iz * PITCH below column cx? */
export const upStreet = (ix, cz) => UP.has(at2(ix, cz)) || meets(block(ix - 1, cz), block(ix, cz));
export const sideStreet = (cx, iz) => SIDE.has(at2(cx, iz)) || meets(block(cx, iz - 1), block(cx, iz));
/** A stretch of road with water or swamp on both sides. */
export const upBridge = (ix, cz) => UP.has(at2(ix, cz)) && '~wy'.includes(block(ix - 1, cz)) && '~wy'.includes(block(ix, cz));
export const sideBridge = (cx, iz) => SIDE.has(at2(cx, iz)) && '~wyx'.includes(block(cx, iz - 1)) && '~wyx'.includes(block(cx, iz));
/** How far the sand reaches out into the bay, and where the swamp is under water. citySet.js draws the same lines. */
export const coastAt = (x, z) => 17 + 4 * Math.sin(x * 0.07 + z * 0.031) + 3.5 * Math.sin(z * 0.083 - x * 0.02);
export const boggy = (x, z) => Math.sin(x * 0.09 + 2 * Math.sin(z * 0.05)) + Math.sin(z * 0.11 + 1.5 * Math.sin(x * 0.04)) > -0.35;
const roadGap = (x, z) => { const ix = Math.round(x / PITCH), iz = Math.round(z / PITCH); return Math.min(upStreet(ix, Math.floor(z / PITCH)) ? Math.abs(x - ix * PITCH) : 99, sideStreet(Math.floor(x / PITCH), iz) ? Math.abs(z - iz * PITCH) : 99); };
export function wetAt(x, z) {
  const cx = Math.floor(x / PITCH), cz = Math.floor(z / PITCH), k = block(cx, cz); if (k === '' && WORLD !== EDGE) return false; if (k === 'w') return roadGap(x, z) > 10.5 && boggy(x, z); if (k !== SEA && k !== '') return false; if (k === '' && x > X0 * PITCH && z > Z0 * PITCH && x < (X0 + COLS) * PITCH) return false; if (k === '') return z < Z0 * PITCH + 1 || !block(Math.max(X0, Math.min(X0 + COLS - 1, cx)), cz);
  if (roadGap(x, z) < 8.2) return false; let d = 99; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const b = block(cx + i, cz + j); if (!b || b === SEA || b === 'w') continue; const X = (cx + i) * PITCH, Z = (cz + j) * PITCH; d = Math.min(d, hyp(Math.max(X - x, 0, x - X - PITCH), Math.max(Z - z, 0, z - Z - PITCH))); } return d > coastAt(x, z);
}
/** Mount Flockmore, which only the Edge has: how high the ground is. Everywhere else it is flat. */
const FLOCKMORE = { x0: 864, x1: 1152, z0: -144, z1: 144 }, NO_HILL = { x0: 1e7, x1: 1e7, z0: 1e7, z1: 1e7 }; export let HILL = FLOCKMORE;
export function hillAt(x, z) {
  if (HILL !== FLOCKMORE || x < 876 || x > 1140 || z < -132 || z > 132) return 0; const e = Math.min(x - 876, 1140 - x, z + 132, 132 - z), b = (px, pz, r, h) => h * Math.exp(-((x - px) ** 2 + (z - pz) ** 2) / (r * r)), k = Math.min(1, e / 34); return k * k * (3 - 2 * k) * (b(1030, 24, 66, 62) + b(965, 62, 46, 27) + b(1082, -34, 42, 22) + b(946, -22, 40, 15) + 1.6 * (1 + Math.sin(x * 0.11) * Math.sin(z * 0.09)));
}
export let BOUNDS = null;
/** The two raised highways. Each climbs from the street at both ends: from a to a + RAMP, flat, and down again to b. */
export const RAMP = 54, WIDE = 6.6; const EDGE_DECKS = [{ x: true, at: -4 * PITCH, a: -4 * PITCH + 9, b: 4 * PITCH - 9 }, { x: false, at: 2 * PITCH, a: -9 * PITCH + 9, b: -1 * PITCH - 9 }]; export let DECKS = EDGE_DECKS;
const deckAt = (D, x, z) => { const u = D.x ? x : z, v = Math.abs((D.x ? z : x) - D.at); return v > WIDE || u < D.a || u > D.b ? null : Math.min(DECK, ((u - D.a) / RAMP) * DECK, ((D.b - u) / RAMP) * DECK); };
/** The highway under a bird at height y, or null on the street below it. */
export const deckUnder = (x, z, y) => (y > 1.2 ? DECKS.find((D) => { const h = deckAt(D, x, z); return h !== null && Math.abs(h - y) < 1.6; }) ?? null : null);
/** The hangout itself, or at the Edge the plaza around the race board, the water and the shops: nobody shoots here and nobody gets arrested. SAFE_R: how far it reaches where it is round, 0 where it is square. */
export let SAFE_R = 0;
export const safeAt = (x, z) => (SAFE_R ? hyp(x, z) < SAFE_R : Math.abs(x) < SAFE && Math.abs(z) < SAFE);
/** Jumps in the middle of a street: x, z, the way it faces (0 north, 1 east, 2 south, 3 west), length, half width, height. */
const jumps = (L) => L.map(([x, z, d]) => ({ x, z, d, l: 10, w: 2.6, h: 2.7 })), EDGE_KICKS = [[0, -110, 2], [-72, -250, 2], [72, -470, 0], [-216, 30, 0], [216, -400, 2], [-288, -180, 0], [288, -330, 2], [360, -60, 0], [-360, -620, 0], [0, -610, 0], [-144, -700, 2], [432, -540, 0], [-432, -330, 2]].map(([x, z, d]) => ({ x, z, d, l: 10, w: 2.6, h: 2.7 }))
  .concat([[-250, -72, 1], [110, 72, 3], [-110, -216, 1], [250, -504, 3], [-330, -576, 1], [330, -648, 3], [-180, -792, 1], [180, -720, 1], [400, 0, 3], [-400, 72, 1]].map(([x, z, d]) => ({ x, z, d, l: 10, w: 2.6, h: 2.7 })), { x: -330, z: -864, d: 1, l: 22, w: 4, h: 6.5 });
export let KICKS = EDGE_KICKS;
const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]];
const kickAt = (K, x, z) => { const [dx, dz] = DIR[K.d], u = (x - K.x) * dx + (z - K.z) * dz + K.l / 2, v = Math.abs((x - K.x) * dz - (z - K.z) * dx); return u < 0 || u > K.l || v > K.w ? null : (u / K.l) * K.h; };
const AIRPORT = { x0: -424, x1: -70, z: -864, w: 11 }, NO_RUNWAY = { x0: 90000, x1: 90010, z: 90000, w: 1 }; export let RUNWAY = AIRPORT;
const flat = (x, z) => {
  const ix = Math.round(x / PITCH), iz = Math.round(z / PITCH);
  if (Math.abs(x - ix * PITCH) < HALF && (upStreet(ix, Math.floor(z / PITCH)) || upStreet(ix, Math.floor(z / PITCH - 0.01)))) return true; if (Math.abs(z - iz * PITCH) < HALF && (sideStreet(Math.floor(x / PITCH), iz) || sideStreet(Math.floor(x / PITCH - 0.01), iz))) return true;
  if (Math.abs(z - RUNWAY.z) < RUNWAY.w && x > RUNWAY.x0 && x < RUNWAY.x1) return true; const d = hyp(x - BOWL.x, z - BOWL.z); return (d > BOWL.a && d < BOWL.b) || (d >= BOWL.b && d < 76 && Math.min(Math.abs(x - BOWL.x), Math.abs(z - BOWL.z)) < 6);
};

const NEW = 'exywnrlp~', SHOPS = ['clothes', 'records', 'cafe', 'books', 'hats', 'pizza', 'toys', 'bakery', 'jewels', 'arcade', 'noodle', 'pets', 'photo', 'sweets', 'taco', 'art', 'magic', 'icecream', 'laundry', 'antiques', 'clinic', 'costume', 'aquarium', 'glass'], HALLS = ['lobby', 'office', 'office', 'lobby', 'bar', 'cinema', 'opera', 'station', 'cantina', 'swords'], COSY = ['house', 'cottage', 'books', 'cafe', 'bakery', 'antiques', 'fairy', 'gift', 'draw', 'bar'];
/** Railings, lamps and piers along every stretch of road that crosses water. */
function bridges(d) {
  const span = (x, z, up) => { const o = (u, v) => (up ? [x + v, z + u] : [x + u, z + v]), box = (c, u, y, v, l, h, w, q) => { const [a, b] = o(u, v); d('box', c, a, y, b, up ? w : l, h, up ? l : w, q); }; for (const s of [-1, 1]) { box('#fff8ea', 0, 1.15, s * 8, PITCH, 0.16, 0.2); box('#ff8fb8', 0, 0.62, s * 8, PITCH, 0.14, 0.14); for (let i = 0; i < 12; i++) box('#fff8ea', -33 + i * 6, 0.6, s * 8, 0.24, 1.2, 0.24); box('#c8b8d0', 0, -0.35, s * 8.1, PITCH, 0.75, 0.5); for (const u of [-24, 0, 24]) { const [a, b] = o(u, s * 8); d('tube', '#5a4a6a', a, 2.8, b, 0.1, 5.6, 0.1); d('ball', '#ffe9a0', a, 5.7, b, 0.34, 0.34, 0.34, { glow: 1.15 }); } } };
  for (let i = X0; i <= X0 + COLS; i++) for (let j = Z0; j <= Z0 + ROWS; j++) { if (upBridge(i, j) && block(i, j) === SEA && block(i - 1, j) === SEA) span(i * PITCH, (j + 0.5) * PITCH, true); if (sideBridge(i, j) && block(i, j) === SEA && block(i, j - 1) === SEA) span((i + 0.5) * PITCH, j * PITCH, false); }
}
let made = null; const towns = new Map();
/** Everything above that differs from world to world. */
onWorld((id) => {
  const W = WORLDS[id]; made = towns.get(id) ?? null; MAP = W ? W.map.trim().split('\n').reverse() : EDGE_MAP; BOUNDS = W ? { x0: X0 * PITCH - 30, x1: (X0 + COLS) * PITCH + 30, z0: Z0 * PITCH - 30, z1: (Z0 + ROWS) * PITCH + 30 } : { x0: X0 * PITCH - 46, x1: (X0 + COLS) * PITCH + 34, z0: Z0 * PITCH - 34, z1: (Z0 + ROWS) * PITCH + 34 };
  DISTRICTS = W ? { ...W.names, A: W.play, B: W.play, C: W.play, D: W.play, G: W.play } : EDGE_DISTRICTS; AVENUES = W?.roads ?? EDGE_AVENUES; STREETS = W ? NTH.map((n) => `${n} ${W.cross}`) : EDGE_STREETS; UP = W ? NONE_AT : EDGE_UP; SIDE = W ? NONE_AT : EDGE_SIDE;
  HILL = W ? NO_HILL : FLOCKMORE; DECKS = W ? [] : EDGE_DECKS; KICKS = W ? jumps(W.kicks) : EDGE_KICKS; RUNWAY = W ? NO_RUNWAY : AIRPORT; SAFE_R = W ? REACH[Object.keys(WORLDS).indexOf(id)] : 0;
});
/** The city, worked out once: the same on every computer. own: what the place builds in its own style, drawn by its kit: [skin, x, z, turn, half width, half depth, height, size]. */
export function theCity() {
  if (made) return made; const W = WORLDS[WORLD], own = [], solids = [], deco = [], vents = [], shrimps = [], parks = [], trees = [], doors = [], cells = new Map(), key = (i, j) => i * 4096 + j, SIZE = 24;
  const add = (kind, x, z, hx, hz, h, o = {}) => { const S = { kind, x, z, hx, hz, h, from: 0, ...o }; solids.push(S); return S; }, tree = (x, z, s = 1, k = 0, y = 0) => { trees.push([x, z, s, k, y]); add('trunk', x, z, k === 5 ? 0.9 : 0.4, 0, y + 5 * s, { hide: true, ...(y ? { from: y - 1 } : {}) }); }, door = (x, z, a, kind, name = null, w = 0, d2 = 0) => doors.push([x, z, a, kind, name, w, d2]), d = (...a) => deco.push(a);
  const pick = (L, n) => L[Math.floor(rnd(n) * L.length) % L.length], TOWER = W?.ink.tower ?? ['#5b2a7d', '#2a4a9a', '#1f7a8a', '#c2185b', '#3a3070', '#e0603a', '#7a4ab0'], SHOP = W?.ink.shop ?? ['#ff8fb8', '#ffc061', '#7fd8d0', '#ffe0a0', '#b8a0f0', '#ff9a7a', '#8fd87a'], HOUSE = W?.ink.house ?? ['#fff3d1', '#ffd0a0', '#c8e8d8', '#ffc9dc', '#d8d0ff'], ROOF = W?.ink.roof ?? ['#c4583a', '#8a5cff', '#1f7a8a', '#c2185b', '#a8683a'], NEON = W?.ink.neon ?? ['#ff3f97', '#ffd21f', '#5ff0df', '#ff7a14', '#8a5cff'];
  /** Along each of the four sides of a block: lamps, trees and benches on the pavement. */
  const pavement = (X, Z, n, leafy) => { for (let q = 0; q < 4; q++) for (let k = 0; k < 3; k++) { const a = (k - 1) * 17 + 4, [ux, uz] = [[1, 0], [0, 1], [-1, 0], [0, -1]][q], x = X + ux * a + uz * 27, z = Z + uz * a - ux * 27, r = rnd(n + q * 7 + k * 3.3); if (k === 1) { add('lamp', x, z, 0.16, 0, 6, { hide: true }); d('tube', '#2a0d3f', x, 3, z, 0.12, 6, 0.12); d('ball', '#ffe9a0', x, 6.1, z, 0.42, 0.42, 0.42, { glow: 1.15 }); } else if (r < leafy) tree(x, z, 0.7 + r * 0.6, Math.floor(r * 90) % 3); } };
  /** What stands about in front of a shop: an awning, a board on the pavement, a rack or a crate of fruit. */
  const awning = (x, z, b, a, n) => { const f = z + b * 11, c = pick(NEON, n + 2), u = x - a * 4; for (let i = 0; i < 6; i++) d('box', i % 2 ? '#fff8ea' : c, u - 3.75 + i * 1.5, 4, f + b * 1.1, 1.5, 0.12, 2.4, { rx: b * 0.32 }); d('box', '#bfe8f4', u, 2, f + b * 0.10, 8, 2.8, 0.1, { glow: 0.72 }); for (let i = 0; i < 4; i++) d(['ball', 'box', 'gem', 'tube'][(i + Math.floor(n)) % 4], NEON[(i + Math.floor(n * 3)) % 5], u - 2.9 + i * 1.9, 1.5, f + b * 0.2, 0.5, 0.8, 0.2); if (rnd(n + 1) > 0.5) { d('box', '#a8683a', u, 0.45, f + b * 1.2, 4, 0.9, 1); for (let i = 0; i < 7; i++) d('ball', ['#ff5a3a', '#ffc61a', '#8fd84a'][i % 3], u - 1.7 + i * 0.56, 1, f + b * 1.2, 0.3); } else { d('box', '#3a2a20', u + 2.6, 0.7, f + b * 1.9, 1, 1.4, 0.1, { rx: -b * 0.2 }); d('box', '#fff3d1', u + 2.6, 0.75, f + b * 1.98, 0.8, 1, 0.06, { rx: -b * 0.2 }); } };
  const make = {
    t(X, Z, n) {
      const way = Math.floor(rnd(n) * 4), close = W ? rnd(n + 3.9) : 1 - Math.min(1, hyp(X + 30, Z + 200) / 330), tall = W ? 16 + close * (W.tall - 8) : 34 + close * 62;
      const tower = (x, z, hx, hz, h, k) => { const c = pick(TOWER, n + k), lean = rnd(n + k + 0.6); add('tower', x, z, hx, hz, h, { c, seed: n + k }); if (h > 52) { const h2 = h + 12 + lean * 26; add('tower', x, z, hx * 0.62, hz * 0.62, h2, { from: h - 0.1, c: pick(TOWER, n + k + 3), seed: n + k + 9 }); d(lean > 0.5 ? 'cone' : 'tube', pick(NEON, n + k), x, h2 + 7, z, lean > 0.5 ? 2.4 : 0.35, 14, lean > 0.5 ? 2.4 : 0.35, { glow: 1.05 }); if (lean > 0.75) d('ring', pick(NEON, n + k + 1), x, h2 + 6, z, 7, 7, 7, { rx: 1.3, glow: 1.1 }); } else d('box', pick(NEON, n + k), x, h + 0.2, z, hx * 2 + 0.3, 0.5, hz * 2 + 0.3, { glow: 1.05 }); return h; };
      if (way === 0) tower(X, Z, 18, 18, tall * 1.35, 1); else if (way === 1) { tower(X - 12.5, Z, 9.5, 21, tall, 1); tower(X + 12.5, Z, 9.5, 21, tall * 0.7, 2); } else if (way === 2) { for (let k = 0; k < 4; k++) tower(X + (k % 2 ? 12.5 : -12.5), Z + (k > 1 ? 12.5 : -12.5), 9.5, 9.5, tall * (0.5 + rnd(n + k * 1.7) * 0.6), k); shrimps.push([X, 1, Z]); } else { tower(X, Z + 9, 20, 12, tall * 1.1, 1); d('tube', '#e8d8f0', X, 0.12, Z - 14, 7, 0.24, 7); d('tube', '#6fd0e0', X, 0.3, Z - 14, 5.8, 0.3, 5.8); d('ring', pick(NEON, n), X, 3.4, Z - 14, 2.6, 2.6, 2.6, { glow: 1.1 }); add('basin', X, Z - 14, 7, 0, 0.45, { hide: true }); }
      if (rnd(n + 4.4) < 0.42) { const T = solids.filter((o) => o.kind === 'tower' && !o.from && Math.abs(o.x - X) < 25 && Math.abs(o.z - Z) < 25)[0], x = T.x + (T.x > X + 2 ? 1 : -1) * (T.hx + 2.4); vents.push([x, T.z, 1.9, T.h + 5]); shrimps.push([T.x + T.hx * 0.8, T.h + 1, T.z + T.hz * 0.8]); }
      { const T = solids.filter((o) => o.kind === 'tower' && !o.from && Math.abs(o.x - X) < 25 && Math.abs(o.z - Z) < 25).sort((p, q) => q.z + q.hz - p.z - p.hz)[0], c = pick(NEON, n + 8); door(T.x, T.z + T.hz + 0.02, 0, pick(HALLS, n + 5.5)); d('box', '#2a2440', T.x, 5.6, T.z + T.hz + 1.5, 9, 0.4, 3); d('box', c, T.x, 5.6, T.z + T.hz + 3.08, 9.1, 0.3, 0.1, { glow: 1.12 }); for (const e of [-1, 1]) { d('tube', '#d8c8a0', T.x + e * 4, 2.8, T.z + T.hz + 2.6, 0.16, 5.6, 0.16); d('taper', '#c4583a', T.x + e * 2.6, 0.5, T.z + T.hz + 1.6, 0.6, 1, 0.6); d('ball', '#3f9a4a', T.x + e * 2.6, 1.5, T.z + T.hz + 1.6, 0.8); } }
    },
    m(X, Z, n) {
      for (let k = 0; k < 4; k++) { const a = k % 2 ? 1 : -1, b = k > 1 ? 1 : -1, x = X + a * 13, z = Z + b * 13, h = 7 + Math.floor(rnd(n + k) * 5) * 3.4, c = pick(SHOP, n + k * 1.3), neon = pick(NEON, n + k * 2.1); add('shop', x, z, 11, 11, h, { c, seed: n + k }); d('box', neon, x, 6.3, z + b * 11.3, 20, 0.5, 0.7, { glow: 1.05 }); door(x + a * 3, z + b * 11.02, b > 0 ? 0 : Math.PI, pick(SHOPS, n + k * 7.1)); awning(x, z, b, a, n + k); d('box', '#fff3d1', x + a * 11.9, 3.1, z, 1.6, 0.16, 18, { rz: -a * 0.25 }); d('box', '#2a0d3f', x + a * 11.10, 1.5, z, 0.1, 2.4, 15); if (rnd(n + k + 0.2) > 0.45) { d('box', '#2a0d3f', x, h + 2.4, z + b * 9, 11, 3.6, 0.4); for (let i = 0; i < 4; i++) d(['ball', 'gem', 'box', 'ring'][(k + i) % 4], NEON[(k + i) % 5], x - 3.9 + i * 2.6, h + 2.4, z + b * 9.4, 0.85, 0.85, 0.3, { glow: 1.15 }); } else { d('box', '#8a94a4', x + 3, h + 0.8, z - 2, 3, 1.6, 3); d('tube', '#a8683a', x - 5, h + 2, z + 4, 1.7, 4, 1.7); d('cone', '#c4583a', x - 5, h + 4.7, z + 4, 2, 1.5, 2); } }
      add('crateb', X, Z + 6, 1.2, 1.2, 1.5, { c: '#c98a4a' }); add('crateb', X, Z + 9, 1.2, 1.2, 3, { c: '#a8683a' }); shrimps.push([X, 4.1, Z + 9]);
    },
    o(X, Z, n) { for (let i = 0; i < 6; i++) { const x = X + ((i % 3) - 1) * 16.5, z = Z + (i > 2 ? 13 : -13), hx = 6.2 + rnd(n + i) * 1.2, hz = 8, h = 5 + rnd(n + i * 1.9) * 5; add('house', x, z, hx, hz, h, { c: pick(HOUSE, n + i), seed: n + i }); d('pyr', pick(ROOF, n + i * 2.2), x, h + 2.3, z, hx * 2.2, 4.6, hz * 2.2); if (i % 2) d('box', '#8a5a4a', x + 3, h + 3, z + 3, 1, 4, 1); else door(x, z + (i > 2 ? 1 : -1) * (hz + 0.02), i > 2 ? 0 : Math.PI, pick(COSY, n + i * 3.7)); d('box', pick(NEON, n + i), x - 3.4, 1.5, z + (i > 2 ? 1 : -1) * (hz + 0.2), 1.8, 0.4, 0.4); for (let f = 0; f < 4; f++) d('ball', ['#ff5a8a', '#ffd34d', '#ffffff'][(f + i) % 3], x - 4 + f * 0.42, 1.84, z + (i > 2 ? 1 : -1) * (hz + 0.26), 0.2); } tree(X - 8, Z, 1.1, 1); tree(X + 9, Z + 1, 0.9, 0); d('tube', '#8a8494', X, 0.5, Z, 1.6, 1, 1.6); d('cone', '#c4583a', X, 3.4, Z, 2.2, 1.4, 2.2); for (const k of [-1, 1]) d('box', '#a8683a', X + k * 1.3, 1.8, Z, 0.2, 2.6, 0.2); add('well', X, Z, 1.6, 0, 1, { hide: true }); if (rnd(n) > 0.5) shrimps.push([X + 3, 1, Z]); },
    v(X, Z, n) { for (let k = 0; k < 4; k++) { const a = k % 2 ? 1 : -1, b = k > 1 ? 1 : -1, x = X + a * 13, z = Z + b * 13, h = 4.2 + rnd(n + k) * 2.4; if (k === Math.floor(rnd(n + 0.7) * 6)) { for (let i = 0; i < 4; i++) tree(x + ((i % 2) - 0.5) * 9, z + ((i >> 1) - 0.5) * 9, 1 + rnd(n + i) * 0.5, i % 3); continue; } add('house', x - a * 2, z - b * 1, 6, 5, h, { c: pick(HOUSE, n + k * 1.4), seed: n + k }); d('pyr', pick(ROOF, n + k), x - a * 2, h + 1.6, z - b, 13.4, 3.2, 11.4); if (k % 2 === Math.floor(rnd(n + 6.1) * 2)) door(x - a * 2, z + b * 4.02, b > 0 ? 0 : Math.PI, rnd(n + k * 4.4) > 0.35 ? 'house' : 'cottage'); d('tube', '#5fd0e8', x + a * 6.5, 0.08, z + b * 5, 3, 0.12, 3); d('ring', '#ffffff', x + a * 6.5, 0.12, z + b * 5, 3, 3, 1, { rx: Math.PI / 2 }); d('box', '#5cb85a', x + a * 10.6, 0.6, z, 0.8, 1.2, 14); add('hedge', x + a * 10.6, z, 0.4, 7, 1.2, { hide: true }); tree(x + a * 7, z - b * 6, 0.8 + rnd(n + k) * 0.4, k % 3); } },
    b(X, Z, n) { for (let i = 0; i < 7; i++) { const x = X - 22 + rnd(n + i) * 46, z = Z - 24 + i * 8; if (i % 2) tree(x, z, 1.1 + rnd(n + i * 3) * 0.6, 3); else { d('tube', '#fff3d1', x, 1.3, z, 0.07, 2.6, 0.07); d('cone', NEON[(i + Math.floor(n)) % 5], x, 2.7, z, 2, 0.9, 2); d('box', NEON[(i + 2) % 5], x + 2, 0.06, z + 0.6, 1.2, 0.08, 2.6); } } if (rnd(n) > 0.5) { add('hutb', X + 8, Z, 2, 2, 3.2, { c: '#ff9a3d' }); d('pyr', '#fff3d1', X + 8, 4, Z, 5.4, 1.8, 5.4); shrimps.push([X + 8, 5.4, Z]); } },
    h(X, Z, n) {
      if (rnd(n) > 0.45) { for (const s of [-1, 1]) { const x = X + s * 13; add('ware', x, Z, 10.5, 21, 9, { c: pick(['#c4583a', '#4a6a8a', '#7a8a6a'], n + s), seed: n + s }); for (let i = 0; i < 4; i++) d('wedge', '#8a94a4', x, 10, Z - 15.6 + i * 10.4, 20, 2.2, 9.4, { rz: 0 }); d('box', '#ffd21f', x + s * 10.66, 2.6, Z, 0.2, 5, 8); if (s > 0) door(x, Z + 21.02, 0, pick(['storage', 'workshop', 'seafood', 'garage'], n + 4.2)); } shrimps.push([X, 1, Z]); }
      else { let k = 0; for (let i = -2; i < 3; i++) for (let j = -1; j < 2; j++) { const up = Math.floor(rnd(n + k * 1.31) * 4); for (let u = 0; u < up; u++) add('box', X + i * 8.6, Z + j * 14, 1.7, 5.4, 2.9 * (u + 1), { from: 2.9 * u, c: pick(['#e0243a', '#19b8ff', '#ffc61a', '#4fae6a', '#ff7a14', '#8a5cff'], n + k * 2 + u) }); if (up === 3 && j === 0) shrimps.push([X + i * 8.6, 9.8, Z]); k++; } const x = X + 17, c = '#ff7a14'; for (const a of [-1, 1]) for (const b of [-1, 1]) d('box', c, x + a * 5, 11, Z + b * 22, 1, 22, 1); for (const b of [-1, 1]) d('box', c, x, 22, Z + b * 22, 12, 1.4, 1.4); d('box', c, x, 23.4, Z, 3, 1.6, 50); d('box', '#2a0d3f', x, 21, Z - 8, 3, 2, 4); for (const a of [-1, 1]) for (const b of [-1, 1]) add('leg', x + a * 5, Z + b * 22, 0.6, 0.6, 22, { hide: true }); }
    },
    i(X, Z, n) { for (let i = 0; i < 3; i++) { const x = X - 15 + i * 15, r = 5 + rnd(n + i) * 1.6, h = 8 + rnd(n + i * 2) * 5; add('tank', x, Z - 12, r, 0, h, { c: pick(['#d8d0e0', '#ff9ad0', '#8fd8d0'], n + i) }); d('dome', '#c8c0d0', x, h, Z - 12, r, 2, r); d('ring', '#ff7a14', x, h * 0.6, Z - 12, r + 0.05, r + 0.05, r, { rx: Math.PI / 2 }); } add('ware', X - 4, Z + 13, 19, 9, 10, { c: '#a8563a', seed: n }); door(X - 4, Z + 22.02, 0, pick(['kitchen', 'droids', 'milk', 'workshop'], n + 2.2)); for (let i = 0; i < 2; i++) { const x = X + 20, z = Z + 7 + i * 11, h = 26 + i * 6; add('stack', x, z, 2, 0, h, { hide: true }); d('taper', '#c4583a', x, h / 2, z, 2.2, h, 2.2); d('tube', '#fff3d1', x, h - 3, z, 1.7, 1.6, 1.7); } },
    g(X, Z, n) { for (let i = 0; i < 12; i++) { d('box', '#fff3d1', X - 22 + (i % 6) * 8.8, 0.04, Z + (i > 5 ? 14 : -14), 0.2, 0.04, 9); } for (let k = 0; k < 3; k++) add('box', X - 14 + k * 14, Z, 5, 3, 1.4 + k * 1.5, { c: SHOP[k] }); shrimps.push([X + 14, 5.6, Z]); void n; },
    q(X, Z, n) { d('tube', '#e8d8f0', X, 0.2, Z, 7.4, 0.4, 7.4); d('tube', '#5fd0e8', X, 0.36, Z, 6.6, 0.3, 6.6); add('basin', X, Z, 7.4, 0, 0.5, { hide: true }); d('taper', '#e8d8f0', X, 1.6, Z, 1.8, 3, 1.8); d('ball', '#ff3f97', X, 4.2, Z, 1.7, 1.3, 2.1); d('tube', '#ff3f97', X, 6, Z + 1.2, 0.3, 3.2, 0.3); d('ball', '#ff3f97', X, 7.7, Z + 1.3, 0.6); add('statue', X, Z, 1.7, 0, 5, { hide: true }); for (let i = 0; i < 8; i++) { const a = i * 0.7854 + 0.39, x = X + Math.sin(a) * 18, z = Z + Math.cos(a) * 18, c = NEON[i % 5]; add('stallc', x, z, 2, 1.5, 1.1, { c: '#a8683a' }); for (const s of [-1, 1]) d('tube', '#fff3d1', x + s * 1.8, 1.5, z, 0.08, 3, 0.08); d('wedge', c, x, 3.4, z, 4.6, 0.9, 3.8); for (let k = 0; k < 3; k++) d('ball', NEON[(i + k) % 5], x - 1.1 + k * 1.1, 1.35, z, 0.35); } shrimps.push([X, 6, Z - 2.6]); void n; },
    k(X, Z) { if (!W && Z < (Z0 + OLD_ROWS) * PITCH) parks.push([X, Z]); else { d('tube', '#8fe07a', X, 0.06, Z, 12, 0.08, 12); d('tube', '#fff3d1', X, 0.4, Z, 4.4, 0.8, 4.4); d('tube', '#5cc8e8', X, 0.84, Z, 3.8, 0.06, 3.8); d('taper', '#ff8fd0', X, 1.8, Z, 0.7, 2.6, 0.7); d('ball', '#ffd21f', X, 3.6, Z, 0.8); add('fountain', X, Z, 4.4, 0, 0.8, { hide: true }); } for (const a of [-1, 1]) for (const b of [-1, 1]) tree(X + a * 21, Z + b * 21, 1.1, (a + b + 2) / 2); },
  };
  /* what only this place has: its homes, its green, its gas stations, and what grows between the hangout and the streets */
  const fixture = (skin, x, z, turn, hx, hz, h, s = 1) => { own.push([skin, x, z, turn, hx, hz, h, s]); if (skin === 'bench2') return; const side = Math.abs(Math.sin(turn)) > 0.7; add('kit', x, z, side ? hz || hx : hx, hz ? (side ? hx : hz) : 0, h, { hide: true }); }, round = ['pond', 'apex'].includes(WORLD), grow = (x, z, n) => { const s = 0.85 + rnd(n) * 0.5; fixture('treeb', x, z, rnd(n + 1) * 6, 0.5, 0, 5.4 * s, s); };
  const ours = {
    z(X, Z, n) {
      for (let k = 0; k < 4; k++) { const a = k % 2 ? 1 : -1, b = k > 1 ? 1 : -1, x = X + a * 12.5, z = Z + b * 13, hx = round ? 4.8 : 5.4, hz = 4.8, h = 5.2 + rnd(n + k * 1.7) * 2.4; if (k === Math.floor(rnd(n + 0.3) * 7)) { for (let i = 0; i < 3; i++) grow(x + [-4, 4, 0][i], z + [3, 2, -4][i] * b, n + i * 2.3); if (rnd(n + 8.1) > 0.5) shrimps.push([x, 1, z + b * 8]); continue; } fixture('house', x, z, b > 0 ? 0 : Math.PI, hx, hz, h); if (k % 2 === Math.floor(rnd(n + 6.1) * 2)) door(x, z + b * (hz + 0.12), b > 0 ? 0 : Math.PI, rnd(n + k * 4.4) > 0.35 ? 'house' : 'cottage'); }
      grow(X, Z - 4, n + 21); fixture('bench2', X, Z + 3, 0, 1.4, 0.5, 0.8);
    },
    u(X, Z, n) {
      if (rnd(n + 2.2) > 0.6) fixture('landmark', X, Z, 0, 2.4, 0, 9 + rnd(n) * 5); else { for (let i = 0; i < 3; i++) grow(X + Math.sin(i * 2.1 + n) * 4.4, Z + Math.cos(i * 2.1 + n) * 4.4, n + i * 1.9); shrimps.push([X, 1, Z]); }
      for (const a of [-1, 1]) for (const b of [-1, 1]) { grow(X + a * 21, Z + b * 20, n + a * 3 + b * 7); grow(X + a * 12, Z + b * 22, n + a * 5 + b * 11); const s = 0.9 + rnd(n + a + b * 2) * 0.5; fixture('rockb', X + a * 21, Z + b * 11, n + a, 1.5 * s, 0, 1.7 * s, s); } for (const a of [-1, 1]) fixture('bench2', X + a * 9, Z, a * Math.PI / 2, 1.4, 0.5, 0.8);
    },
    J(X, Z, n) { add('hutb', X + 14, Z + 6, 7, 8, 5, { c: pick(SHOP, n) }); d('box', pick(NEON, n), X + 14, 5.2, Z + 6, 14.6, 0.5, 16.6, { glow: 1.05 }); d('box', '#bfe8f4', X + 11, 2, Z - 2.1, 5, 2.4, 0.1, { glow: 0.72 }); door(X + 17, Z - 2.02, Math.PI, pick(['diner', 'garage'], n + 1)); for (let i = 0; i < 3; i++) add('crateb', X + 12 + i * 3.4, Z + 20, 1.2, 1.2, 1.5 + (i % 2) * 1.5, { c: pick(SHOP, n + i) }); shrimps.push([X + 12, 2.6, Z + 20]); for (const b of [-1, 1]) for (let i = 0; i < 5; i++) d('box', '#fff8ea', X - 20 + i * 6, 0.05, Z + b * 20, 0.2, 0.05, 7); },
    H(X, Z, n, cx, cz) { const out = [upStreet(cx, cz) ? 15 : 3, upStreet(cx + 1, cz) ? 57 : 69, sideStreet(cx, cz) ? 15 : 3, sideStreet(cx, cz + 1) ? 57 : 69], got = []; for (let i = 0; i < 60 && got.length < 9; i++) { const x = cx * PITCH + out[0] + rnd(n + i * 1.3) * (out[1] - out[0]), z = cz * PITCH + out[2] + rnd(n + i * 2.9 + 4) * (out[3] - out[2]); if (hyp(x, z) < SAFE_R + 3.5 || got.some(([a, b]) => hyp(a - x, b - z) < 5.5)) continue; got.push([x, z]); if (got.length % 4) grow(x, z, n + i); else { const s = 0.9 + rnd(n + i) * 0.6; fixture('rockb', x, z, rnd(i) * 6, 1.5 * s, 0, 1.7 * s, s); } } },
  };
  /* the city first, exactly as it always was, so that a saved shrimp stays the same shrimp; the country after it */
  const lay = (kinds, z0, x1, maker, z1 = Z0 + OLD_ROWS) => { for (let cz = z0; cz < z1; cz++) for (let cx = X0; cx < x1; cx++) { const k = block(cx, cz), X = (cx + 0.5) * PITCH, Z = (cz + 0.5) * PITCH, n = (cx + 40) * 17.3 + (cz + 40) * 3.7; if (!kinds.includes(k)) continue; maker[k]?.(X, Z, n, cx, cz); if ('HJ'.includes(k)) continue; if ('erl'.includes(k)) pavement(X, Z, n, { e: 0, r: 0.4, l: 0.12 }[k]); else if (NEW.includes(k)) continue; if (k !== 'b') pavement(X, Z, n, { t: 0.25, m: 0.35, o: 0.5, v: 0.8, k: 0.9, q: 0.7, h: 0, i: 0.05, g: 0.2 }[k] ?? 0.3); } };
  if (W) lay('tmovbhigqkzuJH', Z0, X0 + COLS, { ...make, ...ours }, Z0 + ROWS); else { lay('tmovbhigqk', -13, 7, make); centralMarsh(); }
  function centralMarsh() { // Central Marsh: three by three blocks of trees, water and hills to run over
    const X = -3.5 * PITCH, Z = -5.5 * PITCH; for (const [x, z, r] of [[-20, 10, 26], [34, -40, 18], [52, 44, 13]]) { d('tube', '#e8d8a0', X + x, 0.03, Z + z, r + 1.4, 0.05, r + 1.4); d('tube', '#38b8c8', X + x, 0.07, Z + z, r, 0.05, r); } for (let i = 0; i < 90; i++) { const x = (rnd(i * 1.3) - 0.5) * 190, z = (rnd(i * 2.7 + 5) - 0.5) * 190; if ([[-20, 10, 29], [34, -40, 21], [52, 44, 16], [0, 0, 7]].some(([a, b, r]) => hyp(x - a, z - b) < r)) continue; tree(X + x, Z + z, 1 + rnd(i) * 0.8, i % 3); }
    for (let k = 0; k < 5; k++) add('step', X + 78, Z - 70 + k * 3.2, 5 - k * 0.3, 1.6, 1 + k * 0.62, { c: '#5cb85a' }); add('stagec', X + 74, Z - 6, 8, 5, 1.1, { c: '#a8683a' }); d('dome', '#ff8fb8', X + 74, 6, Z - 6, 9, 4, 6); for (const a of [-1, 1]) d('tube', '#fff3d1', X + 74 + a * 7, 3.6, Z - 10, 0.3, 5.4, 0.3); shrimps.push([X + 78, 5, Z - 57], [X - 20, 1, Z + 38], [X + 74, 2.2, Z - 6]);
  }
  bowl(); if (!W) { airport(); farm(); }
  function bowl() { const { x: X, z: Z } = BOWL; for (let i = 0; i < 40; i++) { const a = (i / 40) * Math.PI * 2 + 0.0785, x = X + Math.sin(a) * 54, z = Z + Math.cos(a) * 54; if (Math.min(Math.abs(x - X), Math.abs(z - Z)) < 10) continue; for (let u = 0; u < 3; u++) add('stand', X + Math.sin(a) * (51.4 + u * 4), Z + Math.cos(a) * (51.4 + u * 4), 4.4, 0, 2.4 + u * 2.4, { c: ['#ff3f97', '#ffd21f', '#35c4ff'][(i + u) % 3] }); } d('tube', '#5cb85a', X, 0.03, Z, 31.4, 0.05, 31.4); d('ring', '#fff3d1', X, 0.06, Z, 9, 9, 1.4, { rx: Math.PI / 2 }); for (let i = 0; i < 4; i++) { const a = i * 1.5708 + 0.785, x = X + Math.sin(a) * 66, z = Z + Math.cos(a) * 66; add('mast', x, z, 0.8, 0, 26, { hide: true }); d('tube', '#fff3d1', x, 13, z, 0.6, 26, 0.6); d('box', '#fff3d1', x, 27, z, 7, 3.6, 1, { ry: a, glow: 1.2 }); } shrimps.push([X, 1, Z]); }
  function airport() { const Z = RUNWAY.z; for (let i = 0; i < 3; i++) { const x = -390 + i * 62; add('hangar', x, Z + 46, 18, 14, 13, { c: ['#8a94b4', '#ff8fb8', '#7fd8d0'][i], seed: i }); d('dome', '#d8d0e0', x, 12.6, Z + 46, 18, 6, 14); door(x, Z + 31.98, Math.PI, ['garage', 'storage', 'lockers'][i], ['Hangar One', 'Lost Luggage', 'Crew Lockers'][i]); } add('control', -190, Z + 42, 3.4, 3.4, 26, { c: '#fff3d1', seed: 4 }); door(-190, Z + 38.58, Math.PI, 'station', 'Edge Tower'); add('cab', -190, Z + 42, 6, 6, 31, { from: 26, c: '#2a4a9a', seed: 5 }); vents.push([-196.4, Z + 42, 1.9, 36]); shrimps.push([-194, 32.2, Z + 46]); for (let i = 0; i < 4; i++) { const x = -390 + i * 74, z = Z - 38, c = NEON[i]; d('tube', '#ffffff', x, 4, z, 2.4, 26, 2.4, { rx: Math.PI / 2 }); d('ball', '#ffffff', x, 4, z + 13, 2.4, 2.4, 5); d('cone', '#ffffff', x, 4.4, z - 16, 2.4, 8, 2.4, { rx: -Math.PI / 2 }); d('box', '#d8e0f0', x, 3.6, z + 1, 32, 0.5, 5); d('box', c, x, 8, z - 16, 0.5, 6, 4.4); d('box', c, x, 5.6, z - 17, 11, 0.4, 3); for (const s of [-1, 1]) d('tube', c, x + s * 8, 2.4, z + 3, 1.1, 4, 1.1, { rx: Math.PI / 2 }); add('plane', x, z, 2.4, 15, 6.2, { hide: true }); add('wing', x, z + 1, 16, 2.5, 3.9, { from: 3.3, hide: true }); shrimps.push([x, 7.4, z + 4]); } }
  function farm() { const X = 360, Z = -864; for (let i = 0; i < 9; i++) d('box', i % 2 ? '#d8b040' : '#9ac050', X - 112 + i * 28, 0.05, Z + 38, 26, 0.08, 56); add('barn', X - 60, Z - 30, 12, 9, 9, { c: '#c0283a', seed: 2 }); d('wedge', '#8a5a4a', X - 60, 11.4, Z - 30, 25, 5, 19); door(X - 60, Z - 20.98, 0, 'workshop', 'The Big Red Barn'); for (let i = 0; i < 16; i++) { const x = X - 20 + (i % 8) * 14, z = Z - 14 - Math.floor(i / 8) * 26; add('bale', x, z, 1.7, 1.7, 1.5 + (i % 3) * 1.5, { c: '#e8c050' }); } add('mill', X + 60, Z - 50, 4.6, 0, 16, { hide: true }); d('taper', '#fff3d1', X + 60, 8, Z - 50, 4.8, 16, 4.8); d('cone', '#c4583a', X + 60, 18, Z - 50, 3.6, 4, 3.6); shrimps.push([X - 60, 14.8, Z - 30], [X + 60, 1, Z - 44]); }
  // the highways: what holds them up, and the low walls along the edges
  for (const D of DECKS) { const o = (u, v) => (D.x ? [u, D.at + v] : [D.at + v, u]); for (let u = D.a + RAMP + 9; u < D.b - RAMP; u += 24) { const near = Math.abs(u / PITCH - Math.round(u / PITCH)) * PITCH; if (near < HALF + 2) continue; for (const v of [-6, 6]) { const [x, z] = o(u, v); add('pier', x, z, 0.6, 0.6, DECK - 0.8, { hide: true }); d('box', '#c8b8e0', x, (DECK - 0.8) / 2, z, 1.2, DECK - 0.8, 1.2); } } }
  { const H = { add, d, tree, shrimps, vents, door, pick, rnd, NEON }; if (W) { lay(NEW, Z0, X0 + COLS, countryMakers(H), Z0 + ROWS); citySpots(H); buildVenues(H); } else { lay(NEW, Z0, X0 + COLS, countryMakers(H)); landmarks(H); citySpots(H); bridges(d); lay('tmovbhigqk', Z0 + OLD_ROWS, X0 + COLS, make, Z0 + ROWS); lay(NEW, Z0 + OLD_ROWS, X0 + COLS, countryMakers(H), Z0 + ROWS); buildVenues(H); } }
  if (!W) shrimps.splice(245, 0, [324, 1, 768]);   // it stood on a corner shop where the soccer ground is now; every shrimp keeps its number, because saves count on it
  solids.forEach((o, n) => { const hz = o.hz || o.hx, m = 1.6; for (let i = Math.floor((o.x - o.hx - m) / SIZE); i <= Math.floor((o.x + o.hx + m) / SIZE); i++) for (let j = Math.floor((o.z - hz - m) / SIZE); j <= Math.floor((o.z + hz + m) / SIZE); j++) { const k = key(i, j); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(solids[n]); } });
  const NONE = [], near = (x, z) => cells.get(key(Math.floor(x / SIZE), Math.floor(z / SIZE))) ?? NONE; made = { solids, deco, vents, shrimps, parks, trees, doors, own, near }; towns.set(WORLD, made); return made;
}
const over = (o, x, z, m) => (o.hz ? Math.abs(x - o.x) < o.hx + m && Math.abs(z - o.z) < o.hz + m : hyp(x - o.x, z - o.z) < o.hx + m);
/** The highest thing under a bird at height y that it could be standing on. */
export function cityFloor(x, z, y, up = 0.7) {
  let f = x > HILL.x0 && z > HILL.z0 ? hillAt(x, z) : wetAt(x, z) ? WADE : 0; for (const o of theCity().near(x, z)) if (o.h > f && o.h <= y + up && over(o, x, z, 0.15)) f = o.h;
  for (const D of DECKS) { const h = deckAt(D, x, z); if (h !== null && h > f && h <= y + up + 0.3) f = h; } for (const K of KICKS) if (Math.abs(x - K.x) < 12 && Math.abs(z - K.z) < 12) { const h = kickAt(K, x, z); if (h !== null && h > f && h <= y + up) f = h; } return f;
}
/** Blocks with stone or tarmac underfoot, and the pavements along every street. */
export const PAVED = new Set(['t', 'm', 'q', 'h', 'i', 'g', 's', 'e', 'l', 'J', 'A', 'B', 'C', 'D', 'G']);
export const paved = (x, z) => PAVED.has(block(Math.floor(x / PITCH), Math.floor(z / PITCH))) || roadGap(x, z) < 8.2;
/** Is this a street, a highway or anything else you race on? */
export function onRoad(x, z, y = 0) { if (y > 1.2) for (const D of DECKS) { const h = deckAt(D, x, z); if (h !== null && Math.abs(h - y) < 1.6) return true; } return y < 4 && flat(x, z); }
/** Keeps a round body out of the buildings and inside the city. Returns the way it was pushed, or null. */
export function cityWalls(b, r = 0.62, up = 0.7) {
  const x = b.x, z = b.z; b.x = Math.max(BOUNDS.x0, Math.min(BOUNDS.x1, b.x)); b.z = Math.max(BOUNDS.z0, Math.min(BOUNDS.z1, b.z));
  for (const o of theCity().near(b.x, b.z)) if (o.h > b.y + up && o.from < b.y + 2.4) {
    const dx = b.x - o.x, dz = b.z - o.z; if (o.hz) { const px = o.hx + r - Math.abs(dx), pz = o.hz + r - Math.abs(dz); if (px <= 0 || pz <= 0) continue; if (px < pz) b.x += Math.sign(dx || 1) * px; else b.z += Math.sign(dz || 1) * pz; } else { const e = hyp(dx, dz) || 1e-3, m = o.hx + r; if (e < m) { b.x = o.x + (dx / e) * m; b.z = o.z + (dz / e) * m; } }
  }
  // up on the highway the edge holds you; under a slope that is too low you stay out
  let on = null; for (const D of DECKS) { const h = deckAt(D, x, z), u = D.x ? b.x : b.z, v = (D.x ? b.z : b.x) - D.at, edge = WIDE - r; if (Math.abs(v) > WIDE + r || u < D.a || u > D.b) continue; const H = Math.min(DECK, ((u - D.a) / RAMP) * DECK, ((D.b - u) / RAMP) * DECK); if (b.y > H - 1 && b.y < H + 1.1 && H > 1.2) { if (Math.abs(v) <= edge) { on = 'free'; break; } on = on ?? [D, Math.sign(v) * edge]; } else if (H > b.y + up + 0.3 && H < b.y + 3 && h !== null) { const to = Math.sign(v || 1) * (WIDE + r); if (D.x) b.z = D.at + to; else b.x = D.at + to; } }
  if (on && on !== 'free') { const [D, v] = on; if (D.x) b.z = D.at + v; else b.x = D.at + v; }
  for (const K of KICKS) if (Math.abs(b.x - K.x) < 14 && Math.abs(b.z - K.z) < 14) { const h = kickAt(K, b.x, b.z); if (h === null || h <= b.y + up) continue; const [dx, dz] = DIR[K.d], u = (b.x - K.x) * dx + (b.z - K.z) * dz, v = (b.x - K.x) * dz - (b.z - K.z) * dx, pu = K.l / 2 + 0.05 - u, pv = K.w + 0.05 - Math.abs(v); if (pu < pv) { b.x += dx * pu; b.z += dz * pu; } else { const q = Math.sign(v || 1) * pv; b.x += dz * q; b.z -= dx * q; } }
  const nx = b.x - x, nz = b.z - z, d = hyp(nx, nz); return d > 1e-6 ? [nx / d, nz / d] : null;
}
/** Would this spot hide the bird from the camera? */
export function cityBlocks(x, y, z) { if (x > HILL.x0 && z > HILL.z0 && y < hillAt(x, z) + 0.35) return true; for (const o of theCity().near(x, z)) if (o.h > y && o.from < y && o.kind !== 'trunk' && o.kind !== 'lamp' && over(o, x, z, 0.35)) return true; for (const D of DECKS) { const h = deckAt(D, x, z); if (h !== null && y < h + 0.3 && y > h - 1.2) return true; } return false; }
/** The streets the guide can say, all at the Edge. Playtown's and those of the other worlds are only written on the screen. */
export const ALL_STREETS = [...EDGE_AVENUES, ...EDGE_STREETS.slice(0, OLD_ROWS + 1)];
/** The street at a spot in the middle of one, or null. */
export const streetName = (x, z) => { const ix = Math.round(x / PITCH), iz = Math.round(z / PITCH); return Math.abs(x - ix * PITCH) < HALF ? AVENUES[ix - X0] ?? null : Math.abs(z - iz * PITCH) < HALF ? STREETS[iz - Z0] ?? null : null; };
/** The name of where you are, for the corner of the screen. */
export function whereAt(x, z) {
  const cx = Math.floor(x / PITCH), cz = Math.floor(z / PITCH), k = block(cx, cz) || (WORLD !== EDGE ? '' : cx < X0 && cz > -14 ? 'b' : '~'), ix = Math.round(x / PITCH), iz = Math.round(z / PITCH), street = Math.abs(x - ix * PITCH) < HALF + 1 && upStreet(ix, cz) ? AVENUES[ix - X0] : Math.abs(z - iz * PITCH) < HALF + 1 && sideStreet(cx, iz) ? STREETS[iz - Z0] : null;
  let area = DISTRICTS[k]; if (k === 'k' || k === 'J') for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { area = DISTRICTS[block(cx + a, cz + b)]; if (area) break; } if (WORLD === EDGE && cz >= Z0 + OLD_ROWS && 'tmovkq'.includes(k)) area = 'Playtown'; return { area: area ?? WORLDS[WORLD]?.at ?? 'The Edge', street };
}
