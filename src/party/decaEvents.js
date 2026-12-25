// The ten events of the Beakathlon, by the World Athletics rules for combined events (Technical Rule 39): what the buttons do in each, how far and how fast that gets a bird, and the official points tables. No rendering here.
//   Two buttons do everything. run: hammer it to run; the faster, the quicker. act: jump, plant, throw. Either one works where only one is needed.
//   b.s: metres to go, counted up to 0 at the finish, the take-off board or the bar. b.need: how fast the button is being hammered, 1 is full speed. b.meter: whatever is being timed right now.
import { clamp, lerp, wrapAngle } from '../core/math.js';

const { sin, cos, abs, max, min, PI, hypot } = Math, TAU = PI * 2, DEG = PI / 180;
export const CREAM = '#fff3d1', GOLD = '#ffd21f', MINT = '#7ff5c0', ROSE = '#ff9a8a';
export const TEMPO = 8, GREEN = [0.85, 1.3];   // taps a second for full speed, and what the gauge shows as good
/** Everyone has this long to begin an attempt, in seconds. The last fifteen are shown, as the judge's yellow flag. */
export const CLOCK = 60;
export const bell = (r) => (r.next() + r.next() + r.next() - 1.5) / 1.5;
const slip = (b) => 1.12 - b.skill;   // how far off a rival's timing tends to be

// ---------- the ground
/** The track: 400 metres round, straights along z. Everybody runs left-handed; the finish is at the end of the home straight. */
export const KERB = 36.5, HALF = 42.195, LANE = 1.22, LANES = 8;
export const laneOff = (i) => 0.65 + LANE * i;
export const lapOf = (off) => 4 * HALF + TAU * (KERB + off);
/** Where s metres past the finish is, off metres out from the kerb. ref: the line the metres are counted along. chute: before the finish the straight simply goes on. */
export function onTrack(s, off, ref = off, chute = false) {
  const r = KERB + off, q = KERB + ref, bend = PI * q; if (chute && s <= 0) return { x: -r, z: HALF + s, psi: 0, bend: 0 };
  let u = ((s % lapOf(ref)) + lapOf(ref)) % lapOf(ref); if (u < bend) { const a = u / q; return { x: -r * cos(a), z: HALF + r * sin(a), psi: a, bend: 1 }; } u -= bend; if (u < 2 * HALF) return { x: r, z: HALF - u, psi: PI, bend: 0 };
  u -= 2 * HALF; if (u < bend) { const a = u / q; return { x: r * cos(a), z: -HALF - r * sin(a), psi: PI + a, bend: 1 }; } return { x: -r, z: -HALF + (u - bend), psi: 0, bend: 0 };
}
/** Field events: everybody has a place of their own, side by side across the grass, facing +z. */
export const ROWS = { long: 3.4, high: 8, vault: 5.2, shot: 5.4, discus: 5, spear: 3.2 }, LINE = { long: 4, high: 6, vault: 10, shot: -12, discus: -58, spear: -34 };
export const rowOf = (s, b, id) => -(b.id - (s.birds.length - 1) / 2) * min(ROWS[id], 58 / s.birds.length);

// ---------- running
/** One tick of legs: how fast the button is being hammered. */
function rhythm(b, tap, dt) {
  b.since += dt; if (tap) { const r = min(12, 1 / max(0.05, b.since)); b.rate = b.rate < 0.6 ? 3.2 : lerp(b.rate, r, 0.35); b.since = 0; } else if (b.since > 1.3 / max(b.rate, 1.2)) b.rate = max(0, min(b.rate, 1.15 / b.since) - dt); if (b.since > 1.1) b.rate = 0; b.need = b.rate / TEMPO;
}
/** What share of full speed that is worth. Every extra tap helps, a little less each time; balance upgrades make the most of tired thumbs. */
const pull = (b) => { const n = min(b.need, 1.45) * (1 + 0.12 * (b.S.steady - 1)); return n < 1 ? n ** 0.55 : 1 + 0.12 * (n - 1); };
function legs(b, tap, dt, top, tau) { rhythm(b, tap, dt); const want = top * b.S.speed ** 0.35 * pull(b), k = want > b.v ? tau / b.S.accel ** 0.5 : 1.1; b.v += (want - b.v) * (1 - Math.exp(-dt / k)); }
function stride(s, b, dt, k = 1) { const st = b.stride; b.speed = b.v * k; b.stride += (b.speed * dt) / (1.75 + 0.05 * b.speed); if (Math.floor(st) !== Math.floor(b.stride) && b.v > 1.5) s.tell(b, 'step', { gear: 1, rpm: 0.35 + b.v * 0.03 }); }
const go = (b, mode) => { b.mode = mode; b.modeT = 0; };
const seat = (b, q) => { const was = b.psi; b.x = q.x; b.z = q.z; b.psi = q.psi; b.view = q.psi; return wrapAngle(b.psi - was); };

// ---------- races
const places = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th'];
function toMarks(s, E) {
  s.gun = 2.1 + s.rng.range(0.5, 1.5); s.told = 0; s.home = 0; s.recall = 0; s.warned = false; const lots = s.birds.map((_, i) => i); for (let i = lots.length - 1; i > 0; i--) { const j = Math.floor(s.rng.next() * (i + 1)); [lots[i], lots[j]] = [lots[j], lots[i]]; }   // lanes are drawn by lot
  s.birds.forEach((b, n) => { const i = lots[n]; Object.assign(b, { s: -E.dist, lane: i, side: laneOff(i), en: 1, blown: false, false: false, lock: 0, kick: 0, res: null, hit: [], jumpT: -1, leaned: false, last: false, pack: false, tried: -1, dq: false }); go(b, 'marks'); if (E.id === 'mile') { b.side = 0.5 + (i % 4) * 1.3; b.s -= Math.floor(i / 4) * 0.8; } b.s0 = b.s; E.sit(b); if (b.retired) go(b, 'home'); });
}
/** The starter: marks, set, gun. The same words for everybody. */
function starter(s) {
  if (s.recall > 0) { s.recall -= 1 / 60; if (s.recall <= 0) { s.stageT = 0; s.told = 0; s.gun = 2.1 + s.rng.range(0.5, 1.5); for (const b of s.birds) if (b.mode === 'run' || b.mode === 'marks') { const E = EV[s.ev]; b.s = b.s0; b.v = b.rate = b.need = b.speed = 0; b.since = 9; b.lock = 0; b.jumpT = -1; b.y = 0; b.grounded = true; b.en = 1; go(b, 'marks'); E.sit(b); } } return; }
  const t = s.stageT, long = EV[s.ev].id === 'mile'; const say = (n, text, c) => { if (s.told < n) { s.told = n; for (const b of s.birds) s.say(b, text, c); } }; if (t > s.gun) { if (s.told < 3) { say(3, 'Go!', MINT); s.mark('gun', -KERB - 4, 2.4, HALF - 90, { sound: 'pistol' }); } } else if (t > 1.5 && !long) say(2, 'Set…', GOLD); else if (t > 0.15) say(1, 'On your marks', CREAM); }
/** Someone went before the gun, or within a tenth of a second of it. The first time in a race the whole field is warned; after that whoever does it is out of the race. */
export const REACT = 0.1;
function tooSoon(s, b) {
  if (s.recall > 0) return; s.mark('gun', -KERB - 4, 2.4, HALF - 90, { sound: 'pistol' }); s.tell(b, 'hurt'); if (s.warned) { b.res = null; b.dq = true; go(b, 'home'); s.say(b, 'Second false start: disqualified', ROSE); } else for (const o of s.birds) if (o !== b) s.say(o, `False start by ${b.name}. One more and you are out`, GOLD); if (!s.warned) s.say(b, 'False start! The whole field is warned', ROSE); s.warned = true; s.recall = 2.2;
}
/** Times are read to the thousandth and rounded up to the next hundredth. */
export const clocked = (t) => Math.ceil(t * 100 - 1e-6) / 100;
function finishRace(s, b, E, t) { t = clocked(t); b.res = t; s.home++; go(b, 'home'); s.tell(b, 'cup'); s.say(b, `${places[s.home - 1]}: ${E.show(t)}`, s.home === 1 ? GOLD : MINT); s.mark('ring', b.x, 1.5, b.z, { color: b.color }); }
const raceOver = (s, E) => { const T = s.stageT - s.gun, out = s.birds.filter((b) => b.mode === 'marks' || b.mode === 'run'); if (!out.length) return true; const people = out.some((b) => b.human >= 0); s.wait = s.home > 0 && (!people || out.length === 1) ? s.wait + 1 / 60 : 0; if (T > E.cap || s.wait > (people ? 14 : 6)) { for (const b of out) { b.res = null; go(b, 'home'); s.say(b, 'Did not finish', ROSE); } return true; } return false; };
/** Before the gun, and after the line. True: nothing more to do this tick. */
function aside(s, b, w, dt, E) {
  if (b.mode === 'marks' || (s.recall > 0 && b.mode === 'run')) { if (s.recall > 0) { b.v = max(0, b.v - dt * 9); b.speed = b.v; return true; } if (s.stageT < s.gun + REACT) { if (w.run && s.stageT - w.ago > 1.6) tooSoon(s, b); return true; } if (w.run) b.began = true; b.rate = 0; b.since = 9; go(b, 'run'); }
  if (b.mode === 'run' && (w.run || w.act)) b.began = true;
  if (b.mode === 'home') { b.v = max(0, b.v - dt * (b.v > 4 ? 5 : 2.5)); b.s += b.v * dt * lerp(1, E.haste, clamp(b.v / 8, 0, 1)); b.y = 0; b.grounded = true; b.need = b.rate = 0; stride(s, b, dt, 1); E.sit(b); return true; } return false;
}
const across = (s, b, v, haste) => (s.stageT - s.gun) * haste - max(0, b.s) / max(v, 1);

const dash = {
  id: 'dash', name: '100 metres', short: '100 m', kind: 'run', dist: 100, haste: 1, cap: 26, table: [25.4347, 18, 1.81], show: (t) => `${t.toFixed(2)} s`, sky: 0,
  how: ['Wait for the gun, then hammer {run}: the faster you tap, the faster you run', 'One false start warns everybody. The next one puts you out', 'Press {act} right before the line to lean'],
  setup: (s) => toMarks(s, dash), sit(b) { seat(b, onTrack(b.s, b.side, b.side, true)); }, over: (s) => raceOver(s, dash), tick: starter,
  own(s, b, w, dt) {
    if (aside(s, b, w, dt, dash)) return; legs(b, w.run, dt, 11.35, 1.3); b.s += b.v * dt; stride(s, b, dt); dash.sit(b);
    if (w.act && b.s > -9 && !b.leaned) { b.leaned = true; b.lean = -b.s < 2.4 ? 0.07 : 0; s.say(b, b.lean ? 'Great lean!' : 'Leaned too early', b.lean ? MINT : ROSE); if (!b.lean) b.v *= 0.93; } if (b.s >= 0) finishRace(s, b, dash, across(s, b, b.v, 1) - (b.leaned ? b.lean : 0));
  },
  brain(s, b, P) { return { run: P.tap, act: b.s > -P.lean }; },
};
const HURDLES = Array.from({ length: 10 }, (_, i) => -110 + 13.72 + 9.14 * i), AIR = 0.46;
export { HURDLES };
const hurdles = {
  id: 'hurdles', name: '110 metre hurdles', short: 'Hurdles', kind: 'run', dist: 110, haste: 1, cap: 34, table: [5.74352, 28.5, 1.92], show: (t) => `${t.toFixed(2)} s`, sky: 0,
  how: ['Hammer {run} to sprint, and press {act} just before each hurdle', 'Knocking one over only slows you down', 'Running through one without jumping disqualifies you'],
  setup: (s) => toMarks(s, hurdles), sit(b) { seat(b, onTrack(b.s, b.side, b.side, true)); }, over: (s) => raceOver(s, hurdles), tick: starter,
  /** Metres to the next hurdle still standing in front of this bird. */
  next: (b) => HURDLES.findIndex((h) => h > b.s + 0.05), ideal: (b) => max(1.2, (b.v * AIR) / 2),
  own(s, b, w, dt) {
    if (aside(s, b, w, dt, hurdles)) return; const was = b.s, up = b.jumpT >= 0; if (up) { b.since = 0.1; b.jumpT += dt; if (b.jumpT >= AIR) { b.jumpT = -1; b.y = 0; b.grounded = true; b.airTime = 0; s.tell(b, 'land', { grade: 'ok', force: 0.2 }); } else { const u = b.jumpT / AIR; b.y = 4 * 1.05 * u * (1 - u); b.airTime = b.jumpT; } } else legs(b, w.run, dt, b.lock > 0 ? 6 : 9.1, 1.15); if (b.lock > 0) b.lock -= dt;
    b.s += b.v * dt; stride(s, b, up ? 0 : dt); if (up) b.speed = b.v; hurdles.sit(b);
    if (w.act && !up) { const n = hurdles.next(b), at = b.s - b.v * w.ago; if (n >= 0 && HURDLES[n] - b.s < 7) { const off = HURDLES[n] - at - hurdles.ideal(b); b.jumpT = min(0.12, w.ago); b.grounded = false; b.tried = n; s.tell(b, 'jump'); if (abs(off) < 0.5 * b.S.steady) { b.v = min(b.v * 1.035, 12.5); s.say(b, 'Clean!', MINT); s.tell(b, 'tick'); } } else { b.jumpT = 0; b.grounded = false; s.tell(b, 'jump'); } }
    HURDLES.forEach((h, i) => { if (was < h && b.s >= h && b.y < 0.62) { if (b.tried !== i && b.mode === 'run') { b.dq = true; b.res = null; b.y = 0; b.jumpT = -1; b.grounded = true; go(b, 'home'); s.mark('clack', b.x, 1, b.z, { sound: 'clank' }); s.tell(b, 'hurt'); s.say(b, 'Ran through it: disqualified', ROSE); return; } b.hit.push(i); b.v *= 0.6; b.lock = 0.35; s.say(b, b.y > 0.05 ? 'Clipped it' : 'Straight through it', ROSE); s.tell(b, 'hurt'); s.mark('clack', b.x, 1, b.z, { sound: 'clank' }); s.mark('spark', b.x, 1, b.z); } });
    if (b.s >= 0 && b.mode === 'run') { b.y = 0; b.grounded = true; b.jumpT = -1; finishRace(s, b, hurdles, across(s, b, b.v, 1)); }
  },
  brain(s, b, P) { const n = hurdles.next(b), M = b.mind; if (n !== M.hn) { M.hn = n; M.ho = bell(s.rng) * 1.7 * slip(b); } return { run: P.tap, act: n >= 0 && HURDLES[n] - b.s < hurdles.ideal(b) + M.ho }; },
};
const quarter = {
  id: 'quarter', name: '400 metres', short: '400 m', kind: 'run', dist: 400, haste: 2, cap: 48, table: [1.53775, 82, 1.81], show: (t) => `${t.toFixed(2)} s`, sky: 1, tired: true,
  how: ['One lap in your own lane. Hammer {run} to run', 'Full speed drains your legs: tap slower when the bar runs low', 'Save something for the last straight. The clock runs double here'],
  setup: (s) => toMarks(s, quarter), sit(b) { return seat(b, onTrack(b.s, b.side)); }, over: (s) => raceOver(s, quarter), tick: starter,
  own(s, b, w, dt) {
    if (aside(s, b, w, dt, quarter)) return; rhythm(b, w.run, dt); const q = min(b.need, 1.3), burn = q > 0.55 ? ((q - 0.55) / 0.45) ** 1.3 / (13.5 * b.S.tank ** 0.45) : -(0.55 - q) * 0.12 * b.S.recharge; b.en = clamp(b.en - burn * dt, 0, 1); if (b.en <= 0 && !b.blown) { b.blown = true; s.say(b, 'Legs like jelly', ROSE); } if (b.en > 0.12) b.blown = false;
    const want = 9.35 * b.S.speed ** 0.35 * min(1, q ** 0.4) * (b.blown ? 0.7 : 1); b.v += (want - b.v) * (1 - Math.exp((-dt * 2) / (want > b.v ? 1.5 / b.S.accel ** 0.5 : 1))); b.s += b.v * dt * 2; const d = quarter.sit(b); b.yawRate = d / dt; stride(s, b, dt, 1.5); if (!b.last && b.s > -HALF * 2) { b.last = true; s.say(b, 'Last straight!', GOLD); } if (b.s >= 0) finishRace(s, b, quarter, across(s, b, b.v, 2));
  },
  brain(s, b, P) { const left = -b.s / 17, all = b.en * 13.5; return { run: P.beat((TEMPO / 5.5) * (b.blown ? 2.5 : all > left ? 5.6 : 3.6 + 1.0 * b.skill + 0.8 * clamp(b.en - left / 26, -0.5, 0.5))) }; },
};
/** Taps a second that count as pushing the pace in the 1500 metres. */
export const PUSH = 4;
const mile = {
  id: 'mile', name: '1500 metres', short: '1500 m', kind: 'run', dist: 1500, haste: 4, cap: 105, table: [0.03768, 480, 1.85], show: (t) => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`, sky: 2, tired: true,
  how: ['Hammer {run} to push the pace, stop tapping to get your breath back', 'Tuck in behind another bird to save breath. Steer with {stick}', 'Press {act} once for your final kick. The clock runs four times as fast'],
  setup: (s) => toMarks(s, mile), sit(b) { return seat(b, onTrack(b.s, b.side, 0.5)); }, over: (s) => raceOver(s, mile), tick: starter,
  own(s, b, w, dt) {
    if (aside(s, b, w, dt, mile)) return; rhythm(b, w.run, dt); const near = s.birds.filter((o) => o !== b && (o.mode === 'run' || o.mode === 'marks')), ahead = (o) => o.s - b.s; b.pack = near.some((o) => ahead(o) > 0.6 && ahead(o) < 9 * b.S.reach ** 0.4 && abs(o.side - b.side) < 0.95);
    if (w.act && !b.kick && s.stageT > s.gun + 3) { b.kick = 1; b.en = min(1, b.en + 0.22); s.say(b, 'Kick!', GOLD); s.tell(b, 'boost', { level: 2 }); } if (b.kick === 1 && b.en <= 0) b.kick = 2; const kick = b.kick === 1, push = kick || (b.rate > PUSH && !b.blown), tank = b.S.tank ** 0.45; b.push = push;
    b.en = clamp(b.en + (kick ? -dt / (7 * tank) : push ? (-dt / (18 * tank)) * (b.pack ? 0.5 : 1) : (dt / 42) * b.S.recharge * (b.pack ? 1.6 : 1)), 0, 1); if (b.en <= 0 && !b.blown) { b.blown = true; s.say(b, 'Out of breath', ROSE); } if (b.en > 0.14) b.blown = false;
    let want = (kick ? 7.9 : push ? 6.7 : b.blown ? 4.5 : 5.4) * b.S.speed ** 0.3; const at = onTrack(b.s, b.side, 0.5), block = near.find((o) => ahead(o) > 0 && ahead(o) < 2.2 && abs(o.side - b.side) < 0.8); if (block) want = min(want, block.v * 0.98);
    b.v += (want - b.v) * (1 - Math.exp(-dt * (want > b.v ? 2.6 * b.S.accel ** 0.3 : 3))); const swing = clamp(w.mx ?? 0, -1, 1) * 3.4 * b.S.turn ** 0.3 * dt, next = clamp(b.side + swing, 0.5, 8.6); if (!near.some((o) => abs(ahead(o)) < 1.7 && abs(o.side - next) < 0.75 && abs(o.side - next) < abs(o.side - b.side))) b.side = next;
    b.s += b.v * dt * 4 * (at.bend ? (KERB + 0.5) / (KERB + b.side) : 1); const d = mile.sit(b); b.yawRate = d / dt; stride(s, b, dt, 2); if (!b.last && b.s > -400) { b.last = true; s.say(b, b.kick ? 'Last lap!' : 'Last lap! Your kick is ready', GOLD); s.tell(b, 'bell'); } if (b.s >= 0) finishRace(s, b, mile, across(s, b, b.v, 4));
  },
  brain(s, b, P, dt) {
    const M = b.mind; M.think = (M.think ?? 0) - dt; if (M.think <= 0) { M.think = 0.3; const left = -b.s / 1500; if (b.en < 0.18 + 0.1 * s.rng.next()) M.push = false; else if (b.en > 0.35 + 0.65 * (1 - b.skill) * s.rng.next()) M.push = s.rng.next() < 0.25 + b.skill; const front = s.birds.find((o) => o !== b && o.mode === 'run' && o.s > b.s && o.s - b.s < 5 && abs(o.side - b.side) < 0.95); M.want = front && front.v < b.v * 1.02 && M.push ? min(front.side + 1.35, 8) : 0.5; }
    return { run: M.push && P.beat(6), act: b.s > -(b.en + 0.2) * 215 * b.S.tank ** 0.45 * (1 + (P.luck - 0.9) * 1.6 * slip(b)), mx: clamp((M.want - b.side) * 1.5, -1, 1) };
  },
};

// ---------- field events
export const arc = (a, best, width) => max(0.35, 1 - ((a - best) / width) ** 2);
function fresh(s, b, E) { if (b.retired) return go(b, 'rest'); b.v = b.rate = b.need = 0; b.since = 9; b.s = -E.runway; b.y = 0; b.grounded = true; b.airTime = 0; b.speed = 0; b.meter = null; b.land = null; b.grade = 0; b.spin = 0; b.mind.plan = null; go(b, 'ready'); b.psi = b.view = 0; E.sit(b, s); b.ball.on = !!E.ball; }
function field(s, E) { s.birds.forEach((b) => { Object.assign(b, { tries: [], best: 0, bar: E.bar ?? 0, row: rowOf(s, b, E.id), res: null, knocked: 0 }); fresh(s, b, E); }); }
/** An attempt is over. r: metres, or null for a foul or a miss. */
function mark(s, b, E, r, word, c) {
  if (r !== null) r = Math.floor(r * 100 + 1e-6) / 100;   // measured to the whole centimetre below
  b.began = true; b.tries.push(r === null ? -1 : r); b.last = b.tries.at(-1); const good = r !== null && b.last > b.best; if (good) { b.best = b.last; if (b.tries.length > 1 && !E.bar) s.mark('ring', b.x, 1.8, b.z, { color: b.color }); } b.res = b.best || null; b.meter = null; go(b, 'mark');
  s.say(b, word ?? (good && b.tries.length > 1 ? `${E.show(b.last)}, your best!` : E.show(b.last)), c ?? (r === null ? ROSE : good ? GOLD : CREAM)); if (r === null) s.tell(b, 'hurt'); else { s.tell(b, 'cup'); if (pointsOf(E, b.last) > 900) s.mark('cheer', b.x, 1, b.z, { sound: 'roar' }); }
}
/** Between attempts. True: nothing more to do this tick. */
function between(s, b, w, dt, E) {
  if (b.mode === 'mark') { b.speed = b.v = 0; if (b.modeT > (E.step ? 1.5 : 1.9)) { if (E.step) after(s, b, E); else if (b.tries.length >= E.tries) go(b, 'rest'); else fresh(s, b, E); } return true; } if (b.mode === 'rest' || b.mode === 'wait') return true;
  if (b.mode === 'ready' && b.modeT > CLOCK) { if (!b.began && !b.tries.length) { b.idle = true; go(b, 'rest'); } else { mark(s, b, E, null, 'Out of time'); if (E.step) missed(b); } return true; } return false;
}
const settled = (s) => s.birds.every((b) => b.mode === 'rest');
/** Running up to a line: tap to go, press act to plant the foot. Returns the metres left at the plant once it happens. */
function runUp(s, b, w, dt, E, top) {
  if (b.mode === 'ready') { if (!w.run) return null; b.rate = 0; go(b, 'run'); } legs(b, w.run, dt, top, 1.25); b.s += b.v * dt; stride(s, b, dt); E.sit(b, s); if (w.act && b.s > -9) return -(b.s - b.v * w.ago); return null;   // a press far from the line is a slip of the thumb, not a try
}
const flat = (id) => (b) => { b.x = b.row; b.z = LINE[id] + b.s; };
/** The angle climbs for as long as the button is down. True on letting go. */
function dial(b, w, dt, T = 0.72) { const m = (b.meter ??= { kind: 'angle', at: 8 }); m.at = min(70, 8 + (62 * b.modeT) / T); if (w.acts && m.at < 70) return false; m.at = clamp(m.at - (62 * w.ago) / T, 5, 70); return true; }

/** After a foul a rival plays it safer. */
const fouls = (b) => b.tries.filter((q) => q < 0).length;
const long = {
  id: 'long', name: 'Long jump', short: 'Long jump', kind: 'field', tries: 3, runway: 36, table: [0.14354, 220, 1.4], cm: true, show: (m) => `${m.toFixed(2)} m`, sky: 0,
  how: ['Three jumps. Hammer {run} for speed', 'Hold {act} just before the red line, let go in the green. Over the line is a foul', 'Press {act} once more as you land, to throw your feet forward'],
  setup: (s) => field(s, long), sit: flat('long'), over: settled, best: 40,
  own(s, b, w, dt) {
    if (between(s, b, w, dt, long)) return;
    if (b.mode === 'ready' || b.mode === 'run') { const gap = runUp(s, b, w, dt, long, 11.35); if (gap !== null) { if (gap < 0) return mark(s, b, long, null, 'Over the line: foul'); b.gap = max(0, gap); b.s = -b.gap; long.sit(b); go(b, 'plant'); s.tell(b, 'thud'); if (b.gap < 0.25) s.say(b, 'Perfect take-off!', MINT); } else if (b.s > 0.45) mark(s, b, long, null, 'Over the line: foul'); return; }
    if (b.mode === 'plant') { if (dial(b, w, dt)) { b.angle = b.meter.at; b.far = 7.35 * (b.v / 10.8) ** 1.1 * arc(b.angle, long.best, 46) * b.S.jump ** 0.5; b.meter = null; b.from = b.s; go(b, 'fly'); b.grounded = false; s.tell(b, 'jump'); } return; }
    const T = 1.0, u = min(1, b.modeT / T); b.s = b.from + b.far * u; long.sit(b); b.y = 4 * (0.7 + 1.1 * sin(b.angle * DEG)) * u * (1 - u); b.airTime = b.modeT; b.speed = 4; if (w.act && !b.grade && u > 0.35) { b.grade = T - b.modeT + w.ago < 0.24 * b.S.steady ** 0.5 ? 2 : 1; if (b.grade === 2) s.say(b, 'Feet forward!', MINT); else s.say(b, 'Too early', ROSE); }
    if (u >= 1) { b.grounded = true; b.airTime = 0; b.y = 0; s.mark('drip', b.x, 0.2, b.z, { color: '#ffe2a0', sound: 'thud' }); mark(s, b, long, max(0.5, b.far - b.gap + (b.grade === 2 ? 0.22 : 0))); }
  },
  brain(s, b, P) { if (b.mode === 'plant') return { acts: (b.meter?.at ?? 0) < P.angle }; if (b.mode === 'fly') return { act: b.modeT > 1 - P.late }; return { run: P.tap, act: -b.s < P.gap, acts: -b.s < P.gap }; },
  plan: (s, b, r) => ({ gap: max(0.1, 0.4 + 0.35 * slip(b) + bell(r) * 0.8 * slip(b)) + fouls(b) * 0.35, angle: 40 + bell(r) * 30 * slip(b), late: 0.1 + 0.4 * r.next() * slip(b) }),
};
const spear = {
  id: 'spear', name: 'Javelin', short: 'Javelin', kind: 'field', ball: true, tries: 3, runway: 30, table: [10.14, 7, 1.08], show: (m) => `${m.toFixed(2)} m`, sky: 1, best: 36,
  how: ['Three throws. Hammer {run} for speed', 'Hold {act} before the red line, let go in the green. Over the line is a foul', 'Too flat or too steep and it lands on its side, which does not count'],
  setup: (s) => field(s, spear), sit: flat('spear'), over: settled,
  own(s, b, w, dt) {
    if (between(s, b, w, dt, spear)) return;
    if (b.mode === 'ready' || b.mode === 'run') { const gap = runUp(s, b, w, dt, spear, 10.85); if (gap !== null) { if (gap < 0) return mark(s, b, spear, null, 'Over the line: foul'); b.gap = max(0, gap); b.s = -b.gap; spear.sit(b); go(b, 'plant'); s.tell(b, 'thud'); } else if (b.s > 0.4) mark(s, b, spear, null, 'Over the line: foul'); return; }
    if (b.mode === 'plant') { if (dial(b, w, dt)) loose(s, b, spear, 66 * (b.v / 10.4) ** 1.1 * arc(b.meter.at, spear.best, 48) * b.S.dash ** 0.3 * b.S.glide ** 0.08, b.meter.at, 0, 2.3); return; }
    fling(s, b, spear, dt);
  },
  brain: long.brain, plan: (s, b, r) => ({ gap: max(0.1, 0.6 + 1.2 * slip(b) + bell(r) * 1.8 * slip(b)) + fouls(b) * 0.6, angle: 36 + bell(r) * 30 * slip(b), late: 0 }),
};
/** Something leaves the wing. turn: how far off straight. */
function loose(s, b, E, far, angle, turn, T) { b.angle = angle; b.far = far; b.turn = turn; b.flyT = T; b.meter = null; b.from = b.s; go(b, 'fly'); s.tell(b, 'swing', { heavy: true }); s.tell(b, 'thwack', { force: 0.6 }); }
function fling(s, b, E, dt) {
  const u = min(1, b.modeT / b.flyT), d = b.far * u, x0 = b.x + 0, z0 = b.z + 0.4; b.speed = 0; b.v = 0; b.ball.x = x0 + sin(b.turn) * d; b.ball.z = z0 + cos(b.turn) * d; b.ball.y = 1.7 * (1 - u) + b.far * Math.tan(min(60, b.angle) * DEG) * 0.62 * u * (1 - u) + 0.1; b.ball.u = u;
  if (u >= 1) { s.mark('drip', b.ball.x, 0.2, b.ball.z, { color: '#8fe07a', sound: E.id === 'spear' ? 'javelin' : 'thud' }); const flat = E.id === 'spear' && (b.angle < TIP[0] || b.angle > TIP[1]), wide = abs(b.turn) / DEG > SECTOR; if (flat || wide) return mark(s, b, E, null, flat ? 'Did not land point first' : 'Outside the sector'); mark(s, b, E, max(1, b.far - (b.gap ?? 0) * (E.id === 'spear' ? 1 : 0))); }
}
/** A javelin only counts when its point lands first. */
export const TIP = [15, 62];
const swingBar = (t, T) => { const u = (t / T) % 2; return u < 1 ? u : 2 - u; };
const shot = {
  id: 'shot', name: 'Shot put', short: 'Shot put', kind: 'field', ball: true, tries: 3, runway: 0, table: [51.39, 1.5, 1.05], show: (m) => `${m.toFixed(2)} m`, sky: 0, best: 42,
  how: ['Three puts, one wing, from inside the circle', 'Hold {run} to wind up, let go when the bar is full', 'Then press {run} when the angle is in the green. Wait too long and you step out: a foul'],
  setup: (s) => field(s, shot), sit: flat('shot'), over: settled,
  own(s, b, w, dt) {
    if (between(s, b, w, dt, shot)) return; const press = w.run || w.act, held = w.runs || w.acts; b.gap = 0;
    if (b.mode === 'ready') { if (press) { go(b, 'load'); b.meter = { kind: 'power', at: 0 }; } return; }
    if (b.mode === 'load') { b.meter.at = swingBar(b.modeT, 0.95); if (held && b.modeT < 7) return; if (b.modeT < 0.12) { b.meter = null; return go(b, 'ready'); } b.power = swingBar(max(0, b.modeT - w.ago), 0.95); s.say(b, b.power > 0.93 ? 'Full power!' : b.power > 0.75 ? 'Good' : 'Weak', b.power > 0.93 ? MINT : b.power > 0.75 ? CREAM : ROSE); go(b, 'aim'); b.meter = { kind: 'angle', at: 8 }; return; }
    if (b.mode === 'aim') { b.meter.at = 8 + 62 * swingBar(b.modeT, 0.95); if (b.modeT > 6) return mark(s, b, shot, null, 'Stepped out of the circle'); if (press && b.modeT > 0.08) { const a = 8 + 62 * swingBar(max(0, b.modeT - w.ago), 0.95); loose(s, b, shot, 16.6 * (0.42 + 0.58 * b.power) * arc(a, shot.best, 46) * b.S.dash ** 0.3 * b.S.steady ** 0.2, a, 0, 1.45); } return; }
    fling(s, b, shot, dt);
  },
  brain(s, b, P) { if (b.mode === 'ready') return { run: b.modeT > P.wait, runs: b.modeT > P.wait }; if (b.mode === 'load') return { runs: b.modeT < 0.95 * P.power }; if (b.mode === 'aim') return { act: b.meter.at > P.angle && b.modeT < 0.95 }; return {}; },
  plan: (s, b, r) => ({ power: 1 + bell(r) * 0.62 * slip(b), angle: 42 + bell(r) * 46 * slip(b) }),
};
/** Degrees either side of straight ahead: the landing sector is 34.92 wide, and beyond CAGE the net catches it. */
export const SECTOR = 17.46, CAGE = 38;
const discus = {
  id: 'discus', name: 'Discus', short: 'Discus', kind: 'field', ball: true, tries: 3, runway: 0, table: [12.91, 4, 1.1], show: (m) => `${m.toFixed(2)} m`, sky: 1,
  how: ['Three throws. Hammer {run} to spin faster, or roll {stick} round and round', 'Press {act} when the arrow points into the green sector', 'Outside the sector, or into the net, is a foul'],
  setup: (s) => field(s, discus), sit: flat('discus'), over: settled, turn: (b) => TAU * (0.24 + 0.44 * b.spin),
  own(s, b, w, dt) {
    if (between(s, b, w, dt, discus)) return; b.gap = 0; let tap = w.run; const m = hypot(w.mx ?? 0, w.my ?? 0); if (m > 0.6) { const a = Math.atan2(w.mx, w.my); if (b.held.roll !== undefined && b.held.roll !== null) { b.held.sum = (b.held.sum ?? 0) + abs(wrapAngle(a - b.held.roll)); if (b.held.sum > PI / 2.4) { b.held.sum = 0; tap = true; } } b.held.roll = a; } else b.held.roll = null;
    if (b.mode === 'ready') { if (!tap) return; b.rate = 0; b.meter = { kind: 'gap', at: 0 }; go(b, 'spin'); }
    if (b.mode === 'spin') { rhythm(b, tap, dt); const want = min(1, b.need / 0.95); b.spin += (want - b.spin) * (1 - Math.exp(-dt / (0.95 / b.S.accel ** 0.4))); const o = discus.turn(b); b.psi = wrapAngle(b.psi + o * dt); b.meter.at = b.psi; b.speed = 2 + 5 * b.spin; b.stride += b.speed * dt * 0.4;
      if (w.act && b.modeT > 0.25) { const a = wrapAngle(b.psi - o * w.ago), off = abs(a) / DEG; if (off > CAGE) { b.speed = 0; s.mark('spark', b.x + sin(a) * 2.6, 1.6, b.z + cos(a) * 2.6, { sound: 'clank' }); b.psi = 0; return mark(s, b, discus, null, 'Into the net'); } if (off < 6) s.say(b, 'Dead straight!', MINT); loose(s, b, discus, 49.5 * (0.34 + 0.66 * b.spin) * (off < 6 ? 1 : 1 - min(1, (off - 6) / 24) * 0.25) * b.S.dash ** 0.35 * b.S.grip ** 0.1, 34, a, 2.1); return; }
      if (b.modeT > 10) { b.speed = 0; b.psi = 0; mark(s, b, discus, null, 'Too dizzy'); } return; }
    b.psi *= Math.exp(-dt * 4); fling(s, b, discus, dt);
  },
  brain(s, b, P) { if (b.mode === 'ready') return { run: b.modeT > P.wait }; const a = b.psi / DEG, step = (discus.turn(b) / DEG) / 60; return { run: P.tap, act: b.mode === 'spin' && b.modeT > P.spins && a >= P.off && a < P.off + step * 1.01 }; },
  plan: (s, b, r) => ({ off: bell(r) * 34 * slip(b), spins: 2.4 + r.next() * 1.2 }),
};
/** The bar is the same for everybody and only ever goes up, by 3 cm in the high jump and 10 cm in the pole vault. At each height a bird jumps or passes; it goes on when it is over, and three misses in a row, at whatever heights, end its event. */
function missed(b) { b.miss++; }
function pass(s, b) { b.last = 0; b.passed = b.bar; b.meter = null; s.say(b, 'Pass', CREAM); go(b, 'wait'); }
/** After an attempt: over it, out, or another go at the same height. */
function after(s, b, E) { if (b.miss >= 3) { s.say(b, b.best ? `Three misses. Your best: ${E.show(b.best)}` : 'Three misses: no height', CREAM); go(b, 'rest'); } else if (b.last > 0) go(b, 'wait'); else fresh(s, b, E); }
/** When everyone left has cleared the height or passed it, up it goes. */
function lift(s, E) { const left = s.birds.filter((b) => b.mode !== 'rest'); if (!left.length || left.some((b) => b.mode !== 'wait' || b.modeT < (b.last > 0 && b.human >= 0 ? 0.3 : 0.05))) return; s.bar = Math.round((s.bar + E.step) * 100) / 100; if (s.bar > E.most) { left.forEach((b) => go(b, 'rest')); return; } for (const b of left) { b.bar = s.bar; fresh(s, b, E); } }
const vertical = (s, E) => { field(s, E); s.bar = E.bar; s.birds.forEach((b) => { b.miss = 0; b.passed = 0; b.mind.open = null; }); };
const high = {
  id: 'high', name: 'High jump', short: 'High jump', kind: 'field', tries: 3, runway: 0, bar: 1.4, step: 0.03, most: 2.6, table: [0.8465, 75, 1.42], cm: true, show: (m) => `${m.toFixed(2)} m`, sky: 1, run: 1.9, top: 0.48, air: 1.05,
  how: ['{run} starts your run-up. Press {run} when the ring closes, and again at the very top', 'The bar goes up 3 cm at a time, for everybody. {act} passes a height', 'Three misses in a row and you are done. Your best height counts'],
  setup: (s) => vertical(s, high), over: settled, tick: (s) => lift(s, high),
  /** A curved run to the bar, always from the same side. */
  sit(b) { const u = b.mode === 'run' ? min(1.08, b.modeT / high.run) : b.mode === 'ready' ? 0 : 1, at = (k) => [b.row - 4.6 * (1 - k) ** 1.8, LINE.high - 1 - 9.5 * (1 - k)]; if (['fly', 'mark', 'rest', 'wait'].includes(b.mode)) return; const k = clamp(u, 0, 1), [x, z] = at(k), [X, Z] = at(min(1, k + 0.02)); b.x = x; b.z = z + max(0, u - 1) * 9; if (k < 0.98) b.psi = Math.atan2(X - x, Z - z) || 0; },
  own(s, b, w, dt) {
    if (between(s, b, w, dt, high)) return; const press = w.run || w.act; b.view = 0;
    if (b.mode === 'ready') { if (w.act && b.modeT > 0.12) return pass(s, b); if (w.run && b.modeT > 0.2) { b.began = true; go(b, 'run'); b.meter = { kind: 'ring', at: 0 }; } return; }
    if (b.mode === 'run') {
      b.meter.at = b.modeT / high.run; b.v = 3 + 4 * clamp(b.modeT, 0, 1); high.sit(b); stride(s, b, dt); if (press && b.modeT > high.run * 0.45) { const e = abs(b.modeT - w.ago - high.run); b.q = clamp(1 - (e - 0.035 * b.S.steady) / 0.32, 0, 1); b.peak = (1.5 + 0.64 * b.q) * b.S.jump ** 0.6; s.say(b, b.q > 0.97 ? 'Perfect jump!' : b.q > 0.7 ? 'Good' : b.modeT < high.run ? 'Early' : 'Late', b.q > 0.7 ? MINT : ROSE); b.grade = 0; go(b, 'fly'); b.meter = { kind: 'ring', at: 0, top: true }; b.grounded = false; s.tell(b, 'jump'); } else if (b.modeT > high.run + 0.33) { b.knocked = s.time; b.meter = null; b.speed = 0; s.mark('clack', b.x, 1.4, LINE.high, { sound: 'clank' }); missed(b); mark(s, b, high, null, 'Ran into the bar'); } return;
    }
    const t = b.modeT, u = min(1, t / high.air); b.meter.at = t / high.top; b.z = LINE.high - 1 + 3.7 * u; b.psi = b.psi * Math.exp(-dt * 6); b.y = max(4 * (b.peak - 0.62) * u * (1 - u), u > 0.6 ? 0.55 * u : 0); b.airTime = t; b.speed = 2;
    if (press && !b.grade && t > 0.08) { const e = abs(t - w.ago - high.top); b.arch = clamp(1 - (e - 0.04 * b.S.air) / 0.26, 0, 1); b.grade = b.arch > 0.95 ? 3 : b.arch > 0.5 ? 2 : 1; }
    if (!b.done && t > high.top + 0.16) { b.done = 1; b.height = b.peak - 0.24 * (1 - (b.grade ? b.arch : 0)); b.ok = b.height >= b.bar; if (!b.ok) { b.knocked = s.time; s.mark('clack', b.row, b.bar, LINE.high, { sound: 'clank' }); } }
    if (u >= 1) { b.done = 0; b.y = 0.55; b.grounded = true; b.airTime = 0; s.tell(b, 'thud'); const H = b.bar; if (b.ok) b.miss = 0; else missed(b); mark(s, b, high, b.ok ? H : null, b.ok ? `Over ${high.show(H)}!` : b.height > H - 0.06 ? 'So close!' : 'Down it comes', b.ok ? GOLD : undefined); }
  },
  /** Rivals pass until the bar is worth their while. */
  opens: (s, b) => 1.55 + 0.32 * b.skill + 0.75 * (b.S.jump ** 0.6 - 1) - 0.12 * s.rng.next(),
  brain(s, b, P) { if (b.mode === 'ready') { if (P.skip || b.bar < (b.mind.open ??= high.opens(s, b))) return { act: Math.floor(b.modeT * 8) % 2 === 1 }; return { run: b.modeT > P.wait }; } if (b.mode === 'run') return { run: b.modeT > high.run + P.jump }; return { run: b.modeT > high.top + P.arch }; },
  plan: (s, b, r) => ({ skip: b.last > 0 && r.next() < 0.6, jump: bell(r) * 0.62 * slip(b), arch: bell(r) * 0.6 * slip(b) }),
};
const vault = {
  id: 'vault', name: 'Pole vault', short: 'Pole vault', kind: 'field', tries: 3, runway: 32, bar: 2.6, step: 0.1, most: 7, table: [0.2797, 100, 1.35], cm: true, show: (m) => `${m.toFixed(2)} m`, sky: 0, bend: 1.0, sweet: 0.72, air: 1.5, plant: [0.2, 2.3],
  how: ['Hammer {run} to sprint. Hold {act} in the green to plant the pole, let go in the green to fly', 'The bar goes up 10 cm at a time, for everybody. {act} before you run passes a height', 'Three misses in a row and you are done. Your best height counts'],
  setup: (s) => vertical(s, vault), sit: flat('vault'), over: settled, tick: (s) => lift(s, vault),
  own(s, b, w, dt) {
    if (between(s, b, w, dt, vault)) return;
    if (b.mode === 'ready' && w.act && b.modeT > 0.12) return pass(s, b);
    if (b.mode === 'ready' || b.mode === 'run') {
      const gap = runUp(s, b, w, dt, vault, 10.75); if (gap === null) { if (b.s > -0.15) { b.speed = 0; missed(b); mark(s, b, vault, null, 'Ran past the box'); } return; } if (gap > 6.5) { b.speed = 0; missed(b); mark(s, b, vault, null, 'Planted too early'); return; }
      const [lo, hi] = vault.plant; b.q = gap > hi ? clamp(1 - (gap - hi) / 3.4, 0, 1) : gap < lo ? 0.75 : 1; s.say(b, b.q > 0.95 ? 'Perfect plant!' : 'Early plant', b.q > 0.95 ? MINT : CREAM); b.from = b.s; go(b, 'bend'); b.meter = { kind: 'bend', at: 0 }; b.grounded = false; s.tell(b, 'thud'); return;
    }
    if (b.mode === 'bend') {
      const u = b.modeT / vault.bend; b.meter.at = u; b.airTime = b.modeT; b.speed = 2; b.s = lerp(b.from, -0.7, sin(min(1, u) * PI / 2)); vault.sit(b); b.y = b.bar * 0.62 * min(1, u) ** 1.7; if (w.acts && u < 1.12) return;
      const at = min(1.12, max(0, u - w.ago / vault.bend)); b.r = clamp(1 - (abs(at - vault.sweet) - 0.055 * b.S.steady ** 0.5) / 0.42, 0, 1); b.height = 5.2 * (b.v / 10.4) ** 1.1 * (0.66 + 0.15 * b.q + 0.19 * b.r) * b.S.jump ** 0.25 * b.S.glide ** 0.06; b.ok = b.height >= b.bar; b.y0 = b.y; b.meter = null; go(b, 'fly'); s.tell(b, 'swing', { heavy: true }); s.say(b, b.r > 0.97 ? 'Perfect release!' : b.r > 0.65 ? 'Good' : at < vault.sweet ? 'Too early' : 'Too late', b.r > 0.65 ? MINT : ROSE); return;
    }
    const u = min(1, b.modeT / vault.air), top = max(b.y0 + 0.2, min(b.height, b.bar + 0.9) - 0.35), up = min(1, u / 0.42), down = max(0, (u - 0.42) / 0.58); b.s = -0.7 + 3.6 * u; vault.sit(b); b.y = u < 0.42 ? lerp(b.y0, top, sin((up * PI) / 2)) : lerp(top, 0.8, down * down); b.airTime = b.modeT; b.speed = 2;
    if (!b.done && u > 0.44) { b.done = 1; if (!b.ok) { b.knocked = s.time; s.mark('clack', b.row, b.bar, LINE.vault, { sound: 'clank' }); } }
    if (u >= 1) { b.done = 0; b.grounded = true; b.airTime = 0; s.tell(b, 'thud'); const H = b.bar; if (b.ok) b.miss = 0; else missed(b); mark(s, b, vault, b.ok ? H : null, b.ok ? `Over ${vault.show(H)}!` : b.height > H - 0.12 ? 'So close!' : 'Down it comes', b.ok ? GOLD : undefined); }
  },
  opens: (s, b) => 3.3 + 0.9 * b.skill + 2.2 * (b.S.speed ** 0.35 * b.S.jump ** 0.25 - 1) - 0.4 * s.rng.next(),
  brain(s, b, P) { if (b.mode === 'ready' && (P.skip || b.bar < (b.mind.open ??= vault.opens(s, b)))) return { act: Math.floor(b.modeT * 8) % 2 === 1 }; if (b.mode === 'bend') return { acts: b.meter.at < P.at }; return { run: P.tap, act: -b.s < P.gap, acts: -b.s < P.gap }; },
  plan: (s, b, r) => ({ skip: b.last > 0 && r.next() < 0.5, gap: clamp(1.4 + bell(r) * 3 * slip(b), 0.3, 6), at: vault.sweet + bell(r) * 0.42 * slip(b) }),
};

/** In the order the real thing has them, five a day. */
export const EVENTS = [dash, long, shot, high, quarter, hurdles, discus, vault, spear, mile], EV = Object.fromEntries(EVENTS.map((e) => [e.id, e]));
/** The official tables: points = A (B − time) ^ C on the track, A (mark − B) ^ C in the field, jumps in centimetres. */
export function pointsOf(E, r) { if (r === null || r === undefined || r <= 0) return 0; const [A, B, C] = E.table, d = E.kind === 'run' ? B - r : (E.cm ? r * 100 : r) - B; return d > 0 ? Math.floor(A * d ** C) : 0; }

/** What a rival presses this tick. */
export function brain(s, b, dt) {
  const E = EV[s.ev], M = b.mind, r = s.rng; if (!M.plan) { M.plan = { wait: 0.5 + r.next() * 1.3, lean: 0.5 + 3.4 * r.next() * slip(b), luck: 0.6 + 0.6 * r.next(), rate: TEMPO * (0.66 + 0.33 * b.skill + 0.05 * bell(r)), ...E.plan?.(s, b, r) }; M.next = 0.12 + 0.35 * r.next() * slip(b); }
  const P = M.plan; P.beat = (rate) => { M.next -= dt; if (M.next > 0) return false; M.next += (1 + bell(r) * 0.15) / rate; if (M.next < 0) M.next = 0.02; return true; };
  if (E.kind === 'run' && b.mode === 'marks') { if (s.warned) P.jumpy = 1; P.jumpy ??= r.next() < 0.012 ? r.next() * 0.09 : 1; return { run: s.stageT > s.gun + (P.jumpy < 1 ? P.jumpy : 0.12 + M.next) }; }
  const waits = b.mode === 'ready' && b.modeT < P.wait; Object.defineProperty(P, 'tap', { configurable: true, get: () => !waits && P.beat(P.rate) }); return E.brain(s, b, P, dt);
}
