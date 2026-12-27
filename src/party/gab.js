// The phone games: nine party games in which everybody holds a phone and the big screen is the show. One small stage manager runs all of them; each game is a script that says what happens next.
// A script yields steps: { st, secs, scene (what the big screen shows, gabHUD.js), say, cue (what the hostess says, gabTalk.js), ask(b) -> tasks for that bird's phone, crowd (what phones without a bird may vote on) }.
// A step is over when the time is up or everybody has finished. What a bird answered is in b.got, one entry a task: { x } words, { d } drawing, { v } number, or null.
import { short } from '../net/names.js';
import { cut, passed } from './cut.js';
import { FILM } from './film.js';
import { bell, mix } from './feet.js';
import { clamp, wrapAngle } from '../core/math.js';
import { DOODLES, LETTERS, QUIPS, STARTS, TEES, THEMES, TITLES, TROUBLE, TRUTHS, WHICH, WORDS } from './gabBank.js';
import { ODD } from './gabFacts.js';
import { note, rested } from './asked.js';

/** How long each of them is, in its own words. */
export const LONG = {
  quip: { short: 'One round and a finale', normal: 'Two rounds and a finale', long: 'Three rounds and a finale' }, lies: { short: 'Four questions', normal: 'Seven questions', long: 'Eleven questions' }, doodle: { normal: 'One drawing each', long: 'Two drawings each' }, chain: { short: 'Four pages', normal: 'Up to six pages', long: 'Up to eight pages, twice' }, tees: { short: 'One drawing each', normal: 'Two drawings each', long: 'Two fashion shows' },
  flock: { short: 'Six questions', normal: 'Nine questions', long: 'Fifteen questions' }, fowl: { short: 'Until three in the morning', normal: 'The whole night', long: 'The longest night of the year' }, nest: { short: 'Quick pitches', normal: 'One round', long: 'Two rounds' }, acro: { short: 'Three rounds', normal: 'Five rounds', long: 'Eight rounds' }, peck: { short: 'Six jobs', normal: 'Ten jobs', long: 'Eighteen jobs' },
};
export const PACE = { quick: ['Quick', 'For fast thumbs', 0.7], normal: ['Normal', '', 1], calm: ['Plenty of time', 'For slow typers and careful artists', 1.7] };
/** Computers in a phone game: how many birds the table is filled up to. */
export const BOTS = { need: ['Only if needed', 'They fill in until there are four of you', 4], fill: ['Fill up to six', '', 6], none: ['None', 'Only the people here', 0] };
export const CROWD = 8;                                       // birds on the stage. Whoever comes later votes from the audience
const GOLD = '#ffd21f', MINT = '#4fe07f', ROSE = '#ff9a8a', CREAM = '#fff3d1';

// ---------- little helpers
/** How words are shown: all in capitals, so that nobody gives themselves away by how they type. */
export const loud = (t) => t.replace(/\s+/g, ' ').trim().replace(/[.,;:]+$/, '').toUpperCase();
/** The same thing, however it is written. */
export const bare = (t) => t.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/[^a-z0-9 ]/g, '').replace(/\b(the|a|an)\b/g, ' ').replace(/\s+/g, ' ').trim();
function apart(a, b) { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const q = [i]; for (let j = 1; j <= b.length; j++) q[j] = Math.min(p[j] + 1, q[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = q; } return p[b.length]; }
/** Is this the truth, give or take a typing mistake? */
export const same = (a, b) => { const p = bare(a), q = bare(b); return !!p && (p === q || (Math.min(p.length, q.length) > 5 && !/\d/.test(q) && apart(p, q) < 2)); };
/** Do the words begin with these letters, in this order? */
export const spells = (t, letters) => { const w = t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().split(/[^A-Z0-9']+/).filter((x) => /[A-Z0-9]/.test(x)).map((x) => x.replace(/^'+/, '')); return w.length === letters.length && w.every((x, i) => x[0] === letters[i]); };
/** One nobody has seen this evening. */
export function fresh(s, key, L) { const used = (s.used[key] ??= new Set()); if (used.size >= L.length) used.clear(); let i = s.rng.int(0, L.length - 1); while (used.has(i)) i = (i + 1) % L.length; used.add(i); return L[i]; }
const others = (s, ...ids) => s.birds.filter((b) => !ids.includes(b.id)); export const pay = (s, i, n) => { const b = s.birds[i]; if (!b || !n) return 0; const v = Math.round(n * s.pay); b.gain += v; b.score += v; return v; };
const said = (b, i = 0) => { const x = b.got[i]?.x; return x ? loud(x) : ''; };
/** Tasks. bot: what a computer bird does, and nothing for the ones that only people can do. */
const write = (q, most, more = {}) => ({ can: 'write', q, most, ...more }), draw = (q, more = {}) => ({ can: 'draw', q, ...more }); export const choose = (q, list, ids, more = {}) => ({ can: 'list', q, list, ids, bot: (s) => s.rng.int(0, list.length - 1), ...more });
/** Everybody else votes for one card. cards: [{ x, by: [ids] }]. Nobody can vote for their own, and in a duel the two who wrote it only watch. */
const ballot = (cards, q, word = 'x') => (b) => { const L = cards.map((c, i) => [c, i]).filter(([c]) => !c.by.includes(b.id)); return L.length > 1 ? [choose(q, L.map(([c, i]) => [c[word] || `Number ${i + 1}`, HUE[i % HUE.length]]), L.map(([, i]) => i))] : []; };
export const HUE = ['#ff8ad0', '#6fd3ff', '#ffd21f', '#7ff5a8', '#ffb067', '#c9a9ff', '#7ff5e6', '#ff9a9a', '#fff3d1'];
/** Puts the votes on the cards. The audience together counts as one more vote. Returns how many votes each card has. */
function count(s, cards) { cards.forEach((c) => { c.votes = []; c.fans = false; }); for (const b of s.birds) { const v = b.got[0]?.v; if (cards[v]) cards[v].votes.push(b.id); } const n = cards.map((_, i) => [...s.crowd.values()].filter((v) => v === i).length), top = Math.max(...n); if (top > 0) cards[n.indexOf(top)].fans = true; return cards.map((c) => c.votes.length + (c.fans ? 1 : 0)); }
const fans = (q, cards, word = 'x') => ({ q, list: cards.map((c, i) => [c[word] || `Number ${i + 1}`, HUE[i % HUE.length]]) });
const many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`, N = (s, i) => s.birds[i]?.name ?? '', and = (L) => (L.length > 2 ? `${L.slice(0, -1).join(', ')} and ${L.at(-1)}` : L.join(' and '));

// ---------- the scripts
/** Two birds finish the same line, the rest vote. */
function* quip(s) {
  const n = s.birds.length, turns = { short: 1, normal: 2, long: 3 }[s.o.len];
  for (let r = 1; r <= turns; r++) {
    s.pay = r; yield title(s, `Round ${r}`, r > 1 ? `Everything counts ${r === 2 ? 'double' : 'three times'}` : 'Finish the line on your phone. Be funny', r > 1 ? 'more' : 'round');
    const seat = mix(s.rng, s.birds.map((b) => b.id)), P = seat.map((_, i) => ({ ...fresh(s, 'quip', QUIPS), by: n > 1 ? [seat[i], seat[(i + 1) % n]] : [seat[i]] })), mine = s.birds.map((b) => P.filter((p) => p.by.includes(b.id)));
    yield work(s, 'Finish the line!', 'Two for everybody. The funnier the better', 80, (b) => mine[b.id].map((p, i) => write(p.q, 60, { say: `Finish the line, ${i + 1} of ${mine[b.id].length}`, bot: () => p.bots[p.by.indexOf(b.id)] })));
    for (const p of P) p.cards = p.by.map((i) => ({ by: [i], x: said(s.birds[i], mine[i].indexOf(p)) || '(silence)', none: !s.birds[i].got[mine[i].indexOf(p)] }));
    for (const p of mix(s.rng, P)) {
      const C = mix(s.rng, p.cards); if (C.every((c) => c.none)) continue;
      yield { st: 'read', secs: 3 + p.q.length * 0.035, scene: { k: 'cards', q: p.q, cards: C, shut: true }, say: 'Listen to this one', cue: [['q', p.q]] };
      yield { st: 'vote', secs: 18, scene: { k: 'cards', q: p.q, cards: C }, say: 'Which one is better? Vote!', cue: C.map((c) => ['~', c.x]), ask: ballot(C, p.q), crowd: fans(p.q, C) };
      const v = count(s, C), sum = v.reduce((a, b) => a + b, 0), top = Math.max(...v); C.forEach((c, i) => { c.pts = pay(s, c.by[0], sum ? (v[i] / sum) * 1000 : 0); c.win = sum > 0 && v[i] === top && v.filter((q) => q === top).length === 1; if (sum > 1 && v[i] === sum) { c.pts += pay(s, c.by[0], 250); c.tag = 'Everybody!'; s.birds[c.by[0]].sweeps++; } });
      joy(s, C); yield { st: 'show', secs: 5.5, scene: { k: 'cards', q: p.q, cards: C, open: true }, say: !sum ? 'Not one vote' : C.find((c) => c.win) ? `${N(s, C.find((c) => c.win).by[0])} takes it!` : 'A tie!', cue: [C.some((c) => c.tag) ? 'sweep' : C.some((c) => c.win) ? 'win' : 'tie'] };
    }
    yield table(s);
  }
  const L = fresh(s, 'quip', QUIPS); s.pay = turns + 1; yield title(s, 'The last line', `Everybody finishes the same one. Points times ${s.pay}`, 'last'); yield* oneLine(s, L.q, (b) => write(L.q, 60, { bot: () => L.bots[b.id % 3] }), 60, 300);
}
/** One line for the whole flock, all answers at once, one vote each. */
function* oneLine(s, q, task, secs, each, bonus = 0) {
  yield work(s, q, 'Everybody at once', secs, (b) => [task(b)], [['q', q]]); const C = gather(s, (b) => said(b)); if (C.length < 2) { yield { st: 'show', secs: 4, scene: { k: 'cards', q, cards: C, open: true }, say: C.length ? 'Only one? Then no points' : 'Nobody? Really?', cue: ['none'] }; return; }
  yield { st: 'vote', secs: 26, scene: { k: 'cards', q, cards: C }, say: 'Read them all, then vote for the best', cue: ['vote'], ask: ballot(C, q), crowd: fans(q, C) };
  const v = count(s, C), top = Math.max(...v); C.forEach((c, i) => { c.win = v[i] === top && top > 0; c.pts = 0; for (const b of c.by) c.pts = pay(s, b, v[i] * each); if (c.win && bonus) c.votes.forEach((b) => pay(s, b, bonus)); }); joy(s, C); yield { st: 'show', secs: 7, scene: { k: 'cards', q, cards: C, open: true }, say: top ? `${and(C.filter((c) => c.win).flatMap((c) => c.by.map((i) => N(s, i))))}!` : 'Not one vote', cue: [top ? 'win' : 'none'] };
}
/** What everybody wrote, mixed. The same words from two birds become one card. */
function gather(s, f, extra = []) { const C = []; for (const [by, x] of [...s.birds.map((b) => [b.id, f(b)]), ...extra.map((x) => [-1, loud(x)])]) { if (!x) continue; const key = (t) => bare(t) || t, c = C.find((o) => key(o.x) === key(x));   /* emoji alone have no letters to compare */ if (c) { if (by >= 0) c.by.push(by); } else C.push({ x, by: by >= 0 ? [by] : [] }); } return mix(s.rng, C); }
const joy = (s, C) => { for (const c of C) for (const i of c.by) { if (c.win) s.tell(s.birds[i], 'driftTier', { tier: 3 }); s.birds[i].glad = c.win ? 1 : c.pts > 0 ? 0 : -1; } };

/** Strange but true, each with a gap to lie into. */
export const FACTS = Object.entries(ODD).flatMap(([cat, L]) => L.map(([q, a, wrong]) => ({ cat, q, a, wrong })));
export const factCount = FACTS.length;
/** A fact nobody at this computer has heard yet, or the ones that rested longest. Never twice in a game. */
function unheard(s) { const used = (s.used.facts ??= new Set()), left = FACTS.filter((f) => !used.has(f.q)), L = rested(left.length ? left : FACTS, (f) => f.q), f = s.rng.pick(L.length > 60 ? L.slice(0, Math.max(60, L.length >> 1)) : L); used.add(f.q); note(f.q); return f; }
/** A strange but true question. Everybody makes up an answer, then looks for the real one. */
function* lies(s) {
  const turns = { short: 4, normal: 7, long: 11 }[s.o.len];
  for (let r = 1; r <= turns; r++) {
    const last = r === turns, f = unheard(s), wrong = mix(s.rng, [...f.wrong]); s.pay = last ? 2 : 1; if (r === 1 || last) yield title(s, last ? 'The last one' : 'Make something up', last ? 'Everything counts double' : 'Write a wrong answer that sounds right. Then find the real one', last ? 'last' : 'round');
    const spare = [...wrong]; yield { ...work(s, f.q, 'Make up an answer that fools the others', 50, (b) => [write(f.q, 34, { cat: f.cat, say: 'Your best lie', bot: () => spare.pop() ?? wrong[b.id % 3], check: (x) => (same(x, f.a) ? 'That is the real answer! Make up a wrong one' : '') })], [['fact', f.q]]), cat: f.cat };
    s.birds.forEach((b) => { if (b.got[0]) s.lied = true; }); const C = gather(s, (b) => (same(said(b), f.a) ? '' : said(b)), []), real = { x: loud(f.a), by: [], real: true }; for (const w of wrong) if (C.length < Math.max(3, Math.min(5, s.birds.length)) && !C.some((c) => same(c.x, w))) C.push({ x: loud(w), by: [] }); C.push(real); mix(s.rng, C);
    yield { st: 'vote', secs: 28, scene: { k: 'cards', q: f.q, cat: f.cat, cards: C }, say: 'One of these is true. Which one?', cue: ['truth'], ask: (b) => ballot(C, f.q)(b).map((t) => ({ ...t, cat: f.cat, bot: (z) => { const i = t.ids.indexOf(C.indexOf(real)); return z.rng.next() < 0.2 + 0.5 * b.skill ? i : z.rng.int(0, t.ids.length - 1); } })), crowd: { ...fans(f.q, C), cat: f.cat } }; count(s, C);
    const fell = C.filter((c) => !c.real && (c.votes.length || c.fans)); for (const c of mix(s.rng, fell).slice(0, 4)) { c.open = true; c.pts = 0; for (const i of c.by) { c.pts = pay(s, i, 250 * c.votes.filter((v) => v !== i).length + (c.fans ? 250 : 0)); s.birds[i].fooled += c.votes.length; s.birds[i].glad = 1; } yield { st: 'show', secs: 3.4, scene: { k: 'cards', q: f.q, cat: f.cat, cards: C }, say: c.by.length ? `${c.by.length > 3 ? many(c.by.length, 'bird') : and(c.by.map((i) => N(s, i)))} made that up!` : 'That one was ours!', cue: [c.by.length ? 'fooled' : 'house'] }; }
    for (const c of fell) if (!c.open) for (const i of c.by) { c.pts = pay(s, i, 250 * c.votes.length + (c.fans ? 250 : 0)); s.birds[i].fooled += c.votes.length; } real.open = real.win = true; real.pts = 500 * s.pay; for (const i of real.votes) { pay(s, i, 500); s.birds[i].found++; s.birds[i].glad = 1; s.tell(s.birds[i], 'driftTier', { tier: 2 }); }
    yield { st: 'show', secs: 5, scene: { k: 'cards', q: f.q, cat: f.cat, cards: C, open: true }, say: real.votes.length ? `The truth! ${many(real.votes.length, 'bird')} found it` : 'Nobody found the truth!', cue: [real.votes.length ? 'found' : 'nobody'] }; if (r % 2 === 0 || last) yield table(s);
  }
}

/** Everybody draws something odd. The others give it a title, and then look for the real one. */
function* doodle(s) {
  const turns = { short: 1, normal: 1, long: 2 }[s.o.len];
  for (let r = 1; r <= turns; r++) {
    s.pay = r; yield title(s, r > 1 ? 'Another round' : 'Draw what your phone says', r > 1 ? 'Everything counts double' : 'Nobody else knows what it is meant to be', r > 1 ? 'more' : 'round'); const P = s.birds.map(() => fresh(s, 'doodle', DOODLES)); yield work(s, 'Draw!', 'It does not have to be good. It has to be yours', 90, (b) => [draw(P[b.id])]);
    const art = s.birds.map((b) => b.got[0]?.d ?? null); for (const a of mix(s.rng, s.birds.map((b) => b.id))) {
      if (!art[a]) continue; yield { ...work(s, 'What is this?', `Drawn by ${N(s, a)}. Give it a title that sounds real`, 40, (b) => (b.id === a ? [] : [write('What could this be called?', 40, { d: art[a], check: (x) => (same(x, P[a]) ? 'That is the real title! Make up another' : '') })]), ['art']), art: art[a] };
      const C = gather(s, (b) => (b.id === a || same(said(b), P[a]) ? '' : said(b)), []), real = { x: loud(P[a]), by: [], real: true }; for (let k = 0; C.length < 3 && k < 9; k++) { const t = loud(fresh(s, 'titles', TITLES)); if (!C.some((c) => c.x === t)) C.push({ x: t, by: [] }); } C.push(real); mix(s.rng, C);
      yield { st: 'vote', secs: 24, scene: { k: 'cards', q: `By ${N(s, a)}`, art: art[a], cards: C }, say: 'What is the real title?', cue: ['title'], ask: (b) => (b.id === a ? [] : ballot(C, 'What is the real title?')(b)), crowd: fans('What is the real title?', C) }; count(s, C);
      for (const c of C) if (!c.real) for (const i of c.by) { c.pts = pay(s, i, 250 * c.votes.length + (c.fans ? 250 : 0)); s.birds[i].fooled += c.votes.length; if (c.votes.length) s.birds[i].glad = 1; } real.win = true; real.pts = 500 * s.pay; for (const i of real.votes) { pay(s, i, 500); s.birds[i].found++; s.birds[i].glad = 1; } const got = pay(s, a, 250 * real.votes.length + (real.fans ? 250 : 0)); s.birds[a].seen += real.votes.length;
      yield { st: 'show', secs: 7, scene: { k: 'cards', q: got ? `${N(s, a)} +${got}` : `By ${N(s, a)}`, art: art[a], cards: C, open: true }, say: real.votes.length ? `${loud(P[a])}!` : `Nobody saw it: ${loud(P[a])}`, cue: [real.votes.length ? 'found' : 'nobody'] };
    }
    yield table(s);
  }
}

/** A sentence becomes a drawing becomes a sentence. Every page only knows the one before it. */
function* chain(s) {
  const n = s.birds.length, steps = Math.min(n + (n < 5 ? 1 : 0), { short: 4, normal: 6, long: 8 }[s.o.len]), turns = s.o.len === 'long' ? 2 : 1; for (let r = 1; r <= turns; r++) {
    yield title(s, 'Pass it on', 'Write, draw, write, draw. You only ever see the page before yours', 'round'); const seat = mix(s.rng, s.birds.map((b) => b.id)), at = seat.map((id, i) => [id, i]).reduce((o, [id, i]) => { o[id] = i; return o; }, {}), books = seat.map(() => []);
    for (let k = 0; k < steps; k++) { const book = (b) => books[(at[b.id] + k) % n], idea = s.birds.map(() => fresh(s, 'starts', STARTS)), words = k % 2 === 0;
      yield work(s, k === 0 ? 'Write a sentence that would make a funny picture' : words ? 'What do you see? Write it down' : 'Draw what it says', `Page ${k + 1} of ${steps}`, words ? (k ? 45 : 60) : 80, (b) => { const was = book(b).at(-1); return [words ? write(k === 0 ? 'Write a sentence that would make a funny picture' : was.d ? 'What is happening here?' : 'This page came back empty. Make something up', 70, k ? { d: was.d } : { idea: idea[b.id] }) : draw(was.x)]; }, [k ? (words ? 'pageWrite' : 'pageDraw') : 'pageOne']);
      for (const b of s.birds) { const g = b.got[0]; book(b).push(words ? { by: b.id, x: g?.x ? loud(g.x) : loud(k ? book(b).findLast((p) => p.x)?.x ?? idea[b.id] : idea[b.id]), none: !g } : { by: b.id, d: g?.d ?? null, none: !g }); } }
    const pages = []; for (const [i, B] of books.entries()) { yield title(s, `Story ${i + 1} of ${n}`, `It all began with ${N(s, B[0].by)}`, 'story'); for (let k = 0; k < B.length; k++) { yield { st: 'page', secs: B[k].d ? 5.5 : 4 + B[k].x?.length * 0.03 || 3, scene: { k: 'pages', pages: B, at: k }, say: k ? `${N(s, B[k].by)} ${B[k].d ? 'drew' : B[k].none ? 'fell asleep' : 'saw'}…` : 'Once upon a time…', cue: k === B.length - 1 ? ['story'] : [] }; } pages.push(B); }
    const C = pages.map((B, i) => ({ by: [], story: i + 1, x: `Story ${i + 1}: ${B[0].x.toLowerCase().replace(/^./, (c) => c.toUpperCase())}`, d: B.find((p) => p.d)?.d })); yield { st: 'vote', secs: 26, scene: { k: 'cards', q: 'Which story went wrong most beautifully?', cards: C }, say: 'Pick your favorite story', cue: ['vote'], ask: (b) => [choose('Which story was the best?', C.map((c, i) => [c.x, HUE[i % HUE.length]]), C.map((_, i) => i))], crowd: fans('Which story was the best?', C) };
    const v = count(s, C), top = Math.max(...v), best = pages[v.indexOf(top)]; C.forEach((c, i) => { c.win = top > 0 && v[i] === top; c.pts = v[i] * 100; for (const id of new Set(pages[i].map((p) => p.by))) pay(s, id, v[i] * 100); }); yield { st: 'show', secs: 5, scene: { k: 'cards', q: 'Which story went wrong most beautifully?', cards: C, open: true }, say: 'Everybody who had a page in it gets points', cue: ['win'] };
    const L = best.filter((p) => !p.none).map((p) => ({ by: [p.by], x: p.x, d: p.d })); if (L.length > 1) { const word = L.map((c, i) => [c.x ?? `The drawing by ${N(s, c.by[0])}`, HUE[i % HUE.length]]); yield { st: 'vote', secs: 24, scene: { k: 'cards', q: 'And the best page of that story?', cards: L }, say: 'One page made it special. Which?', cue: ['vote'], ask: (b) => { const M = L.map((c, i) => i).filter((i) => L[i].by[0] !== b.id); return M.length > 1 ? [choose('The best page?', M.map((i) => word[i]), M)] : []; }, crowd: { q: 'The best page?', list: word } }; const w = count(s, L), hi = Math.max(...w); L.forEach((c, i) => { c.pts = pay(s, c.by[0], w[i] * 300); c.win = hi > 0 && w[i] === hi; if (c.win) s.birds[c.by[0]].stars++; }); joy(s, L); yield { st: 'show', secs: 6, scene: { k: 'cards', q: 'The best page', cards: L, open: true }, say: hi ? `${N(s, L.find((c) => c.win).by[0])} saved the story!` : 'All equally good', cue: ['win'] }; } yield table(s);
  }
}

/** Drawings and slogans, made apart, put on shirts by somebody else, and sent into a tournament. */
export const CLOTH = ['#ff5fae', '#38b6ff', '#ffd21f', '#4fe07f', '#ff8a2e', '#b98cff', '#fff3d1', '#2a0d3f'];
function* tees(s) {
  const turns = s.o.len === 'long' ? 2 : 1, each = s.o.len === 'short' ? 1 : 2; for (let r = 1; r <= turns; r++) {
    s.pay = r; yield title(s, 'First, the art', 'Draw something you would wear. Or something nobody should', r > 1 ? 'more' : 'round'); const idea = s.birds.map(() => Array.from({ length: each }, () => fresh(s, 'tees', TEES))); yield work(s, 'Draw for a shirt!', each > 1 ? 'Two drawings each. Anything goes' : 'One drawing each. Anything goes', 60 + 50 * (each - 1), (b) => idea[b.id].map((q, i) => draw('Draw anything you like', { idea: q, say: each > 1 ? `Drawing ${i + 1} of ${each}` : 'Your drawing' })), ['art']);
    const D = s.birds.flatMap((b) => b.got.filter((g) => g?.d).map((g) => ({ by: b.id, d: g.d }))); yield work(s, 'Now the slogans!', 'Three each. They will end up under somebody else\'s drawing', 70, (b) => [1, 2, 3].map((i) => write('Something to print on a shirt', 36, { say: `Slogan ${i} of 3` })), ['slogan']); const W = s.birds.flatMap((b) => b.got.filter((g) => g?.x).map((g) => ({ by: b.id, x: loud(g.x) })));
    if (!D.length || !W.length) { yield { st: 'show', secs: 4, scene: { k: 'title', big: 'The shop stays empty', small: 'No shirts this time' }, say: 'Nothing to sell', cue: ['none'] }; continue; }
    const hand = (L, id, k) => { const M = mix(s.rng, L.filter((o) => o.by !== id)), F = M.length ? M : L; return [...F.sort((a, b) => (a.used ?? 0) - (b.used ?? 0)).slice(0, k)].map((o) => { o.used = (o.used ?? 0) + 1; return o; }); }, H = s.birds.map((b) => [hand(D, b.id, 3), hand(W, b.id, 4)]);
    yield work(s, 'Make a shirt!', 'Pick a drawing, a slogan and a color', 60, (b) => [{ can: 'shirt', say: 'Your shirt', arts: H[b.id][0].map((o) => o.d), texts: H[b.id][1].map((o) => o.x), cloth: CLOTH }], ['shirt']);
    const T = mix(s.rng, s.birds.map((b) => { const v = b.got[0]?.v ?? 0, [A, X] = H[b.id], a = A[v % 10] ?? A[0], x = X[Math.floor(v / 10) % 10] ?? X[0], c = Math.floor(v / 100) % CLOTH.length; return { by: [b.id], shirt: { d: a.d, x: x.x, c: b.got[0] ? c : b.id % 7 }, art: a.by, word: x.by, x: x.x }; })); let champ = T[0]; yield title(s, 'The fashion show', 'Two shirts, one winner. The winner stays', 'show');
    for (let i = 1; i < T.length; i++) { const C = [champ, T[i]].map((t) => ({ ...t, of: t })); yield { st: 'vote', secs: 14, scene: { k: 'cards', q: i === T.length - 1 ? 'The final!' : `Duel ${i} of ${T.length - 1}`, cards: C }, say: 'Which one would you wear?', cue: [i === T.length - 1 ? 'final' : 'duel'], ask: () => [choose('Which one would you wear?', C.map((c, k) => [c.x, CLOTH[c.shirt.c]]), [0, 1])], crowd: fans('Which one would you wear?', C) };
      const v = count(s, C), w = v[0] === v[1] ? s.rng.int(0, 1) : v[0] > v[1] ? 0 : 1; C[w].win = true; champ = C[w].of; const u = C[w].of; C[w].pts = pay(s, u.by[0], 300); pay(s, u.art, 150); pay(s, u.word, 150); joy(s, C); yield { st: 'show', secs: 4.2, scene: { k: 'cards', q: v[0] === v[1] ? 'A tie! The coin decides' : 'The winner stays', cards: C, open: true }, say: `Shirt by ${N(s, u.by[0])}, art by ${N(s, u.art)}, words by ${N(s, u.word)}`, cue: ['win'] }; }
    for (const [i, p] of [[champ.by[0], 400], [champ.art, 300], [champ.word, 300]]) pay(s, i, p); s.birds[champ.by[0]].stars++; s.birds[champ.art].art++; s.birds[champ.word].wit++; yield { st: 'show', secs: 7, scene: { k: 'cards', q: 'Shirt of the evening', cards: [{ ...champ, by: [champ.by[0]], win: true, votes: [] }], open: true }, say: `${N(s, champ.by[0])}, ${N(s, champ.art)} and ${N(s, champ.word)} made this`, cue: ['champ'] }; yield table(s);
  }
}

/** Secret answers, and a guess about everybody else's. */
function* flock(s) {
  const turns = { short: 6, normal: 9, long: 15 }[s.o.len], n = s.birds.length; yield title(s, 'Be honest. Nobody will know', 'Only the number is shown, never who said what', 'round');
  for (let r = 1; r <= turns; r++) {
    const last = r === turns; s.pay = last ? 2 : 1; if (last) yield title(s, 'The last one', 'Everything counts double', 'last');
    if (r % 3 === 0) { const q = fresh(s, 'which', WHICH); yield work(s, q, 'Pick a bird. Think like the flock: only the favorite pays', 22, () => [choose(q, s.birds.map((o) => [o.name, o.color]), s.birds.map((o) => o.id), { say: 'Which of you?', bot: (z) => (z.rng.chance(0.4) ? q.length % n : z.rng.int(0, n - 1)) })], [['q', q]]);
      const C = s.birds.map((b) => ({ x: b.name, c: b.color, by: [] })), v = count(s, C), top = Math.max(...v); C.forEach((c, i) => { c.win = top > 0 && v[i] === top; if (c.win) for (const b of c.votes) { c.pts = pay(s, b, 400); s.birds[b].glad = 1; s.birds[b].flocked++; } }); yield { st: 'show', secs: 6.5, scene: { k: 'cards', q, cards: C.filter((c) => c.votes.length), open: true, dots: true }, say: top ? `The flock says ${and(C.filter((c) => c.win).map((c) => c.x))}!` : 'No opinion at all?', cue: ['flocked'] }; if (r % 3 === 0) yield table(s); continue; }
    const T = fresh(s, 'truths', TRUTHS), nums = Array.from({ length: n + 1 }, (_, i) => [`${i}`, i]); yield work(s, T.q, 'True for you? And for how many of the flock?', 34, () => [{ can: 'num', q: T.q, say: 'Be honest. Nobody sees this', two: true, nums: [['True', 1, MINT], ['Not me', 0, ROSE]], bot: (z) => (z.rng.next() * 10 < T.n ? 1 : 0) }, { can: 'num', q: T.q, say: `For how many of the ${n} is it true?`, nums, bot: (z) => clamp(Math.round((T.n / 10) * n + bell(z.rng) * 1.4), 0, n) }], [['q', T.q]]);
    const yes = s.birds.filter((b) => b.got[0]?.v === 1).length, guess = s.birds.map((b) => b.got[1]?.v ?? -1); yield { st: 'page', secs: 3, scene: { k: 'bars', q: T.q, n, yes: -1, guess }, say: 'This is what you guessed', cue: ['drum'] };
    const pts = s.birds.map((b) => { const g = guess[b.id]; if (g < 0) return 0; const d = Math.abs(g - yes), p = pay(s, b.id, d === 0 ? 500 : d === 1 ? 200 : 0); b.glad = d === 0 ? 1 : d > 2 ? -1 : 0; if (!d) { b.exact++; s.tell(b, 'driftTier', { tier: 2 }); } return p; }); yield { st: 'show', secs: 6, scene: { k: 'bars', q: T.q, n, yes, guess, pts }, say: yes === 0 ? 'Nobody! Or nobody admits it' : yes === n ? 'Every single one of you!' : `True for ${yes} of ${n}`, cue: [yes === 0 ? 'zero' : yes === n ? 'allin' : 'some'] };
  }
  if (turns % 3) yield table(s);
}

/** A problem, a drawing, a name and a slogan. Then stand up and sell it. */
function* nest(s) {
  const turns = s.o.len === 'long' ? 2 : 1, talk = { short: 15, normal: 25, long: 30 }[s.o.len]; for (let r = 1; r <= turns; r++) {
    s.pay = r; yield title(s, r > 1 ? 'More money' : 'The world needs inventors', r > 1 ? 'Everything counts double' : 'Everybody gets a problem. Solve it, badly if you must', r > 1 ? 'more' : 'round'); const P = s.birds.map(() => fresh(s, 'trouble', TROUBLE)); yield work(s, 'Invent something!', 'Draw it, name it, and find a slogan', 150, (b) => [draw(P[b.id], { say: 'Draw your invention' }), write(P[b.id], 24, { say: 'What is it called?' }), write(P[b.id], 44, { say: 'Your slogan' })], ['invent']);
    const C = s.birds.map((b) => ({ by: [b.id], d: b.got[0]?.d ?? null, x: said(b, 1) || 'THE THING WITHOUT A NAME', small: said(b, 2), q: P[b.id], none: !b.got[0] && !b.got[1] })).filter((c) => !c.none); if (C.length < 2) { yield { st: 'show', secs: 4, scene: { k: 'title', big: 'Too few inventions', small: 'The investors went home' }, say: 'What a pity', cue: ['none'] }; continue; }
    for (const [i, c] of mix(s.rng, C).entries()) { const id = c.by[0]; yield { st: 'read', secs: 4.5, scene: { k: 'title', big: c.q, small: `${N(s, id)} has a solution` }, say: `${N(s, id)}, come up here!`, cue: [['q', c.q]], star: id }; yield { st: 'pitch', secs: talk, scene: { k: 'cards', q: c.q, cards: [c], pitch: true, note: i }, say: `${N(s, id)}, sell it!`, cue: ['pitch'], star: id, ask: (b) => (b.id === id ? [{ can: 'got', q: 'Explain your invention to everybody', button: 'I am done', say: 'You are on!' }] : []) }; }
    const list = (b, not) => C.map((c, i) => [c, i]).filter(([c, i]) => c.by[0] !== b.id && i !== not); yield { st: 'vote', secs: 40, scene: { k: 'cards', q: 'You have two eggs to invest', cards: C }, say: 'Where do you put your eggs? The golden one first', cue: ['invest'], ask: (b) => { const L = list(b); return [choose('The golden egg, worth 600', L.map(([c]) => [c.x, s.birds[c.by[0]].color, c.small]), L.map(([, i]) => i), { say: 'Who gets your golden egg?' }), ...(L.length > 1 ? [choose('The silver egg, worth 300', L.map(([c]) => [c.x, s.birds[c.by[0]].color, c.small]), L.map(([, i]) => i), { say: 'And your silver egg?', not: 0 })] : [])]; }, crowd: fans('Which invention is the best?', C) };
    const sum = C.map(() => 0); count(s, C); for (const b of s.birds) { const [a, z] = b.got; if (sum[a?.v] !== undefined) sum[a.v] += 600; if (sum[z?.v] !== undefined && z.v !== a?.v) { sum[z.v] += 300; C[z.v].silver = [...(C[z.v].silver ?? []), b.id]; } } const top = Math.max(...sum); C.forEach((c, i) => { if (c.fans) sum[i] += 300; c.pts = pay(s, c.by[0], sum[i]); }); const hi = Math.max(...sum); C.forEach((c, i) => { c.win = hi > 0 && sum[i] === hi; if (c.win) s.birds[c.by[0]].stars++; }); joy(s, C); yield { st: 'show', secs: 8, scene: { k: 'cards', q: 'The investors have spoken', cards: C, open: true }, say: top ? `${C.find((c) => c.win).x} is a hit!` : 'Nobody opened their purse', cue: [top ? 'rich' : 'none'] }; yield table(s);
  }
}

/** Letters come up, and every word has to begin with the next one. */
function* acro(s) {
  const sizes = { short: [3, 4, 5], normal: [3, 4, 5, 4, 6], long: [3, 4, 5, 6, 3, 5, 4, 6] }[s.o.len]; yield title(s, 'Every letter starts a word', 'B.I.G. could be: Birds In Galoshes', 'round');
  for (const [r, n] of sizes.entries()) { const last = r === sizes.length - 1, L = letters(s, n), q = fresh(s, 'themes', THEMES); s.pay = last ? 2 : 1; if (last) yield title(s, 'The last letters', 'Everything counts double', 'last'); yield* oneLine(s, `${L.split('').join('. ')}.  ${q}`, () => write(q, 70, { letters: L, bot: () => phrase(s, L), check: (x) => (spells(x, L) ? '' : `${many(n, 'word')}, beginning with ${L.split('').join(', ')}`) }), 34 + n * 6, 300, 100); if (r % 2 || last) yield table(s); }
}
const letters = (s, n) => { let L; do L = Array.from({ length: n }, () => s.rng.pick(LETTERS)).join(''); while (new Set(L).size < n - 1); return L; };
/** What kind of word goes where, by length. 0 what kind, 1 who, 2 does what, 3 how. */
const SHAPE = { 3: [0, 1, 2], 4: [0, 1, 2, 3], 5: [0, 0, 1, 2, 3], 6: [0, 1, 2, 0, 1, 3] }; export const phrase = (s, L) => [...L].map((c, i) => s.rng.pick(WORDS[c][SHAPE[L.length][i]])).join(' ');

/** Tiny jobs for one thumb. All phones show the same one; what comes back is hundredths of a second, or how far off, so less is better. */
export const PECKS = {
  order: ['Peck in order', 'Tap the numbers from one to nine'], odd: ['The odd bird', 'One of them is different. Tap it'], stop: ['Hold it right there', 'Tap when the needle is on the line'], mash: ['Peck, peck, peck', 'Tap twenty-five times'], hue: ['Colors and words', 'Tap the color the word is written in. Five times'],
  count: ['Count the shrimp', 'How many are there?'], twins: ['Find the twins', 'Two of them are the same. Tap both'], arrows: ['This way, that way', 'Swipe or tap where the arrow points. Eight times'], back: ['Backward', 'Tap the letters from last to first'], blind: ['Three seconds', 'Tap once to start, and again after exactly three seconds'],
};
const PECK_IDS = Object.keys(PECKS), exact = (k) => k === 'stop' || k === 'blind';
function* peck(s) {
  const turns = { short: 6, normal: 10, long: 18 }[s.o.len]; yield title(s, 'Thumbs ready', 'Everybody gets the same tiny job. The fastest gets the most', 'round'); let bag = [];
  for (let r = 1; r <= turns; r++) { if (!bag.length) bag = mix(s.rng, [...PECK_IDS]); const kind = bag.pop(), [name, how] = PECKS[kind], last = r === turns; s.pay = last ? 2 : 1; yield { st: 'read', secs: 3.4, scene: { k: 'title', big: name, small: how }, say: last ? 'The last one counts double' : `Job ${r} of ${turns}`, cue: [last ? 'last' : `p_${kind}`] };
    yield { st: 'work', secs: 16, scene: { k: 'title', big: how, small: 'Go!', go: true }, say: 'Go!', cue: ['go'], ask: (b) => [{ can: 'peck', kind, seed: r * 7919 + Math.floor(s.salt * 1e6), q: how, bot: (z) => Math.round(exact(kind) ? 4 + Math.abs(bell(z.rng)) * 60 * (1.1 - b.skill) : ({ mash: 420, order: 520, hue: 560, arrows: 560, back: 420 }[kind] ?? 330) * (1.7 - 0.7 * b.skill) + bell(z.rng) * 90), wait: true }] };
    const L = s.birds.map((b) => [b.id, b.got[0]?.v ?? 9999]).sort((a, b) => a[1] - b[1]), P = [500, 350, 250, 180, 120, 80, 50, 30], out = L.map(([i, v]) => { const place = L.filter(([, q]) => q < v).length, p = v >= 9000 ? 0 : pay(s, i, P[place]); if (!place && p) { s.birds[i].firsts++; s.tell(s.birds[i], 'driftTier', { tier: 3 }); } s.birds[i].glad = v >= 9000 ? -1 : place < 2 ? 1 : 0; return { id: i, v, pts: p, text: v >= 9000 ? 'Too slow' : kind === 'stop' ? (v < 100 ? `${v} off` : 'Miles off') : kind === 'blind' ? `${(v / 100).toFixed(2)} s off` : `${(v / 100).toFixed(2)} s` }; });
    yield { st: 'show', secs: 4.6, scene: { k: 'race', q: name, rows: out }, say: out[0].pts ? `${N(s, out[0].id)} is the quickest beak!` : 'Nobody made it', cue: [out[0].pts ? 'quick' : 'none'] }; if (r % 5 === 0 && !last) yield table(s); }
  yield table(s);
}

export const title = (s, big, small, cue) => ({ st: 'title', secs: 4.2, scene: { k: 'title', big, small }, say: s.game.name, cue: cue ? [cue] : [] });
const work = (s, big, small, secs, ask, cue = ['work']) => ({ st: 'work', secs: secs * PACE[s.o.pace][2], scene: { k: 'title', big, small, busy: true }, say: 'Look at your phone', ask, cue });
export const table = (s) => ({ st: 'table', secs: 5, scene: { k: 'table' }, say: 'The standings', cue: ['table'] });

/** Titles for the end, from what really happened. */
const PRIZES = { sweeps: ['Crowd Pleaser', (n) => `Won ${many(n, 'vote')} without a single no`], fooled: ['Silver Tongue', (n) => `Fooled ${many(n, 'bird')}`], found: ['Truth Hound', (n) => `Found the truth ${many(n, 'time')}`], seen: ['Clear Picture', (n) => `${many(n, 'bird')} saw what it was`], stars: ['Star of the Evening', (n) => `${many(n, 'big win')}`], art: ['Best Artist', () => 'Drew the winning shirt'], wit: ['Best Words', () => 'Wrote the winning slogan'], exact: ['Mind Reader', (n) => `Guessed the flock exactly ${many(n, 'time')}`], flocked: ['One of Us', (n) => `Thought like the flock ${many(n, 'time')}`], firsts: ['Fastest Beak', (n) => `First ${many(n, 'time')}`] };
export function prizes(s) { const had = new Set(), L = []; for (const [k, [name, why]] of Object.entries(PRIZES)) { const v = Math.max(...s.birds.map((b) => b[k])); if (v < 1) continue; const b = s.birds.find((o) => o[k] === v && !had.has(o.id)); if (b) { had.add(b.id); L.push({ name, by: b.id, why: why(v) }); } } return L.slice(0, 3); }

/** The script with short films in between: before a new round, after a big win, and when somebody else takes the lead. */
function* staged(s, script) {
  let round = 0; for (const o of script) {
    if (o.st === 'title' && round++ && !s.scene?.cut) yield { cut: ['round', { n: round }] }; yield o; if (s.birds.length < 2) continue; const best = Math.max(...s.birds.map((b) => b.gain - (b.paid ?? 0))), top = s.birds.filter((b) => b.gain - (b.paid ?? 0) === best); if (o.st === 'show') { if (best >= 500 && top.length === 1 && s.no > 12) yield { cut: ['star', { who: top[0].id }] }; s.birds.forEach((b) => { b.paid = b.gain; }); }
    if (o.st === 'table' && passed(s)) yield { cut: ['lead', { who: s.ahead }] };
  }
}
function* evening(s, script) { yield { st: 'hello', secs: s.film ? FILM : 5, scene: { k: 'title', big: s.game.name, small: s.game.short }, say: s.game.name, cue: ['hello'] }; yield* s.game.plain ? script(s) : staged(s, script(s)); s.prizes = (s.game.awards ?? prizes)(s); if (s.prizes.length) yield { st: 'prizes', secs: s.prizes.length * 3, scene: { k: 'prizes' }, say: 'And the prizes go to…', cue: ['prizes'] }; }

// ---------- the stage manager
function next(s) {
  const r = s.run.next(); if (r.done) { s.stop = true; return; } const o = r.value; if (o.cut) { if (cut(s, o.cut[0], '', o.cut[1])) { Object.assign(s, { step1: { st: 'cut', cue: o.cue ?? [] }, scene: { k: 'cut' }, star: -1, fan: null }); s.crowd.clear(); for (const b of s.birds) { b.tasks = []; b.got = []; b.part = 0; b.ready = true; b.note = ''; } } else next(s); return; } Object.assign(s, { step1: o, stage: o.st, left: o.secs, span: o.secs, scene: { ...o.scene, ...(o.art ? { art: o.art } : {}), ...(o.cat ? { cat: o.cat } : {}) }, line: { text: o.say, color: o.st === 'show' ? MINT : GOLD }, star: o.star ?? -1, fan: o.crowd ?? null, no: s.no + 1 }); s.crowd.clear();
  if (o.st === 'title') s.birds.forEach((b) => { b.gain = b.paid = 0; }); for (const b of s.birds) { b.tasks = o.ask?.(b) ?? []; b.got = b.tasks.map(() => null); b.part = 0; b.ready = !b.tasks.length; b.note = ''; b.wait = s.rng.range(2, 6); if (o.st !== 'show') b.glad = 0; }
  s.mark('call', 0, 0, 0, { sound: { show: 'bell', vote: 'click', title: 'whistle', work: 'click' }[o.st] ?? 'click' });
}
function take(s, b, got) { b.got[b.part++] = got; b.note = ''; b.ready = b.part >= b.tasks.length; b.wait = s.rng.range(1.5, 4); s.tell(b, 'click'); }
/** Every part of a task has a number of its own, so a late press never lands on the next one. */
const tick = (s, b) => s.no * 8 + Math.min(7, b.part);

export const base = {
  mini: true, web: true, least: 3, joins: 1, tag: 'Phones', keys: ['gabPhone'], helps: [], unit: 'points', hidden: true, mindful: true, ghosts: true, seats: CROWD,
  camera: { y: 7.4, z: 21, fov: 37, look: 4.6, at: 2 }, biome: 'casino', style: 'popup', time: 21600, floor: () => 0, worth: (s, b) => b.score, card: (s, b) => `${b.score.toLocaleString('en-US')} points`,
  init(s) {
    s.o = { len: 'normal', pace: 'normal', ...s.game.o, ...s.gab }; Object.assign(s, { no: 0, used: {}, crowd: new Map(), pay: 1, line: null, scene: null, stage: '', salt: s.rng.next(), prizes: [] }); s.birds.forEach((b) => { Object.assign(b, { tasks: [], got: [], part: 0, ready: true, note: '', gain: 0, glad: 0, wait: 0, ...Object.fromEntries(Object.keys(PRIZES).map((k) => [k, 0])) }); const q = b.id - (s.birds.length - 1) / 2; b.hx = -q * Math.min(3.4, 22 / s.birds.length); b.hz = 1.4 - Math.abs(q) * 0.5; s.spawnAt(b, b.hx, b.hz); }); s.run = evening(s, SCRIPT[s.id]); next(s);
  },
  own(s, b, inp, dt) {
    if (inp.phone) base.phone(s, b, inp.phone); if (b.human >= 0 || b.ready) return; if ((b.wait -= dt) > 0) return; const t = b.tasks[b.part]; if (!t.bot) { take(s, b, null); return; }
    const v = t.bot(s); if (t.can === 'write') take(s, b, v ? { x: v } : null); else if (t.can === 'list') take(s, b, { v: t.ids[v] }); else take(s, b, { v });
  },
  phone(s, b, p) {
    if (s.stage === 'hello') return;
    if (p.n === b.heard) return; b.heard = p.n; if (b.ready || p.k !== tick(s, b)) return; const t = b.tasks[b.part], v = p.v;
    if (t.can === 'write') { if (p.do !== 'text' || !p.x) return; const x = short(p.x, t.most), no = t.check?.(x); if (no) { b.note = no; b.bad = (b.bad ?? 0) + 1; return; } take(s, b, { x }); } else if (t.can === 'draw') { if (p.do === 'draw') take(s, b, { d: p.d }); }
    else if (t.can === 'list') { if (p.do === 'cell' && t.ids.includes(v) && !(t.not !== undefined && b.got[t.not]?.v === v)) take(s, b, { v }); } else if (t.can === 'num') { if (p.do === 'num' && t.nums.some((q) => q[1] === v)) take(s, b, { v }); } else if (t.can === 'got') { if (p.do === 'buzz') take(s, b, { v: 1 }); } else if (p.do === 'mark') take(s, b, { v });
  },
  /** What a phone shows its bird. Everything needed to answer is on the phone itself. */
  view(s, b) {
    const me = { k: tick(s, b), st: 'gab', name: b.name, color: b.color, score: b.score, say: s.line?.text ?? '', can: '' }; if (s.phase === 'countdown') return { ...me, st: 'soon', say: 'Get ready!' }; if (s.phase === 'done') return { ...me, st: 'over', say: b.rank === 1 ? 'You win!' : `You finished number ${b.rank}` };
    if (s.stage === 'hello') return s.film && s.birds.find((o) => o.phone && o.human >= 0) === b ? { ...me, st: 'tell', can: 'got', say: `Welcome to ${s.game.name}!`, q: s.game.short, button: 'Skip the opening' } : { ...me, st: 'tell', say: `Welcome to ${s.game.name}!`, q: s.game.short };
    if (!b.ready) { const { bot, check, wait, ids = [], not, ...t } = b.tasks[b.part], L = t.list?.map((q, i) => [q, ids[i]]).filter(([, i]) => not === undefined || b.got[not]?.v !== i); return { ...me, auto: t.can === 'write' || t.can === 'draw', ...t, say: b.note || t.say || (t.can === 'write' ? 'Your turn to write' : t.can === 'draw' ? 'Draw this' : s.line?.text ?? ''), ...(b.note ? { oops: b.bad } : {}), ...(L ? { list: L.map(([q]) => q), ids: L.map(([, i]) => i) } : {}) }; }
    if (b.tasks.length) return { ...me, st: 'tell', say: 'Got it!', q: s.stage === 'work' && s.birds.some((o) => !o.ready) ? `Waiting for ${s.birds.filter((o) => !o.ready).map((o) => o.name).slice(0, 3).join(', ')}` : '' };
    if (s.stage === 'vote') return { ...me, st: 'tell', say: 'This one is about you', q: 'The others are voting' }; if (s.stage === 'work') return { ...me, st: 'tell', say: 'This is your drawing', q: 'The others are making up a title' }; if (s.stage === 'show' || s.stage === 'table') return { ...me, st: 'tell', hit: b.glad > 0 && s.stage === 'show' ? true : undefined, q: b.gain ? `+${b.gain.toLocaleString('en-US')} points${s.stage === 'table' ? ' this round' : ''}` : '' }; return { ...me, st: 'tell' };
  },
  /** Phones without a bird: the audience. */
  audience(s, key) { const me = { k: s.no * 8, st: 'gab', color: '#ffd21f', can: '', say: s.stage === 'work' ? 'The birds are busy' : s.line?.text ?? '' }; if (s.phase !== 'play') return { ...me, st: 'tell', say: s.phase === 'done' ? 'Thank you for voting!' : 'You are in the audience' }; if (!s.fan) return { ...me, st: 'tell', q: 'You are in the audience. Your vote counts soon' }; return s.crowd.has(key) ? { ...me, st: 'tell', say: 'The audience has spoken', q: 'Thank you!' } : { ...me, can: 'list', q: s.fan.q, cat: s.fan.cat, say: 'You are in the audience. Vote!', list: s.fan.list, ids: s.fan.list.map((_, i) => i) }; },
  cheer(s, key, p) { if (s.fan && p.do === 'cell' && p.k === s.no * 8 && p.v < s.fan.list.length) s.crowd.set(key, p.v); },
  step(s, dt) {
    s.left = Math.max(0, s.left - dt); if (s.step1.ask && s.birds.some((b) => b.tasks.length) && s.birds.every((b) => b.ready)) s.left = Math.min(s.left, 0.9); if (s.left <= 0) { if (s.step1.ask) for (const b of s.birds) b.ready = true; next(s); }
    for (const b of s.birds) { const hx = s.star === b.id ? -5.4 : b.hx, hz = s.star === b.id ? -4.2 : b.hz - (b.front ? 3.2 : 0), dx = hx - b.x, dz = hz - b.z, d = Math.hypot(dx, dz), v = 7; if (d > 0.08) { const m = Math.min(d, v * dt); b.vx = (dx / d) * v; b.vz = (dz / d) * v; b.x += (dx / d) * m; b.z += (dz / d) * m; b.speed = v; b.stride += m / 2.1; b.psi += wrapAngle(Math.atan2(dx, dz) - b.psi) * Math.min(1, 12 * dt); } else { b.speed = b.vx = b.vz = 0; b.psi += wrapAngle(Math.PI - b.psi) * Math.min(1, 7 * dt); } }
  },
  over: (s) => !!s.stop, bot: () => ({}), final: (s) => `${s.ranked[0].name} wins the evening!`,
};
export const SCRIPT = { quip, lies, doodle, chain, tees, flock, nest, acro, peck };
const make = (name, short, blurb, more = {}) => ({ ...base, name, short, blurb, ...more });
/** people: only for real people, because computers cannot draw. */
export const GAB = {
  quip: make('Beak to Beak', 'Two birds, one line to finish, and everybody votes', 'Two birds secretly finish the same silly line, and everybody else votes for the funnier one.', { style: 'poster', meet: ['Has a line for everything', 'Laughs at their own jokes', 'Quick on the beak'] }),
  lies: make("Flamin' Liars", 'Make up an answer. Find the real one', 'A question with a surprising answer. Everybody makes up a wrong one that sounds right, and then has to find the truth among the lies.', { least: 2, style: 'oils', biome: 'boardwalk', meet: ['Has never told a lie. Honest', 'Knows a surprising amount', 'Blinks a little too often'] }),
  doodle: make('Doodle-Mingo', 'Strange drawings, stranger titles', 'Everybody draws something odd on their phone. The others invent titles for it, and then look for the real one.', { people: true, style: 'woolly', meet: ['Paints with their feet', 'Sees shapes in clouds', 'Once drew a straight line'] }),
  chain: make('Squawk Down the Line', 'Write, draw, write, draw', 'A sentence becomes a drawing, the drawing becomes a sentence, and nobody sees more than the page before. Then the whole story is read out.', { people: true, style: 'popup', biome: 'candy', meet: ['Heard it from somebody', 'Always gets it nearly right', 'Tells it better every time'] }),
  tees: make('Flamin-Tees', 'Your drawing, my slogan, their shirt', 'Draw, write slogans, and make shirts out of what the others came up with. Then the shirts fight it out.', { people: true, style: 'blacklight', meet: ['Wears it well', 'Never seen in beige', 'Sews without looking'] }),
  flock: make('Birds of a Feather', 'How well do you know this flock?', 'Answer secretly, then guess how many of the others said the same. Only the number is shown, never who.', { style: 'woodblock', biome: 'blossom', meet: ['Knows everybody here', 'Minds their own business. Mostly', 'Has nothing to hide'] }),
  nest: make('The Nest Egg', 'Invent it, draw it, sell it', 'Everybody gets a problem, draws an invention, and has a few seconds to sell it. The others decide where their eggs go.', { people: true, style: 'arcade', meet: ['Has a patent on something', 'Works in a garage', 'Will make you rich. Maybe'] }),
  acro: make('Beakronyms', 'Every letter starts a word', 'A few letters come up, and every one of them has to start a word. The best phrase wins.', { style: 'opart', meet: ['Never without a dictionary', 'Spells it out for you', 'Good with letters'] }),
  peck: make('Peck-a-Thon', 'Ten tiny jobs for one thumb', 'Tiny jobs on every phone at the same time: tap, count, swipe, stop the needle. The quickest beak gets the most.', { least: 2, style: 'comic', biome: 'candy', meet: ['The fastest beak in town', 'Warmed up both thumbs', 'Types with their eyes shut'] }),
};
/** What you do, in the lists of games. */
const TAGS = { quip: 'Write the funnier line', lies: 'Fool them with a fake fact', doodle: 'Draw it, then guess', chain: 'Draw, write, pass it on', tees: 'Design a T-shirt', flock: 'How well do you know them?', nest: 'Sell a daft invention', acro: 'Turn letters into a phrase', peck: 'Ten quick thumb races' }; for (const k in TAGS) GAB[k].tag = TAGS[k];
export const GAB_IDS = Object.keys(GAB);
