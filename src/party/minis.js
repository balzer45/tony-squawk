// Minigames that only Flamingo Party has, part one: running, dodging and shoving. All of them take one stick and at most two buttons, and are over within a minute.
// Same shape as the ones in games.js, plus: mini: true, sign(s) -> [big words, small words, colour] for the plate at the top, over(s), card(s, b) for the score plate.
import { clamp, wrapAngle } from '../core/math.js';
import { VOID, bell, go, inBox, inDisc, line, lined, mix } from './feet.js';

const hyp = Math.hypot, all = (s) => s.birds, done = (b) => (b.finished ? `${b.finishTime.toFixed(1)} s` : '');
const home = (s, b) => { if (b.finished) return; b.finished = true; b.finishTime = s.time; s.say(b, 'Made it!', '#7ff5c0'); s.tell(b, 'driftTier', { tier: 2 }); s.mark('ring', b.x, 1, b.z, { color: b.color }); };

// ---------- the goose turns round
export const redLight = {
  mini: true, name: 'Flamin-Go, Flamin-Stop', blurb: 'Run while the big goose looks away. When she turns round, stand still. If she sees you move, you go back.', keys: ['move'], helps: ['stop', 'speed', 'accel'], unit: '',
  camera: { y: 27, z: 27, fov: 42, at: 1 }, biome: 'boardwalk', style: 'poster', time: 60, start: -12, goal: 11,
  init(s) { line(s, 3.4, -12, 0); s.look = 'away'; s.left = 2; s.turn = 0; s.birds.forEach((b) => { b.nerve = 0.2; b.finished = false; }); },
  floor: () => 0, walls: (s, b) => { inBox(b, 14, 13.5); }, feel: (s, b) => ({ max: 0.3, dash: false, jump: false }),
  step(s, dt) {
    s.left -= dt; if (s.left <= 0) { const n = s.look === 'away' ? 'turning' : s.look === 'turning' ? 'watching' : 'away'; s.look = n; s.left = n === 'away' ? s.rng.range(0.9, 2.6) : n === 'turning' ? 0.55 : s.rng.range(1, 1.9); if (n === 'turning') s.birds.forEach((b) => { b.nerve = 0.4 + bell(s.rng) * (1.05 - b.skill) * 0.42; }); if (n === 'watching') s.mark('flash', 0, 4, 15, { sound: 'whistle' }); }
    s.turn += ((s.look === 'away' ? 0 : 1) - s.turn) * Math.min(1, dt * 9);
    for (const b of s.birds) { if (!b.finished && b.z > redLight.goal) home(s, b); if (b.finished || s.look !== 'watching' || b.speed < 0.7 || b.safe > 0) continue; b.z = Math.max(-12, b.z - 7); b.vx = b.vz = 0; b.stun = 0.7 / b.S.steady; b.safe = 0.9; s.say(b, 'She saw you!', '#ff7a7a'); s.tell(b, 'bump', { force: 0.8 }); s.mark('poof', b.x, 1.5, b.z, { color: b.color }); }
  },
  over: (s) => s.birds.every((b) => b.finished), worth: (s, b) => (b.finished ? 1000 - b.finishTime : b.z), card: (s, b) => done(b) || `${Math.max(0, Math.round(((b.z + 12) / 23) * 100))}%`,
  plate: 0.2, sign: (s) => (s.look === 'away' ? ['Go!', '', '#7ff5c0'] : s.look === 'turning' ? ['Careful…', '', '#ffd21f'] : ['Stop!', '', '#ff7a7a']),
  bot: (s, b) => (b.finished ? {} : redLight.wise(s, b)), wise: (s, b) => (s.look === 'away' || (s.look === 'turning' && 0.55 - s.left < b.nerve) || (s.look === 'watching' && 0.55 + 0.1 < b.nerve) ? go(b, b.x0 ?? b.x, 13) : { wx: 0, wz: 0 }), live: (s, b) => (b.finished ? {} : redLight.wise(s, b)),
};

// ---------- musical chairs
export const nests = {
  mini: true, name: 'Sit-Flamin-Go', blurb: 'Dance around while the music plays. When it stops, nests pop up, one too few. Get into one.', keys: ['move', 'dash'], helps: ['accel', 'speed', 'turn', 'dash'], unit: '', survival: true,
  camera: { y: 26, z: 22, fov: 42 }, biome: 'salt', style: 'liquid', time: 90,
  init(s) { s.ring(7); s.nests = []; s.music = true; s.left = s.rng.range(3, 5); s.lastBeat = -1; s.birds.forEach((b) => { b.nest = -1; }); },
  floor: () => 0, walls: (s, b) => inDisc(b, 13), feel: (s, b) => (b.nest >= 0 ? { max: 0, dash: false, jump: false } : {}),
  step(s, dt) {
    s.left -= dt; if (s.music) { const n = Math.floor(s.time * 4); if (n !== s.lastBeat) { s.lastBeat = n; s.mark('beat', 0, 0, 0, { n }); } }
    if (s.music && s.left <= 0) { s.music = false; s.left = 7; s.lastBeat = -1; const n = Math.max(1, s.alive().length - 1), a = s.rng.range(0, 6.28); s.nests = Array.from({ length: n }, (_, i) => { const t = a + (i / n) * 6.283 + s.rng.range(-0.25, 0.25), r = s.rng.range(4.5, 10.5); return { x: Math.sin(t) * r, z: Math.cos(t) * r, by: -1 }; }); s.birds.forEach((b) => { b.wait = (0.12 + (1.05 - b.skill) * 0.45 + s.rng.range(0, 0.1)) / b.S.accel ** 0.5; }); s.mark('slam', 0, 0, 0, { sound: 'slam' }); }
    if (s.music) return;
    for (const b of s.alive()) if (b.nest < 0 && b.stun <= 0) for (const [i, q] of s.nests.entries()) if (q.by < 0 && hyp(q.x - b.x, q.z - b.z) < 1.3 * b.S.reach ** 0.7) { q.by = b.id; b.nest = i; b.vx = b.vz = 0; b.x = q.x; b.z = q.z; b.dashT = 0; s.say(b, 'Yours!', '#7ff5c0'); s.tell(b, 'driftTier', { tier: 1 }); s.mark('ring', q.x, 0.8, q.z, { color: b.color }); break; }
    for (const b of s.alive()) if (b.nest >= 0) { const q = s.nests[b.nest]; b.x = q.x; b.z = q.z; b.vx = b.vz = 0; b.stun = 0; }
    if (s.nests.every((q) => q.by >= 0) || s.left <= 0) { for (const b of s.alive()) if (b.nest < 0) { s.say(b, 'No nest left!', '#ff7a7a'); s.knockOut(b); } else b.nest = -1; s.nests = []; s.music = true; s.left = s.rng.range(2.5, 4.5); }
  },
  over: (s) => s.settled(), sign: (s) => (s.music ? ['Dance!', '', '#ff9ad0'] : ['Sit down!', '', '#ffd21f']),
  bot(s, b) {
    if (b.nest >= 0) return {}; if (s.music) { const a = Math.atan2(b.x, b.z) + 0.7, r = 4 + 3 * b.skill; return go(b, Math.sin(a) * r, Math.cos(a) * r); } if (7 - s.left < b.wait) return {};
    let best = null, bs = 1e9; for (const q of s.nests) if (q.by < 0) { const d = hyp(q.x - b.x, q.z - b.z), foe = s.nearest(q, s.alive().filter((o) => o !== b && o.nest < 0)), c = d + (foe && foe.d < d - 1 ? 5 * b.skill : 0) + bell(s.rng) * (1.1 - b.skill) * 3; if (c < bs) { bs = c; best = q; } }
    return best ? { ...go(b, best.x, best.z), dash: bs > 3 && bs < 6 && s.rng.chance(b.skill * 0.7) } : {};
  },
};

// ---------- stand on the right colour
export const HUES = [['Pink hearts', '#ff5fa8'], ['Blue waves', '#35a8ff'], ['Yellow stars', '#ffd21f'], ['Green leaves', '#3fcf74'], ['Orange suns', '#ff8a2e']];
const SX = 5, SZ = 4, SQ = 4.6;
export const sink = {
  mini: true, name: 'Pink or Sink', blurb: 'A color is called. Get onto a tile of that color before all the others drop away.', keys: ['move', 'jump', 'dash'], helps: ['speed', 'accel', 'turn', 'stop'], unit: '', survival: true, SX, SZ, SQ,
  camera: { y: 25, z: 20, fov: 42 }, biome: 'frozen', style: 'popup', time: 75,
  init(s) { s.ring(5); s.tiles = []; for (let k = 0; k < SX * SZ; k++) s.tiles.push({ x: ((k % SX) - (SX - 1) / 2) * SQ, z: (Math.floor(k / SX) - (SZ - 1) / 2) * SQ, hue: 0, down: 0 }); s.turns = 0; sink.deal(s); },
  deal(s) { const L = mix(s.rng, s.tiles.map((_, i) => i)); s.turns++; s.call = s.rng.int(0, 4); const good = Math.max(1, 5 - Math.floor(s.turns / 2)); L.forEach((k, i) => { s.tiles[k].hue = i < good ? s.call : (s.call + 1 + (i % 4)) % 5; }); s.stage = 'look'; s.left = 0.7; s.given = Math.max(0.95, 4.4 - s.turns * 0.36); s.birds.forEach((b) => { b.wait = 0.1 + (1.05 - b.skill) * 0.95; b.lost = s.rng.chance((1 - b.skill) * 0.1 * Math.min(s.turns, 4)); }); },
  tile: (s, x, z) => { const i = Math.round(x / SQ + (SX - 1) / 2), j = Math.round(z / SQ + (SZ - 1) / 2); return i >= 0 && i < SX && j >= 0 && j < SZ ? s.tiles[j * SX + i] : null; },
  floor(s, x, z) { const t = sink.tile(s, x, z); return t && !t.down ? 0 : VOID; },
  step(s, dt) {
    if ((s.left -= dt) > 0) return; if (s.stage === 'look') { s.stage = 'run'; s.left = s.given; s.mark('call', 0, 0, 0, { sound: 'whistle' }); }
    else if (s.stage === 'run') { s.stage = 'gone'; s.left = 1.5; for (const t of s.tiles) if (t.hue !== s.call) t.down = 1; s.mark('slam', 0, 0, 0, { sound: 'slam' }); } else { for (const t of s.tiles) t.down = 0; sink.deal(s); }
  },
  fell(s, b) { s.knockOut(b); }, over: (s) => s.settled(), sign: (s) => (s.stage === 'look' ? ['…', 'Ready?', '#fff3d1'] : [HUES[s.call][0], s.stage === 'run' ? `${Math.max(0, s.left).toFixed(1)}` : 'Hold on!', HUES[s.call][1]]),
  bot(s, b) {
    if (s.stage === 'look') return go(b, 0, 0, 6); const here = sink.tile(s, b.x, b.z); if (s.stage === 'run' && s.given - s.left < b.wait) return {}; const want = b.lost ? (s.call + 1) % 5 : s.call; if (s.stage === 'gone') return here && !here.down ? go(b, here.x, here.z, 1.5) : { jump: true, ...go(b, 0, 0) };
    let best = null, bs = 1e9; for (const t of s.tiles) if (t.hue === want) { const d = hyp(t.x - b.x, t.z - b.z); if (d < bs) { bs = d; best = t; } } const foe = s.nearest(b); return best ? { ...go(b, best.x, best.z, 1.2), dash: bs > 5 || (bs < 1.5 && !!foe && foe.d < 2 && lined(b, foe.o, 2) && s.rng.chance(b.skill * 0.3)) } : {};
  },
};

// ---------- remember the way
const PX = 5, PZ = 7, PS = 3.3;
export const path = {
  mini: true, name: 'Flamnesia', blurb: 'The safe way lights up, then goes dark. Cross from memory. Wrong tiles break under you.', keys: ['move'], helps: ['steady', 'speed', 'stop'], unit: '', PX, PZ, PS,
  mindful: true, camera: { y: 28, z: 23, fov: 42 }, biome: 'salt', style: 'space', time: 55,
  init(s) {
    line(s, 2.6, -14.4, 0); s.way = []; let x = s.rng.int(0, PX - 1); for (let z = 0; z < PZ; z++) { s.way.push([x, z]); if (z === PZ - 1) break; const to = clamp(x + s.rng.pick([-2, -1, 1, 2, 0]), 0, PX - 1); while (x !== to) { x += Math.sign(to - x); s.way.push([x, z]); } }
    s.broke = Array(PX * PZ).fill(0); s.show = 0; s.lit = -1; s.birds.forEach((b) => { b.knows = s.way.map(() => s.rng.chance(0.5 + 0.47 * b.skill)); b.at = 0; b.hold = 0; b.far = 0; b.finished = false; b.go = 0.2 + (1 - b.skill) * 1.6 + s.rng.range(0, 0.8); });
  },
  cell: (x, z) => { const i = Math.round(x / PS + (PX - 1) / 2), j = Math.round(z / PS + (PZ - 1) / 2); return i >= 0 && i < PX && j >= 0 && j < PZ ? j * PX + i : -1; }, safe: (s, k) => s.way.some(([x, z]) => z * PX + x === k), mid: (x, z) => [(x - (PX - 1) / 2) * PS, (z - (PZ - 1) / 2) * PS],
  edge: (PZ / 2) * PS,
  floor(s, x, z) { if (Math.abs(z) > path.edge) return Math.abs(x) < 10 && Math.abs(z) < path.edge + 6 ? 0 : VOID; const k = path.cell(x, z); return k >= 0 && !s.broke[k] ? 0 : VOID; }, walls(s, b) { inBox(b, 9.4, path.edge + 5); if (s.time < 5.2 && b.z > -path.edge - 0.9) { b.z = -path.edge - 0.9; b.vz = Math.min(0, b.vz); } },
  feel: (s, b) => ({ max: 0.6 / b.S.speed ** 0.6, dash: false, jump: false }),
  step(s, dt) {
    s.lit = s.time < 5 ? Math.floor((s.time / 4.4) * s.way.length) : -1; for (const b of s.birds) { if (b.finished || !b.grounded) continue; b.far = Math.max(b.far, b.z); if (b.z > path.edge + 0.4) { home(s, b); continue; } const k = path.cell(b.x, b.z); if (Math.abs(b.z) < path.edge && k >= 0 && !path.safe(s, k)) { s.broke[k] = 1; s.mark('crumble', b.x, 0, b.z); } }
  },
  fell(s, b) { s.spawnAt(b, (s.rng.next() - 0.5) * 12, -path.edge - 3, 0, 4); b.grounded = false; b.at = 0; b.safe = 0.5; b.hold = 0.4 + (1 - b.skill); b.stun = 0.9 / b.S.steady ** 1.5; s.say(b, 'Wrong tile!', '#ff7a7a'); s.tell(b, 'bump', { force: 1 }); },
  over: (s) => s.birds.every((b) => b.finished), worth: (s, b) => (b.finished ? 1000 - b.finishTime : b.far), card: (s, b) => done(b) || `${clamp(Math.round(((b.far + path.edge) / (path.edge * 2)) * 100), 0, 100)}%`, sign: (s) => (s.time < 5 ? ['Remember the way', '', '#ffd21f'] : s.time < 7 ? ['Go!', '', '#7ff5c0'] : null),
  bot(s, b) {
    if (b.finished || s.time < 5.2 + b.go) return {}; if ((b.hold -= 0.1) > 0) return {}; const w = s.way; if (b.at >= w.length) return go(b, b.x, path.edge + 4); let [x, z] = w[b.at]; const seen = w[b.at].seen;
    if (!b.knows[b.at] && !seen) { const side = [[x - 1, z], [x + 1, z]].filter(([q]) => q >= 0 && q < PX && !s.broke[z * PX + q] && !path.safe(s, z * PX + q)); if (side.length && !s.birds.some((o) => o !== b && o.at > b.at)) { b.knows[b.at] = true; b.slip = side[0]; } else b.knows[b.at] = true; }
    if (b.slip) { const [mx, mz] = path.mid(...b.slip); if (!b.grounded || s.broke[b.slip[1] * PX + b.slip[0]]) b.slip = null; return go(b, mx, mz); } const [mx, mz] = path.mid(x, z); if (hyp(mx - b.x, mz - b.z) < 0.75) { b.at++; return go(b, mx, mz, 1); } return go(b, mx, mz);
  },
};

// ---------- bowling, seen from the pins
export const bowl = {
  mini: true, name: 'Flamin-Bowl', blurb: 'You are the pins. Dodge the balls, and hop over the small ones. Last bird standing wins.', keys: ['move', 'jump', 'dash'], helps: ['turn', 'accel', 'jump', 'speed'], unit: '', survival: true,
  camera: { y: 24, z: 22, fov: 42, at: 1 }, biome: 'boardwalk', style: 'comic', time: 75,
  init(s) { line(s, 2.6, -4, 0); s.balls = []; s.next = 1.2; s.ids = 0; }, floor: () => 0, walls: (s, b) => { inBox(b, 9.3, 9.3); },
  roll(s, x, small = false, more = 0) { const r = small ? 0.62 : 1.45; s.balls.push({ id: s.ids++, x, z: 20, r, v: 8.5 + Math.min(9, s.time * 0.17) + more, vx: 0, roll: 0 }); },
  step(s, dt) {
    if ((s.next -= dt) <= 0) { const hard = Math.min(1, s.time / 45), k = s.time < 5 ? 0.9 : s.rng.next(); s.next = 1.9 - hard * 1.05; if (k < 0.34) { const gap = s.rng.int(0, 5), wide = s.time > 38 ? 0 : 1; for (let i = 0; i < 6; i++) if (i !== gap && i !== gap + wide) bowl.roll(s, -8 + i * 3.2); s.next += 0.7; } else if (k < 0.5) { for (let i = 0; i < 13; i++) bowl.roll(s, -9 + i * 1.5, true, 1); s.next += 0.4; } else { const n = 1 + Math.floor(hard * 2.2); for (let i = 0; i < n; i++) { const t = s.alive().length ? s.rng.pick(s.alive()) : { x: 0 }; bowl.roll(s, clamp(t.x + s.rng.range(-1, 1) * (i ? 5 : 0.6), -8.4, 8.4), false, s.rng.range(0, 3)); } } }
    for (const o of s.balls) { o.z -= o.v * dt; o.roll += (o.v * dt) / o.r; for (const b of s.alive()) if (b.y < o.r * 1.75 && b.safe <= 0 && hyp(b.x - o.x, b.z - o.z) < o.r + 0.62) { s.shove(b, clamp((b.x - o.x) * 0.6, -0.8, 0.8), -1, 14, 9); s.say(b, 'Strike!', '#ff7a7a'); s.mark('slam', b.x, 1, b.z, { sound: 'thwack' }); s.knockOut(b); } } s.balls = s.balls.filter((o) => o.z > -17);
  },
  over: (s) => s.settled(),
  bot(s, b) {
    const see = 7 + 9 * b.skill, L = s.balls.filter((o) => o.z < b.z + see && o.z > b.z - 2), big = L.filter((o) => o.r > 1), low = L.filter((o) => o.r < 1); let best = b.x, bs = 1e9; for (let k = 0; k < 15; k++) { const x = -8.4 + k * 1.2; let c = Math.abs(x - b.x) * 0.5 + Math.abs(x) * 0.04; for (const o of big) { const d = Math.abs(o.x - x); if (d < 2.6) c += (2.7 - d) * 9 / (1 + Math.max(0, o.z - b.z) * 0.12); } if (c < bs) { bs = c; best = x; } }
    return { ...go(b, best + bell(s.rng) * (1 - b.skill) * 0.8, -3, 0.9), jump: false };
  },
  live(s, b) { const o = s.balls.find((q) => q.r < 1 && Math.abs(q.x - b.x) < 1.6 && q.z > b.z); if (!o) return { jump: false }; const t = (o.z - b.z) / o.v; return { jump: t < 0.24 + 0.1 * b.skill && t > 0.03 }; },
};

// ---------- walls with holes
export const walls = {
  mini: true, name: 'Flamin-Go Through', blurb: 'Walls come at you. Stand where the hole is, or jump the low ones. The wall pushes whoever is in the way over the edge.', keys: ['move', 'jump', 'dash'], helps: ['accel', 'speed', 'jump', 'dash'], unit: '', survival: true, W: 10,
  camera: { y: 20, z: 21, fov: 42, at: 1 }, biome: 'concrete', style: 'popup', time: 80,
  init(s) { line(s, 2.7, -1, 0); s.walls = []; s.next = 0.4; s.ids = 0; }, floor: (s, x, z) => (Math.abs(x) < 10.4 && z > -8 && z < 8 ? 0 : VOID),
  walls(s, b) { if (Math.abs(b.x) > 9.6 && b.y > -1) { b.x = Math.sign(b.x) * 9.6; b.vx *= -0.3; } if (b.z > 7 && b.y > -1) { b.z = 7; b.vz = Math.min(0, b.vz); }
    for (const w of s.walls) { if (b.y < -0.6 || b.z > w.z + 0.2 || b.z < w.z - 1.05) continue; if (w.low ? b.y > 0.95 : w.holes.some((h) => Math.abs(h - b.x) < w.half - 0.35)) continue; b.z = w.z - 1.05; b.vz = Math.min(b.vz, -w.v); if (b.z < -7.9) b.y = Math.min(b.y, -0.7); } },
  step(s, dt) {
    if ((s.next -= dt) <= 0) { const hard = Math.min(1, s.time / 50), low = s.rng.chance(0.27), n = s.time < 14 ? 2 : s.time < 32 || s.rng.chance(0.3) ? 2 - s.rng.int(0, 1) : 1; s.walls.push({ id: s.ids++, z: 21, v: 6.5 + hard * 6.5, low, half: 2.5 - hard * 0.8, holes: low ? [] : Array.from({ length: n }, (_, i) => (n === 1 ? s.rng.range(-7.5, 7.5) : i ? s.rng.range(1.5, 7.5) : s.rng.range(-7.5, -1.5))) }); s.next = 2.5 - hard * 1.25; }
    for (const w of s.walls) w.z -= w.v * dt; s.walls = s.walls.filter((w) => w.z > -14);
  },
  fell(s, b) { s.knockOut(b); }, over: (s) => s.settled(),
  bot(s, b) { const w = s.walls.filter((q) => q.z > b.z - 0.5).sort((p, q) => p.z - q.z)[0]; if (!w || w.low || w.z > b.z + 5 + 13 * b.skill) return go(b, b.x * 0.9, 1.5, 2); const cost = (h) => Math.abs(h - b.x) + b.skill * 1.6 * s.alive().filter((o) => o !== b && Math.abs(o.x - h) < 2.4).length; let x = w.holes[0]; for (const h of w.holes) if (cost(h) < cost(x)) x = h; const aim = x + bell(s.rng) * (1.1 - b.skill) * 1.7; return { ...go(b, aim, clamp(2.5 - 2.1 * b.skill * s.alive().filter((o) => o !== b && Math.abs(o.x - x) < Math.min(2.4, Math.abs(b.x - x) + (o.id < b.id ? 0.01 : 0))).length, -5.5, 2.5), 0.8), dash: Math.abs(x - b.x) > 4.5 && w.z - b.z < 7 }; },
  live(s, b) { const w = s.walls.find((q) => q.low && q.z > b.z); if (!w) return { jump: false }; const M = b.mind; if (M.wall !== w.id) { M.wall = w.id; M.slip = bell(s.rng) * (1.06 - b.skill) * 0.13; } return { jump: !b.grounded || (w.z - 1.05 - b.z) / w.v < 0.2 + M.slip }; },
};

// ---------- snowballs
export const snow = {
  mini: true, name: 'Snowmingo', blurb: 'Your snowball grows as you roll it. Ram the smaller ones to break them. Biggest snowball at the end wins.', keys: ['move', 'dash'], helps: ['speed', 'turn', 'steady', 'dash'], unit: 'cm',
  camera: { y: 27, z: 22, fov: 42 }, biome: 'frozen', style: 'woolly', time: 45, versus: true,
  init(s) { s.ring(9); s.birds.forEach((b) => { b.snow = { r: 0.4, x: b.x, z: b.z, roll: 0 }; b.shy = 0; }); }, floor: () => 0, walls: (s, b) => inBox(b, 15, 11), feel: (s, b) => ({ max: Math.max(0.6, 1.02 - (b.snow.r - 0.4) * 0.16), jump: false }),
  step(s, dt) {
    for (const b of s.birds) { const o = b.snow, k = b.stun > 0 ? 0 : 1; b.shy -= dt; o.r = Math.min(2.7, o.r + b.speed * dt * 0.0135 * k * b.S.grip ** 0.25); const f = o.r + 0.8, tx = b.x + Math.sin(b.psi) * f, tz = b.z + Math.cos(b.psi) * f, q = Math.min(1, dt * 16); o.x += (tx - o.x) * q; o.z += (tz - o.z) * q; o.roll += (b.speed * dt) / o.r; }
    for (const a of s.birds) for (const b of s.birds) { if (a === b || a.shy > 0) continue; const p = a.snow, q = b.snow; if (a.id < b.id && b.shy <= 0 && hyp(p.x - q.x, p.z - q.z) < p.r + q.r) { const [w, l] = p.r * (0.7 + a.speed * 0.06) > q.r * (0.7 + b.speed * 0.06) ? [a, b] : [b, a]; snow.crack(s, l, w, 0.55); w.snow.r = Math.max(0.4, w.snow.r * 0.93); a.shy = b.shy = 1.1; } else if (b.shy <= 0 && b.stun <= 0 && p.r > 0.7 && a.speed > 3 && hyp(p.x - b.x, p.z - b.z) < p.r + 0.75) { snow.crack(s, b, a, 0.72); b.shy = 1.3; } }
    for (const b of s.birds) b.score = Math.round(b.snow.r * 100);
  },
  crack(s, l, w, keep) { const dx = l.x - w.x, dz = l.z - w.z, d = hyp(dx, dz) || 1; l.snow.r = Math.max(0.4, l.snow.r * (keep + (1 - keep) * 0.3 * (l.S.steady - 1))); s.shove(l, dx / d, dz / d, 8 + w.snow.r * 2.5, 3.5, w); s.say(l, 'Crack!', '#ff7a7a'); s.mark('splash', l.snow.x, 1, l.snow.z, { color: '#ffffff' }); },
  bot(s, b) {
    const foe = s.nearest(b, s.birds); if (foe && foe.d < 9) { const o = foe.o, more = b.snow.r - o.snow.r; if (more > 0.12 && s.rng.chance(b.skill)) return { ...go(b, o.x + o.vx * 0.2, o.z + o.vz * 0.2), dash: foe.d < 5 && s.rng.chance(b.skill * 0.4) }; if (more < -0.1 && foe.d < 5 + 2 * b.skill) { const dx = b.x - o.x, dz = b.z - o.z; return go(b, clamp(b.x + dx * 2 - b.x * 0.3, -14, 14), clamp(b.z + dz * 2 - b.z * 0.4, -10, 10)); } }
    const M = b.mind; if (!M.to || hyp(M.to.x - b.x, M.to.z - b.z) < 2.5) M.to = { x: s.rng.range(-13, 13), z: s.rng.range(-9, 9) }; return go(b, M.to.x, M.to.z);
  },
};

// ---------- herding
export const herd = {
  mini: true, name: 'Flock Together', blurb: 'The chicks run away from you. Drive them into the pen of your own color.', keys: ['move', 'dash'], helps: ['turn', 'speed', 'accel', 'reach'], unit: 'chicks',
  camera: { y: 28, z: 23, fov: 43 }, biome: 'boardwalk', style: 'woodblock', time: 50,
  init(s) { const n = s.birds.length; s.pens = s.birds.map((b, i) => { const a = Math.PI + (i / n) * 6.283; return { x: Math.sin(a) * 13, z: Math.cos(a) * 9.6, r: 2.7 }; }); s.birds.forEach((b, i) => s.spawnAt(b, s.pens[i].x * 0.72, s.pens[i].z * 0.72)); s.chicks = Array.from({ length: 11 }, () => herd.hatch(s, {})); },
  hatch(s, c) { const a = s.rng.range(0, 6.28), r = s.rng.range(0, 3.6); return Object.assign(c, { x: Math.sin(a) * r, z: Math.cos(a) * r, vx: 0, vz: 0, a: s.rng.range(0, 6.28), gold: s.rng.chance(0.12), age: 0 }); },
  floor: () => 0, walls: (s, b) => inBox(b, 16, 12), feel: () => ({ jump: false }),
  step(s, dt) {
    for (const c of s.chicks) {
      c.age += dt; c.a += s.rng.range(-3, 3) * dt; let ax = Math.sin(c.a) * 1.1, az = Math.cos(c.a) * 1.1; for (const b of s.birds) { const dx = c.x - b.x, dz = c.z - b.z, d = hyp(dx, dz) || 1, far = 4.4 * b.S.reach ** 0.3; if (d < far) { const k = (1 - d / far) * 17; ax += (dx / d) * k; az += (dz / d) * k; } }
      if (Math.abs(c.x) > 13.5) ax -= Math.sign(c.x) * 5; if (Math.abs(c.z) > 9.8) az -= Math.sign(c.z) * 5; const v = hyp(ax, az), top = 6.6; if (v > top) { ax *= top / v; az *= top / v; } const k = Math.min(1, dt * 7); c.vx += (ax - c.vx) * k; c.vz += (az - c.vz) * k; c.x = clamp(c.x + c.vx * dt, -15.3, 15.3); c.z = clamp(c.z + c.vz * dt, -11.3, 11.3);
      s.pens.forEach((p, i) => { if (hyp(c.x - p.x, c.z - p.z) > p.r - 0.5 || c.age < 0.3) return; const b = s.birds[i], n = c.gold ? 3 : 1; b.score += n; s.say(b, c.gold ? 'Three for the golden one!' : 'One more!', '#7ff5c0'); s.tell(b, 'driftTier', { tier: c.gold ? 2 : 0 }); s.mark('yum', p.x, 1.6, p.z, { color: b.color }); herd.hatch(s, c); });
    }
  },
  bot(s, b) {
    const p = s.pens[b.id], M = b.mind; let best = null, bs = 1e9; for (const c of s.chicks) { const d = hyp(c.x - b.x, c.z - b.z), far = hyp(c.x - p.x, c.z - p.z), foe = s.nearest(c, s.birds.filter((o) => o !== b)); const v = d * 0.7 + far * 1.1 - (c.gold ? 6 * b.skill : 0) + (foe && foe.d < 4 ? 4 * b.skill : 0) - (M.c === c ? 3 : 0) + bell(s.rng) * (1.2 - b.skill) * 3; if (v < bs) { bs = v; best = c; } } M.c = best; if (!best) return {};
    const dx = best.x - p.x, dz = best.z - p.z, d = hyp(dx, dz) || 1, ux = dx / d, uz = dz / d, bx = b.x - best.x, bz = b.z - best.z, back = bx * ux + bz * uz, off = bx * uz - bz * ux; if (back > 0.5 && Math.abs(off) < 0.8 + back * 0.35) return go(b, best.x, best.z); const side = off >= 0 ? 1 : -1; return back < 0.3 ? go(b, best.x + uz * side * 4.8 + ux * 1.5, best.z - ux * side * 4.8 + uz * 1.5) : go(b, best.x + ux * 4.2, best.z + uz * 4.2);
  },
};

// ---------- carrying shrimp home
export const cargo = {
  mini: true, name: 'Flamin-Cargo', blurb: 'Stand in the heap to load up on shrimp, then carry them to your own nest. The more you carry, the slower you are, and a dash knocks it all out of you.', keys: ['move', 'dash'], helps: ['speed', 'accel', 'steady', 'tank'], unit: 'shrimp', versus: true, MOST: 10,
  camera: { y: 27, z: 22, fov: 43 }, biome: 'salt', style: 'oils', time: 50,
  init(s) { const n = s.birds.length; s.homes = s.birds.map((b, i) => { const a = Math.PI + (i / n) * 6.283; return { x: Math.sin(a) * 12.6, z: Math.cos(a) * 9.4 }; }); s.birds.forEach((b, i) => { s.spawnAt(b, s.homes[i].x, s.homes[i].z); b.load = 0; b.grab = 0; b.plan = 4; }); s.loose = []; s.ids = 0; }, floor: () => 0, walls: (s, b) => inBox(b, 15.5, 11.5), feel: (s, b) => ({ max: 1 - (b.load * 0.055) / b.S.tank ** 0.5, jump: false }),
  spill(s, b) { for (let i = 0; i < b.load; i++) { const a = s.rng.range(0, 6.28), r = s.rng.range(0.8, 2.8); s.loose.push({ id: s.ids++, x: clamp(b.x + Math.sin(a) * r, -15, 15), z: clamp(b.z + Math.cos(a) * r, -11, 11), age: 0 }); } if (b.load) s.say(b, 'Dropped everything!', '#ff7a7a'); b.load = 0; },
  touch(s, a, b, da, db) { if (da) cargo.spill(s, b); if (db) cargo.spill(s, a); },
  step(s, dt) {
    for (const b of s.birds) { const r = hyp(b.x, b.z), h = s.homes[b.id]; if (r < 2.9 && b.load < cargo.MOST && b.stun <= 0) { if ((b.grab += dt * b.S.reach ** 0.4) > 0.27) { b.grab = 0; b.load++; s.tell(b, 'step', { gear: 1, rpm: 0.9 }); s.mark('yum', b.x, 2, b.z, { color: '#ff8fb0' }); } } else b.grab = 0; if (b.load && hyp(b.x - h.x, b.z - h.z) < 2) { b.score += b.load; s.say(b, `${b.load} home!`, '#7ff5c0'); s.tell(b, 'driftTier', { tier: b.load > 5 ? 2 : 1 }); s.mark('ring', h.x, 1, h.z, { color: b.color }); b.load = 0; b.plan = clamp(Math.round(4.5 + bell(s.rng) * 2.5), 2, 9); } }
    for (const f of s.loose) { f.age += dt; if (f.age > 9) f.dead = true; if (f.age < 0.5 || f.dead) continue; for (const b of s.birds) if (b.load < cargo.MOST && b.stun <= 0 && hyp(b.x - f.x, b.z - f.z) < 1.2 * b.S.reach) { f.dead = true; b.load++; break; } } s.loose = s.loose.filter((f) => !f.dead);
  },
  bot(s, b) {
    const h = s.homes[b.id], d = hyp(b.x - h.x, b.z - h.z), left = s.limit - s.time; const rich = s.nearest(b, s.birds, (o) => o.load > b.load + 1); if (rich && rich.d < 5.5 && b.charge >= 1 && s.rng.chance(0.25 + 0.6 * b.skill)) return { ...go(b, rich.o.x + rich.o.vx * 0.15, rich.o.z + rich.o.vz * 0.15), dash: lined(b, rich.o, 4.6) };
    if (b.load >= b.plan || (b.load && left < d / 5 + 1.2) || (b.load && d < 3)) return { ...go(b, h.x, h.z), dash: b.load < 3 && d > 6 }; const f = s.nearest(b, s.loose, (q) => q.age > 0.3); if (f && f.d < 5) return go(b, f.o.x, f.o.z); const a = b.id * 1.1; return go(b, Math.sin(a) * 1.5, Math.cos(a) * 1.5, 1);
  },
};

// ---------- out of the light
export const jail = {
  mini: true, name: 'Jailbirds', blurb: 'Collect the keys in the yard and stay out of the searchlights. Whoever is caught drops half and goes back to the cells.', keys: ['move', 'dash'], helps: ['speed', 'accel', 'turn', 'reach'], unit: 'keys',
  camera: { y: 27, z: 22, fov: 43 }, biome: 'concrete', style: 'inferno', time: 50, versus: false,
  init(s) { line(s, 2.6, -10.5, 0); s.birds.forEach((b) => { b.lit = 0; }); s.loot = []; s.ids = 0; s.lamps = [0, 1, 2, 3].map((i) => ({ x: 0, z: 0, r: i < 2 ? 2.7 : 2.3, on: i < 2, p: s.rng.range(0, 6.28), q: s.rng.range(0, 6.28), fx: s.rng.range(0.45, 0.7), fz: s.rng.range(0.55, 0.85) })); for (let i = 0; i < 9; i++) jail.drop(s); }, floor: () => 0, walls: (s, b) => inBox(b, 15.5, 11.5), feel: () => ({ jump: false }),
  drop(s) { s.loot.push({ id: s.ids++, x: s.rng.range(-14, 14), z: s.rng.range(-6.5, 10.5), gold: s.rng.chance(0.15) }); }, lamp(m, t) { return { x: Math.sin(t * m.fx + m.p) * 13, z: 2 + Math.sin(t * m.fz + m.q) * 8 }; },
  step(s, dt) {
    s.sweep = (s.sweep ?? 0) + dt * (1 + s.time * 0.012); s.lamps.forEach((m, i) => { if (i === 2 && s.time > 14) m.on = true; if (i === 3 && s.time > 28) m.on = true; Object.assign(m, jail.lamp(m, s.sweep)); });
    for (const b of s.birds) { const seen = b.safe <= 0 && b.z > -8.4 && s.lamps.some((m) => m.on && hyp(m.x - b.x, m.z - b.z) < m.r); b.lit = seen ? b.lit + dt : Math.max(0, b.lit - dt * 2); if (b.lit > 0.2 * b.S.steady ** 0.4) { const n = Math.ceil(b.score / 2); b.score -= n; b.lit = 0; s.mark('poof', b.x, 1.5, b.z, { color: '#ffffff', sound: 'whistle' }); s.spawnAt(b, ((s.birds.length - 1) / 2 - b.id) * 2.6, -10.5, 0); b.stun = 1 / b.S.steady; b.safe = 1.8; s.say(b, n ? `Caught! ${n} gone` : 'Caught!', '#ff7a7a'); s.tell(b, 'bump', { force: 1 }); }
      for (const f of s.loot) if (!f.dead && b.stun <= 0 && hyp(f.x - b.x, f.z - b.z) < 1.35 * b.S.reach) { f.dead = true; b.score += f.gold ? 3 : 1; s.tell(b, 'driftTier', { tier: f.gold ? 2 : 0 }); s.mark('yum', f.x, 1.4, f.z, { color: '#ffd21f' }); } }
    const gone = s.loot.filter((f) => f.dead).length; if (gone) { s.loot = s.loot.filter((f) => !f.dead); for (let i = 0; i < gone; i++) jail.drop(s); }
  },
  bot(s, b) {
    const see = 0.25 + 0.65 * b.skill, dark = (x, z, t) => { let c = 0; for (const m of s.lamps) if (m.on) { const q = jail.lamp(m, s.sweep + t), d = hyp(q.x - x, q.z - z); if (d < m.r + 1.7) c += (m.r + 1.9 - d) * 5; } return c; }; let best = null, bs = 1e9; for (const f of s.loot) { const d = hyp(f.x - b.x, f.z - b.z), c = d - (f.gold ? 5 : 0) + dark(f.x, f.z, d / 9) * see * 1.4 + bell(s.rng) * (1.1 - b.skill) * 2; if (c < bs) { bs = c; best = f; } }
    let w = best ? go(b, best.x, best.z) : {}, wc = 1e9; for (let k = 0; k < 9; k++) { const a = k < 8 ? (k / 8) * 6.283 : 0, x = k < 8 ? b.x + Math.sin(a) * 2.6 : b.x, z = k < 8 ? b.z + Math.cos(a) * 2.6 : b.z; if (Math.abs(x) > 15 || Math.abs(z) > 11) continue; const c = (best ? hyp(best.x - x, best.z - z) : 0) + (dark(x, z, 0.3) + dark(x, z, 0.12)) * see * 2.2; if (c < wc) { wc = c; w = k < 8 ? { wx: Math.sin(a), wz: Math.cos(a) } : { wx: 0, wz: 0 }; } }
    if (best && dark(b.x, b.z, 0.3) === 0 && dark(best.x, best.z, 0.3) === 0) w = go(b, best.x, best.z); return { ...w, dash: b.lit > 0.02 && s.rng.chance(b.skill * 0.6) };
  },
};
export const FEET = { redLight, nests, sink, path, bowl, walls, snow, herd, cargo, jail };
