// The rules of the resort: walk anywhere, wade in the water, hop the fences, get on anything that moves. Nothing to win and nothing to lose. No drawing here.
import { clamp, wrapAngle } from '../core/math.js';
import { BOX, K } from './map.js';
import { aimAt, targetsOf } from './halls.js';
import { SITES, blockSites, deckAt } from './climb.js';
import { ACT, callFor, makeRoom, placeOf } from './popups.js';
import { FAR, bite, doorNear, enter, floorIn, forget, hold, indoors, order, picking, settle } from './rooms.js';
import { clearWay, dim } from './shows.js';
import { RIDE, RIDES, boarding, carAt, layTracks, FLAG, raceAt, seatAt, seatsOf, turnOf, waitFor } from './rides.js';
const hyp = Math.hypot, STEP = 0.7, BODY = 0.78, WADE = -0.75, S0 = {}, REACH = 5.5;
/** Where you start, and where the map can take you: name, place in real metres, and which way you look. */
export const SPOTS = [
  ['The front gates', 4, 296, Math.PI], ['Main Strut', 4, 190, Math.PI], ['The castle', 4, -30, Math.PI], ['Adventurewing', -100, 60, -Math.PI / 2], ['New Orlegs Square', -215, 62, Math.PI], ['Featherfront', -118, -34, Math.PI], ['Bayou Beak', -298, -18, Math.PI], ["Galaxy's Leg", -202, -289, Math.PI], ['Fantasywing', 4, -118, Math.PI], ['Squawktown', 30, -342.5, Math.PI], ['Tomorrowing', 120, 5, Math.PI / 2],
  ['Pinkifornia Adventure', 4, 385, 0], ['Hollywing', 110, 492, Math.PI / 2], ['Grizzly Beak', -98, 477, 0], ['Carfeather Springs', 30, 720, 0], ['Pink Pier', -215, 805, -Math.PI / 2], ['Paradise Plumage', -260, 665, 0], ['Downtown Flock', -330, 351.5, -Math.PI / 2], ['The Flockland Hotel', -595.5, 294, -Math.PI / 2], [SITES[0].name, SITES[0].x + 11, SITES[0].z + 8, -2.2], [SITES[1].name, SITES[1].x + 12, SITES[1].z + 11, -2.36],
];
/** Where the railroad runs high it lies on a bank of earth, except over the ways through: then it is a bridge. Sides you cannot walk through. */
export const bridged = (M, T, k) => { if (T.Y[k] <= 4.4) return false; for (const j of [-2, 0, 2]) { const q = (k + j + T.N) % T.N, c = M.code(T.X[q], T.Z[q]); if (c === 6 || c === 5 || c === 11) return true; } return false; };
export function banks(M, T) { if (M.banked) return; M.banked = true; for (let k = 0; k < T.N; k += 2) { const q = (k + 2) % T.N; if (T.Y[k] < 0.75 || bridged(M, T, k) || bridged(M, T, q)) continue; const a = Math.atan2(T.X[q] - T.X[k], T.Z[q] - T.Z[k]), w = 2.6; for (const e of [-w, w]) M.block([T.X[k] + Math.cos(a) * e, T.Z[k] - Math.sin(a) * e], [T.X[q] + Math.cos(a) * e, T.Z[q] - Math.sin(a) * e], T.Y[k]); } }
/** How far to each side a ride's track is closed off, where it runs too low to walk under and too high to step over. */
const WIDE = { thunder: 1.5, bobA: 1.4, bobB: 1.4, gosling: 1.3, pier: 1.6, school: 1.3, circus: 1.3, cars: 3, racers: 5, rapids: 3.6 };
export function sidings(M, T) { if (M.sided) return; M.sided = true;
  for (const R of RIDES) if (R.run === 'spin' && R.at && !R.hall && !R.stage) { const two = { tractors: [10.8, 10.4], jellies: [6.2, 5.7] }[R.id]; if (R.id !== 'wheel') for (const e of two ? [-two[0], two[0]] : [0]) { const x = R.at[0] * K + e, z = R.at[1] * K, r = Math.min(two ? two[1] : R.r * K * 1.15, ...R.gates.map(([a, c]) => hyp(a * K - x, c * K - z) - 1.8)); if (r > 1.5) M.round(Array.from({ length: 20 }, (_, i) => [x + Math.sin(i * 0.31416) * r, z + Math.cos(i * 0.31416) * r]), 2.4); } }   /* nobody wanders in between the teacups */
  for (const id in WIDE) { const t = T[id], w = WIDE[id], gate = id === 'rapids' ? RIDE[id].gates : []; if (!t) continue; const low = (k) => t.Y[k] > (id === 'rapids' ? -0.1 : 0.45) && t.Y[k] < 3.1 && !M.high(t.X[k], t.Z[k]) && !gate.some(([x, z]) => hyp(x * K - t.X[k], z * K - t.Z[k]) < 11);
  const at = (k, e) => { const q = (k + 1) % t.N, p = (k + t.N - 1) % t.N, a = Math.atan2(t.X[q] - t.X[p], t.Z[q] - t.Z[p]); return [t.X[k] + Math.cos(a) * e, t.Z[k] - Math.sin(a) * e]; };
  for (let k = 0; k < t.N; k += 2) { const q = (k + 2) % t.N, p = (k + t.N - 2) % t.N; if (!low(k)) continue; const h = Math.max(1.2, t.Y[k] + 0.3); for (const e of [-w, w]) if (low(q)) M.block(at(k, e), at(q, e), h); for (const o of [p, q]) if (!low(o)) M.block(at(k, -w), at(k, w), h); } } }
/** The nearest open paving to a place: nobody starts in a flower bed or in the lake. */
export function clear(M, x, z) { const paved = (a, c) => { const k = M.code(a, c); return (k === 4 || k === 5 || k === 6 || k === 11 || k === 8) && !M.high(a, c); }, open = (a, c) => { for (let i = 0; i < 8; i++) for (const r of [1.4, 2.8]) if (!paved(a + Math.sin(i * 0.785) * r, c + Math.cos(i * 0.785) * r)) return false; const b = { x: a, z: c, y: 0 }; M.push(b, 2.6, 0); return hyp(b.x - a, b.z - c) < 0.02; }; for (let r = 0; r < 60; r += 1.5) for (let i = 0; i < Math.max(1, r * 3); i++) { const t = (i / Math.max(1, r * 3)) * Math.PI * 2, a = x + Math.sin(t) * r, c = z + Math.cos(t) * r; if (open(a, c)) return [a, c]; } return [x, z]; }
const free = (s, R, n) => !s.birds.some((o) => o.ride?.id === R.id && o.ride.n === n);
/** Sits bird b on ride R. from: the vehicles to choose from, or 'all'. Friends on the same ride keep together. */
export function sit(s, b, R, from, g = 0) {
  const L = seatsOf(R), mates = s.birds.filter((o) => o !== b && o.ride?.id === R.id).map((o) => L[o.ride.n][0]); let best = -1, bd = Infinity;
  L.forEach(([v, c], n) => { if ((from !== 'all' && !from.includes(v)) || !free(s, R, n)) return; seatAt(R, s.tracks, s.time, n, S0); const d = hyp(S0.x - b.x, S0.z - b.z) + (mates.includes(v) ? -60 : 0) + c * 0.01; if (d < bd) { bd = d; best = n; } });
  if (best < 0) return false; b.ride = { id: R.id, n: best, t: s.time, g, off: false, pts: 0 }; b.psi0 = R.front ? R.front[2] : null; b.wait = null; b.near = null; b.finished = false; if (R.hall) { seatAt(R, s.tracks, s.time, best, S0); b.view = b.psi = S0.psi; b.tilt = 0.2; } b.way = null; b.vx = b.vy = b.vz = 0; s.tell(b, 'board', { ride: R.id }); return true;
}
/** Back on your own feet: at the gate, or beside the ride when you hop off on the way. */
export function leave(s, b, gate = true) {
  const R = RIDE[b.ride.id]; let x = b.x, z = b.z; if (gate) { const at = R.gates.map(([a, c]) => [a * K, c * K]).sort((p, q) => hyp(p[0] - b.x, p[1] - b.z) - hyp(q[0] - b.x, q[1] - b.z))[0]; const i = s.birds.indexOf(b); x = at[0] + ((i % 2) - 0.5) * 2; z = at[1] + (i > 1 ? 2 : 0); } else { const w = Math.max(3, (WIDE[R.id] ?? 0) + 1); x += Math.cos(b.psi) * w; z -= Math.sin(b.psi) * w; }
  const view = R.hall ? b.psi0 ?? b.view : b.view, pts = b.ride.pts; b.ride = null; b.held.jump = b.held.dash = true; s.spawnAt(b, x, z, b.psi, 0); b.view = view; b.tilt = 0.24; b.grounded = true; for (let k = 0; k < 4; k++) s.map.push(b, BODY + 0.1, 0); b.rest = 0.5; s.tell(b, 'alight', { ride: R.id, pts });
}
/** The gate or the open carriage under your button. */
function nearest(s, b) {
  let best = null, bd = REACH; for (const R of RIDES) R.gates.forEach(([x, z], g) => { const d = hyp(b.x - x * K, b.z - z * K); if (d < bd) { bd = d; best = { id: R.id, g }; } }); const door = doorNear(s, b); if (door && (!best || door.d < bd)) return door; if (best) return best;
  for (const R of RIDES) if (R.free) { const T = s.tracks[R.id]; for (let v = 0; v < R.trains; v++) for (let c = R.first; c < R.cars; c++) { carAt(R, s.tracks, s.time, v, c, S0); if (S0.y > 2) continue; const d = hyp(S0.x - b.x, S0.z - b.z); if (d < Math.min(bd, 4.6)) { bd = d; best = { id: R.id, v, hop: true }; } } void T; } return best;
}
/** Takes a bird to the best place for a show. */
export function watch(s, b, show, i = s.birds.indexOf(b)) { const [X, Z, a, tilt] = show.from, [x, z] = clear(s.map, X * K, Z * K), side = (i - (s.birds.length - 1) / 2) * 2.4; b.ride = b.wait = null; s.spawnAt(b, x + Math.cos(a) * side, z - Math.sin(a) * side, a); b.view = a; b.tilt = tilt; for (let k = 0; k < 4; k++) s.map.push(b, BODY, 0); }
/** Takes a bird to a street show, and calls for it. */
export function hear(s, b, id, i = s.birds.indexOf(b)) { const A = ACT[id], side = (i - (s.birds.length - 1) / 2) * 2.2, { x, z } = placeOf(A, -side, 8.2 + (A.roam ?? 0) * 0.5, {}), a = A.psi + Math.PI; callFor(s, id); b.ride = b.wait = null; s.spawnAt(b, x, z, a); b.view = a; b.tilt = 0.1; for (let k = 0; k < 4; k++) s.map.push(b, BODY, 0); }
/** Indoors: the rooms lie far to the east of everything else. */
export const inRoom = (b) => (b.room ?? null) !== null && b.x > FAR;
export const RESORT = {
  name: 'Flockland Resort', keys: ['stroll', 'jogOn', 'lookAbout', 'board', 'jump', 'glide', 'dash', 'dance', 'hopOff', 'frontSeat'], camera: 'stroll', sprint: { secs: Infinity, more: 0.95 }, time: Infinity, helps: [], unit: '',
  /** s.map arrives with the simulation: see map.js. s.from: which of the SPOTS to start at. */
  init(s) {
    Object.assign(s, { phase: 'play', time: s.clock ?? 40 }); s.tracks = layTracks(s.map); banks(s.map, s.tracks.railroad); sidings(s.map, s.tracks); blockSites(s.map);
    s.birds.forEach((b, i) => { b.ride = b.wait = b.near = null; b.was = true; b.tilt = 0.2; this.goTo(s, b, s.from ?? 0, i); if (b.at) { s.spawnAt(b, b.at[0], b.at[1], b.at[2]); b.view = b.at[2]; Object.assign(b, b.at[3] ?? {}); } });
  },
  /** Straight to one of the SPOTS. */
  goTo(s, b, n, i = s.birds.indexOf(b)) { const [, X, Z, a] = SPOTS[n], [x, z] = clear(s.map, X * K, Z * K), side = (i - (s.birds.length - 1) / 2) * 2.4; b.ride = b.wait = null; s.spawnAt(b, x + Math.cos(a) * side, z - Math.sin(a) * side, a); b.view = a; b.tilt = 0.2; for (let k = 0; k < 4; k++) s.map.push(b, BODY, 0); },
  floor(s, x, z, b) { if (b?.ride) return -99; if (b && inRoom(b)) return b.seat ? 0 : floorIn(s, b, x, z); const d = b ? deckAt(x, z, b.y) : null; return d ?? (s.map.wet(x, z) ? WADE : 0); },
  walls(s, b) {
    if (inRoom(b)) return hold(s, b);
    b.x = clamp(b.x, BOX.x0 + 6, BOX.x1 - 6); b.z = clamp(b.z, BOX.z0 + 6, BOX.z1 - 6); const low = s.map.push(b, BODY, STEP);
    if (low && b.grounded && hyp(b.vx, b.vz) > 1.5) { b.vy = Math.sqrt(2 * 26 * Math.max(0.5, low - b.y + 0.25)); b.grounded = false; s.tell(b, 'jump'); }   /* over the fence it goes by itself */
  },
  feel(s, b) { return b.y < -0.3 ? { max: 0.6 } : {}; },
  own(s, b, inp, dt) {
    const use = !!(inp.sq || inp.fire), hit = use && !b.was, off = (inp.dash || inp.circle) && !b.held.dash, tri = inp.tri && !b.held.tri; b.was = use; b.held.tri = !!inp.tri; const look = Math.abs(inp.ax ?? 0) > 0.1 || Math.abs(inp.ay ?? 0) > 0.1;
    if ((b.room ?? null) !== null && !inRoom(b)) forget(b); if (b.told && !inRoom(b) && (b.told.t -= dt) <= 0) b.told = null;
    if (b.ride) {
      const R = RIDE[b.ride.id], was = b.way ?? b.psi; seatAt(R, s.tracks, s.time, b.ride.n, S0); const far = hyp(S0.x - b.x, S0.y - b.y, S0.z - b.z); b.fast = s.time - b.ride.t > 0.1 ? far / dt : 0; Object.assign(b, { x: S0.x, y: S0.y, z: S0.z, psi: S0.psi, way: S0.way, pitch: S0.pitch, bank: S0.bank, vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, gliding: false, sprint: false, near: null });
      b.view += (R.run === 'track' ? wrapAngle(b.way - was) : 0) - (look ? (inp.ax ?? 0) * 2.7 * dt : 0); b.tilt = clamp(b.tilt - (inp.ay ?? 0) * 1.4 * dt, -0.5, 1); b.quiet = look ? 0 : (b.quiet ?? 0) + dt; if (R.run === 'track' && b.quiet > 1.6) { b.view += wrapAngle(b.way - b.view) * Math.min(1, 1.8 * dt); b.tilt += (0.2 - b.tilt) * Math.min(1, 1.2 * dt); }
      if (tri) b.pov = !b.pov; if (R.shoot) this.shoot(s, b, R, use, dt); b.held.jump = !!inp.jump; b.held.dash = !!(inp.dash || inp.circle); const [v] = seatsOf(R)[b.ride.n], long = s.time - b.ride.t; if (off) b.ride.off = !b.ride.off; if (R.race) { const { f, won } = raceAt(R, s.tracks, s.time, v), was = b.ride.f ?? f; b.ride.f = f; if (was < FLAG && f >= FLAG && f - was < 0.2) s.tell(b, 'raced', { won }); }
      if (R.run === 'track') { const at = boarding(R, s.tracks, s.time, 0) || R.gates.length > 1 ? R.gates.findIndex((_, g) => boarding(R, s.tracks, s.time, g)?.includes(v)) : -1; if (b.ride.off && R.hall) return leave(s, b); if (b.ride.off && R.free && b.y < 3) return leave(s, b, at >= 0); if (at >= 0 && (((R.coaster || R.once) && long > s.tracks[R.id].lap * 0.5) || b.ride.off)) return leave(s, b); }
      else { const t = turnOf(R, s.time); if (b.ride.off && (R.hall || !R.rest || t.rest > 0 || b.y < 3)) return leave(s, b); if (R.rest && t.rest > 0 && long > R.rest + 1) return leave(s, b); }
      return;
    }
    if (!b.pick && !b.game) { b.view -= (look ? (inp.ax ?? 0) * 2.7 : b.seat ? 0 : (inp.mx ?? 0) * 1.25) * dt; b.tilt = clamp(b.tilt - (inp.ay ?? 0) * 1.4 * dt, -0.35, 0.9); } b.rest = Math.max(0, (b.rest ?? 0) - dt); b.fast = 0; if (b.toy > 0) b.toy -= dt;
    if (inRoom(b) || b.pick) { if (b.pick && !inRoom(b)) picking(s, b, inp, hit, off, dt); else indoors(s, b, inp, dt, { hit, off, tri }); if (b.pick || b.game || b.seat) { b.held.dash = !!(inp.dash || inp.circle); b.held.jump = !!inp.jump; } return; }
    if ((b.scan = (b.scan ?? 0) - dt) <= 0) { b.scan = 0.1; b.near = b.grounded && b.rest <= 0 ? nearest(s, b) : null; }
    if (b.wait) { const R = RIDE[b.wait.id], [x, z] = R.gates[b.wait.g], from = boarding(R, s.tracks, s.time, b.wait.g); if (off || hyp(b.x - x * K, b.z - z * K) > 11) { b.wait = null; b.held.dash = true; } else if (from && sit(s, b, R, from, b.wait.g)) return; }
    if (hit && b.near?.door !== undefined && !b.wait) return enter(s, b, b.near.door); if (hit && b.near?.stand !== undefined && !b.wait) return order(s, b, b.near.stand); if (hit && !b.near && !b.wait && b.hold) bite(s, b);
    if (hit && b.near && !b.wait) { const N = b.near, R = RIDE[N.id]; if (N.hop) { if (sit(s, b, R, [N.v])) return; } else { const from = boarding(R, s.tracks, s.time, N.g); if (from && sit(s, b, R, from, N.g)) return; b.wait = { id: N.id, g: N.g }; } }
    if (tri) b.finished = !b.finished; if (hyp(inp.mx, inp.my) > 0.2 || inp.jump) b.finished = false;
    s.move(b, inp.wx, inp.wz, inp, dt, this.feel(s, b)); if (b.y < -0.3 && b.speed > 3 && (b.wet = (b.wet ?? 0) - dt) <= 0) { b.wet = 0.18; s.mark('drip', b.x, 0, b.z); }
  },
  /** The blasters: hold the button. Every target comes back a few seconds after somebody hit it. */
  shoot(s, b, R, use, dt) { const S = ((s.struck ??= {})[R.id] ??= targetsOf(R).map(() => -9)); b.cool = Math.max(0, (b.cool ?? 0) - dt); if (!use || b.cool > 0 || s.time - b.ride.t < 0.6) return; b.cool = 0.24; const up = 2.1, n = aimAt(R, b.x - Math.sin(b.bank) * up * Math.cos(b.psi), b.y + up * Math.cos(b.bank), b.z + Math.sin(b.bank) * up * Math.sin(b.psi), b.view, b.pitch + 0.2 - b.tilt, (k) => s.time - S[k] > 4); if (n >= 0) { S[n] = s.time; b.ride.pts = (b.ride.pts ?? 0) + targetsOf(R)[n].worth; } s.tell(b, 'zap', { n, ride: R.id }); },
  /** Whatever drives over the ground nudges you out of its way. */
  step(s) { settle(s); dim(s, 1 / 60); makeRoom(s); if (Math.floor(s.time * 20) % 2) return; clearWay(s); for (const R of RIDES) { if (R.run !== 'track' || R.coaster || R.id === 'monorail' || R.boat || R.hall) continue; for (let v = 0; v < R.trains; v++) for (let c = 0; c < R.cars; c++) { carAt(R, s.tracks, s.time, v, c, S0); if (S0.y > 2.5) continue; for (const b of s.birds) { if (b.ride || b.y > 3) continue; const dx = b.x - S0.x, dz = b.z - S0.z; if (Math.abs(dx) > 5 || Math.abs(dz) > 5) continue; const sn = Math.sin(S0.psi), cs = Math.cos(S0.psi), along = dx * sn + dz * cs, side = dx * cs - dz * sn, long = R.id === 'cars' || R.race || R.id === 'rapids' ? 2.3 : R.id === 'railroad' ? 4.5 : 3.8, wide = R.id === 'cars' ? 1.7 : 2; if (Math.abs(along) > long || Math.abs(side) > wide) continue; const k = (wide + 0.05 - Math.abs(side)) * (side < 0 ? -1 : 1); b.x += cs * k; b.z -= sn * k; } } } },
  worth: () => 0,
  /** What the display says about waiting: seconds until you can get on. */
  waitOf: (s, id, g) => waitFor(RIDE[id], s.tracks, s.time, g),
};
