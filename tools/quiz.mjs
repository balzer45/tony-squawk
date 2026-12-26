// Turns the checked question lists into the banks of the trivia games. Each row: clue | answer | three wrong ones | the page that proves it | the words on that page.
// node tools/quiz.mjs <folder with the lists>          writes src/party/quizBank.js, the clues for everybody
// node tools/quiz.mjs <folder with the lists> tough    writes src/party/quizTough.js, the hard ones about films, songs, people and the parks elsewhere, in the same form as deep
// node tools/quiz.mjs <folder with the lists> harder   writes src/party/quizHarder.js, more hard ones about everything, in the same form as deep
// node tools/quiz.mjs <folder with the lists> more     writes src/party/quizMore.js, more clues for everybody
// node tools/quiz.mjs <folder with the lists> deep     writes src/party/quizDeep.js, the hard ones about the parks. There a page is y:name (yesterland.com) or w:Title (Wikipedia), and a third part of the heading names the easy category it can share a column with
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
const [, , D, KIND] = process.argv, tough = KIND === 'tough', harder = KIND === 'harder', more = KIND === 'more', deep = KIND === 'deep' || tough || harder, out = []; let c = null;
const title = (p) => { if (p[1] !== ':') return p; const n = p.slice(2); if (p[0] === 'y') return `yesterland.com/${n}.html`; const f = `${D}/../web/w/${n}.json`; let t; try { t = JSON.parse(readFileSync(f, 'utf8')).query.pages[0].title; } catch { /* no copy of the page here */ } return t ?? n.replaceAll('_', ' '); };
for (const f of readdirSync(D).filter((n) => /^[a-z]\.txt$/.test(n)).sort()) for (const l of readFileSync(`${D}/${f}`, 'utf8').split('\n')) {
  if (!l.trim()) continue; if (l.startsWith('## ')) { const [name, group, of] = l.slice(3).split(' | '); out.push((c = [name.trim(), group.trim(), [], of?.trim()])); continue; }
  const [q, a, w, p] = l.split(' | '); c[2].push([q.trim(), a.trim(), w.split(';').map((t) => t.trim()), title(p.trim())]);
}
const bad = out.filter((x) => x[2].length !== 5); if (bad.length) throw new Error(`not five clues: ${bad.map((x) => x[0]).join(', ')}`);
const NOTE = more ? 'More clues for everybody, easy to hard, in the same form as quizBank.js.' : deep ? `The hard clues, ${harder ? 'a second helping about films, people and every park' : tough ? 'about films, songs, people and the parks elsewhere' : 'all about the parks'}, each five from hard to hardest: [category, group, [[clue, answer, [three wrong ones], the page it was checked against]], the easy category it can share a column with].` : 'Every clue of Flamingenius, easy to hard: [category, group, [[clue, answer, [three wrong ones], the Wikipedia page it was checked against]]].';
writeFileSync(new URL(`../src/party/${more ? 'quizMore' : harder ? 'quizHarder' : tough ? 'quizTough' : deep ? 'quizDeep' : 'quizBank'}.js`, import.meta.url), `// ${NOTE}\n// Made by tools/quiz.mjs. Correct a fact here only after checking it against a source.\nexport const ${more ? 'MORE' : harder ? 'HARDER' : tough ? 'TOUGH' : deep ? 'DEEP' : 'BANK'} = [\n${out.map((x) => `  ${JSON.stringify([x[0], x[1]]).slice(0, -1)}, [\n${x[2].map((r) => `    ${JSON.stringify(r)},`).join('\n')}\n  ]${deep && x[3] ? `, ${JSON.stringify(x[3])}` : ''}],`).join('\n')}\n];\n`);
console.log(out.length, 'categories', out.reduce((n, x) => n + x[2].length, 0), 'clues');
