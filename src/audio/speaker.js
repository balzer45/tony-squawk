// Lines that nobody could have recorded: made by the computer voices, kept on disk by the server, and played like any recording. The voices themselves are in src/voice, the store in speech.mjs.
import { LIVE, createVoices, wav } from '../voice/index.js';
import { clip } from '../story/spoken.js';

export const SIZES = { small: ['Small', 'Quicker, and the smaller download'], big: ['Big', 'Slower. A little more careful with hard words'] };
const HEAD = { 'x-tony-squawk': 'speech' }, CAST_NO = 1, WORDS = 14.5;   // CAST_NO: goes up when the voices change, so old clips are left behind. WORDS: letters in a second of speech
/** hold(): true while the graphics chip is needed elsewhere, such as in a race. saved: where the choice and the speed of this computer are kept. */
export function createSpeaker({ audio, settings, savePrefs, hold = () => false, say = (o) => fetch('/speech', o), voices = () => createVoices({ files: '/speech/files/', people: '/data/speakers/', tester: 'x-goldie' }) }) {
  let state = null, V = null, broken = '', running = false, idle = null, asking = null; const jobs = [], heard = new Set(), tell = () => heard.forEach((f) => f());
  const post = (o) => say({ method: 'POST', headers: { ...HEAD, 'content-type': 'application/json' }, body: JSON.stringify(o) }).then((r) => (r.ok ? r.json() : null)).catch(() => null), size = () => settings.speech, key = (id) => `${id}-${size()[0]}${CAST_NO}`;
  const S = {
    get state() { return state; }, get broken() { return broken; }, get pace() { return settings.speechPace?.[size()] ?? null; }, get able() { return !!state && !!globalThis.navigator?.gpu; }, get testing() { return !!asking; },
    /** Chosen, downloaded and not broken. */
    get on() { return !!state && size() in SIZES && state.have[size()] && !broken && settings.voices !== false; },
    get slow() { return S.pace !== null && S.pace < LIVE; }, onChange(f) { heard.add(f); return () => heard.delete(f); },
    async look() { const was = state?.have[size()]; state = await say({ headers: HEAD }).then((r) => (r.ok ? r.json() : null)).catch(() => null); if (state?.getting) setTimeout(S.look, 700); else if (was === false && state?.have[size()]) S.test(); tell(); return state; },
    async choose(v) { settings.speech = v; broken = ''; savePrefs(); audio.made.clear(); rest(); if (v in SIZES && state && !state.have[v]) { state = await post({ get: v }) ?? state; setTimeout(S.look, 500); } else if (v in SIZES && S.pace === null) S.test(); tell(); },
    async stop() { state = await post({ stop: true }) ?? state; if (!state?.have[size()]) settings.speech = 'off'; savePrefs(); tell(); },
    async drop() { rest(); settings.speech = 'off'; settings.speechPace = {}; savePrefs(); audio.made.clear(); state = await post({ drop: true }) ?? state; tell(); },
    /** Lets this computer talk once and remembers how quickly it did. */
    test() { return (asking ??= (async () => { if (!S.on) return null; const v = wake(), ok = await v.start(size()), pace = ok ? await v.test() : null; if (pace) { (settings.speechPace ??= {})[size()] = Math.round(pace * 100) / 100; savePrefs(); } else broken = v.why || 'The test did not work.'; nap(); return pace; })().finally(() => { asking = null; tell(); })); },
    id: (l) => clip(l.who, l.text), has: (l) => !!audio.known?.has(S.id(l)) || audio.made.has(S.id(l)),
    /** What is still to be made, after a look at what is on disk. */
    async missing(lines) { const L = [...new Map(lines.filter((l) => !S.has(l)).map((l) => [S.id(l), l])).values()]; if (!L.length || !S.on) return L; const there = new Set((await post({ clips: L.map((l) => key(S.id(l))) }))?.clips ?? []); return L.filter((l) => { const k = key(S.id(l)); if (!there.has(k)) return true; audio.made.set(S.id(l), `/speech/clip/${k}`); return false; }); },
    /** Seconds it takes to make these. */
    secs: (L) => L.reduce((n, l) => n + l.text.length / WORDS + 0.4, 0) / Math.max(0.05, S.pace ?? 1),
    /** Makes them one after the other. step(done, of). Resolves to how many worked. first: before whatever is waiting. */
    async make(lines, { step, signal, first = false } = {}) {
      if (!S.on) return 0; const L = await S.missing(lines); step?.(0, L.length); if (!L.length || signal?.aborted) return 0;
      return new Promise((done) => { const job = { L, at: 0, good: 0, step, signal, done }; if (first) jobs.unshift(job); else jobs.push(job); signal?.addEventListener('abort', () => { const i = jobs.indexOf(job); if (i >= 0) jobs.splice(i, 1); done(job.good); }); run(); });
    },
    /** Something is needed right now: it goes to the front, if it is waiting at all. */
    hurry(lines) { const want = new Set(lines.map(S.id)); for (const j of jobs) { const i = j.L.findIndex((l, k) => k >= j.at && want.has(S.id(l))); if (i > j.at) { const [l] = j.L.splice(i, 1); j.L.splice(j.at, 0, l); } if (i >= 0) { jobs.splice(jobs.indexOf(j), 1); jobs.unshift(j); return true; } } return false; },
    get busy() { return jobs.length > 0; },
  };
  const wake = () => { clearTimeout(idle); return (V ??= voices()); }, rest = () => { clearTimeout(idle); V?.stop(); V = null; }, nap = () => { clearTimeout(idle); idle = setTimeout(() => { if (!jobs.length) rest(); }, 90000); };   // the memory on the graphics chip goes back to the game
  async function run() {
    if (running) return; running = true; const v = wake();
    try {
      if (!(await v.start(size()))) { broken = v.why || 'The voices did not start.'; }
      while (jobs.length && !broken) {
        if (hold()) { await new Promise((go) => setTimeout(go, 400)); continue; } const j = jobs[0], l = j.L[j.at++], id = S.id(l);
        if (!S.has(l)) { const r = await v.make(l.who, l.text, { mood: l.mood }); if (v !== V) break; if (r) { const b = wav(r), k = key(id), ok = await say2(k, b); audio.made.set(id, ok ? `/speech/clip/${k}` : URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); j.good++; } else if (v.state === 'failed') broken = v.why; }
        j.step?.(j.at, j.L.length); if (j.at >= j.L.length) { const i = jobs.indexOf(j); if (i >= 0) jobs.splice(i, 1); j.done(j.good); }
      }
    } finally { running = false; if (broken || v !== V) for (const j of jobs.splice(0)) j.done(j.good); if (V) nap(); tell(); }
  }
  const say2 = (k, body) => fetch(`/speech/clip/${k}`, { method: 'PUT', headers: HEAD, body }).then((r) => r.ok).catch(() => false);
  return S;
}
