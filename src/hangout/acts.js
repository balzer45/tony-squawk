// The big attraction of each hangout: something you can only do there. Rules only; actSets.js draws them. A bird taking part has b.act, plain data, and what it shares with
// the others is in s.fun, so split screen and a LAN need nothing extra. Everything lasts a minute or two, pays a medal once, and ends where it began.
//   at: [x, z, r], where it starts. ride: how the bird moves. play: what that does. world: everybody else's part. hud: what the screen says.
import { clamp, wrapAngle } from '../core/math.js';

const hyp = Math.hypot, { sin, cos, min, max, PI, abs, sign } = Math, rnd = (n) => { const v = sin(n * 91.7 + 3.1) * 43758.5; return v - Math.floor(v); };
const edge = (A, k, on) => { const hit = !!on && !A.held[k]; A.held[k] = !!on; return hit; }, use = (i) => !!(i.sq || i.fire), off = (i) => !!(i.circle || i.dash);
const call = (s, b, text, color = '#ffd21f') => { b.act.say = text; b.act.said = s.time; b.act.ink = color; };
const add = (s, b, n) => { b.act.pts += Math.round(n); };
const turnTo = (b, a, k) => { b.psi += wrapAngle(a - b.psi) * min(1, k); };
const base = (id, b) => ({ id, t: 0, pts: 0, say: '', said: -9, ink: '#ffd21f', quit: 0, from: [b.x, b.z, b.view], held: { jump: true, sq: true, circle: true, tri: true } });

// ---------- 1. The Lily Pad: a very large frog
export const SADDLE = 1.75, FLIES = 18;
/** Where a fly is right now. Its path depends on the clock alone. kind 0: a fly, 1: a dragonfly, 2: the golden one. */
export function flyAt(s, i) {
  const kind = i % 9 === 8 ? 2 : i % 3 === 2 ? 1 : 0, v = [0.32, 0.5, 0.72][kind], t = s.time * v + i * 7.3, r = 12 + 19 * rnd(i), D = s.fun?.dizzy?.[i]; if (D && D[2] > s.time) return { x: D[0], y: 0.9, z: D[1], kind, dizzy: true };
  return { x: sin(t * 0.7 + i) * r + sin(t * 2.3) * 3, y: 2.6 + 5.4 * rnd(i + 0.5) + sin(t * 1.9) * 1.5 + kind * 1.2, z: cos(t * 0.9 + i * 2) * r + cos(t * 1.7) * 3 + 3, kind, dizzy: false };
}
const frogFloor = (s, H, x, z, y) => max(0, H.floor(s, x, z, { y }));
const frog = {
  name: 'Bullfrog Rodeo', call: 'Ride the giant bullfrog', at: [-13.4, -0.6, 2.8], medals: [1200, 4500, 11000], how: ['Hold Cross and let go to leap. Square snatches flies with the tongue', 'Catch many in one leap, and land on something high to keep the combo'], keys: ['Hold Cross: leap', 'Square: tongue', 'Circle in the air: belly flop', 'Hold L1: get off'],
  begin(s) { s.fun = { eaten: {}, dizzy: {} }; },
  enter(s, b) { Object.assign(b.act, { left: 60, y: 0, vy: 0, air: false, charge: 0, combo: 0, best: 0, tongue: 0, hit: -1, rest: 0, slam: false, thud: 0 }); b.psi = 0; },
  ride(s, b, inp, dt, H) {
    const A = b.act, want = hyp(inp.wx, inp.wz), hold = !!inp.jump && !(A.fresh && A.t < 0.5); A.rest -= dt; A.thud = 0; if (want > 0.2) turnTo(b, Math.atan2(inp.wx, inp.wz), dt * (A.air ? 3 : 9));
    const leap = (p) => { const v = (8 + 13 * p) * b.S.speed ** 0.5; b.vx = sin(b.psi) * v; b.vz = cos(b.psi) * v; A.vy = (7.5 + 11 * p) * b.S.jump ** 0.4; A.air = true; A.charge = 0; s.tell(b, 'jump'); };
    if (A.air) { if (off(inp) && !A.slam && A.vy < 9) { A.slam = true; A.vy = -30; b.vx *= 0.35; b.vz *= 0.35; } A.vy -= 25 * dt; b.vx += inp.wx * 15 * dt; b.vz += inp.wz * 15 * dt; } else { const k = Math.exp(-9 * dt); b.vx *= k; b.vz *= k; if (hold) A.charge = min(1, A.charge + dt / 0.65); else if (A.charge > 0) leap(max(0.15, A.charge)); else if (want > 0.3 && A.rest <= 0) leap(0); }
    b.x += b.vx * dt; b.z += b.vz * dt; b.y = A.y; H.walls(s, b); const f = frogFloor(s, H, b.x, b.z, A.y); if (A.air) { A.y += A.vy * dt; if (A.vy <= 0 && A.y <= f) { A.y = f; A.air = false; A.thud = A.slam ? 2 : 1; A.slam = false; A.vy = 0; A.rest = 0.12; } } else if (f < A.y - 0.3) { A.air = true; A.vy = 0; } else A.y = f;
    b.y = A.y + SADDLE; b.speed = 0; b.grounded = !A.air; b.vy = A.vy; b.airTime = 0;
  },
  play(s, b, inp, dt) {
    const A = b.act, F = s.fun; A.left -= dt; A.tongue = max(0, A.tongue - dt); const rush = A.left < 15; if (rush && !A.rush) { A.rush = true; call(s, b, 'Last 15 seconds: double points!', '#ff9a3d'); s.tell(b, 'driftTier', { tier: 3 }); }
    if (A.thud) { s.tell(b, 'land', { grade: 'ok', force: A.thud > 1 ? 1 : 0.5 }); if (A.y < 0.1 && s.waters.some(([x, z, r]) => hyp(b.x - x, b.z - z) < r)) s.mark('splash', b.x, 0.2, b.z, { color: '#a8f0e4' }); if (A.thud > 1) { s.mark('ring', b.x, A.y + 0.3, b.z, { color: b.color, sound: 'slam' }); let n = 0; for (let i = 0; i < FLIES; i++) { const q = flyAt(s, i); if (!(F.eaten[i] > s.time) && !q.dizzy && hyp(q.x - b.x, q.z - b.z) < 10) { F.dizzy[i] = [+q.x.toFixed(2), +q.z.toFixed(2), s.time + 3.2]; n++; } } if (n) call(s, b, `${n} dizzy! Worth double`, '#7ff5c0'); } if (A.y < 0.25 && A.combo) { if (A.combo > 2) call(s, b, `Combo of ${A.combo} ends`, '#ffc9e3'); A.combo = 0; } }
    if (edge(A, 'sq', use(inp)) && A.tongue <= 0) { let bi = -1, bd = 14 * b.S.reach ** 0.5; for (let i = 0; i < FLIES; i++) { if (F.eaten[i] > s.time) continue; const q = flyAt(s, i), d = hyp(q.x - b.x, q.y - A.y - 1, q.z - b.z), a = abs(wrapAngle(Math.atan2(q.x - b.x, q.z - b.z) - b.psi)), w = d * (0.75 + a * 0.18) - q.kind; if (d < 14 * b.S.reach ** 0.5 && w < bd) { bd = w; bi = i; } } A.hit = bi; A.tongue = 0.26; A.got = false; s.tell(b, 'toss'); }
    if (A.tongue > 0 && A.tongue < 0.16 && A.hit >= 0 && !A.got) { A.got = true; if (!(F.eaten[A.hit] > s.time)) { const q = flyAt(s, A.hit); F.eaten[A.hit] = s.time + [4, 6, 12][q.kind]; A.combo++; A.best = max(A.best, A.combo); const n = [20, 40, 120][q.kind] * min(A.combo, 10) * (q.dizzy ? 2 : 1) * (rush ? 2 : 1); add(s, b, n); call(s, b, `${q.kind === 2 ? 'Golden fly! ' : ''}+${n}${A.combo > 1 ? `   x${min(A.combo, 10)}` : ''}`, ['#fff3d1', '#8ff0ff', '#ffd21f'][q.kind]); s.mark('yum', q.x, q.y, q.z, { color: ['#c9ff7a', '#8ff0ff', '#ffd21f'][q.kind] }); s.tell(b, 'grab'); } }
    return A.left <= 0;
  },
  hud: (s, b) => ({ time: b.act.left, big: b.act.combo > 1 ? `Combo ${b.act.combo}` : '', bars: b.act.charge > 0 ? [['Leap', b.act.charge, '#7ff5c0']] : [] }), eye: (b) => ({ back: 13.5, up: 1.6, tilt: b.act.air ? 0.3 : 0.22 }),
};

// ---------- 2. Joan's Yard: a drain pipe, a great deal of pressure, and you
export const CANNON = [-13.5, 2.2], RINGS = 16, TARGETS = [[-15, 25.5], [13, 31], [31, -20], [-32, -12]], TARGET_R = 4.2;
/** The rings in the sky, a loop with ups and downs that a good flight can go round for a long time. */
export const ringAt = (i) => { const a = -0.5 + (i / RINGS) * PI * 2, r = 25 + 7 * sin(i * 2.1); return { x: sin(a) * r, y: 14 + 7 * sin(i * 1.25 + 0.6), z: cos(a) * r, a: a + PI / 2 }; };
const cannon = {
  name: 'The Pump Cannon', call: 'Climb into the cannon', at: [CANNON[0], CANNON[1] - 3.2, 2.8], medals: [900, 3500, 8000], how: ['Aim with the stick, press Cross when the pressure is in the red', 'Fly through rings, bounce off tires, land on a target. Three shots'], keys: ['Stick: steer, pull back to climb', 'Cross: flap', 'Circle: dive', 'Hold L1: get out'],
  enter(s, b) { Object.assign(b.act, { shot: 1, fly: 0 }); cannon.load(b); },
  load(b) { Object.assign(b.act, { st: 'aim', yaw: 0.5, pit: 0.75, v: 0, flaps: 3, got: {}, next: 0, chain: 0, used: {}, st0: b.act.t }); Object.assign(b, { x: CANNON[0], z: CANNON[1], y: 2.2, vx: 0, vy: 0, vz: 0, speed: 0, grounded: true, psi: 0.5, view: 0.5 }); },
  gauge: (A) => 0.5 - 0.5 * cos((A.t - A.st0) * 3.6),
  ride(s, b, inp, dt, H) {
    const A = b.act, go = edge(A, 'jump', inp.jump); A.shotNow = A.flapNow = A.boing = A.knock = A.down = false;
    if (A.st === 'aim') { A.yaw = clamp(A.yaw - (inp.mx ?? 0) * 1.1 * dt, -1.3, 1.9); A.pit = clamp(A.pit - (inp.my ?? 0) * 0.8 * dt, 0.3, 1.2); b.view = b.psi = A.yaw; if (go) { const g = cannon.gauge(A); A.v = (20 + 13 * g) * b.S.dash ** 0.25; A.st = 'fly'; A.fly = 0; A.good = g; A.shotNow = true; b.x += sin(A.yaw) * 3; b.z += cos(A.yaw) * 3; b.y = 4.4; b.grounded = false; } return; }
    if (A.st === 'down') { b.vx = b.vz = 0; b.speed = 0; return; } A.fly += dt;
    A.yaw -= (inp.mx ?? 0) * 1.95 * b.S.turn ** 0.4 * dt; const aim = off(inp) ? -1.2 : A.v < 9 ? -0.7 : -(inp.my ?? 0) * 0.95 - 0.06; A.pit += clamp(aim - A.pit, -2.6 * dt, 2.6 * dt); if (go && A.flaps > 0 && A.fly < 40) { A.flaps--; A.v += 6; A.pit = min(1.1, A.pit + 0.45); A.flapNow = true; }
    A.v = clamp(A.v - (sin(A.pit) * 12 + 1.1 + max(0, A.v - 17) * 0.13 + max(0, A.fly - 18) * 0.5) * dt, 6, 42); const c = cos(A.pit); b.vx = sin(A.yaw) * c * A.v; b.vz = cos(A.yaw) * c * A.v; b.vy = sin(A.pit) * A.v; b.x += b.vx * dt; b.z += b.vz * dt; b.y += b.vy * dt; if (b.y > 34) { b.y = 34; A.pit = min(A.pit, 0); }
    const x = b.x, z = b.z; H.walls(s, b); if (hyp(b.x - x, b.z - z) > 1e-4) { const nx = b.x - x, nz = b.z - z, a = Math.atan2(nx, nz); A.yaw = a + clamp(wrapAngle(A.yaw - a), -0.9, 0.9); A.v *= 0.8; A.knock = true; }
    b.psi = A.yaw; b.view += wrapAngle(A.yaw - b.view) * min(1, 5 * dt); b.grounded = false; b.airTime = A.fly; b.speed = 4; const f = H.floor(s, b.x, b.z, b);
    if (b.y <= f + 0.05 && b.vy < 2) { const k = s.place.bounce.findIndex(([q, w, r]) => hyp(b.x - q, b.z - w) < r + 0.5); if (k >= 0 && !A.used[k]) { A.used[k] = 1; A.pit = 1.05; A.v = 24; b.y = f + 0.4; A.boing = true; } else { b.y = max(f, 0); A.st = 'down'; A.st0 = A.t; A.down = true; b.grounded = true; b.airTime = 0; } }
  },
  play(s, b, inp, dt) {
    const A = b.act; if (A.shotNow) { s.mark('boom', b.x, b.y, b.z, { color: '#ffc61a', sound: 'slam' }); if (A.good > 0.9) { add(s, b, 60); call(s, b, 'Perfect pressure! +60'); } else call(s, b, A.good > 0.6 ? 'Good shot' : 'A bit soft', '#fff3d1'); } if (A.flapNow) { s.tell(b, 'dash'); } if (A.boing) { add(s, b, 60); call(s, b, 'Tire bounce! +60', '#7ff5c0'); s.mark('ring', b.x, b.y, b.z, { color: '#ffc61a', sound: 'jump' }); } if (A.knock) s.tell(b, 'bump', { force: 0.5 });
    if (A.st === 'fly') for (let i = 0; i < RINGS; i++) { const q = ringAt(i); if (A.got[i] || hyp(q.x - b.x, q.y - b.y - 1, q.z - b.z) > 3.5) continue; A.got[i] = 1; const gold = i === A.next % RINGS && A.chain > 0; A.next = i + 1; A.chain++; A.v = min(42, A.v + 6); if (A.chain % 3 === 0) A.flaps = min(5, A.flaps + 1); const n = 25 * min(A.chain, 10) * (gold ? 2 : 1); add(s, b, n); call(s, b, `${gold ? 'In order! ' : ''}+${n}   ring ${A.chain}`, gold ? '#ffd21f' : '#8ff0ff'); s.mark('ring', q.x, q.y, q.z, { color: gold ? '#ffd21f' : '#8ff0ff' }); s.tell(b, 'driftTier', { tier: min(3, 1 + (A.chain >> 1)) }); if (Object.keys(A.got).length === RINGS) { add(s, b, 500); call(s, b, 'Every ring! +500'); } }
    if (A.down) { const d = min(...TARGETS.map(([x, z]) => hyp(b.x - x, b.z - z))), [px, pz, pr] = s.place.pool; if (d < TARGET_R) { const n = d < 1.2 ? 400 : d < 2.6 ? 250 : 120; add(s, b, n); call(s, b, `${d < 1.2 ? 'Bullseye!' : 'On target!'} +${n}`); s.mark('ring', b.x, 0.4, b.z, { color: '#ffd21f', sound: 'swish' }); } else if (hyp(b.x - px, b.z - pz) < pr) { add(s, b, 50); call(s, b, 'Splash! +50', '#8ff0ff'); s.mark('splash', b.x, 0.2, b.z, { color: '#d6f0a0' }); } else { call(s, b, 'Ouch', '#ffc9e3'); s.mark('poof', b.x, b.y + 0.8, b.z, { color: b.color }); s.tell(b, 'land', { grade: 'ok', force: 1 }); } }
    if (A.st === 'down' && A.t - A.st0 > 1.5) { if (A.shot >= 3) return true; A.shot++; cannon.load(b); } return false;
  },
  hud(s, b) { const A = b.act; return A.st === 'aim' ? { left: `Shot ${A.shot} of 3`, bars: [['Pressure', cannon.gauge(A), cannon.gauge(A) > 0.9 ? '#ff4a4a' : '#ffc61a']] } : { left: `Shot ${A.shot} of 3`, big: A.chain > 1 ? `${A.chain} rings` : '', bars: [['Speed', (A.v - 6) / 36, '#35c4ff'], ['Flaps', A.flaps / 5, '#ff8fd0']] }; }, eye: (b) => ({ back: b.act.st === 'aim' ? 9 : 10.5, up: b.act.st === 'aim' ? 1.5 : 0.3, tilt: b.act.st === 'aim' ? 0.12 : clamp(-b.act.pit * 0.6 + 0.12, -0.3, 0.7) }),
};

// ---------- 3. The Backlot: Stage Nine, where you are the monster
export const FILM = { z: 400, half: 43, gate: [-6, 34] }, BLOCKS = [];
for (let i = 0; i < 49; i++) { const x = ((i % 7) - 3) * 11, z = (Math.floor(i / 7) - 3) * 11; if (hyp(x, z) < 6 || rnd(i + 0.2) < 0.12) continue; const tall = rnd(i) ** 1.6 * 7 + 2.4 + max(0, 4 - hyp(x, z) / 9); BLOCKS.push({ x: x + (rnd(i + 0.3) - 0.5) * 1.6, z: FILM.z + z + (rnd(i + 0.6) - 0.5) * 1.6, w: 1.9 + rnd(i + 0.8) * 1.2, d: 1.9 + rnd(i + 0.9) * 1.2, h: tall, hp: Math.round(40 + tall * 9), hue: i % 6 }); }
export const BOSS_H = 11, SCENES = ['Scene one: flatten the city', 'Scene two: the army arrives', 'Scene three: the rival monster'];
const onSet = (s) => s.birds.filter((b) => b.act?.id === 'lagoon'), blockAt = (s, x, z, m) => BLOCKS.findIndex((o, i) => s.fun?.hp?.[i] > 0 && abs(x - o.x) < o.w + m && abs(z - o.z) < o.d + m);
const boom = (s, x, y, z, color = '#ff7a14') => s.mark('boom', x, y, z, { color });
const line = (s, text, secs = 3.2) => { s.fun.line = text; s.fun.until = s.time + secs; };
const film = {
  name: 'Monster Movie', call: 'Star in the monster movie', at: [FILM.gate[0], FILM.gate[1] - 4.6, 3], medals: [2500, 8000, 16000], how: ['You are the monster and the city is cardboard. Smash everything', 'Wrecking things charges your beam. Keep hitting to raise the chain'], keys: ['Square: kick', 'Cross, then Circle: ground pound', 'Circle: charge', 'Hold Triangle: beam', 'Hold L1: quit'],
  begin(s) { s.fun = { t: 0, scene: 0, at: 0, hp: BLOCKS.map((o) => o.hp), army: [], shells: [], boss: null, line: '', until: 0, next: 0, made: 0 }; line(s, 'Action! Flatten that city!'); },
  enter(s, b) { const n = onSet(s).length - 1; Object.assign(b.act, { chain: 0, last: -9, beam: 0.4, on: false, kick: 0, slam: false, thud: false, ram: 0 }); s.spawnAt(b, ((n % 4) - 1.5) * 2.6, FILM.z - 38 - Math.floor(n / 4) * 2, 0); b.view = 0; b.tilt = 0.2; },
  ride(s, b, inp, dt) {
    const A = b.act; A.on = !!inp.tri && A.beam > (A.on ? 0 : 0.12) && b.grounded && b.stun <= 0; A.thud = false; if (!b.grounded && off(inp) && !A.slam && b.airTime > 0.12) { A.slam = true; b.vy = -28; b.held.dash = true; } const up = b.grounded; s.move(b, A.slam ? 0 : inp.wx, A.slam ? 0 : inp.wz, { ...inp, dash: off(inp) && b.grounded && !A.on }, dt, { max: A.on ? 0.35 : 1.25, face: A.on ? b.view : undefined }); if (A.slam && b.grounded && !up) { A.slam = false; A.thud = true; }
  },
  play(s, b, inp, dt) {
    const A = b.act, F = s.fun, power = b.S.dash ** 0.3, mult = () => 1 + min(4, Math.floor(A.chain / 4)); if (A.chain && s.time - A.last > 3.2) A.chain = 0; A.kick = max(0, A.kick - dt); A.ram -= dt;
    const won = (n) => { A.chain++; A.last = s.time; add(s, b, n * mult()); A.beam = min(1, A.beam + 0.09); };
    const hurt = (x, z, r, dmg, y = 0, top = 5) => { let hit = 0; BLOCKS.forEach((o, i) => { if (F.hp[i] <= 0) return; const dx = max(0, abs(x - o.x) - o.w), dz = max(0, abs(z - o.z) - o.d); if (hyp(dx, dz) > r || y > o.h + 1.5) return; hit++; F.hp[i] = max(0, F.hp[i] - dmg); s.mark('crumble', o.x, min(o.h, 2.5), o.z); if (F.hp[i] <= 0) { won(40 + o.h * 8); boom(s, o.x, 1.5, o.z, '#ffb27a'); } }); for (const q of F.army) if (q.hp > 0 && hyp(q.x - x, q.z - z) < r + 1 && abs(q.y - y) < top) { hit++; q.hp -= dmg; if (q.hp <= 0) { won(q.fly ? 140 : 90); boom(s, q.x, q.y + 0.6, q.z); } } const B = F.boss; if (B && B.hp > 0 && hyp(B.x - x, B.z - z) < r + 2.6) { hit++; const n = dmg * (B.st === 'tired' ? 2 : 1); B.hp = max(0, B.hp - n); B.ouch = s.time; A.chain++; A.last = s.time; add(s, b, n * 0.8 * mult()); A.beam = min(1, A.beam + 0.03); s.mark('pow', x + (B.x - x) * 0.5, b.y + 2.4, z + (B.z - z) * 0.5, { color: '#ff8a5a' }); } return hit; };
    if (edge(A, 'sq', use(inp)) && A.kick <= 0 && !A.on && b.stun <= 0) { A.kick = 0.36; s.tell(b, 'swing', { heavy: true }); if (hurt(b.x + sin(b.psi) * 2.2, b.z + cos(b.psi) * 2.2, 2, 42 * power, b.y)) { s.tell(b, 'thwack', { force: 0.7 }); } }
    if (A.thud) { s.mark('ring', b.x, b.y + 0.3, b.z, { color: b.color, sound: 'slam' }); s.tell(b, 'land', { grade: 'ok', force: 1 }); hurt(b.x, b.z, 6.4, 62 * power, 0, 3); } if (b.dashT > 0 && A.ram <= 0 && hurt(b.x, b.z, 1.6, 45 * power, b.y)) { A.ram = 0.3; s.tell(b, 'thwack', { force: 0.9 }); }
    if (A.on) { A.beam = max(0, A.beam - dt * 0.3); const sx = sin(b.view), cz = cos(b.view); let far = 30; for (let d = 2.5; d < 30; d += 1) { const x = b.x + sx * d, z = b.z + cz * d, hitB = blockAt(s, x, z, 0.5) >= 0, unit = F.army.some((q) => q.hp > 0 && hyp(q.x - x, q.z - z) < 1.7), B = F.boss, big = B && B.hp > 0 && hyp(B.x - x, B.z - z) < 3; if (!hitB && !unit && !big) continue; far = d; A.tick = (A.tick ?? 0) - dt; if (A.tick <= 0) { A.tick = 0.1; hurt(x, z, 0.9, 17, 0, 9); s.mark('spark', x, big ? 4 : 2, z); } break; } A.far = far; if ((A.hum = (A.hum ?? 0) - dt) <= 0) { A.hum = 0.12; s.tell(b, 'note', { lane: Math.floor(s.time * 9) % 4 }); } } else A.far = 0;
    return F.scene > 3;
  },
  /** A bird was hit: it loses its chain, never its place. */
  ouch(s, b, nx, nz, k) { if (b.safe > 0) return; b.safe = 1; s.shove(b, nx, nz, k, 5); if (b.act.chain > 4) call(s, b, 'Chain broken', '#ff9a8a'); b.act.chain = 0; s.tell(b, 'hurt'); },
  world(s, dt) {
    const F = s.fun, L = onSet(s); if (!L.length) { s.fun = null; return; } F.t += dt; const T = F.t - F.at, near = (o) => L.reduce((a, b) => (!a || hyp(b.x - o.x, b.z - o.z) < hyp(a.x - o.x, a.z - o.z) ? b : a), null), next = (text) => { F.scene++; F.at = F.t; line(s, text, 4); s.mark('call', 0, 4, FILM.z, { sound: 'whistle' }); };
    if (F.scene === 0) { const left = F.hp.filter((h) => h > 0).length; if (T > 40 || left < BLOCKS.length * 0.35) next('Marvelous! Now send in the army!'); }
    else if (F.scene === 1) {
      if (F.made < 14 + 4 * L.length && T > F.next) { F.next = T + max(0.9, 2.6 - 0.4 * L.length); const a = rnd(F.made + F.t) * PI * 2, fly = F.made % 4 === 3; F.army = F.army.filter((q) => q.hp > 0); F.army.push({ n: F.made++, x: clamp(sin(a) * 60, -40, 40), z: FILM.z + clamp(cos(a) * 60, -40, 40), y: fly ? 5.4 : 0, psi: a + PI, hp: fly ? 30 : 45, cool: 1.5 + rnd(F.made), fly }); }
      if (T > 48 || (F.made >= 14 + 4 * L.length && !F.army.some((q) => q.hp > 0))) { next('And here is your co-star. Mind the claws!'); F.shells = []; F.army = []; F.boss = { x: 0, z: FILM.z + 36, psi: PI, hp: 900 + 500 * L.length, all: 900 + 500 * L.length, st: 'come', t: 0, n: 0, ouch: -9, tx: 0, tz: 0, wave: -1 }; }
    } else if (F.scene === 2) film.boss(s, F, F.boss, near, dt, T); else if (F.scene === 3 && T > 4.5) F.scene = 4;
    for (const q of F.army) { if (q.hp <= 0) continue; const b = near(q), dx = b.x - q.x, dz = b.z - q.z, d = hyp(dx, dz) || 1, want = q.fly ? 12 : 13; for (const p of F.army) if (p !== q && p.hp > 0 && p.fly === q.fly) { const ex = q.x - p.x, ez = q.z - p.z, e = hyp(ex, ez) || 1, k = q.fly ? 7 : 3.5; if (e < k) { q.x += (ex / e) * (k - e) * 2 * dt; q.z += (ez / e) * (k - e) * 2 * dt; } } q.psi += wrapAngle(Math.atan2(dx, dz) - q.psi) * min(1, 3 * dt); const go = d > want ? 1 : q.fly ? -0.2 : 0, x = q.x + (dx / d) * go * (q.fly ? 5 : 3.2) * dt, z = q.z + (dz / d) * go * (q.fly ? 5 : 3.2) * dt; if (q.fly || blockAt(s, x, z, 0.8) < 0) { q.x = x; q.z = z; } else { q.x += (dz / d) * 3 * dt; } if (!q.fly && hyp(dx, dz) < 1.7 && b.y < 1.2) { q.hp = 0; add(s, b, 60); b.act.chain++; b.act.last = s.time; call(s, b, 'Squashed! +60', '#7ff5c0'); boom(s, q.x, 0.5, q.z); continue; } if ((q.cool -= dt) <= 0 && d < 26 && F.scene === 1) { q.cool = 2.6 + rnd(q.n + F.t); film.shoot(F, q.x, q.y + 0.9, q.z, dx / d, dz / d, 13, q.y ? -q.y / (d / 13) * 0.7 : 1.6); s.mark('spark', q.x, q.y + 1, q.z); } }
    for (const o of F.shells) { o.t += dt; o.x += o.vx * dt; o.y += o.vy * dt; o.z += o.vz * dt; for (const b of L) if (o.t < 9 && hyp(b.x - o.x, b.z - o.z) < 1.2 && o.y > b.y - 0.3 && o.y < b.y + 4) { film.ouch(s, b, o.vx / 13, o.vz / 13, 8); boom(s, o.x, o.y, o.z); o.t = 99; } if (o.y < 0) o.t = 99; } F.shells = F.shells.filter((o) => o.t < 4);
  },
  shoot(F, x, y, z, dx, dz, v, vy = 0) { if (F.shells.length < 40) F.shells.push({ x, y, z, vx: dx * v, vy, vz: dz * v, t: 0 }); },
  boss(s, F, B, near, dt, T) {
    if (B.hp <= 0 || T > 95) { const won = B.hp <= 0; for (const b of onSet(s)) { if (won) { add(s, b, 1000 + max(0, 60 - T) * 15); call(s, b, 'Monster down!'); } } if (won) for (let i = 0; i < 5; i++) boom(s, B.x + (rnd(i) - 0.5) * 5, 1 + i * 2, B.z + (rnd(i + 0.5) - 0.5) * 5, '#ff8a5a'); B.st = won ? 'dead' : 'bow'; B.t = 0; F.wave = null; F.scene = 3; F.at = F.t; line(s, won ? 'Cut! Print it! That is an award!' : 'Cut! We are out of film. Lovely work!', 4.4); s.mark('call', 0, 4, FILM.z, { sound: 'roar' }); return; }
    const b = near(B), dx = b.x - B.x, dz = b.z - B.z, d = hyp(dx, dz) || 1, mad = B.hp < B.all * 0.5, go = (st) => { B.st = st; B.t = 0; }; B.t += dt; if (B.st === 'come' || B.st === 'walk') B.psi += wrapAngle(Math.atan2(dx, dz) - B.psi) * min(1, 2.4 * dt);
    if (B.st === 'come' || B.st === 'walk') { const v = B.st === 'come' ? 7 : mad ? 5.5 : 4.2; if (d > 5) { B.x += sin(B.psi) * v * dt; B.z += cos(B.psi) * v * dt; } const k = blockAt(s, B.x, B.z, 2); if (k >= 0) { F.hp[k] = 0; boom(s, BLOCKS[k].x, 1.5, BLOCKS[k].z, '#ffb27a'); } if (B.t > (B.st === 'come' ? 3 : mad ? 1.3 : 2)) { B.n++; if (B.n % 3 === 0) go('rear'); else if (mad && B.n % 3 === 2) go('spit'); else { B.tx = clamp(b.x + b.vx * 0.35, -40, 40); B.tz = clamp(b.z + b.vz * 0.35, FILM.z - 40, FILM.z + 40); go('wind'); } } }
    else if (B.st === 'wind') { B.psi += wrapAngle(Math.atan2(B.tx - B.x, B.tz - B.z) - B.psi) * min(1, 6 * dt); if (B.t > (mad ? 0.85 : 1.1)) { boom(s, B.tx, 0.6, B.tz, '#ff5a5a'); s.mark('ring', B.tx, 0.4, B.tz, { color: '#ff5a5a', sound: 'slam' }); for (const q of onSet(s)) { const x = q.x - B.tx, z = q.z - B.tz, r = hyp(x, z) || 1; if (r < 5.4 && q.y < 5) film.ouch(s, q, x / r, z / r, 13); } go('tired'); } }
    else if (B.st === 'rear') { if (B.t > 1) { F.wave = [B.x, B.z, 0]; F.hitw = {}; s.mark('ring', B.x, 0.4, B.z, { color: '#ffc61a', sound: 'slam' }); go('tired'); } }
    else if (B.st === 'spit') { B.psi += wrapAngle(Math.atan2(dx, dz) - B.psi) * min(1, 5 * dt); if (B.t > 0.8) { for (let i = -3; i <= 3; i++) film.shoot(F, B.x + sin(B.psi) * 3, 3.2, B.z + cos(B.psi) * 3, sin(B.psi + i * 0.2), cos(B.psi + i * 0.2), 13, -0.6); s.mark('spat', B.x + sin(B.psi) * 3, 5, B.z + cos(B.psi) * 3, { color: '#ff8a5a' }); go('tired'); } }
    else if (B.st === 'tired' && B.t > (mad ? 1.5 : 2.1)) go('walk');
    if (F.wave) { const W = F.wave; W[2] += 15 * dt; for (const q of onSet(s)) { const r = hyp(q.x - W[0], q.z - W[1]); if (abs(r - W[2]) < 0.8 && q.y < 0.7 && !F.hitw[q.id]) { F.hitw[q.id] = 1; film.ouch(s, q, (q.x - W[0]) / (r || 1), (q.z - W[1]) / (r || 1), 11); } } if (W[2] > 34) F.wave = null; }
    for (const q of onSet(s)) { const x = q.x - B.x, z = q.z - B.z, r = hyp(x, z) || 1; if (r < 2.7) { q.x = B.x + (x / r) * 2.7; q.z = B.z + (z / r) * 2.7; } }
  },
  floor(s, x, z, y) { const k = blockAt(s, x, z, 0.15), o = BLOCKS[k]; return o && o.h <= y + 0.7 ? o.h : 0; },
  /** Does a building that still stands reach this high here? For the camera. */
  tall: (s, x, y, z) => { const o = BLOCKS[blockAt(s, x, z, 0.5)]; return !!o && o.h + 0.4 > y; },
  walls(s, b) { const e = FILM.half - 1; b.x = clamp(b.x, -e, e); b.z = clamp(b.z, FILM.z - e, FILM.z + e); BLOCKS.forEach((o, i) => { if (!(s.fun?.hp?.[i] > 0) || o.h <= b.y + 0.7) return; const dx = b.x - o.x, dz = b.z - o.z, px = o.w + 0.7 - abs(dx), pz = o.d + 0.7 - abs(dz); if (px <= 0 || pz <= 0) return; if (px < pz) { b.x += sign(dx || 1) * px; b.vx *= 0.3; } else { b.z += sign(dz || 1) * pz; b.vz *= 0.3; } }); },
  hud(s, b) { const F = s.fun, A = b.act, m = 1 + min(4, Math.floor(A.chain / 4)); if (!F) return {}; return { left: F.scene < 3 ? SCENES[F.scene] : 'Cut!', time: F.scene === 0 ? 40 - F.t : F.scene === 1 ? 48 - (F.t - F.at) : undefined, big: A.chain > 1 ? `Chain ${A.chain}${m > 1 ? `   x${m}` : ''}` : '', line: s.time < F.until ? F.line : '', bars: [['Beam', A.beam, '#ff5fd0'], ...(F.boss && F.scene === 2 ? [['Shrimpzilla', F.boss.hp / F.boss.all, '#ff7a5a', 1]] : [])] }; }, eye: (b) => ({ back: 13, up: 1.6, tilt: b.tilt + 0.16 }),
};

export const ACTS = { pond: frog, marsh: cannon, lagoon: film };
/** Which attraction is here, if any. */
export const actOf = (s) => ACTS[s.place?.id];
export const medalOf = (id, pts) => ACTS[id].medals.filter((m) => pts >= m).length;
export const MEDALS = ['No medal', 'Bronze', 'Silver', 'Gold'], MEDAL_PAY = [0, 40, 70, 120], RUN_PAY = [5, 10, 15, 25];
export function join(s, b) { const X = actOf(s); if (!X || b.act) return; if (!s.birds.some((q) => q.act)) { s.fun = {}; X.begin?.(s); } b.act = base(s.place.id, b); b.act.fresh = true; b.ghost = true; b.near = null; b.finished = false; b.vx = b.vy = b.vz = 0; X.enter(s, b); s.tell(b, 'driftTier', { tier: 2 }); }
/** Back to where it started, with whatever it was worth. */
export function leave(s, b, quit) { const A = b.act, [x, z, v] = A.from; b.act = null; b.ghost = false; s.spawnAt(b, x, z, v); b.view = v; b.tilt = 0.24; b.held.jump = b.held.dash = b.held.tri = b.was = true; if (!quit) s.mark('fun', x, 0, z, { id: b.id, who: b.human, act: A.id, pts: A.pts }); }
export function actOwn(s, b, inp, dt, H, look) {
  const A = b.act, X = ACTS[A.id]; A.t += dt; if (A.id !== 'marsh') look(b, inp, dt); A.quit = inp.l1 ? A.quit + dt : 0; if (A.quit > 0.8) return leave(s, b, true); X.ride(s, b, inp, dt, H); if (X.play(s, b, inp, dt)) leave(s, b); if (A.t > 0.5) A.fresh = false;
}
export const actStep = (s, dt) => { if (s.fun && s.birds.some((b) => b.act)) actOf(s).world?.(s, dt); else s.fun = null; };
