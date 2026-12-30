// The page loads main.js, which loads everything else in a fixed order. Two files that need each other can work in every other test and still stop the game from starting.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { spawnSync } from 'node:child_process';

test('the game loads in the order the browser uses', async () => {
  const main = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8'), files = [...main.matchAll(/^import .*from '(\.\/[^']+)';/gm)].map((m) => m[1]); assert.ok(files.length > 20);
  globalThis.location ??= { hostname: 'localhost', host: 'localhost', protocol: 'http:', search: '' };
  for (const f of files) try { await import(new URL(`../src/${f.slice(2)}`, import.meta.url)); } catch (e) { assert.ok(!(e instanceof ReferenceError && /before initialization/.test(e.message)), `${f}: ${e.message}`); assert.ok(/document|window|navigator|localStorage|Audio/.test(e.message), `${f}: ${e.message}`); }
});

/** Only names of two words: short ones also occur in shaders and in text. */
/** Ignore shader text and other literals, but still check JavaScript in template expressions. */
function bare(s) {
  const stack = [], out = []; let raw = false;
  const js = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`|[{}]/g;
  const text = /\\[\s\S]|\$\{|`/g;
  for (let i = 0; i < s.length;) {
    const re = raw ? text : js; re.lastIndex = i; const m = re.exec(s);
    if (!raw) out.push(s.slice(i, m?.index ?? s.length));
    if (!m) break;
    const token = m[0]; i = re.lastIndex;
    if (token === '`') raw = !raw;
    else if (raw && token === '${') { stack.push(0); raw = false; }
    else if (!raw && (token === '{' || token === '}')) {
      if (stack.length && token === '}' && !stack.at(-1)) { stack.pop(); raw = true; }
      else { if (stack.length) stack[stack.length - 1] += token === '{' ? 1 : -1; out.push(token); }
    }
    out.push(' ');
  }
  return out.join('');
}
test('shader calls are text but interpolated calls are checked, including nested templates', () => {
  const code = bare('const shader = `void main(){ drawSky(); } ${buildSky({ value: `x ${sunColor()}` })}`; afterSky();');
  assert.doesNotMatch(code, /drawSky/);
  for (const name of ['buildSky', 'sunColor', 'afterSky']) assert.ok(code.includes(name + '('));
});
test('no file calls a function of the game that it forgot to import', () => {
  const root = new URL('../src/', import.meta.url), files = readdirSync(root, { recursive: true }).filter((f) => f.endsWith('.js')), text = Object.fromEntries(files.map((f) => [f, bare(readFileSync(new URL(f, root), 'utf8'))])), names = new Set(), bad = [];
  for (const s of Object.values(text)) for (const m of s.matchAll(/export (?:async )?(?:function\*?|const|let|class) (\w+)/g)) names.add(m[1]);
  for (const [f, s] of Object.entries(text)) for (const m of new Set([...s.matchAll(/(?<![.\w$])(\w+)\(/g)].map((q) => q[1]))) { if (!names.has(m) || !/[a-z][A-Z]/.test(m)) continue; const all = [...s.matchAll(new RegExp(`(?<![.\\w$])${m}(?![\\w$])`, 'g'))].map((q) => s.slice(q.index + m.length).match(/^\s*(.)/)?.[1] ?? ''); if (!all.some((c) => c !== '(') && !new RegExp(`(function\\*?|class) ${m}\\b|(?<![.\\w$])${m}\\([^()]*\\) \\{`).test(s)) bad.push(`${f}: ${m}`); }
  assert.deepEqual(bad, []);
});
test('main.js is valid as a module: nothing in it is declared twice', () => {
  const r = spawnSync(process.execPath, ['--input-type=module', '--check'], { input: readFileSync(new URL('../src/main.js', import.meta.url)) }); assert.equal(r.status, 0, String(r.stderr));
});
