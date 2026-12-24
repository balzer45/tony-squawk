// Minigames that only Flamingo Party has, part two: sharp eyes, quick fingers and good nerves. See minis.js.
import { clamp, wrapAngle } from '../core/math.js';
import { VOID, bell, go, hit, inBox, inDisc, line, mix } from './feet.js';

const hyp = Math.hypot, still = () => 0;
/** A moment when b pressed, as it saw the game: a player on another computer sees a slightly older picture. */
const when = (s, inp) => s.time - (inp.ago ?? 0);

// ---------- light trails
const TN = 90, tail = (s) => Math.min(TN, 26 + Math.floor(s.time * 1.6));   // how many dots of a line are still there: it grows
export const trail = {
  mini: true, name: 'Flaminconga', blurb: 'You never stop running, and you leave a line of feathers behind you. Whoever touches a line is out. Hop over one if you must.', keys: ['steerRun', 'jump'], helps: ['turn', 'jump', 'recharge', 'glide'], unit: '', survival: true, N: TN, tail,
  camera: { y: 30, z: 23, fov: 42 }, biome: 'salt', style: 'blacklight', time: 80,
  init(s) { s.ring(9); s.birds.forEach((b) => { b.psi = Math.atan2(-b.x, -b.z) + 0.9; b.line = Array(TN * 2).fill(-99); b.n = 0; b.step = 0; b.hop = 1; }); s.size = 15; },
  floor: () => 0,
  own(s, b, inp, dt) {
    if (b.human < 0) inp = { ...inp, ...trail.steer(s, b) }; const want = hyp(inp.wx, inp.wz); if (want > 0.25) { const d = wrapAngle(Math.atan2(inp.wx, inp.wz) - b.psi), t = 4.6 * b.S.turn ** 0.35 * dt; b.psi += clamp(d, -t, t); }
    b.hop = Math.min(1, b.hop + (dt / 3) * b.S.recharge); const v = 6 + Math.min(3.5, s.time * 0.07); if (hit(b, inp, 'jump') && b.grounded && b.hop >= 1) { b.vy = 9.2 * Math.sqrt(b.S.jump); b.grounded = false; b.hop = 0; s.tell(b, 'jump'); } b.vx = Math.sin(b.psi) * v; b.vz = Math.cos(b.psi) * v; b.x += b.vx * dt; b.z += b.vz * dt; b.speed = v; b.stride += (v * dt) / 2.1; s.fall(b, 26, dt);
    if ((b.step += v * dt) > 0.5) { b.step = 0; const i = b.n % TN; b.line[i * 2] = b.grounded ? b.x : -99; b.line[i * 2 + 1] = b.z; b.n++; }
  },
  /** How far b gets before it meets something when it first turns by bend and then runs straight. */
  room(s, b, bend, far, near) {
    let x = b.x, z = b.z, a = b.psi, left = Math.abs(bend); const q = 0.45, t = (4.6 * b.S.turn ** 0.35 * q) / (b.speed || 6); for (let k = 1; k * q < far; k++) { if (left > 0) { a += Math.sign(bend) * Math.min(t, left); left -= t; } x += Math.sin(a) * q; z += Math.cos(a) * q; if (hyp(x, z) > s.size - 0.5) return k * q; for (let i = 0; i < near.length; i += 2) if (Math.abs(near[i] - x) < 0.8 && Math.abs(near[i + 1] - z) < 0.8) return k * q; } return far;
  },
  steer(s, b) {
    const M = b.mind; if ((M.look = (M.look ?? 0) - 1) > 0) return { ...M.way, jump: false }; M.look = 3 + Math.round((1 - b.skill) * 16); const far = 4 + 5.4 * b.skill, near = []; for (const o of s.birds) { for (let k = Math.max(0, o.n - tail(s)); k < o.n - (o === b ? 5 : 0); k++) { const i = k % TN, x = o.line[i * 2], z = o.line[i * 2 + 1]; if (x > -90 && Math.abs(x - b.x) < far && Math.abs(z - b.z) < far) near.push(x, z); } if (o !== b && !o.out) for (let k = 1; k < 1 + 3 * b.skill; k++) near.push(o.x + Math.sin(o.psi) * k * 0.7, o.z + Math.cos(o.psi) * k * 0.7); }
    let best = 0, bs = -1e9, on = 0; for (const bend of [0, 0.4, -0.4, 0.9, -0.9, 1.6, -1.6, 2.6, -2.6]) { const r = trail.room(s, b, bend, far, near), v = r - Math.abs(bend) * 0.25 - hyp(b.x + Math.sin(b.psi + bend) * 5, b.z + Math.cos(b.psi + bend) * 5) * 0.16 * b.skill + bell(s.rng) * (1.1 - b.skill) * 2; if (!bend) on = r; if (v > bs) { bs = v; best = bend; } } const a = b.psi + best; return (M.way = { wx: Math.sin(a), wz: Math.cos(a), jump: on < 1.1 && s.rng.chance(0.3 + 0.7 * b.skill) && b.hop >= 1 });
  },
  step(s, dt) {
    s.size = Math.max(7, 15 - Math.max(0, s.time - 22) * 0.2); for (const b of s.alive()) { if (hyp(b.x, b.z) > s.size) { s.say(b, 'Out of the ring!', '#ff7a7a'); s.knockOut(b); continue; } if (b.y > 0.5 || s.time < 0.7) continue; for (const o of s.birds) { let bad = false; for (let k = Math.max(0, o.n - tail(s)); k < o.n - (o === b ? 4 : 0); k++) { const i = k % TN, x = o.line[i * 2]; if (x > -90 && hyp(x - b.x, o.line[i * 2 + 1] - b.z) < 0.5) { bad = true; break; } } if (bad) { s.say(b, o === b ? 'Your own line!' : `${o.name}'s line!`, '#ff7a7a'); if (o !== b) s.say(o, `Got ${b.name}!`, '#ffd21f'); s.knockOut(b); break; } } }
  },
  over: (s) => s.settled(), bot: () => ({}), touch() {}, ghosts: true,
};

// ---------- trampolines and balloons
export const bounce = {
  mini: true, name: 'Flamin-Boing', blurb: 'The whole floor is a trampoline. Hold the jump button to bounce higher, and pop balloons with your beak.', keys: ['move', 'boing', 'dash'], helps: ['jump', 'air', 'reach', 'glide'], unit: 'pops',
  camera: { y: 17, z: 25, fov: 42, look: 3.4 }, biome: 'boardwalk', style: 'glass', time: 45,
  init(s) { s.ring(7); s.air = []; s.ids = 0; for (let i = 0; i < 7; i++) bounce.blow(s); }, floor: () => 0, walls: (s, b) => inBox(b, 13.5, 8.5), feel: () => ({ push: 2.2, jump: false }),
  blow(s) { const hi = s.rng.chance(0.4); s.air.push({ id: s.ids++, x: s.rng.range(-12.5, 12.5), z: s.rng.range(-7.5, 7.5), y: hi ? s.rng.range(6, 7.6) : s.rng.range(3.6, 5.2), gold: hi && s.rng.chance(0.4), hue: s.rng.int(0, 4), age: 0 }); },
  step(s, dt) {
    for (const b of s.birds) { if (b.grounded && b.stun <= 0) { b.vy = (b.inp?.jump ? 15.5 : 11) * Math.sqrt(b.S.jump); b.grounded = false; b.airTime = 0; s.tell(b, 'jump'); s.mark('plop', b.x, 0.1, b.z, { color: '#ffffff' }); } for (const f of s.air) if (!f.dead && f.age > 0.3 && hyp(f.x - b.x, f.z - b.z) < 1.35 * b.S.reach && Math.abs(f.y - (b.y + 2)) < 1.7) { f.dead = true; b.score += f.gold ? 3 : 1; s.say(b, f.gold ? '+3' : 'Pop!', f.gold ? '#ffd21f' : '#7ff5c0'); s.tell(b, 'driftTier', { tier: f.gold ? 2 : 0 }); s.mark('ring', f.x, f.y, f.z, { color: f.gold ? '#ffd21f' : '#ff9ad0' }); } }
    for (const f of s.air) { f.age += dt; if (f.age > 13) f.dead = true; } const n = s.air.length; s.air = s.air.filter((f) => !f.dead); while (s.air.length < n) bounce.blow(s);
  },
  bot(s, b) { let best = null, bs = 1e9; for (const f of s.air) { const d = hyp(f.x - b.x, f.z - b.z), foe = s.nearest(f, s.birds.filter((o) => o !== b)), c = d - (f.gold ? 6 * b.skill : 0) + (foe && foe.d < d ? 2.5 * b.skill : 0) + bell(s.rng) * (1.2 - b.skill) * 3; if (c < bs) { bs = c; best = f; } } return best ? { ...go(b, best.x, best.z, 2), jump: best.y > 5.4 || s.rng.chance(1 - b.skill) } : {}; },
};

// ---------- whack a crab
const HX = 4, HZ = 3;
export const bonk = {
  mini: true, name: 'Flamin-Bonk', blurb: 'Crabs pop out of the holes. Bonk them with your beak. Gold ones are worth three. Leave the chicks alone.', keys: ['move', 'bonk'], helps: ['reach', 'accel', 'stop', 'recharge'], unit: 'bonks',
  camera: { y: 25, z: 20, fov: 42 }, biome: 'boardwalk', style: 'comic', time: 45,
  init(s) { s.ring(4.5); s.holes = []; for (let j = 0; j < HZ; j++) for (let i = 0; i < HX; i++) s.holes.push({ x: (i - (HX - 1) / 2) * 6.4, z: (j - (HZ - 1) / 2) * 6.2, kind: '', up: 0, t: 0 }); s.next = 0.4; s.birds.forEach((b) => { b.cool = 0; b.swing = 0; }); }, floor: () => 0, walls: (s, b) => inBox(b, 12.8, 9.5), feel: (s, b) => ({ jump: false, dash: false, max: b.swing > 0 ? 0.35 : 1 }),
  strike(s, b) { b.cool = 0.42 / b.S.recharge ** 0.5; b.swing = 0.22; s.tell(b, 'swing', {}); const x = b.x + Math.sin(b.psi) * 1.1, z = b.z + Math.cos(b.psi) * 1.1; let best = null, bd = 2.1 * b.S.reach ** 0.7; for (const h of s.holes) if (h.kind && h.up > 0.35) { const d = hyp(h.x - x, h.z - z); if (d < bd) { bd = d; best = h; } } if (!best) return; const n = best.kind === 'gold' ? 3 : best.kind === 'chick' ? -2 : 1; b.score = Math.max(0, b.score + n); s.say(b, n < 0 ? 'Not the chick!' : n > 2 ? '+3' : 'Bonk!', n < 0 ? '#ff7a7a' : '#ffd21f'); s.mark('pow', best.x, 1.2, best.z, { color: n < 0 ? '#fff3a0' : '#ff7a4a', sound: 'thwack' }); best.kind = ''; best.up = 0; },
  step(s, dt) {
    if ((s.next -= dt) <= 0) { s.next = Math.max(0.3, 0.72 - s.time * 0.008); const L = s.holes.filter((h) => !h.kind); if (L.length > 3) { const h = s.rng.pick(L), k = s.rng.next(); h.kind = k < 0.72 ? 'crab' : k < 0.85 ? 'gold' : 'chick'; h.t = h.kind === 'gold' ? 1.15 : Math.max(1.1, 2 - s.time * 0.018); h.up = 0; } }
    for (const h of s.holes) if (h.kind) { h.t -= dt; h.up = clamp(h.up + (h.t > 0 ? dt : -dt) * 6, 0, 1); if (h.t <= 0 && h.up <= 0) h.kind = ''; }
    for (const b of s.birds) { b.cool -= dt; b.swing -= dt; const now = !!(b.inp?.fire || b.inp?.dash || b.inp?.jump); if (now && !b.was && b.cool <= 0 && b.stun <= 0) bonk.strike(s, b); b.was = now; }
  },
  bot(s, b) { let best = null, bs = 1e9; for (const h of s.holes) { if (!h.kind || h.up < 0.5 || (h.kind === 'chick' && !b.fool)) continue; const d = hyp(h.x - b.x, h.z - b.z), foe = s.nearest(h, s.birds.filter((o) => o !== b)), c = d - (h.kind === 'gold' ? 5 * b.skill : 0) + (foe && foe.d < d ? 4 * b.skill : 0) + bell(s.rng) * (1.2 - b.skill) * 3; if (c < bs) { bs = c; best = h; } } b.fool = s.rng.chance((1 - b.skill) * 0.06); if (!best) return go(b, 0, 0, 5); const d = hyp(best.x - b.x, best.z - b.z); return { ...go(b, best.x, best.z, 1), fire: d < 1.9 && !b.was && s.rng.chance(0.35 + 0.6 * b.skill) }; },
};

// ---------- the parade
export const count = {
  mini: true, name: 'Flamingometry', blurb: 'Count the shrimp in the parade and ignore everything else. One press is one shrimp. Closest number wins the round.', keys: ['countUp', 'countDown'], helps: ['steady'], unit: 'pts', mindful: true,
  camera: { y: 15, z: 24, fov: 42, look: 2 }, biome: 'boardwalk', style: 'popup', time: 75, ghosts: true,
  init(s) { line(s, 3.6, -6); s.turn = 0; count.deal(s); }, floor: still,
  deal(s) { s.turn++; s.stage = 'show'; s.left = 7.6; const n = s.rng.int(6, 9 + s.turn * 4), odd = s.rng.int(4, 6 + s.turn * 3); s.truth = n; const L = mix(s.rng, [...Array(n).fill('shrimp'), ...Array.from({ length: odd }, () => s.rng.pick(['crab', 'fish']))]); s.parade = L.map((kind, i) => ({ kind, at: (i / L.length) * 3.7 + s.rng.range(0, 0.15), lane: s.rng.int(0, 2), v: 9 + s.turn * 1.2, dir: s.turn === 3 && i % 2 ? -1 : 1 })); s.birds.forEach((b) => { b.guess = 0; b.aim = Math.max(0, Math.round(n + bell(s.rng) * (1.08 - b.skill) * 5 / b.S.steady)); b.tap = 0; }); },
  own(s, b, inp, dt) { if (s.stage === 'tell') return; if (b.human < 0) { if ((b.tap -= dt) <= 0 && s.time > 0) { b.tap = 0.24; const max = s.stage === 'show' ? Math.floor(b.aim * clamp((7.6 - s.left) / 6, 0, 1)) : b.aim; if (b.guess < max) b.guess++; } return; } if (hit(b, inp, 'jump')) { b.guess = Math.min(60, b.guess + 1); s.tell(b, 'click'); } if (hit(b, inp, 'dash')) { b.guess = Math.max(0, b.guess - 1); s.tell(b, 'click'); } },
  step(s, dt) {
    if ((s.left -= dt) > 0) return; if (s.stage === 'show') { s.stage = 'think'; s.left = 5; return; } if (s.stage === 'think') { s.stage = 'tell'; s.left = 3.4; const off = s.birds.map((b) => Math.abs(b.guess - s.truth)), best = Math.min(...off); s.birds.forEach((b, i) => { const n = off[i] === 0 ? 4 : off[i] === best ? 3 : off[i] === 1 ? 2 : off[i] < 4 ? 1 : 0; b.score += n; s.say(b, off[i] ? (n ? `${off[i]} off, +${n}` : `${off[i]} off`) : 'Exactly! +4', n > 2 ? '#7ff5c0' : '#fff3d1'); if (n > 2) s.tell(b, 'driftTier', { tier: 2 }); }); return; }
    if (s.turn < 3) count.deal(s); else s.stop = true;
  },
  over: (s) => !!s.stop, bot: () => ({}), badge: (s, b) => `${b.guess}`,
  sign: (s) => (s.stage === 'show' ? ['Count the shrimp', `Round ${s.turn} of 3`, '#ff9ad0'] : s.stage === 'think' ? ['How many?', `${Math.ceil(s.left)}`, '#ffd21f'] : [`${s.truth} shrimp`, '', '#7ff5c0']),
};

// ---------- pump it up
export const pump = {
  mini: true, name: 'Inflamingo', blurb: 'Pump up your rubber flamingo as big as you dare, then tie the knot. If it bursts, you get nothing.', keys: ['pumpUp', 'knot'], helps: ['recharge', 'steady'], unit: 'pts', mindful: true,
  camera: { y: 9, z: 25, fov: 42, look: 4 }, biome: 'salt', style: 'glass', time: 60, ghosts: true,
  init(s) { line(s, 4.3, -1); s.turn = 0; pump.deal(s); }, floor: still,
  deal(s) { s.turn++; s.stage = 'pump'; s.left = 11; s.limit2 = s.rng.range(15, 42); s.birds.forEach((b) => { b.air = 0; b.tied = b.burst = false; b.strain = 0; b.tap = s.rng.range(0, 0.2); b.nerve = s.rng.range(0.66, 0.8) + bell(s.rng) * (1.1 - b.skill) * 0.22 + 0.12 * b.skill; }); },
  own(s, b, inp, dt) {
    if (s.stage !== 'pump' || b.tied || b.burst) return; const top = s.limit2 * b.S.steady ** 0.12; let up = hit(b, inp, 'jump'), tie = hit(b, inp, 'dash') || hit(b, inp, 'fire'); if (b.human < 0) { b.tap -= dt; up = b.tap <= 0; if (up) b.tap = 0.2 + s.rng.range(0, 0.1); if (b.air / top > b.nerve) { tie = true; up = false; } }
    if (tie && b.air > 0) { b.tied = true; s.say(b, 'Tied!', '#7ff5c0'); s.tell(b, 'driftTier', { tier: 1 }); return; } if (up) { b.air += 1 * b.S.recharge ** 0.25; s.tell(b, 'step', { gear: 1, rpm: 0.5 + b.air / 60 }); if (b.air >= top) { b.burst = true; s.say(b, 'Bang!', '#ff7a7a'); s.tell(b, 'bump', { force: 1 }); s.mark('boom', b.x, 5, b.z, { color: '#ff5fa8', sound: 'slam' }); } } b.strain = clamp((b.air / top - 0.55) / 0.45, 0, 1);
  },
  step(s, dt) { s.left -= dt; if (s.stage === 'pump' && (s.left <= 0 || s.birds.every((b) => b.tied || b.burst))) { s.stage = 'tell'; s.left = 2.6; s.birds.forEach((b) => { const n = b.burst ? 0 : Math.round(b.air); b.score += n; if (n) s.say(b, `+${n}`, '#ffd21f'); }); } else if (s.stage === 'tell' && s.left <= 0) { if (s.turn < 3) pump.deal(s); else s.stop = true; } },
  over: (s) => !!s.stop, bot: () => ({}), sign: (s) => (s.stage === 'pump' ? ['Pump!', `Round ${s.turn} of 3 · ${Math.ceil(Math.max(0, s.left))}`, '#ff9ad0'] : [`It would have burst at ${Math.ceil(s.limit2)}`, '', '#ffd21f']), badge: (s, b) => (b.burst ? 'Bang' : `${Math.round(b.air)}`),
};

// ---------- quick on the draw
const TRICKS = ['Flamin-Goat!', 'Flamin-Gopher!', 'Flamin-Golf!', 'Flamin-Gold!', 'Flamin-Gone!', 'Flamin-Goose!'];
export const draw = {
  mini: true, name: 'Draw, Flamin-Go!', blurb: 'Wait for "Flamin-Go!", and nothing else. The first beak to press wins the round. Too early, and you sit it out.', keys: ['quick'], helps: ['accel'], unit: 'pts', mindful: true,
  camera: { y: 8, z: 21, fov: 42, look: 3 }, biome: 'concrete', style: 'poster', time: 70, ghosts: true,
  init(s) { line(s, 3.5, 0); s.turn = 0; draw.deal(s); }, floor: still,
  deal(s) { s.turn++; s.stage = 'wait'; s.word = ''; s.calls = []; let t = s.rng.range(1.2, 2.4); for (let n = s.rng.int(0, 2); n > 0; n--) { s.calls.push([t, s.rng.pick(TRICKS)]); t += s.rng.range(1.1, 1.9); } s.calls.push([t, '']); s.from = s.time; s.goAt = -1; s.birds.forEach((b) => { b.react = -1; b.early = false; b.plan = 0.17 + (1.05 - b.skill) * 0.3 + bell(s.rng) * 0.05 - 0.03 * (b.S.accel - 1); b.fall = s.calls.slice(0, -1).findIndex(() => s.rng.chance((1 - b.skill) * 0.16)); }); },
  own(s, b, inp) {
    const press = [hit(b, inp, 'jump'), hit(b, inp, 'dash'), hit(b, inp, 'fire')].some(Boolean); if (s.stage === 'tell' || b.early || b.react >= 0) return; const at = when(s, inp); if (b.human < 0) { if (s.goAt >= 0) { if (s.time >= s.goAt + b.plan) b.react = b.plan; } else if (b.fall >= 0 && s.time > s.from + s.calls[b.fall][0] + 0.3) draw.jumped(s, b); return; }
    if (!press) return; if (s.goAt < 0 || at < s.goAt) return draw.jumped(s, b); b.react = Math.max(0.01, at - s.goAt); s.tell(b, 'click');
  },
  jumped(s, b) { b.early = true; s.say(b, 'Too early!', '#ff7a7a'); s.tell(b, 'bump', { force: 0.7 }); },
  step(s) {
    const t = s.time - s.from; if (s.stage === 'wait') { const c = s.calls.filter((q) => t >= q[0]).at(-1); if (c && !c[1] && s.goAt < 0) { s.goAt = s.time; s.word = 'go'; s.mark('flash', 0, 4, 0, { sound: 'whistle' }); } else if (c && s.goAt < 0) s.word = t - c[0] < 0.95 ? c[1] : ''; const open = s.birds.filter((b) => !b.early && b.react < 0); if ((s.goAt >= 0 && s.time - s.goAt > 0.25 && (!open.length || s.time - s.goAt > 1.3)) || (s.goAt < 0 && !open.length)) { s.stage = 'tell'; s.until = s.time + 2; [...s.birds].filter((b) => b.react >= 0).sort((a, b) => a.react - b.react).forEach((b, i) => { const n = [3, 2, 1][i] ?? 0; b.score += n; if (n) s.say(b, `${b.react.toFixed(2)} s, +${n}`, i ? '#fff3d1' : '#ffd21f'); if (!i) { s.tell(b, 'driftTier', { tier: 2 }); s.mark('ring', b.x, 2, b.z, { color: b.color }); } }); } }
    else if (s.time > s.until) { if (s.turn < 5) draw.deal(s); else s.stop = true; }
  },
  over: (s) => !!s.stop, bot: () => ({}), sign: (s) => (s.word === 'go' ? ['Flamin-Go!', '', '#7ff5c0'] : s.word ? [s.word, '', '#ffd21f'] : ['Wait for it…', `Round ${s.turn} of 5`, '#fff3d1']), badge: (s, b) => (b.early ? 'Early' : b.react >= 0 ? `${b.react.toFixed(2)}` : ''),
};

// ---------- stacking
export const stack = {
  mini: true, name: 'Flaminstack', blurb: 'A slab slides past. Drop it on your tower. Whatever hangs over falls off, so aim well. The highest tower wins.', keys: ['dropSlab'], helps: ['steady', 'grip'], unit: 'floors', mindful: true, W0: 3, H: 0.5,
  camera: { y: 9, z: 27, fov: 42, look: 5 }, biome: 'salt', style: 'comic', time: 45, ghosts: true,
  init(s) { line(s, 4.4, 0); s.birds.forEach((b) => { b.cx = b.x; b.tower = [[0, stack.W0]]; b.t = s.rng.range(0, 1); b.over = 0; b.pause = 0; b.err = stack.slip(s, b); }); }, floor: still, slip: (s, b) => bell(s.rng) * (1.08 - b.skill) * 0.62 / b.S.steady ** 0.5,
  /** Where the sliding slab is, from the middle of the tower. */
  at: (b) => { const f = b.t % 2; return (f < 1 ? f * 2 - 1 : 3 - f * 2) * 2.1; },
  own(s, b, inp, dt) {
    const press = [hit(b, inp, 'jump'), hit(b, inp, 'fire'), hit(b, inp, 'dash')].some(Boolean), n = b.tower.length; b.y = (n - 1) * stack.H; b.grounded = true; if (b.over) return; if ((b.pause -= dt) > 0) return; const was = stack.at(b); b.t += dt * (0.5 + Math.min(0.75, n * 0.022)); const [mid, wide] = b.tower[n - 1], x = stack.at(b); if (b.human >= 0 ? !press : !((was - mid - b.err) * (x - mid - b.err) <= 0 && s.time > 0.6)) return;
    const slip = x - mid, good = Math.abs(slip) < 0.13 * b.S.grip ** 0.4, left = wide - Math.abs(slip); b.pause = 0.28; b.err = stack.slip(s, b); if (left <= 0.12) { b.over = 1; s.say(b, 'Missed!', '#ff7a7a'); s.tell(b, 'bump', { force: 0.8 }); return; } b.tower.push(good ? [mid, Math.min(stack.W0, wide + 0.12)] : [mid + slip / 2, left]); b.score = b.tower.length - 1; s.tell(b, good ? 'driftTier' : 'click', { tier: 1 }); if (good) { s.say(b, 'Perfect!', '#ffd21f'); s.mark('ring', b.cx, b.y + 0.6, 0, { color: b.color }); }
  },
  step() {}, over: (s) => s.birds.every((b) => b.over), bot: () => ({}),
};

// ---------- the shell game
export const cups = {
  mini: true, name: 'Flimflamingo', blurb: 'One nest hides the golden egg. Keep your eye on it while they shuffle, then stand in front of the right one. Being first there helps.', keys: ['move'], helps: ['speed', 'accel'], unit: 'pts', N: 5, GAP: 5.2,
  camera: { y: 17, z: 25, fov: 42, look: 1.5 }, biome: 'volcano', style: 'oils', time: 80,
  init(s) { line(s, 3, -8, 0); s.turn = 0; s.cups = Array.from({ length: cups.N }, (_, i) => ({ slot: i, x: cups.spot(i), z: 4, lift: 0 })); cups.deal(s); }, floor: () => 0, spot: (i) => ((cups.N - 1) / 2 - i) * cups.GAP, walls: (s, b) => { inBox(b, 13.5, 9.5); const top = s.stage === 'pick' ? 1.2 : -4.5; if (b.z > top) { b.z = top; b.vz = Math.min(0, b.vz); } }, feel: () => ({ jump: false, dash: false }),
  deal(s) { s.turn++; s.stage = 'show'; s.left = 1.7; s.egg = s.rng.int(0, cups.N - 1); s.swaps = 3 + s.turn * 2; s.swap = null; s.birds.forEach((b) => { b.pick = -1; b.since = 99; b.sure = true; b.wait = 0.1 + (1.05 - b.skill) * 0.7; }); },
  step(s, dt) {
    s.left -= dt; if (s.swap) { const q = s.swap, a = s.cups[q.a], b = s.cups[q.b]; q.f = Math.min(1, q.f + dt / q.d); const t = q.f * q.f * (3 - 2 * q.f), xa = cups.spot(q.sa), xb = cups.spot(q.sb), arc = Math.sin(t * Math.PI) * 2.3; a.x = xa + (xb - xa) * t; b.x = xb + (xa - xb) * t; a.z = 4 + arc; b.z = 4 - arc; if (q.f >= 1) { a.slot = q.sb; b.slot = q.sa; a.z = b.z = 4; s.swap = null; } }
    for (const [i, c] of s.cups.entries()) { const up = (s.stage === 'show' && s.left > 0.35 && i === s.egg) || s.stage === 'tell' ? 1 : 0; c.lift += (up - c.lift) * Math.min(1, dt * 10); }
    if (s.stage === 'show' && s.left <= 0) s.stage = 'mix'; else if (s.stage === 'mix' && !s.swap) { if (s.swaps-- > 0) { const d = Math.max(0.2, 0.72 - s.turn * 0.1), a = s.rng.int(0, cups.N - 1); let b; do b = s.rng.int(0, cups.N - 1); while (b === a); s.swap = { a, b, sa: s.cups[a].slot, sb: s.cups[b].slot, f: 0, d }; if (a === s.egg || b === s.egg) s.birds.forEach((q) => { if (s.rng.chance((1.02 - q.skill) * 0.13 * s.turn ** 0.5)) q.sure = false; }); } else { s.stage = 'pick'; s.left = 5; s.birds.forEach((b) => { b.think = b.sure ? s.egg : s.rng.int(0, cups.N - 1); }); s.mark('call', 0, 0, 0, { sound: 'whistle' }); } }
    else if (s.stage === 'pick') { for (const b of s.birds) { const i = b.z > -1.6 ? s.cups.findIndex((c) => Math.abs(c.x - b.x) < cups.GAP * 0.42) : -1; if (i !== b.pick) { b.pick = i; b.since = 5 - s.left; } } if (s.left <= 0) { s.stage = 'tell'; s.left = 2.7; const R = s.birds.filter((b) => b.pick === s.egg), first = Math.min(...R.map((b) => b.since)); s.birds.forEach((b) => { const n = b.pick === s.egg ? (b.since === first ? 3 : 2) : 0; b.score += n; s.say(b, n ? (n > 2 ? 'First and right! +3' : 'Right! +2') : 'Empty!', n ? '#7ff5c0' : '#ff7a7a'); if (n) s.tell(b, 'driftTier', { tier: n - 1 }); }); const c = s.cups[s.egg]; s.mark('ring', c.x, 1.5, c.z, { color: '#ffd21f' }); } }
    else if (s.stage === 'tell' && s.left <= 0) { if (s.turn < 4) cups.deal(s); else s.stop = true; }
  },
  over: (s) => !!s.stop, sign: (s) => ({ show: ['Watch the egg', `Round ${s.turn} of 4`, '#ffd21f'], mix: ['Do not blink', '', '#ff9ad0'], pick: ['Which one?', `${Math.ceil(Math.max(0, s.left))}`, '#7ff5c0'], tell: ['There it is!', '', '#ffd21f'] })[s.stage],
  bot(s, b) { if (s.stage !== 'pick') return go(b, b.x0 ?? 0, -7.5, 2); if (5 - s.left < b.wait) return {}; const c = s.cups[b.think]; return go(b, c.x + (b.id - 2.5) * 0.35, 0.6, 1); },
};

// ---------- copy the steps
export const echo = {
  mini: true, name: 'Flamin-Echo', plate: 0.17, blurb: 'Watch the arrows, then press them in the same order. The row gets longer every round. One wrong step ends your round.', keys: ['arrows'], helps: ['steady'], unit: 'pts', mindful: true,
  camera: { y: 11, z: 21, fov: 42, look: 2.5 }, biome: 'salt', style: 'opart', time: 90, ghosts: true,
  init(s) { line(s, 3.6, -1); s.turn = 0; echo.deal(s); }, floor: still,
  deal(s) { s.turn++; const n = 2 + s.turn; s.row = []; for (let i = 0; i < n; i++) s.row.push(s.rng.int(0, 3)); s.beat = Math.max(0.42, 0.72 - s.turn * 0.06); s.stage = 'show'; s.from = s.time + 0.7; s.birds.forEach((b) => { b.at = 0; b.wrong = false; b.full = -1; b.tap = 0.35 + s.rng.range(0, 0.3); b.trip = s.rng.chance((1.02 - b.skill) * 0.13 * n / b.S.steady ** 0.5) ? s.rng.int(0, n - 1) : -1; }); },
  now(s) { if (s.stage !== 'show') return -1; const t = (s.time - s.from) / s.beat, i = Math.floor(t); return i >= 0 && i < s.row.length && t - i < 0.78 ? i : -1; },
  press(s, b, l) { if (b.wrong || b.full >= 0) return; if (s.row[b.at] !== l) { b.wrong = true; s.say(b, 'Wrong step!', '#ff7a7a'); s.tell(b, 'bump', { force: 0.6 }); return; } b.at++; b.score++; s.tell(b, 'note', { lane: l, great: true }); if (b.at === s.row.length) { b.full = s.time; const n = s.birds.filter((o) => o.full >= 0).length, more = n === 1 ? 3 : n === 2 ? 1 : 0; b.score += more; s.say(b, more ? `All of it! +${more}` : 'All of it!', '#7ff5c0'); s.tell(b, 'driftTier', { tier: 1 }); } },
  own(s, b, inp, dt) { if (s.stage !== 'play') return; if (b.human >= 0) for (const l of inp.taps ?? []) echo.press(s, b, l); else if (!b.wrong && b.full < 0 && (b.tap -= dt) <= 0) { b.tap = 0.24 + (1.1 - b.skill) * 0.34 + s.rng.range(0, 0.08); echo.press(s, b, b.at === b.trip ? (s.row[b.at] + 1) % 4 : s.row[b.at]); } },
  step(s) {
    if (s.stage === 'show') { const i = echo.now(s); if (i !== s.heard) { s.heard = i; if (i >= 0) s.mark('note', 0, 3, 5, { lane: s.row[i], sound: 'click' }); } if (s.time > s.from + s.row.length * s.beat + 0.1) { s.stage = 'play'; s.until = s.time + 2.2 + s.row.length * 0.75; } } else if (s.stage === 'play') { if (s.time > s.until || s.birds.every((b) => b.wrong || b.full >= 0)) { s.stage = 'tell'; s.until = s.time + 1.5; } } else if (s.time > s.until) { if (s.turn < 5) echo.deal(s); else s.stop = true; }
  },
  over: (s) => !!s.stop, bot: () => ({}), sign: (s) => (s.stage === 'show' ? ['Watch', `Round ${s.turn} of 5`, '#ffd21f'] : s.stage === 'play' ? ['Your turn!', `${Math.ceil(Math.max(0, s.until - s.time))}`, '#7ff5c0'] : ['…', '', '#fff3d1']), badge: (s, b) => (s.stage === 'show' ? '' : b.wrong ? 'Out' : `${b.at}/${s.row.length}`),
};

// ---------- a clock without hands
export const clock = {
  mini: true, name: 'Flamin-O\'Clock', plate: 0.17, blurb: 'The clock starts, then hides. Press at exactly the right second. Closest wins the round.', keys: ['quick'], helps: ['steady'], unit: 'pts', mindful: true,
  camera: { y: 8, z: 21, fov: 42, look: 4 }, biome: 'salt', style: 'mirror', time: 70, ghosts: true,
  init(s) { line(s, 3.5, -2); s.turn = 0; clock.deal(s); }, floor: still,
  deal(s) { s.turn++; s.stage = 'ready'; s.until = s.time + 1.9; let n; do n = s.rng.int(4, 9); while (n === s.goal); s.goal = n; s.birds.forEach((b) => { b.press = -1; b.plan = n + bell(s.rng) * (1.06 - b.skill) * 1.1 / b.S.steady ** 0.6; }); },
  own(s, b, inp) { const press = [hit(b, inp, 'jump'), hit(b, inp, 'dash'), hit(b, inp, 'fire')].some(Boolean); if (s.stage !== 'run' || b.press >= 0) return; const t = when(s, inp) - s.from; if (b.human < 0 ? t >= b.plan : press) { b.press = Math.max(0, b.human < 0 ? b.plan : t); s.tell(b, 'click'); s.mark('plop', b.x, 3, b.z, { color: b.color }); } },
  step(s) {
    if (s.stage === 'ready' && s.time > s.until) { s.stage = 'run'; s.from = s.time; s.mark('call', 0, 0, 0, { sound: 'whistle' }); } else if (s.stage === 'run' && (s.time > s.from + s.goal + 2.5 || s.birds.every((b) => b.press >= 0))) { s.stage = 'tell'; s.until = s.time + 3; const L = [...s.birds].filter((b) => b.press >= 0).sort((a, b) => Math.abs(a.press - s.goal) - Math.abs(b.press - s.goal)); L.forEach((b, i) => { const off = Math.abs(b.press - s.goal), n = Math.max(0, ([4, 3, 2, 1][i] ?? 0) + (off < 0.1 ? 2 : 0)); b.score += n; s.say(b, off < 0.1 ? `Spot on! +${n}` : n ? `+${n}` : 'Way off', i ? '#fff3d1' : '#ffd21f'); if (!i) s.tell(b, 'driftTier', { tier: 2 }); }); }
    else if (s.stage === 'tell' && s.time > s.until) { if (s.turn < 3) clock.deal(s); else s.stop = true; }
  },
  over: (s) => !!s.stop, bot: () => ({}), badge: (s, b) => (s.stage === 'tell' ? (b.press < 0 ? 'Never' : `${b.press.toFixed(2)}`) : b.press >= 0 ? 'Pressed' : ''),
  sign: (s) => { const t = s.time - (s.from ?? 0); return s.stage === 'ready' ? [`Stop at ${s.goal} seconds`, `Round ${s.turn} of 3`, '#ffd21f'] : s.stage === 'run' ? [t < 2.2 ? t.toFixed(1) : '? ? ?', `Stop at ${s.goal}`, '#7ff5c0'] : [`${s.goal}.00`, 'was the time', '#ffd21f']; },
};
export const NERVE = { trail, bounce, bonk, count, pump, draw, stack, cups, echo, clock };
