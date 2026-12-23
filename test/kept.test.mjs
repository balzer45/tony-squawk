// What a download from GitHub holds: every library file the game loads must be let through by .gitignore.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
test('the parts of the 3D library that the game loads are in the repository', () => {
  const need = new Set(['build/three.module.js', 'LICENSE', 'package.json']); for (const f of readFileSync(path.join(root, 'node_modules/three/build/three.module.js'), 'utf8').matchAll(/from ?['"]\.\/([\w.]+)['"]/g)) need.add(`build/${f[1]}`);
  for (const f of readdirSync(path.join(root, 'src'), { recursive: true }).filter((n) => n.endsWith('.js'))) for (const m of readFileSync(path.join(root, 'src', f), 'utf8').matchAll(/from 'three\/addons\/([^']+)'/g)) need.add(`examples/jsm/${m[1]}`);
  const dir = mkdtempSync(path.join(tmpdir(), 'tony-git-')); try { execFileSync('git', ['init', '-q', dir]); writeFileSync(path.join(dir, '.gitignore'), readFileSync(path.join(root, '.gitignore'))); for (const n of need) { let hidden = true; try { execFileSync('git', ['check-ignore', '-q', `node_modules/three/${n}`], { cwd: dir }); } catch { hidden = false; } assert.ok(!hidden, n); } } finally { rmSync(dir, { recursive: true, force: true }); }
});
