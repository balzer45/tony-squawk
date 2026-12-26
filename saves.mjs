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
  // Seasons and careers of Flamingsketball: one file each, with a copy from each of the last days something was played.
  const court = path.join(dir, 'flamingsketball'), GOOD = /^[a-z0-9-]{3,60}$/, file = (id) => path.join(court, `${id}.json`);
  const aside = (id, why) => { const f = file(id), was = read(f); if (!was) return; const to = path.join(days, `${id} ${why}.json`); if (existsSync(to)) return; mkdirSync(days, { recursive: true }); writeFileSync(to, JSON.stringify(was)); const all = readdirSync(days).filter((x) => x.startsWith(`${id} `)).sort(); for (const x of all.slice(0, Math.max(0, all.length - 4))) rmSync(path.join(days, x), { force: true }); };
  const files = {
    list() { try { return readdirSync(court).filter((x) => x.endsWith('.json')).map((x) => read(path.join(court, x))).filter((f) => f && GOOD.test(f.id)).map(({ id, kind, title, sub, updated }) => ({ id, kind, title, sub, updated })); } catch { return []; } },
    load: (id) => (GOOD.test(id) ? read(file(id)) : null),
    put(f) { if (!GOOD.test(f?.id ?? '')) return false; if (f.gone) { aside(f.id, `deleted ${Date.now()}`); rmSync(file(f.id), { force: true }); return true; } if (!['season', 'career'].includes(f.kind) || !f.value || typeof f.value !== 'object') return false; mkdirSync(court, { recursive: true }); const was = read(file(f.id)); if (was) { const day = (t) => new Date(+t || 0).toISOString().slice(0, 10); if (day(was.updated) !== day(f.updated)) aside(f.id, day(was.updated)); } write(file(f.id), JSON.stringify({ id: f.id, kind: f.kind, title: `${f.title ?? ''}`.slice(0, 60), sub: `${f.sub ?? ''}`.slice(0, 90), updated: +f.updated || Date.now(), value: f.value })); return true; },
  };
  /** The tally of trivia questions (src/party/asked.js): marks in the order they were asked, each with how often. Nothing that is on disk is ever lost: what the page does not know stays, as asked longer ago. */
  const heard = path.join(dir, 'asked.json'), split = (t) => new Map(t.split(' ').filter(Boolean).map((w) => { const [m, n] = w.split(':'); return [m, +n || 1]; }));
  const tally = { text: () => { const t = read(heard)?.text; return typeof t === 'string' ? t : ''; }, put(t) { if (typeof t !== 'string' || t.length > 4e5 || !/^[a-z0-9: ]*$/.test(t)) return false; const mine = split(t), was = split(tally.text()), all = [...[...was].filter(([m]) => !mine.has(m)), ...[...mine].map(([m, n]) => [m, Math.max(n, was.get(m) ?? 1)])].slice(-12000); mkdirSync(dir, { recursive: true }); write(heard, JSON.stringify({ text: all.map(([m, n]) => (n > 1 ? `${m}:${n}` : m)).join(' ') })); return true; } };
  return {
    tally, files, dir, all: () => Array.from({ length: SLOTS }, (_, n) => ({ save: read(at('slot', n)), league: read(at('league', n)) })),
    put(n, kind, value) { if (!Number.isInteger(n) || n < 0 || n >= SLOTS || !['slot', 'league'].includes(kind)) return false; mkdirSync(dir, { recursive: true }); if (kind === 'slot') { if (value !== null && !Array.isArray(value?.players)) return false; keep(n, value); } if (value === null) { if (kind === 'league' && existsSync(at(kind, n))) { mkdirSync(days, { recursive: true }); renameSync(at(kind, n), path.join(days, `league-${n + 1} ${Date.now()}.json`)); } rmSync(at(kind, n), { force: true }); } else write(at(kind, n), JSON.stringify(value)); return true; },
  };
}
/** Only the game's own page on this computer gets in: a page from anywhere else cannot send this header. */
export function serveSaves(req, res, saves) {
  const say = (code, o) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o)), host = (req.headers.host ?? '').replace(/:\d+$/, ''); if (req.headers['x-tony-squawk'] !== 'saves' || !['localhost', '127.0.0.1'].includes(host)) return say(403, {});
  const q = new URL(req.url, 'http://x'), court = q.pathname === '/saves/court', heard = q.pathname === '/saves/asked'; if (req.method !== 'POST') { if (heard) return say(200, { text: saves.tally.text() }); if (!court) return say(200, saves.all()); const id = q.searchParams.get('id'); if (!id) return say(200, { dir: saves.dir, files: saves.files.list() }); const f = saves.files.load(id); return f ? say(200, f) : say(404, {}); } const parts = []; let size = 0; req.on('data', (d) => { size += d.length; if (size <= MOST) parts.push(d); }); req.on('end', () => { try { if (size > MOST) return say(413, {}); const o = JSON.parse(Buffer.concat(parts).toString('utf8')), { n, kind, value } = o; if (heard) return say(saves.tally.put(o.text) ? 200 : 400, {}); if (court) return say(saves.files.put(o) ? 200 : 400, {}); say(saves.put(n, kind, value ?? null) ? 200 : 400, {}); } catch { say(400, {}); } });
}
