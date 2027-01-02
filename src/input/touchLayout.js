// Which buttons a touch screen shows, and what is written on them, for everything that can be played. No page in here, so the tests can read it.
// Every button is a button of a controller. What a game does with that button on a controller, it does with it on the glass.
import { ACTS } from '../hangout/acts.js';
import { PITCHES } from '../party/parkBall.js';
import { GAMES } from '../party/games.js';
import { cutting } from '../party/cut.js';
import { filming } from '../party/film.js';

export const SIGN = { X: '✕', C: '○', S: '□', T: '△', L1: 'L1', R1: 'R1', L2: 'L2', R2: 'R2', L3: 'L3', R3: 'R3', U: '▲', D: '▼', L: '◀', R: '▶', M: '', P: '❚❚' };
const ARROWS = [['L', ''], ['D', ''], ['U', ''], ['R', '']], FIELDS = { jump: 'X', circle: 'C', sq: 'S', tri: 'T', l1: 'L1', r1: 'R1', l2: 'L2', r2: 'R2', r3: 'R3', pad: 'M' }, ICONS = ['jump', 'circle', 'sq', 'tri', 'r1'];
const NAMED = { Cross: 'X', Circle: 'C', Square: 'S', Triangle: 'T', L1: 'L1', R1: 'R1', L2: 'L2', R2: 'R2' };
const cap = (t) => t[0].toUpperCase() + t.slice(1);

/** One layout: arc is the thumb's fan of buttons, the nearest first; face is the diamond of a controller with its shoulders beside it. right: what the free right side of the screen does, turn the view ('look') or be the right stick ('stick'). push: what leaning past the edge of the left stick holds down. */
const arc = (buttons, more = {}) => ({ shape: 'arc', stick: true, right: null, push: '', buttons, top: [], ...more });
const face = (words, more = {}) => ({ shape: 'face', stick: true, right: 'stick', push: 'R2', buttons: ['X', 'C', 'S', 'T', 'L2', 'R2', 'R1', 'L1'].map((b) => [b, words[b] ?? '', idle(words, b) ? 'gone' : '']), top: [], ...more, ...('more' in more && !more.more ? {} : { more: [...['L1', 'R1', 'L2', 'R2'].filter((b) => idle(words, b)).map((b) => [b, '']), ...(more.more ?? [...ARROWS, ['L3', ''], ['R3', ''], ['M', '']])] }) });
/** A shoulder without a word, while others have one, waits under More. */
const idle = (words, b) => b[1] > 0 && !words[b] && Object.values(words).some(Boolean);

/** A film: a tap anywhere will do. */
const SKIP = arc([['X', 'Skip']], { stick: false, tiles: [{ b: 'X', x: -1e4, y: -1e4, w: 2e4, h: 2e4 }] });

/** The small games, by what their rules card lists. */
const MOVES = {
  jump: ['X', 'Jump'], glide: null, launch: ['X', 'Launch'], drop: null, flap: ['C', 'Flap'], dash: ['C', 'Dash'], dodge: ['C', 'Dodge'], boing: ['X', 'Bounce'], bonk: ['X', 'Bonk'], countUp: ['X', '+1'], countDown: ['C', '−1'], pumpUp: ['X', 'Pump'], knot: ['C', 'Tie off'], quick: ['X', 'Now!'], dropSlab: ['X', 'Drop'], rackShot: ['S', 'Shoot'], jamGo: ['S', 'Jump, slam'], grab: ['X', 'Press'], cast: ['X', 'Cast, reel'], reel: null,
  light: ['S', 'Hit'], heavy: ['T', 'Heavy'], block: ['L2', 'Block'], dive: ['X', 'Jump'], swingGolf: ['X', 'Swing'], clubGolf: [['L1', 'Club −'], ['R1', 'Club +']], superGolf: ['T', 'Power'], viewGolf: ['L2', 'Above'], spinGolf: null, aimGolf: null, decaRun: ['X', 'Run'], decaAct: ['S', 'Jump, throw'], decaSkip: null, decaStick: null,
  tnTop: ['X', 'Topspin'], tnSlice: ['C', 'Slice'], tnFlat: ['S', 'Flat'], tnLob: ['T', 'Lob'], tnSave: ['L1', 'Dive'], tnHot: ['R1', 'Hot shot'], tnServe: null, tnMove: null, move: null, roll: null, steer: null, steerRun: null, soar: null, spot: null, jamPick: null, look: null, secret: null, arrows: null, sprint: null,
};
function small(id) {
  const G = GAMES[id], L = []; for (const k of G.keys) { const m = MOVES[k]; for (const b of m ? (Array.isArray(m[0]) ? m : [m]) : []) if (!L.some(([q]) => q === b[0])) L.push(b); }
  return arc(L, { right: G.keys.includes('look') ? 'look' : null, push: G.keys.includes('sprint') ? 'R2' : '', stick: G.keys.some((k) => MOVES[k] === null && !['glide', 'drop', 'reel', 'arrows', 'decaSkip', 'tnServe'].includes(k)) });
}
/** For a game or a place that is steered by words on its own screen: what is written there goes on the buttons. */
const said = (list) => Object.fromEntries((list ?? []).filter(([k]) => FIELDS[k]).map(([k, t]) => [FIELDS[k], cap(t.replace(/^Hold: |^and shoot: |^and ○: |^and a base: /, ''))]));
/** An attraction says at the bottom of the screen what its buttons do. */
export function ride(id) {
  const L = []; for (const line of ACTS[id].keys) { const at = line.indexOf(':'), keys = line.slice(0, at), word = cap(line.slice(at + 1).trim()); if (/then/.test(keys)) continue; for (const [, k] of keys.matchAll(/\b(Cross|Circle|Square|Triangle|L1|R1|L2|R2)\b/g)) if (k !== 'L1' && !L.some(([b]) => b === NAMED[k])) L.push([NAMED[k], word]); }
  return arc(L, { right: 'look', top: [['L1', 'Hold: leave']] });
}

const DUEL = { a: [['R2', 'Fire', 'hot'], ['L2', 'Aim', 'keep'], ['X', 'Jump'], ['C', 'Crouch'], ['S', 'Reload'], ['R1', 'Throw'], ['T', 'Swap']], top: [['R', 'Loadout', 'wide']], more: [['R3', 'Peck'], ['L', ''], ['U', '']] };
function shooter(s, b) {
  const isle = s?.id === 'royale', B = DUEL.a.map((q) => [...q]); if (b?.fly) return arc([['X', 'Wings'], ['C', 'Dive']], { right: 'look', top: [['R', 'Map']] });
  if (isle) { B[4][1] = 'Take, reload'; B.push(['L1', 'Heal']); } else if (b?.perks?.length) B.push(['L1', 'Streak', 'gold']);
  return arc(B, { right: 'look', aim: true, top: isle ? [['R', 'Map']] : DUEL.top, more: DUEL.more });
}
function court(s, b) {
  const more = [['L', 'Coach'], ['D', 'Bench'], ['U', 'Camera'], ['R', 'Rebounds'], ['M', 'Timeout'], ['R3', 'Takeover'], ['L3', 'Roll']]; if (!b) return face({}, { more });
  if (s.show?.st === 'fight') return face({ S: 'Jab', T: 'Haymaker', L2: 'Block', C: 'Dodge' }, { more }); if (b.board || s.pause > 0) return face({ X: 'Ready' }, { more, open: true });
  const mine = s.ball?.by === b.id, ours = s.side === b.team; return face(mine ? { S: 'Shoot', X: 'Pass', C: 'Bounce', T: 'Lob', L2: 'Shield', R2: 'Sprint', R1: 'Icons', L1: 'Play' } : ours || s.tip ? { X: s.tip ? 'Jump' : 'Call for it', T: s.tip ? 'Jump' : 'Lob me', C: 'Screen', L2: 'Box out', R2: 'Sprint', R1: 'Icons', L1: 'Play' } : { S: 'Steal', X: 'Swap', T: 'Block', C: 'Charge', L2: 'Guard', R2: 'Sprint', R1: 'Icons', L1: 'Double' }, { more });
}
function park(s, b, help) {
  const W = said(help), at = s.play, D = s.del ?? {}, arm = b && s.birds?.[s.arm?.[1 - s.bat]] === b; if (arm && at === 'sign' && D.st !== 'go' && D.st !== 'aim') { b.kit?.forEach((k, i) => { W[FIELDS[ICONS[i]]] = PITCHES[k]?.short ?? ''; }); W.L1 = '+○ walk'; } else if (at === 'live' && b?.team === s.bat) Object.assign(W, { C: '1st', T: '2nd', S: '3rd', X: 'Home' }); return face(W);
}
/** The simple ball game in the yard. */
const yard = (s, b) => arc(b?.team === s.bat ? [['X', 'Swing, run']] : s.hold === b ? [['X', 'Home'], ['C', '1st'], ['T', '2nd'], ['S', '3rd']] : s.pitcher === b && ['walk', 'set', 'pitch'].includes(s.play) ? [['X', 'Fast'], ['S', 'Curve'], ['T', 'Slow']] : [['X', 'Jump'], ['C', 'Dash']], { push: 'R2' });
function car(s, b, auto) {
  const M = b?.mind, grand = (s.track?.kind ?? s.id) === 'grand' || s.id === 'formula', by = M?.assists?.gears === false; if (['film', 'cheer'].includes(s.flag)) return SKIP;
  if (s.flag === 'plan' || (M?.stop && b.job)) return arc([['X', 'Start'], ...ARROWS], { stick: false, shape: 'plan' }); if (s.caution?.step === 'choose') return arc([['X', 'Pit'], ['C', 'Stay out']], { stick: false }); if (b?.job) return face({ X: '', S: '', R1: '', C: '' }, { right: null, push: '', more: undefined });
  return arc([...(auto ? [] : [['R2', 'Gas', 'gold']]), ['L2', 'Brake', 'hot'], ...(grand ? [['C', 'Boost', 'gold'], ['T', 'Wing']] : []), ...(by ? [['X', 'Gear +'], ['S', 'Gear −']] : []), ['R1', b?.pitReq ? 'Stay out' : 'Pit stop']], { slide: true, gas: true, top: [['R3', 'Cam']], more: [...ARROWS, ['L1', 'Look back']] });
}
/** On foot, running and talking in the hangouts and the open city. */
function street(ses, b) {
  const s = ses.sim, city = !!s.place?.city, map = ses.finder?.at?.(b); if (!b) return arc([['S', 'Use']], { right: 'look' });
  if (map?.open) return arc([['X', 'Go there', 'gold'], ['C', 'Close'], ['T', 'Voice'], ['R2', 'Closer'], ['L2', 'Further'], ['R1', 'Next kind'], ['L1', 'Last kind']], { top: [], more: ARROWS });
  if (b.talk) return arc([['X', b.talk.ask && b.talk.i + 1 >= b.talk.lines.length ? 'Say it' : 'Next', 'gold'], ['C', 'Leave'], ...(b.talk.shop ? [['T', 'Shop']] : [])]); if (b.act) return ride(b.act.id); if (b.rod) return arc([['X', b.rod.st === 'fight' ? 'Reel' : 'Cast, hook', 'gold'], ['C', 'Put away']]);
  const o = s.court?.ball, ball = o && o.by === b.id; if (ball) return arc([['S', 'Shoot', 'gold'], ['X', 'Pass'], ['C', 'Dribble'], ['L1', 'Lob']], { right: 'look', push: 'R2' });
  const mode = ['T', b.walk ? 'Hold: run' : 'Hold: walk'], top = city ? [['M', 'Map']] : [], near = b.near || b.hold;
  if (b.race) return arc([['R1', 'Drift', 'cool'], ['X', 'Nitro', 'gold'], ['L2', 'Brake', 'hot'], ['S', 'Use'], ['L1', 'Shoot']], { slide: true, drive: true, right: 'look', top: [...top, mode], more: [['U', 'Gun'], ['L', ''], ['R', ''], ['D', '']] });
  if (b.arm?.out) return arc([['R2', 'Fire', 'hot'], ['L2', 'Aim', 'keep'], ['X', 'Jump'], ['C', 'Roll'], ['R1', b.cover ? 'Leave cover' : 'Cover'], ['L1', 'Throw'], ['S', 'Use']], { right: 'look', aim: true, top: [...top, ['U', 'Put away'], ['R', 'Next gun']], more: [['L', ''], ['T', '']] });
  return arc([['S', b.near?.label ? 'Use, talk' : 'Use', near ? 'gold' : ''], ['X', 'Jump'], ['C', 'Dash'], ...(city ? [['L1', 'Punch', 'hot'], ['L2', 'Block'], ...(b.byCover || b.cover ? [['R1', b.cover ? 'Leave cover' : 'Cover']] : [])] : [['T', 'Dance']])], { right: 'look', push: 'R2', top: city ? [...top, ['U', 'Gun'], mode] : top, more: city ? ARROWS : undefined });
}
/** What the glass shows for this session and the bird in the first seat. help: the words the game's own screen has for its buttons. Null: nothing at all, because the game has buttons of its own. */
export function layoutOf(ses, { auto = true } = {}) {
  const s = ses?.sim; if (!s) return null; const b = ses.humans?.find((q) => q.human === 0), id = ses.id ?? s.id;
  if (ses.ctx === 'hang') return street(ses, b); if (ses.ctx === 'resort') return arc([['S', 'Use, ride', 'gold'], ['X', 'Jump'], ['C', 'Dash, get off'], ['T', 'Dance, view']], { right: 'look', push: 'R2', more: ARROWS });
  if (!ses.party && ses.ctx !== 'crib') return arc([...(auto ? [] : [['R2', 'Gas', 'gold']]), ['R1', 'Drift', 'cool'], ['X', 'Nitro', 'gold'], ['L2', 'Brake', 'hot']], { slide: true, gas: true, top: [['U', 'Cam']], more: [['S', 'Look back'], ['T', 'Honk'], ['D', 'Reset']] });
  return gameLayout(id, s, b, { auto, help: ses.help?.[0], tiles: ses.tiles });
}
export function gameLayout(id, s, b, { auto = true, help, tiles } = {}) {
  const G = GAMES[id]; if (!G || id === 'kingdom' || G.web) return null;
  if (filming(s) || cutting(s)) return SKIP;
  if (id === 'ops' || id === 'royale') return shooter(s, b); if (G.motor || id === 'flockcar' || id === 'formula') return car(s, b, auto); if (id === 'hoops') return court(s, b); if (id === 'soccer') return face(said(help)); if (id === 'flootball') return tiles?.length ? arc([], { shape: 'tiles', stick: false, tiles, top: [...(tiles.flip ? [['R2', 'Flip']] : []), ...(tiles.more ? [['U', '▲'], ['D', '▼']] : [])] }) : face(said(help));
  if (id === 'baseball') return s.how ? park(s, b, help) : yard(s, b); if (id === 'danceOff' || id === 'echo') return arc(ARROWS, { shape: 'arrows', stick: false }); if (id === 'tennis') return { ...face({ X: 'Topspin', C: 'Slice', S: 'Flat', T: 'Lob', L1: 'Dive', R1: 'Hot shot' }, { right: null, push: '', more: undefined }), buttons: [['X', 'Topspin'], ['C', 'Slice'], ['S', 'Flat'], ['T', 'Lob'], ['R1', 'Hot shot'], ['L1', 'Dive']] };
  if (id === 'quiz') return tiles?.length ? arc([], { shape: 'tiles', stick: false, tiles }) : s.stage === 'pick' ? arc([['X', 'Pick']]) : arc([['X', ['read', 'open'].includes(s.stage) ? 'Buzz' : 'Next', 'gold']], { stick: false }); if (id === 'who') return { ...face({}, { right: null, push: '', more: undefined }), buttons: [['X', '▼'], ['C', '▶'], ['S', '◀'], ['T', '▲']] };
  return small(id);
}
export { MOVES };
