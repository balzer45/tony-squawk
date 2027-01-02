// Flamingolf: eighteen holes, everybody plays their own ball at the same time. Aim, press, press, press. The course is in golfCourse.js, the ball in golfBall.js, the advice in golfCaddy.js.
//   s.stage: show (a look at the hole), play, card (the scores so far). b.mode: aim, swing, fly, run (to where the ball lies), in (holed out). b.card: strokes on each hole finished.
import { clamp, wrapAngle } from '../core/math.js';
import { CLUBS, PUTT, SPOONS, ballStep, newBall, reachOf, strike } from './golfBall.js';
import { consider, markOf, putterFor, think } from './golfCaddy.js';
import { SEA, holeAt } from './golfCourse.js';

const hyp = Math.hypot, CREAM = '#fff3d1', GOLD = '#ffd21f', MINT = '#7ff5c0', ROSE = '#ff9a8a';
export const ROUND = { from: 0, holes: 3 }, UP = 1.15, BACK = 1.5, LATE = -0.16;   // seconds to the top of the meter, how fast it falls again, and how far past the line it goes before the swing goes off by itself
export const hole = (s) => holeAt(s.no), capOf = (H) => H.par * 2 + 2;
const bell = (rng) => (rng.next() + rng.next() + rng.next() - 1.5) / 1.5;
/** How far either side of the line still counts as a clean hit. */
export const clean = (b) => 0.03 * b.S.steady;
export const nameOf = (n, par) => (n === 1 ? 'Hole in one!' : ['Albatross!', 'Eagle!', 'Birdie!', 'Par', 'Bogey', 'Double bogey'][n - par + 3] ?? (n < par ? 'Unreal!' : `${n - par} over par`));
export const toPar = (n) => (n === 0 ? 'E' : n > 0 ? `+${n}` : `−${-n}`);
/** Strokes against par over the holes this bird has finished. */
export const overPar = (s, b) => b.card.reduce((n, v, i) => n + v - holeAt(s.round.from + i).par, 0);
const lieOf = (H, o) => { const l = H.lie(o.x, o.z); return l === 'sea' || l === 'water' ? 'rough' : l; };

/** Where a bird stands: beside its ball, facing across the line. */
function stand(s, b) { const H = hole(s), o = b.ball, C = Math.cos(b.view), S = Math.sin(b.view), k = CLUBS[b.club].putt ? 0.95 : 1.15; b.x = o.x + C * k - S * 0.1; b.z = o.z - S * k - C * 0.1; b.y = H.edge(b.x, b.z) < 0.6 ? H.height(b.x, b.z) : H.height(o.x, o.z); b.psi = Math.atan2(o.x - b.x, o.z - b.z) + 0.25; b.vx = b.vy = b.vz = b.speed = 0; b.grounded = true; b.airTime = 0; }
/** A new shot. The caddy has thought about it on the way here. */
function address(s, b) {
  const H = hole(s), o = b.ball; b.lie = lieOf(H, o); if (!b.mind.idea) b.mind.idea = consider(H, b, b.lie, { wind: s.wind, boost: 1 }); const I = b.mind.idea; while (!think(I, 9)); b.mode = 'aim'; b.meter = null; b.modeT = 0; b.power = false; b.spin = 0; b.club = I.best.club; b.view = CLUBS[b.club].putt ? Math.atan2(H.pin.x - o.x, H.pin.z - o.z) : I.best.view; b.aimed = b.view; b.held.turn = 0; reckon(s, b); stand(s, b);
}
/** The numbers beside the meter. */
function reckon(s, b) { const H = hole(s), boost = b.power ? 1.16 : 1; b.reach = reachOf(b.S, b.club, b.lie, H, boost); b.mark = b.human >= 0 ? markOf(H, b, b.club, b.lie, boost) : 0; b.away = hyp(H.pin.x - b.ball.x, H.pin.z - b.ball.z); }
function hit(s, b, shot) {
  const H = hole(s), o = b.ball; b.strokes++; b.from = { x: o.x, z: o.z, lie: b.lie }; if (b.power && !CLUBS[b.club].putt) b.supers--; strike(o, H, b.S, { club: b.club, view: b.view, lie: b.lie, boost: b.power ? 1.16 : 1, ...shot }); b.mode = 'fly'; b.modeT = 0; b.meter = null; b.mind.idea = null; const q = CLUBS[b.club].putt ? 0.12 : 0.35 + 0.65 * shot.power; s.tell(b, 'golf', { q }); s.tell(b, 'thwack', { force: q }); if (!CLUBS[b.club].putt) s.mark('drip', o.x, o.y, o.z, { color: { sand: '#ffe2a0', ice: '#e8fbff' }[b.lie] ?? '#7be07a' });
}
/** The ball is still, or gone. */
function settle(s, b) {
  const H = hole(s), o = b.ball; b.modeT = 0; if (o.mode === 'cup') return holed(s, b);
  if (o.mode === 'wet') { b.strokes++; const [ax, az] = H.ahead(o.sx, o.sz, 0), d = hyp(ax - o.sx, az - o.sz) || 1; let x = o.sx, z = o.sz; for (let i = 0; i < 8 && (H.edge(x, z) > -2.5 || H.lie(x, z) === 'water' || H.lie(x, z) === 'sand'); i++) { x += ((ax - o.sx) / d) * 1.5; z += ((az - o.sz) / d) * 1.5; } if (['sea', 'water'].includes(H.lie(x, z))) { x = b.from.x; z = b.from.z; } o.x = x; o.z = z; o.y = H.height(x, z) + 0.16; s.say(b, 'One stroke lost', ROSE); } o.mode = 'rest'; o.vx = o.vy = o.vz = 0;
  if (b.strokes >= capOf(H)) { b.strokes = capOf(H); s.say(b, 'Picked up', ROSE); return finish(s, b); } b.mode = 'run'; b.lie = lieOf(H, o); b.mind.idea = consider(H, b, b.lie, { wind: s.wind });
}
function holed(s, b) {
  const H = hole(s), n = b.strokes - H.par, ace = b.strokes === 1; b.ball.mode = 'cup'; Object.assign(b.ball, { x: H.pin.x, z: H.pin.z, y: H.pin.y - 0.3 }); s.tell(b, 'cup'); if (n < 0) s.tell(b, 'boost', { level: 2 }); s.say(b, nameOf(b.strokes, H.par), n < 0 || ace ? GOLD : n === 0 ? MINT : CREAM); if (n < 0) s.mark('ring', H.pin.x, H.pin.y + 1, H.pin.z, { color: b.color }); if (ace) { s.mark('boom', H.pin.x, H.pin.y + 2, H.pin.z, { color: b.color }); for (const q of s.birds) if (q !== b) s.say(q, `${b.name}: hole in one!`, GOLD); } finish(s, b);
}
function finish(s, b) { b.mode = 'in'; b.modeT = 0; b.card.push(b.strokes); b.meter = null; }
/** Everybody to the next tee. */
function tee(s) {
  const H = holeAt((s.no = s.round.from + s.k)), n = s.birds.length, r = s.rng, a = r.range(0, 6.283), v = H.gusty ? r.range(6, 9) : r.range(0, 5.5); s.wind = { x: Math.sin(a) * v, z: Math.cos(a) * v, v: Math.round(v) }; s.stage = 'show'; s.stageT = 0; s.skip = false; s.after = 0;
  s.birds.forEach((b, i) => { const x = (i - (n - 1) / 2) * Math.min(1.7, 8 / n); b.ball = newBall(x, 0, 0); b.ball.y = H.height(x, 0) + 0.16; b.strokes = 0; b.mind = { t: 0, inp: {} }; b.from = { x, z: 0, lie: 'tee' }; b.supers = Math.max(b.supers, s.k % 3 === 0 ? 1 + (b.S.tank >= 1.25 ? 1 : 0) : 0); b.club = 0; b.mode = 'wait'; b.view = 0; b.mind.idea = consider(H, b, 'tee', { wind: s.wind }); stand(s, b); });
}
/** A rival plays its shot: the caddy's advice, as steadily as it can manage. */
function rival(s, b) { const I = b.mind.idea, k = b.skill, R = s.rng, q = I.best, putt = !!CLUBS[q.club].putt; b.club = q.club; b.view = q.view + bell(R) * (putt ? 0.24 : 0.2) * (1.12 - k); hit(s, b, { power: clamp(q.power * (1 + bell(R) * (putt ? 0.95 : 0.48) * (1.12 - k)), 0.02, 1), err: Math.abs(bell(R)) < 0.15 + 0.4 * k ? 0 : bell(R) * 2 * (1.15 - k), spin: 0 }); }
/** Finishes a rival's hole in one go, once every player is done waiting. */
function hurry(s, b) { const H = hole(s); let t = s.time; for (let i = 0; i < 40 && b.mode !== 'in'; i++) { if (b.mode !== 'fly') { b.lie = lieOf(H, b.ball); b.mind.idea ??= consider(H, b, b.lie, { wind: s.wind }); while (!think(b.mind.idea, 9)); rival(s, b); } for (let n = 0; n < 2400 && (b.ball.mode === 'fly' || b.ball.mode === 'roll'); n++) ballStep(b.ball, H, { t: (t += 1 / 60), wind: s.wind, wide: b.S.reach ** 0.4 }, 1 / 60); b.events.length = 0; settle(s, b); } b.events.length = 0; }

export const golf = {
  name: 'Flamingolf', blurb: 'Golf on eighteen islands with a mind of their own. Everybody plays at once. Aim, then press three times: start, power, and a clean hit. Fewest strokes wins.', keys: ['aimGolf', 'swingGolf', 'spinGolf', 'clubGolf', 'superGolf', 'viewGolf'], helps: ['dash', 'steady', 'rough', 'grip', 'speed', 'reach', 'tank'], unit: 'strokes',
  camera: 'golf', free: true, crisp: true, ghosts: true, biome: 'boardwalk', style: 'liquid', time: 3 * 200,
  variant(x) { const round = { ...ROUND, ...x?.round }; return { ...golf, round, time: round.holes * 210 }; },
  /** One button swings, whichever a player likes best. On the keyboard W and S change clubs before a swing and put spin on it during one. */
  input: (p) => { const k = !!p.keys; return { ...p, swing: k ? !!p.jump : !!(p.jump || p.sq || p.r2), up: k ? (p.my ?? 0) > 0.5 : !!(p.l1 || p.next), down: k ? (p.my ?? 0) < -0.5 : !!(p.r1 || p.prev), boost: k ? !!p.fire : !!p.tri, over: !!p.l2 }; },
  init(s) { s.round = { ...ROUND, ...s.game.round }; s.k = 0; s.no = s.round.from; s.shut = 0; for (const b of s.birds) Object.assign(b, { card: [], supers: 0, strokes: 0, club: 0, meter: null, mark: 0, reach: 0, away: 0, lie: 'tee', power: false, spin: 0, over: false, swung: -9, aimed: 0, modeT: 0 }); tee(s); },
  floor: (s, x, z) => { const H = hole(s); return H.edge(x, z) < 0.5 ? H.height(x, z) : SEA; }, bot: () => ({}),
  /** The stick turns the line slowly at first, so a tap is a hair and holding it swings round. */
  turn(s, b, p, dt) { const x = clamp((p.mx ?? 0) + (p.ax ?? 0), -1, 1); if (Math.abs(x) < 0.12) { b.held.turn = 0; return; } b.held.turn = Math.min(1, (b.held.turn ?? 0) + dt / 0.9); const putt = CLUBS[b.club].putt ? 0.4 : 1; b.view = wrapAngle(b.view - x * Math.abs(x) * (0.1 + 1.05 * b.held.turn ** 2) * putt * dt); },
  foresee(s, b, p, dt) { if (s.stage === 'play' && b.mode === 'aim') golf.turn(s, b, golf.input(p), dt); }, carried: () => true,
  ready(s, inputs) { for (const b of s.birds) { if (b.mind.idea) think(b.mind.idea, 1); const p = inputs[b.human]; if (p) b.held.swing = golf.input(p).swing; } },
  own(s, b, w, dt) {
    const H = hole(s), press = (k) => { const was = b.held[k]; b.held[k] = !!w[k]; return !!w[k] && !was; }, tap = press('swing'), human = b.human >= 0; b.modeT += dt; b.over = human && !!w.over && b.mode === 'aim'; const up = press('up'), down = press('down'), star = press('boost');
    if (s.stage !== 'play') { if (human && tap && s.stageT > 0.6) s.skip = true; if (b.mind.idea) think(b.mind.idea, 1); return; }
    if (b.mode === 'wait') { address(s, b); if (!human) b.mind.wait = 0.5 + s.rng.range(0.2, 2.2); return; }
    if (b.mode === 'aim') {
      if (!human) { stand(s, b); if (b.modeT > (b.mind.wait ?? 1.2)) { b.swung = s.time; rival(s, b); } return; }
      golf.turn(s, b, w, dt); if (up || down) { const step = down ? 1 : -1, tee1 = b.lie !== 'tee' ? 1 : 0; b.club = (b.club + step + SPOONS) % SPOONS; if (b.club < tee1) b.club = step > 0 ? tee1 : SPOONS - 1; if (CLUBS[b.club].putt) b.power = false; reckon(s, b); s.tell(b, 'tick'); } if (star && !CLUBS[b.club].putt) { if (b.supers > 0) { b.power = !b.power; reckon(s, b); s.tell(b, b.power ? 'ready' : 'tick'); } else s.say(b, 'No power shots left', ROSE); }
      stand(s, b); if (tap && b.modeT > 0.25) { b.mode = 'swing'; b.modeT = 0; b.meter = { at: 0, power: null, down: false }; b.spin = 0; } else if (b.modeT > 45) { b.club = b.mind.idea.best.club; b.view = b.mind.idea.best.view; b.swung = s.time; hit(s, b, { power: b.mind.idea.best.power, err: 0 }); } return;
    }
    if (b.mode === 'swing') {
      const m = b.meter, putt = !!CLUBS[b.club].putt, ago = clamp(w.ago ?? 0, 0, 0.2); stand(s, b); if (m.go) { if ((m.go -= dt) <= 0) hit(s, b, { power: m.power, err: m.err, spin: b.spin }); return; }
      if (Math.abs(w.my ?? 0) > 0.3 && !putt) b.spin = clamp(w.my, -1, 1); if (m.power === null) {
        m.at += (m.down ? -dt / UP : dt / UP); if (m.at >= 1) { m.at = 1; m.down = true; } if (m.down && m.at <= 0) { b.mode = 'aim'; b.meter = null; b.modeT = 0; return; }   // let it come all the way back: no swing
        if (tap) { const at = m.at + (m.down ? ago : -ago) / UP; m.power = clamp(at, 0.02, 1); m.at = m.power; if (putt) { m.err = 0; m.go = 0.16; b.swung = s.time; } } return; }
      m.at -= (dt * BACK) / UP; if (tap || m.at <= LATE) { const at = tap ? m.at + (ago * BACK) / UP : LATE, off = Math.abs(at), z = clean(b); m.err = off <= z ? 0 : Math.sign(at) * clamp((off - z) / 0.15, 0.08, 1); m.at = at; m.go = 0.13; b.swung = s.time; s.say(b, off <= z ? 'Clean!' : at > 0 ? 'Early' : 'Late', off <= z ? MINT : '#ffe9a8'); } return;
    }
    const o = b.ball; if (b.mode === 'fly') {
      if (o.mode === 'fly' || o.mode === 'roll') ballStep(o, H, { t: s.time, wind: s.wind, wide: b.S.reach ** 0.4, tell: (type, d) => told(s, b, type, d) }, dt); else if (b.modeT > 0.4 && (b.still = (b.still ?? 0) + dt) > (o.mode === 'rest' ? 0.45 : 0.9)) { b.still = 0; settle(s, b); } b.speed = 0; return;
    }
    if (b.mode === 'run') {
      if (b.mind.idea) think(b.mind.idea, 1); const dx = o.x - b.x, dz = o.z - b.z, d = hyp(dx, dz), top = Math.max(15 * b.S.speed, (hyp(o.x - b.from.x, o.z - b.from.z) / 2.6) * b.S.speed); if (d < 1.6) { b.speed = 0; address(s, b); if (!human) b.mind.wait = 0.5 + s.rng.range(0.1, 1.6) * (1.3 - b.skill); return; }
      b.speed = Math.min(top, b.speed + 40 * dt, d * 7 + 3); const a = Math.atan2(dx, dz); b.psi = wrapAngle(b.psi + wrapAngle(a - b.psi) * Math.min(1, 10 * dt)); b.x += (dx / d) * Math.min(d, b.speed * dt); b.z += (dz / d) * Math.min(d, b.speed * dt); b.view = wrapAngle(b.view + wrapAngle(Math.atan2(H.pin.x - b.x, H.pin.z - b.z) - b.view) * Math.min(1, 2.5 * dt)); const land = H.edge(b.x, b.z) < 0.4, y = land ? H.height(b.x, b.z) : SEA + 0.4; b.vx = Math.sin(a) * b.speed; b.vz = Math.cos(a) * b.speed; b.y += (y - b.y) * Math.min(1, (land && y > b.y ? 22 : 9) * dt); b.grounded = land; b.airTime = land ? 0 : b.airTime + dt; const st = b.stride; b.stride += (b.speed * dt) / 2.6; if (land && Math.floor(st) !== Math.floor(b.stride)) s.tell(b, 'step', { gear: 1, rpm: 0.5 }); return;
    }
    // holed out: off the green, to watch from the side
    const a = b.id * 1.05 + 0.6, r = 1.3, x = H.oval[0] + Math.sin(a) * H.oval[2] * r, z = H.oval[1] + Math.cos(a) * H.oval[3] * r, d = hyp(x - b.x, z - b.z); if (b.mode === 'in' && b.modeT > 1.5 && d > 0.5 && d < 60 && H.edge(x, z) < -1) { b.speed = Math.min(9, d * 3); b.psi = wrapAngle(b.psi + wrapAngle(Math.atan2(x - b.x, z - b.z) - b.psi) * Math.min(1, 9 * dt)); b.x += ((x - b.x) / d) * b.speed * dt; b.z += ((z - b.z) / d) * b.speed * dt; b.y = H.height(b.x, b.z); b.stride += (b.speed * dt) / 2.1; b.vx = b.vz = 0; return; }
    if (b.mode === 'in') b.psi = wrapAngle(b.psi + wrapAngle(Math.atan2(H.pin.x - b.x, H.pin.z - b.z) - b.psi) * Math.min(1, 5 * dt)); b.speed = 0; b.vx = b.vz = 0;
  },
  step(s, dt) {
    s.stageT += dt; const H = hole(s), people = s.birds.filter((b) => b.human >= 0), busy = (people.length ? people : s.birds).some((b) => b.mode !== 'in');
    if (s.stage === 'show') { if (s.stageT > 4.6 || s.skip) { s.stage = 'play'; s.stageT = 0; s.skip = false; } return; }
    if (s.stage === 'play') { if (s.stageT > 190) for (const b of s.birds) if (b.mode !== 'in') { b.strokes = capOf(H); s.say(b, 'Out of time', ROSE); finish(s, b); } if (busy) return; s.after += dt; const slow = s.birds.find((b) => b.mode !== 'in'); if (slow) { hurry(s, slow); return; } if (s.after > (people.length ? 1.6 : 0.2)) { s.stage = 'card'; s.stageT = 0; s.skip = false; } return; }
    if (s.stageT > (people.length ? 6 : 0.4) || s.skip) { if (s.k + 1 >= s.round.holes) { s.shut = s.time; return; } s.k++; tee(s); }
  },
  over: (s) => s.shut > 0, worth: (s, b) => -overPar(s, b) * 100, end(s) { for (const b of s.birds) while (b.card.length < s.round.holes) b.card.push(capOf(holeAt(s.round.from + b.card.length))); for (const b of s.birds) b.score = b.card.reduce((n, v) => n + v, 0); },
  card: (s, b) => toPar(overPar(s, b)),
  sheet(s) {
    const { from, holes } = s.round, parts = []; for (let a = 0; a < holes; a += 9) parts.push([a, Math.min(holes, a + 9)]); const sum = (l) => l.reduce((n, v) => n + (v ?? 0), 0), list = [...s.birds].sort((p, q) => overPar(s, p) - overPar(s, q) || p.id - q.id);
    return parts.map(([a, z], i) => { const ks = Array.from({ length: z - a }, (_, j) => a + j), pars = ks.map((k) => holeAt(from + k).par), last = i === parts.length - 1, two = parts.length > 1; return { title: two ? (i ? 'Back nine' : 'Front nine') : 'Scorecard', color: '#ffd21f', heads: ['Hole', ...ks.map((k) => `${((from + k) % 18) + 1}`), two ? (i ? 'In' : 'Out') : 'Total', ...(last ? [...(two ? ['Total'] : []), 'To par'] : [])],
      rows: [{ sum: true, cells: ['Par', ...pars, sum(pars), ...(last ? [...(two ? [sum(Array.from({ length: holes }, (_, k) => holeAt(from + k).par))] : []), ''] : [])] }, ...list.map((b) => { const c = ks.map((k) => b.card[k]); return { me: b.human >= 0, cells: [b.name, ...c.map((v) => v ?? '–'), sum(c), ...(last ? [...(two ? [sum(b.card)] : []), toPar(overPar(s, b))] : [])], colors: [null, ...c.map((v, j) => (v === undefined ? null : v === 1 || v <= pars[j] - 2 ? GOLD : v < pars[j] ? MINT : v > pars[j] ? ROSE : null))] }; })] }; });
  },
};
function told(s, b, type, d) {
  const M = s.mark.bind(s); if (type === 'wet') M('splash', d.x, d.y, d.z, { color: '#8fe8ff', sound: 'splash' }); else if (type === 'boing') M('boing', d.x, d.y, d.z, { sound: 'boing', color: '#ffd21f' }); else if (type === 'hoop') { M('ring', d.x, d.y, d.z, { color: b.color, sound: 'swish' }); s.say(b, 'Through the hoop!', MINT); } else if (type === 'leaf') M('plop', d.x, d.y, d.z, { color: '#7be07a', sound: 'thud' }); else if (type === 'flag') { M('spark', d.x, d.y, d.z, { sound: 'clank' }); s.say(b, 'Off the flag!', MINT); } else if (type === 'sand') M('drip', d.x, d.y, d.z, { color: '#ffe2a0', sound: 'thud' }); else if (type === 'land') { if (d.q > 0.12) M('dab', d.x, d.y, d.z, { sound: 'thud', q: d.q }); } else if (type === 'whoosh') { M('splash', d.x, d.y, d.z, { color: '#ffffff', sound: 'splash' }); s.say(b, 'Whoosh!', MINT); } else if (type === 'pipe') { M('ring', d.X, 1.5, d.Z, { color: b.color, sound: 'boing' }); s.say(b, 'Down the pipe', MINT); } else if (type === 'zoom') s.tell(b, 'dash'); else if (type === 'lip') s.say(b, 'So close!', '#ffe9a8'); else if (type === 'clunk') M('spark', d.x, d.y, d.z, { sound: 'clank' });
}
