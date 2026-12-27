// Keeps the game up to date. The launcher calls this before it starts: if GitHub has a newer version, the files that changed are downloaded, checked and swapped in.
// Which files those are says data/files.txt, a list with a fingerprint of every file, made for each version by tools/files.mjs. Without it, or when much is new, the whole game is downloaded.
// Without internet, or when anything at all goes wrong, the version that is already here simply starts.
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { Readable } from 'node:stream';
import { createGunzip } from 'node:zlib';

export const REPO = 'balzer45/tony-squawk', OFF = 'updates-off.txt';   // OFF: while this file is in the game folder, nothing is updated
const HOME = { version: `https://raw.githubusercontent.com/${REPO}/main/data/version.json`, pack: `https://codeload.github.com/${REPO}/tar.gz/refs/heads/main`, head: `https://api.github.com/repos/${REPO}/commits/main`, files: `https://raw.githubusercontent.com/${REPO}/` };
const NEEDED = ['index.html', 'launch.mjs', 'server.mjs', 'saves.mjs', 'lan-server.mjs', 'update.mjs', 'phone.html', 'src/main.js', 'data/version.json', 'node_modules/three/build/three.module.js'], MOST = 2e9;   // MOST: no update is ever bigger than this. The game itself was 588 MB at 0.115.0; a test warns long before it gets here
export const LIST = 'data/files.txt'; const MANY = 2500, MUCH = 2.5e8;   // more new files or bytes than this, and one big download is quicker and kinder to GitHub
const parts = (v) => (/^\d+(\.\d+){1,3}$/.test(v) ? v.split('.').map(Number) : null);
/** Is version a later than b? Anything that is not a version number is not. */
export function newer(a, b) { const x = parts(a), y = parts(b); if (!x || !y) return false; for (let i = 0; i < 4; i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) > (y[i] ?? 0); return false; }
export const versionOf = (root) => { try { return JSON.parse(readFileSync(path.join(root, 'data', 'version.json'), 'utf8')).version; } catch { return null; } };
/** A name from the download that may be written: inside the game folder, nothing hidden, and of the libraries only three. */
export const allowed = (name) => { const p = name.split('/'); return !/[\\:\0]/.test(name) && p.every((s) => s && s[0] !== '.') && (!p.includes('node_modules') || (p[0] === 'node_modules' && p[1] === 'three' && !p.includes('node_modules', 1))); };

/** Windows wants its own line ends in these. GitHub keeps them with plain ones, so fingerprints are taken without. */
const DOS = /\.(bat|ps1)$/i, plain = (name, b) => (DOS.test(name) ? Buffer.from(b.toString('latin1').replace(/\r\n/g, '\n'), 'latin1') : b), dressed = (name, b) => (DOS.test(name) ? Buffer.from(b.toString('latin1').replace(/\r?\n/g, '\r\n'), 'latin1') : b);
/** A file's fingerprint: the one git gives it, cut to 20 signs. */
export const mark = (name, b) => { const p = plain(name, b); return createHash('sha1').update(`blob ${p.length}\0`).update(p).digest('hex').slice(0, 20); };
/** The list of files of a version: { version, files: Map(name -> { mark, size, run }) }, or null when it is not one. */
export function readList(text) {
  const [first, ...rows] = text.split('\n'), version = /^# (\S+)$/.exec(first)?.[1]; if (!parts(version ?? '') || rows.pop() !== '') return null; const files = new Map();
  for (const row of rows) { const m = /^([0-9a-f]{20}) (\d+) ([x-]) (.+)$/.exec(row); if (!m) return null; if (allowed(m[4])) files.set(m[4], { mark: m[1], size: +m[2], run: m[3] === 'x' }); } return { version, files };
}
/** Goes through a .tar as it arrives and hands over one file at a time, without the folder they are all in: take({ name, body, run }). Links and anything else unusual are left out. */
export async function untar(stream, take) {
  let bits = [], have = 0, all = 0, long = null, ended = false; const it = stream[Symbol.asyncIterator]();
  const need = async (n) => { while (have < n) { const { value, done } = await it.next(); if (done) throw new Error('The download is cut short'); if ((all += value.length) > MOST) throw new Error('The download is too big'); bits.push(value); have += value.length; } const b = bits.length === 1 ? bits[0] : Buffer.concat(bits); bits = [b.subarray(n)]; have = b.length - n; return b.subarray(0, n); };
  while (!ended) {
    const h = await need(512); if (!h[0]) { ended = true; break; } const str = (o, n) => { const s = h.toString('utf8', o, o + n), z = s.indexOf('\0'); return z < 0 ? s : s.slice(0, z); };
    const size = parseInt(str(124, 12).trim() || '0', 8), kind = String.fromCharCode(h[156] || 48), front = str(345, 155), own = str(0, 100), run = !!(parseInt(str(100, 8).trim() || '0', 8) & 0o100); if (!(size >= 0) || size > MOST) throw new Error('The download is broken');
    const body = (await need(Math.ceil(size / 512) * 512)).subarray(0, size);
    if (kind === 'x') { long = /(?:^|\n)\d+ path=([^\n]*)\n/.exec(body.toString('utf8'))?.[1] ?? null; continue; } if (kind === 'g') continue;
    const name = (long ?? (front ? `${front}/` : '') + own).split('/').slice(1).join('/'); long = null; if (kind === '0' && name) await take({ name, body, run });
  }
  for (;;) if ((await it.next()).done) break;   // to the end, so a damaged tail is noticed
}
/** One new file, written beside the game until all of them are there. */
function put(work, name, body, run) { const at = path.join(work, 'new', name); mkdirSync(path.dirname(at), { recursive: true }); writeFileSync(at, body); if (run && process.platform !== 'win32') chmodSync(at, 0o755); }
/** Swap the new files in. They all lie beside the game already, so a full disk or a cut cable changes nothing; if a swap fails, the old files go back. gone: files the new version no longer has. */
export function swapIn(root, names, work, gone = []) {
  const fresh = path.join(work, 'new'), old = path.join(work, 'old'), done = [];
  for (const f of ['launch.mjs', 'server.mjs', 'saves.mjs', 'lan-server.mjs', 'update.mjs']) if (existsSync(path.join(fresh, f))) execFileSync(process.execPath, ['--check', path.join(fresh, f)], { stdio: 'ignore' });
  const aside = (name) => { const at = path.join(root, name), keep = path.join(old, name), had = existsSync(at); if (had) { mkdirSync(path.dirname(keep), { recursive: true }); renameSync(at, keep); } done.push([at, had && keep]); return at; };
  try { for (const f of names) { mkdirSync(path.dirname(path.join(root, f)), { recursive: true }); renameSync(path.join(fresh, f), aside(f)); } for (const f of gone) aside(f); }
  catch (e) { for (const [at, keep] of done.reverse()) { rmSync(at, { force: true }); if (keep) renameSync(keep, at); } throw e; }
  return names.length;
}
const here = (root, name) => { try { return readFileSync(path.join(root, name)); } catch { return null; } };
/** Only what changed. Returns the new version, or null when one big download is the better way. */
async function little(root, work, { from, get, now, say, beat }) {
  if (!from.files) return null; let ref = 'main'; try { const id = (await (await get(from.head, 8000, { accept: 'application/vnd.github.sha' })).text()).trim(); if (/^[0-9a-f]{40}$/.test(id)) ref = id; } catch { /* the newest will do */ }
  const url = (name) => `${from.files}${ref}/${name.split('/').map(encodeURIComponent).join('/')}`, text = await (await get(url(LIST), 60000)).text(), list = readList(text); if (!list || !newer(list.version, now) || !NEEDED.every((f) => list.files.get(f)?.size)) return null;
  const was = readList(here(root, LIST)?.toString('utf8') ?? ''), known = was?.version === now ? was.files : new Map();
  // Voices and music are only looked at by size when the last list knows them already: reading them all takes an old disk minutes. Everything else is compared in full.
  const same = (name, f) => { let size; try { size = statSync(path.join(root, name)).size; } catch { return false; } if (name.startsWith('data/') && size === f.size && known.get(name)?.mark === f.mark) return true; if (size !== f.size && !DOS.test(name)) return false; const b = here(root, name); return !!b && mark(name, b) === f.mark; };
  const todo = [...list.files].filter(([name, f]) => !same(name, f)), bytes = todo.reduce((s, [, f]) => s + f.size, 0); if (todo.length > MANY || bytes > MUCH) return null;
  const gone = [...known].filter(([name, f]) => !list.files.has(name) && name !== LIST && (() => { const b = here(root, name); return b && mark(name, b) === f.mark; })()).map(([name]) => name);
  say(`${todo.length} files changed, ${Math.max(0.1, bytes / 1e6).toFixed(1)} MB to download.`); let next = 0, stop = null;
  const fetcher = async () => { while (next < todo.length && !stop) { const [name, f] = todo[next++]; for (let go = 1; ; go++) try { const b = Buffer.from(await (await get(url(name), 120000)).arrayBuffer()); if (mark(name, b) !== f.mark) throw new Error(`${name} did not arrive whole`); put(work, name, dressed(name, b), f.run); beat(); break; } catch (e) { if (go > 2 || /^(403|404|429)$/.test(e.message)) { stop ??= e; break; } await new Promise((ok) => setTimeout(ok, 400 * go)); } } };
  await Promise.all(Array.from({ length: 8 }, fetcher)); if (stop) throw stop; put(work, LIST, text, false); swapIn(root, [...todo.map(([name]) => name).filter((n) => n !== LIST), LIST], work, gone); return list.version;
}
/** The whole game in one piece, unpacked while it arrives, so it never has to fit into memory. */
async function whole(root, work, { from, get, now, beat }) {
  const seen = new Set(), names = []; let got = null; const zip = createGunzip(), src = Readable.fromWeb((await get(from.pack, 3600000)).body); src.on('error', (e) => zip.destroy(e)); src.pipe(zip);
  try { await untar(zip, ({ name, body, run }) => { if (!allowed(name)) return; if (body.length) seen.add(name); if (name === 'data/version.json') got = JSON.parse(body.toString('utf8')).version; if (!here(root, name)?.equals(body)) { put(work, name, body, run); names.push(name); } beat(); }); } finally { src.destroy(); zip.destroy(); }
  if (!NEEDED.every((f) => seen.has(f))) throw new Error('The download is not complete'); if (!newer(got, now)) return null; swapIn(root, [...new Set(names)], work); return got;
}
/** Returns the new version when there was one, otherwise null. Never throws. */
export async function update(root, { from = HOME, say = () => {}, patience = 2500 } = {}) {
  const work = path.join(root, '.update'); let mine = false, want = null, last = 0; const beat = () => { const t = Date.now(); if (t - last > 5000) { last = t; try { utimesSync(work, new Date(t), new Date(t)); } catch { /* no matter */ } } };   // beat: shows a second launch that this one is still busy
  try {
    if (process.env.NO_UPDATE || existsSync(path.join(root, OFF))) return null;
    const get = async (url, ms, headers = {}) => { const r = await fetch(url, { signal: AbortSignal.timeout(ms), cache: 'no-store', headers }); if (!r.ok) throw new Error(`${r.status}`); return r; };
    const now = versionOf(root), { version } = await (await get(from.version, patience)).json(); if (!now || !newer(version, now)) return null; want = version;
    say(`Updating Tony Squawk to version ${version}...`);
    if (existsSync(path.join(root, '.git'))) { execFileSync('git', ['pull', '--ff-only', '--quiet'], { cwd: root, timeout: 900000, stdio: 'ignore', env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } }); return newer(versionOf(root), now) ? versionOf(root) : null; }   // a copy made with git updates through git, which never overwrites your own changes
    if (existsSync(work) && Date.now() - statSync(work).mtimeMs > 6e5) rmSync(work, { recursive: true, force: true }); mkdirSync(work); mine = true;   // two launches at once: only one updates
    const job = { from, get, now, say, beat }; try { const v = await little(root, work, job); if (v) return v; } catch { /* the big one, then */ } for (const d of ['new', 'old']) rmSync(path.join(work, d), { recursive: true, force: true }); beat();
    if (from.files) say('Downloading the whole game this time, about 550 MB.'); return await whole(root, work, job);
  } catch (e) { say(want ? `Could not update to version ${want} (${e.message}). Starting the version you have.` : `No update this time (${e.message}). Starting the version you have.`); return null; } finally { if (mine) try { rmSync(work, { recursive: true, force: true }); } catch { /* next time */ } }
}
