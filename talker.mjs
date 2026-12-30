// A small language model on this computer, for typed talks with the birds of the open world. Nothing that is typed ever leaves the computer.
//   It is not part of the game's download: a player who wants it presses a button (POST /chat { do: 'get' }), sees how much it is, and it is fetched once, checked, and kept beside the saves, where updates do not touch it.
//   Two things are fetched: llama.cpp (MIT), the program that runs it, and Qwen3.5 2B or 4B (Apache 2.0), the model. Both are pinned: another file than the one that was tested is thrown away.
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createWriteStream, existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import net from 'node:net';
import os from 'node:os';
import path from 'node:path';
import { savesHome } from './saves.mjs';
const LLAMA = 'b13368', FROM = `https://github.com/ggml-org/llama.cpp/releases/download/${LLAMA}/llama-${LLAMA}-bin-`;
export const PROGRAMS = {
  'darwin-arm64': ['macos-arm64.tar.gz', 17629551, '615d610946ca893197d29d6fe4fced29db4a65aafc06c6883617902cdf8b066c'],
  'linux-x64': ['ubuntu-x64.tar.gz', 24501903, '20bc773e5520fd593df1cd7f51d9845f4b7e565296fbda940db739727358ba83'],
  'linux-arm64': ['ubuntu-arm64.tar.gz', 19904357, 'd8d87879ea308f4f3e6bfcd2ed2b913e39da20d1da890958607be6aa51494580'],
  'win32-x64': ['win-cpu-x64.zip', 27446602, '6ddc1b22f4d41c191097cb1474e6ccc64d76f006c2b178cb04c61e64cddc103f'],
};
export const MODEL = { file: 'Qwen3.5-2B-Q4_K_M.gguf', url: 'https://huggingface.co/unsloth/Qwen3.5-2B-GGUF/resolve/f6d5376be1edb4d416d56da11e5397a961aca8ae/Qwen3.5-2B-Q4_K_M.gguf', size: 1280835840, sha: 'aaf42c8b7c3cab2bf3d69c355048d4a0ee9973d48f16c731c0520ee914699223' };
export const LARGE = { file: 'Qwen3.5-4B-Q4_K_M.gguf', url: 'https://huggingface.co/unsloth/Qwen3.5-4B-GGUF/resolve/1a02dbed1cdfe73efc3fa519c54126befb4faf68/Qwen3.5-4B-Q4_K_M.gguf', size: 2740937888, sha: '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4' };
const IDLE = 10 * 60e3, NEED = 3.2e9, exe = process.platform === 'win32' ? 'llama-server.exe' : 'llama-server', freePort = () => new Promise((ok, no) => { const d = net.createServer().on('error', no).listen(0, '127.0.0.1', () => { const { port } = d.address(); d.close(() => ok(port)); }); });
export const chatHome = (env = process.env) => env.TONY_CHAT || path.join(path.dirname(savesHome(env)), path.basename(savesHome(env)).replace(/saves$/, 'chat').replace(/^(?!.*chat$)(.*)$/, '$1-chat'));
/** Where the program is inside what was unpacked, or null. */
function programIn(dir) { try { for (const x of ['', ...readdirSync(dir, { withFileTypes: true }).filter((q) => q.isDirectory()).map((q) => q.name)]) for (const y of ['', 'bin']) { const f = path.join(dir, x, y, exe); if (existsSync(f)) return f; } } catch { /* nothing there */ } return null; }

export function createTalker({ dir = chatHome(), model = MODEL, program = PROGRAMS[`${process.platform}-${process.arch}`], from = FROM, run = spawn, memory = os.totalmem() } = {}) {
  let job = null, child = null, base = null, waking = null, rest = null, why = ''; const at = (f) => path.join(dir, f), mark = () => { try { return JSON.parse(readFileSync(at('ready.json'), 'utf8')); } catch { return null; } };
  const standard = model === MODEL; if (standard && mark()?.model === LARGE.sha && existsSync(at(LARGE.file))) model = LARGE;
  const ready = () => { const m = mark(); return m?.llama === LLAMA && m?.model === model.sha && existsSync(at(model.file)) && !!programIn(at('llama')); }, total = () => (program ? (job?.target ?? model).size + program[1] : 0);
  async function fetchFile(url, file, sha, signal) {
    const part = `${file}.part`, H = createHash('sha256'), r = await fetch(url, { signal }); if (!r.ok || !r.body) throw new Error(`The download was refused (${r.status}).`); const out = createWriteStream(part); let bad = null; out.on('error', (e) => { bad = e; });
    try { for await (const c of r.body) { if (bad) throw bad; H.update(c); job.got += c.length; if (!out.write(c)) await new Promise((ok) => { out.once('drain', ok); out.once('error', ok); }); } await new Promise((ok, no) => out.end((e) => (e || bad ? no(e ?? bad) : ok()))); if (H.digest('hex') !== sha) throw new Error('The file that arrived is not the right one.'); renameSync(part, file); } catch (e) { out.destroy(); rmSync(part, { force: true }); throw e; }
  }
  const unpack = (file, to) => new Promise((ok, no) => { mkdirSync(to, { recursive: true }); const p = spawn('tar', ['-xf', file, '-C', to], { stdio: 'ignore', windowsHide: true }); p.on('error', no); p.on('exit', (c) => (c ? no(new Error('It could not be unpacked.')) : ok())); });
  /** Fetches both, once. What is already here and whole is kept. */
  function get(target = model) {
    if (job || (target === model && ready()) || !program) return; const stop = new AbortController(); why = ''; job = { got: 0, stop, target }; const mine = job;
    (async () => {
      mkdirSync(dir, { recursive: true }); const pack = at(program[0]); if (!programIn(at('llama')) || mark()?.llama !== LLAMA) { rmSync(at('llama'), { recursive: true, force: true }); await fetchFile(from + program[0], pack, program[2], stop.signal); await unpack(pack, at('llama')); rmSync(pack, { force: true }); if (!programIn(at('llama'))) throw new Error('It could not be unpacked.'); } else job.got += program[1];
      if (mark()?.model === target.sha && existsSync(at(target.file)) && statSync(at(target.file)).size === target.size) job.got += target.size;
      else await fetchFile(target.url, at(target.file), target.sha, stop.signal);
      stop.signal.throwIfAborted();
      writeFileSync(at('ready.json'), JSON.stringify({ llama: LLAMA, model: target.sha })); sleep(); model = target;
    })().catch((e) => { why = stop.signal.aborted ? '' : e.code === 'ENOSPC' ? 'There is not enough room on the disk.' : /^(The|It) /.test(e.message) ? e.message : 'The download stopped. Is this computer online?'; }).finally(() => { if (job === mine) job = null; });
  }
  const sleep = () => { clearTimeout(rest); const c = child; child = null; base = null; waking = null; c?.kill(); };
  const again = () => { clearTimeout(rest); rest = setTimeout(sleep, IDLE); rest.unref?.(); };
  /** Starts the model, which takes a second or two, and lets it go again when nobody has talked for a while. */
  function wake() {
    if (job || !ready()) return Promise.resolve(false); again(); if (base) return Promise.resolve(true); if (waking) return waking;
    return (waking = (async () => {
      const f = programIn(at('llama')), port = await freePort(), url = `http://127.0.0.1:${port}`, cores = os.cpus().length, c = child = run(f, ['-m', at(model.file), '--host', '127.0.0.1', '--port', String(port), '-c', '6144', '-np', '2', '--jinja', '--reasoning-budget', '0', '-t', String(Math.max(2, Math.min(8, Math.floor(cores / 2) - 1))), '--no-webui'], { cwd: path.dirname(f), stdio: 'ignore', windowsHide: true });
      try { os.setPriority(c.pid, 5); } catch { /* it is only a courtesy to the game */ } let gone = false; c.on('error', () => { gone = true; }); c.on('exit', () => { gone = true; if (child === c) { child = null; base = null; waking = null; } });
      for (let i = 0; i < 240 && !gone; i++) { try { const r = await fetch(`${url}/health`, { signal: AbortSignal.timeout(800) }); if (r.ok) { if (child !== c) return false; base = url; waking = null; return true; } } catch { /* not yet */ } await new Promise((ok) => setTimeout(ok, 250)); }
      if (child === c) sleep(); waking = null; return false;
    })());
  }
  return {
    state: () => ({ state: !program ? 'never' : job ? 'getting' : ready() ? (base ? 'on' : 'ready') : 'none', got: job ? Math.min(1, job.got / total()) : 0, size: total(), short: memory < NEED * 2, large: model === LARGE, upgrade: standard && model !== LARGE && program ? LARGE.size + (ready() ? 0 : program[1]) : 0, why }),
    get: () => get(), upgrade: () => { if (standard) get(LARGE); }, wake, sleep,
    cancel() { job?.stop.abort(); }, remove() { job?.stop.abort(); sleep(); for (const f of ['llama', ...(standard ? [MODEL.file, LARGE.file, LARGE.file + '.part'] : []), model.file, `${model.file}.part`, 'ready.json', ...(program ? [program[0], `${program[0]}.part`] : [])]) rmSync(at(f), { recursive: true, force: true }); if (standard) model = MODEL; },
    /** One question to the model. Only what the game needs is passed on. */
    async ask(o, signal) {
      const M = Array.isArray(o?.messages) ? o.messages.slice(0, 40).filter((m) => ['system', 'user', 'assistant'].includes(m?.role) && typeof m.content === 'string').map(({ role, content }) => ({ role, content: content.slice(0, 4000) })) : [], n = (x, lo, hi, d) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d); if (!M.length || !await wake() || signal?.aborted) return null;
      try { const r = await fetch(`${base}/v1/chat/completions`, { method: 'POST', headers: { 'content-type': 'application/json' }, signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(45000)]) : AbortSignal.timeout(45000), body: JSON.stringify({ messages: M, max_tokens: n(o.max_tokens, 1, 120, 60), temperature: n(o.temperature, 0, 1.5, 0.7), top_p: n(o.top_p, 0.1, 1, 0.9), repeat_penalty: n(o.repeat_penalty, 1, 1.3, 1.05), cache_prompt: true, id_slot: o.slot === 1 ? 1 : 0, chat_template_kwargs: { enable_thinking: false }, ...(typeof o.grammar === 'string' ? { grammar: o.grammar.slice(0, 400) } : {}) }) }); if (!r.ok) return null; again(); const t = (await r.json())?.choices?.[0]?.message?.content; return typeof t === 'string' ? t : null; } catch { return null; }
    },
  };
}
/** Only the game's own page on this computer gets in. */
export function serveTalker(req, res, talker) {
  const say = (code, o) => { if (!res.headersSent) res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o)); }, host = (req.headers.host ?? '').replace(/:\d+$/, ''); if (req.headers['x-tony-squawk'] !== 'chat' || !['localhost', '127.0.0.1'].includes(host)) return say(403, {});
  if (req.method === 'GET') return say(200, talker.state()); if (req.method !== 'POST') return say(405, {}); const parts = []; let size = 0; req.on('data', (d) => { size += d.length; if (size > 60000) { say(413, {}); req.destroy(); } else parts.push(d); });
  req.on('end', async () => { let o = null; try { o = JSON.parse(Buffer.concat(parts).toString('utf8')); } catch { /* not for us */ } const act = o?.do; if (act === 'ask') {
      const stop = new AbortController(); res.once('close', () => stop.abort());
      const text = await talker.ask(o, stop.signal); if (!stop.signal.aborted) say(200, { text }); return;
    } if (act === 'wake') return say(200, { on: await talker.wake() }); if (['get', 'upgrade', 'cancel', 'remove'].includes(act)) { talker[act](); return say(200, talker.state()); } say(400, {}); });
}
