// A voice in one small file: what the model has to know about a person, once for every mood. Sounds are kept as the model's own numbers, not as a recording.
//   'TSV1', length of the head (4 bytes), head (JSON), then the numbers: tokens (16 bit), who (8 bit, with a scale), how (8 bit, -12 to 1.6).
const LOW = -12, STEP = 13.6 / 255, enc = new TextEncoder(), dec = new TextDecoder();
const tight = (a) => { let m = 1e-9; for (const x of a) m = Math.max(m, Math.abs(x)); return [Int8Array.from(a, (x) => Math.round((x / m) * 127)), m / 127]; }, loose = (a, k) => Float32Array.from(a, (x) => x * k);
/** moods: { plain: { big: Float32Array(1024), small: Float32Array(768), who: Float32Array(192), tokens: [250], how: Float32Array(n * 80) }, ... } */
export function pack(name, moods) {
  const head = { name, moods: {} }, bits = []; for (const [m, v] of Object.entries(moods)) { const [b, bk] = tight(v.big), [s, sk] = tight(v.small), [w, wk] = tight(v.who), h = Uint8Array.from(v.how, (x) => Math.max(0, Math.min(255, Math.round((x - LOW) / STEP)))); head.moods[m] = { n: v.tokens.length, f: h.length / 80, bk, sk, wk }; bits.push(new Uint8Array(Uint16Array.from(v.tokens).buffer), new Uint8Array(b.buffer), new Uint8Array(s.buffer), new Uint8Array(w.buffer), h); }
  const H = enc.encode(JSON.stringify(head)), size = 8 + H.length + bits.reduce((n, x) => n + x.length, 0), out = new Uint8Array(size); out.set(enc.encode('TSV1')); new DataView(out.buffer).setUint32(4, H.length, true); out.set(H, 8); let at = 8 + H.length; for (const x of bits) { out.set(x, at); at += x.length; } return out;
}
export function unpack(buf) {
  const u = new Uint8Array(buf); if (dec.decode(u.subarray(0, 4)) !== 'TSV1') throw new Error('not a voice'); const n = new DataView(u.buffer, u.byteOffset).getUint32(4, true), head = JSON.parse(dec.decode(u.subarray(8, 8 + n))), out = { name: head.name, moods: {} }; let at = 8 + n; const cut = (k) => u.slice(at, (at += k)), int = (k) => new Int8Array(cut(k).buffer);
  for (const [m, q] of Object.entries(head.moods)) out.moods[m] = { tokens: [...new Uint16Array(cut(q.n * 2).buffer)], big: loose(int(1024), q.bk), small: loose(int(768), q.sk), who: loose(int(192), q.wk), how: Float32Array.from(cut(q.f * 80), (x) => x * STEP + LOW) }; return out;
}
