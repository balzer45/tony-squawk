// Adds trivia questions from a file to the game: Category | Question | Answer | wrong | wrong | wrong, one on a line, easy ones first in every category.
// node tools/trivia.mjs <file>             only says what would happen
// node tools/trivia.mjs <file> release     adds them, raises the last number of the version, runs the nearest tests, and publishes. For whoever may push to the repository.
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { columnsOf, bare, read } from './questions.mjs';
/** Which shelf a subject stands on (see KIN and WHERE in quizPool.js): by its name first, then by what its questions are about. */
const SHELF = [['world', /walt disney world|epcot|magic kingdom|animal kingdom|hollywood studios|tokyo|paris|shanghai|hong kong|florida/i], ['anaheim', /california adventure|downtown disney|disneyland hotel|cars land/i], ['pixar', /pixar|toy story|nemo|incredibles|monsters,? inc|ratatouille|wall-e|inside out|coco\b|brave\b/i], ['park', /disneyland|\bparks?\b|\brides?\b|attraction|land\b|mountain|mansion|parade|imagineer/i], ['music', /song|music|sing|lyric|sherman|menken/i], ['live', /live.action|poppins|pirates of the caribbean|marvel|star wars|jungle cruise movie/i], ['people', /\bwalt\b|people|voice|animator|artist|history|company|character|villain|sidekick/i]];
export const shelfOf = (name, qs) => { for (const [k, re] of SHELF) if (re.test(name)) return k; const n = SHELF.map(([k, re]) => [qs.filter((q) => re.test(q)).length, k]).sort((a, b) => b[0] - a[0])[0]; return n[0] >= 3 ? n[1] : 'film'; };
const key = (q) => bare(q).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
/** What a file adds to what is there: { list: new subjects of five, twice, left, bad }. */
export function add(text, have) {
  const { rows, bad } = read(text), old = new Set(have.flatMap((c) => c[2].map((x) => key(x[0])))), names = new Set(have.map((c) => c[0])), fresh = rows.filter((r) => !old.has(key(r.q))), list = [];
  for (const [name, , five] of columnsOf(fresh)) { let n = name, i = 2; while (names.has(n)) n = `${name}, part ${i++}`; names.add(n); list.push([n, shelfOf(name, five.map((x) => x[0])), five]); }
  return { list, twice: rows.length - fresh.length, left: fresh.length - list.length * 5, bad };
}
export const next = (v) => v.replace(/\d+$/, (n) => +n + 1);
const row = (c) => `  [${JSON.stringify(c[0])}, ${JSON.stringify(c[1])}, [\n${c[2].map((x) => `    ${JSON.stringify(x)},`).join('\n')}\n  ]],`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const HOME = fileURLToPath(new URL('..', import.meta.url)), [, , file, go] = process.argv, sh = (c, ...a) => execFileSync(c, a, { cwd: HOME, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim(), stop = (m) => { console.log(m); process.exit(1); };
  if (!file) stop('Which file?'); const [{ BANK }, { DEEP }, { TOUGH }, { NEW }, { MORE }, { HARDER }] = await Promise.all(['quizBank', 'quizDeep', 'quizTough', 'quizNew', 'quizMore', 'quizHarder'].map((n) => import(`../src/party/${n}.js`))), r = add(readFileSync(file, 'utf8'), [...BANK, ...DEEP, ...TOUGH, ...NEW, ...MORE, ...HARDER]), n = r.list.length * 5;
  console.log(`${n} new questions in ${r.list.length} subjects${r.list.length ? `:\n  ${r.list.map((c) => c[0]).join('\n  ')}` : ''}`); if (r.twice) console.log(`${r.twice} are in the game already.`); if (r.left) console.log(`${r.left} are left over: a subject takes five.`); if (r.bad.length) console.log(`${r.bad.length} lines could not be read: ${r.bad.slice(0, 5).map(([no, why]) => `line ${no}, ${why.toLowerCase()}`).join('; ')}`);
  if (!n) stop('Nothing to add.'); if (go !== 'release') process.exit(0);
  if (sh('git', 'status', '--porcelain')) stop('The game folder has changes that are not published yet, so nothing was done.'); if (sh('git', 'branch', '--show-current') !== 'main') stop('The game folder is not on main, so nothing was done.'); sh('git', 'fetch', '-q', 'origin', 'main'); if (sh('git', 'rev-parse', 'HEAD') !== sh('git', 'rev-parse', 'origin/main')) stop('GitHub and this folder are not at the same version, so nothing was done.');
  const FILES = ['src/party/quizNew.js', 'data/version.json', 'package.json', 'package-lock.json'], at = (f) => `${HOME}/${f}`, was = JSON.parse(readFileSync(at('data/version.json'), 'utf8')).version, now = next(was); let pushed = false, base = sh('git', 'rev-parse', 'HEAD');
  try {
    const src = readFileSync(at(FILES[0]), 'utf8'), end = src.lastIndexOf('];'); writeFileSync(at(FILES[0]), `${src.slice(0, end)}${r.list.map(row).join('\n')}\n];\n`);
    for (const f of FILES.slice(1)) writeFileSync(at(f), readFileSync(at(f), 'utf8').replaceAll(`"version": "${was}"`, `"version": "${now}"`));
    console.log('Testing...'); try { sh(process.execPath, '--test', '--test-force-exit', 'test/quiz.test.mjs', 'test/speech.test.mjs', 'test/update.test.mjs'); } catch (e) { throw new Error(`a test failed:\n${`${e.stdout}`.split('\n').filter((l) => /^\s*not ok|error:/.test(l)).slice(0, 6).join('\n')}`); }
    sh('git', 'commit', '-q', '-m', `${now}: ${n} new trivia questions`, '--', ...FILES); sh('git', 'push', '-q', 'origin', 'main'); pushed = true; console.log(`Published ${now}. Everybody gets it the next time they start the game.`);
  } catch (e) { if (!pushed) { sh('git', 'reset', '-q', '--soft', base); sh('git', 'restore', '--staged', '--worktree', '--', ...FILES); } stop(`Nothing was published, and the game is as it was: ${e.message}`); }
}
