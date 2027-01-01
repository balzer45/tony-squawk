// A QR code for a short address, so nobody has to type it: versions 3–6, medium correction, up to 106 bytes. No drawing beyond one SVG path.
const EXP = [], LOG = [];
for (let i = 0, x = 1; i < 255; i++) { EXP[i] = x; LOG[x] = i; x <<= 1; if (x > 255) x ^= 285; }
const mul = (a, b) => (a && b ? EXP[(LOG[a] + LOG[b]) % 255] : 0);
/** Versions 3–6, EC level M (all equal-sized blocks, no version-info pattern needed): [size, totalData, ecPerBlock, blocks, maxBytes, align]. */
const VERS = [
  [29, 44, 26, 1, 42, 22],
  [33, 64, 18, 2, 62, 26],
  [37, 86, 24, 2, 84, 30],
  [41, 108, 16, 4, 106, 34],
];
/** The correction bytes: what is left after dividing by the generator. */
function correct(data, fix) {
  let gen = [1]; for (let i = 0; i < fix; i++) { const next = [...gen, 0]; gen.forEach((c, j) => { next[j + 1] ^= mul(c, EXP[i]); }); gen = next; }
  const rest = [...data, ...Array(fix).fill(0)]; for (let i = 0; i < data.length; i++) { const k = rest[i]; if (k) gen.forEach((c, j) => { rest[i + j] ^= mul(c, k); }); } return rest.slice(data.length);
}
/** Interleave equal-sized data and EC blocks per ISO/IEC 18004. */
function interleave(data, fix, blocks) {
  const per = data.length / blocks, ds = [], es = [];
  for (let i = 0; i < blocks; i++) { const part = data.slice(i * per, (i + 1) * per); ds.push(part); es.push(correct(part, fix)); }
  const out = []; for (let j = 0; j < per; j++) for (const d of ds) out.push(d[j]); for (let j = 0; j < fix; j++) for (const e of es) out.push(e[j]); return out;
}
/** Rows of 0 and 1, or null when the text does not fit. */
export function qr(text) {
  const bytes = [...new TextEncoder().encode(text)], V = VERS.find((v) => bytes.length <= v[4]); if (!V) return null;
  const [N, DATA, FIX, BLOCKS, , ALIGN] = V;
  let bits = `0100${bytes.length.toString(2).padStart(8, '0')}${bytes.map((b) => b.toString(2).padStart(8, '0')).join('')}0000`.slice(0, DATA * 8); while (bits.length % 8) bits += '0';
  const data = bits.match(/.{8}/g).map((b) => parseInt(b, 2)); for (let i = 0; data.length < DATA; i++) data.push(i % 2 ? 17 : 236);
  const all = interleave(data, FIX, BLOCKS).map((b) => b.toString(2).padStart(8, '0')).join(''), M = Array.from({ length: N }, () => Array(N).fill(-1)), put = (x, y, v) => { if (x >= 0 && y >= 0 && x < N && y < N) M[y][x] = +v; };
  for (const [cx, cy] of [[3, 3], [N - 4, 3], [3, N - 4]]) for (let y = -4; y <= 4; y++) for (let x = -4; x <= 4; x++) { const d = Math.max(Math.abs(x), Math.abs(y)); put(cx + x, cy + y, d !== 4 && d !== 2); }
  for (let y = -2; y <= 2; y++) for (let x = -2; x <= 2; x++) put(ALIGN + x, ALIGN + y, Math.max(Math.abs(x), Math.abs(y)) !== 1);
  for (let i = 8; i < N - 8; i++) { put(i, 6, i % 2 === 0); put(6, i, i % 2 === 0); }
  const form = '101010000010010'; for (let i = 0; i < 15; i++) { const v = form[i]; if (i < 6) put(i, 8, v); else if (i === 6) put(7, 8, v); else if (i === 7) put(8, 8, v); else if (i === 8) put(8, 7, v); else put(8, 14 - i, v); if (i < 7) put(8, N - 1 - i, v); else put(N - 15 + i, 8, v); } put(8, N - 8, 1);   // medium correction, pattern 0
  let at = 0, up = true; for (let x = N - 1; x > 0; x -= 2) { if (x === 6) x--; for (let k = 0; k < N; k++) { const y = up ? N - 1 - k : k; for (const c of [x, x - 1]) if (M[y][c] < 0) M[y][c] = +(all[at++] ?? 0) ^ +((c + y) % 2 === 0); } up = !up; }
  return M;
}
export function qrSVG(text, size = 190) {
  const M = qr(text); if (!M) return ''; const w = M.length + 8, d = M.flatMap((r, y) => r.map((v, x) => (v ? `M${x + 4} ${y + 4}h1v1h-1z` : ''))).join('');
  const label = text.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return `<svg viewBox="0 0 ${w} ${w}" width="${size}" height="${size}" shape-rendering="crispEdges" role="img" aria-label="QR code for ${label}"><rect width="${w}" height="${w}" fill="#fff"/><path d="${d}" fill="#000"/></svg>`;
}
