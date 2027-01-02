// The screen for basketball rosters and football schools of your own: bring in a table, save ours as one to start from, throw one away. What a table may hold is in rosterFile.js and schoolFile.js.
import { fileName } from '../game/courtFiles.js';
import { createPackIO } from './packIO.js';
import { TEMPLATE_NAME, MOST_FILES, about, cleanRosters, readRosters, rosterList, rostersOf, shelve, tableOf, unshelve } from './rosterFile.js';
import { SCHOOLS_NAME, aboutSchools, cleanSchools, readSchools, schoolList, schoolsOf, shelveSchools, tableOfSchools, unshelveSchools } from './schoolFile.js';

const some = (n, one) => `${n} ${one}${n === 1 ? '' : 's'}`;
/** What can be brought in. kind: the sort of file it is kept as, next to the seasons and careers. read(name, text) gives { got, text, bad }. */
export const TABLES = {
  rosters: {
    kind: 'roster-season', pre: 'roster', screen: 'roster-files', title: 'Rosters of your own', intro: 'Play with any names you like. Write them in a spreadsheet, one flamingo a line, save it as CSV and bring it in here.', ours: 'Save our league as a table to start from', file: TEMPLATE_NAME, table: () => tableOf(),
    read(name, text) { const { rosters: got, clubs, birds, bad } = readRosters(name, text); return { got, bad, text: `${some(birds, 'flamingo')} for ${some(clubs, 'club')}. Quick play uses them from now on, and a new season or career can too, under Rosters.` }; }, clean: cleanRosters, list: rosterList, of: rostersOf, shelve, unshelve, about,
    help: 'Club and Name are all it needs. Position, Overall, Age, Height, Weight, Style, Color and the twelve skills are welcome, and whatever is missing is worked out. A club with one of our names takes its place, any other takes the next free one.',
  },
  schools: {
    kind: 'school-season', pre: 'school', screen: 'school-files', title: 'Schools of your own', intro: 'Play with any schools you like. Write them in a spreadsheet, one school a line, save it as CSV and bring it in here.', ours: 'Save our schools as a table to start from', file: SCHOOLS_NAME, table: tableOfSchools, read: readSchools, clean: cleanSchools, list: schoolList, of: schoolsOf, shelve: shelveSchools, unshelve: unshelveSchools, about: aboutSchools,
    help: 'School is all it needs. Nickname, Conference, Short, Color, Overall, Offense and Defense are welcome, with numbers from 50 to 99. Your schools take the place of ours in a quick game. Seasons and careers keep their own.',
  },
};
/** The same name always lands in the same file, so a better version of a table takes the place of the old one. */
const idOf = (pre, name) => { let n = 7; for (const ch of name) n = (n * 31 + ch.codePointAt(0)) >>> 0; return fileName(pre, name, n.toString(36)); };
/** Hands a table to whoever sits here. */
export const saveTable = (text, name, toast) => createPackIO({ toast }).saveText(text, name);

/** k: { show, files, btn, item, esc, toast, back(), chosen(id): a table just brought in, gone(id) }. T: which of TABLES. */
export function createRosterFiles(k, T = TABLES.rosters) {
  const { btn, item, esc } = k, io = createPackIO({ onImport: (name, text) => take(name, text), toast: k.toast }); let sure = '', word = null;
  const card = (html, on, id) => k.show(() => [`<section class="card mid tall">${html()}</section>`, on], id);
  const ready = (async () => { try { for (const f of await k.files.list(T.kind)) { const R = T.clean(await k.files.load(f.id)); if (R) T.shelve({ ...R, id: f.id }); } } catch { /* none, then */ } })();

  function take(name, text) {
    const { got: R, text: what, bad } = T.read(name, text); if (!R) { word = { title: 'That did not work', lines: [`Line ${bad[0][0]}: ${bad[0][1]}.`] }; return open(); } const id = idOf(T.pre, R.name), old = !!T.of(id); if (!old && T.list().length >= MOST_FILES) { word = { title: 'That did not work', lines: [`There is room for ${MOST_FILES} files. Delete one first.`] }; return open(); }
    T.shelve({ ...R, id }); const ok = k.files.write(id, T.kind, R.name, T.about(R), { ...R, id }); k.chosen(id);
    word = { title: `${R.name} ${old ? 'is up to date' : 'is ready'}`, lines: [what, ...(ok ? [] : ['It could not be saved. Browser storage is full or blocked, so it is only here until you close the game.']), ...bad.slice(0, 6).map(([n, why]) => `${n ? `Line ${n}: ` : ''}${why}.`), ...(bad.length > 6 ? [`And ${bad.length - 6} more like that.`] : [])] }; open();
  }
  function open() {
    const L = T.list(); card(() => `<h2>${T.title}</h2>${word ? `<p class="good">${esc(word.title)}</p>${word.lines.map((t) => `<p>${esc(t)}</p>`).join('')}` : `<p>${T.intro}</p>`}<div class="stack">${btn('Bring in a table', 'pick', undefined, 'main')}${btn(T.ours, 'ours', undefined, 'alt')}${L.map((R) => item(esc(R.name), T.about(R), sure === R.id ? 'Really delete?' : 'Delete', 'del', R.id)).join('')}${btn('Back', 'back')}</div><h3>What goes in the table</h3><p>${T.help}</p><p>Your tables stay with you. The game never uploads them. On a LAN, the others in your room see the names while you play together.</p><p class="note"></p>`,
      { pick: () => { sure = ''; io.pickFile(); }, ours: () => { sure = ''; io.saveText(T.table(), T.file); }, del: async (id) => { if (sure !== id) { sure = id; return open(); } sure = ''; word = null; T.unshelve(id); k.gone(id); await k.files.drop(id); open(); }, back: () => { sure = ''; word = null; k.back(); } }, T.screen);
  }
  return { open: () => { word = null; sure = ''; open(); }, ready };
}
