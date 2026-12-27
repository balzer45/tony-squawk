// Keeps the game up to date. The launcher calls this before it starts: if GitHub has a newer version, it is downloaded, checked and swapped in.
// Without internet, or when anything at all goes wrong, the version that is already here simply starts.
import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { gunzipSync } from 'node:zlib';

export const REPO = 'balzer45/tony-squawk', OFF = 'updates-off.txt';   // OFF: while this file is in the game folder, nothing is updated
const HOME = { version: `https://raw.githubusercontent.com/${REPO}/main/data/version.json`, pack: `https://codeload.github.com/${REPO}/tar.gz/refs/heads/main` };
const NEEDED = ['index.html', 'launch.mjs', 'server.mjs', 'saves.mjs', 'lan-server.mjs', 'update.mjs', 'phone.html', 'src/main.js', 'data/version.json', 'node_modules/three/build/three.module.js'], MOST = 2e9;   // MOST: no update is ever bigger than this. The game itself was 588 MB at 0.115.0; a test warns long before it gets here
const parts = (v) => (/^\d+(\.\d+){1,3}$/.test(v) ? v.split('.').map(Number) : null);
/** Is version a later than b? Anything that is not a version number is not. */
export function newer(a, b) { const x = parts(a), y = parts(b); if (!x || !y) return false; for (let i = 0; i < 4; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); return false; }
export const versionOf = (root) => { try { return JSON.parse(readFileSync(path.join(root, 'data', 'version.json'), 'utf8')).version; } catch { return null; } };
/** A name from the download that may be written: inside the game folder, nothing hidden, and of the libraries only three. */
export const allowed = (name) => { const p = name.split('/'); return !/[\\:\0]/.test(name) && p.every((s) => s && s[0] !== '.') && (!p.includes('node_modules') || (p[0] === 'node_modules' && p[1] === 'three' && !p.includes('node_modules', 1))); };

/** The files in a .tar, without the folder they are all in: [{ name, body, run }]. Links and anything else unusual are left out. */
export function untar(buf) {
  const out = [], str = (o, n) => { const s = buf.toString('utf8', o, o + n), z = s.indexOf('\0'); return z < 0 ? s : s.slice(0, z); }; let long = null;
  for (let o = 0; o + 512 <= buf.length && buf[o];) {
    const size = parseInt(str(o + 124, 12).trim() || '0', 8), kind = String.fromCharCode(buf[o + 156] || 48), front = str(o + 345, 155), at = o + 512; if (!(size >= 0) || at + size > buf.length) throw new Error('The download is cut short');
    const body = buf.subarray(at, at + size); o = at + Math.ceil(size / 512) * 512;
    if (kind === 'x') { long = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(body.toString('utf8'))?.[1] ?? null; continue; } if (kind === 'g') continue;
    const name = (long ?? (front ? `${front}/` : '') + str(at - 512, 100)).split('/').slice(1).join('/'); long = null; if (kind === '0' && name) out.push({ name, body, run: !!(parseInt(str(at - 412, 8).trim() || '0', 8) & 0o100) });
  }
  return out;
}
/** Swap the new files in. They are all written beside the game first, so a full disk or a cut cable changes nothing; if a swap fails, the old files go back. */
export function swapIn(root, files, work) {
  const fresh = path.join(work, 'new'), old = path.join(work, 'old'), done = [], put = (f, at) => { mkdirSync(path.dirname(at), { recursive: true }); writeFileSync(at, f.body); if (f.run && process.platform !== 'win32') chmodSync(at, 0o755); };
  const todo = files.filter((f) => { const at = path.join(root, f.name); return !(existsSync(at) && statSync(at).size === f.body.length && readFileSync(at).equals(f.body)); }); todo.forEach((f) => put(f, path.join(fresh, f.name)));
  for (const f of ['launch.mjs', 'server.mjs', 'saves.mjs', 'lan-server.mjs', 'update.mjs']) if (existsSync(path.join(fresh, f))) execFileSync(process.execPath, ['--check', path.join(fresh, f)], { stdio: 'ignore' });
  try { for (const f of todo) { const at = path.join(root, f.name), keep = path.join(old, f.name), had = existsSync(at); mkdirSync(path.dirname(at), { recursive: true }); if (had) { mkdirSync(path.dirname(keep), { recursive: true }); renameSync(at, keep); } done.push([at, had && keep]); renameSync(path.join(fresh, f.name), at); } }
  catch (e) { for (const [at, keep] of done.reverse()) { rmSync(at, { force: true }); if (keep) renameSync(keep, at); } throw e; }
  return todo.length;
}
/** Returns the new version when there was one, otherwise null. Never throws. */
export async function update(root, { from = HOME, say = () => {}, patience = 2500 } = {}) {
  const work = path.join(root, '.update'); let mine = false, want = null;
  try {
    if (process.env.NO_UPDATE || existsSync(path.join(root, OFF))) return null;
    const get = async (url, ms) => { const r = await fetch(url, { signal: AbortSignal.timeout(ms), cache: 'no-store' }); if (!r.ok) throw new Error(`${r.status}`); return r; };
    const now = versionOf(root), { version } = await (await get(from.version, patience)).json(); if (!now || !newer(version, now)) return null; want = version;
    say(`Updating Tony Squawk to version ${version}...`);
    if (existsSync(path.join(root, '.git'))) { execFileSync('git', ['pull', '--ff-only', '--quiet'], { cwd: root, timeout: 900000, stdio: 'ignore', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }); return newer(versionOf(root), now) ? versionOf(root) : null; }   // a copy made with git updates through git, which never overwrites your own changes
    if (existsSync(work) && Date.now() - statSync(work).mtimeMs > 6e5) rmSync(work, { recursive: true, force: true }); mkdirSync(work); mine = true;   // two launches at once: only one updates
    const zip = Buffer.from(await (await get(from.pack, 3600000)).arrayBuffer()), files = untar(gunzipSync(zip, { maxOutputLength: MOST })).filter((f) => allowed(f.name)), has = new Map(files.map((f) => [f.name, f]));
    if (!NEEDED.every((f) => has.get(f)?.body.length)) throw new Error('The download is not complete'); const got = JSON.parse(has.get('data/version.json').body.toString('utf8')).version; if (!newer(got, now)) return null;
    swapIn(root, files, work); return got;
  } catch (e) { say(want ? `Could not update to version ${want} (${e.message}). Starting the version you have.` : `No update this time (${e.message}). Starting the version you have.`); return null; } finally { if (mine) try { rmSync(work, { recursive: true, force: true }); } catch { /* next time */ } }
}
