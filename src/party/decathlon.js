// The Beakathlon: the ten events of a decathlon, everybody at once, scored with the real tables. This file is the running order; decaEvents.js has the events, decaSet.js the stadium, decaHUD.js the overlay.
//   s.stage: show (what to do next), play, card (points so far). s.ev: the event. b.pts and b.feats: one entry for every event finished.
import { EV, EVENTS, brain, pointsOf } from './decaEvents.js';

/** Which events a programme has. Every event can also be played alone. */
export const PROGRAMMES = { all: ['All ten events', 'The real thing, two days in one'], one: ['Day one', '100 m, long jump, shot put, high jump, 400 m'], two: ['Day two', 'Hurdles, discus, pole vault, javelin, 1500 m'], quick: ['Quick four', '100 m, long jump, javelin, hurdles'], ...Object.fromEntries(EVENTS.map((e) => [e.id, [e.name, 'Just this event']])) };
const LISTS = { all: EVENTS.map((e) => e.id), one: EVENTS.slice(0, 5).map((e) => e.id), two: EVENTS.slice(5).map((e) => e.id), quick: ['dash', 'long', 'hurdles', 'spear'], ...Object.fromEntries(EVENTS.map((e) => [e.id, [e.id]])) };
export const listFor = (k) => LISTS[k] ?? LISTS.all;
/** Three for a party: a race, a jump and a throw, in the proper order. */
export function sampler(rng) { const pick = [rng.pick(['dash', 'quarter', 'hurdles', 'mile']), rng.pick(['long', 'high', 'vault']), rng.pick(['shot', 'discus', 'spear'])]; return LISTS.all.filter((id) => pick.includes(id)); }
export const eventNow = (s) => EV[s.ev];
/** The longest an event may take, in seconds: the bar goes up as long as somebody clears it. */
const most = (id) => (EV[id].step ? 480 : EV[id].kind === 'run' ? 140 : 260);

function open(s) {
  s.ev = s.list[s.k]; const E = EV[s.ev]; s.stage = 'show'; s.stageT = 0; s.skip = false; s.wait = 0; s.after = 0; for (const b of s.birds) { Object.assign(b, { mode: 'rest', modeT: 0, meter: null, y: 0, v: 0, speed: 0, yawRate: 0, stride: 0, grounded: true, airTime: 0, rate: 0, need: 0, since: 9, tries: [], best: 0, res: null, last: 0, grade: 0, spin: 0, done: 0, jumpT: -1, lock: 0, blown: false, kick: 0, en: 1, pack: false, push: false, began: false, idle: false, dq: false, miss: 0, gap: 0, turn: 0, side: 0 }); b.mind = { t: 0, inp: {} }; b.ball.on = false; } E.setup(s);
}
function close(s) {
  const E = EV[s.ev]; for (const b of s.birds) { b.feats.push(b.res ?? 0); if (!b.began && b.human >= 0 && !b.retired) { b.retired = true; s.say(b, 'Did not start: out of the competition', '#ff7a6a'); } b.pts.push(pointsOf(E, b.res)); b.score = b.pts.reduce((n, v) => n + v, 0); } const top = Math.max(...s.birds.map((b) => b.pts.at(-1))); for (const b of s.birds) if (top > 0 && b.pts.at(-1) === top) s.mark('ring', b.x, 2, b.z, { color: b.color }); s.stage = 'card'; s.stageT = 0; s.skip = false;
}

export const decathlon = {
  name: 'Beakathlon', blurb: 'The ten events of a real decathlon, by the real rules and points tables. Everybody goes at once, and two buttons do everything: hammer one to run, press the other to jump or throw. Each event tells you what to do before it starts.', keys: ['decaRun', 'decaAct', 'decaStick', 'decaSkip'], helps: ['speed', 'accel', 'jump', 'dash', 'steady', 'tank', 'recharge', 'reach', 'glide', 'grip', 'air', 'turn'], unit: 'points', tag: 'Ten events, split screen',
  camera: 'track', free: true, crisp: true, ghosts: true, biome: 'boardwalk', style: 'poster', time: 3000,
  variant(x) { const list = (x?.list ?? LISTS.all).filter((id) => EV[id]); return { ...decathlon, list, time: list.reduce((t, id) => t + most(id) + 25, 0) }; },
  /** run is tapped or held, act is any other button that comes to hand. */
  input: (p) => ({ ...p, runs: !!p.jump, acts: p.keys ? !!(p.fire || p.dash) : !!(p.sq || p.r2 || p.r1 || p.l2 || p.circle) }),
  init(s) { s.list = [...(s.game.list ?? LISTS.all)]; s.k = 0; s.shut = 0; for (const b of s.birds) Object.assign(b, { pts: [], feats: [], ball: { x: 0, y: 0, z: 0, u: 0, on: false }, view: 0 }); open(s); },
  floor: () => 0, bot: () => ({}),
  own(s, b, p, dt) {
    const person = b.human >= 0, w = person ? { ...p } : { runs: false, acts: false, mx: 0, my: 0, ...(s.stage === 'play' ? brain(s, b, dt) : {}) }; b.modeT += dt; b.yawRate = 0; w.ago = Math.min(0.2, Math.max(0, w.ago ?? 0));
    if (person) { w.run = w.runs && !b.held.run; w.act = w.acts && !b.held.act; b.held.run = w.runs; b.held.act = w.acts; } else { w.run = !!w.run; w.act = !!w.act; }
    if (s.stage === 'play') EV[s.ev].own(s, b, w, dt); else { if (person && (w.run || w.act) && s.stageT > 0.7) s.skip = true; if (s.stage === 'card') { b.v = Math.max(0, b.v - dt * 6); b.speed = b.v; } }
  },
  step(s, dt) {
    s.stageT += dt; const E = EV[s.ev], people = s.birds.some((b) => b.human >= 0);
    if (s.stage === 'show') { if (s.skip || s.stageT > (people ? 11 : 0.2)) { s.stage = 'play'; s.stageT = 0; for (const b of s.birds) b.modeT = 0; } return; }
    if (s.stage === 'play') { E.tick?.(s); if (E.step && people && !s.birds.some((b) => b.human >= 0 && b.mode !== 'rest')) for (let i = 0; i < 4 && !E.over(s); i++) { for (const b of s.birds) if (b.mode !== 'rest') decathlon.own(s, b, {}, dt); E.tick(s); }   // nobody at a controller is still jumping: the rest goes by quickly
      if (E.over(s)) { s.after += dt; if (s.after > (people ? 1.8 : 0.1)) close(s); } return; }
    if (s.skip || s.stageT > (people ? 9 : 0.2)) { if (s.k + 1 >= s.list.length) { s.shut = s.time; return; } s.k++; open(s); }
  },
  over: (s) => s.shut > 0, worth: (s, b) => (b.retired ? b.score - 1e5 : b.score), card: (s, b) => (b.retired ? 'Did not finish' : `${b.score}`),
  end(s) { for (const b of s.birds) while (b.pts.length < s.list.length) { b.pts.push(0); b.feats.push(0); } },
  sheet(s) {
    const L = s.list.map((id) => EV[id]), birds = [...s.birds].sort((a, b) => b.score - a.score || a.id - b.id), best = L.map((_, i) => Math.max(1, ...birds.map((b) => b.pts[i] ?? 0)));
    return [{ title: 'Points', color: '#ffd21f', heads: ['', ...L.map((e) => e.short), 'Total'], rows: birds.map((b) => ({ me: b.human >= 0, cells: [b.name, ...L.map((_, i) => b.pts[i] ?? '–'), b.score], colors: [null, ...L.map((_, i) => (b.pts[i] === best[i] ? '#ffd21f' : null))] })) },
      { title: 'Marks', color: '#7ff5c0', heads: ['', ...L.map((e) => e.short)], rows: birds.map((b) => ({ me: b.human >= 0, cells: [b.name, ...L.map((e, i) => (b.feats[i] ? e.show(b.feats[i]).replace(/ s$/, '') : b.feats[i] === 0 ? 'none' : '–'))] })) }];
  },
};
