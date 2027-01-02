// Typed talks with the birds: the box you type into, the way to the language model on this computer (talker.mjs) and what a bird is told before it answers (mind.js).
//   Typing always works. Without the model the birds answer with their written lines, chosen by the same rules of friends and nemeses.
import { citizen } from './townsfolk.js';
import * as Bonds from '../game/bonds.js';
import { storyOf } from './lives.js';
import { LONGEST, personal, plain, sorted, sorting, spokenOf, telling, typed, grave, HELP } from './mind.js';
import { offline } from './offline.js';
import { gossip } from './ties.js';
import { createKeys } from '../ui/keys.js';
import { AI_HERE, askChat } from '../ai/home.js';

const H = { 'x-tony-squawk': 'chat' }, LATE = 10000, big = (n) => `${(n / 1e9).toFixed(1)} GB`;
/** The way to the model. Only the computer that runs the game has one; anywhere else state stays 'never'. */
export function createTalk({ on = () => true, call = askChat } = {}) {
  let info = { state: 'never', got: 0, size: 0 }, at = 0, next = 0, busy = false, seen = false;
  const send = async (o, signal) => { const r = await call(o ? { method: 'POST', signal, headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify(o) } : { headers: H }); if (!r.ok) throw new Error('no'); return r.json(); }, look = (o) => { if (!AI_HERE || busy) return; busy = true; seen = true; Promise.resolve().then(() => send(o)).then((q) => { if (q?.state) info = q; }).catch(() => { info = { ...info, state: 'never' }; }).finally(() => { busy = false; }); };
  return {
    get info() { return info; }, get ready() { return AI_HERE && on() && ['ready', 'on'].includes(info.state); }, look: () => look(), get: () => look({ do: 'get' }), upgrade: () => look({ do: 'upgrade' }), cancel: () => look({ do: 'cancel' }), remove: () => look({ do: 'remove' }), again: () => look({ do: 'again' }), wake: () => { if (AI_HERE && on() && ['ready', 'on'].includes(info.state)) send({ do: 'wake' }).then(() => look()).catch(() => {}); },
    tick(dt, open) { if (!AI_HERE) return; at += dt; if (!seen || ((open || info.state === 'getting') && at >= next)) { next = at + 1; look(); } },
    /** The model's words, or null when it has none in time. */
    async ask(o, ms = LATE) {
      if (!on() || !['ready', 'on'].includes(info.state) || ms <= 0) return null;
      const stop = new AbortController(); let timer;
      try { return (await Promise.race([send({ do: 'ask', ...o }, stop.signal), new Promise((ok) => { timer = setTimeout(() => { stop.abort(); ok(null); }, ms); })]))?.text ?? null; }
      catch { return null; } finally { clearTimeout(timer); }
    },
  };
}
/** What goes on around a bird of the streets at this moment, in a sentence or two. */
export function scene(sim, id, text = '') { const own = citizen(id); return own && own.world === sim?.place?.id ? gossip(sim, own.i, text) : []; }
/** From what was typed to what comes back. Changes only this bird. Returns what the talk shows next. */
export async function converseWith(talk, save, q, key, me, text, o = {}, sim = null) {
  if (grave(text)) return { ...Bonds.replyTo(save, q, key, { R: { from: 0, to: 0 }, good: true, end: false }, HELP, o), plain: true };
  // Classification, reply and any retry share the same ten seconds.
  const until = performance.now() + LATE, askWithin = (o) => { const ms = until - performance.now(); return ms > 0 ? talk.ask(o, ms) : null; };
  const kind = plain(text) ?? (talk.ready && talk.info?.sorts !== false ? sorted(await askWithin(sorting(text))) : 'chat'), own = personal(text), before = Bonds.tieOf(q, key), R = Bonds.heard(save, q, key, { text, kind, own }, o); if (R.done) return R.done;
  let reply = null; if (talk.ready && !R.turned) { const day = save.bonds?.day ?? 0, L = storyOf(q, day), F = Bonds.foeFor(save, key).find((f) => f !== q), last = save.radio?.last, news = [...scene(sim, q.id, text), ...(last?.me === me && /\b(?:race|win|won|lost|news|hear|heard)\b/i.test(text) ? [`News: ${me} came ${last.rank === last.of ? 'last' : `number ${last.rank}`} of ${last.of} in the last race.`] : []), ...(q.played?.[key] && /\b(?:game|play|played|match|win|won|lost|lose|beat|last time|remember)\b/i.test(text) ? [`Last time you and ${me} met in a game it was ${q.played[key].game}, and ${q.played[key].how > 0 ? `${me} beat you` : q.played[key].how < 0 ? `you beat ${me}` : 'nobody beat the other'}.`] : []), ...(F && before >= Bonds.FRIEND ? [`${me} has a nemesis: ${F.name}. You are on ${me}'s side.`] : [])];
    const ask = telling(q, L, me, { text, kind, good: R.good, how: R.how, tie: Bonds.tieOf(q, key), foe: q.foe === key, key, news }); for (let i = 0; i < 2 && !reply; i++) reply = spokenOf(await askWithin(ask), q, me); }
  if (!reply && !R.turned) reply = spokenOf(offline(q, key, me, text, kind, R, save.bonds?.day ?? 0, Bonds.tieOf(q, key)), q);
  Bonds.remember(q, key, text, reply ?? R.line.text, own); return Bonds.replyTo(save, q, key, R, reply, o);
}

/** The same box on the web version, where the browser runs the model (src/ai). Which sizes there are depends on the device. */
export function webWords(I, ready, esc) {
  const why = I.why ? `${esc(I.why)} ` : '', more = I.upgrade ? `<button type="button" data-t="upgrade">Get ${I.next} - ${big(I.upgrade)}</button>` : '';
  if (I.state === 'getting') return `<span>Downloading: ${Math.floor(I.got * 100)}%. Until then the birds use their written answers.</span><button type="button" data-t="cancel">Stop</button>`;
  if (I.state === 'slow') return `<span>${why}The birds use their written answers.</span>${I.again ? '<button type="button" data-t="again">Try it again</button>' : ''}${more}`;
  if (I.state === 'none') return `<span>${why}Birds can answer in their own words with a language model. It is fetched once, runs in this browser, and nothing you type leaves it.${I.short ? ' This device has little memory, so the game may get slower.' : ''}</span><button type="button" data-t="get">Get ${I.name} - ${big(I.size)}</button>${more}`;
  return `<span>${why}${ready ? (I.state === 'on' ? `The ${I.name} model is on. It can make mistakes.` : `The ${I.name} model is starting. Until then the birds use their written answers.`) : 'Answers in their own words are switched off in the options.'}</span>${ready ? more : ''}`;
}
/** The box. It sits right above the words of the talk, and is only there while somebody is typing. send(text or null). */
export function createBox(talk, { esc }) {
  const el = document.body.appendChild(Object.assign(document.createElement('form'), { id: 'typing', hidden: true, autocomplete: 'off' })); const keys = createKeys({ esc }); let who = null, send = null, was = '', byHand = false, tight = false, z = 1, pane = '';
  el.innerHTML = `<label></label><div class="line"><input type="text" maxlength="${LONGEST}" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="send"><button class="main" type="submit">Say it</button><button type="button" data-t="no">Never mind</button></div><div class="how"></div>`;
  const input = el.querySelector('input'), label = el.querySelector('label'), how = el.querySelector('.how'), done = (t) => { const f = send; send = null; f?.(t); };
  el.addEventListener('submit', (e) => { e.preventDefault(); const t = typed(input.value); if (t) done(t); }); el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.isTrusted && !e.repeat) { byHand = true; keys.shut(); }   /* somebody types on a real keyboard after all */ if (e.key === 'Escape') { e.preventDefault(); done(null); } }); el.addEventListener('keyup', (e) => e.stopPropagation());
  el.addEventListener('click', (e) => { const k = e.target.dataset?.t; if (k === 'no') done(null); else if (['get', 'upgrade', 'cancel', 'again'].includes(k)) { talk[k](); input.focus(); } });
  const words = (own) => { const I = talk.info; if (I.web) return AI_HERE && own && I.state !== 'never' ? webWords(I, talk.ready, esc) : ''; const upgrade = I.upgrade ? `<button type="button" data-t="upgrade">Get 4B - ${big(I.upgrade)}</button>` : ''; if (!AI_HERE || !own || I.state === 'never') return ''; if (I.state === 'getting') return `<span>Downloading: ${Math.floor(I.got * 100)}%. Until then the birds use their written answers.</span><button type="button" data-t="cancel">Stop</button>`; if (I.state === 'none') return `<span>${I.why ? `${esc(I.why)} ` : ''}Built-in replies work offline. For more variety choose a local model. 4B uses more memory.${I.short ? ' This computer has little memory, so the game may get slower.' : ''}</span><button type="button" data-t="get">${I.large ? 'Get 4B' : 'Get 2B'} - ${big(I.size)}</button>${upgrade}`; return `<span>${I.why ? esc(I.why) : talk.ready ? (I.large ? 'The larger 4B model is on. Replies can still be wrong.' : '2B is on. The 4B model uses more memory. Both can make mistakes.') : 'Answers in their own words are switched off in the options.'}</span>${talk.ready ? upgrade : ''}`; };
  return {
    /** The keys on the screen, for a player with a controller. p: what the controller does. pad: its id, or null without one. They step aside for a real keyboard and come back at the next press. */
    pad(p, id, dt) {
      if (el.hidden || id === null || !p) { keys.shut(); return; } if (byHand && (p.jump || p.sq || p.tri || p.du || p.dd || p.dl || p.dr)) byHand = false; if (byHand) return;
      if (!keys.on) keys.open(input, { parent: el, id, send: 'Say it', leave: 'never mind', extras: () => [...how.querySelectorAll('button')], done: (sure) => { const t = typed(input.value); if (sure && t) done(t); else if (sure === false) done(null); } }); keys.tick(p, dt); el.classList.toggle('padded', keys.on);
    },
    /** at: { x, y, w } of the talk box on the page. own: this computer does the thinking. */
    show(name, id, at, own, f, held = false) { if (who !== id) { who = id; input.value = ''; el.hidden = false; label.textContent = `Say something to ${name}`; input.setAttribute('aria-label', label.textContent); input.placeholder = `Say something to ${name}`; pane = ''; was = null; if (!held) setTimeout(() => input.focus(), 30); talk.wake(); } send = f; const here = `${Math.round(at.top)}/${Math.round(at.w)}/${keys.on}`; if (here !== pane) { pane = here; tight = false; el.classList.remove('tight'); }
      /* it stays inside this player's part of the window, above the words of the bird: without the extras where there is little room, and smaller if that is not enough */
      const big = Math.max(1, Math.min(4, at.w / 838)), tall = () => el.getBoundingClientRect().height / (parseFloat(el.style.zoom) || 1); if (!tight && tall() * big > at.y - at.top - 14) { tight = true; el.classList.add('tight'); } const foot = tight ? at.words : at.y; z = tight ? Math.max(0.5, Math.min(big, (foot - at.top - 14) / tall())) : big; const w = Math.min(innerWidth - 20, Math.max(300, at.w)); /* on a large screen everything in it grows along */ el.style.zoom = z; el.style.width = `${w / z}px`; el.style.left = `${Math.max(10, Math.min(innerWidth - w - 10, at.x + (at.w - w) / 2)) / z}px`; el.style.bottom = `${Math.max(4, innerHeight - foot + 6) / z}px`; const t = words(own); if (t !== was) { was = t; how.innerHTML = t; how.hidden = !t; } if (!held && document.activeElement === document.body) input.focus(); },
    get tight() { return tight; }, hide() { if (el.hidden) return; el.hidden = true; keys.shut(); byHand = false; el.classList.remove('padded'); who = null; send = null; input.blur(); }, get open() { return !el.hidden; },
  };
}
