// The voice model itself (Chatterbox by Resemble AI, MIT), run with ONNX Runtime. A sample of somebody speaking becomes a voice; a voice and some text become sound.
//   Four parts: the ear (sample -> voice), the words, the mouth (one sound token after another, 25 a second) and the throat (tokens -> 24 kHz sound).
import { reader } from './words.js';
export const RATE = 24000;
const START = 6561, STOP = 6562, HUSH = 4299, HEAD = 64;
const luck = (seed) => { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/** Draws the next token: used ones are less likely, only the likeliest that make up `top` of the chance count. */
export function draw(logits, used, rnd, { heat = 0.8, top = 0.95, few = 1000, again = 1.2 } = {}) {
  const L = Float32Array.from(logits); for (const t of used) L[t] = L[t] < 0 ? L[t] * again : L[t] / again; for (let t = START; t < L.length; t++) if (t !== STOP) L[t] = -Infinity;
  const idx = [...L.keys()].sort((a, b) => L[b] - L[a]).slice(0, few), max = L[idx[0]], p = idx.map((i) => Math.exp((L[i] - max) / heat)), sum = p.reduce((a, b) => a + b, 0);
  let n = 0, c = 0; while (n < p.length && c < top * sum) c += p[n++]; let r = rnd() * c; for (let i = 0; i < n; i++) if ((r -= p[i]) <= 0) return idx[i]; return idx[0];
}
/** ort: the runtime. big: which of the two sizes. open(name): a session for 'speech_encoder', 'embed_tokens', 'language_model' or 'conditional_decoder'. words: tokenizer.json. */
export async function engine({ ort, open, words, big = true }) {
  const { read, tags } = reader(words), S = {}; for (const k of ['embed_tokens', 'language_model', 'conditional_decoder']) S[k] = await open(k);
  const heads = big ? 16 : 12, known = new WeakMap(), sounds = new Map(); let ear = null; const T = (type, data, dims) => new ort.Tensor(type, data, dims), ints = (a) => T('int64', BigInt64Array.from(a, BigInt), [1, a.length]);
  const embed = async (ids) => Object.values(await S.embed_tokens.run({ input_ids: ints(ids) }))[0];
  /** What the model keeps of a sample: 24 kHz mono, best 6 to 10 seconds. Only needed for making new voices. */
  async function hear(sound) {
    ear ??= await open('speech_encoder'); const [cond, tokens, who, how] = Object.values(await ear.run({ audio_values: T('float32', sound, [1, sound.length]) })), all = await cond.getData(); return { me: all.slice(0, cond.dims[2]), tokens: [...await tokens.getData()].map(Number), who: (await who.getData()).slice(), how: (await how.getData()).slice() };
  }
  /** What goes in front of the text: who is talking, then what their sample sounded like. */
  async function intro(v) {
    let c = known.get(v); if (c) return c; const me = big ? v.big : v.small, dim = me.length, list = v.tokens.slice(0, big ? 150 : 250); c = new Float32Array((list.length + 1) * dim); c.set(me);
    for (const [i, t] of list.entries()) { const e = sounds.get(t) ?? (await (await embed([t])).getData()).slice(); sounds.set(t, e); c.set(e, (i + 1) * dim); } known.set(v, c); return c;
  }
  async function say(text, v, o = {}) {
    const cond = await intro(v), rnd = luck(o.seed ?? 1), ids = read(text), e = await embed(ids), dim = e.dims[2], a = await e.getData(), first = new Float32Array(cond.length + a.length); first.set(cond); first.set(a, cond.length);
    let x = T('float32', first, [1, first.length / dim, dim]), past = {}, len = first.length / dim; const pasts = S.language_model.inputNames.filter((n) => n.startsWith('past')), out = [], used = new Set([START]), t0 = performance.now(), most = o.most ?? Math.min(1000, 60 + ids.length * 14);
    for (const n of pasts) past[n] = T('float32', new Float32Array(0), [1, heads, 0, HEAD]);
    for (let i = 0, at = 0; i < most; i++) {
      const n = x.dims[1], r = await S.language_model.run({ inputs_embeds: x, attention_mask: T('int64', new BigInt64Array(len).fill(1n), [1, len]), position_ids: ints(Array.from({ length: n }, (_, k) => at + k)), ...past }), L = r.logits, all = await L.getData(), size = L.dims[2], t = draw(all.subarray(all.length - size), used, rnd, o);
      for (const k of pasts) past[k].dispose?.(); past = Object.fromEntries(pasts.map((k) => [k, r[k.replace('past_key_values', 'present')]])); if (t === STOP) break; out.push(t); used.add(t); at += n; len++; x = await embed([t]); if (o.stop?.()) return null;
    }
    for (const k of pasts) past[k].dispose?.(); const t1 = performance.now(), speech = [...v.tokens.map(BigInt), ...out.map(BigInt), ...Array(3).fill(BigInt(HUSH))], w = Object.values(await S.conditional_decoder.run({ speech_tokens: T('int64', BigInt64Array.from(speech), [1, speech.length]), speaker_embeddings: T('float32', v.who, [1, v.who.length]), speaker_features: T('float32', v.how, [1, v.how.length / 80, 80]) }))[0];
    const sound = Float32Array.from(await w.getData()); return { sound, tokens: out.length, full: out.length >= most, ms: [t1 - t0, performance.now() - t1] };
  }
  return { hear, say, tags };
}
