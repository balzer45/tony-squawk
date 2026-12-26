// The insides of the buildings. Every door leads to a room of its own, laid out by what the building really is and how big it is. No drawing here.
// The rooms lie far away from the resort, side by side, so that only the one you are in has to be drawn.
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { FIX } from './fixtures.js';
import { CANTINA_CHAT, CHAT, KIND_OF, SAYS } from './roomKinds.js';
import { SHELF, WARES } from './wares.js';
const { sin, cos, PI, abs, floor, min, max, hypot: hyp } = Math;
export const FAR = 8000, SPACE = 72, WIDE = 40, BODY = 0.62, DOOR = 1.25, REACH = 1.9;
/** How often a piece may stand in one room; what is not named here: three times. */
const OFTEN = { shelf: 12, rows: 99, booth: 8, diner: 9, parlor: 9, table: 9, rug: 1, basin: 9, stall: 8, washer: 9, locker: 6, cabinet: 9, pinball: 4, bookcase: 6, vat: 6, tank: 7, crates: 5, barrels: 4, toolwall: 4, prep: 4, desk: 5, glass: 6, bins: 6, plant: 4, bench: 4, cot: 4, stool: 4, hatwall: 4, hatstand: 4, rack: 6, tower: 5, files: 4, swordbench: 3, botbench: 3, cage: 5, easel: 5, car: 4, bunk: 4, mirror: 2, clock: 1, lamp: 2, bed: 2, tub: 1, tv: 1, piano: 1, organ: 1, jukebox: 1, fireplace: 1, gramophone: 1, fortune: 1, statue: 2, globe: 1, helm: 1, bell: 1, phone: 1, elevator: 1, keys: 1, menu: 2, typesign: 1, telescope: 1, projector: 1, popper: 1, icecase: 2, oven: 1, coffee: 1, soda: 1, engine: 1, pole: 1, djbooth: 1, holo: 2, tree: 1, sofa: 4, drums: 1, mic: 1, safe: 1, scale: 1, eyechart: 1, fridge: 3, stove: 3, balloons: 1, gum: 1 }, FILL = ['plant', 'bench', 'shelf', 'crates'];
const spotOf = (i) => [9000 + (i % WIDE) * SPACE, -2600 + floor(i / WIDE) * SPACE];
/** The doors and serving windows from data/rooms.json, with the hotel bedrooms added. */
export function makeRooms(D) {
  const rooms = D.rooms.map(([x, z, a, kind, name, land, w, d], i) => ({ i, x, z, a, kind, name, land, w, d, at: spotOf(i) }));
  for (const R of [...rooms]) if (R.kind === 'lobby' || R.kind === 'motel') { const i = rooms.length; rooms.push({ i, kind: 'suite', name: `${R.name}, room ${101 + (i % 7) * 100}`, land: R.land, w: 17, d: 16, at: spotOf(i), from: R.i }); R.up = i; }
  return { rooms, stands: D.stands.map(([x, z, a, land], i) => ({ i, x, z, a, land })) };
}
/** Where a piece reaches to, along x and z, from the way it is turned. */
const spread = (F, ry) => (abs(sin(ry)) > 0.7 ? [F.d / 2, F.w / 2] : [F.w / 2, F.d / 2]);
/** All pieces of a room, worked out once: { k, x, z, ry, hx, hz, h, n } in metres from the middle of the doorway, the room lies along +z. */
export function layout(R) {
  if (R.fix) return R.fix; const T = KIND_OF[R.kind], rng = makeRng(`ROOM ${R.i} ${R.kind}`), r = () => rng.next(), out = []; let n = 0; if (T.big) { R.w = max(R.w, 19); R.d = max(R.d, 18); } if (T.rows) { R.w = max(R.w, 16); R.d = max(R.d, 18); } if (T.must.length > 3) { R.w = max(R.w, 13); R.d = max(R.d, 13); } R.high = T.high ?? 5.8 + (R.i % 3) * 0.3; const W = R.w / 2, D = R.d;
  const clash = (q, gap) => out.some((o) => !FIX[o.k].soft && !FIX[q.k].soft && abs(o.x - q.x) < o.hx + q.hx + gap && abs(o.z - q.z) < o.hz + q.hz + gap), add = (k, x, z, ry, gap = 0.1, force = false) => { if (out.filter((o) => o.k === k).length >= (OFTEN[k] ?? 3)) return null; const F = FIX[k], [hx, hz] = spread(F, ry), q = { k, x, z, ry, hx, hz, h: F.h, n: n * 7 + R.i }; if (!force && (abs(x) + hx > W + 0.01 || z - hz < 0 || z + hz > D + 0.01 || (!F.soft && z - hz < 3.6 && abs(x) - hx < 2.1) || clash(q, gap))) return null; n++; q.j = out.length; out.push(q); return q; };
  const shuffled = (L) => L.map((k) => [r(), k]).sort((a, b) => a[0] - b[0]).map((q) => q[1]), must = shuffled(T.must);
  // the big pieces first: a round bar, a stage, a screen with rows of seats, or a counter
  let end = D; if (T.ring) add(T.ring, 0, D * 0.52, 0, 0, true);
  if (T.stage) { add('stagefront', 0, D - 1.75, PI, 0, true); end = D - 3.6; } else if (T.film) end = D - 2.4; else if (T.counter && !T.ring) { const q = add(T.counter, clamp((r() - 0.5) * (R.w - 9), -W + 4.2, W - 4.2), D - 3.6, PI, 0, true); if (abs(q.x) + q.hx > W - 1.5) q.x = 0; end = D - 5.6; }
  if (T.rows) { const wide = R.w > 19 ? [-3.7, 3.7] : R.w > 15.9 ? [0] : []; for (let z = 7.2; z < end - 2.6; z += 3) for (const x of wide) add('rows', x, z, 0, 0.1); }
  if (T.must.includes('mic') && T.stage) { must.splice(must.indexOf('mic'), 1); const F = FIX.mic; out.push({ k: 'mic', x: 0, z: D - 2.2, ry: PI, hx: F.w / 2, hz: F.d / 2, h: F.h, n: n++, j: out.length, up: 0.8 }); }
  // along the walls: first what has to be there, then whatever fits
  const sides = [], run = (L, ry, a, b, at) => { let u = a; const go = (k) => { const F = FIX[k]; if (u + F.w > b) return false; const [x, z] = at(u + F.w / 2, F.d / 2 + 0.12 + (F.keeper ? 2.2 : 0));   /* room for the DJ behind the desk */
    if (!add(k, x, z, ry, 0.12)) return false; u += F.w + 0.35 + r() * 0.5; return true; }; sides.push(() => { if (u >= b - 1) return false; for (let q = 0; q < must.length; q++) { if (['stool', 'car', 'engine', 'pole', 'holo', 'drums', 'pump', 'tree'].includes(must[q])) continue; if (go(must[q])) { must.splice(q, 1); return true; } } const S = shuffled(L); for (const k of [...S, ...(T.back === L || r() < 0.6 ? FILL.slice(0, 3) : [])]) if (go(k)) return true; u += 0.8; return true; }); };
  if (!T.stage && !T.film) run(T.back.length ? T.back : T.wall, PI, -W + 1.2, W - 1.2, (u, v) => [u, D - v]); run(T.wall, PI / 2, 1.6, end - 0.4, (u, v) => [-W + v, u]); run(T.wall, -PI / 2, 1.6, end - 0.4, (u, v) => [W - v, u]); run(['plant', ...T.wall], 0, -W + 0.3, -2.3, (u, v) => [u, v]); run(['plant', ...T.wall], 0, 2.4, W - 0.3, (u, v) => [u, v]);
  for (let go = true, k = 0; go && k < 60; k++) { go = false; for (const s of sides) if (s()) go = true; }
  // stools along the counter, then the middle of the room
  const C = out.find((q) => q.k === T.counter); if (C) for (let q = must.indexOf('stool'), i = 0; q >= 0; q = must.indexOf('stool'), i++) { must.splice(q, 1); add('stool', C.x + (i - 1) * 1.7, C.z - C.hz - 0.75, 0, 0); }
  for (let z = 5.4; z < end - 0.4; z += 0.7) for (const k of [...must, ...shuffled(T.mid ?? [])]) { const F = FIX[k], ry = [0, PI, PI / 2, -PI / 2][floor(r() * 4)], [hx] = spread(F, ry); for (const x of shuffled([-W * 0.42, 0, W * 0.42])) { if (abs(x) + hx > W - 2.2) continue; const big = must.includes(k); if (add(k, x, z + F.d / 2, ry, big ? 1.5 : 1.75)) { if (big) must.splice(must.indexOf(k), 1); break; } } }
  R.lost = must; if (R.i % 2 && !T.plain && !T.tiles) add('rug', 0, min(6, D * 0.4), 0, 0, true);
  // birds who are here already
  R.guests = []; const kinds = R.kind === 'cantina' ? ['alien', 'trooper', 'bandit', 'dark', 'frogKing', 'alien', 'yeti', 'pirate', 'robot', 'novice'] : ['bird']; for (let k = 0, tries = 0; k < (T.guests ?? 0) && tries < 200; tries++) { const x = (r() - 0.5) * (R.w - 3), z = 4.5 + r() * (D - 7); if (abs(x) < 1.4 && z < 6) continue; if (out.some((o) => !FIX[o.k].soft && abs(o.x - x) < o.hx + 1.2 && abs(o.z - z) < o.hz + 1.2) || R.guests.some((g) => hyp(g.x - x, g.z - z) < 2.6)) continue; R.guests.push({ kind: kinds[k % kinds.length], x, z, ry: r() * 6.28, c: ['#ff9ac8', '#ffc0a0', '#ff7ab0', '#ffd0e0', '#f58a9a'][floor(r() * 5)], says: k }); k++; }
  R.fix = out; reachable(R); return out;
}
/** Which pieces can be walked up to: floods the floor from the door. The others are only there to be looked at. */
function reachable(R) {
  const q = 0.4, W = R.w / 2, nx = Math.ceil(R.w / q), nz = Math.ceil(R.d / q), S = new Uint8Array(nx * nz), solid = [...R.fix.filter((o) => !FIX[o.k].soft && !o.up), ...keepers(R).map((k) => ({ x: k.x, z: k.z, hx: 0.5, hz: 0.5 })), ...R.guests.map((g) => ({ x: g.x, z: g.z, hx: 0.5, hz: 0.5 }))], free = (i, j) => { const x = (i + 0.5) * q - W, z = (j + 0.5) * q; if (abs(x) > W - BODY || z < BODY || z > R.d - BODY) return false; return !solid.some((o) => hyp(max(0, abs(x - o.x) - o.hx), max(0, abs(z - o.z) - o.hz)) < BODY + 0.04); }, Q = [[floor(W / q), floor(1.6 / q)]]; S[Q[0][1] * nx + Q[0][0]] = 1;
  while (Q.length) { const [i, j] = Q.pop(); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b; if (u < 0 || v < 0 || u >= nx || v >= nz || S[v * nx + u] || !free(u, v)) continue; S[v * nx + u] = 1; Q.push([u, v]); } }
  for (const o of R.fix) { o.ok = false; for (let j = 0; j < nz && !o.ok; j++) for (let i = 0; i < nx; i++) if (S[j * nx + i] && reachTo(o, (i + 0.5) * q - W, (j + 0.5) * q) < REACH - 0.3) { o.ok = true; break; } } R.walk = (x, z) => { const i = floor((x + W) / q), j = floor(z / q); return i >= 0 && j >= 0 && i < nx && j < nz && !!S[j * nx + i]; };
}
/** Who stands behind the counters. */
export function keepers(R) { const T = KIND_OF[R.kind], L = []; for (const o of R.fix) { const F = FIX[o.k]; if (!F.keeper) continue; if (F.ringbar) L.push({ kind: 'yolka', x: o.x, z: o.z - 2.1, ry: PI, j: o.j }); else L.push({ kind: F.keeper === true ? T.who ?? 'bird' : F.keeper, x: o.x - sin(o.ry) * 1.5, z: o.z - cos(o.ry) * 1.5, ry: o.ry, j: o.j }); } if (!L.length && T.who) { const o = R.fix.find((q) => FIX[q.k].h > 1 && !FIX[q.k].soft); if (o) { const spot = [[R.w / 2 - 3, 3.4], [-R.w / 2 + 3, 3.4], [R.w / 2 - 3, R.d * 0.6], [-R.w / 2 + 3, R.d * 0.6]].find(([x, z]) => !R.fix.some((q) => !FIX[q.k].soft && abs(q.x - x) < q.hx + 1.3 && abs(q.z - z) < q.hz + 1.3)); if (spot) L.push({ kind: T.who, x: spot[0], z: spot[1], ry: Math.atan2(-spot[0], 1 - spot[1] + 4), j: null }); } } return (R.folk = L); }
const reachTo = (o, x, z) => (FIX[o.k].ringbar ? abs(hyp(x - o.x, z - o.z) - 4.2) : hyp(max(0, abs(x - o.x) - o.hx), max(0, abs(z - o.z) - o.hz)));
export const roomOf = (s, b) => (b.room === null || b.room === undefined ? null : s.map.rooms?.[b.room] ?? null);
/** What is on offer at a piece: ids of WARES. */
export function offer(R, o) { const F = FIX[o.k], T = KIND_OF[R.kind]; if (o.k === 'order') return SHELF[T.menu ?? 'cafe']; if (F.act === 'eat') return SHELF[F.cat]; const mine = F.cat ?? (R.kind === 'gift' && o.n % 3 === 1 ? 'tour' : T.cat) ?? 'gifts'; return SHELF[F.cat === 'dress' && ['dress', 'crew'].includes(T.cat) ? T.cat : mine] ?? SHELF.gifts; }
const HINT = { take: 'choose, try it on, keep it', eat: 'choose, take it, bite', sit: 'and stay as long as you like', lie: 'five minutes. Ten.', game: 'three goes, stop the light in the middle', tune: 'it plays for everybody in here', mirror: 'and take off what you are wearing' };
/** What the button does here: { say, more }. */
export function label(s, b) {
  const N = b.near; if (!N) return null; if (N.door !== undefined) { const R = s.map.rooms[N.door]; return { say: `Go in: ${R.name}`, more: '' }; } if (N.stand !== undefined) return { say: 'Order at the window', more: '' }; if (N.out) return { say: roomOf(s, b)?.from === undefined ? 'Go outside' : 'Back to the lobby', more: '' }; const R = roomOf(s, b); if (!R) return null; if (N.guest !== undefined) return { say: 'Say hello', more: '' }; if (N.keeper !== undefined) return { say: 'Talk', more: '' };
  const o = layout(R)[N.fix], F = FIX[o.k], on = stateOf(s, R)[o.j]?.on ?? F.on ?? false; return { say: F.act === 'toggle' && on ? F.off : F.say, more: HINT[F.act] ?? '' };
}
export const stateOf = (s, R) => ((s.inside ??= {})[R.i] ??= { tune: 0, film: 0 });
/** Puts a bird just inside the door. */
export function enter(s, b, i, at = null) { const R = s.map.rooms[i], [X, Z] = R.at, k = s.birds.indexOf(b), side = ((k % 2) - 0.5) * (k ? 1.1 : 0); layout(R); b.room = i; b.seat = b.pick = b.game = b.near = b.wait = b.told = null; s.spawnAt(b, X + (at?.[0] ?? side), Z + (at?.[1] ?? 1.5), at?.[2] ?? 0); b.view = b.psi; b.tilt = 0.12; b.rest = 0.35; b.held.jump = b.held.dash = true; s.tell(b, 'door', { room: i }); }
/** And out again, in front of the building. */
export function exit(s, b) { const R = roomOf(s, b); b.seat = b.pick = b.game = b.near = b.told = null; if (R.from !== undefined) { const L = s.map.rooms[R.from], q = layout(L).find((o) => o.k === 'elevator'); return enter(s, b, R.from, q ? [q.x + sin(q.ry) * 1.5, q.z + cos(q.ry) * 1.5, q.ry] : null); } b.room = null; s.spawnAt(b, R.x + sin(R.a) * 1.9, R.z + cos(R.a) * 1.9, R.a); b.view = R.a; b.tilt = 0.2; b.rest = 0.35; b.held.jump = b.held.dash = true; s.tell(b, 'door', { room: null }); }
/** The walls and the furniture. Tables and counters can be jumped on. */
export function hold(s, b) {
  const R = roomOf(s, b), [X, Z] = R.at, W = R.w / 2; let x = b.x - X, z = b.z - Z; const push = (cx, cz, hx, hz, h) => { if (b.y > h - 0.4) return; const dx = x - cx, dz = z - cz, px = max(-hx, min(hx, dx)), pz = max(-hz, min(hz, dz)); let ux = dx - px, uz = dz - pz, d = hyp(ux, uz); if (d >= BODY) return; if (d > 1e-4) { x = cx + px + (ux / d) * BODY; z = cz + pz + (uz / d) * BODY; ux /= d; uz /= d; } else { const a = hx - abs(dx), c = hz - abs(dz); if (a < c) { ux = dx < 0 ? -1 : 1; uz = 0; x = cx + ux * (hx + BODY); } else { ux = 0; uz = dz < 0 ? -1 : 1; z = cz + uz * (hz + BODY); } } const v = b.vx * ux + b.vz * uz; if (v < 0) { b.vx -= v * ux; b.vz -= v * uz; } };
  for (let k = 0; k < 2; k++) { for (const o of layout(R)) { const F = FIX[o.k]; if (F.soft || o.up) continue; if (F.ringbar) { const dx = x - o.x, dz = z - o.z, d = hyp(dx, dz) || 1; if (b.y < 1.6 && d < 4.2 + BODY) { x = o.x + (dx / d) * (4.2 + BODY); z = o.z + (dz / d) * (4.2 + BODY); } continue; } push(o.x, o.z, o.hx, o.hz, o.h); } for (const g of [...R.guests, ...(R.folk ?? [])]) push(g.x, g.z, 0.35, 0.35, 4); }
  if (z < BODY && abs(x) < DOOR && b.vz < -0.5) return exit(s, b); b.x = X + clamp(x, -W + BODY, W - BODY); b.z = Z + clamp(z, BODY, R.d - BODY);
}
export function floorIn(s, b, wx, wz) { const R = roomOf(s, b), x = wx - R.at[0], z = wz - R.at[1]; let y = 0; for (const o of layout(R)) { const F = FIX[o.k]; if (abs(x - o.x) > o.hx + 0.25 || abs(z - o.z) > o.hz + 0.25) continue; if (F.stage) y = max(y, 0.8); else if (!F.soft && !F.ringbar && !o.up && o.h < 2.8 && b.y > o.h - 0.42) y = max(y, o.h); else if (F.ringbar && hyp(x - o.x, z - o.z) < 4.4 && b.y > 1.6) y = max(y, 2.05); } return y; }
/** What is in front of you. */
function look(s, b, R) {
  const x = b.x - R.at[0], z = b.z - R.at[1], fx = sin(b.psi), fz = cos(b.psi); let best = null, bd = 9; const rate = (cx, cz, d, what, reach = REACH) => { if (d > reach) return; const a = cx - x, c = cz - z, l = hyp(a, c) || 1, v = d + 0.9 * (1 - (a * fx + c * fz) / l); if (v < bd) { bd = v; best = what; } };
  if (z < 1.9 && abs(x) < DOOR + 0.4 && fz < 0.2) return { out: true }; for (const o of layout(R)) if (FIX[o.k].act && o.ok) { const F = FIX[o.k], n = clamp(x, o.x - o.hx, o.x + o.hx), m = clamp(z, o.z - o.hz, o.z + o.hz); rate(F.ringbar ? o.x : n, F.ringbar ? o.z : m, o.up ? hyp(x - o.x, z - o.z) - 0.6 : reachTo(o, x, z), { fix: o.j }, F.act === 'sit' || F.act === 'lie' ? REACH - 0.3 : REACH); }
  R.guests.forEach((g, i) => rate(g.x, g.z, hyp(g.x - x, g.z - z) - 0.3, { guest: i }, 1.7)); (R.folk ?? []).forEach((g, i) => { if (g.j === null) rate(g.x, g.z, hyp(g.x - x, g.z - z) - 0.3, { keeper: i }, 1.9); }); return best;
}
/** A line out of a list, never the same one twice in a row. */
const next = (s, key, L) => { const M = (s.said ??= {}), n = M[key] ?? (key.length * 7) % L.length; M[key] = (n + 1) % L.length; return L[n % L.length]; };
const speak = (s, b, text, who = '') => { b.told = { text, who, t: 3.2 + text.length * 0.055 }; };
export const greet = (s, R) => next(s, `keep ${R.kind}`, [...(SAYS[R.kind] ?? []), ...(R.kind === 'cantina' ? [] : SAYS.any)]);
/** Puts on or picks up. */
export function take(s, b, id) { const w = WARES[id]; if (w.slot === 'hat') b.hat = id; else if (w.slot === 'back') b.back = id; else b.hold = { id, left: w.bites, all: w.bites }; s.tell(b, 'took', { id }); }
/** A bite, or a go with a toy. */
export function bite(s, b) { const h = b.hold; if (!h) return; if (!h.all) { b.toy = 0.7; return s.tell(b, 'toy', { id: h.id }); } h.left--; s.tell(b, 'bite', { id: h.id, last: h.left <= 0 }); if (h.left <= 0) b.hold = null; }
const PRIZE = { plush: 'plush', toys: 'toys', balloons: 'balloons', space: 'space' };
export const lightAt = (g) => { const u = (g.t * (0.85 + g.go * 0.3)) % 2; return u < 1 ? u : 2 - u; };
/** Uses a piece of furniture. */
function use(s, b, R, j) {
  const o = layout(R)[j], F = FIX[o.k], S = stateOf(s, R), q = (S[j] ??= { on: F.on ?? false, t: -9, n: 0 }); q.t = s.time; q.n++; const tell = (type, e = {}) => s.tell(b, type, { fix: o.k, fx: F.fx, n: q.n, ...e });
  if (F.act === 'take' || F.act === 'eat') { if (o.k === 'order' || F.ringbar) speak(s, b, greet(s, R), F.ringbar ? 'Yolka' : ''); b.pick = { list: offer(R, o), i: q.n % offer(R, o).length, hold: 1, was: true }; return tell('open'); }
  if (F.act === 'mirror') { b.pick = { list: [null], i: 0, mirror: true, was: true }; return tell('open'); }
  if (F.act === 'talk') { speak(s, b, greet(s, R)); return tell('talk'); } if (F.act === 'line') { speak(s, b, next(s, `line ${o.k}`, F.lines)); return tell('used'); }
  if (F.act === 'toggle') { q.on = !q.on; return tell('used', { on: q.on }); } if (F.act === 'tune') { S.tune++; return tell('used'); } if (F.act === 'film') { S.film++; return tell('used'); } if (F.act === 'draw') { q.on = q.n % 2 === 1; return tell('used', { on: q.on }); }
  if (F.act === 'play') { q.on = true; return tell('note', { scale: F.scale }); } if (F.act === 'game') { b.game = { j, t: 0, go: 0, pts: [], was: true }; return tell('open'); } if (F.act === 'photo') { q.on = true; q.off = s.time + 0.25; b.finished = true; b.pose = 1.6; take(s, b, 'photo'); return tell('used'); }
  if (F.act === 'lift') { const to = R.up ?? R.from; if (to === undefined) { speak(s, b, 'The elevator goes up, thinks about it, and comes down again.'); return tell('used'); } tell('used'); const L = s.map.rooms[to], e = layout(L).find((v) => v.k === 'elevator'); return enter(s, b, to, e ? [e.x + sin(e.ry) * 1.5, e.z + cos(e.ry) * 1.5, e.ry] : null); }
  if (F.act === 'sit' || F.act === 'lie') { const c = cos(o.ry), n = sin(o.ry); let best = null, bd = 99; F.seats.forEach(([u, v, a, h], k) => { const x = R.at[0] + o.x + u * c + v * n, z = R.at[1] + o.z - u * n + v * c; if (s.birds.some((m) => m !== b && m.seat?.room === R.i && m.seat.j === j && m.seat.k === k)) return; const d = hyp(x - b.x, z - b.z); if (d < bd) { bd = d; best = { x, z, y: h, a: o.ry + a, k }; } }); if (!best) return speak(s, b, 'Taken. Somebody else sits there.'); b.seat = { room: R.i, j, ...best, lie: F.act === 'lie', back: [b.x, b.z] }; if (F.line) speak(s, b, F.line); return tell('used'); }
  if (F.line) speak(s, b, F.line); if (F.fly) { b.vy = 0; b.y = 5; b.grounded = false; } return tell('used');
}
/** Choosing from a shelf: to the sides for the next thing, the button takes it. */
function picking(s, b, inp, hit, off, dt) {
  const P = b.pick, w = WARES[P.list[P.i]];   /* you turn round to the camera, and once about for what hangs on your back */
  b.psi = b.view + PI + (w?.slot === 'back' || P.mirror ? s.time * 0.8 : 0.4 * sin(s.time * 1.3)); const x = abs(inp.mx) > abs(inp.ax ?? 0) ? inp.mx : inp.ax ?? 0, way = x > 0.5 ? 1 : x < -0.5 ? -1 : 0; P.t = (P.t ?? 0) + dt; b.vx = b.vz = 0; b.speed = 0; if (way !== (P.way ?? 0)) { P.way = way; P.hold = 0.42; if (way && P.list.length > 1) { P.i = (P.i + way + P.list.length) % P.list.length; s.tell(b, 'flip'); } } else if (way && (P.hold -= dt) < 0) { P.hold = 0.16; if (P.list.length > 1) { P.i = (P.i + way + P.list.length) % P.list.length; s.tell(b, 'flip'); } }
  if (off) { b.pick = null; b.held.dash = true; return; } if (hit && P.t > 0.15) { if (P.mirror) { b.hat = b.back = null; if (b.hold && !b.hold.all) b.hold = null; s.tell(b, 'took', { id: null }); } else take(s, b, P.list[P.i]); b.pick = null; b.rest = 0.3; }
}
function playing(s, b, R, hit, off, dt) {
  const G = b.game; G.t += dt; b.vx = b.vz = 0; b.speed = 0; if (off) { b.game = null; b.held.dash = true; return; } if (G.done) { if ((G.done -= dt) <= 0) b.game = null; return; } if (!hit || G.t < 0.25) return; const v = floor(max(0, 1 - abs(lightAt(G) - 0.5) * 2.4) ** 1.5 * 100 + 0.5); G.pts.push(v); s.tell(b, 'goal', { v }); G.go++; G.t = 0;
  if (G.go >= 3) { G.sum = G.pts.reduce((a, c) => a + c, 0); G.done = 2.6; G.won = G.sum >= 190; if (G.won) { const L = SHELF[PRIZE[FIX[layout(R)[G.j].k].prize] ?? 'plush']; take(s, b, L[(G.sum + s.birds.indexOf(b)) % L.length]); } s.tell(b, 'over', { sum: G.sum, won: G.won }); }
}
/** One step of a bird indoors. */
export function indoors(s, b, inp, dt, { hit, off, tri }) {
  const R = roomOf(s, b); if (b.told && (b.told.t -= dt) <= 0) b.told = null; if (b.pose && (b.pose -= dt) <= 0) { b.pose = 0; b.finished = false; }
  if (b.pick) return picking(s, b, inp, hit, off, dt); if (b.game) return playing(s, b, R, hit, off, dt); const Q = b.seat;
  if (Q) { Object.assign(b, { x: Q.x, z: Q.z, y: 0, psi: Q.a, vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, near: null }); b.held.jump = !!inp.jump; if (hit && b.hold) return bite(s, b); if (off || hit || hyp(inp.mx, inp.my) > 0.6) { Q.still = (Q.still ?? 0) + (off || hit ? 1 : dt); if (Q.still > 0.25) { b.seat = null; b.held.dash = true; b.x = Q.back[0]; b.z = Q.back[1]; b.rest = 0.4; } } else Q.still = 0; return; }
  if ((b.scan = (b.scan ?? 0) - dt) <= 0) { b.scan = 0.08; b.near = b.rest <= 0 ? look(s, b, R) : null; }
  if (hit) { const N = b.near; if (N?.out) return exit(s, b); if (N?.fix !== undefined) { b.psi = b.psi; use(s, b, R, N.fix); if (b.pick || b.game || b.seat || b.room !== R.i) return; } else if (N?.guest !== undefined) { speak(s, b, next(s, `chat ${R.kind === 'cantina'}`, R.kind === 'cantina' ? CANTINA_CHAT : CHAT)); s.tell(b, 'talk', {}); } else if (N?.keeper !== undefined) { speak(s, b, greet(s, R)); s.tell(b, 'talk', {}); } else if (b.hold) bite(s, b); }
  if (tri) { b.finished = !b.finished; b.pose = 0; } if (hyp(inp.mx, inp.my) > 0.2 || inp.jump) b.finished = false; s.move(b, inp.wx, inp.wz, inp, dt, { max: 0.62, dash: false });
}
/** Things that go out again by themselves. */
export function settle(s) { for (const i in s.inside ?? {}) for (const j in s.inside[i]) { const q = s.inside[i][j]; if (q?.off && s.time > q.off) { q.on = false; q.off = null; } } }
/** Doors and windows near a bird outdoors: [index, distance]. */
export function doorNear(s, b, reach = 2.7) { let best = null, bd = reach; for (const R of s.map.rooms ?? []) { if (R.x === undefined || abs(R.x - b.x) > 5 || abs(R.z - b.z) > 5) continue; const d = hyp(R.x + sin(R.a) * 1.1 - b.x, R.z + cos(R.a) * 1.1 - b.z); if (d < bd) { bd = d; best = { door: R.i }; } } for (const W of s.map.stands ?? []) { if (abs(W.x - b.x) > 5 || abs(W.z - b.z) > 5) continue; const d = hyp(W.x + sin(W.a) * 1.1 - b.x, W.z + cos(W.a) * 1.1 - b.z); if (d < bd) { bd = d; best = { stand: W.i }; } } return best && { ...best, d: bd }; }
/** Ordering at a window outdoors. */
export function order(s, b, i) { const L = SHELF.window; b.pick = { list: L, i: (i * 3) % L.length, was: true }; s.tell(b, 'open', {}); }
export { picking };
/** Out of doors again without using the door: a ride, the map, or a new round. */
export const forget = (b) => { b.room = b.seat = b.pick = b.game = null; };
/** In front of the building a bird is in: [x, z, way out], or null outdoors. */
export function doorstep(s, b) { let R = b.x > FAR ? roomOf(s, b) : null; if (R?.from !== undefined) R = s.map.rooms[R.from]; return R ? [R.x + sin(R.a) * 1.9, R.z + cos(R.a) * 1.9, R.a] : null; }
