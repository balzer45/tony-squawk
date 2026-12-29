// In-app check for the migration phases (not run by npm test; it needs Electron and a real graphics chip).
//   node tools/desktop.mjs --check=gpu --gpu-arg=auto
// Starts the game in Electron 45.8.2, waits for the menu, writes what the renderer really is to stdout as one JSON line, and exits.
// Kept to the game's ordinary boot and read-only console hooks, so it proves the shipped page, not a test page.
import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { writeFileSync } from 'node:fs';

const arg = process.argv.find((a) => a.startsWith('--gpu-arg='))?.slice(10) ?? 'webgl';
const root = path.resolve(import.meta.dirname, '..');

async function start() {
  if (process.env.NO_UPDATE === undefined) process.env.NO_UPDATE = '1';
  process.env.PORT = process.env.PORT || '5291';   // my-tools' own port, so the player's game is left alone
  // A check may start a race, and a race writes a save. TONY_SAVES keeps it in a folder under the game, never in the player's own saves.
  process.env.TONY_SAVES = process.env.TONY_SAVES || path.join(root, 'runtime', 'check-saves');
  process.env.QUIT_IDLE = process.env.QUIT_IDLE || '0';
  await import('../server.mjs');
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://127.0.0.1:${process.env.PORT}/about`)).ok) break; } catch { /* still starting */ } await new Promise((r) => setTimeout(r, 150)); }
  const win = new BrowserWindow({ width: 960, height: 640, show: false, backgroundColor: '#1a0b2a', webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true } });
  const out = { gpuArg: arg, logs: [], errors: [], state: null, renderer: null, backend: null, chip: null, three: null, shots: [] };
  win.webContents.on('console-message', (e, a, b, c) => {
    const lvl = typeof a === 'object' ? a.level : a, msg = typeof a === 'object' ? a.message : b;
    if (lvl === 'error' || lvl === 3) out.errors.push(msg);
    if (String(msg).startsWith('[gpu]')) out.logs.push(msg);
  });
  await win.loadURL(`http://localhost:${process.env.PORT}/?debug&gpu=${arg}`);
  // The menu boot finishes after the first frame and the disk save sync; give it that long, then read the game's own debug handle.
  for (let i = 0; i < 100; i++) { const s = await win.webContents.executeJavaScript('window.__game && window.__game.state').catch(() => null); if (s === 'menu') { out.state = s; break; } await new Promise((r) => setTimeout(r, 200)); }
  const read = await win.webContents.executeJavaScript(`(() => { const g = window.__game; return g ? { state: g.state, renderer: g.renderer?.constructor?.name, isWebGL: !!g.renderer?.isWebGLRenderer, isWebGPU: !!g.renderer?.isWebGPURenderer, chip: g.chip?.name } : null; })()`).catch((e) => ({ error: String(e) }));
  Object.assign(out, read || {});
  const shot = await win.webContents.capturePage().catch(() => null);
  if (shot) { const png = shot.toPNG(); out.shots.push({ bytes: png.length, blank: png.length < 20000 }); writeFileSync(path.join(root, `gpu-check-${arg}.png`), png); }
  await new Promise((r) => setTimeout(r, 1200));   // let the after-first-picture adapter log land
  console.log(`GPU-CHECK ${JSON.stringify(out)}`);
  app.exit(out.state === 'menu' && out.errors.length === 0 ? 0 : 1);
}

app.whenReady().then(start).catch((e) => { console.log(`GPU-CHECK ${JSON.stringify({ fatal: String(e?.stack || e) })}`); app.exit(1); });
