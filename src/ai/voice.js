// The voices in the player's own browser: Kokoro, which is what VoxForge Studio uses on a computer. It answers the same questions as voxforge.mjs does on the installed game: GET /voice, POST /voice, and /voice/setup to fetch it.
import { RUNTIME, VOICE } from './models.js';
import { store as shelf } from './store.js';
import { LONGEST } from './speech.js';
import { POCKET, note as notes, reply, threads, voiceShelf } from './home.js';
const SLOW = 1.25, TRIAL = { voice: { blend: { am_michael: 0.6, bm_george: 0.4 }, speed: 1, pitch: 0 }, text: 'Good morning. The birds are ready to talk to you now.' };   // SLOW: seconds of work for a second of speech
const MB = (n) => `${Math.round(n / 1e6)} MB`;
/** The worker that holds the model. Returns { say(ask) → a recording or null, stop() }. */
export function open(blob) {
  const w = new Worker(new URL('./voiceWorker.js', import.meta.url), { type: 'module' }), wait = new Map(); let id = 0; const lost = () => { for (const ok of wait.values()) ok(null); wait.clear(); };
  return new Promise((ok, no) => {
    w.onerror = () => { lost(); w.terminate(); no(new Error('The voices could not be started on this device.')); };
    w.onmessage = ({ data }) => { if (data.open) ok({ say: (ask) => new Promise((done) => { wait.set(++id, done); w.postMessage({ id, ask }); }), stop() { lost(); w.terminate(); } }); else if (data.open === false) { w.terminate(); no(new Error('The voices could not be started on this device.')); } else { wait.get(data.id)?.(data.b ?? null); wait.delete(data.id); } };
    w.postMessage({ base: new URL(RUNTIME, location.href).href, blob, threads: threads() });
  });
}
export function createWebVoices({ store = shelf, start = open, note = notes, phone = POCKET, page = globalThis.document, now = () => performance.now(), pause = (ms) => new Promise((ok) => setTimeout(ok, ms)) } = {}) {
  let have = false, engine = null, waking = null, why = '', off = false, job = null, began = 0, set = { status: 'idle', step: '', progress: 0, error: '', detail: '' };
  const show = () => { Object.assign(voiceShelf, { state: job ? 'getting' : engine ? 'on' : off ? 'slow' : have ? 'waking' : 'none', got: set.progress, why: set.error || why }); };
  const first = (async () => { have = !!await store.file(VOICE); const shut = note.get('voice-loading') ? 'starting' : note.get('voice-live') ? 'on' : ''; if (have && shut) { off = true; why = `The game closed while the voices were ${shut}, so they stay off for now.`; } note.set('voice-loading', null); note.set('voice-live', null); globalThis.addEventListener?.('pagehide', () => { note.set('voice-loading', null); note.set('voice-live', null); }); if (phone) page?.addEventListener('visibilitychange', () => { if (page.hidden && !job) { note.set('voice-loading', null); sleep(); show(); } }); show(); })();
  /** Opens the model and has it say a line, to see whether this device keeps up. The game may still be loading, so a slow start gets two more tries. */
  function wake() {
    if (engine) return Promise.resolve(true); if (!have || off) return Promise.resolve(false); if (waking) return waking; const mine = waking = (async () => {
      let e = null; note.set('voice-loading', '1');
      try {
        const f = await store.file(VOICE); if (!f) { have = false; return false; } e = await start(f); let fast = false;
        for (let i = 0; i < 3 && !fast; i++) { if (i) await pause(12000); const t = now(), b = await e.say(TRIAL); note.set('voice-loading', null); if (!b) throw new Error('The voices could not be started on this device.'); fast = (now() - t) / 1000 / ((b.byteLength - 44) / 48000) < SLOW; if (waking !== mine) { e.stop(); return false; } }
        if (!fast) throw new Error('This device is too slow for the voices, so the birds squawk instead.'); engine = e; why = ''; if (phone && !page?.hidden) note.set('voice-live', '1'); return true;
      } catch (x) { e?.stop(); note.set('voice-loading', null); if (waking === mine) { off = true; why = x.message; } return false; } finally { if (waking === mine) waking = null; show(); }
    })(); show(); return mine;
  }
  function install() {
    if (job) return; off = false; why = ''; began = now(); set = { status: 'downloading', step: `Downloading the voices (${MB(VOICE.size)})…`, progress: 0.02, error: '', detail: '' }; const mine = job = { run: null };
    (async () => {
      if (!have) { mine.run = store.get(VOICE, (n) => { set.progress = Math.max(0.02, n / VOICE.size * 0.92); set.detail = `${MB(n)} of ${MB(VOICE.size)}`; show(); }); if (mine.stopped) mine.run.stop(); await mine.run.done; have = true; }
      set = { ...set, status: 'starting', step: 'Starting the voices…', progress: 0.94, detail: '' }; show(); if (!await wake()) throw new Error(why || 'The voices could not be started on this device.'); set = { ...set, status: 'ready', step: 'The voices are ready.', progress: 1 };
    })().catch((e) => { set = { ...set, status: e.stopped ? 'idle' : 'error', step: '', progress: 0, detail: '', error: e.stopped ? '' : e.message || 'The download stopped.' }; }).finally(() => { if (job === mine) job = null; show(); }); show();
  }
  const sleep = () => { const e = engine; engine = null; waking = null; note.set('voice-live', null); e?.stop(); }, state = () => (engine ? 'on' : have && !off ? 'waking' : 'none');
  const snap = () => { const busy = ['downloading', 'starting'].includes(set.status), s = began ? Math.round((now() - began) / 1000) : 0; return { ...set, web: true, logs: [], elapsedSec: s, etaSec: busy && set.progress > 0.05 && s > 2 ? Math.round(s / set.progress * (1 - set.progress)) : null, state: job ? 'none' : state(), voiceOk: !!engine, voiceEngine: 'kokoro-realtime', voiceReason: off ? why : '' }; };
  const body = (o) => { try { return JSON.parse(o.body); } catch { return null; } };
  return {
    wake, state, ready: first,
    async serve(at, o) {
      await first; const post = o?.method === 'POST', q = post ? body(o) : null;
      if (at.startsWith('/voice/setup')) { if (q?.do === 'install') install(); else if (q?.do === 'cancel') { if (job) { job.stopped = true; job.run?.stop(); } } else if (q?.do === 'remove') { if (job) { job.stopped = true; job.run?.stop(); } sleep(); have = false; off = false; why = ''; set = { status: 'idle', step: '', progress: 0, error: '', detail: '' }; await store.remove(VOICE); show(); } else if (post) return reply({}, 400); else if (!job) wake(); return reply(snap()); }
      if (!post) { if (!job) wake(); return reply({ state: state() }); }
      if (typeof q?.text !== 'string' || !q.text.trim() || q.text.length > LONGEST || job) return reply({}, 404); if (!engine) { wake(); return reply({}, 404); }   /* nobody waits for it to start */ const b = await engine.say({ speaker: q.speaker, voice: q.voice, text: q.text, emotion: q.emotion }); return b ? new Response(b, { headers: { 'content-type': 'audio/wav' } }) : reply({}, 404);
    },
  };
}
