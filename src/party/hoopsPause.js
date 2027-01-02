// The pause menu of Flamingsketball: substitutions, coaching and controller select, for the player who paused and nobody else. It is about their side only, and only their own
// controller works it. Two people at one keyboard share the Esc key, so there the card asks which of them it was.
import { optRow } from '../ui/picker.js';
import { createDials } from './dialMenu.js';
import { GRADES, GRADE_IDS, gradeName, levelOf } from './hoopsSliders.js';
import { BOARDS, DEFENCE, OFFENCE, OUTS, PICKS, TIGHT, locked, plansFor } from './hoopsCoach.js';
import { nextFor, rowsOf } from './hoopsBoard.js';
import { NOTES, birdOf, landing, order, ownOf, restWhy, settled } from './hoopsOrders.js';
import { createSides, turnSide } from './sides.js';
import { energyOf, playerLabel } from './sportRotation.js';

const pct = (b) => `${Math.round(100 * energyOf(b))}%`, line = (p) => `${pct(p)} energy, ${p.fouls} foul${p.fouls === 1 ? '' : 's'}, ${p.pts} pts`;
/** ctx: show, esc, btn, pickOne, audio, toast, kit, grab, redraw, session(), tell(message) for a guest on a LAN or null at the computer that runs the match. */
export function createHoopsPause(ctx) {
  const { show, esc, btn, pickOne, audio, kit } = ctx, input = kit.input, sides = createSides({ show, esc, btn, audio, kit, toast: ctx.toast, grab: ctx.grab }); let seat = null, asked = [], want = {}, back = null;
  const sim = () => ctx.session()?.sim, on = () => ctx.session()?.id === 'hoops' && sim()?.phase === 'play', here = () => sim().locals().sort((a, b) => a.human - b.human), me = () => (on() ? here().find((b) => b.human === seat) : undefined);
  const nameOf = (b) => sim().callers?.[b.pilot] ?? b.name;
  /** What was asked for a blink ago counts as done here, until the host's answer is on its way back. */
  const now = (k, v) => (want[k] && performance.now() - want[k].at < 1500 ? want[k].v : v);
  function ask(m, k) {
    const b = me(); if (!b) return false; const far = ctx.tell(); if (far) { far({ t: 'coach', seat: b.pilot, m }); if (k) want[k] = { v: m.v, at: performance.now() }; return true; }
    const why = order(sim(), b.pilot, m, true); if (why) { ctx.toast(why); audio.ui(false); } return !why;
  }
  const side = () => { const b = me(), c = sim().clubs[b.team]; return `<p>${here().length > 1 ? `${esc(nameOf(b))}, ` : ''}<b style="color:${c.color}">${esc(c.name)}</b></p>`; };

  function subs() {
    const b = me(); if (!b) return back(); const s = sim(), L = rowsOf(s, b.team), B = s.squad[b.team], C = s.coach[b.team], to = (q) => { const v = now(`sub${q.who}`, C.subs[q.who] ?? -1); return B.find((p) => p.who === v); };
    show(() => [`<section class="card mid tall"><h2>Substitutions</h2>${side()}<p>${B.length ? 'Pick who comes off, then who comes on. They swap at the next whistle or timeout.' : 'There is nobody on the bench in this match.'}</p><div class="stack">${L.map((q) => { const p = to(q); return optRow(`${esc(playerLabel(q))}, ${q.ovr}<br><small>${line(q)}</small>`, p ? `${esc(playerLabel(p))} comes on` : 'Stays on', 'off', q.who); }).join('')}${btn('Back', 'back', undefined, 'main')}</div>${B.length ? `<h3>On the bench</h3><table>${B.map((p) => `<tr><td>${esc(playerLabel(p))}, ${p.ovr}</td><td>${esc(p.type)}</td><td>${p.fouls >= OUTS ? 'Fouled out' : line(p)}</td></tr>`).join('')}</table>` : ''}</section>`,
      { back: () => back(), off: (who) => { const q = L.find((x) => x.who === +who); if (!q || !B.length) return; pickOne({ always: true, title: `Who comes on for ${esc(playerLabel(q))}?`, back: subs, rows: () => [[-1, `Nobody, ${esc(playerLabel(q))} stays on`, line(q)], ...B.map((p) => { const other = L.find((x) => x !== q && to(x) === p); return [p.who, `${esc(playerLabel(p))}, ${p.ovr}`, `${esc(p.type)}. ${p.position === q.position ? `His own place on the floor, ${esc(p.position)}. ` : `Out of place, ${esc(p.position)} for ${esc(q.position)}. `}${line(p)}${other ? `. Now down to come on for ${esc(playerLabel(other))}` : ''}`, { off: p.fouls >= OUTS ? 'Fouled out' : '' }]; })], now: () => to(q)?.who ?? -1, set: (v) => { for (const x of L) if (x !== q && v >= 0 && to(x)?.who === v) want[`sub${x.who}`] = { v: -1, at: performance.now() }; ask({ k: 'sub', out: q.who, v }, `sub${q.who}`); } }); } }], 'coach-subs');
  }
  function coach() {
    const b = me(); if (!b) return back(); const s = sim(), C = s.coach[b.team], K = { off: ['Attack', OFFENCE, 'off'], def: ['Defence', DEFENCE, 'def'], boards: ['Rebounds', BOARDS, 'boards'], pnr: ['Against screens', PICKS, 'pnr'], tight: ['Room for your opponent', TIGHT, 'tight'] }, list = (k) => (k === 'off' || k === 'def' ? plansFor(s, k === 'off') : K[k][1].map((_, i) => i)), at = (k) => now(k, C[k]);
    show(() => { const why = s.wantRest === b.team || now('rest', 0) ? 'Called' : restWhy(s, b); return [`<section class="card mid tall"><h2>Coaching</h2>${side()}<div class="stack">${Object.keys(K).map((k) => optRow(K[k][0], K[k][1][at(k)], 'set', k, k === 'boards')).join('')}<button class="opt" data-do="rest"${why ? ' aria-disabled="true"' : ''}>Timeout <b>${why || `Call it, ${C.left} left`}</b></button>${btn('Back', 'back', undefined, 'main')}</div><p>Everything counts as soon as you play on.</p></section>`,
      { back: () => back(), rest: () => { if (ask({ k: 'rest', v: 1 }, 'rest')) ctx.redraw(); }, set: (k) => pickOne({ title: K[k][0], back: coach, rows: () => list(k).map((v) => [v, K[k][1][v], NOTES[k][v]]), now: () => at(k), set: (v) => ask({ k, v }, k) }) }]; }, 'coach-plan');
  }
  /** The difficulty of the match that is on. It counts for everybody, so on a LAN the computer that runs the match sets it and the others can only look. */
  const level = () => levelOf(sim().dials ?? undefined), dials = createDials({ show, btn, pickOne, esc, now: level, set: (o) => ask({ k: 'level', v: o }) });
  function hard() { if (ctx.tell()) { ctx.toast('Whoever hosts the match sets the difficulty.'); audio.ui(false); return; } if (!me()) return back(); pickOne({ title: 'Difficulty', back, always: true, rows: () => [...GRADE_IDS.map((g) => [g, GRADES[g][0], GRADES[g][1]]), ['own', 'Sliders', 'Every part of it by itself. It counts as soon as you play on']], now: () => level().level, set: (v) => { if (v !== 'own') ask({ k: 'level', v: { level: v } }); else dials.open(back); } }); }
  /** Which side you are on, and whether you play the whole team or only your own bird. The others are there to see, not to move. */
  function seats() {
    const b = me(); if (!b) return back(); const s = sim(), mine = b.pilot, far = s.shifts?.find((m) => m.seat === mine), folk = s.birds.filter((q) => q.pilot >= 0).sort((p, q) => p.pilot - q.pilot).map((q) => { const own = ownOf(s, q.pilot), me2 = q.pilot === mine; return { name: nameOf(q), side: me2 && far ? far.side : q.team, lock: me2 && far ? far.lock : locked(q), ready: false, still: !me2, stay: settled(s, q.pilot), fixed: settled(s, q.pilot), seat: q.pilot, birds: [0, 1].map((t) => (own && q.team === t ? own.name : landing(s, q.pilot, t)?.name ?? 'one bird')) }; });
    const V = { clubs: s.clubs.map((c) => ({ name: c.name, color: c.color, sub: '' })), folk, max: 99, idle: false, both: false }, i = folk.findIndex((p) => p.seat === mine), done = () => { const p = V.folk[i]; sides.close(); if (p.side !== b.team || p.lock !== locked(b) || far) ask({ k: 'side', v: p.side, lock: p.lock }); back(); };
    sides.open(V, { title: 'Controller select', go: 'Done', note: folk[i].stay ? 'In a career you play your own flamingo.' : 'The match counts for the side you finish on.', boss: true, mine: (p) => (p.seat === mine ? seat : -1), start: done, back: () => { sides.close(); back(); }, change(n, patch) { if (n !== i) return false; if (patch.side !== undefined && !landing(s, mine, patch.side)) { ctx.toast('Friends play every flamingo on that side.'); return false; } if (!turnSide(V, i, patch)) return false; if (patch.ready) done(); else sides.draw(V); return true; } });
  }
  return {
    /** The game was just paused. by: the seat that did it, or undefined when it was the window or a lost controller. shared: keyboard players who could have pressed the same key. */
    from(by, shared = []) { seat = null; asked = []; want = {}; input.only = null; if (!on()) return; const ids = here().map((b) => b.human), who = shared.filter((i) => ids.includes(i)); if (shared.length && !ids.includes(by)) by = who[0];   /* the keys of a seat that is not in this match */
      asked = ids.includes(by) ? who : ids; seat = ids.includes(by) ? by : ids[0] ?? null; if (ids.length > 1 && ids.includes(by)) input.only = by; },
    get by() { const b = me(); return b && here().length > 1 && asked.length < 2 ? nameOf(b) : null; },
    rows() { const b = me(); if (!b) return ''; if (sim().gym) return optRow('Difficulty', esc(gradeName(level())), 'level'); return `${asked.length > 1 ? optRow('Coaching for', esc(nameOf(b)), 'who', undefined, asked.length < 3) : ''}${btn('Substitutions', 'subs', undefined, 'alt')}${btn('Coaching', 'coach', undefined, 'alt')}${optRow('Difficulty', esc(gradeName(level())), 'level')}${btn('Controller select', 'sides', undefined, 'alt')}`; },
    /** again: draws the pause card this came from. */
    on(again) { back = again; return { subs, coach, level: hard, sides: seats, who: () => pickOne({ title: 'Coaching for', rows: () => here().filter((b) => asked.includes(b.human)).map((b) => [b.human, esc(nameOf(b)), sim().clubs[b.team].name]), now: () => seat, set: (v) => { seat = v; want = {}; }, back: again }) }; },
  };
}
