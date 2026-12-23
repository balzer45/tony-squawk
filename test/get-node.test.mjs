// The launchers find a Node.js that is new enough, or fetch one. A server on this computer stands in for nodejs.org, and small scripts for Node.js itself.
import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { execFile, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url)), skip = process.platform === 'win32' && 'Mac and Linux only', LAUNCHERS = ['Play.command', 'Tony Squawk (Linux).sh'];
const pretend = (major) => `#!/bin/bash\n[ "$1" = -p ] && echo ${major} || echo "node ${major} runs $1"\n`, kind = `${process.platform}-${process.arch}`, NAME = `node-v22.99.0-${kind}`;
/** Runs fn with a game folder and a computer on which only the usual tools exist. have: { folder in PATH: Node version }. */
async function computer({ have = {}, inside = pretend(22), sum, offline }, fn) {
  const top = mkdtempSync(path.join(tmpdir(), 'tony node ')), game = path.join(top, 'the game'), tools = path.join(top, 'tools'), asked = [], put = (at, text) => { mkdirSync(path.dirname(at), { recursive: true }); writeFileSync(at, text, { mode: 0o755 }); };
  for (const t of ['bash', 'cat', 'curl', 'cut', 'dirname', 'grep', 'gzip', 'ls', 'mkdir', 'mktemp', 'mv', 'readlink', 'rm', 'sha256sum', 'shasum', 'sysctl', 'tar', 'uname']) { const at = ['/usr/bin', '/bin', '/usr/sbin', '/sbin'].map((d) => path.join(d, t)).find(existsSync); if (at) put(path.join(tools, t), `#!/bin/bash\nPATH=/usr/bin:/bin:/usr/sbin:/sbin exec ${at} "$@"\n`); }
  mkdirSync(game); for (const f of LAUNCHERS) cpSync(path.join(root, f), path.join(game, f)); writeFileSync(path.join(game, 'get-node.sh'), readFileSync(path.join(root, 'get-node.sh'), 'utf8').replace(/^\/(opt|usr|snap)\//gm, `${top}/none/$1/`));
  for (const [d, v] of Object.entries(have)) put(path.join(top, d, 'node'), pretend(v));
  put(path.join(top, NAME, 'bin', 'node'), inside); writeFileSync(path.join(top, NAME, 'LICENSE'), 'free'); execFileSync('tar', ['-czf', path.join(top, 'n.tgz'), '-C', top, NAME]); const pack = readFileSync(path.join(top, 'n.tgz')), good = createHash('sha256').update(pack).digest('hex');
  const srv = http.createServer((q, r) => { asked.push(q.url); if (offline) return r.writeHead(503).end(); r.end(q.url === '/SHASUMS256.txt' ? `${'0'.repeat(64)}  node-v22.99.0-other-x64.tar.gz\n${sum ?? good}  ${NAME}.tar.gz\n${'1'.repeat(64)}  ${NAME}.tar.xz\n` : pack); }); await new Promise((ok) => srv.listen(0, '127.0.0.1', ok));
  const env = { PATH: [...Object.keys(have).map((d) => path.join(top, d)), tools].join(':'), HOME: path.join(top, 'home'), XDG_DATA_HOME: path.join(top, 'data'), NODE_FROM: `http://127.0.0.1:${srv.address().port}` };
  const play = (f) => new Promise((ok) => { execFile('/bin/bash', [path.join(game, f)], { env, cwd: '/' }, (e, out, err) => ok({ code: e ? e.code : 0, out: out + err })); });
  try { await fn({ play, game, asked, top }); assert.ok(!readdirSync(game).some((n) => n.startsWith('runtime.')), 'no half downloads left'); } finally { srv.close(); rmSync(top, { recursive: true, force: true }); }
}

for (const f of LAUNCHERS) test(`${f}: gets Node.js by itself when it is missing or too old, once`, { skip }, async () => {
  await Promise.all([{}, { old: 18 }].map((have) => computer({ have }, async ({ play, game, asked }) => {
    const a = await play(f); assert.equal(a.code, 0, a.out); assert.match(a.out, /Getting Node\.js/); assert.match(a.out, /node 22 runs launch\.mjs/); assert.deepEqual(readdirSync(path.join(game, 'runtime')).sort(), ['node', 'node-license.txt']); assert.equal(asked.length, 2);
    const b = await play(f); assert.equal(b.code, 0); assert.doesNotMatch(b.out, /Getting/); assert.match(b.out, /node 22 runs launch\.mjs/); assert.equal(asked.length, 2, 'nothing is fetched twice');
  })));
});
test('a Node.js that is new enough is used, also when an old one comes first', { skip }, () => computer({ have: { old: 18, newer: 24 } }, async ({ play, game, asked }) => { for (const f of LAUNCHERS) { const r = await play(f); assert.equal(r.code, 0, r.out); assert.match(r.out, /node 24 runs launch\.mjs/); } assert.deepEqual(asked, []); assert.ok(!existsSync(path.join(game, 'runtime'))); }));
test('when it cannot be had, the launcher says why and leaves nothing behind', { skip }, async () => {
  await Promise.all([[{ offline: true }, /did not answer/], [{ sum: 'a'.repeat(64) }, /damaged/], [{ inside: '#!/bin/bash\nexit 1\n' }, /does not run/]].map(([how, why]) => computer(how, async ({ play, game }) => { for (const f of LAUNCHERS) { const r = await play(f); assert.equal(r.code, 1, r.out); assert.match(r.out, why); assert.match(r.out, /nodejs\.org/); } assert.ok(!existsSync(path.join(game, 'runtime'))); })));
});
test('the Windows files keep Windows line ends, and check the fingerprint', () => { for (const f of ['Tony Squawk (Windows).bat', 'get-node.ps1']) { const s = readFileSync(path.join(root, f), 'latin1'); assert.ok(!/[^\r]\n/.test(s), f); assert.ok(!/[^\x00-\x7f]/.test(s), f); } assert.match(readFileSync(path.join(root, 'get-node.ps1'), 'utf8'), /Get-FileHash -Algorithm SHA256/); });
test('Linux: the menu entry of an older copy is replaced by a new file, the menu is refreshed, and after that it is left alone', { skip }, () => computer({ have: { good: 22 } }, async ({ play, game, top }) => {
  const menu = path.join(top, 'data', 'applications'), at = path.join(menu, 'tony-squawk.desktop'), log = path.join(top, 'refreshed'), times = () => (existsSync(log) ? readFileSync(log, 'utf8').trim().split('\n').length : 0);
  mkdirSync(menu, { recursive: true }); writeFileSync(at, '[Desktop Entry]\nName=Tony Squawk\nExec=bash "/old copy/Tony Squawk (Linux).sh"\n'); utimesSync(menu, 1000, 1000); writeFileSync(path.join(top, 'good', 'kbuildsycoca6'), `#!/bin/bash\necho "$1" >> "${log}"\n`, { mode: 0o755 });
  const was = statSync(at).ino, a = await play('Tony Squawk (Linux).sh'); assert.equal(a.code, 0, a.out); const text = readFileSync(at, 'utf8'); assert.ok(text.includes(`${path.basename(path.dirname(game))}/the game/Tony Squawk (Linux).sh"\n`), text); assert.match(text, /^\[Desktop Entry\]\nType=Application\n[^]*\nExec=bash "[^"]+"\nIcon=/); assert.doesNotMatch(text, /old copy/);
  const now = statSync(at).ino; assert.notEqual(now, was, 'a new file, not a changed one'); assert.ok(statSync(menu).mtimeMs > 1e6, 'the folder shows the change, which is what KDE looks at'); assert.equal(times(), 1); assert.deepEqual(readdirSync(menu), ['tony-squawk.desktop']);
  assert.equal((await play('Tony Squawk (Linux).sh')).code, 0); assert.equal(statSync(at).ino, now); assert.equal(times(), 1, 'nothing to do the second time');
}));
