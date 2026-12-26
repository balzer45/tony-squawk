// The calendar of the game, by the clock of this computer: Christmas dress from Christmas Eve up to and including New Year's Day, Halloween dress in the last two weeks of October, and what the seasonal shop has in stock.
//   Only what is drawn and sold changes, never the rules, so every computer in a LAN game may decide for itself. In the address, ?season=xmas, ?season=spook or ?season=off overrules the dress, and ?day=07-04 the date.
let forced = null, fixed = null;
try { const q = new URLSearchParams(globalThis.location?.search ?? ''), s = q.get('season'), d = /^(\d\d)-(\d\d)$/.exec(q.get('day') ?? ''); if (s === 'xmas') forced = true; else if (s === 'spook') forced = 'spook'; else if (s === 'off') forced = false; if (d) fixed = new Date(new Date().getFullYear(), d[1] - 1, +d[2], 12); } catch { /* no address */ }
export const today = () => fixed ?? new Date();
/** A Date to pretend it is that day, null for the real one. */
export const setDay = (d) => { fixed = d; };
/** Is this day between December 24 and January 1? */
export const festive = (d = today()) => (d.getMonth() === 11 && d.getDate() >= 24) || (d.getMonth() === 0 && d.getDate() === 1);
export const yule = () => (forced === null ? festive() : forced === true);
/** October 18 to 31. */
export const haunted = (d = today()) => d.getMonth() === 9 && d.getDate() >= 18;
export const spook = () => (forced === null ? haunted() : forced === 'spook');
/** true (Christmas), 'spook' or false whatever the date, null to go by the date again. */
export const setSeason = (v) => { forced = v; };

const day = (y, m, d) => new Date(y, m - 1, d), DAY = 864e5, plus = (a, n) => day(a.getFullYear(), a.getMonth() + 1, a.getDate() + n);
/** Easter Sunday of a year (the usual reckoning). */
export function easter(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, h = (19 * a + b - Math.floor(b / 4) - Math.floor((b - Math.floor((b + 8) / 25) + 1) / 3) + 15) % 30, l = (32 + 2 * (b % 4) + 2 * Math.floor(c / 4) - h - (c % 4)) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), n = h + l - 7 * m + 114; return day(y, Math.floor(n / 31), (n % 31) + 1); }
/** The fourth Thursday of November. */
export const thanksgiving = (y) => day(y, 11, 22 + ((11 - day(y, 11, 1).getDay()) % 7));
/** Lunar New Year, by the calendar the computer knows; without one, about when it usually is. */
export function lunarNewYear(y) { try { const f = new Intl.DateTimeFormat('en-u-ca-chinese', { month: 'numeric', day: 'numeric' }); for (let i = 0; i < 32; i++) { const d = day(y, 1, 20 + i); d.setHours(12); const p = Object.fromEntries(f.formatToParts(d).map((q) => [q.type, q.value])); if (p.month === '1' && p.day === '1') return day(d.getFullYear(), d.getMonth() + 1, d.getDate()); } } catch { /* no such calendar */ } return day(y, 2, 5); }
/** Everything the seasonal shop knows: when it comes, the last day it is there, and what it is called. */
export const HOLIDAYS = [
  { id: 'newyear', name: 'New Year', span: (y) => [day(y - 1, 12, 28), day(y, 1, 4)] },
  { id: 'lunar', name: 'Lunar New Year', span: (y) => { const d = lunarNewYear(y); return [plus(d, -4), plus(d, 14)]; } },
  { id: 'valentine', name: 'Valentine\'s Day', span: (y) => [day(y, 2, 5), day(y, 2, 15)] },
  { id: 'patrick', name: 'St. Patrick\'s Day', span: (y) => [day(y, 3, 9), day(y, 3, 18)] },
  { id: 'easter', name: 'Easter', span: (y) => { const d = easter(y); return [plus(d, -10), plus(d, 2)]; } },
  { id: 'fourth', name: 'The Fourth of July', span: (y) => [day(y, 6, 27), day(y, 7, 7)] },
  { id: 'halloween', name: 'Halloween', span: (y) => [day(y, 10, 15), day(y, 11, 1)] },
  { id: 'thanks', name: 'Thanksgiving', span: (y) => { const d = thanksgiving(y); return [plus(d, -9), plus(d, 3)]; } },
];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'], SEASONS = [['winter', 'Winter', 12], ['spring', 'Spring', 3], ['summer', 'Summer', 6], ['autumn', 'Autumn', 9]];
const flat = (d) => day(d.getFullYear(), d.getMonth() + 1, d.getDate());
const seasonOf = (d) => { const m = d.getMonth() + 1, y = d.getFullYear(), [id, name, from] = SEASONS[Math.floor((m % 12) / 3)], start = day(m < 3 ? y - 1 : y, from, 1); return { id, name, from: start, to: plus(day(start.getFullYear(), start.getMonth() + 4, 1), -1) }; };
const monthOf = (d) => ({ id: `m${d.getMonth() + 1}`, name: MONTHS[d.getMonth()], from: day(d.getFullYear(), d.getMonth() + 1, 1), to: plus(day(d.getFullYear(), d.getMonth() + 2, 1), -1) });
/** What is in stock on a day: holidays, then the piece of the month, then the season. [{ id, name, from, to }] */
export function onNow(d = today()) { const t = flat(d), y = t.getFullYear(), H = [y, y + 1].flatMap((n) => HOLIDAYS.map((h) => { const [from, to] = h.span(n); return { id: h.id, name: h.name, from, to }; })).filter((h) => t >= h.from && t <= h.to); return [...H, monthOf(t), seasonOf(t)]; }
export const inSeason = (id, d) => onNow(d).some((o) => o.id === id);
/** Days left, today included. */
export const daysLeft = (o, d = today()) => Math.round((flat(o.to) - flat(d)) / DAY) + 1;
/** What comes next: { id, name, from }. */
export function nextUp(d = today()) { const t = flat(d), y = t.getFullYear(), next = day(y, t.getMonth() + 2, 1), L = [y, y + 1, y + 2].flatMap((n) => HOLIDAYS.map((h) => ({ id: h.id, name: h.name, from: h.span(n)[0] }))).filter((h) => h.from > t).sort((a, b) => a.from - b.from); return [L[0], { id: `m${next.getMonth() + 1}`, name: MONTHS[next.getMonth()], from: next }].sort((a, b) => a.from - b.from)[0]; }
export const dateText = (d) => `${MONTHS[d.getMonth()]} ${d.getDate()}`;
