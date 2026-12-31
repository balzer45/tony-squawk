// Automatic updates, with a server on this computer standing in for GitHub.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
import { LIST, OFF, allowed, mark, newer, readList, update, versionOf } from '../update.mjs';

const root = fileURLToPath(new URL('..', import.meta.url)), read = (...p) => readFileSync(path.join(...p), 'utf8');
/** A .tar the way GitHub packs one: everything in one folder, a comment first, long names in a header of their own. */
function tar(files, top = 'tony-squawk-main') {
  const block = (name, body, kind = '0', mode = '644') => { const h = Buffer.alloc(512); h.write(name.slice(0, 100)); h.write(mode.padStart(7, '0'), 100); h.write(body.length.toString(8).padStart(11, '0'), 124); h.write(kind, 156); h.write('ustar\0' + '00', 257); return [h, body, Buffer.alloc((512 - (body.length % 512)) % 512)]; };
  const out = block('pax_global_header', Buffer.from('52 comment=0123456789012345678901234567890123456789\n'), 'g'); for (const [name, text, mode] of files) { const full = `${top}/${name}`, body = Buffer.from(text); if (full.length > 100) { const rec = ` path=${full}\n`; let n = rec.length + 2; if (String(n).length > 2) n = rec.length + 3; out.push(...block('x', Buffer.from(n + rec), 'x')); } out.push(...block(full, body, '0', mode)); } return gzipSync(Buffer.concat([...out, Buffer.alloc(1024)]));
}
const LONG = `src/${'deep/'.repeat(24)}file.js`, game = (version, more = []) => [['index.html', `page ${version}`], ['launch.mjs', `// ${version}\n`], ['server.mjs', '// s\n'], ['saves.mjs', '// v\n'], ['lan-server.mjs', '// l\n'], ['update.mjs', '// u\n'], ['phone.html', 'buzzer'], ['src/main.js', `// main ${version}`], ['data/version.json', JSON.stringify({ version })], ['node_modules/three/build/three.module.js', '// three'], ['Play.command', `#!/bin/bash\n# ${version}`, '755'], [LONG, 'long'], ...more];
/** Runs fn(folder, source) with a game folder at version 1.0.0 and a GitHub that offers told, and pack. */
async function world({ told = '1.1.0', pack = tar(game('1.1.0')) }, fn) {
  const dir = mkdtempSync(path.join(tmpdir(), 'tony-')), asked = [], srv = http.createServer((q, r) => { asked.push(q.url); if (q.url === '/v') return told === null ? r.writeHead(404).end() : r.end(JSON.stringify({ version: told })); r.end(pack); }); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const at = `http://127.0.0.1:${srv.address().port}`, was = process.env.NO_UPDATE; delete process.env.NO_UPDATE;
  try { for (const [name, text] of game('1.0.0').slice(0, 9)) { mkdirSync(path.dirname(path.join(dir, name)), { recursive: true }); writeFileSync(path.join(dir, name), text); } writeFileSync(path.join(dir, 'my notes.txt'), 'mine'); await fn(dir, { version: `${at}/v`, pack: `${at}/p` }, asked); assert.ok(!existsSync(path.join(dir, '.update')), 'nothing left lying about'); } finally { srv.close(); rmSync(dir, { recursive: true, force: true }); if (was !== undefined) process.env.NO_UPDATE = was; }
}
const same = (dir) => { assert.equal(versionOf(dir), '1.0.0'); assert.equal(read(dir, 'index.html'), 'page 1.0.0'); assert.equal(read(dir, 'src/main.js'), '// main 1.0.0'); };

test('a newer version is fetched and swapped in, and your own files stay', () => world({}, async (dir, from) => {
  assert.equal(await update(dir, { from }), '1.1.0'); assert.equal(versionOf(dir), '1.1.0'); assert.equal(read(dir, 'index.html'), 'page 1.1.0'); assert.equal(read(dir, 'my notes.txt'), 'mine'); assert.equal(read(dir, LONG), 'long'); if (process.platform !== 'win32') assert.ok(statSync(path.join(dir, 'Play.command')).mode & 0o100, 'launchers can still be started'); assert.equal(await update(dir, { from }), null, 'and only once');
}));
test('the same or an older version, no answer, or updates switched off: nothing happens', async () => {
  for (const told of ['1.0.0', '0.9.9', 'soon', null]) await world({ told }, async (dir, from, asked) => { assert.equal(await update(dir, { from }), null); same(dir); assert.deepEqual(asked, ['/v'], 'nothing is downloaded'); });
  await world({}, async (dir, from, asked) => { writeFileSync(path.join(dir, OFF), ''); assert.equal(await update(dir, { from }), null); same(dir); assert.deepEqual(asked, []); });
  await world({}, async (dir) => { assert.equal(await update(dir, { from: { version: 'http://127.0.0.1:9/v', pack: '' } }), null); same(dir); });
});
test('a broken, cut short or incomplete download changes nothing', async () => {
  const good = tar(game('1.1.0')), bad = game('1.1.0'); bad[1] = ['launch.mjs', 'this is not ( javascript'];
  for (const pack of [Buffer.from('not a zip'), good.subarray(0, good.length >> 1), tar(game('1.1.0').slice(1)), tar(bad), tar([]), tar(game('1.0.0'))]) await world({ pack }, async (dir, from) => { assert.equal(await update(dir, { from }), null); same(dir); });
});
test('when a file cannot be replaced halfway, the old ones go back', () => world({ pack: tar(game('1.1.0', [['my notes.txt/inside', 'x']])) }, async (dir, from) => { assert.equal(await update(dir, { from }), null); same(dir); assert.equal(read(dir, 'my notes.txt'), 'mine'); }));
test('the download can only write the game\'s own files', async () => {
  for (const n of ['../out.js', '/etc/x', 'a/../../b', '.git/hooks/post-merge', '.bashrc', 'src/.hidden', 'C:\\x', 'a\\b', 'node_modules/other/x.js', 'src//x', 'node_modules/three/node_modules/x/y.js']) assert.ok(!allowed(n), n); for (const n of ['src/main.js', 'Tony Squawk (Linux).sh', 'node_modules/three/build/three.core.js']) assert.ok(allowed(n), n);
  await world({ pack: tar(game('1.1.0', [['../../escaped.txt', 'x'], ['.git/config', 'x']])) }, async (dir, from) => { assert.equal(await update(dir, { from }), '1.1.0'); assert.ok(!existsSync(path.join(dir, '..', 'escaped.txt'))); assert.ok(!existsSync(path.join(dir, '.git'))); });
});
test('two launches at once do not get in each other\'s way', () => world({}, async (dir, from) => { const got = await Promise.all([update(dir, { from }), update(dir, { from })]); assert.ok(got.includes('1.1.0')); assert.equal(versionOf(dir), '1.1.0'); }));
test('versions compare by number', () => { assert.ok(newer('0.10.0', '0.9.9')); assert.ok(newer('1.0', '0.99.99')); assert.ok(!newer('1.0.0', '1.0.0')); assert.ok(!newer('1.0', '1.0.0')); assert.ok(!newer('x', '1.0.0')); assert.ok(!newer(undefined, '1.0.0')); });
test('the version is the same everywhere it is written', () => {
  const v = versionOf(root), lock = JSON.parse(read(root, 'package-lock.json'));
  assert.match(v, /^\d+\.\d+\.\d+$/);
  assert.equal(JSON.parse(read(root, 'package.json')).version, v);
  assert.equal(lock.version, v);
  assert.equal(lock.packages?.['']?.version, v);
  assert.match(read(root, 'docs/5-roadmap.md'), new RegExp(`(?<![\\d.])${v.replaceAll('.', '\\.')}(?![\\d.])`), `docs/5-roadmap.md must document version ${v} (add or update a row in the Built table)`);
});

test('the whole game fits through its own updater with plenty of room: from 0.80.0 to 0.115.0 it did not, and nobody was told', () => {
  const root = new URL('../', import.meta.url), most = Number(/MOST = ([0-9e]+);/.exec(readFileSync(new URL('update.mjs', root), 'utf8'))[1]); let all = 0; const add = (at) => { for (const e of readdirSync(at, { withFileTypes: true })) { const p = new URL(encodeURIComponent(e.name) + (e.isDirectory() ? '/' : ''), at); if (e.isDirectory()) add(p); else all += Math.ceil(statSync(p).size / 512) * 512 + 1024; } };
  for (const d of ['data/', 'src/', 'docs/', 'test/', 'tools/']) add(new URL(d, root)); assert.ok(all > 1e8); assert.ok(all * 1.6 < most, `${Math.round(all / 1e6)} MB of ${most / 1e6}`);
});

/** A GitHub that also has the list of files. now: the files here, next: the files there; spoil(name, body) may change what arrives. */
async function lists({ now, next, spoil = (n, b) => b, listed = next }, fn) {
  const rows = (v, files) => `# ${v}\n${files.map(([n, t, m]) => `${mark(n, Buffer.from(t))} ${Buffer.byteLength(t.replace(/\r\n/g, '\n'))} ${m === '755' ? 'x' : '-'} ${n}\n`).join('')}`, id = 'a'.repeat(40);
  const dir = mkdtempSync(path.join(tmpdir(), 'tony-')), asked = [], srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url); asked.push(u); if (u === '/v') return r.end('{"version":"1.1.0"}'); if (u === '/head') return r.end(id); if (u === '/p') return r.end(tar(next)); const n = u.slice(`/raw/${id}/`.length), f = n === LIST ? [n, rows('1.1.0', listed)] : next.find(([x]) => x === n), b = f && spoil(n, Buffer.from(f[1])); return b ? r.end(b) : r.writeHead(404).end(); }); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok)); const at = `http://127.0.0.1:${srv.address().port}`, was = process.env.NO_UPDATE; delete process.env.NO_UPDATE;
  try { for (const [n, t] of [...now, [LIST, rows('1.0.0', now)], ['my notes.txt', 'mine']]) { mkdirSync(path.dirname(path.join(dir, n)), { recursive: true }); writeFileSync(path.join(dir, n), t); } await fn(dir, { version: `${at}/v`, pack: `${at}/p`, head: `${at}/head`, files: `${at}/raw/` }, asked); assert.ok(!existsSync(path.join(dir, '.update'))); assert.equal(read(dir, 'my notes.txt'), 'mine'); } finally { srv.close(); rmSync(dir, { recursive: true, force: true }); if (was !== undefined) process.env.NO_UPDATE = was; }
}
const BAT = 'Tony (Windows).bat', now = game('1.0.0', [['data/voice/a.mp3', 'same'], ['data/voice/b.mp3', 'old'], ['src/gone.js', 'bye'], ['src/yours.js', 'theirs'], [BAT, 'one\r\ntwo\r\n']]), next = game('1.1.0', [['data/voice/a.mp3', 'same'], ['data/voice/b.mp3', 'new'], ['data/voice/c #1 & é.mp3', 'more'], [BAT, 'one\nthree\n']]);
test('with a list of files only what changed is downloaded, and what the game no longer has goes', () => lists({ now, next }, async (dir, from, asked) => {
  writeFileSync(path.join(dir, 'src/yours.js'), 'my own change'); assert.equal(await update(dir, { from }), '1.1.0'); assert.equal(versionOf(dir), '1.1.0'); assert.equal(read(dir, 'data/voice/b.mp3'), 'new'); assert.equal(read(dir, 'data/voice/c #1 & é.mp3'), 'more'); assert.ok(!existsSync(path.join(dir, 'src/gone.js'))); assert.equal(read(dir, 'src/yours.js'), 'my own change', 'a file you changed is not thrown away');
  assert.equal(read(dir, BAT), 'one\r\nthree\r\n', 'Windows keeps its line ends'); assert.ok(!asked.includes('/p'), 'not the whole game'); assert.ok(!asked.some((u) => /a\.mp3|saves\.mjs|three\.module/.test(u)), 'nothing that is here already'); if (process.platform !== 'win32') assert.ok(statSync(path.join(dir, 'Play.command')).mode & 0o100); assert.equal(readList(read(dir, LIST)).version, '1.1.0'); assert.equal(await update(dir, { from }), null);
}));
test('a file that is broken or missing here is fetched again, even when the last list says it is fine', () => lists({ now, next }, async (dir, from, asked) => { rmSync(path.join(dir, 'data/voice/a.mp3')); writeFileSync(path.join(dir, 'saves.mjs'), 'oops'); assert.equal(await update(dir, { from }), '1.1.0'); assert.equal(read(dir, 'data/voice/a.mp3'), 'same'); assert.equal(read(dir, 'saves.mjs'), '// v\n'); assert.ok(!asked.includes('/p')); }));
test('when the small way does not work out, the whole game is downloaded instead', async () => {
  for (const o of [{ spoil: (n, b) => (n === 'data/voice/b.mp3' ? Buffer.from('nix') : b) }, { spoil: (n, b) => (n === 'src/main.js' ? null : b) }, { spoil: (n, b) => (n === LIST ? Buffer.from('<html>') : b) }, { spoil: (n, b) => (n === LIST ? null : b) }, { listed: next.slice(1) }, { spoil: (n, b) => (n === LIST ? b.subarray(0, b.length - 9) : b) }]) await lists({ now, next, ...o }, async (dir, from, asked) => { assert.equal(await update(dir, { from }), '1.1.0'); assert.ok(asked.includes('/p')); assert.equal(read(dir, 'data/voice/b.mp3'), 'new'); });
});
test('the list can only name the game\'s own files, and its fingerprints are the ones git gives', () => { const l = readList(`# 1.2.3\n${'a'.repeat(20)} 5 - ../x\n${'a'.repeat(20)} 5 - .git/config\n${'b'.repeat(20)} 5 x src/a b.js\n`); assert.deepEqual([...l.files.keys()], ['src/a b.js']); assert.equal(readList('hello'), null); assert.equal(mark('a.txt', Buffer.from('hello\n')), 'ce013625030ba8dba906'); assert.equal(mark('a.bat', Buffer.from('hello\r\n')), 'ce013625030ba8dba906'); });
