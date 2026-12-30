// The application frame: which file belongs to which computer, and only a checked download is used.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { assetFor, sumOf, fingerprint, electronAt } from '../tools/desktop.mjs';
import { isTonySquawkShortcut, resolveLaunchTarget, syncTaskbarShortcuts } from '../desktop/taskbar.mjs';
import { PREFS_FILE, readFullPref, writeFullPref } from '../desktop/prefs.mjs';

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

test('taskbar shortcut matching and launch target resolution', () => {
  assert.equal(isTonySquawkShortcut({ fileName: 'Tony Squawk.lnk' }), true);
  assert.equal(isTonySquawkShortcut({ targetPath: 'C:\\Users\\x\\AppData\\Local\\Programs\\Tony Squawk\\TonySquawk.exe' }), true);
  assert.equal(isTonySquawkShortcut({ args: '"C:\\tony-squawk-main\\desktop\\main.mjs"' }), true);
  assert.equal(isTonySquawkShortcut({ fileName: 'Google Chrome.lnk', targetPath: 'C:\\Program Files\\Chrome\\chrome.exe' }), false);

  const pkg = resolveLaunchTarget('C:\\Apps\\Tony Squawk\\resources\\app', { execPath: 'C:\\Apps\\Tony Squawk\\TonySquawk.exe', packaged: true });
  assert.equal(pkg.targetPath, 'C:\\Apps\\Tony Squawk\\TonySquawk.exe');
  assert.equal(pkg.args, '');
  assert.equal(pkg.iconLocation, 'C:\\Apps\\Tony Squawk\\TonySquawk.exe,0');

  const dev = resolveLaunchTarget('C:\\Users\\balze\\Documents\\tony-squawk-main', { execPath: 'C:\\Users\\balze\\Documents\\tony-squawk-main\\runtime\\electron\\electron.exe', packaged: false });
  assert.equal(dev.targetPath, 'C:\\Users\\balze\\Documents\\tony-squawk-main\\runtime\\electron\\electron.exe');
  assert.match(dev.args, /desktop[\\/]main\.mjs/);
  assert.equal(dev.workingDir, 'C:\\Users\\balze\\Documents\\tony-squawk-main');
});

test('Windows taskbar sync updates Tony Squawk .lnk and ignores other shortcuts', { skip: process.platform !== 'win32' }, () => {
  const fakeTaskbar = mkdtempSync(path.join(tmpdir(), 'tony-tb-'));
  try {
    const tonyLnk = path.join(fakeTaskbar, 'Tony Squawk.lnk');
    const otherLnk = path.join(fakeTaskbar, 'Notepad.lnk');
    const seedPs = `
      $ws = New-Object -ComObject WScript.Shell
      $a = $ws.CreateShortcut('${tonyLnk.replace(/'/g, "''")}')
      $a.TargetPath = 'C:\\Old\\TonySquawk.exe'
      $a.WorkingDirectory = 'C:\\Old'
      $a.Description = 'Tony Squawk'
      $a.Save()
      $b = $ws.CreateShortcut('${otherLnk.replace(/'/g, "''")}')
      $b.TargetPath = 'C:\\Windows\\notepad.exe'
      $b.WorkingDirectory = 'C:\\Windows'
      $b.Save()
    `;
    execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(seedPs, 'utf16le').toString('base64')], { windowsHide: true });

    const newTarget = {
      targetPath: 'C:\\Windows\\System32\\cmd.exe',
      args: '/c echo updated',
      workingDir: 'C:\\Windows\\System32',
      iconLocation: 'C:\\Windows\\System32\\cmd.exe,0',
      description: 'Tony Squawk',
    };
    const res = syncTaskbarShortcuts(process.cwd(), { dir: fakeTaskbar, alsoUpdateDirs: [], target: newTarget });
    assert.equal(res.supported, true);
    assert.equal(res.foundInTaskbar, true);
    assert.equal(res.updated.length, 1);

    const readPs = `
      $ws = New-Object -ComObject WScript.Shell
      $a = $ws.CreateShortcut('${tonyLnk.replace(/'/g, "''")}')
      $b = $ws.CreateShortcut('${otherLnk.replace(/'/g, "''")}')
      [PSCustomObject]@{ aTarget=$a.TargetPath; aArgs=$a.Arguments; bTarget=$b.TargetPath } | ConvertTo-Json -Compress
    `;
    const check = JSON.parse(execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(readPs, 'utf16le').toString('base64')], { encoding: 'utf8', windowsHide: true }).trim());
    assert.equal(check.aTarget, newTarget.targetPath);
    assert.equal(check.aArgs, newTarget.args);
    assert.equal(check.bTarget, 'C:\\Windows\\notepad.exe');
  } finally {
    rmSync(fakeTaskbar, { recursive: true, force: true });
  }
});

test('Electron fullscreen preference persists and opens BrowserWindow in the saved mode from launch', () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'tony-prefs-'));
  try {
    assert.equal(readFullPref(dir), true, 'defaults to fullscreen on to match settings.full');
    assert.equal(writeFullPref(dir, false), true);
    assert.equal(readFullPref(dir), false);
    assert.equal(writeFullPref(dir, true), true);
    assert.equal(readFullPref(dir), true);
    writeFileSync(path.join(dir, PREFS_FILE), '{not-json');
    assert.equal(readFullPref(dir, false), false, 'corrupt file falls back cleanly');
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
  const mainSrc = readFileSync(new URL('../desktop/main.mjs', import.meta.url), 'utf8');
  const preloadSrc = readFileSync(new URL('../desktop/preload.cjs', import.meta.url), 'utf8');
  const fullSrc = readFileSync(new URL('../src/ui/fullscreen.js', import.meta.url), 'utf8');
  assert.match(mainSrc, /readFullPref\(app\.getPath\('userData'\),\s*true\)/);
  assert.match(mainSrc, /new BrowserWindow\(\{[^}]*fullscreen:\s*startFull/);
  assert.match(mainSrc, /ipcMain\.on\('tony-set-fullscreen'/);
  assert.match(preloadSrc, /setFullscreen:\s*\(on\)\s*=>\s*ipcRenderer\.send\('tony-set-fullscreen',\s*!!on\)/);
  assert.match(fullSrc, /desktop\(\)\?\.setFullscreen/);
});

test('desktop installer workflows use Node 24 actions and verify desktop/prefs.mjs', () => {
  for (const name of ['desktop-installers.yml', 'windows-installer.yml']) {
    const yml = readFileSync(new URL(`../.github/workflows/${name}`, import.meta.url), 'utf8');
    assert.doesNotMatch(yml, /actions\/(checkout|setup-node|upload-artifact)@v4/, `${name} still uses deprecated @v4 action`);
    assert.match(yml, /actions\/checkout@v6/);
    assert.match(yml, /actions\/setup-node@v6/);
    assert.match(yml, /actions\/upload-artifact@v6/);
    assert.match(yml, /desktop[\\/]prefs\.mjs/);
  }
});

test('controller menu navigation routes to #cloud-modal when open', () => {
  const mainSrc = readFileSync(new URL('../src/main.js', import.meta.url), 'utf8');
  const cloudSrc = readFileSync(new URL('../src/net/cloudSync.js', import.meta.url), 'utf8');
  assert.match(mainSrc, /const activeMenu = \(\) => document\.getElementById\('cloud-modal'\) \?\? panel/);
  assert.match(mainSrc, /activeMenu\(\) !== panel/);
  assert.match(cloudSrc, /id="cs-sync" data-first/);
  assert.match(cloudSrc, /id="cs-user" data-first/);
});
