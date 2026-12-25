// Reads trivia questions out of plain text or a spreadsheet, for tools/trivia.mjs.
//   One question on a line: Category | Question | Answer | wrong | wrong | wrong. The wrong ones may be left out, and so may the category. Tabs, semicolons and commas work as well.
/** What may stand in brackets: a tone for the voice. */
const TAGS = 'plain excited angry sad whisper sarcastic surprised scared dramatic laugh chuckle sigh gasp groan cough sniff shush'.split(' ').concat('clear throat');
const MOST = 3000;
const TAG = /\[([a-z ]{3,16})\]/gi, knows = (k) => TAGS.includes(k.toLowerCase());
/** The words without the directions for the voice. */
export const bare = (t) => t.replace(TAG, ' ').replace(/\s+/g, ' ').trim();
/** Like clean, but [excited] and its friends stay in. */
const spoken = (t, n) => { const tags = [], s = String(t ?? '').replace(TAG, (m, k) => (knows(k) ? `\u0001${tags.push(`[${k.toLowerCase()}]`) - 1}\u0002` : ' ')); return s.replace(/[\u0003-\u001f\u0000<>[\]{}|]/g, ' ').replace(/\u0001(\d+)\u0002/g, (_, i) => tags[i]).replace(/\s+/g, ' ').trim().slice(0, n); };
const clean = (t, n) => String(t ?? '').replace(/[\u0000-\u001f<>[\]{}|]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
/** One line of a spreadsheet: a separator inside quotes does not count. */
export function split(line, sep) { const out = []; let t = '', q = false; for (let i = 0; i < line.length; i++) { const c = line[i]; if (c === '"') { if (q && line[i + 1] === '"') { t += '"'; i++; } else if (q || !t.trim()) q = !q; else t += c; } else if (c === sep && !q) { out.push(t); t = ''; } else t += c; } out.push(t); return out.map((x) => x.trim()); }
/** Which sign keeps the parts apart: the first one that nearly every line has. */
const sepOf = (L) => ['|', '\t', ';', ','].find((s) => L.filter((l) => split(l, s).length >= 2).length >= L.length * 0.7) ?? '|';
const HEAD = /^(category|subject|topic|question|clue|kategorie|frage)$/i;
/** Returns { rows: [{ cat, q, a, wrong }], bad: [[line number, why]] }. */
export function read(text) {
  const lines = String(text ?? '').replace(/^\uFEFF/, '').split(/\r\n?|\n/).map((t, i) => [i + 1, t.trim()]).filter(([, t]) => t && !/^(#|\/\/)/.test(t)), sep = sepOf(lines.map((l) => l[1])), rows = [], bad = [], seen = new Set();
  for (const [no, t] of lines) {
    const p = split(t, sep); while (p.length && !p.at(-1)) p.pop(); if (HEAD.test(p[0] ?? '')) continue; if (p.length < 2) { bad.push([no, 'There is no answer on this line']); continue; }
    const two = p.length === 2 || (/\?$/.test(p[0]) && !/\?$/.test(p[1])), [cat, q, a, ...wrong] = two ? ['', ...p] : p, row = { cat: clean(cat, 34) || 'Your questions', q: spoken(q, 260), a: clean(a, 70) }; row.wrong = [...new Set(wrong.map((w) => clean(w, 70)).filter((w) => w && w.toLowerCase() !== row.a.toLowerCase()))].slice(0, 3);
    if (!bare(row.q) || !row.a) { bad.push([no, 'The question or the answer is empty']); continue; } const key = bare(row.q).toLowerCase(); if (seen.has(key)) { bad.push([no, 'This question is in there twice']); continue; } if (rows.length >= MOST) { bad.push([no, `${MOST} questions are the most a set can hold`]); break; } seen.add(key); rows.push(row);
  }
  return { rows, bad };
}
const NUM = /^[^\d]{0,3}-?\d[\d.,]*$/;
/** Wrong answers for a question that has too few: other answers from its category that look alike, then from anywhere. */
function fakes(row, rows) {
  const have = [...row.wrong], used = new Set([row.a, ...have].map((t) => t.toLowerCase())), like = (r) => (NUM.test(r.a) === NUM.test(row.a) ? 0 : 4) + (r.cat === row.cat ? 0 : 2) + Math.min(1, Math.abs(r.a.length - row.a.length) / 40);
  for (const r of rows.filter((r) => r !== row).map((r) => [like(r), r]).sort((a, b) => a[0] - b[0]).map((x) => x[1])) { if (have.length >= 3) break; const k = r.a.toLowerCase(); if (!used.has(k)) { used.add(k); have.push(r.a); } }
  for (const t of ['None of these', 'Nobody knows', 'All of them']) if (have.length < 3) have.push(t); return have;
}
/** Columns of five for the board, as quizPool has them: [name, group, five clues, how hard]. The order inside a category stays, so put the easy ones first. What is left over is mixed together. */
export function columnsOf(rows) {
  const by = new Map(), out = [], rest = []; for (const r of rows) (by.get(r.cat) ?? by.set(r.cat, []).get(r.cat)).push(r); const col = (name, L) => out.push([name, name, L.map((r) => [bare(r.q), r.a, fakes(r, rows)]), 0]);
  for (const [name, L] of by) { const n = Math.floor(L.length / 5); for (let i = 0; i < n; i++) col(n > 1 ? `${name} ${i + 1}` : name, Array.from({ length: 5 }, (_, k) => L[i + k * n])); rest.push(...L.slice(n * 5)); }
  for (let i = 0; i + 5 <= rest.length; i += 5) col(rest.length < 10 ? 'Odds and ends' : `Odds and ends ${i / 5 + 1}`, rest.slice(i, i + 5)); return out;
}
