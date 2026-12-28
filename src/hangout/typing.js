// Typed talks with the birds: the box you type into, the way to the language model on this computer (talker.mjs) and what a bird is told before it answers (mind.js).
//   Typing always works. Without the model the birds answer with their written lines, chosen by the same rules of friends and nemeses.
import * as Bonds from '../game/bonds.js';
import { storyOf } from './lives.js';
import { LONGEST, personal, plain, sorted, sorting, spokenOf, telling, typed, grave, HELP } from './mind.js';
import { gossip } from './ties.js';
import { createKeys } from '../ui/keys.js';

const H = { 'x-tony-squawk': 'chat' }, LATE = 22000, big = (n) => `${(n / 1e9).toFixed(1)} GB`;
/** The way to the model. Only the computer that runs the game has one; anywhere else state stays 'never'. */
export function createTalk({ on = () => true, call = (o) => fetch('/chat', o) } = {}) {
  let info = { state: 'never', got: 0, size: 0 }, at = 0, next = 0, busy = false, seen = false;
  const send = async (o) => { const r = await call(o ? { method: 'POST', headers: { ...H, 'content-type': 'application/json' }, body: JSON.stringify(o) } : { headers: H }); if (!r.ok) throw new Error('no'); return r.json(); }, look = (o) => { if (busy) return; busy = true; seen = true; Promise.resolve().then(() => send(o)).then((q) => { if (q?.state) info = q; }).catch(() => { info = { ...info, state: 'never' }; }).finally(() => { busy = false; }); };
  return {
    get info() { return info; }, get ready() { return on() && ['ready', 'on'].includes(info.state); }, look: () => look(), get: () => look({ do: 'get' }), cancel: () => look({ do: 'cancel' }), remove: () => look({ do: 'remove' }), wake: () => { if (on() && ['ready', 'on'].includes(info.state)) send({ do: 'wake' }).then(() => look()).catch(() => {}); },
    tick(dt, open) { at += dt; if (!seen || ((open || info.state === 'getting') && at >= next)) { next = at + 1; look(); } },
    /** The model's words, or null when it has none in time. */
    async ask(o) { if (!on() || !['ready', 'on'].includes(info.state)) return null; try { return (await Promise.race([send({ do: 'ask', ...o }), new Promise((ok) => setTimeout(ok, LATE, null))]))?.text ?? null; } catch { return null; } },
  };
}
/** What goes on around a bird of the city at this moment, in a sentence or two. */
export function scene(sim, id, text = '') { if (!sim?.place?.city || !/^c\d+$/.test(id)) return []; return gossip(sim, +id.slice(1), text); }
/** From what was typed to what comes back. Changes only this bird. Returns what the talk shows next. */
export async function converseWith(talk, save, q, key, me, text, o = {}, sim = null) {
  if (grave(text)) return { ...Bonds.replyTo(save, q, key, { R: { from: 0, to: 0 }, good: true, end: false }, HELP, o), plain: true };
  const kind = plain(text) ?? (talk.ready ? sorted(await talk.ask(sorting(text))) : 'chat'), own = personal(text), before = Bonds.tieOf(q, key), R = Bonds.heard(save, q, key, { text, kind, own }, o); if (R.done) return R.done;
  let reply = null; if (talk.ready && !R.turned) { const day = save.bonds?.day ?? 0, L = storyOf(q, day), F = Bonds.foeFor(save, key).find((f) => f !== q), last = save.radio?.last, news = [...scene(sim, q.id, text), ...(last?.me === me && /\b(?:race|win|won|lost|news|hear|heard)\b/i.test(text) ? [`News: ${me} came ${last.rank === last.of ? 'last' : `number ${last.rank}`} of ${last.of} in the last race.`] : []), ...(q.played?.[key] && /\b(?:game|play|played|match|win|won|lost|lose|beat|last time|remember)\b/i.test(text) ? [`Last time you and ${me} met in a game it was ${q.played[key].game}, and ${q.played[key].how > 0 ? `${me} beat you` : q.played[key].how < 0 ? `you beat ${me}` : 'nobody beat the other'}.`] : []), ...(F && before >= Bonds.FRIEND ? [`${me} has a nemesis: ${F.name}. You are on ${me}'s side.`] : [])];
    const ask = telling(q, L, me, { text, kind, good: R.good, how: R.how, tie: Bonds.tieOf(q, key), foe: q.foe === key, key, news }); for (let i = 0; i < 2 && !reply; i++) reply = spokenOf(await talk.ask(ask), q, me); }
  Bonds.remember(q, key, text, reply ?? R.line.text, own); return Bonds.replyTo(save, q, key, R, reply, o);
}

/** The box. It sits right above the words of the talk, and is only there while somebody is typing. send(text or null). */
export function createBox(talk, { esc }) {
  const el = document.body.appendChild(Object.assign(document.createElement('form'), { id: 'typing', hidden: true, autocomplete: 'off' })); const keys = createKeys({ esc }); let who = null, send = null, was = '', byHand = false, tight = false, z = 1, pane = '';
  el.innerHTML = `<label></label><div class="line"><input type="text" maxlength="${LONGEST}" autocomplete="off" autocapitalize="sentences" spellcheck="false" enterkeyhint="send"><button class="main" type="submit">Say it</button><button type="button" data-t="no">Never mind</button></div><div class="how"></div>`;
  const input = el.querySelector('input'), label = el.querySelector('label'), how = el.querySelector('.how'), done = (t) => { const f = send; send = null; f?.(t); };
  el.addEventListener('submit', (e) => { e.preventDefault(); const t = typed(input.value); if (t) done(t); }); el.addEventListener('keydown', (e) => { e.stopPropagation(); if (e.isTrusted && !e.repeat) { byHand = true; keys.shut(); }   /* somebody types on a real keyboard after all */ if (e.key === 'Escape') { e.preventDefault(); done(null); } }); el.addEventListener('keyup', (e) => e.stopPropagation());
  el.addEventListener('click', (e) => { const k = e.target.dataset?.t; if (k === 'no') done(null); else if (['get', 'cancel'].includes(k)) { talk[k](); input.focus(); } });
  const words = (own) => { const I = talk.info; if (!own || I.state === 'never') return ''; if (I.state === 'getting') return `<span>Downloading: ${Math.floor(I.got * 100)}%. Until then the birds use their written answers.</span><button type="button" data-t="cancel">Stop</button>`; if (I.state === 'none') return `<span>${I.why ? `${esc(I.why)} ` : ''}The birds use written answers now. With one download of ${big(I.size)} they answer in their own words, and nothing you type leaves this computer.${I.short ? ' This computer has little memory, so the game may get slower.' : ''}</span><button type="button" data-t="get">Download ${big(I.size)}</button>`; return `<span>${talk.ready ? 'A small language model on this computer makes up the answers. They can be wrong or odd.' : 'Answers in their own words are switched off in the options.'}</span>`; };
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
