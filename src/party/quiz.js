// Flamingenius, the trivia show: a board of clues, a buzzer for everybody, two secret wagers and a last clue. Or one controller that goes round.
// No drawing here: quizSet.js has the studio, quizHUD.js the board and the clues.
import { twins, worn } from './asked.js';
import { cut, passed } from './cut.js';
import { FILM, presenting } from './film.js';
import { LEVELS, TOPICS, age, columns, akin, echo, shelfOf } from './quizPool.js';
import { about } from './quizAbout.js';
import { whatIs } from './quizTopics.js';
import { hit, line, mix } from './feet.js';

export { LEVELS, TOPICS };
/** [name, note, boards, categories, rows of the bank that are used, is there a last clue] */
export const SHOWS = { short: ['One small board', 'Twelve clues and the last one', 1, 4, [0, 2, 4], true], normal: ['One full board', 'Thirty clues and the last one', 1, 6, [0, 1, 2, 3, 4], true], long: ['The whole show', 'Two boards, the second worth double, and the last one', 2, 6, [0, 1, 2, 3, 4], true], dash: ['A dash', 'Eight clues', 1, 4, [0, 2], false] };
export const HOW = { buzz: ['Everybody has a buzzer', 'The fastest gets the clue. Every player needs a phone, a controller or a side of the keyboard'], each: ['Everybody answers', 'No buzzer and no hurry: everybody picks an answer to every clue, and a wrong one costs nothing'], pass: ['Pass the controller', 'One controller for everybody. You take turns, each with your own clues'] };
const local = (b) => b.human >= 0 && b.human < 4, secs = (t) => Math.max(2.2, 1.2 + t.length * 0.068);   // as long as it takes to read it out loud
/** How long to wait for a buzz that was earlier but came by a slower road. */
const GRACE = (s) => (s.birds.some((b) => b.human > 3) ? 0.2 : 0.09);
/** Seconds before the light at which every buzzer ticks once, so that hands and ears know it is coming. */
export const TICKS = [1.5, 1, 0.5];
const WAGER = [['A little', 0.1], ['A quarter', 0.25], ['Half', 0.5], ['Everything', 1]];
export const pot = (b, least) => Math.max(least, b.score);
export const stakes = (b, least) => WAGER.map(([n, k]) => [n, Math.max(100, Math.round((pot(b, least) * k) / 100) * 100)]);

/** A clue with its answers shuffled; ok is where the right one went. */
const clue = (r, row, cat, v) => { const [q, a, wrong] = row, four = mix(r, [a, ...wrong]); return { q, cat, sub: about(row, cat) || whatIs(cat), v, four, ok: four.indexOf(a), done: false }; };
const bankOf = (s) => columns(s.show.level, s.show.topic);   // looked up, never kept in s: a LAN game sends everything that is in there
function chooseCats(s, n) {
  const old = new Map(bankOf(s).map((c, i) => [i, worn(c[2], age, echo)])), rest = (L) => L.sort((a, b) => old.get(a) - old.get(b));   // what was asked in earlier games on this computer waits its turn
  // There are far more columns about the parks than about songs. So the subjects take turns, and the parks do not fill every board.
  const B = bankOf(s), turns = mix(s.rng, [...new Set(B.map((c) => c[1]))]), nth = {}, rank = new Map(), all = rest(mix(s.rng, B.map((c, i) => i).filter((i) => !s.used.includes(i)))), took = [], per = {}; for (const i of all) { const g = B[i][1]; rank.set(i, (nth[g] = (nth[g] ?? 0) + 1) * 100 + turns.indexOf(g)); } all.sort((a, b) => rank.get(a) - rank.get(b));
  const like = (i) => [...s.used, ...took].some((k) => B[k][2].some((x) => B[i][2].some((y) => akin(x, y, true))));   // two columns with much the same clue in them never meet in one show, if there are others
  // Subjects the players picked themselves come first, the least heard ones before the others. Two that ask the very same thing never meet, so then one of them stays home.
  if (s.show.topic === 'own' && s.show.own?.length) { const own = new Set(s.show.own), L = rest(mix(s.rng, all.filter((i) => own.has(B[i][0])))), same = (i) => [...s.used, ...took].some((k) => B[k][2].some((x) => B[i][2].some((y) => twins(x[0], y[0])))); for (const ok of [(i) => !like(i), (i) => !same(i)]) for (const i of L) if (took.length < n && !took.includes(i) && ok(i)) { took.push(i); per[B[i][1]] = (per[B[i][1]] ?? 0) + 1; } }
  for (const [most, shy, far] of [[1, 1, 4e5], [2, 1, 4e5], [3, 1, 4e5], [1, 1, 1e6], [2, 1, 1e6], [9, 1, 1e6], [1, 1, 1e99], [2, 1, 1e99], [9, 1, 1e99], [9, 0, 1e99]]) for (const i of all) { const g = B[i][1]; if (old.get(i) < far && took.length < n && !took.includes(i) && (per[g] ?? 0) < most && !(shy && like(i))) { took.push(i); per[g] = (per[g] ?? 0) + 1; } }
  /* far: under 4e5 not one answer in it was heard before, under a million not one clue was (worn in asked.js) */
  // A small set of questions may run out of categories. Then the oldest ones come round again.
  if (took.length < n) for (const i of rest(mix(s.rng, bankOf(s).map((c, k) => k).filter((k) => !took.includes(k))))) if (took.length < n) took.push(i);
  s.used.push(...took); return mix(s.rng, took);
}
function newBoard(s) {
  const [, , , n, rows] = SHOWS[s.show.len]; s.round++; s.board = chooseCats(s, n).map((i) => ({ name: bankOf(s)[i][0], shelf: shelfOf(bankOf(s)[i]), list: rows.map((k) => clue(s.rng, bankOf(s)[i][2][k], bankOf(s)[i][0], 200 * (k + 1) * s.round)) })); s.first = true;
  if (!s.pass && s.show.how !== 'each') { const spots = mix(s.rng, s.board.flatMap((c) => c.list.slice(1))); spots.slice(0, SHOWS[s.show.len][5] ? s.round : 0).forEach((q) => { q.twice = true; }); }
}
const first = (s) => { go(s, 'board', 3.6); host(s, s.pass ? 'One controller, everybody in turn' : 'Tonight\'s board'); };
/** A dearer clue may name the answer of a cheaper one in its column ("Tokyo DisneySea opened in this year"). It waits until the cheaper one has been played. */
const bare = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(), names = (q, a = '') => { const p = bare(a).replace(/^(a|an|the) /, ''); return p.length > 3 && ` ${bare(q)} `.includes(` ${p} `); };
export const waits = (list, q) => !q.done && list.slice(0, list.indexOf(q)).some((p) => !p.done && names(q.q, p.four[p.ok]));
const free = (list, q) => !q.done && !waits(list, q);
const open = (s) => s.board.flatMap((c) => c.list).filter((q) => !q.done), go = (s, stage, t) => { s.stage = stage; s.left = s.span = t; s.no = (s.no ?? 0) + 1; };
const host = (s, text, color = '#ffd21f') => { s.line = { text, color }; }, turnOf = (s) => s.birds[s.turn];
/** How likely a computer knows it: easy clues first, better players more often. The harder bank is harder for them too. */
const knows = (s, b, q) => { const hard = (q.v / 200 / s.round - 1) / 4 + { easy: 0, hard: 0.15, tough: 0.35, expert: 0.35 }[s.show.level]; return Math.min(0.96, 0.22 + b.skill * 0.78 - hard * (0.42 - b.skill * 0.22)); };

const nextBoard = (s) => { newBoard(s); host(s, 'A new board, and everything is worth double'); go(s, 'board', 2.6); };
/** The subjects of a new board, one after another, each with what it is about. */
/* A beat after the last word, so that everybody can take it in before the next one comes. */
export const BEAT = 2.4;
function introduce(s) { s.nth++; const c = s.board[s.nth]; if (!c) { toPick(s); return; } s.introAt = s.time; host(s, `Subject ${s.nth + 1} of ${s.board.length}`, '#ffc9e3'); go(s, 'intro', secs(`${c.name}. ${whatIs(c.name)}`) + BEAT); }
/** After an answer: is this worth a look? Otherwise straight on to the next clue. */
function onward(s) {
  const q = s.q, won = s.birds.filter((b) => b.tried && b.pick === q.ok); s.told = (s.told ?? 0) + 1; for (const b of s.birds) if (b.tried || s.show.how !== 'pass') b.run = won.includes(b) ? (b.run ?? 0) + 1 : 0; s.blank = won.length ? 0 : (s.blank ?? 0) + 1; const front = passed(s), hot = won.find((b) => b.run === 3);
  if (s.pass || s.birds.length < 2) { toPick(s); return; } if (hot && cut(s, 'streak', 'pick', { who: hot.id, n: 3 })) return; if (front && s.told > 4 && cut(s, 'lead', 'pick', { who: s.ahead })) return; if (s.blank === 2 && cut(s, 'blank', 'pick')) return; toPick(s);
}
const THEN = { pick: (s) => toPick(s), board: (s) => nextBoard(s), last: (s) => toLast(s) };
function toPick(s) {
  const n = open(s).length; if (!n || (s.pass && s.step1 % s.birds.length === 0 && n < s.birds.length)) { if (s.round < SHOWS[s.show.len][2]) { if (!cut(s, 'round', 'board', { n: s.round + 1 })) nextBoard(s); return; } toLast(s); return; }
  s.q = null; if (s.pass) { s.turn = s.step1++ % s.birds.length; }
  const b = turnOf(s), many = s.birds.filter(local).length > 1; if (s.pass && local(b) && many) { host(s, `Pass the controller to ${b.name}`); go(s, 'hand', 45); } else choose(s);
}
function choose(s) { const b = turnOf(s); let c = 0, r = 0; for (const [i, x] of s.board.entries()) { const j = x.list.findIndex((q) => !q.done); if (j >= 0) { c = i; r = j; break; } } s.at = [c, r]; if (b.human < 0) { const L = s.board.flatMap((c) => c.list.filter((x) => free(c.list, x))), q = s.rng.pick(L); s.board.forEach((x, i) => { const j = x.list.indexOf(q); if (j >= 0) s.at = [i, j]; }); } host(s, `${b.name} chooses`, b.color); go(s, 'pick', b.human < 0 ? 1.5 : 20); }
function show(s) {
  const q = s.board[s.at[0]].list[s.at[1]]; q.done = true; s.q = q; s.shut = []; s.birds.forEach((b) => { b.tried = false; b.buzz = -1; b.pick = -1; b.lock = 0; b.stake = 0; b.wait = 0; }); s.who = -1; s.mark('call', 0, 0, 0, { sound: 'click' });
  if (q.twice) { s.who = s.turn; s.menu = stakes(turnOf(s), q.v); host(s, 'Double Flamingo! Only you, and your own wager'); s.mark('call', 0, 0, 0, { sound: 'whistle' }); go(s, 'wager', 15); return; } read(s);
}
function read(s) { const q = s.q; if (s.pass || q.twice) { s.who = s.turn; host(s, `For ${turnOf(s).name}`, turnOf(s).color); go(s, 'answer', secs(q.q) + 14); s.birds[s.who].wait = secs(q.q) * 0.7 + s.rng.range(0.6, 1.6); return; } if (s.show.how === 'each') { host(s, 'Everybody, pick your answer', '#7ff5c0'); s.birds.forEach((b) => { b.wait = secs(q.q) * 0.6 + s.rng.range(0.8, 5); }); go(s, 'each', secs(q.q) + 25); return; } host(s, 'Wait for the light…', '#ffc9e3'); go(s, 'read', secs(q.q)); }
/** Everybody has answered: show who was right, and let the next bird choose. */
function eachDone(s) { const q = s.q, won = s.birds.filter((b) => b.pick === q.ok); for (const b of s.birds) { const ok = b.pick === q.ok; b.tried = b.pick >= 0; b.last = ok ? q.v : 0; b.score += b.last; b.when = s.time; b[ok ? 'gotQ' : 'missQ'] = (b[ok ? 'gotQ' : 'missQ'] ?? 0) + 1; if (ok) { b.count = (b.count ?? 0) + 1; s.tell(b, 'driftTier', { tier: 1 }); } else s.tell(b, 'bump', { force: 0.3 }); } s.turn = (s.turn + 1) % s.birds.length; host(s, won.length === s.birds.length ? 'Everybody knew it!' : won.length ? `${won.map((b) => b.name).join(', ')} knew it` : 'Nobody knew', won.length ? '#7ff5c0' : '#ff9a8a'); tell(s, true); }
function light(s, again) {
  host(s, again ? 'Anybody else?' : 'Buzz now!', '#7ff5c0'); go(s, 'open', again ? 5 : 8); s.from = s.time; s.grace = -1; s.birds.forEach((b) => { b.buzz = -1; if (b.human >= 0) return; const sure = b.sure = s.rng.chance(knows(s, b, s.q)); const rash = !sure && s.rng.chance(0.14); b.wait = sure || rash ? (rash ? 0.3 : 0.55) + (1.05 - b.skill) * (rash ? 2 : 3) + s.rng.range(0, 1.3) : 99; });
  s.birds.forEach((b) => { if (!b.tried) s.tell(b, 'light'); }); if (!again) s.mark('call', 0, 0, 0, { sound: 'whistle' });
}
function given(s, b, i) {
  const q = s.q, right = i === q.ok, v = q.twice ? b.stake : q.v; b.pick = i; b.tried = true; b.score += right ? v : s.pass && !q.twice ? 0 : -v; b.last = right ? v : s.pass && !q.twice ? 0 : -v; b.when = s.time; b.count = (b.count ?? 0) + (right ? 1 : 0);
  b[right ? 'gotQ' : 'missQ'] = (b[right ? 'gotQ' : 'missQ'] ?? 0) + 1; if (right) { host(s, `${b.name} is right!`, '#7ff5c0'); s.tell(b, 'driftTier', { tier: 2 }); s.mark('ring', b.x, 1.5, b.z, { color: '#ffd21f' }); if (!s.pass) s.turn = b.id; tell(s); return; }
  s.tell(b, 'bump', { force: 0.6 }); if (i >= 0) s.shut.push(i); const others = !s.pass && !q.twice && s.birds.some((o) => !o.tried); host(s, i < 0 ? `Time is up, ${b.name}` : `No, sorry, ${b.name}`, '#ff9a8a'); if (others && s.shut.length < 3) { s.who = -1; go(s, 'no', 1.8); } else tell(s, true);
}
function tell(s, keep) { if (!keep && s.line === null) host(s, ''); s.who = -1; go(s, 'tell', keep ? 4 : 3); }
function toLast(s) {
  if (!SHOWS[s.show.len][5]) { s.stop = true; return; } if (!s.pass && s.birds.length > 1) { const [a, b] = [...s.birds].sort((p, q) => q.score - p.score); if (cut(s, 'duel', 'last', { who: a.id, pal: b.id })) return; }
  const n = s.pass ? s.birds.length : 1, cats = chooseCats(s, n); s.finals = cats.map((i) => clue(s.rng, bankOf(s)[i][2][4], bankOf(s)[i][0], 0)); s.birds.forEach((b, i) => { b.mine = s.pass ? i : 0; b.pick = -1; b.stake = 0; b.wait = 1 + s.rng.range(0, 3); }); s.last = true; s.round = 9; s.go1 = -1;
  if (s.pass) nextLast(s); else { s.q = s.finals[0]; host(s, 'The last clue. Choose your wager in secret'); go(s, 'stakes', 20); }
}
/** The last clue with one controller: one after the other, computers quietly in between. */
function nextLast(s) {
  while (++s.go1 < s.birds.length) { const b = s.birds[s.go1]; if (b.human >= 0) { s.turn = b.id; s.q = s.finals[b.mine]; if (local(b) && s.birds.filter(local).length > 1) { host(s, `Pass the controller to ${b.name}`); go(s, 'hand', 45); } else { host(s, `The last clue for ${b.name}`, b.color); go(s, 'stakes', 20); } return; } botLast(s, b); }
  reveal(s);
}
const botStake = (s, b) => { b.stake = s.rng.pick(stakes(b, 500).slice(b.skill > 0.6 ? 1 : 0))[1]; }, botPick = (s, b, q) => { b.pick = s.rng.chance(knows(s, b, { v: 1000 * s.round })) ? q.ok : s.rng.pick([0, 1, 2, 3].filter((i) => i !== q.ok)); };
function botLast(s, b) { botStake(s, b); botPick(s, b, s.finals[b.mine]); }
function reveal(s) { s.birds.forEach((b) => { const ok = b.pick === s.finals[b.mine].ok; b.last = ok ? b.stake : -b.stake; b[ok ? 'gotQ' : 'missQ'] = (b[ok ? 'gotQ' : 'missQ'] ?? 0) + 1; b.score += b.last; b.when = s.time; if (ok) s.tell(b, 'driftTier', { tier: 2 }); else s.tell(b, 'bump', { force: 0.4 }); }); host(s, 'And the wagers were…'); go(s, 'end', 7); s.mark('call', 0, 0, 0, { sound: 'whistle' }); }
const inLast = (s) => (s.pass ? [turnOf(s)] : s.birds);

export const quiz = {
  name: 'Flamingenius', blurb: 'The Disney trivia show. Pick a clue, hit your buzzer first, and choose the right answer. A wrong one costs you.', keys: ['quizBuzz', 'quizAnswer', 'quizChoose'], helps: [], unit: 'pts', mindful: true, ghosts: true,
  covers: (s, w, h, u) => (s.phase === 'play' && s.stage !== 'film' && s.stage !== 'cut' && !presenting(s) ? 70 * u + Math.min(h * 0.5, 400 * u) : 0),   // how far down the card reaches, for the camera
  STEP: 1.5, camera: { y: 6.6, z: 25, fov: 38, look: 5.7 }, biome: 'casino', style: 'poster', time: 5400, floor: () => 1.5,
  init(s) {
    line(s, Math.min(4.4, 20.4 / s.birds.length), -4); s.birds.forEach((b) => { b.y = quiz.STEP; }); s.show = { len: 'normal', how: 'buzz', topic: 'all', level: 'hard', intro: true, ...s.show };  s.pass = s.show.how === 'pass' && !s.birds.some((b) => b.human > 3); s.used = []; s.nth = 0; s.round = 0; s.step1 = 0; s.shut = []; s.who = -1; s.q = null; s.at = [0, 0]; s.line = null; s.last = false; s.menu = null; s.finals = null; s.padIn = null;
    s.birds.forEach((b) => { Object.assign(b, { tried: false, buzz: -1, pick: -1, lock: 0, stake: 0, wait: 0, last: 0, when: -9, mine: 0, count: 0, rep: 0 }); }); s.turn = s.rng.int(0, s.birds.length - 1); newBoard(s); s.film ? go(s, 'film', FILM) : first(s);
  },
  /** What a player did this moment. With one controller, whatever is pressed at this computer belongs to whoever's turn it is. */
  own(s, b, inp) {
    if (inp.phone) { quiz.phone(s, b, inp.phone); return; } const press = [hit(b, inp, 'jump'), hit(b, inp, 'dash'), hit(b, inp, 'fire')].some(Boolean) || !!inp.taps?.length, ok = !!inp.jump && !b.okHeld; b.okHeld = !!inp.jump; const x = inp.dl ? -1 : inp.dr ? 1 : Math.abs(inp.mx) > 0.5 ? Math.sign(inp.mx) : 0, y = inp.du ? 1 : inp.dd ? -1 : Math.abs(inp.my) > 0.5 ? Math.sign(inp.my) : 0, act = b.human < 0 ? null : { press, ok, x, y, tap: inp.taps?.[0] ?? -1, ago: inp.ago ?? 0 };
    if (s.stage === 'intro') { if (act?.press) quiz.act(s, b, act); return; }   // anybody may turn the page
    if (act && s.pass && local(b)) { const T = turnOf(s); if (!local(T)) return; const A = (s.pad ??= {}); A.press ||= press; A.ok ||= ok; A.x ||= x; A.y ||= y; if ((A.tap ?? -1) < 0) A.tap = act.tap; if (s.birds.filter(local).at(-1) !== b) return; s.pad = null; quiz.act(s, T, { ago: 0, ...A }); return; }
    if (act) quiz.act(s, b, act);
  },
  /** Something pressed on a phone: { n: which press, k: the moment it was meant for, do, v, ms: how long after its own light }. Each one counts once. */
  phone(s, b, p) {
    if (p.n === b.heard) return; b.heard = p.n; const now = p.k === s.no, a = { press: p.do === 'buzz', ok: false, x: 0, y: 0, tap: -1, ago: 0, sure: true };
    if (p.do === 'buzz') { if (s.stage === 'open' && !now) { b.lock = 0.6; return; } if (s.stage === 'open') a.ago = Math.max(0, Math.min(0.4, s.time - s.from - p.ms / 1000)); quiz.act(s, b, a); return; }
    if (!now) return; if (p.do === 'cell') { const [c, r] = [Math.floor(p.v / 10), p.v % 10]; if (s.stage === 'pick' && s.turn === b.id && s.board[c]?.list[r] && free(s.board[c].list, s.board[c].list[r])) { s.at = [c, r]; show(s); } return; } if (p.do === 'tap' && p.v >= 0 && p.v < 4) { a.tap = p.v; quiz.act(s, b, a); }
  },
  /** What a phone shows to the bird that holds it. */
  view(s, b) {
    const st = s.stage, q = s.q, me = { k: s.no, st, name: b.name, color: b.color, score: b.score, say: s.line?.text ?? '', can: '' }; if (s.phase === 'countdown') return { ...me, st: 'soon', say: 'Get ready!' }; if (s.phase === 'done') return { ...me, st: 'over', say: b.rank === 1 ? 'You win!' : `You finished number ${b.rank}` };
    if (st === 'pick' && s.turn === b.id) return { ...me, can: 'pick', say: 'You choose', board: s.board.map((c) => [c.name, c.list.map((x) => (x.done ? 0 : waits(c.list, x) ? -x.v : x.v)), whatIs(c.name)]) };
    if (st === 'intro') { const c = s.board[s.nth]; return { ...me, can: 'got', button: s.nth + 1 < s.board.length ? 'Next subject' : 'Start', title: c.name, q: whatIs(c.name) || c.name }; }
    if (st === 'wager' && s.who === b.id) return { ...me, can: 'tap', title: q?.cat, sub: q?.sub, q: 'Double Flamingo! How much do you dare?', four: s.menu.map(([n, v]) => `${n}: ${v}`), shut: [] }; if (st === 'stakes' && inLast(s).includes(b)) return { ...me, can: b.stake ? '' : 'tap', say: b.stake ? `You wagered ${b.stake}` : 'The last clue', title: q.cat, sub: q.sub, q: 'How much do you dare?', four: b.stake ? null : stakes(b, 500).map(([n, v]) => `${n}: ${v}`), shut: [] };
    if (st === 'cut') return me; if (!q || ['board', 'pick', 'hand', 'wager', 'end'].includes(st)) return st === 'end' ? { ...me, hit: b.last > 0, say: b.last > 0 ? `Right! +${b.last}` : `Wrong. ${b.last}` } : me; const M = { ...me, q: q.q, cat: q.cat, sub: q.sub, v: q.v };
    if (st === 'read') return { ...M, can: 'early', say: 'Wait for the light' }; if (st === 'open') return { ...M, can: b.tried || b.buzz >= 0 ? '' : b.lock > 0 ? 'locked' : 'buzz' }; if (st === 'answer') return s.who === b.id ? { ...M, can: 'tap', say: 'Your answer?', four: q.four, shut: s.shut } : M;
    if (st === 'last' || st === 'each') return b.pick < 0 ? { ...M, can: 'tap', four: q.four, shut: [] } : { ...M, say: 'Locked in' }; return { ...M, four: st === 'tell' ? q.four : null, shut: [], ok: st === 'tell' ? q.ok : -1, pick: b.tried ? b.pick : -1, ...(b.tried && s.time - b.when < 0.5 ? { hit: b.pick === q.ok } : {}) };
  },
  act(s, b, a) {
    const since = s.span - s.left, tap = since > 0.35 || a.sure ? a.tap : -1;
    if (s.stage === 'intro') { if (since > 0.5 && a.press) { s.tell(b, 'click'); introduce(s); } return; }
    if (s.stage === 'hand') { if (b.id === s.turn && since > 0.4 && a.press) { s.tell(b, 'click'); s.last ? (host(s, `The last clue for ${b.name}`, b.color), go(s, 'stakes', 20)) : choose(s); } return; }
    if (s.stage === 'pick' && b.id === s.turn) {
      const moved = a.x || a.y; if (!moved) b.rep = 0; else if ((b.rep -= 1 / 60) <= 0) { b.rep = b.rep < -0.5 ? 0.2 : b.moving ? 0.14 : 0.32; quiz.move(s, a.x, -a.y); s.tell(b, 'click'); } b.moving = !!moved;
      if (since > 0.3 && a.ok) show(s); return;
    }
    if (s.stage === 'read' && a.press) { if (b.lock <= 0) s.tell(b, 'click'); b.lock = 0.6; return; }
    if (s.stage === 'open' && a.press && !b.tried && b.lock <= 0 && b.buzz < 0) { b.buzz = Math.max(0, s.time - a.ago - s.from); if (s.grace < 0) s.grace = GRACE(s); return; }
    if (s.stage === 'answer' && b.id === s.who && tap >= 0 && !s.shut.includes(tap)) { given(s, b, tap); return; }
    if (s.stage === 'wager' && b.id === s.who && tap >= 0) { b.stake = s.menu[tap][1]; s.tell(b, 'click'); read(s); return; }
    if (s.stage === 'stakes' && inLast(s).includes(b) && !b.stake && tap >= 0) { b.stake = stakes(b, 500)[tap][1]; s.tell(b, 'click'); return; }
    if ((s.stage === 'each' || (s.stage === 'last' && inLast(s).includes(b))) && b.pick < 0 && tap >= 0) { b.pick = tap; s.tell(b, 'click'); }
  },
  /** The cursor jumps over clues that are gone. */
  move(s, dx, dy) {
    let [c, r] = s.at; const B = s.board, H = B[0].list.length; if (dx) { for (let k = 1; k <= B.length; k++) { const i = (c + dx * k + B.length * 9) % B.length, near = B[i].list.map((q, j) => [q, j]).filter(([q]) => free(B[i].list, q)).sort((a, b) => Math.abs(a[1] - r) - Math.abs(b[1] - r))[0]; if (near) { c = i; r = near[1]; break; } } }
    else for (let k = 1; k < H; k++) { const j = (r + dy * k + H * 9) % H; if (free(B[c].list, B[c].list[j])) { r = j; break; } } s.at = [c, r];
  },
  step(s, dt) {
    s.left -= dt; s.birds.forEach((b) => { if (b.lock > 0) b.lock -= dt; }); const st = s.stage, out = s.left <= 0;
    if (st === 'film') { if (out) first(s); } else if (st === 'board') { if (out) { if (s.show.intro === false) toPick(s); else { s.nth = -1; introduce(s); } } } else if (st === 'intro') { if (out) introduce(s); } else if (st === 'hand') { if (out) { if (s.last) { host(s, `The last clue for ${turnOf(s).name}`, turnOf(s).color); go(s, 'stakes', 20); } else choose(s); } } else if (st === 'pick') { if (out) show(s); }
    else if (st === 'read') { for (const k of TICKS) if (s.left <= k && s.left + dt > k) s.birds.forEach((b) => s.tell(b, 'soon', { q: 1 - k / 1.8 })); if (out) light(s); }
    else if (st === 'open') {
      const t = s.time - s.from; for (const b of s.birds) if (b.human < 0 && !b.tried && b.buzz < 0 && t >= b.wait) { b.buzz = b.wait; if (s.grace < 0) s.grace = GRACE(s); }
      if (s.grace >= 0) { if ((s.grace -= dt) <= 0) { const b = s.birds.filter((q) => q.buzz >= 0).sort((p, q) => p.buzz - q.buzz)[0]; s.who = b.id; host(s, `${b.name}?`, b.color); s.tell(b, 'driftTier', { tier: 0 }); s.mark('ring', b.x, 1.5, b.z, { color: b.color }); b.wait = s.rng.range(1.1, 2.4); go(s, 'answer', b.human < 0 ? 5 : 10); } }
      else if (out || !s.birds.some((b) => !b.tried && (b.human >= 0 || b.wait < 90))) { host(s, 'Nobody knew'); tell(s, true); }
    }
    else if (st === 'answer') { const b = s.birds[s.who]; if (b.human < 0 && !s.hosting && s.span - s.left >= b.wait) { const q = s.q, sure = s.pass || q.twice ? s.rng.chance(knows(s, b, q)) : b.sure; given(s, b, sure ? q.ok : s.rng.pick([0, 1, 2, 3].filter((i) => i !== q.ok && !s.shut.includes(i)))); } else if (out) given(s, b, -1); }
    else if (st === 'each') { for (const b of s.birds) if (b.human < 0 && b.pick < 0 && s.span - s.left > b.wait) b.pick = s.rng.chance(knows(s, b, s.q)) ? s.q.ok : s.rng.pick([0, 1, 2, 3].filter((i) => i !== s.q.ok)); if (out || s.birds.every((b) => b.pick >= 0)) eachDone(s); }
    else if (st === 'no') { if (out) light(s, true); }
    else if (st === 'wager') { const b = s.birds[s.who]; if (b.human < 0 ? s.span - s.left > 1.8 : out) { b.stake = b.human < 0 ? s.rng.pick(s.menu.slice(1))[1] : s.menu[0][1]; read(s); } }
    else if (st === 'tell') { if (out) onward(s); } else if (st === 'cut') { if (out) THEN[s.cut.then](s); }
    else if (st === 'stakes') { for (const b of inLast(s)) if (b.human < 0 && !b.stake && s.span - s.left > b.wait) botStake(s, b); if (out || inLast(s).every((b) => b.stake)) { for (const b of inLast(s)) b.stake ||= stakes(b, 500)[0][1]; host(s, 'The last clue'); s.mark('call', 0, 0, 0, { sound: 'click' }); inLast(s).forEach((b) => { b.wait = secs(s.q.q) + s.rng.range(1, 5); }); go(s, 'last', secs(s.q.q) + 20); } }
    else if (st === 'last') { for (const b of inLast(s)) if (b.human < 0 && b.pick < 0 && s.span - s.left > b.wait) botPick(s, b, s.q); if (out || inLast(s).every((b) => b.pick >= 0)) { if (s.pass) nextLast(s); else reveal(s); } }
    else if (st === 'end' && out) s.stop = true;
  },
  over: (s) => !!s.stop, bot: () => ({}), waits: (s) => (s.stage === 'read' ? 1.82 : s.stage === 'intro' ? BEAT : 0.02),   // the lights count down after the clue has been read
};
