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

test('desktop CSV open/save dialogs omit macOS fullscreen parent, report permission errors, and stay quiet on cancel', async () => {
  const { readFileSync, writeFileSync } = await import('node:fs');
  const { dialogParent, pickCsvDialog, safeCsvName, saveCsvDialog } = await import('../desktop/csvDialog.mjs');
  const fullWin = { isDestroyed: () => false, isFullScreen: () => true, isSimpleFullScreen: () => false };
  const simpleFullWin = { isDestroyed: () => false, isFullScreen: () => false, isSimpleFullScreen: () => true };
  const normalWin = { isDestroyed: () => false, isFullScreen: () => false, isSimpleFullScreen: () => false };
  const deadWin = { isDestroyed: () => true, isFullScreen: () => false };

  assert.equal(dialogParent(fullWin, 'darwin'), undefined);
  assert.equal(dialogParent(simpleFullWin, 'darwin'), undefined);
  assert.equal(dialogParent(normalWin, 'darwin'), normalWin);
  assert.equal(dialogParent(fullWin, 'win32'), fullWin);
  assert.equal(dialogParent(deadWin, 'win32'), undefined);

  assert.equal(safeCsvName('../../weird:name'), 'weirdname.csv');
  assert.equal(safeCsvName(''), 'mingo-kingdom-template.csv');
  assert.equal(safeCsvName('trivia.csv'), 'trivia.csv');

  // macOS fullscreen calls showOpenDialog(opts) with 1 arg (standalone panel, not a hidden sheet).
  const openArgs = [];
  const cancelRes = await pickCsvDialog({
    dialog: { showOpenDialog: async (...args) => { openArgs.push(args); return { canceled: true, filePaths: [] }; } },
    win: fullWin,
    platform: 'darwin',
  });
  assert.deepEqual(cancelRes, { canceled: true });
  assert.equal(openArgs[0].length, 1);

  // macOS EPERM surfaces Files & Folders permission guidance.
  const eperm = Object.assign(new Error('operation not permitted'), { code: 'EPERM' });
  const permRes = await pickCsvDialog({
    dialog: { showOpenDialog: async () => ({ canceled: false, filePaths: ['/Users/x/Documents/t.csv'] }) },
    win: normalWin,
    platform: 'darwin',
    fs: { statSync: () => { throw eperm; }, readFileSync: () => '' },
  });
  assert.match(permRes.error, /Privacy & Security -> Files & Folders/);

  // >5 MB file rejected cleanly.
  const bigRes = await pickCsvDialog({
    dialog: { showOpenDialog: async () => ({ canceled: false, filePaths: ['/tmp/big.csv'] }) },
    win: normalWin,
    platform: 'darwin',
    fs: { statSync: () => ({ size: 6 * 1024 * 1024 }), readFileSync: () => '' },
  });
  assert.match(bigRes.error, /larger than 5 MB/);

  // saveCsvDialog writes UTF-8 CSV and omits parent in macOS fullscreen.
  const tmp = mkdtempSync(path.join(tmpdir(), 'tony-csv-'));
  try {
    const outPath = path.join(tmp, 'mingo-kingdom-template.csv');
    const saveArgs = [];
    const saved = await saveCsvDialog({
      dialog: { showSaveDialog: async (...args) => { saveArgs.push(args); return { canceled: false, filePath: outPath }; } },
      win: fullWin,
      platform: 'darwin',
      text: 'Category,Question,Correct Answer,Wrong 1,Wrong 2,Wrong 3\n',
    });
    assert.deepEqual(saved, { saved: true, name: 'mingo-kingdom-template.csv' });
    assert.equal(saveArgs[0].length, 1);
    assert.equal(readFileSync(outPath, 'utf8'), 'Category,Question,Correct Answer,Wrong 1,Wrong 2,Wrong 3\n');

    // Dialog rejection is returned as { error } instead of throwing across IPC.
    const errSave = await saveCsvDialog({
      dialog: { showSaveDialog: async () => { throw new Error('panel failed'); } },
      win: normalWin,
      platform: 'darwin',
      text: 'a,b,c\n',
    });
    assert.match(errSave.error, /Could not save CSV template.*panel failed/);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }

  // Verify wiring in desktop/main.mjs, desktop/preload.cjs, src/party/menu.js, and src/ui/fullscreen.js.
  const mainSrc = readFileSync(new URL('../desktop/main.mjs', import.meta.url), 'utf8');
  const preloadSrc = readFileSync(new URL('../desktop/preload.cjs', import.meta.url), 'utf8');
  const menuSrc = readFileSync(new URL('../src/party/menu.js', import.meta.url), 'utf8');
  const fullSrc = readFileSync(new URL('../src/ui/fullscreen.js', import.meta.url), 'utf8');
  assert.match(mainSrc, /ipcMain\.handle\('tony-pick-csv'/);
  assert.match(mainSrc, /ipcMain\.handle\('tony-save-csv'/);
  assert.match(preloadSrc, /saveCSV:\s*\(text,\s*name\)\s*=>\s*ipcRenderer\.invoke\('tony-save-csv',\s*text,\s*name\)/);
  assert.doesNotMatch(menuSrc, /pickCSV\(\)\.catch\(\(\)\s*=>\s*null\)/);
  assert.match(fullSrc, /packPick.*packTemplate/);
  const builderYml = readFileSync(new URL('../electron-builder.yml', import.meta.url), 'utf8');
  assert.match(builderYml, /NSDocumentsFolderUsageDescription:/);
  assert.match(builderYml, /NSDownloadsFolderUsageDescription:/);
  assert.match(builderYml, /NSDesktopFolderUsageDescription:/);
});

test('a folder written the Windows way keeps its backslashes on any computer', () => {
  const dev = resolveLaunchTarget('C:\\Games\\Test', { execPath: 'C:\\Games\\Test\\runtime\\electron\\electron.exe', packaged: false });
  assert.equal(dev.targetPath, 'C:\\Games\\Test\\runtime\\electron\\electron.exe');
  assert.equal(dev.args, '"C:\\Games\\Test\\desktop\\main.mjs"');
  assert.equal(dev.workingDir, 'C:\\Games\\Test');
  const pkg = resolveLaunchTarget('C:\\Games\\Test\\resources\\app', { execPath: 'C:\\Games\\Test\\TonySquawk.exe', packaged: true });
  assert.equal(pkg.targetPath, 'C:\\Games\\Test\\TonySquawk.exe');
  assert.equal(pkg.workingDir, 'C:\\Games\\Test');
  assert.equal(pkg.iconLocation, 'C:\\Games\\Test\\TonySquawk.exe,0');
});
