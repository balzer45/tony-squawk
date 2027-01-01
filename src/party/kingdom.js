// Mingo Kingdom, the trivia board game: a walk round a park of thirty-six spaces, six subjects with a pin for each, and a castle in the middle for the last question.
// One bird at a time, no buzzer and no hurry. No drawing here: kingdomSet.js has the park, kingdomHUD.js the dice, the questions and the pins.
import { asked, rested, tallying } from './asked.js';
import { dealShow } from './castleShots.js';
import { cut } from './cut.js';
import { FILM } from './film.js';
import { wrapAngle } from '../core/math.js';
import { hit, mix } from './feet.js';
import { LEVELS, age, akin, echo } from './quizPool.js';
import { decksFor, getPack, isCustomSet, landsFor, spareFor } from './customPack.js';
import { about } from './quizAbout.js';
import { whatIs } from './quizTopics.js';

export { LEVELS };
export const SETS = { park: ['Disney parks only', 'Main Street to Tomorrowland, the ghosts, the secrets and the parks elsewhere'], all: ['Parks, films and songs', 'Cartoons, Pixar, songs, people, Disneyland and the other parks'] };
/** [name, note, pins to collect, does every space of a subject give its pin, rounds at most] */
export const TRIPS = { short: ['A quick visit', 'Any three pins, then the castle. Every space can give you a pin', 3, true, 14], normal: ['A day at the park', 'All six pins, then the castle. Every space can give you a pin', 6, true, 30], long: ['The grand tour', 'Only the six big dots and the castle give pins. Win all six, then the castle again to win', 6, false, 70], dash: ['A dash', 'One pin, then the castle', 1, true, 5] };
export const CLOCKS = { half: ['Half a minute', 'For quick beaks', 30], full: ['One minute', 'Time to talk it over', 60], none: ['No clock', 'Take as long as you like', 0] };
export const HANDS = { own: ['Everybody has their own', 'A phone, a controller or a side of the keyboard each'], pass: ['Pass the controller', 'One controller goes round'] };
const TRIES = 3, EVER = 1200;   // right answers in one turn; seconds that count as "no clock"

/** The park: 36 spaces round the edge, six paths of three to the castle, and the castle. kind: 'pin' (a big corner), 'land', 'again' or 'castle'. */
export const RING = 36, HUB = RING + 18, PLACES = (() => {
  const L = [], at = (r, a) => ({ x: Math.sin(a) * r, z: -Math.cos(a) * r }), turn = (i) => (i / RING) * Math.PI * 2;
  for (let i = 0; i < RING; i++) { const c = Math.floor(i / 6), k = i % 6; L.push({ id: i, ...at(17, turn(i)), kind: k === 0 ? 'pin' : k === 3 ? 'again' : 'land', land: k === 0 ? c : k === 3 ? -1 : (c + [0, 2, 4, 0, 3, 5][k]) % 6, next: [(i + 1) % RING, (i + RING - 1) % RING] }); }
  for (let c = 0; c < 6; c++) for (let k = 0; k < 3; k++) { const id = RING + c * 3 + k; L.push({ id, ...at(13.6 - k * 3.2, turn(c * 6)), kind: 'land', land: (c + 1 + k * 2) % 6, next: [k ? id - 1 : c * 6, k < 2 ? id + 1 : HUB] }); L[c * 6].next.push(...(k ? [] : [id])); }
  L.push({ id: HUB, x: 0, z: 0, kind: 'castle', land: -1, next: Array.from({ length: 6 }, (_, c) => RING + c * 3 + 2) }); return L;
})();
/** Every space that many steps away, never turning round on the way: Map of space -> the way there. home: stop at the castle on the way past. */
export function reach(from, steps, home = false) {
  const out = new Map(), walk = (at, was, way) => { if (way.length === steps || (home && at === HUB && way.length)) { if (!out.has(at)) out.set(at, way); return; } for (const n of PLACES[at].next) if (n !== was) walk(n, at, [...way, n]); }; walk(from, -1, []); return out;
}
const local = (b) => b.human >= 0 && b.human < 4, turnOf = (s) => s.birds[s.turn], secs = (t) => Math.max(2.2, 1.2 + t.length * 0.068);
const go = (s, stage, t) => { s.stage = stage; s.left = s.span = t; s.no++; }, host = (s, text, color = '#ffd21f') => { s.line = { text, color }; };
export const pinsOf = (b) => b.pins.filter(Boolean).length, ready = (s, b) => pinsOf(b) >= s.need;
/** What a space is called, on the screen and on a phone. */
export const nameOf = (s, id) => { const p = PLACES[id]; return p.kind === 'castle' ? 'The castle' : p.kind === 'again' ? 'Roll again' : landsFor(s.trip)[p.land][0]; };
export const colorOf = (s, id) => { const p = PLACES[id]; return p.kind === 'castle' ? '#ffd21f' : p.kind === 'again' ? '#fff3d1' : landsFor(s.trip)[p.land][1]; };
export const givesPin = (s, b, id) => { const p = PLACES[id]; return p.land >= 0 && !b.pins[p.land] && !ready(s, b) && (s.any || p.kind === 'pin'); };
/** Where a bird stands on its space, so that six fit on one. At the castle they stand in an arc before the gate, never behind it. */
export const spotOf = (s, b, id = b.at) => { const p = PLACES[id], n = s.birds.length, a = id === HUB ? Math.PI + (b.id - (n - 1) / 2) * Math.min(0.75, 2.9 / Math.max(1, n - 1)) : (b.id / n) * Math.PI * 2, r = id === HUB ? 4.6 : s.birds.length > 6 ? 0.88 : s.birds.length > 1 ? 0.62 : 0; return { x: p.x + Math.sin(a) * r, z: p.z + Math.cos(a) * r }; };
/** The board for a phone, drawn the way the big screen shows it: [x, y, color, size] for every space. */
const plans = {}, planOf = (s) => { const k = `${s.trip.set}:${landsFor(s.trip).map((l) => l[1]).join('')}`; return (plans[k] ??= PLACES.map((p) => [-Math.round(p.x * 10), -Math.round(p.z * 10), colorOf(s, p.id), p.kind === 'castle' ? 26 : p.kind === 'pin' ? 14 : 10])); };
const steps = (() => { const D = PLACES.map(() => Infinity); D[HUB] = 0; const Q = [HUB]; while (Q.length) { const i = Q.shift(); for (const n of PLACES[i].next) if (D[n] === Infinity) { D[n] = D[i] + 1; Q.push(n); } } return D; })();
/** How much a bird wants to stand on a space. */
const wish = (s, b, id) => { const p = PLACES[id]; if (ready(s, b)) return p.kind === 'castle' ? 100 : 20 - steps[id]; if (givesPin(s, b, id)) return p.kind === 'pin' ? 12 : 10; if (p.kind === 'again') return 6; if (p.kind === 'castle') return 9; return 2 - (s.any ? 0 : Math.min(...b.pins.map((h, c) => (h ? 9 : Math.min(Math.abs(c * 6 - id), RING - Math.abs(c * 6 - id)))).slice(0, 6)) * 0.2); };

const MANY = 100000;   // more than any subject has questions
/** Which question of a subject comes next: more pins, harder questions; the last one of all is as hard as they come. */
function choice(s, b, land, last, pins = pinsOf(b)) {
  const own = decksFor(s.trip)[land], L = subject(s, land), top = Math.max(...own.map((q) => q.hard)), low = Math.min(...own.map((q) => q.hard)), warm = s.trip.level === 'easy' ? 0.5 : 1.5, want = last ? top : low + ((top - low) * (pins + warm)) / (s.need + warm);   // only the friendly level begins with the very easiest
  /* Nothing comes twice in a game, and nothing much like what was asked before while there is anything else. A subject that has run dry takes what the other levels have about it, and then what is left of the others. */
  const used = new Set(s.used), all = L.map((x, i) => ({ x, id: land * MANY + i })), left = all.filter((o) => !used.has(o.id)), old = s.used.map((n) => entry(s, n).row), good = (A) => A.filter((o) => !old.some((r) => akin(r, o.x.row))), mine = good(left.filter((o) => o.id % MANY < own.length));
  const free = mine.length ? mine : [() => good(left), () => left, () => [0, 1, 2, 3, 4, 5].flatMap((l) => (l === land ? [] : subject(s, l).map((x, i) => ({ x, id: l * MANY + i })))).filter((o) => !used.has(o.id)), () => all].reduce((A, f) => (A.length ? A : f()), []);
  const best = Math.min(...free.map((o) => Math.abs(o.x.hard - want))); const near = (d) => free.filter((o) => Math.abs(o.x.hard - want) <= best + d), text = (o) => o.x.row[0];
  /* One that was never asked on this computer, the newest in the game first, if need be easier or harder; then one whose answer was heard with another question, and then those heard least often. */
  if (tallying() && !isCustomSet(s.trip.set)) for (const again of [false, true]) for (const [d, old] of [[0.6, 0], [1.6, 0], [0.6, 1], [1.6, 1], [0.6, 2], [1.6, 2], [2.6, 2], [9, 2]]) { const N = near(d).filter((o) => age(text(o)) <= old && !asked(text(o)) && (again || !echo(text(o)))); if (N.length) return N; } return rested(near(0.6), text);
}
const subject = (s, l) => [...decksFor(s.trip)[l], ...spareFor(s.trip)[l]], entry = (s, n) => { const l = Math.floor(n / MANY), own = decksFor(s.trip)[l], i = n % MANY; return own[i] ?? spareFor(s.trip)[l][i - own.length]; };
function draw(s, b, land, last) {
  const { x: { row: [q, a, wrong, page], cat, hard }, id } = s.rng.pick(choice(s, b, land, last)); s.used.push(id);
  const custom = isCustomSet(s.trip.set) || !!s.trip.pack, four = mix(s.rng, [a, ...wrong]); return { q, cat, sub: custom ? (page || '') : (about([q, a, wrong, page], cat) || whatIs(cat)), four, ok: four.indexOf(a), page: custom ? '' : page, land, hard, last, custom };
}
const knows = (b, q) => Math.min(0.95, 0.3 + b.skill * 0.68 - q.hard * (0.075 - b.skill * 0.035));

function begin(s, seen) {
  if (!seen && s.round === s.rounds - 1 && s.rounds > 3 && (s.turn + 1) % s.birds.length === s.first && cut(s, 'closing', 'begin')) return; s.turn = (s.turn + 1) % s.birds.length; if (s.turn === s.first && s.round++ >= s.rounds) { s.round = s.rounds; host(s, 'The park is closing. Most pins wins!'); go(s, 'won', 5); return; } const b = turnOf(s); s.tries = 0; s.q = null; s.opts = [];
  if (s.pass && local(b) && s.birds.filter(local).length > 1) { host(s, `Pass the controller to ${b.name}`); go(s, 'hand', 60); } else start(s);
}
const finale = (s) => ask(s, s.rng.int(0, 5), true), THEN = { final: finale, land: (s) => landOn(s), on: (s) => told(s, true), gate: (s) => cut(s, 'gate', 'on', { who: s.turn }) || told(s, true), begin: (s) => begin(s, true) };
/** The question that wins it all. The first time a bird gets this far, everybody watches. */
function last(s) { const b = turnOf(s), again = b.dared; b.dared = true; if (again || !cut(s, 'final', 'final', { who: b.id })) finale(s); }
function start(s) { const b = turnOf(s); if (b.at === HUB && ready(s, b)) { host(s, `${b.name} tries the castle again`, b.color); last(s); return; } host(s, `${b.name}, roll the die`, b.color); go(s, 'roll', b.human < 0 ? 0.9 : s.wait); }
function roll(s) { s.die = s.rng.int(1, 6); s.mark('call', 0, 0, 0, { sound: 'click' }); host(s, `${turnOf(s).name} rolls…`, turnOf(s).color); go(s, 'dice', 1.1); }
function rolled(s) {
  const b = turnOf(s); s.ways = [...reach(b.at, s.die, ready(s, b)).entries()].sort((p, q) => PLACES[q[0]].x - PLACES[p[0]].x || PLACES[p[0]].z - PLACES[q[0]].z); s.opts = s.ways.map(([id]) => id); const W = s.opts.map((id) => wish(s, b, id)); s.pick = W.indexOf(Math.max(...W));
  if (b.human < 0 && b.skill < 0.4 && s.rng.chance(0.3)) s.pick = s.rng.int(0, s.opts.length - 1); if (s.opts.length === 1) { walk(s); return; } host(s, `A ${s.die}! Where to, ${b.name}?`, b.color); go(s, 'go', b.human < 0 ? 1.1 : s.wait);
}
function walk(s) { const b = turnOf(s); s.way = [...s.ways[s.pick][1]]; host(s, `To ${nameOf(s, s.opts[s.pick])}`, colorOf(s, s.opts[s.pick])); go(s, 'walk', 20); b.from = b.at; }
function arrive(s) {
  const b = turnOf(s), pal = s.birds.find((o) => o !== b && o.at === b.at); Object.assign(b, { vx: 0, vz: 0, speed: 0 }); s.opts = [];
  /* One of thirty-one films at the castle, by chance: every time for the birds of the players, and for the others the first time and when it is for the kingdom. The film is dealt only once cut() has taken it, so that none is spent on a cut there is no room left for. */
  if (b.at === HUB && s.film && s.limit >= 1000 && (b.human >= 0 || !b.royal || ready(s, b))) { b.royal = true; if (cut(s, 'castle', 'land', { who: b.id })) { s.cut.n = dealShow(s); return; } } if (pal && b.at !== HUB && cut(s, 'meet', 'land', { who: b.id, pal: pal.id })) return; landOn(s);
}
function landOn(s) {
  const b = turnOf(s), p = PLACES[b.at];
  if (p.kind === 'again') { host(s, `${b.name} rolls again!`, b.color); go(s, 'roll', b.human < 0 ? 0.8 : s.wait); return; }
  if (p.kind === 'castle') { if (ready(s, b)) { last(s); return; } const want = [0, 1, 2, 3, 4, 5].filter((i) => !b.pins[i]); s.pick = s.rng.pick(want); host(s, `The castle! ${b.name} picks a subject`, b.color); go(s, 'subject', b.human < 0 ? 1.4 : s.wait); return; }
  ask(s, p.land, false);
}
/** Two birds that meet turn to each other. */
const facing = (s, o) => { const q = s.birds[o.id === s.cut.who ? s.cut.pal : s.cut.who]; return Math.atan2(q.x - o.x, q.z - o.z); };
function ask(s, land, last) {
  const b = turnOf(s), t = CLOCKS[s.trip.clock][2]; s.q = draw(s, b, land, last); s.q.pin = !last && !b.pins[land] && !ready(s, b) && (s.any || PLACES[b.at].kind !== 'land'); b.pick = -1; b.tried = false; b.wait = secs(s.q.q) * 0.75 + s.rng.range(0.8, 2);
  host(s, last ? `${b.name}, for the whole kingdom!` : s.q.pin ? `${b.name}, for a pin` : `A question for ${b.name}`, last ? '#ffd21f' : b.color); s.mark('call', 0, 0, 0, { sound: last ? 'whistle' : 'click' }); go(s, 'ask', b.human < 0 ? 40 : t ? secs(s.q.q) + t : EVER);
}
function given(s, b, i) {
  const q = s.q, right = i === q.ok; b.pick = i; b.tried = true; b.when = s.time; b.last = 0; s.tries++; b.asked++; if (right) b.right++;
  if (right && q.pin) { b.pins[q.land] = true; b.last = 1; b.got = q.land; } b.score = pinsOf(b);
  b[right ? 'gotQ' : 'missQ'] = (b[right ? 'gotQ' : 'missQ'] ?? 0) + 1; if (!right) { host(s, i < 0 ? `Time is up, ${b.name}` : `No, sorry, ${b.name}`, '#ff9a8a'); s.tell(b, 'bump', { force: 0.4 }); go(s, 'tell', 4.4); return; }
  s.tell(b, 'driftTier', { tier: q.pin || q.last ? 3 : 1 }); s.mark('ring', b.x, b.y + 1.5, b.z, { color: landsFor(s.trip)[q.land][1] });
  if (q.last) { s.winner = b.id; b.score = 99; host(s, `${b.name} wins the kingdom!`); s.mark('call', 0, 0, 0, { sound: 'whistle' }); go(s, 'won', 6); return; } host(s, b.last ? (ready(s, b) ? `${b.name} has the pins! Now to the castle` : `${b.name} gets the pin!`) : `${b.name} is right!`, '#7ff5c0'); go(s, 'tell', 3);
}
function told(s, seen) {
  const b = turnOf(s), n = pinsOf(b); if (!seen && b.last && b.pick === s.q.ok && (b.human >= 0 || ready(s, b) || n === 1 || n === Math.ceil(s.need / 2)) && cut(s, 'pin', ready(s, b) ? 'gate' : 'on', { who: b.id, n, of: s.need, what: landsFor(s.trip)[b.got][2] })) return;
  if (b.pick !== s.q.ok || s.tries >= TRIES) { begin(s); return; } s.q = null; host(s, `Right, so ${b.name} rolls again`, b.color); go(s, 'roll', b.human < 0 ? 0.9 : s.wait); }

/** What a camera must not go through or look through: [x, z, radius, height] of the castle and the scenes at the corners. */
const SOLIDS = [[0, 0, 3.4, 9.2], ...PLACES.filter((p) => p.kind === 'pin').map((p) => [p.x * 1.235, p.z * 1.235, 3, 6])];
/** The trees round the paths: [x, z, size, which]. */
export const TREES = Array.from({ length: 54 }, (_, i) => { const c = i % 6, j = Math.floor(i / 6), a = (c / 6) * Math.PI * 2 + Math.PI / 6 + ((j % 3) - 1) * (j < 3 ? 0.42 : j < 6 ? 0.2 : 0.28), r = j < 3 ? 20.8 : j < 6 ? 11.6 : 8.2; return j >= 6 && j % 3 !== 1 ? null : [Math.sin(a) * r, -Math.cos(a) * r, 0.8 + ((i * 7) % 5) * 0.1, i]; }).filter(Boolean);
export const kingdom = {
  solids: SOLIDS, leaves: TREES.map(([x, z, k]) => [x, z, 0.85 * k, 2.5 * k]), bars: [66, 78],
  name: 'Mingo Kingdom', blurb: 'The Disney parks as a board game. Walk round the park, answer for a pin in every land, then win it all at the castle. One bird at a time, with all the time you need.', keys: ['kingRoll', 'kingWay', 'quizAnswer'], helps: [], unit: 'pins', mindful: true, ghosts: true,
  camera: { y: 41, z: 28, fov: 42, at: -3.6 }, biome: 'boardwalk', style: 'popup', time: 21600, floor: () => 0, card: (s, b) => (s.winner === b.id ? 'The kingdom' : `${pinsOf(b)} pin${pinsOf(b) === 1 ? '' : 's'}`), worth: (s, b) => (s.winner === b.id ? 1000 : pinsOf(b) * 10 + b.right / (b.asked + 1)),
  init(s) {
    s.trip = { len: 'normal', set: 'park', level: 'hard', clock: 'full', how: 'own', ...s.trip }; const pack = s.trip.pack ?? getPack(s.trip.set); if (pack) s.trip.pack = pack; else if (s.trip.level === 'expert') s.trip.set = 'park';   // all the hard ones are about the parks
    const [, , need, any, rounds] = TRIPS[s.trip.len]; Object.assign(s, { need, any, rounds, pass: s.trip.how === 'pass' && !s.birds.some((b) => b.human > 3), used: [], no: 0, round: 1, q: null, opts: [], pick: 0, die: 1, way: [], ways: [], winner: -1, tries: 0, line: null, wait: s.trip.len === 'dash' ? 15 : 45 }); if (s.trip.len === 'dash') { s.limit = 140; s.trip.clock = 'half'; }   // inside a party nobody waits long
    s.birds.forEach((b) => { Object.assign(b, { at: HUB, pins: [false, false, false, false, false, false], pick: -1, tried: false, asked: 0, right: 0, last: 0, when: -9, got: -1, rep: 0, wait: 0 }); const p = spotOf(s, b); s.spawnAt(b, p.x, p.z); });
    s.first = s.rng.int(0, s.birds.length - 1); s.turn = (s.first + s.birds.length - 1) % s.birds.length; s.round = 0; host(s, 'Welcome to the park!'); go(s, 'hello', s.film ? FILM : 1.6);
  },
  /** Buttons. With one controller, whatever is pressed here belongs to whoever's turn it is. */
  own(s, b, inp) {
    if (inp.phone) { kingdom.phone(s, b, inp.phone); return; } if (b.human < 0) return; const ok = [hit(b, inp, 'jump'), hit(b, inp, 'dash'), hit(b, inp, 'fire')].some(Boolean), x = inp.dl ? -1 : inp.dr ? 1 : Math.abs(inp.mx) > 0.5 ? Math.sign(inp.mx) : 0, y = inp.du ? 1 : inp.dd ? -1 : Math.abs(inp.my) > 0.5 ? Math.sign(inp.my) : 0, pick = inp.ax > 0.02 ? Math.round(inp.ax * 20) - 1 : -1, a = { ok, x, y, tap: inp.taps?.[0] ?? -1, pick };
    if (s.pass && local(b)) { const T = turnOf(s); if (!local(T)) return; const A = (s.pad ??= { ok: false, x: 0, y: 0, tap: -1, pick: -1 }); A.ok ||= a.ok; A.x ||= a.x; A.y ||= a.y; if (A.tap < 0) A.tap = a.tap; if (A.pick < 0) A.pick = a.pick; if (s.birds.filter(local).at(-1) !== b) return; s.pad = null; kingdom.act(s, T, A); return; } kingdom.act(s, b, a);
  },
  act(s, b, a) {
    if (b.id !== s.turn) return; const since = s.span - s.left; if (since < 0.35) return; const any = a.ok || a.tap >= 0;
    if (s.stage === 'hand') { if (any) { s.tell(b, 'click'); start(s); } return; } if (s.stage === 'roll') { if (any) roll(s); return; }
    if (s.stage === 'go' || s.stage === 'subject') {
      const n = s.stage === 'go' ? s.opts.length : 6, moved = a.x || a.y;
      if (a.pick >= 0 && a.pick < n) {
        if (s.pick !== a.pick) { s.pick = a.pick; s.tell(b, 'click'); }
        if (a.ok) { s.tell(b, 'click'); if (s.stage === 'go') walk(s); else ask(s, s.pick, false); }
        return;
      }
      if (!moved) b.rep = 0; else if ((b.rep -= 1 / 60) <= 0) { b.rep = b.moving ? 0.16 : 0.34; s.pick = s.stage === 'go' ? kingdom.look(s, a.x, a.y) : a.y ? (s.pick + 3) % 6 : (Math.floor(s.pick / 3) * 3) + ((s.pick % 3) + a.x + 3) % 3; s.tell(b, 'click'); } b.moving = !!moved; if (a.ok && n) { s.tell(b, 'click'); if (s.stage === 'go') walk(s); else ask(s, s.pick, false); } return;
    }
    if (s.stage === 'ask' && a.tap >= 0 && a.tap < 4) given(s, b, a.tap);
  },
  /** The next space in that direction on the screen, where right is minus x and up is plus z. */
  look(s, x, y) { const c = PLACES[s.opts[s.pick]]; let best = s.pick, bs = Infinity; s.opts.forEach((id, i) => { if (i === s.pick) return; const p = PLACES[id], dx = -(p.x - c.x), dz = p.z - c.z, on = dx * x + dz * y, off = Math.abs(dx * y) + Math.abs(dz * x); if (on > 0.3 && on + off * 1.6 < bs) { bs = on + off * 1.6; best = i; } }); return best !== s.pick ? best : (s.pick + ((x || -y) > 0 ? 1 : s.opts.length - 1)) % s.opts.length; },
  phone(s, b, p) {
    if (p.n === b.heard) return; b.heard = p.n; if (p.k !== s.no || b.id !== s.turn) return; if (p.do === 'buzz') { if (s.stage === 'roll') roll(s); else if (s.stage === 'go') walk(s); return; }
    if (p.do === 'cell') { if (s.stage === 'go' && p.v < s.opts.length) { if (s.pick !== p.v) s.tell(b, 'click'); s.pick = p.v; } else if (s.stage === 'subject' && p.v < 6) { s.pick = p.v; ask(s, p.v, false); } return; } if (p.do === 'tap' && s.stage === 'ask' && p.v < 4) given(s, b, p.v);
  },
  /** What a phone shows to the bird that holds it. */
  view(s, b) {
    const st = s.stage, q = s.q, mine = b.id === s.turn, L = landsFor(s.trip), me = { k: s.no, st, name: b.name, color: b.color, say: s.line?.text ?? '', can: '', pins: L.map(([, c], i) => [c, b.pins[i]]) };
    if (s.phase === 'countdown') return { ...me, st: 'soon', say: 'Get ready!' }; if (s.phase === 'done') return { ...me, st: 'over', say: b.rank === 1 ? 'You win!' : `You finished number ${b.rank}` };
    if (mine && st === 'roll') return { ...me, can: 'roll', say: 'Your turn' }; if (mine && st === 'go') return { ...me, can: 'map', say: `A ${s.die}! Where to?`, plan: planOf(s), here: b.at, on: s.pick, list: s.ways.map(([id, way]) => [`${nameOf(s, id)}${givesPin(s, b, id) ? ', for a pin' : id === HUB ? (ready(s, b) ? ', to win it all' : ', for any pin') : ''}`, colorOf(s, id), way]) }; if (mine && st === 'subject') return { ...me, can: 'list', say: 'Pick a subject', list: L.map(([n, c], i) => [`${n}${b.pins[i] ? '' : ', for a pin'}`, c]) };
    if (q && ['ask', 'tell', 'won'].includes(st)) return { ...me, q: q.q, cat: q.cat, sub: q.sub, can: mine && st === 'ask' ? 'tap' : '', four: q.four, shut: [], free: s.span >= EVER, ...(mine && st === 'ask' ? { say: 'Your answer?' } : {}), ok: st === 'ask' ? -1 : q.ok, ...(st === 'ask' ? {} : { pick: turnOf(s).pick, hit: mine ? b.pick === q.ok : undefined }) }; return me;
  },
  step(s, dt) {
    s.left -= dt; const st = s.stage, out = s.left <= 0, b = turnOf(s);
    if (st === 'hello') { if (out) begin(s); } else if (st === 'hand') { if (out) start(s); } else if (st === 'roll') { if (out) roll(s); } else if (st === 'dice') { if (out) rolled(s); } else if (st === 'go') { if (out) walk(s); } else if (st === 'subject') { if (out) ask(s, s.pick, false); }
    else if (st === 'walk') {
      const to = s.way[0], p = s.way.length > 1 ? PLACES[to] : spotOf(s, b, to), dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), v = 8.5, was = b.stride;
      if (d < v * dt * 1.2) { b.x = p.x; b.z = p.z; b.at = to; s.way.shift(); s.mark('spat', b.x, 0.2, b.z, { color: colorOf(s, to) }); if (!s.way.length) arrive(s); } else { b.vx = (dx / d) * v; b.vz = (dz / d) * v; b.x += b.vx * dt; b.z += b.vz * dt; b.speed = v; b.stride += (v * dt) / 2.1; b.psi += wrapAngle(Math.atan2(dx, dz) - b.psi) * Math.min(1, 12 * dt); if (Math.floor(was) !== Math.floor(b.stride)) s.tell(b, 'step', { gear: 1, rpm: 0.4 }); }
    }
    else if (st === 'ask') { if (b.human < 0 && !s.hosting && s.span - s.left > b.wait) given(s, b, s.rng.chance(knows(b, s.q)) ? s.q.ok : s.rng.pick([0, 1, 2, 3].filter((i) => i !== s.q.ok))); else if (out) given(s, b, -1); }
    else if (st === 'tell') { if (out) told(s); } else if (st === 'cut') { if (out) THEN[s.cut.then](s); } else if (st === 'won' && out) s.stop = true;
    for (const o of s.birds) if (o !== b || s.stage !== 'walk') { o.psi += wrapAngle((st === 'cut' && s.cut.pal >= 0 && (o.id === s.cut.who || o.id === s.cut.pal) ? facing(s, o) : o.at === HUB && (st === 'hello' || st === 'won') ? Math.atan2(o.x, o.z) : Math.PI) - o.psi) * Math.min(1, 6 * dt); o.speed = 0; o.vx = o.vz = 0; }
  },
  over: (s) => !!s.stop, bot: () => ({}),
};
