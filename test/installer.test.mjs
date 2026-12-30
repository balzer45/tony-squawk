// The Windows installer config: per-user, loose files so the updater works, built by a manual workflow; debug launch opens tools and logs.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const root = new URL('../', import.meta.url), read = (f) => readFileSync(new URL(f, root), 'utf8');
test('the installer is per-user, loose and keeps the moza downloader', () => {
  const y = read('electron-builder.yml'), pkg = JSON.parse(read('package.json'));
  assert.equal(pkg.main, 'desktop/main.mjs'); assert.equal(pkg.scripts['win:installer'].includes('electron-builder'), true);
  assert.match(y, /asar: false/); assert.match(y, /perMachine: false/); assert.match(y, /target: nsis/); assert.match(y, /electronVersion: 45\.8\.2/);
  assert.match(y, /!runtime\/\*\*/); assert.match(y, /!test\/\*\*/); assert.ok(existsSync(new URL('build/icon.ico', root)));
  assert.ok(existsSync(new URL('tools/moza.mjs', root))); assert.ok(existsSync(new URL('desktop/mozaWorker.mjs', root)));
});
test('the workflow builds on Windows and can be started by hand', () => {
  const w = read('.github/workflows/windows-installer.yml');
  assert.match(w, /workflow_dispatch/); assert.match(w, /runs-on: windows-latest/); assert.match(w, /electron-builder@26\.18\.0/); assert.match(w, /Check packaged app files/); assert.match(w, /upload-artifact/); assert.match(w, /dist-desktop\/\*\.exe/);
});
test('the app has a debug launch mode', () => { const m = read('desktop/main.mjs'); assert.match(m, /--debug/); assert.match(m, /openDevTools/); assert.match(m, /console-message/); assert.match(m, /tony-squawk\.log/); assert.match(read('tools/desktop.mjs'), /args\.push\('--debug'\)/); });
test('the one three addon is kept in src so the installer cannot drop it', () => {
  assert.match(read('index.html'), /"three\/addons\/":"\/src\/vendor\/three\/"/); assert.ok(existsSync(new URL('src/vendor/three/utils/BufferGeometryUtils.js', root)));
  assert.doesNotMatch(read('index.html').split('</script>')[0], /three\/examples/);
});
test('macOS and Linux installers are configured alongside Windows', () => {
  const y = read('electron-builder.yml'), pkg = JSON.parse(read('package.json')), w = read('.github/workflows/desktop-installers.yml');
  assert.match(y, /target: dmg/); assert.match(y, /target: AppImage/); assert.match(y, /target: deb/);
  assert.ok(pkg.scripts['mac:installer']?.includes('electron-builder')); assert.ok(pkg.scripts['linux:installer']?.includes('electron-builder'));
  assert.match(w, /runs-on: macos-latest/); assert.match(w, /runs-on: ubuntu-latest/); assert.match(w, /dist-desktop\/\*\.dmg/); assert.match(w, /dist-desktop\/\*\.AppImage/);
});
