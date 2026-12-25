// The model lives in here, away from the page, so that nothing on screen waits for it.
//   in: { do: 'load', base, files, size, runtime } | { do: 'say', n, text, voice, mood, seed } | { do: 'drop', n } | { do: 'voice', key, url }.   out: { ready, gpu } | { fail } | { n, sound, i, of, ms } | { n, over, lost }
import { RATE, engine } from './engine.js';
import { unpack } from './profile.js';
import { pieces } from './tone.js';
let E = null, big = true; const voices = new Map(), queue = [], dropped = new Set(); let busy = false;
/** Cuts the silence off both ends, softly, and brings every voice to the same loudness. */
export function tidy(s, loud = 0.1) {
  const W = 240, on = (i) => { let e = 0; for (let k = i; k < i + W; k++) e += (s[k] ?? 0) ** 2; return Math.sqrt(e / W) > 0.006; }; let a = 0, b = s.length - W; while (a < b && !on(a)) a += W; while (b > a && !on(b)) b -= W; a = Math.max(0, a - 480); b = Math.min(s.length, b + W + 1200); const out = s.slice(a, b); if (!out.length) return out;
  let e = 0, n = 0, top = 0; for (const x of out) { top = Math.max(top, Math.abs(x)); if (Math.abs(x) > 0.01) { e += x * x; n++; } } const g = Math.min(loud / Math.sqrt(e / Math.max(1, n) + 1e-9), 0.97 / (top + 1e-9), 6); for (let i = 0; i < out.length; i++) out[i] *= g * Math.min(1, i / 120, (out.length - i) / 480); return out;
}
/** Is that about as long as the words take, and is there anybody in it? */
export function sane(text, sound, full) { const w = text.replace(/\[[a-z ]+\]/g, '').length, extra = (text.match(/\[/g) ?? []).length * 1.6, sec = sound.length / RATE; let e = 0; for (let i = 0; i < sound.length; i += 7) e += sound[i] ** 2; return !full && sec > w / 32 && sec < 1.6 + w / 7.5 + extra && Math.sqrt((e * 7) / Math.max(1, sound.length)) > 0.012; }
async function work() {
  if (busy) return; busy = true;
  while (queue.length) {
    const j = queue.shift(); if (dropped.delete(j.n)) continue; const V = await voices.get(j.voice), P = pieces(j.text, { mood: j.mood }); let lost = !V; const t0 = performance.now();
    if (V) for (const [i, p] of P.entries()) {
      let best = null; try { for (let k = 0; k < 3; k++) { const r = await E.say(p.text, V.moods[p.mood] ?? V.moods.plain, { seed: (j.seed ?? 1) + k * 101, stop: () => dropped.has(j.n) }); if (!r) break; best = tidy(r.sound); if (sane(p.text, best, r.full)) break; best = null; } } catch (e) { postMessage({ fail: `${e?.message ?? e}`.slice(0, 200) }); }
      if (dropped.has(j.n)) break; if (!best) { lost = true; break; } const sound = new Float32Array(best.length + Math.round(p.rest * RATE)); sound.set(best); postMessage({ n: j.n, i, of: P.length, sound, ms: performance.now() - t0 }, [sound.buffer]);
    }
    dropped.delete(j.n); postMessage({ n: j.n, over: true, lost });
  } busy = false;
}
if (typeof self !== 'undefined') self.onmessage = async ({ data: m }) => {
  if (m.do === 'voice') return voices.set(m.key, fetch(m.url).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error('no such voice')))).then(unpack).catch(() => null));
  if (m.do === 'drop') { const i = queue.findIndex((q) => q.n === m.n); if (i >= 0) { queue.splice(i, 1); postMessage({ n: m.n, over: true, lost: true }); } else dropped.add(m.n); return; }
  if (m.do === 'say') { if (m.first) { const i = queue.findIndex((q) => !q.first); queue.splice(i < 0 ? queue.length : i, 0, m); } else queue.push(m); return work(); }
  if (m.do === 'load') try {
    big = m.size === 'big'; const ort = await import(m.runtime); ort.env.logLevel = 'error'; ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(6, Math.max(1, (navigator.hardwareConcurrency ?? 4) - 2)) : 1; ort.env.wasm.wasmPaths = new URL('.', m.runtime).href;
    let gpu = false; try { gpu = !!(await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' })); } catch { /* no graphics card for us */ } if (!gpu) throw Object.assign(new Error('no graphics card'), { gpu: false });
    const at = (f) => new URL(`${m.size}/${f}`, m.base).href, words = await (await fetch(at('tokenizer.json'))).json(), keep = Object.fromEntries(Array.from({ length: big ? 24 : 12 }, (_, i) => ['key', 'value'].map((k) => [`present.${i}.${k}`, 'gpu-buffer'])).flat());
    E = await engine({ ort, words, big, open: (n) => ort.InferenceSession.create(at(`${n}_q4.onnx`), { executionProviders: ['webgpu'], externalData: [{ path: `${n}_q4.onnx_data`, data: at(`${n}_q4.onnx_data`) }], ...(n === 'language_model' ? { preferredOutputLocation: keep } : {}) }) }); postMessage({ ready: true });
  } catch (e) { postMessage({ fail: `${e?.message ?? e}`.slice(0, 200), dead: true, gpu: e?.gpu }); }
};
