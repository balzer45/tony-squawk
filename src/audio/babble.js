// Flamingo babble: a line said letter by letter in little squawks, with the tune of a sentence but none of the words. All worked out here, nothing recorded. For lines that have no recording yet, and for whoever likes it better.
const VOWELS = { a: [820, 1500], e: [530, 1950], i: [330, 2350], o: [510, 920], u: [360, 820], y: [340, 2100] }, HISS = new Set('sfzxchtk'), HUM = new Set('mnlrwjvg'), POP = new Set('pbtdkgq');
/** Who squawks how: pitch in Hz, letters a second, how much the pitch jumps about. */
export const BEAKS = { host: [205, 17, 0.03], side: [390, 20, 0.04] };
export const beakOf = (who) => { if (/rex|goldie|baroness/.test(who)) return BEAKS.host; if (/pip|biscuit|tuck/.test(who)) return BEAKS.side; let h = 7; for (const c of who) h = (h * 31 + c.charCodeAt(0)) >>> 0; return [180 + (h % 240), 16 + (h % 5), 0.02 + (h % 7) * 0.004]; };
const NUMBERS = 'zero one two three four five six seven eight nine'.split(' ');
/** What is squawked, one sound after another: { c: letter or '', t: seconds, hz }. Always the same for the same line. */
export function squawks(text, [hz, pace, jump]) {
  let h = 11; const rnd = () => ((h = (h * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), out = []; for (const c of text) h = (h * 33 + c.charCodeAt(0)) & 0x7fffffff;
  for (const part of text.replace(/\[[^\]]*\]/g, '').toLowerCase().replace(/\d/g, (d) => `${NUMBERS[d]} `).normalize('NFD').match(/[^.!?,;:]+[.!?,;:]*/g) ?? []) {
    const L = [...part.replace(/[^a-z .!?,;:]/g, '')], ask = part.includes('?'), loud = part.includes('!'), n = Math.max(1, L.length); let beat = 0;
    for (let i = 0; i < L.length; i++) { const c = L[i]; if (c === ' ') { out.push({ c: '', t: 0.35 / pace }); beat = 0; continue; } if (/[.!?]/.test(c)) { out.push({ c: '', t: 0.17 }); continue; } if (/[,;:]/.test(c)) { out.push({ c: '', t: 0.09 }); continue; } if (c === L[i - 1]) continue;
      const u = i / n, tune = 1.02 - 0.04 * u + (ask && u > 0.7 ? (u - 0.7) * 0.4 : 0) + (loud ? 0.02 : 0) + (beat === 0 ? 0.015 : 0); beat++; out.push({ c, t: (VOWELS[c] ? 1.35 : 0.75) / pace, hz: hz * tune * (1 + (rnd() - 0.5) * 2 * jump) }); }
  }
  return out;
}
/** The sound itself, mono. */
export function babble(text, beak, rate = 24000) {
  const S = squawks(text, beak), total = S.reduce((q, s) => q + s.t, 0) + 0.06, out = new Float32Array(Math.ceil(total * rate)); let at = 0, phase = 0, f1 = 500, f2 = 1500, a1 = 0, a2 = 0, b1 = 0, b2 = 0, f = beak[0], n = 1, level = 0;
  for (const s of S) {
    const len = Math.round(s.t * rate), V = VOWELS[s.c] ?? (HUM.has(s.c) ? [300, 1200] : [450, 1700]), air = HISS.has(s.c) ? 0.5 : 0, tone = !s.c ? 0 : VOWELS[s.c] ? 1 : HUM.has(s.c) ? 0.6 : 0.3, up = Math.max(1, beak[0] / 260);
    for (let i = 0; i < len && at < out.length; i++, at++) {
      const u = i / len, env = !s.c ? 0 : Math.min(1, u * 7, (1 - u) * 5) * (POP.has(s.c) && u < 0.25 ? 0.15 : 1); level += (env - level) * 0.02; f += ((s.hz ?? f) - f) * 0.006; f1 += (V[0] * up ** 0.5 - f1) * 0.004; f2 += (V[1] * up ** 0.5 - f2) * 0.004;
      phase += f / rate; phase -= Math.floor(phase); const growl = 0.8 + 0.2 * Math.sin(at / rate * 6.283 * 34), buzz = ((phase < 0.35 ? phase / 0.35 : (1 - phase) / 0.65) * 2 - 1) * 0.6 + (phase * 2 - 1) * 0.4; n = (n * 16807) % 2147483647; const noise = n / 1073741823.5 - 1, x = (buzz * tone * growl + noise * air) * level;
      const r1 = 0.965, r2 = 0.95, c1 = 2 * r1 * Math.cos((6.283 * f1) / rate), c2 = 2 * r2 * Math.cos((6.283 * f2) / rate), y1 = x * 0.07 + c1 * a1 - r1 * r1 * a2, y2 = x * 0.1 + c2 * b1 - r2 * r2 * b2; a2 = a1; a1 = y1; b2 = b1; b1 = y2; out[at] = y1 + y2 * 0.75;
    }
  }
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v)); if (top) for (let i = 0; i < out.length; i++) out[i] *= 0.7 / top; return out;
}
/** The recorded babble: real voices saying single silly syllables (made with ElevenLabs), strung together quickly, one for every beat of the line. Voice, and how it is played: beats a second, how much higher, how much the pitch jumps, and the height in Hz that its syllables are held at (evenly). Nearly one note, on purpose. */
export const CHATTER = { host: ['b-host', 8.4, 1.22, 0.015, 215], side: ['b-side', 9.6, 1.34, 0.025, 345] };
const STARTS = ['b', 'd', 'f', 'g', 'h', 'k', 'l', 'm', 'n', 'p', 's', 't', 'w', 'y'], SAY = { a: 'ah', e: 'eh', i: 'ee', o: 'oh', u: 'oo' }, LIKE = { c: 'k', q: 'k', x: 'k', j: 'y', r: 'w', v: 'f', z: 's' };
export const SYLLABLES = STARTS.flatMap((c) => Object.keys(SAY).map((v) => c + v)), sayIt = (q) => `${q[0].toUpperCase()}${SAY[q[1]]}!`;
export const babbleLines = () => Object.values(CHATTER).flatMap(([who]) => SYLLABLES.map((q) => [who, sayIt(q)]));
export const chatterOf = (who) => (/pip|tuck|side/.test(who) ? CHATTER.side : CHATTER.host);
/** A line as beats: { q: syllable, or '' for a pause, t: seconds, up: pitch }. */
export function beats(text, [, pace, high, jump]) {
  let h = 11; for (const c of text) h = (h * 33 + c.charCodeAt(0)) & 0x7fffffff; const rnd = () => ((h = (h * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff), out = [];
  for (const part of text.replace(/\[[^\]]*\]/g, '').toLowerCase().replace(/\d/g, (d) => `${NUMBERS[d]} `).normalize('NFD').replace(/[^a-z .!?,;:]/g, '').match(/[^.!?,;:]+[.!?,;:]*/g) ?? []) {
    const W = part.replace(/[^a-z ]/g, '').split(' ').filter(Boolean), all = W.flatMap((w) => { const m = w.match(/[^aeiouy]*[aeiouy]+/g) ?? [w]; return m.map((x, i) => { const c = x.match(/^[^aeiouy]/)?.[0] ?? (x[0] === 'y' ? 'y' : 'h'), v = x.match(/[aeiou]/)?.[0] ?? 'i', b = LIKE[c] ?? c; return { q: (STARTS.includes(b) ? b : 'h') + v, last: i === m.length - 1 }; }); }), ask = part.includes('?'), loud = part.includes('!');
    all.forEach((s, i) => { const u = i / Math.max(1, all.length - 1), tune = 1.015 - 0.03 * u + (ask && u > 0.7 ? (u - 0.7) * 0.3 : 0) + (loud ? 0.015 : 0); out.push({ q: s.q, t: (s.last ? 1.25 : 1) * (i === all.length - 1 ? 1.5 : 1) / pace, up: high * tune * (1 + (rnd() - 0.5) * 2 * jump) }); }); out.push({ q: '', t: /[.!?]/.test(part) ? 0.2 : 0.1, up: 1 });
  }
  return out;
}
/** One syllable from where the voice sets in, at 24 kHz and all equally loud. */
export function fromVoice(x, rate) {
  let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); let from = 0; while (from < x.length && Math.abs(x[from]) < top * 0.12) from++; from = Math.max(0, from - Math.round(rate * 0.008));
  const k = rate / 24000, out = new Float32Array(Math.min(12000, Math.floor((x.length - from - 1) / k))); for (let i = 0; i < out.length; i++) out[i] = x[from + Math.floor(i * k)] / (top || 1); return out;
}
/** How high a voice is, every 10 ms: Hz, or 0 where there is no tone. */
export function pitchTrack(x0, rate0 = 24000, lo = 90, hi = 620) {
  const x = new Float32Array(x0.length >> 1), rate = rate0 / 2; for (let i = 0; i < x.length; i++) x[i] = (x0[2 * i] + x0[2 * i + 1]) / 2;   /* half as fine is enough for this, and four times as quick */
  const hop = Math.round(rate / 100), size = Math.round(rate * 0.024), a = Math.floor(rate / hi), z = Math.ceil(rate / lo), out = [];
  for (let at = 0; at + size + z < x.length; at += hop) { let e0 = 0; for (let i = 0; i < size; i += 2) e0 += x[at + i] ** 2; const C = []; let top = 0; for (let k = a; k <= z; k++) { let c = 0, e = 0; for (let i = 0; i < size; i += 2) { c += x[at + i] * x[at + i + k]; e += x[at + i + k] ** 2; } C.push(c / Math.sqrt(e0 * e + 1e-9)); top = Math.max(top, C.at(-1)); }
    let k = -1; if (top > 0.55 && e0 / size > 0.0004) for (let i = 1; i < C.length - 1; i++) if (C[i] > top * 0.9 && C[i] >= C[i - 1] && C[i] >= C[i + 1]) { k = i + a; break; } out.push(k > 0 ? rate / k : 0); } return out;
}
const middle = (L) => (L.length ? [...L].sort((p, q) => p - q)[L.length >> 1] : 0), EVEN = 0.92;
/** The syllables of one voice, all brought to nearly the same height, and held there instead of falling away. Worked out once for each. */
const levels = new WeakMap();
export function evenly(x, hz) {
  const was = levels.get(x); if (was?.hz === hz) return was.y; const T = pitchTrack(x).map((v) => (v > hz * 0.42 && v < hz * 2.4 ? v : 0)), mid = middle(T.filter(Boolean)); if (!mid || !hz) { levels.set(x, { hz, y: x }); return x; }
  const R = T.map((v, i) => middle([T[i - 1], v, T[i + 1]].filter(Boolean)) || 0); for (let i = 1; i < R.length; i++) R[i] ||= R[i - 1]; for (let i = R.length - 2; i >= 0; i--) R[i] ||= R[i + 1];
  const y = new Float32Array(Math.ceil(x.length * 2.3)); let p = 0, n = 0, k = 1; while (p < x.length - 1 && n < y.length) { const h = R[Math.min(R.length - 1, Math.round(p / 240))] || mid, to = Math.min(2.2, Math.max(0.45, (hz / h) ** EVEN)); k += (to - k) * (n ? 0.004 : 1); const i = p | 0, f = p - i; y[n++] = x[i] * (1 - f) + x[i + 1] * f; p += k; } const z = y.slice(0, n); levels.set(x, { hz, y: z }); return z;
}
/** The beats as one sound. bank: syllable -> samples without silence at the start. */
export function stitch(text, how, bank, rate = 24000, even = true) {
  const hz = how[4], B = beats(text, how), out = new Float32Array(Math.ceil((B.reduce((n, b) => n + b.t, 0) + 0.3) * rate)); let at = 0;
  for (const b of B) { const x = b.q && bank[b.q] && (even ? evenly(bank[b.q], hz) : bank[b.q]); if (x) { const len = Math.min(Math.floor(x.length / b.up) - 1, Math.round(b.t * 1.3 * rate)), fade = Math.min(len, Math.round(0.035 * rate)), o = Math.round(at * rate); for (let i = 0; i < len && o + i < out.length; i++) { const p = i * b.up, k = p | 0, f = p - k; out[o + i] += (x[k] * (1 - f) + (x[k + 1] ?? 0) * f) * Math.min(1, i / 60, (len - i) / fade); } } at += b.t; }
  let top = 0; for (const v of out) top = Math.max(top, Math.abs(v)); if (top) for (let i = 0; i < out.length; i++) out[i] *= 0.7 / top; return out;
}
