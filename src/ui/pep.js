// Pep pops up: a small card on the results, only for somebody who has just lost. She waits until nobody else is speaking, and what she has begun she says to the end.
import { choose, cleanPep, lost, record, told, WATCH } from '../game/hints.js';
import { UPGRADES } from '../core/data.js';
import { PEP, lineOf, smallPrint, waysOf } from '../story/pepTalk.js';

export const FACE = 'data/previews/pep-face.webp';
/** ctx: { save(), settings, audio, persist(), money, esc }. */
export function createPep(ctx) {
  let wait = null; const stray = [], turns = {};
  const on = () => ctx.settings.pep !== 'off', gearIn = (ses) => ses.ctx !== 'quick', noise = () => [...(ctx.audio.lips?.values() ?? [])].some((l) => l.on);
  /** The player at a seat. Without a save, as in a first quick race, she remembers until the game closes. */
  const at = (h) => { const p = ctx.save()?.players?.[h] ?? (stray[h] ??= { name: `Player ${h + 1}`, upgrades: {}, bucks: 0 }); p.pep ??= cleanPep(null); return p; };
  /** The words take turns, so the same thing is never said the same way twice running. */
  const word = (t) => { const L = waysOf(t), k = t.worked ? 'worked' : `${t.k}/${t.part}`; turns[k] = (turns[k] ?? Math.floor(Math.random() * L.length)) + 1; return L[turns[k] % L.length]; };
  /** Without her voice the card still comes. */
  const speak = (text) => { const id = lineOf(text); if (ctx.settings.pepVoice !== false && ctx.audio.has?.(id)) ctx.audio.say(id, { who: 'pep' }); };
  return {
    on,
    /** Every frame: says what is on the results card once nobody else is speaking. */
    tick(dt) { if (!wait || (wait.t -= dt) > 0) return; if (!wait.ok() || wait.t < -8) wait = null; else if (!noise()) { const w = wait; wait = null; speak(w.text); } },
    /** A race is over: what it was like goes into the players' last races. Safe to call twice. */
    note(ses) { if (!ses?.watch) return; let any = false; for (const h of ses.watch.of.keys()) { const run = ses.watch.sum(h); if (run) { record(at(h).pep, run); any = true; } } if (any && ctx.save()) ctx.persist(); },
    /** The one tip for the results screen, or null. Whoever won gets none. here: is that screen still up? */
    pick(ses, here) {
      if (!on() || !ses?.watch) return null; const L = [...ses.watch.of.keys()].filter((h) => lost(ses.sim, h)).map((h) => ({ h, p: at(h) })).map((q) => ({ ...q, t: choose(q.p, gearIn(ses)) })).filter((q) => q.t).sort((a, b) => !!b.t.worked - !!a.t.worked || !!b.t.strong - !!a.t.strong || a.p.pep.last - b.p.pep.last), q = L[0]; if (!q) return null;
      const text = word(q.t); told(q.p, q.t); if (ctx.save()) ctx.persist(); wait = { text, t: 1.6, ok: here }; return { h: q.h, text, small: smallPrint(q.t, ctx.money), part: q.t.worked ? null : q.t.part, name: ses.watch.of.size > 1 ? q.p.name : '' };
    },
    /** The card for the results screen. btn: the button that opens the garage at the part. */
    html(tip, btn) { return tip ? `<div class="pep"><img src="${FACE}" alt=""><div><b>${tip.name ? `Pep has a hint for ${ctx.esc(tip.name)}` : 'Pep has a hint'}</b><p>${ctx.esc(tip.text)}</p>${tip.small ? `<small>${ctx.esc(tip.small)}</small>` : ''}${tip.part ? btn(`Show me the ${UPGRADES.stats[tip.part].name}`, 'pep') : ''}</div></div>` : ''; },
    groupOf: (part) => UPGRADES.stats[part].group,
  };
}
export { PEP, WATCH };
