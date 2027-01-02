// SHA-256 a piece at a time. The browser's own only takes a whole file at once, and a language model does not fit in memory twice.
const K = new Uint32Array(64), H0 = new Uint32Array(8);
{ const frac = (x) => ((x - Math.floor(x)) * 2 ** 32) >>> 0; for (let n = 2, i = 0; i < 64; n++) { let prime = true; for (let d = 2; d * d <= n; d++) if (n % d === 0) { prime = false; break; } if (!prime) continue; if (i < 8) H0[i] = frac(Math.sqrt(n)); K[i++] = frac(Math.cbrt(n)); } }
export function sha256() {
  const h = H0.slice(), w = new Uint32Array(64), rest = new Uint8Array(64); let kept = 0, total = 0;
  function block(b, p) {
    for (let i = 0; i < 16; i++, p += 4) w[i] = (b[p] << 24) | (b[p + 1] << 16) | (b[p + 2] << 8) | b[p + 3];
    for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + ((x >>> 7 | x << 25) ^ (x >>> 18 | x << 14) ^ (x >>> 3)) + w[i - 7] + ((y >>> 17 | y << 15) ^ (y >>> 19 | y << 13) ^ (y >>> 10))) | 0; }
    let a = h[0] | 0, b1 = h[1] | 0, c = h[2] | 0, d = h[3] | 0, e = h[4] | 0, f = h[5] | 0, g = h[6] | 0, k = h[7] | 0;
    for (let i = 0; i < 64; i++) { const t = (k + ((e >>> 6 | e << 26) ^ (e >>> 11 | e << 21) ^ (e >>> 25 | e << 7)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0, u = (((a >>> 2 | a << 30) ^ (a >>> 13 | a << 19) ^ (a >>> 22 | a << 10)) + ((a & b1) ^ (a & c) ^ (b1 & c))) | 0; k = g; g = f; f = e; e = (d + t) | 0; d = c; c = b1; b1 = a; a = (t + u) | 0; }
    h[0] += a; h[1] += b1; h[2] += c; h[3] += d; h[4] += e; h[5] += f; h[6] += g; h[7] += k;
  }
  return {
    update(u) { total += u.length; let p = 0; if (kept) { const n = Math.min(64 - kept, u.length); rest.set(u.subarray(0, n), kept); kept += n; p = n; if (kept < 64) return this; block(rest, 0); kept = 0; } for (; p + 64 <= u.length; p += 64) block(u, p); rest.set(u.subarray(p)); kept = u.length - p; return this; },
    hex() { const pad = new Uint8Array(((kept < 56 ? 64 : 128) - kept)); pad[0] = 0x80; const v = new DataView(pad.buffer), bits = total * 8; v.setUint32(pad.length - 8, Math.floor(bits / 2 ** 32)); v.setUint32(pad.length - 4, bits >>> 0); this.update(pad); return [...h].map((x) => x.toString(16).padStart(8, '0')).join(''); },
  };
}
