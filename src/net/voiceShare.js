// Computer voices on a LAN: the quickest computer in the room makes the lines, and everybody gets the finished clips before the start. Radio quality, so a line is about as big as a small picture.
import { clip } from '../story/spoken.js';
import { ROLES } from '../voice/cast.js';
export const RATE = 12000, PIECE = 48000, MOST = 80;
/** 24 kHz sound to one byte a sample at 12 kHz, and back. */
export function squeeze(x) { const n = Math.floor(x.length / 2), o = new Uint8Array(n); for (let i = 0; i < n; i++) { const k = i * 2, at = (q) => x[Math.min(x.length - 1, Math.max(0, q))], v = Math.max(-1, Math.min(1, 0.5 * at(k) + 0.29 * (at(k - 1) + at(k + 1)) - 0.045 * (at(k - 3) + at(k + 3)) + 0.005 * (at(k - 5) + at(k + 5)))); o[i] = Math.round(((Math.sign(v) * Math.log1p(255 * Math.abs(v))) / Math.log(256)) * 127 + 128); } return o; }
export function unfold(b) { const o = new Int16Array(b.length); for (let i = 0; i < b.length; i++) { const v = (b[i] - 128) / 127; o[i] = Math.max(-32767, Math.min(32767, Math.sign(v) * ((256 ** Math.abs(v) - 1) / 255) * 32767)); } return o; }
const text64 = (b) => { let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); }, from64 = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export function wavOf(pcm, rate = RATE) { const v = new DataView(new ArrayBuffer(44 + pcm.length * 2)), w = (at, t) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + pcm.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, pcm.length * 2, true); pcm.forEach((x, i) => v.setInt16(44 + i * 2, x, true)); return v.buffer; }
/** A finished clip as messages of a size that the door lets through. */
export const pack = (id, bytes) => { const t = text64(bytes), of = Math.ceil(t.length / PIECE) || 1; return Array.from({ length: of }, (_, i) => ({ t: 'clip', id, i, of, d: t.slice(i * PIECE, (i + 1) * PIECE) })); };
/** Collects the pieces of clips. done(id, bytes) for every whole one. Anything odd is dropped. */
export function gather(done) { const open = new Map(); return (m) => { if (!/^[a-z0-9]{8,24}$/.test(m.id ?? '') || typeof m.d !== 'string' || m.d.length > PIECE || !Number.isInteger(m.of) || m.of < 1 || m.of > 12 || !Number.isInteger(m.i) || m.i < 0 || m.i >= m.of) return; let g = open.get(m.id); if (!g || g.of !== m.of) g = { p: [], n: 0, of: m.of }; if (g.p[m.i] === undefined) { g.p[m.i] = m.d; g.n++; } open.set(m.id, g); if (open.size > MOST) open.delete(open.keys().next().value); if (g.n < m.of) return; open.delete(m.id); try { done(m.id, from64(g.p.join(''))); } catch { /* not a clip */ } }; }
/** What another computer asks to have said: only voices and words that make sense. */
export const cleanLines = (L) => (Array.isArray(L) ? L.slice(0, MOST) : []).filter((l) => l && Object.hasOwn(ROLES, l.who) && typeof l.text === 'string' && l.text.length > 1 && l.text.length < 260).map((l) => ({ who: l.who, text: l.text }));

/** say(to, m): host to guests, tell(m): guest to host, peers: who is there. */
export function createShare({ speaker, audio, say, tell, peers, show, btn, howLong = () => '', slow = () => '' }) {
  let job = null, busy = null;
  const keep = (id, bytes) => { if (audio.made.has(id) || audio.known?.has(id)) return; audio.made.set(id, URL.createObjectURL(new Blob([wavOf(unfold(bytes))], { type: 'audio/wav' }))); audio.clips?.delete(id); };
  const bytesOf = async (id) => { const u = audio.made.get(id); if (!u) return null; const b = await (await fetch(u)).arrayBuffer(), v = new DataView(b), rate = v.getUint32(24, true), n = (b.byteLength - 44) >> 1, x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = v.getInt16(44 + i * 2, true) / 32768; if (rate !== RATE) return squeeze(x); const o = new Uint8Array(n); for (let i = 0; i < n; i++) o[i] = Math.round(((Math.sign(x[i]) * Math.log1p(255 * Math.abs(x[i]))) / Math.log(256)) * 127 + 128); return o; };
  /** Makes lines here and hands every finished one on. */
  async function produce(lines, send, step, signal) { const sent = new Set(); let chain = Promise.resolve(); const flush = () => { for (const l of lines) { const id = clip(l.who, l.text); if (!sent.has(id) && audio.made.has(id)) { sent.add(id); chain = chain.then(async () => { const b = await bytesOf(id).catch(() => null); if (b && !signal?.aborted) { send(pack(id, b)); step?.(sent.size); } }); } } return chain; }; await speaker.missing(lines); await flush(); await speaker.make(lines, { step: flush, signal }); await flush(); }
  const fromGuest = gather((id, b) => { keep(id, b); if (job?.want.delete(id)) job.tick(); for (const m of pack(id, b)) for (const [p, q] of peers) if (q.hello && p !== job?.maker) say(p, m); });
  const S = {
    /** How quickly this computer can speak, for the others: 0 if it cannot. */
    pace: () => (speaker?.on ? speaker.pace ?? 0.3 : 0),
    /** Host: get these lines to everybody, then go on. */
    async ready(lines, then, title = 'The drivers are finding their voices') {
      job?.stop(); const best = [[0, S.pace()], ...[...peers].filter(([, q]) => q.hello).map(([id, q]) => [id, q.talk ?? 0])].sort((a, b) => b[1] - a[1])[0]; if (!lines.length || !best || !(best[1] > 0)) return then();
      const L = cleanLines(lines), want = new Set(L.map((l) => clip(l.who, l.text))), of = want.size, stop = new AbortController(), t0 = performance.now(); let gone = false, seen = t0; const go = () => { if (gone) return; gone = true; clearInterval(clock); job = null; then(); }, letters = L.reduce((n, l) => n + l.text.length, 0), all = letters / 14.5 / best[1];
      const card = () => { const n = of - want.size, left = n > 2 ? ((performance.now() - t0) / 1000 / n) * (of - n) : all; return [`<section class="card"><h2>${title}</h2><p>${n} of ${of} lines, ${howLong(left)} to go. ${best[0] ? `Computer ${[...peers].filter(([, q]) => q.hello).findIndex(([id]) => id === best[0]) + 2} is the quickest, so it makes them for everybody.` : peers.size ? 'This computer is the quickest, so it makes them for everybody.' : ''}</p><div class="load" role="progressbar" aria-valuenow="${Math.round((n / of) * 100)}" aria-valuemin="0" aria-valuemax="100"><i style="width:${((n / of) * 100).toFixed(1)}%"></i></div>${best[1] < 1.25 ? `<p>${slow(best[1])}</p>` : ''}<div class="stack" style="margin-top:14px">${btn('Start now, without the rest', 'go', undefined, 'main')}</div></section>`, { go: () => { stop.abort(); go(); } }]; }, H = show(card);
      job = { want, maker: best[0], stop: () => { gone = true; stop.abort(); clearInterval(clock); }, tick: () => { seen = performance.now(); if (!want.size) go(); else if (H?.on?.()) H.redraw(); } }; const clock = setInterval(() => { if ((best[0] && !peers.has(best[0])) || performance.now() - seen > Math.max(30000, (9000 / best[1]) * 3)) { stop.abort(); go(); } }, 1000);
      if (best[0]) say(best[0], { t: 'speak', lines: L }); else produce(L, (M) => { want.delete(M[0].id); for (const m of M) for (const [p, q] of peers) if (q.hello) say(p, m); job?.tick(); }, null, stop.signal).then(go);
    },
    /** Host: a message from guest id. True if it was about voices. */
    heard(id, m) { if (m.t !== 'clip') return false; if (job && job.maker === id) fromGuest(m); return true; },
    /** Guest: a message from the host. */
    told: (() => { const collect = gather(keep); return (m) => { if (m.t === 'clip') { collect(m); return true; } if (m.t === 'speak') { S.quiet(); if (speaker?.on) produce(cleanLines(m.lines), (M) => M.forEach((q) => tell(q)), null, (busy = new AbortController()).signal); return true; } return false; }; })(),
    stop() { job?.stop(); job = null; S.quiet(); },
    /** Guest: the game begins, so nothing more is made. */
    quiet() { busy?.abort(); busy = null; },
  }; return S;
}
