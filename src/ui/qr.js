// A QR code for a short address, so nobody has to type it: version 3, medium correction, up to 42 letters. No drawing beyond one SVG path.
const N = 29, DATA = 44, FIX = 26, EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
/** The correction bytes: what is left after dividing by the generator. */
function correct(data) {
  let gen = [1]; for (let i = 0; i < FIX; i++) { const next = [...gen, 0]; gen.forEach((c, j) => { next[j + 1] ^= mul(c, EXP[i]); }); gen = next; }
  const rest = [...data, ...Array(FIX).fill(0)]; for (let i = 0; i < data.length; i++) { const k = rest[i]; if (k) gen.forEach((c, j) => { rest[i + j] ^= mul(c, k); }); } return rest.slice(data.length);
}
/** Rows of 0 and 1, or null when the text does not fit. */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)]; if (bytes.length > 42) return null;
  let bits = `0100${bytes.length.toString(2).padStart(8, '0')}${bytes.map((b) => b.toString(2).padStart(8, '0')).join('')}0000`.slice(0, DATA * 8); while (bits.length % 8) bits += '0';
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 17 : 236);
  const all = [...data, ...correct(data)].map((b) => b.toString(2).padStart(8, '0')).join(''), M = Array.from({ length: N }, () => Array(N).fill(-1)), put = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) M[y][x] = +v; };
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); put(cx + x, cy + y, d !== 4 && d !== 2); }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(22 + x, 22 + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < N - 8; i++) { put(i, 6, i % 2 === 0); put(6, i, i % 2 === 0); }
  const form = '101010000010010'; for (let i = 0; i < 15; i++) { const v = form[i]; if (i < 6) put(i, 8, v); else if (i === 6) put(7, 8, v); else if (i === 7) put(8, 8, v); else if (i === 8) put(8, 7, v); else put(8, 14 - i, v); if (i < 7) put(8, N - 1 - i, v); else put(N - 15 + i, 8, v); } put(8, N - 8, 1);   // medium correction, pattern 0
  let at = 0, up = true; for (let x = N - 1; x > 0; x -= 2) { if (x === 6) x--; for (let k = 0; k < N; k++) { const y = up ? N - 1 - k : k; for (const c of [x, x - 1]) if (M[y][c] < 0) M[y][c] = +(all[at++] ?? 0) ^ +((c + y) % 2 === 0); } up = !up; }
  return M;
}
export function qrSVG(text, size = 190) {
  const M = qr(text); if (!M) return ''; const w = N + 8, d = M.flatMap((r, y) => r.map((v, x) => (v ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');
  return `<svg viewBox="0 0 ${w} ${w}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="QR code for ${text}"><rect width="${w}" height="${w}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
