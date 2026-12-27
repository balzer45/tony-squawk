// Friends and nemeses in seasons and careers. Somebody you know takes a place in the league or on the tour: a nemesis first, else a friend, and in a career else the rival the career came with, who then gets to know you as well.
//   S.guest = { bond, bird, was: { name }, moved, year, news }. bird: whose place it is. Only that bird changes; the league goes on as it always did.
//   Before a match against it there is a word to be had, and after it another one. The rules are at the top, the screens are in createFaceOff().
import { cinema } from '../core/cinema.js';
import { clamp } from '../core/math.js';
import { makeRng } from '../core/rng.js';
import * as Bonds from '../game/bonds.js';
import { YOU } from '../game/bondTalk.js';
import { lookOfPlayer, keyOf } from '../game/Campaign.js';
import { FaceStage } from '../render/Stage.js';
import * as Season from './season.js';
import * as Sport from './sportLeague.js';
import * as Tour from './tour.js';
import { CLUBS } from './hoopsTeams.js';

const round = Math.round, all = (S) => S.pros ?? S.birds, hoops = (S) => !S.pros && !S.sport, clubs = (S) => Object.keys(S.clubs ?? {});
export const hostOf = (S) => (S?.guest ? all(S)[S.guest.bird] ?? null : null);
const clubOf = (S, id) => clubs(S).find((c) => S.clubs[c].roster.includes(id)) ?? null, info = (S, c) => (hoops(S) ? CLUBS[c] : Sport.clubInfo(S, c));
/** Whoever your club meets from today on: [[games from now, club]]. */
export function ahead(S) { if (S.pros || S.phase !== 'regular') return []; const D = hoops(S) ? S.days : Sport.calendar(S), out = []; for (let i = S.day; i < D.length; i++) { const g = D[i].find((q) => q.includes(S.club)); if (g) out.push([out.length, g[0] === S.club ? g[1] : g[0]]); } return out; }
const say = (S, text) => (S.pros ? Tour : hoops(S) ? Season : Sport).say(S, text), rate = (S, p) => (hoops(S) ? Season.overall(p) : (S.pros ? Tour : Sport).overall(S, p));
const best = (S, c) => S.clubs[c].roster.map((id) => S.birds[id]).filter((p) => p && p.me === undefined && !['K', 'P'].includes(p.pos)).sort((a, b) => rate(S, b) - rate(S, a));
/** Nobody misses a match like that because of a sore knee. */
const fitAgain = (S, p) => { if (!(p?.hurt > 0)) return; p.hurt = 0; const c = clubOf(S, p.id); if (c) (hoops(S) ? Season : Sport).tidy(S, c); };
/** Every skill of a bird up a little. */
const better = (S, p, n, top = 95) => { for (const k in p.r) if (rate(S, p) < top) p.r[k] = clamp(p.r[k] + n, 1, 99); };

function wear(S, q) { const p = hostOf(S); if (!p) return; p.name = q.name; p.wear = { ...Bonds.lookOf(q), gear: {} }; }
/** The place goes back to whoever had it. */
export function leave(S) { const G = S.guest, p = hostOf(S); if (!G) return false; if (p) { p.name = G.was.name; delete p.wear; } delete S.guest; return true; }
/** Somebody moves in: into the place of a strong bird at a club you meet soon, or of a good one on the tour. */
function arrive(S, q) {
  const r = makeRng(`${S.seed}/${S.year}/${q.id}/arrive`); let p = null;
  if (S.pros) { const L = Tour.ranking(S).filter((b) => b.me === undefined); p = S.career ? S.pros[S.career.rival] ?? L[r.int(8, 24)] : L[r.int(4, 14)]; }
  else { const A = ahead(S).filter(([, c]) => clubs(S).includes(c)), near = A.filter(([n]) => n > 0).slice(0, Math.max(2, round(A.length / 6))), c = near.length ? r.pick(near)[1] : A[0]?.[1] ?? clubs(S).find((x) => x !== S.club); p = best(S, c)[0]; }
  if (!p) return false; S.guest = { bond: q.id, bird: p.id, was: { name: p.name }, moved: 0, year: S.year, news: S.day ?? S.week ?? 0 }; const c = S.pros ? null : clubOf(S, p.id); wear(S, q); if (S.career) S.career.rival = p.id; if (q.foe) better(S, p, 1 + q.grade);
  say(S, c ? `${q.name} signs with the ${info(S, c).nick}${q.foe ? ', and asked first when they play you.' : '.'}` : `${q.name} joins the tour${q.foe ? ', and asked first where you are.' : '.'}`); return true;
}
/** A nemesis who will not meet you again for a long time asks for another club. Twice a year at most. */
function follow(S, q) {
  const G = S.guest, p = hostOf(S), c = clubOf(S, p.id), A = ahead(S), soon = Math.max(3, round(A.length / 4)); if (!q.foe || G.moved >= 2 || !c || A.length < 2 || A.some(([n, x]) => x === c && n < Math.max(soon, 6))) return false;
  const near = A.filter(([n, x]) => n >= 1 && n <= soon && x !== c && x !== S.club); if (!near.length) return false; const to = makeRng(`${S.seed}/${S.year}/${S.day}/follow`).pick(near)[1], back = best(S, to).filter((b) => b.pos === p.pos).sort((a, b) => Math.abs(rate(S, a) - rate(S, p)) - Math.abs(rate(S, b) - rate(S, p)))[0]; if (!back) return false;
  (hoops(S) ? Season.swapBirds : Sport.move)(S, c, to, [p.id], [back.id]); G.moved++; say(S, `${q.name} has asked for a trade to the ${info(S, to).nick}. The reason given: you.`); return true;
}
/** Keeps the season in step with what you did elsewhere. keys: the players it is about. Returns true when something changed. */
export function sync(save, S, keys) {
  const live = S.pros ? S.phase !== 'over' : S.phase === 'regular', G = S.guest, career = !S.career || S.career.stage === 'pro'; if (!Bonds.bondsOn() || !save) return leave(S); if (!career) return false;
  let q = G && Bonds.birdOf(save, G.bond), did = false; const foe = keys.flatMap((k) => Bonds.foeFor(save, k)).sort((a, b) => b.grade - a.grade)[0] ?? null, gone = G && (!q || !hostOf(S) || (S.clubs && (!clubOf(S, G.bird) || clubOf(S, G.bird) === S.club)));
  if (G && (gone || (foe && !q.foe && live))) { leave(S); did = true; } if (S.guest) { if (G.year !== S.year) { G.year = S.year; G.moved = 0; } const p = hostOf(S); if (p.name !== q.name || JSON.stringify(p.wear?.palette) !== JSON.stringify(Bonds.lookOf(q).palette)) did = true; wear(S, q); return did; }
  if (!live) return did; q = foe ?? keys.flatMap((k) => Bonds.friendsOf(save, k))[0] ?? null; if (q) return arrive(S, q) || did; if (!S.career) return did;
  const p = all(S)[S.career.rival]; if (!p || p.me !== undefined || (S.clubs && !clubOf(S, p.id)) || (S.clubs && clubOf(S, p.id) === S.club)) return did;   // the rival of the career gets to know you too
  const look = (S.pros ? Tour : hoops(S) ? Season : Sport).lookOf(p); q = Bonds.meet(save, Bonds.newId(save), { name: p.name, li: 3, at: 'the league', look: { ...look, gear: undefined } }); q.tie[keys[0]] ??= -12; S.guest = { bond: q.id, bird: p.id, was: { name: p.name }, moved: 0, year: S.year, news: S.day ?? S.week ?? 0 }; return true;
}
/** Is the next match one against it? In a tournament it has to be in the same match or group. */
export function meets(S) { const p = hostOf(S); if (!p) return false; if (S.pros) { const D = Tour.due(S); return !!D && (D.match ? [D.match.a, D.match.b] : D.group).includes(p.id); } const N = (hoops(S) ? Season : Sport).nextGame(S); if (!N || N.foe !== clubOf(S, p.id)) return false; return hoops(S) || Sport.lineNow(S, N.foe).line.some((q) => q.id === p.id); }
/** At the start of a tournament the draw is kind to whoever likes a story: now and then the two of you are put close together. */
export function draw(S) {
  const p = hostOf(S), E = S.ev; if (!p || !E || E.n || E.fated || (E.r > 0)) return; E.fated = 1; const me = S.me.find((id) => S.pros[id]), r = makeRng(`${S.seed}/${S.year}/${S.week}/fate`); if (!me || !r.chance(0.6)) return;
  const guest = () => { if (!(p.id in E.form)) E.form[p.id] = 0; }; if (E.group) { if (E.group.includes(p.id) || E.group.length < 2) return; const i = E.group.findLastIndex((id) => S.pros[id].me === undefined); if (i < 0) return; if (!E.rows.some((q) => q.id === p.id)) { E.rows.find((q) => q.id === E.group[i]).id = p.id; guest(); } E.group[i] = p.id; return; }
  const L = E.live, i = L.findIndex((m) => m.a === me || m.b === me), n = E.r === 0 ? L[i ^ 1] : L[i], side = n && [n.a, n.b].find((id) => id && id !== p.id && S.pros[id]?.me === undefined && !E.seeds?.includes(id)); if (!side || [L[i].a, L[i].b].includes(p.id) || [n.a, n.b].includes(p.id)) return;
  const swap = (id) => (id === side ? p.id : id === p.id ? side : id); for (const m of L) { m.a = swap(m.a); m.b = swap(m.b); } E.slots = E.slots?.map(swap); E.seeds = E.seeds?.map(swap); guest();
}
/** After a match on the screen. beat: true, false, or null for a draw. Returns what the results card says about it, and what is said next. */
export function after(save, S, key, beat) {
  const q = Bonds.birdOf(save, S.guest?.bond), p = hostOf(S); if (!q || !p || beat === null) return null; const R = Bonds.settled(save, q, key, beat, 'match'); if (!beat && q.foe) better(S, p, 1); wear(S, q); if (S.clubs) follow(S, q); Bonds.nextDay(save);
  return { bond: q.id, key, beat, text: q.foe ? `${q.name}, ${q.title}: ${beat ? (R.due === 'peace' ? 'beaten, and tired of fighting' : 'beaten, and already planning the next one') : `${Bonds.rankWord(q).toLowerCase()}, and stronger than before`}.` : `${q.name}: ${Bonds.tieWord(Bonds.tieOf(q, key)).toLowerCase()}.` };
}
/** Now and then the papers have something. Once every few days, never twice in a row. */
export function papers(save, S, key) { const G = S.guest, q = G && Bonds.birdOf(save, G.bond), at = S.day ?? S.week ?? 0; if (!q || at - G.news < (S.pros ? 3 : 5) && at >= G.news) return false; G.news = at; const n = Bonds.tieOf(q, key), c = Bonds.cue(q, q.foe ? (at % 2 ? 'pre' : 'hiS') : n >= Bonds.FRIEND ? 'cheer' : 'up', at + S.year); say(S, `${q.name} was asked about you: "${c.text}"`); return true; }

/** A race with cars: somebody you know takes the wheel of one of the computers' cars. field: the entrants, changed in place. */
export function behindWheel(save, field, key) {
  const us = field.filter((e) => e.human >= 0 && e.human < 4).map((e) => e.key), rest = field.filter((e) => e.human < 0); if (!us.length || rest.length < 2) return field; const q = Bonds.runnersFor(save, us, `wheel/${key}`, 2)[0]; if (!q) return field; const e = rest[makeRng(`wheel/${key}/${q.id}`).int(0, rest.length - 1)], me = q.foe ?? us[0];
  return Object.assign(e, { name: q.name, look: { ...Bonds.lookOf(q), gear: e.look?.gear ?? {} }, bond: q.id, tag: q.foe ? `${Bonds.rankWord(q)}, ${q.title}` : Bonds.tieWord(Bonds.tieOf(q, me)), ...(e.skill === undefined ? {} : { skill: clamp(e.skill + Bonds.formOf(q), 0.05, 1) }) }), field;
}
/** What the race meant to it: a line for the results, or an empty text. */
export function parked(save, field, birds) { const i = field.findIndex((e) => e.bond), q = i >= 0 && Bonds.birdOf(save, field[i].bond); if (!q || !Bonds.bondsOn()) return ''; const j = field.findIndex((e) => e.human >= 0 && e.human < 4 && (!q.foe || e.key === q.foe)); if (j < 0) return ''; const beat = birds[j].rank < birds[i].rank, R = Bonds.settled(save, q, field[j].key, beat, 'race'); Bonds.nextDay(save); return q.foe ? `${q.name}, ${q.title}: ${beat ? (R.due === 'peace' ? 'beaten, and tired of fighting' : 'beaten, and already planning the next one') : `${Bonds.rankWord(q).toLowerCase()}, and stronger than before`}.` : `${q.name}: ${Bonds.tieWord(Bonds.tieOf(q, field[j].key)).toLowerCase()}.`; }

/** ctx: { folk: { save(), persist() }, show, btn, esc, audio, setStage, stage(), state }. league(): the season that is open. keep(): writes it down. */
export function createFaceOff(ctx, { league, keep, card, off = () => false }) {
  const { btn, esc } = ctx, save = () => ctx.folk?.save() ?? null, S = () => league(), able = () => !!save() && !off(), keys = () => { const s = save(), n = S().career ? 1 : Math.max(1, Math.min(s.crew ?? 1, s.players.length)); return Array.from({ length: n }, (_, i) => keyOf(s, i)); }; let wait = null, sent = null;
  const who = () => Bonds.birdOf(save(), S().guest?.bond), keyFor = (q) => q.foe && keys().includes(q.foe) ? q.foe : keys()[0], mineLook = (key) => { const s = save(), i = Math.max(0, keys().indexOf(key)); return { ...lookOfPlayer(s.players[i]), gear: {} }; };
  /** What they are to you, in two or three words. */
  const word = (q, key) => { const n = Bonds.tieOf(q, key), t = Bonds.tieWord(n); return q.foe ? Bonds.rankWord(q) : n >= Bonds.FRIEND || !S().career ? t : n > -15 && n < 20 ? 'Your rival' : `Your rival, ${n >= 20 ? 'who likes you' : n > Bonds.SOUR ? 'annoyed' : 'with a grudge'}`; };
  const speak = (q, c) => { if (c?.say) ctx.audio?.say(c.say, { who: 'bond', after: true, rate: Bonds.pitchOf(q) }); return c?.text ?? ''; }, listed = (list) => (list === 'lose' || list === 'sulk' ? 'sulk' : list === 'win' ? 'cheer' : undefined);
  const set = (q, key, mood) => { ctx.state?.('menu'); const L = [mineLook(key), Bonds.lookOf(q)]; ctx.setStage?.(new FaceStage(...L, mood, cinema.on)); };
  const under = (q, key) => { const c = S().pros ? null : clubOf(S(), S().guest.bird); return `<p class="${q.foe ? 'foe' : 'good'}">${q.foe ? `${esc(Bonds.rankWord(q))}, ${esc(q.title)}` : esc(word(q, key))}${c ? `. Plays for the ${esc(info(S(), c).nick)}` : ''}</p><p class="small">${Bonds.moodWord(q)}. ${q.lost + q.won ? `You have won ${q.lost} of ${q.lost + q.won} meetings.` : 'Your first meeting.'}</p>`; };
  /** Before the match: a line, one answer, and what they make of it. What you say changes how sure of themselves they are. */
  function before(q, go) {
    const key = keyFor(q), n = Bonds.tieOf(q, key), k = (S().day ?? S().week ?? 0) + S().year * 7, c = Bonds.cue(q, q.foe || n >= Bonds.FRIEND ? 'before' : n <= Bonds.SOUR ? 'hiS' : 'hi1', k), own = Bonds.brought(q, key, k), text = own ? `${c.text} ${own.text}` : c.text; q.seen++; q.due = q.due === 'peace' ? 'peace' : null; set(q, key); speak(q, c);
    const answers = [['nice', YOU.nice], ['joke', YOU.joke], ['tease', YOU.tease]].map(([id, L]) => [id, L[(k + id.length) % L.length]]);
    card(() => `<h2 class="met">${esc(q.name)}</h2>${under(q, key)}<p class="said">"${esc(text)}"</p><div class="stack">${answers.map(([id, t]) => btn(`"${esc(t)}"`, 'word', id)).join('')}${btn('Say nothing and play', 'go', undefined, 'main')}</div>`, { go, back: go, word: (id) => {
      const list = answers.find((a) => a[0] === id), A = Bonds.answer(save(), q, key, id), i = A.lines.length - 1; ctx.folk.persist?.(); speak(q, { text: A.lines[i], say: A.say[i] }); if (A.bond.turned) set(q, key);
      card(() => `<h2 class="met">${esc(q.name)}</h2>${under(q, key)}<p>You: "${esc(list[1])}"</p><p class="said">"${esc(A.lines[i])}"</p>${A.bond.turned ? '<p class="foe">You have made a nemesis.</p>' : ''}<div class="stack">${btn('Play', 'go', undefined, 'main')}</div>`, { go, back: go }, 'faceoff2');
    } }, 'faceoff');
  }
  /** After it: how they take it. A nemesis who has had enough offers peace. */
  function later(back) {
    const W = wait; wait = null; const q = W && Bonds.birdOf(save(), W.bond); if (!q || !S().guest) return back(); const n = Bonds.tieOf(q, W.key), c = Bonds.cue(q, q.due === 'peace' ? 'peace' : W.beat ? (q.foe || n < 20 ? 'lose' : 'cheer') : 'win', (S().day ?? S().week ?? 0) + S().year), peace = q.due === 'peace'; set(q, W.key, listed(W.beat ? 'lose' : 'win')); speak(q, c);
    const end = (id) => () => { const A = Bonds.answer(save(), q, W.key, id), i = A.lines.length - 1; ctx.folk.persist?.(); set(q, W.key, id === 'peace' ? 'cheer' : undefined); speak(q, { text: A.lines[i], say: A.say[i] }); sync(save(), S(), keys()); keep(); card(() => `<h2 class="met">${esc(q.name)}</h2>${S().guest ? under(q, W.key) : ''}<p class="said">"${esc(A.lines[i])}"</p><div class="stack">${btn('Go on', 'back', undefined, 'main')}</div>`, { back }, 'faceoff2'); };
    card(() => `<h2 class="met">${esc(q.name)}</h2>${under(q, W.key)}<p class="said">"${esc(c.text)}"</p><div class="stack">${peace ? `${btn('Make peace', 'peace', undefined, 'main')}${btn('Laugh at the offer', 'mock')}` : btn('Go on', 'back', undefined, 'main')}</div>`, { back, peace: end('peace'), mock: end('mock') }, 'faceoff');
  }
  return {
    /** Called by the office. True: something is on the screen first, and back() opens the office afterwards. */
    home(back) { if (!able() || !S()) return false; const did = sync(save(), S(), keys()); if (S().pros) draw(S()); const news = S().guest && papers(save(), S(), keys()[0]); if (did || news) { ctx.folk.persist?.(); keep(); } if (wait && S().guest) { later(back); return true; } wait = null; return false; },
    /** A line for the office. */
    line() { const q = able() && S()?.guest && who(); if (!q) return ''; const key = keyFor(q), c = S().pros ? null : clubOf(S(), S().guest.bird), next = c && ahead(S()).find(([, x]) => x === c), on = meets(S()); return `<p class="${q.foe ? 'foe' : 'good'}">${q.foe ? `${esc(Bonds.rankWord(q))}: ${esc(q.name)}, ${esc(q.title)}` : `${esc(word(q, key))}: ${esc(q.name)}`}${c ? `, ${esc(info(S(), c).nick)}` : ''}.${on ? ' You meet now!' : next ? ` You meet in ${next[0]} game${next[0] === 1 ? '' : 's'}.` : ''}</p>`; },
    /** Way onto the field: with a word first when it is against somebody you know. */
    kick(job) {
      sent = null; const q = able() && S()?.guest && meets(S()) ? who() : null; if (!q) return ctx.kick(job); fitAgain(S(), hostOf(S())); const id = S().guest.bird, field = job.field, key = keyFor(q);
      sent = { key }; before(q, () => ctx.kick({ ...job, field: (...a) => { const M = field(...a), b = M.birds.find((x) => x.bird === id || x.key === id); if (b) { b.tag = q.foe ? `${Bonds.rankWord(q)}, ${q.title}` : word(q, key); if (b.skill !== undefined) b.skill = clamp(b.skill + Bonds.formOf(q) * 1.6, 0.05, 0.98); } return M; } }));
    },
    /** Call before the match is booked; the function that comes back afterwards, with who won: true, false or null. It gives the lines for the results card. */
    result() { const W = sent, on = able() && !!S()?.guest && meets(S()); sent = null; return (beat) => { if (!W || !on) return []; wait = after(save(), S(), W.key, beat); ctx.folk.persist?.(); if (wait) keep(); return wait ? [wait.text] : []; }; },
    /** The talks a career came with about its rival are for careers without all this. */
    get on() { return able() && !!S()?.guest; },
  };
}
