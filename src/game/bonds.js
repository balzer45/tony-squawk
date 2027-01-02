// Friends and nemeses. Every bird you have had to do with is remembered here: its temper, its own morale, how it feels about each player, and what happened between you.
//   What you do to one bird changes that bird and nobody else. Friends can tell you things about a nemesis, but nothing you do to one makes another one stronger or weaker.
//   save.bonds = { v, day, next, birds: { id: bird } }. A day is a race, a match or a visit. Ids: c12 the 13th walker of the city at the Edge, pond-c12 the 13th in the streets of that world, l/pond/2 a local, n7 anybody else.
import { cleanForm } from '../core/form.js';
import { makeRng } from '../core/rng.js';
import { clamp } from '../core/math.js';
import { rivalLook } from './rivals.js';
import { STEPS, cleanTypes, KNOWABLE, learn } from './learned.js';
import { formOfFolk, lookOfFolk } from '../hangout/folkLook.js';
import { citizen, theFolk } from '../hangout/townsfolk.js';
import { EDGE, inWorld } from '../hangout/cityGrid.js';
import { WORLDS } from '../hangout/worlds.js';
import { LISTS, TEMPERS, TIPS, YOU } from './bondTalk.js';
import { clip } from '../story/spoken.js';

export const FRIEND = 55, SOUR = -30, FOE = -100, MOST = 60, AT_ONCE = 3, WEAK = { honk: 'Cannot stand a loud noise up close', shadow: 'Goes to pieces when somebody runs right behind', pass: 'Falls apart for a while after being passed' };
export const newBonds = () => ({ v: 1, day: 0, next: 1, types: {}, birds: {} });
const KINDS = Object.keys(TEMPERS), round = Math.round, hash = (t) => { let h = 7; for (const c of String(t)) h = (Math.imul(h, 31) + c.charCodeAt(0)) | 0; return Math.abs(h); };
const MODES = ['on', 'calm', 'off'], PLACE_IDS = [...Object.keys(WORLDS), EDGE];
/** 'on': everything. 'calm': friends, talks and morale, but nobody becomes a nemesis. 'off': as if none of this were here. */
let mode = 'on'; export const setBonds = (m) => { mode = MODES.includes(m) ? m : 'on'; }, bondsMode = () => mode, bondsOn = () => mode !== 'off', foesOn = () => mode === 'on';
const book = (save) => (save.bonds ??= newBonds());
/** What was typed to a bird and what it said back: the last few turns, what you told it about yourself, and the worst thing you ever said. Per player. */
function cleanChat(c) { const t = (x) => (typeof x === 'string' ? x.slice(0, 240) : ''), per = (o, f) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).slice(0, 8).map(([k, v]) => [k.slice(0, 60), f(v)])), list = (v) => (Array.isArray(v) ? v : []); return { last: per(c.last, (v) => list(v).filter(Array.isArray).slice(-4).map(([a, b]) => [t(a), t(b)])), told: per(c.told, (v) => list(v).map(t).filter(Boolean).slice(-8)), sting: per(c.sting, t), back: per(c.back, (v) => (v ? 1 : 0)) }; }
/** Makes sense of what was read back from a file. */
export function cleanBonds(raw) {
  const B = newBonds(), n = (x, lo, hi, d) => (Number.isFinite(x) ? clamp(x, lo, hi) : d); if (!raw || typeof raw !== 'object') return B; B.types = cleanTypes(raw.types); B.day = round(n(raw.day, 0, 1e7, 0)); B.next = round(n(raw.next, 1, 1e7, 1));
  for (const [id, q] of Object.entries(raw.birds ?? {}).slice(0, MOST + 20)) {
    if (!q || typeof q !== 'object' || typeof q.name !== 'string' || !TEMPERS[q.kind]) continue; const tie = Object.fromEntries(Object.entries(q.tie ?? {}).filter(([, v]) => Number.isFinite(v)).map(([k, v]) => [k, clamp(v, FOE, 100)]));
    B.birds[id] = { id, name: q.name.slice(0, 48), kind: q.kind, face: String(q.face ?? id), li: round(n(q.li, 0, 9, 0)), tie, morale: n(q.morale, 0, 100, 60), mem: (Array.isArray(q.mem) ? q.mem : []).filter((m) => m && typeof m.k === 'string').slice(0, 8), grade: round(n(q.grade, 0, 5, 0)), foe: typeof q.foe === 'string' ? q.foe : null, title: typeof q.title === 'string' ? q.title.slice(0, 60) : '', scar: typeof q.scar === 'string' ? q.scar : null, due: q.due ? String(q.due) : null, rest: round(n(q.rest, 0, 1e7, 0)), seen: round(n(q.seen, 0, 1e7, 0)), day: round(n(q.day, 0, 1e7, 0)), said: q.said && typeof q.said === 'object' ? q.said : {}, tale: [round(n(q.tale?.[0], 0, 2, 0)), round(n(q.tale?.[1], 0, 9, 0))], known: Array.isArray(q.known) ? q.known.filter((x) => typeof x === 'string').slice(0, 6) : [], won: round(n(q.won, 0, 1e6, 0)), lost: round(n(q.lost, 0, 1e6, 0)), at: q.at ? String(q.at).slice(0, 40) : '', learned: Array.isArray(q.learned) ? [...new Set(q.learned.filter((k) => KNOWABLE.includes(k)))] : [], talks: round(n(q.talks, 0, 1e6, 0)), wins: round(n(q.wins, 0, 9, 0)), gave: round(n(q.gave, -1, 1e7, -1)), ...(q.played ? { played: cleanPlayed(q.played) } : {}), ...(q.chat && typeof q.chat === 'object' ? { chat: cleanChat(q.chat) } : {}), ...(q.look && typeof q.look === 'object' && !Array.isArray(q.look) ? { look: { ...Object.fromEntries(Object.entries(q.look).filter(([k, v]) => k !== 'form' && typeof v === 'string').slice(0, 12).map(([k, v]) => [k, v.slice(0, 24)])), form: cleanForm(q.look.form) } } : {}) };
  } return B;
}
export const birdOf = (save, id) => save.bonds?.birds?.[id] ?? null, tieOf = (q, key) => round(q?.tie?.[key] ?? 0), lookOf = (q) => dressed(q.look ?? cityLook(q) ?? rivalLook(makeRng(`bond/${q.face}`), Math.max(2, q.li)), q);
/** Somebody of the streets looks the same wherever you meet them again. */
const cityLook = (q) => { const own = citizen(q.id), o = own && inWorld(own.world, () => { const F = theFolk()[own.i]; return F?.name === q.name ? lookOfFolk(F, q.kind) : null; }); if (!o) return null; const base = rivalLook(makeRng(`bond/${q.face}`), Math.max(2, q.li)); return { ...base, form: { ...base.form, ...formOfFolk(o) } }; };
/** Every voice is shared by many: each bird speaks a little higher or lower. */
export const pitchOf = (q) => 0.95 + (hash(q.id + q.name) % 12) / 100;
/** What happened to somebody can be seen on them. */
export const SCARS = { ram: { eyewear: 'patch' }, shot: { eyewear: 'patch', decal: 'cracks' }, race: { decal: 'cracks' }, match: { decal: 'bolts' }, proud: { eyewear: 'crown' } };
const dressed = (look, q) => { const S = q.foe && q.scar && SCARS[q.scar], dark = q.foe ? ['ink', 'brick', 'plumjam', 'ember', 'magma', 'abyss'][hash(q.face) % 6] : null; const out = { ...look, ...(dark ? { palette: dark } : {}), ...(S ?? {}) }; if (dark) { out.form = { ...look.form }; delete out.form.cBody; delete out.form.cTip; delete out.form.cAccent; } return out; };
const strength = (q) => Math.max(0, ...Object.values(q.tie).map(Math.abs)) + (q.foe ? 500 : 0) + q.seen + (q.chat ? 25 : 0);
/** Finds a bird, or gets to know it. o: { name, kind, li, look, at }. */
export function meet(save, id, o = {}) {
  const B = book(save); let q = B.birds[id]; if (q) return q; const all = Object.values(B.birds); if (all.length >= MOST) { const out = all.filter((x) => !x.foe).sort((a, b) => strength(a) - strength(b) || a.day - b.day)[0]; if (out) delete B.birds[out.id]; }
  const h = hash(`${id}/${o.name}`), r = makeRng(`temper/${id}/${o.name}`); q = B.birds[id] = { id, name: o.name ?? 'Somebody', kind: o.kind ?? r.pick(KINDS), face: o.face ?? `${id}/${o.name}`, li: o.li ?? 0, tie: {}, morale: r.int(45, 75), mem: [], grade: 0, foe: null, title: '', scar: null, due: null, rest: 0, seen: 0, day: B.day, said: {}, tale: [h % 3, 0], known: [], won: 0, lost: 0, at: o.at ?? '', wins: 0, gave: -1, ...(o.look ? { look: o.look } : {}) }; return q;
}
export const newId = (save) => `n${book(save).next++}`;
const T = (q) => TEMPERS[q.kind];
/** One more line of a list, in turn, never the same twice running. */
function say(q, list, k) { const L = T(q)[list] ?? [], at = k ?? (q.said[list] = ((q.said[list] ?? hash(q.id + list) % Math.max(1, L.length)) + 1) % Math.max(1, L.length)); return L[at % L.length]; }
export const voiced = (q, text) => clip(T(q).voice, text);
export const foesOf = (save) => (foesOn() ? Object.values(save.bonds?.birds ?? {}).filter((q) => q.foe) : []), foeFor = (save, key) => foesOf(save).filter((q) => q.foe === key), friendsOf = (save, key) => (bondsOn() ? Object.values(save.bonds?.birds ?? {}).filter((q) => !q.foe && tieOf(q, key) >= FRIEND) : []);
export const rankWord = (q) => (q.foe ? ['', 'Nemesis', 'Sworn nemesis', 'Dreaded nemesis', 'Arch nemesis', 'Nemesis of a lifetime'][Math.max(1, q.grade)] : ''), moodWord = (q) => (q.morale >= 80 ? 'On top of the world' : q.morale >= 60 ? 'In good spirits' : q.morale >= 40 ? 'Getting by' : q.morale >= 20 ? 'Feeling low' : 'At rock bottom');
export const tieWord = (n) => (n >= 90 ? 'Best friend' : n >= FRIEND ? 'Friend' : n <= FOE ? 'Nemesis' : 'Neutral');
// Each half reaches its end at the score that earns that relationship.
export const tieFill = (n, foe = false) => foe ? -1 : clamp(n / (n < 0 ? -FOE : FRIEND), -1, 1);
export function relation(save, id, key) {
  const q = birdOf(save, id);
  if (!q || !bondsOn()) return null;
  if (q.foe) return foesOn() && q.foe === key ? 'foe' : null;
  return tieOf(q, key) >= FRIEND ? 'friend' : null;
}
/** Only a full foe can pick a street fight, and never during a peace offer. */
export const streetFoe = (q, key) => q && foesOn() && q.foe === key && tieOf(q, key) <= FOE && q.due !== 'peace' ? q.kind : null;
const TITLES = { punch: ['the Southwing', 'of the Rematch', 'the Counterpuncher'], ram: ['Run Over Once', 'the Flattened', 'of the Tire Marks', 'the Twice Bowled'], shot: ['the Bulletproof', 'Full of Holes', 'Who Got Up Again'], race: ['of the Photo Finish', 'the Overtaken', 'Second No More', 'of the Last Corner'], match: ['of the Final Whistle', 'the Outscored', 'of the Long Bus Ride'], words: ['the Insulted', 'of the Long Memory', 'Who Heard That', 'the Unamused'], proud: ['the Unbeaten', 'the Insufferable', 'Who Told You So', 'the Loud'] };
const entitle = (q, why, B) => { const L = TITLES[why] ?? TITLES.words; q.title = L[(hash(q.id) + B.day) % L.length]; };
const note = (q, k, who, day) => { const m = q.mem.find((x) => x.k === k && x.who === who); if (m) { m.n = (m.n ?? 1) + 1; m.day = day; m.told = 0; q.mem = [m, ...q.mem.filter((x) => x !== m)]; } else q.mem = [{ k, who, n: 1, day, told: 0 }, ...q.mem].slice(0, 8); };
/** Moves how q feels about a player. Returns { from, to, was, now, turned }. The only thing that changes is q. */
export function feel(save, q, key, n, why = 'words') {
  const B = book(save), from = tieOf(q, key), was = tieWord(from); if (q.foe === key && n > 0 && !['peace'].includes(why)) n = Math.min(n, 3); let to = clamp(round(from + n), FOE, 100); const room = foesOn() && foesOf(save).length < AT_ONCE && !q.foe; if (to <= FOE && !room && q.foe !== key) to = FOE + 1; q.tie[key] = to; q.day = B.day; let turned = false;
  if (to <= FOE && room) { q.foe = key; q.grade = 1; q.due = 'turn'; q.rest = B.day; q.scar = ['ram', 'shot'].includes(why) ? why : null; q.morale = Math.max(q.morale, 70); q.wins = 0; entitle(q, why, B); turned = true; }
  return { from, to, was, now: tieWord(to), turned };
}
/** How it went: 1 well, -1 badly, 0 neither. */
const outcome = (R) => (R ? Math.sign(R.to - R.from) : 0);
const cheer = (q, n) => { q.morale = clamp(round(q.morale + n), 0, 100); };
/** Something was done to a bird out in the open. what: 'punch', 'ram' or 'shot'. luck: 0 to 1, how personally a stranger takes it. */
export function wronged(save, q, key, what, luck = 1) {
  if (!bondsOn()) return null; note(q, what, key, book(save).day); const hard = q.kind === 'hot' || q.kind === 'bard' ? 1.4 : q.kind === 'old' ? 0.8 : 1; cheer(q, what === 'shot' ? -14 : -7); let n = (what === 'shot' ? -42 : -22) * hard; if (luck < 0.05 && foesOf(save).length < 1) n = -220;   // now and then somebody takes it very, very personally
  return feel(save, q, key, n, what);
}

// ---------- talking
const PAY = 100;
/** What you can say now, the most useful first: [id, words on the button]. o: { can: what the place offers, bucks }. */
export function choices(save, q, key, o = {}) {
  const n = tieOf(q, key), B = book(save), L = []; if (q.due === 'peace' && q.foe === key) return [['peace', 'Make peace'], ['mock', 'Laugh at the offer'], ['chat', 'Type your own answer']];
  const K = q.known.includes('temper') ? B.types?.[q.kind] ?? 0 : 0, hint = (k) => (T(q).likes === k && K >= STEPS[0] ? ' (they like this)' : T(q).hates === k && K >= STEPS[1] ? ' (they hate this)' : ''); L.push(['chat', 'Say something yourself'], ['nice', `Say something kind${hint('nice')}`], ['joke', `Tell a joke${hint('joke')}`], ['tease', `${n <= SOUR ? 'Insult them' : 'Tease them'}${hint('tease')}`]); if (n < -10 && q.gave !== B.day) L.push(['sorry', 'Say sorry']); if (n >= 20 && q.tale[1] < 3 && q.said.taleDay !== B.day) L.push(['tell', 'Ask how things are']);
  if (n >= FRIEND) { const F = foeFor(save, key).find((f) => !f.known.includes('weak')); if (F) L.push(['ask', `Ask about ${F.name.split(' ')[0]}`]); } if ((o.bucks ?? 0) >= PAY && q.gave !== B.day) L.push(['give', `Give a present (${PAY} SB)`]); if (o.race) L.push(['dare', 'Challenge them to a race']); L.push(['bye', 'Say goodbye']); return L;
}
const line = (q, text) => ({ text, id: voiced(q, text) }), mine = (k, q) => { const L = YOU[k]; const at = (q.said[`you-${k}`] = ((q.said[`you-${k}`] ?? hash(q.id + k)) + 1) % L.length); return { text: `>${L[at]}`, id: null }; };
const card = (q, key, extra = {}) => ({ id: q.id, tie: tieOf(q, key), morale: q.morale, word: q.foe === key ? rankWord(q) : tieWord(tieOf(q, key)), title: q.foe === key ? q.title : '', mood: moodWord(q), temper: q.known.includes('temper') ? T(q).name : '', foe: q.foe === key ? q.grade : 0, rate: pitchOf(q), ...extra });
const pack = (lines, C, more) => ({ lines: lines.map((l) => l.text), say: lines.map((l) => l.id), bond: C, ...more });
const REMEMBER = { ram: 'ram', shot: 'shot', gift: 'gift', lost: 'lost', won: 'won', sorry: 'sorry' };
/** Somebody is spoken to, or steps in your way. Returns what a talk needs: lines, recordings, what can be answered. */
export function greet(save, q, key, o = {}) {
  const B = book(save), n = tieOf(q, key), out = []; let film = null; q.seen++; q.day = B.day;
  if (q.foe === key && q.due) { const d = q.due; film = d === 'peace' ? null : 'enter'; if (d === 'turn') out.push(line(q, say(q, 'turn'))); else if (d === 'peace') out.push(line(q, say(q, 'peace'))); else if (d === 'grow') out.push(line(q, say(q, 'grow'))); else { const k = T(q).back[d] ? d : 'race'; if (!q.said[`back-${k}`]) out.push(line(q, T(q).back[k][0])); else out.push(line(q, say(q, 'hiS'))); q.said[`back-${k}`] = 1; } if (d !== 'peace') q.due = null; q.rest = B.day; if (d !== 'peace') out.push(line(q, say(q, 'pre'))); }
  else {
    const m = q.mem.find((x) => x.who === key && !x.told && REMEMBER[x.k]); out.push(line(q, say(q, n >= FRIEND ? 'hiF' : n <= SOUR ? 'hiS' : q.seen > 1 ? 'hi1' : 'hi'))); if (m) { m.told = 1; out.push(line(q, say(q, REMEMBER[m.k]))); } else if (recalls(q, key)) out.push(line(q, recalls(q, key, true))); else if (q.morale >= 78 || q.morale < 35 || q.seen % 3 === 0) out.push(line(q, say(q, q.morale >= 55 ? 'up' : 'low')));
  }
  return pack(out, card(q, key, { film }), { ask: choices(save, q, key, o) });
}
/** What q makes of what you said. o as in choices(). Returns the next lines; ask is there while the talk goes on, act when something else has to happen. */
export function answer(save, q, key, pick, o = {}) {
  const B = book(save), t = T(q), n0 = tieOf(q, key), r = makeRng(`mood/${q.id}/${B.day}/${q.said.turns ?? 0}`), out = []; q.said.turns = (q.said.turns ?? 0) + 1; const today = q.said.day === B.day ? q.said.many ?? 0 : 0; q.said.day = B.day; let d = 0, act = null, end = false, R = null, tip = null;
  if (['nice', 'joke', 'tease'].includes(pick)) {
    q.said.many = today + 1; const luck = { nice: 0.72, joke: 0.6, tease: 0.32 }[pick] + (t.likes === pick ? 0.25 : 0) - (t.hates === pick ? 0.45 : 0) + clamp(n0 / 400, -0.15, 0.2) + (pick === 'nice' && q.morale < 35 ? 0.15 : 0) + (pick === 'joke' && q.morale < 35 ? -0.1 : 0), good = r.chance(clamp(luck, 0.06, 0.96)), shrug = t.hates !== pick && t.likes !== pick && r.chance(good ? 0.16 : 0.4); q.known.includes('temper') || (q.said.turns > 2 && q.known.push('temper')); out.push(mine(pick, q));
    const tired = 1 / (1 + today * 0.45), base = { nice: [9, -3], joke: [11, -6], tease: [12, -15] }[pick]; d = shrug ? 0 : good ? base[0] * tired * (t.likes === pick ? 1.4 : 1) : base[1] * (t.hates === pick ? 1.4 : 1); cheer(q, shrug ? 0 : good ? 4 : pick === 'tease' ? -5 : -1); R = feel(save, q, key, d, 'words'); out.push(line(q, say(q, R.turned ? 'turn' : shrug ? (q.morale >= 55 ? 'up' : 'low') : good ? pick : `${pick}N`))); if (R.turned) { q.due = null; end = true; } if (today >= 4) end = true;
  } else if (pick === 'give') { out.push(mine('give', q), line(q, say(q, 'give'))); q.gave = B.day; note(q, 'gift', key, B.day); q.mem[0].told = 1; cheer(q, 12); R = feel(save, q, key, 20, 'gift'); act = { pay: PAY }; }
  else if (pick === 'sorry') { out.push(mine('sorry', q)); q.gave = B.day; const good = r.chance(clamp(0.75 + n0 / 160 + (q.kind === 'sweet' ? 0.2 : 0), 0.1, 0.95)); out.push(line(q, say(q, good ? 'sorryY' : 'sorryN'))); if (good) { note(q, 'sorry', key, B.day); q.mem[0].told = 1; } cheer(q, good ? 5 : 0); R = feel(save, q, key, good ? 26 : 2, 'sorry'); }
  else if (pick === 'tell') { out.push(mine('tell', q)); const story = t.tales[q.tale[0]], at = q.tale[1]; out.push(line(q, story[Math.min(at, story.length - 1)])); q.tale[1] = at + 1; q.said.taleDay = B.day; cheer(q, 8); R = feel(save, q, key, 12, 'tale'); }
  else if (pick === 'ask') { out.push(mine('ask', q)); const F = foeFor(save, key).find((f) => !f.known.includes('weak')); if (F) { F.known.push('weak'); tip = [F.name, WEAK[T(F).weak]]; out.push(line(q, TIPS[T(F).weak])); } R = feel(save, q, key, 2, 'ask'); }
  else if (pick === 'dare') { out.push(mine('dare', q), line(q, say(q, 'dare'))); act = { race: q.id }; end = true; }
  else if (pick === 'peace') { out.push(mine('peace', q), line(q, say(q, 'made'))); R = peace(save, q, key); end = true; }
  else if (pick === 'mock') { out.push(mine('mock', q), line(q, say(q, 'mocked'))); q.due = null; q.grade = Math.min(5, q.grade + 1); q.morale = 85; entitle(q, 'words', B); end = true; }
  else { out.push(mine('bye', q), line(q, say(q, n0 >= FRIEND ? 'byeF' : n0 <= SOUR ? 'byeS' : 'bye'))); end = true; }
  if (!R?.turned && !['bye', 'dare', 'peace', 'mock'].includes(pick)) tip ??= learn(B, q, { how: outcome(R), friend: tieOf(q, key) >= FRIEND });
  return pack(out, card(q, key, { d: R ? R.to - R.from : 0, how: outcome(R), turned: !!R?.turned, tip }), { ask: end ? null : choices(save, q, key, { ...o, bucks: (o.bucks ?? 0) - (act?.pay ?? 0) }), act });
}
/** Something you typed the last time, brought up once: what hurt a bird that is cross with you, or what you told one that is not. */
function recalls(q, key, use = false) {
  const M = q.chat; if (!M || M.back?.[key]) return null; const n = tieOf(q, key), sour = n <= SOUR && M.sting?.[key], told = n > SOUR && M.told?.[key]?.at(-1), what = sour || told; if (!what) return null; if (use) (M.back ??= {})[key] = 1; const t = what.length > 90 ? `${what.slice(0, 88)}…` : what;
  return (sour ? [`"${t}" That is what you said to me. I wrote it down.`, `Do you know what I hear at night? "${t}" In your voice.`, `I had it stitched on a pillow: "${t}"`] : [`You told me: "${t}" I keep thinking about it.`, `Ah, it is you. "${t}" See? I listen.`, `I told my neighbor what you said. "${t}" We talked about it all evening.`])[hash(q.id + t) % 3];
}
/** Something typed. kind: what sort of thing it was (mind.js). The rules decide what it does, never the language model: the same temper, morale and luck as the ready-made answers, and only this bird is touched.
 *  Returns { good, R, turned, end, line } with a written answer in case there is no better one, or { done } when it was really one of the ready-made answers. */
export function heard(save, q, key, { text, kind, own = false }, o = {}) {
  const B = book(save), t = T(q), n0 = tieOf(q, key), can = choices(save, q, key, o).map(([k]) => k), low = text.toLowerCase(); if (q.due === 'peace' && q.foe === key) { if (['kind', 'sorry'].includes(kind)) return { done: answer(save, q, key, 'peace', o) }; if (['insult', 'threat'].includes(kind)) { sting(q, key, text); return { done: answer(save, q, key, 'mock', o) }; } }
  if (can.includes('dare') && /\b(?:race me|want to race|wanna race|let'?s race|challenge you|race you)\b/.test(low)) return { done: answer(save, q, key, 'dare', o) }; const F = can.includes('ask') && foeFor(save, key).find((f) => !f.known.includes('weak')); if (F && kind === 'question' && (/\b(?:nemesis|enemy|weakness|beat)\b/.test(low) || low.includes(F.name.split(' ')[0].toLowerCase()))) return { done: answer(save, q, key, 'ask', o) };
  const r = makeRng(`heard/${q.id}/${B.day}/${q.said.turns ?? 0}`), today = q.said.day === B.day ? q.said.many ?? 0 : 0, tired = 1 / (1 + today * 0.45), again = (q.chat?.last?.[key] ?? []).some(([a]) => a.toLowerCase() === low), like = { kind: 'nice', joke: 'joke', insult: 'tease' }[kind], luck = (k, base) => r.chance(clamp(base + (t.likes === k ? 0.25 : 0) - (t.hates === k ? 0.45 : 0) + clamp(n0 / 400, -0.15, 0.2), 0.04, 0.96));
  q.said.turns = (q.said.turns ?? 0) + 1; q.said.day = B.day; q.said.many = today + 1; q.known.includes('temper') || (q.said.turns > 2 && q.known.push('temper')); let good = true, d = 0, list = q.morale >= 55 ? 'up' : 'low';
  if (kind === 'kind') { good = luck('nice', 0.78); d = good ? 9 : -2; list = good ? 'nice' : 'niceN'; } else if (kind === 'joke') { good = luck('joke', 0.62); d = good ? 10 : -4; list = good ? 'joke' : 'jokeN'; }
  else if (kind === 'insult') { good = n0 >= FRIEND ? luck('tease', 0.45) : t.likes === 'tease' && luck('tease', 0.1); d = good ? 5 : -16 * (q.kind === 'hot' || q.kind === 'bard' ? 1.25 : 1); list = good ? 'tease' : 'teaseN'; } else if (kind === 'threat') { good = false; d = -26; list = 'teaseN'; }
  else if (kind === 'sorry') { const due = n0 < 0 && q.gave !== B.day; good = !due || r.chance(clamp(0.75 + n0 / 160 + (q.kind === 'sweet' ? 0.2 : 0), 0.1, 0.95)); d = due ? (good ? 26 : 2) : 1; list = good ? 'sorryY' : 'sorryN'; if (due) { q.gave = B.day; if (good) { note(q, 'sorry', key, B.day); q.mem[0].told = 1; } } } else { const u = r.range(0, 1) + clamp(n0 / 300, -0.2, 0.2) + (q.morale - 55) / 250 + ({ sweet: 0.12, old: -0.05, hot: -0.08, flat: 0 }[q.kind] ?? 0) + (own ? 0.2 : 0); d = u > 0.68 ? (own ? 6 : 4) : u < 0.2 && (q.morale < 52 || n0 < 0 || q.kind === 'hot') ? -3 : 0; good = d >= 0; if (d < 0) list = 'low'; }
  if (kind === 'joke' || kind === 'kind') { if (t.likes !== like && t.hates !== like && r.chance(good ? 0.14 : 0.4)) { d = 0; list = q.morale >= 55 ? 'up' : 'low'; } } if (d > 0) d = again ? 0 : d * (kind === 'sorry' ? 1 : tired) * (like && t.likes === like ? 1.4 : 1); if (!good && ['insult', 'threat'].includes(kind)) sting(q, key, text); cheer(q, d > 0 ? 3 : d < -10 ? -6 : 0); const R = feel(save, q, key, d, 'words'); if (R.turned) q.due = null; return { tip: R.turned ? null : learn(B, q, { text, how: outcome(R), friend: tieOf(q, key) >= FRIEND }), good, how: outcome(R), R, turned: R.turned, end: R.turned, line: line(q, say(q, R.turned ? 'turn' : list)) };
}
const talks = (q) => (q.chat ??= { last: {}, told: {}, sting: {}, back: {} }), sting = (q, key, text) => { const M = talks(q); M.sting[key] = text; (M.back ??= {})[key] = 0; };
/** Kept with the bird, and with nobody else: what was said, and what you told it about yourself. */
export function remember(q, key, text, reply, own = false) { const M = talks(q); M.last[key] = [...(M.last[key] ?? []), [text, reply]].slice(-4); if (own && !(M.told[key] ?? []).includes(text)) { M.told[key] = [...(M.told[key] ?? []), text].slice(-8); (M.back ??= {})[key] = 0; } }
/** The answer to something typed, as a talk can show it. H: from heard(). reply: words made for this moment, or null for the written ones. */
export function replyTo(save, q, key, H, reply, o = {}) { const out = [reply && !H.turned ? { text: reply, id: null } : H.line]; return pack(out, card(q, key, { d: H.R.to - H.R.from, how: outcome(H.R), turned: H.turned, tip: H.tip ?? null }), { live: !!reply && !H.turned, ask: H.end ? null : choices(save, q, key, o), act: null }); }
/** The end of it: old enemies make good friends. */
export function peace(save, q, key) { const from = tieOf(q, key); Object.assign(q, { foe: null, due: null, grade: 0, title: 'the Former Nemesis', scar: null, morale: 75 }); q.tie[key] = FRIEND + 5; note(q, 'peace', key, book(save).day); return { from, to: FRIEND + 5, turned: false }; }

// ---------- racing and playing against each other
export const nextDay = (save) => { const B = book(save); B.day++; for (const q of Object.values(B.birds)) { q.morale += (58 - q.morale) * 0.06; q.morale = round(q.morale); if (q.foe) continue; for (const k in q.tie) if (q.tie[k] < 0 && B.day % 3 === 0) q.tie[k]++; } };
/** How strongly a bird runs or plays today: its morale, and for a nemesis what it has learned from you. */
export const formOf = (q) => clamp((q.morale - 58) / 1000, -0.04, 0.035) + (q.foe ? 0.008 * q.grade : 0);
/** The birds you know who take a place in this race: first whoever is after you, then a friend. key: the race. n: how many places there are. Always the same for the same race. */
export function runnersFor(save, keys, key, n) {
  if (!bondsOn() || n < 1) return []; const r = makeRng(`runners/${key}`), out = [], foes = foesOf(save).filter((q) => keys.includes(q.foe)).sort((a, b) => b.grade - a.grade || (a.id < b.id ? -1 : 1)); for (const q of foes) if (out.length < Math.min(2, n) && r.chance(out.length ? 0.4 : 0.8)) out.push(q);
  const pals = [...new Set(keys.flatMap((k) => friendsOf(save, k)))].sort((a, b) => (a.id < b.id ? -1 : 1)); if (pals.length && out.length < n - 1 && r.chance(0.55)) out.push(r.pick(pals)); return out;
}
/** For the grid: what the race has to know. */
export const racerOf = (q, key, race = key) => ({ bond: q.id, key, name: q.name, arch: T(q).arch, look: lookOf(q), form: formOf(q), share: q.foe ? 1 + 0.05 * q.grade : 1, weak: q.foe ? T(q).weak : '', cue: { key: q.foe ?? '', foe: !!q.foe, rank: q.foe ? rankWord(q) : 'A friend of yours', title: q.foe ? q.title : '', before: brought(q, q.foe ?? closest(q), hash(race)) ?? words(q, 'before', race), won: words(q, 'won', race), lost: words(q, 'lost', race), cheer: words(q, 'cheer', race) } });
const words = (q, when, key) => { const c = cue(q, when, hash(key)); return { text: c.text, say: c.say }; };
const closest = (q) => Object.entries(q.tie).sort((a, b) => b[1] - a[1])[0]?.[0] ?? '', cut = (t) => { const s = t.replace(/["“”]/g, '').replace(/[.!?\s]+$/, ''), i = s.lastIndexOf(' ', 56); return s.length <= 56 ? s : `${s.slice(0, i > 12 ? i : 56)}…`; };
/** Something you typed to it once, brought up before a race or a match: every other time, and null when there is nothing. No recording can know it, so say is null. */
export function brought(q, key, k = 0) { const M = q.chat, sting = M?.sting?.[key], told = (M?.told?.[key] ?? []).at(-1); if (k % 2 || (!sting && !told)) return null; return { text: sting ? `"${cut(sting)}." That is what you said to me. ${q.foe === key ? 'Say it again at the finish.' : 'I still think about it.'}` : q.foe === key ? `"${cut(told)}," you told me once. It will not save you today.` : `"${cut(told)}," you told me. I like knowing that about you.`, say: null }; }
/** What the films and the story of a race can say about somebody in it. */
export function cue(q, when, k = 0) { const list = when === 'before' ? (q.foe ? 'pre' : 'preF') : when === 'won' ? 'win' : when === 'lost' ? 'lose' : when === 'cheer' ? 'cheer' : when, L = T(q)[list], text = L[(hash(q.id) + k) % L.length]; return { text, say: voiced(q, text), name: q.name, title: q.foe ? q.title : '', rank: q.foe ? rankWord(q) : tieWord(Math.max(-99, ...Object.values(q.tie))), foe: !!q.foe, scar: q.scar }; }
/** After a race or a match. key: the player; beat: did the player finish ahead of q. how: 'race' or 'match'. Returns what became of it. */
export function settled(save, q, key, beat, how = 'race') {
  const B = book(save); q[beat ? 'lost' : 'won']++; q.day = B.day; note(q, beat ? 'lost' : 'won', key, B.day); if (q.foe !== key) { cheer(q, beat ? -5 : 7); return feel(save, q, key, tieOf(q, key) >= 20 ? 3 : beat ? -5 : 2, how); }
  if (beat) { q.wins = 0; cheer(q, -24); q.scar = how; entitle(q, how, B); q.due = q.morale < 22 ? 'peace' : how; } else { q.wins++; cheer(q, 15); q.grade = Math.min(5, q.grade + 1); q.scar = q.wins > 1 ? 'proud' : q.scar; entitle(q, 'proud', B); q.due = 'grow'; } q.rest = B.day; return { from: FOE, to: FOE, now: rankWord(q), due: q.due, turned: false };
}
/** After a minigame. how: 'lost' or 'won', as the bird sees it, 'mates' or 'fell' for the same side, null for a draw. game: what it was called. How it takes that depends on its temper. */
export function played(save, q, key, how, game) {
  const B = book(save); (q.played ??= {})[key] = { game: String(game).slice(0, 40), how: how === 'lost' ? 1 : how === 'won' ? -1 : 0, day: B.day }; if (!how) return feel(save, q, key, q.foe === key ? 0 : 1, 'match');
  if (how === 'mates' || how === 'fell') { q.day = B.day; cheer(q, how === 'mates' ? 6 : -4); return feel(save, q, key, how === 'mates' ? (q.kind === 'sweet' ? 9 : 6) : q.kind === 'hot' || q.kind === 'vain' ? -4 : 1, 'match'); }
  const R = settled(save, q, key, how === 'lost', 'match'); if (q.foe === key || R.turned) return R; const more = how === 'lost' ? ({ hot: -3, vain: -4, sweet: 6, old: 5, flat: 5, prof: 2 }[q.kind] ?? 0) : ({ vain: 3, hot: 2 }[q.kind] ?? 0); if (!more) return R; const X = feel(save, q, key, more, 'match'); return { ...X, from: R.from };
}
const cleanPlayed = (o) => Object.fromEntries(Object.entries(o && typeof o === 'object' ? o : {}).filter(([, p]) => p && typeof p.game === 'string').slice(-8).map(([k, p]) => [k, { game: p.game.slice(0, 40), how: Math.sign(p.how) || 0, day: Number.isFinite(p.day) ? Math.max(0, Math.floor(p.day)) : 0 }]));
/** Whoever is waiting for a word with somebody: the nemesis who steps in your way when you arrive. */
export const waiting = (save, keys) => foesOf(save).filter((q) => q.due && keys.includes(q.foe)).sort((a, b) => b.grade - a.grade)[0] ?? null;
/** Friends and foes who are in this hangout today, at most n. Whoever lives in its streets is out there anyway. */
export function visitors(save, keys, li, n) {
  if (!bondsOn()) return []; const W = waiting(save, keys), B = book(save), r = makeRng(`visit/${li}/${B.day}`), rest = Object.values(B.birds).filter((q) => q !== W && citizen(q.id)?.world !== PLACE_IDS[li] && Object.values(q.tie).some((v) => Math.abs(v) >= 20)).sort((a, b) => (a.id < b.id ? -1 : 1)), out = W ? [W] : []; while (out.length < n && rest.length) out.push(rest.splice(r.int(0, rest.length - 1), 1)[0]); return out;
}
export const temperOf = (q) => T(q), listsOf = () => LISTS;
