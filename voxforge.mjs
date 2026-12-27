// VoxForge Studio (github.com/balzer45/voxforge-studio) beside the game: a voice studio on this computer that says what nobody could record, such as the names players give their birds.
//   Nothing here is needed to play. If the studio is not on this computer, the game is as it always was. It is only looked for and started when the game's own page asks for it.
import { spawn } from 'node:child_process';
import { existsSync, readdirSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
const PROGRAM = process.platform === 'win32' ? ['.venv', 'Scripts', 'voxforge.exe'] : ['.venv', 'bin', 'voxforge'], LONGEST = 220, SPEAKER = /^[a-z0-9_-]{1,40}$/;
/** Where programs live. A game that is opened by its icon on a Mac is not told about Homebrew's folder, and the studio needs ffmpeg from there to move a voice up or down. */
export const pathFor = (env, os = process.platform) => (os === 'win32' ? env : { ...env, PATH: [...new Set([...(env.PATH ?? '').split(':').filter(Boolean), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin'])].join(':') });
const isStudio = (dir) => existsSync(path.join(dir, 'voxforge', 'game_bridge.py')) && existsSync(path.join(dir, ...PROGRAM));
/** The studio's folder, or null. VOXFORGE_DIR names it, or "off" leaves it alone. Otherwise beside the game, behind its own command, and, except on a Mac (which asks about each of these folders), in the usual places. */
export function findStudio(root, env = process.env, home = homedir()) {
  if (env.VOXFORGE_DIR) return env.VOXFORGE_DIR !== 'off' && isStudio(env.VOXFORGE_DIR) ? env.VOXFORGE_DIR : null;
  try { for (let d = path.dirname(realpathSync(path.join(home, '.local', 'bin', 'voxforge'))), i = 0; i < 4; i++, d = path.dirname(d)) if (isStudio(d)) return d; } catch { /* no such command */ }
  for (const d of ['voxforge-studio', '.voxforge-studio']) if (isStudio(path.join(home, d))) return path.join(home, d);
  for (const d of [path.dirname(root), ...(process.platform === 'darwin' ? [] : [home, ...['Documents', 'Downloads', 'Desktop', 'Games'].map((x) => path.join(home, x))])]) { try { for (const x of readdirSync(d, { withFileTypes: true })) if (x.isDirectory() && isStudio(path.join(d, x.name))) return path.join(d, x.name); } catch { /* not a folder of ours */ } }
  return null;
}
/** The studio as the server sees it. state(): 'none', 'waking' or 'on'. speak(): a finished recording, or null. */
export function createStudio(root, { url = process.env.VOXFORGE_URL || 'http://127.0.0.1:7860', env = process.env, run = spawn } = {}) {
  let child = null, dir, failed = false, level = false, line = Promise.resolve(); const port = new URL(url).port || '80';
  const there = async () => { try { const r = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(900), redirect: 'error' }), o = r.ok ? await r.json() : null; return o?.status === 'ok' && Number.isFinite(o.voices); } catch { return false; } };
  const start = () => {
    dir = dir === undefined ? findStudio(root, env) : dir; if (!dir) return false; if (child) return true; if (failed) return false;
    child = run(path.join(dir, ...PROGRAM), ['serve', '--host', '127.0.0.1', '--port', port], { cwd: dir, stdio: 'ignore', windowsHide: true, env: { ...pathFor(env), HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1' } });
    child.on('error', () => { child = null; failed = true; }); child.on('exit', () => { child = null; failed = true; }); return true;   // one that gives up is not tried again until the game is started again
  };
  const post = (at, o, ms) => fetch(`${url}${at}`, { method: 'POST', headers: { 'content-type': 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(ms), body: JSON.stringify(o) });
  /** A line in the voice of one bird: the studio is lent a voice for as long as the line takes, and has it taken away again. One at a time. A studio that cannot move a voice up or down (no ffmpeg) still has the mix and the pace. A mood moves it, too. */
  const own = async (o) => { const flat = () => lent({ ...o, emotion: null }, 0); if (level) return flat(); const b = await lent(o, o.voice.pitch); if (b || !(o.voice.pitch || o.emotion)) return b; const c = await flat(); level = !!c; return c; };
  const lent = async ({ voice: v, text, emotion }, pitch) => {
    const n = (x, lo, hi, d) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d), mix = Object.entries(v.blend ?? {}).filter(([k, w]) => /^[ab][fm]_[a-z]{2,12}$/.test(k) && w > 0 && w <= 1).slice(0, 3); if (!mix.length) return null; let id = null;
    try {
      const m = await post('/api/voices/custom', { name: 'Tony Squawk bird', gender: v.low ? 'male' : 'female', accent: v.british ? 'British' : 'American', lang: v.british ? 'en-gb' : 'en-us', kokoro_blend: Object.fromEntries(mix), acoustic: { speed: n(v.speed, 0.7, 1.4, 1), pitch_semitones: n(pitch, -4, 4, 0) } }, 4000); id = m.ok ? (await m.json())?.id : null; if (!SPEAKER.test(id ?? '')) return null;
      const r = await post('/api/game/speak', { speaker: id, text, emotion: SPEAKER.test(emotion ?? '') ? emotion : null, engine: 'realtime', output_format: 'wav', use_cache: false }, 20000); return r.ok && /^audio\//.test(r.headers.get('content-type') ?? '') ? Buffer.from(await r.arrayBuffer()) : null;
    } catch { return null; } finally { if (id) await fetch(`${url}/api/voices/custom/${id}`, { method: 'DELETE', signal: AbortSignal.timeout(3000) }).catch(() => {}); }
  };
  return {
    async state() { if (await there()) return 'on'; return start() ? 'waking' : 'none'; },
    async speak({ speaker, text, emotion, voice } = {}) {
      if (voice && typeof voice === 'object' && typeof text === 'string' && text.trim() && text.length <= LONGEST + 30) { const r = line.then(() => own({ voice, text, emotion })); line = r.catch(() => {}); return r; }
      if (!SPEAKER.test(speaker ?? '') || typeof text !== 'string' || !text.trim() || text.length > LONGEST) return null;
      try {
        const r = await fetch(`${url}/api/game/speak`, { method: 'POST', headers: { 'content-type': 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(20000), body: JSON.stringify({ speaker, text, emotion: SPEAKER.test(emotion ?? '') ? emotion : null, engine: 'realtime', output_format: 'wav', use_cache: true }) });
        if (!r.ok || !/^audio\//.test(r.headers.get('content-type') ?? '')) return null; const b = Buffer.from(await r.arrayBuffer()); return b.length > 44 && b.length < 2e7 ? b : null;
      } catch { return null; }
    },
    stop() { const c = child; child = null; c?.kill(); },
  };
}
/** GET /voice: is it there? POST /voice: say this. Only for the game's own page on this computer. */
export function serveStudio(req, res, studio) {
  const say = (code, o) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o)), host = (req.headers.host ?? '').replace(/:\d+$/, ''); if (req.headers['x-tony-squawk'] !== 'voice' || !['localhost', '127.0.0.1'].includes(host)) return say(403, {});
  if (req.method === 'GET') return studio.state().then((state) => say(200, { state })); if (req.method !== 'POST') return say(405, {}); const parts = []; let size = 0;
  req.on('data', (d) => { size += d.length; if (size > 4000) { say(413, {}); req.destroy(); } else parts.push(d); });
  req.on('end', async () => { let o = null; try { o = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { /* not for us */ } const b = o && await studio.speak(o); if (res.headersSent) return; if (b) res.writeHead(200, { 'content-type': 'audio/wav', 'cache-control': 'no-store' }).end(b); else say(404, {}); });
}
