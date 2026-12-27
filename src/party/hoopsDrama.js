// The moments a match stops for: a short scene when somebody does something outrageous, and, once in a while, a fight. Play is frozen for both and goes on exactly
// where it was. All of it is part of the match itself, so every screen and every computer on a LAN sees the same. The poses are in hoopsFlair.js.
import { makeRng } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { hands, settle } from './hoopsMoves.js';
import { OUTS, locked, pilot, sub } from './hoopsCoach.js';

const STEP = 1 / 60, HYPE = 4.6, ROUND = 20, BEEF = 2.6, OVER = 2.4, OUT = 3.2, RANGE = 2.15;
const face = (b, x, z) => { b.psi = Math.atan2(x - b.x, z - b.z); }, put = (b, x, z, y = 0) => { b.x = x; b.z = z; b.y = y; b.vx = b.vz = b.vy = b.speed = 0; b.grounded = y < 0.05; };
const luck = (s) => (s.fate ??= makeRng(`${s.seed}/drama`)), people = (s) => s.birds.filter((b) => b.human >= 0);
const SAY = {
  poster: ['{a} just put {b} on a poster!', '{b} will see that dunk in their sleep!', 'Somebody call {b}\'s family!'], oop: ['{a}, out of the sky!', 'They drew that one up on the moon!'], clutch: ['{a} has ice in the legs!', 'Nerves? {a} has never met any!'],
  fire: ['{a} cannot miss!', '{a} is on fire, and the net knows it!'], broke: ['{b} is still looking for their ankles!', '{a} sent {b} to the shop for milk!'], slam: ['{a} nearly took the hoop home!', 'The floor is still shaking!'],
};
const quiet = (s) => !s.show && !(s.pause > 0) && !s.tip && !s.over && s.phase === 'play';

// ---------- when
/** After a basket: is this one worth stopping for? */
export function wow(s, b, foe, pts, how) {
  if (!people(s).length || s.due || s.show || s.films === false) return; const dunk = how === 'slam' || how === 'oop', late = s.period >= s.deal.periods && s.clock < 25 && Math.abs(s.goals[0] - s.goals[1]) <= 3, kind = dunk && b.over ? 'poster' : how === 'oop' ? 'oop' : late && s.clock > 0 ? 'clutch' : s.floored && s.time - s.floored.t < 5 && s.floored.by === b.id ? 'broke' : b.streak >= 4 ? 'fire' : dunk ? 'slam' : ''; if (!kind) return;
  if (s.time < (s.calm ?? 12) || !luck(s).chance({ poster: 0.85, oop: 0.7, clutch: 0.9, broke: 0.9, fire: 0.6, slam: 0.4 }[kind])) return; const v = kind === 'broke' ? s.floored.on : foe?.id ?? -1; s.due = { at: s.time + 0.85, kind: 'hype', what: kind, a: b.id, b: v };
}
/** After a foul: tempers. Only between two birds when a player can be one of them, and never twice in a match. */
export function temper(s, f, b, kind) {
  if (s.deal.calm || s.fought || s.due || s.show || !luck(s).chance(kind === 'hack' ? 0.12 : 0.04)) return; const seat = (q) => q.human >= 0 || people(s).some((h) => h.team === q.team && !locked(h)); if (seat(f) || seat(b)) s.due = { at: s.time + 0.7, kind: 'fight', what: kind, a: f.id, b: b.id };
}
/** Called every step. True while the match stands still. */
export function drama(s, dt) {
  const D = s.due; if (D && s.time >= D.at) { if (quiet(s)) { s.due = null; D.kind === 'fight' ? startFight(s, D.a, D.b) : startHype(s, D); } else if (s.time > D.at + 4 || s.pause > 0 || s.tip || s.over) s.due = null; } if (!s.show) return false;
  s.limit += dt; s.show.t += dt; s.show.kind === 'fight' ? fightStep(s, dt) : hypeStep(s); return true;
}
/** Remembers where everybody and the ball were, and puts the ball out of the way. */
function freeze(s, show) { const o = s.ball; s.show = { ...show, t: 0, skip: [], home: s.birds.map((b) => ({ x: b.x, y: b.y, z: b.z, psi: b.psi, vx: b.vx, vz: b.vz, vy: b.vy })), was: { by: o.by, mode: o.mode, x: o.x, y: o.y, z: o.z, vx: o.vx, vy: o.vy, vz: o.vz } }; Object.assign(o, { by: -1, mode: 'dead', x: 0, y: 0.44, z: 9.5, vx: 0, vy: 0, vz: 0 }); for (const b of people(s)) hands(s, b).show = { go: 1 }; }
function thaw(s) { const S = s.show; s.birds.forEach((b, i) => { Object.assign(b, S.home[i]); b.grounded = b.y < 0.05; b.fall = 0; b.speed = Math.hypot(b.vx, b.vz); }); Object.assign(s.ball, S.was); for (const b of people(s)) { settle(s, b, b.inp ?? {}); delete hands(s, b).show; } s.show = null; s.calm = s.time + 38; }
/** One press of the shoot or pass button counts once. */
const pressed = (s, b, k, on) => { const H = (hands(s, b).show ??= {}), hit = on && !H[k]; H[k] = on ? 1 : 0; return hit; };

// ---------- the hype scene
function startHype(s, D) { const a = s.birds[D.a], b = s.birds[D.b], text = luck(s).pick(SAY[D.what]).replaceAll('{a}', a.name).replaceAll('{b}', b?.name ?? 'somebody'); if (text.includes('somebody') && D.b < 0) return; freeze(s, { kind: 'hype', what: D.what, a: D.a, b: D.b, text, n: luck(s).int(0, 99), x: clamp(a.x, -11, 11), z: clamp(a.z, -4, 4) }); s.mark('roar', a.x, 0, a.z, { sound: 'roar', big: true }); hypeStep(s); }
function hypeStep(s) {
  const S = s.show, a = s.birds[S.a], v = s.birds[S.b], t = S.t, was = t - STEP; put(a, S.x, S.z, t > 1.5 && t < 3.3 ? Math.abs(Math.sin(t * 6.4)) * 0.9 : 0); face(a, S.x + (t < 1.5 ? 0.4 : Math.sin(t * 2) * 2), S.z - 4);
  s.birds.filter((q) => q.team === a.team && q !== a).forEach((q, i, L) => { const k = clamp((t - 1.3) / 0.7, 0, 1), w = Math.PI * (0.12 + (0.76 * (i + 0.5)) / L.length), r = 8 - 5.6 * k * (2 - k); put(q, S.x + Math.cos(w) * r, S.z + Math.sin(w) * r, k > 0.95 && t < 3.3 ? Math.abs(Math.sin(t * 6.4 + i * 1.3)) * 0.8 : 0); if (k > 0 && k < 1) { q.speed = 9; q.stride += STEP * 11; } face(q, S.x, S.z); });
  s.birds.filter((q) => q.team !== a.team).forEach((q, i) => { put(q, S.x + (S.x > 0 ? -1 : 1) * (9 + i * 2.1), S.z + 3 + (i % 2) * 2.4); face(q, q.x, q.z - 5); }); if (v && v.team !== a.team) { put(v, S.x + (S.x > 0 ? -7 : 7), S.z - 1.5); face(v, v.x, v.z - 5); }
  if (was < 1.5 && t >= 1.5) s.mark('roar', S.x, 0, S.z, { sound: 'roar', big: true }); if (was < 0.35 && t >= 0.35) { for (const q of s.birds) s.tell(q, 'bump', { force: 0.7 }); s.mark('pow', S.x, 2.6, S.z, { color: a.color, sound: 'slam' }); } if (was < 3.3 && t >= 3.3) s.mark('roar', S.x, 0, S.z, { sound: 'ooh' });
  const L = people(s); for (const b of L) { const p = b.inp ?? {}; if (pressed(s, b, 'go', !!(p.pass || p.shoot)) && t > 0.8 && !S.skip.includes(b.human)) S.skip.push(b.human); } if (t > HYPE || (L.length && S.skip.length >= L.length)) thaw(s);
}

// ---------- the fight
/** What the moves of a fight take: when the hit lands, when it is over, what it does, how far it reaches. */
export const MOVES = { jab: { hit: 0.1, all: 0.34, hurt: 6, far: 2.45 }, slam: { hit: 0.5, all: 0.98, hurt: 19, far: 2.95 }, dodge: { all: 0.42 }, stun: { all: 0.45 }, hurt: { all: 0.24 } };
const newSide = (b) => ({ id: b.id, x: 0, hp: 100, act: '', t: 0, done: false, block: false, edge: 0, wait: 0.5, walk: 0, hits: 0 });
export function startFight(s, f, b) {
  const seats = people(s); for (const id of [f, b]) { const q = s.birds[id]; if (q.human >= 0) continue; const from = seats.find((h) => h.team === q.team && h.human >= 0 && h.id !== f && h.id !== b); if (from) pilot(s, from, q); }
  freeze(s, { kind: 'fight', st: 'beef', at: 0, clock: ROUND, won: -1, sides: [newSide(s.birds[f]), newSide(s.birds[b])] }); s.fought = true; s.show.sides[0].x = -1.1; s.show.sides[1].x = 1.1; s.mark('roar', 0, 0, 0, { sound: 'ooh' }); ring(s); fightStep(s, 0);
}
/** Everybody else stands round the two of them and enjoys it far too much. */
function ring(s) { const S = s.show, L = s.birds.filter((b) => !S.sides.some((q) => q.id === b.id)); L.forEach((b, i) => { const w = Math.PI * (0.04 + (0.92 * (i + 0.5)) / L.length); put(b, Math.cos(w) * 7.4, Math.sin(w) * 4.6 + 1.2, S.st === 'fight' ? Math.max(0, Math.sin(s.show.t * 7 + i * 2.1)) * 0.35 : 0); face(b, 0, 0); }); }
export const fighterOf = (s, b) => (s.show?.kind === 'fight' ? s.show.sides.find((q) => q.id === b.id) : undefined);
const start = (F, act) => { F.act = act; F.t = 0; F.done = false; F.block = false; };
function fightStep(s, dt) {
  const S = s.show, [A, B] = S.sides, go = (st) => { S.st = st; S.at = S.t; }, T = S.t - S.at; ring(s);
  if (S.st === 'beef') { if (T > BEEF) { go('fight'); A.x = -2; B.x = 2; s.mark('call', 0, 3, 0, { sound: 'whistle' }); } } else if (S.st === 'fight') {
    S.clock -= dt; brain(s, A, B, dt); brain(s, B, A, dt); hits(s, A, B); hits(s, B, A); if (B.x - A.x < 1.7) { const m = (A.x + B.x) / 2; A.x = m - 0.85; B.x = m + 0.85; } A.x = clamp(A.x, -5.2, 3.4); B.x = clamp(B.x, -3.4, 5.2);
    if (A.hp <= 0 || B.hp <= 0 || S.clock <= 0) { S.won = A.hp === B.hp ? (A.hits >= B.hits ? 0 : 1) : A.hp > B.hp ? 0 : 1; const W = s.birds[S.sides[S.won].id]; S.ko = S.sides[1 - S.won].hp <= 0; for (const F of S.sides) start(F, ''); go('end'); s.mark('roar', 0, 0, 0, { sound: 'roar', big: true }); s.mark('call', 0, 4, 0, { sound: 'whistle' }); for (const q of s.birds) if (q.team === W.team) q.heat = Math.min(1, q.heat + 0.25); }
  } else if (S.st === 'end') { if (T > OVER) { go('out'); s.mark('call', 0, 4, 0, { sound: 'whistle' }); } } else if (T > OUT) return eject(s);
  for (const [F, k] of [[A, -1], [B, 1]]) { const b = s.birds[F.id], off = S.st === 'out' ? k * T * 2.6 : 0; put(b, F.x + off, 0); b.fall = S.st === 'end' && S.ko && S.sides[1 - S.won] === F ? 1 : 0; if (S.st === 'out') { b.speed = 2.6; b.stride += dt * 4; face(b, b.x + k, b.z); } else { face(b, b.x - k * 5, 0); if (F.walk) b.stride += dt * 6; } }
  if (S.st === 'end' || S.st === 'out') (s.refs ?? []).forEach((r, i) => { const x = [0, -3.4, 3.4][i], z = [1.5, 0.8, 0.8][i]; r.x += (x - r.x) * Math.min(1, dt * 5); r.z += (z - r.z) * Math.min(1, dt * 5); r.vx = r.vz = r.speed = 0; });
}
/** One step of one fighter: buttons for a player, a plan for everybody else. */
function brain(s, F, O, dt) {
  const b = s.birds[F.id], k = F === s.show.sides[0] ? 1 : -1, gap = Math.abs(O.x - F.x), busy = F.act && F.t < MOVES[F.act].all, w = { jab: false, slam: false, block: false, dodge: false, go: 0 }; F.t += dt; F.edge = Math.max(0, F.edge - dt); if (F.act && !busy) F.act = '';
  if (b.human >= 0) { const p = b.inp ?? {}, keys = !!p.keys; w.jab = pressed(s, b, 'jab', !!(p.shoot || p.pass)); w.slam = pressed(s, b, 'slam', !!p.lob); w.dodge = pressed(s, b, 'dodge', !!(keys ? p.swap || p.bounce : p.bounce)); w.block = !!p.guard; w.go = -(p.mx ?? 0) * k; if (w.jab || w.slam || w.dodge) F.next = [w.jab ? 'jab' : w.slam ? 'slam' : 'dodge', 0.14]; }
  else { const R = luck(s), q = b.skill ?? 0.5; w.go = gap > RANGE ? 1 : F.back > 0 ? -1 : 0; F.back = (F.back ?? 0) - dt; w.block = F.hold > 0; F.hold = (F.hold ?? 0) - dt; if ((F.wait -= dt) <= 0) { F.wait = 0.52 - 0.26 * q + R.next() * 0.4; if (O.act === 'slam' && O.t < 0.45 && gap < 3.4 && R.chance(0.25 + 0.6 * q)) F.next = [R.chance(0.65) ? 'dodge' : 'jab', 0.1]; else if (O.act === 'jab' && R.chance(0.2 + 0.35 * q)) F.hold = 0.55; else if (gap < 2.6) { const d = R.next(); if (d < 0.5) F.next = ['jab', 0.1]; else if (d < 0.5 + (O.block ? 0.4 : 0.2)) F.next = ['slam', 0.1]; else if (d < 0.8) F.back = 0.4; } } }
  if (!F.act && F.next) { start(F, F.next[0]); F.next = null; } else if (F.next && (F.next[1] -= dt) <= 0) F.next = null; F.block = !F.act && w.block; F.walk = !F.act && !F.block && Math.abs(w.go) > 0.2 ? Math.sign(w.go) : 0; F.x += k * dt * (F.act === 'dodge' ? (F.t < 0.25 ? -5 : 0) : F.act === 'hurt' ? -2.4 : F.act === 'slam' && F.t > 0.36 && F.t < 0.52 ? 6 : F.walk * 4 * b.S.speed ** 0.5);
}
function hits(s, F, O) {
  const M = MOVES[F.act]; if (!M?.hit || F.done || F.t < M.hit) return; F.done = true; const a = s.birds[F.id], b = s.birds[O.id], mid = (F.x + O.x) / 2; if (Math.abs(O.x - F.x) > M.far) return; if (O.act === 'dodge' && O.t < 0.34) { O.edge = 1.1; note(s, b, 'Dodged!'); return; }
  if (O.block && F.act === 'jab') { start(F, 'stun'); note(s, b, 'Blocked!'); s.mark('thud', mid, 2.4, 0, { sound: 'body', q: 0.4 }); return; } const hard = F.act === 'slam', hurt = M.hurt * (O.block ? 1.25 : 1) * (F.edge > 0 ? 1.7 : 1) * (hard && O.act === 'slam' ? 1.2 : 1) * a.S.dash ** 0.35 / b.S.steady ** 0.35; if (F.edge > 0) note(s, a, 'Counter!'); else if (O.block) note(s, a, 'Guard broken!'); F.edge = 0;
  F.hits++; O.hp = Math.max(0, O.hp - hurt); if (hard || O.act !== 'slam') { start(O, hard ? 'stun' : 'hurt'); O.next = null; } O.x += (F.x < O.x ? 1 : -1) * (hard ? 0.7 : 0.2); s.mark('pow', mid, 3, -0.4, { color: hard ? '#ffd21f' : b.color, sound: hard ? 'slam' : 'swat' }); s.tell(b, 'bump', { force: hard ? 1 : 0.5 }); s.tell(a, 'bump', { force: hard ? 0.6 : 0.25 }); if (hard) s.mark('roar', 0, 0, 0, { sound: 'ooh' });
}
const note = (s, b, text) => { const F = fighterOf(s, b); F.say = text; F.said = s.show.t; };
/** Both are out for the night. The bench sends somebody on; with no bench, a fan from the front row puts on a shirt. */
function eject(s) {
  const S = s.show, ids = S.sides.map((q) => q.id), names = ids.map((id) => s.birds[id].name); thaw(s);
  for (const id of ids) { const b = s.birds[id], B = s.squad[b.team], p = B.filter((q) => q.fouls < OUTS).sort((x, y) => y.ovr * y.energy - x.ovr * x.energy)[0]; b.fouls = Math.max(b.fouls, OUTS); b.fire = 0; if (p) sub(s, b, p); else if (s.fans[b.team]) { const q = s.fans[b.team]; s.fans[b.team] = null; B.push(q); sub(s, b, q); } }
  for (const C of s.coach) C.subs = {}; s.news = { text: `${names.join(' and ')} are ejected`, team: s.birds[ids[0]].team, until: s.time + 4 };
}

// ---------- what it looks like
/** Where the television cameras are. */
export function dramaEye(s, aspect = 1.6) {
  const S = s.show, t = S.t, wide = aspect < 1.1 ? 1.35 : 1; if (S.kind === 'hype') { const { x, z } = S, v = s.birds[S.b]; if (t > 3.3 && v && v.team !== s.birds[S.a].team) return { p: [v.x + 1.1, 2.9, v.z - 5.4 * wide + (t - 3.3) * 0.7], l: [v.x, 2.5, v.z], fov: 40, rate: 60, cut: true }; if (t < 1.5) return { p: [x + 1.5 - t * 0.7, 1.1 + t * 0.35, z - (6.4 - t * 0.9) * wide], l: [x, 3, z], fov: 42, rate: 60, cut: true }; const a = -0.75 + (t - 1.5) * 0.62; return { p: [x + Math.sin(a) * 10.5 * wide, 3.4, z - Math.cos(a) * 10.5 * wide], l: [x, 2.6, z + 0.5], fov: 46, rate: 60, cut: true }; }
  const [A, B] = S.sides, m = (A.x + B.x) / 2, T = t - S.at; if (S.st === 'beef') return T < 1.3 ? { p: [3.4 - T * 0.5, 3.3, -4.4 * wide], l: [0, 3, 0], fov: 38, rate: 60, cut: true } : { p: [-2.8 + T * 0.4, 1.4, -5.6 * wide], l: [0, 3.1, 0], fov: 44, rate: 60, cut: true }; if (S.st === 'fight') return { p: [m * 0.7, 3, -(8.4 + Math.max(0, B.x - A.x - 3) * 0.8) * wide], l: [m * 0.7, 2.5, 0], fov: 46, rate: 60, cut: true }; return { p: [m, 3.6, -(9 + (S.st === 'out' ? T * 1.6 : 0)) * wide], l: [m, 2.2, 0], fov: 46, rate: 60, cut: true };
}
/** What part a bird plays, for its pose. */
export function roleOf(s, b) {
  const S = s.show; if (S.kind === 'hype') { const a = s.birds[S.a]; return { part: b === a ? (S.t < 1.5 ? 'star' : 'party') : b.team === a.team ? 'mate' : 'loser', t: S.t, n: S.n + b.id * 3, how: S.what === 'oop' || S.what === 'poster' ? 'slam' : S.what === 'broke' ? 'broke' : S.what === 'slam' ? 'slam' : 'three' }; }
  const F = fighterOf(s, b); if (!F) return { part: 'crowd', t: S.t, n: b.id * 3 }; if (S.st === 'beef') return { part: 'beef', t: S.t, n: b.id }; if (S.st === 'out') return { part: 'leave', t: S.t, n: b.id }; if (S.st === 'end') return { part: S.sides[S.won] === F ? 'champ' : S.ko ? 'down' : 'loser', t: S.t, n: b.id }; return { part: 'fight', act: F.block ? 'block' : F.act, u: F.act ? clamp(F.t / MOVES[F.act].all, 0, 1) : 0, walk: F.walk, t: S.t, n: b.id };
}
