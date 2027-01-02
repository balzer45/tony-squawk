// Schools of your own for Flootball, as a table anybody can write in a spreadsheet: one school a line. The game itself only ships made up ones (flootTeams.js). No screen; the basketball one is rosterFile.js.
import { clamp } from '../core/math.js';
import { parseDelimited } from './customPack.js';
import { LEAGUES, TEAMS, TEAM_IDS, schoolOf } from './flootTeams.js';
import { flat, hex, num, quote, tidy, MAX_TEXT } from './rosterFile.js';

export const SCHOOLS_NAME = 'flootball-schools.csv', MOST = 200, CONF = 'On their own';
/** The columns, and the other words people use for them. Only School has to be there. */
const COLS = { place: ['School', 'team', 'college', 'university', 'name', 'club'], nick: ['Nickname', 'nick', 'mascot'], conf: ['Conference', 'conf', 'league', 'division'], short: ['Short', 'abbreviation', 'abbr', 'code'], color: ['Color', 'colour', 'maincolor', 'primarycolor'], ovr: ['Overall', 'ovr', 'rating'], off: ['Offense', 'off', 'offence', 'attack'], def: ['Defense', 'def', 'defence'] };
const HEADS = Object.entries(COLS).map(([k, L]) => [k, L.map(flat)]), rate = (v, d) => (Number.isFinite(v) ? clamp(Math.round(v), 50, 99) : d);
const clean = (q, i) => schoolOf(`s${i}`, q);
/** Schools read back from a file on this computer, or null. Nothing in it is trusted. */
export function cleanSchools(raw) { if (raw?.v !== 1 || !Array.isArray(raw.teams)) return null; const seen = new Set(), teams = raw.teams.slice(0, MOST).map(clean).filter((t) => t && !seen.has(t.name) && seen.add(t.name)); return teams.length < 2 ? null : { v: 1, id: `${raw.id ?? ''}`, name: tidy(raw.name, 28) || 'My schools', teams }; }

/** A table into schools: { got, text, bad: [[line, why]] }. got is null when there is nothing to use. */
export function readSchools(title, text) {
  const no = (line, why) => ({ got: null, text: '', bad: [[line, why]] }); if (`${text ?? ''}`.length > MAX_TEXT) return no(1, 'the file is larger than 5 MB'); const T = parseDelimited(text); if (!T.length) return no(1, 'the file is empty');
  const heads = T[0].cells.map(flat), at = {}; for (const [k, L] of HEADS) { const i = heads.findIndex((h) => L.includes(h)); if (i >= 0) at[k] = i; } if (at.place === undefined) return no(T[0].line, 'the first line has to name the columns, and School has to be among them');
  const cell = (r, k) => (at[k] === undefined ? '' : `${r.cells[at[k]] ?? ''}`.trim()), bad = [], seen = new Set(), teams = [], shorts = new Set();
  for (const r of T.slice(1)) {
    const place = tidy(cell(r, 'place'), 18), nick = tidy(cell(r, 'nick'), 16), key = `${place} ${nick}`; if (!place) { bad.push([r.line, 'no school']); continue; } if (seen.has(key)) { bad.push([r.line, `${key.trim()} is in the table twice`]); continue; } if (teams.length >= MOST) { bad.push([r.line, `only the first ${MOST} schools fit`]); break; } seen.add(key);
    const big = place.toUpperCase().replace(/[^\p{L}\p{N}]/gu, ''), words = place.split(' '), short = [tidy(cell(r, 'short'), 4).toUpperCase(), words.length > 2 ? words.map((w) => w[0]).join('').slice(0, 3).toUpperCase() : '', big.slice(0, 3), ...[3, 4, 5, 6].map((i) => big.slice(0, 2) + (big[i] ?? ''))].find((s) => s.length > 1 && !shorts.has(s)) ?? big.slice(0, 3); shorts.add(short);
    const off = num(cell(r, 'off')), def = num(cell(r, 'def')), ovr = num(cell(r, 'ovr')) ?? (off !== null && def !== null ? (off + def) / 2 : off ?? def ?? 80); teams.push({ place, nick, conf: tidy(cell(r, 'conf'), 28), short, color: hex(cell(r, 'color')) || TEAMS[TEAM_IDS[teams.length % TEAM_IDS.length]].rawColor, ovr: rate(ovr, 80), off: rate(off ?? ovr, 80), def: rate(def ?? ovr, 80) });
  }
  if (teams.length < 2) return { ...no(T[0].line, 'a game needs at least two schools'), ...(bad.length ? { bad: [...bad, [T[0].line, 'a game needs at least two schools']] } : {}) };
  const got = cleanSchools({ v: 1, name: `${title ?? ''}`.replace(/\.[a-z]{2,4}$/i, '').replace(/[_-]+/g, ' '), teams }); return { got, text: `${got.teams.length} schools. Flootball uses them from now on.`, bad };
}
/** The game's own schools, as a table to change in a spreadsheet. */
export const tableOfSchools = () => [Object.values(COLS).map((L) => L[0]), ...TEAM_IDS.map((id) => TEAMS[id]).map((t) => [t.place, t.nick, LEAGUES[t.conf], t.short, t.rawColor, t.ovr, t.off, t.def])].map((r) => r.map(quote).join(',')).join('\r\n') + '\r\n';

// ---------- the files on this computer that are open now
const SHELF = new Map();
export const shelveSchools = (R) => { SHELF.set(R.id, R); return R; }, unshelveSchools = (id) => SHELF.delete(id), schoolList = () => [...SHELF.values()].sort((a, b) => a.name.localeCompare(b.name)), schoolsOf = (id) => SHELF.get(id) ?? null, aboutSchools = (R) => `Your own file. ${R.teams.length} schools`;
export const schoolRows = () => [['', 'The game\'s own schools', `${TEAM_IDS.length} schools, all of them invented`], ...schoolList().map((R) => [R.id, R.name, aboutSchools(R)])];
/** Every school there is to pick from, and the one that is meant. Whatever is not there any more becomes one that is. */
export const schoolsIn = (pack) => schoolsOf(pack)?.teams ?? TEAM_IDS.map((id) => TEAMS[id]);
export function pairIn(pack, home, away, usual) { const L = schoolsIn(pack), find = (id) => L.find((t) => t.id === id), a = find(home) ?? find(usual[0]) ?? L[0]; let b = find(away) ?? find(usual[1]) ?? L[1]; if (a === b) b = L[(L.indexOf(a) + 1) % L.length]; return [a, b]; }
