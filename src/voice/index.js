// Computer voices for any web page. const V = createVoices({ files: '/speech/files/', people: '/data/speakers/' }); await V.start('big'); const { sound, rate } = await V.make('x-goldie', 'Good evening!');
//   Everything runs on the computer the page is open on. See README.md beside this file.
export const RATE = 24000;
/** A computer this much faster than the speech itself can speak on the spot. Below 1 it needs a head start. */
export const LIVE = 1.25;
const TEST = 'Good evening, and welcome. This is a short test, to hear how quickly this computer can talk.';
export function createVoices({ files, people, tester = 's1', worker = () => new Worker(new URL('./worker.js', import.meta.url), { type: 'module' }) }) {
  let W = null, begun = null, no = 0, state = 'off', why = '', pace = null, size = null; const jobs = new Map(), known = new Set(), heard = new Set(), tell = () => heard.forEach((f) => f());
  const sum = (L) => { const out = new Float32Array(L.reduce((n, x) => n + x.length, 0)); let at = 0; for (const x of L) { out.set(x, at); at += x.length; } return out; };
  const V = {
    /** off, loading, ready or failed (why says what went wrong). pace: seconds of speech made in a second, once tested. */
    get state() { return state; }, get why() { return why; }, get pace() { return pace; }, get size() { return size; }, get waiting() { return jobs.size; }, get live() { return pace !== null && pace >= LIVE; },
    onChange(f) { heard.add(f); return () => heard.delete(f); },
    start(want = 'big') {
      if (begun && size === want) return begun; if (W) V.stop(); size = want; state = 'loading'; why = ''; pace = null; tell(); W = worker(); const me = W;
      begun = new Promise((done) => {
        const dead = (m) => { if (W !== me) return done(false); state = 'failed'; why = m; for (const j of jobs.values()) j.done(null); jobs.clear(); done(false); tell(); };
        W.onerror = (e) => dead(e.message || 'it would not start'); W.onmessage = ({ data: m }) => {
          if (m.ready) { state = 'ready'; done(true); return tell(); } if (m.dead) return dead(m.gpu === false ? 'This browser cannot use the graphics card for voices.' : m.fail); if (m.fail) { why = m.fail; return; }
          const j = jobs.get(m.n); if (!j) return; if (m.sound) { j.parts.push(m.sound); j.part?.(m.sound, m.i, m.of); } if (m.over) { jobs.delete(m.n); j.done(m.lost || !j.parts.length ? null : { sound: sum(j.parts), rate: RATE }); }
        };
        W.postMessage({ do: 'load', base: new URL(files, location.href).href, runtime: new URL(`${files}runtime/ort.webgpu.min.mjs`, location.href).href, size });
      }); return begun;
    },
    stop() { W?.terminate(); W = null; begun = null; state = 'off'; known.clear(); for (const j of jobs.values()) j.done(null); jobs.clear(); tell(); },
    /** Resolves to { sound, rate }, or null if it did not work. mood: for a text without tags of its own. part(sound, i, of): each sentence as soon as it is there. first: before everything that waits. seed: another take. */
    make(who, text, { mood, part, first = false, seed, signal } = {}) {
      if (!W || signal?.aborted) return Promise.resolve(null); if (!known.has(who)) { known.add(who); W.postMessage({ do: 'voice', key: who, url: new URL(`${people}${encodeURIComponent(who)}.voice`, location.href).href }); }
      const n = ++no; return new Promise((done) => { jobs.set(n, { parts: [], part, done }); signal?.addEventListener('abort', () => W?.postMessage({ do: 'drop', n })); W.postMessage({ do: 'say', n, voice: who, text, mood, seed, first }); });
    },
    /** How fast this computer is, by letting it talk. The first try warms it up and does not count. */
    async test() { if (!(await V.start(size ?? 'big'))) return null; await V.make(tester, 'One, two, three.', { first: true }); const t = performance.now(), r = await V.make(tester, TEST, { first: true }); pace = r ? r.sound.length / RATE / ((performance.now() - t) / 1000) : null; tell(); return pace; },
  }; return V;
}
/** The sound as a WAV file, 16 bit mono. */
export function wav({ sound, rate = RATE }) { const v = new DataView(new ArrayBuffer(44 + sound.length * 2)), w = (at, t) => [...t].forEach((c, i) => v.setUint8(at + i, c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + sound.length * 2, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, 'data'); v.setUint32(40, sound.length * 2, true); sound.forEach((x, i) => v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, x)) * 32767, true)); return v.buffer; }
