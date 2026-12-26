// Pep pops up: a small card in a player's own part of the race screen, or on the results. She waits until nobody else is speaking, and what she has begun she says to the end.
import { choose, cleanPep, record, strong, tipFor, told, GAP, WATCH } from '../game/hints.js';
import { UPGRADES } from '../core/data.js';
import { PEP, lineOf, smallPrint, waysOf } from '../story/pepTalk.js';

export const FACE = 'data/previews/pep-face.webp';
const APART = 25, READ = 6.5;                             // seconds between two cards at one screen; seconds a card stays at least
/** ctx: { save(), settings, audio, hud, persist(), money, esc }. */
export function createPep(ctx) {
  let wait = null, race = null, quiet = 0; const stray = [], turns = {};
  const on = () => ctx.settings.pep !== 'off', gearIn = (ses) => ses.ctx !== 'quick', noise = () => [...(ctx.audio.lips?.values() ?? [])].some((l) => l.on);
  /** The player at a seat. Without a save, as in a first quick race, she remembers until the game closes. */
  const at = (h) => { const p = ctx.save()?.players?.[h] ?? (stray[h] ??= { name: `Player ${h + 1}`, upgrades: {}, bucks: 0 }); p.pep ??= cleanPep(null); return p; };
  /** The words take turns, so the same thing is never said the same way twice running. */
  const word = (t) => { const L = waysOf(t), k = t.worked ? 'worked' : `${t.k}/${t.part}`; turns[k] = (turns[k] ?? Math.floor(Math.random() * L.length)) + 1; return L[turns[k] % L.length]; };
  /** Without her voice the card still comes, and stays as long as it takes to read. */
  const speak = (text, then) => { const id = lineOf(text); if (ctx.settings.pepVoice === false || !ctx.audio.has?.(id) || !ctx.audio.say(id, { who: 'pep', then })) then?.(0); };
  const face = typeof Image === 'undefined' ? null : Object.assign(new Image(), { src: FACE });
  return {
    on,
    /** Every frame. racing: the session, while a race is really going on. */
    tick(dt, racing) {
      quiet += dt; if (wait && (wait.t -= dt) <= 0) { if (!wait.ok()) wait = null; else if (!noise()) { const w = wait; wait = null; speak(w.text); } else if (wait.t < -8) wait = null; }
      if (!racing?.watch || racing.sim.phase !== 'racing' || ctx.settings.pep !== 'on') return; if (race !== racing) race = racing, racing.pepSaid = new Set(); if ((racing.pepT = (racing.pepT ?? 0) - dt) > 0) return; racing.pepT = 0.5; if (quiet < APART || noise()) return;
      for (const r of racing.sim.racers) {
        const h = r.human; if (!(h >= 0 && h < 4) || racing.pepSaid.has(h) || r.finished || r.out || r.warp > 0 || r.wrongT > 0.2 || r.drift?.mode === 'drift') continue;   /* never in the middle of something */  const p = at(h), k = racing.watch.now(h, p.pep); if (!k) continue; const s = strong(p.pep, k); if (p.pep.n - p.pep.last < (s ? GAP.strong : GAP.plain - 1)) continue;
        const t = tipFor(p, k, gearIn(racing)); if (!t) continue; const text = word(t); racing.pepSaid.add(h); told(p, t); quiet = 0; const card = (ctx.hud.tips ??= [])[h] = { text, small: '', t: 0, time: READ, face }; speak(text, (sec) => { card.time = Math.max(READ, sec + 1.2); }); return;
      }
    },
    /** A race is over: what it was like goes into the players' last races. Safe to call twice. */
    note(ses) { if (!ses?.watch) return; let any = false; for (const h of ses.watch.of.keys()) { const run = ses.watch.sum(h); if (run) { record(at(h).pep, run); any = true; } } if (ctx.hud.tips) ctx.hud.tips = []; if (any && ctx.save()) ctx.persist(); },
    /** The one tip for the results screen, or null. here: is that screen still up? */
    pick(ses, here) {
      if (!on() || !ses?.watch) return null; const L = [...ses.watch.of.keys()].map((h) => ({ h, p: at(h) })).map((q) => ({ ...q, t: choose(q.p, gearIn(ses)) })).filter((q) => q.t).sort((a, b) => !!b.t.worked - !!a.t.worked || !!b.t.strong - !!a.t.strong || a.p.pep.last - b.p.pep.last), q = L[0]; if (!q) return null;
      const text = word(q.t); told(q.p, q.t); if (ctx.save()) ctx.persist(); wait = { text, t: 1.6, ok: here }; return { h: q.h, text, small: smallPrint(q.t, ctx.money), part: q.t.worked ? null : q.t.part, name: ses.watch.of.size > 1 ? q.p.name : '' };
    },
    /** The card for the results screen. btn: the button that opens the garage at the part. */
    html(tip, btn) { return tip ? `<div class="pep"><img src="${FACE}" alt=""><div><b>${tip.name ? `Pep has a hint for ${ctx.esc(tip.name)}` : 'Pep has a hint'}</b><p>${ctx.esc(tip.text)}</p>${tip.small ? `<small>${ctx.esc(tip.small)}</small>` : ''}${tip.part ? btn(`Show me the ${UPGRADES.stats[tip.part].name}`, 'pep') : ''}</div></div>` : ''; },
    groupOf: (part) => UPGRADES.stats[part].group,
  };
}
export { PEP, WATCH };
