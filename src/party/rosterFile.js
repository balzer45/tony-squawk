// Rosters of your own, as a table anybody can write in a spreadsheet: one flamingo a line. The game itself only ships made up birds; whoever wants other names brings them here, and they stay in that player's own files. No screen.
import { clamp } from '../core/math.js';
import { parseDelimited } from './customPack.js';
import { BUILDS, SKILLS } from './hoopsBuilds.js';
import { LEAGUE } from './hoopsLeague.js';
import { CLUBS, CLUB_IDS, cleanLook, cleanLooks, plainClub } from './hoopsTeams.js';
import { ROSTER, SPOTS, SPOT_NAMES, overall } from './season.js';

const SK = Object.keys(SKILLS), LEAST = 12, TEMPLATE = 'flamingsketball-rosters.csv', round = Math.round;
export const TEMPLATE_NAME = TEMPLATE, MOST_FILES = 40, MAX_TEXT = 5e6;
/** The columns, and the other words people use for them. Only Club and Name have to be there. */
const COLS = {
  club: ['Club', 'team', 'clubname', 'teamname', 'franchise'], short: ['Short', 'abbreviation', 'abbr', 'code'], color: ['Color', 'colour', 'maincolor', 'primarycolor'], trim: ['Trim', 'secondcolor', 'secondarycolor'], name: ['Name', 'player', 'playername', 'fullname', 'bird', 'flamingo'], pos: ['Position', 'pos', 'place'],
  ovr: ['Overall', 'ovr', 'rating', 'overallrating'], pot: ['Potential', 'pot'], age: ['Age'], tall: ['Height', 'ht', 'heightin', 'heightinches', 'heightcm'], heavy: ['Weight', 'wt', 'weightlb', 'weightlbs', 'weightkg'], b: ['Style', 'build', 'kind', 'archetype', 'playstyle'],
  ...Object.fromEntries(SK.map((k) => [`s:${k}`, [SKILLS[k], k]])),
};
export const flat = (t) => `${t ?? ''}`.toLowerCase().replace(/[^a-z0-9]+/g, ''), tidy = (v, n) => `${v ?? ''}`.replace(/[^\p{L}\p{N} .'-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, n).trim(), HEADS = Object.entries(COLS).map(([k, L]) => [k, L.map(flat)]);
export const num = (v) => { const n = parseFloat(`${v ?? ''}`.replace(',', '.')); return Number.isFinite(n) ? n : null; };
/** 6'7", 6-7, 79 or 201 cm, as inches. */
export function inches(v) { const t = `${v ?? ''}`.trim(), m = t.match(/^(\d)\s*(?:'|’|-|ft\.?|feet)\s*(\d{1,2}(?:\.\d+)?)?/i), n = m ? +m[1] * 12 + +(m[2] ?? 0) : num(t); if (n === null) return null; return clamp(round(n < 3 ? n * 39.37 : n >= 120 ? n / 2.54 : n), 66, 92); }
const pounds = (v, kilos) => { const n = num(v); return n === null ? null : clamp(round(kilos || /kg/i.test(v) ? n * 2.2046 : n), 140, 340); };
/** PG, point guard, 1 or PG/SG, as 0 to 4. */
export function spotOf(v) { const t = flat(`${v ?? ''}`.split(/[\/,&]/)[0]), i = SPOTS.findIndex((s) => flat(s) === t), j = SPOT_NAMES.findIndex((s) => flat(s) === t); return i >= 0 ? i : j >= 0 ? j : /^[1-5]$/.test(t) ? +t - 1 : { g: 1, guard: 1, f: 3, forward: 3, gf: 2, fg: 2, fc: 3, cf: 4, centre: 4, center: 4 }[t] ?? null; }
const USUAL = ['general', 'deep', 'wing', 'bruiser', 'anchor'], plays = (b, pos) => BUILDS[b] && BUILDS[b][3] !== 2 && BUILDS[b][1].includes(pos), styleOf = (v, pos) => { const t = flat(v), b = Object.keys(BUILDS).find((k) => k === t || flat(BUILDS[k][0]) === t); return b && plays(b, pos) ? b : USUAL[pos]; };
const bodyOf = (pos) => [[75, 190], [77, 205], [79, 218], [81, 232], [83, 250]][pos];

/** One bird as the league wants it (hoopsLeague.js), from anything. null: no name. */
function cleanBird(q) {
  const name = tidy(q?.name, 22); if (!name) return null; const pos = clamp(q.pos | 0, 0, 4), [tall, heavy] = bodyOf(pos), n = (v, d, lo, hi) => (Number.isFinite(v) ? clamp(round(v), lo, hi) : d), set = {}; for (const i of SK.keys()) if (Number.isFinite(q.set?.[i])) set[i] = clamp(round(q.set[i]), 25, 99);
  const all = Object.keys(set).length === SK.length; return { name, pos, ovr: all ? overall({ r: SK.map((_, i) => set[i]), pos }) : n(q.ovr, 72, 40, 99), b: plays(q.b, pos) ? q.b : USUAL[pos], age: n(q.age, 26, 18, 42), tall: n(q.tall, tall, 66, 92), heavy: n(q.heavy, heavy, 140, 340), bump: {}, tend: null, ...(Object.keys(set).length ? { set } : {}), ...(Number.isFinite(q.pot) ? { pot: clamp(round(q.pot), 25, 99) } : {}) };
}
/** Rosters read back from a file on this computer, or null. Nothing in it is trusted. */
export function cleanRosters(raw) {
  if (raw?.v !== 1 || !raw.birds || typeof raw.birds !== 'object') return null; const birds = {}, seen = new Set();
  for (const c of CLUB_IDS) { const L = (Array.isArray(raw.birds[c]) ? raw.birds[c] : []).slice(0, ROSTER.max).map(cleanBird).filter((p) => p && !seen.has(p.name) && seen.add(p.name)); if (L.length) birds[c] = L; }
  if (!Object.keys(birds).length) return null; const out = { v: 1, id: `${raw.id ?? ''}`, name: tidy(raw.name, 28) || 'My rosters', birds, looks: cleanLooks(raw.looks) }; fill(out.birds, seen); return out;
}
/** A club needs twelve birds, two for every place. The game's own birds sit at the end of a bench that is too short. */
function fill(birds, seen) {
  for (const c of Object.keys(birds)) {
    const L = birds[c], spare = [...LEAGUE[c]].sort((a, b) => a.ovr - b.ovr), count = (pos) => L.filter((p) => p.pos === pos).length, take = (ok, pos) => { const i = spare.findIndex((p) => ok(p) && !seen.has(p.name)); if (i < 0) return false; const p = spare.splice(i, 1)[0], low = Math.min(...L.map((q) => q.ovr)); seen.add(p.name); L.push({ ...p, bump: {}, tend: null, ...(pos === undefined || p.pos === pos ? {} : { pos, b: USUAL[pos] }), ovr: Math.min(p.ovr, Math.max(60, low)) }); return true; };
    for (let pos = 0; pos < 5; pos++) while (count(pos) < 2 && L.length < ROSTER.max && (take((p) => p.pos === pos) || take((p) => Math.abs(p.pos - pos) === 1, pos) || take((p) => Math.abs(p.pos - pos) < 3, pos))); while (L.length < LEAST && take(() => true)); L.sort((a, b) => b.ovr - a.ovr);
  }
}

/** A table into rosters: { rosters, clubs, birds, bad: [[line, why]] }. rosters is null when there is nothing to use.
 *  A club that is called like one of ours takes its place. Any other takes the next free one, with its own name and colours; clubs that are not in the table stay as they are. */
export function readRosters(title, text) {
  const no = (line, why) => ({ rosters: null, clubs: 0, birds: 0, bad: [[line, why]] }); if (`${text ?? ''}`.length > MAX_TEXT) return no(1, 'the file is larger than 5 MB'); const T = parseDelimited(text); if (!T.length) return no(1, 'the file is empty');
  const heads = T[0].cells.map(flat), at = {}; for (const [k, L] of HEADS) { const i = heads.findIndex((h) => L.includes(h)); if (i >= 0) at[k] = i; } const first = heads.indexOf('firstname'), last = heads.indexOf('lastname'), two = at.name === undefined && first >= 0 && last >= 0;
  if (at.club === undefined || (at.name === undefined && !two)) return no(T[0].line, 'the first line has to name the columns, and Club and Name have to be among them');
  const cmHead = /cm/.test(heads[at.tall] ?? ''), kgHead = /kg/.test(heads[at.heavy] ?? ''), bad = [], groups = new Map(), seen = new Set(), cell = (r, k) => (at[k] === undefined ? '' : `${r.cells[at[k]] ?? ''}`.trim());
  for (const r of T.slice(1)) {
    const club = tidy(cell(r, 'club'), 31), name = tidy(two ? `${r.cells[first] ?? ''} ${r.cells[last] ?? ''}` : cell(r, 'name'), 22); if (!club || !name) { bad.push([r.line, club ? 'no name' : 'no club']); continue; } if (seen.has(name)) { bad.push([r.line, `${name} is in the table twice`]); continue; }
    const key = flat(club) || club, pos = spotOf(cell(r, 'pos')); if (cell(r, 'pos') && pos === null) bad.push([r.line, `"${tidy(cell(r, 'pos'), 14)}" is no position, so ${name} plays small forward`]); const g = groups.get(key) ?? { club, rows: [] }; if (!groups.has(key)) { if (groups.size >= CLUB_IDS.length) { bad.push([r.line, `no room for ${club}, the league has ${CLUB_IDS.length} clubs`]); continue; } groups.set(key, g); } for (const k of ['short', 'color', 'trim']) if (!g[k] && cell(r, k)) g[k] = cell(r, k);
    const set = {}; SK.forEach((k, i) => { const v = num(cell(r, `s:${k}`)); if (v !== null) set[i] = v; }); const raw = cell(r, 'tall'), spot = pos ?? 2; seen.add(name); g.rows.push(cleanBird({ name, pos: spot, ovr: num(cell(r, 'ovr')) ?? NaN, pot: num(cell(r, 'pot')) ?? NaN, age: num(cell(r, 'age')) ?? NaN, tall: inches(cmHead && num(raw) ? num(raw) / 2.54 : raw) ?? NaN, heavy: pounds(cell(r, 'heavy'), kgHead) ?? NaN, b: styleOf(cell(r, 'b'), spot), set }));
  }
  if (!seen.size) return { ...no(T[0].line, 'there is no flamingo in it'), ...(bad.length ? { bad } : {}) };
  const birds = {}, looks = {}, free = new Set(CLUB_IDS), G = [...groups.values()], ours = (g) => CLUB_IDS.find((c) => free.has(c) && [plainClub(c).name, plainClub(c).nick, c].some((n) => flat(n) === flat(g.club))); for (const g of G) { g.id = ours(g); if (g.id) free.delete(g.id); } for (const g of G) if (!g.id) { g.id = [...free][0]; free.delete(g.id); }
  const shorts = new Set([...free].map((c) => plainClub(c).short));
  for (const g of G) {
    const L = g.rows.sort((a, b) => b.ovr - a.ovr); if (L.length > ROSTER.max) bad.push([0, `${g.club} has ${L.length} flamingos, and only the best ${ROSTER.max} fit`]); birds[g.id] = L.slice(0, ROSTER.max); const B = plainClub(g.id), words = g.club.split(' '), nick = (words.length > 1 ? words.at(-1) : g.club).slice(0, 14), letters = g.club.toUpperCase().replace(/[^\p{L}\p{N}]/gu, ''), same = flat(g.club) === flat(B.name) || flat(g.club) === flat(B.nick);
    const short = [tidy(g.short, 3).toUpperCase(), same ? B.short : '', words.length > 2 ? words.map((w) => w[0]).join('').slice(0, 3).toUpperCase() : '', letters.slice(0, 3), ...[3, 4, 5, 6].map((i) => letters.slice(0, 2) + (letters[i] ?? '')), B.short].find((s) => s.length === 3 && !shorts.has(s)) ?? B.short; shorts.add(short);
    const look = cleanLook(g.id, { name: same ? B.name : g.club, nick: same ? B.nick : nick, short, color: hex(g.color), trim: hex(g.trim) }); if (!same || g.color || g.trim || g.short) looks[g.id] = look;
  }
  const rosters = cleanRosters({ v: 1, name: `${title ?? ''}`.replace(/\.[a-z]{2,4}$/i, '').replace(/[_-]+/g, ' '), birds, looks }); return { rosters, clubs: G.length, birds: seen.size, bad };
}
export const hex = (v) => { const t = `${v ?? ''}`.trim(); return /^[0-9a-f]{6}$/i.test(t) ? `#${t}` : t; };

export const quote = (v) => (/[",\n]/.test(`${v}`) ? `"${`${v}`.replace(/"/g, '""')}"` : `${v}`), feet = (n) => `${Math.floor(n / 12)}'${n % 12}`, HEAD = Object.values(COLS).map((L) => L[0]);
const lineOf = (C, p, r) => [C.name, C.short, C.color, C.trim, p.name, SPOTS[p.pos], p.ovr, p.pot ?? '', p.age, feet(p.tall), p.heavy, BUILDS[p.b]?.[0] ?? '', ...SK.map((_, i) => r?.[i] ?? '')], table = (L) => [HEAD, ...L].map((r) => r.map(quote).join(',')).join('\r\n') + '\r\n';
/** The game's own league or a file, as a table to change in a spreadsheet. The skills stay empty: the game works them out from the rating and the style. */
export const tableOf = (R = null) => table(CLUB_IDS.flatMap((c) => (R?.birds[c] ?? LEAGUE[c]).map((p) => lineOf(R?.looks[c] ?? plainClub(c), p, p.set))));
/** A season as it is now, with every skill, so what somebody has edited by hand can start the next one. Players' own birds and clubs they built stay out. */
export const tableOfSeason = (S) => table(CLUB_IDS.filter((c) => S.clubs[c]).flatMap((c) => S.clubs[c].roster.map((id) => S.birds[id]).filter((p) => p.me === undefined).map((p) => { const [tall, heavy] = p.big ?? bodyOf(p.pos); return lineOf(CLUBS[c], { ...p, ovr: overall(p), tall, heavy }, p.r); })));

// ---------- the files on this computer that are open now, so that every menu can name them at once
const SHELF = new Map();
export const shelve = (R) => { SHELF.set(R.id, R); return R; }, unshelve = (id) => SHELF.delete(id), rosterList = () => [...SHELF.values()].sort((a, b) => a.name.localeCompare(b.name)), rostersOf = (id) => SHELF.get(id) ?? null;
/** Where they come from, in one line for the lists. */
export const OWN_TABLES = 'To play with names of your own, bring in a table: Rosters of your own, on the card of Flamingsketball.';
/** What can be chosen wherever a league starts. */
export const rosterRows = () => [['', 'The game\'s own league', 'Thirty-two clubs, every flamingo invented'], ...rosterList().map((R) => [R.id, R.name, about(R)])];
export const about = (R) => { const n = Object.keys(R.birds).length; return `Your own file. ${n === CLUB_IDS.length ? 'All' : n} club${n === 1 ? '' : 's'}${n === CLUB_IDS.length ? '' : ', the others stay as they are'}`; };
/** A club's name and colours and its birds, in the game's own league or in a file. */
export const clubIn = (id, c) => rostersOf(id)?.looks[c] ?? plainClub(c), birdsIn = (id, c) => rostersOf(id)?.birds[c] ?? LEAGUE[c];
