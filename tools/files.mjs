// Writes data/files.txt: every file of this version with its size and fingerprint, so an update only downloads what changed (update.mjs). Run it in the git folder after `git add -A`, right before the commit.
//   node tools/files.mjs           writes the list      node tools/files.mjs --check   says whether it fits what git has
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { LIST, allowed, versionOf } from '../update.mjs';
const root = fileURLToPath(new URL('..', import.meta.url)), git = (args, input) => execFileSync('git', args, { cwd: root, input, maxBuffer: 1e9 }).toString('utf8');
const rows = git(['ls-files', '-s', '-z']).split('\0').filter(Boolean).map((l) => /^(\d+) ([0-9a-f]{40}) 0\t(.*)$/s.exec(l)).filter((m) => m && m[1].startsWith('100') && m[3] !== LIST && allowed(m[3]) && !m[3].includes('\n'));
const sizes = git(['cat-file', '--batch-check=%(objectsize)'], rows.map((m) => m[2]).join('\n') + '\n').split('\n'), text = `# ${versionOf(root)}\n${rows.map((m, i) => `${m[2].slice(0, 20)} ${sizes[i]} ${m[1] === '100755' ? 'x' : '-'} ${m[3]}\n`).join('')}`;
if (process.argv.includes('--check')) { const ok = readFileSync(root + LIST, 'utf8') === text; console.log(ok ? `list fits: ${rows.length} files` : 'the list is out of date'); process.exit(ok ? 0 : 1); } writeFileSync(root + LIST, text); console.log(`${rows.length} files listed`);
