// Where the two models live. On a computer with the game installed the game's own server runs them (talker.mjs, voxforge.mjs). On the web version the player's own browser does, with the same models (chat.js, voice.js). Everybody asks here and gets the same kind of answer.
//   Nothing is fetched until a player asks for it, and nothing that is typed or said leaves the device. Where no model can run, the written answers and the squawks stay.
import { LOCAL_DESKTOP, PHONE } from '../ui/phone.js';
/** Can this browser run them? A page that is not https (a LAN guest) may not keep files. Devices that say they have little memory are left out. An iPhone or iPad does not say; it gets the smallest model, and a page that was closed by force leaves the models off (chat.js, voice.js). */
export function fits({ secure, files, worker, wasm, memory } = {}) { return !!(secure && files && worker && wasm) && (memory === undefined || memory >= 4); }
const N = globalThis.navigator, touchMac = /Mac/.test(N?.platform ?? '') && (N?.maxTouchPoints ?? 0) > 1;
/** An iPhone or iPad, in any browser: they all are Safari inside. This and POCKET are only about the models; which controls the game shows is up to ui/phone.js. */
export const APPLE = touchMac || /iPhone|iPad|iPod/.test(N?.userAgent ?? ''), POCKET = PHONE || APPLE;
export const WEB_AI = !LOCAL_DESKTOP && fits({ secure: globalThis.isSecureContext, files: typeof N?.storage?.getDirectory === 'function', worker: typeof Worker === 'function', wasm: typeof WebAssembly === 'object', memory: N?.deviceMemory });
/** Is there any way to a model from here? */
export const AI_HERE = LOCAL_DESKTOP || WEB_AI;
const none = () => new Response('{}', { status: 404 }); let chat = null, voice = null;
/** The same questions as to /chat on the installed game. */
export const askChat = (o) => (LOCAL_DESKTOP ? fetch('/chat', o) : WEB_AI ? (chat ??= import('./chat.js').then((m) => m.createWebTalker())).then((t) => t.serve(o)) : Promise.resolve(none()));
/** The same questions as to /voice and /voice/setup. */
export const askVoice = (o, at = '/voice') => (LOCAL_DESKTOP ? fetch(at, o) : WEB_AI ? (voice ??= import('./voice.js').then((m) => m.createWebVoices())).then((v) => v.serve(at, o)) : Promise.resolve(none()));
/** What the options show about the voices on the web: none, getting, waking, on or slow. voice.js keeps it up to date. */
export const voiceShelf = { state: 'none', got: 0, why: '' };
/** How many threads a model may have. Only a page the browser keeps apart from all others gets more than one (the _headers file of the web build), and the game needs some for itself. */
export const threads = (most = 4) => (globalThis.crossOriginIsolated ? Math.max(1, Math.min(most, Math.floor((N?.hardwareConcurrency ?? 2) / 2))) : 1);
export const reply = (o, code = 200) => new Response(JSON.stringify(o), { status: code, headers: { 'content-type': 'application/json' } });
/** A note that outlives a page that was closed by force. */
export const note = { get(k) { try { return localStorage.getItem(`tony-ai-${k}`); } catch { return null; } }, set(k, v) { try { if (v === null) localStorage.removeItem(`tony-ai-${k}`); else localStorage.setItem(`tony-ai-${k}`, v); } catch { /* private window */ } } };
