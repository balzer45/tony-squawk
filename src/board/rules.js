// Flamingo party: the whole game as rules, without a screen. One state G that can be written to a file, and act(G, choice), which plays on until a person has to
// decide something. What happened on the way comes back as a list of beats, which the board plays out one after another. Everything random comes from the seed and a
// counter in G, so on a LAN every computer that hears the same choices sees the same party.
import { makeRng } from '../core/rng.js';
import { BOARDS, STOPS, moved } from './boards.js';

export const ROUNDS = [5, 8, 10, 15, 20], PURSE = 10, BAG = 3, MOST = 6, LAST = 3, WILD = 2;
/** price: 0 means a shop never has it. pick: what has to be chosen when it is used. passive: it works by itself. trap: it stays behind on the space. */
export const ITEMS = {
  twin: { name: 'Double dice', price: 6, word: 'Roll two dice this turn' },
  trio: { name: 'Triple dice', price: 13, word: 'Roll three dice this turn' },
  pick: { name: 'Honest dice', price: 9, word: 'Choose what you roll, 1 to 10', pick: 'number' },
  tiny: { name: 'Baby steps', price: 3, word: 'Roll 1 to 3 this turn' },
  swap: { name: 'Swap feather', price: 8, word: 'Change places with somebody', pick: 'bird' },
  taxi: { name: 'Goose taxi', price: 24, word: 'Ride straight to the golden goose' },
  tube: { name: 'Flamingo cannon', price: 5, word: 'Lands you anywhere at all' },
  net: { name: 'Shrimp net', price: 4, word: 'Stays on this space. Whoever passes loses 10 shrimp to you', trap: true },
  honey: { name: 'Honey', price: 5, word: 'Stays on this space. The next bird gets stuck here', trap: true },
  rain: { name: 'Rain cloud', price: 5, word: 'Somebody rolls only 1 to 3 on their next turn', pick: 'bird' },
  claw: { name: 'Sticky claw', price: 7, word: 'Takes an item from somebody', pick: 'bird' },
  magnet: { name: 'Shrimp magnet', price: 6, word: 'A shrimp for every step this turn, two if you roll low' },
  whistle: { name: 'Pigeon whistle', price: 16, word: 'Calls the pickpocket pigeon to you' },
  heron: { name: 'Bodyguard heron', price: 6, word: 'Stops the next thief by itself', passive: true },
};
export const ITEM_IDS = Object.keys(ITEMS);
/** What is handed out when the party is over, if the players want it. */
export const HONOURS = {
  games: ['Minigame master', 'won the most minigames'], steps: ['Tireless feet', 'walked the furthest'], events: ['Curious beak', 'found the most surprises'],
  bad: ['Unlucky duckling', 'landed on the most red spaces'], items: ['Handy bird', 'used the most items'], spent: ['Big spender', 'spent the most in shops and on pigeons'],
};
export const TUNES = { plain: ['An easy one', 'Nothing special this round'], double: ['Double time', 'Plus and minus count double'], flip: ['B-side', 'Plus takes and minus gives'], two: ['Two-step', 'Everybody rolls two dice'], sale: ['Bargain boogie', 'Shops charge half'] };
const five = (n) => Math.max(0, Math.round(n));

export function newBoardGame({ seed, board, rounds, people, pool, honours = true }) {
  const G = { v: 2, seed, board, rounds, round: 1, turn: 0, tick: 0, phase: 'start', stage: 'start', left: 0, want: null, used: false, honours, pool, bag: [], goose: -1, price: 20, bank: 0, traps: {}, wet: false, heat: 0, hot: false, tune: 'plain', last: null, duel: null, order: [],
    people: people.slice(0, MOST).map((p) => ({ key: p.key, name: p.name, human: !!p.human, skill: p.skill ?? 0.6, pos: 0, shrimp: PURSE, eggs: 0, items: [], rain: false, stuck: false, colour: '', n: { games: 0, steps: 0, events: 0, bad: 0, items: 0, spent: 0 } })) };
  return G;
}
const dice = (G) => makeRng(`${G.seed}/board/${G.tick++}`), at = (G, i) => BOARDS[G.board].nodes[i], me = (G) => G.order[G.turn], who = (G) => G.people[me(G)];
export const boardOf = (G) => BOARDS[G.board], turnOf = (G) => me(G);
/** First eggs, then shrimp. */
export const placeOf = (G, i) => { const w = (p) => p.eggs * 1e4 + p.shrimp, a = w(G.people[i]); return 1 + G.people.filter((p) => w(p) > a).length; };
export const ranking = (G) => G.people.map((_, i) => i).sort((a, b) => placeOf(G, a) - placeOf(G, b) || a - b);
export const finale = (G) => G.round > G.rounds - LAST && G.rounds > LAST;
/** The last two rounds are chaos: two dice for everybody, most spaces turn into something else, disasters at the start of each round, a goose that panics, and minigames worth double. */
export const wild = (G) => G.rounds >= 5 && G.round > G.rounds - WILD;
export const UPSETS = {
  shuffle: ['Musical chairs', 'Everybody lands where somebody else was standing.'], rain: ['Shrimp shower', 'It rains shrimp. Everybody grabs what they can.'], purses: ['Purse swap', 'The fullest purse and the emptiest one change owners.'], sale: ['Golden sale', 'The goose has lost her mind: eggs cost 10 shrimp.'],
  mines: ['Mind your step', 'Nets and honey, all over the board.'], comets: ['Comets', 'Two birds are about to have a bad day.'], gifts: ['Gifts for everybody', 'An item each. Use it while you can.'], stampede: ['Stampede', 'Everybody runs six spaces on, whether they like it or not.'], bounty: ['Egg on the table', 'Whoever wins this round\'s minigame gets a golden egg.'],
};
/** Ways on from a space. The sandbar is gone at high tide. */
export const onward = (G, i) => { const L = at(G, i).next.filter((n) => !(G.wet && at(G, n).way === 'low' && G.board === 'lagoon' && at(G, i).way !== 'low')); return L.length ? L : at(G, i).next; };
/** Steps from every space to a goal, stops not counted. */
export function far(G, goal) { const N = boardOf(G).nodes, D = Array(N.length).fill(Infinity), Q = [goal]; D[goal] = 0; while (Q.length) { const i = Q.shift(); for (const p of N[i].prev) { const d = D[i] + (STOPS.includes(N[i].type) ? 0 : 1); if (d < D[p] && onward(G, p).includes(i)) { D[p] = d; Q.push(p); } } } return D; }

// ---------- giving and taking. B: the beats so far
function pay(G, B, i, d, why = '') { const p = G.people[i], was = p.shrimp; p.shrimp = Math.max(0, was + five(Math.abs(d)) * Math.sign(d)); const got = p.shrimp - was; B.push({ t: 'shrimp', p: i, d: got, now: p.shrimp, why }); return got; }
function lay(G, B, i, d, why = '') { const p = G.people[i], was = p.eggs; p.eggs = Math.max(0, was + d); if (p.eggs !== was) B.push({ t: 'egg', p: i, d: p.eggs - was, now: p.eggs, why }); return p.eggs - was; }
function hand(G, B, i, k) { const p = G.people[i]; if (p.items.length >= BAG) { B.push({ t: 'say', p: i, text: 'The bag is full. 5 shrimp instead.' }); pay(G, B, i, 5); return false; } p.items.push(k); B.push({ t: 'item', p: i, k, d: 1 }); return true; }
function drop(G, B, i, k) { const p = G.people[i], n = p.items.indexOf(k); if (n < 0) return false; p.items.splice(n, 1); B.push({ t: 'item', p: i, k, d: -1 }); return true; }
/** A bodyguard stops a thief once. */
function guarded(G, B, i) { if (!drop(G, B, i, 'heron')) return false; B.push({ t: 'say', p: i, text: `${G.people[i].name}'s bodyguard heron steps in. Nothing is taken.`, big: true }); return true; }
const jump = (G, B, i, n, how) => { G.people[i].pos = n; B.push({ t: 'jump', p: i, n, how }); };
/** The goose finds a new nest: never close to the old one, never under somebody, and within reach of the birds, so that a long board does not mean a long wait. */
function flyGoose(G, B, first = false) {
  const r = dice(G), E = boardOf(G).eggs.filter((n) => n !== G.goose && !G.people.some((p) => p.pos === n) && !(G.wet && at(G, n).way === 'low')), was = G.goose, L = E.filter((n) => was < 0 || Math.hypot(at(G, n).x - at(G, was).x, at(G, n).z - at(G, was).z) > 34), all = L.length ? L : E.length ? E : boardOf(G).eggs;
  const way = (n) => { const D = far(G, n), W = G.people.map((p) => D[p.pos]).sort((a, b) => a - b); return W[0] < 5 ? 99 : W.reduce((a, d) => a + Math.min(d, 45), 0); }, near = first ? all : all.map((n) => [n, way(n)]).sort((a, b) => a[1] - b[1]).slice(0, 2).map((q) => q[0]);
  G.goose = r.pick(near); if (G.board === 'hotel') G.price = r.pick(wild(G) && G.upsets?.includes('sale') ? [10] : [10, 20, 20, 30, 40]); B.push({ t: 'goose', n: G.goose, was, price: G.price });
}
const shuffle = (r, L) => { for (let i = L.length - 1; i > 0; i--) { const j = r.int(0, i); [L[i], L[j]] = [L[j], L[i]]; } return L; };
const ask = (G, kind, opts, more = {}) => { G.want = { p: me(G), kind, opts, ...more }; };
const rivals = (G, i, test = () => true) => G.people.map((p, n) => ({ v: n, p })).filter((q) => q.v !== i && test(q.p)).map((q) => ({ v: q.v, bird: q.v }));

// ---------- playing on
/** One choice. Returns the beats it leads to, or null when it is not a choice right now. */
export function act(G, v) {
  const B = []; if (G.phase === 'start') { begin(G, B); go(G, B); return B; } const W = G.want; if (!W) return null; const o = W.opts.find((q) => q.v === v && !q.off); if (!o) return null;
  G.want = null; answer(G, B, W, o.v); go(G, B); return B;
}
/** Play on by itself until a person must choose, or a minigame starts. */
function go(G, B) { for (let k = 0; k < 4000 && !G.want && G.phase === 'turn'; k++) { STAGES[G.stage](G, B); while (G.want && !G.people[G.want.p].human) { const W = G.want, v = brain(G, W); G.want = null; B.push({ t: 'chose', p: W.p, kind: W.kind, v }); answer(G, B, W, v); } } }
function begin(G, B) {
  const r = dice(G), rolls = G.people.map(() => r.int(1, 10)); for (let i = 0; i < rolls.length; i++) while (rolls.indexOf(rolls[i]) !== i) rolls[i] = r.int(1, 10);   // nobody rolls the same
  G.order = rolls.map((_, i) => i).sort((a, b) => rolls[b] - rolls[a]); B.push({ t: 'order', rolls, order: [...G.order] }); flyGoose(G, B, true); G.phase = 'turn'; roundUp(G, B); G.stage = 'start';
}
const STAGES = {
  start(G, B) {
    const i = me(G), p = who(G); G.used = false; G.roll = { n: (G.tune === 'two' && G.board === 'disco') || wild(G) ? 2 : 1, top: 10 }; G.pull = false; B.push({ t: 'turn', p: i, round: G.round });
    if (p.stuck) { p.stuck = false; p.colour = 'x'; B.push({ t: 'say', p: i, text: `${p.name} is stuck in honey and misses this turn.`, big: true }); G.stage = 'end'; return; }
    if (p.rain) { p.rain = false; G.roll = { n: 1, top: 3 }; B.push({ t: 'say', p: i, text: 'The rain cloud is still there. 1 to 3 this turn.' }); } G.stage = 'choose';
  },
  choose(G) { ask(G, 'turn', [{ v: 'roll' }, ...(G.used ? [] : [...new Set(who(G).items)].filter((k) => !ITEMS[k].passive).map((k) => ({ v: k, item: k, off: ITEMS[k].trap && G.traps[who(G).pos] ? 'Something lies here already' : ITEMS[k].pick === 'bird' && !targets(G, k).length ? 'Nobody to use it on' : '' })))]); },
  roll(G, B) {
    const r = dice(G), i = me(G), D = G.fix ? [G.fix] : Array.from({ length: G.roll.n }, () => r.int(1, G.roll.top)); G.fix = 0; let sum = D.reduce((a, b) => a + b, 0); B.push({ t: 'dice', p: i, dice: D, sum });
    if (D.length > 1 && D.every((d) => d === D[0])) pay(G, B, i, D.length > 2 ? 30 : 10, D.length > 2 ? 'Three of a kind!' : 'A pair!'); if (G.board === 'moon') { sum++; B.push({ t: 'say', p: i, text: 'Light feet: one more' }); } G.left = sum; G.low = sum < 5; G.stage = 'walk';
  },
  walk(G, B) {
    if (G.left <= 0) { G.stage = 'land'; return; } const L = onward(G, who(G).pos); if (L.length > 1) { const D = far(G, G.goose); return ask(G, 'path', L.map((n) => ({ v: n, node: n, far: Number.isFinite(D[n]) ? D[n] + (STOPS.includes(at(G, n).type) ? 0 : 1) : null }))); } step(G, B, L[0]);
  },
  land(G, B) { G.stage = 'end'; land(G, B); },
  end(G, B) { if (wild(G) && dice(G).chance(0.3)) { B.push({ t: 'say', p: me(G), text: 'All this noise! The goose panics.', goose: true }); flyGoose(G, B); } G.turn++; if (G.turn < G.order.length) { G.stage = 'start'; return; } G.turn = 0; teamUp(G, B); },
};
function step(G, B, n) {
  const i = me(G), p = who(G), N = at(G, n), stop = STOPS.includes(N.type); p.pos = n; if (!stop) { G.left--; p.n.steps++; } B.push({ t: 'step', p: i, n, left: G.left }); if (G.pull && !stop) pay(G, B, i, G.low ? 2 : 1);
  const T = G.traps[n]; if (T && T.by !== i) { delete G.traps[n]; B.push({ t: 'trap', n, k: T.k, on: false }); if (T.k === 'net') { if (!guarded(G, B, i)) { const got = -pay(G, B, i, -10, T.by < 0 ? 'A net!' : `${G.people[T.by].name}'s net!`); if (T.by >= 0) pay(G, B, T.by, got); else { G.bank += got; B.push({ t: 'bank', now: G.bank }); } } } else { p.stuck = false; G.left = 0; B.push({ t: 'say', p: i, text: `Honey! ${p.name} stops right here.`, big: true }); } }
  if (n === G.goose) return goose(G, B); if (stop) STOP[N.type](G, B);
}
function goose(G, B) { const p = who(G); if (p.shrimp < G.price) { B.push({ t: 'say', p: me(G), text: `A golden egg costs ${G.price} shrimp. ${p.name} has ${p.shrimp}.`, goose: true }); return; } ask(G, 'egg', [{ v: 'yes' }, { v: 'no' }], { price: G.price }); }
const STOP = {
  shop(G, B) {
    const r = dice(G), p = who(G), half = G.board === 'disco' && G.tune === 'sale', late = G.round > G.rounds / 2, L = shuffle(r, ITEM_IDS.filter((k) => k !== 'taxi' || late)).slice(0, 5).sort((a, b) => ITEMS[a].price - ITEMS[b].price), cost = (k) => Math.ceil(ITEMS[k].price / (half ? 2 : 1));
    if (p.items.length >= BAG) return B.push({ t: 'say', p: me(G), text: 'The shop waves. The bag is full.' }); if (p.shrimp < Math.min(...L.map(cost))) return B.push({ t: 'say', p: me(G), text: 'The shop is open, but the purse is empty.' });
    ask(G, 'shop', [...L.map((k) => ({ v: k, item: k, price: cost(k), off: cost(k) > p.shrimp ? 'Too expensive' : '' })), { v: 'no' }]);
  },
  bank(G, B) { if (G.left <= 0) return; const got = -pay(G, B, me(G), -3, 'Bank fee'); G.bank += got; B.push({ t: 'bank', now: G.bank }); },
  pigeon(G, B) { const i = me(G), L = rivals(G, i, (p) => p.shrimp > 0), E = rivals(G, i, (p) => p.eggs > 0), p = who(G); if (!L.length && !E.length) return B.push({ t: 'say', p: i, text: 'The pigeon shrugs. Nobody has anything worth taking.' }); ask(G, 'pigeon', [{ v: 'shrimp', off: L.length ? '' : 'Nobody has any' }, { v: 'egg', price: 50, off: !E.length ? 'Nobody has one' : p.shrimp < 50 ? 'Too expensive' : '' }, { v: 'no' }]); },
};
const targets = (G, k) => rivals(G, me(G), (p) => (k === 'claw' ? p.items.length > 0 : k === 'rain' ? !p.rain : true));

function answer(G, B, W, v) {
  const i = W.p, p = G.people[i]; switch (W.kind) {
    case 'turn': {
      if (v === 'roll') { G.stage = 'roll'; return; } const I = ITEMS[v]; if (I.pick === 'number') return ask(G, 'number', Array.from({ length: 10 }, (_, n) => ({ v: n + 1 })), { item: v }); if (I.pick === 'bird') return ask(G, 'target', targets(G, v), { item: v, why: v }); use(G, B, v); return;
    }
    case 'number': G.fix = v; use(G, B, 'pick'); return;
    case 'target': if (W.why === 'pigeon') return rob(G, B, i, v, 'shrimp'); if (W.why === 'pigeonegg') return rob(G, B, i, v, 'egg'); if (W.why === 'duel') return callOut(G, B, v); use(G, B, W.item, v); return;
    case 'path': step(G, B, v); return;
    case 'egg': if (v === 'no') { B.push({ t: 'say', p: i, text: 'No egg today. The goose is offended.', goose: true }); return; } pay(G, B, i, -G.price); lay(G, B, i, 1, 'A golden egg!'); flyGoose(G, B); return;
    case 'shop': if (v === 'no') return; { const o = W.opts.find((q) => q.v === v); p.n.spent += o.price; pay(G, B, i, -o.price); hand(G, B, i, v); } return;
    case 'pigeon': if (v === 'no') return; if (v === 'egg') { p.n.spent += 50; pay(G, B, i, -50, 'The pigeon wants paying first'); } ask(G, 'target', rivals(G, i, (q) => (v === 'egg' ? q.eggs > 0 : q.shrimp > 0)), { why: v === 'egg' ? 'pigeonegg' : 'pigeon' }); return;
    case 'lift': case 'rocket': jump(G, B, i, v, W.kind); return;
  }
}
/** An item is used. Dice change the roll that follows; the rest happens at once. */
function use(G, B, k, on) {
  const i = me(G), p = who(G), r = dice(G); drop(G, B, i, k); p.n.items++; G.used = true; B.push({ t: 'use', p: i, k, on });
  if (k === 'twin') G.roll = { n: Math.max(2, G.roll.n), top: G.roll.top }; else if (k === 'trio') G.roll = { n: 3, top: G.roll.top }; else if (k === 'tiny') G.roll = { n: 1, top: 3 }; else if (k === 'magnet') G.pull = true; else if (k === 'pick') G.roll = { n: 1, top: 10 };
  else if (k === 'swap') { const a = p.pos, b = G.people[on].pos; jump(G, B, i, b, 'swap'); jump(G, B, on, a, 'swap'); } else if (k === 'taxi') { jump(G, B, i, G.goose, 'taxi'); goose(G, B); }
  else if (k === 'tube') { const N = boardOf(G).nodes.filter((n) => !STOPS.includes(n.type) && n.id !== p.pos && n.id !== G.goose && !(G.wet && n.way === 'low')); jump(G, B, i, r.pick(N).id, 'tube'); }
  else if (ITEMS[k].trap) { G.traps[p.pos] = { k, by: i }; B.push({ t: 'trap', n: p.pos, k, by: i, on: true }); } else if (k === 'rain') { G.people[on].rain = true; B.push({ t: 'say', p: on, text: `A small cloud settles over ${G.people[on].name}.`, big: true }); }
  else if (k === 'claw') { if (!guarded(G, B, on)) { const it = r.pick(G.people[on].items); drop(G, B, on, it); hand(G, B, i, it); } } else if (k === 'whistle') STOP.pigeon(G, B);
}
function rob(G, B, i, on, what) { if (guarded(G, B, on)) return; B.push({ t: 'rob', p: i, on, what }); if (what === 'egg') { lay(G, B, on, -1); lay(G, B, i, 1, 'A stolen egg is still an egg'); return; } const got = -pay(G, B, on, -(dice(G).int(5, 14) + (finale(G) ? 5 : 0)), 'The pigeon!'); pay(G, B, i, got); }

// ---------- landing
/** What a space counts as right now. */
export function kindNow(G, n) { const k = at(G, n).type; if (k === 'plus' && ((G.board === 'volcano' && G.hot) || (G.board === 'disco' && G.tune === 'flip'))) return strange(G, n) ?? 'minus'; if (k === 'minus' && G.board === 'disco' && G.tune === 'flip') return strange(G, n) ?? 'plus'; return (k === 'plus' || k === 'minus') && n !== G.goose ? strange(G, n) ?? k : k; }
/** In the last two rounds two plain spaces out of three are something else, and something else again the round after. */
const ODD = ['luck', 'count', 'event', 'item', 'duel', 'event', 'luck', 'count'];
function strange(G, n) { if (!wild(G)) return null; const h = (n * 7 + G.round * 5) % 24; return h < 16 ? ODD[h % 8] : null; }
function land(G, B) {
  const i = me(G), p = who(G), N = at(G, p.pos), k = kindNow(G, N.id); if (N.ice && !G.slid) { G.slid = true; G.left = 2; G.stage = 'walk'; B.push({ t: 'say', p: i, text: 'Ice! Two more, like it or not.', big: true }); return; } G.slid = false;
  p.colour = k === 'plus' ? 'blue' : k === 'minus' || k === 'count' ? 'red' : ''; const much = 3 * (finale(G) ? 2 : 1) * (G.board === 'disco' && G.tune === 'double' ? 2 : 1); LAND[k]?.(G, B, i, p, much); 
}
const LAND = {
  plus: (G, B, i, p, n) => pay(G, B, i, n), minus: (G, B, i, p, n) => { p.n.bad++; pay(G, B, i, -n); },
  bank(G, B, i) { B.push({ t: 'say', p: i, text: G.bank ? `The bank opens its doors: ${G.bank} shrimp!` : 'The bank is empty. Somebody has to pay in first.', big: true }); if (G.bank) { pay(G, B, i, G.bank); G.bank = 0; B.push({ t: 'bank', now: 0 }); } }, shop() {}, pigeon() {},
  item(G, B, i) { const r = dice(G), late = placeOf(G, i) > G.people.length / 2, L = shuffle(r, ITEM_IDS.filter((k) => (late ? ITEMS[k].price > 3 : ITEMS[k].price < 14))).slice(0, 5), k = r.pick(L); B.push({ t: 'wheel', p: i, kind: 'item', opts: L, v: k }); hand(G, B, i, k); },
  luck(G, B, i) {
    const r = dice(G), L = shuffle(r, ['ten', 'twenty', 'toll', 'gift', 'again', ...(placeOf(G, i) === G.people.length && G.round > 2 ? ['egg'] : [])]).slice(0, 5), k = r.pick(L); B.push({ t: 'wheel', p: i, kind: 'luck', opts: L, v: k });
    if (k === 'ten') pay(G, B, i, 10); if (k === 'twenty') pay(G, B, i, 20); if (k === 'toll') { let n = 0; G.people.forEach((_, j) => { if (j !== i) n -= pay(G, B, j, -5); }); pay(G, B, i, n); } if (k === 'gift') { hand(G, B, i, r.pick(ITEM_IDS)); hand(G, B, i, r.pick(ITEM_IDS)); } if (k === 'egg') lay(G, B, i, 1, 'An egg, just like that!'); if (k === 'again') { G.stage = 'roll'; G.roll = { n: 1, top: 10 }; }
  },
  count(G, B, i, p) {
    p.n.bad++; const r = dice(G), L = shuffle(r, ['ten', 'half', 'poor', 'share', 'goose', 'bag', ...(p.eggs && finale(G) ? ['egg'] : [])]).slice(0, 5), k = r.pick(L); B.push({ t: 'wheel', p: i, kind: 'count', opts: L, v: k });
    if (k === 'ten') pay(G, B, i, -10); if (k === 'half') pay(G, B, i, -Math.floor(p.shrimp / 2)); if (k === 'poor') { const last = ranking(G).at(-1); if (last === i) pay(G, B, i, 10, 'The Count takes pity'); else pay(G, B, last, -pay(G, B, i, -15)); } if (k === 'share') { const all = Math.floor(G.people.reduce((n, q) => n + q.shrimp, 0) / G.people.length); G.people.forEach((q, j) => pay(G, B, j, all - q.shrimp)); }
    if (k === 'goose') flyGoose(G, B); if (k === 'bag') { if (p.items.length) for (const q of [...p.items]) drop(G, B, i, q); else pay(G, B, i, -5); } if (k === 'egg') lay(G, B, i, -1);
  },
  duel(G, B, i) { const L = rivals(G, i, (p) => p.shrimp > 0); if (who(G).shrimp <= 0 || !L.length) { B.push({ t: 'say', p: i, text: 'A duel needs a purse on both sides. Not today.' }); return; } ask(G, 'target', L, { why: 'duel' }); },
  event(G, B, i, p) { p.n.events++; EVENTS[G.board](G, B, i, p, dice(G)); },
};
const tell = (B, i, title, text) => B.push({ t: 'event', p: i, title, text });
/** Everybody within n spaces ahead of a place. */
function ahead(G, n, far) { const out = []; for (let k = 0; k < far; k++) { n = at(G, n).next[0]; out.push(n); } return out; }
const EVENTS = {
  lagoon(G, B, i, p, r) { const N = boardOf(G).nodes; if (r.chance(0.55)) { const n = r.pick(N.filter((q) => !STOPS.includes(q.type) && q.way !== 'low' && Math.hypot(q.x - N[p.pos].x, q.z - N[p.pos].z) > 44)).id; tell(B, i, 'Whale ride', 'A whale has to go that way anyway. Hold on to something.'); jump(G, B, i, n, 'whale'); } else { tell(B, i, 'Low water', 'The sea pulls back, and look what it left behind.'); pay(G, B, i, r.int(8, 14)); } },
  volcano(G, B, i, p, r) { if (r.chance(0.6)) { tell(B, i, 'Do not poke it', `${p.name} pokes the mountain. The mountain notices.`); heat(G, B, 1); } else { const L = ranking(G), foe = L[0] === i ? L[1] : L[0]; tell(B, i, 'Lava bomb', `A glowing rock comes down on ${G.people[foe].name}.`); B.push({ t: 'boom', n: G.people[foe].pos }); pay(G, B, foe, -8); } },
  disco(G, B, i, p, r) { if (r.chance(0.5)) { tell(B, i, 'Conga line', `${p.name} starts a conga, and the whole room joins the end of it.`); G.people.forEach((_, j) => { if (j !== i) jump(G, B, j, p.pos, 'conga'); }); } else { const n = G.people.length * 3; tell(B, i, 'Spotlight', `All eyes on ${p.name}. The crowd throws shrimp.`); pay(G, B, i, n); } },
  moon(G, B, i, p, r) { const N = boardOf(G).nodes, L = shuffle(r, N.filter((q) => !STOPS.includes(q.type) && q.id !== p.pos && q.id !== G.goose)).slice(0, 3); tell(B, i, 'The motel rocket', 'Check-out was hours ago. Choose where to be dropped off.'); const D = far(G, G.goose); ask(G, 'rocket', L.map((q) => ({ v: q.id, node: q.id, far: Number.isFinite(D[q.id]) ? D[q.id] : null }))); },
  fjord(G, B, i, p, r) { if (r.chance(0.65)) { const L = ahead(G, p.pos, 20); tell(B, i, 'Snowball', `${p.name} sneezes. High above, something large starts to roll.`); B.push({ t: 'ball', path: L }); G.people.forEach((q, j) => { if (j !== i && L.includes(q.pos)) { pay(G, B, j, -6, 'Flattened!'); jump(G, B, j, L.at(-1), 'ball'); } }); } else { tell(B, i, 'Hot chocolate', 'A walrus hands out hot chocolate, and a little something for the road.'); hand(G, B, i, r.pick(ITEM_IDS)); } },
  hotel(G, B, i, p, r) {
    if (r.chance(0.5)) { const FACES = ['shrimp', 'cherry', 'goose'], S = r.chance(0.45) ? Array(3).fill(r.pick(['shrimp', 'shrimp', 'cherry', 'cherry', 'goose'])) : [0, 1, 2].map(() => r.pick(FACES)), same = S.every((x) => x === S[0]), pair = !same && new Set(S).size === 2; tell(B, i, 'Slot machine', 'The machine in the lobby starts by itself.'); B.push({ t: 'slots', p: i, faces: S }); if (same && S[0] === 'goose') lay(G, B, i, 1, 'Jackpot! A golden egg'); else pay(G, B, i, same ? (S[0] === 'shrimp' ? 25 : 15) : pair ? 5 : -2, same ? 'Three of a kind!' : pair ? 'A pair' : 'Nothing. That was 2 shrimp'); }
    else { tell(B, i, 'The lift', 'Going up? Going down? The lift is listening, for once.'); const N = boardOf(G).nodes, D = far(G, G.goose); ask(G, 'lift', [4, 18, 36].filter((n) => n !== p.pos).map((n) => ({ v: n, node: n, floor: N[n].y < 3 ? 'Ground floor' : N[n].y < 10 ? 'First floor' : 'Second floor', far: Number.isFinite(D[n]) ? D[n] : null }))); }
  },
};
function heat(G, B, n) {
  G.heat += n; B.push({ t: 'heat', now: Math.min(5, G.heat) }); if (G.heat < 5) return; G.heat = 0; G.hot = true; G.hotFor = 1; B.push({ t: 'erupt' }); G.people.forEach((p, j) => { if (at(G, p.pos).way === 'high') { pay(G, B, j, -10, 'Off the mountain!'); jump(G, B, j, 48, 'thrown'); } }); if (at(G, G.goose).way === 'high') flyGoose(G, B); B.push({ t: 'heat', now: 0, hot: true });
}
/** What a board does when a round begins. */
function roundUp(G, B) {
  const r = dice(G); B.push({ t: 'round', n: G.round, of: G.rounds }); if (G.round === G.rounds - LAST + 1 && G.rounds > LAST) { const i = ranking(G).at(-1), k = r.pick(['trio', 'taxi', 'whistle', 'swap']); B.push({ t: 'finale', p: i }); hand(G, B, i, k); }
  if (G.board === 'lagoon' && G.round > 1 && G.round % 3 === 1) { G.wet = !G.wet; B.push({ t: 'tide', wet: G.wet }); if (G.wet) { G.people.forEach((p, j) => { if (at(G, p.pos).way === 'low') jump(G, B, j, 44, 'float'); }); if (at(G, G.goose).way === 'low') flyGoose(G, B); } }
  if (G.board === 'volcano') { if (G.hot && G.hotFor-- <= 0) { G.hot = false; B.push({ t: 'heat', now: G.heat, hot: false }); } if (G.round > 1) heat(G, B, 1); }
  if (G.board === 'disco') { G.tune = G.round === 1 ? 'plain' : r.pick(Object.keys(TUNES).filter((k) => k !== G.tune)); B.push({ t: 'tune', k: G.tune }); }
  if (G.board === 'moon' && G.round % 4 === 0) { B.push({ t: 'hole' }); G.people.forEach((p, j) => { let n = p.pos; for (let k = 0; k < 3; k++) n = at(G, n).prev[0]; pay(G, B, j, -3); jump(G, B, j, n, 'hole'); }); }
  if (G.board === 'hotel' && G.round > 1) { G.price = r.pick([10, 20, 20, 30, 40].filter((q) => q !== G.price)); B.push({ t: 'price', now: G.price }); }
  if (wild(G)) upset(G, B);
}

/** Three upsets at the start of a chaotic round. None comes twice in an evening. */
function upset(G, B) {
  const r = dice(G); G.upsets ??= []; B.push({ t: 'wild', n: G.rounds - G.round }); for (const k of shuffle(r, Object.keys(UPSETS).filter((q) => !G.upsets.includes(q))).slice(0, 3)) {
    G.upsets.push(k); B.push({ t: 'upset', k }); const all = G.people.map((_, i) => i), N = boardOf(G).nodes;
    if (k === 'shuffle') { const was = G.people.map((p) => p.pos), to = shuffle(r, [...all]); all.forEach((i) => jump(G, B, i, was[to[(to.indexOf(i) + 1) % to.length]], 'thrown')); } if (k === 'rain') all.forEach((i) => pay(G, B, i, r.int(8, 20))); if (k === 'sale') { G.price = 10; B.push({ t: 'price', now: 10 }); }
    if (k === 'purses') { const L = [...all].sort((a, b) => G.people[b].shrimp - G.people[a].shrimp), a = L[0], b = L.at(-1), d = G.people[a].shrimp - G.people[b].shrimp; pay(G, B, a, -d, 'Purse swap'); pay(G, B, b, d, 'Purse swap'); } if (k === 'gifts') all.forEach((i) => hand(G, B, i, r.pick(ITEM_IDS)));
    if (k === 'mines') for (const n of shuffle(r, N.filter((q) => !STOPS.includes(q.type) && q.id !== G.goose && !G.traps[q.id] && !G.people.some((p) => p.pos === q.id))).slice(0, 14)) { const t = r.chance(0.6) ? 'net' : 'honey'; G.traps[n.id] = { k: t, by: -1 }; B.push({ t: 'trap', n: n.id, k: t, by: -1, on: true, many: true }); }
    if (k === 'comets') for (const i of shuffle(r, [...all]).slice(0, 2)) { B.push({ t: 'boom', n: G.people[i].pos }); pay(G, B, i, -8, 'A comet!'); jump(G, B, i, r.pick(N.filter((q) => !STOPS.includes(q.type) && q.id !== G.goose && !(G.wet && q.way === 'low'))).id, 'thrown'); }
    if (k === 'stampede') for (const i of all) { let n = G.people[i].pos; for (let q = 0; q < 6; q++) n = onward(G, n)[0]; while (STOPS.includes(at(G, n).type)) n = onward(G, n)[0]; jump(G, B, i, n, 'conga'); } if (k === 'bounty') G.bounty = true;
  }
}

// ---------- minigames
/** After everybody's turn: who plays with whom, and what. Two against two when the colours of the spaces say so. */
function teamUp(G, B) {
  const r = dice(G), n = G.people.length, C = G.people.map((p) => p.colour || r.pick(['blue', 'red'])), only = G.pool.only && G.pool.teams.length > 0; if (only) for (let d; (d = Math.ceil(n / 2) - C.filter((c) => c === 'blue').length); ) C[C.lastIndexOf(d > 0 ? 'red' : 'blue')] = d > 0 ? 'blue' : 'red';   // only team games were chosen, so there are always two sides; blue has the odd bird
  const blue = C.filter((c) => c === 'blue').length, teams = only || (n % 2 === 0 && blue === n / 2 && G.pool.teams.length > 0), id = drawGame(G, r, teams ? 'teams' : 'solo');
  G.phase = 'game'; G.game = { id, teams, seed: `${G.seed}/game/${G.round}`, side: teams ? C.map((c) => (c === 'blue' ? 0 : 1)) : null, birds: G.people.map((_, i) => i) }; const L = [...new Set([id, ...shuffle(r, [...G.pool[teams ? 'teams' : 'solo']])])].slice(0, 5); B.push({ t: 'game', id, teams, side: G.game.side, opts: shuffle(r, L) });
}
/** No minigame comes round again before the others have had their turn. */
function drawGame(G, r, kind) { const all = G.pool[kind]; let L = all.filter((id) => !G.bag.includes(id)); if (!L.length) { G.bag = G.bag.filter((id) => !all.includes(id)); L = all.filter((id) => all.length < 2 || id !== G.last); } const id = r.pick(L.length ? L : all); G.bag.push(id); G.last = id; return id; }
/** Somebody is challenged. A duel between two computer birds is settled out of sight. */
function callOut(G, B, foe) {
  const i = me(G), r = dice(G), a = G.people[i], b = G.people[foe], stake = Math.min(a.shrimp, b.shrimp, finale(G) ? 20 : 10); if (!a.human && !b.human) { B.push({ t: 'say', p: i, text: `${a.name} challenges ${b.name} for ${stake} shrimp.`, big: true }); return settle(G, B, i, foe, r.chance(0.5 + (a.skill - b.skill) * 0.5) ? i : foe, stake); }
  const id = drawGame(G, r, 'duel'); G.phase = 'game'; G.game = { id, duel: { a: i, b: foe, stake }, teams: false, side: null, seed: `${G.seed}/duel/${G.tick}`, birds: [i, foe] }; B.push({ t: 'game', id, duel: G.game.duel, opts: [id] });
}
function settle(G, B, i, foe, won, stake) { const lost = won === i ? foe : i; pay(G, B, won, -pay(G, B, lost, -stake), 'Won the duel!'); G.people[won].n.games++; }
export const PRIZES = [10, 6, 3, 0, 0, 0];
/** The minigame is over. ranks: the place of every bird that played, in the order of G.game.birds; null when it was called off, so nobody wins. Returns the beats and what everybody won. */
export function gameOver(G, ranks) {
  if (G.phase !== 'game') return null; const B = [], Q = G.game, won = G.people.map(() => 0), ok = Array.isArray(ranks) && ranks.length === Q.birds.length; G.game = null; G.phase = 'turn';
  if (Q.duel) { G.stage = 'end'; if (ok && ranks[0] !== ranks[1]) settle(G, B, Q.duel.a, Q.duel.b, ranks[0] < ranks[1] ? Q.duel.a : Q.duel.b, Q.duel.stake); else B.push({ t: 'say', p: Q.duel.a, text: 'A draw. Everybody keeps their shrimp.', big: true }); go(G, B); return { beats: B, won, duel: Q.duel }; }
  if (ok) Q.birds.forEach((i, k) => { const rank = ranks[k], n = (Q.teams ? (rank === 1 && ranks.some((q) => q > 1) ? 10 : rank === 1 ? 5 : 0) : (PRIZES[rank - 1] ?? 0)) * (wild(G) ? 2 : 1); won[i] = n; if (rank === 1) G.people[i].n.games++; if (n) pay(G, B, i, n); if (G.bounty && rank === 1 && ranks.some((q) => q > 1)) lay(G, B, i, 1, 'The egg on the table!'); }); G.bounty = false; 
  for (const p of G.people) p.colour = ''; if (G.round >= G.rounds) { finish(G, B); return { beats: B, won }; } G.round++; G.stage = 'start'; roundUp(G, B); go(G, B); return { beats: B, won };
}
function finish(G, B) {
  G.phase = 'over'; B.push({ t: 'closing' }); if (G.honours) for (const k of shuffle(dice(G), Object.keys(HONOURS)).slice(0, 3)) { const top = Math.max(...G.people.map((p) => p.n[k])), L = top > 0 ? G.people.map((_, i) => i).filter((i) => G.people[i].n[k] === top) : []; B.push({ t: 'honour', k, who: L, n: top }); for (const i of L) lay(G, B, i, 1, HONOURS[k][0]); }
  B.push({ t: 'over', order: ranking(G) });
}

// ---------- computer birds
/** Better birds see further; weaker ones now and then do whatever comes to mind. */
export function brain(G, W) {
  const p = G.people[W.p], r = dice(G), open = W.opts.filter((o) => !o.off), dumb = r.chance(0.35 * (1 - p.skill)), rich = () => { const L = open.filter((o) => o.v !== W.p); return L.reduce((a, o) => (placeOf(G, o.v) < placeOf(G, a.v) ? o : a)).v; };
  switch (W.kind) {
    case 'egg': return 'yes'; case 'path': case 'rocket': case 'lift': { if (dumb) return r.pick(open).v; const want = p.shrimp >= G.price - 6, worth = (o) => { const N = at(G, o.v), d = o.far ?? 40; let v = want ? -d : -d * 0.15, n = o.v; for (let k = 0; k < 6; k++) { v += { plus: 0.5, item: 1.2, luck: 1.1, event: 0.3, minus: -0.7, count: -1.4 }[kindNow(G, n)] ?? 0; n = at(G, n).next[0]; } return v + (N.ice ? -0.3 : 0); }; return open.reduce((a, o) => (worth(o) > worth(a) ? o : a)).v; }
    case 'turn': {
      const L = open.filter((o) => o.v !== 'roll').map((o) => o.v); if (!L.length || dumb) return 'roll'; const D = far(G, G.goose)[p.pos], can = p.shrimp >= G.price, has = (k) => L.includes(k);
      if (can && has('taxi')) return 'taxi'; if (can && D <= 10 && has('pick')) return 'pick'; if (can && D > 6 && D < 24 && has('trio')) return 'trio'; if (can && D > 4 && D < 16 && has('twin')) return 'twin'; if (can && D > 18 && has('tube')) return 'tube'; if (can && D > 14 && has('swap') && G.people.some((q) => far(G, G.goose)[q.pos] < 6)) return 'swap';
      for (const k of ['claw', 'whistle', 'rain', 'net', 'honey', 'magnet']) if (has(k) && r.chance(0.55)) return k; if (p.items.length >= BAG) return L[0]; return 'roll';
    }
    case 'number': { const D = far(G, G.goose)[p.pos]; return D >= 1 && D <= 10 && p.shrimp >= G.price ? D : r.int(6, 10); }
    case 'shop': { if (dumb && r.chance(0.5)) return 'no'; const spare = p.shrimp - (far(G, G.goose)[p.pos] < 12 ? G.price : 0), L = open.filter((o) => o.v !== 'no' && o.price <= spare); return L.length ? r.pick(L).v : 'no'; }
    case 'pigeon': return open.some((o) => o.v === 'egg') && p.shrimp >= 50 ? 'egg' : open.some((o) => o.v === 'shrimp') ? 'shrimp' : 'no';
    case 'target': if (dumb) return r.pick(open).v; if (W.item === 'swap') { const D = far(G, G.goose); return open.reduce((a, o) => (D[G.people[o.v].pos] < D[G.people[a.v].pos] ? o : a)).v; } if (W.why === 'pigeon') return open.reduce((a, o) => (G.people[o.v].shrimp > G.people[a.v].shrimp ? o : a)).v; return rich();
    default: return r.pick(open).v;
  }
}
/** A computer bird takes over for somebody whose computer has gone. Returns the beats that follow. */
export function takeOver(G, i) { const p = G.people[i]; if (!p?.human) return []; p.human = false; const B = [{ t: 'say', p: i, text: `A computer bird plays on for ${p.name}.` }]; if (G.want?.p === i) { const W = G.want, v = brain(G, W); G.want = null; B.push({ t: 'chose', p: i, kind: W.kind, v }); answer(G, B, W, v); go(G, B); } return B; }
/** A party from before 0.48.0, when the boards were half as long, on the board of today. */
function newer(G) {
  if (G?.v !== 1 || !Object.hasOwn(BOARDS, G.board) || !Array.isArray(G.people)) return G; const to = (i) => moved(G.board, i); G.v = 2; for (const p of G.people) p.pos = to(p.pos); if (G.goose >= 0) G.goose = to(G.goose); G.traps = Object.fromEntries(Object.entries(G.traps ?? {}).map(([n, T]) => [to(+n), T]));
  const W = G.want; if (W?.kind === 'path') { G.want = null; G.stage = 'walk'; go(G, []); } else if (W && ['rocket', 'lift'].includes(W.kind)) W.opts.forEach((o) => { o.v = to(o.v); o.node = to(o.node); }); return G;
}
/** A saved party, or null when it makes no sense any more. */
export function reviveBoardGame(q, known) {
  try {
    const G = newer(typeof q === 'string' ? JSON.parse(q) : q), int = (n, a, b) => Number.isInteger(n) && n >= a && n <= b, N = Object.hasOwn(BOARDS, G.board) && BOARDS[G.board].nodes.length; if (G.v !== 2 || !N || !int(G.rounds, 1, 99) || !int(G.round, 1, G.rounds) || !Array.isArray(G.people) || G.people.length < 2 || G.people.length > MOST || !['start', 'turn', 'game', 'over'].includes(G.phase)) return null;
    for (const p of G.people) if (typeof p.name !== 'string' || !int(p.pos, 0, N - 1) || !int(p.shrimp, 0, 1e5) || !int(p.eggs, 0, 999) || !Array.isArray(p.items) || p.items.some((k) => !Object.hasOwn(ITEMS, k)) || !p.n) return null;
    if (G.phase !== 'start' && ([...G.order].sort().join() !== G.people.map((_, i) => i).join() || !int(G.turn, 0, G.people.length - 1) || !int(G.goose, 0, N - 1))) return null; for (const k of ['solo', 'teams', 'duel']) { if (!Array.isArray(G.pool?.[k])) return null; G.pool[k] = G.pool[k].filter(known); } if (!G.pool.solo.length || !G.pool.duel.length) return null; if (G.game && !known(G.game.id)) return null; return G;
  } catch { return null; }
}
