// Three kinds of places all over the open world: gas stations that fill your boost, shops with things sold nowhere else, and little secrets nobody tells you about outright. Where they are, what they look like and how they work.
import { today } from '../core/season.js';
import { EDGE, PITCH, WORLD, X0, Z0, onWorld } from './cityGrid.js';
import { WORLDS } from './worlds.js';
const { sin, cos, PI, hypot: hyp } = Math;

// ---------- gas stations
/** One chain: nine forecourts at the Edge, and one for every J on the other maps. You run in from the street in the west and out again on the other side. */
const EDGE_STATIONS = [['Downtown', 16, -419], ['Flotsam Beach', -488, -563], ['Airport', -206, -923], ['Hay Corner', 370, -923], ['Docks', 448, -276.4], ['Port Pelican', 736, -674], ['Sweetgrass', 1042, -350], ['Molasses', 882, -470], ['Featherbones', 154, -1102]].map(([at, x, z]) => ({ name: `Gulp & Go, ${at}`, x, z })), at = new Map();
/** The gas stations of the world of the moment. */
export let STATIONS = EDGE_STATIONS;
onWorld((id) => { if (WORLDS[id] && !at.has(id)) { const L = []; WORLDS[id].map.trim().split('\n').reverse().forEach((row, j) => [...row].forEach((k, i) => { if (k === 'J') L.push({ name: `Gulp & Go${L.length ? ` ${L.length + 1}` : ''}`, x: (X0 + i) * PITCH + 24, z: (Z0 + j) * PITCH + 26 }); })); at.set(id, L); } STATIONS = at.get(id) ?? EDGE_STATIONS; });
const BAY = [8.4, 6], RATE = 1.1;
export const stationAt = (b) => (b.y < 3 ? STATIONS.find((G) => Math.abs(b.x - G.x) < BAY[0] && Math.abs(b.z - G.z) < BAY[1]) ?? null : null);
/** Fills the tank of whoever is on a forecourt, running or on foot: from empty to full in about a second. */
export function refuel(s, b, dt) {
  const G = s.place.city && stationAt(b), R = b.race, full = b.S.race.tankMax, now = R ? R.tank : b.spare ?? 0.35; if (!G || now >= full) { b.pump = 0; return; }
  const next = Math.min(full, now + RATE * full * dt); if (R) R.tank = next; else b.spare = next; if ((b.pump = (b.pump ?? 0) - dt) <= 0) { b.pump = 0.13; s.tell(b, 'tick'); s.mark('gulp', b.x, 1.2, b.z); } if (next >= full) { s.tell(b, 'driftTier', { tier: 3 }); s.say(b, 'Boost tank full!', '#5ff0df'); }
}

// ---------- shops
/** Keepers stand in front, and are ordinary residents of the city (people.js). What they sell is in cosmetics.json under "map". */
export const STORES = {
  tall: { name: 'The Taller the Better', x: -56, z: -347 }, sunk: { name: 'Sunken Treasures', x: 442, z: -1139 }, bog: { name: 'The Soggy Bottom', x: 946, z: -1214 }, boot: { name: 'These Boots', x: 952, z: -677 }, kettle: { name: 'The Boiling Point', x: 808, z: -256 }, almanac: { name: 'The Almanac', x: -25, z: -25 },   // the last one sells what the season brings
};
for (const S of Object.values(STORES)) S.keep = [S.x + 2.6, S.z + 4.6, 0.25];

// ---------- secrets
/** how: 'press' takes n presses of Square, 'dance' a dance on the spot. say: what comes of each press. gift: what everybody gets to wear for it. */
export const EGGS = [
  { id: 'duck', name: 'The Rubber Duck', x: 32, z: -102, y: 0.5, r: 3.4, how: 'press', n: 3, label: 'Squeak the rubber duck', say: ['Squeak.', 'Squeak!', 'SQUEAK!'] },
  { id: 'phone', name: 'The Long-Distance Call', x: 1018, z: -998, y: 0, r: 3, how: 'press', n: 1, label: 'Answer the phone', say: ['"Is that you? Good. Wear this."'] },
  { id: 'saucer', name: 'The Crop Circle', x: 1126, z: -350, y: 0, r: 5, how: 'dance', say: ['They liked your dancing.'] },
  { id: 'button', name: 'The Red Button', x: -134, z: -923, y: 0, r: 2.8, how: 'press', n: 4, label: 'DO NOT PRESS', say: ['Nothing happens.', 'Still nothing.', 'It does say do not press.', 'Fine. You win.'] },
  { id: 'gnome', name: 'The Gnome Who Got Away', x: 89, z: -341.6, y: 57.59, r: 3, how: 'press', n: 1, label: 'Say hello to the gnome', say: ['"I came up here for the quiet."'] },
  { id: 'crown', name: 'The Spatula in the Stone', x: 1018, z: -175, y: 0, r: 3, how: 'press', n: 5, label: 'Pull', say: ['It will not budge.', 'Was that a wobble?', 'Definitely a wobble.', 'Nearly...', 'All hail the ruler of breakfast!'] },
  { id: 'toaster', name: 'The Sunbathing Toaster', x: -488, z: -131, y: 0, r: 3, how: 'press', n: 2, label: 'Push the lever down', say: ['Tick, tick, tick...', 'Ding! Golden brown.'] },
  { id: 'mirror', name: 'The Halftime Show', x: 288, z: -144, y: 0, r: 8, how: 'dance', say: ['The crowd goes wild. There is no crowd.'] },
];
export const EGG_PAY = 150, ALL_EGGS = 1000;
/** What sits under your button, for nearest(). A secret stays where it is once you have found it. */
export function nearEgg(s, b, try1) { if (s.eggs) EGGS.forEach((E, i) => { if (E.how === 'press' && Math.abs(b.y - E.y) < 2.2) try1('egg', i, E.label, E.x, E.z, E.r); }); }
const found = (s, b, i) => { if (s.eggs.includes(i)) return; s.eggs.push(i); s.mark('egg', EGGS[i].x, EGGS[i].y + 1.6, EGGS[i].z, { id: b.id, who: b.human, i }); s.tell(b, 'driftTier', { tier: 3 }); };
export function pokeEgg(s, b, i) { const E = EGGS[i]; b.poke = b.poke?.[0] === i ? [i, b.poke[1] + 1] : [i, 1]; const k = Math.min(b.poke[1], E.n); s.say(b, E.say[k - 1], '#ffe9a8'); s.tell(b, 'tick'); if (k >= E.n) { b.poke = null; found(s, b, i); } }
/** Someone dancing in the right place. */
export function danceEggs(s, b, dt) { if (!s.eggs) return; const i = b.finished && b.grounded ? EGGS.findIndex((E) => E.how === 'dance' && Math.abs(b.y - E.y) < 1.5 && hyp(b.x - E.x, b.z - E.z) < E.r) : -1; if (i < 0 || s.eggs.includes(i)) { b.jig = 0; return; } b.jig = (b.jig ?? 0) + dt; if (b.jig > 1.8) { b.jig = 0; s.say(b, EGGS[i].say[0], '#ffe9a8'); found(s, b, i); } }

// ---------- what they look like
const GLOW = { glow: 1.15 };
function station({ add, d }, { x, z }) {
  d('box', '#4a4062', x, 0.03, z, 16.8, 0.06, 12); for (const e of [-1, 1]) { d('box', '#ffd21f', x, 0.07, z + e * 5.7, 16.8, 0.04, 0.22); d('box', '#5ff0df', x, 0.07, z + e * 3.2, 9, 0.04, 0.3, GLOW); for (const [q, r] of [[-3, 0.6], [-3, -0.6]]) d('box', '#5ff0df', x + q + 6.6, 0.08, z + e * 3.2 + r * 0.9, 2.2, 0.04, 0.3, { ry: r * 1.2, glow: 1.15 }); }
  for (const e of [-1, 1]) { add('leg', x + e * 5.6, z, 0.32, 0.32, 6.3, { c: '#fff8ea' }); d('box', '#e8d8f0', x + e * 2.4, 0.12, z, 2.6, 0.24, 1.8); add('leg', x + e * 2.4, z, 0.62, 0.46, 2.2, { c: '#ff3f97' }); d('dome', '#ff3f97', x + e * 2.4, 2.2, z, 0.62, 0.5, 0.46); d('ball', '#5ff0df', x + e * 2.4, 3, z, 0.42, 0.42, 0.42, GLOW); for (const f of [-1, 1]) { d('box', '#fff8ea', x + e * 2.4, 1.55, z + f * 0.48, 0.86, 0.6, 0.06, { glow: 1.05 }); d('ring', '#2a0d3f', x + e * 2.4 + 0.72, 1, z + f * 0.2, 0.4, 0.55, 0.8); } }
  add('hutb', x, z, 7.6, 5.4, 7.1, { from: 6.3, c: '#fff8ea' }); d('box', '#ff3f97', x, 6.7, z, 15.5, 0.34, 11.1, GLOW); for (let i = 0; i < 6; i++) d('box', '#fffbe0', x - 5 + (i % 3) * 5, 6.27, z + (i > 2 ? 3 : -3), 1.8, 0.08, 0.9, { glow: 1.2 });
  d('tube', '#5ff0df', x, 9.1, z, 1.05, 3.8, 1.05, GLOW); d('dome', '#5ff0df', x, 11, z, 1.05, 0.9, 1.05, GLOW); d('tube', '#ff3f97', x, 12, z, 0.42, 0.7, 0.42); d('box', '#fff8ea', x, 9, z, 2.16, 1.1, 2.16); d('hoop', '#ffd21f', x, 9.4, z, 3.2, 3.2, 3.2, { glow: 1.2 });   /* a giant bottle of boost on the roof, to steer by */
  add('leg', x - 7.6, z + 5.2, 0.2, 0.2, 9.6, { c: '#e8d8f0' }); d('box', '#2a0d3f', x - 7.6, 9.6, z + 5.2, 0.5, 3.2, 3.6); for (const e of [-1, 1]) { d('box', '#ffd21f', x - 7.6 + e * 0.28, 10.3, z + 5.2, 0.08, 0.7, 2.9, { glow: 1.2 }); d('box', '#5ff0df', x - 7.6 + e * 0.28, 9.2, z + 5.2, 0.08, 0.5, 2.2, GLOW); }
}
const STORE = {
  // a top hat, two floors high
  tall({ add, d }, x, z) { d('tube', '#2a1540', x, 0.2, z, 6, 0.4, 6); add('step', x, z, 5.8, 0, 0.4, { hide: true }); add('stack', x, z, 4.2, 0, 9, { hide: true }); d('tube', '#3a1d5a', x, 4.7, z, 4.2, 8.6, 4.2); d('tube', '#ff3f97', x, 1.5, z, 4.28, 1.5, 4.28, { glow: 1.05 }); d('tube', '#3a1d5a', x, 9.1, z, 4.6, 0.4, 4.6); d('tube', '#5ff0df', x, 9.35, z, 3.9, 0.12, 3.9, GLOW); d('box', '#ffd21f', x - 1.4, 2, z + 4.1, 2, 3.2, 0.5, { glow: 1.1 }); d('box', '#2a0d3f', x - 1.4, 1.8, z + 4.3, 1.5, 2.8, 0.3); for (let i = 0; i < 7; i++) d('gem', ['#ffd21f', '#5ff0df', '#ff3f97'][i % 3], x - 3 + i, 6.6, z + Math.sqrt(17.6 - (i - 3) ** 2) + 0.1, 0.26, 0.5, 0.2, { glow: 1.25 }); },
  // a diving helmet that somebody very large took off
  sunk({ add, d }, x, z) { add('stack', x, z, 4.4, 0, 8, { hide: true }); d('tube', '#8a5a2a', x, 0.6, z, 4.6, 1.2, 4.6); d('ball', '#c98a3a', x, 4.4, z, 4.4, 4.1, 4.4); d('donut', '#a86f2c', x, 1.4, z, 3.6, 3.6, 2.2, { rx: PI / 2 }); for (const [a, r] of [[0, 1.7], [1.5, 1.2], [-1.5, 1.2]]) { const u = x + sin(a) * 4, v = z + cos(a) * 4; d('ring', '#8a5a2a', u, 4.9, v, r, r, 2.4, { ry: a }); d('ball', '#5ff0df', x + sin(a) * 3.75, 4.9, z + cos(a) * 3.75, r * 0.95, r * 0.95, 0.7, { ry: a, glow: 1.05 }); for (let i = 0; i < 6; i++) d('ball', '#ffcf6a', u + cos(a) * cos(i * 1.047) * r * 1.02, 4.9 + sin(i * 1.047) * r * 1.02, v - sin(a) * cos(i * 1.047) * r * 1.02, 0.17); } d('tube', '#a86f2c', x, 8.7, z, 0.7, 1, 0.7); for (let i = 0; i < 5; i++) d('ball', '#bff4ff', x + sin(i * 2) * 0.8, 9.8 + i * 0.9, z + cos(i * 2) * 0.8, 0.2 + i * 0.06, 0.2 + i * 0.06, 0.2 + i * 0.06, GLOW); for (const e of [-1, 1]) { d('cone', '#ff7a8a', x + e * 4.9, 0.9, z + 2.6, 0.5, 1.8, 0.5); d('ball', '#ffd21f', x + e * 5.2, 0.3, z + 1.6, 0.5, 0.3, 0.5); } },
  // a toadstool with a lamp inside
  bog({ add, d }, x, z) { add('stack', x, z, 3, 0, 5, { hide: true }); d('taper', '#f4e6c8', x, 2.5, z, 3.1, 5, 3.1); d('dome', '#d8344a', x, 4.7, z, 6.4, 4.2, 6.4); d('tube', '#f8d8b0', x, 4.66, z, 6.2, 0.14, 6.2); for (let i = 0; i < 12; i++) { const a = i * 2.4, r = 2 + (i % 4) * 1.15, y = 4.7 + 4.2 * Math.sqrt(Math.max(0.02, 1 - (r / 6.4) ** 2)); d('ball', '#fffaf0', x + sin(a) * r, y, z + cos(a) * r, 0.62, 0.3, 0.62); } d('box', '#6a3a24', x - 1, 1.6, z + 2.85, 1.7, 3, 0.5); d('ball', '#ffd21f', x - 0.45, 1.6, z + 3.15, 0.12); d('ball', '#fff0a0', x + 1.3, 3, z + 2.65, 0.5, 0.5, 0.3, GLOW); for (let i = 0; i < 9; i++) d('ball', '#d8ff7a', x + sin(i * 1.7) * (4 + (i % 3)), 1.4 + (i % 4) * 0.7, z + cos(i * 1.7) * (4 + (i % 3)), 0.12, 0.12, 0.12, { glow: 1.4 }); },
  // a boot for a bird about forty metres tall
  boot({ add, d }, x, z) { add('step', x, z + 0.2, 5, 2.6, 3, { hide: true }); add('stack', x - 2.6, z, 2.7, 0, 9.4, { hide: true }); d('tube', '#a8502a', x - 2.6, 5.6, z, 2.6, 7.6, 2.6); d('ball', '#a8502a', x + 1.6, 1.9, z, 3.9, 1.9, 2.5); d('box', '#5a2a18', x + 0.6, 0.25, z, 9.4, 0.5, 4.2); d('box', '#5a2a18', x - 3.6, 0.7, z, 2.6, 1.4, 4); d('hoop', '#ffd21f', x - 2.6, 9.4, z, 2.62, 2.62, 4, { rx: PI / 2, glow: 1.05 }); for (const e of [-1, 1]) { d('star', '#ffd21f', x - 2.6, 6.2, z + e * 2.55, 1.05, 1.05, 0.3, { glow: 1.1 }); d('box', '#c96a3a', x - 2.6 + e * 2.5, 9.4, z, 0.4, 1.8, 0.9); } d('box', '#ffe9a0', x + 0.3, 1.6, z + 2.4, 1.6, 2.4, 0.5, { glow: 1.05 }); d('ring', '#d8dce8', x - 5.6, 1.6, z, 0.9, 0.9, 1.6, { ry: 0 }); for (let i = 0; i < 8; i++) d('cone', '#d8dce8', x - 5.6 + sin(i * 0.785) * 1.1, 1.6 + cos(i * 0.785) * 1.1, z, 0.13, 0.5, 0.13, { rz: -i * 0.785 }); },
  // a round house with a tree growing out of the roof, which knows what time of year it is; the twelve lights over the door are the months
  almanac({ add, d }, x, z) {
    const m = today().getMonth(), k = Math.floor(((m + 1) % 12) / 3), C = [['#f6fbff', '#dcecff', '#bfe0ff'], ['#ffb0d0', '#ff8fbe', '#ffe0ec'], ['#4fbf5a', '#7ed060', '#ffcf3a'], ['#ff7a1f', '#e0402a', '#ffc02a']][k];
    add('stack', x, z, 3.9, 0, 5, { hide: true }); add('step', x, z, 5, 0, 0.35, { hide: true }); d('tube', '#e8d8b0', x, 0.18, z, 5, 0.36, 5); d('tube', '#fff3d8', x, 2.6, z, 3.8, 4.8, 3.8); d('tube', '#8a5a36', x, 0.8, z, 3.92, 1, 3.92); d('taper', ['#7fb0e0', '#5fae5a', '#e0a83a', '#a8502a'][k], x, 5.6, z, 4.9, 1.6, 4.9); d('tube', C[1], x, 4.85, z, 4.95, 0.18, 4.95);
    for (let i = 0; i < 12; i++) { const a = (i - 5.5) * 0.17; d('ball', i === m ? '#ffd21f' : ['#8fc8ff', '#ff9ac8', '#7ed060', '#ff9a4a'][Math.floor(((i + 1) % 12) / 3)], x + sin(a) * 3.95, 4.1, z + cos(a) * 3.95, i === m ? 0.34 : 0.19, i === m ? 0.34 : 0.19, i === m ? 0.34 : 0.19, { glow: i === m ? 1.3 : 0.9 }); }
    d('box', '#6a3a24', x - 0.9, 1.75, z + 3.65, 1.7, 3, 0.4); d('ball', '#ffd21f', x - 0.35, 1.7, z + 3.92, 0.11); d('ball', '#fff0a0', x + 1.5, 2.6, z + 3.35, 0.7, 0.7, 0.3, GLOW); d('ring', '#8a5a36', x + 1.5, 2.6, z + 3.5, 0.72, 0.72, 1.2);
    d('taper', '#7a4f32', x, 8, z, 0.8, 5, 0.8); for (let i = 0; i < 5; i++) { const a = i * 1.257; d('tube', '#7a4f32', x + sin(a) * 1.2, 10, z + cos(a) * 1.2, 0.2, 3, 0.2, { ry: a, rx: 0.85, order: 'YXZ' }); d('ball', C[i % 2], x + sin(a) * 2.6, 11.3, z + cos(a) * 2.6, 1.9, 1.5, 1.9); } d('ball', C[0], x, 12.7, z, 2.4, 1.8, 2.4);
    for (let i = 0; i < 22; i++) { const a = i * 2.4, r = 1.4 + (i % 4) * 1.05, y = 10.2 + (i % 5) * 0.85; d(k === 3 ? 'leaf' : k === 0 ? 'star' : 'ball', C[2], x + sin(a) * r, y, z + cos(a) * r, k === 0 ? 0.3 : 0.26, k === 0 ? 0.3 : 0.26, k === 0 ? 0.1 : k === 3 ? 0.08 : 0.26, { ry: a, glow: k === 0 ? 1.15 : 1 }); } for (let i = 0; i < 14; i++) { const a = i * 2.4, r = 5.4 + (i % 4) * 0.7; d(k === 3 ? 'leaf' : 'ball', C[i % 3], x + sin(a) * r, 0.06, z + cos(a) * r, 0.34, k === 3 ? 0.34 : 0.05, k === 3 ? 0.05 : 0.34, k === 3 ? { rx: PI / 2, rz: a } : {}); }
  },
  // a kettle that never quite goes off the boil
  kettle({ add, d }, x, z) { add('stack', x, z, 4.2, 0, 7, { hide: true }); d('ball', '#3f8fb0', x, 3.7, z, 4.3, 3.5, 4.3); d('tube', '#2a5a72', x, 0.5, z, 3.6, 1, 3.6); d('dome', '#d8344a', x, 6.6, z, 2.5, 1.1, 2.5); d('ball', '#ffd21f', x, 8, z, 0.6); d('taper', '#3f8fb0', x + 5, 4.6, z, 0.9, 3.6, 0.9, { rz: -0.8 }); d('arch', '#2a2233', x, 6.6, z, 3.5, 3.9, 3); for (let i = 0; i < 5; i++) d('ball', '#ffffff', x + 6.9 + i * 0.5, 6.6 + i * 1.1, z + sin(i) * 0.4, 0.4 + i * 0.16, 0.4 + i * 0.14, 0.4 + i * 0.16); d('ball', '#ffe9a0', x - 1.2, 3.4, z + 3.95, 1.2, 1.5, 0.5, { glow: 1.08 }); for (let i = 0; i < 9; i++) { const a = i * 0.698; d('cone', i % 2 ? '#ff7a14' : '#ffd21f', x + sin(a) * 4.2, 0.6, z + cos(a) * 4.2, 0.42, 1.2 + (i % 3) * 0.3, 0.42, { glow: 1.25 }); } },
};
const EGG = {
  duck({ d }, x, z) { d('ball', '#ffd21f', x, 0.8, z, 0.62, 0.45, 0.8); d('ball', '#ffd21f', x, 1.42, z + 0.42, 0.4); d('cone', '#ff7a14', x, 1.38, z + 0.9, 0.17, 0.34, 0.17, { rx: PI / 2 }); for (const e of [-1, 1]) d('ball', '#17151f', x + e * 0.2, 1.54, z + 0.74, 0.06); },
  phone({ add, d }, x, z) { add('leg', x, z - 0.4, 0.8, 0.8, 4, { hide: true }); for (const a of [-1, 1]) for (const b of [-1, 1]) d('box', '#d8242f', x + a * 0.74, 2, z - 0.4 + b * 0.74, 0.16, 4, 0.16); d('box', '#d8242f', x, 0.1, z - 0.4, 1.7, 0.2, 1.7); d('box', '#d8242f', x, 4.1, z - 0.4, 1.8, 0.4, 1.8); d('box', '#fff8d0', x, 4.12, z - 0.4, 1.4, 0.24, 1.84, GLOW); d('box', '#d8242f', x, 2, z - 1.12, 1.5, 3.8, 0.1); d('box', '#17151f', x, 2.4, z - 0.98, 0.7, 0.9, 0.24); d('box', '#ffd21f', x, 2.95, z - 0.84, 0.8, 0.18, 0.2, GLOW); d('ball', '#fff0a0', x, 3.7, z - 0.4, 0.2, 0.2, 0.2, GLOW); },
  saucer({ d }, x, z) { for (const r of [2, 4.4, 6.6]) d('ring', '#d8c860', x, 0.05, z, r, r, 1.2, { rx: PI / 2 }); d('tube', '#d8c860', x, 0.04, z, 1.1, 0.06, 1.1); for (let i = 0; i < 6; i++) { const a = i * 1.047; d('tube', '#d8c860', x + sin(a) * 6.6, 0.05, z + cos(a) * 6.6, 0.9, 0.06, 0.9); } },
  button({ add, d }, x, z) { add('leg', x, z, 0.6, 0.6, 1.2, { c: '#ffd21f' }); d('tube', '#2a0d3f', x, 1.25, z, 0.5, 0.12, 0.5); d('dome', '#ff1f2f', x, 1.3, z, 0.42, 0.36, 0.42, { glow: 1.1 }); d('box', '#fff8ea', x, 2.7, z - 0.7, 2, 0.8, 0.1); d('box', '#ff1f2f', x, 2.7, z - 0.64, 1.6, 0.14, 0.06); d('box', '#8a94a4', x, 1.3, z - 0.75, 0.1, 2.6, 0.1); },
  gnome({ d }, x, z, y) { d('taper', '#2f8dff', x, y + 0.45, z, 0.42, 0.9, 0.42); d('ball', '#f4c8a0', x, y + 1.05, z, 0.32); d('ball', '#ffffff', x, y + 0.82, z + 0.2, 0.3, 0.36, 0.2); d('cone', '#e0243a', x, y + 1.62, z, 0.36, 0.95, 0.36); d('ball', '#f0a080', x, y + 1.05, z + 0.33, 0.08); d('tube', '#a8805a', x + 1.3, y + 0.3, z, 0.5, 0.1, 0.5); d('tube', '#fff8ea', x + 1.3, y + 0.46, z, 0.16, 0.22, 0.16); },
  crown({ add, d }, x, z) { add('step', x, z, 0.9, 0.8, 1, { hide: true }); d('rock', '#9a94a8', x, 0.45, z, 1.15, 0.8, 1); d('tube', '#c8ccd8', x, 1.7, z, 0.07, 1.5, 0.07); d('box', '#c8ccd8', x, 2.7, z, 0.6, 0.8, 0.07); for (const e of [-1, 0, 1]) d('box', '#5a5468', x + e * 0.16, 2.7, z, 0.06, 0.5, 0.09); d('tube', '#ffe9a0', x, 0.05, z, 1.7, 0.05, 1.7, { glow: 1.05 }); },
  toaster({ add, d }, x, z) { d('box', '#ff7ab0', x, 0.06, z, 2.4, 0.08, 3.8); d('box', '#fff8ea', x, 0.08, z, 0.5, 0.08, 3.8); add('leg', x, z, 0.65, 0.42, 1, { hide: true }); d('box', '#d8dce8', x, 0.6, z, 1.3, 0.85, 0.85); for (const e of [-1, 1]) d('box', '#c9883a', x, 1.1, z + e * 0.18, 0.8, 0.5, 0.14); for (const e of [-1, 1]) d('box', '#17151f', x + e * 0.26, 0.76, z + 0.44, 0.4, 0.24, 0.06); d('box', '#17151f', x, 0.8, z + 0.44, 0.9, 0.06, 0.06); d('box', '#17151f', x + 0.7, 0.76, z, 0.2, 0.1, 0.24); d('tube', '#fff8ea', x + 1.9, 1.6, z - 1, 0.07, 3.2, 0.07); d('cone', '#ffd21f', x + 1.9, 3.3, z - 1, 2, 0.8, 2); },
  mirror({ d }, x, z) { d('tube', '#ff3f97', x, 0.08, z, 2, 0.08, 2, { glow: 1.05 }); d('star', '#ffd21f', x, 0.14, z, 1.6, 1.6, 0.05, { rx: PI / 2, glow: 1.1 }); },
};
/** Puts all of it into the city. H: the helpers of theCity(). Always last, so that nobody's list of shrimps or finished things shifts. */
export function citySpots(H) { STATIONS.forEach((G) => station(H, G)); if (WORLD !== EDGE) return; for (const [k, S] of Object.entries(STORES)) STORE[k](H, S.x, S.z - 0.8); for (const E of EGGS) EGG[E.id](H, E.x, E.z, E.y); }
