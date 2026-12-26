// The giant moments of a road: cannons onto cliff tops, plunges down waterfalls, loops, corkscrews, walls you ride along, seas that part. Only roads whose code names a lap length have them,
// so every older code keeps the road it always had. This file decides what goes where and what it does to a bird; src/render/moments draws it. Everything is flat to the physics:
// a loop or a wall is a straight or a bend that is only shown curled up (see curl), so it can never throw anybody off.
import { TAU, clamp, lerp, mod, smoothstep, wrapAngle } from '../core/math.js';
import { Math, sq } from '../core/steady.js';
import { findSeat } from './yeti.js';

/** Flights: how fast a bird crosses (metres a second) and how hard it falls. The same for everybody, so nobody can miss the far side. */
export const FLY = { v: 47, lo: 0.93, hi: 1.1, g: 14 };
/** What a lap can hold. home: the one world it belongs to, so that no two worlds share a giant. need: metres of calm road; bend: the tightest it may curve; room: how far away the rest of the road must stay.
 *  go: +1 takes the road up, -1 brings it down. wide: half the width of the road there. seat: something sits past its end and needs open ground. hilly: leaves the hills as they are. bare: draws its own road. */
export const MOMENTS = {
  beam: { home: 'salt', go: 1, fly: 1, need: 0, bend: 1 / 170, room: 74 }, ribbon: { home: 'salt', go: 0, need: 225, bend: 1 / 300, room: 62, wide: 9 },
  loop: { home: 'boardwalk', go: 0, need: 190, bend: 1 / 400, room: 78, wide: 8 }, twister: { home: 'boardwalk', go: 1, fly: 1, need: 0, bend: 1 / 170, room: 74 },
  leap: { home: 'volcano', go: 0, fly: 1, need: 0, bend: 1 / 170 }, wall: { home: 'concrete', go: 0, need: 130, bend: 1, turn: 1 / 75 }, topple: { home: 'concrete', go: 0, need: 130, bend: 1 / 90, room: 64, hilly: 1 },
  slide: { home: 'frozen', go: -1, need: 215, bend: 1 / 90 }, meteors: { home: 'fire', go: 0, need: 200, bend: 1 / 34, hilly: 1 }, cannon: { home: 'war', go: 1, fly: 1, need: 0, bend: 1 / 170 },
  falls: { home: 'temple', go: -1, fly: 1, need: 0, bend: 1 / 170 }, roulette: { home: 'casino', go: 0, need: 215, bend: 1 / 400, room: 86, wide: 9 }, pinball: { home: 'casino', go: 0, fly: 1, need: 0, bend: 1 / 170, room: 60 },
  isles: { home: 'clouds', go: 0, fly: 1, need: 0, bend: 1 / 200 }, hands: { home: 'swamp', go: 0, need: 185, bend: 1 / 60, room: 52, hilly: 1 }, overturn: { home: 'swamp', go: 0, need: 225, bend: 1 / 300, room: 60, wide: 9 },
  striders: { home: 'toys', go: 0, need: 150, bend: 1 / 60, room: 70, hilly: 1 }, corkscrew: { home: 'blossom', go: 0, need: 230, bend: 1 / 300, room: 66, wide: 9 }, parting: { home: 'sunken', go: 0, need: 190, bend: 1 / 45, hilly: 1 },
  orbit: { home: 'moon', go: 0, fly: 1, need: 0, bend: 1 / 170, room: 80 }, assemble: { home: 'moon', go: 0, need: 220, bend: 1 / 300, room: 60, wide: 9, bare: 1 },
  climb: { home: 'works', go: 1, need: 210, bend: 1 / 90 }, dive: { home: 'candy', go: -1, fly: 1, need: 0, bend: 1 / 170 },
  eruption: { home: 'volcano', go: 0, need: 165, bend: 1 / 300, room: 88 }, yeti: { home: 'frozen', go: 0, need: 255, bend: 1 / 300, seat: 1 }, phoenix: { home: 'fire', go: 0, need: 190, bend: 1 / 45, room: 34, hilly: 1 }, dam: { home: 'war', go: 0, need: 190, bend: 1 / 90, room: 80 },
  boulder: { home: 'temple', go: 0, need: 190, bend: 1 / 70, room: 36 }, rainbow: { home: 'clouds', go: 0, need: 230, bend: 1 / 300, room: 40, wide: 9 }, dominoes: { home: 'toys', go: 0, need: 175, bend: 1 / 90, room: 40 }, dragon: { home: 'blossom', go: 0, need: 190, bend: 1 / 60, room: 48, hilly: 1 },
  longneck: { home: 'dawn', go: 0, need: 235, bend: 1 / 300, room: 58, wide: 8.5 }, stampede: { home: 'dawn', go: 0, need: 190, bend: 1 / 60, room: 46, hilly: 1 },
  dandelion: { home: 'garden', go: 1, fly: 1, need: 0, bend: 1 / 170 }, bloom: { home: 'garden', go: 0, need: 190, bend: 1 / 70, room: 46, hilly: 1 },
  geode: { home: 'cavern', go: 0, need: 175, bend: 1 / 90, room: 58, hilly: 1 }, prismway: { home: 'cavern', go: 0, need: 230, bend: 1 / 300, room: 64, wide: 9 },
  carpet: { home: 'bazaar', go: 0, need: 230, bend: 1 / 300, room: 58, wide: 9 }, lamp: { home: 'bazaar', go: 0, need: 180, bend: 1 / 70, room: 56, hilly: 1 },
  tower: { home: 'metro', go: 0, need: 225, bend: 1 / 400, room: 60, wide: 9 }, zeppelin: { home: 'metro', go: 0, need: 195, bend: 1 / 90, room: 44, hilly: 1 },
  gulp: { home: 'sunken', go: 0, need: 170, bend: 1 / 250, room: 60, wide: 9 }, hammers: { home: 'works', go: 0, need: 185, bend: 1 / 90, room: 58 }, doughnuts: { home: 'candy', go: 0, need: 190, bend: 1 / 170, room: 54, wide: 9 },
};
/** The giants of a world. */
export const giantsOf = (biome) => Object.keys(MOMENTS).filter((k) => MOMENTS[k].home === biome);
const NAMES = {
  cannon: ['The Big Shot', 'Human Cannonball, Minus the Human', 'Fire in the Hole', 'The Neighbourhood Cannon', 'One-Way Ticket Up'], twister: ['The Uninvited Tornado', 'Auntie Em’s Elevator', 'The Great Hoover', 'Up the Spout'], climb: ['The Stairway to Seven', 'Cardiac Hill', 'The Long Way Up', 'Vertical Avenue'],
  falls: ['The Great Plunge', 'Niagara’s Big Sister', 'The Long Drink', 'Barrel Not Included', 'Thunder Lip'], dive: ['The High Board', 'The Stadium Floatie', 'Belly Flop Bluff', 'No Lifeguard on Duty'], slide: ['The Giant’s Bathtub', 'The Flume of Doom', 'Slip and Slide Mountain', 'Down the Hatch'],
  leap: ['The Leap of Faith', 'Mind the Gap', 'The Moonshot', 'Over the Top', 'Hang Time'], isles: ['The Stepping Stones', 'Hopscotch for Giants', 'The Loose Archipelago', 'Skip, Skip, Splash'], loop: ['The Full Flamingo', 'The Loop-de-Beak', 'All the Way Round', 'Hold On to Your Shrimp'],
  corkscrew: ['The Corkscrew', 'The Pasta Machine', 'Upside Downtown', 'The Tumble Dryer'], wall: ['The Wall of Death', 'Sideways Street', 'The Vertical Bend', 'Gravity Is a Suggestion'], parting: ['The Parted Sea', 'Whale Alley', 'After You', 'The Deep End, Both Sides'],
  striders: ['Giants Crossing', 'Do Not Feed the Giants', 'The Morning Walk', 'Watch Your Head'], topple: ['Timber!', 'The Leaning Tower', 'It Was Like That When We Got Here', 'Structural Concerns'], meteors: ['The Sky Is Falling', 'Shooting Gallery', 'Bad Weather', 'Rocks, Mostly'],
  beam: ['Take Me to Your Feeder', 'Room for One More', 'The Night Shuttle', 'They Only Want to Talk'], ribbon: ['The Neon Ribbon', 'The Long Wobble', 'Heat Haze', 'A Road With Ideas'],
  roulette: ['All on Pink', 'Round and Round She Goes', 'No More Bets', 'The House Edge'], pinball: ['Extra Ball', 'Tilt!', 'The Silver Bird', 'Multiball'],
  hands: ['A Round of Applause', 'The Neighbours Are Up', 'High Five', 'Give Us a Hand'], overturn: ['The Upside-Down Graveyard', 'Six Feet Over', 'The Other Side', 'Bats See It This Way'],
  eruption: ['Through the Middle of It', 'The Split Mountain', 'She’s Going to Blow', 'Mind Your Feathers'], yeti: ['The Abominable Flamingo', 'The Cold Shoulder', 'Big Pink’s Bigger Brother', 'Snowball’s Chance'], phoenix: ['The Firebird', 'Follow That Bird', 'Hot Wings', 'Rise and Shine'], dam: ['The Dam Goes', 'High Water', 'One Finger Won’t Do', 'The Burst Main'],
  boulder: ['The Rolling Stone', 'Do Not Look Up', 'Heads!', 'The Old Marble'], rainbow: ['Over the Rainbow', 'Seven Colours High', 'The Pot at the End', 'The Long Way to the Gold'], dominoes: ['The Domino Effect', 'Who Pushed It?', 'One Leads to Another', 'The Long Topple'], dragon: ['The River Dragon', 'The Long Neighbour', 'Tail Wind', 'Scales and Gates'],
  gulp: ['Down the Hatch, Out the Back', 'Swallowed Whole', 'The Belly Road', 'Say Aah'], hammers: ['Hammer Time', 'The Night Shift', 'Rush Hour at the Works', 'Clocking On'], doughnuts: ['A Baker’s Dozen', 'The Hole Thing', 'Glazed and Amazed', 'Through the Doughnuts'],
  longneck: ['Up the Tail and Down the Neck', 'She Has Not Noticed', 'The Long Way Over Lunch', 'Hold On to the Back'], stampede: ['The Great Migration', 'Everybody Out', 'Run With It', 'Late for the Ice Age'],
  dandelion: ['Make a Wish', 'One Good Puff', 'Gone to Seed', 'The Dandelion Clock'], bloom: ['Everything Opens at Once', 'The First Warm Morning', 'Good Morning, Flowers', 'The Quick Spring'],
  geode: ['Inside the Stone', 'The Heart of It', 'Cracked Open', 'The Purple Room'], prismway: ['The Bent Light', 'All the Colours in Order', 'The Bridge of Light', 'Through the Prism'],
  carpet: ['The Flying Carpet', 'Hold the Fringe', 'Best Quality, No Refunds', 'The Magic Rug'], lamp: ['The Lady of the Lamp', 'One Wish Left', 'She Has Been in There a While', 'As You Command'],
  tower: ['Straight Up the Front', 'Roof Access', 'The Fast Lift', 'One Hundred Floors, Both Ways'], zeppelin: ['The Queen of the Evening', 'Arrivals', 'The Silver Lady', 'Now Docking'],
  orbit: ['The Slingshot', 'Once Round the Planet', 'The Gravity Assist', 'A Small Step, Repeated'], assemble: ['Some Assembly Required', 'Under Construction', 'The Road Will Be With You Shortly', 'Trust the Engineers'],
};
/** One giant a lap, so that it stays special and the rest of the lap is racing. Only a lap of a minute and a half or more has room for a second. */
export const howMany = (sec) => (sec < 80 ? 1 : 2);

/** One flight that ends up metres higher and tops out over metres above the higher end. t: seconds in the air, gap: where the far side begins. */
export function flight(up, over) { const { g, v } = FLY, top = Math.max(0, up) + over, v0 = Math.sqrt(2 * g * top), t = (v0 + Math.sqrt(2 * g * (top - up))) / g; return { v0, t, gap: 0.9 * v * t, far: FLY.hi * v * t }; }

/** Seconds a decent bird needs for a lap: corner speeds, then as much braking and pulling away as fits between them. */
export function lapTime(kappa, ds) {
  const n = kappa.length, v = kappa.map((k) => Math.min(45, Math.sqrt(24.5 / Math.max(1e-4, Math.abs(k)))));
  for (let i = 2 * n - 1; i > 0; i--) v[(i - 1) % n] = Math.min(v[(i - 1) % n], Math.sqrt(sq(v[i % n]) + 2 * 15 * ds));
  for (let i = 0; i < 2 * n; i++) { const a = v[i % n]; v[(i + 1) % n] = Math.min(v[(i + 1) % n], Math.sqrt(a * a + 2 * Math.max(1.5, 13 - 0.24 * a) * ds)); }
  return v.reduce((s, x) => s + ds / x, 0) * 0.86;   // drifts, boosts and cut corners, measured in races
}

/** Cut the loop where it runs one way and where it runs exactly the other way, and pull the halves apart: two straights of the same length, and it still closes. */
export function stretch(p, D, rng, headings) {
  const n = p.length, psi = headings(p), bend = (i) => Math.abs(wrapAngle(psi[mod(i + 6, n)] - psi[mod(i - 6, n)])); let best = null, top = Infinity;
  for (let k = 0; k < 40; k++) {
    const i = rng.int(0, n - 1); let j = -1, off = 0.12; for (let m = Math.floor(n * 0.22); m < n * 0.78; m++) { const q = (i + m) % n, e = Math.abs(Math.abs(wrapAngle(psi[q] - psi[i])) - Math.PI); if (e < off) { off = e; j = q; } }
    if (j < 0) continue; const score = bend(i) + bend(j) + off * 2; if (score < top) { top = score; best = [i, j]; }
  }
  if (!best) return null; const [i, j] = best, dx = Math.sin(psi[i]) * D, dz = Math.cos(psi[i]) * D, m = Math.round(D / 4), out = [], line = (a, k) => { for (let q = 1; q < m; q++) out.push({ x: a.x + (dx * k * q) / m, z: a.z + (dz * k * q) / m }); };
  out.push(p[i]); line(p[i], 1); for (let q = i; q !== j; q = (q + 1) % n) out.push({ x: p[q].x + dx, z: p[q].z + dz }); const e = { x: p[j].x + dx, z: p[j].z + dz }; out.push(e); line(e, -1); for (let q = j; q !== i; q = (q + 1) % n) out.push(p[q]); return out;
}

/** Choose the start line and the moments of a lap. Positions are metres from index 0 of the loop as it comes in; turn is how far to rotate it. */
export function planMoments(rng, p, kappa, ds, sec, rally, biome) {
  const N = p.length, L = N * ds, at = (m) => Math.round(m / ds), K = kappa.map(Math.abs), out = [], taken = [];
  const worst = (s, a, b) => { let m = 0; for (let j = at(a); j <= at(b); j++) m = Math.max(m, K[mod(at(s) + j, N)]); return m; };
  const roomy = (s, len, gap) => { for (let q = 0; q <= len; q += 12) { const i = mod(at(s + q), N); for (let j = 0; j < N; j += 2) { const sep = Math.min(Math.abs(i - j), N - Math.abs(i - j)) * ds; if (sep > gap * 1.7 && sq(p[i].x - p[j].x) + sq(p[i].z - p[j].z) < gap * gap) return false; } } return true; };
  const over = (a, b) => taken.some(([c, d]) => [-L, 0, L].some((o) => a + o < d && b + o > c));
  let start = null; const line = () => { let best = null, top = Infinity; for (let i = 0; i < N; i += 4) { const s = i * ds; if (over(s - 85, s + 75)) continue; const k = worst(s, -75, 55) + rng.next() * 1e-4; if (k < top) { top = k; best = s; } } return top < 1 / 34 ? best : null; };
  const high = sec < 24 ? [30, 42] : sec < 36 ? [38, 56] : [48, 82], shape = (kind, H) => {
    const M = MOMENTS[kind], q = { kind, go: M.go, H: M.go * H };
    if (kind === 'isles') { const f = flight(0, 6), n = rng.int(2, 3), gap = f.gap, isle = f.far - f.gap + 34; q.hops = Array.from({ length: n }, (_, i) => ({ a: 24 + i * (gap + isle), b: 24 + i * (gap + isle) + gap, v0: f.v0 })); q.len = q.hops.at(-1).a + f.far + 6; }
    else if (M.fly) { const f = flight(q.H, M.go > 0 ? rng.range(9, 14) : M.go < 0 ? rng.range(0.8, 2.2) : rng.range(24, 40)); q.hops = [{ a: 22, b: 22 + f.gap, v0: f.v0 }]; q.len = 22 + f.far + 4; } else q.len = M.need * rng.range(1, 1.25);
    return q;
  };
  const put = (q) => {   // a place for it, or nothing
    const M = MOMENTS[q.kind], lo = rally ? start + 135 : 0, hi = rally ? start + L * 0.84 - 90 - q.len : L; let best = null, top = -Infinity; if (hi <= lo) return null;
    for (let k = 0; k < 90; k++) {
      const s = rng.range(lo, hi); if (over(s - 30, s + q.len + 34)) continue; let score = rng.next() * 0.3;
      if (M.turn) { let t = 0, a = 0; for (let j = 0; j < at(q.len); j++) { const k0 = kappa[mod(at(s) + j, N)]; t += k0 * ds; a += Math.abs(k0) * ds; } if (Math.abs(t) < 1 || Math.abs(t) < a * 0.93 || worst(s, 0, q.len) < M.turn) continue; score += Math.abs(t); q.side = Math.sign(t); }
      else { const w = worst(s, 0, q.len); if (w > M.bend) continue; score -= w * 60; if (worst(s, q.len, q.len + 45) > 1 / 40) continue; }
      if (score > top && (!M.room || roomy(s, q.len, M.room))) { const e = at(s + q.len), seat = M.seat ? findSeat(p, p[mod(e - at(40), N)], p[mod(e, N)]) : null; if (M.seat && !seat) continue; top = score; best = { s, side: q.side, seat }; }
    }
    return best && Object.assign(q, best.seat ? { seat: best.seat } : {}, { s0: best.s, side: best.side ?? (rng.chance(0.5) ? 1 : -1) });
  };
  const add = (q) => { out.push(q); taken.push([q.s0 - 30, q.s0 + q.len + 34]); };
  if (rally) { start = line(); if (start === null) return null; }
  const want = howMany(sec);
  // A world only ever shows its own. What fits less often is asked first a little more often. A second giant is well away from the first, and only one of them changes the height.
  const shy = (k) => (MOMENTS[k].room ? 0.15 : MOMENTS[k].seat ? 0.3 : 0), own = giantsOf(biome), deck = (own.length ? own : Object.keys(MOMENTS)).map((k) => [rng.next() - shy(k), k]).sort((a, b) => a[0] - b[0]).map(([, k]) => k), apart = L / 4;
  for (const kind of deck) { if (out.length >= want) break; if (MOMENTS[kind].go && out.some((q) => q.go)) continue; const q = put(shape(kind, rng.range(...high))); if (!q) continue; if (out.some((o) => { const d = mod(q.s0 - o.s0, L); return d < o.len + apart || L - d < q.len + apart; })) continue; add(q); }
  if (!rally) { start = line(); if (start === null) return null; }
  for (const q of out) { q.name = rng.pick(NAMES[q.kind]); q.s0 = Math.round(mod(q.s0 - start, L) / ds) * ds; q.s1 = q.s0 + q.len; for (const h of q.hops ?? []) { h.a = Math.round((q.s0 + h.a) / ds) * ds; h.b = Math.round((q.s0 + h.b) / ds) * ds; } }
  if (out.some((q) => q.s1 > L - 70)) return null; out.sort((a, b) => a.s0 - b.s0);
  return { list: out, turn: at(start) };
}

/** Level the ground under each moment, spreading the difference over the road between them, then lift everything between a way up and a way down. */
export function shapeRoad(y, list, ds, open = false) {
  const N = y.length, i = (s) => mod(Math.round(s / ds), N); if (!list.length) return y;
  const spans = list.filter((q) => !MOMENTS[q.kind].hilly).map((q) => [Math.floor((q.s0 - 12) / ds), Math.ceil((q.s1 + 24) / ds)]);
  if (spans.length) {
    const out = [...y], flat = spans.map(([a, b]) => { let s = 0; for (let j = a; j <= b; j++) s += y[mod(j, N)]; return s / (b - a + 1); });
    spans.forEach(([a, b], k) => { for (let j = a; j <= b; j++) out[mod(j, N)] = flat[k]; const [c0] = spans[(k + 1) % spans.length], c = c0 <= b ? c0 + N : c0, e0 = y[mod(b, N)] - flat[k], e1 = y[mod(c, N)] - flat[(k + 1) % spans.length]; for (let j = b + 1; j < c; j++) out[mod(j, N)] = y[mod(j, N)] - lerp(e0, e1, smoothstep(0, 1, (j - b) / (c - b))); });
    y = out; const m = Math.min(...y); y = y.map((v) => v - m + 6);
  }
  const steps = list.filter((q) => q.go), up = new Float64Array(N); if (!steps.length) return y;
  // Height gained so far, walking the lap from the first change; the start line may itself be up on the heights.
  let level = 0, low = 0; for (const q of steps) { level += q.H; low = Math.min(low, level); }
  for (let j = 0; j < N; j++) { const s = j * ds; let h = -low; for (const q of steps) h += q.hops ? (q.go > 0 ? (s >= q.hops[0].b ? q.H : 0) : s > q.hops[0].a ? q.H : 0) : q.H * smoothstep(q.s0 + 6, q.s1 - 6, s); up[j] = h; }
  // What a lap gains in one place it gives back little by little over all the road that is not a giant, so that it closes. A stage may end higher or lower than it began,
  // but the bit of road before its start, where the grid stands, belongs to the start.
  if (open) for (let j = Math.ceil(N - Math.min(125 / ds, N * 0.08)); j < N; j++) up[j] = up[0];
  if (Math.abs(level) > 1e-6 && !open) { const w = Array.from({ length: N }, (_, j) => list.reduce((m, q) => Math.min(m, Math.max(smoothstep(q.s0 - 12, q.s0 - 62, j * ds), smoothstep(q.s1 + 24, q.s1 + 74, j * ds))), 1)), sum = w.reduce((a, b) => a + b, 0); let done = 0; for (let j = 0; j < N; j++) { up[j] -= (level * done) / sum; done += w[j]; } }
  const floor = Math.min(0, ...up); return y.map((v, j) => v + up[j] - floor);
}

/** The flight a bird at s would be in, as [moment, hop], or null. */
export const overGap = (track, s) => { for (const q of track.moments ?? []) if (q.hops && s > q.s0 && s < q.s1) for (const h of q.hops) if (s > h.a && s < h.b) return h; return null; };
/** Stretches where the road is too steep to stay on by weight alone, and feet stick to it. */
export const sticky = (track, s) => { for (const q of track.moments ?? []) if ((q.kind === 'slide' || q.kind === 'climb') && s > q.s0 && s < q.s1) return true; return false; };

/** One step of the moments for a bird, right after it has moved: throw it off the lip, and tell it what is coming. */
export function touchMoments(r, track) {
  const list = track.moments; if (!list?.length) return;
  for (let i = 0; i < list.length; i++) {
    const q = list[i]; if (r.s < q.s0 - 70 || r.s > q.s1 + 5) continue;
    if (r.near !== i + 1) { r.near = i + 1; r.events.push({ type: 'moment', i, name: q.name, kind: q.kind }); }
    if (q.hops && !r.fly) for (const h of q.hops) if (r.s >= h.a && r.s < h.a + 8 && r.fwd > -1) return h;
    return null;
  }
  r.near = 0; return null;
}

// ---------- shown curled: where a point of the flat road really appears
const swing = (u) => u * u * (3 - 2 * u);
/** A loop: straight on, once round a circle that stands up, and straight on. The way in swings to one side and the way out to the other, so the road passes beside itself and never through itself. */
const LOOP = { R: 27, W: 17 };
/** Move a point { x, y, z } of the flat world that is near s to where it is shown. Returns the curl it is in, or null (and leaves the point alone). up gets the direction that is up there. */
export function curl(track, s, pt, up) {
  const q = curlAt(track, s); if (!q) return null;
  const c = track.sample(s), sn = Math.sin(c.psi), cs = Math.cos(c.psi), dx = pt.x - c.x, dz = pt.z - c.z, d = -dx * cs + dz * sn, f = dx * sn + dz * cs, h = pt.y - c.y, m = bend(q, clamp((s + f - q.s0) / (q.s1 - q.s0), 0, 1), d, h);
  pt.x += m[0] * -cs + m[2] * sn; pt.z += m[0] * sn + m[2] * cs; pt.y = c.y + m[1];
  if (up) { up.x = m[3] * -cs + m[5] * sn; up.y = m[4]; up.z = m[3] * sn + m[5] * cs; }
  return q;
}
export const curlAt = (track, s) => { for (const q of track.moments ?? []) if (CURLED.has(q.kind) && s > q.s0 && s < q.s1) return q; return null; };
/** Rides: where the middle of the road goes at u, as metres right, up and further forward than the flat road, and how far it rolls to the right. */
const hump = (u, a, b) => smoothstep(0, a, u) * smoothstep(1, b, u), inGap = (q, u) => { const h = q.hops[0]; return clamp((lerp(q.s0, q.s1, u) - h.a) / (h.b - h.a), 0, 1); };
/** Straight on, once round a circle to one side, and straight on, all at one pace. Gives metres right, metres forward and how far round it is. */
const lapOf = (u, len, R, side) => { const all = len + TAU * R, p = len / 2 / all, go = u < p ? u * all : u > 1 - p ? len - (1 - u) * all : len / 2, a = TAU * clamp((u - p) / (1 - 2 * p), 0, 1); return [side * R * (1 - Math.cos(a)), go + R * Math.sin(a) - u * len, a / TAU, p]; };
export const WHEEL = 34, ORBIT = 34, BOUNCE = [[0, 0], [0.2, 1], [0.5, -1], [0.8, 1], [1, 0]], AIM = 24;
const zigzag = (g) => { let i = 1; while (i < 4 && g > BOUNCE[i][0]) i++; const [a, x] = BOUNCE[i - 1], [b, y] = BOUNCE[i]; return lerp(x, y, clamp((g - a) / (b - a), 0, 1)); };
const RIDES = {
  rainbow: (q, u) => { const a = TAU * swing(u), e = hump(u, 0.46, 0.54); return [q.side * 8 * e * Math.sin(a), 42 * e, 0, -q.side * 0.12 * e * Math.sin(a)]; },
  ribbon: (q, u) => { const a = TAU * 1.5 * swing(u), e = hump(u, 0.3, 0.7); return [q.side * 20 * e * Math.sin(a), 30 * e + 5 * e * Math.sin(a * 2), 0, -q.side * 0.85 * e * Math.sin(a)]; },
  roulette: (q, u) => { const [x, z, a, p] = lapOf(u, q.s1 - q.s0, WHEEL, q.side), e = smoothstep(p * 0.55, p, u) * smoothstep(1 - p * 0.55, 1 - p, u); return [x, 20 * smoothstep(0.02, p, u) * (1 - smoothstep(0.16, 0.82, a)), z, -q.side * 0.5 * e]; },
  longneck: (q, u) => { const e = hump(u, 0.3, 0.66); return [q.side * 5 * e * Math.sin(u * TAU * 1.5), 27 * e + 5 * smoothstep(0.38, 0.5, u) * smoothstep(0.66, 0.54, u), 0, -q.side * 0.1 * e * Math.sin(u * TAU * 1.5)]; },
  prismway: (q, u) => { const e = hump(u, 0.3, 0.7), a = TAU * swing(u); return [q.side * 22 * e * Math.sin(a), 36 * e, 0, q.side * TAU * smoothstep(0.31, 0.69, u)]; },
  carpet: (q, u) => { const e = hump(u, 0.24, 0.76), a = TAU * 2 * swing(u); return [q.side * 13 * e * Math.sin(a), 25 * e + 4.5 * e * Math.sin(u * TAU * 3), 0, -q.side * 0.5 * e * Math.sin(a)]; },
  tower: (q, u) => [0, 62 * smoothstep(0.1, 0.36, u) * smoothstep(0.9, 0.64, u), 0, 0],
  overturn: (q, u) => [0, 34 * hump(u, 0.27, 0.73), 0, q.side * PI * (smoothstep(0.1, 0.36, u) + smoothstep(0.64, 0.9, u))],
  assemble: (q, u) => { const e = hump(u, 0.42, 0.58), a = TAU * swing(u); return [q.side * 13 * e * Math.sin(a), 32 * e, 0, -q.side * 0.4 * e * Math.sin(a)]; },
  beam: (q, u) => { const g = inGap(q, u), e = hump(g, 0.3, 0.7), a = TAU * swing(g); return [q.side * 9 * e * Math.sin(a), 0, 0, q.side * 0.55 * e * Math.sin(a * 1.5)]; },
  pinball: (q, u) => { const g = inGap(q, u); let x = 0; for (let k = -3; k <= 3; k++) x += zigzag(clamp(g + k * 0.016, 0, 1)) / 7; return [q.side * AIM * x * hump(g, 0.06, 0.94), 0, 0, q.side * 0.45 * x * hump(g, 0.1, 0.9)]; },
  orbit: (q, u) => { const h = q.hops[0], g = inGap(q, u), [x, z, , p] = lapOf(g, h.b - h.a, ORBIT, q.side); return [x, 0, z, q.side * 1.25 * smoothstep(p * 0.3, p * 1.3, g) * smoothstep(1 - p * 0.3, 1 - p * 1.3, g)]; },
};
const PI = Math.PI, CURLED = new Set(['loop', 'corkscrew', 'wall', 'twister', ...Object.keys(RIDES)]);
/** A ride at u: the road turns to face the way it goes, then rolls. A bird in the air keeps the height it flies at. */
function ride(q, u, d, h) {
  const F = RIDES[q.kind], a = Math.max(0, u - 1e-3), b = Math.min(1, u + 1e-3), [x, y, z, roll] = F(q, u), p = F(q, a), n = F(q, b), tx = n[0] - p[0], ty = n[1] - p[1], tz = n[2] - p[2] + (b - a) * (q.s1 - q.s0), w = Math.hypot(tx, tz) || 1, l = Math.hypot(w, ty), rx = tz / w, rz = -tx / w;
  const ux = (ty * rz) / l, uy = (tz * rx - tx * rz) / l, uz = (-ty * rx) / l, c = Math.cos(roll), s = Math.sin(roll), Ux = ux * c - rx * s, Uy = uy * c, Uz = uz * c - rz * s;   // up is forward x right
  if (q.hops) return [x + d * rx - d, h + y, z + d * rz, Ux, Uy, Uz]; return [x + d * (rx * c + ux * s) + h * Ux - d, y + d * uy * s + h * Uy, z + d * (rz * c + uz * s) + h * Uz, Ux, Uy, Uz];
}
/** At u along a curl, a point d right and h up: how far it moves right, its height, how far it moves forward, and which way is up there (right, up, forward). */
function bend(q, u, d, h) {
  if (RIDES[q.kind]) return ride(q, u, d, h);
  if (q.kind === 'corkscrew') { const a = q.side * TAU * swing(u), A = 19, c = Math.cos(a), s = Math.sin(a); return [d * c - (h - A) * s - d, A + d * s + (h - A) * c, 0, -s, c, 0]; }
  if (q.kind === 'wall') { const a = q.side * 1.12 * smoothstep(0, 0.3, u) * smoothstep(1, 0.7, u), c = Math.cos(a), s = Math.sin(a); return [d * c - h * s - d, d * s + h * c + Math.abs(s) * 16, 0, -s, c, 0]; }
  if (q.kind === 'twister') { const g = inGap(q, u), a = q.side * TAU * swing(g), R = 20 * smoothstep(0, 0.4, g) * smoothstep(1, 0.6, g), t = -q.side * 0.45 * smoothstep(0, 0.25, g) * smoothstep(1, 0.75, g); return [R * Math.sin(a), h, -R * Math.cos(a), -Math.sin(t), Math.cos(t), 0]; }
  const { R, W } = LOOP, len = q.s1 - q.s0, all = len + TAU * R, p = len / 2 / all, go = u < p ? u * all : u > 1 - p ? len - (1 - u) * all : len / 2, a = TAU * clamp((u - p) / (1 - 2 * p), 0, 1), c = Math.cos(a), s = Math.sin(a), x = -W * smoothstep(0, p * 0.94, u) * smoothstep(1, 1 - p * 0.94, u) * (1 - a / PI); return [q.side * x, R - (R - h) * c, go - u * len + (R - h) * s, 0, c, -s];
}
