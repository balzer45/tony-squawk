// The sums around the voice model: which voice, how fast and how high, the letters it reads, and the polish afterwards. The same numbers as in VoxForge Studio, so a bird sounds the same in a browser as on a computer with the studio. No page and no model in here.
export const RATE = 24000, LONGEST = 250, STYLE = 256;
const VOCAB = (() => { const V = {}, at = [[1, ';:,.!?'], [9, '—…"()“” \u0303ʣʥʦʨᵝꭧAI'], [31, 'O'], [33, 'Q'], [35, 'ST'], [39, 'W'], [41, 'Yᵊabcdef'], [50, 'hijklmnopqrstuvwxyzɑɐɒæ'], [75, 'βɔɕç'], [80, 'ɖðʤə'], [85, 'ɚɛɜ'], [90, 'ɟ'], [92, 'ɡ'], [99, 'ɥ'], [101, 'ɨɪʝ'], [110, 'ɯɰŋɳɲɴø'], [118, 'ɸθœ'], [123, 'ɹ'], [125, 'ɾɻ'], [128, 'ʁɽʂʃʈʧ'], [135, 'ʊʋ'], [138, 'ʌɣɤ'], [142, 'χʎ'], [147, 'ʒʔ'], [156, 'ˈˌː'], [162, 'ʰ'], [164, 'ʲ'], [169, '↓'], [171, '→↗↘'], [177, 'ᵻ']]; for (const [n, s] of at) [...s].forEach((c, i) => { V[c] = n + i; }); return V; })();
/** Sounds to numbers, with the silence the model wants at both ends. */
export const tokens = (sounds) => [0, ...[...sounds].map((c) => VOCAB[c === 'g' ? 'ɡ' : c]).filter((n) => n !== undefined).slice(0, 508), 0];
/** How a feeling moves a voice: pace, height, and the color of it. */
const FEEL = { joyful: { speed: 1.04, pitch: 0.45, warmth: 0.2, presence: 0.9, air: 0.9 }, excited: { speed: 1.09, pitch: 0.6, warmth: 0, presence: 1.3, air: 1 }, angry: { speed: 1.04, pitch: -0.35, warmth: 1, presence: 1.4, air: 0 } }, PLAIN = { speed: 1, pitch: 0, warmth: 0, presence: 0, air: 0 };
/** The studio's own voices that the game asks for by name. */
export const CAST = { arena_shoutcaster: { blend: { am_liam: 0.45, am_adam: 0.35, am_puck: 0.2 }, speed: 1.12, pitch: 0, warmth: 0.8, presence: 1.8, air: 1.2, room: 'broadcast' } };
const n = (x, lo, hi, d) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d);
/** What was asked for, made safe: { mix: [[voice, weight]], speed, pitch, warmth, presence, air, room }, or null. */
export function plan({ speaker, voice, emotion } = {}) {
  const V = voice && typeof voice === 'object' ? voice : Object.hasOwn(CAST, speaker ?? '') ? CAST[speaker] : null; if (!V) return null;
  const mix = Object.entries(V.blend ?? {}).filter(([k, w]) => /^[ab][fm]_[a-z]{2,12}$/.test(k) && w > 0 && w <= 1).slice(0, 3), sum = mix.reduce((a, [, w]) => a + w, 0); if (!mix.length) return null;
  const F = Object.hasOwn(FEEL, emotion ?? '') ? FEEL[emotion] : PLAIN, much = 0.75 * (0.6 + 0.5 * 0.65);
  return { mix: mix.map(([k, w]) => [k, w / sum]), speed: n(n(V.speed, 0.7, 1.4, 1) * (1 + (F.speed - 1) * much), 0.68, 1.45, 1), pitch: n(V.pitch, -4, 4, 0) + n(F.pitch * much, -0.6, 0.6, 0), warmth: (V.warmth ?? 0) + F.warmth * 0.75, presence: (V.presence ?? 0) + F.presence * 0.75, air: (V.air ?? 0) + F.air * 0.75, room: V.room ?? 'booth' };
}
/** A voice is 510 styles, one for every length of line. Several voices are mixed by weight. */
export function style(packs, mix, count) { const out = new Float32Array(STYLE), at = Math.min(Math.max(count, 0), 509) * STYLE; for (const [k, w] of mix) { const p = packs[k]; for (let i = 0; i < STYLE; i++) out[i] += p[at + i] * w; } return out; }
/** Higher or lower: the line is read slower or faster (see paced) and then played at another rate, so its length stays right. */
export const paced = (P) => P.speed / 2 ** (P.pitch / 12);
export function shifted(x, semis) { if (Math.abs(semis) < 0.1) return x; const r = 2 ** (semis / 12), out = new Float32Array(Math.floor((x.length - 3) / r)); for (let i = 0; i < out.length; i++) { const p = i * r, j = Math.floor(p), t = p - j, a = x[j - 1] ?? 0, b = x[j], c = x[j + 1] ?? 0, d = x[j + 2] ?? 0; out[i] = b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a))); } return out; }
/** Without the silence the model leaves at both ends, so that nobody waits for a bird to begin. */
export function trimmed(x, quiet = 0.006) { const step = 240, loud = (i) => { let e = 0; for (let j = i; j < i + step; j++) e += x[j] * x[j]; return Math.sqrt(e / step) > quiet; }, n = Math.floor(x.length / step); let a = 0, b = n - 1; while (a < n && !loud(a * step)) a++; while (b > a && !loud(b * step)) b--; return a >= n ? x : x.slice(Math.max(0, a - 4) * step, Math.min(x.length, (b + 9) * step)); }
const filters = (() => {   // the usual second-order filters: [b0, b1, b2, a1, a2]
  const made = (b0, b1, b2, a0, a1, a2) => [b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0], at = (f) => { const w = 2 * Math.PI * f / RATE; return [Math.sin(w), Math.cos(w)]; };
  return {
    cut(f) { const [s, c] = at(f), a = s / Math.SQRT2; return made((1 + c) / 2, -1 - c, (1 + c) / 2, 1 + a, -2 * c, 1 - a); },
    peak(f, db, q) { const [s, c] = at(f), A = 10 ** (db / 40), a = s / (2 * q); return made(1 + a * A, -2 * c, 1 - a * A, 1 + a / A, -2 * c, 1 - a / A); },
    shelf(f, db, high) { const [s, c0] = at(f), A = 10 ** (db / 40), a = s / 2 * Math.sqrt((A + 1 / A) * (1 / 0.72 - 1) + 2), q = 2 * Math.sqrt(A) * a, c = high ? -c0 : c0, k = high ? -1 : 1; return made(A * (A + 1 - (A - 1) * c + q), k * 2 * A * (A - 1 - (A + 1) * c), A * (A + 1 - (A - 1) * c - q), A + 1 + (A - 1) * c + q, k * -2 * (A - 1 + (A + 1) * c), A + 1 + (A - 1) * c - q); },
  };
})();
function run(x, F) { for (const [b0, b1, b2, a1, a2] of F) { let z1 = 0, z2 = 0; for (let i = 0; i < x.length; i++) { const v = x[i], y = b0 * v + z1; z1 = b1 * v - a1 * y + z2; z2 = b2 * v - a2 * y; x[i] = y; } } return x; }
const ROOMS = { booth: { warmth: [115, 1.2], box: -1.8, presence: 0.9, air: [9000, 0.8], squeeze: 0.32, loud: -18 }, broadcast: { warmth: [125, 2], box: -2, presence: 1.8, air: [8500, 1.2], squeeze: 0.62, loud: -16.5 } };
/** Takes the rumble and the boxiness out, evens the loudness and never clips. */
export function polish(x, P) {
  const R = ROOMS[P.room] ?? ROOMS.booth, own = [[filters.shelf, 120, P.warmth, false], [filters.peak, 3000, P.presence, 1.15], [filters.shelf, 9000, P.air, true]].filter(([, , db]) => Math.abs(db) > 0.08).map(([f, hz, db, k]) => f(hz, db, k));
  run(x, [filters.cut(65), ...own, filters.shelf(...R.warmth, false), filters.peak(380, R.box, 1.4), filters.peak(3000, R.presence, 1.15), filters.shelf(...R.air, true)]);
  const block = 96, up = Math.exp(-0.004 / 0.025), down = Math.exp(-0.004 / 0.16), top = -21 - R.squeeze * 6, less = 1 - 1 / (1 + R.squeeze * 2.2); let level = 0, gain = 1;
  for (let i = 0; i < x.length; i += block) { const end = Math.min(x.length, i + block); let e = 0; for (let j = i; j < end; j++) e += x[j] * x[j]; e = Math.sqrt(e / (end - i)); const k = e > level ? up : down; level = k * level + (1 - k) * e; const over = 20 * Math.log10(level + 1e-9) - top, to = 10 ** (-(over <= -3 ? 0 : over < 3 ? less * (over + 3) ** 2 / 12 : less * over) / 20); for (let j = i; j < end; j++) x[j] *= gain + (to - gain) * (j - i) / block; gain = to; }
  let sum = 0, count = 0, peak = 0; for (const v of x) if (Math.abs(v) > 0.015) { sum += v * v; count++; } const make = count > 32 ? Math.min(4, Math.max(0.25, 10 ** (R.loud / 20) / Math.sqrt(sum / count))) : 1; for (const v of x) peak = Math.max(peak, Math.abs(v)); const g = Math.min(make, peak ? 0.891 / peak : 1); for (let i = 0; i < x.length; i++) x[i] *= g; return x;
}
/** A finished recording, as the game reads it. */
export function wav(x) { const b = new ArrayBuffer(44 + x.length * 2), v = new DataView(b), word = (p, s) => [...s].forEach((c, i) => v.setUint8(p + i, c.charCodeAt(0))); word(0, 'RIFF'); v.setUint32(4, 36 + x.length * 2, true); word(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, RATE, true); v.setUint32(28, RATE * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); word(36, 'data'); v.setUint32(40, x.length * 2, true); for (let i = 0; i < x.length; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x[i])) * 32767, true); return b; }
/** The words as the reader likes them: plain quotes, no odd signs, and a full stop at the end. */
export const readable = (t) => { const s = String(t ?? '').replace(/[‘’]/g, "'").replace(/\s*[–—]\s*/g, ', ').replace(/[*_#<>{}[\]|\\`~^]/g, ' ').replace(/\s+/g, ' ').replace(/ ([,.!?;:])/g, '$1').trim().slice(0, LONGEST); return s && !/[.!?…]["”']?$/.test(s) ? `${s}.` : s; };
