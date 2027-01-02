// The screen for rosters of your own: bring in a table, save ours as one to start from, throw one away. What a table may hold is in rosterFile.js.
import { fileName } from '../game/courtFiles.js';
import { createPackIO } from './packIO.js';
import { TEMPLATE_NAME, MOST_FILES, about, cleanRosters, readRosters, rosterList, rostersOf, shelve, tableOf, unshelve } from './rosterFile.js';

/** The kind of file they are kept as, next to the seasons and careers. */
const KIND = 'roster-season';
/** The same name always lands in the same file, so a better version of a table takes the place of the old one. */
const idOf = (name) => { let n = 7; for (const ch of name) n = (n * 31 + ch.codePointAt(0)) >>> 0; return fileName('roster', name, n.toString(36)); };
/** Hands a table to whoever sits here. */
export const saveTable = (text, name, toast) => createPackIO({ toast }).saveText(text, name);

/** k: { show, files, btn, item, esc, toast, back(), chosen(id): rosters just brought in, gone(id) } */
export function createRosterFiles(k) {
  const { btn, item, esc } = k, io = createPackIO({ onImport: (name, text) => take(name, text), toast: k.toast }); let sure = '', word = null;
  const card = (html, on, id) => k.show(() => [`<section class="card mid tall">${html()}</section>`, on], id);
  const ready = (async () => { try { for (const f of await k.files.list(KIND)) { const R = cleanRosters(await k.files.load(f.id)); if (R) shelve({ ...R, id: f.id }); } } catch { /* none, then */ } })();

  function take(name, text) {
    const { rosters: R, clubs, birds, bad } = readRosters(name, text); if (!R) { word = { title: 'That did not work', lines: [`Line ${bad[0][0]}: ${bad[0][1]}.`] }; return open(); } const id = idOf(R.name), old = !!rostersOf(id); if (!old && rosterList().length >= MOST_FILES) { word = { title: 'That did not work', lines: [`There is room for ${MOST_FILES} files. Delete one first.`] }; return open(); }
    shelve({ ...R, id }); const ok = k.files.write(id, KIND, R.name, about(R), { ...R, id }); k.chosen(id);
    word = { title: `${R.name} ${old ? 'is up to date' : 'is ready'}`, lines: [`${birds} flamingo${birds === 1 ? '' : 's'} for ${clubs} club${clubs === 1 ? '' : 's'}. Quick play uses them from now on, and a new season or career can too, under Rosters.`, ...(ok ? [] : ['It could not be saved. Browser storage is full or blocked, so it is only here until you close the game.']), ...bad.slice(0, 6).map(([n, why]) => `${n ? `Line ${n}: ` : ''}${why}.`), ...(bad.length > 6 ? [`And ${bad.length - 6} more like that.`] : [])] }; open();
  }
  function open() {
    const L = rosterList(); card(() => `<h2>Rosters of your own</h2>${word ? `<p class="good">${esc(word.title)}</p>${word.lines.map((t) => `<p>${esc(t)}</p>`).join('')}` : '<p>Play with any names you like. Write them in a spreadsheet, one flamingo a line, save it as CSV and bring it in here.</p>'}<div class="stack">${btn('Bring in a table', 'pick', undefined, 'main')}${btn('Save our league as a table to start from', 'ours', undefined, 'alt')}${L.map((R) => item(esc(R.name), about(R), sure === R.id ? 'Really delete?' : 'Delete', 'del', R.id)).join('')}${btn('Back', 'back')}</div><h3>What goes in the table</h3><p>Club and Name are all it needs. Position, Overall, Age, Height, Weight, Style, Color and the twelve skills are welcome, and whatever is missing is worked out. A club with one of our names takes its place, any other takes the next free one.</p><p>Your tables stay with you. The game never uploads them. On a LAN, the others in your room see the names while you play together.</p><p class="note"></p>`,
      { pick: () => { sure = ''; io.pickFile(); }, ours: () => { sure = ''; io.saveText(tableOf(), TEMPLATE_NAME); }, del: async (id) => { if (sure !== id) { sure = id; return open(); } sure = ''; word = null; unshelve(id); k.gone(id); await k.files.drop(id); open(); }, back: () => { sure = ''; word = null; k.back(); } }, 'roster-files');
  }
  return { open: () => { word = null; sure = ''; open(); }, ready };
}
