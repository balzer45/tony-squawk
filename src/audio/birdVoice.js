// A voice for every bird of the open world, its own and always the same: a mix of VoxForge Studio's voices with a pitch and a pace of its own (lives.js). Without the studio the birds keep the recorded voice of their temper.
import { askVoice } from '../ai/home.js';
import { voiceOf } from '../hangout/lives.js';
const H = { 'x-tony-squawk': 'voice', 'content-type': 'application/json' };
export function createBirdVoices(audio, { on = () => true, ask = askVoice } = {}) {
  const made = new Map(), feel = (C) => (C?.foe || C?.tie <= -30 ? 'angry' : C?.tie >= 55 ? 'joyful' : null);
  const get = (q, text, mood) => { const k = JSON.stringify([q.id, q.name, mood, text]); if (made.has(k)) return made.get(k); const p = Promise.resolve().then(() => ask({ method: 'POST', signal: AbortSignal.timeout(60000), headers: H, body: JSON.stringify({ voice: voiceOf(q), text, emotion: mood }) })).then((r) => (r.ok ? r.arrayBuffer() : null)).then((b) => (b ? audio.ctx.decodeAudioData(b) : null)).catch(() => null); made.set(k, p); if (made.size > 24) made.delete(made.keys().next().value); p.then((b) => { if (!b) made.delete(k); }); return p; };
  return {
    get on() { return !!on() && !!audio.ctx && audio.spoken !== false; },
    /** Says a line as soon as it is made, if it is still the line on the screen by then. otherwise(): what to do when the studio has nothing. started(seconds): the moment it is heard. */
    say(C, name, text, { who, still = () => true, otherwise = () => {}, started } = {}) { const q = { id: C.id, name }; get(q, text, feel(C)).then((b) => { if (!still()) return; if (!b || audio.sayMade(b, { who }) === false) return otherwise(); started?.(b.duration); }); }, ahead(C, name, text) { get({ id: C.id, name }, text, feel(C)); },
  };
}
