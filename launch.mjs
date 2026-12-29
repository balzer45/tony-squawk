// Starts Tony Squawk and opens it in the default browser. The launchers for Mac, Windows and Linux all end up here.
import { execFileSync, spawn } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { update } from './update.mjs';
import { onNvidia } from './nvidia.mjs';
const root = import.meta.dirname, port = Number(process.env.PORT) || 5178, url = `http://localhost:${port}`, stop = (why) => { console.error(why); process.exit(1); };
/** 'ours' when the game answers, 'other' when something else has the port, null when nothing does. */
async function whoIsThere() { try { const r = await fetch(`http://127.0.0.1:${port}/`, { signal: AbortSignal.timeout(1500) }); return (await r.text()).includes('<title>Tony Squawk</title>') ? 'ours' : 'other'; } catch (e) { return e.name === 'TimeoutError' ? 'other' : null; } }
if (Number(process.versions.node.split('.')[0]) < 22) stop(`Tony Squawk needs Node.js 22 or newer. This computer has ${process.version}. Start it with the launcher for your computer, which gets a newer one, or see nodejs.org.`);
if (!existsSync(path.join(root, 'node_modules', 'three', 'build', 'three.module.js'))) stop(`Some of the game is missing. Copy the whole game folder, or open a terminal in it and run: npm install`);
const about = (o) => fetch(`http://127.0.0.1:${port}/about`, { signal: AbortSignal.timeout(1500), ...o }).then((r) => (r.ok ? r.json() : null)).catch(() => null);
/** Servers from before LAN games cannot be asked. Stop one only if it is plainly this game's: node running server.mjs from this folder, from another copy of it, or from a folder that is gone. */
function stopOld() {
  if (process.platform === 'win32') return; const name = (dir) => { try { return JSON.parse(readFileSync(path.join(dir, 'package.json'), 'utf8')).name; } catch { return null; } };
  try { const run = (c, ...a) => execFileSync(c, a, { encoding: 'utf8' }).trim(), pid = run('lsof', '-nP', `-iTCP:${port}`, '-sTCP:LISTEN', '-t'), home = run('lsof', '-a', '-p', pid, '-d', 'cwd', '-Fn').split('\n').find((l) => l[0] === 'n')?.slice(1); if (/^\d+$/.test(pid) && home && (home === root || !existsSync(home) || name(home) === name(root)) && /node\S* .*server\.mjs$/.test(run('ps', '-o', 'command=', '-p', pid))) process.kill(+pid); } catch { /* leave it */ }
}
let there = await whoIsThere(), now = there ? await about() : null; if (there === 'other' && now?.made) there = 'ours';   // its folder has moved away, so it has no page to show
if (there === 'other' && !now) { stopOld(); await new Promise((ok) => setTimeout(ok, 300)); there = await whoIsThere(); }
if (there === 'other') stop(`Another program is using port ${port}, which Tony Squawk needs. Close it and try again.`);
// A newer version on GitHub is fetched first, unless this computer is hosting a LAN game. Then the new launcher takes over.
if (!now?.busy && await update(root, { say: console.log })) {
  if (process.platform === 'win32') {
    try { const { syncTaskbarShortcuts } = await import('./desktop/taskbar.mjs'); syncTaskbarShortcuts(root); } catch { /* non-fatal */ }
  }
  try { execFileSync(process.execPath, [path.join(root, 'launch.mjs')], { cwd: root, stdio: 'inherit', env: { ...process.env, NO_UPDATE: '1' } }); process.exit(0); } catch (e) { process.exit(e.status || 1); }
}
// After an update or a move the old server is still running in the background. Swap it, unless a LAN game is on.
if (there === 'ours') {
  const made = [...['server.mjs', 'lan-server.mjs'].map((f) => Math.round(statSync(path.join(root, f)).mtimeMs)), statSync(root).ino].join('.');
  if (now && now.made !== made && !now.busy) await about({ method: 'POST', headers: { 'x-tony-squawk': 'quit' } });
  if (!now) stopOld();
  for (let i = 0; i < 20 && (!now || now.made !== made) && !now?.busy && (there = await whoIsThere()); i++) await new Promise((ok) => setTimeout(ok, 100));
}
if (!there) { spawn(process.execPath, [path.join(root, 'server.mjs')], { cwd: root, detached: true, stdio: 'ignore', windowsHide: true, env: { ...process.env, PORT: String(port), QUIT_IDLE: '12' } }).unref(); for (let i = 0; i < 50 && there !== 'ours'; i++) { await new Promise((ok) => setTimeout(ok, 150)); there = await whoIsThere(); } if (there !== 'ours') stop('The game did not start. Please try again.'); }
/** Starts a program that lives on after this one. Resolves to whether it seems to have worked: one that is missing, or gives up with an error at once, did not. */
const start = (cmd, args, env = process.env, wait = 0) => new Promise((ok) => { const p = spawn(cmd, args, { detached: true, stdio: 'ignore', windowsHide: true, env }); p.on('error', () => ok(false)); p.on('spawn', () => { if (!wait) ok(true); else setTimeout(() => ok(true), wait); }); p.on('exit', (code) => { if (code) ok(false); }); p.unref(); });
if (!process.env.NO_OPEN) {
  const N = onNvidia(url), [cmd, args] = process.platform === 'darwin' ? ['open', [url]] : process.platform === 'win32' ? ['cmd', ['/c', 'start', '', url]] : ['xdg-open', [url]];
  if (!(N && await start(N.cmd, N.args, N.env, 1500)) && !await start(cmd, args)) console.log(`Open ${url} in your browser.`);
}
console.log(`Tony Squawk is running at ${url}`);
