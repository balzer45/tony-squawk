// In-app check for the migration phases (not run by npm test): really play, so the picture is exercised at 1, 2 and 4 players.
//   node tools/desktop.mjs --check=play --gpu-arg=webgl
// Starts a quick race with browser-harness.js pads, runs a few seconds of it, then reads the renderer and the frame rate.
import { app, BrowserWindow } from 'electron';
import path from 'node:path';
import { writeFileSync } from 'node:fs';

const arg = process.argv.find((a) => a.startsWith('--gpu-arg='))?.slice(10) ?? 'webgl';
const players = Number(process.argv.find((a) => a.startsWith('--players='))?.slice(10) ?? 2);
const root = path.resolve(import.meta.dirname, '..');

async function start() {
  process.env.NO_UPDATE = '1'; process.env.PORT = process.env.PORT || '5291'; process.env.QUIT_IDLE = '0';
  // This check really races, and a race writes a save. TONY_SAVES keeps it in a folder under the game, never in the player's own saves.
  process.env.TONY_SAVES = process.env.TONY_SAVES || path.join(root, 'runtime', 'check-saves');
  await import('../server.mjs');
  for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://127.0.0.1:${process.env.PORT}/about`)).ok) break; } catch { /* still starting */ } await new Promise((r) => setTimeout(r, 150)); }
  const win = new BrowserWindow({ width: 1280, height: 720, show: false, backgroundColor: '#1a0b2a', webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true } });
  const out = { gpuArg: arg, players, logs: [], errors: [], state: null, renderer: null, race: null, fps: null, shots: [] };
  win.webContents.on('console-message', (e, a, b) => { const lvl = typeof a === 'object' ? a.level : a, msg = typeof a === 'object' ? a.message : b; if (lvl === 'error' || lvl === 3) out.errors.push(msg); if (String(msg).startsWith('[gpu]')) out.logs.push(msg); });
  await win.loadURL(`http://localhost:${process.env.PORT}/?debug&gpu=${arg}`);
  const wait = async (js, ms = 20000) => { const until = Date.now() + ms; while (Date.now() < until) { const v = await win.webContents.executeJavaScript(js).catch((e) => (out.errors.push(String(e)), true)); if (v) return v; await new Promise((r) => setTimeout(r, 200)); } return null; };
  await wait('window.__game && window.__game.state === "menu"');
  // Real pads, real stick input, the game's own quick race.
  const set = await win.webContents.executeJavaScript(`(async () => {
    const H = await import('/test/browser-harness.js'); window.__h = H.install(${players}); const g = window.__game;
    return true; })()`);
  await win.webContents.executeJavaScript(`(() => { const g = window.__game; g.quick.players = ${players}; g.quick.bots = true; g.startQuick(); return true; })()`).catch((e) => out.errors.push(String(e)));
  await wait('window.__game.state === "race"', 30000);
  await win.webContents.executeJavaScript('window.__h.run(6, { dt: 1 / 30 })').catch((e) => out.errors.push(String(e)));
  out.fps = await win.webContents.executeJavaScript('window.__h.fps(90)').catch(() => null);
  Object.assign(out, await win.webContents.executeJavaScript(`(() => { const g = window.__game; return { state: g.state, renderer: g.renderer?.constructor?.name, race: g.track ? 'track' : (g.sim ? 'sim' : 'none'), cars: g.sim?.racers?.length ?? null, pane: g.ses?.panes ? g.ses.panes(g.settings.split, 0, 1280, 720, [], false).length : null }; })()`).catch((e) => ({ error: String(e) })));
  const shot = await win.webContents.capturePage().catch(() => null); if (shot) { const png = shot.toPNG(); out.shots.push({ bytes: png.length, blank: png.length < 20000 }); writeFileSync(path.join(root, `gpu-play-${arg}-${players}.png`), png); }
  console.log(`GPU-PLAY ${JSON.stringify(out)}`);
  app.exit(out.state === 'race' && out.errors.length === 0 ? 0 : 1);
}
app.whenReady().then(start).catch((e) => { console.log(`GPU-PLAY ${JSON.stringify({ fatal: String(e?.stack || e) })}`); app.exit(1); });
