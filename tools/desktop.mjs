// Fetches Electron, the application frame, into runtime/electron (never published), checks it against the fingerprints Electron itself publishes, and starts the game in it.
//   node tools/desktop.mjs           fetch if needed, then play
//   node tools/desktop.mjs --get     fetch only
// Nothing here changes the game, the saves or the browser version.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
export const HOME = 'https://github.com/electron/electron/releases';
/** The file for this computer, and where its program sits after unpacking. */
export function assetFor(platform, arch, tag = 'v0.0.0') {
  const os = { darwin: 'darwin', win32: 'win32', linux: 'linux' }[platform]; if (!os) return null;
  const cpu = arch === 'arm64' ? 'arm64' : arch === 'x64' ? 'x64' : null; if (!cpu) return null;
  const name = `electron-${tag}-${os}-${cpu}.zip`;
  return { name, url: `${HOME}/download/${tag}/${name}`, sums: `${HOME}/download/${tag}/SHASUMS256.txt`, at: os === 'darwin' ? 'Electron.app/Contents/MacOS/Electron' : os === 'win32' ? 'electron.exe' : 'electron' };
}
/** The fingerprint of one file out of SHASUMS256.txt, or null. */
export function sumOf(text, name) { const row = text.split('\n').find((l) => l.trim().endsWith(` ${name}`) || l.trim().endsWith(` *${name}`)); const hex = row?.trim().split(/\s+/)[0]; return /^[0-9a-f]{64}$/.test(hex ?? '') ? hex : null; }
export const fingerprint = (b) => createHash('sha256').update(b).digest('hex');
/** Where the program is on this computer, or null when it has not been fetched. */
export function electronAt(root = ROOT, platform = process.platform) { const a = assetFor(platform, process.arch); const at = a && path.join(root, 'runtime', 'electron', a.at); return at && existsSync(at) ? at : null; }
async function get(url, ms = 120000) { const r = await fetch(url, { signal: AbortSignal.timeout(ms), redirect: 'follow' }); if (!r.ok) throw new Error(`${r.status} for ${url}`); return r; }

/** Fetches and checks Electron. Returns the program's path. */
export async function fetchElectron(root = ROOT, { platform = process.platform, arch = process.arch, tag = null, say = console.log } = {}) {
  const here = electronAt(root, platform); if (here) return here;
  if (!tag) { const r = await get('https://api.github.com/repos/electron/electron/releases/latest', 20000); tag = (await r.json()).tag_name; }
  const a = assetFor(platform, arch, tag); if (!a) throw new Error('There is no application frame for this computer.');
  const sums = await (await get(a.sums, 20000)).text(), want = sumOf(sums, a.name); if (!want) throw new Error('The published fingerprint does not name this file.');
  say(`Getting the application frame, ${a.name}. About 110 MB, only this once.`);
  const body = Buffer.from(await (await get(a.url, 600000)).arrayBuffer()); if (fingerprint(body) !== want) throw new Error('The download was damaged. Nothing was installed.');
  const work = path.join(root, 'runtime', `electron-${process.pid}`); rmSync(work, { recursive: true, force: true }); mkdirSync(work, { recursive: true });
  try {
    const zip = path.join(work, 'e.zip'); writeFileSync(zip, body);
    if (platform === 'win32') execFileSync('powershell', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${zip}' -DestinationPath '${path.join(work, 'out')}' -Force`], { stdio: 'ignore' });
    else execFileSync('unzip', ['-q', zip, '-d', path.join(work, 'out')], { stdio: 'ignore' });
    const program = path.join(work, 'out', a.at); if (!existsSync(program)) throw new Error('The unpacked application is not what was expected.');
    const to = path.join(root, 'runtime', 'electron'); rmSync(to, { recursive: true, force: true }); mkdirSync(path.dirname(to), { recursive: true }); renameSync(path.join(work, 'out'), to);
    return path.join(to, a.at);
  } finally { rmSync(work, { recursive: true, force: true }); }
}

if (process.argv[1] && path.resolve(process.argv[1]) === import.meta.filename) {
  const program = await fetchElectron();
  if (!process.argv.includes('--get')) {
    const { spawn } = await import('node:child_process');
    const args = [path.join(ROOT, 'desktop', 'main.mjs'), ...process.argv.slice(2)]; if (process.argv.includes('--debug') && !args.includes('--debug')) args.push('--debug');
    const p = spawn(program, args, { cwd: ROOT, stdio: 'inherit', env: process.env });
    p.on('exit', (code) => process.exit(code ?? 0));
  } else console.log(`Ready: ${program}`);
}
