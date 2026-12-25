// The pages for your own trivia questions. Reading and keeping them is in ownQuiz.js.
import { NEED, asText, columnsOf, keepSets, landsOf, lengths, loadSets, read, saidOf } from './ownQuiz.js';
import { setOwn } from './quizPool.js';
const EXAMPLE = 'Our family | Who burned the pancakes? | Dad | Grandma | The dog | Nobody\nOur family | What year did we move house? | 2019\nGeography | Which river runs through Paris? | The Seine | The Rhine | The Danube | The Thames';
export function createOwn({ show, btn, item, esc, toast, storage, P, savePrefs, panel }) {
  let sets = loadSets(storage), back = () => {}, sure = -1; const cur = () => sets.find((s) => s.name === P.trivia) ?? null, ok = (s) => columnsOf(s.rows).length >= NEED / 5;
  const O = {
    get on() { return !!cur() && ok(cur()); }, get name() { return cur()?.name ?? ''; }, get lens() { return cur() ? lengths(columnsOf(cur().rows).length) : []; },
    /** Puts the chosen set where the show looks for its clues. */
    load() { if (O.on) setOwn(columnsOf(cur().rows), saidOf(cur().rows), landsOf(cur().rows)); return O.on; },
    open(then) { back = then; list(); },
  };
  const use = (name) => { P.trivia = name; savePrefs(); O.load(); };
  function list() {
    sure = -1; show(() => [`<section class="card mid tall"><h2>Your own questions</h2><p>Type or paste your own questions, or open a file with them, and Flamingenius and Mingo Kingdom play with those. Rex has swallowed his whistle, so Goldie Feathers hosts, with Biscuit beside her.</p>
      <div class="stack">${sets.map((s, i) => item(esc(s.name), `${s.rows.length} questions${ok(s) ? '' : `. It takes ${NEED} to play`}`, s.name === P.trivia && ok(s) ? 'Playing' : 'Open', 'set', i)).join('')}${btn('Add questions', 'add', undefined, sets.length ? 'alt' : 'main')}${O.on ? btn('Back to the Disney questions', 'none') : ''}${btn('Done', 'back', undefined, sets.length ? 'main' : '')}</div></section>`,
    { set: (i) => one(+i), add: () => edit(null), none: () => { use(''); list(); }, back: () => back() }], 'trivia-sets');
  }
  function one(i) {
    const s = sets[i], C = columnsOf(s.rows); show(() => [`<section class="card mid tall"><h2>${esc(s.name)}</h2><p>${s.rows.length} questions in ${C.length} column${C.length === 1 ? '' : 's'} of five: ${esc(C.map((c) => c[0]).join(', ')) || 'none yet'}.</p>${ok(s) ? '' : `<p>It takes at least ${NEED} questions to fill a board.</p>`}<div class="stack">${ok(s) ? btn('Play with these', 'use', undefined, 'main') : ''}${btn('Change the questions', 'edit', undefined, 'alt')}${btn(sure === i ? 'Press again to delete it for good' : 'Delete this set', 'drop')}${btn('Back', 'back')}</div></section>`,
    { use: () => { use(s.name); back(); }, edit: () => edit(i), drop: () => { if (sure !== i) { sure = i; return one(i); } sets.splice(i, 1); keepSets(storage, sets); if (P.trivia === s.name) use(''); list(); }, back: list }], `trivia-${i}`);
  }
  /** i: the set to change, or null for a new one. */
  function edit(i) {
    const s = i === null ? null : sets[i]; let name = s?.name ?? `My questions${sets.length ? ` ${sets.length + 1}` : ''}`, text = s ? asText(s.rows) : '', found = '';
    const field = (q) => panel.querySelector(q), keep = () => { name = field('input[data-set]')?.value ?? name; text = field('textarea')?.value ?? text; }, count = () => { const { rows, bad } = read(text); const n = rows.length; found = !text.trim() ? '' : `${n} question${n === 1 ? '' : 's'} found.${n < NEED ? ` ${NEED - n} more to fill a board.` : ''}${bad.length ? ` ${bad.length} line${bad.length > 1 ? 's' : ''} left out: ${bad.slice(0, 3).map(([no, why]) => `line ${no}, ${why.toLowerCase()}`).join('; ')}.` : ''}`; const p = field('.found'); if (p) p.textContent = found; return rows; };
    show(() => [`<section class="card mid tall"><h2>${s ? 'Change the questions' : 'Add questions'}</h2><p>One question on a line, with the parts apart like this:</p><p><b>Category | Question | Answer | wrong | wrong | wrong</b></p><p class="hint">Leave out the wrong answers and the game borrows some from your other questions. Put the easy ones first in every category. A spreadsheet saved as CSV works too.</p><details><summary>How should Goldie say it?</summary><p>Computer voices follow your punctuation. You can also put one of these in front of the words: [excited] [angry] [sad] [whisper] [dramatic] [sarcastic] [surprised] [scared] [plain]. And these are sounds: [laugh] [chuckle] [sigh] [gasp] [groan] [cough] [sniff] [shush] [clear throat]. They are heard, and never shown.</p><p>[whisper] Who ate the last shrimp? [gasp]</p></details>
      <label class="dial"><span>Name</span><input type="text" data-set maxlength="40" value="${esc(name)}" aria-label="Name of the set"></label><textarea aria-label="Your questions" spellcheck="true" rows="11" placeholder="${esc(EXAMPLE)}">${esc(text)}</textarea><p class="found" role="status" style="margin-top:10px">${esc(found)}</p><p class="note"></p>
      <div class="stack">${btn('Keep these', 'save', undefined, 'main')}${btn('Open a file', 'file', undefined, 'alt')}${btn('Back', 'back')}</div><input type="file" accept=".txt,.csv,.tsv,text/*" hidden></section>`,
    { save: () => { keep(); const rows = count(); name = name.trim() || 'My questions'; if (!rows.length) return toast('There are no questions in there yet.'); if (sets.some((q, k) => q.name === name && k !== i)) return toast('You already have a set with that name.'); const was = s?.name; if (s) sets[i] = { name, rows }; else sets.push({ name, rows }); if (!keepSets(storage, sets)) return toast('There is no room left in this browser.'); sets = loadSets(storage); if (was && P.trivia === was) use(name); one(sets.findIndex((q) => q.name === name)); },
      file: () => { const f = field('input[type=file]'); f.onchange = async () => { const q = f.files[0]; if (!q) return; if (q.size > 2e6) return toast('That file is too big.'); keep(); const t = await q.text(); text = text.trim() ? `${text.trim()}\n${t}` : t; if (/^My questions/.test(name)) name = q.name.replace(/\.\w+$/, '').slice(0, 40); const T = field('textarea'), N = field('input[data-set]'); if (T) T.value = text; if (N) N.value = name; count(); }; f.click(); }, back: () => (s ? one(i) : list()) }], 'trivia-edit');
    const T = field('textarea'); if (T) T.oninput = () => { keep(); count(); }; count();
  }
  O.load(); return O;
}
