// The application frame: which file belongs to which computer, and only a checked download is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { assetFor, sumOf, fingerprint, electronAt } from '../tools/desktop.mjs';

test('every desktop platform has its own file, and anything else is refused', () => {
  for (const [p, at] of [['darwin', 'Electron.app/Contents/MacOS/Electron'], ['win32', 'electron.exe'], ['linux', 'electron']]) {
    const a = assetFor(p, 'x64', 'v33.0.0'); assert.equal(a.name, `electron-v33.0.0-${p === 'win32' ? 'win32' : p}-x64.zip`); assert.equal(a.at, at); assert.ok(a.url.startsWith('https://github.com/electron/electron/releases/download/v33.0.0/'));
  }
  assert.equal(assetFor('darwin', 'arm64').name, 'electron-v0.0.0-darwin-arm64.zip'); assert.equal(assetFor('freebsd', 'x64'), null); assert.equal(assetFor('linux', 'mips'), null);
});
test('only the exact file with its published fingerprint counts', () => {
  const text = `${'a'.repeat(64)}  electron-v1-linux-x64.zip\n${'b'.repeat(64)}  electron-v1-win32-x64.zip\n`;
  assert.equal(sumOf(text, 'electron-v1-win32-x64.zip'), 'b'.repeat(64)); assert.equal(sumOf(text.replace('electron-v1-win32-x64.zip', '*electron-v1-win32-x64.zip'), 'electron-v1-win32-x64.zip'), 'b'.repeat(64), 'Electron marks the name with a star'); assert.equal(sumOf(text, 'electron-v1-linux-arm64.zip'), null); assert.equal(sumOf('nonsense', 'electron-v1-linux-x64.zip'), null);
  assert.equal(fingerprint(Buffer.from('x')), '2d711642b726b04401627ca9fbac32f5c8530fb1903cc4db02258717921a4881');
});
test('a computer without the frame says so instead of starting nothing', () => { assert.equal(electronAt('/nowhere/at/all', 'linux'), null); });
