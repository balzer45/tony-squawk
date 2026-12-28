// Tony Squawk as an application of its own. The same game, the same server and the same saves as the browser version; LAN guests still join in their browsers.
// Run it with Electron: electron desktop/main.mjs   (tools/desktop.mjs fetches Electron into runtime/, which is never published).
import { app, BrowserWindow, Menu, ipcMain, session, shell, utilityProcess } from 'electron';
import { mozaReady } from '../tools/moza.mjs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { appendFileSync, existsSync, mkdirSync, readFileSync } from 'node:fs';

const DEBUG = process.argv.includes('--debug') || process.env.TONY_DEBUG === '1';
const root = path.resolve(import.meta.dirname, '..'), port = Number(process.env.PORT) || 5178, url = `http://localhost:${port}`;
let mine = false, win = null, moza = null, mozaStarting = null, mozaError = '', mozaLinks = false, mozaProgress = null;
const logFile = () => { try { const d = app.getPath('logs'); mkdirSync(d, { recursive: true }); return path.join(d, 'tony-squawk.log'); } catch { return null; } };
const log = (m) => { const line = `${new Date().toISOString()} ${m}`; try { const f = logFile(); if (f) appendFileSync(f, line + '\n'); } catch { /* nowhere to write */ } if (DEBUG) console.log(line); };
const version = () => { try { return JSON.parse(readFileSync(path.join(root, 'data', 'version.json'), 'utf8')).version; } catch { return ''; } };
const answers = async () => { try { const r = await fetch(`http://127.0.0.1:${port}/about`, { signal: AbortSignal.timeout(1200) }); return r.ok ? await r.json() : null; } catch { return null; } };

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
}

async function begin() {
  if (!existsSync(path.join(root, 'node_modules', 'three', 'build', 'three.module.js'))) throw new Error('Some of the game is missing. Copy the whole game folder and try again.');
  if (!process.env.NO_UPDATE) { const { update } = await import('../update.mjs'); try { await update(root, { say: (t) => console.log(t) }); } catch { /* without a network the version that is here simply starts */ } }
  let there = await answers();
  if (!there) {
    process.env.PORT = String(port); delete process.env.QUIT_IDLE; mine = true;
    await import('../server.mjs');
    for (let i = 0; i < 60 && !there; i++) { await new Promise((ok) => setTimeout(ok, 150)); there = await answers(); }
  }
  usb(); mozaIpc();
  log(`start ${version()} debug=${DEBUG} root=${root} url=${url}`);
  win = new BrowserWindow({ width: 1440, height: 900, minWidth: 640, minHeight: 400, backgroundColor: '#1a0b2a', title: `Tony Squawk ${version()}`, icon: path.join(root, 'icon.png'), autoHideMenuBar: !DEBUG, webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, preload: path.join(root, 'desktop', 'preload.cjs') } });
  win.webContents.setWindowOpenHandler(({ url: u }) => { shell.openExternal(u); return { action: 'deny' }; });
  win.webContents.on('console-message', (e, a, b, c) => { const lvl = typeof a === 'object' ? a.level : a, msg = typeof a === 'object' ? a.message : b, src = typeof a === 'object' ? a.sourceId : c, line = typeof a === 'object' ? a.lineNumber : ''; if (DEBUG || lvl === 'error' || lvl === 3 || lvl === 'warning' || lvl === 2) log(`[page ${lvl}] ${msg} (${src}:${line})`); });
  win.webContents.on('did-fail-load', (e, code, desc, u) => log(`load failed ${code} ${desc} ${u}`));
  win.webContents.on('render-process-gone', (e, d) => log(`renderer gone ${d?.reason}`));
  win.webContents.on('before-input-event', (e, input) => { if (input.type === 'keyDown' && input.key === 'F12') { win.webContents.toggleDevTools(); e.preventDefault(); } });
  Menu.setApplicationMenu(Menu.buildFromTemplate([{ label: 'Tony Squawk', submenu: [{ role: 'reload' }, { role: 'togglefullscreen' }, { role: 'toggleDevTools' }, { type: 'separator' }, { role: 'quit' }] }]));
  win.on('closed', () => { win = null; app.quit(); });
  await win.loadURL(url);
  if (DEBUG) win.webContents.openDevTools({ mode: 'detach' });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => app.quit());
  app.on('will-quit', () => { try { moza?.postMessage({ stop: true }); moza?.kill(); } catch { /* the wheel is already gone */ } if (mine) fetch(`http://127.0.0.1:${port}/quit`, { method: 'POST', headers: { 'x-tony-squawk': 'bye' } }).catch(() => {}); });
  app.whenReady().then(begin).catch((e) => { log(`startup failed: ${e?.stack || e}`); console.error(e); app.exit(1); });
}
