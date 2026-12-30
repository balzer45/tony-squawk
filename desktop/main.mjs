import { attachRim } from './rim.mjs';
// Tony Squawk as an application of its own. The same game, the same server and the same saves as the browser version; LAN guests still join in their browsers.
// Run it with Electron: electron desktop/main.mjs   (tools/desktop.mjs fetches Electron into runtime/, which is never published).
import { app, BrowserWindow, dialog, Menu, ipcMain, session, shell, utilityProcess } from 'electron';
import { mozaReady } from '../tools/moza.mjs';
import { APP_USER_MODEL_ID, pinToTaskbar, syncTaskbarShortcuts } from './taskbar.mjs';
import { readFullPref, writeFullPref } from './prefs.mjs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { appendFileSync, existsSync, mkdirSync, readFileSync, statSync } from 'node:fs';

const DEBUG = process.argv.includes('--debug') || process.env.TONY_DEBUG === '1';
const root = path.resolve(import.meta.dirname, '..'), port = Number(process.env.PORT) || 5178, url = `http://localhost:${port}`;
// The migration checks (tools/gpu-check.mjs, tools/gpu-play.mjs) drive the window themselves and exit by themselves. This is the only door to
// them, and it is a list, not a path from the command line, so nothing but these two files can ever be started this way.
const CHECKS = { gpu: '../tools/gpu-check.mjs', play: '../tools/gpu-play.mjs' }, check = process.argv.find((a) => a.startsWith('--check='))?.slice(8);
let mine = false, win = null, moza = null, mozaStarting = null, mozaError = '', mozaLinks = false, mozaProgress = null;
const logFile = () => { try { const d = app.getPath('logs'); mkdirSync(d, { recursive: true }); return path.join(d, 'tony-squawk.log'); } catch { return null; } };
const log = (m) => { const line = `${new Date().toISOString()} ${m}`; try { const f = logFile(); if (f) appendFileSync(f, line + '\n'); } catch { /* nowhere to write */ } if (DEBUG) console.log(line); };
const version = () => { try { return JSON.parse(readFileSync(path.join(root, 'data', 'version.json'), 'utf8')).version; } catch { return ''; } };
const answers = async () => { try { const r = await fetch(`http://127.0.0.1:${port}/about`, { signal: AbortSignal.timeout(1200) }); return r.ok ? await r.json() : null; } catch { return null; } };
// Allow the opening cinematic to play immediately with sound on in the desktop app.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// Match electron-builder's appId so Windows groups the running window with its pinned taskbar icon.
if (process.platform === 'win32') app.setAppUserModelId(APP_USER_MODEL_ID);
// WebGPU is the game's default now, and the GPU's own path is the least certain on Linux: Vulkan has to be allowed and the unsafe door opened
// before the window exists, or Chromium never offers WebGPU there and the game quietly draws through its WebGL 2 fallback. Nothing is forced on
// Windows (D3D12) or macOS (Metal), where these flags would only risk the fallback that has to keep working.
if (process.platform === 'linux') { app.commandLine.appendSwitch('enable-unsafe-webgpu'); app.commandLine.appendSwitch('enable-features', 'Vulkan'); }
/** One line a bug report needs first: is WebGPU there at all, which adapter, and which backend the page is really drawing with. Written to the
 *  log rather than the page, because a picture that never comes up cannot say anything. */
async function gpuReport(w) {
  try {
    const r = await w.webContents.executeJavaScript(`(async () => {
      const out = { webgpu: !!navigator.gpu, adapter: null, backend: null };
      try { if (navigator.gpu) { let a = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' }); a ??= await navigator.gpu.requestAdapter();
        if (a) { const i = a.info ?? (a.requestAdapterInfo ? await a.requestAdapterInfo() : {}); out.adapter = { vendor: i?.vendor ?? '', architecture: i?.architecture ?? '', device: i?.device ?? '', description: i?.description ?? '', fallback: !!a.isFallbackAdapter }; } } } catch (e) { out.error = String(e); }
      out.backend = window.__game?.backend ?? null;
      return out;
    })()`, true).catch(() => null);
    if (!r) return;
    const a = r.adapter, who = a ? [a.description || a.device || a.architecture || a.vendor || 'unknown', a.vendor && (a.device || a.architecture) ? `(${a.vendor})` : '', a.fallback ? 'fallback adapter' : ''].filter(Boolean).join(' ') : 'none';
    log(`gpu webgpu=${r.webgpu ? 'present' : 'absent'} adapter=${who} drawing=${r.backend?.drawing ?? 'unknown'} (${r.backend?.kind ?? 'unknown'})${process.platform === 'linux' ? ' flags=enable-unsafe-webgpu,Vulkan' : ''}${r.error ? ` error=${r.error}` : ''}`);
  } catch (e) { log(`gpu report failed: ${e?.message || e}`); }
}

/** Wheels and other USB devices the game may speak to. The player still chooses which one, in the game's own list. */
function usb() {
  const s = session.defaultSession;
  s.on('select-hid-device', (event, details, callback) => { event.preventDefault(); const pid = (q) => q.collections?.some((c) => c.usagePage === 0x0f || c.children?.some((k) => k.usagePage === 0x0f)), d = details.deviceList.find(pid) ?? details.deviceList.find((q) => [0x346e, 0x046d, 0x11ff, 0x36e6].includes(q.vendorId));   /* the force-feedback interface first, not the gamepad one */ callback(d?.deviceId ?? details.deviceList[0]?.deviceId ?? ''); });
  s.setDevicePermissionHandler((e) => e.deviceType === 'hid');
  s.setPermissionRequestHandler((w, p, ok) => ok(p === 'hid'));
}

async function mozaAvailable() {
  if (process.platform !== 'win32') return false;
  if (moza) return true;
  if (!mozaStarting) { mozaError = ''; mozaLinks = false; mozaProgress = { label: mozaReady() ? 'Starting Moza support' : "Getting Moza's support, about 60 MB, once", done: 0, total: 0 }; mozaStarting = new Promise((ok) => {
    const child = utilityProcess.fork(path.join(root, 'desktop', 'mozaWorker.mjs'), [], { stdio: 'inherit' }), timer = setTimeout(() => { mozaError = 'Moza support did not answer in time.'; try { child.kill(); } catch { /* already gone */ } mozaStarting = null; ok(false); }, 180000);
    child.on('message', (m) => { if (m?.progress) { mozaProgress = m.progress; return; } if (m?.note) { log(m.note); console.log(m.note); } if (m?.error) { log(`Moza error: ${m.error} (links=${!!m.links})`); mozaError = m.error; mozaLinks = !!m.links; clearTimeout(timer); mozaStarting = null; try { child.kill(); } catch { /* already gone */ } ok(false); } if (m?.ready) { clearTimeout(timer); moza = child; ok(true); } });
    child.on('exit', (code) => { if (moza !== child) { log(`Moza worker exited (${code})`); clearTimeout(timer); mozaStarting = null; ok(false); } else { log(`Moza worker exited (${code})`); moza = null; } });
    child.once('spawn', () => child.postMessage({ hwnd: [...win.getNativeWindowHandle()] }));
  }); }
  return mozaStarting;
}
function mozaIpc() {
  ipcMain.handle('tony-moza-available', mozaAvailable);
  ipcMain.handle('tony-moza-progress', () => mozaProgress);
  ipcMain.handle('tony-moza-error', () => ({ message: mozaError, links: mozaLinks }));
  ipcMain.on('tony-moza-force', (e, f, t) => moza?.postMessage({ force: f, now: t }));
  ipcMain.on('tony-moza-stop', () => { try { moza?.postMessage({ pause: true }); } catch { /* already gone */ } });
  ipcMain.handle('tony-pick-csv', async () => {
    const r = await dialog.showOpenDialog(win, { title: 'Choose a Mingo Kingdom trivia CSV', filters: [{ name: 'Trivia CSV', extensions: ['csv', 'tsv', 'txt'] }, { name: 'All files', extensions: ['*'] }], properties: ['openFile'] });
    if (r.canceled || !r.filePaths?.[0]) return null;
    const p = r.filePaths[0];
    if (statSync(p).size > 5 * 1024 * 1024) return { error: 'That file is larger than 5 MB.' };
    return { name: path.basename(p), text: readFileSync(p, 'utf8') };
  });
  ipcMain.on('tony-set-fullscreen', (e, on) => {
    const want = !!on;
    try { writeFullPref(app.getPath('userData'), want); } catch { /* ignore */ }
    if (win && !win.isDestroyed() && win.isFullScreen() !== want) win.setFullScreen(want);
  });
}

async function handleTaskbarAction({ updatedVersion = null, interactive = false } = {}) {
  if (process.platform !== 'win32') return;
  const sync = syncTaskbarShortcuts(root);
  if (sync.updated.length) log(`taskbar updated: ${sync.updated.join(', ')}`);
  if (sync.error) log(`taskbar sync error: ${sync.error}`);
  if (sync.foundInTaskbar) {
    if (interactive && win) {
      await dialog.showMessageBox(win, {
        type: 'info',
        title: 'Taskbar Icon Updated',
        message: sync.updated.length ? 'Updated your Windows taskbar shortcut for Tony Squawk.' : 'Your Windows taskbar shortcut for Tony Squawk is already up to date.',
        buttons: ['OK'],
      });
    }
    return;
  }
  if (!updatedVersion && !interactive) return;
  if (!win) return;
  const { response } = await dialog.showMessageBox(win, {
    type: 'question',
    title: updatedVersion ? 'Tony Squawk Updated' : 'Add Tony Squawk to Taskbar',
    message: updatedVersion ? `Tony Squawk updated to version ${updatedVersion}.` : 'Add Tony Squawk to your Windows taskbar?',
    detail: updatedVersion ? 'Would you like to add Tony Squawk to your Windows taskbar?' : 'Creates an up-to-date shortcut and pins Tony Squawk to your taskbar.',
    buttons: ['Add to Taskbar', 'Not Now'],
    defaultId: 0,
    cancelId: 1,
  });
  if (response !== 0) return;
  const pinned = pinToTaskbar(root);
  log(`taskbar pin: pinned=${pinned.pinned} manualHint=${pinned.manualHint}${pinned.error ? ` error=${pinned.error}` : ''}`);
  if (pinned.pinned) {
    await dialog.showMessageBox(win, { type: 'info', title: 'Pinned to Taskbar', message: 'Tony Squawk has been added to your Windows taskbar.', buttons: ['OK'] });
  } else {
    await dialog.showMessageBox(win, {
      type: 'info',
      title: 'Pin Tony Squawk to Taskbar',
      message: 'One quick step on Windows 11',
      detail: 'Windows restricts apps from pinning themselves automatically. Right-click the Tony Squawk icon on your taskbar right now and choose "Pin to taskbar". Your Start Menu shortcut has also been updated.',
      buttons: ['OK'],
    });
  }
}

async function begin() {
  if (!existsSync(path.join(root, 'node_modules', 'three', 'build', 'three.module.js'))) throw new Error('Some of the game is missing. Copy the whole game folder and try again.');
  let updatedVersion = null;
  if (!process.env.NO_UPDATE) {
    const { update } = await import('../update.mjs');
    try { updatedVersion = await update(root, { say: (t) => console.log(t) }); } catch { /* without a network the version that is here simply starts */ }
  }
  let there = await answers();
  if (!there) {
    process.env.PORT = String(port); delete process.env.QUIT_IDLE; mine = true;
    await import('../server.mjs');
    for (let i = 0; i < 60 && !there; i++) { await new Promise((ok) => setTimeout(ok, 150)); there = await answers(); }
  }
  usb(); mozaIpc();
  const startFull = readFullPref(app.getPath('userData'), true);
  log(`start ${version()} debug=${DEBUG} fullscreen=${startFull} root=${root} url=${url}`);
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 640, minHeight: 400, fullscreen: startFull, backgroundColor: '#1a0b2a', title: `Tony Squawk ${version()}`, icon: path.join(root, 'icon.png'), autoHideMenuBar: !DEBUG, webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, preload: path.join(root, 'desktop', 'preload.cjs') } });
  attachRim(win, ipcMain, root);
  win.webContents.setWindowOpenHandler(({ url: u }) => { shell.openExternal(u); return { action: 'deny' }; });
  win.webContents.on('console-message', (e) => { const lvl = e?.level, msg = e?.message ?? '', src = e?.sourceId ?? '', line = e?.lineNumber ?? ''; if (DEBUG || lvl === 'error' || lvl === 3 || lvl === 'warning' || lvl === 2) log(`[page ${lvl}] ${msg} (${src}:${line})`); });
  win.webContents.on('did-fail-load', (e, code, desc, u) => log(`load failed ${code} ${desc} ${u}`));
  win.webContents.on('render-process-gone', (e, d) => log(`renderer gone ${d?.reason}`));
  win.webContents.on('before-input-event', (e, input) => { if (input.type === 'keyDown' && input.key === 'F12') { win.webContents.toggleDevTools(); e.preventDefault(); } });
  const appMenu = [{ role: 'reload' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }];
  if (process.platform === 'win32') appMenu.push({ type: 'separator' }, { label: 'Update / Pin Taskbar Icon', click: () => { handleTaskbarAction({ interactive: true }).catch(() => {}); } });
  appMenu.push({ type: 'separator' }, { role: 'quit' });
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Tony Squawk', submenu: appMenu }]));
  win.on('closed', () => { win = null; app.quit(); });
  await win.loadURL(url);
  // Once the game has had time to pick its renderer and write its own [gpu] lines, one line of our own goes to the log too.
  win.webContents.once('did-finish-load', () => {
    setTimeout(() => gpuReport(win), 4000);
    if (updatedVersion && process.platform === 'win32') {
      handleTaskbarAction({ updatedVersion }).catch(() => {});
    }
  });
  if (DEBUG) win.webContents.openDevTools({ mode: 'detach' });
}

// A check owns its own window and its own server port, so it must not take the single-instance lock: a player's game open on 5178 is none of its business.
if (check && !CHECKS[check]) { console.error(`No such check: ${check}`); app.exit(2); }
else if (!check && !app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => { try { moza?.postMessage({ stop: true }); moza?.kill(); } catch { /* the wheel is already gone */ } if (mine) fetch(`http://127.0.0.1:${port}/quit`, { method: 'POST', headers: { 'x-tony-squawk': 'bye' } }).catch(() => {}); });
  // A check is not the game: it keeps its saves in a folder of its own, so it can never read or overwrite what the player has.
  app.whenReady().then(() => (check ? import(CHECKS[check]) : begin())).catch((e) => { log(`startup failed: ${e?.stack || e}`); console.error(e); app.exit(1); });
}
