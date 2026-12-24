// Copies of the saves on this computer's disk, next to the ones in the browser. If the browser loses its own (another browser, cleared data, a new copy of the game), the game takes them back from here.
//   They live outside the game folder, so replacing or moving the game does not touch them.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const MOST = 12e6, SLOTS = 3, KEEP = 10;
export const savesHome = (env = process.env, sys = process.platform, home = os.homedir()) => env.TONY_SAVES || path.join(sys === 'win32' ? env.APPDATA || path.join(home, 'AppData', 'Roaming') : sys === 'darwin' ? path.join(home, 'Library', 'Application Support') : env.XDG_DATA_HOME || path.join(home, '.local', 'share'), 'tony-squawk-saves');
const read = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
/** Written beside the old file first, so a power cut leaves one of the two whole. */
const write = (f, text) => { writeFileSync(`${f}.new`, text); renameSync(`${f}.new`, f); };
export function createSaves(dir = savesHome()) {
  const at = (kind, n) => path.join(dir, `${kind}-${n + 1}.json`), days = path.join(dir, 'older');
  /** What was there goes into "older" once a day, and whenever a save with less in it is about to take its place. */
  const keep = (n, next) => { const f = at('slot', n), was = read(f); if (!was) return; const xp = (s) => (s?.players ?? []).reduce((a, p) => a + (+p?.earned || 0) + (+p?.xp || 0), 0), less = !next || xp(next) < xp(was), day = new Date(was.updated || Date.now()).toISOString().slice(0, 10), to = path.join(days, `slot-${n + 1} ${day}${less ? ` ${was.updated || 0}` : ''}.json`); if (existsSync(to)) return; mkdirSync(days, { recursive: true }); writeFileSync(to, JSON.stringify(was)); const all = readdirSync(days).filter((x) => x.startsWith(`slot-${n + 1} `)).sort(); for (const x of all.slice(0, Math.max(0, all.length - KEEP))) rmSync(path.join(days, x), { force: true }); };
  return {
    dir, all: () => Array.from({ length: SLOTS }, (_, n) => ({ save: read(at('slot', n)), league: read(at('league', n)) })),
    put(n, kind, value) { if (!Number.isInteger(n) || n < 0 || n >= SLOTS || !['slot', 'league'].includes(kind)) return false; mkdirSync(dir, { recursive: true }); if (kind === 'slot') { if (value !== null && !Array.isArray(value?.players)) return false; keep(n, value); } if (value === null) rmSync(at(kind, n), { force: true }); else write(at(kind, n), JSON.stringify(value)); return true; },
  };
}
/** Only the game's own page on this computer gets in: a page from anywhere else cannot send this header. */
export function serveSaves(req, res, saves) {
  const say = (code, o) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o)), host = (req.headers.host ?? '').replace(/:\d+$/, ''); if (req.headers['x-tony-squawk'] !== 'saves' || !['localhost', '127.0.0.1'].includes(host)) return say(403, {});
  if (req.method !== 'POST') return say(200, saves.all()); const parts = []; let size = 0; req.on('data', (d) => { size += d.length; if (size <= MOST) parts.push(d); }); req.on('end', () => { try { if (size > MOST) return say(413, {}); const { n, kind, value } = JSON.parse(Buffer.concat(parts).toString('utf8')); say(saves.put(n, kind, value ?? null) ? 200 : 400, {}); } catch { say(400, {}); } });
}
