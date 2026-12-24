// The island of the battle royale: 2.2 km across, with hills, a volcano, a snowy peak, a desert, a swamp, roads, hamlets, and every Beak Ops map standing in it as a town.
// It is the same island every match, worked out once and kept. No rendering here; isleSet.js paints it. Whole-number hashes only, so every computer builds the same one.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { boxAt, mapOut, sortOut, zoneAt } from './arena.js';
import { landmarks } from './landmarks.js';
import { Kit, MAPS, raise } from './opsMaps.js';
import { Math, sq } from '../core/steady.js';

export const HALF = 1100, STEP = 10, SIDE = (HALF * 2) / STEP, ROAD = 4.6, WADE = -1.1;
const RSTEP = 4, RSIDE = (HALF * 2) / RSTEP, FAR = 30, len = (a, b) => Math.sqrt(a * a + b * b), smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const hash = (x, y, k) => { let h = (Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(k, 974634777)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
function noise(x, y, k) { const i = Math.floor(x), j = Math.floor(y), u = smooth(x - i), v = smooth(y - j), a = hash(i, j, k), b = hash(i + 1, j, k), c = hash(i, j + 1, k), d = hash(i + 1, j + 1, k); return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; }
const fbm = (x, y, k) => (noise(x, y, k) * 8 + noise(x * 2.03, y * 2.03, k + 1) * 4 + noise(x * 4.1, y * 4.1, k + 2) * 2 + noise(x * 8.3, y * 8.3, k + 3)) / 15;

/** Regions and how far each one spreads. Meadow is whatever is left. */
export const REGIONS = [['snow', -470, 690, 400], ['lava', 540, -600, 400], ['desert', -560, -520, 450], ['swamp', -820, 90, 330], ['moon', 560, 720, 300]];
const PEAK = [-640, 560, 270, 135], CONE = [470, -660, 235, 150, 46, 104], LAKE = [250, -300, 125];
/** Towns: which Beak Ops map, what it is called here, and where. */
export const TOWNS = [
  ['estate', 'Squawky Estates', -170, 130], ['shoebox', 'Shoebox Square', 20, -90], ['disco', 'Dizzy Disco', 420, 330], ['cathedral', 'Cuckoo Cathedral', -330, 380], ['icefort', 'Frosty Fort', -390, 760], ['trenches', 'Trampled Trenches', 70, 640], ['moon', 'Mooncrust Crater', 560, 700],
  ['docks', 'Drumstick Docks', 860, 130], ['railyard', 'Rattling Railyard', 500, -110], ['foundry', 'Fiery Foundry', 760, -410], ['gallery', 'Groovy Gallery', 60, -640], ['motel', 'Moulting Motel', -590, -470], ['mangrove', 'Muddy Mangrove', -780, 60],
];
const NAMES = ['Shrimp Shacks', 'Kooky Camp', 'Beakside Barns', 'Pebble Pit', 'Twiggy Towers', 'Honky Hamlet', 'Goose Gulch', 'Wader Watch', 'Talon Terrace', 'Egghead Inn', 'Plume Park', 'Fluff Farm', 'Cluck Corner', 'Gizzard Gap', 'Puddle Place', 'Squab Square', 'Roost Ridge', 'Nest Nook', 'Flap Flats', 'Moulty Mill', 'Birdbath Bay', 'Crumb Court', 'Drizzle Dell', 'Peck Point'];

// ---------- hamlets, out of the same boxes as the towns
const chest = (K, x, z, y = 0) => K.spots.push([x, y, z, 1]), bit = (K, x, z, y = 0) => K.spots.push([x, y, z, 0]);
/** Four walls, two doors, two windows and a flat roof you can stand on. turn: doors face x instead of z. up: stairs to the roof. */
function house(K, x, z, hx, hz, turn = false, up = false) {
  const H = 5, D = 1.7, wall = (a, b, c, d, h = H, kind = 'house') => K.box(x + (turn ? b : a), z + (turn ? a : b), turn ? d : c, turn ? c : d, h, kind), A = turn ? hz : hx, B = turn ? hx : hz;
  for (const k of [-1, 1]) { const s = (A - D) / 2; wall(-(D + s), k * B, s, 0.4); wall(D + s, k * B, s, 0.4); const q = (B - 1.9) / 2; wall(k * A, -(1.9 + q), 0.4, q + 0.4); wall(k * A, 1.9 + q, 0.4, q + 0.4); wall(k * A, 0, 0.4, 1.9, 1.7, 'sill'); }
  K.deck(x, z, hx + 0.6, hz + 0.6, 5.4); if (up) { const s = turn ? 1 : -1; if (turn) K.stairs(x - hx + 2.4, z + s * (hz + 0.6), 0, -s, 5.4); else K.stairs(x + s * (hx + 0.6), z - hz + 2.4, -s, 0, 5.4); chest(K, x + 1, z + 1, 5.4); }
  const i = turn ? 1 : 0; chest(K, x + (i ? hx - 2 : -hx + 1.4), z + (i ? -hz + 1.4 : hz - 2)); bit(K, x + (i ? -hx + 2.2 : hx - 1.8), z + (i ? hz - 1.8 : -hz + 2.2)); K.box(x + (i ? hx - 1.6 : hx - 1.4), z + (i ? hz - 1.4 : hz - 1.6), 0.8, 0.8, 1.5, 'crate');
}
const KINDS = [
  (K, r) => { house(K, -13, 9, 6, 5, false, true); house(K, 12, -8, 5, 6.5, true); house(K, -10, -12, 5, 5, true); K.box(4, 6, 2, 0.6, 1.7, 'bags').box(0, -2, 1, 1, 1.5, 'crate'); bit(K, 3, 2); bit(K, 15, 10); },
  (K, r) => { house(K, 0, 6, 10, 7, false, true); K.box(-4, 5, 1.5, 1.5, 3, 'crate').box(-6.8, 5, 1.2, 1.2, 1.5, 'crate').box(14, -10, 4.6, 1.5, 3.4, 'container').box(-14, -10, 1.5, 4.6, 3.4, 'container').box(-11.6, -12, 0.9, 0.9, 1.6, 'crate'); chest(K, 14, -13); bit(K, 3, 3); bit(K, -10, -8); bit(K, 0, -12); },
  (K, r) => { K.deck(0, 0, 4.4, 4.4, 8.4); for (const a of [-1, 1]) for (const b of [-1, 1]) K.box(a * 3.9, b * 3.9, 0.45, 0.45, 8, 'wall'); K.rail(0, 4.3, 4.4, 0.12, 8.4).rail(4.3, 0, 0.12, 4.4, 8.4).rail(-4.3, 0, 0.12, 4.4, 8.4); K.stairs(0, -4.4, 0, 1, 8.4); chest(K, 2, 2, 8.4); bit(K, -2, 1, 8.4); house(K, 14, 6, 5, 5, true); K.box(-12, 4, 2.2, 0.6, 1.7, 'bags').box(-12, -8, 1.1, 1.1, 1.5, 'crate'); bit(K, -12, 1); chest(K, -14, -8); },
  (K, r) => { for (let i = 0; i < 8; i++) K.box([10, 7, 0, -7, -10, -7, 0, 7][i], [0, 7, 10, 7, 0, -7, -10, -7][i], 0.9, 0.9, 4.6 + (i % 3), 'pillar'); K.box(0, 0, 2.2, 1.2, 1.3, 'crate'); chest(K, 0, 3); chest(K, 0, -3.4); bit(K, 5, 0); bit(K, -5, 1); house(K, -13, 14.5, 4.6, 4.6, false, true); bit(K, 14, -12); },
  (K, r) => { for (const [x, z] of [[-10, 0], [10, 0]]) { K.box(x, z + 6, 3, 0.8, 1.7, 'bags').box(x, z - 6, 3, 0.8, 1.7, 'bags'); K.box(x, z, 1.5, 4.6, 3.4, 'container').box(x + 2.5, z + 1, 0.9, 0.9, 1.6, 'crate'); } house(K, 0, 13, 6, 4.8, false, true); chest(K, 0, 0); bit(K, 14, 4); bit(K, -14, -4); bit(K, 4, -10); chest(K, -6, -12); },
];

let made = null;
/** Everything about the island that never changes. */
export function isle() {
  if (made) return made; const r = makeRng('the island'), rect = (p, x, z, m = 0) => Math.max(Math.abs(x - p.x) - p.hx, Math.abs(z - p.z) - p.hz) - m;
  const share = (x, z) => { const w = REGIONS.map(([, a, b, R], i) => clamp((1 - (len(x - a, z - b) + (fbm(x / 120, z / 120, 40 + i) - 0.5) * 190) / R) * 5, 0, 1)); const all = w.reduce((p, q) => p + q, 0); return { w, rest: Math.max(0, 1 - all), all: Math.max(1, all) }; };
  const raw = (x, z) => {
    const coast = 985 + (fbm(x / 240, z / 240, 9) - 0.5) * 330, e = (coast - len(x, z)) / 150; if (e < 0) return Math.max(-9, e * 22); const S = share(x, z), [snow, , sand, bog, moon] = S.w, in_ = smooth(e);
    let hill = Math.pow(fbm(x / 230, z / 230, 1), 1.5) * 62 * (1 - 0.72 * sand) * (1 - 0.9 * bog) * (1 - 0.5 * moon), h = 1.2 + in_ * (4 + hill);
    if (sand > 0) h += sand * in_ * smooth((fbm(x / 150, z / 150, 21) - 0.56) * 18) * 19; if (bog > 0) h += bog * in_ * (-1.5 - 3.4 * smooth((0.47 - fbm(x / 70, z / 70, 31)) * 14)); if (moon > 0) { const c = noise(x / 52, z / 52, 61); h += moon * (c > 0.7 ? -(c - 0.7) * 24 : c > 0.58 ? (c - 0.58) * 22 : 0); }
    const p = 1 - len(x - PEAK[0], z - PEAK[1]) / PEAK[2]; if (p > 0) h += PEAK[3] * Math.pow(p, 1.35) * (0.72 + 0.56 * fbm(x / 60, z / 60, 51)); const dv = len(x - CONE[0], z - CONE[1]), v = 1 - dv / CONE[2]; if (v > 0) h += CONE[3] * Math.pow(v, 1.15) * (0.86 + 0.28 * fbm(x / 45, z / 45, 71)); if (dv < 66) h = Math.min(h, CONE[5] - 3 + Math.max(0, dv - 42) * 1.3);
    const l = 1 - len(x - LAKE[0], z - LAKE[1]) / LAKE[2]; if (l > -0.45) h = h + (-5 - h) * smooth((l + 0.45) / 0.9); return snow ? h + snow * in_ * 6 : h;
  };
  // ---- where things stand. Hamlets take whatever room the towns leave.
  const places = TOWNS.map(([map, name, x, z]) => ({ map, name, x, z, hx: MAPS[map].hx, hz: MAPS[map].hz, town: true })); let tries = 0;
  while (places.length < TOWNS.length + NAMES.length && tries++ < 6000) { const p = { x: Math.round(r.range(-92, 92)) * 10, z: Math.round(r.range(-92, 92)) * 10, hx: 24, hz: 24 }, h = raw(p.x, p.z), rough = Math.max(...[[-30, -30], [30, -30], [30, 30], [-30, 30]].map(([a, b]) => Math.abs(raw(p.x + a, p.z + b) - h))); if (h < 3 || rough > 13 || len(p.x - CONE[0], p.z - CONE[1]) < 285 || len(p.x - LAKE[0], p.z - LAKE[1]) < 175 || places.some((q) => (q.town ? rect(q, p.x, p.z) < 95 : len(q.x - p.x, q.z - p.z) < 165))) continue; const i = places.length - TOWNS.length; places.push({ ...p, name: NAMES[i], kind: i % KINDS.length }); }
  for (const p of places) p.g = Math.round(clamp(raw(p.x, p.z), p.map === 'docks' ? 1.6 : 2.6, 44) * 10) / 10;
  const H = new Float32Array(sq(SIDE + 1)), at = (i, j) => i * (SIDE + 1) + j;
  for (let i = 0; i <= SIDE; i++) for (let j = 0; j <= SIDE; j++) { const x = i * STEP - HALF, z = j * STEP - HALF; let h = raw(x, z); for (const p of places) { const d = rect(p, x, z, 12); if (d < 75) h += (p.g - h) * (1 - smooth(d / 75)); } H[at(i, j)] = h; }
  const height = (x, z) => { const a = clamp((x + HALF) / STEP, 0, SIDE - 1e-6), b = clamp((z + HALF) / STEP, 0, SIDE - 1e-6), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, p = H[at(i, j)], q = H[at(i + 1, j + 1)]; if (u >= v) { const s = H[at(i + 1, j)]; return p + (s - p) * u + (q - s) * v; } const s = H[at(i, j + 1)]; return p + (s - p) * v + (q - s) * u; };

  // ---- roads: the shortest net that joins every town, and a few short cuts. They bend round whatever is in the way, and the ground is levelled under them.
  const towns = places.filter((p) => p.town), links = [], seen = new Set([0]), gap = (a, b) => len(a.x - b.x, a.z - b.z);
  while (seen.size < towns.length) { let best = null; for (const i of seen) towns.forEach((q, j) => { if (!seen.has(j) && (!best || gap(towns[i], q) < best[2])) best = [i, j, gap(towns[i], q)]; }); links.push(best); seen.add(best[1]); }
  towns.forEach((p, i) => towns.forEach((q, j) => { if (j > i && gap(p, q) < 520 && !links.some((l) => (l[0] === i && l[1] === j) || (l[0] === j && l[1] === i))) links.push([i, j, gap(p, q)]); }));
  const roads = links.map(([i, j], n) => {
    const a = towns[i], b = towns[j], m = Math.max(6, Math.round(gap(a, b) / 16)), nx = -(b.z - a.z) / gap(a, b), nz = (b.x - a.x) / gap(a, b); let P = Array.from({ length: m + 1 }, (_, k) => { const t = k / m, w = (noise(t * 3.1, n * 7.3, 81) - 0.5) * 130 * Math.min(1, t * 4, (1 - t) * 4); return { x: a.x + (b.x - a.x) * t + nx * w, z: a.z + (b.z - a.z) * t + nz * w }; });
    const off = (p, x, z, R) => { const d = len(p.x - x, p.z - z) || 1; if (d < R) { p.x = x + ((p.x - x) / d) * R; p.z = z + ((p.z - z) / d) * R; } };
    for (let q = 0; q < 60; q++) { P = P.map((p, k) => (k === 0 || k === m ? p : { x: (P[k - 1].x + 2 * p.x + P[k + 1].x) / 4, z: (P[k - 1].z + 2 * p.z + P[k + 1].z) / 4 })); if (q < 52) P.forEach((p, k) => { if (k === 0 || k === m) return; off(p, LAKE[0], LAKE[1], LAKE[2] + 45); off(p, CONE[0], CONE[1], CONE[2] + 20); off(p, PEAK[0], PEAK[1], 200); for (const t of places) if (t !== a && t !== b) off(p, t.x, t.z, t.town ? 78 : 42); }); }
    P.forEach((p) => { p.y = Math.max(2, height(p.x, p.z)); }); for (let q = 0; q < 26; q++) P = P.map((p, k) => (k === 0 || k === m ? p : { ...p, y: (P[k - 1].y + p.y + P[k + 1].y) / 3 })); return P;
  });
  const near = new Float32Array(sq(RSIDE + 1)).fill(FAR), lay = new Float32Array(sq(SIDE + 1)).fill(99), want = new Float32Array(sq(SIDE + 1));
  const along = (a, b, side, step, reach, each) => { const lo = (v) => clamp(Math.floor((v - reach + HALF) / step), 0, side), hi = (v) => clamp(Math.ceil((v + reach + HALF) / step), 0, side), dx = b.x - a.x, dz = b.z - a.z, L = dx * dx + dz * dz || 1; for (let i = lo(Math.min(a.x, b.x)); i <= hi(Math.max(a.x, b.x)); i++) for (let j = lo(Math.min(a.z, b.z)); j <= hi(Math.max(a.z, b.z)); j++) { const x = i * step - HALF, z = j * step - HALF, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / L, 0, 1); each(i * (side + 1) + j, len(x - a.x - dx * t, z - a.z - dz * t), t); } };
  for (const P of roads) for (let k = 1; k < P.length; k++) { along(P[k - 1], P[k], RSIDE, RSTEP, FAR, (i, d) => { if (d < near[i]) near[i] = d; }); along(P[k - 1], P[k], SIDE, STEP, 46, (i, d, t) => { if (d < lay[i]) { lay[i] = d; want[i] = P[k - 1].y + (P[k].y - P[k - 1].y) * t; } }); }
  for (let i = 0; i <= SIDE; i++) for (let j = 0; j <= SIDE; j++) { const n = at(i, j), d = lay[n]; if (d > 45) continue; const x = i * STEP - HALF, z = j * STEP - HALF, out = Math.min(...places.map((p) => rect(p, x, z, 12))); H[n] += (want[n] - H[n]) * (1 - smooth((d - 9) / 36)) * smooth(out / 40); }
  /** Metres to the middle of the nearest road, 30 at most. */
  const road = (x, z) => { const a = clamp((x + HALF) / RSTEP, 0, RSIDE - 1e-6), b = clamp((z + HALF) / RSTEP, 0, RSIDE - 1e-6), i = Math.floor(a), j = Math.floor(b), u = a - i, v = b - j, n = i * (RSIDE + 1) + j; return (near[n] * (1 - u) + near[n + RSIDE + 1] * u) * (1 - v) + (near[n + 1] * (1 - u) + near[n + RSIDE + 2] * u) * v; };
  const place = (x, z, m = 0) => places.find((p) => Math.abs(x - p.x) < p.hx + m && Math.abs(z - p.z) < p.hz + m);

  // ---- walls. Every place keeps its own boxes round its own middle as well, for finding a way about in it.
  const boxes = [], zones = [], pads = [], spots = [];
  places.forEach((p, i) => {
    const K = new Kit(); K.spots = []; const q = makeRng(`isle/${p.name}`); p.id = i;
    if (p.town) { const s = { rng: q }; raise(s, MAPS[p.map], q, true); p.local = { map: p.map, boxes: s.boxes.filter((b) => b.kind !== 'train'), zones: s.zones, pads: s.pads, posts: s.posts }; }
    else { KINDS[p.kind](K, q); p.local = { boxes: K.boxes, zones: null, pads: null, posts: K.posts }; }
    Object.assign(p.local, { hx: p.hx, hz: p.hz, tiers: true }); const L = p.local;
    if (p.town) { const n = MAPS[p.map].hx < 20 ? 9 : 16, decks = ['trenches', 'mangrove'].includes(p.map) ? [] : L.boxes.filter((b) => b.kind === 'deck'), free = (x, y, z) => !boxAt(L, x, y + 0.1, z, 0.95) && !zoneAt(L, x, z, y) && !K.spots.some((o) => len(o[0] - x, o[2] - z) < 6); for (let t = 0; K.spots.length < n && t < 900; t++) { const d = decks.length && t % 4 === 0 ? q.pick(decks) : null, x = d ? d.x + q.range(-0.7, 0.7) * d.hx : q.range(3 - p.hx, p.hx - 3), z = d ? d.z + q.range(-0.7, 0.7) * d.hz : q.range(3 - p.hz, p.hz - 3), y = d ? d.h : 0; if (d ? !boxAt(L, x, y + 0.1, z, 0.7) && !K.spots.some((o) => len(o[0] - x, o[2] - z) < 5) : free(x, y, z)) K.spots.push([x, y, z, K.spots.length % 3 === 0 ? 1 : 0]); } }
    // What stands round a town is solid as well. It gives way to a road and to the next place, and it stands on the ground, however that slopes.
    const all = p.town ? landmarks(p.map, p.hx, p.hz) : [], clash = (x, z) => road(x, z) < ROAD + 2 || height(x, z) < 0.6 || places.some((o) => o !== p && rect(o, x, z, 4) < 0); p.around = [];
    p.marks = all.map((q) => {
      const [, , hx, hz] = q.boxes.reduce((a, b) => (b[2] * b[3] > a[2] * a[3] ? b : a)), pts = []; for (let a = -1; a <= 1; a += 0.5) for (let c = -1; c <= 1; c += 0.5) pts.push([q.x + p.x + a * hx, q.z + p.z + c * hz]); if (pts.some(([x, z]) => clash(x, z))) return null;
      const y = Math.min(0, ...pts.map(([x, z]) => height(x, z) - p.g)); for (const [dx, dz, bx, bz, h, under = 0] of q.boxes) p.around.push({ x: q.x + dx, z: q.z + dz, hx: bx, hz: bz, h: h + y, y: under ? under + y : 0, kind: 'mark' }); return { y };
    });
    for (const b of p.around) boxes.push({ ...b, x: b.x + p.x, z: b.z + p.z, h: b.h + p.g, y: b.y ? b.y + p.g : p.g - 9, at: i });
    for (const b of L.boxes) boxes.push({ ...b, x: b.x + p.x, z: b.z + p.z, h: b.h + p.g, y: (b.y || 0) > 0 ? b.y + p.g : p.g - 2, at: i }); for (const z of L.zones ?? []) zones.push({ ...z, x: z.x + p.x, z: z.z + p.z, g: p.g }); for (const d of L.pads ?? []) pads.push({ ...d, x: d.x + p.x, z: d.z + p.z, y: p.g + (d.y || 0) });
    p.spots = K.spots.map(([x, y, z, c]) => ({ x: x + p.x, y: y + p.g, z: z + p.z, chest: !!c, at: i })).filter((o) => !boxAt(L, o.x - p.x, o.y - p.g + 0.72, o.z - p.z, 0.32)); spots.push(...p.spots);
  });
  zones.push({ x: CONE[0], z: CONE[1], hx: 30, hz: 30, kind: 'lava', g: CONE[5] });

  // ---- trees, rocks and the springs that throw you into the sky
  const wild = [], stood = boxes.filter((b) => b.kind === 'mark'), dry = (x, z, m) => !stood.some((b) => Math.abs(b.x - x) < b.hx + 3 + m && Math.abs(b.z - z) < b.hz + 3 + m) && height(x, z) > 1.7 && road(x, z) > ROAD + 2.2 + m && !places.some((p) => rect(p, x, z, 5 + m) < 0);
  const GROWS = [['pine', 0.62, 'rock'], ['stump', 0.3, 'spike'], ['cactus', 0.22, 'mesa'], ['shroom', 0.5, 'reed'], ['crystal', 0.24, 'rock']];
  for (let i = 0; i < 84; i++) for (let j = 0; j < 84; j++) {
    const x = (i + 0.15 + 0.7 * hash(i, j, 5)) * 26.2 - HALF, z = (j + 0.15 + 0.7 * hash(i, j, 6)) * 26.2 - HALF; if (!dry(x, z, 1.5)) continue; const S = share(x, z), h = height(x, z), k = S.w.reduce((b, v, n) => (v > (b < 0 ? 0.45 : S.w[b]) ? n : b), -1), [tree, thick, other] = k < 0 ? ['lolly', 0.5, 'rock'] : GROWS[k], wood = fbm(x / 130, z / 130, 91), luck = hash(i, j, 7), steep = Math.abs(height(x + 6, z) - h) + Math.abs(height(x, z + 6) - h) > 9;
    if (len(x - CONE[0], z - CONE[1]) < 70) continue; const kind = h < 4.4 && k !== 3 && luck < 0.5 ? 'palm' : luck < thick * (0.35 + 1.5 * smooth((wood - 0.36) * 5)) && !steep ? (k < 0 && hash(i, j, 8) < 0.16 ? 'shroom' : tree) : luck > 0.93 ? other : null; if (!kind) continue;
    const s = 0.8 + 0.55 * hash(i, j, 9), w = { rock: 1.7, mesa: 2.4, crystal: 0.9, spike: 1, reed: 0.5, shroom: 0.55 }[kind] ?? 0.42, tall = { rock: 2.1, mesa: 3.2, crystal: 4.6, spike: 4.2, reed: 2.4, cactus: 4.2, stump: 5.5 }[kind] ?? 6.5; wild.push({ kind, x, z, y: h, s, a: hash(i, j, 10) * 6.283 }); boxes.push({ x, z, hx: w * s, hz: w * s, h: h + tall * s, y: h - 3, kind: 'wild', at: -1 });
  }
  for (let t = 0; pads.filter((p) => p.sky).length < 18 && t < 900; t++) { const x = r.range(-880, 880), z = r.range(-880, 880), h = height(x, z); if (!dry(x, z, 4) || h > 90 || wild.some((w) => len(w.x - x, w.z - z) < 7) || pads.some((p) => p.sky && len(p.x - x, p.z - z) < 260)) continue; pads.push({ x, z, y: h, up: 44, dx: 0, dz: 0, sky: true }); }
  return (made = { half: HALF, H, height, land: (x, z) => Math.max(WADE, height(x, z)), road, near, share, places, boxes, zones, pads, spots, wild, roads, grid: sortOut(boxes, HALF), place, lava: { x: CONE[0], z: CONE[1], y: CONE[5], r: 45 } });
}
/** Ways round inside a place, worked out the first time somebody needs them. */
export function ways(p) { const L = p.local; if (!L.nodes) mapOut(L, 7); return L; }
