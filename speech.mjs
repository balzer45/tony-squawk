// The computer voices' store, for any Node server: fetches the model when somebody asks for it, checks every file against its fingerprint, and keeps finished clips so nothing is made twice.
//   import { createSpeech } from './speech.mjs'; const speech = createSpeech({ dir }); then hand it every request that starts with /speech.
//   GET /speech: what is there. POST /speech { get: 'big' | 'small' }, { stop: true }, { drop: true }. GET /speech/files/...: the model. GET and PUT /speech/clip/<id>: finished clips.
import { createHash } from 'node:crypto';
import { createReadStream, createWriteStream, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync, utimesSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
const HUB = 'https://huggingface.co', BIG = `${HUB}/ResembleAI/chatterbox-turbo-ONNX/resolve/d21799bd0354adb85e348b8a0442a8405110a2cf`, SMALL = `${HUB}/Masterx/chatterbox-nano-ONNX/resolve/dd54e272a5706eebebcd781d69cfb47463441218`, RUN = 'https://cdn.jsdelivr.net/npm/onnxruntime-web@1.31.1/dist';
/** [name, bytes, SHA-256, where it comes from]. Files with one fingerprint are kept once. */
const both = (from) => [['tokenizer.json', 3562272, '3f04e34bea22f9144d1a19151154095bc9ce0430bf421304f5797e716288a906', `${from}/tokenizer.json`], ['conditional_decoder_q4.onnx', 2179022, 'dccb7a6cea3472dc7f7d070eeb70ade18e6327fb4ec61a3d62cf211bfed90ea2', `${from}/onnx/conditional_decoder_q4.onnx`], ['conditional_decoder_q4.onnx_data', 246397384, 'b5c5317e0b79a1a19dd3d5e2b2091ea06b15716716ab801a54eaeb906c6971ec', `${from}/onnx/conditional_decoder_q4.onnx_data`]];
export const FILES = {
  runtime: [['ort.webgpu.min.mjs', 70742, '329cd956772397a1aedd668e911195d39afefb182f6fc14aafa4f08ac8d8f379', `${RUN}/ort.webgpu.min.mjs`], ['ort-wasm-simd-threaded.asyncify.mjs', 53457, '59cf781530e1a16df2a291d78798e3ec1152467edaec402d6f9599d85047c302', `${RUN}/ort-wasm-simd-threaded.asyncify.mjs`], ['ort-wasm-simd-threaded.asyncify.wasm', 28747738, 'ca319e9539cd0f1e291cf56074760121eaf39650f5dbf84b6e52c07f4b2944ec', `${RUN}/ort-wasm-simd-threaded.asyncify.wasm`]],
  big: [...both(BIG), ['embed_tokens_q4.onnx', 2844, 'fd6ba1d22902e8f539d3dd6d7c1c44b98ebb4c84ebbb5e47fcb826ddcf667561', `${BIG}/onnx/embed_tokens_q4.onnx`], ['embed_tokens_q4.onnx_data', 37286384, 'f54a51e234b509b64c3a03bb79e1149fba7e2eba6c2d9c222f18883379e1f5d8', `${BIG}/onnx/embed_tokens_q4.onnx_data`], ['language_model_q4.onnx', 274572, 'b39d03d3f8b943b9e60c6fce3fb41191dbc1df4589f913291db1e214eef669b1', `${BIG}/onnx/language_model_q4.onnx`], ['language_model_q4.onnx_data', 204456572, '2c029dc0acf48752473d8c74c72b5ceaaad76b9886fe106eaf2022142d5b5d5e', `${BIG}/onnx/language_model_q4.onnx_data`]],
  small: [...both(SMALL), ['embed_tokens_q4.onnx', 3197, 'c506a66346fdd64cd43c15bb1ce3815a21839017a6bc37a76578e7d1fc44ab3a', `${SMALL}/onnx/embed_tokens_q4.onnx`], ['embed_tokens_q4.onnx_data', 27964788, '0e872b16aa420b3113767e1520535b3959063584bc3499a2a4bcf2d5359b193f', `${SMALL}/onnx/embed_tokens_q4.onnx_data`], ['language_model_q4.onnx', 108402, '1949cc7ffbd240f6d2aada650655e628bbdc49adb786c8c7a6fcceffa463f059', `${SMALL}/onnx/language_model_q4.onnx`], ['language_model_q4.onnx_data', 83330000, '22cb15777c54596b4676a84036ddf20cf0d1bdb3ad66b2527b4817ec011851f7', `${SMALL}/onnx/language_model_q4.onnx_data`]],
};
export const speechHome = (env = process.env, sys = process.platform, home = os.homedir()) => env.TONY_SPEECH || path.join(sys === 'win32' ? env.LOCALAPPDATA || path.join(home, 'AppData', 'Local') : sys === 'darwin' ? path.join(home, 'Library', 'Application Support') : env.XDG_DATA_HOME || path.join(home, '.local', 'share'), 'tony-squawk-voices');
const sizeOf = (f) => { try { return statSync(f).size; } catch { return -1; } };
/** mark: a header only the page itself can send. most: how much the finished clips may take up. */
export function createSpeech({ dir = speechHome(), files = FILES, mark = ['x-tony-squawk', 'speech'], most = 300e6, load = fetch } = {}) {
  const at = (sum) => path.join(dir, 'model', sum), clips = path.join(dir, 'clips'), need = (k) => [...files.runtime, ...files[k]], left = (k) => need(k).filter(([, n, sum]) => sizeOf(at(sum)) !== n), total = (L) => [...new Map(L.map((f) => [f[2], f[1]])).values()].reduce((a, b) => a + b, 0);
  let now = null, error = '';
  const state = () => ({ have: { big: !left('big').length, small: !left('small').length }, size: { big: total(need('big')), small: total(need('small')) }, more: { big: total(left('big')), small: total(left('small')) }, getting: now ? { size: now.size, done: now.done, of: now.of } : null, error });
  async function get(size) {
    if (now || !files[size]) return; const L = [...new Map(left(size).map((f) => [f[2], f])).values()], me = (now = { size, done: 0, of: total(L), stop: new AbortController() }); error = ''; try {
      mkdirSync(path.join(dir, 'model'), { recursive: true });
      for (const [name, bytes, sum, from] of L) {
        const part = `${at(sum)}.part`, r = await load(from, { signal: me.stop.signal, headers: { 'user-agent': 'generic-client' } }); if (!r.ok) throw new Error(`${new URL(from).host} answered ${r.status}`); const h = createHash('sha256'), out = createWriteStream(part); let n = 0;
        try { for await (const c of r.body) { n += c.length; if (n > bytes) break; h.update(c); me.done += c.length; if (!out.write(c)) await new Promise((go, no) => { out.once('drain', go); out.once('error', no); }); } } finally { await new Promise((go) => out.end(go)); }
        if (n !== bytes || h.digest('hex') !== sum) { rmSync(part, { force: true }); throw new Error(`${name} did not arrive in one piece`); } renameSync(part, at(sum));
      }
    } catch (e) { if (!me.stop.signal.aborted) error = `${e.message}`.slice(0, 160); } if (now === me) now = null;
  }
  /** The oldest clips make room for new ones. */
  const prune = () => { const L = readdirSync(clips).map((f) => { const s = statSync(path.join(clips, f)); return [f, s.size, s.mtimeMs]; }).sort((a, b) => a[2] - b[2]); let sum = L.reduce((n, x) => n + x[1], 0); for (const [f, n] of L) { if (sum <= most) break; rmSync(path.join(clips, f), { force: true }); sum -= n; } };
  const send = (res, f, type, cache = 'no-store') => { res.writeHead(200, { 'content-type': type, 'content-length': sizeOf(f), 'cache-control': cache, 'x-content-type-options': 'nosniff' }); createReadStream(f).on('error', () => res.destroy()).pipe(res); };
  function serve(req, res) {
    const say = (code, o = {}) => res.writeHead(code, { 'content-type': 'application/json', 'cache-control': 'no-store' }).end(JSON.stringify(o)), host = (req.headers.host ?? '').replace(/:\d+$/, ''), url = new URL(req.url, 'http://x').pathname; if (!['localhost', '127.0.0.1'].includes(host)) return say(403);
    const file = /^\/speech\/files\/(runtime|big|small)\/([\w.-]+)$/.exec(url), clip = /^\/speech\/clip\/([a-z0-9-]{8,40})$/.exec(url); if (req.method === 'GET' && file) { const f = files[file[1]]?.find((x) => x[0] === file[2]); return f && sizeOf(at(f[2])) === f[1] ? send(res, at(f[2]), /\.mjs$/.test(f[0]) ? 'text/javascript' : /\.wasm$/.test(f[0]) ? 'application/wasm' : /\.json$/.test(f[0]) ? 'application/json' : 'application/octet-stream') : say(404); }
    if (req.method === 'GET' && clip) { const f = path.join(clips, `${clip[1]}.wav`); if (!existsSync(f)) return say(404); const t = new Date(); try { utimesSync(f, t, t); } catch { /* read-only */ } return send(res, f, 'audio/wav'); }
    if (req.headers[mark[0]] !== mark[1]) return say(403); if (req.method === 'GET' && url === '/speech') return say(200, state());
    const parts = []; let n = 0; const top = clip ? 12e6 : 6e4; req.on('data', (d) => { n += d.length; if (n <= top) parts.push(d); }).on('end', () => { try {
      if (n > top) return say(413); const body = Buffer.concat(parts); if (req.method === 'PUT' && clip) { if (body.toString('latin1', 0, 4) !== 'RIFF') return say(400); mkdirSync(clips, { recursive: true }); const f = path.join(clips, `${clip[1]}.wav`); writeFileSync(`${f}.new`, body); renameSync(`${f}.new`, f); prune(); return say(200); }
      if (req.method !== 'POST' || url !== '/speech') return say(404); const o = JSON.parse(body.toString('utf8') || '{}'); if (o.get === 'big' || o.get === 'small') get(o.get); if (Array.isArray(o.clips)) return say(200, { clips: o.clips.slice(0, 900).filter((k) => /^[a-z0-9-]{8,40}$/.test(k) && existsSync(path.join(clips, `${k}.wav`))) }); if (o.stop) { now?.stop.abort(); now = null; } if (o.drop && !now) for (const d of ['model', 'clips']) rmSync(path.join(dir, d), { recursive: true, force: true }); return say(200, state());
    } catch { say(400); } });
  }
  return { serve, state, get, dir };
}
