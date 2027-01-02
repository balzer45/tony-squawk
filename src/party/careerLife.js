// What a career is made of besides the games: people who work for you, a nest that grows, summers, a page for every season, birds of the month, the all-time list, and what the flock says about it all.
// The same for basketball (career.js) and every league of sportCareer.js. Plain rules, no screen: careerLifeMenu.js shows them. Everything sits in S.career.life, and a career from before it existed simply starts with an empty one.
//   host: what a sport lends: { say(S, text), name(S), age(S), overall(S), games(S), legacy(S), wage(C), caps(S, n): lift n limits, camp(S, id): a training camp, line(S): this year's numbers as [[head, value], …], rec(S), club(S) }
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import { rivalName } from '../game/rivals.js';

/** The five steps of a specialty outside basketball: a kind says what the first three ask for, the last two are for a whole career of it. */
export const STEPS = ['Bronze', 'Silver', 'Gold', 'Hall of Fame', 'Legend'], marksOf = (P) => [...P[4], ...[1.9, 3.2].map((k) => Number((P[4][2] * k).toPrecision(2)))];
/** What all the specialties together put on top of each skill: two points a step, and never more than twelve. */
export const plusOf = (perks, at) => { const plus = {}; for (const [id, P] of Object.entries(perks)) { const n = at(id); if (n) plus[P[1]] = Math.min(12, (plus[P[1]] ?? 0) + n * 2); } return plus; };
/** In words, how far a specialty is. have: what has been done so far, at: the step, n: the skill it helps. */
export const stepWord = (P, have, at, n) => { const M = marksOf(P), now = at ? `Now +${at * 2} ${n}` : `Brings +2 ${n}`; return at >= M.length ? `Legend. +${at * 2} ${n}` : `${P[2]}: ${Math.floor(have).toLocaleString('en')} of ${M[at].toLocaleString('en')}. ${now}`; };
const round = Math.round, pct = (v) => clamp(v, 0, 100), whole = (v, hi) => clamp(Number.isFinite(+v) ? Math.floor(+v) : 0, 0, hi), rec = (v) => (v && typeof v === 'object' && !Array.isArray(v) ? v : {}), list = (v) => (Array.isArray(v) ? v : []);
export const fresh = () => ({ staff: {}, nest: {}, hist: [], feed: [], run: { g: 0, w: 0, n: 0 }, months: 0, sum: 0, medals: [0, 0, 0] });
/** The life of a career, made when there is none yet. */
export const lifeOf = (C) => (C.life ??= fresh());

// ---------- people who work for you
/** name, what each of three levels does, and what it is worth to boost(). */
export const STAFF = {
  trainer: ['A trainer of your own', 'Practice brings more', { drill: 0.35 }], press: ['Somebody for the press', 'New fans come faster', { fans: 0.25 }],
  mind: ['A mind coach', 'The coach forgives a bad night sooner', { calm: 0.25 }], manager: ['A business manager', 'Brands pay more', { ads: 0.25 }],
};
export const STEP = ['Part time', 'Full time', 'The best there is'], FEE = [250, 800, 2000], PAY = [3, 7, 13];
export const staffAt = (C, id) => C.life?.staff[id] ?? 0;
export function hire(C, id) { const L = lifeOf(C), at = L.staff[id] ?? 0; if (!STAFF[id] || at > 2 || C.feathers < FEE[at]) return false; C.feathers -= FEE[at]; L.staff[id] = at + 1; return true; }
export function letGo(C, id) { const L = lifeOf(C); if (!L.staff[id]) return false; delete L.staff[id]; return true; }
/** What they all cost for a game. */
export const upkeep = (C) => Object.values(C.life?.staff ?? {}).reduce((n, at) => n + (PAY[at - 1] ?? 0), 0);

// ---------- the nest
/** Bought once: name, what it does, feathers, and what it is worth to boost(). */
export const NEST = {
  table: ['A table for the whole team', 'Dinners do more for the locker room', 600, { dinner: 0.6 }], screens: ['A wall of screens', 'Film evenings impress the coach more', 700, { film: 0.75 }], yard: ['A practice yard behind the house', 'Practice brings more', 900, { drill: 0.25 }], gate: ['A gate with a window', 'Meeting fans brings more of them', 900, { meet: 0.5 }],
  guest: ['A guest room for rookies', 'The locker room remembers you over the summer', 1100, { summer: 1 }], pond: ['An ice pond', 'Your body ages two years later', 1600, { age: 2 }], hall: ['A trophy hall', 'Every honour pays a quarter more', 2000, { honour: 0.25 }], statue: ['A statue of yourself', 'New fans come faster, and the Hall of Fame has seen it too', 5000, { fans: 0.15, legacy: 4 }],
};
export function build(C, id) { const L = lifeOf(C), q = NEST[id]; if (!q || L.nest[id] || C.feathers < q[2]) return false; C.feathers -= q[2]; L.nest[id] = 1; return true; }
/** Everything that helps with one thing, added up: 0 is no help at all. */
export function boost(C, what) { const L = C?.life; if (!L) return 0; let n = 0; for (const id in L.staff) n += (STAFF[id]?.[2][what] ?? 0) * L.staff[id]; for (const id in L.nest) n += NEST[id]?.[3][what] ?? 0; return n; }

// ---------- after every game
/** How many games make a month here. */
export const monthOf = (games) => Math.max(4, round(games / 6));
/** g: { n: grade, top: the best grade there is, won, post, line: a few words about your night, foe: their nickname, share }. Returns what came of it: [[text, feathers], …]. */
export function afterGame(S, host, g) {
  const C = S.career, L = lifeOf(C), R = L.run, out = []; C.feathers = Math.max(0, C.feathers - round(upkeep(C) * (g.share ?? 1))); post(S, host, g); if (g.post) return out;
  R.g++; if (g.won) R.w++; R.n += g.n; if (R.g >= monthOf(host.games(S))) { if (R.n / R.g >= g.top * 0.72 && R.w / R.g >= 0.5) { L.months++; const pay = round(250 * (1 + boost(C, 'honour'))); C.feathers += pay; out.push(['Bird of the month', pay]); host.say(S, `${host.name(S)} is bird of the month.`); push(L, 'The league', `${host.name(S)}. Bird of the month. That is all. That is the post.`); } L.run = { g: 0, w: 0, n: 0 }; }
  return out;
}

// ---------- what the flock says
const VOICES = ['shrimp for lunch', 'one leg is enough', 'the real Gus', 'nest number nine', 'aunt Petunia', 'courtside Carl', 'feather weather', 'my other beak', 'Lagoon Larry', 'not a pelican', 'statistics stork', 'early bird Ed', 'wet socks', 'section 114', 'Marsh Martha'];
const SAYS = {
  great: ['I have watched {me} tonight and I have told my eggs about it.', 'Somebody check {me} for batteries.', '{line}. I typed that with my feet because my wings are in the air.', 'The {foe} are still looking for {me}. Behind you. Always behind you.', 'I named my boat after {me}. It is a small boat. It was a big night.', 'My grandmother does not like sports. My grandmother now owns a {me} shirt.'],
  good: ['Solid night from {me}. I nodded several times.', '{line}. You can build a house on that.', 'Nobody talks about how calm {me} is. I am talking about it. Loudly.', '{me} against the {foe}: yes please, more of that.', 'I said {me} would be good. Nobody was listening. I have witnesses: a duck.'],
  poor: ['{me} had one of those nights. I once walked into a glass door twice. It happens.', '{line}. I am choosing to remember other evenings.', 'Somebody hug {me}. Gently. The {foe} already did it less gently.', 'Not {me}\'s night. Not my night either, I dropped my shrimp.', 'I still believe in {me}. I also believe in the lake monster, so take that as you like.'],
  win: ['We won! I ran around the block! It is a big block!', 'The {foe} go home sad, and I go home hoarse.', 'Another win. I am starting to trust this team, which is how it always begins.'],
  loss: ['We lost. I am not upset. I have simply decided to live in the reeds for a while.', 'Lost to the {foe}. To the {foe}!', 'Coach, I have some ideas. I have drawn them on a napkin. Call me.'],
  post: ['Playoffs. I have not slept. I have not eaten. I have eaten a little.', 'If we lose this series I will blame the moon.', 'Playoff {me} walks differently. Look at the knees.'],
  rest: ['No {me} tonight. I watched the seat.', 'Is {me} all right? Is anybody?'],
};
const push = (L, who, text) => { L.feed.unshift({ who, text }); L.feed.length = Math.min(L.feed.length, 8); };
function post(S, host, g) { const L = lifeOf(S.career), rng = makeRng(`${S.seed}/${S.year}/${S.career.played ?? 0}/${g.foe}/post`), mood = g.out ? 'rest' : g.n >= g.top * 0.8 ? 'great' : g.n >= g.top * 0.45 ? 'good' : 'poor', fill = (t) => t.replaceAll('{me}', host.name(S)).replaceAll('{foe}', g.foe).replaceAll('{line}', g.line ?? 'What a night'); const two = [mood, ...(g.alone ? [] : rng.chance(0.55) ? [g.post ? 'post' : g.won ? 'win' : 'loss'] : [])].slice(0, 2); for (const k of two) push(L, rng.pick(VOICES), fill(rng.pick(SAYS[k]))); }

// ---------- the summer: one thing a year
/** name, what it does, and the overall strength it asks for. */
export const SUMMERS = {
  camp: ['Training camp', 'Two weeks of nothing but work. Practice for the whole year in one go', 0], legend: ['Learn from an old legend', 'They show you one thing nobody else knows: two of your limits go up by 2', 0], nation: ['Play for the national flock', 'A tournament far away. A medal if you are good, and new fans either way', 72],
  holiday: ['A holiday with the team', 'The locker room and the coach like you more when you come back', 0], screen: ['A part in a film', 'You play a lamp. More fans, and 500 feathers', 0], give: ['Build a court for the kids at home', 'Costs 300 feathers. The fans never forget it', 0],
};
export const canSummer = (S) => lifeOf(S.career).sum !== S.year;
/** Returns what came of it in words, or ''. */
export function goSummer(S, host, id) {
  const C = S.career, L = lifeOf(C), q = SUMMERS[id], o = host.overall(S), rng = makeRng(`${S.seed}/${S.year}/summer`); if (!q || !canSummer(S) || o < q[2] || (id === 'give' && C.feathers < 300)) return ''; L.sum = S.year; const more = (n) => { const f = round(n * (1 + boost(C, 'fans'))); C.fans += f; return `${f.toLocaleString('en')} new fans`; };
  if (id === 'camp') return host.camp(S); if (id === 'legend') return host.caps(S, 2); if (id === 'holiday' && host.rest) return host.rest(S); if (id === 'holiday') { for (const [k, n] of [['chem', 14], ['trust', 6]]) C[k] = pct(C[k] + n); return 'Eleven birds, one tent. Nobody will ever speak of it, and everybody is closer for it.'; }
  if (id === 'screen') { C.feathers += 500; return `Your lamp was the best thing in it, wrote one critic. 500 feathers and ${more(1500 + C.fans * 0.12)}.`; } if (id === 'give') { C.feathers -= 300; if (!host.rest) C.trust = pct(C.trust + 4); return `On the first day a very small bird missed forty shots in a row and did not go home. ${more(1000 + C.fans * 0.16)}.`; }
  const v = o + rng.range(-9, 9), m = v > 93 ? 0 : v > 86 ? 1 : v > 79 ? 2 : -1, fans = more(600 + C.fans * (0.06 + (m < 0 ? 0 : 0.05 * (3 - m)))); if (m < 0) return `Out in the quarter-finals. You sang the anthem very well. ${fans}.`; L.medals[m]++; const pay = round([1500, 800, 400][m] * (1 + boost(C, 'honour'))); C.feathers += pay; C.honours.push({ y: S.year, ...(S.club ? { c: S.club } : {}), k: ['gold', 'silver', 'bronze'][m], text: `${['Gold', 'Silver', 'Bronze'][m]} with the national flock` }); host.say(S, `${host.name(S)} brings home ${['gold', 'silver', 'bronze'][m]} with the national flock.`); return `${['Gold! You cried. The whole marsh cried', 'Silver. So close that you can still taste it', 'Bronze, and the best bronze anybody has ever seen'][m]}. ${pay} feathers and ${fans}.`;
}

// ---------- a page for every season
/** Called once when a season ends, before the numbers of the year are cleared. */
export function closeYear(S, host, got = []) { const L = lifeOf(S.career); if (L.hist.some((h) => h.y === S.year)) return; L.hist.push({ y: S.year, c: host.club(S), age: host.age(S), o: host.overall(S), rec: host.rec(S), line: host.line(S), got: got.map((q) => q[0]).slice(0, 8), months: L.months - L.hist.reduce((n, h) => n + (h.months ?? 0), 0) }); L.hist.length = Math.min(L.hist.length, 30); L.run = { g: 0, w: 0, n: 0 }; }
/** What the months, the medals and the statue add to a place in history. */
export const lasting = (C) => { const L = C.life; return L ? L.months + L.medals[0] * 5 + L.medals[1] * 3 + L.medals[2] * 2 + boost(C, 'legacy') : 0; };
/** The twelve greatest before you, and you among them: [{ name, n, what, me }], best first. The same twelve for the whole career. */
export function greats(S, host) {
  const rng = makeRng(`${S.seed}/greats`), steps = [252, 214, 186, 160, 138, 117, 98, 82, 66, 51, 37, 24], what = ['never once smiled', 'played on one leg for a year', 'had a sandwich named after them', 'was traded for a boat', 'invented the towel wave', 'could not swim', 'retired four times', 'slept standing up before every final', 'owned eleven identical hats', 'spoke only to the ball', 'won a ring and lost it in a lake', 'is now a lighthouse keeper'], used = new Set(), order = [...what].sort((a, b) => makeRng(`${S.seed}/${a}`).next() - makeRng(`${S.seed}/${b}`).next());
  const L = steps.map((m) => round(m * (host.scale ?? 1))).map((n, i) => { let name = rivalName(rng); while (used.has(name)) name = rivalName(rng); used.add(name); return { name, n: n + rng.int(-6, 6), what: order[i] }; }); return [...L, { name: host.name(S), n: host.legacy(S), what: '', me: true }].sort((a, b) => b.n - a.n || (a.me ? -1 : 1));
}

/** Makes sense of a life read back from a file. */
export function soundLife(C) {
  const q = rec(C.life), L = fresh(); for (const id in STAFF) { const n = whole(rec(q.staff)[id], 3); if (n) L.staff[id] = n; } for (const id in NEST) if (rec(q.nest)[id]) L.nest[id] = 1;
  L.hist = list(q.hist).filter((h) => h && Number.isFinite(h.y)).slice(0, 30).map((h) => ({ y: h.y, c: `${h.c ?? ''}`, age: whole(h.age, 99), o: whole(h.o, 99), rec: `${h.rec ?? ''}`, line: list(h.line).filter((x) => Array.isArray(x) && x.length === 2).map((x) => [`${x[0]}`, `${x[1]}`]), got: list(h.got).map(String), months: whole(h.months, 99) }));
  L.feed = list(q.feed).filter((f) => f && f.text).slice(0, 8).map((f) => ({ who: `${f.who}`, text: `${f.text}` })); L.run = { g: whole(q.run?.g, 99), w: whole(q.run?.w, 99), n: whole(q.run?.n, 999) }; L.months = whole(q.months, 999); L.sum = whole(q.sum, 99); L.medals = [0, 1, 2].map((i) => whole(list(q.medals)[i], 30)); C.life = L;
}

/** What a great career leaves to the next one: feathers to begin with, and a name to mention. n: the points of the one before. */
export const inherit = (n) => ({ feathers: clamp(round(n * 6), 0, 1200), crown: n >= 50 ? 1 : 0 });
