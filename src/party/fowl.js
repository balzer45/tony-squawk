// Murder Most Fowl: a night at Feathermoor Manor. His Lordship is dead, one of the five portraits did it, and the butler asks the questions. Who knows the answer gets a clue of their own on their phone; who does not has to go through the next room, where a candle may go out.
// Three candles each. Without any a bird is a ghost, which plays on, and two right answers bring it back. After the storm has got in, a mistake costs two candles. At dawn everybody names the murderer, the weapon and the room, and then runs for the door.
import { PACE, SCRIPT, base, choose, fresh, pay, table, title } from './gab.js';
import { ASK, BELLS, CASE, COFFINS, FACTS, GOBLETS, HEADS, PERILS, PERIL_IDS, WHO } from './fowlBank.js';
import { rested, note } from './asked.js';
import { mix } from './feet.js';

const MINT = '#4fe07f', ROSE = '#ff9a8a', GOLD = '#ffd21f', LETTER = ['A', 'B', 'C', 'D'], HUES = ['#ff8ad0', '#6fd3ff', '#ffd21f', '#7ff5a8'];
export const FLAMES = 3, HOURS = { short: 5, normal: 8, long: 12 };
/** How quick a thumb has to be, in hundredths of a second, or how near the line. */
export const LIMIT = { blade: 9, bats: 1000, keys: 1000, mirror: 1100, portrait: 900 }; const KIND = { blade: 'stop', bats: 'count', keys: 'twins', mirror: 'back', portrait: 'odd' };
const alive = (s) => s.birds.filter((b) => !b.ghost), N = (s, i) => s.birds[i]?.name ?? '', and = (L) => (L.length > 2 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L.join(' and '));
/** What the clock says in round h of n: from a quarter past twelve to just before six. */
export const clockAt = (h, n) => { const m = 15 + Math.round((330 * h) / n / 15) * 15; return [Math.floor(m / 60) || 12, m % 60]; };
const SAY = ['Twelve', 'One', 'Two', 'Three', 'Four', 'Five', 'Six'], hourSaid = ([h, m]) => { const a = SAY[h % 12]; return m === 0 ? `${a} o'clock` : m === 15 ? `A quarter past ${a.toLowerCase()}` : m === 30 ? `Half past ${a.toLowerCase()}` : `A quarter to ${SAY[(h % 12) + 1].toLowerCase()}`; };

/** Something this bird did not know yet, or null: [which list, which entry]. */
function clueFor(s, b) { const L = []; CASE.forEach((C, i) => C.forEach((_, k) => { if (k !== s.deed[i] && !b.notes[i].includes(k)) L.push([i, k]); })); if (!L.length) return null; const most = Math.max(...[0, 1, 2].map((i) => L.filter((c) => c[0] === i).length)), M = L.filter((c) => L.filter((o) => o[0] === c[0]).length >= most - 1); return s.rng.pick(M); }
function give(s, b) { const c = clueFor(s, b); if (!c) return ''; b.notes[c[0]].push(c[1]); return CASE[c[0]][c[1]][2]; }
/** One question for everybody. The same question never comes twice, and what nobody here has heard comes first. */
function draw(s) { const left = FACTS.filter((f) => !s.used.asked?.has(f.q)), L = rested(left.length ? left : FACTS, (f) => f.q), f = s.rng.pick(L.length > 60 ? L.slice(0, Math.max(60, L.length >> 1)) : L); (s.used.asked ??= new Set()).add(f.q); note(f.q); return f; }

function* question(s, head) {
  const f = draw(s), four = mix(s.rng, [f.a, ...mix(s.rng, [...f.wrong]).slice(0, 3)]), ok = four.indexOf(f.a); s.birds.forEach((b) => { b.told = ''; b.ok = undefined; b.front = false; });
  const scene = { k: 'quest', q: f.q, cat: f.cat, sub: f.sub, four, ok: -1 }; s.race = true;
  yield { st: 'vote', secs: 22 * PACE[s.o.pace][2], scene, say: head, cue: ['f_ask', ['ask', f.q]], ask: (b) => [{ ...choose(f.q, four.map((t, i) => [t, HUES[i]]), [0, 1, 2, 3]), cat: f.cat, sub: f.sub, bot: (z) => (z.rng.next() < 0.28 + 0.5 * b.skill ? ok : z.rng.int(0, 3)) }], crowd: { q: f.q, cat: f.cat, list: four.map((t, i) => [t, HUES[i]]) } };
  s.race = false; const right = s.birds.filter((b) => b.got[0]?.v === ok).sort((a, b) => a.took - b.took), wrong = s.birds.filter((b) => !right.includes(b)), back = [];
  s.birds.forEach((b) => { b.ok = right.includes(b); b.glad = b.ok ? 1 : -1; b.pick = b.got[0]?.v ?? -1; });
  right.forEach((b, i) => { b.knew++; pay(s, b.id, i ? 300 : 400); s.tell(b, 'driftTier', { tier: i ? 1 : 2 }); b.told = give(s, b) || 'You know everything there is to know'; if (!i && right.length > 1) { const more = give(s, b); if (more) b.told += ` ${more}`; } if (b.ghost && ++b.stir > 1) { b.ghost = false; b.flames = 1; b.stir = 0; b.returns++; back.push(b); } });
  wrong.forEach((b) => { b.told = `It was ${f.a}`; s.tell(b, 'bump'); });
  yield { st: 'show', secs: 5.2, scene: { ...scene, ok, picks: s.birds.map((b) => b.pick) }, say: !right.length ? 'Nobody knew' : !wrong.length ? 'Every one of you was right' : `${and(right.slice(0, 3).map((b) => b.name))}${right.length > 3 ? ' and more' : ''} may have a clue`, cue: [!right.length ? 'f_none' : !wrong.length ? 'f_all' : s.no % 3 ? 'f_right' : 'f_clue'] };
  for (const b of back.slice(0, 1)) yield { cut: ['back', { who: b.id }], cue: ['f_back'] }; return wrong.filter((b) => !b.ghost);
}

/** What everybody in danger has to do. shown: something to remember first. */
function trap(s, id) {
  const [, how] = PERILS[id], late = (b) => !b.got[0], sure = (b, z, a, c) => (z.rng.next() < 0.42 + 0.42 * b.skill ? a : c);
  if (id === 'goblets' || id === 'coffins') { const L = id === 'goblets' ? GOBLETS : COFFINS, bad = s.rng.int(0, 3); return { ask: () => choose(how, L, [0, 1, 2, 3]), hurt: (b, V) => late(b) || b.got[0].v === bad || (id === 'coffins' && V.some((o) => o !== b && o.got[0]?.v === b.got[0].v)), open: { list: L, bad }, why: (b) => (b.got[0] ? L[b.got[0].v][0] : 'Too slow') }; }
  if (id === 'bells' || id === 'floor') { const len = id === 'bells' ? 4 : 5, make = () => Array.from({ length: len }, (_, i) => s.rng.int(0, id === 'bells' ? 3 : 2)), all = [make()], same = (a, b) => a.every((v, i) => v === b[i]); while (all.length < 4) { const w = [...all[0]], i = s.rng.int(0, len - 1); w[i] = (w[i] + s.rng.int(1, id === 'bells' ? 3 : 2)) % (id === 'bells' ? 4 : 3); if (!all.some((o) => same(o, w))) all.push(w); } const M = mix(s.rng, [...all]), ok = M.indexOf(all[0]), word = (w) => w.map((v) => (id === 'bells' ? BELLS[v][0] : ['Left', 'Middle', 'Right'][v])).join(', '); return { shown: all[0], ask: (b) => choose(id === 'bells' ? 'In which order did they ring?' : 'Where did the butler step?', M.map((w, i) => [word(w), HUES[i]]), [0, 1, 2, 3], { bot: (z) => sure(b, z, ok, (ok + 1) % 4) }), hurt: (b) => b.got[0]?.v !== ok, open: { answer: word(all[0]) }, why: (b) => (late(b) ? 'Too slow' : b.got[0].v === ok ? 'Remembered it' : 'Took a wrong turn') }; }
  if (id === 'sums') { const a = s.rng.int(6, 13), b = s.rng.int(3, 9), c = s.rng.int(2, 5), v = (a - 2) * c + b, q = `${a} ghosts, 2 leave, the rest have ${c} chains each, and ${b} chains lie on the floor. How many chains?`, L = mix(s.rng, [v, v + c, v - b, a * c + b].filter((x, i, A) => A.indexOf(x) === i)); while (L.length < 4) L.push(v + 7 + L.length); return { ask: (o) => ({ can: 'num', q, nums: L.map((x) => [`${x}`, x]), bot: (z) => sure(o, z, v, L.find((x) => x !== v)) }), hurt: (o) => o.got[0]?.v !== v, open: { q, answer: `${v} chains` }, q, why: (o) => (late(o) ? 'Too slow' : `Said ${o.got[0].v}`) }; }
  const most = LIMIT[id]; return { ask: (b) => ({ can: 'peck', kind: KIND[id], seed: s.no * 7919 + Math.floor(s.salt * 1e6), q: how, bot: (z) => Math.round(sure(b, z, most * (0.35 + 0.5 * z.rng.next()), most * 1.5)) }), hurt: (b) => (b.got[0]?.v ?? 1e9) > most, open: {}, why: (b) => (late(b) ? 'Too slow' : id === 'blade' ? (b.got[0].v <= most ? 'Right on the line' : 'Missed the line') : `${(b.got[0].v / 100).toFixed(1)} seconds`) };
}
function* peril(s, V, id) {
  const [room, how, secs] = PERILS[id], T = trap(s, id), ids = V.map((b) => b.id), scene = { k: 'peril', id, room, how, who: ids }; V.forEach((b) => { b.front = true; b.told = ''; });
  yield { st: 'title', secs: 4.6, scene, say: V.length > 3 ? `${V.length} of you, this way please` : `${and(V.map((b) => b.name))}, this way please`, cue: ['f_wrong', `p_${id}`] };
  if (T.shown) yield { st: 'read', secs: 1.2 + T.shown.length * 0.95, scene: { ...scene, shown: T.shown }, say: 'Watch closely', cue: [] };
  yield { st: 'work', secs: secs * Math.max(1, PACE[s.o.pace][2]), scene: { ...scene, on: true, q: T.q }, say: V.length > 1 ? 'Save yourselves!' : `Save yourself, ${V[0].name}!`, cue: [], ask: (b) => [ids.includes(b.id) ? { ...T.ask(b), say: 'Save yourself!' } : choose(V.length > 1 ? 'Will all of them make it?' : `Will ${V[0].name} make it?`, [['Yes', MINT], ['No', ROSE]], [1, 0], { say: 'You are safe. Place your bet' })], crowd: { q: V.length > 1 ? 'Will all of them make it?' : `Will ${V[0].name} make it?`, list: [['Yes', MINT], ['No', ROSE]] } };
  const hurt = V.filter((b) => T.hurt(b, V)), rows = V.map((b) => ({ id: b.id, hurt: hurt.includes(b), lost: Math.min(b.flames, s.grim ? 2 : 1), why: T.why(b) })), all = hurt.length ? 0 : 1, dead = [];
  for (const b of s.birds) { if (ids.includes(b.id)) continue; const won = b.got[0]?.v === all; b.glad = won ? 1 : 0; if (won) { pay(s, b.id, 100); b.told = 'Your bet was right. 100 points'; } else b.told = ''; }
  for (const b of V) { if (hurt.includes(b)) { const lost = Math.min(b.flames, s.grim ? 2 : 1); b.flames -= lost; b.glad = -1; s.tell(b, 'hurt'); b.told = b.flames ? `${lost > 1 ? 'Two candles go out' : 'A candle goes out'}. ${b.flames} left` : 'You are a ghost now. Two right answers bring you back'; if (!b.flames) { b.ghost = true; b.stir = 0; b.deaths++; dead.push(b); } } else { b.glad = 1; b.close++; pay(s, b.id, 150); b.told = 'You made it. 150 points'; s.tell(b, 'driftTier', { tier: 1 }); } b.ok = !hurt.includes(b); }
  yield { st: 'show', secs: 4.8, scene: { ...scene, rows, open: T.open }, say: !hurt.length ? 'Not a feather out of place' : hurt.length === V.length && V.length > 1 ? 'Nobody came through that unhurt' : `${and(hurt.map((b) => b.name))}${hurt.length > 1 ? s.grim ? ' pay with candles' : ' lose a candle each' : s.grim ? ' pays with candles' : ' loses a candle'}`, cue: [dead.length ? 'f_dead' : hurt.length ? 'f_hurt' : 'f_safe'] };
  for (const b of dead.slice(0, 1)) yield { cut: ['gone', { who: b.id }], cue: s.birds.filter((o) => o.ghost).length === 1 ? ['f_ghost'] : [] }; s.birds.forEach((b) => { b.front = false; });
}

/** Halfway through the night everybody may look into one other notebook. */
function* seance(s) {
  yield { cut: ['storm', {}], cue: [] }; yield { ...title(s, 'The séance', 'The lamps go out. Whose notebook do you want to look into?'), cue: ['f_half'] };
  yield { st: 'vote', secs: 20 * PACE[s.o.pace][2], scene: { k: 'title', big: 'Everybody, close your eyes', small: 'Except for one quick look into somebody else\'s notes', busy: true }, say: 'Look at your phone', cue: ['f_seance'], ask: (b) => [choose('Whose notebook do you look into?', s.birds.filter((o) => o !== b).map((o) => [o.name, o.color, `${o.notes.flat().length} clues`]), s.birds.filter((o) => o !== b).map((o) => o.id))] };
  const was = s.birds.map((b) => b.notes.map((L) => [...L])), looked = s.birds.map(() => 0); for (const b of s.birds) { const o = b.got[0]?.v; if (o === undefined) { b.told = 'You kept your eyes closed. How decent'; continue; } looked[o]++; const L = was[o].flatMap((K, i) => K.filter((k) => !b.notes[i].includes(k)).map((k) => [i, k])); if (!L.length) { b.told = 'There was nothing in it that you did not know'; continue; } const [i, k] = s.rng.pick(L); b.notes[i].push(k); b.told = CASE[i][k][2]; b.glad = 1; }
  yield { st: 'show', secs: 6, scene: { k: 'title', big: Math.max(...looked) > 1 ? `${N(s, looked.indexOf(Math.max(...looked)))} had the most visitors` : 'Somebody turned a page', small: 'What you saw is on your phone' }, say: 'The lamps are on again', cue: ['f_clue'] };
}

function* finale(s) {
  yield { ...title(s, 'The accusation', 'One of the portraits did it. Who, with what, and where?'), scene: { k: 'case' }, cue: ['f_accuse'] };
  yield { st: 'work', secs: 50 * PACE[s.o.pace][2], scene: { k: 'case', busy: true }, say: 'Name the murderer on your phone', cue: [], ask: (b) => CASE.map((C, i) => { const L = C.map((_, k) => k).filter((k) => !b.notes[i].includes(k)); return choose(ASK[i], L.map((k) => [C[k][0], C[k][1]]), L, { say: `${HEADS[i]}, ${i + 1} of 3` }); }) };
  const G = s.birds.map((b) => b.got.map((g) => g?.v ?? -1)); s.guess = G; s.birds.forEach((b) => { b.told = ''; b.solved = 0; }); const open = [false, false, false];
  for (const i of [2, 1, 0]) {
    yield { st: 'read', secs: 3, scene: { k: 'case', open: [...open], at: i }, say: ASK[i], cue: [i ? 'f_drum' : 'f_culprit'] }; open[i] = true; if (!i) yield { cut: ['culprit', { n: s.deed[0], name: WHO[s.deed[0]][0] }], cue: [] };
    const hit = s.birds.filter((b) => G[b.id][i] === s.deed[i]); s.birds.forEach((b) => { b.glad = hit.includes(b) ? 1 : -1; b.ok = hit.includes(b); b.told = b.ok ? 'You were right. 600 points' : 'That was not it'; }); hit.forEach((b) => { pay(s, b.id, 600); b.solved++; s.tell(b, 'driftTier', { tier: 2 }); });
    yield { st: 'show', secs: i ? 4.4 : 6, scene: { k: 'case', open: [...open], at: i, hit: hit.map((b) => b.id) }, say: hit.length ? `${CASE[i][s.deed[i]][0]}! ${hit.length > 3 ? `${hit.length} of you` : and(hit.map((b) => b.name))} knew it` : `${CASE[i][s.deed[i]][0]}! Nobody knew`, cue: i ? [] : [s.birds.some((b) => b.solved === 3) ? 'f_solved' : 'f_unsolved'] };
  }
  const lit = alive(s).filter((b) => b.flames); s.birds.forEach((b) => { b.told = b.ghost ? 'Ghosts have no candles' : `${b.flames} ${b.flames === 1 ? 'candle' : 'candles'}: ${b.flames * 200} points`; b.ok = undefined; }); lit.forEach((b) => pay(s, b.id, b.flames * 200)); yield { ...table(s), scene: { k: 'table', flames: true }, say: lit.length ? '200 points for every candle that still burns' : 'Not one candle is left', cue: ['f_candles'] };
  yield { cut: ['dawn', {}], cue: [] }; s.birds.forEach((b) => { b.told = ''; }); s.dawn = true; yield { ...title(s, 'Run for the door!', 'Tap as fast as you can. Ghosts may run as well'), cue: ['f_run'] };
  yield { st: 'work', secs: 16, scene: { k: 'title', big: 'Run!', small: 'Tap, tap, tap', go: true }, say: 'Out, out, out!', cue: [], ask: (b) => [{ can: 'peck', kind: 'mash', seed: 7, q: 'Run for the door!', bot: (z) => Math.round(420 * (1.7 - 0.7 * b.skill) + z.rng.range(-90, 90)) }] };
  const L = s.birds.map((b) => [b.id, b.got[0]?.v ?? 9999]).sort((a, b) => a[1] - b[1]), P = [500, 350, 250, 180, 120, 80, 50, 30], rows = L.map(([i, v]) => { const place = L.filter(([, q]) => q < v).length, pts = v >= 9000 ? 0 : pay(s, i, P[place]), b = s.birds[i]; b.glad = pts ? 1 : -1; if (!place && pts) b.fled++; b.told = pts ? `Out of the door as number ${place + 1}. ${pts} points` : 'The door closed right in front of you'; return { id: i, v, pts, text: v >= 9000 ? 'Still inside' : `${(v / 100).toFixed(2)} s` }; }); yield { st: 'show', secs: 5, scene: { k: 'race', q: 'Out of the front door', rows }, say: rows[0].pts ? `${N(s, rows[0].id)} is out first!` : 'Nobody made it to the door', cue: ['f_out'] };
}

/** The whole night. A short film (cut) may bring a line of the butler with it. */
function* night(s) {
  yield { ...title(s, 'His Lordship is dead', 'One of the five portraits did it. But which one, with what, and where?'), secs: 6.5, scene: { k: 'case', intro: true }, cue: ['f_case'] }; yield { ...title(s, 'The rules of the house', 'A right answer earns a clue. A wrong one leads into the next room, where a candle may go out'), secs: 6.5, cue: ['f_rules'] };
  const n = HOURS[s.o.len], half = Math.ceil(n / 2); let bag = [];
  for (let h = 1; h <= n; h++) {
    if (!bag.length) bag = mix(s.rng, [...PERIL_IDS]); const id = bag.pop(); s.clock = clockAt(h, n); const V = yield* question(s, hourSaid(s.clock)); if (V.length) yield* peril(s, V, id); if (h === half && s.birds.length > 1) { yield* seance(s); yield { ...table(s), cue: [] }; }
    if (h === half) { s.grim = true; yield { ...title(s, 'The storm is in the house', 'From now on every mistake costs two candles'), cue: ['f_grim'] }; }
  }
  s.clock = [6, 0]; yield* finale(s);
}
SCRIPT.fowl = night;

const AWARDS = { solvedAll: ['Master Detective', () => 'Named the murderer, the weapon and the room'], knew: ['The Clever One', (n) => `Knew ${n} ${n === 1 ? 'answer' : 'answers'}`], close: ['Nine Lives', (n) => `Came through ${n} ${n === 1 ? 'room' : 'rooms'} unhurt`], fled: ['Fastest Feet', () => 'First out of the front door'], returns: ['Back from the Dead', (n) => (n > 1 ? `${n} times` : 'Death was only a visit')], deaths: ['The Late Guest', () => 'Haunted the house most'] };
function awards(s) { const had = new Set(), L = []; s.birds.forEach((b) => { b.solvedAll = b.solved === 3 ? 1 : 0; }); for (const [k, [name, why]] of Object.entries(AWARDS)) { const v = Math.max(...s.birds.map((b) => b[k])); if (v < 1) continue; const b = s.birds.find((o) => o[k] === v && !had.has(o.id)); if (b) { had.add(b.id); L.push({ name, by: b.id, why: why(v) }); } } return L.slice(0, 3); }

export const fowlGame = {
  ...base, plain: true, name: 'Murder Most Fowl', short: 'A mansion, a murder, and a butler with questions', blurb: 'His Lordship is dead, and one of the portraits did it. Answer the butler\'s questions for clues, get through the rooms alive, and name the murderer at dawn.', least: 1, tag: 'Survive the night', biome: 'swamp', style: 'liquid', awards,
  meet: ['Came for the free dinner', 'Has an alibi. Several, in fact', 'Heard a noise in the cellar', 'Was told there would be cake', 'Is afraid of the dark, a little', 'Never liked his Lordship'],
  init(s) { s.deed = CASE.map((C) => s.rng.int(0, C.length - 1)); s.clock = [12, 0]; s.dawn = s.grim = false; s.birds.forEach((b) => Object.assign(b, { flames: FLAMES, ghost: false, notes: [[], [], []], told: '', ok: undefined, took: 0, pick: -1, front: false, stir: 0, knew: 0, close: 0, fled: 0, returns: 0, deaths: 0, solved: 0, solvedAll: 0 })); base.init(s); },
  step(s, dt) { if (s.race) for (const b of s.birds) { if (!b.ready) b.took = s.span - s.left; } base.step(s, dt); },
  view(s, b) {
    const v = base.view(s, b); if (s.phase !== 'play' || s.stage === 'hello') return v; v.pins = Array.from({ length: FLAMES }, (_, i) => ['#ffb84f', i < b.flames && !b.ghost]); if (v.can) return v;
    if (b.told && s.stage !== 'cut') { v.say = s.stage === 'show' && b.ok !== undefined ? (b.ok ? 'Well done' : 'Oh dear') : v.say; v.q = b.told; if (b.ok !== undefined && s.stage === 'show') v.hit = b.ok; } else delete v.hit; if (b.notes.some((L) => L.length)) v.notes = CASE.map((C, i) => [HEADS[i], C.map((c, k) => [c[0], b.notes[i].includes(k) ? 1 : 0])]); return v;
  },
  final: (s) => `${s.ranked[0].name} survives the night!`,
};
