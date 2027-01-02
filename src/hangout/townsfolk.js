// The birds of the streets, in every one of the ten worlds. Each has a home, a job, a place for lunch and somewhere to go afterwards, and walks between them all day; others run errands in the traffic. No drawing.
//   Where somebody is follows from the clock alone, so nothing about it has to be sent over a LAN. Only who has been disturbed is kept: s.wild (what they are doing instead) and s.late (how far behind their day they are).
import { clamp, wrapAngle } from '../core/math.js';
import { COLS, PITCH, ROWS, X0, Z0, block, cityFloor, cityWalls, hillAt, onRoad, sideStreet, upStreet, wetAt, SAFE_R, WORLD } from './city.js';
import { EDGE, inWorld, onWorld, perWorld } from './cityGrid.js';
import { WORLDS } from './worlds.js';

const hyp = Math.hypot, TAU = Math.PI * 2, W = 25.4, SIDE = [[1, 0], [0, 1], [-1, 0], [0, -1]];
/** How many walk and drive in the world of the moment: every world has more of them than the one before. */
export let WALKERS = 1200, DRIVERS = 130, ALL = WALKERS + DRIVERS; export const WILD = 48;
onWorld((id) => { const W = WORLDS[id]; WALKERS = W?.walkers ?? 1200; DRIVERS = W?.drivers ?? 130; ALL = WALKERS + DRIVERS; });
/** The name a citizen is remembered by, in the save too. Those of the Edge were first and are only called by their number. */
export const idOf = (i, world = WORLD) => (world === EDGE ? `c${i}` : `${world}-c${i}`);
/** Whose name that is: { world, i }, or null when it is somebody else's. */
export function citizen(id) { const m = /^(?:(\w+)-)?c(\d+)$/.exec(id ?? ''); if (!m || (m[1] && !WORLDS[m[1]])) return null; const world = m[1] ?? EDGE, i = +m[2], n = WORLDS[world]; return i < (n ? n.walkers + n.drivers : 1330) ? { world, i } : null; }
/** The bird with that name, wherever it lives. */
export function folkBy(id) { const c = citizen(id); return c && inWorld(c.world, () => theFolk()[c.i] ?? null); }
const rnd = (n) => { const v = Math.sin(n * 57.31 + 19.17) * 41758.137; return v - Math.floor(v); }, pick = (L, n) => L[Math.floor(rnd(n) * L.length) % L.length];
const FIRST = ['Marge', 'Otis', 'Pearl', 'Cliff', 'Dot', 'Hank', 'Ginger', 'Walt', 'Fern', 'Rufus', 'Olive', 'Stan', 'Mabel', 'Gus', 'Hazel', 'Ray', 'Ivy', 'Chet', 'Wanda', 'Lloyd', 'Bea', 'Vern', 'Poppy', 'Earl', 'Cora', 'Buddy', 'Trudy', 'Milo', 'Nell', 'Ike', 'Roz', 'Clyde', 'June', 'Ollie', 'Vera', 'Sal', 'Tess', 'Monty', 'Edna', 'Dex'], LAST = ['Puddle', 'Beakman', 'Plume', 'Shanks', 'Wader', 'Featherby', 'Marsh', 'Dabbler', 'Spoonbill', 'Reed', 'Quill', 'Brine', 'Loon', 'Teal', 'Crestwell', 'Drake', 'Heronson', 'Swan', 'Pinkley', 'Egret', 'Finch', 'Gosling', 'Mudd', 'Rookery', 'Stilt', 'Tern', 'Wingate', 'Coop'];
/** What there is to do in each part of town: working there, eating there, and spending an evening there. */
const WORK = { t: ['balancing the books at Egret & Sons', 'typing at the Department of Puddles', 'selling insurance against foxes', 'running the lifts at Plume Tower', 'answering phones at Channel Five'], m: ['cutting feathers at Shear Delight', 'selling records at Spin Doctor', 'stacking shelves at the Pick & Peck', 'mending shoes', 'dressing windows'], h: ['unloading shrimp', 'driving a crane', 'counting crates', 'painting a hull'], i: ['canning shrimp', 'watching a gauge', 'fixing the big mixer'], q: ['selling melons', 'squeezing juice', 'selling hats'], a: ['waving planes in', 'polishing a propeller'], o: ['teaching the piano', 'delivering the post', 'sweeping the steps'], g: ['parking birds'], f: ['stacking hay'], e: ['carrying cases at the Coral Crown', 'polishing the neon', 'mixing something pink'], r: ['stirring the molasses', 'running the general store', 'ringing the noon bell'], l: ['changing sheets at the motel', 'selling bait', 'winding the big wheel'], y: ['mending a net', 'renting out boats', 'counting pelicans'], n: ['cutting cane', 'mending the sprinkler'], p: ['watching for smoke', 'chopping wood'], z: ['fixing a roof', 'painting a front door'], J: ['pumping gas', 'wiping windscreens'] };
const EAT = { q: ['having a shrimp roll by the fountain', 'arguing over the price of a melon'], m: ['having lunch at the counter', 'queueing for noodles'], o: ['having tea with a cousin'], b: ['eating an ice cream'], c: ['having a picnic'], t: ['eating a sandwich standing up'], k: ['having a snack in the park'], e: ['having brunch at three in the afternoon'], r: ['having pie at the counter'], l: ['eating fries in the car park'], y: ['having grilled shrimp on the dock'], p: ['toasting something on a stick'], z: ['having soup on the doorstep'], u: ['having lunch on a bench'], J: ['eating a gas station sandwich'] };
const PLAY = { b: ['working on a tan', 'watching the waves', 'looking for shells'], c: ['feeding the ducks', 'taking the air', 'writing a poem about reeds'], k: ['watching the game', 'meeting a friend', 'practising a dance'], q: ['people-watching', 'listening to the fountain'], m: ['window shopping', 'looking for new boots'], o: ['visiting Grandma'], v: ['admiring the hedges'], t: ['meeting somebody under the clock'], x: ['building a sand flamingo', 'getting a tan on one side'], e: ['being seen', 'watching the neon come on'], y: ['watching the sun go down', 'waiting for a bite'], r: ['listening to the band rehearse'], l: ['trying to win a plush shrimp'], p: ['listening to the trees'], z: ['visiting a cousin'], u: ['sitting on a bench', 'watching the birds go by', 'practising a dance'] };
const GOING = ['off to work: ', 'off to lunch: ', 'off for some fun: ', 'going home'];
const SAY = {
  flee: ['Run!', 'Somebody\'s got a gun!', 'Not today!', 'Where are the police?', 'My heart!', 'I\'m too pink to die!'], plead: ['Don\'t shoot!', 'Take the hat! It\'s a good hat!', 'I have eggs at home!', 'Easy now. Easy.'],
  leap: ['Whoa!', 'Watch it!', 'Road hog!', 'My hat!', 'Slow down!', 'I\'m walking here!', 'Lunatic!', 'Mind the pavement!'], down: ['Squawk!', 'Oof!', 'My good leg!', 'Aaagh!'], up: ['I saw your number, Pinky!', 'That was my lunch!', 'You\'ll hear from my lawyer!', 'Forty years on these legs. Forty!', 'Every single day.', 'I\'m fine. I\'m fine!'], gawk: ['Did you see that?', 'Somebody call somebody!', 'Oh, the poor thing!', 'That\'s going in the paper.'], cheer: ['Do it again!', 'What a jump!', 'Woooo!', 'That\'s Tony\'s crew!', 'Look at those legs go!'], honk: ['All right, all right!', 'Same to you!', 'Where\'s the fire?'], huff: ['Excuse you!', 'Do you mind?', 'Personal space, please.'], wait: ['Move it!', 'I\'m on the clock here!', 'Any day now!', 'The light\'s not getting any greener!'], dance: ['Oh, I know this one!', 'Finally, some culture.', 'Watch my left foot!'],
};
const HELLO = ['Can\'t stop.', 'Lovely legs.', 'Good morning.', 'Hello there!', 'Oh! It\'s you.', 'Afternoon.', 'You\'re the racer!'];

const mid = (cx, cz) => [(cx + 0.5) * PITCH, (cz + 0.5) * PITCH];
/** A point on the pavement round a block, u from 0 to 4: the whole numbers are the corners. */
const rim = (cx, cz, u) => { const [x, z] = mid(cx, cz), q = Math.floor(u) & 3, f = (u - Math.floor(u)) * 2 - 1; return q === 0 ? [x + W * f, z - W] : q === 1 ? [x + W, z + W * f] : q === 2 ? [x - W * f, z + W] : [x - W, z - W * f]; };
const CORNER = { '-1-1': 0, '1-1': 1, '11': 2, '-11': 3 };
function round(cx, cz, u, k) { const out = []; let d = ((k - u) % 4 + 4) % 4; if (d <= 2) for (let c = Math.floor(u) + 1; c <= u + d + 1e-6; c++) out.push(rim(cx, cz, c % 4)); else { d = 4 - d; for (let c = Math.ceil(u) - 1; c >= u - d - 1e-6; c--) out.push(rim(cx, cz, ((c % 4) + 4) % 4)); } return out; }
/** On foot from one place to another: round the block to the corner, along the streets, over the crossings. */
function way(a, b) {
  const [ax, az] = mid(a.cx, a.cz), [bx, bz] = mid(b.cx, b.cz), P = [a.in ?? a.at, a.at]; if (a.cx === b.cx && a.cz === b.cz) { const c = Math.round(b.u) % 4; P.push(...round(a.cx, a.cz, a.u, c)); } else {
    const sx = Math.sign(bx - ax) || (rnd(a.u + b.u) > 0.5 ? 1 : -1), sz = Math.sign(bz - az) || (rnd(a.u * 3 + b.u) > 0.5 ? 1 : -1); P.push(...round(a.cx, a.cz, a.u, CORNER[`${sx}${sz}`])); const ex = Math.sign(ax - bx) || sx, ez = Math.sign(az - bz) || sz; const first = rnd(a.u * 7 + b.u * 5) > 0.5; if (first) P.push([ax + sx * W, bz + ez * W]); else P.push([bx + ex * W, az + sz * W]); P.push([bx + ex * W, bz + ez * W]); const from = CORNER[`${ex}${ez}`]; P.push(...round(b.cx, b.cz, b.u, from).reverse()); }
  P.push(b.at, b.in ?? b.at); return P.filter((p, i) => !i || hyp(p[0] - P[i - 1][0], p[1] - P[i - 1][1]) > 0.05);
}
const clear = (P) => { for (let i = 1; i < P.length; i++) { const [x0, z0] = P[i - 1], [x1, z1] = P[i], n = Math.ceil(hyp(x1 - x0, z1 - z0) / 1.5); for (let k = 0; k <= n; k++) { const o = { x: x0 + ((x1 - x0) * k) / n, y: 0, z: z0 + ((z1 - z0) * k) / n }; if (cityWalls(o, 0.35)) return false; if (hyp(o.x, o.z) < (SAFE_R ? SAFE_R + 2 : 50) || wetAt(o.x, o.z) || hillAt(o.x, o.z) > 0) return false; } } return true; };
const measure = (pts) => { const at = [0]; for (let i = 1; i < pts.length; i++) at.push(at[i - 1] + hyp(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return at; };
/** A spot in a block: at a door on the pavement, or somewhere on the grass, the sand or the square. */
function spot(cx, cz, n) { const u = 0.15 + Math.floor(rnd(n) * 4) + rnd(n + 1) * 0.7, k = block(cx, cz), at = rim(cx, cz, u), S = { cx, cz, u, at, k }; if ('qbckxy'.includes(k)) { const [x, z] = mid(cx, cz); for (let i = 0; i < 5; i++) { const a = rnd(n + i * 3.1) * TAU, r = (k === 'q' ? 10.5 : 13) + rnd(n + i * 1.7) * (k === 'q' ? 3 : 9), q = [x + Math.sin(a) * r, z + Math.cos(a) * r]; if (clear([at, q])) { S.in = q; break; } } } return S; }

/** Everybody and their day, worked out once for each world. */
export const theFolk = perWorld(() => {
  const away = WORLD !== EDGE, near = (cx, cz, r, ok, n) => { const L = []; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) if ((i || j) && ok[block(cx + i, cz + j)]) L.push([cx + i, cz + j]); return L.length ? pick(L, n) : null; }, homes = []; for (let j = 0; j < ROWS; j++) for (let i = 0; i < COLS; i++) { const k = block(i + X0, j + Z0), many = { t: 5, m: 5, o: 5, v: 2, q: 5, k: 3, b: 2, h: 1, i: 1, e: 9, r: 6, l: 5, y: 5, p: 1, n: 1, z: 7, u: 3, J: 1 }[k] ?? 0; for (let q = 0; q < many; q++) homes.push([i + X0, j + Z0]); }
  const list = [], loops = [];
  for (let id = 0, tries = 0; id < WALKERS && tries < 24000; tries++) {
    const n = tries * 7.77 + 3, [hx, hz] = homes[Math.floor(rnd(n) * homes.length)], w = near(hx, hz, 3, WORK, n + 1), e = w && near(w[0], w[1], 2, EAT, n + 2), p = e && near(e[0], e[1], 2, PLAY, n + 3); if (!p) continue; const S = [spot(hx, hz, n + 10), spot(w[0], w[1], n + 11), spot(e[0], e[1], n + 12), spot(p[0], p[1], n + 13)], pace = 1.8 + rnd(n + 4) * 1.5, legs = []; let t = 0, ok = true;
    const does = [null, pick(WORK[S[1].k], n + 5), pick(EAT[S[2].k], n + 6), pick(PLAY[S[3].k], n + 7)];
    for (let i = 0; i < 4 && ok; i++) { const a = S[i], b = S[(i + 1) % 4], q = a.in ?? a.at, stay = [18, 46, 26, 40][i] * (0.7 + rnd(n + 20 + i)); const [mx, mz] = mid(a.cx, a.cz); legs.push({ t, stay: true, x: q[0], z: q[1], psi: a.in ? rnd(n + 30 + i) * TAU : Math.atan2(q[0] - mx, q[1] - mz) + (rnd(n + i) > 0.5 ? Math.PI : 0), does: i ? does[i] : 'just stepping out' }); t += stay; const pts = way(a, b); if (!clear(pts)) { ok = false; break; } const at = measure(pts); legs.push({ t, pts, at, does: i === 3 ? GOING[3] : GOING[i] + does[i + 1], work: i === 0 }); t += at.at(-1) / pace; }
    if (!ok) continue; list.push({ id, name: `${pick(FIRST, n + 40)} ${pick(LAST, n + 41)}`, legs, total: t, pace, off: rnd(n + 42) * t, ink: Math.floor(rnd(n + 43) * 8), hat: Math.floor(rnd(n + 44) * 7), size: 0.82 + rnd(n + 45) * 0.3, voice: rnd(n + 46) * 2 - 1 }); id++;
  }
  for (let tries = 0; loops.length < DRIVERS && tries < 4000; tries++) { // round a few blocks in the right-hand lane
    const n = tries * 3.33 + 700, i0 = X0 + Math.floor(rnd(n) * COLS), i1 = i0 + 1 + Math.floor(rnd(n + 1) * 4), j0 = Z0 + Math.floor(rnd(n + 2) * ROWS), j1 = j0 + 1 + Math.floor(rnd(n + 3) * 4); if (i1 > X0 + COLS || j1 > Z0 + ROWS || (!away && ([i0, i1].includes(2) || [j0, j1].includes(-4)))) continue; let ok = true; for (let i = i0; i < i1; i++) if (!sideStreet(i, j0) || !sideStreet(i, j1)) ok = false; for (let j = j0; j < j1; j++) if (!upStreet(i0, j) || !upStreet(i1, j)) ok = false; if (!ok) continue;
    const cw = rnd(n + 4) > 0.5, g = cw ? 4.3 : -4.3, x0 = i0 * PITCH + g, x1 = i1 * PITCH - g, z0 = j0 * PITCH + g, z1 = j1 * PITCH - g, pts = cw ? [[x0, z0], [x1, z0], [x1, z1], [x0, z1], [x0, z0]] : [[x0, z0], [x0, z1], [x1, z1], [x1, z0], [x0, z0]], at = measure(pts), pace = 8.5 + rnd(n + 5) * 5; const does = pick(['late for a meeting', 'delivering a parcel', 'driving the kids to swimming', 'racing the clock', 'looking for a parking space', away ? 'on the way to the gas station' : 'on the way to the airport', 'taking the long way home', away ? 'training for the Flamingo Cup' : 'training for the Edge Cup'], n + 6);
    loops.push({ id: WALKERS + loops.length, name: `${pick(FIRST, n + 40)} ${pick(LAST, n + 41)}`, legs: [{ t: 0, pts, at, does }], total: at.at(-1) / pace, pace, off: rnd(n + 7) * 500, ink: Math.floor(rnd(n + 8) * 8), hat: rnd(n + 9) > 0.6 ? 5 : 0, size: 0.95 + rnd(n + 10) * 0.2, voice: rnd(n + 11) * 2 - 1, fast: true });
  }
  return [...list, ...loops];
});
/** Where bird F is at a moment of its own clock. out: { x, z, psi, v, leg }. */
export function dayOf(F, clock, out = {}) {
  let t = (clock + F.off) % F.total; if (t < 0) t += F.total; let L = F.legs[F.legs.length - 1]; for (let i = F.legs.length - 1; i >= 0; i--) if (F.legs[i].t <= t) { L = F.legs[i]; break; } out.leg = L; if (L.stay) { out.x = L.x; out.z = L.z; out.psi = L.psi; out.v = 0; return out; }
  const d = Math.min((t - L.t) * F.pace, L.at.at(-1)); let i = 1; while (i < L.at.length - 1 && L.at[i] < d) i++; const [x0, z0] = L.pts[i - 1], [x1, z1] = L.pts[i], l = L.at[i] - L.at[i - 1] || 1, u = clamp((d - L.at[i - 1]) / l, 0, 1); out.x = x0 + (x1 - x0) * u; out.z = z0 + (z1 - z0) * u; out.psi = Math.atan2(x1 - x0, z1 - z0); out.v = F.pace;
  const left = L.at[i] - d, turn = F.fast ? 3 : 0.9; if (left < turn && i < L.pts.length - 1) { const [x2, z2] = L.pts[i + 1], a = Math.atan2(x2 - x1, z2 - z1); out.psi += wrapAngle(a - out.psi) * 0.5 * (1 - left / turn); } const gone = d - L.at[i - 1]; if (gone < turn && i > 1) { const [xa, za] = L.pts[i - 2], a = Math.atan2(x0 - xa, z0 - za); out.psi += wrapAngle(a - out.psi) * 0.5 * (1 - gone / turn); } return out;
}

// ---------- being disturbed
const views = new WeakMap(), tmp = {};
/** Where everybody is now, refreshed a slice at a time. Kept beside the simulation, because it can always be worked out again. */
export function crowdOf(s) { let V = views.get(s); if (!V) { theFolk(); V = { x: new Float32Array(ALL), z: new Float32Array(ALL), at: 0 }; views.set(s, V); for (let i = 0; i < ALL; i++) place(s, V, i); } return V; }
const place = (s, V, i) => { const w = s.wild[i]; if (w) { V.x[i] = w.x; V.z[i] = w.z; return; } const F = theFolk()[i]; if (!F) { V.x[i] = 1e6; return; } dayOf(F, s.time - (s.late[i] ?? 0), tmp); V.x[i] = tmp.x; V.z[i] = tmp.z; };
/** The next n of them, brought up to date. */
export function refresh(s, n) { const V = crowdOf(s); for (let k = 0; k < n; k++) { place(s, V, V.at); V.at = (V.at + 1) % ALL; } return V; }
/** Exactly where one of them is, and what they are up to. */
export function lifeOf(s, i, out = {}) { const w = s.wild[i], F = theFolk()[i]; if (w) { out.x = w.x; out.z = w.z; out.psi = w.a; out.v = w.v; out.st = w.st; out.t = w.t; out.y = w.y ?? 0; out.leg = null; return out; } dayOf(F, s.time - (s.late[i] ?? 0), out); out.st = null; out.y = 0; return out; }
export const folkInit = (s) => { s.wild = {}; s.late = {}; };

/** Takes somebody out of their day. */
export function upset(s, i, st, o = {}) {
  let w = s.wild[i]; if (w && !o.next && (w.st === 'gone' || (w.st === 'down' && st !== 'down' && st !== 'gone') || (w.st === st && w.t < 1))) return w; if (!w) { if (Object.keys(s.wild).length >= WILD) { const old = st === 'gone' || st === 'down' ? Object.keys(s.wild).find((k) => ['flee', 'back', 'gawk', 'cheer'].includes(s.wild[k].st)) : null; if (!old) return null; home(s, +old, s.wild[old]); } const c = s.time - (s.late[i] ?? 0); dayOf(theFolk()[i], c, tmp); w = s.wild[i] = { x: tmp.x, z: tmp.z, a: tmp.psi, v: 0, y: 0, c, st, t: 0 }; }
  Object.assign(w, { st, t: 0, dx: 0, dz: 0 }, o); const L = SAY[o.words ?? st]; if (L && o.quiet !== true) w.say = L[Math.floor(s.rng.range(0, 1) * L.length) % L.length]; else if (o.say) w.say = o.say; return w;
}
/** Everybody near a place, nearest first, up to n. */
export function around(s, x, z, r, n = 12) { const V = crowdOf(s), L = []; for (let i = 0; i < ALL; i++) { const dx = V.x[i] - x, dz = V.z[i] - z; if (Math.abs(dx) < r && Math.abs(dz) < r) { const d = hyp(dx, dz); if (d < r) L.push([d, i]); } } return L.sort((a, b) => a[0] - b[0]).slice(0, n); }
const GONE = { leap: 0.55, down: 3.2, up: 2.4, gawk: 3.2, cheer: 2.6, honk: 0.9, huff: 1.8, chat: 5, dance: 4, plead: 2.6, meet: 5.5, row: 5.5 };

export function folkStep(s, dt) {
  const V = refresh(s, 110);
  for (const b of s.birds) {
    if (b.act || b.ride) continue; const fast = b.speed > 9, driving = !!b.race && !b.walk; b.stunt = !b.grounded && b.race ? Math.max(b.stunt ?? 0, b.airTime) : b.stunt ?? 0;
    for (const [, i] of around(s, b.x, b.z, fast ? 24 : 12, 10)) {
      const w = s.wild[i], F = theFolk()[i]; if (!w) place(s, V, i); const dx = V.x[i] - b.x, dz = V.z[i] - b.z, d = hyp(dx, dz) || 1e-3; if (w?.st === 'down' || w?.st === 'gone' || (w?.y ?? 0) > 1 || b.y > 2.2) continue;
      if (d < 1.25) { if (driving && b.speed > 5.5) continue; const over = 1.25 - d; b.x -= (dx / d) * over * 0.6; b.z -= (dz / d) * over * 0.6; if (!w && b.speed > 3 && !F.fast) upset(s, i, 'huff', { a: Math.atan2(-dx, -dz) }); continue; }
      if (fast && !w && !F.fast) { const v = b.speed, ahead = (dx * b.vx + dz * b.vz) / v, side = (dx * b.vz - dz * b.vx) / v; if (ahead > 0 && ahead < v * 0.62 && Math.abs(side) < 2) { const k2 = Math.sign(side || 1); upset(s, i, 'leap', { dx: (b.vz / v) * k2 * 7.5, dz: (-b.vx / v) * k2 * 7.5, vy: 4.4, quiet: s.rng.range(0, 1) > 0.55 }); s.mark('yelp', V.x[i], 2, V.z[i], { voice: F.voice }); } }
      else if (!w && b.finished && d < 9 && !F.fast) upset(s, i, 'dance', { a: Math.atan2(-dx, -dz), quiet: s.rng.range(0, 1) > 0.35 });
    }
    if (b.grounded && b.stunt > 0) { if (b.stunt > 0.9) for (const [, i] of around(s, b.x, b.z, 30, 9)) if (!s.wild[i] && !theFolk()[i].fast) upset(s, i, 'cheer', { a: Math.atan2(b.x - V.x[i], b.z - V.z[i]), quiet: s.rng.range(0, 1) > 0.4 }); b.stunt = 0; }
    // whoever is running behind you waits, for a while
    for (const [d, i] of around(s, b.x, b.z, 9, 6)) { const F = theFolk()[i]; if (!F?.fast || s.wild[i] || b.y > 2) continue; lifeOf(s, i, tmp); const dx = b.x - tmp.x, dz = b.z - tmp.z, sx = Math.sin(tmp.psi), sz = Math.cos(tmp.psi), ahead = dx * sx + dz * sz, side = Math.abs(dx * sz - dz * sx); if (ahead > 0.5 && ahead < 7 && side < 1.6 && (b.vx * sx + b.vz * sz) < F.pace) { s.late[i] = (s.late[i] ?? 0) + dt; if (!b.toldOf || s.time - b.toldOf > 6) { b.toldOf = s.time; upset(s, i, 'wait', { a: tmp.psi }); s.mark('toot', tmp.x, 2, tmp.z, { voice: F.voice }); } } void d; }
  }
  for (const m of s.marks) if (m.type === 'honk' && !m.heard) { m.heard = true; for (const [, i] of around(s, m.x, m.z, 13, 5)) if (!s.wild[i] && !theFolk()[i].fast) upset(s, i, 'honk', { vy: 3, a: Math.atan2(m.x - V.x[i], m.z - V.z[i]), quiet: s.rng.range(0, 1) > 0.5 }); }
  for (const key of Object.keys(s.wild)) {
    const i = +key, w = s.wild[i], F = theFolk()[i]; w.t += dt; if (w.vy || w.y > 0) { w.y = Math.max(0, w.y + (w.vy ?? 0) * dt); w.vy = (w.vy ?? 0) - 22 * dt; if (w.y <= 0) w.vy = 0; }
    if (w.dx || w.dz) { w.x += w.dx * dt; w.z += w.dz * dt; const n2 = cityWalls(w, 0.5); if (n2) { w.dx *= -0.3; w.dz *= -0.3; } if (w.y <= 0) { const k = Math.exp(-(w.st === 'flee' ? 0 : 6) * dt); w.dx *= k; w.dz *= k; if (hyp(w.dx, w.dz) < 0.3) w.dx = w.dz = 0; } w.v = hyp(w.dx, w.dz); if (w.st === 'leap') w.a += wrapAngle(Math.atan2(w.dx, w.dz) - w.a) * Math.min(1, 9 * dt); } else if (w.st !== 'back') w.v = 0;
    const next = (st, o) => { const say = w.say; upset(s, i, st, { ...o, next: true }); delete w.next; delete w.quiet; delete w.words; if (o.say === undefined && o.quiet) w.say = say; };
    if (w.st === 'gone') { if (w.t > 14 && (w.t > 45 || !s.birds.some((b) => hyp(b.x - w.x, b.z - w.z) < 45))) home(s, i, w); }
    else if (w.st === 'wait') { const near = s.birds.some((b) => hyp(b.x - w.x, b.z - w.z) < 7); if (w.t > 2.2 || !near) home(s, i, w); }
    else if (w.st === 'flee') { if (w.t > (w.long ?? 7)) { w.dx = w.dz = 0; next('back', { quiet: true }); } else if (w.t - (w.turn ?? 0) > 1.1) { w.turn = w.t; const a = Math.atan2(w.dx, w.dz) + s.rng.range(-0.5, 0.5); w.dx = Math.sin(a) * 6.4; w.dz = Math.cos(a) * 6.4; w.a = a; } }
    else if (w.st === 'back') { // on the way back to where they were interrupted
      dayOf(F, w.c, tmp); const dx = tmp.x - w.x, dz = tmp.z - w.z, d = hyp(dx, dz); if (d < 0.5 || (w.t > 9 && !s.birds.some((b) => hyp(b.x - w.x, b.z - w.z) < 70)) || w.t > 40) { home(s, i, w); continue; } w.v = Math.min(3.4, d * 3); const a = Math.atan2(dx, dz) + (w.side ?? 0); w.a += wrapAngle(a - w.a) * Math.min(1, 8 * dt); w.x += Math.sin(a) * w.v * dt; w.z += Math.cos(a) * w.v * dt; if (cityWalls(w, 0.5)) w.side = (w.side ?? 0) + dt * 5 * (i % 2 ? 1 : -1); else w.side = (w.side ?? 0) * Math.exp(-0.7 * dt);
    } else if (w.st !== 'fight' && w.t > (w.st === 'dance' && w.long ? w.long : GONE[w.st] ?? 3)) { if (w.st === 'down') next('up', { y: 0 }); else if (F.fast && w.st !== 'up') home(s, i, w); else next('back', { quiet: true, say: w.st === 'leap' || w.st === 'down' ? w.say : undefined }); }
    if (w.st === 'back' && w.t > 1.5) w.say = null;
  }
}
/** Back into the day, as much later as the trouble took. */
function home(s, i, w) { s.late[i] = Math.round((s.time - w.c) * 100) / 100; delete s.wild[i]; }
/** What you can do about somebody on the pavement: stop them and ask. */
export function nearFolk(s, b, try1) { if (b.speed > 6) return; for (const [, i] of around(s, b.x, b.z, 4, 6)) { const F = theFolk()[i], w = s.wild[i]; if (F.fast || (w && !['chat', 'back', 'meet', 'row'].includes(w.st))) continue; const V = crowdOf(s); try1('citizen', i, `Stop ${F.name.split(' ')[0]}`, V.x[i], V.z[i], 3.6); } }
export function greet(s, b, i) {
  const F = theFolk()[i], was = lifeOf(s, i, {}), L = was.leg ?? dayOf(F, s.wild[i]?.c ?? s.time, {}).leg, doing = L.does === GOING[3] ? 'I\'m on my way home.' : L.does.startsWith('off') ? `I'm ${L.does.replace(': ', '. ').replace(/\. (.)/, (_, c) => `, then I'm ${c}`)}.` : L.stay ? `I'm ${L.does}.` : `I'm ${L.does}.`;
  upset(s, i, 'chat', { a: Math.atan2(b.x - was.x, b.z - was.z), say: `${HELLO[Math.floor(s.rng.range(0, 1) * HELLO.length) % HELLO.length]} ${doing}` }); s.mark('chirp', was.x, 2, was.z, { voice: F.voice }); b.psi = Math.atan2(was.x - b.x, was.z - b.z);
}
/** One line about what somebody is up to, for when you stand close. */
export function doingOf(s, i) { const w = s.wild[i]; if (w) return { gone: 'late, for good', plead: 'begging', down: 'seeing stars', up: 'furious', leap: 'shaken', gawk: 'staring', cheer: 'impressed', dance: 'dancing', flee: 'running for it', chat: 'talking to you', meet: `talking to ${theFolk()[w.mate]?.name.split(' ')[0] ?? 'somebody'}`, row: `arguing with ${theFolk()[w.mate]?.name.split(' ')[0] ?? 'somebody'}`, wait: 'stuck in traffic', honk: 'startled', huff: 'offended', back: 'getting on with the day' }[w.st] ?? ''; return lifeOf(s, i, {}).leg.does; }
void cityFloor; void onRoad;
