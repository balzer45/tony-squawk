// Turns the checked question lists into src/party/quizBank.js. Each row: clue | answer | three wrong ones | the page that proves it | the words on that page.
// node tools/quiz.mjs <folder with the lists>
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
const D = process.argv[2], out = []; let c = null;
for (const f of readdirSync(D).filter((n) => /^[a-z]\.txt$/.test(n)).sort()) for (const l of readFileSync(`${D}/${f}`, 'utf8').split('\n')) {
  if (!l.trim()) continue; if (l.startsWith('## ')) { const [name, group] = l.slice(3).split(' | '); out.push((c = [name, group, []])); continue; }
  const [q, a, w, p] = l.split(' | '); c[2].push([q, a, w.split(';'), p]);
}
const bad = out.filter((x) => x[2].length !== 5); if (bad.length) throw new Error(`not five clues: ${bad.map((x) => x[0]).join(', ')}`);
writeFileSync(new URL('../src/party/quizBank.js', import.meta.url), `// Every clue of Flamingenius, easy to hard: [category, group, [[clue, answer, [three wrong ones], the Wikipedia page it was checked against]]].\n// Made by tools/quiz.mjs. Correct a fact here only after checking it against a source.\nexport const BANK = [\n${out.map((x) => `  ${JSON.stringify([x[0], x[1]]).slice(0, -1)}, [\n${x[2].map((r) => `    ${JSON.stringify(r)},`).join('\n')}\n  ]],`).join('\n')}\n];\n`);
console.log(out.length, 'categories', out.reduce((n, x) => n + x[2].length, 0), 'clues');
