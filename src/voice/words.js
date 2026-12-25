// Turns text into the numbers the voice model reads (byte-level BPE, as in GPT-2). Tags such as [laugh] are one number each.
const SPLIT = /'s|'t|'re|'ve|'m|'ll|'d| ?\p{L}+| ?\p{N}+| ?[^\s\p{L}\p{N}]+|\s+(?!\S)|\s+/gu, END = 50256;
const BYTES = (() => { const o = [], add = (a, b) => { for (let i = a; i <= b; i++) o[i] = String.fromCharCode(i); }; add(33, 126); add(161, 172); add(174, 255); let n = 0; for (let i = 0; i < 256; i++) o[i] ??= String.fromCharCode(256 + n++); return o; })();
/** file: the parsed tokenizer.json of the model. */
export function reader(file) {
  const vocab = file.model.vocab, rank = new Map(file.model.merges.map((m, i) => [Array.isArray(m) ? m.join(' ') : m, i])), tags = new Map(file.added_tokens.filter((t) => t.id !== END).map((t) => [t.content, t.id])), known = new Map(), utf = new TextEncoder();
  const word = (w) => {
    if (known.has(w)) return known.get(w); let p = [...utf.encode(w)].map((b) => BYTES[b]);
    while (p.length > 1) { let at = -1, best = Infinity; for (let i = 0; i < p.length - 1; i++) { const r = rank.get(`${p[i]} ${p[i + 1]}`); if (r < best) { best = r; at = i; } } if (at < 0) break; p = [...p.slice(0, at), p[at] + p[at + 1], ...p.slice(at + 2)]; }
    const ids = p.map((q) => vocab[q]); known.set(w, ids); return ids;
  };
  return { tags: [...tags.keys()], read: (text) => [...text.split(/(\[[a-z ]+\])/).flatMap((t) => (tags.has(t) ? [tags.get(t)] : [...t.matchAll(SPLIT)].flatMap(([w]) => word(w)))), END, END] };
}
