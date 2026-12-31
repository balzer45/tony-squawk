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
const ANSI_RE = /\x1b\[[0-9;]*[a-zA-Z]/g;
const cleanLine = (s) => String(s ?? '').replace(ANSI_RE, '').replace(/\s+/g, ' ').trim().slice(0, 140);
/** Extracts a fractional stage progress (0..1) and human-readable detail from git/pip/voxforge output lines. */
export function parseProgressLine(raw, stage = '') {
  const line = cleanLine(raw);
  if (!line) return null;
  if (stage === 'clone') {
    const rec = /Receiving objects:\s*(\d+)%/i.exec(line);
    if (rec) return { fraction: 0.1 + 0.7 * (Number(rec[1]) / 100), detail: line };
    const res = /Resolving deltas:\s*(\d+)%/i.exec(line);
    if (res) return { fraction: 0.8 + 0.15 * (Number(res[1]) / 100), detail: line };
    const upd = /Updating files:\s*(\d+)%/i.exec(line);
    if (upd) return { fraction: 0.95 + 0.05 * (Number(upd[1]) / 100), detail: line };
    return { fraction: null, detail: line };
  }
  if (stage === 'pip') {
    if (/^Successfully installed\b/i.test(line)) return { fraction: 0.98, detail: line };
    if (/^Installing collected packages/i.test(line)) return { fraction: 0.85, detail: line };
    if (/^(Collecting|Downloading|Using cached|Building wheel|Requirement already satisfied)\b/i.test(line)) return { fraction: null, detail: line, stepBump: true };
    return { fraction: null, detail: line };
  }
  return { fraction: null, detail: line };
}
/** Estimates remaining setup seconds from progress (0..1) and elapsed seconds, clamped to realistic bounds. */
export function estimateRemainingSec(progress, elapsedSec, status) {
  if (!['downloading', 'installing', 'starting'].includes(status)) return null;
  const p = Math.max(0.02, Math.min(0.99, Number(progress) || 0.02));
  const elapsed = Math.max(0, Number(elapsedSec) || 0);
  const baselineTotal = 180;
  const baselineRem = baselineTotal * (1 - p);
  if (elapsed < 8 || p < 0.12) return Math.max(5, Math.round(baselineRem));
  const observedRem = (elapsed / p) * (1 - p);
  const weight = Math.min(0.85, Math.max(0.2, (p - 0.1) / 0.6));
  return Math.max(3, Math.min(900, Math.round(observedRem * weight + baselineRem * (1 - weight))));
}
/** Runs a child command to completion, streaming stdout/stderr lines to onLine and rejecting on non-zero exit or abort. */
function runWait(cmd, args, opts = {}, signal = null, onLine = null) {
  return new Promise((ok, no) => {
    if (signal?.aborted) return no(new Error('Cancelled.'));
    let errText = '', outBuf = '', errBuf = '', done = false;
    const p = spawn(cmd, args, { windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], ...opts });
    const pump = (buf, chunk) => {
      const parts = (buf + chunk.toString('utf8')).split(/[\r\n]+/);
      const rest = parts.pop() ?? '';
      if (onLine) for (const line of parts) { const c = cleanLine(line); if (c) onLine(c); }
      return rest;
    };
    p.stdout?.on('data', (d) => { outBuf = pump(outBuf, d); });
    p.stderr?.on('data', (d) => {
      if (errText.length < 1500) errText += d.toString('utf8');
      errBuf = pump(errBuf, d);
    });
    const finish = (fn, val) => { if (done) return; done = true; clearTimeout(timer); signal?.removeEventListener('abort', onAbort); fn(val); };
    const onAbort = () => { try { p.kill(); } catch { /* gone */ } finish(no, new Error('Cancelled.')); };
    const timer = opts.timeoutMs ? setTimeout(() => { try { p.kill(); } catch { /* gone */ } finish(no, new Error(`${cmd} timed out after ${Math.round(opts.timeoutMs / 1000)}s`)); }, opts.timeoutMs) : 0;
    signal?.addEventListener('abort', onAbort, { once: true });
    p.on('error', (e) => finish(no, e));
    p.on('exit', (code) => {
      if (onLine) { const a = cleanLine(outBuf), b = cleanLine(errBuf); if (a) onLine(a); if (b) onLine(b); }
      if (code === 0) finish(ok);
      else finish(no, new Error(errText.trim().split('\n').slice(-2).join(' ') || `${cmd} exited with code ${code}`));
    });
  });
}
/** Finds a working Python 3.10+ command on this machine (checks Homebrew/Python.org first on macOS to avoid xcrun shims). */
async function findPython(env, signal) {
  const candidates = process.platform === 'win32'
    ? [['py', ['-3']], ['python', []], ['python3', []]]
    : process.platform === 'darwin'
      ? [
          ['/opt/homebrew/bin/python3.13', []], ['/opt/homebrew/bin/python3.12', []], ['/opt/homebrew/bin/python3.11', []], ['/opt/homebrew/bin/python3.10', []], ['/opt/homebrew/bin/python3', []],
          ['/usr/local/bin/python3', []], ['/Library/Frameworks/Python.framework/Versions/Current/bin/python3', []],
          ['python3', []], ['python', []],
        ]
      : [['python3', []], ['python', []]];
  for (const [cmd, pre] of candidates) {
    if (cmd.startsWith('/') && !existsSync(cmd)) continue;
    try { await runWait(cmd, [...pre, '-c', 'import sys; assert sys.version_info >= (3, 10)'], { env: pathFor(env), timeoutMs: 8000 }, signal); return [cmd, pre]; } catch { /* try next */ }
  }
  return null;
}
/** The studio as the server sees it. state(): 'none', 'waking' or 'on'. speak(): a finished recording, or null. */
const VERIFY_VOICE = { blend: { bm_george: 0.65, am_michael: 0.35 }, speed: 1.02, pitch: 0, low: true, british: false };
export function createStudio(root, { url = process.env.VOXFORGE_URL || 'http://127.0.0.1:7860', env = process.env, run = spawn, repoUrl = REPO_URL, ask = fetch } = {}) {
  let child = null, dir, failed = false, level = false, line = Promise.resolve(), verified = null, verifying = null; const port = new URL(url).port || '80';
  let setupJob = null, setup = { status: 'idle', step: '', progress: 0, error: '', detail: '', logs: [], startedAt: 0, updatedAt: 0, elapsedSec: 0, etaSec: null };
  const pushLog = (msg) => {
    const c = cleanLine(msg);
    if (!c) return;
    setup.detail = c;
    setup.updatedAt = Date.now();
    const elapsed = setup.startedAt ? Math.max(0, Math.round((setup.updatedAt - setup.startedAt) / 1000)) : 0;
    const stamp = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(elapsed % 60).padStart(2, '0')}`;
    const entry = `[${stamp}] ${c}`;
    if (setup.logs.at(-1) !== entry) { setup.logs.push(entry); if (setup.logs.length > 16) setup.logs.shift(); }
    setup.elapsedSec = elapsed;
    setup.etaSec = estimateRemainingSec(setup.progress, elapsed, setup.status);
  };
  const setStage = (status, step, progress, detail = '') => {
    const now = Date.now();
    setup.status = status;
    setup.step = step;
    setup.progress = Math.max(status === 'idle' ? 0 : setup.progress, progress);
    setup.error = '';
    setup.updatedAt = now;
    setup.elapsedSec = setup.startedAt ? Math.max(0, Math.round((now - setup.startedAt) / 1000)) : 0;
    setup.etaSec = estimateRemainingSec(setup.progress, setup.elapsedSec, status);
    pushLog(detail || step);
  };
  const health = async () => { try { const r = await ask(`${url}/api/health`, { signal: AbortSignal.timeout(900), redirect: 'error' }), o = r.ok ? await r.json() : null; return o?.status === 'ok' && Number.isFinite(o.voices) ? o : null; } catch { return null; } };
  const there = async () => !!(await health());
  const start = (online = false, onLog = null) => {
    dir = dir === undefined ? findStudio(root, env) : dir; if (!dir) return false; if (child) return true; if (failed) return false;
    const childEnv = online ? pathFor(env) : { ...pathFor(env), HF_HUB_OFFLINE: '1', TRANSFORMERS_OFFLINE: '1' };
    child = run(path.join(dir, ...PROGRAM), ['serve', '--host', '127.0.0.1', '--port', port], { cwd: dir, stdio: onLog ? ['ignore', 'pipe', 'pipe'] : 'ignore', windowsHide: true, env: childEnv });
    if (onLog) {
      const wire = (s) => { let buf = ''; s?.on('data', (d) => { const parts = (buf + d.toString('utf8')).split(/[\r\n]+/); buf = parts.pop() ?? ''; for (const l of parts) { const c = cleanLine(l); if (c) onLog(c); } }); };
      wire(child.stdout); wire(child.stderr);
    }
    child.on('error', () => { child = null; failed = true; }); child.on('exit', () => { child = null; failed = true; }); return true;   // one that gives up is not tried again until the game is started again
  };
  const post = (at, o, ms) => ask(`${url}${at}`, { method: 'POST', headers: { 'content-type': 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(ms), body: JSON.stringify(o) });
  /** A line in the voice of one bird: the studio is lent a voice for as long as the line takes, and has it taken away again. One at a time. A studio that cannot move a voice up or down (no ffmpeg) still has the mix and the pace. A mood moves it, too. */
  const own = async (o) => { const flat = () => lent({ ...o, emotion: null }, 0); if (level) return flat(); const b = await lent(o, o.voice.pitch); if (b || !(o.voice.pitch || o.emotion)) return b; const c = await flat(); level = !!c; return c; };
  const lent = async ({ voice: v, text, emotion }, pitch) => {
    const n = (x, lo, hi, d) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d), mix = Object.entries(v.blend ?? {}).filter(([k, w]) => /^[ab][fm]_[a-z]{2,12}$/.test(k) && w > 0 && w <= 1).slice(0, 3); if (!mix.length) return null; let id = null;
    try {
      const m = await post('/api/voices/custom', { name: 'Tony Squawk bird', gender: v.low ? 'male' : 'female', accent: v.british ? 'British' : 'American', lang: v.british ? 'en-gb' : 'en-us', kokoro_blend: Object.fromEntries(mix), acoustic: { speed: n(v.speed, 0.7, 1.4, 1), pitch_semitones: n(pitch, -4, 4, 0) } }, 4000); id = m.ok ? (await m.json())?.id : null; if (!SPEAKER.test(id ?? '')) return null;
      const r = await post('/api/game/speak', { speaker: id, text, emotion: SPEAKER.test(emotion ?? '') ? emotion : null, engine: 'realtime', output_format: 'wav', use_cache: false }, 20000); return r.ok && /^audio\//.test(r.headers.get('content-type') ?? '') ? Buffer.from(await r.arrayBuffer()) : null;
    } catch { return null; } finally { if (id) await ask(`${url}/api/voices/custom/${id}`, { method: 'DELETE', signal: AbortSignal.timeout(3000) }).catch(() => {}); }
  };
  /** Automatically downloads and sets up VoxForge Studio in ~/.voxforge-studio, then starts it. */
  function install() {
    if (setupJob) return setupSnapshot();
    const stop = new AbortController(), now = Date.now();
    setup = { status: 'downloading', step: 'Checking for VoxForge Studio…', progress: 0.04, error: '', detail: 'Checking local VoxForge Studio installation…', logs: [], startedAt: now, updatedAt: now, elapsedSec: 0, etaSec: estimateRemainingSec(0.04, 0, 'downloading') };
    pushLog('Checking for existing VoxForge Studio…');
    const mine = (setupJob = { stop });
    (async () => {
      if (await there()) { setStage('ready', 'VoxForge Studio is running.', 1, 'Connected to running VoxForge Studio.'); return; }
      const existing = findStudio(root, env);
      const target = existing || studioHome(env);
      if (!isStudio(target)) {
        setStage('downloading', 'Checking Python 3.10+…', 0.08, 'Looking for Python 3.10+…');
        const py = await findPython(env, stop.signal);
        if (!py) throw new Error('Python 3.10+ is required to install VoxForge Studio.');
        const [pyCmd, pyPre] = py;
        pushLog(`Found Python (${[pyCmd, ...pyPre].join(' ')})`);
        if (!existsSync(path.join(target, 'voxforge', 'game_bridge.py'))) {
          setStage('downloading', 'Downloading VoxForge Studio…', 0.12, 'Cloning repository…');
          mkdirSync(path.dirname(target), { recursive: true });
          try {
            await runWait('git', ['clone', '--depth', '1', '--progress', repoUrl, target], { env: pathFor(env) }, stop.signal, (l) => {
              const parsed = parseProgressLine(l, 'clone');
              if (parsed?.fraction != null) setup.progress = Math.max(setup.progress, 0.12 + parsed.fraction * 0.26);
              pushLog(parsed?.detail ?? l);
            });
          } catch (e) {
            throw new Error(e?.code === 'ENOENT' ? 'Git is required to download VoxForge Studio automatically.' : `Could not download VoxForge Studio: ${e.message}`);
          }
        }
        setStage('installing', 'Creating Python environment…', 0.4, 'Creating .venv…');
        await runWait(pyCmd, [...pyPre, '-m', 'venv', '.venv'], { cwd: target, env: pathFor(env) }, stop.signal, (l) => pushLog(l));
        const pip = path.join(target, ...(process.platform === 'win32' ? ['.venv', 'Scripts', 'pip.exe'] : ['.venv', 'bin', 'pip']));
        setStage('installing', 'Installing voice engine packages…', 0.48, 'Running pip install…');
        let pipTicks = 0;
        const onPipLine = (lo, hi) => (l) => {
          const parsed = parseProgressLine(l, 'pip');
          if (parsed?.fraction != null) setup.progress = Math.max(setup.progress, lo + parsed.fraction * (hi - lo));
          else if (parsed?.stepBump) { pipTicks++; setup.progress = Math.max(setup.progress, Math.min(hi - 0.02, lo + (hi - lo) * (1 - Math.exp(-pipTicks / 18)))); }
          pushLog(parsed?.detail ?? l);
        };
        if (existsSync(path.join(target, 'requirements.txt'))) {
          await runWait(pip, ['install', '--progress-bar', 'off', '-r', 'requirements.txt'], { cwd: target, env: pathFor(env) }, stop.signal, onPipLine(0.48, 0.8));
        }
        setStage('installing', 'Installing VoxForge Studio package…', 0.81, 'Installing voxforge package…');
        await runWait(pip, ['install', '--progress-bar', 'off', '-e', '.'], { cwd: target, env: pathFor(env) }, stop.signal, onPipLine(0.81, 0.88));
        if (!isStudio(target)) throw new Error('VoxForge Studio finished installing, but its executable was not found.');
      }
      setStage('starting', 'Starting VoxForge Studio…', 0.9, 'Launching local voice server…');
      dir = target; failed = false;
      start(true, (l) => { if (setupJob === mine) pushLog(l); });
      for (let i = 0; i < 120 && !stop.signal.aborted; i++) {
        if (await there()) {
          setStage('starting', 'Verifying Kokoro realtime voice AI…', 0.96, 'Running test voice synthesis…');
          const v = await verify(true);
          if (!v.ok) throw new Error(v.reason || 'VoxForge Studio is running, but the Kokoro realtime voice AI did not respond.');
          setStage('ready', 'VoxForge Studio & Kokoro voice AI ready.', 1, 'Voice AI verified and ready.');
          return;
        }
        setup.progress = Math.max(setup.progress, 0.9 + (i / 120) * 0.05);
        if (i % 4 === 0) { setup.elapsedSec = Math.max(0, Math.round((Date.now() - setup.startedAt) / 1000)); setup.etaSec = estimateRemainingSec(setup.progress, setup.elapsedSec, setup.status); }
        await new Promise((ok) => setTimeout(ok, 500));
      }
      if (!stop.signal.aborted) throw new Error('VoxForge Studio installed, but did not finish starting in time. Try launching the game again.');
    })().catch((e) => {
      if (stop.signal.aborted) setup = { status: 'idle', step: '', progress: 0, error: '', detail: '', logs: [], startedAt: 0, updatedAt: 0, elapsedSec: 0, etaSec: null };
      else { setup.status = 'error'; setup.error = e?.message || 'Setup failed.'; setup.etaSec = null; pushLog(`Error: ${setup.error}`); }
    }).finally(() => { if (setupJob === mine) setupJob = null; });
    return setupSnapshot();
  }
  const setupSnapshot = () => {
    const elapsedSec = setup.startedAt && ['downloading', 'installing', 'starting'].includes(setup.status) ? Math.max(0, Math.round((Date.now() - setup.startedAt) / 1000)) : setup.elapsedSec;
    return { ...setup, logs: [...setup.logs], elapsedSec, etaSec: estimateRemainingSec(setup.progress, elapsedSec, setup.status) };
  };
  /** Verifies that VoxForge Studio is running with the Kokoro realtime voice AI model downloaded and able to speak. */
  async function verify(force = false) {
    if (verified?.ok && !force) return verified;
    if (verifying && !force) return verifying;
    verifying = (async () => {
      const h = await health();
      if (!h) {
        verified = null;
        const st = start() ? 'waking' : 'none';
        return { ok: false, state: st, engine: 'kokoro-realtime', reason: st === 'waking' ? 'VoxForge Studio is starting up.' : 'VoxForge Studio is not installed.' };
      }
      if (h.voices <= 0) {
        verified = { ok: false, state: 'on', engine: 'kokoro-realtime', reason: 'VoxForge Studio has no voices loaded. Download the Kokoro voice AI model.' };
        return verified;
      }
      const engines = Array.isArray(h.engines) ? h.engines.map((e) => String(e).toLowerCase()) : null;
      if (engines && engines.length && !engines.some((e) => e.includes('realtime') || e.includes('kokoro'))) {
        verified = { ok: false, state: 'on', engine: 'kokoro-realtime', reason: 'Kokoro realtime voice engine is missing in VoxForge Studio.' };
        return verified;
      }
      const sample = await (async () => { const r = line.then(() => own({ voice: VERIFY_VOICE, text: 'Ready.', emotion: null })); line = r.catch(() => {}); return r; })();
      if (sample && sample.length > 44) {
        verified = { ok: true, state: 'on', engine: 'kokoro-realtime', voices: h.voices, reason: '' };
        return verified;
      }
      verified = { ok: false, state: 'on', engine: 'kokoro-realtime', voices: h.voices, reason: 'VoxForge Studio is running, but the Kokoro realtime voice AI model is not downloaded or failed to synthesize.' };
      return verified;
    })().finally(() => { verifying = null; });
    return verifying;
  }
  return {
    async state() { if (await there()) return 'on'; verified = null; return start() ? 'waking' : 'none'; },
    verify,
    setup: setupSnapshot,
    install,
    cancelInstall() { setupJob?.stop.abort(); return setupSnapshot(); },
    async speak({ speaker, text, emotion, voice } = {}) {
      if (voice && typeof voice === 'object' && typeof text === 'string' && text.trim() && text.length <= LONGEST + 30) { const r = line.then(() => own({ voice, text, emotion })); line = r.catch(() => {}); return r; }
      if (!SPEAKER.test(speaker ?? '') || typeof text !== 'string' || !text.trim() || text.length > LONGEST) return null;
      try {
        const r = await ask(`${url}/api/game/speak`, { method: 'POST', headers: { 'content-type': 'application/json' }, redirect: 'error', signal: AbortSignal.timeout(20000), body: JSON.stringify({ speaker, text, emotion: SPEAKER.test(emotion ?? '') ? emotion : null, engine: 'realtime', output_format: 'wav', use_cache: true }) });
        if (!r.ok || !/^audio\//.test(r.headers.get('content-type') ?? '')) return null; const b = Buffer.from(await r.arrayBuffer()); return b.length > 44 && b.length < 2e7 ? b : null;
      } catch { return null; }
    },
    stop() { setupJob?.stop.abort(); verified = null; const c = child; child = null; c?.kill(); },
  };
}
/** GET /voice: is it there? POST /voice: say this. GET/POST /voice/setup: download & install VoxForge Studio. Only for the game's own page on this computer. */
export function serveStudio(req, res, studio) {
  const say = (code, o) => { if (!res.headersSent) res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o)); }, host = (req.headers.host ?? '').replace(/:\d+$/, ''); if (req.headers['x-tony-squawk'] !== 'voice' || !['localhost', '127.0.0.1'].includes(host)) return say(403, {});
  const isSetup = (req.url ?? '').startsWith('/voice/setup');
  if (isSetup) {
    if (req.method === 'GET') {
      const cur = studio.setup();
      if (['downloading', 'installing', 'starting'].includes(cur.status)) {
        return say(200, { ...cur, state: 'none', voiceOk: false, voiceEngine: 'kokoro-realtime', voiceReason: '' });
      }
      const wantsVerify = (req.url ?? '').includes('verify=1');
      if (wantsVerify && typeof studio.verify === 'function') {
        return studio.verify().then((v) => say(200, { ...studio.setup(), state: v.state, voiceOk: v.ok, voiceEngine: v.engine, voiceReason: v.reason ?? '' }));
      }
      return studio.state().then((state) => say(200, { ...studio.setup(), state }));
    }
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
