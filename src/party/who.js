// Flamin-Who?: one of the birds is a fox in disguise, and everybody sits on the same couch looking at the same screen.
// How a shared screen keeps a secret: everybody first presses one of four arrows, and nobody else knows which. Then the screen shows a row of four
// arrows for every bird, two of them marked fox, two marked flock. Only you know which of yours counts.
// Rounds: work at the lamps, the lights go out and all birds look the same, the fox may put one bird in the sack, then everybody votes by walking to a name.
import { clamp } from '../core/math.js';
import { fake } from './fake.js';
import { bell, go, hit, inBox, line, mix } from './feet.js';

const hyp = Math.hypot, LAMPS = [[-10.5, 6.5], [0, 7.6], [10.5, 6.5], [-10.5, -5.5], [0, -6.8], [10.5, -5.5]], DARK = 5.5, GRAB = 2.3;
export const FOXY = '#ff8a2e', FLOCK = '#7ff5c0';
export const who = {
  /** Two games under one name: the Fibbing Parlor when somebody picks it, lamps and a fox in a party mix and on the board. */
  variant: (x) => (x?.parlor ? { ...fake, o: x.parlor } : who), mini: true, least: 4, joins: 3, name: 'Flamin-Who?', blurb: 'One of you is a fox in disguise. The flock lights all the lamps. When the lights go out, the fox grabs a bird. Then talk it over, and vote by walking to a name.', keys: ['secret', 'move', 'grab'], helps: ['speed', 'accel'], unit: '', hidden: true, mindful: true,
  camera: { y: 27, z: 23, fov: 43 }, biome: 'salt', style: 'space', time: 230,
  init(s) {
    line(s, 3.2, 0); s.stage = 'pick'; s.left = 11; s.fox = -1; s.lamps = LAMPS.map(([x, z]) => ({ x, z, full: 0 })); s.need = ((s.birds.length * 9 - 15) * (s.birds.length - 1)) / LAMPS.length;   // the fewer birds, the less there is to do
    s.nights = 0; s.out1 = -1; s.voted = -1; s.names = []; s.won = ''; s.sacks = [];
    s.birds.forEach((b) => { b.pick = -1; b.row = [0, 0, 0, 0]; b.sus = s.birds.map(() => 0); b.vote = -2; b.choice = -2; b.job = b.id % LAMPS.length; b.wait = s.rng.range(0.5, 4); b.was = false; });
  },
  floor: () => 0, walls: (s, b) => inBox(b, 14.5, 10.5), feel: (s) => ({ max: ['work', 'dark', 'vote'].includes(s.stage) ? 0.72 : 0, dash: false, jump: false }),
  alive: (s) => s.birds.filter((b) => !b.out), flock: (s) => who.alive(s).filter((b) => b.id !== s.fox),
  /** Who is the fox, and the four arrows of every bird. A player who pressed nothing cannot be it, because that player could not find out. */
  cast(s) {
    const L = s.birds.filter((b) => b.pick >= 0); s.fox = s.rng.pick(L.length ? L : s.birds).id;
    for (const b of s.birds) { const mine = b.pick < 0 ? 0 : b.pick, me = b.id === s.fox ? 1 : 0, rest = mix(s.rng, me ? [1, 0, 0] : [1, 1, 0]); b.row = [0, 1, 2, 3].map((k) => (k === mine ? me : rest.pop())); }
  },
  to(s, stage, left) { s.stage = stage; s.left = left; s.birds.forEach((b) => { b.vx = b.vz = 0; }); },
  dusk: (s) => (s.rng.range(11, 16)),
  step(s, dt) {
    s.left -= dt;
    if (s.stage === 'pick') { for (const b of s.birds) if (b.human < 0) { if (b.pick < 0 && (b.wait -= dt) <= 0) b.pick = s.rng.int(0, 3); } else for (const l of b.inp?.taps ?? []) { if (b.pick < 0) s.tell(b, 'click'); b.pick = l; } if (s.left <= 0 || (s.left < 8 && s.birds.every((b) => b.pick >= 0) && (s.left = Math.min(s.left, 1.2)) <= 0)) { who.cast(s); who.to(s, 'role', 10); } return; }
    if (s.stage === 'role') { if (s.left <= 0) { who.to(s, 'work', who.dusk(s)); s.mark('call', 0, 0, 0, { sound: 'whistle' }); } return; }
    if (s.stage === 'work') return who.work(s, dt);
    if (s.stage === 'dark') return who.night(s, dt);
    if (s.stage === 'found') { if (s.left <= 0) { if (who.beaten(s)) return; who.ballot(s); } return; }
    if (s.stage === 'vote') return who.count(s, dt);
    if (s.stage === 'verdict' && s.left <= 0) { if (s.voted === s.fox) return who.win(s, 'flock'); if (who.beaten(s)) return; who.to(s, 'work', who.dusk(s)); }
    if (s.stage === 'over' && s.left <= 0) s.stop = true;
  },
  work(s, dt) {
    for (const L of s.lamps) { L.busy = 0; if (L.full >= 1) continue; const at = who.alive(s).filter((b) => hyp(b.x - L.x, b.z - L.z) < 2.3), n = at.filter((b) => b.id !== s.fox).length; L.busy = n; L.full = Math.min(1, L.full + (n * dt) / s.need); if (L.full >= 1) { s.mark('ring', L.x, 3, L.z, { color: '#ffd21f', sound: 'bell' }); at.forEach((b) => s.tell(b, 'driftTier', { tier: 1 })); }
      if (at.length === 1 && !n && L.full < 1) for (const o of s.birds) if (o.id !== at[0].id) o.sus[at[0].id] += dt * 0.1 * o.skill; }   // somebody stands there and nothing happens
    if (s.lamps.every((L) => L.full >= 1)) return who.win(s, 'flock');
    if (s.left <= 0) { who.to(s, 'dark', DARK); s.nights++; s.out1 = -1; s.seen = s.birds.map((b) => ({ x: b.x, z: b.z }));   /* where everybody was when it was last light */ s.birds.forEach((b) => { b.wait = s.rng.range(0.9, 3.2 - b.skill); b.way = s.rng.range(0, 6.28); }); s.mark('dusk', 0, 0, 0, { sound: 'slam' }); }
  },
  night(s) {
    const f = s.birds[s.fox], press = f.human >= 0 ? !!(f.inp?.fire || f.inp?.dash || f.inp?.jump) : !!f.inp?.fire; if (press && !f.was && s.out1 < 0 && DARK - s.left > 0.5) { const q = s.nearest(f, who.flock(s)); if (q && q.d < GRAB) who.sack(s, q.o); } f.was = press;
    if (s.left > 0) return; if (s.out1 >= 0) { who.to(s, 'found', 3); s.mark('dawn', 0, 0, 0, { sound: 'whistle' }); } else { who.to(s, 'work', who.dusk(s)); s.calm = 2.5; }
  },
  /** Computer birds have only what the players have: where everybody stood before the lights went out, and a glimpse of shapes. */
  sack(s, v) { for (const o of who.alive(s)) if (o !== v) for (const q of who.alive(s)) if (q !== o && q !== v) { const w = s.seen[q.id], d = hyp(w.x - v.x, w.z - v.z), now = hyp(q.x - v.x, q.z - v.z); o.sus[q.id] += clamp(9 - d, 0, 9) * 0.16 * o.skill + (now < 3 ? 0.55 * o.skill : 0) + bell(s.rng) * 0.9; } v.out = true; v.outAt = s.time; s.out1 = v.id; s.sacks.push({ x: v.x, z: v.z, id: v.id }); s.mark('thump', v.x, 1, v.z, { sound: 'body' }); },
  ballot(s) {
    const L = who.alive(s), n = L.length + 1; s.names = [...L.map((b) => b.id), -1].map((id, i) => ({ id, x: ((n - 1) / 2 - i) * Math.min(6.4, 27 / n), z: 4.6, n: 0 })); who.to(s, 'vote', 18); s.voted = -2; s.set = 0;
    L.forEach((b, i) => { s.spawnAt(b, ((L.length - 1) / 2 - i) * 3.4, -1.5, 0); b.vote = -2; b.wait = s.rng.range(1.5, 6); const others = L.filter((o) => o !== b).sort((p, q) => b.sus[q.id] - b.sus[p.id]); if (b.id === s.fox) { const heat = (o) => L.reduce((a, w) => a + (w === b || w === o ? 0 : w.sus[o.id]), 0); b.choice = [...others].sort((p, q) => heat(q) - heat(p))[0]?.id ?? -1; } else b.choice = b.sus[others[0].id] > 1.1 ? others[0].id : s.rng.chance(0.5) ? -1 : others[0].id; });
  },
  count(s, dt) {
    const L = who.alive(s); for (const p of s.names) p.n = 0; for (const b of L) { const p = s.names.find((q) => hyp(q.x - b.x, q.z - b.z) < 2.1); b.vote = p ? p.id : -2; if (p) p.n++; } s.set = L.every((b) => b.vote > -2) ? (s.set ?? 0) + dt : 0; if (s.left > 0 && s.set < 3.5) return;
    const top = Math.max(...s.names.map((p) => p.n)), best = s.names.filter((p) => p.n === top); s.voted = top > 0 && best.length === 1 ? best[0].id : -1; if (s.voted >= 0) { const v = s.birds[s.voted]; v.out = true; v.outAt = s.time; s.mark('poof', v.x, 1.5, v.z, { color: v.id === s.fox ? FOXY : v.color, sound: v.id === s.fox ? 'bell' : 'slam' }); for (const b of s.birds) b.sus[v.id] = 0; } who.to(s, 'verdict', 4.2);
  },
  beaten(s) { if (who.flock(s).length > 1) return false; who.win(s, 'fox'); return true; },
  win(s, side) { s.won = side; s.birds.forEach((b) => { b.score = side === 'fox' ? (b.id === s.fox ? 3 : 0) : b.id === s.fox ? 0 : b.out ? 2 : 3; if (b.score) s.tell(b, 'driftTier', { tier: 2 }); }); who.to(s, 'over', 4.5); s.mark('ring', 0, 3, 0, { color: side === 'fox' ? FOXY : FLOCK }); },
  /** A bird in the sack still helps: every tap makes one lamp burn a little brighter. */
  dead(s, b, inp) { if (hit(b, inp, 'jump') && s.stage === 'work' && b.id !== s.fox) { const L = s.lamps.find((q) => q.full < 0.97); if (L) L.full += 0.0035; } },
  end(s) { if (!s.won) who.win(s, 'fox'); }, over: (s) => !!s.stop, worth: (s, b) => b.score, card: (s, b) => (b.out && !(s.stage === 'dark' && s.out1 === b.id) ? 'Out' : 'In'),
  sign(s) {
    const N = (i) => s.birds[i]?.name ?? ''; return { pick: ['Press a secret arrow', `Tell nobody. ${Math.ceil(Math.max(0, s.left))}`, '#ffd21f'], role: ['Find your own arrow', 'Only you know which one you pressed', '#ffd21f'], work: s.calm && s.left > 8 && s.nights ? ['Light the lamps', 'Stand next to one', FLOCK] : ['Light the lamps', s.left < 4 ? 'The lights are flickering…' : 'Stand next to one', FLOCK], dark: ['Lights out!', 'Fox: grab a bird with any button', FOXY], found: [`${N(s.out1)} is in the sack!`, 'Who was standing there?', '#ff7a7a'],
      vote: ['Who is the fox?', `Walk to a name. ${Math.ceil(Math.max(0, s.left))}`, '#ffd21f'], verdict: s.voted < 0 ? ['Nobody was sent out', 'No agreement', '#fff3d1'] : s.voted === s.fox ? [`${N(s.voted)} was the fox!`, '', FLOCK] : [`${N(s.voted)} was not the fox`, 'Oh dear', '#ff7a7a'], over: s.won === 'fox' ? [`The fox wins: ${N(s.fox)}!`, '', FOXY] : ['The flock wins!', `${N(s.fox)} was the fox`, FLOCK] }[s.stage];
  },
  /** Names and floor rings are off. */
  blind: (s) => s.stage === 'dark', final: (s) => (s.won === 'fox' ? `${s.birds[s.fox].name}, the fox, wins!` : 'The flock wins!'),
  badge: (s, b) => (s.stage === 'pick' ? (b.pick >= 0 ? 'Ready' : '…') : ''),
  notes: (s) => (s.stage === 'vote' ? s.names.map((p) => ({ x: p.x, y: 0.4, z: p.z + 2.6, text: p.id < 0 ? 'Nobody' : s.birds[p.id].name, more: p.n ? `${p.n}` : '', color: p.id < 0 ? '#fff3d1' : s.birds[p.id].color })) : []),
  bot(s, b) {
    if (s.stage === 'vote') { if (18 - s.left < b.wait) return {}; const p = s.names.find((q) => q.id === b.choice) ?? s.names.at(-1); return go(b, p.x + (b.id - 2.5) * 0.3, p.z - 0.6, 1); }
    if (s.stage === 'work') { let L = s.lamps[b.job]; if (!L || L.full >= 1 || (b.id === s.fox && !L.busy && s.rng.chance(0.2))) { const open = s.lamps.map((q, i) => [q, i]).filter(([q]) => q.full < 1); if (!open.length) return {}; if (b.id === s.fox) open.sort((p, q) => q[0].busy - p[0].busy); else open.sort((p, q) => hyp(p[0].x - b.x, p[0].z - b.z) + p[0].busy * 5 - hyp(q[0].x - b.x, q[0].z - b.z) - q[0].busy * 5); b.job = open[0][1]; L = open[0][0]; } const a = b.id * 1.05, x = L.x + Math.sin(a) * 1.5, z = L.z + Math.cos(a) * 1.5; return hyp(x - b.x, z - b.z) < 0.6 ? {} : go(b, x, z, 1); }
    if (s.stage === 'dark') { if (b.id === s.fox && s.out1 < 0 && DARK - s.left > b.wait) { const L = who.flock(s).map((o) => [o, hyp(o.x - b.x, o.z - b.z) - Math.min(4, (s.nearest(o, who.flock(s))?.d ?? 4)) * b.skill]).sort((p, q) => p[1] - q[1]); const o = L[0]?.[0]; if (o) return { ...go(b, o.x, o.z), fire: !b.was && hyp(o.x - b.x, o.z - b.z) < GRAB - 0.2 }; } b.way += bell(s.rng) * 0.9; return go(b, clamp(b.x + Math.sin(b.way) * 4, -12, 12), clamp(b.z + Math.cos(b.way) * 4, -8, 8)); }
    return {};
  },
};
