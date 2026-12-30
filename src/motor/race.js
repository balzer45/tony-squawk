// A whole race: the grid, the start, flags, stages, pit stops, damage, penalties and the finish, for stock cars and for grand prix cars. No drawing here.
import { clamp, wrapAngle } from '../core/math.js';
import { GRAND, STOCK, venueOf } from './venues.js';
import { LONG, drive as party, startCheer } from './cheer.js';
import { packGround } from './feel.js';
import { easedBy, short, steward, unsafe } from './steward.js';
import { along, headingAt, locate, near0, place, surface, trackOf } from './track.js';
import { TIRES, drive, fit, newCar, wakeAt } from './physics.js';
import { callIn, firstPlan, linesOf, putOff, startPlan, stopDone, turnPlan } from './strategy.js';
import { DRIVING, carFor, caught, eased } from './cars.js';
import { envFor, wallsAt, rainOn, roadOf, wearIn } from './road.js';
import { planOf, steerTo } from './driver.js';
import { ADAPT, ASSISTS, FASTEST, awake, cleanAssists, skillFor, tideFor } from './level.js';
import { inGrip } from './hands.js';
import { VIEWS } from './garage.js';
import { TEAMS, crewOf, gridOf, makers, seatOf } from './crews.js';
import { makeRng as lots } from '../core/rng.js';
import { drama, startDrama, touched } from './drama.js';
import { GRAND_POINTS } from './points.js';
import { demote, fitted, pacedBy } from './factory.js';
import { bendOf, grandForm, lineUp, shaped, stockForm } from './form.js';

const STEP = 1 / 60, hyp = Math.hypot, round = (v, k = 100) => Math.round(v * k) / k;
export const STOCK_POINTS = (place) => (place === 1 ? 55 : place <= 36 ? Math.max(1, 37 - place) : 1), STAGE_POINTS = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1];
export { ASSISTS, GRAND_POINTS, cleanAssists };
/** The car of this race: as it is, or made easy. */
const specOf = (s, tune, S) => { const c = carFor(s.track.kind, s.track, tune, S); return s.feel === 'arcade' ? eased(c, S) : s.feel === 'sport' ? caught(c) : c; };
const REST = { throttle: 0, brake: 0, steer: 0 };
/** Laps for a share of the real distance. */
export const lapsFor = (kind, id, share) => (share >= 1 || typeof share !== 'number' ? venueOf(kind, id).laps : share > 0.0 ? Math.max(kind === 'grand' ? 5 : 8, Math.round(venueOf(kind, id).laps * share)) : 3);

/** One race among many, at a party: three laps, on a track that is over quickly. */
export const shortRace = (id, r) => (id === 'formula' ? { venue: r.pick(['spielberg', 'monza', 'montreal', 'zandvoort', 'interlagos'].filter((v) => GRAND[v])), laps: 3, field: 12 } : { venue: r.pick(['bristol', 'martinsville', 'dover', 'richmond', 'phoenix', 'daytona'].filter((v) => STOCK[v])), laps: 5, field: 14 });
/** The same as one round of a flamingo party: over in about two minutes, and only the flamingos of the board take part, as themselves. */
export const boardRace = (id, r) => ({ car: { same: true, grid: 'middle', ...(id === 'formula' ? { venue: 'spielberg', laps: 1 } : r.pick([{ venue: 'bristol', laps: 5 }, { venue: 'martinsville', laps: 4 }])) } });
export function motorGame(kind, info) {
  const grand = kind === 'grand', V0 = grand ? GRAND : STOCK, first = grand ? 'spielberg' : 'bristol';
  const G = {
    ...info, kind, motor: true, ghosts: true, free: true, crisp: true, camera: 'road', time: 1e6, least: 1, squad: 12,
    variant(x) { const o = { venue: first, laps: 3, field: 12, grid: 'middle', sky: 'dry', damage: 1, rules: true, feel: 'sport', drama: true, fast: null, adapt: 'off', form: 'real', ...x?.car }; if (!Object.hasOwn(DRIVING, o.feel)) o.feel = 'sport'; if (!Object.hasOwn(ADAPT, o.adapt)) o.adapt = 'off'; if (o.form !== 'even') o.form = 'real'; o.fast = Number.isFinite(o.fast) ? clamp(Math.round(o.fast), 0, FASTEST) : null; if (!V0[o.venue]) o.venue = first; o.field = clamp(o.field, 1, Math.min(grand ? 22 : 38, V0[o.venue].most ?? 99)); return { ...G, o, squad: o.same ? undefined : o.field, limit: 1e6 }; },
    floor: (s, x, z, b) => b?.y ?? 0, bot: () => REST, input: (p) => p,

    init(s) {
      const o = s.game.o ?? G.variant(s).o, T = (s.track = trackOf(kind, o.venue)), V = T.V; if (!s.game.o) s.game = { ...s.game, o };
      s.laps = o.laps; s.planned = o.laps; s.frac = Math.min(1, o.laps / V.laps); s.scale = Math.min(9, s.frac ** -0.7); s.wet = { dry: 0, damp: 0.3, rain: 0.75 }[o.sky] ?? 0; if (s.wet && T.oval) s.wet = 0; s.damage = o.damage; s.rules = o.rules !== false; s.feel = o.feel; s.adapt = ADAPT[o.adapt][2]; { const R = s.birds.filter((b) => b.human < 0), mean = R.reduce((q, b) => q + b.skill, 0) / Math.max(1, R.length); for (const b of R) b.skill = o.fast === null ? awake(b.skill) : clamp(skillFor(o.fast) + (b.skill - mean) * 0.5, 0.02, 1.06); } s.clock = 0; s.flag = 'grid'; s.lights = 0; s.lead = 0; s.pace = null; s.stage = 0; s.stages = []; s.note = null; s.fast = null; s.finishers = 0;
      if (!grand && s.rules && o.laps >= 12) { let at = 0; for (const n of V.stages) { at += Math.max(3, Math.round(n * s.frac)); if (at < o.laps - 3) s.stages.push(at); } }
      if (grand && s.rules && o.laps >= 5 && !s.wet) s.twoKinds = true;
      // Formula cars come in pairs: two to a constructor. A championship says who sits where (o.line), otherwise the players' garages do.
      let line = null; if (grand && !o.same) { const r = lots(`${s.seed ?? 'race'}/teams`), deck = TEAMS.map((_, i) => i); for (let i = deck.length - 1; i > 0; i--) { const j = r.int(0, i); [deck[i], deck[j]] = [deck[j], deck[i]]; } line = Array.isArray(o.line) && o.line.length === s.birds.length ? o.line : gridOf(Object.fromEntries(s.birds.filter((b) => b.human >= 0).map((b) => [b.id, b.cars?.grand?.team ?? null])), s.birds.length, deck); }
      // Who is good at what. The constructors and drivers differ as their models do this year, around the speed the difficulty asks for.
      const real = o.form !== 'even' && !o.same, among = real && !grand ? lineUp(V.type, lots(`${s.seed ?? 'race'}/entry`)) : null, year = Array.isArray(o.line), forms = s.birds.map(() => null);
      if (real) { let q = 0; s.birds.forEach((b, i) => { const own = b.human >= 0; forms[i] = grand ? grandForm(line[i][0], line[i][1], !own && !line[i][2]) : own ? null : stockForm(crewOf(kind, among[q++]).name, V.type); }); const day = lots(`${s.seed ?? 'race'}/day`), luck = (w) => ((day.next() + day.next() + day.next()) / 1.5 - 1) * w, cars = new Map(); for (const b of s.birds) { const F = forms[b.id]; if (!F) continue; const t = line?.[b.id][0]; if (grand && !cars.has(t)) cars.set(t, luck(0.06)); F.day = grand ? cars.get(t) + luck(0.06) : luck(0.11); /* a good or a bad weekend */ if (b.human < 0) b.skill += F.day; } if (!year) { const R = s.birds.filter((b) => b.human < 0), mid = R.reduce((a, b) => a + forms[b.id].skill, 0) / Math.max(1, R.length); for (const b of R) b.skill = clamp(b.skill + forms[b.id].skill - mid, 0.04, 1.06); } }
      let rival = 0; s.birds.forEach((b, i) => {
        const own = b.human >= 0 || !!o.same, K = b.cars?.[kind] ?? {}, crew = crewOf(kind, i); if (!own) { const c = line ? seatOf(line[i]) : crewOf(kind, grand ? i : among ? among[rival++] : rival++); Object.assign(crew, c); if (line?.[i][2]) crew.name = line[i][2]; if (Number.isInteger(line?.[i][3])) crew.no = line[i][3]; if (!b.tag) b.name = crew.name; }
        b.car = { no: own ? K.no ?? (grand ? [7, 8, 9, 13][i % 4] : [8, 88, 99, 13][i % 4]) : crew.no, a: own ? b.color : crew.a, b: own ? K.trim ?? '#ffffff' : crew.b, art: own ? K.art ?? 0 : crew.art ?? 0, by: own ? 'Team Squawk' : crew.by, team: line ? line[i][0] : grand ? i % 11 : i }; if (own && line) { const T = seatOf(line[i]); b.car.by = T.by; if (K.paint !== 'own') { b.car.a = T.a; b.car.b = T.b; } } if (own) b.color = b.car.a; else b.color = crew.a;
        const assists = cleanAssists(K.assists), dev = line && Array.isArray(o.dev) ? o.dev[i] : null, spec = own || !dev ? fitted(specOf(s, K.tune, b.S), dev) : fitted(specOf(s, K.tune, b.S), [0, 0, 5, dev[3], 0, 0]), F = forms[i], compound = grand ? (s.wet > 0.6 ? 'wet' : s.wet > 0.15 ? 'inter' : own ? K.tire ?? 'medium' : s.rng.pick(['soft', 'medium', 'medium', 'hard'])) : s.wet > 0.15 ? 'wets' : 'slick';
        if (F) shaped(spec, F, own); const c = newCar(spec, { tire: compound, fuel: grand ? clamp((o.laps * T.len) / 305000 + 0.06, 0.1, 1) : 1 }); fit(c, compound, undefined, grand ? 85 : 78);
        const sk = clamp(b.skill, 0.02, 1.06); b.mind = { t: 0, inp: {}, spec, c, form: own ? null : F, p: {}, env: { air: 1, down: 1, front: 0, side: 0, twist: 0 }, ctl: {}, assists, was: {}, pace: (grand ? 0.65 + 0.315 * sk ** 1.1 : 0.835 + 0.15 * sk ** 0.85) + s.rng.range(-0.006, 0.006), quick: dev?.[4] ?? 0, halt: line && o.halt?.[i] > 0 ? o.halt[i] * o.laps * T.len : 0, gas: own ? 1 : Math.min(1, grand ? 0.58 + 0.42 * sk ** 1.3 : 0.86 + 0.14 * sk), lane: null, laneT: 0, think: s.rng.range(0, 0.2), fault: 0, stuck: 0, prev: 0, warn: 0 };
        if (!own) b.mind.pace *= pacedBy(dev); b.dropped = line && s.rules ? o.drop?.[i] ?? 0 : 0;
        Object.assign(b, { run: 0, lap: -1, d: 0, at: 0, steerW: 0, rpm: spec.idle, gear: 1, thr: 0, brk: 0, lat: 0, lon: 0, skid: 0, wing: 0, store: 1, boosting: 0, over: false, pit: 0, pitReq: false, stops: 0, tire: compound, tires: [0, 0, 0, 0], heats: [80, 80, 80, 80], flat: [0, 0, 0, 0], fuel: 1, water: 88, dent: [0, 0, 0, 0, 0], bent: 0, under: 0, rub: 0, orange: false, off: false, dead: false, dnf: false, fin: 0, pen: 0, owed: 0, warns: 0, best: 0, last: 0, from: 0, gap: 0, points: 0, blue: false, kinds: [compound], row: 0, plan: grand ? { tire: s.wet > 0.6 ? 'wet' : s.wet > 0.15 ? 'inter' : compound === 'hard' ? 'medium' : 'hard', fix: true } : { tires: 4, fuel: 1, wedge: 0, fix: true }, job: null, auto: true, hold: 0, place: i + 1, camera: VIEWS[b.cars?.view]?.[2] ?? 0, held: {} });
      });
      // The grid. Qualifying is worked out for the computers and, unless the players drive for it, they start where the menu said.
      const people = s.birds.filter((b) => b.human >= 0), rest = s.birds.filter((b) => b.human < 0).sort((a, b) => b.mind.pace + 0 - a.mind.pace); rest.forEach((b, i) => { b.mind.q = i + s.rng.range(-3, 3) - 2.5 * (b.mind.form?.man.lap ?? 0); }); rest.sort((a, b) => a.mind.q - b.mind.q); const where = o.grid === 'front' ? 0 : o.grid === 'back' ? rest.length : Math.floor(rest.length / 2); s.order = [...rest.slice(0, where), ...people, ...rest.slice(where)].map((b) => b.id); s.order = dropped(s, s.order); s.order.forEach((id, i) => { s.birds[id].place = s.birds[id].from = i + 1; });
      s.stalls = {}; s.order.forEach((id, i) => { const b = s.birds[id]; b.stall = grand ? b.car.team : i % T.pit.count; });
      s.film = s.films === false ? 0.02 : 15; s.flag = 'film'; if (o.grid === 'quali' && people.length) { s.flag = 'film'; s.quali = true; } formGrid(s); s.time = -0.05; if (people.length) startDrama(s, o.drama !== false && !o.same);
    },
    own(s, b, inp) { b.mind.inp = inp; },
    step(s, dt) { advance(s, dt); drama(s, dt); },
    over: (s) => s.flag === 'over', end(s) { if (!s.cheered) settle(s); }, worth: (s, b) => 100 - b.place,
    sheet: (s) => sheetOf(s), card: (s, b) => (b.dnf && !b.fin ? 'Out' : `${b.points} points`), unit: 'points', helps: ['speed', 'accel', 'grip', 'stop'],
  };
  return G;
}

const dropped = (s, L) => (s.birds.some((b) => b.dropped) ? demote(L, Object.fromEntries(s.birds.map((b) => [b.id, b.dropped]))) : L);

// ---------- putting cars somewhere
function put(s, b, at, d, v = 0) {
  const T = s.track, M = b.mind, c = M.c, q = place(T, at, d); b.x = q.x; b.z = q.z; b.y = q.y; b.psi = q.h; c.vx = v; c.vy = c.r = c.steer = c.ax = c.ay = c.sx = c.sy = c.dx = c.dy = 0; for (const k of ['w0', 'w1', 'w2', 'w3']) c[k] = v / M.spec.radius; for (const k of ['a0', 'a1', 'a2', 'a3']) c[k] = 0; M.p.i = -1; locate(T, b.x, b.z, M.p); c.gear = 1; if (v > 5) { const R = M.spec; while (c.gear < R.gears.length && ((v / R.radius) * R.gears[c.gear - 1] * R.final * 30) / Math.PI > R.red * 0.72) c.gear++; } b.lap = Math.floor(at / T.len); b.run = at; M.prev = M.p.s; b.d = d; M.lane = null; M.stuck = 0; M.pitside = false;
}
const paceOf2 = (s) => (s.kind2 ? 50 : clamp(Math.sqrt(s.track.len) * 0.72, 17, 33)), rowGap = 9.4;
/** Where place i stands: a standing grid of its own for formula cars, rows of two behind the pace car for stock cars. */
export function slotOf(s, i, single = false) {
  const T = s.track, w = Math.min(T.hw[0], along(T, T.hw, -60)), grand = T.kind === 'grand'; if (grand) return [-9 - i * 8, ((i % 2 ? 1 : -1) * Math.sign(T.line[T.n - 3] || 1) * -1) * w * 0.46]; if (single) return [-i * 13, along(T, T.line, 0) * 0.3]; return [-Math.floor(i / 2) * rowGap, (i % 2 ? 1 : -1) * Math.min(2.6, w * 0.42)];
}
const rollFrom = (T) => -Math.min(T.len * 0.34, 330);
function formGrid(s) {
  const T = s.track, grand = T.kind === 'grand', lead = grand ? 0 : rollFrom(T); s.order.forEach((id, i) => { const b = s.birds[id], [a, d] = slotOf(s, i); put(s, b, lead + a, d, 0); b.auto = !grand; });
  if (!grand) s.pace = { at: lead + 26, v: 0, x: 0, y: 0, z: 0, psi: 0, on: true };
}
const people = (s) => s.birds.filter((b) => b.human >= 0);
const everyone = (s, text, color) => people(s).forEach((b) => s.say(b, text, color));

// ---------- one step of the race
function advance(s, dt) {
  const T = s.track, grand = T.kind === 'grand', A = s.birds; s.since = (s.since ?? 0) + dt;
  if (s.flag === 'film') { for (const b of A) b.events = b.events.filter((e) => e.type !== 'go'); s.film -= dt; const skip = people(s).filter((b) => b.mind.inp.jump || b.mind.inp.fire); if (s.film < 13.5 && skip.length) s.film = Math.min(s.film, 0); if (s.film <= 0) { s.film = 0; if (s.quali) startQuali(s); else planning(s); } publish(s, dt); return; }
  if (s.flag === 'cheer') { s.cheer += dt; for (const b of A) b.events = b.events.filter((e) => e.type === 'radio'); if ((s.cheer > 1.2 && people(s).some((b) => b.mind.inp.jump || b.mind.inp.fire)) || s.cheer >= LONG(T.kind)) { s.cheer = LONG(T.kind); s.flag = 'over'; } party(s); return; }
  if (s.flag === 'plan') { planStep(s, dt); publish(s, dt); return; }
  if (s.flag === 'quali') qualiStep(s, dt); else if (s.flag !== 'grid') s.clock += dt;
  if (s.flag === 'grid') gridStep(s, dt); if (s.pace) paceCar(s, dt); if (s.caution) cautionStep(s, dt);
  air(s); for (const b of A) if (!b.gone) driveOne(s, b, dt); touch(s); for (const b of A) if (!b.gone) lapsOf(s, b, dt); ranking(s); if (s.flag !== 'quali') referee(s, dt); else watch(s, dt); publish(s, dt);
}
/** Before the start: every player goes over the race with the crew. Several players do it at the same time, and nobody waits for ever. */
function planning(s) { const P = people(s).filter((b) => !b.dnf); if (!P.length) return ready(s); s.flag = 'plan'; s.t = 0; for (const b of P) { b.book = firstPlan(s, b, b.cars?.grand?.tire ?? 'medium'); b.mind.was.jump = b.mind.was.fire = true; } }
function planStep(s, dt) {
  s.t += dt; const P = people(s).filter((b) => b.book), kind = s.track.kind; for (const b of P) {
    const q = b.mind.inp, W = b.mind.was, B = b.book, key = !!q.keys, hit = (k, on) => { const h = !!on && !W[k]; W[k] = !!on; return h; }, st = Math.abs(q.steer ?? 0) > 0.6 && !q.wheel ? Math.sign(q.steer) : 0, down = hit('dd', q.dd || (key && (q.next || q.brake > 0.5))), up = hit('du', q.du || (key && q.throttle > 0.5)), left = hit('dl', q.dl || st < 0), right = hit('dr', q.dr || st > 0 || (key && q.sq)), yes = hit('jump', q.jump) | hit('fire', key && q.fire);
    if (yes) { B.ready = !B.ready; s.tell(b, 'click'); continue; } if (B.ready) continue; const n = linesOf(kind, B).length; if (up || down) { B.row = (B.row + (down ? 1 : n - 1)) % n; s.tell(b, 'click'); } if (left || right) { turnPlan(s, B, right ? 1 : -1); s.tell(b, 'click'); }
  }
  s.left3 = P.length > 1 ? Math.max(0, Math.ceil(90 - s.t)) : 0; if (P.every((b) => b.book.ready) || (P.length > 1 && s.t > 90)) { for (const b of P) { startPlan(s, b); b.mind.was.up = true; } ready(s); }
}
function ready(s) { const grand = s.track.kind === 'grand'; s.flag = 'grid'; s.t = 0; s.hold = 5 + s.rng.range(0.4, 2.8); s.lights = 0; s.since = 0; if (!grand) { rolling(s, true); } else people(s).forEach((b) => { b.auto = false; b.mind.c.gear = 0; b.gear = 0; }); }

/** How well a computer gets away: half the car, half the driver. */
const away = (b) => { const F = b.mind.form; return F ? ((F.car.start ?? F.man.start) + F.man.start) / 2 : 0; };
/** Five red lights, one a second, and then the wait. Move before they go out and it is a jump start. */
function gridStep(s, dt) {
  const grand = s.track.kind === 'grand'; if (!grand) return; s.t += dt; const n = Math.min(5, Math.floor(s.t)); if (n > s.lights) { s.lights = n; for (const b of people(s)) s.tell(b, 'light', { n }); }
  for (const b of s.birds) if (!b.jumped && b.mind.c.gear > 0 && b.mind.c.vx > 0.35) { b.jumped = true; if (s.rules) penalty(s, b, 10, 'Jump start'); }
  if (s.t >= s.hold) { s.lights = 0; s.flag = 'green'; s.greenAt = s.clock; s.since = 0; for (const b of s.birds) { b.mind.react = b.human >= 0 ? 0 : Math.max(0.1, s.rng.range(0.12, 0.42 - 0.2 * b.skill) - 0.09 * away(b)); s.tell(b, 'green'); } }
}

// ---------- qualifying: everybody alone on the road, one flying lap
function startQuali(s) { const T = s.track; s.flag = 'quali'; s.t = 0; for (const b of s.birds) { if (b.human < 0) { b.gone = true; const plan = planOf(b.mind.spec, T, { tire: b.tire, wet: s.wet, fuel: 0.2 }); b.lapQ = (plan.time * 1.055) / b.mind.pace ** 0.8 * s.rng.range(0.997, 1.006) * (1 - 0.003 * (b.mind.form?.man.lap ?? 0)); } else { b.lapQ = 0; put(s, b, -Math.min(420, T.len * 0.4) - b.id * 18, along(T, T.line, -300) * 0.6, T.oval ? 42 : 30); fit(b.mind.c, null, undefined, 88); b.auto = false; s.say(b, 'One flying lap. The clock starts at the line', '#ffd21f'); } } s.clock = 0; }
function qualiStep(s, dt) { s.clock += dt; const P = people(s); if (P.every((b) => b.lapQ > 0 || b.dead) || s.clock > 420) { s.t += dt; if (s.t > 3.2) { s.order = [...s.birds].sort((a, b) => (a.lapQ || 1e6) - (b.lapQ || 1e6)).map((b) => b.id); s.order = dropped(s, s.order); s.secs = [0, 0, 0]; s.order.forEach((id, i) => { const b = s.birds[id]; b.from = b.place = i + 1; b.gone = false; b.last = b.best = 0; const M = b.mind; M.c = Object.assign(newCar(M.spec, { tire: b.tire }), { fuel: M.c.fuel || M.spec.tank }); if (T0(s) !== 'grand') M.c.fuel = M.spec.tank; fit(M.c, null, undefined, 84); b.dead = false; b.off = false; s.say(b, `You start ${nth(i + 1)}`, '#7ff5c0'); }); s.quali = false; s.clock = 0; formGrid(s); planning(s); } } }
const T0 = (s) => s.track.kind; export const nth = (n) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;

// ---------- the pace car and rolling starts
function paceCar(s) { const T = s.track, P = s.pace, lead = s.birds[s.order.find((id) => !s.birds[id].gone && !s.birds[id].dnf)]; if (s.flag === 'grid' || s.caution?.step === 'form') { const pull = near0(T, P.at) > -150 && near0(T, P.at) < 0; P.v += clamp(paceOf2(s) + (pull ? 14 : 0) - P.v, -8 * STEP, 7 * STEP); } else if (s.flag === 'green') P.v = Math.min(60, P.v + 5 * STEP); P.at += P.v * STEP; const side = T.pit.side, away = s.flag === 'green' ? Math.min(1, s.since / 2) : 0, w = along(T, T.hw, P.at), q = place(T, P.at, away * side * (w - 1.5)); P.x = q.x; P.y = q.y; P.z = q.z; P.psi = q.h; if (s.flag === 'green' && s.since > 4) s.pace = null; void lead; }
/** Everyone lines up again behind the pace car: two by two for stock cars, one behind the other for formula cars. */
function rolling(s, first = false) {
  const T = s.track, grand = T.kind === 'grand', at = rollFrom(T), v = paceOf2(s) * 0.9;
  if (first) s.order.forEach((id, i) => { const b = s.birds[id], [a, d] = slotOf(s, i, grand); put(s, b, at + a, d, v); });
  else { const L = s.lead; s.order.forEach((id, i) => { const b = s.birds[id], [a, d] = slotOf(s, i, grand); if (grand) put(s, b, at - i * 13, along(T, T.line, at) * 0.5, v); else put(s, b, at + a, d, v); b.run = (L - (b.down ?? 0)) * T.len + (grand ? at - i * 13 : at + a); b.lap = Math.floor(b.run / T.len); }); }
  for (const b of s.birds) { b.auto = true; b.mind.post = s.order.indexOf(b.id); b.pit = 0; b.pitReq = false; b.mind.pitside = false; } s.pace = { at: at + 26, v: paceOf2(s), x: 0, y: 0, z: 0, psi: 0, on: true }; s.zone = s.rng.range(0.15, 0.85); s.toGo = 0;
}
/** Under the pace car: hold your place in the line. Returns true once the green flag has come out. */
function pacing(s, b, M) {
  const T = s.track, grand = T.kind === 'grand', lead = s.birds[s.order.find((id) => { const q = s.birds[id]; return !q.gone && !q.dnf; })], i = M.post ?? 0, [a, d] = slotOf(s, i, grand), v = s.pace?.v ?? paceOf2(s), aim = (s.pace?.at ?? 0) - 26 + (grand ? -i * 13 : a), run = near0(T, M.p.s), err = clamp(aim - run, -40, 40); steerTo(M.spec, T, M.c, b, M.p, { d: grand ? undefined : d, k: 1, cap: Math.max(0, v + clamp(err * 0.7, -7, 9)) }, planFor(s, b, M), M.ctl);
  if (b === lead) { const zone = grand ? 4 : -Math.min(120, T.len * 0.08); if (run > zone && run < 60) { const go = b.human >= 0 ? (M.inp.throttle > 0.5 || run > -4) : run > zone * (1 - s.zone) || run > -4; if (go) green(s); } } return M.ctl;
}
function green(s) { s.flag = 'green'; s.caution = null; s.since = 0; s.greenAt ??= s.clock; for (const b of s.birds) { b.auto = false; b.mind.react = b.human >= 0 ? 0 : Math.max(0, s.rng.range(0.02, 0.3 - 0.2 * b.skill) - 0.06 * away(b)); b.mind.lane = grandOf(s) ? null : slotOf(s, b.mind.post ?? 0)[1]; b.mind.laneT = grandOf(s) ? 0 : 3 + s.rng.range(0, 2.5); b.mind.dd = b.d; s.tell(b, 'green'); } everyone(s, s.overtime ? 'Overtime! Green, two laps to go' : 'Green flag', '#4fe07f'); }

/** Two cars side by side are drawn together. */
const E2 = (b, near, way) => { b.mind.env.side += way * near * 380; };
// ---------- the air: towing, dirty air, side drafting
function air(s) {
  const T = s.track, list = s.birds.filter((b) => !b.gone && b.mind.p.i >= 0).sort((a, b) => b.mind.p.s - a.mind.p.s), n = list.length; s.near = list;
  for (let q = 0; q < n; q++) {
    const b = list[q], M = b.mind, spec = M.spec, E = M.env; let tow = 0, dirty = 0, push = 0, side = 0; const vv = clamp((M.c.vx - 18) / 25, 0, 1);
    if (vv > 0) { for (let k = 1; k < n; k++) { const o = list[(q - k + n) % n]; let ds = o.mind.p.s - M.p.s; if (ds < 0) ds += T.len; const gap = ds - spec.long; if (gap > 130) break; if (o.pit) continue; const w = wakeAt(spec, gap, o.d - b.d); tow = Math.max(tow, w) + Math.min(tow, w) * 0.22; dirty = Math.max(dirty, w); if (ds < spec.long) side += Math.exp(-Math.abs(Math.abs(o.d - b.d) - 2.1) * 1.4) * (1 - ds / spec.long); }
      const o = list[(q + 1) % n]; let ds = M.p.s - o.mind.p.s; if (ds < 0) ds += T.len; if (n > 1 && ds - spec.long < 9) push = wakeAt(spec, ds - spec.long, o.d - b.d); }
    const bend = clamp(Math.abs(T.K[M.p.i]) * 400, 0, 1); E.air = 1 - vv * Math.min(0.55, tow * spec.draft + push * spec.push);
      void side; E.down = 1 - vv * dirty * spec.wake * (0.35 + 0.65 * bend); E.front = vv * dirty * (spec.kind === 'grand' ? 0.022 : 0.028) * bend; b.tow = round(vv * tow, 20);
      // Turbulence: behind a stock car the air comes in lumps, and the car shivers. Beside one, the nose that hangs back by a door piles air onto the other car's tail and slows it down.
      const lump = grandOf(s) ? 0.35 : 1, w = vv * dirty * lump, t = s.time * 7 + b.id * 2.4; E.twist = w * spec.inertia * 0.16 * (Math.sin(t) + 0.7 * Math.sin(t * 1.73 + 1)); E.side = w * spec.mass * 0.22 * Math.sin(t * 1.31 + 2); b.buff = round(w, 10); M.held = 0; M.loose = 0;
  }
  if (!grandOf(s)) for (let q = 0; q < n; q++) for (let k = 1; k < n; k++) {
    const b = list[q], o = list[(q - k + n) % n], L = b.mind.spec.long; let ds = o.mind.p.s - b.mind.p.s; if (ds < 0) ds += T.len; if (ds > L + 4 || k > 5) break; const gap = Math.abs(o.d - b.d), v = clamp((o.mind.c.vx - 25) / 30, 0, 1); if (o.pit || b.pit) continue;
    if (ds < L && ds > L * 0.18 && gap < 3.4) { const near = Math.exp(-Math.abs(gap - 2.05) * 1.6) * v; o.mind.held = Math.max(o.mind.held, near * (1 - Math.abs(ds / L - 0.5))); E2(b, near, Math.sign(o.d - b.d)); } else if (ds >= L && gap < 1.4) o.mind.loose = Math.max(o.mind.loose, v * (1 - (ds - L) / 4) * (1 - gap / 1.4));
  }
  for (const b of list) { const M = b.mind; if (M.held) M.env.air += 0.085 * M.held; if (M.loose) M.env.front -= 0.03 * M.loose; b.side = round(M.held ?? 0, 10); }
}

// ---------- one car
const planFor = (s, b, M) => { if (!M.plan || M.planTire !== b.tire) { M.planTire = b.tire; M.plan = planOf(specOf(s), s.track, { tire: b.tire, wet: Math.round(s.wet * 4) / 4, fuel: 0.35, grip: 1 }); } return M.plan; };
function driveOne(s, b, dt) {
  const T = s.track, M = b.mind, c = M.c, spec = M.spec, p = M.p, I = M.ctl, grand = spec.kind === 'grand', me = b.human >= 0, inp = me ? (M.calm > 0 ? ((M.calm -= dt), { ...M.inp, jump: false, sq: false, r1: false, circle: false }) : M.inp) : REST; locate(T, b.x, b.z, p); b.d = p.d; const v = hyp(c.vx, c.vy), at = near0(T, p.s), P = T.pit;
  Object.assign(I, { up: false, down: false, wing: false, boost: 0, limit: 0, tc: 1, abs: 1, esp: 0, wheel: false, auto: true }); if (me) panel(s, b, inp);
  const paced = s.flag === 'grid' && !grand || s.caution?.step === 'form', inPits = pits(s, b, M, at, v, dt); let mine = false;
  if (b.job) { I.thr = 0; I.brk = 1; I.steer = 0; } else if (b.dead || b.dnf) { steerTo(spec, T, c, b, p, { d: T.oval ? -along(T, T.hw, p.s) - 2.5 : Math.sign(p.d || 1) * (along(T, T.hw, p.s) + 1.5), cap: 0 }, planFor(s, b, M), I); I.thr = 0; I.brk = 0.35; }
  else if (inPits) void 0; else if (paced && b.auto) { pacing(s, b, M); } else if (s.caution && b.auto) steerTo(spec, T, c, b, p, { d: b.hold2, cap: s.caution.step === 'slow' ? Math.max(paceOf2(s), v - 9 * dt - 0.4) : paceOf2(s) }, planFor(s, b, M), I);
  else if (b.fin) steerTo(spec, T, c, b, p, { k: 0.72, cap: 45 }, planFor(s, b, M), I);
  else if (me && !s.self) { mine = true; hands(s, b, M, inp, v); } else if (s.flag === 'grid') { I.thr = grand && s.lights > 3 ? 0.2 : 0; I.brk = 1; I.steer = 0; } else rival(s, b, M, v, dt);
  if (!me && s.spots?.length && !b.pit && !b.auto) { const e = easedBy(s, b), cap = along(T, planFor(s, b, M).v, p.s) * e; if (e < 1 && v > cap) { I.thr = Math.min(I.thr, 0.1); if (v > cap + 5) I.brk = Math.max(I.brk, 0.2); } }
  if (s.vsc > 0 && !b.pit) { const cap = along(T, planFor(s, b, M).v, p.s) * 0.62; if (v > cap) { I.thr = Math.min(I.thr, 0.05); if (v > cap + 4) I.brk = Math.max(I.brk, 0.25); } }
  if (M.react > 0) { M.react -= dt; I.thr = 0; }
  if (s.flag === 'grid' && grand && !me) { I.brk = 1; I.thr = 0; } if (s.flag === 'grid' && c.gear < 1) I.brk = 1;
  // Wings that lie flat on the straights, the electric boost and the overtake allowance.
  if (grand) { const straight = T.flat ?? (T.flat = zonesOf(T)); const zone = straight[p.i] && !s.wet && s.flag === 'green' && v > 40; b.zone = !!zone; I.wing = zone && I.brk < 0.02 && (mine ? (M.assists.gears || inp.tri || M.wingOn) && I.thr > 0.2 : true); if (!mine) { I.boost = s.flag === 'green' ? (b.over ? 1.5 : M.push ? 1 : 0.72) : 0; if (b.over) M.overT = (M.overT ?? 0) + dt; } b.boosting = I.boost > 0.9 && c.store > 1000 && I.thr > 0.6 ? 1 : 0; }
  const road = roadOf(s); envFor(T, spec, b, p, M.env, s.wet, b.pit > 0, road); if (!b.pit) wearIn(road, T, p.s, p.d, dt, v, clamp((c.slip ?? 0) * 1.4, 0, 1), s.scale); if (b === s.birds[0] && s.wet && (s.poured = (s.poured ?? 0) + dt) > 2) { rainOn(road, s.wet, s.poured); s.poured = 0; } M.env.wear = s.scale * (T.V.abrasive ?? 1) * (T.V.concrete ? 0.9 : 1); M.env.thirst = grand ? 1 : s.scale; const drag = c.f0 + c.f1; void drag;
  if (me && mine && !inp.wheel && M.assists.steer !== 'off') I.esp = 1; if (spec.caught) { I.esp = 1.5; I.abs = 1; I.tc ||= 2; for (let i = 0; i < 4; i++) if (M.env.grip) M.env.grip[i] = Math.max(M.env.grip[i], 0.62); } if (spec.arcade) { I.esp = 2; if (I.tc) I.tc = 1; for (let i = 0; i < 4; i++) if (M.env.grip) M.env.grip[i] = Math.max(M.env.grip[i], 0.8); } c.bankNow = M.env.bank;
  if (b.job) { c.vx = c.vy = c.r = 0; c.w0 = c.w1 = c.w2 = c.w3 = 0; c.rpm = spec.idle * 1.4; for (let i = 0; i < 4; i++) c[`t${i}`] = Math.max(60, c[`t${i}`] - dt * 2); } else drive(spec, c, b, I, M.env, dt); if (!Number.isFinite(b.x + c.vx)) { put(s, b, b.run, 0, 10); }
  locate(T, b.x, b.z, p); walls(s, b, M); b.y = surface(T, p.s, p.d); b.d = p.d;
  // Rubber gives up: worn through, or cut on somebody's fender.
  for (let i = 0; i < 4; i++) if (c[`f${i}`] === 0 && c[`u${i}`] > 1.12 && s.rng.chance(dt * 0.12)) { c[`f${i}`] = 1; s.tell(b, 'puncture'); s.say(b, 'Tire down! Get to the pits', '#ff5c5c'); s.mark('pow', b.x, b.y + 0.3, b.z, { color: '#30303a' }); }
  if (c.shifted) { s.tell(b, 'gear', { n: c.shifted }); c.shifted = 0; }
  // Turned round, stuck or stopped where nobody should stop.
  const facing = Math.cos(b.psi - T.H[p.i]); if (!b.pit && !b.job && !b.dnf && s.flag !== 'grid' && s.flag !== 'film' && (v < 3 || (facing < 0 && v < 12))) M.stuck += dt; else M.stuck = Math.max(0, M.stuck - dt * 2); if (M.stuck > (me ? 4 : 2.6) && !b.dead) { const q = clamp(p.d, -along(T, T.hw, p.s) + 2, along(T, T.hw, p.s) - 2), run = b.run, lap = b.lap; put(s, b, p.s, q, 9); b.run = run; b.lap = lap; M.ghost = 2.5; s.tell(b, 'reset'); } if (M.ghost > 0) M.ghost -= dt;
  // A car nobody drives would creep round for ever: 45 seconds of racing without a touch and it is parked.
  if (me && !b.auto && !b.pit && !b.fin && !b.dnf && (s.flag === 'green' || s.flag === 'quali')) { M.idle = inp.throttle > 0.05 || inp.brake > 0.05 || Math.abs(inp.steer ?? 0) > 0.05 ? 0 : (M.idle ?? 0) + dt; if (M.idle > 45) { b.dnf = true; b.gone = true; s.say(b, 'Nobody is driving. The car is parked', '#ff5c5c'); } }
  if (M.halt && b.run > M.halt && !b.dead && !b.fin && !b.pit && s.flag === 'green') { M.halt = 0; b.dead = true; c.dead = true; s.say(b, 'Something broke in the engine', '#ff5c5c'); s.tell(b, 'puncture'); }
  if (b.dead && !b.dnf) { M.deadT = (M.deadT ?? 0) + dt; if (M.deadT > 5 || v < 0.5) { b.dnf = true; s.say(b, 'The car is done. You are out of the race', '#ff5c5c'); } } if (b.dnf) { M.outT = (M.outT ?? 0) + dt; if (M.outT > (short(s) ? 5 : 9) || s.caution?.step === 'stops') b.gone = true; }
}
/** Long straights, where the wings of a formula car may lie flat. */
export function zonesOf(T) { const n = T.n, on = new Uint8Array(n); let run = 0; for (let i = 0; i < n * 2; i++) { if (Math.abs(T.K[i % n]) < 1 / 650) run++; else { if (run * T.ds > 330) for (let k = 14; k < run - Math.ceil(30 / T.ds); k++) on[(i - run + k + n * 2) % n] = 1; run = 0; } } return on; }

/** What a person does with pedals, wheel, keys and buttons. */
function hands(s, b, M, q, v) {
  const I = M.ctl, A = M.assists, c = M.c, grand = M.spec.kind === 'grand', W = M.was; I.wheel = !!q.wheel; const keys = !!q.keys && !q.analog && !q.wheel && !q.mouse;
  let st = -(q.steer ?? 0); if (!I.wheel) { const near = 1 / (1 + (v / (grand ? 34 : 30)) ** 1.55), room = Math.max(near, (M.spec.slipA * 1.4 + Math.atan((M.spec.base * M.spec.mu * 9.81 * (1 + v * v * (grand ? 0.00055 : 0.0002))) / Math.max(60, v * v))) / M.spec.lock); if (keys) { M.keyed = (M.keyed ?? 0) + clamp(st - (M.keyed ?? 0), -(st ? 3.2 : 5.5) * STEP, (st ? 3.2 : 5.5) * STEP); st = M.keyed; } st *= Math.min(1, room); if (A.steer !== 'off' && v > 8) st += clamp(Math.atan2(c.vy, Math.max(4, c.vx)) * 0.75, -0.25, 0.25) / M.spec.lock; st = inGrip(M.spec, c, st * M.spec.lock, A.steer !== 'off' ? 0.98 : 1.4) / M.spec.lock; } st *= M.spec.rack ** 0.5;
  I.steer = clamp(st, -1, 1); I.thr = clamp(q.throttle ?? 0, 0, 1); I.brk = clamp(q.brake ?? 0, 0, 1); I.tc = { full: 1, half: 2, off: 0 }[A.tc]; I.abs = A.brakes ? 1 : 0; I.auto = A.gears; I.save = b.lean ? 0.8 : 1; if (b.lean) I.thr *= 0.93; if (keys && A.tc !== 'off' && v > 6) I.thr *= 1 - 0.35 * Math.min(1, Math.abs(st) * 1.2);
  const direct = q.wheel || q.mouse, up = direct ? q.gup : q.keys ? q.fire : q.jump, down = direct ? q.gdown : q.keys ? q.lookBack : q.sq; I.up = !!up && !W.up; I.down = !!down && !W.down; W.up = !!up; W.down = !!down;
  if (grand) { const push = !!q.circle; I.boost = push ? (b.over ? 1.5 : 1) : A.gears || true ? 0.72 : 0; if (q.tri && !W.tri) M.wingOn = !M.wingOn; W.tri = !!q.tri; if (I.brk > 0.05) M.wingOn = false; }
  if (A.stops !== 'off' || A.steer === 'strong') helping(s, b, M, v);
  // Reverse, for whoever is nose first in a barrier.
  if (v < 1.5 && I.brk > 0.6 && I.thr < 0.05 && s.flag !== 'grid') M.back = (M.back ?? 0) + STEP; else if (I.thr > 0.1 || v > 7) M.back = 0; if (M.back > 0.35) { I.brk = 0; I.thr = 0; c.vx = Math.max(-5, c.vx - 5 * STEP); for (const k of ['w0', 'w1', 'w2', 'w3']) c[k] = c.vx / M.spec.radius; I.auto = false; c.gear = 1; }
}
/** The car drives along: brakes for corners, and pulls toward the racing line. The player always wins on the wheel. */
function helping(s, b, M, v) {
  const I = M.ctl, A = M.assists, X = (M.help ??= {}); if (s.flag !== 'green' && s.flag !== 'quali') return; steerTo(M.spec, s.track, M.c, b, M.p, { d: A.steer === 'strong' ? undefined : M.p.d, k: A.stops === 'full' ? (M.spec.kind === 'grand' ? 0.82 : 0.91) : 1.02 }, planFor(s, b, M), X);
  if (A.stops !== 'off' && v > 9 && X.goal < v - 0.6) { const f = A.stops === 'full' ? 1 : 0.75; I.brk = Math.max(I.brk, Math.min(1, X.brk * f)); I.thr = Math.min(I.thr, Math.max(X.thr, 0.05)); }
  if (A.steer === 'strong' && v > 9) { const own = Math.min(1, Math.abs(I.steer) * M.spec.lock / (M.spec.slipA * 1.2)); I.steer = clamp(I.steer * (0.45 + 0.35 * own) + X.steer * (0.75 - 0.4 * own), -1, 1); }
}
/** The order the camera button goes through: behind, further behind, cockpit, sim rig, hood, trackside. */
const CAMS = [0, 1, 2, 5, 3, 4];
/** The crew panel: up and down choose a line, left and right change it. On the keyboard T is next line and R changes it. */
export const rowsOf = (kind) => (kind === 'grand' ? ['pit', 'tire', 'fix', 'mix', 'bias'] : ['pit', 'tires', 'fuel', 'wedge', 'fix', 'mix', 'bias']);
function panel(s, b, q) {
  const M = b.mind, W = M.was, R = rowsOf(M.spec.kind), hit = (k, on) => { const h = on && !W[k]; W[k] = on; return h; }, key = !!q.keys, down = hit('dd', !!q.dd || (key && !!q.next)), up = hit('du', !!q.du), left = hit('dl', !!q.dl), right = hit('dr', !!q.dr || (key && !!q.sq)); if (b.job) { W.pitb = !!q.r1; return; } if (hit('pitb', !!q.r1)) { b.pitReq = !b.pitReq; if (!b.pitReq) putOff(s, b); s.tell(b, 'click'); s.say(b, b.pitReq ? 'Box, box. Come in this lap' : 'Stay out', '#ffd21f'); }
  if (hit('cam', !!q.r3 || (key && !!q.view))) b.camera = CAMS[(CAMS.indexOf(b.camera) + 1) % CAMS.length]; b.back = !!q.l1; if (down || up) { b.row = (b.row + (down ? 1 : R.length - 1)) % R.length; b.shown = 5; s.tell(b, 'click'); }
  if (left || right) { if (!(b.shown > 0)) b.row = 1; /* with the list closed, left and right choose the next tires */ const d = right ? 1 : -1, k = R[b.row], P = b.plan, cyc = (list, now) => list[(list.indexOf(now) + d + list.length) % list.length]; b.shown = 5; s.tell(b, 'click'); if (k === 'pit') { b.pitReq = !b.pitReq; if (!b.pitReq) putOff(s, b); } else if (k === 'mix') b.lean = !b.lean; else if (k === 'tire') P.tire = cyc(['soft', 'medium', 'hard', 'inter', 'wet'], P.tire); else if (k === 'tires') P.tires = cyc([0, 2, 4], P.tires); else if (k === 'fuel') P.fuel = cyc([0, 0.5, 1], P.fuel); else if (k === 'wedge') P.wedge = clamp(P.wedge + d, -3, 3); else if (k === 'fix') P.fix = !P.fix; else if (k === 'bias') { b.bias = clamp((b.bias ?? 0) + d, -5, 5); M.spec.bias = clamp(M.spec.bias + d * 0.005, 0.45, 0.8); } } b.shown = Math.max(0, (b.shown ?? 0) - STEP);
}

// ---------- computer drivers in traffic
/** Rivals that adapt: how much this one hurries or waits, by its gap to the nearest player. It changes slowly, so nobody sees it happen. */
function tide(s, b, M, dt) {
  if (!s.adapt || s.flag !== 'green') return 0; let gap = null; for (const o of s.birds) { if (o.human < 0 || o.gone || o.dnf || o.fin || o.pit) continue; const g = (b.run - o.run) / Math.max(25, (s.track.len / Math.max(20, o.best || o.last || 80) + o.mind.c.vx) / 2); if (gap === null || Math.abs(g) < Math.abs(gap)) gap = g; }
  const want = gap === null || s.since < 5 ? 0 : tideFor(gap, s.adapt); M.tide = (M.tide ?? 0) + clamp(want - (M.tide ?? 0), -dt * 0.02, dt * 0.02); return M.tide;
}
function rival(s, b, M, v, dt) {
  const T = s.track, spec = M.spec, p = M.p, c = M.c, L = s.near, n = L.length, me = L.indexOf(b), hw = along(T, T.hw, p.s) - spec.wide / 2 - 0.25, line = along(T, T.line, p.s + v * 0.4), grand = spec.kind === 'grand', wide = spec.wide + (T.oval ? 0.8 : 0.7);
  const plan0 = planFor(s, b, M).v, soon = along(T, plan0, p.s + v * 1.5) < v - 3 || along(T, plan0, p.s + v * 0.7) < v - 2, early = s.since < 14, F = M.form, craft = F?.man.craft ?? 0; let ahead = null, gap = 1e9, cap, k = M.pace * (early && !T.oval ? 0.95 : 1) * (1 + tide(s, b, M, dt)); M.think -= dt; let lo = -hw, hi = hw;
  for (let q = 1; q < n; q++) { const o = L[(me - q + n) % n]; let ds = o.mind.p.s - p.s; if (ds < 0) ds += T.len; if (ds > 95) break; if (o.pit && !b.pit) continue; const g = ds - spec.long, side = o.d - b.d; if (g < 1.8) { if (Math.abs(side) > 1.2) { if (side > 0) hi = Math.min(hi, o.d - wide); else lo = Math.max(lo, o.d + wide); } } const meet = o.d + ((o.mind.dd ?? o.d) - o.d) * 0.6 - b.d; if (Math.min(Math.abs(side), g > 1 ? Math.abs(meet) : 99) < wide - 0.1 + (g > 4 && soon ? 0.7 : 0) && g < gap && g > -2.5) { gap = g; ahead = o; } }
  for (let q = 1; q < n; q++) { const o = L[(me + q) % n]; let ds = p.s - o.mind.p.s; if (ds < 0) ds += T.len; const vo = o.mind.c.vx; if (ds > spec.long + 16) break; if (ds > spec.long + 2 + Math.max(0, vo - v) * 1.3) continue; if (o.pit) continue; const side = o.d - b.d; if (Math.abs(side) > 1.2) { if (side > 0) hi = Math.min(hi, o.d - wide); else lo = Math.max(lo, o.d + wide); } }
  M.laneT -= dt; if (ahead) {
    const slowing = Math.max(0, -ahead.mind.c.ax - 2), va = Math.max(0, hyp(ahead.mind.c.vx, ahead.mind.c.vy) - slowing * (grand ? 0.16 : 0.12)), close = v - va, lapped = b.run - ahead.run > T.len * 0.6 || ahead.blue, slow = va < 12;
    if (M.think <= 0 && (!T.oval || s.since > 3)) { M.think = (0.12 + 0.2 * (1 - b.skill)) * (1 - 0.25 * craft) * (M.keen === ahead.id ? 0.5 : 1); const K = T.K[(p.i + Math.round((v * 1.6) / T.ds)) % T.n], keen = gap < (M.keen === ahead.id ? 9 : 5) + Math.max(0, close) * (slow ? 3.2 : 1.7) + (T.oval ? 5 : 0) + 1.2 * craft; if (keen && (close > -0.6 || lapped)) { const l = ahead.d - wide - 0.25, r = ahead.d + wide + 0.25, okL = l > lo + 0.1, okR = r < hi - 0.1; let side = 0; if (okL && okR) side = Math.abs(K) > 1 / 900 ? (K > 0 ? -1 : 1) : l - lo > hi - r ? -1 : 1; else side = okL ? -1 : okR ? 1 : 0; if (side && (T.oval || Math.abs(K) < 1 / 60 || slow)) { M.lane = side < 0 ? l : r; M.laneT = 1.1 + 0.9 * b.skill; } } }
    // Never drive into the car in front, except to push it along where that is how it is done.
    const push = T.V.type === 'super' && Math.abs(T.K[p.i]) < 1 / 500; if (gap < 40) { const room = gap - (push ? 0.5 : 1.1 + v * (soon || slowing > 3 ? (grand ? 0.105 : 0.06) + (early ? 0.05 : 0) : 0.022)); cap = va + room * (gap < 6 ? 1.3 : 0.75) + (M.lane !== null && Math.abs(M.lane - b.d) < 0.8 ? 4 : 0); if (slow && gap > 1) cap = Math.max(cap, 6); }
  }
  if (M.laneT <= 0) M.lane = null;
  // Blue flags: a car about to be lapped moves over and lifts a little.
  if (b.blue) { M.lane = clamp(line > 0 ? -hw * 0.75 : hw * 0.75, lo, hi); M.laneT = Math.max(M.laneT, 0.4); k *= grand ? 0.95 : 0.985; }
  let d = M.lane ?? line; if (lo > hi) d = (lo + hi) / 2; else d = clamp(d, lo, hi); M.dd = M.dd === undefined ? b.d : M.dd; const rate = (T.oval ? 3.2 : 4.2) * dt * clamp(v / 25, 0.4, 1.6); M.dd += clamp(d - M.dd, -rate, rate); if (Math.abs(M.dd - b.d) > 3.4) M.dd = b.d; const offline = Math.abs(M.dd - line); if (offline > 0.4 || lo > -hw || hi < hw) M.free = 0.5; else M.free = Math.max(0, (M.free ?? 0) - dt); const own = M.free > 0 ? M.dd : undefined, bend = Math.abs(T.bend?.[p.i] ?? 0); if (own !== undefined) { let near = 1; for (const q of [0.15, 0.7]) { const j = (p.i + Math.round((v * q) / T.ds)) % T.n, lane = Math.abs(T.K[j]) / (1 + T.K[j] * M.dd), ideal = Math.abs(T.bend?.[j] ?? 0); if (lane > 1 / 500) near = Math.min(near, Math.sqrt(Math.max(ideal, lane * 0.6) / lane)); } k *= clamp(near + 0.015, 0.84, 1); } if (own !== undefined && !T.oval) k *= 1 - clamp(offline * 0.012, 0, 0.09) * clamp(bend * 300, 0.25, 1);
  // Worn rubber, damage, and the odd mistake.
  const u = (c.u0 + c.u1 + c.u2 + c.u3) / 4, hurt = b.dent[0] * 0.14 + b.dent[1] * 0.06 + (b.dent[2] + b.dent[3]) * 0.03; if (F) { k *= 1 + bendOf(F, Math.max(Math.abs(T.K[p.i]), Math.abs(T.K[(p.i + Math.round(v / T.ds)) % T.n]))) * (T.oval ? 0 : 1) + 0.014 * s.wet * F.man.wet; } k *= 1 - 0.035 * u * (1 - 0.35 * (F?.man.tires ?? 0)) - hurt - 0.5 * Math.max(c.f0, c.f1, c.f2, c.f3) - (1 - M.env.down) * 0.16; if (M.fault > 0) { M.fault -= dt; k *= 1.05; } else if (s.flag === 'green' && s.since > 6 && s.rng.chance(dt * 0.0045 * (1 - 0.6 * Math.min(1, F?.man.calm ?? 0)) * (1.25 - b.skill) / Math.max(1, n / 14))) M.fault = 1.6;
  if (T.line2) void 0; steerTo(spec, T, c, b, p, { d: own, k, cap }, planFor(s, b, M), M.ctl); M.ctl.thr *= Math.min(1, M.gas * (1 + (M.tide ?? 0) * 2)); M.push = grand && ((ahead && gap < 14) || c.store > 3.2e6);
}

// ---------- pit road
/** Is this car on its way in, being served, or on its way out? Fills in the controls and returns true while the pit road has it. */
function pits(s, b, M, at, v, dt) {
  const T = s.track, P = T.pit, I = M.ctl, spec = M.spec, c = M.c, me = b.human >= 0, auto = !me || M.assists.pits || b.auto, sg = P.side;
  if (s.flag === 'grid' || s.flag === 'quali' || s.flag === 'film') return false; const inside = b.d * sg > P.split * sg - 0.2 && at > P.a - 8 && at < P.b + 8;
  if (!b.pit) { if (b.fin || b.dead) return false; const near = at > P.from - 55 && at < P.from + 26; if (inside && !b.pitReq) { b.pit = 1; b.pitReq = true; } else if (near && b.pitReq && (!s.rules || !s.shut || s.caution)) { b.pit = 1; if (auto) s.tell(b, 'pitin'); } else return false; b.sped = false; }
  if (b.job) { serve(s, b, M, dt); return true; }
  const box = P.boxes[b.stall], lane = P.lane, zone = at > P.a && at < P.b, busy = s.stalls[b.stall] !== undefined && s.stalls[b.stall] !== b.id && s.birds[s.stalls[b.stall]].job; if (at > P.to + 4 || (at < P.from - 80 && b.pit)) { b.pit = 0; b.pitReq = false; M.free = 0; M.dd = b.d; return false; }
  const goal = b.pit === 1 ? box - (busy ? 8 : 0) : 1e9, left = goal - at; let d = P.d(at + clamp(5 + v * 0.36, 6, 20)); if (b.pit === 1 && left < 17 && left > -6) d = lane + (P.stall - lane) * clamp((17 - left) / 9, 0, 1); if (b.pit === 2 && at < box + 9) d = P.stall + (lane - P.stall) * clamp((at - box) / 8, 0, 1);
  const lim = P.mps, before = P.a - at, dec = spec.kind === 'grand' ? 22 : 8.5; let cap = zone ? lim - 0.4 : before > 0 ? Math.sqrt(lim * lim + 2 * dec * Math.max(0, before - 6)) : at > P.b ? 200 : lim; if (b.pit === 1 && left > 0) cap = Math.min(cap, Math.sqrt(2 * (spec.kind === 'grand' ? 7 : 3.6) * Math.max(0, left - 0.9)) + 0.4); if (b.pit === 1 && left <= 0 && box - at > -3) cap = 0;
  if (!auto) { if (zone && s.rules && v > lim + 1.4 && !b.sped) { b.sped = true; if (spec.kind === 'grand') penalty(s, b, 5, 'Speeding on pit road'); else { b.owed = 1; s.say(b, 'Too fast on pit road: drive through', '#ff5c5c'); } } if (b.pit === 1 && !busy && Math.abs(left) < 2.4 && Math.abs(b.d - P.stall) < 1.6 && v < 0.8) startJob(s, b, M); return false; }
  steerTo(spec, T, c, b, M.p, { d, cap }, planFor(s, b, M), I); I.boost = 0; I.wing = false; if (v < cap - 0.5) I.brk = 0; if (zone && Math.abs(M.p.d - lane) < 6) I.limit = lim; if (cap === 0) { I.thr = 0; I.brk = 1; }
  if (b.pit === 1 && !busy && (b.owed && spec.kind !== 'grand' ? left < 0 : Math.abs(left) < 3.2 && v < 1.3)) { if (b.owed && spec.kind !== 'grand') { b.owed = 0; b.pit = 2; s.say(b, 'Penalty served', '#ffd21f'); } else startJob(s, b, M); } /* A teammate can take the stall after we pass the queue point. Only the actual box counts as missed. */ if (b.pit === 1 && box - at < -5) b.pit = 2; return true;
}
/** How long each piece of work takes. Everything happens at once; the slowest piece decides. */
function startJob(s, b, M) {
  const grand = M.spec.kind === 'grand', P = b.plan, r = s.rng, c = M.c, luck = r.chance(0.04) ? r.range(1.5, 4.5) : 0, hurt = c.dent.front + c.dent.rear + c.dent.left + c.dent.right; s.stalls[b.stall] = b.id; let t;
  let hold = 0, mash = false; if (grand) { t = r.range(2.05, 2.9) - 0.06 * (M.quick ?? 0) + luck; mash = b.human >= 0 && b.cars?.pit === 'mash'; if (P.fix && c.dent.front > 0.25) { t = Math.max(t, r.range(7.5, 10)); mash = false; b.noses = (b.noses ?? 0) + 1; } if (s.rules && b.owed) { hold = b.owed; t += hold; b.pen -= b.owed; b.owed = 0; } } else { const tires = P.tires === 4 ? r.range(9.2, 10.8) : P.tires === 2 ? r.range(5, 6.2) : 0, gas = P.fuel ? Math.max(0, P.fuel - c.fuel / M.spec.tank) * 11.5 + 1 : 0, fix = P.fix && hurt > 0.15 ? 5 + hurt * 7 : 0; t = Math.max(1.5, tires - 0.5 * (M.form?.crew ?? 0), gas, fix, P.wedge ? 6 : 0) + luck; }
  b.job = { t, all: t, slow: luck > 0, hold, wait: hold, up: 0, ...(mash ? { mash: true, done: 0, late: luck } : {}) }; M.was.taps = 15; b.pit = 2; b.stops++; M.c.vx = 0; s.tell(b, 'jack'); s.say(b, grand ? 'In the box' : 'Wrenches flying', '#7ff5c0');
}
function serve(s, b, M, dt) {
  const J = b.job, c = M.c, P = b.plan, grand = M.spec.kind === 'grand', was = J.t; if (J.mash) { if (!tapped(s, b, M, J, dt)) return; } J.up += dt; if (J.hold > 0) J.hold = Math.max(0, J.hold - dt); J.t -= dt; const beat = grand ? 0.5 : 1.1; if (Math.floor(was / beat) !== Math.floor(J.t / beat)) s.tell(b, 'gun'); if (J.t > 0) return; const L = [0, 1, 2, 3];
  if (grand) { fit(c, P.tire, L, 82); b.tire = P.tire; if (!b.kinds.includes(P.tire)) b.kinds.push(P.tire); if (P.fix) { c.dent.front = Math.min(c.dent.front, 0.02); } } else { if (P.tires) fit(c, null, P.tires === 4 ? L : [1, 3], 74); if (P.fuel) c.fuel = Math.max(c.fuel, P.fuel * M.spec.tank); if (P.fix) for (const k of ['front', 'rear', 'left', 'right', 'engine']) c.dent[k] *= 0.4; if (P.fix) c.dent.bent *= 0.2; if (P.wedge) { M.spec.bal += P.wedge * 0.004; P.wedge = 0; } }
  c.heat = Math.min(c.heat, 100); b.job = null; b.pit = 2; b.pitReq = false; delete s.stalls[b.stall]; s.tell(b, 'drop'); s.say(b, `Go, go, go! ${J.all.toFixed(1)} seconds`, '#4fe07f'); if (!b.human || b.human < 0) strategy(s, b, M); if (b.human >= 0) stopDone(b);
}
/** A pit stop by hand: every tap of the button is a turn of the wheel guns. A penalty is served first, with nobody touching the car, as the rules ask. Doing nothing takes 3.6 seconds, six taps a second are as good as the crew, and nobody is quicker than 1.85. Gives true when the car may go. */
function tapped(s, b, M, J, dt) {
  const q = M.inp, W = M.was, now = (q.jump ? 1 : 0) | ((q.keys ? q.fire : q.sq) ? 2 : 0) | (!q.keys && q.r1 ? 4 : 0) | (!q.keys && q.circle ? 8 : 0), new1 = now & ~(W.taps ?? 15); W.taps = now; J.up += dt; if (J.hold > 0) { J.hold = Math.max(0, J.hold - dt); return false; } J.on = (J.on ?? 0) + dt;
  const k = 1 + 0.025 * (M.quick ?? 0), was = J.done; let n = 0; for (let i = new1; i; i &= i - 1) n++; if (n && J.done < 1) { J.taps = (J.taps ?? 0) + n; s.tell(b, 'click'); } J.done = Math.min(1, J.done + k * (dt / 3.6 + n * 0.0246), J.on / 1.85); if (Math.floor(was * 4) !== Math.floor(J.done * 4)) s.tell(b, 'gun');
  if (J.done < 1) return false; if (J.late > 0) { J.late -= dt; return false; } J.all = J.up; J.up -= dt; J.t = 0; M.calm = 0.8; /* the last taps are not meant for the gears */ return true;
}
/** When will this computer driver stop? */
function strategy(s, b, M) { const grand = M.spec.kind === 'grand', left = s.laps - Math.max(0, b.lap); if (!grand) { b.stopAt = null; return; } if (b.kinds.length === 1 || !s.twoKinds) b.stopAt = b.stopAt ?? null; const list = left > 12 / Math.max(1, s.scale / 3) ? ['hard', 'medium'] : ['medium', 'soft']; b.plan.tire = s.wet > 0.6 ? 'wet' : s.wet > 0.15 ? 'inter' : list.find((t) => t !== b.tire) ?? 'hard'; }
function wantsPit(s, b, M) {
  const c = M.c, u = Math.max(c.u0, c.u1, c.u2, c.u3), left = s.laps - b.lap, flat = Math.max(c.f0, c.f1, c.f2, c.f3), burn = b.burn || (M.spec.tank * 0.03 * s.scale) / 2; if (left <= 1) return false; if (flat > 0.3 || (left > 3 && (c.dent.front > 0.5 || unsafe(M.spec.kind, c)))) return true; if (M.spec.kind !== 'grand') return c.fuel < burn * 1.6 && left > c.fuel / burn || (u > 0.92 && left > 6);
  if (s.twoKinds && b.kinds.length < 2) { b.stopAt ??= Math.max(1, Math.round(s.laps * ({ soft: 0.3, medium: 0.45, hard: 0.62 }[b.tire] ?? 0.4) + s.rng.range(-1, 1) * Math.max(0.6, s.laps * 0.06))); if (b.lap >= b.stopAt || left <= 2) return true; } return u > 0.88 && left > 3;
}

// ---------- contact
/** An impulse at a point. n points away from what was hit. Returns the change of speed along n. */
function strike(a, b, nx, nz, px, pz, bounce, rub, o = null, ob = null) {
  const A = a.c, sa = Math.sin(b.psi), ca = Math.cos(b.psi), ax = px - b.x, az = pz - b.z, af = ax * sa + az * ca, al = ax * ca - az * sa, vx = sa * (A.vx - A.r * al) + ca * (A.vy + A.r * af), vz = ca * (A.vx - A.r * al) - sa * (A.vy + A.r * af), ma = a.spec.mass + 90, Ia = a.spec.inertia; let ux = vx, uz = vz, B, sb, cb, bf, bl, mb, Ib;
  if (o) { B = o.c; sb = Math.sin(ob.psi); cb = Math.cos(ob.psi); const bx = px - ob.x, bz = pz - ob.z; bf = bx * sb + bz * cb; bl = bx * cb - bz * sb; ux -= sb * (B.vx - B.r * bl) + cb * (B.vy + B.r * bf); uz -= cb * (B.vx - B.r * bl) - sb * (B.vy + B.r * bf); mb = o.spec.mass + 90; Ib = o.spec.inertia; }
  const un = ux * nx + uz * nz; if (un >= 0) return 0; const cr = (x, z, f, l, s, c) => f * (x * c - z * s) - l * (x * s + z * c), can = cr(nx, nz, af, al, sa, ca), cbn = o ? cr(nx, nz, bf, bl, sb, cb) : 0, j = (-(1 + bounce) * un) / (1 / ma + can * can / Ia + (o ? 1 / mb + (cbn * cbn) / Ib : 0)), tx = -nz, tz = nx, ut = ux * tx + uz * tz, cat = cr(tx, tz, af, al, sa, ca), cbt = o ? cr(tx, tz, bf, bl, sb, cb) : 0, jt = clamp(-ut / (1 / ma + cat * cat / Ia + (o ? 1 / mb + (cbt * cbt) / Ib : 0)), -rub * j, rub * j), Jx = nx * j + tx * jt, Jz = nz * j + tz * jt;
  A.vx += (Jx * sa + Jz * ca) / ma; A.vy += (Jx * ca - Jz * sa) / ma; A.r += (can * j + cat * jt) / Ia; if (o) { B.vx -= (Jx * sb + Jz * cb) / mb; B.vy -= (Jx * cb - Jz * sb) / mb; B.r -= (cbn * j + cbt * jt) / Ib; } return j / ma;
}
/** What a blow does to a car, by where it lands. */
function wound(s, b, M, dv, px, pz) {
  const grand = M.spec.kind === 'grand', D = M.c.dent, x = px - b.x, z = pz - b.z, f = x * Math.sin(b.psi) + z * Math.cos(b.psi), l = x * Math.cos(b.psi) - z * Math.sin(b.psi), hard = Math.max(0, dv - (grand ? 1.1 : 1.6)), hurt = (hard / (grand ? 9 : 17)) ** 1.35 * s.damage, front = f > M.spec.long * 0.28, rear = f < -M.spec.long * 0.28; if (dv > 0.5) { s.tell(b, 'crash', { force: clamp(dv / 14, 0.05, 1), side: front || rear ? round(clamp((l / M.spec.wide) * 1.2, -1, 1), 10) : Math.sign(l) }); } if (hurt <= 0.004) return;
  const add = (k, v) => { D[k] = Math.min(1, D[k] + v); }; if (front) { add('front', hurt * (grand ? 1.5 : 1)); if (hurt > 0.35) add('engine', (hurt - 0.35) * (grand ? 1.3 : 0.95)); } else if (rear) add('rear', hurt); add(l > 0 ? 'left' : 'right', hurt * (front || rear ? 0.35 : 1)); D.bent = clamp(D.bent + (l > 0 ? 1 : -1) * hurt * (front ? 0.8 : 0.3), -1, 1); if (hurt > 0.12) { const w = (front ? 0 : 2) + (l > 0 ? 0 : 1); if (s.rng.chance(Math.min(0.75, hurt * (grand ? 1.4 : 0.6)))) { M.c[`f${w}`] = 1; s.tell(b, 'puncture'); } } if (D.engine >= 1 || (grand && D.front + D.left + D.right > 2.1)) { b.dead = true; M.c.dead = true; } if (hurt > 0.2) { s.mark('smash', px, b.y + 0.5, pz, { id: b.id, force: hurt }); }
}
function walls(s, b, M) {
  const T = s.track, p = M.p, spec = M.spec; let [lo, hi] = wallsAt(T, p.s); const P = T.pit, at = near0(T, p.s), rel = b.psi - T.H[p.i], sr = Math.sin(rel), cr = Math.cos(rel), hl = spec.long / 2, hwd = spec.wide / 2, H = headingAt(T, p.s), rx = -Math.cos(H), rz = Math.sin(H);
  if (at > P.a && at < P.b) { if (M.pitside === undefined || M.pitside === null) M.pitside = b.d * P.side > P.split * P.side; if (P.side > 0) { if (M.pitside) lo = Math.max(lo, P.split); else hi = Math.min(hi, P.split); } else if (M.pitside) hi = Math.min(hi, P.split); else lo = Math.max(lo, P.split); } else M.pitside = null;
  const turn = M.c.r; let deep = 0, dir = 0, rub = 0; for (let q = 0; q < 4; q++) { const f = q < 2 ? hl : -hl, l = q % 2 ? -hwd : hwd, d = p.d - f * sr - l * cr, over = d > hi ? d - hi : d < lo ? d - lo : 0; if (!over) continue; const sg = Math.sign(over), px = b.x + Math.sin(b.psi) * f + Math.cos(b.psi) * l, pz = b.z + Math.cos(b.psi) * f - Math.sin(b.psi) * l, dv = strike(M, b, -rx * sg, -rz * sg, px, pz, 0.12, 0.28); if (dv > 0.3) { wound(s, b, M, dv, px, pz); if (dv > 1) s.mark('spark', px, b.y + 0.5, pz); if (dv > (T.kind === 'grand' ? 9 : 10)) hazard(s, b, 1); } if (Math.abs(over) > Math.abs(deep)) { deep = over; dir = sg; rub = Math.sign(l); } } if (deep) { b.x -= rx * deep; b.z -= rz * deep; p.d -= deep; b.scrape = 0.15; b.rub = rub; if (spec.arcade) M.c.r = turn + (M.c.r - turn) * 0.3; } void dir; b.scrape = Math.max(0, (b.scrape ?? 0) - STEP); if (!b.scrape) b.rub = 0;
}
const AX = [[1, 0], [0, 1]];
function touch(s) {
  const T = s.track, L = s.near ?? [], n = L.length; for (let i = 0; i < n; i++) for (let k = 1; k < n; k++) {
    const a = L[i], b = L[(i + k) % n], A = a.mind, B = b.mind; let ds = A.p.s - B.p.s; if (ds < 0) ds += T.len; if (ds > 6.5) break; if (k > n / 2 && ds > T.len / 2) break; if (a.gone || b.gone || (a.pit && b.pit) || A.ghost > 0 || B.ghost > 0 || Math.abs(a.y - b.y) > 2.5 || s.flag === 'quali') continue;
    const dx = b.x - a.x, dz = b.z - a.z; if (dx * dx + dz * dz > 36) continue; const hl = A.spec.long / 2, hw = A.spec.wide / 2, hl2 = B.spec.long / 2, hw2 = B.spec.wide / 2, F = [[Math.sin(a.psi), Math.cos(a.psi)], [Math.cos(a.psi), -Math.sin(a.psi)], [Math.sin(b.psi), Math.cos(b.psi)], [Math.cos(b.psi), -Math.sin(b.psi)]]; let best = 1e9, nx = 0, nz = 0;
    for (const [x, z] of F) { const c = dx * x + dz * z, r = hl * Math.abs(F[0][0] * x + F[0][1] * z) + hw * Math.abs(F[1][0] * x + F[1][1] * z) + hl2 * Math.abs(F[2][0] * x + F[2][1] * z) + hw2 * Math.abs(F[3][0] * x + F[3][1] * z), o = r - Math.abs(c); if (o <= 0) { best = -1; break; } if (o < best) { best = o; const g = c > 0 ? -1 : 1; nx = x * g; nz = z * g; } } if (best <= 0) continue;
    // The point of contact: the middle of the corners that are inside the other car.
    let px = 0, pz = 0, m = 0; const inside = (x, z, o, f, l, h, w) => { const X = x - o.x, Z = z - o.z; return Math.abs(X * f[0] + Z * f[1]) < h + 0.05 && Math.abs(X * l[0] + Z * l[1]) < w + 0.05; }; for (const [o, f, l, h, w, u, uf, ul, uh, uw] of [[a, F[0], F[1], hl, hw, b, F[2], F[3], hl2, hw2], [b, F[2], F[3], hl2, hw2, a, F[0], F[1], hl, hw]]) for (const q of [-1, 1]) for (const r of [-1, 1]) { const x = o.x + f[0] * h * q + l[0] * w * r, z = o.z + f[1] * h * q + l[1] * w * r; if (inside(x, z, u, uf, ul, uh, uw)) { px += x; pz += z; m++; } } if (!m) { px = (a.x + b.x) / 2; pz = (a.z + b.z) / 2; } else { px /= m; pz /= m; }
    a.x += nx * best * 0.5; a.z += nz * best * 0.5; b.x -= nx * best * 0.5; b.z -= nz * best * 0.5; const faster = A.c.vx - B.c.vx, dv = strike(A, a, nx, nz, px, pz, 0.1, 0.22, B, b); if (dv > 0.25) { wound(s, a, A, dv, px, pz); wound(s, b, B, dv, px, pz); if (dv > 1.2) s.mark('spark', px, a.y + 0.5, pz); touched(s, a, b, dv); if (s.rules && T.kind === 'grand' && dv > 3 && s.flag === 'green' && s.since > 12) { const guilty = ds > 2.5 && faster < 0 ? b : ds > 2.5 ? b : null; if (guilty && !guilty.blamed) { guilty.blamed = 8; penalty(s, guilty, 10, 'Causing a collision'); } } }
  } void AX;
}

// ---------- laps, places, flags
/** Three sectors to a lap. b.secs: a color for each one driven so far in this lap, 2 nobody was faster, 1 the driver's own best, 0 slower. */
function sectors(s, b, M, now, v) {
  const third = s.track.len / 3, q = Math.min(2, Math.floor(now / third)); if (M.sec === undefined || q === M.sec) { M.sec ??= q; return; } if (q !== (M.sec + 1) % 3) { M.sec = q; M.secAt = undefined; return; }
  const t = s.clock - (now - q * third) / v, i = M.sec; if (M.secAt !== undefined && !b.fin && (s.flag === 'green' || s.flag === 'quali') && b.lap >= (i === 2 ? 1 : 0)) { const d = t - M.secAt, own = (M.secBest ??= [0, 0, 0]), all = (s.secs ??= [0, 0, 0]), rolling = b.lap > (i === 2 ? 1 : 0) || s.flag === 'quali'; let c = 0; if (rolling) { if (!own[i] || d < own[i]) { own[i] = d; c = 1; } if (!all[i] || d < all[i]) { all[i] = d; c = 2; } } b.secs = [...(i ? (b.secs ?? []).slice(0, i) : []), c]; b.secT = round(d, 1000); } else b.secs = [];
  M.sec = q; M.secAt = t;
}
function lapsOf(s, b, dt) {
  const T = s.track, M = b.mind, now = M.p.s, ds = now - M.prev, v = Math.max(1, M.c.vx); M.prev = now; if (b.blamed > 0) b.blamed -= dt; let line = false; if (ds < -T.len / 2) { b.lap++; line = true; } else if (ds > T.len / 2) b.lap--; b.run = b.lap * T.len + now; if (T.kind === 'grand') sectors(s, b, M, now, v); if (!line || b.lap < (b.topLap ?? 0)) return; b.topLap = b.lap;
  const t = s.clock - now / v; if (s.flag === 'quali') { if (b.lap >= 1 && !b.lapQ) { b.lapQ = b.last = t - M.lapAt; s.say(b, timeOf(b.last), '#ffd21f'); s.tell(b, 'boost'); } M.lapAt = t; return; }
  if (b.lap >= 1 && M.lapAt !== undefined && !b.fin) { b.last = t - M.lapAt; if (!b.cut && s.flag === 'green' && (!b.best || b.last < b.best)) { b.best = b.last; if (!s.fast || b.best < s.fast.t) { s.fast = { t: b.best, id: b.id }; if (b.human >= 0 && b.lap > 1) s.say(b, `Fastest lap, ${timeOf(b.best)}`, '#c77dff'); } } } M.lapAt = t; const used = (M.fuelAt ?? M.c.fuel) - M.c.fuel; if (used > 0 && s.flag === 'green') b.burn = used; M.fuelAt = M.c.fuel; b.cut = false;
  if (grandOf(s)) { M.c.used = 0; b.over = false; if (s.flag === 'green' && b.lap >= 1 && s.ahead?.[b.id] !== undefined && s.ahead[b.id] < 1 && !s.wet) { b.over = true; M.c.used = -0.5e6; if (b.human >= 0) s.say(b, 'Overtake mode ready', '#4fe07f'); } }
  if (b.fin) return; if (s.checkered || b.lap >= s.laps) { if (!s.checkered) { if (b.place > 1 && !s.birds.every((o) => o === b || o.lap < b.lap || o.dnf)) void 0; s.checkered = true; s.flagAt = s.clock; everyone(s, 'Checkered flag', '#ffffff'); } b.fin = ++s.finishers; b.time2 = t; b.laps = b.lap; s.tell(b, 'boost'); if (b.human >= 0) b.auto = true; return; }
  if (b.place === 1 && !s.checkered) { s.lead = Math.max(s.lead, b.lap); if (s.lead === s.laps - 1) { s.white = true; everyone(s, grandOf(s) ? 'Last lap' : 'White flag, last lap', '#ffffff'); } if (s.stages[s.stage] === b.lap && s.flag === 'green') endStage(s); }
  if (b.human < 0 && s.flag === 'green' && !b.pitReq && wantsPit(s, b, M)) b.pitReq = true; if (b.human >= 0) { const c = M.c, burn = b.burn; if (s.flag === 'green' && callIn(s, b)) { s.tell(b, 'click'); s.say(b, 'Box, box. This is the lap we planned', '#ffd21f'); } else if (burn && c.fuel < burn * 2.2 && s.laps - b.lap > c.fuel / burn) s.say(b, `Fuel for ${Math.max(0, Math.floor(c.fuel / burn))} more laps`, '#ffb51c'); else if (grandOf(s) && s.twoKinds && b.kinds.length < 2 && s.laps - b.lap === 3) s.say(b, 'You still need a second kind of tire', '#ffb51c'); }
}
const grandOf = (s) => s.track.kind === 'grand';
export const timeOf = (t) => { if (!(t > 0)) return '--'; const m = Math.floor(t / 60); return `${m ? `${m}:` : ''}${(t - m * 60).toFixed(3).padStart(m ? 6 : 1, '0')}`; };
function ranking(s) {
  const T = s.track, key = (b) => (b.fin ? b.laps : Math.floor(Math.max(b.run, -1) / T.len)), list = [...s.birds]; if (s.caution || (s.flag === 'grid')) { s.order.forEach((id, i) => { s.birds[id].place = i + 1; }); } else if (s.flag === 'quali') list.sort((a, b) => (a.lapQ || 1e6) - (b.lapQ || 1e6)).forEach((b, i) => { b.place = i + 1; }); else { list.sort((a, b) => { const A = key(a), B = key(b); if ((a.dnf ? 1 : 0) !== (b.dnf ? 1 : 0) && s.checkered) return a.dnf ? 1 : -1; if (a.fin && b.fin) return B - A || a.time2 + a.pen - b.time2 - b.pen; if (a.fin || b.fin) { if (A !== B) return B - A; return a.fin ? -1 : 1; } return b.run - a.run; }); list.forEach((b, i) => { b.place = i + 1; }); s.order = list.map((b) => b.id); }
  // Gaps in seconds: when was the car ahead where I am now?
  s.ahead ??= {}; for (let i = 1; i < s.order.length; i++) { const b = s.birds[s.order[i]], o = s.birds[s.order[i - 1]], v = Math.max(8, b.mind.c.vx); b.gap = round((o.run - b.run) / v, 10); s.ahead[b.id] = b.gap; } const L = s.birds[s.order[0]]; L.gap = 0; s.ahead[L.id] = 99;
  if (s.flag === 'green') for (const b of s.birds) { b.blue = false; if (b.gone || b.fin || b.pit) continue; for (const o of s.birds) if (o !== b && !o.gone && o.run - b.run > T.len * 0.5) { let g = b.mind.p.s - o.mind.p.s; if (g < 0) g += T.len; if (g < Math.max(18, o.mind.c.vx * 0.9)) { b.blue = true; break; } } } else for (const b of s.birds) b.blue = false;
}
function penalty(s, b, secs, why) { if (T0(s) === 'grand') { b.pen += secs; b.owed += secs; } else b.owed = 1; b.why = why; s.say(b, T0(s) === 'grand' ? `${why}: ${secs} second penalty` : `${why}: drive through the pits`, '#ff5c5c'); s.tell(b, 'penalty'); }

/** Something is lying about on the road. how: 1 a hard crash, 2 a dead car. */
function hazard(s, b, how) {
  // A short race: a fire closes the track for a few seconds only, everything else is left to the yellow flags beside the road.
  if (short(s)) { if (how !== 2 || !s.rules || s.caution || s.flag !== 'green' || s.checkered) return; if (grandOf(s)) { if (!(s.vsc > 0)) { s.vsc = 6; everyone(s, `Virtual safety car. ${b.name} is on fire`, '#ffd21f'); } } else if (!s.white && !s.count) caution(s, `${b.name} is on fire`); return; }
  if (!s.rules || s.caution || s.flag !== 'green' || s.checkered || (how !== 2 && s.since < 5)) return; if (grandOf(s)) { if (how === 2 && !s.safety) { s.vsc = 0; caution(s, `${b.name} is on fire`); } else if (!(s.vsc > 0) && b.mind.c.vx < 12) { s.vsc = 12; everyone(s, 'Virtual safety car. Slow down', '#ffd21f'); } } else caution(s, how === 2 ? `${b.name} is on fire` : `Caution! Trouble for ${b.name}`);
}
const watch = (s, dt) => steward(s, dt, { full: (b) => hazard(s, b, 2), tell: (text, color) => everyone(s, text, color) });
function referee(s, dt) {
  watch(s, dt); const T = s.track, grand = grandOf(s); if (s.vsc > 0) { s.vsc -= dt; if (s.vsc <= 0) everyone(s, 'Virtual safety car over', '#4fe07f'); }
  if (s.flag === 'green' && !s.checkered) for (const b of s.birds) { if (b.gone || b.pit || b.fin) continue; const M = b.mind, c = M.c, v = hyp(c.vx, c.vy), turned = Math.cos(b.psi - T.H[M.p.i]) < 0.35, w = T.hw[M.p.i];
    if ((turned && v > 2) || (v < 4 && Math.abs(b.d) < w + 3)) M.trouble = (M.trouble ?? 0) + dt; else M.trouble = 0; if (M.trouble > (grand ? 2.4 : T.oval ? 1.1 : 3.6) && s.since > (T.oval ? 6 : 10)) hazard(s, b, 1);
    // Track limits: all four wheels over the white line, and not because of a crash.
    if (grand && s.rules) { const out = Math.abs(b.d) > w + M.spec.wide / 2 + 0.25; if (out && !M.out && v > 25) { M.out = true; b.cut = true; if (b.human >= 0 && ++b.warns >= 4) { b.warns = 3; penalty(s, b, 5, 'Track limits'); } else if (b.human >= 0) s.say(b, `Track limits, warning ${b.warns}${b.warns === 3 ? '. The next one costs 5 seconds' : ''}`, '#ffb51c'); } else if (!out) M.out = false; }
    // On the two biggest ovals the apron is out of bounds for passing.
    if (!grand && s.rules && T.V.type === 'super' && b.d < -w - 1.6 && !b.pitReq && v > 40) { M.low = (M.low ?? 0) + dt; if (M.low > 0.5 && !M.lowSaid) { M.lowSaid = 6; s.say(b, 'Stay above the yellow line', '#ffd21f'); M.lowRank = b.place; } } else M.low = 0; if (M.lowSaid > 0) { M.lowSaid -= dt; if (M.lowSaid <= 0) { if (b.place < M.lowRank && b.human >= 0) penalty(s, b, 0, 'Passing below the yellow line'); M.lowSaid = 0; } }
  }
  if (s.checkered) { const P = people(s), done = P.length ? P.every((b) => b.fin || b.dnf) : s.birds.some((b) => b.fin); s.tail = (s.tail ?? 0) + (done ? dt : 0); if (s.tail > 7 || s.clock - s.flagAt > 240 || (done && s.birds.every((b) => b.fin || b.dnf) && s.tail > 4)) over(s); } else if (s.birds.every((b) => b.dnf || b.gone) || (people(s).length && people(s).every((b) => b.dnf) && (s.tail = (s.tail ?? 0) + dt) > 9)) over(s);
}
function endStage(s) { const n = ++s.stage; s.order.slice(0, 10).forEach((id, i) => { s.birds[id].points += STAGE_POINTS[i]; s.birds[id].stageWins = (s.birds[id].stageWins ?? 0) + (i === 0 ? 1 : 0); }); const W = s.birds[s.order[0]]; people(s).forEach((b) => { if (b.place <= 10) s.say(b, `Stage ${n}: ${nth(b.place)}, ${STAGE_POINTS[b.place - 1]} points`, '#7ff5c0'); }); caution(s, `Stage ${n} goes to ${W.name}`, true); }

// ---------- cautions and the safety car
function caution(s, why, planned = false) {
  if (s.caution) return; const T = s.track, grand = grandOf(s); if (s.white && !planned) { if (!grand) { s.flag = 'yellow'; s.checkered = true; s.flagAt = s.clock; everyone(s, 'Caution on the last lap. The race is over', '#ffd21f'); for (const b of s.birds) if (!b.fin && !b.dnf) { b.fin = ++s.finishers; b.laps = Math.floor(b.run / T.len); b.time2 = s.clock + b.place * 0.001; b.auto = true; } } return; }
  // The field is frozen the moment the yellow comes out.
  s.flag = 'yellow'; s.caution = { step: 'slow', t: 0, why, planned }; s.count = (s.count ?? 0) + 1; s.vsc = 0; const L = s.birds[s.order[0]]; s.lead = Math.max(s.lead, L.lap); for (const b of s.birds) { b.auto = true; b.hold2 = clamp(b.d, -T.hw[0] + 1.5, T.hw[0] - 1.5); b.down = Math.max(0, Math.floor((L.run - b.run) / T.len)); b.choice = null; if (b.dead && !b.dnf) { b.dnf = true; s.say(b, 'The car is done. You are out of the race', '#ff5c5c'); } s.tell(b, 'yellow'); } everyone(s, why, '#ffd21f'); if (!grand && !planned) { const lucky = s.order.map((id) => s.birds[id]).find((b) => b.down > 0 && !b.dnf); if (lucky) { lucky.down--; s.say(lucky, 'Free pass! You get a lap back', '#7ff5c0'); } }
}
function cautionStep(s, dt) {
  const C = s.caution, T = s.track, P = T.pit, live = s.birds.filter((b) => !b.gone && !b.dnf); C.t += dt;
  if (C.step === 'slow' && short(s) && C.t > 2.5) { C.out = []; for (const b of s.birds) { b.choice = false; if (b.dnf) b.gone = true; } form(s); return; }
  if (C.step === 'slow' && C.t > 4.5) { C.step = 'choose'; C.t = 0; for (const b of live) if (b.human < 0) b.choice = cautionPit(s, b); else { const how = b.book?.yellow; b.choice = how === 'pit' ? true : how === 'stay' ? false : null; b.shown = 9; } if (!people(s).some((b) => !b.dnf)) C.t = 99; }
  else if (C.step === 'choose') { for (const b of people(s)) { const q = b.mind.inp; if (b.choice === null && !b.dnf && C.t > 0.6) { if (q.jump || (q.keys && q.fire)) { b.choice = true; s.say(b, 'Pitting', '#ffd21f'); } else if (q.circle) { b.choice = false; s.say(b, 'Staying out', '#7ff5c0'); } } } const wait = people(s).some((b) => b.choice === null && !b.dnf); C.left = Math.max(0, 12 - C.t); if (wait && C.t < 12) return; for (const b of people(s)) b.choice ??= false; const go = live.filter((b) => b.choice); C.out = []; if (!go.length) { form(s); return; } if (!go.some((b) => b.human >= 0)) { go.sort((a, b) => rankOf(s, a) + s.rng.range(0, 7) - rankOf(s, b) - s.rng.range(0, 7)); for (const b of go) { startJob(s, b, b.mind); b.job.t = 0; serve(s, b, b.mind, 0.01); b.pit = 0; b.pitReq = false; C.out.push(b.id); } form(s); return; }
    C.step = 'stops'; C.t = 0; let i = 0; for (const id of s.order) { const b = s.birds[id]; if (!live.includes(b)) { b.gone = b.dnf || b.gone; continue; } if (!b.choice) { b.aside = true; b.gone = true; continue; } const at = Math.max(P.from - 30, -T.len * 0.48 + 30) - i * 11, run = b.run, lap = b.lap; put(s, b, at, along(T, T.line, at) * 0.4, Math.min(P.mps * 1.1, 28)); b.run = run; b.lap = lap; b.pitReq = true; b.pit = i * 11 < 60 ? 1 : 0; b.job = null; i++; } s.stalls = {}; s.pace = null; }
  else if (C.step === 'stops') { for (const b of live) if (b.choice && !b.gone && !C.out.includes(b.id) && b.pit === 2 && !b.job && near0(T, b.mind.p.s) > P.b - 2) { C.out.push(b.id); } const go = live.filter((b) => b.choice); if (C.out.length >= go.length || C.t > 110) { C.wait = (C.wait ?? 0) + dt; if (C.wait > 1.2 || C.t > 110) form(s); } }
}
const rankOf = (s, b) => s.order.indexOf(b.id);
/** Would a crew chief bring this car in under yellow? */
function cautionPit(s, b) { const c = b.mind.c, left = s.laps - s.lead, u = (c.u0 + c.u1 + c.u2 + c.u3) / 4, hurt = c.dent.front + c.dent.left + c.dent.right, flat = Math.max(c.f0, c.f1, c.f2, c.f3); if (flat) return true; if (grandOf(s)) { const need = s.twoKinds && b.kinds.length < 2; if (need || u > 0.45) { strategy(s, b, b.mind); return left > 1; } return hurt > 0.4; } b.plan.tires = left < 6 && s.rng.chance(0.5) ? 2 : 4; b.plan.fuel = 1; if (left <= 2) return hurt > 0.6; return c.fuel / b.mind.spec.tank < 0.62 || u > 0.22 || hurt > 0.25 || (s.caution.planned && s.rng.chance(0.75)); }
/** Back in line, in the right order: those who stayed out first, then the others as they left pit road, then the cars a lap down. */
function form(s) {
  const C = s.caution, T = s.track, grand = grandOf(s), rank = new Map(s.order.map((id, i) => [id, i])); for (const b of s.birds) if (b.aside) { b.aside = false; b.gone = false; } const live = s.birds.filter((b) => !b.gone && !b.dnf); if (!grand) for (const b of live) if (b.down > 0 && !b.choice) b.down--;   // the wave-around
  const place2 = (b) => (b.choice ? 1000 + (C.out.includes(b.id) ? C.out.indexOf(b.id) : 500 + rank.get(b.id)) : rank.get(b.id)) + (b.down > 0 ? 5000 + b.down * 100 : 0) + (b.owed && !grand ? 9000 : 0); live.sort((a, b) => place2(a) - place2(b)); for (const b of live) if (!grand) b.owed = 0; s.order = [...live.map((b) => b.id), ...s.order.filter((id) => !live.some((b) => b.id === id))];
  const used = Math.min(Math.max(0, s.laps - s.lead - 3), Math.round((grand ? 3 : 4) * s.frac ** 0.6)); s.lead += used; if (s.laps - s.lead < 2 && !grand) { s.laps = s.lead + 2; s.overtime = true; s.white = false; everyone(s, 'Overtime: two laps to the flag', '#ffd21f'); } for (const b of live) { const c = b.mind.c, burn = (b.burn ?? 0) * 0.35 * used; c.fuel = Math.max(burn ? 1 : c.fuel, c.fuel - burn); for (let i = 0; i < 4; i++) { c[`c${i}`] = Math.min(c[`c${i}`], 84); c[`t${i}`] = c[`c${i}`]; } c.heat = Math.min(c.heat, 98); b.topLap = undefined; b.mind.lapAt = undefined; b.mind.fuelAt = undefined; }
  C.step = 'form'; C.t = 0; rolling(s); for (const b of live) { b.job = null; b.topLap = b.lap; }
}

// ---------- what everybody may see. The physics stays on the hosting computer; these few numbers travel.
function publish(s, dt) {
  s.slow = ((s.slow ?? 0) + 1) % 12; for (const b of s.birds) {
    const M = b.mind, c = M.c, I = M.ctl, sp = Math.sin(b.psi), cp = Math.cos(b.psi); b.speed = round(hyp(c.vx, c.vy)); b.vx = round(sp * c.vx + cp * c.vy); b.vz = round(cp * c.vx - sp * c.vy); b.x = round(b.x, 1000); b.z = round(b.z, 1000); b.y = round(b.y, 1000); b.at = round(M.p.s ?? 0, 10); b.steerW = round(c.steer, 200); b.rpm = Math.round(c.rpm / 10) * 10; b.gear = c.gear; b.thr = round(c.thr, 20); b.brk = round(c.brk, 20); b.lat = round(c.sy / 9.81, 50); b.lon = round(c.sx / 9.81, 50); b.skid = round(clamp((Math.max(c.g0, c.g1, c.g2, c.g3) - 1) * 0.6, 0, 1), 20); b.edge = round(clamp((Math.max(c.g0, c.g1, c.g2, c.g3) - 0.62) * 2.4, 0, 1), 10); b.scrub = round(clamp((Math.max(c.g0, c.g1) - 0.95) * 0.7, 0, 1), 10); b.loose = round(clamp((Math.max(c.g2, c.g3) - 0.95) * 0.8, 0, 1), 10); b.lock = c.brk > 0.1 && Math.min(c.w0, c.w1) < 1 && c.vx > 4; b.wing = round(c.wing, 10); b.rough = round(M.env.rough ?? 0, 20); b.under = packGround(M.env); b.view = b.psi; b.stride = 0;
    const D = c.dent; if (b.dent[0] !== round(D.front) || b.dent[1] !== round(D.rear) || b.dent[2] !== round(D.left) || b.dent[3] !== round(D.right) || b.dent[4] !== round(D.engine)) b.dent = [D.front, D.rear, D.left, D.right, D.engine].map((v) => round(v)); if (b.bent !== round(D.bent ?? 0)) b.bent = round(D.bent ?? 0); if (b.id % 12 !== s.slow) continue; b.store = round(c.store / (M.spec.boost?.store ?? 1)); b.tires = [c.u0, c.u1, c.u2, c.u3].map((v) => round(v)); b.heats = [0, 1, 2, 3].map((i) => Math.round(c[`c${i}`] * 0.6 + c[`t${i}`] * 0.4)); b.flat = [c.f0, c.f1, c.f2, c.f3]; b.fuel = round(c.fuel / M.spec.tank, 200); b.water = Math.round(c.heat); b.left2 = b.burn ? round(c.fuel / b.burn, 10) : 0;
  } void dt;
}
/** The final result: the second kind of tire that never came costs thirty seconds. */
/** The race is over: straight to the results, or first to the winners' party if films are on and somebody is there to see it. The result stands before it begins. */
function over(s) { if (s.films && people(s).length && s.birds[s.order[0]].fin) { settle(s); s.cheered = true; if (startCheer(s)) return; } s.flag = 'over'; }
function estimateRemaining(s) {
  const T = s.track;
  if (!s.birds.some((b) => b.fin && !b.dnf)) return;
  const fallback = s.fast?.t > 10 ? T.len / s.fast.t : 55;
  for (const b of s.birds) {
    if (b.fin || b.dnf) continue;
    const run = Math.max(0, b.run), lap = Math.min(s.laps, Math.max(1, Math.floor(run / T.len) + 1)), rem = Math.max(0, lap * T.len - run);
    const pace = b.last > 10 ? T.len / b.last : b.best > 10 ? T.len / b.best : fallback, cur = Math.max(0, b.mind?.c?.vx ?? 0);
    const speed = Math.max(12, b.dead ? Math.max(8, cur) : cur > 15 ? pace * 0.7 + cur * 0.3 : pace * 0.85);
    b.laps = lap; b.time2 = s.clock + rem / speed; b.fin = ++s.finishers;
  }
}
function settle(s) {
  const grand = grandOf(s);
  estimateRemaining(s);
  if (grand && s.twoKinds) for (const b of s.birds) if (b.fin && b.kinds.length < 2) { b.pen += 30; b.why = 'Only one kind of tire'; }
  if (!grand) for (const b of s.birds) if (b.fin && b.owed > 0) { b.pen += b.owed * 20; b.owed = 0; }
  ranking(s);
  for (const b of s.birds) { const p = grand ? (b.dnf && !b.fin ? 0 : GRAND_POINTS[b.place - 1] ?? 0) : STOCK_POINTS(b.place); b.points += p; if (!grand && s.fast?.id === b.id) b.points += 1; }
}
function sheetOf(s) {
  let behind = 0;   /* before anybody has finished: how far back from the leader, from car to car */
  const grand = grandOf(s), W = s.birds[s.order[0]], pairs = grand && !s.game.o?.same, by = (b) => TEAMS[b.car.team]?.[0] ?? b.car.by, rows = s.order.map((id) => { const b = s.birds[id]; return [b.place, b.name, ...(pairs ? [by(b), b.points] : []), b.dnf && !b.fin ? 'Out' : !W.fin ? (b === W ? 'In front' : `+${(behind += b.gap ?? 0).toFixed(1)}`) : b.fin && b.laps === W.laps ? (b === W ? timeOf(b.time2 + b.pen) : `+${(b.time2 + b.pen - W.time2 - W.pen).toFixed(1)}`) : `${Math.max(1, W.laps - Math.max(0, b.laps ?? b.lap))} down`, timeOf(b.best), b.stops, ...(pairs ? [] : [b.points])]; });
  return [{ title: s.track.V.name, heads: ['', 'Driver', ...(pairs ? ['Constructor', 'Points'] : []), 'Time', 'Best lap', 'Stops', ...(pairs ? [] : ['Points'])], rows: rows.map((cells, i) => ({ cells, me: s.birds[s.order[i]].human >= 0 })) }, ...(pairs ? [{ title: 'Constructors', heads: ['', 'Constructor', 'Drivers', 'Points'], rows: makers(s.birds).map((m, i) => ({ cells: [i + 1, TEAMS[m.team][0], m.cars.map((b) => `${b.name} ${b.points}`).join(', '), m.points], me: m.cars.some((b) => b.human >= 0) })) }] : [])];
}
void wrapAngle; void TIRES;
