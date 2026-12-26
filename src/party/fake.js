// The Fibbing Parlor, the big version of Flamin-Who?: everybody gets the same secret task, except the faker, who only learns that they are the faker. All act at once, then the task is shown,
// and the table talks it over and votes. Phones carry the secrets. Without phones the big screen shows three tasks and FAKER for every bird, and only you know which arrow is yours.
import { cut } from './cut.js';
import { FILM } from './film.js';
import { clamp, wrapAngle } from '../core/math.js';
import { bell, hit, mix } from './feet.js';
import { BANK, FACES, POSES } from './fakeBank.js';

/** name, what it is, what a faker is told, how many tasks a faker has to get through, seconds to answer. phones: needs a keyboard or a finger. room: only for real. */
export const KINDS = {
  wing: { name: 'Wings Up', how: 'On the signal, raise a wing if it is true for you. If not, keep still.', fake: 'Raise a wing, or do not. Everybody else knows why.', n: 3, secs: 16 },
  toes: { name: 'Toe Count', how: 'On the signal, everybody holds up a number from zero to five.', fake: 'Pick a number from zero to five, and look sure of it.', n: 3, secs: 18 },
  beak: { name: 'Point the Beak', how: 'On the signal, everybody points at somebody. Pointing at yourself is allowed.', fake: 'Point at somebody. You will have to say why.', n: 3, secs: 18 },
  face: { name: 'Face the Music', how: 'On the signal, everybody makes a face.', fake: 'Make a face. Any face. Good luck.', n: 3, secs: 16 },
  pose: { name: 'Freeze, Flamingo', how: 'On the signal, everybody strikes a pose and holds it.', fake: 'Strike a pose and hold it, as if you meant it.', n: 3, secs: 16 },
  rate: { name: 'One to Ten', how: 'Everybody answers with a number from one to ten.', fake: 'Pick a number from one to ten. Nobody else is guessing.', n: 3, secs: 20, phones: true },
  hold: { name: 'Hold It', how: 'Hold the button down for as long as the task says. Then the balloons go up.', fake: 'Hold the button for a while. How long? If only you knew.', n: 3, secs: 26 },
  fork: { name: 'Four Corners', how: 'On the signal, everybody walks to one of four corners.', fake: 'Walk to a corner. The others know what the colors stand for.', n: 3, secs: 20 },
  note: { name: 'Bird Brain', how: 'Everybody writes a short answer. Then all of them are read out.', fake: 'Write a few words that could answer almost anything.', n: 3, secs: 45, phones: true, folk: true },
  draw: { name: 'Chicken Scratch', how: 'Everybody draws the same thing. The faker only knows what kind of thing.', fake: 'Draw something that could be it. This is all you get:', n: 2, secs: 60, phones: true, folk: true },
  noise: { name: 'Squawk Box', how: 'On the signal, everybody makes a sound, out loud and all together.', fake: 'Make a sound. Any sound. Loudly.', n: 3, secs: 14, folk: true, room: true },
  word: { name: 'Say No More', how: 'Everybody sees the same twelve words, and all but the faker know which one it is. Give one word as a clue. Not too easy!', fake: 'You do not know which word it is. Give a clue that could fit.', n: 1, secs: 45, phones: true, folk: true },
};
export const KIND_IDS = Object.keys(KINDS);
export const TWISTS = {
  none: ['', ''], two: ['Two fakers', 'There are two of them tonight, and they do not know each other.'], maybe: ['Maybe nobody', 'There may be no faker at all. Then the right vote is Nobody.'], near: ['The wrong card', 'One of you got a different task, and does not know it.'],
  hint: ['A little help', 'The faker gets two words of the task as a hint.'], quiet: ['Not a word', 'No talking until the votes are in. Pointing is fine.'], quick: ['Quick tongues', 'Half the time to talk.'], double: ['Double or nothing', 'Every point in this case counts twice.'],
};
export const HOW = { room: ['For real, in the room', 'You raise your own hand and make your own face. Three people or more, no computers'], bird: ['Your flamingo does it', 'You answer in secret and your bird shows it. Works with computers too'] }, CASES = { 3: ['3 cases', 'About ten minutes'], 5: ['5 cases', 'About a quarter of an hour'], 8: ['8 cases', 'The whole evening'] }, CHAT = { 25: ['25 seconds', 'No time to think'], 45: ['45 seconds'], 75: ['75 seconds', 'For good arguers'], 0: ['Until everybody has voted'] };
export const RUGS = ['#ff5fae', '#38b6ff', '#ffd21f', '#4fe07f'], SPOTS = [[7.6, 3.2], [2.6, 5.2], [-2.6, 5.2], [-7.6, 3.2]], EVER = 9000;

const go = (s, stage, left) => { s.stage = stage; s.left = s.span = left; s.no++; }, say = (s, text, color = '#fff3d1') => { s.line = { text, color }; };
const others = (s, b) => s.birds.filter((o) => o !== b), N = (s, i) => s.birds[i]?.name ?? 'Nobody', padBird = (b) => !!b.pad;
/** Somebody shares this screen with others, so what is on it is no secret. */
export const veiled = (s) => !!s.veil;
/** Who holds what: a pad (or keys, or another computer on the network), a phone, or nothing because it is a computer bird. */
function seats(s) { for (const b of s.birds) b.pad = b.human >= 0 && !b.phone; const n = s.birds.filter(padBird).length; s.veil = n > 1 || (n === 1 && s.birds.some((b) => b.phone && b.human >= 0)); s.real = live(s); }
/** For real only works with people: no computers, three birds or more. */
export const live = (s) => s.o.how === 'room' && s.birds.length > 2 && s.birds.every((b) => b.human >= 0);
export const kindsFor = (s) => KIND_IDS.filter((k) => { const K = KINDS[k]; return !(K.room && !live(s)) && !(K.phones && s.birds.some(padBird)) && !(K.folk && s.birds.some((b) => b.human < 0)); });
const spread = (s) => { const n = s.birds.length; s.birds.forEach((b, i) => { const q = i - (n - 1) / 2; b.hx = -q * 3.7; b.hz = -Math.abs(q) * 0.55 + 1; }); };
/** How many have to agree. The faker's own vote never helps against the faker, and one bird may be stubborn at a big table. */
export const enough = (s) => Math.max(2, s.birds.length - 1 - (s.birds.length > 4 ? 1 : 0));

/** A task nobody has seen this evening. */
function drawTask(s, k) {
  const L = BANK[k]; let i = s.rng.int(0, L.length - 1); const used = (s.used[k] ??= []); if (used.length >= L.length - 1) used.length = 0; while (used.includes(i)) i = (i + 1) % L.length; used.push(i); const [text, want, list] = L[i];
  if (k === 'word') { const at = s.rng.int(0, 11); return { k, text, words: want, at, say: want[at] }; } const q = { k, text, want };
  if (k === 'fork') q.four = list; if (k === 'face' || k === 'pose') { const names = k === 'face' ? FACES : POSES, fit = [...want].map(Number), rest = mix(s.rng, names.map((_, j) => j).filter((j) => !fit.includes(j))); q.set = mix(s.rng, [...fit.slice(0, 3), ...rest].slice(0, 4)); q.four = q.set.map((j) => names[j]); }
  return q;
}
/** Two words of the task, for the faker who gets a little help. */
export const hintOf = (q) => (q.k === 'word' ? q.text : q.k === 'draw' ? q.want : [...new Set(q.text.replace(/^(Raise a wing if you|Hold up as many toes as|Point your beak at|Show the face you make when|Strike the pose of|Hold the button for|Go to the|Make the sound of|Write)/, '').match(/[A-Za-z'-]{4,}/g) ?? [])].filter((w) => !/^(have|ever|that|with|than|from|your|would|most|could|likely|every|five|means|more|somebody|something|when|this|them|they|many|long|seconds|second|been|were|will|very|what)$/i.test(w)).sort((a, b) => b.length - a.length).slice(0, 2).join(' … '));

function openCase(s) {
  s.at++; s.task = 0; s.caught = []; s.tried = []; s.found = false; s.stolen = -1; s.gain = s.birds.map(() => 0); s.birds.forEach((b) => { b.sus = s.birds.map(() => 0); b.vote = -1; b.show = false; });
  const pool = Object.keys(TWISTS).filter((t) => t !== 'none' && (t !== 'two' || s.birds.length > 4) && (t !== 'quiet' || s.birds.filter((b) => b.human >= 0).length > 1) && !s.twisted.includes(t)); s.twist = s.o.odd && s.at > 1 && pool.length && s.rng.chance(0.62) ? s.rng.pick(pool) : 'none'; if (s.twist !== 'none') s.twisted.push(s.twist);
  s.last = s.at === s.o.cases; s.pay = (s.last ? 2 : 1) * (s.twist === 'double' ? 2 : 1); s.boss = (s.first + s.at - 1) % s.birds.length; let L = kindsFor(s).filter((k) => !s.kinds.slice(-2).includes(k)); if (s.twist === 'near') L = L.filter((k) => !['word', 'noise', 'face', 'pose'].includes(k)); mix(s.rng, L); L.sort((a, b) => s.kinds.filter((k) => k === a).length - s.kinds.filter((k) => k === b).length); s.offer = L.slice(0, 3);
  /* Whoever has been the faker least is a little more likely, but never certain. */ const bag = s.birds.flatMap((b) => Array(b.fakes === Math.min(...s.birds.map((o) => o.fakes)) ? 3 : 1).fill(b.id)); s.fakers = [s.rng.pick(bag)]; if (s.twist === 'two') s.fakers.push(s.rng.pick(bag.filter((i) => i !== s.fakers[0]))); if (s.twist === 'maybe' && s.rng.chance(0.4)) s.fakers = []; s.fakers.forEach((i) => { s.birds[i].fakes++; });
  say(s, s.last ? 'The last case. Everything counts double!' : `Case ${s.at} of ${s.o.cases}`, '#ffd21f'); go(s, 'case', 2.6);
}
const picks = (s) => { const b = s.birds[s.boss]; say(s, `${b.name} chooses the game`, b.color); go(s, 'choose', 15); b.wait = s.rng.range(1.2, 2.4); };
function chosen(s, k) { s.kind = k; s.fresh = !s.kinds.includes(k); s.kinds.push(k); s.tasks = KINDS[k].n; say(s, KINDS[k].name, '#ffd21f'); s.mark('call', 0, 0, 0, { sound: 'bell' }); go(s, 'brief', (s.fresh ? 6.5 : 3) + (s.twist === 'none' ? 0 : 3)); }
function nextTask(s) {
  s.task++; s.q = drawTask(s, s.kind); s.other = s.twist === 'near' ? drawTask(s, s.kind) : null; spread(s); s.birds.forEach((b) => { Object.assign(b, { ans: null, ok: false, show: false, vote: -1, arrow: -1, taps: 0, since: 0, press: 0, wait: s.rng.range(2.5, 7), moving: false }); }); s.deal = null; s.chat = [];
  if (veiled(s)) { say(s, 'Controllers: press a secret arrow', '#ffd21f'); go(s, 'arrow', 7); } else cards(s);
}
function cards(s) {
  if (veiled(s)) {   // the true task sits under one letter in every row, FAKER under another, so a row gives nothing away
    const decoys = [drawTask(s, s.kind), drawTask(s, s.kind)], real = s.rng.int(0, 2), list = [0, 1, 2].map((i) => (i === real ? s.q : decoys.pop())); if (s.q.set) list.forEach((q) => { q.set = s.q.set; q.four = s.q.four; }); s.deal = { list, real, rows: s.birds.map((b) => { if (!padBird(b)) return null; if (b.arrow < 0) b.arrow = 0; const mine = s.fakers.includes(b.id) ? 3 : real, rest = mix(s.rng, [0, 1, 2, 3].filter((x) => x !== mine)); return [0, 1, 2, 3].map((a) => (a === b.arrow ? mine : rest.pop())); }) };
  }
  say(s, bodily(s) ? 'Read your card. Tell nobody!' : 'Answer in secret', '#fff3d1'); go(s, 'card', KINDS[s.kind].secs + (s.deal ? 8 : 0)); s.mark('call', 0, 0, 0, { sound: 'click' });
}
/** What this bird was told: the task, or that it is the faker. */
export const toldTo = (s, b) => { const f = s.fakers.includes(b.id) && !s.caught.includes(b.id); return f && s.other ? { q: s.other } : f ? { fake: true, q: s.q, hint: s.twist === 'hint' || s.kind === 'draw' ? hintOf(s.q) : '' } : { q: s.q }; };
/** In the room, the body answers, and the phone only says "Got it". */
export const bodily = (s) => !!s.real && ['wing', 'toes', 'beak', 'face', 'pose', 'fork', 'noise'].includes(s.kind);

// ---------- what computers answer, and what they make of the answers of others
const fact = (s, b, rule) => { const L = s.birds, far = (f) => [...L].sort(f)[0].id; return rule === 'me' ? [b.id] : rule === 'left' ? [far((p, q) => q.hx - p.hx)] : rule === 'right' ? [far((p, q) => p.hx - q.hx)] : rule === 'next' ? [b.id - 1, b.id + 1].filter((i) => L[i]) : rule === 'lead' || rule === 'last' ? (() => { const v = (rule === 'lead' ? Math.max : Math.min)(...L.map((o) => o.score)); return L.filter((o) => o.score === v).map((o) => o.id); })() : null; };
function truth(s, b, q) {
  const r = s.rng, w = +q.want; switch (q.k) {
    case 'wing': return r.next() * 9 < w - 0.01 + (w === 9 ? 0.02 : 0) ? 1 : 0; case 'toes': return clamp(Math.round(w + bell(r) * 1.3), 0, 5); case 'rate': return clamp(Math.round(w + bell(r) * 2), 1, 10); case 'hold': return clamp(w + bell(r) * 1.1, 0.4, 12);
    case 'beak': { const F = fact(s, b, q.want); return F ? r.pick(F) : r.chance(0.55) ? (q.text.length * 7 + s.at) % s.birds.length : r.pick(others(s, b)).id; } case 'fork': return r.chance(0.5) ? w : r.int(0, 3); default: { const fit = q.set.map((j, i) => [j, i]).filter(([j]) => q.want.includes(`${j}`)).map(([, i]) => i); return r.chance(0.86) && fit.length ? r.pick(fit) : r.int(0, 3); }
  }
}
function bluff(s, b) { const r = s.rng; return { wing: () => (r.chance(0.6) ? 1 : 0), toes: () => r.pick([1, 2, 2, 3, 3, 4]), rate: () => r.int(3, 8), hold: () => r.range(2, 6), beak: () => r.pick(others(s, b)).id, fork: () => r.int(0, 3), face: () => r.int(0, 3), pose: () => r.int(0, 3) }[s.kind](); }
/** How strange an answer looks once the task is known. 0 is just what anybody would do. */
export function strange(s, b) {
  const q = s.q, w = +q.want, v = b.ans?.v; if (v === undefined) return 0.4; switch (q.k) {
    case 'wing': return v ? clamp((4 - w) / 4, 0, 1) * 1.2 : clamp((w - 5) / 4, 0, 1) * 1.2; case 'toes': return Math.abs(v - w) * 0.42; case 'rate': return Math.abs(v - w) * 0.2; case 'hold': return Math.abs(v - w) * 0.28;
    case 'beak': { const F = fact(s, b, q.want); return F ? (F.includes(v) ? -0.4 : 1.8) : 0.25; } case 'fork': return v === w ? 0 : 0.35; case 'face': case 'pose': return q.want.includes(`${q.set[v]}`) ? -0.15 : 1.1; default: return 0.3;
  }
}
const WORD = {
  wing: ['Why was your wing up, {n}?', '{n} looked round first.', 'That wing went up late, {n}.', '{n} did not even blink.'], toes: ['{v}, {n}? Really?', '{n}, count those again.', 'Explain the {v}, {n}.', 'Nobody has {v}, {n}.'], rate: ['A {v}, {n}? Out of ten?', '{n}, talk me through that {v}.', 'I do not buy the {v}.'], hold: ['{n} let go too soon.', '{n}, what were you timing?', 'That balloon says everything, {n}.'],
  beak: ['Why that bird, {n}?', '{n} pointed at random.', 'I saw that beak wobble, {n}.', 'Defend yourself, {n}.'], face: ['What was that face, {n}?', '{n} has the wrong face on.', 'That is just your normal face, {n}.'], pose: ['What are you supposed to be, {n}?', '{n} copied that from television.', 'Nice pose, {n}. Wrong one.'], fork: ['{n}, why that corner?', '{n} followed somebody.', 'Nobody goes there, {n}.'],
  any: ['I have a feeling about {n}.', '{n} is far too quiet.', '{n} is far too loud.', 'Look at those feathers, {n}. Sweating.', 'It is {n}. It is always {n}.', 'I would never lie. {n} would.'], me: ['It was not me!', 'I am insulted.', 'Ask anybody. I am an open book.', 'This is how rumors start.', 'You are all making a mistake.'], agree: ['I am with you on {n}.', 'Yes. {n}. Obviously.', 'All right, {n} it is.'],
};
const NUM = ['Zero', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
function chatter(s, b, o, kind) { const fit = WORD[kind] ?? WORD[s.kind] ?? WORD.any, L = kind ? fit : s.rng.chance(0.3) ? WORD.any : fit; s.chat = [...s.chat.filter((c) => s.time - c.t < 4.5 && c.by !== b.id), { by: b.id, t: s.time, text: s.rng.pick(L).replaceAll('{n}', o?.name ?? '').replaceAll('{v}', NUM[Math.round(o?.ans?.v ?? 0)] ?? 'that') }]; }

function reveal(s) {
  for (const b of s.birds) { b.show = true; if (!b.ans && !bodily(s)) b.ans = { v: s.kind === 'beak' ? b.id : s.kind === 'rate' ? 5 : 0, none: true }; } if (s.kind === 'fork' && !bodily(s)) { const at = [0, 0, 0, 0]; s.birds.forEach((b) => { const [x, z] = SPOTS[b.ans.v], k = at[b.ans.v]++; b.hx = x + [0.95, -0.95, 0][k % 3]; b.hz = z - [0, 0, 1.6][k % 3] - Math.floor(k / 3) * 2.4; }); }
  say(s, bodily(s) ? 'Now! Hold it, and look around!' : 'There they are!', '#4fe07f'); s.mark('call', 0, 0, 0, { sound: 'whistle' }); go(s, 'act', bodily(s) ? 6 : s.kind === 'note' || s.kind === 'draw' || s.kind === 'word' ? 5 : 3.6);
}
/** The task is read out. From now on everybody may vote, and change their mind. */
function tell(s) { say(s, s.kind === 'word' ? 'Which clue gives somebody away?' : 'This was the task', '#ffd21f'); go(s, 'tell', s.kind === 'word' ? 3 : Math.max(4.6, 1.8 + s.q.text.length * 0.07)); for (const b of s.birds) for (const o of others(s, b)) b.sus[o.id] = (s.caught.includes(o.id) ? -9 : b.sus[o.id] + strange(s, o) * (0.55 + 0.7 * b.skill) + bell(s.rng) * 0.42); }
function talk(s) { const t = s.twist === 'quick' ? 15 : s.o.chat || EVER; say(s, s.twist === 'quiet' ? 'Not a word. Vote!' : 'Who is faking it? Talk, then vote', '#ffd21f'); s.agree = 0; go(s, 'talk', t); s.birds.forEach((b) => { b.wait = s.rng.range(3, 9); b.chatAt = s.rng.range(1.5, 9); }); }
const tally = (s) => { const n = Array(s.birds.length + 1).fill(0); s.birds.forEach((b) => { if (b.vote >= 0) n[b.vote]++; }); return n; };
/** Whoever the table agrees on, or -1. The last place on the slip is "Nobody". */
export function agreed(s) { const n = tally(s), i = n.findIndex((v) => v >= enough(s)); return i; }
function count(s) { say(s, 'The votes are in…', '#fff3d1'); s.pick = agreed(s); s.mark('call', 0, 0, 0, { sound: 'drum' }); go(s, 'count', 3); }
function verdict(s) {
  const p = s.pick, none = p === s.birds.length, fake = s.fakers.includes(p); s.tried.push(p); s.birds.forEach((b) => { if (b.vote >= 0 && b.vote < s.birds.length && s.fakers.includes(b.vote) && !s.fakers.includes(b.id)) { b.hits++; s.gain[b.id] += 100; } if (b.vote >= 0) b.votes++; if (b.vote >= 0 && b.vote < s.birds.length && !s.fakers.includes(b.vote)) s.birds[b.vote].framed++; });
  s.right = p >= 0 && (fake || (none && !s.fakers.length)); if (none && s.fakers.length) s.fakers.forEach((i) => { s.gain[i] += 300; });
  if (s.right) { if (fake) { s.caught.push(p); s.mark('poof', s.birds[p].x, 2, s.birds[p].z, { color: s.birds[p].color, sound: 'bell' }); s.tell(s.birds[p], 'bump', { force: 1 }); s.birds[p].stun = 0.6; } s.birds.forEach((b) => { if (!s.fakers.includes(b.id)) s.gain[b.id] += 300 - 50 * (s.task - 1); }); } else for (const i of s.fakers) if (!s.caught.includes(i)) { s.gain[i] += p >= 0 && !none ? 300 : 200; s.birds[i].fooled++; }
  say(s, p < 0 ? 'The table cannot agree' : none ? (s.right ? 'Nobody was faking!' : 'Oh, but somebody was…') : fake ? `${N(s, p)} was faking it!` : `${N(s, p)} is as honest as they come`, s.right ? '#4fe07f' : '#ff9a8a'); go(s, 'verdict', 4.4);
}
function after(s) {
  const loose = s.fakers.filter((i) => !s.caught.includes(i)); if (s.right && s.kind === 'word' && s.pick < s.birds.length) { const f = s.birds[s.pick]; say(s, `${f.name}, which word was it? Guess right and steal the case!`, f.color); go(s, 'steal', 16); return; }
  if ((s.right && !loose.length) || s.pick === s.birds.length || s.task >= s.tasks) { close(s); return; } nextTask(s);
}
function close(s) {
  const loose = s.fakers.filter((i) => !s.caught.includes(i)); loose.forEach((i) => { s.gain[i] += 400; s.birds[i].clean++; }); s.loose = loose; s.birds.forEach((b) => { s.gain[b.id] *= s.pay; b.score += s.gain[b.id]; }); if (loose.length) s.birds.forEach((b) => { if (loose.includes(b.id)) s.tell(b, 'driftTier', { tier: 3 }); });
  say(s, !s.fakers.length ? 'There was no faker at all' : loose.length ? `It was ${loose.map((i) => N(s, i)).join(' and ')}!` : `Case closed. Well done!`, loose.length ? '#ff8a2e' : '#4fe07f'); s.mark('call', 0, 0, 0, { sound: loose.length ? 'slam' : 'whistle' }); go(s, 'unmask', 6);
}
/** Titles for the end of the evening. Only what really happened, and never the same bird twice if it can be helped. */
export function honours(s) {
  const L = [], had = new Set(), top = (name, f, why, least = 1) => { const B = [...s.birds].sort((a, b) => f(b) - f(a)), v = f(B[0]); if (v < least) return; const b = B.find((o) => f(o) === v && !had.has(o.id)); if (!b) return; had.add(b.id); L.push({ name, by: b.id, why: why(v, b) }); }, many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  top('Finest Faker', (b) => b.fooled, (v) => `Got past the table ${many(v, 'time')}`); top('Sharpest Eye', (b) => b.hits, (v) => `${many(v, 'vote')} for a real faker`); top('Most Wrongly Accused', (b) => b.framed, (v) => `${many(v, 'vote')} against an honest bird`, 2); top('Clean Getaway', (b) => b.clean, (v) => `${many(v, 'case')} without being caught`); top('Swings and Misses', (b) => b.votes - b.hits, (v) => `${many(v, 'vote')} for the wrong bird`, 2); return L.slice(0, 4);
}

const THEN = { verdict: (s) => verdict(s), case: (s) => openCase(s), table: (s) => { say(s, 'The standings', '#ffd21f'); go(s, 'table', 5); } };
export const fake = {
  mini: true, least: 3, name: 'Flamin-Who?', tag: 'Phones or controllers', blurb: 'The Fibbing Parlor. Everybody gets the same secret task, except the faker, who has to bluff. Act all together, look at each other, talk it over, and vote the faker out.', keys: ['fakeArrow', 'fakePress', 'fakeVote'], helps: [], unit: 'points', hidden: true, mindful: true, ghosts: true,
  camera: { y: 7.6, z: 21.5, fov: 37, look: 4.4, at: 2 }, biome: 'casino', style: 'poster', time: 21600, floor: () => 0, worth: (s, b) => b.score, card: (s, b) => `${b.score.toLocaleString('en-US')} points`,
  init(s) {
    s.o = { cases: 3, how: 'bird', chat: 45, odd: true, ...s.game.o }; Object.assign(s, { at: 0, task: 0, no: 0, used: {}, kinds: [], twisted: [], twist: 'none', fakers: [], caught: [], tried: [], gain: [], chat: [], q: null, deal: null, line: null, offer: [], kind: '', pick: -1, loose: [], pay: 1 }); s.first = s.rng.int(0, s.birds.length - 1); seats(s); spread(s);
    s.birds.forEach((b) => { Object.assign(b, { ans: null, vote: -1, show: false, ok: false, arrow: -1, sus: s.birds.map(() => 0), fakes: 0, hits: 0, votes: 0, framed: 0, fooled: 0, clean: 0, wait: 0, taps: 0, since: 0, press: 0 }); s.spawnAt(b, b.hx, b.hz); }); say(s, 'Welcome to the Fibbing Parlor', '#ffd21f'); go(s, 'hello', s.film ? FILM : 5);
  },
  own(s, b, inp, dt) {
    if (inp.phone) { fake.phone(s, b, inp.phone); return; } if (b.human < 0) { fake.mindOf(s, b, dt); return; } const any = [hit(b, inp, 'jump'), hit(b, inp, 'dash'), hit(b, inp, 'fire')].some(Boolean), down = !!(inp.jump || inp.dash || inp.fire), tap = inp.taps?.[0] ?? -1, x = inp.dl ? -1 : inp.dr ? 1 : Math.abs(inp.mx) > 0.5 ? Math.sign(inp.mx) : 0, y = inp.du ? 1 : inp.dd ? -1 : Math.abs(inp.my) > 0.5 ? Math.sign(inp.my) : 0, step = (x || -y) && !b.moving ? x || -y : 0; b.moving = !!(x || y); if (s.span - s.left < 0.35) return;
    const st = s.stage; if (st === 'choose' && b.id === s.boss) { if (step) { s.cur = ((s.cur ?? 0) + step + s.offer.length) % s.offer.length; s.tell(b, 'click'); } if (any) chosen(s, s.offer[s.cur ?? 0]); return; }
    if (st === 'arrow' && tap >= 0) { b.arrow = tap; s.tell(b, 'click'); return; }
    if (st === 'card') { if (b.ok) return; const k = s.kind; if (bodily(s)) { if (any) { b.ok = true; s.tell(b, 'click'); } return; }
      if (k === 'hold') { if (down) { b.press += dt; } else if (b.press > 0.12) fake.lock(s, b, Math.min(12, b.press)); return; }
      if (k === 'toes' || k === 'beak') { const top = k === 'toes' ? 5 : s.birds.length; if (any || tap >= 0) { b.taps = Math.min(top, b.taps + 1); b.since = 0; s.tell(b, 'click'); } else if (b.taps && (b.since += dt) > 2) fake.lock(s, b, k === 'toes' ? b.taps : b.taps - 1); return; }
      if (tap >= 0) { if (k === 'wing') { if (tap === 2 || tap === 1) fake.lock(s, b, tap === 2 ? 1 : 0); } else fake.lock(s, b, tap); } return; }
    if (st === 'talk' || st === 'tell') { if (step) { const L = fake.slip(s, b), i = L.indexOf(b.cur ?? -1); b.cur = L[(i + step + L.length) % L.length]; s.tell(b, 'click'); } if (any && b.cur !== undefined) { b.vote = b.vote === b.cur ? -1 : b.cur; s.tell(b, 'click'); } return; }
    if (st === 'steal' && b.id === s.pick) { if (step) { s.cur = ((s.cur ?? 0) + (x ? x : -y * 4) + 12) % 12; } if (any) fake.steal(s, s.cur ?? 0); }
  },
  lock(s, b, v) { b.ans = { v }; b.ok = true; s.tell(b, 'click'); },
  /** Who this bird can vote for. */
  slip: (s, b) => [...others(s, b).filter((o) => !s.caught.includes(o.id)).map((o) => o.id), ...(s.twist === 'maybe' ? [s.birds.length] : [])],
  steal(s, i) { s.stolen = i; const f = s.birds[s.pick], hit1 = i === s.q.at; if (hit1) { s.gain[f.id] += 500; s.tell(f, 'driftTier', { tier: 3 }); } say(s, hit1 ? `${f.name} steals it! It was ${s.q.say}` : `No! It was ${s.q.say}`, hit1 ? '#ff8a2e' : '#4fe07f'); go(s, 'stolen', 4); },
  phone(s, b, p) {
    if (p.n === b.heard) return; b.heard = p.n; if (p.k !== s.no) return; const st = s.stage, v = p.v;
    if (st === 'choose' && b.id === s.boss && p.do === 'cell' && s.offer[v]) { chosen(s, s.offer[v]); return; } if (st === 'steal' && b.id === s.pick && p.do === 'cell' && v < 12) { fake.steal(s, v); return; } if ((st === 'talk' || st === 'tell') && p.do === 'cell') { if (fake.slip(s, b).includes(v)) b.vote = v; return; }
    if (st !== 'card' || b.ok) return; const k = s.kind; if (bodily(s)) { if (p.do === 'buzz') { b.ok = true; } return; }
    if (k === 'note' || k === 'word') { if (p.do === 'text' && p.x) { b.ans = { x: p.x }; b.ok = true; } } else if (k === 'draw') { if (p.do === 'draw') { b.ans = { d: p.d }; b.ok = true; } } else if (p.do === 'num') { const [lo, hi] = { wing: [0, 1], toes: [0, 5], beak: [0, s.birds.length - 1], rate: [1, 10], hold: [1, 120] }[k] ?? [0, 3]; if (v >= lo && v <= hi) fake.lock(s, b, k === 'hold' ? v / 10 : v); }
  },
  /** What a phone shows its bird. A faker's card is laid out just like everybody else's, so a glance from the side tells nothing. */
  view(s, b) {
    const st = s.stage, k = s.kind, me = { k: s.no, st, name: b.name, color: b.color, score: b.score, say: s.line?.text ?? '', can: '' }; if (s.phase === 'countdown') return { ...me, st: 'soon', say: 'Get ready!' }; if (s.phase === 'done') return { ...me, st: 'over', say: b.rank === 1 ? 'You win the evening!' : `You finished number ${b.rank}` };
    if (st === 'choose') return b.id === s.boss ? { ...me, can: 'list', say: 'You choose the game', list: s.offer.map((id) => [KINDS[id].name, b.color, KINDS[id].how]) } : { ...me, say: `${N(s, s.boss)} is choosing` };
    if (st === 'brief') return { ...me, q: `${KINDS[k].how}${s.twist !== 'none' ? ` ${TWISTS[s.twist][0]}: ${TWISTS[s.twist][1]}` : ''}` };
    if (st === 'card') {
      const T = toldTo(s, b), body = bodily(s), card = T.fake ? ['You are the faker', `${KINDS[k].fake}${T.hint ? ` ${T.hint}` : ''}`] : [k === 'draw' ? 'Draw this' : k === 'word' ? 'The secret word' : 'Your task', k === 'draw' ? T.q.text : k === 'word' ? T.q.say : T.q.text]; if (b.ok) return { ...me, card, say: 'Locked in. Look innocent', can: '' };
      const more = body ? { can: 'got' } : k === 'wing' ? { can: 'num', nums: [['Wing up', 1], ['Keep still', 0]], two: true } : k === 'toes' ? { can: 'num', nums: [0, 1, 2, 3, 4, 5].map((n) => [`${n}`, n]) } : k === 'rate' ? { can: 'num', nums: Array.from({ length: 10 }, (_, i) => [`${i + 1}`, i + 1]) } : k === 'beak' ? { can: 'num', two: true, nums: s.birds.map((o) => [o === b ? 'Myself' : o.name, o.id, o.color]) } : k === 'fork' ? { can: 'num', two: true, nums: RUGS.map((c, i) => [T.fake ? ['Pink', 'Blue', 'Yellow', 'Green'][i] : T.q.four[i], i, c]) } : k === 'face' || k === 'pose' ? { can: 'num', two: true, nums: s.q.four.map((t, i) => [t, i]) } : k === 'hold' ? { can: 'hold' } : k === 'draw' ? { can: 'draw' } : { can: 'write', most: k === 'word' ? 18 : 40 };
      return { ...me, card, say: body ? 'Read it, then get ready' : 'Your secret', ...more, ...(k === 'word' ? { words: s.q.words, on: T.fake ? -1 : s.q.at } : {}) };
    }
    if (st === 'set' || st === 'act') return { ...me, say: st === 'set' ? 'Eyes up! Get ready' : 'Look up!' };
    if (st === 'tell' || st === 'talk') { const q = s.q, L = fake.slip(s, b); return { ...me, say: st === 'tell' ? 'This was the task' : 'Who is faking it?', q: k === 'word' ? '' : q.text, can: 'list', free: s.span >= EVER, list: L.map((i) => [i === s.birds.length ? 'Nobody' : N(s, i), s.birds[i]?.color ?? '#fff3d1']), ids: L, on: L.indexOf(b.vote), stay: true }; }
    if (st === 'steal') return b.id === s.pick ? { ...me, can: 'list', say: 'Which word was it?', list: s.q.words.map((w) => [w, '#ffd21f']) } : { ...me, say: `${N(s, s.pick)} is guessing` };
    if (st === 'verdict' || st === 'unmask') return { ...me, hit: st === 'unmask' ? s.gain[b.id] > 0 : undefined, q: st === 'unmask' ? (s.gain[b.id] ? `+${s.gain[b.id]} points` : 'No points this time') : '' }; return me;
  },
  /** A computer answers after a while, watches how the vote goes, and can be talked round. */
  mindOf(s, b, dt) {
    const st = s.stage; b.wait -= dt; if (st === 'choose' && b.id === s.boss && b.wait <= 0) { chosen(s, s.rng.pick(s.offer)); return; } if (st === 'arrow') b.arrow = 0; if (st === 'card' && !b.ok && b.wait <= 0) { const T = toldTo(s, b); b.ans = { v: T.fake ? bluff(s, b) : truth(s, b, T.q) }; b.ok = true; return; }
    if (st !== 'talk') return; const since = s.span - s.left, quiet = s.twist === 'quiet';
    if ((b.chatAt -= dt) <= 0) { b.chatAt = s.rng.range(6, 12); const n = tally(s), hot = n[b.id] >= 2, L = fake.slip(s, b).filter((i) => i < s.birds.length); if (!quiet && s.chat.filter((c) => s.time - c.t < 2.4).length < 2 && L.length) { if (hot) chatter(s, b, null, 'me'); else if (b.vote >= 0 && b.vote < s.birds.length) chatter(s, b, s.birds[b.vote], n[b.vote] > 2 ? 'agree' : ''); else chatter(s, b, s.birds[L.sort((p, q) => b.sus[q] - b.sus[p])[0]], ''); } }
    if (b.wait > 0) return; b.wait = s.rng.range(2.2, 5); const n = tally(s), L = fake.slip(s, b), faking = s.fakers.includes(b.id) && !s.other, late = Math.min(1, since / Math.min(30, s.span * 0.75)), want = (i) => (i === s.birds.length ? 0.75 - 0.35 * Math.max(...L.filter((j) => j < s.birds.length).map((j) => b.sus[j])) : faking ? n[i] * 0.8 + bell(s.rng) * 0.2 : b.sus[i]) + (n[i] - (b.vote === i ? 1 : 0)) * (0.16 + 0.3 * late); const best = [...L].sort((p, q) => want(q) - want(p))[0]; if (best !== undefined && (b.vote < 0 || want(best) > want(b.vote) + 0.15)) b.vote = best;
  },
  step(s, dt) {
    seats(s); s.left -= dt; const st = s.stage, out = s.left <= 0, all = (f) => s.birds.every(f);
    if (st === 'hello') { if (out) openCase(s); } else if (st === 'case') { if (out) picks(s); } else if (st === 'choose') { if (out) chosen(s, s.offer[s.cur ?? 0]); } else if (st === 'brief') { if (out) nextTask(s); }
    else if (st === 'arrow') { if (all((b) => !padBird(b) || b.arrow >= 0)) s.left = Math.min(s.left, 0.8); if (out) cards(s); } else if (st === 'card') { if (all((b) => b.ok)) s.left = Math.min(s.left, 0.9); if (out) { for (const b of s.birds) if (!b.ok && b.human >= 0 && !bodily(s)) { if (s.kind === 'hold' && b.press > 0) b.ans = { v: Math.min(12, b.press) }; if ((s.kind === 'toes' || s.kind === 'beak') && b.taps) b.ans = { v: s.kind === 'toes' ? b.taps : b.taps - 1 }; } say(s, bodily(s) ? 'Ready? Hands down!' : 'Curtain up in…', '#ffd21f'); go(s, 'set', 3.2); } }
    else if (st === 'set') { const k = Math.ceil(s.left); if (k !== s.tick && k > 0) { s.tick = k; s.birds.forEach((b) => s.tell(b, 'count', { n: k })); } if (out) reveal(s); } else if (st === 'act') { if (out) tell(s); } else if (st === 'tell') { if (out) talk(s); }
    else if (st === 'talk') { const ready = all((b) => b.vote >= 0) || agreed(s) >= 0; s.agree = ready ? s.agree + dt : 0; if (out || (s.agree > (agreed(s) >= 0 ? 4 : 7) && s.span - s.left > 8)) count(s); } else if (st === 'count') { if (out && !(s.pick >= 0 && s.pick < s.birds.length && cut(s, 'accused', 'verdict', { who: s.pick }))) verdict(s); } else if (st === 'cut') { if (out) THEN[s.cut.then](s); } else if (st === 'verdict') { if (out) after(s); }
    else if (st === 'steal') { const f = s.birds[s.pick]; if (f.human < 0 && s.span - s.left > 4) fake.steal(s, s.rng.int(0, 11)); else if (out) fake.steal(s, -1); } else if (st === 'stolen') { if (out) close(s); } else if (st === 'unmask') { if (out && !(s.loose.length && cut(s, 'away', 'table', { who: s.loose[0] }))) THEN.table(s); }
    else if (st === 'table') { if (out) { if (s.at >= s.o.cases) { s.prizes = honours(s); say(s, 'And now, the prizes', '#ffd21f'); go(s, 'prizes', 3 + s.prizes.length * 3); } else if (!cut(s, 'open', 'case', { n: s.at + 1 })) openCase(s); } } else if (st === 'prizes' && out) s.stop = true;
    if (st === 'case' && s.span - s.left < dt * 1.5) { spread(s); s.birds.forEach((b) => { b.show = false; }); }
    for (const b of s.birds) { const dx = b.hx - b.x, dz = b.hz - b.z, d = Math.hypot(dx, dz), v = 7; if (d > 0.08) { const m = Math.min(d, v * dt); b.vx = (dx / d) * v; b.vz = (dz / d) * v; b.x += (dx / d) * m; b.z += (dz / d) * m; b.speed = v; b.stride += m / 2.1; b.psi += wrapAngle(Math.atan2(dx, dz) - b.psi) * Math.min(1, 12 * dt); } else { b.speed = b.vx = b.vz = 0; b.psi += wrapAngle(Math.PI - b.psi) * Math.min(1, 7 * dt); } }
  },
  over: (s) => !!s.stop, bot: () => ({}), final: (s) => `${s.ranked[0].name} wins the evening!`,
};
