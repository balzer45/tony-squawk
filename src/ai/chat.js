// The language model for typed talks in the player's own browser: llama.cpp built for browsers (wllama), on the graphics chip where there is one. It answers the same questions as talker.mjs does on the installed game, with the same model.
import { CHAT, RUNTIME } from './models.js';
import { store as shelf } from './store.js';
import { sorting } from '../hangout/mind.js';
import { PHONE } from '../ui/phone.js';
import { note as notes, reply, threads } from './home.js';
const IDLE = 10 * 60e3, ROOM = 9000, ORDER = ['large', 'mid', 'small'];   // ROOM: what a whole answer may take; typing.js waits ten seconds
/** A real graphics chip? One that is only pretended by the processor is slower than the processor. */
export async function chip(gpu = globalThis.navigator?.gpu) { try { const a = await gpu?.requestAdapter({ powerPreference: 'high-performance' }); return !!a && !(a.info?.isFallbackAdapter ?? a.isFallbackAdapter) && !/swiftshader|llvmpipe|software/i.test(`${a.info?.architecture} ${a.info?.description} ${a.info?.device}`); } catch { return false; } }
/** Starts the model. Returns { ask(question, signal) → { text, timings }, stop() }. */
export async function boot(file, { gpu }) {
  const { Wllama } = await import(`${RUNTIME}wllama/index.js`), quiet = () => {}, w = new Wllama({ default: new URL(`${RUNTIME}wllama/wllama.wasm`, location.href).href }, { suppressNativeLog: true, logger: { debug: quiet, log: quiet, warn: quiet, error: quiet } });
  w.setCompat({ wasm: new URL(`${RUNTIME}wllama/compat.wasm`, location.href).href }); const end = () => w.exit().catch(quiet);
  try { await w.loadModel([file], { n_ctx: 6144, n_parallel: 2, n_threads: threads(6), n_gpu_layers: gpu ? 999 : 0 }); } catch (e) { end(); throw e; }
  return { stop: end, async ask(o, signal) { const r = await w.createChatCompletion({ ...o, abortSignal: signal }); return { text: r?.choices?.[0]?.message?.content, timings: r?.timings }; } };
}
/** The question that sorts what was typed. Asked once at the start, it says whether this device is fast enough, and the next one is answered in a moment because its long beginning is remembered. */
const TRIAL = { ...sorting('nice weather today'), id_slot: 1, cache_prompt: true, chat_template_kwargs: { enable_thinking: false } };
/** A graphics chip that gets its sums wrong is found out before a bird talks nonsense. */
const CHECK = { messages: [{ role: 'user', content: 'Repeat this word and nothing else: flamingo' }], max_tokens: 8, temperature: 0, chat_template_kwargs: { enable_thinking: false } };
/** What a usual answer would take, in milliseconds: some 200 pieces to read and 24 to write (measured on real talks). */
export const guess = (t) => (t?.prompt_n > 0 && t?.predicted_n > 0 ? t.prompt_ms / t.prompt_n * 200 + t.predicted_ms / t.predicted_n * 24 : 0);
export function createWebTalker({ store = shelf, start = boot, probe = chip, note = notes, phone = PHONE, memory = globalThis.navigator?.deviceMemory } = {}) {
  let have = null, offer = 'small', strong = false, job = null, engine = null, waking = null, rest = null, why = '', bad = null, late = 0;
  const first = (async () => {
    strong = !phone && note.get('chat-chip') !== 'no' && await probe(); offer = strong ? 'mid' : 'small'; for (const k of ORDER) if (await store.file(CHAT[k])) { have = k; break; }
    if (have && note.get('chat-loading') === have) { bad = have; why = `The game closed while the ${CHAT[have].name} model was starting, so it stays off for now.`; } note.set('chat-loading', null);
    globalThis.addEventListener?.('pagehide', () => note.set('chat-loading', null));
  })();
  const sleep = () => { clearTimeout(rest); const e = engine; engine = null; waking = null; e?.stop(); }, again = () => { clearTimeout(rest); rest = setTimeout(sleep, IDLE); rest?.unref?.(); };
  const tooMuch = (words) => { bad = have; why = words; sleep(); };
  /** The next model up that this device could run, or the small one after one that was too much. */
  const other = () => (bad ? (bad !== 'small' && 'small') : have === 'small' ? strong && 'mid' : (have ?? offer) === 'mid' && strong && (memory === undefined || memory >= 8) && 'large') || null;
  const state = () => { const now = job?.want ?? have ?? offer, next = job ? null : other(); return { web: true, state: job ? 'getting' : bad ? 'slow' : have ? (engine ? 'on' : 'ready') : 'none', got: job ? Math.min(1, job.got / CHAT[now].size) : 0, size: CHAT[now].size, name: CHAT[now].name, short: memory < 8, large: now === 'large', upgrade: next ? CHAT[next].size : 0, next: next ? CHAT[next].name : '', why }; };
  function get(want) {
    if (job || !want || (want === have && !bad)) return; why = ''; const mine = job = { got: 0, want }; mine.run = store.get(CHAT[want], (n) => { mine.got = n; });
    mine.run.done.then(async () => { sleep(); const old = ORDER.filter((k) => k !== want).map((k) => CHAT[k]); have = want; bad = null; late = 0; await store.remove(...old); if (job === mine) job = null; wake(); }).catch((e) => { if (!e.stopped) why = e.message || 'The download stopped.'; }).finally(() => { if (job === mine) job = null; });
  }
  function wake() {
    if (job || !have || bad) return Promise.resolve(false); again(); if (engine) return Promise.resolve(true); if (waking) return waking; const which = have, mine = waking = (async () => {
      let e = null; note.set('chat-loading', which);
      try { const f = await store.file(CHAT[which]); if (!f) { have = null; return false; } e = await start(f, { gpu: strong }); let t = await e.ask(TRIAL); note.set('chat-loading', null); if (guess(t.timings) > ROOM && waking === mine) t = await e.ask({ ...TRIAL, cache_prompt: false });   /* the first time a graphics chip has to get ready, too */
        if (waking !== mine) { e.stop(); return false; } if (guess(t.timings) > ROOM) { e.stop(); tooMuch(`This device is too slow for the ${CHAT[which].name} model.`); return false; } if (strong && !/flamingo/i.test((await e.ask(CHECK)).text ?? '')) throw new Error('nonsense'); if (waking !== mine) { e.stop(); return false; } engine = e; return true; }
      catch { note.set('chat-loading', null); e?.stop(); if (waking === mine) { if (strong) { strong = false; note.set('chat-chip', 'no'); } tooMuch(`The ${CHAT[which].name} model could not be started on this device.`); } return false; }   /* next time without the graphics chip */ finally { if (waking === mine) waking = null; }
    })(); return mine;
  }
  async function ask(o, signal) {
    const M = Array.isArray(o?.messages) ? o.messages.slice(0, 40).filter((m) => ['system', 'user', 'assistant'].includes(m?.role) && typeof m.content === 'string').map(({ role, content }) => ({ role, content: content.slice(0, 4000) })) : [], n = (x, lo, hi, d) => (Number.isFinite(x) ? Math.min(hi, Math.max(lo, x)) : d); if (!M.length || !await wake() || signal?.aborted) return null;
    const e = engine; try { const r = await e.ask({ messages: M, max_tokens: n(o.max_tokens, 1, 120, 60), temperature: n(o.temperature, 0, 1.5, 0.7), top_p: n(o.top_p, 0.1, 1, 0.9), repeat_penalty: n(o.repeat_penalty, 1, 1.3, 1.05), cache_prompt: true, id_slot: o.slot === 1 ? 1 : 0, chat_template_kwargs: { enable_thinking: false }, ...(typeof o.grammar === 'string' ? { grammar: o.grammar.slice(0, 400) } : {}) }, signal); again(); late = 0; return typeof r.text === 'string' ? r.text : null; }
    catch { if (signal?.aborted && ++late >= 3 && engine === e) tooMuch(`The ${CHAT[have]?.name ?? ''} model answers too slowly on this device.`); return null; }
  }
  return {
    state, wake, ask, sleep, ready: first,
    /** What the page would have sent to the game's own server. */
    async serve(o) {
      await first; if (o?.method !== 'POST') return reply(state()); let q = null; try { q = JSON.parse(o.body); } catch { /* not for us */ } const act = q?.do;
      if (act === 'ask') return reply({ text: await ask(q, o.signal) }); if (act === 'wake') return reply({ on: await wake() });
      if (act === 'get') get(have && !bad ? have : bad ? other() : offer); else if (act === 'upgrade') get(other()); else if (act === 'cancel') job?.run.stop(); else if (act === 'remove') { job?.run.stop(); sleep(); have = null; bad = null; why = ''; await store.remove(...ORDER.map((k) => CHAT[k])); } else return reply({}, 400);
      return reply(state());
    },
  };
}
