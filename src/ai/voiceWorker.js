// Kokoro in a browser: reads a line in a mix of voices. Runs beside the game. { base, blob } opens it; { id, ask } makes one recording.
import { RATE, paced, plan, polish, readable, shifted, style, tokens, trimmed, wav } from './speech.js';
let ort = null, model = null, reader = null, base = ''; const packs = {};
const pack = (k) => (packs[k] ??= fetch(`${base}voices/${k}.bin`).then((r) => { if (!r.ok) throw new Error(`no voice ${k}`); return r.arrayBuffer(); }).then((b) => new Float32Array(b)).catch((e) => { delete packs[k]; throw e; }));
async function open({ base: at, blob, threads }) {
  base = at; ort = await import(`${base}ort/ort.wasm.min.mjs`); ort.env.wasm.wasmPaths = `${base}ort/`; ort.env.wasm.numThreads = threads; ort.env.logLevel = 'error';
  const { Language } = await import(`${base}reader/language-en-us.mjs`); reader = new Language(); await reader.loadDictionary(`${base}reader/en-us.txt`);
  model = await ort.InferenceSession.create(new Uint8Array(await blob.arrayBuffer()), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
}
async function make(o) {
  const P = plan(o), text = readable(o.text); if (!P || !text) return null; const ids = tokens(reader.generate(text).phonemes.join('')); if (ids.length < 4) return null;
  const V = Object.fromEntries(await Promise.all(P.mix.map(async ([k]) => [k, await pack(k)]))), T = ort.Tensor, r = await model.run({ input_ids: new T('int64', BigInt64Array.from(ids, BigInt), [1, ids.length]), style: new T('float32', style(V, P.mix, ids.length - 2), [1, 256]), speed: new T('float32', [paced(P)], [1]) });
  const x = r[model.outputNames[0]].data; if (!(x?.length > RATE / 20)) return null; return wav(polish(shifted(trimmed(Float32Array.from(x)), P.pitch), P));
}
let line = Promise.resolve();
self.onmessage = ({ data }) => { line = line.then(async () => { if (data.blob) { try { await open(data); postMessage({ open: true }); } catch (e) { postMessage({ open: false, why: String(e?.message ?? e).slice(0, 200) }); } return; } let b = null; try { b = await make(data.ask); } catch (e) { console.warn('voice:', e?.message); } postMessage({ id: data.id, b }, b ? [b] : []); }); };
