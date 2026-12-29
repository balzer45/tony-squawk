// VoxForge Studio (github.com/balzer45/voxforge-studio) beside the game: a voice studio on this computer that says what nobody could record, such as the names players give their birds.
//   Nothing here is needed to play. If the studio is not on this computer, the game is as it always was. It is only looked for and started when the game's own page asks for it.
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, realpathSync } from 'node:fs';
import { homedir } from 'node:os';
import path from 'node:path';
const PROGRAM = process.platform === 'win32' ? ['.venv', 'Scripts', 'voxforge.exe'] : ['.venv', 'bin', 'voxforge'], LONGEST = 220, SPEAKER = /^[a-z0-9_-]{1,40}$/;
const REPO_URL = 'https://github.com/balzer45/voxforge-studio';
/** Where programs live. A game that is opened by its icon on a Mac is not told about Homebrew's folder, and the studio needs ffmpeg from there to move a voice up or down. */
export const pathFor = (env, os = process.platform) => (os === 'win32' ? env : { ...env, PATH: [...new Set([...(env.PATH ?? '').split(':').filter(Boolean), '/opt/homebrew/bin', '/usr/local/bin', '/usr/bin', '/bin'])].join(':') });
const isStudio = (dir) => existsSync(path.join(dir, 'voxforge', 'game_bridge.py')) && existsSync(path.join(dir, ...PROGRAM));
/** Default folder when Tony Squawk installs VoxForge Studio automatically. */
export const studioHome = (env = process.env, home = homedir()) => env.TONY_VOXFORGE_INSTALL || path.join(home, '.voxforge-studio');
/** The studio's folder, or null. VOXFORGE_DIR names it, or "off" leaves it alone. Otherwise beside the game, behind its own command, and, except on a Mac (which asks about each of these folders), in the usual places. */
export function findStudio(root, env = process.env, home = homedir()) {
  if (env.VOXFORGE_DIR) return env.VOXFORGE_DIR !== 'off' && isStudio(env.VOXFORGE_DIR) ? env.VOXFORGE_DIR : null;
  if (env.TONY_VOXFORGE_INSTALL && isStudio(env.TONY_VOXFORGE_INSTALL)) return env.TONY_VOXFORGE_INSTALL;
  try { for (let d = path.dirname(realpathSync(path.join(home, '.local', 'bin', 'voxforge'))), i = 0; i < 4; i++, d = path.dirname(d)) if (isStudio(d)) return d; } catch { /* no such command */ }
  for (const d of ['voxforge-studio', '.voxforge-studio']) if (isStudio(path.join(home, d))) return path.join(home, d);
  for (const d of [path.dirname(root), ...(process.platform === 'darwin' ? [] : [home, ...['Documents', 'Downloads', 'Desktop', 'Games'].map((x) => path.join(home, x))])]) { try { for (const x of readdirSync(d, { withFileTypes: true })) if (x.isDirectory() && isStudio(path.join(d, x.name))) return path.join(d, x.name); } catch { /* not a folder of ours */ } }
  return null;
}
/** Runs a child command to completion, rejecting on non-zero exit or abort. */
function runWait(cmd, args, opts = {}, signal = null) {
  return new Promise((ok, no) => {
    if (signal?.aborted) return no(new Error('Cancelled.'));
    let errText = '';
    const p = spawn(cmd, args, { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'], ...opts });
    p.stderr?.on('data', (d) => { if (errText.length < 1500) errText += d.toString('utf8'); });
    const onAbort = () => { try { p.kill(); } catch { /* gone */ } no(new Error('Cancelled.')); };
    signal?.addEventListener('abort', onAbort, { once: true });
    p.on('error', (e) => { signal?.removeEventListener('abort', onAbort); no(e); });
    p.on('exit', (code) => { signal?.removeEventListener('abort', onAbort); if (code === 0) ok(); else no(new Error(errText.trim().split('\n').slice(-2).join(' ') || `${cmd} exited with code ${code}`)); });
  });
}
/** Finds a working Python 3 command on this machine. */
async function findPython(env, signal) {
  const candidates = process.platform === 'win32' ? [['py', ['-3']], ['python', []], ['python3', []]] : [['python3', []], ['python', []]];
  for (const [cmd, pre] of candidates) {
    try { await runWait(cmd, [...pre, '-c', 'import sys; assert sys.version_info >= (3, 10)'], { env: pathFor(env) }, signal); return [cmd, pre]; } catch { /* try next */ }
  }
  return null;
}
/** The studio as the server sees it. state(): 'none', 'waking' or 'on'. speak(): a finished recording, or null. */
export function createStudio(root, { url = process.env.VOXFORGE_URL || 'http://127.0.0.1:7860', env = process.env, run = spawn, repoUrl = REPO_URL } = {}) {
  let child = null, dir, failed = false, level = false, line = Promise.resolve(); const port = new URL(url).port || '80';
  let setupJob = null, setup = { status: 'idle', step: '', progress: 0, error: '' };
  const there = async () => { try { const r = await fetch(`${url}/api/health`, { signal: AbortSignal.timeout(900), redirect: 'error' }), o = r.ok ? await r.json() : null; return o?.status === 'ok' && Number.isFinite(o.voices); } catch { return false; } };
  const start = (online = false) => {
    dir = dir === undefined ? findStudio(root, env) : dir; if (!dir) return false; if (child) return true; if (failed) return false;
    const childEnv = online ? pathFor(env) : { ...pathFor(env), HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1' };
    child = run(path.join(dir, ...PROGRAM), ['serve', '--host', '127.0.0.1', '--port', port], { cwd: dir, stdio: 'ignore', windowsHide: true, env: childEnv });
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
  /** Automatically downloads and sets up VoxForge Studio in ~/.voxforge-studio, then starts it. */
  function install() {
    if (setupJob) return setup;
    const stop = new AbortController();
    setup = { status: 'downloading', step: 'Checking for VoxForge Studio…', progress: 0.05, error: '' };
    const mine = (setupJob = { stop });
    (async () => {
      if (await there()) { setup = { status: 'ready', step: 'VoxForge Studio is running.', progress: 1, error: '' }; return; }
      const existing = findStudio(root, env);
      const target = existing || studioHome(env);
      if (!isStudio(target)) {
        const py = await findPython(env, stop.signal);
        if (!py) throw new Error('Python 3.10+ is required to install VoxForge Studio.');
        const [pyCmd, pyPre] = py;
        if (!existsSync(path.join(target, 'voxforge', 'game_bridge.py'))) {
          setup = { status: 'downloading', step: 'Downloading VoxForge Studio…', progress: 0.2, error: '' };
          mkdirSync(path.dirname(target), { recursive: true });
          try {
            await runWait('git', ['clone', '--depth', '1', repoUrl, target], { env: pathFor(env) }, stop.signal);
          } catch (e) {
            throw new Error(e?.code === 'ENOENT' ? 'Git is required to download VoxForge Studio automatically.' : `Could not download VoxForge Studio: ${e.message}`);
          }
        }
        setup = { status: 'installing', step: 'Creating Python environment…', progress: 0.5, error: '' };
        await runWait(pyCmd, [...pyPre, '-m', 'venv', '.venv'], { cwd: target, env: pathFor(env) }, stop.signal);
        const pip = path.join(target, ...(process.platform === 'win32' ? ['.venv', 'Scripts', 'pip.exe'] : ['.venv', 'bin', 'pip']));
        setup = { status: 'installing', step: 'Installing voice engine (this may take a couple minutes)…', progress: 0.68, error: '' };
        if (existsSync(path.join(target, 'requirements.txt'))) await runWait(pip, ['install', '-r', 'requirements.txt'], { cwd: target, env: pathFor(env) }, stop.signal);
        await runWait(pip, ['install', '-e', '.'], { cwd: target, env: pathFor(env) }, stop.signal);
        if (!isStudio(target)) throw new Error('VoxForge Studio finished installing, but its executable was not found.');
      }
      setup = { status: 'starting', step: 'Starting VoxForge Studio…', progress: 0.9, error: '' };
      dir = target; failed = false;
      start(true);
      for (let i = 0; i < 120 && !stop.signal.aborted; i++) {
        if (await there()) { setup = { status: 'ready', step: 'VoxForge Studio is ready.', progress: 1, error: '' }; return; }
        await new Promise((ok) => setTimeout(ok, 500));
      }
      if (!stop.signal.aborted) throw new Error('VoxForge Studio installed, but did not finish starting in time. Try launching the game again.');
    })().catch((e) => {
      setup = stop.signal.aborted ? { status: 'idle', step: '', progress: 0, error: '' } : { status: 'error', step: '', progress: 0, error: e?.message || 'Setup failed.' };
    }).finally(() => { if (setupJob === mine) setupJob = null; });
    return setup;
  }
  return {
    async state() { if (await there()) return 'on'; return start() ? 'waking' : 'none'; },
    setup() { return { ...setup }; },
    install,
    cancelInstall() { setupJob?.stop.abort(); return { ...setup }; },
    async speak({ speaker, text, emotion, voice } = {}) {
      if (voice && typeof voice === 'object' && typeof text === 'string' && text.trim() && text.length <= LONGEST + 30) { const r = line.then(() => own({ voice, text, emotion })); line = r.catch(() => {}); return r; }
      if (!SPEAKER.test(speaker ?? '') || typeof text !== 'string' || !text.trim() || text.length > LONGEST) return null;
      try {
        const r = await fetch(`${url}/api/game/speak`, { method: 'POST', headers: { 'content-type': 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(20000), body: JSON.stringify({ speaker, text, emotion: SPEAKER.test(emotion ?? '') ? emotion : null, engine: 'realtime', output_format: 'wav', use_cache: true }) });
        if (!r.ok || !/^audio\//.test(r.headers.get('content-type') ?? '')) return null; const b = Buffer.from(await r.arrayBuffer()); return b.length > 44 && b.length < 2e7 ? b : null;
      } catch { return null; }
    },
    stop() { setupJob?.stop.abort(); const c = child; child = null; c?.kill(); },
  };
}
/** GET /voice: is it there? POST /voice: say this. GET/POST /voice/setup: download & install VoxForge Studio. Only for the game's own page on this computer. */
export function serveStudio(req, res, studio) {
  const say = (code, o) => { if (!res.headersSent) res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o)); }, host = (req.headers.host ?? '').replace(/:\d+$/, ''); if (req.headers['x-tony-squawk'] !== 'voice' || !['localhost', '127.0.0.1'].includes(host)) return say(403, {});
  const isSetup = (req.url ?? '').startsWith('/voice/setup');
  if (isSetup) {
    if (req.method === 'GET') return studio.state().then((state) => say(200, { ...studio.setup(), state }));
    if (req.method !== 'POST') return say(405, {});
    const parts = []; let size = 0;
    req.on('data', (d) => { size += d.length; if (size > 4000) { say(413, {}); req.destroy(); } else parts.push(d); });
    req.on('end', () => { let o = null; try { o = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { /* ignore */ } if (o?.do === 'install') return say(200, studio.install()); if (o?.do === 'cancel') return say(200, studio.cancelInstall()); say(400, {}); });
    return;
  }
  if (req.method === 'GET') return studio.state().then((state) => say(200, { state })); if (req.method !== 'POST') return say(405, {}); const parts = []; let size = 0;
  req.on('data', (d) => { size += d.length; if (size > 4000) { say(413, {}); req.destroy(); } else parts.push(d); });
  req.on('end', async () => { let o = null; try { o = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { /* not for us */ } const b = o && await studio.speak(o); if (res.headersSent) return; if (b) res.writeHead(200, { 'content-type': 'audio/wav', 'cache-control': 'no-store' }).end(b); else say(404, {}); });
}
